import { useFrame } from '@react-three/fiber';
import type { RefObject } from 'react';
import type { Object3D } from 'three';
import {
  BODY_MOTION_FRAME_PRIORITY,
  getFrameHoursSinceJ2000,
} from '../../../../simulation/frameTime';

/** Clouds drift slightly faster than the surface. */
const CLOUD_SPEED_FACTOR = 1.05;
const TWO_PI = Math.PI * 2;

/** Spin angle after `hours`, for a body that turns once every `periodHours`. */
const getSpinAngle = (hours: number, periodHours: number) =>
  ((hours / periodHours) % 1) * TWO_PI;

interface Params {
  surfaceRef: RefObject<Object3D | null>;
  cloudRef?: RefObject<Object3D | null>;
  rotationPeriodHours: number;
}

/**
 * Spins the body around its local Y axis following the simulation clock: at
 * real time the Earth turns once a day, at "1 hora/s" once every 24 s. The
 * angle is computed from the time itself (not accumulated), so it is the same
 * whatever the frame rate, and going back in time turns it backwards.
 *
 * The refs must live inside the axial-tilt group, so the spin happens around
 * the tilted pole. Retrograde rotation is already encoded by an axial tilt
 * above 90° (Venus, Uranus), so the period sign is ignored to avoid flipping
 * it twice.
 */
export const useCelestialMotion = ({
  surfaceRef,
  cloudRef,
  rotationPeriodHours,
}: Params) => {
  const periodHours = Math.abs(rotationPeriodHours);

  useFrame(() => {
    if (periodHours === 0) return;
    const hours = getFrameHoursSinceJ2000();

    if (surfaceRef.current) {
      surfaceRef.current.rotation.y = getSpinAngle(hours, periodHours);
    }
    if (cloudRef?.current) {
      cloudRef.current.rotation.y = getSpinAngle(
        hours * CLOUD_SPEED_FACTOR,
        periodHours
      );
    }
  }, BODY_MOTION_FRAME_PRIORITY);
};
