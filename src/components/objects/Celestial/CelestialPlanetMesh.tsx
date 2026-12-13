import { useCallback, useRef, type RefObject } from 'react';
import type { Group, Material, Mesh } from 'three';
import type { CelestialVisual } from '../../../visuals/celestialVisuals';
import type { TextureDetail } from '../../../loading/textureLod';
import { usePlanetTextures } from './hooks/usePlanetTexture';
import { useCelestialHover } from './hooks/useCelestialHover';
import { useCelestialMotion } from './hooks/useCelestialMotion';
import { useTap } from './hooks/useTap';
import { useNightLights } from './hooks/useNightLights';
import CelestialFeatures from './CelestialFeatures';
import SunMaterial from './SunMaterial';
import { useShadowReceiver } from '../../effects/shadows/useShadowReceiver';

/** Enough for a smooth outline even when a body fills the screen. */
const SPHERE_SEGMENTS = 64;
const DEFAULT_SHININESS = 30;

interface Props {
  bodyId: string;
  visuals: CelestialVisual;
  radius: number;
  /** Turned by useOrbitalMotion: pole and spin. */
  orientationRef: RefObject<Group | null>;
  rotationPeriodHours: number;
  textureDetail: TextureDetail;
  onTap: () => void;
}

const setCursor = (cursor: 'pointer' | 'default') => {
  document.body.style.cursor = cursor;
};

/**
 * Surface and features of a body, inside its orientation group: local +Y is
 * its north pole and the group spins with it (see bodyOrientation.ts).
 */
const CelestialPlanetMesh = ({
  bodyId,
  visuals,
  radius,
  orientationRef,
  rotationPeriodHours,
  textureDetail,
  onTap,
}: Props) => {
  const meshRef = useRef<Mesh>(null);
  const cloudRef = useRef<Group>(null);

  // Suspends until the low level is ready, so the material is compiled once,
  // with its maps. Both levels have the same maps: swapping them never
  // recompiles the shader.
  const textures = usePlanetTextures(visuals, textureDetail);
  const hover = useCelestialHover(
    bodyId,
    meshRef,
    visuals.shininess ?? DEFAULT_SHININESS
  );
  const tap = useTap(onTap);
  const shadowReceiver = useShadowReceiver(bodyId);
  const nightLights = useNightLights(
    bodyId,
    visuals.nightLights,
    textures.nightLightsMap
  );
  const surfaceMaterial = useCallback(
    (material: Material | null) => {
      shadowReceiver(material);
      nightLights(material);
    },
    [shadowReceiver, nightLights]
  );
  useCelestialMotion({ cloudRef, rotationPeriodHours });

  return (
    <group ref={orientationRef}>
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
        {visuals.material === 'sun' ? (
          <SunMaterial map={textures.map} />
        ) : visuals.material === 'basic' ? (
          <meshBasicMaterial
            map={textures.map}
            toneMapped={visuals.toneMapped ?? true}
          />
        ) : (
          <meshPhongMaterial
            ref={surfaceMaterial}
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
          bodyId={bodyId}
          features={visuals.features}
          radius={radius}
          cloudRef={cloudRef}
          textures={textures}
          textureDetail={textureDetail}
          displacementScale={visuals.displacementScale ?? 0}
        />
      )}
    </group>
  );
};

export default CelestialPlanetMesh;
