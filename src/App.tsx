import { Suspense } from 'react';
import SkyBackground from './components/scenes/SkyBackground/SkyBackground';
import DeepSpace from './components/scenes/deepSpace/DeepSpace';
import CameraController from './components/camera/CameraController';
import SunLight from './components/effects/SunLight/SunLight';
import SunGlow from './components/effects/SunGlow/SunGlow';
import ShadowSystem from './components/effects/shadows/ShadowSystem';
import SolarSystem from './components/systems/SolarSystem';
import SmallBodies from './components/objects/SmallBodies/SmallBodies';
import LabelLayoutSystem from './components/objects/Celestial/labels/LabelLayoutSystem';
import SceneWarmup from './loading/SceneWarmup';
import SimulationClockTicker from './simulation/SimulationClockTicker';
import LensEffects from './components/effects/lens/LensEffects';
import LayerFadeTicker from './components/systems/LayerFadeTicker';
import { useLayer } from './store/layerFade';

const BACKGROUND_COLOR = '#01010a';

/** 3D scene. Rendered inside the main <Canvas>. */
const App = () => {
  const showMilkyWay = useLayer('milkyWay');
  return (
    <>
      <color attach="background" args={[BACKGROUND_COLOR]} />
      <SimulationClockTicker />
      <LayerFadeTicker />
      <SunLight />
      <ShadowSystem />
      <LensEffects />
      <CameraController />
      {/*
      One boundary for the whole scene: it appears at once, with every texture
      in place, and SceneWarmup runs only after all of it has mounted.
    */}
      <Suspense fallback={null}>
        <SolarSystem />
        <SmallBodies />
        <SunGlow />
        {showMilkyWay && <SkyBackground />}
        <DeepSpace />
        <LabelLayoutSystem />
        <SceneWarmup />
      </Suspense>
    </>
  );
};

export default App;
