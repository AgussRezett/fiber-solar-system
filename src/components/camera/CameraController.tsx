import { useRef, type ComponentRef } from 'react';
import { TrackballControls } from '@react-three/drei';
import { CAMERA_MODE } from '../../types/cameraModes.type';
import { useCameraStore } from '../../store/useCameraStore';
import { useCameraSettingsStore } from '../../store/useCameraSettingsStore';
import { getRegisteredBody } from '../../store/bodyRegistry';
import { useFreeCamera } from './hooks/useFreeCamera';
import { useCameraTransition } from './hooks/useCameraTransition';
import { useOrbitFollow } from './hooks/useOrbitFollow';
import { MIN_ORBIT_DISTANCE_IN_RADII } from './consts/camera.constants';

type TrackballControlsImpl = ComponentRef<typeof TrackballControls>;

const CameraController = () => {
  const controlsRef = useRef<TrackballControlsImpl>(null);
  const mode = useCameraStore((state) => state.mode);
  const focusTargetId = useCameraStore((state) => state.focusTargetId);
  const rotateSpeed = useCameraSettingsStore((state) => state.rotateSpeed);
  const zoomSpeed = useCameraSettingsStore((state) => state.zoomSpeed);

  useFreeCamera();
  useCameraTransition();
  useOrbitFollow(controlsRef);

  const target = getRegisteredBody(focusTargetId);

  // Always mounted and toggled with `enabled`, instead of being recreated on
  // every mode change.
  return (
    <TrackballControls
      ref={controlsRef}
      enabled={mode === CAMERA_MODE.ORBIT && !!target}
      noPan
      staticMoving
      rotateSpeed={rotateSpeed}
      zoomSpeed={zoomSpeed}
      minDistance={target ? target.radius * MIN_ORBIT_DISTANCE_IN_RADII : 0}
    />
  );
};

export default CameraController;
