import { createRoot } from 'react-dom/client';
import { Canvas } from '@react-three/fiber';
import { ACESFilmicToneMapping } from 'three';
import './index.css';
import App from './App';
import CameraHud from './components/hud/CameraHud/CameraHud';
import LoadingScreen from './components/scenes/LoadingScreen/LoadingScreen';
import { textureCache } from './loading/textureCache';
import { getSceneTextureUrls } from './loading/textureManifest';

// Start every download before React even renders.
textureCache.preload(getSceneTextureUrls());

/**
 * near/far span ~11 orders of magnitude (from Phobos up close to the sky
 * sphere), so a logarithmic depth buffer is needed to avoid z-fighting.
 */
const CAMERA = {
  position: [0, 50, 200] as const,
  near: 0.001,
  far: 100_000_000,
};

createRoot(document.getElementById('root')!).render(
  <>
    <CameraHud />
    <LoadingScreen />
    {/* Nothing is rendered until SceneWarmup has the GPU ready. */}
    <Canvas
      frameloop="never"
      camera={CAMERA}
      gl={{
        logarithmicDepthBuffer: true,
        toneMapping: ACESFilmicToneMapping,
        toneMappingExposure: 1,
      }}
    >
      <App />
    </Canvas>
  </>
);
