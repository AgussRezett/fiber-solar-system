import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  MathUtils,
  Matrix4,
  PerspectiveCamera,
  Quaternion,
  Vector3,
  type Camera,
} from 'three';
import { CAMERA_MODE } from '../../../types/cameraModes.type';
import { useCameraStore } from '../../../store/useCameraStore';
import { useCameraSettingsStore } from '../../../store/useCameraSettingsStore';
import { getRegisteredBody } from '../../../store/bodyRegistry';
import { BODY_SCREEN_FRACTION } from '../consts/camera.constants';

interface Transition {
  startPosition: Vector3;
  startQuaternion: Quaternion;
  /** Unit vector from the target to the final camera position. */
  direction: Vector3;
  distance: number;
}

const targetPosition = new Vector3();
const endPosition = new Vector3();
const endQuaternion = new Quaternion();
const lookAtMatrix = new Matrix4();

/** Distance at which a sphere of `radius` fills BODY_SCREEN_FRACTION of the view. */
const getFramingDistance = (radius: number, camera: Camera) => {
  const fov = camera instanceof PerspectiveCamera ? camera.fov : 50;
  const halfFovTan = Math.tan(MathUtils.degToRad(fov) / 2);
  return radius / halfFovTan / BODY_SCREEN_FRACTION;
};

/** Caps the step after a long frame (background tab, slow device) so the
 * transition is still visible instead of finishing in a single jump. */
const MAX_FRAME_DELTA = 1 / 30;

const smoothstep = (t: number) => t * t * (3 - 2 * t);

export const useCameraTransition = () => {
  const camera = useThree((state) => state.camera);
  const mode = useCameraStore((state) => state.mode);
  const focusTargetId = useCameraStore((state) => state.focusTargetId);
  const setMode = useCameraStore((state) => state.setMode);
  const transitionSpeed = useCameraSettingsStore(
    (state) => state.transitionSpeed
  );

  const transitionRef = useRef<Transition | null>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    const target = getRegisteredBody(focusTargetId);
    if (mode !== CAMERA_MODE.TRANSITION || !target) return;

    target.object.getWorldPosition(targetPosition);
    const direction = camera.position.clone().sub(targetPosition).normalize();
    if (direction.lengthSq() === 0) direction.set(0, 0, 1);

    transitionRef.current = {
      startPosition: camera.position.clone(),
      startQuaternion: camera.quaternion.clone(),
      direction,
      distance: getFramingDistance(target.radius, camera),
    };
    progressRef.current = 0;
  }, [mode, focusTargetId, camera]);

  useFrame((state, delta) => {
    const transition = transitionRef.current;
    const target = getRegisteredBody(focusTargetId);
    if (mode !== CAMERA_MODE.TRANSITION || !transition || !target) return;

    const progress = Math.min(
      progressRef.current + Math.min(delta, MAX_FRAME_DELTA) * transitionSpeed,
      1
    );
    progressRef.current = progress;
    const eased = smoothstep(progress);

    // The end pose is recomputed every frame so a moving target is tracked.
    target.object.getWorldPosition(targetPosition);
    endPosition
      .copy(targetPosition)
      .addScaledVector(transition.direction, transition.distance);
    lookAtMatrix.lookAt(endPosition, targetPosition, state.camera.up);
    endQuaternion.setFromRotationMatrix(lookAtMatrix);

    state.camera.position.lerpVectors(
      transition.startPosition,
      endPosition,
      eased
    );
    state.camera.quaternion.slerpQuaternions(
      transition.startQuaternion,
      endQuaternion,
      eased
    );

    if (progress === 1) {
      transitionRef.current = null;
      setMode(CAMERA_MODE.ORBIT);
    }
  });
};
