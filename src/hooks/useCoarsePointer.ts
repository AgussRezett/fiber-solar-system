import { useSyncExternalStore } from 'react';

const QUERY = '(pointer: coarse)';

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};

/** Whether the main pointer is a finger (phones and tablets). */
export const useCoarsePointer = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches);
