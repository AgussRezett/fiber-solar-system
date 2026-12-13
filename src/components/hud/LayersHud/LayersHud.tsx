import styles from './LayersHud.module.css';
import HudPanel from '../HudPanel/HudPanel';
import { LAYER_IDS, useLayersStore } from '../../../store/useLayersStore';
import { useI18n } from '../../../i18n';

/** Switches for what the scene shows (remembered between visits). */
const LayersHud = () => {
  const { t } = useI18n();
  const visible = useLayersStore((state) => state.visible);
  const toggle = useLayersStore((state) => state.toggle);
  const hidden = LAYER_IDS.filter((id) => !visible[id]).length;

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
    </HudPanel>
  );
};

export default LayersHud;
