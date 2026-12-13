import { useEffect, useId, useMemo, useRef, useState } from 'react';
import styles from './BodySearch.module.css';
import { searchBodies } from './searchBodies';
import { SearchIcon } from '../icons/icons';
import { useCameraStore } from '../../../store/useCameraStore';
import { useI18n } from '../../../i18n';
import { isTypingTarget } from '../../../utils/isTypingTarget';

/**
 * Search box for every body: type part of a name (accents optional, in any
 * language), pick with the arrows and Enter or a click, and the camera
 * flies there. "/" focuses it from anywhere; Escape leaves it.
 */
const BodySearch = () => {
  const i18n = useI18n();
  const { t } = i18n;
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const focusBody = useCameraStore((state) => state.focusBody);

  const results = useMemo(() => searchBodies(query, i18n), [query, i18n]);
  const activeIndex = Math.min(active, results.length - 1);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || isTypingTarget(event.target)) return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Keeps the highlighted result in view while moving with the arrows.
  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const select = (id: string) => {
    focusBody(id, { approach: true });
    setQuery('');
    setOpen(false);
    inputRef.current?.blur();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((activeIndex + step + results.length) % results.length);
    } else if (event.key === 'Enter') {
      const result = results[activeIndex];
      if (result) select(result.body.id);
    } else if (event.key === 'Escape') {
      setQuery('');
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const showList = open && results.length > 0;

  return (
    <div className={styles.search}>
      <div className={styles.field}>
        <SearchIcon className={styles.icon} />
        <input
          ref={inputRef}
          className={styles.input}
          // Not type="search": Escape would clear it and reopen the list.
          type="text"
          inputMode="search"
          enterKeyHint="go"
          placeholder={t.search.placeholder}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          // Late enough for a click on a result to land first.
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-label={t.search.placeholder}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            showList ? `${listId}-${activeIndex}` : undefined
          }
          autoComplete="off"
          spellCheck={false}
        />
        {!open && <kbd className={styles.shortcut}>/</kbd>}
      </div>

      {showList && (
        <ul ref={listRef} id={listId} className={styles.results} role="listbox">
          {results.map(({ body, name, detail }, index) => (
            <li
              key={body.id}
              id={`${listId}-${index}`}
              data-index={index}
              role="option"
              aria-selected={index === activeIndex}
              className={`${styles.result} ${index === activeIndex ? styles.active : ''}`}
              // mousedown, not click: it fires before the input loses focus.
              onMouseDown={(event) => {
                event.preventDefault();
                select(body.id);
              }}
              onMouseMove={() => setActive(index)}
            >
              <span
                className={styles.dot}
                style={{ backgroundColor: body.color }}
                aria-hidden
              />
              <span className={styles.name}>{name}</span>
              <span className={styles.detail}>{detail}</span>
            </li>
          ))}
        </ul>
      )}
      {open && results.length === 0 && (
        <p className={styles.empty}>{t.search.noResults}</p>
      )}
    </div>
  );
};

export default BodySearch;
