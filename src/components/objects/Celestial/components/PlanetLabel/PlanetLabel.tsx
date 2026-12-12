import { useEffect, useRef } from 'react';
import type { Group } from 'three';
import { useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { registerLabel } from '../../labels/labelRegistry';
import { useTap } from '../../hooks/useTap';
import styles from './PlanetLabel.module.css';

const WRAPPER_STYLE = { pointerEvents: 'none', userSelect: 'none' } as const;

interface Props {
  bodyId: string;
  name: string;
  color: string;
  /** Radius of the body in scene units. */
  bodyRadius: number;
  /** Higher wins when labels overlap. */
  priority: number;
  onTap: () => void;
}

/**
 * Marker and name of a body. Its visibility is decided by LabelLayoutSystem,
 * which looks at every label at once to avoid overlaps.
 */
const PlanetLabel = ({
  bodyId,
  name,
  color,
  bodyRadius,
  priority,
  onTap,
}: Props) => {
  const anchorRef = useRef<Group>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const tap = useTap(onTap);
  // drei's <Html> mounts into R3F's event container, which is only connected
  // after the first render. Mounting earlier makes it recreate its root
  // mid-commit ("synchronously unmount a root" error), so wait for it.
  const eventsConnected = useThree((state) => state.events.connected != null);

  useEffect(
    () =>
      registerLabel({
        id: bodyId,
        anchorRef,
        elementRef: labelRef,
        textRef,
        bodyRadius,
        priority,
        opacity: 0,
        textWidth: 0,
      }),
    [bodyId, bodyRadius, priority]
  );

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
          <span ref={textRef} className={styles.labelText}>
            {name}
          </span>
        </div>
      </Html>
    </group>
  );
};

export default PlanetLabel;
