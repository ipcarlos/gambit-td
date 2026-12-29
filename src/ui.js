import { TYPES, KEYS, FOES, GIFTS, PAIRS, MAPS, Game, WAVES, sees, wave, label } from './game.js';
import { relics, banner, laurels, sparkles } from './ceremony.js';
import { isBook, handbook } from './handbook.js';
import { entry, challengeBrief, challengeResult } from './trial.js';
import { channels } from './audio.js';
import { medals } from './journal.js';
import { paintings, illustration } from './iconography.js';
export const $ = (s) => document.querySelector(s);
const paths = {
  download: '<path d="M12 2v13m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5"/>',
  lock: '<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v2"/>',
  infinity:
    '<path d="M12 12c-2.7-4.4-4.2-5.8-6.3-5.8-5.7 0-5.7 11.6 0 11.6 4.3 0 8.3-11.6 12.6-11.6 5.7 0 5.7 11.6 0 11.6-2.1 0-3.6-1.4-6.3-5.8Z"/>',
  crown: '<path fill="currentColor" stroke="none" d="M2 5l6 5 4-8 4 8 6-5-3 13H5zm3 15h14v2H5z"/>',
  pause: '<rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/>',
  play: '<path d="M5 4a1.5 1.5 0 012-1.3l14 8a1.5 1.5 0 010 2.6l-14 8A1.5 1.5 0 015 20z"/>',
  audio: '<path d="M2 9h4l5-4v14l-5-4H2z" fill="currentColor"/><path d="M15 8q4 4 0 8M18 5q7 7 0 14"/>',
  muted: '<path d="M2 9h4l5-4v14l-5-4H2z" fill="currentColor"/><path d="m16 9 6 6m-6 0 6-6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  upgrade: '<path d="m4 14 8-8 8 8m-16 6 8-8 8 8"/>',
  target:
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  frost:
    '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M5 9.8l3 .2-.2-3.5M19 14.2l-3-.2.2 3.5M5 14.2l3-.2-.2 3.5M19 9.8l-3 .2.2-3.5"/>',
  link: '<path d="m10 14 4-4M7 12l-2 2a4 4 0 0 0 6 6l3-3a4 4 0 0 0 0-5M17 12l2-2a4 4 0 0 0-6-6l-3 3a4 4 0 0 0 0 5"/>',
  wind: '<path d="M3 9h9a3 3 0 1 0-3-3M2 12h16a3 3 0 1 0-3-3M4 15h8a3 3 0 1 1-3 3"/>',
  move: '<path d="M12 2v20m-3-3 3 3 3-3M9 5l3-3 3 3M2 12h20m-3-3 3 3-3 3M5 9l-3 3 3 3"/>',
  reload: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  check: '<path d="M3 13l6 6L21 6"/>',
};
export const icon = (id) =>
  paintings.includes(id)
    ? illustration(id)
    : paths[id]
      ? `<svg aria-hidden="true" viewBox="0 0 24 24" ${['pause', 'play'].includes(id) ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"'}>${paths[id]}</svg>`
      : `<i class="art ${id}"></i>`;
export const portrait = (type, level = 1) =>
  `<i class="portrait ${type}" data-level="${level}" style="background-image:var(--${type}${level > 1 ? '-' + level : ''})" aria-hidden="true"></i>`;
export const relicIcon = (id) =>
  `<i class="relic" aria-hidden="true" style="background-image:var(--prize-${id})"></i>`;
