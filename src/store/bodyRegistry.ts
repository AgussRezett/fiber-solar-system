import type { Object3D } from 'three';

export interface RegisteredBody {
  object: Object3D;
  /** Visual radius in scene units. */
  radius: number;
}

/**
 * Scene objects of the mounted celestial bodies, by id. It is not React state
 * on purpose: nothing needs to re-render when a body (un)registers.
 */
const registry = new Map<string, RegisteredBody>();

/** Registers a body and returns the function that unregisters it. */
export const registerBody = (id: string, body: RegisteredBody) => {
  registry.set(id, body);
  return () => {
    if (registry.get(id) === body) registry.delete(id);
  };
};

export const getRegisteredBody = (id: string | null) =>
  id ? registry.get(id) : undefined;

export const getRegisteredBodies = () => registry.entries();
