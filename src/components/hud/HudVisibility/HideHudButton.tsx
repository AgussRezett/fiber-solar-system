import styles from './HudVisibility.module.css';
import { EyeOffIcon } from '../icons/icons';
import { useHudStore } from '../../../store/useHudStore';
import { useI18n } from '../../../i18n';

/** Takes the whole HUD out of the way, to just look (also the H key). */
const HideHudButton = () => {
  const { t } = useI18n();
  const toggleHidden = useHudStore((state) => state.toggleHidden);
  return (
    <button
      type="button"
      className={styles.button}
      onClick={toggleHidden}
      title={t.hud.hide}
      aria-label={t.hud.hide}
    >
      <EyeOffIcon />
    </button>
  );
};

export default HideHudButton;
