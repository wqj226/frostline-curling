// All sound is synthesised with WebAudio — no audio files, works offline.
// A filtered noise loop is the stone's rumble on pebbled ice, short noise
// bursts are granite clacks and brush swishes, sine blips are the UI.

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.rumbleGain = null;
    this.rumbleFilter = null;
  }

  // Browsers require a user gesture before audio can start.
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const ctx = this.ctx;
    // Looping white noise through a lowpass = stone rumble, gain by speed.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    this.rumbleFilter = ctx.createBiquadFilter();
    this.rumbleFilter.type = 'lowpass'; this.rumbleFilter.frequency.value = 420;
    this.rumbleGain = ctx.createGain(); this.rumbleGain.gain.value = 0;
    src.connect(this.rumbleFilter).connect(this.rumbleGain).connect(ctx.destination);
    src.start();
  }

  setRumble(speed, sweeping) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const gain = this.muted ? 0 : Math.min(0.16, speed / 2600) + (sweeping && speed > 20 ? 0.05 : 0);
    this.rumbleGain.gain.setTargetAtTime(gain, t, 0.08);
    this.rumbleFilter.frequency.setTargetAtTime(320 + speed * 1.1 + (sweeping ? 500 : 0), t, 0.08);
  }

  burst(freq, q, gain, dur, type = 'bandpass') {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const filter = ctx.createBiquadFilter();
    filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start(t, Math.random()); src.stop(t + dur + 0.02);
  }

  clack(impact) { // granite on granite: bright tick plus a woody knock
    const g = Math.min(0.5, 0.08 + impact / 500);
    this.burst(2600, 6, g, 0.09);
    this.burst(640, 3, g * 0.7, 0.13);
  }

  release() { this.burst(900, 1.2, 0.12, 0.25, 'lowpass'); }
  sweepSwish() { this.burst(1500, 0.8, 0.05, 0.16, 'highpass'); }
  click() { this.burst(1800, 4, 0.06, 0.05); }

  tone(freq, at, dur, gain = 0.12) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime + at;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  scoreChime(points) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < Math.min(4, 1 + points); i++) this.tone(notes[i], i * 0.13, 0.5);
  }

  winFanfare() {
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, i) => this.tone(f, i * 0.16, 0.6, 0.14));
  }
}
