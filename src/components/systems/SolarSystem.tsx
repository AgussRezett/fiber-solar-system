import { useEffect } from 'react';
import { MathUtils } from 'three';
import type { CelestialBodyData } from '../../types/celestialBody.type';
import {
  getChildBodies,
  ROOT_BODIES,
  SUN_ID,
} from '../../data/celestialBodies';
import { useCameraStore } from '../../store/useCameraStore';
import CelestialBody from '../objects/Celestial/CelestialBody';

/**
 * Each body is nested in its parent's group, so moons follow their planet.
 * Moons whose orbits are referred to the planet's equator go in a group
 * tilted like the planet (and its rings).
 */
const renderBody = (body: CelestialBodyData) => {
  const children = getChildBodies(body.id);
  const isEquatorial = (child: CelestialBodyData) =>
    child.orbit?.frame === 'parentEquator';
  const equatorial = children.filter(isEquatorial);

  return (
    <CelestialBody key={body.id} data={body}>
      {children.filter((child) => !isEquatorial(child)).map(renderBody)}
      {equatorial.length > 0 && (
        <group
          rotation={[0, 0, MathUtils.degToRad(body.rotation.axialTiltDeg)]}
        >
          {equatorial.map(renderBody)}
        </group>
      )}
    </CelestialBody>
  );
};

const SolarSystem = () => {
  const focusBody = useCameraStore((state) => state.focusBody);

  // Child effects run first, so every body is registered by now.
  useEffect(() => {
    focusBody(SUN_ID);
  }, [focusBody]);

  return <>{ROOT_BODIES.map(renderBody)}</>;
};

export default SolarSystem;
