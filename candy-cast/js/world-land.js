// The land, sky and water colours for ANY place in the world, grown from a Place (see places.js).
// Everything is decided by the place itself (land, hills, light, water, lat, temp) and shuffled by place.seed,
// so the same place always looks the same and two places never look like twins.
//
// ---------------------------------------------------------------- what is in here (other world files build on these)
//
// dice(place, salt)            -> a rng() function that always rolls the same numbers for this place. salt: any word or number.
//
// skyFor(place)                -> { exposure, sun, sunGlow, haze, hazeH, spray, drift, sky:{...}, dark, [lamp, lure] }
//     Spread it into your scene:  { standY, floorY, ...skyFor(place), ...waterFor(place, {...}), build(c){...} }
//     dark: 1 in daylight, about .1 at night. Multiply your own glowing colours by it.
//     At night it also gives a lamp and a lure light. placeScene() puts the lantern where the angler stands; if your
//     boat already draws a lamp, set lamp.at yourself and lampDrawn: true in your scene.
//     The moon, stars and aurora need nothing more from you: placeScene() adds them.
//
// waterFor(place, base)        -> { water, k, kUnder, deep, up, dim, rays, rayLen, caustics, exposureUnder, seeUnder, snow, net, see }
//     The colour and clearness come from place.water, already dimmed for the light of the day.
//     base is a half-finished scene that wins over everything:  waterFor(place, { water: { h:.5, long:20, short:2, foam:.5, hull:[...] }, rayLen: 16 })
//     see = how many metres down the bottom shows: use it as  floor(c, bed, paint, mat, { bed: { see: S.see } }).
//
// landscape(c, place, opts)    -> { h(x,z), inland(x,z), look, P, gm }
//     Draws land beyond the water in c.above: ground, hills, snowy mountains, the right trees, rocks and houses.
//     opts (all optional):
//       shoreZ   -90        where the far shore is, straight ahead (metres, negative = in front of the angler)
//       side     [-1.5,1.5] which way there is land, in radians: 0 = straight ahead, + = right, -+PI = right behind the angler
//       sides    shoreZ     how far off the shore is out at the edges (metres, positive; it can swing closer or further)
//       wiggle   1          how bumpy the shoreline is (0 straight)
//       inland   fn(x,z)    your own shoreline instead of the four above: metres inland of the water's edge, below 0 in the water
//       width    900        how much land there is behind the shore
//       height   1          makes all hills taller or lower
//       foot     by land    the water's edge: 'sand' 'cobble' 'rock' 'mud' 'grass' 'snow'
//       cliff    0          metres of steep rock right at the water
//       plants   1          more (2) or fewer (.3) trees
//       near     false      true if this land also comes close to the angler (adds a fine sheet of ground there)
//       look     null       a landLook() you already made
//       peaks    true       big far mountains when place.hills is above about .45
//       hold     null       fn(x,z,y) -> y : last word on the height of the ground (to make a flat spot to stand on)
//       seed     place.seed
//     It leaves itself in c.land, so landmarks can ask c.land.h(x,z) how high the ground is.
//     Shared plant box: use  c.P ||= grow(c)  or plantsOf(c), never a bare grow(c) after calling this.
//     look is landLook(place): the ground and rock colours and trees, handy for matching your own rocks to the land.
//
// landLook(place, foot)        -> { foot, trees:[...], bush, colA, colB, colR, tex:[a,b,r], snowline, ... }
// extras(c, place)             moon glow, aurora and the night lantern. placeScene() calls this; makers do not need to.
// ----------------------------------------------------------------
import * as THREE from '../lib/three.module.min.js';
import { fbm, ridge, noise, join, tint, put, tube, Cards, lerp, clamp, sstep, rng } from './world-kit.js';
import { NOISE, G } from './world-shaders.js';
import { CELL, Plants } from './world-plants.js';
import { grow, scatter } from './world-spots.js';

const PI = Math.PI, mul = (a, k) => a.map((v) => v * k), mixC = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export function dice(place, salt) { let h = 2166136261; for (const ch of (place.seed ?? 1) + '|' + salt) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); const r = rng(h >>> 0); r(); return r; }
const pick = (r, list) => list[Math.min(list.length - 1, r() * list.length | 0)];
// pick from [[weight, thing], ...]
const lucky = (r, list) => { let t = 0; for (const q of list) t += q[0]; t *= r(); for (const q of list) { t -= q[0]; if (t <= 0) return q[1]; } return list[0][1]; };
const inRegion = (p, ...codes) => (p.regions || []).some((q) => codes.includes(q));
// noise that goes smoothly all the way round a circle, so there is no seam behind the angler. a: angle, f: how busy
export const spin = (a, f, s = 0) => noise(Math.cos(a) * f + s, Math.sin(a) * f + s * 1.7);
export { pick, lucky, inRegion, mul, mixC };

// ==================================================================== sky
export function skyFor(place) {
  const R = dice(place, 'sky'), u = (a, b) => lerp(a, b, R()), L = place.light, side = R() < .5 ? -1 : 1, lat = Math.abs(place.lat || 0), land = place.land;
  const dry = land === 'desert' || land === 'savanna', wet = land === 'jungle' || land === 'bamboo' || land === 'palms', ice = land === 'snow' || land === 'tundra' || place.kind === 'ice';
  // the sun: az = which way (0 straight ahead of the angler, + right), el = how high, both in radians
  let az, el, S, k;
  if (L === 'noon') { az = side * u(.9, 2.3); el = u(.72, .98) * (lat > 55 ? .6 : 1);
    S = { exposure: 1.0, sun: [4.9, 4.4, 3.7], sunGlow: [14.5, 13, 11], haze: u(.00013, .0003), hazeH: 800, spray: [.82, .90, .96] };
    k = { air: [u(.7, 1.3), 1], cover: u(.22, .56), thick: u(900, 2200), base: u(850, 1600), size: u(1000, 1900), high: u(.1, .6), sunC: [1.35, 1.29, 1.18], amb: [.42, .55, .78], ambLow: [.36, .44, .54], disc: [1, .95, .86] };
  } else if (L === 'golden') { az = side * u(.55, 1.75); el = u(.21, .32);
    S = { exposure: 1.02, sun: [5.6, 3.75, 2.05], sunGlow: [15, 9.8, 5.4], haze: u(.0003, .0006), hazeH: 260, spray: [.86, .80, .74] };
    k = { air: [u(.9, 1.5), 1.12], cover: u(.18, .50), thick: u(600, 1500), base: u(1200, 1900), size: u(1200, 2100), high: u(.4, 1), sunC: [1.5, 1.0, .62], amb: [.42, .49, .66], ambLow: [.46, .42, .45], disc: [1, .78, .46] };
  } else if (L === 'sunset') { az = side * u(.12, .85); el = u(.065, .115);
    S = { exposure: 1.12, sun: [4.6, 2.15, .95], sunGlow: [10, 4.4, 1.7], haze: u(.0003, .0007), hazeH: 150, spray: [.84, .64, .56] };
    k = { air: [u(1.0, 1.9), 1.35], tint: pick(R, [[1.06, .95, 1.0], [1.12, .88, 1.05], [1.05, .98, .92]]), cover: u(.24, .46), thick: u(500, 1000), base: u(1500, 2400), size: u(1300, 2300), high: u(.7, 1), sunC: [1.75, .72, .30], amb: [.30, .32, .52], ambLow: [.52, .30, .32], disc: [1, .58, .25] };
  } else if (L === 'overcast') { az = side * u(.4, 1.2); el = u(.5, .75); const c = u(.96, 1.04);
    S = { exposure: 1.14, sun: [1.45, 1.4, 1.32], sunGlow: [2.6, 2.5, 2.3], haze: u(.0007, .0014), hazeH: 260, spray: [.74, .78, .80] };
    k = { air: [u(1.8, 2.6), .95], tint: [c, .98, 2 - c - .03], cover: u(.68, .82), thick: u(800, 1500), base: u(600, 1000), size: u(1700, 2700), high: .6, soft: .8, dark: u(.25, .5), sunC: [1.12, 1.09, 1.03], amb: [.60, .66, .74], ambLow: [.45, .49, .55], disc: [.5, .48, .42] };
  } else if (L === 'misty') { az = side * u(.5, 1.3); el = u(.28, .46);
    S = { exposure: 1.10, sun: [2.7, 2.3, 1.8], sunGlow: [6, 5, 3.8], haze: u(.0055, .0085), hazeH: u(38, 70), spray: [.80, .80, .78] };
    k = { air: [u(2.2, 3.2), 1.02], cover: u(.22, .40), thick: 600, base: 900, size: 2300, high: .7, soft: .4, dark: .15, sunC: [1.45, 1.3, 1.12], amb: [.80, .82, .85], ambLow: [.78, .78, .79], disc: [.8, .72, .58] };
  } else if (L === 'night' || L === 'aurora') { const au = L === 'aurora'; az = au ? side * u(1.7, 2.5) : side * u(.12, .5); el = au ? u(.35, .6) : u(.24, .38); // moonlight
    S = { exposure: 1.55, exposureUnder: 1.9, sun: au ? [.36, .52, .62] : [.46, .56, .82], sunGlow: [.085, .10, .135], haze: .00012, hazeH: 900, spray: [.12, .14, .19], drift: .0003, dark: .11, night: true,
      lamp: { color: [1, .74, .46], power: 13, far: 17, glow: [3.4, 2.5, 1.45] }, lure: [.78, .92, 1, 2.6] };
    k = { night: true, air: [.8, au ? .040 : .050], tint: au ? [.50, .95, 1.25] : [.60, .82, 1.5], cover: au ? u(.10, .22) : u(.22, .40), thick: 800, base: 1300, size: u(1400, 2100), high: .2, sunC: [.13, .15, .20], amb: [.020, .028, .048], ambLow: [.013, .018, .030], disc: [1.3, 1.3, 1.22], discR: .0145, ground: [.004, .006, .010] };
  } else { az = side * u(.55, 1.6); el = u(.20, .34); // morning
    S = { exposure: 1.05, sun: [5.8, 4.05, 2.35], sunGlow: [15, 9.8, 5.2], haze: u(.0007, .0018), hazeH: u(45, 90), spray: [.80, .77, .72] };
    k = { air: [u(1.1, 1.7), 1.12], cover: u(.16, .44), thick: u(500, 1100), base: 1500, size: u(1100, 1900), high: u(.4, .9), sunC: [1.48, 1.06, .70], amb: [.41, .47, .61], ambLow: [.44, .41, .43], disc: [1, .80, .50] };
  }
  if (!S.night) { if (dry) { k.cover *= .45; k.high *= .6; } if (wet && L !== 'overcast') { k.cover = Math.min(.6, k.cover + .10); k.thick *= 1.4; k.base *= .7; S.haze *= 1.5; S.hazeH = Math.min(S.hazeH, 260); } if (ice) { k.air[0] *= .7; k.sunC = mixC(k.sunC, [1.3, 1.3, 1.35], .15); } }
  k.sun = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)]; k.seed = 1 + R() * 90;
  k.ground ||= land === 'desert' ? [.15, .10, .06] : ice ? [.26, .30, .35] : wet ? [.05, .07, .035] : [.055, .065, .045];
  S.dark = S.dark || 1; S.sky = k; return S;
}

