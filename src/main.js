import './style.css';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const W = 100;
const H = 60;
const TILE = 32;

const DIRS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

// ============================================================
// ASSETS
// ============================================================

const BASE_PATH = import.meta.env.BASE_URL;

const ASSET_PATH = `${BASE_PATH}assets/numbium/`;
const CHARACTER_PATH = `${ASSET_PATH}characters/`;

const assets = {};

const assetPaths = {
  floor: `${ASSET_PATH}floor.png`,
  wall: `${ASSET_PATH}wall.png`,

  maya: `${CHARACTER_PATH}maya.png`,

  ruina: `${CHARACTER_PATH}ruina.png`,
  vigia: `${CHARACTER_PATH}vigia.png`,
  espinho: `${CHARACTER_PATH}espinho.png`,
  devorador: `${CHARACTER_PATH}devorador.png`,

  will_puf: `${CHARACTER_PATH}will_puf.png`,
  will_juba: `${CHARACTER_PATH}will_juba.png`,
  will_paris: `${CHARACTER_PATH}will_paris.png`,
  will_amanita: `${CHARACTER_PATH}will_amanita.png`,
};

for (const [name, path] of Object.entries(assetPaths)) {
  const img = new Image();

  img.onload = () => draw();

  img.onerror = () => {
    console.error(
      `Não foi possível carregar o asset: ${path}`,
    );
  };

  img.src = path;
  assets[name] = img;
}

// ============================================================
// CORES
// ============================================================

const COLORS = {
  wall: '#252a29',
  floor: '#6e6958',
  grid: 'rgba(215,200,157,.08)',

  exit: '#74d5bd',
  exitLocked: '#703c3c',

  core: '#efb25b',

  willP: '#c9d8ca',
  willJ: '#9ed7c2',
  willPa: '#d5b15d',
  willA: '#e36b5c',
};

// ============================================================
// MICÉLIOS ALIADOS / VONTADES
// ============================================================

const shrineDefs = [
  {
    id: 'puf',
    name: 'Proteção',
    source: 'Puf',
    x: 12,
    y: 10,
    color: COLORS.willP,
    key: 'Q',
    cooldown: 3,
  },

  {
    id: 'juba',
    name: 'Harmonia',
    source: 'Juba',
    x: 20,
    y: 46,
    color: COLORS.willJ,
    key: 'E',
    cooldown: 3,
  },

  {
    id: 'paris',
    name: 'Ordem',
    source: 'Paris',
    x: 76,
    y: 9,
    color: COLORS.willPa,
    key: 'R',
    cooldown: 3,
  },

  {
    id: 'amanita',
    name: 'Criação',
    source: 'Amanita',
    x: 84,
    y: 47,
    color: COLORS.willA,
    key: 'T',
    cooldown: 4,
  },
];

// ============================================================
// MICÉLIOS HOSTIS
// ============================================================

const ghostDefs = [
  {
    id: 'ruina',
    name: 'Ruína',
    x: 30,
    y: 12,
    hp: 80,
    damage: 18,
    speed: 1,
    color: '#70645d',
    sprite: 'ruina',
    vision: 8,
  },

  {
    id: 'vigia',
    name: 'Vigia',
    x: 69,
    y: 13,
    hp: 65,
    damage: 12,
    speed: 1,
    color: '#d7e1d6',
    sprite: 'vigia',
    vision: 10,
    ranged: true,
  },

  {
    id: 'espinho',
    name: 'Espinho',
    x: 74,
    y: 44,
    hp: 95,
    damage: 15,
    speed: 1,
    color: '#7c9a58',
    sprite: 'espinho',
    vision: 7,
  },

  {
    id: 'devorador',
    name: 'Devorador',
    x: 90,
    y: 31,
    hp: 110,
    damage: 22,
    speed: 2,
    color: '#c95a4e',
    sprite: 'devorador',
    vision: 9,
  },
];

// ============================================================
// ESTADO
// ============================================================

let state;
let tileSize = TILE;

let view = {
  ox: 0,
  oy: 0,
  scale: 1,
};

let toastTimer;

// ============================================================
// NOVO JOGO
// ============================================================

function validateImportantPositions(map) {
  const points = [
    {
      name: 'Maya',
      x: 8,
      y: 44,
    },
    {
      name: 'Saída',
      x: 8,
      y: 44,
    },
    {
      name: 'Puf',
      x: 12,
      y: 10,
    },
    {
      name: 'Juba',
      x: 20,
      y: 46,
    },
    {
      name: 'Paris',
      x: 76,
      y: 9,
    },
    {
      name: 'Amanita',
      x: 84,
      y: 47,
    },
    {
      name: 'Ruína',
      x: 30,
      y: 12,
    },
    {
      name: 'Vigia',
      x: 69,
      y: 13,
    },
    {
      name: 'Espinho',
      x: 74,
      y: 44,
    },
    {
      name: 'Devorador',
      x: 90,
      y: 31,
    },
    {
      name: 'Centelha',
      x: 94,
      y: 8,
    },
  ];

  for (const point of points) {
    if (
      !isWalkable(
        map,
        point.x,
        point.y
      )
    ) {
      console.error(
        `ERRO DE MAPA: ${point.name} está em uma célula bloqueada (${point.x}, ${point.y}).`
      );
    }
  }
}
function freshState() {
  const map = createMap();

  return {
    map,

    // ========================================================
    // MAYA
    // ========================================================

    maya: {
      // Ponto de entrada da dungeon
      x: 8,
      y: 44,

      hp: 100,
      ap: 2,
      shield: 0,

      // Mantido para compatibilidade com o restante do jogo.
      // Não representa mais os antigos pellets.
      energized: 0,

      gotSpark: false,
    },

    // ========================================================
    // SAÍDA
    // ========================================================
    // A saída fica EXATAMENTE na entrada.
    // Ela só pode ser usada depois que Maya obtiver a Centelha.

    exit: {
      x: 8,
      y: 44,
    },

    // ========================================================
    // CENTELHA DOS TITÃS
    // ========================================================
    // Fica no extremo oposto da dungeon.

    core: {
      x: 94,
      y: 8,
    },

    // ========================================================
    // VONTADES
    // ========================================================

    wills: Object.fromEntries(
      shrineDefs.map(s => [
        s.id,
        false,
      ])
    ),

    willCooldowns: Object.fromEntries(
      shrineDefs.map(s => [
        s.id,
        0,
      ])
    ),

    // ========================================================
    // MICÉLIOS HOSTIS
    // ========================================================

    ghosts: ghostDefs.map(g => ({
      ...g,

      alive: true,

      hp: g.hp,

      mode: 'wander',

      lastX: g.x,
      lastY: g.y,

      stunned: 0,
    })),

    // ========================================================
    // ESTADO DA PARTIDA
    // ========================================================

    turn: 1,

    alert: 0,

    // explore → escape
    phase: 'explore',

    // Fica true depois das 4 Vontades.
    coreUnlocked: false,

    over: false,

    win: false,

    // ========================================================
    // REGISTRO
    // ========================================================

    log: [],

    // ========================================================
    // EXPLORAÇÃO
    // ========================================================

    explored: new Set([
      '5,54',
    ]),

    // ========================================================
    // EFEITOS TEMPORÁRIOS DO MAPA
    // ========================================================

    temporaryWalls: new Map(),
  };
}

