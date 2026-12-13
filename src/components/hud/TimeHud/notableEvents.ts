/** What happens, named in the interface (i18n `time.events`). */
export type NotableEventKind = 'totalSolarEclipse' | 'totalLunarEclipse';

/** Dates worth visiting: the camera goes to `bodyId` at `utc`. */
export interface NotableEvent {
  kind: NotableEventKind;
  utc: string;
  bodyId: string;
}

/** Times of greatest eclipse (NASA's eclipse catalogues). */
export const NOTABLE_EVENTS: NotableEvent[] = [
  {
    kind: 'totalSolarEclipse',
    utc: '2024-04-08T18:17:00Z',
    bodyId: 'PL_EARTH',
  },
  {
    kind: 'totalLunarEclipse',
    utc: '2025-09-07T18:11:00Z',
    bodyId: 'MO_MOON',
  },
  {
    kind: 'totalLunarEclipse',
    utc: '2026-03-03T11:33:00Z',
    bodyId: 'MO_MOON',
  },
  {
    kind: 'totalSolarEclipse',
    utc: '2026-08-12T17:46:00Z',
    bodyId: 'PL_EARTH',
  },
  {
    kind: 'totalSolarEclipse',
    utc: '2027-08-02T10:07:00Z',
    bodyId: 'PL_EARTH',
  },
];
