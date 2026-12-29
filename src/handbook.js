import { TYPES, KEYS, GIFTS, PAIRS, FOES, rewardAt, label } from './game.js';
import { relics } from './ceremony.js';

const tabs = { guide: 'Guía', pieces: 'Piezas', pairs: 'Sinergias', wave: 'Oleada', gifts: 'Reliquias' };
const names = {
  guide: 'Cómo jugar',
  pieces: 'Tus piezas',
  pairs: 'Sinergias',
  wave: 'Explorar la oleada',
  gifts: 'Tus reliquias',
};
const keyMap = [
  ['1–4', 'Elegir pieza'],
  ['Z', 'Deshacer'],
  ['C', 'Ver cobertura'],
  ['Espacio', 'Oleada o hielo'],
  ['V', 'Velocidad'],
  ['P', 'Pausa'],
  ['M', 'Mundos'],
  ['S', 'Sinergias'],
  ['Esc', 'Cerrar'],
  ['Flechas', 'Apuntar'],
  ['Intro', 'Colocar'],
];
const forecasts = {
  king: 'El rey resiste el control. Une una torre y un caballo para perforar su armadura.',
  empress: 'La dama acelera dos veces. Congela al ejército cuando veas la señal sobre su corona.',
  herald: 'Cambia la prioridad a Apoyo para atacar primero al alfil que protege al grupo.',
  shade: 'Los espectros ignoran la ralentización de las piezas. El hechizo de hielo sí los detiene.',
  wall: 'Torre y caballo juntos atraviesan la armadura de los bastiones.',
  rider: 'Elige Más rápido como prioridad para frenar a los jinetes.',
  pawn: 'Alinea una torre con una recta para atravesar hasta tres peones con un tiro.',
};
function groupFoes(keys) {
  const counts = new Map();
  for (const kind of keys) counts.set(kind, 1 + (counts.get(kind) ?? 0));
  return counts;
}
function nextGift(g) {
  for (let n = g.n; n <= g.goal; n++) if (rewardAt(n, g.goal)) return n;
}
function battleLog(g, portrait, icon) {
  const live = g.phase === 'fight',
    report = live ? g.summary() : g.report;
  if (!report?.rows.length || g.challenge) return '';
  const high = Math.max(1, ...report.rows.map((r) => r.damage));
  const total = report.rows.reduce((sum, r) => sum + r.damage, 0);
  const rows = report.rows
    .map((r) => {
      const t = g.towers.find((p) => p.id === r.id),
        enabled = !!t && g.phase === 'build';
      const tag = enabled ? 'button' : 'div';
      return `<${tag} ${enabled ? 'data-inspect="' + r.id + '" title="Seleccionar en el tablero"' : ''} class="piece-result">
   ${portrait(r.type, t?.level)}
   <span class="log-identity"><b>${TYPES[r.type].name} · ${label(r.x, r.y)}</b>
    <small>${!t ? 'Vendida' : t.x !== r.x || t.y !== r.y ? 'Ahora en ' + label(t.x, t.y) : r.hits ? r.hits + (r.hits === 1 ? ' impacto' : ' impactos') : 'Sin impactos'}</small>
   </span>
   <span class="damage-score" data-piece="${r.type}"><b>${r.damage.toLocaleString('es-ES')}</b>
     <i><i style="width:${(100 * r.damage) / high}%"></i></i>
   </span>
   <span class="kill-score">${r.kills}${r.kills === 1 ? ' baja' : ' bajas'}</span>
  </${tag}>`;
    })
    .join('');
  return `<details class="battle-log">
  <summary>Daño por pieza · ${live ? 'En combate' : 'Oleada ' + report.n}</summary>
  <div class="log-sums"><span>${total.toLocaleString('es-ES')} de daño</span><span>${icon('gold')} +${report.gold}</span><span>${icon('heart')} −${report.loss}</span></div>
  <div class="log-rows">${rows}</div>
  <small>${live ? 'Solo cuenta la vida que quitó cada golpe.' : 'Elige una pieza para verla en el tablero. Solo cuenta el daño efectivo.'}</small></details>`;
}
export const isBook = (name) => Object.hasOwn(tabs, name);
const ranks = [1, 2, 3];
function rankInfo(g, type, level, price, statBar) {
  const cost = level === 1 ? TYPES[type].cost : g.cost({ type, level: level - 1 });
  const stat = g.stats({ type, level });
  const visible = level === 1 ? '' : 'hidden';
  return {
    amount: `<span data-compare="${level}" ${visible}>${level === 1 ? '' : '<small>Mejora</small>'}${price(cost)}</span>`,
    stats: `<div data-compare="${level}" ${visible}>${statBar(stat.damage, stat.delay)}</div>`,
    title: `${TYPES[type].name} de nivel ${level}. ${stat.damage} de daño. ${level === 1 ? 'Compra' : 'Mejora'} por ${cost} de oro.`,
  };
}
export function compareRank(button) {
  const level = button.dataset.rank,
    card = button.closest('.rank-card');
  if (!card || button.getAttribute('aria-pressed') === 'true') return;
  for (const node of card.querySelectorAll('[data-compare]')) node.hidden = node.dataset.compare !== level;
  for (const node of card.querySelectorAll('[data-rank]'))
    node.setAttribute('aria-pressed', String(node === button));
  card.querySelector('.diagram .portrait').replaceWith(button.querySelector('.portrait').cloneNode(true));
  return card;
}
export function handbook(g, mode, record, { icon, diagram, portrait, relicIcon, price, close, statBar }) {
  const nav = `<div class="book-cover">${close}
 <h2 id="modal-heading">${names[mode]}</h2>
 <nav class="navtabs" aria-label="Manual de juego">${Object.entries(tabs)
   .map(
     ([id, title]) =>
       `<button class="tab ${id === mode ? 'on' : ''}" data-cmd="${id}" aria-pressed="${id === mode}">${title}</button>`,
   )
   .join('')}</nav></div>`;
  const wrap = (body) => nav + '<div class="book-page">' + body + '</div>';
  if (g.challenge && mode === 'guide')
    return wrap(
      `<div class="guide-row">${relicIcon('aim')}<div><h3>Una vida, una oleada</h3><p>Elige la posición de las piezas y pulsa Probar defensa. Si se escapa un solo rival, perderás el intento.</p></div></div><div class="guide-row">${diagram('rook')}<div><h3>Prueba otra formación</h3><p>Solo puedes cambiar tu defensa antes del combate. Al vender recuperas todo el oro. No hay hielo ni ingresos por bajas. Las sinergias siguen activas.</p></div></div><div class="guide-row">${icon('world')}<div><h3>Vuelve cuando quieras</h3><p>Los intentos son ilimitados. Gana con la mayor cantidad de oro sin gastar. Pulsa Mundos para volver a tu partida. Cada día a las 00:00 UTC cambia el reto.</p></div></div>`,
    );
  if (g.challenge && mode === 'gifts')
    return wrap(
      '<p class="guide-lead">El reto de hoy se resuelve sin reliquias. En campaña, la primera se obtiene tras la oleada 3.</p>',
    );
  if (mode === 'guide') {
    return wrap(`<p class="guide-lead">Defiende el castillo durante <b>${g.goal} oleadas</b>. Si ganas, puedes seguir en infinito.</p>
   <div class="list">
    <div class="guide-row">${diagram('rook')}<div><h3>Busca una buena línea de tiro</h3>
     <p>Elige una pieza y una casilla libre. Los círculos marcan el camino que cubres. El botón de diana cuenta cuántas piezas alcanzan cada casilla. Puedes arrastrar la carta o, en móvil, volver a tocar la casilla para confirmar.</p></div></div>
    <div class="guide-row"><div class="duo">${portrait('bishop')}${portrait('rook')}</div><div><h3>Combina, mejora o mueve</h3>
     <p>Junta dos piezas distintas para activar su sinergia. Toca una pieza para mejorarla o venderla por el 75 % de lo invertido. Entre oleadas puedes moverla y deshacer cambios.</p></div></div>
    <div class="guide-row">${relicIcon('frost')}<div><h3>Reserva el hielo</h3>
     <p>Consulta la próxima oleada desde el contador. Tus piezas disparan solas. Una vez por oleada, puedes congelar a los enemigos durante ${g.has('frost') ? 5 : 3} segundos.</p></div></div>
    </div>
    <details class="instructions"><summary>Controles de teclado</summary><div>${keyMap.map(([key, cmd]) => `<span><kbd>${key}</kbd> ${cmd}</span>`).join('')}</div></details>`);
  }
  if (mode === 'pieces')
    return wrap(
      `<p class="guide-lead">Elige un nivel para comparar el daño y el coste de la mejora.</p><div class="list pieces-list">${KEYS.map(
        (type) => {
          const d = TYPES[type];
          const info = ranks.map((level) => rankInfo(g, type, level, price, statBar));
          return `<div class="c-row rank-card" data-piece="${type}">${diagram(type)}
   <div class="rank-caption">
   <h3>${d.name}<span class="rank-price">${info.map((r) => r.amount).join('')}</span></h3>
   <span class="pattern">${d.pattern}</span><p>${d.skill}</p>
   <div class="rank-stats" aria-live="polite">${info.map((r) => r.stats).join('')}</div></div>
   <div class="rank-track" role="group" aria-label="Niveles de ${d.name}">${ranks.map((level, i) => `<button data-rank="${level}" aria-label="${info[i].title}" aria-pressed="${level === 1}">${portrait(type, level)}<span><small>Nivel </small>${level}</span></button>`).join('')}</div></div>`;
        },
      ).join(
        '',
      )}</div><p class="tip">Los valores incluyen tus reliquias. Las sinergias dependen de las piezas vecinas.</p>`,
    );
  if (mode === 'pairs')
    return wrap(
      `<p class="guide-lead">Junta las piezas por un lado o una esquina. Cada sinergia se aplica una vez por pieza.</p><div class="list pair-list">${Object.entries(
        PAIRS,
      )
        .map(
          ([
            id,
            d,
          ]) => `<div class="c-row ${g.active.has(id) ? 'active' : ''}"><div class="duo">${portrait(d.pair[0])}${portrait(d.pair[1])}</div><div>
  <h3>${d.name} ${g.active.has(id) ? `<span class="is-active">${icon('check')} Activa</span>` : ''}</h3>
  <span class="pattern">${d.pair.map((k) => TYPES[k].name).join(' + ')}</span><p>${d.info}</p></div></div>`,
        )
        .join('')}</div>`,
    );
  if (mode === 'wave') {
    const fighting = g.phase === 'fight';
    const current = fighting ? [...g.units.map((e) => e.type), ...g.queue] : g.schedule();
    const counts = groupFoes(current);
    const main = ['empress', 'king', 'herald', 'shade', 'wall', 'rider', 'pawn'].find((k) => counts.has(k));
    const next = g.endless || g.n < g.goal ? groupFoes(g.schedule(g.n + 1)) : null;
    const tip = g.challenge
      ? 'Tienes una vida. Detén a todo el ejército sin usar hielo.'
      : g.endless
        ? g.incoming.tip
        : forecasts[main];
    const level = g.endless
      ? `<small>+${(100 * g.incoming.growth).toLocaleString('es-ES', { maximumFractionDigits: 1 })} % de vida esta oleada · Récord de ${record.best}</small>`
      : '';
    return wrap(`<div class="threat ${g.endless ? 'survival' : ''}">
    <b>${icon(g.endless ? 'infinity' : 'sword')}${g.challenge ? g.challenge.name : g.endless ? g.incoming.title : 'Oleada ' + g.n + ' de ' + g.goal} · ${current.length} ${current.length === 1 ? 'enemigo' : 'enemigos'}${fighting ? ' en juego' : ''}</b>
    <p>${tip || 'Protege tu castillo.'}</p>${level}</div>
    ${battleLog(g, portrait, icon)}<div class="list bestiary">${Array.from(counts, ([id, num]) => {
      const f = FOES[id],
        loss = g.loss(id);
      const hp = Math.round(g.incoming.hp * f.hp * (f.boss ? g.incoming.bossFactor : 1));
      return `<div class="c-row ${f.boss ? 'boss' : ''}">${portrait(id)}<div>
      <h3>${f.name} × ${num}</h3>
      <span class="pattern">${hp} de salud · ${loss} ${loss === 1 ? 'vida' : 'vidas'} al escapar</span>
      <p>${f.desc}</p></div></div>`;
    }).join('')}</div>
    ${next ? `<div class="next-foes"><b>Después</b>${Array.from(next, ([id, n]) => `<span class="troop" title="${FOES[id].name}">${portrait(id)}${n}</span>`).join('')}</div>` : g.challenge ? '<p class="tip">Vuelve a intentarlo con otra formación sin gastar oro al recolocar.</p>' : '<p class="tip">Supera el último asalto y desbloquea el modo infinito.</p>'}`);
  }
  const n = nextGift(g);
  const prize = (id) =>
    `<div class="c-row" data-dye="${relics[id][0]}">${relicIcon(id)}<div><h3>${GIFTS[id].name}</h3><p>${GIFTS[id].info}</p></div></div>`;
  return wrap(`<p class="guide-lead">${n ? 'Supera la oleada <b>' + n + '</b> para recibir ' + (g.perks.length ? 'otra reliquia.' : 'tu primera reliquia.') : 'Has elegido todas las reliquias de esta partida.'}</p>
   <div class="list prizes">${g.perks.map(prize).join('')}</div>
   <details class="instructions" ${g.perks.length === 0 ? 'open' : ''}><summary>Otras reliquias</summary>
   <div class="list prizes">${Object.keys(GIFTS)
     .filter((id) => !g.has(id))
     .map(prize)
     .join('')}</div></details>`);
}
