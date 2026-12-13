import { useEffect, useMemo } from 'react';
import {
  BackSide,
  CustomBlending,
  FrontSide,
  OneFactor,
  ShaderMaterial,
  SrcAlphaFactor,
  Vector3,
  ZeroFactor,
  type Camera,
  type Mesh,
  type Scene,
  type WebGLRenderer,
} from 'three';
import { getShadowUniforms } from '../../../effects/shadows/shadowUniforms';
import { getLayerOpacity } from '../../../../store/layerFade';
import type { AtmosphereVisual } from '../../../../visuals/celestialVisuals';
import {
  atmosphereFragmentShader,
  atmosphereVertexShader,
} from './atmosphereShader';

const ATMOSPHERE_SEGMENTS = 128;
const DEFAULT_SUN_INTENSITY = 20;
const DEFAULT_ANISOTROPY = 0.76;
const NO_SCATTERING = [0, 0, 0] as const;

interface Props extends AtmosphereVisual {
  bodyId: string;
  /** Scene units. */
  radius: number;
}

/**
 * A shell of air around the body that scatters sunlight (see
 * atmosphereShader). Coefficients come in km and are turned into planet
 * radii, the shader's unit.
 */
const Atmosphere = ({
  bodyId,
  radius,
  heightKm,
  rayleigh,
  mie,
  sunIntensity = DEFAULT_SUN_INTENSITY,
}: Props) => {
  const radiusKm = radius * 1000;
  const top = 1 + heightKm / radiusKm;

  const material = useMemo(() => {
    const kmToRadii = (values: readonly number[] = NO_SCATTERING) =>
      new Vector3().fromArray(values).multiplyScalar(radiusKm);
    const mieScattering = kmToRadii(mie?.scattering);
    return new ShaderMaterial({
      uniforms: {
        ...getShadowUniforms(bodyId),
        uCameraPosition: { value: new Vector3() },
        uInside: { value: false },
        uPlanetRadius: { value: radius },
        uTop: { value: top },
        uRayleigh: { value: kmToRadii(rayleigh?.scattering) },
        uRayleighHeight: { value: (rayleigh?.scaleHeightKm ?? 1) / radiusKm },
        uMieScattering: { value: mieScattering },
        uMieExtinction: {
          value: kmToRadii(mie?.absorption).add(mieScattering),
        },
        uMieHeight: { value: (mie?.scaleHeightKm ?? 1) / radiusKm },
        uMieAnisotropy: { value: mie?.anisotropy ?? DEFAULT_ANISOTROPY },
        uSunIntensity: { value: sunIntensity },
        uOpacity: { value: 1 },
      },
      vertexShader: atmosphereVertexShader,
      fragmentShader: atmosphereFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: SrcAlphaFactor,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: OneFactor,
    });
  }, [bodyId, radius, radiusKm, top, rayleigh, mie, sunIntensity]);

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh
      material={material}
      onBeforeRender={updateCamera}
      // After the clouds, which the air in front of them hazes.
      renderOrder={1}
    >
      <sphereGeometry
        args={[radius * top, ATMOSPHERE_SEGMENTS, ATMOSPHERE_SEGMENTS / 2]}
      />
    </mesh>
  );
};

const centre = new Vector3();

/**
 * Before each draw: the camera's offset from the centre, in double
 * precision on the CPU. From inside the air the far side of the shell is
 * the one drawn.
 */
function updateCamera(
  this: Mesh,
  _renderer: WebGLRenderer,
  _scene: Scene,
  camera: Camera
) {
  const material = this.material as ShaderMaterial;
  const { uniforms } = material;
  const offset = uniforms.uCameraPosition.value as Vector3;
  centre.setFromMatrixPosition(this.matrixWorld);
  offset.setFromMatrixPosition(camera.matrixWorld).sub(centre);
  const topRadius = uniforms.uPlanetRadius.value * uniforms.uTop.value;
  const inside = offset.length() < topRadius;
  uniforms.uInside.value = inside;
  uniforms.uOpacity.value = getLayerOpacity('atmospheres');
  material.side = inside ? BackSide : FrontSide;
}

export default Atmosphere;
