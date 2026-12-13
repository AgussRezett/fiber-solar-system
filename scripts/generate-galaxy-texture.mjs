/**
 * Bakes the procedural Milky Way (scripts/galaxy/galaxyModel.mjs) into a
 * face-on texture: each particle is splatted as a soft blob, then the dust
 * darkens the result. The app shows this texture on a plane, so the galaxy
 * costs one texture instead of hundreds of thousands of overlapping points
 * every frame. Offline, particles are free: the bake uses DENSITY times more
 * (and dimmer) ones than the real-time version did, for a smoother disc.
 *
 * Output: public/assets/galaxy/milky_way.webp, a square of 2 × EXTENT_KPC
 * centred on the galactic centre, seen from the north galactic pole: +x
 * (right) points from the Sun towards the centre, +y (up) towards galactic
 * longitude 90°, so the Sun sits at (−8.2, 0) kpc, left of the centre.
 * Values are HDR, stored as v / (1 + v) with a 2.2 gamma (decoded in
 * MilkyWay.tsx).
 *
 * Usage: npm run galaxy
 */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { generateGalaxyParticles } from './galaxy/galaxyModel.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = resolve(ROOT, 'public/assets/galaxy/milky_way.webp');

const SIZE = 2048;
/** Half the side of the texture, in kpc (the disc reaches ~15.5). */
const EXTENT_KPC = 16;
const TEXEL_KPC = (2 * EXTENT_KPC) / SIZE;
/** Brightness of the light particles (it was a uniform on the GPU). */
const LIGHT_INTENSITY = 0.045;
const DUST_INTENSITY = 0.35;
/** Falloff of a blob: exp(−r² · k), r = 0 at its centre and 1 at its edge. */
const FALLOFF = 3;
const DENSITY = 4;

/** Texel coordinates of a point of the galactic plane (kpc). */
const toTexel = (x, y) => [
  (x + EXTENT_KPC) / TEXEL_KPC - 0.5,
  (EXTENT_KPC - y) / TEXEL_KPC - 0.5,
];

/** Calls visit(index, weight) for every texel under a blob. */
const splat = (x, y, diameterKpc, visit) => {
  const [cx, cy] = toTexel(x, y);
  const radius = diameterKpc / TEXEL_KPC / 2;
  if (radius < 0.5) {
    // Smaller than a texel: its light goes to one texel, scaled by area.
    const tx = Math.round(cx);
    const ty = Math.round(cy);
    if (tx >= 0 && ty >= 0 && tx < SIZE && ty < SIZE) {
      visit(ty * SIZE + tx, (radius * 2) ** 2);
    }
    return;
  }
  const minX = Math.max(0, Math.floor(cx - radius));
  const maxX = Math.min(SIZE - 1, Math.ceil(cx + radius));
  const minY = Math.max(0, Math.floor(cy - radius));
  const maxY = Math.min(SIZE - 1, Math.ceil(cy + radius));
  const inverseRadius2 = 1 / (radius * radius);
  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      const r2 = ((tx - cx) ** 2 + (ty - cy) ** 2) * inverseRadius2;
      if (r2 <= 1) visit(ty * SIZE + tx, Math.exp(-r2 * FALLOFF));
    }
  }
};

const { light, dust } = generateGalaxyParticles({ density: DENSITY });
const hdr = new Float32Array(SIZE * SIZE * 3);

for (let i = 0; i < light.sizes.length; i++) {
  const r = light.colors[i * 3] * LIGHT_INTENSITY;
  const g = light.colors[i * 3 + 1] * LIGHT_INTENSITY;
  const b = light.colors[i * 3 + 2] * LIGHT_INTENSITY;
  splat(
    light.positions[i * 3],
    light.positions[i * 3 + 1],
    light.sizes[i],
    (index, weight) => {
      hdr[index * 3] += r * weight;
      hdr[index * 3 + 1] += g * weight;
      hdr[index * 3 + 2] += b * weight;
    }
  );
}

// Dust is drawn over the light, in order: each blob dims what is below it.
for (let i = 0; i < dust.sizes.length; i++) {
  const opacity = dust.colors[i * 3] * DUST_INTENSITY;
  splat(
    dust.positions[i * 3],
    dust.positions[i * 3 + 1],
    dust.sizes[i],
    (index, weight) => {
      const keep = 1 - opacity * weight;
      hdr[index * 3] *= keep;
      hdr[index * 3 + 1] *= keep;
      hdr[index * 3 + 2] *= keep;
    }
  );
}

const pixels = new Uint8Array(SIZE * SIZE * 3);
for (let i = 0; i < hdr.length; i++) {
  const value = hdr[i];
  pixels[i] = Math.round(Math.pow(value / (1 + value), 1 / 2.2) * 255);
}

mkdirSync(dirname(OUTPUT), { recursive: true });
const info = await sharp(pixels, {
  raw: { width: SIZE, height: SIZE, channels: 3 },
})
  .webp({ quality: 90 })
  .toFile(OUTPUT);
console.log(`${OUTPUT} (${(info.size / 1024).toFixed(0)} KB)`);
