import { useLayoutEffect, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Object3D } from 'three';
import { KM_TO_UNITS } from '../../../../consts/scales';
import type { CelestialOrbit } from '../../../../types/celestialBody.type';
import {
  BODY_MOTION_FRAME_PRIORITY,
  getFrameJulianDay,
} from '../../../../simulation/frameTime';
import {
  eclipticToScene,
  getEclipticPosition,
  getTrueAnomalyAt,
} from '../utils/orbitPosition';

const placeAt = (
  object: Object3D,
  orbit: CelestialOrbit,
  julianDay: number
) => {
  const trueAnomaly = getTrueAnomalyAt(orbit, julianDay);
  eclipticToScene(
    getEclipticPosition(orbit, trueAnomaly),
    KM_TO_UNITS,
    object.position
  );
};

/**
 * Moves the body along its orbit (relative to its parent) following the
 * simulation clock. Runs before the camera follows its target, so the
 * camera never lags a frame behind.
 */
export const useOrbitalMotion = (
  bodyRef: RefObject<Object3D | null>,
  orbit: CelestialOrbit | undefined
) => {
  // Placed before the first paint, so nothing is ever drawn at the origin.
  useLayoutEffect(() => {
    if (bodyRef.current && orbit) {
      placeAt(bodyRef.current, orbit, getFrameJulianDay());
    }
  }, [bodyRef, orbit]);

  useFrame(() => {
    if (bodyRef.current && orbit) {
      placeAt(bodyRef.current, orbit, getFrameJulianDay());
    }
  }, BODY_MOTION_FRAME_PRIORITY);
};
