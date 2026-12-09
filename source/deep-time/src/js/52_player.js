// ---------- the player's animal: movement, feeding, biting, growth, breath and moisture ----------
const Player = {
  genome: newGenome(), stats: null, e: null, energy: 1, growth: 0, mp: 0, stamina: 1, breath: 1, moist: 1, biteCd: 0, mature: false, hintT: 0, eatenKinds: {}, lastHurt: null,
  sizeK() { return Math.max(1, this.stats.len / World.ref); },
  need() { return 14 * this.sizeK() * this.stats.growMul; },
  stealth() { const k = this.e.len / World.ref; return this.stats.stealth * clamp(0.75 + 0.25 * k, 0.7, 1.5) * (this.hidden ? 0.5 : 1); },
  refresh() { this.stats = computeStats(this.genome); },
  spawn(x, z, growth) {
    this.refresh(); const st = this.stats;
    if (this.e && this.e.mesh) Creatures.dispose(this.e.mesh, true);
    const ph = phenoFromGenome(this.genome), geo = buildVertebrate(ph, Math.max(1, Gfx.tier.detail)), look = vertebrateLook(ph);
    const mesh = Creatures.make(null, { geo, look }); World.group.add(mesh);
    const e = this.e = { id: 0, isPlayer: true, sp: { id: 'player', hover: 1.25, medium: 'both', armour: 0, ai: 'player' }, x, z, y: 0, yaw: Math.PI, spd: 0, len: st.len, top: st.swim, alive: true, mesh, jaw: 0, turnV: 0, invuln: 2.5, fade: 1,
      groundY: mesh.userData.groundY, rad: Math.max(0.1, mesh.userData.halfW) * st.len, medium: st.landBL > 0 ? 'both' : 'water', hp: st.hp, maxHp: st.hp, inWater: true, depth: 1, cd: 0 };
    this.growth = growth || 0; this.mature = this.growth >= 1; this.energy = 0.85; this.stamina = 1; this.breath = 1; this.moist = 1; this.biteCd = 0; this.hidden = false; this.landT = 0;
    this.applyGrowth(); e.y = Sim.restY(e); mesh.position.set(e.x, e.y, e.z);
    Sim.player = e; Sim.ents.push(e); return e;
  },
  applyGrowth() { const e = this.e, k = 0.78 + 0.22 * Math.min(1, this.growth); e.len = this.stats.len * k; e.mesh.scale.setScalar(e.len); e.rad = Math.max(0.1, e.mesh.userData.halfW) * e.len; },
  // could the player eat this animal (so it should flee)?
  wouldEat(o) { const st = this.stats; if (st.grade < 1) return false; if (o.len <= st.gape * st.len) return st.grade >= 2 || o.sp.soft; return st.grade >= 2 && o.len < st.len * 1.3 && this.biteDamage(o) > o.maxHp * 0.12; },
  biteDamage(o) { const st = this.stats, arm = Math.min(0.95, o.sp.armour * (o.armourUp ? 1.35 : 1)); return st.bite * (1 - arm * (1 - st.pierce)); },
  update(dt) {
    const e = this.e, st = this.stats; if (!e || !e.alive) return;
    const sea = World.stage.mode === 'sea';
    e.invuln -= dt; this.biteCd -= dt; e.jaw = Math.max(0, e.jaw - dt * 4); this.hintT -= dt;
    // --- steering ---
    let mx = Input.mx, mz = Input.mz, thr = Math.min(1, hyp(mx, mz));
    const land = !sea && !e.inWater, wade = sea ? 1 : smooth(e.len * 0.08, e.len * 0.3, e.depth);
    const sprint = Input.sprint && this.stamina > 0.05 && thr > 0.2;
    if (sprint) this.stamina = Math.max(0, this.stamina - dt / st.stamina); else this.stamina = Math.min(1, this.stamina + dt / (st.stamina * 2.2));
    let top = lerp(st.land, st.swim, wade) * (sprint ? st.sprintMul : 1);
    if (this.energy <= 0) top *= 0.8; if (this.breath <= 0 || this.moist <= 0) top *= 0.7; if (this.slow > 0) { top *= 0.6; this.slow -= dt; }
    e.top = lerp(st.land, st.swim, wade);
    if (thr > 0.05) { const want = Math.atan2(mx, mz), dy = angDiff(e.yaw, want), maxT = st.turn * dt * (land ? 0.8 : 1), turn = clamp(dy, -maxT, maxT); e.yaw += turn; e.turnV = lerp(e.turnV, turn / Math.max(dt, 1e-4), 0.25);
      const target = top * thr * (Math.abs(dy) > 1.4 ? 0.55 : 1); e.spd = lerp(e.spd, target, Math.min(1, dt * (target > e.spd ? 4 : 2.5))); }
    else { e.spd = lerp(e.spd, 0, Math.min(1, dt * (land ? 6 : 1.8))); e.turnV = lerp(e.turnV, 0, 0.2); }
    let nx = e.x + Math.sin(e.yaw) * e.spd * dt, nz = e.z + Math.cos(e.yaw) * e.spd * dt;
    if (!sea) {      // the water's edge: needs the right body to cross
      const dep = World.waterY - World.hAt(nx, nz), body = st.len * 0.12;
      if (st.landBL <= 0 && dep < body * 0.9) { nx = e.x; nz = e.z; e.spd *= 0.3; if (this.hintT <= 0) { this.hintT = 6; Bus.emit('blocked', 'shore'); } }
    }
    const lim = World.R * 0.93, rd = hyp(nx, nz); if (rd > lim) { nx *= lim / rd; nz *= lim / rd; if (this.hintT <= 0) { this.hintT = 8; Bus.emit('blocked', 'edge'); } }
    const p = Player._p || (Player._p = { x: 0, z: 0 }); p.x = nx; p.z = nz; World.collide(p, e.rad * 0.7); e.x = p.x; e.z = p.z;
    const ty = Sim.restY(e); e.y = lerp(e.y, ty, Math.min(1, dt * 5));
    const m = e.mesh; m.position.set(e.x, e.y, e.z); m.rotation.set(0, e.yaw, land ? 0 : clamp(-e.turnV * 0.09, -0.4, 0.4));
    Creatures.animate(m, dt, e.spd / e.len, e.turnV, e.jaw, land);
    if (e.invuln > 0) m.userData.tint.set(1, 1, 1, 0.25 + 0.2 * Math.sin(G.time * 14)); else m.userData.tint.w = Math.max(0, m.userData.tint.w - dt * 3);
    // --- body upkeep ---
    this.energy = Math.max(0, this.energy - dt * st.upkeep / 170 * (sprint ? 1.8 : 1));
    if (this.energy <= 0 && e.hp > e.maxHp * 0.12) e.hp -= e.maxHp * 0.012 * dt;
    else if (this.energy > 0.25 && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * st.regen * dt);
    this.envUpdate(dt, sea, land);
    // --- feeding ---
    const mxm = e.x + Math.sin(e.yaw) * e.len * 0.4, mzm = e.z + Math.cos(e.yaw) * e.len * 0.4;
    const f = Foods.near(mxm, mzm, e.len * 0.5); if (f) this.eatFood(f);
    if (Input.take('bite') && this.biteCd <= 0) this.bite();
    // --- breeding ---
    const site = World.goal && this.canGoal() ? World.goal : World.nursery, atSite = hyp(e.x - site.x, e.z - site.z) < site.r, atN = hyp(e.x - World.nursery.x, e.z - World.nursery.z) < World.nursery.r;
    World.nursery.active = this.mature; if (World.goal) World.goal.active = this.mature && this.canGoal();
    this.atSite = this.mature && (atSite || atN) ? (atSite && site === World.goal ? 'goal' : 'nursery') : null;
    if (this.atSite && Input.take('use')) Bus.emit('breed', this.atSite);
    Input.q.use = false; Input.q.bite = false;
  },
  canGoal() { return Game.goalReady(); },
  envUpdate(dt, sea, land) {
    const e = this.e, st = this.stats; let inDead = false, inFire = false, cover = false;
    for (const h of World.hazards) { const d = hyp(e.x - h.x, e.z - h.z); if (d < h.r) { if (h.type === 'dead') inDead = true; else if (h.type === 'fire' && land) inFire = true; } }
    this.inDead = inDead && !land;
    if (this.inDead && st.breath !== Infinity) { this.breath = Math.max(0, this.breath - dt / st.breath); if (this.breath <= 0 && e.hp > e.maxHp * 0.15) e.hp -= e.maxHp * 0.03 * dt; }
    else this.breath = Math.min(1, this.breath + dt * (land && st.breath !== Infinity && st.landBL <= 0 ? 0 : 0.35));
    if (this.inDead && st.breath === Infinity) { this.gulpT = (this.gulpT || 0) - dt; if (this.gulpT <= 0) { this.gulpT = 4; Sim.puff(e.x, e.y + e.len * 0.3, e.z, e.len * 0.5, 'bubble'); } }
    if (land) { this.landT += dt; if (st.landTime !== Infinity) { this.wetGround = e.depth > -World.ref * 0.3; const dry = (World.mods.dryMul || 1) * (this.wetGround ? 0.3 : 1); this.moist = Math.max(0, this.moist - dt / st.landTime * dry); if (this.moist <= 0 && e.hp > e.maxHp * 0.15) e.hp -= e.maxHp * 0.025 * dt; } }
    else { this.moist = Math.min(1, this.moist + dt * 0.5); this.landT = 0; }
    if (inFire) { this.fireT = (this.fireT || 0) + dt; if (this.fireT > 0.5 && e.hp > e.maxHp * 0.15) { this.fireT = 0; this.hurt(e.maxHp * 0.06, null, 'fire'); } }
    this.onLand = land;
  },
  gainMP(n, x, y, z) { n = Math.max(1, Math.round(n)); this.mp += n; G.stats.earned = (G.stats.earned || 0) + n; Bus.emit('mp', n, x, y, z); },
  feed(food) { const need = this.need(); this.energy = Math.min(1, this.energy + food / (need * 0.6));
    if (!this.mature) { this.growth = Math.min(1, this.growth + food / need); this.applyGrowth(); if (this.growth >= 1) { this.mature = true; Bus.emit('mature'); } } },
  eatFood(f) { Foods.remove(f); this.feed(f.food); this.gainMP(f.mp * (this.mature ? 0.6 : 1), f.x, f.y, f.z); G.stats.eaten++; Bus.emit('eat', f.kind); },
  bite() {
    const e = this.e, st = this.stats; this.biteCd = 0.42; e.jaw = 1; e.spd = Math.min(e.top * 1.6, e.spd + e.top * 0.35); Bus.emit('bite');
    const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw), tongue = st.tongue && this.onLand ? 2.2 : 1; let best = null, bs = 1e9;
    for (const o of Sim.ents) { if (o === e || !o.alive) continue; const dx = o.x - e.x, dz = o.z - e.z, d = hyp(dx, dz), reach = (e.len * 0.62 * (st.reach || 1) + o.rad) * (tongue > 1 && o.len < e.len * 0.4 ? tongue : 1) * (o === Tut.pet ? 1.5 : 1);      // the practice animal is a little easier to catch
      if (d > reach) continue; if (o.sp.medium === 'air' && o.alt > e.len * 1.2) continue; const dot = d > 1e-6 ? (dx * fx + dz * fz) / d : 1; if (dot < 0.3 && d > e.len * 0.35) continue; const s = d - dot * e.len * 0.3; if (s < bs) { bs = s; best = o; } }
    const mx = e.x + fx * e.len * 0.5, mz = e.z + fz * e.len * 0.5;
    if (!best) { Sim.puff(mx, e.y, mz, e.len * 0.35, 'snap'); return; }
    const o = best; Study.gain(o.sp, 4, o);
    if (st.grade < 1) { Bus.emit('hint', 'nojaw'); Sim.puff(mx, e.y, mz, e.len * 0.35, 'snap'); return; }
    if (o.len <= st.gape * st.len && (st.grade >= 2 || o.sp.soft) && (o.hp <= this.biteDamage(o) * 3 || o.sp.soft)) return this.eatAnimal(o, true);
    if (st.grade < 2) { Bus.emit('hint', o.sp.soft ? 'toobig' : 'hardshell'); Sim.puff(mx, e.y, mz, e.len * 0.35, 'snap'); return; }
    const dmg = this.biteDamage(o);
    if (dmg < o.maxHp * 0.07) { Bus.emit('hint', o.sp.armour > 0.3 ? 'armoured' : 'toostrong'); Sim.puff(o.x, o.y, o.z, e.len * 0.4, 'clank'); o.hurtT = 2; o.provoked = 6; return; }
    o.hp -= dmg; o.hurtT = 2.5; o.provoked = 8; Sim.puff(o.x, o.y, o.z, e.len * 0.5, 'hit'); if (o.mesh) o.mesh.userData.tint.set(1, 0.9, 0.8, 0.5); Bus.emit('hit', o);
    if (o.sp.spiny && st.armour < 0.3) this.hurt(natBite(o.len) * o.sp.spiny, o, 'spines');
    if (o.hp <= 0) this.eatAnimal(o, o.len <= st.gape * st.len * 1.5);
  },
  eatAnimal(o, whole) {
    // a meal is worth what it weighs against your own body: several fitting prey make a generation
    const sp = o.sp, st = this.stats, first = !this.eatenKinds[sp.id]; this.eatenKinds[sp.id] = (this.eatenKinds[sp.id] || 0) + 1;
    const frac = Math.min(1.5, 1.25 * Math.pow(o.len / st.len, 2.2)), food = frac * 14 * this.sizeK(), mp = Sim.mpFor(sp, frac);
    if (whole) { this.feed(food); this.gainMP(mp * (this.mature ? 0.6 : 1) + (first ? 8 : 0), o.x, o.y, o.z); Sim.puff(o.x, o.y, o.z, o.len, 'eat'); }
    else { const n = clamp(Math.round(frac * 4), 2, 5); for (let i = 0; i < n; i++) Foods.add('chunk', o.x + rr(-0.4, 0.4) * o.len, o.z + rr(-0.4, 0.4) * o.len, food / n, mp / n); this.gainMP(first ? 8 : 2, o.x, o.y, o.z); Sim.puff(o.x, o.y, o.z, o.len, 'eat'); }
    G.stats.eaten++; Sim.hunted(sp); Sim.remove(o); Bus.emit('ate', sp, first);
  },
  hurt(dmg, src, kind) {
    const e = this.e; if (!e.alive || e.invuln > 0 || Tut.active) return false;
    dmg *= (1 - this.stats.armour); e.hp -= dmg; e.invuln = 0.55; World.shake = Math.min(1, 0.5 + dmg / e.maxHp * 2); this.lastHurt = src ? src.sp : null;
    if (src) { const dx = e.x - src.x, dz = e.z - src.z, d = hyp(dx, dz) || 1; e.x += dx / d * e.len * 0.5; e.z += dz / d * e.len * 0.5; }
    if (src && src.sp) Study.gain(src.sp, 4, src);
    e.mesh.userData.tint.set(1, 0.25, 0.2, 0.6); Bus.emit('hurt', kind, dmg / e.maxHp);
    if (e.hp <= 0) { if (kind === 'fire' || kind === 'sting') { e.hp = e.maxHp * 0.05; return true; } e.hp = 0; e.alive = false; Bus.emit('death', src ? src.sp : null, kind); }
    return true;
  },
};
