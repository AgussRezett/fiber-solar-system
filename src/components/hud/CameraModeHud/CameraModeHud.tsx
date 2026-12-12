import styles from './CameraModeHud.module.css';
import { useCameraStore } from '../../../store/useCameraStore';
import { CAMERA_MODE } from '../../../types/cameraModes.type';

const FREE_CAMERA_CONTROLS = [
  ['Arrastrar', 'Mirar'],
  ['W A S D', 'Moverse'],
  ['Espacio / Ctrl', 'Subir / Bajar'],
  ['Shift', 'Acelerar'],
  ['Rueda + arrastrar', 'Velocidad'],
] as const;

const ORBIT_CAMERA_CONTROLS = [
  ['Arrastrar', 'Rotar'],
  ['Rueda', 'Zoom'],
  ['Clic en el cuerpo', 'Órbita automática'],
  ['Esc', 'Cámara libre'],
] as const;

const CameraModeHud = () => {
  const mode = useCameraStore((state) => state.mode);
  const autoOrbit = useCameraStore((state) => state.autoOrbit);
  const isFree = mode === CAMERA_MODE.FREE;
  const controls = isFree ? FREE_CAMERA_CONTROLS : ORBIT_CAMERA_CONTROLS;

  // A transition always ends in orbit mode, so it is shown as such.
  const modeLabel = isFree
    ? 'Libre'
    : autoOrbit
      ? 'Órbita automática'
      : 'Órbita';

  return (
    <div className={`${styles.container} ${styles.containerVisible}`}>
      <div className={styles.blurBackground} />
      <div className={styles.content}>
        <section className={styles.section}>
          <div className={styles.label}>Cámara</div>
          <div className={styles.value}>{modeLabel}</div>
        </section>

        <section className={styles.section}>
          <div className={styles.label}>Controles</div>

          <ul className={styles.controls}>
            {controls.map(([key, action]) => (
              <li key={key}>
                <span>{key}</span> {action}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};

export default CameraModeHud;
