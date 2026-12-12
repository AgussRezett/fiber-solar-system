import { useMemo } from 'react';
import { AdditiveBlending, Color, FrontSide } from 'three';

const ATMOSPHERE_SEGMENTS = 96;
const FRESNEL_POWER = 4;

// Normal and view direction are both in world space. The logdepthbuf chunks
// keep the shader working with the renderer's logarithmic depth buffer.
const vertexShader = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;

    #include <logdepthbuf_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <logdepthbuf_pars_fragment>

  uniform vec3 glowColor;
  uniform float intensity;
  uniform float fresnelPower;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    #include <logdepthbuf_fragment>

    vec3 viewDirection = normalize(cameraPosition - vWorldPosition);
    float facing = clamp(dot(viewDirection, normalize(vWorldNormal)), 0.0, 1.0);
    float fresnel = pow(1.0 - facing, fresnelPower);
    gl_FragColor = vec4(glowColor, fresnel * intensity);
  }
`;

interface Props {
  radius: number;
  color: string;
  scale: number;
  intensity?: number;
}

const Atmosphere = ({ radius, color, scale, intensity = 1 }: Props) => {
  const glowColor = useMemo(() => new Color(color), [color]);

  return (
    <mesh scale={scale}>
      <sphereGeometry
        args={[radius, ATMOSPHERE_SEGMENTS, ATMOSPHERE_SEGMENTS]}
      />
      {/* R3F merges `uniforms` on every render, so the values stay in sync. */}
      <shaderMaterial
        uniforms={{
          glowColor: { value: glowColor },
          intensity: { value: intensity },
          fresnelPower: { value: FRESNEL_POWER },
        }}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        blending={AdditiveBlending}
        depthWrite={false}
        side={FrontSide}
      />
    </mesh>
  );
};

export default Atmosphere;