function createMap() {
  const m = Array.from(
    { length: H },
    () => Array(W).fill('#')
  );

  const inside = (x, y) =>
    x >= 0 &&
    y >= 0 &&
    x < W &&
    y < H;

  const floor = (x, y) => {
    if (
      x > 0 &&
      y > 0 &&
      x < W - 1 &&
      y < H - 1
    ) {
      m[y][x] = '.';
    }
  };

  const room = (x, y, w, h) => {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        floor(xx, yy);
      }
    }
  };

  const corridorH = (x1, x2, y, width = 1) => {
    const min = Math.min(x1, x2);
    const max = Math.max(x1, x2);

    for (let x = min; x <= max; x++) {
      for (let dy = 0; dy < width; dy++) {
        floor(x, y + dy);
      }
    }
  };

  const corridorV = (y1, y2, x, width = 1) => {
    const min = Math.min(y1, y2);
    const max = Math.max(y1, y2);

    for (let y = min; y <= max; y++) {
      for (let dx = 0; dx < width; dx++) {
        floor(x + dx, y);
      }
    }
  };

  const block = (x, y, w, h) => {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        if (
          inside(xx, yy) &&
          m[yy][xx] === '.'
        ) {
          m[yy][xx] = 'X';
        }
      }
    }
  };

  // ==========================================================
  // OESTE — CRIPTA
  // ==========================================================

  room(2, 3, 16, 11);
  room(20, 4, 18, 10);
  room(3, 18, 17, 12);
  room(22, 18, 16, 13);
  room(4, 35, 18, 12);
  room(23, 38, 15, 15);

  corridorH(17, 21, 8, 2);
  corridorH(19, 23, 24, 2);
  corridorH(20, 23, 41, 2);

  corridorV(13, 18, 9, 2);
  corridorV(30, 38, 29, 2);

  // ==========================================================
  // CENTRO — COMPLEXO
  // ==========================================================

  room(40, 5, 18, 14);
  room(40, 23, 20, 15);
  room(40, 41, 18, 14);

  corridorH(37, 40, 11, 2);
  corridorH(36, 40, 27, 2);
  corridorH(38, 40, 48, 2);

  corridorV(19, 24, 48, 2);
  corridorV(38, 41, 48, 2);

  // Hub central
  room(57, 18, 12, 24);

  // ==========================================================
  // NORDESTE — CAVERNAS
  // ==========================================================

  room(72, 3, 16, 11);
  room(90, 2, 8, 14);

  room(71, 18, 15, 12);
  room(88, 18, 10, 15);

  corridorH(68, 72, 8, 2);
  corridorH(68, 71, 24, 2);

  corridorV(14, 18, 79, 2);
  corridorV(30, 41, 78, 2);

  // ==========================================================
  // Ponte entre as cavernas superiores e a câmara da Centelha.
  // ==========================================================
  
  corridorH(86, 90, 8, 2);

  // ==========================================================
  // SUDESTE — REGIÕES FÚNGICAS
  // ==========================================================

  room(70, 37, 16, 16);
  room(88, 37, 10, 18);

  corridorH(68, 70, 45, 2);
  corridorH(84, 88, 45, 2);

  // ==========================================================
  // GRANDE CORREDOR DA DUNGEON
  // ==========================================================

  corridorV(8, 52, 58, 2);

  // ==========================================================
  // ROTAS SECUNDÁRIAS
  // ==========================================================

  corridorH(58, 72, 13, 1);
  corridorH(58, 71, 34, 1);
  corridorH(58, 70, 51, 1);

  corridorV(18, 27, 66, 1);

  // ==========================================================
  // Corredor vertical que conecta o setor leste superior,
  // intermediário e inferior.
  // ==========================================================

corridorV(13, 45, 86, 2);

  // ==========================================================
  // CRIPTA — OBSTÁCULOS
  // ==========================================================

  block(5, 5, 2, 2);
  block(13, 5, 2, 2);

  block(5, 10, 2, 2);
  block(14, 10, 2, 2);

  block(24, 6, 3, 1);
  block(31, 6, 2, 2);

  block(26, 11, 2, 2);
  block(34, 10, 2, 2);

  block(6, 21, 2, 2);
  block(15, 25, 2, 2);

  block(25, 21, 3, 2);
  block(32, 27, 2, 2);

  block(7, 39, 2, 2);
  block(15, 43, 2, 2);

  block(27, 42, 3, 2);
  block(31, 48, 2, 2);

  // ==========================================================
  // COMPLEXO CENTRAL
  // ==========================================================

  block(43, 8, 2, 2);
  block(51, 7, 2, 2);
  block(44, 14, 3, 1);

  block(43, 27, 2, 2);
  block(51, 31, 2, 2);
  block(55, 35, 2, 2);

  block(44, 45, 2, 2);
  block(52, 50, 3, 1);

  // ==========================================================
  // HUB CENTRAL
  // ==========================================================

  block(60, 22, 2, 2);
  block(65, 22, 2, 2);
  block(61, 31, 3, 2);
  block(65, 36, 2, 2);

  // ==========================================================
  // CAVERNAS
  // ==========================================================

  block(74, 5, 2, 2);
  block(82, 8, 2, 2);

  block(91, 5, 2, 2);

  block(74, 21, 2, 2);
  block(81, 27, 3, 1);
  block(91, 23, 2, 2);

  // ==========================================================
  // REGIÃO FÚNGICA
  // ==========================================================

  block(73, 40, 2, 2);
  block(81, 45, 3, 2);

  block(91, 41, 2, 2);
  block(94, 49, 2, 2);

  // ==========================================================
  // CÂMARA DA CENTELHA
  // ==========================================================

  room(89, 4, 9, 9);

  // Criar um contorno interno para dar sensação de santuário.
  block(91, 5, 1, 1);
  block(95, 5, 1, 1);
  block(91, 10, 1, 1);
  block(95, 10, 1, 1);

  // Garantir que a célula da Centelha esteja livre.
  floor(94, 8);

  return m;
}

