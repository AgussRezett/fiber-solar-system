import { createRoot } from 'react-dom/client';
import { Canvas, events as createPointerEvents } from '@react-three/fiber';
import { ACESFilmicToneMapping } from 'three';
import '@fontsource-variable/inter';
import './index.css';
import App from './App';
import CameraHud from './components/hud/CameraHud/CameraHud';
import LoadingScreen from './components/scenes/LoadingScreen/LoadingScreen';
import { textureCache } from './loading/textureCache';
import { getStartupTextureUrls } from './loading/textureManifest';
import { computeLensPointer } from './components/effects/lens/lensProjection';

// Start every download before React even renders.
textureCache.preload(getStartupTextureUrls());

/**
 * Real scale (1 unit = 1,000 km): near/far span 19 orders of magnitude, from
 * 1 km off Phobos to the far side of the Milky Way, so a logarithmic depth
 * buffer is needed to avoid z-fighting. The camera starts above the Sun and flies in.
 */
const CAMERA = {
  position: [0, 4_000, 16_000] as const,
  near: 0.001,
  far: 1e16,
};

createRoot(document.getElementById('root')!).render(
  <>
    <CameraHud />
    <LoadingScreen />
    {/* Nothing is rendered until SceneWarmup has the GPU ready. */}
    <Canvas
      frameloop="never"
      camera={CAMERA}
      // Picking goes through the same lens distortion as the image.
      events={(store) => ({
        ...createPointerEvents(store),
        compute: computeLensPointer,
      })}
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
