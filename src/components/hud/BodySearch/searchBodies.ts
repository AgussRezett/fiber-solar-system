import { CELESTIAL_BODIES, getBodyById } from '../../../data/celestialBodies';
import type { CelestialBodyData } from '../../../types/celestialBody.type';
import { BODY_TYPE_LABELS } from '../bodyTypeLabels';

export interface SearchResult {
  body: CelestialBodyData;
  /** "Satélite de Júpiter", "Planeta"... */
  detail: string;
}

/** Lower case and without accents: "jupiter" finds "Júpiter". */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

const describe = (body: CelestialBodyData) => {
  const parent = body.parentId ? getBodyById(body.parentId) : undefined;
  const type = BODY_TYPE_LABELS[body.type];
  return parent && body.type === 'satellite'
    ? `${type} de ${parent.name}`
    : type;
};

const ENTRIES = CELESTIAL_BODIES.map((body) => ({
  result: { body, detail: describe(body) } satisfies SearchResult,
  name: normalize(body.name),
  /** Also found by its parent's name: "saturno" lists its moons. */
  parent:
    body.type === 'satellite' && body.parentId
      ? normalize(getBodyById(body.parentId)?.name ?? '')
      : '',
  type: normalize(BODY_TYPE_LABELS[body.type]),
}));

/** With nothing typed: the Sun, the planets and the dwarf planets. */
const DEFAULT_RESULTS = ENTRIES.filter(
  (entry) => entry.result.body.type !== 'satellite'
).map((entry) => entry.result);

/**
 * Bodies matching the query, best first: names that start with it, then
 * names with a word that does, then names containing it, then bodies whose
 * parent or type matches ("júpiter" also lists the Galilean moons).
 */
export const searchBodies = (query: string): SearchResult[] => {
  const text = normalize(query);
  if (!text) return DEFAULT_RESULTS;

  const scored: { result: SearchResult; score: number }[] = [];
  for (const entry of ENTRIES) {
    let score = -1;
    if (entry.name.startsWith(text)) score = 0;
    else if (entry.name.split(/\s+/).some((word) => word.startsWith(text)))
      score = 1;
    else if (entry.name.includes(text)) score = 2;
    else if (entry.parent.startsWith(text)) score = 3;
    else if (entry.type.startsWith(text)) score = 4;
    if (score >= 0) scored.push({ result: entry.result, score });
  }
  // Stable: within a score, the catalogue's order (by distance to the Sun).
  return scored.sort((a, b) => a.score - b.score).map((item) => item.result);
};
