import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, type Mesh, type MeshBasicMaterial } from 'three';
import { SKY_RADIUS_UNITS } from '../../../consts/scales';
import { SKY_GLOW_GAIN, SKY_TEXTURE } from '../../../visuals/skyVisuals';
import { useTextureAsset } from '../../../loading/useTextureAsset';
import { getBestDetailUrl } from '../../../loading/textureLod';
import { getDeepSpaceLevels } from '../deepSpace/deepSpaceLevels';
import { getSkyOrientation } from '../deepSpace/galacticFrame';
import { getLayerOpacity } from '../../../store/layerFade';

const SKY_SEGMENTS = 64;
/** The photo lines up with the real stars and the galaxy model. */
const SKY_ORIENTATION = getSkyOrientation();

/**
 * Diffuse glow of the Milky Way as seen from the Solar System (a photo with
 * its stars removed; those are 3D points), on a sphere centred on the camera,
 * so it never gets closer. It does not write depth and is drawn first, so
 * everything else always lands in front of it. Far outside the Solar System
 * it fades out (see deepSpaceLevels.ts).
 */
const SkyBackground = () => {
  const texture = useTextureAsset(getBestDetailUrl(SKY_TEXTURE));
  const skyRef = useRef<Mesh<never, MeshBasicMaterial>>(null);

  useFrame(({ camera }) => {
    const sky = skyRef.current;
    if (!sky) return;
    sky.position.copy(camera.position);
    // The Sun is the scene's origin.
    const brightness =
      getDeepSpaceLevels(camera.position.length()).sky *
      getLayerOpacity('milkyWay');
    sky.visible = brightness > 0;
    sky.material.color.setScalar(brightness / SKY_GLOW_GAIN);
  });

  return (
    <mesh ref={skyRef} quaternion={SKY_ORIENTATION} renderOrder={-1}>
      <sphereGeometry args={[SKY_RADIUS_UNITS, SKY_SEGMENTS, SKY_SEGMENTS]} />
      <meshBasicMaterial map={texture} side={BackSide} depthWrite={false} />
    </mesh>
  );
};

export default SkyBackground;
