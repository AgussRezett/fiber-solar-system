/**
 * Simulated seconds per real second, forwards. `id` names the rate in the
 * interface (i18n `time.rates`).
 */
const FORWARD_RATES = [
  { rate: 1, id: 'realTime' },
  { rate: 60, id: 'minute' },
  { rate: 3_600, id: 'hour' },
  { rate: 86_400, id: 'day' },
  { rate: 604_800, id: 'week' },
  { rate: 2_629_800, id: 'month' },
  { rate: 31_557_600, id: 'year' },
] as const;

export type TimeRateId = (typeof FORWARD_RATES)[number]['id'];

export interface TimeRate {
  /** Negative: backwards. */
  rate: number;
  id: TimeRateId;
}

/** From fastest backwards to fastest forwards. */
export const TIME_RATES: TimeRate[] = [
  ...[...FORWARD_RATES].reverse().map(({ rate, id }) => ({ rate: -rate, id })),
  ...FORWARD_RATES,
];

/** Index of real time, the default rate. */
export const REAL_TIME_RATE_INDEX = TIME_RATES.findIndex(
  ({ rate }) => rate === 1
);
