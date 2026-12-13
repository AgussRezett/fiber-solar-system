import { useFrame } from '@react-three/fiber';
import type { RefObject } from 'react';
import type { Object3D } from 'three';
import {
  BODY_MOTION_FRAME_PRIORITY,
  getFrameHoursSinceJ2000,
} from '../../../../simulation/frameTime';

/** Clouds drift eastwards this fraction of a turn per rotation of the planet. */
const CLOUD_DRIFT = 0.05;
const TWO_PI = Math.PI * 2;

interface Params {
  cloudRef?: RefObject<Object3D | null>;
  rotationPeriodHours: number;
}

/**
 * Lets the clouds drift over the surface, a bit faster than the planet
 * turns (the planet itself is turned by useOrbitalMotion). The angle comes
 * from the time itself, so it is the same at any frame rate.
 */
export const useCelestialMotion = ({
  cloudRef,
  rotationPeriodHours,
}: Params) => {
  const periodHours = Math.abs(rotationPeriodHours);

  useFrame(() => {
    if (periodHours === 0 || !cloudRef?.current) return;
    const turns = (getFrameHoursSinceJ2000() * CLOUD_DRIFT) / periodHours;
    cloudRef.current.rotation.y = (turns % 1) * TWO_PI;
  }, BODY_MOTION_FRAME_PRIORITY);
};
