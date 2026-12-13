import { bodies } from './bodies';

/**
 * English: the main language, and the model for every other one. Its shape
 * is the `Messages` type, so a translation that misses or misspells a key
 * does not compile.
 *
 * Plain strings where the text is fixed; functions where it takes values
 * (counts, names), so each language can word and inflect them its own way.
 * `**text**` marks bold (see RichText).
 */
export const en = {
  language: {
    label: 'Language',
  },

  loading: 'Loading',

  panel: {
    show: (content: string) => `Show ${content}`,
    hide: (content: string) => `Hide ${content}`,
  },

  bodyTypes: {
    star: 'Star',
    planet: 'Planet',
    dwarfPlanet: 'Dwarf planet',
    satellite: 'Moon',
  },

  search: {
    placeholder: 'Search for a body',
    noResults: 'No results',
    /** The parent's id too, for languages that need an article. */
    moonOf: (parent: string, parentId: string) =>
      parentId === 'PL_EARTH' ? 'Moon of Earth' : `Moon of ${parent}`,
  },

  body: {
    goTo: (name: string) => `Go to ${name}`,
    panelContent: 'body data',
    radius: 'Radius',
    mass: 'Mass',
    gravity: 'Gravity',
    rotation: 'Rotation',
    year: 'Year',
    orbit: 'Orbit',
    temperature: 'Temperature',
    surface: 'Surface',
    distanceToSun: 'Distance to the Sun',
    distanceToEarth: 'Distance to Earth',
  },

  units: {
    hours: 'h',
    days: 'days',
    years: 'years',
    au: 'AU',
  },

  camera: {
    nearest: 'Nearest',
    label: 'Camera',
    orbit: 'Orbit',
    free: 'Free',
    fly: 'Fly',
    flyTitle: 'Fly with the free camera',
    orbitAction: 'Orbit',
    orbitTitle: 'Orbit the nearest body',
    panelContent: 'controls',
    controls: {
      orbit: [
        ['Drag', 'Rotate'],
        ['Wheel', 'Zoom'],
        ['A / D', 'Rotate sideways'],
        ['E / Q', 'Rotate up / down'],
        ['W / S', 'Zoom in / out'],
        ['Z / C', 'Tilt the view'],
        ['Click the body', 'Spin again'],
        ['Esc', 'Free camera'],
      ],
      orbitTouch: [
        ['Drag', 'Rotate'],
        ['Pinch', 'Zoom'],
        ['Tap a body', 'Travel / spin again'],
        ['Fly', 'Free camera with sticks'],
      ],
      free: [
        ['Drag', 'Look'],
        ['W A S D / arrows', 'Move'],
        ['E / Q', 'Up / down'],
        ['Shift', 'Speed up'],
        ['Wheel', 'Forward / back'],
        ['Wheel + drag', 'Speed'],
      ],
    },
  },

  flight: {
    orbit: 'Orbit',
    hint: 'Left stick: move · right stick or drag: look',
    move: 'Move',
    look: 'Look',
    turbo: 'Turbo',
    up: 'Up',
    down: 'Down',
  },

  layers: {
    title: 'Layers',
    panelContent: 'layers',
    hidden: (count: number) => `${count} hidden`,
    names: {
      orbits: 'Orbits',
      labels: 'Names and markers',
      atmospheres: 'Atmospheres',
      clouds: 'Clouds',
      asteroidBelt: 'Asteroid belt',
      kuiperBelt: 'Kuiper belt',
      stars: 'Stars',
      milkyWay: 'Milky Way',
    },
  },

  compass: {
    milkyWay: 'Milky Way',
  },

  fullscreen: {
    enter: 'Fullscreen',
    exit: 'Exit fullscreen',
    unsupportedTip:
      'This browser cannot show a page in fullscreen. Tap **Share** and **Add to Home Screen**: from that icon Kepelar opens without the browser bars.',
  },

  hud: {
    hide: 'Hide the interface (H)',
    show: 'Show the interface (H)',
    opacity: 'Interface opacity',
  },

  time: {
    live: 'Live',
    showingNow: 'Showing the present moment',
    backToNow: 'Back to the present moment',
    chooseDate: 'Choose a date',
    paused: 'Paused',
    slower: 'Slower',
    slowerTitle: 'Slower / backwards',
    faster: 'Faster',
    pause: 'Pause',
    resume: 'Resume',
    rates: {
      realTime: 'Real time',
      minute: '1 min/s',
      hour: '1 hour/s',
      day: '1 day/s',
      week: '1 week/s',
      month: '1 month/s',
      year: '1 year/s',
    },
    timeline: 'Timeline',
    dateUtc: 'Date (UTC)',
    timeUtc: 'Time (UTC)',
    go: 'Go',
    notableDates: 'Notable dates',
    events: {
      totalSolarEclipse: 'Total solar eclipse',
      totalLunarEclipse: 'Total lunar eclipse',
    },
  },

  bodies,
};
