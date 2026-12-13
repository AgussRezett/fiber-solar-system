import { Vector3 } from 'three';
import { getRegisteredBodies } from '../../store/bodyRegistry';
import { useCameraStore } from '../../store/useCameraStore';
import { SUN_ID } from '../../data/celestialBodies';
import { getActiveCamera } from './activeCamera';

const cameraPosition = new Vector3();
const bodyPosition = new Vector3();

/**
 * Leaves the free camera for an orbit around the body whose surface is
 * closest: where the user flew to, not where they started.
 */
export const orbitNearestBody = () => {
  const camera = getActiveCamera();
  let nearestId = SUN_ID;
  if (camera) {
    camera.getWorldPosition(cameraPosition);
    let nearest = Infinity;
    for (const [id, body] of getRegisteredBodies()) {
      body.object.getWorldPosition(bodyPosition);
      const distance = cameraPosition.distanceTo(bodyPosition) - body.radius;
      if (distance < nearest) {
        nearest = distance;
        nearestId = id;
      }
    }
  }
  useCameraStore.getState().focusBody(nearestId, { approach: true });
};
