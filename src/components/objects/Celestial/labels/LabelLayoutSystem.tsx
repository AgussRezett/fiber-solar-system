import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3, type Camera } from 'three';
import { useCameraStore } from '../../../../store/useCameraStore';
import { CAMERA_MODE } from '../../../../types/cameraModes.type';
import {
  getRegisteredBodies,
  getRegisteredBody,
} from '../../../../store/bodyRegistry';
import {
  getApparentSizePx,
  getOrbitOpacityForSize,
  getOverlayOpacityForSize,
} from '../utils/apparentSize';
import {
  FADE_DAMPING,
  OPACITY_SNAP_EPSILON,
} from '../hooks/useApparentSizeFade';
import { getLabels, type LabelEntry } from './labelRegistry';
import { getLayerOpacity } from '../../../../store/layerFade';
import { projectToScreenPx } from '../../../effects/lens/lensProjection';
import { isBeyondSolarSystem } from '../../../scenes/deepSpace/deepSpaceLevels';
import { KM_TO_UNITS } from '../../../../consts/scales';
import { formatLabelDistance } from './formatLabelDistance';

// Footprint of a label's name, in px (see PlanetLabel.module.css): it sits
// 4 px below the marker ring, which is centred on the body. Only names are
// tested against each other: a marker may overlap another body's name.
const TEXT_GAP_PX = 4;
const TEXT_HEIGHT_PX = 14;
/** The distance line under the name, in the free camera. Its width is
    estimated from its length, so it never has to be measured. */
const DISTANCE_HEIGHT_PX = 13;
const DISTANCE_CHAR_PX = 6;
/** Extra space kept between two labels. */
const LABEL_PADDING_PX = 6;
/** A label only reserves space once it is at least this visible. */
const RESERVING_OPACITY = 0.3;
/** Below this opacity a label stops taking clicks. */
const INTERACTIVE_OPACITY = 0.1;

interface ScreenRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface ScreenDisc {
  id: string;
  x: number;
  y: number;
  radiusPx: number;
  distance: number;
}

interface Candidate {
  entry: LabelEntry;
  element: HTMLElement;
  textElement: HTMLElement;
  x: number;
  y: number;
  distance: number;
  /** Opacity the label would have on its own (apparent-size fade). */
  sizeOpacity: number;
  onScreen: boolean;
  /** Distance to the surface, written out ('' when not shown). */
  distanceText: string;
}

const worldPosition = new Vector3();
const parentPosition = new Vector3();

/** 0..1 visibility of a label from the size of its orbit on screen. */
const getOrbitVisibility = (
  entry: LabelEntry,
  camera: Camera,
  viewportHeight: number
) => {
  if (!entry.orbit) return 1;
  const parent = getRegisteredBody(entry.orbit.parentId);
  if (!parent) return 1;

  parent.object.getWorldPosition(parentPosition);
  return getOrbitOpacityForSize(
    getApparentSizePx(
      entry.orbit.diameter,
      camera.position.distanceTo(parentPosition),
      camera,
      viewportHeight
    )
  );
};

/**
 * Measured once per text and cached: reading layout every frame, between
 * style writes, would force a reflow per label. (Reading the text does not.)
 */
const getTextWidth = ({ entry, textElement }: Candidate) => {
  const text = textElement.textContent ?? '';
  if (entry.textWidth === 0 || entry.measuredText !== text) {
    entry.textWidth = textElement.offsetWidth;
    entry.measuredText = text;
  }
  return entry.textWidth;
};

/**
 * Rectangle of the name, and of the distance under it if there is one: what
 * must not overlap another label's.
 */
const getTextRect = (candidate: Candidate): ScreenRect => {
  const { distanceText } = candidate;
  const width = Math.max(
    getTextWidth(candidate),
    distanceText.length * DISTANCE_CHAR_PX
  );
  const halfWidth = width / 2 + LABEL_PADDING_PX;
  const top = candidate.y + candidate.entry.markerSizePx / 2 + TEXT_GAP_PX;
  const height = TEXT_HEIGHT_PX + (distanceText ? DISTANCE_HEIGHT_PX : 0);
  return {
    left: candidate.x - halfWidth,
    right: candidate.x + halfWidth,
    top: top - LABEL_PADDING_PX,
    bottom: top + height + LABEL_PADDING_PX,
  };
};

/** The distance line follows the label: written only when it changes. */
const applyDistance = (entry: LabelEntry, text: string) => {
  const element = entry.distanceRef.current;
  const shown = entry.shown > 0 ? text : '';
  if (!element || entry.distanceText === shown) return;
  entry.distanceText = shown;
  element.textContent = shown;
};

