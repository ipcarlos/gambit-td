import { TYPES, KEYS, FOES, GIFTS, PAIRS, MAPS, Game, WAVES, sees, wave, label } from './game.js';
import { medals } from './journal.js';
import {paintings,illustration} from './iconography.js';
export const $ = (s) => document.querySelector(s);
const paths = {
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
  paintings.includes(id) ? illustration(id) : paths[id]
    ? `<svg aria-hidden="true" viewBox="0 0 24 24" ${['pause', 'play'].includes(id) ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"'}>${paths[id]}</svg>`
    : `<i class="art ${id}"></i>`;
export const portrait = (type) => `<i class="portrait ${type}" aria-hidden="true"></i>`;
const themes = [
    ['#56dfff','#1753dc'],
    ['#9cef44','#12904b'],
    ['#db90ff','#7828df'],
    ['#ffe34b','#ef681b']
  ];
const close = `<button data-cmd="close" class="close" aria-label="Cerrar">${icon('close')}</button>`;
const price = (amount) => `<span class="cost">${icon('gold')}${amount}</span>`;
export const cardHTML = KEYS.map((type, i) => {
  const f = TYPES[type];
  return `<button class="card" data-type="${type}" style="--tone:${themes[i][0]};--shade:${themes[i][1]}" aria-label="${f.name}, ${f.cost} de oro. ${f.pattern}. ${f.skill}">
   <span class="hotkey">${i + 1}</span>${portrait(type)}<h3>${f.name}</h3>
   <div class="price">${icon('gold')}${f.cost}</div></button>`;
}).join('');
const description = (
  type,
  sub,
  main,
  damage,
  delay,
) => `<div class="name">${portrait(type)}<div><h3>${TYPES[type].name}</h3><div class="muted">${sub}</div></div></div>
  <div class="stats"><b>${damage} daño</b><span>${delay.toLocaleString('es-ES', { maximumFractionDigits: 2 })} s / tiro</span></div>
  <p class="detail">${main}</p>`;
export function hintHTML(type, active, moving, keys = [], coverage) {
  const d = TYPES[type];
  let msg = (moving ? 'Nueva posición. ' : '') + d.skill;
  if (active && coverage !== undefined)
    msg = coverage
      ? 'Cubre ' + coverage + (coverage === 1 ? ' casilla del camino.' : ' casillas del camino.')
      : 'Esta posición no cubre el camino.';
  return (
    (active ? close : '') +
    description(type, d.pattern, msg, d.damage, d.delay) +
    keys.map((k) => `<div class="link-label">${icon('link')} ${PAIRS[k].name}</div>`).join('') +
    (active && coverage === undefined ? '<p class="accent muted">Elige una casilla libre.</p>' : '')
  );
}
export function inspector(g, t) {
  return (
    close +
    description(
      t.type,
      `${label(t.x, t.y)} · Nivel ${t.level}`,
      TYPES[t.type].pattern + '. ' + TYPES[t.type].skill,
      t.damage,
      t.delay,
    ) +
    [...t.links]
      .map((k) => `<button data-cmd="pairs" class="link-label">${icon('link')} ${PAIRS[k].name}</button>`)
      .join('') +
    `<div class="toolbar"><button data-cmd="priority" title="Cambiar prioridad">${icon('target')}${g.priority(t)}</button>
   ${g.phase === 'build' ? `<button data-cmd="move">${icon('move')}Mover</button>` : ''}
   <button data-cmd="sell">Vender ${price(g.refund(t))}</button>
   ${t.level < 3 ? `<button class="up" data-cmd="upgrade" ${g.cost(t) > g.gold ? 'disabled' : ''}>${icon('upgrade')} Mejorar ${price(g.cost(t))}</button>` : ''}</div>`
  );
}

function heading(title, sub = '') {
  return `<div class="modal-head"><h2 id="modal-heading">${title}</h2><div class="ornament">◆</div>${sub ? `<div class="muted">${sub}</div>` : ''}</div>`;
}
function diagram(type) {
  let out = '<div class="diagram" aria-hidden="true">';
  for (let i = 0; i < 49; i++)
    out += `<i style="background:${sees({ type, x: 3, y: 3 }, i % 7, Math.floor(i / 7)) ? TYPES[type].color : i === 24 ? '#ffebc1' : ''}"></i>`;
  return out + '</div>';
}
export function modalHTML(g, mode, journal, nextMap) {
  const record = journal.worlds[g.map];
  const tabs = {
    guide: 'Cómo jugar',
    pieces: 'Piezas',
    pairs: 'Sinergias',
    wave: 'Oleada',
    gifts: 'Reliquias',
  };
  const nav = `<div class="navtabs">${Object.entries(tabs)
    .map(([id, name]) => `<button class="tab ${id === mode ? 'on' : ''}" data-cmd="${id}">${name}</button>`)
    .join('')}</div>`;
  const head = close + heading(tabs[mode] || 'Gambit TD') + nav;
  switch (mode) {
    case 'guide':
      return (
        head +
        `<p>Protege el castillo durante <b class="accent">15 oleadas</b>. Si vences, puedes seguir en <b class="infinity-text">modo infinito</b> con tus piezas y reliquias. Cada oleada será más fuerte. Tu récord cuenta las oleadas completas.</p>
    <p><b class="accent">1. Despliega.</b> Elige una carta y una casilla libre. En pantalla táctil, pulsa de nuevo para confirmar. Los círculos marcan el camino bajo tu alcance. También puedes arrastrar la carta.</p>
    <p><b class="accent">2. Combina.</b> Coloca dos piezas distintas en casillas contiguas, incluso en diagonal. Pulsa una pieza para mejorarla, moverla entre oleadas o cambiar su objetivo. Al vender recuperas el 75 % de lo invertido.</p>
    <p><b class="accent">3. Defiende.</b> Pulsa el contador de oleada para ver qué unidades vienen. Las piezas atacan solas. Puedes comprar y mejorar durante el combate. Usa <b>Congelar</b> una vez por oleada para frenar al ejército durante 3 segundos.</p>
    <p class="muted">1–4 · elegir pieza &nbsp; Espacio · oleada o hielo &nbsp; P · pausa &nbsp; V · velocidad &nbsp; Esc · cancelar &nbsp; S · sinergias &nbsp; Flechas e Intro · tablero</p>`
      );
    case 'pieces':
      return (
        head +
        `<div class="list">${KEYS.map((type) => {
          const d = TYPES[type];
          return `<div class="c-row">${diagram(type)}<div><h3>${d.name} · ${d.pattern}</h3><p class="muted">${d.skill} ${d.damage} de daño por impacto.</p></div></div>`;
        }).join(
          '',
        )}</div><div class="tip">Las piezas aliadas no bloquean los disparos. Cada mejora aumenta el daño hasta el nivel 3.</div>`
      );
    case 'pairs':
      return (
        head +
        `<p>Junta dos piezas distintas por un lado o por una esquina. Cada combinación distinta se aplica una vez por pieza.</p><div class="list">${Object.entries(
          PAIRS,
        )
          .map(
            ([id, d]) =>
              `<div class="c-row ${g.active.has(id) ? 'active' : ''}"><div class="icons">${portrait(d.pair[0])}+${portrait(d.pair[1])}</div><div><h3>${d.name} ${g.active.has(id) ? '· Activa' : ''}</h3><span class="muted">${d.pair.map((k) => TYPES[k].name).join(' + ')}. ${d.info}</span></div></div>`,
          )
          .join('')}</div>`
      );
    case 'wave': {
      const current = g.phase === 'fight' ? [...g.units.map((e) => e.type), ...g.queue] : wave(g.n, g.map);
      const pressure = g.endless
        ? `<div class="threat"><b>${icon('infinity')}${g.incoming.title}</b><p>${g.incoming.tip}</p><small>Vida de los enemigos ×${g.incoming.hpFactor.toLocaleString('es-ES', { maximumFractionDigits: 2 })} desde la 15 · +${(100 * g.incoming.growth).toLocaleString('es-ES', { maximumFractionDigits: 1 })} % esta oleada</small></div>`
        : '';
      return (
        head +
        pressure +
        `<p class="between"><b>Oleada ${g.n}${g.endless ? ' · ∞' : ' de ' + WAVES}</b><span>${current.length} enemigos ${g.phase === 'fight' ? 'restantes' : ''}</span></p><div class="list">${[
          ...new Set(current),
        ]
          .map((id) => {
            const f = FOES[id];
            return `<div class="c-row"><div><h3>${f.name} × ${current.filter((k) => k === id).length}</h3><p class="muted">${f.desc} Resta ${g.loss(id) === 1 ? '1 vida' : g.loss(id) + ' vidas'}.</p></div></div>`;
          })
          .join(
            '',
          )}</div><div class="tip">${g.endless ? 'Récord de este mundo · ' + record.best + ' oleadas' : g.n < WAVES ? 'Siguiente oleada · ' + [...new Set(wave(g.n + 1, g.map))].map((id) => FOES[id].name).join(', ') : 'Resiste a los dos reyes oscuros para desbloquear el modo infinito.'}</div>`
      );
    }
    case 'gifts':
      return (
        head +
        `<p>Tras las oleadas 3, 6, 9 y 12 eliges una reliquia que conservarás durante la partida.</p><div class="list">${g.perks.length ? g.perks.map((id) => `<div class="c-row">${icon(GIFTS[id].icon)}<div><h3>${GIFTS[id].name}</h3><div class="muted">${GIFTS[id].info}</div></div></div>`).join('') : '<p class="tip">Aún no tienes reliquias.</p>'}</div>`
      );
    case 'pause':
      return (
        close +
        heading('Pausa', MAPS[g.map].name + ' · Oleada ' + g.n + (g.endless ? ' · ∞' : '')) +
        `<p class="summary">${g.kills} bajas · ${g.escaped} escaparon</p>${g.endless ? `<p class="infinity-text">Infinito · Récord de ${record.best} oleadas</p>` : ''}
    <button class="primary" data-cmd="close">${icon('play')} Continuar</button>
    <div class="menu-line"><button class="quiet" data-cmd="guide">Cómo jugar</button><button class="quiet" data-cmd="maps">Nueva partida</button></div>
    <p class="muted">${journal.persistent ? 'Tus campañas y rachas infinitas se guardan por separado en este navegador.' : 'Tu navegador no permite guardar. Los avances durarán hasta cerrar la pestaña.'}</p>`
      );
    case 'maps':
      return (
        close +
        heading('Mundos', 'Cada mundo tiene su propia campaña y su propio récord.') +
        worlds(g, journal)
      );
    case 'confirm':
      return (
        heading('Nueva campaña', MAPS[nextMap].name) +
        '<p>Se reemplazará la campaña guardada en este mundo. Conservarás tus victorias, récords y partidas infinitas.</p><div class="menu-line"><button class="quiet" data-cmd="maps">Volver</button><button class="quiet" data-cmd="restart">Empezar de cero</button></div>'
      );
    case 'gift':
      return (
        heading(
          'Elige una reliquia',
          'Oleada ' + (g.n - 1) + ' superada. Elige una ventaja para esta partida.',
        ) +
        `<div class="choices">${g.choices.map((id) => `<button class="choice" data-gift="${id}">${icon(GIFTS[id].icon)}<b>${GIFTS[id].name}</b><small>${GIFTS[id].info}</small></button>`).join('')}</div>`
      );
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
  const won = g.phase === 'won';
  const world = MAPS[g.map].name;
  const stats = `<div class="end-stats"><span><strong>${g.kills}</strong>Bajas</span><span><strong>${g.hp}</strong>Vidas</span><span><strong>${g.active.size}</strong>Sinergias</span></div>`;
  const more = `<div class="menu-line">${g.endless ? '' : `<button class="quiet" data-map="${g.map}">${icon('reload')} Jugar de nuevo</button>`}<button class="quiet" data-cmd="maps">Mundos</button></div>`;
  if (won)
    return (
      heading('¡Victoria!', world) +
      medalsHTML(medals(g)) +
      `<div class="result">${WAVES} / ${WAVES}</div>${stats}
      <section class="threat"><b>${icon('infinity')} Infinito desbloqueado</b>
      <p>Conserva tu defensa y tus reliquias. Recuperas todas las vidas y ganas 85 de oro para la oleada 16.</p>
      <small>Cada oleada será más fuerte. Tu victoria está a salvo.</small></section>
      <button class="primary infinite-cta" data-cmd="endless">${icon('infinity')} Seguir en infinito</button>` +
      more
    );
  if (g.endless)
    return (
      heading('Fin de la resistencia', world) +
      `<div class="result infinity-text">∞ ${g.cleared}</div>
    <p>Oleadas superadas · ${g.cleared - WAVES} en infinito</p>
    <p class="muted">Caíste en la oleada ${g.n} · Récord de ${record.best}</p>${stats}
    <p class="muted">Tu victoria en la campaña se conserva. Puedes volver a la oleada 16 con la formación ganadora.</p>
    <button class="primary infinite-cta" data-cmd="retryEndless">${icon('infinity')} Reintentar infinito</button>` +
      more
    );
  return (
    heading('Jaque mate', world) +
    `<div class="result">${g.n} / ${WAVES}</div><p>El castillo ha caído. Prueba otra formación para cubrir más camino.</p>${stats}` +
    more
  );
}
function worlds(g, journal) {
  return `<div class="worlds">${MAPS.map((d, i) => {
    const g2 = new Game(i);
    const r = journal.worlds[i];
    const canResume = r.campaign && !r.campaign.crowned;
    return `<article class="world ${g.map === i ? 'current' : ''}">
      <div class="world-art"><span class="map">${Array.from({ length: 64 }, (_, k) => `<i class="${g2.road.has(k) ? 'path' : ((k % 8) + Math.floor(k / 8)) % 2 ? 'alt' : ''}"></i>`).join('')}</span>${medalsHTML(r.stars)}</div>
      <h3>${d.name}</h3>
      <small>${r.best ? 'Récord · ' + r.best + ' oleadas' : g2.path.length + ' casillas de camino'}</small>
      <div class="world-actions">
      ${canResume ? `<button class="quiet" data-resume="${i}">Seguir · ${r.campaign.n}/15</button>` : `<button class="quiet" data-map="${i}">Jugar campaña</button>`}
      ${r.victory ? `<button class="quiet infinity-text" data-survival="${i}">${icon('infinity')} ${r.endless ? 'Seguir · ' + r.endless.n : 'Infinito'}</button>` : '<small>Gana para abrir infinito</small>'}
      ${canResume ? `<button class="fresh" data-fresh="${i}">Reiniciar campaña</button>` : ''}
      </div>
    </article>`;
  }).join('')}</div>`;
}
