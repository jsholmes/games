// Every sound in Candy Cast. Nothing is recorded: the browser makes it all from hums and hisses.
//
//   sound.unlock()             call this from a tap (browsers keep quiet until then)
//   sound.place('river')       waves, wind, birds, crickets... for each fishing spot
//   sound.play('splash', { size: 2 })
//   sound.update(dt, { reel, drag, tension, under })   every frame, for the sounds that go on and on
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), rnd = (a, b) => a + Math.random() * (b - a);
let ac = null, master = null, out = null, muffle = null, noise = null, brown = null, muted = false, spot = 'dock', loops = null, bird = 2, clickT = 0, was = 0;

function boot() {
  if (ac) return true;
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
  try { ac = new C(); } catch (e) { return false; }
  master = ac.createGain(); master.gain.value = muted ? 0 : .8;
  const squash = ac.createDynamicsCompressor(); squash.threshold.value = -14; squash.ratio.value = 5; master.connect(squash); squash.connect(ac.destination);
  muffle = ac.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 18000; muffle.connect(master); out = muffle;
  const n = ac.sampleRate * 2; noise = ac.createBuffer(1, n, ac.sampleRate); brown = ac.createBuffer(1, n, ac.sampleRate);
  const a = noise.getChannelData(0), b = brown.getChannelData(0); let k = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a[i] = w; k = (k + .02 * w) / 1.02; b[i] = k * 3.2; }
  for (let i = 0; i < 2000; i++) { const t = i / 2000; b[i] = b[i] * t + b[n - 2000 + i] * (1 - t); } // so the loop has no click in it
  loops = { sea: hiss(brown, 'lowpass', 500, .5), wash: hiss(noise, 'bandpass', 900, .6), wind: hiss(brown, 'bandpass', 420, .8), run: hiss(noise, 'bandpass', 1500, .4), drag: hiss(noise, 'bandpass', 3200, 5), hum: tone('triangle', 180), scream: tone('sawtooth', 700) };
  loops.scream.f = ac.createBiquadFilter(); loops.scream.f.type = 'bandpass'; loops.scream.f.frequency.value = 2400; loops.scream.f.Q.value = 2;
  loops.scream.src.disconnect(); loops.scream.src.connect(loops.scream.f); loops.scream.f.connect(loops.scream.g);
  setPlace(); return true;
}
function hiss(buf, type, f, q) { const src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = buf; src.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; src.connect(fl); fl.connect(g); g.connect(out); src.start(0, Math.random()); return { src, f: fl, g }; }
function tone(type, f) { const src = ac.createOscillator(), g = ac.createGain(); src.type = type; src.frequency.value = f; g.gain.value = 0; src.connect(g); g.connect(out); src.start(); return { src, g }; }
const to = (p, v, t = .08) => p.setTargetAtTime(v, ac.currentTime, t);

// how loud each thing is at each place: sea, wash (waves on the shore), wind, running water
const PLACES = {
  dock: [.10, .010, .05, .004, 'songbird'], river: [.10, 0, .05, .085, 'songbird'], reef: [.22, .035, .05, 0, 'gull'], flats: [.12, .012, .05, 0, 'gull'], kelp: [.34, .05, .12, 0, 'gull'],
  amazon: [.10, 0, .03, .012, 'jungle'], frosty: [.18, .01, .22, 0, 'none'], trench: [.24, .015, .08, 0, 'none'], lagoon: [.14, .02, .04, 0, 'chime'], ocean: [.42, .05, .16, 0, 'gull'],
};
function setPlace() { if (!ac) return; const p = PLACES[spot] || PLACES.dock; to(loops.sea.g.gain, p[0], .6); to(loops.wash.g.gain, p[1], .6); to(loops.wind.g.gain, p[2], .6); to(loops.run.g.gain, p[3], .6); }

