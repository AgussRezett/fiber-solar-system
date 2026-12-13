import { MathUtils } from 'three';
import { getBodyById } from '../../../data/celestialBodies';
import { AU_KM } from '../../../consts/scales';
import type { CelestialOrbit } from '../../../types/celestialBody.type';

/**
 * Statistical models of the Solar System's small bodies: not real
 * asteroids, but particles whose orbital elements follow the real
 * distributions, so the belts have the right shape and move as they should.
 * Angles in radians, distances in AU, times in days since J2000.
 *
 * Some groups are held in place by resonances with a planet, and that is
 * what gives them their shape: the Kirkwood gaps in the main belt, the
 * Trojans 60° ahead of and behind Jupiter, the Hildas' triangle, the
 * Plutinos crossing Neptune's orbit without ever meeting it.
 */

const J2000_JULIAN_DAY = 2451545.0;
const DAYS_PER_YEAR = 365.25;
const TAU = Math.PI * 2;

/** Particles of one population, ready for the GPU. */
export interface SmallBodyPopulation {
  count: number;
  /** Semi-major axis (AU), eccentricity, inclination. */
  shape: Float32Array;
  /** Ascending node, argument of periapsis, mean anomaly at J2000, mean motion (rad/day). */
  angles: Float32Array;
  /** Relative brightness, 0..1: a few big ones, many small. */
  brightness: Float32Array;
}

interface Elements {
  a: number;
  e: number;
  i: number;
  node: number;
  periapsis: number;
  meanAnomaly: number;
  meanMotion: number;
}

/** Small seeded PRNG (mulberry32): the belts look the same every visit. */
const createRandom = (seed: number) => {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (min: number, max: number) => min + (max - min) * next(),
    angle: () => next() * TAU,
    /** Rayleigh distribution: how eccentricities and inclinations spread. */
    rayleigh: (sigma: number) => sigma * Math.sqrt(-2 * Math.log(1 - next())),
    gaussian: (sigma: number) =>
      sigma *
      Math.sqrt(-2 * Math.log(1 - next())) *
      Math.cos(TAU * next()),
  };
};
type Random = ReturnType<typeof createRandom>;

const meanMotionForAxis = (a: number) => TAU / (DAYS_PER_YEAR * a ** 1.5);

/** A planet's mean motion (rad/day) and mean longitude at J2000. */
const getPlanetMotion = (id: string) => {
  const orbit = getBodyById(id)?.orbit as CelestialOrbit;
  const meanMotion = TAU / orbit.periodDays;
  const longitude =
    MathUtils.degToRad(
      orbit.longitudeOfAscendingNodeDeg +
        orbit.argumentOfPeriapsisDeg +
        orbit.meanAnomalyAtEpochDeg
    ) +
    meanMotion * (J2000_JULIAN_DAY - orbit.epochJulianDay);
  return {
    a: orbit.semiMajorAxisKm / AU_KM,
    meanMotion,
    longitude,
  };
};

/**
 * Elements from the longitude of perihelion and the mean longitude, which
 * is how resonances are written: node, then periapsis and mean anomaly
 * measured from it.
 */
const fromLongitudes = (
  base: Omit<Elements, 'periapsis' | 'meanAnomaly'>,
  perihelionLongitude: number,
  meanLongitude: number
): Elements => ({
  ...base,
  periapsis: perihelionLongitude - base.node,
  meanAnomaly: meanLongitude - perihelionLongitude,
});

/** Brightness: a power law, like the sizes of asteroids. */
const randomBrightness = (random: Random) => 0.25 + 0.75 * random.next() ** 4;