// ==================================================================== water
const WATER = {
  clear: { body: [.008, .046, .048], glow: [.012, .062, .054], k: [.34, .105, .120], kUnder: [.130, .062, .074], deep: [.050, .172, .160], up: [.65, .90, .86], see: 30 },
  blue: { body: [.004, .044, .086], glow: [.010, .070, .092], k: [.36, .085, .060], kUnder: [.130, .046, .034], deep: [.014, .122, .250], up: [.45, .80, .97], see: 26 },
  turquoise: { body: [.014, .125, .130], glow: [.015, .090, .082], k: [.32, .075, .085], kUnder: [.120, .045, .052], deep: [.035, .235, .275], up: [.60, .92, .94], see: 42 },
  green: { body: [.013, .030, .012], glow: [.010, .026, .008], k: [.42, .20, .30], kUnder: [.150, .100, .190], deep: [.055, .100, .038], up: [.85, .84, .45], see: 14, exposureUnder: 1.45 },
  tea: { body: [.030, .015, .0045], glow: [.030, .014, .003], k: [.30, .56, 1.25], kUnder: [.085, .150, .320], deep: [.135, .072, .020], up: [.98, .74, .34], see: 10, exposureUnder: 1.4 },
  muddy: { body: [.098, .070, .036], glow: [.036, .026, .012], k: [.90, 1.15, 1.7], kUnder: [.150, .185, .285], deep: [.150, .112, .056], up: [.92, .80, .52], see: 5, exposureUnder: 1.3 },
  milky: { body: [.105, .235, .240], glow: [.020, .060, .060], k: [1.0, .70, .68], kUnder: [.155, .098, .100], deep: [.120, .250, .255], up: [.80, .94, .94], see: 6, exposureUnder: 1.0 },
  black: { body: [.0060, .0042, .0036], glow: [.012, .006, .002], k: [.50, .85, 1.5], kUnder: [.095, .175, .370], deep: [.070, .029, .008], up: [.92, .56, .20], see: 8, exposureUnder: 1.7 },
};
export function waterFor(place, base = {}) {
  const R = dice(place, 'water'), W = WATER[place.water] || WATER.green, sky = skyFor(place), night = sky.night, dim = sky.dark, soft = place.light === 'overcast' || place.light === 'misty' ? .82 : place.light === 'sunset' ? .6 : 1;
  const j = [0, 1, 2].map(() => .86 + R() * .28), J = (c, k) => c.map((v, i) => v * j[i] * k), t = 1 / Math.max(.03, Math.min(...W.kUnder));
  const w = { h: .06, long: 6, short: .9, dir: R() * 6.28, spread: 1.2, steep: .55, ripple: .05, tile: 4.4 + R() * 1.4, gusts: .6 + R() * .35, foam: 0, body: J(W.body, dim * soft), glow: J(W.glow, dim * soft) };
  if (night) w.foamC = [.12, .14, .18]; else if (soft < 1) w.foamC = place.light === 'sunset' ? [.80, .62, .56] : [.80, .84, .87];
  const o = Object.assign({}, W, { k: W.k.slice(), kUnder: W.kUnder.slice(), deep: J(W.deep, night ? .13 : lerp(1, soft, .5)), up: J(W.up, night ? .10 : lerp(1, soft, .5)), dim: .25, rays: night ? .15 : place.light === 'overcast' ? .5 : 1, rayLen: 8, caustics: night ? .2 : place.light === 'overcast' ? .3 : .75,
    seeUnder: clamp(t * 1.35, 15, 28), exposureUnder: (W.exposureUnder || 1.1) * (night ? 1.6 : place.light === 'sunset' ? 1.25 : 1), snow: [.01, .8, .75, 0], net: 1.6 });
  delete o.body; delete o.glow; Object.assign(o, base); o.water = Object.assign(w, base.water || {}); return o;
}

