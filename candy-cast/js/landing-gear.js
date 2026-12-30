// The things you land a fish with: nets, slings, a lip-grip tool and a wet mat.
// The net is real string: a little cloth sim hangs it from the ring, and the fish pushes it down and out.
// Frames: the ring lies flat (x is its long way, z points back at the angler, y is up). A handle runs along +y from the ring.
import * as THREE from '../lib/three.module.min.js';
import { Build, fin, L, M4, mul, clamp, lerp, smooth, surfMaterial } from './mesh3d.js';

const V3 = THREE.Vector3, PI = Math.PI, v1 = new V3(), v2 = new V3(), v3 = new V3(), q1 = new THREE.Quaternion();
let hard = null, soft = null; // the materials are made once and kept, so the next catch starts without a hiccup
export function hardMaterial(env) { if (!hard) hard = surfMaterial({ side: THREE.DoubleSide }); if (env && hard.envMap !== env) { hard.envMap = env; hard.needsUpdate = true; } return hard; }

// ---------- string: many short bits of cord drawn in one go, each turned to face you ----------
function cordMaterial() {
  if (soft) return soft; const m = soft = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .42, metalness: 0 }); m.userData.u = { uSpark: { value: 0 }, uT: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = 'attribute vec3 iA, iB; attribute float iW; uniform float uT; varying float vTw;\n' + s.vertexShader
      .replace('#include <beginnormal_vertex>', `vec3 mid=mix(iA,iB,position.y), eyeD=normalize(cameraPosition-mid), run=iB-iA+vec3(1e-6), side=cross(run,eyeD); float sl=length(side); side=sl>1e-7?side/sl:vec3(1.,0.,0.);
        vec3 out1=normalize(cross(side,run)); if(dot(out1,eyeD)<0.) out1=-out1; vec3 objectNormal=normalize(out1+side*position.x*1.1); vTw=pow(max(0.,sin(uT*3.1+iA.x*91.+iA.z*57.+iB.y*133.)),24.);`)
      .replace('#include <begin_vertex>', `float px=length(cameraPosition-mid)*.00062; vec3 transformed=mid+side*position.x*max(iW*.5,px)+run*(position.y-.5)*.06;`);
    s.fragmentShader = 'uniform float uSpark; varying float vTw;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*uSpark*(.10+vTw*2.6);');
  };
  m.customProgramCacheKey = () => 'cord'; return m;
}
export class Cords {
  constructor(max, colour, spark) {
    const g = this.geometry = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0, 0, 0, 0, 0, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(18).fill(0), 3)); g.setIndex([0, 4, 3, 3, 4, 5, 4, 1, 5, 5, 1, 2]);
    this.data = new Float32Array(max * 7); const b = this.buf = new THREE.InstancedInterleavedBuffer(this.data, 7, 1); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(b, 3, 3)); g.setAttribute('iW', new THREE.InterleavedBufferAttribute(b, 1, 6));
    const m = cordMaterial(); this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.onBeforeRender = () => { m.color.set(colour); m.uniformsNeedUpdate = true; m.userData.u.uSpark.value = spark ? 1 : 0; m.side = THREE.DoubleSide; }; this.max = max; this.n = 0;
  }
  start() { this.n = 0; }
  add(ax, ay, az, bx, by, bz, w) { if (this.n >= this.max) return; const d = this.data, o = this.n++ * 7; d[o] = ax; d[o + 1] = ay; d[o + 2] = az; d[o + 3] = bx; d[o + 4] = by; d[o + 5] = bz; d[o + 6] = w; }
  done(t) { this.geometry.instanceCount = this.n; this.buf.needsUpdate = true; this.mesh.material.userData.u.uT.value = t; }
}

// ---------- ring shapes: f from 0 to 1 goes once round, starting where the handle is ----------
const sup = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
const SHAPES = {
  round: (f, a, b) => { const t = f * 2 * PI; return [sup(Math.sin(t), .9) * a, sup(Math.cos(t), .9) * b]; },
  wide: (f, a, b) => { const t = f * 2 * PI, c = Math.cos(t); return [sup(Math.sin(t), .7) * a, (c < 0 ? sup(c, .6) * .92 : c) * b]; },
  drop: (f, a, b) => { const t = f * 2 * PI, x = Math.cos(t); return [x * a, Math.sin(t) * b * (1 - .42 * smooth(.1, 1, x)) ]; }, // the handle is on the long end
  heart: (f, a, b) => { const t = f * 2 * PI, s = Math.sin(t), c = Math.cos(t); return [Math.pow(Math.abs(s), 1.25) * Math.sign(s) * a, (c > 0 ? c * 1.05 : c * (.95 - .55 * Math.pow(1 - Math.abs(s), 1.6))) * b]; },
  sling: (f, a, b) => { const t = f * 2 * PI; return [sup(Math.sin(t), .22) * a, sup(Math.cos(t), .22) * b]; },
};

