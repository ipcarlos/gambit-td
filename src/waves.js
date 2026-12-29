export const FOES = {
  pawn: { name: 'Peón', desc: 'Avanza en grupos.', speed: 1.04, hp: 1, loss: 1, gold: 4 },
  rider: {
    name: 'Jinete',
    desc: 'Cruza el tablero a gran velocidad.',
    speed: 1.82,
    hp: 0.73,
    loss: 1,
    gold: 5,
  },
  wall: {
    name: 'Bastión',
    desc: 'Su armadura absorbe el 32 % del daño.',
    speed: 0.78,
    hp: 1.62,
    loss: 2,
    gold: 8,
    armor: 0.32,
  },
  shade: {
    name: 'Espectro',
    desc: 'Inmune al aturdimiento y a la ralentización de las piezas.',
    speed: 1.32,
    hp: 1.24,
    loss: 2,
    gold: 6,
  },
  herald: {
    name: 'Alfil guardián',
    desc: 'Protege a los aliados cercanos. Elimina al alfil para romper sus escudos.',
    speed: 0.96,
    hp: 1.31,
    loss: 2,
    gold: 9,
    support: true,
  },
  empress: {
    name: 'Dama carmesí',
    desc: 'Da dos acelerones al perder vida. Congela su carrera cuando destelle.',
    speed: 0.72,
    hp: 6.25,
    loss: 7,
    gold: 60,
    armor: 0.12,
    boss: true,
  },
  king: {
    name: 'Rey oscuro',
    desc: 'Resiste el control de las piezas y tiene un 18 % de armadura.',
    speed: 0.63,
    hp: 7.2,
    loss: 6,
    gold: 55,
    armor: 0.18,
    boss: true,
  },
};
const classic = [
  'pppppppp',
  'pprppprppr',
  'pwpprppwpp',
  'rrprrsprrrps',
  'ppwrppwrrpk',
  'rprpssrppwprwr',
  'wppwrwwpprpwps',
  'rrsrrsprrrssrrrr',
  'wspwsrwpwsrrwws',
  'rwspwrskwrprwss',
  'swrwspwrswrrswssw',
  'rrrprrswrrrprrswrrrr',
  'wswswpswprwswsswww',
  'rwrssrwwrswrwrswsrwwr',
  'wwrrwsswrkrwrsswwwrsk',
];
const classicHealth = [120, 199, 254, 322, 350, 460, 542, 666, 751, 800, 1020, 1160, 1330, 1490, 1520];
// A regular campaign is played on an empty board. The 15-wave book remains
// available to restore a campaign or victory saved with versions 1 and 2.0.
const rounds = [
  'pppprppppr',
  'rpppwrppwpr',
  'pwrpwrppwrrp',
  'rrprwsprrrps',
  'pwrppwrrpk',
  'pwphwprprwpwr',
  'wprwhrwsrppwrs',
  'rsrsrprrsprrssr',
  'wppwhwrwphwspwr',
  'wrhswrrqrwpspr',
  'rhspwwprrswhrspr',
  'rprrrwsrprrhprrrsw',
  'wwshprwwsrhwwprr',
  'shrrwsrhrrsswrpssr',
  'wphrrswkrprhswwsrrk',
  'wrpshrrwhwrssrwrsp',
  'rrrrshrpsrwrrhsprrwr',
  'wsprwhswprswrhsrsww',
  'whrswshrswrhwswwrsr',
  'rwhsrrqswrprhwwsrrq',
  'swrrswhswpsrhrrpsrwww',
  'rrrwshprrswhrsrwrrrsw',
  'wrhwrwssrhwwsswhssrw',
  'whssrwshwpwrhsswrrhws',
  'wrrhpswqrrswhrwwrsrk',
  'hsprrrhrprrsswrrssrrhssr',
  'wwhwprwwrhssrwwrhwsw',
  'rrrpppshrhwsrrrpshhssrww',
  'wshrrwsrwhwssrhsrwwshr',
  'rwhsswrkpwwhrwssqwwrrh',
];
const hitPoints = [
  116, 142, 180, 216, 248, 316, 370, 445, 518, 584, 700, 835, 937, 1020, 1110, 1340, 1490, 1620, 1740, 1860,
  2090, 2290, 2470, 2600, 2770, 3010, 3225, 3450, 3660, 3780,
];
export const WAVES = rounds.length;
export const CLASSIC = classic.length;
export const rewardAt = (n, goal = WAVES) => n < goal && (goal === CLASSIC ? n % 3 === 0 : n % 4 === 3);

