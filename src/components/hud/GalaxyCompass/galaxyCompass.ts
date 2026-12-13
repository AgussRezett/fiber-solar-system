import {
  MathUtils,
  Matrix4,
  Quaternion,
  Vector3,
  type PerspectiveCamera,
} from 'three';
import { KILOPARSEC_UNITS } from '../../../consts/scales';
import {
  getGalacticCentre,
  getGalaxyMatrix,
} from '../../scenes/deepSpace/galacticFrame';
import { getDeepSpaceLevels } from '../../scenes/deepSpace/deepSpaceLevels';
import { getLayerOpacity } from '../../../store/layerFade';

/**
 * Points spread over the bright part of the disc, in the galaxy's own frame
 * (kpc, the plane is z = 0): the galaxy counts as in view if any of them is
 * on screen. Rings out to 13 kpc; the model's faint rim (it reaches 16)
 * alone does not count.
 */
const DISC_SAMPLES = (() => {
  const samples = [new Vector3(0, 0, 0)];
  for (const [radius, count] of [
    [2, 8],
    [4.5, 14],
    [7, 20],
    [10, 28],
    [13, 36],
  ]) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      samples.push(
        new Vector3(radius * Math.cos(angle), radius * Math.sin(angle), 0)
      );
    }
  }
  return samples;
})();
/**
 * Right around the camera the model fades out (NEAR_FADE_KPC in
 * MilkyWay.tsx): points this close do not show it.
 */
const NEAR_FADE_KPC = 1.5;
/**
 * How far off screen the nearest point of the disc must be (in
 * half-screens) for the compass to be fully shown: it fades in as the
 * galaxy leaves the view.
 */
const FADE_HALF_SCREENS = 0.3;
/** The galaxy's fade-in (deepSpaceLevels) at which the compass is on. */
const GALAXY_LEVEL = [0.05, 0.5] as const;

const galaxyMatrix = new Matrix4();
const point = new Vector3();
const centre = new Vector3();
const inverseRotation = new Quaternion();

export interface GalaxyCompassReading {
  /** 0..1: how much the compass should show. */
  visibility: number;
  /**
   * Direction from the screen centre towards the galactic centre, in screen
   * axes (x right, y down), not normalized.
   */
  x: number;
  y: number;
}

const hidden: GalaxyCompassReading = { visibility: 0, x: 0, y: 1 };

/** A point in the camera's axes: x right, y up, looking down −z. */
const toView = (camera: PerspectiveCamera, target: Vector3) =>
  target.sub(camera.position).applyQuaternion(inverseRotation);

/**
 * Where the Milky Way is from the camera, for an indicator on the edge of
 * the screen. It shows wherever the camera is, once the galaxy model is out
 * and no part of its disc is on screen: from far away, but also from above
 * or below the disc, looking out at the black.
 */
export const readGalaxyCompass = (
  camera: PerspectiveCamera,
  sunPosition: Vector3
): GalaxyCompassReading => {
  // The Sun is the scene's origin: the deep-space levels go by the camera's
  // distance to it.
  const level = MathUtils.smoothstep(
    getDeepSpaceLevels(camera.position.length()).galaxy *
      getLayerOpacity('milkyWay'),
    ...GALAXY_LEVEL
  );
  if (level <= 0) return hidden;

  inverseRotation.copy(camera.quaternion).invert();
  const tanHalfHeight = Math.tan(MathUtils.degToRad(camera.fov / 2));
  const tanHalfWidth = tanHalfHeight * camera.aspect;

  // How far off screen the nearest point of the disc is, in half-screens
  // (negative: on screen).
  getGalaxyMatrix(sunPosition, galaxyMatrix);
  const nearFade = NEAR_FADE_KPC * KILOPARSEC_UNITS;
  let offScreen = Infinity;
  for (const sample of DISC_SAMPLES) {
    point.copy(sample).applyMatrix4(galaxyMatrix);
    if (point.distanceTo(camera.position) < nearFade) continue;
    toView(camera, point);
    if (point.z >= 0) continue;
    const x = Math.abs(point.x / -point.z / tanHalfWidth);
    const y = Math.abs(point.y / -point.z / tanHalfHeight);
    offScreen = Math.min(offScreen, Math.max(x, y) - 1);
    if (offScreen < 0) return hidden;
  }

  // The arrow points to the centre, the brightest part.
  toView(camera, getGalacticCentre(sunPosition, centre));
  let x: number;
  let y: number;
  if (centre.z < 0) {
    x = centre.x / -centre.z / tanHalfWidth;
    y = -(centre.y / -centre.z) / tanHalfHeight;
  } else {
    // Behind: only the side to turn to matters.
    x = centre.x / tanHalfWidth;
    y = -centre.y / tanHalfHeight;
    if (Math.hypot(x, y) < 1e-6) y = 1;
  }

  return {
    visibility: level * MathUtils.smoothstep(offScreen, 0, FADE_HALF_SCREENS),
    x,
    y,
  };
};
