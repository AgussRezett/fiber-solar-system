import { useEffect, useRef } from 'react';
import styles from './TimeHud.module.css';
import {
  getSimulationMs,
  selectIsLive,
  useSimulationClock,
} from '../../../simulation/useSimulationClock';
import { TIME_RATES } from '../../../simulation/timeRates';

const DATE_FORMAT = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});
const TIME_FORMAT = new Intl.DateTimeFormat('es-AR', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
  timeZoneName: 'short',
});

/**
 * Date of the simulation and its speed controls. The date changes every
 * frame, so it is written straight to the DOM from an animation-frame loop
 * instead of going through React state (no re-render per frame).
 */
const TimeHud = () => {
  const rateIndex = useSimulationClock((state) => state.rateIndex);
  const paused = useSimulationClock((state) => state.paused);
  const isLive = useSimulationClock(selectIsLive);
  const setRateIndex = useSimulationClock((state) => state.setRateIndex);
  const togglePause = useSimulationClock((state) => state.togglePause);
  const goLive = useSimulationClock((state) => state.goLive);

  const dateRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    let lastDate = '';
    let lastTime = '';

    const render = () => {
      const date = new Date(getSimulationMs());
      const dateText = DATE_FORMAT.format(date);
      const timeText = TIME_FORMAT.format(date);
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
  }, []);

  const rateLabel = paused ? 'En pausa' : TIME_RATES[rateIndex].label;

  return (
    <div className={styles.container}>
      <div className={styles.blurBackground} />
      <div className={styles.content}>
        <div className={styles.clock}>
          <div ref={dateRef} className={styles.date} />
          <div ref={timeRef} className={styles.time} />
        </div>

        <div className={styles.controls}>
          <button
            type="button"
            className={styles.button}
            onClick={() => setRateIndex(rateIndex - 1)}
            disabled={rateIndex === 0}
            title="Más lento / hacia atrás"
            aria-label="Más lento"
          >
            ◀◀
          </button>
          <button
            type="button"
            className={styles.button}
            onClick={togglePause}
            title={paused ? 'Reanudar' : 'Pausar'}
            aria-label={paused ? 'Reanudar' : 'Pausar'}
          >
            {paused ? '▶' : '❚❚'}
          </button>
          <button
            type="button"
            className={styles.button}
            onClick={() => setRateIndex(rateIndex + 1)}
            disabled={rateIndex === TIME_RATES.length - 1}
            title="Más rápido"
            aria-label="Más rápido"
          >
            ▶▶
          </button>
        </div>

        <div className={styles.footer}>
          <span className={styles.rate}>{rateLabel}</span>
          <button
            type="button"
            className={`${styles.liveButton} ${isLive ? styles.live : ''}`}
            onClick={goLive}
            disabled={isLive}
            title="Volver a la fecha y hora actuales"
          >
            Ahora
          </button>
        </div>
      </div>
    </div>
  );
};

export default TimeHud;
