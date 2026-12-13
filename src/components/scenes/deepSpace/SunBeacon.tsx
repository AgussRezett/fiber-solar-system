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
import { SUN_ID } from '../../../data/celestialBodies';
import {
  getRegisteredBodies,
  getRegisteredBody,
} from '../../../store/bodyRegistry';
import { getApparentSizePx } from '../../objects/Celestial/utils/apparentSize';

/** The beacon shows while the Sun's disc is smaller than this (px)... */
const HIDDEN_ABOVE_PX = 5;
/** ...and is fully on once the disc is below this. */
const VISIBLE_BELOW_PX = 1.5;
/** Size of the glow, in CSS px. */
const BEACON_SIZE_PX = 28;
/** Over the bodies and the galaxy. */
const BEACON_RENDER_ORDER = 10;

const vertexShader = /* glsl */ `
  uniform float uSize;
  void main() {
    gl_PointSize = uSize;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uOpacity;
  void main() {
    vec2 point = gl_PointCoord * 2.0 - 1.0;
    float radius2 = dot(point, point);
    if (radius2 > 1.0) discard;
    float light = exp(-radius2 * 60.0) * 2.5 + exp(-radius2 * 7.0) * 0.45;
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
    () => ({ uOpacity: { value: 0 }, uSize: { value: BEACON_SIZE_PX } }),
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
    let opacity =
      1 - MathUtils.smoothstep(discPx, VISIBLE_BELOW_PX, HIDDEN_ABOVE_PX);
    if (opacity > 0 && isSunHidden(camera.position, distance)) opacity = 0;

    points.visible = opacity > 0;
    material.uniforms.uOpacity.value = opacity;
    material.uniforms.uSize.value = BEACON_SIZE_PX * gl.getPixelRatio();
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
