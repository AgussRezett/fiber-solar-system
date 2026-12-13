import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import type { CelestialBodyData } from '../../types/celestialBody.type';
import { getOrbitState } from './bodyEphemeris';
import { orbitNormal, orbitPointAt } from './orbitState';
import {
  CELESTIAL_NORTH,
  J2000_JULIAN_DAY,
  raDecToScene,
  TDB_MINUS_UTC_DAYS,
} from './frames';

/**
 * How each body is turned at a given instant: the direction of its north
 * pole and how far it has spun, from the IAU Working Group on Cartographic
 * Coordinates and Rotational Elements (Archinal et al. 2011, 2018):
 *
 *   pole: right ascension α0 + α1·T and declination δ0 + δ1·T (T in
 *         Julian centuries from J2000),
 *   prime meridian: W = W0 + W1·d (d in days), the angle along the equator
 *         from its ascending node on the ICRF equator, eastwards.
 *
 * With them the rings and the moons line up, the planets lean the right
 * way, and the Earth faces the Sun with the right side at the right time.
 * The moons are tidally locked: their pole is their orbit's normal and
 * their 0° meridian faces the planet.
 *
 * In the body's local frame +Y is the north pole and +X the 0° meridian,
 * which is where Three.js' sphere puts the middle of the texture.
 */
interface IauRotation {
  ra: [number, number];
  dec: [number, number];
  w: [number, number];
  /** Extra terms, for Neptune. */
  adjust?: (T: number) => { ra: number; dec: number; w: number };
}

const IAU: Record<string, IauRotation> = {
  SOL_001: { ra: [286.13, 0], dec: [63.87, 0], w: [84.176, 14.1844] },
  PL_MERCURY: {
    ra: [281.0103, -0.0328],
    dec: [61.4155, -0.0049],
    w: [329.5988, 6.1385108],
  },
  PL_VENUS: { ra: [272.76, 0], dec: [67.16, 0], w: [160.2, -1.4813688] },
  PL_EARTH: { ra: [0, -0.641], dec: [90, -0.557], w: [190.147, 360.9856235] },
  PL_MARS: {
    ra: [317.68143, -0.1061],
    dec: [52.8865, -0.0609],
    w: [176.63, 350.89198226],
  },
  PL_JUPITER: {
    ra: [268.056595, -0.006499],
    dec: [64.495303, 0.002413],
    w: [284.95, 870.536],
  },
  PL_SATURN: {
    ra: [40.589, -0.036],
    dec: [83.537, -0.004],
    w: [38.9, 810.7939024],
  },
  PL_URANUS: { ra: [257.311, 0], dec: [-15.175, 0], w: [203.81, -501.1600928] },
  PL_NEPTUNE: {
    ra: [299.36, 0],
    dec: [43.46, 0],
    w: [253.18, 536.3128492],
    adjust: (T) => {
      const N = MathUtils.degToRad(357.85 + 52.316 * T);
      return {
        ra: 0.7 * Math.sin(N),
        dec: -0.51 * Math.cos(N),
        w: -0.48 * Math.sin(N),
      };
    },
  },
  DW_CERES: { ra: [291.418, 0], dec: [66.764, 0], w: [170.65, 952.1532] },
  DW_PLUTO: { ra: [132.993, 0], dec: [-6.163, 0], w: [302.695, 56.3625225] },
};

const pole = new Vector3();
const node = new Vector3();
const meridian = new Vector3();
const across = new Vector3();
const west = new Vector3();
const toParent = new Vector3();
const basis = new Matrix4();
const fallbackTilt = new Quaternion();
const fallbackSpin = new Quaternion();
const Z_AXIS = new Vector3(0, 0, 1);
const Y_AXIS = new Vector3(0, 1, 0);

/** Local frame from the pole and the 0° meridian (both unit, orthogonal). */
const setFromPoleAndMeridian = (target: Quaternion) => {
  // Local axes: X = meridian, Y = pole, Z = X × Y (west: east is −Z).
  west.crossVectors(meridian, pole);
  basis.makeBasis(meridian, pole, west);
  return target.setFromRotationMatrix(basis);
};

/**
 * Orientation of a body (in its parent's frame, which has no rotation) at
 * a Julian day (UTC).
 */
export const getBodyOrientation = (
  body: CelestialBodyData,
  julianDay: number,
  target: Quaternion
) => {
  const iau = IAU[body.id];
  if (iau) {
    const d = julianDay + TDB_MINUS_UTC_DAYS - J2000_JULIAN_DAY;
    const T = d / 36525;
    const extra = iau.adjust?.(T) ?? { ra: 0, dec: 0, w: 0 };
    raDecToScene(
      iau.ra[0] + iau.ra[1] * T + extra.ra,
      iau.dec[0] + iau.dec[1] * T + extra.dec,
      pole
    );
    // Ascending node of the equator on the ICRF equator, then W eastwards.
    node.crossVectors(CELESTIAL_NORTH, pole).normalize();
    const w = MathUtils.degToRad(iau.w[0] + iau.w[1] * d + extra.w);
    meridian
      .copy(node)
      .multiplyScalar(Math.cos(w))
      .addScaledVector(across.crossVectors(pole, node), Math.sin(w));
    return setFromPoleAndMeridian(target);
  }

  // Tidally locked moons: pole along the orbit normal, 0° towards the planet.
  const state = getOrbitState(body, julianDay);
  if (body.type === 'satellite' && state) {
    orbitNormal(state, pole).normalize();
    orbitPointAt(state, state.trueAnomaly, toParent).negate();
    meridian
      .copy(toParent)
      .addScaledVector(pole, -toParent.dot(pole))
      .normalize();
    return setFromPoleAndMeridian(target);
  }

  // Anything else: the obliquity as a tilt, then the spin.
  const hours = (julianDay - J2000_JULIAN_DAY) * 24;
  const period = Math.abs(body.rotation.periodHours);
  const spin = period === 0 ? 0 : ((hours / period) % 1) * Math.PI * 2;
  fallbackTilt.setFromAxisAngle(
    Z_AXIS,
    MathUtils.degToRad(body.rotation.axialTiltDeg)
  );
  fallbackSpin.setFromAxisAngle(Y_AXIS, spin);
  return target.copy(fallbackTilt).multiply(fallbackSpin);
};

/** Direction of a body's north pole (scene axes) at a Julian day. */
export const getBodyPole = (
  body: CelestialBodyData,
  julianDay: number,
  target: Vector3
) => {
  getBodyOrientation(body, julianDay, scratchQuaternion);
  return target.copy(Y_AXIS).applyQuaternion(scratchQuaternion);
};
const scratchQuaternion = new Quaternion();
