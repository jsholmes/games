// The angler: a real-looking kid with a rod, a reel and a line, who can cast, wait, strike, fight and hold up a fish.
//
//   const A = createAngler(THREE, { envMap });   scene.add(A.group);
//   A.setLook(S.look);  A.setTackle({ rod, reel, line, hook });
//   A.update(dt, pose);     then A.tip is exactly where the line leaves the rod.
//
// The shapes are in body3d.js (the angler) and tackle3d.js (rods and reels).
import * as THREE from '../lib/three.module.min.js';
import { clamp, lerp, smooth, surfMaterial, clothMaterial, hairMaterial, poreTex } from './mesh3d.js';
import { bodyParts, mirrorGeometry, paintSkin, paintCloth, paintVest, vestColour, hairGeometry, headgear, HAT_LINE, BONES, REST, UP_ARM, FORE, THIGH, SHIN, WRIST, WRIST_OPEN } from './body3d.js';
import { buildRod, buildReel, buildHook, bobberBuild, starGeometry, candyMaterial, tackleThumb, ROD_BONES } from './tackle3d.js';
import { pick } from './tackle.js';
import { fitHold } from './hold3d.js';
export { tackleThumb };

const V3 = THREE.Vector3, Q4 = THREE.Quaternion;
// Little helpers that never make new objects, so the game does not stutter.
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), SIDES = ['R', 'L'], t1 = new V3(), t2 = new V3(), t3 = new V3(), t4 = new V3(), q1 = new Q4(), q2 = new Q4(), m1 = new THREE.Matrix4(), ma = new THREE.Matrix4();
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
// A turn that lines up direction d, with n as the hinge.
function basis(d, n, out) { t1.copy(d).normalize(); t2.copy(n).addScaledVector(t1, -n.dot(t1)).normalize(); t3.crossVectors(t1, t2); return out.setFromRotationMatrix(m1.makeBasis(t1, t2, t3)); }
// Two-bone reach: puts the elbow (or knee) in the right place so the hand lands on its target.
function reach(a, target, l1, l2, pole, mid, end) {
  t1.subVectors(target, a); let d = t1.length(); const m = (l1 + l2) * .998; if (d > m) { t1.multiplyScalar(m / d); d = m; } d = Math.max(d, .06);
  end.copy(a).add(t1); t1.normalize(); const c = (l1 * l1 + d * d - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - c * c));
  t2.copy(pole).addScaledVector(t1, -pole.dot(t1)).normalize(); mid.copy(a).addScaledVector(t1, c).addScaledVector(t2, h);
}

// ---------- fishing line: a ribbon that always faces you and is never thinner than about a pixel ----------
const LINE_V = `attribute vec3 aDir; attribute vec2 aS; uniform vec2 uView; uniform float uW, uPx, uTime; varying float vA, vAl, vSide;
  #include <common>
  #include <fog_pars_vertex>
  #include <logdepthbuf_pars_vertex>
  void main() {
    vec4 mvPosition = viewMatrix * vec4(position, 1.0); vec4 a = projectionMatrix * mvPosition, b = projectionMatrix * (viewMatrix * vec4(position + aDir * 0.02, 1.0));
    vec2 d = (b.xy / b.w - a.xy / a.w) * uView; float l = length(d); d = l > 1e-6 ? d / l : vec2(1.0, 0.0);
    float real = uW * projectionMatrix[1][1] * uView.y * 0.5 / max(0.05, a.w), w = max(real, uPx); vA = clamp(real / uPx, 0.0, 1.0); vAl = aS.y; vSide = aS.x;
    a.xy += vec2(-d.y, d.x) * aS.x * (w * 0.5 + 0.5) / uView * 2.0 * a.w; gl_Position = a;
    #include <logdepthbuf_vertex>
    #include <fog_vertex>
  }`;