// ---------- a net ----------
// look: from NETS in landing.js. a, b: half the ring's length and width. os: 1 or -1, the side your net hand is on.
export function createNet(look, a, b, os, env, long = 1.2) {
  const cols = 32, rows = 10, N = cols * rows, path = SHAPES[look.shape], sling = look.shape === 'sling', D = look.deep * 2 * b * (sling ? 1.1 : 1), end = look.shape === 'drop', G = new THREE.Group(), ring = new THREE.Group(), stick = new THREE.Group(); G.add(ring, stick);
  // where every knot sits when the net hangs empty
  const rest = new Float32Array(N * 3), kx = (t) => (sling ? 1 : 1 - (1 - Math.cos(t)) * .52), kz = (t) => Math.pow(Math.max(0, Math.cos(t)), .75);
  for (let r = 0; r < rows; r++) { const t = r / (rows - 1) * PI / 2; for (let c = 0; c < cols; c++) { const p = path(c / cols, a, b), o = (r * cols + c) * 3; rest[o] = p[0] * kx(t) * (end ? os : 1); rest[o + 1] = -D * Math.sin(t); rest[o + 2] = p[1] * kz(t); } }
  const P = new Float32Array(N * 3), O = new Float32Array(N * 3), down = new Float32Array(N), side = new Float32Array(N), len = (i, j) => Math.hypot(rest[i * 3] - rest[j * 3], rest[i * 3 + 1] - rest[j * 3 + 1], rest[i * 3 + 2] - rest[j * 3 + 2]);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c; side[i] = len(i, r * cols + (c + 1) % cols) * 1.02; if (r) down[i] = len(i, i - cols) * 1.02; }
  // the string we draw is finer than the string we work out
  const girth = (() => { let s = 0; for (let c = 0; c < cols; c++) s += side[c]; return s; })(), cell = clamp(a * .062, .012, .027) * (look.knot === 'square' ? 1.1 : 1), fc = clamp(Math.round(girth / cell / 2) * 2, 40, 96), fr = clamp(Math.round(D * 1.35 / cell), 8, 34), fine = new Float32Array(fc * (fr + 1) * 3), mid = new Float32Array(rows * fc * 3);
  const cr = (t, o) => { const t2 = t * t, t3 = t2 * t; o[0] = -.5 * t3 + t2 - .5 * t; o[1] = 1.5 * t3 - 2.5 * t2 + 1; o[2] = -1.5 * t3 + 2 * t2 + .5 * t; o[3] = .5 * t3 - .5 * t2; }, WC = [], WR = []; for (let i = 0; i < fc; i++) { const x = i / fc * cols, k = Math.floor(x), w = [0, 0, 0, 0]; cr(x - k, w); WC.push([(k - 1 + cols) % cols, k % cols, (k + 1) % cols, (k + 2) % cols, ...w]); } for (let j = 0; j <= fr; j++) { const y = j / fr * (rows - 1), k = Math.min(rows - 2, Math.floor(y)), w = [0, 0, 0, 0]; cr(y - k, w); WR.push([Math.max(0, k - 1), k, k + 1, Math.min(rows - 1, k + 2), ...w]); }
  const square = look.knot === 'square', cords = new Cords(fc * (fr + 1) * 2 + 80, look.cord, look.sparkle); G.add(cords.mesh);

  // the ring itself, and what holds it
  const mat = hardMaterial(env), wood = fin('#a8672f', .34, 0, L.cane, .3, 2, 14), dark = fin('#6b3a17', .3, 0, L.cane, .3, 2, 14), metal = fin(look.ring || '#c9ced3', .3, look.ring === '#c9ced3' || look.ring === '#d8dcdf' ? 1 : .35, L.brushed, .05, 3, 30), foam = fin('#22262b', .85, 0, L.eva, .5, 2, 20), pink = fin(look.ring || '#ff7ac8', .12, 0, L.candy, 0, 2, 9), grip = fin('#1d2126', .8, 0, L.eva, .5, 2, 18);
  const loop = []; for (let i = 0; i < 48; i++) { const p = path(i / 48, a, b); loop.push(new V3(p[0] * (end ? os : 1), 0, p[1])); }
  const B = new Build(), S = new Build(), thick = look.frame === 'wood' ? .0085 : look.frame === 'candy' ? .010 : clamp(.0048 + a * .0065, .0055, .009), add = (g, b2) => { const m = new THREE.Mesh(b2.geometry(), mat); m.castShadow = true; g.add(m); return m; };
  if (look.frame === 'floats') { // two poles in soft orange floats, joined by straps
    for (const s of [-1, 1]) { const y0 = -a * 1.04; B.at(mul(M4(0, 0, s * b), M4(0, 0, 0, 0, 0, PI / 2))).rod(.011, .011, y0, -y0, fin('#d5d9dc', .3, 1, L.brushed, .05, 3, 30), 10); const n = Math.max(2, Math.round(a * 2 / .32)); for (let i = 0; i < n; i++) { const c = (i + .5) / n * 2 * a - a, h = a / n - .03; B.lathe([[.011, c - h], [.027, c - h + .004], [.031, c - h + .02], [.031, c + h - .02], [.027, c + h - .004], [.011, c + h]], fin(look.ring, .7, 0, L.eva, .5, 3, 14), 14); } } B.at();
  } else B.tube(loop, thick, look.frame === 'wood' ? wood : look.frame === 'candy' ? pink : metal, 8, { closed: true, up: [0, 1, 0], flat: look.frame === 'wood' ? 1.5 : 1 });
  const joint = end ? new V3(a * os, 0, 0) : new V3(0, 0, path(0, a, b)[1]);
  if (look.rope && !sling) for (const f of [.125, .375, .625, .875]) { const p = path(f, a, b); B.at(M4(p[0], 0, p[1], PI / 2)).ring(.013, .0028, fin('#c9ced3', .25, 1), 12, 5).at(); }
  add(ring, B);
  if (!look.rope) { // the handle
    if (look.frame === 'wood') { S.lathe([[.0085, -.012], [.012, .01], [.0135, .05], [.0125, .12], [.0125, .50], [.0165, .55], [.0170, .61], [.0125, .66], [.0150, .68], [0, .69]], wood, 14); S.lathe([[.0125, .028], [.0146, .030], [.0149, .040], [.0132, .042]], fin('#d4a23a', .2, 1), 14); S.lathe([[.0126, .485], [.0140, .487], [.0140, .495], [.0126, .498]], dark, 14); } else {
      const r = look.frame === 'candy' ? .0115 : .0118, f = look.frame === 'candy' ? pink : metal; S.lathe([[0, -.030], [.016, -.028], [.019, -.018], [.019, .035], [.0165, .055], [r, .06]], look.frame === 'candy' ? fin('#fff2b0', .15) : fin('#23272c', .5), 14); S.rod(r, r, .05, long, f, 12); S.lathe([[r, .44], [.0165, .445], [.0165, .485], [r, .49]], fin('#23272c', .5), 14);
      S.lathe([[r, long - .30], [.0155, long - .295], [.0165, long - .25], [.0155, long - .16], [.0168, long - .06], [.0165, long - .006], [0, long]], grip, 14); }
    add(stick, S);
  }
  let halo = null; if (look.lamp) { const l = new THREE.Mesh(new THREE.SphereGeometry(.026, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.6, 2.6) })); halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(.75, 1, .9), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); halo.scale.setScalar(.55); l.add(halo); G.add(l); G.userData.lamp = l; }

  const M = ring, net = {
    group: G, ring, stick, joint, D, a, b, cords, lamp: G.userData.lamp, knot: new V3(), hand: new V3(), rope: false, wet: 1,
    // How deep in the bag a fish of this half length lies.
    deepFor(half) { if (sling) return D * .82; const c = 1 - (1 - clamp(half / a, .3, .98)) / .52; return D * clamp(Math.sin(Math.acos(clamp(c, .05, 1))), .30, .90); },
    reset() { M.updateMatrixWorld(true); for (let i = 0; i < N; i++) { v1.set(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]).applyMatrix4(M.matrixWorld); P[i * 3] = O[i * 3] = v1.x; P[i * 3 + 1] = O[i * 3 + 1] = v1.y; P[i * 3 + 2] = O[i * 3 + 2] = v1.z; } left = 0; },
    // fish: { pos, quat, L, turn, shape } or null. water: how high the water is here. floor: how high the ground is.
    step(dt, fish, water, floor) {
      M.updateMatrixWorld(true); const e = M.matrixWorld.elements; left = Math.min(left + dt, .05);
      while (left >= H) { left -= H; tick(e, fish, water, floor); }
      for (let c = 0; c < cols; c++) { const o = c * 3, x = rest[o], y = rest[o + 1], z = rest[o + 2]; P[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    },
    draw(t) {
      for (let r = 0; r < rows; r++) for (let i = 0; i < fc; i++) { const w = WC[i], o = (r * fc + i) * 3, q = r * cols; for (let k = 0; k < 3; k++) mid[o + k] = P[(q + w[0]) * 3 + k] * w[4] + P[(q + w[1]) * 3 + k] * w[5] + P[(q + w[2]) * 3 + k] * w[6] + P[(q + w[3]) * 3 + k] * w[7]; }
      for (let j = 0; j <= fr; j++) { const w = WR[j]; for (let i = 0; i < fc; i++) { const o = (j * fc + i) * 3; for (let k = 0; k < 3; k++) fine[o + k] = mid[(w[0] * fc + i) * 3 + k] * w[4] + mid[(w[1] * fc + i) * 3 + k] * w[5] + mid[(w[2] * fc + i) * 3 + k] * w[6] + mid[(w[3] * fc + i) * 3 + k] * w[7]; } }
      const C = cords, th = look.thick; C.start(); const seg = (p, q) => { p *= 3; q *= 3; C.add(fine[p], fine[p + 1], fine[p + 2], fine[q], fine[q + 1], fine[q + 2], th); };
      for (let j = 0; j <= fr; j++) for (let i = 0; i < fc; i++) { const p = j * fc + i, n = j * fc + (i + 1) % fc; if (square) { if (j) seg(p, n); if (j < fr) seg(p, p + fc); } else if (j < fr) { if ((i + j) % 2 === 0) seg(p, (j + 1) * fc + (i + 1) % fc); else seg(n, (j + 1) * fc + i); } if (!square && j === fr) seg(p, n); }
      if (look.rope && net.rope) { // ropes from the ring up to a knot, and on up to your hand
        const K = net.knot, f = sling ? [.22, .28, .72, .78] : [.125, .375, .625, .875]; for (const g of f) { const p = path(g, a, b); v1.set(p[0], 0, p[1]).applyMatrix4(M.matrixWorld); C.add(v1.x, v1.y, v1.z, sling ? (p[0] > 0 ? net.hand.x : K.x) : K.x, sling ? (p[0] > 0 ? net.hand.y : K.y) : K.y, sling ? (p[0] > 0 ? net.hand.z : K.z) : K.z, .0055); }
        if (!sling) { C.add(K.x, K.y, K.z, net.hand.x, net.hand.y, net.hand.z, .0085); if (net.lamp) net.lamp.position.set(K.x, K.y - .03, K.z); if (net.tail) { let y = net.hand.y, x = net.hand.x; for (let i = 0; i < 8; i++) { const nx = net.hand.x + Math.sin(i * .9) * .02, ny = net.hand.y - (i + 1) * net.tail / 8; C.add(x, y, net.hand.z + .012, nx, ny, net.hand.z + .012, .0085); x = nx; y = ny; } } }
      }
      C.done(t);
    },
    drip(out) { const i = (rows - 1 - (Math.random() * 3 | 0)) * cols + (Math.random() * cols | 0); return out.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); },
    dispose() { if (G.parent) G.parent.remove(G); G.traverse((o) => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.isSprite || (o.material && o.material.isMeshBasicMaterial)) o.material.dispose(); }); },
  };
  const H = 1 / 90; let left = 0;
  function tick(e, fish, water, floor) {
    for (let c = 0; c < cols; c++) { const o = c * 3, x = rest[o], y = rest[o + 1], z = rest[o + 2]; O[o] = P[o]; O[o + 1] = P[o + 1]; O[o + 2] = P[o + 2]; P[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    for (let i = cols; i < N; i++) { // fall, slow down, and lean back to the shape it likes
      const o = i * 3, wet = P[o + 1] < water, k = wet ? .86 : .972, g = wet ? -1.2 : -9.8, x = rest[o], y = rest[o + 1], z = rest[o + 2], like = wet ? .05 : .028;
      for (let a2 = 0; a2 < 3; a2++) { const p = P[o + a2], v = clamp((p - O[o + a2]) * k, -.05, .05); O[o + a2] = p; P[o + a2] = p + v + (a2 === 1 ? g * H * H : 0) + (e[a2] * x + e[4 + a2] * y + e[8 + a2] * z + e[12 + a2] - p) * like; }
    }
    for (let it = 0; it < 7; it++) {
      for (let i = cols; i < N; i++) pull(i - cols, i, down[i], i < cols * 2 ? 0 : .5);
      for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) pull(r * cols + (c + 1) % cols, r * cols + c, side[r * cols + c], .5);
      if (fish && it % 2 === 0) push(fish);
    }
    if (fish) push(fish); if (floor > -50) for (let i = cols; i < N; i++) if (P[i * 3 + 1] < floor + .006) { P[i * 3 + 1] = floor + .006; O[i * 3] = lerp(O[i * 3], P[i * 3], .6); O[i * 3 + 2] = lerp(O[i * 3 + 2], P[i * 3 + 2], .6); }
  }
  function pull(i, j, want, w) { i *= 3; j *= 3; const x = P[j] - P[i], y = P[j + 1] - P[i + 1], z = P[j + 2] - P[i + 2], d2 = x * x + y * y + z * z; if (d2 <= want * want) return; const d = Math.sqrt(d2), k = (d - want) / d; P[i] += x * k * w; P[i + 1] += y * k * w; P[i + 2] += z * k * w; P[j] -= x * k * (1 - w); P[j + 1] -= y * k * (1 - w); P[j + 2] -= z * k * (1 - w); }
  // string inside the fish slides down until it is under it
  function push(f) {
    q1.copy(f.quat).conjugate(); v2.set(0, -1, 0).applyQuaternion(q1); const S2 = f.shape, L2 = f.L, dy = v2.y, dz = v2.z;
    for (let i = cols; i < N; i++) { const o = i * 3; v1.set(P[o] - f.pos.x, P[o + 1] - f.pos.y, P[o + 2] - f.pos.z); if (v1.lengthSq() > L2 * L2 * .4) continue; v1.applyQuaternion(q1).divideScalar(L2); const u = clamp((v1.x + .5) * S2.n, 0, S2.n - 1.001), k = Math.floor(u), w = u - k, bend = S2.top ? 0 : .625 * f.turn * (v1.x - .12) * (v1.x - .12), c = lerp(S2.c[k], S2.c[k + 1], w), h = lerp(S2.h[k], S2.h[k + 1], w) + .006 / L2, t = lerp(S2.w[k], S2.w[k + 1], w) + .006 / L2;
      const y = v1.y - c, z = v1.z + bend, q = y * y / (h * h) + z * z / (t * t) - 1; if (q >= 0) continue; const A = dy * dy / (h * h) + dz * dz / (t * t), B2 = y * dy / (h * h) + z * dz / (t * t), s = (-B2 + Math.sqrt(Math.max(0, B2 * B2 - A * q))) / A; const m = Math.min(s * L2, .05); P[o + 1] -= m; O[o] = lerp(O[o], P[o], .4); O[o + 1] = lerp(O[o + 1], P[o + 1], .7); O[o + 2] = lerp(O[o + 2], P[o + 2], .4); }
  }
  return net;
}
let glow = null; function glowTex() { if (glow) return glow; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.8)'); r.addColorStop(.25, 'rgba(255,255,255,.28)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (glow = new THREE.CanvasTexture(c)); }