function giftHTML(g) {
  const cards = g.choices
    .map((id, i) => {
      const [palette, value, effect] = relics[id];
      return `<button class="choice" data-gift="${id}" data-dye="${palette}" aria-label="${GIFTS[id].name}. ${GIFTS[id].info}">
    <span class="relic-stage">${relicIcon(id)}${sparkles}</span>
    <span class="reward-body"><strong>${GIFTS[id].name}</strong><b>${value}</b><span>${effect}</span></span>
   </button>`;
    })
    .join('');
  const changes = g.rerolls;
  return `<div class="reward-screen"><div class="spot-title">
   <h2 id="modal-heading">Elige una reliquia</h2>
   <span>Oleada ${g.n - 1} superada</span></div>
   <div class="choices">${cards}</div>
   <div class="redraw"><button class="quiet" data-cmd="reroll" ${changes ? '' : 'disabled'}>${icon('reload')} ${changes ? 'Cambiar opciones' : 'Sin cambios'}</button>
   <small>${changes === 1 ? 'Te queda 1 cambio' : changes ? 'Te quedan ' + changes + ' cambios' : 'Has usado tus 2 cambios'} en esta partida</small></div>
   </div>`;
}
const themes = [
  ['#56dfff', '#1753dc'],
  ['#9cef44', '#12904b'],
  ['#db90ff', '#7828df'],
  ['#ffe34b', '#ef681b'],
];
const close = `<button data-cmd="close" class="close" aria-label="Cerrar">${icon('close')}</button>`;
const price = (amount) => `<span class="cost">${icon('gold')}${amount}</span>`;
export const cardHTML = KEYS.map((type, i) => {
  const f = TYPES[type];
  return `<button class="card" data-type="${type}" style="--tone:${themes[i][0]};--shade:${themes[i][1]}" aria-label="${f.name}, ${f.cost} de oro. ${f.pattern}. ${f.skill}">
   <span class="hotkey">${i + 1}</span>${portrait(type)}<h3>${f.name}</h3>
   <div class="price">${icon('gold')}${f.cost}</div></button>`;
}).join('');
const pieceShort = {
  rook: 'Atraviesa a 3 rivales. El segundo y el tercero reciben un 58 % del daño.',
  bishop: 'Frena un 35 % durante 1,6 s.',
  knight: 'Aturde al rival al aterrizar durante 0,38 s.',
  queen: 'Dispara en 3 direcciones a la vez.',
};
function statBar(damage, delay) {
  return `<div class="pc-stats"><span title="Daño por impacto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 9 15M6 11l7 7M9 13l10-11h3l-1 6-10 7" stroke="#bc3828" fill="#ff8540" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6"/></svg><b>${damage}</b> daño</span><span title="Tiempo entre disparos"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="14" r="8" fill="#ceefff" stroke="#1379c3" stroke-width="2.5"/><path d="M10 2h4M12 9v5l3 2M18 7l2-2" stroke="#1379c3" stroke-width="2.5" stroke-linecap="round"/></svg><b>${delay.toLocaleString('es-ES', { maximumFractionDigits: 2 })}</b> s</span></div>`;
}
function pieceHead(type, sub, active, level) {
  const d = TYPES[type];
  return `<div class="pc-head">${active ? close : ''}<h3>${level ? portrait(type, level) : ''}${d.name}</h3><span>${sub}</span></div>`;
}
function pieceInfo(type, damage, delay, level = 1) {
  return `<div class="pc-info">${diagram(type, level)}<div>${statBar(damage, delay)}<p>${pieceShort[type]}</p></div></div>`;
}
function linkLine(k, clickable = false) {
  const tag = clickable ? 'button' : 'span';
  return `<${tag} ${clickable ? 'data-cmd="pairs"' : ''} class="link-label">${icon('link')} ${PAIRS[k].name}</${tag}>`;
}
export function hintHTML(
  type,
  active,
  moving,
  keys = [],
  coverage,
  coins = Infinity,
  touched = false,
  stats = TYPES[type],
) {
  const d = TYPES[type],
    available = coins >= d.cost || moving;
  if (coverage !== undefined) {
    const what =
      coverage === 0
        ? 'Sin alcance sobre el camino'
        : coverage === 1
          ? '1 casilla del camino'
          : coverage + ' casillas del camino';
    return `<div class="coverage">${close}<b>${what}</b>${keys.map((k) => linkLine(k)).join('')}${touched ? '<small>Toca otra vez para confirmar.</small>' : ''}</div>`;
  }
  const note = available
    ? active
      ? moving
        ? 'Elige la nueva casilla.'
        : 'Elige una casilla libre.'
      : ''
    : 'Te faltan ' + (d.cost - coins) + ' de oro.';
  return (
    pieceHead(type, d.pattern, active) +
    pieceInfo(type, stats.damage, stats.delay, stats.level) +
    (note ? `<div class="pc-note">${note}</div>` : '')
  );
}
export function performanceLine(g, t) {
  const row = g.contribution(t);
  if (!row) return '';
  const lead = g.phase === 'fight' ? 'Ahora' : 'Oleada ' + g.report.n;
  return (
    lead +
    ' · ' +
    row.damage.toLocaleString('es-ES') +
    ' daño · ' +
    row.kills +
    (row.kills === 1 ? ' baja' : ' bajas')
  );
}
export function towerTip(g, t) {
  return (
    pieceHead(t.type, label(t.x, t.y) + ' · Nivel ' + t.level, false, t.level) +
    `<div class="field-stats">${statBar(t.damage, t.delay)}<small class="performance">${performanceLine(g, t)}</small>${[...t.links].map((k) => linkLine(k)).join('')}</div>`
  );
}
export function inspector(g, t) {
  const maxLevel = t.level === 3;
  const covered = maxLevel ? g.path.filter((p) => sees(t, p.x, p.y)).length : 0;
  // Keep the upgrade slot occupied even when a piece is fully promoted. An
  // extra tap must never sell it or pass through to the wave button below.
  return (
    pieceHead(t.type, label(t.x, t.y) + ' · Nivel ' + t.level, true, t.level) +
    pieceInfo(t.type, t.damage, t.delay, t.level) +
    `<small class="performance">${performanceLine(g, t)}</small>` +
    ([...t.links].length
      ? `<div class="pc-links">${[...t.links].map((k) => linkLine(k, true)).join('')}</div>`
      : '') +
    (!maxLevel
      ? `<div class="level-preview">${portrait(t.type, t.level + 1)}Nivel ${t.level + 1} · <strong>${g.stats({ ...t, level: t.level + 1 }).damage} de daño</strong></div>`
      : `<div class="level-preview at-cap">Alcance · <strong>${covered} ${covered === 1 ? 'casilla' : 'casillas'} del camino</strong></div>`) +
    `<div class="toolbar"><button data-cmd="priority" title="Cambiar prioridad" aria-label="Cambiar prioridad. Actual, ${g.priority(t)}">${icon('target')}${g.priority(t)}</button>
   ${g.phase === 'build' ? `<button data-cmd="move">${icon('move')}Mover</button>` : ''}
   <button data-cmd="sell">Vender ${price(g.refund(t))}</button>
   ${maxLevel ? `<button class="level-cap" disabled aria-label="Nivel máximo alcanzado">${icon('crown')} Máximo</button>` : `<button class="up" data-cmd="upgrade" ${g.cost(t) > g.gold ? 'disabled' : ''}>${icon('upgrade')} Mejorar ${price(g.cost(t))}</button>`}</div>`
  );
}

