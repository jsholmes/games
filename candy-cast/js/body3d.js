// The shape of the angler: body, clothes, boots, hands, hair and hats.
// Everything is described standing still in one pose, about 1.4 metres tall, looking along -Z.
// angler3d.js then bends the joints to make the angler move.
import * as THREE from '../lib/three.module.min.js';
import { Build, fin, L, M4, aim, mul, clamp, lerp, smooth, rng, smin, smax, cone, ell, rbox, grid, meshSdf } from './mesh3d.js';

// Joints, in the standing pose. Left is the mirror image of right.
const V = (x, y, z) => new THREE.Vector3(x, y, z), dirv = (x, y, z) => V(x, y, z).normalize();
export const UP_ARM = .225, FORE = .195, THIGH = .312, SHIN = .306;
const sh = V(.146, 1.112, .006), el = sh.clone().addScaledVector(dirv(.42, -.86, -.28), UP_ARM), wr = el.clone().addScaledVector(dirv(-.28, -.1, -.95), FORE);
const hip = V(.072, .70, .002), kn = V(.085, .39, -.012), an = V(.095, .085, .01);
const mir = (v) => V(-v.x, v.y, v.z);
export const REST = {
  hips: V(0, .74, 0), spine: V(0, .86, 0), chest: V(0, 1.0, 0), neck: V(0, 1.165, .012), head: V(0, 1.205, .004),
  uaR: sh, faR: el, wrR: wr, uaL: mir(sh), faL: mir(el), wrL: mir(wr), thR: hip, shR: kn, ftR: an, thL: mir(hip), shL: mir(kn), ftL: mir(an),
};
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'uaR', 'faR', 'uaL', 'faL', 'thR', 'shR', 'ftR', 'thL', 'shL', 'ftL'];
const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));

// ---------- distance to each piece of clothing (x is folded to the right side where both sides match) ----------
const uaD = el.clone().sub(sh).normalize(), faD = wr.clone().sub(el).normalize();
function core(x, y, z) { // the chest and tummy
  const a = Math.abs(x); let d = smin(ell(a, y, z, 0, 1.02, .004, .138, .19, .096), ell(a, y, z, 0, .85, .004, .126, .15, .092), .08);
  return smin(d, cone(a, y, z, .13, 1.112, .008, 0, 1.16, .014, .046, .056), .05);
}
function sleeve(a, y, z) {
  const e = 1.02, w = wr, s1 = (a - el.x) * uaD.x + (y - el.y) * uaD.y + (z - el.z) * uaD.z, s2 = (a - el.x) * faD.x + (y - el.y) * faD.y + (z - el.z) * faD.z;
  let d = smin(cone(a, y, z, sh.x - .01, sh.y, sh.z, el.x, el.y, el.z, .06, .049), cone(a, y, z, el.x, el.y, el.z, w.x - faD.x * .012, w.y - faD.y * .012, w.z - faD.z * .012, .049, .0355), .03);
  // creases: bunched up at the elbow, twisting down the arm
  const an1 = Math.atan2(y - el.y, a - el.x), k = Math.exp(-(s2 * s2) / .004) , q = Math.exp(-(s1 * s1) / .005), wob = Math.sin(a * 61 + y * 37) * .9 + Math.sin(z * 53 - y * 29) * .8;
  d += .0042 * k * Math.sin(s2 * 150 + wob * 1.3) * (.5 + .5 * Math.sin(an1 + 1)) + .0032 * q * Math.sin(s1 * 140 + wob * 1.3) + .0022 * Math.sin(s1 * 74 + a * 60 + wob * 1.4) * smooth(-.2, -.06, s1) * smooth(.02, -.05, s1) + .0019 * smooth(.03, .16, s2) * Math.sin(s2 * 105 + wob * 1.5);
  const cut = s2 - FORE * .93; d = smax(d, cut, .006); // open end
  const r = Math.hypot(a - (el.x + faD.x * s2), y - (el.y + faD.y * s2), z - (el.z + faD.z * s2)); // knitted cuff
  return smin(d, Math.max(Math.abs(r - .029) - .005, Math.abs(s2 - FORE * .9) - .012) - .002, .004) * e;
}
function shirt(x, y, z) {
  const a = Math.abs(x); let d = core(x, y, z) - .004;
  const hem = ell(a, y, z, 0, .77, .006, .163, .16, .120) - .004 - .003 * Math.sin(Math.atan2(x, z) * 9 + Math.sin(y * 20) * 1.5) * smooth(.84, .72, y); d = smin(d, hem, .05); d = smax(d, .705 - y + .006 * Math.sin(x * 25), .006);
  const col = Math.hypot(x, (z - .008) * .92), cy = y - 1.176 - z * .25; d = smin(d, Math.max(Math.abs(col - .060) - .004, Math.abs(cy) - .020) - .003, .012);
  return smin(d, sleeve(a, y, z), .028);
}
function trousers(x, y, z) {
  const a = Math.abs(x), wob = Math.sin(a * 41 + z * 57) + Math.sin(y * 31 + z * 23) * .8;
  let leg = smin(cone(a, y, z, hip.x + .002, hip.y, hip.z, kn.x, kn.y, kn.z, .078, .060), cone(a, y, z, kn.x, kn.y, kn.z, an.x - .004, .345, .006, .060, .064), .03); leg = smin(leg, cone(a, y, z, an.x - .004, .30, .010, an.x - .003, .20, .012, .044, .040), .010);
  const k = Math.exp(-Math.pow((y - .39) / .07, 2)), b = smooth(.40, .33, y) * smooth(.30, .33, y), t = smooth(.6, .7, y);
  leg += .004 * k * Math.sin(y * 120 + wob * 1.4) + .0055 * b * Math.sin(y * 125 + wob * 1.5) + .0035 * t * Math.sin(y * 90 - a * 60 + wob) + .0022 * Math.sin(y * 48 + a * 55 + wob * 1.4);
  let d = smin(leg, ell(x, y, z, 0, .765, .006, .134, .1, .102), .05); d = smax(d, y - .83, .01); return smax(d, .215 - y, .012);
}
function vestForm(x, y, z) {
  const a = Math.abs(x); let d = core(x, y, z) - .027 - .003 * Math.cos((y - .84) / .092 * Math.PI * 2) * smooth(1.12, 1.05, y);
  d = Math.min(d, 9); d = smax(d, -cone(a, y, z, .158, 1.095, .0, .30, 1.03, -.05, .064, .10), .022); d = smax(d, -cone(x, y, z, 0, 1.12, .008, 0, 1.4, .0, .072, .13), .02);
  d = smax(d, -cone(x, y, z, 0, 1.18, -.12, 0, 1.03, -.21, .045, .05), .02); d = smax(d, .795 - y, .02); return smax(d, y - 1.165, .02);
}
function boot(x, y, z) {
  const a = Math.abs(x); let q = cone(a, y, z, an.x - .003, .25, .012, an.x, .10, .014, .0585, .044);
  const c = Math.cos(.13), s = Math.sin(.13), fx = (a - an.x) * c + (z - .01) * s, fz = -(a - an.x) * s + (z - .01) * c;
  let ft = smin(ell(fx, y, fz, 0, .052, .012, .040, .05, .056), ell(fx, y, fz, .002, .042, -.098, .044, .043, .072), .05); q = smin(q, ft, .045);
  q += .0022 * Math.exp(-Math.pow((y - .125) / .03, 2)) * Math.sin(y * 260 + a * 30) * smooth(.02, -.03, z);
  q = smax(q, y - .275, .010);
  const sole = Math.max(smin(ell(fx, .03, fz, 0, .03, .012, .044, .1, .060), ell(fx, .03, fz, .002, .03, -.098, .048, .1, .076), .06), Math.abs(y - .012) - .013) - .001; q = smax(q, .015 - y, .004); return Math.min(q, sole);
}
const skullD = (x, y, z) => smin(ell(x, y, z, 0, 1.332, .016, .0715, .083, .09), ell(x, y, z, 0, 1.29, -.022, .058, .07, .066), .03);
function head(x, y, z) {
  const a = Math.abs(x); let d = skullD(x, y, z);
  d = smin(d, ell(a, y, z, .030, 1.277, -.054, .0250, .0265, .031), .028); d = smin(d, ell(x, y, z, 0, 1.2330, -.060, .0240, .0215, .029), .032); // cheeks (pushed up by a big smile), chin
  d = smin(d, cone(a, y, z, .012, 1.327, -.078, .040, 1.327, -.060, .0070, .0082), .022); // brow
  d = smax(d, -ell(a, y, z, .0305, 1.309, -.100, .0165, .0115, .020), .012); // eye hollows
  d = smin(d, cone(x, y, z, 0, 1.311, -.083, 0, 1.2895, -.0965, .0038, .0076), .011); d = smin(d, ell(a, y, z, .0086, 1.2862, -.0905, .0062, .0054, .0078), .006); // nose: a round button
  const eyeB = Math.hypot(a - .0305, y - 1.309, z + .0735), lid = Math.max(eyeB - .0148, -(Math.max(Math.abs(y - 1.3085 + (a - .0305) * (a - .0305) * 18) - .0050, .004 - Math.abs(eyeB)))); d = smin(d, lid, .004);
  d = smin(d, cone(a, y, z, .0025, 1.2602, -.0880, .0165, 1.2606, -.0815, .0038, .0018), .007); d = smin(d, cone(a, y, z, .0, 1.2512, -.0872, .0135, 1.2574, -.0820, .0050, .0020), .007);
  d = smax(d, -cone(a, y, z, 0, 1.2548, -.0935, .021, 1.2605, -.0815, .0008, .0006), .002); // mouth line
  const ex = (a - .0735) * .94 + (z - .016) * .34, ez = -(a - .0735) * .34 + (z - .016) * .94; // ears
  let ear = ell(ex, y, ez, .004, 1.300, .004, .0062, .0275, .0165); ear = smax(ear, -ell(ex, y, ez, .0115, 1.303, .000, .0062, .0165, .0085), .004); d = smin(d, ear, .006);
  return smin(d, cone(x, y, z, 0, 1.15, .02, 0, 1.25, .016, .0455, .0400), .024);
}
const everything = (x, y, z) => Math.min(shirt(x, y, z), trousers(x, y, z), vestForm(x, y, z), boot(x, y, z), head(x, y, z));

