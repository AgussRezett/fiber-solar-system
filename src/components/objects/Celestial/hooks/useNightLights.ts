import { useCallback, useEffect, useMemo } from 'react';
import { Color, type Material, type Texture } from 'three';
import type { NightLightsVisual } from '../../../../visuals/celestialVisuals';
import { getShadowUniforms } from '../../../effects/shadows/shadowUniforms';
import {
  addNightLights,
  setNightLights,
  type NightLightsUniforms,
} from '../shaders/nightLights';

/**
 * Ref callback that adds a body's night lights to its surface material, if
 * it has any. A new level of detail of the map only changes a uniform: the
 * shader is not compiled again.
 */
export const useNightLights = (
  bodyId: string,
  visual: NightLightsVisual | undefined,
  map: Texture | null
) => {
  const uniforms = useMemo<NightLightsUniforms>(
    () => ({
      uNightLightsMap: { value: null },
      uNightLightsColor: { value: new Color() },
      // Kept up to date by ShadowSystem.
      uNightLightsSun: getShadowUniforms(bodyId).uShadowSun,
    }),
    [bodyId]
  );

  useEffect(() => {
    if (visual) setNightLights(uniforms, visual, map);
  }, [uniforms, visual, map]);

  const enabled = Boolean(visual && map);
  return useCallback(
    (material: Material | null) => {
      if (material && enabled) addNightLights(material, uniforms);
    },
    [uniforms, enabled]
  );
};