// Formations all cost 37.76–38.07 pawn-equivalents before scaling (wave 15 costs
// 37.94). This keeps total HP increasing even when a cavalry column takes the
// place of a royal escort. Composition changes the tactical challenge.
const corps = [
  {
    title: 'Vanguardia',
    counts: [4, 7, 7, 8, 1],
    tip: 'La formación es mixta. Busca casillas que cubran varios tramos.',
  },
  {
    title: 'Carga de caballería',
    counts: [4, 13, 6, 6, 1],
    tip: 'Concentra el fuego al principio del camino y prioriza a los más rápidos.',
  },
  {
    title: 'Muralla de hierro',
    counts: [2, 4, 5, 12, 1],
    tip: 'Une torre y caballo para perforar la armadura de los bastiones.',
  },
  {
    title: 'Marcha espectral',
    counts: [3, 3, 14, 5, 1],
    tip: 'La magia de las piezas no los frena. Reserva Congelar para el grupo más denso.',
  },
  {
    title: 'Los dos tronos',
    counts: [2, 5, 4, 8, 2],
    tip: 'Fija la prioridad en Más vida para cazar a los dos reyes.',
  },
  {
    title: 'Consejo de reyes',
    counts: [1, 5, 3, 5, 3],
    tip: 'Llegan tres reyes. Combina alfil y dama para marcar a los reyes y aumentar el daño de toda la defensa.',
  },
  {
    title: 'Escolta nocturna',
    counts: [5, 8, 5, 4, 2],
    tip: 'Apoya a la dama con un caballo. El golpe doble alcanza a varias columnas.',
  },
  {
    title: 'Rebelión de peones',
    counts: [12, 5, 3, 7, 1],
    tip: 'Alinea torres con tramos largos para atravesar las filas de peones.',
  },
];
const codes = { p: 'pawn', r: 'rider', s: 'shade', w: 'wall', k: 'king', h: 'herald', q: 'empress' };
const troopOrder = ['pawn', 'rider', 'shade', 'wall', 'king'];
const cycle = [0, 1, 2, 3, 5, 7, 4, 3, 6, 5, 2, 0, 6, 1, 5];
function formation(n, map, goal) {
  const offset = n - goal - 1;
  return corps[cycle[(offset + map * 5) % cycle.length]];
}
function permutation(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export function wave(n, map = 0, goal = WAVES) {
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError('Oleada inválida');
  if (n <= goal) return Array.from((goal === CLASSIC ? classic : rounds)[n - 1], (s) => codes[s]);
  const { counts } = formation(n, map, goal);
  const random = permutation(Math.imul(n, 8293) + map * 101);
  const roster = [];
  for (let i = 0; i < 4; i++) roster.push(...Array(counts[i]).fill(troopOrder[i]));
  for (let i = roster.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [roster[i], roster[j]] = [roster[j], roster[i]];
  }
  // Space the kings apart so that every assault has several pressure peaks.
  const length = roster.length;
  for (let j = 0; j < counts[4]; j++) {
    const slot = (j + 0.54 + random() * 0.29) / counts[4];
    roster.splice(Math.floor(length * slot) + j, 0, 'king');
  }
  if (goal !== CLASSIC) {
    // Match the weight of the old royal escort while mixing in specialists.
    for (let i = 0; i < 2; i++) roster[roster.indexOf('shade')] = 'herald';
    if ((n + map) % 3 === 0 && (n - goal) % 5 !== 0) {
      roster[roster.indexOf('king')] = 'empress';
      roster.unshift('pawn');
    }
  }
  return roster;
}
export function vitality(n, goal = WAVES) {
  const values = goal === CLASSIC ? classicHealth : hitPoints;
  if (n <= goal) return values[n - 1];
  const k = n - goal;
  // A polynomial grows without a round cap and stays finite even for very
  // distant wave numbers. A particular castle has only 64 possible tiles.
  return Math.round(values.at(-1) * (1 + 0.052 * k + 0.0024 * k ** 2 + 0.00026 * k ** 3 + 0.000009 * k ** 4));
}
export function assault(n, map = 0, goal = WAVES) {
  const k = Math.max(0, n - goal),
    old = goal === CLASSIC;
  const extra = k > 0 ? formation(n, map, goal) : null;
  const hp = Math.round(vitality(n, goal) * (old ? 1 : ([1, 1.08, 1.06][map] ?? 1))),
    march = 1 + Math.min(n, goal) * (old ? 0.009 : 0.006) + 0.41 * (1 - Math.exp(-k / 38));
  const size = wave(n, map, goal).length;
  return {
    hp,
    bossFactor:
      old || k > 0
        ? 1
        : n === 5
          ? 0.78
          : n === 10
            ? 0.82
            : n === 15
              ? 0.78
              : n === 20
                ? 0.83
                : n === 25
                  ? 0.91
                  : 1,
    march,
    size,
    title: extra?.title ?? '',
    tip: extra?.tip ?? '',
    hpFactor: vitality(n, goal) / vitality(goal, goal),
    growth: n > 1 ? vitality(n, goal) / vitality(n - 1, goal) - 1 : 0,
    gap: k
      ? (15.2 - extra.counts[4] * 1.3) / (size - extra.counts[4])
      : old
        ? Math.max(0.63, 1.13 - 0.033 * n)
        : Math.max(0.54, 1.02 - 0.016 * n),
    royalGap: k ? 1.3 : 1.9,
  };
}
