import { useEffect, useRef } from 'react';
import type { Group } from 'three';
import { useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { registerLabel } from '../../labels/labelRegistry';
import { useTap } from '../../hooks/useTap';
import { useHoverStore } from '../../../../../store/useHoverStore';
import { getLabelScreenPosition } from '../../../../effects/lens/lensProjection';
import styles from './PlanetLabel.module.css';

const WRAPPER_STYLE = { pointerEvents: 'none', userSelect: 'none' } as const;
/**
 * drei stacks <Html> by distance with z-indexes of up to ~16.7 million, which
 * puts labels on top of the HUD. Kept below --z-hud instead.
 */
const LABEL_Z_INDEX_RANGE: [number, number] = [5, 0];

/**
 * Major: planets. Minor: moons, with a smaller marker so they read as
 * secondary next to their planet. Star: the Sun, whose own glow
 * (SunBeacon) marks it: only the name shows, over an invisible marker that
 * still takes the taps. Sizes match PlanetLabel.module.css.
 */
export type LabelVariant = 'major' | 'minor' | 'star';
const MARKER_SIZE_PX: Record<LabelVariant, number> = {
  major: 20,
  minor: 12,
  star: 20,
};

/**
 * Outline of the marker: a circle for the planets, a pentagon (point up)
 * for the moons and dwarf planets, as their orbits are trails. Both are
 * centred on the body, with a radius a little under the box's half so the
 * stroke stays inside it.
 */
export type MarkerShape = 'circle' | 'pentagon';
const MARKER_RADIUS = 0.9;
const PENTAGON_POINTS = Array.from({ length: 5 }, (_, k) => {
  const angle = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
  const x = MARKER_RADIUS * Math.cos(angle);
  const y = MARKER_RADIUS * Math.sin(angle);
  return `${x.toFixed(4)},${y.toFixed(4)}`;
}).join(' ');

interface Props {
  bodyId: string;
  name: string;
  /** Accessible name of the label: where tapping it goes. */
  goToLabel: string;
  color: string;
  /** Radius of the body in scene units. */
  bodyRadius: number;
  /** Higher wins when labels overlap. */
  priority: number;
  variant?: LabelVariant;
  shape?: MarkerShape;
  /** Orbit of the body: the label waits until it opens up on screen. */
  orbit?: { parentId: string; diameter: number };
  onTap: () => void;
}

/**
 * Marker and name of a body, and in the free camera how far it is. Its
 * visibility is decided by LabelLayoutSystem, which looks at every label at
 * once to avoid overlaps.
 */
const PlanetLabel = ({
  bodyId,
  name,
  goToLabel,
  color,
  bodyRadius,
  priority,
  variant = 'major',
  shape = 'circle',
  orbit,
  onTap,
}: Props) => {
  const anchorRef = useRef<Group>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const distanceRef = useRef<HTMLSpanElement>(null);
  const tap = useTap(onTap);
  // Over the marker or over the body itself: both light up together.
  const hovered = useHoverStore((state) => state.hoveredId === bodyId);
  const hover = useHoverStore((state) => state.hover);
  const unhover = useHoverStore((state) => state.unhover);
  // drei's <Html> mounts into R3F's event container, which is only connected
  // after the first render. Mounting earlier makes it recreate its root
  // mid-commit ("synchronously unmount a root" error), so wait for it.
  const eventsConnected = useThree((state) => state.events.connected != null);

  const markerSizePx = MARKER_SIZE_PX[variant];
  const orbitParentId = orbit?.parentId;
  const orbitDiameter = orbit?.diameter;

  useEffect(
    () =>
      registerLabel({
        id: bodyId,
        anchorRef,
        elementRef: labelRef,
        textRef,
        distanceRef,
        distanceText: '',
        bodyRadius,
        markerSizePx,
        orbit:
          orbitParentId !== undefined && orbitDiameter !== undefined
            ? { parentId: orbitParentId, diameter: orbitDiameter }
            : undefined,
        priority,
        opacity: 0,
        shown: 0,
        textWidth: 0,
        measuredText: '',
      }),
    [bodyId, bodyRadius, markerSizePx, orbitParentId, orbitDiameter, priority]
  );

  if (!eventsConnected) return null;

  return (
    <group ref={anchorRef}>
      {/*
        The wrapper must never take pointer events: it sits on top of the
        planet's centre and would swallow the clicks meant for the canvas.
        (Without `transform`, drei only applies `style`, not `pointerEvents`.)
        The label enables itself once it is visible.
      */}
      <Html
        center
        style={WRAPPER_STYLE}
        zIndexRange={LABEL_Z_INDEX_RANGE}
        calculatePosition={getLabelScreenPosition}
      >
        <div
          ref={labelRef}
          className={`${styles.labelContainer} ${styles[variant]} ${
            hovered ? styles.hovered : ''
          }`}
          style={{ opacity: 0, pointerEvents: 'none' }}
          role="button"
          aria-label={goToLabel}
          onPointerEnter={() => hover(bodyId)}
          onPointerLeave={() => unhover(bodyId)}
          {...tap}
        >
          <div className={styles.marker}>
            <svg viewBox="-1 -1 2 2" aria-hidden="true">
              {shape === 'circle' ? (
                <circle
                  className={styles.outline}
                  r={MARKER_RADIUS}
                  stroke={color}
                  vectorEffect="non-scaling-stroke"
                />
              ) : (
                <polygon
                  className={styles.outline}
                  points={PENTAGON_POINTS}
                  stroke={color}
                  vectorEffect="non-scaling-stroke"
                />
              )}
            </svg>
          </div>
          <span ref={textRef} className={styles.labelText}>
            {name}
          </span>
          {/* Filled in by LabelLayoutSystem, only in the free camera. */}
          <span ref={distanceRef} className={styles.labelDistance} />
        </div>
      </Html>
    </group>
  );
};

export default PlanetLabel;
