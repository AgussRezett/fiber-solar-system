export type CelestialBodyType = 'star' | 'planet' | 'satellite';

/** Keplerian elements, referred to the ecliptic plane. Distances in real km. */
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
  /** Obliquity. Values above 90° already describe a retrograde spin. */
  axialTiltDeg: number;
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
}
