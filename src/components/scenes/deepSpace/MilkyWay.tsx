import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending,
  DoubleSide,
  NoColorSpace,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  type Group,
  type Mesh,
  type Texture,
} from 'three';
import { KILOPARSEC_UNITS } from '../../../consts/scales';
import { getGalaxyMatrix } from './galacticFrame';
import { GALAXY_PRELOAD_DISTANCE, getDeepSpaceLevels } from './deepSpaceLevels';
import { textureCache } from '../../../loading/textureCache';
import { uploadTextureInIdleFrame } from '../../../loading/gpuUploadQueue';
import { precompile } from '../../../loading/precompile';
import { getLayerOpacity } from '../../../store/layerFade';

/** Baked by `npm run galaxy` (scripts/generate-galaxy-texture.mjs). */
const GALAXY_TEXTURE_URL = '/assets/galaxy/milky_way.webp';
/** Half the side of the texture, in kpc (as in the script). */
const EXTENT_KPC = 16;
/**
 * The plane fades out right around the camera, where a few texels would
 * cover the whole screen: the galaxy "builds up" around you as you leave.
 */
const NEAR_FADE_KPC = [0.3, 1.5] as const;
/** Blurred copies above and below the plane, so it has some thickness. */
const HAZE_LAYERS = [
  { heightKpc: 0.3, blur: 4, intensity: 0.22 },
  { heightKpc: -0.3, blur: 4, intensity: 0.22 },
];
/** Glow of the central bulge, which is thick (~2 kpc) unlike the disc. */
const BULGE_RADIUS_KPC = 3.5;
const BULGE_INTENSITY = 0.6;
/** After the star field, before the bodies. */
const RENDER_ORDER = -0.8;

/**
 * At kiloparsecs the clip coordinates reach 1e15 and the rasteriser starts
 * dropping or garbling triangles. These layers neither test nor write depth,
 * so the depth is pinned halfway (only the "in front of the camera" clip,
 * w > 0, remains) and everything is brought back to kpc: scaling the clip
 * coordinates by a positive constant changes nothing on screen.
 */
const TAME_CLIP = /* glsl */ `
    gl_Position.z = 0.5 * gl_Position.w;
    gl_Position /= uKiloparsec;`;

const planeVertexShader = /* glsl */ `
  uniform float uKiloparsec;
  varying vec2 vUv;
  varying vec3 vViewKpc;

  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    // The distance itself must be taken per fragment: the corners are all
    // far away, even when the camera is right above the plane.
    vViewKpc = mvPosition.xyz / uKiloparsec;
    gl_Position = projectionMatrix * mvPosition;
    ${TAME_CLIP}
  }
`;

const planeFragmentShader = /* glsl */ `
  uniform sampler2D tGalaxy;
  uniform float uOpacity;
  uniform float uBlur;
  uniform vec2 uNearFade;
  varying vec2 vUv;
  varying vec3 vViewKpc;

  void main() {
    // Stored as v / (1 + v) with a 2.2 gamma, to keep the bright core in 8 bits.
    vec3 encoded = pow(texture2D(tGalaxy, vUv, uBlur).rgb, vec3(2.2));
    vec3 light = encoded / max(1.0 - encoded, 0.02);
    float near = smoothstep(uNearFade.x, uNearFade.y, length(vViewKpc));
    gl_FragColor = vec4(light * uOpacity * near, 1.0);
  }
`;

const bulgeVertexShader = /* glsl */ `
  uniform float uRadius;
  uniform float uKiloparsec;
  varying vec2 vPoint;
  varying float vEdgeOn;

  void main() {
    // A quad that always faces the camera, at the galactic centre.
    vec4 centre = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec3 north = normalize((modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
    vEdgeOn = 1.0 - abs(dot(north, normalize(centre.xyz)));

    // Seen edge-on the bulge is flattened along the plane.
    vec2 up = length(north.xy) > 1e-4 ? normalize(north.xy) : vec2(0.0, 1.0);
    vec2 across = vec2(up.y, -up.x);
    float flattening = mix(1.0, 0.55, vEdgeOn);
    vPoint = vec2(dot(position.xy, across), dot(position.xy, up) / flattening);

    centre.xy += position.xy * uRadius;
    gl_Position = projectionMatrix * centre;
    ${TAME_CLIP}
  }
`;

const bulgeFragmentShader = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vPoint;
  varying float vEdgeOn;

  void main() {
    float glow = exp(-dot(vPoint, vPoint) * 4.0);
    // Face-on the texture already shows the core: just a soft halo then.
    float strength = mix(0.3, 1.0, vEdgeOn);
    gl_FragColor = vec4(vec3(1.0, 0.84, 0.62) * glow * strength * uOpacity, 1.0);
  }
