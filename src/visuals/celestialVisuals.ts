import type {
  CelestialBodyData,
  CelestialBodyType,
} from '../types/celestialBody.type';

export type CloudsVisual = {
  map: string;
  opacity: number;
  speed: number;
  scale?: number;
};

export type RingsVisual = {
  innerRadiusMultiplier: number;
  outerRadiusMultiplier: number;
  colorMap: string;
  alphaMap: string;
  opacity?: number;
};

export type AtmosphereVisual = {
  color: string;
  opacity: number;
  scale: number;
  intensity?: number;
};

export type CelestialFeaturesVisual = {
  rings?: RingsVisual;
  atmosphere?: AtmosphereVisual;
  clouds?: CloudsVisual;
};

export type CelestialVisual = {
  /** 'sun': animated surface (SunMaterial.tsx), with `map` as its base. */
  material: 'basic' | 'phong' | 'sun';
  emissive?: string;
  map?: string;
  normalMap?: string;
  specularMap?: string;
  displacementMap?: string;
  displacementScale?: number;
  shininess?: number;
  toneMapped?: boolean;
  features?: CelestialFeaturesVisual;
};

/**
 * Visual configuration per body id. Physical data lives in `data/`.
 * Textures are ids: paths inside `assets-src/textures` (see loading/textureLod).
 */
