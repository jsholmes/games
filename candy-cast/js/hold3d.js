// Holding a fish like you mean it.
// Every fish is a different size and shape, so there is no ready-made hand that fits them all.
// Instead we measure the fish where each hand goes, then bend the fingers round exactly that shape:
//  - little fish sit in two cupped hands
//  - middle fish get one hand under the tummy and one round the thin bit in front of the tail
//  - long or heavy fish get both hands underneath
import * as THREE from '../lib/three.module.min.js';
import { clamp, lerp, smooth, smin, smax, cone, ell, grid } from './mesh3d.js';
import { handMesh, mirrorGeometry, UP_ARM, FORE } from './body3d.js';

const V3 = THREE.Vector3;

// ---------- measuring the fish ----------
// All the points on the fish's body, in metres, turned the way it will be held.
function points(M, L, q, puff) {
  const g = M.body.geometry, P = g.attributes.position, K = g.attributes.aK, U = M.uniforms.uP.value, out = [], v = new V3();
  for (let i = 0; i < P.count; i++) {
    if (K && K.getX(i) > 1.5) continue; // only the body: not the fins, whiskers or spikes
    v.fromBufferAttribute(P, i);
    if (puff && U.z > 0) { const a = (v.x - U.x) / U.z, r = U.z * Math.sqrt(Math.max(0, 1 - a * a)), dy = v.y - U.y, l = Math.hypot(dy, v.z) + 1e-5, R = lerp(l, Math.max(r, l), smooth(0, .35, 1 - a * a)); v.y = U.y + dy / l * R; v.z *= R / l; }
    v.multiplyScalar(L).applyQuaternion(q); out.push([v.x, v.y, -v.z]);   // [along, up, towards the camera]
  }
  return out;
}
// A rubber band pulled tight round some points, going up the front and down the back.
function band(p) {
  p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (q) => { const h = []; for (const c of q) { while (h.length > 1) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break; h.pop(); } h.push(c); } h.pop(); return h; };
  return half(p).concat(half(p.reverse()));
}
const RING = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]);
// The path a finger takes: round the band, but one finger-thickness out. 0 is the very bottom, + goes up the front.
function path(hull, r) {
  const q = []; for (const h of hull) for (const c of RING) q.push([h[0] + c[0] * r, h[1] + c[1] * r]); const b = band(q), n = b.length; let k = 0; for (let i = 1; i < n; i++) if (b[i][1] < b[k][1]) k = i;
  const w = [...b.slice(k), ...b.slice(0, k + 1)], d = [0]; for (let i = 1; i <= n; i++) d.push(d[i - 1] + Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1])); const all = d[n];
  const at = (s) => { s = ((s % all) + all) % all; let i = 1; while (i < n && d[i] < s) i++; const f = (s - d[i - 1]) / Math.max(1e-6, d[i] - d[i - 1]); return [lerp(w[i - 1][0], w[i][0], f), lerp(w[i - 1][1], w[i][1], f)]; };
  at.all = all; return at;
}

