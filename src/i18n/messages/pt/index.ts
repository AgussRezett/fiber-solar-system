import type { Messages } from '../types';
import { bodies } from './bodies';

export const pt: Messages = {
  language: {
    label: 'Idioma',
  },

  loading: 'Carregando',

  panel: {
    show: (content) => `Mostrar ${content}`,
    hide: (content) => `Ocultar ${content}`,
  },

  bodyTypes: {
    star: 'Estrela',
    planet: 'Planeta',
    dwarfPlanet: 'Planeta anão',
    satellite: 'Satélite',
  },

  search: {
    placeholder: 'Buscar um corpo',
    noResults: 'Nenhum resultado',
    moonOf: (parent, parentId) =>
      parentId === 'PL_EARTH' ? 'Satélite da Terra' : `Satélite de ${parent}`,
  },

  body: {
    goTo: (name) => `Ir para ${name}`,
    panelContent: 'dados do corpo',
    radius: 'Raio',
    mass: 'Massa',
    gravity: 'Gravidade',
    rotation: 'Rotação',
    year: 'Ano',
    orbit: 'Órbita',
    temperature: 'Temperatura',
    surface: 'Superfície',
    distanceToSun: 'Distância ao Sol',
    distanceToEarth: 'Distância à Terra',
  },

  units: {
    hours: 'h',
    days: 'dias',
    years: 'anos',
    au: 'UA',
  },

  camera: {
    nearest: 'Mais perto',
    label: 'Câmera',
    orbit: 'Órbita',
    free: 'Livre',
    fly: 'Voar',
    flyTitle: 'Voar com a câmera livre',
    orbitAction: 'Orbitar',
    orbitTitle: 'Orbitar o corpo mais próximo',
    panelContent: 'controles',
    controls: {
      orbit: [
        ['Arrastar', 'Girar'],
        ['Roda', 'Zoom'],
        ['A / D', 'Girar para os lados'],
        ['E / Q', 'Girar para cima / baixo'],
        ['W / S', 'Aproximar / afastar'],
        ['Z / C', 'Inclinar a vista'],
        ['Clique no corpo', 'Voltar a girar'],
        ['Esc', 'Câmera livre'],
      ],
      orbitTouch: [
        ['Arrastar', 'Girar'],
        ['Pinçar', 'Zoom'],
        ['Tocar um corpo', 'Viajar / voltar a girar'],
        ['Voar', 'Câmera livre com sticks'],
      ],
      free: [
        ['Arrastar', 'Olhar'],
        ['W A S D / setas', 'Mover-se'],
        ['E / Q', 'Subir / descer'],
        ['Shift', 'Acelerar'],
        ['Roda', 'Avançar / recuar'],
        ['Roda + arrastar', 'Velocidade'],
      ],
    },
  },

  flight: {
    orbit: 'Órbita',
    hint: 'Stick esquerdo: mover-se · direito ou arrastar: olhar',
    move: 'Mover-se',
    look: 'Olhar',
    turbo: 'Turbo',
    up: 'Subir',
    down: 'Descer',
  },

  layers: {
    title: 'Camadas',
    panelContent: 'camadas',
    hidden: (count) => (count === 1 ? '1 oculta' : `${count} ocultas`),
    names: {
      orbits: 'Órbitas',
      labels: 'Nomes e marcadores',
      atmospheres: 'Atmosferas',
      clouds: 'Nuvens',
      asteroidBelt: 'Cinturão de asteroides',
      kuiperBelt: 'Cinturão de Kuiper',
      stars: 'Estrelas',
      milkyWay: 'Via Láctea',
    },
  },

  compass: {
    milkyWay: 'Via Láctea',
  },

  fullscreen: {
    enter: 'Tela cheia',
    exit: 'Sair da tela cheia',
    unsupportedTip:
      'Este navegador não permite ver uma página em tela cheia. Toque em **Compartilhar** e **Adicionar à Tela de Início**: por esse ícone o Kepelar abre sem as barras do navegador.',
  },

  hud: {
    hide: 'Ocultar a interface (H)',
    show: 'Mostrar a interface (H)',
    opacity: 'Opacidade da interface',
  },

  time: {
    live: 'Ao vivo',
    showingNow: 'Mostrando o momento atual',
    backToNow: 'Voltar ao momento atual',
    chooseDate: 'Escolher data',
    paused: 'Pausado',
    slower: 'Mais devagar',
    slowerTitle: 'Mais devagar / para trás',
    faster: 'Mais rápido',
    pause: 'Pausar',
    resume: 'Continuar',
    rates: {
      realTime: 'Tempo real',
      minute: '1 min/s',
      hour: '1 hora/s',
      day: '1 dia/s',
      week: '1 semana/s',
      month: '1 mês/s',
      year: '1 ano/s',
    },
    timeline: 'Linha do tempo',
    dateUtc: 'Data (UTC)',
    timeUtc: 'Hora (UTC)',
    go: 'Ir',
    notableDates: 'Datas em destaque',
    events: {
      totalSolarEclipse: 'Eclipse solar total',
      totalLunarEclipse: 'Eclipse lunar total',
    },
  },

  bodies,
};
