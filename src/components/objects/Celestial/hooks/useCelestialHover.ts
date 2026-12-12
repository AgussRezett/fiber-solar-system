import { useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshPhongMaterial, type Mesh } from 'three';

const HOVER_SPEED = 4;
const HOVER_EMISSIVE_INTENSITY = 0.15;
const HOVER_EXTRA_SHININESS = 40;
const SETTLED_EPSILON = 0.001;

/** Animates a soft highlight on hover. Only affects Phong materials. */
export const useCelestialHover = (
  meshRef: RefObject<Mesh | null>,
  baseShininess: number
) => {
  const hoverTarget = useRef(0);
  const hoverValue = useRef(0);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh || !(mesh.material instanceof MeshPhongMaterial)) return;
    if (Math.abs(hoverTarget.current - hoverValue.current) < SETTLED_EPSILON) {
      return;
    }

    hoverValue.current +=
      (hoverTarget.current - hoverValue.current) *
      Math.min(delta * HOVER_SPEED, 1);
    const eased = 0.5 - 0.5 * Math.cos(Math.PI * hoverValue.current);

    mesh.material.emissiveIntensity = eased * HOVER_EMISSIVE_INTENSITY;
    mesh.material.shininess = baseShininess + eased * HOVER_EXTRA_SHININESS;
  });

  return {
    onHoverStart: () => (hoverTarget.current = 1),
    onHoverEnd: () => (hoverTarget.current = 0),
  };
};
