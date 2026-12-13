/**
 * Fits mean orbital elements, with their precession, to JPL Horizons
 * ephemerides of the moons that astronomy-engine does not cover (it covers
 * the Moon and Jupiter's Galilean moons): a few numbers per moon that place
 * it where it really is, close to the real position for decades around the
 * data's 2010–2030 span.
 *
 * The model, per moon (like JPL's "Planetary Satellite Mean Elements"):
 * an ellipse whose plane precesses around a fixed pole (its Laplace plane),
 * with the node, the periapsis and the mean longitude moving at constant
 * rates (plus, for Mimas and Tethys, the 71-year libration of their
 * resonance).
 *
 * Source: astraeus-data-<planet> (MIT), Chebyshev fits of JPL Horizons
 * vectors; see scripts/ephemeris/astraeusReader.mjs.
 *
 * Output: src/data/moonEphemerides.json. Usage: npm run ephemerides.
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadMoonSeries } from './ephemeris/astraeusReader.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = resolve(ROOT, 'src/data/moonEphemerides.json');

const DEG = Math.PI / 180;
const DAY_S = 86400;
const TAU = Math.PI * 2;
/** Epoch of the fitted elements: 2020-01-01 12:00 TDB. */
const EPOCH_TDB_S = (2458850 - 2451545) * DAY_S;
/** Normals spread less than this (rad) over 20 years: no precession seen. */
const MIN_PRECESSION_SPREAD = 0.02 * DEG;

/**
 * GM of the planet plus the moon (km³/s²), for the osculating elements
 * (only their shape is used; the mean motion is fitted).
 */
const MOONS = [
  { id: 'MO_PHOBOS', pkg: 'mars', name: 'phobos', gm: 42828.37 },
  { id: 'MO_DEIMOS', pkg: 'mars', name: 'deimos', gm: 42828.37 },
  // Mimas librates in resonance with Tethys: ±44° every 70.6 years.
  {
    id: 'MO_MIMAS',
    pkg: 'saturn',
    name: 'mimas',
    gm: 37931206.2,
    librationDays: 70.56 * 365.25,
  },
  { id: 'MO_ENCELADUS', pkg: 'saturn', name: 'enceladus', gm: 37931206.2 },
  // ...and Tethys too, with the same period and a smaller amplitude (~2°).
  {
    id: 'MO_TETHYS',
    pkg: 'saturn',
    name: 'tethys',
    gm: 37931206.2,
    librationDays: 70.56 * 365.25,
  },
  { id: 'MO_DIONE', pkg: 'saturn', name: 'dione', gm: 37931206.2 },
  { id: 'MO_RHEA', pkg: 'saturn', name: 'rhea', gm: 37931206.2 },
  { id: 'MO_TITAN', pkg: 'saturn', name: 'titan', gm: 37931206.2 + 8978.14 },
  { id: 'MO_IAPETUS', pkg: 'saturn', name: 'iapetus', gm: 37931206.2 },
  { id: 'MO_MIRANDA', pkg: 'uranus', name: 'miranda', gm: 5793951.3 },
  { id: 'MO_ARIEL', pkg: 'uranus', name: 'ariel', gm: 5793951.3 },
  { id: 'MO_UMBRIEL', pkg: 'uranus', name: 'umbriel', gm: 5793951.3 },
  { id: 'MO_TITANIA', pkg: 'uranus', name: 'titania', gm: 5793951.3 },
  { id: 'MO_OBERON', pkg: 'uranus', name: 'oberon', gm: 5793951.3 },
  { id: 'MO_TRITON', pkg: 'neptune', name: 'triton', gm: 6835099.5 + 1428.5 },
  { id: 'MO_CHARON', pkg: 'pluto', name: 'charon', gm: 975.5 },
];

// --- Small vector helpers ---------------------------------------------------
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (a) => Math.hypot(a[0], a[1], a[2]);
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const unit = (a) => scale(a, 1 / norm(a));
const wrap = (angle) => ((angle % TAU) + TAU) % TAU;

