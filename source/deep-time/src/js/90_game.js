// ---------- game flow: generations, stages, saving, main loop, test hooks ----------
const Game = {
  hist: [], pred: null, predNext: null, sibDone: false, slot: 0, pname: 'Player 1', tutDone: false, tutBite: false, practice: false,
  stageIdx: 0, gen: 1, genInStage: 0, acc: 0, last: 0, cross: false, deadT: 0, tut: 0, moved: 0, botOn: false, sightT: 0, pendingEvo: false, shots: 0,
  stage() { return STAGES[this.stageIdx]; },
  ma() { const s = this.stage(); return Math.round(s.ma - this.genInStage * (s.maStep || 3)); },
  eventAt(i) { const ev = this.stage().events || []; if (!ev.length) return null; return EVENTS[ev[i < ev.length ? i : ev.length - 1 - ((i - ev.length) % Math.min(2, ev.length))]] || null; },
  willAdvance() { const s = this.stage(); return !s.goal && this.genInStage + 1 >= s.gens && this.stageIdx + 1 < STAGES.length; },
  forecast() {
    if (this.cross || this.willAdvance()) { const n = STAGES[this.stageIdx + 1]; if (!n) return null; return { title: 'A new period: ' + n.name, text: n.forecast || n.blurb, warn: true }; }
    const e = this.eventAt(this.genInStage + 1); if (e) return { title: e.title, text: e.text, warn: !!e.warn };
    return { title: 'Settled conditions', text: 'No great change is expected. A good time to experiment.', warn: false };
  },
  goalReady() { const s = this.stage(); return !!s.goal && s.goalReq.every(r => Player.genome.i[r]); },
  goalInfo(g) {
    const era = this.stage().era, ids = era === 0 ? ['cranium', 'jaws', 'bone', 'pairedfins', 'lobefins', 'lung', 'wrists'] : ['digits', 'ribcage', 'dryskin', 'amnion'];
    return { title: era === 0 ? 'The way out of the water' : 'Breeding away from water', items: ids.map(id => ({ name: INN[id].name, ok: !!g.i[id] })),
      note: era === 0 ? '<div class="fx" style="margin-top:6px">The ocean era ends when your lineage can haul itself onto the Devonian mudflats and breeds beyond the reach of fish.</div>' : '<div class="fx" style="margin-top:6px">The first land era ends when your lineage nests on dry ground, in an egg with its own shell.</div>' };
  },
  timeline() { return STAGES.map((s, i) => i < this.stageIdx ? 'done' : i === this.stageIdx ? 'now' : ''); },
  timelineText() { const s = this.stage(), left = s.gens - this.genInStage - 1; return `${s.name}, about ${this.ma()} million years ago. ` + (s.goal ? (this.goalReady() ? 'Your body is ready: breed at the marked site to move on.' : 'Time waits here until your lineage has the body to move on.') : left > 0 ? `The next period opens in ${left + 1} generations.` : 'The next generation hatches into a new period.'); },

  // ---------- boot ----------
  boot() {
    Gfx.init(); Tex.init(); World.init(); Preview.init(); UI.init(); Input.init(); Narr.init();
    Bus.on('breed', s => this.onBreed(s)); Bus.on('death', (sp, kind) => this.onDeath(sp, kind)); Bus.on('mature', () => { UI.toast('<b>Fully grown.</b> Follow the amber marker to the nursery and lay your eggs.', 5000); Audio_.play('mature'); Narr.say('mature_first'); });
    Bus.on('mp', (n, x, y, z) => UI.float('+' + n, x, y, z)); Bus.on('hurt', (kind, k) => { UI.flash(k); Audio_.play('hurt'); });
    Bus.on('eat', () => Audio_.play('eat')); Bus.on('bite', () => Audio_.play('bite')); Bus.on('ate', (sp, first) => { Audio_.play('gulp'); if (first) UI.toast(`First <b>${sp.name}</b> eaten: bonus points.`, 2600); });
    Bus.on('thinned', sp => UI.toast(`<em>${sp.name}</em> are thinning out here. Hunt something else and they will recover.`, 5000));
    Bus.on('hint', id => this.hint(id)); Bus.on('blocked', w => this.hint(w));
    Bus.on('ctxlost', () => { this.setPaused(true); __fatal('The graphics context was lost.', 'Waiting for the browser to restore it…'); $('#fatal').classList.remove('err'); });
    Bus.on('ctxrestored', () => { $('#fatal').classList.remove('show'); UI.openPause(); });
    Bus.on('tier', () => { if (World.stage) { Creatures.clearAll(); this.buildWorld(true); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play' && !G.paused) this.togglePause(); this.last = 0; });
    this.migrated = Slots.migrate(); this.storageOk = Store.set('probe', 1); Fam.init(); Bus.on('ate', () => Tut.onAte()); Bus.on('inputmode', () => Tut.render());
    this.toTitle(true);
    window.__booted = true; $('#fatal').classList.remove('show');
    requestAnimationFrame(t => this.loop(t));
  },
  toTitle(first) {
    if (!first) this.save(); Fam.stale = false;
    G.state = 'title'; G.paused = false; this.practice = false; Tut.on = false; Tut.bite = false; Tut.retry = 0; Tut.pet = null; Tut.held = []; Tut.render(); UI.setPlayUI(false); UI.show('title', true); UI.show('card', false);
    const last = Slots.last(), sv = last ? Slots.get(last) : null; this.hasSave = !!sv; UI.renderSlots();
    Sim.seen = sv ? (sv.seen || {}) : {};
    this.stageIdx = sv ? Math.min(sv.stageIdx, STAGES.length - 1) : 0; this.genInStage = sv ? sv.genInStage : 0;
    Player.genome = sv ? sv.genome : newGenome(); Player.mp = 0;
    this.buildWorld(false); Player.growth = 1; Player.applyGrowth(); this.titleA = 0;
  },
  // ---- players and slots ----
  primary() { const last = Slots.last(); if (Fam.isKey(last)) Fam.enter(last); else if (last) this.startSlot(last); else this.pickSlot(Slots.firstEmpty() || 1); },
  pickSlot(i) { if (Fam.isKey(i)) return Fam.enter(i); if (Slots.get(i)) return this.startSlot(i); if (window.__dtTest) return this.startSlot(i, Slots.defName(i)); Fam.drop(); UI.askName(i, name => this.startSlot(i, name)); },
  howTo() { this.practice = true; this.startSlot(0, 'Practice'); },
  startPressed(fresh) { if (fresh) { const i = Slots.last() || 1; Slots.del(i); this.startSlot(i, Slots.defName(i)); } else this.primary(); },      // kept for older tests
  startSlot(i, name) {
    Audio_.unlock();
    try { const d = document.documentElement; if (Input.mode === 'touch' && d.requestFullscreen && !document.fullscreenElement) d.requestFullscreen().catch(() => { }); } catch (e) { }
    if (i && !Fam.isKey(i)) Fam.drop();      // a device slot: the family player goes back to Just play
    UI.show('title', false); this.slot = i; if (i) Store.set('cur', i);
    const sv = i ? Slots.get(i) : null;
    if (sv) { this.pname = Fam.isKey(i) ? Fam.name(i) : sv.name || Slots.defName(i); this.tutDone = !!sv.tut; this.tutBite = !!sv.tb; this.tutBiteN = sv.tbn | 0;
      Player.genome = sv.genome; Player.mp = sv.mp; this.stageIdx = Math.min(sv.stageIdx, STAGES.length - 1); this.gen = sv.gen; this.genInStage = sv.genInStage; Sim.seen = sv.seen || {}; Player.eatenKinds = sv.eaten || {}; G.stats = Object.assign({ deaths: 0, eaten: 0, gens: 0, playSec: 0, earned: 0 }, sv.stats || {}); this.tut = 9; this.loadExtra(sv.x);
      this.pendingEvo = false; this.cross = false; Study.last = null;
      // resuming on the evolution screen: keep the stage crossing that was earned by breeding at the far site
      if (sv.pendingEvo) { this.pendingEvo = true; this.cross = !!sv.cross; this.buildWorld(false); this.gradeWas = gradeOf(Player.genome); if (this.sibDone) { G.state = 'evo'; Evo.open(); } else { G.state = 'clutch'; Clutch.open(); } return; } }
    else { this.pname = Slots.clean(name, i || 1); this.tutDone = false; this.tutBite = false; this.tutBiteN = 0; this.pendingEvo = false; this.cross = false;
      Player.genome = newGenome(); Player.mp = 0; this.stageIdx = 0; this.gen = 1; this.genInStage = 0; Sim.seen = {}; Player.eatenKinds = {}; G.stats = { deaths: 0, eaten: 0, gens: 0, playSec: 0, earned: 0 }; this.tut = 0; this.moved = 0; Study.last = null; this.loadExtra(null); }
    this.buildWorld(false); this.stageCard();
  },
  stageCard() {
    const s = this.stage(); G.state = 'card'; UI.setPlayUI(false); const r = this.recap; this.recap = null;
    // deep-time recap: where the lineage stands and which real animal it now resembles
    const rc = r ? `<div class="recap"><div class="cap">Recap &middot; the ${r.prev.name} is behind you</div><div class="tline">${this.timeline().map(t => `<i class="${t}"></i>`).join('')}</div>
      <p>Your lineage is now a <b>${GRADES[r.gr].name.toLowerCase()}</b>, ${fmtLen(r.len)} long. Of the real animals, it is most like <b>${r.like}</b>.</p><p class="lost">Side branches: ${LOST[r.prev.id]}</p></div>` : '';
    UI.show('card', true); UI.card(`${rc}<div class="cap">${s.era === 0 ? 'The ocean era' : 'The first land era'} &middot; ${s.period}</div><h1>${s.name}</h1><div class="ma">about ${this.ma()} million years ago</div><p>${s.blurb}</p>`, r ? 'withrecap' : '', () => this.beginPlay(), this.gen === 1 ? 'Begin' : 'Continue');
    Audio_.play('card'); Narr.say('stage_' + s.id);
  },
  beginPlay() {
    G.state = 'play'; G.paused = false; UI.setPlayUI(true); UI.useLabel(); const s = this.stage(); Tut.onPlay();      // before anything else speaks: the tutorial holds other messages back
    const nj = Player.stats.grade < 1; $('#b-bite').classList.toggle('nojaw', nj); $('#b-sprint').classList.toggle('solo', nj); $('#k-bite').classList.toggle('hidden', nj);      // no skull yet: no bite button or Space hint until there is something to bite with
    $('#h-place').textContent = s.name; $('#h-sub').textContent = `Gen ${this.gen} \u00b7 ${this.ma()} Ma \u00b7 ${GRADES[Player.stats.grade].short}`;
    const ev = this.eventAt(this.genInStage); if (ev && this.gen > 1) UI.toast(`<b>${ev.title}.</b> ${ev.short || ''}`, 5200);
    if (this.pred && !this.pred.told) { this.pred.told = 1; const pk = this.pred.pick.toLowerCase(); setTimeout(() => { if (G.state === 'play') UI.toast(`Your prediction: <em>${pk}</em> copes best. Watch how it goes.`, 5200); }, 7000); }
    if (this.newGrade) { Narr.say('grade_' + GRADES[this.newGrade].id); this.newGrade = 0; }
    Audio_.setAmbience(s.mode === 'sea' ? 'sea' : 'land'); this.save();
  },
  buildWorld(keepPlayer) {
    const s = this.stage(), ev = this.eventAt(this.genInStage), mods = Object.assign({}, ev ? ev.mods : null);
    const keep = keepPlayer && Player.e ? { x: Player.e.x, z: Player.e.z, g: Player.growth, hp: Player.e.hp / Player.e.maxHp, en: Player.energy } : null;
    Sim.reset(); Creatures.clearAll(); World.build(s, mods); Foods.build();
    Sim.eventMul = mods.spawn || {}; Sim.foodMul = 1;
    if (mods.hazards) for (const hz of mods.hazards) { let n = 0, tries = 0; while (n < hz.n && tries++ < 200) { const x = rr(-s.R, s.R) * 0.85, z = rr(-s.R, s.R) * 0.85, zn = s.zf(x, z); if (zn < hz.zone[0] || zn > hz.zone[1]) continue; if (hyp(x * s.ref - World.nursery.x, z * s.ref - World.nursery.z) < 22 * s.ref) continue;
      const dep = (World.waterY - World.hAt(x * s.ref, z * s.ref)) / s.ref; if (hz.type === 'dead' && s.mode !== 'sea' && dep < 0.4) continue; if (hz.type === 'fire' && dep > -0.2) continue;
      World.addHazard({ type: hz.type, x: x * s.ref, z: z * s.ref, r: rr(hz.r[0], hz.r[1]) * s.ref }); n++; } }
    World.viewLen = clamp(computeStats(Player.genome).len, s.ref * 0.5, s.ref * 2.6);
    Player.spawn(keep ? keep.x : World.nursery.x, keep ? keep.z : World.nursery.z, keep ? keep.g : 0);
    if (keep) { Player.e.hp = Player.e.maxHp * keep.hp; Player.energy = keep.en; }
    World.focus.set(Player.e.x, Player.e.y, Player.e.z); World.applyPalette(World.zoneAt(Player.e.x, Player.e.z), true);
    Sim.spawnTick(true); Foods.spawnTick(true); this.deadT = 0;
  },
  // ---------- generation loop ----------
  onBreed(site) {
    if (G.state !== 'play') return; const s = this.stage(); Audio_.play('breed');
    const pr = Tut.onBreed(); if (pr) return this.practiceCard(pr === 2);      // practice: on to the bite lesson, or (after it) the closing card
    this.hist.push({ st: this.stageIdx, gen: this.gen, gr: Player.stats.grade, len: Player.stats.len, like: resembles(Player.genome) });
    if (site === 'goal' && s.final) { this.save(); return this.ending(); }
    this.cross = site === 'goal'; const bonus = 25 + 6 * this.stageIdx; Player.mp += bonus; G.stats.earned = (G.stats.earned || 0) + bonus;
    this.gradeWas = Player.stats.grade; UI.setPlayUI(false); this.pendingEvo = true; this.sibDone = false;
    UI.toast(`Eggs laid. <b>+${bonus}</b> points for a new generation.`, 3000);
    if (this.botOn) { G.state = 'evo'; this.save(); Evo.open(); } else { G.state = 'clutch'; this.save(); Clutch.open(); }      // the clutch hatches: choose a sibling, then evolve
  },
  // "How to play" from the title: the same steps in an unsaved practice game, then a borrowed skull so that biting can be tried too
  practiceCard(end) { G.state = 'card'; UI.setPlayUI(false); UI.show('card', true); Tut.render();
    if (end) return UI.card('<div class="cap">How to play</div><h1>That is everything</h1><p>Swim, eat, dash, watch, bite, and lay eggs when you are fully grown. Practice is not saved: your own game is waiting on the title screen.</p>', '', () => this.toTitle(true), 'Back to title');
    Player.genome.i.cranium = 1; this.gen = 2; this.genInStage = 1; this.tutBite = false; this.buildWorld(false);
    UI.card('<div class="cap">How to play</div><h1>One more thing: biting</h1><p>After laying eggs you spend points on the next generation, and a <b>skull</b> is the first big step. Here is one to practise with, so you can try your new mouth.</p>', '', () => this.beginPlay(), 'Try biting'); },
  // ---- predict, then watch ----
  forecastKey() { if (this.cross || this.willAdvance()) { const n = STAGES[this.stageIdx + 1]; return n ? { key: n.id, kind: 'stage', title: n.name } : null; } const e = this.eventAt(this.genInStage + 1); return e ? { key: e.id, kind: 'ev', title: e.title } : null; },
  setPred(k) { const fk = this.forecastKey(), P = fk && PREDICT[fk.key]; if (!P || !P.a[k]) return; this.predNext = { key: fk.key, title: fk.title, pick: P.a[k], right: k === 0, ans: P.a[0], why: P.why }; Audio_.play('tick'); },
  // shown on the clutch screen of the generation the prediction was about
  predResult() { const p = this.pred; if (!p) return ''; this.pred = null; if (p.right) { Player.mp += 8; G.stats.earned = (G.stats.earned || 0) + 8; }
    return `<div class="predres ${p.right ? 'ok' : 'no'}"><span class="cap">Your prediction for &ldquo;${p.title}&rdquo;</span><b>${p.right ? '\u2713 It held: +8 points.' : '\u2717 Not this time.'}</b> ${p.right ? '' : 'What coped best: ' + p.ans.toLowerCase() + '. '}${p.why}</div>`; },
  hatch(bought) {
    this.pendingEvo = false; this.gen++; this.genInStage++; G.stats.gens++; const prev = this.stage();
    const adv = this.cross || (!this.stage().goal && this.genInStage >= this.stage().gens && this.stageIdx + 1 < STAGES.length); this.cross = false;
    if (adv) { this.stageIdx++; this.genInStage = 0; }
    this.pred = this.predNext || this.pred; this.predNext = null; this.sibDone = false;
    const st = computeStats(Player.genome); if (this.gradeWas != null && st.grade > this.gradeWas) this.newGrade = st.grade; this.gradeWas = st.grade;
    if (adv) this.recap = { prev, gr: st.grade, len: st.len, like: resembles(Player.genome) };
    this.buildWorld(false); this.save();
    if (adv) this.stageCard(); else this.beginPlay();
    if (bought && bought.length) setTimeout(() => { for (const id of bought) if (TIPS[id]) UI.toast('<b>' + INN[id].name + '.</b> ' + TIPS[id], 6000); }, adv ? 300 : 900);
  },
  onDeath(sp, kind) {
    Narr.say(G.stats.deaths ? 'death_again' : 'death_first'); G.stats.deaths++; const loss = Math.round(Player.mp * Player.stats.deathLoss); Player.mp -= loss; this.deadT = 2.4; Audio_.play('death');
    const why = kind === 'bite' && sp ? `Caught by <b>${sp.name}</b>.` : kind === 'spines' ? 'Spiked on a mouthful of spines.' : kind === 'trample' ? `Trampled by <b>${sp.name}</b>.` : 'Your animal has died.';
    UI.toast(`${why} A sibling from the same clutch carries on${loss ? `: <b>&minus;${loss}</b> points` : ''}.`, 5000);
  },
  respawn() { const g = Player.growth * 0.5; Sim.ents = Sim.ents.filter(e => e.alive && !e.isPlayer); for (const e of Sim.ents) { e.state = 'rest'; e.t = 4; e.target = null; e.provoked = 0; }
    Player.spawn(World.nursery.x, World.nursery.z, Player.mature ? 0.6 : g); World.focus.set(Player.e.x, Player.e.y, Player.e.z); },
  ending() { G.state = 'ending'; UI.setPlayUI(false); Ending.show(); },
  hint(id) {
    const st = Player.stats, need = this.stage().goalReq || [];
    const T = { nojaw: 'No jaws yet: you can only gather <em>scraps</em> and <em>algae</em>. A skull comes first.', toobig: 'Too big to suck in. Jawless fish swallow only small, soft prey.', hardshell: 'Its shell is too hard for a jawless mouth.',
      armoured: 'Your bite glances off its armour. Crushing tooth plates, or a bigger jaw, would crack it.', toostrong: 'Too tough for your bite. Grow, or evolve stronger jaws.',
      shore: 'You cannot leave the water. ' + (st.landBL > 0 ? '' : 'Hauling out needs <b>' + ['lung', 'lobefins', 'wrists'].filter(r => !Player.genome.i[r]).map(r => INN[r].name).join('</b>, <b>') + '</b>.') };
    if (T[id]) UI.hint(id, T[id]);
  },
  togglePause() { if (G.state !== 'play') return; this.setPaused(!G.paused); if (G.paused) UI.openPause(); else $('#pause').classList.add('hidden'); },
  setPaused(p) { G.paused = p; this.last = 0; if (p) this.save(); Audio_.apply(); },
  save(manual) { if (G.state === 'title' || G.state === 'boot') return false; if (this.practice || !this.slot) return !!this.practice;
    const data = { v: 1, t: Date.now(), name: this.pname, tut: this.tutDone ? 1 : 0, tb: this.tutBite ? 1 : 0, tbn: this.tutBiteN | 0, genome: Player.genome, mp: Player.mp, stageIdx: this.stageIdx, gen: this.gen, genInStage: this.genInStage, seen: Sim.seen, eaten: Player.eatenKinds, stats: G.stats, pendingEvo: this.pendingEvo, cross: this.pendingEvo && this.cross, x: this.extra() };
    const ok = Fam.isKey(this.slot) ? Fam.save(this.slot, data) : Store.set(Slots.key(this.slot), data);
    this.saveOk = ok; if (ok && Slots.legacy === this.slot) { Store.del('save'); Slots.legacy = 0; }
    if (ok) UI.saved(); else if (manual || (!this.warnedSave && !Tut.active)) { this.warnedSave = true; UI.toast('This browser is blocking storage, so progress <b>cannot be saved</b> here.', 7000); } return ok; },
  // round-two state that rides along in the save
  extra() { return { quiz: Quiz.state, hist: this.hist, pred: this.pred, predNext: this.predNext, narr: Narr.done, sib: !!this.sibDone, w: Study.w }; },
  loadExtra(x) { x = x || {}; Quiz.state = x.quiz || {}; this.hist = x.hist || []; this.pred = x.pred || null; this.predNext = x.predNext || null; Narr.done = x.narr || {}; this.sibDone = !!x.sib; Study.w = x.w || {}; this.recap = null; this.newGrade = 0; this.gradeWas = null; },

  // ---------- per step ----------
  step(dt) {
    G.simTime += dt; G.stats.playSec += dt;
    if (this.botOn) this.bot(dt);
    Input.update(); Player.update(dt); Sim.update(dt); Foods.update(dt); Study.update(dt); Tut.update(dt);
    const e = Player.e;
    if (!e.alive) { this.deadT -= dt; e.mesh.rotation.z = lerp(e.mesh.rotation.z, 2.6, dt * 2); e.mesh.material.opacity = Math.max(0, this.deadT / 2.4); if (this.deadT <= 0) this.respawn(); return; }
    // sightings feed the field guide
    this.sightT -= dt; if (this.sightT <= 0) { this.sightT = 0.6; const view = World.viewLen * 7; for (const o of Sim.ents) if (!o.isPlayer && !Sim.seen[o.sp.id] && hyp(o.x - e.x, o.z - e.z) < view) { Sim.seen[o.sp.id] = 1; UI.sighted(o.sp); Narr.say('see_' + o.sp.id); Audio_.play('sight'); break; } }
    if (Player.onLand && !this.landSaid) { this.landSaid = 1; Narr.say('land_first'); }
    this.tutorial(dt);
  },
  tutorial(dt) {
    if (Tut.active) return;      // the tutorial panel is the only instruction on screen while it runs
    const p = Player, e = p.e, touch = Input.mode === 'touch';
    if (this.tut === 0) { UI.goal(touch ? 'Drag the <b>left stick</b> to swim.' : 'Swim with <b>WASD</b> or the arrow keys. On a touch screen, drag on the left.'); this.moved += e.spd * dt; if (this.moved > e.len * 5) this.tut = 1; }
    else if (this.tut === 1) { UI.goal('Swim over the pale drifting <b>scraps</b> and green <b>algae</b> to feed.'); if (G.stats.eaten >= 3) this.tut = 2; }
    else if (this.tut === 2) { UI.goal('Feed until the <b>Growth</b> bar is full. Keep away from anything bigger than you.'); if (p.mature) this.tut = 3; }
    else if (p.atSite) UI.goal(touch ? 'Tap <b>Lay eggs</b> to breed and evolve.' : 'Press <b>E</b> to lay your eggs and evolve.');
    else if (p.mature) UI.goal(World.goal && World.goal.active ? 'Fully grown. Breed at the <b>nursery</b>, or cross to the <b style="color:var(--teal)">far site</b> to move on.' : 'Fully grown. Return to the <b>nursery</b> (amber marker) to breed.');
    else if (p.inDead && p.stats.breath !== Infinity) UI.goal('<b>Dead water:</b> no oxygen here. Leave before your breath runs out.');
    else if (p.onLand && p.moist < 0.4) UI.goal('<b>Drying out.</b> Get back to water.');
    else UI.goal(this.gen <= 2 ? 'Eat to fill the <b>Growth</b> bar.' : '');
  },
  frame(dt) {       // camera, markers, HUD: once per rendered frame
    const e = Player.e; World.update(dt, G.time);
    if (G.state === 'title') { this.titleA += dt * 0.05; World.updateCamera(dt, e.x, e.y, e.z, World.ref * 1.25, 0, 0); World.applyPalette(World.zoneAt(e.x, e.z)); }
    else { const lead = e.len * 1.2 * Math.min(1, e.spd / (e.top || 1)); World.updateCamera(dt, e.x, e.y, e.z, clamp(Player.stats.len, World.ref * 0.5, World.ref * 2.6), Math.sin(e.yaw) * lead, Math.cos(e.yaw) * lead); World.applyPalette(World.zoneAt(e.x, e.z)); }
    // contact shadows
    const B = Game._blob || (Game._blob = new Float32Array(96 * 7)); let n = 0; const sea = World.stage.mode === 'sea';
    for (const o of Sim.ents) { if (!o.mesh || n >= 96) continue; const h = World.hAt(o.x, o.z); let gy = h, a = 0.5; if (!sea && o.inWater && o.sp.medium !== 'air') { a = 0.3; } const hgt = Math.max(0, o.y - gy) / o.len, k = 1 + hgt * 0.35; a *= clamp(1.1 - hgt * 0.22, 0.25, 1) * (o.fade != null ? o.fade : 1);
      const i = n * 7; B[i] = o.x + World.sunDir.x * -hgt * o.len * 0.3; B[i + 1] = gy + World.ref * 0.03; B[i + 2] = o.z + World.sunDir.z * -hgt * o.len * 0.3; B[i + 3] = Math.max(o.rad * 2.6, o.len * 0.3) * k; B[i + 4] = o.len * 1.1 * k; B[i + 5] = o.yaw; B[i + 6] = a; n++; }
    World.setBlobs(B, n);
    // rings: what each animal (and each morsel) is to you right now
    const MK = Game._mk || (Game._mk = new Float32Array(160 * 6)); let mn = 0, animals = 0;
    if (G.state === 'play' && G.settings.marks && e.alive) { const vr = World.viewLen * 13;
      for (const o of Sim.ents) { if (o.isPlayer || !o.mesh || !o.alive || mn >= 150) continue; if (Math.abs(o.x - e.x) > vr || Math.abs(o.z - e.z) > vr) continue; const c = Study.classOf(o), k = mn * 6; animals++;
        MK[k] = o.x; MK[k + 1] = o.y; MK[k + 2] = o.z; MK[k + 3] = Math.max(o.len * 1.2, o.rad * 3.2); MK[k + 4] = c; MK[k + 5] = (c === 3 ? 0.95 : 0.75) * (o.fade != null ? o.fade : 1); mn++; }
      for (const f of Foods.list) { if (mn >= 160) break; if (Math.abs(f.x - e.x) > vr || Math.abs(f.z - e.z) > vr) continue; const k = mn * 6; MK[k] = f.x; MK[k + 1] = f.y; MK[k + 2] = f.z; MK[k + 3] = f.r * 4.4; MK[k + 4] = 0; MK[k + 5] = 0.5; mn++; }
      if (animals && !G.stats.legend && this.tut >= 1) { G.stats.legend = 1; UI.toast(LEGEND_HTML, 8000); } }
    World.setMarks(MK, mn);
    if (G.state !== 'play') return;
    // edge markers
    const M = [], st = Player.stats, pl = e, N = World.nursery;
    if (Player.mature) M.push({ x: N.x, z: N.z, y: World.hAt(N.x, N.z), cls: 'nu', txt: '◆', label: 'nursery' });
    if (World.goal && World.goal.active) M.push({ x: World.goal.x, z: World.goal.z, y: World.hAt(World.goal.x, World.goal.z), cls: 'go', txt: '★', label: World.stage.goalName || 'new ground' });
    const land = Player.onLand, range = Math.max(land ? st.sightAir : st.sight, land ? st.hear : st.lateral) * World.viewLen * (World.mods.murk && !st.lateral ? 0.6 : 1);
    let tn = 0; for (const o of Sim.ents) { if (o.isPlayer || !o.alive || tn >= 4) continue; if (!Sim.dangerous(o, pl) || o.sp.sting) continue; const d = hyp(o.x - pl.x, o.z - pl.z); if (d < range) { M.push({ x: o.x, z: o.z, y: o.y, cls: 'th', txt: '!', label: o.state === 'chase' && o.target === pl ? 'hunting you' : '' }); tn++; } }
    if (!Player.mature) {      // a direction to food for everyone; keen smell reaches further and tracks prey as well
      const fr = (st.smell ? st.smell * 1.5 : 20) * World.viewLen; let bf = null, bd = fr, bp = null, bpd = fr;
      for (const f of Foods.list) { const d = hyp(f.x - pl.x, f.z - pl.z); if (d < bd) { bd = d; bf = f; } }
      for (const o of Sim.ents) { if (o.isPlayer || !o.alive || !Player.wouldEat(o) || Sim.dangerous(o, pl)) continue; const d = hyp(o.x - pl.x, o.z - pl.z); if (d < bpd) { bpd = d; bp = o; } }
      if (bf) M.push({ x: bf.x, z: bf.z, y: bf.y, cls: 'fo', txt: '\u25CF', label: 'food' });
      if (bp && (st.smell || !bf)) M.push({ x: bp.x, z: bp.z, y: bp.y, cls: 'fo', txt: '\u25C6', label: 'prey' }); }
    if (Tut.active && Tut.pet && Tut.pet.alive) { const o = Tut.pet; M.push({ x: o.x, z: o.z, y: o.y, cls: 'tu', txt: '', label: Tut.bite ? 'bite this' : 'watch this', always: true }); }
    UI.markers(M); UI.updateHUD(dt);
  },
  loop(ts) {
    requestAnimationFrame(t => this.loop(t));
    if (!this.last) this.last = ts; const real = Math.min(0.1, (ts - this.last) / 1000); this.last = ts; G.time += real;
    if (document.hidden || Gfx.lost) return;
    Gfx.tick(real * 1000); Narr.place(); if (document.body.dataset.st !== G.state) document.body.dataset.st = G.state;
    if ((G.state === 'play' && !G.paused) || G.state === 'title' || G.state === 'card') {
      if (G.state !== 'play') this.titleDrive();
      this.acc = Math.min(this.acc + real * G.timeScale, 0.25); const h = 1 / 60; let n = 0;
      while (this.acc >= h && n < 12) { this.acc -= h; n++; if (G.state === 'play') this.step(h); else { G.simTime += h; Input.update(); Player.update(h); Sim.update(h); Foods.update(h); if (!Player.e.alive) this.respawn(); } }
    }
    this.draw(real);
  },
  titleDrive() { const t = G.time * 0.25, e = Player.e, N = World.nursery; const tx = N.x + Math.cos(t) * World.ref * 9, tz = N.z + Math.sin(t * 1.3) * World.ref * 6; const dx = tx - e.x, dz = tz - e.z, d = hyp(dx, dz) || 1; Input.auto = { x: dx / d * 0.6, z: dz / d * 0.6 }; e.invuln = 1; Player.energy = 1; },
  draw(real) {
    if (G.state === 'clutch') { Gfx.clear(0x0b1b20); Clutch.render(real); return; }
    if (G.state === 'evo') { Gfx.clear(0x0b1b20); const v = $('#evo-view'); if (v) Preview.render(v, real); return; }
    if (G.state === 'ending') { Ending.draw(real); return; }
    if (G.state === 'sheet') { if (this.sheetFn) this.sheetFn(real); return; }
    if (Guide.isOpen) { Gfx.clear(0x0b1b20); Guide.render(real); return; }
    if (G.state !== 'play' && G.state !== 'title' && G.state !== 'card') return;
    if (G.state !== 'title' && G.state !== 'card' && !this.botOn) Input.auto = null;
    this.frame(real); Gfx.render(World.scene, World.cam);
  },
};
const LEGEND_HTML = 'Rings show what each thing is to you: <b style="color:#5fe870">green</b> you can eat &middot; <b style="color:#cfd8dc">dotted grey</b> too tough for your mouth &middot; <b style="color:#ffb52e">amber</b> bites back or hurts to touch &middot; <b style="color:#ff5a4a">red</b> hunts you.';
const TIPS = { cranium: 'You have eyes now: red markers warn of hunters. Press Bite near small soft animals to suck them in.', jaws: 'Press Bite to seize prey. Small animals are swallowed whole; bigger ones take several bites.',
  pairedfins: 'You turn much more sharply now.', lung: 'You can gulp air: dead, stagnant water is now safe for you.', lobefins: 'Sturdy fins: sharper turns in tight places.', wrists: 'You can haul out onto mud for a short time. Watch the skin-moisture bar.',
  digits: 'You can walk. Water still keeps your skin wet and your eggs alive.', ribcage: 'Longer stays on land, and a faster walk.', dryskin: 'Your skin no longer dries out on land.', amnion: 'You can nest on dry ground. Find the hollow stump.',
  smell: 'Your food marker reaches much further, and a second one tracks prey you can eat.', lateral: 'You sense hunters all around you, even in murky water.', spines: 'Hunters that bite you are hurt and let go.', shield: 'Bites hurt less. You are heavier: plan your escapes.',
  fangs: 'Your bite on soft prey is much stronger.', crushers: 'You can crack shells and armour now.', tongue: 'On land, Bite flicks your tongue at small insects from a distance.', camo: 'Hunters notice you later.', burst: 'Sprints are faster and last longer.', clutch: 'Death now costs fewer points.', ears: 'You hear hunters on land.', eyelids: 'You see clearly in air.' };
// ---------- ending: the Permian teaser ----------
const Ending = {
  scene: null,
  build() {
    const s = this.scene = new THREE.Scene();
    const sky = new THREE.Mesh(Gfx.fsGeo, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU = position.xy*0.5+0.5; gl_Position = vec4(position.xy, 0.999, 1.0); }',
      fragmentShader: 'varying vec2 vU; void main(){ float y = vU.y; vec3 c = mix(vec3(1.6,0.62,0.18), vec3(0.75,0.3,0.22), smoothstep(0.52,0.74,y)); c = mix(c, vec3(0.12,0.12,0.24), smoothstep(0.7,1.0,y)); vec2 d = vU - vec2(0.72,0.62); d.x *= 1.6; float r = length(d); c += vec3(3.0,1.8,0.7) * (1.0 - smoothstep(0.055,0.065,r)) + vec3(1.0,0.5,0.15) * exp(-r*7.0); gl_FragColor = vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' }));
    sky.frustumCulled = false; sky.renderOrder = -10; s.add(sky);
    const sun = new THREE.DirectionalLight(0xffb060, 4); sun.position.set(5, 1.4, -10); s.add(sun); s.add(new THREE.HemisphereLight(0x5a4a6a, 0x100806, 0.5));
    const g = new THREE.PlaneGeometry(60, 30, 120, 40); g.rotateX(-Math.PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, -Math.pow(Math.abs(x) / 9, 1.8) * 0.6 + (fbm(x * 0.3 + 5, z * 0.3, 3, 3) - 0.5) * 0.7 - Math.max(0, z) * 0.25 + Math.max(0, -z - 2) * -0.1); } g.computeVertexNormals();
    s.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x1c110b, roughness: 1 })));
    const m = Creatures.model(SPECIES.dimetrodon); const mesh = this.mesh = Creatures.make(null, m); mesh.userData.key = null; mesh.scale.setScalar(2.6); mesh.rotation.y = -Math.PI / 2 + 0.25; mesh.position.set(0.4, -m.geo.userData.groundY * 2.6 - 0.02, 0); s.add(mesh);
    for (let i = 0; i < 14; i++) { const def = PROPS[i % 3 ? 'straps' : 'fern'], pm = new THREE.Mesh(def.geo({ col: [0.1, 0.09, 0.05] }), new THREE.MeshStandardMaterial({ color: 0x0c0906, roughness: 1, side: THREE.DoubleSide })); const x = (i - 7) * 1.5 + Math.sin(i * 7) * 0.6 + (Math.abs(i - 7) < 2 ? 3.2 : 0), z = 0.2 + (i % 4) * 0.5; pm.position.set(x, -Math.pow(Math.abs(x) / 9, 1.8) * 0.6 - z * 0.25 + 0.02, z); pm.scale.setScalar(0.35 + (i % 3) * 0.18); s.add(pm); }
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  },
  show() {
    if (!this.scene) this.build(); Preview.begin(true); GU.uWater.value.set(1, -1e6, 0, 0); GU.uCaust.value.x = 0; setC(GU.uRimCol.value, [1, 0.55, 0.2]); this.scene.environment = null;
    const st = G.stats, mins = Math.max(1, Math.round(st.playSec / 60)); Store.set('done', 1); Audio_.play('breed'); Audio_.setAmbience('land');
    // the whole path taken, stage by stage, with the side branches that died out
    const last = {}; for (const h of Game.hist) last[h.st] = h; let path = '';
    STAGES.forEach((sg, i) => { const h = last[i]; if (!h) return; path += `<div class="pn"><b>${sg.period}</b> &middot; ${Math.round(sg.ma)} million years ago<br>${GRADES[h.gr].name}, ${fmtLen(h.len)}, like <em>${h.like}</em><span>\u2514 ${LOST[sg.id]}</span></div>`; });
    UI.show('card', true); UI.card(`<div class="cap">Carboniferous, about 310 million years ago</div><h1>The shelled egg</h1><p>In the dry heart of a hollow stump your eggs lie safe, each with its own private pond inside a shell. Your lineage no longer needs the water. From a five-centimetre ribbon in a Cambrian sea, it has become the first of the amniotes.</p>
      <div class="stats2"><div><b>${Game.gen}</b>generations</div><div><b>${st.eaten}</b>meals</div><div><b>${st.deaths}</b>deaths</div><div><b>${mins}</b>minutes</div></div>
      <div class="path"><div class="cap">The path your lineage took, and the branches that ended</div>${path}</div>
      <p style="font-size:13px;color:var(--dim)">Next era: the Permian drylands, where a sail-backed hunter waits on the ridge. Dimetrodon is no dinosaur: it is closer kin to you.</p>`, 'ending', null, null);
    Narr.say('ending'); Narr.say('ending_permian');
    const c = $('#card'); const row = el('div'); row.innerHTML = '<button class="btn go" id="end-title">Back to title</button><button class="btn sec" id="end-more">Keep exploring the uplands</button>'; c.appendChild(row);
    $('#end-title').onclick = () => { Preview.end(); UI.show('card', false); Game.toTitle(); }; $('#end-more').onclick = () => { Preview.end(); UI.show('card', false); Player.mature = false; Player.growth = 0.3; Player.applyGrowth(); Game.beginPlay(); };
  },
  draw(dt) { if (!this.scene) return; const cam = this.cam, asp = Gfx.w / Gfx.h; cam.aspect = asp; const d = asp > 1 ? 11.5 : 7.5 / asp; cam.position.set(Math.sin(G.time * 0.05) * 0.5, 0.35, d); cam.lookAt(0.2, asp > 1 ? -1.55 : -d * 0.17, 0); cam.updateProjectionMatrix();
    Creatures.animate(this.mesh, dt, 0.25, 0, 0, true); GU.uTime.value = G.time; const g = Gfx.grade; g.exposure = 1; g.bloom = 0.9; g.dofAmt = 0; g.tint.set(1.04, 0.98, 0.92); g.vig = 0.7; Gfx.render(this.scene, cam); },
};
