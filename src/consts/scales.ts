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
export const SKY_RADIUS_UNITS = 1e9;

/** Astronomical unit (mean Earth–Sun distance), in km. */
export const AU_KM = 149_597_870.7;
/** Parsec, in km (~3.26 light-years). */
export const PARSEC_KM = 3.085_677_6e13;

export const AU_UNITS = AU_KM * KM_TO_UNITS;
export const PARSEC_UNITS = PARSEC_KM * KM_TO_UNITS;
export const KILOPARSEC_UNITS = PARSEC_UNITS * 1_000;
