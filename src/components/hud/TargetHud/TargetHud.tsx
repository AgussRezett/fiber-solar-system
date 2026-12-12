import { useState } from 'react';
import styles from './TargetHud.module.css';
import { useCameraStore } from '../../../store/useCameraStore';
import { getBodyById } from '../../../data/celestialBodies';
import type { CelestialBodyType } from '../../../types/celestialBody.type';

const BODY_TYPE_LABELS: Record<CelestialBodyType, string> = {
  star: 'Estrella',
  planet: 'Planeta',
  satellite: 'Satélite',
};

const formatKm = (value: number) =>
  value.toLocaleString('es-AR', { maximumFractionDigits: 0 });

const TargetHud = () => {
  const focusTargetId = useCameraStore((state) => state.focusTargetId);
  const body = focusTargetId ? getBodyById(focusTargetId) : undefined;

  // Keep showing the last body while the panel fades out.
  const [shownBody, setShownBody] = useState(body);
  if (body && body !== shownBody) setShownBody(body);

  const className = body
    ? `${styles.container} ${styles.containerVisible}`
    : styles.container;

  return (
    <div className={className}>
      <div className={styles.blurBackground} />
      {shownBody && (
        <div className={styles.content}>
          <div className={styles.title}>{shownBody.name}</div>
          <div className={styles.subtitle}>
            {BODY_TYPE_LABELS[shownBody.type]}
          </div>

          <div className={styles.separator} />

          <div className={styles.row}>
            <span>Radio</span>
            <span>{formatKm(shownBody.radiusKm)} km</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default TargetHud;
