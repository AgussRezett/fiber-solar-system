import { useState } from 'react';
import styles from './TargetHud.module.css';
import HudPanel from '../HudPanel/HudPanel';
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

/** Name and data of the focused body. Collapses down to its name. */
const TargetHud = () => {
  const focusTargetId = useCameraStore((state) => state.focusTargetId);
  const body = focusTargetId ? getBodyById(focusTargetId) : undefined;

  // Keep showing the last body while the panel fades out.
  const [shownBody, setShownBody] = useState(body);
  if (body && body !== shownBody) setShownBody(body);

  return (
    <HudPanel
      position="topLeft"
      visible={!!body}
      contentLabel="datos del cuerpo"
      header={
        shownBody && (
          <>
            <div className={styles.title}>{shownBody.name}</div>
            <div className={styles.subtitle}>
              <span
                className={styles.dot}
                style={{ background: shownBody.color }}
              />
              {BODY_TYPE_LABELS[shownBody.type]}
            </div>
          </>
        )
      }
    >
      {shownBody && (
        <div className={styles.row}>
          <span>Radio</span>
          <span>{formatKm(shownBody.radiusKm)} km</span>
        </div>
      )}
    </HudPanel>
  );
};

export default TargetHud;
