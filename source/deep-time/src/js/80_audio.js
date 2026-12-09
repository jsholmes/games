// ---------- sound: everything synthesised with WebAudio; silent until the first tap ----------
const Audio_ = {
  ctx: null, master: null, amb: null, mode: null, timer: null, chord: 0,
  unlock() { if (this.ctx) { try { this.ctx.resume(); } catch (e) { } return; }
    try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = this.ctx = new AC(); this.master = c.createGain(); this.master.gain.value = 0; this.master.connect(c.destination);
      const n = c.sampleRate * 2, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } this.noise = buf;
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true; this.ambF = c.createBiquadFilter(); this.ambF.type = 'lowpass'; this.ambF.frequency.value = 420; this.ambG = c.createGain(); this.ambG.gain.value = 0.5; src.connect(this.ambF); this.ambF.connect(this.ambG); this.ambG.connect(this.master); src.start();
      this.padG = c.createGain(); this.padG.gain.value = 0.05; this.padG.connect(this.master);
      this.timer = setInterval(() => this.tick(), 450); this.apply(); if (this.mode) this.setAmbience(this.mode);
    } catch (e) { this.ctx = null; } },
  duck(on) { this.ducked = on; this.apply(); },      // ambience drops under the narrator
  apply() { if (!this.ctx) return; const on = G.settings.sound && !(G.paused && G.state === 'play') && !document.hidden; try { this.master.gain.setTargetAtTime(on ? (this.ducked ? 0.28 : 0.8) : 0, this.ctx.currentTime, 0.2); } catch (e) { } },
  setAmbience(m) { this.mode = m; if (!this.ctx) return; const t = this.ctx.currentTime; this.ambF.type = m === 'sea' ? 'lowpass' : 'bandpass'; this.ambF.frequency.setTargetAtTime(m === 'sea' ? 380 : 1500, t, 0.5); this.ambG.gain.setTargetAtTime(m === 'sea' ? 0.5 : 0.1, t, 0.5); },
  tone(f0, f1, dur, type, vol, delay) { const c = this.ctx; if (!c || !G.settings.sound) return; try { const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05); } catch (e) { } },
  burst(freq, dur, vol, q) { const c = this.ctx; if (!c || !G.settings.sound) return; try { const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + dur + 0.05); } catch (e) { } },
  play(n) { if (!this.ctx) return;
    switch (n) {
      case 'eat': this.tone(520, 880, 0.09, 'sine', 0.12); break; case 'gulp': this.tone(320, 140, 0.16, 'sine', 0.2); this.burst(500, 0.1, 0.5, 2); break;
      case 'bite': this.burst(900, 0.07, 0.7, 1.5); this.tone(150, 70, 0.1, 'triangle', 0.2); break; case 'hurt': this.tone(220, 70, 0.28, 'sawtooth', 0.14); this.burst(300, 0.2, 0.8, 1); break;
      case 'mature': this.tone(523, 523, 0.5, 'sine', 0.1); this.tone(784, 784, 0.7, 'sine', 0.1, 0.16); break; case 'breed': [392, 494, 587, 784].forEach((f, i) => this.tone(f, f, 1.2, 'sine', 0.08, i * 0.14)); break;
      case 'tick': this.tone(880, 660, 0.05, 'triangle', 0.06); break; case 'card': this.tone(130, 196, 1.6, 'sine', 0.1); this.tone(196, 294, 1.8, 'sine', 0.06, 0.3); break;
      case 'death': this.tone(330, 82, 0.9, 'triangle', 0.14); break; case 'sight': this.tone(1046, 1046, 0.35, 'sine', 0.05); this.tone(1318, 1318, 0.4, 'sine', 0.04, 0.1); break;
    } },
  tick() { const c = this.ctx; if (!c || !G.settings.sound || c.state !== 'running' || (G.state !== 'play' && G.state !== 'title' && G.state !== 'evo' && G.state !== 'ending')) return;
    if (this.mode === 'sea') { if (Math.random() < 0.22) { const f = 500 + Math.random() * 900; this.tone(f, f * 1.7, 0.07 + Math.random() * 0.08, 'sine', 0.03); } }
    else { if (Math.random() < 0.3) { const f = 3600 + Math.random() * 1800, n = 3 + (Math.random() * 5 | 0); for (let i = 0; i < n; i++) this.tone(f, f * 0.96, 0.035, 'square', 0.006, i * 0.06); } if (Math.random() < 0.08) this.tone(900 + Math.random() * 500, 400, 0.12, 'sine', 0.03); }
    // a slow, quiet pad underneath: one long note at a time from a pentatonic set
    this.chord -= 0.45; if (this.chord <= 0) { this.chord = 5 + Math.random() * 4; const base = this.mode === 'sea' ? 98 : 110, sc = [1, 1.125, 1.333, 1.5, 1.6875, 2, 2.25], f = base * sc[Math.random() * sc.length | 0] * (Math.random() < 0.4 ? 2 : 1);
      try { const t = c.currentTime; for (const det of [1, 1.004, 1.5]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f * det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(det === 1.5 ? 0.25 : 0.6, t + 2.5); g.gain.linearRampToValueAtTime(0, t + 8); o.connect(g); g.connect(this.padG); o.start(t); o.stop(t + 8.2); } } catch (e) { } } },
};
