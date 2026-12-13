import { useEffect, useRef } from 'react';
import { MathUtils, Vector3, type PerspectiveCamera } from 'three';
import styles from './GalaxyCompass.module.css';
import { getActiveCamera } from '../../camera/activeCamera';
import { getRegisteredBody } from '../../../store/bodyRegistry';
import { SUN_ID } from '../../../data/celestialBodies';
import { readGalaxyCompass } from './galaxyDirection';
import { useI18n } from '../../../i18n';

/** Distance kept from the edges of the screen (px)... */
const EDGE_MARGIN_PX = 44;
/** ...more at the bottom, clear of the clock. */
const BOTTOM_MARGIN_PX = 104;
/** Gap between the arrow and its name, towards the screen centre (px). */
const NAME_GAP_PX = 14;
/** How quickly it fades in and out (1/s). */
const FADE_RATE = 4;
/** How quickly it slides along the edge after the camera (1/s). */
const FOLLOW_RATE = 10;

const sunPosition = new Vector3();

/**
 * Far out in deep space, looking away from the Milky Way leaves only black:
 * this keeps a hint of where it is. A soft glow on the edge of the screen,
 * as if its light were coming in from there, with a small arrow and its
 * name, sliding along the edges as the camera turns. It fades in only while
 * the galaxy is out of view, and takes no clicks.
 */
const GalaxyCompass = () => {
  const { t } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    let opacity = 0;
    /** Smoothed direction on screen (unit vector). */
    let direction: { x: number; y: number } | null = null;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const delta = Math.min((now - last) / 1000, 0.1);
      last = now;
      const root = rootRef.current;
      const marker = markerRef.current;
      const arrow = arrowRef.current;
      const glow = glowRef.current;
      const name = nameRef.current;
      const camera = getActiveCamera() as PerspectiveCamera | null;
      const sun = getRegisteredBody(SUN_ID);
      if (!root || !marker || !arrow || !glow || !name || !camera || !sun) {
        return;
      }

      sun.object.getWorldPosition(sunPosition);
      const reading = readGalaxyCompass(camera, sunPosition);
      opacity = MathUtils.damp(opacity, reading.visibility, FADE_RATE, delta);
      if (opacity < 0.01 && reading.visibility === 0) {
        if (root.style.visibility !== 'hidden') {
          root.style.visibility = 'hidden';
          direction = null;
        }
        return;
      }
      root.style.visibility = 'visible';
      root.style.opacity = opacity.toFixed(3);

      // Slides around the edge instead of jumping across it.
      const length = Math.hypot(reading.x, reading.y);
      const target = { x: reading.x / length, y: reading.y / length };
      if (!direction) {
        direction = target;
      } else {
        const angle = Math.atan2(direction.y, direction.x);
        let turn = Math.atan2(target.y, target.x) - angle;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        const next = angle + turn * (1 - Math.exp(-FOLLOW_RATE * delta));
        direction = { x: Math.cos(next), y: Math.sin(next) };
      }

      // Where that direction meets the edges, inset by the margins (the
      // rectangle's centre is moved up by the extra bottom margin).
      const width = window.innerWidth;
      const height = window.innerHeight;
      const centreX = width / 2;
      const centreY = (EDGE_MARGIN_PX + height - BOTTOM_MARGIN_PX) / 2;
      const scale = Math.min(
        (width / 2 - EDGE_MARGIN_PX) / Math.max(Math.abs(direction.x), 1e-6),
        (height - EDGE_MARGIN_PX - BOTTOM_MARGIN_PX) /
          2 /
          Math.max(Math.abs(direction.y), 1e-6)
      );
      const x = centreX + direction.x * scale;
      const y = centreY + direction.y * scale;
      const degrees = (Math.atan2(direction.y, direction.x) * 180) / Math.PI;

      marker.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      arrow.style.transform = `rotate(${degrees.toFixed(1)}deg)`;
      // The name on the inner side of the arrow, whatever the edge.
      const nameX = -direction.x * (name.offsetWidth / 2 + NAME_GAP_PX);
      const nameY = -direction.y * (name.offsetHeight / 2 + NAME_GAP_PX);
      name.style.transform = `translate(-50%, -50%) translate(${nameX.toFixed(1)}px, ${nameY.toFixed(1)}px)`;
      // The glow sits on the screen's edge itself, half off screen.
      const glowX = centreX + direction.x * (scale + EDGE_MARGIN_PX);
      const glowY =
        centreY +
        direction.y *
          (scale + (direction.y > 0 ? BOTTOM_MARGIN_PX : EDGE_MARGIN_PX));
      glow.style.transform = `translate(${glowX.toFixed(1)}px, ${glowY.toFixed(1)}px)`;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div ref={rootRef} className={styles.compass} aria-hidden>
      <div ref={glowRef} className={styles.glow} />
      <div ref={markerRef} className={styles.marker}>
        <div ref={arrowRef} className={styles.arrow} />
        <span ref={nameRef} className={styles.name}>
          {t.compass.milkyWay}
        </span>
      </div>
    </div>
  );
};

export default GalaxyCompass;
