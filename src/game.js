import { WAVES, FOES, wave, assault } from './waves.js';
export { WAVES, FOES, wave, assault } from './waves.js';
// The combat model deliberately has no DOM, rendering or wall clock dependencies.
export const SIZE = 8,
  MAX_HP = 20;
export const TYPES = {
  rook: {
    name: 'Torre',
    cost: 80,
    damage: 24,
    delay: 0.91,
    color: '#52bdff',
    pattern: 'Filas y columnas',
    skill: 'Atraviesa hasta tres enemigos en línea. Los impactos extra infligen un 58 % del daño.',
  },
  bishop: {
    name: 'Alfil',
    cost: 100,
    damage: 21,
    delay: 0.63,
    color: '#4ef8ad',
    pattern: 'Diagonales',
    skill: 'Ralentiza al objetivo un 35 % durante 1,6 s.',
  },
  knight: {
    name: 'Caballo',
    cost: 120,
    damage: 59,
    delay: 0.94,
    color: '#c190ff',
    pattern: 'Salto en L',
    skill: 'Aturde durante 0,38 s. Ataca a dos casillas y una perpendicular.',
  },
  queen: {
    name: 'Dama',
    cost: 200,
    damage: 22,
    delay: 0.72,
    color: '#ffbf42',
    pattern: 'Ocho direcciones',
    skill: 'Ataca en filas, columnas y diagonales, hasta tres direcciones a la vez.',
  },
};
export const KEYS = Object.keys(TYPES);
export const PAIRS = {
  haste: {
    pair: ['rook', 'bishop'],
    name: 'Fuego cruzado',
    info: 'Ambas piezas disparan un 25 % más rápido.',
  },
  siege: {
    pair: ['rook', 'knight'],
    name: 'Rompemuros',
    info: 'Ambas ignoran la armadura y causan un 45 % más de daño a jefes y blindados.',
  },
  power: {
    pair: ['rook', 'queen'],
    name: 'Guardia real',
    info: 'Ambas piezas infligen un 25 % más de daño.',
  },
  ice: { pair: ['bishop', 'knight'], name: 'Clavada', info: 'Ambas ralentizan un 55 % durante 2 s.' },
  mark: {
    pair: ['bishop', 'queen'],
    name: 'Jaque',
    info: 'Sus impactos marcan al rival. Recibe un 30 % más de daño de todas las piezas durante 2 s.',
  },
  crit: {
    pair: ['knight', 'queen'],
    name: 'Ataque doble',
    info: 'Cada tercer ataque de cada una causa el doble de daño.',
  },
};
export const GIFTS = {
  steel: { name: 'Acero solar', info: 'Todas las piezas ganan un 15 % de daño.', icon: 'sword' },
  coin: { name: 'Tesoro real', info: 'Recibes 180 de oro al instante.', icon: 'gold' },
  frost: { name: 'Invierno largo', info: 'El hechizo de hielo dura 2 s más en cada oleada.', icon: 'frost' },
  wind: { name: 'Viento a favor', info: 'Todas las piezas atacan un 15 % más rápido.', icon: 'wind' },
  vigor: { name: 'Segunda vida', info: 'Recuperas hasta 8 vidas y ganas 90 de oro.', icon: 'heart' },
  forge: { name: 'Forja del rey', info: 'Las próximas mejoras cuestan un 25 % menos.', icon: 'upgrade' },
  aim: { name: 'Cazadores', info: 'Infliges un 35 % más de daño a los jefes.', icon: 'target' },
  bond: { name: 'Pacto de honor', info: 'Las piezas con sinergia ganan un 18 % de daño.', icon: 'link' },
  tax: { name: 'Tributo', info: 'Cada enemigo derrotado deja 2 de oro extra.', icon: 'gold' },
};
export const MAPS = [
  {
    name: 'Bosque de los reyes',
    turns: [
      [0, 1],
      [5, 1],
      [5, 3],
      [1, 3],
      [1, 6],
      [7, 6],
    ],
    start: [
      [2, 2],
      [6, 4],
      [3, 5],
    ],
  },
  {
    name: 'El recodo',
    turns: [
      [0, 5],
      [2, 5],
      [2, 1],
      [6, 1],
      [6, 3],
      [4, 3],
      [4, 6],
      [7, 6],
    ],
    start: [
      [3, 3],
      [1, 2],
      [5, 5],
    ],
  },
  {
    name: 'Paso del alfil',
    turns: [
      [0, 2],
      [1, 2],
      [1, 6],
      [3, 6],
      [3, 1],
      [5, 1],
      [5, 4],
      [7, 4],
    ],
    start: [
      [4, 4],
      [2, 3],
      [6, 6],
    ],
  },
];
export const key = (x, y) => x + y * SIZE;
export const label = (x, y) => 'ABCDEFGH'[x] + (8 - y);
export const inside = (x, y) =>
  Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < SIZE && y < SIZE;
