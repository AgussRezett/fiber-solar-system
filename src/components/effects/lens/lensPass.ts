import {
  HalfFloatType,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  WebGLRenderTarget,
  type Camera,
  type Object3D,
  type WebGLRenderer,
} from 'three';
import { LENS_SETTINGS } from './lensSettings';

/** Matches lensDistortion.ts: p = q · (1 + k·r²) / (1 + k). */
const fragmentShader = /* glsl */ `
  uniform sampler2D tScene;
  uniform float uAspect;
  uniform float uDistortion;
  uniform float uChromaticAberration;
  uniform float uVignetteStrength;
  uniform float uVignetteStart;
  uniform float uVignetteEnd;

  varying vec2 vUv;

  void main() {
    vec2 fromCenter = vUv - 0.5;
    vec2 lens = fromCenter * 2.0;
    lens.x *= uAspect;
    // 0 at the centre, 1 at the corners.
    float r2 = dot(lens, lens) / (uAspect * uAspect + 1.0);

    float scale = (1.0 + uDistortion * r2) / (1.0 + uDistortion);
    float fringe = uChromaticAberration * r2;
    vec3 color = vec3(
      texture2D(tScene, 0.5 + fromCenter * scale * (1.0 + fringe)).r,
      texture2D(tScene, 0.5 + fromCenter * scale).g,
      texture2D(tScene, 0.5 + fromCenter * scale * (1.0 - fringe)).b
    );

    float vignette = smoothstep(uVignetteStart, uVignetteEnd, sqrt(r2));
    color *= 1.0 - uVignetteStrength * vignette;

    gl_FragColor = vec4(color, 1.0);
    // The scene is rendered linear and untouched into the target; tone
    // mapping and the output colour space are applied here, once.
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const MSAA_SAMPLES = 4;

/**
 * Renders the scene into an off-screen target, then draws it to the screen
 * through the lens shader (distortion, chromatic aberration, vignette) in a
 * single full-screen pass.
 */
export class LensPass {
  readonly target: WebGLRenderTarget;
  private readonly quadScene = new Scene();
  private readonly quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly material: ShaderMaterial;

  constructor(renderer: WebGLRenderer) {
    // Half float keeps the HDR range (and smooth gradients in dark space)
    // until tone mapping; fall back to 8 bits where it cannot be rendered to.
    const canRenderFloat = renderer.extensions.has('EXT_color_buffer_float');
    this.target = new WebGLRenderTarget(1, 1, {
      type: canRenderFloat ? HalfFloatType : UnsignedByteType,
      samples: MSAA_SAMPLES,
    });

    this.material = new ShaderMaterial({
      uniforms: {
        tScene: { value: this.target.texture },
        uAspect: { value: 1 },
        uDistortion: { value: LENS_SETTINGS.distortion },
        uChromaticAberration: { value: LENS_SETTINGS.chromaticAberration },
        uVignetteStrength: { value: LENS_SETTINGS.vignetteStrength },
        uVignetteStart: { value: LENS_SETTINGS.vignetteStart },
        uVignetteEnd: { value: LENS_SETTINGS.vignetteEnd },
      },
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
    });

    const quad = new Mesh(new PlaneGeometry(2, 2), this.material);
    quad.frustumCulled = false;
    this.quadScene.add(quad);
  }

  setSize(width: number, height: number, pixelRatio: number) {
    this.target.setSize(
      Math.round(width * pixelRatio),
      Math.round(height * pixelRatio)
    );
    this.material.uniforms.uAspect.value = width / height;
  }

  render(renderer: WebGLRenderer, scene: Object3D, camera: Camera) {
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(this.quadScene, this.quadCamera);
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
    this.quadScene.traverse((object) => {
      if (object instanceof Mesh) object.geometry.dispose();
    });
  }
}

let activePass: LensPass | null = null;

export const setActiveLensPass = (pass: LensPass | null) => {
  activePass = pass;
};

/**
 * Target the scene is rendered into (null = the screen). Shaders depend on
 * it (tone mapping is applied only on the screen), so the warm-up compiles
 * them for this target.
 */
export const getSceneRenderTarget = () => activePass?.target ?? null;
