// sounds.js — Web Audio API synth sound effects for Fastest Fish
// No external audio files needed — pure oscillator + gain synthesis

class SoundFX {
  constructor() {
    this._ctx = null;
    this._muted = localStorage.getItem('fish-sound-muted') === 'true';
  }

  get muted() { return this._muted; }
  set muted(v) { this._muted = !!v; localStorage.setItem('fish-sound-muted', this._muted); }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _ensureCtx() {
    if (!this._ctx) this._ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this._ctx.state === 'suspended') this._ctx.resume();
    return this._ctx;
  }

  _play(fn) {
    if (this._muted) return;
    try { fn(this._ensureCtx()); } catch(e) { /* swallow audio errors gracefully */ }
  }

  // Short click/tap — crisp blip
  tap() {
    this._play(ctx => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(880, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.04);
      g.gain.setValueAtTime(0.15, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime);
      o.stop(ctx.currentTime + 0.1);
    });
  }

  // Card flip — papery swoosh
  flip() {
    this._play(ctx => {
      const t = ctx.currentTime;
      // Noise-like sweep using detuned oscillators
      for (let i = 0; i < 3; i++) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(200 + i * 150, t);
        o.frequency.exponentialRampToValueAtTime(800 + i * 200, t + 0.08);
        o.frequency.exponentialRampToValueAtTime(100, t + 0.15);
        g.gain.setValueAtTime(0.04, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.18);
      }
    });
  }

  // Whoosh — pitch varies with fish speed (higher speed = higher pitch)
  whoosh(speed = 50) {
    this._play(ctx => {
      const t = ctx.currentTime;
      const basePitch = 150 + (speed / 82) * 400; // 150–550 Hz range
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(basePitch * 0.5, t);
      o.frequency.exponentialRampToValueAtTime(basePitch * 1.5, t + 0.12);
      o.frequency.exponentialRampToValueAtTime(basePitch * 0.3, t + 0.35);
      g.gain.setValueAtTime(0.1, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.4);
    });
  }

  // Win round — happy ascending ding
  win() {
    this._play(ctx => {
      const t = ctx.currentTime;
      const notes = [523, 659, 784]; // C5-E5-G5
      notes.forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, t + i * 0.09);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.18, t + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.25);
        o.connect(g).connect(ctx.destination);
        o.start(t + i * 0.09);
        o.stop(t + i * 0.09 + 0.3);
      });
    });
  }

  // Lose round — sad descending tone
  lose() {
    this._play(ctx => {
      const t = ctx.currentTime;
      const notes = [440, 370, 311]; // A4-F#4-D#4
      notes.forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, t + i * 0.12);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.14, t + i * 0.12);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.3);
        o.connect(g).connect(ctx.destination);
        o.start(t + i * 0.12);
        o.stop(t + i * 0.12 + 0.35);
      });
    });
  }

  // Victory — triumphant fanfare
  victory() {
    this._play(ctx => {
      const t = ctx.currentTime;
      // C major arpeggio + octave
      const notes = [523, 659, 784, 1047, 784, 1047];
      const durations = [0.12, 0.12, 0.12, 0.12, 0.15, 0.4];
      let offset = 0;
      notes.forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = i < 4 ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(freq, t + offset);
        g.gain.setValueAtTime(0.2, t + offset);
        g.gain.exponentialRampToValueAtTime(0.001, t + offset + durations[i]);
        o.connect(g).connect(ctx.destination);
        o.start(t + offset);
        o.stop(t + offset + durations[i] + 0.05);
        offset += durations[i];
      });
    });
  }

  // Splash — bubbly water sound
  splash() {
    this._play(ctx => {
      const t = ctx.currentTime;
      // Multiple quick descending blips
      for (let i = 0; i < 6; i++) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        const startFreq = 600 + Math.random() * 800;
        o.frequency.setValueAtTime(startFreq, t + i * 0.04);
        o.frequency.exponentialRampToValueAtTime(80, t + i * 0.04 + 0.15);
        g.gain.setValueAtTime(0.08 + Math.random() * 0.06, t + i * 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.04 + 0.15);
        o.connect(g).connect(ctx.destination);
        o.start(t + i * 0.04);
        o.stop(t + i * 0.04 + 0.2);
      }
    });
  }
}
