import { useId, useState, type ReactNode } from 'react';
import styles from './HudPanel.module.css';
import { ChevronIcon } from '../icons/icons';
import { useI18n } from '../../../i18n';

interface Props {
  /** Always visible, also while collapsed. */
  header: ReactNode;
  children: ReactNode;
  /** Fixed in a corner, or `inline` inside a layout of the HUD. */
  position: 'topLeft' | 'bottomLeft' | 'inline';
  defaultCollapsed?: boolean;
  /** Fades the whole panel out (e.g. when there is nothing to show). */
  visible?: boolean;
  /** What the panel holds (translated), for the toggle's accessible name. */
  contentLabel: string;
  /** Extra class for the panel, e.g. a different width. */
  className?: string;
}

/**
 * Glass panel for the HUD that can be collapsed down to its header, so it
 * only takes space while the user wants it. The content folds with a
 * height transition (grid rows 0fr ↔ 1fr), without measuring it.
 */
const HudPanel = ({
  header,
  children,
  position,
  defaultCollapsed = false,
  visible = true,
  contentLabel,
  className,
}: Props) => {
  const { t } = useI18n();
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const contentId = useId();

  return (
    <aside
      className={[
        styles.panel,
        styles[position],
        visible ? styles.visible : '',
        collapsed ? styles.collapsed : '',
        className ?? '',
      ].join(' ')}
      aria-hidden={!visible}
      inert={!visible}
    >
      <div className={styles.header}>
        <div className={styles.headerContent}>{header}</div>
        <button
          type="button"
          className={styles.toggle}
          onClick={() => setCollapsed((value) => !value)}
          aria-expanded={!collapsed}
          aria-controls={contentId}
          title={
            collapsed ? t.panel.show(contentLabel) : t.panel.hide(contentLabel)
          }
        >
          <ChevronIcon className={styles.chevron} />
        </button>
      </div>

      <div id={contentId} className={styles.body}>
        <div className={styles.bodyInner}>{children}</div>
      </div>
    </aside>
  );
};

export default HudPanel;
