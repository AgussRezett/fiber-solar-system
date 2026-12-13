import { useMemo, useRef, type ComponentRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { Color, Vector3, type Group, type Object3D } from 'three';
import { KM_TO_UNITS } from '../../../../consts/scales';
import type { CelestialBodyData } from '../../../../types/celestialBody.type';
import { useApparentSizeFade } from '../hooks/useApparentSizeFade';
import { getFrameJulianDay } from '../../../../simulation/frameTime';
import { getLayerOpacity } from '../../../../store/layerFade';
import { getOrbitState } from '../../../../simulation/ephemeris/bodyEphemeris';
import {
  orbitPointAt,
  type OrbitState,
} from '../../../../simulation/ephemeris/orbitState';
import {
  easeHover,
  stepHover,
  useHoverStore,
} from '../../../../store/useHoverStore';

/**
 * Points on each side of the body. Their spacing grows geometrically away
 * from it: microradians next to the body (the line passes through it even
 * from a few km away), ~7° on the far side of the orbit.
 */
const POINTS_PER_SIDE = 192;
const SPACING_GROWTH = 8;
const LINE_WIDTH = 0.8;
/** Opacity of an orbit at rest: the hovered one stands out at full. */
const RESTING_OPACITY = 0.75;
/** While its body is hovered the orbit gets thicker and lighter. */
const HOVER_LINE_WIDTH = 1.6;
const HOVER_WHITENING = 0.15;
const WHITE = new Color('#ffffff');
/** Below this opacity the line is not drawn at all. */
const VISIBILITY_EPSILON = 0.02;

/** True-anomaly offsets of the points from the body, −π..π. */
const ANOMALY_OFFSETS = (() => {
  const offsets = new Float64Array(POINTS_PER_SIDE * 2 + 1);
  const scale = Math.PI / Math.expm1(SPACING_GROWTH);
  for (let k = 0; k <= POINTS_PER_SIDE; k++) {
    const offset = scale * Math.expm1((SPACING_GROWTH * k) / POINTS_PER_SIDE);
    offsets[POINTS_PER_SIDE + k] = offset;
    offsets[POINTS_PER_SIDE - k] = -offset;
  }
  return offsets;
})();
const POINT_COUNT = ANOMALY_OFFSETS.length;

/**
 * Trail: how much of the orbit behind the body it covers, and how fast it
 * fades (1 = linear, more = brighter near the body).
 */
const TRAIL_LENGTH = 0.9;
const TRAIL_FALLOFF = 1.6;

/**
 * Per-point RGBA for a trail: white (the material gives the colour), with
 * alpha 1 at the body, fading back along the path it came by. The points
 * keep their anomaly offset from the body, so this never changes. Ahead of
 * the body (offset > 0) is the oldest part of the trail, a lap ago.
 */
const TRAIL_COLORS = Array.from(ANOMALY_OFFSETS, (offset) => {
  const behind = (offset <= 0 ? -offset : 2 * Math.PI - offset) / (2 * Math.PI);
  const left = Math.max(0, 1 - behind / TRAIL_LENGTH);
  return [1, 1, 1, left ** TRAIL_FALLOFF] as [number, number, number, number];
});

/** Placeholder points with the right count; the frame loop fills them. */
const INITIAL_POINTS = Array.from(
  { length: POINT_COUNT },
  (_, k) => new Vector3(k, 0, 0)
);

const bodyPosition = new Vector3();
const point = new Vector3();

interface Props {
  bodyId: string;
  /** The orbiting body: its orbit comes from simulation/ephemeris. */
  body: CelestialBodyData;
  /** The orbiting body; the line fades with its apparent size. */
  bodyRef: RefObject<Object3D | null>;
  bodyRadius: number;
  color?: string;
  /**
   * Trail instead of the whole ellipse: bright at the body and fading back
   * along its path, as Eyes on the Solar System draws moons.
   */
  trail?: boolean;
}

/**
 * The orbit line of a body. A fixed polyline would cut corners: with 256
 * points, Pluto's straight segments pass up to 450,000 km from the true
 * ellipse, so up close the line would miss the body. And with vertices
 * millions of units from the origin, float32 on the GPU makes it jitter.
 *
 * So it is rebuilt around the body as it moves: dense next to it, sparse on
 * the far side, and positioned at the body with vertices relative to it, so
 * the ones near the camera are small, precise numbers.
 */
const OrbitPath = ({
  bodyId,
  body,
  bodyRef,
  bodyRadius,
  color = '#ffffff',
  trail = false,
}: Props) => {
  const focusRef = useRef<Group>(null);
  const lineRef = useRef<ComponentRef<typeof Line>>(null);
  const fade = useRef(0);
  const hover = useRef(0);
  /** Last values applied to the line, to skip frames where nothing moves. */
  const applied = useRef({ fade: -1, hover: -1, julianDay: NaN });
  const baseColor = useMemo(() => new Color(color), [color]);
  // Apoapsis to periapsis: the major axis.
  const diameter = (body.orbit?.semiMajorAxisKm ?? 0) * 2 * KM_TO_UNITS;

  useApparentSizeFade({
    targetRef: bodyRef,
    radius: bodyRadius,
    // The group sits at the parent's origin: the orbit's focus.
    orbit: { centerRef: focusRef, diameter },
    onOpacityChange: (opacity) => {
      fade.current = opacity;
    },
  });

  /** Rebuilds the polyline around the body's current position. */
  const rebuild = (state: OrbitState) => {
    const line = lineRef.current;
    if (!line) return;
    const { trueAnomaly } = state;
    orbitPointAt(state, trueAnomaly, bodyPosition);
    line.position.copy(bodyPosition);

    // Segment pairs (start, end) of LineSegmentsGeometry, written in place.
    const attribute = line.geometry.attributes.instanceStart;
    if (!('data' in attribute)) return;
    const segments = attribute.data.array as Float32Array;
    // Point k ends segment k − 1 and starts segment k.
    for (let k = 0; k < POINT_COUNT; k++) {
      orbitPointAt(state, trueAnomaly + ANOMALY_OFFSETS[k], point).sub(
        bodyPosition
      );
      if (k > 0) point.toArray(segments, (k - 1) * 6 + 3);
      if (k < POINT_COUNT - 1) point.toArray(segments, k * 6);
    }
    attribute.data.needsUpdate = true;
  };

  useFrame((_, delta) => {
    const line = lineRef.current;
    if (!line) return;
    const last = applied.current;
    const shown = fade.current * getLayerOpacity('orbits');

    if (shown > VISIBILITY_EPSILON) {
      const julianDay = getFrameJulianDay();
      const state = getOrbitState(body, julianDay);
      if (state && julianDay !== last.julianDay) {
        last.julianDay = julianDay;
        rebuild(state);
      }
    }

    const hovered = useHoverStore.getState().hoveredId === bodyId;
    hover.current = stepHover(hover.current, hovered, delta);
    if (last.fade === shown && last.hover === hover.current) return;
    last.fade = shown;
    last.hover = hover.current;

    const amount = easeHover(hover.current);
    const opacity = shown * (RESTING_OPACITY + (1 - RESTING_OPACITY) * amount);
    line.visible = opacity > VISIBILITY_EPSILON;
    line.material.opacity = opacity;
    line.material.linewidth =
      LINE_WIDTH + (HOVER_LINE_WIDTH - LINE_WIDTH) * amount;
    line.material.color.copy(baseColor).lerp(WHITE, HOVER_WHITENING * amount);
  });

  // Visibility is driven only through the ref: drei's <Line> forwards its
  // props to the material too, so `visible={false}` would hide it for good.
  // Its points change every frame, so it is never frustum-culled by a stale
  // bounding sphere.
  return (
    <group ref={focusRef}>
      <Line
        ref={lineRef}
        points={INITIAL_POINTS}
        vertexColors={trail ? TRAIL_COLORS : undefined}
        color={color}
        lineWidth={LINE_WIDTH}
        transparent
        opacity={0}
        frustumCulled={false}
      />
    </group>
  );
};

export default OrbitPath;
