/**
 * Runs in a Web Worker (galaxy.worker.ts), so it imports nothing that needs
 * the main thread, not even three.
 */
/** Distance from the Sun to the galactic centre, in kpc. */
export const SUN_GALACTIC_RADIUS_KPC = 8.2;
const degToRad = (degrees: number) => (degrees * Math.PI) / 180;
const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/**
 * Procedural Milky Way, in kpc, in the galactic frame of galacticFrame.ts:
 * centre at the origin, the Sun at (−8.2, 0, 0), north pole +z, turning
 * clockwise seen from the north. Every particle is a soft blob of light a few
 * hundred parsecs wide (a cloud of stars), not a single star.
 *
 * The structure follows what is known of our galaxy: a central bulge and bar,
 * four logarithmic spiral arms (two major), star-forming regions along the
 * arms, dust lanes on their inner edge, and the small Orion spur where the
 * Sun is.
 */

/** Pitch angle of the spiral arms. */
const ARM_PITCH = degToRad(12);
const ARM_TANGENT = Math.tan(ARM_PITCH);
/** Where the arms leave the ends of the bar (kpc). */
const ARM_START_RADIUS = 3;
const DISC_RADIUS = 15.5;
/**
 * The Sun lies between the Sagittarius arm (inside, ~1.3 kpc away) and the
 * Perseus arm (outside): arm 0 crosses the Sun's direction at this radius.
 */
const INNER_ARM_RADIUS_AT_SUN = 6.95;
/** Angle of the bar to the Sun–centre line; its near end at longitude > 0. */
const BAR_ANGLE = degToRad(27);
const BAR_HALF_LENGTH = 4.5;

/** Angle of arm 0 where it leaves the bar, chosen to frame the Sun. */
const ARM_PHASE =
  Math.PI - Math.log(INNER_ARM_RADIUS_AT_SUN / ARM_START_RADIUS) / ARM_TANGENT;
/** Arms 1 and 3 (Scutum–Centaurus and Perseus) are the major ones. */
const ARMS = [0, 1, 2, 3].map((index) => ({
  phase: ARM_PHASE + (index * Math.PI) / 2,
  brightness: index % 2 === 1 ? 1 : 0.6,
}));

type Rgb = readonly [number, number, number];
const YOUNG_STARS: Rgb = [0.55, 0.7, 1];
const OLD_STARS: Rgb = [1, 0.84, 0.62];
const DISC_STARS: Rgb = [0.95, 0.9, 0.84];
const NEBULAE: Rgb = [1, 0.32, 0.52];

/** Small fast seeded PRNG (mulberry32): the galaxy looks the same each time. */
const createRandom = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

class ParticleWriter {
  readonly positions: number[] = [];
  readonly colors: number[] = [];
  readonly sizes: number[] = [];
  readonly random = createRandom(20260101);

  gaussian() {
    const u = 1 - this.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * this.random());
  }

  push(
    x: number,
    y: number,
    z: number,
    color: Rgb,
    brightness: number,
    size: number
  ) {
    this.positions.push(x, y, z);
    this.colors.push(
      color[0] * brightness,
      color[1] * brightness,
      color[2] * brightness
    );
    this.sizes.push(size);
  }

  /** Angle of an arm at radius r (kpc): a logarithmic spiral. */
  static armAngle(phase: number, radius: number) {
    return phase + Math.log(radius / ARM_START_RADIUS) / ARM_TANGENT;
  }

  toArrays(): ParticleArrays {
    return {
      positions: new Float32Array(this.positions),
      colors: new Float32Array(this.colors),
      sizes: new Float32Array(this.sizes),
    };
  }
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Radius along an arm: denser near the bar, thinning out to the edge. */
const sampleArmRadius = (writer: ParticleWriter, scale: number) => {
  for (;;) {
    const radius = ARM_START_RADIUS - Math.log(1 - writer.random()) * scale;
    if (radius < DISC_RADIUS) return radius;
  }
};

const addBulge = (writer: ParticleWriter, count: number) => {
  for (let i = 0; i < count; i++) {
    const x = writer.gaussian() * 0.75;
    const y = writer.gaussian() * 0.75;
    const z = writer.gaussian() * 0.45;
    const fade = Math.exp(-Math.hypot(x, y, z) / 1.2);
    writer.push(
      x,
      y,
      z,
      OLD_STARS,
      0.3 + 0.5 * fade,
      0.25 + writer.random() * 0.2
    );
  }
};

const addBar = (writer: ParticleWriter, count: number) => {
  // Near end towards the Sun (−x) at positive longitude (+y).
  const axisX = -Math.cos(BAR_ANGLE);
  const axisY = Math.sin(BAR_ANGLE);
  for (let i = 0; i < count; i++) {
    const along = clamp(
      writer.gaussian() * 1.8,
      -BAR_HALF_LENGTH,
      BAR_HALF_LENGTH
    );
    const across = writer.gaussian() * 0.45;
    writer.push(
      axisX * along - axisY * across,
      axisY * along + axisX * across,
      writer.gaussian() * 0.3,
      OLD_STARS,
      0.45,
      0.3 + writer.random() * 0.2
    );
  }
};

