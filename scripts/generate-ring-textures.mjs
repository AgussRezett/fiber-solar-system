/**
 * Ring textures: one RGBA strip per planet, colour in RGB and opacity in A,
 * from the inner edge (left) to the outer edge (right), over the radii in
 * RING_RANGES (km). The app maps it with those same radii
 * (visuals/celestialVisuals.ts), so every ring lands where it really is.
 *
 * - Saturn: from an 8k photo-based ring texture (assets-src/rings), which
 *   runs from the outside in. Its scale is fixed by three features: the
 *   outer edge of the B ring (117,580 km), the outer edge of the A ring
 *   (136,775 km) and, as a check, the Encke gap (133,590 km).
 * - Uranus: drawn from the measured rings (radius, width, optical depth;
 *   Voyager 2 and stellar occultations). Most are a few km wide: they are
 *   drawn at least a couple of texels wide with their real depth, a visual
 *   exaggeration that keeps them visible; the mipmaps (not a flickering
 *   alpha test) blend them into a faint band from far away.
 *
 * Output: assets-src/textures/<planet>/rings.png; then `npm run textures`.
 * Usage: npm run rings
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WIDTH = 4096;
const HEIGHT = 4;

/** Radii (km) of the first and last texel of each strip. */
export const RING_RANGES = {
  saturn: { innerKm: 69_474, outerKm: 141_018 },
  uranus: { innerKm: 41_000, outerKm: 71_000 },
};

/** Writes a strip from per-texel [r, g, b, a] (0..1), repeated in height. */
const writeStrip = async (texels, output) => {
  // Transparent texels take the nearest visible colour, so filtering does
  // not darken the edges of the rings.
  const filled = texels.map((texel) => [...texel]);
  let last = null;
  for (const texel of filled) {
    if (texel[3] > 0.01) last = texel;
    else if (last) texel.splice(0, 3, ...last.slice(0, 3));
  }
  last = null;
  for (let x = filled.length - 1; x >= 0; x--) {
    if (texels[x][3] > 0.01) last = filled[x];
    else if (last && !filled.slice(0, x).some((t) => t[3] > 0.01))
      filled[x].splice(0, 3, ...last.slice(0, 3));
  }

  const data = Buffer.alloc(WIDTH * HEIGHT * 4);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const texel = filled[x];
      for (let c = 0; c < 4; c++) {
        data[(y * WIDTH + x) * 4 + c] = Math.round(
          Math.min(1, Math.max(0, texel[c])) * 255
        );
      }
    }
  }
  await sharp(data, { raw: { width: WIDTH, height: HEIGHT, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(output);
  console.log(`→ ${output.slice(ROOT.length + 1)}`);
};

const saturn = async () => {
  const source = join(ROOT, 'assets-src', 'rings', 'saturn-rings-8k.png');
  const { data, info } = await sharp(source, { limitInputPixels: false })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;

  // Columns averaged over the rows, from the inside out (the source runs
  // the other way). Colour weighted by opacity.
  const column = (x) => {
    const sum = [0, 0, 0, 0];
    for (let y = 0; y < height; y++) {
      const i = (y * width + (width - 1 - x)) * 4;
      const alpha = data[i + 3] / 255;
      for (let c = 0; c < 3; c++) sum[c] += (data[i + c] / 255) * alpha;
      sum[3] += alpha;
    }
    return sum[3] > 0
      ? [sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3], sum[3] / height]
      : [0, 0, 0, 0];
  };

  // Source scale: B ring edge and A ring edge (fraction of the width, from
  // the inside, half-height crossings).
  const B_EDGE = { u: 0.6724, km: 117_580 };
  const A_EDGE = { u: 0.9407, km: 136_775 };
  const kmPerUnit = (A_EDGE.km - B_EDGE.km) / (A_EDGE.u - B_EDGE.u);
  const sourceInnerKm = B_EDGE.km - B_EDGE.u * kmPerUnit;
  const encke = B_EDGE.km + (0.896 - B_EDGE.u) * kmPerUnit;
  console.log(
    `saturn source: ${Math.round(sourceInnerKm)}–${Math.round(sourceInnerKm + kmPerUnit)} km, Encke gap at ${Math.round(encke)} km (real 133,590)`
  );

  const { innerKm, outerKm } = RING_RANGES.saturn;
  const columns = Array.from({ length: width }, (_, x) => column(x));
  const texels = Array.from({ length: WIDTH }, (_, x) => {
    const km = innerKm + ((x + 0.5) / WIDTH) * (outerKm - innerKm);
    const u = ((km - sourceInnerKm) / kmPerUnit) * width - 0.5;
    if (u < 0 || u > width - 1) return [0, 0, 0, 0];
    // Box filter over the source texels this one covers.
    const span = Math.max(1, width / WIDTH);
    const from = Math.max(0, Math.floor(u - span / 2));
    const to = Math.min(width - 1, Math.ceil(u + span / 2));
    const sum = [0, 0, 0, 0];
    let weight = 0;
    for (let s = from; s <= to; s++) {
      const [r, g, b, a] = columns[s];
      sum[0] += r * a;
      sum[1] += g * a;
      sum[2] += b * a;
      sum[3] += a;
      weight++;
    }
    return sum[3] > 0
      ? [sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3], sum[3] / weight]
      : [0, 0, 0, 0];
  });
  await writeStrip(texels, join(ROOT, 'assets-src/textures/saturn/rings.png'));
};

