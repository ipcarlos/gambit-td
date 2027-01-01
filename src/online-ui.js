import { KEYS, MAPS, GIFTS, FOES, TYPES, label } from './game.js';
import { icon, portrait, relicIcon } from './ui.js';

export const attacks = [
  [40, 'pawn', 5],
  [75, 'rider', 3],
  [100, 'wall', 3],
  [130, 'shade', 3],
  [180, 'herald', 2],
  [300, 'king', 1],
];
const levels = ['Aprendiz', 'Real', 'Heroica'];
const titles = { coop: 'Alianza de Reyes', duel: 'Duelo de Reyes' };
export const btn = (op, name, theme = 'quiet', off = false) =>
  `<button type="button" class="${theme}" data-net="${op}" ${off ? 'disabled' : ''}>${name}</button>`;
const row = (...parts) => `<div class="net-row">${parts.join('')}</div>`;
const small = (s) => `<p class="net-copy">${s}</p>`;
const coins = (n) => `<span class="net-value">${icon('gold')}${n}</span>`;
const close = btn('close', '×', 'net-close');
const nameplate = (p, i, me) =>
  `<div class="net-player team${i}">${portrait(p.avatar, p.rank)}<div><b>${p.name}${i === me ? ' · Tú' : ''}</b><span>${p.away > 8 ? 'Reconectando…' : p.ready ? '¡Listo!' : p.gold == null ? 'En la sala' : coins(p.gold) + ' · ' + p.damage.toLocaleString('es') + ' daño'}</span></div></div>`;
const seats = (r) => row(...r.players.map((p, i) => nameplate(p, i, r.me)));
const share = (code) =>
  row(`<strong class="net-code">${code}</strong>`, btn('copy', 'Copiar enlace', 'primary'));
const heading = (title, body, exit = true) =>
  `<div class="net-heading"><h2 id="net-title">${title}</h2>${exit ? close : ''}</div><div class="net-body">${body}</div>`;
