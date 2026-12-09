// ---------- creature visuals: geometry cache, mesh pool, animation uniforms ----------
const Creatures = {
  geoCache: {}, pool: {},
  model(sp) {       // -> { geo, look } cached per species
    let m = this.geoCache[sp.id]; if (m) return m;
    if (sp.vert) { const g = newGenome(); Object.assign(g.s, sp.vert.s || {}); Object.assign(g.i, sp.vert.i || {}); g.hue = sp.vert.hue || 0; g.pat = sp.vert.pat || 0;
      const ph = phenoFromGenome(g, sp.vert.ov); if (sp.vert.pal) ph.pal = Object.assign({}, ph.pal, sp.vert.pal);
      m = { geo: buildVertebrate(ph, Gfx.tier.detail), look: Object.assign(vertebrateLook(ph), sp.vert.look || {}) }; }
    else m = MODELS[sp.model](Gfx.tier.detail, sp.modelOpt);
    if (m.geo.userData.groundY == null) { m.geo.computeBoundingBox(); m.geo.userData.groundY = m.geo.boundingBox.min.y; }
    if (m.geo.userData.halfW == null) { m.geo.computeBoundingBox(); m.geo.userData.halfW = Math.min(0.3, m.geo.boundingBox.max.x); }
    return this.geoCache[sp.id] = m;
  },
  // make (or reuse) a mesh for a species; custom = {geo, look} for the player
  make(sp, custom) {
    const key = custom ? null : sp.id; let mesh = key && this.pool[key] && this.pool[key].pop();
    if (!mesh) {
      const m = custom || this.model(sp), mat = creatureMat(m.look);
      mesh = new THREE.Mesh(m.geo, mat); mesh.userData = { u1: mat.userData.u.uAnim.value, u2: mat.userData.u.uAnim2.value, tint: mat.userData.u.uTintC.value, look: m.look, key, groundY: m.geo.userData.groundY, halfW: m.geo.userData.halfW };
      mesh.renderOrder = 1; mesh.castShadow = true; mesh.receiveShadow = false;
      if (Gfx.tier.shadow) mesh.customDepthMaterial = mat.userData.depth();
    }
    const u = mesh.userData; u.u1.set(Math.random() * 6, 0, 0, Math.random() * 6); u.u2.set(0, Math.random() * 6, 0, 0); u.tint.set(1, 1, 1, 0); mesh.material.opacity = 1; mesh.visible = true;
    return mesh;
  },
  release(mesh) {
    if (mesh.parent) mesh.parent.remove(mesh);
    const k = mesh.userData.key; if (k) (this.pool[k] = this.pool[k] || []).push(mesh); else this.dispose(mesh, true);
  },
  dispose(mesh, geoToo) { if (mesh.parent) mesh.parent.remove(mesh); if (mesh.material.normalMap) mesh.material.normalMap.dispose(); mesh.material.dispose(); if (mesh.customDepthMaterial) mesh.customDepthMaterial.dispose(); if (geoToo) mesh.geometry.dispose(); },
  clearAll() {
    for (const k in this.pool) for (const m of this.pool[k]) this.dispose(m, false); this.pool = {};
    for (const k in this.geoCache) this.geoCache[k].geo.dispose(); this.geoCache = {};
  },
  // advance the swim / gait animation of one mesh. speedBL: body lengths per second, turn: rad/s, jaw 0..1
  animate(mesh, dt, speedBL, turn, jaw, walking) {
    const u = mesh.userData, L = u.look, amp = L.waveAmp != null ? L.waveAmp : 0.05, k = Math.min(1.6, speedBL / 2.2);
    u.u1.x += dt * (2.5 + 5.5 * k) * (L.waveF || 1);
    u.u1.y = lerp(u.u1.y, amp * (0.25 + 0.75 * Math.min(1.2, k)) * (walking ? 0.6 : 1), Math.min(1, dt * 6));
    u.u1.z = lerp(u.u1.z, clamp(-turn * 0.11, -0.3, 0.3), Math.min(1, dt * 5));
    u.u1.w += dt * (walking ? 3 + 7 * k : 1.5 + 3 * k);
    u.u2.x = jaw; u.u2.y += dt * (L.aux || 3) * (0.5 + 0.7 * Math.min(1.4, k)); u.u2.w = lerp(u.u2.w, walking ? Math.min(1, 0.15 + k) : (L.legsAlways ? Math.min(1, 0.2 + k) : 0.25), Math.min(1, dt * 6));
  },
};
