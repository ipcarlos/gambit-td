import woodland from '../assets/forest.mp3';
import ice from '../assets/ventisca.mp3';
import forge from '../assets/brasas.mp3';
import camp from '../assets/taller.mp3';
import battle from '../assets/batalla.mp3';
import siege from '../assets/asedio.mp3';
import victory from '../assets/victoria.mp3';
import sounds from '../assets/efectos.mp3';
import prizes from '../assets/premios.mp3';

export const channels = { music: 'Música', effects: 'Efectos', ambient: 'Ambiente' };
const defaults = { music: 42, effects: 72, ambient: 28 };
const loops = { woodland, ice, forge, camp, battle, siege };
const levels = { woodland: 0.65, ice: 0.71, forge: 0.9, camp: 0.86, battle: 0.91, siege: 0.73 };
const samples = {
  touch: [0.07, 0.196],
  wood: [0.336, 0.341],
  drop: [0.747, 0.244],
  tap: [1.061, 0.329],
  chess: [1.46, 0.671],
  gold: [2.201, 0.292],
  coin: [2.563, 0.576],
  frost: [3.209, 2.42],
};
// Start, length and gain in the stereo reward bank. The glass reflection
// at the end of the flight is baked into the second take.
const rewards = {
  upgrade: [0.05, 0.54, 0.9],
  perk: [0.67, 1.72, 0.77],
};
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
function ramp(param, t, value, seconds) {
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(t);
  else {
    const current = param.value;
    param.cancelScheduledValues(t);
    param.setValueAtTime(current, t);
  }
  param.linearRampToValueAtTime(value, t + seconds);
}

