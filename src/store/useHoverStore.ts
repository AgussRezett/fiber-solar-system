import { create } from 'zustand';

/** Matches the CSS transition of the marker (PlanetLabel.module.css). */
export const HOVER_TRANSITION_SECONDS = 0.25;

interface HoverStore {
  /** Body under the pointer, over its mesh or its marker. */
  hoveredId: string | null;
  hover: (id: string) => void;
  /** Clears the hover, unless another body has taken it meanwhile. */
  unhover: (id: string) => void;
}

/**
 * Which body the pointer is on. Its mesh, marker and orbit all react to it,
 * wherever the pointer entered.
 */
export const useHoverStore = create<HoverStore>((set) => ({
  hoveredId: null,
  hover: (id) => set({ hoveredId: id }),
  unhover: (id) =>
    set((state) => (state.hoveredId === id ? { hoveredId: null } : state)),
}));

/** Moves a 0..1 hover amount one frame towards hovered (1) or not (0). */
export const stepHover = (current: number, hovered: boolean, delta: number) => {
  const target = hovered ? 1 : 0;
  const step = delta / HOVER_TRANSITION_SECONDS;
  return target > current
    ? Math.min(target, current + step)
    : Math.max(target, current - step);
};

/** Smoothstep easing of a hover amount, like the CSS `ease`. */
export const easeHover = (amount: number) => amount * amount * (3 - 2 * amount);
