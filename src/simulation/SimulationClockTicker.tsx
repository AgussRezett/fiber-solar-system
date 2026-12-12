import { useFrame } from '@react-three/fiber';
import { CLOCK_FRAME_PRIORITY, sampleFrameTime } from './frameTime';
import {
  MAX_SIMULATION_MS,
  MIN_SIMULATION_MS,
  getSimulationMs,
  useSimulationClock,
} from './useSimulationClock';

/** Samples the simulation clock at the start of every frame. */
const SimulationClockTicker = () => {
  useFrame(() => {
    const ms = getSimulationMs();
    sampleFrameTime(ms);

    // Outside the valid range the clock stops at the edge.
    const clock = useSimulationClock.getState();
    const atEdge = ms <= MIN_SIMULATION_MS || ms >= MAX_SIMULATION_MS;
    if (atEdge && !clock.paused) clock.pauseAt(ms);
  }, CLOCK_FRAME_PRIORITY);

  return null;
};

export default SimulationClockTicker;
