import { useEffect } from 'react';
import { useHudStore } from '../../../store/useHudStore';
import { isTypingTarget } from '../../../utils/isTypingTarget';

/**
 * Passes the HUD's state to CSS (--hud-shown, --hud-dim: see index.css),
 * where every piece of the HUD takes its opacity from, and hides or shows
 * the HUD with the H key.
 */
export const useHudVisibility = () => {
  const hidden = useHudStore((state) => state.hidden);
  const opacity = useHudStore((state) => state.opacity);

  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--hud-shown', hidden ? '0' : '1');
    root.setProperty('--hud-dim', String(opacity));
  }, [hidden, opacity]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.code !== 'KeyH' ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isTypingTarget(event.target)
      ) {
        return;
      }
      useHudStore.getState().toggleHidden();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return hidden;
};