const pack = (
  random: Random,
  count: number,
  create: (random: Random) => Elements
): SmallBodyPopulation => {
  const shape = new Float32Array(count * 3);
  const angles = new Float32Array(count * 4);
  const brightness = new Float32Array(count);
  for (let k = 0; k < count; k++) {
    const elements = create(random);
    shape.set([elements.a, elements.e, elements.i], k * 3);
    angles.set(
      [
        MathUtils.euclideanModulo(elements.node, TAU),
        MathUtils.euclideanModulo(elements.periapsis, TAU),
        MathUtils.euclideanModulo(elements.meanAnomaly, TAU),
        elements.meanMotion,
      ],
      k * 4
    );
    brightness[k] = randomBrightness(random);
  }
  return { count, shape, angles, brightness };
};

const merge = (...parts: SmallBodyPopulation[]): SmallBodyPopulation => {
  const count = parts.reduce((total, part) => total + part.count, 0);
  const merged = {
    count,
    shape: new Float32Array(count * 3),
    angles: new Float32Array(count * 4),
    brightness: new Float32Array(count),
  };
  let offset = 0;
  for (const part of parts) {
    merged.shape.set(part.shape, offset * 3);
    merged.angles.set(part.angles, offset * 4);
    merged.brightness.set(part.brightness, offset);
    offset += part.count;
  }
  return merged;
};

/**
 * Kirkwood gaps: orbits whose period is a simple fraction of Jupiter's get
 * pushed out of them. Position (AU) and how empty each one is.
 */
const KIRKWOOD_GAPS = [
  { a: 2.502, depth: 0.95 }, // 3:1
  { a: 2.825, depth: 0.9 }, // 5:2
  { a: 2.958, depth: 0.85 }, // 7:3
  { a: 3.279, depth: 0.95 }, // 2:1
];
const GAP_HALF_WIDTH_AU = 0.014;
/** Closer than this to the Sun, Mars clears them out. */
const MIN_PERIHELION_AU = 1.75;

const sampleMainBeltAxis = (random: Random) => {
  for (;;) {
    // Most between 2.2 and 3.2 AU; a few Cybeles out to 3.6.
    const a =
      random.next() < 0.96 ? random.range(2.15, 3.3) : random.range(3.3, 3.6);
    const emptied = KIRKWOOD_GAPS.reduce(
      (most, gap) =>
        Math.max(
          most,
          gap.depth * Math.exp(-(((a - gap.a) / GAP_HALF_WIDTH_AU) ** 2))
        ),
      0
    );
    if (random.next() >= emptied) return a;
  }
};

const mainBelt = (random: Random, count: number) =>
  pack(random, count, () => {
    const a = sampleMainBeltAxis(random);
    let e = Math.min(random.rayleigh(0.09), 0.35);
    e = Math.min(e, 1 - MIN_PERIHELION_AU / a);
    return {
      a,
      e: Math.max(e, 0),
      i: MathUtils.degToRad(Math.min(random.rayleigh(7), 35)),
      node: random.angle(),
      periapsis: random.angle(),
      meanAnomaly: random.angle(),
      meanMotion: meanMotionForAxis(a),
    };
  });

/**
 * Trojans: they share Jupiter's orbit, around the points 60° ahead (L4)
 * and behind (L5), with its exact period so they stay there.
 */
const trojans = (random: Random, count: number) => {
  const jupiter = getPlanetMotion('PL_JUPITER');
  return pack(random, count, () => {
    // L4 has about 1.6 times as many as L5.
    const ahead = random.next() < 0.62;
    const longitude =
      jupiter.longitude +
      MathUtils.degToRad((ahead ? 60 : -60) + random.gaussian(14));
    return fromLongitudes(
      {
        a: jupiter.a + random.gaussian(0.06),
        e: Math.min(random.rayleigh(0.06), 0.2),
        i: MathUtils.degToRad(Math.min(random.rayleigh(11), 40)),
        node: random.angle(),
        meanMotion: jupiter.meanMotion,
      },
      random.angle(),
      longitude
    );
  });
};

/**
 * Hildas: three orbits for every two of Jupiter's, always at perihelion
 * when they pass it (resonant angle 3λJ − 2λ − ϖ ≈ 0). Seen from above,
 * a triangle with its corners at L3, L4 and L5.
 */
