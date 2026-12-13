import { useCameraStore } from '../../../store/useCameraStore';
import { CAMERA_MODE } from '../../../types/cameraModes.type';
import { useCoarsePointer } from '../../../hooks/useCoarsePointer';

/**
 * Flying with the on-screen controls: free camera on a touch screen. The
 * bottom of the screen then belongs to the sticks.
 */
export const useTouchFlight = () => {
  const coarse = useCoarsePointer();
  const free = useCameraStore((state) => state.mode === CAMERA_MODE.FREE);
  return coarse && free;
};
