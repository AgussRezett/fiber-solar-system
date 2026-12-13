import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending,
  MathUtils,
  type BufferGeometry,
  type Points,
  type ShaderMaterial,
} from 'three';
import { AU_UNITS } from '../../../consts/scales';
import { loadStarCatalog } from './starCatalog';
import { precompile } from '../../../loading/precompile';
import { getDeepSpaceLevels, STAR_PARSEC_UNITS } from './deepSpaceLevels';
import { getLayerOpacity } from '../../../store/layerFade';

/**
 * Stars this faint (apparent magnitude) or brighter are fully visible, and
 * fainter ones fade as flux^falloff. Close to the Sun the sky is sparser,
 * so the bodies stand out; zooming out adds stars, up to the full catalogue
 * once the Solar System is a point (log-distance ramp between the two).
 */
const NEAR_SKY = { limitMagnitude: 4.6, faintFalloff: 2.6 };
const DEEP_SKY = { limitMagnitude: 6.5, faintFalloff: 1 };
const SKY_RAMP = [0.7 * AU_UNITS, 1_500 * AU_UNITS] as const;
/** Point size of a star at the limit magnitude, in CSS px. */
const BASE_SIZE_PX = 1.6;
const MAX_SIZE_PX = 9;
/** Stars are whiter to the eye than their blackbody colour (0..1). */
const COLOR_SATURATION = 0.75;
/** Fade-in once the catalogue arrives, in seconds. */
const APPEAR_SECONDS = 1.5;
/** Drawn right after the sky glow and before the bodies. */
export const STAR_FIELD_RENDER_ORDER = -0.9;

const vertexShader = /* glsl */ `
  uniform float uOpacity;
  uniform float uPixelRatio;
  uniform float uParsec;
  uniform float uLimitMagnitude;
  uniform float uFaintFalloff;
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

    float alpha = pow(min(flux, 1.0), uFaintFalloff) * uOpacity;
    if (alpha < 0.03) {
      // Too faint to see: off screen, no fragments.
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }
    // Brighter stars are bigger (and a bit hotter in the centre).
    gl_PointSize = clamp(uBaseSize * pow(flux, 0.25), uBaseSize, uMaxSize) * uPixelRatio;
    vColor = getStarColor(colorIndexMilli * 0.001) * alpha * min(pow(flux, 0.1), 2.0);
    gl_Position = projectionMatrix * mvPosition;
    // No depth test: pin the depth halfway, so the far plane never clips a
    // star by rounding, and bring the clip coordinates (up to 1e13) to pc.
    gl_Position.z = 0.5 * gl_Position.w;
    gl_Position /= uParsec;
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
 * The real stars around the Sun, as 3D points, always: from the Solar System
 * they are the night sky, and once the camera leaves it they move against
 * each other (parallax) and change brightness with their real distance.
 * Their positions come from the HYG catalogue, relative to the Sun, which is
 * the scene's origin.
 *
 * Drawn like the sky: no depth test, before the bodies, which cover them.
 */
const StarField = () => {
  const [geometry, setGeometry] = useState<BufferGeometry | null>(null);
  const appear = useRef(0);
  const pointsRef = useRef<Points>(null);
  const materialRef = useRef<ShaderMaterial>(null);
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const scene = useThree((state) => state.scene);

  // Downloaded alongside the textures (1.7 MB); it fades in on arrival.
  useEffect(() => {
    let cancelled = false;
    loadStarCatalog().then(
      (loaded) => {
        if (!cancelled) setGeometry(loaded);
      },
      (error: unknown) => console.warn(error)
    );
    return () => {
      cancelled = true;
    };
  }, []);

  // Compile it now, not on its first frame.
  useEffect(() => {
    if (geometry && pointsRef.current) {
      precompile(gl, pointsRef.current, camera, scene);
    }
  }, [geometry, gl, camera, scene]);

  const uniforms = useMemo(
    () => ({
      uOpacity: { value: 0 },
      uPixelRatio: { value: 1 },
      uParsec: { value: STAR_PARSEC_UNITS },
      uLimitMagnitude: { value: NEAR_SKY.limitMagnitude },
      uFaintFalloff: { value: NEAR_SKY.faintFalloff },
      uBaseSize: { value: BASE_SIZE_PX },
      uMaxSize: { value: MAX_SIZE_PX },
    }),
    []
  );

  useFrame(({ camera, gl }, delta) => {
    const points = pointsRef.current;
    const material = materialRef.current;
    if (!points || !material) return;
    appear.current = Math.min(1, appear.current + delta / APPEAR_SECONDS);
    const distance = camera.position.length();
    const opacity =
      getDeepSpaceLevels(distance).stars *
      MathUtils.smoothstep(appear.current, 0, 1) *
      getLayerOpacity('stars');
    const deep = MathUtils.smoothstep(
      Math.log(Math.max(distance, 1)),
      Math.log(SKY_RAMP[0]),
      Math.log(SKY_RAMP[1])
    );
    material.uniforms.uLimitMagnitude.value = MathUtils.lerp(
      NEAR_SKY.limitMagnitude,
      DEEP_SKY.limitMagnitude,
      deep
    );
    material.uniforms.uFaintFalloff.value = MathUtils.lerp(
      NEAR_SKY.faintFalloff,
      DEEP_SKY.faintFalloff,
      deep
    );
    points.visible = opacity > 0;
    material.uniforms.uOpacity.value = opacity;
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
  });

  if (!geometry) return null;

  return (
    <points
      ref={pointsRef}
      geometry={geometry}
      scale={STAR_PARSEC_UNITS}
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
