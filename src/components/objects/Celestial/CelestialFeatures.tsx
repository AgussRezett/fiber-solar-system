import type { RefObject } from 'react';
import type { Group } from 'three';
import type { CelestialFeaturesVisual } from '../../../visuals/celestialVisuals';
import type { SurfaceTextures } from './hooks/usePlanetTexture';
import Clouds from './components/Clouds';
import Atmosphere from './components/Atmosphere';
import PlanetRings from './components/PlanetRings';

interface Props {
  features: CelestialFeaturesVisual;
  radius: number;
  cloudRef: RefObject<Group | null>;
  /** Surface textures, reused to give relief to the clouds. */
  textures: SurfaceTextures;
  displacementScale: number;
}

/** Optional layers of a body. Rendered inside its axial-tilt group. */
const CelestialFeatures = ({
  features,
  radius,
  cloudRef,
  textures,
  displacementScale,
}: Props) => (
  <>
    {features.rings && <PlanetRings radius={radius} {...features.rings} />}

    {features.atmosphere && (
      <Atmosphere radius={radius} {...features.atmosphere} />
    )}

    {features.clouds && (
      <Clouds
        ref={cloudRef}
        radius={radius}
        clouds={features.clouds}
        normalMap={textures.normalMap}
        displacementMap={textures.displacementMap}
        displacementScale={displacementScale}
      />
    )}
  </>
);

export default CelestialFeatures;
