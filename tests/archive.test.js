import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { Journal } from '../src/journal.js';
import { combine, decode, encode, hasProgress, MAX_BYTES, readProgress } from '../src/archive.js';
import { fight, invest, seeded } from './arena.mjs';
import { campaign } from './campaign.js';

function memory() {
  const data = new Map();
  return {
    read(name) {
      return structuredClone(data.get(name));
    },
    write(name, value) {
      data.set(name, structuredClone(value));
      return true;
    },
  };
}
function opening(map = 0) {
  const g = new Game(map);
  const piece = g.place('rook', 0, 0);
  assert(piece);
  assert(g.upgrade(piece));
  return g;
}

test('Una copia puede transportar tres mundos, una victoria y un infinito sin copiar otros datos', () => {
  const store = memory();
  store.write('gambitTD.sound', { other: 'never-exported' });
  store.write('gambitTD.daily.1', { other: 'never-exported' });
  const book = new Journal(store);
  const won = campaign();
  book.save(won);
  won.enterEndless();
  book.save(won);
  book.save(opening(2));
  book.save(opening(1));
  const body = encode(book);
  assert.ok(body.length < MAX_BYTES);
  assert.doesNotMatch(body, /never-exported|beforeImport|daily/);
  const parsed = decode(body);
  assert.deepEqual(parsed, book.snapshot());
  assert.equal(parsed.map, 1);
  assert.ok(parsed.worlds[0].victory.crowned);
  assert.deepEqual(parsed.worlds[0].endless.towers, won.save().towers);
  const migrated = new Journal(memory());
  assert.equal(migrated.replace(combine(migrated, parsed, [0, 1, 2])), true);
  assert.deepEqual(migrated.snapshot(), parsed);
  assert.deepEqual(new Journal(migrated.store).snapshot(), parsed);
});

test('Importar un mundo conserva los demás, los récords, las coronas y los modos sin partida en la copia', () => {
  const store = memory();
  const here = new Journal(store);
  const won = campaign();
  here.save(won);
  won.enterEndless();
  const rand = seeded(9981);
  for (let n = 31; n <= 35; n++) {
    invest(won, 'planner', rand);
    fight(won);
    assert.equal(won.phase, 'build');
  }
  here.save(won);
  here.save(opening(1));
  const before = structuredClone(here.snapshot());
  const there = new Journal(memory());
  there.save(opening());
  there.save(opening(2));
  assert.equal(there.worlds.some(hasProgress), true);
  const imported = decode(encode(there));
  assert.equal(here.replace(combine(here, imported, [0])), true);
  const now = new Journal(store);
  assert.equal(now.map, 0);
  assert.equal(now.slot, 'campaign');
  assert.equal(now.worlds[0].campaign.gold, 72);
  assert.equal(now.worlds[0].endless.n, 36);
  assert.equal(now.worlds[0].best, 35);
  assert.equal(now.worlds[0].stars, before.worlds[0].stars);
  assert.deepEqual(now.worlds.slice(1), before.worlds.slice(1));
  assert.deepEqual(readProgress(now.beforeImport), before);
  now.save(opening(2));
  assert.deepEqual(new Journal(store).beforeImport, before);
  assert.equal(JSON.parse(encode(now)).progress.beforeImport, undefined);
  assert.throws(() => combine(here, imported, [1, 7]));
});

test('Un archivo truncado, de otra versión o con una posición imposible nunca borra la defensa', () => {
  const book = new Journal(memory());
  book.save(opening());
  const file = encode(book);
  for (const raw of ['', 'not json', file.slice(0, -8), '{}', 'x'.repeat(MAX_BYTES + 1)])
    assert.throws(() => decode(raw));
  for (const mutate of [
    (data) => {
      data.version = 100;
    },
    (data) => {
      data.progress.map = 8;
    },
    (data) => {
      data.progress.worlds.pop();
    },
    (data, row) => {
      row.stars = 2;
    },
    (data, row, s) => {
      row.victory = s;
    },
    (data, row, s) => {
      row.endless = s;
    },
    (data, row, s) => {
      s.towers[0].y = 1;
    },
    (data, row, s) => {
      s.towers.push(s.towers[0]);
    },
    (data, row, s) => {
      s.gold = '220';
    },
    (data, row, s) => {
      s.hp = -1;
    },
    (data, row, s) => {
      s.perks = [['tax']];
    },
    (data, row, s) => {
      s.perks = ['<div>'];
    },
    (data, row, s) => {
      s.towers[0].type = 'queen<script>';
    },
    (data, row, s) => {
      s.n = 100001;
    },
  ]) {
    const data = JSON.parse(file),
      row = data.progress.worlds[0];
    mutate(data, row, row.campaign);
    assert.throws(() => decode(JSON.stringify(data)));
    assert.equal(encode(book), file);
  }
  const withExtras = JSON.parse(file);
  withExtras.progress.worlds[0].campaign.towers[0].extra = 'unused';
  withExtras.progress.worlds[0].other = 'unused';
  assert.doesNotMatch(JSON.stringify(decode(JSON.stringify(withExtras))), /unused/);
});

test('Un fallo del almacenamiento deja tanto la partida como la copia anterior intactas', () => {
  const store = memory();
  const book = new Journal(store);
  book.save(opening(1));
  const before = encode(book);
  const next = new Journal(memory());
  next.save(opening(2));
  store.write = () => false;
  assert.equal(book.replace(combine(book, decode(encode(next)), [2])), false);
  assert.equal(encode(book), before);
  assert.equal(encode(new Journal(store)), before);
  assert.equal(book.beforeImport, null);
});

test('La exportación entre oleadas también respeta las campañas clásicas y las elecciones pendientes', () => {
  const book = new Journal(memory());
  const s = opening().save();
  delete s.goal;
  delete s.rerolls;
  s.n = 4;
  s.choices = ['aim', 'spear', 'bond'];
  book.save(new Game(0, s));
  const next = new Journal(memory());
  next.replace(decode(encode(book)));
  const g = next.load();
  assert.equal(g.goal, 15);
  assert.equal(g.phase, 'gift');
  assert(g.choose('spear'));
});
