import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_LOCALE, isLocale, type Locale } from './locales';

interface LocaleStore {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

/** The language of the interface, remembered between visits. */
export const useLocaleStore = create<LocaleStore>()(
  persist(
    (set) => ({
      locale: DEFAULT_LOCALE,
      setLocale: (locale) => set({ locale }),
    }),
    {
      name: 'solaris-locale',
      partialize: (state) => ({ locale: state.locale }),
      // A language that is no longer offered falls back to the default.
      merge: (persisted, current) => {
        const locale = (persisted as Partial<LocaleStore> | undefined)?.locale;
        return {
          ...current,
          locale: isLocale(locale) ? locale : current.locale,
        };
      },
    }
  )
);

// The page's language follows (screen readers, hyphenation, spell check).
const applyDocumentLanguage = (locale: Locale) => {
  document.documentElement.lang = locale;
};
applyDocumentLanguage(useLocaleStore.getState().locale);
useLocaleStore.subscribe((state) => applyDocumentLanguage(state.locale));
