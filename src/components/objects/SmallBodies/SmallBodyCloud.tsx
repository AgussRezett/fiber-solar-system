import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  MathUtils,
  type Points,
  type ShaderMaterial,
} from 'three';
import { AU_UNITS } from '../../../consts/scales';
import { getFrameJulianDay } from '../../../simulation/frameTime';
import { getLayerOpacity } from '../../../store/layerFade';
import type { LayerId } from '../../../store/useLayersStore';
import {
  daysSinceJ2000,
  type SmallBodyPopulation,
} from './smallBodyPopulations';

const vertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform float uDays;
  uniform float uOpacity;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform float uNearAu;
  uniform float uReferenceAu;
  // Semi-major axis (AU), eccentricity, inclination.
  // position is used for them: three.js counts the points with it.
  attribute vec4 aAngles; // node, periapsis, mean anomaly at J2000, mean motion
  attribute float aBrightness;
  varying float vAlpha;

  void main() {
    float a = position.x;
    float e = position.y;
    float inclination = position.z;

    // Where it is now: Kepler's equation, M = E − e·sin(E), by Newton.
    float meanAnomaly = mod(aAngles.z + aAngles.w * uDays, 2.0 * PI);
    float E = meanAnomaly + e * sin(meanAnomaly);
    for (int k = 0; k < 4; k++) {
      E -= (E - e * sin(E) - meanAnomaly) / (1.0 - e * cos(E));
    }
    // In the orbit's plane, periapsis along +x.
    vec2 inPlane = a * vec2(cos(E) - e, sqrt(1.0 - e * e) * sin(E));

    // Rotated by periapsis, inclination and node into the ecliptic...
    float cw = cos(aAngles.y), sw = sin(aAngles.y);
    float ci = cos(inclination), si = sin(inclination);
    float cn = cos(aAngles.x), sn = sin(aAngles.x);
    float x1 = cw * inPlane.x - sw * inPlane.y;
    float y1 = sw * inPlane.x + cw * inPlane.y;
    vec3 ecliptic = vec3(cn * x1 - sn * ci * y1, sn * x1 + cn * ci * y1, si * y1);
    // ...and into the scene (Y up), like eclipticToScene.
    vec3 scene = vec3(ecliptic.x, ecliptic.z, -ecliptic.y);

    vec4 mvPosition = modelViewMatrix * vec4(scene, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>

    // Those flown past get bigger, so the cloud has depth up close.
    float distanceAu = length(mvPosition.xyz) / ${AU_UNITS.toFixed(1)};
    float near = clamp(uNearAu / max(distanceAu, 1e-6), 1.0, 3.0);
    gl_PointSize = uSize * (0.75 + 0.5 * aBrightness) * near * uPixelRatio;
    // Dimmer with distance (sunlight reflected back falls like 1/d², a bit
    // softer here), so a far belt is not a saturated smudge of points.
    float falloff = min(1.0, pow(uReferenceAu / distanceAu, 1.5));
    vAlpha = aBrightness * uOpacity * falloff;
  }
`;

const fragmentShader = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    #include <logdepthbuf_fragment>
    vec2 point = gl_PointCoord * 2.0 - 1.0;
    float radius2 = dot(point, point);
    if (radius2 > 1.0) discard;
    gl_FragColor = vec4(uColor * vAlpha * exp(-radius2 * 3.0), 1.0);
  }
`;

const fadeIn = (distance: number, [from, to]: readonly [number, number]) =>
  MathUtils.smoothstep(
    Math.log(Math.max(distance, 1)),
    Math.log(from),
    Math.log(to)
  );

/** Above the ecliptic by this much (seen from the Sun), the belt shows. */
const ELEVATION_FADE_IN_DEG = [15, 40] as const;

interface Props {
  /** The layer that shows it (fades with it). */
  layer: LayerId;
  population: SmallBodyPopulation;
  color: string;
  /** Overall brightness of a particle (additive). */
  intensity: number;
  /** Point size in CSS px. */
  sizePx: number;
  /** Particles farther than this from the camera (AU) get dimmer. */
  referenceAu: number;
  /**
   * Camera distances from the Sun (scene units) over which the cloud fades
   * in. Seen from inside, edge-on, a belt is only noise scattered over the
   * sky (real asteroids are far too faint to see): it shows once the camera
   * is out far enough, or high enough over the ecliptic, to see its shape.
   */
  fadeInDistance: readonly [number, number];
  /**
   * Camera distances from the Sun (scene units) over which the cloud fades
   * out: from there on it would only be a smudge around the Sun.
   */
  fadeOutDistance: readonly [number, number];
}

/**
 * A cloud of small bodies, each one on its own Keplerian orbit, moved on the
 * GPU with the simulation clock. Positions are in AU (the object is scaled
 * to scene units) around the Sun, the scene's origin.
 */
const SmallBodyCloud = ({
  layer,
  population,
  color,
  intensity,
  sizePx,
  referenceAu,
  fadeInDistance,
  fadeOutDistance,
}: Props) => {
  const pointsRef = useRef<Points>(null);
  const materialRef = useRef<ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const created = new BufferGeometry();
    created.setAttribute('position', new BufferAttribute(population.shape, 3));
    created.setAttribute('aAngles', new BufferAttribute(population.angles, 4));
    created.setAttribute(
      'aBrightness',
      new BufferAttribute(population.brightness, 1)
    );
    return created;
  }, [population]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const uniforms = useMemo(
    () => ({
      uDays: { value: 0 },
      uOpacity: { value: 0 },
      uPixelRatio: { value: 1 },
      uSize: { value: sizePx },
      // Particles closer than this (AU) grow, up to 3×.
      uNearAu: { value: 0.02 },
      uReferenceAu: { value: referenceAu },
      uColor: { value: new Color(color).multiplyScalar(intensity) },
    }),
    [color, intensity, sizePx, referenceAu]
  );

  useFrame(({ camera, gl }) => {
    const points = pointsRef.current;
    const material = materialRef.current;
    if (!points || !material) return;
    const distance = camera.position.length();
    const elevationDeg = MathUtils.radToDeg(
      Math.asin(
        Math.min(1, Math.abs(camera.position.y) / Math.max(distance, 1))
      )
    );
    const shown = Math.max(
      fadeIn(distance, fadeInDistance),
      MathUtils.smoothstep(elevationDeg, ...ELEVATION_FADE_IN_DEG)
    );
    const opacity =
      shown * (1 - fadeIn(distance, fadeOutDistance)) * getLayerOpacity(layer);
    points.visible = opacity > 0.001;
    if (!points.visible) return;
    material.uniforms.uOpacity.value = opacity;
    material.uniforms.uDays.value = daysSinceJ2000(getFrameJulianDay());
    material.uniforms.uPixelRatio.value = gl.getPixelRatio();
  });

  return (
    <points
      ref={pointsRef}
      geometry={geometry}
      scale={AU_UNITS}
      frustumCulled={false}
    >
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        blending={AdditiveBlending}
        transparent
        depthWrite={false}
      />
    </points>
  );
};

export default SmallBodyCloud;
