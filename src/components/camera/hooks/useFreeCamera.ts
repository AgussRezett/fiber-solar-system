import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';
import { CAMERA_MODE } from '../../../types/cameraModes.type';
import { useCameraStore } from '../../../store/useCameraStore';
import { useCameraSettingsStore } from '../../../store/useCameraSettingsStore';
import { WHEEL_SPEED_STEP } from '../consts/camera.constants';

interface DragState {
  x: number;
  y: number;
  /** True once the pointer moved past the drag threshold. */
  active: boolean;
}

const isFreeMode = () => useCameraStore.getState().mode === CAMERA_MODE.FREE;
const getSettings = () => useCameraSettingsStore.getState();

const moveDirection = new Vector3();

/**
 * Fly camera: drag to look around (pointer lock), WASD / Space / Ctrl to move,
 * Shift to boost, wheel while dragging to change speed. Escape enters this mode.
 *
 * Listeners are bound once and read the stores at event time, so they never
 * hold stale values and never need to be re-bound.
 */
export const useFreeCamera = () => {
  const camera = useThree((state) => state.camera);
  const domElement = useThree((state) => state.gl.domElement);

  const pressedKeys = useRef(new Set<string>());
  const drag = useRef<DragState | null>(null);
  const look = useRef({ yaw: 0, pitch: 0 });
  const moveSpeed = useRef(getSettings().baseMoveSpeed);

  useEffect(
    () =>
      useCameraSettingsStore.subscribe((settings, previous) => {
        if (settings.baseMoveSpeed !== previous.baseMoveSpeed) {
          moveSpeed.current = settings.baseMoveSpeed;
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
      look.current = { yaw: camera.rotation.y, pitch: camera.rotation.x };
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

      camera.rotation.order = 'YXZ';
      camera.rotation.y = look.current.yaw;
      camera.rotation.x = look.current.pitch;

      state.x = event.clientX;
      state.y = event.clientY;
    };

    const onWheel = (event: WheelEvent) => {
      if (!isFreeMode() || !drag.current?.active) return;

      const { minSpeed, maxSpeed } = getSettings();
      moveSpeed.current = MathUtils.clamp(
        moveSpeed.current - event.deltaY * WHEEL_SPEED_STEP,
        minSpeed,
        maxSpeed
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
    if (!isFreeMode()) return;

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
    moveDirection.normalize().applyQuaternion(state.camera.quaternion);
    state.camera.position.addScaledVector(
      moveDirection,
      moveSpeed.current * boost * delta
    );
  });
};
