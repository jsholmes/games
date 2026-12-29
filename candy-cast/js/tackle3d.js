// The rods, reels, hooks and lines as real 3D things, and the product photos for the shop.
// Everything is built from turned, bent and flat parts (see mesh3d.js), in real sizes, in metres.
//
// Rod space: +Y runs from the butt to the tip, +Z is the top side when the rod is held out flat, +X is the right side.
import * as THREE from '../lib/three.module.min.js';
import { Build, fin, L, M4, aim, mul, surfMaterial, clamp, lerp, smooth, rng } from './mesh3d.js';
import { ROD_BY_ID, REEL_BY_ID, LINE_BY_ID, HOOK_BY_ID } from './tackle.js';

export const ROD_BONES = 22;
// Reels that sit on top of the rod. The others hang underneath.
export const onTop = (type) => type === 'cast' || type === 'conv' || type === 'electric' || type === 'spincast' || type === 'can';

// Finishes used a lot
const chrome = fin('#d5d9dd', .16, 1, L.brushed, .05, 3, 60), steel = fin('#9ea4aa', .32, 1, L.brushed, .1, 3, 60), dark = fin('#1b1d20', .42, 0), rubber = fin('#17181a', .8, 0, L.eva, .1, 4, 40);
const metal = (c, r = .28) => fin(c, r, 1, L.brushed, .06, 3, 60), paint = (c, r = .25) => fin(c, r, 0);
const cork = fin('#d3a877', .82, 0, L.cork, .35, 3, 38), eva = fin('#26282b', .88, 0, L.eva, .2, 3, 30), gloss = fin('#0c0c0e', .08, 0);
const wound = (c, w = 60) => fin(c, .45, 0, L.wound, .35, 6, w);

// Where the hands and the reel go on each sort of rod, measured from the butt in metres.
function layout(look, reel) {
  const k = look.kind, t = reel.type;
  let o = { seat: .30, hand: .30, back: .02, foreEnd: .46, under: !onTop(t) };
  if (k === 'twig' || k === 'cane') o = { ...o, seat: .30, hand: t === 'can' ? .22 : .3, foreEnd: .42 };
  else if (k === 'tenkara') o = { ...o, seat: .07, hand: .22, foreEnd: .32 };
  else if (k === 'ice') o = { ...o, seat: .15, hand: .15, foreEnd: .22 };
  else if (k === 'surf') o = { ...o, seat: .68, hand: .68, foreEnd: .92 };
  else if (k === 'popping') o = { ...o, seat: .50, hand: .50, foreEnd: .74 };
  else if (k === 'jig') o = { ...o, seat: .42, hand: .42, foreEnd: .62 };
  else if (k === 'boat' || k === 'standup' || k === 'bentbutt') o = { ...o, seat: .30, hand: .45, foreEnd: .60 };
  else if (k === 'casting') o = { ...o, foreEnd: .42 };
  if (t === 'fly' || t === 'pin') { o.hand = Math.max(.2, o.seat); o.seat = Math.min(o.seat, o.hand - .13); }
  if ((t === 'cast' || t === 'spincast') && k !== 'twig' && k !== 'cane' && o.hand === o.seat) o.hand = o.seat - .062;
  if ((t === 'conv' || t === 'electric') && !['boat', 'standup', 'bentbutt'].includes(k)) { o.hand = o.seat + .15; o.foreEnd = Math.max(o.foreEnd, o.seat + .26); }
  return o;
}

