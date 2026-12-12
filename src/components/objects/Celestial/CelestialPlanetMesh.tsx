import { Suspense, useRef } from 'react';
import type { Group, Material, Mesh } from 'three';
import type { CelestialVisual } from '../../../visuals/celestialVisuals';
import { usePlanetTextures } from './hooks/usePlanetTexture';
import { useCelestialHover } from './hooks/useCelestialHover';
import { useCelestialMotion } from './hooks/useCelestialMotion';
import { useTap } from './hooks/useTap';
import CelestialFeatures from './CelestialFeatures';

const SPHERE_SEGMENTS = 32;
const DEFAULT_SHININESS = 30;

interface Props {
  bodyId: string;
  visuals: CelestialVisual;
  radius: number;
  axialTilt: number;
  rotationPeriodHours: number;
  onTap: () => void;
}

/**
 * Textures arrive asynchronously; adding a map changes the shader defines,
 * so the material must be recompiled whenever its props change.
 */
const recompileMaterial = (material: Material) => {
  material.needsUpdate = true;
};

const setCursor = (cursor: 'pointer' | 'default') => {
  document.body.style.cursor = cursor;
};

/**
 * Surface and features of a body. Everything lives inside the axial-tilt
 * group and spins around its local Y axis, so the pole stays fixed.
 */
const CelestialPlanetMesh = ({
  bodyId,
  visuals,
  radius,
  axialTilt,
  rotationPeriodHours,
  onTap,
}: Props) => {
  const meshRef = useRef<Mesh>(null);
  const cloudRef = useRef<Group>(null);

  const textures = usePlanetTextures(bodyId, visuals);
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
            map={textures.map ?? null}
            toneMapped={visuals.toneMapped ?? true}
            onUpdate={recompileMaterial}
          />
        ) : (
          <meshPhongMaterial
            map={textures.map ?? null}
            normalMap={textures.normalMap ?? null}
            specularMap={textures.specularMap ?? null}
            displacementMap={textures.displacementMap ?? null}
            displacementScale={visuals.displacementScale ?? 0}
            shininess={visuals.shininess ?? DEFAULT_SHININESS}
            emissive={visuals.emissive ?? '#000000'}
            toneMapped={visuals.toneMapped ?? true}
            onUpdate={recompileMaterial}
          />
        )}
      </mesh>

      {visuals.features && (
        // Features load their own textures; don't hide the planet meanwhile.
        <Suspense fallback={null}>
          <CelestialFeatures
            features={visuals.features}
            radius={radius}
            cloudRef={cloudRef}
            textures={textures}
            displacementScale={visuals.displacementScale ?? 0}
          />
        </Suspense>
      )}
    </group>
  );
};

export default CelestialPlanetMesh;
