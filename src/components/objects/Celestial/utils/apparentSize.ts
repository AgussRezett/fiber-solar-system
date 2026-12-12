import { MathUtils, PerspectiveCamera, type Camera } from 'three';

const FALLBACK_FOV_DEG = 50;

/** Below this on-screen size (px) overlays are fully visible. */
const OVERLAY_VISIBLE_BELOW_PX = 5;
/** Above this on-screen size (px) overlays are hidden. */
const OVERLAY_HIDDEN_ABOVE_PX = 25;
/** Below this on-screen diameter (px) an orbit is too small to draw. */
const ORBIT_HIDDEN_BELOW_PX = 10;
/** Above this on-screen diameter (px) an orbit is fully visible. */
const ORBIT_VISIBLE_ABOVE_PX = 30;

/** Size in pixels that an object of the given diameter occupies on screen. */
export const getApparentSizePx = (
  diameter: number,
  distance: number,
  camera: Camera,
  viewportHeightPx: number
) => {
  const fov =
    camera instanceof PerspectiveCamera ? camera.fov : FALLBACK_FOV_DEG;
  const halfFovTan = Math.tan(MathUtils.degToRad(fov) / 2);
  return (
    (diameter * viewportHeightPx) / (2 * Math.max(distance, 1e-6) * halfFovTan)
  );
};

/**
 * Opacity for an overlay (label, orbit line) of a body that appears this big:
 * fully visible while the body is a dot, hidden once it is a visible disc.
 */
export const getOverlayOpacityForSize = (sizePx: number) =>
  1 -
  MathUtils.clamp(
    (sizePx - OVERLAY_VISIBLE_BELOW_PX) /
      (OVERLAY_HIDDEN_ABOVE_PX - OVERLAY_VISIBLE_BELOW_PX),
    0,
    1
  );

/**
 * Opacity for an orbit line that spans this many pixels: hidden while it is a
 * blob around its parent (a moon's orbit seen from the outer planets),
 * visible once it opens up.
 */
export const getOrbitOpacityForSize = (sizePx: number) =>
  MathUtils.clamp(
    (sizePx - ORBIT_HIDDEN_BELOW_PX) /
      (ORBIT_VISIBLE_ABOVE_PX - ORBIT_HIDDEN_BELOW_PX),
    0,
    1
  );
