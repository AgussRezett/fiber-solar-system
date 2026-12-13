import { MathUtils, Vector3 } from 'three';
import { GeoMoonState, JupiterMoons, MakeTime } from 'astronomy-engine';
import type {
  CelestialBodyData,
  CelestialOrbit,
} from '../../types/celestialBody.type';
import { AU_KM, KM_TO_UNITS } from '../../consts/scales';
import moonEphemerides from '../../data/moonEphemerides.json';
import {
  CELESTIAL_NORTH,
  equatorialToScene,
  raDecToScene,
  TDB_MINUS_UTC_DAYS,
} from './frames';
import {
  createOrbitState,
  orbitPointAt,
  setFromStateVector,
  setOrbitPlane,
  type OrbitState,
} from './orbitState';

/**
 * Where each body is, relative to its parent:
 *
 * - The Moon and Jupiter's Galilean moons: astronomy-engine (MIT), with
 *   full lunar and satellite theories; their ellipse is the osculating one.
 * - The other moons: mean elements with their precession, fitted to JPL
 *   Horizons (data/moonEphemerides.json, scripts/fit-moon-ephemerides.mjs).
 * - Planets and dwarf planets: their Keplerian elements (data/).
 *
 * Every frame each body's state is computed once and shared by its motion,
 * its orbit line and the shadows.
 */

const SECONDS_PER_DAY = 86400;
const AU_PER_DAY_TO_KM_PER_S = AU_KM / SECONDS_PER_DAY;
const TWO_PI = Math.PI * 2;

/** GM of the planet plus the moon, km³/s², for the osculating ellipses. */
const EARTH_MOON_GM = 398600.4418 + 4902.8;
const JUPITER_GM = 126686534;
const GALILEAN_GM = {
  MO_IO: 5959.9,
  MO_EUROPA: 3202.7,
  MO_GANYMEDE: 9887.8,
  MO_CALLISTO: 7179.3,
} as const;
type GalileanId = keyof typeof GALILEAN_GM;
const GALILEAN_KEYS: Record<
  GalileanId,
  'io' | 'europa' | 'ganymede' | 'callisto'
> = {
  MO_IO: 'io',
  MO_EUROPA: 'europa',
  MO_GANYMEDE: 'ganymede',
  MO_CALLISTO: 'callisto',
};

interface FittedMoon {
  poleRaDeg: number;
  poleDecDeg: number;
  aKm: number;
  e: number;
  iDeg: number;
  nodeDeg: number;
  nodeRateDegPerDay: number;
  periDeg: number;
  periRateDegPerDay: number;
  lambdaDeg: number;
  meanMotionDegPerDay: number;
  libration?: { periodDays: number; sinDeg: number; cosDeg: number };
}
const FITTED = moonEphemerides.moons as Record<string, FittedMoon>;
const FITTED_EPOCH = moonEphemerides.epochJdTdb;

const ECLIPTIC_PLANE = {
  pole: new Vector3(0, 1, 0),
  origin: new Vector3(1, 0, 0),
};

/** Reference planes of the fitted moons (scene axes), computed once. */
const fittedPlanes = new Map(
  Object.entries(FITTED).map(([id, moon]) => {
    const pole = raDecToScene(moon.poleRaDeg, moon.poleDecDeg, new Vector3());
    const origin = new Vector3()
      .crossVectors(CELESTIAL_NORTH, pole)
      .normalize();
    return [id, { pole, origin }];
  })
);

/** Solves Kepler's equation M = E − e·sin(E), returns the true anomaly. */
const trueAnomalyFromMean = (meanAnomaly: number, e: number) => {
  const M = MathUtils.euclideanModulo(meanAnomaly + Math.PI, TWO_PI) - Math.PI;
  let E = e < 0.8 ? M : Math.PI;
  for (let i = 0; i < 12; i++) {
    const delta = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= delta;
    if (Math.abs(delta) < 1e-12) break;
  }
  return (
    2 *
    Math.atan2(
      Math.sqrt(1 + e) * Math.sin(E / 2),
      Math.sqrt(1 - e) * Math.cos(E / 2)
    )
  );
};

const keplerState = (
  state: OrbitState,
  orbit: CelestialOrbit,
  julianDay: number
) => {
  const meanAnomaly =
    MathUtils.degToRad(orbit.meanAnomalyAtEpochDeg) +
    (TWO_PI / orbit.periodDays) * (julianDay - orbit.epochJulianDay);
  setOrbitPlane(
    state,
    ECLIPTIC_PLANE,
    MathUtils.degToRad(orbit.inclinationDeg),
    MathUtils.degToRad(orbit.longitudeOfAscendingNodeDeg),
    MathUtils.degToRad(orbit.argumentOfPeriapsisDeg)
  );
  state.semiMajorAxis = orbit.semiMajorAxisKm * KM_TO_UNITS;
  state.eccentricity = orbit.eccentricity;
  state.trueAnomaly = trueAnomalyFromMean(meanAnomaly, orbit.eccentricity);
  return state;
};

