import type { ShaderMaterial, Texture } from 'three';
import { SHADOW_FUNCTIONS } from '../../../effects/shadows/shadowShader';

/** Position relative to the planet's centre (no translation): precise. */
export const ringVertexShader = /* glsl */ `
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
 * Rings are a layer of icy particles, not a matte sheet:
 *
 * - Seen from the sunlit face they follow the Lommel–Seeliger law,
 *   μ0 / (μ0 + μ) (μ0, μ: cosines of the Sun and the view from the ring's
 *   normal), as particle layers do, so they stay bright with the Sun low
 *   over them, where Lambert's μ0 alone would black them out.
 * - From the dark face only the light that gets through shows: the thin
 *   parts (C ring, Cassini division) glow, the dense B ring stays dark.
 *
 * Plus the planet's shadow (getSunlight), and smooth alpha: no alpha test,
 * whose on/off texels flickered on thin rings.
 */
export const ringFragmentShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  ${SHADOW_FUNCTIONS}

  uniform sampler2D uRingMap;
  uniform vec3 uCameraPosition;
  uniform float uBrightness;
  uniform float uAmbient;
  uniform vec2 uRadii;

  varying vec3 vRelative;

  void main() {
    #include <logdepthbuf_fragment>

    // Exact radius per fragment: the mesh is a polygon, and narrow rings
    // would follow its straight edges with an interpolated coordinate.
    float u = (length(vRelative) - uRadii.x) / (uRadii.y - uRadii.x);
    vec4 ring = texture2D(uRingMap, vec2(u, 0.5));
    if (ring.a < 0.002) discard;

    vec3 normal = normalize(uShadowRingNormal);
    vec3 toSun = normalize(uShadowSun.xyz - vRelative);
    vec3 toCamera = normalize(uCameraPosition - vRelative);
    float sunCosine = dot(normal, toSun);
    float viewCosine = dot(normal, toCamera);
    float incidence = abs(sunCosine);
    float emission = max(abs(viewCosine), 0.02);
    // 2·μ0/(μ0+μ): 1 with Sun and camera straight overhead.
    float scattered = 2.0 * incidence / (incidence + emission);
    bool sunlitFace = sunCosine * viewCosine > 0.0;
    // The dark face: light diffused through the gaps between particles.
    // Both kept above a floor: with the Sun a few degrees over the rings
    // (as around an equinox) the physical values are near black, and the
    // rings would vanish from most viewpoints.
    float lit = 0.35 + 0.65 * scattered;
    float through = mix(0.2, 1.2, 1.0 - ring.a);
    float light = sunlitFace ? lit : lit * through;

    vec3 sunlight = getSunlight(vRelative, true);
    vec3 color = ring.rgb * (uBrightness * light * sunlight + uAmbient);
    gl_FragColor = vec4(color, ring.a);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Hands the strip to the material. Plain mipmaps, no anisotropic filtering:
 * the strip only varies along the radius, so the isotropic footprint is
 * already exact, while anisotropy (which picks the mip from the narrow axis,
 * here zero) sampled level 0 and broke thin rings into dots from afar.
 */
export const applyRingMap = (material: ShaderMaterial, map: Texture) => {
  material.uniforms.uRingMap.value = map;
};
