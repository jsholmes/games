// Your boat, in any place in the world.
// A place is built for somebody on a dock, a beach or a river bank. To put a boat there instead, this file
//   1. builds the boat and measures it (how wide, how long, where the rail is, where the camera would bump into it),
//   2. leaves the dock away and gently stretches the ground near your feet, so the shore ends up behind the boat
//      with deep enough water all round it. The far view stays just as it was,
//   3. keeps reeds, rocks and waves out of the boat.
// world3d.js calls these in setSpot. The boats themselves are in boats-small.js, boats-motor.js and boats-world.js.
import * as THREE from '../lib/three.module.min.js';
import * as SMALL from './boats-small.js';
import * as MOTOR from './boats-motor.js';
import * as WORLD from './boats-world.js';

export const BUILD = Object.assign({}, SMALL.BOATS_A, MOTOR.BOATS_B, WORLD.BOATS_C);
export const INFO = Object.assign({}, SMALL.INFO_A, MOTOR.INFO_B, WORLD.INFO_C);
const V3 = THREE.Vector3, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), PROF = 24;

// ---------- the boat ----------
// Build it into group `deck` and measure it. Gives back everything the rest of the game wants to know.
export function buildBoat(id, ctx, o) {
  const info = INFO[id] || {}, standY = info.standY ?? .5, c = Object.assign({}, ctx, { standY }), made = BUILD[id](c, o) || {};
  const b = Object.assign({ id, bob: { heave: .9, tip: .8 }, stand: 'ledge' }, info, made); b.standY = made.standY ?? standY; b.lamp = made.lamp && Math.hypot(made.lamp[0], made.lamp[1] - b.standY - 1.3, made.lamp[2]) < 6.6 ? made.lamp : null; // (a light at the top of a mast is too far away to fish by)
  return Object.assign(b, measure(ctx.deck, b.standY));
}
// Walk over every triangle in small steps, like drawing it with dots, and note where the dots are.
function measure(deck, standY) {
  deck.updateMatrixWorld(true); const inv = deck.matrixWorld.clone().invert(), m = new THREE.Matrix4(), T = [], a = new V3(), box = new THREE.Box3();
  deck.traverse((o) => { if (!o.isMesh || !o.geometry.attributes.position || o.userData.lid) return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = o.isInstancedMesh ? o.count : 1; if (n > 60) return; for (let q = 0; q < n; q++) { m.multiplyMatrices(inv, o.matrixWorld); if (o.isInstancedMesh) { const im = new THREE.Matrix4(); o.getMatrixAt(q, im); m.multiply(im); } const P = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).applyMatrix4(m); P[i * 3] = a.x; P[i * 3 + 1] = a.y; P[i * 3 + 2] = a.z; box.expandByPoint(a); } T.push([P, ix ? ix.array : null, ix ? ix.count : p.count]); } });
  if (box.isEmpty()) box.set(new V3(-.5, 0, -1), new V3(.5, 1, 1));
  const S = .2, x0 = box.min.x - S, z0 = box.min.z - S, nx = Math.ceil((box.max.x - x0) / S) + 2, nz = Math.ceil((box.max.z - z0) / S) + 2, ny = Math.ceil((Math.max(1, box.max.y) + S) / S) + 1, vox = new Uint8Array(nx * ny * nz); // boxes with something in them, for the camera
  const DX = .05, DZ = .1, w = Math.max(-box.min.x, box.max.x), mx = Math.ceil(w / DX) + 2, gz = Math.ceil((box.max.z - box.min.z) / DZ) + 1, W = mx * 2 + 1, floor = new Float32Array(W * gz).fill(-9), high = new Float32Array(W * gz).fill(-9), cuts = [], dots = [];
  const dot = (x, y, z) => { if (y > 0) vox[((y / S) | 0) * nx * nz + (((z - z0) / S) | 0) * nx + (((x - x0) / S) | 0)] = 1; const i = Math.round(x / DX) + mx, j = Math.min(gz - 1, Math.round((z - box.min.z) / DZ)), k = j * W + i; if (y < standY + .72 && y > -.7) { if (y > high[k]) high[k] = y; } if (y > -.35 && y < .62) dots.push(i, j, y); };
  for (const [P, I, n] of T) for (let t = 0; t < n; t += 3) { const i = (I ? I[t] : t) * 3, j = (I ? I[t + 1] : t + 1) * 3, k = (I ? I[t + 2] : t + 2) * 3, ax = P[i], ay = P[i + 1], az = P[i + 2], ux = P[j] - ax, uy = P[j + 1] - ay, uz = P[j + 2] - az, vx = P[k] - ax, vy = P[k + 1] - ay, vz = P[k + 2] - az, l = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)), q = Math.min(160, Math.ceil(l / .055));
    for (let e = 0; e <= q; e++) for (let f = 0; f <= q - e; f++) dot(ax + (ux * e + vx * f) / q, ay + (uy * e + vy * f) / q, az + (uz * e + vz * f) / q); }
  // half width of the hull at a height, for each 10 cm along the boat. A pole or an outrigger beside it does not count
  const outline = (y, th = .035) => { const L = new Float32Array(gz), R = new Float32Array(gz), hit = new Uint8Array(W * gz); for (let d = 0; d < dots.length; d += 3) if (Math.abs(dots[d + 2] - y) < th) hit[dots[d + 1] * W + dots[d]] = 1;
    for (let j = 0; j < gz; j++) for (const s of [-1, 1]) { let out = 0, gap = 0; for (let i = 0; i <= mx; i++) { const k = j * W + mx + s * i; if (hit[k]) out = i * DX + DX * .4; gap = high[k] < -.6 ? gap + 1 : 0; if (gap > 3 && (out > 0 || i * DX > .5)) break; } (s < 0 ? L : R)[j] = out; }
    return [L, R].map((A) => A.map((v, j) => { const q = []; for (let d = -3; d <= 3; d++) q.push(A[clamp(j + d, 0, gz - 1)]); q.sort((x, y2) => x - y2); return j < 1 || j > gz - 2 ? Math.min(v, q[4]) : clamp(v, q[2], q[4]); })); };
  const [wl, wr] = outline(.05), at = (j) => box.min.z + j * DZ; let j0 = 0, j1 = gz - 1; while (j0 < gz - 1 && wl[j0] + wr[j0] < .06) j0++; while (j1 > j0 && wl[j1] + wr[j1] < .06) j1--;
  if (j1 - j0 < 5) { j0 = 0; j1 = gz - 1; } // it hovers, or barely touches the water
  const front = at(j0), back = at(j1); let half = 0; const prof = new Float32Array(PROF); for (let i = 0; i < PROF; i++) { const j = Math.round(j0 + (j1 - j0) * i / (PROF - 1)); prof[i] = Math.max(wl[j], wr[j]); half = Math.max(half, prof[i]); }
  // the same at the height of your boots: bow and stern often hang out over the water
  const [dl, dr] = outline(clamp(standY - .03, .12, .6), .07); let k0 = 0, k1 = gz - 1; while (k0 < gz - 1 && dl[k0] + dr[k0] < .06) k0++; while (k1 > k0 && dl[k1] + dr[k1] < .06) k1--; if (k1 - k0 < 5) { k0 = j0; k1 = j1; }
  const deckLine = { front: at(k0), back: at(k1), prof: new Float32Array(PROF) }; for (let i = 0; i < PROF; i++) { const j = Math.round(k0 + (k1 - k0) * i / (PROF - 1)); deckLine.prof[i] = Math.max(dl[j], dr[j]); }
  // is the inside of the boat lower than the waves? Then it needs a lid that keeps the water out
  const fl = []; let rails = []; for (let j = j0 + 2; j < j1 - 1; j++) { const r = Math.max(wl[j], wr[j]); if (r < .12) continue; let top = -9; for (let i = Math.max(0, mx - Math.round(wl[j] / DX) - 4); i <= Math.min(W - 1, mx + Math.round(wr[j] / DX) + 4); i++) { const v = high[j * W + i]; if (Math.abs(i - mx) * DX < r * .7) { if (v > -.6) fl.push(v); } else top = Math.max(top, v); } rails.push(top); }
  fl.sort((p, q) => p - q); rails.sort((p, q) => p - q); const low = fl.length ? fl[fl.length * .06 | 0] : 1, rail = rails.length ? rails[rails.length * .15 | 0] : 0; let lid = null;
  if (Math.min(low, standY) < .34) { const y = clamp(Math.min(rail - .04, standY + .30), Math.max(.06, Math.min(low, standY) + .015), .55), [a1, b1] = outline(y), [a2, b2] = outline(y * .5 + .02), P = [], I = []; let n = 0, run = 0; for (let j = 0; j < gz; j++) { const l = a1[j] || Math.min(a2[j], .9 * (a1[j - 1] || 9)), r = b1[j] || Math.min(b2[j], .9 * (b1[j - 1] || 9)); if (l + r < .04) { run = 0; continue; } P.push(-l, y, at(j), r, y, at(j)); if (run) I.push(n - 2, n, n - 1, n - 1, n, n + 1); n += 2; run = 1; }
    if (I.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); lid = { g, y }; } }
  return { box, front: front, back, half, prof, deckLine, lid, low, vox: { S, x0, z0, nx, ny, nz, v: vox } };
}
// The lid: nobody can see it, but water behind it is not drawn.
export function addLid(b, deck, junk) {
  if (!b.lid) return; const m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, side: THREE.FrontSide }); junk.push(m); const q = new THREE.Mesh(b.lid.g, m); q.renderOrder = 2; q.userData.lid = true; q.castShadow = q.receiveShadow = false; q.frustumCulled = false; deck.add(q);
}

