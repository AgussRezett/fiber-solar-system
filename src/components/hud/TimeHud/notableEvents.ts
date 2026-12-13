/** Dates worth visiting: the camera goes to `bodyId` at `utc`. */
export interface NotableEvent {
  label: string;
  utc: string;
  bodyId: string;
}

/** Times of greatest eclipse (NASA's eclipse catalogues). */
export const NOTABLE_EVENTS: NotableEvent[] = [
  {
    label: 'Eclipse total de Sol',
    utc: '2024-04-08T18:17:00Z',
    bodyId: 'PL_EARTH',
  },
  {
    label: 'Eclipse total de Luna',
    utc: '2025-09-07T18:11:00Z',
    bodyId: 'MO_MOON',
  },
  {
    label: 'Eclipse total de Luna',
    utc: '2026-03-03T11:33:00Z',
    bodyId: 'MO_MOON',
  },
  {
    label: 'Eclipse total de Sol',
    utc: '2026-08-12T17:46:00Z',
    bodyId: 'PL_EARTH',
  },
  {
    label: 'Eclipse total de Sol',
    utc: '2027-08-02T10:07:00Z',
    bodyId: 'PL_EARTH',
  },
];
