import { TYPES, KEYS, GIFTS, PAIRS, FOES, rewardAt } from './game.js';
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
export const isBook = (name) => Object.hasOwn(tabs, name);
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
  if (mode === 'guide') {
    return wrap(`<p class="guide-lead">Defiende el castillo durante <b>${g.goal} oleadas</b>. Si ganas, puedes seguir en infinito.</p>
   <div class="list">
    <div class="guide-row">${diagram('rook')}<div><h3>Busca una buena línea de tiro</h3>
     <p>Elige una pieza y una casilla libre. Los círculos marcan el camino que cubres. Puedes arrastrar la carta o, en móvil, volver a tocar la casilla para confirmar.</p></div></div>
    <div class="guide-row"><div class="duo">${portrait('bishop')}${portrait('rook')}</div><div><h3>Combina, mejora o mueve</h3>
     <p>Junta dos piezas distintas para activar su sinergia. Toca una pieza para mejorarla o venderla por el 75 % de lo invertido. Entre oleadas puedes moverla y deshacer cambios.</p></div></div>
    <div class="guide-row">${relicIcon('frost')}<div><h3>Reserva el hielo</h3>
     <p>Consulta la próxima oleada desde el contador. Tus piezas disparan solas. Una vez por oleada, puedes congelar a los enemigos durante ${g.has('frost') ? 5 : 3} segundos.</p></div></div>
    </div>
    <details class="instructions"><summary>Controles de teclado</summary><div>${keyMap.map(([key, cmd]) => `<span><kbd>${key}</kbd> ${cmd}</span>`).join('')}</div></details>`);
  }
  if (mode === 'pieces')
    return wrap(
      `<div class="list pieces-list">${KEYS.map((type) => {
        const d = TYPES[type];
        return `<div class="c-row">${diagram(type)}<div>
   <h3>${d.name} ${price(d.cost)}</h3><span class="pattern">${d.pattern}</span>
   <p>${d.skill}</p>${statBar(d.damage, d.delay)}</div></div>`;
      }).join('')}</div><p class="tip">Valores de nivel 1. Los aliados no bloquean los disparos.</p>`,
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
    const tip = g.endless ? g.incoming.tip : forecasts[main];
    const level = g.endless
      ? `<small>+${(100 * g.incoming.growth).toLocaleString('es-ES', { maximumFractionDigits: 1 })} % de vida esta oleada · Récord de ${record.best}</small>`
      : '';
    return wrap(`<div class="threat ${g.endless ? 'survival' : ''}">
    <b>${icon(g.endless ? 'infinity' : 'sword')}${g.endless ? g.incoming.title : 'Oleada ' + g.n + ' de ' + g.goal} · ${current.length} ${current.length === 1 ? 'enemigo' : 'enemigos'}${fighting ? ' en juego' : ''}</b>
    <p>${tip || 'Protege tu castillo.'}</p>${level}</div>
    <div class="list bestiary">${Array.from(counts, ([id, num]) => {
      const f = FOES[id],
        loss = g.loss(id);
      const hp = Math.round(g.incoming.hp * f.hp * (f.boss ? g.incoming.bossFactor : 1));
      return `<div class="c-row ${f.boss ? 'boss' : ''}">${portrait(id)}<div>
      <h3>${f.name} × ${num}</h3>
      <span class="pattern">${hp} de salud · ${loss} ${loss === 1 ? 'vida' : 'vidas'} al escapar</span>
      <p>${f.desc}</p></div></div>`;
    }).join('')}</div>
    ${next ? `<div class="next-foes"><b>Después</b>${Array.from(next, ([id, n]) => `<span class="troop" title="${FOES[id].name}">${portrait(id)}${n}</span>`).join('')}</div>` : '<p class="tip">Supera el último asalto y desbloquea el modo infinito.</p>'}`);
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
