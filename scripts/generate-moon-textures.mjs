/**
 * Procedural surface maps for the bodies without a real one: moons, dwarf
 * planets. Each recipe paints the body's best-known traits (Europa's
 * lineae, Iapetus's two faces, Pluto's heart, Io's volcanoes...) over noise
 * and craters. They are stand-ins: drop a real map with the same name in
 * assets-src/textures to replace one.
 *
 *   → assets-src/textures/<body>/map.jpg (equirectangular, 2:1)
 *
 * Then `npm run textures` makes their levels of detail.
 *
 * Usage: npm run moons [-- name ...]   (all of them by default)
 */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT_DIR = resolve(ROOT, 'assets-src/textures');

// ─── Toolkit ────────────────────────────────────────────────────────────────

const createRandom = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Ken Perlin's improved noise, about −1..1. */
const createNoise = (random) => {
  const perm = new Uint8Array(512);
  const base = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [base[i], base[j]] = [base[j], base[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = base[i & 255];

  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a, b, t) => a + (b - a) * t;
  const grad = (hash, x, y, z) => {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return (h & 1 ? -u : u) + (h & 2 ? -v : v);
  };

  return (x, y, z) => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    z -= Math.floor(z);
    const u = fade(x);
    const v = fade(y);
    const w = fade(z);
    const A = perm[X] + Y;
    const AA = perm[A] + Z;
    const AB = perm[A + 1] + Z;
    const B = perm[X + 1] + Y;
    const BA = perm[B] + Z;
    const BB = perm[B + 1] + Z;
    return lerp(
      lerp(
        lerp(grad(perm[AA], x, y, z), grad(perm[BA], x - 1, y, z), u),
        lerp(grad(perm[AB], x, y - 1, z), grad(perm[BB], x - 1, y - 1, z), u),
        v
      ),
      lerp(
        lerp(
          grad(perm[AA + 1], x, y, z - 1),
          grad(perm[BA + 1], x - 1, y, z - 1),
          u
        ),
        lerp(
          grad(perm[AB + 1], x, y - 1, z - 1),
          grad(perm[BB + 1], x - 1, y - 1, z - 1),
          u
        ),
        v
      ),
      w
    );
  };
};

/** Fractal noise: octaves of `noise`, about −1..1. */
const fbm = (noise, x, y, z, octaves, frequency = 1) => {
  let sum = 0;
  let amplitude = 0.5;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x * frequency, y * frequency, z * frequency) * amplitude;
    norm += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }
  return sum / norm / 0.6;
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smoothstep = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const hex = (value) => [
  parseInt(value.slice(1, 3), 16) / 255,
  parseInt(value.slice(3, 5), 16) / 255,
  parseInt(value.slice(5, 7), 16) / 255,
];
/** Colour along a list of stops for t in 0..1. */
const ramp = (stops, t) => {
  const scaled = clamp01(t) * (stops.length - 1);
  const i = Math.min(Math.floor(scaled), stops.length - 2);
  return mix(stops[i], stops[i + 1], scaled - i);
};

/** Unit vector for a longitude and latitude (radians): y is the north pole. */
const direction = (lon, lat) => [
  Math.cos(lat) * Math.cos(lon),
  Math.sin(lat),
  -Math.cos(lat) * Math.sin(lon),
];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const randomDirection = (random) =>
  direction(random() * Math.PI * 2, Math.asin(random() * 2 - 1));

/**
 * One map being painted: `color` per texel (linear-ish 0..1 floats) and a
 * `shade` multiplier that craters darken or brighten.
 */
class Surface {
  constructor(width, seed) {
    this.width = width;
    this.height = width / 2;
    this.random = createRandom(seed);
    this.noise = createNoise(this.random);
    const count = this.width * this.height;
    this.color = new Float32Array(count * 3);
    this.shade = new Float32Array(count).fill(1);
    this.points = new Float32Array(count * 3);
    for (let y = 0; y < this.height; y++) {
      const lat = Math.PI / 2 - ((y + 0.5) / this.height) * Math.PI;
      for (let x = 0; x < this.width; x++) {
        const lon = ((x + 0.5) / this.width) * Math.PI * 2 - Math.PI;
        this.points.set(direction(lon, lat), (y * this.width + x) * 3);
      }
    }
  }

