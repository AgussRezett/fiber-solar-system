import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, TextureLoader, type Mesh } from 'three';
import { GALAXY_RADIUS_UNITS } from '../../../consts/scales';

const GALAXY_TEXTURE = '/assets/stars_milky_way.jpg';
const GALAXY_SEGMENTS = 64;

/** Sky sphere centred on the camera, so it never gets closer. */
const GalaxyBackground = () => {
  const texture = useMemo(() => new TextureLoader().load(GALAXY_TEXTURE), []);
  const galaxyRef = useRef<Mesh>(null);

  useFrame(({ camera }) => {
    galaxyRef.current?.position.copy(camera.position);
  });

  return (
    <mesh ref={galaxyRef}>
      <sphereGeometry
        args={[GALAXY_RADIUS_UNITS, GALAXY_SEGMENTS, GALAXY_SEGMENTS]}
      />
      <meshBasicMaterial map={texture} side={BackSide} depthWrite={false} />
    </mesh>
  );
};

export default GalaxyBackground;
