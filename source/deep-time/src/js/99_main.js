// ---------- start-up and test hooks ----------
Game.boot();
window.__game = {
  G, Game, Player, Sim, World, Gfx, Foods, UI, Input, Evo, Preview, Guide, Study, Slots, Tut, STAGES, SPECIES, INNOV, Creatures, EVENTS, Store, get Quiz() { return typeof Quiz !== 'undefined' ? Quiz : null; }, get Narr() { return typeof Narr !== 'undefined' ? Narr : null; }, get Clutch() { return typeof Clutch !== 'undefined' ? Clutch : null; },
  state() { const e = Player.e; return { state: G.state, paused: G.paused, stage: Game.stage().id, gen: Game.gen, genInStage: Game.genInStage, mp: Player.mp, grade: Player.stats ? Player.stats.grade : 0, growth: +Player.growth.toFixed(3), mature: Player.mature,
    hp: e ? +(e.hp / e.maxHp).toFixed(2) : 0, energy: +Player.energy.toFixed(2), deaths: G.stats.deaths, ents: Sim.ents.length, foods: Foods.list.length, tier: Gfx.tierName, t: +G.simTime.toFixed(1), x: e ? e.x : 0, z: e ? e.z : 0 }; },
  grant(n) { Player.mp += n; },
  step(n) { for (let i = 0; i < n; i++) { if (G.state !== 'play' || G.paused) break; Game.step(1 / 60); } return this.state(); },
  setTimeScale(k) { G.timeScale = k; },
  setQuality(q) { G.settings.quality = q; Gfx.auto = false; Gfx.scale = 1; Gfx.setTier(q); },
  lockScale(s) { Gfx.lockedScale = s; Gfx.resize(true); },
  bot(on) { Game.botOn = on; if (!on) Input.auto = null; },
  // contact sheet of models for visual checks: ids = species ids or genomes
  sheet(ids, view, cols) { G.state = 'sheet'; UI.show('title', false); UI.show('card', false); UI.setPlayUI(false); const n = ids.length; cols = cols || Math.ceil(Math.sqrt(n * Gfx.w / Gfx.h)); const rows = Math.ceil(n / cols), cw = Gfx.w / cols, ch = Gfx.h / rows;
    const models = ids.map(id => typeof id === 'string' ? Creatures.model(SPECIES[id]) : (() => { const ph = phenoFromGenome(id); return { geo: buildVertebrate(ph, 2), look: vertebrateLook(ph) }; })());
    Preview.begin(false); Preview.view = view || 'three'; Preview.spin = false; Preview.rot = view === 'top' ? Math.PI / 2 : 0.9;
    Game.sheetFn = (dt) => { Gfx.clear(0x0b1b20); models.forEach((m, i) => { Preview.set(m, false); const l = (i % cols) * cw, t = Math.floor(i / cols) * ch; Preview.render({ getBoundingClientRect: () => ({ left: l, top: t, width: cw, height: ch, bottom: t + ch }) }, dt, 0x0b1b20 + (((i + Math.floor(i / cols)) % 2) ? 0x030404 : 0)); }); }; },
  give(ids) { for (const id of ids) Player.genome.i[id] = 1; },
  jump(idx, genome) { if (genome) Player.genome = genome; Game.stageIdx = idx; Game.genInStage = 0; Game.buildWorld(false); Game.beginPlay(); UI.show('card', false); UI.show('title', false); },
};
