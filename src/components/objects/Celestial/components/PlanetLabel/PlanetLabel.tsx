import { useRef } from 'react';
import type { Group } from 'three';
import { useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useApparentSizeFade } from '../../hooks/useApparentSizeFade';
import { useTap } from '../../hooks/useTap';
import styles from './PlanetLabel.module.css';

/** The label only takes clicks once it is clearly visible. */
const INTERACTIVE_OPACITY = 0.1;
const WRAPPER_STYLE = { pointerEvents: 'none', userSelect: 'none' } as const;

interface Props {
  name: string;
  color: string;
  /** Radius of the body in scene units. */
  bodyRadius: number;
  onTap: () => void;
}

const PlanetLabel = ({ name, color, bodyRadius, onTap }: Props) => {
  const anchorRef = useRef<Group>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const tap = useTap(onTap);
  // drei's <Html> mounts into R3F's event container, which is only connected
  // after the first render. Mounting earlier makes it recreate its root
  // mid-commit ("synchronously unmount a root" error), so wait for it.
  const eventsConnected = useThree((state) => state.events.connected != null);

  useApparentSizeFade({
    targetRef: anchorRef,
    radius: bodyRadius,
    onOpacityChange: (opacity) => {
      const label = labelRef.current;
      if (!label) return;
      label.style.opacity = String(opacity);
      label.style.pointerEvents =
        opacity > INTERACTIVE_OPACITY ? 'auto' : 'none';
    },
  });

  if (!eventsConnected) return null;

  return (
    <group ref={anchorRef}>
      {/*
        The wrapper must never take pointer events: it sits on top of the
        planet's centre and would swallow the clicks meant for the canvas.
        (Without `transform`, drei only applies `style`, not `pointerEvents`.)
        The label enables itself once it is visible.
      */}
      <Html center style={WRAPPER_STYLE}>
        <div
          ref={labelRef}
          className={styles.labelContainer}
          style={{ opacity: 0, pointerEvents: 'none' }}
          title={`Navegar a ${name}`}
          {...tap}
        >
          <div
            className={styles.orientationCircle}
            style={{ borderColor: color }}
          />
          <span className={styles.labelText}>{name}</span>
        </div>
      </Html>
    </group>
  );
};

export default PlanetLabel;
