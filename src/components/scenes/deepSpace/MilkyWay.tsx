import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending,
  CustomBlending,
  OneMinusSrcAlphaFactor,
  SrcAlphaFactor,
  Vector3,
  type Group,
  type Points,
  type ShaderMaterial,
} from 'three';
import { KILOPARSEC_UNITS } from '../../../consts/scales';
import { getGalaxyMatrix } from './galacticFrame';
import { loadGalaxy, type GalaxyGeometries } from './loadGalaxy';
import { precompile } from '../../../loading/precompile';
import {
  getLowResPassInfo,
  requestLowResPass,
} from '../../effects/lens/lensPass';
import { GALAXY_PRELOAD_DISTANCE, getDeepSpaceLevels } from './deepSpaceLevels';

/** Overall brightness of the light particles. */
const LIGHT_INTENSITY = 0.045;
/** Overall opacity of the dust particles. */
const DUST_INTENSITY = 0.35;
/**
 * Largest point drawn, in pixels of the pass the galaxy is drawn in. Clouds
 * that would be bigger (right around the camera) fade out before: they would
 * cover the screen many times over and cost most of the frame.
 */
const MAX_POINT_SIZE_PX = 64;
/** After the star field, before the bodies. */
const LIGHT_RENDER_ORDER = -0.8;
const DUST_RENDER_ORDER = -0.79;

const vertexShader = /* glsl */ `
  uniform float uOpacity;
  uniform float uProjectionScale;
  uniform float uMaxSize;
  uniform float uKiloparsec;
  attribute vec3 particleColor;
  attribute float particleSize;
  varying vec3 vColor;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    // Size on screen of a cloud particleSize kpc wide.
    float size =
      particleSize * uKiloparsec * uProjectionScale / max(-mvPosition.z, 1.0);
    // Below a pixel, its light is spread over one pixel instead (no flicker).
    float fade = uOpacity * min(size * size, 1.0);
    // Clouds right around the camera would cover the screen: fade them out.
    fade *= 1.0 - smoothstep(uMaxSize * 0.25, uMaxSize, size);
    if (fade < 0.001 || mvPosition.z > 0.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }
    gl_PointSize = clamp(size, 1.0, uMaxSize);
    vColor = particleColor * fade;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const lightFragmentShader = /* glsl */ `
  varying vec3 vColor;

  void main() {
    vec2 point = gl_PointCoord * 2.0 - 1.0;
    float radius2 = dot(point, point);
    if (radius2 > 1.0) discard;
    gl_FragColor = vec4(vColor * exp(-radius2 * 3.0), 1.0);
  }
`;

const dustFragmentShader = /* glsl */ `
  varying vec3 vColor;

  void main() {
    vec2 point = gl_PointCoord * 2.0 - 1.0;
    float radius2 = dot(point, point);
    if (radius2 > 1.0) discard;
    gl_FragColor = vec4(0.02, 0.012, 0.008, vColor.r * exp(-radius2 * 3.0));
  }
`;

const createUniforms = (intensity: number) => ({
  uOpacity: { value: 0 },
  uIntensity: { value: intensity },
  uProjectionScale: { value: 1 },
  uMaxSize: { value: MAX_POINT_SIZE_PX },
  uKiloparsec: { value: KILOPARSEC_UNITS },
});

/**
 * Model of the Milky Way, at its real size and with the Sun in its real place
 * (8.2 kpc from the centre, in the Orion spur). It appears when the camera is
 * far enough out that the photo of the sky no longer makes sense.
 * The model is built (in a worker) the first time the camera heads that way.
 */
const MilkyWay = () => {
  const [geometries, setGeometries] = useState<GalaxyGeometries | null>(null);
  const requested = useRef(false);
  const groupRef = useRef<Group>(null);
  const lightRef = useRef<ShaderMaterial>(null);
  const dustRef = useRef<ShaderMaterial>(null);
  const lightPointsRef = useRef<Points>(null);
  const dustPointsRef = useRef<Points>(null);
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const scene = useThree((state) => state.scene);

  // Built well before it shows: compile it now, not on its first frame.
  useEffect(() => {
    if (geometries && groupRef.current) {
      precompile(gl, groupRef.current, camera, scene);
    }
  }, [geometries, gl, camera, scene]);

  // The Sun is the scene's origin.
  const matrix = useMemo(() => getGalaxyMatrix(new Vector3()), []);
  const lightUniforms = useMemo(() => createUniforms(LIGHT_INTENSITY), []);
  const dustUniforms = useMemo(() => createUniforms(DUST_INTENSITY), []);

  useFrame(({ camera, gl, size }) => {
    const distance = camera.position.length();
    if (!requested.current && distance > GALAXY_PRELOAD_DISTANCE) {
      requested.current = true;
      loadGalaxy().then(setGeometries, (error: unknown) => {
        requested.current = false;
        console.warn(error);
      });
    }

    const group = groupRef.current;
    if (!group || !lightRef.current || !dustRef.current) return;
    const opacity = getDeepSpaceLevels(distance).galaxy;
    group.visible = opacity > 0;
    if (!group.visible) return;

    // Drawn in the lens pass's low-resolution pass, when there is one.
    const pass = getLowResPassInfo(gl.getPixelRatio());
    lightPointsRef.current?.layers.set(pass.layer);
    dustPointsRef.current?.layers.set(pass.layer);
    requestLowResPass();

    const projectionScale =
      camera.projectionMatrix.elements[5] *
      size.height *
      0.5 *
      pass.pixelsPerCssPixel;
    for (const material of [lightRef.current, dustRef.current]) {
      const { uniforms } = material;
      uniforms.uOpacity.value = opacity * uniforms.uIntensity.value;
      uniforms.uProjectionScale.value = projectionScale;
    }
  });

  if (!geometries) return null;

  return (
    <group
      ref={groupRef}
      matrix={matrix}
      matrixAutoUpdate={false}
      visible={false}
    >
      <points
        ref={lightPointsRef}
        geometry={geometries.light}
        frustumCulled={false}
        renderOrder={LIGHT_RENDER_ORDER}
      >
        <shaderMaterial
          ref={lightRef}
          uniforms={lightUniforms}
          vertexShader={vertexShader}
          fragmentShader={lightFragmentShader}
          blending={AdditiveBlending}
          depthTest={false}
          depthWrite={false}
        />
      </points>
      <points
        ref={dustPointsRef}
        geometry={geometries.dust}
        frustumCulled={false}
        renderOrder={DUST_RENDER_ORDER}
      >
        {/* Custom (not Normal) blending: it applies without `transparent`. */}
        <shaderMaterial
          ref={dustRef}
          uniforms={dustUniforms}
          vertexShader={vertexShader}
          fragmentShader={dustFragmentShader}
          blending={CustomBlending}
          blendSrc={SrcAlphaFactor}
          blendDst={OneMinusSrcAlphaFactor}
          depthTest={false}
          depthWrite={false}
        />
      </points>
    </group>
  );
};

export default MilkyWay;
