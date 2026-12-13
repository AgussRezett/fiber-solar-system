import type { Camera } from 'three';

/** The scene's camera, for code outside the canvas (the HUD). */
let activeCamera: Camera | null = null;

export const setActiveCamera = (camera: Camera | null) => {
  activeCamera = camera;
};

export const getActiveCamera = () => activeCamera;
