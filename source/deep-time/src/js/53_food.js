// ---------- loose food: drifting scraps, algae, eggs and morsels (instanced) ----------
const Foods = {
  list: [], meshes: {}, MAX: 90, t: 0,
  KINDS: {
    scrap: { food: 1, mp: 2, size: 0.24, float: 0.7, col: [0.9, 0.74, 0.42], glow: 0.3 },
    algae: { food: 1.15, mp: 2.2, size: 0.34, float: 0.0, col: [0.35, 0.75, 0.2], glow: 0.18 },
    chunk: { food: 3, mp: 4, size: 0.3, float: 0.25, col: [0.95, 0.75, 0.7], glow: 0.3 },
    egg: { food: 1.4, mp: 3.4, size: 0.3, float: 0.05, col: [0.95, 0.75, 0.35], glow: 0.4 },
    grub: { food: 1.6, mp: 3.4, size: 0.3, float: 0.0, col: [0.8, 0.72, 0.5], glow: 0.2 },
  },
  build() {
    this.list = []; this.meshes = {};
    const mk = (kind, geo) => { const K = this.KINDS[kind], m = litMat({ vcol: true, rough: 0.5 }); m.emissive = setC(new THREE.Color(), K.col); m.emissiveIntensity = K.glow;
      const im = new THREE.InstancedMesh(geo, m, this.MAX); im.count = 0; im.frustumCulled = false; im.renderOrder = 1; World.group.add(im); this.meshes[kind] = im; };
    let b = new GB(); const rg = mulberry(3);
    for (let i = 0; i < 6; i++) { const k = 0.6 + rg() * 0.4; lumpy(b, [(rg() - 0.5) * 1.2, rg() * 0.5, (rg() - 0.5) * 1.2], 0.18 + rg() * 0.26, [1, 0.7, 1], [0.86 * k, 0.72 * k, 0.44 * k], 6, 9, 0.3, 2.2, 7 + i); } mk('scrap', b.build(true));
    b = new GB(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, l = 0.6 + rg() * 0.5; b.fin([[Math.cos(a) * 0.1 - Math.sin(a) * 0.12, 0, Math.sin(a) * 0.1 + Math.cos(a) * 0.12], [Math.cos(a) * 0.1 + Math.sin(a) * 0.12, 0, Math.sin(a) * 0.1 - Math.cos(a) * 0.12]], [[Math.cos(a) * l * 0.8 - Math.sin(a) * 0.05, l * 0.7, Math.sin(a) * l * 0.8], [Math.cos(a) * l * 0.8 + Math.sin(a) * 0.05, l * 0.7, Math.sin(a) * l * 0.8]], { c0: [0.2, 0.5, 0.12], c1: [0.5, 0.9, 0.25], rows: 3 }); } mk('algae', b.build(true));
    this.meshes.algae.material.side = THREE.DoubleSide;
    b = new GB(); lumpy(b, [0, 0.2, 0], 0.5, [1.2, 0.7, 0.9], () => [0.95, 0.76, 0.7], 5, 7, 0.2, 2, 3); mk('chunk', b.build(true));
    b = new GB(); for (let i = 0; i < 7; i++) { const a = rg() * TAU, d = rg() * 0.4; b.ball([Math.cos(a) * d, 0.15 + rg() * 0.15, Math.sin(a) * d], 0.2, [1, 1, 1], [0.98, 0.8, 0.4], 4, 6); } mk('egg', b.build(true));
    b = new GB(); b.loft({ rings: 6, seg: 6, fn: s => ({ z: 0.5 - s, y: 0.12, w: 0.3 * Math.sin(Math.PI * (0.1 + s * 0.8)), h: 0.26 * Math.sin(Math.PI * (0.1 + s * 0.8)) }), col: (s) => mul3([0.85, 0.76, 0.52], Math.abs((s * 6) % 1 - 0.5) > 0.35 ? 0.7 : 1) }); mk('grub', b.build(true));
  },
  add(kind, x, z, food, mp) {
    if (this.list.length >= this.MAX * 2) return null; const K = this.KINDS[kind], st = STAGES.indexOf(World.stage), ref = World.ref;
    const f = { kind, x, z, y: 0, food: food != null ? food : K.food, mp: mp != null ? mp : K.mp * (1 + 0.3 * st), r: K.size * ref, ph: rr(0, TAU), rot: rr(0, TAU), sc: rr(0.8, 1.2) }; this.list.push(f); return f;
  },
  remove(f) { const i = this.list.indexOf(f); if (i >= 0) this.list.splice(i, 1); },
  near(x, z, r) { let best = null, bd = 1e9; for (const f of this.list) { const d = hyp(f.x - x, f.z - z) - f.r; if (d < r && d < bd) { bd = d; best = f; } } return best; },
  nearest(x, z) { let best = null, bd = 1e9; for (const f of this.list) { const d = hyp(f.x - x, f.z - z); if (d < bd) { bd = d; best = f; } } return best; },
  spawnTick(initial) {
    const pl = Sim.player, st = World.stage; if (!pl) return; const view = World.viewLen * 15, sea = st.mode === 'sea';
    for (let i = this.list.length - 1; i >= 0; i--) { const f = this.list[i]; if (hyp(f.x - pl.x, f.z - pl.z) > view * 3.2) this.list.splice(i, 1); }
    for (const kind in st.food) { let have = 0; for (const f of this.list) if (f.kind === kind) have++; const target = Math.min(this.MAX - 4, Math.round(st.food[kind] * Sim.foodMul * (World.mods.foodMul || 1) * clamp(Math.pow(World.viewLen / World.ref, 1.4), 1, 2.6)));
      for (let tries = 0; tries < 8 && have < target; tries++) { const a = rr(0, TAU), r = initial ? rr(0.12, 2.3) * view : rr(1.15, 2.3) * view, x = pl.x + Math.cos(a) * r, z = pl.z + Math.sin(a) * r;
        if (hyp(x, z) > World.R * 0.92) continue; const dep = World.waterY - World.hAt(x, z);
        if (!sea) { if ((kind === 'scrap' || kind === 'algae' || kind === 'egg') && dep < World.ref * 0.25) continue; if (kind === 'grub' && dep > -World.ref * 0.05) continue; }
        if (kind === 'algae') { const zn = World.zoneAt(x, z); if (zn > 0.7 && rnd() < 0.8) continue; }
        const pp = Foods._pp || (Foods._pp = { x: 0, z: 0 }); pp.x = x; pp.z = z; World.collide(pp, World.ref * 0.7); World.collide(pp, World.ref * 0.7);
        this.add(kind, pp.x, pp.z); have++; } }
  },
  hazardFood() {      // dead water kills things: morsels for anyone who can breathe there; fires flush out grubs at their edges
    const pl = Sim.player; if (!pl || !World.hazards.length) return; const view = World.viewLen * 15;
    for (const h of World.hazards) { if (hyp(h.x - pl.x, h.z - pl.z) > view * 2.5 + h.r) continue; let n = 0; const dead = h.type === 'dead', R = dead ? h.r * 0.85 : h.r * 1.9;
      for (const f of this.list) if (hyp(f.x - h.x, f.z - h.z) < R && f.hz) n++;
      if (n < (dead ? 6 : 4)) { const a = rr(0, TAU), r = dead ? Math.sqrt(rnd()) * h.r * 0.8 : rr(1.3, 1.8) * h.r, x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r, dep = World.depthAt(x, z);
        if (dead ? (World.stage.mode === 'sea' || dep > World.ref * 0.3) : dep < 0) { const f = this.add(dead ? 'chunk' : 'grub', x, z, dead ? 1.8 : null, dead ? 5 * (1 + 0.3 * STAGES.indexOf(World.stage)) : null); if (f) f.hz = 1; } } }
  },
  update(dt) {
    this.t -= dt; if (this.t <= 0) { this.t = 0.5; this.spawnTick(); this.hazardFood(); }
    const m4 = Foods._m || (Foods._m = new THREE.Matrix4()), q = Foods._q || (Foods._q = new THREE.Quaternion()), s = Foods._s || (Foods._s = new THREE.Vector3()), p = Foods._p || (Foods._p = new THREE.Vector3()), up = Foods._u || (Foods._u = new THREE.Vector3(0, 1, 0));
    const cnt = {}, ref = World.ref, sea = World.stage.mode === 'sea', t = G.simTime;
    for (const k in this.meshes) cnt[k] = 0;
    for (const f of this.list) { const im = this.meshes[f.kind]; if (!im || cnt[f.kind] >= this.MAX) continue; const K = this.KINDS[f.kind];
      const h = World.hAt(f.x, f.z); let y = h + (K.float + (K.float ? 0.12 * Math.sin(t * 1.3 + f.ph) : 0)) * ref; if (!sea && K.float) y = Math.min(y, World.waterY - 0.1 * ref); f.y = y;
      p.set(f.x, y, f.z); q.setFromAxisAngle(up, f.rot + (K.float ? t * 0.3 : 0)); s.setScalar(K.size * f.sc * ref * (f.kind === 'chunk' ? Math.min(2, 0.7 + f.food * 0.12) : 1)); m4.compose(p, q, s); im.setMatrixAt(cnt[f.kind]++, m4); }
    for (const k in this.meshes) { this.meshes[k].count = cnt[k]; this.meshes[k].instanceMatrix.needsUpdate = true; }
  },
};
