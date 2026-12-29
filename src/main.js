import { Game, KEYS, TYPES, GIFTS, PAIRS, MAPS, WAVES, FOES, sees, links, inside, wave } from './game.js';
import { Journal, storage } from './journal.js';
import { Stage } from './scene.js';
import {wordmark, sprite, illustration} from './iconography.js';
import { AudioFX } from './audio.js';
import { $, icon, cardHTML, modalHTML, inspector, hintHTML } from './ui.js';

const journal = new Journal();
const audio = new AudioFX(!!storage.read('gambito.v1.muted'));
let game = journal.load();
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
document.querySelector('#game').insertAdjacentHTML('afterbegin',sprite);
$('#wordmark').innerHTML=wordmark;
document.querySelectorAll('[data-paint]').forEach(x=>x.outerHTML=illustration(x.dataset.paint));
$('#pause').innerHTML = icon('pause');
hand.innerHTML = cardHTML;
const cards = Array.from(hand.children);
let stage;
try {
  stage = new Stage(canvas, $('#frame'), game);
} catch (error) {
  shade.hidden = false;
  modal.innerHTML =
    '<h2 id="modal-heading">No se pudo iniciar el tablero</h2><p>Gambit TD necesita WebGL 2. Prueba con la aceleración gráfica activada o con otro navegador.</p><button class="primary">Reintentar</button>';
  modal.querySelector('button').onclick = () => location.reload();
  throw error;
}
stage.motion = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.12 : 1;
const persist = () => {
  const first = journal.persistent;
  journal.save(game);
  if (first && !journal.persistent)
    notice('Guardado local no disponible. El progreso durará hasta cerrar esta pestaña.');
};
const soundIcon = () => {
  $('#audio').innerHTML = icon(audio.muted ? 'muted' : 'audio');
  $('#audio').title = audio.muted ? 'Activar sonido' : 'Silenciar';
  $('#audio').setAttribute('aria-label', $('#audio').title);
};
soundIcon();
function number(id, value) {
  const node = $(id);
  if (node.textContent !== String(value)) {
    node.textContent = value;
    node.animate([{ transform: 'scale(1.17)', color: '#ffea87' }, { transform: 'scale(1)' }], {
      duration: 225,
    });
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
function refreshHud() {
  number('#hp', game.hp);
  number('#gold', game.gold);
  number('#waveNo', game.n);
  if($('#worldName').textContent!==MAPS[game.map].name)$('#worldName').textContent=MAPS[game.map].name;
  document.body.classList.toggle('endless', game.endless);
  $('#wave small').textContent = game.endless ? ' / ∞' : ' / ' + WAVES;
  $('#wave').title = game.endless
    ? 'Infinito · ' + game.incoming.title + ' · Ver enemigos'
    : 'Explorar la oleada';
  number('#pairs', game.active.size);
  $('#pairs').classList.toggle('active', game.active.size > 0);
  $('#speed').textContent = speed + '×';
  const combat = game.phase === 'fight';
  document.body.classList.toggle('combat', combat);
  const a = combat
    ? game.frozen > 0
      ? 'Hielo · ' + Math.ceil(game.frozen) + ' s'
      : game.spell
        ? 'Congelar'
        : 'Hielo usado'
    : 'Iniciar oleada';
  if (a !== lastAction) {
    action.innerHTML = icon(combat ? 'frost' : 'play') + a;
    action.classList.toggle('ice', combat);
    action.title = combat
      ? 'Detiene a los enemigos una vez por oleada (Espacio)'
      : 'Iniciar oleada (Espacio)';
    lastAction = a;
  }
  action.disabled = combat && !game.spell;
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
  const mobileInfo = $('#previewWave');
  mobileInfo.hidden = !!build || !!chosen;
  const order = combat ? [...game.queue, ...game.units.map((e) => e.type)] : wave(game.n, game.map);
  const title = game.endless ? game.incoming.title : combat ? 'En combate' : MAPS[game.map].name;
  const subtitle = combat
    ? 'Quedan ' + order.length + ' de ' + game.count + ' enemigos'
    : Array.from(new Set(order), (id) => FOES[id].name + ' × ' + order.filter((e) => e === id).length).join(
        ' · ',
      );
  const info = '<b>' + title + '</b><span>' + subtitle + '</span>';
  if (mobileInfo.innerHTML !== info) mobileInfo.innerHTML = info;
}
function refreshPanel() {
  panel.hidden = !chosen;
  if (!chosen) {
    panelKey = '';
    return;
  }
  const hash = [chosen.id, chosen.level, chosen.priority, game.gold >= game.cost(chosen), game.phase].join(
    ':',
  );
  if (panelKey !== hash) {
    panel.innerHTML = inspector(game, chosen);
    panelKey = hash;
    panel.classList.toggle('right', chosen.x < 4);
  }
}
function preview() {
  stage.preview(cell, build, chosen);
  const type = build?.type || cardHover;
  canvas.style.cursor = cell
    ? build
      ? game.free(cell.x, cell.y)
        ? 'copy'
        : 'not-allowed'
      : game.at(cell.x, cell.y)
        ? 'pointer'
        : 'default'
    : 'default';
  hint.hidden = !type || !!chosen;
  if (hint.hidden) {
    hintKey = '';
    return;
  }
  const free = build && cell && game.free(cell.x, cell.y);
  const probe = free ? { x: cell.x, y: cell.y, id: build.id, type } : null;
  const keys = probe ? [...new Set(links(game.towers, probe).map((i) => i.k))] : [];
  const coverage = probe ? game.path.filter((p) => sees(probe, p.x, p.y)).length : undefined;
  hint.classList.toggle('right', !!cell && cell.x < 3);
  const hash = [type, !!build, !!build?.id, ...keys, !!touchCell, coverage].join(':');
  if (hintKey === hash) return;
  hintKey = hash;
  hint.innerHTML = hintHTML(type, !!build, !!build?.id, keys, coverage);
  if (!probe) hint.querySelector('.detail').dataset.prefix = TYPES[type].pattern + '. ';
  if (touchCell && probe)
    hint.querySelector('.detail').textContent =
      coverage + (coverage === 1 ? ' casilla' : ' casillas') + ' del camino. Toca otra vez para confirmar.';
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
function show(next) {
  if (!mode) resumeFocus = document.activeElement;
  mode = next;
  shade.hidden = !mode;
  $('#game').classList.toggle('in-dialog', !!mode);
  for (const el of [canvas, $('header'), $('footer'), hint, panel]) el.inert = !!mode;
  if (mode) {
    modal.classList.toggle('compact', ['pause', 'lost', 'won'].includes(mode));
    modal.dataset.screen = mode;
    modal.innerHTML = modalHTML(game, mode, journal, nextMap);
    modal.scrollTop = 0;
    modal.focus({ preventScroll: true });
  } else {
    modal.innerHTML = '';
    resumeFocus?.focus?.({ preventScroll: true });
  }
}
function close() {
  if (!mode) {
    reset();
    return;
  }
  if (!game.mutable) {
    show(game.phase);
    return;
  }
  show('');
}
function switchGame(next) {
  if (!next) return;
  game = next;
  speed = 1;
  stage.setup(game);
  show('');
  reset();
  persist();
  if (!game.mutable) show(game.phase);
  else notice(game.endless ? '∞  ' + game.incoming.title + ' · Oleada ' + game.n : MAPS[game.map].name);
  processEvents();
}
function select(type) {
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
  stage.sync();
  const events = game.events.splice(0);
  for (const ev of events) {
    const { type, t, e } = ev;
    stage.event(ev);
    audio.play(type);
    if (type === 'place' && t.links.size)
      notice('¡Sinergia! ' + [...t.links].map((k) => PAIRS[k].name).join(' · '));
    if (type === 'spawn' && FOES[e.type].boss) notice('¡El rey oscuro ha entrado en el tablero!');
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
  refreshHud();
}
function play() {
  if (mode) return;
  if (game.phase === 'fight') {
    if (!game.freeze() && game.spell) notice('Espera a que llegue el primer enemigo.');
  } else {
    if (!game.towers.length) {
      notice('Coloca al menos una pieza.');
      return;
    }
    reset();
    persist();
    game.start();
  }
  processEvents();
}
function cycleSpeed() {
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
  if (cmd === 'endless' && game.enterEndless()) {
    show('');
    reset();
    persist();
    processEvents();
    notice('∞  Modo infinito · ' + game.incoming.title);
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
  if (cmd === 'priority') chosen.priority = (chosen.priority + 1) % 3;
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
    if (ev.target.closest('button')) audio.play('tap');
  },
  { capture: true },
);
document.addEventListener('click', (ev) => {
  const button = ev.target.closest('button');
  if (!button) {
    if (ev.target === shade) close();
    return;
  }
  const { cmd, map, gift, resume, survival, fresh } = button.dataset;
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
    notice(GIFTS[gift].name);
    processEvents();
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
      audio.toggle();
      soundIcon();
      storage.write('gambito.v1.muted', audio.muted);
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
  if (ev.metaKey || ev.altKey || ev.ctrlKey) return;
  const k = ev.key.toLowerCase();
  if (ev.repeat && !k.startsWith('arrow')) return;
  audio.open();
  if (k === 'escape') {
    ev.preventDefault();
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
      const list = [...modal.querySelectorAll('button:not(:disabled)')];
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
window.addEventListener('resize', () => stage.resize());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    audio.forest.pause();
    if (!mode && game.phase === 'fight') show('pause');
  } else if (audio.ctx) audio.open();
});
refreshHud();
if (!game.mutable) show(game.phase);
let last = performance.now(),
  accum = 0,
  lastHUD = 0;
const step = 1 / 60;
function loop(now) {
  const dt = Math.max(0, Math.min(0.125, (now - last) / 1000));
  last = now;
  if (!mode) {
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
requestAnimationFrame(loop);