// ==================================================================== what grows here
// Tree recipes. h: height in metres, tint: colour, mess: how different each one is, clump: 0 even .. .6 in groups
const conif = (o, x) => Object.assign({ kind: 'conifer', n: 5, cell: [256, 512], o, h: [9, 20], tint: [.8, .84, .78], mess: .45 }, x);
const leafy = (o, x) => Object.assign({ kind: 'broad', n: 4, cell: [384, 384], o, h: [8, 17], tint: [.85, .9, .62], mess: .4 }, x);
const BUSH = (x, o) => Object.assign({ kind: 'broad', n: 3, cell: [256, 256], o: Object.assign({ seed: 18, trunk: .06, wide: .46, thick: .014 }, o), h: [1.5, 5.5], tint: [.85, .92, .6], mess: .45, low: true }, x);
export function landLook(place, foot) {
  const R = dice(place, 'land'), u = (a, b) => lerp(a, b, R()), sd = () => 1 + (R() * 900 | 0), T = place.temp ?? 15, lat = Math.abs(place.lat || 45), land = place.land, H = clamp(place.hills ?? .3), cold = T < 11 || lat > 56;
  const K = { foot: 'cobble', trees: [], bush: null, tex: ['cobble', 'grass', 'rock'], colA: [1, 1, 1], colB: [1, 1, .8], colR: [1.05, 1.03, 1], shape: 'ridge', count: 2600, woods: 1, line: 1e9, rocks: 1, far: [.55, .70, .60], farR: [.92, .92, .96] };
  // snow on the mountains? the line sits lower where it is cold
  const chill = clamp((lat - 28) / 38) * .55 + clamp((16 - T) / 18) * .55; K.snowline = chill > .22 ? lerp(.85, .12, clamp(chill)) : null;
  const greens = [[.82, .92, .58], [.62, .76, .46], [.95, .98, .60], [.70, .88, .62], [.88, .84, .50]];
  const summer = pick(R, greens), aut = [[2.0, 1.0, .40], [2.1, 1.35, .45], [1.8, .72, .36], [1.5, 1.3, .55]];
  const autumn = T < 15 && T > 3 && lat > 34 && R() < .45; // the leaves are turning
  if (land === 'pines') {
    const v = lucky(R, [[3, 'spruce'], [3, 'fir'], [2, 'tall'], [inRegion(place, 'nasia', 'europe') ? 2.5 : .5, 'larch']]);
    K.trees.push(v === 'spruce' ? conif({ seed: sd(), slim: u(.13, .16) }, { tint: pick(R, [[.50, .56, .50], [.56, .66, .66], [.62, .68, .50]]), h: [10, 22] }) : v === 'fir' ? conif({ seed: sd(), slim: u(.18, .22) }, { tint: pick(R, [[.86, .92, .78], [.72, .84, .62], [.98, .96, .70]]) }) : v === 'tall' ? conif({ seed: sd(), slim: .20, low: u(.36, .5), full: .8 }, { tint: [.86, .90, .62], h: [13, 25], clump: .2 }) : conif({ seed: sd(), slim: .17, full: .7 }, { tint: autumn ? [2.3, 1.55, .55] : [1.15, 1.3, .72], h: [10, 20] }));
    if (R() < .55) K.trees.push(leafy({ seed: sd(), trunk: .22, wide: .24, thick: .016, bark: [1.7, 1.65, 1.5] }, { n: 3, cell: [256, 512], tint: autumn ? [2.0, 1.5, .5] : [1.1, 1.15, .62], h: [8, 15], share: u(.10, .35), clump: .45 })); // birch or aspen
    K.colB = pick(R, [[1.1, 1.05, .7], [.9, .95, .75], [1.35, 1.15, .75]]); K.bush = BUSH(autumn ? { tint: [1.7, 1.1, .5] } : {}); K.far = [.42, .56, .46]; K.count = 3000; K.shade = .72;
  } else if (land === 'broadleaf') {
    if (inRegion(place, 'australia', 'aus') || (inRegion(place, 'safrica') && R() < .4)) { // gum trees over dry grass
      K.trees.push(leafy({ seed: sd(), trunk: .42, wide: u(.28, .36), size: .042, cards: 10, thick: .020, bark: [1.5, 1.42, 1.28], limbs: 15 }, { tint: [.86, .96, .80], h: [12, 24], clump: .25 })); K.colB = [1.9, 1.5, .95]; K.colA = [1.15, 1, .85]; K.bush = BUSH({ tint: [.95, 1, .78] }); K.count = 1700; K.woods = .8;
    } else { K.trees.push(leafy({ seed: sd(), trunk: u(.12, .26), wide: u(.34, .46), limbs: 20, thick: .022 }, { tint: summer, autumn: autumn && aut, h: [9, 20] }));
      if (R() < .5) K.trees.push(leafy({ seed: sd(), trunk: .10, wide: u(.18, .24), thick: .016, bark: [1.0, .9, .8] }, { n: 3, cell: [256, 512], tint: mul(summer, u(.8, 1.15)), autumn: autumn && aut, h: [12, 23], share: .3, clump: .4 })); else if (R() < .6) K.trees.push(conif({ seed: sd(), slim: .16 }, { n: 4, tint: [.55, .62, .52], share: .2, clump: .4 }));
      K.colB = pick(R, [[1.0, 1.2, .62], [.9, 1.05, .6], [1.35, 1.3, .72]]); K.bush = BUSH({ tint: mul(summer, .95), autumn: autumn && aut }); K.count = 2300; }
    K.shape = 'round'; K.foot = lucky(R, [[2, 'grass'], [1.5, 'mud'], [1, 'cobble']]); K.far = autumn ? [1.15, .75, .45] : [.55, .82, .45]; K.shade = .74;
  } else if (land === 'palms') {
    K.trees.push({ kind: 'palm', n: 5, cell: [512, 512], o: { seed: sd(), bend: u(.12, .45) }, h: [8, 16], tint: pick(R, [[.62, .66, .50], [.70, .72, .50], [.56, .64, .50]]), mess: .45, d0: 1.5, detail: .4 }); K.trees.push(leafy({ seed: sd(), trunk: .10, wide: .44, leaf: 'big', size: .07 }, { tint: [.70, .82, .52], h: [3, 7], share: .22, d0: 9 }));
    K.bush = BUSH({ tint: [.72, .82, .52] }, { leaf: 'big', size: .07 }); K.foot = 'sand'; K.colA = pick(R, [[1.22, 1.16, 1.02], [1.12, 1.0, .82], [1.25, 1.2, 1.12]]); K.colB = [.8, 1, .6]; K.shape = 'round'; K.far = [.40, .66, .36]; K.count = 1500; K.shade = .7;
  } else if (land === 'jungle') {
    const g = u(.78, 1.05); K.trees.push(leafy({ seed: sd(), trunk: .44, thick: .017, wide: u(.32, .40), limbs: 24, cards: 13, size: .062, bark: [.66, .60, .52] }, { n: 5, cell: [512, 512], tint: [.95 * g, g, .76 * g], h: [14, 32], mess: .5 }), leafy({ seed: sd(), trunk: .05, wide: .42, cards: 12, size: .085, leaf: 'big', thick: .014 }, { cell: [256, 256], tint: [.9 * g, g, .72 * g], h: [4, 11], share: 1.1, low: true, foot: .3 }), { kind: 'palm', n: 4, cell: [512, 512], o: { seed: sd(), bend: .16 }, h: [8, 18], tint: [.66, .72, .52], mess: .4, share: u(.06, .3), detail: .8 });
    K.foot = 'mud'; K.colA = [1.6, 1.3, .95]; K.colB = [.75, .9, .5]; K.shape = 'round'; K.far = [.34, .62, .30]; K.count = 2300; K.shade = .6;
  } else if (land === 'desert') {
    const v = lucky(R, [[inRegion(place, 'nwamerica', 'namerica', 'camerica', 'australia', 'aus', 'tepac') ? 4 : 1, 'red'], [inRegion(place, 'africa', 'indian', 'eatl', 'nasia', 'med') ? 3 : .4, 'dune'], [2, 'gold']]);
    K.desert = v; K.shape = v === 'dune' ? 'dune' : 'mesa'; K.tex = ['sand', 'sand', 'rock']; K.foot = 'sand'; K.colR = v === 'red' ? pick(R, [[1.75, .92, .56], [1.6, .80, .52]]) : v === 'gold' ? [1.65, 1.32, .92] : [1.35, 1.1, .8]; K.colA = v === 'red' ? [1.10, .76, .52] : [1.16, 1.0, .74]; K.colB = v === 'red' ? [1.02, .62, .40] : v === 'gold' ? [1.02, .84, .60] : [1.18, .90, .58];
    K.trees.push(BUSH({ tint: [1.75, 1.6, 1.25], h: [.5, 2.6], clump: .45, d0: 3, d1: 190 }, { size: .045, cards: 9, seed: sd() })); if (v === 'red' && inRegion(place, 'nwamerica', 'camerica', 'tepac', 'namerica')) K.trees.push({ kind: 'saguaro', n: 4, cell: [256, 512], o: { seed: sd() }, h: [4, 8.5], tint: [1, 1.05, .85], mess: .3, share: .12, detail: 0 }); if (v !== 'red' && R() < .75) K.trees.push({ kind: 'palm', n: 4, cell: [512, 512], o: { seed: sd(), bend: .10 }, h: [6, 13], tint: [.72, .78, .58], mess: .3, share: .2, d1: 16, d0: 1, clump: .55, detail: .4 });
    K.bush = BUSH({ tint: [1.25, 1.25, .8], h: [.8, 3] }, { size: .05 }); K.count = 750; K.woods = .4; K.bands = v !== 'dune'; K.far = K.colB; K.farR = K.colR; K.dryPeaks = true;
  } else if (land === 'savanna') {
    K.trees.push(leafy({ seed: sd(), trunk: .56, top: .80, wide: u(.52, .62), thick: .020, limbs: 20, size: .040, cards: 14, bark: [.72, .62, .50] }, { n: 5, cell: [512, 384], tint: [.86, .92, .56], h: [6, 12.5], clump: .38, d0: 9 })); K.bush = BUSH({ tint: [1.05, .98, .62], h: [1, 3.6] }, { seed: sd() }); K.trees.push(Object.assign(BUSH({ tint: [1.15, 1.02, .62], h: [1.2, 3.6], share: .8, clump: .4 }, { seed: sd() }), {}));
    K.foot = R() < .5 ? 'mud' : 'grass'; K.colA = [1.9, 1.45, .95]; K.colB = pick(R, [[2.6, 1.85, 1.15], [2.3, 1.75, 1.0], [2.7, 1.75, 1.2]]); K.shape = 'round'; K.count = 620; K.woods = .3; K.far = [1.35, 1.0, .62]; K.gold = true;
  } else if (land === 'tundra') {
    K.trees.push(BUSH({ tint: pick(R, [[2.9, 1.45, .75], [2.5, 1.85, .8], [1.9, 1.75, .85]]), h: [.4, 1.7], clump: .5, d0: 4, d1: 150 }, { seed: sd(), size: .06 })); K.colB = pick(R, [[1.75, 1.15, .72], [1.5, 1.25, .75], [1.9, 1.0, .68]]); K.count = 900; K.woods = .35; K.rocks = 1.8; K.shape = 'round'; K.patch = [1.3, .9]; K.far = [.95, .85, .62]; K.snowline = Math.min(K.snowline ?? 1, .28); K.dust = .45; K.bush = null;
  } else if (land === 'alpine') {
    K.trees.push(conif({ seed: sd(), slim: u(.14, .18) }, { tint: pick(R, [[.50, .58, .50], [.62, .70, .52]]), h: [8, 18], clump: .36 })); if (R() < .4) K.trees.push(conif({ seed: sd(), slim: .17, full: .7 }, { n: 4, tint: autumn ? [2.3, 1.55, .5] : [1.1, 1.25, .7], share: .35, clump: .4 }));
    K.colB = pick(R, [[1.0, 1.4, .62], [.95, 1.25, .7], [1.2, 1.3, .7]]); K.colR = [1.12, 1.1, 1.08]; K.count = 2000; K.woods = .7; K.line = 75; K.snowline = Math.min(K.snowline ?? .5, .42); K.bush = BUSH({}); K.far = [.50, .74, .46];
  } else if (land === 'moor') {
    K.trees.push(BUSH({ tint: [1.3, 1.25, .6], h: [.6, 2.4], clump: .55, d0: 4, d1: 170 }, { seed: sd() })); K.colB = pick(R, [[.85, 1.35, .60], [1.0, 1.25, .62], [1.2, 1.15, .66]]); K.colA = [1.4, 1.15, .9]; K.count = 420; K.woods = .3; K.shape = 'round'; K.walls = true; K.heather = R() < .6; K.far = [.62, .92, .46]; K.foot = lucky(R, [[2, 'cobble'], [2, 'rock'], [1, 'grass']]); K.bush = BUSH({ tint: [1.2, 1.25, .6], h: [.5, 1.6] });
  } else if (land === 'bamboo') {
    K.trees.push({ kind: 'bamboo', n: 4, cell: [384, 512], o: { seed: sd() }, h: [8, 15], tint: pick(R, [[.56, .62, .40], [.48, .60, .40], [.68, .66, .38]]), mess: .3, detail: .6 }, leafy({ seed: sd(), trunk: .10, wide: .42, leaf: 'big', size: .07 }, { tint: [.60, .74, .46], h: [5, 13], share: .5, clump: .4 }));
    K.bush = BUSH({ tint: [.8, .95, .5] }); K.colB = [.85, 1.1, .55]; K.shape = 'peaky'; K.foot = lucky(R, [[2, 'cobble'], [1.5, 'mud'], [1, 'grass']]); K.far = [.42, .68, .40]; K.count = 2300; K.shade = .68;
  } else if (land === 'town') {
    K.town = true; K.rocks = .5; K.style = townStyle(place); const hot = T > 23; K.trees.push(hot ? { kind: 'palm', n: 5, cell: [512, 512], o: { seed: sd(), bend: .2 }, h: [7, 13], tint: [.74, .78, .56], mess: .3, detail: .4, clump: .2 } : inRegion(place, 'med') ? conif({ seed: sd(), slim: .075, full: 1.3, low: .04 }, { tint: [.55, .64, .44], h: [7, 14], clump: .3 }) : leafy({ seed: sd(), trunk: .2, wide: .4, limbs: 20 }, { tint: summer, autumn: autumn && aut, h: [6, 14] }), leafy({ seed: sd(), trunk: .12, wide: .42 }, { cell: [256, 256], tint: mul(summer, .9), h: [4, 9], share: .5 }));
    K.colB = hot ? [.9, 1.05, .6] : [1.05, 1.2, .65]; K.shape = 'round'; K.count = 1100; K.woods = .6; K.foot = lucky(R, [[2, 'cobble'], [1, 'sand'], [1, 'grass']]); K.bush = BUSH({ tint: mul(summer, .95), h: [1, 3] }); K.trees.forEach((t) => { t.d0 = 14; t.clump = .3; }); K.far = [.55, .75, .45];
  } else if (land === 'snow') {
    K.tex = ['snow', 'snow', 'rock']; K.foot = 'snow'; if (lat < 72 && place.kind !== 'ice') K.trees.push(conif({ seed: sd(), slim: u(.13, .19) }, { snow: u(.55, .95), tint: [.62, .70, .68], h: [7, 18], clump: .25 }), conif({ seed: sd(), slim: .16, low: .3 }, { n: 3, snow: .5, tint: [.5, .56, .52], h: [6, 14], share: .3 })); K.colA = K.colB = [1, 1, 1]; K.colR = [.85, .88, .95]; K.count = 2000; K.woods = .75; K.white = true; K.snowline = .06; K.far = [1, 1, 1]; K.bush = null;
  } else { K.trees.push(BUSH({ h: [.6, 1.8], clump: .5, tint: [1.1, 1.05, .6] })); K.count = 260; K.woods = .3; K.foot = 'rock'; K.colB = [1.3, 1.2, .8]; K.shape = 'round'; }
  if (cold && land !== 'snow' && land !== 'alpine' && land !== 'tundra' && T < 5 && K.trees[0]) K.dust ??= .25;
  if (foot) K.foot = foot; K.tex[0] = { sand: 'sand', cobble: 'cobble', rock: 'rock', mud: 'soil', grass: 'grass', snow: 'snow' }[K.foot] || 'cobble';
  if (K.foot === 'grass') K.colA = mul(K.colB, .9); else if (K.foot === 'rock') K.colA = K.colR; else if (K.foot === 'mud') K.colA = land === 'savanna' || land === 'jungle' ? K.colA : [1.5, 1.35, 1.1]; else if (K.foot === 'sand' && !['palms', 'desert'].includes(land)) K.colA = pick(R, [[1.02, .97, .88], [.86, .82, .76], [1.1, 1.0, .82]]);
  return K;
}
function townStyle(p) { // house colours round the world
  const lat = Math.abs(p.lat || 45);
  if (inRegion(p, 'med', 'eatl')) return { wall: [[.95, .93, .88], [.96, .90, .78], [.92, .78, .62], [.95, .95, .95], [.88, .66, .52]], roof: [[.72, .34, .20], [.66, .30, .18], [.78, .42, .26]], pitch: .22, tall: .45 };
  if (lat > 54 || inRegion(p, 'arctic')) return { wall: [[.62, .12, .09], [.90, .88, .82], [.86, .62, .20], [.55, .10, .08], [.30, .42, .52], [.88, .84, .74]], roof: [[.16, .16, .18], [.24, .20, .19], [.12, .13, .15]], pitch: .55, tall: .15 };
  if (inRegion(p, 'easia', 'nwpac')) return { wall: [[.88, .85, .78], [.52, .40, .30], [.80, .78, .74], [.38, .29, .22]], roof: [[.16, .18, .21], [.24, .26, .29], [.20, .24, .26]], pitch: .34, tall: .35 };
  if ((p.temp ?? 15) > 23) return { wall: [[.95, .80, .55], [.55, .80, .82], [.94, .92, .86], [.95, .66, .58], [.72, .86, .66]], roof: [[.62, .30, .22], [.55, .56, .58], [.40, .20, .17]], pitch: .28, tall: .25 };
  return { wall: [[.90, .88, .82], [.62, .36, .27], [.84, .80, .70], [.50, .53, .56], [.70, .60, .48], [.92, .92, .90]], roof: [[.24, .23, .25], [.38, .22, .17], [.30, .28, .27]], pitch: .42, tall: .3 };
}

