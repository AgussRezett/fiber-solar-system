import CameraControlsImpl from 'camera-controls';
import { Vector3 } from 'three';

const WORLD_UP = new Vector3(0, 1, 0);
const currentOffset = new Vector3();
const endOffset = new Vector3();
const lineOfSight = new Vector3();

/** The same angle, in −π..π. */
const wrapAngle = (angle: number) =>
  angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2));

/**
 * camera-controls plus what it lacks for the keyboard: an exponential zoom
 * step and a roll around the line of sight.
 */
export class OrbitCameraControls extends CameraControlsImpl {
  /** Zooms to `factor` times the distance it is heading to, smoothly. */
  zoomBy(factor: number) {
    void this.dollyTo(this._sphericalEnd.radius * factor, true);
  }

  /**
   * Rolls the view around the line of sight (rad; positive: the camera
   * leans right, the scene turns left). It turns the camera's up, and with
   * it the frame the orbit is measured in, so dragging and the other keys
   * keep following the screen. The orbit in progress is carried over to the
   * new frame without a jump.
   */
  roll(angle: number) {
    currentOffset
      .setFromSpherical(this._spherical)
      .applyQuaternion(this._yAxisUpSpaceInverse);
    endOffset
      .setFromSpherical(this._sphericalEnd)
      .applyQuaternion(this._yAxisUpSpaceInverse);

    lineOfSight.copy(currentOffset).negate().normalize();
    this._camera.up.applyAxisAngle(lineOfSight, angle).normalize();
    this.updateCameraUp();

    this._spherical.setFromVector3(
      currentOffset.applyQuaternion(this._yAxisUpSpace)
    );
    this._sphericalEnd.setFromVector3(
      endOffset.applyQuaternion(this._yAxisUpSpace)
    );
    // Both angles come back in −π..π: keep the target on the same turn, or
    // the camera would sweep a whole turn to reach it.
    this._sphericalEnd.theta =
      this._spherical.theta +
      wrapAngle(this._sphericalEnd.theta - this._spherical.theta);
    this._needsUpdate = true;
  }

  /** Back to the north up, undoing any roll. */
  resetUp() {
    if (this._camera.up.equals(WORLD_UP)) return;
    this._camera.up.copy(WORLD_UP);
    this.updateCameraUp();
  }
}
