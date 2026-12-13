import { Vector3 } from 'three';
import { getRegisteredBodies } from '../../store/bodyRegistry';
import { useCameraStore } from '../../store/useCameraStore';
import { SUN_ID } from '../../data/celestialBodies';
import { getActiveCamera } from './activeCamera';

const cameraPosition = new Vector3();
const bodyPosition = new Vector3();

export interface NearestBody {
  id: string;
  /** From the camera to the body's surface, in scene units. */
  distance: number;
}

/** The body whose surface is closest to the camera (the Sun without one). */
export const findNearestBody = (): NearestBody => {
  const nearest: NearestBody = { id: SUN_ID, distance: Infinity };
  const camera = getActiveCamera();
  if (!camera) return nearest;
  camera.getWorldPosition(cameraPosition);
  for (const [id, body] of getRegisteredBodies()) {
    body.object.getWorldPosition(bodyPosition);
    const distance = cameraPosition.distanceTo(bodyPosition) - body.radius;
    if (distance < nearest.distance) {
      nearest.id = id;
      nearest.distance = distance;
    }
  }
  return nearest;
};

/**
 * Leaves the free camera for an orbit around the body whose surface is
 * closest: where the user flew to, not where they started.
 */
export const orbitNearestBody = () => {
  useCameraStore.getState().focusBody(findNearestBody().id, { approach: true });
};
