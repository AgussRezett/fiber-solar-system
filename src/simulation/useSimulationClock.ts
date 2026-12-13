import { create } from 'zustand';
import { REAL_TIME_RATE_INDEX, TIME_RATES } from './timeRates';

/**
 * Range in which the orbital elements (J2000) are still a good approximation.
 * The clock pauses at the edges.
 */
export const MIN_SIMULATION_MS = Date.UTC(1800, 0, 1);
export const MAX_SIMULATION_MS = Date.UTC(2200, 0, 1);
/** Within this of the wall clock, at real time, the simulation counts as live. */
const LIVE_TOLERANCE_MS = 2_000;

/** Wall-clock time with sub-millisecond precision (Date.now() is in whole ms,
 * which at 1 year/s is ~9 h of jitter between frames). */
export const getWallClockMs = () => performance.timeOrigin + performance.now();

interface SimulationClock {
  /**
   * The simulated time is linear between changes:
   * anchorSimMs + (wall - anchorWallMs) · rate. Only these anchors are stored;
   * nothing is written per frame, so the store never re-renders on its own.
   */
  anchorSimMs: number;
  anchorWallMs: number;
  rateIndex: number;
  paused: boolean;

  setRateIndex: (index: number) => void;
  togglePause: () => void;
  pauseAt: (simMs: number) => void;
  /** Moves to another date, keeping the rate and the pause. */
  jumpTo: (simMs: number) => void;
  /** Back to the current date, at real time. */
  goLive: () => void;
}

const clampSimMs = (ms: number) =>
  Math.min(MAX_SIMULATION_MS, Math.max(MIN_SIMULATION_MS, ms));

/** Simulated time (ms since the Unix epoch) for the given clock state. */
export const computeSimulationMs = (
  { anchorSimMs, anchorWallMs, rateIndex, paused }: SimulationClock,
  wallMs = getWallClockMs()
) =>
  paused
    ? anchorSimMs
    : clampSimMs(
        anchorSimMs + (wallMs - anchorWallMs) * TIME_RATES[rateIndex].rate
      );

/** Re-anchors at the current simulated time, so a change takes effect from now. */
const reanchor = (state: SimulationClock) => {
  const wallMs = getWallClockMs();
  return {
    anchorSimMs: computeSimulationMs(state, wallMs),
    anchorWallMs: wallMs,
  };
};

export const useSimulationClock = create<SimulationClock>((set) => ({
  anchorSimMs: getWallClockMs(),
  anchorWallMs: getWallClockMs(),
  rateIndex: REAL_TIME_RATE_INDEX,
  paused: false,

  setRateIndex: (index) =>
    set((state) => ({
      ...reanchor(state),
      rateIndex: Math.min(TIME_RATES.length - 1, Math.max(0, index)),
      paused: false,
    })),

  togglePause: () =>
    set((state) => ({ ...reanchor(state), paused: !state.paused })),

  pauseAt: (simMs) =>
    set({
      anchorSimMs: clampSimMs(simMs),
      anchorWallMs: getWallClockMs(),
      paused: true,
    }),

  jumpTo: (simMs) =>
    set({ anchorSimMs: clampSimMs(simMs), anchorWallMs: getWallClockMs() }),

  goLive: () =>
    set({
      anchorSimMs: getWallClockMs(),
      anchorWallMs: getWallClockMs(),
      rateIndex: REAL_TIME_RATE_INDEX,
      paused: false,
    }),
}));

export const getSimulationMs = () =>
  computeSimulationMs(useSimulationClock.getState());

/** Live: real time, running, and showing the current date. */
export const selectIsLive = (state: SimulationClock) =>
  !state.paused &&
  state.rateIndex === REAL_TIME_RATE_INDEX &&
  Math.abs(state.anchorSimMs - state.anchorWallMs) < LIVE_TOLERANCE_MS;
