/** Fullscreen API, with the prefixed one of older Safari. */
type WebkitDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void>;
};
type WebkitElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void>;
};

const doc = document as WebkitDocument;

export const isFullscreenSupported = () =>
  Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);

export const isFullscreen = () =>
  Boolean(doc.fullscreenElement ?? doc.webkitFullscreenElement);

/** Opened from the home screen: already without the browser's bars. */
export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.matchMedia('(display-mode: fullscreen)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

export const toggleFullscreen = async () => {
  if (isFullscreen()) {
    await (doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.());
    return;
  }
  const root = document.documentElement as WebkitElement;
  await (root.requestFullscreen?.({ navigationUI: 'hide' }) ??
    root.webkitRequestFullscreen?.());
};

export const FULLSCREEN_EVENTS = [
  'fullscreenchange',
  'webkitfullscreenchange',
] as const;
