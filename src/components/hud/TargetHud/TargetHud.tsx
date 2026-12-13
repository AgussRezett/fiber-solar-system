import { useEffect, useMemo, useState } from 'react';
import { Vector3 } from 'three';
import styles from './TargetHud.module.css';
import HudPanel from '../HudPanel/HudPanel';
import { useCameraStore } from '../../../store/useCameraStore';
import { getBodyById, SUN_ID } from '../../../data/celestialBodies';
import { getRegisteredBody } from '../../../store/bodyRegistry';
import { KM_TO_UNITS } from '../../../consts/scales';
import { getBodyName, getBodyText, useI18n } from '../../../i18n';
import type { CelestialBodyData } from '../../../types/celestialBody.type';
import { createBodyFormat, type BodyFormat } from './formatBodyData';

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

interface DetailsProps {
  body: CelestialBodyData;
  format: BodyFormat;
}

/** Distances to the Sun and to the Earth, as the simulation runs. */
const LiveDistances = ({ body, format }: DetailsProps) => {
  const { t } = useI18n();
  const [distances, setDistances] = useState<{ sun?: number; earth?: number }>(
    {}
  );

  useEffect(() => {
    const update = () =>
      setDistances({
        sun: body.id === SUN_ID ? undefined : getDistanceKm(body.id, SUN_ID),
        earth:
          body.id === EARTH_ID ? undefined : getDistanceKm(body.id, EARTH_ID),
      });
    update();
    const interval = window.setInterval(update, DISTANCE_REFRESH_MS);
    return () => window.clearInterval(interval);
  }, [body.id]);

  return (
    <>
      <Row
        label={t.body.distanceToSun}
        value={
          distances.sun !== undefined
            ? format.distance(distances.sun)
            : undefined
        }
      />
      <Row
        label={t.body.distanceToEarth}
        value={
          distances.earth !== undefined
            ? format.distance(distances.earth)
            : undefined
        }
      />
    </>
  );
};

const BodyDetails = ({ body, format }: DetailsProps) => {
  const { t } = useI18n();
  const temperature = body.physical?.meanTemperatureC;
  const description = getBodyText(t, body.id)?.description;
  return (
    <>
      <dl className={styles.rows}>
        <Row label={t.body.radius} value={format.km(body.radiusKm)} />
        <Row
          label={t.body.mass}
          value={body.physical && format.mass(body.physical.massKg)}
        />
        <Row label={t.body.gravity} value={format.gravity(body)} />
        <Row label={t.body.rotation} value={format.rotation(body)} />
        <Row
          label={body.type === 'satellite' ? t.body.orbit : t.body.year}
          value={format.orbitalPeriod(body)}
        />
        <Row
          label={body.type === 'star' ? t.body.surface : t.body.temperature}
          value={
            temperature !== undefined
              ? format.temperature(temperature)
              : undefined
          }
        />
        <LiveDistances body={body} format={format} />
      </dl>
      {description && <p className={styles.description}>{description}</p>}
    </>
  );
};

/** Name and data of the focused body. Collapses down to its name. */
const TargetHud = () => {
  const i18n = useI18n();
  const { t } = i18n;
  const format = useMemo(() => createBodyFormat(i18n), [i18n]);
  const focusTargetId = useCameraStore((state) => state.focusTargetId);
  const body = focusTargetId ? getBodyById(focusTargetId) : undefined;

  // Keep showing the last body while the panel fades out.
  const [shownBody, setShownBody] = useState(body);
  if (body && body !== shownBody) setShownBody(body);

  return (
    <HudPanel
      position="topLeft"
      visible={!!body}
      contentLabel={t.body.panelContent}
      className={styles.panel}
      header={
        shownBody && (
          <>
            <div className={styles.title}>{getBodyName(t, shownBody.id)}</div>
            <div className={styles.subtitle}>
              <span
                className={styles.dot}
                style={{ background: shownBody.color }}
              />
              {t.bodyTypes[shownBody.type]}
            </div>
          </>
        )
      }
    >
      {shownBody && <BodyDetails body={shownBody} format={format} />}
    </HudPanel>
  );
};

export default TargetHud;
