import styles from './CameraModeHud.module.css';
import HudPanel from '../HudPanel/HudPanel';
import { useCameraStore } from '../../../store/useCameraStore';
import { CAMERA_MODE } from '../../../types/cameraModes.type';
import { useCoarsePointer } from '../../../hooks/useCoarsePointer';
import { orbitNearestBody } from '../../camera/orbitNearestBody';
import { useTouchFlight } from '../TouchFlight/useTouchFlight';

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
  ['A / D', 'Rotar a los lados'],
  ['E / Q', 'Rotar arriba / abajo'],
  ['W / S', 'Acercar / Alejar'],
  ['Z / C', 'Inclinar la vista'],
  ['Clic en el cuerpo', 'Volver a girar'],
  ['Esc', 'Cámara libre'],
] as const;

const TOUCH_ORBIT_CONTROLS = [
  ['Arrastrar', 'Rotar'],
  ['Pellizcar', 'Zoom'],
  ['Tocar un cuerpo', 'Viajar / volver a girar'],
  ['Volar', 'Cámara libre con sticks'],
] as const;

/**
 * Camera mode, with a switch between orbit and free flight, and its
 * controls folded away until asked for. On touch screens the free camera
 * has its own on-screen controls (TouchFlightControls), so this panel
 * steps aside.
 */
const CameraModeHud = () => {
  const mode = useCameraStore((state) => state.mode);
  const enterFreeMode = useCameraStore((state) => state.enterFreeMode);
  const touch = useCoarsePointer();
  const touchFlight = useTouchFlight();
  const isFree = mode === CAMERA_MODE.FREE;
  const controls = isFree
    ? FREE_CAMERA_CONTROLS
    : touch
      ? TOUCH_ORBIT_CONTROLS
      : ORBIT_CAMERA_CONTROLS;

  return (
    <HudPanel
      position="bottomLeft"
      defaultCollapsed
      visible={!touchFlight}
      className={styles.panel}
      contentLabel="controles"
      header={
        <div className={styles.mode}>
          <span className={styles.label}>Cámara</span>
          {/* A transition always ends in orbit mode, so it is shown as such. */}
          <span className={styles.value}>{isFree ? 'Libre' : 'Órbita'}</span>
          <button
            type="button"
            className={styles.switch}
            onClick={isFree ? orbitNearestBody : enterFreeMode}
            title={
              isFree
                ? 'Orbitar el cuerpo más cercano'
                : 'Volar con la cámara libre'
            }
          >
            {isFree ? 'Orbitar' : 'Volar'}
          </button>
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
