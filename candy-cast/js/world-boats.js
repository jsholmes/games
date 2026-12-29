// Things the angler stands on: plank docks, a sport-fishing boat, a flats skiff, a wooden canoe landing.
import * as THREE from '../lib/three.module.min.js';
import { join, tint, put, tube, lerp, rng, fbm } from './world-kit.js';

const box = (w, h, d, x, y, z, c = [1, 1, 1], o = {}) => { const g = new THREE.BoxGeometry(w, h, d); if (o.uv) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * o.uv[0] + (o.uv[2] || 0), u.getY(i) * o.uv[1] + (o.uv[3] || 0)); } tint(g, ...c); return put(g, x, y, z, o.rx || 0, o.ry || 0, o.rz || 0); };
const cyl = (r0, r1, h, x, y, z, c, seg = 14, o = {}) => put(tint(new THREE.CylinderGeometry(r1, r0, h, seg, o.hs || 1), ...c), x, y, z, o.rx || 0, o.ry || 0, o.rz || 0);

// One board: slightly bent, bevelled, with its own patch of the wood picture. Runs along X, then turned.
export function board(len, wid, th, R, col) {
  const g = new THREE.BoxGeometry(len, th, wid, 6, 2, 4), p = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal, ou = R() * 7, ov = R() * 7, cup = (R() - .4) * .006, bow = (R() - .5) * .008, k = .78 + R() * .4, warm = (R() - .5) * .1, C = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const e = Math.abs(z) / (wid / 2), ex = Math.abs(x) / (len / 2); if (n.getY(i) > .5) { u.setXY(i, x / 1.6 + ou, z / 1.1 + ov); } else if (Math.abs(n.getZ(i)) > .5) u.setXY(i, x / 1.6 + ou, y / 1.1 + ov + .3); else u.setXY(i, y / 1.1 + ou, z / 1.1 + ov);
    if (y > 0 && (e > .95 || ex > .995)) { y -= th * .16; } y += cup * (1 - e * e) * 2 + bow * Math.sin(x / len * 3.14 + ou); if (e > .95) z += (fbm(x * 3 + ou * 9, ov, 2) - .5) * .008; p.setXYZ(i, x, y, z); const sh = (y < 0 ? .45 : 1) * k; C[i * 3] = col[0] * sh * (1 + warm); C[i * 3 + 1] = col[1] * sh; C[i * 3 + 2] = col[2] * sh * (1 - warm); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
// A round post with a cracked top. Runs from y0 to y1
export function post(x, z, r, y0, y1, R, lean = .02) {
  const h = y1 - y0, g = new THREE.CylinderGeometry(r * .94, r, h, 18, 5), p = g.attributes.position, u = g.attributes.uv, C = new Float32Array(p.count * 3), n = g.attributes.normal, k = .75 + R() * .3, o = R() * 9;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + h / 2 + y0, a = Math.atan2(p.getZ(i), p.getX(i)); if (Math.abs(n.getY(i)) < .5) { const w = 1 + (fbm(a * 1.5 + o, y * .7, 3) - .5) * .16; p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); u.setXY(i, y / 1.6 + o, a / 6.283 * .6 + o); } else u.setXY(i, p.getX(i) / 1.1 + o, p.getZ(i) / 1.1); 
    let s = k; const wet = y < .16 + .05 * Math.sin(a * 3); if (wet) s *= .42; const alg = Math.max(0, 1 - Math.abs(y - .02) / .13); C[i * 3] = s * lerp(1, .55, alg); C[i * 3 + 1] = s * lerp(.98, .72, alg); C[i * 3 + 2] = s * lerp(.95, .34, alg); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return put(g, x, (y0 + y1) / 2, z, (R() - .5) * lean, R() * 6, (R() - .5) * lean);
}

