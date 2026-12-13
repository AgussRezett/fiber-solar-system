import { useEffect, useState } from 'react';
import styles from './HudVisibility.module.css';
import { EyeIcon } from '../icons/icons';
import { useHudStore } from '../../../store/useHudStore';
import { useI18n } from '../../../i18n';

/** After the last sign of the user, the button stays this long (ms). */
const AWAKE_MS = 2500;
/** A touch shorter and stiller than this is a tap, not a drag of the view. */
const TAP_MS = 300;
const TAP_PX = 10;

/**
 * While the HUD is hidden, the way back: a button in the corner that comes
 * up when the mouse moves (not while it drags the view) or the screen is
 * tapped, and goes away again on its own.
 */
const ShowHudButton = () => {
  const { t } = useI18n();
  const hidden = useHudStore((state) => state.hidden);
  const toggleHidden = useHudStore((state) => state.toggleHidden);
  const [awake, setAwake] = useState(false);

  useEffect(() => {
    if (!hidden) return;
    const sleep = () => setAwake(false);
    // A leftover from the last time it was hidden goes away too.
    let timer = window.setTimeout(sleep, AWAKE_MS);
    const wake = () => {
      setAwake(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(sleep, AWAKE_MS);
    };

    let down: { x: number; y: number; time: number } | null = null;
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.buttons === 0) wake();
    };
    const onPointerDown = (event: PointerEvent) => {
      down = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    };
    const onPointerUp = (event: PointerEvent) => {
      const tap =
        event.pointerType !== 'mouse' &&
        down !== null &&
        event.timeStamp - down.time < TAP_MS &&
        Math.hypot(event.clientX - down.x, event.clientY - down.y) < TAP_PX;
      down = null;
      if (tap) wake();
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [hidden]);

  const shown = hidden && awake;
  return (
    <div className={`${styles.reveal} ${shown ? styles.awake : ''}`}>
      <button
        type="button"
        className={styles.button}
        onClick={toggleHidden}
        title={t.hud.show}
        aria-label={t.hud.show}
        tabIndex={shown ? 0 : -1}
      >
        <EyeIcon />
      </button>
    </div>
  );
};

export default ShowHudButton;
