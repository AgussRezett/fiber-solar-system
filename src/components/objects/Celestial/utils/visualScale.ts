import {
  HELIOCENTRIC_DISTANCE_KM_TO_UNITS,
  RADIUS_KM_TO_UNITS,
  SATELLITE_DISTANCE_KM_TO_UNITS,
  STAR_RADIUS_KM_TO_UNITS,
} from '../../../../consts/scales';
import { Vector3 } from 'three';
import { getBodyById } from '../../../../data/celestialBodies';
import type { CelestialBodyData } from '../../../../types/celestialBody.type';
import { dateToJulianDay } from './dateToJulian';
import {
  eclipticToScene,
  getEclipticPosition,
  getTrueAnomalyAt,
} from './orbitPosition';

/** Radius of the body in scene units. */
export const getVisualRadius = (body: CelestialBodyData) =>
  body.radiusKm *
  (body.type === 'star' ? STAR_RADIUS_KM_TO_UNITS : RADIUS_KM_TO_UNITS);

/** km → scene units factor for the body's orbit, based on what it orbits. */
export const getOrbitDistanceScale = (body: CelestialBodyData) => {
  const parent = body.parentId ? getBodyById(body.parentId) : undefined;
  return parent?.type === 'star'
    ? HELIOCENTRIC_DISTANCE_KM_TO_UNITS
    : SATELLITE_DISTANCE_KM_TO_UNITS;
};

/** Position of the body relative to its parent, in scene units, at `date`. */
export const getScenePositionAt = (body: CelestialBodyData, date: Date) => {
  const position = new Vector3();
  if (!body.orbit) return position;

  const trueAnomaly = getTrueAnomalyAt(body.orbit, dateToJulianDay(date));
  return eclipticToScene(
    getEclipticPosition(body.orbit, trueAnomaly),
    getOrbitDistanceScale(body),
    position
  );
};
