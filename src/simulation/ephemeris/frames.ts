import { MathUtils, Vector3 } from 'three';

/** Obliquity of the ecliptic at J2000 (IAU 1976), in radians. */
const OBLIQUITY = MathUtils.degToRad(23.4392911);
const COS_OBLIQUITY = Math.cos(OBLIQUITY);
const SIN_OBLIQUITY = Math.sin(OBLIQUITY);

/**
 * Ecliptic coordinates (X → vernal equinox, Z → ecliptic north) to scene
 * coordinates (Three.js, Y up). It is a −90° rotation around X, so the
 * handedness is preserved and orbits stay counter-clockwise seen from +Y.
 */
export const eclipticToScene = (
  x: number,
  y: number,
  z: number,
  target: Vector3
) => target.set(x, z, -y);

/**
 * ICRF / J2000 equatorial coordinates (X → vernal equinox, Z → celestial
 * north) to scene coordinates: first to the ecliptic (Z → ecliptic north),
 * then to Three.js axes, like eclipticToScene. Units are kept.
 */
export const equatorialToScene = (
  x: number,
  y: number,
  z: number,
  target: Vector3
) => {
  const eclipticY = y * COS_OBLIQUITY + z * SIN_OBLIQUITY;
  const eclipticZ = -y * SIN_OBLIQUITY + z * COS_OBLIQUITY;
  return eclipticToScene(x, eclipticY, eclipticZ, target);
};

/** Unit vector (scene axes) towards a right ascension and declination. */
export const raDecToScene = (
  raDeg: number,
  decDeg: number,
  target: Vector3
) => {
  const ra = MathUtils.degToRad(raDeg);
  const dec = MathUtils.degToRad(decDeg);
  return equatorialToScene(
    Math.cos(dec) * Math.cos(ra),
    Math.cos(dec) * Math.sin(ra),
    Math.sin(dec),
    target
  );
};

/** The celestial (ICRF) north pole, in scene axes. */
export const CELESTIAL_NORTH = raDecToScene(0, 90, new Vector3());

/**
 * TDB − UTC in days: 32.184 s (TT − TAI) plus 37 leap seconds (since
 * 2017). Good to a second for decades around now, which is plenty.
 */
export const TDB_MINUS_UTC_DAYS = 69.184 / 86400;

export const J2000_JULIAN_DAY = 2451545.0;
