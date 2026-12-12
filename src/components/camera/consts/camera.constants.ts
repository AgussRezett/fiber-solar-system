import { KM_TO_UNITS } from '../../../consts/scales';

/**
 * Farthest the camera may get from the Sun, in scene units: ~134 AU, past the
 * heliopause, where the whole Solar System is already a point. Without a
 * limit the zoom runs off to infinity, past the sky sphere and the far plane,
 * and the screen goes black.
 */
export const MAX_CAMERA_DISTANCE = 2e10 * KM_TO_UNITS;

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
/** How fast the view catches up with the mouse while looking around (1/s). */
export const LOOK_DAMPING = 18;
export const MAX_PITCH = Math.PI / 2 - 0.01;
export const DRAG_THRESHOLD = 5;
/** Wheel delta → exponent of the speed factor change (multiplicative). */
export const WHEEL_SPEED_SENSITIVITY = 0.001;

// Orbit camera (camera-controls)
export const ROTATE_SPEED = 1;
export const ZOOM_SPEED = 1.2;
/** Closest the orbit camera may get, in body radii. */
export const MIN_ORBIT_DISTANCE_IN_RADII = 1.2;
/** Seconds the camera takes to catch up with the pointer while dragging. */
export const ORBIT_DRAGGING_SMOOTH_TIME = 0.15;
/** Seconds the camera keeps gliding after releasing the pointer or a wheel step. */
export const ORBIT_SMOOTH_TIME = 0.35;
/** Automatic orbit: one full turn around the focused body every 90 s. */
export const AUTO_ORBIT_SPEED = (Math.PI * 2) / 90;
/** How fast the automatic orbit eases in and out (1/s). */
export const AUTO_ORBIT_EASING = 1.5;

// Transitions
export const TRANSITION_SPEED = 1.5;
/** Fraction of the viewport height the body occupies when arriving. */
export const BODY_SCREEN_FRACTION = 0.4;
/**
 * Largest Sun–body–camera angle on arrival (rad). 0 would show a full, flat
 * disc; 45° keeps a sliver of terminator, which shows the relief.
 */
export const MAX_ARRIVAL_PHASE_ANGLE = Math.PI / 4;

/**
 * Both run after the bodies move (-3), so the camera is placed against the
 * body's position of the same frame. The transition goes first: on its last
 * frame it hands over to the orbit controls, which take over in that same
 * frame. Otherwise a fast-moving body (a high time rate) would travel one
 * frame's worth between the two and the framing would be off.
 */
export const CAMERA_TRANSITION_FRAME_PRIORITY = -2;
export const ORBIT_CONTROLS_FRAME_PRIORITY = -1;
