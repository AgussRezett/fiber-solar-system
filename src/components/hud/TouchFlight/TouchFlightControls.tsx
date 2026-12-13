import { useEffect, useState } from 'react';
import styles from './TouchFlight.module.css';
import VirtualStick from './VirtualStick';
import HoldButton from './HoldButton';
import { useTouchFlight } from './useTouchFlight';
import { flightInput, resetFlightInput } from '../../camera/flightInput';
import { orbitNearestBody } from '../../camera/orbitNearestBody';

/** The hint at the top fades after this long (ms). */
const HINT_MS = 4500;

let upHeld = false;
let downHeld = false;
const updateVertical = () => {
  flightInput.vertical = (upHeld ? 1 : 0) - (downHeld ? 1 : 0);
};

/**
 * Game-like controls for the free camera on touch screens: the left stick
 * moves (like WASD), the right one turns the view (a finger dragged over
 * the scene does too), buttons go up and down (E / Q) and boost (Shift),
 * and "Órbita" lands on the nearest body.
 */
const TouchFlightControls = () => {
  const active = useTouchFlight();
  const [hintVisible, setHintVisible] = useState(true);

  // Nothing stays pressed when the controls go away.
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => setHintVisible(false), HINT_MS);
    return () => {
      window.clearTimeout(timer);
      upHeld = false;
      downHeld = false;
      resetFlightInput();
      setHintVisible(true);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div className={styles.controls}>
      <button type="button" className={styles.exit} onClick={orbitNearestBody}>
        <span className={styles.exitIcon} aria-hidden />
        Órbita
      </button>

      <p className={`${styles.hint} ${hintVisible ? '' : styles.hidden}`}>
        Stick izquierdo: moverte · derecho o arrastrar: mirar
      </p>

      <div className={`${styles.cluster} ${styles.left}`}>
        <VirtualStick
          label="Moverse"
          onChange={(x, y) => {
            flightInput.move.x = x;
            flightInput.move.y = y;
          }}
        />
      </div>

      <div className={`${styles.cluster} ${styles.right}`}>
        <div className={styles.buttons}>
          <HoldButton
            label="Turbo"
            className={styles.boost}
            onHold={(held) => (flightInput.boost = held)}
          >
            Turbo
          </HoldButton>
          <HoldButton
            label="Subir"
            onHold={(held) => {
              upHeld = held;
              updateVertical();
            }}
          >
            <span className={`${styles.arrow} ${styles.up}`} aria-hidden />
          </HoldButton>
          <HoldButton
            label="Bajar"
            onHold={(held) => {
              downHeld = held;
              updateVertical();
            }}
          >
            <span className={`${styles.arrow} ${styles.down}`} aria-hidden />
          </HoldButton>
        </div>
        <VirtualStick
          label="Mirar"
          onChange={(x, y) => {
            flightInput.look.x = x;
            flightInput.look.y = y;
          }}
        />
      </div>
    </div>
  );
};

export default TouchFlightControls;
