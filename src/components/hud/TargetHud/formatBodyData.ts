import { AU_KM } from '../../../consts/scales';
import type { I18n } from '../../../i18n';
import type { CelestialBodyData } from '../../../types/celestialBody.type';

const GRAVITATIONAL_CONSTANT = 6.674e-11;
const DAYS_PER_YEAR = 365.25;
const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const toSuperscript = (value: number) =>
  String(value)
    .split('')
    .map((char) => (char === '-' ? '⁻' : SUPERSCRIPTS[Number(char)]))
    .join('');

/**
 * The info panel's values in a language: its digit grouping and decimal
 * mark, and its words for the units.
 */
export const createBodyFormat = ({ intl, t }: I18n) => {
  const number = (value: number, digits: number) =>
    value.toLocaleString(intl, {
      minimumFractionDigits: 0,
      maximumFractionDigits: digits,
    });

  /** A duration in hours, in the most readable unit. */
  const hours = (value: number) => {
    if (value < 48) return `${number(value, 1)} ${t.units.hours}`;
    const days = value / 24;
    if (days < 2 * DAYS_PER_YEAR) return `${number(days, 1)} ${t.units.days}`;
    return `${number(days / DAYS_PER_YEAR, 1)} ${t.units.years}`;
  };

  return {
    /** 5.972e24 → "5.97 × 10²⁴ kg". */
    mass: (kg: number) => {
      const exponent = Math.floor(Math.log10(kg));
      return `${number(kg / 10 ** exponent, 2)} × 10${toSuperscript(exponent)} kg`;
    },

    /** Surface gravity from mass and radius: g = GM / r². */
    gravity: (body: CelestialBodyData) => {
      if (!body.physical) return undefined;
      const radiusM = body.radiusKm * 1_000;
      const gravity =
        (GRAVITATIONAL_CONSTANT * body.physical.massKg) / radiusM ** 2;
      const digits = gravity < 0.1 ? 3 : gravity < 10 ? 2 : 1;
      return `${number(gravity, digits)} m/s²`;
    },

    /** Sidereal rotation: how long a turn on its axis takes. */
    rotation: (body: CelestialBodyData) =>
      hours(Math.abs(body.rotation.periodHours)),

    /** How long a turn around its parent takes. */
    orbitalPeriod: (body: CelestialBodyData) =>
      body.orbit ? hours(body.orbit.periodDays * 24) : undefined,

    temperature: (celsius: number) =>
      `${celsius < 0 ? '−' : ''}${number(Math.abs(celsius), 0)} °C`,

    /** In km up close, in astronomical units far away. */
    distance: (km: number) =>
      km < 0.05 * AU_KM
        ? `${number(km, 0)} km`
        : `${number(km / AU_KM, 2)} ${t.units.au}`,

    km: (value: number) => `${number(value, 0)} km`,
  };
};

export type BodyFormat = ReturnType<typeof createBodyFormat>;
