import type { Camera, Object3D, Scene, WebGLRenderer } from 'three';
import { getSceneRenderTarget } from '../components/effects/lens/lensPass';

/**
 * Compiles the shaders of an object added after the warm-up (see
 * SceneWarmup), in the background, so its first frame on screen does not
 * stall while the GPU driver compiles them. Hidden objects are compiled too.
 */
export const precompile = (
  gl: WebGLRenderer,
  object: Object3D,
  camera: Camera,
  scene: Scene
) => {
  const previousTarget = gl.getRenderTarget();
  const wasVisible = object.visible;
  object.visible = true;
  // Programs depend on the render target: use the one the scene goes to.
  gl.setRenderTarget(getSceneRenderTarget());
  // The programs are created right away; the promise waits for the driver.
  const compiled = gl.compileAsync(object, camera, scene);
  gl.setRenderTarget(previousTarget);
  object.visible = wasVisible;
  return compiled;
};
