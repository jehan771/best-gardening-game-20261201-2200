// Harvest Hollow — synthesised sounds. No audio files: every effect is
// a few WebAudio oscillators, so the game stays silent on disk and
// plays offline. M toggles sound; the first user gesture starts audio.
'use strict';

const AudioFX = {
  ctx: null,
  enabled: true,
  _ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  },
  // A short tone: frequency slides from f0 to f1 over `dur` seconds.
  tone(f0, f1, dur, type, vol, delay) {
    if (!this.enabled) return;
    const ctx = this._ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  },
  plant()  { this.tone(520, 340, 0.12, 'triangle', 0.10); this.tone(780, 620, 0.10, 'sine', 0.06, 0.05); },
  water()  { this.tone(900, 300, 0.28, 'sine', 0.08); this.tone(1200, 500, 0.20, 'sine', 0.05, 0.06); },
  harvest(){ this.tone(660, 660, 0.09, 'triangle', 0.12); this.tone(880, 880, 0.09, 'triangle', 0.12, 0.09); this.tone(1320, 1320, 0.14, 'triangle', 0.10, 0.18); },
  coin()   { this.tone(988, 988, 0.08, 'square', 0.05); this.tone(1319, 1319, 0.12, 'square', 0.05, 0.08); },
  shoo()   { this.tone(300, 900, 0.15, 'sawtooth', 0.05); },
  wilt()   { this.tone(220, 110, 0.35, 'sawtooth', 0.06); },
  click()  { this.tone(700, 500, 0.06, 'triangle', 0.06); },
  error()  { this.tone(180, 140, 0.12, 'square', 0.05); },
  rain()   { this.tone(400, 180, 0.5, 'sine', 0.05); this.tone(600, 240, 0.4, 'sine', 0.04, 0.1); },
  bee()    { this.tone(220, 260, 0.18, 'sawtooth', 0.03); this.tone(260, 220, 0.18, 'sawtooth', 0.03, 0.18); },
  win()    { const n = [523, 659, 784, 1047]; n.forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.12, i * 0.13)); },
  day()    { this.tone(392, 392, 0.12, 'triangle', 0.09); this.tone(523, 523, 0.16, 'triangle', 0.09, 0.12); },
};

if (typeof module !== 'undefined') module.exports = { AudioFX };
