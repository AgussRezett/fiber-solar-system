/**
 * Reads the moon ephemerides of the astraeus-data-<planet> npm packages
 * (MIT, https://github.com/anipatke/Astraeus): JPL Horizons state vectors
 * as piecewise Chebyshev fits, 2010–2030, ICRF (EQJ), TDB seconds from
 * J2000, km, about each system's barycentre.
 *
 * Only used offline (scripts/fit-moon-ephemerides.mjs): the packages weigh
 * up to ~60 MB each and are downloaded into assets-src/catalogs/astraeus.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const CACHE = resolve(ROOT, 'assets-src/catalogs/astraeus');
const VERSION = '0.15.1';
const CHUNK_MAGIC = 'ACF1';
const CHUNK_HEADER_BYTES = 20;

/** Downloads and unpacks a package once; returns its directory. */
const ensurePackage = async (name) => {
  const directory = resolve(CACHE, `${name}-${VERSION}`);
  if (existsSync(resolve(directory, 'package.json'))) return directory;
  const url = `https://registry.npmjs.org/${name}/-/${name}-${VERSION}.tgz`;
  console.log(`Downloading ${url}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed: ${response.status}`);
  mkdirSync(directory, { recursive: true });
  const archive = resolve(CACHE, `${name}-${VERSION}.tgz`);
  writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
  execFileSync('tar', [
    'xzf',
    archive,
    '-C',
    directory,
    '--strip-components=1',
  ]);
  return directory;
};

/** Varint, zig-zag, quantized Chebyshev coefficients (see the package). */
const decodeChunk = (bytes, expected) => {
  const magic = String.fromCharCode(...bytes.subarray(0, 4));
  if (magic !== CHUNK_MAGIC) throw new Error(`Bad chunk magic "${magic}"`);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const segmentCount = view.getUint32(4, true);
  const coefficientCount = view.getUint16(8, true);
  const startTdbS = view.getFloat64(12, true);
  if (
    segmentCount !== expected.segmentCount ||
    coefficientCount !== expected.coefficientCount ||
    startTdbS !== expected.startTdbS
  ) {
    throw new Error('Chunk header does not match its index entry');
  }
  const coefficients = new Float64Array(segmentCount * 3 * coefficientCount);
  let position = CHUNK_HEADER_BYTES;
  for (let index = 0; index < coefficients.length; index++) {
    let value = 0;
    let scale = 1;
    let byte;
    do {
      byte = bytes[position++];
      value += (byte & 0x7f) * scale;
      scale *= 128;
    } while (byte & 0x80);
    const signed = value % 2 === 0 ? value / 2 : -(value + 1) / 2;
    coefficients[index] = signed * expected.quantumKm;
  }
  return { startTdbS, segmentCount, coefficientCount, coefficients };
};

/** Value and derivative (per unit x) of a Chebyshev series (Clenshaw). */
const chebyshev = (coefficients, offset, count, x) => {
  let b1 = 0;
  let b2 = 0;
  let d1 = 0;
  let d2 = 0;
  for (let k = count - 1; k >= 1; k--) {
    const b0 = 2 * x * b1 - b2 + coefficients[offset + k];
    const d0 = 2 * x * d1 - d2 + 2 * b1;
    b2 = b1;
    b1 = b0;
    d2 = d1;
    d1 = d0;
  }
  return [x * b1 - b2 + coefficients[offset], x * d1 - d2 + b1];
};

/** One body's series: state (km, km/s) about the barycentre at a TDB time. */
const loadBody = (directory, setId, entry) => {
  const chunks = entry.chunks.map((chunk) =>
    decodeChunk(readFileSync(resolve(directory, 'data', setId, chunk.path)), {
      segmentCount: chunk.segmentCount,
      coefficientCount: entry.fit.degree + 1,
      startTdbS: chunk.startTdbS,
      quantumKm: entry.fit.quantumKm,
    })
  );
  const { segmentSeconds } = entry.fit;
  const first = chunks[0].startTdbS;
  const last = chunks.at(-1);
  const end = last.startTdbS + last.segmentCount * segmentSeconds;

  const stateAt = (tdbS) => {
    if (tdbS < first || tdbS > end) throw new Error('Outside the series');
    const chunk =
      chunks.findLast((candidate) => candidate.startTdbS <= tdbS) ?? chunks[0];
    const elapsed = (tdbS - chunk.startTdbS) / segmentSeconds;
    const segment = Math.min(
      chunk.segmentCount - 1,
      Math.max(0, Math.floor(elapsed))
    );
    const x = 2 * (elapsed - segment) - 1;
    const n = chunk.coefficientCount;
    const offset = segment * 3 * n;
    const position = [];
    const velocity = [];
    for (let axis = 0; axis < 3; axis++) {
      const [value, slope] = chebyshev(
        chunk.coefficients,
        offset + axis * n,
        n,
        x
      );
      position.push(value);
      velocity.push((slope * 2) / segmentSeconds);
    }
    return { position, velocity };
  };
  return { startTdbS: first, endTdbS: end, stateAt };
};

/**
 * Moon ephemeris of a planet's package: state of `moon` relative to the
 * planet's centre, in EQJ (km, km/s), at TDB seconds from J2000.
 */
export const loadMoonSeries = async (packageName, moon) => {
  const directory = await ensurePackage(packageName);
  const exports = JSON.parse(
    readFileSync(resolve(directory, 'package.json'), 'utf8')
  ).exports;
  const indexPath = resolve(directory, exports['./index.json']);
  const index = JSON.parse(readFileSync(indexPath, 'utf8'));
  if (index.frame !== 'EQJ') throw new Error(`Frame is ${index.frame}`);
  const setId = index.id;
  const entryOf = (id) => {
    const entry = index.bodies.find((body) => body.id === id);
    if (!entry) throw new Error(`No body "${id}" in ${packageName}`);
    return entry;
  };
  const centre = loadBody(directory, setId, entryOf(index.centre));
  const body = loadBody(directory, setId, entryOf(moon));
  return {
    startTdbS: Math.max(centre.startTdbS, body.startTdbS),
    endTdbS: Math.min(centre.endTdbS, body.endTdbS),
    stateAt: (tdbS) => {
      const own = body.stateAt(tdbS);
      const planet = centre.stateAt(tdbS);
      return {
        position: own.position.map(
          (value, axis) => value - planet.position[axis]
        ),
        velocity: own.velocity.map(
          (value, axis) => value - planet.velocity[axis]
        ),
      };
    },
  };
};
