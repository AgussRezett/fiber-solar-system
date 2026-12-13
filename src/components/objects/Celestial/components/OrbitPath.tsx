import { useMemo, useRef, type ComponentRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { Color, Vector3, type Object3D } from 'three';
import { KM_TO_UNITS } from '../../../../consts/scales';
import type { CelestialOrbit } from '../../../../types/celestialBody.type';
import { eclipticToScene, getEclipticPosition } from '../utils/orbitPosition';
import { useApparentSizeFade } from '../hooks/useApparentSizeFade';
import {
  easeHover,
  stepHover,
  useHoverStore,
} from '../../../../store/useHoverStore';

const DEFAULT_SEGMENTS = 256;
const LINE_WIDTH = 1.25;
/** Opacity of an orbit at rest: the hovered one stands out at full. */
const RESTING_OPACITY = 0.75;
/** While its body is hovered the orbit gets thicker and lighter. */
const HOVER_LINE_WIDTH = 2.5;
const HOVER_WHITENING = 0.15;
const WHITE = new Color('#ffffff');
/** Below this opacity the line is not drawn at all. */
const VISIBILITY_EPSILON = 0.02;

interface Props {
  bodyId: string;
  orbit: CelestialOrbit;
  /** The orbiting body; the line fades with its apparent size. */
  bodyRef: RefObject<Object3D | null>;
  bodyRadius: number;
  color?: string;
  segments?: number;
}

const OrbitPath = ({
  bodyId,
  orbit,
  bodyRef,
  bodyRadius,
  color = '#ffffff',
  segments = DEFAULT_SEGMENTS,
}: Props) => {
  const lineRef = useRef<ComponentRef<typeof Line>>(null);
  const fade = useRef(0);
  const hover = useRef(0);
  /** Last values applied to the line, to skip frames where nothing moves. */
  const applied = useRef({ fade: -1, hover: -1 });
  const baseColor = useMemo(() => new Color(color), [color]);

  const points = useMemo(
    () =>
      Array.from({ length: segments + 1 }, (_, i) =>
        eclipticToScene(
          getEclipticPosition(orbit, (i / segments) * Math.PI * 2),
          KM_TO_UNITS,
          new Vector3()
        )
      ),
    [orbit, segments]
  );
  // Apoapsis to periapsis: the major axis.
  const diameter = orbit.semiMajorAxisKm * 2 * KM_TO_UNITS;

  useApparentSizeFade({
    targetRef: bodyRef,
    radius: bodyRadius,
    // The line lives in the parent's frame, so its origin is the orbit focus.
    orbit: { centerRef: lineRef, diameter },
    onOpacityChange: (opacity) => {
      fade.current = opacity;
    },
  });

  useFrame((_, delta) => {
    const line = lineRef.current;
    if (!line) return;
    const hovered = useHoverStore.getState().hoveredId === bodyId;
    hover.current = stepHover(hover.current, hovered, delta);
    const last = applied.current;
    if (last.fade === fade.current && last.hover === hover.current) return;
    last.fade = fade.current;
    last.hover = hover.current;

    const amount = easeHover(hover.current);
    const opacity =
      fade.current * (RESTING_OPACITY + (1 - RESTING_OPACITY) * amount);
    line.visible = opacity > VISIBILITY_EPSILON;
    line.material.opacity = opacity;
    line.material.linewidth =
      LINE_WIDTH + (HOVER_LINE_WIDTH - LINE_WIDTH) * amount;
    line.material.color.copy(baseColor).lerp(WHITE, HOVER_WHITENING * amount);
  });

  // Visibility is driven only through the ref: drei's <Line> forwards its
  // props to the material too, so `visible={false}` would hide it for good.
  return (
    <Line
      ref={lineRef}
      points={points}
      color={color}
      lineWidth={LINE_WIDTH}
      transparent
      opacity={0}
    />
  );
};

export default OrbitPath;
