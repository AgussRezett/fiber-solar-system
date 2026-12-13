import type { RefObject } from 'react';
import type { Object3D } from 'three';

export interface LabelEntry {
  /** Same id as the body it labels. */
  id: string;
  /**
   * Refs, not elements: drei's <Html> renders its content in a separate React
   * root, later than the label's own effects, so the DOM nodes appear a bit
   * after registration. Entries whose refs are still empty are skipped.
   */
  /** Object at the body's centre. */
  anchorRef: RefObject<Object3D | null>;
  /** Element whose opacity and pointer events are driven by the layout. */
  elementRef: RefObject<HTMLElement | null>;
  /** Element whose width defines the label's footprint (the name). */
  textRef: RefObject<HTMLElement | null>;
  /** Line under the name with the distance, written by the layout. */
  distanceRef: RefObject<HTMLElement | null>;
  /** What it shows now ('' outside the free camera). */
  distanceText: string;
  /** Radius of the body, in scene units. */
  bodyRadius: number;
  /** Diameter of the marker ring, in px. */
  markerSizePx: number;
  /**
   * Orbit of the body, if it has one: the label only shows once the orbit is
   * big enough on screen to tell the body apart from its parent.
   */
  orbit?: { parentId: string; diameter: number };
  /** Higher wins when labels overlap. */
  priority: number;
  /** Current, smoothed opacity. Owned by the layout system. */
  opacity: number;
  /** Opacity on screen: the above, times the labels layer's fade. */
  shown: number;
  /** Width of the name in px, measured once (0 = not measured yet)... */
  textWidth: number;
  /** ...for this text: another one (another language) is measured again. */
  measuredText: string;
}

const labels = new Map<string, LabelEntry>();

/** Registers a label and returns the function that unregisters it. */
export const registerLabel = (entry: LabelEntry) => {
  labels.set(entry.id, entry);
  return () => {
    if (labels.get(entry.id) === entry) labels.delete(entry.id);
  };
};

export const getLabels = () => labels.values();

// The names change width once the web font has loaded: measured again.
document.fonts?.addEventListener('loadingdone', () => {
  for (const entry of labels.values()) entry.textWidth = 0;
});
