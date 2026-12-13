import { useEffect, useState } from 'react';
import MiniSolarSystem from './MiniSolarSystem/MiniSolarSystem';
import logoUrl from '../../../../assets-src/brand/kepelar-logo-on-dark.svg';
import styles from './LoadingScreen.module.css';
import {
  selectLoadingProgress,
  useLoadingStore,
} from '../../../store/useLoadingStore';
import { useI18n } from '../../../i18n';

/** Must match the opacity transition in LoadingScreen.module.css. */
const FADE_OUT_MS = 500;

/**
 * Covers the scene until it is fully ready: textures downloaded, on the GPU
 * and shaders compiled (see SceneWarmup).
 */
const LoadingScreen = () => {
  const { t } = useI18n();
  const ready = useLoadingStore((state) => state.ready);
  const progress = useLoadingStore(selectLoadingProgress);
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => setMounted(false), FADE_OUT_MS);
    return () => clearTimeout(timer);
  }, [ready]);

  if (!mounted) return null;

  const percent = Math.round(progress * 100);

  return (
    <div
      className={`${styles.loadingScreen} ${ready ? styles.fadeOut : ''}`}
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={styles.animationWrapper}>
        <MiniSolarSystem />
      </div>

      <img className={styles.logo} src={logoUrl} alt="Kepelar" />
      <div className={styles.loadingText}>{t.loading}</div>
      <div className={styles.progressTrack}>
        <div
          className={styles.progressBar}
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>
    </div>
  );
};

export default LoadingScreen;
