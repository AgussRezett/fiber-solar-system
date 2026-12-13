import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { ShaderMaterial, Texture } from 'three';
import { SIMPLEX_NOISE_GLSL } from './shaders/simplexNoise';

/** Granules across the Sun's radius (the real ones are far smaller). */
const GRANULE_FREQUENCY = 60;
/** How fast the granulation boils (noise units per second). */
const BOIL_SPEED = 0.04;
/** Linear limb-darkening coefficient (visible light: ~0.6). */
const LIMB_DARKENING = 0.6;
/** Overall brightness (HDR: the lens pass tone-maps it). */
const BRIGHTNESS = 0.95;

const vertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 vUv;
  varying vec3 vSurface;
  varying vec3 vViewNormal;
  varying vec3 vViewPosition;

  void main() {
    vUv = uv;
    // On the unit sphere, in the Sun's own frame: it turns with the Sun.
    vSurface = normalize(position);
    vViewNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform sampler2D uMap;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vSurface;
  varying vec3 vViewNormal;
  varying vec3 vViewPosition;

  ${SIMPLEX_NOISE_GLSL}

  vec3 hash33(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
  }

  // Granulation: hot plasma rises in cells and sinks, cooler and darker, in
  // the lanes between them. Cellular (Worley) noise: distances to the two
  // nearest of a set of points, one per unit cell, which wander over time so
  // the cells swell, shrink and merge. Their gap (d2 − d1) is 0 on a border.
  float granulation(vec3 p, float t) {
    // A slow, broad warp keeps the cells from looking like a grid.
    vec3 warp = vec3(
      snoise(p * 4.0 + vec3(0.0, 0.0, t)),
      snoise(p * 4.0 + vec3(17.0, 0.0, t)),
      snoise(p * 4.0 + vec3(0.0, 43.0, t)));
    vec3 q = p * ${GRANULE_FREQUENCY.toFixed(1)} + warp * 0.8;

    vec3 cell = floor(q);
    vec3 local = fract(q);
    float d1 = 8.0;
    float d2 = 8.0;
    float nearestHash = 0.0;
    for (int z = -1; z <= 1; z++) {
      for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
          vec3 offset = vec3(float(x), float(y), float(z));
          vec3 h = hash33(cell + offset);
          vec3 point = 0.5 + 0.38 * sin(t * 25.0 + 6.2831 * h);
          vec3 r = offset + point - local;
          float d = dot(r, r);
          if (d < d1) {
            d2 = d1;
            d1 = d;
            nearestHash = h.x;
          } else if (d < d2) {
            d2 = d;
          }
        }
      }
    }
    d1 = sqrt(d1);
    d2 = sqrt(d2);
    // Domed cells, each a little brighter or dimmer than the next, with
    // soft, darker lanes: about the contrast of real granulation.
    float lanes = smoothstep(0.0, 0.5, d2 - d1);
    float cellBrightness = 0.8 + 0.2 * nearestHash;
    return 0.45 + 0.55 * lanes * cellBrightness * (1.0 - 0.25 * d1);
  }

  void main() {
    #include <logdepthbuf_fragment>
    float t = uTime * ${BOIL_SPEED.toFixed(3)};

    // Smaller than a pixel the granules would only flicker: fade them to
    // their average as the Sun gets small on screen.
    float footprint = length(fwidth(vSurface)) * ${GRANULE_FREQUENCY.toFixed(1)};
    float average = smoothstep(0.35, 1.0, footprint);
    // The cellular noise is the costly part: skip it when it would not show.
    float granules = average < 1.0
      ? mix(granulation(vSurface, t), 0.75, average)
      : 0.75;

    // Brighter and darker regions (faculae, active areas) from the texture,
    // plus a slow large-scale drift.
    // (Its green channel carries the detail; ~0.53 on average.)
    float texHeat = 0.5 + 1.6 * (pow(texture2D(uMap, vUv).g, 1.0 / 2.2) - 0.53);
    float largeScale = snoise(vSurface * 2.5 + vec3(t * 0.5)) * 0.5 + 0.5;
    float heat = 0.35 * granules + 0.45 * texHeat + 0.2 * largeScale;

    // Saturated: deep orange in the cool spots, yellow on average, close to
    // white only in the hottest ones.
    vec3 color = mix(vec3(0.7, 0.16, 0.01), vec3(1.0, 0.5, 0.05), smoothstep(0.2, 0.45, heat));
    color = mix(color, vec3(1.0, 0.78, 0.14), smoothstep(0.4, 0.65, heat));
    color = mix(color, vec3(1.0, 0.92, 0.6), smoothstep(0.7, 0.95, heat));

    // Limb darkening: towards the edge we see higher, cooler layers, so it
    // is dimmer and redder.
    float mu = clamp(dot(normalize(vViewNormal), normalize(-vViewPosition)), 0.0, 1.0);
    float limb = 1.0 - ${LIMB_DARKENING.toFixed(2)} * (1.0 - mu);
    color *= mix(vec3(1.0, 0.6, 0.35), vec3(1.0), sqrt(mu));

    gl_FragColor = vec4(color * limb * ${BRIGHTNESS.toFixed(2)}, 1.0);
  }
`;

interface Props {
  map: Texture | null;
}

/**
 * The Sun's surface: animated granulation over the texture's large-scale
 * features, with limb darkening. The granulation follows real time, not the
 * simulation clock: at "1 día/s" it would only be noise.
 */
const SunMaterial = ({ map }: Props) => {
  const materialRef = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({ uMap: { value: null as Texture | null }, uTime: { value: 0 } }),
    []
  );

  // Levels of detail swap the texture: same uniform, no recompilation.
  useEffect(() => {
    const material = materialRef.current;
    if (material) material.uniforms.uMap.value = map;
  }, [map]);

  useFrame(({ clock }) => {
    const material = materialRef.current;
    if (material) material.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <shaderMaterial
      ref={materialRef}
      uniforms={uniforms}
      vertexShader={vertexShader}
      fragmentShader={fragmentShader}
    />
  );
};

export default SunMaterial;
