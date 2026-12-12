/**
 * Scene scale. The data is stored in real km; every km → scene-unit conversion
 * goes through these constants (see `Celestial/utils/visualScale.ts`).
 *
 * Real proportions make the planets invisible next to their orbits, so some
 * axes are compressed on purpose:
 */

/** Planet and moon radii: 1 unit = 1,000 km (true scale between them). */
export const RADIUS_KM_TO_UNITS = 1 / 1_000;

/** Stars are shrunk 10× so the inner orbits are not swallowed by the Sun. */
export const STAR_RADIUS_KM_TO_UNITS = RADIUS_KM_TO_UNITS / 10;

/** Orbits around a star are compressed 100× relative to the radii. */
export const HELIOCENTRIC_DISTANCE_KM_TO_UNITS = RADIUS_KM_TO_UNITS / 100;

/** Orbits around a planet stay at true scale relative to the radii. */
export const SATELLITE_DISTANCE_KM_TO_UNITS = RADIUS_KM_TO_UNITS;

/** Radius of the sky sphere, in scene units (it always follows the camera). */
export const GALAXY_RADIUS_UNITS = 1_000_000;
