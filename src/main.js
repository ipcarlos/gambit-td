import { Game, KEYS, TYPES, GIFTS, PAIRS, MAPS, WAVES, FOES, sees, links, inside, wave } from './game.js';
import { Online } from './online.js';
import { DailyRecord, today } from './daily.js';
import { Journal, storage } from './journal.js';
import { Backups } from './backups.js';
import { anchor } from './popover.js';
import { Stage } from './scene.js';
import { wordmark, sprite, illustration } from './iconography.js';
import { AudioFX } from './audio.js';
import { $, icon, cardHTML, modalHTML, inspector, hintHTML } from './ui.js';

import { isBook, compareRank } from './handbook.js';
import { piecesOfConfetti } from './ceremony.js';
import * as fx from './motion.js';
import { relicIcon, portrait, towerTip, performanceLine } from './ui.js';
const tray = $('#relicTray');
const undo = $('#undo'),
  survey = $('#survey');
let surveying = false;
survey.innerHTML = icon('target') + '<span>Cobertura</span>';
undo.className = 'quiet';
undo.innerHTML = icon('reload') + '<span>Deshacer</span>';
undo.setAttribute('aria-label', 'Deshacer el último cambio');
const journal = new Journal();
const backups = new Backups(journal);
const audio = new AudioFX(!!storage.read('gambito.v1.muted'), storage.read('gambitTD.sound'));
let game = journal.load();
let daily = new DailyRecord(storage);
let returnGame = null;
if (daily.active) {
  returnGame = { game, speed: 1 };
  game = daily.load();
}
let nextMap = game.map;
let build = null,
  chosen = null,
  cell = null,
  speed = 1,
  mode = '',
  cardHover = '',
  drag = null;
let panelKey = '',
  hintKey = '',
  resumeFocus = null,
  lastAction = '',
  timer;
let touchCell = null;
const canvas = $('#scene'),
  hand = $('#hand'),
  hint = $('#hint'),
  panel = $('#panel'),
  action = $('#action');
const modal = $('#modal'),
  shade = $('#shade');
