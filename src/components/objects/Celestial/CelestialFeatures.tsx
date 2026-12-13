import type { RefObject } from 'react';
import type { Group } from 'three';
import type { CelestialFeaturesVisual } from '../../../visuals/celestialVisuals';
import type { SurfaceTextures } from './hooks/usePlanetTexture';
import type { TextureDetail } from '../../../loading/textureLod';
import Clouds from './components/Clouds';
import Atmosphere from './components/Atmosphere';
import PlanetRings from './components/PlanetRings';
import { useLayer } from '../../../store/useLayersStore';

interface Props {
  bodyId: string;
  features: CelestialFeaturesVisual;
  radius: number;
  cloudRef: RefObject<Group | null>;
  /** Surface textures, reused to give relief to the clouds. */
  textures: SurfaceTextures;
  textureDetail: TextureDetail;
  displacementScale: number;
}

/** Optional layers of a body. Rendered inside its orientation group. */
const CelestialFeatures = ({
  bodyId,
  features,
  radius,
  cloudRef,
  textures,
  textureDetail,
  displacementScale,
}: Props) => {
  const showAtmosphere = useLayer('atmospheres');
  const showClouds = useLayer('clouds');

  return (
    <>
      {features.rings && (
        <PlanetRings
          bodyId={bodyId}
          radius={radius}
          textureDetail={textureDetail}
          {...features.rings}
        />
      )}

      {showAtmosphere && features.atmosphere && (
        <Atmosphere bodyId={bodyId} radius={radius} {...features.atmosphere} />
      )}

      {showClouds && features.clouds && (
        <Clouds
          ref={cloudRef}
          bodyId={bodyId}
          radius={radius}
          clouds={features.clouds}
          textureDetail={textureDetail}
          normalMap={textures.normalMap}
          displacementMap={textures.displacementMap}
          displacementScale={displacementScale}
        />
      )}
    </>
  );
};

export default CelestialFeatures;
