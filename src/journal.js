import { Game, MAPS, WAVES } from './game.js';

const key = 'gambitTD.v2.journal';
export const storage = {
  read(name) {
    try {
      return JSON.parse(localStorage.getItem(name));
    } catch {
      return null;
    }
  },
  write(name, value) {
    try {
      localStorage.setItem(name, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
};
function copySlot(save, map) {
  if (!save || save.map !== map) return null;
  try {
    return new Game(map, save).save();
  } catch {
    return null;
  }
}
function validNumber(x, defaultValue = 0) {
  return Number.isSafeInteger(x) && x >= 0 ? x : defaultValue;
}
export function medals(g) {
  return g.escaped === 0 ? 3 : g.hp >= 10 ? 2 : 1;
}

// A victory is durable. A later defeat in survival only clears that attempt.
// Keep campaigns and survival apart so a player can switch without losing a run.
export class Journal {
  constructor(store = storage) {
    this.store = store;
    this.persistent = true;
    const raw = store.read(key);
    this.worlds = MAPS.map((_, map) => {
      const row = raw?.worlds?.[map];
      const victory = copySlot(row?.victory, map);
      const campaign = copySlot(row?.campaign, map);
      const endless = copySlot(row?.endless, map);
      const unlocked = !!victory?.crowned;
      return {
        best: validNumber(row?.best),
        stars: Math.min(3, validNumber(row?.stars)),
        victory: unlocked ? victory : null,
        campaign: campaign?.n <= WAVES ? campaign : null,
        endless: unlocked && endless?.n > WAVES ? endless : null,
      };
    });
    this.map = Number.isInteger(raw?.map) && MAPS[raw.map] ? raw.map : 0;
    this.slot = raw?.slot === 'endless' ? 'endless' : 'campaign';
    if (!raw) {
      // Only migrate a v1 campaign if no v2 journal has been saved yet.
      const legacy = store.read('gambito.v1.checkpoint');
      if (legacy && Number.isInteger(legacy.map) && this.worlds[legacy.map]) {
        const campaign = copySlot(legacy, legacy.map);
        if (campaign && campaign.n <= WAVES) {
          this.map = legacy.map;
          this.worlds[this.map].campaign = campaign;
        }
      }
    }
  }
  save(g) {
    if (g.phase === 'fight') return;
    const slot = g.endless ? 'endless' : 'campaign';
    this.map = g.map;
    this.slot = slot;
    const info = this.worlds[this.map];
    if (g.phase === 'won') {
      info.victory = g.save();
      info.stars = Math.max(info.stars, medals(g));
    }
    info.best = Math.max(info.best, g.cleared);
    info[slot] = g.phase === 'lost' ? null : g.save();
    if (g.endless && info.campaign?.crowned) info.campaign = null;
    this.flush();
  }
  flush() {
    this.persistent = this.store.write(key, { map: this.map, slot: this.slot, worlds: this.worlds });
  }
  load(map = this.map, slot = this.slot) {
    const world = this.worlds[map];
    if (!world) return null;
    const s = world[slot];
    if (s) return new Game(map, s);
    if (slot === 'endless') return this.retry(map);
    return new Game(map);
  }
  retry(map) {
    const s = this.worlds[map]?.victory;
    if (!s) return null;
    const game = new Game(map, s);
    if (!game.enterEndless()) return null;
    return game;
  }
}
