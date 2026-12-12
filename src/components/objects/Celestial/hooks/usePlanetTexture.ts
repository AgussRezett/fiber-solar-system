import { useEffect, useState } from 'react';
import { textureLoader } from '../utils/textureLoader';
import type { CelestialVisual } from '../../../../visuals/celestialVisuals';

export const usePlanetTextures = (
  planetId: string,
  visuals: CelestialVisual
) => {
  const [textures, setTextures] = useState(
    () => textureLoader.getTextures(planetId) ?? {}
  );

  useEffect(() => {
    const unsubscribe = textureLoader.subscribe((id, loadedTextures) => {
      if (id === planetId) setTextures(loadedTextures);
    });

    if (!textureLoader.isLoaded(planetId)) {
      textureLoader.loadTextures(planetId, visuals);
    }

    return unsubscribe;
  }, [planetId, visuals]);

  return textures;
};
