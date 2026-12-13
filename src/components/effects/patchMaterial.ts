import type {
  Material,
  WebGLProgramParametersWithUniforms,
  WebGLRenderer,
} from 'three';

type ShaderPatch = (
  shader: WebGLProgramParametersWithUniforms,
  renderer: WebGLRenderer
) => void;

/**
 * Adds a change to a built-in material's shader (Phong, Standard), on top
 * of the ones it already has: eclipses, night lights... `key` names the
 * shader code the change adds, so materials with the same changes share
 * one program (each with its own uniforms). A change is added only once.
 */
export const patchMaterial = (
  material: Material,
  key: string,
  patch: ShaderPatch
) => {
  const keys: string[] = material.userData.shaderPatches ?? [];
  if (keys.includes(key)) return;
  const nextKeys = [...keys, key];
  material.userData.shaderPatches = nextKeys;

  const previous = material.onBeforeCompile.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer);
    patch(shader, renderer);
  };
  material.customProgramCacheKey = () => nextKeys.join('+');
  material.needsUpdate = true;
};
