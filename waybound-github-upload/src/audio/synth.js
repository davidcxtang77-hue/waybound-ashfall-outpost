// Web Audio engine with four buses (music, effects, ambient, ui); every sound is synthesised.
const BUSES = ['music', 'effects', 'ambient', 'ui'];

export class Audio {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.musicTimer = 0;
    this.scene = 'lobby';
    this.recent = new Map();
  }

  // Must be called from a user gesture.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC());
    this.master = c.createGain();
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(comp).connect(c.destination);
    this.bus = {};
    for (const b of BUSES) (this.bus[b] = c.createGain()).connect(this.master);
    this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.apply();
    this.startAmbient();
  }

  apply() {
    if (!this.ctx) return;
    const s = this.settings, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.muted ? 0 : s.volume.master, t, 0.05);
    for (const b of BUSES) this.bus[b].gain.setTargetAtTime(s.volume[b], t, 0.05);
  }

  tone(bus, { type = 'square', f = 440, f2 = null, dur = 0.12, vol = 0.2, attack = 0.004, delay = 0, filter = null, q = 1200 }) {
    const c = this.ctx;
    const t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    if (filter) {
      const bq = c.createBiquadFilter();
      bq.type = filter;
      bq.frequency.value = q;
      g.connect(bq).connect(this.bus[bus]);
    } else g.connect(this.bus[bus]);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(bus, { dur = 0.2, vol = 0.2, f = 1200, f2 = null, type = 'bandpass', q = 1, delay = 0 }) {
    const c = this.ctx;
    const t = c.currentTime + delay;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const bq = c.createBiquadFilter();
    bq.type = type;
    bq.Q.value = q;
    bq.frequency.setValueAtTime(f, t);
    if (f2) bq.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bq).connect(g).connect(this.bus[bus]);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  play(name) {
    if (!this.ctx || this.settings.muted) return;
    // Rate-limit identical sounds so big fights do not clip.
    const now = this.ctx.currentTime;
    if (now - (this.recent.get(name) ?? -1) < 0.035) return;
    this.recent.set(name, now);
    SFX[name]?.(this);
  }

  startAmbient() {
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const bq = c.createBiquadFilter();
    bq.type = 'lowpass';
    bq.frequency.value = 380;
    const g = c.createGain();
    g.gain.value = 0.05;
    const lfo = c.createOscillator(), lg = c.createGain();
    lfo.frequency.value = 0.08;
    lg.gain.value = 160;
    lfo.connect(lg).connect(bq.frequency);
    lfo.start();
    s.connect(bq).connect(g).connect(this.bus.ambient);
    s.start();
  }

  setScene(scene) {
    this.scene = scene;
    this.musicTimer = 0;
  }

  // Sparse procedural music: plucked phrygian line in town, low drone pulses below.
  tick(dt) {
    if (!this.ctx || this.settings.muted || this.ctx.state !== 'running') return;
    if ((this.musicTimer -= dt) > 0) return;
    const town = this.scene !== 'dungeon';
    const scale = town ? [0, 2, 3, 5, 7, 8, 10] : [0, 1, 3, 5, 7, 8, 11];
    const root = town ? 196 : 110, bar = town ? 2.4 : 3.2;
    this.musicTimer = bar;
    const notes = town ? 4 : 2;
    for (let i = 0; i < notes; i++) {
      const f = root * (Math.random() < 0.3 ? 2 : 1) * Math.pow(2, scale[Math.floor(Math.random() * scale.length)] / 12);
      this.tone('music', { type: 'triangle', f, dur: 0.9, vol: town ? 0.06 : 0.05, delay: (i * bar) / notes });
      this.tone('music', { type: 'sine', f: f * 2, dur: 0.45, vol: 0.018, delay: (i * bar) / notes });
    }
    if (town) this.tone('music', { type: 'triangle', f: root / 2, dur: 1.8, vol: 0.05 });
    else this.tone('music', { type: 'sawtooth', f: root / 2, dur: bar, vol: 0.025, attack: 0.6, filter: 'lowpass', q: 300 });
  }
}

