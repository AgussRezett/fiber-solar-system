import { generateGalaxyParticles } from './galaxyModel';

/** Builds the galaxy off the main thread and hands the arrays over (no copy). */
self.onmessage = () => {
  const particles = generateGalaxyParticles();
  const buffers = [particles.light, particles.dust].flatMap((arrays) => [
    arrays.positions.buffer,
    arrays.colors.buffer,
    arrays.sizes.buffer,
  ]);
  self.postMessage(particles, { transfer: buffers });
};