// A plank dock running out from behind the camera to z = end. Boards lie across it.
export function dock(ctx, o = {}) {
  const { kit, deck } = ctx, R = rng(o.seed || 21), y = ctx.standY, W = o.w || 2.1, z1 = o.end ?? -1.15, z0 = o.start ?? 7, L = [], B = o.board || .145, th = .042, col = o.col || [1, 1, 1];
  for (let z = z1; z < z0; z += B + .008 + R() * .006) { const g = board(W + R() * .05, B, th, R, col); L.push(put(g, (R() - .5) * .03, y - th / 2 + (R() - .5) * .004, z + B / 2, 0, (R() - .5) * .008, 0)); }
  // beams under the boards
  for (const x of [-W / 2 + .12, W / 2 - .12]) L.push(put(board(z0 - z1 - .1, .07, .2, R, [.62, .58, .54]), x, y - th - .1, (z0 + z1) / 2, 0, Math.PI / 2, 0));
  L.push(put(board(W - .04, .07, .2, R, [.7, .66, .6]), 0, y - th - .1, z1 + .04));
  const ph = o.posts ?? .55; for (let z = z1 + .02, i = 0; z < z0; z += 2.35, i++) for (const s of [-1, 1]) L.push(post(s * (W / 2 + .075), z + (R() - .5) * .06, .085 + R() * .015, ctx.floorY > -8 ? Math.max(ctx.floorY, -2.2) : -2.2, y + (i === 0 ? ph : ph * (.55 + R() * .3)), R));
  const wood = kit.surf('wood', { roughness: .84, normalScale: new THREE.Vector2(.7, .7) }); kit.mesh(deck, join(L), wood, { cast: true });
  // nail heads
  const N = []; for (let z = z1; z < 4; z += B + .011) for (const s of [-1, 1]) for (const q of [.3, .7]) N.push({ x: s * (W / 2 - .12) + (R() - .5) * .02, y: y + .001, z: z + B * q, s: 1 });
  kit.many(deck, new THREE.CylinderGeometry(.0055, .0055, .004, 5), kit.mat({ color: 0x3a2c24, roughness: .7, metalness: .6 }), N, { recv: false, noMirror: true });
  return wood;
}
export function rope(kit, parent, pts, r = .014, col = [.62, .52, .36]) { // a twisted rope
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = Math.max(24, c.getLength() * 34 | 0), P = c.getSpacedPoints(Math.min(n, 220)), L = [];
  for (let s = 0; s < 3; s++) L.push(tube(P.map((p, i) => { const a = i * .85 + s * 2.094; return [p.x + Math.cos(a) * r * .5, p.y + Math.sin(a) * r * .5, p.z + Math.sin(a * 1.0) * r * .2, r * .62]; }), 5, col)); return kit.mesh(parent, join(L), kit.mat({ vertexColors: true, roughness: .95 }), { cast: true });
}

// Sweep a side-on outline round a path, like a baker's icing bag. path [[x,z]], prof [[out,y,colour]] with null for a sharp corner
function sweep(path, prof) {
  const runs = [[]]; for (const p of prof) p ? runs[runs.length - 1].push(p) : runs.push([]); const n = path.length, L = [];
  const nor = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; });
  for (const r of runs) { const m = r.length, P = [], C = [], U = [], I = []; let len = 0; for (let i = 0; i < n; i++) { if (i) len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); for (let j = 0; j < m; j++) { const q = r[j], sheer = path[i][2] || 0; P.push(path[i][0] + nor[i][0] * q[0], q[1] + (q[1] > .15 ? sheer : 0), path[i][1] + nor[i][1] * q[0]); C.push(...q[2]); U.push(len, j / (m - 1)); if (i && j) { const a = (i - 1) * m + j - 1, b = a + 1, c = a + m, d = c + 1; I.push(a, c, b, b, c, d); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); L.push(g); }
  return join(L);
}
const round = (cx, cy, r, a0, a1, n, c) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, c]; });

