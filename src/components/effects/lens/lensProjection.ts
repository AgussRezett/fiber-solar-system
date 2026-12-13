import { Vector3, type Camera, type Object3D } from 'three';
import type { RootState } from '@react-three/fiber';
import { getActiveDistortion } from './lensSettings';
import { sceneToScreen, screenToScene, type Point2 } from './lensDistortion';

const projected = new Vector3();
const point: Point2 = { x: 0, y: 0 };
const labelPoint: Point2 = { x: 0, y: 0 };

/**
 * Projects a world position to screen pixels, through the lens distortion.
 * Returns false when the point is behind the camera or beyond its range.
 */
export const projectToScreenPx = (
  position: Vector3,
  camera: Camera,
  width: number,
  height: number,
  out: Point2
) => {
  // In front of the camera, judged before projecting: with the far plane
  // at 1e16, a far point behind it projects to a depth that rounds to
  // exactly 1 and would pass for one in front (mirrored on screen).
  projected.copy(position).applyMatrix4(camera.matrixWorldInverse);
  const inFront = projected.z < 0;
  projected.applyMatrix4(camera.projectionMatrix);
  sceneToScreen(projected, width / height, getActiveDistortion(), point);
  out.x = ((point.x + 1) / 2) * width;
  out.y = ((1 - point.y) / 2) * height;
  return inFront && projected.z >= -1 && projected.z <= 1;
};

/** drei <Html> `calculatePosition`, so labels follow the distorted image. */
export const getLabelScreenPosition = (
  object: Object3D,
  camera: Camera,
  size: { width: number; height: number }
): [number, number] => {
  projected.setFromMatrixPosition(object.matrixWorld);
  projectToScreenPx(projected, camera, size.width, size.height, labelPoint);
  return [labelPoint.x, labelPoint.y];
};

/**
 * R3F pointer `compute`: undoes the distortion before raycasting, so a click
 * on a body near the edge of the screen still hits it.
 */
export const computeLensPointer = (
  event: { offsetX: number; offsetY: number },
  state: RootState
) => {
  const { width, height } = state.size;
  point.x = (event.offsetX / width) * 2 - 1;
  point.y = -(event.offsetY / height) * 2 + 1;
  screenToScene(point, width / height, getActiveDistortion(), point);
  state.pointer.set(point.x, point.y);
  state.raycaster.setFromCamera(state.pointer, state.camera);
};
