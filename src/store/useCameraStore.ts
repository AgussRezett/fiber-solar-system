import { create } from 'zustand';
import { CAMERA_MODE, type CameraMode } from '../types/cameraModes.type';
import { getRegisteredBody } from './bodyRegistry';

interface CameraStore {
  mode: CameraMode;
  focusTargetId: string | null;

  setMode: (mode: CameraMode) => void;
  /** Starts the transition towards a registered body. */
  focusBody: (id: string) => void;
  /** Switches to the free camera and releases the current target. */
  enterFreeMode: () => void;
}

export const useCameraStore = create<CameraStore>((set) => ({
  mode: CAMERA_MODE.ORBIT,
  focusTargetId: null,

  setMode: (mode) => set({ mode }),

  focusBody: (id) => {
    if (!getRegisteredBody(id)) return;
    set({ focusTargetId: id, mode: CAMERA_MODE.TRANSITION });
  },

  enterFreeMode: () => set({ mode: CAMERA_MODE.FREE, focusTargetId: null }),
}));
