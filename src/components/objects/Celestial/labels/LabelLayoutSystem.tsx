import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3, type Camera } from 'three';
import { useCameraStore } from '../../../../store/useCameraStore';
import { getRegisteredBodies } from '../../../../store/bodyRegistry';
import {
  getApparentSizePx,
  getOverlayOpacityForSize,
} from '../utils/apparentSize';
import {
  FADE_DAMPING,
  OPACITY_SNAP_EPSILON,
} from '../hooks/useApparentSizeFade';
import { getLabels, type LabelEntry } from './labelRegistry';

// Footprint of a label around its anchor, in px (see PlanetLabel.module.css):
// a 20 px ring centred on the body and the name 4 px below it.
const RING_SIZE_PX = 20;
const TEXT_GAP_PX = 4;
const TEXT_HEIGHT_PX = 14;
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
}

const worldPosition = new Vector3();
const projected = new Vector3();

/** Projects a world position to px. Returns false if it is behind the camera. */
const projectToScreen = (
  position: Vector3,
  camera: Camera,
  width: number,
  height: number,
  out: { x: number; y: number }
) => {
  projected.copy(position).project(camera);
  out.x = ((projected.x + 1) / 2) * width;
  out.y = ((1 - projected.y) / 2) * height;
  return projected.z >= -1 && projected.z <= 1;
};

/**
 * Measured once and cached: reading layout every frame, between style writes,
 * would force a reflow per label.
 */
const getTextWidth = ({ entry, textElement }: Candidate) => {
  if (entry.textWidth === 0) entry.textWidth = textElement.offsetWidth;
  return entry.textWidth;
};

const getLabelRect = (candidate: Candidate): ScreenRect => {
  const textWidth = getTextWidth(candidate);
  const halfWidth = Math.max(RING_SIZE_PX, textWidth) / 2 + LABEL_PADDING_PX;
  return {
    left: candidate.x - halfWidth,
    right: candidate.x + halfWidth,
    top: candidate.y - RING_SIZE_PX / 2 - LABEL_PADDING_PX,
    bottom:
      candidate.y +
      RING_SIZE_PX / 2 +
      TEXT_GAP_PX +
      TEXT_HEIGHT_PX +
      LABEL_PADDING_PX,
  };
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
  opacity: number
) => {
  entry.opacity = opacity;
  element.style.opacity = String(opacity);
  element.style.pointerEvents = opacity > INTERACTIVE_OPACITY ? 'auto' : 'none';
};

/**
 * Decides every frame which body labels are shown, the way NASA Eyes does:
 * labels are placed by priority (focused body first, then the biggest
 * bodies), and a label is hidden when it would overlap one already placed,
 * when its body is behind a closer body, or when its body is big enough on
 * screen to not need it. Changes fade smoothly.
 */
const LabelLayoutSystem = () => {
  useFrame(({ camera, size }, delta) => {
    const { width, height } = size;
    const focusTargetId = useCameraStore.getState().focusTargetId;

    const discs: ScreenDisc[] = [];
    for (const [id, body] of getRegisteredBodies()) {
      body.object.getWorldPosition(worldPosition);
      const point = { x: 0, y: 0 };
      if (!projectToScreen(worldPosition, camera, width, height, point)) {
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
      const onScreen = projectToScreen(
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
        sizeOpacity: getOverlayOpacityForSize(
          getApparentSizePx(entry.bodyRadius * 2, distance, camera, height)
        ),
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
        candidate.onScreen &&
        candidate.sizeOpacity > 0 &&
        !isOccluded(candidate, discs)
      ) {
        const rect = getLabelRect(candidate);
        if (!placed.some((other) => overlaps(rect, other))) {
          target = candidate.sizeOpacity;
          if (target >= RESERVING_OPACITY) placed.push(rect);
        }
      }

      const { entry, element } = candidate;
      if (entry.opacity === target) continue;
      let next = MathUtils.damp(entry.opacity, target, FADE_DAMPING, delta);
      if (Math.abs(next - target) < OPACITY_SNAP_EPSILON) next = target;
      applyOpacity(entry, element, next);
    }
  });

  return null;
};

export default LabelLayoutSystem;
