import { Vector3 } from 'three';
import { KM_TO_UNITS } from '../../../../consts/scales';
import type { CelestialBodyData } from '../../../../types/celestialBody.type';
import { dateToJulianDay } from './dateToJulian';
import {
  eclipticToScene,
  getEclipticPosition,
  getTrueAnomalyAt,
} from './orbitPosition';

/** Radius of the body in scene units. */
export const getVisualRadius = (body: CelestialBodyData) =>
  body.radiusKm * KM_TO_UNITS;

/** Position of the body relative to its parent, in scene units, at `date`. */
export const getScenePositionAt = (body: CelestialBodyData, date: Date) => {
  const position = new Vector3();
  if (!body.orbit) return position;

  const trueAnomaly = getTrueAnomalyAt(body.orbit, dateToJulianDay(date));
  return eclipticToScene(
    getEclipticPosition(body.orbit, trueAnomaly),
    KM_TO_UNITS,
    position
  );
};
