import { LOCALES, type Locale } from './locales';
import type { Messages } from './messages/types';
import { useLocaleStore } from './useLocaleStore';

export interface I18n {
  locale: Locale;
  /** BCP 47 tag for Intl (numbers, dates). */
  intl: string;
  /** The texts, by key: `t.search.placeholder`, `t.layers.hidden(2)`. */
  t: Messages;
}

/** One object per language: stable, so it can go in hook dependencies. */
const I18N_BY_LOCALE = Object.fromEntries(
  Object.entries(LOCALES).map(([locale, { intl, messages }]) => [
    locale,
    { locale, intl, t: messages },
  ])
) as Record<Locale, I18n>;

/** The current language's texts; re-renders when the language changes. */
export const useI18n = (): I18n =>
  I18N_BY_LOCALE[useLocaleStore((state) => state.locale)];

/** The same, outside React (read when needed: it does not subscribe). */
export const getI18n = (): I18n =>
  I18N_BY_LOCALE[useLocaleStore.getState().locale];

type BodyTexts = Record<string, { name: string; description: string }>;

/** Name and description of a body, by its id in data/solarSystem.json. */
export const getBodyText = (t: Messages, id: string) =>
  (t.bodies as BodyTexts)[id] as BodyTexts[string] | undefined;

/** A body's name, or its id if the messages lack it. */
export const getBodyName = (t: Messages, id: string) =>
  getBodyText(t, id)?.name ?? id;
