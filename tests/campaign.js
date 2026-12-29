import assert from 'node:assert/strict';
import { Game, WAVES } from '../src/game.js';
import { fight, invest, seeded } from './arena.mjs';
export const run = fight;
export function campaign(stopBeforeFinal = false, map = 0) {
  const g = new Game(map, null, seeded(15915)),
    rand = seeded(4355);
  for (let n = 1; n <= WAVES; n++) {
    assert.equal(g.n, n);
    invest(g, 'planner', rand);
    assert.ok(g.gold >= 0);
    if (stopBeforeFinal && n === WAVES) return g;
    fight(g);
    if (g.phase === 'gift') {
      assert.equal(new Set(g.choices).size, 3);
      assert.equal(g.start(), false);
      assert.equal(g.choose('invalid'), false);
      const options = [
        'forge',
        'bond',
        'wind',
        'steel',
        'aim',
        'tax',
        'guard',
        'frost',
        'flame',
        'spear',
        'coin',
        'vigor',
      ];
      const chosen = options.find((id) => g.choices.includes(id));
      assert.ok(g.choose(chosen));
    }
  }
  return g;
}
