import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending,
  type BufferGeometry,
  type Points,
  type ShaderMaterial,
} from 'three';
import { PARSEC_UNITS } from '../../../consts/scales';
import { loadStarCatalog } from './starCatalog';
import { precompile } from '../../../loading/precompile';
import {
  STAR_FIELD_PRELOAD_DISTANCE,
  getDeepSpaceLevels,
} from './deepSpaceLevels';

/** Stars this faint (apparent magnitude) or brighter are fully visible. */
const LIMIT_MAGNITUDE = 6.5;
/** Point size of a star at the limit magnitude, in CSS px. */
const BASE_SIZE_PX = 1.6;
const MAX_SIZE_PX = 9;
/** Stars are whiter to the eye than their blackbody colour (0..1). */
const COLOR_SATURATION = 0.75;
/** Drawn right after the sky photo and before the bodies. */
export const STAR_FIELD_RENDER_ORDER = -0.9;

const vertexShader = /* glsl */ `
  uniform float uOpacity;
  uniform float uPixelRatio;
  uniform float uParsec;
  uniform float uLimitMagnitude;
  uniform float uBaseSize;
  uniform float uMaxSize;
  // 16-bit integers in the file: magnitude × 100, B−V colour index × 1000.
  attribute float absMagCenti;
  attribute float colorIndexMilli;
  varying vec3 vColor;

  // Colour of a star from its B−V colour index: temperature (Ballesteros
  // 2012), then the colour of a blackbody at it (Tanner Helland's fit),
  // at equal brightness and a bit whiter, as stars look to the eye.
  vec3 getStarColor(float colorIndex) {
    float t = 46.0 * (1.0 / (0.92 * colorIndex + 1.7) + 1.0 / (0.92 * colorIndex + 0.62));
    vec3 color = t <= 66.0
      ? vec3(
          255.0,
          99.4708025861 * log(t) - 161.1195681661,
          t <= 19.0 ? 0.0 : 138.5177312231 * log(t - 10.0) - 305.0447927307)
      : vec3(
          329.698727446 * pow(t - 60.0, -0.1332047592),
          288.1221695283 * pow(t - 60.0, -0.0755148492),
          255.0);
    color = clamp(color / 255.0, 0.0, 1.0);
    color /= max(max(color.r, color.g), color.b);
    return mix(vec3(1.0), color, ${COLOR_SATURATION.toFixed(2)});
  }

  void main() {
    float absMag = absMagCenti * 0.01;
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
    vColor = getStarColor(colorIndexMilli * 0.001) * alpha * min(pow(flux, 0.1), 2.0);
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
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const scene = useThree((state) => state.scene);

  // Loaded well before it shows: compile it now, not on its first frame.
  useEffect(() => {
    if (geometry && pointsRef.current) {
      precompile(gl, pointsRef.current, camera, scene);
    }
  }, [geometry, gl, camera, scene]);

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
