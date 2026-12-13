import { useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshPhongMaterial, type Mesh } from 'three';
import {
  easeHover,
  stepHover,
  useHoverStore,
} from '../../../../store/useHoverStore';

const HOVER_EMISSIVE_INTENSITY = 0.15;
const HOVER_EXTRA_SHININESS = 40;

/**
 * Hover of a body's mesh: reports it to the hover store (its marker and
 * orbit react too) and animates a soft highlight while the body is hovered,
 * over the mesh or over its marker. The highlight only affects Phong
 * materials.
 */
export const useCelestialHover = (
  bodyId: string,
  meshRef: RefObject<Mesh | null>,
  baseShininess: number
) => {
  const hover = useRef(0);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh || !(mesh.material instanceof MeshPhongMaterial)) return;
    const hovered = useHoverStore.getState().hoveredId === bodyId;
    const next = stepHover(hover.current, hovered, delta);
    if (next === hover.current) return;
    hover.current = next;

    const amount = easeHover(next);
    mesh.material.emissiveIntensity = amount * HOVER_EMISSIVE_INTENSITY;
    mesh.material.shininess = baseShininess + amount * HOVER_EXTRA_SHININESS;
  });

  return {
    onHoverStart: () => useHoverStore.getState().hover(bodyId),
    onHoverEnd: () => useHoverStore.getState().unhover(bodyId),
  };
};
