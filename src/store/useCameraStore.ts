import { create } from 'zustand';
import { CAMERA_MODE, type CameraMode } from '../types/cameraModes.type';
import { getRegisteredBody } from './bodyRegistry';

interface CameraStore {
  mode: CameraMode;
  focusTargetId: string | null;
  /**
   * Orbit mode starts circling the focused body on its own, until the user
   * moves the camera by hand (or leaves for the free camera).
   */
  autoOrbit: boolean;

  setMode: (mode: CameraMode) => void;
  /**
   * Starts the transition towards a registered body; the orbit around it
   * starts circling on arrival. Selecting the body that is already focused
   * resumes the circling instead, unless `approach` is set: then the camera
   * flies back to it (e.g. from its marker, seen from far away).
   */
  focusBody: (id: string, options?: { approach?: boolean }) => void;
  setAutoOrbit: (autoOrbit: boolean) => void;
  /** Switches to the free camera and releases the current target. */
  enterFreeMode: () => void;
}

export const useCameraStore = create<CameraStore>((set, get) => ({
  mode: CAMERA_MODE.ORBIT,
  focusTargetId: null,
  autoOrbit: false,

  setMode: (mode) => set({ mode }),

  focusBody: (id, options) => {
    if (!getRegisteredBody(id)) return;

    const { mode, focusTargetId } = get();
    if (
      mode === CAMERA_MODE.ORBIT &&
      focusTargetId === id &&
      !options?.approach
    ) {
      set({ autoOrbit: true });
      return;
    }
    set({ focusTargetId: id, mode: CAMERA_MODE.TRANSITION, autoOrbit: true });
  },

  setAutoOrbit: (autoOrbit) => set({ autoOrbit }),

  enterFreeMode: () =>
    set({ mode: CAMERA_MODE.FREE, focusTargetId: null, autoOrbit: false }),
}));
