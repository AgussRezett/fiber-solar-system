import { useEffect, useState } from 'react';
import styles from './FullscreenButton.module.css';
import { CollapseIcon, ExpandIcon } from '../icons/icons';
import { RichText, useI18n } from '../../../i18n';
import {
  FULLSCREEN_EVENTS,
  isFullscreen,
  isFullscreenSupported,
  isStandalone,
  toggleFullscreen,
} from './fullscreen';

/**
 * Fullscreen on and off. Where a page cannot go fullscreen (Safari on
 * iPhone), it explains how to add Kepelar to the home screen, from where
 * it opens without the browser's bars.
 */
const FullscreenButton = () => {
  const { t } = useI18n();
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

  const label = fullscreen ? t.fullscreen.exit : t.fullscreen.enter;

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
        {fullscreen ? <CollapseIcon /> : <ExpandIcon />}
      </button>
      {showTip && (
        <p className={styles.tip} role="status">
          <RichText text={t.fullscreen.unsupportedTip} />
        </p>
      )}
    </div>
  );
};

export default FullscreenButton;
