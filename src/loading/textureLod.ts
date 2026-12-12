import lods from './textureLods.generated.json';

/**
 * Textures are referenced by id: their path inside `assets-src/textures`.
 * `npm run textures` generates two levels of detail for each one:
 *
 * - low (≤ 1024 px): downloaded at startup, enough while a body is small on
 *   screen. All of them weigh ~1.5 MB.
 * - high (≤ 4096 px): downloaded only when the camera gets close to the body,
 *   and released when it moves away.
 */
export type TextureDetail = 'low' | 'high';

type LodEntry = { low: string; high?: string };
const LODS: Record<string, LodEntry> = lods;

const getEntry = (textureId: string) => {
  const entry = LODS[textureId];
  if (!entry) {
    console.warn(
      `No levels of detail for "${textureId}". Run npm run textures.`
    );
  }
  return entry;
};

/** URL of the low level, always available. */
export const getLowDetailUrl = (textureId: string) =>
  getEntry(textureId)?.low ?? textureId;

/** URL of the high level, or undefined if the source is already small. */
export const getHighDetailUrl = (textureId: string) =>
  getEntry(textureId)?.high;

/** Best level available: high when it exists, low otherwise. */
export const getBestDetailUrl = (textureId: string) =>
  getHighDetailUrl(textureId) ?? getLowDetailUrl(textureId);
