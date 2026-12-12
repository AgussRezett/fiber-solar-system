import { useFrame } from '@react-three/fiber';
import type { RefObject } from 'react';
import type { Object3D } from 'three';

/** Simulation speed-up applied to the spin of the bodies. */
const ROTATION_TIME_SCALE = 2000;
/** Clouds drift slightly faster than the surface. */
const CLOUD_SPEED_FACTOR = 1.05;

interface Params {
  surfaceRef: RefObject<Object3D | null>;
  cloudRef?: RefObject<Object3D | null>;
  rotationPeriodHours: number;
}

/**
 * Spins the body around its local Y axis. The refs must live inside the
 * axial-tilt group, so the spin happens around the tilted pole.
 *
 * Retrograde rotation is already encoded by an axial tilt above 90° (Venus,
 * Uranus), so the period sign is ignored to avoid flipping it twice.
 */
export const useCelestialMotion = ({
  surfaceRef,
  cloudRef,
  rotationPeriodHours,
}: Params) => {
  const periodSeconds = Math.abs(rotationPeriodHours) * 3600;
  const angularSpeed = periodSeconds > 0 ? (Math.PI * 2) / periodSeconds : 0;

  useFrame((_, delta) => {
    if (angularSpeed === 0) return;
    const rotationDelta = angularSpeed * delta * ROTATION_TIME_SCALE;

    if (surfaceRef.current) surfaceRef.current.rotation.y += rotationDelta;
    if (cloudRef?.current) {
      cloudRef.current.rotation.y += rotationDelta * CLOUD_SPEED_FACTOR;
    }
  });
};