const fittedState = (
  state: OrbitState,
  id: string,
  moon: FittedMoon,
  julianDay: number
) => {
  const days = julianDay + TDB_MINUS_UTC_DAYS - FITTED_EPOCH;
  const node = MathUtils.degToRad(moon.nodeDeg + moon.nodeRateDegPerDay * days);
  const periapsis = MathUtils.degToRad(
    moon.periDeg + moon.periRateDegPerDay * days
  );
  let meanLongitude = moon.lambdaDeg + moon.meanMotionDegPerDay * days;
  if (moon.libration) {
    const phase = (TWO_PI * days) / moon.libration.periodDays;
    meanLongitude +=
      moon.libration.sinDeg * Math.sin(phase) +
      moon.libration.cosDeg * Math.cos(phase);
  }
  setOrbitPlane(
    state,
    fittedPlanes.get(id)!,
    MathUtils.degToRad(moon.iDeg),
    node,
    periapsis - node
  );
  state.semiMajorAxis = moon.aKm * KM_TO_UNITS;
  state.eccentricity = moon.e;
  state.trueAnomaly = trueAnomalyFromMean(
    MathUtils.degToRad(meanLongitude) - periapsis,
    moon.e
  );
  return state;
};

const position = new Vector3();
const velocity = new Vector3();

/** State vector in EQJ (AU, AU/day) → osculating ellipse in scene axes. */
const stateVectorState = (
  state: OrbitState,
  vector: {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
  },
  gm: number
) => {
  equatorialToScene(vector.x, vector.y, vector.z, position).multiplyScalar(
    AU_KM
  );
  equatorialToScene(vector.vx, vector.vy, vector.vz, velocity).multiplyScalar(
    AU_PER_DAY_TO_KM_PER_S
  );
  return setFromStateVector(state, position, velocity, gm, KM_TO_UNITS);
};

/** Converts a Julian day (UTC) to the Date astronomy-engine expects. */
const julianDayToDate = (julianDay: number) =>
  new Date((julianDay - 2440587.5) * SECONDS_PER_DAY * 1000);

/** Computed this frame: state per body, and the day it is for. */
const cache = new Map<string, { julianDay: number; state: OrbitState }>();
/** Jupiter's moons come together: one call per frame for the four. */
let galileanCache: {
  julianDay: number;
  moons: ReturnType<typeof JupiterMoons>;
} | null = null;

/** True if this body is placed by an ephemeris rather than fixed elements. */
export const hasEphemeris = (id: string) =>
  id === 'MO_MOON' || id in GALILEAN_GM || id in FITTED;

/**
 * Orbit state of a body (relative to its parent) at a Julian day (UTC).
 * The returned object is shared: read it, do not keep it.
 */
export const getOrbitState = (
  body: CelestialBodyData,
  julianDay: number
): OrbitState | null => {
  if (!body.orbit) return null;
  let entry = cache.get(body.id);
  if (entry?.julianDay === julianDay) return entry.state;
  if (!entry) {
    entry = { julianDay, state: createOrbitState() };
    cache.set(body.id, entry);
  }
  entry.julianDay = julianDay;
  const { state } = entry;

  if (body.id === 'MO_MOON') {
    stateVectorState(
      state,
      GeoMoonState(MakeTime(julianDayToDate(julianDay))),
      EARTH_MOON_GM
    );
  } else if (body.id in GALILEAN_GM) {
    if (galileanCache?.julianDay !== julianDay) {
      galileanCache = {
        julianDay,
        moons: JupiterMoons(MakeTime(julianDayToDate(julianDay))),
      };
    }
    const id = body.id as GalileanId;
    stateVectorState(
      state,
      galileanCache.moons[GALILEAN_KEYS[id]],
      JUPITER_GM + GALILEAN_GM[id]
    );
  } else if (body.id in FITTED) {
    fittedState(state, body.id, FITTED[body.id], julianDay);
  } else {
    keplerState(state, body.orbit, julianDay);
  }
  return state;
};

/** Position of a body relative to its parent (scene units) at a Julian day. */
export const getRelativePosition = (
  body: CelestialBodyData,
  julianDay: number,
  target: Vector3
) => {
  const state = getOrbitState(body, julianDay);
  if (!state) return target.set(0, 0, 0);
  return orbitPointAt(state, state.trueAnomaly, target);
};
