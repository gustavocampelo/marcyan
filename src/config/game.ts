export type ShipId = 1 | 2 | 3;
export type StageId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
export const STAGE_COUNT = 15;
export interface ShipConfig {
  id: ShipId;
  name: string;
  className: string;
  description: string;
  color: string;
  speed: number;
  health: number;
  damage: number;
  interval: number;
  spread: number;
  missiles: number;
  missileCooldown: number;
  laserDuration: number;
  laserCooldown: number;
  power: number;
}
export const SHIPS: Record<ShipId, ShipConfig> = {
  1: {
    id: 1,
    name: 'AURORA',
    className: 'Interceptora leve',
    description: 'Precisão, agilidade e um começo impossível de esquecer.',
    color: '#fb66c4',
    speed: 310,
    health: 100,
    damage: 17,
    interval: 0.17,
    spread: 1,
    missiles: 0,
    missileCooldown: 0,
    laserDuration: 0,
    laserCooldown: 0,
    power: 2,
  },
  2: {
    id: 2,
    name: 'VERDANT',
    className: 'Caça de escolta',
    description: 'Blindagem reforçada. Canhões duplos. Mísseis que encontram o caminho.',
    color: '#b3e770',
    speed: 285,
    health: 145,
    damage: 21,
    interval: 0.16,
    spread: 2,
    missiles: 2,
    missileCooldown: 5,
    laserDuration: 0,
    laserCooldown: 0,
    power: 3,
  },
  3: {
    id: 3,
    name: 'RUBRA',
    className: 'Supremacia estelar',
    description: 'Três linhas de fogo e um laser capaz de atravessar o silêncio.',
    color: '#ff6f67',
    speed: 270,
    health: 190,
    damage: 25,
    interval: 0.13,
    spread: 3,
    missiles: 4,
    missileCooldown: 4,
    laserDuration: 2.4,
    laserCooldown: 10,
    power: 5,
  },
};
export const FINAL_UPGRADE = {
  missiles: 6,
  missileCooldown: 3.5,
  laserDuration: 3.2,
  laserCooldown: 8,
  laserDamage: 47,
};
export function equippedShip(id: ShipId, final: boolean): ShipConfig {
  return id === 3 && final
    ? {
        ...SHIPS[3],
        ...FINAL_UPGRADE,
        name: 'RUBRA EX',
        description:
          'Evolução final: seis mísseis e laser ampliado. O mesmo casco, um novo limite.',
      }
    : SHIPS[id];
}
export type InputMode = 'keyboard' | 'touch';
export const DIFFICULTY = {
  keyboard: { name: 'Arcade', attackInterval: 1, extraEnemies: 0 },
  touch: { name: 'Arcade +', attackInterval: 0.86, extraEnemies: 1 },
} as const;
export const TOUCH = { sensitivity: 1.4, deadZone: 2.5, smoothing: 28 };
export const BOOST = {
  duration: 12,
  cadence: 1.25,
  count: 2,
  damage: 60,
  speed: 310,
  turnRate: 2.8,
  ttl: 3.6,
};
export const MISSILE = { speed: 340, turnRate: 2.5, ttl: 3.8 };
export const ASCII = { cap: 180, lowCap: 80, life: 0.36, spacing: 9, slowFrame: 1 / 42 };
export type Pattern = 'line' | 'sine' | 'diagonal' | 'aimed' | 'fan' | 'weave' | 'stop';
export type Formation = 'column' | 'pairs' | 'v' | 'stair' | 'gate';
export type CombatEvent = 'none' | 'supply' | 'boost' | 'escort';
export type BossAttack = 'aim' | 'fan' | 'ring' | 'gate' | 'cross';
export interface Wave {
  at: number;
  count: number;
  pattern: Pattern;
  lane: number;
  formation: Formation;
  event: CombatEvent;
}
export interface StageConfig {
  id: StageId;
  name: string;
  location: string;
  subtitle: string;
  color: number;
  briefing: string[];
  bossName: string;
  bossHealth: number;
  waves: Wave[];
  attacks: BossAttack[];
  bossMotion: 'sweep' | 'orbit' | 'steps';
  bossRecovery: number;
  enemySpeed: number;
  enemyHealth: number;
}
type Recipe = [Pattern, Formation, number, CombatEvent?];
interface Sector {
  name: string;
  location: string;
  subtitle: string;
  color: number;
  message: string;
  hint: string;
  boss: string;
  attacks: BossAttack[];
  motion: StageConfig['bossMotion'];
  rhythm: number;
  recipe: Recipe[];
}
const sectors: Sector[] = [
  {
    name: 'Ecos de Órion',
    location: 'ÓRION',
    subtitle: 'Primeiro contato',
    color: 0x355a88,
    message:
      'Piloto, Ni-Pawdo na escuta. As rotas de Órion foram tomadas. Quinze setores nos separam do núcleo. Vamos recuperar cada um.',
    hint: 'No teclado, W ou seta para cima sobe; S ou seta para baixo desce. Segure Espaço para disparar. Nossa nave mantém a rota horizontal.',
    boss: 'VIGIA',
    attacks: ['aim', 'fan'],
    motion: 'sweep',
    rhythm: 8,
    recipe: [
      ['line', 'column', 0.25],
      ['line', 'pairs', 0.6, 'boost'],
      ['sine', 'v', 0.4],
      ['aimed', 'stair', 0.3, 'supply'],
    ],
  },
  {
    name: 'Trilho de Poeira',
    location: 'ÓRION',
    subtitle: 'Escolha sua passagem',
    color: 0x506486,
    message: 'Essas patrulhas viajam em pares. Cruze a linha entre uma formação e a próxima.',
    hint: 'Os itens H ativam mísseis automáticos por 12 segundos, até na Aurora. Uma nova coleta renova a duração.',
    boss: 'RASTREADOR',
    attacks: ['fan', 'aim', 'fan'],
    motion: 'steps',
    rhythm: 7.8,
    recipe: [
      ['line', 'pairs', 0.2],
      ['diagonal', 'stair', 0.7, 'boost'],
      ['aimed', 'pairs', 0.35],
      ['line', 'gate', 0.5, 'supply'],
      ['sine', 'v', 0.6],
    ],
  },
  {
    name: 'Maré de Íons',
    location: 'VÉSPER',
    subtitle: 'Aprenda o ritmo',
    color: 0x625294,
    message:
      'A nebulosa distorce os sensores. Observe o vaivém das naves antes de mudar de altitude.',
    hint: 'Não persiga cada inimigo. Reserve uma saída acima ou abaixo de você.',
    boss: 'OSCILADOR',
    attacks: ['aim', 'ring', 'fan'],
    motion: 'orbit',
    rhythm: 7.5,
    recipe: [
      ['sine', 'v', 0.3],
      ['weave', 'pairs', 0.6, 'boost'],
      ['aimed', 'column', 0.45],
      ['sine', 'stair', 0.2, 'supply'],
      ['fan', 'gate', 0.65],
    ],
  },
  {
    name: 'Passagem Estreita',
    location: 'VÉSPER',
    subtitle: 'A abertura é sua',
    color: 0x465a78,
    message: 'Encontramos portões de defesa. O corredor iluminado é a nossa passagem.',
    hint: 'O chefe avisa qual corredor ficará livre. Posicione-se antes da descarga.',
    boss: 'PORTEIRO',
    attacks: ['gate', 'aim', 'fan'],
    motion: 'steps',
    rhythm: 7.2,
    recipe: [
      ['line', 'gate', 0.25],
      ['stop', 'pairs', 0.6, 'boost'],
      ['diagonal', 'v', 0.4],
      ['fan', 'stair', 0.7, 'supply'],
      ['aimed', 'gate', 0.35],
    ],
  },
  {
    name: 'Fortaleza Aurora',
    location: 'BASTIÃO I',
    subtitle: 'Primeiro grande desafio',
    color: 0x7d547d,
    message:
      'O primeiro bastião está à frente. Vencendo seu guardião, a Verdant estará liberada. A conquista é no combate, piloto.',
    hint: 'Este chefe muda de ritmo quando perde blindagem. Mantenha distância dos leques e aproveite as pausas.',
    boss: 'SENTINELA',
    attacks: ['fan', 'gate', 'aim', 'ring'],
    motion: 'sweep',
    rhythm: 7,
    recipe: [
      ['aimed', 'pairs', 0.3],
      ['sine', 'v', 0.6, 'boost'],
      ['stop', 'gate', 0.4],
      ['diagonal', 'stair', 0.2, 'supply'],
      ['fan', 'pairs', 0.7],
      ['weave', 'gate', 0.45, 'boost'],
    ],
  },
  {
    name: 'Rota Esmeralda',
    location: 'ARCO VERDE',
    subtitle: 'Alvos em escolta',
    color: 0x345e56,
    message:
      'A Verdant traz blindagem e mísseis manuais. Estas escoltas são uma boa estreia para ela.',
    hint: 'Q ou o botão de míssil dispara duas unidades rastreadoras. Espere a recarga; o boost H continua sendo um recurso separado.',
    boss: 'ESCOLTA',
    attacks: ['aim', 'cross', 'fan'],
    motion: 'orbit',
    rhythm: 7.4,
    recipe: [
      ['stop', 'pairs', 0.3, 'escort'],
      ['weave', 'v', 0.6, 'boost'],
      ['aimed', 'column', 0.2],
      ['fan', 'pairs', 0.7, 'supply'],
      ['diagonal', 'gate', 0.5],
    ],
  },
  {
    name: 'Dobra Prismática',
    location: 'PRISMA',
    subtitle: 'Duas rotas, uma escolha',
    color: 0x54678a,
    message: 'As formações cruzam o setor em escadas. Não fique preso à altitude de um único alvo.',
    hint: 'Mísseis fazem curvas limitadas. Lance-os enquanto os inimigos ainda estão à frente.',
    boss: 'PRISMA',
    attacks: ['cross', 'gate', 'aim'],
    motion: 'steps',
    rhythm: 6.8,
    recipe: [
      ['diagonal', 'stair', 0.2],
      ['weave', 'pairs', 0.75, 'boost'],
      ['stop', 'v', 0.4],
      ['aimed', 'gate', 0.65, 'escort'],
      ['fan', 'stair', 0.3, 'supply'],
      ['sine', 'pairs', 0.55],
    ],
  },
  {
    name: 'Jardim de Ferro',
    location: 'ÓRBITA MECÂNICA',
    subtitle: 'A pausa também é uma arma',
    color: 0x596b4e,
    message:
      'As baterias param para mirar. Esse silêncio é o aviso: mude de altitude antes do tiro.',
    hint: 'Entre as baterias virá um suprimento. Recupere a blindagem sem abandonar sua rota de fuga.',
    boss: 'FERREIRO',
    attacks: ['gate', 'fan', 'cross'],
    motion: 'sweep',
    rhythm: 7,
    recipe: [
      ['stop', 'column', 0.35],
      ['fan', 'gate', 0.7, 'boost'],
      ['stop', 'pairs', 0.25],
      ['line', 'stair', 0.6, 'supply'],
      ['weave', 'v', 0.5, 'escort'],
      ['aimed', 'pairs', 0.2],
    ],
  },
  {
    name: 'Tempestade Violeta',
    location: 'VÓRTICE',
    subtitle: 'O céu muda de ritmo',
    color: 0x69477f,
    message:
      'Entramos na tempestade. Patrulhas rápidas alternam com bloqueios. Respire nos intervalos.',
    hint: 'Os anéis têm aberturas. Observe o núcleo antes de atacar, não apenas os projéteis depois.',
    boss: 'CICLONE',
    attacks: ['ring', 'cross', 'gate', 'aim'],
    motion: 'orbit',
    rhythm: 6.6,
    recipe: [
      ['weave', 'v', 0.3],
      ['diagonal', 'stair', 0.7, 'boost'],
      ['fan', 'gate', 0.4],
      ['stop', 'pairs', 0.2, 'escort'],
      ['sine', 'column', 0.6, 'supply'],
      ['aimed', 'v', 0.45],
    ],
  },
  {
    name: 'Bastião Rubro',
    location: 'BASTIÃO II',
    subtitle: 'O segundo limite',
    color: 0x8c505c,
    message:
      'Este bastião protege a Rubra. Vença o guardião e seu laser será nosso. Nenhum atalho até lá.',
    hint: 'Combine os mísseis da Verdant com o boost H. O chefe alterna corredores, anéis e rajadas.',
    boss: 'GUARDIÃO',
    attacks: ['gate', 'ring', 'cross', 'fan', 'aim'],
    motion: 'steps',
    rhythm: 6.5,
    recipe: [
      ['stop', 'gate', 0.25],
      ['aimed', 'pairs', 0.7, 'boost'],
      ['weave', 'v', 0.4, 'escort'],
      ['fan', 'stair', 0.2],
      ['sine', 'gate', 0.65, 'supply'],
      ['diagonal', 'pairs', 0.35],
      ['stop', 'v', 0.5, 'boost'],
    ],
  },
  {
    name: 'Pulso Carmesim',
    location: 'ARCO RUBRO',
    subtitle: 'Uma linha de luz',
    color: 0x814b54,
    message:
      'A Rubra está pronta. Canhões triplos e laser: agora temos como atravessar as linhas mais resistentes.',
    hint: 'E ou o botão de laser ativa um feixe temporário. Alinhe a altitude para aproveitar cada intervalo de dano.',
    boss: 'PULSAR',
    attacks: ['fan', 'cross', 'gate'],
    motion: 'sweep',
    rhythm: 6.8,
    recipe: [
      ['stop', 'column', 0.4, 'escort'],
      ['fan', 'pairs', 0.7, 'boost'],
      ['aimed', 'v', 0.3],
      ['weave', 'stair', 0.65, 'supply'],
      ['stop', 'gate', 0.25],
      ['diagonal', 'v', 0.5],
    ],
  },
  {
    name: 'Coroa de Fragmentos',
    location: 'COROA',
    subtitle: 'Nenhuma linha é permanente',
    color: 0x8a634b,
    message:
      'São os destroços de uma antiga defesa. As patrulhas usam suas aberturas para nos cercar.',
    hint: 'Guarde o laser para as escoltas que param. Use mísseis nos alvos que cruzam sua linha.',
    boss: 'COROA',
    attacks: ['ring', 'gate', 'ring', 'cross'],
    motion: 'orbit',
    rhythm: 6.4,
    recipe: [
      ['sine', 'gate', 0.25],
      ['stop', 'v', 0.6, 'escort'],
      ['diagonal', 'pairs', 0.4, 'boost'],
      ['fan', 'stair', 0.7],
      ['weave', 'gate', 0.3, 'supply'],
      ['aimed', 'column', 0.55],
    ],
  },
  {
    name: 'Horizonte Partido',
    location: 'FENDA',
    subtitle: 'Leia o próximo movimento',
    color: 0x415e7e,
    message:
      'A fenda mistura todos os padrões que conhecemos. Você já sabe ler cada um. Agora encontre o intervalo entre eles.',
    hint: 'A dificuldade vem das combinações, não da pressa. O aviso do chefe sempre vem antes da descarga.',
    boss: 'FRATURA',
    attacks: ['cross', 'fan', 'gate', 'ring'],
    motion: 'steps',
    rhythm: 6.2,
    recipe: [
      ['weave', 'pairs', 0.7],
      ['aimed', 'gate', 0.3, 'escort'],
      ['stop', 'stair', 0.6, 'boost'],
      ['diagonal', 'v', 0.25],
      ['fan', 'column', 0.5, 'supply'],
      ['sine', 'gate', 0.65],
      ['aimed', 'pairs', 0.35],
    ],
  },
  {
    name: 'Forja da Última Luz',
    location: 'FORJA EX',
    subtitle: 'A evolução precisa ser conquistada',
    color: 0x847045,
    message:
      'A forja guarda o módulo EX da Rubra. Derrote seu protetor para instalar seis mísseis e um laser mais forte antes do núcleo.',
    hint: 'É o último upgrade, não uma quarta nave. Você poderá equipá-lo no hangar após a vitória.',
    boss: 'FORJADOR',
    attacks: ['gate', 'cross', 'ring', 'aim', 'fan'],
    motion: 'sweep',
    rhythm: 6,
    recipe: [
      ['stop', 'pairs', 0.3, 'escort'],
      ['weave', 'gate', 0.65, 'boost'],
      ['fan', 'v', 0.4],
      ['aimed', 'stair', 0.2, 'supply'],
      ['diagonal', 'pairs', 0.7, 'escort'],
      ['sine', 'gate', 0.35],
      ['stop', 'column', 0.5, 'boost'],
    ],
  },
  {
    name: 'Última Estrela',
    location: 'NÚCLEO MARCYAN',
    subtitle: 'O céu volta a ser nosso',
    color: 0x765580,
    message:
      'Chegamos, piloto. O Arconte reúne tudo que enfrentamos. A Rubra EX está disponível: equipe-a e vamos devolver as estrelas.',
    hint: 'Três etapas, cinco padrões e pausas para contra-atacar. Preserve suas vidas. Eu fico no rádio até o fim.',
    boss: 'ARCONTE',
    attacks: ['aim', 'gate', 'ring', 'cross', 'fan'],
    motion: 'orbit',
    rhythm: 5.8,
    recipe: [
      ['weave', 'v', 0.3],
      ['stop', 'gate', 0.65, 'escort'],
      ['fan', 'pairs', 0.4, 'boost'],
      ['diagonal', 'stair', 0.2],
      ['aimed', 'v', 0.7, 'supply'],
      ['sine', 'gate', 0.35, 'escort'],
      ['stop', 'pairs', 0.55],
      ['fan', 'stair', 0.4, 'boost'],
    ],
  },
];
export const STAGES = Object.fromEntries(
  sectors.map((s, index) => {
    const id = (index + 1) as StageId;
    const block = Math.floor(index / 5);
    return [
      id,
      {
        id,
        name: s.name,
        location: s.location,
        subtitle: s.subtitle,
        color: s.color,
        briefing: [s.message, s.hint],
        bossName: s.boss,
        bossHealth: [
          650, 800, 950, 1100, 1450, 1650, 1850, 2050, 2250, 2800, 3100, 3350, 3600, 4100, 5000,
        ][index],
        attacks: s.attacks,
        bossMotion: s.motion,
        bossRecovery: Math.max(1.6, 3.1 - index * 0.08),
        enemySpeed: 67 + index * 2,
        enemyHealth: 30 + block * 22 + (index % 5) * 3,
        waves: s.recipe.map(([pattern, formation, lane, event = 'none'], i) => ({
          at: 2 + i * s.rhythm + (i % 2 ? 1 : 0),
          count: 3 + block + (i % 3 === 2 ? 1 : 0),
          pattern,
          formation,
          lane,
          event,
        })),
      },
    ];
  }),
) as Record<StageId, StageConfig>;
export const WORLD = {
  width: 480,
  height: 840,
  top: 190,
  bottom: 660,
  playerX: 72,
  projectileCap: 220,
  enemyCap: 32,
  particleCap: 180,
};
export const COMBAT = {
  enemyFirstAttack: 0.9,
  enemyFirstStagger: 0.08,
  enemyTelegraph: 0.55,
  bossTelegraph: 0.95,
  invulnerability: 1.35,
  respawnProtection: 3,
  missileDamage: 90,
  laserDamage: 36,
  laserTick: 0.12,
  contactDamage: 28,
  bulletDamage: 15,
  powerDuration: 10,
  enemyBulletSpeed: 115,
  playerBulletSpeed: 480,
  minFireDistance: 170,
  pickupSpeed: 60,
};
