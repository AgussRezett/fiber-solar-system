import { useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3, type Object3D } from 'three';
import {
  getApparentSizePx,
  getOverlayOpacityForSize,
} from '../utils/apparentSize';

/** Exponential smoothing rate (≈ the previous 10%-per-frame lerp at 60 fps). */
export const FADE_DAMPING = 6;
/** Snaps to the target when this close, so updates stop once settled. */
export const OPACITY_SNAP_EPSILON = 0.002;

interface Params {
  targetRef: RefObject<Object3D | null>;
  /** Radius of the body in scene units. */
  radius: number;
  onOpacityChange: (opacity: number) => void;
}

/**
 * Fades an overlay in while its body is small on screen and out as the body
 * grows. Starts hidden and reports that once, so the overlay never draws
 * before the first measurement.
 */
export const useApparentSizeFade = ({
  targetRef,
  radius,
  onOpacityChange,
}: Params) => {
  const opacity = useRef<number | null>(null);
  const worldPosition = useRef(new Vector3());

  useFrame(({ camera, size }, delta) => {
    const target = targetRef.current;
    if (!target) return;

    if (opacity.current === null) {
      opacity.current = 0;
      onOpacityChange(0);
    }

    target.getWorldPosition(worldPosition.current);
    const sizePx = getApparentSizePx(
      radius * 2,
      camera.position.distanceTo(worldPosition.current),
      camera,
      size.height
    );

    const targetOpacity = getOverlayOpacityForSize(sizePx);
    if (opacity.current === targetOpacity) return;

    let next = MathUtils.damp(
      opacity.current,
      targetOpacity,
      FADE_DAMPING,
      delta
    );
    if (Math.abs(next - targetOpacity) < OPACITY_SNAP_EPSILON) {
      next = targetOpacity;
    }

    opacity.current = next;
    onOpacityChange(next);
  });
};
