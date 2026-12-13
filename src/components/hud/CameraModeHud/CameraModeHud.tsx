import styles from './CameraModeHud.module.css';
import HudPanel from '../HudPanel/HudPanel';
import { useCameraStore } from '../../../store/useCameraStore';
import { CAMERA_MODE } from '../../../types/cameraModes.type';
import { useCoarsePointer } from '../../../hooks/useCoarsePointer';
import { orbitNearestBody } from '../../camera/orbitNearestBody';
import { useTouchFlight } from '../TouchFlight/useTouchFlight';
import { useI18n } from '../../../i18n';

/**
 * Camera mode, with a switch between orbit and free flight, and its
 * controls folded away until asked for. On touch screens the free camera
 * has its own on-screen controls (TouchFlightControls), so this panel
 * steps aside.
 */
const CameraModeHud = () => {
  const { t } = useI18n();
  const mode = useCameraStore((state) => state.mode);
  const enterFreeMode = useCameraStore((state) => state.enterFreeMode);
  const touch = useCoarsePointer();
  const touchFlight = useTouchFlight();
  const isFree = mode === CAMERA_MODE.FREE;
  const controls = isFree
    ? t.camera.controls.free
    : touch
      ? t.camera.controls.orbitTouch
      : t.camera.controls.orbit;

  return (
    <HudPanel
      position="bottomLeft"
      defaultCollapsed
      visible={!touchFlight}
      className={styles.panel}
      contentLabel={t.camera.panelContent}
      header={
        <div className={styles.mode}>
          <span className={styles.label}>{t.camera.label}</span>
          {/* A transition always ends in orbit mode, so it is shown as such. */}
          <span className={styles.value}>
            {isFree ? t.camera.free : t.camera.orbit}
          </span>
          <button
            type="button"
            className={styles.switch}
            onClick={isFree ? orbitNearestBody : enterFreeMode}
            title={isFree ? t.camera.orbitTitle : t.camera.flyTitle}
          >
            {isFree ? t.camera.orbitAction : t.camera.fly}
          </button>
        </div>
      }
    >
      <ul className={styles.controls}>
        {controls.map(([key, action]) => (
          <li key={key}>
            <kbd>{key}</kbd> {action}
          </li>
        ))}
      </ul>
    </HudPanel>
  );
};

export default CameraModeHud;
