import {
  Color,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  UnsignedByteType,
  WebGLRenderTarget,
  type Camera,
  type WebGLRenderer,
} from 'three';
import { LENS_SETTINGS } from './lensSettings';

/**
 * Layer of the objects drawn in the low-resolution pass (the Milky Way): the
 * main pass does not see them.
 */
export const LOW_RES_LAYER = 2;
/**
 * Resolution of the low-resolution pass, per CSS pixel. The galaxy is made
 * of soft overlapping blobs, each pixel covered ~100 times: at half the CSS
 * resolution and without MSAA it costs 16–64× less, and looks the same.
 */
const LOW_RES_SCALE = 0.5;

/** Matches lensDistortion.ts: p = q · (1 + k·r²) / (1 + k). */
const fragmentShader = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tLowRes;
  uniform float uLowResEnabled;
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
    vec2 sceneUv = 0.5 + fromCenter * scale;
    vec3 color = vec3(
      texture2D(tScene, 0.5 + fromCenter * scale * (1.0 + fringe)).r,
      texture2D(tScene, sceneUv).g,
      texture2D(tScene, 0.5 + fromCenter * scale * (1.0 - fringe)).b
    );
    // Light of the low-resolution pass, upscaled by the bilinear filter.
    if (uLowResEnabled > 0.5) color += texture2D(tLowRes, sceneUv).rgb;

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

/** Objects in the low-resolution pass call this while they are visible. */
let lowResRequested = false;
export const requestLowResPass = () => {
  lowResRequested = true;
};

/**
 * Renders the scene into an off-screen target, then draws it to the screen
 * through the lens shader (distortion, chromatic aberration, vignette) in a
 * single full-screen pass.
 */
export class LensPass {
  readonly target: WebGLRenderTarget;
  private readonly lowResTarget: WebGLRenderTarget;
  private readonly savedClearColor = new Color();
  private readonly quadScene = new Scene();
  private readonly quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly material: ShaderMaterial;

  constructor(renderer: WebGLRenderer) {
    // Half float keeps the HDR range (and smooth gradients in dark space)
    // until tone mapping; fall back to 8 bits where it cannot be rendered to.
    const canRenderFloat = renderer.extensions.has('EXT_color_buffer_float');
    const type = canRenderFloat ? HalfFloatType : UnsignedByteType;
    this.target = new WebGLRenderTarget(1, 1, { type, samples: MSAA_SAMPLES });
    this.lowResTarget = new WebGLRenderTarget(1, 1, {
      type,
      depthBuffer: false,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
    });

    this.material = new ShaderMaterial({
      uniforms: {
        tScene: { value: this.target.texture },
        tLowRes: { value: this.lowResTarget.texture },
        uLowResEnabled: { value: 0 },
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
    this.lowResTarget.setSize(
      Math.max(1, Math.round(width * LOW_RES_SCALE)),
      Math.max(1, Math.round(height * LOW_RES_SCALE))
    );
    this.material.uniforms.uAspect.value = width / height;
  }

  render(renderer: WebGLRenderer, scene: Scene, camera: Camera) {
    const lowRes = lowResRequested;
    lowResRequested = false;
    this.material.uniforms.uLowResEnabled.value = lowRes ? 1 : 0;
    if (lowRes) this.renderLowRes(renderer, scene, camera);

    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(this.quadScene, this.quadCamera);
  }

  /** Only the LOW_RES_LAYER objects, over black. */
  private renderLowRes(renderer: WebGLRenderer, scene: Scene, camera: Camera) {
    const { background } = scene;
    const layersMask = camera.layers.mask;
    const clearColor = renderer.getClearColor(this.savedClearColor);
    const clearAlpha = renderer.getClearAlpha();

    scene.background = null;
    camera.layers.set(LOW_RES_LAYER);
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(this.lowResTarget);
    renderer.clear();
    renderer.render(scene, camera);

    renderer.setClearColor(clearColor, clearAlpha);
    camera.layers.mask = layersMask;
    scene.background = background;
  }

  dispose() {
    this.target.dispose();
    this.lowResTarget.dispose();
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

/**
 * Where LOW_RES_LAYER objects should be drawn, and how many of their pixels
 * there are per CSS pixel. Without the lens pass they go in the main pass.
 */
export const getLowResPassInfo = (pixelRatio: number) =>
  activePass
    ? { layer: LOW_RES_LAYER, pixelsPerCssPixel: LOW_RES_SCALE }
    : { layer: 0, pixelsPerCssPixel: pixelRatio };
