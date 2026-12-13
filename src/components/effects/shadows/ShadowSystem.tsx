import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import { getRegisteredBodies } from '../../../store/bodyRegistry';
import { getBodyById, SUN_ID } from '../../../data/celestialBodies';
import {
  BODY_MOTION_FRAME_PRIORITY,
  getFrameJulianDay,
} from '../../../simulation/frameTime';
import { getBodyPole } from '../../../simulation/ephemeris/bodyOrientation';
import { getShadowedBodies, MAX_OCCLUDERS } from './shadowUniforms';

/**
 * Light bent into a body's shadow by its atmosphere (relative to direct
 * sunlight): what turns the Moon red in a lunar eclipse.
 */
const ATMOSPHERE_GLOWS: Record<string, readonly [number, number, number]> = {
  PL_EARTH: [0.22, 0.06, 0.02],
};
const NO_GLOW = [0, 0, 0] as const;

/** Right after the bodies move, before anything is drawn. */
const SHADOW_FRAME_PRIORITY = BODY_MOTION_FRAME_PRIORITY + 0.5;

interface Body {
  id: string;
  position: Vector3;
  radius: number;
}

const sunPosition = new Vector3();
const axis = new Vector3();
const offset = new Vector3();
const bodies: Body[] = [];
const candidates: { body: Body; score: number }[] = [];

/**
 * Every frame, finds for each body the others that can shadow it (those
 * whose penumbra cone reaches it) and passes them to its materials,
 * relative to its centre. A handful of bodies: brute force is enough.
 */
const ShadowSystem = () => {
  useFrame(() => {
    const registered = new Map(getRegisteredBodies());
    const sun = registered.get(SUN_ID);
    if (!sun) return;
    sun.object.getWorldPosition(sunPosition);

    bodies.length = 0;
    for (const [id, body] of registered) {
      if (id === SUN_ID) continue;
      bodies.push({
        id,
        position: body.object.getWorldPosition(new Vector3()),
        radius: body.radius,
      });
    }
    const julianDay = getFrameJulianDay();

    for (const [id, uniforms] of getShadowedBodies()) {
      const receiver = bodies.find((body) => body.id === id);
      if (!receiver) continue;
      uniforms.uShadowSun.value.set(
        sunPosition.x - receiver.position.x,
        sunPosition.y - receiver.position.y,
        sunPosition.z - receiver.position.z,
        sun.radius
      );
      uniforms.uShadowBodyRadius.value = receiver.radius;
      if (uniforms.uShadowRingOpacity.value > 0) {
        const data = getBodyById(id);
        if (data)
          getBodyPole(data, julianDay, uniforms.uShadowRingNormal.value);
      }

      // Bodies between it and the Sun whose penumbra reaches it.
      candidates.length = 0;
      for (const occluder of bodies) {
        if (occluder === receiver) continue;
        axis.subVectors(occluder.position, sunPosition);
        const sunDistance = axis.length();
        axis.divideScalar(sunDistance);
        offset.subVectors(receiver.position, occluder.position);
        const behind = offset.dot(axis);
        if (behind <= 0) continue;
        const across = offset.addScaledVector(axis, -behind).length();
        const penumbra =
          occluder.radius +
          (behind * (sun.radius + occluder.radius)) / sunDistance;
        const score = across - receiver.radius - penumbra;
        if (score < 0) candidates.push({ body: occluder, score });
      }
      candidates.sort((a, b) => a.score - b.score);

      const count = Math.min(candidates.length, MAX_OCCLUDERS);
      for (let k = 0; k < count; k++) {
        const { body } = candidates[k];
        uniforms.uShadowOccluders.value[k].set(
          body.position.x - receiver.position.x,
          body.position.y - receiver.position.y,
          body.position.z - receiver.position.z,
          body.radius
        );
        uniforms.uShadowGlows.value[k].fromArray(
          ATMOSPHERE_GLOWS[body.id] ?? NO_GLOW
        );
      }
      uniforms.uShadowCount.value = count;
    }
  }, SHADOW_FRAME_PRIORITY);

  return null;
};

export default ShadowSystem;
