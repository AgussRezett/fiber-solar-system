import { useEffect, useMemo, useRef, useState } from 'react';
import styles from './TimelinePanel.module.css';
import {
  getSimulationMs,
  MAX_SIMULATION_MS,
  MIN_SIMULATION_MS,
  useSimulationClock,
} from '../../../simulation/useSimulationClock';
import { useCameraStore } from '../../../store/useCameraStore';
import { NOTABLE_EVENTS } from './notableEvents';
import { useI18n } from '../../../i18n';

const DAY_MS = 86_400_000;
const MIN_YEAR = new Date(MIN_SIMULATION_MS).getUTCFullYear();
const MAX_YEAR = new Date(MAX_SIMULATION_MS).getUTCFullYear();
/** Ticks under the timeline, every half century. */
const TICK_YEARS = Array.from(
  { length: Math.floor((MAX_YEAR - MIN_YEAR) / 50) + 1 },
  (_, index) => MIN_YEAR + index * 50
);

const toDateValue = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const toTimeValue = (ms: number) => new Date(ms).toISOString().slice(11, 16);
const tickPosition = (year: number) =>
  ((Date.UTC(year, 0, 1) - MIN_SIMULATION_MS) /
    (MAX_SIMULATION_MS - MIN_SIMULATION_MS)) *
  100;

interface Props {
  onClose: () => void;
}

/**
 * Popover over the clock to travel in time: a timeline across the whole
 * simulated range (1800–2200), an exact date and time (UTC) and a few
 * notable dates.
 */
const TimelinePanel = ({ onClose }: Props) => {
  const { t, intl } = useI18n();
  const eventDate = useMemo(
    () =>
      new Intl.DateTimeFormat(intl, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }),
    [intl]
  );
  const jumpTo = useSimulationClock((state) => state.jumpTo);
  const pauseAt = useSimulationClock((state) => state.pauseAt);
  const focusBody = useCameraStore((state) => state.focusBody);

  const [date, setDate] = useState(() => toDateValue(getSimulationMs()));
  const [time, setTime] = useState(() => toTimeValue(getSimulationMs()));
  const panelRef = useRef<HTMLDivElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
  const dragging = useRef(false);

  // The slider follows the clock, except while it is being dragged.
  useEffect(() => {
    let frame = 0;
    const follow = () => {
      const slider = sliderRef.current;
      if (slider && !dragging.current) {
        slider.value = String(
          Math.round((getSimulationMs() - MIN_SIMULATION_MS) / DAY_MS)
        );
      }
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, []);

  // Escape or a click outside closes it.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target)) return;
      // The clock's own toggle handles its clicks.
      if ((target as Element).closest?.('[data-timeline-toggle]')) return;
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [onClose]);

  const goToInputs = (event: React.FormEvent) => {
    event.preventDefault();
    const ms = Date.parse(`${date}T${time || '00:00'}:00Z`);
    if (Number.isFinite(ms)) jumpTo(ms);
  };

  const onSlide = (event: React.ChangeEvent<HTMLInputElement>) => {
    // Keeps the time of day: only the day changes.
    const timeOfDay = ((getSimulationMs() % DAY_MS) + DAY_MS) % DAY_MS;
    const ms =
      MIN_SIMULATION_MS + Number(event.target.value) * DAY_MS + timeOfDay;
    jumpTo(ms);
    setDate(toDateValue(ms));
  };

  return (
    <div
      ref={panelRef}
      className={styles.panel}
      role="dialog"
      aria-label={t.time.chooseDate}
    >
      <div className={styles.timeline}>
        <input
          ref={sliderRef}
          className={styles.slider}
          type="range"
          min={0}
          max={Math.round((MAX_SIMULATION_MS - MIN_SIMULATION_MS) / DAY_MS)}
          step={1}
          defaultValue={0}
          onPointerDown={() => (dragging.current = true)}
          onPointerUp={() => (dragging.current = false)}
          onBlur={() => (dragging.current = false)}
          onChange={onSlide}
          aria-label={t.time.timeline}
        />
        <div className={styles.ticks} aria-hidden>
          {TICK_YEARS.map((year) => (
            <span
              key={year}
              className={styles.tick}
              style={{ left: `${tickPosition(year)}%` }}
            >
              {year}
            </span>
          ))}
        </div>
      </div>

      <form className={styles.exact} onSubmit={goToInputs}>
        <input
          className={styles.field}
          type="date"
          value={date}
          min={toDateValue(MIN_SIMULATION_MS)}
          max={toDateValue(MAX_SIMULATION_MS - DAY_MS)}
          onChange={(event) => setDate(event.target.value)}
          aria-label={t.time.dateUtc}
          required
        />
        <input
          className={styles.field}
          type="time"
          value={time}
          onChange={(event) => setTime(event.target.value)}
          aria-label={t.time.timeUtc}
        />
        <span className={styles.zone}>UTC</span>
        <button type="submit" className={styles.go}>
          {t.time.go}
        </button>
      </form>

      <div className={styles.events}>
        <span className={styles.heading}>{t.time.notableDates}</span>
        {NOTABLE_EVENTS.map((event) => {
          const ms = Date.parse(event.utc);
          return (
            <button
              key={event.utc}
              type="button"
              className={styles.event}
              onClick={() => {
                // Paused, so the moment does not slip away.
                pauseAt(ms);
                focusBody(event.bodyId, { approach: true });
                setDate(toDateValue(ms));
                setTime(toTimeValue(ms));
              }}
            >
              <span>{t.time.events[event.kind]}</span>
              <span className={styles.eventDate}>{eventDate.format(ms)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default TimelinePanel;
