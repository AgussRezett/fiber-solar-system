import { dateToJulianDay } from '../components/objects/Celestial/utils/dateToJulian';
import { getSimulationMs } from './useSimulationClock';

/**
 * Order of the per-frame work that depends on simulated time: the clock is
 * sampled first, then the bodies move, then the orbit controls follow them
 * (ORBIT_CONTROLS_FRAME_PRIORITY = -1).
 */
export const CLOCK_FRAME_PRIORITY = -4;
export const BODY_MOTION_FRAME_PRIORITY = -3;

/** Days since J2000.0, the epoch of the orbital elements. */
const J2000_JULIAN_DAY = 2451545.0;

/**
 * Simulated time of the frame being rendered. Sampled once per frame, so
 * every body is placed at exactly the same instant.
 */
const frameTime = {
  ms: getSimulationMs(),
  julianDay: dateToJulianDay(new Date(getSimulationMs())),
};

/** Called once per frame by SimulationClockTicker. */
export const sampleFrameTime = (ms: number) => {
  frameTime.ms = ms;
  frameTime.julianDay = dateToJulianDay(new Date(ms));
};

/** Julian day of the current frame. */
export const getFrameJulianDay = () => frameTime.julianDay;

/** Hours since J2000 for the current frame (for spins). */
export const getFrameHoursSinceJ2000 = () =>
  (frameTime.julianDay - J2000_JULIAN_DAY) * 24;
