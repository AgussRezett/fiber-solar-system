import styles from './LayersHud.module.css';
import HudPanel from '../HudPanel/HudPanel';
import { LAYER_IDS, useLayersStore } from '../../../store/useLayersStore';
import { MIN_HUD_OPACITY, useHudStore } from '../../../store/useHudStore';
import { useI18n } from '../../../i18n';

/**
 * Switches for what the scene shows, and how opaque the HUD is (remembered
 * between visits).
 */
const LayersHud = () => {
  const { t } = useI18n();
  const visible = useLayersStore((state) => state.visible);
  const toggle = useLayersStore((state) => state.toggle);
  const hidden = LAYER_IDS.filter((id) => !visible[id]).length;
  const opacity = useHudStore((state) => state.opacity);
  const setOpacity = useHudStore((state) => state.setOpacity);

  return (
    <HudPanel
      position="inline"
      defaultCollapsed
      contentLabel={t.layers.panelContent}
      header={
        <div className={styles.header}>
          <span className={styles.title}>{t.layers.title}</span>
          {hidden > 0 && (
            <span className={styles.count}>{t.layers.hidden(hidden)}</span>
          )}
        </div>
      }
    >
      <ul className={styles.list}>
        {LAYER_IDS.map((id) => (
          <li key={id}>
            <label className={styles.layer}>
              <span>{t.layers.names[id]}</span>
              <input
                type="checkbox"
                className={styles.switch}
                role="switch"
                checked={visible[id]}
                onChange={() => toggle(id)}
              />
            </label>
          </li>
        ))}
      </ul>
      <label className={styles.opacity}>
        <span className={styles.opacityHeader}>
          <span>{t.hud.opacity}</span>
          <span className={styles.opacityValue}>
            {Math.round(opacity * 100)}%
          </span>
        </span>
        <input
          type="range"
          className={styles.slider}
          min={MIN_HUD_OPACITY}
          max={1}
          step={0.05}
          value={opacity}
          onChange={(event) => setOpacity(Number(event.target.value))}
        />
      </label>
    </HudPanel>
  );
};

export default LayersHud;
