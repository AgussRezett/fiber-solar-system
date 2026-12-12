import { useFreeCamera } from './hooks/useFreeCamera';
import { useCameraTransition } from './hooks/useCameraTransition';
import { useOrbitControls } from './hooks/useOrbitControls';

/**
 * Camera state machine: free flight, transition towards a body, and orbit
 * around it. Each mode owns the camera only while it is active.
 */
const CameraController = () => {
  useFreeCamera();
  useCameraTransition();
  useOrbitControls();
  return null;
};

export default CameraController;
