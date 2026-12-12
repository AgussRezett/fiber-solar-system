import type { Texture } from 'three';
import { useTextureAsset } from '../../../../loading/useTextureAsset';
import type { CelestialVisual } from '../../../../visuals/celestialVisuals';

export interface SurfaceTextures {
  map: Texture | null;
  normalMap: Texture | null;
  specularMap: Texture | null;
  displacementMap: Texture | null;
}

/** Surface textures of a body. Suspends until all of them are ready. */
export const usePlanetTextures = (
  visuals: CelestialVisual
): SurfaceTextures => ({
  map: useTextureAsset(visuals.map),
  normalMap: useTextureAsset(visuals.normalMap),
  specularMap: useTextureAsset(visuals.specularMap),
  displacementMap: useTextureAsset(visuals.displacementMap),
});