// ============================================================
// UTILITÁRIOS
// ============================================================

function isWalkable(map, x, y) {
  return (
    x >= 0 &&
    y >= 0 &&
    x < W &&
    y < H &&
    map[y][x] !== '#' &&
    map[y][x] !== 'X'
  );
}

function posKey(x, y) {
  return `${x},${y}`;
}

function manhattan(a, b) {
  return (
    Math.abs(a.x - b.x) +
    Math.abs(a.y - b.y)
  );
}

function canSee(a, b, maxDist) {
  if (
    manhattan(a, b) > maxDist
  ) {
    return false;
  }

  const dx = b.x - a.x;
  const dy = b.y - a.y;

  const steps = Math.max(
    Math.abs(dx),
    Math.abs(dy)
  );

  for (let i = 1; i < steps; i++) {
    const x = Math.round(
      a.x + (dx * i) / steps
    );

    const y = Math.round(
      a.y + (dy * i) / steps
    );

    if (
      !isWalkable(
        state.map,
        x,
        y
      )
    ) {
      return false;
    }
  }

  return true;
}

// ============================================================
// LOG / TOAST
// ============================================================

function log(message) {
  state.log.push(message);

  if (state.log.length > 28) {
    state.log.shift();
  }

  renderUI();
}

function toast(message) {
  const el =
    document.getElementById('toast');

  if (!el) return;

  el.textContent = message;

  el.classList.add('show');

  clearTimeout(toastTimer);

  toastTimer = setTimeout(
    () => el.classList.remove('show'),
    1700
  );
}

// ============================================================
// RESET
// ============================================================

function resetGame() {
  state = freshState();

  log('Maya entrou na Dungeon.');
  log(
    'Encontre os quatro Micélios aliados e desperte suas Vontades.'
  );
  log(
    'A Centelha dos Titãs está no outro lado da Dungeon.'
  );

  toast('SEU TURNO');

  resize();
}

// ============================================================
// MOVIMENTO DA MAYA
// ============================================================

function moveMaya(dx, dy) {
  if (
    state.over ||
    state.maya.ap <= 0
  ) {
    return;
  }

  const nx =
    state.maya.x + dx;

  const ny =
    state.maya.y + dy;

  if (
    !isWalkable(
      state.map,
      nx,
      ny
    ) ||
    state.temporaryWalls.has(
      posKey(nx, ny)
    )
  ) {
    return failMove();
  }

  const enemy =
    state.ghosts.find(
      g =>
        g.alive &&
        g.x === nx &&
        g.y === ny
    );

  if (enemy) {
    toast(
      'Inimigo no caminho — use ATAQUE (F)'
    );

    return;
  }

  state.maya.x = nx;
  state.maya.y = ny;

  state.maya.ap--;

  state.explored.add(
    posKey(nx, ny)
  );

  checkShrines();
  checkCore();
  checkExit();

  if (
    state.maya.ap <= 0
  ) {
    endTurn();
  } else {
    draw();
  }
}

function failMove() {
  toast('Caminho bloqueado');
}

// ============================================================
// MICÉLIOS / VONTADES
// ============================================================

function checkShrines() {
  for (const s of shrineDefs) {
    if (
      !state.wills[s.id] &&
      state.maya.x === s.x &&
      state.maya.y === s.y
    ) {
      toast(
        `Pressione G para falar com ${s.source}`
      );

      return;
    }
  }
}

function interact() {
  if (state.over) {
    return;
  }

  // ----------------------------------------------------------
  // CENTELHA
  // ----------------------------------------------------------

  if (
    state.maya.x === state.core.x &&
    state.maya.y === state.core.y &&
    !state.maya.gotSpark
  ) {
    const wills =
      Object.values(
        state.wills
      ).filter(Boolean).length;

    if (wills < 4) {
      toast(
        `Centelha bloqueada — faltam ${
          4 - wills
        } Vontade(s).`
      );

      return;
    }

    state.maya.gotSpark = true;

    state.phase = 'escape';

    state.alert = 100;

    log(
      'Maya reivindicou a Centelha dos Titãs.'
    );

    log(
      'A Dungeon entrou em alerta.'
    );

    log(
      'A saída foi liberada.'
    );

    log(
      'Retorne ao ponto de entrada.'
    );

    toast(
      'CENTELHA OBTIDA — FUJA'
    );

    state.ghosts.forEach(g => {
      g.mode = 'hunt';

      g.speed =
        g.id === 'vigia'
          ? 1
          : 2;
    });

    draw();

    return;
  }

  // ----------------------------------------------------------
  // MICÉLIO
  // ----------------------------------------------------------

  const shrine =
    shrineDefs.find(
      s =>
        !state.wills[s.id] &&
        state.maya.x === s.x &&
        state.maya.y === s.y
    );

  if (shrine) {
    state.wills[shrine.id] = true;

    state.willCooldowns[
      shrine.id
    ] = 0;

    log(
      `${shrine.source} compartilhou a Vontade: ${shrine.name}.`
    );

    toast(
      `VONTADE DESPERTADA: ${shrine.name.toUpperCase()}`
    );

    const totalWills =
      Object.values(
        state.wills
      ).filter(Boolean).length;

    if (totalWills === 4) {
      state.coreUnlocked = true;

      log(
        'As quatro Vontades foram despertadas.'
      );

      log(
        'O Núcleo está desbloqueado.'
      );

      toast(
        'NÚCLEO DESBLOQUEADO'
      );
    }

    draw();

    return;
  }

  toast(
    'Não há nada para interagir aqui.'
  );
}

