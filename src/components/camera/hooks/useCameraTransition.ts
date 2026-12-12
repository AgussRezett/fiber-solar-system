import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  MathUtils,
  Matrix4,
  PerspectiveCamera,
  Quaternion,
  Vector3,
  type Camera,
} from 'three';
import { CAMERA_MODE } from '../../../types/cameraModes.type';
import { useCameraStore } from '../../../store/useCameraStore';
import { useCameraSettingsStore } from '../../../store/useCameraSettingsStore';
import { getRegisteredBody } from '../../../store/bodyRegistry';
import { SUN_ID } from '../../../data/celestialBodies';
import {
  BODY_SCREEN_FRACTION,
  CAMERA_TRANSITION_FRAME_PRIORITY,
  MAX_ARRIVAL_PHASE_ANGLE,
} from '../consts/camera.constants';

interface Transition {
  startQuaternion: Quaternion;
  /** Unit vector from the target to the camera when the transition starts. */
  startDirection: Vector3;
  /** Rotation that takes startDirection to the arrival direction. */
  swing: Quaternion;
  startDistance: number;
  endDistance: number;
  /** Multiplies the base duration: long trips take a little longer. */
  durationScale: number;
}

const targetPosition = new Vector3();
const sunPosition = new Vector3();
const direction = new Vector3();
const partialSwing = new Quaternion();
const endQuaternion = new Quaternion();
const lookAtMatrix = new Matrix4();
const IDENTITY = new Quaternion();

/**
 * Rotation that brings `from` (unit vector, target → camera) within
 * MAX_ARRIVAL_PHASE_ANGLE of the Sun as seen from the target, so the camera
 * arrives on the lit side. Identity if it already is, or for the Sun itself.
 */
const getArrivalSwing = (from: Vector3, targetId: string | null) => {
  const sun = getRegisteredBody(SUN_ID);
  if (!sun || targetId === SUN_ID) return new Quaternion();

  sun.object.getWorldPosition(sunPosition);
  const toSun = sunPosition.sub(targetPosition);
  if (toSun.lengthSq() === 0) return new Quaternion();
  toSun.normalize();

  const phaseAngle = from.angleTo(toSun);
  if (phaseAngle <= MAX_ARRIVAL_PHASE_ANGLE) return new Quaternion();

  // setFromUnitVectors also handles the camera being exactly behind the body.
  const fullSwing = new Quaternion().setFromUnitVectors(from, toSun);
  const fraction = (phaseAngle - MAX_ARRIVAL_PHASE_ANGLE) / phaseAngle;
  return new Quaternion().slerpQuaternions(IDENTITY, fullSwing, fraction);
};

/** Distance at which a sphere of `radius` fills BODY_SCREEN_FRACTION of the view. */
const getFramingDistance = (radius: number, camera: Camera) => {
  const fov = camera instanceof PerspectiveCamera ? camera.fov : 50;
  const halfFovTan = Math.tan(MathUtils.degToRad(fov) / 2);
  return radius / halfFovTan / BODY_SCREEN_FRACTION;
};

/** Caps the step after a long frame (background tab, slow device) so the
 * transition is still visible instead of finishing in a single jump. */
const MAX_FRAME_DELTA = 1 / 30;

/** Extra duration per e-fold of distance change (Sun → Neptune ≈ 10 e-folds). */
const DURATION_PER_LOG_DISTANCE = 0.1;
const MAX_DURATION_SCALE = 2.5;
/** Share of the transition spent turning towards the target. */
const TURN_FRACTION = 0.3;

const smoothstep = (t: number) => t * t * (3 - 2 * t);

/**
 * Flies to the focused body. The distance is interpolated geometrically
 * (d0 · (d1/d0)^t), so every moment shrinks it by the same ratio: a trip from
 * the Sun to a moon of Neptune spans ~6 orders of magnitude and a linear lerp
 * would spend almost all of it crawling through empty space at full speed and
 * then snap at the end. The camera turns towards the target early, while it
 * is still far away, and swings around it on the way in so it arrives on the
 * side lit by the Sun.
 */
export const useCameraTransition = () => {
  const camera = useThree((state) => state.camera);
  const mode = useCameraStore((state) => state.mode);
  const focusTargetId = useCameraStore((state) => state.focusTargetId);
  const setMode = useCameraStore((state) => state.setMode);
  const transitionSpeed = useCameraSettingsStore(
    (state) => state.transitionSpeed
  );

  const transitionRef = useRef<Transition | null>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    const target = getRegisteredBody(focusTargetId);
    if (mode !== CAMERA_MODE.TRANSITION || !target) return;

    target.object.getWorldPosition(targetPosition);
    const startDirection = camera.position.clone().sub(targetPosition);
    const endDistance = getFramingDistance(target.radius, camera);
    // Starting inside (or at the centre of) the target: leave from its surface.
    const startDistance = Math.max(startDirection.length(), target.radius);
    if (startDirection.lengthSq() === 0) startDirection.set(0, 0, 1);
    startDirection.normalize();

    transitionRef.current = {
      startQuaternion: camera.quaternion.clone(),
      startDirection,
      swing: getArrivalSwing(startDirection, focusTargetId),
      startDistance,
      endDistance,
      durationScale: MathUtils.clamp(
        1 +
          Math.abs(Math.log(startDistance / endDistance)) *
            DURATION_PER_LOG_DISTANCE,
        1,
        MAX_DURATION_SCALE
      ),
    };
    progressRef.current = 0;
  }, [mode, focusTargetId, camera]);

  useFrame((state, delta) => {
    const transition = transitionRef.current;
    const target = getRegisteredBody(focusTargetId);
    if (mode !== CAMERA_MODE.TRANSITION || !transition || !target) return;

    const progress = Math.min(
      progressRef.current +
        (Math.min(delta, MAX_FRAME_DELTA) * transitionSpeed) /
          transition.durationScale,
      1
    );
    progressRef.current = progress;

    const { startDistance, endDistance } = transition;
    const eased = smoothstep(progress);
    const distance = startDistance * (endDistance / startDistance) ** eased;
    partialSwing.slerpQuaternions(IDENTITY, transition.swing, eased);
    direction.copy(transition.startDirection).applyQuaternion(partialSwing);

    // Positions are rebuilt from the target every frame, so a moving target
    // is tracked.
    target.object.getWorldPosition(targetPosition);
    state.camera.position
      .copy(targetPosition)
      .addScaledVector(direction, distance);

    lookAtMatrix.lookAt(state.camera.position, targetPosition, state.camera.up);
    endQuaternion.setFromRotationMatrix(lookAtMatrix);
    state.camera.quaternion.slerpQuaternions(
      transition.startQuaternion,
      endQuaternion,
      smoothstep(Math.min(progress / TURN_FRACTION, 1))
    );

    if (progress === 1) {
      transitionRef.current = null;
      setMode(CAMERA_MODE.ORBIT);
    }
  }, CAMERA_TRANSITION_FRAME_PRIORITY);
};
