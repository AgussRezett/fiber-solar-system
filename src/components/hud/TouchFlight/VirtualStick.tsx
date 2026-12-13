import { useRef } from 'react';
import styles from './TouchFlight.module.css';

/** Below this tilt (fraction of the range) the stick reads as centred. */
const DEAD_ZONE = 0.12;

interface Props {
  label: string;
  /** Tilt, -1..1 on each axis (y up), rescaled past the dead zone. */
  onChange: (x: number, y: number) => void;
  className?: string;
}

/**
 * An on-screen thumbstick: the knob follows the finger within the ring and
 * springs back on release. Written straight to the DOM, no re-renders.
 */
const VirtualStick = ({ label, onChange, className }: Props) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const pointerId = useRef<number | null>(null);

  const update = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    const knob = knobRef.current;
    if (!base || !knob) return;
    const rect = base.getBoundingClientRect();
    // The knob may go a quarter of its size past the ring.
    const range = rect.width / 2 - knob.offsetWidth / 4;
    const rawX = clientX - (rect.left + rect.width / 2);
    const rawY = clientY - (rect.top + rect.height / 2);
    const distance = Math.hypot(rawX, rawY);
    const reach = Math.min(distance, range);
    const directionX = distance > 0 ? rawX / distance : 0;
    const directionY = distance > 0 ? rawY / distance : 0;
    knob.style.transform = `translate(${directionX * reach}px, ${directionY * reach}px)`;

    const tilt = reach / range;
    const amount = tilt < DEAD_ZONE ? 0 : (tilt - DEAD_ZONE) / (1 - DEAD_ZONE);
    onChange(directionX * amount, -directionY * amount);
  };

  const release = () => {
    pointerId.current = null;
    if (knobRef.current) knobRef.current.style.transform = '';
    baseRef.current?.classList.remove(styles.held);
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      className={`${styles.stick} ${className ?? ''}`}
      role="application"
      aria-label={label}
      onPointerDown={(event) => {
        if (pointerId.current !== null) return;
        pointerId.current = event.pointerId;
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.classList.add(styles.held);
        update(event.clientX, event.clientY);
      }}
      onPointerMove={(event) => {
        if (event.pointerId === pointerId.current)
          update(event.clientX, event.clientY);
      }}
      onPointerUp={(event) => {
        if (event.pointerId === pointerId.current) release();
      }}
      onPointerCancel={(event) => {
        if (event.pointerId === pointerId.current) release();
      }}
    >
      <div ref={knobRef} className={styles.knob} />
    </div>
  );
};

export default VirtualStick;
