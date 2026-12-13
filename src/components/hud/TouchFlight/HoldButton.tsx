import type { ReactNode } from 'react';
import styles from './TouchFlight.module.css';

interface Props {
  label: string;
  onHold: (held: boolean) => void;
  children: ReactNode;
  className?: string;
}

/** A button that acts while it is pressed, like a key held down. */
const HoldButton = ({ label, onHold, children, className }: Props) => (
  <button
    type="button"
    className={`${styles.holdButton} ${className ?? ''}`}
    aria-label={label}
    onPointerDown={(event) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.classList.add(styles.held);
      onHold(true);
    }}
    onPointerUp={(event) => {
      event.currentTarget.classList.remove(styles.held);
      onHold(false);
    }}
    onPointerCancel={(event) => {
      event.currentTarget.classList.remove(styles.held);
      onHold(false);
    }}
    // Long presses open no menu.
    onContextMenu={(event) => event.preventDefault()}
  >
    {children}
  </button>
);

export default HoldButton;
