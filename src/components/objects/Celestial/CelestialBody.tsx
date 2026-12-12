import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { MathUtils, type Group } from 'three';
import type { CelestialBodyData } from '../../../types/celestialBody.type';
import { getCelestialVisuals } from '../../../visuals/celestialVisuals';
import { useCameraStore } from '../../../store/useCameraStore';
import { registerBody } from '../../../store/bodyRegistry';
import { SIMULATION_DATE } from './consts/simulationTime';
import { KM_TO_UNITS } from '../../../consts/scales';
import { getScenePositionAt, getVisualRadius } from './utils/visualScale';
import { useTextureDetail } from './hooks/useTextureDetail';
import CelestialPlanetMesh from './CelestialPlanetMesh';
import PlanetLabel from './components/PlanetLabel/PlanetLabel';
import OrbitPath from './components/OrbitPath';

interface Props {
  data: CelestialBodyData;
  /** Bodies orbiting this one; they inherit its position. */
  children?: ReactNode;
}

const CelestialBody = ({ data, children }: Props) => {
  const bodyRef = useRef<Group>(null);
  const focusBody = useCameraStore((state) => state.focusBody);

  const visuals = getCelestialVisuals(data);
  const radius = getVisualRadius(data);
  const textureDetail = useTextureDetail(bodyRef, radius);
  const axialTilt = MathUtils.degToRad(data.rotation.axialTiltDeg);
  const position = useMemo(
    () => getScenePositionAt(data, SIMULATION_DATE),
    [data]
  );
  const labelOrbit = useMemo(
    () =>
      data.orbit && data.parentId
        ? {
            parentId: data.parentId,
            diameter: data.orbit.semiMajorAxisKm * 2 * KM_TO_UNITS,
          }
        : undefined,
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
          textureDetail={textureDetail}
          onTap={handleTap}
        />

        <PlanetLabel
          bodyId={data.id}
          name={data.name}
          color={data.color}
          bodyRadius={radius}
          priority={data.radiusKm}
          variant={data.type === 'satellite' ? 'minor' : 'major'}
          orbit={labelOrbit}
          onTap={handleTap}
        />

        {children}
      </group>
    </>
  );
};

export default CelestialBody;