// ==================================================================== tree photos
// Borrow the tree growers from world-plants.js: near() hands its two shapes to kit.many, so a pretend kit can catch them
function growTree(P, kind, o) {
  if (kind === 'bamboo') return bamboo(rng(o.seed || 3)); if (kind === 'saguaro') return saguaro(rng(o.seed || 3));
  const got = [], net = new Plants({ surf: () => null, mat: () => null, many: (_, g) => got.push(g) }, null); net._l = P.leaves; net.near(null, kind, o, []); return { leaf: got[0], wood: got[1] };
}
function bamboo(R) { // a clump of canes that bow over at the top
  const W = [], C = new Cards(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < 17; i++) { const an = R() * 6.28, r = Math.sqrt(R()) * .10, h = .62 + R() * .36, dx = Math.cos(an), dz = Math.sin(an), bend = .06 + R() * .22, P = [], g = .7 + R() * .5; const at = (t) => [dx * (r + bend * t * t * t), h * (t - .10 * bend * 4 * t * t * t), dz * (r + bend * t * t * t)]; for (let k = 0; k <= 12; k++) { const t = k / 12, q = at(t); P.push([q[0], q[1], q[2], .0052 * (1 - t * .75) * (k % 2 ? 1.12 : 1)]); } W.push(tube(P, 5, (t) => [1.0 * g, 1.25 * g, .48 * g], 5));
    for (let k = 0; k < 26; k++) { const t = .32 + .68 * Math.pow(R(), .75), q = at(t), s = .030 + R() * .030, l2 = R() * 6.28, out = .055 * R(); c.set(q[0] + Math.cos(l2) * out, q[1] - R() * .02, q[2] + Math.sin(l2) * out); a.set(Math.cos(l2), -.55 - R() * .5, Math.sin(l2)).normalize().multiplyScalar(s * 1.5); b.set(-Math.sin(l2), 0, Math.cos(l2)).multiplyScalar(s * .8); n.set(Math.cos(l2) * .6, .7, Math.sin(l2) * .6).normalize(); const v = (.55 + .55 * t) * (.7 + R() * .5); C.add(c, a, b, n, CELL.needle, [v * 1.35, v * 1.5, v * .95]); } }
  return { wood: join(W), leaf: C.geo() };
}
function saguaro(R) { // the big desert cactus with its arms up
  const W = [], rib = (t) => { const k = .85 + .3 * Math.abs(Math.sin(t * 40)); return [.55 * k, .82 * k, .40 * k]; }, r = .038 + R() * .008; W.push(tube([[0, 0, 0, r * .8], [0, .3, 0, r], [0, .8, 0, r], [.004, .93, 0, r * .8], [.004, .985, 0, r * .35], [.004, .99, 0, .001]], 12, rib, 3));
  for (let i = 0, m = 1 + R() * 3.4 | 0; i < m; i++) { const an = R() * 6.28, y = .34 + R() * .22, L = .10 + R() * .05, h = .18 + R() * .24, dx = Math.cos(an), dz = Math.sin(an), q = r * .68; W.push(tube([[0, y, 0, q * .8], [dx * L * .7, y + .012, dz * L * .7, q], [dx * L, y + .055, dz * L, q], [dx * L * 1.04, y + h, dz * L * 1.04, q], [dx * L * 1.04, y + h + .03, dz * L * 1.04, q * .4], [dx * L * 1.04, y + h + .034, dz * L * 1.04, .001]], 10, rib, 3)); }
  return { wood: join(W), leaf: null };
}
// Grow a few trees of one recipe and photograph them from the side, colour and bumps (like Plants.photos, plus snow on the branches)
export function shoot(P, S) {
  const B = P.kit.B, r = B.r, n = S.n, w = S.cell[0] * n, h = S.cell[1], sc = new THREE.Scene(), bark = P.kit.tex('bark'), R = rng((S.o.seed || 5) + 77), palm = S.kind === 'palm';
  const M = (leaf, nor) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: leaf ? P.leaves : bark.map } }, vertexShader: 'attribute vec3 color; varying vec3 vC,vN,vP; varying vec2 vU; void main(){ vC=color; vP=position; vN=normalize(mat3(modelViewMatrix)*normal); vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: NOISE + `uniform sampler2D t; varying vec3 vC,vN,vP; varying vec2 vU; void main(){ vec4 k=texture2D(t,vU${leaf ? '' : '*vec2(1.,.6)'}${leaf && palm ? ',-1.6' : ''}); ${leaf ? 'if(k.a<.45) discard; k.rgb/=max(k.a,.5);' : 'k.rgb*=1.6;'} ${nor ? 'vec3 n=normalize(vN); n.z=abs(n.z)+.15; n=normalize(n); gl_FragColor=vec4(n*.5+.5,1.);' : `vec3 c=k.rgb*vC; ${S.snow ? `float sn=smoothstep(.30,.72,vC.g*.55+.30*vn(vP.xy*42.)+.28*vn(vP.zy*15.)-.30+${(S.snow * .42).toFixed(3)}); c=mix(c,vec3(1.35,1.42,1.5)*(.55+.5*vC.g),sn*.93);` : ''} gl_FragColor=vec4(c,1.);`} }` });
  const mats = [M(1, 0), M(0, 0), M(1, 1), M(0, 1)], items = [], bb = new THREE.Vector2(), b1 = new THREE.Box3();
  for (let i = 0; i < n; i++) { const g = growTree(P, S.kind, Object.assign({}, S.o, { seed: (S.o.seed || 5) * 7 + i * 131 })), G2 = new THREE.Group(), ms = [g.leaf && new THREE.Mesh(g.leaf, mats[0]), new THREE.Mesh(g.wood, mats[1])]; ms.forEach((m) => m && G2.add(m)); G2.rotation.y = palm ? (i % 2 ? .5 : 2.7) : R() * 6.28; G2.updateMatrixWorld(true); b1.setFromObject(G2); G2.position.x = -(b1.min.x + b1.max.x) / 2; bb.x = Math.max(bb.x, (b1.max.x - b1.min.x) / 2 * 1.03); bb.y = Math.max(bb.y, b1.max.y * 1.02); sc.add(G2); items.push([ms[0], ms[1], G2]); }
  const vw = bb.x, vh = bb.y, y0 = S.o.y0 ?? -.02; items.forEach((q, i) => { q[2].position.x += i * vw * 2; });
  const cam = new THREE.OrthographicCamera(-vw, vw * (n * 2 - 1), vh, y0, -4, 4), cc = new THREE.Color(), ca = r.getClearAlpha(); r.getClearColor(cc); cam.updateMatrixWorld();
  const cols = B.rt(w, h, { srgb: true, depth: true, samples: 4 }), nor = B.rt(w, h, { depth: true, samples: 4 }), cols2 = B.rt(w, h, { mips: true, srgb: true }), nor2 = B.rt(w, h, { mips: true });
  r.setClearColor(0x000000, 0); r.setRenderTarget(cols); r.clear(); r.render(sc, cam); for (const q of items) { if (q[0]) q[0].material = mats[2]; q[1].material = mats[3]; } r.setRenderTarget(nor); r.clear(); r.render(sc, cam); r.setRenderTarget(null); r.setClearColor(cc, ca);
  for (const q of items) { q[0]?.geometry.dispose(); q[1].geometry.dispose(); } mats.forEach((m) => m.dispose());
  // spread the leaf colours outward so no dark rim shows round the edges
  const bleed = 'uniform sampler2D t; uniform vec2 px; void main(){ vec4 c=texture2D(t,vUv); vec3 s=c.rgb; float w=c.a; if(c.a<.98) for(int r=1;r<=5;r++) for(int k=0;k<8;k++){ float a=float(k)*.785+float(r); vec4 q=texture2D(t,vUv+vec2(cos(a),sin(a))*px*float(r*r)*.8); float g=exp(-float(r)*1.6); s+=q.rgb*g; w+=q.a*g; } gl_FragColor=vec4(w>.0005? s/w : vec3(DEF),c.a); }';
  for (const [x, y, d] of [[cols, cols2, '.05,.07,.03'], [nor, nor2, '.5,.5,1.']]) { B.run(bleed.replace('DEF', d), { t: { value: x.texture }, px: { value: new THREE.Vector2(1 / w, 1 / h) } }, y); x.dispose(); } P.kit.junk.push(cols2, nor2);
  return { map: cols2.texture, normalMap: nor2.texture, n, aspect: vw * 2 / (vh - y0), y0: y0 / (vh - y0) };
}
// the plant box for this scene (one per scene, shared by everybody)
export const plantsOf = (c) => c.P ||= grow(c);

