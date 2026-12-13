import type { Messages } from '../types';
import { bodies } from './bodies';

export const es: Messages = {
  language: {
    label: 'Idioma',
  },

  loading: 'Cargando',

  panel: {
    show: (content) => `Mostrar ${content}`,
    hide: (content) => `Ocultar ${content}`,
  },

  bodyTypes: {
    star: 'Estrella',
    planet: 'Planeta',
    dwarfPlanet: 'Planeta enano',
    satellite: 'Satélite',
  },

  search: {
    placeholder: 'Buscar un cuerpo',
    noResults: 'Sin resultados',
    moonOf: (parent, parentId) =>
      parentId === 'PL_EARTH'
        ? 'Satélite de la Tierra'
        : `Satélite de ${parent}`,
  },

  body: {
    goTo: (name) => `Ir a ${name}`,
    panelContent: 'datos del cuerpo',
    radius: 'Radio',
    mass: 'Masa',
    gravity: 'Gravedad',
    rotation: 'Rotación',
    year: 'Año',
    orbit: 'Órbita',
    temperature: 'Temperatura',
    surface: 'Superficie',
    distanceToSun: 'Distancia al Sol',
    distanceToEarth: 'Distancia a la Tierra',
  },

  units: {
    hours: 'h',
    days: 'días',
    years: 'años',
    au: 'UA',
  },

  camera: {
    nearest: 'Más cerca',
    label: 'Cámara',
    orbit: 'Órbita',
    free: 'Libre',
    fly: 'Volar',
    flyTitle: 'Volar con la cámara libre',
    orbitAction: 'Orbitar',
    orbitTitle: 'Orbitar el cuerpo más cercano',
    panelContent: 'controles',
    controls: {
      orbit: [
        ['Arrastrar', 'Rotar'],
        ['Rueda', 'Zoom'],
        ['A / D', 'Rotar a los lados'],
        ['E / Q', 'Rotar arriba / abajo'],
        ['W / S', 'Acercar / alejar'],
        ['Z / C', 'Inclinar la vista'],
        ['Clic en el cuerpo', 'Volver a girar'],
        ['Esc', 'Cámara libre'],
      ],
      orbitTouch: [
        ['Arrastrar', 'Rotar'],
        ['Pellizcar', 'Zoom'],
        ['Tocar un cuerpo', 'Viajar / volver a girar'],
        ['Volar', 'Cámara libre con sticks'],
      ],
      free: [
        ['Arrastrar', 'Mirar'],
        ['W A S D / flechas', 'Moverse'],
        ['E / Q', 'Subir / bajar'],
        ['Shift', 'Acelerar'],
        ['Rueda', 'Avanzar / retroceder'],
        ['Rueda + arrastrar', 'Velocidad'],
      ],
    },
  },

  flight: {
    orbit: 'Órbita',
    hint: 'Stick izquierdo: moverte · derecho o arrastrar: mirar',
    move: 'Moverse',
    look: 'Mirar',
    turbo: 'Turbo',
    up: 'Subir',
    down: 'Bajar',
  },

  layers: {
    title: 'Capas',
    panelContent: 'capas',
    hidden: (count) => (count === 1 ? '1 oculta' : `${count} ocultas`),
    names: {
      orbits: 'Órbitas',
      labels: 'Nombres y marcadores',
      atmospheres: 'Atmósferas',
      clouds: 'Nubes',
      asteroidBelt: 'Cinturón de asteroides',
      kuiperBelt: 'Cinturón de Kuiper',
      stars: 'Estrellas',
      milkyWay: 'Vía Láctea',
    },
  },

  compass: {
    milkyWay: 'Vía Láctea',
  },

  fullscreen: {
    enter: 'Pantalla completa',
    exit: 'Salir de pantalla completa',
    unsupportedTip:
      'Este navegador no deja ver una página en pantalla completa. Tocá **Compartir** y **Agregar a inicio**: desde ese ícono Kepelar se abre sin las barras del navegador.',
  },

  hud: {
    hide: 'Ocultar la interfaz (H)',
    show: 'Mostrar la interfaz (H)',
    opacity: 'Opacidad de la interfaz',
  },

  time: {
    live: 'En vivo',
    showingNow: 'Mostrando el momento actual',
    backToNow: 'Volver al momento actual',
    chooseDate: 'Elegir fecha',
    paused: 'En pausa',
    slower: 'Más lento',
    slowerTitle: 'Más lento / hacia atrás',
    faster: 'Más rápido',
    pause: 'Pausar',
    resume: 'Reanudar',
    rates: {
      realTime: 'Tiempo real',
      minute: '1 min/s',
      hour: '1 hora/s',
      day: '1 día/s',
      week: '1 semana/s',
      month: '1 mes/s',
      year: '1 año/s',
    },
    timeline: 'Línea de tiempo',
    dateUtc: 'Fecha (UTC)',
    timeUtc: 'Hora (UTC)',
    go: 'Ir',
    notableDates: 'Fechas destacadas',
    events: {
      totalSolarEclipse: 'Eclipse total de Sol',
      totalLunarEclipse: 'Eclipse total de Luna',
    },
  },

  bodies,
};
