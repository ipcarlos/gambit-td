import { MAPS, FOES } from './game.js';

function localDate(record) {
  const date = new Date(record.quest.day * 86400000);
  return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' });
}
export function entry(record, { icon, relicIcon }) {
  const { quest, best } = record;
  return `<button class="daily-entry" data-cmd="brief">
    ${relicIcon('aim')}<span><b>Reto diario</b><span>${quest.name} · ${best !== null ? 'Resuelto' : 'Una oleada'}</span></span>
    ${icon(best !== null ? 'check' : 'play')}
   </button>`;
}
export function challengeBrief(g, record, { icon, relicIcon, portrait, close }) {
  const { quest: q, best, attempts } = record;
  const rows = new Map();
  for (const kind of q.units) rows.set(kind, (rows.get(kind) ?? 0) + 1);
  const troops = Array.from(
    rows,
    ([name, n]) =>
      `<span class="troop" title="${FOES[name].name}" aria-label="${FOES[name].name} por ${n}">${portrait(name)}${n}</span>`,
  ).join('');
  return `<div class="trial-screen">${close}
   <div class="trial-hero" data-world="${q.map}">
    <div class="world-board"></div>
    ${relicIcon('aim')}
    <div class="spot-title"><h2 id="modal-heading">Reto diario</h2><span>${localDate(record)}</span></div>
   </div>
   <div class="trial-info"><h3>${q.name}</h3>
   <div class="trial-location">${MAPS[q.map].name}</div>
   <div class="trial-budget"><span>${icon('gold')} ${q.budget}</span><span>${icon('heart')} 1</span><span>${icon('sword')} ${q.units.length} enemigos</span></div>
   <div class="next-foes">${troops}</div>
   <p>Detén a todos en una sola oleada. Recuperas el precio completo al vender. Cuando empiece la prueba, no podrás cambiar la formación ni usar hielo.</p>
   <p class="daily-note">${best === null ? (attempts ? 'Intentos de hoy · ' + attempts : 'Tu campaña se guarda por separado.') : 'Mejor marca · ' + best + ' de oro sin gastar'}</p>
   ${g.challenge ? `<button data-cmd="close" class="primary">${icon('play')} Seguir con el reto</button><button class="quiet" data-cmd="leaveDaily">${icon('world')} Volver a mi partida</button>` : `<button class="primary" data-cmd="trial">${icon('play')} ${record.layout.length ? 'Retomar el reto' : 'Jugar el reto'}</button><button class="quiet" data-cmd="maps">${icon('world')} Mundos</button>`}
   </div>
  </div>`;
}
export function challengeResult(g, record, { icon, portrait, relicIcon, laurels, sparkles }) {
  const success = g.phase === 'won';
  const tip = success
    ? 'Intenta gastar menos oro con otra defensa.'
    : {
        rider: 'Prueba la prioridad Más rápido para que no se te escape el jinete.',
        pawn: 'Alinea una torre con una recta para atravesar el grupo de peones.',
        herald: 'Con la prioridad Apoyo, tus piezas disparan antes a los alfiles guardianes.',
        shade: 'El espectro resiste el control. Combina una torre y una dama para aumentar su daño.',
        empress: 'Ataca a la dama antes de que acelere. Prueba la prioridad Más vida.',
        king: 'Un caballo junto a una torre atraviesa la armadura del rey.',
        wall: 'Une una torre y un caballo para atravesar la armadura de los bastiones.',
      }[g.lastEscape] || 'Mueve tus piezas para cubrir más camino.';
  const keep = `<button class="primary" data-cmd="replay">${icon('reload')} ${success ? 'Mejorar mi marca' : 'Ajustar defensa'}</button>`;
  const back = `<button class="${success ? 'primary' : 'quiet world-select'}" data-cmd="leaveDaily">${icon('world')} Volver a mi partida</button>`;
  return `<div class="result-scene trial-end ${success ? 'success' : 'defeat'}">
    ${success ? `<div class="trophy" aria-hidden="true">${laurels}${relicIcon('aim')}${sparkles}</div>` : `<div class="fallen">${portrait(g.lastEscape || 'pawn')}</div>`}
    <h2 id="modal-heading">${success ? '¡Reto resuelto!' : '¡Se ha escapado!'}</h2>
    <div class="conquest"><h3>${record.quest.name}</h3><span>Reto del ${localDate(record)}</span></div>
    <div class="report"><h3>${success ? 'Mejor ahorro · ' + record.best + ' de oro' : g.kills + ' de ' + record.quest.units.length + ' derrotados'}</h3>
    <div class="end-stats"><span><strong>${g.towers.length}</strong>Piezas</span><span><strong>${g.gold}</strong>Oro libre</span><span><strong>${record.attempts}</strong>Intentos</span></div></div>
    <div class="victory-actions">${success ? back : keep}<p>${tip}</p>${success ? keep.replace('class="primary"', 'class="quiet world-select"') : back}</div>
  </div>`;
}
