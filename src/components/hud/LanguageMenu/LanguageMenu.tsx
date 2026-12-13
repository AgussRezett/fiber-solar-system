import { useEffect, useId, useRef, useState } from 'react';
import styles from './LanguageMenu.module.css';
import { CheckIcon } from '../icons/icons';
import {
  LOCALE_CODES,
  LOCALES,
  useI18n,
  useLocaleStore,
  type Locale,
} from '../../../i18n';

/**
 * The language of the interface: a button with the current one's code that
 * opens the list of languages, each in its own name. Arrows move through
 * the list, Escape or a click outside closes it.
 */
const LanguageMenu = () => {
  const { t, locale } = useI18n();
  const setLocale = useLocaleStore((state) => state.setLocale);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const menuId = useId();

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };

  // Opened: the current language takes the focus.
  useEffect(() => {
    if (!open) return;
    menuRef.current
      ?.querySelector<HTMLElement>('[aria-checked="true"]')
      ?.focus();
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const choose = (code: Locale) => {
    setLocale(code);
    close(true);
  };

  const onMenuKeyDown = (event: React.KeyboardEvent) => {
    const items = [
      ...(menuRef.current?.querySelectorAll<HTMLElement>(
        '[role=menuitemradio]'
      ) ?? []),
    ];
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      items[(index + step + items.length) % items.length]?.focus();
    } else if (event.key === 'Escape') {
      // Escape closes the menu only: it does not also switch to the free
      // camera (its shortcut).
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (event.key === 'Tab') {
      close(false);
    }
  };

  return (
    <div ref={rootRef} className={styles.wrapper}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.button}
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`${t.language.label}: ${LOCALES[locale].name}`}
        title={t.language.label}
      >
        {locale}
      </button>

      {open && (
        <ul
          ref={menuRef}
          id={menuId}
          className={styles.menu}
          role="menu"
          aria-label={t.language.label}
          onKeyDown={onMenuKeyDown}
        >
          {LOCALE_CODES.map((code) => (
            <li
              key={code}
              role="menuitemradio"
              aria-checked={code === locale}
              tabIndex={-1}
              lang={code}
              className={styles.item}
              onClick={() => choose(code)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  choose(code);
                }
              }}
            >
              <span>{LOCALES[code].name}</span>
              {code === locale && <CheckIcon className={styles.check} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default LanguageMenu;
