import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { useFreeCamera } from './hooks/useFreeCamera';
import { setActiveCamera } from './activeCamera';
import { useCameraTransition } from './hooks/useCameraTransition';
import { useOrbitControls } from './hooks/useOrbitControls';

/**
 * Camera state machine: free flight, transition towards a body, and orbit
 * around it. Each mode owns the camera only while it is active.
 */
const CameraController = () => {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    setActiveCamera(camera);
    return () => setActiveCamera(null);
  }, [camera]);

  useFreeCamera();
  useCameraTransition();
  useOrbitControls();
  return null;
};

export default CameraController;