// How the skin follows the bones: a soft blend across each joint.
const elbowN = dirv(uaD.x + faD.x, uaD.y + faD.y, uaD.z + faD.z);
function weights(x, y, z, part, out) {
  out.length = 0; const R = x > 0 ? 'R' : 'L', a = Math.abs(x);
  const spine = (k) => { if (k <= 0) return; const s1 = smooth(.78, .92, y), s2 = smooth(.92, 1.06, y); out.push([BI.hips, k * (1 - s1)], [BI.spine, k * s1 * (1 - s2)], [BI.chest, k * s2]); };
  if (part === 'legs' || part === 'boots') {
    const h = part === 'boots' ? 1 : smooth(.80, .64, y - (a < .02 ? (.02 - a) * -1.5 : 0)), k = smooth(.44, .34, y), f = part === 'boots' ? smooth(.16, .09, y) : 0; spine(1 - h);
    out.push([BI['th' + R], h * (1 - k)], [BI['sh' + R], h * k * (1 - f)], [BI['ft' + R], h * f]);
  } else if (part === 'shirt') {
    const s = (a - sh.x) * .78 + (y - sh.y) * -.62, arm = smooth(-.055, .05, s) * smooth(.085, .13, a) * smooth(.022, .006, sleeve(a, y, z)) * Math.max(smooth(1.03, 1.09, y), smooth(.005, .018, core(a, y, z))), e = smooth(-.04, .04, (a - el.x) * elbowN.x + (y - el.y) * elbowN.y + (z - el.z) * elbowN.z);
    spine(1 - arm); out.push([BI['ua' + R], arm * (1 - e)], [BI['fa' + R], arm * e]);
  } else if (part === 'vest') spine(1); else { const n = smooth(1.17, 1.225, y); const c = smooth(1.18, 1.15, y); out.push([BI.chest, c], [BI.neck, (1 - c) * (1 - n)], [BI.head, (1 - c) * n]); }
}
// Throw away skin nobody can ever see, because other clothes cover it.
function hide(m, under) {
  const n = m.pos.length / 3, gone = new Uint8Array(n), to = new Int32Array(n).fill(-1), pos = [], nor = [], idx = [];
  for (let i = 0; i < n; i++) gone[i] = under(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]) < -.009 ? 1 : 0;
  const get = (i) => { if (to[i] < 0) { to[i] = pos.length / 3; for (let k = 0; k < 3; k++) { pos.push(m.pos[i * 3 + k]); nor.push(m.nor[i * 3 + k]); } } return to[i]; };
  for (let i = 0; i < m.idx.length; i += 3) { const [a, b, c] = [m.idx[i], m.idx[i + 1], m.idx[i + 2]]; if (!(gone[a] && gone[b] && gone[c])) idx.push(get(a), get(b), get(c)); }
  return { pos, nor, idx };
}
function skinned(parts) { // join meshes and add bone weights
  const pos = [], nor = [], idx = [], si = [], sw = [], ao = [], tag = [], w = [];
  for (const { m: raw, part, id, under } of parts) {
    const m = under ? hide(raw, under) : raw;
    const o = pos.length / 3; for (let i = 0; i < m.pos.length; i += 3) {
      const x = m.pos[i], y = m.pos[i + 1], z = m.pos[i + 2], nx = m.nor[i], ny = m.nor[i + 1], nz = m.nor[i + 2]; pos.push(x, y, z); nor.push(nx, ny, nz);
      weights(x, y, z, part, w); w.sort((p, q) => q[1] - p[1]); let t = 0; for (let k = 0; k < 4; k++) t += w[k] ? w[k][1] : 0; for (let k = 0; k < 4; k++) { si.push(w[k] ? w[k][0] : 0); sw.push(w[k] ? w[k][1] / (t || 1) : k ? 0 : 1); }
      let q = 0; for (const h of [.018, .05, .1]) q += clamp((h - everything(x + nx * h, y + ny * h, z + nz * h)) / h, 0, 1) * (h === .05 ? .42 : .3); ao.push(clamp(1 - q * .85, .18, 1)); tag.push(id);
    }
    for (const i of m.idx) idx.push(i + o);
  }
  const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
  g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nor, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', F(sw, 4)); g.setAttribute('color', F(new Float32Array(pos.length), 3)); g.setIndex(idx);
  g.userData = { ao, tag }; return g;
}

let made = null;
// Builds all the body meshes once, the first time they are needed.
export function bodyParts() {
  if (made) return made;
  const cloth = skinned([
    { m: meshSdf(shirt, grid(-.34, .34, .013), grid(.69, 1.22, .0135), grid(-.24, .15, .013)), part: 'shirt', id: 0, under: (x, y, z) => Math.min(vestForm(x, y, z), trousers(x, y, z)) },
    { m: meshSdf(trousers, grid(-.19, .19, .0165), grid(.2, .85, .0165), grid(-.13, .14, .0165)), part: 'legs', id: 1, under: (x, y, z) => Math.min(shirt(x, y, z), boot(x, y, z), vestForm(x, y, z)) },
  ]);
  const vg = meshSdf(vestForm, grid(-.2, .2, .0135), grid(.78, 1.19, .0135), grid(-.16, .17, .0135)), vest = splitVest(vg);
  const face = (v) => (v < -.045 ? .0052 : .0125), skin = skinned([{ m: meshSdf(head, grid(-.095, .095, (v) => (Math.abs(v) < .046 ? .0043 : .0095)), grid(1.13, 1.43, (v) => (v > 1.238 && v < 1.335 ? .0044 : .012)), grid(-.115, .115, face)), part: 'skin', id: 0, under: (x, y, z) => { const dy = y - HC.y, dz = z - HC.z, th = Math.acos(clamp(dy / Math.hypot(x, dy, dz), -1, 1)); return th < hairline(Math.atan2(x, -dz)) - .22 ? -1 : Math.min(shirt(x, y, z), vestForm(x, y, z)); } }]);
  const boots = skinned([{ m: meshSdf(boot, grid(-.17, .17, .0145), grid(-.006, .30, .0145), grid(-.18, .09, .0145)), part: 'boots', id: 0, under: trousers }]);
  const n = boots.attributes.position.count, s = new Float32Array(n * 4), u = new Float32Array(n * 2), p = boots.attributes.position; for (let i = 0; i < n; i++) { const sole = p.getY(i) < .0265; s.set(sole ? [.8, 0, L.eva, .3] : [.24, 0, L.plain, 0], i * 4); u[i * 2] = p.getX(i) * 12; u[i * 2 + 1] = p.getZ(i) * 12; }
  boots.setAttribute('aSurf', new THREE.BufferAttribute(s, 4)); boots.setAttribute('aUv', new THREE.BufferAttribute(u, 2));
  return (made = { cloth, vest, skin, boots, fist: hands(true), open: hands(false) });
}
function splitVest(m) { // give the vest a flat pattern: left half of the picture is the back, right half is the front
  const P = m.pos, back = new Map(), pos = [], nor = [], idx = [], uv = [], get = (i, b) => {
    const k = i * 2 + b; if (back.has(k)) return back.get(k); const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2] - .004, a = Math.atan2(x, b ? Math.max(z, -.02) * 1.35 : Math.max(-z, -.02) * 1.35) / (Math.PI / 2);
    const n = pos.length / 3; pos.push(P[i * 3], y, P[i * 3 + 2]); nor.push(m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2]); uv.push(b ? .25 + a * .235 : .75 - a * .235, (y - .785) / .385); back.set(k, n); return n;
  };
  for (let i = 0; i < m.idx.length; i += 3) { const z = (P[m.idx[i] * 3 + 2] + P[m.idx[i + 1] * 3 + 2] + P[m.idx[i + 2] * 3 + 2]) / 3 - .004, b = z > 0 ? 1 : 0; idx.push(get(m.idx[i], b), get(m.idx[i + 1], b), get(m.idx[i + 2], b)); }
  const g = skinned([{ m: { pos, nor, idx }, part: 'vest', id: 0 }]); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}

