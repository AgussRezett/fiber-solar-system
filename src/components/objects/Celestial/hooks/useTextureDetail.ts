import { useRef, useState, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3, type Object3D } from 'three';
import type { TextureDetail } from '../../../../loading/textureLod';
import { getApparentSizePx } from '../utils/apparentSize';

/**
 * On-screen diameter (px) above which the high level is requested. The low
 * level (1024 px wide) shows ~512 texels across the visible hemisphere, so it
 * still looks sharp here; asking early hides the download time.
 */
const HIGH_DETAIL_ABOVE_PX = 200;
/** Below this the high level is released. The gap avoids flip-flopping. */
const LOW_DETAIL_BELOW_PX = 80;

const worldPosition = new Vector3();

/**
 * Level of detail of a body's textures, from its size on screen: the full
 * textures are only downloaded and kept on the GPU while the body is close
 * enough for them to make a difference.
 */
export const useTextureDetail = (
  bodyRef: RefObject<Object3D | null>,
  radius: number
) => {
  const [detail, setDetail] = useState<TextureDetail>('low');
  const current = useRef<TextureDetail>('low');

  useFrame(({ camera, size }) => {
    const body = bodyRef.current;
    if (!body) return;

    body.getWorldPosition(worldPosition);
    const sizePx = getApparentSizePx(
      radius * 2,
      camera.position.distanceTo(worldPosition),
      camera,
      size.height
    );

    const next =
      sizePx > HIGH_DETAIL_ABOVE_PX
        ? 'high'
        : sizePx < LOW_DETAIL_BELOW_PX
          ? 'low'
          : current.current;
    if (next === current.current) return;

    current.current = next;
    setDetail(next);
  });

  return detail;
};
