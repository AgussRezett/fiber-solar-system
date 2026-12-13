import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import type { Group } from 'three';
import type { CelestialBodyData } from '../../../types/celestialBody.type';
import { getCelestialVisuals } from '../../../visuals/celestialVisuals';
import { useCameraStore } from '../../../store/useCameraStore';
import { registerBody } from '../../../store/bodyRegistry';
import { useLayer } from '../../../store/layerFade';
import { KM_TO_UNITS } from '../../../consts/scales';
import { getBodyName, useI18n } from '../../../i18n';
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
  const orientationRef = useRef<Group>(null);
  const focusBody = useCameraStore((state) => state.focusBody);
  const showOrbit = useLayer('orbits');
  const showLabel = useLayer('labels');

  const { t } = useI18n();
  const name = getBodyName(t, data.id);
  const visuals = getCelestialVisuals(data);
  const radius = getVisualRadius(data);
  const textureDetail = useTextureDetail(bodyRef, radius);
  useOrbitalMotion(data, bodyRef, orientationRef);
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
      {showOrbit && data.orbit && (
        <OrbitPath
          bodyId={data.id}
          body={data}
          bodyRef={bodyRef}
          bodyRadius={radius}
          color={data.color}
          // Moons and dwarf planets: a trail; the planets keep the ellipse.
          trail={data.type !== 'planet'}
        />
      )}

      <group ref={bodyRef}>
        <CelestialPlanetMesh
          bodyId={data.id}
          visuals={visuals}
          radius={radius}
          orientationRef={orientationRef}
          rotationPeriodHours={data.rotation.periodHours}
          textureDetail={textureDetail}
          onTap={handleTap}
        />

        {showLabel && (
          <PlanetLabel
            bodyId={data.id}
            name={name}
            goToLabel={t.body.goTo(name)}
            color={data.color}
            bodyRadius={radius}
            priority={data.radiusKm}
            variant={
              data.type === 'star'
                ? 'star'
                : data.type === 'satellite'
                  ? 'minor'
                  : 'major'
            }
            // Like the orbits: planets a circle, the rest (trails) a pentagon.
            shape={data.type === 'planet' ? 'circle' : 'pentagon'}
            orbit={labelOrbit}
            onTap={handleMarkerTap}
          />
        )}

        {children}
      </group>
    </>
  );
};

export default CelestialBody;