// little building blocks
function beep(f, len, o = {}) {
  const t = ac.currentTime + (o.at || 0), s = ac.createOscillator(), g = ac.createGain(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol || .1, t + (o.soft || .006)); g.gain.exponentialRampToValueAtTime(.0002, t + len); s.connect(g); g.connect(o.dry ? master : out); s.start(t); s.stop(t + len + .03);
}
function puff(len, o = {}) {
  const t = ac.currentTime + (o.at || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = o.low ? brown : noise; s.loop = true; f.type = o.type || 'bandpass'; f.Q.value = o.q || .7; f.frequency.setValueAtTime(o.f || 1000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol || .2, t + (o.soft || .01)); g.gain.exponentialRampToValueAtTime(.0003, t + len); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 1.5); s.stop(t + len + .03);
}
const tune = (notes, gap, o = {}) => notes.forEach((f, i) => f && beep(f, o.len || .28, { type: o.type || 'triangle', vol: o.vol || .12, at: i * gap, dry: true }));

const SOUNDS = {
  load() { beep(240, .08, { vol: .03, to: 330 }); },
  cast() { puff(.42, { f: 700, to: 3800, vol: .22, q: 1.4, soft: .12 }); puff(.9, { f: 5200, to: 2600, vol: .035, q: 3, at: .2, soft: .1 }); },
  plop() { beep(520, .13, { to: 150, vol: .22 }); puff(.22, { f: 1400, to: 500, vol: .16 }); beep(900, .07, { to: 1500, vol: .05, at: .1 }); },
  splash({ size = 1 } = {}) { const s = clamp(size, .1, 3); puff(.25 + s * .35, { f: 2600 - s * 500, to: 500, vol: .10 + s * .13, type: 'lowpass' }); puff(.5 + s * .5, { f: 3600, to: 1600, vol: .03 + s * .035, at: .06, soft: .05 }); if (s > .8) puff(.5, { f: 170, to: 60, vol: .3 * s, low: true, type: 'lowpass' }); },
  jump({ size = 1 } = {}) { const s = clamp(size, .1, 3); puff(.4 + s * .2, { f: 900, to: 4200, vol: .10 + s * .09, soft: .05 }); },
  nibble() { beep(880, .06, { vol: .10, to: 700 }); beep(300, .07, { vol: .08, to: 180 }); },
  strike() { beep(740, .11, { type: 'square', vol: .06, dry: true }); beep(988, .16, { type: 'square', vol: .06, at: .1, dry: true }); },
  hooked() { puff(.16, { f: 1800, vol: .16 }); beep(392, .1, { type: 'triangle', vol: .14 }); beep(587, .2, { type: 'triangle', vol: .14, at: .08 }); },
  thump() { beep(96, .16, { to: 50, vol: .3 }); },
  snap() { puff(.07, { f: 4200, vol: .5 }); beep(1300, .3, { to: 160, vol: .12, type: 'sawtooth' }); },
  zap() { for (let i = 0; i < 7; i++) puff(.05, { f: rnd(1500, 5200), vol: .16, at: i * .065, q: 3 }); beep(120, .5, { type: 'sawtooth', vol: .06 }); },
  grunt() { for (let i = 0; i < 4; i++) beep(rnd(82, 98), .07, { type: 'sawtooth', vol: .07, at: i * .085 }); },
  puff() { beep(130, .5, { to: 260, vol: .1, type: 'triangle' }); puff(.5, { f: 500, to: 1200, vol: .08 }); },
  gulp() { beep(160, .16, { to: 420, vol: .16 }); beep(300, .1, { to: 140, vol: .1, at: .14 }); },
  rattle() { for (let i = 0; i < 6; i++) puff(.04, { f: 1100, vol: .14, at: i * .07, q: 2 }); },
  // landing a fish: the net dips, the water runs off, the tail flaps, the hook pops out
  ready() { puff(.5, { f: 900, to: 400, vol: .05, soft: .15 }); },
  dip() { beep(420, .12, { to: 190, vol: .10 }); puff(.35, { f: 1500, to: 600, vol: .11, type: 'lowpass' }); },
  netsplash({ size = .5 } = {}) { const s = clamp(size, .15, 1.6); puff(.45 + s * .2, { f: 2400, to: 700, vol: .12 + s * .07, type: 'lowpass' }); puff(.9, { f: 4200, to: 2400, vol: .05, at: .12, soft: .08 }); },
  drip() { for (let i = 0; i < 9; i++) beep(rnd(900, 2100), .05, { to: rnd(600, 900), vol: rnd(.012, .035), at: i * .09 + rnd(0, .06) }); puff(.8, { f: 5200, to: 3000, vol: .025, soft: .05 }); },
  flap({ size = .5 } = {}) { for (let i = 0; i < 3; i++) { puff(.05, { f: 900 - size * 350, vol: .13, at: i * .075, q: 1.2 }); beep(150 - size * 50, .05, { to: 80, vol: .10, at: i * .075 }); } },
  wave() { puff(1.5, { f: 500, to: 2600, vol: .16, soft: .5 }); },
  unhook() { beep(1250, .05, { to: 1900, vol: .06 }); puff(.03, { f: 3600, vol: .10, q: 3 }); },
  twinkle() { tune([1568, 2093, 2637, 3136], .07, { vol: .035, len: .4, type: 'sine' }); },
  lost() { tune([392, 330, 262], .17, { vol: .09, type: 'sine' }); },
  win({ big = 0 } = {}) { tune(big ? [523, 659, 784, 1047, 784, 1047, 1319] : [523, 659, 784, 1047], .11, { vol: .12 }); if (big) tune([262, 0, 330, 0, 392, 0, 523], .11, { vol: .09, len: .5 }); },
  level() { tune([784, 988, 1175, 1568], .1); },
  tap() { beep(620, .05, { vol: .05, dry: true }); },
  coin() { beep(988, .08, { vol: .08, type: 'square', dry: true }); beep(1319, .22, { vol: .08, type: 'square', at: .07, dry: true }); },
  travel() { puff(1.1, { f: 200, to: 900, vol: .16, low: true, soft: .3 }); },
};
function wildlife(dt) {
  if ((bird -= dt) > 0) return; const k = (PLACES[spot] || PLACES.dock)[4]; bird = rnd(3, 9);
  if (k === 'songbird') { const f = rnd(2300, 3400), n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) beep(f * rnd(.9, 1.15), .09, { to: f * rnd(1.05, 1.35), vol: .014, at: i * .13 }); }
  else if (k === 'gull') { const n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) beep(1250, .32, { to: 780, vol: .012, type: 'sawtooth', at: i * .38, soft: .05 }); }
  else if (k === 'jungle') { bird = rnd(1.2, 4); if (Math.random() < .5) for (let i = 0; i < 6; i++) beep(rnd(3900, 4200), .04, { vol: .010, at: i * .06 }); else beep(rnd(700, 1100), .4, { to: rnd(1400, 1900), vol: .014, soft: .1 }); }
  else if (k === 'chime') tune([1047, 1319, 1568, 2093].sort(() => Math.random() - .5).slice(0, 2), .22, { vol: .012, len: .9, type: 'sine' });
}

