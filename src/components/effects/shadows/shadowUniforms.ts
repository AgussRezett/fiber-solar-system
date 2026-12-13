import { Vector2, Vector3, Vector4, type Texture } from 'three';

/** Most bodies that can shadow one receiver at once. */
export const MAX_OCCLUDERS = 4;

/**
 * Shadow uniforms of one body, shared by every material drawn around its
 * centre (surface, clouds, rings). Positions are relative to the body's
 * centre, in scene axes and units: small numbers, precise in float32.
 */
export interface ShadowUniforms {
  /** Sun: xyz position, w radius. */
  uShadowSun: { value: Vector4 };
  /** Bodies between this one and the Sun: xyz centre, w radius. */
  uShadowOccluders: { value: Vector4[] };
  /** Colour of the sunlight bent into each occluder's shadow by its air. */
  uShadowGlows: { value: Vector3[] };
  uShadowCount: { value: number };
  /** The body's own radius: its rings are shadowed by it. */
  uShadowBodyRadius: { value: number };
  /** Rings that shadow the body: north pole and inner/outer radii. */
  uShadowRingNormal: { value: Vector3 };
  uShadowRingRadii: { value: Vector2 };
  uShadowRingOpacity: { value: number };
  /** The rings' texture: opacity in A. */
  uShadowRingAlpha: { value: Texture | null };
}

const createShadowUniforms = (): ShadowUniforms => ({
  uShadowSun: { value: new Vector4(0, 0, 0, 1) },
  uShadowOccluders: {
    value: Array.from({ length: MAX_OCCLUDERS }, () => new Vector4()),
  },
  uShadowGlows: {
    value: Array.from({ length: MAX_OCCLUDERS }, () => new Vector3()),
  },
  uShadowCount: { value: 0 },
  uShadowBodyRadius: { value: 0 },
  uShadowRingNormal: { value: new Vector3(0, 1, 0) },
  uShadowRingRadii: { value: new Vector2() },
  uShadowRingOpacity: { value: 0 },
  uShadowRingAlpha: { value: null },
});

/**
 * Per-body uniforms, outside React: the materials read them and
 * ShadowSystem writes them every frame.
 */
const uniformsByBody = new Map<string, ShadowUniforms>();

export const getShadowUniforms = (bodyId: string) => {
  let uniforms = uniformsByBody.get(bodyId);
  if (!uniforms) {
    uniforms = createShadowUniforms();
    uniformsByBody.set(bodyId, uniforms);
  }
  return uniforms;
};

export const getShadowedBodies = () => uniformsByBody.entries();

/** The rings' transparency, so they can shadow their planet. */
export const setRingShadow = (
  bodyId: string,
  alpha: Texture | null,
  innerRadius: number,
  outerRadius: number,
  opacity: number
) => {
  const uniforms = getShadowUniforms(bodyId);
  uniforms.uShadowRingAlpha.value = alpha;
  uniforms.uShadowRingRadii.value.set(innerRadius, outerRadius);
  uniforms.uShadowRingOpacity.value = alpha ? opacity : 0;
};