const addArms = (writer: ParticleWriter, count: number) => {
  for (let i = 0; i < count; i++) {
    const arm = ARMS[i % ARMS.length];
    const radius = sampleArmRadius(writer, 4.5);
    const angle = ParticleWriter.armAngle(arm.phase, radius);
    const spread = 0.22 + 0.035 * radius;
    const falloff = Math.exp(-(radius - ARM_START_RADIUS) / 7);
    writer.push(
      radius * Math.cos(angle) + writer.gaussian() * spread,
      radius * Math.sin(angle) + writer.gaussian() * spread,
      writer.gaussian() * 0.1,
      mix(YOUNG_STARS, DISC_STARS, writer.random() * 0.5),
      arm.brightness * falloff,
      0.2 + writer.random() * 0.25
    );
  }
};

const addNebulae = (writer: ParticleWriter, count: number) => {
  for (let i = 0; i < count; i++) {
    const arm = ARMS[i % ARMS.length];
    const radius = sampleArmRadius(writer, 4);
    const angle = ParticleWriter.armAngle(arm.phase, radius);
    writer.push(
      radius * Math.cos(angle) + writer.gaussian() * 0.15,
      radius * Math.sin(angle) + writer.gaussian() * 0.15,
      writer.gaussian() * 0.05,
      NEBULAE,
      2.5 * arm.brightness,
      0.1 + writer.random() * 0.1
    );
  }
};

/** Older stars between the arms: an exponential disc. */
const addDisc = (writer: ParticleWriter, count: number) => {
  for (let i = 0; i < count; i++) {
    // Surface density ∝ e^(−r/h): the radius follows a gamma(2) law.
    const radius =
      -3.2 * Math.log((1 - writer.random()) * (1 - writer.random()));
    if (radius > DISC_RADIUS) continue;
    const angle = writer.random() * Math.PI * 2;
    writer.push(
      radius * Math.cos(angle),
      radius * Math.sin(angle),
      writer.gaussian() * 0.15,
      DISC_STARS,
      // Fainter outwards, so the disc fades into space with no edge.
      0.5 * Math.exp(-radius / 4.5),
      0.35 + writer.random() * 0.2
    );
  }
};

/** The Orion spur: a short branch between the two arms, through the Sun. */
const addOrionSpur = (writer: ParticleWriter, count: number) => {
  for (let i = 0; i < count; i++) {
    const offset = (writer.random() - 0.5) * 1.2; // rad, around the Sun
    const radius = SUN_GALACTIC_RADIUS_KPC * Math.exp(offset * 0.35);
    const angle = Math.PI + offset;
    writer.push(
      radius * Math.cos(angle) + writer.gaussian() * 0.18,
      radius * Math.sin(angle) + writer.gaussian() * 0.18,
      writer.gaussian() * 0.08,
      YOUNG_STARS,
      0.45,
      0.15 + writer.random() * 0.15
    );
  }
};

/** Diffuse glow of the core, under everything else. */
const addCoreGlow = (writer: ParticleWriter) => {
  for (let i = 0; i < 24; i++) {
    writer.push(
      writer.gaussian() * 0.4,
      writer.gaussian() * 0.4,
      writer.gaussian() * 0.2,
      OLD_STARS,
      0.12,
      2.5 + writer.random() * 1.5
    );
  }
};

/**
 * Dark dust clouds on the inner edge of the arms (drawn over the light), in
 * clumps rather than a continuous lane, as they look in other galaxies.
 */
const addDust = (writer: ParticleWriter, clumps: number) => {
  const PER_CLUMP = 16;
  for (let i = 0; i < clumps; i++) {
    const arm = ARMS[i % ARMS.length];
    const armRadius = sampleArmRadius(writer, 4) + 0.5;
    if (armRadius > DISC_RADIUS - 2) continue;
    const angle = ParticleWriter.armAngle(arm.phase, armRadius);
    // On the inner (concave) side of the arm.
    const radius = armRadius - 0.3 - writer.random() * 0.3;
    const centreX = radius * Math.cos(angle) + writer.gaussian() * 0.15;
    const centreY = radius * Math.sin(angle) + writer.gaussian() * 0.15;
    const opacity = (0.4 + writer.random() * 0.6) * arm.brightness;
    for (let j = 0; j < PER_CLUMP; j++) {
      writer.push(
        centreX + writer.gaussian() * 0.18,
        centreY + writer.gaussian() * 0.18,
        writer.gaussian() * 0.05,
        [1, 1, 1],
        opacity,
        0.15 + writer.random() * 0.2
      );
    }
  }
};

/** Per particle: position (kpc), colour × brightness, size (kpc). */
export interface ParticleArrays {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
}

export interface GalaxyParticles {
  /** Light: added on top of what is behind. */
  light: ParticleArrays;
  /** Dust: darkens what is behind (colour = opacity). */
  dust: ParticleArrays;
}

/** ~185k light particles and ~29k of dust: ~80 ms, so not on the main thread. */
export const generateGalaxyParticles = (): GalaxyParticles => {
  const light = new ParticleWriter();
  addCoreGlow(light);
  addDisc(light, 45_000);
  addBulge(light, 25_000);
  addBar(light, 18_000);
  addArms(light, 90_000);
  addOrionSpur(light, 3_000);
  addNebulae(light, 3_000);

  const dust = new ParticleWriter();
  addDust(dust, 1_800);

  return { light: light.toArrays(), dust: dust.toArrays() };
};
