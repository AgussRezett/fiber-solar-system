import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { MathUtils, type Group } from 'three';
import type { CelestialBodyData } from '../../../types/celestialBody.type';
import { getCelestialVisuals } from '../../../visuals/celestialVisuals';
import { useCameraStore } from '../../../store/useCameraStore';
import { registerBody } from '../../../store/bodyRegistry';
import { KM_TO_UNITS } from '../../../consts/scales';
import { getVisualRadius } from './utils/visualScale';
import { useOrbitalMotion } from './hooks/useOrbitalMotion';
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
  useOrbitalMotion(bodyRef, data.orbit);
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

  // The body itself: travel to it, or resume circling it if focused.
  const handleTap = () => focusBody(data.id);
  // Its marker is only shown while the body is tiny on screen: always fly to
  // it (e.g. back to the Sun from the galaxy view).
  const handleMarkerTap = () => focusBody(data.id, { approach: true });

  return (
    <>
      {data.orbit && (
        <OrbitPath
          bodyId={data.id}
          orbit={data.orbit}
          bodyRef={bodyRef}
          bodyRadius={radius}
          color={data.color}
        />
      )}

      <group ref={bodyRef}>
        <CelestialPlanetMesh
          bodyId={data.id}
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
          onTap={handleMarkerTap}
        />

        {children}
      </group>
    </>
  );
};

export default CelestialBody;