// The back of a boat: the angler stands in the cockpit at the rail. style: { hull, rail, inside, deck:'teak'|'grip', w, wallH, stripe }
export function cockpit(ctx, s = {}) {
  const { kit, deck } = ctx, y = ctx.standY, w = s.w || 1.5, H = s.wall ?? .62, z1 = s.front ?? -.62, z0 = 6.5, rad = s.corner || .42, T = y + H, path = [];
  for (let z = z0; z > z1 + rad; z -= .45) path.push([-w, z]); for (let i = 0; i <= 9; i++) { const a = i / 9 * Math.PI / 2; path.push([-w + rad - Math.cos(a) * rad, z1 + rad - Math.sin(a) * rad]); } for (let i = 1; i < 6; i++) path.push([lerp(-w + rad, w - rad, i / 6), z1]); for (let i = 9; i >= 0; i--) { const a = i / 9 * Math.PI / 2; path.push([w - rad + Math.cos(a) * rad, z1 + rad - Math.sin(a) * rad]); } for (let z = z1 + rad + .1; z < z0; z += .45) path.push([w, z]);
  // path goes left side forward, across, right side back. 'out' positive = away from the boat? check sign below
  const h = s.hull || [.93, .94, .95], r = s.rail || [.95, .95, .95], i = s.inside || [.86, .87, .88], c2 = s.cushion || null, O = -1;
  const P = [[O * -.02, y - .03, i], [O * -.02, y + .05, i], null, [O * -.02, y + .05, i], [O * .0, y + .10, i], [O * .02, T - .16, i], null, ...(c2 ? round(O * .0, T - .13, .055, O * -1.57 + (O < 0 ? 3.14 : 0), O * -1.57 + (O < 0 ? 3.14 : 0) + 3.14, 8, c2) : [[O * .02, T - .16, i], [O * .02, T - .06, i]]), null,
    [O * .02, T - .05, r], ...round(O * .0, T - .022, .022, 0, Math.PI / 2, 4, r).map((q) => [q[0], q[1], q[2]]), [O * .10, T + .004, r], [O * .20, T, r], ...round(O * .24, T - .03, .03, Math.PI / 2, Math.PI, 4, r), null,
    [O * .27, T - .03, s.rub || [.12, .12, .13]], [O * .295, T - .05, s.rub || [.12, .12, .13]], [O * .295, T - .085, s.rub || [.12, .12, .13]], [O * .27, T - .105, s.rub || [.12, .12, .13]], null, [O * .268, T - .10, h], [O * .25, T - .3, h], ...(s.stripe ? [[O * .245, T - .32, h], null, [O * .245, T - .32, s.stripe], [O * .235, T - .40, s.stripe], null, [O * .235, T - .40, h]] : []), [O * .19, .35, h], [O * .14, .12, h], null, [O * .14, .12, s.boot || [.10, .13, .2]], [O * .06, -.6, s.boot || [.10, .13, .2]], [O * -.05, -2.2, s.boot || [.10, .13, .2]]];
  const gel = kit.mat({ vertexColors: true, roughness: s.gloss ?? .22, side: THREE.DoubleSide, envMapIntensity: 1 });
  kit.mesh(deck, sweep(path, P), gel, { cast: true });
  // floor
  const f = new THREE.PlaneGeometry(w * 2 + .04, z0 - z1, 1, 1); put(f, 0, y, (z0 + z1) / 2, -Math.PI / 2); const fu = f.attributes.uv; if (s.deck !== 'grip') { for (let k = 0; k < fu.count; k++) fu.setXY(k, fu.getY(k) * (z0 - z1) / 1.6, fu.getX(k) * w * 2 / .56); kit.mesh(deck, f, kit.surf('teak', { roughness: .7, vertexColors: false })); }
  else { for (let k = 0; k < fu.count; k++) fu.setXY(k, fu.getX(k) * w * 2 / .4, fu.getY(k) * (z0 - z1) / .4); const t = ctx.kit.canvas(256, 256, (g, W2) => { g.fillStyle = '#c9ccca'; g.fillRect(0, 0, W2, W2); for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) { const x = a * 16 + (b % 2) * 8, yy = b * 16, q = g.createLinearGradient(x, yy, x + 10, yy + 10); q.addColorStop(0, '#e4e6e4'); q.addColorStop(1, '#a4a8a8'); g.fillStyle = q; g.beginPath(); g.moveTo(x + 6, yy); g.lineTo(x + 12, yy + 6); g.lineTo(x + 6, yy + 12); g.lineTo(x, yy + 6); g.fill(); } }, { wrap: true }); kit.mesh(deck, f, kit.mat({ map: t, roughness: .75, color: s.floorC || 0xffffff })); }
  // fittings: rod holders, cleats, a hatch line
  const M = [], st = [.86, .87, .88], bk = [.05, .05, .055]; const steel = kit.mat({ vertexColors: true, roughness: .18, metalness: 1 }), rub = kit.mat({ vertexColors: true, roughness: .6 }), K = [];
  for (const sx of [-1, 1]) { for (const z of [.35, 1.7]) { const x = sx * (w + .13); M.push(put(tint(new THREE.TorusGeometry(.031, .009, 8, 22), ...st), x, T + .008, z, Math.PI / 2, 0, 0, [1, 1.25, 1])); K.push(put(tint(new THREE.CircleGeometry(.028, 18), ...bk), x, T + .006, z, -Math.PI / 2, 0, 0, [1, 1.2, 1])); } 
    const cx = sx * (w - .55), cz = z1 - .13; for (const q of [-.045, .045]) M.push(cyl(.011, .009, .04, cx + q, T + .02, cz, st)); M.push(put(tint(new THREE.CapsuleGeometry(.0115, .17, 5, 10), ...st), cx, T + .043, cz, 0, 0, Math.PI / 2)); }
  kit.mesh(deck, join(M), steel, { cast: true }); kit.mesh(deck, join(K), rub);
  if (s.lamp) { const L = []; const p = s.lamp; L.push(tube([[p[0], T, p[2], .017], [p[0], p[1] + .1, p[2], .015], [p[0] * .97, p[1] + .19, p[2] - .08, .013], [p[0] * .93, p[1] + .18, p[2] - .2, .013]], 8, st)); kit.mesh(deck, join(L), steel); const b = kit.mat({ color: 0x111111, emissive: new THREE.Color(9, 6.4, 3.6) }); kit.mesh(deck, put(new THREE.SphereGeometry(.05, 16, 10), p[0] * .93, p[1] + .13, p[2] - .2), b, { recv: false }); kit.mesh(deck, put(new THREE.CylinderGeometry(.03, .085, .06, 18, 1, true), p[0] * .93, p[1] + .17, p[2] - .2), kit.mat({ color: 0x20242a, roughness: .4, side: THREE.DoubleSide })); }
  return { T, steel };
}