export function sees(t, x, y) {
  const a = Math.abs(t.x - x),
    b = Math.abs(t.y - y);
  if (!a && !b) return false;
  switch (t.type) {
    case 'rook':
      return !a || !b;
    case 'bishop':
      return a === b;
    case 'knight':
      return a * b === 2;
    case 'queen':
      return !a || !b || a === b;
    default:
      return false;
  }
}
function makePath(turns) {
  let [x, y] = turns[0];
  const path = [{ x, y }];
  for (const [u, v] of turns.slice(1)) {
    while (x !== u || y !== v) {
      x += Math.sign(u - x);
      y += Math.sign(v - y);
      path.push({ x, y });
    }
  }
  return path;
}
export function position(path, d) {
  const i = Math.max(0, Math.min(path.length - 2, Math.floor(d)));
  const a = path[i],
    b = path[i + 1];
  return { x: a.x + (b.x - a.x) * (d - i), y: a.y + (b.y - a.y) * (d - i) };
}
export function pairFor(a, b) {
  return a !== b && Object.keys(PAIRS).find((k) => PAIRS[k].pair.includes(a) && PAIRS[k].pair.includes(b));
}
export function links(towers, t) {
  const result = [];
  for (const b of towers) {
    if (t.id === b.id || Math.max(Math.abs(t.x - b.x), Math.abs(t.y - b.y)) !== 1) continue;
    const k = pairFor(t.type, b.type);
    if (k) result.push({ other: b, k });
  }
  return result;
}
const targets = ['Primero', 'Más vida', 'Más rápido'];
const direction = (t, e) => Math.sign(e.cx - t.x) + 3 * Math.sign(e.cy - t.y);
export class Game {
  constructor(map = 0, save = null, random = Math.random) {
    this.random = random;
    this.map = map;
    this.path = makePath(MAPS[map].turns);
    this.road = new Set(this.path.map((p) => key(p.x, p.y)));
    this.hp = MAX_HP;
    this.gold = 220;
    this.n = 1;
    this.kills = 0;
    this.escaped = 0;
    this.perks = [];
    this.choices = [];
    this.phase = 'build';
    this.units = [];
    this.events = [];
    this.serial = 0;
    this.towers = MAPS[map].start.map(([x, y], i) => this.create(KEYS[i], x, y, 0));
    if (save) {
      for (const field of ['n', 'hp', 'gold', 'kills', 'escaped', 'serial']) {
        if (!Number.isSafeInteger(save[field]) || save[field] < 0) throw new Error('Partida dañada');
        this[field] = save[field];
      }
      this.perks = [...save.perks];
      this.choices = [...save.choices];
      this.towers = save.towers.map((t) => ({ ...t }));
      const cells = new Set(this.towers.map((t) => key(t.x, t.y)));
      if (
        this.n < 1 ||
        save.map !== map ||
        (save.crowned && this.n !== WAVES) ||
        (this.choices.length && (this.n > WAVES || save.crowned)) ||
        this.hp < 1 ||
        this.hp > MAX_HP ||
        cells.size !== this.towers.length ||
        [...this.choices, ...this.perks].some((k) => !Object.hasOwn(GIFTS, k)) ||
        this.perks.length > 4 ||
        this.towers.some(
          (t) =>
            !KEYS.includes(t.type) ||
            !inside(t.x, t.y) ||
            this.road.has(key(t.x, t.y)) ||
            ![1, 2, 3].includes(t.level) ||
            !Number.isSafeInteger(t.spent) ||
            ![0, 1, 2].includes(t.priority),
        )
      )
        throw new Error('Partida dañada');
      if (this.choices.length) this.phase = 'gift';
      if (save.crowned) this.phase = 'won';
    }
    this.incoming = assault(this.n, this.map);
    this.frozen = 0;
    this.spell = false;
    this.elapsed = 0;
    this.connect();
  }
  save() {
    const { map, n, hp, gold, kills, escaped, perks, choices, serial } = this;
    const towers = this.towers.map(({ id, type, x, y, level, spent, priority }) => ({
      id,
      type,
      x,
      y,
      level,
      spent,
      priority,
    }));
    return {
      map,
      n,
      hp,
      gold,
      kills,
      escaped,
      perks: [...perks],
      choices: [...choices],
      serial,
      towers,
      ...(this.phase === 'won' ? { crowned: true } : {}),
    };
  }
  get endless() {
    return this.n > WAVES;
  }
  get cleared() {
    return this.phase === 'won' ? WAVES : this.n - 1;
  }
  enterEndless() {
    if (this.n !== WAVES || this.phase !== 'won') return false;
    this.hp = MAX_HP;
    this.gold += 85;
    this.n = WAVES + 1;
    this.phase = 'build';
    this.incoming = assault(this.n, this.map);
    this.event('endless');
    return true;
  }
  create(type, x, y, spent) {
    return { type, x, y, spent, id: ++this.serial, level: 1, cd: 0, shots: 0, priority: 0 };
  }
  at(x, y) {
    return this.towers.find((t) => t.x === x && t.y === y);
  }
  free(x, y) {
    return inside(x, y) && !this.road.has(key(x, y)) && !this.at(x, y);
  }
  get mutable() {
    return this.phase === 'build' || this.phase === 'fight';
  }
  has(id) {
    return this.perks.includes(id);
  }
  event(type, data = {}) {
    this.events.push({ type, ...data });
  }
  connect() {
    this.active = new Set();
    for (const t of this.towers) {
      t.links = new Set(links(this.towers, t).map((l) => l.k));
      for (const k of t.links) this.active.add(k);
      const base = TYPES[t.type];
      const factor = [1, 1.82, 3.15][t.level - 1];
      t.damage = Math.round(
        base.damage *
          factor *
          (t.links.has('power') ? 1.25 : 1) *
          (this.has('steel') ? 1.15 : 1) *
          (this.has('bond') && t.links.size ? 1.18 : 1),
      );
      t.delay = base.delay / (t.links.has('haste') ? 1.25 : 1) / (this.has('wind') ? 1.15 : 1);
    }
  }
  place(type, x, y) {
    if (!this.mutable || !KEYS.includes(type) || !this.free(x, y) || this.gold < TYPES[type].cost)
      return null;
    const t = this.create(type, x, y, TYPES[type].cost);
    this.gold -= t.spent;
    this.towers.push(t);
    this.connect();
    this.event('place', { t });
    return t;
  }
  move(t, x, y) {
    if (this.phase !== 'build' || !this.towers.includes(t) || !this.free(x, y)) return false;
    t.x = x;
    t.y = y;
    this.connect();
    this.event('place', { t });
    return true;
  }
  cost(t) {
    return t.level >= 3
      ? Infinity
      : Math.round(TYPES[t.type].cost * (t.level === 1 ? 0.85 : 1.35) * (this.has('forge') ? 0.75 : 1));
  }
  upgrade(t) {
    if (!this.mutable || !this.towers.includes(t) || this.gold < this.cost(t)) return false;
    const cost = this.cost(t);
    t.level++;
    t.spent += cost;
    this.gold -= cost;
    this.connect();
    this.event('upgrade', { t });
    return true;
  }
  refund(t) {
    return Math.floor(t.spent * 0.75);
  }
  sell(t) {
    if (!this.mutable || !this.towers.includes(t)) return false;
    if (this.towers.length === 1 && this.gold + this.refund(t) < TYPES.rook.cost) return false;
    this.gold += this.refund(t);
    this.towers.splice(this.towers.indexOf(t), 1);
    this.connect();
    this.event('sell', { t });
    return true;
  }
  priority(t) {
    return targets[t.priority];
  }
  start() {
    if (this.phase !== 'build' || !this.towers.length) return false;
    this.phase = 'fight';
    this.incoming = assault(this.n, this.map);
    this.queue = wave(this.n, this.map);
    this.count = this.queue.length;
    this.spawnIn = 0;
    this.elapsed = 0;
    this.frozen = 0;
    this.spell = true;
    for (const t of this.towers) {
      t.cd = 0;
      t.shots = 0;
    }
    this.event('start');
    return true;
  }
  freeze() {
    if (!this.spell || this.phase !== 'fight' || !this.units.length) return false;
    this.spell = false;
    this.frozen = this.has('frost') ? 5 : 3;
    this.event('freeze');
    return true;
  }
  spawn() {
    const type = this.queue.shift(),
      stats = FOES[type];
    const hp = Math.round(this.incoming.hp * stats.hp);
    const e = {
      id: ++this.serial,
      type,
      hp,
      max: hp,
      speed: stats.speed * this.incoming.march,
      d: -0.57,
      stun: -1,
      slow: 0,
      rate: 1,
      mark: 0,
      flash: 0,
      ...position(this.path, -0.57),
    };
    this.units.push(e);
    this.event('spawn', { e });
    this.spawnIn =
      (type === 'king' ? this.incoming.royalGap : this.incoming.gap) +
      (this.queue.length % 6 === 0 ? 0.45 : 0);
  }
  hit(t, e, critical, scale = 1) {
    const stats = FOES[e.type],
      siege = t.links.has('siege') && stats.armor;
    const damage = Math.round(
      t.damage *
        scale *
        (siege ? 1.45 : 1 - (stats.armor || 0)) *
        (e.mark > 0 ? 1.3 : 1) *
        (critical ? 2 : 1) *
        (stats.boss && this.has('aim') ? 1.35 : 1),
    );
    e.hp -= damage;
    e.flash = 0.11;
    if (e.type !== 'shade') {
      if (t.links.has('ice') || t.type === 'bishop') {
        const strong = t.links.has('ice');
        e.rate = Math.min(e.rate, 1 - (strong ? 0.55 : 0.35) * (stats.boss ? 0.45 : 1));
        e.slow = Math.max(e.slow, strong ? 2 : 1.6);
      }
      if (t.type === 'knight' && e.stun <= -0.5) e.stun = stats.boss ? 0.1 : 0.38;
    }
    if (t.links.has('mark')) e.mark = 2;
    this.event('hit', { e, t, damage, critical });
    if (e.hp <= 0) {
      const reward = stats.gold + (this.has('tax') ? 2 : 0);
      this.gold += reward;
      this.kills++;
      this.event('kill', { e, reward });
    }
  }
  fire(t) {
    const pool = this.units.filter((e) => e.hp > 0 && inside(e.cx, e.cy) && sees(t, e.cx, e.cy));
    if (!pool.length) return;
    const score = (e) => (t.priority === 1 ? e.hp : t.priority === 2 ? e.speed : e.d);
    pool.sort((a, b) => score(b) - score(a) || b.d - a.d);
    const enemies = [pool[0]],
      dirs = new Set([direction(t, pool[0])]);
    if (t.type === 'rook' || t.type === 'queen') {
      for (const e of pool.slice(1)) {
        const dir = direction(t, e);
        if (dirs.has(dir) === (t.type === 'rook')) {
          dirs.add(dir);
          enemies.push(e);
        }
        if (enemies.length === 3) break;
      }
    }
    t.cd = t.delay;
    t.shots++;
    const critical = t.links.has('crit') && t.shots % 3 === 0;
    enemies.forEach((e, i) => this.hit(t, e, critical, i > 0 && t.type === 'rook' ? 0.58 : 1));
  }
  loss(type) {
    if (type === 'king' && this.n === WAVES) return 10;
    if (type === 'king' && this.endless) return 8;
    return FOES[type].loss;
  }
  tick(dt) {
    if (this.phase !== 'fight') return;
    this.elapsed += dt;
    this.frozen = Math.max(0, this.frozen - dt);
    if (this.frozen <= 0 && this.queue.length && (this.spawnIn -= dt) <= 0) this.spawn();
    for (const e of this.units) {
      e.stun -= dt;
      e.slow -= dt;
      e.mark -= dt;
      e.flash -= dt;
      if (e.slow <= 0) e.rate = 1;
      if (e.stun <= 0 && this.frozen === 0) e.d += dt * e.speed * e.rate;
      const pos = position(this.path, e.d);
      e.x = pos.x;
      e.y = pos.y;
      e.cx = Math.round(e.x);
      e.cy = Math.round(e.y);
      if (e.d >= this.path.length - 0.44) {
        this.hp = Math.max(0, this.hp - this.loss(e.type));
        this.escaped++;
        e.hp = 0;
        this.event('leak', { e });
        if (!this.hp) {
          this.phase = 'lost';
          this.event('lost');
          return;
        }
      }
    }
    for (const t of this.towers) {
      t.cd -= dt;
      if (t.cd <= 0) this.fire(t);
    }
    this.units = this.units.filter((e) => e.hp > 0);
    if (!this.units.length && !this.queue.length) this.finish();
  }
  finish() {
    this.frozen = 0;
    this.spell = false;
    if (this.n === WAVES) {
      this.phase = 'won';
      this.event('won');
      return;
    }
    const bonus = 40 + 3 * Math.min(this.n, WAVES);
    this.gold += bonus;
    this.phase = 'build';
    if (this.n < WAVES && this.n % 3 === 0) {
      const deck = Object.keys(GIFTS).filter((k) => !this.has(k));
      while (this.choices.length < 3)
        this.choices.push(deck.splice(Math.floor(this.random() * deck.length), 1)[0]);
      this.phase = 'gift';
    }
    this.n++;
    this.incoming = assault(this.n, this.map);
    this.event('finish', { bonus });
  }
  choose(id) {
    if (this.phase !== 'gift' || !this.choices.includes(id)) return false;
    if (id === 'coin') this.gold += 180;
    if (id === 'vigor') {
      this.gold += 90;
      this.hp = Math.min(MAX_HP, this.hp + 8);
    }
    this.perks.push(id);
    this.choices = [];
    this.phase = 'build';
    this.connect();
    this.event('perk');
    return true;
  }
}