const duo = (a, b) => `<div class="net-art">${portrait(a, 2)}${portrait(b, 3)}</div>`;
function lobby(net) {
  const { invite, avatar, mode, map, level, name } = net;
  const player = `<div class="net-identity"><label>Tu nombre<input id="netName" maxlength="16" autocomplete="nickname" value="${name}"/></label><div class="net-avatars">${KEYS.map((t) => btn('avatar-' + t, `<span role="img" aria-label="${TYPES[t].name}" title="${TYPES[t].name}">${portrait(t)}</span>`, 'token ' + (t === avatar ? 'picked' : ''))).join('')}</div></div>`;
  const join = row(
    `<input id="netCode" aria-label="Código de sala" placeholder="Código de sala" maxlength="6" value="${invite}">`,
    btn('join', 'Entrar', 'quiet'),
  );
  if (invite)
    return heading(
      'Invitación privada',
      player +
        share(invite) +
        small('Elige tu nombre y pieza para unirte a la partida.') +
        row(btn('home', 'Otra sala'), btn('join', 'Entrar en la sala', 'primary')),
    );
  const banner = (id, title, sub, art) =>
    btn(
      'mode-' + id,
      art + `<span><b>${title}</b><small>${sub}</small></span>`,
      'net-banner ' + id + (mode === id ? ' picked' : ''),
    );
  const modes = row(
    banner('coop', titles.coop, 'Juntos · Un castillo', duo('rook', 'bishop')),
    banner('duel', titles.duel, '1 contra 1 · Dos tableros', duo('knight', 'queen')),
  );
  const world = `<div class="net-setup"><div class="net-map slot-art" data-world="${map}"><i class="world-board"></i>${btn('prev', '‹', 'arrow')}<b>${MAPS[map].name}</b>${btn('next', '›', 'arrow')}</div><button class="net-level" data-net="level"><small>Dificultad</small>${levels[level]} ↻</button></div>`;
  return heading(
    'Jugar online',
    player +
      modes +
      world +
      row(
        btn('create', 'Crear sala', 'primary'),
        btn('quick', mode === 'coop' ? 'Buscar aliado' : 'Buscar rival'),
      ) +
      `<div class="net-bottom">${join}<div>${btn('cup', 'Copa de 4', 'net-link')}${btn('profile', 'Mi perfil', 'net-link')}</div></div>` +
      small('Tu perfil se guarda en este navegador. El nombre aparece en la clasificación de duelos.'),
  );
}
function bracket(c) {
  const final = c.games[2];
  return heading(
    'Copa de Reyes',
    (!c.games.length
      ? share(c.code) +
        small('Comparte el enlace con tres amigos. Al completar las cuatro plazas empiezan las semifinales.')
      : '') +
      row(...Array.from({ length: 4 }, (_, i) => `<b>${i + 1} · ${c.players[i] || 'Libre'}</b>`)) +
      c.games
        .map((g, i) =>
          row(
            `<b>${['Semifinal 1', 'Semifinal 2', 'Final'][i]}</b><span>${g.players.join(' vs ')}</span>`,
            g.winner == null
              ? g.code
                ? btn('enter-' + g.code, 'Jugar', 'primary')
                : btn('see-' + g.watch, 'Ver')
              : 'Gana ' + g.players[g.winner],
          ),
        )
        .join('') +
      (final?.winner != null ? `<h3>Campeón · ${final.players[final.winner]}</h3>` : '') +
      row(btn('solo', 'Salir al tablero')),
    false,
  );
}
function scores({ profile: p, ladder }) {
  return heading(
    'Mi perfil',
    row(
      portrait(p.avatar || 'rook', Math.min(3, 1 + Math.floor(p.won / 3))),
      `<b>${p.score} puntos</b><span>${p.won} victorias de ${p.played}</span><span>Récord · ${p.record}</span>`,
    ) +
      small('Tu avatar asciende con 3 y 6 victorias. Los duelos con combate puntúan.') +
      `<div class="net-columns"><div><h3>Últimas partidas</h3>${p.history.map((g) => row(g.name, g.outcome + ' · ' + g.wave)).join('') || 'Aún sin partidas'}</div><div><h3>Clasificación</h3>${ladder.map((v, i) => row(i + 1 + '. ' + v.name, v.score)).join('') || 'Aún sin duelos'}</div></div>` +
      row(btn('home', 'Volver')),
  );
}
export function content(net) {
  const { screen, room: r, cup } = net;
  if (screen === 'lobby') return lobby(net);
  if (screen === 'profile') return scores(net.scores);
  if (screen === 'bracket') return bracket(cup);
  if (screen === 'failed')
    return heading(
      'Sin conexión',
      small('No se pudo recuperar la sala. Comprueba tu conexión o vuelve a entrar con otro código.') +
        row(btn('retry', 'Reintentar'), btn('solo', 'Salir')),
      false,
    );
  if (!r) return '';
  const { me, players, boards, phase } = r,
    coop = r.mode === 'coop',
    watch = me < 0,
    p = players[me],
    q = players[1 - me];
  const title = titles[r.mode],
    quit = btn('leave', watch ? 'Salir' : 'Abandonar', 'net-link');
  const back = net.cup ? btn('bracket', 'Volver a la copa') : '';
  const details = small(MAPS[r.map].name + ' · ' + levels[r.level] + ' · Oleada ' + r.wave);
  const guide = small(
    coop
      ? 'Cada uno controla las piezas de su color. El oro ganado se reparte. Compartís el hielo y alternáis la elección de reliquias. Para intercambiar dos piezas, toca Enroque y elige una de cada jugador.'
      : 'Defiende tu castillo durante 30 oleadas y después en muerte súbita. Cada preparación permite un envío que aumenta tus ingresos. Los refuerzos no dan oro al rival.',
  );
  if (phase === 'wait' && watch)
    return heading(title, details + seats(r) + small('Esperando al segundo jugador…') + quit, false);
  if (phase === 'wait')
    return heading(
      title,
      details +
        seats(r) +
        (r.queue
          ? small('Buscando pareja en este mundo y dificultad…')
          : share(r.code) + small('Tu amigo puede abrir el enlace o escribir el código en Jugar online.')) +
        guide +
        row(btn('watchlink', 'Invitar espectador'), quit),
      false,
    );
  if (screen === 'confirm')
    return heading(
      '¿Abandonar?',
      small('La partida terminará para los dos.') +
        row(btn('close', 'Seguir jugando', 'primary'), btn('leave', 'Abandonar')),
    );
  if (r.paused)
    return heading(
      'Recuperando conexión',
      seats(r) +
        small(
          'Partida en pausa. Quedan ' +
            Math.max(0, 90 - Math.max(...players.map((p) => p.away))) +
            ' s para volver desde el mismo navegador.',
        ) +
        row(quit),
      false,
    );
  if (phase === 'end') {
    const win = r.result === 'won' || r.result === me;
    const result =
      r.result === 'draw'
        ? 'Empate'
        : win
          ? '¡Victoria!'
          : watch && typeof r.result === 'number'
            ? 'Gana ' + players[r.result].name
            : 'Derrota';
    const again = !watch && !r.cup && !players.some((p) => p.left);
    return heading(
      result,
      `<div class="net-medal">${win ? relicIcon('trophy') : portrait('king')}</div>` +
        details +
        seats(r) +
        small(r.reason) +
        (again
          ? row(
              r.result === 'won'
                ? btn(
                    'infinite',
                    p.ready ? 'Esperando…' : q.ready ? 'Aceptar infinito' : 'Seguir en infinito',
                    'primary',
                    p.ready,
                  )
                : '',
              btn(
                'again',
                p.again ? 'Esperando…' : q.again ? 'Aceptar revancha' : 'Revancha',
                'quiet',
                p.again,
              ),
            )
          : '') +
        row(back, btn('leave', 'Salir al tablero')),
      false,
    );
  }
  if (phase === 'gift') {
    const b = boards[net.side],
      turn = !watch && (coop ? r.turn === me : !!b.choices.length);
    return heading(
      turn ? 'Elige una reliquia' : 'Esperando a ' + players[coop ? r.turn : watch ? net.side : 1 - me].name,
      details +
        (!coop ? small(r.seconds + ' s · Si se acaba el tiempo se elige la primera.') : '') +
        row(
          ...b.choices.map((g) =>
            btn(
              'gift-' + g,
              relicIcon(g) + `<b>${GIFTS[g].name}</b><span>${GIFTS[g].info}</span>`,
              'net-reward',
              !turn,
            ),
          ),
        ) +
        row(quit),
      false,
    );
  }
  if (screen === 'attacks')
    return heading(
      'Enviar refuerzos',
      small(
        'Aparecen a mitad de la oleada ' +
          r.wave +
          '. Un envío por ronda. Ingreso actual +' +
          p.income +
          ' de oro por oleada.',
      ) +
        `<div class="net-attacks">${attacks.map(([cost, k, n], i) => btn('attack-' + i, portrait(k) + `<b>${n} × ${FOES[k].name}</b>${coins(cost)}<small>+${2 + i} por ronda</small>`, 'net-reward', cost > p.gold || p.attack != null || phase !== 'build')).join('')}</div>` +
        row(btn('close', 'Volver')),
    );
  if (screen === 'offer' && r.offer) {
    const offer = r.offer,
      mine = me === offer.me;
    return heading(
      'Enroque',
      small('Las piezas cambian de dueño y se quedan en su casilla.') +
        row(
          ...offer.ids.map((id) => {
            const t = boards[0].towers.find((t) => t.id === id);
            return portrait(t.type, t.level) + TYPES[t.type].name + ' ' + label(t.x, t.y);
          }),
        ) +
        row(
          mine ? 'Esperando respuesta' : btn('accept', 'Aceptar', 'primary'),
          btn('reject', mine ? 'Cancelar' : 'Rechazar'),
        ),
    );
  }
  return heading(
    title,
    details +
      seats(r) +
      guide +
      (!watch && coop
        ? row(
            btn('give', 'Dar 20 de oro', 'quiet', p.gold < 20),
            btn('ping', 'Señalar'),
            btn(r.offer ? 'offer' : 'trade', 'Enroque', 'quiet', phase !== 'build'),
          )
        : '') +
      row(
        btn('close', 'Continuar', 'primary'),
        btn('watchlink', 'Invitar espectador'),
        watch ? quit : btn('confirm', 'Abandonar', 'net-link'),
      ) +
      small('El juego sigue en marcha mientras consultas este menú.'),
  );
}
export function sidebar(net) {
  const r = net.room,
    { me, players, phase, boards } = r;
  const watch = me < 0,
    coop = r.mode === 'coop',
    p = players[me],
    other = net.readonly ? net.side : coop ? 1 - me : 1 - net.side,
    q = players[other];
  const view = net.readonly
    ? 'Viendo a ' + players[net.side].name
    : (coop ? 'Aliado' : 'Rival') + ' · ' + q.name;
  const info = coop ? coins(q.gold) : icon('heart') + boards[net.readonly ? net.side : other].hp;
  let controls = '';
  if (!coop)
    controls =
      btn('view', net.readonly ? 'Cambiar vista' : 'Ver rival') +
      (!net.readonly && phase === 'build'
        ? btn('attacks', p.attack == null ? 'Atacar' : 'Enviado', 'primary', p.attack != null)
        : '');
  else if (!watch)
    controls =
      btn('ping', net.intent ? 'Cancelar' : 'Señalar') +
      (phase === 'fight'
        ? btn('power', me ? 'Escudo · 3 s' : 'Furia · 6 s', 'primary', p.used)
        : btn('give', 'Dar 20', 'quiet', p.gold < 20));
  const sent = !coop && players[1 - net.side].attack;
  const extra =
    sent !== false && sent != null
      ? `<strong>+${attacks[sent][2]} × ${FOES[attacks[sent][1]].name}</strong>`
      : '';
  const status = coop
    ? boards[0].ward > 0
      ? 'Escudo'
      : boards[0].boost > 0
        ? 'Furia'
        : r.offer && !watch
          ? btn('offer', 'Enroque')
          : ''
    : r.wave > 30
      ? 'Muerte súbita'
      : '';
  return `<button data-net="menu" class="net-rival team${other}">${portrait(net.readonly ? players[net.side].avatar : q.avatar, net.readonly ? players[net.side].rank : q.rank)}<span>${view}<small>${info} ${q.ready ? 'Listo' : ' '} ${phase === 'build' && r.seconds ? r.seconds + ' s' : ''}</small></span></button><div>${controls}</div>${extra}${status}`;
}
