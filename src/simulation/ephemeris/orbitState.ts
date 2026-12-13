import { Vector3 } from 'three';

/**
 * Where a body is on its orbit at one instant, relative to its parent, in
 * scene axes and units: the ellipse (the osculating one, for bodies with a
 * full ephemeris) and the true anomaly on it. Every orbit is described like
 * this, whatever computed it, so the body and its orbit line always agree.
 */
export interface OrbitState {
  /** Semi-major axis, scene units. */
  semiMajorAxis: number;
  eccentricity: number;
  /** Unit vector towards the periapsis. */
  periapsis: Vector3;
  /** Unit vector 90° ahead of the periapsis, in the orbit's plane. */
  ahead: Vector3;
  /** Radians from the periapsis. */
  trueAnomaly: number;
}

export const createOrbitState = (): OrbitState => ({
  semiMajorAxis: 0,
  eccentricity: 0,
  periapsis: new Vector3(1, 0, 0),
  ahead: new Vector3(0, 0, -1),
  trueAnomaly: 0,
});

/** Position on the ellipse (relative to the focus) at a true anomaly. */
export const orbitPointAt = (
  state: OrbitState,
  trueAnomaly: number,
  target: Vector3
) => {
  const e = state.eccentricity;
  const r =
    (state.semiMajorAxis * (1 - e * e)) / (1 + e * Math.cos(trueAnomaly));
  return target
    .copy(state.periapsis)
    .multiplyScalar(r * Math.cos(trueAnomaly))
    .addScaledVector(state.ahead, r * Math.sin(trueAnomaly));
};

/**
 * Sets the orientation of the ellipse from classic elements (radians),
 * given the reference plane: its pole and the direction its longitudes
 * start from, both unit vectors in scene axes.
 */
export const setOrbitPlane = (
  state: OrbitState,
  plane: { pole: Vector3; origin: Vector3 },
  inclination: number,
  node: number,
  argumentOfPeriapsis: number
) => {
  // Base of the reference plane: origin, 90° ahead of it, pole.
  const x = plane.origin;
  const z = plane.pole;
  const y = scratchY.crossVectors(z, x);
  const cn = Math.cos(node);
  const sn = Math.sin(node);
  const ci = Math.cos(inclination);
  const si = Math.sin(inclination);
  const cw = Math.cos(argumentOfPeriapsis);
  const sw = Math.sin(argumentOfPeriapsis);
  // Perifocal axes in the plane's coordinates (the classic rotation matrix).
  const set = (target: Vector3, px: number, py: number, pz: number) =>
    target
      .copy(x)
      .multiplyScalar(px)
      .addScaledVector(y, py)
      .addScaledVector(z, pz);
  set(state.periapsis, cn * cw - sn * sw * ci, sn * cw + cn * sw * ci, sw * si);
  set(state.ahead, -cn * sw - sn * cw * ci, -sn * sw + cn * cw * ci, cw * si);
  return state;
};
const scratchY = new Vector3();

const radial = new Vector3();
const angular = new Vector3();
const eccentricityVector = new Vector3();

/**
 * Osculating ellipse from a position and velocity (scene axes, km and
 * km/s) and the gravitational parameter of the pair (km³/s²).
 */
export const setFromStateVector = (
  state: OrbitState,
  position: Vector3,
  velocity: Vector3,
  gm: number,
  kmToUnits: number
) => {
  const r = position.length();
  angular.crossVectors(position, velocity);
  eccentricityVector
    .crossVectors(velocity, angular)
    .divideScalar(gm)
    .addScaledVector(radial.copy(position).divideScalar(r), -1);
  const e = eccentricityVector.length();
  const normal = angular.normalize();
  if (e > 1e-9) {
    state.periapsis.copy(eccentricityVector).divideScalar(e);
  } else {
    state.periapsis.copy(position).divideScalar(r);
  }
  state.ahead.crossVectors(normal, state.periapsis);
  state.eccentricity = e;
  state.semiMajorAxis = (1 / (2 / r - velocity.lengthSq() / gm)) * kmToUnits;
  state.trueAnomaly = Math.atan2(
    position.dot(state.ahead),
    position.dot(state.periapsis)
  );
  return state;
};

/** Orbit normal (the direction of the angular momentum). */
export const orbitNormal = (state: OrbitState, target: Vector3) =>
  target.crossVectors(state.periapsis, state.ahead);