function heading(title, sub = '') {
  return `<div class="modal-head"><h2 id="modal-heading">${title}</h2><div class="ornament">◆</div>${sub ? `<div class="muted">${sub}</div>` : ''}</div>`;
}
function diagram(type, level = 1) {
  const cells = Array.from(
    { length: 25 },
    (_, i) => `<i class="${sees({ type, x: 2, y: 2 }, i % 5, Math.floor(i / 5)) ? 'reach' : ''}"></i>`,
  ).join('');
  return `<div class="diagram" data-piece="${type}" aria-hidden="true">${cells}${portrait(type, level)}</div>`;
}
function mixer(audio) {
  const title = audio.muted ? 'Activar sonido' : 'Silenciar';
  return `<div class="mixer ${audio.muted ? 'muted-mix' : ''}">
  <button class="round" data-cmd="mute" title="${title}" aria-label="${title}" aria-pressed="${audio.muted}">${icon(audio.muted ? 'muted' : 'audio')}</button>
  <div>${Object.entries(channels)
    .map(([id, label]) => {
      const v = audio.levels[id];
      return `<label class="volume"><span>${label}</span><input type="range" min="0" max="100" step="1" value="${v}" data-level="${id}" style="--amount:${v}%" aria-label="${label}"/><output>${v} %</output></label>`;
    })
    .join('')}</div>
 </div>`;
}
function confirmDefense(map, title, description, buttons) {
  return `${close}<div class="trial-hero" data-world="${map}"><div class="world-board"></div>
     <div class="spot-title"><h2 id="modal-heading">${title}</h2><span>${MAPS[map].name}</span></div>
     </div><div class="confirm-defense"><p>${description}</p>${buttons}</div>`;
}
export function modalHTML(g, mode, journal, nextMap, audio, daily, backups) {
  const record = journal.worlds[g.map];
  if (mode === 'brief') return challengeBrief(g, daily, { icon, relicIcon, portrait, close });
  if (g.challenge && ['won', 'lost'].includes(mode))
    return challengeResult(g, daily, { icon, portrait, relicIcon, laurels, sparkles });
  if (isBook(mode))
    return handbook(g, mode, record, { icon, diagram, portrait, relicIcon, price, close, statBar });
  switch (mode) {
    case 'backups':
      return backups.menu(g, { icon, close, relicIcon });
    case 'confirmEndless':
      return confirmDefense(
        g.map,
        'Modo infinito',
        `Tienes una defensa en la oleada <b>${record.endless.n}</b>. Si la sustituyes por la que acaba de ganar, conservarás el récord.`,
        `<button class="primary" data-survival="${g.map}">${icon('infinity')} Retomar oleada ${record.endless.n}</button>
        <button class="quiet" data-cmd="newEndless">Nueva defensa · Oleada ${g.goal + 1}</button>`,
      );
    case 'pause':
      return (
        close +
        heading(
          'Pausa',
          g.challenge
            ? 'Reto diario · ' + g.challenge.name
            : MAPS[g.map].name + ' · Oleada ' + g.n + (g.endless ? ' · ∞' : ' / ' + g.goal),
        ) +
        `<div class="pause-score"><span><strong>${g.kills}</strong> bajas</span><span><strong>${g.escaped}</strong> fugas</span>${g.endless ? `<span>${icon('infinity')} Récord ${record.best}</span>` : ''}</div>
        ${mixer(audio)}
        <button class="primary" data-cmd="close">${icon('play')} Continuar</button>
        <div class="menu-line"><button class="quiet" data-cmd="guide">${icon('book')} Guía</button><button class="quiet" data-cmd="${g.challenge ? 'leaveDaily' : 'maps'}">${icon('world')} ${g.challenge ? 'Salir del reto' : 'Mundos'}</button>${g.challenge ? '' : `<button class="quiet" data-cmd="backups">${relicIcon('coin')} Copias</button>`}</div>
        <p class="save-hint">${g.challenge ? 'El reto y tu campaña se guardan por separado.' : journal.persistent ? 'El progreso se guarda al preparar cada oleada en este navegador.' : 'El guardado local está bloqueado. La partida durará hasta cerrar esta pestaña.'}</p>`
      );
    case 'maps':
      return worlds(g, journal, daily);
    case 'confirm':
      return confirmDefense(
        nextMap,
        'Nueva campaña',
        `Perderás la defensa de la oleada <b>${journal.worlds[nextMap].campaign.n}</b> en este mundo. Conservarás tus victorias, récords y partidas infinitas.`,
        '<button class="primary" data-cmd="maps">Volver a Mundos</button><button class="quiet" data-cmd="restart">Empezar de cero</button>',
      );
    case 'gift':
      return giftHTML(g);
    case 'won':
    case 'lost':
      return results(g, record);
  }
}
function medalsHTML(earned) {
  return (
    '<div class="medals" aria-label="' +
    earned +
    ' de 3 coronas">' +
    [1, 2, 3].map((n) => `<i class="${n <= earned ? 'earned' : ''}">${icon('crown')}</i>`).join('') +
    '</div>'
  );
}
function results(g, record) {
  const won = g.phase === 'won',
    world = MAPS[g.map].name;
  const badge = medals(g);
  const description =
    badge === 3 ? '¡Defensa perfecta!' : badge === 2 ? 'El castillo sigue en pie' : '¡Por los pelos!';
  const stats = `<div class="end-stats"><span><strong>${g.kills}</strong>Bajas</span><span><strong>${g.hp}</strong>Vidas</span><span><strong>${g.active.size}</strong>Sinergias</span></div>`;
  if (won)
    return `<div class="result-scene">
  <div class="trophy" aria-hidden="true">${laurels}${relicIcon('trophy')}${sparkles}</div>
  <div class="ribbon">${banner}<h2 id="modal-heading">¡Victoria!</h2></div>
  <div class="conquest"><h3>${world}</h3><span>${g.goal} de ${g.goal} oleadas</span></div>
  <div class="report">
   ${medalsHTML(badge)}
   <h3>${description}</h3>
   ${stats}
  </div>
  <div class="victory-actions">
    <button class="primary infinite-cta" data-cmd="endless">${icon('infinity')} Seguir en infinito</button>
    <p>Conservas tus piezas y reliquias.<br>Empiezas la oleada ${g.goal + 1} con 20 vidas y 85 de oro extra.</p>
    <button class="quiet world-select" data-cmd="maps">${icon('world')} Mundos</button>
  </div>
 </div>`;
  const summary = g.endless
    ? `${g.cleared - g.goal} en infinito · Récord de ${record.best} oleadas`
    : `Oleada ${g.n} de ${g.goal}`;
  const tip = g.endless
    ? `Tu victoria sigue a salvo. Recupera la formación ganadora en la oleada ${g.goal + 1}.`
    : g.active.size < 2
      ? 'Junta piezas distintas en casillas vecinas para activar sus sinergias.'
      : g.n <= 5
        ? 'Busca posiciones desde las que atacar varios tramos del camino.'
        : 'Revisa la próxima oleada y ajusta la prioridad de las piezas.';
  return `<div class="result-scene defeat">
   <div class="fallen">${portrait('king')}</div>
   <h2 id="modal-heading">${g.endless ? 'Fin de la resistencia' : 'Jaque mate'}</h2>
   <div class="conquest"><h3>${world}</h3><span>${summary}</span></div>
   <div class="report">
    <h3>${g.endless ? g.cleared + ' oleadas superadas' : 'El castillo ha caído'}</h3>${stats}
   </div>
   <div class="victory-actions">
    <button class="primary ${g.endless ? 'infinite-cta' : ''}" ${g.endless ? 'data-cmd="retryEndless"' : 'data-map="' + g.map + '"'}>${icon('reload')} ${g.endless ? 'Reintentar infinito' : 'Jugar de nuevo'}</button>
    <p>${tip}</p><button class="quiet world-select" data-cmd="maps">${icon('world')} Mundos</button>
   </div></div>`;
}
function worlds(g, journal, daily) {
  const count = journal.worlds.reduce((sum, w) => sum + w.stars, 0);
  const cards = MAPS.map((d, i) => {
    const r = journal.worlds[i];
    const same = i === g.map;
    const slot = r.campaign?.crowned ? null : r.campaign;
    const pending = slot && (slot.n > 1 || slot.towers.length || slot.gold !== 220);
    const nameId = 'map-' + i;
    let campaign;
    if (pending)
      campaign = `<button class="primary" data-resume="${i}">${icon('play')} Seguir · ${slot.n}/${slot.goal}</button>`;
    else
      campaign = `<button class="primary" data-map="${i}">${icon('play')} ${r.victory ? 'Repetir campaña' : 'Jugar campaña'}</button>`;
    const progress = r.best
      ? 'Récord de ' + r.best + (r.best === 1 ? ' oleada' : ' oleadas')
      : new Game(i).path.length + ' casillas de camino';
    const survival = r.victory
      ? `<button class="quiet infinity-text" data-survival="${i}">${icon('infinity')} ${r.endless ? 'Seguir · ' + r.endless.n : 'Infinito'}</button>`
      : `<small class="locked">${icon('lock')} Gana para abrir infinito</small>`;
    const reset = pending
      ? `<button class="fresh" data-fresh="${i}">${icon('reload')} Reiniciar campaña</button>`
      : '';
    return `<article aria-labelledby="${nameId}" class="world ${same ? 'current' : ''}" data-world="${i}">
    <div class="world-art">${same ? '<span class="here">Aquí estás</span>' : ''}<div class="world-board"></div>${medalsHTML(r.stars)}</div>
    <div class="world-content">
     <h3 id="${nameId}">${d.name}</h3>
     <small class="progress-label">${progress}</small>
     <div class="world-actions">${campaign}${survival}${reset}</div>
    </div>
   </article>`;
  }).join('');
  return `<div class="atlas"><div class="spot-title">${close}
  <h2 id="modal-heading">Mundos</h2>
  <span class="crowns-total">${icon('crown')} ${count} / ${MAPS.length * 3} coronas</span>
 </div><div class="worlds">${cards}</div>
 <div class="atlas-footer">${entry(daily, { icon, relicIcon })}<p>Conquista cada mundo sin dejar escapar a nadie para conseguir sus tres coronas.</p></div>
 </div>`;
}