// ---------- room for the boat ----------
// Decide how far the shore must move: from z = `a` on, the ground stretches, and past `b` everything has moved `D` metres back.
export function makeRoom(boat, floorFn, above) {
  const need = .85, w = boat.half + .7, end = Math.max(boat.back + 3.2, boat.deckLine.back + 1.8, 4.7); let z = -10;
  if (floorFn) for (; z < end; z += .5) { let hi = -99; for (const k of [-1, -.5, 0, .5, 1]) hi = Math.max(hi, floorFn(k * w, z)); if (hi > -need) break; } else z = end;
  // ice, rocks and sand that stick out of the water count too
  const v = new V3(); for (const g of above) g.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position || !o.geometry.attributes.wm) return; const p = o.geometry.attributes.position; o.updateMatrixWorld(true); for (let i = 0; i < p.count; i++) { if (p.getZ(i) > z + 1 && o.matrixWorld.elements[14] === 0) continue; v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.y > -.45 && v.z > -9 && v.z - .6 < z && Math.abs(v.x) < w + 1) z = v.z - .6; } });
  const D = Math.max(0, end - z); return room(D, z);
}
function room(D, b) {
  const a = b - 12, s = (z) => { const t = clamp((z - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  return { D, a, b, go: (z) => z + D * s(z), slope: (z) => { const t = clamp((z - a) / (b - a), 0, 1); return 1 + D * 6 * t * (1 - t) / (b - a); },
    back(z) { if (z <= a || !D) return z; if (z >= b + D) return z - D; let l = a, h = b; for (let i = 0; i < 14; i++) { const m = (l + h) / 2; if (m + D * s(m) < z) l = m; else h = m; } return (l + h) / 2; } };
}
// Move the whole place. groups: above, under, both. Things keep their shape; only the ground is stretched.
export function moveShore(r, groups, kit) {
  if (!r.D) return; const box = new THREE.Box3(), v = new V3(), m = new THREE.Matrix4(), seen = new Map(), todo = [];
  for (const g of groups) { g.updateMatrixWorld(true); g.traverse((o) => { if (o.isMesh && o.geometry.attributes.position) { todo.push(o); seen.set(o.geometry, (seen.get(o.geometry) || 0) + 1); } }); }
  const slide = (o, d) => { const e = m.copy(o.parent.matrixWorld).invert().elements; o.position.add(v.set(e[8] * d, e[9] * d, e[10] * d)); o.updateMatrix(); };
  for (const o of todo) {
    const g = o.geometry, p = g.attributes.position; if (o.isInstancedMesh) { const e = o.matrixWorld.elements, A = o.instanceMatrix.array, plain = e[0] === 1 && e[5] === 1 && e[10] === 1; if (!plain) { v.setFromMatrixPosition(o.matrixWorld); slide(o, r.go(v.z) - v.z); continue; } for (let i = 0; i < o.instanceMatrix.count; i++) A[i * 16 + 14] = r.go(A[i * 16 + 14] + e[14]) - e[14]; o.instanceMatrix.needsUpdate = true; for (const h of kit.herd) if (h.m === o) h.all.set(A.subarray(0, h.all.length)); continue; }
    if (g.isInstancedBufferGeometry) { const a = g.attributes.a0; if (a && a.itemSize >= 3) { for (let i = 0; i < a.count; i++) a.array[i * a.itemSize + 2] = r.go(a.array[i * a.itemSize + 2]); a.needsUpdate = true; } continue; }
    if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox).applyMatrix4(o.matrixWorld); if (box.max.z < r.a) continue;
    const mid = (box.min.z + box.max.z) / 2; if (o.material && !o.material.isShaderMaterial && (seen.get(g) > 1 || (!g.attributes.wm && box.max.z - box.min.z < 8))) { slide(o, r.go(mid) - mid); continue; }
    // stretched dot by dot (tree pictures four dots at a time, so they stay flat and straight)
    const P = p.array, N = g.attributes.normal && g.attributes.normal.array, e = o.matrixWorld.elements, idn = e[0] === 1 && e[5] === 1 && e[10] === 1 && !e[12] && !e[13] && !e[14];
    if (g.attributes.dv) { for (let i = 0; i + 11 < P.length; i += 12) { const z = (P[i + 2] + P[i + 5]) / 2, d = r.go(z) - z; for (let j = 2; j < 12; j += 3) P[i + j] += d; } }
    else if (idn) for (let i = 0; i < P.length; i += 3) { const z = P[i + 2]; if (z <= r.a) continue; P[i + 2] = r.go(z); if (N) { const q = N[i + 2] / r.slope(z), l = Math.hypot(N[i], N[i + 1], q) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] = q / l; } }
    else { m.copy(o.matrixWorld).invert(); for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(o.matrixWorld); if (v.z <= r.a) continue; v.z = r.go(v.z); v.applyMatrix4(m); P[i] = v.x; P[i + 1] = v.y; P[i + 2] = v.z; } }
    p.needsUpdate = true; if (N) g.attributes.normal.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
  }
  kit.cx = 1e9;
}
// The map that tells the water where to flow and foam is a picture, so its rows are moved in the same way.
export function moveMap(r, tex, rect) {
  const im = tex.image, n = im.height, w = im.width * 4, old = im.data.slice(), z1 = rect[1] + rect[3], d2 = rect[3] + r.D; if (!im.data || !r.D) return;
  for (let j = 0; j < n; j++) { const z = r.back(z1 + r.D - (j + .5) / n * d2), k = clamp((z1 - z) / rect[3] * n - .5, 0, n - 1), a = Math.floor(k), b = Math.min(n - 1, a + 1), f = k - a; for (let i = 0; i < w; i++) im.data[j * w + i] = old[a * w + i] * (1 - f) + old[b * w + i] * f; }
  tex.needsUpdate = true;
}
// How far inside the boat (minus) or away from it (plus) a spot on the water is.
export function wide(b, z) { return -gap(b.deckLine, 0, z); }
export function gap(b, x, z) { const t = clamp((z - b.front) / Math.max(.1, b.back - b.front), 0, 1) * (PROF - 1), i = Math.floor(t), f = t - i, h = b.prof[i] * (1 - f) + b.prof[Math.min(PROF - 1, i + 1)] * f, dx = Math.abs(x) - h, dz = Math.max(b.front - z, z - b.back); return dz > 0 ? Math.hypot(Math.max(dx, 0), dz) : dx; }
const near = (b, x, z) => Math.min(gap(b, x, z), gap(b.deckLine, x, z));
// Nothing may poke through the boat: hide reeds, rocks and posts there, and dig the ground a little deeper.
// Also hide things that sat on the dock, now that there is no dock (they would hang in the air).
export function clearHull(b, r, groups, floorAt, kit) {
  const v = new V3(); for (const g of groups) g.traverse((o) => { if (!o.isMesh || !o.geometry.attributes.position) return; const q = o.geometry, p = q.attributes.position;
    if (o.isInstancedMesh) { const A = o.instanceMatrix.array, ox = o.matrixWorld.elements[12], oz = o.matrixWorld.elements[14]; if (!q.boundingBox) q.computeBoundingBox(); const B = q.boundingBox, wide = Math.max(-B.min.x, B.max.x, -B.min.z, B.max.z); let n = 0;
      for (let i = 0; i < o.instanceMatrix.count; i++) { const k = i * 16, x = A[k + 12] + ox, z = A[k + 14] + oz, y = A[k + 13]; if (z > b.back + 14 || z < -8 || Math.abs(x) > 20) continue; const s = Math.hypot(A[k], A[k + 1], A[k + 2]), sy = Math.hypot(A[k + 4], A[k + 5], A[k + 6]), top = y + B.max.y * sy, low = y + B.min.y * sy;
        const hit = top > -.55 && low < 3 && near(b, x, z) < .12 + Math.min(2.2, wide * s * .8), lost = g.name === 'above' && low > .22 && low < 3.4 && top < 6 && wide * s < 2 && floorAt(x, z) < -.4 && r.back(z) > -2.5 && !o.material.isShaderMaterial; if (hit || lost) { for (let j = 0; j < 11; j++) A[k + j] = 0; A[k + 13] = -50; n++; } }
      if (n) { o.instanceMatrix.needsUpdate = true; for (const h of kit.herd) if (h.m === o) h.all.set(A.subarray(0, h.all.length)); } return; }
    if (q.isInstancedBufferGeometry || (o.material && o.material.isShaderMaterial)) return; if (!q.boundingSphere) q.computeBoundingSphere(); v.copy(q.boundingSphere.center).applyMatrix4(o.matrixWorld); if (v.length() - q.boundingSphere.radius * Math.max(o.scale.x, o.scale.z) > b.back + 4) return;
    let n = 0; const e = o.matrixWorld.elements, idn = e[0] === 1 && !e[12] && !e[13] && !e[14], P = p.array; if (idn) { for (let i = 0; i < P.length; i += 3) if (P[i + 1] > -.9 && P[i + 1] < 3 && near(b, P[i], P[i + 2]) < .5) { P[i + 1] = q.attributes.wm ? Math.min(P[i + 1], -.95) : -60; n++; } if (n) { p.needsUpdate = true; } }
    else { v.setFromMatrixPosition(o.matrixWorld); const size = q.boundingSphere.radius * Math.max(o.scale.x, o.scale.z); if (size < 9 && near(b, v.x, v.z) < size * .75 && v.y > -1.2 - size * .5) o.visible = false; } });
}