// Builds a rod. Gives its mesh data, its length, where hands go, and where each line guide is.
export function buildRod(item, reelItem, { short = 0, fat = 1 } = {}) {
  const k = item.look, reel = reelItem || REEL_BY_ID.spin3000, lay = layout(k, reel), B = new Build(), len = short || k.len, side = lay.under ? -1 : 1, spinny = reel.type === 'spin';
  const hStart = short ? Math.min(lay.foreEnd, short * .42) : lay.foreEnd, sc = short ? hStart / lay.foreEnd : 1; if (short) { for (const q of ['seat', 'hand', 'foreEnd']) lay[q] *= sc; }
  const R0 = k.r0 * fat, R1 = k.r1 * Math.sqrt(fat), rad = (y) => { const t = clamp(y / len, 0, 1); return lerp(R0, R1, Math.pow(t, k.kind === 'cane' || k.kind === 'twig' ? 1 : .8)); };
  // the blank
  const kinds = { twig: [.85, L.bark, .9, 2, 9], cane: [.3, L.cane, .25, 2, 5], splitcane: [.14, L.cane, .05, 6, 6], carbon: [.12, L.carbon, .03, 2, 40], glass: [.1, L.plain, 0, 1, 10], candycane: [.12, L.candy, 0, 1, 9], gold: [.2, L.brushed, .03, 2, 60], star: [.13, L.stars, 0, 1, 14] };
  const [ro, la, bu, ru, rv] = kinds[k.kind] || [.14, L.plain, 0, 1, 10];
  const blank = fin(k.col, ro, k.kind === 'gold' ? .95 : k.kind === 'glass' ? .1 : 0, la, bu, ru, rv), wrap = fin(k.wrap, .14, 0, L.thread, .06, 6, 90), trim = metal('#d9b44a', .22), pts = [], n = short ? 18 : 34, r = rng(4);
  const knots = k.kind === 'cane' ? Array.from({ length: 14 }, (_, i) => .1 + i * .235) : null, wob = k.kind === 'twig';
  const wb = (y) => (wob ? [Math.sin(y * 7.1) * .006 + Math.sin(y * 17) * .0025, Math.cos(y * 5.3) * .005 + Math.sin(y * 23) * .002] : [0, 0]);
  if (wob) { // a real stick: crooked, with stubs where twigs were
    for (let i = 0; i <= 40; i++) { const y = len * i / 40, w = wb(y); pts.push([w[0], y, w[1]]); }
    B.tube(pts, (t) => rad(t * len) * (1 + Math.sin(t * 61) * .07 + Math.sin(t * 23) * .06), blank, 9);
    for (const [y, a, l] of [[.62, 1.9, .035], [.86, 4.4, .05], [1.12, .6, .03], [1.33, 3, .06]]) if (y < len) { const w = wb(y), q = rad(y); B.tube([[w[0], y, w[1]], [w[0] + Math.cos(a) * l * .5, y + l * .5, w[1] + Math.sin(a) * l * .5], [w[0] + Math.cos(a) * l * .8, y + l * 1.1, w[1] + Math.sin(a) * l * .8]], (t) => q * lerp(.6, .3, t), blank, 6); }
  } else {
    const ys = []; for (let i = 0; i <= n; i++) ys.push(lerp(k.kind === 'bentbutt' ? .3 : .02, len, i / n));
    if (knots) for (const q of knots) if (q < len) ys.push(q - .006, q, q + .006);
    if (k.kind === 'travel') for (let i = 1; i < 5; i++) ys.push(len * i * .2 - .001, len * i * .2);
    ys.sort((a, b) => a - b);
    const bump = (y) => (knots && knots.some((q) => Math.abs(q - y) < .001) ? 1.16 : 1) * (k.kind === 'travel' ? 1 + .1 * (1 - (y / len * 5) % 1) : 1);
    B.lathe(ys.map((y) => [rad(y) * bump(y), y]), blank, k.kind === 'splitcane' ? 6 : 10);
    if (knots) for (const q of knots) if (q < len) B.lathe([[rad(q) * 1.17, q - .002], [rad(q) * 1.2, q], [rad(q) * 1.17, q + .002]], fin('#7a5426', .5), 10);
    if (k.kind === 'travel') for (let i = 1; i < 5; i++) { const y = len * i * .2; B.lathe([[rad(y) * 1.16, y - .02], [rad(y) * 1.2, y - .018], [rad(y) * 1.2, y + .002], [rad(y), y + .003]], wrap, 10); }
    if (k.kind === 'splitcane') for (let y = .55; y < len; y += .16) B.lathe([[rad(y) * 1.12, y], [rad(y) * 1.2, y + .001], [rad(y) * 1.2, y + .004], [rad(y) * 1.12, y + .005]], wrap, 8);
  }
  // the grips
  const g = k.grip, gm = g === 'cork' ? cork : g === 'eva' ? eva : null, gr = Math.max(.0115, R0 * 1.55) * (short ? 1.25 : 1), seat = lay.seat, sR = Math.max(.0095, R0 * 1.25) * (short ? 1.25 : 1);
  const grip = (a, b, r0, r1, f) => { const q = [], m = 8; q.push([R0, a]); for (let i = 0; i <= m; i++) { const t = i / m, e = Math.min(1, Math.sin(clamp(t * m * .8, 0, 1) * 1.57)) * Math.min(1, Math.sin(clamp((1 - t) * m * .8, 0, 1) * 1.57)); q.push([lerp(R0 * 1.05, lerp(r0, r1, t) * (1 - .06 * Math.sin(t * Math.PI)), .5 + .5 * e), lerp(a, b, t)]); } q.push([R0 * .8, b]); B.lathe(q, f, 14); };
  if (g === 'bark' || g === 'cord') {
    if (g === 'cord') B.lathe([[rad(.04), .04], [rad(.04) + .0022, .043], [rad(.4) + .0022, .4], [rad(.4), .403]], fin(k.wrap, .8, 0, L.thread, .8, 5, 14), 12);
    B.lathe([[rad(seat) + .001, seat - .034], [rad(seat) + .003, seat - .032], [rad(seat) + .003, seat - .012], [rad(seat) + .001, seat - .01]], fin('#c8b185', .9, 0, L.thread, .9, 3, 18), 10);
    B.lathe([[rad(seat) + .001, seat + .01], [rad(seat) + .003, seat + .012], [rad(seat) + .003, seat + .032], [rad(seat) + .001, seat + .034]], fin('#c8b185', .9, 0, L.thread, .9, 3, 18), 10);
  } else {
    const fly = reel.type === 'fly' || reel.type === 'pin' || k.kind === 'tenkara', a = seat - .062 * sc, b = seat + .062 * sc;
    if (k.kind === 'bentbutt') { // a curved aluminium butt with a cross at the end for the belt cup
      const off = -.09, q = []; for (let i = 0; i <= 14; i++) { const t = i / 14; q.push([0, t * (a + .01), off * Math.pow(1 - smooth(.1, .85, t), 1)]); }
      B.tube(q, .0125, metal('#d9a227', .25), 12); B.at(M4(0, 0, off)).rod(.0155, .0155, -.004, .035, metal('#b8bec4'), 14).at();
    } else if (!fly && a > .05) { grip(.03, a - .002, gr * 1.12, gr, gm); B.rod(gr * .7, gr * 1.18, 0, .03, k.kind === 'boat' || k.kind === 'standup' ? metal('#b8bec4') : rubber, 14, .003); } else if (!fly) B.rod(gr, gr, 0, a, gm, 14, .003);
    // reel seat: tube, two hoods and a screw ring
    const sm = k.kind === 'gold' || k.kind === 'bentbutt' || k.kind === 'standup' || k.kind === 'candycane' ? metal('#d9a227', .22) : k.kind === 'splitcane' || k.kind === 'fly' ? fin('#7a4a24', .2, 0, L.cane, 0, 2, 14) : k.kind === 'star' ? metal('#8a6ad0', .3) : fin('#1d1f23', .3, 0, L.carbon, .02, 2, 30);
    B.lathe([[sR * .9, a], [sR, a + .002], [sR, b - .002], [sR * .9, b]], sm, 14);
    for (const [p, q] of [[a, a + .02 * sc], [b - .024 * sc, b - .002]]) B.lathe([[sR, p], [sR * 1.16, p + .001], [sR * 1.22, (p + q) / 2], [sR * 1.16, q - .001], [sR, q]], k.kind === 'gold' || k.kind === 'star' ? trim : steel, 14);
    B.lathe([[sR, b - .028 * sc], [sR * 1.14, b - .0275 * sc, fin('#cfd3d7', .3, 1, L.knurl, .3, 3, 40)], [sR * 1.14, b - .0245 * sc], [sR, b - .024 * sc]], steel, 14);
    if (k.kind === 'casting') B.at(M4(0, seat - .03, -sR)).tube([[0, .012, 0], [0, .004, -.008], [0, -.004, -.018], [0, -.002, -.023]], (t) => .0045 - t * .0015, dark, 8, { flat: 1.4 }).at();
    if (fly && a > .08) grip(.03, a - .002, gr * 1.1, gr, gm); else if (fly) B.rod(sR * 1.1, sR * 1.1, a - .008, a, steel, 14);
    if (fly) { const q = [], m = 12, y0 = b + .002, y1 = Math.max(lay.foreEnd, lay.hand + .09); q.push([R0, y0]); for (let i = 0; i <= m; i++) { const t = i / m; q.push([gr * (1 + .14 * Math.sin(t * 9.2 + .5) * (1 - t * .5) - .35 * smooth(.8, 1, t)) * smooth(-.12, .06, t), lerp(y0, y1, t)]); } q.push([R0 * .9, y1 + .001]); B.lathe(q, cork, 14); } else {
      grip(b + .002, lay.foreEnd, gr * .98, gr * (k.kind === 'boat' || k.kind === 'standup' || k.kind === 'bentbutt' ? 1.2 : .78), gm);
    }
    const y0 = Math.max(lay.foreEnd, fly ? lay.hand + .09 : 0) + .002; B.lathe([[rad(y0) * 1.5, y0], [rad(y0) * 1.6, y0 + .001, trim], [rad(y0) * 1.5, y0 + .004, wrap], [rad(y0) * 1.14, y0 + .012], [rad(y0) * 1.12, y0 + .05 * sc, trim], [rad(y0) * 1.12, y0 + .053 * sc], [rad(y0), y0 + .054 * sc]], trim, 10);
  }
  // line guides, wrapped on with thread and varnished
  const guides = [], wire = k.kind === 'gold' || k.kind === 'star' || k.kind === 'bentbutt' ? metal('#e0b84a', .18) : metal('#c3c8cd', .2), ringM = fin('#22262b', .08, 0);
  const y0 = (lay.foreEnd + (short ? .06 : k.kind === 'ice' ? .1 : .3)), gn = k.guides === 'none' ? 0 : short ? 4 : k.guides === 'loops' ? 5 : k.guides === 'roller' ? 5 : k.guides === 'fly' ? 9 : k.kind === 'ice' ? 4 : k.kind === 'surf' || k.kind === 'boat' ? 6 : 8;
  for (let i = 0; i < gn; i++) {
    const t = i / gn, y = lerp(y0, len, 1 - Math.pow(1 - t, 1.35)), rb = rad(y), fatG = short ? 1.7 : 1, w = wb(y);
    const rr = (k.guides === 'loops' ? .0055 : k.guides === 'roller' ? .009 : k.guides === 'fly' ? lerp(.0065, .003, Math.sqrt(t)) : spinny ? lerp(.0062 + reel.look.size * .33, .0034, Math.pow(t, .55)) : lerp(.0075, .0032, Math.pow(t, .7))) * fatG;
    const h = rb + rr + (k.guides === 'fly' ? .001 : spinny ? rr * 1.1 : rr * .55), foot = rr * 1.5 + .006, c = [w[0], y, w[1] + side * h];
    if (k.guides === 'roller') {
      const a = B; a.at(M4(w[0], y, 0)); for (const x of [-1, 1]) a.at(mul(M4(w[0] + x * .0085, y, side * (rb + .009)), M4(0, 0, 0, 0, Math.PI / 2))).box(.02, .026, .0022, wire, .004);
      a.at(mul(M4(w[0], y, side * (rb + .012)), M4(0, 0, 0, 0, 0, Math.PI / 2))).lathe([[0, -.0075], [.0066, -.0075], [.0046, -.003], [.0046, .003], [.0066, .0075], [0, .0075]], chrome, 12).at(); c[2] = side * (rb + .0175);
    } else {
      B.at(M4(...c)).ring(rr, rr * .13 + .0004 * fatG, k.guides === 'loops' ? wire : ringM, short ? 16 : 12, 5);
      if (k.guides !== 'loops' && k.guides !== 'fly') B.ring(rr * 1.16, rr * .1 + .0003 * fatG, wire, short ? 16 : 12, 4);
      B.at(); const wr = .0007 * fatG + rr * .05, q = side;
      for (const x of k.guides === 'loops' ? [0] : [-1, 1]) B.tube([[w[0] + x * rr * .25, y - foot, w[1] + q * rb], [w[0] + x * rr * .75, y - rr * .6, w[1] + q * (h - rr * .75)], [w[0] + x * rr * .8, y, w[1] + q * (h - rr * .5)]], wr, wire, 4, { caps: false });
      B.tube([[w[0], y, w[1] + q * (h - rr)], [w[0], y + foot * .5, w[1] + q * rb * 1.2], [w[0], y + foot, w[1] + q * rb]], wr, wire, 4, { caps: false });
    }
    const wrF = k.guides === 'loops' ? fin(k.wrap, .7, 0, L.thread, .5, 3, 24) : wrap;
    for (const e of k.guides === 'loops' ? [0] : [-1, 1]) { const yy = y + e * foot, hh = k.guides === 'loops' ? .006 : .009 * (short ? .8 : 1); B.at(M4(w[0], 0, w[1])).lathe([[rb, yy - hh], [rb + .0011 * fatG, yy - hh * .8], [rb + .0014 * fatG, yy], [rb + .0011 * fatG, yy + hh * .8], [rb, yy + hh]], wrF, 8).at(); }
    guides.push({ y, x: c[0], z: c[2] });
  }
  // the tip top
  const wT = wb(len), tr = (k.guides === 'none' ? .0016 : k.guides === 'loops' ? .004 : .0036) * (short ? 1.6 : 1), tz = side * (R1 + tr * .8);
  if (k.guides === 'roller') { B.at(mul(M4(0, len + .004, side * .006), M4(0, 0, 0, 0, 0, Math.PI / 2))).lathe([[0, -.006], [.0062, -.006], [.0044, -.002], [.0044, .002], [.0062, .006], [0, .006]], chrome, 12).at(); B.rod(R1 * 1.5, R1 * 1.5, len - .03, len + .001, wire, 8); } else {
    B.at(mul(M4(wT[0], len + tr * .6, wT[1] + tz), M4(0, 0, 0, side * -.5))).ring(tr, tr * .22, k.guides === 'none' ? fin(k.wrap, .6) : wire, 12, 5).at();
    if (k.guides !== 'none') B.at(M4(wT[0], 0, wT[1])).rod(R1 * 1.35, R1 * 1.3, len - .014, len + .001, wire, 8, .0002).at();
  }
  if (k.kind === 'star') B.at(M4(0, .02, 0)).lathe([[.004, -.02], [gr * 1.4, -.018], [gr * 1.45, -.002], [gr * 1.1, 0]], trim, 16).at();
  const tipLocal = { x: wT[0], y: len + tr * .6, z: wT[1] + tz };
  return { build: B, len, lay, side, guides, tip: tipLocal, action: k.action, bend: k.bend, rad };
}