  /** Calls paint(point, index) for every texel; it returns an [r, g, b]. */
  paint(paint) {
    const point = [0, 0, 0];
    for (let i = 0; i < this.shade.length; i++) {
      point[0] = this.points[i * 3];
      point[1] = this.points[i * 3 + 1];
      point[2] = this.points[i * 3 + 2];
      this.color.set(paint(point, i), i * 3);
    }
  }

  /** Blends `color` in with weight(point) (0..1) wherever it is above 0. */
  overlay(color, weight) {
    const point = [0, 0, 0];
    for (let i = 0; i < this.shade.length; i++) {
      point[0] = this.points[i * 3];
      point[1] = this.points[i * 3 + 1];
      point[2] = this.points[i * 3 + 2];
      const w = weight(point);
      if (w <= 0) continue;
      const c = typeof color === 'function' ? color(point) : color;
      for (let k = 0; k < 3; k++) {
        this.color[i * 3 + k] += (c[k] - this.color[i * 3 + k]) * clamp01(w);
      }
    }
  }

  /** Visits the texels within `angle` (radians) of `centre`. */
  forEachNear(centre, angle, visit) {
    const lat = Math.asin(centre[1]);
    const lon = Math.atan2(-centre[2], centre[0]);
    const rowOf = (l) => ((Math.PI / 2 - l) / Math.PI) * this.height;
    const y0 = Math.max(
      0,
      Math.floor(rowOf(Math.min(Math.PI / 2, lat + angle)))
    );
    const y1 = Math.min(
      this.height - 1,
      Math.ceil(rowOf(Math.max(-Math.PI / 2, lat - angle)))
    );
    const cosLat = Math.cos(Math.min(Math.PI / 2, Math.abs(lat) + angle));
    const lonSpan =
      cosLat < 1e-3 ? Math.PI : Math.min(Math.PI, angle / cosLat + 0.01);
    const span = Math.ceil((lonSpan / (Math.PI * 2)) * this.width);
    const xc = Math.round(((lon + Math.PI) / (Math.PI * 2)) * this.width);
    const cosAngle = Math.cos(angle);
    for (let y = y0; y <= y1; y++) {
      for (let dx = -span; dx <= span; dx++) {
        if (span * 2 + 1 > this.width && dx >= this.width - span) break;
        const x = (((xc + dx) % this.width) + this.width) % this.width;
        const i = y * this.width + x;
        const d =
          this.points[i * 3] * centre[0] +
          this.points[i * 3 + 1] * centre[1] +
          this.points[i * 3 + 2] * centre[2];
        if (d >= cosAngle) visit(i, Math.acos(Math.min(1, d)));
      }
    }
  }

  /**
   * An impact crater: darker floor, bright rim, a faint ejecta blanket and,
   * for fresh ones, a bright halo (`rays`).
   */
  crater(centre, radius, { depth = 0.3, rim = 0.25, rays = 0 } = {}) {
    const reach = radius * (rays > 0 ? 3.5 : 1.8);
    this.forEachNear(centre, reach, (i, distance) => {
      const x = distance / radius;
      let factor = 1;
      if (x < 0.85) factor -= depth * (1 - (x / 0.85) ** 4) * 0.8 + depth * 0.2;
      else if (x < 1.1) factor += rim * (1 - Math.abs(x - 0.97) / 0.13);
      else if (x < 1.8) factor += rim * 0.25 * (1 - (x - 1.1) / 0.7);
      if (rays > 0 && x > 1) factor += rays * Math.exp(-(x - 1) * 1.3);
      this.shade[i] *= factor;
    });
  }

