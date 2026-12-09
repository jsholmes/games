// ---------- simulation: animals, behaviour, food, populations ----------
const Sim = {
  ents: [], foods: [], pressure: {}, spawnT: 0, foodT: 0, idc: 1, fx: [], eventMul: {}, foodMul: 1, seen: {},
  reset() {
    for (const e of this.ents) if (e.mesh) { if (e.isPlayer) Creatures.dispose(e.mesh, true); else Creatures.release(e.mesh); }
    this.ents = []; this.foods = []; this.pressure = {}; this.fx = []; this.player = null; this.thinned = {};
  },
  make(sp, x, z, o) {
    const len = sp.len * (o && o.scale || rr(0.88, 1.12));
    const e = { id: this.idc++, sp, x, z, y: 0, yaw: rr(0, TAU), spd: 0, len, maxHp: natHP(len) * sp.hpK, bite: natBite(len) * sp.biteK, top: natSpeed(sp.spd, len),
      state: 'wander', t: rr(0, 3), tx: x, tz: z, hx: x, hz: z, cd: 0, jaw: 0, turnV: 0, alive: true, fade: 0, target: null, armourUp: 0, provoked: 0, alt: sp.medium === 'air' ? len * 3 : 0, leader: null, dx: 0, dz: 1, want: 0.3, hurtT: 0 };
    e.hp = e.maxHp; e.turn = 3.2 * Math.pow(0.05 / len, 0.22) * (sp.turnK || 1);
    e.mesh = Creatures.make(sp); e.mesh.scale.setScalar(len); World.group.add(e.mesh);
    e.groundY = e.mesh.userData.groundY; e.rad = Math.max(0.12, e.mesh.userData.halfW) * len;
    e.y = this.restY(e); this.ents.push(e); return e;
  },
  remove(e) { e.alive = false; if (e.mesh) { if (e.isPlayer) Creatures.dispose(e.mesh, true); else Creatures.release(e.mesh); e.mesh = null; } },
  // where an animal's body sits: hovering over the seabed, at the surface of a pool, or on the ground
  restY(e) {
    const h = World.hAt(e.x, e.z), sp = e.sp;
    if (World.stage.mode === 'sea') return h + (sp.hover + 0.12) * e.len - e.groundY * e.len * 0.0;
    const dep = World.waterY - h, body = e.len * 0.12;
    e.depth = dep; e.inWater = dep > body * 0.8;
    if (sp.medium === 'air') return h + e.alt;
    const ground = h - e.groundY * e.len;
    if (e.inWater) return Math.max(ground, Math.min(World.waterY - body * 0.9, h + (sp.hover + 0.12) * e.len));
    return ground;
  },
  canGo(e, x, z) {       // medium limits in shore / swamp / estuary stages
    if (World.stage.mode === 'sea') return true;
    const dep = World.waterY - World.hAt(x, z), body = e.len * 0.12, m = e.isPlayer ? e.medium : e.sp.medium;
    if (m === 'air') return true;
    if (m !== 'land' && !e.isPlayer && World.hazards.length && dep > 0) for (const h of World.hazards) if (h.type === 'dead' && hyp(x - h.x, z - h.z) < h.r * 0.9) return false;
    if (m === 'water') return dep > body * 1.1; if (m === 'land') return dep < body * 0.9; return true;
  },
  dangerous(e, pl) {     // would this animal attack the player?
    const sp = e.sp; if (!sp.hunts || !pl) return sp.ai === 'bulk' || !!sp.sting;
    const r = pl.len / e.len; return r >= sp.hunts[0] && r <= sp.hunts[1];
  },
  // ---------- per-frame ----------
  update(dt) {
    const pl = this.player, ents = this.ents;
    this.spawnT -= dt; if (this.spawnT <= 0) { this.spawnT = 0.35; this.spawnTick(); }
    for (const k in this.pressure) this.pressure[k] = Math.min(1, this.pressure[k] + dt * 0.004);
    for (let i = 0; i < ents.length; i++) { const e = ents[i]; if (!e.alive || e.isPlayer) continue; this.think(e, dt, pl); this.move(e, dt); }
    // soft separation so bodies do not overlap
    for (let i = 0; i < ents.length; i++) { const a = ents[i]; if (!a.alive) continue; for (let j = i + 1; j < ents.length; j++) { const b = ents[j]; if (!b.alive) continue;
      const dx = b.x - a.x, dz = b.z - a.z, m = (a.rad + b.rad) * 0.9; if (Math.abs(dx) > m || Math.abs(dz) > m) continue; const d = hyp(dx, dz); if (d >= m || d < 1e-6) continue;
      if (a.sp.medium === 'air' || b.sp.medium === 'air') continue;
      const ma = a.len * a.len * a.len, mb = b.len * b.len * b.len, k = (m - d) / d, fa = mb / (ma + mb), fb = 1 - fa; a.x -= dx * k * fa; a.z -= dz * k * fa; b.x += dx * k * fb; b.z += dz * k * fb;
      if (a.sp.sting && b.isPlayer) this.sting(a, b); else if (b.sp.sting && a.isPlayer) this.sting(b, a);
      if (a.sp.ai === 'bulk' && b.isPlayer) this.trample(a, b); else if (b.sp.ai === 'bulk' && a.isPlayer) this.trample(b, a); } }
    for (let i = ents.length - 1; i >= 0; i--) if (!ents[i].alive) ents.splice(i, 1);
    for (let i = this.fx.length - 1; i >= 0; i--) { const f = this.fx[i]; f.t += dt; if (f.t > f.life) this.fx.splice(i, 1); }
  },
  sting(j, pl) { if (j.cd > 0 || pl.invuln > 0) return; j.cd = 1.5; Player.hurt(natBite(j.len) * j.sp.sting, j, 'sting'); },
  trample(a, pl) { if (a.cd > 0 || a.spd < a.top * 0.2) return; a.cd = 1.2; Player.hurt(natBite(a.len) * 0.12, a, 'trample'); },
  think(e, dt, pl) {
    const sp = e.sp; e.t -= dt; e.cd -= dt; e.provoked -= dt; e.hurtT -= dt; if (e.fade < 1) e.fade = Math.min(1, e.fade + dt * 1.5);
    e.jaw = Math.max(0, e.jaw - dt * 3.5);
    let pd = 1e9, pdx = 0, pdz = 0; if (pl && pl.alive) { pdx = pl.x - e.x; pdz = pl.z - e.z; pd = hyp(pdx, pdz); }
    const sightM = sp.sight * e.len;
    if (sp.medium === 'air') { const low = e.state === 'chase' && e.target === pl && pd < e.len * 5; e.alt = lerp(e.alt, low ? pl.len * 0.25 : e.len * 3, Math.min(1, dt * 1.8)); }
    const wander = (speedK, range) => { if (e.t <= 0 || hyp(e.tx - e.x, e.tz - e.z) < e.len) { const a = rr(0, TAU), r = rr(0.3, 1) * range * e.len; let tx = e.hx + Math.cos(a) * r, tz = e.hz + Math.sin(a) * r;
        if (!this.canGo(e, tx, tz)) { tx = e.hx; tz = e.hz; } e.tx = tx; e.tz = tz; e.t = rr(2.5, 6); }
      this.steer(e, e.tx - e.x, e.tz - e.z, speedK); };
    switch (sp.ai) {
      case 'drift': { e.driftA = (e.driftA || rr(0, TAU)) + dt * 0.1 * Math.sin(G.simTime * 0.2 + e.id); this.steer(e, Math.cos(e.driftA), Math.sin(e.driftA), 0.6); e.mesh.scale.set(e.len * (1 + 0.07 * Math.sin(G.simTime * 2.2 + e.id)), e.len * (1 - 0.1 * Math.sin(G.simTime * 2.2 + e.id)), e.len * (1 + 0.07 * Math.sin(G.simTime * 2.2 + e.id))); break; }
      case 'flee': case 'graze': case 'school': {
        // threats: a player able to eat it, or any hunter close by
        let fx = 0, fz = 0, scared = false;
        if (pl && pl.alive && !e.tame && pd < sightM * (pl.spd > pl.top * 0.9 ? 1.2 : 0.75) && Player.wouldEat(e)) { fx -= pdx / pd; fz -= pdz / pd; scared = true; }
        if (e.threat && e.threat.alive) { const tx = e.threat.x - e.x, tz = e.threat.z - e.z, td = hyp(tx, tz); if (td < sightM * 1.5) { fx -= tx / td; fz -= tz / td; scared = true; } else e.threat = null; }
        if (e.hurtT > 0) scared = true;
        if (e.state === 'enroll') { e.want = 0; e.armourUp = 1; if (e.t <= 0 && !scared) { e.state = 'wander'; e.armourUp = 0; } else if (e.t <= 0) e.t = 0.8; break; }
        if (scared) { if (sp.enroll && (pd < e.len * 2.5 || e.hurtT > 0)) { e.state = 'enroll'; e.t = 3; break; } if (fx === 0 && fz === 0) { fx = Math.sin(e.yaw); fz = Math.cos(e.yaw); } this.steer(e, fx, fz, sp.ai === 'graze' ? 0.9 : 1.25); e.t = 0; break; }
        if (sp.ai === 'school' && e.leader && e.leader.alive) { const L = e.leader, ox = Math.cos(e.id * 2.4) * e.len * 2.2, oz = Math.sin(e.id * 2.4) * e.len * 2.2, tx = L.x + ox - e.x, tz = L.z + oz - e.z, d = hyp(tx, tz);
          this.steer(e, tx + Math.sin(L.yaw) * e.len * 2, tz + Math.cos(L.yaw) * e.len * 2, d > e.len * 3 ? 1 : 0.55); break; }
        wander(sp.ai === 'graze' ? 0.35 : 0.5, sp.ai === 'graze' ? 7 : 14); break;
      }
      case 'ambush': {
        if (e.state === 'lunge') { this.steer(e, pdx, pdz, 3.2); if (pd < (e.len * 0.5 + pl.len * 0.45) && e.cd <= 0) this.attack(e, pl); if (e.t <= 0) { e.state = 'return'; e.t = sp.rest; } break; }
        if (e.state === 'return') { const hx = e.hx - e.x, hz = e.hz - e.z; if (hyp(hx, hz) > e.len * 0.3) this.steer(e, hx, hz, 0.8); else e.want = 0; if (e.t <= 0) e.state = 'wander'; break; }
        e.want = 0; if (pl && pl.alive && this.dangerous(e, pl) && pd < sightM * Player.stealth() && this.canGo(e, pl.x, pl.z)) { e.state = 'lunge'; e.t = 0.55; Bus.emit('lunge', e); } break;
      }
      case 'guard': case 'hunt': case 'bulk': case 'aerial': {
        const danger = pl && pl.alive && (this.dangerous(e, pl) || e.provoked > 0) && pl.invuln <= 0 && !(sp.medium === 'air' && (pl.inWater || Player.hidden));
        if (e.state === 'rest') { wander(0.3, 8); if (e.t <= 0) { e.state = 'wander'; e.t = 0; } if (e.provoked > 0 && danger && pd < sightM) { e.state = 'chase'; e.target = pl; e.t = 3; } break; }
        if (e.state === 'chase') { const tg = e.target; if (!tg || !tg.alive || e.t <= 0 || (tg.isPlayer && sp.medium === 'air' && tg.inWater) || (tg.isPlayer && (tg.invuln > 0 || !this.canGo(e, tg.x, tg.z) && hyp(tg.x - e.x, tg.z - e.z) > e.len))) { e.state = 'rest'; e.t = sp.rest * 0.6; e.target = null; break; }
          if (sp.ai === 'guard' && hyp(e.x - e.hx, e.z - e.hz) > sp.leash * e.len) { e.state = 'rest'; e.t = 2; e.target = null; break; }
          const tx = tg.x - e.x, tz = tg.z - e.z, td = hyp(tx, tz); this.steer(e, tx, tz, sp.burst || 1.4);
          if (!tg.isPlayer) tg.threat = e;
          if (td < e.len * 0.5 + tg.len * 0.45 && e.cd <= 0 && (sp.medium !== 'air' || e.alt < e.len)) this.attack(e, tg); break; }
        if (sp.ai === 'bulk') { wander(0.5, 30); break; }
        // looking for prey
        if (danger && pd < sightM * Player.stealth() * (e.provoked > 0 ? 1.6 : 1) && (sp.ai !== 'guard' || hyp(pl.x - e.hx, pl.z - e.hz) < sp.leash * e.len * 0.8) && this.canSee(e, pl)) { e.state = 'chase'; e.target = pl; e.t = sp.chase || 4; Bus.emit('spotted', e); break; }
        e.scanT = (e.scanT || rr(0, 2)) - dt; if (e.scanT <= 0 && sp.hunts) { e.scanT = 2.5; let best = null, bd = sightM * 0.8;
          for (const o of this.ents) { if (o === e || !o.alive || o.isPlayer || o.sp.apex || o.sp.medium !== e.sp.medium) continue; const r = o.len / e.len; if (r < sp.hunts[0] || r > sp.hunts[1] * 0.8) continue; const d = hyp(o.x - e.x, o.z - e.z); if (d < bd && (o.sp.ai === 'flee' || o.sp.ai === 'school' || o.sp.ai === 'graze')) { bd = d; best = o; } }
          if (best && rnd() < 0.5) { e.state = 'chase'; e.target = best; e.t = (sp.chase || 4) * 0.7; break; } }
        wander(sp.ai === 'guard' ? 0.3 : 0.45, sp.ai === 'guard' ? 5 : 22); break;
      }
      default: wander(0.4, 10);
    }
  },
  canSee(e, pl) { return this.canGo(e, pl.x, pl.z) || hyp(pl.x - e.x, pl.z - e.z) < e.len * 1.5; },
  steer(e, dx, dz, speedK) { const d = hyp(dx, dz); if (d > 1e-6) { e.dx = dx / d; e.dz = dz / d; } e.want = speedK; },
  move(e, dt) {
    const want = Math.atan2(e.dx, e.dz), dy = angDiff(e.yaw, want), maxT = e.turn * dt * (e.want > 1 ? 1.3 : 1), turn = clamp(dy, -maxT, maxT);
    e.yaw += turn; e.turnV = lerp(e.turnV, turn / Math.max(dt, 1e-4), 0.2);
    const target = e.top * e.want * (Math.abs(dy) > 1.2 ? 0.5 : 1); e.spd = lerp(e.spd, target, Math.min(1, dt * (target > e.spd ? 3 : 2)));
    let nx = e.x + Math.sin(e.yaw) * e.spd * dt, nz = e.z + Math.cos(e.yaw) * e.spd * dt;
    if (!this.canGo(e, nx, nz)) { e.t = 0; e.spd *= 0.5; nx = e.x; nz = e.z; e.dx = -e.dx; e.dz = -e.dz; }
    const lim = World.R * 0.98, rd = hyp(nx, nz); if (rd > lim) { nx *= lim / rd; nz *= lim / rd; e.t = 0; e.hx *= 0.9; e.hz *= 0.9; }
    e.x = nx; e.z = nz; if (e.sp.medium !== 'air') { const p = Sim._p || (Sim._p = { x: 0, z: 0 }); p.x = e.x; p.z = e.z; if (World.collide(p, e.rad * 0.8)) { e.x = p.x; e.z = p.z; e.t = Math.min(e.t, 0.3); } }
    const ty = this.restY(e); e.y = lerp(e.y, ty, Math.min(1, dt * 4));
    const m = e.mesh; m.position.set(e.x, e.y, e.z); m.rotation.set(0, e.yaw, clamp(-e.turnV * 0.08, -0.35, 0.35) * (World.stage.mode === 'sea' || e.inWater ? 1 : 0));
    const walking = World.stage.mode !== 'sea' && !e.inWater && e.sp.medium !== 'air';
    Creatures.animate(m, dt, e.spd / e.len, e.turnV, e.jaw, walking);
    if (e.fade < 1 || m.material.opacity < 1) m.material.opacity = e.fade;
  },
  attack(e, tg) {
    e.cd = 1.15; e.jaw = 1;
    if (tg.isPlayer && Tut.active) { e.state = 'rest'; e.t = e.sp.rest * 2; e.target = null; return; }      // hunters are seen but do no harm while a tutorial step is running
    if (tg.isPlayer) { const hit = Player.hurt(e.bite, e, 'bite'); if (Player.stats.spiny && hit) { e.hp -= e.maxHp * 0.12; e.state = 'rest'; e.t = e.sp.rest; e.target = null; Bus.emit('spined', e); } e.hits = (e.hits || 0) + 1; if (e.hits >= 2) { e.hits = 0; e.state = 'rest'; e.t = e.sp.rest; e.target = null; } }
    else { tg.hp -= e.bite * (1 - tg.sp.armour * 0.6); tg.hurtT = 2; if (tg.hp <= 0) { this.puff(tg.x, tg.y, tg.z, tg.len, 'eat'); this.remove(tg); e.state = 'rest'; e.t = e.sp.rest * 1.5; e.target = null; } }
  },
  puff(x, y, z, size, kind) { this.fx.push({ x, y, z, size, kind, t: 0, life: kind === 'ring' ? 0.5 : 0.7 }); Bus.emit('fx', kind, x, y, z, size); },
  // ---------- populations ----------
  count(id) { let n = 0; for (const e of this.ents) if (e.alive && e.sp.id === id) n++; return n; },
  spawnTick(initial) {
    const pl = this.player, st = World.stage; if (!pl) return; const view = World.viewLen * 15, cap = Gfx.tier.ents;
    // despawn far animals
    for (const e of this.ents) { if (e.isPlayer || !e.alive || e.sp.apexStay) continue; if (hyp(e.x - pl.x, e.z - pl.z) > view * 3.0) this.remove(e); }
    if (this.ents.length >= cap) return;
    for (const sd of st.spawns) { const sp = SPECIES[sd.sp]; if (!sp) continue; const pr = this.pressure[sd.sp] != null ? this.pressure[sd.sp] : 1;
      const target = Math.round(sd.n * pr * (this.eventMul[sd.sp] != null ? this.eventMul[sd.sp] : 1) * (sd.max ? 1 : Math.min(1, cap / 40)));
      let have = this.count(sd.sp); if (have >= target) continue;
      for (let tries = 0; tries < 6 && have < target; tries++) {
        const a = rr(0, TAU), r = initial ? rr(0.35, 2.4) * view : rr(1.3, 2.3) * view, x = pl.x + Math.cos(a) * r, z = pl.z + Math.sin(a) * r;
        if (hyp(x, z) > World.R * 0.93) continue; const zn = World.zoneAt(x, z); if (zn < sd.zone[0] || zn > sd.zone[1]) continue;
        if (hyp(x - World.nursery.x, z - World.nursery.z) < World.ref * (sp.hunts ? 26 : 5)) continue;
        const probe = { len: sp.len, sp, medium: sp.medium }; if (!this.canGo(probe, x, z)) continue;
        const k = sp.school || 1; let lead = null;
        for (let i = 0; i < k && have < target; i++) { const e = this.make(sp, x + (i ? rr(-2, 2) * sp.len : 0), z + (i ? rr(-2, 2) * sp.len : 0)); e.fade = initial ? 1 : 0; if (i === 0) lead = e; else { e.leader = lead; e.yaw = lead.yaw; } have++; }
      } }
  },
  // points for eating an animal: more for bigger, armoured or dangerous prey, rising gently through the eras
  mpFor(sp, frac) { const s = STAGES.indexOf(World.stage); return Math.min(1.2, frac) * (60 + 16 * s) * (1 + sp.armour * 0.5 + (sp.hunts ? 0.5 : 0) + (sp.spiny ? 0.2 : 0)); },
  hunted(sp) {      // the player ate one: that population thins for a while
    const id = sp.id; this.pressure[id] = Math.max(0.3, (this.pressure[id] != null ? this.pressure[id] : 1) - 0.09);
    if (this.pressure[id] < 0.62 && !this.thinned[id]) { this.thinned[id] = true; Bus.emit('thinned', sp); }
  },
};