// ============================================================
// NÚCLEO / CENTELHA
// ============================================================

function checkCore() {
  if (
    state.maya.x !== state.core.x ||
    state.maya.y !== state.core.y
  ) {
    return;
  }

  if (state.maya.gotSpark) {
    return;
  }

  const wills =
    Object.values(
      state.wills
    ).filter(Boolean).length;

  if (wills < 4) {
    toast(
      `Núcleo selado — faltam ${
        4 - wills
      } Vontade(s).`
    );

    return;
  }

  toast(
    'Pressione G para reivindicar a Centelha'
  );
}

// ============================================================
// SAÍDA
// ============================================================

function checkExit() {
  if (
    state.maya.x !== state.exit.x ||
    state.maya.y !== state.exit.y
  ) {
    return;
  }

  if (!state.maya.gotSpark) {
    toast(
      'A saída está selada. Encontre a Centelha.'
    );

    return;
  }

  state.win = true;
  state.over = true;

  log(
    'Maya escapou da Dungeon com a Centelha dos Titãs.'
  );

  toast(
    'VITÓRIA — VOCÊ ESCAPOU'
  );

  draw();
}

// ============================================================
// DANO
// ============================================================

function takeDamage(amount, msg) {
  let dmg = amount;

  if (state.maya.shield > 0) {
    const blocked =
      Math.min(
        dmg,
        state.maya.shield
      );

    state.maya.shield -= blocked;

    dmg -= blocked;

    log(
      `Proteção absorveu ${blocked} de dano.`
    );
  }

  if (dmg > 0) {
    state.maya.hp =
      Math.max(
        0,
        state.maya.hp - dmg
      );

    log(
      msg ||
      `Maya sofreu ${dmg} de dano.`
    );
  }

  if (
    state.maya.hp <= 0
  ) {
    state.over = true;
    state.win = false;

    log(
      'Maya caiu na Dungeon.'
    );

    toast('DERROTA');
  }
}

// ============================================================
// TURNO
// ============================================================

function endTurn() {
  if (state.over) {
    return;
  }

  state.maya.ap = 2;

  for (const s of shrineDefs) {
    state.willCooldowns[s.id] =
      Math.max(
        0,
        state.willCooldowns[s.id] - 1
      );
  }

  for (const [k, v] of state.temporaryWalls) {
    if (v <= 1) {
      state.temporaryWalls.delete(k);
    } else {
      state.temporaryWalls.set(
        k,
        v - 1
      );
    }
  }

  state.turn++;

  enemyTurn();

  draw();
}

// ============================================================
// TURNO DOS INIMIGOS
// ============================================================

function enemyTurn() {
  for (const g of state.ghosts) {
    if (
      !g.alive ||
      state.over
    ) {
      continue;
    }

    if (g.stunned > 0) {
      g.stunned--;
      continue;
    }

    // Ataque corpo a corpo.
    if (
      manhattan(
        g,
        state.maya
      ) === 1
    ) {
      attackMaya(g);
      continue;
    }

    // Ataque à distância do Vigia.
    if (
      g.ranged &&
      canSee(
        g,
        state.maya,
        g.vision
      )
    ) {
      attackMaya(
        g,
        true
      );

      continue;
    }

    let target = null;

    if (
      state.phase === 'escape'
    ) {
      target = state.maya;
    }
    else if (
      canSee(
        g,
        state.maya,
        g.vision
      )
    ) {
      target = state.maya;
    }

    const steps = target
      ? g.speed
      : 1;

    for (
      let i = 0;
      i < steps;
      i++
    ) {
      const next =
        chooseEnemyStep(
          g,
          target
        );

      if (!next) {
        break;
      }

      g.lastX = g.x;
      g.lastY = g.y;

      g.x = next.x;
      g.y = next.y;

      if (
        manhattan(
          g,
          state.maya
        ) === 1
      ) {
        attackMaya(g);
        break;
      }
    }

    // Especial do Espinho.
    if (
      g.id === 'espinho' &&
      manhattan(
        g,
        state.maya
      ) <= 3 &&
      !state.over
    ) {
      takeDamage(
        8,
        'Espinho lançou farpas pelo corredor.'
      );
    }
  }
}

// ============================================================
// IA
// ============================================================

function chooseEnemyStep(
  g,
  target
) {
  const candidates =
    Object.values(DIRS)
      .map(d => ({
        x: g.x + d.x,
        y: g.y + d.y,
      }))
      .filter(
        p =>
          isWalkable(
            state.map,
            p.x,
            p.y
          ) &&
          !state.temporaryWalls.has(
            posKey(p.x, p.y)
          ) &&
          !state.ghosts.some(
            other =>
              other !== g &&
              other.alive &&
              other.x === p.x &&
              other.y === p.y
          )
      );

  if (!candidates.length) {
    return null;
  }

  if (target) {
    candidates.sort(
      (a, b) =>
        manhattan(
          a,
          target
        ) -
        manhattan(
          b,
          target
        )
    );

    return candidates[0];
  }

  const center = {
    x: 50,
    y: 30,
  };

  candidates.sort(
    (a, b) =>
      manhattan(
        a,
        center
      ) -
      manhattan(
        b,
        center
      )
  );

  return candidates[
    Math.floor(
      Math.random() *
      Math.min(
        3,
        candidates.length
      )
    )
  ];
}

// ============================================================
// ATAQUES
// ============================================================

function attackMaya(
  g,
  ranged = false
) {
  const label =
    ranged
      ? 'disparou contra'
      : 'atacou';

  takeDamage(
    g.damage,
    `${g.name} ${label} Maya (-${g.damage}).`
  );

  if (
    g.id === 'ruina'
  ) {
    state.alert =
      Math.min(
        100,
        state.alert + 12
      );
  }

  if (
    g.id === 'vigia'
  ) {
    g.mode = 'hunt';
  }
}