export const sound = {
  unlock() { if (boot() && ac.state === 'suspended') ac.resume(); },
  mute(b) { muted = !!b; if (ac) to(master.gain, muted ? 0 : .8, .03); },
  place(id) { spot = id; bird = 2; setPlace(); },
  play(name, o) { if (!ac || muted || ac.state !== 'running' || !SOUNDS[name]) return; try { SOUNDS[name](o); } catch (e) { /* a missing sound never stops the game */ } },
  // reel: 0..1 how fast you wind. drag: meters a second of line going out. tension 0..1. under: is the view below water?
  update(dt, s) {
    if (!ac || ac.state !== 'running') return;
    const d = clamp((s.drag || 0) / 9, 0, 1), v = clamp((s.tension - .55) / .45, 0, 1);
    to(loops.scream.g.gain, d > .02 ? .035 + d * .05 : 0, .03); to(loops.scream.src.frequency, 420 + d * 900, .05); to(loops.scream.f.frequency, 1700 + d * 2400, .05);
    to(loops.drag.g.gain, d > .02 ? .05 + d * .08 : 0, .03); to(loops.drag.f.frequency, 2300 + d * 2600, .05);
    to(loops.hum.g.gain, v * .07, .05); to(loops.hum.src.frequency, 150 + v * 170, .05);
    if (s.under !== was) { was = s.under; to(muffle.frequency, s.under ? 700 : 18000, .1); }
    if (s.reel > .05 && !muted) { clickT -= dt * (6 + s.reel * 16); if (clickT <= 0) { clickT = 1; puff(.018, { f: rnd(3000, 3700), vol: .05, q: 4 }); } }
    if (!muted && !s.quiet) wildlife(dt);
  },
};