// ---------- the camera ----------
// Is a point in the air inside the boat's cabin, motor or mast?
export function inBoat(b, x, y, z) { const q = b.vox, i = Math.floor((x - q.x0) / q.S), j = Math.floor(y / q.S), k = Math.floor((z - q.z0) / q.S); return i >= 0 && j >= 0 && k >= 0 && i < q.nx && j < q.ny && k < q.nz && !!q.v[j * q.nx * q.nz + k * q.nx + i]; }
function free(b, x, y, z) { const r = .17; return !(inBoat(b, x, y, z) || inBoat(b, x + r, y, z) || inBoat(b, x - r, y, z) || inBoat(b, x, y + r, z) || inBoat(b, x, y - r, z) || inBoat(b, x, y, z + r) || inBoat(b, x, y, z - r)); }
// How much of the boat is in the way between the eye and what it looks at
function blocked(b, ex, ey, ez, tx, ty, tz) { const l = Math.hypot(tx - ex, ty - ey, tz - ez), n = Math.ceil(l / .16); let c = 0; for (let i = 1; i < n * .82; i++) { const t = i / n; if (inBoat(b, ex + (tx - ex) * t, ey + (ty - ey) * t, ez + (tz - ez) * t)) c++; } return c; }
// Move `eye` until it sees `see` without a cabin, a motor or a canopy in between. Only the wish is moved, so the picture glides.
const TRY = [[1, 0], [.86, 0], [1, .35], [.72, 0], [.86, .5], [1, .8], [.6, .1], [.6, .6], [.48, .1], [.4, .3]];
export function clearEye(b, eye, see, sway = 0, onlyFree = false) { // onlyFree: it is fine to have the boat's side in the picture
  if (!b) return eye; const x = eye.x, y = eye.y - sway, z = eye.z, tx = see.x, ty = see.y - sway, tz = see.z; let best = 1e9, bi = 0;
  for (let i = 0; i < TRY.length; i++) { const [k, up] = TRY[i], ex = tx + (x - tx) * k, ey = ty + (y - ty) * k + up, ez = tz + (z - tz) * k; if (!free(b, ex, ey, ez)) continue; const c = onlyFree ? 0 : blocked(b, ex, ey, ez, tx, ty, tz), s = c <= 1 ? i * .01 : c + i * .1; if (s < best) { best = s; bi = i; if (c <= 1) break; } }
  if (bi || best > 1e8) { const [k, up] = TRY[best > 1e8 ? TRY.length - 1 : bi]; eye.set(tx + (x - tx) * k, ty + (y - ty) * k + up + sway, tz + (z - tz) * k); } return eye;
}
