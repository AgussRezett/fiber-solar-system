import { KM_TO_UNITS } from '../../../../consts/scales';
import type { CelestialBodyData } from '../../../../types/celestialBody.type';

/** Radius of the body in scene units. */
export const getVisualRadius = (body: CelestialBodyData) =>
  body.radiusKm * KM_TO_UNITS;