  /**
   * `count` craters with radii (radians) between min and max, mostly small;
   * only where `options.where(centre)` holds, if given.
   */
  craters(count, min, max, options = {}) {
    for (let n = 0; n < count; n++) {
      const t = this.random() ** 3;
      const radius = min * (max / min) ** t;
      const fresh = this.random() < (options.freshShare ?? 0.1);
      const centre = randomDirection(this.random);
      if (options.where && !options.where(centre)) continue;
      this.crater(centre, radius, {
        depth: options.depth ?? 0.3,
        rim: options.rim ?? 0.25,
        rays: fresh ? (options.rays ?? 0) : 0,
      });
    }
  }

  /**
   * Thin lines along great circles: `count` arcs, each up to `length`
   * radians long and `width` radians wide, wobbling with noise.
   */
  lines(count, { width, length, color, strength = 1, wobble = 0.01, where }) {
    for (let n = 0; n < count; n++) {
      const pole = randomDirection(this.random);
      const along = randomDirection(this.random);
      // Make `along` perpendicular to the pole: the arc's middle.
      const k = dot(along, pole);
      const middle = along.map((v, j) => v - pole[j] * k);
      const m = Math.hypot(...middle);
      if (m < 1e-3) continue;
      middle.forEach((_, j) => (middle[j] /= m));
      const arc = length * (0.4 + 0.6 * this.random());
      const lineWidth = width * (0.5 + this.random());
      const offset = this.random() * 100;
      this.overlay(color, (p) => {
        if (where && !where(p)) return 0;
        if (dot(p, middle) < Math.cos(arc / 2)) return 0;
        const wobbleBy =
          this.noise(p[0] * 6 + offset, p[1] * 6, p[2] * 6) * wobble;
        const distance = Math.abs(dot(p, pole) + wobbleBy);
        return (
          strength * (1 - smoothstep(lineWidth * 0.3, lineWidth, distance))
        );
      });
    }
  }

  async save(name) {
    const pixels = new Uint8Array(this.shade.length * 3);
    for (let i = 0; i < this.shade.length; i++) {
      for (let k = 0; k < 3; k++) {
        const value = clamp01(this.color[i * 3 + k] * this.shade[i]);
        pixels[i * 3 + k] = Math.round(value * 255);
      }
    }
    const output = resolve(OUTPUT_DIR, name, 'map.jpg');
    mkdirSync(dirname(output), { recursive: true });
    await sharp(pixels, {
      raw: { width: this.width, height: this.height, channels: 3 },
    })
      .jpeg({ quality: 88, mozjpeg: true })
      .toFile(output);
    console.log(`${name}/map.jpg`);
  }
}

/** Base colour from noise along a palette, with some variation. */
const paintTerrain = (
  surface,
  palette,
  { frequency = 2, octaves = 6, contrast = 1 } = {}
) =>
  surface.paint((p) =>
    ramp(
      palette,
      0.5 +
        0.5 *
          contrast *
          fbm(surface.noise, p[0], p[1], p[2], octaves, frequency)
    )
  );

const DEG = Math.PI / 180;
/** Direction of a surface point given in degrees. */
const at = (lonDeg, latDeg) => direction(lonDeg * DEG, latDeg * DEG);

// ─── Recipes ────────────────────────────────────────────────────────────────

