export type CelestialBodyType = 'star' | 'planet' | 'dwarfPlanet' | 'satellite';

/**
 * Keplerian elements, referred to the ecliptic and equinox of J2000.
 * Distances in real km.
 *
 * They place the planets and dwarf planets. The moons are placed by their
 * ephemerides (simulation/ephemeris); for them these are the reference
 * values shown in the panel and used for sizes and fades.
 */
export interface CelestialOrbit {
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
  /**
   * Obliquity, for the panel (the bodies are oriented with the IAU poles,
   * simulation/ephemeris/bodyOrientation.ts).
   */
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
