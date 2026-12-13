import { useEffect, useState } from 'react';
import { Vector3 } from 'three';
import styles from './TargetHud.module.css';
import HudPanel from '../HudPanel/HudPanel';
import { useCameraStore } from '../../../store/useCameraStore';
import { getBodyById, SUN_ID } from '../../../data/celestialBodies';
import { getRegisteredBody } from '../../../store/bodyRegistry';
import { KM_TO_UNITS } from '../../../consts/scales';
import type {
  CelestialBodyData,
  CelestialBodyType,
} from '../../../types/celestialBody.type';
import {
  formatDistance,
  formatGravity,
  formatKm,
  formatMass,
  formatOrbitalPeriod,
  formatRotation,
  formatTemperature,
} from './formatBodyData';

const BODY_TYPE_LABELS: Record<CelestialBodyType, string> = {
  star: 'Estrella',
  planet: 'Planeta',
  dwarfPlanet: 'Planeta enano',
  satellite: 'Satélite',
};

const EARTH_ID = 'PL_EARTH';
/** The distances move with the clock: refreshed a few times a second. */
const DISTANCE_REFRESH_MS = 250;

const bodyPosition = new Vector3();
const otherPosition = new Vector3();

/** Current distance between two bodies, in km. */
const getDistanceKm = (fromId: string, toId: string) => {
  const from = getRegisteredBody(fromId);
  const to = getRegisteredBody(toId);
  if (!from || !to) return undefined;
  from.object.getWorldPosition(bodyPosition);
  to.object.getWorldPosition(otherPosition);
  return bodyPosition.distanceTo(otherPosition) / KM_TO_UNITS;
};

const Row = ({ label, value }: { label: string; value?: string }) =>
  value ? (
    <div className={styles.row}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  ) : null;

/** Distances to the Sun and to the Earth, as the simulation runs. */
const LiveDistances = ({ bodyId }: { bodyId: string }) => {
  const [distances, setDistances] = useState<{ sun?: number; earth?: number }>(
    {}
  );

  useEffect(() => {
    const update = () =>
      setDistances({
        sun: bodyId === SUN_ID ? undefined : getDistanceKm(bodyId, SUN_ID),
        earth:
          bodyId === EARTH_ID ? undefined : getDistanceKm(bodyId, EARTH_ID),
      });
    update();
    const interval = window.setInterval(update, DISTANCE_REFRESH_MS);
    return () => window.clearInterval(interval);
  }, [bodyId]);

  return (
    <>
      <Row
        label="Distancia al Sol"
        value={
          distances.sun !== undefined
            ? formatDistance(distances.sun)
            : undefined
        }
      />
      <Row
        label="Distancia a la Tierra"
        value={
          distances.earth !== undefined
            ? formatDistance(distances.earth)
            : undefined
        }
      />
    </>
  );
};

const BodyDetails = ({ body }: { body: CelestialBodyData }) => {
  const temperature = body.physical?.meanTemperatureC;
  return (
    <>
      <dl className={styles.rows}>
        <Row label="Radio" value={formatKm(body.radiusKm)} />
        <Row
          label="Masa"
          value={body.physical && formatMass(body.physical.massKg)}
        />
        <Row label="Gravedad" value={formatGravity(body)} />
        <Row label="Rotación" value={formatRotation(body)} />
        <Row
          label={body.type === 'satellite' ? 'Órbita' : 'Año'}
          value={formatOrbitalPeriod(body)}
        />
        <Row
          label={body.type === 'star' ? 'Superficie' : 'Temperatura'}
          value={
            temperature !== undefined
              ? formatTemperature(temperature)
              : undefined
          }
        />
        <LiveDistances bodyId={body.id} />
      </dl>
      {body.description && (
        <p className={styles.description}>{body.description}</p>
      )}
    </>
  );
};

/** Name and data of the focused body. Collapses down to its name. */
const TargetHud = () => {
  const focusTargetId = useCameraStore((state) => state.focusTargetId);
  const body = focusTargetId ? getBodyById(focusTargetId) : undefined;

  // Keep showing the last body while the panel fades out.
  const [shownBody, setShownBody] = useState(body);
  if (body && body !== shownBody) setShownBody(body);

  return (
    <HudPanel
      position="topLeft"
      visible={!!body}
      contentLabel="datos del cuerpo"
      className={styles.panel}
      header={
        shownBody && (
          <>
            <div className={styles.title}>{shownBody.name}</div>
            <div className={styles.subtitle}>
              <span
                className={styles.dot}
                style={{ background: shownBody.color }}
              />
              {BODY_TYPE_LABELS[shownBody.type]}
            </div>
          </>
        )
      }
    >
      {shownBody && <BodyDetails body={shownBody} />}
    </HudPanel>
  );
};

export default TargetHud;
