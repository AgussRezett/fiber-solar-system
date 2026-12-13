import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  Vector3,
  type Mesh,
  type ShaderMaterial,
} from 'three';
import { SUN_ID } from '../../../data/celestialBodies';
import { getRegisteredBody } from '../../../store/bodyRegistry';
import { getApparentSizePx } from '../../objects/Celestial/utils/apparentSize';
import { getSunBeaconOpacity } from '../../scenes/deepSpace/sunBeaconOpacity';
import { SIMPLEX_NOISE_GLSL } from '../../objects/Celestial/shaders/simplexNoise';

/** How far the glow reaches, in radii of the visible disc. */
const GLOW_EXTENT = 3;
/** Warm yellow (the tone mapping whitens it where it is brightest). */
const GLOW_COLOR = [1.0, 0.74, 0.32] as const;

const vertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform float uQuadRadius;
  varying vec2 vOffset;

  void main() {
    // A quad facing the camera, at the Sun's centre: the near half of the
    // Sun is in front of it, so the disc hides the glow behind it, and so
    // does any planet passing in front.
    vec4 centre = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vOffset = position.xy * uQuadRadius;
    centre.xy += vOffset;
    gl_Position = projectionMatrix * centre;
    #include <logdepthbuf_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform float uLimbRadius;
  uniform float uOpacity;
  uniform vec3 uColor;
  uniform float uTime;
  varying vec2 vOffset;

  ${SIMPLEX_NOISE_GLSL}

  void main() {
    #include <logdepthbuf_fragment>
    // Distance from the centre in radii of the visible disc (1 = limb).
    float r = max(length(vOffset) / uLimbRadius, 1.0);
    // Corona streamers: the halo reaches further in some directions, and
    // these slowly change. Noise over the direction (not the angle) so it
    // has no seam.
    vec2 direction = normalize(vOffset + 1e-6);
    float t = uTime * 0.05;
    float streamer = 0.5 + 0.5 * (
      0.65 * snoise(vec3(direction * 2.5, t)) +
      0.35 * snoise(vec3(direction * 7.0, t * 1.7 + 11.0)));
    float reach = mix(0.6, 1.7, streamer);
    // A bright rim that drops fast, plus a wide, faint, uneven halo.
    float light = 1.1 * exp(-(r - 1.0) * 7.0) +
      0.16 * mix(0.7, 1.3, streamer) * exp(-(r - 1.0) * 2.2 / reach);
    light *= 1.0 - smoothstep(${(GLOW_EXTENT * 0.6).toFixed(1)}, ${GLOW_EXTENT.toFixed(1)}, r);
    gl_FragColor = vec4(uColor * light * uOpacity, 1.0);
  }
`;

const sunPosition = new Vector3();

/**
 * The glow around the Sun, as cameras (and eyes) see it: without it the Sun
 * is just a textured ball. Its outer halo is uneven and slowly shifting,
 * like the streamers of the corona. It starts at the edge of the visible disc and
 * fades out once the Sun is a few pixels wide, where SunBeacon takes over.
 */
const SunGlow = () => {
  const meshRef = useRef<Mesh>(null);
  const materialRef = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uQuadRadius: { value: 1 },
      uLimbRadius: { value: 1 },
      uOpacity: { value: 0 },
      uColor: { value: new Vector3(...GLOW_COLOR) },
      uTime: { value: 0 },
    }),
    []
  );

  useFrame(({ camera, size, clock }) => {
    const mesh = meshRef.current;
    const material = materialRef.current;
    const sun = getRegisteredBody(SUN_ID);
    if (!mesh || !material || !sun) return;

    sun.object.getWorldPosition(sunPosition);
    mesh.position.copy(sunPosition);
    const distance = Math.max(
      camera.position.distanceTo(sunPosition),
      sun.radius * 1.001
    );
    // Seen from close by, the disc covers more than a quad of its radius at
    // the centre would: d · tan(asin(R / d)).
    const limb =
      (sun.radius * distance) /
      Math.sqrt(distance * distance - sun.radius * sun.radius);
    const discPx = getApparentSizePx(
      sun.radius * 2,
      distance,
      camera,
      size.height
    );
    const opacity = 1 - getSunBeaconOpacity(discPx);

    mesh.visible = opacity > 0;
    material.uniforms.uLimbRadius.value = limb;
    material.uniforms.uQuadRadius.value = limb * GLOW_EXTENT;
    material.uniforms.uOpacity.value = opacity;
    material.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <mesh ref={meshRef} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        blending={AdditiveBlending}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
};

export default SunGlow;
