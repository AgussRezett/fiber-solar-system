import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import type { ColorSpace, Texture } from 'three';
import { textureCache } from './textureCache';
import { useTextureAsset } from './useTextureAsset';
import { uploadTextureInIdleFrame } from './gpuUploadQueue';
import {
  getHighDetailUrl,
  getLowDetailUrl,
  type TextureDetail,
} from './textureLod';

/**
 * Loads a texture in the background, without suspending: returns null until
 * it is downloaded, decoded and on the GPU. When `url` changes or becomes
 * undefined the texture is released (GPU and memory).
 */
const useBackgroundTexture = (
  url: string | undefined,
  colorSpace: ColorSpace
) => {
  const gl = useThree((state) => state.gl);
  const [loaded, setLoaded] = useState<{ url: string; texture: Texture }>();

  useEffect(() => {
    if (!url) return;
    let active = true;

    textureCache.load(url).then(async (texture) => {
      if (!active || !texture) return;
      // Set before the upload: it decides the GPU format.
      texture.colorSpace = colorSpace;
      await uploadTextureInIdleFrame(gl, texture);
      if (active) setLoaded({ url, texture });
    });

    return () => {
      active = false;
      // By now the material already went back to the previous texture: this
      // runs after the commit that stopped returning this one.
      setLoaded(undefined);
      textureCache.release(url);
    };
  }, [url, gl, colorSpace]);

  return loaded && loaded.url === url ? loaded.texture : null;
};

/**
 * Texture of a body at the requested level of detail. The low level is
 * loaded at startup (this suspends until it is ready); the high one is
 * fetched in the background when asked for and replaces the low one once it
 * is on the GPU, so there is never a blank frame.
 *
 * `colorSpace` must match how the material reads it: sRGB for color maps,
 * none for data (normal, specular, displacement, alpha).
 */
export const useLodTexture = (
  textureId: string | undefined,
  detail: TextureDetail,
  colorSpace: ColorSpace
) => {
  const low = useTextureAsset(textureId && getLowDetailUrl(textureId));
  const high = useBackgroundTexture(
    textureId && detail === 'high' ? getHighDetailUrl(textureId) : undefined,
    colorSpace
  );
  return high ?? low;
};
