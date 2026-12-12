/**
 * Scene scale. The data is stored in real km and every km → scene-unit
 * conversion goes through this constant (see `Celestial/utils/visualScale.ts`).
 *
 * Radii and distances share one factor, so the scene is the real Solar System
 * at 1:1,000,000 — like NASA's Eyes. Navigation adapts to it: the free camera
 * moves relative to the nearest surface and transitions interpolate the
 * distance logarithmically.
 */
export const KM_TO_UNITS = 1 / 1_000;

/** Radius of the sky sphere, in scene units (it always follows the camera). */
export const GALAXY_RADIUS_UNITS = 1e9;
