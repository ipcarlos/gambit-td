import assert from 'node:assert/strict';
import { Game, WAVES } from '../src/game.js';

const step = 1 / 60;
export function run(g) {
  assert.ok(g.start());
  for (let i = 0; g.phase === 'fight' && i < 6000; i++) {
    g.tick(step);
    if (g.units.some((e) => e.d > g.path.length - 4)) g.freeze();
  }
  assert.notEqual(g.phase, 'fight', 'wave must finish');
}
export function campaign(stopBeforeFinal = false) {
  // Picking the same three random indices makes the relic draft reproducible.
  const draws = [0.72, 0.1, 0.25, 0.8, 0.2, 0.1, 0.72, 0.15, 0.45, 0, 0.32, 0.6];
  const g = new Game(0, null, () => draws.shift());
  const plan = [
    [['queen', 3, 4]],
    [],
    [[3, 4]],
    [[3, 5]],
    [['bishop', 2, 4]],
    [[3, 5]],
    [],
    [[3, 4]],
    [
      [2, 4],
      ['rook', 2, 5],
    ],
    [
      [2, 4],
      [2, 5],
    ],
    [['queen', 1, 2]],
    [[1, 2]],
    [[1, 2]],
    [['queen', 3, 2]],
    [
      [2, 5],
      [3, 2],
    ],
  ];
  const gifts = ['aim', 'bond', 'forge', 'steel'];
  for (let i = 1; i <= WAVES; i++) {
    assert.equal(g.n, i);
    for (const move of plan[i - 1]) {
      if (move.length === 3) assert.ok(g.place(...move));
      else assert.ok(g.upgrade(g.at(...move)));
      assert.ok(g.gold >= 0);
    }
    if (i === WAVES && stopBeforeFinal) return g;
    run(g);
    if (g.phase === 'gift') {
      assert.equal(new Set(g.choices).size, 3);
      assert.equal(g.start(), false);
      assert.equal(g.choose('invalid'), false);
      const gift = gifts.shift();
      assert.ok(g.choices.includes(gift), JSON.stringify({ gift, choices: g.choices }));
      assert.ok(g.choose(gift));
    }
  }
  return g;
}
