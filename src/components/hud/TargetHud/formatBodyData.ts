import { AU_KM } from '../../../consts/scales';
import type { CelestialBodyData } from '../../../types/celestialBody.type';

const GRAVITATIONAL_CONSTANT = 6.674e-11;
const DAYS_PER_YEAR = 365.25;
const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const formatNumber = (value: number, digits: number) =>
  value.toLocaleString('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });

const toSuperscript = (value: number) =>
  String(value)
    .split('')
    .map((char) => (char === '-' ? '⁻' : SUPERSCRIPTS[Number(char)]))
    .join('');

/** 5.972e24 → "5,97 × 10²⁴ kg". */
export const formatMass = (kg: number) => {
  const exponent = Math.floor(Math.log10(kg));
  return `${formatNumber(kg / 10 ** exponent, 2)} × 10${toSuperscript(exponent)} kg`;
};

/** Surface gravity from mass and radius: g = GM / r². */
export const formatGravity = (body: CelestialBodyData) => {
  if (!body.physical) return undefined;
  const radiusM = body.radiusKm * 1_000;
  const gravity =
    (GRAVITATIONAL_CONSTANT * body.physical.massKg) / radiusM ** 2;
  const digits = gravity < 0.1 ? 3 : gravity < 10 ? 2 : 1;
  return `${formatNumber(gravity, digits)} m/s²`;
};

/** A duration in hours, in the most readable unit. */
const formatHours = (hours: number) => {
  if (hours < 48) return `${formatNumber(hours, 1)} h`;
  const days = hours / 24;
  if (days < 2 * DAYS_PER_YEAR) return `${formatNumber(days, 1)} días`;
  return `${formatNumber(days / DAYS_PER_YEAR, 1)} años`;
};

/** Sidereal rotation: how long a turn on its axis takes. */
export const formatRotation = (body: CelestialBodyData) =>
  formatHours(Math.abs(body.rotation.periodHours));

/** How long a turn around its parent takes. */
export const formatOrbitalPeriod = (body: CelestialBodyData) =>
  body.orbit ? formatHours(body.orbit.periodDays * 24) : undefined;

export const formatTemperature = (celsius: number) =>
  `${celsius < 0 ? '−' : ''}${formatNumber(Math.abs(celsius), 0)} °C`;

/** In km up close, in astronomical units (with millions of km) far away. */
export const formatDistance = (km: number) => {
  if (km < 0.05 * AU_KM) return `${formatNumber(km, 0)} km`;
  return `${formatNumber(km / AU_KM, 2)} UA`;
};

export const formatKm = (value: number) => `${formatNumber(value, 0)} km`;