// A low flat skiff for shallow water: the angler stands up front on the casting deck.
export function skiff(ctx, s = {}) {
  const { kit, deck } = ctx, y = ctx.standY, c = s.top || [.90, .92, .91], h = s.hull || [.62, .78, .80], tip = -2.05, w = .98, P = [], n = 40, half = (z) => { const t = Math.min(1, Math.max(0, (z - tip) / 2.7)); return w * Math.pow(Math.sin(t * Math.PI / 2), .62); };
  const path = []; for (let i = 0; i <= n; i++) { const t = 1 - i / n, z = lerp(tip, 6.5, t * t * .55 + t * .45); path.push([-half(z), z]); } for (let i = 1; i <= n; i++) { const t = i / n, z = lerp(tip, 6.5, t * t * .55 + t * .45); path.push([half(z), z]); }
  const O = -1, rb = [.08, .09, .10]; kit.mesh(deck, sweep(path, [[O * -.09, y - .002, c], [O * -.03, y + .004, c], [O * .0, y + .002, c], ...round(O * .005, y - .02, .022, Math.PI / 2, Math.PI, 4, c), null, [O * .028, y - .02, rb], [O * .045, y - .035, rb], [O * .045, y - .06, rb], [O * .025, y - .075, rb], null, [O * .024, y - .07, h], [O * .0, y - .2, h], [O * -.05, .06, h], [O * -.10, -.25, h], [O * -.16, -.8, h]]), kit.mat({ vertexColors: true, roughness: .2, side: THREE.DoubleSide }), { cast: true });
  // the gritty deck
  const sh = new THREE.Shape(); path.forEach((p, i) => { const k = p[0] * .955, z = Math.max(p[1], tip + .1); i ? sh.lineTo(k, -z) : sh.moveTo(k, -z); }); const g = new THREE.ShapeGeometry(sh, 1); put(g, 0, y + .0025, 0, -Math.PI / 2); const pos = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, pos.getX(i) / .22, pos.getZ(i) / .22);
  const t = kit.canvas(256, 256, (q, S) => { q.fillStyle = '#b9bfbd'; q.fillRect(0, 0, S, S); const R = rng(3); for (let i = 0; i < 9000; i++) { const v = 150 + R() * 100 | 0; q.fillStyle = `rgba(${v},${v + 4},${v + 3},.55)`; q.fillRect(R() * S, R() * S, 1.5, 1.5); } }, { wrap: true }); kit.mesh(deck, g, kit.mat({ map: t, roughness: .85 }));
  // hatch, cleat
  const L = [], st = [.86, .87, .88]; const lid = new THREE.Shape(), r = .06, a = .36, b = .26; lid.absarc(a - r, b - r, r, 0, Math.PI / 2); lid.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); lid.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); lid.absarc(a - r, -b + r, r, Math.PI * 1.5, Math.PI * 2);
  const lg = new THREE.ExtrudeGeometry(lid, { depth: .008, bevelEnabled: true, bevelSize: .005, bevelThickness: .004, bevelSegments: 2, curveSegments: 6 }); for (const z of [.95, 1.75]) kit.mesh(deck, put(tint(lg.clone(), .84, .86, .85), 0, y + .001, z, -Math.PI / 2), kit.mat({ vertexColors: true, roughness: .5 })); lg.dispose();
  L.push(put(tint(new THREE.CapsuleGeometry(.010, .15, 5, 10), ...st), 0, y + .042, tip + .42, 0, Math.PI / 2, Math.PI / 2)); for (const q of [-.035, .035]) L.push(cyl(.010, .009, .04, 0, y + .02, tip + .42 + q, st)); L.push(put(tint(new THREE.TorusGeometry(.03, .006, 8, 18), ...st), .14, y + .012, .95, Math.PI / 2)); L.push(put(tint(new THREE.TorusGeometry(.03, .006, 8, 18), ...st), .14, y + .012, 1.75, Math.PI / 2));
  kit.mesh(deck, join(L), kit.mat({ vertexColors: true, roughness: .18, metalness: 1 }), { cast: true });
}
export { box, cyl, sweep };
