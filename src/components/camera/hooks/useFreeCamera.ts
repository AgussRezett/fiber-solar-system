import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Quaternion, Vector3, type Camera } from 'three';
import { CAMERA_MODE } from '../../../types/cameraModes.type';
import { useCameraStore } from '../../../store/useCameraStore';
import { useCameraSettingsStore } from '../../../store/useCameraSettingsStore';
import { getRegisteredBodies } from '../../../store/bodyRegistry';
import { isTypingTarget } from '../../../utils/isTypingTarget';
import { flightInput } from '../flightInput';
import {
  LOOK_DAMPING,
  LOOK_INERTIA_DECAY,
  MAX_CAMERA_DISTANCE,
  MIN_MOVE_SPEED,
  MOVE_ACCELERATION,
  MOVE_GLIDE,
  WHEEL_PUSH,
  WHEEL_SPEED_SENSITIVITY,
} from '../consts/camera.constants';

interface DragState {
  x: number;
  y: number;
  /** True once the pointer moved past the drag threshold. */
  active: boolean;
}

const isFreeMode = () => useCameraStore.getState().mode === CAMERA_MODE.FREE;
const getSettings = () => useCameraSettingsStore.getState();

/** Below this (rad) the view has caught up with the mouse. */
const LOOK_EPSILON = 1e-5;
/** Below this (rad/s) the view has stopped turning after a drag. */
const LOOK_VELOCITY_EPSILON = 1e-3;
/** The turning speed on release is measured over this last stretch (ms). */
const FLICK_WINDOW_MS = 80;
/** Holding still this long (ms) before releasing means no coasting. */
const FLICK_MAX_PAUSE_MS = 50;
/** Fastest coasting turn (rad/s), so a wild flick does not spin the view. */
const MAX_LOOK_VELOCITY = 6;
/** Below this the camera has glided to a stop (fraction of the speed). */
const THROTTLE_EPSILON = 1e-3;
/** How quickly a speed change from the wheel takes effect (1/s). */
const SPEED_FACTOR_DAMPING = 8;

/** Turning speed of the look stick at full tilt (rad/s). */
const LOOK_STICK_SPEED = 1.6;
/** A finger drag turns this much more than a mouse drag of the same length. */
const TOUCH_LOOK_SCALE = 1.4;

/** Largest fraction of the distance to the nearest surface covered per frame. */
const MAX_STEP_FRACTION = 0.5;

/** Keys for each direction (layout-independent codes; arrows too). */
const KEYS = {
  right: ['KeyD', 'ArrowRight'],
  left: ['KeyA', 'ArrowLeft'],
  up: ['Space', 'KeyE'],
  down: ['ControlLeft', 'KeyQ'],
  back: ['KeyS', 'ArrowDown'],
  forward: ['KeyW', 'ArrowUp'],
  boost: ['ShiftLeft', 'ShiftRight'],
} as const;

const X_AXIS = new Vector3(1, 0, 0);
const Y_AXIS = new Vector3(0, 1, 0);
const yawTurn = new Quaternion();
const pitchTurn = new Quaternion();

const input = new Vector3();
const targetVelocity = new Vector3();
const forward = new Vector3();
const bodyPosition = new Vector3();

interface Turn {
  yaw: number;
  pitch: number;
}

/** Asks for a turn of the view (rad): owed until paid out, and counted. */
const addTurn = (pending: Turn, total: Turn, yaw: number, pitch: number) => {
  pending.yaw += yaw;
  pending.pitch += pitch;
  total.yaw += yaw;
  total.pitch += pitch;
};

/**
 * Turns the camera around its own axes: yaw around its up, then pitch
 * around its right. Never around the world's up: the camera may be upside
 * down or rolled (after going over a pole in orbit), and the drag must still
 * follow the screen. There is no pitch limit either, so nothing ever stops
 * the view or flips it.
 */
const turnCamera = (camera: Camera, yaw: number, pitch: number) => {
  yawTurn.setFromAxisAngle(Y_AXIS, yaw);
  pitchTurn.setFromAxisAngle(X_AXIS, pitch);
  camera.quaternion.multiply(yawTurn).multiply(pitchTurn);
};

