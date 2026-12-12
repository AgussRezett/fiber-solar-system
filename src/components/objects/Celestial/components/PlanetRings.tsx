import { useEffect, useMemo } from 'react';
import { DoubleSide, RingGeometry } from 'three';
import { useTextureAsset } from '../../../../loading/useTextureAsset';

const RING_SEGMENTS = 256;
const ALPHA_TEST = 0.05;

interface Props {
  radius: number;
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

/** Must be rendered inside the axial-tilt group: it lies on the equator. */
const PlanetRings = ({
  radius,
  innerRadiusMultiplier,
  outerRadiusMultiplier,
  colorMap,
  alphaMap,
  opacity = 1,
}: Props) => {
  const map = useTextureAsset(colorMap);
  const alpha = useTextureAsset(alphaMap);

  const geometry = useMemo(
    () =>
      createRadialRingGeometry(
        radius * innerRadiusMultiplier,
        radius * outerRadiusMultiplier
      ),
    [radius, innerRadiusMultiplier, outerRadiusMultiplier]
  );

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} rotation={[Math.PI / 2, 0, 0]}>
      <meshStandardMaterial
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
