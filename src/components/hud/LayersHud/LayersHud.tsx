import styles from './LayersHud.module.css';
import HudPanel from '../HudPanel/HudPanel';
import { LAYERS, useLayersStore } from '../../../store/useLayersStore';

/** Switches for what the scene shows (remembered between visits). */
const LayersHud = () => {
  const visible = useLayersStore((state) => state.visible);
  const toggle = useLayersStore((state) => state.toggle);
  const hidden = LAYERS.filter(({ id }) => !visible[id]).length;

  return (
    <HudPanel
      position="inline"
      defaultCollapsed
      contentLabel="capas"
      header={
        <div className={styles.header}>
          <span className={styles.title}>Capas</span>
          {hidden > 0 && (
            <span className={styles.count}>
              {hidden} {hidden === 1 ? 'oculta' : 'ocultas'}
            </span>
          )}
        </div>
      }
    >
      <ul className={styles.list}>
        {LAYERS.map(({ id, label }) => (
          <li key={id}>
            <label className={styles.layer}>
              <span>{label}</span>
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