// ---------- Reels ----------
// Each reel is a still part, and parts that turn. They are built round their own middles, and "at" says where those go.
// handle: which side it is on, how long the arm is, and where the hand holds it.
function handle(len, off, knob, sx, f, kind = 'egg', two = false) {
  const H = new Build(), kf = fin(knob, .5, 0, L.eva, .05, 3, 40), ends = two ? [1, -1] : [1];
  for (const e of ends) {
    if (kind === 'wire') H.tube([[0, 0, 0], [sx * off * .5, 0, 0], [sx * off * .5, len, 0], [sx * (off + .025), len, 0]], .0016, f, 7);
    else {
      H.at(mul(M4(sx * off * .55, 0, 0, 0, sx * Math.PI / 2), M4())).plate([[-.0055, -.005], [.0055, -.005], [.0045, len * .5], [.0038, len + .003], [-.0038, len + .003], [-.0045, len * .5]].map((q) => [q[0] * (1 + len * 3), q[1] * e]), .0026, f).at();
      H.at(mul(M4(sx * off * .55, 0, 0), aim(0, 0, 0, sx, 0, 0))).rod(.005 + len * .02, .004 + len * .02, -.003, .0042, metal('#c9ced3', .2), 12).at();
      const K = H.at(mul(M4(sx * off * .55, e * len, 0), aim(0, 0, 0, sx, 0, 0))), s = clamp(len / .055, .6, 1.5);
      if (kind === 'egg') K.lathe([[.0022, 0], [.0022, .003], [.006 * s, .0045 * s], [.0105 * s, .012 * s], [.0115 * s, .019 * s], [.0085 * s, .026 * s], [0, .0285 * s]], kf, 14);
      else if (kind === 'tee') { K.rod(.0035, .0035, 0, .012 * s, steel, 8); H.at(mul(M4(sx * (off * .55 + .016 * s), e * len, 0), M4(0, 0, 0, 0, 0, 0))).tube([[0, -.017 * s, 0], [0, -.012 * s, 0], [0, 0, 0], [0, .012 * s, 0], [0, .017 * s, 0]], (t) => (.0062 - Math.abs(t - .5) * .003) * s, kf, 10); } else if (kind === 'paddle') K.rod(.0028, .0028, 0, .005, steel, 8).at(mul(M4(sx * (off * .55 + .013), e * len, 0), M4(0, 0, 0, 0, sx * Math.PI / 2))).box(.013, .021, .016, kf, .005);
      else K.lathe([[.002, 0], [.002, .002], [.0055, .003], [.004, .009], [.006, .015], [.0055, .018], [0, .019]], kf, 12);
      H.at();
    }
  }
  return { build: H, len, side: sx, knobX: sx * (kind === 'wire' ? off + .012 : off * .55 + .015 * clamp(len / .055, .6, 1.5)) };
}
const R90 = M4(0, 0, 0, 0, 0, -Math.PI / 2); // turns the lathe's Y axis to point along +X

