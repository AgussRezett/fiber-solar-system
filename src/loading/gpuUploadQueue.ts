import type { Texture, WebGLRenderer } from 'three';

type Job = () => void;

const queue: Job[] = [];
let scheduled = false;

const flush = () => {
  queue.shift()?.();
  if (queue.length > 0) requestAnimationFrame(flush);
  else scheduled = false;
};

/**
 * Uploads a texture to the GPU, at most one per animation frame. A 4K
 * texture takes tens of ms to upload (plus its mipmaps); doing several in the
 * same frame is what makes the frame rate dip when they arrive together.
 *
 * The texture's colorSpace must already be final: it decides the GPU format.
 */
export const uploadTextureInIdleFrame = (
  renderer: WebGLRenderer,
  texture: Texture
) =>
  new Promise<void>((resolve) => {
    queue.push(() => {
      renderer.initTexture(texture);
      resolve();
    });
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(flush);
    }
  });
