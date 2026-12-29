import test from 'node:test';
import assert from 'node:assert/strict';
import { problem, Challenge, DailyRecord, DAYS } from '../src/daily.js';
import { Game, MAPS, FOES, TYPES } from '../src/game.js';
import { candidate, solve } from './build-daily.mjs';
import { Journal } from '../src/journal.js';
import { fight } from './arena.mjs';
import witnesses from './daily-witness.json' with { type: 'json' };
const store = () => {
  const items = new Map();
  return {
    read: (k) => structuredClone(items.get(k)),
    write: (k, v) => {
      items.set(k, structuredClone(v));
      return true;
    },
  };
};
test('Las 366 posiciones diarias tienen solución con compras legales y sin hielo', () => {
  const seen = new Set(),
    worlds = new Set();
  assert.equal(witnesses.length, DAYS);
  for (let i = 0; i < DAYS; i++) {
    const q = problem(i);
    const position = JSON.stringify([q.map, q.budget, q.units, q.stats]);
    assert.ok(!seen.has(position));
    seen.add(position);
    worlds.add(q.map);
    assert.ok(q.units.every((u) => FOES[u]));
    const plan = candidate(q, witnesses[i]);
    assert.ok(plan.length > 0);
    assert.equal(solve(q, plan), true, 'Falló la defensa del reto ' + i);
    assert.deepEqual(problem(i), problem(i));
    assert.equal(problem(i + DAYS).i, i);
  }
  assert.equal(worlds.size, MAPS.length);
});
test('En un reto se pueden recuperar todas las monedas antes del combate y ninguna durante el asalto', () => {
  const q = problem(320);
  const g = new Challenge(q);
  assert.equal(g.towers.length, 0);
  assert.equal(g.hp, 1);
  const r = g.place('rook', 0, 0);
  assert.ok(r);
  assert.ok(g.upgrade(r));
  assert.equal(g.refund(r), r.spent);
  assert.ok(g.sell(r));
  assert.equal(g.gold, q.budget);
  assert.ok(g.undo());
  assert.equal(g.towers[0].level, 2);
  assert.ok(g.start());
  assert.equal(g.mutable, false);
  assert.equal(g.place('rook', 3, 4), null);
  assert.equal(g.sell(g.towers[0]), false);
  assert.equal(g.upgrade(g.towers[0]), false);
  assert.equal(g.bounty('king'), 0);
  assert.equal(g.freeze(), false);
  assert.equal(g.undo(), false);
});
test('El reto tiene su propio registro y jamás reemplaza una campaña o un récord de infinito', () => {
  const mem = store(),
    j = new Journal(mem),
    campaign = new Game(1);
  campaign.place('rook', 0, 0);
  j.save(campaign);
  const backup = mem.read('gambitTD.v2.journal');
  const daily = new DailyRecord(mem, 320);
  const q = daily.quest;
  const g = new Challenge(q, candidate(q, witnesses[q.i]));
  const budget = g.gold,
    layout = g.formation;
  daily.attempts++;
  daily.save(g);
  fight(g);
  assert.equal(g.phase, 'won');
  assert.equal(g.enterEndless(), false);
  assert.equal(g.gold, budget);
  daily.save(g);
  j.save(g);
  const again = new DailyRecord(mem, 320);
  assert.deepEqual(again.load().formation, layout);
  assert.equal(again.active, true);
  assert.equal(again.best, budget);
  assert.equal(again.attempts, 1);
  assert.equal(again.load().phase, 'build');
  assert.deepEqual(mem.read('gambitTD.v2.journal'), backup);
  again.save(g, false);
  assert.equal(new DailyRecord(mem, 320).active, false);
  assert.equal(new DailyRecord(mem, 321).best, null);
  assert.equal(new DailyRecord(mem, 321).layout.length, 0);
});
test('La restauración del reto deriva los precios de las piezas y rechaza posiciones manipuladas', () => {
  const q = problem(47),
    g = new Challenge(q, [['rook', 0, 0, 1, 1]]);
  assert.equal(g.gold, q.budget - TYPES.rook.cost);
  for (const wrong of [
    [
      ['rook', 0, 0, 1, 0],
      ['queen', 0, 0, 1, 1],
    ],
    [['fake', 0, 0, 3, 1]],
    [['rook', 0, 0, 4, 0]],
    [['queen', 4, -1, 1, 0]],
  ]) {
    const other = new Challenge(q, wrong);
    assert.equal(other.towers.length, 0);
    assert.equal(other.gold, q.budget);
  }
});