// ==================================================================== the land itself
export function landscape(c, place, opts = {}) {
  const { kit, above } = c, P = plantsOf(c), o = Object.assign({ shoreZ: -90, side: [-1.5, 1.5], wiggle: 1, width: 900, height: 1, cliff: 0, plants: 1, near: false, peaks: true }, opts), pl = o.seed === undefined ? place : Object.assign({}, place, { seed: o.seed }), R = dice(pl, 'shape'), K = o.look || landLook(pl, o.foot), H = clamp(place.hills ?? .3), s0 = R() * 60, s1 = R() * 60;
  const side = Array.isArray(o.side) ? o.side : [-o.side, o.side], front = Math.abs(o.shoreZ), out = Math.abs(o.sides ?? o.shoreZ), round = side[1] - side[0] > 6.2, night = c.S.night; if (o.near && !o.sheet) o.sheet = [62, -7, 42];
  // ---- where the water ends
  const shore = (a) => { const w = o.wiggle, base = lerp(front, out, sstep(.2, 1.4, Math.abs(a))); return base * (1 + w * (.16 * Math.sin(a * 2 + s0) + .30 * (spin(a, 3, s0) - .5) + .10 * (spin(a, 13, s0) - .5))); };
  const inland = o.inland || ((x, z) => { const a = Math.atan2(x, -z), r = Math.hypot(x, z); let d = r - shore(a); if (!round) { const e = Math.min(a - side[0], side[1] - a) * r; d = Math.min(d, e + (noise(r * .03, s1) - .5) * 30); } return d; });
  // ---- how high the ground is
  const rise = { sand: [1.5, 11], cobble: [1.3, 5], rock: [2.2, 3.2], mud: [1.4, 3.5], grass: [1.1, 3], snow: [1.0, 2.6] }[K.foot] || [1.3, 5], tall = (12 + 250 * Math.pow(H, 1.35) * (H > .6 && o.peaks && K.shape === 'ridge' ? .62 : 1)) * (place.light === 'aurora' ? .4 : 1) * o.height, cl = o.cliff;
  const hill = (x, z, d) => { // rolling, sharp, flat-topped or sandy
    const a = Math.atan2(x, -z), up = sstep(18, 420, d) * (.30 + 1.05 * spin(a, 1.7, s0)) * tall; if (H < .03 || up < .05) return 0; const X = x * .0024 + s0, Z = z * .0024 + s1;
    if (K.shape === 'mesa') { const q = fbm(X * 1.6, Z * 1.6, 5) * 1.5 - .22, st = 4.2, t = clamp(q) * st, f = Math.floor(t), e = t - f; return up * 1.25 * (f + sstep(.42, .62, e) + e * .12) / st; }
    if (K.shape === 'dune') { const w = fbm(X * 1.4, Z * 1.4, 3), q = 1 - Math.abs(((X * 2.9 + Z * 1.7 + w * 2.2) % 1 + 1) % 1 * 2 - 1); return up * .9 * (.25 * w + .8 * Math.pow(q, 1.35) * (.45 + w)); }
    if (K.shape === 'round') return up * (.15 + 1.1 * Math.pow(fbm(X * 1.25, Z * 1.25, 4), 1.4) + .10 * fbm(X * 7, Z * 7, 3));
    if (K.shape === 'peaky') return up * 1.25 * (.1 + 1.15 * Math.pow(fbm(X * 2.2, Z * 2.2, 4), 1.9) * 1.6);
    return up * (.25 + ridge(X * .95, Z * .95, 5) * 1.05); };
  const h = (x, z) => { const d = inland(x, z); let y; if (d < 0) y = Math.max(-1.6, d * .16); else { y = rise[0] * (1 - Math.exp(-d / rise[1])) + Math.min(d, 40) * .012 + (fbm(x * .06 + s0, z * .06, 4) - .5) * Math.min(d * .22, 3 + 9 * H) + hill(x, z, d); if (cl) y += cl * sstep(.4, 3 + cl * .35, d + (fbm(x * .09, z * .09 + s1, 4) - .5) * 9) * (.75 + .5 * noise(x * .02 + s1, z * .02)); if (d < 60) y = Math.max(y, .02 + d * .008); } return o.hold ? o.hold(x, z, y) : y; };
  // how far away the shore is in every direction, found by walking outward
  const NA = 360, edge = new Float32Array(NA + 1).fill(1e9); for (let i = 0; i <= NA; i++) { const a = side[0] + (side[1] - side[0]) * i / NA, sx = Math.sin(a), cz = -Math.cos(a); let p = 4; for (let r = 4; r < o.width; r += Math.max(1.5, r * .05)) { if (inland(sx * r, cz * r) > 0) { let lo = p, hi = r; for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; if (inland(sx * m, cz * m) > 0) hi = m; else lo = m; } edge[i] = hi; break; } p = r; } }
  const edgeAt = (a) => edge[clamp(Math.round((a - side[0]) / (side[1] - side[0]) * NA), 0, NA)];
  // ---- paint: the wet foot, then grass or sand or snow, then rock where it is steep
  const footTop = K.foot === 'sand' ? 1.5 : K.foot === 'cobble' ? .95 : K.foot === 'rock' ? 1.6 : .75, bandy = K.bands ? 'float sb=sin(P.y*.9+fbm(P.xz*.02)*5.)*.5+.5, s3=sin(P.y*.23+1.7+fbm(P.xz*.011)*3.)*.5+.5; g1*=mix(vec3(1.),mix(vec3(.74,.66,.62),vec3(1.22,1.16,1.05),sb*.55+s3*.45),rk);' : '';
  const dust = K.dust ? `{ float ds=smoothstep(.52,.62,fbm(P.xz*.045+9.)+.18*fbm(P.xz*.6)-.09-max(0.,.8-P.y)*.6+(gN.y-.93)*.6+${(K.dust * .22 - .1).toFixed(3)}); g1=mix(g1,vec3(.86,.90,.95),ds*.95); }` : '';
  const heath = K.heather ? '{ float he=smoothstep(.50,.62,fbm(P.xz*.030+4.)+.12*fbm(P.xz*.4)-.06); g1=mix(g1,vec3(.34,.20,.27)*(.5+1.6*dot(g1,vec3(.4))),he*.62*wb*(1.-rk)); }' : '';
  const gm = kit.landMat(K.tex[0], K.tex[1], K.tex[2], { sA: K.foot === 'cobble' ? .3 : .13, sB: .09, sR: cl || K.bands ? .035 : .05, wet: K.foot === 'sand' ? .55 : .34, slope: K.white ? 1.0 : K.shape === 'dune' ? .1 : K.bands ? 2.1 : K.shape === 'round' || K.shape === 'peaky' ? .85 : 1.4, bump: K.white ? 1.1 : 1.7, colA: K.colA, colB: K.colB, colR: K.colR, extra: bandy + heath + dust });
  const farShade = K.shade && place.light !== 'misty' ? K.shade : 1, base0 = K.foot === 'rock' ? .35 : 0;
  const paint = (x, y, z) => { const d = inland(x, z); return [sstep(footTop * .45, footTop * 1.25, y + (noise(x * .35, z * .35) - .5) * .5), (cl ? .55 * sstep(-1, 1, d) * sstep(cl * .5 + 14, cl * .4, d) : base0 * sstep(footTop, 0, y)) + (K.rocks > 1 ? .22 * noise(x * .08, z * .08) : 0), d > 0 ? lerp(1, farShade, sstep(12, 70, d)) * (K.gold || K.white ? 1 : .86 + .28 * noise(x * .05 + s1, z * .05)) : 1]; };
  const nx = Math.round(clamp((side[1] - side[0]) / (2 * PI) * 210, 60, 200)), r1 = Math.min(...edge) - 3, r0 = Math.min(900, Math.max(...edge.filter((q) => q < 1e8), 100) + o.width), cut = o.sheet, mid = (side[0] + side[1]) / 2;
  const ground = cut ? (x, z) => h(x, z) - (Math.abs(x) < cut[0] - 4 && z > cut[1] + 1 && z < cut[2] - 3 ? .8 : 0) : h;
  const polar = (x) => { const q = x * 2 - 1, s = Math.abs(q); return .5 + Math.sign(q) * (s * .72 + s * s * s * .28) * .5; };
  kit.land(above, side[0], side[1], r0, Math.max(3.5, Math.min(r1, 400)), nx, r0 > 400 ? 62 : 44, ground, paint, gm, { polar: true, easeZ: (t) => 1 - Math.pow(1 - t, 2.4), easeX: round ? polar : (t) => t, recv: false, noMirror: false });
  if (cut) kit.land(above, -cut[0], cut[0], cut[1], cut[2], 150, 62, h, paint, kit.landMat(K.tex[0], K.tex[1], K.tex[2], { sA: K.foot === 'cobble' ? .42 : .30, sB: K.white ? .3 : .22, sR: K.foot === 'rock' ? .16 : .22, wet: K.foot === 'sand' ? .30 : .20, slope: K.foot === 'cobble' ? .3 : .8, bump: K.white || K.foot === 'sand' ? 1 : K.foot === 'grass' || K.foot === 'mud' ? 1.1 : 2.1, colA: K.colA, colB: K.colB, colR: K.colR, extra: heath + dust }), { noMirror: true, easeZ: (t) => Math.pow(t, 2.0), easeX: (t) => { const q = t * 2 - 1; return .5 + Math.sign(q) * Math.pow(Math.abs(q), 2.1) * .5; } });
  if (o.peaks && H > .45 && K.shape !== 'dune') mountains(c, pl, K, { height: o.height, side });

  // ---- trees
  const spots = (n, sd, d0, d1, pw, clump, fn) => { const r = dice(pl, 'tree' + sd), L = []; for (let i = 0, g = 0; i < n && g < n * 4; g++) {
    let a = mid + (r() * 2 - 1) * (side[1] - side[0]) / 2; if (round && Math.abs(a) > 1.9 && r() < .5) a *= .5; const e = edgeAt(a); if (e > 1e8) { i++; continue; } const d = d0 + Math.pow(r(), pw) * (d1 - d0), q = e + d, x = Math.sin(a) * q, z = -Math.cos(a) * q; if (q < 13 || (z > -3 && q < 16 && Math.abs(x) < 9)) { i += .2; continue; } const dd = inland(x, z); if (dd < d0 * .5) { i += .4; continue; } if (clump && noise(x * .035 + s0 + sd, z * .035) < clump) { i += .5; continue; }
    if (round && Math.abs(x) < 2.6 && z > 0 && z < 60) continue; i++; const t = fn(r, x, z, dd); if (t) L.push(t); } return L; };
  const total = K.count * o.plants * clamp((side[1] - side[0]) / 3.6, .3, 1.25) * (night ? .85 : 1); let share = 0; K.trees.forEach((t) => { share += t.share || 1; });
  K.trees.forEach((t, i) => { const n = total * (t.share || 1) / share; if (n < 3) return; const ph = shoot(P, t), far = K.woods > .65 ? 430 : 300, span = t.d1 || (t.low ? 60 : far);
    const L = spots(n, i, t.d0 ?? (t.low ? 1 : 4), span, t.low ? 1.7 : 1.9, t.clump, (r, x, z, d) => { const y = h(x, z); if (y < .12 || y > K.line * (.7 + .6 * noise(x * .01, z * .01)) || (cl && d < cl * .5 + 3)) return null; const g = 1 - t.mess / 2 + r() * t.mess, w = (r() - .5) * .22, c0 = t.autumn && r() < .72 ? pick(r, t.autumn) : t.tint, big = t.low ? 1 : 1 + Math.min(.4, d * .002); return { x, z, y: y - .25, h: lerp(t.h[0], t.h[1], r()) * (r() < .15 ? .6 : 1) * big, k: r() * t.n | 0, flip: r() < .5, w: .88 + r() * .32, c: [c0[0] * g * (1 + w), c0[1] * g, c0[2] * g * (1 - w)] }; });
    if (L.length) P.forest(above, ph, L, { detail: t.detail ?? (t.snow ? .10 : .6), foot: t.foot ?? (t.snow ? .85 : .55), cut: t.kind === 'palm' ? .5 : .38 }); });
  if (K.bush && o.plants > 0) { const b = K.bush, n = 420 * Math.min(1.5, o.plants) * K.woods * K.woods * clamp((side[1] - side[0]) / 3.6, .3, 1.2), L = spots(n, 'b', K.foot === 'sand' ? 4 : -.3, K.foot === 'sand' ? 14 : 9, 1.2, .3, (r, x, z, d) => { if (cl && d < cl * .5 + 3) return null; const g = 1 - b.mess / 2 + r() * b.mess, c0 = b.autumn && r() < .6 ? pick(r, b.autumn) : b.tint; return { x, z, y: h(x, z) - .4, h: lerp(b.h[0], b.h[1], r()), k: r() * b.n | 0, flip: r() < .5, c: mul(c0, g) }; }); if (L.length) P.forest(above, shoot(P, b), L, { foot: .4 }); }
  // ---- rocks along the water
  const nr = Math.round((K.foot === 'rock' ? 150 : K.foot === 'cobble' ? 90 : K.foot === 'sand' ? 26 : 46) * K.rocks * Math.min(1, o.plants + .4)), rk = dice(pl, 'rocks'), RL = []; const dist = Math.min(...edge); for (let i = 0; i < nr; i++) { const a = lerp(side[0], side[1], rk()), e = edgeAt(a); if (e > 500 || e < 9) continue; const q = e - 2 + rk() * 4.5, x = Math.sin(a) * q, z = -Math.cos(a) * q; RL.push({ x, y: h(x, z) + .05, z, s: (.3 + rk() * rk() * (K.town ? 1 : K.foot === 'rock' ? 3 : 1.8)) * clamp(e / 70, .5, 1.6), sy: .7 + rk() * .5, ry: rk() * 6 }); }
  if (RL.length) kit.many(above, kit.wm(kit.rock(3 + (R() * 40 | 0), dist < 40 ? 1 : .5, .7)), kit.landMat(K.tex[0], 'soil', K.white ? 'rock' : K.tex[2], { sR: .3, wet: .3, slope: 1, colR: K.colR, bump: 1.6, extra: K.white ? 'g1=mix(g1,vec3(.88,.91,.95),smoothstep(.35,.75,gN.y+(br-.5)*.5));' : bandy }), RL);
  if (K.town) town(c, pl, K, h, inland, edgeAt, side); if (K.walls) moorland(c, pl, h, inland, edgeAt, side);
  return c.land = { h, inland, shore: edgeAt, look: K, P, gm };
}

