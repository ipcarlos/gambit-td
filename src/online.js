import { Game, position, assault, label, KEYS } from './game.js';
import { storage } from './journal.js';
import { $ } from './ui.js';
import { content, sidebar } from './online-ui.js';

const random = (n) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => x.toString(16).padStart(2, '0')).join('');
const safe = (n) =>
  String(n ?? '')
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .slice(0, 16);
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const home = 'https://carlosizquierdo.es/gambit-td/';
const api = local ? new URL('arena.php', location.href) : home + 'arena.php';
const team = ['azul', 'naranja'];

export class Online {
  constructor(bridge) {
    this.bridge = bridge;
    this.token = storage.read('gambit.token') || random(32);
    this.stored = storage.write('gambit.token', this.token);
    this.name = safe(storage.read('gambit.name')) || 'Rey ' + String(Math.floor(100 + Math.random() * 900));
    this.avatar = storage.read('gambit.avatar');
    if (!KEYS.includes(this.avatar)) this.avatar = 'rook';
    this.mode = 'coop';
    this.level = 1;
    this.map = 0;
    this.side = 0;
    this.invite = '';
    this.screen = '';
    this.panel = $('#arena');
    this.bar = $('#netHud');
    this.queue = [];
    this.since = 0;
    for (const node of [this.panel, this.bar])
      node.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const op = ev.target.closest('[data-net]')?.dataset.net;
        if (op) this.click(op);
      });
    $('#online').onclick = () => this.open();
    this.panel.addEventListener('input', (ev) => {
      if (ev.target.id === 'netName') this.name = safe(ev.target.value);
      if (ev.target.id === 'netCode')
        this.inputCode = ev.target.value.toUpperCase().replace(/[^A-Z2-9]/g, '');
    });
    window.addEventListener('online', () => this.pump());
    window.addEventListener('hashchange', () => {
      if (!this.active) this.boot();
    });
  }
  get active() {
    return !!this.game;
  }
  get readonly() {
    return this.room?.me < 0 || (this.side !== this.room?.me && this.room?.mode === 'duel');
  }
  get locked() {
    return !!this.screen;
  }
  boot() {
    const match = /^#(sala|ver)=([a-z0-9]+)$/i.exec(location.hash);
    if (!match) return;
    if (match[1] === 'ver') {
      this.watch = match[2];
      this.send('watch');
      return;
    }
    const code = match[2].toUpperCase();
    if (code === storage.read('gambit.current') || code === storage.read('gambit.cup'))
      this.send('sync', { code });
    else {
      this.invite = code;
      this.open();
    }
  }
  open() {
    if (location.protocol === 'file:') {
      window.open(home + '#online', '_blank', 'noopener');
      return;
    }
    this.show(this.active ? 'menu' : 'lobby');
    if (!this.stored) this.note('Activa el almacenamiento local para recuperar tu plaza.');
  }
  note(text) {
    const box = $('#netNote');
    box.textContent = text;
    box.hidden = false;
    clearTimeout(this.noteTimer);
    this.noteTimer = setTimeout(() => (box.hidden = true), 3200);
  }
  show(screen) {
    const changed = this.screen !== screen;
    this.screen = screen;
    if (changed && screen) $('#netNote').hidden = true;
    if (!screen && changed && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const ghost = this.panel.cloneNode(true);
      ghost.inert = true;
      ghost.removeAttribute('id');
      ghost.className = 'net-ghost';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
      ghost.querySelectorAll('[data-net]').forEach((n) => n.removeAttribute('data-net'));
      document.body.append(ghost);
      ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 145 }).finished.then(() => ghost.remove());
    }
    this.panel.hidden = !screen;
    $('#game').inert = !!screen;
    if (!screen) {
      this.panel.innerHTML = '';
      this.html = '';
      return;
    }
    const html = content(this);
    if (html !== this.html) {
      this.html = html;
      const old = this.panel.querySelector('section');
      const scroll = old?.scrollTop || 0;
      this.panel.innerHTML = `<section role="dialog" aria-modal="true" aria-labelledby="net-title" tabindex="-1" data-screen="${screen}">${html}</section>`;
      const el = this.panel.firstElementChild;
      if (changed) {
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
          el.animate(
            [
              { opacity: 0, transform: 'translateY(16px) scale(.93)' },
              { transform: 'scale(1.015)', offset: 0.75 },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 245, easing: 'ease-out' },
          );
        el.focus({ preventScroll: true });
      } else el.scrollTop = scroll;
      if (this.inputCode && $('#netCode')) $('#netCode').value = this.inputCode;
    }
  }
  exit() {
    clearTimeout(this.timer);
    storage.write('gambit.current', '');
    this.hash('');
    if (this.game || this.room || this.cup || this.watch) {
      location.reload();
      return;
    }
    this.queue = [];
    this.invite = '';
    this.show('');
  }
  hash(value) {
    history.replaceState(null, '', location.pathname + location.search + value);
  }
  async copy(watch) {
    const code = this.room?.code || this.cup?.code || this.invite;
    const url = location.href.split('#')[0] + (watch ? '#ver=' + this.room.watch : '#sala=' + code);
    try {
      await navigator.clipboard.writeText(url);
      this.note(watch ? 'Enlace de espectador copiado' : 'Invitación copiada');
    } catch {
      window.prompt('Copia este enlace', url);
    }
  }
  click(key) {
    const [op, v] = key.split('-');
    const r = this.room;
    switch (op) {
      case 'avatar':
        this.avatar = v;
        return this.show('lobby');
      case 'mode':
        this.mode = v;
        return this.show('lobby');
      case 'prev':
      case 'next':
        this.map = (this.map + (op === 'prev' ? 2 : 1)) % 3;
        return this.show('lobby');
      case 'level':
        this.level = (this.level + 1) % 3;
        return this.show('lobby');
      case 'home':
        this.invite = '';
        this.show('lobby');
        return;
      case 'close':
        if (['end', 'gift', 'wait'].includes(r?.phase) || r?.paused || this.screen === 'bracket') return;
        if (this.screen === 'profile') return this.show('lobby');
        if (!this.active) this.hash('');
        return this.show('');
      case 'copy':
      case 'watchlink':
        return this.copy(op === 'watchlink');
      case 'profile':
        return this.send('profile');
      case 'create':
      case 'join':
      case 'quick':
      case 'cup': {
        if (this.busy) return;
        const code = this.invite || this.inputCode;
        if (op === 'join' && code?.length !== 6)
          return this.note('Escribe las seis letras o números del código');
        this.name = this.name.trim();
        if (!this.name) return this.note('Escribe un nombre');
        storage.write('gambit.name', this.name);
        storage.write('gambit.avatar', this.avatar);
        const { name, avatar, mode, map, level } = this;
        this.send(op, { code, name, avatar, mode, map, level });
        return;
      }
      case 'enter':
        this.watch = null;
        this.send('sync', { code: v });
        return;
      case 'see':
        this.watch = v;
        this.send('watch', { code: v });
        return;
      case 'bracket':
        this.hash('#sala=' + this.cup.code);
        location.reload();
        return;
      case 'solo':
        if (this.screen === 'bracket' && !this.cup.games.length) return this.send('leave');
        this.exit();
        return;
      case 'retry':
        this.show('');
        return this.boot();
      case 'leave':
        if (this.watch) return this.exit();
        return this.send('leave');
      case 'menu':
      case 'confirm':
      case 'attacks':
      case 'offer':
        this.show(op);
        return;
      case 'attack':
        this.show('');
        this.send('attack', { index: Number(v) });
        return;
      case 'view':
        this.side = 1 - this.side;
        this.apply(this.room, true);
        return;
      case 'trade':
      case 'ping':
        this.show('');
        this.bridge.reset();
        this.intent = this.intent ? '' : op;
        this.from = null;
        this.note(
          !this.intent
            ? 'Cancelado'
            : op === 'trade'
              ? 'Elige una pieza tuya'
              : 'Toca una casilla para señalarla',
        );
        this.renderBar();
        return;
      case 'accept':
      case 'reject':
        this.show('');
        this.send(op, { id: r.offer.id });
        return;
      case 'gift':
        this.send('gift', { gift: v });
        return;
      case 'power':
      case 'give':
      case 'again':
      case 'infinite':
        this.show('');
        this.send(op);
        return;
    }
  }
  pick(p, t) {
    if (this.readonly) return true;
    if (this.intent === 'ping') {
      this.intent = '';
      this.renderBar();
      this.send('ping', { x: p.x, y: p.y });
      return true;
    }
    if (this.intent === 'reverse') {
      this.intent = '';
      this.renderBar();
      if (t?.owner === this.room.me) this.send('offer', { id: t.id, to: this.from.id });
      else this.note('Enroque cancelado');
      return true;
    }
    if (this.intent === 'trade') {
      if (!t || (t.owner === this.room.me) === !!this.from) {
        this.note('Elige una pieza ' + (this.from ? 'de tu aliado' : 'tuya'));
        return true;
      }
      if (!this.from) {
        this.from = t;
        this.note('Elige la pieza de tu aliado');
        return true;
      }
      this.intent = '';
      this.send('offer', { id: this.from.id, to: t.id });
      return true;
    }
    if (t && t.owner !== this.room.me) {
      if (
        this.room.phase === 'build' &&
        this.game.towers.some((u) => u.owner === this.room.me) &&
        !this.room.offer
      ) {
        this.intent = 'reverse';
        this.from = t;
        this.note('Enroque · Toca una pieza tuya para proponer el cambio');
        this.renderBar();
      } else this.note('Pieza de ' + this.room.players[t.owner].name + ' · Nivel ' + t.level);
      return true;
    }
    return false;
  }
  send(op, args = {}) {
    if (this.readonly && this.active && !['watch', 'sync', 'leave'].includes(op)) return;
    const r = this.room;
    const code = this.watch || r?.code || this.cup?.code;
    this.queue.push({ op, code, epoch: r?.epoch, wave: r?.wave, rid: random(8), ...args });
    this.pump();
  }
  async pump() {
    if (this.busy) return;
    clearTimeout(this.timer);
    const job =
      this.queue.shift() ||
      (this.room || this.cup
        ? { op: this.watch ? 'watch' : 'sync', code: this.watch || this.room?.code || this.cup.code }
        : null);
    if (!job) return;
    this.busy = true;
    let data,
      delay = 0;
    const controller = new AbortController(),
      limit = setTimeout(() => controller.abort(), 5500);
    try {
      const res = await fetch(api, {
        method: 'POST',
        credentials: 'omit',
        cache: 'no-store',
        signal: controller.signal,
        body: JSON.stringify({ ...job, token: this.token, since: this.since }),
      });
      if (!res.ok) throw Error();
      data = await res.json();
    } catch {
      this.note('Sin conexión · Reintentando…');
      if ((job.attempts || 0) < 2) {
        job.attempts = (job.attempts || 0) + 1;
        this.queue.unshift(job);
      } else if (!this.active) this.show('failed');
      delay = 1400;
    } finally {
      clearTimeout(limit);
      this.busy = false;
    }
    if (data) {
      if (data.error) this.note(data.error);
      if (data.closed || (job.op === 'leave' && !data.error)) return this.exit();
      if (data.profile) {
        this.scores = data;
        this.show('profile');
      } else if (data.cup) {
        this.cup = data.cup;
        storage.write('gambit.cup', this.cup.code);
        this.hash('#sala=' + this.cup.code);
        this.show('bracket');
        const game = this.cup.games.find((g) => g.code && g.winner == null);
        if (game) this.queue.push({ op: 'sync', code: game.code });
      } else if (data.room) this.apply(data.room);
      else if (['sync', 'watch'].includes(job.op)) {
        this.show('failed');
        return;
      }
    }
    if (this.queue.length || this.room || this.cup)
      this.timer = setTimeout(
        () => this.pump(),
        delay ||
          (this.queue.length
            ? 0
            : this.room?.phase === 'fight'
              ? 320
              : this.room?.phase === 'end'
                ? 1500
                : 840),
      );
  }
  apply(r, swap = false) {
    const old = this.room;
    const fresh = !this.game || swap || old.epoch !== r.epoch || old.code !== r.code;
    this.room = r;
    this.since = r.serial;
    if (!this.watch) {
      storage.write('gambit.current', r.code);
      this.hash('#sala=' + r.code);
      if (r.cup) {
        this.cup = { code: r.cup };
        storage.write('gambit.cup', r.cup);
      }
    } else this.hash('#ver=' + this.watch);
    if (r.phase === 'wait') {
      this.show('waiting');
      return;
    }
    const coop = r.mode === 'coop';
    if (!swap && fresh) this.side = coop ? 0 : Math.max(0, r.me);
    if (fresh) {
      this.game = new Game(r.map);
      this.game.teams = coop;
      document.body.classList.add('multiplayer');
      this.bar.hidden = false;
      this.intent = '';
    }
    const g = this.game,
      b = r.boards[this.side],
      seat = coop ? Math.max(0, r.me) : this.side;
    for (const k of ['hp', 'perks', 'kills', 'escaped', 'spell', 'count', 'frozen']) g[k] = b[k];
    g.gold = r.players[seat].gold;
    g.n = r.wave;
    g.incoming = assault(g.n, g.map);
    g.phase = r.phase === 'fight' ? 'fight' : 'build';
    g.queue = b.queue.map((s) => s.replace('+', ''));
    const reuse = (prev, next) => next.map((x) => Object.assign(prev.find((y) => y.id === x.id) || {}, x));
    g.towers = reuse(g.towers, b.towers);
    g.connect();
    g.tallies = new Map(g.towers.map((t) => [t.id, t.tally]));
    g.units = reuse(
      g.units,
      b.units.map((u) => {
        const prior = g.units.find((v) => v.id === u.id);
        const d = prior?.d ?? u.d;
        return { ...u, d, from: d, to: u.d, flash: 0, ...position(g.path, d) };
      }),
    );
    const now = performance.now();
    this.span = Math.max(0.1, Math.min(0.62, (now - (this.lastState ?? now)) / 1000));
    this.lastState = now;
    this.elapsed = 0;
    this.pace = Math.min(...r.players.map((p) => p.pace));
    const changed = fresh || old?.phase !== r.phase || r.paused !== old?.paused;
    if (changed) this.intent = '';
    if (!fresh)
      for (const ev of r.fx) {
        if (ev.side !== -1 && ev.side !== this.side) continue;
        if (ev.type === 'ping') {
          this.bridge.ping(ev);
          this.note(r.players[ev.me].name + ' · ' + label(ev.x, ev.y));
          continue;
        }
        if (ev.type === 'give') {
          this.note(r.players[ev.me].name + ' envía 20 de oro');
          continue;
        }
        if (ev.type === 'power') {
          this.note(ev.me ? 'Escudo · Sin pérdidas durante 3 s' : 'Furia · +45 % de daño durante 6 s');
          continue;
        }
        const t = g.towers.find((t) => t.id === ev.source);
        if (ev.source && !t) continue;
        const e = g.units.find((u) => u.id === ev.target) || {
          id: ev.target,
          type: ev.kind,
          hp: 0,
          ...position(g.path, ev.d ?? 0),
        };
        if (ev.type === 'hit') e.flash = 0.1;
        g.event(ev.type, { ...ev, t, e });
      }
    this.bridge.sync(g, fresh, changed, this.pace);
    this.renderBar();
    let screen = changed ? '' : this.screen;
    if (r.paused || ['end', 'gift'].includes(r.phase)) screen = r.paused ? 'lost' : r.phase;
    else if (r.offer && r.offer.id !== old?.offer?.id && r.offer.me !== r.me && r.me >= 0) screen = 'offer';
    else if (!r.offer && screen === 'offer') screen = '';
    if (screen !== this.screen || screen) this.show(screen);
    if (fresh && !this.watch)
      this.note(coop ? 'Tus piezas tienen la base ' + team[r.me] : 'Duelo · Prepara tu defensa');
  }
  renderBar() {
    const html = sidebar(this);
    if (html !== this.prev) {
      this.prev = html;
      this.bar.innerHTML = html;
    }
  }
  frame(dt) {
    const g = this.game;
    if (!g || this.room.paused) return;
    this.elapsed += dt;
    const mix = Math.min(1, this.elapsed / this.span);
    for (const e of g.units) {
      e.flash = Math.max(0, e.flash - dt);
      e.d = e.from + mix * (e.to - e.from);
      Object.assign(e, position(g.path, e.d));
    }
  }
}
