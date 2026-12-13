import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const LAYERS = [
  { id: 'orbits', label: 'Órbitas' },
  { id: 'labels', label: 'Nombres y marcadores' },
  { id: 'atmospheres', label: 'Atmósferas' },
  { id: 'clouds', label: 'Nubes' },
  { id: 'asteroidBelt', label: 'Cinturón de asteroides' },
  { id: 'kuiperBelt', label: 'Cinturón de Kuiper' },
  { id: 'stars', label: 'Estrellas' },
  { id: 'milkyWay', label: 'Vía Láctea' },
] as const;

export type LayerId = (typeof LAYERS)[number]['id'];

interface LayersStore {
  visible: Record<LayerId, boolean>;
  toggle: (id: LayerId) => void;
}

const ALL_VISIBLE = Object.fromEntries(
  LAYERS.map(({ id }) => [id, true])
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

/** Whether a layer is shown, for the components that draw it. */
export const useLayer = (id: LayerId) =>
  useLayersStore((state) => state.visible[id]);