document.querySelector('#game').insertAdjacentHTML('afterbegin', sprite);
$('#wordmark').innerHTML = wordmark;
document.querySelectorAll('[data-paint]').forEach((x) => (x.outerHTML = illustration(x.dataset.paint)));
$('#pause').innerHTML = icon('pause');
hand.innerHTML = cardHTML;
const cards = Array.from(hand.children);
let stage;
try {
  stage = new Stage(canvas, $('#frame'), game);
} catch (error) {
  $('#arrival')?.remove();
  shade.hidden = false;
  modal.innerHTML =
    '<h2 id="modal-heading">No se pudo iniciar el tablero</h2><p>Gambit TD necesita WebGL 2. Prueba con la aceleración gráfica activada o con otro navegador.</p><button class="primary">Reintentar</button>';
  modal.querySelector('button').onclick = () => location.reload();
  throw error;
}
stage.motion = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.12 : 1;
const net = new Online({
  reset,
  ping: (cell) => stage.ping(cell),
  sync(next, fresh, changed, pace) {
    speed = pace;
    if (fresh) {
      show('');
      setSurvey(false);
      game = next;
      bosses.replaceChildren();
      bossNodes.clear();
      stage.setup(game);
      layoutPreview();
      fx.replaceWorld();
      $('#pause').innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M4 5h16M4 12h16M4 19h16"/></svg>';
      $('#pause').title = 'Sala online';
      $('#pause').setAttribute('aria-label', 'Sala online');
    }
    if (changed && mode) show('');
    if (changed || (chosen && (!game.towers.includes(chosen) || chosen.owner !== net.room.me))) reset();
    processEvents();
    refreshHud();
    refreshSurvey();
  },
});
const persist = () => {
  if (net.active) return;
  const book = game.challenge ? daily : journal;
  const first = book.persistent;
  book.save(game);
  if (first && !book.persistent)
    notice('Guardado local no disponible. El progreso durará hasta cerrar esta pestaña.');
};
const soundIcon = () => {
  $('#audio').innerHTML = icon(audio.muted ? 'muted' : 'audio');
  $('#audio').title = audio.muted ? 'Activar sonido' : 'Silenciar';
  $('#audio').setAttribute('aria-label', $('#audio').title);
};
soundIcon();
function toggleAudio() {
  audio.toggle();
  soundIcon();
  storage.write('gambito.v1.muted', audio.muted);
  const mute = modal.querySelector('[data-cmd=mute]');
  if (mute) {
    mute.innerHTML = icon(audio.muted ? 'muted' : 'audio');
    mute.title = $('#audio').title;
    mute.setAttribute('aria-label', mute.title);
    mute.setAttribute('aria-pressed', String(audio.muted));
    mute.closest('.mixer').classList.toggle('muted-mix', audio.muted);
  }
}
modal.addEventListener('input', (ev) => {
  const slider = ev.target.closest('input[data-level]');
  if (!slider) return;
  if (audio.muted && +slider.value > 0) toggleAudio();
  audio.setLevel(slider.dataset.level, +slider.value);
  slider.style.setProperty('--amount', slider.value + '%');
  slider.nextElementSibling.textContent = slider.value + ' %';
  storage.write('gambitTD.sound', audio.levels);
});
modal.addEventListener('change', (ev) => {
  if (ev.target.dataset.level === 'effects') audio.play('place', { t: { type: 'rook', links: new Set() } });
});
function number(id, value) {
  const node = $(id);
  if (node.textContent !== String(value)) {
    node.textContent = value;
    fx.pulse(node, 1.18);
  }
}
function notice(msg) {
  const box = $('#announcer');
  clearTimeout(timer);
  box.replaceChildren();
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  box.append(t);
  timer = setTimeout(() => box.replaceChildren(), 2460);
}
let previewSignature = '';
const mobileInfo = $('#previewWave');
const bosses = $('#royals');
const bossNodes = new Map();
function royalGuard() {
  const leaders = game.phase === 'fight' ? game.units.filter((e) => FOES[e.type].boss && e.hp > 0) : [];
  const visible = !!leaders.length;
  fx.appear(bosses, visible, { y: -6, duration: 185 });
  document.body.classList.toggle('boss-present', visible);
  if (!visible) return;
  for (const [id, n] of bossNodes)
    if (!leaders.some((e) => e.id === id)) {
      n.row.remove();
      bossNodes.delete(id);
    }
  for (const e of leaders) {
    let el = bossNodes.get(e.id);
    if (!el) {
      const row = document.createElement('div');
      row.className = 'boss-meter';
      row.dataset.enemy = e.type;
      row.setAttribute('role', 'meter');
      row.setAttribute('aria-valuemin', '0');
      row.setAttribute('aria-valuemax', '100');
      row.setAttribute('aria-label', FOES[e.type].name);
      row.innerHTML = portrait(e.type) + '<span></span><b></b><i class="life-line"><i></i></i>';
      bosses.append(row);
      el = {
        row,
        bar: row.querySelector('.life-line i'),
        tag: row.querySelector('span'),
        count: row.querySelector('b'),
      };
      bossNodes.set(e.id, el);
      fx.phase(row);
    }
    const pct = Math.ceil((100 * e.hp) / e.max);
    const alert =
      game.frozen > 0 ? 'Congelado' : e.warning > 0 ? '¡Va a correr!' : e.dash > 0 ? '¡Carga!' : '';
    const name = game.frozen > 0 && e.type === 'empress' ? 'Congelada' : alert || FOES[e.type].name;
    if (el.tag.textContent !== name) el.tag.textContent = name;
    el.row.classList.toggle('charging', !!alert && game.frozen <= 0);
    el.row.classList.toggle('iced', game.frozen > 0);
    if (el.percent !== pct) {
      el.row.setAttribute('aria-valuenow', String(pct));
      el.bar.style.transform = 'scaleX(' + pct / 100 + ')';
      el.count.textContent = pct + ' %';
      el.percent = pct;
    }
  }
}
// Keep the path free at small heights. Anchor the preview between the actual
// projection of the front rim and the hand, including the raised chessmen.
function layoutPreview() {
  const bottom = parseFloat(document.body.style.getPropertyValue('--boardEnd'));
  const top = hand.getBoundingClientRect().top - parseFloat(getComputedStyle(cards[0]).height) * 0.09;
  const gap = top - bottom - 18;
  const narrow = matchMedia('(max-width:730px) and (orientation:portrait),(max-aspect-ratio:4/5)').matches;
  const roomy = gap >= 72;
  document.body.classList.toggle(
    'tight-build',
    narrow && top - bottom - 18 - parseFloat(getComputedStyle(cards[0]).height) * 0.23 < 105,
  );
  document.body.style.setProperty('--handTop', hand.getBoundingClientRect().top + 'px');
  mobileInfo.dataset.size = !narrow || gap < 39 ? 'none' : roomy ? 'full' : 'short';
  mobileInfo.style.top = (top + bottom + 12) * 0.5 + 'px';
  bosses.classList.toggle('below', narrow && gap >= 40);
  bosses.classList.toggle('squeeze', narrow && gap < 40);
  bosses.style.setProperty('--below', mobileInfo.style.top);
}
function wavePreview(combat) {
  if (mobileInfo.dataset.size === 'none') return;
  const order = combat ? [...game.queue, ...game.units.map((e) => e.type)] : game.schedule();
  const key = [game.map, game.goal, game.n, combat, order.length].join();
  if (previewSignature === key) return;
  previewSignature = key;
  const title =
    game.challenge?.name ??
    (game.endless ? game.incoming.title : combat ? 'En combate' : MAPS[game.map].name);
  const counts = new Map();
  for (const kind of order) counts.set(kind, 1 + (counts.get(kind) || 0));
  const summary = Array.from(counts, ([id, num]) => FOES[id].name + ' × ' + num).join(' · ');
  const units = Array.from(
    counts,
    ([id, num]) => `<span class="troop" title="${FOES[id].name}">${portrait(id)}${num}</span>`,
  ).join('');
  mobileInfo.setAttribute('aria-label', title + '. ' + summary + '. Ver oleada');
  mobileInfo.innerHTML =
    '<b>' +
    title +
    '</b><span class="wave-line">' +
    (combat ? 'Quedan ' + order.length + ' de ' + game.count + ' enemigos' : units) +
    '</span>';
}
function refreshHud() {
  audio.setScene(game.map, game.phase, game.endless, mode);
  royalGuard();
  number('#hp', game.hp);
  number('#gold', game.gold);
  const dailyMode = !!game.challenge;
  document.body.classList.toggle('daily', dailyMode);
  if ($('.waveLabel').textContent !== (dailyMode ? 'Reto' : 'Oleada'))
    $('.waveLabel').textContent = dailyMode ? 'Reto' : 'Oleada';
  number('#waveNo', dailyMode ? 'diario' : game.n);
  if ($('#worldName').textContent !== MAPS[game.map].name) $('#worldName').textContent = MAPS[game.map].name;
  document.body.classList.toggle('endless', game.endless);
  const goalLabel = dailyMode ? '' : game.endless ? ' / ∞' : ' / ' + game.goal;
  if ($('#wave small').textContent !== goalLabel) $('#wave small').textContent = goalLabel;
  $('#wave').title = game.endless
    ? 'Infinito · ' + game.incoming.title + ' · Ver enemigos'
    : 'Explorar la oleada';
  number('#pairs', game.active.size);
  $('#pairs').classList.toggle('active', game.active.size > 0);
  if ($('#speed').textContent !== speed + '×') $('#speed').textContent = speed + '×';
  const combat = game.phase === 'fight';
  document.body.classList.toggle('combat', combat);
  const a =
    net.active && net.readonly
      ? 'Espectador'
      : net.active && !combat
        ? net.room.players[net.room.me].ready
          ? 'Cancelar'
          : '¡Listo!'
        : dailyMode
          ? combat
            ? 'Recolocar'
            : 'Probar defensa'
          : combat
            ? game.frozen > 0
              ? 'Hielo · ' + Math.ceil(game.frozen) + ' s'
              : game.spell
                ? 'Congelar'
                : 'Hielo usado'
            : 'Iniciar oleada';
  if (a !== lastAction) {
    action.innerHTML = icon(combat ? (dailyMode ? 'reload' : 'frost') : 'play') + a;
    action.classList.toggle('ice', combat && !dailyMode);
    action.classList.toggle('rewind', combat && dailyMode);
    action.title = dailyMode
      ? combat
        ? 'Reiniciar el intento con estas piezas'
        : 'Probar tu formación'
      : combat
        ? 'Detiene a los enemigos una vez por oleada (Espacio)'
        : 'Iniciar oleada (Espacio)';
    if (lastAction && !lastAction.startsWith('Hielo ·')) fx.phase(action);
    lastAction = a;
  }
  action.disabled = combat && !game.spell && !dailyMode;
  if (net.active) {
    action.disabled ||= net.readonly;
    action.title = a;
  }
  hand.inert = !!mode || (dailyMode && combat) || !!(net.active && net.readonly);
  if (combat)
    $('#progress span').style.width = 100 * (1 - (game.queue.length + game.units.length) / game.count) + '%';
  for (const [i, card] of cards.entries()) {
    const type = KEYS[i],
      active = build?.type === type && !build.id;
    card.classList.toggle('poor', game.gold < TYPES[type].cost);
    card.classList.toggle('selected', active);
    card.setAttribute('aria-pressed', String(active));
  }
  refreshPanel();
  fx.appear(mobileInfo, !build && !chosen, { duration: 135 });
  fx.appear(undo, game.phase === 'build' && game.snapshots.length > 0 && !chosen && !build);
  if (game.phase !== 'build' || !game.towers.length) {
    if (surveying) setSurvey(false);
  }
  fx.appear(survey, game.phase === 'build' && !!game.towers.length && !chosen && (!build || surveying));
  renderTray();
  wavePreview(combat);
  if (cardHover && !mode) preview();
  if (cell && !build && !chosen) updatePerformance(hint, game.at(cell.x, cell.y));
}
function setSurvey(active) {
  surveying = active && game.phase === 'build' && game.towers.length > 0;
  survey.setAttribute('aria-pressed', String(surveying));
  if (!surveying) {
    survey.querySelector('span').textContent = 'Cobertura';
    survey.setAttribute('aria-label', 'Ver la cobertura del camino');
    stage.setSurvey(null);
  }
}
function refreshSurvey() {
  if (!surveying) return;
  if (game.phase !== 'build' || game.towers.length === 0) {
    setSurvey(false);
    return;
  }
  const p = build && cell && game.free(cell.x, cell.y) ? { ...cell, type: build.type, id: build.id } : null;
  const data = game.coverage(p);
  stage.setSurvey(data);
  survey.querySelector('span').textContent = data.covered + ' / ' + data.cells.length;
  survey.setAttribute(
    'aria-label',
    'Cubres ' + data.covered + ' de ' + data.cells.length + ' casillas. Ocultar cobertura',
  );
}
function renderTray() {
  const key = game.perks.join('-');
  if (tray.dataset.key === key) return;
  tray.dataset.key = key;
  tray.innerHTML = game.perks
    .map(
      (id) =>
        `<button data-cmd="gifts" data-owned="${id}" aria-label="${GIFTS[id].name}. ${GIFTS[id].info}">${relicIcon(id)}<span class="relic-detail"><b>${GIFTS[id].name}</b>${GIFTS[id].info}</span></button>`,
    )
    .join('');
  fx.appear(tray, game.perks.length > 0, { y: -7 });
}
function refreshPanel() {
  fx.appear(panel, !!chosen);
  if (!chosen) {
    panelKey = '';
    return;
  }
  const hash = [chosen.id, chosen.level, chosen.priority, game.gold >= game.cost(chosen), game.phase].join(
    ':',
  );
  if (panelKey !== hash) {
    const wasOpen = !!panelKey;
    panel.dataset.piece = chosen.type;
    panel.innerHTML = '<div class="panel-scroll">' + inspector(game, chosen) + '</div>';
    if (wasOpen && panelKey.split(':')[0] !== String(chosen.id)) fx.phase(panel.querySelector('.pc-info'));
    panelKey = hash;
    anchor(panel, stage.pieceBox(chosen), hand, $('.hud'));
  }
  updatePerformance(panel, chosen);
}
function updatePerformance(node, piece) {
  if (!piece || game.phase !== 'fight' || node.hidden) return;
  const info = node.querySelector('.performance');
  if (!info) return;
  const label = performanceLine(game, piece);
  if (info.textContent !== label) info.textContent = label;
}
function preview() {
  stage.preview(cell, build, chosen);
  refreshSurvey();
  const actor = !build && !cardHover && cell && game.at(cell.x, cell.y);
  const type = build?.type || cardHover || actor?.type;
  canvas.style.cursor = cell
    ? build
      ? game.free(cell.x, cell.y)
        ? 'copy'
        : 'not-allowed'
      : game.at(cell.x, cell.y)
        ? 'pointer'
        : 'default'
    : 'default';
  const visible = !!type && !chosen && !mode;
  fx.appear(hint, visible, { duration: 148, y: 7 });
  if (!visible) {
    hintKey = '';
    return;
  }
  const free = build && cell && game.free(cell.x, cell.y);
  const probe = free ? { x: cell.x, y: cell.y, id: build.id, type } : null;
  const keys = probe ? [...new Set(links(game.towers, probe).map((i) => i.k))] : [];
  const coverage = probe ? game.path.filter((p) => sees(probe, p.x, p.y)).length : undefined;
  hint.classList.toggle('right', !!cell && cell.x < 4);
  hint.classList.toggle('south', !!cell && cell.y >= 4);
  const hash = [
    type,
    actor?.id,
    actor?.level,
    !!build,
    !!build?.id,
    ...keys,
    !!touchCell,
    coverage,
    Math.min(game.gold, TYPES[type].cost),
  ].join(':');
  if (hintKey === hash) return;
  const previous = hintKey;
  hintKey = hash;
  hint.dataset.piece = type;
  hint.classList.toggle('hover-tip', !build && !actor);
  hint.classList.toggle('field-tip', !!actor);
  hint.classList.toggle('targeting', !!probe);
  hint.innerHTML = actor
    ? towerTip(game, actor)
    : hintHTML(
        type,
        !!build,
        !!build?.id,
        keys,
        coverage,
        game.gold,
        !!touchCell,
        build?.id ? build : game.stats({ type }),
      );
  if (actor) anchor(hint, stage.pieceBox(actor), hand, $('.hud'));
  else {
    delete hint.dataset.side;
    delete hint.dataset.pack;
  }
  if (!build && !actor) {
    const r = cards[KEYS.indexOf(type)].getBoundingClientRect();
    hint.style.setProperty('--tip-x', r.x + r.width / 2 + 'px');
    hint.style.setProperty(
      '--tip-y',
      innerHeight - hand.getBoundingClientRect().top + r.height * 0.33 + 23 + 'px',
    );
    if (previous && previous.split(':')[0] !== type) fx.phase(hint.querySelector('.pc-info'));
  }
}
function reset() {
  build = null;
  chosen = null;
  cell = null;
  touchCell = null;
  drag = null;
  cardHover = '';
  stage.clearPreview();
  preview();
  refreshHud();
}
let returnToPause = false;
function show(next) {
  if (net.active && ['pause', 'maps'].includes(next)) return net.open();
  if (next !== 'backups') backups.clear();
  if (!game.challenge && next === 'maps' && daily.quest.day !== today()) daily = new DailyRecord(storage);
  if (game.challenge && next === 'maps') next = 'brief';
  const prior = mode;
  if (!prior && next) {
    resumeFocus = document.activeElement;
    cardHover = '';
    drag = null;
    if (!build) fx.appear(hint, false);
  }
  if (prior === 'pause' && (isBook(next) || next === 'maps')) returnToPause = true;
  if (!next || next === 'pause') returnToPause = false;
  mode = next;
  audio.setScene(game.map, game.phase, game.endless, mode);
  $('#game').classList.toggle('in-dialog', !!mode);
  for (const el of [canvas, $('header'), $('footer'), hint, panel, tray, $('#planning'), mobileInfo])
    el.inert = !!mode;
  hand.inert = !!mode || !!(game.challenge && game.phase === 'fight');
  if (mode) {
    modal.classList.toggle('compact', ['pause', 'confirm', 'confirmEndless'].includes(mode));
    shade.querySelector('.confetti')?.remove();
    if (mode === 'won' && !fx.reduced()) shade.insertAdjacentHTML('afterbegin', piecesOfConfetti());
    modal.dataset.screen = mode;
    shade.dataset.screen = mode;
    modal.innerHTML = modalHTML(game, mode, journal, nextMap, audio, daily, backups);
    if (mode === 'backups') backups.bind(modal, () => show('backups'));
    modal.scrollTop = 0;
  }
  fx.reveal(shade, modal, prior, mode);
  if (mode) modal.focus({ preventScroll: true });
  else {
    resumeFocus?.focus?.({ preventScroll: true });
    resumeFocus = null;
    preview();
  }
}
function close() {
  if (!mode) {
    reset();
    return;
  }
  if (mode === 'backups') {
    if (backups.preview) command('backups');
    else show('pause');
    return;
  }
  if (mode === 'brief' && !game.challenge) {
    show('maps');
    return;
  }
  if (mode === 'confirm') {
    show('maps');
    return;
  }
  if (returnToPause && mode !== 'pause') {
    show('pause');
    return;
  }
  if (!game.mutable && game.phase !== 'fight') {
    if (mode !== game.phase) show(game.phase);
    return;
  }
  show('');
}
function switchGame(next, pace = 1) {
  if (!next) return;
  setSurvey(false);
  game = next;
  bossNodes.clear();
  bosses.replaceChildren();
  speed = pace;
  stage.setup(game);
  layoutPreview();
  stage.draw(0);
  fx.replaceWorld();
  show('');
  reset();
  persist();
  if (!game.mutable && game.phase !== 'fight') show(game.phase);
  else if (game.challenge) notice('Reto diario · ' + game.challenge.name);
  else if (game.phase === 'fight') show('pause');
  else notice(game.endless ? '∞  ' + game.incoming.title + ' · Oleada ' + game.n : MAPS[game.map].name);
  processEvents();
}
function select(type) {
  if (net.active && net.readonly) return;
  if (net.active && net.intent) {
    net.intent = '';
    net.renderBar();
  }
  if (mode || !game.mutable) return;
  if (build?.type === type && !build.id) {
    reset();
    return;
  }
  if (game.gold < TYPES[type].cost) {
    notice('Te faltan ' + (TYPES[type].cost - game.gold) + ' de oro.');
    return;
  }
  chosen = null;
  cell = null;
  touchCell = null;
  build = { type };
  cardHover = '';
  refreshHud();
  preview();
}
function processEvents() {
  if (!game.events.length) return;
  const events = game.events.splice(0);
  if (events.some((ev) => ev.type === 'place' || ev.type === 'upgrade')) stage.sync();
  for (const ev of events) {
    const { type, t, e } = ev;
    stage.event(ev);
    audio.play(type, ev);
    if (type === 'place' && t.links.size)
      notice('¡Sinergia! ' + [...t.links].map((k) => PAIRS[k].name).join(' · '));
    if (type === 'spawn' && FOES[e.type].boss) {
      clearTimeout(timer);
      const announce = $('#announcer');
      announce.innerHTML =
        '<span class="boss-notice">' + FOES[e.type].name + ' ha entrado en el tablero.</span>';
    }
    if (type === 'leak' && game.challenge) game.lastEscape = e.type;
    if (type === 'leak' || type === 'freeze') {
      const flash = $('#flash');
      flash.className = '';
      void flash.offsetWidth;
      flash.className = type === 'leak' ? 'hurt' : 'frost';
    }
    if (type === 'finish') {
      reset();
      persist();
      if (game.phase === 'gift') show('gift');
      else if (game.endless) notice('+' + ev.bonus + ' de oro · ' + game.incoming.title + ' · ' + game.n);
      else notice('Oleada superada · +' + ev.bonus + ' de oro');
    }
    if (type === 'lost' || type === 'won') {
      persist();
      reset();
      show(type);
    }
  }
  if (events.every((ev) => ev.type === 'hit')) royalGuard();
  else refreshHud();
}
function play() {
  if (net.active && !mode) {
    if (!net.readonly) net.send(game.phase === 'fight' ? 'freeze' : 'ready');
    return;
  }
  if (mode) return;
  if (game.phase === 'fight') {
    if (game.challenge) {
      command('replay');
      return;
    }
    if (!game.freeze() && game.spell) notice('Espera a que llegue el primer enemigo.');
  } else {
    if (!game.towers.length) {
      notice('Elige una pieza y colócala en el tablero.');
      fx.deal(cards, 48);
      return;
    }
    reset();
    if (game.challenge) daily.attempts++;
    persist();
    game.start();
  }
  processEvents();
}
function cycleSpeed() {
  if (net.active) {
    if (net.room.mode === 'duel' || net.readonly) return net.note('Velocidad fija en duelo · 2×');
    net.note(
      'Tu voto · ' + ((net.room.players[net.room.me].pace % 3) + 1) + '×. Se aplica el menor de los dos.',
    );
    return net.send('pace');
  }
  speed = speed === 3 ? 1 : speed + 1;
  refreshHud();
}
function pick(p, repeat = false) {
  if (mode || !game.mutable) return;
  if (!p) {
    reset();
    return;
  }
  cell = p;
  const t = game.at(p.x, p.y);
  if (net.active && net.pick(p, t)) return;
  if (build) {
    if (!game.free(p.x, p.y)) {
      if (build === t) {
        reset();
        return;
      }
      notice(t ? 'Esa casilla ya está ocupada.' : 'El camino debe quedar libre.');
      return;
    }
    const type = build.type;
    const wasMove = !!build.id;
    if (net.active) {
      net.send(wasMove ? 'move' : 'place', { x: p.x, y: p.y, kind: type, id: build.id });
      reset();
      return;
    }
    const ok = wasMove ? game.move(build, p.x, p.y) : game.place(type, p.x, p.y);
    if (!ok) {
      notice('No hay oro suficiente.');
      return;
    }
    processEvents();
    reset();
    persist();
    if (repeat && !wasMove && game.gold >= TYPES[type].cost) select(type);
  } else if (t) {
    if (chosen === t) {
      reset();
      return;
    }
    chosen = t;
    cardHover = '';
    refreshHud();
    preview();
    audio.play('tap');
  } else {
    reset();
  }
}
function command(cmd) {
  if (net.active) {
    if (['sell', 'upgrade', 'priority'].includes(cmd)) {
      if (chosen && !mode && !net.readonly) net.send(cmd, { id: chosen.id });
      return;
    }
    if (
      !['survey', 'guide', 'wave', 'pieces', 'gifts', 'pairs', 'maps', 'pause', 'move', 'close'].includes(cmd)
    )
      return;
  }
  if (cmd === 'backups' && !game.challenge && ['pause', 'backups'].includes(mode)) {
    backups.clear();
    show('backups');
    return;
  }
  if (mode === 'backups' && cmd !== 'close') {
    const restored = backups.act(cmd);
    if (restored) {
      switchGame(restored);
      if (game.mutable) notice('Partida recuperada · ' + MAPS[game.map].name);
    }
    return;
  }
  if (cmd === 'survey' && !mode && game.phase === 'build') {
    if (!game.towers.length) {
      notice('Coloca una pieza para ver la cobertura.');
      return;
    }
    setSurvey(!surveying);
    refreshSurvey();
    refreshHud();
    if (surveying) notice('Cada cifra indica cuántas piezas alcanzan esa casilla.');
    else {
      clearTimeout(timer);
      $('#announcer').replaceChildren();
    }
    return;
  }
  if (cmd === 'brief') {
    show('brief');
    return;
  }
  if (cmd === 'trial' && !game.challenge) {
    returnGame = { game, speed };
    switchGame(daily.load(), 2);
    return;
  }
  if (cmd === 'replay' && game.challenge) {
    daily.save(game);
    switchGame(daily.load(), speed);
    return;
  }
  if (cmd === 'leaveDaily' && game.challenge) {
    daily.save(game, false);
    const previous = returnGame;
    returnGame = null;
    switchGame(previous?.game ?? journal.load(), previous?.speed ?? 1);
    return;
  }
  if (cmd === 'clearBoard' && !mode && game.challenge && game.phase === 'build' && game.towers.length) {
    game.remember();
    game.gold = game.challenge.budget;
    game.towers = [];
    game.connect();
    game.event('undo');
    reset();
    processEvents();
    persist();
    return;
  }
  if (cmd === 'undo' && !mode && game.undo()) {
    reset();
    processEvents();
    persist();
    return;
  }
  if (cmd === 'reroll' && mode === 'gift' && game.reroll()) {
    show('gift');
    processEvents();
    persist();
    return;
  }
  if (cmd === 'endless' && game.phase === 'won' && journal.worlds[game.map].endless) {
    show('confirmEndless');
    return;
  }
  if ((cmd === 'endless' || (cmd === 'newEndless' && mode === 'confirmEndless')) && game.enterEndless()) {
    stage.lightWorld();
    show('');
    reset();
    persist();
    processEvents();
    fx.replaceWorld();
    notice('∞  Modo infinito · ' + game.incoming.title);
    return;
  }
  if (cmd === 'mute') {
    toggleAudio();
    return;
  }
  if (cmd === 'retryEndless') {
    switchGame(journal.retry(game.map));
    return;
  }
  if (cmd === 'restart') {
    switchGame(new Game(nextMap));
    return;
  }
  if (cmd === 'close') {
    close();
    return;
  }
  if (['guide', 'wave', 'pieces', 'gifts', 'pairs', 'maps', 'pause'].includes(cmd)) {
    show(cmd);
    return;
  }
  if (!chosen || mode) return;
  if (cmd === 'move') {
    build = chosen;
    chosen = null;
    cell = null;
    preview();
  }
  if (cmd === 'priority') {
    game.remember();
    chosen.priority = (chosen.priority + 1) % 4;
  }
  if (cmd === 'upgrade') game.upgrade(chosen);
  if (cmd === 'sell') {
    if (game.sell(chosen)) reset();
    else notice('Necesitas una pieza para poder defender el castillo.');
  }
  processEvents();
  persist();
  refreshHud();
}
function point(ev) {
  return stage.cellAt(ev.clientX, ev.clientY, !build);
}
canvas.addEventListener('pointermove', (ev) => {
  if (mode || drag || ev.pointerType === 'touch') return;
  const p = point(ev);
  if (p?.x === cell?.x && p?.y === cell?.y) return;
  cell = p;
  preview();
});
canvas.addEventListener('pointerleave', () => {
  if (!drag && !touchCell) {
    cell = null;
    preview();
  }
});
canvas.addEventListener('pointerup', (ev) => {
  if (ev.button !== 0 || drag || mode) return;
  const p = point(ev);
  if (
    build &&
    ev.pointerType === 'touch' &&
    p &&
    game.free(p.x, p.y) &&
    (touchCell?.x !== p.x || touchCell?.y !== p.y)
  ) {
    touchCell = p;
    cell = p;
    preview();
    return;
  }
  pick(p, ev.shiftKey);
});
canvas.addEventListener('contextmenu', (ev) => {
  ev.preventDefault();
  reset();
});
for (const card of cards) {
  const type = card.dataset.type;
  card.addEventListener('pointerenter', (ev) => {
    if (ev.pointerType !== 'touch') {
      if (!build && !chosen) audio.play('hover');
      if (!build) cell = null;
      cardHover = type;
      preview();
    }
  });
  card.addEventListener('pointerleave', () => {
    cardHover = '';
    preview();
  });
  card.addEventListener('pointerdown', (ev) => {
    if (mode || ev.button !== 0 || !ev.isPrimary) return;
    drag = { x: ev.clientX, y: ev.clientY, type, moved: false };
    card.setPointerCapture(ev.pointerId);
  });
  card.addEventListener('pointermove', (ev) => {
    if (!drag || mode || !card.hasPointerCapture(ev.pointerId)) return;
    if (!drag.moved && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) > 10) {
      drag.moved = true;
      if (build?.type !== type || build.id) select(type);
    }
    if (drag.moved && build?.type === type) {
      cell = point(ev);
      preview();
    }
  });
  card.addEventListener('pointerup', (ev) => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    if (moved && build?.type === type) pick(point(ev), ev.shiftKey);
    else if (!moved) select(type);
  });
  card.addEventListener('pointercancel', () => {
    drag = null;
    reset();
  });
  card.addEventListener('click', (ev) => {
    if (ev.detail === 0) select(type);
  });
}
document.addEventListener(
  'pointerdown',
  (ev) => {
    audio.open();
    const button = ev.target.closest('button');
    if (button && !button.matches('[data-gift], [data-cmd="upgrade"], :disabled')) audio.play('tap');
  },
  { capture: true },
);
document.addEventListener('click', (ev) => {
  const button = ev.target.closest('button');
  if (!button) {
    if (ev.target === shade) close();
    return;
  }
  const { cmd, map, gift, resume, survival, fresh, inspect } = button.dataset;
  if (mode === 'pieces' && button.dataset.rank) {
    const row = compareRank(button);
    if (row) {
      fx.phase(row.querySelector('.rank-stats'));
      fx.pulse(button.querySelector('.portrait'), 1.13);
    }
    return;
  }
  if (inspect && mode === 'wave' && game.phase === 'build') {
    const t = game.towers.find((piece) => piece.id === Number(inspect));
    if (t) {
      show('');
      reset();
      pick({ x: t.x, y: t.y });
    }
    return;
  }
  if (cmd) {
    command(cmd);
    return;
  }
  if (fresh !== undefined && MAPS[+fresh]) {
    nextMap = +fresh;
    show('confirm');
    return;
  }
  if (resume !== undefined && MAPS[+resume]) {
    if (game.map === +resume && !game.endless && game.mutable) {
      close();
      return;
    }
    switchGame(journal.load(+resume, 'campaign'));
    return;
  }
  if (survival !== undefined && MAPS[+survival]) {
    if (game.map === +survival && game.endless && game.mutable) {
      close();
      return;
    }
    switchGame(journal.load(+survival, 'endless'));
    return;
  }
  if (map !== undefined && MAPS[+map]) {
    switchGame(new Game(+map));
    return;
  }
  if (gift && game.choose(gift)) {
    show('');
    processEvents();
    fx.fly(button.querySelector('.relic'), tray.querySelector('[data-owned="' + gift + '"] .relic'));
    notice(GIFTS[gift].name);
    persist();
    return;
  }
  if (mode) return;
  switch (button.id) {
    case 'worldsLink':
    case 'world':
      show('maps');
      break;
    case 'help':
      show('guide');
      break;
    case 'book':
      show('pairs');
      break;
    case 'pause':
      show('pause');
      break;
    case 'wave':
      show('wave');
      break;
    case 'audio':
      toggleAudio();
      break;
    case 'speed':
      cycleSpeed();
      break;
    case 'action':
      play();
      break;
  }
});
document.addEventListener('keydown', (ev) => {
  if (net.locked) {
    if (ev.key === 'Escape') net.click('close');
    if (ev.key === 'Enter' && ev.target.id === 'netCode') net.click('join');
    return;
  }
  if (ev.metaKey || ev.altKey || ev.ctrlKey) return;
  const k = ev.key.toLowerCase();
  if (ev.repeat && !k.startsWith('arrow')) return;
  audio.open();
  if (k === 'escape') {
    ev.preventDefault();
    if (net.active && net.intent) {
      net.intent = '';
      net.renderBar();
      return;
    }
    if (mode || chosen || build) close();
    else show('pause');
    return;
  }
  if (mode) {
    if (k === 'p' && mode === 'pause') {
      close();
      return;
    }
    if (ev.key === 'Tab') {
      const list = [
        ...modal.querySelectorAll('button:not(:disabled),input:not(:disabled):not([hidden]),summary'),
      ];
      const first = list[0],
        last = list.at(-1),
        active = document.activeElement;
      if (ev.shiftKey && (active === first || active === modal)) {
        ev.preventDefault();
        last?.focus();
      } else if (!ev.shiftKey && active === last) {
        ev.preventDefault();
        first?.focus();
      }
    }
    return;
  }
  if (k === ' ') {
    ev.preventDefault();
    play();
    return;
  }
  if (k === 'c') command('survey');
  if (k === 'z') command('undo');
  if (k === 's') show('pairs');
  if (k === 'm') show('maps');
  if (k === 'p') show('pause');
  if (k === 'v') cycleSpeed();
  if (k === '?') show('guide');
  if (['1', '2', '3', '4'].includes(k)) {
    select(KEYS[+k - 1]);
    canvas.focus();
    return;
  }
  if (k.startsWith('arrow')) {
    ev.preventDefault();
    canvas.focus();
    if (!cell) cell = { x: 3, y: 4 };
    const x = cell.x + (k === 'arrowright' ? 1 : k === 'arrowleft' ? -1 : 0),
      y = cell.y + (k === 'arrowup' ? -1 : k === 'arrowdown' ? 1 : 0);
    if (inside(x, y)) cell = { x, y };
    preview();
  }
  if (k === 'enter' && document.activeElement === canvas) {
    ev.preventDefault();
    pick(cell, ev.shiftKey);
  }
});
window.addEventListener('resize', () => {
  stage.resize();
  layoutPreview();
  if (chosen) anchor(panel, stage.pieceBox(chosen), hand, $('.hud'));
  wavePreview(game.phase === 'fight');
  hintKey = '';
  preview();
  if (mode) stage.draw(0);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    audio.hide();
    if (!net.active && !mode && game.phase === 'fight') show('pause');
  } else if (audio.ctx) audio.open();
});
document.fonts.ready.then(() => {
  if (chosen) anchor(panel, stage.pieceBox(chosen), hand, $('.hud'));
});
layoutPreview();
refreshHud();
if (!game.mutable) show(game.phase);
let last = performance.now(),
  accum = 0,
  lastHUD = 0;
const step = 1 / 60;
function loop(now) {
  const dt = Math.max(0, Math.min(0.125, (now - last) / 1000));
  last = now;
  if (net.active) {
    net.frame(dt);
    stage.draw(dt, speed);
  } else if (!mode && !net.locked) {
    if (game.phase === 'fight') {
      accum += dt * speed;
      while (accum >= step && game.phase === 'fight') {
        game.tick(step);
        accum -= step;
      }
      processEvents();
      if (now - lastHUD > 200) {
        refreshHud();
        lastHUD = now;
      }
      if (game.phase !== 'fight') accum = 0;
    }
    stage.draw(dt, speed);
  }
  requestAnimationFrame(loop);
}
stage.draw(0);
if (location.hash === '#online') net.open();
else net.boot();
const arrival = $('#arrival');
fx.animate(arrival, [{ opacity: 1 }, { opacity: 0 }], 285, 0, 'ease-out', () => arrival.remove());
fx.deal(document.querySelectorAll('header > *,#hand .card,#action'), 43, 35);
requestAnimationFrame(loop);
