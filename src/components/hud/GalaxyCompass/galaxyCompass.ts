import { MathUtils, Quaternion, Vector3, type PerspectiveCamera } from 'three';
import { KILOPARSEC_UNITS } from '../../../consts/scales';
import { getGalacticCentre } from '../../scenes/deepSpace/galacticFrame';
import { getDeepSpaceLevels } from '../../scenes/deepSpace/deepSpaceLevels';
import { getLayerOpacity } from '../../../store/layerFade';

/**
 * Radius of the galaxy model (kpc), to tell how big it looks: half the
 * side of its plane (EXTENT_KPC in MilkyWay.tsx).
 */
const GALAXY_RADIUS_KPC = 16;
/**
 * Distance from the galactic centre (kpc) over which the compass becomes
 * available: nearer, the galaxy fills half the sky and cannot be lost.
 */
const AVAILABLE_FROM_KPC = [16, 22] as const;
/**
 * How far off screen the centre must be, as a fraction of the galaxy's
 * apparent radius, before the compass shows (and over how much of the
 * screen it fades in, in half-screens): while part of the disc is in view
 * it is not needed.
 */
const OFF_SCREEN_RADII = 1;
const FADE_HALF_SCREENS = 0.35;

const centre = new Vector3();
const view = new Vector3();
const inverseRotation = new Quaternion();

export interface GalaxyCompassReading {
  /** 0..1: how much the compass should show. */
  visibility: number;
  /**
   * Direction from the screen centre towards the galaxy, in screen axes
   * (x right, y down), not normalized.
   */
  x: number;
  y: number;
}

const hidden: GalaxyCompassReading = { visibility: 0, x: 0, y: 1 };

/**
 * Where the Milky Way is from the camera, for an indicator on the edge of
 * the screen: shown far from the galaxy, while it is out of view.
 */
export const readGalaxyCompass = (
  camera: PerspectiveCamera,
  sunPosition: Vector3
): GalaxyCompassReading => {
  // The Sun is the scene's origin: the deep-space levels go by the camera's
  // distance to it.
  const level =
    getDeepSpaceLevels(camera.position.length()).galaxy *
    getLayerOpacity('milkyWay');
  if (level <= 0) return hidden;

  getGalacticCentre(sunPosition, centre);
  view.subVectors(centre, camera.position);
  const distance = view.length();
  const available = MathUtils.smoothstep(
    distance / KILOPARSEC_UNITS,
    AVAILABLE_FROM_KPC[0],
    AVAILABLE_FROM_KPC[1]
  );
  if (available <= 0) return hidden;

  // Into the camera's axes: x right, y up, looking down −z.
  view.applyQuaternion(inverseRotation.copy(camera.quaternion).invert());
  const tanHalfHeight = Math.tan(MathUtils.degToRad(camera.fov / 2));
  const tanHalfWidth = tanHalfHeight * camera.aspect;

  let offScreen: number;
  let x: number;
  let y: number;
  if (view.z < 0) {
    // In front: its position on screen, in half-screens from the centre.
    x = view.x / -view.z / tanHalfWidth;
    y = -(view.y / -view.z) / tanHalfHeight;
    const angularRadius = Math.atan(
      (GALAXY_RADIUS_KPC * KILOPARSEC_UNITS) / distance
    );
    const radiusOnScreen =
      Math.tan(Math.min(angularRadius, 1.4)) / tanHalfHeight;
    offScreen =
      Math.max(Math.abs(x), Math.abs(y)) -
      1 -
      radiusOnScreen * OFF_SCREEN_RADII;
  } else {
    // Behind: only the side to turn to matters.
    x = view.x / tanHalfWidth;
    y = -view.y / tanHalfHeight;
    if (Math.hypot(x, y) < 1e-6) y = 1;
    offScreen = Infinity;
  }

  return {
    visibility:
      level * available * MathUtils.smoothstep(offScreen, 0, FADE_HALF_SCREENS),
    x,
    y,
  };
};
