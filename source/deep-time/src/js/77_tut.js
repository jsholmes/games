// ---------- hands-on tutorial: one instruction at a time, and each step waits until the player has really done it ----------
// Runs in generation 1 of a new player, and from "How to play" on the title. Biting is taught later, in the first generation with a skull.
// Off for the autopilot and for automated tests (window.__dtTest), which drive the game through the older Game.tut hints.
const Tut = {
  on: false, i: 0, s: {}, bite: false, held: [], mode_: null, pet: null, retry: 0,
  STEPS: [
    { id: 'move', pulse: '#stick', t: m => m === 'touch' ? 'Put a thumb on the <b>left side</b> of the screen and drag. The stick follows your thumb, and your animal swims that way.' : 'Swim with the <b>W A S D</b> keys or the <b>arrow keys</b>.' },
    { id: 'eat', t: () => 'Swim over a pale <b>scrap</b> to eat it. A <b class="g">green ring</b> means food.' },
    { id: 'sprint', pulse: '#b-sprint', t: m => m === 'touch' ? 'Now dash. Hold the <b>SPRINT</b> button while you steer. The thin white bar shows how much dash is left.' : 'Now dash. Hold <b>Shift</b> while you swim. The thin white bar shows how much dash is left.' },
    { id: 'watch', t: () => `Stay close to an animal, like this <b>${Tut.pet ? Tut.pet.sp.name : 'one'}</b>, until the <b>Watching</b> bar fills. That writes its habits into your field guide.` },
    { id: 'grow', t: () => 'Keep eating until the green <b>Growth</b> bar is full. Nothing can hurt you while you learn. Biting comes later: it needs a skull.' },
    { id: 'breed', pulse: '#b-use', t: m => 'Fully grown. Follow the amber <b>&#9670; nursery</b> marker, then ' + (m === 'touch' ? 'tap <b>LAY EGGS</b>.' : 'press <b>E</b> to lay eggs.') },
  ],
  get active() { return this.on || this.bite; },
  enabled() { return !window.__dtTest && !Game.botOn; },
  // called when play begins: the steps for a new player, or the bite lesson once a skull has evolved
  onPlay() {
    if (!this.enabled()) return; if (this.active) return this.render();
    if (!Game.tutDone && Game.gen === 1) { this.on = true; this.i = 0; Game.tut = 9; this.enter(); }
    else if (!Game.tutBite && Player.stats.grade >= 1) this.startBite();
    else if (this.held.length) this.flush();
  },
  watched() { let n = 0; for (const k in Sim.seen) if (Sim.seen[k] & 2) n++; return n; },
  // is this spot in the clear part of the screen: not under the instruction panel, the bars or the thumb controls?
  clear(x, z) { const v = this._v || (this._v = new THREE.Vector3()), W = Gfx.w, H = Gfx.h, touch = Input.mode === 'touch', land = W > H, r = $('#tut').getBoundingClientRect();
    const e = Player.e; v.set(e.x, e.y, e.z).project(World.cam); const px = v.x, py = v.y;      // measured from the player, who is kept at the middle of the view
    v.set(x, e.y, z).project(World.cam); const sx = (0.5 + (v.x - px) * 0.5) * W, sy = (0.5 - (v.y - py) * 0.5) * H;
    const top = Math.max(r.bottom || 0, H * 0.2) + 34, bot = H - (touch ? (land ? 110 : 300) : 130), mx = touch && land ? W * 0.27 : Math.max(40, W * 0.12);
    return sx > mx && sx < W - mx && sy > top && sy < bot; },
  // a harmless animal of this period, set down close to the player where it can live and can be seen
  petFor(ok, scaleLen) { const e = Player.e; let best = null;
    for (const d of World.stage.spawns) { const c = SPECIES[d.sp]; if (!c || c.hunts || c.sting || c.medium === 'air' || !ok(c)) continue; if (!best || c.spd < best.spd) best = c; }
    if (!best) return null; const len = scaleLen || best.len, p = { x: 0, z: 0 };
    for (const strict of [true, false]) for (let k = 0; k < 12; k++) for (const dist of [2.6, 1.9, 3.4, 1.4]) { const a = e.yaw + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.524, r = Math.max(World.viewLen * dist, e.len * 1.6 + len);      // ahead of the player first
      p.x = e.x + Math.sin(a) * r; p.z = e.z + Math.cos(a) * r; World.collide(p, len * 1.5);
      if (hyp(p.x, p.z) > World.R * 0.9 || !Sim.canGo({ len, sp: best }, p.x, p.z) || (strict && !this.clear(p.x, p.z))) continue;
      const o = Sim.make(best, p.x, p.z, scaleLen ? { scale: scaleLen / best.len } : null); o.hx = p.x; o.hz = p.z; o.tame = true; return o; }
    return null; },
  enter() { const e = Player.e, st = this.STEPS[this.i], ref = World.ref; this.s = { moved: 0, eat0: G.stats.eaten, spr: 0, w0: this.watched() };
    if (st.id === 'eat' && !Foods.near(e.x, e.z, e.len * 5)) for (let k = 0; k < 3; k++) { const a = e.yaw + (k - 1) * 0.7; Foods.add('scrap', e.x + Math.sin(a) * ref * 3.2, e.z + Math.cos(a) * ref * 3.2); }
    if (st.id === 'watch') { this.pet = null; this.render(); this.pet = this.petFor(c => !((Sim.seen[c.id] | 0) & 2), 0); if (!this.pet) return this.next(); Study.gain(this.pet.sp, 1, this.pet); }
    if (st.id === 'breed' && !Player.mature) { this.i--; return this.enter(); }
    $('#toast').innerHTML = ''; this.render(); Audio_.play('tick'); },
  startBite() {      // a small soft animal, slowed, that fits the new mouth
    const st = Player.stats; this.bite = true; this.pet = null; this.render();      // the panel first, so that the animal is put where the panel is not
    const o = this.petFor(c => c.soft && !c.spiny, st.len * 0.26);
    if (!o) { this.bite = false; this.retry = 4; this.render(); return; }      // nowhere to put one just here (wrong side of the shoreline): try again shortly
    o.top *= 0.3; this.pet = o; Game.tut = 9; $('#toast').innerHTML = ''; this.render(); Audio_.play('tick');
  },
  text() { const m = Input.mode === 'touch' ? 'touch' : 'keys';
    if (this.bite) return ['biting', `Your new mouth can catch small animals. Swim up to the little <b>${this.pet ? this.pet.sp.name : 'animal'}</b> with the <b class="g">green ring</b> and ` + (m === 'touch' ? 'tap <b>BITE</b>.' : 'press <b>Space</b>.'), '#b-bite'];
    const st = this.STEPS[this.i]; return [`${this.i + 1} of ${this.STEPS.length}`, st.t(m), st.pulse]; },
  render() { const p = $('#tut'); if (!p) return; const show = this.active && G.state === 'play'; p.classList.toggle('hidden', !show); document.body.classList.toggle('tut-on', show);
    for (const id of ['#stick', '#b-sprint', '#b-bite', '#b-use']) $(id).classList.remove('tutp'); if (!show) return;
    const [n, html, pulse] = this.text(); p.innerHTML = `<div class="cap">How to play &middot; ${n}</div><div class="tt">${html}</div>`; if (pulse && Input.mode === 'touch') $(pulse).classList.add('tutp'); this.mode_ = Input.mode; UI.goal(''); },
  next() { this.i++; if (this.i >= this.STEPS.length) return this.finish(false); this.enter(); },
  // keep the practice animal in reach (Game.draw points at it with a marker)
  // (a world rebuild, e.g. a change of graphics quality, empties the simulation without marking its animals dead: the animal must still be in it)
  tend(dt) { const o = this.pet, e = Player.e; if (!o || !o.alive || Sim.ents.indexOf(o) < 0) { this.pet = null; return false; }
    if (hyp(o.x - e.x, o.z - e.z) > World.viewLen * 7) { Sim.remove(o); this.pet = null; return false; }
    return true; },
  update(dt) {
    if (!this.active) { if (this.retry > 0 && (this.retry -= dt) <= 0 && this.enabled() && !Game.tutBite && Player.stats.grade >= 1) this.startBite(); return; }
    const e = Player.e; if (this.mode_ !== Input.mode || $('#tut').classList.contains('hidden')) this.render();
    if (this.bite) { if (!this.tend(dt)) { this.bite = false; this.startBite(); } return; }      // if it got away or was eaten by something else, another arrives
    const id = this.STEPS[this.i].id, s = this.s;
    if (id === 'move') { s.moved += e.spd * dt; if (s.moved > e.len * 4) this.next(); }
    else if (id === 'eat') { if (G.stats.eaten > s.eat0) this.next(); }
    else if (id === 'sprint') { if (Input.sprint && hyp(Input.mx, Input.mz) > 0.2) s.spr += dt; if (s.spr >= 0.6) this.next(); }
    else if (id === 'watch') { if (this.watched() > s.w0) { this.pet = null; this.next(); } else if (!this.tend(dt)) this.enter(); }
    else if (id === 'grow') { if (Player.mature) this.next(); }
  },
  onAte() { if (!this.bite) return; this.bite = false; Game.tutBite = true; this.pet = null; this.render();
    if (Game.practice) { this.held = []; return setTimeout(() => { if (Game.practice && G.state === 'play') Game.practiceCard(true); }, 900); }
    this.flush(); UI.toast('<b>That is biting.</b> Anything with a <b style="color:#5fe870">green ring</b> will fit in your mouth.', 4200); Game.save(); },
  onBreed() {
    // an unanswered bite lesson ends with the generation and comes back in the next one, three times at most: it must not become a permanent shield
    if (this.bite) { this.bite = false; this.pet = null; Game.tutBiteN = (Game.tutBiteN | 0) + 1; if (Game.tutBiteN >= 3) Game.tutBite = true; this.held = []; this.render(); return Game.practice ? 2 : 0; }
    if (!this.on) return 0; this.finish(false); return Game.practice ? 1 : 0; },
  finish(skipped) { const was = this.active; this.on = false; this.bite = false; this.pet = null; this.retry = 0; Game.tutDone = true; if (skipped && Player.stats.grade >= 1) Game.tutBite = true;
    this.render(); if (skipped) this.flush(); else this.held = this.held.filter(t => t[0] === LEGEND_HTML); if (was && !Game.practice) Game.save(); },
  hold(html, ms) { const h = this.held; if (h.some(t => t[0] === html)) return; if (h.length >= 3) h[2] = [html, ms]; else h.push([html, ms]); },      // the earliest two and the latest one are shown afterwards
  flush() { const h = this.held; this.held = []; h.forEach((t, k) => setTimeout(() => { if (G.state === 'play' && !this.active) UI.toast(t[0], t[1]); }, 900 + k * 2600)); },
};
