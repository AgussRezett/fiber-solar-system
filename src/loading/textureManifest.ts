import { CELESTIAL_VISUALS } from '../visuals/celestialVisuals';
import { SKY_TEXTURE } from '../visuals/skyVisuals';
import { getBestDetailUrl, getLowDetailUrl } from './textureLod';

/** Every texture id used by the bodies. */
const getBodyTextureIds = () => {
  const ids = new Set<string>();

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
    ].forEach((id) => id && ids.add(id));
  }

  return ids;
};

/**
 * What the scene needs before it is shown, so the download can start right
 * away: the low level of every body texture, and the sky at its best level
 * (it covers the whole screen at all times).
 */
export const getStartupTextureUrls = () => [
  getBestDetailUrl(SKY_TEXTURE),
  ...[...getBodyTextureIds()].map(getLowDetailUrl),
];
