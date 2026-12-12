/**
 * Generates the texture levels of detail served by the app.
 *
 *   assets-src/textures/<path>  →  public/assets/textures/low/<path>   (≤ 1024 px wide)
 *                                   public/assets/textures/high/<path>  (≤ 4096 px wide)
 *
 * and writes src/loading/textureLods.generated.json, which tells the app
 * which levels exist for each texture. "high" is omitted when the source is
 * no bigger than "low". Only changed sources are re-encoded.
 *
 * Usage: npm run textures
 */
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, join, posix, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_DIR = join(ROOT, 'assets-src', 'textures');
const OUTPUT_DIR = join(ROOT, 'public', 'assets', 'textures');
const MANIFEST_PATH = join(
  ROOT,
  'src',
  'loading',
  'textureLods.generated.json'
);
const PUBLIC_URL = '/assets/textures';

/** Max width per level. Equirectangular maps are 2:1, so 1024×512 and 4096×2048. */
const LEVELS = { low: 1024, high: 4096 };
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.gif']);
/** Folders kept only as history; never served. */
const IGNORED_DIRS = new Set(['old']);
/**
 * Star fields are made of 1 px stars: averaging pixels (a normal resize)
 * erases them. These are shrunk keeping the brightest pixel of each block
 * instead.
 */
const STAR_FIELDS = new Set(['stars_milky_way.jpg']);

const listImages = async (dir) => {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        return IGNORED_DIRS.has(entry.name) ? [] : listImages(path);
      }
      return IMAGE_EXTENSIONS.has(extname(entry.name).toLowerCase())
        ? [path]
        : [];
    })
  );
  return files.flat();
};

/** JPGs stay JPG (smaller); anything with possible alpha becomes PNG. */
const getOutputPath = (sourcePath) => {
  const ext = extname(sourcePath).toLowerCase();
  const outExt = ext === '.jpg' || ext === '.jpeg' ? '.jpg' : '.png';
  return relative(SOURCE_DIR, sourcePath).slice(0, -ext.length) + outExt;
};

const isUpToDate = async (source, output) => {
  try {
    return (await stat(output)).mtimeMs >= (await stat(source)).mtimeMs;
  } catch {
    return false;
  }
};

/** Max-pooling: each output pixel takes the brightest value of its block. */
const shrinkKeepingPeaks = async (source, width) => {
  const { data, info } = await sharp(source, { limitInputPixels: false })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const factor = Math.ceil(info.width / width);
  if (factor <= 1) return sharp(source, { limitInputPixels: false });

  const { channels } = info;
  const outWidth = Math.floor(info.width / factor);
  const outHeight = Math.floor(info.height / factor);
  const out = Buffer.alloc(outWidth * outHeight * channels);

  for (let y = 0; y < outHeight; y++) {
    for (let x = 0; x < outWidth; x++) {
      const target = (y * outWidth + x) * channels;
      for (let dy = 0; dy < factor; dy++) {
        const row = (y * factor + dy) * info.width;
        for (let dx = 0; dx < factor; dx++) {
          const from = (row + x * factor + dx) * channels;
          for (let c = 0; c < channels; c++) {
            out[target + c] = Math.max(out[target + c], data[from + c]);
          }
        }
      }
    }
  }

  return sharp(out, {
    raw: { width: outWidth, height: outHeight, channels },
  });
};

const encode = async (source, output, width, channels, isStarField) => {
  let image = isStarField
    ? await shrinkKeepingPeaks(source, width)
    : sharp(source, { limitInputPixels: false }).resize({
        width,
        withoutEnlargement: true,
      });
  // Grayscale maps (displacement, specular) stay single-channel.
  if (channels === 1) image = image.toColourspace('b-w');
  image =
    extname(output) === '.jpg'
      ? image.jpeg({ quality: 85, mozjpeg: true })
      : image.png({ compressionLevel: 9 });

  await mkdir(dirname(output), { recursive: true });
  await image.toFile(output);
};

const toUrlPath = (path) => path.split(sep).join(posix.sep);

const main = async () => {
  const sources = (await listImages(SOURCE_DIR)).sort();
  const manifest = {};

  for (const source of sources) {
    const { width, channels } = await sharp(source, {
      limitInputPixels: false,
    }).metadata();
    const key = toUrlPath(relative(SOURCE_DIR, source));
    const outputPath = getOutputPath(source);
    manifest[key] = {};

    for (const [level, maxWidth] of Object.entries(LEVELS)) {
      const isRedundant = level === 'high' && width <= LEVELS.low;
      if (isRedundant) continue;

      const output = join(OUTPUT_DIR, level, outputPath);
      if (!(await isUpToDate(source, output))) {
        await encode(source, output, maxWidth, channels, STAR_FIELDS.has(key));
        console.log(`${level.padEnd(4)} ${key}`);
      }
      manifest[key][level] = `${PUBLIC_URL}/${level}/${toUrlPath(outputPath)}`;
    }
  }

  await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`${sources.length} textures → ${relative(ROOT, MANIFEST_PATH)}`);
};

await main();
