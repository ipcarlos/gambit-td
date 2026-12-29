// Automated balance checks. No browser shortcuts or changes to the game clock.
// Each seed drives independent draft and placement streams for reproducible comparisons.
import { Game, MAPS, KEYS, TYPES, WAVES, sees, links } from '../src/game.js';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { writeFile } from 'node:fs/promises';

export function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const value = { knight: 1.55, rook: 1.09, bishop: 1.03, queen: 1 };
const priority = [
  'bond',
  'wind',
  'steel',
  'forge',
  'aim',
  'tax',
  'frost',
  'flame',
  'spear',
  'guard',
  'vigor',
  'coin',
];
const cache = new Map();
function boardWeights(g) {
  if (cache.has(g.map)) return cache.get(g.map);
  const spots = [];
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++)
      for (const type of KEYS) {
        const t = { x, y, type };
        const coverage = g.path.filter((p) => sees(t, p.x, p.y)).length;
        if (coverage) spots.push({ t, coverage });
      }
  cache.set(g.map, spots);
  return spots;
}

export function invest(g, profile, rand) {
  if ((profile === 'passive' && g.towers.length > 0) || (profile === 'hold' && g.endless)) return;
  const pure = KEYS.includes(profile);
  const planner = profile === 'planner';
  const easy = profile === 'casual';
  const random = profile === 'random';
  const moves = [];
  for (let i = 0; i < 32 && g.gold >= 45; i++) {
    let top = 0,
      choice = null;
    for (const { t, coverage } of boardWeights(g)) {
      if (pure && profile !== t.type) continue;
      const existing = g.at(t.x, t.y);
      if (existing ? existing.type !== t.type || existing.level >= 3 : !g.free(t.x, t.y)) continue;
      const buffs = existing ? existing.links.size : new Set(links(g.towers, t).map((l) => l.k)).size;
      const price = existing ? g.cost(existing) : TYPES[t.type].cost;
      const v = coverage * value[t.type] + buffs * (easy ? 1 : 1.65) + (existing?.level || 0) * 0.33;
      const planned =
        (coverage * value[t.type] + buffs * 2 + (existing?.level || 0) * 0.64) *
        (t.type === 'queen' ? 0.77 : t.type === 'knight' ? 1.18 : t.type === 'bishop' ? 1.18 : 1.14) *
        (0.9 + rand() * 0.21);
      const merit = planner
        ? planned
        : random
          ? rand()
          : v * (easy ? 0.54 + 0.91 * rand() : 0.94 + 0.14 * rand());
      top = Math.max(merit, top);
      if (g.gold >= price && (!choice || merit > choice.merit)) choice = { t, existing, merit };
    }
    if (
      !choice ||
      (g.towers.length > 0 && choice.merit < top * (random ? 0.01 : planner ? 0.46 : easy ? 0.6 : 0.64))
    )
      break;
    const { t, existing } = choice;
    if (existing) {
      if (!g.upgrade(existing)) throw Error('Upgrade rejected');
      moves.push([t.x, t.y]);
    } else {
      if (!g.place(t.type, t.x, t.y)) throw Error('Placement rejected');
      moves.push([t.type, t.x, t.y]);
    }
  }
  return moves;
}
export function fight(g, profile = 'expert', rand = () => 0.5) {
  if (!g.start()) throw Error('Could not start wave');
  const hp = g.hp,
    initial = g.kills,
    miss = g.escaped;
  let max = 0,
    dist = 0;
  const threshold = profile === 'casual' ? g.path.length * (0.5 + 0.35 * rand()) : g.path.length * 0.79;
  for (let tick = 0; g.phase === 'fight' && tick < 60 * 160; tick++) {
    g.tick(1 / 60);
    if (g.spell && profile !== 'random' && profile !== 'passive' && g.units.some((e) => e.d > threshold))
      g.freeze();
    for (const e of g.units) dist = Math.max(dist, e.d);
    max = Math.max(max, g.units.length);
    g.events.length = 0;
  }
  if (g.phase === 'fight') throw Error('Simulation did not terminate at wave ' + g.n);
  return {
    hp: g.hp,
    loss: hp - g.hp,
    escaped: g.escaped - miss,
    kills: g.kills - initial,
    max,
    far: +(dist / g.path.length).toFixed(2),
    sec: +g.elapsed.toFixed(2),
  };
}
export function play(map, profile, seed, until = 85) {
  const roll = seeded(Math.imul(4787, seed) + 319),
    rand = seeded(717 * jitter(seed));
  const g = new Game(map, null, roll);
  const history = [];
  let victory = null;
  while (g.n <= until) {
    const n = g.n;
    const moves = invest(g, profile, rand);
    const p = {
      n,
      moves,
      left: g.gold,
      count: g.towers.length,
      pairs: g.active.size,
      ...fight(g, profile, rand),
    };
    history.push(p);
    if (g.phase === 'lost') break;
    if (g.phase === 'won') {
      victory = g.save();
      if (!g.enterEndless()) throw Error('Unreachable survival');
    } else if (g.phase === 'gift') {
      p.gift =
        profile === 'random' || (profile === 'casual' && rand() < 0.52)
          ? g.choices[0]
          : priority.find((k) => g.choices.includes(k));
      if (!g.choose(p.gift)) throw Error('Gift rejected');
    }
  }
  return { seed, map, profile, cleared: g.cleared, victory, history };
}
function jitter(x) {
  return Math.imul(0x9e3779b1, x) >>> 0 || 1;
}
export function report(runs) {
  const won = runs.filter((t) => t.victory);
  const numbers = won.map((r) => r.cleared).sort((a, b) => a - b);
  const mean = (a) => (a.length ? +(a.reduce((s, n) => s + n, 0) / a.length).toFixed(1) : null);
  return {
    profile: runs[0].profile,
    map: runs[0].map,
    games: runs.length,
    wins: won.length,
    winRate: Math.round((won.length / runs.length) * 100),
    hp: mean(won.map((s) => s.victory.hp)),
    survival: numbers.length ? [numbers[0], numbers[numbers.length >> 1], numbers.at(-1)] : [],
    meanClear: mean(runs.map((r) => r.cleared)),
    perfect: won.filter((s) => s.victory.escaped === 0).length,
    lostOn: Object.fromEntries(
      [...new Set(runs.map((r) => r.cleared + 1))]
        .sort((a, b) => a - b)
        .map((n) => [n, runs.filter((r) => r.cleared + 1 === n).length]),
    ),
  };
}
if (fileURLToPath(import.meta.url) === resolve(process.argv[1] || '')) {
  const iterations = Number(process.env.RUNS || 10);
  const roles = (process.env.PROFILES || 'passive,random,casual,hold,expert,rook,queen').split(',');
  const maps = process.env.MAPS ? process.env.MAPS.split(',').map(Number) : MAPS.map((_, i) => i);
  const all = [];
  for (const map of maps)
    for (const role of roles) {
      const runs = Array.from({ length: role === 'passive' ? 1 : iterations }, (_, i) =>
        play(map, role, i + 1),
      );
      const summary = report(runs);
      console.log(JSON.stringify(summary));
      all.push(...runs);
    }
  if (process.env.REPORT) await writeFile(process.env.REPORT, JSON.stringify(all));
}
