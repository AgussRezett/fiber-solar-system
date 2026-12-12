import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import type { Material, Object3D, Texture } from 'three';
import { useLoadingStore } from '../store/useLoadingStore';
import { getSceneRenderTarget } from '../components/effects/lens/lensPass';

/** Frames rendered behind the loading screen before revealing the scene. */
const FRAMES_BEFORE_REVEAL = 3;

const nextFrame = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

const isTexture = (value: unknown): value is Texture =>
  (value as Texture | null)?.isTexture === true;

const collectTextures = (scene: Object3D) => {
  const textures = new Set<Texture>();
  scene.traverse((object) => {
    const material = (object as { material?: Material | Material[] }).material;
    if (!material) return;
    for (const item of [material].flat()) {
      Object.values(item)
        .filter(isTexture)
        .forEach((t) => textures.add(t));
    }
  });
  return [...textures];
};

/**
 * Prepares the GPU while the loading screen is visible: uploads textures
 * (one per frame, so no single frame takes too long) and compiles every
 * shader. The canvas starts with `frameloop="never"`, so nothing renders
 * half-ready; rendering starts here and the scene is revealed after it has
 * produced a few frames.
 *
 * Must be mounted in the same Suspense boundary as the scene, so it runs once
 * every texture has been resolved.
 */
const SceneWarmup = () => {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const setFrameloop = useThree((state) => state.setFrameloop);

  useEffect(() => {
    let cancelled = false;
    const { setStageProgress, markReady } = useLoadingStore.getState();

    const warmUp = async () => {
      const textures = collectTextures(scene);
      for (const [index, texture] of textures.entries()) {
        gl.initTexture(texture);
        setStageProgress('upload', (index + 1) / textures.length);
        await nextFrame();
        if (cancelled) return;
      }
      setStageProgress('upload', 1);

      // Programs depend on the render target (tone mapping only happens on
      // the screen), so compile them for the one the scene is drawn into.
      const previousTarget = gl.getRenderTarget();
      gl.setRenderTarget(getSceneRenderTarget());
      await gl.compileAsync(scene, camera);
      gl.setRenderTarget(previousTarget);
      if (cancelled) return;
      setStageProgress('compile', 1);

      setFrameloop('always');
      for (let i = 0; i < FRAMES_BEFORE_REVEAL; i++) await nextFrame();
      if (!cancelled) markReady();
    };

    warmUp();
    return () => {
      cancelled = true;
    };
  }, [gl, scene, camera, setFrameloop]);

  return null;
};

export default SceneWarmup;