const SFX = {
  saber: (a) => {
    a.tone('effects', { type: 'sawtooth', f: 180, f2: 90, dur: 0.22, vol: 0.12, filter: 'lowpass', q: 900 });
    a.noise('effects', { dur: 0.18, vol: 0.14, f: 900, f2: 300, q: 3 });
  },
  saberClash: (a) => {
    a.tone('effects', { type: 'square', f: 1200, f2: 600, dur: 0.08, vol: 0.08 });
    a.noise('effects', { dur: 0.1, vol: 0.2, f: 4000, q: 2, type: 'highpass' });
  },
  cyclone: (a) => {
    for (let i = 0; i < 3; i++) a.noise('effects', { dur: 0.16, vol: 0.12, f: 700 + i * 200, f2: 300, q: 4, delay: i * 0.08 });
  },
  surge: (a) => {
    a.tone('effects', { type: 'sine', f: 220, f2: 880, dur: 0.6, vol: 0.14 });
    a.noise('effects', { dur: 0.7, vol: 0.12, f: 2000, f2: 400 });
  },
  blaster: (a) => {
    a.tone('effects', { type: 'square', f: 1400, f2: 180, dur: 0.14, vol: 0.09 });
    a.tone('effects', { type: 'sawtooth', f: 900, f2: 120, dur: 0.12, vol: 0.05 });
  },
  trooperShot: (a) => a.tone('effects', { type: 'square', f: 1100, f2: 220, dur: 0.12, vol: 0.05 }),
  flame: (a) => a.noise('effects', { dur: 0.6, vol: 0.2, f: 600, f2: 200, q: 0.7, type: 'lowpass' }),
  birds: (a) => {
    for (let i = 0; i < 6; i++) a.tone('effects', { type: 'sine', f: 2200 + i * 160, f2: 3200, dur: 0.12, vol: 0.04, delay: i * 0.05 });
  },
  boom: (a) => {
    a.noise('effects', { dur: 0.5, vol: 0.3, f: 300, f2: 60, q: 0.6, type: 'lowpass' });
    a.tone('effects', { type: 'sine', f: 90, f2: 40, dur: 0.4, vol: 0.2 });
  },
  push: (a) => {
    a.noise('effects', { dur: 0.25, vol: 0.18, f: 500, f2: 1600, q: 1.4 });
    a.tone('effects', { type: 'sine', f: 330, f2: 660, dur: 0.2, vol: 0.06 });
  },
  hold: (a) => {
    a.tone('effects', { type: 'triangle', f: 880, dur: 0.5, vol: 0.06 });
    a.tone('effects', { type: 'triangle', f: 1320, dur: 0.5, vol: 0.04, delay: 0.05 });
  },
  slam: (a) => {
    a.noise('effects', { dur: 0.15, vol: 0.12, f: 800, f2: 2000 });
    a.noise('effects', { dur: 0.5, vol: 0.32, f: 220, f2: 60, q: 0.6, type: 'lowpass', delay: 0.4 });
  },
  hit: (a) => {
    a.noise('effects', { dur: 0.08, vol: 0.18, f: 1800, q: 1.5 });
    a.tone('effects', { type: 'square', f: 220, f2: 110, dur: 0.06, vol: 0.05 });
  },
  crit: (a) => {
    a.noise('effects', { dur: 0.12, vol: 0.22, f: 2600, q: 2 });
    a.tone('effects', { type: 'square', f: 660, f2: 330, dur: 0.1, vol: 0.06 });
  },
  hurt: (a) => a.tone('effects', { type: 'sawtooth', f: 160, f2: 70, dur: 0.18, vol: 0.12, filter: 'lowpass', q: 700 }),
  trooperDie: (a) => {
    a.noise('effects', { dur: 0.2, vol: 0.14, f: 900, f2: 300 });
    a.tone('effects', { type: 'sawtooth', f: 320, f2: 90, dur: 0.25, vol: 0.05, filter: 'lowpass', q: 900 });
  },
  dodge: (a) => a.noise('effects', { dur: 0.18, vol: 0.12, f: 1200, f2: 400, q: 2 }),
  jet: (a) => a.noise('effects', { dur: 0.45, vol: 0.18, f: 400, f2: 1400, q: 0.8 }),
  potion: (a) => {
    for (let i = 0; i < 3; i++) a.tone('effects', { type: 'sine', f: 600 + i * 220, dur: 0.12, vol: 0.06, delay: i * 0.06 });
  },
  coin: (a) => {
    a.tone('ui', { type: 'square', f: 1320, dur: 0.06, vol: 0.04 });
    a.tone('ui', { type: 'square', f: 1760, dur: 0.1, vol: 0.04, delay: 0.05 });
  },
  pickup: (a) => a.tone('ui', { type: 'triangle', f: 880, f2: 1320, dur: 0.1, vol: 0.06 }),
  loot: (a) => {
    for (let i = 0; i < 4; i++) a.tone('ui', { type: 'triangle', f: 523 * Math.pow(2, i / 4), dur: 0.2, vol: 0.05, delay: i * 0.07 });
  },
  chest: (a) => {
    a.noise('effects', { dur: 0.25, vol: 0.12, f: 400, f2: 900, q: 2 });
    SFX.loot(a);
  },
  level: (a) => {
    [0, 4, 7, 12, 16, 19].forEach((s, i) => a.tone('ui', { type: 'triangle', f: 392 * Math.pow(2, s / 12), dur: 0.35, vol: 0.06, delay: i * 0.08 }));
  },
  unseal: (a) => {
    SFX.boom(a);
    [0, 3, 7, 10, 12].forEach((s, i) => a.tone('ui', { type: 'triangle', f: 330 * Math.pow(2, s / 12), dur: 0.5, vol: 0.06, delay: 0.3 + i * 0.1 }));
  },
  gate: (a) => {
    a.tone('effects', { type: 'sine', f: 180, f2: 720, dur: 0.8, vol: 0.12 });
    a.noise('effects', { dur: 0.9, vol: 0.12, f: 600, f2: 2400, q: 2 });
  },
  click: (a) => a.tone('ui', { type: 'square', f: 880, dur: 0.03, vol: 0.03 }),
  open: (a) => a.noise('ui', { dur: 0.12, vol: 0.06, f: 1800, f2: 900, q: 2 }),
  close: (a) => a.noise('ui', { dur: 0.1, vol: 0.05, f: 900, f2: 1800, q: 2 }),
  deny: (a) => a.tone('ui', { type: 'square', f: 200, dur: 0.12, vol: 0.05 }),
  temper: (a) => {
    for (let i = 0; i < 3; i++) a.noise('effects', { dur: 0.08, vol: 0.2, f: 3200, q: 6, delay: i * 0.14 });
  },
  splash: (a) => a.noise('effects', { dur: 0.35, vol: 0.14, f: 1200, f2: 300, q: 0.8 }),
  bite: (a) => {
    a.tone('ui', { type: 'sine', f: 1200, dur: 0.06, vol: 0.06 });
    a.tone('ui', { type: 'sine', f: 1200, dur: 0.06, vol: 0.06, delay: 0.1 });
  },
  warn: (a) => {
    a.tone('effects', { type: 'square', f: 440, dur: 0.08, vol: 0.04 });
    a.tone('effects', { type: 'square', f: 440, dur: 0.08, vol: 0.04, delay: 0.14 });
  },
  heartbeat: (a) => {
    a.tone('effects', { type: 'sine', f: 60, f2: 40, dur: 0.15, vol: 0.18 });
    a.tone('effects', { type: 'sine', f: 55, f2: 38, dur: 0.15, vol: 0.12, delay: 0.2 });
  },
};
