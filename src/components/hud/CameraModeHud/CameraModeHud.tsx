import styles from './CameraModeHud.module.css';
import { useCameraStore } from '../../../store/useCameraStore';
import { CAMERA_MODE } from '../../../types/cameraModes.type';

const FREE_CAMERA_CONTROLS = [
  ['L Shift', 'Boost'],
  ['W A S D', 'Move'],
  ['Space', 'Up'],
  ['Ctrl', 'Down'],
] as const;

const CameraModeHud = () => {
  const mode = useCameraStore((state) => state.mode);
  const isFree = mode === CAMERA_MODE.FREE;
  // A transition always ends in orbit mode, so it is shown as such.
  const displayedMode = isFree ? CAMERA_MODE.FREE : CAMERA_MODE.ORBIT;

  return (
    <div className={`${styles.container} ${styles.containerVisible}`}>
      <div className={styles.blurBackground} />
      <div className={styles.content}>
        <section className={styles.section}>
          <div className={styles.label}>Camera Mode</div>
          <div className={styles.value}>{displayedMode}</div>
        </section>

        <section className={styles.section}>
          <div className={styles.label}>Controls</div>

          <ul className={styles.controls}>
            <li>
              <span>Mouse</span> Rotate / Zoom
            </li>
            {isFree &&
              FREE_CAMERA_CONTROLS.map(([key, action]) => (
                <li key={key}>
                  <span>{key}</span> {action}
                </li>
              ))}
            {!isFree && (
              <li>
                <span>Esc</span> Free camera
              </li>
            )}
          </ul>
        </section>
      </div>
    </div>
  );
};

export default CameraModeHud;
