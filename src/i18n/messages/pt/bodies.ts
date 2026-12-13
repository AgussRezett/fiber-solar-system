import type { Messages } from '../types';

export const bodies: Messages['bodies'] = {
  SOL_001: {
    name: 'Sol',
    description:
      'A estrela do Sistema Solar: uma esfera de plasma que concentra 99,8 % da sua massa. No seu núcleo, a fusão de hidrogênio em hélio libera a energia que ilumina os planetas.',
  },
  PL_MERCURY: {
    name: 'Mercúrio',
    description:
      'O menor planeta e o mais próximo do Sol. Quase não tem atmosfera, por isso vai de 430 °C de dia a −180 °C à noite.',
  },
  PL_VENUS: {
    name: 'Vênus',
    description:
      'Quase do tamanho da Terra, mas sua densa atmosfera de dióxido de carbono provoca um efeito estufa extremo: é o planeta mais quente, com cerca de 465 °C na superfície.',
  },
  PL_EARTH: {
    name: 'Terra',
    description:
      'Nosso planeta: o único conhecido com água líquida na superfície e com vida. Seu campo magnético e sua atmosfera o protegem da radiação solar.',
  },
  MO_MOON: {
    name: 'Lua',
    description:
      'O único satélite natural da Terra. Sempre nos mostra a mesma face: leva o mesmo tempo para girar sobre si mesma e para dar uma volta na Terra.',
  },
  PL_MARS: {
    name: 'Marte',
    description:
      'O planeta vermelho: o óxido de ferro tinge sua superfície. Tem o vulcão mais alto do Sistema Solar, o Monte Olimpo, e sinais de que um dia correu água líquida.',
  },
  MO_PHOBOS: {
    name: 'Fobos',
    description:
      'A maior das duas luas de Marte, um corpo irregular de uns 27 km. Orbita tão perto que se aproxima um pouco mais a cada século: acabará despedaçada ou colidindo com Marte.',
  },
  MO_DEIMOS: {
    name: 'Deimos',
    description:
      'A lua menor e mais distante de Marte, com apenas 12 km. Como Fobos, pode ser um asteroide capturado.',
  },
  DW_CERES: {
    name: 'Ceres',
    description:
      'O maior corpo do cinturão de asteroides e o único planeta anão do Sistema Solar interior. Na cratera Occator há manchas brilhantes de sais.',
  },
  PL_JUPITER: {
    name: 'Júpiter',
    description:
      'O maior planeta: tem mais que o dobro da massa de todos os outros juntos. A Grande Mancha Vermelha é uma tempestade maior que a Terra que dura há séculos.',
  },
  MO_IO: {
    name: 'Io',
    description:
      'O corpo com mais atividade vulcânica do Sistema Solar: as marés de Júpiter aquecem seu interior e mantêm centenas de vulcões ativos.',
  },
  MO_EUROPA: {
    name: 'Europa',
    description:
      'Sob sua crosta de gelo há um oceano global de água salgada, com mais água que todos os oceanos da Terra. Um dos melhores lugares para procurar vida.',
  },
  MO_GANYMEDE: {
    name: 'Ganimedes',
    description:
      'A maior lua do Sistema Solar, maior que Mercúrio. É a única com campo magnético próprio e também esconde um oceano sob o gelo.',
  },
  MO_CALLISTO: {
    name: 'Calisto',
    description:
      'Uma das superfícies mais antigas e cheias de crateras do Sistema Solar: quase não mudou em 4 bilhões de anos.',
  },
  PL_SATURN: {
    name: 'Saturno',
    description:
      'Famoso por seus anéis de gelo e rocha, com cerca de 280.000 km de diâmetro, mas em geral menos de 1 km de espessura. É o planeta menos denso: flutuaria na água.',
  },
  MO_MIMAS: {
    name: 'Mimas',
    description:
      'Uma pequena lua de Saturno com uma cratera enorme, Herschel, de cerca de 130 km: quase um terço do seu diâmetro.',
  },
  MO_ENCELADUS: {
    name: 'Encélado',
    description:
      'Lança jatos de vapor de água e gelo do seu polo sul, que alimentam o anel E de Saturno. Por baixo há um oceano de água líquida.',
  },
  MO_TETHYS: {
    name: 'Tétis',
    description:
      'Uma lua gelada de Saturno, cortada por um cânion de cerca de 2.000 km de comprimento: Ithaca Chasma.',
  },
  MO_DIONE: {
    name: 'Dione',
    description:
      'Uma lua de gelo e rocha de Saturno, com penhascos de gelo brilhantes de centenas de metros de altura.',
  },
  MO_RHEA: {
    name: 'Reia',
    description:
      'A segunda maior lua de Saturno: uma bola de gelo com um pouco de rocha, muito fria e cheia de crateras.',
  },
  MO_TITAN: {
    name: 'Titã',
    description:
      'A maior lua de Saturno e a única do Sistema Solar com uma atmosfera densa. Tem lagos e rios, mas de metano e etano líquidos.',
  },
  MO_IAPETUS: {
    name: 'Jápeto',
    description:
      'Tem duas faces: uma escura como carvão e outra brilhante como neve. Uma cordilheira percorre seu equador como uma costura.',
  },
  PL_URANUS: {
    name: 'Urano',
    description:
      'Gira deitado: seu eixo é inclinado 98°, provavelmente por uma colisão gigante. O metano da sua atmosfera lhe dá a cor azul-clara.',
  },
  MO_MIRANDA: {
    name: 'Miranda',
    description:
      'A menor das grandes luas de Urano, com uma superfície caótica e penhascos de até 20 km de altura, os mais altos conhecidos.',
  },
  MO_ARIEL: {
    name: 'Ariel',
    description:
      'A mais brilhante das luas de Urano, com uma superfície jovem cortada por vales e cânions.',
  },
  MO_UMBRIEL: {
    name: 'Umbriel',
    description:
      'A mais escura das grandes luas de Urano: sua superfície antiga e cheia de crateras reflete muito pouca luz.',
  },
  MO_TITANIA: {
    name: 'Titânia',
    description:
      'A maior lua de Urano. Seus enormes cânions sugerem que seu interior se expandiu ao congelar.',
  },
  MO_OBERON: {
    name: 'Oberon',
    description:
      'A mais distante das grandes luas de Urano, escura e cheia de crateras antigas.',
  },
  PL_NEPTUNE: {
    name: 'Netuno',
    description:
      'O planeta mais distante, com os ventos mais rápidos do Sistema Solar: passam de 2.000 km/h. Foi descoberto por cálculos antes de ser visto ao telescópio.',
  },
  MO_TRITON: {
    name: 'Tritão',
    description:
      'A maior lua de Netuno e a única grande que orbita ao contrário: provavelmente é um objeto do cinturão de Kuiper capturado. Tem gêiseres de nitrogênio.',
  },
  DW_PLUTO: {
    name: 'Plutão',
    description:
      'Foi o nono planeta até 2006, quando foi reclassificado como planeta anão. A sonda New Horizons revelou uma enorme geleira de nitrogênio em forma de coração.',
  },
  MO_CHARON: {
    name: 'Caronte',
    description:
      'A maior lua de Plutão, com metade do seu tamanho. Os dois estão sincronizados: sempre mostram um ao outro a mesma face.',
  },
};
