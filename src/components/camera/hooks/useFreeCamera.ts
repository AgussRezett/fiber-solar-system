import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';
import { CAMERA_MODE } from '../../../types/cameraModes.type';
import { useCameraStore } from '../../../store/useCameraStore';
import { useCameraSettingsStore } from '../../../store/useCameraSettingsStore';
import { getRegisteredBodies } from '../../../store/bodyRegistry';
import {
  LOOK_DAMPING,
  MAX_CAMERA_DISTANCE,
  MIN_MOVE_SPEED,
  WHEEL_SPEED_SENSITIVITY,
} from '../consts/camera.constants';

interface DragState {
  x: number;
  y: number;
  /** True once the pointer moved past the drag threshold. */
  active: boolean;
}

const isFreeMode = () => useCameraStore.getState().mode === CAMERA_MODE.FREE;
const getSettings = () => useCameraSettingsStore.getState();

/** Below this (rad) the view has caught up with the mouse. */
const LOOK_EPSILON = 1e-5;

/** Largest fraction of the distance to the nearest surface covered per frame. */
const MAX_STEP_FRACTION = 0.5;

const moveDirection = new Vector3();
const bodyPosition = new Vector3();

/** Distance from `point` to the closest body surface, in scene units. */
const getDistanceToNearestSurface = (point: Vector3) => {
  let nearest = Infinity;
  for (const [, body] of getRegisteredBodies()) {
    body.object.getWorldPosition(bodyPosition);
    nearest = Math.min(nearest, point.distanceTo(bodyPosition) - body.radius);
  }
  return Math.max(nearest, 0);
};

/**
 * Fly camera: drag to look around (pointer lock), WASD / Space / Ctrl to move,
 * Shift to boost, wheel while dragging to change speed. Escape enters this mode.
 *
 * At real scale a fixed speed is either useless near a moon or endless between
 * planets, so the speed is a fraction of the distance to the nearest surface:
 * it slows down when approaching a body and never goes through it.
 *
 * Listeners are bound once and read the stores at event time, so they never
 * hold stale values and never need to be re-bound.
 */
export const useFreeCamera = () => {
  const camera = useThree((state) => state.camera);
  const domElement = useThree((state) => state.gl.domElement);

  const pressedKeys = useRef(new Set<string>());
  const drag = useRef<DragState | null>(null);
  /** Where the mouse wants the view; the camera eases towards it. */
  const look = useRef({ yaw: 0, pitch: 0 });
  const easingLook = useRef(false);
  const speedFactor = useRef(getSettings().speedFactor);

  useEffect(
    () =>
      useCameraSettingsStore.subscribe((settings, previous) => {
        if (settings.speedFactor !== previous.speedFactor) {
          speedFactor.current = settings.speedFactor;
        }
      }),
    []
  );

  useEffect(() => {
    const keys = pressedKeys.current;
    const isPointerLocked = () => document.pointerLockElement === domElement;

    const onKeyDown = (event: KeyboardEvent) => {
      keys.add(event.code);
      if (event.code === 'Escape') useCameraStore.getState().enterFreeMode();
    };
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.code);
    const onBlur = () => keys.clear();

    const onMouseDown = (event: MouseEvent) => {
      if (!isFreeMode() || event.button !== 0) return;

      drag.current = { x: event.clientX, y: event.clientY, active: false };
      // Read yaw/pitch in the same order they are written, or the view jumps.
      camera.rotation.reorder('YXZ');
      // Still easing from the last drag: keep aiming where it was heading.
      if (!easingLook.current) {
        look.current = { yaw: camera.rotation.y, pitch: camera.rotation.x };
      }
    };

    const onMouseUp = () => {
      drag.current = null;
      if (isPointerLocked()) document.exitPointerLock();
    };

    const onMouseMove = (event: MouseEvent) => {
      const state = drag.current;
      if (!state || !isFreeMode()) return;

      const { sensitivity, maxPitch, dragThreshold } = getSettings();
      const locked = isPointerLocked();
      const dx = locked ? event.movementX : event.clientX - state.x;
      const dy = locked ? event.movementY : event.clientY - state.y;

      if (!state.active) {
        if (Math.hypot(dx, dy) < dragThreshold) return;
        state.active = true;
        domElement.requestPointerLock();
      }

      look.current.yaw -= dx * sensitivity;
      look.current.pitch = MathUtils.clamp(
        look.current.pitch - dy * sensitivity,
        -maxPitch,
        maxPitch
      );
      easingLook.current = true;

      state.x = event.clientX;
      state.y = event.clientY;
    };

    const onWheel = (event: WheelEvent) => {
      if (!isFreeMode() || !drag.current?.active) return;

      const { minSpeedFactor, maxSpeedFactor } = getSettings();
      speedFactor.current = MathUtils.clamp(
        speedFactor.current * Math.exp(-event.deltaY * WHEEL_SPEED_SENSITIVITY),
        minSpeedFactor,
        maxSpeedFactor
      );
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('wheel', onWheel);
    };
  }, [camera, domElement]);

  useFrame((state, delta) => {
    if (!isFreeMode()) {
      easingLook.current = false;
      return;
    }

    if (easingLook.current) {
      // Ease towards the mouse instead of snapping to it.
      const { rotation } = state.camera;
      rotation.order = 'YXZ';
      rotation.y = MathUtils.damp(
        rotation.y,
        look.current.yaw,
        LOOK_DAMPING,
        delta
      );
      rotation.x = MathUtils.damp(
        rotation.x,
        look.current.pitch,
        LOOK_DAMPING,
        delta
      );
      easingLook.current =
        Math.abs(rotation.y - look.current.yaw) > LOOK_EPSILON ||
        Math.abs(rotation.x - look.current.pitch) > LOOK_EPSILON;
    }

    const keys = pressedKeys.current;
    const axis = (positive: string, negative: string) =>
      (keys.has(positive) ? 1 : 0) - (keys.has(negative) ? 1 : 0);

    moveDirection.set(
      axis('KeyD', 'KeyA'),
      axis('Space', 'ControlLeft'),
      axis('KeyS', 'KeyW')
    );
    if (moveDirection.lengthSq() === 0) return;

    const boost = keys.has('ShiftLeft') ? getSettings().fastMultiplier : 1;
    const distance = getDistanceToNearestSurface(state.camera.position);
    const speed = Math.max(
      distance * speedFactor.current * boost,
      MIN_MOVE_SPEED
    );
    // A long frame (or a high factor) must not jump through a surface.
    const step = Math.min(
      speed * delta,
      Math.max(distance * MAX_STEP_FRACTION, MIN_MOVE_SPEED * delta)
    );

    moveDirection.normalize().applyQuaternion(state.camera.quaternion);
    state.camera.position
      .addScaledVector(moveDirection, step)
      .clampLength(0, MAX_CAMERA_DISTANCE);
  });
};