const overlaps = (a: ScreenRect, b: ScreenRect) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** True if a closer body's disc covers the label's anchor. */
const isOccluded = (candidate: Candidate, discs: ScreenDisc[]) =>
  discs.some(
    (disc) =>
      disc.id !== candidate.entry.id &&
      disc.distance < candidate.distance &&
      Math.hypot(disc.x - candidate.x, disc.y - candidate.y) < disc.radiusPx
  );

const applyOpacity = (
  entry: LabelEntry,
  element: HTMLElement,
  opacity: number,
  layerOpacity: number
) => {
  entry.opacity = opacity;
  const shown = opacity * layerOpacity;
  if (entry.shown === shown) return;
  entry.shown = shown;
  element.style.opacity = String(shown);
  element.style.pointerEvents = shown > INTERACTIVE_OPACITY ? 'auto' : 'none';
};

/**
 * Decides every frame which body labels are shown, the way NASA Eyes does
 * (and, in the free camera, writes how far each one is):
 * labels are placed by priority (focused body first, then the biggest
 * bodies), and a label (marker and name together) is hidden when its name
 * would overlap the name of one already placed, when its body is the one the
 * camera is orbiting,
 * when its body is behind a closer body, when its body is big enough on
 * screen to not need it, or when its orbit is too small to tell it apart from
 * its parent (moons seen from afar). Changes fade smoothly.
 */
const LabelLayoutSystem = () => {
  useFrame(({ camera, size }, delta) => {
    const { width, height } = size;
    const labelsLayer = getLayerOpacity('labels');
    const { focusTargetId, mode } = useCameraStore.getState();
    // While orbiting a body its marker is in the way of what you are looking
    // at (and the HUD already names it), so it fades out. Outside the Solar
    // System it comes back, to show where home is.
    // Flying free, each label also says how far its body's surface is.
    const showDistances = mode === CAMERA_MODE.FREE;
    const hiddenId =
      mode === CAMERA_MODE.ORBIT &&
      !isBeyondSolarSystem(camera.position.length())
        ? focusTargetId
        : null;

    const discs: ScreenDisc[] = [];
    for (const [id, body] of getRegisteredBodies()) {
      body.object.getWorldPosition(worldPosition);
      const point = { x: 0, y: 0 };
      if (!projectToScreenPx(worldPosition, camera, width, height, point)) {
        continue;
      }
      const distance = camera.position.distanceTo(worldPosition);
      discs.push({
        id,
        ...point,
        distance,
        radiusPx:
          getApparentSizePx(body.radius * 2, distance, camera, height) / 2,
      });
    }

    const candidates: Candidate[] = [];
    for (const entry of getLabels()) {
      const anchor = entry.anchorRef.current;
      const element = entry.elementRef.current;
      const textElement = entry.textRef.current;
      if (!anchor || !element || !textElement) continue;

      anchor.getWorldPosition(worldPosition);
      const point = { x: 0, y: 0 };
      const onScreen = projectToScreenPx(
        worldPosition,
        camera,
        width,
        height,
        point
      );
      const distance = camera.position.distanceTo(worldPosition);
      candidates.push({
        entry,
        element,
        textElement,
        ...point,
        distance,
        onScreen,
        distanceText:
          showDistances && onScreen
            ? formatLabelDistance(
                Math.max(0, distance - entry.bodyRadius) / KM_TO_UNITS
              )
            : '',
        sizeOpacity:
          getOverlayOpacityForSize(
            getApparentSizePx(entry.bodyRadius * 2, distance, camera, height)
          ) * getOrbitVisibility(entry, camera, height),
      });
    }

    const rank = (candidate: Candidate) =>
      candidate.entry.id === focusTargetId
        ? Infinity
        : candidate.entry.priority;
    candidates.sort((a, b) => rank(b) - rank(a));

    const placed: ScreenRect[] = [];
    for (const candidate of candidates) {
      let target = 0;

      if (
        candidate.entry.id !== hiddenId &&
        candidate.onScreen &&
        candidate.sizeOpacity > 0 &&
        !isOccluded(candidate, discs)
      ) {
        const rect = getTextRect(candidate);
        if (!placed.some((other) => overlaps(rect, other))) {
          target = candidate.sizeOpacity;
          if (target >= RESERVING_OPACITY) placed.push(rect);
        }
      }

      const { entry, element } = candidate;
      let next = entry.opacity;
      if (next !== target) {
        next = MathUtils.damp(next, target, FADE_DAMPING, delta);
        if (Math.abs(next - target) < OPACITY_SNAP_EPSILON) next = target;
      }
      applyOpacity(entry, element, next, labelsLayer);
      applyDistance(entry, candidate.distanceText);
    }
  });

  return null;
};

export default LabelLayoutSystem;
