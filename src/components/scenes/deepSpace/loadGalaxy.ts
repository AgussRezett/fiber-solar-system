import { BufferAttribute, BufferGeometry } from 'three';
import {
  generateGalaxyParticles,
  type GalaxyParticles,
  type ParticleArrays,
} from './galaxyModel';

export interface GalaxyGeometries {
  light: BufferGeometry;
  dust: BufferGeometry;
}

const toGeometry = ({ positions, colors, sizes }: ParticleArrays) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('particleColor', new BufferAttribute(colors, 3));
  geometry.setAttribute('particleSize', new BufferAttribute(sizes, 1));
  return geometry;
};

/** Generates the particles in a Web Worker, so the frame never stalls. */
const generateInWorker = () =>
  new Promise<GalaxyParticles>((resolve, reject) => {
    const worker = new Worker(new URL('./galaxy.worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent<GalaxyParticles>) => {
      resolve(event.data);
      worker.terminate();
    };
    worker.onerror = (event) => {
      reject(new Error(event.message));
      worker.terminate();
    };
    worker.postMessage(null);
  });

let galaxy: Promise<GalaxyGeometries> | undefined;

/** The Milky Way's particles, built the first time they are needed. */
export const loadGalaxy = () => {
  galaxy ??= generateInWorker()
    // Without workers (or if it fails), build it here: one long frame.
    .catch(() => generateGalaxyParticles())
    .then(({ light, dust }) => ({
      light: toGeometry(light),
      dust: toGeometry(dust),
    }));
  return galaxy;
};