const LINE_F = `uniform vec3 uCol; uniform float uLight, uGlow, uTime, uTight, uOp; varying float vA, vAl, vSide;
  #include <common>
  #include <fog_pars_fragment>
  #include <logdepthbuf_pars_fragment>
  void main() {
    #include <logdepthbuf_fragment>
    float round1 = sqrt(max(0.0, 1.0 - vSide * vSide)), glint = pow(max(1e-4, 0.5 + 0.5 * sin(vAl * 9.0 + sin(vAl * 2.3) * 3.0)), 18.0) * 0.6 + pow(max(1e-4, 0.5 + 0.5 * sin(vAl * 53.0 - uTime * 2.0)), 40.0) * (0.25 + uTight);
    vec3 c = uCol * (uLight * (0.55 + 0.45 * round1) + uGlow) + vec3(1.0, 0.98, 0.94) * glint * uLight * 0.6;
    gl_FragColor = vec4(c, (0.62 + 0.38 * vA) * smoothstep(1.0, 0.55, abs(vSide)) * uOp);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
function ribbon(n) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 6), dir = new Float32Array(n * 6), s = new Float32Array(n * 4), idx = [];
  for (let i = 0; i < n; i++) { s[i * 4] = -1; s[i * 4 + 2] = 1; if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const ap = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), ad = new THREE.BufferAttribute(dir, 3).setUsage(THREE.DynamicDrawUsage), as = new THREE.BufferAttribute(s, 2).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', ap); g.setAttribute('aDir', ad); g.setAttribute('aS', as); g.setIndex(idx);
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uView: { value: new THREE.Vector2(800, 600) }, uW: { value: .0012 }, uPx: { value: 1.35 }, uCol: { value: new THREE.Color('#dfeaf0') }, uLight: { value: 1 }, uGlow: { value: 0 }, uTime: { value: 0 }, uTight: { value: 0 }, uOp: { value: 1 } }]);
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: LINE_V, fragmentShader: LINE_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true }), mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5;
  const size = new THREE.Vector2(); mesh.onBeforeRender = (r, sc, cam) => { const t = r.getRenderTarget(); if (t) size.set(t.width, t.height); else r.getDrawingBufferSize(size); if (cam.viewport) size.set(cam.viewport.z, cam.viewport.w); u.uView.value.copy(size); u.uPx.value = Math.max(1.1, 1.25 * (t ? 1 : Math.min(2, r.getPixelRatio()))); };
  const P = new Float32Array(n * 3);
  return { mesh, u, P, n, // fill P with points, then call done()
    done(count = n) {
      let len = 0; for (let i = 0; i < n; i++) {
        const k = Math.min(i, count - 1), a = Math.max(0, k - 1) * 3, b = Math.min(count - 1, k + 1) * 3, c = k * 3; let dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2]; const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= l; dy /= l; dz /= l;
        if (i && i < count) len += Math.sqrt((P[c] - P[c - 3]) ** 2 + (P[c + 1] - P[c - 2]) ** 2 + (P[c + 2] - P[c - 1]) ** 2);
        for (let e = 0; e < 2; e++) { const o = i * 6 + e * 3; pos[o] = P[c]; pos[o + 1] = P[c + 1]; pos[o + 2] = P[c + 2]; dir[o] = dx; dir[o + 1] = dy; dir[o + 2] = dz; s[i * 4 + e * 2 + 1] = len; }
      }
      ap.needsUpdate = ad.needsUpdate = as.needsUpdate = true;
    },
    style(item) { u.uCol.value.set(item.look.col).lerp(t1c.set('#ffffff'), item.look.clear ? .25 : 0); u.uW.value = .00085 * item.look.w; u.uGlow.value = item.look.glow || .04; } };
}
const t1c = new THREE.Color();

// The line from the rod tip to the bait. tension 0 hangs loose, 1 is as tight as a guitar string and hums.
// opts: { waterY: height of the water (loose line lies on top of it, false to ignore), wind: sideways push in metres }
export function createLine() {
  const R = ribbon(56); let time = 0, last = 0;
  const L = {
    object: R.mesh, setLine(id) { R.style(pick({ line: id }).line); }, setLight(k) { R.u.uLight.value = k; },
    update(tip, end, tension = 0, opts) {
      const now = performance.now() / 1000; time += opts && opts.dt != null ? opts.dt : Math.min(.05, now - last || 0); last = now;
      const P = R.P, n = R.n, dx = end.x - tip.x, dy = end.y - tip.y, dz = end.z - tip.z, flat = Math.hypot(dx, dz), len = Math.hypot(flat, dy), loose = Math.pow(1 - clamp(tension * 2.2, 0, 1), 1.6), sag = len * (.008 + .036 * loose) * (flat / (len + .001)), hum = smooth(.62, 1, tension) * .013, wy = opts && opts.waterY !== undefined ? opts.waterY : 0, wind = (opts && opts.wind) || Math.sin(time * .7) * .008 * loose * len;
      const sx = flat > .01 ? -dz / flat : 1, sz = flat > .01 ? dx / flat : 0;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), arch = 4 * t * (1 - t), v = hum * Math.sin(t * Math.PI * 3) * Math.sin(time * 151) + hum * .6 * Math.sin(t * Math.PI * 7) * Math.sin(time * 233), w = wind * arch + v; let y = tip.y + dy * t - sag * arch * (1 + (t - .5) * .5) + v * .6;
        if (wy !== false && t < 1 && y < wy + .012) y = end.y < wy ? Math.max(y, Math.min(wy + .012, lerp(end.y, wy, Math.min(1, (1 - t) * 9)))) : wy + .012;
        P[i * 3] = tip.x + dx * t + sx * w; P[i * 3 + 1] = y; P[i * 3 + 2] = tip.z + dz * t + sz * w;
      }
      R.u.uTime.value = time; R.u.uTight.value = tension; R.done();
    },
    dispose() { R.mesh.geometry.dispose(); R.mesh.material.dispose(); },
  };
  return L;
}

// ---------- the bait: a bobber, and a hook with a shiny star sweet on it ----------
export function createBait(_T, { envMap = null } = {}) {
  const hard = surfMaterial({ side: THREE.DoubleSide }), sweet = candyMaterial('#ff2f4c'), glowM = new THREE.MeshBasicMaterial({ color: '#b8ffe8' });
  const bobber = new THREE.Mesh(bobberBuild().geometry(), hard), candy = new THREE.Group(), star = new THREE.Mesh(starGeometry(.020), sweet), hookMesh = new THREE.Mesh(new THREE.BufferGeometry(), hard), glow = new THREE.Mesh(new THREE.CapsuleGeometry(.0078, .036, 4, 12), glowM);
  star.rotation.y = .5; glow.visible = false; candy.add(hookMesh, star, glow); let plain = star.geometry, rain = null, now = '';
  const B = {
    bobber, candy, star, hook: hookMesh,
    setBait(c) { if (c === 'rainbow') { rain = rain || starGeometry(.020, true); star.geometry = rain; sweet.color.set('#ffffff'); } else { star.geometry = plain; sweet.color.set(c); } },
    setHook(id) { if (id === now) return; now = id; const h = buildHook(id); hookMesh.geometry.dispose(); hookMesh.geometry = h.build.geometry(); star.position.set(...h.candy); glow.visible = !!h.glow; if (h.glow) glow.position.set(...h.glow.at); },
    setEnvMap(e) { hard.envMap = sweet.envMap = e; hard.needsUpdate = sweet.needsUpdate = true; },
    dispose() { for (const m of [bobber, hookMesh, glow]) m.geometry.dispose(); plain.dispose(); if (rain) rain.dispose(); hard.dispose(); sweet.dispose(); glowM.dispose(); },
  };
  B.setHook('bobber'); if (envMap) B.setEnvMap(envMap); return B;
}

// A glove is the hand itself, a little fatter.
function gloveOf(g) { const o = g.clone(), p = o.attributes.position, n = o.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * .0042, p.getY(i) + n.getY(i) * .0042, p.getZ(i) + n.getZ(i) * .0042); o.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3), 3)); o.userData = g.userData; return o; }

// ---------- the angler ----------
export function createAngler(_T, { envMap = null } = {}) {
  const parts = bodyParts(), group = new THREE.Group(), bones = BONES.map((n) => { const b = new THREE.Bone(); b.name = n; b.position.copy(REST[n]); group.add(b); return b; }), bone = Object.fromEntries(bones.map((b) => [b.name, b]));
  group.updateMatrixWorld(true); const skel = new THREE.Skeleton(bones);
  const M = {
    cloth: clothMaterial({ roughness: .9 }, { fineScale: 11, fineBump: .3, bigScale: 1.9, bigBump: .55, soft: 0 }),
    vest: clothMaterial({ roughness: .74, normalScale: new THREE.Vector2(.9, .9) }, { fineScale: 14, fineBump: .22, bigScale: 2.6, bigBump: .34 }),
    skin: clothMaterial({ roughness: .52 }, { fine: poreTex(), fineScale: 14, fineBump: .10, bigBump: 0, sheen: [1, .42, .3, .05], soft: .35 }),
    hard: surfMaterial({ side: THREE.DoubleSide }), hair: hairMaterial(),
  };
  const all = Object.values(M), cast = (m) => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; group.add(m); return m; };
  const skinnedMesh = (g, m) => { const s = new THREE.SkinnedMesh(g, m); s.bind(skel, ID); return cast(s); };
  const ID = new THREE.Matrix4(), cloth = skinnedMesh(parts.cloth.clone(), M.cloth), vest = skinnedMesh(parts.vest, M.vest), skin = skinnedMesh(parts.skin.clone(), M.skin), boots = skinnedMesh(parts.boots.clone(), M.hard);
  cloth.geometry.userData = parts.cloth.userData; skin.geometry.userData = parts.skin.userData; boots.geometry.userData = parts.boots.userData; paintCloth(vest.geometry, '#ffffff');
  const fistR = parts.fist.clone(), openR = parts.open.clone(); fistR.userData = parts.fist.userData; openR.userData = parts.open.userData; const G = { R: [fistR, openR], L: [mirrorGeometry(fistR), mirrorGeometry(openR)] };
  const hand = { R: cast(new THREE.Mesh(G.R[0], M.skin)), L: cast(new THREE.Mesh(G.L[0], M.skin)) };
  const onHead = new THREE.Group(); onHead.position.copy(REST.head).negate(); bone.head.add(onHead); const hair = new THREE.Mesh(new THREE.BufferGeometry(), M.hair), gear = new THREE.Mesh(new THREE.BufferGeometry(), M.hard); for (const m of [hair, gear]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; onHead.add(m); }

  // the rod is one bendy skin with its own row of bones; the reel is a few stiff parts
  const rodG = new THREE.Group(); group.add(rodG); const rodBones = Array.from({ length: ROD_BONES }, () => { const b = new THREE.Bone(); rodG.add(b); return b; }), rodInv = rodBones.map(() => new THREE.Matrix4()), rodSkel = new THREE.Skeleton(rodBones, rodInv);
  const rodMesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), M.hard); rodMesh.castShadow = rodMesh.receiveShadow = true; rodMesh.frustumCulled = false; rodG.add(rodMesh); rodMesh.bind(rodSkel, ID);
  const reelG = new THREE.Group(); rodG.add(reelG); const onRod = ribbon(16); group.add(onRod.mesh); // the piece of line that runs through the guides
  let rod = null, reel = null, sel = null, crank = null, spinner = null, spool = null, lookKey = '', rodKey = '';

  const A = {
    group, tip: new V3(), lineStart: new V3(), holdPoint: new V3(), rodHand: 'R', tackle: null,
    setEnvMap(e) { for (const m of all) { m.envMap = e; m.needsUpdate = true; } },
    setLight(k) { onRod.u.uLight.value = k; },
    // Which way to aim for a spot out at sea: use it for pose.aim. (Positive turns left, like three.js.)
    aimAt(x, z) { return Math.atan2(-(x - group.position.x), -(z - group.position.z)); },
    setLook(k) {
      const key = JSON.stringify(k); if (key === lookKey) return; const old = lookKey ? JSON.parse(lookKey) : {}; lookKey = key;
      if (old.skin !== k.skin) { paintSkin(skin.geometry, k.skin); for (const s of ['R', 'L']) for (const g of held ? [...G[s], held[s].geometry] : G[s]) paintSkin(g, k.skin); }
      if (old.shirt !== k.shirt || old.pants !== k.pants) paintCloth(cloth.geometry, k.shirt, k.pants);
      if (old.shirt !== k.shirt) { const v = paintVest(vestColour(k.shirt)); if (M.vest.map) { M.vest.map.dispose(); M.vest.normalMap.dispose(); } Object.assign(M.vest, v); M.vest.needsUpdate = true; paintCloth(boots.geometry, k.pants === '#ffd23f' ? '#1d3f63' : '#e0a514'); }
      if (old.hair !== k.hair || old.hairStyle !== k.hairStyle || old.hat !== k.hat || old.glasses !== k.glasses || old.skin !== k.skin) { hair.geometry.dispose(); hair.geometry = hairGeometry(k.hair, k.hairStyle, HAT_LINE[k.hat] || 0); gear.geometry.dispose(); gear.geometry = headgear(k.hat, k.hair, k.glasses, k.skin); }
    },
    setTackle(s) {
      sel = pick(s); const key = sel.rod.id + sel.reel.id; onRod.style(sel.line); A.tackle = sel; if (key + sel.line.id === rodKey) return; rodKey = key + sel.line.id;
      rod = buildRod(sel.rod, sel.reel); const g = rod.build.geometry(), p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { const f = clamp(p.getY(i) / rod.len, 0, 1) * (ROD_BONES - 1), k = Math.min(ROD_BONES - 2, Math.floor(f)); si[i * 4] = k; si[i * 4 + 1] = k + 1; sw[i * 4] = 1 - (f - k); sw[i * 4 + 1] = f - k; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); rodMesh.geometry.dispose(); rodMesh.geometry = g;
      for (let i = 0; i < ROD_BONES; i++) rodInv[i].makeTranslation(0, -rod.len * i / (ROD_BONES - 1), 0);
      reelG.traverse((o) => o.geometry && o.geometry.dispose()); reelG.clear(); reel = buildReel(sel.reel, sel.line.look.cols ? sel.line.look.cols[2] : sel.line.look.col); reelG.position.set(0, rod.lay.seat, rod.side * rod.rad(rod.lay.seat) * .5);
      const mk = (b, at) => { const m = new THREE.Mesh(b.geometry(), M.hard); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (at) m.position.set(...at); reelG.add(m); return m; };
      mk(reel.body); crank = spinner = spool = null; for (const [k, q] of Object.entries(reel.turn)) { const m = mk(q.build, q.at); if (k === 'handle') { crank = m; crank.userData = q; } else if (k === 'rotor') spinner = m; else { spool = m; spool.userData = q; } }
      A.rodHand = reel.hand === 'R' ? 'L' : 'R'; ready = false;
    },
    update,
    // Get ready to hold this fish up: makes hands that fit it. Then use pose.mode 'hold' and placeHeld() to put the fish in them.
    holdFish(fish, sizeM, o) { dropHeld(); held = fitHold(fish, sizeM, o); const look = lookKey ? JSON.parse(lookKey) : {}; for (const s of SIDES) paintSkin(held[s].geometry, look.skin || '#f2c9a0'); if (!o || !o.keep) ready = false; return held; },
    placeHeld(g) { if (!held) return; g.position.copy(held.pos).add(drift).add(A.heldShift).applyMatrix4(group.matrixWorld); g.quaternion.copy(group.quaternion).multiply(held.quat); },
    heldShift: new V3(), miss: { R: 0, L: 0 }, short: { R: new V3(), L: new V3() }, handAt(s, out) { return out.copy(hand[s].position).applyMatrix4(group.matrixWorld); }, get held() { return held; }, // heldShift: hold the fish lower or further out, while it is lifted from the water. miss: how far a hand is from where it wanted to be
    // A thick fishing glove that goes over a hand (or comes off, with null). The colour is any CSS colour.
    glove(side, colour) { for (const s of SIDES) { const on = s === side && colour, h = hand[s]; if (on && !h.userData.glove) { h.userData.glove = cast(new THREE.Mesh(gloveOf(G[s][0]), M.cloth)); } const q = h.userData.glove; if (q) { q.visible = false; if (on) { q.userData.on = true; const c = q.geometry.attributes.color, k = new THREE.Color(colour), a = q.geometry.userData.t; for (let i = 0; i < c.count; i++) c.setXYZ(i, k.r * a[i * 2], k.g * a[i * 2], k.b * a[i * 2]); c.needsUpdate = true; } else q.userData.on = false; } } },
    dispose() { group.traverse((o) => o.geometry && o.geometry.dispose()); for (const m of all) { if (m.map && m === M.vest) { m.map.dispose(); m.normalMap.dispose(); } m.dispose(); } skel.dispose(); rodSkel.dispose(); onRod.mesh.material.dispose(); },
  };

  let held = null; const drift = new V3(); const dropHeld = () => { if (held) for (const s of SIDES) { if (hand[s].geometry === held[s].geometry) hand[s].geometry = G[s][0]; held[s].geometry.dispose(); } held = null; };

  // ---------- movement ----------
  // Everything the body can do, as numbers that glide towards what the pose asks for.
  const S = { hy: 0, hz: 0, hx: 0, yaw: 0, lean: 0, twist: 0, side: 0, gx: .16, gy: .93, gz: -.26, pitch: .7, ryaw: 0, nod: 0, look: 0, off: 0, step: 0, open: 0, kneel: 0, stow: 0 }, W = { ...S }, KEYS = Object.keys(S);
  let time = 0, turn = 0, spoolTurn = 0, ready = false, bendX = 0, bendY = 0, vX = 0, vY = 0, lastPitch = 0, lastYaw = 0, phase = 0, modeNow = '', stumble = 0, crankSpeed = 0;
  const hipsQ = new Q4(), chestQ = new Q4(), headQ = new Q4(), rodQ = new Q4(), dir = new V3(), top = new V3(), right = new V3(), load = new V3(), J = {}, hq = { R: new Q4(), L: new Q4() }, hp = { R: new V3(), L: new V3() }, wrist = { R: new V3(), L: new V3() }, wl = new V3(), elb = { R: new V3(), L: new V3() }, endp = new V3(), pole = new V3(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), axis = new V3(), P = new V3(), inv = new THREE.Matrix4();
  for (const k of ['hips', 'spine', 'chest', 'neck', 'head', 'shR', 'shL', 'hipR', 'hipL', 'knee', 'ank']) J[k] = new V3();
  const restQ = {}; for (const s of ['R', 'L']) { const n = new V3().crossVectors(new V3().subVectors(REST['fa' + s], REST['ua' + s]), new V3().subVectors(REST['wr' + s], REST['fa' + s])); restQ['ua' + s] = basis(new V3().subVectors(REST['fa' + s], REST['ua' + s]), n, new Q4()).invert(); restQ['fa' + s] = basis(new V3().subVectors(REST['wr' + s], REST['fa' + s]), n, new Q4()).invert(); restQ['th' + s] = basis(new V3().subVectors(REST['sh' + s], REST['th' + s]), X, new Q4()).invert(); restQ['sh' + s] = basis(new V3().subVectors(REST['ft' + s], REST['sh' + s]), X, new Q4()).invert(); }
  const guidePts = Array.from({ length: 14 }, () => new V3());

  function update(dt, pose) {
    if (!rod) A.setTackle(null); if (!lookKey) A.setLook({ skin: '#f2c9a0', hair: '#5a3a1a', hairStyle: 'short', shirt: '#4fa9ff', pants: '#333a4a', hat: 'cap' });
    const p = pose || {}, mode = p.mode || 'idle', aim = clamp(p.aim || 0, -1.2, 1.2), power = p.power || 0, ct = clamp(p.castT || 0, 0, 1), bend = clamp(p.bend || 0, 0, 1), lift = p.lift == null ? .5 : p.lift, reeling = p.reeling || 0, shake = p.shake || 0, hs = A.rodHand === 'R' ? 1 : -1, k = rod.lay, two = hs < 0 || k.hand > .4, belly = reel.type === 'conv' || reel.type === 'electric'; A.belly = belly;
    dt = Math.min(dt, .05); time += dt; if (mode !== modeNow) { modeNow = mode; phase = 0; } phase += dt;
    const br = Math.sin(time * 1.55), sway = Math.sin(time * .43) + .5 * Math.sin(time * .71 + 1);
    // what the body should do
    W.hy = -.012; W.hx = sway * .010; W.yaw = aim * .45 - hs * .16; W.lean = .05; W.twist = aim * .2; W.gx = hs * (k.hand > .4 && !belly ? .205 : .155); W.gy = .935; W.gz = -.265; W.pitch = .72; W.ryaw = aim * .9 + hs * .06; W.nod = .10; W.look = aim * .35 + hs * .1; W.off = 1; W.hz = W.side = W.step = W.open = W.kneel = W.stow = 0;
    let fast = 7;
    if (belly) { W.gx = hs * .05; W.gy = .84; W.gz = -.15; W.pitch = .70; } // here g is where the butt sits, in the belt cup
    if (mode === 'idle') { W.pitch = belly ? .95 : .95; W.gy += belly ? 0 : -.045; W.off = .0; W.look += Math.sin(time * .31) * .22; W.nod += Math.sin(time * .23) * .05; } else if (mode === 'wait') { W.pitch = .66 + Math.sin(time * .5) * .02; W.look += Math.sin(time * .27) * .06; } else if (mode === 'charge') { const e = smooth(0, 1, power * .85 + .15); W.pitch = lerp(1.0, 2.25, e); W.gx = hs * lerp(.16, .175, e); W.gy = lerp(1.02, 1.20, e); W.gz = lerp(-.24, -.115, e); W.lean = lerp(.02, -.13, e); W.twist = aim * .2 - hs * .32 * e; W.off = two ? -1 : lerp(1, -1, smooth(0, .3, e)); W.hz = .035 * e; W.hy = -.02 - .012 * e; W.step = -.5 * e; W.nod = .02; W.ryaw = aim * .9 - hs * .10 * e; fast = 9; } else if (mode === 'cast') {
      const a = smooth(0, .30, ct), b = smooth(.42, 1, ct); W.pitch = lerp(lerp(2.25, .52, a), .66, b); W.gx = hs * lerp(lerp(.175, .10, a), .155, b); W.gy = lerp(lerp(1.20, 1.14, a), .935, b); W.gz = lerp(lerp(-.115, -.40, a), -.265, b); W.lean = lerp(lerp(-.13, .24, a), .05, b); W.twist = aim * .2 + hs * lerp(lerp(-.32, .24, a), 0, b); W.hz = lerp(lerp(.035, -.07, a), 0, b); W.hy = lerp(-.034, -.014, a); W.step = lerp(lerp(-.5, 1, a), .0, b); W.off = lerp(-1, 1, smooth(.6, .95, ct)); W.nod = .06; fast = 26;
    } else if (mode === 'strike') { const h = Math.exp(-phase * 1.2); W.pitch = lerp(1.05, 1.42, h); if (!belly) { W.gy = 1.05; W.gz = -.19; } W.lean = -.17 * h - .04; W.hz = .04 * h; W.hy = -.034; W.step = -.35; fast = 17; } else if (mode === 'fight') {
      const heavy = bend; W.pitch = lerp(.36, 1.24, clamp(lift, 0, 1)); W.lean = lerp(.08, -.24, clamp(lift * .75 + heavy * .3, 0, 1)) * (.35 + .65 * heavy) + .02; W.hz = .055 * heavy * (.4 + .6 * lift); W.hy = -.022 - .040 * heavy; W.step = -.3 - .5 * heavy; W.twist = aim * .32; W.ryaw = aim * 1.05; W.look = aim * .5; W.nod = .10 - W.lean * .7; W.side = -aim * .10 * heavy;
      if (!belly) { W.gy = lerp(.90, 1.06, lift) - .02 * heavy; W.gz = lerp(-.33, -.20, lift); } W.off = two && !belly && reeling <= .02 && k.hand > .4 ? .999 : 1; fast = 8.5;
      stumble = damp(stumble, reeling < -.55 && heavy > .55 ? 1 : 0, 3, dt); W.hz -= .11 * stumble; W.lean += .15 * stumble; W.step += 1.2 * stumble; W.pitch -= .22 * stumble;
    } else if (mode === 'hold') { W.yaw = W.twist = 0; W.lean = -.05; W.look = Math.sin(time * .5) * .06; W.nod = .13; W.open = 1; } else if (mode === 'land') { fast = p.fast || 8; } // landing.js says what every part should do
    if (p.body) for (const q of KEYS) if (p.body[q] !== undefined) W[q] = p.body[q];
    if (belly && (mode === 'charge' || mode === 'cast')) { W.gx = hs * .05; W.gy = .86; W.gz = -.19; W.pitch = Math.min(W.pitch, 1.8); }
    if (mode !== 'fight') stumble = damp(stumble, 0, 4, dt);
    if (!ready) { for (const q of KEYS) S[q] = W[q]; lastPitch = S.pitch; lastYaw = S.ryaw; bendX = bendY = vX = vY = 0; } else for (const q of KEYS) S[q] = damp(S[q], W[q], q === 'step' || q[0] === 'h' ? Math.min(fast, 12) : q === 'open' ? 12 : fast, dt);
    if (p.feet) S.step = 0;
    const first = !ready; ready = true; const jit = shake * (Math.sin(time * 47) * .6 + Math.sin(time * 71 + 1) * .4), jit2 = shake * Math.sin(time * 39 + 2);

    // spine, from the hips up
    J.hips.set(REST.hips.x + S.hx + jit * .003, REST.hips.y + S.hy + br * .0012, S.hz); hipsQ.setFromEuler(eul.set(-S.lean * .35, S.yaw * .55, S.side * .4 + S.hx * .8)); eul.set(-S.lean * .5, S.yaw * .2 + S.twist * .4, S.side * .4); q1.setFromEuler(eul);
    // (leaning forward turns the body about -X, because forward is -Z)
    set('hips', J.hips, hipsQ); J.spine.set(0, .12, 0).applyQuaternion(hipsQ).add(J.hips); chestQ.copy(hipsQ).multiply(q1); set('spine', J.spine, chestQ); J.chest.set(0, .14, 0).applyQuaternion(chestQ).add(J.spine); q1.setFromEuler(eul.set(-S.lean * .35 + br * .008, S.yaw * .25 + S.twist * .6, S.side * .3)); chestQ.multiply(q1); set('chest', J.chest, chestQ, 1 + br * .006);
    J.neck.set(0, .165, .012).applyQuaternion(chestQ).add(J.chest); headQ.setFromEuler(eul.set(-S.nod * .5 - S.lean * .1, (S.look + S.yaw * .3) * .75, 0)); q1.copy(chestQ).slerp(headQ, .5); set('neck', J.neck, q1); J.head.set(0, .04, -.008).applyQuaternion(q1).add(J.neck); headQ.setFromEuler(eul.set(-S.nod, S.look + S.yaw * .3, -S.side * .3 + sway * .012)); set('head', J.head, headQ);
    // legs: boots stay planted, knees follow
    for (const s of SIDES) { const x = s === 'R' ? 1 : -1, fwd = x === hs ? 1 : -1, st = S.step; J.hipR.set(x * .072, -.04, .002).applyQuaternion(hipsQ).add(J.hips); J.ank.set(x * .108, .085, .012 + fwd * .045 - (fwd > 0 ? -.06 * Math.max(0, -st) : .12 * Math.max(0, st))); const kn = S.kneel, front = x !== hs; // kneeling: one foot flat in front, the other knee on the ground
      if (kn > .001) J.ank.set(x * lerp(.108, .12, kn), .085 + (front ? 0 : .035 * kn), lerp(J.ank.z, front ? -.17 : .31, kn)); if (p.feet) { J.ank.y += p.feet[s].y; J.ank.z += p.feet[s].z; } pole.set(x * lerp(.22, .3, kn), 0, -1); reach(J.hipR, J.ank, THIGH, SHIN, pole, J.knee, endp); t4.subVectors(J.knee, J.hipR); basis(t4, X, q1); set('th' + s, J.hipR, q1.multiply(restQ['th' + s])); t4.subVectors(endp, J.knee); basis(t4, X, q1); set('sh' + s, J.knee, q1.multiply(restQ['sh' + s])); q2.setFromAxisAngle(Y, -x * .10); if (!front) q2.multiply(q1.setFromAxisAngle(X, -1.05 * kn)); set('ft' + s, endp, q2); }

    // the rod
    const pitch = S.pitch + jit * .035, ry = S.ryaw + jit2 * .02, hold = S.open, away = Math.max(hold, S.stow); dir.set(-Math.sin(ry) * Math.cos(pitch), Math.sin(pitch), -Math.cos(ry) * Math.cos(pitch)).normalize(); right.set(Math.cos(ry), 0, -Math.sin(ry)); top.crossVectors(right, dir);
    const handY = belly ? Math.min(k.hand, .47) : k.hand; ma.makeBasis(right, dir, top); rodQ.setFromRotationMatrix(ma); t4.set(S.gx, S.gy + br * .003, S.gz + S.hz * .6); if (belly) { const e = smooth(1.1, 1.8, S.pitch); t4.y += e * .12 * (mode === 'charge' || mode === 'cast' ? 1 : 0); } rodG.position.copy(t4); if (!belly) rodG.position.addScaledVector(dir, -handY);
    if (away > .001) { q1.setFromAxisAngle(Z, -.10 * hs); t4.set(hs * .40, .012, -.10); rodG.position.lerp(t4, smooth(.3, 1, away)); ma.makeBasis(X, Y, Z); q2.setFromRotationMatrix(ma); q2.premultiply(q1); rodQ.slerp(q2, smooth(.3, 1, away)); dir.copy(Y).applyQuaternion(rodQ); }
    rodG.quaternion.copy(rodQ);
    // how it bends: towards the pull, more and more near the tip, with a springy wobble and a whip when it is swung
    if (p.lineTo) { group.updateMatrixWorld(); load.copy(p.lineTo); group.worldToLocal(load); load.sub(t4.copy(dir).multiplyScalar(rod.len).add(rodG.position)).normalize(); } else load.set(-Math.sin(aim), -.16, -Math.cos(aim)).normalize();
    inv.makeRotationFromQuaternion(q1.copy(rodQ).invert()); load.applyMatrix4(inv); const want = mode === 'hold' ? 0 : Math.min(Math.acos(clamp(load.y, -1, 1)), (mode === 'fight' || mode === 'strike' ? 1.75 : .5) * bend * rod.bend + .03 * rod.len * .5 * rod.bend); const lh = Math.hypot(load.x, load.z) || 1; let wx = load.x / lh * want, wz = load.z / lh * want; const stiff = lerp(26, 12, clamp(rod.len / 4, 0, 1)) / Math.sqrt(rod.bend), dp = clamp(S.pitch - lastPitch, -.4, .4), dy = clamp(S.ryaw - lastYaw, -.4, .4); lastPitch = S.pitch; lastYaw = S.ryaw;
    if (first) { bendX = wx; bendY = wz; } else { const whip = .62 * rod.bend * (mode === 'hold' ? 0 : 1); bendY -= dp * whip; bendX += dy * whip * .8; const n = dt > .02 ? 3 : 2, h = dt / n; for (let i = 0; i < n; i++) { vX += ((wx - bendX) * stiff * stiff - vX * stiff * .55) * h; vY += ((wz - bendY) * stiff * stiff - vY * stiff * .55) * h; bendX += vX * h; bendY += vY * h; } bendY += jit * .03; }
    const amt = Math.min(2.4, Math.hypot(bendX, bendY)), ax = bendX / (Math.hypot(bendX, bendY) || 1), az = bendY / (Math.hypot(bendX, bendY) || 1), pw = rod.action === 'fast' ? 2.5 : rod.action === 'slow' ? 1.35 : 1.8, y0 = k.foreEnd * .8, ds = rod.len / (ROD_BONES - 1); axis.set(az, 0, -ax); P.set(0, 0, 0);
    for (let i = 0; i < ROD_BONES; i++) { const u = clamp((i * ds - y0) / (rod.len - y0), 0, 1), an = amt * Math.pow(u, pw); if (i) { const v = clamp(((i - .5) * ds - y0) / (rod.len - y0), 0, 1), am = amt * Math.pow(v, pw), s = Math.sin(am); P.x += ax * s * ds; P.y += Math.cos(am) * ds; P.z += az * s * ds; } const b = rodBones[i]; b.position.copy(P); b.quaternion.setFromAxisAngle(axis, an); }

    // the reel turns
    crankSpeed = damp(crankSpeed, mode === 'hold' ? 0 : Math.max(0, reeling), 14, dt); const gear = spinner ? 4.8 : 2.4; turn += crankSpeed * dt * 12.5; const out2 = Math.max(0, -reeling); if (crank) crank.rotation.x = -turn + 1.0;
    if (spinner) { spinner.rotation.y = turn * gear; spoolTurn += out2 * dt * 38; spool.rotation.y = -spoolTurn; spool.position.y = spool.userData.at[1] + Math.sin(turn * 1.1) * .004; } else if (spool) { spoolTurn += (out2 * 42 - crankSpeed * 12.5 * (reel.type === 'fly' || reel.type === 'pin' || reel.type === 'can' || reel.type === 'inline' ? 1 : gear)) * dt; spool.rotation.x = spoolTurn; if ((reel.type === 'fly' || reel.type === 'pin' || reel.type === 'can') && crank) { spool.rotation.x = crank.rotation.x += out2 * dt * 20; turn -= out2 * dt * 20; } }

    // shoulders, then hands onto the rod and the handle
    J.shR.copy(REST.uaR).sub(REST.chest); J.shL.copy(REST.uaL).sub(REST.chest); J.shR.applyQuaternion(chestQ).add(J.chest); J.shL.applyQuaternion(chestQ).add(J.chest);
    const main = A.rodHand, other = main === 'R' ? 'L' : 'R', os = -hs; J.ank.copy(J['sh' + main]); // hand on the rod
    hp[main].set(0, handY, 0).applyQuaternion(rodQ).add(rodG.position); gripTurn(main, dir, hp[main], J['sh' + main], hs, hq[main], .42);
    if (crank) { const q = crank.userData, a = crank.rotation.x; hp[other].set(q.knobX, Math.cos(a) * q.len, Math.sin(a) * q.len).add(crank.position).add(reelG.position).applyQuaternion(rodQ).add(rodG.position); t4.copy(right).multiplyScalar(-hs * q.side * 1); gripTurn(other, t4.copy(right).multiplyScalar(-os), hp[other], J['sh' + other], os, hq[other], 0); }
    if (S.off < .98) { // the other hand: down by the side when resting (0), or on the end of the rod for a two-handed cast (-1)
      const kk = 1 - Math.max(0, S.off); if (S.off >= 0) { t4.set(os * .222, .635, -.045 + sway * .008); q1.setFromEuler(eul.set(-1.4, os * .1, os * -.2)); } else { t4.set(0, Math.max(Math.min(.06, k.seat * .3), handY - .33), 0).applyQuaternion(rodQ).add(rodG.position); gripTurn(other, dir, t4, J['sh' + other], os, q1, .3); if (belly) { t4.set(0, k.seat - .1, 0).applyQuaternion(rodQ).add(rodG.position); } }
      const e = S.off >= 0 ? kk : 1; hp[other].lerp(t4, smooth(0, 1, e)); hq[other].slerp(q1, smooth(0, 1, e));
    }
    const open = hold > .5; drift.set(Math.sin(time * .7) * .004, br * .004, 0); for (const s of SIDES) { const x = s === 'R' ? 1 : -1, ask = p.hands && p.hands[s], flat = ask && ask.w > .5 && !open ? ask.flat : 0, mine = open && held ? held[s] : null, want2 = mine ? mine.geometry : G[s][open || flat ? 1 : 0], gl = hand[s].userData.glove; if (hand[s].geometry !== want2) hand[s].geometry = want2; if (gl) gl.visible = !!(gl.userData.on && !open && !flat);
      // a hand can be sent anywhere: at is the place, along is the thing it wraps round (both in the world)
      if (ask && ask.w > .001) { t4.copy(ask.at); P.copy(ask.at).add(ask.along); group.worldToLocal(t4); group.worldToLocal(P); P.sub(t4).normalize(); endp.copy(t4); if (ask.flat) { t2.copy(J['sh' + s]).sub(endp); t2.addScaledVector(P, -t2.dot(P)).normalize(); t1.crossVectors(P, t2).normalize(); q1.setFromRotationMatrix(m1.makeBasis(t1, P, t2)); } else gripTurn(s, P, endp, J['sh' + s], x, q1, ask.slope || 0); const e = smooth(0, 1, ask.w); hp[s].lerp(endp, e); hq[s].slerp(q1, e); }
      if (hold > .001) { const span = clamp((p.span || .3) * .5, .10, .24); t4.set(x * span, -.03 + br * .004, -.31).add(t1.set(0, 1.02, 0)); q1.setFromEuler(eul.set(-.18, x * .42, x * -.30)); if (held) { t4.copy(held.pos).add(held[s].at).add(drift).add(A.heldShift); q1.identity(); } const e = smooth(0, 1, hold); hp[s].lerp(t4, e); hq[s].slerp(q1, e); }
      if (mine) wl.copy(mine.wrist); else { wl.copy(open || flat ? WRIST_OPEN : WRIST); wl.x *= x; } wrist[s].copy(wl).applyQuaternion(hq[s]).add(hp[s]); pole.set(x * (belly && s === other ? .9 : .55), -1, .35).applyQuaternion(chestQ); if (mode === 'charge' || mode === 'cast') pole.y += .35;
      reach(J['sh' + s], wrist[s], UP_ARM, FORE, pole, elb[s], endp); A.miss[s] = A.short[s].subVectors(endp, wrist[s]).length(); hand[s].position.copy(endp).sub(t4.copy(wl).applyQuaternion(hq[s])); hand[s].quaternion.copy(hq[s]); if (gl && gl.visible) { gl.position.copy(hand[s].position); gl.quaternion.copy(hand[s].quaternion); }
      t4.subVectors(elb[s], J['sh' + s]); P.subVectors(endp, elb[s]); axis.crossVectors(t4, P); if (axis.lengthSq() < 1e-8) axis.crossVectors(t4, pole); basis(t4, axis, q1); set('ua' + s, J['sh' + s], q1.multiply(restQ['ua' + s])); basis(P, axis, q1); set('fa' + s, elb[s], q1.multiply(restQ['fa' + s])); }
    A.holdPoint.set(0, 1.03, -.32); group.updateMatrixWorld(); A.holdPoint.applyMatrix4(group.matrixWorld);

    // the line through the guides, and the exact tip
    const e = reel.exit, spots = rod.guides.length; let c = 0; guidePts[c++].set(e[0], e[1], e[2]).add(reelG.position).applyMatrix4(rodG.matrixWorld); for (let i = 0; i < spots; i++) onBlank(rod.guides[i].x, rod.guides[i].y, rod.guides[i].z + (rod.side > 0 ? -.002 : .002), guidePts[c++]); onBlank(rod.tip.x, rod.tip.y, rod.tip.z, A.tip); guidePts[c++].copy(A.tip); A.lineStart.copy(guidePts[0]);
    for (let i = 0; i < c; i++) { const g = guidePts[i], o = i * 3; onRod.P[o] = g.x; onRod.P[o + 1] = g.y; onRod.P[o + 2] = g.z; } onRod.done(c); onRod.u.uTime.value = time;
  }
    function set(n, pos, q, s = 1) { const b = bone[n]; b.position.copy(pos); b.quaternion.copy(q); b.scale.setScalar(s); }
  // A point that is fixed to the rod, after the rod has bent. The answer is in world space.
  function onBlank(x, y, z, out) { const f = clamp(y / rod.len, 0, 1) * (ROD_BONES - 1), k = Math.min(ROD_BONES - 2, Math.floor(f)), w = f - k; t1.set(x, y, z).applyMatrix4(rodInv[k]).applyMatrix4(rodBones[k].matrixWorld); t2.set(x, y, z).applyMatrix4(rodInv[k + 1]).applyMatrix4(rodBones[k + 1].matrixWorld); return out.copy(t1).lerp(t2, w); }
  // Turn a hand so its fingers wrap round "along" and its wrist points back towards the elbow.
  function gripTurn(s, along, at, shoulder, side, out, slope) {
    t2.set(side * .10, -.17, .10).add(shoulder).sub(at); const a = t3.copy(along); t2.addScaledVector(a, -t2.dot(a)).normalize(); t1.crossVectors(a, t2).normalize(); out.setFromRotationMatrix(m1.makeBasis(t1, a, t2)); if (slope) out.multiply(q2.setFromAxisAngle(X, slope)); return out;
  }
  if (envMap) A.setEnvMap(envMap); return A;
}
