import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Game,
  KEYS,
  MAPS,
  TYPES,
  PAIRS,
  WAVES,
  pairFor,
  sees,
  wave,
  key,
  inside,
  links,
} from '../src/game.js';

const step = 1 / 60;
import { campaign, run } from './campaign.js';
test('Patrones completos en el centro y en las esquinas', () => {
  function squares(type, x, y) {
    return Array.from({ length: 64 }, (_, i) => [i % 8, i >> 3]).filter(([a, b]) =>
      sees({ type, x, y }, a, b),
    );
  }
  assert.deepEqual(
    KEYS.map((t) => squares(t, 3, 3).length),
    [14, 13, 8, 27],
  );
  assert.deepEqual(
    KEYS.map((t) => squares(t, 0, 0).length),
    [14, 7, 2, 21],
  );
  assert.deepEqual(squares('knight', 0, 0), [
    [2, 1],
    [1, 2],
  ]);
  for (let i = 0; i < 64; i++) {
    const x = i % 8,
      y = i >> 3;
    assert.deepEqual(
      new Set(squares('queen', x, y).map((p) => key(...p))),
      new Set([...squares('bishop', x, y), ...squares('rook', x, y)].map((p) => key(...p))),
    );
  }
});
test('Caminos válidos y despliegues iniciales legales en tres mapas', () => {
  for (const [i] of MAPS.entries()) {
    const g = new Game(i);
    assert.equal(g.road.size, g.path.length);
    assert.equal(g.path[0].x, 0);
    assert.equal(g.path.at(-1).x, 7);
    for (const [j, p] of g.path.entries()) {
      if (j > 0) assert.equal(Math.abs(p.x - g.path[j - 1].x) + Math.abs(p.y - g.path[j - 1].y), 1);
      assert.ok(inside(p.x, p.y));
      assert.equal(g.place('rook', p.x, p.y), null);
    }
    for (const t of g.towers) {
      assert.ok(!g.road.has(key(t.x, t.y)));
      assert.ok(g.path.some((p) => sees(t, p.x, p.y)));
    }
    assert.equal(g.gold, 220);
    run(g);
    assert.equal(g.n, 2);
    assert.equal(g.hp, 20);
  }
});
test('Seis parejas simétricas y efectos sin duplicación', () => {
  assert.equal(Object.keys(PAIRS).length, 6);
  for (const [
    id,
    {
      pair: [a, b],
    },
  ] of Object.entries(PAIRS)) {
    assert.equal(pairFor(b, a), id);
    assert.equal(pairFor(a, b), id);
    const g = new Game();
    g.towers = [];
    const t = g.create(a, 3, 4, 0),
      u = g.create(b, 4, 5, 0),
      v = g.create(b, 2, 4, 0);
    g.towers = [t, u, v];
    g.connect();
    assert.equal(t.links.size, 1);
    assert.equal(links(g.towers, t).length, 2);
    assert.equal(t.links.has(id), true);
    if (id === 'haste') assert.equal(t.delay, TYPES[a].delay / 1.25);
    if (id === 'power') assert.equal(t.damage, 30);
    assert.ok(g.move(v, 6, 6 - 1));
    assert.ok(g.move(u, 6, 0));
    assert.deepEqual([...g.active], []);
  }
});
test('Oro, mejoras, venta y restauración en preparación', () => {
  const g = new Game(),
    t = g.place('bishop', 3, 2);
  assert.ok(t);
  assert.equal(g.gold, 120);
  assert.equal(g.place('rook', 3, 2), null);
  assert.equal(g.place('queen', 3, 0), null);
  assert.equal(g.place('knight', -1, 2), null);
  assert.ok(g.upgrade(t));
  assert.equal(g.gold, 35);
  assert.equal(g.upgrade(t), false);
  const state = JSON.parse(JSON.stringify(g.save()));
  const restored = new Game(state.map, state);
  assert.deepEqual(restored.save(), state);
  assert.deepEqual([...restored.active], ['haste']);
  const loaded = restored.at(3, 2);
  assert.equal(loaded.level, 2);
  assert.ok(restored.sell(loaded));
  assert.equal(restored.gold, 173);
  assert.equal(restored.sell(loaded), false);
  assert.equal(restored.active.size, 0);
});
test('La torre perfora en un solo sentido y la dama separa sus rayos', () => {
  function targets(type) {
    const g = new Game();
    const t = g.create(type, 3, 3, 0);
    g.towers = [t];
    g.connect();
    g.units = [
      [3, 1],
      [3, 0],
      [4, 2],
      [5, 3],
      [4, 5],
    ].map(([cx, cy], i) => ({ cx, cy, hp: 100, d: 6 - i, type: 'pawn', mark: 0 }));
    g.fire(t);
    return g.units.map((e) => 100 - e.hp);
  }
  assert.deepEqual(targets('rook'), [24, 14, 0, 0, 0]);
  assert.deepEqual(targets('queen'), [22, 0, 22, 22, 0]);
  assert.deepEqual(targets('knight'), [0, 0, 0, 0, 59]);
  assert.deepEqual(targets('bishop'), [0, 0, 21, 0, 0]);
});
test('Los efectos de pareja funcionan en combate y respetan las resistencias', () => {
  const attack = (id, type, foe = 'wall', shots = 0) => {
    const g = new Game(),
      t = g.create(type, 0, 0, 0);
    const e = {
      hp: 500,
      type: foe,
      cx: type === 'knight' ? 2 : 1,
      cy: type === 'rook' ? 0 : 1,
      d: 1,
      rate: 1,
      stun: -1,
      mark: 0,
      slow: 0,
    };
    g.towers = [t];
    g.units = [e];
    g.connect();
    t.links.add(id);
    t.shots = shots;
    g.fire(t);
    return e;
  };
  assert.equal(attack('siege', 'rook').hp, 465);
  assert.equal(attack('mark', 'bishop').mark, 2);
  assert.ok(attack('ice', 'knight').rate < 0.5);
  assert.equal(attack('ice', 'knight', 'shade').rate, 1);
  assert.equal(attack('crit', 'knight', 'pawn', 2).hp, 382);
});
test('Congelar se usa una vez y las piezas siguen disparando', () => {
  const g = new Game();
  g.start();
  assert.equal(g.freeze(), false);
  assert.equal(g.move(g.towers[0], 6, 5), false);
  while (g.units[0]?.d < 1.6 || !g.units.length) g.tick(step);
  const lead = g.units[0],
    before = lead.d,
    shots = g.towers[0].shots;
  assert.ok(g.freeze());
  assert.equal(g.freeze(), false);
  for (let i = 0; i < 120; i++) g.tick(step);
  assert.equal(lead.d, before);
  assert.ok(g.towers[0].shots > shots);
  while (g.phase === 'fight') g.tick(step);
  g.start();
  g.tick(step);
  assert.ok(g.freeze());
});
test('Perder las vidas termina la partida y detiene la economía', () => {
  const g = new Game();
  g.towers = [g.create('knight', 0, 7, 0)];
  g.connect();
  for (let n = 0; n < 6 && g.phase === 'build'; n++) {
    run(g);
    if (g.phase === 'gift') g.choose(g.choices[0]);
  }
  assert.equal(g.phase, 'lost');
  assert.equal(g.hp, 0);
  assert.equal(g.start(), false);
  assert.equal(g.place('rook', 1, 0), null);
  assert.ok(g.escaped >= 1);
});
test('Campaña de 15 oleadas ganable con dinero y elecciones legales', () => {
  const g = campaign();
  assert.equal(g.phase, 'won');
  assert.equal(g.perks.length, 4);
  assert.equal(
    g.kills + g.escaped,
    Array.from({ length: WAVES }, (_, i) => wave(i + 1).length).reduce((a, b) => a + b),
  );
  assert.equal(g.loss('king'), 10);
  assert.ok(g.hp > 0);
});
