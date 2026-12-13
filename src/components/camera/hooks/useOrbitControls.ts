import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import CameraControlsImpl from 'camera-controls';
import {
  Box3,
  MathUtils,
  Matrix4,
  Quaternion,
  Raycaster,
  Sphere,
  Spherical,
  Vector2,
  Vector3,
  Vector4,
} from 'three';
import { CAMERA_MODE } from '../../../types/cameraModes.type';
import { useCameraStore } from '../../../store/useCameraStore';
import { useCameraSettingsStore } from '../../../store/useCameraSettingsStore';
import { getRegisteredBody } from '../../../store/bodyRegistry';
import {
  AUTO_ORBIT_EASING,
  AUTO_ORBIT_SPEED,
  DEEP_SPACE_ZOOM_BOOST,
  MAX_CAMERA_DISTANCE,
  MIN_ORBIT_DISTANCE_IN_RADII,
  ORBIT_CONTROLS_FRAME_PRIORITY,
  ORBIT_DRAGGING_SMOOTH_TIME,
  ORBIT_SMOOTH_TIME,
  ZOOM_BOOST_RANGE,
} from '../consts/camera.constants';

// camera-controls only needs this subset of three (keeps it tree-shakeable).
CameraControlsImpl.install({
  THREE: {
    Box3,
    MathUtils: { clamp: MathUtils.clamp },
    Matrix4,
    Quaternion,
    Raycaster,
    Sphere,
    Spherical,
    Vector2,
    Vector3,
    Vector4,
  },
});

const { ACTION } = CameraControlsImpl;
/** Below this the automatic orbit counts as stopped (rad/s). */
const AUTO_ORBIT_EPSILON = 1e-4;

const targetPosition = new Vector3();

/** Zoom speed multiplier at this distance from the pivot. */
const getZoomBoost = (distance: number) =>
  1 +
  (DEEP_SPACE_ZOOM_BOOST - 1) *
    MathUtils.smoothstep(
      Math.log(distance),
      Math.log(ZOOM_BOOST_RANGE[0]),
      Math.log(ZOOM_BOOST_RANGE[1])
    );

const createControls = (
  camera: ConstructorParameters<typeof CameraControlsImpl>[0]
) => {
  const controls = new CameraControlsImpl(camera);
  controls.smoothTime = ORBIT_SMOOTH_TIME;
  controls.draggingSmoothTime = ORBIT_DRAGGING_SMOOTH_TIME;
  // Bodies are far inside this radius, so the camera stays near the system.
  controls.maxDistance = MAX_CAMERA_DISTANCE;
  // Rotate and zoom only: panning would move the pivot off the body.
  controls.mouseButtons.left = ACTION.ROTATE;
  controls.mouseButtons.middle = ACTION.DOLLY;
  controls.mouseButtons.right = ACTION.ROTATE;
  controls.mouseButtons.wheel = ACTION.DOLLY;
  controls.touches.one = ACTION.TOUCH_ROTATE;
  controls.touches.two = ACTION.TOUCH_DOLLY;
  controls.touches.three = ACTION.NONE;
  controls.enabled = false;
  return controls;
};

/**
 * Orbit camera around the focused body, with camera-controls: rotation and
 * zoom are smoothed (the camera eases towards the pointer instead of jumping
 * with it, and glides after releasing), the north stays up, and it is
 * time-based, not frame-based.
 *
 * camera-controls writes the camera on every update, so it is only updated
 * in orbit mode; transitions and the free camera own the camera otherwise.
 * On entering orbit mode it takes over from wherever the camera is.
 *
 * Also keeps the pivot on the (moving) body, and circles it slowly on its own
 * until the user moves the camera by hand (mouse or finger; the wheel does
 * not count).
 */
export const useOrbitControls = () => {
  const camera = useThree((state) => state.camera);
  const domElement = useThree(
    (state) =>
      (state.events.connected as HTMLElement | null) ?? state.gl.domElement
  );
  const controlsRef = useRef<CameraControlsImpl | null>(null);
  const orbiting = useRef(false);
  const autoOrbitSpeed = useRef(0);

  useEffect(() => {
    const controls = createControls(camera);
    controls.connect(domElement);
    controlsRef.current = controls;
    orbiting.current = false;
    return () => {
      controlsRef.current = null;
      controls.dispose();
    };
  }, [camera, domElement]);

  // A real drag (not a click, not the wheel) takes over from the auto orbit.
  useEffect(() => {
    let start: { x: number; y: number } | null = null;
    const onPointerDown = (event: PointerEvent) => {
      start = { x: event.clientX, y: event.clientY };
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!start) return;
      const { dragThreshold } = useCameraSettingsStore.getState();
      const moved = Math.hypot(
        event.clientX - start.x,
        event.clientY - start.y
      );
      if (moved < dragThreshold) return;
      start = null;
      if (useCameraStore.getState().autoOrbit) {
        useCameraStore.getState().setAutoOrbit(false);
      }
    };
    const onPointerUp = () => {
      start = null;
    };

    domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [domElement]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const { mode, focusTargetId, autoOrbit } = useCameraStore.getState();
    const target = getRegisteredBody(focusTargetId);
    const active = mode === CAMERA_MODE.ORBIT && target !== undefined;

    if (controls.enabled !== active) controls.enabled = active;
    if (!active || !target) {
      orbiting.current = false;
      autoOrbitSpeed.current = 0;
      return;
    }

    const { rotateSpeed, zoomSpeed } = useCameraSettingsStore.getState();
    controls.azimuthRotateSpeed = rotateSpeed;
    controls.polarRotateSpeed = rotateSpeed;
    controls.dollySpeed = zoomSpeed * getZoomBoost(controls.distance);

    target.object.getWorldPosition(targetPosition);
    if (!orbiting.current) {
      // Take over from the transition, without any jump.
      orbiting.current = true;
      controls.minDistance = target.radius * MIN_ORBIT_DISTANCE_IN_RADII;
      controls.setLookAt(
        camera.position.x,
        camera.position.y,
        camera.position.z,
        targetPosition.x,
        targetPosition.y,
        targetPosition.z,
        false
      );
    } else {
      // Moves the pivot and carries the camera along: the framing is kept
      // while the body travels along its orbit.
      controls.moveTo(
        targetPosition.x,
        targetPosition.y,
        targetPosition.z,
        false
      );
    }

    autoOrbitSpeed.current = MathUtils.damp(
      autoOrbitSpeed.current,
      autoOrbit ? AUTO_ORBIT_SPEED : 0,
      AUTO_ORBIT_EASING,
      delta
    );
    if (autoOrbitSpeed.current > AUTO_ORBIT_EPSILON) {
      controls.rotate(autoOrbitSpeed.current * delta, 0, true);
    }

    controls.update(delta);
  }, ORBIT_CONTROLS_FRAME_PRIORITY);
};