`;

const createPlaneMaterial = (texture: Texture, blur: number) =>
  new ShaderMaterial({
    uniforms: {
      tGalaxy: { value: texture },
      uOpacity: { value: 0 },
      uBlur: { value: blur },
      uNearFade: { value: NEAR_FADE_KPC },
      uKiloparsec: { value: KILOPARSEC_UNITS },
    },
    vertexShader: planeVertexShader,
    fragmentShader: planeFragmentShader,
    // Seen from either side of the galactic plane.
    side: DoubleSide,
    blending: AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  });

interface GalaxyMaterials {
  disc: ShaderMaterial;
  haze: ShaderMaterial;
  bulge: ShaderMaterial;
}

const createMaterials = (texture: Texture): GalaxyMaterials => ({
  disc: createPlaneMaterial(texture, 0),
  haze: createPlaneMaterial(texture, HAZE_LAYERS[0].blur),
  bulge: new ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0 },
      uRadius: { value: BULGE_RADIUS_KPC * KILOPARSEC_UNITS },
      uKiloparsec: { value: KILOPARSEC_UNITS },
    },
    vertexShader: bulgeVertexShader,
    fragmentShader: bulgeFragmentShader,
    blending: AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  }),
});

/** Loads the texture and uploads it in a quiet frame. */
const loadGalaxyTexture = async (
  gl: Parameters<typeof uploadTextureInIdleFrame>[0]
) => {
  const texture = await textureCache.load(GALAXY_TEXTURE_URL);
  if (!texture) throw new Error('Galaxy texture could not be loaded');
  // Decoded by hand in the shader (HDR packed in 8 bits): no sRGB conversion.
  texture.colorSpace = NoColorSpace;
  // The plane is often seen at a grazing angle.
  texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  await uploadTextureInIdleFrame(gl, texture);
  return texture;
};

/**
 * Model of the Milky Way, at its real size and with the Sun in its real
 * place (8.2 kpc from the centre, in the Orion spur), like the bodies: a
 * texture on a model. The texture is baked from a procedural galaxy of ~200k
 * star clouds (scripts/galaxy), so the app draws one plane instead of them:
 *  - the disc, with the arms, the dust lanes and the core,
 *  - two blurred copies above and below it, for some thickness,
 *  - a glow for the bulge, which stands out when the galaxy is seen edge-on.
 * It appears when the camera is far enough out that the photo of the sky no
 * longer makes sense, and loads (165 KB) when the camera heads that way.
 */
const MilkyWay = () => {
  const [materials, setMaterials] = useState<GalaxyMaterials | null>(null);
  const requested = useRef(false);
  const groupRef = useRef<Group>(null);
  const discRef = useRef<Mesh<PlaneGeometry, ShaderMaterial>>(null);
  const hazeRef = useRef<Mesh<PlaneGeometry, ShaderMaterial>>(null);
  const bulgeRef = useRef<Mesh<PlaneGeometry, ShaderMaterial>>(null);
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const scene = useThree((state) => state.scene);

  // The Sun is the scene's origin.
  const matrix = useMemo(() => getGalaxyMatrix(new Vector3()), []);
  const discGeometry = useMemo(
    () => new PlaneGeometry(EXTENT_KPC * 2, EXTENT_KPC * 2),
    []
  );
  const bulgeGeometry = useMemo(() => new PlaneGeometry(2, 2), []);

  useEffect(
    () => () => {
      discGeometry.dispose();
      bulgeGeometry.dispose();
    },
    [discGeometry, bulgeGeometry]
  );

  useEffect(
    () => () => {
      if (!materials) return;
      Object.values(materials).forEach((material) => material.dispose());
    },
    [materials]
  );

  // Ready well before it shows: compile it now, not on its first frame.
  useEffect(() => {
    if (materials && groupRef.current) {
      precompile(gl, groupRef.current, camera, scene);
    }
  }, [materials, gl, camera, scene]);

  useFrame(({ camera: frameCamera }) => {
    const distance = frameCamera.position.length();
    if (!requested.current && distance > GALAXY_PRELOAD_DISTANCE) {
      requested.current = true;
      loadGalaxyTexture(gl).then(
        (texture) => setMaterials(createMaterials(texture)),
        (error: unknown) => {
          requested.current = false;
          console.warn(error);
        }
      );
    }

    const group = groupRef.current;
    const [disc, haze, bulge] = [discRef, hazeRef, bulgeRef].map(
      (ref) => ref.current?.material
    );
    if (!group || !disc || !haze || !bulge) return;
    const opacity =
      getDeepSpaceLevels(distance).galaxy * getLayerOpacity('milkyWay');
    group.visible = opacity > 0;
    disc.uniforms.uOpacity.value = opacity;
    // The haze layers share one material.
    haze.uniforms.uOpacity.value = opacity * HAZE_LAYERS[0].intensity;
    bulge.uniforms.uOpacity.value = opacity * BULGE_INTENSITY;
  });

  if (!materials) return null;

  return (
    <group
      ref={groupRef}
      matrix={matrix}
      matrixAutoUpdate={false}
      visible={false}
    >
      {HAZE_LAYERS.map(({ heightKpc }, index) => (
        <mesh
          key={heightKpc}
          ref={index === 0 ? hazeRef : undefined}
          geometry={discGeometry}
          material={materials.haze}
          position-z={heightKpc}
          frustumCulled={false}
          renderOrder={RENDER_ORDER}
        />
      ))}
      <mesh
        ref={discRef}
        geometry={discGeometry}
        material={materials.disc}
        frustumCulled={false}
        renderOrder={RENDER_ORDER}
      />
      <mesh
        ref={bulgeRef}
        geometry={bulgeGeometry}
        material={materials.bulge}
        frustumCulled={false}
        renderOrder={RENDER_ORDER}
      />
    </group>
  );
};

export default MilkyWay;