// ---------- one hand ----------
// side: 1 right, -1 left. Everything is worked out as a right hand, then the left one is flipped.
function makeHand(pts, x0, side, kind, base, place) {
  const slice = (x) => { // the outline of the fish at one place
    let w = .008, s = []; while (w < .05 && s.length < 14) { s = pts.filter((p) => Math.abs(p[0] - x) < w); w *= 1.5; } let o = s.map((p) => [p[2], p[1]]);
    if (kind === 'cup') { const y = base - .007; o = RING.map((c) => [c[0] * .060, y + .036 + c[1] * .036]); } else if (o.length < 3) o = RING.map((c) => [c[0] * .014, base + .014 + c[1] * .014]);
    const lo = o.reduce((a, p) => Math.min(a, p[1]), 9), hi = o.reduce((a, p) => Math.max(a, p[1]), -9), my = (lo + hi) / 2; if (hi - lo < .022) for (const c of RING) o.push([c[0] * .011, my + c[1] * .011]); return band(o);
  };
  const F = [], rows = [[.0265, .95], [.0090, 1.06], [-.0090, 1.0], [-.0262, .82]], cup = kind === 'cup', mid = path(slice(x0), .0095); // pointing finger first
  const start = cup ? -.036 : kind === 'tail' ? -.004 : clamp(mid.all * .02, -.002, .008);
  for (const [i, [x, k]] of rows.entries()) {
    const at = path(slice(x0 + side * x), .0083), J = [], len = Math.min(.078 * k, at.all * .60), fan = cup ? .10 : .05;
    for (let j = 0; j <= 6; j++) { const f = j / 6, s = start + (i === 0 ? -.002 : i === 3 ? -.005 : 0) + f * len, p = at(s); J.push([x * (1 + fan * f * 2) - (cup ? 0 : .010 * f * f), p[1], -p[0]]); }
    F.push({ J, r: J.map((_, j) => lerp(.0089, .0063, j / 6) + (j === 2 || j === 4 ? .0004 : 0)) });
  }
  const K = F.map((f) => f.J[0]), ky = (K[1][1] + K[2][1]) / 2, kz = (K[1][2] + K[2][2]) / 2, low = mid(0)[1];
  const W = new V3(.006, Math.min(low - .010, ky - .012), kz + .076);
  // which way is the elbow? The wrist should flow straight into the arm.
  const wrist = new V3(side * W.x + x0, W.y, W.z).add(place), sh = new V3(side * .146, 1.105, .012), d = wrist.clone().sub(sh), l = Math.min(d.length(), .415); d.normalize(); const c = (UP_ARM * UP_ARM + l * l - FORE * FORE) / (2 * l), h = Math.sqrt(Math.max(0, UP_ARM * UP_ARM - c * c)), pole = new V3(side * .55, -1, .35); pole.addScaledVector(d, -pole.dot(d)).normalize();
  const arm = sh.addScaledVector(d, c).addScaledVector(pole, h).sub(wrist).normalize(); arm.x *= side;
  const S0 = W.clone().addScaledVector(arm, -.012), S1 = W.clone().addScaledVector(arm, .06);
  // the thumb: up the back of the fish (or out to the side when the hands make a cup)
  const back = path(slice(x0 + side * .040), .0095), T = (x, s) => { const p = back(start + s); return [x, p[1], -p[0]]; }, thumb = { J: cup ? [[.020, W.y + .006, W.z - .022], [.043, ky - .001, kz + .030], T(.056, .006), T(.060, .030)] : [[.018, W.y + .006, W.z - .022], T(.037, -.048), T(.044, -.070), T(.047, -.090)], r: [.0128, .0104, .0088, .0070] }; F.push(thumb);
  // a ball round each finger, so faraway fingers can be skipped (this makes it several times faster)
  for (const o of F) { const c = o.J.reduce((a, j) => a.map((v, i) => v + j[i] / o.J.length), [0, 0, 0]); o.c = c; o.R = Math.max(...o.J.map((j) => Math.hypot(j[0] - c[0], j[1] - c[1], j[2] - c[2]))) + .013; }
  const Q = F.map(({ J, r, c, R }) => ({ x: c[0], y: c[1], z: c[2], R, s: J.slice(1).map((b, i) => ({ ax: J[i][0], ay: J[i][1], az: J[i][2], bx: b[0], by: b[1], bz: b[2], ra: r[i], rb: r[i + 1] })) })), P4 = K.map((j) => [lerp(W.x, j[0], .42), lerp(W.y, j[1], .12)]);
  const f = (x, y, z) => {
    let palm = 9; for (let i = 0; i < 4; i++) { const j = K[i]; palm = smin(palm, cone(x, y, z, j[0], j[1] - .001, j[2], P4[i][0], P4[i][1], W.z - .014, .0098, .0128), .016); }
    palm = smin(palm, ell(x, y, z, W.x + .014, W.y + .004, W.z - .026, .017, .014, .024), .014);
    let e = smin(palm, smax(cone(x, y, z, S0.x, S0.y, S0.z, S1.x, S1.y, S1.z, .0215, .0245), (x - W.x) * arm.x + (y - W.y) * arm.y + (z - W.z) * arm.z - .046, .004), .024), fd = 9;
    for (let n = 0; n < 5; n++) { const o = Q[n], dx = x - o.x, dy = y - o.y, dz = z - o.z, far = Math.sqrt(dx * dx + dy * dy + dz * dz) - o.R; if (far > .012) { fd = Math.min(fd, far); continue; } let q = 9; for (let i = 0; i < o.s.length; i++) { const k = o.s[i]; q = smin(q, cone(x, y, z, k.ax, k.ay, k.az, k.bx, k.by, k.bz, k.ra, k.rb), .003); } fd = smin(fd, q, .0018); }
    return smin(e, fd, .007);
  };
  let y0 = Math.min(W.y, S1.y) - .034, y1 = -9, z0 = 9; for (const { J } of F) for (const j of J) { y0 = Math.min(y0, j[1] - .016); y1 = Math.max(y1, j[1] + .013); z0 = Math.min(z0, j[2] - .013); } y1 = Math.max(y1, W.y + .034, S1.y + .034);
  const xa = Math.min(-.046, S1.x - .032), xb = Math.max(.074, S1.x + .032), zend = Math.max(W.z, S1.z) + .034;
  const g = handMesh(f, grid(xa, xb, .0050), grid(y0, y1, .0050), grid(z0, zend, (z) => (z > W.z + .01 ? .011 : .0050)), F.map(({ J }) => J[J.length - 1]), F.flatMap(({ J }, i) => (i < 4 ? [J[0], J[3], J[5]] : [J[1], J[2]])));
  const out = side > 0 ? g : mirrorGeometry(g); if (out !== g) g.dispose();
  return { geometry: out, at: new V3(x0, 0, 0), wrist: new V3(W.x * side, W.y, W.z) };
}

