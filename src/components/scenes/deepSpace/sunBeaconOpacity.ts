import { MathUtils } from 'three';

/** The beacon shows while the Sun's disc is smaller than this (px)... */
const HIDDEN_ABOVE_PX = 5;
/** ...and is fully on once the disc is below this. */
const VISIBLE_BELOW_PX = 1.5;

/**
 * Opacity of the Sun's beacon (the Sun as a bright point) for a disc this big
 * on screen, in px. The Sun's glow fades out as the beacon takes over.
 */
export const getSunBeaconOpacity = (discPx: number) =>
  1 - MathUtils.smoothstep(discPx, VISIBLE_BELOW_PX, HIDDEN_ABOVE_PX);
