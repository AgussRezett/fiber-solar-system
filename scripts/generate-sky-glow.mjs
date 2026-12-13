/**
 * Removes the stars from the sky photo, keeping only the diffuse glow of the
 * Milky Way: the stars themselves are drawn as real 3D points (StarField),
 * so a photo of them behind would be a flat copy that gives the trick away.
 *
 * Stars are a few pixels wide and the glow is smooth, so a median filter
 * (each pixel takes the middle value of its neighbourhood) erases the former
 * and keeps the latter. The photo is very dark, so the result is stored
 * SKY_GLOW_GAIN times brighter to avoid banding in 8 bits; the app divides
 * it back (src/visuals/skyVisuals.ts).
 *
 *   assets-src/sky/stars_milky_way.jpg → assets-src/textures/sky/milky_way_glow.jpg
 *
 * Then `npm run textures` makes its levels of detail as for any texture.
 *
 * Usage: npm run sky
 */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = resolve(ROOT, 'assets-src/sky/stars_milky_way.jpg');
const OUTPUT = resolve(ROOT, 'assets-src/textures/sky/milky_way_glow.jpg');

/** Keep in step with SKY_GLOW_GAIN in src/visuals/skyVisuals.ts. */
const SKY_GLOW_GAIN = 4;
/** A diffuse glow needs no more: 0.18° per pixel. */
const WIDTH = 2048;

const raw = (width) => ({ raw: { width, height: width / 2, channels: 3 } });

// First at twice the size, where stars are still small next to the window.
const halfway = await sharp(SOURCE, { limitInputPixels: false })
  .resize(WIDTH * 2, WIDTH)
  .median(5)
  .raw()
  .toBuffer();
const starless = await sharp(halfway, raw(WIDTH * 2))
  .resize(WIDTH, WIDTH / 2)
  .median(3)
  .raw()
  .toBuffer();

mkdirSync(dirname(OUTPUT), { recursive: true });
await sharp(starless, raw(WIDTH))
  .blur(0.8)
  .linear(SKY_GLOW_GAIN, 0)
  .jpeg({ quality: 90, mozjpeg: true })
  .toFile(OUTPUT);
console.log(OUTPUT);
