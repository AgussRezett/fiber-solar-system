import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import TimelinePanel from './TimelinePanel';
import { useTouchFlight } from '../TouchFlight/useTouchFlight';
import styles from './TimeHud.module.css';
import {
  getSimulationMs,
  selectIsLive,
  useSimulationClock,
} from '../../../simulation/useSimulationClock';
import {
  REAL_TIME_RATE_INDEX,
  TIME_RATES,
} from '../../../simulation/timeRates';
import { useI18n } from '../../../i18n';

/** The clock's date and time, in the language's own format. */
const createClockFormat = (intl: string) => ({
  date: new Intl.DateTimeFormat(intl, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }),
  time: new Intl.DateTimeFormat(intl, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZoneName: 'short',
  }),
});

/**
 * Simulation date and speed, laid over the bottom of the scene without a
 * panel (like NASA Eyes). The date changes every frame, so it is written
 * straight to the DOM from an animation-frame loop instead of going through
 * React state (no re-render per frame). Clicking the date opens the
 * timeline (TimelinePanel).
 */
const TimeHud = () => {
  const { t, intl } = useI18n();
  const clockFormat = useMemo(() => createClockFormat(intl), [intl]);
  const rateIndex = useSimulationClock((state) => state.rateIndex);
  const paused = useSimulationClock((state) => state.paused);
  const isLive = useSimulationClock(selectIsLive);
  const setRateIndex = useSimulationClock((state) => state.setRateIndex);
  const togglePause = useSimulationClock((state) => state.togglePause);
  const goLive = useSimulationClock((state) => state.goLive);

  // Flying with the touch controls, the sticks take the bottom.
  const hidden = useTouchFlight();
  const [timelineOpen, setTimelineOpen] = useState(false);
  const closeTimeline = useCallback(() => setTimelineOpen(false), []);
  const toggleTimeline = () => setTimelineOpen((open) => !open);

  const dateRef = useRef<HTMLSpanElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    let lastDate = '';
    let lastTime = '';

    const render = () => {
      const date = new Date(getSimulationMs());
      const dateText = clockFormat.date.format(date);
      const timeText = clockFormat.time.format(date);
      if (dateRef.current && dateText !== lastDate) {
        dateRef.current.textContent = dateText;
        lastDate = dateText;
      }
      if (timeRef.current && timeText !== lastTime) {
        timeRef.current.textContent = timeText;
        lastTime = timeText;
      }
      frame = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(frame);
  }, [clockFormat]);

  const isRealRate = !paused && rateIndex === REAL_TIME_RATE_INDEX;
  const { rate, id: rateId } = TIME_RATES[rateIndex];
  const rateLabel = paused
    ? t.time.paused
    : `${rate < 0 ? '−' : ''}${t.time.rates[rateId]}`;

  return (
    <div className={`${styles.bar} ${hidden ? styles.hidden : ''}`}>
      <button
        type="button"
        className={`${styles.live} ${isLive ? styles.isLive : ''}`}
        onClick={goLive}
        disabled={isLive}
        title={isLive ? t.time.showingNow : t.time.backToNow}
      >
        <span className={styles.liveDot} aria-hidden />
        {t.time.live}
      </button>

      <button
        type="button"
        className={`${styles.clockButton} ${styles.date}`}
        onClick={toggleTimeline}
        aria-expanded={timelineOpen}
        title={t.time.chooseDate}
        data-timeline-toggle
      >
        <span ref={dateRef} />
      </button>

      <div className={styles.rate}>
        <span
          className={[
            styles.rateLabel,
            isRealRate ? styles.realRate : '',
            paused ? styles.pausedRate : '',
          ].join(' ')}
        >
          {rateLabel}
        </span>
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.control}
            onClick={() => setRateIndex(rateIndex - 1)}
            disabled={rateIndex === 0}
            title={t.time.slowerTitle}
            aria-label={t.time.slower}
          >
            ◀◀
          </button>
          <button
            type="button"
            className={styles.control}
            onClick={togglePause}
            title={paused ? t.time.resume : t.time.pause}
            aria-label={paused ? t.time.resume : t.time.pause}
          >
            {paused ? '▶' : '❚❚'}
          </button>
          <button
            type="button"
            className={styles.control}
            onClick={() => setRateIndex(rateIndex + 1)}
            disabled={rateIndex === TIME_RATES.length - 1}
            title={t.time.faster}
            aria-label={t.time.faster}
          >
            ▶▶
          </button>
        </div>
      </div>

      <button
        type="button"
        className={`${styles.clockButton} ${styles.time}`}
        onClick={toggleTimeline}
        aria-expanded={timelineOpen}
        title={t.time.chooseDate}
        data-timeline-toggle
      >
        <span ref={timeRef} />
      </button>

      {timelineOpen && <TimelinePanel onClose={closeTimeline} />}
    </div>
  );
};

export default TimeHud;
