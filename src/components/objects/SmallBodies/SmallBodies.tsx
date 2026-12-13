import { useMemo } from 'react';
import { AU_UNITS } from '../../../consts/scales';
import SmallBodyCloud from './SmallBodyCloud';
import { useLayer } from '../../../store/layerFade';
import { createAsteroidBelt, createKuiperBelt } from './smallBodyPopulations';

/** Rocky, grey-brown asteroids. */
const ASTEROID_BELT = {
  color: '#c9b8a3',
  intensity: 0.9,
  sizePx: 1.5,
  referenceAu: 8,
  fadeInDistance: [2.5 * AU_UNITS, 7 * AU_UNITS],
  fadeOutDistance: [40 * AU_UNITS, 250 * AU_UNITS],
} as const;

/** Icy, slightly bluish Kuiper belt objects. */
const KUIPER_BELT = {
  color: '#9fb4d6',
  intensity: 0.9,
  sizePx: 1.5,
  referenceAu: 80,
  fadeInDistance: [35 * AU_UNITS, 90 * AU_UNITS],
  fadeOutDistance: [500 * AU_UNITS, 3_000 * AU_UNITS],
} as const;

/**
 * The asteroid belt (with Jupiter's Trojans and Hildas) and the Kuiper belt,
 * as clouds of particles on their own orbits.
 */
const SmallBodies = () => {
  const asteroids = useMemo(() => createAsteroidBelt(), []);
  const kuiper = useMemo(() => createKuiperBelt(), []);
  const showAsteroids = useLayer('asteroidBelt');
  const showKuiper = useLayer('kuiperBelt');

  return (
    <>
      {showAsteroids && (
        <SmallBodyCloud
          layer="asteroidBelt"
          population={asteroids}
          {...ASTEROID_BELT}
        />
      )}
      {showKuiper && (
        <SmallBodyCloud
          layer="kuiperBelt"
          population={kuiper}
          {...KUIPER_BELT}
        />
      )}
    </>
  );
};

export default SmallBodies;
