import type { Material, WebGLProgramParametersWithUniforms } from 'three';
import { getShadowUniforms, MAX_OCCLUDERS } from './shadowUniforms';

/**
 * Eclipses and shadows without shadow maps (useless across millions of
 * km): every fragment works out how much of the Sun's disc it sees. The
 * Sun and the bodies in the way are discs in its sky; the hidden fraction
 * is the area of their overlap. That gives the umbra and the soft
 * penumbra of real eclipses, the Moon's shadow on the Earth, Io's on
 * Jupiter, the Earth's on the Moon (reddened by the light its atmosphere
 * bends inwards), the planet's shadow on its rings and the rings' on the
 * planet.
 */
export const SHADOW_FUNCTIONS = /* glsl */ `
  uniform vec4 uShadowSun;
  uniform vec4 uShadowOccluders[${MAX_OCCLUDERS}];
  uniform vec3 uShadowGlows[${MAX_OCCLUDERS}];
  uniform int uShadowCount;
  uniform float uShadowBodyRadius;
  uniform vec3 uShadowRingNormal;
  uniform vec2 uShadowRingRadii;
  uniform float uShadowRingOpacity;
  uniform sampler2D uShadowRingAlpha;

  // Angle between two directions, precise even when tiny.
  float shadowAngle(vec3 a, vec3 b) {
    return atan(length(cross(a, b)), dot(a, b));
  }

  // Fraction of a disc of radius r1 covered by one of radius r2 whose
  // centre is d away (all angles; small enough to treat as flat).
  float discOverlap(float r1, float r2, float d) {
    if (d >= r1 + r2) return 0.0;
    if (d <= abs(r1 - r2)) return min(r1, r2) * min(r1, r2) / (r1 * r1);
    if (r2 > 50.0 * r1) {
      // Far bigger than the Sun (a planet seen from its rings): its edge is
      // a straight line across the disc. The general formula subtracts
      // nearly equal large areas there, and in single precision its noise
      // lit stray bright dots along the shadow's edge.
      float x = clamp((d - r2) / r1, -1.0, 1.0);
      return (acos(x) - x * sqrt(1.0 - x * x)) / PI;
    }
    float a1 = acos(clamp((d * d + r1 * r1 - r2 * r2) / (2.0 * d * r1), -1.0, 1.0));
    float a2 = acos(clamp((d * d + r2 * r2 - r1 * r1) / (2.0 * d * r2), -1.0, 1.0));
    float kite = sqrt(max((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2), 0.0));
    return clamp((r1 * r1 * a1 + r2 * r2 * a2 - 0.5 * kite) / (PI * r1 * r1), 0.0, 1.0);
  }

  // Sunlight reaching a point (relative to the body's centre), 0..1 per
  // channel: red where an atmosphere bends light into a shadow.
  vec3 getSunlight(vec3 point, bool selfShadow) {
    vec3 toSun = uShadowSun.xyz - point;
    float sunDistance = length(toSun);
    vec3 sunDirection = toSun / sunDistance;
    float sunRadius = asin(min(uShadowSun.w / sunDistance, 1.0));
    float visible = 1.0;
    vec3 glow = vec3(0.0);

    for (int i = 0; i < ${MAX_OCCLUDERS + 1}; i++) {
      vec4 occluder;
      vec3 occluderGlow = vec3(0.0);
      if (i < uShadowCount) {
        occluder = uShadowOccluders[i];
        occluderGlow = uShadowGlows[i];
      } else if (i == uShadowCount && selfShadow) {
        // The body itself, for its rings.
        occluder = vec4(0.0, 0.0, 0.0, uShadowBodyRadius);
      } else {
        break;
      }
      vec3 toOccluder = occluder.xyz - point;
      float occluderDistance = length(toOccluder);
      if (occluderDistance >= sunDistance || occluderDistance <= occluder.w) continue;
      float occluderRadius = asin(occluder.w / occluderDistance);
      float covered = discOverlap(
        sunRadius,
        occluderRadius,
        shadowAngle(sunDirection, toOccluder / occluderDistance));
      visible -= covered;
      glow += occluderGlow * covered;
    }

    // Rings between the point and the Sun. Points on the rings themselves
    // (t ≈ 0) must not shadow themselves.
    if (uShadowRingOpacity > 0.0) {
      float facing = dot(sunDirection, uShadowRingNormal);
      float t = -dot(point, uShadowRingNormal) / facing;
      if (abs(facing) > 1e-4 && t > uShadowBodyRadius * 1e-3) {
        float radius = length(point + sunDirection * t);
        float across = (radius - uShadowRingRadii.x) / (uShadowRingRadii.y - uShadowRingRadii.x);
        if (across > 0.0 && across < 1.0) {
          float alpha = texture2D(uShadowRingAlpha, vec2(across, 0.5)).a;
          visible *= 1.0 - alpha * uShadowRingOpacity;
        }
      }
    }
    return vec3(max(visible, 0.0)) + glow;
  }
`;

interface ShadowOptions {
  /** Rings: shadowed by their own planet too. */
  selfShadow?: boolean;
}

/**
 * Makes a built-in lit material (Phong, Standard) receive the body's
 * shadows: its direct light is scaled by the sunlight that gets through.
 */
export const receiveShadows = (
  material: Material,
  bodyId: string,
  { selfShadow = false }: ShadowOptions = {}
) => {
  const key = `${bodyId}:${selfShadow}`;
  if (material.userData.receivesShadows === key) return;
  material.userData.receivesShadows = key;
  const previous = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (
    shader: WebGLProgramParametersWithUniforms,
    renderer
  ) => {
    previous(shader, renderer);
    Object.assign(shader.uniforms, getShadowUniforms(bodyId));
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vShadowPosition;'
      )
      .replace(
        '#include <project_vertex>',
        // Offset from the body's centre: rotation and scale, no translation.
        '#include <project_vertex>\nvShadowPosition = mat3(modelMatrix) * transformed;'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vShadowPosition;\n${SHADOW_FUNCTIONS}`
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        {
          vec3 sunlight = getSunlight(vShadowPosition, ${selfShadow});
          reflectedLight.directDiffuse *= sunlight;
          reflectedLight.directSpecular *= sunlight;
        }`
      );
  };
  // Same code for every body: they share the program, each with its
  // uniforms.
  material.customProgramCacheKey = () =>
    selfShadow ? 'body-shadows-self' : 'body-shadows';
  material.needsUpdate = true;
};
