import { useEffect, useRef } from 'react';
import styles from './NearestBodyReadout.module.css';
import { useCameraStore } from '../../../store/useCameraStore';
import { CAMERA_MODE } from '../../../types/cameraModes.type';
import { findNearestBody } from '../../camera/orbitNearestBody';
import { formatLabelDistance } from '../../objects/Celestial/labels/formatLabelDistance';
import { KM_TO_UNITS } from '../../../consts/scales';
import { useTouchFlight } from '../TouchFlight/useTouchFlight';
import { getBodyName, useI18n } from '../../../i18n';

/**
 * In the free camera, the body whose surface is closest and how far it is:
 * the one the user is flying to, whose own label steps aside once it fills
 * the view. Written straight to the DOM every frame (no React renders), and
 * only when the text changes.
 */
const NearestBodyReadout = () => {
  const { t } = useI18n();
  const free = useCameraStore((state) => state.mode === CAMERA_MODE.FREE);
  const touchFlight = useTouchFlight();
  const nameRef = useRef<HTMLSpanElement>(null);
  const distanceRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!free) return;
    let frame = 0;
    const update = () => {
      const nearest = findNearestBody();
      const name = getBodyName(t, nearest.id);
      const distance = Number.isFinite(nearest.distance)
        ? formatLabelDistance(Math.max(0, nearest.distance) / KM_TO_UNITS)
        : '';
      if (nameRef.current && nameRef.current.textContent !== name) {
        nameRef.current.textContent = name;
      }
      if (distanceRef.current && distanceRef.current.textContent !== distance) {
        distanceRef.current.textContent = distance;
      }
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [free, t]);

  if (!free) return null;

  return (
    <div
      className={`${styles.readout} ${touchFlight ? styles.touch : ''}`}
      aria-hidden
    >
      <span className={styles.caption}>{t.camera.nearest}</span>
      <span ref={nameRef} className={styles.name} />
      <span ref={distanceRef} className={styles.distance} />
    </div>
  );
};

export default NearestBodyReadout;
