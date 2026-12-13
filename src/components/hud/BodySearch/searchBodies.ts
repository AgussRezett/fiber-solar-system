import { CELESTIAL_BODIES } from '../../../data/celestialBodies';
import { getBodyName, LOCALES, type I18n, type Locale } from '../../../i18n';
import type { CelestialBodyData } from '../../../types/celestialBody.type';

export interface SearchResult {
  body: CelestialBodyData;
  name: string;
  /** "Moon of Jupiter", "Planet"... */
  detail: string;
}

interface Entry {
  result: SearchResult;
  name: string;
  /** Its names in the other languages: "moon" finds the Luna too. */
  otherNames: string[];
  /** Also found by its parent's name: "saturn" lists its moons. */
  parent: string;
  type: string;
}

/** Lower case and without accents: "jupiter" finds "Júpiter". */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

const allMessages = Object.values(LOCALES).map(({ messages }) => messages);

const buildEntries = ({ t }: I18n): Entry[] =>
  CELESTIAL_BODIES.map((body) => {
    const name = getBodyName(t, body.id);
    const type = t.bodyTypes[body.type];
    const parentName =
      body.type === 'satellite' && body.parentId
        ? getBodyName(t, body.parentId)
        : '';
    return {
      result: {
        body,
        name,
        detail:
          parentName && body.parentId
            ? t.search.moonOf(parentName, body.parentId)
            : type,
      },
      name: normalize(name),
      otherNames: allMessages
        .map((messages) => normalize(getBodyName(messages, body.id)))
        .filter((other) => other !== normalize(name)),
      parent: normalize(parentName),
      type: normalize(type),
    };
  });

/** Built once per language, the first time it is searched in. */
const entriesByLocale = new Map<Locale, Entry[]>();
const getEntries = (i18n: I18n) => {
  let entries = entriesByLocale.get(i18n.locale);
  if (!entries) {
    entries = buildEntries(i18n);
    entriesByLocale.set(i18n.locale, entries);
  }
  return entries;
};

/**
 * Bodies matching the query, best first: names that start with it, then
 * names with a word that does, then names containing it (or a name in
 * another language starting with it), then bodies whose parent or type
 * matches ("jupiter" also lists the Galilean moons). With nothing typed:
 * the Sun, the planets and the dwarf planets.
 */
export const searchBodies = (query: string, i18n: I18n): SearchResult[] => {
  const entries = getEntries(i18n);
  const text = normalize(query);
  if (!text) {
    return entries
      .filter((entry) => entry.result.body.type !== 'satellite')
      .map((entry) => entry.result);
  }

  const scored: { result: SearchResult; score: number }[] = [];
  for (const entry of entries) {
    let score = -1;
    if (entry.name.startsWith(text)) score = 0;
    else if (entry.name.split(/\s+/).some((word) => word.startsWith(text)))
      score = 1;
    else if (
      entry.name.includes(text) ||
      entry.otherNames.some((other) => other.startsWith(text))
    )
      score = 2;
    else if (entry.parent.startsWith(text)) score = 3;
    else if (entry.type.startsWith(text)) score = 4;
    if (score >= 0) scored.push({ result: entry.result, score });
  }
  // Stable: within a score, the catalogue's order (by distance to the Sun).
  return scored.sort((a, b) => a.score - b.score).map((item) => item.result);
};
