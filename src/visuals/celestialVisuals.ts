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
  /**
   * RGBA strip from the inner edge to the outer one (`npm run rings`):
   * colour in RGB, opacity in A.
   */
  texture: string;
  /** Radii of the strip's ends, km (RING_RANGES in the script). */
  innerRadiusKm: number;
  outerRadiusKm: number;
  /** Brightness of the sunlit face (the texture's colour × this). */
  brightness?: number;
};

/** Per km, for red, green and blue light. */
type Coefficients = readonly [number, number, number];

export type AtmosphereVisual = {
  /** Height of the top of the shell above the surface, km. */
  heightKm: number;
  /** Gas: scatters blue more than red (Earth's sky). */
  rayleigh?: { scattering: Coefficients; scaleHeightKm: number };
  /** Haze, dust, droplets: mostly forwards, with their own colour. */
  mie?: {
    scattering: Coefficients;
    absorption?: Coefficients;
    scaleHeightKm: number;
    /** -1..1: how much of the light goes on forwards. */
    anisotropy?: number;
  };
  /** Brightness of the sunlight scattered. */
  sunIntensity?: number;
};

export type CelestialFeaturesVisual = {
  rings?: RingsVisual;
  atmosphere?: AtmosphereVisual;
  clouds?: CloudsVisual;
};

/** Lights of the night side (city lights), on 'phong' surfaces. */
export type NightLightsVisual = {
  /** Grayscale: how bright each place is at night. */
  map: string;
  /** Colour of the lights. */
  color: string;
  intensity: number;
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
  nightLights?: NightLightsVisual;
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
        scale: 1.012,
      },
      // Sulphuric acid haze over the clouds: pale yellow and opaque.
      atmosphere: {
        heightKm: 250,
        mie: {
          scattering: [0.3, 0.23, 0.11],
          absorption: [0, 0.015, 0.06],
          scaleHeightKm: 16,
          anisotropy: 0.3,
        },
        // Light scattered many times in the clouds, which a single pass
        // misses.
        sunIntensity: 24,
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
    // NASA's "Earth's City Lights", without its dark background (see the
    // README, "Texturas"). Warm: sodium street lamps still dominate.
    nightLights: {
      map: 'earth/night_lights.jpg',
      color: '#ffc27a',
      intensity: 2.2,
    },
    features: {
      clouds: {
        map: 'earth/clouds.jpg',
        opacity: 0.6,
        speed: 0.01,
        scale: 1.01,
      },
      // Nitrogen and oxygen: blue by day, red at the terminator.
      atmosphere: {
        heightKm: 100,
        rayleigh: {
          scattering: [0.005802, 0.013558, 0.0331],
          scaleHeightKm: 8,
        },
        mie: {
          scattering: [0.003996, 0.003996, 0.003996],
          absorption: [0.000444, 0.000444, 0.000444],
          scaleHeightKm: 1.2,
          anisotropy: 0.8,
        },
        sunIntensity: 14,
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
      // Thin CO2 laden with dust: butterscotch by day, blue at sunset.
      atmosphere: {
        heightKm: 80,
        rayleigh: {
          scattering: [0.00006, 0.00014, 0.00033],
          scaleHeightKm: 11,
        },
        mie: {
          scattering: [0.005, 0.0038, 0.0024],
          absorption: [0.0006, 0.0012, 0.0024],
          scaleHeightKm: 11,
          anisotropy: 0.5,
        },
      },
    },
  },
  PL_JUPITER: {
    material: 'phong',
    map: 'jupiter/map.jpg',
    shininess: 30,
    features: {
      atmosphere: {
        heightKm: 1500,
        rayleigh: {
          scattering: [0.00004, 0.00009, 0.0002],
          scaleHeightKm: 150,
        },
        mie: {
          scattering: [0.00006, 0.00005, 0.00004],
          scaleHeightKm: 150,
        },
      },
    },
  },
  PL_SATURN: {
    material: 'phong',
    map: 'saturn/map.jpg',
    shininess: 30,
    features: {
      atmosphere: {
        heightKm: 1500,
        rayleigh: {
          scattering: [0.00004, 0.00009, 0.0002],
          scaleHeightKm: 150,
        },
        mie: {
          scattering: [0.00006, 0.00005, 0.00004],
          scaleHeightKm: 150,
        },
      },
      // D ring to past the F ring.
      rings: {
        texture: 'saturn/rings.png',
        innerRadiusKm: 69_474,
        outerRadiusKm: 141_018,
        brightness: 1.5,
      },
    },
  },
  PL_URANUS: {
    material: 'phong',
    map: 'uranus/map.jpg',
    shininess: 30,
    features: {
      atmosphere: {
        heightKm: 800,
        rayleigh: { scattering: [0.0001, 0.00028, 0.0004], scaleHeightKm: 100 },
      },
      // Rings 6 to ε, and the faint ν ring further out.
      rings: {
        texture: 'uranus/rings.png',
        innerRadiusKm: 41_000,
        outerRadiusKm: 71_000,
        brightness: 3,
      },
    },
  },
  PL_NEPTUNE: {
    material: 'phong',
    map: 'neptune/map.jpg',
    shininess: 30,
    features: {
      atmosphere: {
        heightKm: 800,
        rayleigh: { scattering: [0.00007, 0.0002, 0.0005], scaleHeightKm: 100 },
      },
    },
  },
  /*
   * Moons and dwarf planets without a real map yet: procedural stand-ins
   * (`npm run moons`, scripts/generate-moon-textures.mjs).
   */
  // Real maps (Viking), see the README, "Texturas".
  MO_PHOBOS: { material: 'phong', map: 'phobos/map.tif', shininess: 5 },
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
        heightKm: 400,
        rayleigh: { scattering: [0.0002, 0.0005, 0.0012], scaleHeightKm: 60 },
        mie: {
          scattering: [0.06, 0.034, 0.01],
          absorption: [0.008, 0.024, 0.06],
          scaleHeightKm: 60,
          anisotropy: 0.6,
        },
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
