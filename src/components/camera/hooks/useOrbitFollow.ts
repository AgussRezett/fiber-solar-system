import { useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { CAMERA_MODE } from '../../../types/cameraModes.type';
import { useCameraStore } from '../../../store/useCameraStore';
import { getRegisteredBody } from '../../../store/bodyRegistry';
import { ORBIT_FOLLOW_FRAME_PRIORITY } from '../consts/camera.constants';

/** Minimal surface of the orbit controls this hook needs. */
export interface OrbitTargetControls {
  target: Vector3;
}

const targetPosition = new Vector3();

/**
 * Keeps the orbit controls centred on the focused body and carries the camera
 * along when the body moves, so the framing does not drift.
 */
export const useOrbitFollow = (
  controlsRef: RefObject<OrbitTargetControls | null>
) => {
  const mode = useCameraStore((state) => state.mode);
  const focusTargetId = useCameraStore((state) => state.focusTargetId);
  const previousTarget = useRef<Vector3 | null>(null);

  useFrame(({ camera }) => {
    const controls = controlsRef.current;
    const target = getRegisteredBody(focusTargetId);

    if (mode !== CAMERA_MODE.ORBIT || !controls || !target) {
      previousTarget.current = null;
      return;
    }

    target.object.getWorldPosition(targetPosition);

    if (previousTarget.current) {
      camera.position.add(targetPosition).sub(previousTarget.current);
      previousTarget.current.copy(targetPosition);
    } else {
      previousTarget.current = targetPosition.clone();
    }

    controls.target.copy(targetPosition);
  }, ORBIT_FOLLOW_FRAME_PRIORITY);
};
