import { en } from './messages/en';
import { es } from './messages/es';
import { pt } from './messages/pt';
import type { Messages } from './messages/types';

interface LocaleDefinition {
  /** Its own name, as the language menu lists it. */
  name: string;
  /** BCP 47 tag for numbers and dates (Intl). */
  intl: string;
  messages: Messages;
}

/**
 * The languages of the interface, in the order the menu lists them.
 *
 * To add one: copy messages/en into a folder of its own, translate it
 * (TypeScript points out any key missing or left over) and add it here.
 */
export const LOCALES = {
  en: { name: 'English', intl: 'en-US', messages: en },
  es: { name: 'Español', intl: 'es-AR', messages: es },
  pt: { name: 'Português', intl: 'pt-BR', messages: pt },
} satisfies Record<string, LocaleDefinition>;

export type Locale = keyof typeof LOCALES;

export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_CODES = Object.keys(LOCALES) as Locale[];

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && value in LOCALES;
