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
const rounds = [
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
const hitPoints = [120, 199, 254, 322, 350, 460, 542, 666, 751, 800, 1020, 1160, 1330, 1490, 1520];
export const WAVES = rounds.length;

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
const codes = { p: 'pawn', r: 'rider', s: 'shade', w: 'wall', k: 'king' };
const troopOrder = ['pawn', 'rider', 'shade', 'wall', 'king'];
const cycle = [0, 1, 2, 3, 5, 7, 4, 3, 6, 5, 2, 0, 6, 1, 5];
function formation(n, map) {
  const offset = n - WAVES - 1;
  return corps[cycle[(offset + map * 5) % cycle.length]];
}
function permutation(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export function wave(n, map = 0) {
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError('Oleada inválida');
  if (n <= WAVES) return Array.from(rounds[n - 1], (s) => codes[s]);
  const { counts } = formation(n, map);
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
  return roster;
}
export function vitality(n) {
  if (n <= WAVES) return hitPoints[n - 1];
  const k = n - WAVES;
  // A polynomial grows without a round cap and stays finite even for very
  // distant wave numbers. A particular castle has only 64 possible tiles.
  return Math.round(
    hitPoints[WAVES - 1] * (1 + 0.052 * k + 0.0024 * k ** 2 + 0.00026 * k ** 3 + 0.000009 * k ** 4),
  );
}
export function assault(n, map = 0) {
  const k = Math.max(0, n - WAVES);
  const extra = k > 0 ? formation(n, map) : null;
  const hp = vitality(n),
    march = 1 + Math.min(n, WAVES) * 0.009 + 0.41 * (1 - Math.exp(-k / 38));
  const size = extra ? extra.counts.reduce((a, b) => a + b, 0) : rounds[n - 1].length;
  return {
    hp,
    march,
    size,
    title: extra?.title ?? '',
    tip: extra?.tip ?? '',
    hpFactor: hp / hitPoints.at(-1),
    growth: n > 1 ? hp / vitality(n - 1) - 1 : 0,
    gap: k ? (15.2 - extra.counts[4] * 1.3) / (size - extra.counts[4]) : Math.max(0.63, 1.13 - 0.033 * n),
    royalGap: k ? 1.3 : 1.9,
  };
}
