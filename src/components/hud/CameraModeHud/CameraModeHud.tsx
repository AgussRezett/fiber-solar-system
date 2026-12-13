import styles from './CameraModeHud.module.css';
import HudPanel from '../HudPanel/HudPanel';
import { useCameraStore } from '../../../store/useCameraStore';
import { CAMERA_MODE } from '../../../types/cameraModes.type';

const FREE_CAMERA_CONTROLS = [
  ['Arrastrar', 'Mirar'],
  ['W A S D / flechas', 'Moverse'],
  ['E / Q', 'Subir / Bajar'],
  ['Shift', 'Acelerar'],
  ['Rueda', 'Avanzar / Retroceder'],
  ['Rueda + arrastrar', 'Velocidad'],
] as const;

const ORBIT_CAMERA_CONTROLS = [
  ['Arrastrar', 'Rotar'],
  ['Rueda', 'Zoom'],
  ['Clic en el cuerpo', 'Volver a girar'],
  ['Esc', 'Cámara libre'],
] as const;

/** Camera mode, with its controls folded away until asked for. */
const CameraModeHud = () => {
  const mode = useCameraStore((state) => state.mode);
  const isFree = mode === CAMERA_MODE.FREE;
  const controls = isFree ? FREE_CAMERA_CONTROLS : ORBIT_CAMERA_CONTROLS;

  return (
    <HudPanel
      position="bottomLeft"
      defaultCollapsed
      contentLabel="controles"
      header={
        <div className={styles.mode}>
          <span className={styles.label}>Cámara</span>
          {/* A transition always ends in orbit mode, so it is shown as such. */}
          <span className={styles.value}>{isFree ? 'Libre' : 'Órbita'}</span>
        </div>
      }
    >
      <ul className={styles.controls}>
        {controls.map(([key, action]) => (
          <li key={key}>
            <span>{key}</span> {action}
          </li>
        ))}
      </ul>
    </HudPanel>
  );
};

export default CameraModeHud;
