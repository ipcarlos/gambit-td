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
import { invest, seeded } from './arena.mjs';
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
test('Todos los caminos son válidos y los tableros empiezan vacíos', () => {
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
    assert.equal(g.towers.length, 0);
    assert.equal(g.start(), false);
    assert.equal(g.gold, 220);
    invest(g, 'planner', seeded(6));
    for (const t of g.towers) {
      assert.ok(!g.road.has(key(t.x, t.y)));
      assert.ok(g.path.some((p) => sees(t, p.x, p.y)));
    }
    run(g);
    assert.equal(g.n, 2);
    assert.ok(g.hp > 0);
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
  assert.deepEqual([...restored.active], []);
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
  g.place('rook', 2, 2);
  assert.ok(g.start());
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
test('Campaña de 30 oleadas ganable con dinero y elecciones legales', () => {
  const g = campaign();
  assert.equal(g.phase, 'won');
  assert.equal(g.perks.length, 7);
  assert.equal(
    g.kills + g.escaped,
    Array.from({ length: WAVES }, (_, i) => wave(i + 1).length).reduce((a, b) => a + b),
  );
  assert.equal(g.loss('king'), 10);
  assert.ok(g.hp > 0);
});

test('Deshacer conserva el presupuesto y las sinergias hasta empezar la oleada', () => {
  const g = new Game();
  assert.equal(g.undo(), false);
  const a = g.place('rook', 2, 2);
  const b = g.place('bishop', 3, 2);
  assert.equal(g.gold, 40);
  assert.ok(g.active.has('haste'));
  assert.equal(g.move(b, 4, 2), true);
  assert.equal(g.active.size, 0);
  assert.equal(g.undo(), true);
  assert.ok(g.active.has('haste'));
  const before = g.save();
  assert.ok(g.sell(g.at(2, 2)));
  assert.equal(g.gold, 100);
  assert.ok(g.undo());
  assert.deepEqual(g.save(), before);
  assert.ok(g.undo());
  assert.equal(g.gold, 140);
  assert.equal(g.towers.length, 1);
  assert.ok(!g.upgrade(a)); // old object is no longer the board's live piece
  assert.ok(g.upgrade(g.at(2, 2)));
  assert.ok(g.undo());
  assert.equal(g.gold, 140);
  assert.equal(g.start(), true);
  assert.equal(g.undo(), false);
  assert.equal(g.snapshots.length, 0);
});
test('Cada cambio de reliquias descarta la oferta entera y conserva el límite al recargar', () => {
  let g = new Game(0, null, seeded(500));
  g.perks = ['coin', 'bond', 'steel', 'guard', 'tax', 'spear'];
  g.n = 27;
  g.finish();
  assert.equal(g.phase, 'gift');
  for (const left of [1, 0]) {
    const old = [...g.choices];
    assert.equal(old.length, 3);
    assert.ok(g.reroll());
    assert.equal(g.rerolls, left);
    assert.ok(!g.choices.some((c) => old.includes(c) || g.has(c)));
    assert.equal(new Set(g.choices).size, 3);
    g = new Game(0, g.save(), seeded(501));
  }
  assert.equal(g.reroll(), false);
  assert.equal(g.choose(g.choices[1]), true);
  assert.equal(g.perks.length, 7);
  assert.equal(g.phase, 'build');
  assert.equal(g.reroll(), false);
});
test('Umbrales de vida, escudo y tributo se resuelven una vez por enemigo', () => {
  const g = new Game();
  g.perks = ['flame', 'spear', 'tax', 'guard'];
  const t = g.place('rook', 2, 2);
  for (const [hp, expected] of [
    [1000, 32],
    [800, 32],
    [799, 24],
    [250, 24],
    [249, 35],
  ]) {
    const e = { hp, max: 1000, rate: 1, type: 'pawn' };
    g.hit(t, e, false);
    assert.equal(hp - e.hp, expected);
  }
  const gold = g.gold;
  g.hit(t, { hp: 10, max: 1000, type: 'pawn' }, false);
  assert.equal(g.gold, gold + 6);
  assert.ok(g.start());
  g.queue = ['wall', 'wall', 'pawn'];
  g.spawn();
  g.spawn();
  for (const e of g.units) e.d = g.path.length - 0.44;
  g.tick(step);
  assert.equal(g.round.loss, 2);
  assert.equal(g.hp, 18);
  assert.ok(g.round.guard);
  assert.equal(g.escaped, 2);
});
test('Un alfil guardián pierde su aura al quedar congelado y la dama avisa antes de acelerar', () => {
  const g = new Game();
  const t = g.place('rook', 2, 2);
  g.start();
  t.cd = 100;
  g.queue = ['herald', 'pawn', 'empress', 'pawn'];
  g.spawn();
  g.spawn();
  g.spawn();
  const [guard, pawn, boss] = g.units;
  g.tick(step);
  assert.equal(pawn.shielded, true);
  assert.equal(guard.shielded, false);
  assert.equal(g.freeze(), true);
  g.tick(step);
  assert.equal(pawn.shielded, false);
  boss.hp = boss.max * 0.6;
  g.tick(step);
  assert.equal(boss.strides, 0);
  g.frozen = 0;
  g.tick(step);
  assert.equal(boss.strides, 1);
  assert.ok(boss.warning > 0);
  assert.equal(boss.dash, 0);
  for (let i = 0; i < 50; i++) g.tick(step);
  assert.ok(boss.dash > 0);
  const d = boss.d;
  g.tick(step);
  assert.ok(boss.d - d > boss.speed * step * 2);
});
test('Un guardado con identificadores de piezas repetidos se rechaza', () => {
  const g = new Game();
  g.place('rook', 2, 2);
  g.place('bishop', 3, 2);
  const broken = g.save();
  broken.towers[1].id = broken.towers[0].id;
  assert.throws(() => new Game(0, broken), /Partida dañada/);
});

test('Cobertura calcula el resultado de comprar o mover sin cambiar la formación', () => {
  const g = new Game();
  const t = g.place('rook', 2, 2);
  const start = g.save();
  const current = g.coverage();
  assert.deepEqual(
    current.cells.map((p) => p.count),
    g.path.map((p) => Number(sees(t, p.x, p.y))),
  );
  const probe = { type: 'bishop', x: 3, y: 2 };
  const guess = g.coverage(probe);
  assert.ok(guess.covered > current.covered);
  assert.equal(guess.covered - current.covered, guess.delta);
  assert.deepEqual(g.save(), start);
  g.place(probe.type, probe.x, probe.y);
  assert.deepEqual(
    guess.cells.map((p) => p.count),
    g.coverage().cells.map((p) => p.count),
  );
  const after = g.coverage({ ...t, x: 2, y: 4 });
  assert.ok(g.move(t, 2, 4));
  assert.deepEqual(
    after.cells.map((p) => p.count),
    g.coverage().cells.map((p) => p.count),
  );
});
test('El informe atribuye solo el daño efectivo, el oro y las bajas y se conserva entre sesiones', () => {
  const g = new Game();
  g.place('rook', 2, 2);
  g.place('bishop', 3, 2);
  const hp = g
    .schedule()
    .reduce((sum, type) => sum + Math.round(g.incoming.hp * { pawn: 1, rider: 0.73 }[type]), 0);
  const old = g.gold;
  run(g);
  assert.equal(g.hp, 20);
  assert.equal(g.report.n, 1);
  assert.equal(
    g.report.rows.reduce((s, r) => s + r.kills, 0),
    g.kills,
  );
  assert.equal(
    g.report.rows.reduce((s, r) => s + r.damage, 0),
    hp,
  );
  assert.equal(g.report.gold, g.gold - old);
  const saved = g.save();
  const reload = new Game(0, saved);
  assert.deepEqual(reload.report, g.report);
  const moved = reload.towers[0];
  reload.move(moved, 2, 4);
  assert.equal(reload.contribution(moved).y, 2);
  reload.start();
  assert.equal(reload.contribution(moved).hits, 0);
  const bad = { ...saved, report: { ...saved.report, rows: [{ ...saved.report.rows[0], type: 'bad' }] } };
  const recovered = new Game(0, bad);
  assert.equal(recovered.report, null);
  assert.equal(recovered.n, 2);
});
