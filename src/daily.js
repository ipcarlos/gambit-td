import { Game, KEYS, MAPS } from './game.js';
import calibration from './daily-data.json' with { type: 'json' };

// No account, server timer or network connection is needed. A UTC day selects
// the same position for everyone. Each of the 366 positions has a tested win.
export const DAYS = 366;
const decks = [
  ['Peones en marcha', 'pppppppppppppprr', 1, 0.66],
  ['La carga', 'prrrrprrrpprrr', 1.04, 0.87],
  ['Romper el muro', 'pwpwwppwprw', 1.06, 1.04],
  ['En la niebla', 'spsprspsrsp', 1, 0.92],
  ['La comitiva', 'pphpprwprphp', 1.07, 0.83],
  ['Gambito de rey', 'ppwprppwpk', 0.98, 0.86],
  ['La carrera carmesí', 'pprppsrsq', 0.95, 0.96],
  ['Doble escolta', 'rhpwpprhpwprr', 1.04, 0.91],
  ['A toda prisa', 'rsrrsprrsprsrr', 1.09, 0.84],
  ['El último bastión', 'ppwswhrwws', 1, 0.96],
  ['La guardia real', 'hpprwpwrpk', 1, 0.8],
  ['Gambito de dama', 'prrhwppspq', 0.96, 0.89],
];
const units = { p: 'pawn', r: 'rider', s: 'shade', w: 'wall', h: 'herald', k: 'king', q: 'empress' };
const budgets = [180, 200, 220, 240, 260, 280, 300, 320, 340, 360, 380, 400, 420];
export const today = () => Math.floor(Date.now() / 86400000);
function dice(seed) {
  let x = seed + 1;
  return (n) => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return Math.floor((n * x) / 4294967296);
  };
}
export function problem(day) {
  const i = ((day % DAYS) + DAYS) % DAYS;
  const rnd = dice(Math.imul(i + 94, 339817));
  const map = i % MAPS.length;
  const cycle = Math.floor(i / MAPS.length);
  const [name, letters, speed, spacing] =
    decks[(cycle * 7 + map * 3 + Math.floor(cycle / 12)) % decks.length];
  const budget = budgets[(cycle * 5 + map * 7 + Math.floor(cycle / 13)) % budgets.length];
  const pool = [...letters];
  const leader = 'kq'.includes(pool.at(-1)) ? pool.pop() : null;
  const mix = [];
  while (pool.length) mix.push(units[pool.splice(rnd(pool.length), 1)[0]]);
  if (leader) mix.splice(mix.length - 1, 0, units[leader]);
  const stats = {
    march: speed + 0.01 * rnd(8),
    gap: spacing + 0.015 * rnd(9),
    royalGap: 1.55,
    hp: calibration[i] ?? Math.round(0.49 * budget),
    bossFactor: 0.58,
    size: mix.length,
    title: name,
    tip: '',
    growth: 0,
    hpFactor: 1,
  };
  return { day, i, map, name, budget, stats, units: mix };
}

// One breach ends the puzzle. Planning is reversible even after a failed try,
// but the army cannot be edited once it has set off.
export class Challenge extends Game {
  constructor(quest, layout = []) {
    super(quest.map);
    this.challenge = quest;
    this.incoming = quest.stats;
    this.goal = 1;
    this.hp = 1;
    this.gold = quest.budget;
    if (layout?.length) {
      try {
        if (!Array.isArray(layout) || layout.length > 8) throw Error('Layout');
        for (const [type, x, y, level, priority] of layout) {
          if (!KEYS.includes(type) || ![1, 2, 3].includes(level) || ![0, 1, 2, 3].includes(priority))
            throw Error('Piece');
          const t = this.place(type, x, y);
          if (!t) throw Error('Position');
          for (let j = 1; j < level; j++) if (!this.upgrade(t)) throw Error('Level');
          t.priority = priority;
        }
      } catch {
        this.serial = 0;
        this.gold = quest.budget;
        this.towers = [];
        this.connect();
      }
    }
    this.events = [];
    this.snapshots = [];
  }
  get mutable() {
    return this.phase === 'build';
  }
  get formation() {
    return this.towers.map((t) => [t.type, t.x, t.y, t.level, t.priority]);
  }
  schedule() {
    return this.challenge.units.slice();
  }
  start() {
    if (!super.start()) return false;
    this.incoming = this.challenge.stats;
    this.spell = false;
    return true;
  }
  finish() {
    this.phase = 'won';
    this.event('won');
  }
  enterEndless() {
    return false;
  }
  bounty() {
    return 0;
  }
  refund(t) {
    return t.spent;
  }
  loss() {
    return 1;
  }
}

const key = 'gambitTD.daily.1';
export class DailyRecord {
  constructor(storage, day = today()) {
    this.storage = storage;
    this.quest = problem(day);
    const old = storage.read(key);
    const same = old?.day === day;
    this.attempts = same && Number.isSafeInteger(old.attempts) && old.attempts > 0 ? old.attempts : 0;
    this.best =
      same && Number.isSafeInteger(old.best) && old.best >= 0 && old.best <= this.quest.budget
        ? old.best
        : null;
    this.layout = same && Array.isArray(old.layout) ? old.layout : [];
    this.active = same && old.active === true;
    this.persistent = true;
  }
  load() {
    return new Challenge(this.quest, this.layout);
  }
  save(game, active = true) {
    if (game?.challenge?.day !== this.quest.day) return;
    this.active = active;
    this.layout = game.formation;
    if (game.phase === 'won') this.best = Math.max(this.best ?? 0, game.gold);
    this.persistent = this.storage.write(key, {
      day: this.quest.day,
      active,
      layout: this.layout,
      best: this.best,
      attempts: this.attempts,
    });
  }
}
