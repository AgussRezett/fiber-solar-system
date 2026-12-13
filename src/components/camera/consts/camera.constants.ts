import { AU_UNITS, KILOPARSEC_UNITS } from '../../../consts/scales';

/**
 * Farthest the camera may get from the Sun: 35 kpc, where the whole Milky
 * Way (30 kpc across, with the Sun 8 kpc off its centre) is in view. The
 * camera's far plane must reach past it (see main.tsx).
 */
export const MAX_CAMERA_DISTANCE = 35 * KILOPARSEC_UNITS;
/**
 * The orbit zoom is exponential, and from a planet to the galaxy there are
 * ~10 orders of magnitude, most of them empty. Each stage multiplies the
 * zoom speed by up to 1 + `extra` over its range of distances (units), so
 * the steps grow as the view empties: a bit across the planets' orbits, and
 * a lot past the Kuiper belt (about ×2 the distance a wheel step), so the
 * stars start to shift (parallax) soon after leaving the planets behind.
 */
export const ZOOM_BOOST_STAGES = [
  { range: [1 * AU_UNITS, 30 * AU_UNITS], extra: 0.5 },
  { range: [100 * AU_UNITS, 3_000 * AU_UNITS], extra: 2.1 },
] as const;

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
export const LOOK_DAMPING = 12;
/**
 * After releasing the drag the view keeps turning a little and slows down
 * at this rate (1/s), like the orbit camera's glide.
 */
export const LOOK_INERTIA_DECAY = 6;
/**
 * Flight with inertia, as a ship: the velocity eases towards the keys'
 * direction at this rate while they are held (1/s)...
 */
export const MOVE_ACCELERATION = 4;
/** ...and glides to a stop at this one once released (1/s). */
export const MOVE_GLIDE = 1.8;
/**
 * Free camera wheel (without dragging): a push forward or back, in
 * multiples of the cruising speed per 100 px of wheel delta.
 */
export const WHEEL_PUSH = 0.8;
export const MAX_PITCH = Math.PI / 2 - 0.01;
export const DRAG_THRESHOLD = 5;
/** Wheel delta → exponent of the speed factor change (multiplicative). */
export const WHEEL_SPEED_SENSITIVITY = 0.001;

// Orbit camera (camera-controls)
export const ROTATE_SPEED = 1;
export const ZOOM_SPEED = 1.2;
/** Keyboard orbit (A/D, Q/E): turn rate at full speed (rad/s). */
export const ORBIT_KEY_ROTATE_SPEED = 1.2;
/**
 * Keyboard zoom (W/S): the distance changes by e^(this) per second, times
 * the zoom speed setting and the deep-space boost, like the wheel.
 */
export const ORBIT_KEY_ZOOM_SPEED = 1;
/** Keyboard roll (Z/C): turn rate around the line of sight (rad/s). */
export const ORBIT_KEY_ROLL_SPEED = 1.2;
/**
 * How fast the roll picks up speed and glides to a stop (1/s), like the
 * orbit's own easing.
 */
export const ORBIT_ROLL_EASING = 6;
/** Closest the orbit camera may get, in body radii. */
export const MIN_ORBIT_DISTANCE_IN_RADII = 1.2;
/** Seconds the camera takes to catch up with the pointer while dragging. */
export const ORBIT_DRAGGING_SMOOTH_TIME = 0.15;
/** Seconds the camera keeps gliding after releasing the pointer or a wheel step. */
export const ORBIT_SMOOTH_TIME = 0.35;
/** Automatic orbit: one full turn around the focused body every 150 s. */
export const AUTO_ORBIT_SPEED = (Math.PI * 2) / 150;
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
