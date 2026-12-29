import woodland from '../assets/forest.mp3';

export class AudioFX {
  constructor(muted) {
    this.muted = muted;
    this.forest = new Audio(woodland);
    this.forest.loop = true;
    this.forest.volume = 0.16;
    this.last = 0;
  }
  open() {
    if (this.muted) return;
    try {
      if (!this.ctx) {
        const c = (this.ctx = new AudioContext());
        this.buffer = c.createBuffer(1, c.sampleRate * 0.52, c.sampleRate);
        const a = this.buffer.getChannelData(0);
        for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      if (this.forest.paused) this.forest.play().catch(() => {});
    } catch {}
  }
  toggle() {
    this.muted = !this.muted;
    if (this.muted) this.forest.pause();
    else this.open();
  }
  // Procedural Foley: filtered noise and short pitch sweeps, no backing track.
  play(type) {
    const c = this.ctx;
    if (!c || this.muted || document.hidden) return;
    const t = c.currentTime;
    if (type === 'hit' && t - this.last < 0.076) return;
    if (type === 'hit') this.last = t;
    const presets = {
      tap: [1200, 330, 0.047, 0.03],
      place: [330, 95, 0.15, 0.11],
      upgrade: [470, 1390, 0.24, 0.062],
      sell: [960, 306, 0.15, 0.041],
      hit: [630 + Math.random() * 245, 103, 0.12, 0.021],
      kill: [1230, 2310, 0.09, 0.015],
      leak: [158, 40, 0.35, 0.13],
      start: [177, 81, 0.34, 0.102],
      finish: [360, 904, 0.23, 0.055],
      freeze: [1984, 495, 0.5, 0.036],
      perk: [594, 1505, 0.26, 0.055],
      lost: [156, 50, 0.48, 0.121],
      won: [588, 1553, 0.42, 0.056],
    };
    if (!presets[type]) return;
    const [from, to, dur, volume] = presets[type];
    const amp = c.createGain(),
      o = c.createOscillator(),
      n = c.createBufferSource(),
      f = c.createBiquadFilter();
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(volume, t + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    amp.connect(c.destination);
    f.type = 'bandpass';
    f.Q.value = 1.5;
    for (const node of [f, o]) {
      node.frequency.setValueAtTime(from, t);
      node.frequency.exponentialRampToValueAtTime(to, t + dur);
      node.connect(amp);
    }
    o.type = type === 'hit' ? 'sine' : 'triangle';
    n.buffer = this.buffer;
    n.connect(f);
    n.start(t);
    n.stop(t + dur);
    o.start(t);
    o.stop(t + dur);
  }
}
