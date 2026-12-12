import { use } from 'react';
import { textureCache } from './textureCache';

/**
 * Suspends until the texture is downloaded and decoded. Returns null when the
 * texture failed to load, or when no URL is given.
 */
export const useTextureAsset = (url: string | undefined) =>
  url ? use(textureCache.load(url)) : null;
