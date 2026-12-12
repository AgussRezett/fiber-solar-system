import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, type Mesh } from 'three';
import { GALAXY_RADIUS_UNITS } from '../../../consts/scales';
import { SKY_TEXTURE } from '../../../visuals/skyVisuals';
import { useTextureAsset } from '../../../loading/useTextureAsset';
import { getBestDetailUrl } from '../../../loading/textureLod';

const GALAXY_SEGMENTS = 64;

/**
 * Sky sphere centred on the camera, so it never gets closer. It does not write
 * depth and is drawn first, so everything else always lands in front of it.
 */
const GalaxyBackground = () => {
  const texture = useTextureAsset(getBestDetailUrl(SKY_TEXTURE));
  const galaxyRef = useRef<Mesh>(null);

  useFrame(({ camera }) => {
    galaxyRef.current?.position.copy(camera.position);
  });

  return (
    <mesh ref={galaxyRef} renderOrder={-1}>
      <sphereGeometry
        args={[GALAXY_RADIUS_UNITS, GALAXY_SEGMENTS, GALAXY_SEGMENTS]}
      />
      <meshBasicMaterial map={texture} side={BackSide} depthWrite={false} />
    </mesh>
  );
};

export default GalaxyBackground;
