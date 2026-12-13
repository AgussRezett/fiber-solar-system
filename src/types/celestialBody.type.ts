export type CelestialBodyType = 'star' | 'planet' | 'dwarfPlanet' | 'satellite';

/**
 * Plane the orbital elements are referred to:
 * - ecliptic: planets, dwarf planets and the Moon.
 * - parentEquator: most moons, which orbit close to their planet's equator
 *   (and its rings): Saturn's and Uranus's are steeply tilted to the
 *   ecliptic. The parent's axial tilt is applied on top.
 */
export type OrbitFrame = 'ecliptic' | 'parentEquator';

/**
 * Keplerian elements. Distances in real km.
 *
 * Moons use node, periapsis and mean anomaly 0 at J2000: their sizes,
 * shapes, tilts and periods are real, but where along the orbit each one is
 * on a given date is not (no satellite ephemeris yet).
 */
export interface CelestialOrbit {
  /** Defaults to 'ecliptic'. */
  frame?: OrbitFrame;
  semiMajorAxisKm: number;
  eccentricity: number;
  inclinationDeg: number;
  longitudeOfAscendingNodeDeg: number;
  argumentOfPeriapsisDeg: number;
  meanAnomalyAtEpochDeg: number;
  periodDays: number;
  epochJulianDay: number;
}

export interface CelestialRotation {
  /** Sidereal period. Negative values mark retrograde rotation (fact-sheet convention). */
  periodHours: number;
  /** Obliquity. Values above 90° already describe a retrograde spin. */
  axialTiltDeg: number;
}

export interface CelestialPhysical {
  massKg: number;
  /** Mean surface temperature (the photosphere's, for the Sun). */
  meanTemperatureC?: number;
}

/** Physical data of a body, as stored in `data/solarSystem.json` (real units). */
export interface CelestialBodyData {
  id: string;
  type: CelestialBodyType;
  name: string;
  color: string;
  parentId?: string;
  radiusKm: number;
  orbit?: CelestialOrbit;
  rotation: CelestialRotation;
  physical?: CelestialPhysical;
  /** One or two sentences for the info panel. */
  description?: string;
}
