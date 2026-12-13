import type { Color, Material, Texture, Vector4 } from 'three';
import type { NightLightsVisual } from '../../../../visuals/celestialVisuals';
import { patchMaterial } from '../../../effects/patchMaterial';

export interface NightLightsUniforms {
  /** Grayscale: brightness of each place at night. */
  uNightLightsMap: { value: Texture | null };
  /** Colour × intensity, linear. */
  uNightLightsColor: { value: Color };
  /** Sun: xyz position relative to the body's centre (the shadows' one). */
  uNightLightsSun: { value: Vector4 };
}

/**
 * Sun height (cosine of its angle from the zenith) where the lights start
 * to come on, and where they are all on: from a little before sunset to
 * about 9° below the horizon, as cities light up through dusk.
 */
const DUSK_START = 0.05;
const DUSK_END = -0.15;

/**
 * City lights on the night side of a Phong surface. They are added as
 * emitted light, so neither the Sun nor the shadows dim them, and fade in
 * across the terminator. The lights map is read with the surface map's
 * UVs, so the material needs a `map`.
 */
export const addNightLights = (
  material: Material,
  uniforms: NightLightsUniforms
) =>
  patchMaterial(material, 'night-lights', (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vNightLightsPosition;'
      )
      .replace(
        '#include <project_vertex>',
        // Offset from the body's centre, in scene axes, like the Sun's.
        '#include <project_vertex>\nvNightLightsPosition = mat3(modelMatrix) * transformed;'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vNightLightsPosition;
        uniform sampler2D uNightLightsMap;
        uniform vec3 uNightLightsColor;
        uniform vec4 uNightLightsSun;`
      )
      .replace(
        // After the lights, before they are summed up.
        '#include <aomap_fragment>',
        `#include <aomap_fragment>
        {
          // The sphere's own normal: the relief must not light up valleys.
          vec3 up = normalize(vNightLightsPosition);
          vec3 toSun = normalize(uNightLightsSun.xyz - vNightLightsPosition);
          float night = 1.0 - smoothstep(${DUSK_END.toFixed(2)}, ${DUSK_START.toFixed(2)}, dot(up, toSun));
          float lights = texture2D(uNightLightsMap, vMapUv).r;
          // Stored brightened, so the faint towns survive 8 bits.
          totalEmissiveRadiance += uNightLightsColor * pow(lights, 1.6) * night;
        }`
      );
  });

export const setNightLights = (
  uniforms: NightLightsUniforms,
  { color, intensity }: NightLightsVisual,
  map: Texture | null
) => {
  uniforms.uNightLightsMap.value = map;
  uniforms.uNightLightsColor.value.set(color).multiplyScalar(intensity);
};
