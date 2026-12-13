import { useEffect, useMemo } from 'react';
import { DoubleSide, NoColorSpace, RingGeometry, SRGBColorSpace } from 'three';
import { useLodTexture } from '../../../../loading/useLodTexture';
import type { TextureDetail } from '../../../../loading/textureLod';
import { useShadowReceiver } from '../../../effects/shadows/useShadowReceiver';
import { setRingShadow } from '../../../effects/shadows/shadowUniforms';

const RING_SEGMENTS = 256;
const ALPHA_TEST = 0.05;

interface Props {
  bodyId: string;
  radius: number;
  textureDetail: TextureDetail;
  innerRadiusMultiplier: number;
  outerRadiusMultiplier: number;
  colorMap: string;
  alphaMap: string;
  opacity?: number;
}

/**
 * Ring geometry whose U coordinate runs along the radius, so a 1D strip
 * texture (inner edge → outer edge) maps correctly.
 */
const createRadialRingGeometry = (innerRadius: number, outerRadius: number) => {
  const geometry = new RingGeometry(innerRadius, outerRadius, RING_SEGMENTS);
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;

  for (let i = 0; i < position.count; i++) {
    const distance = Math.hypot(position.getX(i), position.getY(i));
    uv.setXY(i, (distance - innerRadius) / (outerRadius - innerRadius), 0.5);
  }
  uv.needsUpdate = true;

  return geometry;
};

/** Must be rendered inside the orientation group: it lies on the equator. */
const PlanetRings = ({
  bodyId,
  radius,
  textureDetail,
  innerRadiusMultiplier,
  outerRadiusMultiplier,
  colorMap,
  alphaMap,
  opacity = 1,
}: Props) => {
  const map = useLodTexture(colorMap, textureDetail, SRGBColorSpace);
  const alpha = useLodTexture(alphaMap, textureDetail, NoColorSpace);

  const geometry = useMemo(
    () =>
      createRadialRingGeometry(
        radius * innerRadiusMultiplier,
        radius * outerRadiusMultiplier
      ),
    [radius, innerRadiusMultiplier, outerRadiusMultiplier]
  );

  useEffect(() => () => geometry.dispose(), [geometry]);

  // The planet is shadowed by them (and they by the planet).
  const shadowReceiver = useShadowReceiver(bodyId, true);
  useEffect(() => {
    setRingShadow(
      bodyId,
      alpha,
      radius * innerRadiusMultiplier,
      radius * outerRadiusMultiplier,
      opacity
    );
    return () => setRingShadow(bodyId, null, 0, 0, 0);
  }, [
    bodyId,
    alpha,
    radius,
    innerRadiusMultiplier,
    outerRadiusMultiplier,
    opacity,
  ]);

  return (
    <mesh geometry={geometry} rotation={[Math.PI / 2, 0, 0]}>
      <meshStandardMaterial
        ref={shadowReceiver}
        map={map}
        alphaMap={alpha}
        transparent
        side={DoubleSide}
        depthWrite={false}
        alphaTest={ALPHA_TEST}
        opacity={opacity}
      />
    </mesh>
  );
};

export default PlanetRings;
