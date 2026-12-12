import { useRef } from 'react';
import type { Group, Mesh } from 'three';
import type { CelestialVisual } from '../../../visuals/celestialVisuals';
import { usePlanetTextures } from './hooks/usePlanetTexture';
import { useCelestialHover } from './hooks/useCelestialHover';
import { useCelestialMotion } from './hooks/useCelestialMotion';
import { useTap } from './hooks/useTap';
import CelestialFeatures from './CelestialFeatures';

const SPHERE_SEGMENTS = 32;
const DEFAULT_SHININESS = 30;

interface Props {
  visuals: CelestialVisual;
  radius: number;
  axialTilt: number;
  rotationPeriodHours: number;
  onTap: () => void;
}

const setCursor = (cursor: 'pointer' | 'default') => {
  document.body.style.cursor = cursor;
};

/**
 * Surface and features of a body. Everything lives inside the axial-tilt
 * group and spins around its local Y axis, so the pole stays fixed.
 */
const CelestialPlanetMesh = ({
  visuals,
  radius,
  axialTilt,
  rotationPeriodHours,
  onTap,
}: Props) => {
  const meshRef = useRef<Mesh>(null);
  const cloudRef = useRef<Group>(null);

  // Suspends until ready, so the material is compiled once, with its maps.
  const textures = usePlanetTextures(visuals);
  const hover = useCelestialHover(
    meshRef,
    visuals.shininess ?? DEFAULT_SHININESS
  );
  const tap = useTap(onTap);
  useCelestialMotion({ surfaceRef: meshRef, cloudRef, rotationPeriodHours });

  return (
    <group rotation={[0, 0, axialTilt]}>
      <mesh
        ref={meshRef}
        {...tap}
        onPointerEnter={(event) => {
          event.stopPropagation();
          hover.onHoverStart();
          setCursor('pointer');
        }}
        onPointerLeave={() => {
          hover.onHoverEnd();
          setCursor('default');
        }}
      >
        <sphereGeometry args={[radius, SPHERE_SEGMENTS, SPHERE_SEGMENTS]} />
        {visuals.material === 'basic' ? (
          <meshBasicMaterial
            map={textures.map}
            toneMapped={visuals.toneMapped ?? true}
          />
        ) : (
          <meshPhongMaterial
            map={textures.map}
            normalMap={textures.normalMap}
            specularMap={textures.specularMap}
            displacementMap={textures.displacementMap}
            displacementScale={visuals.displacementScale ?? 0}
            shininess={visuals.shininess ?? DEFAULT_SHININESS}
            emissive={visuals.emissive ?? '#000000'}
            toneMapped={visuals.toneMapped ?? true}
          />
        )}
      </mesh>

      {visuals.features && (
        <CelestialFeatures
          features={visuals.features}
          radius={radius}
          cloudRef={cloudRef}
          textures={textures}
          displacementScale={visuals.displacementScale ?? 0}
        />
      )}
    </group>
  );
};

export default CelestialPlanetMesh;