// ---------- the shape of a fish, as a row of ovals from tail (-.5) to nose (.5) ----------
const shapes = new Map();
export function fishShape(M) {
  if (shapes.has(M.id)) return shapes.get(M.id); const n = 25, P = M.body.geometry.attributes.position, K = M.body.geometry.attributes.aK, lo = new Array(n).fill(9), hi = new Array(n).fill(-9), w = new Array(n).fill(.004); let mx = .46, my = 0, tip = -9, jaw = 0;
  for (let i = 0; i < P.count; i++) { const k = K ? K.getX(i) : 0; if (k === 1 && K.getY(i) > 0) { jaw = 1; mx = K.getY(i); my = K.getZ(i); } if (k > 1.5) continue; const x = P.getX(i), y = P.getY(i), z = Math.abs(P.getZ(i)), j = clamp(Math.round((x + .5) * (n - 1)), 0, n - 1); lo[j] = Math.min(lo[j], y); hi[j] = Math.max(hi[j], y); w[j] = Math.max(w[j], z); tip = Math.max(tip, x); }
  for (let j = 1; j < n; j++) if (hi[j] < lo[j]) { hi[j] = hi[j - 1]; lo[j] = lo[j - 1]; w[j] = w[j - 1]; } for (let j = n - 2; j >= 0; j--) if (hi[j] < lo[j]) { hi[j] = hi[j + 1]; lo[j] = lo[j + 1]; w[j] = w[j + 1]; }
  let fat = 0, tall = 0; const s = { n: n - 1, c: lo.map((l, j) => (l + hi[j]) / 2), h: lo.map((l, j) => Math.max(.006, (hi[j] - l) / 2)), w, top: M.view === 'top', tip, lip: [Math.min(tip - .008, jaw ? mx + .045 : .47), my] }; for (let j = 0; j < n; j++) { fat = Math.max(fat, w[j]); tall = Math.max(tall, s.h[j]); } s.fat = fat; s.tall = tall; shapes.set(M.id, s); return s;
}