/** Distance from `point` to the closest body surface, in scene units. */
const getDistanceToNearestSurface = (point: Vector3) => {
  let nearest = Infinity;
  for (const [, body] of getRegisteredBodies()) {
    body.object.getWorldPosition(bodyPosition);
    nearest = Math.min(nearest, point.distanceTo(bodyPosition) - body.radius);
  }
  return Math.max(nearest, 0);
};

/**
 * Fly camera: drag to look around (a finger drag on touch screens), WASD / arrows or the on-screen sticks (flightInput) to move,
 * Space-E / Ctrl-Q up and down, Shift to boost, wheel to push forward or
 * back, wheel while dragging to change speed. Escape enters this mode.
 *
 * It flies like a ship, with inertia: the velocity builds up while a key
 * is held, follows the view smoothly as it turns, and glides to a stop
 * when released. The view also eases after the mouse and keeps turning a
 * little after a drag. It turns around the camera's own axes, with no
 * pitch limit, so the drag follows the screen however the camera is rolled.
 *
 * At real scale a fixed speed is either useless near a moon or endless between
 * planets, so the speed is a fraction of the distance to the nearest surface:
 * it slows down when approaching a body and never goes through it.
 *
 * Listeners are bound once and read the stores at event time, so they never
 * hold stale values and never need to be re-bound.
 */
