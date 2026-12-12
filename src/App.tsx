import { useEffect } from 'react';
import GalaxyBackground from './components/scenes/GalaxyBackground/GalaxyBackground';
import CameraController from './components/camera/CameraController';
import SunLight from './components/effects/SunLight/SunLight';
import SolarSystem from './components/systems/SolarSystem';
import { textureLoader } from './components/objects/Celestial/utils/textureLoader';

const BACKGROUND_COLOR = '#01010a';

/** 3D scene. Rendered inside the main <Canvas>. */
const App = () => {
  useEffect(() => {
    textureLoader.preloadAllTextures();
  }, []);

  return (
    <>
      <color attach="background" args={[BACKGROUND_COLOR]} />
      <SolarSystem />
      <SunLight />
      <CameraController />
      <GalaxyBackground />
    </>
  );
};

export default App;