export function buildReel(item, lineCol = '#dfe6ea') {
  const k = item.look, R = k.size, B = new Build(), col = k.col, line = wound(lineCol), sx = item.hand === 'L' ? -1 : 1, out = { body: B, turn: {}, top: onTop(item.type), hand: item.hand, type: item.type };
  const foot = (z, w = .012) => { const s = Math.sign(z); B.at(mul(M4(0, 0, s * .0135), M4(0, 0, 0, s > 0 ? 0 : Math.PI))).box(w, .058, .003, metal('#aeb4ba', .35), .003).at(); };
  if (k.kind === 'spin') {
    const h = -(R * 1.75 + .022), W = metal(col, .3), A = metal(k.col2, .25), body = fin(col, .3, .55, L.plain), y0 = -R * .55;
    foot(-1, .013);
    B.tube([[0, -.004, -.013], [0, -.006, h * .45], [0, -.012, h * .8], [0, -R * .9, h]], (t) => R * (.2 + .22 * t * t) + .001, body, 10, { flat: .62 });
    B.at(M4(0, 0, h)).lathe([[0, y0 - R * 1.55], [R * .3, y0 - R * 1.5], [R * .52, y0 - R * 1.2], [R * .62, y0 - R * .7], [R * .66, y0 - R * .2], [R * .8, y0], [R * .78, y0 + R * .12]], body, 18, 0, Math.PI * 2, (a) => 1 + .12 * Math.cos(2 * a) * -1);
    B.at(M4(0, y0 - R * 1.52, h)).ball(R * .3, A, 12).at(mul(M4(0, y0 - R * .75, h), R90)).lathe([[0, -R * .86], [R * .34, -R * .86], [R * .4, -R * .78], [R * .46, -R * .5], [R * .46, R * .5], [R * .4, R * .78], [R * .34, R * .86], [0, R * .86]], body, 18);
    B.lathe([[R * .34, sx * R * .87 - .0008], [R * .36, sx * R * .87], [R * .34, sx * R * .87 + .0008]], A, 18).at();
    // the rotor, with its two arms, the bail wire and the little roller the line runs over
    const Q = new Build(), rm = fin(col, .28, .6), a1 = R * 1.55;
    Q.lathe([[R * .3, 0], [R * .84, 0], [R * .95, R * .1], [R * 1.0, R * .5], [R * .98, R * .72], [R * .9, R * .72], [R * .88, R * .3]], rm, 24);
    Q.lathe([[R * 1.005, R * .5], [R * 1.02, R * .53], [R * 1.005, R * .56]], A, 24);
    for (const s of [-1, 1]) { Q.tube([[s * R * .84, R * .12, 0], [s * R * 1.12, R * .42, 0], [s * R * 1.24, R * .95, 0], [s * R * 1.24, a1, 0]], (t) => R * lerp(.34, .17, t), rm, 8, { flat: .42, up: [0, 0, 1] }); Q.at(mul(M4(s * R * 1.24, a1, 0), R90)).rod(R * .2, R * .2, -R * .13, R * .13, A, 12, .0008).at(); }
    const bail = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; bail.push([Math.cos(a) * R * 1.27, a1 + Math.sin(a) * R * .55, Math.sin(a) * R * 1.12]); } Q.tube(bail, Math.max(.0011, R * .05), chrome, 6);
    Q.at(mul(M4(R * 1.2, a1 + R * .04, R * .2), aim(0, 0, 0, .3, .3, 1))).lathe([[0, -.004], [.0035, -.004], [.0024, 0], [.0035, .004], [0, .004]], metal('#e6c25a', .12), 10).at();
    // the spool
    const S = new Build(), sm = metal(k.spool, .2);
    S.lathe([[R * .84, R * .1], [R * .86, R * .12], [R * .86, R * .74], [R * .82, R * .78, line], [R * .76, R * .8], [R * .78, R * 1.62, sm], [R * .82, R * 1.64], [R * .92, R * 1.7], [R * .93, R * 1.75], [R * .86, R * 1.78], [R * .5, R * 1.72], [R * .5, R * 1.68]], sm, 24);
    S.lathe([[R * .5, R * 1.7], [R * .5, R * 1.92], [R * .44, R * 1.98], [R * .2, R * 2.0], [0, R * 2.0]], fin('#1d1f22', .35, .4), 18); for (let i = 0; i < 3; i++) S.at(mul(M4(0, R * 1.97, 0), M4(0, 0, 0, 0, i * Math.PI / 3))).box(R * .86, R * .12, R * .12, A, .001).at();
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; S.at(mul(M4(Math.cos(a) * R * .865, R * .42, Math.sin(a) * R * .865), M4(0, 0, 0, 0, -a + Math.PI / 2))).lathe([[R * .1, 0], [0, .0002]], dark, 8).at(); }
    const H = handle(R * 1.75 + .006, R * .9 + .012, '#202226', sx, W, R > .03 ? 'egg' : 'tee');
    out.turn = { rotor: { build: Q, at: [0, y0, h], axis: 'y' }, spool: { build: S, at: [0, y0, h], axis: 'y' }, handle: { ...H, at: [sx * R * .62, y0 - R * .75, h], axis: 'x' } };
    out.exit = [0, y0 + R * 1.6, h + R * .95]; out.size = R * 4;
  } else if (k.kind === 'fly' || k.kind === 'pin' || k.kind === 'inline') {
    const w = k.width || .022, h = -(R + .021), fm = metal(col, .3), pm = metal(k.col2, .28), solid = k.kind === 'inline';
    foot(-1, .013); B.tube([[0, 0, -.013], [0, 0, -.024]], .006, fm, 8, { flat: .8 });
    const at = mul(M4(0, 0, h), R90);
    // frame: a back plate and a cage of bars
    B.at(at).lathe([[0, -sx * w * .62], [R * .9, -sx * w * .62], [R * .98, -sx * w * .58], [R, -sx * w * .5], [R * .97, -sx * w * .44], [0, -sx * w * .44]].map((q) => [q[0], q[1]])[sx < 0 ? 'slice' : 'reverse'](), solid ? fin(col, .3, .3) : fm, 30);
    B.at(mul(at, M4(0, sx * w * .52, 0))).ring(R * .985, R * .03, fm, 30, 6); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .5; B.at(at).tube([[Math.cos(a) * R * .97, -w * .55, Math.sin(a) * R * .97], [Math.cos(a) * R * .97, w * .55, Math.sin(a) * R * .97]], R * .035, fm, 6).at(); }
    B.at(mul(at, M4(0, -sx * w * .66, 0))).lathe([[0, -.004], [R * .3, -.004], [R * .34, 0], [R * .3, .004], [0, .004]], fin('#26292d', .35, .7, L.knurl, .2, 4, 40), 16).at();
    // the spool, with round windows drilled through it
    const S = new Build(), r0 = k.arbor ? .62 : .3; S.at(R90);
    S.lathe([[R * .92, -w * .42], [R * .92, -w * .38, line], [R * .8, -w * .37], [R * .8, w * .37, pm], [R * .92, w * .38], [R * .92, w * .42]], pm, 30);
    const y = sx * w * .47, face = [[0, y], [R * .9, y], [R * .93, y - sx * .0015]]; S.lathe(sx > 0 ? face.slice().reverse() : face, solid ? fin(k.col2, .3, .2) : pm, 30); S.lathe(sx > 0 ? [[0, y + .002], [R * .2, y + .002], [R * .24, y]].reverse() : [[0, y - .002], [R * .2, y - .002], [R * .24, y]], metal('#d9b45a', .2), 16);
    const hole = (hr, a, rr) => { const m = M4(Math.cos(a) * rr, y + sx * .0004, Math.sin(a) * rr); S.at(mul(R90, m)).lathe(sx > 0 ? [[hr, 0], [0, 0]] : [[0, 0], [hr, 0]], fin('#0b0c0d', .6), 12); S.ring(hr, .0006, chrome, 12, 4); };
    if (!solid) { for (let i = 0; i < k.holes; i++) hole(R * (k.arbor ? .13 : .085), i / k.holes * 6.283, R * .68); if (!k.arbor) for (let i = 0; i < 7; i++) hole(R * .06, i / 7 * 6.283, R * .42); else for (let i = 0; i < k.holes; i++) hole(R * .07, (i + .5) / k.holes * 6.283, R * .45); }
    S.at(); const H = new Build(), kl = R * (solid ? 1.05 : .74), kn = fin(k.kind === 'pin' ? '#5a2f18' : solid ? '#2f8fe0' : '#2a1a12', .3), hx = sx * w * .5;
    if (solid) H.at(mul(M4(hx + sx * .004, 0, 0, 0, sx * Math.PI / 2), M4())).plate([[-.005, -.006], [.005, -.006], [.004, kl], [-.004, kl]], .0025, steel).at();
    for (const e of k.kind === 'pin' ? [1, -1] : [1]) H.at(mul(M4(hx + (solid ? sx * .004 : 0), e * kl, 0), aim(0, 0, 0, sx, 0, 0))).lathe([[.002, 0], [.002, .002], [.0052, .003], [.0036, .009], [.0056, .016], [.005, .0185], [0, .0195]], kn, 12).at();
    if (!solid && k.kind !== 'pin') H.at(mul(M4(hx, -kl, 0), aim(0, 0, 0, sx, 0, 0))).rod(.006, .005, 0, .003, pm, 10).at();
    out.turn = { spool: { build: S, at: [0, 0, h], axis: 'x' }, handle: { build: H, len: kl, side: sx, knobX: hx + sx * .011, at: [0, 0, h], axis: 'x' } }; out.exit = [0, R * .3, h + R * .8]; out.size = R * 2.2;
  } else if (k.kind === 'can') {
    // A soup can on its side, tied on with string, with a crank bent from a coat hanger.
    const w = .062, h = R + .014, tin = fin('#cfd3d6', .3, 1, L.brushed, .1, 3, 50), at = mul(M4(0, 0, h), R90), lab = paint(k.col, .5), cream = paint('#f2e6c8', .55), S = new Build().at(R90);
    const rib = (q) => [[R, q - .003], [R * 1.05, q - .0018], [R * 1.05, q + .0018], [R, q + .003]];
    S.lathe([[0, -w / 2 + .002], [R * .55, -w / 2 + .002], [R * .6, -w / 2 + .0035], [R * .9, -w / 2 + .0035], [R * .98, -w / 2], [R * 1.05, -w / 2 - .001], [R * 1.05, -w / 2 + .003], ...rib(-w * .36), [R * .995, -w * .32, lab], [R * .995, -w * .2, cream], [R * .995, -w * .16], [R * .995, -w * .15, line], [R * 1.1, -w * .12], [R * 1.14, 0], [R * 1.1, w * .12], [R * .995, w * .15, cream], [R * .995, w * .2, lab], [R * .995, w * .32, tin], ...rib(w * .36), [R * 1.05, w / 2 - .003], [R * 1.05, w / 2 + .001], [R * .98, w / 2], [R * .9, w / 2 - .0035], [R * .6, w / 2 - .0035], [R * .55, w / 2 - .002], [0, w / 2 - .002]], tin, 26).at();
    for (const x of [-1, 1]) { B.tube([[x * .037, -.02, 0], [x * .038, -.004, h * .5], [x * .038, 0, h], [x * .038, .004, h * .5], [x * .037, .02, 0]], .0014, steel, 6); } B.at(at).rod(.0016, .0016, -.044, .044, steel, 7).at();
    for (const y of [-.02, .02]) B.at(mul(M4(0, y, 0), R90)).tube([[0, -.037, 0], [0, .037, 0]], .0014, steel, 6).at();
    const H = handle(.034, .02, '#8a5a2b', sx, steel, 'wire'); H.build.at(mul(M4(sx * .034, .034, 0), aim(0, 0, 0, sx, 0, 0))).lathe([[.0018, -.008], [.0055, -.007], [.0068, 0], [.0055, .009], [.0018, .01]], fin('#a8743c', .6, 0, L.cane, .2, 2, 20), 10).at();
    out.turn = { spool: { build: S, at: [0, 0, h], axis: 'x' }, handle: { ...H, at: [sx * .032, 0, h], axis: 'x' } }; out.exit = [0, R * .5, h - R * .7]; out.size = .08;
  } else if (k.kind === 'spincast') {
    const h = R + .017, W = fin(col, .28, .1), C = metal(k.col2, .18);
    foot(1); B.tube([[0, 0, .013], [0, 0, h * .7]], .008, W, 8, { flat: .6 });
    B.at(M4(0, 0, h)).lathe([[0, -R * 1.5], [R * .4, -R * 1.5], [R * .8, -R * 1.3], [R * .98, -R * .9], [R * 1.02, -R * .3], [R * 1.02, 0], [R * 1.06, .001, C], [R * 1.06, R * .16], [R * 1.02, R * .2], [R * .96, R * .55], [R * .74, R * 1.0], [R * .42, R * 1.28], [R * .2, R * 1.36], [R * .12, R * 1.4], [R * .1, R * 1.3], [0, R * 1.28]], W, 26);
    B.at(mul(M4(0, -R * 1.42, h + R * .5), M4(0, 0, 0, .5))).box(R * .8, R * .5, R * .5, fin('#c4372c', .35), .004).at();
    B.at(mul(M4(0, -R * .5, h), R90)).lathe([[R * 1.0, sx * R * .9], [R * .42, sx * R * 1.08], [R * .4, sx * R * 1.12], [0, sx * R * 1.12]][sx > 0 ? 'slice' : 'reverse'](), C, 16);
    for (let i = 0; i < 5; i++) B.at(mul(M4(0, -R * .5, h + R * .95), M4((i - 2) * .004, 0, .001))).rod(.0009, .0009, -.007, .007, C, 5); B.at();
    const H = handle(R * 1.35, .02, '#ece8e0', sx, C, 'reelknob', true); out.turn = { handle: { ...H, at: [sx * R * 1.1, -R * .5, h], axis: 'x' } }; out.exit = [0, R * 1.4, h]; out.size = .09;
  } else if (k.kind === 'lowpro') {
    const h = R + .009, w = .05, W = fin(col, .3, .35), A = metal(k.col2, .22), side = [[-R * 1.25, -R * .55], [-R * .6, -R * .85], [R * .9, -R * .8], [R * 1.45, -R * .35], [R * 1.4, R * .15], [R * .7, R * .72], [-R * .2, R * .95], [-R * .95, R * .65], [-R * 1.35, R * .05]];
    foot(1); for (const x of [-1, 1]) { const wide = x === sx ? .016 : .012; B.at(mul(M4(x * (w / 2), 0, h), new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)))).plate(side, wide, W, .0035).at(); }
    B.at(mul(M4(sx * -(w / 2 + .0063), 0, h), R90)).lathe([[R * .55, -.0006], [R * .58, 0], [R * .55, .0006]], A, 18).at();
    B.at(M4(0, R * 1.05, h - R * .1)).box(w - .012, R * .5, R * .5, W, .003).at(M4(0, -R * 1.0, h + R * .35)).box(w - .012, R * .6, R * .3, fin('#24272b', .7, 0, L.eva, .2, 2, 30), .003);
    B.at(M4(0, -R * .1, h - R * .6)).box(w - .01, R * 2.1, R * .2, W, .002).at(M4(.002, R * 1.35, h + R * .1)).box(.007, .004, .008, chrome, .001);
    B.at(mul(M4(0, R * 1.18, h + R * .22), R90)).rod(.0016, .0016, -w * .42, w * .42, chrome, 6).at();
    const S = new Build().at(R90); S.lathe([[R * .62, -w * .36], [R * .72, -w * .355], [R * .72, -w * .33, line], [R * .6, -w * .32], [R * .62, 0], [R * .6, w * .32, A], [R * .72, w * .33], [R * .72, w * .355], [R * .62, w * .36]], A, 20).at();
    const H = handle(.041, .026, '#1a1c1f', sx, A, 'paddle', true); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; H.build.at(mul(M4(sx * .005, 0, 0, a), M4(0, .009, 0))).box(.0025, .016, .0055, A, .001).at(); }
    out.turn = { spool: { build: S, at: [0, 0, h], axis: 'x' }, handle: { ...H, at: [sx * (w / 2 + .008), -.002, h], axis: 'x' } }; out.exit = [0, R * 1.5, h + R * .1]; out.size = .085;
  } else { // conv and electric: a big drum between two round plates
    const w = k.width, h = R + .02, el = k.kind === 'electric', P = el ? fin(col, .4, 0) : metal(col, k.big ? .2 : .26), T = metal(k.col2, .2), hw = w / 2, at = mul(M4(0, 0, h), R90);
    if (!el && !k.lever && !k.level) Object.assign(P, fin(col, .22, 0));
    foot(1, .016); B.at(M4(0, 0, .018)).box(w * .8, .03, .008, T, .002).at();
    for (const x of [-1, 1]) { const o = x === sx ? .011 : .007, q = [[R * .5, 0], [R * .96, 0], [R * 1.02, .0015], [R * 1.02, o - .003], [R * .97, o], [R * .72, o + .001], [R * .7, o - .001], [R * .5, o - .001], [R * .46, o + .002], [0, o + .002]]; B.at(mul(M4(x * hw, 0, h), M4(0, 0, 0, 0, 0, -x * Math.PI / 2))).lathe(q, P, 34); B.lathe([[R * 1.02, .003], [R * 1.045, .004], [R * 1.045, .006], [R * 1.02, .007]], T, 34); for (let i = 0; i < 6; i++) { const a = i * 1.047; B.at(mul(M4(x * hw, 0, h), M4(0, 0, 0, 0, 0, -x * Math.PI / 2), M4(Math.cos(a) * R * .85, o, Math.sin(a) * R * .85))).rod(.0024, .002, 0, .0012, steel, 8, .0004); } }
    B.at(); for (const a of [.75, 1.57, 2.4, 3.7, 4.71, 5.7]) B.at(mul(at, M4(Math.cos(a) * R * .95, 0, Math.sin(a) * R * .95))).rod(R * .055, R * .055, -hw, hw, T, 7); B.at();
    const S = new Build().at(R90); S.lathe([[R * .2, -hw + .002], [R * .88, -hw + .002], [R * .88, -hw + .004, line], [R * .76, -hw + .0045], [R * .8, 0], [R * .76, hw - .0045, T], [R * .88, hw - .004], [R * .88, hw - .002], [R * .2, hw - .002]], T, 28).at();
    const hx = sx * (hw + .012), hy = -R * .18, hz = h - R * .12;
    if (k.star) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; B.at(mul(M4(hx + sx * .007, hy, hz, a), M4(0, R * .3, 0))).box(.003, R * .5, .008, T, .0012).at(); }
    if (k.lever) { B.at(mul(M4(hx + sx * .004, 0, h, .5), M4(0, R * .5, 0))).box(.004, R * 1.05, .009, T, .002).at(mul(M4(hx + sx * .009, 0, h, .5), M4(0, R * 1.02, 0), R90)).rod(.0055, .0055, -.006, .008, dark, 10).at(); const arc = []; for (let i = 0; i <= 12; i++) { const a = .1 + i / 12 * 2.1; arc.push([hx + sx * .001, Math.cos(a) * R * .9, h + Math.sin(a) * R * .9]); } B.tube(arc, .0022, fin('#e9edf0', .3, .6), 6); for (const x of [-1, 1]) B.at(mul(M4(x * hw * .7, -R * .05, h + R * 1.0), M4(0, 0, 0, Math.PI / 2))).ring(.007, .002, T, 12, 6).at(); }
    if (k.level) { B.at(M4(0, R * 1.08, h + R * .1)).at(mul(M4(0, R * 1.1, h + R * .1), R90)).rod(.002, .002, -hw, hw, chrome, 6).at(M4(.004, R * 1.14, h + R * .14)).box(.009, .005, .012, chrome, .001).at(); }
    if (el) { const g = fin('#22252a', .38, 0); B.at(M4(0, -R * .35, h + R * 1.06)).box(w * .92, R * 1.35, R * .5, g, .006); B.at(M4(-w * .06, -R * .35, h + R * 1.06 + R * .252)).box(w * .6, R * .72, .001, fin('#a9c7a0', .12), .002); for (const [x, y, ww, hh] of [[-.012, .1, .007, .012], [-.002, .1, .007, .012], [.008, .1, .007, .012], [-.008, -.25, .016, .003]]) B.at(M4(-w * .06 + x, -R * .35 + y * R, h + R * 1.06 + R * .262)).box(ww, hh, .0008, fin('#16241a', .4), .001);
      for (let i = 0; i < 3; i++) B.at(M4(w * .35, -R * (.0 + i * .33), h + R * 1.32)).box(.009, .008, .003, fin(['#d23c2c', '#e8e8e8', '#e8e8e8'][i], .4), .002); B.at(mul(M4(-sx * (hw + .012), 0, h), R90)).rod(R * .72, R * .62, sx > 0 ? -.03 : -.005, sx > 0 ? .005 : .03, g, 24, .004); B.at().tube([[-sx * (hw + .03), -R * .3, h - R * .3], [-sx * (hw + .035), -R * 1.2, h - R * .5], [-sx * hw, -R * 2.2, h * .4], [0, -R * 3.4, .0]], .004, rubber, 7); }
    const H = handle(R * (k.big ? 1.25 : 1.35), .02, k.big ? '#1c1d20' : '#1b1c1e', sx, k.big ? metal('#d9dde0') : T, k.level ? 'paddle' : k.big || k.lever || el ? 'tee' : 'egg', !!k.level);
    out.turn = { spool: { build: S, at: [0, 0, h], axis: 'x' }, handle: { ...H, at: [hx + sx * .004, hy, hz], axis: 'x' } }; out.exit = [0, R * .7, h + R * .35]; out.size = Math.max(w, R * 2) * 1.2;
  }
  return out;
}

