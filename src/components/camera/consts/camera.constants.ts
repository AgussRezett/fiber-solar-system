// Free camera
export const BASE_MOVE_SPEED = 600;
export const FAST_MULTIPLIER = 6;
export const SENSITIVITY = 0.004;
export const MAX_PITCH = Math.PI / 2 - 0.01;
export const MIN_SPEED = 10;
export const MAX_SPEED = 5_000;
export const DRAG_THRESHOLD = 5;
export const WHEEL_SPEED_STEP = 0.1;

// Orbit camera
export const ROTATE_SPEED = 3;
export const ZOOM_SPEED = 1.2;
/** Closest the orbit camera may get, in body radii. */
export const MIN_ORBIT_DISTANCE_IN_RADII = 1.2;

// Transitions
export const TRANSITION_SPEED = 1.5;
/** Fraction of the viewport height the body occupies when arriving. */
export const BODY_SCREEN_FRACTION = 0.4;

/** Runs before drei's controls update (-1) so the target is already up to date. */
export const ORBIT_FOLLOW_FRAME_PRIORITY = -2;
