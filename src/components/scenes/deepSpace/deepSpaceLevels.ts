import { MathUtils } from 'three';
import {
  AU_UNITS,
  KILOPARSEC_UNITS,
  PARSEC_UNITS,
} from '../../../consts/scales';

/**
 * How the view changes as the camera leaves the Solar System, like NASA Eyes:
 *
 * 1. Solar System: the sky is a photo (stars infinitely far away).
 * 2. Past ~1,500 AU, where no planet can be told apart any more, the real
 *    stars fade in as 3D points: from here on they shift with the camera.
 * 3. Past ~30 pc the photo and the stars fade out, and from ~100 pc the model
 *    of the Milky Way fades in over a black background.
 * 4. The zoom stops at MAX_CAMERA_DISTANCE (camera.constants.ts), with the
 *    whole galaxy in view.
 *
 * Every fade is a smoothstep over log(distance), so it tracks the zoom (which
 * is exponential) at an even pace.
 */
const STAR_FIELD_FADE_IN = [1_500 * AU_UNITS, 15_000 * AU_UNITS] as const;
const STARS_FADE_OUT = [30 * PARSEC_UNITS, 300 * PARSEC_UNITS] as const;
const GALAXY_FADE_IN = [100 * PARSEC_UNITS, 1 * KILOPARSEC_UNITS] as const;
/** The photo dims while the 3D stars take over, so these stand out. */
const SKY_DIMMED_BY_STAR_FIELD = 0.4;

const fadeIn = (distance: number, [from, to]: readonly [number, number]) =>
  MathUtils.smoothstep(
    Math.log(Math.max(distance, 1)),
    Math.log(from),
    Math.log(to)
  );

export interface DeepSpaceLevels {
  /** Brightness of the sky photo (0..1). */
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
  const starFieldIn = fadeIn(distanceFromSun, STAR_FIELD_FADE_IN);
  const starsOut = fadeIn(distanceFromSun, STARS_FADE_OUT);
  return {
    sky: (1 - SKY_DIMMED_BY_STAR_FIELD * starFieldIn) * (1 - starsOut),
    stars: starFieldIn * (1 - starsOut),
    galaxy: fadeIn(distanceFromSun, GALAXY_FADE_IN),
  };
};

/** True once the camera is so far out that the Solar System is a point. */
export const isBeyondSolarSystem = (distanceFromSun: number) =>
  distanceFromSun > STAR_FIELD_FADE_IN[0];

/** Starts loading the star catalogue a bit before it is needed. */
export const STAR_FIELD_PRELOAD_DISTANCE = STAR_FIELD_FADE_IN[0] / 10;
/** Builds the galaxy model a bit before it is needed. */
export const GALAXY_PRELOAD_DISTANCE = GALAXY_FADE_IN[0] / 10;