function attack() {
  if (
    state.over ||
    state.maya.ap <= 0
  ) {
    return;
  }

  const targets =
    state.ghosts.filter(
      g =>
        g.alive &&
        manhattan(
          g,
          state.maya
        ) === 1
    );

  if (!targets.length) {
    toast(
      'Nenhum Micélio adjacente'
    );

    return;
  }

  const g =
    targets[0];

  g.hp -= 35;

  state.maya.ap--;

  log(
    `Maya atingiu ${g.name} (-35 HP).`
  );

  if (g.hp <= 0) {
    g.alive = false;

    log(
      `${g.name} foi derrotado.`
    );

    toast(
      `${g.name.toUpperCase()} DERROTADO`
    );
  }

  if (
    state.maya.ap <= 0
  ) {
    endTurn();
  } else {
    draw();
  }
}

// ============================================================
// VONTADES EM USO
// ============================================================

function useWill(id) {
  if (
    state.over ||
    !state.wills[id]
  ) {
    toast(
      'Vontade bloqueada'
    );

    return;
  }

  const def =
    shrineDefs.find(
      s => s.id === id
    );

  if (!def) {
    return;
  }

  if (
    state.willCooldowns[id] > 0
  ) {
    toast(
      'Vontade em recarga'
    );

    return;
  }

  if (
    state.maya.ap <= 0
  ) {
    toast(
      'Sem ações'
    );

    return;
  }

  state.maya.ap--;

  state.willCooldowns[id] =
    def.cooldown;

  // ----------------------------------------------------------
  // PUF — PROTEÇÃO
  // ----------------------------------------------------------

  if (id === 'puf') {
    state.maya.shield =
      Math.max(
        state.maya.shield,
        45
      );

    const g =
      state.ghosts.find(
        x =>
          x.alive &&
          manhattan(
            x,
            state.maya
          ) === 1
      );

    if (g) {
      const dx =
        Math.sign(
          state.maya.x - g.x
        );

      const dy =
        Math.sign(
          state.maya.y - g.y
        );

      const nx =
        g.x + dx;

      const ny =
        g.y + dy;

      if (
        isWalkable(
          state.map,
          nx,
          ny
        ) &&
        !state.temporaryWalls.has(
          posKey(nx, ny)
        )
      ) {
        g.x = nx;
        g.y = ny;

        log(
          'Puf empurrou o inimigo para longe.'
        );
      }
    }

    log(
      'Puf: uma barreira de proteção envolve Maya.'
    );
  }

  // ----------------------------------------------------------
  // JUBA — HARMONIA
  // ----------------------------------------------------------

  else if (id === 'juba') {
    state.maya.hp =
      Math.min(
        100,
        state.maya.hp + 24
      );

    state.maya.ap =
      Math.min(
        2,
        state.maya.ap + 1
      );

    for (const g of state.ghosts) {
      if (
        g.alive &&
        manhattan(
          g,
          state.maya
        ) <= 5
      ) {
        g.mode = 'calm';
      }
    }

    state.alert =
      Math.max(
        0,
        state.alert - 25
      );

    log(
      'Juba: Harmonia recuperou Maya e acalmou os Micélios próximos.'
    );
  }

  // ----------------------------------------------------------
  // PARIS — ORDEM
  // ----------------------------------------------------------

  else if (id === 'paris') {
    const visible =
      state.ghosts
        .filter(
          g =>
            g.alive &&
            manhattan(
              g,
              state.maya
            ) <= 9
        )
        .sort(
          (a, b) =>
            manhattan(
              a,
              state.maya
            ) -
            manhattan(
              b,
              state.maya
            )
        );

    if (visible.length) {
      visible[0].stunned = 2;

      log(
        `Paris: Ordem paralisou ${visible[0].name}.`
      );

      toast(
        `${visible[0].name.toUpperCase()} PARALISADO`
      );
    } else {
      toast(
        'Paris: nenhuma ameaça próxima'
      );
    }

    state.alert =
      Math.max(
        0,
        state.alert - 15
      );
  }

  // ----------------------------------------------------------
  // AMANITA — CRIAÇÃO
  // ----------------------------------------------------------

  else if (id === 'amanita') {
    const candidates = [];

    for (
      let r = 4;
      r <= 8;
      r++
    ) {
      for (
        let dx = -r;
        dx <= r;
        dx++
      ) {
        for (
          let dy = -r;
          dy <= r;
          dy++
        ) {
          const nx =
            state.maya.x + dx;

          const ny =
            state.maya.y + dy;

          if (
            Math.abs(dx) +
              Math.abs(dy) >
            r
          ) {
            continue;
          }

          if (
            isWalkable(
              state.map,
              nx,
              ny
            ) &&
            !state.temporaryWalls.has(
              posKey(nx, ny)
            ) &&
            !state.ghosts.some(
              g =>
                g.alive &&
                g.x === nx &&
                g.y === ny
            )
          ) {
            candidates.push({
              x: nx,
              y: ny,
              d: manhattan(
                {
                  x: nx,
                  y: ny,
                },
                state.core
              ),
            });
          }
        }
      }
    }

    if (
      candidates.length
    ) {
      candidates.sort(
        (a, b) =>
          a.d - b.d
      );

      const p =
        candidates[0];

      state.maya.x = p.x;
      state.maya.y = p.y;

      log(
        'Amanita: Criação abriu uma dobra e reposicionou Maya.'
      );

      toast(
        'DOBRA DE CRIAÇÃO'
      );
    }
  }

  if (
    state.maya.ap <= 0
  ) {
    endTurn();
  } else {
    draw();
  }
}

// ============================================================
// INTERFACE
// ============================================================

