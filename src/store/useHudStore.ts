import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** The HUD never goes fainter than this: it would be lost over the scene. */
export const MIN_HUD_OPACITY = 0.2;

interface HudStore {
  /** Everything over the scene out of the way, to just look. */
  hidden: boolean;
  /** How opaque the HUD is while nothing is pointed at it, 0.2 to 1. */
  opacity: number;
  toggleHidden: () => void;
  setOpacity: (opacity: number) => void;
}

/**
 * How the HUD shows. The opacity is remembered between visits; hiding is
 * not, so a reload never leaves the interface out of sight.
 */
export const useHudStore = create<HudStore>()(
  persist(
    (set) => ({
      hidden: false,
      opacity: 1,
      toggleHidden: () => set((state) => ({ hidden: !state.hidden })),
      setOpacity: (opacity) =>
        set({ opacity: Math.min(1, Math.max(MIN_HUD_OPACITY, opacity)) }),
    }),
    {
      name: 'kepelar-hud',
      partialize: (state) => ({ opacity: state.opacity }),
    }
  )
);
