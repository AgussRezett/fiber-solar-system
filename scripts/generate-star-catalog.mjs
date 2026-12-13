/**
 * Builds the 3D star field from the HYG database (v4.1, CC BY-SA 4.0,
 * https://github.com/astronexus/HYG-Database): real positions, absolute
 * magnitudes and colour indexes of ~110k stars.
 *
 * Output: public/assets/stars/hyg.bin, little-endian:
 *   uint32  count
 *   float32 position[count * 3]  parsecs, scene axes (Y = ecliptic north)
 *   int16   absMag[count]        absolute magnitude × 100
 *   int16   colorIndex[count]    B−V colour index × 1000
 *
 * Usage: npm run stars (downloads the catalogue into assets-src/catalogs the
 * first time).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = resolve(ROOT, 'assets-src/catalogs/hygdata_v41.csv');
const SOURCE_URL =
  'https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv';
const OUTPUT = resolve(ROOT, 'public/assets/stars/hyg.bin');

/** Farther than this the parallaxes are too uncertain to place a star. */
const MAX_DISTANCE_PC = 1000;
/** HYG marks stars without a usable distance with this value. */
const UNKNOWN_DISTANCE_PC = 100000;
/** Colour index used when the catalogue has none (a Sun-like star). */
const DEFAULT_COLOR_INDEX = 0.65;
/** Obliquity of the ecliptic at J2000. */
const OBLIQUITY = (23.4392811 * Math.PI) / 180;

const splitCsvLine = (line) => {
  const fields = [];
  let field = '';
  let quoted = false;
  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) {
      fields.push(field);
      field = '';
    } else field += char;
  }
  fields.push(field);
  return fields;
};

if (!existsSync(SOURCE)) {
  console.log(`Downloading ${SOURCE_URL}`);
  const response = await fetch(SOURCE_URL);
  if (!response.ok) throw new Error(`Download failed: ${response.status}`);
  mkdirSync(dirname(SOURCE), { recursive: true });
  writeFileSync(SOURCE, Buffer.from(await response.arrayBuffer()));
}

const [header, ...rows] = readFileSync(SOURCE, 'utf8').trim().split('\n');
const column = Object.fromEntries(
  splitCsvLine(header).map((name, index) => [name, index])
);

const cos = Math.cos(OBLIQUITY);
const sin = Math.sin(OBLIQUITY);
const stars = [];
for (const row of rows) {
  const fields = splitCsvLine(row);
  const distance = Number(fields[column.dist]);
  // The Sun (distance 0) is drawn by the scene itself.
  if (!(distance > 0) || distance >= UNKNOWN_DISTANCE_PC) continue;
  if (distance > MAX_DISTANCE_PC) continue;

  // Equatorial J2000 (x → vernal equinox, z → celestial north pole) to
  // ecliptic, then to scene axes like eclipticToScene: (x, z, −y).
  const x = Number(fields[column.x]);
  const y = Number(fields[column.y]);
  const z = Number(fields[column.z]);
  const eclipticY = y * cos + z * sin;
  const eclipticZ = -y * sin + z * cos;

  const colorIndex = fields[column.ci];
  stars.push({
    position: [x, eclipticZ, -eclipticY],
    absMag: Number(fields[column.absmag]),
    colorIndex: colorIndex === '' ? DEFAULT_COLOR_INDEX : Number(colorIndex),
  });
}

const count = stars.length;
const buffer = new ArrayBuffer(4 + count * 12 + count * 4);
new Uint32Array(buffer, 0, 1)[0] = count;
const positions = new Float32Array(buffer, 4, count * 3);
const absMags = new Int16Array(buffer, 4 + count * 12, count);
const colorIndexes = new Int16Array(buffer, 4 + count * 14, count);
stars.forEach((star, index) => {
  positions.set(star.position, index * 3);
  absMags[index] = Math.round(star.absMag * 100);
  colorIndexes[index] = Math.round(
    Math.min(Math.max(star.colorIndex, -0.5), 3) * 1000
  );
});

mkdirSync(dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT, Buffer.from(buffer));
console.log(
  `${count} stars → ${OUTPUT} (${(buffer.byteLength / 1024 / 1024).toFixed(2)} MB)`
);
