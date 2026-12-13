import type { Ref } from 'react';
import {
  DoubleSide,
  SRGBColorSpace,
  Vector2,
  type Group,
  type Material,
  type Texture,
} from 'three';
import type { CloudsVisual } from '../../../../visuals/celestialVisuals';
import { useLodTexture } from '../../../../loading/useLodTexture';
import type { TextureDetail } from '../../../../loading/textureLod';
import { useShadowReceiver } from '../../../effects/shadows/useShadowReceiver';
import { getLayerOpacity } from '../../../../store/layerFade';

const CLOUD_SEGMENTS = 96;
const DEFAULT_CLOUD_SCALE = 1.01;
const CLOUD_NORMAL_SCALE = new Vector2(0.2, 0.2);
/** Clouds get a tenth of the surface relief. */
const CLOUD_DISPLACEMENT_FACTOR = 0.1;
const CLOUD_SHININESS = 5;

interface Props {
  ref?: Ref<Group>;
  bodyId: string;
  radius: number;
  clouds: CloudsVisual;
  textureDetail: TextureDetail;
  normalMap: Texture | null;
  displacementMap: Texture | null;
  displacementScale: number;
}

const Clouds = ({
  ref,
  bodyId,
  radius,
  clouds,
  textureDetail,
  normalMap,
  displacementMap,
  displacementScale,
}: Props) => {
  const cloudTexture = useLodTexture(clouds.map, textureDetail, SRGBColorSpace);
  const shadowReceiver = useShadowReceiver(bodyId);
  if (!cloudTexture) return null;

  return (
    <group ref={ref}>
      <mesh
        onBeforeRender={(_renderer, _scene, _camera, _geometry, material) => {
          (material as Material).opacity =
            clouds.opacity * getLayerOpacity('clouds');
        }}
      >
        <sphereGeometry
          args={[
            radius * (clouds.scale ?? DEFAULT_CLOUD_SCALE),
            CLOUD_SEGMENTS,
            CLOUD_SEGMENTS,
          ]}
        />
        <meshPhongMaterial
          ref={shadowReceiver}
          map={cloudTexture}
          transparent
          opacity={clouds.opacity}
          depthWrite={false}
          side={DoubleSide}
          normalMap={normalMap}
          normalScale={CLOUD_NORMAL_SCALE}
          displacementMap={displacementMap}
          displacementScale={
            radius * displacementScale * CLOUD_DISPLACEMENT_FACTOR
          }
          shininess={CLOUD_SHININESS}
        />
      </mesh>
    </group>
  );
};

export default Clouds;
