import { useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3, type Object3D } from 'three';
import { getApparentSizePx } from '../utils/apparentSize';

/** Below this on-screen size (px) the overlay is fully visible. */
const FULLY_VISIBLE_BELOW_PX = 5;
/** Above this on-screen size (px) the overlay is hidden. */
const HIDDEN_ABOVE_PX = 25;
/** Exponential smoothing rate (≈ the previous 10%-per-frame lerp at 60 fps). */
const FADE_DAMPING = 6;
/** Snaps to the target when this close, so updates stop once settled. */
const OPACITY_SNAP_EPSILON = 0.002;

const getTargetOpacity = (sizePx: number) =>
  1 -
  MathUtils.clamp(
    (sizePx - FULLY_VISIBLE_BELOW_PX) /
      (HIDDEN_ABOVE_PX - FULLY_VISIBLE_BELOW_PX),
    0,
    1
  );

interface Params {
  targetRef: RefObject<Object3D | null>;
  /** Radius of the body in scene units. */
  radius: number;
  onOpacityChange: (opacity: number) => void;
}

/**
 * Fades an overlay (label, orbit line) in while its body is small on screen
 * and out as the body grows, the way NASA Eyes does.
 */
export const useApparentSizeFade = ({
  targetRef,
  radius,
  onOpacityChange,
}: Params) => {
  const opacity = useRef(0);
  const worldPosition = useRef(new Vector3());

  useFrame(({ camera, size }, delta) => {
    const target = targetRef.current;
    if (!target) return;

    target.getWorldPosition(worldPosition.current);
    const sizePx = getApparentSizePx(
      radius * 2,
      camera.position.distanceTo(worldPosition.current),
      camera,
      size.height
    );

    const targetOpacity = getTargetOpacity(sizePx);
    if (opacity.current === targetOpacity) return;

    let next = MathUtils.damp(
      opacity.current,
      targetOpacity,
      FADE_DAMPING,
      delta
    );
    if (Math.abs(next - targetOpacity) < OPACITY_SNAP_EPSILON)
      next = targetOpacity;

    opacity.current = next;
    onOpacityChange(next);
  });
};
