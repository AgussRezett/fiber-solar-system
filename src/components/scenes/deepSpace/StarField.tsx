import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  type BufferGeometry,
  type Points,
  type ShaderMaterial,
} from 'three';
import { PARSEC_UNITS } from '../../../consts/scales';
import { loadStarCatalog } from './starCatalog';
import {
  STAR_FIELD_PRELOAD_DISTANCE,
  getDeepSpaceLevels,
} from './deepSpaceLevels';

/** Stars this faint (apparent magnitude) or brighter are fully visible. */
const LIMIT_MAGNITUDE = 6.5;
/** Point size of a star at the limit magnitude, in CSS px. */
const BASE_SIZE_PX = 1.6;
const MAX_SIZE_PX = 9;
/** Drawn right after the sky photo and before the bodies. */
export const STAR_FIELD_RENDER_ORDER = -0.9;

const vertexShader = /* glsl */ `
  uniform float uOpacity;
  uniform float uPixelRatio;
  uniform float uParsec;
  uniform float uLimitMagnitude;
  uniform float uBaseSize;
  uniform float uMaxSize;
  attribute float absMag;
  attribute vec3 starColor;
  varying vec3 vColor;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    // Apparent magnitude from where the camera is: m = M + 5 (log10 d − 1).
    float distancePc = max(length(mvPosition.xyz) / uParsec, 1e-6);
    float magnitude = absMag + 5.0 * (log2(distancePc) * 0.30103 - 1.0);
    // Flux relative to a star at the limit magnitude: 10^(−0.4 Δm).
    float flux = exp2(-1.328771 * (magnitude - uLimitMagnitude));

    float alpha = min(flux, 1.0) * uOpacity;
    if (alpha < 0.004) {
      // Too faint to see: off screen, no fragments.
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }
    // Brighter stars are bigger (and a bit hotter in the centre).
    gl_PointSize = clamp(uBaseSize * pow(flux, 0.25), uBaseSize, uMaxSize) * uPixelRatio;
    vColor = starColor * alpha * min(pow(flux, 0.1), 2.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;

  void main() {
    vec2 point = gl_PointCoord * 2.0 - 1.0;
    float radius2 = dot(point, point);
    if (radius2 > 1.0) discard;
    gl_FragColor = vec4(vColor * exp(-radius2 * 4.0), 1.0);
  }
`;

/**
 * The real stars around the Sun, as 3D points: once the camera leaves the
 * Solar System they move against each other (parallax) and change brightness
 * with their real distance. Their positions come from the HYG catalogue,
 * relative to the Sun, which is the scene's origin.
 *
 * Drawn like the sky: no depth test, before the bodies, which cover them.
 */
const StarField = () => {
  const [geometry, setGeometry] = useState<BufferGeometry | null>(null);
  const requested = useRef(false);
  const pointsRef = useRef<Points>(null);
  const materialRef = useRef<ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uOpacity: { value: 0 },
      uPixelRatio: { value: 1 },
      uParsec: { value: PARSEC_UNITS },
      uLimitMagnitude: { value: LIMIT_MAGNITUDE },
      uBaseSize: { value: BASE_SIZE_PX },
      uMaxSize: { value: MAX_SIZE_PX },
    }),
    []
  );

  useFrame(({ camera, gl }) => {
    const distance = camera.position.length();
    if (!requested.current && distance > STAR_FIELD_PRELOAD_DISTANCE) {
      requested.current = true;
      loadStarCatalog().then(setGeometry, (error: unknown) => {
        requested.current = false;
        console.warn(error);
      });
    }

    const points = pointsRef.current;
    const material = materialRef.current;
    if (!points || !material) return;
    const opacity = getDeepSpaceLevels(distance).stars;
    points.visible = opacity > 0;
    material.uniforms.uOpacity.value = opacity;
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
  });

  if (!geometry) return null;

  return (
    <points
      ref={pointsRef}
      geometry={geometry}
      scale={PARSEC_UNITS}
      frustumCulled={false}
      renderOrder={STAR_FIELD_RENDER_ORDER}
      visible={false}
    >
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        blending={AdditiveBlending}
        depthTest={false}
        depthWrite={false}
      />
    </points>
  );
};

export default StarField;
