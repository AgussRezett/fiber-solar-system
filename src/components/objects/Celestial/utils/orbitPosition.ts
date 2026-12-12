import { MathUtils, type Vector3 } from 'three';
import type { CelestialOrbit } from '../../../../types/celestialBody.type';

export interface EclipticPosition {
  x: number;
  y: number;
  z: number;
}

type OrbitShape = Omit<
  CelestialOrbit,
  'meanAnomalyAtEpochDeg' | 'periodDays' | 'epochJulianDay'
>;

const KEPLER_MAX_ITERATIONS = 10;
const KEPLER_TOLERANCE = 1e-10;

/** Solves Kepler's equation M = E − e·sin(E) with Newton–Raphson. */
const solveEccentricAnomaly = (meanAnomaly: number, eccentricity: number) => {
  let E = eccentricity < 0.8 ? meanAnomaly : Math.PI;
  for (let i = 0; i < KEPLER_MAX_ITERATIONS; i++) {
    const delta =
      (E - eccentricity * Math.sin(E) - meanAnomaly) /
      (1 - eccentricity * Math.cos(E));
    E -= delta;
    if (Math.abs(delta) < KEPLER_TOLERANCE) break;
  }
  return E;
};

/** True anomaly (rad) of the body at the given Julian day. */
export const getTrueAnomalyAt = (orbit: CelestialOrbit, julianDay: number) => {
  const meanMotion = (2 * Math.PI) / orbit.periodDays;
  const meanAnomaly =
    MathUtils.degToRad(orbit.meanAnomalyAtEpochDeg) +
    meanMotion * (julianDay - orbit.epochJulianDay);

  const e = orbit.eccentricity;
  const E = solveEccentricAnomaly(meanAnomaly, e);

  return (
    2 *
    Math.atan2(
      Math.sqrt(1 + e) * Math.sin(E / 2),
      Math.sqrt(1 - e) * Math.cos(E / 2)
    )
  );
};

/**
 * Position (km) on the orbit for a given true anomaly, in ecliptic
 * coordinates: X → vernal equinox, Z → ecliptic north.
 */
export const getEclipticPosition = (
  orbit: OrbitShape,
  trueAnomaly: number
): EclipticPosition => {
  const { semiMajorAxisKm: a, eccentricity: e } = orbit;
  const r = (a * (1 - e * e)) / (1 + e * Math.cos(trueAnomaly));

  const i = MathUtils.degToRad(orbit.inclinationDeg);
  const Ω = MathUtils.degToRad(orbit.longitudeOfAscendingNodeDeg);
  const ω = MathUtils.degToRad(orbit.argumentOfPeriapsisDeg);

  const cosΩ = Math.cos(Ω);
  const sinΩ = Math.sin(Ω);
  const cosI = Math.cos(i);
  const sinI = Math.sin(i);
  const cosU = Math.cos(ω + trueAnomaly);
  const sinU = Math.sin(ω + trueAnomaly);

  return {
    x: r * (cosΩ * cosU - sinΩ * sinU * cosI),
    y: r * (sinΩ * cosU + cosΩ * sinU * cosI),
    z: r * (sinU * sinI),
  };
};

/**
 * Converts ecliptic coordinates (Z up) to scene coordinates (Three.js, Y up)
 * applying the km → units scale. It is a −90° rotation around X, so the
 * handedness is preserved and orbits stay counter-clockwise seen from +Y.
 */
export const eclipticToScene = (
  position: EclipticPosition,
  scale: number,
  target: Vector3
) => target.set(position.x * scale, position.z * scale, -position.y * scale);
