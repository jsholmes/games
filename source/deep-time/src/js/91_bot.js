// ---------- autopilot used by the scripted test run (not reachable from the interface) ----------
Game.botPath = ['cranium', 'jaws', 'pairedfins', 'bone', 'lung', 'lobefins', 'wrists', 'digits', 'dryskin', 'ribcage', 'amnion'];
Game.bot = function (dt) {
  const e = Player.e, st = Player.stats; if (!e || !e.alive) { Input.auto = { x: 0, z: 0 }; return; }
  const b = this._bot || (this._bot = { px: e.x, pz: e.z, stuckT: 0, wanderT: 0, wx: 0, wz: 1, chk: 0 });
  let tx = null, tz = null, bite = false, use = false, sprint = false;
  const probe = { isPlayer: true, medium: e.medium, len: e.len };
  if (Player.mature && Player.energy > 0.3) { const s = World.goal && Game.goalReady() ? World.goal : World.nursery; tx = s.x; tz = s.z; use = !!Player.atSite; }
  else {
    const inHaz = (x, z) => { for (const h of World.hazards) { if (h.type === 'dead' && st.breath === Infinity) continue; if (hyp(x - h.x, z - h.z) < h.r * 1.25) return true; } return false; };
    let bd = 1e9, pickF = null; for (const f of Foods.list) { if (f.skip || inHaz(f.x, f.z) || !Sim.canGo(probe, f.x, f.z) || (Player.mature && World.stage.mode !== 'sea' && World.depthAt(f.x, f.z) < 0)) continue; const d = hyp(f.x - e.x, f.z - e.z); if (d < bd) { bd = d; tx = f.x; tz = f.z; pickF = f; } }
    if (pickF && !pickF.sp && pickF === b.lastF) { b.sameT = (b.sameT || 0) + dt; if (bd < b.bestD - e.len * 0.5) { b.bestD = bd; b.sameT = 0; } if (b.sameT > 7) { pickF.skip = 1; b.sameT = 0; b.lastF = null; } } else if (!pickF || !pickF.sp) { b.lastF = pickF; b.sameT = 0; b.bestD = bd; }
    for (const o of Sim.ents) { if (o.isPlayer || !o.alive || o.botSkip || o.sp.medium === 'air' || !Player.wouldEat(o) || Sim.dangerous(o, e) || o.sp.sting || o.sp.spiny) continue; if (!Sim.canGo(probe, o.x, o.z)) continue; const d = hyp(o.x - e.x, o.z - e.z) * 0.7; if (d < bd) { bd = d; tx = o.x; tz = o.z; pickF = o; if (d < e.len * 1.2) bite = true; } }
    if (pickF && pickF.sp && pickF === b.lastO) { b.chaseT = (b.chaseT || 0) + dt; if (b.chaseT > 12) { pickF.botSkip = 1; b.chaseT = 0; } } else if (pickF && pickF.sp) { b.lastO = pickF; b.chaseT = 0; }
    if (tx == null) { tx = e.x + b.wx; tz = e.z + b.wz; }
  }
  let dx = tx - e.x, dz = tz - e.z, d = hyp(dx, dz) || 1; dx /= d; dz /= d;
  // keep clear of hunters and hazards
  for (const o of Sim.ents) { if (o.isPlayer || !o.alive) continue; if (!(Sim.dangerous(o, e) || o.sp.sting)) continue; const ox = e.x - o.x, oz = e.z - o.z, od = hyp(ox, oz), safe = o.sp.ai === 'bulk' ? o.len * 0.9 : (o.sp.sting ? 1.5 : o.state === 'chase' ? 7 : 4.5) * Math.max(o.len * 0.6, World.viewLen); if (od < safe * (Player.energy < 0.15 ? 0.55 : 1)) { const k = (safe - od) / safe * 2.6, px = -oz / od, pz = ox / od, sg = (px * dx + pz * dz) >= 0 ? 1 : -1, hunting = o.state === 'chase' || o.state === 'lunge'; dx += ox / od * k * (hunting ? 1 : 0.5) + px * sg * k * 1.4; dz += oz / od * k * (hunting ? 1 : 0.5) + pz * sg * k * 1.4; if (hunting) sprint = true; } }
  for (const h of World.hazards) { if (h.type === 'dead' && st.breath === Infinity) continue; const ox = e.x - h.x, oz = e.z - h.z, od = hyp(ox, oz); if (od < h.r * 1.2) { const k = 3; dx += ox / od * k; dz += oz / od * k; } }
  if (Player.onLand && st.landTime !== Infinity && !Player.mature && Player.moist < 0.45) { /* head for the nearest water */ let best = null, bd2 = 1e9; for (let a = 0; a < 12; a++) for (let r = 2; r < 30; r += 3) { const x = e.x + Math.cos(a * TAU / 12) * r * World.ref, z = e.z + Math.sin(a * TAU / 12) * r * World.ref; if (World.depthAt(x, z) > e.len * 0.15 && r < bd2) { bd2 = r; best = [x, z]; } } if (best) { dx = best[0] - e.x; dz = best[1] - e.z; } }
  // unstick
  b.chk -= dt; if (b.chk <= 0) { b.chk = 1.5; if (hyp(e.x - b.px, e.z - b.pz) < e.len * 0.6) { b.stuckT = 1.6; const a = rr(0, TAU); b.wx = Math.cos(a); b.wz = Math.sin(a); } b.px = e.x; b.pz = e.z; }
  b.wanderT -= dt; if (b.wanderT <= 0) { b.wanderT = 4; const a = rr(0, TAU); b.wx = Math.cos(a) * World.ref * 20; b.wz = Math.sin(a) * World.ref * 20; }
  if (b.stuckT > 0) { b.stuckT -= dt; dx = b.wx; dz = b.wz; }
  d = hyp(dx, dz) || 1; Input.auto = { x: dx / d, z: dz / d, bite, use, sprint };
};
// spend points the way a sensible player might: the main path first, then useful sliders
Game.botEvolve = function () {
  if (G.state === 'clutch') { Clutch.pick(0); }
  if (G.state !== 'evo') return false;
  const nref = (STAGES[Math.min(STAGES.length - 1, this.stageIdx + (this.willAdvance() || this.cross ? 1 : 0))] || this.stage()).ref;
  for (let k = 0; k < 2; k++) { const s = SLD.size, v = Evo.draft.s.size; if (lenOfSize(v) < nref * 0.7 && v - Evo.base.s.size < MAX_SLIDER_STEP && Player.mp - Evo.cost() >= notchCost(s, v, v + 1)) Evo.act('inc:size'); }
  for (const id of this.botPath) { if (Player.genome.i[id] || Evo.bought.includes(id)) continue; const inn = INN[id]; if (!innovMissing(Evo.base, inn).length && Evo.cost() + inn.cost <= Player.mp) Evo.act('buy:' + id); }
  const want = this.stage().era === 0 ? ['size', 'tail', 'jaw', 'fins', 'eyes'] : ['size', 'fins', 'jaw', 'eyes'];
  for (let pass = 0; pass < 2; pass++) for (const id of want) { const s = SLD[id]; if (!sliderUnlocked(Evo.draft, s)) continue; const v = Evo.draft.s[id]; if (id === 'size' && lenOfSize(v + 1) > this.stage().ref * 1.25) continue;
    const nextMain = this.botPath.find(p => !Evo.draft.i[p]); const reserve = nextMain ? INN[nextMain].cost * 0.5 : 0;
    if (v < s.max && v - Evo.base.s[id] < MAX_SLIDER_STEP && Player.mp - Evo.cost() - notchCost(s, v, v + 1) >= reserve) Evo.act('inc:' + id); }
  Evo.act('hatch'); return true;
};
