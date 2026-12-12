import { useMemo, useRef, type ComponentRef, type RefObject } from 'react';
import { Line } from '@react-three/drei';
import { Vector3, type Object3D } from 'three';
import { KM_TO_UNITS } from '../../../../consts/scales';
import type { CelestialOrbit } from '../../../../types/celestialBody.type';
import { eclipticToScene, getEclipticPosition } from '../utils/orbitPosition';
import { useApparentSizeFade } from '../hooks/useApparentSizeFade';

const DEFAULT_SEGMENTS = 256;
const LINE_WIDTH = 1.25;
/** Below this opacity the line is not drawn at all. */
const VISIBILITY_EPSILON = 0.02;

interface Props {
  orbit: CelestialOrbit;
  /** The orbiting body; the line fades with its apparent size. */
  bodyRef: RefObject<Object3D | null>;
  bodyRadius: number;
  color?: string;
  segments?: number;
}

const OrbitPath = ({
  orbit,
  bodyRef,
  bodyRadius,
  color = '#ffffff',
  segments = DEFAULT_SEGMENTS,
}: Props) => {
  const lineRef = useRef<ComponentRef<typeof Line>>(null);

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
      const line = lineRef.current;
      if (!line) return;
      line.visible = opacity > VISIBILITY_EPSILON;
      line.material.opacity = opacity;
    },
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