const hildas = (random: Random, count: number) => {
  const jupiter = getPlanetMotion('PL_JUPITER');
  return pack(random, count, () => {
    const meanLongitude = random.angle();
    const resonantAngle = MathUtils.degToRad(random.gaussian(18));
    return fromLongitudes(
      {
        a: 3.97 + random.gaussian(0.03),
        e: random.range(0.1, 0.25),
        i: MathUtils.degToRad(Math.min(random.rayleigh(7), 20)),
        node: random.angle(),
        meanMotion: jupiter.meanMotion * 1.5,
      },
      3 * jupiter.longitude - 2 * meanLongitude - resonantAngle,
      meanLongitude
    );
  });
};

/** The main belt with Jupiter's Trojans and Hildas. */
export const createAsteroidBelt = () => {
  const random = createRandom(0xa57e401d);
  return merge(
    mainBelt(random, 40_000),
    hildas(random, 2_000),
    trojans(random, 8_000)
  );
};

/**
 * Plutinos, like Pluto: two orbits for every three of Neptune's, at
 * aphelion when they pass it (3λ − 2λN − ϖ ≈ 180°), so they cross its orbit
 * without ever coming close.
 */
const plutinos = (random: Random, count: number) => {
  const neptune = getPlanetMotion('PL_NEPTUNE');
  return pack(random, count, () => {
    const meanLongitude = random.angle();
    const resonantAngle = MathUtils.degToRad(180 + random.gaussian(25));
    return fromLongitudes(
      {
        a: 39.4 + random.gaussian(0.2),
        e: random.range(0.05, 0.3),
        i: MathUtils.degToRad(Math.min(random.rayleigh(11), 35)),
        node: random.angle(),
        meanMotion: (neptune.meanMotion * 2) / 3,
      },
      3 * meanLongitude - 2 * neptune.longitude - resonantAngle,
      meanLongitude
    );
  });
};

/**
 * Classical Kuiper belt: nearly circular orbits between the 3:2 and 2:1
 * resonances with Neptune. A "cold" population almost on the ecliptic and
 * a "hot" one, more inclined.
 */
const classicalKuiperBelt = (random: Random, count: number) =>
  pack(random, count, () => {
    const a = random.range(42, 47.5);
    const cold = random.next() < 0.5;
    return {
      a,
      e: Math.min(random.rayleigh(cold ? 0.03 : 0.07), 0.2),
      i: MathUtils.degToRad(Math.min(random.rayleigh(cold ? 2 : 12), 40)),
      node: random.angle(),
      periapsis: random.angle(),
      meanAnomaly: random.angle(),
      meanMotion: meanMotionForAxis(a),
    };
  });

/**
 * Scattered disc: elongated orbits that Neptune flung outwards, with
 * perihelia just past its orbit.
 */
const scatteredDisc = (random: Random, count: number) =>
  pack(random, count, () => {
    const perihelion = random.range(32, 40);
    const a = perihelion / (1 - random.range(0.2, 0.6));
    return {
      a,
      e: 1 - perihelion / a,
      i: MathUtils.degToRad(Math.min(random.rayleigh(15), 45)),
      node: random.angle(),
      periapsis: random.angle(),
      meanAnomaly: random.angle(),
      meanMotion: meanMotionForAxis(a),
    };
  });

/** The Kuiper belt: classical objects, Plutinos and the scattered disc. */
export const createKuiperBelt = () => {
  const random = createRandom(0x6b19e2);
  return merge(
    classicalKuiperBelt(random, 20_000),
    plutinos(random, 5_000),
    scatteredDisc(random, 3_000)
  );
};

/** Days since J2000 for a Julian day: the time the particles move with. */
export const daysSinceJ2000 = (julianDay: number) =>
  julianDay - J2000_JULIAN_DAY;