// ---------- Hooks and rigs ----------
const wireF = (c = '#b9bfc5') => metal(c, .2);
function jHook(B, s, f = wireF(), kind = 'j') { // hangs down from its eye at 0,0,0. s is the length in metres.
  const w = s * .032, q = [], c = kind === 'circle', gap = s * (c ? .36 : .27), y0 = -s * (c ? .5 : .66);
  q.push([0, -s * .04, 0], [0, y0 * .5, 0], [0, y0, 0]); for (let i = 1; i <= 18; i++) { const a = Math.PI + i / 18 * Math.PI * (c ? 1.28 : 1.02); q.push([gap + Math.cos(a) * gap, y0 + Math.sin(a) * gap * (c ? 1.05 : 1.25), 0]); }
  const e = q[q.length - 1], up = c ? [-.75, .66] : [-.06, 1], l = s * (c ? .13 : .2); q.push([e[0] + up[0] * l, e[1] + up[1] * l, 0]); const n = q.length;
  B.tube(q, (t) => w * (t > 1 - 1.4 / n ? lerp(1, .12, (t - 1 + 1.4 / n) * n / 1.4) : 1), f, 8);
  B.tube([[e[0] + up[0] * l * .62, e[1] + up[1] * l * .62, 0], [e[0] + up[0] * l * .3 - w * 2.6 * (c ? .4 : 1), e[1] + up[1] * l * .22 - (c ? w * 2.4 : 0), 0]], (t) => w * lerp(.7, .1, t), f, 5);
  const m = B.m; B.at(mul(m, M4(0, 0, 0, Math.PI / 2, 0, 0))).ring(w * 2, w * .8, f, 12, 6).at(m); return { bend: [gap, y0 - gap * .6, 0], tip: q[n - 1] };
}
function feathers(B, n, len, cols, spread, y0 = 0, seed = 2, wide = .12) { // thin soft blades that hang down
  const r = rng(seed); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r(), l = len * (.75 + r() * .4), c = cols[i % cols.length], ca = Math.cos(a), sa = Math.sin(a), sp = spread * (.5 + r() * .8), f = fin(c, .6, 0, L.felt, 0, 1, 2); B.sheet(2, 6, (u, v) => { const w = Math.sin(Math.min(1, v * 1.15 + .08) * Math.PI) * len * wide, x = (u - .5) * w, out = .0012 + sp * Math.sin(v * 1.4) * l + Math.sin(v * 5 + i) * l * .03; return [ca * out - sa * x, y0 - v * l, sa * out + ca * x]; }, f, null, true); }
}
// Builds the rig. Its line ties on at 0,0,0 and it hangs down. candy: where the sweet sits.
export function buildHook(id) {
  const B = new Build(); let candy = [0, -.032, 0], drop = 0, glow = null;
  if (id === 'bobber' || id === 'bait') { const s = id === 'bait' ? .042 : .034, h = jHook(B, s, wireF(id === 'bait' ? '#8f6a3a' : '#b9bfc5')); candy = [h.bend[0], h.bend[1] + .002, 0]; if (id === 'bobber') for (const y of [.03, .042]) B.at(M4(0, y, 0)).ball(.0032, fin('#7d8388', .5, .8), 10).at(); } else if (id === 'circle') { const h = jHook(B, .058, wireF('#23262a'), 'circle'); candy = [h.bend[0], h.bend[1] - .002, 0]; } else if (id === 'treble') { for (let i = 0; i < 3; i++) { B.at(M4(0, 0, 0, 0, i * 2.094)); jHook(B, .046, wireF('#c9ced3')); } B.at(); candy = [0, -.028, 0]; } else if (id === 'jig') {
    B.at(M4(0, -.012, 0)).ball(.0105, paint('#e8e24a', .2), 16).at(); for (const z of [-1, 1]) { B.at(M4(.002, -.011, z * .0088)).ball(.0034, paint('#fbfbf8', .1), 10).at(M4(.0024, -.011, z * .0112)).ball(.0019, gloss, 8).at(); }
    B.at(M4(0, .001, 0, Math.PI / 2)).ring(.0025, .0009, wireF(), 10, 5).at(M4(0, -.008, 0)); jHook(B, .05, wireF('#3a3d42')); B.at();
    B.tube([[0, -.02, 0], [0, -.032, .001], [-.004, -.046, .003], [-.006, -.06, 0], [.002, -.074, -.004], [.011, -.082, -.002], [.018, -.078, .002]], (t) => lerp(.0062, .0016, t), fin('#e0559a', .25, 0, L.stars, 0, 1, 14), 10); for (let i = 0; i < 6; i++) B.at(M4(-.001 * i * .7, -.024 - i * .006, .001 * i * .4)).ring(.0058 - i * .0005, .0011, fin('#c93f84', .3), 12, 5).at(); candy = [.02, -.036, 0];
  } else if (id === 'spoon') {
    B.sheet(12, 20, (u, v) => { const x = (u - .5) * 2, y = v, w = Math.pow(Math.sin(Math.pow(y, .75) * 3.0 + .1), .7) * .0125 + .0002; return [x * w, -.006 - y * .06, Math.sin(y * 5.6) * .0045 - x * x * .0045]; }, fin('#dfe4e8', .1, 1, L.brushed, .12, 1, 2), null, true);
    B.sheet(4, 16, (u, v) => { const y = .12 + v * .76, w = Math.pow(Math.sin(Math.pow(y, .75) * 3.0 + .1), .7) * .0125, x = -.75 + u * .32 + v * .2; return [x * w, -.006 - y * .06, Math.sin(y * 5.6) * .0045 - x * x * .0045 + .0004]; }, paint('#d6261f', .15)); B.at(M4(0, -.003, 0)).ring(.004, .0008, wireF(), 12, 5).at(mul(M4(0, -.068, 0), M4(0, 0, 0, Math.PI / 2))).ring(.0045, .0009, wireF(), 12, 5).at(); for (let i = 0; i < 3; i++) { B.at(M4(0, -.071, 0, 0, i * 2.094)); jHook(B, .03, wireF('#c9ced3')); } B.at(); candy = [0, -.092, 0];
  } else if (id === 'popper') {
    const b = '#f4f1ea', r = paint('#d2231c', .1), w = paint(b, .1); B.at(M4(0, -.004, 0)).lathe([[0, -.062], [.004, -.0615], [.0085, -.052], [.0112, -.036], [.0118, -.02, r], [.0122, -.006], [.0125, 0], [.0108, -.001], [.007, -.0055], [0, -.007]], w, 20); for (const z of [-1, 1]) B.at(M4(0, -.016, z * .0105)).ball(.0042, paint('#ffe04a', .08), 12).at(M4(0, -.016, z * .0134)).ball(.0022, gloss, 8); B.at();
    feathers(B, 12, .034, ['#f7f7f2', '#d2231c', '#f7f7f2'], .28, -.064, 3, .1); for (const [y, x] of [[-.034, .011], [-.066, 0]]) for (let i = 0; i < 3; i++) { B.at(M4(x, y, 0, 0, i * 2.094, x ? .5 : 0)); jHook(B, .026, wireF('#c9ced3')); } B.at(); candy = [0, -.098, 0];
  } else if (id === 'fly') {
    jHook(B, .02, wireF('#6d5a34')); B.lathe([[.0008, -.017], [.0022, -.014], [.0026, -.008], [.0012, -.003]], fin('#7a4a26', .8, 0, L.felt, .3, 2, 40), 10); feathers(B, 26, .0085, ['#c98a45', '#8b5a2b', '#e2b06a'], 1.15, -.0035, 4, .1); feathers(B, 3, .022, ['#d9cdb4'], .12, -.013, 6, .06);
    for (const z of [-1, 1]) B.sheet(4, 6, (u, v) => { const w = Math.sin(v * 2.9 + .15) * .0048; return [-.002 - v * .009, -.003 + (u - .5) * w * 1.2 - v * .006, z * (.001 + v * .012)]; }, fin('#e9e2d0', .45, 0, L.felt), null, true); candy = [.006, -.022, 0];
  } else if (id === 'feather') {
    const cols = [['#f5f5f0', '#e84a8a'], ['#f5f5f0', '#3a8ae0'], ['#f5f5f0', '#f0c030']]; for (let i = 0; i < 3; i++) { const y = -i * .034, x = i ? .012 : 0; if (i) B.tube([[0, y + .034 - .002, 0], [x * .3, y + .012, 0], [x, y, 0]], .0004, fin('#dfe8ee', .2), 5); B.at(M4(x, y, 0)); jHook(B, .022, wireF('#c9a04a')); B.at(M4(x, y - .003, 0)).ball(.0032, chrome, 12).at(M4(x, y, 0)); feathers(B, 9, .024, cols[i], .2, -.005, 5 + i, .14); B.at(); } candy = [.018, -.084, 0];
  } else if (id === 'bottom') {
    B.tube([[0, 0, 0], [0, -.075, 0]], .0006, fin('#dfe8ee', .2), 5); B.at(M4(0, -.076, 0)).lathe([[0, -.044], [.0085, -.041], [.0125, -.031], [.0105, -.016], [.0045, -.003], [.002, 0], [0, .0005]], fin('#7c8288', .5, .85, L.felt, .15, 2, 30), 18).at(M4(0, -.073, 0, Math.PI / 2)).ring(.0032, .0009, wireF('#c9a04a'), 10, 5).at(M4(0, -.028, 0)).ball(.0022, chrome, 10).at();
    B.tube([[0, -.028, 0], [.014, -.032, 0], [.027, -.042, 0]], .0005, fin('#dfe8ee', .2), 5); B.at(M4(.027, -.042, 0)); const h = jHook(B, .034, wireF('#8f6a3a')); B.at(); candy = [.027 + h.bend[0], -.042 + h.bend[1], 0]; drop = .06;
  } else if (id === 'deeplight') {
    B.tube([[0, 0, 0], [0, -.13, 0]], .0007, fin('#dfe8ee', .2), 5); B.at(M4(0, -.022, 0)).lathe([[0, -.028], [.004, -.0275], [.0085, -.025], [.0085, -.0225], [.004, -.021]], metal('#c9ced3'), 16).lathe([[.004, .021], [.0085, .0225], [.0085, .025], [.004, .0275], [0, .028]], metal('#c9ced3'), 16).at(); glow = { at: [0, -.022, 0], r: .0078, h: .044, col: '#8affd8' };
    B.at(M4(0, -.13, 0)).lathe([[0, -.062], [.012, -.06], [.0145, -.05], [.0125, -.012], [.004, 0], [0, .0]], metal('#8d949a', .4), 8).at(); for (const [y, s] of [[-.066, 1], [-.1, -1]]) { B.tube([[0, y, 0], [s * .02, y - .004, 0], [s * .034, y - .014, 0]], .0005, fin('#dfe8ee', .2), 5); B.at(M4(s * .034, y - .014, 0, 0, s < 0 ? Math.PI : 0)); jHook(B, .034, wireF('#23262a'), 'circle'); B.at(M4(s * .03, y - .011, 0)).ball(.003, paint('#c8ff6a', .3), 10).at(); } candy = [.046, -.102, 0];
  } else { // skirt
    B.at(M4(0, -.002, 0)).lathe([[.0085, -.034], [.0105, -.03], [.0105, -.006], [.0085, -.0005], [.003, 0], [0, 0]], fin('#4ab8e8', .05, .15, L.stars, 0, 2, 20), 20); for (const z of [-1, 1]) B.at(M4(0, -.013, z * .0095)).ball(.0052, paint('#f8f8f4', .06), 12).at(M4(0, -.013, z * .0132)).ball(.0028, gloss, 10); B.at(); feathers(B, 22, .1, ['#1f5fd0', '#e84a9a', '#5fd0f0', '#f4f4fa', '#8a3ad0'], .16, -.03, 9, .045); B.at(M4(0, -.075, 0)); const h = jHook(B, .062, wireF('#aab0b6')); B.at(); candy = [h.bend[0], -.075 + h.bend[1], 0];
  }
  return { build: B, candy, glow, drop };
}

