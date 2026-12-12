/**
 * Screen-space lens look: the centre of the screen draws the eye and the edges
 * fall off. Every value ramps smoothly from the centre outwards.
 */
export const LENS_SETTINGS = {
  enabled: true,
  /**
   * Barrel distortion. 0 = none. The corners stay in place and the centre is
   * magnified by (1 + distortion), so nothing is cropped.
   */
  distortion: 0.06,
  /** Colour fringing towards the edges (fraction of the radius at a corner). */
  chromaticAberration: 0.002,
  /** How dark the corners get (0..1). */
  vignetteStrength: 0.55,
  /** Radius (0 = centre, 1 = corner) where the vignette starts / is complete. */
  vignetteStart: 0.4,
  vignetteEnd: 1.1,
};

/** Distortion actually applied (0 when the effect is off). */
export const getActiveDistortion = () =>
  LENS_SETTINGS.enabled ? LENS_SETTINGS.distortion : 0;
