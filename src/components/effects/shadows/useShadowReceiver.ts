import { useCallback } from 'react';
import type { Material } from 'three';
import { receiveShadows } from './shadowShader';

/**
 * Ref callback for a lit material that should receive its body's shadows
 * (eclipses, rings). Stable per body, so it runs once per material.
 */
export const useShadowReceiver = (bodyId: string, selfShadow = false) =>
  useCallback(
    (material: Material | null) => {
      if (material) receiveShadows(material, bodyId, { selfShadow });
    },
    [bodyId, selfShadow]
  );
