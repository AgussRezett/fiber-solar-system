import type { CelestialBodyType } from '../../types/celestialBody.type';

export const BODY_TYPE_LABELS: Record<CelestialBodyType, string> = {
  star: 'Estrella',
  planet: 'Planeta',
  dwarfPlanet: 'Planeta enano',
  satellite: 'Satélite',
};
