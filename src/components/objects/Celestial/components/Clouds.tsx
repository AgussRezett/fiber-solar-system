import type { Ref } from 'react';
import { DoubleSide, Vector2, type Group, type Texture } from 'three';
import type { CloudsVisual } from '../../../../visuals/celestialVisuals';
import { useTextureAsset } from '../../../../loading/useTextureAsset';

const CLOUD_SEGMENTS = 96;
const DEFAULT_CLOUD_SCALE = 1.01;
const CLOUD_NORMAL_SCALE = new Vector2(0.2, 0.2);
/** Clouds get a tenth of the surface relief. */
const CLOUD_DISPLACEMENT_FACTOR = 0.1;
const CLOUD_SHININESS = 5;

interface Props {
  ref?: Ref<Group>;
  radius: number;
  clouds: CloudsVisual;
  normalMap: Texture | null;
  displacementMap: Texture | null;
  displacementScale: number;
}

const Clouds = ({
  ref,
  radius,
  clouds,
  normalMap,
  displacementMap,
  displacementScale,
}: Props) => {
  const cloudTexture = useTextureAsset(clouds.map);
  if (!cloudTexture) return null;

  return (
    <group ref={ref}>
      <mesh>
        <sphereGeometry
          args={[
            radius * (clouds.scale ?? DEFAULT_CLOUD_SCALE),
            CLOUD_SEGMENTS,
            CLOUD_SEGMENTS,
          ]}
        />
        <meshPhongMaterial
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
