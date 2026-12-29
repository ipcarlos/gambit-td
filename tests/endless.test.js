import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, MAPS, FOES, KEYS, WAVES, MAX_HP, wave, assault } from '../src/game.js';
import { Journal } from '../src/journal.js';
import { campaign } from './campaign.js';
import { play, fight } from './arena.mjs';

function memoryStore() {
  const values = new Map();
  return {
    read(k) {
      return structuredClone(values.get(k));
    },
    write(k, v) {
      values.set(k, structuredClone(v));
      return true;
    },
  };
}

test('El modo infinito solo se abre tras la victoria y conserva las compras', () => {
  const g = campaign();
  const before = g.save();
  assert.equal(new Game().enterEndless(), false);
  assert.equal(g.start(), false);
  assert.equal(g.enterEndless(), true);
  assert.equal(g.n, WAVES + 1);
  assert.equal(g.cleared, WAVES);
  assert.ok(g.endless);
  assert.equal(g.hp, MAX_HP);
  assert.equal(g.gold, before.gold + 85);
  assert.deepEqual(g.perks, before.perks);
  assert.deepEqual(g.save().towers, before.towers);
  assert.equal(g.enterEndless(), false);
  assert.equal(g.start(), true);
  assert.equal(g.enterEndless(), false);
});
test('En las rondas jugables aumenta la vida de cada tipo y de todo el asalto', () => {
  for (let map = 0; map < MAPS.length; map++) {
    let previousHP = 0,
      total = 0;
    const patterns = new Set();
    for (let n = WAVES; n < 180; n++) {
      const plan = assault(n, map),
        units = wave(n, map);
      const sum = units.reduce((s, type) => s + Math.round(FOES[type].hp * plan.hp), 0);
      assert.ok(sum > total, 'HP total en ' + n);
      assert.ok(plan.hp > previousHP);
      assert.ok(plan.size === units.length && units.length <= 31 && plan.gap > 0.35);
      assert.deepEqual(units, wave(n, map));
      if (n > WAVES) {
        patterns.add(plan.title);
        assert.ok(plan.growth > 0 && plan.growth < 0.17);
        assert.ok(plan.march > assault(n - 1, map).march);
        if (n % 5 === 0) assert.equal(units.filter((u) => FOES[u].boss).length, 3);
      }
      total = sum;
      previousHP = plan.hp;
    }
    assert.ok(patterns.size >= 8);
    assert.ok(Number.isFinite(assault(10000000, map).hp));
    assert.ok(wave(10000000, map).length > 0);
  }
});
test('Una defensa extrema cae por presión real aunque ocupe todas las casillas', () => {
  for (let map = 0; map < MAPS.length; map++) {
    const g = new Game(map);
    g.towers = [];
    g.perks = ['steel', 'aim', 'wind', 'bond'];
    for (let x = 0; x < 8; x++)
      for (let y = 0; y < 8; y++)
        if (g.free(x, y)) {
          const t = g.create(KEYS[(x % 2) + (y % 2) * 2], x, y, 1);
          t.level = 3;
          g.towers.push(t);
        }
    g.connect();
    assert.equal(g.towers.length + g.path.length, 64);
    g.n = WAVES + 1;
    while (g.hp > 0 && g.n < 100) fight(g);
    assert.equal(g.phase, 'lost');
    assert.ok(g.n > WAVES + 1 && g.n < 100);
    assert.ok(g.escaped > 0);
  }
});
test('El jugador puede desbloquear el infinito en todos los mundos con compras legales', () => {
  const journal = new Journal(memoryStore());
  for (let map = 0; map < MAPS.length; map++) {
    assert.equal(journal.retry(map), null);
    let won = null;
    for (let i = 1; i <= 16 && !won; i++) won = play(map, 'planner', i, WAVES).victory;
    assert.ok(won, 'victoria en mapa ' + map);
    const g = new Game(map, won);
    assert.equal(g.phase, 'won');
    journal.save(g);
    const run = journal.retry(map);
    assert.ok(run.endless);
    fight(run);
    assert.equal(run.phase, 'build');
    assert.equal(run.n, WAVES + 2);
    journal.save(run);
    assert.equal(journal.worlds[map].best, WAVES + 1);
  }
  const restored = new Journal(journal.store);
  for (let map = 0; map < MAPS.length; map++) assert.equal(restored.load(map, 'endless').n, WAVES + 2);
});
test('Una derrota en infinito no borra el récord, la campaña o la formación de la victoria', () => {
  const store = memoryStore(),
    g = campaign();
  const journal = new Journal(store);
  journal.save(g);
  const victory = journal.load().save();
  g.enterEndless();
  journal.save(g);
  const secondCampaign = new Game(0);
  secondCampaign.place('rook', 0, 0);
  journal.save(secondCampaign);
  for (let i = 0; i < 60 && g.hp > 0; i++) {
    fight(g);
    journal.save(g);
  }
  assert.equal(g.phase, 'lost');
  const after = new Journal(store);
  assert.equal(after.worlds[0].best, g.n - 1);
  assert.equal(after.worlds[0].endless, null);
  assert.deepEqual(after.load(0, 'campaign').save(), secondCampaign.save());
  assert.deepEqual(after.worlds[0].victory, victory);
  const replay = after.retry(0);
  assert.equal(replay.n, WAVES + 1);
  assert.deepEqual(replay.save().towers, victory.towers);
  assert.equal(replay.gold, victory.gold + 85);
});
test('Una partida de la primera versión migra una sola vez', () => {
  const store = memoryStore(),
    old = new Game(1);
  old.n = 5;
  old.hp = 13;
  old.perks = ['coin'];
  store.write('gambito.v1.checkpoint', old.save());
  const journal = new Journal(store),
    g = journal.load();
  assert.equal(g.hp, 13);
  assert.equal(g.map, 1);
  assert.equal(g.n, 5);
  journal.save(new Game(2));
  assert.equal(new Journal(store).load().map, 2);
});

