import { create } from 'zustand';
import { MathUtils } from 'three';
import { LAYERS, useLayersStore, type LayerId } from './useLayersStore';

/** How long a layer takes to appear or to disappear. */
const FADE_SECONDS = 0.6;
/** A very long frame (a tab coming back) does not skip the whole fade. */
const MAX_STEP_SECONDS = 1 / 4;

const initiallyVisible = useLayersStore.getState().visible;

/** 0 (gone) .. 1 (shown), linear in time; eased when read. */
const progress = Object.fromEntries(
  LAYERS.map(({ id }) => [id, initiallyVisible[id] ? 1 : 0])
) as Record<LayerId, number>;

interface LayerPresence {
  /** Drawn: shown, or still fading out. */
  mounted: Record<LayerId, boolean>;
}

const useLayerPresence = create<LayerPresence>(() => ({
  mounted: { ...initiallyVisible },
}));

// A layer turned on mounts right away and fades in from there.
useLayersStore.subscribe(({ visible }) => {
  const { mounted } = useLayerPresence.getState();
  const appearing = LAYERS.filter(({ id }) => visible[id] && !mounted[id]);
  if (appearing.length === 0) return;
  const next = { ...mounted };
  for (const { id } of appearing) next[id] = true;
  useLayerPresence.setState({ mounted: next });
});

/**
 * Moves every layer towards its state, once per frame (LayerFadeTicker).
 * One turned off unmounts once it has faded out.
 */
export const tickLayerFades = (delta: number) => {
  const { visible } = useLayersStore.getState();
  const step = Math.min(delta, MAX_STEP_SECONDS) / FADE_SECONDS;
  let gone: LayerId[] | undefined;

  for (const { id } of LAYERS) {
    const target = visible[id] ? 1 : 0;
    const current = progress[id];
    if (current === target) continue;
    progress[id] =
      target > current
        ? Math.min(target, current + step)
        : Math.max(target, current - step);
    if (progress[id] === 0) (gone ??= []).push(id);
  }

  if (!gone) return;
  const next = { ...useLayerPresence.getState().mounted };
  for (const id of gone) next[id] = false;
  useLayerPresence.setState({ mounted: next });
};

/**
 * How much of a layer to draw, 0..1, eased: the components multiply their
 * own opacity by it every frame, so every layer fades in and out alike.
 */
export const getLayerOpacity = (id: LayerId) =>
  MathUtils.smoothstep(progress[id], 0, 1);

/**
 * Whether a layer's components should be mounted: while shown, and while
 * fading out after being turned off.
 */
export const useLayer = (id: LayerId) =>
  useLayerPresence((state) => state.mounted[id]);