export const useFreeCamera = () => {
  const domElement = useThree((state) => state.gl.domElement);

  const pressedKeys = useRef(new Set<string>());
  const drag = useRef<DragState | null>(null);
  /**
   * Turn the view still owes the mouse (rad, around the camera's own axes:
   * yaw around its up, pitch around its right); it is paid out smoothly.
   */
  const pendingLook = useRef({ yaw: 0, pitch: 0 });
  /** All the turn asked for so far, to measure how fast it turned. */
  const lookTotal = useRef({ yaw: 0, pitch: 0 });
  /** Recent totals, to measure how fast the view turned on release. */
  const lookHistory = useRef<{ time: number; yaw: number; pitch: number }[]>(
    []
  );
  /** Turning speed (rad/s): carried on after releasing a drag. */
  const lookVelocity = useRef({ yaw: 0, pitch: 0 });
  /**
   * Velocity in world space, in multiples of the cruising speed (which
   * depends on the distance to the nearest surface).
   */
  const throttle = useRef(new Vector3());
  /** Wheel pushes since the last frame. */
  const pendingPush = useRef(0);
  const speedFactor = useRef(getSettings().speedFactor);
  const smoothSpeedFactor = useRef(getSettings().speedFactor);

  useEffect(
    () =>
      useCameraSettingsStore.subscribe((settings, previous) => {
        if (settings.speedFactor !== previous.speedFactor) {
          speedFactor.current = settings.speedFactor;
        }
      }),
    []
  );

  useEffect(() => {
    const keys = pressedKeys.current;

    const onKeyDown = (event: KeyboardEvent) => {
      // Typing in the HUD (search box, date) does not fly the camera.
      if (isTypingTarget(event.target)) return;
      keys.add(event.code);
      if (event.code === 'Escape') useCameraStore.getState().enterFreeMode();
    };
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.code);
    const onBlur = () => keys.clear();

    const onMouseDown = (event: MouseEvent) => {
      if (!isFreeMode() || event.button !== 0 || touchId !== null) return;

      drag.current = { x: event.clientX, y: event.clientY, active: false };
      // Grabbing the view stops it turning on its own.
      lookVelocity.current = { yaw: 0, pitch: 0 };
      lookHistory.current = [];
    };

    /** Released while still moving the mouse: the view coasts on. */
    const getReleaseVelocity = (now: number) => {
      const history = lookHistory.current.filter(
        (sample) => now - sample.time <= FLICK_WINDOW_MS
      );
      const first = history[0];
      const last = history[history.length - 1];
      if (!first || !last || now - last.time > FLICK_MAX_PAUSE_MS) {
        return { yaw: 0, pitch: 0 };
      }
      const seconds = Math.max((last.time - first.time) / 1000, 1 / 60);
      const yaw = (last.yaw - first.yaw) / seconds;
      const pitch = (last.pitch - first.pitch) / seconds;
      const scale = Math.min(1, MAX_LOOK_VELOCITY / Math.hypot(yaw, pitch));
      return { yaw: yaw * scale, pitch: pitch * scale };
    };

    // Event times, not the time they are handled: on a slow frame several
    // queue up and would all look simultaneous.
    const onMouseUp = (event: MouseEvent) => {
      if (touchId !== null) return;
      if (drag.current?.active) {
        lookVelocity.current = getReleaseVelocity(event.timeStamp);
      }
      lookHistory.current = [];
      drag.current = null;
    };

    /** Turns the view by a drag of (dx, dy) px at event time `time`. */
    const lookBy = (dx: number, dy: number, time: number, scale = 1) => {
      const sensitivity = getSettings().sensitivity * scale;
      const total = lookTotal.current;
      // The first sample is where the drag started.
      const history = lookHistory.current;
      if (history.length === 0) {
        history.push({ time: time - 1000 / 60, ...total });
      }
      addTurn(pendingLook.current, total, -dx * sensitivity, -dy * sensitivity);
      history.push({ time, ...total });
      while (history.length > 2 && time - history[0].time > FLICK_WINDOW_MS) {
        history.shift();
      }
    };

    const onMouseMove = (event: MouseEvent) => {
      const state = drag.current;
      if (!state || !isFreeMode() || touchId !== null) return;

      // Plain pointer positions, no pointer lock: right after locking,
      // browsers report bogus jumps of hundreds of px in movementX/Y, which
      // turned a slightly moving click into a sweep of the view.
      const dx = event.clientX - state.x;
      const dy = event.clientY - state.y;

      if (!state.active) {
        if (Math.hypot(dx, dy) < getSettings().dragThreshold) return;
        state.active = true;
      }
      lookBy(dx, dy, event.timeStamp);
      state.x = event.clientX;
      state.y = event.clientY;
    };

    // A finger dragged over the scene looks around too (no pointer lock).
    // The browser's compatibility mouse events are ignored meanwhile.
    let touchId: number | null = null;
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'touch' || !isFreeMode() || touchId !== null)
        return;
      touchId = event.pointerId;
      drag.current = { x: event.clientX, y: event.clientY, active: false };
      lookVelocity.current = { yaw: 0, pitch: 0 };
      lookHistory.current = [];
    };
    const onPointerMove = (event: PointerEvent) => {
      const state = drag.current;
      if (event.pointerId !== touchId || !state || !isFreeMode()) return;
      const dx = event.clientX - state.x;
      const dy = event.clientY - state.y;
      if (!state.active) {
        if (Math.hypot(dx, dy) < getSettings().dragThreshold) return;
        state.active = true;
      }
      lookBy(dx, dy, event.timeStamp, TOUCH_LOOK_SCALE);
      state.x = event.clientX;
      state.y = event.clientY;
    };
    const onPointerUp = (event: PointerEvent) => {
      if (event.pointerId !== touchId) return;
      if (drag.current?.active) {
        lookVelocity.current = getReleaseVelocity(event.timeStamp);
      }
      lookHistory.current = [];
      drag.current = null;
      touchId = null;
    };

    const onWheel = (event: WheelEvent) => {
      if (!isFreeMode()) return;

      // While dragging, the wheel sets the speed...
      if (drag.current?.active) {
        const { minSpeedFactor, maxSpeedFactor } = getSettings();
        speedFactor.current = MathUtils.clamp(
          speedFactor.current *
            Math.exp(-event.deltaY * WHEEL_SPEED_SENSITIVITY),
          minSpeedFactor,
          maxSpeedFactor
        );
        return;
      }
      // ...otherwise it pushes the camera forward or back.
      pendingPush.current -= (event.deltaY / 100) * WHEEL_PUSH;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('wheel', onWheel, { passive: true });
    domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('wheel', onWheel);
    };
  }, [domElement]);

  /**
   * Pays out the turn owed to the mouse smoothly, and lets the view coast
   * after a drag.
   */
  const updateLook = (camera: Camera, delta: number) => {
    const pending = pendingLook.current;
    const velocity = lookVelocity.current;
    if (
      !drag.current &&
      Math.hypot(velocity.yaw, velocity.pitch) > LOOK_VELOCITY_EPSILON
    ) {
      // Released while turning: keep turning, slower and slower.
      // Exact for an exponential slowdown, so it coasts as far at any
      // frame rate.
      const decay = Math.exp(-LOOK_INERTIA_DECAY * delta);
      const travel = (1 - decay) / LOOK_INERTIA_DECAY;
      addTurn(
        pending,
        lookTotal.current,
        velocity.yaw * travel,
        velocity.pitch * travel
      );
      velocity.yaw *= decay;
      velocity.pitch *= decay;
    } else if (!drag.current) {
      velocity.yaw = 0;
      velocity.pitch = 0;
    }

    if (Math.hypot(pending.yaw, pending.pitch) < LOOK_EPSILON) {
      pending.yaw = 0;
      pending.pitch = 0;
      return;
    }
    // A share of what is owed each frame: the same easing as damp().
    const share = 1 - Math.exp(-LOOK_DAMPING * delta);
    turnCamera(camera, pending.yaw * share, pending.pitch * share);
    pending.yaw -= pending.yaw * share;
    pending.pitch -= pending.pitch * share;
  };

  useFrame((state, delta) => {
    if (!isFreeMode()) {
      // Another mode took the camera: no leftover motion when coming back.
      pendingLook.current = { yaw: 0, pitch: 0 };
      lookVelocity.current = { yaw: 0, pitch: 0 };
      throttle.current.set(0, 0, 0);
      pendingPush.current = 0;
      return;
    }

    const { camera } = state;
    // The look stick turns at a rate (squared, for fine aiming near the
    // centre), on top of any drag.
    const stick = flightInput.look;
    if (stick.x !== 0 || stick.y !== 0) {
      const turn = LOOK_STICK_SPEED * delta;
      addTurn(
        pendingLook.current,
        lookTotal.current,
        -stick.x * Math.abs(stick.x) * turn,
        stick.y * Math.abs(stick.y) * turn
      );
      lookVelocity.current = { yaw: 0, pitch: 0 };
    }
    updateLook(camera, delta);

    const keys = pressedKeys.current;
    const held = (codes: readonly string[]) =>
      codes.some((code) => keys.has(code)) ? 1 : 0;
    const { fastMultiplier } = getSettings();

    // Where the keys and the stick want to go, in multiples of the cruising
    // speed. The stick is analog: half tilt, half speed.
    input.set(
      held(KEYS.right) - held(KEYS.left) + flightInput.move.x,
      held(KEYS.up) - held(KEYS.down) + flightInput.vertical,
      held(KEYS.back) - held(KEYS.forward) - flightInput.move.y
    );
    const steering = input.lengthSq() > 0;
    targetVelocity.set(0, 0, 0);
    if (steering) {
      const boost = held(KEYS.boost) || flightInput.boost ? fastMultiplier : 1;
      targetVelocity
        .copy(input)
        .clampLength(0, 1)
        .applyQuaternion(camera.quaternion)
        .multiplyScalar(boost);
    }

    // Build up speed while steering, glide to a stop when released.
    const velocity = throttle.current;
    velocity.lerp(
      targetVelocity,
      1 - Math.exp(-(steering ? MOVE_ACCELERATION : MOVE_GLIDE) * delta)
    );
    if (pendingPush.current !== 0) {
      forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
      velocity
        .addScaledVector(forward, pendingPush.current)
        .clampLength(0, fastMultiplier);
      pendingPush.current = 0;
    }
    const throttleAmount = velocity.length();
    if (throttleAmount < THROTTLE_EPSILON) {
      velocity.set(0, 0, 0);
      return;
    }

    smoothSpeedFactor.current = MathUtils.damp(
      smoothSpeedFactor.current,
      speedFactor.current,
      SPEED_FACTOR_DAMPING,
      delta
    );
    const distance = getDistanceToNearestSurface(camera.position);
    const cruisingSpeed = Math.max(
      distance * smoothSpeedFactor.current,
      MIN_MOVE_SPEED
    );
    // A long frame (or a high factor) must not jump through a surface.
    const step = Math.min(
      throttleAmount * cruisingSpeed * delta,
      Math.max(distance * MAX_STEP_FRACTION, MIN_MOVE_SPEED * delta)
    );

    camera.position
      .addScaledVector(velocity, step / throttleAmount)
      .clampLength(0, MAX_CAMERA_DISTANCE);
  });
};
