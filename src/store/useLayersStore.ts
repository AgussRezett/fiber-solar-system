import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** In the order the layers panel lists them (names: i18n `layers.names`). */
export const LAYER_IDS = [
  'orbits',
  'labels',
  'atmospheres',
  'clouds',
  'asteroidBelt',
  'kuiperBelt',
  'stars',
  'milkyWay',
] as const;

export type LayerId = (typeof LAYER_IDS)[number];

interface LayersStore {
  visible: Record<LayerId, boolean>;
  toggle: (id: LayerId) => void;
}

const ALL_VISIBLE = Object.fromEntries(
  LAYER_IDS.map((id) => [id, true])
) as Record<LayerId, boolean>;

/** What the scene shows, remembered between visits. */
export const useLayersStore = create<LayersStore>()(
  persist(
    (set) => ({
      visible: ALL_VISIBLE,
      toggle: (id) =>
        set((state) => ({
          visible: { ...state.visible, [id]: !state.visible[id] },
        })),
    }),
    {
      name: 'solaris-layers',
      partialize: (state) => ({ visible: state.visible }),
      // Layers added later start visible.
      merge: (persisted, current) => ({
        ...current,
        visible: {
          ...current.visible,
          ...(persisted as Partial<LayersStore>)?.visible,
        },
      }),
    }
  )
);