// far mountains, cut by ice and rain. Snowy, green, or bare and banded, whatever fits the place
function mountains(c, place, K, o) {
  const R = dice(place, 'peaks'), H = clamp(place.hills), s = R() * 70, D = lerp(3900, 2700, R()), high = lerp(330, 1250, (H - .45) / .55) * (.85 + R() * .3) * o.height, sharp = K.shape === 'round' || K.shape === 'peaky' ? .45 + R() * .3 : .85 + R() * .35, fq = .8 + R() * .55, snow = K.snowline === null || K.dryPeaks ? 0 : Math.max(20, high * K.snowline), a0 = Math.max(o.side[0] - .15, -1.6), a1 = Math.min(o.side[1] + .15, 1.6), gap = (R() - .5) * 1.4;
  const f = (x, z) => { const a = Math.atan2(x, -z), r = Math.hypot(x, z), t = (r - D * .45) / (D * .75); if (t < 0) return -20; const env = sstep(0, .55, t) * sstep(1.35, .7, t) * (.40 + .95 * noise(a * 2.2 + s, s)) * (1 - .35 * Math.exp(-Math.pow((a - gap) * 4, 2))), X = x * .0005 * fq + s, Z = z * .0005 * fq, w = fbm(x * .0009 + s, z * .0009, 3) * .8; let y = .12 + ridge(X + w * .5, Z + w * .5, 6) * 1.15 * sharp + (1 - sharp) * 1.1 * fbm(X * 1.7, Z * 1.7, 5) + (fbm(x * .0016 + 3, z * .0016 + s, 5) - .5) * .55; if (K.bands) { const q = y * 4.5, i = Math.floor(q), e = q - i; y = (i + sstep(.35, .62, e)) / 4.5; } return env * high * y - 12; };
  const m = c.kit.landMat(K.white ? 'snow' : 'grass', K.white ? 'snow' : 'rock', 'rock', { sA: .006, sB: .008, sR: .0042, slope: snow || K.dryPeaks ? 1.8 : 1.0, bump: 1.1, breakup: .009, face: 1, colA: K.dryPeaks ? mul(K.colB, 1.4) : K.far, colR: K.farR, colB: snow ? [.8, .8, .82] : mul(K.far, 1.5), ...(snow ? { snow } : {}), extra: K.bands ? 'float sb=sin(P.y*.055+fbm(P.xz*.002)*5.)*.5+.5; g1*=mix(vec3(.80,.72,.68),vec3(1.16,1.10,1.0),sb);' : '' });
  c.kit.land(c.above, a0, a1, D * 1.7, D * .42, Math.round((a1 - a0) * 75), 46, f, (x, y) => snow ? [sstep(snow * .3, snow * .8, y), sstep(snow * .25, snow * .9, y) * .5, 1] : [sstep(high * .3, high * .9, y) * .5, sstep(high * .35, high, y) * (K.dryPeaks ? .6 : .25), 1], m, { polar: true, recv: false, noMirror: false });
}

