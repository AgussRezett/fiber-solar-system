import { SHADOW_FUNCTIONS } from '../../../effects/shadows/shadowShader';

/** Samples along the view ray and towards the Sun from each of them. */
const VIEW_STEPS = 24;
const LIGHT_STEPS = 6;

/**
 * The shell's position relative to the body's centre (rotation only, no
 * translation): small numbers, precise in float32 even when the body is
 * billions of units away.
 */
export const atmosphereVertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  varying vec3 vRelative;

  void main() {
    vRelative = mat3(modelMatrix) * position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);

    #include <logdepthbuf_vertex>
  }
`;

/**
 * Single scattering (Nishita): light from the Sun scattered once towards
 * the camera by the gas (Rayleigh: blue skies, red sunsets) and by haze or
 * dust (Mie: bright forward glow, Mars' and Titan's colours). Distances are
 * in planet radii. The shell adds the light it scatters and lets through
 * what is behind it (blending: colour + destination × alpha), so a thick
 * haze hides the surface.
 */
export const atmosphereFragmentShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  ${SHADOW_FUNCTIONS}

  uniform vec3 uCameraPosition;
  uniform bool uInside;
  uniform float uPlanetRadius;
  uniform float uTop;
  uniform vec3 uRayleigh;
  uniform float uRayleighHeight;
  uniform vec3 uMieScattering;
  uniform vec3 uMieExtinction;
  uniform float uMieHeight;
  uniform float uMieAnisotropy;
  uniform float uSunIntensity;
  uniform float uOpacity;

  varying vec3 vRelative;

  // Near and far hits of a ray with a sphere at the origin; none when the
  // far one is behind.
  vec2 hitSphere(vec3 origin, vec3 direction, float radius) {
    float b = dot(origin, direction);
    float c = dot(origin, origin) - radius * radius;
    float h = b * b - c;
    if (h < 0.0) return vec2(1e9, -1e9);
    h = sqrt(h);
    return vec2(-b - h, -b + h);
  }

  vec2 densityAt(vec3 point) {
    float height = length(point) - 1.0;
    return exp(-height / vec2(uRayleighHeight, uMieHeight));
  }

  void main() {
    #include <logdepthbuf_fragment>

    vec3 camera = uCameraPosition / uPlanetRadius;
    vec3 fragment = vRelative / uPlanetRadius;
    vec3 direction = normalize(fragment - camera);
    vec3 start;
    float rayLength;
    if (uInside) {
      start = camera;
      rayLength = distance(fragment, camera);
    } else {
      // Outside: the ray enters the air here, far from the camera.
      start = fragment;
      rayLength = max(hitSphere(start, direction, uTop).y, 0.0);
    }
    vec2 ground = hitSphere(start, direction, 1.0);
    if (ground.y > 0.0) rayLength = min(rayLength, max(ground.x, 0.0));

    vec3 sunDirection = normalize(uShadowSun.xyz);
    float cosAngle = dot(direction, sunDirection);
    float rayleighPhase = 3.0 / (16.0 * PI) * (1.0 + cosAngle * cosAngle);
    float g = uMieAnisotropy;
    float miePhase = 3.0 / (8.0 * PI) * ((1.0 - g * g) * (1.0 + cosAngle * cosAngle))
      / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * cosAngle, 1.5));

    float stepLength = rayLength / float(${VIEW_STEPS});
    vec2 depth = vec2(0.0);
    vec3 rayleighSum = vec3(0.0);
    vec3 mieSum = vec3(0.0);
    for (int i = 0; i < ${VIEW_STEPS}; i++) {
      vec3 point = start + direction * (float(i) + 0.5) * stepLength;
      vec2 density = densityAt(point) * stepLength;
      depth += density;

      // Night side: the planet is between the point and the Sun.
      if (hitSphere(point, sunDirection, 1.0).y > 0.0) continue;
      float lightLength = hitSphere(point, sunDirection, uTop).y;
      float lightStep = lightLength / float(${LIGHT_STEPS});
      vec2 lightDepth = vec2(0.0);
      for (int j = 0; j < ${LIGHT_STEPS}; j++) {
        lightDepth += densityAt(point + sunDirection * (float(j) + 0.5) * lightStep);
      }
      lightDepth *= lightStep;

      vec3 opticalDepth = uRayleigh * (depth.x + lightDepth.x)
        + uMieExtinction * (depth.y + lightDepth.y);
      vec3 light = exp(-opticalDepth);
      // Eclipses darken the air too.
      if (uShadowCount > 0) light *= getSunlight(point * uPlanetRadius, false);
      rayleighSum += density.x * light;
      mieSum += density.y * light;
    }

    vec3 color = uSunIntensity * (
      rayleighSum * uRayleigh * rayleighPhase + mieSum * uMieScattering * miePhase);
    vec3 transmittance = exp(-(uRayleigh * depth.x + uMieExtinction * depth.y));
    // Fading (the layer turned on or off): less light added, more of what
    // is behind let through.
    float through = dot(transmittance, vec3(1.0 / 3.0));
    gl_FragColor = vec4(color * uOpacity, mix(1.0, through, uOpacity));

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