function renderUI() {
  const hpLabel =
    document.getElementById(
      'hpLabel'
    );

  const apLabel =
    document.getElementById(
      'apLabel'
    );

  const turnLabel =
    document.getElementById(
      'turnLabel'
    );

  const alertLabel =
    document.getElementById(
      'alertLabel'
    );

  if (hpLabel) {
    hpLabel.textContent =
      state.maya.hp;
  }

  if (apLabel) {
    apLabel.textContent =
      state.maya.ap;
  }

  if (turnLabel) {
    turnLabel.textContent =
      state.turn;
  }

  if (alertLabel) {
    alertLabel.textContent =
      `${state.alert}%`;
  }

  // ==========================================================
  // OBJETIVO
  // ==========================================================

  const title =
    document.getElementById(
      'objectiveTitle'
    );

  const text =
    document.getElementById(
      'objectiveText'
    );

  if (
    title &&
    text
  ) {
    if (state.win) {
      title.textContent =
        'Missão concluída';

      text.textContent =
        'Maya escapou com a Centelha dos Titãs.';
    }

    else if (
      state.phase === 'escape'
    ) {
      title.textContent =
        'FUGA';

      text.textContent =
        'A Centelha está com Maya. Retorne à entrada.';
    }

    else if (
      state.coreUnlocked
    ) {
      title.textContent =
        'Núcleo desbloqueado';

      text.textContent =
        'As 4 Vontades foram despertadas. Alcance a Centelha.';
    }

    else {
      const totalWills =
        Object.values(
          state.wills
        ).filter(Boolean).length;

      title.textContent =
        'Explore a Dungeon';

      text.textContent =
        `Encontre os 4 Micélios aliados. Vontades: ${totalWills}/4.`;
    }
  }

  // ==========================================================
  // VONTADES
  // ==========================================================

  const list =
    document.getElementById(
      'willsList'
    );

  if (list) {
    list.innerHTML = '';

    for (const s of shrineDefs) {
      const row =
        document.createElement(
          'div'
        );

      row.className =
        `will-row ${
          state.wills[s.id]
            ? ''
            : 'locked'
        }`;

      const imagePath =
        `${CHARACTER_PATH}${s.id}.png`;

      row.innerHTML = `
        <img
          class="will-icon-img"
          src="${imagePath}"
          alt="${s.source}"
        >

        <div class="will-text">
          <strong>${s.name}</strong>
          <span>${s.source} • [${s.key}]</span>
        </div>

        <button
          class="will-use"
          data-will="${s.id}"
          ${
            !state.wills[s.id] ||
            state.willCooldowns[s.id] > 0
              ? 'disabled'
              : ''
          }
        >
          ${
            !state.wills[s.id]
              ? 'LOCK'
              : state.willCooldowns[s.id] > 0
                ? `CD ${state.willCooldowns[s.id]}`
                : 'USAR'
          }
        </button>
      `;

      list.appendChild(row);
    }

    document
      .querySelectorAll(
        '[data-will]'
      )
      .forEach(button => {
        button.addEventListener(
          'click',
          () =>
            useWill(
              button.dataset.will
            )
        );
      });
  }

  // ==========================================================
  // REGISTRO
  // ==========================================================

  const logEl =
    document.getElementById(
      'log'
    );

  if (logEl) {
    logEl.innerHTML =
      state.log
        .slice(-16)
        .reverse()
        .map(
          message =>
            `<div class="log-line">${escapeHtml(
              message
            )}</div>`
        )
        .join('');
  }

  // ==========================================================
  // BANNER
  // ==========================================================

  const turnBanner =
    document.getElementById(
      'turnBanner'
    );

  if (turnBanner) {
    turnBanner.textContent =
      state.over
        ? state.win
          ? 'VITÓRIA'
          : 'DERROTA'
        : state.phase === 'escape'
          ? 'CAÇA ATIVA'
          : 'SEU TURNO';
  }
}

function escapeHtml(s) {
  return s.replace(
    /[&<>"']/g,
    c =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c]
  );
}

// ============================================================
// RENDER / CÂMERA
// ============================================================

function draw() {
  renderUI();

  const wrap =
    document.getElementById(
      'canvasWrap'
    );

  if (!wrap) {
    return;
  }

  const rect =
    wrap.getBoundingClientRect();

  const dpr =
    Math.min(
      window.devicePixelRatio || 1,
      2
    );

  canvas.width =
    Math.floor(
      rect.width * dpr
    );

  canvas.height =
    Math.floor(
      rect.height * dpr
    );

  canvas.style.width =
    `${rect.width}px`;

  canvas.style.height =
    `${rect.height}px`;

  ctx.setTransform(
    dpr,
    0,
    0,
    dpr,
    0,
    0
  );

  const cw = rect.width;
  const ch = rect.height;

  ctx.clearRect(
    0,
    0,
    cw,
    ch
  );

  // Zoom definido em 2.0.
  const zoom = 2.0;

  tileSize =
    TILE * zoom;

  const mapW =
    W * tileSize;

  const mapH =
    H * tileSize;

  // Centro visual da Maya.
  const mayaCenterX =
    state.maya.x * tileSize +
    tileSize / 2;

  const mayaCenterY =
    state.maya.y * tileSize +
    tileSize / 2;

  // Câmera acompanha Maya.
  let cameraX =
    cw / 2 -
    mayaCenterX;

  let cameraY =
    ch / 2 -
    mayaCenterY;

  // Mantém o mapa dentro da viewport.
  const minCameraX =
    cw - mapW;

  const minCameraY =
    ch - mapH;

  cameraX =
    Math.min(
      0,
      Math.max(
        minCameraX,
        cameraX
      )
    );

  cameraY =
    Math.min(
      0,
      Math.max(
        minCameraY,
        cameraY
      )
    );

  view.scale = zoom;
  view.ox = cameraX;
  view.oy = cameraY;

  ctx.save();

  ctx.translate(
    cameraX,
    cameraY
  );

  drawMap();

  ctx.restore();

  // ==========================================================
  // OVERLAY DA TELA
  // IMPORTANTE: fica FORA do sistema de coordenadas do mapa.
  // ==========================================================

  if (state.over) {
    ctx.save();

    ctx.fillStyle =
      'rgba(4,7,7,.68)';

    ctx.fillRect(
      0,
      0,
      cw,
      ch
    );

    ctx.fillStyle =
      '#f1f4ed';

    ctx.textAlign =
      'center';

    ctx.textBaseline =
      'middle';

    ctx.font =
      `900 ${
        Math.max(
          32,
          Math.min(
            cw,
            ch
          ) * 0.09
        )
      }px system-ui`;

    ctx.fillText(
      state.win
        ? 'VITÓRIA'
        : 'DERROTA',
      cw / 2,
      ch / 2
    );

    ctx.restore();
  }
}

// ============================================================
// DESENHO DO MAPA
// ============================================================

