import { MathUtils, PerspectiveCamera, type Camera } from 'three';

const FALLBACK_FOV_DEG = 50;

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