/**
 * Uranus' rings: radius (km), width (km), normal optical depth. The ε ring
 * is the widest and the densest; ν is a faint dusty band further out.
 */
const URANUS_RINGS = [
  { name: '6', km: 41_837, widthKm: 1.5, tau: 0.25 },
  { name: '5', km: 42_234, widthKm: 2, tau: 0.5 },
  { name: '4', km: 42_571, widthKm: 2, tau: 0.3 },
  { name: 'α', km: 44_718, widthKm: 7, tau: 0.4 },
  { name: 'β', km: 45_661, widthKm: 8, tau: 0.3 },
  { name: 'η', km: 47_176, widthKm: 2, tau: 0.3 },
  { name: 'η halo', km: 47_190, widthKm: 55, tau: 0.004 },
  { name: 'γ', km: 47_627, widthKm: 3, tau: 1.2 },
  { name: 'δ', km: 48_300, widthKm: 5, tau: 0.5 },
  { name: 'λ', km: 50_024, widthKm: 2, tau: 0.15 },
  { name: 'ε', km: 51_149, widthKm: 58, tau: 1.5 },
  { name: 'ν', km: 67_300, widthKm: 3_800, tau: 0.0006 },
];
/** Faint dust between the main rings. */
const URANUS_DUST = { fromKm: 41_500, toKm: 51_300, tau: 0.002 };
/** Narrowest a ring is drawn, in texels (~7 km each). */
const MIN_TEXELS = 3;
/** Dark grey, a touch blue: they are among the darkest things known. */
const URANUS_COLOR = [0.58, 0.6, 0.63];

const uranus = async () => {
  const { innerKm, outerKm } = RING_RANGES.uranus;
  const kmPerTexel = (outerKm - innerKm) / WIDTH;
  const opticalDepth = new Float64Array(WIDTH);

  for (let x = 0; x < WIDTH; x++) {
    const km = innerKm + (x + 0.5) * kmPerTexel;
    if (km >= URANUS_DUST.fromKm && km <= URANUS_DUST.toKm)
      opticalDepth[x] += URANUS_DUST.tau;
  }
  for (const ring of URANUS_RINGS) {
    // Drawn at least MIN_TEXELS wide, with soft edges.
    const drawnKm = Math.max(ring.widthKm, MIN_TEXELS * kmPerTexel);
    const { tau } = ring;
    for (let x = 0; x < WIDTH; x++) {
      const km = innerKm + (x + 0.5) * kmPerTexel;
      const offset = Math.abs(km - ring.km) / (drawnKm / 2);
      const edge = Math.min(1, Math.max(0, (1.35 - offset) / 0.7));
      opticalDepth[x] += tau * edge * edge * (3 - 2 * edge);
    }
  }
  const texels = Array.from(opticalDepth, (tau) => [
    ...URANUS_COLOR,
    1 - Math.exp(-tau),
  ]);
  await writeStrip(texels, join(ROOT, 'assets-src/textures/uranus/rings.png'));
};

await saturn();
await uranus();