// ---------- hands ----------
// Right hand. Closed: gripping a rod that runs along Y through 0,0,0, wrist behind at +Z.
// Open: palm up (+Y), fingers pointing along -Z.
export const WRIST = V(.012, -.006, .086), WRIST_OPEN = V(0, -.012, .082);
function hands(closed) {
  const F = [];
  if (closed) { const rows = [[.0265, 1, 0], [.0088, 1.06, .02], [-.0088, 1.0, .04], [-.0255, .85, .06]]; for (const [y, k, da] of rows) { const J = [[.42 + da, .0268], [1.95, .0250 * (.93 + k * .07)], [3.15, .0208], [4.05 * (.94 + k * .06), .0178]].map(([a, r]) => [Math.cos(a) * r, y, -Math.sin(a) * r]); F.push({ J, r: [.0088, .0079, .0070, .0062] }); } F.push({ J: [[.004, .012, .052], [-.012, .030, .030], [-.0185, .036, .006], [-.0165, .034, -.014]], r: [.0125, .0098, .0080, .0066] }); } else {
    for (const [x, k, sp] of [[-.0265, .95, -.10], [-.009, 1.06, -.02], [.009, 1.0, .05], [.026, .82, .14]]) { const y = [0, .004, .016, .031], z = [-.012, -.045 * k, -.066 * k, -.080 * k]; F.push({ J: z.map((q, i) => [x - Math.sin(sp) * q, y[i], q]), r: [.0088, .0078, .0070, .0062] }); } F.push({ J: [[-.020, -.002, .050], [-.040, .006, .028], [-.050, .014, .006], [-.054, .024, -.010]], r: [.0125, .0098, .0082, .0068] });
  }
  const W = closed ? WRIST : WRIST_OPEN, f = (x, y, z) => {
    let palm = 9; for (let i = 0; i < 4; i++) { const J = F[i].J[0]; palm = smin(palm, cone(x, y, z, J[0], J[1], J[2], lerp(W.x, J[0], .15), lerp(W.y, J[1], closed ? .62 : .15), W.z - .02, .0098, .0120), .016); }
    palm = smin(palm, closed ? ell(x, y, z, .004, .010, .050, .014, .022, .022) : ell(x, y, z, -.012, -.004, .044, .020, .012, .024), .014);
    let d = smin(palm, smax(cone(x, y, z, W.x, W.y, W.z - .016, W.x + .002, W.y, W.z + .06, .0225, .0245), z - W.z - .045, .004), .024), fd = 9;
    for (const { J, r } of F) { let q = 9; for (let i = 0; i < 3; i++) q = smin(q, cone(x, y, z, ...J[i], ...J[i + 1], r[i], r[i + 1]), .003); fd = smin(fd, q, .0022); } // fingers stay separate from each other
    d = smin(d, fd, .007); return closed ? Math.max(d, .0085 - Math.hypot(x, z)) : d;
  };
  return handMesh(f, grid(-.066, .056, .0052), grid(closed ? -.05 : -.035, closed ? .056 : .05, .0052), grid(-.1, .135, (z) => (z > .03 ? .012 : .0054)), F.map(({ J }) => J[3]), F.flatMap(({ J }, i) => (i < 4 ? [J[0], J[1], J[2]] : [J[1], J[2]])));
}
// Turn a hand shape into a mesh. t remembers the soft shadows between the fingers, and the pink of the knuckles and nails.
export function handMesh(f, xs, ys, zs, nails, knuck) {
  const m = meshSdf(f, xs, ys, zs);
  const g = new THREE.BufferGeometry(), n = m.pos.length / 3, t = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2]; let q = 0; for (const h of [.006, .016]) q += clamp((h - f(x + m.nor[i * 3] * h, y + m.nor[i * 3 + 1] * h, z + m.nor[i * 3 + 2] * h)) / h, 0, 1) * .5; t[i * 2] = clamp(1 - q * .8, .3, 1); let k = 0; for (const c of knuck) k = Math.max(k, smooth(.012, .004, Math.hypot(x - c[0], y - c[1], z - c[2]))); for (const c of nails) k = Math.max(k, smooth(.010, .003, Math.hypot(x - c[0], y - c[1], z - c[2])) * .9); t[i * 2 + 1] = k; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(m.idx); g.userData = { t }; return g;
}
export function mirrorGeometry(g) { const o = g.clone(), p = o.attributes.position, n = o.attributes.normal, i = o.index.array.slice(); for (let k = 0; k < p.count; k++) { p.setX(k, -p.getX(k)); n.setX(k, -n.getX(k)); } for (let k = 0; k < i.length; k += 3) { const t = i[k + 1]; i[k + 1] = i[k + 2]; i[k + 2] = t; } o.setIndex(new THREE.BufferAttribute(i, 1)); o.userData = g.userData; return o; }

// ---------- colours ----------
const C = new THREE.Color(), C2 = new THREE.Color();
export function paintSkin(g, skin) {
  const p = g.attributes.position, c = g.attributes.color, base = new THREE.Color(skin), red = new THREE.Color(skin).multiply(C2.setRGB(1.05, .62, .55)), lip = new THREE.Color(skin).multiply(C2.setRGB(.95, .48, .46)), { ao, t } = g.userData;
  for (let i = 0; i < p.count; i++) {
    C.copy(base); if (t) { C.lerp(red, t[i * 2 + 1] * .45); const a = t[i * 2]; C.multiply(C2.setRGB(lerp(.55, 1, a), lerp(.32, 1, a), lerp(.26, 1, a))); } else {
      const x = Math.abs(p.getX(i)), y = p.getY(i), z = p.getZ(i); C.lerp(red, .5 * smooth(.03, .005, Math.hypot(x - .037, y - 1.272, z + .07)) + .55 * smooth(.02, .004, Math.hypot(x, y - 1.286, z + .1)) + .6 * smooth(.066, .078, x) * smooth(1.26, 1.28, y) * smooth(1.34, 1.32, y));
      if (z < -.07) C.lerp(lip, .35 * smooth(.0110, .0060, Math.abs(y - 1.2520 - x * x * 11)) * smooth(.024, .014, x)); const a = ao[i]; C.multiply(C2.setRGB(lerp(.42, 1, a), lerp(.25, 1, a), lerp(.2, 1, a)));
    }
    c.setXYZ(i, C.r, C.g, C.b);
  }
  c.needsUpdate = true;
}
export function paintCloth(g, ...cols) { const c = g.attributes.color, { ao, tag } = g.userData, k = cols.map((q) => new THREE.Color(q)); for (let i = 0; i < c.count; i++) { const q = k[tag[i]], a = ao[i]; c.setXYZ(i, q.r * a, q.g * a, q.b * a); } c.needsUpdate = true; }