// ---------- a little town by the water
function town(c, place, K, h, inland, edgeAt, side) {
  const { kit, above } = c, R = dice(place, 'town'), S = K.style, night = c.S.night, dusk = night || place.light === 'sunset';
  // one picture: the left half is a cottage wall, the right half a taller house
  const face = (lit) => kit.canvas(1024, 512, (g, W, Hh) => { const r = rng(31); g.fillStyle = lit ? '#000' : '#f1efec'; g.fillRect(0, 0, W, Hh); if (!lit) for (let i = 0; i < 2600; i++) { const v = 205 + r() * 45 | 0; g.fillStyle = `rgba(${v},${v},${v - 5},.35)`; g.fillRect(r() * W, r() * Hh, 3 + r() * 26, 1 + r() * 3); }
    const win = (x, y, w, q) => { const on = r() < .55; if (lit) { if (on) { g.fillStyle = pick(r, ['#ffc873', '#ffb85a', '#ffe0a0']); g.fillRect(x, y, w, q); } return; } g.fillStyle = '#d9d6cf'; g.fillRect(x - 5, y - 5, w + 10, q + 12); g.fillStyle = on ? '#3a4650' : '#2b333b'; g.fillRect(x, y, w, q); const s = g.createLinearGradient(x, y, x + w, y + q); s.addColorStop(0, 'rgba(190,215,235,.55)'); s.addColorStop(.6, 'rgba(120,140,160,0)'); g.fillStyle = s; g.fillRect(x, y, w, q); g.fillStyle = '#efece6'; g.fillRect(x + w / 2 - 2, y, 4, q); g.fillRect(x, y + q * .45, w, 4); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x - 5, y + q + 7, w + 10, 5); };
    for (let f = 0; f < 2; f++) for (let i = 0; i < 4; i++) { if (f === 1 && i === 1) { if (!lit) { g.fillStyle = '#4a3527'; g.fillRect(52 + i * 118, 330, 58, 182); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(58 + i * 118, 340, 46, 70); } continue; } win(48 + i * 118, 70 + f * 245, 62, 112); }
    for (let f = 0; f < 4; f++) for (let i = 0; i < 5; i++) win(512 + 38 + i * 96, 34 + f * 122, 46, 74); if (!lit) { g.fillStyle = 'rgba(40,40,40,.25)'; g.fillRect(0, Hh - 16, W, 16); } });
  const wallM = kit.mat({ map: face(false), roughness: .9, ...(dusk ? { emissiveMap: face(true), emissive: new THREE.Color(1, 1, 1), emissiveIntensity: night ? .9 : 1.1 } : {}) }), roofT = kit.canvas(256, 256, (g, W) => { const r = rng(5); g.fillStyle = '#cfcfcf'; g.fillRect(0, 0, W, W); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = 165 + r() * 80 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 16 + (y % 2) * 8, y * 16, 15, 14); } }, { wrap: true }), roofM = kit.mat({ map: roofT, vertexColors: true, roughness: .85, side: THREE.DoubleSide });
  // a wall box one unit big (with pointed ends) and a roof to sit on it
  const wall = (u0, u1, pitch) => { const P = [], U = [], q = (a, b, cc, d) => { for (const [v, uv] of [[a, [u0, 0]], [b, [u1, 0]], [cc, [u1, 1]], [a, [u0, 0]], [cc, [u1, 1]], [d, [u0, 1]]]) { P.push(...v); U.push(...uv); } }, X = .5, Z = .5, y0 = -.8; q([-X, 0, Z], [X, 0, Z], [X, 1, Z], [-X, 1, Z]); q([X, 0, -Z], [-X, 0, -Z], [-X, 1, -Z], [X, 1, -Z]); q([X, 0, Z], [X, 0, -Z], [X, 1, -Z], [X, 1, Z]); q([-X, 0, -Z], [-X, 0, Z], [-X, 1, Z], [-X, 1, -Z]);
    for (const s of [-1, 1]) { const t = s > 0 ? [[X, 1, Z], [X, 1, -Z], [X, 1 + pitch, 0]] : [[-X, 1, -Z], [-X, 1, Z], [-X, 1 + pitch, 0]]; for (const v of t) { P.push(...v); U.push(u0 + .012, .5); } } for (const [a, b] of [[[-X, Z], [X, Z]], [[X, -Z], [-X, -Z]], [[X, Z], [X, -Z]], [[-X, -Z], [-X, Z]]]) for (const v of [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], 0, b[1]], [a[0], y0, a[1]], [b[0], 0, b[1]], [a[0], 0, a[1]]]) { P.push(...v); U.push(u0 + .012, .03); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g; };
  const roof = (pitch) => { const L = [], ln = Math.hypot(.56, pitch * 1.12), an = Math.atan2(pitch, .5); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(1.1, .035, ln); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 4, u.getY(i) * 3); L.push(put(tint(g, 1, 1, 1), 0, 1 + pitch / 2 - .012, s * .272, s * an, 0, 0)); } L.push(put(tint(new THREE.BoxGeometry(.09, .34, .12), .75, .62, .55), .28, 1 + pitch * .85, .1)); return join(L); };
  const sets = [[], []], n = 230 * clamp((side[1] - side[0]) / 3, .35, 1.2), used = []; const mid = lucky(R, [[1, -.5], [1, 0], [1, .5]]);
  for (let i = 0, g = 0; i < n && g < 4000; g++) { let a = mid + (R() + R() + R() - 1.5) * 1.25; if (a < side[0] || a > side[1]) continue; const e = edgeAt(a); if (e > 500) { i++; continue; } if (e < 24) continue; const d = 5 + Math.pow(R(), 1.5) * 150, q = e + d, x = Math.sin(a) * q, z = -Math.cos(a) * q; if (inland(x, z) < 4) continue; const y = h(x, z), tall = R() < S.tall * (1 - d / 220), w = tall ? 9 + R() * 5 : 8 + R() * 6; if (y < .7 || used.some((p) => Math.hypot(p[0] - x, p[1] - z) < (p[2] + w) * .58)) continue; used.push([x, z, w]); i++;
    sets[tall ? 1 : 0].push({ x, y: y + .1, z, s: 1, sx: w, sy: tall ? 9 + R() * 4 : 4.6 + R() * 1.8, sz: w * (.72 + R() * .2), ry: -a + (R() - .5) * .5 + (R() < .35 ? PI / 2 : 0), c: mul(pick(R, S.wall), .85 + R() * .2) }); }
  sets.forEach((L, i) => { if (!L.length) return; const p = S.pitch * (i ? .55 : 1); kit.many(above, wall(i ? .5 : 0, i ? 1 : .5, p), wallM, L); kit.many(above, roof(p), roofM, L.map((t) => Object.assign({}, t, { c: mul(pick(R, S.roof), .85 + R() * .3) }))); });
  // a stone sea wall and a few moored boats
  const B = []; for (let i = 0; i < 9; i++) { const a = mid + (R() - .5) * 1.3, e = edgeAt(a); if (e > 300 || e < 52) continue; const q = e - 5 - R() * 9; B.push({ x: Math.sin(a) * q, y: .05, z: -Math.cos(a) * q, s: 1, sx: 1, ry: R() * 6, c: pick(R, [[.95, .95, .95], [.20, .35, .60], [.75, .15, .12], [.95, .95, .95], [.10, .30, .28]]) }); }
  if (B.length) { const g = new THREE.SphereGeometry(1, 14, 8, 0, 6.2832, PI / 2, PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setXYZ(i, x * 3.1, p.getY(i) * .55 + .62 + x * x * .22, p.getZ(i) * 1.05 * (1 - .35 * Math.max(0, x))); } g.computeVertexNormals(); const top = put(new THREE.CircleGeometry(1, 18), 0, .55, 0, -PI / 2, 0, 0, [2.8, .9, 1]); const mast = join([put(tint(new THREE.CylinderGeometry(.035, .045, 6.5, 6), .85, .85, .85), .3, 3.4, 0), put(tint(new THREE.BoxGeometry(1.5, .55, 1.0), .9, .9, .88), -.3, .8, 0), put(tint(new THREE.CylinderGeometry(.03, .03, 2.4, 5), .8, .8, .8), -.9, 1.5, 0, 0, 0, PI / 2)]); kit.many(above, g, kit.mat({ roughness: .4, side: THREE.DoubleSide }), B); kit.many(above, top, kit.mat({ color: 0xb09a78, roughness: .8, side: THREE.DoubleSide }), B.map((b) => Object.assign({}, b, { c: [1, 1, 1] }))); kit.many(above, mast, kit.mat({ vertexColors: true, roughness: .5 }), B.map((b) => Object.assign({}, b, { c: [1, 1, 1] }))); }
}

