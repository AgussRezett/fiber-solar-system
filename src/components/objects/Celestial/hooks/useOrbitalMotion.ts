import { useLayoutEffect, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Object3D } from 'three';
import type { CelestialBodyData } from '../../../../types/celestialBody.type';
import {
  BODY_MOTION_FRAME_PRIORITY,
  getFrameJulianDay,
} from '../../../../simulation/frameTime';
import { getRelativePosition } from '../../../../simulation/ephemeris/bodyEphemeris';
import { getBodyOrientation } from '../../../../simulation/ephemeris/bodyOrientation';

const place = (
  body: CelestialBodyData,
  bodyRef: RefObject<Object3D | null>,
  orientationRef: RefObject<Object3D | null>
) => {
  const julianDay = getFrameJulianDay();
  if (bodyRef.current && body.orbit) {
    getRelativePosition(body, julianDay, bodyRef.current.position);
  }
  if (orientationRef.current) {
    getBodyOrientation(body, julianDay, orientationRef.current.quaternion);
  }
};

/**
 * Moves the body along its orbit (relative to its parent) and turns it
 * (pole and spin) following the simulation clock. Runs before the camera
 * follows its target, so the camera never lags a frame behind.
 *
 * `bodyRef` only moves (its children, the moons, must not turn with it);
 * `orientationRef`, inside it, holds the surface, rings and atmosphere.
 */
export const useOrbitalMotion = (
  body: CelestialBodyData,
  bodyRef: RefObject<Object3D | null>,
  orientationRef: RefObject<Object3D | null>
) => {
  // Placed before the first paint, so nothing is ever drawn at the origin.
  useLayoutEffect(() => {
    place(body, bodyRef, orientationRef);
  }, [body, bodyRef, orientationRef]);

  useFrame(() => {
    place(body, bodyRef, orientationRef);
  }, BODY_MOTION_FRAME_PRIORITY);
};
