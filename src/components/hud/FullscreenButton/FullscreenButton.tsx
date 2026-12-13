import { useEffect, useState } from 'react';
import styles from './FullscreenButton.module.css';
import {
  FULLSCREEN_EVENTS,
  isFullscreen,
  isFullscreenSupported,
  isStandalone,
  toggleFullscreen,
} from './fullscreen';

/**
 * Fullscreen on and off. Where a page cannot go fullscreen (Safari on
 * iPhone), it explains how to add Solaris to the home screen, from where
 * it opens without the browser's bars.
 */
const FullscreenButton = () => {
  const [fullscreen, setFullscreen] = useState(isFullscreen);
  const [showTip, setShowTip] = useState(false);
  const supported = isFullscreenSupported();

  useEffect(() => {
    const update = () => setFullscreen(isFullscreen());
    FULLSCREEN_EVENTS.forEach((name) =>
      document.addEventListener(name, update)
    );
    return () =>
      FULLSCREEN_EVENTS.forEach((name) =>
        document.removeEventListener(name, update)
      );
  }, []);

  // Nothing to do from the home screen.
  if (!supported && isStandalone()) return null;

  const label = fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa';

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        onClick={() => {
          if (supported) {
            toggleFullscreen().catch((error: unknown) => console.warn(error));
          } else {
            setShowTip((shown) => !shown);
          }
        }}
        title={label}
        aria-label={label}
        aria-expanded={supported ? undefined : showTip}
      >
        <span
          className={`${styles.icon} ${fullscreen ? styles.exit : ''}`}
          aria-hidden
        />
      </button>
      {showTip && (
        <p className={styles.tip} role="status">
          Este navegador no deja ver una página en pantalla completa. Tocá{' '}
          <strong>Compartir</strong> y <strong>Agregar a inicio</strong>: desde
          ese ícono Solaris se abre sin las barras del navegador.
        </p>
      )}
    </div>
  );
};

export default FullscreenButton;
