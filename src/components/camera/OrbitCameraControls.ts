import CameraControlsImpl from 'camera-controls';
import { Vector3 } from 'three';

const WORLD_UP = new Vector3(0, 1, 0);
const currentOffset = new Vector3();
const endOffset = new Vector3();
const lineOfSight = new Vector3();
const nextUp = new Vector3();

/**
 * How close to a pole of its frame (rad) the orbit may get before the frame
 * is turned to keep going over it.
 */
const POLE_MARGIN = 0.2;

/** The same angle, in −π..π. */
const wrapAngle = (angle: number) =>
  angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2));

/**
 * camera-controls plus what it lacks: going over the poles, an exponential
 * zoom step and a roll around the line of sight.
 *
 * camera-controls orbits in spherical coordinates around the camera's up,
 * which stops it dead at the poles. Here, when a turn would take it there,
 * the up is first set to the one on screen (the camera's own), so the orbit
 * carries on over the pole and the body turns upside down, as in NASA's Eyes.
 * Until then the north stays up.
 */
export class OrbitCameraControls extends CameraControlsImpl {
  override rotate(
    azimuthAngle: number,
    polarAngle: number,
    enableTransition = false
  ) {
    const phi = this._sphericalEnd.phi + polarAngle;
    if (phi < POLE_MARGIN || phi > Math.PI - POLE_MARGIN) {
      // The camera's up is perpendicular to the line of sight: the view is
      // now on the frame's equator, as far from its poles as it gets.
      nextUp.set(0, 1, 0).applyQuaternion(this._camera.quaternion);
      this.setUp(nextUp);
      // Near a pole a little sideways motion is a fast azimuth spin; on the
      // new equator that speed would fling the camera sideways.
      this._thetaVelocity.value = 0;
    }
    return super.rotate(azimuthAngle, polarAngle, enableTransition);
  }

  /** Zooms to `factor` times the distance it is heading to, smoothly. */
  zoomBy(factor: number) {
    void this.dollyTo(this._sphericalEnd.radius * factor, true);
  }

  /**
   * Rolls the view around the line of sight (rad; positive: the camera
   * leans right, the scene turns left). It turns the camera's up, and with
   * it the frame the orbit is measured in, so dragging and the other keys
   * keep following the screen.
   */
  roll(angle: number) {
    lineOfSight
      .setFromSpherical(this._spherical)
      .applyQuaternion(this._yAxisUpSpaceInverse)
      .negate()
      .normalize();
    this.setUp(nextUp.copy(this._camera.up).applyAxisAngle(lineOfSight, angle));
  }

  /** Back to the north up, undoing any roll or trip over a pole. */
  resetUp() {
    if (this._camera.up.equals(WORLD_UP)) return;
    this._camera.up.copy(WORLD_UP);
    this.updateCameraUp();
  }

  /**
   * Measures the orbit around a new up. The orbit in progress (where the
   * camera is and where it is easing to) is carried over to the new frame
   * without a jump.
   */
  private setUp(up: Vector3) {
    currentOffset
      .setFromSpherical(this._spherical)
      .applyQuaternion(this._yAxisUpSpaceInverse);
    endOffset
      .setFromSpherical(this._sphericalEnd)
      .applyQuaternion(this._yAxisUpSpaceInverse);

    this._camera.up.copy(up).normalize();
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
}
