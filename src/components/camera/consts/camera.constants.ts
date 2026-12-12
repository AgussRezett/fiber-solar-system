// Free camera. Speed is relative to the distance to the nearest surface, so
// the same keys cross the Solar System or skim a moon.
/** Fraction of the distance to the nearest surface travelled per second. */
export const SPEED_FACTOR = 0.5;
export const MIN_SPEED_FACTOR = 0.02;
export const MAX_SPEED_FACTOR = 5;
/** Floor in scene units per second (1 unit = 1,000 km), so the camera never stalls. */
export const MIN_MOVE_SPEED = 0.001;
export const FAST_MULTIPLIER = 6;
export const SENSITIVITY = 0.004;
export const MAX_PITCH = Math.PI / 2 - 0.01;
export const DRAG_THRESHOLD = 5;
/** Wheel delta → exponent of the speed factor change (multiplicative). */
export const WHEEL_SPEED_SENSITIVITY = 0.001;

// Orbit camera
export const ROTATE_SPEED = 3;
export const ZOOM_SPEED = 1.2;
/** Closest the orbit camera may get, in body radii. */
export const MIN_ORBIT_DISTANCE_IN_RADII = 1.2;

// Transitions
export const TRANSITION_SPEED = 1.5;
/** Fraction of the viewport height the body occupies when arriving. */
export const BODY_SCREEN_FRACTION = 0.4;
/**
 * Largest Sun–body–camera angle on arrival (rad). 0 would show a full, flat
 * disc; 45° keeps a sliver of terminator, which shows the relief.
 */
export const MAX_ARRIVAL_PHASE_ANGLE = Math.PI / 4;

/** Runs before drei's controls update (-1) so the target is already up to date. */
export const ORBIT_FOLLOW_FRAME_PRIORITY = -2;
