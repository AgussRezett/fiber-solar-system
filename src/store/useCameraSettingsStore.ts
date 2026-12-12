import { create } from 'zustand';
import {
  SPEED_FACTOR,
  MIN_SPEED_FACTOR,
  MAX_SPEED_FACTOR,
  FAST_MULTIPLIER,
  SENSITIVITY,
  MAX_PITCH,
  DRAG_THRESHOLD,
  ROTATE_SPEED,
  ZOOM_SPEED,
  TRANSITION_SPEED,
} from '../components/camera/consts/camera.constants';

interface CameraSettings {
  // Free camera settings
  /** Fraction of the distance to the nearest surface travelled per second. */
  speedFactor: number;
  minSpeedFactor: number;
  maxSpeedFactor: number;
  fastMultiplier: number;
  sensitivity: number;
  maxPitch: number;
  dragThreshold: number;

  // Orbit camera settings
  rotateSpeed: number;
  zoomSpeed: number;

  // Transition settings
  transitionSpeed: number;

  // Actions
  setSpeedFactor: (value: number) => void;
  setMinSpeedFactor: (value: number) => void;
  setMaxSpeedFactor: (value: number) => void;
  setFastMultiplier: (value: number) => void;
  setSensitivity: (value: number) => void;
  setMaxPitch: (value: number) => void;
  setDragThreshold: (value: number) => void;
  setRotateSpeed: (value: number) => void;
  setZoomSpeed: (value: number) => void;
  setTransitionSpeed: (value: number) => void;
  resetToDefaults: () => void;
}

const defaultSettings = {
  speedFactor: SPEED_FACTOR,
  minSpeedFactor: MIN_SPEED_FACTOR,
  maxSpeedFactor: MAX_SPEED_FACTOR,
  fastMultiplier: FAST_MULTIPLIER,
  sensitivity: SENSITIVITY,
  maxPitch: MAX_PITCH,
  dragThreshold: DRAG_THRESHOLD,
  rotateSpeed: ROTATE_SPEED,
  zoomSpeed: ZOOM_SPEED,
  transitionSpeed: TRANSITION_SPEED,
};

export const useCameraSettingsStore = create<CameraSettings>((set) => ({
  ...defaultSettings,

  setSpeedFactor: (value) => set({ speedFactor: value }),
  setMinSpeedFactor: (value) => set({ minSpeedFactor: value }),
  setMaxSpeedFactor: (value) => set({ maxSpeedFactor: value }),
  setFastMultiplier: (value) => set({ fastMultiplier: value }),
  setSensitivity: (value) => set({ sensitivity: value }),
  setMaxPitch: (value) => set({ maxPitch: value }),
  setDragThreshold: (value) => set({ dragThreshold: value }),
  setRotateSpeed: (value) => set({ rotateSpeed: value }),
  setZoomSpeed: (value) => set({ zoomSpeed: value }),
  setTransitionSpeed: (value) => set({ transitionSpeed: value }),
  resetToDefaults: () => set(defaultSettings),
}));
