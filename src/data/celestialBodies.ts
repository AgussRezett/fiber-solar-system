import rawBodies from './solarSystem.json';
import type { CelestialBodyData } from '../types/celestialBody.type';

/** Single typed entry point to the solar system data. */
export const CELESTIAL_BODIES = rawBodies as CelestialBodyData[];

const bodiesById = new Map(CELESTIAL_BODIES.map((body) => [body.id, body]));

const childrenByParentId = CELESTIAL_BODIES.reduce((map, body) => {
  if (!body.parentId) return map;
  const siblings = map.get(body.parentId) ?? [];
  siblings.push(body);
  return map.set(body.parentId, siblings);
}, new Map<string, CelestialBodyData[]>());

export const ROOT_BODIES = CELESTIAL_BODIES.filter((body) => !body.parentId);

export const SUN_ID = CELESTIAL_BODIES.find((body) => body.type === 'star')!.id;

export const getBodyById = (id: string) => bodiesById.get(id);

export const getChildBodies = (parentId: string) =>
  childrenByParentId.get(parentId) ?? [];