// ---------- the lip grip: a handle with two little jaws ----------
export function createGrip(env) {
  const B = new Build(), steel = fin('#cfd4d8', .22, 1, L.brushed, .05, 3, 30), red = fin('#d8412f', .55, 0, L.eva, .3, 2, 14), black = fin('#1c2024', .7, 0, L.eva, .5, 2, 16);
  B.lathe([[0, .072], [.012, .070], [.0165, .060], [.0150, .030], [.0168, .0], [.0150, -.030], [.0165, -.055], [.012, -.066]], black, 16); B.lathe([[.0172, -.050], [.0182, -.052], [.0182, -.062], [.0168, -.066]], red, 16); B.rod(.0075, .0075, -.150, -.060, steel, 12); B.lathe([[.0075, -.118], [.0125, -.120], [.0125, -.142], [.0085, -.150]], red, 14);
  for (const s of [-1, 1]) B.tube([[s * .004, -.148, 0], [s * .014, -.160, 0], [s * .017, -.176, 0], [s * .010, -.190, 0], [s * .002, -.193, 0]], (t) => .0042 - t * .0012, steel, 7);
  B.tube([[0, .070, 0], [.012, .085, 0], [.004, .104, 0], [-.012, .098, 0], [-.008, .080, 0], [0, .070, 0]], .0022, fin('#d8412f', .8, 0, L.thread, .4), 6);
  const g = new THREE.Group(), m = new THREE.Mesh(B.geometry(), hardMaterial(env)); m.castShadow = true; g.add(m); return { group: g, reach: .182, dispose() { if (g.parent) g.parent.remove(g); m.geometry.dispose(); } };
}

