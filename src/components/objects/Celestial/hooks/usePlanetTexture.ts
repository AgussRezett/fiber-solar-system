import { NoColorSpace, SRGBColorSpace, type Texture } from 'three';
import { useLodTexture } from '../../../../loading/useLodTexture';
import type { TextureDetail } from '../../../../loading/textureLod';
import type { CelestialVisual } from '../../../../visuals/celestialVisuals';

export interface SurfaceTextures {
  map: Texture | null;
  normalMap: Texture | null;
  specularMap: Texture | null;
  displacementMap: Texture | null;
  nightLightsMap: Texture | null;
}

/**
 * Surface textures of a body at the given detail. Suspends until the low
 * level is ready; the high level replaces it when it arrives.
 */
export const usePlanetTextures = (
  visuals: CelestialVisual,
  detail: TextureDetail
): SurfaceTextures => ({
  map: useLodTexture(visuals.map, detail, SRGBColorSpace),
  normalMap: useLodTexture(visuals.normalMap, detail, NoColorSpace),
  specularMap: useLodTexture(visuals.specularMap, detail, NoColorSpace),
  displacementMap: useLodTexture(visuals.displacementMap, detail, NoColorSpace),
  nightLightsMap: useLodTexture(visuals.nightLights?.map, detail, NoColorSpace),
});
