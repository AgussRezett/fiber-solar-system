/**
 * Barrel distortion shared by the shader and the CPU, so that HTML labels
 * and pointer picking line up with the distorted image.
 *
 * Works in "lens space": NDC with x scaled by the aspect ratio, so the effect
 * is round. With r² normalised to 1 at the corners, a pixel at screen
 * position q shows the undistorted scene at
 *
 *   p = q · (1 + k·r²) / (1 + k)
 *
 * (see lensPass.ts). Corners map to themselves; the centre is magnified.
 */

export interface Point2 {
  x: number;
  y: number;
}

const NEWTON_ITERATIONS = 4;

const cornerRadiusSq = (aspect: number) => aspect * aspect + 1;

/** Screen NDC → scene NDC: where the image at this pixel comes from. */
export const screenToScene = (
  screen: Point2,
  aspect: number,
  k: number,
  out: Point2
) => {
  const qx = screen.x * aspect;
  const r2 = (qx * qx + screen.y * screen.y) / cornerRadiusSq(aspect);
  const scale = (1 + k * r2) / (1 + k);
  out.x = screen.x * scale;
  out.y = screen.y * scale;
  return out;
};

/** Scene NDC → screen NDC: where a projected point ends up on screen. */
export const sceneToScreen = (
  scene: Point2,
  aspect: number,
  k: number,
  out: Point2
) => {
  const px = scene.x * aspect;
  const rho = Math.hypot(px, scene.y);
  if (k === 0 || rho === 0) {
    out.x = scene.x;
    out.y = scene.y;
    return out;
  }

  // Solve t · (1 + k·t²/R²) / (1 + k) = rho for the screen radius t.
  const radiusSq = cornerRadiusSq(aspect);
  const target = rho * (1 + k);
  let t = rho;
  for (let i = 0; i < NEWTON_ITERATIONS; i++) {
    const value = t + (k * t * t * t) / radiusSq - target;
    const slope = 1 + (3 * k * t * t) / radiusSq;
    t -= value / slope;
  }

  const factor = t / rho;
  out.x = scene.x * factor;
  out.y = scene.y * factor;
  return out;
};