// ---------- the whole pose ----------
const FACE = { side: new THREE.Quaternion().setFromEuler(new THREE.Euler(-.06, .06, .03, 'YZX')), top: new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.32, 0, 0)) };
// fish: from fish3d.js, L: how long it is in metres. The answer says where the fish goes and gives you both hands.
export function fitHold(fish, L, { puff = 0 } = {}) {
  const top = fish.view === 'top', q = FACE[top ? 'top' : 'side'], pts = points(fish, L, q, puff), N = 48; let x0 = 9, x1 = -9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); }
  const lo = new Array(N).fill(9), hi = new Array(N).fill(-9), bin = (x) => clamp(Math.floor((x - x0) / (x1 - x0) * N), 0, N - 1), at = (i) => x0 + (i + .5) / N * (x1 - x0); let thick = 0;
  for (const p of pts) { const i = bin(p[0]); lo[i] = Math.min(lo[i], p[1]); hi[i] = Math.max(hi[i], p[1]); thick = Math.max(thick, -p[2]); } for (let i = 1; i < N; i++) if (hi[i] < lo[i]) { hi[i] = hi[i - 1]; lo[i] = lo[i - 1]; }
  let m = 0, mx = 0; for (let i = 0; i < N; i++) { const h = Math.max(0, hi[i] - lo[i]), a = h * h; m += a; mx += a * at(i); } const balance = mx / m; // where it would balance on one finger
  const base = lo[bin(balance)], tall = Math.max(...hi), deep = Math.min(...lo); let xR, xL, kL = 'under', kR = 'under', stem = 0; for (let i = 1; i < N; i++) if (at(i) < balance - .14 * L && at(i) > x0 + .034 && (!stem || hi[i] - lo[i] < hi[stem] - lo[stem])) stem = i;
  if (L < .20 && !puff) { xR = balance + .037; xL = balance - .037; kL = kR = 'cup'; }
  else if (!top && stem && hi[stem] - lo[stem] < .085 && balance + .10 * L - at(stem) < .50 && balance + .10 * L - at(stem) > .085) { xL = at(stem); xR = balance + .10 * L; kL = 'tail'; }
  else { let d = clamp(L * .2, .040, .23); if (top) d = Math.min(d, L * .15); d = Math.max(d, .040); xR = balance + d; xL = balance - d; }
  const pos = new V3(-(xR + xL) / 2, kL === 'cup' ? 1.045 - base : Math.min(1.05, 1.185 - tall), -Math.max(.30, .185 + thick)); if (pos.y + deep < .80) pos.y = .80 - deep;
  return { pos, quat: q, R: makeHand(pts, xR, 1, kR, base, pos), L: makeHand(pts, xL, -1, kL, base, pos), kind: kL };
}
