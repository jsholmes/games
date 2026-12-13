// ---------- the world: terrain, light, water, scenery, camera ----------
const World = {
  scene: new THREE.Scene(), stage: null, ref: 1, R: 1, TS: 1, TN: 25, obstacles: [], obGrid: null, hazards: [], group: null,
  waterY: 0, tide: 0, mods: {},
  init() {
    const s = this.scene;
    this.sun = new THREE.DirectionalLight(0xffffff, 2.5); s.add(this.sun); s.add(this.sun.target);
    this.hemi = new THREE.HemisphereLight(0x88aacc, 0x334433, 1); s.add(this.hemi);
    this.cam = new THREE.PerspectiveCamera(38, 1, 0.01, 50);
    this.camPos = new THREE.Vector3(); this.focus = new THREE.Vector3(); this.viewLen = 0.06; this.shake = 0;
    this.pmrem = new THREE.PMREMGenerator(Gfx.renderer);
    GU.uNoise.value = Tex.noise; GU.uCaustTex.value = Tex.caust;
    Bus.on('resize', () => { this.cam.aspect = Gfx.w / Gfx.h; this.cam.updateProjectionMatrix(); });
  },
  makeEnv(top, hor, gnd) {
    try {
      const sc = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 12), m = new THREE.ShaderMaterial({ side: THREE.BackSide,
        uniforms: { a: { value: setC(new THREE.Color(), top) }, b: { value: setC(new THREE.Color(), hor) }, c: { value: setC(new THREE.Color(), gnd) } },
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 a; uniform vec3 b; uniform vec3 c; varying vec3 vP; void main(){ float y = normalize(vP).y; vec3 col = y > 0.0 ? mix(b, a, pow(y, 0.6)) : mix(b, c, pow(-y, 0.5)); col += a * 2.5 * smoothstep(0.82, 1.0, y); gl_FragColor = vec4(col, 1.0); }' });
      sc.add(new THREE.Mesh(g, m));
      const rt = this.pmrem.fromScene(sc, 0.02); if (this.envRT) this.envRT.dispose(); this.envRT = rt; this.scene.environment = rt.texture; g.dispose(); m.dispose();
    } catch (e) { this.scene.environment = null; }
  },
  // ground height: read from the height tile under (x, z), worked out the first time anything asks for it
  hAt(x, z) {
    const T = this.TS, n = this.TN, S = n + 3, ti = Math.floor(x / T), tj = Math.floor(z / T), g = this.hTile(ti, tj);
    let u = (x / T - ti) * n, v = (z / T - tj) * n; if (u < 0) u = 0; if (v < 0) v = 0; const i = Math.min(u | 0, n - 1), j = Math.min(v | 0, n - 1), fu = u - i, fv = v - j, k = (j + 1) * S + i + 1;
    const a = g[k], b = g[k + 1], c = g[k + S], d = g[k + S + 1];
    return a + (b - a) * fu + (c - a) * fv + (a - b - c + d) * fu * fv;
  },
  // heights of one tile's grid points, with a one-point border all round so normals and shading match the next tile
  hTile(ti, tj) {
    const key = (ti + 32768) * 65536 + (tj + 32768); if (key === this._hk) return this._hv;
    let g = this.htiles.get(key);
    if (!g) { const T = this.TS, n = this.TN, S = n + 3, ref = this.ref, hf = this.stage.hf, c = T / n, x0 = ti * T, z0 = tj * T; g = new Float32Array(S * S);
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) g[j * S + i] = hf((x0 + (i - 1) * c) / ref, (z0 + (j - 1) * c) / ref) * ref;
      this.htiles.set(key, g); }
    this._hk = key; this._hv = g; return g;
  },
  zoneAt(x, z) { return this.stage.zf(x / this.ref, z / this.ref); },
  depthAt(x, z) { return this.waterY - this.hAt(x, z); },     // > 0 means under water (surface mode)
  clear() {
    if (this.group) { this.scene.remove(this.group); this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); }
    if (this.tiles) for (const t of this.tiles.values()) if (t.tex) t.tex.dispose();      // water height maps: disposing a material does not free its textures
    this.group = new THREE.Group(); this.scene.add(this.group); this.obstacles = []; this.fixedObs = []; this.hazards = []; this.water = null; this.htiles = new Map(); this.tiles = new Map(); this._hk = null; this._hv = null; this.propSet = []; this.blob = null; this.marks = null; this.parts = null; this.terrainMat = null;
  },
  build(stage, mods) {
    this.clear(); this.stage = stage; this.mods = mods = mods || {};
    const ref = this.ref = stage.ref, R = this.R = stage.R * ref, pal = stage.pal, sea = stage.mode === 'sea';
    // The world has no edge. The ground is made in square tiles as the player nears them and dropped again behind them,
    // all from the stage's height function, so it goes on as far as anyone swims or walks. Tiles are the size the old
    // ground chunks were. The stage's own layout (nursery, pools, the goal) sits around the middle, as before.
    this.TS = R * 2.5 / 8; this.TN = 25;
    rnd = mulberry(1000 + STAGES.indexOf(stage) * 77);
    this.seed = 1000 + STAGES.indexOf(stage) * 77;
    this.waterY = sea ? 1e6 : (mods.waterDrop || 0) * -ref; this.baseWaterY = this.waterY;
    // the range of heights, sampled over the stage's middle, sets the scale of the water's height maps
    let hmin = 1e9, hmax = -1e9; for (let j = 0; j <= 40; j++) for (let i = 0; i <= 40; i++) { const h = stage.hf((i / 20 - 1) * stage.R * 1.3, (j / 20 - 1) * stage.R * 1.3) * ref; if (h < hmin) hmin = h; if (h > hmax) hmax = h; }
    this.hRange = [hmin - ref, hmax + ref];
    const tm = this.terrainMat = litMat({ terrain: true, vcol: true, normalMap: Tex[pal.nmap], nScale: pal.nScale || 1, rough: pal.terRough });
    setC(tm.userData.u.uTerA.value, pal.terA); setC(tm.userData.u.uTerB.value, pal.terB); setC(tm.userData.u.uTerC.value, pal.terC); tm.userData.u.uTer.value.set(pal.patch, pal.patchStr, pal.wetBand || 0.5, pal.terRough);
    tm.envMapIntensity = 0.5;
    if (!sea) { this.waterG = new THREE.Group(); this.waterG.position.y = this.waterY; this.group.add(this.waterG); this.water = this.waterG; } else this.waterG = null;
    // --- light and atmosphere ---
    GU.uRef.value = ref; GU.uWater.value.set(sea ? 0 : 1, this.waterY, (pal.murk || 0.5) / ref, 0);
    this.sunDir = new THREE.Vector3().fromArray(pal.sunDir || [0.35, 1, 0.25]).normalize();
    if (Gfx.tier.detail === 0) { this.scene.environment = null; this.hemi.intensity *= 1.15; } else this.makeEnv(pal.sky, mix3(pal.sky, pal.fog, 0.5), pal.ground);
    this.scene.environmentIntensity = pal.envI != null ? pal.envI : 0.6;
    const sh = Gfx.tier.shadow; this.sun.castShadow = sh > 0;
    if (sh) { const s = this.sun.shadow; s.mapSize.set(sh, sh); s.bias = -0.0006; s.normalBias = 0.02 * ref; if (s.map) { s.map.dispose(); s.map = null; } }
    // --- scenery ---
    this.nursery = { x: stage.nursery[0] * ref, z: stage.nursery[1] * ref, r: 3.2 * ref };
    this.goal = stage.goal ? { x: stage.goal[0] * ref, z: stage.goal[1] * ref, r: 3.2 * ref } : null;
    this.propSet = stage.props.map(pd => this.prepProps(pd)).filter(Boolean);
    this.stream(this.nursery.x, this.nursery.z, true);
    this.buildMarkers(); this.buildObGrid();
    // --- particles ---
    const pn = Math.floor(700 * Gfx.tier.parts), pp = new Float32Array(pn * 3); for (let i = 0; i < pn * 3; i++) pp[i] = rnd();
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    this.parts = new THREE.Points(pg, particleMat()); this.parts.frustumCulled = false; this.parts.renderOrder = 4; this.group.add(this.parts);
    setC(this.parts.material.uniforms.uCol.value, pal.mote || [0.8, 0.9, 0.9]);
    this.parts.material.uniforms.uDrift.value.set(0.012, sea ? -0.02 : 0.004, 0.008);
    // --- blob shadows ---
    const bg = new THREE.PlaneGeometry(1, 1); bg.rotateX(-Math.PI / 2);
    const MAXB = 96; bg.setAttribute('aAlpha', new THREE.InstancedBufferAttribute(new Float32Array(MAXB), 1));
    this.blob = new THREE.InstancedMesh(bg, blobShadowMat(), MAXB); this.blob.frustumCulled = false; this.blob.count = 0; this.blob.renderOrder = 0.5; this.group.add(this.blob);
    const mg = new THREE.PlaneGeometry(1, 1); mg.rotateX(-Math.PI / 2); mg.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(160 * 2), 2));
    this.marks = new THREE.InstancedMesh(mg, ringMat(), 160); this.marks.frustumCulled = false; this.marks.count = 0; this.marks.renderOrder = 0.9; this.group.add(this.marks);
    this.applyPalette(0, true);
  },
  _c: new THREE.Color(),
  // a kind of scenery: its shape and look are made once; how thickly it grows is worked out so each tile gets as many
  // as the old, edged world had in the places where that kind can grow
  prepProps(pd) {
    const def = PROPS[pd.type]; if (!def) return null;
    const n = Math.max(1, Math.round(pd.n * (def.r && pd.solid ? 2.2 * (0.6 + 0.4 * Gfx.tier.props) : 4 * Gfx.tier.props))), lim = this.stage.R * 1.12;
    const r = mulberry(this.seed + 7 + pd.n); let ok = 0; const M = 400;
    for (let k = 0; k < M; k++) { const x = (r() * 2 - 1) * lim, z = (r() * 2 - 1) * lim; if (this.propFits(pd, x, z)) ok++; }
    const f = Math.max(ok / M, 1 / 30), dens = n / (4 * lim * lim * f);       // per square ref unit
    return { pd, def, geo: def.geo(pd), mat: def.mat(pd), dens };
  },
  propFits(pd, x, z) {      // x, z in ref units
    const zn = this.stage.zf(x, z); if (zn < pd.zone[0] || zn > pd.zone[1]) return false;
    const dep = (this.waterY - this.hAt(x * this.ref, z * this.ref)) / this.ref;
    return !(pd.land != null && dep > -pd.land) && !(pd.wet != null && dep < pd.wet) && !(pd.shore != null && Math.abs(dep) > pd.shore);
  },
  // keep the tiles around (x, z) built and drop far ones; near tiles are built at once, the rest one per frame
  stream(x, z, all) {
    const T = this.TS, ci = Math.floor(x / T), cj = Math.floor(z / T), RAD = 2; let changed = false, made = 0;
    for (const [k, t] of this.tiles) if (Math.max(Math.abs(t.i - ci), Math.abs(t.j - cj)) > RAD + 1) { this.dropTile(t); this.tiles.delete(k); changed = true; }
    for (let d = 0; d <= RAD; d++) for (let j = cj - d; j <= cj + d; j++) for (let i = ci - d; i <= ci + d; i++) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== d) continue; const k = (i + 32768) * 65536 + (j + 32768); if (this.tiles.has(k)) continue;
      if (!all && d > 1 && made >= 1) continue; this.tiles.set(k, this.makeTile(i, j)); made++; changed = true; }
    if (changed) this.buildObGrid();
    if (this.htiles.size > 220) for (const k of this.htiles.keys()) { const i = Math.floor(k / 65536) - 32768, j = k % 65536 - 32768; if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) > 6) this.htiles.delete(k); }
    this._hk = null;
  },
  makeTile(ti, tj) {
    const T = this.TS, n = this.TN, S = n + 3, W = n + 1, ref = this.ref, pal = this.stage.pal, c = T / n, x0 = ti * T, z0 = tj * T, g = this.hTile(ti, tj), t = { i: ti, j: tj, objs: [], obs: [] };
    // ground
    const P = new Float32Array(W * W * 3), Nn = new Float32Array(W * W * 3), C = new Float32Array(W * W * 3), UV = new Float32Array(W * W * 2), I = new Uint16Array(n * n * 6);
    let lo = 1e9, hi = -1e9;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const k = j * W + i, q = (j + 1) * S + i + 1, x = x0 + i * c, z = z0 + j * c, h = g[q];
      P[k * 3] = x; P[k * 3 + 1] = h; P[k * 3 + 2] = z; UV[k * 2] = x / ref * pal.nRep; UV[k * 2 + 1] = z / ref * pal.nRep; if (h < lo) lo = h; if (h > hi) hi = h;
      const il = g[q - 1], ir = g[q + 1], iu = g[q - S], idn = g[q + S], nx = (il - ir) / (2 * c), nz = (iu - idn) / (2 * c), nl = Math.hypot(nx, 1, nz);
      Nn[k * 3] = nx / nl; Nn[k * 3 + 1] = 1 / nl; Nn[k * 3 + 2] = nz / nl;
      const cav = clamp(1 + ((il + ir + iu + idn) * 0.25 - h) / ref * -0.35, 0.7, 1.2);    // hollows darker, crests lighter
      C[k * 3] = C[k * 3 + 1] = C[k * 3 + 2] = cav; }
    let q = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * W + i; I[q++] = a; I[q++] = a + W; I[q++] = a + 1; I[q++] = a + 1; I[q++] = a + W; I[q++] = a + W + 1; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); geo.setIndex(new THREE.BufferAttribute(I, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(x0 + T / 2, (lo + hi) / 2, z0 + T / 2), Math.hypot(T / 2, T / 2, (hi - lo) / 2 + ref));
    const tmesh = new THREE.Mesh(geo, this.terrainMat); tmesh.receiveShadow = true; this.group.add(tmesh); t.objs.push(tmesh);
    // water surface over this tile (shore, swamp, estuary): it reads this tile's heights to find the waterline
    if (this.waterG) { const [hmin, hmax] = this.hRange, hd = new Uint8Array(W * W * 4);
      for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const k = j * W + i; hd[k * 4] = clamp((g[(j + 1) * S + i + 1] - hmin) / (hmax - hmin), 0, 1) * 255; hd[k * 4 + 3] = 255; }
      const ht = new THREE.DataTexture(hd, W, W, THREE.RGBAFormat); ht.magFilter = ht.minFilter = THREE.LinearFilter; ht.needsUpdate = true; t.tex = ht;
      const wm = waterSurfaceMat(ht, T * W / n); wm.uniforms.uMap.value.y = x0 + T / 2; wm.uniforms.uMap.value.z = z0 + T / 2; wm.uniforms.uHRange.value.set(hmin, hmax); setC(wm.uniforms.uSky.value, pal.skyRefl || pal.sky);
      const wg = new THREE.PlaneGeometry(T, T, 1, 1); wg.rotateX(-Math.PI / 2); wg.translate(x0 + T / 2, 0, z0 + T / 2);
      const wmesh = new THREE.Mesh(wg, wm); wmesh.renderOrder = 3; this.waterG.add(wmesh); t.objs.push(wmesh); }
    // scenery, the same every time this tile is made
    const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), tA = (T / ref) * (T / ref);
    this.propSet.forEach((P_, pi) => { const { pd, def, geo: pg, mat } = P_, r = mulberry(hash2(ti, tj, this.seed + pi * 131) * 4294967296), rg = (a, b) => a + (b - a) * r();
      const want = P_.dens * tA, tries = Math.floor(want) + (r() < want % 1 ? 1 : 0), L = [];
      for (let k = 0; k < tries; k++) {
        const wx = x0 + r() * T, wz = z0 + r() * T, s = rg(pd.sc[0], pd.sc[1]), yaw = rg(0, TAU), t1 = r(), t2 = r(), ysr = r(), tv = rg(0.72, 1.12), tw = rg(-0.06, 0.06);
        if (!this.propFits(pd, wx / ref, wz / ref)) continue;
        const cr = (def.r || 0) * s * (pd.solid || 0);
        if (hyp(wx - this.nursery.x, wz - this.nursery.z) < this.nursery.r + cr * ref + ref) continue;
        if (this.goal && hyp(wx - this.goal.x, wz - this.goal.z) < this.goal.r + cr * ref + ref) continue;
        if (cr > 0) { let bad = false; for (const o of t.obs) if (hyp(o.x - wx, o.z - wz) < o.r + cr * ref * 0.8) { bad = true; break; } if (bad) continue; t.obs.push({ x: wx, z: wz, r: cr * ref, h: (def.h || 1) * s * ref }); }
        e.set(def.tilt ? (t1 * 2 - 1) * def.tilt : 0, yaw, def.tilt ? (t2 * 2 - 1) * def.tilt : 0); qt.setFromEuler(e);
        const sy = s * (def.ys ? lerp(def.ys[0], def.ys[1], ysr) : lerp(0.85, 1.15, ysr)); sc.set(s * ref, sy * ref, s * ref); ps.set(wx, this.hAt(wx, wz) - (def.sink || 0.04) * s * ref, wz);
        m4.compose(ps, qt, sc); L.push(m4.clone(), [tv + tw, tv, tv - tw]);
      }
      const cnt = L.length / 2; if (!cnt) return; const im = new THREE.InstancedMesh(pg, mat, cnt);
      for (let i = 0; i < cnt; i++) { im.setMatrixAt(i, L[i * 2]); const cc = L[i * 2 + 1]; im.setColorAt(i, World._c.setRGB(cc[0], cc[1], cc[2])); }
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = !!def.shadow; im.receiveShadow = !def.noRecv; im.computeBoundingSphere(); if (def.h) im.boundingSphere.radius += def.h * ref * 2;
      this.group.add(im); t.objs.push(im); });
    return t;
  },
  dropTile(t) {      // shared shapes and looks stay; only this tile's own pieces are freed
    for (const o of t.objs) { o.parent && o.parent.remove(o); if (o.isInstancedMesh) o.dispose(); else { o.geometry.dispose(); if (o.material !== this.terrainMat) o.material.dispose(); } }
    if (t.tex) t.tex.dispose();
  },
  buildObGrid() {     // coarse hash for obstacle queries, over the tiles that are built
    const cs = this.obCell = this.ref * 6, G = this.obGrid = new Map(); this.obstacles = this.fixedObs.slice(); for (const t of this.tiles.values()) for (const o of t.obs) this.obstacles.push(o);
    for (const o of this.obstacles) { const x0 = Math.floor((o.x - o.r) / cs), x1 = Math.floor((o.x + o.r) / cs), z0 = Math.floor((o.z - o.r) / cs), z1 = Math.floor((o.z + o.r) / cs);
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 4096 + j; let l = G.get(k); if (!l) G.set(k, l = []); l.push(o); } }
  },
  // push a circle out of solid scenery; returns true if it touched something
  collide(p, r) {
    const cs = this.obCell, l = this.obGrid.get(Math.floor(p.x / cs) * 4096 + Math.floor(p.z / cs)); if (!l) return false; let hit = false;
    for (const o of l) { const dx = p.x - o.x, dz = p.z - o.z, d = hyp(dx, dz), m = o.r + r; if (d < m && d > 1e-6) { const k = (m - d) / d; p.x += dx * k; p.z += dz * k; hit = true; } }
    return hit;
  },
  buildMarkers() {       // the nursery: a ring of pale eggs and a soft glow so it reads from above
    const ref = this.ref, mk = (site, col) => { const gr = new THREE.Group(), y = this.hAt(site.x, site.z);
      const rg = new THREE.RingGeometry(site.r * 0.95, site.r, 64); rg.rotateX(-Math.PI / 2);
      const rm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
      const ring = new THREE.Mesh(rg, rm); ring.position.set(site.x, y + 0.25 * ref, site.z); ring.renderOrder = 2; gr.add(ring); site.ring = ring;
      const dg = new THREE.CircleGeometry(site.r * 0.86, 40); dg.rotateX(-Math.PI / 2);
      const disc = new THREE.Mesh(dg, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending })); disc.position.copy(ring.position); disc.renderOrder = 2; gr.add(disc); site.disc = disc;
      this.group.add(gr); return gr; };
    mk(this.nursery, 0xffe2a0); if (this.goal) mk(this.goal, 0xa0ffd8);
    if (this.goal && this.stage.final) { const sm = new THREE.Mesh(PROPS.stump.geo({}), PROPS.stump.mat()); sm.scale.setScalar(1.7 * ref); sm.position.set(this.goal.x + 1.9 * ref, this.hAt(this.goal.x + 1.9 * ref, this.goal.z) - 0.05 * ref, this.goal.z - 1.2 * ref); sm.castShadow = true; this.group.add(sm); this.fixedObs.push({ x: sm.position.x, z: sm.position.z, r: 1.2 * ref, h: ref }); }
  },
  // light and fog follow how deep the player has gone (zone 0..1)
  applyPalette(zone, snap) {
    const p = this.stage.pal, k = snap ? 1 : 0.04; this.zoneK = lerp(this.zoneK == null ? zone : this.zoneK, zone, k); const d = this.zoneK;
    const fog = mix3(p.fog, p.fogDeep || p.fog, d); setC(GU.uFogCol.value, fog); setC(GU.uDeepCol.value, p.deep || [0.7, 0.93, 0.97]);
    GU.uWater.value.w = lerp(p.haze, p.hazeDeep || p.haze, d) * 0.55 / (this.camD || this.viewLen * 20);
    GU.uWater.value.y = this.waterY;
    GU.uCaust.value.set(lerp(p.caust, p.caustDeep != null ? p.caustDeep : p.caust, d) * (this.mods.caustMul || 1), p.caustScale || 0.12, 1, this.focus.y + this.viewLen * 0.6);
    setC(this.sun.color, p.sun); this.sun.intensity = lerp(p.sunI, p.sunDeep || p.sunI, d); setC(GU.uSunCol.value, p.sun).multiplyScalar(this.sun.intensity / 2.5);
    setC(this.hemi.color, p.sky); setC(this.hemi.groundColor, p.ground); this.hemi.intensity = p.ambI * lerp(1, p.ambDeep || (this.stage.mode === 'sea' ? 0.6 : 0.9), d);
    setC(GU.uRimCol.value, p.rim || [0.5, 0.7, 0.75]); GU.uDapple.value.set(p.dapple || 0, p.dappleScale || 0.035, 0, 0);
    GU.uFade.value.z = (p.depthFog != null ? p.depthFog : 0.16) / this.viewLen; GU.uFade.value.w = lerp(p.scatter != null ? p.scatter : 0.45, p.scatterDeep != null ? p.scatterDeep : 0.8, d);
    GU.uFade.value.x = this.stage.mode === 'sea' ? 1e6 : this.focus.y + this.viewLen * 2.6; GU.uFade.value.y = this.viewLen * 2.2;
    const g = Gfx.grade; g.exposure = (p.exposure || 1) * lerp(1, p.expDeep || (this.stage.mode === 'sea' ? 0.85 : 1), d); g.bloom = p.bloom != null ? p.bloom : 0.5; g.tint.fromArray(p.tint || [1, 1, 1]); g.sat = p.sat || 1.05; g.vig = p.vig || 0.55;
  },
  // camera follows the player from above with a slight tilt
  updateCamera(dt, px, py, pz, viewLen, lookX, lookZ) {
    this.viewLen = lerp(this.viewLen, viewLen, Math.min(1, dt * 1.5));
    const cam = this.cam, asp = Gfx.w / Gfx.h, tilt = 0.4, vfov = cam.fov * Math.PI / 180;
    const span = (asp >= 1 ? 6.5 : 5.3) * this.viewLen;                          // the shorter screen side shows about this many metres
    const D = (asp >= 1 ? span : span / asp) / (2 * Math.tan(vfov / 2));
    this.focus.set(lerp(this.focus.x, px + lookX, Math.min(1, dt * 5)), lerp(this.focus.y, py, Math.min(1, dt * 3)), lerp(this.focus.z, pz + lookZ, Math.min(1, dt * 5)));
    let sx = 0, sz = 0; if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 2.5); const a = this.shake * this.shake * this.viewLen * 0.5; sx = (Math.random() - 0.5) * a; sz = (Math.random() - 0.5) * a; }
    cam.position.set(this.focus.x + sx, this.focus.y + D * Math.cos(tilt), this.focus.z + D * Math.sin(tilt) + sz);
    cam.lookAt(this.focus.x + sx, this.focus.y, this.focus.z + sz);
    cam.near = D * 0.08; cam.far = D * 5; cam.updateProjectionMatrix(); this.camD = D;
    Gfx.grade.focus = D; Gfx.grade.dofRange = D * 0.22; Gfx.grade.dofAmt = 0.85;
    // sun and its shadow frustum ride along
    const sd = this.sunDir, f = this.focus; this.sun.position.set(f.x + sd.x * D * 2, f.y + sd.y * D * 2, f.z + sd.z * D * 2); this.sun.target.position.copy(f);
    if (this.sun.castShadow) { const c = this.sun.shadow.camera, e = span * (asp >= 1 ? asp : 1 / asp) * 0.75; if (Math.abs(c.right - e) > e * 0.02) { c.left = -e; c.right = e; c.top = e; c.bottom = -e; c.near = D * 0.2; c.far = D * 4; c.updateProjectionMatrix(); } }
    if (this.parts) { const u = this.parts.material.uniforms; u.uBox.value.set(span * 2.4, D * 0.75, span * 2.4); u.uCenter.value.set(f.x, f.y + D * 0.25, f.z); u.uSize.value = Gfx.h * Gfx.pr * 0.012 * this.viewLen * (this.stage.mode === 'sea' ? 6 : 3.2); u.uAlpha.value = this.stage.mode === 'sea' ? 0.5 : 0.28; }
  },
  update(dt, t) {
    GU.uTime.value = t;
    if (this.stage.mode !== 'sea') { this.waterY = this.baseWaterY + Math.sin(t * 0.35) * (this.stage.tideAmp || 0.04) * this.ref; }
    if (this.waterG) this.waterG.position.y = this.waterY;
    if (this.tiles) this.stream(this.focus.x, this.focus.z, false);
    for (const h of this.hazards) if (h.type === 'fire') { h.mesh.material.opacity = 0.42 + 0.14 * Math.sin(t * 9 + h.x) + 0.08 * Math.sin(t * 23 + h.z); h.mesh.scale.setScalar(1 + 0.04 * Math.sin(t * 5 + h.z)); }
    for (const s of [this.nursery, this.goal]) if (s && s.ring) { const k = s.active ? 1 : 0; s.ring.visible = s.disc.visible = k > 0; s.ring.material.opacity = k * (0.3 + 0.2 * Math.sin(t * 2.5)); s.disc.material.opacity = k * 0.045; }
  },
  addHazard(h) {      // dead water: a dark stain spreading over the bed; fire: a flickering glow on the ground
    const dead = h.type === 'dead', g = new THREE.CircleGeometry(h.r * 1.15, 40); g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshBasicMaterial({ color: dead ? 0x0a1206 : 0xff5a14, alphaMap: Tex.dot, transparent: true, opacity: dead ? 0.8 : 0.55, depthWrite: false, depthTest: false, blending: dead ? THREE.NormalBlending : THREE.AdditiveBlending });
    const d = new THREE.Mesh(g, m); d.position.set(h.x, this.hAt(h.x, h.z) + 0.3 * this.ref, h.z); d.renderOrder = dead ? 0.6 : 0.7; this.group.add(d); h.mesh = d; this.hazards.push(h);
  },
  // rings: list of [x, y, z, size, kind, alpha]
  setMarks(list, n) { const b = this.marks; if (!b) return; const m4 = World._m4 || (World._m4 = new THREE.Matrix4()), ak = b.geometry.attributes.aK; n = Math.min(n, 160);
    for (let i = 0; i < n; i++) { const o = i * 6, s = list[o + 3]; m4.makeScale(s, 1, s); m4.setPosition(list[o], list[o + 1], list[o + 2]); b.setMatrixAt(i, m4); ak.array[i * 2] = list[o + 4]; ak.array[i * 2 + 1] = list[o + 5]; }
    b.count = n; b.instanceMatrix.needsUpdate = true; ak.needsUpdate = true; },
  // contact shadows: list of [x, y(ground), z, radiusX, radiusZ, yaw, alpha]
  setBlobs(list, n) {
    const b = this.blob; if (!b) return; const m4 = World._m4 || (World._m4 = new THREE.Matrix4()), q = World._q || (World._q = new THREE.Quaternion()), s = World._s || (World._s = new THREE.Vector3()), p = World._p || (World._p = new THREE.Vector3()), up = World._up || (World._up = new THREE.Vector3(0, 1, 0));
    const al = b.geometry.attributes.aAlpha; n = Math.min(n, 96);
    for (let i = 0; i < n; i++) { const o = i * 7; p.set(list[o], list[o + 1], list[o + 2]); s.set(list[o + 3], 1, list[o + 4]); q.setFromAxisAngle(up, list[o + 5]); m4.compose(p, q, s); b.setMatrixAt(i, m4); al.array[i] = list[o + 6]; }
    b.count = n; b.instanceMatrix.needsUpdate = true; al.needsUpdate = true;
  },
};
