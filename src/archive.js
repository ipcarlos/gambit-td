import { MAPS, Game } from './game.js';
import { medals } from './journal.js';

export const MAX_BYTES = 1024 * 1024;
const format = 'Gambit TD';
const version = 1;

export function hasCampaign(row) {
  const c = row.campaign;
  return !!(c && (c.n > 1 || c.gold !== 220 || c.towers.length));
}
export function hasProgress(row) {
  return !!(row && (hasCampaign(row) || row.victory || row.endless || row.best || row.stars));
}

// Only the three worlds travel. Never include a previous backup, browser
// settings, a daily puzzle, URLs or the contents of other storage keys.
export function encode(journal) {
  return JSON.stringify({ game: format, version, progress: journal.snapshot() });
}

function check(valid) {
  if (!valid) throw Error('Copia de partida no válida');
}
function checkpoint(s, map, slot) {
  if (s === null) return null;
  check(s && s.map === map && s.n <= 100000 && s.gold <= 100000000 && s.serial < 100000000);
  check(Array.isArray(s.towers) && s.towers.length <= 64);
  check(
    [s.choices, s.perks].every(
      (items) => Array.isArray(items) && items.length <= 12 && items.every((k) => typeof k === 'string'),
    ),
  );
  check(s.crowned === undefined || s.crowned === true);
  // Construct all derived state again. Game validates the route, occupancy,
  // levels, relics, health, pending draft and classic 15-wave saves.
  const g = new Game(map, s);
  check(g.endless === (slot === 'endless'));
  check(slot !== 'victory' || g.phase === 'won');
  return g.save();
}

export function readProgress(data) {
  check(data && Number.isInteger(data.map) && !!MAPS[data.map]);
  check(['campaign', 'endless'].includes(data.slot));
  check(Array.isArray(data.worlds) && data.worlds.length === MAPS.length);
  const worlds = data.worlds.map((row, i) => {
    check(row && Number.isSafeInteger(row.best) && row.best >= 0 && row.best <= 100000);
    check([0, 1, 2, 3].includes(row.stars));
    const campaign = checkpoint(row.campaign, i, 'campaign');
    const victory = checkpoint(row.victory, i, 'victory');
    const endless = checkpoint(row.endless, i, 'endless');
    check(!(endless || campaign?.crowned || row.stars) || victory);
    const stars = Math.max(row.stars, victory ? medals(victory) : 0);
    const best = Math.max(row.best, victory?.goal || 0, (endless?.n || 1) - 1, (campaign?.n || 1) - 1);
    return { best, stars, campaign, victory, endless };
  });
  return { map: data.map, slot: data.slot, worlds };
}

export function decode(text) {
  check(typeof text === 'string' && text.length <= MAX_BYTES);
  const data = JSON.parse(text);
  check(data?.game === format && data.version === version);
  return readProgress(data.progress);
}

// Preserve an unrelated campaign or endless run if the selected world
// contains only the other mode. Records and earned crowns never go down.
export function combine(current, incoming, maps) {
  const selected = new Set(maps.filter((i) => Number.isInteger(i) && hasProgress(incoming.worlds[i])));
  check(selected.size);
  const worlds = current.worlds.map((row, i) => {
    if (!selected.has(i)) return { ...row };
    const copy = incoming.worlds[i];
    return {
      campaign: hasCampaign(copy) ? copy.campaign : row.campaign,
      endless: copy.endless ?? row.endless,
      victory: copy.victory ?? row.victory,
      best: Math.max(row.best, copy.best),
      stars: Math.max(row.stars, copy.stars),
    };
  });
  const map = selected.has(incoming.map) ? incoming.map : [...selected][0];
  const row = incoming.worlds[map];
  const slot =
    row.endless && (!hasCampaign(row) || (incoming.map === map && incoming.slot === 'endless'))
      ? 'endless'
      : 'campaign';
  return { map, slot, worlds };
}