const RECIPES = {
  phobos: (s) => {
    paintTerrain(s, ['#3f3830', '#5e554b', '#7a7065'].map(hex), {
      frequency: 3,
    });
    s.crater(at(-45, 1), 0.33, { depth: 0.35, rim: 0.3 }); // Stickney
    s.craters(500, 0.008, 0.12, { depth: 0.3 });
    // Grooves radiating from Stickney.
    s.lines(25, {
      width: 0.008,
      length: 1.6,
      color: hex('#2f2a24'),
      strength: 0.5,
    });
  },
  deimos: (s) => {
    paintTerrain(s, ['#5c5248', '#7a6e62', '#93877a'].map(hex), {
      frequency: 2.5,
    });
    s.craters(120, 0.01, 0.15, { depth: 0.15, rim: 0.1 });
  },
  io: (s) => {
    paintTerrain(s, ['#b88a3a', '#d9b65a', '#efe08a', '#f4efc0'].map(hex), {
      frequency: 2.5,
      contrast: 1.3,
    });
    // Reddish poles.
    s.overlay(
      hex('#8a5a3a'),
      (p) => smoothstep(0.6, 0.95, Math.abs(p[1])) * 0.7
    );
    // Volcanoes: dark calderas with red or white plume deposits.
    for (let n = 0; n < 120; n++) {
      const centre = randomDirection(s.random);
      if (Math.abs(centre[1]) > 0.85) continue;
      const size = 0.02 + s.random() ** 2 * 0.08;
      const halo = s.random() < 0.3 ? hex('#c8502a') : hex('#e8e0c0');
      s.overlay(halo, (p) => {
        const d = Math.acos(Math.min(1, dot(p, centre)));
        return d < size * 3 ? 0.5 * (1 - smoothstep(size, size * 3, d)) : 0;
      });
      s.overlay(hex('#1e1510'), (p) => {
        const d = Math.acos(Math.min(1, dot(p, centre)));
        return d < size * 0.6 ? 1 - smoothstep(size * 0.25, size * 0.6, d) : 0;
      });
    }
  },
  europa: (s) => {
    paintTerrain(s, ['#b9a98f', '#d8cdb8', '#efe9dc'].map(hex), {
      frequency: 2,
    });
    // Lineae: long, reddish-brown cracks in the ice.
    s.lines(45, {
      width: 0.008,
      length: 2.4,
      color: hex('#8a5a3c'),
      strength: 0.6,
      wobble: 0.015,
    });
    s.lines(90, {
      width: 0.004,
      length: 1.0,
      color: hex('#a0785a'),
      strength: 0.4,
    });
    s.craters(25, 0.01, 0.05, {
      depth: 0.1,
      rim: 0.15,
      rays: 0.3,
      freshShare: 0.5,
    });
  },

  ganymede: (s) => {
    // Old dark terrain and younger bright, grooved terrain.
    s.paint((p) => {
      const region = fbm(s.noise, p[0], p[1], p[2], 5, 1.5);
      const detail = fbm(s.noise, p[0] + 9, p[1], p[2], 6, 6);
      const dark = ramp(
        ['#4d4439', '#635849', '#776a59'].map(hex),
        0.5 + 0.5 * detail
      );
      const light = ramp(
        ['#8f8679', '#aea597', '#c9c1b4'].map(hex),
        0.5 + 0.5 * detail
      );
      return mix(dark, light, smoothstep(-0.15, 0.15, region));
    });
    s.overlay(
      hex('#d9d4cc'),
      (p) => smoothstep(0.75, 0.95, Math.abs(p[1])) * 0.6
    );
    s.lines(220, {
      width: 0.006,
      length: 0.8,
      color: hex('#b8b0a3'),
      strength: 0.5,
    });
    s.craters(700, 0.006, 0.08, {
      depth: 0.2,
      rim: 0.25,
      rays: 0.4,
      freshShare: 0.15,
    });
  },
  callisto: (s) => {
    paintTerrain(s, ['#3b342d', '#4f463c', '#62584c'].map(hex), {
      frequency: 2.5,
    });
    s.crater(at(-56, 14), 0.35, { depth: 0.05, rim: 0.2 }); // Valhalla
    s.craters(1600, 0.004, 0.05, {
      depth: 0.1,
      rim: 0.55,
      rays: 0.5,
      freshShare: 0.3,
    });
  },
  mimas: (s) => {
    paintTerrain(s, ['#8d8a85', '#aba8a2', '#c4c1bb'].map(hex), {
      frequency: 2,
    });
    s.crater(at(-112, 0), 0.34, { depth: 0.3, rim: 0.3 }); // Herschel
    s.craters(800, 0.01, 0.15, { depth: 0.28 });
  },
  enceladus: (s) => {
    paintTerrain(s, ['#dfe4ea', '#eef1f5', '#fbfcfd'].map(hex), {
      frequency: 3,
      contrast: 0.6,
    });
    // Old, cratered north; young, smooth south.
    s.craters(300, 0.01, 0.08, {
      depth: 0.12,
      rim: 0.12,
      where: (p) => p[1] > -0.3,
    });
    // Tiger stripes: four parallel fractures across the south pole.
    s.overlay(hex('#6f9cc0'), (p) => {
      if (p[1] > -0.75) return 0;
      const across =
        p[0] * 0.8 +
        p[2] * 0.6 +
        0.02 * s.noise(p[0] * 20, p[1] * 20, p[2] * 20);
      let w = 0;
      for (const offset of [-0.15, -0.05, 0.05, 0.15]) {
        w = Math.max(
          w,
          1 - smoothstep(0.004, 0.014, Math.abs(across - offset))
        );
      }
      return w * smoothstep(-0.75, -0.85, p[1]) * 0.85;
    });
  },
  tethys: (s) => {
    paintTerrain(s, ['#b9b6b0', '#d3d0ca', '#e6e3dd'].map(hex), {
      frequency: 2,
    });
    s.crater(at(-130, 30), 0.65, { depth: 0.15, rim: 0.2 }); // Odysseus
    s.lines(1, {
      width: 0.05,
      length: 2.6,
      color: hex('#99958e'),
      strength: 0.6,
    }); // Ithaca Chasma
    s.craters(900, 0.008, 0.12, { depth: 0.22 });
  },
  dione: (s) => {
    paintTerrain(s, ['#8f8b85', '#aaa69f', '#c2beb7'].map(hex), {
      frequency: 2,
    });
    // Bright ice cliffs ("wisps") on the trailing hemisphere.
    s.lines(70, {
      width: 0.01,
      length: 0.9,
      color: hex('#eeeeee'),
      strength: 0.7,
      where: (p) => p[2] > 0.2,
    });
    s.craters(800, 0.008, 0.1, { depth: 0.22 });
  },
  rhea: (s) => {
    paintTerrain(s, ['#a29e97', '#bdb9b2', '#d2cec7'].map(hex), {
      frequency: 2,
    });
    s.craters(1400, 0.006, 0.14, {
      depth: 0.25,
      rim: 0.25,
      rays: 0.3,
      freshShare: 0.05,
    });
  },
  titan: (s) => {
    // Under the haze: bright highlands, dark dune seas near the equator.
    s.paint((p) => {
      const n = fbm(s.noise, p[0], p[1], p[2], 6, 2);
      const equator = 1 - smoothstep(0.2, 0.5, Math.abs(p[1]));
      const dunes = smoothstep(0.0, 0.3, -n) * equator;
      return mix(
        ramp(['#b9813f', '#d29a52', '#e2b06a'].map(hex), 0.5 + 0.5 * n),
        hex('#7a4f24'),
        dunes * 0.7
      );
    });
    // Polar lakes.
    s.overlay(hex('#3a2a1a'), (p) =>
      p[1] > 0.85
        ? smoothstep(0.1, 0.3, fbm(s.noise, p[0] * 3, p[1] * 3, p[2] * 3, 4, 2))
        : 0
    );
  },
  iapetus: (s) => {
    paintTerrain(s, ['#cfc8bd', '#e3ddd2', '#f1ece4'].map(hex), {
      frequency: 2,
    });
    s.craters(700, 0.008, 0.2, { depth: 0.2 });
    // Cassini Regio: the whole leading hemisphere is dark, out to high
    // latitudes, with a ragged edge.
    const leading = at(-90, 0);
    s.overlay(
      (p) =>
        ramp(
          ['#2a1c12', '#3d2a1b', '#55402c'].map(hex),
          0.5 + 0.5 * fbm(s.noise, p[0], p[1], p[2], 5, 4)
        ),
      (p) =>
        smoothstep(
          -0.05,
          0.1,
          dot(p, leading) +
            0.15 * fbm(s.noise, p[0], p[1], p[2], 5, 3) -
            Math.abs(p[1]) ** 2 * 0.6
        )
    );
    // Equatorial ridge.
    s.overlay(hex('#6b5844'), (p) =>
      dot(p, leading) > 0.1
        ? 0.5 * (1 - smoothstep(0.005, 0.02, Math.abs(p[1])))
        : 0
    );
  },

  miranda: (s) => {
    paintTerrain(s, ['#8a8781', '#a7a49e', '#c0bdb7'].map(hex), {
      frequency: 2,
    });
    // Coronae: patches of parallel bright and dark bands.
    for (const centre of [at(0, -40), at(120, -30), at(-120, -35)]) {
      const pole = randomDirection(s.random);
      s.overlay(
        (p) =>
          Math.sin(dot(p, pole) * 120) > 0 ? hex('#cfccc6') : hex('#6f6c66'),
        (p) =>
          0.6 *
          (1 - smoothstep(0.35, 0.5, Math.acos(Math.min(1, dot(p, centre)))))
      );
    }
    s.craters(300, 0.01, 0.1, { depth: 0.2 });
  },
  ariel: (s) => {
    paintTerrain(s, ['#9c9892', '#b8b4ad', '#d0ccc5'].map(hex), {
      frequency: 2,
    });
    s.lines(40, {
      width: 0.02,
      length: 1.4,
      color: hex('#7a766f'),
      strength: 0.6,
    });
    s.craters(500, 0.008, 0.08, { depth: 0.2, rays: 0.3, freshShare: 0.1 });
  },
  umbriel: (s) => {
    paintTerrain(s, ['#3e3c39', '#4e4b47', '#5d5a55'].map(hex), {
      frequency: 2,
      contrast: 0.7,
    });
    // Wunda: a bright ring near the equator.
    const wunda = at(-80, -8);
    s.overlay(
      hex('#c9c5bd'),
      (p) =>
        0.9 *
        (1 -
          smoothstep(
            0.012,
            0.03,
            Math.abs(Math.acos(Math.min(1, dot(p, wunda))) - 0.07)
          ))
    );
    s.craters(900, 0.008, 0.12, { depth: 0.25 });
  },
  titania: (s) => {
    paintTerrain(s, ['#7e756c', '#998f85', '#b0a69b'].map(hex), {
      frequency: 2,
    });
    s.lines(25, {
      width: 0.02,
      length: 1.6,
      color: hex('#5d554d'),
      strength: 0.6,
    });
    s.craters(900, 0.008, 0.1, { depth: 0.22, rays: 0.3, freshShare: 0.05 });
  },
  oberon: (s) => {
    paintTerrain(s, ['#5b534b', '#71685e', '#857b70'].map(hex), {
      frequency: 2,
    });
    s.craters(1100, 0.008, 0.14, {
      depth: 0.22,
      rim: 0.2,
      rays: 0.4,
      freshShare: 0.08,
    });
  },
  triton: (s) => {
    // Northern "cantaloupe" terrain and a bright pinkish southern cap.
    s.paint((p) => {
      const cells = Math.abs(fbm(s.noise, p[0], p[1], p[2], 4, 9));
      const north = ramp(
        ['#9c8f86', '#b9aca2', '#cdbfb4'].map(hex),
        1 - cells * 2
      );
      const cap = ramp(
        ['#d9b9ab', '#e8cfc3', '#f3e2d9'].map(hex),
        0.5 + 0.5 * fbm(s.noise, p[0], p[1], p[2], 5, 3)
      );
      return mix(
        north,
        cap,
        smoothstep(
          0.05,
          -0.25,
          p[1] + 0.1 * fbm(s.noise, p[0], p[1], p[2], 4, 4)
        )
      );
    });
    // Dark streaks left by nitrogen geysers on the cap.
    s.lines(60, {
      width: 0.008,
      length: 0.25,
      color: hex('#5a4a44'),
      strength: 0.7,
      where: (p) => p[1] < -0.3,
    });
    s.craters(60, 0.008, 0.04, { depth: 0.15 });
  },
  ceres: (s) => {
    paintTerrain(s, ['#3f3d3a', '#55524e', '#6a6762'].map(hex), {
      frequency: 2.5,
    });
    s.craters(1000, 0.008, 0.12, { depth: 0.25, rim: 0.2 });
    // Occator's bright salt deposits.
    const occator = at(-120, 20);
    s.crater(occator, 0.11, { depth: 0.2, rim: 0.3 });
    s.overlay(
      hex('#f2f2ef'),
      (p) =>
        1 - smoothstep(0.008, 0.02, Math.acos(Math.min(1, dot(p, occator))))
    );
  },
  pluto: (s) => {
    paintTerrain(s, ['#7c5a3f', '#9e7a58', '#c19e7c'].map(hex), {
      frequency: 2,
    });
    // Cthulhu Macula: a long dark red region along the equator, west of
    // the heart.
    s.overlay(
      (p) =>
        ramp(
          ['#3a1d12', '#5a2e1c'].map(hex),
          0.5 + 0.5 * fbm(s.noise, p[0], p[1], p[2], 4, 5)
        ),
      (p) => {
        const lon = Math.atan2(-p[2], p[0]) / DEG;
        const lat = Math.asin(p[1]) / DEG;
        const ellipse = ((lon - 110) / 62) ** 2 + ((lat + 3) / 20) ** 2;
        return (
          0.9 *
          (1 -
            smoothstep(
              0.7,
              1.0,
              ellipse + 0.4 * fbm(s.noise, p[0], p[1], p[2], 5, 4)
            ))
        );
      }
    );
    // Tombaugh Regio: the bright heart (Sputnik Planitia is its left lobe).
    const lobes = [
      [at(175, 20), 0.36],
      [at(-150, 5), 0.42],
    ];
    s.overlay(
      (p) =>
        ramp(
          ['#e9dccb', '#f6eee3'].map(hex),
          0.5 + 0.5 * fbm(s.noise, p[0], p[1], p[2], 4, 6)
        ),
      (p) => {
        let w = 0;
        for (const [centre, size] of lobes) {
          const d =
            Math.acos(Math.min(1, dot(p, centre))) +
            0.06 * fbm(s.noise, p[0], p[1], p[2], 4, 4);
          w = Math.max(w, 1 - smoothstep(size * 0.8, size, d));
        }
        return w;
      }
    );
    s.craters(200, 0.008, 0.08, { depth: 0.15 });
  },
  charon: (s) => {
    paintTerrain(s, ['#6d6965', '#8a8681', '#a39f9a'].map(hex), {
      frequency: 2,
    });
    // Mordor Macula: the reddish north pole.
    s.overlay(
      hex('#5a3524'),
      (p) =>
        smoothstep(
          0.75,
          0.92,
          p[1] + 0.05 * fbm(s.noise, p[0], p[1], p[2], 4, 5)
        ) * 0.85
    );
    s.lines(6, {
      width: 0.02,
      length: 1.5,
      color: hex('#55514c'),
      strength: 0.6,
      where: (p) => Math.abs(p[1]) < 0.4,
    });
    s.craters(400, 0.008, 0.08, { depth: 0.2, rays: 0.3, freshShare: 0.08 });
  },
};

/** Bigger bodies get more texels: they can fill the screen. */
const WIDTHS = {
  phobos: 1024,
  deimos: 1024,
  mimas: 1024,
  enceladus: 1024,
  miranda: 1024,
};
const DEFAULT_WIDTH = 2048;

/** Same seed for a body every run, whichever others are generated. */
const seedOf = (name) =>
  [...name].reduce(
    (hash, c) => Math.imul(hash ^ c.charCodeAt(0), 16777619),
    2166136261
  );

const names = process.argv.slice(2).length
  ? process.argv.slice(2)
  : Object.keys(RECIPES);
for (const name of names) {
  const recipe = RECIPES[name];
  if (!recipe) throw new Error(`No recipe for ${name}`);
  const surface = new Surface(WIDTHS[name] ?? DEFAULT_WIDTH, seedOf(name));
  recipe(surface);
  await surface.save(name);
}
