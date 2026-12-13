import { MathUtils } from 'three';
import { AU_UNITS, PARSEC_UNITS } from '../../../consts/scales';

/**
 * How the view changes as the camera leaves the Solar System, like NASA Eyes:
 *
 * 1. Solar System: the real stars are 3D points, over the diffuse glow of
 *    the Milky Way (a photo without stars). From so close they barely move.
 * 2. Past ~1,500 AU no planet can be told apart any more; the stars, the
 *    same points, start to shift with the camera (parallax).
 * 3. Past ~30 pc the glow and the stars fade out, and from ~100 pc the model
 *    of the Milky Way fades in over a black background (both distances
 *    times STAR_DISTANCE_SCALE).
 * 4. The zoom stops at MAX_CAMERA_DISTANCE (camera.constants.ts), with the
 *    whole galaxy in view.
 *
 * Every fade is a smoothstep over log(distance), so it tracks the zoom (which
 * is exponential) at an even pace.
 */
const SOLAR_SYSTEM_RADIUS = 1_500 * AU_UNITS;

/**
 * Distance of the stars relative to the real one: 1 places them where they
 * are (Proxima Centauri at 1.3 pc), 0.1 ten times closer, so their parallax
 * shows that much sooner on the way out. Their brightness is worked out at
 * that distance too, so the sky seen from the Solar System stays the same,
 * and the fades below move with them. The Milky Way model keeps its real
 * size.
 */
export const STAR_DISTANCE_SCALE = 1;
/** One parsec of the star field, in scene units. */
export const STAR_PARSEC_UNITS = PARSEC_UNITS * STAR_DISTANCE_SCALE;

const STARS_FADE_OUT = [
  30 * STAR_PARSEC_UNITS,
  300 * STAR_PARSEC_UNITS,
] as const;
const GALAXY_FADE_IN = [
  100 * STAR_PARSEC_UNITS,
  1_000 * STAR_PARSEC_UNITS,
] as const;

const fadeIn = (distance: number, [from, to]: readonly [number, number]) =>
  MathUtils.smoothstep(
    Math.log(Math.max(distance, 1)),
    Math.log(from),
    Math.log(to)
  );

export interface DeepSpaceLevels {
  /** Brightness of the Milky Way glow behind the stars (0..1). */
  sky: number;
  /** Opacity of the 3D star field (0..1). */
  stars: number;
  /** Opacity of the Milky Way model (0..1). */
  galaxy: number;
}

/** Levels for a camera at this distance from the Sun (scene units). */
export const getDeepSpaceLevels = (
  distanceFromSun: number
): DeepSpaceLevels => {
  const starsOut = fadeIn(distanceFromSun, STARS_FADE_OUT);
  return {
    sky: 1 - starsOut,
    stars: 1 - starsOut,
    galaxy: fadeIn(distanceFromSun, GALAXY_FADE_IN),
  };
};

/** True once the camera is so far out that the Solar System is a point. */
export const isBeyondSolarSystem = (distanceFromSun: number) =>
  distanceFromSun > SOLAR_SYSTEM_RADIUS;

/** Loads the galaxy texture a bit before it is needed. */
export const GALAXY_PRELOAD_DISTANCE = GALAXY_FADE_IN[0] / 10;
