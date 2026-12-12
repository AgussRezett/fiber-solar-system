import { create } from 'zustand';
import { CAMERA_MODE, type CameraMode } from '../types/cameraModes.type';
import { getRegisteredBody } from './bodyRegistry';

interface CameraStore {
  mode: CameraMode;
  focusTargetId: string | null;
  /** In orbit mode, the camera circles the focused body on its own. */
  autoOrbit: boolean;

  setMode: (mode: CameraMode) => void;
  /**
   * Starts the transition towards a registered body. Selecting the body that
   * is already focused toggles the automatic orbit instead, like NASA Eyes.
   */
  focusBody: (id: string) => void;
  setAutoOrbit: (autoOrbit: boolean) => void;
  /** Switches to the free camera and releases the current target. */
  enterFreeMode: () => void;
}

export const useCameraStore = create<CameraStore>((set, get) => ({
  mode: CAMERA_MODE.ORBIT,
  focusTargetId: null,
  autoOrbit: false,

  setMode: (mode) => set({ mode }),

  focusBody: (id) => {
    if (!getRegisteredBody(id)) return;

    const { mode, focusTargetId, autoOrbit } = get();
    if (mode === CAMERA_MODE.ORBIT && focusTargetId === id) {
      set({ autoOrbit: !autoOrbit });
      return;
    }
    set({ focusTargetId: id, mode: CAMERA_MODE.TRANSITION, autoOrbit: false });
  },

  setAutoOrbit: (autoOrbit) => set({ autoOrbit }),

  enterFreeMode: () =>
    set({ mode: CAMERA_MODE.FREE, focusTargetId: null, autoOrbit: false }),
}));