/** Smallest eigenvector of a symmetric 3×3 matrix (Jacobi iterations). */
const smallestEigenvector = (m) => {
  const a = m.map((row) => [...row]);
  const v = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  for (let sweep = 0; sweep < 50; sweep++) {
    for (const [p, q] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ]) {
      if (Math.abs(a[p][q]) < 1e-30) continue;
      const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t =
        Math.sign(theta || 1) /
        (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(t * t + 1);
      const s = t * c;
      for (let k = 0; k < 3; k++) {
        const akp = a[k][p];
        const akq = a[k][q];
        a[k][p] = c * akp - s * akq;
        a[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < 3; k++) {
        const apk = a[p][k];
        const aqk = a[q][k];
        a[p][k] = c * apk - s * aqk;
        a[q][k] = s * apk + c * aqk;
      }
      for (let k = 0; k < 3; k++) {
        const vkp = v[k][p];
        const vkq = v[k][q];
        v[k][p] = c * vkp - s * vkq;
        v[k][q] = s * vkp + c * vkq;
      }
    }
  }
  const smallest = [0, 1, 2].reduce((best, k) =>
    a[k][k] < a[best][best] ? k : best
  );
  return [v[0][smallest], v[1][smallest], v[2][smallest]];
};

/** Least squares: y ≈ Σ coefficient_j · basis_j(t). */
const leastSquares = (rows, values) => {
  const size = rows[0].length;
  const normal = Array.from({ length: size }, () => new Array(size).fill(0));
  const rhs = new Array(size).fill(0);
  rows.forEach((row, k) => {
    for (let i = 0; i < size; i++) {
      rhs[i] += row[i] * values[k];
      for (let j = 0; j < size; j++) normal[i][j] += row[i] * row[j];
    }
  });
  // Gaussian elimination with partial pivoting.
  for (let col = 0; col < size; col++) {
    let pivot = col;
    for (let r = col + 1; r < size; r++) {
      if (Math.abs(normal[r][col]) > Math.abs(normal[pivot][col])) pivot = r;
    }
    [normal[col], normal[pivot]] = [normal[pivot], normal[col]];
    [rhs[col], rhs[pivot]] = [rhs[pivot], rhs[col]];
    for (let r = col + 1; r < size; r++) {
      const factor = normal[r][col] / normal[col][col];
      for (let c = col; c < size; c++) normal[r][c] -= factor * normal[col][c];
      rhs[r] -= factor * rhs[col];
    }
  }
  const solution = new Array(size).fill(0);
  for (let r = size - 1; r >= 0; r--) {
    let sum = rhs[r];
    for (let c = r + 1; c < size; c++) sum -= normal[r][c] * solution[c];
    solution[r] = sum / normal[r][r];
  }
  return solution;
};

/** Unwraps a sequence of angles so it has no 2π jumps. */
const unwrap = (angles) => {
  const out = [angles[0]];
  for (let k = 1; k < angles.length; k++) {
    let delta = angles[k] - angles[k - 1];
    delta -= TAU * Math.round(delta / TAU);
    out.push(out[k - 1] + delta);
  }
  return out;
};

/** Frame of a reference plane: Z its pole, X its ascending node on the ICRF equator. */
const planeFrame = (pole) => {
  const x = unit(cross([0, 0, 1], pole));
  return { x, y: cross(pole, x), z: pole };
};
const toFrame = (frame, v) => [
  dot(v, frame.x),
  dot(v, frame.y),
  dot(v, frame.z),
];

/** Osculating elements in a frame (dog-leg longitudes). */
const osculating = (r, v, gm) => {
  const h = cross(r, v);
  const radius = norm(r);
  const eVector = scale(
    cross(v, h).map((value, k) => value / gm - r[k] / radius),
    1
  );
  const e = norm(eVector);
  const inclination = Math.acos(Math.min(1, h[2] / norm(h)));
  const node = Math.atan2(h[0], -h[1]);
  // Longitudes measured from X along the reference plane, then the orbit.
  const nodeVector = [Math.cos(node), Math.sin(node), 0];
  const across = cross(unit(h), nodeVector);
  const along = (vector) =>
    node + Math.atan2(dot(vector, across), dot(vector, nodeVector));
  const trueLongitude = along(r);
  const periapsisLongitude = along(eVector);
  const trueAnomaly = trueLongitude - periapsisLongitude;
  const eccentricAnomaly =
    2 *
    Math.atan2(
      Math.sqrt(1 - e) * Math.sin(trueAnomaly / 2),
      Math.sqrt(1 + e) * Math.cos(trueAnomaly / 2)
    );
  const meanAnomaly = eccentricAnomaly - e * Math.sin(eccentricAnomaly);
  return {
    e,
    eVector,
    inclination,
    node,
    periapsisLongitude,
    meanLongitude: periapsisLongitude + meanAnomaly,
    radius,
  };
};

/** Position (EQJ, km) from the fitted elements at TDB seconds. */
const evaluate = (fit, tdbS) => {
  const days = (tdbS - EPOCH_TDB_S) / DAY_S;
  const node = (fit.nodeDeg + fit.nodeRateDegPerDay * days) * DEG;
  const peri = (fit.periDeg + fit.periRateDegPerDay * days) * DEG;
  let lambda = (fit.lambdaDeg + fit.meanMotionDegPerDay * days) * DEG;
  if (fit.libration) {
    const phase = (TAU * days) / fit.libration.periodDays;
    lambda +=
      (fit.libration.sinDeg * Math.sin(phase) +
        fit.libration.cosDeg * Math.cos(phase)) *
      DEG;
  }
  const e = fit.e;
  const meanAnomaly = lambda - peri;
  let E = meanAnomaly;
  for (let k = 0; k < 8; k++) {
    E -= (E - e * Math.sin(E) - meanAnomaly) / (1 - e * Math.cos(E));
  }
  const nu =
    2 *
    Math.atan2(
      Math.sqrt(1 + e) * Math.sin(E / 2),
      Math.sqrt(1 - e) * Math.cos(E / 2)
    );
  const r = fit.aKm * (1 - e * Math.cos(E));
  const u = peri - node + nu; // argument of latitude
  const i = fit.iDeg * DEG;
  const inPlane = [
    r *
      (Math.cos(node) * Math.cos(u) -
        Math.sin(node) * Math.sin(u) * Math.cos(i)),
    r *
      (Math.sin(node) * Math.cos(u) +
        Math.cos(node) * Math.sin(u) * Math.cos(i)),
    r * Math.sin(u) * Math.sin(i),
  ];
  const ra = fit.poleRaDeg * DEG;
  const dec = fit.poleDecDeg * DEG;
  const frame = planeFrame([
    Math.cos(dec) * Math.cos(ra),
    Math.cos(dec) * Math.sin(ra),
    Math.sin(dec),
  ]);
  return [0, 1, 2].map(
    (k) =>
      frame.x[k] * inPlane[0] +
      frame.y[k] * inPlane[1] +
      frame.z[k] * inPlane[2]
  );
};

const fitMoon = (series, moon, fromTdbS, toTdbS) => {
  // Period from a first look at the orbit, then ~24 samples per orbit.
  const probe = series.stateAt(fromTdbS);
  const probeElements = osculating(probe.position, probe.velocity, moon.gm);
  const a0 = probeElements.radius;
  const periodS = TAU * Math.sqrt(a0 ** 3 / moon.gm);
  const step = Math.max(periodS / 24, (toTdbS - fromTdbS) / 150_000);
  const samples = [];
  for (let t = fromTdbS; t <= toTdbS; t += step) {
    samples.push({ t, ...series.stateAt(t) });
  }

  // Reference plane: the axis the orbit normal precesses around, or the
  // mean orbit plane when it barely moved in the span.
  const normals = samples.map((s) => unit(cross(s.position, s.velocity)));
  const meanNormal = unit(
    normals.reduce((sum, n) => sum.map((value, k) => value + n[k]), [0, 0, 0])
  );
  const spread = normals.reduce(
    (most, n) => Math.max(most, Math.acos(Math.min(1, dot(n, meanNormal)))),
    0
  );
  let pole = meanNormal;
  if (spread > MIN_PRECESSION_SPREAD) {
    const centroid = scale(
      normals.reduce(
        (sum, n) => sum.map((value, k) => value + n[k]),
        [0, 0, 0]
      ),
      1 / normals.length
    );
    const covariance = [0, 1, 2].map((i) =>
      [0, 1, 2].map((j) =>
        normals.reduce(
          (sum, n) => sum + (n[i] - centroid[i]) * (n[j] - centroid[j]),
          0
        )
      )
    );
    pole = smallestEigenvector(covariance);
    if (dot(pole, meanNormal) < 0) pole = scale(pole, -1);
  }
  const frame = planeFrame(pole);
  const precessing = spread > MIN_PRECESSION_SPREAD;

  const elements = samples.map((s) =>
    osculating(toFrame(frame, s.position), toFrame(frame, s.velocity), moon.gm)
  );
  const days = samples.map((s) => (s.t - EPOCH_TDB_S) / DAY_S);

  // Mean longitude: linear (plus the libration, if any).
  const lambdas = unwrap(elements.map((el) => el.meanLongitude));
  const lambdaRows = days.map((d) => {
    const row = [1, d];
    if (moon.librationDays) {
      const phase = (TAU * d) / moon.librationDays;
      row.push(Math.sin(phase), Math.cos(phase));
    }
    return row;
  });
  const lambdaFit = leastSquares(lambdaRows, lambdas);

  // Periapsis and node: linear in time.
  const linear = (values) =>
    leastSquares(
      days.map((d) => [1, d]),
      unwrap(values)
    );
  const periFit = linear(elements.map((el) => el.periapsisLongitude));
  const nodeFit = precessing ? linear(elements.map((el) => el.node)) : [0, 0];
  const e = elements.reduce((sum, el) => sum + el.e, 0) / elements.length;
  const meanRadius =
    elements.reduce((sum, el) => sum + el.radius, 0) / elements.length;
  const inclination = precessing
    ? elements.reduce((sum, el) => sum + el.inclination, 0) / elements.length
    : 0;

  const fit = {
    poleRaDeg: wrap(Math.atan2(pole[1], pole[0])) / DEG,
    poleDecDeg: Math.asin(pole[2]) / DEG,
    aKm: meanRadius / (1 + (e * e) / 2),
    e,
    iDeg: inclination / DEG,
    nodeDeg: wrap(nodeFit[0]) / DEG,
    nodeRateDegPerDay: nodeFit[1] / DEG,
    periDeg: wrap(periFit[0]) / DEG,
    periRateDegPerDay: periFit[1] / DEG,
    lambdaDeg: wrap(lambdaFit[0]) / DEG,
    meanMotionDegPerDay: lambdaFit[1] / DEG,
  };
  if (moon.librationDays) {
    fit.libration = {
      periodDays: moon.librationDays,
      sinDeg: lambdaFit[2] / DEG,
      cosDeg: lambdaFit[3] / DEG,
    };
  }
  return fit;
};

/** Largest error of the model against the data in a span (km and degrees). */
const measure = (series, fit, fromTdbS, toTdbS) => {
  let worstKm = 0;
  let worstDeg = 0;
  const step = (toTdbS - fromTdbS) / 20_000;
  for (let t = fromTdbS; t <= toTdbS; t += step) {
    const real = series.stateAt(t).position;
    const model = evaluate(fit, t);
    const error = norm(real.map((value, k) => value - model[k]));
    worstKm = Math.max(worstKm, error);
    worstDeg = Math.max(
      worstDeg,
      Math.asin(Math.min(1, error / norm(real))) / DEG
    );
  }
  return { worstKm, worstDeg };
};

const round = (value, digits) => Number(value.toPrecision(digits));

const output = {
  source:
    'Fitted by scripts/fit-moon-ephemerides.mjs to JPL Horizons (via astraeus-data-*, 2010–2030)',
  epochJdTdb: EPOCH_TDB_S / DAY_S + 2451545,
  frame:
    "Angles in each moon's reference plane (pole in ICRF RA/Dec), from its ascending node on the ICRF equator; longitudes are dog-leg (node + angle along the orbit). Rates per day.",
  moons: {},
};

for (const moon of MOONS) {
  const series = await loadMoonSeries(`astraeus-data-${moon.pkg}`, moon.name);
  const { startTdbS: start, endTdbS: end } = series;
  // Hold-out check: fit 75% of the span, measure the last 25%.
  const split = start + (end - start) * 0.75;
  const holdout = measure(
    series,
    fitMoon(series, moon, start, split),
    split,
    end
  );
  const fit = fitMoon(series, moon, start, end);
  const inSpan = measure(series, fit, start, end);
  console.log(
    `${moon.id.padEnd(13)} worst ${inSpan.worstKm.toFixed(0).padStart(6)} km` +
      ` (${inSpan.worstDeg.toFixed(2)}°), extrapolated 5 y: ` +
      `${holdout.worstKm.toFixed(0)} km (${holdout.worstDeg.toFixed(2)}°)`
  );
  output.moons[moon.id] = {
    ...Object.fromEntries(
      Object.entries(fit).map(([key, value]) => [
        key,
        typeof value === 'number' ? round(value, 12) : value,
      ])
    ),
    worstErrorDeg: round(inSpan.worstDeg, 3),
  };
}

writeFileSync(OUTPUT, `${JSON.stringify(output, null, 2)}\n`);
console.log(`Wrote ${OUTPUT}`);
