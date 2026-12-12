import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { LensPass, setActiveLensPass } from './lensPass';
import { LENS_SETTINGS } from './lensSettings';

/** Renders after everything else has updated the frame. */
const LENS_RENDER_PRIORITY = 1;

/**
 * Vignette and subtle lens distortion over the whole scene. A useFrame with
 * a positive priority takes over rendering from R3F: the scene is drawn here,
 * through the lens pass.
 */
const LensEffects = () => {
  const gl = useThree((state) => state.gl);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const pixelRatio = useThree((state) => state.viewport.dpr);
  const passRef = useRef<LensPass | null>(null);

  useEffect(() => {
    const pass = new LensPass(gl);
    passRef.current = pass;
    setActiveLensPass(pass);
    return () => {
      setActiveLensPass(null);
      passRef.current = null;
      pass.dispose();
    };
  }, [gl]);

  useEffect(() => {
    passRef.current?.setSize(width, height, pixelRatio);
  }, [gl, width, height, pixelRatio]);

  useFrame(({ gl: renderer, scene, camera }) => {
    passRef.current?.render(renderer, scene, camera);
  }, LENS_RENDER_PRIORITY);

  return null;
};

const LensEffectsGate = () => (LENS_SETTINGS.enabled ? <LensEffects /> : null);

export default LensEffectsGate;
