import type { CSSProperties } from 'react';
import styles from './MiniSolarSystem.module.css';

/** 1 scene unit of the original design, in px. */
const UNIT_PX = 84;

interface MiniPlanet {
  radius: number;
  distance: number;
  /** Angular speed, rad/s. */
  speed: number;
}

const PLANETS: MiniPlanet[] = [
  { radius: 0.06, distance: 0.9, speed: 0.9 },
  { radius: 0.08, distance: 1.4, speed: 0.6 },
  { radius: 0.07, distance: 1.9, speed: 0.4 },
];

const SUN_RADIUS = 0.25;

// Random starting angle per planet, decided once per page load.
const ORBITS = PLANETS.map((planet) => {
  const periodS = (2 * Math.PI) / planet.speed;
  return {
    ...planet,
    periodS,
    // A negative delay starts the animation part-way through the orbit.
    delayS: -Math.random() * periodS,
  };
});

const px = (units: number) => `${units * UNIT_PX}px`;

/**
 * Pure CSS: the orbits animate `transform` only, which the browser runs on
 * the compositor thread. It keeps moving even while the main thread is busy
 * decoding or uploading textures, which a WebGL canvas cannot do.
 */
const MiniSolarSystem = () => (
  <div className={styles.system} aria-hidden>
    <div className={styles.sun} style={{ width: px(SUN_RADIUS * 2) }} />

    {ORBITS.map((orbit) => (
      <div
        key={orbit.distance}
        className={styles.orbit}
        style={
          {
            width: px(orbit.distance * 2),
            '--period': `${orbit.periodS}s`,
            '--delay': `${orbit.delayS}s`,
          } as CSSProperties
        }
      >
        <div
          className={styles.planet}
          style={{ width: px(orbit.radius * 2) }}
        />
      </div>
    ))}
  </div>
);

export default MiniSolarSystem;