// The audio clock runs independently of the fixed simulation step. Each piece
// of music resumes from its own playhead when the player starts another wave.
export class AudioFX {
  constructor(muted, preferences) {
    this.muted = muted;
    this.levels = { ...defaults };
    for (const key of Object.keys(defaults))
      if (Number.isFinite(preferences?.[key])) this.levels[key] = clamp(preferences[key], 0, 100);
    this.buffers = new Map();
    this.positions = new Map();
    this.active = {};
    this.desired = { music: 'camp', ambient: 'woodland' };
    this.last = new Map();
    this.paused = false;
    this.dim = false;
    this.round = 'build';
    this.serial = 0;
  }
  channel(parent, amount) {
    const node = this.ctx.createGain();
    node.gain.value = amount;
    node.connect(parent);
    return node;
  }
  async decode(key, url) {
    if (!this.buffers.has(key)) {
      const task = (async () => {
        const binary = atob(url.slice(url.indexOf(',') + 1)),
          bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return this.ctx.decodeAudioData(bytes.buffer);
      })().catch(() => null);
      this.buffers.set(key, task);
    }
    return this.buffers.get(key);
  }
  open() {
    if (this.muted || document.hidden || this.unavailable) return;
    try {
      if (!this.ctx) {
        const c = (this.ctx = new AudioContext({ latencyHint: 'interactive' }));
        const cap = c.createDynamicsCompressor();
        cap.threshold.value = -10;
        cap.knee.value = 9;
        cap.ratio.value = 5;
        cap.attack.value = 0.005;
        cap.release.value = 0.22;
        cap.connect(c.destination);
        this.master = this.channel(cap, 0.91);
        this.mix = {};
        for (const key of Object.keys(defaults))
          this.mix[key] = this.channel(this.master, this.levels[key] / 100);
        this.score = this.channel(this.mix.music, 1);
        this.bed = this.channel(this.mix.ambient, 1);
        this.decode('bank', sounds).then((b) => (this.bank = b));
        this.prizes = this.decode('prizes', prizes);
        this.noise = c.createBuffer(1, c.sampleRate * 0.65, c.sampleRate);
        const a = this.noise.getChannelData(0);
        for (let j = 0; j < a.length; j++) a[j] = Math.random() * 2 - 1;
        this.refresh();
      }
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')
        this.ctx.resume().catch(() => {});
    } catch {
      this.unavailable = true;
    }
  }
  hide() {
    if (this.ctx?.state === 'running') this.ctx.suspend().catch(() => {});
  }
  toggle() {
    this.muted = !this.muted;
    if (!this.muted) this.open();
    if (this.master) ramp(this.master.gain, this.ctx.currentTime, this.muted ? 0 : 0.91, 0.07);
    this.refresh();
  }
  setLevel(key, v) {
    if (!Object.hasOwn(defaults, key) || !Number.isFinite(v)) return;
    this.levels[key] = clamp(v, 0, 100);
    if (this.mix) ramp(this.mix[key].gain, this.ctx.currentTime, this.levels[key] / 100, 0.055);
    this.refresh();
  }
  setScene(map, phase, endless, modal) {
    const music =
      phase === 'lost' || phase === 'won' ? null : endless ? 'siege' : phase === 'fight' ? 'battle' : 'camp';
    const env = ['woodland', 'ice', 'forge'][map % 3];
    const paused = !!modal;
    const dim = endless && phase !== 'fight';
    if (
      music === this.desired.music &&
      env === this.desired.ambient &&
      this.paused === paused &&
      this.dim === dim &&
      phase === this.round
    )
      return;
    if (phase !== 'won' && this.cadence) {
      const { gain, source } = this.cadence;
      const t = this.ctx.currentTime;
      ramp(gain.gain, t, 0, 0.24);
      source.stop(t + 0.26);
      this.cadence = null;
    }
    this.desired = { music, ambient: env };
    this.paused = paused;
    this.dim = dim;
    this.round = phase;
    this.refresh();
  }
  refresh() {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    ramp(this.score.gain, t, this.paused ? 0.5 : this.dim ? 0.74 : 1, 0.3);
    ramp(this.bed.gain, t, this.paused ? 0.5 : this.round === 'fight' ? 0.56 : 1, 0.24);
    for (const key of ['ambient', 'music']) {
      const next = this.levels[key] && !this.muted ? this.desired[key] : null;
      if ((this.active[key]?.name ?? null) !== next) this.transition(key, next);
    }
  }
  async transition(channel, next) {
    const c = this.ctx,
      t = c.currentTime,
      previous = this.active[channel];
    if (previous?.source) {
      const { source, gain, start, offset, name } = previous;
      this.positions.set(name, (offset + Math.max(0, t - start) + 0.28) % source.buffer.duration);
      ramp(gain.gain, t, 0, 0.49);
      source.stop(t + 0.54);
    }
    const state = (this.active[channel] = next ? { name: next } : null);
    if (!next) return;
    const clip = await this.decode(next, loops[next]);
    if (!clip || this.active[channel] !== state) return;
    const gain = this.channel(channel === 'music' ? this.score : this.bed, 0);
    const source = c.createBufferSource();
    const start = c.currentTime + (previous?.source && channel === 'music' ? 0.18 : 0.02);
    const offset = this.positions.get(next) || 0;
    source.buffer = clip;
    source.loop = true;
    source.connect(gain);
    source.start(start, offset);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(levels[next], start + (channel === 'music' ? 0.47 : 1.04));
    Object.assign(state, { gain, source, start, offset });
  }
  async reward(type, level, pan) {
    // Choosing an unclaimed relic can be the first gesture after a reload.
    // Wait for that first decode, but don't play a stale sound after muting.
    const b = await this.prizes;
    if (!b || this.muted || !this.levels.effects || document.hidden) return;
    const c = this.ctx;
    const [start, duration, amount] = rewards[type];
    const out = c.createStereoPanner?.() || c.createGain();
    if (out.pan) out.pan.value = pan * 0.55;
    out.connect(this.mix.effects);
    const gain = this.channel(out, amount);
    const source = c.createBufferSource();
    source.buffer = b;
    if (type === 'upgrade') {
      source.playbackRate.value = level === 3 ? 1.08 : 0.96;
      if (this.lastUpgrade) ramp(this.lastUpgrade.gain, c.currentTime, 0.001, 0.048);
      this.lastUpgrade = gain;
      source.onended = () => {
        if (this.lastUpgrade === gain) this.lastUpgrade = null;
      };
    }
    source.connect(gain);
    source.start(c.currentTime, start, duration);
  }
  // Randomness is limited to texture and slight pitch variation, independent of game rules.
  play(type, event = {}) {
    const c = this.ctx;
    if (!c || !this.master || this.muted || document.hidden) return;
    const t = c.currentTime,
      { e, t: piece, critical, blocked } = event;
    const kind = piece?.type;
    if (type === 'spawn' && e?.type !== 'king' && e?.type !== 'empress') return;
    if (type === 'won') {
      const ticket = ++this.serial;
      this.decode('victory', victory).then((b) => {
        if (!b || this.serial !== ticket || this.round !== 'won' || this.muted) return;
        const source = c.createBufferSource();
        source.buffer = b;
        const gain = this.channel(this.mix.music, 0.96);
        source.connect(gain);
        source.start();
        this.cadence = { source, gain };
      });
    }
    if (!this.levels.effects) return;
    const cool = { hit: 0.075, kill: 0.072, tap: 0.04, leak: 0.14, place: 0.045, hover: 0.088 };
    const name = type === 'hit' ? kind : type;
    if (t - (this.last.get(name) ?? -1) < (cool[type] || 0)) return;
    if (type === 'hit' && t - (this.last.get('anyHit') ?? -1) < 0.037) return;
    this.last.set(name, t);
    if (type === 'hit') this.last.set('anyHit', t);
    const pan = clamp(((e?.x ?? piece?.x ?? 3.5) - 3.5) / 6, -0.64, 0.64);
    if (type === 'upgrade' || type === 'perk') {
      this.reward(type, piece?.level, pan);
      return;
    }
    const destination = c.createStereoPanner?.() || c.createGain();
    if (destination.pan) destination.pan.value = pan;
    destination.connect(this.mix.effects);
    const jitter = 1 + (Math.random() - 0.5) * 0.11;
    const sample = (id, vol, rate = 1, delay = 0) => {
      if (!this.bank) return;
      const [start, duration] = samples[id];
      const s = c.createBufferSource();
      s.buffer = this.bank;
      s.playbackRate.value = rate * jitter;
      s.connect(this.channel(destination, vol));
      s.start(t + delay, start, duration);
    };
    // Short resonances and filtered transients under the acoustic samples.
    const strike = (from, to, dur, volume, delay = 0, rough = 0.14) => {
      const at = t + delay;
      const amp = this.channel(destination, 0.00001);
      amp.gain.setValueAtTime(0.00001, at);
      amp.gain.exponentialRampToValueAtTime(volume, at + 0.005);
      amp.gain.exponentialRampToValueAtTime(0.00001, at + dur);
      const body = c.createOscillator(),
        noise = c.createBufferSource(),
        filter = c.createBiquadFilter();
      body.type = 'sine';
      noise.buffer = this.noise;
      filter.type = 'bandpass';
      filter.Q.value = 1.1;
      noise.connect(filter);
      filter.connect(this.channel(amp, rough));
      for (const node of [filter, body]) {
        node.frequency.setValueAtTime(from * jitter, at);
        node.frequency.exponentialRampToValueAtTime(to * jitter, at + dur * 0.91);
      }
      body.connect(amp);
      body.start(at);
      noise.start(at);
      body.stop(at + dur);
      noise.stop(at + Math.min(0.64, dur));
    };
    switch (type) {
      case 'tap':
        if (this.bank) sample('touch', 0.48, 1.14);
        else strike(708, 339, 0.08, 0.046);
        break;
      case 'hover':
        sample('touch', 0.16, 1.42);
        break;
      case 'place':
        sample('drop', 0.89, { rook: 0.85, knight: 0.92, bishop: 1.09, queen: 0.77 }[kind]);
        strike(186, 65, 0.27, 0.112, 0.006, 1.73);
        if (piece.links.size) sample('gold', 0.21, 1.64, 0.11);
        break;
      case 'undo':
        sample('wood', 0.66, 0.68);
        break;
      case 'sell':
        sample('gold', 0.48, 0.93);
        break;
      case 'reroll':
        sample('touch', 0.49, 0.78);
        sample('tap', 0.4, 1.02, 0.08);
        sample('wood', 0.38, 1.22, 0.16);
        break;
      case 'hit':
        if (kind === 'rook') {
          sample('wood', 0.31, 0.74);
          strike(202, 62, 0.21, 0.093, 0, 2.7);
        }
        if (kind === 'knight') {
          strike(340, 92, 0.14, 0.059, 0, 1.4);
          sample('drop', 0.33, 0.75, 0.059);
        }
        if (kind === 'bishop') {
          strike(935, 285, 0.17, 0.047, 0, 1.86);
        }
        if (kind === 'queen') {
          strike(1256, 372, 0.178, 0.035, 0, 1.19);
          sample('touch', 0.24, 1.74);
        }
        if (critical) sample('gold', 0.14, 1.8);
        break;
      case 'kill':
        sample('gold', 0.108, 1.19);
        strike(410, 56, 0.19, 0.075, 0, 2.8);
        break;
      case 'leak':
        if (blocked) sample('chess', 0.43, 1.2);
        else strike(156, 40, 0.43, 0.237, 0, 3.8);
        break;
      case 'start':
        sample('chess', 0.46, 0.77);
        strike(175, 63, 0.47, 0.147, 0, 4);
        break;
      case 'finish':
        sample('coin', 0.42, 1.11);
        sample('gold', 0.29, 1.37, 0.13);
        break;
      case 'freeze':
        sample('frost', 0.85, 1.05);
        strike(950, 93, 0.59, 0.056, 0, 5);
        break;
      case 'lost':
        strike(165, 32, 0.88, 0.21, 0, 2.3);
        sample('chess', 0.45, 0.62, 0.08);
        break;
      case 'spawn':
        strike(123, 44, 0.68, 0.155, 0, 3.8);
        break;
      case 'warning':
        strike(230, 488, 0.51, 0.048, 0, 3);
        break;
      case 'dash':
        strike(660, 114, 0.34, 0.06, 0, 7);
        break;
      case 'endless':
        strike(212, 48, 0.65, 0.14, 0, 4);
        sample('chess', 0.49, 0.81);
        break;
    }
  }
}