function drawMap() {
  const ts = tileSize;

  for (
    let y = 0;
    y < H;
    y++
  ) {
    for (
      let x = 0;
      x < W;
      x++
    ) {
      const v =
        state.map[y][x];

      const px =
        x * ts;

      const py =
        y * ts;

      // ------------------------------------------------------
      // PAREDE
      // ------------------------------------------------------

      if (v === '#') {
        if (
          assets.wall.complete &&
          assets.wall.naturalWidth > 0
        ) {
          ctx.drawImage(
            assets.wall,
            px,
            py,
            ts,
            ts
          );
        } else {
          ctx.fillStyle =
            COLORS.wall;

          ctx.fillRect(
            px,
            py,
            ts,
            ts
          );
        }
      }

      // ------------------------------------------------------
      // CHÃO
      // ------------------------------------------------------

      else {
        if (
          assets.floor.complete &&
          assets.floor.naturalWidth > 0
        ) {
          ctx.drawImage(
            assets.floor,
            px,
            py,
            ts,
            ts
          );
        } else {
          ctx.fillStyle =
            COLORS.floor;

          ctx.fillRect(
            px,
            py,
            ts,
            ts
          );
        }

        ctx.strokeStyle =
          COLORS.grid;

        ctx.lineWidth =
          0.4;

        ctx.strokeRect(
          px + 0.2,
          py + 0.2,
          ts - 0.4,
          ts - 0.4
        );
      }

      // ------------------------------------------------------
      // OBSTÁCULO
      // ------------------------------------------------------

      if (v === 'X') {
        ctx.fillStyle =
          'rgba(24,27,25,.92)';

        ctx.fillRect(
          px + ts * 0.12,
          py + ts * 0.12,
          ts * 0.76,
          ts * 0.76
        );

        ctx.strokeStyle =
          'rgba(191,167,112,.4)';

        ctx.strokeRect(
          px + ts * 0.15,
          py + ts * 0.15,
          ts * 0.7,
          ts * 0.7
        );
      }

      // ------------------------------------------------------
      // PAREDES TEMPORÁRIAS
      // ------------------------------------------------------

      if (
        state.temporaryWalls.has(
          posKey(x, y)
        )
      ) {
        ctx.fillStyle =
          'rgba(84,122,92,.85)';

        ctx.fillRect(
          px + 2,
          py + 2,
          ts - 4,
          ts - 4
        );
      }
    }
  }

  // ----------------------------------------------------------
  // SAÍDA
  // ----------------------------------------------------------

  const exitColor =
    state.maya.gotSpark
      ? COLORS.exit
      : COLORS.exitLocked;

  drawExit(
    state.exit.x,
    state.exit.y,
    exitColor
  );

  // ----------------------------------------------------------
  // VONTADES
  // ----------------------------------------------------------

  for (const s of shrineDefs) {
    drawShrine(
      s.x,
      s.y,
      s.color,
      s.id
    );
  }

  // ----------------------------------------------------------
  // NÚCLEO
  // ----------------------------------------------------------

  drawCore();

  // ----------------------------------------------------------
  // INIMIGOS
  // ----------------------------------------------------------

  for (const g of state.ghosts) {
    if (g.alive) {
      drawSprite(
        g.sprite,
        g.x,
        g.y,
        1.55
      );
    }
  }

  // ----------------------------------------------------------
  // MAYA
  // ----------------------------------------------------------

  drawSprite(
    'maya',
    state.maya.x,
    state.maya.y,
    1.65
  );

  // ----------------------------------------------------------
  // ESCUDO
  // ----------------------------------------------------------

  if (
    state.maya.shield > 0
  ) {
    const px =
      state.maya.x * ts +
      ts / 2;

    const py =
      state.maya.y * ts +
      ts / 2;

    ctx.strokeStyle =
      'rgba(176,238,214,.9)';

    ctx.lineWidth =
      2.5;

    ctx.beginPath();

    ctx.arc(
      px,
      py,
      ts * 0.62,
      0,
      Math.PI * 2
    );

    ctx.stroke();
  }

  // ----------------------------------------------------------
  // INDICADOR DE PERIGO
  // ----------------------------------------------------------

  const danger =
    state.ghosts.filter(
      g =>
        g.alive &&
        manhattan(
          g,
          state.maya
        ) <= 4
    ).length;

  if (danger) {
    const px =
      state.maya.x * ts +
      ts / 2;

    const py =
      state.maya.y * ts +
      ts / 2;

    ctx.fillStyle =
      `rgba(235,80,70,${
        0.10 +
        0.04 *
          Math.sin(
            performance.now() /
              180
          )
      })`;

    ctx.beginPath();

    ctx.arc(
      px,
      py,
      ts *
        (1 +
          danger * 0.08),
      0,
      Math.PI * 2
    );

    ctx.fill();
  }
}

// ============================================================
// SPRITES
// ============================================================

function drawSprite(
  name,
  x,
  y,
  scale = 1
) {
  const img =
    assets[name];

  if (
    !img ||
    !img.complete ||
    img.naturalWidth <= 0
  ) {
    return;
  }

  const ts =
    tileSize;

  const centerX =
    x * ts +
    ts / 2;

  const centerY =
    y * ts +
    ts / 2;

  const maxSize =
    ts * scale;

  const ratio =
    img.naturalWidth /
    img.naturalHeight;

  let width =
    maxSize;

  let height =
    maxSize;

  if (ratio >= 1) {
    height =
      maxSize / ratio;
  } else {
    width =
      maxSize * ratio;
  }

  ctx.drawImage(
    img,
    centerX -
      width / 2,
    centerY -
      height / 2,
    width,
    height
  );
}

// ============================================================
// SAÍDA
// ============================================================

