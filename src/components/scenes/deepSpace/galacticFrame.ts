import { Matrix4, MathUtils, Quaternion, Vector3 } from 'three';
import { KILOPARSEC_UNITS } from '../../../consts/scales';

/** Obliquity of the ecliptic at J2000 (equatorial → ecliptic). */
const OBLIQUITY = MathUtils.degToRad(23.4392811);

/**
 * Direction of a point of the sky given in equatorial J2000 coordinates
 * (right ascension, declination, in degrees), in scene axes (see
 * eclipticToScene: ecliptic north is +Y).
 */
export const equatorialToSceneDirection = (
  rightAscensionDeg: number,
  declinationDeg: number,
  target = new Vector3()
) => {
  const ra = MathUtils.degToRad(rightAscensionDeg);
  const dec = MathUtils.degToRad(declinationDeg);
  const x = Math.cos(dec) * Math.cos(ra);
  const y = Math.cos(dec) * Math.sin(ra);
  const z = Math.sin(dec);
  const eclipticY = y * Math.cos(OBLIQUITY) + z * Math.sin(OBLIQUITY);
  const eclipticZ = -y * Math.sin(OBLIQUITY) + z * Math.cos(OBLIQUITY);
  return target.set(x, eclipticZ, -eclipticY).normalize();
};

// IAU galactic coordinate system, in equatorial J2000.
/** Galactic centre (Sagittarius A*). */
const GALACTIC_CENTRE = equatorialToSceneDirection(266.4051, -28.936175);
/** North galactic pole. */
const GALACTIC_NORTH_POLE = equatorialToSceneDirection(192.85948, 27.12825);

/**
 * Distance from the Sun to the galactic centre, in kpc (the galaxy texture is
 * baked with the same value, see scripts/galaxy).
 */
export const SUN_GALACTIC_RADIUS_KPC = 8.2;

/** Galactic axes in scene coordinates (unit vectors). */
const GALACTIC_AXES = (() => {
  const towardsCentre = GALACTIC_CENTRE.clone();
  // The two IAU directions are perpendicular up to rounding: make it exact.
  const north = GALACTIC_NORTH_POLE.clone()
    .addScaledVector(towardsCentre, -GALACTIC_NORTH_POLE.dot(towardsCentre))
    .normalize();
  const longitude90 = new Vector3().crossVectors(north, towardsCentre);
  return { towardsCentre, longitude90, north };
})();

/** The galactic centre (Sagittarius A*), in scene units. */
export const getGalacticCentre = (
  sunPosition: Vector3,
  target = new Vector3()
) =>
  target
    .copy(sunPosition)
    .addScaledVector(
      GALACTIC_AXES.towardsCentre,
      SUN_GALACTIC_RADIUS_KPC * KILOPARSEC_UNITS
    );

/**
 * Places the galaxy model, which is built in kpc in its own frame, in the
 * scene. That frame has:
 *  - x: from the Sun towards the galactic centre (galactic longitude 0°),
 *  - y: galactic longitude 90°, the direction the Sun orbits in,
 *  - z: north galactic pole,
 * with the origin at the galactic centre, so the Sun sits at
 * (−SUN_GALACTIC_RADIUS_KPC, 0, 0). Seen from the north pole the galaxy turns
 * clockwise.
 */
export const getGalaxyMatrix = (
  sunPosition: Vector3,
  target = new Matrix4()
) => {
  const { towardsCentre, longitude90, north } = GALACTIC_AXES;
  const centre = getGalacticCentre(sunPosition);
  return target
    .makeBasis(towardsCentre, longitude90, north)
    .scale(new Vector3().setScalar(KILOPARSEC_UNITS))
    .setPosition(centre);
};

/**
 * Rotation of the sky sphere. The photo is an equirectangular map in
 * galactic coordinates: galactic centre in the middle, longitude growing to
 * the left and the north galactic pole at the bottom. Fitted against the 20
 * brightest stars. On a SphereGeometry that puts the galactic axes
 * (x, y, z) on the sphere's local (x, z, −y).
 */
export const getSkyOrientation = (target = new Quaternion()) => {
  const { towardsCentre, longitude90, north } = GALACTIC_AXES;
  return target.setFromRotationMatrix(
    new Matrix4().makeBasis(towardsCentre, north.clone().negate(), longitude90)
  );
};
