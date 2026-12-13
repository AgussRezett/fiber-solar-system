import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  MathUtils,
  Ray,
  Vector3,
  type Points,
  type ShaderMaterial,
} from 'three';
import { AU_UNITS, PARSEC_UNITS } from '../../../consts/scales';
import { SUN_ID } from '../../../data/celestialBodies';
import {
  getRegisteredBodies,
  getRegisteredBody,
} from '../../../store/bodyRegistry';
import { getApparentSizePx } from '../../objects/Celestial/utils/apparentSize';
import { getSunBeaconOpacity } from './sunBeaconOpacity';

/** Size of the glow, in CSS px: from the planets... */
const BEACON_SIZE_PX = 28;
/** ...and from interstellar space, where it is the only mark of the Sun. */
const DEEP_BEACON_SIZE_PX = 64;
/**
 * Camera distances from the Sun over which the beacon grows into its deep
 * space look (log-distance ramp): past the planets, up to a few parsecs.
 */
const DEEP_RAMP = [2_000 * AU_UNITS, 5 * PARSEC_UNITS] as const;
/** Over the bodies and the galaxy. */
const BEACON_RENDER_ORDER = 10;

const vertexShader = /* glsl */ `
  uniform float uSize;
  void main() {
    gl_PointSize = uSize;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * A bright core and a soft halo. In deep space (uDeep) the sprite is bigger,
 * so the core is scaled to keep its size in px, the halo spreads wider and
 * four faint spikes, as in photos of bright stars, make it read as one
 * against the galaxy.
 */
const fragmentShader = /* glsl */ `
  uniform float uOpacity;
  uniform float uDeep;
  uniform float uCoreScale;
  void main() {
    vec2 point = gl_PointCoord * 2.0 - 1.0;
    float radius2 = dot(point, point);
    if (radius2 > 1.0) discard;
    float core = exp(-radius2 * 60.0 * uCoreScale) * 2.5;
    float halo = exp(-radius2 * mix(7.0, 9.0, uDeep)) * mix(0.45, 0.6, uDeep);
    vec2 a = abs(point);
    float spikes =
      (exp(-a.y * 90.0) + exp(-a.x * 90.0)) * (1.0 - smoothstep(0.0, 1.0, max(a.x, a.y)));
    float light = core + halo + spikes * 0.5 * uDeep;
    gl_FragColor = vec4(vec3(1.0, 0.93, 0.78) * light * uOpacity, 1.0);
  }
`;

const sunPosition = new Vector3();
const bodyPosition = new Vector3();
const ray = new Ray();

/** True if a body closer than the Sun hides it from the camera. */
const isSunHidden = (cameraPosition: Vector3, sunDistance: number) => {
  ray.origin.copy(cameraPosition);
  ray.direction.subVectors(sunPosition, cameraPosition).normalize();
  for (const [id, body] of getRegisteredBodies()) {
    if (id === SUN_ID) continue;
    body.object.getWorldPosition(bodyPosition);
    if (cameraPosition.distanceTo(bodyPosition) > sunDistance) continue;
    if (ray.distanceSqToPoint(bodyPosition) < body.radius * body.radius) {
      return true;
    }
  }
  return false;
};

/**
 * The Sun as a star: once its disc is smaller than a few pixels (from the
 * outer planets on), it would vanish, while in reality it is still by far
 * the brightest point in the sky. This glow keeps it there, out to the
 * galaxy view.
 */
const SunBeacon = () => {
  const pointsRef = useRef<Points>(null);
  const materialRef = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uOpacity: { value: 0 },
      uSize: { value: BEACON_SIZE_PX },
      uDeep: { value: 0 },
      uCoreScale: { value: 1 },
    }),
    []
  );

  useFrame(({ camera, gl, size }) => {
    const points = pointsRef.current;
    const material = materialRef.current;
    const sun = getRegisteredBody(SUN_ID);
    if (!points || !material || !sun) return;

    sun.object.getWorldPosition(sunPosition);
    points.position.copy(sunPosition);
    const distance = camera.position.distanceTo(sunPosition);
    const discPx = getApparentSizePx(
      sun.radius * 2,
      distance,
      camera,
      size.height
    );
    let opacity = getSunBeaconOpacity(discPx);
    if (opacity > 0 && isSunHidden(camera.position, distance)) opacity = 0;

    points.visible = opacity > 0;
    material.uniforms.uOpacity.value = opacity;
    const deep = MathUtils.smoothstep(
      Math.log(Math.max(distance, 1)),
      Math.log(DEEP_RAMP[0]),
      Math.log(DEEP_RAMP[1])
    );
    const sizePx = MathUtils.lerp(BEACON_SIZE_PX, DEEP_BEACON_SIZE_PX, deep);
    material.uniforms.uDeep.value = deep;
    material.uniforms.uCoreScale.value = (sizePx / BEACON_SIZE_PX) ** 2;
    material.uniforms.uSize.value = sizePx * gl.getPixelRatio();
  });

  return (
    <points
      ref={pointsRef}
      frustumCulled={false}
      // Visible (and fully transparent) until the first frame, so the
      // warm-up compiles it with the rest of the scene.
      renderOrder={BEACON_RENDER_ORDER}
    >
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[new Float32Array(3), 3]}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        blending={AdditiveBlending}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </points>
  );
};

export default SunBeacon;