function drawExit(
  x,
  y,
  color
) {
  const ts =
    tileSize;

  const px =
    x * ts +
    ts / 2;

  const py =
    y * ts +
    ts / 2;

  ctx.strokeStyle =
    color;

  ctx.lineWidth =
    2.5;

  ctx.beginPath();

  ctx.arc(
    px,
    py,
    ts * 0.50,
    0,
    Math.PI * 2
  );

  ctx.stroke();

  ctx.fillStyle =
    color;

  ctx.globalAlpha =
    0.22;

  ctx.beginPath();

  ctx.arc(
    px,
    py,
    ts * 0.35,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.globalAlpha =
    1;
}

// ============================================================
// VONTADES VISUAIS
// ============================================================

function drawShrine(
  x,
  y,
  color,
  id
) {
  const ts =
    tileSize;

  const px =
    x * ts +
    ts / 2;

  const py =
    y * ts +
    ts / 2;

  const img =
    assets[`will_${id}`];

  if (
    img &&
    img.complete &&
    img.naturalWidth > 0
  ) {
    ctx.globalAlpha =
      0.95;

    drawSprite(
      `will_${id}`,
      x,
      y,
      1.25
    );

    ctx.globalAlpha =
      1;
  }

  ctx.strokeStyle =
    color;

  ctx.lineWidth =
    1.5;

  ctx.beginPath();

  ctx.arc(
    px,
    py,
    ts * 0.54,
    0,
    Math.PI * 2
  );

  ctx.stroke();
}

// ============================================================
// NÚCLEO
// ============================================================

function drawCore() {
  const ts =
    tileSize;

  const px =
    state.core.x *
      ts +
    ts / 2;

  const py =
    state.core.y *
      ts +
    ts / 2;

  const r =
    ts * 3.8;

  ctx.strokeStyle =
    state.maya.gotSpark
      ? '#f06d59'
      : state.coreUnlocked
        ? '#d9bd65'
        : '#6d5d45';

  ctx.lineWidth =
    3;

  ctx.beginPath();

  ctx.arc(
    px,
    py,
    r,
    0,
    Math.PI * 2
  );

  ctx.stroke();

  ctx.strokeStyle =
    'rgba(234,211,150,.45)';

  ctx.lineWidth =
    1;

  ctx.beginPath();

  ctx.arc(
    px,
    py,
    r * 0.63,
    0,
    Math.PI * 2
  );

  ctx.stroke();

  ctx.fillStyle =
    state.maya.gotSpark
      ? '#ff7459'
      : state.coreUnlocked
        ? '#f5d980'
        : '#6f6048';

  ctx.shadowColor =
    ctx.fillStyle;

  ctx.shadowBlur =
    ts * 0.8;

  ctx.beginPath();

  ctx.arc(
    px,
    py,
    ts * 0.34 +
      Math.sin(
        performance.now() /
          220
      ) *
        ts *
        0.04,
    0,
    Math.PI * 2
  );

  ctx.fill();

  ctx.shadowBlur =
    0;
}

// ============================================================
// RESIZE
// ============================================================

function resize() {
  draw();
}

window.addEventListener(
  'resize',
  resize
);

// ============================================================
// TECLADO
// ============================================================

window.addEventListener(
  'keydown',
  e => {
    if (
      e.key === 'ArrowUp' ||
      e.key === 'w' ||
      e.key === 'W'
    ) {
      e.preventDefault();
      moveMaya(0, -1);
    }

    else if (
      e.key === 'ArrowDown' ||
      e.key === 's' ||
      e.key === 'S'
    ) {
      e.preventDefault();
      moveMaya(0, 1);
    }

    else if (
      e.key === 'ArrowLeft' ||
      e.key === 'a' ||
      e.key === 'A'
    ) {
      e.preventDefault();
      moveMaya(-1, 0);
    }

    else if (
      e.key === 'ArrowRight' ||
      e.key === 'd' ||
      e.key === 'D'
    ) {
      e.preventDefault();
      moveMaya(1, 0);
    }

    else if (
      e.code === 'Space'
    ) {
      e.preventDefault();
      endTurn();
    }

    else if (
      e.key === 'f' ||
      e.key === 'F'
    ) {
      e.preventDefault();
      attack();
    }

    else if (
      e.key === 'g' ||
      e.key === 'G'
    ) {
      e.preventDefault();
      interact();
    }

    else if (
      e.key === 'q' ||
      e.key === 'Q'
    ) {
      useWill('puf');
    }

    else if (
      e.key === 'e' ||
      e.key === 'E'
    ) {
      useWill('juba');
    }

    else if (
      e.key === 'r' ||
      e.key === 'R'
    ) {
      useWill('paris');
    }

    else if (
      e.key === 't' ||
      e.key === 'T'
    ) {
      useWill('amanita');
    }
  }
);

// ============================================================
// BOTÕES
// ============================================================

const endTurnBtn =
  document.getElementById(
    'endTurnBtn'
  );

if (endTurnBtn) {
  endTurnBtn.addEventListener(
    'click',
    endTurn
  );
}

const attackBtn =
  document.getElementById(
    'attackBtn'
  );

if (attackBtn) {
  attackBtn.addEventListener(
    'click',
    attack
  );
}

const newGameBtn =
  document.getElementById(
    'newGameBtn'
  );

if (newGameBtn) {
  newGameBtn.addEventListener(
    'click',
    resetGame
  );
}

const helpBtn =
  document.getElementById(
    'helpBtn'
  );

if (helpBtn) {
  helpBtn.addEventListener(
    'click',
    () =>
      document
        .getElementById(
          'modal'
        )
        ?.classList.remove(
          'hidden'
        )
  );
}

const closeModalBtn =
  document.getElementById(
    'closeModalBtn'
  );

if (closeModalBtn) {
  closeModalBtn.addEventListener(
    'click',
    () =>
      document
        .getElementById(
          'modal'
        )
        ?.classList.add(
          'hidden'
        )
  );
}

// ============================================================
// CONTROLES MOBILE
// ============================================================

document
  .querySelectorAll(
    '#mobileControls button'
  )
  .forEach(btn => {
    btn.addEventListener(
      'click',
      () => {
        const dir =
          btn.dataset.dir;

        if (dir === 'up') {
          moveMaya(0, -1);
        }

        if (dir === 'down') {
          moveMaya(0, 1);
        }

        if (dir === 'left') {
          moveMaya(-1, 0);
        }

        if (dir === 'right') {
          moveMaya(1, 0);
        }

        if (dir === 'wait') {
          endTurn();
        }

        if (dir === 'attack') {
          attack();
        }

        if (dir === 'interact') {
          interact();
        }
      }
    );
  });

// ============================================================
// INÍCIO
// ============================================================

resetGame();