// ---------- a wet blue mat over the side of the boat. pts: [[y, z], ...] from the water up and in ----------
export function createMat(pts, w, env) {
  const cv = new THREE.CatmullRomCurve3(pts.map((p) => new V3(0, p[0], p[1])), false, 'centripetal'), n = 44, m = 14, th = .018, pos = [], nor = [], col = [], sf = [], uv = [], idx = [], c0 = new THREE.Color('#2f7fc4'), c1 = new THREE.Color('#e9f2f6'), T = new V3(), p = new V3();
  for (let i = 0; i <= n; i++) { cv.getPointAt(i / n, p); cv.getTangentAt(i / n, T); const ny = -T.z, nz = T.y; const s = ny < 0 ? -1 : 1; for (let j = 0; j <= m; j++) { const u = j / m * 2 - 1, e = Math.abs(u), lip = smooth(.80, .96, e) * smooth(1.02, .97, e) * .035, x = u * w / 2, wob = Math.sin(i * .5 + u * 3) * .003; pos.push(x, p.y + s * ny * (th + lip + wob), p.z + s * nz * (th + lip + wob)); nor.push(0, s * ny, s * nz); const k = e > .80 ? c1 : c0, d = .9 + .1 * Math.sin(j * 1.9 + i * .4); col.push(k.r * d, k.g * d, k.b * d); sf.push(.16, 0, L.plain, .4); uv.push(u * 2, i / n * 5); if (i && j) { const a = (i - 1) * (m + 1) + j - 1, b = a + m + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } } }
  const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nor, 3)); g.setAttribute('color', F(col, 3)); g.setAttribute('aSurf', F(sf, 4)); g.setAttribute('aUv', F(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const o = new THREE.Mesh(g, hardMaterial(env)), G = new THREE.Group(); o.castShadow = o.receiveShadow = true; G.add(o); return { group: G, curve: cv, th, dispose() { if (G.parent) G.parent.remove(G); g.dispose(); } };
}
