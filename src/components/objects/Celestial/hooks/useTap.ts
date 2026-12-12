import { useRef } from 'react';
import { DRAG_THRESHOLD } from '../../../camera/consts/camera.constants';

/** What both DOM and R3F pointer events provide. */
interface TapPointerEvent {
  clientX: number;
  clientY: number;
  stopPropagation: () => void;
}

/**
 * Fires `onTap` when the pointer is pressed and released on the same element
 * without dragging.
 *
 * Built on pointerdown/pointerup instead of `click` because TrackballControls
 * calls preventDefault() on touchstart, and mobile browsers then never emit a
 * click on the canvas. The drag threshold keeps a camera rotation that ends
 * over a body from navigating to it.
 */
export const useTap = (onTap: () => void, maxDistancePx = DRAG_THRESHOLD) => {
  const pressedAt = useRef<{ x: number; y: number } | null>(null);

  return {
    onPointerDown: (event: TapPointerEvent) => {
      event.stopPropagation();
      pressedAt.current = { x: event.clientX, y: event.clientY };
    },
    onPointerUp: (event: TapPointerEvent) => {
      const start = pressedAt.current;
      pressedAt.current = null;
      if (!start) return;

      event.stopPropagation();
      const distance = Math.hypot(
        event.clientX - start.x,
        event.clientY - start.y
      );
      if (distance <= maxDistancePx) onTap();
    },
  };
};
