import { create } from 'zustand';

/**
 * Startup stages, in order. Weights reflect how long each one usually takes,
 * so the progress bar moves at a steady pace.
 */
const STAGE_WEIGHTS = {
  download: 0.85,
  upload: 0.12,
  compile: 0.03,
} as const;

export type LoadingStage = keyof typeof STAGE_WEIGHTS;

interface LoadingStore {
  /** Completion of each stage, 0..1. Never goes backwards. */
  stages: Record<LoadingStage, number>;
  /** Everything is downloaded, on the GPU and compiled, and frames are flowing. */
  ready: boolean;
  setStageProgress: (stage: LoadingStage, value: number) => void;
  markReady: () => void;
}

export const useLoadingStore = create<LoadingStore>((set) => ({
  stages: { download: 0, upload: 0, compile: 0 },
  ready: false,

  setStageProgress: (stage, value) =>
    set((state) => {
      const next = Math.min(1, Math.max(state.stages[stage], value));
      if (next === state.stages[stage]) return state;
      return { stages: { ...state.stages, [stage]: next } };
    }),

  markReady: () => set({ ready: true }),
}));

/** Overall progress, 0..1. */
export const selectLoadingProgress = ({ stages }: LoadingStore) =>
  (Object.keys(STAGE_WEIGHTS) as LoadingStage[]).reduce(
    (total, stage) => total + stages[stage] * STAGE_WEIGHTS[stage],
    0
  );