// A life vest that stands out from the shirt. The pattern is painted like a flat piece of cloth.
export function vestColour(shirtCol) { const h = {}; C.set(shirtCol).getHSL(h); const warm = h.s > .35 && (h.h < .12 || h.h > .92); return warm ? '#1d63b8' : '#e2481c'; }
export function paintVest(col) {
  const S = 1024, H = 512, mk = () => { const c = document.createElement('canvas'); c.width = S; c.height = H; return c; }, a = mk(), b = mk(), g = a.getContext('2d'), h = b.getContext('2d');
  const both = (fn) => { fn(g, 0); fn(h, 1); }, X = (side, u) => (side ? 768 : 256) + u * 241, Y = (y) => H - (y - .785) / .385 * H; // u from -1 to 1 across a side, y in metres
  g.fillStyle = col; g.fillRect(0, 0, S, H); h.fillStyle = '#808080'; h.fillRect(0, 0, S, H); const r = rng(3);
  for (const s of [0, 1]) {
    for (const e of [-1, 1]) { g.fillStyle = '#1b1e24'; const x0 = X(s, e * .66), x1 = X(s, e * 1.1); g.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), H); h.fillStyle = '#5c5c5c'; h.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), H); h.fillStyle = '#404040'; h.fillRect(x0 - 3, 0, 6, H); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x0 - 2, 0, 4, H); }
    g.fillStyle = '#1b1e24'; g.fillRect(X(s, -1.1), 0, 530, Y(1.128)); h.fillStyle = '#4a4a4a'; h.fillRect(X(s, -1.1), Y(1.128) - 3, 530, 6); // dark yoke over the shoulders
    for (const y of [.886, .978, 1.07]) { h.fillStyle = '#4a4a4a'; h.fillRect(X(s, -.66), Y(y) - 2, 318, 5); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(X(s, -.66), Y(y) - 1, 318, 3); }
    g.setLineDash([5, 4]); h.setLineDash([5, 4]); g.lineWidth = 1.6; h.lineWidth = 2.4; const st = (x0, y0, x1, y1) => { g.strokeStyle = 'rgba(255,255,255,.42)'; h.strokeStyle = '#a8a8a8'; both((q) => { q.beginPath(); q.moveTo(x0, y0); q.lineTo(x1, y1); q.stroke(); }); };
    for (const y of [.886, .978, 1.07]) for (const d of [-7, 7]) st(X(s, -.63), Y(y) + d, X(s, .63), Y(y) + d); for (const e of [-.62, .62]) st(X(s, e), Y(.80), X(s, e), Y(1.12)); g.setLineDash([]); h.setLineDash([]);
    // shiny safety tape, then two webbing belts
    for (const e of [-1, 1]) { const x = X(s, e * .4) - 13, w = 26; g.fillStyle = '#c9ced2'; g.fillRect(x, Y(1.12), w, Y(.99) - Y(1.12)); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '120,130,140'},.25)`; g.fillRect(x + (i % 6) * 4.4, Y(1.12) + Math.floor(i / 6) * 17, 2, 14); } h.fillStyle = '#969696'; h.fillRect(x, Y(1.12), w, Y(.99) - Y(1.12)); }
    for (const y of [.842, .932]) { const y0 = Y(y) - 15; g.fillStyle = '#15171b'; g.fillRect(X(s, -1.1), y0, 530, 30); h.fillStyle = '#c4c4c4'; h.fillRect(X(s, -1.1), y0, 530, 30); for (let x = 0; x < 530; x += 5) { g.fillStyle = 'rgba(255,255,255,.055)'; g.fillRect(X(s, -1.1) + x, y0 + (x % 10 ? 2 : 14), 3, 13); h.fillStyle = x % 10 ? '#d6d6d6' : '#b2b2b2'; h.fillRect(X(s, -1.1) + x, y0 + 2, 3, 26); } g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(X(s, -1.1), y0 + 30, 530, 5); }
  }
  // back: a sewn-on fish badge. front: zip and buckles.
  const cx = X(0, 0), cy = Y(1.03); g.fillStyle = '#f3efe4'; g.beginPath(); g.ellipse(cx, cy, 50, 38, 0, 0, 7); g.fill(); h.fillStyle = '#b8b8b8'; h.beginPath(); h.ellipse(cx, cy, 50, 38, 0, 0, 7); h.fill(); g.strokeStyle = '#1c3d63'; g.lineWidth = 4; g.beginPath(); g.ellipse(cx, cy, 46, 34, 0, 0, 7); g.stroke();
  g.fillStyle = '#1f6fb0'; g.beginPath(); g.moveTo(cx - 32, cy); g.quadraticCurveTo(cx - 6, cy - 26, cx + 16, cy); g.quadraticCurveTo(cx - 6, cy + 26, cx - 32, cy); g.fill(); g.beginPath(); g.moveTo(cx + 11, cy); g.lineTo(cx + 32, cy - 15); g.quadraticCurveTo(cx + 24, cy, cx + 32, cy + 15); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - 19, cy - 4, 4, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(cx - 20, cy - 4, 2, 0, 7); g.fill();
  const zx = X(1, 0); g.fillStyle = '#17191d'; g.fillRect(zx - 9, 0, 18, H); h.fillStyle = '#9a9a9a'; h.fillRect(zx - 9, 0, 18, H); for (let y = 0; y < H; y += 6) { g.fillStyle = '#8d949b'; g.fillRect(zx - 3, y, 6, 3); h.fillStyle = '#e0e0e0'; h.fillRect(zx - 3, y, 6, 3); } for (const y of [.842, .932]) { g.fillStyle = '#0c0d10'; g.fillRect(zx - 34, Y(y) - 22, 68, 44); g.fillStyle = '#2c3036'; g.fillRect(zx - 28, Y(y) - 15, 24, 30); g.fillRect(zx + 4, Y(y) - 15, 24, 30); h.fillStyle = '#f2f2f2'; h.fillRect(zx - 34, Y(y) - 22, 68, 44); }
  const im = g.getImageData(0, 0, S, H), d = im.data, hi = h.getImageData(0, 0, S, H).data, nd = new ImageData(S, H), n = nd.data; for (let i = 0; i < d.length; i += 4) { const k = .93 + r() * .1; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; } g.putImageData(im, 0, 0);
  const at = (x, y) => hi[(clamp(y, 0, H - 1) * S + clamp(x, 0, S - 1)) * 4]; for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 4, dx = (at(x - 1, y) - at(x + 1, y)) / 90, dy = (at(x, y + 1) - at(x, y - 1)) / 90, l = 1 / Math.hypot(dx, dy, 1); n[o] = 128 + dx * l * 127; n[o + 1] = 128 + dy * l * 127; n[o + 2] = 128 + l * 127; n[o + 3] = 255; } h.putImageData(nd, 0, 0);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }; return { map: tex(a, true), normalMap: tex(b, false) };
}

// ---------- hair ----------
// Each lock is a curved ribbon that follows the head, then falls. aT is the way the strands run.
class Hair {
  constructor(col) { this.p = []; this.n = []; this.c = []; this.u = []; this.t = []; this.i = []; this.col = new THREE.Color(col); }
  ribbon(pts, wid, out, tint, u0 = 0, u1 = 1, nu = 3, v0 = 0, v1 = 1, curl = .35) { // out(p) gives the way that points away from the head
    const o = this.p.length / 3, n = pts.length, T = V(0, 0, 0), S = V(0, 0, 0), N = V(0, 0, 0);
    for (let j = 0; j < n; j++) { T.subVectors(pts[Math.min(n - 1, j + 1)], pts[Math.max(0, j - 1)]).normalize(); out(pts[j], N); N.addScaledVector(T, -N.dot(T)).normalize(); S.crossVectors(N, T); const w = typeof wid === 'function' ? wid(j / (n - 1)) : wid;
      for (let i = 0; i <= nu; i++) { const q = i / nu * 2 - 1, b = (1 - q * q) * w * curl; this.p.push(pts[j].x + S.x * q * w + N.x * b, pts[j].y + S.y * q * w + N.y * b, pts[j].z + S.z * q * w + N.z * b); const nx = N.x + S.x * q * .8, ny = N.y + S.y * q * .8, nz = N.z + S.z * q * .8, l = Math.hypot(nx, ny, nz); this.n.push(nx / l, ny / l, nz / l); const k = typeof tint === 'function' ? tint(j / (n - 1)) : tint; this.c.push(this.col.r * k, this.col.g * k, this.col.b * k); this.u.push(lerp(u0, u1, i / nu), lerp(v0, v1, j / (n - 1))); this.t.push(T.x, T.y, T.z); } }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; this.i.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  geometry() { const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('color', F(this.c, 3)); g.setAttribute('uv', F(this.u, 2)); g.setAttribute('aT', F(this.t, 3)); g.setIndex(this.i); return g; }
}
const HC = V(0, 1.325, .012);
// The point on the head in a direction. phi: 0 is the face, going round. th: 0 is the top, PI the bottom.
function scalp(phi, th, off, out = V(0, 0, 0)) { const dx = Math.sin(phi) * Math.sin(th), dy = Math.cos(th), dz = -Math.cos(phi) * Math.sin(th); let r = .09; for (let i = 0; i < 9; i++) r -= Math.min(skullD(HC.x + dx * r, HC.y + dy * r, HC.z + dz * r), smin(1, cone(HC.x + dx * r, HC.y + dy * r, HC.z + dz * r, 0, 1.15, .02, 0, 1.25, .016, .0455, .0400), .024)) * .95; r += off; return out.set(HC.x + dx * r, HC.y + dy * r, HC.z + dz * r); }
const hairline = (phi) => { const a = Math.abs(Math.atan2(Math.sin(phi), Math.cos(phi))); return a < .9 ? lerp(1.03, 1.22, smooth(0, .9, a)) : a < 1.5 ? lerp(1.22, 1.66, smooth(.9, 1.2, a)) : lerp(1.66, 2.28, smooth(1.55, 2.3, a)); };
const away = (p, N) => N.subVectors(p, HC).normalize();
// hat: how far down the head the hat comes (as an angle from the top), or 0 for no hat.
export function hairGeometry(col, style, hat) {
  const H = new Hair(col), r = rng(11), thick = style === 'curly' ? .020 : style === 'pony' ? .006 : .011, under = (th, o, phi) => { if (!hat) return o; const l = hat + .17 * (1 - Math.cos(phi)); return Math.min(o, lerp(.0015, o, smooth(l + .02, l + .22, th))); }; // hats squash the hair flat, and sit lower at the back
  const shaggy = style === 'shaggy', top = .5; // the crown, a little behind the middle: hair grows out from here
  // the under layer: solid, so no skin shows through
  const nu = 40, nv = 12, o = 0; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const phi = i / nu * Math.PI * 2, th = hairline(phi) * j / nv, e = under(th, thick * lerp(1, .4, smooth(1.4, 2.15, th)) * (.75 + .3 * Math.sin(phi * 13 + th * 3) * Math.sin(phi * 7)) * smooth(1.02, .9, j / nv) + .0015, phi), p = scalp(phi, th, e), n = V(0, 0, 0); away(p, n); H.p.push(p.x, p.y, p.z); H.n.push(n.x, n.y, n.z); const k = .62; H.c.push(H.col.r * k, H.col.g * k, H.col.b * k); H.u.push(phi * 2.2, j / nv * .08); const q = scalp(phi, th + .05, e); q.sub(p).normalize(); H.t.push(q.x, q.y, q.z); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + nu + 1; H.i.push(a, a + 1, b, a + 1, b + 1, b); }
  const lock = (phi, th0, th1, w, lift, sweep, tint) => { const pts = [], n = 7; for (let j = 0; j <= n; j++) { const t = j / n, th = lerp(th0, th1, t); pts.push(scalp(phi + sweep * t * t, th, under(th, thick * lerp(1, .45, smooth(1.4, 2.15, th)) + lift * Math.sin(Math.min(1, t * 1.3) * 1.9) + .002, phi))); } H.ribbon(pts, (t) => w * (1 - .45 * t) * Math.min(1, .5 + th0 + t), away, (t) => tint * lerp(.8, 1.12, t), r() * .4, .6 + r() * .4, 3, .05, 1); };
  if (shaggy) { // long and a bit wild: a fringe down to the eyebrows, swept to one side, down to the tops of the ears, and a little way down the neck
    for (let i = 0; i < 250; i++) {
      const phi = i / 250 * 6.283 * 7 + r() * .4, a = Math.abs(Math.atan2(Math.sin(phi), Math.cos(phi))), lay = i % 4, wild = r(), up = lay * .0022, side = smooth(1.0, 1.35, a) * smooth(2.1, 1.7, a);
      const end = (a < .95 ? lerp(1.42, 1.67, Math.pow(r(), 1.1)) + .06 * a : a < 1.7 ? lerp(1.62, 1.58, smooth(.95, 1.5, a)) + r() * .16 : lerp(1.72, 2.34, smooth(1.7, 2.4, a)) + r() * .24) - (3 - lay) * .05, th0 = top * r() + (3 - lay) * .16; if (hat && end < hat + .17 * (1 - Math.cos(phi)) + .08) continue;
      const sweep = a < 1 ? .50 + (wild - .5) * .34 : (wild - .5) * .30, pts = []; for (let j = 0; j <= 8; j++) { const t = j / 8, th = lerp(th0, end, t); pts.push(scalp(phi - .28 * (a < 1 ? 1 : 0) + sweep * t * t, th, under(th, .0125 + up + side * .009 * t + .004 * Math.sin(t * 2.6) + (wild > .7 ? .011 * t * t : 0) - (a < .95 ? .004 * t : 0), phi))); }
      H.ribbon(pts, (t) => (.0085 + wild * .005) * Math.min(1, .5 + th0 + t) * (1 - (a < 1 ? .62 : .74) * t * t), away, (t) => (.90 + (i * 37 % 11) * .045) * lerp(.85, 1.2, t), r() * .4, .6 + r() * .4, 3, .05, 1);
    }
    return H.geometry();
  }
  if (style === 'curly') {
    for (let i = 0; i < 340; i++) { const phi = r() * 6.283, hl = hairline(phi) + .06, th = Math.acos(1 - r() * (1 - Math.cos(hl))); if (hat && th < hat + .17 * (1 - Math.cos(phi)) + .14) continue; const base = scalp(phi, th, .012 + r() * .012), out = V(0, 0, 0); away(base, out); const s = V(0, 1, 0).cross(out).normalize(), q = V(0, 0, 0).crossVectors(out, s), R = .0062 + r() * .0035, ph = r() * 6.28, pts = [], tw = 1.4 + r() * .7; for (let j = 0; j <= 7; j++) { const t = j / 7, a = ph + t * tw * 6.283, f = t * .014; pts.push(base.clone().addScaledVector(s, Math.cos(a) * R).addScaledVector(q, Math.sin(a) * R - t * .010).addScaledVector(out, f)); } const c = base.clone(); H.ribbon(pts, .0040, (p, N) => N.subVectors(p, c).addScaledVector(out, .006).normalize(), (t) => lerp(.7, 1.25, r() * .6 + t * .4), .2, .8, 1, .05, .5, 0); }
    return H.geometry();
  }
  const pony = style === 'pony', count = pony ? 48 : style === 'long' ? 50 : 96;
  for (let i = 0; i < count; i++) { const phi = i / count * 6.283 * 5 + r() * .5, hl = hairline(phi), lay = i % 3, th0 = top * r() + lay * .28, back = Math.abs(Math.sin(phi / 2)); if (pony) { lock(phi, th0, hl * .97, .012, .001, 0, .85 + r() * .3); continue; } const end = hl + (style === 'short' ? (Math.cos(phi) > .5 ? .08 + r() * .16 : .02 + r() * .09) : style === 'long' && Math.cos(phi) > .3 ? .03 + r() * .09 : .0) ; if (hat && end < hat + .17 * (1 - Math.cos(phi)) + .2) continue; lock(phi, Math.min(th0, end - .5), end, .0125 + r() * .005, .003 + r() * .006, (r() - .5) * .3 + (Math.cos(phi) > .3 ? .28 : 0), .82 + r() * .36 + back * .05); }
  if (pony) { // pulled back, tied, and hanging down the back
    const root = V(0, hat ? 1.275 : 1.322, .116); H.ribbon([V(0, root.y + .012, root.z - .014), V(0, root.y, root.z), V(0, root.y - .012, root.z + .006)], .012, (p, N) => N.set(0, .4, 1), .5, 0, 1, 3, 0, .4);
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, R = .013 * (.5 + r() * .6), x = Math.cos(a) * R, z = Math.sin(a) * R, l = .22 + r() * .05, pts = []; for (let j = 0; j <= 8; j++) { const t = j / 8, sp = .55 + 1.25 * Math.sin(Math.min(1, t * 1.25) * 2.2); pts.push(V(x * sp + Math.sin(t * 4 + i) * .003, root.y - .004 - l * Math.pow(t, 1.25) + z * .3, root.z + .008 + z * sp + .040 * Math.sin(t * 2.3) + .012 * t)); } H.ribbon(pts, (t) => .012 * (1 - .6 * t * t), (p, N) => N.set(p.x * 3, .1, p.z - root.z - .02).normalize(), .78 + r() * .4, r() * .4, .6 + r() * .4, 2, .1, 1); }
  }
  if (style === 'long') { // falls past the shoulders and rests on the vest
    for (let i = 0; i < 60; i++) { const s = (i + .5) / 60 * 2 - 1, phi = Math.PI + s * 1.9, ph = Math.abs(s), layer = i % 3, th0 = .35 + r() * .5, pts = []; if (Math.abs(phi - Math.PI) > 1.95) continue; for (let j = 0; j <= 4; j++) { const th = lerp(th0, 1.62, j / 4); pts.push(scalp(phi, th, under(th, .012 + layer * .003, phi))); }
      const e = pts[4], len = (.27 + r() * .035) * (1 - ph * .18), side = Math.sin(phi); for (let j = 1; j <= 8; j++) { const t = j / 8, y = e.y - len * t, chest = smooth(1.2, 1.10, y), back = .118 + layer * .004 + .010 * Math.sin(t * 5 + i * .7); const ex = lerp(e.x, e.x * 1.12 + Math.sin(i * 1.7) * .004, t), ez = ph > .72 ? lerp(e.z, lerp(e.z, .06, .7), t) - .0 : lerp(e.z - .012 * Math.sin(t * 3), back * (1 - ph * ph * .35) + .014, chest); pts.push(V(ex + side * .004 * Math.sin(t * 6 + i) + (ph > .72 ? side * .028 * chest : 0), y, ez)); }
      H.ribbon(pts, (t) => .015 * (1 - .35 * t), (p, N) => N.set(p.x * 1.2, .05, Math.max(.02, p.z)).normalize(), (t) => (.78 + (i * 37 % 10) * .045) * lerp(.85, 1.1, t), (i % 7) * .07, .5 + (i % 7) * .07, 3, .05, 1); }
  }
  return H.geometry();
}

// ---------- hats, eyes and eyebrows (one mesh that rides on the head) ----------
// Glasses: [front colour, edge colour]. Two wide frames with soft corners, a bridge over the nose, and arms that hook over the ears.
export const GLASSES = { blue: ['#13213c', '#5cb6e6'], red: ['#a81f2a', '#ff8a7a'], green: ['#1f6a44', '#8fe0a8'], pink: ['#d8508f', '#ffc0dc'], black: ['#17181b', '#6a7078'] };
function wearGlasses(B, [front, edge]) {
  const f = fin(front, .28), e = fin(edge, .35), CY = 1.3055, bow = (x) => -.1035 + Math.max(0, Math.abs(x) - .012) * .20;
  for (const s of [-1, 1]) {
    const ring = (k, dz) => { const o = [], n = 40; for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.2832, c = Math.cos(a), q = Math.sin(a), rx = Math.sign(c) * Math.pow(Math.abs(c), .46), ry = Math.sign(q) * Math.pow(Math.abs(q), .46), x = .0335 + rx * .0262 * k * (.98 + .02 * ry), y = CY + ry * .0170 * k + (x - .0335) * .07; o.push([s * x, y, bow(x) + dz]); } return s > 0 ? o : o.reverse(); };
    B.tube(ring(1, 0), .00205, f, 7, { closed: true }); B.tube(ring(1.075, .0010), .0014, e, 6, { closed: true });
    const arm = [[.0590, CY + .009, -.0930], [.0675, CY + .0105, -.082], [.0745, CY + .011, -.050], [.0785, CY + .011, -.005], [.0795, CY + .007, .016], [.0775, CY - .012, .029]].map((p) => [s * p[0], p[1], p[2]]); B.tube(arm, (t) => .0026 - t * .0008, f, 7, { flat: 1.7 });
  }
  B.tube([[-.0098, CY + .005, -.1035], [-.005, CY + .0085, -.105], [0, CY + .0095, -.1055], [.005, CY + .0085, -.105], [.0098, CY + .005, -.1035]], .0021, f, 7);
}
export const HAT_LINE = { none: 0, bow: 0, crown: 0, cap: 1.32, bucket: 1.45, beanie: 1.62, straw: 1.3, chef: 1.12, cowboy: 1.32, pirate: 1.32, wizard: 1.32 };
export function headgear(hat, hairCol, glasses, skin = '#f9d3ba') {
  const B = new Build(), RX = .0845, RZ = .1065, HY = 1.355, HZ = .010, tau = Math.PI * 2;
  const face = (x, y) => { let z = -.125; for (let i = 0; i < 30; i++) z += Math.max(0, head(x, y, z)) * .9; return z; }; // where the skin is
  // a big happy grin: a dark open mouth, a row of small teeth, and lips round it
  const WIDE = .0245, up = (x) => 1.2572 + x * x * 11, open = (x) => .0122 * Math.pow(Math.max(0, 1 - (x / WIDE) ** 2), .75), on = (x, y, off) => [x, y, face(x, y) - off], lips = new THREE.Color(skin).multiply(C2.setRGB(.97, .66, .62));
  B.sheet(20, 6, (u, v) => { const x = (.5 - u) * 2 * WIDE; return on(x, up(x) - open(x) * v, .0008); }, fin('#4a1518', .5), (u, v) => C2.set(v > .62 ? '#b8505a' : '#3c0f12'));
  B.sheet(56, 4, (u, v) => { const x = (.5 - u) * 2 * WIDE * .84, k = Math.abs(Math.sin(x / .0056 * Math.PI)); return on(x, up(x) - .0004 - (open(x) * .46) * v * (.86 + .14 * Math.sqrt(k)), .0014 + .0006 * k); }, fin('#f6f1e4', .18), (u) => { const k = Math.abs(Math.sin((.5 - u) * 2 * WIDE * .84 / .0056 * Math.PI)); return C2.set('#f6f1e4').multiplyScalar(.62 + .38 * Math.min(1, k * 3)); });
  for (const low of [0, 1]) { const lip = []; for (let i = 0; i <= 18; i++) { const x = (i / 18 - .5) * 2 * WIDE, y = up(x) - low * open(x) + (low ? -.0008 : .0008); lip.push(on(x, y, .0004)); } B.tube(lip, (t) => .0005 + (low ? .0019 : .0010) * Math.sin(t * Math.PI), fin('#' + lips.getHexString(), .42), 7); }
  // eyes that catch the light, brows and lashes
  for (const s of [-1, 1]) { const e = .0134, P = []; for (const [t, c] of [[0, '#050506'], [.2, '#050506'], [.21, '#4a4a38'], [.36, '#77816f'], [.47, '#2b3433'], [.49, '#efe9e4'], [.9, '#e9dcd6'], [1.4, '#d9b8ae']]) P.push([Math.sin(t) * e, Math.cos(t) * e, fin(c, .05)]); B.at(mul(M4(s * .0305, 1.309, -.0735), aim(0, 0, 0, s * -.02, -.02, -1))).lathe(P.map((q) => [q[0], q[1], q[2]]).reverse(), fin('#efe9e4', .05), 18).at();
    const br = [], la = []; for (let i = 0; i <= 6; i++) { const t = i / 6; br.push([s * lerp(.0145, .046, t), 1.3305 + Math.sin(t * 2.5) * .0052 - t * .005, 0]); br[i][2] = face(br[i][0], br[i][1]) - .0002; la.push([s * lerp(.0185, .0435, t), 1.3125 + Math.sin(t * Math.PI) * .0032, 0]); la[i][2] = face(la[i][0], la[i][1]) - .0004; } B.tube(br, (t) => .0021 * Math.sin(.5 + t * 2.4), fin(hairCol, .8, 0, L.felt, .4, 1, 90), 6, { flat: .6 }); B.tube(la, (t) => .0012 * Math.sin(.3 + t * 2.6), fin('#1a100a', .6), 5); }
  if (GLASSES[glasses]) wearGlasses(B, GLASSES[glasses]);
  const tilt = (y = 0, a = .1, z = 0) => M4(0, HY + y, HZ + z, a), pt = (a, rx, rz, y) => [-Math.sin(a) * rx, y, -Math.cos(a) * rz]; // a=0 is the front
  const shell = (h, prof, f, tint, { nu = 36, nv = 12, rx = RX, rz = RZ, warp } = {}) => B.sheet(nu, nv, (u, v) => { const a = u * tau, [r, y] = prof(v, a), q = pt(a, rx * r, rz * r, y * h); return warp ? warp(q, a, v) : q; }, f, tint);
  const dk = (c, k) => new THREE.Color(c).multiplyScalar(k), dome = (p = 2.4) => (v) => [Math.pow(1 - Math.pow(v, p), 1 / p * 1.05), Math.pow(v, 1)];
  const seams = (c, n, w = .012) => (u) => { const q = Math.abs(((u * n) % 1) - .5) * 2; return dk(c, q > 1 - w * n ? .5 : 1); };
  const band = (y0, y1, k, f, nu = 36) => shell(1, (v) => [k + .006 * Math.sin(v * Math.PI), lerp(y0, y1, v)], f, null, { nu, nv: 3 });
  switch (hat) {
    case 'cap': { const c = '#cf2a24', f = fin(c, .85, 0, L.cloth, .12, 9, 3.5); B.at(tilt(-.012, .06)); const h = .098; shell(h, (v, a) => { const d = dome(2.3)(v), s = Math.abs(Math.sin(a * 3)); return [d[0] * (1.02 - .012 * Math.pow(1 - s, 6)), d[1]]; }, f, (u) => { const s = Math.abs(((u * 6) % 1) - .5) * 2; return dk(c, s > .975 ? .45 : s > .9 && s < .925 ? .72 : 1); }, { nu: 72, nv: 12 }); B.at(tilt(h - .012, .06)).at(mul(tilt(-.012, .06), M4(0, h - .001, 0))).ball(.0065, fin(c, .7, 0, L.cloth, .1, 2, 40), 12, .55); B.at(tilt(-.012, .06)); band(-.006, .012, 1.012, fin('#8f1a17', .85, 0, L.cloth, .2, 12, 40));
      const brim = (lo) => (u, v) => { const a = (u - .5) * 2.25 * (lo ? -1 : 1), q = pt(a, RX * 1.01, RZ * 1.01, .0), e = Math.pow(Math.cos(a * .72), .7) * .078 * v; return [q[0] * (1 + .10 * v), -.002 - a * a * .017 * (.35 + v) - e * .16 - (lo ? .0028 : 0) * Math.sin(Math.min(1, v * 1.02) * Math.PI * .5), q[2] - e]; }; B.sheet(22, 8, (u, v) => brim(false)(1 - u, 1 - v), fin('#b8221d', .8, 0, L.cloth, .1, 6, 4), (u, v) => dk('#b8221d', Math.abs(v * 7 % 1 - .5) < .07 ? .7 : 1)); B.sheet(22, 8, (u, v) => brim(true)(1 - u, 1 - v), fin('#3b3f45', .9, 0, L.cloth, .1, 6, 4));
      // the gap at the back with its strap, because that is the side you see most
      B.sheet(14, 5, (u, v) => { const a = Math.PI + (u - .5) * .92, y = .006 + v * .036 * Math.pow(Math.sin(u * Math.PI), .6), t = y / h, d = dome(2.3)(clamp(t, 0, 1)); return pt(a, RX * d[0] * 1.028, RZ * d[0] * 1.028, y); }, fin(hairCol, .7, 0, L.cane, .3, .2, .2), () => dk(hairCol, .45)); const arc = []; for (let i = 0; i <= 14; i++) { const u = i / 14, y = .006 + .036 * Math.pow(Math.sin(u * Math.PI), .6), d = dome(2.3)(y / h); arc.push(pt(Math.PI + (u - .5) * .92, RX * d[0] * 1.03, RZ * d[0] * 1.03, y)); } B.tube(arc, .0022, fin('#8f1a17', .8, 0, L.cloth, .2, 1, 60), 5);
      B.sheet(12, 2, (u, v) => pt(Math.PI + (u - .5) * 1.0, RX * 1.036, RZ * 1.036, -.005 + v * .015), fin('#a5201b', .8, 0, L.cloth, .2, 3, .6)); B.at(mul(tilt(-.012, .06), M4(.012, .0025, RZ * 1.038))).box(.011, .012, .0025, fin('#c9ced3', .2, 1), .001).at(); break; }
    case 'bucket': { const c = '#6f9a52', f = fin(c, .92, 0, L.cloth, .16, 12, 4); B.at(tilt(-.022, .05)); shell(.100, (v) => (v < .8 ? [lerp(1.04, .86, v / .8), v / .8 * .98] : [lerp(.86, 0, (v - .8) / .2), .98 + .02 * (v - .8) / .2]), f, (u, v) => dk(c, Math.abs(v - .8) < .04 ? .62 : seams(c, 2, .004)(u).g / new THREE.Color(c).g), { nu: 44, nv: 15 }); const br = (d) => (v, a) => [lerp(1.03, 1.52, v), -lerp(0, .040, Math.pow(v, 1.2)) - .004 * Math.sin(a * 3 + 1) * v + d]; shell(1, (v, a) => br(0)(1 - v, a), fin(c, .92, 0, L.cloth, .16, 14, 3), (u, v) => dk(c, Math.abs(v * 6 % 1 - .5) < .09 ? .74 : 1), { nu: 44, nv: 12 }); shell(1, (v, a) => br(-.0025)(v, a), fin('#54783c', .92, 0, L.cloth, .16, 14, 3), null, { nu: 44, nv: 4 }); band(-.008, .013, 1.035, fin('#4d6e38', .9, 0, L.cloth, .2, 16, 40)); for (const s of [-1, 1]) for (const q of [-.12, .12]) B.at(mul(tilt(-.022, .05), M4(s * RX * .985, .03, q * .1, 0, 0, Math.PI / 2 - s * .15))).ring(.0035, .0011, fin('#b9bec3', .25, 1), 12, 5); B.at(); break; }
    case 'beanie': { const c = '#3f86cf', f = fin(c, .95, 0, L.rib, 1.6, 7, 4.2); B.at(tilt(-.034, .10)); shell(.132, (v, a) => { const d = dome(2.2)(v); return [d[0] * (1.045 + .006 * Math.sin(a * 5 + v * 4)) + .0, d[1]]; }, f, (u, v) => dk(c, 1 - .15 * v), { nu: 48, nv: 14 }); shell(1, (v) => [1.075 + .035 * Math.sin(v * Math.PI), lerp(-.012, .036, v)], fin('#2a62a6', .95, 0, L.rib, 1.8, 7, 1), null, { nu: 48, nv: 6 }); const R = rng(2), pm = mul(tilt(-.034, .10), M4(0, .146, 0)); B.at(pm).ball(.019, fin('#e8ecef', .95, 0, L.felt, .5, 3, 30), 14); for (let i = 0; i < 90; i++) { const d = dirv(R() - .5, R() - .4, R() - .5), q = d.clone().multiplyScalar(.016), e = d.clone().multiplyScalar(.027 + R() * .005); e.y -= .003; B.tube([q, e], (t) => .0024 - t * .001, fin(i % 3 ? '#f7f9fa' : '#d5dde3', .95, 0, L.felt, 0, 1, 20), 4, { caps: false }); } B.at(); break; }
    case 'straw': { const c = '#dcb667', f = fin(c, .75, 0, L.straw, .8, 5, 1.6); B.at(tilt(-.012, .06)); shell(.092, (v) => { const d = dome(3.4)(v); return [d[0] * (1.02 - .06 * v), d[1]]; }, f, null, { nu: 40, nv: 13 }); const br = (d, dir) => (v, a) => { const q = dir ? 1 - v : v; return [lerp(1.0, 1.98 + .03 * Math.sin(a * 5) + .015 * Math.sin(a * 23), q), -.004 - .020 * q * q * Math.cos(a * 2) * .9 - .010 * q + d]; }; shell(1, br(0, 1), fin(c, .75, 0, L.straw, .8, 13, 2.4), (u, v) => dk(c, .86 + .16 * Math.sin(v * 40)), { nu: 60, nv: 10 }); shell(1, br(-.003, 0), fin('#b8934c', .8, 0, L.straw, .8, 13, 2.4), null, { nu: 60, nv: 6 }); band(-.008, .024, 1.035, fin('#b3222a', .5, 0, L.cloth, .1, 14, 40)); B.sheet(4, 6, (u, v) => { const q = pt(Math.PI - .5 - u * .16 - v * .05, RX * 1.09 + v * .02, RZ * 1.09 + v * .02, .018 - v * .038); return q; }, fin('#b3222a', .5, 0, L.cloth, .1, 2, 4), null, true); B.at(); break; }
    case 'bow': { const c = '#ee4f97', f = fin(c, .32, 0, L.cloth, .04, 3, 3); B.at(mul(M4(0, 1.412, .030, .42), M4(0, 0, 0, 0, 0, 0))); for (const s of [-1, 1]) { B.sheet(12, 12, (u, v) => { const a = u * tau, r = Math.pow(Math.sin(v * 2.5 + .22), .8); return [s * (.006 + v * .062), Math.sin(a) * r * .030 * (1 + .12 * Math.sin(v * 9 + a * 2)) * s + v * .008, Math.cos(a) * r * .014 + .004 * Math.sin(a * 3 + v * 6)]; }, f, (u, v) => dk(c, .55 + .5 * smooth(0, .5, v)), true); B.sheet(4, 8, (u, v) => [s * (.004 + v * .040 + (u - .5) * (.016 + v * .02)), -.004 - v * .058 + .004 * Math.sin(v * 7), .010 + v * .030 + .003 * Math.sin(u * 9 + v * 5)], f, (u, v) => dk(c, .75 + .25 * v), true); } B.ball(.0125, f, 14, 1.1); B.at(); break; }
    case 'chef': { const c = '#f4f3ef', f = fin(c, .9, 0, L.cloth, .08, 14, 3); B.at(tilt(.002, .04)); shell(.075, (v) => [1.02 + .02 * v, v], f, (u) => dk(c, .93 + .07 * Math.sin(u * 200)), { nu: 40, nv: 4 }); B.at(mul(tilt(.075, .04))); shell(1, (v, a) => { const p = Math.abs(Math.sin(a * 11)), r = Math.sin(Math.pow(v, .72) * Math.PI * .93 + .19), pl = (1 - .085 * (1 - p) * (1 - v * .35)); return [(.80 + .78 * r) * pl * Math.sqrt(Math.max(0, 1 - Math.pow(v, 5))), .092 * (1 - Math.pow(1 - v, 2.1)) + .014 * Math.sin(a * 2 + 1) * v + .008 * Math.sin(a * 5)]; }, f, (u, v) => dk(c, lerp(.72, 1, Math.min(1, Math.abs(Math.sin(u * tau * 11)) * 1.6 + v * .3))), { nu: 88, nv: 16 }); B.at(); break; }
    case 'cowboy': { const c = '#8a5a30', f = fin(c, .72, 0, L.felt, .25, 5, 2); B.at(tilt(-.010, .05)); shell(.112, (v, a) => { const d = dome(4)(v); return [d[0] * (1.02 - .13 * v), d[1]]; }, f, (u, v) => dk(c, .8 + .2 * v), { nu: 40, nv: 15, warp: (q, a, v) => { const k = smooth(.55, 1, v), z = q[2] / RZ, x = q[0] / RX; q[1] -= k * .030 * Math.exp(-x * x * 9) * (z < .5 ? 1 : .6); q[0] *= 1 - .20 * k * smooth(.2, -.8, z); return q; } }); const br = (d, dir) => (v, a) => { const q = dir ? 1 - v : v, s = Math.pow(Math.abs(Math.sin(a)), 2.5); return [lerp(1.0, 1.78 - .12 * s, q), -.004 + q * q * (.046 * s - .020 * (1 - s)) + d]; }; shell(1, br(0, 1), f, (u, v) => dk(c, v < .06 ? .6 : 1), { nu: 56, nv: 10 }); shell(1, br(-.004, 0), fin('#6d4522', .8, 0, L.felt, .25, 5, 2), null, { nu: 56, nv: 6 }); band(-.008, .017, 1.03, fin('#3a2212', .45, 0, L.cloth, .1, 12, 30)); for (let i = 0; i < 10; i++) { const q = pt(i / 10 * tau + .3, RX * 1.052, RZ * 1.052, .009); B.at(mul(tilt(-.010, .05), M4(...q))).ball(.0042, fin('#cfd3d7', .2, 1), 8); } B.at(); break; }
    case 'pirate': { const c = '#1d1c21', f = fin(c, .85, 0, L.felt, .25, 6, 2), g = fin('#d9ab3c', .3, 1, L.thread, .2, 2, 30); B.at(tilt(-.010, .05)); shell(.086, (v) => { const d = dome(2.8)(v); return [d[0] * 1.02, d[1]]; }, f, null, { nu: 36, nv: 10 }); const ed = [], br = (d, dir) => (v, a) => { const q = dir ? 1 - v : v, tri = Math.cos(1.5 * (((a + Math.PI / 3 + tau) % (tau / 3)) - Math.PI / 3)), up = Math.pow(Math.abs(tri), 1.0); return [lerp(1.0, 1.72 - .50 * up, Math.pow(q, .8)), -.004 + q * (.022 + .072 * up) + d]; }; shell(1, br(0, 1), fin('#26242b', .85, 0, L.felt, .25, 6, 2), null, { nu: 72, nv: 8 }); shell(1, br(-.004, 0), f, null, { nu: 72, nv: 8 }); for (let i = 0; i < 72; i++) { const a = i / 72 * tau, [r, y] = br(0, 0)(1, a); ed.push(pt(a, RX * r, RZ * r, y)); } B.tube(ed, .0036, g, 6, { closed: true, up: [0, 1, 0] });
      const s = (m, r, fz, sy) => B.at(mul(tilt(-.010, .05), M4(0, .052, -RZ * 1.275, -.32), m)).ball(r, fz, 14, sy), w = fin('#f3efe2', .5), k = fin('#141317', .7); s(M4(0, .008, 0, 0, 0, 0, [1, 1, .35]), .017, w); s(M4(0, -.009, 0, 0, 0, 0, [1, .8, .4]), .0095, w); for (const e of [-1, 1]) s(M4(e * .0065, .007, -.0052, 0, 0, 0, [1, 1, .4]), .0046, k); s(M4(0, -.001, -.0055, 0, 0, 0, [1, 1, .4]), .002, k); B.at(); break; }
    case 'wizard': { const c = '#4a2a9c', f = fin(c, .7, 0, L.stars, .0, 2, 2.2); B.at(tilt(-.010, .06)); shell(.32, (v, a) => { const wr2 = 1 + .035 * Math.sin(v * 38 + Math.sin(a) * 1.2) * smooth(.15, .4, v); return [1.02 * Math.pow(1 - v, .86) * wr2 + .008, v]; }, f, (u, v) => dk(c, .85 + .25 * Math.sin(v * 38 + 1)), { nu: 32, nv: 34, warp: (q, a, v) => { const k = Math.max(0, v - .42); q[2] += k * k * .30; q[1] -= k * k * .16; q[0] += k * k * .16; return q; } }); const br = (d, dir) => (v, a) => { const q = dir ? 1 - v : v; return [lerp(1.0, 1.82, q), -.004 - .020 * q + .010 * q * Math.sin(a * 2 + .6) + .006 * q * Math.sin(a * 5) + d]; }; shell(1, br(0, 1), f, null, { nu: 56, nv: 8 }); shell(1, br(-.003, 0), fin('#2f1a6b', .8, 0, L.cloth, .1, 14, 3), null, { nu: 56, nv: 5 }); band(-.008, .021, 1.03, fin('#d6a83a', .35, .8, L.cloth, .1, 12, 30)); B.at(); break; }
    case 'crown': { const g = fin('#ffb838', .2, .88, L.brushed, .04, 6, 20), n = 8; B.at(tilt(.010, .05)); const top = (a) => { const q = Math.abs(((a / tau * n) % 1) - .5) * 2; return .026 + .036 * Math.pow(1 - q, 1.15); }; for (const d of [0, 1]) shell(1, (v, a) => { const y = d ? lerp(top(a), -.004, v) : lerp(-.004, top(a), v); return [(d ? 1.045 : 1.085) + y * 1.1, y]; }, g, null, { nu: 96, nv: 5 }); for (const [y, r] of [[-.004, .0036], [.018, .0022]]) { const q = []; for (let i = 0; i < 48; i++) q.push(pt(i / 48 * tau, RX * (1.09 + y), RZ * (1.09 + y), y)); B.tube(q, r, g, 6, { closed: true, up: [0, 1, 0] }); } for (let i = 0; i < n; i++) { const a = (i + .5) / n * tau, y = .064, p = pt(a, RX * (1.065 + y * 1.1), RZ * (1.065 + y * 1.1), y), j = pt(a, RX * 1.115, RZ * 1.115, .007); B.at(mul(tilt(.010, .05), M4(...p))).ball(.0055, fin('#f7f3ea', .12, .1), 12); B.at(mul(tilt(.010, .05), M4(...j, 0, -a))).ball(.0058, fin(['#c4102e', '#1448c8', '#0f8f4a'][i % 3], .04, .15), 12, 1.1); } B.at(); break; }
  }
  return B.at().geometry();
}
