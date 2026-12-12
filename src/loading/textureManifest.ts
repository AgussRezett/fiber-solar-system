import { CELESTIAL_VISUALS } from '../visuals/celestialVisuals';
import { SKY_TEXTURE } from '../visuals/skyVisuals';

/** Every texture the scene needs, so the download can start right away. */
export const getSceneTextureUrls = () => {
  const urls = new Set<string>([SKY_TEXTURE]);

  for (const visual of Object.values(CELESTIAL_VISUALS)) {
    const { features } = visual;
    [
      visual.map,
      visual.normalMap,
      visual.specularMap,
      visual.displacementMap,
      features?.clouds?.map,
      features?.rings?.colorMap,
      features?.rings?.alphaMap,
    ].forEach((url) => url && urls.add(url));
  }

  return [...urls];
};