// ---------- dry stone walls and sheep for the green hills
function moorland(c, place, h, inland, edgeAt, side) {
  const { kit, above } = c, R = dice(place, 'walls'), L = [], ok = (x, z) => inland(x, z) > 5 && Math.hypot(x, z) > 22;
  for (let i = 0; i < 15; i++) { const a = lerp(side[0], side[1], R()), e = edgeAt(a); if (e > 500) continue; let q = e + 12 + R() * 130, x = Math.sin(a) * q, z = -Math.cos(a) * q, dir = R() < .5 ? a : a + PI / 2, P = []; dir += (R() - .5) * .5; const st = 3.2, n = 20 + R() * 30 | 0; for (let k = 0; k < n; k++) { if (!ok(x, z)) break; P.push([x, h(x, z) + .35, z, .42 + (k % 2) * .06]); dir += (R() - .5) * .10; x += Math.sin(dir) * st; z -= Math.cos(dir) * st; } if (P.length > 5) L.push(tube(P, 5, (t) => { const k = .75 + .5 * noise(t * 60, i); return [k, k, k * .96]; }, .5)); }
  if (L.length) kit.mesh(above, join(L), kit.surf('rock', { roughness: .95, color: new THREE.Color(1.25, 1.22, 1.15) }), { recv: false });
  const body = [put(tint(new THREE.SphereGeometry(1, 8, 6), .95, .93, .86), 0, .62, 0, 0, 0, 0, [.62, .36, .32]), put(tint(new THREE.SphereGeometry(.17, 6, 5), .12, .11, .10), .66, .74, 0, 0, 0, 0, [1.3, 1, .8])]; for (const [x, z] of [[-.35, .15], [-.35, -.15], [.35, .15], [.35, -.15]]) body.push(put(tint(new THREE.CylinderGeometry(.045, .04, .45, 4), .14, .13, .12), x, .2, z)); const flock = []; for (let i = 0; i < 46; i++) { const a = lerp(side[0], side[1], .5 + (R() - .5) * .8), e = edgeAt(a), q = e + 8 + R() * 90, x = Math.sin(a) * q, z = -Math.cos(a) * q; if (e < 500 && ok(x, z) && noise(x * .03, z * .03) > .42) flock.push({ x, y: h(x, z), z, s: 1.15 + R() * .35, ry: R() * 6 }); }
  kit.many(above, join(body), kit.mat({ vertexColors: true, roughness: 1 }), flock);
}

// ==================================================================== night extras: the lantern and the northern lights
export function extras(c, place) {
  const { kit, above, deck, S } = c; if (!S.night) return;
  if (S.lamp && !S.lampDrawn) { const [x, y, z] = S.lamp.at, L = [], w = [.42, .30, .20], m = [.10, .10, .11]; L.push(tube([[x, c.standY - .5, z, .032], [x, y + .22, z, .026], [x + .03, y + .30, z, .02], [x + .16, y + .32, z, .018]], 8, w)); const lx = x + .16; L.push(tube([[lx, y + .32, z, .004], [lx, y + .16, z, .004]], 5, m), put(tint(new THREE.CylinderGeometry(.03, .085, .06, 6), ...m), lx, y + .14, z), put(tint(new THREE.CylinderGeometry(.075, .075, .02, 6), ...m), lx, y - .09, z)); for (let i = 0; i < 6; i++) { const a = i * 1.047; L.push(tube([[lx + Math.cos(a) * .068, y - .08, z + Math.sin(a) * .068, .005], [lx + Math.cos(a) * .068, y + .12, z + Math.sin(a) * .068, .005]], 4, m)); }
    kit.mesh(deck, join(L), kit.mat({ vertexColors: true, roughness: .6 }), { cast: false }); kit.mesh(deck, put(new THREE.CylinderGeometry(.05, .05, .15, 12), lx, y + .01, z), kit.mat({ color: 0x111111, emissive: new THREE.Color(7, 4.8, 2.5) }), { recv: false }); }
  if (place.light !== 'aurora') return;
  // the northern lights: tall soft curtains far away that ripple slowly
  const R = dice(place, 'aurora'), pal = pick(R, [[[.10, 1.0, .42], [.42, .22, .85]], [[.12, .95, .55], [.85, .18, .55]], [[.20, 1.0, .30], [.15, .55, .85]]]), N = 120;
  for (let k = 0; k < 4; k++) { const Pp = [], U = [], I = [], D = 2300 + k * 260, a0 = -1.7 + R() * .5, a1 = 1.2 + R() * .5, ph = R() * 60, y0 = 230 + k * 190 + R() * 110, hh = 800 + R() * 600; for (let i = 0; i <= N; i++) { const t = i / N, a = lerp(a0, a1, t) + .16 * Math.sin(t * 9 + ph) + .07 * Math.sin(t * 23 + ph * 2), r = D + 420 * Math.sin(t * 6 + ph * 1.7), x = Math.sin(a) * r, z = -Math.cos(a) * r, y = y0 + 130 * Math.sin(t * 5 + ph); Pp.push(x, y, z, x * .93, y + hh, z * .93); U.push(t, 0, t, 1); if (i) { const b = i * 2; I.push(b - 2, b - 1, b, b, b - 1, b + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { wG: { value: G }, a: { value: new THREE.Vector3(...pal[0]) }, b: { value: new THREE.Vector3(...pal[1]) }, s: { value: ph }, k: { value: .42 - k * .06 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: NOISE + `uniform vec4 wG[12]; uniform vec3 a,b; uniform float s,k; varying vec2 u; void main(){ float t=wG[0].w; float x=u.x*7.+s; float fold=vn(vec2(x*1.3+t*.05,t*.06+s)); float ray=vn(vec2(x*16.+t*.22,s))*.55+vn(vec2(x*41.-t*.3,s+3.))*.45; float top=.35+.6*vn(vec2(x*2.2-t*.04,s+9.)); float v=u.y; float e=smoothstep(0.,.10+.08*ray,v)*exp(-v*(2.6/top)); float I=e*smoothstep(.12,.85,fold)*(.35+.95*ray)*smoothstep(0.,.22,u.x)*smoothstep(1.,.78,u.x); vec3 c=mix(a,b,smoothstep(.10,.55,v+.15*ray)); c=mix(c,vec3(.75,1.,.85),.35*exp(-v*14.)); vec3 q=c*I*k; gl_FragColor=vec4(q,clamp(I*k*.35,0.,1.));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }); kit.junk.push(m); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 7 + k; above.add(q); }
}
