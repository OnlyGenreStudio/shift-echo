/**
 * SHIFT//ECHO — procedural audio. No samples, no external assets.
 */

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.ambient = null;
    this.muted = false;
    this.started = false;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.85;
    this.master.connect(this.ctx.destination);
    this._startAmbient();
    this.started = true;
  }

  _startAmbient() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.018 * white) / 1.018;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    lp.Q.value = 0.7;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 60;
    const gain = ctx.createGain();
    gain.gain.value = 0.055;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(hp).connect(lp).connect(gain).connect(this.master);
    src.start();
    lfo.start();
    this.ambient = gain;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  toggle() {
    this.init();
    return this.setMuted(!this.muted);
  }

  _env(node, peak, attack, decay) {
    const t = this.ctx.currentTime;
    node.gain.cancelScheduledValues(t);
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    node.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }

  tone(freq, peak, attack, decay, type = 'sine', slide = null, delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + attack + decay);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + attack + decay + 0.05);
  }

  noise(peak, duration, freq = 1200, type = 'bandpass', delay = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = 0.9;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  play(name) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'step':
        this.noise(0.05, 0.045, 1400);
        this.tone(110, 0.035, 0.005, 0.06, 'sine', 70);
        break;
      case 'undo':
        this.tone(240, 0.03, 0.005, 0.08, 'triangle', 320);
        break;
      case 'blocked':
        this.tone(82, 0.07, 0.005, 0.16, 'sine', 55);
        this.noise(0.03, 0.1, 300);
        break;
      case 'shift':
        this.tone(180, 0.06, 0.02, 0.7, 'sine', 720);
        this.tone(360, 0.035, 0.01, 0.6, 'triangle', 1440, 0.04);
        this.noise(0.06, 0.5, 2600, 'bandpass');
        this.tone(96, 0.05, 0.02, 0.5, 'sine', 60);
        break;
      case 'echoStep':
        this.tone(760 + Math.random() * 120, 0.012, 0.004, 0.07, 'triangle');
        break;
      case 'echoRest':
        this.tone(520, 0.035, 0.02, 0.7, 'sine');
        this.tone(780, 0.02, 0.02, 0.6, 'sine', null, 0.05);
        break;
      case 'plate':
        this.tone(620, 0.07, 0.005, 0.5, 'sine');
        this.tone(930, 0.03, 0.005, 0.35, 'sine', null, 0.02);
        this.noise(0.03, 0.12, 2200);
        break;
      case 'door':
        this.noise(0.09, 0.9, 180, 'lowpass');
        this.tone(58, 0.09, 0.05, 1.1, 'sine', 42);
        this.tone(120, 0.03, 0.1, 0.8, 'triangle', 84);
        break;
      case 'glyph':
        this.tone(1180, 0.035, 0.005, 0.7, 'sine');
        this.tone(1770, 0.02, 0.005, 0.6, 'sine', null, 0.04);
        break;
      case 'fragment':
        this.tone(880, 0.05, 0.005, 0.4, 'triangle');
        this.tone(1320, 0.035, 0.005, 0.5, 'triangle', null, 0.06);
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.tone(f, 0.06, 0.01, 1.6, 'sine', null, i * 0.13);
          this.tone(f * 2, 0.02, 0.01, 1.1, 'triangle', null, i * 0.13 + 0.02);
        });
        this.noise(0.03, 1.2, 3200);
        break;
      case 'fracture':
        this.tone(140, 0.05, 0.005, 0.12, 'square', 90);
        break;
      case 'ui':
        this.tone(520, 0.02, 0.004, 0.08, 'triangle');
        break;
      case 'room':
        this.tone(196, 0.04, 0.1, 1.8, 'sine');
        this.tone(293.66, 0.025, 0.2, 1.6, 'sine', null, 0.15);
        break;
      default:
        break;
    }
  }
}
