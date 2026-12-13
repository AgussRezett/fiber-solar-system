import { useFrame } from '@react-three/fiber';
import { tickLayerFades } from '../../store/layerFade';

/** Advances the layers' fades once per frame, before anything draws. */
const LayerFadeTicker = () => {
  useFrame((_, delta) => tickLayerFades(delta));
  return null;
};

export default LayerFadeTicker;