export const CELESTIAL_VISUALS: Record<string, CelestialVisual> = {
  SOL_001: {
    material: 'sun',
    map: 'sun/map.jpg',
  },
  PL_MERCURY: {
    material: 'phong',
    map: 'mercury/map.jpg',
    shininess: 30,
  },
  PL_VENUS: {
    material: 'phong',
    map: 'venus/map.jpg',
    displacementMap: 'venus/displacement.jpg',
    displacementScale: 0.15,
    shininess: 30,
    features: {
      clouds: {
        map: 'venus/atmosphere.jpg',
        opacity: 0.1,
        speed: 0.01,
        scale: 1.09,
      },
      atmosphere: {
        color: '#ffd2a1',
        opacity: 0.5,
        scale: 1.1,
        intensity: 0.05,
      },
    },
  },
  PL_EARTH: {
    material: 'phong',
    map: 'earth/map.jpg',
    normalMap: 'earth/normal.png',
    specularMap: 'earth/specular.jpg',
    displacementMap: 'earth/displacement.jpg',
    displacementScale: 0.15,
    shininess: 30,
    features: {
      clouds: {
        map: 'earth/clouds.jpg',
        opacity: 0.6,
        speed: 0.01,
        scale: 1.01,
      },
      atmosphere: {
        color: '#6fb7ff',
        opacity: 0.5,
        scale: 1.04,
        intensity: 0.6,
      },
    },
  },
  MO_MOON: {
    material: 'phong',
    map: 'moon/map.jpg',
    displacementMap: 'moon/displacement.jpg',
    displacementScale: 0.003,
    shininess: 10,
  },
  PL_MARS: {
    material: 'phong',
    map: 'mars/map.jpg',
    normalMap: 'mars/normal.jpg',
    displacementMap: 'mars/displacement.jpg',
    displacementScale: 0.15,
    shininess: 30,
    features: {
      atmosphere: {
        color: '#c98a6a',
        opacity: 0.12,
        scale: 1.02,
      },
    },
  },
  PL_JUPITER: {
    material: 'phong',
    map: 'jupiter/map.jpg',
    shininess: 30,
    features: {
      atmosphere: {
        color: '#f2e7d5',
        opacity: 0.25,
        scale: 1.02,
        intensity: 0.02,
      },
    },
  },
  PL_SATURN: {
    material: 'phong',
    map: 'saturn/map.jpg',
    shininess: 30,
    features: {
      atmosphere: {
        color: '#efe4c8',
        opacity: 0.22,
        scale: 1.02,
        intensity: 0.02,
      },
      rings: {
        innerRadiusMultiplier: 1.3,
        outerRadiusMultiplier: 2.3,
        colorMap: 'saturn/rings_color.jpg',
        alphaMap: 'saturn/rings_alpha.png',
        opacity: 0.85,
      },
    },
  },
  PL_URANUS: {
    material: 'phong',
    map: 'uranus/map.jpg',
    shininess: 30,
    features: {
      atmosphere: {
        color: '#9fd9d9',
        opacity: 0.35,
        scale: 1.04,
        intensity: 0.02,
      },
      rings: {
        innerRadiusMultiplier: 1.2,
        outerRadiusMultiplier: 1.8,
        colorMap: 'uranus/rings_color.jpg',
        alphaMap: 'uranus/rings_alpha.gif',
        opacity: 0.6,
      },
    },
  },
  PL_NEPTUNE: {
    material: 'phong',
    map: 'neptune/map.jpg',
    shininess: 30,
    features: {
      atmosphere: {
        color: '#4f7dff',
        opacity: 0.4,
        scale: 1.04,
        intensity: 0.1,
      },
    },
  },
  /*
   * Moons and dwarf planets without a real map yet: procedural stand-ins
   * (`npm run moons`, scripts/generate-moon-textures.mjs).
   */
  MO_PHOBOS: { material: 'phong', map: 'phobos/map.jpg', shininess: 5 },
  MO_DEIMOS: { material: 'phong', map: 'deimos/map.jpg', shininess: 5 },
  MO_IO: { material: 'phong', map: 'io/map.jpg', shininess: 5 },
  MO_EUROPA: { material: 'phong', map: 'europa/map.jpg', shininess: 5 },
  MO_GANYMEDE: { material: 'phong', map: 'ganymede/map.jpg', shininess: 5 },
  MO_CALLISTO: { material: 'phong', map: 'callisto/map.jpg', shininess: 5 },
  MO_MIMAS: { material: 'phong', map: 'mimas/map.jpg', shininess: 5 },
  MO_ENCELADUS: { material: 'phong', map: 'enceladus/map.jpg', shininess: 5 },
  MO_TETHYS: { material: 'phong', map: 'tethys/map.jpg', shininess: 5 },
  MO_DIONE: { material: 'phong', map: 'dione/map.jpg', shininess: 5 },
  MO_RHEA: { material: 'phong', map: 'rhea/map.jpg', shininess: 5 },
  MO_TITAN: {
    material: 'phong',
    map: 'titan/map.jpg',
    shininess: 5,
    features: {
      // A thick orange haze hides most of the surface.
      atmosphere: {
        color: '#d9a35a',
        opacity: 0.7,
        scale: 1.08,
        intensity: 0.8,
      },
    },
  },
  MO_IAPETUS: { material: 'phong', map: 'iapetus/map.jpg', shininess: 5 },
  MO_MIRANDA: { material: 'phong', map: 'miranda/map.jpg', shininess: 5 },
  MO_ARIEL: { material: 'phong', map: 'ariel/map.jpg', shininess: 5 },
  MO_UMBRIEL: { material: 'phong', map: 'umbriel/map.jpg', shininess: 5 },
  MO_TITANIA: { material: 'phong', map: 'titania/map.jpg', shininess: 5 },
  MO_OBERON: { material: 'phong', map: 'oberon/map.jpg', shininess: 5 },
  MO_TRITON: { material: 'phong', map: 'triton/map.jpg', shininess: 5 },
  DW_CERES: { material: 'phong', map: 'ceres/map.jpg', shininess: 5 },
  DW_PLUTO: { material: 'phong', map: 'pluto/map.jpg', shininess: 5 },
  MO_CHARON: { material: 'phong', map: 'charon/map.jpg', shininess: 5 },
};

const DEFAULT_VISUALS_BY_TYPE: Record<CelestialBodyType, CelestialVisual> = {
  star: { material: 'basic', toneMapped: false },
  planet: { material: 'phong' },
  dwarfPlanet: { material: 'phong' },
  satellite: { material: 'phong' },
};

export const getCelestialVisuals = (body: CelestialBodyData): CelestialVisual =>
  CELESTIAL_VISUALS[body.id] ?? DEFAULT_VISUALS_BY_TYPE[body.type];
