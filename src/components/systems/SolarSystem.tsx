import { useEffect } from 'react';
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
 * That group only moves, it does not turn: every position is computed in
 * the same axes (the ecliptic's), see simulation/ephemeris.
 */
const renderBody = (body: CelestialBodyData) => (
  <CelestialBody key={body.id} data={body}>
    {getChildBodies(body.id).map(renderBody)}
  </CelestialBody>
);

const SolarSystem = () => {
  const focusBody = useCameraStore((state) => state.focusBody);

  // Child effects run first, so every body is registered by now.
  useEffect(() => {
    focusBody(SUN_ID);
  }, [focusBody]);

  return <>{ROOT_BODIES.map(renderBody)}</>;
};

export default SolarSystem;