// ---------- The candy ----------
// A puffy five-pointed star: the outline swells into a smooth pillow like a real boiled sweet.
export function starGeometry(size = .016, rainbow = false) {
  const B = new Build(), f = fin('#ffffff', .1), cols = ['#ff2f4c', '#ff9a1e', '#ffe02e', '#45cf3e', '#2f86ff', '#9b46e8'].map((c) => new THREE.Color(c)), t = new THREE.Color(), nr = 9, na = 60;
  const R = (a) => { const q = Math.abs(((a / (Math.PI * 2 / 5)) % 1 + 1) % 1 - .5) * 2; return size * lerp(.54, 1, Math.pow(q, 1.2) * (1 - .10 * smooth(.85, 1, q)) + .02); };
  for (const s of [1, -1]) B.sheet(na, nr, (u, v) => { const a = -s * u * Math.PI * 2 + Math.PI / 2 + Math.PI, r = Math.sin(v * Math.PI / 2), h = Math.pow(Math.max(0, 1 - Math.pow(r, 4.2)), .55), rd = R(a) * r; return [Math.cos(a) * rd, Math.sin(a) * rd, s * h * size * .36]; }, f, rainbow ? (u, v) => { const q = (((s * u + v * .45) % 1 + 1) % 1) * 6, i = Math.floor(q); return t.copy(cols[i % 6]).lerp(cols[(i + 1) % 6], smooth(.25, .75, q - i)).clone(); } : null);
  return B.geometry();
}
export function candyMaterial(col) {
  const m = new THREE.MeshPhysicalMaterial({ color: col, vertexColors: true, roughness: .16, clearcoat: 1, clearcoatRoughness: .02, ior: 1.55, specularIntensity: 1 });
  // Light goes into the sugar and glows back out, strongest where the sweet is thin.
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
    float cnv = saturate(dot(normal, normalize(vViewPosition))); vec3 c1 = diffuseColor.rgb, deep = c1 * c1 * mix(c1, vec3(1.0), 0.45);
    vec3 lightIn = (reflectedLight.indirectDiffuse + reflectedLight.directDiffuse * 0.6) / max(c1, vec3(0.03));
    float grey = dot(lightIn, vec3(0.333)); reflectedLight.directDiffuse *= 0.55;
    reflectedLight.indirectDiffuse = grey * mix(c1 * 0.95, deep * 0.55, smoothstep(0.35, 1.0, cnv)) + grey * c1 * 0.5 * pow(1.0 - cnv, 3.0);`); };
  m.customProgramCacheKey = () => 'candy';
  return m;
}

// ---------- Product photos ----------
let studio = null;
const shots = new Map();
function getStudio() {
  if (studio) return studio;
  const canvas = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0, 0);
  // A pretend photo studio: a grey room with big soft lamps.
  const room = new THREE.Scene(), lamp = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * 1.02), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), new THREE.MeshBasicMaterial({ color: '#7d8186', side: THREE.BackSide }))); lamp(9, 5, 0, 9, 3, 9); lamp(3, 10, -9, 2, 4, 6); lamp(2, 10, 9, 1, 2, 7); lamp(12, 3, 0, -8, 4, .1); lamp(3, 6, 5, 2, -9, .15); lamp(5, 8, -4, 0, 10, .25);
  const pm = new THREE.PMREMGenerator(r), env = pm.fromScene(room, .02).texture, scene = new THREE.Scene(); scene.environment = env;
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-1.5, 3, 2.5); scene.add(key);
  return (studio = { r, scene, cam: new THREE.PerspectiveCamera(22, 1, .01, 20), mat: surfMaterial({ side: THREE.DoubleSide }), canvas });
}
function lineSpool(item) {
  const B = new Build(), k = item.look, R = .034, w = .034, pl = fin(k.wire ? '#33383d' : '#23262b', .3), lab = paint('#f4f2ec', .5), acc = paint(k.cols ? '#6a4ad0' : k.col === '#dfeaf0' || k.col === '#e6e2e8' || k.col === '#efe6d2' ? '#2f7fd0' : k.col, .4);
  B.at(R90).lathe([[.011, w * .62], [R * .5, w * .62, acc], [R * .53, w * .625, lab], [R * .86, w * .62, pl], [R * .97, w * .62], [R, w * .6], [R, w * .52], [R * .97, w * .5]].reverse(), pl, 40).lathe([[R * .97, -w * .5], [R, -w * .52], [R, -w * .6], [R * .97, -w * .62], [.011, -w * .62]].reverse(), pl, 40).lathe([[.011, -w * .62], [.011, w * .62]].reverse(), pl, 24);
  if (k.cols) k.cols.forEach((c, i) => { const n = k.cols.length, a = -w * .5 + w * i / n, b = a + w / n; B.lathe([[R * .84, a], [R * .87, (a + b) / 2], [R * .84, b]], wound(c, 110), 40); }); else B.lathe([[R * .84, -w * .5], [R * .88, -w * .3], [R * .89, 0], [R * .88, w * .3], [R * .84, w * .5]], { ...wound(k.col, 60 / k.w), rough: k.clear ? .12 : .5 }, 40);
  B.at().tube([[0, -.012, .028], [-.006, -.02, .034], [-.004, -.032, .04], [.012, -.036, .046], [.03, -.034, .05]], .0007 * k.w, fin(k.col, .3), 6, {}); return B;
}
// A picture of one thing for the shop. kind is 'rod', 'reel', 'line' or 'hook'. Pictures are remembered, so asking twice is free.
export function tackleThumb(_THREE, kind, id, w = 160, h = 100) {
  const key = [kind, id, w, h].join('|'); if (shots.has(key)) return shots.get(key);
  const S = getStudio(), G = new THREE.Group(), geos = [], mats = [], add = (b, m) => { const g = b.isBufferGeometry ? b : b.geometry(), q = new THREE.Mesh(g, m || S.mat); geos.push(g); G.add(q); return q; };
  let tilt = [0, 0, 0], fit = .92;
  if (kind === 'rod') { const it = ROD_BY_ID[id] || ROD_BY_ID.twig, t = it.fits.includes('spin') && it.look.guides !== 'cast' ? 'spin3000' : it.fits.includes('fly') && !it.fits.includes('spin') ? 'clickpawl' : it.fits.includes('conv') ? 'stardrag' : 'baitcaster', long = clamp((it.look.len - .78) / 3, 0, 1), r = buildRod(it, REEL_BY_ID[t], { short: lerp(.42, .92, long), fat: lerp(1.35, 1.25, long) }); add(r.build).rotation.y = r.side > 0 ? .75 : -.75; tilt = [0, 0, -(Math.PI / 2 - Math.atan2(h, w) * 1.0)]; fit = .97; } else if (kind === 'reel') { const it = REEL_BY_ID[id] || REEL_BY_ID.can, r = buildReel(it, id === 'can' ? '#efe6d2' : '#9fc6bd'); add(r.body); for (const p of Object.values(r.turn)) { const q = add(p.build); q.position.set(...p.at); if (p.len) q.rotation.x = r.type === 'can' ? .6 : r.top ? 1.0 : 2.4; } const s = it.hand === 'L' ? -1 : 1; G.rotation.set(-Math.PI / 2, 0, 0); tilt = ['spin', 'spincast'].includes(it.type) ? 'spin' : 'side'; G.userData.s = s; } else if (kind === 'line') { add(lineSpool(LINE_BY_ID[id] || LINE_BY_ID.string)); tilt = [.3, -.62, 0]; fit = .84; } else {
    const r = buildHook(HOOK_BY_ID[id] ? id : 'bobber'); add(r.build); if (r.glow) { const m = new THREE.MeshBasicMaterial({ color: '#b8ffe8' }); mats.push(m); add(new THREE.CapsuleGeometry(r.glow.r, r.glow.h - r.glow.r, 4, 14), m).position.set(...r.glow.at); } tilt = [.1, -.45, -.55]; if (id === 'bobber') { const b = add(bobberBuild()); b.position.y = .075; }
  }
  const P = new THREE.Group(); P.add(G); if (tilt === 'spin' || tilt === 'side') { const s = G.userData.s; P.rotation.set(.32, tilt === 'spin' ? s * -.95 + Math.PI : s * -.62 + (s > 0 ? Math.PI * 0 : 0), 0); } else P.rotation.set(...tilt);
  const holder = new THREE.Group(); holder.add(P); S.scene.add(holder); holder.updateMatrixWorld(true);
  // Fit the photo to the thing, not to its empty box.
  const box = new THREE.Box3(), v = new THREE.Vector3(); G.traverse((o) => { if (o.geometry) { const p = o.geometry.attributes.position, st = Math.max(1, Math.floor(p.count / 1500)); for (let i = 0; i < p.count; i += st) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); } });
  const c = box.getCenter(new THREE.Vector3()), z = box.getSize(new THREE.Vector3()), px = 2; holder.position.sub(c); S.r.setPixelRatio(1); S.r.setSize(w * px, h * px, false); S.cam.aspect = w / h;
  const need = Math.max(z.y, z.x / S.cam.aspect) / fit; S.cam.position.set(0, 0, need / 2 / Math.tan(11 * Math.PI / 180) + z.z / 2); S.cam.near = need * .3; S.cam.far = need * 12; S.cam.updateProjectionMatrix(); S.r.render(S.scene, S.cam);
  // Paper background, a soft shadow underneath, then the photo.
  const o = document.createElement('canvas'); o.width = w * px; o.height = h * px; const g = o.getContext('2d'), bg = g.createRadialGradient(w, h * .8, 0, w, h, w * 1.3); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#d5dde4'); g.fillStyle = bg; g.fillRect(0, 0, o.width, o.height);
  g.save(); g.filter = `blur(${Math.max(2, h * .035)}px)`; g.globalAlpha = .3; const sh = document.createElement('canvas'); sh.width = o.width; sh.height = o.height; const q = sh.getContext('2d'); q.drawImage(S.canvas, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#1a2530'; q.fillRect(0, 0, sh.width, sh.height); g.drawImage(sh, w * .02, h * .07); g.restore(); g.drawImage(S.canvas, 0, 0);
  if (kind === 'line') { const t = LINE_BY_ID[id]; if (t) { const f = Math.round(h * .3); g.font = `700 ${f}px system-ui, sans-serif`; g.textAlign = 'right'; g.fillStyle = '#2c3a47'; g.fillText(t.lb, w * px - h * .42, h * px * .93); g.font = `600 ${Math.round(f * .55)}px system-ui, sans-serif`; g.textAlign = 'left'; g.fillStyle = '#5b6b79'; g.fillText('lb', w * px - h * .38, h * px * .93); } }
  S.scene.remove(holder); geos.forEach((x) => x.dispose()); mats.forEach((x) => x.dispose());
  const url = o.toDataURL('image/webp', .9); shots.set(key, url); return url;
}
export function bobberBuild() {
  const B = new Build(), R = .0165, red = paint('#d8201a', .09), white = paint('#f6f4ee', .1);
  B.lathe([[0, -R], [R * .3, -R * .954], [R * .56, -R * .83], [R * .78, -R * .626], [R * .93, -R * .37], [R, -R * .05], [R, 0], [R * 1.012, .0002, fin('#111', .3)], [R * 1.012, .0012], [R, .0014, red], [R * .985, R * .17], [R * .9, R * .43], [R * .74, R * .67], [R * .5, R * .866], [R * .24, R * .97], [.0028, R]], white, 28);
  B.lathe([[.0028, R], [.0034, R * 1.03], [.003, R * 1.5], [.0024, R * 1.62], [0, R * 1.64]], red, 12); B.lathe([[0, -R * 1.42], [.0024, -R * 1.4], [.003, -R * 1.0]], fin('#f3f1ea', .2), 12); B.at(M4(0, -R * 1.42, 0, Math.PI / 2)).ring(.0018, .0005, wireF('#c9a04a'), 10, 5).at();
  return B;
}