test('Una victoria clásica importada conserva el infinito, el récord y las coronas tras recargar', () => {
  const store = memoryStore();
  const game = new Game(1);
  game.place('bishop', 0, 1);
  const { goal, rerolls, ...snapshot } = game.save();
  const v1 = {
    ...snapshot,
    n: 15,
    crowned: true,
    kills: 182,
    hp: 14,
    escaped: 3,
    gold: 40,
    perks: ['tax', 'wind', 'steel', 'coin'],
  };
  store.write('gambito.v1.checkpoint', v1);
  const journal = new Journal(store);
  const g = journal.load();
  assert.equal(g.phase, 'won');
  assert.equal(g.goal, 15);
  assert.equal(journal.worlds[1].best, 15);
  assert.equal(journal.worlds[1].stars, 2);
  assert.equal(journal.retry(1).n, 16);
  assert.equal(g.enterEndless(), true);
  journal.save(g);
  const restore = new Journal(store);
  assert.equal(restore.load().n, 16);
  assert.equal(restore.load().gold, 125);
  assert.equal(restore.worlds[1].victory.crowned, true);
  assert.equal(restore.worlds[1].stars, 2);
  assert.deepEqual(restore.retry(1).save(), g.save());
});
test('Una campaña clásica a medias mantiene sus 15 oleadas y las piezas compradas', () => {
  const store = memoryStore();
  const game = new Game();
  game.place('knight', 2, 2);
  const { goal, rerolls, ...s } = game.save();
  const v2 = { ...s, n: 7, gold: 5, perks: ['tax', 'bond'] };
  store.write('gambitTD.v2.journal', { map: 0, slot: 'campaign', worlds: [{ campaign: v2 }] });
  const journal = new Journal(store);
  assert.equal(journal.load().n, 7);
  assert.equal(journal.load().goal, 15);
  assert.equal(journal.load().towers[0].type, 'knight');
  assert.equal(journal.worlds[0].victory, null);
  assert.equal(journal.load().enterEndless(), false);
});
test('Los puestos iniciales gratuitos de una partida sin empezar se retiran', () => {
  const { goal, rerolls, ...s } = new Game().save();
  const saved = {
    ...s,
    serial: 3,
    towers: [
      ['rook', 2, 2],
      ['bishop', 2, 4],
      ['knight', 3, 4],
    ].map(([type, x, y], i) => ({ id: i + 1, type, x, y, level: 1, spent: 0, priority: 0 })),
  };
  const g = new Game(0, saved);
  assert.equal(g.goal, WAVES);
  assert.equal(g.towers.length, 0);
  assert.equal(g.gold, 220);
});
