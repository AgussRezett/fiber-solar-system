import { useEffect, useMemo } from 'react';
import {
  DoubleSide,
  RingGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type Camera,
  type Mesh,
  type Scene,
  type WebGLRenderer,
} from 'three';
import { useLodTexture } from '../../../../loading/useLodTexture';
import type { TextureDetail } from '../../../../loading/textureLod';
import { KM_TO_UNITS } from '../../../../consts/scales';
import {
  getShadowUniforms,
  setRingShadow,
} from '../../../effects/shadows/shadowUniforms';
import {
  applyRingMap,
  ringFragmentShader,
  ringVertexShader,
} from './ringShader';

/** Enough for a round outline even with the rings filling the screen. */
const RING_SEGMENTS = 512;
const DEFAULT_BRIGHTNESS = 1.4;
/** A little light on the night side (planetshine, scattered starlight). */
const AMBIENT = 0.05;

interface Props {
  bodyId: string;
  textureDetail: TextureDetail;
  texture: string;
  innerRadiusKm: number;
  outerRadiusKm: number;
  brightness?: number;
}

const centre = new Vector3();

/** Before each draw: the camera's offset from the planet, on the CPU. */
function updateCamera(
  this: Mesh,
  _renderer: WebGLRenderer,
  _scene: Scene,
  camera: Camera
) {
  const material = this.material as ShaderMaterial;
  centre.setFromMatrixPosition(this.matrixWorld);
  (material.uniforms.uCameraPosition.value as Vector3)
    .setFromMatrixPosition(camera.matrixWorld)
    .sub(centre);
}

/**
 * The planet's rings, at their real radii, lit like a layer of particles
 * (ringShader). Must be rendered inside the orientation group: it lies on
 * the equator.
 */
const PlanetRings = ({
  bodyId,
  textureDetail,
  texture,
  innerRadiusKm,
  outerRadiusKm,
  brightness = DEFAULT_BRIGHTNESS,
}: Props) => {
  const map = useLodTexture(texture, textureDetail, SRGBColorSpace);
  const innerRadius = innerRadiusKm * KM_TO_UNITS;
  const outerRadius = outerRadiusKm * KM_TO_UNITS;

  const geometry = useMemo(
    () => new RingGeometry(innerRadius, outerRadius, RING_SEGMENTS, 1),
    [innerRadius, outerRadius]
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          ...getShadowUniforms(bodyId),
          uRingMap: { value: null },
          uCameraPosition: { value: new Vector3() },
          uBrightness: { value: brightness },
          uAmbient: { value: AMBIENT },
          uRadii: { value: new Vector2(innerRadius, outerRadius) },
        },
        vertexShader: ringVertexShader,
        fragmentShader: ringFragmentShader,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        // One pass: both faces are the same plane.
        forceSinglePass: true,
      }),
    [bodyId, brightness, innerRadius, outerRadius]
  );
  useEffect(() => () => material.dispose(), [material]);

  // Swapped in when the detailed strip arrives.
  useEffect(() => {
    if (map) applyRingMap(material, map);
  }, [map, material]);

  // The planet is shadowed by them (and they by the planet).
  useEffect(() => {
    setRingShadow(bodyId, map, innerRadius, outerRadius, 1);
    return () => setRingShadow(bodyId, null, 0, 0, 0);
  }, [bodyId, map, innerRadius, outerRadius]);

  return (
    <mesh
      geometry={geometry}
      material={material}
      rotation={[Math.PI / 2, 0, 0]}
      onBeforeRender={updateCamera}
    />
  );
};

export default PlanetRings;
