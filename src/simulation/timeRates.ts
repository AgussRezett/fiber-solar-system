/** Simulated seconds per real second, from fastest backwards to fastest forwards. */
const FORWARD_RATES = [
  { rate: 1, label: 'Tiempo real' },
  { rate: 60, label: '1 min/s' },
  { rate: 3_600, label: '1 hora/s' },
  { rate: 86_400, label: '1 día/s' },
  { rate: 604_800, label: '1 semana/s' },
  { rate: 2_629_800, label: '1 mes/s' },
  { rate: 31_557_600, label: '1 año/s' },
] as const;

export interface TimeRate {
  rate: number;
  label: string;
}

export const TIME_RATES: TimeRate[] = [
  ...[...FORWARD_RATES]
    .reverse()
    .map(({ rate, label }) => ({ rate: -rate, label: `−${label}` })),
  ...FORWARD_RATES,
];

/** Index of real time, the default rate. */
export const REAL_TIME_RATE_INDEX = TIME_RATES.findIndex(
  ({ rate }) => rate === 1
);
