const SUN_LIGHT_INTENSITY = 2;
const AMBIENT_INTENSITY = 0.08;

/** Point light at the Sun's position, without distance falloff. */
const SunLight = () => (
  <>
    <pointLight
      position={[0, 0, 0]}
      intensity={SUN_LIGHT_INTENSITY}
      distance={0}
      decay={0}
      color="#ffffff"
    />
    <ambientLight intensity={AMBIENT_INTENSITY} />
  </>
);

export default SunLight;
