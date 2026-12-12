import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { MathUtils, type Group } from 'three';
import type { CelestialBodyData } from '../../../types/celestialBody.type';
import { getCelestialVisuals } from '../../../visuals/celestialVisuals';
import { useCameraStore } from '../../../store/useCameraStore';
import { registerBody } from '../../../store/bodyRegistry';
import { SIMULATION_DATE } from './consts/simulationTime';
import {
  getOrbitDistanceScale,
  getScenePositionAt,
  getVisualRadius,
} from './utils/visualScale';
import CelestialPlanetMesh from './CelestialPlanetMesh';
import PlanetLabel from './components/PlanetLabel/PlanetLabel';
import OrbitPath from './components/OrbitPath';

interface Props {
  data: CelestialBodyData;
  /** Bodies orbiting this one; they inherit its position. */
  children?: ReactNode;
}

const LABELLED_TYPES = new Set<CelestialBodyData['type']>(['star', 'planet']);

const CelestialBody = ({ data, children }: Props) => {
  const bodyRef = useRef<Group>(null);
  const focusBody = useCameraStore((state) => state.focusBody);

  const visuals = getCelestialVisuals(data);
  const radius = getVisualRadius(data);
  const axialTilt = MathUtils.degToRad(data.rotation.axialTiltDeg);
  const position = useMemo(
    () => getScenePositionAt(data, SIMULATION_DATE),
    [data]
  );

  useEffect(() => {
    if (!bodyRef.current) return;
    return registerBody(data.id, { object: bodyRef.current, radius });
  }, [data.id, radius]);

  const handleTap = () => focusBody(data.id);

  return (
    <>
      {data.orbit && (
        <OrbitPath
          orbit={data.orbit}
          distanceScale={getOrbitDistanceScale(data)}
          bodyRef={bodyRef}
          bodyRadius={radius}
          color={data.color}
        />
      )}

      <group ref={bodyRef} position={position}>
        <CelestialPlanetMesh
          visuals={visuals}
          radius={radius}
          axialTilt={axialTilt}
          rotationPeriodHours={data.rotation.periodHours}
          onTap={handleTap}
        />

        {LABELLED_TYPES.has(data.type) && (
          <PlanetLabel
            bodyId={data.id}
            name={data.name}
            color={data.color}
            bodyRadius={radius}
            priority={data.radiusKm}
            onTap={handleTap}
          />
        )}

        {children}
      </group>
    </>
  );
};

export default CelestialBody;
