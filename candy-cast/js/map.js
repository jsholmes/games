// The big world map: type any place, drag the globe about, pick a pin and go fishing there!
// panels.js calls renderMap(host, api) and gets back a "tidy up" function to call when the panel closes.
// The shape of the world is in map-land.js. Everything here is painted from those numbers, so it works offline.
import { LETTERS, STEPS, LAND, LAKES, RIVERS, HILLS, DEPTHS } from './map-land.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plain = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const hashText = (s) => { let h = 7; for (const c of String(s)) h = Math.imul(h, 31) + c.codePointAt(0) | 0; return hash(h, 5); };

// ---------- Kinds of water: a little picture, a name and an ink colour for the passport stamps ----------
const WATER = {
  lake: ['🚣', 'Lake', '#2f7fb8'], river: ['🏞️', 'River', '#2c8a63'], jungle: ['🌴', 'Jungle river', '#3d7f2f'], reef: ['🐠', 'Coral reef', '#d2557e'],
  flats: ['🦀', 'Warm flats', '#c4702a'], beach: ['🏖️', 'Beach', '#b98516'], rocky: ['🦞', 'Rocky shore', '#a8483c'], harbour: ['⚓', 'Harbour', '#3b5f9c'],
  fjord: ['⛰️', 'Fjord', '#4a6f96'], ice: ['🧊', 'Icy sea', '#3a92b5'], ocean: ['🌊', 'Open ocean', '#2459a8'], deep: ['🦑', 'Deep sea', '#5b3f9e'], dream: ['✨', 'Dream water', '#b04fc4'],
};
const PARTS = [['all', '🌍', 'Everywhere'], ['na', '🦬', 'North America'], ['sa', '🦜', 'South America'], ['eu', '🏰', 'Europe'], ['af', '🦁', 'Africa'], ['as', '🐼', 'Asia'], ['oc', '🦘', 'Oceania'], ['po', '🐧', 'Icy ends']];
// Which part of the world is it in? Good enough for sorting a list.
export function partOf({ lat, lon }) {
  if (lat > 74 || lat < -56) return 'po';
  if (lon < -30 && !(lat > 62 && lon > -32)) {
    if (lon < -120 && lat < 30 || lon < -100 && lat < 5 && lat > -40 && lon < -112) return 'oc';
    return lat < 12.6 && (lon > -77.5 || lat < 7) || lon < -88 && lat < 3 ? 'sa' : 'na';
  }
  if (lon < -12 && lat > 50) return 'eu';
  if (lat > 34.4 && lon > 19 && lon < 29) return 'eu';
  if (lat > 35 && lon < 28 && !(lat < 37.4 && lon > -2 && lon < 11.5) || lat > 41 && lon < 48 || lat > 50 && lon < 60) return 'eu';
  if (lat < 37.5 && lon < 33 || lat < 29 && lon < 34.5 || lat < 22 && lon < 39 || lat < 12.6 && lon < 60) return 'af';
  if (lat < -10.5 && lon > 110 || lat < 0 && lon > 131 || lon > 134 && lat < 24) return 'oc';
  return 'as';
}
// The first ten spots have no real address, so here are good places for their pins.
const SPOT_AT = { dock: [46.6, -94.3], river: [45.2, -110.8], reef: [21.6, -72.2], flats: [25.1, -80.9], kelp: [36.5, -122.2], amazon: [-3.3, -61.5], frosty: [59.6, -151.3], trench: [11.4, 142.4], lagoon: [28.5, -46], ocean: [8, -128] };

// ---------- From a place on the globe to a place on the paper (the "Miller" way) ----------
const U = 1000, TOP = 84, BOTTOM = -80, RAD = Math.PI / 180;   // the paper is 1000 units wide
const mil = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + .4 * lat * RAD));
const toX = (lon) => (lon + 180) / 360 * U, toY = (lat) => (mil(TOP) - mil(clamp(lat, -85, 85))) * U / (2 * Math.PI);
const toLon = (x) => ((x / U * 360) % 360 + 360) % 360 - 180, toLat = (y) => (Math.atan(Math.exp((mil(TOP) - y * 2 * Math.PI / U) / 1.25)) - Math.PI / 4) / .4 / RAD;
// Dream places are not anywhere real, so their stars float in the sea around the Candy Lagoon.
const pinX = (p) => toX(p.lon ?? -46 + (hashText(p.id) - .5) * 26), pinY = (p) => toY(p.lat ?? 27 + (hashText(p.id + '!') - .5) * 16);
const V = toY(BOTTOM), ZMAX = 34;

// ---------- Unpacking the numbers ----------
const N = LETTERS.length, HALF = (N - 1) >> 1, CODE = new Map([...LETTERS].map((c, i) => [c, i]));
function unpack(text, closed) {
  return text.split(' ').map((poly) => {
    const path = new Path2D(), box = [1e9, 1e9, -1e9, -1e9]; let edge = null;
    for (const ring of poly.split('|')) {
      let i = 0; const at = () => CODE.get(ring[i++]), big = () => at() * N + at() - (N * N >> 1);
      let x = big(), y = big(), px = null; const pts = [[x, y]];
      while (i < ring.length) { const a = at(); if (a === N - 1) { x += big(); y += big(); } else { x += a - HALF; y += at() - HALF; } pts.push([x, y]); }
      if (closed) pts.push(pts[0]);
      // The world is cut open at the far side of the Pacific. Don't draw a coast along the cut.
      const cut = (p) => Math.abs(p[0]) >= 179.9 * STEPS || p[1] <= -84 * STEPS;
      pts.forEach((p, k) => {
        const X = toX(p[0] / STEPS), Y = toY(p[1] / STEPS);
        if (k) path.lineTo(X, Y); else path.moveTo(X, Y);
        if (X < box[0]) box[0] = X; if (X > box[2]) box[2] = X; if (Y < box[1]) box[1] = Y; if (Y > box[3]) box[3] = Y;
        px = p;
      });
      if (closed) path.closePath();
      if (closed && pts.some(cut)) { edge = edge || new Path2D(); let pen = false; pts.forEach((p, k) => { const X = toX(p[0] / STEPS), Y = toY(p[1] / STEPS); if (pen && !(cut(p) && cut(pts[k - 1]))) edge.lineTo(X, Y); else edge.moveTo(X, Y); pen = true; }); }
    }
    return { path, edge: edge || path, box };
  });
}

// ---------- Painting the world, once ----------
// paper: the colours of land and sea. whole: paper with coasts on it. life: which doodle belongs where.
const TW = 1024, TH = Math.round(TW * V / U);
let world = null;
function paintWorld() {
  if (world) return world;
  const land = unpack(LAND, true), lakes = unpack(LAKES, true), rivers = unpack(RIVERS, false);
  // heights: one square for each degree
  const high = new Float32Array(360 * 164); let at = 0;
  for (const c of HILLS) { const v = CODE.get(c); if (v < 60) high[at++] = (v / 59) ** 2 * 5600; else at += v - 59; }
  const deep = Float32Array.from(DEPTHS, (c) => CODE.get(c) / (N - 1));
  const grid = (g, w, h, x, y) => {   // a soft look-up between the squares
    x -= .5; y = clamp(y - .5, 0, h - 1.001); const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, I = (i + w) % w, K = (I + 1) % w, J = Math.min(h - 1, j + 1);
    return (g[j * w + I] * (1 - a) + g[j * w + K] * a) * (1 - b) + (g[J * w + I] * (1 - a) + g[J * w + K] * a) * b;
  };
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // where is land?
  const mask = make(TW, TH), mg = mask.getContext('2d', { willReadFrequently: true }); mg.scale(TW / U, TW / U); mg.fillStyle = '#000'; for (const p of land) mg.fill(p.path, 'evenodd');
  const md = mg.getImageData(0, 0, TW, TH).data, isLand = new Float32Array(TW * TH); for (let i = 0; i < isLand.length; i++) isLand[i] = md[i * 4 + 3] / 255;
  // a blurry copy, for the glow round the coasts
  const blur = (src, r) => {
    let a = src, b = new Float32Array(src.length); const d = 1 / (2 * r + 1);
    for (let n = 0; n < 2; n++) {
      for (let y = 0; y < TH; y++) { const o = y * TW; let s = 0; for (let x = -r; x <= r; x++) s += a[o + (x + TW) % TW]; for (let x = 0; x < TW; x++) { b[o + x] = s * d; s += a[o + (x + r + 1) % TW] - a[o + (x - r + TW) % TW]; } }
      const c = n ? a : new Float32Array(src.length);
      for (let x = 0; x < TW; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[clamp(y, 0, TH - 1) * TW + x]; for (let y = 0; y < TH; y++) { c[y * TW + x] = s * d; s += b[Math.min(TH - 1, y + r + 1) * TW + x] - b[Math.max(0, y - r) * TW + x]; } }
      a = c;
    }
    return a;
  };
  const near = blur(isLand, 2), far = blur(isLand, 9);
  // wobbly noise that joins up round the back of the world
  const bump = (x, y, w) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(0, 1, x - i), b = smooth(0, 1, y - j), k = (m) => ((i + m) % w + w) % w; return mix(mix(hash(k(0), j), hash(k(1), j), a), mix(hash(k(0), j + 1), hash(k(1), j + 1), a), b) - .5; };
  const DRY = [[23, 6, 9, 25, 1.1], [23, 46, 9, 12, 1.1], [31, 57, 6, 10, .9], [27, 71, 4, 5, .8], [40, 84, 5, 12, 1], [43, 105, 5, 10, .9], [43, 61, 5, 9, .8], [-25, 131, 7, 14, 1.05], [-24, 17, 6, 6, .9], [33, -112, 6, 7, .85], [27, -104, 5, 5, .7], [39, -116, 4, 5, .6], [-44, -69, 7, 4, .7], [-22, -69.5, 7, 2.6, 1], [7, 47, 6, 5, .8], [27, 33, 6, 8, 1]];
  const WET = [[-4, -62, 9, 14], [0, 20, 6, 11], [1, 112, 9, 18], [-5, 142, 6, 10], [13, -86, 6, 5], [16, 98, 9, 7], [23, 92, 5, 5], [-17, -41, 9, 4], [-18, 49, 7, 3], [6, -5, 4, 9], [11, 76, 5, 2.5]];
  const blob = (list, lat, lon) => { let s = 0; for (const [a, b, c, d, k = 1] of list) { const q = ((lat - a) / c) ** 2 + ((lon - b) / d) ** 2; if (q < 4) s = Math.max(s, k * (1 - smooth(.25, 2.2, q))); } return s; };
  const SEA = [[0, [150, 233, 226]], [.12, [104, 212, 222]], [.3, [66, 180, 216]], [.55, [44, 143, 202]], [.76, [33, 113, 181]], [.9, [27, 88, 158]], [1, [24, 60, 126]]];
  const paper = make(TW, TH), pg = paper.getContext('2d'), img = pg.createImageData(TW, TH), px = img.data, sea = make(TW, TH), sg = sea.getContext('2d'), sim = sg.createImageData(TW, TH), sp = sim.data, life = new Uint8Array(TW * TH);
  const C = { ice: [246, 251, 255], tundra: [196, 206, 178], pine: [120, 172, 128], green: [150, 201, 116], wet: [92, 178, 98], gold: [214, 212, 128], sand: [246, 222, 160], rock: [190, 170, 150] };
  const col = [0, 0, 0], put = (c, k) => { if (k <= 0) return; k = Math.min(1, k); for (let i = 0; i < 3; i++) col[i] += (c[i] - col[i]) * k; };
  for (let y = 0; y < TH; y++) {
    const lat = toLat((y + .5) / TW * U), row = TOP - lat;
    for (let x = 0; x < TW; x++) {
      const o = y * TW + x, lon = (x + .5) / TW * 360 - 180, n1 = bump(x / 32, y / 32, 32), n2 = bump(x / 8, y / 8, 128), n3 = bump(x / 2, y / 2, 512), w = n1 * .7 + n2 * .4;
      // the sea: real depths, with ridges and trenches showing through
      const d = clamp(grid(deep, 144, 65, (lon + 180) / 2.5, row / 2.5) + n2 * .05, 0, 1), dl = grid(deep, 144, 65, (lon + 179) / 2.5, (row - 1) / 2.5) - d;
      const dd = clamp(mix(d, 0, smooth(.04, .55, far[o]) * .75) , 0, 1); let k = 1; while (k < SEA.length - 1 && dd > SEA[k][0]) k++;
      const a = SEA[k - 1], b = SEA[k], t = clamp((dd - a[0]) / (b[0] - a[0]), 0, 1), glow = smooth(.02, .75, near[o]) * .55, shade = 1 - clamp(dl, -.12, .12) * 1.3 + n3 * .012, cold = smooth(62, 82, Math.abs(lat + w * 6)) * .62;
      for (let i = 0; i < 3; i++) { let v = mix(a[1][i], b[1][i], t) * shade; v = mix(v, [226, 255, 250][i], glow); v = mix(v, [214, 236, 246][i], cold); sp[o * 4 + i] = v; }
      sp[o * 4 + 3] = 255;
      if (near[o] < .004) continue;
      // the land: how hot, how dry and how high decides the colour
      const h = grid(high, 360, 164, lon + 180, row), up = grid(high, 360, 164, lon + 179.1, row - .9), slope = clamp((h - up) / 1500, -.5, .5);
      const L = Math.abs(lat + w * 7), warm = 29 - L * .55 - h * .0048 - 3 * smooth(36, 46, lat) * smooth(50, 80, lon) + 7 * smooth(40, 50, lat) * smooth(-30, -12, lon) * (1 - smooth(18, 44, lon)) - 5 * smooth(42, 52, lat) * smooth(-112, -92, lon) * (1 - smooth(-60, -45, lon));
      const dry = blob(DRY, lat + w * 5, lon + n1 * 8), wet = blob(WET, lat + w * 4, lon + n1 * 6);
      col[0] = C.green[0]; col[1] = C.green[1]; col[2] = C.green[2];
      put(C.gold, smooth(19, 25, warm) * (.85 - n2 * .5)); put(C.pine, 1 - smooth(-1, 5, warm)); put(C.tundra, 1 - smooth(-9, -4, warm)); put(C.wet, wet * 1.15); put(C.sand, dry * 1.1);
      const rock = smooth(1300, 3400, h), ice = Math.max(1 - smooth(-17, -13, warm), lat < -61 ? 1 : 0, 1 - smooth(.8, 1.1, ((lat - 73) / 12) ** 2 + ((lon + 41) / 17) ** 2 + n2 * .3), smooth(4300, 5400, h) * .7);
      put(C.rock, rock * .7); put(C.ice, ice);
      const s = 1 + slope * .75 + n3 * .045 + n2 * .05; for (let i = 0; i < 3; i++) px[o * 4 + i] = clamp(col[i] * s, 0, 255) * mix(1, .97, 1 - smooth(.5, .9, near[o])) + (1 - smooth(.55, .85, near[o])) * 9;
      px[o * 4 + 3] = 255;
      if (near[o] > .985) life[o] = ice > .5 ? 1 : h > 3300 ? 2 : h > 1500 && slope !== 0 ? 3 : dry > .55 ? 4 : wet > .5 ? 5 : warm < -5 ? 6 : warm < 5 ? 7 : warm < 21 ? 8 : 9;
    }
  }
  pg.putImageData(img, 0, 0); sg.putImageData(sim, 0, 0);
  world = { land, lakes, rivers, paper, sea, isLand, near, far, life, whole: null };
  const c = make(2048, Math.round(2048 * V / U)), g = c.getContext('2d'), z = 2048 / U; g.setTransform(z, 0, 0, z, 0, 0);
  drawLand(g, z, 0, [0, 0, U, V], 1.1); world.whole = c;
  return world;
}
// Sharp coasts. "see" is the part of the paper we are looking at.
function drawLand(g, z, x0, see, line) {
  const W = world, on = (p) => p.box[2] >= see[0] && p.box[0] <= see[2] && p.box[3] >= see[1] && p.box[1] <= see[3], ink = (n) => n * line / z;
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  // Only stretch the bit of the paper that shows
  const k = TW / U, sx = clamp(Math.floor(see[0] * k) - 2, 0, TW), sy = clamp(Math.floor(see[1] * k) - 2, 0, TH), ex = clamp(Math.ceil(see[2] * k) + 2, 0, TW), ey = clamp(Math.ceil(see[3] * k) + 2, 0, TH);
  if (ex <= sx || ey <= sy) { g.restore(); return; }
  const lay = (img) => g.drawImage(img, sx, sy, ex - sx, ey - sy, sx / k, sy / k, (ex - sx) / k, (ey - sy) / k);
  lay(W.sea);
  const seen = W.land.filter(on); g.lineJoin = 'round';
  if (z > 4) { g.strokeStyle = 'rgba(225,255,248,.35)'; g.lineWidth = ink(9); for (const p of seen) g.stroke(p.edge); g.lineWidth = ink(5); for (const p of seen) g.stroke(p.edge); }
  if (seen.length) {
    const all = new Path2D(); for (const p of seen) all.addPath(p.path);
    g.save(); g.clip(all, 'evenodd'); g.fillStyle = '#a9cf8b'; g.fillRect(see[0] - 1, see[1] - 1, see[2] - see[0] + 2, see[3] - see[1] + 2); lay(W.paper);
    g.lineCap = 'round'; g.strokeStyle = '#5cb6dc'; g.lineWidth = ink(1.5); for (const p of W.rivers) if (on(p)) g.stroke(p.path);
    g.restore();
  }
  g.lineWidth = ink(1.6); g.strokeStyle = '#4b7f74'; for (const p of seen) g.stroke(p.edge);
  g.lineWidth = ink(1.2); g.fillStyle = '#6ec6e6'; g.strokeStyle = '#4d9fbe'; for (const p of W.lakes) if (on(p)) { g.fill(p.path); g.stroke(p.path); }
  g.restore();
}

// ---------- Little drawings scattered over the map ----------
const doodles = new Map();
function doodle(n, dpr) {
  const key = n + '|' + dpr; if (doodles.has(key)) return doodles.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 30 * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr); g.lineJoin = g.lineCap = 'round';
  const tri = (x, y, w, h, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x - w, y); g.closePath(); g.fill(); }, ball = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const line = (f, w, ...p) => { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); }, shadow = (w) => { g.fillStyle = 'rgba(40,70,60,.16)'; g.beginPath(); g.ellipse(16, 25, w, 2.4, 0, 0, 7); g.fill(); };
  const peak = (x, y, w, h, a, b, snow) => { tri(x, y, w, h, a); g.fillStyle = b; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x + w * .1, y); g.closePath(); g.fill(); if (snow) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w * .36, y - h * .64); g.lineTo(x + w * .1, y - h * .7); g.lineTo(x - w * .1, y - h * .58); g.lineTo(x - w * .36, y - h * .64); g.closePath(); g.fill(); } };
  const pine = (x, y, s) => { line('#7a5a3e', 2 * s, x, y, x, y, x, y - 4 * s); tri(x, y - 3 * s, 5.4 * s, 8 * s, '#4d8f64'); tri(x, y - 8 * s, 4 * s, 7 * s, '#5fa674'); };
  if (n === 1) { shadow(8); peak(15, 25, 8, 9, '#e8f3fb', '#cfe2f0'); }
  else if (n === 2) { shadow(12); peak(20, 25, 8, 13, '#a89a92', '#8d817d', true); peak(12, 25, 10, 19, '#b6a79c', '#978a85', true); }
  else if (n === 3) { shadow(11); peak(19, 25, 8, 9, '#a9b087', '#8d9874'); peak(12, 25, 9, 13, '#b9bd90', '#98a37b'); }
  else if (n === 4) { g.fillStyle = 'rgba(214,176,104,.75)'; g.beginPath(); g.moveTo(3, 24); g.quadraticCurveTo(11, 13, 17, 18); g.quadraticCurveTo(23, 20, 28, 24); g.fill(); g.fillStyle = 'rgba(252,234,184,.9)'; g.beginPath(); g.moveTo(3, 24); g.quadraticCurveTo(11, 13, 16, 17); g.quadraticCurveTo(12, 21, 15, 24); g.fill(); }
  else if (n === 10) { line('#4d9a55', 4, 15, 25, 15, 18, 15, 10); line('#4d9a55', 3, 15, 19, 9, 20, 9, 14); line('#4d9a55', 3, 15, 17, 21, 18, 21, 12); }
  else if (n === 5) { shadow(9); line('#80603f', 2, 13, 25, 13, 19, 16, 13); for (const [x, y] of [[7, 16], [9, 8], [17, 5], [24, 9], [25, 16]]) line('#2f8f4c', 2.8, 16, 12, (16 + x) / 2, y - 3, x, y); }
  else if (n === 6) { line('#8a9b74', 1.6, 10, 25, 10, 21, 8, 19); line('#8a9b74', 1.6, 12, 25, 12, 20, 13, 17); line('#8a9b74', 1.6, 14, 25, 15, 22, 18, 20); }
  else if (n === 7) { shadow(9); pine(11, 25, 1); pine(20, 25, .8); }
  else if (n === 8) { shadow(8); line('#80603f', 2.4, 15, 25, 15, 20, 15, 16); ball(11, 15, 4.6, '#5d9f4e'); ball(19, 15, 4.6, '#5d9f4e'); ball(15, 11, 5.6, '#74b65f'); }
  else if (n === 9) { shadow(9); line('#80603f', 2, 15, 25, 14, 20, 16, 14); g.fillStyle = '#86a44c'; g.beginPath(); g.ellipse(15, 13, 10, 3.6, 0, 0, 7); g.fill(); g.fillStyle = '#9dbb5c'; g.beginPath(); g.ellipse(15, 11.6, 7.6, 2.6, 0, 0, 7); g.fill(); }
  else if (n === 20) { line('rgba(255,255,255,.55)', 1.5, 6, 15, 9.5, 10, 13, 15); line('rgba(255,255,255,.55)', 1.5, 13, 15, 16.5, 10, 20, 15); }
  else if (n === 21) { g.fillStyle = '#6fa9d6'; g.beginPath(); g.moveTo(3, 20); g.quadraticCurveTo(6, 9, 17, 13); g.quadraticCurveTo(23, 15, 25, 11); g.lineTo(22, 7); g.lineTo(26, 9); g.lineTo(29, 6); g.quadraticCurveTo(29, 14, 24, 18); g.quadraticCurveTo(20, 21, 3, 20); g.fill(); line('#e6fbff', 1.4, 9, 9, 9, 5, 6, 4); line('#e6fbff', 1.4, 9, 9, 9, 5, 12, 4); ball(8, 16, .9, '#fff'); }
  else if (n === 22) { g.fillStyle = '#c9573f'; g.beginPath(); g.moveTo(6, 19); g.lineTo(25, 19); g.lineTo(21, 24); g.lineTo(9, 24); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(15, 4); g.lineTo(15, 17); g.lineTo(6, 17); g.fill(); g.fillStyle = '#ffe3ee'; g.beginPath(); g.moveTo(17, 7); g.lineTo(17, 17); g.lineTo(23, 17); g.fill(); }
  doodles.set(key, c); return c;
}

// ---------- Pins ----------
const sprites = new Map(), FONT = "'Sniglet',ui-rounded,'Nunito',system-ui,sans-serif";
// type: gold (top 100), candy (first ten), star (typed), group (several together), pick (the one you chose)
function sprite(type, text, big, done, dpr) {
  const key = [type, text, big, done, dpr].join('|'); if (sprites.has(key)) return sprites.get(key);
  const s = big ? 1.42 : 1, w = 50 * s, h = 56 * s, c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
  const g = c.getContext('2d'); g.scale(dpr * s, dpr * s); g.translate(25, 0); g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const shade = (y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  const word = (t, y, f, size) => { g.fillStyle = f; g.font = `800 ${size}px ${FONT}`; g.fillText(t, 0, y); };
  g.fillStyle = 'rgba(10,30,60,.28)'; g.beginPath(); g.ellipse(0, type === 'group' ? 45 : 50, type === 'group' ? 13 : 7, 3.4, 0, 0, 7); g.fill();
  const drop = (a, b, ring) => { g.beginPath(); g.moveTo(0, 50); g.bezierCurveTo(-4, 41, -16, 34, -16, 21); g.arc(0, 21, 16, Math.PI, 0); g.bezierCurveTo(16, 34, 4, 41, 0, 50); g.closePath(); g.fillStyle = shade(5, 50, a, b); g.fill(); g.lineWidth = 2.6; g.strokeStyle = ring; g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-7, 11.5, 4.2, 2.3, -.7, 0, 7); g.fill(); };
  const fish = (f, y = 21, k = 1) => { g.fillStyle = f; g.beginPath(); g.ellipse(-1.5 * k, y, 7.6 * k, 4.9 * k, 0, 0, 7); g.moveTo(4 * k, y); g.lineTo(10 * k, y - 5 * k); g.lineTo(10 * k, y + 5 * k); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-5 * k, y - 1.2 * k, 1.2 * k, 0, 7); g.fill(); };
  if (type === 'gold') { drop('#ffe37a', '#f2a200', '#8a5200'); if (text) word(text, 22, '#5a3200', text.length > 2 ? 14 : 17); else fish('#8a5200'); }
  else if (type === 'pick') { drop('#ff8cc3', '#e8307f', '#fff'); fish('#fff'); }
  else if (type === 'candy') {   // a wrapped sweet
    g.fillStyle = '#ff9ccb'; g.strokeStyle = '#a3215f'; g.lineWidth = 2.2; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 11, 28); g.lineTo(d * 22, 19); g.lineTo(d * 20, 28); g.lineTo(d * 22, 37); g.closePath(); g.fill(); g.stroke(); }
    g.save(); g.beginPath(); g.arc(0, 28, 14, 0, 7); g.clip(); g.fillStyle = '#fff'; g.fillRect(-16, 10, 32, 36); g.fillStyle = '#ff5aa5'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 28); g.arc(0, 28, 20, i * Math.PI / 3, i * Math.PI / 3 + .52); g.fill(); } g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-4, 21, 7, 3.4, -.5, 0, 7); g.fill(); g.restore();
    g.beginPath(); g.arc(0, 28, 14, 0, 7); g.stroke();
  } else if (type === 'star') {
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 19; g.lineTo(Math.cos(a) * r, 28 + Math.sin(a) * r); } g.closePath(); g.lineWidth = 7; g.strokeStyle = '#4a2a8c'; g.stroke(); g.lineWidth = 3.4; g.strokeStyle = '#a97bf0'; g.stroke(); g.fillStyle = shade(8, 46, '#d3b5ff', '#8b55e0'); g.fill();
  } else if (type === 'group') {
    g.fillStyle = '#fff6da'; g.strokeStyle = '#8a5200'; g.lineWidth = 2.4; for (const d of [-7, 7]) { g.beginPath(); g.arc(d, 25, 13, 0, 7); g.fillStyle = '#f2b52c'; g.fill(); g.stroke(); }
    g.beginPath(); g.arc(0, 26, 17, 0, 7); g.fillStyle = shade(9, 43, '#fffdf4', '#ffe9ad'); g.fill(); g.stroke(); word(text, 23, '#5a3200', 17); fish('#d58a00', 35, .5);
  }
  if (done) { g.beginPath(); g.arc(14, type === 'gold' ? 9 : 14, 8, 0, 7); g.fillStyle = '#35a849'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); const y = type === 'gold' ? 9 : 14; g.moveTo(10.4, y); g.lineTo(13.2, y + 3); g.lineTo(17.8, y - 3); g.stroke(); }
  sprites.set(key, c); return c;
}

// ---------- A small painted view, for places with no photo yet ----------
const SKY = { morning: ['#8fd0f5', '#fde9d0'], noon: ['#4fb4f0', '#cdeefc'], golden: ['#f7b267', '#ffe9b8'], sunset: ['#7a5bb0', '#ff9a76'], overcast: ['#9fb2c0', '#dfe7ea'], misty: ['#b9ccd2', '#eef3f0'], night: ['#101c48', '#3c5a94'], aurora: ['#0c1c44', '#2c7f86'] };
const SEA = { clear: ['#7fd0da', '#2f86a8'], blue: ['#4fb0e6', '#1a5ea6'], turquoise: ['#74eadf', '#18a3b8'], green: ['#74c39c', '#2b7a62'], tea: ['#a87c46', '#4e3317'], muddy: ['#c3a573', '#80623a'], milky: ['#b4e3e0', '#5da9b4'], black: ['#4b5a6a', '#141c2b'] };
const GROUND = { pines: '#3f7a58', broadleaf: '#5d9f4e', palms: '#58a866', jungle: '#2f8246', desert: '#deb46a', savanna: '#b9a955', tundra: '#9aa58a', alpine: '#7f8fa0', moor: '#8a8258', bamboo: '#6fae4f', town: '#b98a76', snow: '#e8f2f9', none: '' };
const MARK = { lighthouse: '🗼', volcano: '🌋', pagoda: '🛕', castle: '🏰', torii: '⛩️', temple: '🏛️', moai: '🗿', ferriswheel: '🎡', cabin: '🛖', redbarn: '🏚️', fuji: '🗻', rocket: '🚀', baobab: '🌳', palmisland: '🏝️', stilthouses: '🛖', longtail: '🛶', cypress: '🌳' };
function painted(p) {
  const s = SKY[p.light] || SKY.noon, w = SEA[p.water] || SEA.blue, land = GROUND[p.land] ?? '#5d9f4e', r = (i) => hash(p.seed || Math.floor(hashText(p.id) * 1e6), i), id = 'g' + Math.floor(hashText(p.id + p.kind) * 1e9), up = 8 + (+p.hills || 0) * 34;
  const hill = (n, k, f) => { let d = 'M-20 60'; const y = (i) => 58 - up * k * (i % 2 ? .3 + r(n * 10 + i) * .3 : .6 + r(n * 10 + i) * .6); for (let i = 0; i <= 8; i++) d += ` ${i ? 'Q' + (i * 23 - 34) + ' ' + y(i - 1).toFixed(1) : 'L-20 ' + y(0).toFixed(1) + ' L'} ${(i * 23 - 22.5)} ${((y(i) + y(Math.max(0, i - 1))) / 2).toFixed(1)}`; return `<path d="${d} V60 Z" fill="${f}"/>`; };
  const dream = p.kind === 'dream', dark = p.light === 'night' || p.light === 'aurora', stops = (a) => `<stop stop-color="${a[0]}"/><stop offset="1" stop-color="${a[1]}"/>`;
  return `<svg class="wm-art" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}s" x2="0" y2="1">${stops(dream ? ['#9a7bf0', '#ffc2e6'] : s)}</linearGradient><linearGradient id="${id}w" x2="0" y2="1">${stops(dream ? ['#ff9fdc', '#7b5be0'] : w)}</linearGradient></defs>
    <rect width="160" height="60" fill="url(#${id}s)"/><circle cx="${(30 + r(1) * 100).toFixed(0)}" cy="${dark ? 16 : 22}" r="${dark ? 6 : 9}" fill="${dark ? '#f6f4dc' : '#fff6c9'}" opacity=".9"/>${p.light === 'aurora' ? '<path d="M10 30Q50 4 90 22T170 10V26Q120 26 90 38T10 44Z" fill="#7dffc0" opacity=".4"/>' : dark ? '' : `<g fill="#fff" opacity=".7"><ellipse cx="${(20 + r(3) * 60).toFixed(0)}" cy="14" rx="13" ry="3.4"/><ellipse cx="${(90 + r(4) * 50).toFixed(0)}" cy="24" rx="16" ry="3.6"/></g>`}
    ${land || dream ? `<g opacity=".55">${hill(1, 1.15, dream ? '#c9a4ff' : p.hills > .55 ? '#8b9cb4' : land)}</g>${hill(2, .6, dream ? '#ff8fd0' : land)}` : ''}${MARK[p.landmark] ? `<text x="${p.seed % 2 ? 44 : 116}" y="58" font-size="26" text-anchor="middle">${MARK[p.landmark]}</text>` : ''}
    <rect y="58" width="160" height="32" fill="url(#${id}w)"/><g stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".45">${[0, 1, 2, 3, 4].map((i) => `<path d="M${(r(20 + i) * 130).toFixed(0)} ${64 + i * 5}h${12 + i * 5}"/>`).join('')}</g></svg>`;
}

// ---------- The passport stamps ----------
let stampNo = 0;
function stampArt(p, n, small) {
  const [icon, , ink] = WATER[p.kind] || WATER.lake, id = 'st' + (++stampNo), t = String(p.name).toUpperCase(), size = clamp(150 / t.length, 7.2, 12.5), turn = Math.round(hashText(p.id) * 26 - 13);
  return `<svg class="wm-stamp" viewBox="0 0 120 120" style="color:${ink};transform:rotate(${turn}deg)" aria-hidden="true"><defs><path id="${id}" d="M17 60a43 43 0 0 1 86 0"/><path id="${id}b" d="M11.5 60a48.5 48.5 0 0 0 97 0"/></defs>
    <circle cx="60" cy="60" r="56" fill="#fff" opacity=".5"/><g fill="none" stroke="currentColor"><circle cx="60" cy="60" r="56" stroke-width="3.4"/><circle cx="60" cy="60" r="35" stroke-width="2" stroke-dasharray="${p.top ? '4 3' : '1 4'}" stroke-linecap="round"/></g>
    <text font-size="${size.toFixed(1)}" font-weight="800" fill="currentColor" text-anchor="middle" ${t.length > 15 ? 'textLength="128" lengthAdjust="spacingAndGlyphs"' : ''}><textPath href="#${id}" startOffset="50%">${esc(t)}</textPath></text>
    <text font-size="11" font-weight="800" fill="currentColor" text-anchor="middle"><textPath href="#${id}b" startOffset="50%">★ ${small ? 'CAUGHT ' + n : n + ' FISH'} ★</textPath></text>
    <text x="60" y="${p.top ? 62 : 72}" font-size="32" text-anchor="middle">${icon}</text>${p.top ? `<text x="60" y="83" font-size="16" font-weight="800" fill="currentColor" text-anchor="middle">No. ${+p.top}</text>` : ''}</svg>`;
}

// ---------- The screen ----------
let live = null;                                             // the map that is open now
const keep = { x: null, y: toY(20), z: 0, tab: 'top', part: 'all', kind: 'all' };   // remembered until the game is closed
const ICON = { plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', back: '<path d="M15 5l-7 7 7 7"/>', find: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>', me: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-6 5-6 13 0 18M12 3c6 5 6 13 0 18"/>', down: '<path d="M6 9l6 6 6-6"/>' };
const svg = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

export function renderMap(host, api) {
  if (live) live();
  addStyle();
  const S = api.S || {}, SPOTS = (api.SPOTS || []).map((s) => ({ ...s, classic: s, lat: s.lat ?? (SPOT_AT[s.id] || [0, 0])[0], lon: s.lon ?? (SPOT_AT[s.id] || [0, 0])[1], where: s.where || 'Candy Cast classic' }));
  const TOP100 = [...(api.top100 || [])].sort((a, b) => a.top - b.top); let mine = [...(api.myPlaces || [])];
  const stamps = api.stamps || {}, INFO = api.KIND_INFO || {}, SOFT = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const beep = (...a) => { try { api.beep && api.beep(...a); } catch (e) { /* no sound */ } }, tune = (...a) => { try { api.tune && api.tune(...a); } catch (e) { /* no sound */ } };
  for (const k in INFO) if (WATER[k] && INFO[k].icon) WATER[k][0] = INFO[k].icon;   // use the same little pictures as the rest of the game
  const kindIcon = (k) => (INFO[k] && INFO[k].icon) || (WATER[k] || ['📍'])[0], kindName = (k) => (INFO[k] && (INFO[k].name || INFO[k].label)) || (WATER[k] || ['', 'Water'])[1];
  const owned = (p) => (api.owned ? !!api.owned(p) : true), price = (p) => (api.price ? +api.price(p) || 0 : p.price || 0), lock = (p) => (api.lock ? api.lock(p) : 0), coins = (n) => Math.round(n).toLocaleString('en-US') + '🪙';
  const all = () => [...SPOTS, ...TOP100, ...mine], byId = (id) => all().find((p) => p.id === id);
  const bits = []; const listen = (el, name, fn, o) => { el.addEventListener(name, fn, o); bits.push(() => el.removeEventListener(name, fn, o)); };

  host.innerHTML = `<div class="wm" data-map>
    <div class="wm-top"><label class="wm-search">${svg('find')}<input type="text" inputmode="search" enterkeyhint="go" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" placeholder="Type any place in the world!" aria-label="Type any place in the world" role="combobox" aria-expanded="false" aria-controls="wmFound"><button class="wm-clear" type="button" aria-label="Clear" hidden>×</button></label><div class="wm-found" id="wmFound" role="listbox" hidden></div></div>
    <div class="wm-body">
      <div class="wm-map"><canvas tabindex="0" role="img" aria-label="World map. Drag to look around, tap a pin to visit."></canvas><div class="wm-here" hidden><i></i><i></i></div><div class="wm-tip" hidden></div>
        <div class="wm-zoom"><button type="button" data-z="in" aria-label="Zoom in">${svg('plus')}</button><button type="button" data-z="out" aria-label="Zoom out">${svg('minus')}</button><button type="button" data-z="all" aria-label="See the whole world">${svg('globe')}</button><button type="button" data-z="me" aria-label="Where am I?">${svg('me')}</button></div>
        <button class="wm-dice" type="button"><span>🎲</span> Surprise me!</button>${api.makeSpot ? '<button class="wm-dice wm-make" type="button"><span>🪄</span> Make Spot</button>' : ''}</div>
      <div class="wm-side"><div class="wm-tabs" role="tablist">${[['top', '🏆', 'Top 100'], ['mine', '⭐', 'My places'], ['classic', '🍬', 'Classics'], ['pass', '📔', 'Passport']].map(([k, i, n]) => `<button type="button" role="tab" data-t="${k}"><i>${i}</i>${n}</button>`).join('')}</div><div class="wm-list"></div>
        <section class="wm-card" aria-live="polite" hidden></section></div>
    </div></div>`;
  const root = host.querySelector('.wm'), q = (s) => root.querySelector(s), cv = q('canvas'), box = q('.wm-map'), here = q('.wm-here'), tip = q('.wm-tip'), list = q('.wm-list'), card = q('.wm-card'), input = q('input'), found = q('.wm-found'), panel = host.closest('.card');
  if (panel) panel.classList.add('wm-panel');
  const g = cv.getContext('2d', { alpha: false });
  let painting = 0, w = 0, h = 0, dpr = 1, dead = false, frame = 0, move = null, groups = [], groupKey = '', fan = null, sel = null, spot = null, turn = 0;
  const v = { x: keep.x, y: keep.y, z: keep.z };

  // ----- looking at the map -----
  const zmin = () => Math.max(w / U, h / V), ask = () => { if (!frame && !dead) frame = requestAnimationFrame(draw); };
  const fix = () => { v.z = clamp(v.z, zmin(), ZMAX); v.x = ((v.x % U) + U) % U; const half = h / 2 / v.z; v.y = clamp(v.y, half, V - half); };
  const near = (x) => { let d = x - v.x; d -= Math.round(d / U) * U; return d; };    // the short way round the world
  const sx = (x) => w / 2 + near(x) * v.z, sy = (y) => h / 2 + (y - v.y) * v.z;
  const stop = () => { move = null; };
  // Glide to somewhere new. Far away places zoom out in the middle, like a plane trip.
  function glide(x, y, z, ms = 900) {
    z = clamp(z, zmin(), ZMAX); const half = h / 2 / z; y = clamp(y, half, V - half);
    const a = { ...v }, dx = near(x), far = Math.hypot(dx, y - a.y) * Math.min(a.z, z) / Math.max(w, 1), hop = clamp(Math.log2(Math.max(1, far * 1.4)), 0, Math.log2(Math.min(a.z, z) / zmin()));
    if (SOFT || !w) { Object.assign(v, { x, y, z }); fix(); ask(); return; }
    const t0 = performance.now(); ms += hop * 260;
    move = (now) => { const t = clamp((now - t0) / ms, 0, 1), e = t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2; v.z = Math.exp(mix(Math.log(a.z), Math.log(z), e) - Math.sin(Math.PI * e) * hop * .69); v.x = a.x + dx * e; v.y = mix(a.y, y, e); if (t >= 1) move = null; };
    ask();
  }
  const showPlace = (p, z = 9) => glide(pinX(p), pinY(p) + (root.classList.contains('wide') ? 0 : card.dataset.over / Math.max(z, v.z) || 0), Math.max(z, Math.min(v.z, 20)));
  function zoomAt(k, px = w / 2, py = h / 2, soft) {
    const z = clamp(v.z * k, zmin(), ZMAX), x = v.x + (px - w / 2) * (1 / v.z - 1 / z), y = v.y + (py - h / 2) * (1 / v.z - 1 / z);
    if (soft) glide(x, y, z, 320); else { stop(); Object.assign(v, { x, y, z }); fix(); ask(); }
  }
  function frameAll(ps, pad = .72) {   // fit these places in the window
    if (!ps.length) return; const xs = ps.map((p) => pinX(p)), ys = ps.map((p) => pinY(p)), x0 = xs[0], rel = xs.map((x) => { let d = x - x0; return d - Math.round(d / U) * U; });
    const a = Math.min(...rel), b = Math.max(...rel), c = Math.min(...ys), d = Math.max(...ys); return [x0 + (a + b) / 2, (c + d) / 2, Math.min(w / Math.max(b - a, .01), h / Math.max(d - c, .01)) * pad];
  }

  // ----- which pins, and which ones huddle together -----
  const shown = () => TOP100.filter(fits), fits = (p) => (keep.part === 'all' || partOf(p) === keep.part) && (keep.kind === 'all' || p.kind === keep.kind);
  let pins = [];
  function gather() {
    const add = (list, type) => list.map((p) => ({ p, type, x: pinX(p), y: pinY(p), first: p.id === (sel && sel.p.id) ? 0 : p.id === api.here ? 1 : type === 'candy' ? 2 : type === 'star' ? 3 : 4 + p.top / 200 }));
    pins = [...add(SPOTS, 'candy'), ...add(mine, 'star'), ...add(shown(), 'gold')]; if (sel && !pins.some((q) => q.p.id === sel.p.id)) pins.push(...add([sel.p], 'pick'));
    pins.sort((a, b) => a.first - b.first); groupKey = '';
  }
  function huddle() {
    const step = Math.round(Math.log2(v.z) * 3), key = step + '|' + (fan ? fan.id : ''); if (key === groupKey) return; groupKey = key;
    const R = 43 / 2 ** (step / 3); groups = [];
    for (const p of pins) {
      const home = p.first === 0 ? null : groups.find((c) => { let d = Math.abs(c.x - p.x); d = Math.min(d, U - d); return c.first !== 0 && Math.hypot(d, c.y - p.y) < R; });
      if (home) home.all.push(p); else groups.push({ ...p, all: [p] });
    }
    for (const c of groups) c.id = c.p.id;
    if (fan) { const c = groups.find((k) => k.id === fan.id); if (!c || fan.step !== step) { fan = null; } else c.fan = true; }
  }
  // Every pin on the screen: { c, x, y, px, py }. A fanned out group gives one for each of its places.
  function spots() {
    huddle(); const out = [];
    for (const c of groups) {
      const x = sx(c.x), y = sy(c.y); if (x < -60 || x > w + 60 || y < -30 || y > h + 70) continue;
      if (c.fan) { const n = c.all.length, r = Math.max(70, n * 8.4); c.all.forEach((p, i) => { const a = -Math.PI / 2 + i / n * 2 * Math.PI; out.push({ c: { ...p, all: [p] }, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r + 20, from: [x, y] }); }); } else out.push({ c, x, y });
    }
    return out.sort((a, b) => (b.c.first === 0 ? -1 : 0) - (a.c.first === 0 ? -1 : 0) || a.y - b.y);
  }

  // ----- drawing one picture of the map -----
  const SEAS = [['Pacific Ocean', 8, -150, 1], ['Atlantic Ocean', 27, -42, 1], ['Indian Ocean', -22, 78, 1], ['Southern Ocean', -63, 60, 1], ['Arctic Ocean', 79, -165, 1], ['Pacific Ocean', -32, -112, 1], ['Atlantic Ocean', -28, -14, 1], ['Caribbean Sea', 15, -75.5, 4], ['Gulf of Mexico', 25.3, -90.5, 4], ['Mediterranean Sea', 34.7, 19, 4], ['North Sea', 56.7, 3, 6], ['Red Sea', 20.5, 38.4, 9], ['Black Sea', 43.3, 34, 7], ['Coral Sea', -17, 154, 4], ['Tasman Sea', -38, 161, 4], ['Bering Sea', 57.5, -177, 4], ['Sea of Japan', 40, 134.5, 6], ['South China Sea', 14, 114.5, 5], ['Bay of Bengal', 14.5, 88.5, 4], ['Arabian Sea', 14.5, 64, 4], ['Hudson Bay', 59.8, -86, 4], ['Baltic Sea', 56.6, 18.4, 9], ['Gulf of Alaska', 56.5, -146, 5]];
  const LANDS = [['North America', 43, -101], ['South America', -13, -55], ['Africa', 13, 19], ['Europe', 50.5, 22], ['Asia', 50, 92], ['Australia', -25.5, 134], ['Antarctica', -75.5, 70], ['Greenland', 74, -41]];
  function draw(now) {
    frame = 0; if (dead) return; if (!root.isConnected) return cleanup();
    if (move) { move(now); fix(); if (move) ask(); }
    if (!w) return;
    if (!world) { g.fillStyle = '#2f93cf'; g.fillRect(0, 0, cv.width, cv.height); if (!painting) painting = setTimeout(() => { painting = 0; if (!dead) { paintWorld(); cv.style.animation = 'wmIn .5s'; ask(); } }, 30); return; }   // let the panel open first
    const W = world, left = v.x - w / 2 / v.z, y0 = v.y - h / 2 / v.z;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#2f93cf'; g.fillRect(0, 0, w, h); g.imageSmoothingEnabled = true;
    for (let k = Math.floor(left / U); k * U < left + w / v.z; k++) {
      const ox = (k * U - left) * v.z, oy = -y0 * v.z, see = [Math.max(0, left - k * U), y0, Math.min(U, left - k * U + w / v.z), y0 + h / v.z];
      if (v.z * U * dpr <= 2300) { const s = W.whole.width / U; const a = see[0] * s, b = see[1] * s, c = (see[2] - see[0]) * s, d = Math.min(W.whole.height - b, (see[3] - see[1]) * s); g.drawImage(W.whole, a, b, c, d, ox + see[0] * v.z, oy + see[1] * v.z, c / s * v.z, d / s * v.z); }
      else { g.setTransform(dpr * v.z, 0, 0, dpr * v.z, ox * dpr, oy * dpr); drawLand(g, v.z, 0, see, 1); g.setTransform(dpr, 0, 0, dpr, 0, 0); }
    }
    // little trees, hills, boats and whales
    const cell = U / 2 ** Math.ceil(Math.log2(U * v.z / 74)), size = clamp(20 + v.z * .55, 20, 32);
    for (let j = Math.max(0, Math.floor(y0 / cell)); j * cell < Math.min(V, y0 + h / v.z); j++) for (let i = Math.floor(left / cell); i * cell < left + w / v.z; i++) {
      const cols = Math.round(U / cell), I = ((i % cols) + cols) % cols, a = hash(I + cols, j), b = hash(I, j + cols * 3), X = (i + .15 + a * .7) * cell, Y = (j + .15 + b * .7) * cell, tx = Math.floor((((X % U) + U) % U) / U * TW), ty = Math.floor(Y / U * TW); if (ty >= TH) continue;
      const o = ty * TW + tx; let n = W.life[o];
      if (!n) { if (W.far[o] > .002 || W.isLand[o] || Y < 60 || Y > V - 70) continue; const r = hash(I * 7, j * 5 + cols); n = r > .977 ? 21 : r > .955 ? 22 : r > .7 ? 20 : 0; if (!n) continue; } else if (n === 4 && a > .7) n = 10; else if (n === 6 && b > .6) continue; else if (n === 1 && b > .45) continue;
      g.globalAlpha = n === 20 ? .8 : .92; g.drawImage(doodle(n, dpr), (X - left) * v.z - size / 2, (Y - y0) * v.z - size * .8, size, size);
    }
    g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const marks = spots(), taken = marks.map((m) => [m.x - 22, m.y - 50, m.x + 22, m.y + 4]);
    const free = (b) => b[0] > 2 && b[2] < w - 2 && b[1] > 0 && b[3] < h && !taken.some((t) => t[0] < b[2] && t[2] > b[0] && t[1] < b[3] && t[3] > b[1]);
    const say = (t, x, y, size, fill, edge, wide, must) => { g.font = `${wide ? 400 : 800} ${size}px ${FONT}`; if ('letterSpacing' in g) g.letterSpacing = wide ? size * .12 + 'px' : '0px'; const m = g.measureText(t).width / 2 + 3, b = [x - m, y - size * .62, x + m, y + size * .62]; if (!must && !free(b)) return; taken.push(b); if (edge) { g.lineWidth = wide ? 3 : 4; g.strokeStyle = edge; g.strokeText(t, x, y); } g.fillStyle = fill; g.fillText(t, x, y); };
    // names of the pins, when there is room
    if (v.z > 5) for (const m of [...marks].sort((a, b) => a.c.first - b.c.first)) if (m.c.all.length === 1) say(m.c.p.name.length > 26 ? m.c.p.name.slice(0, 25) + '…' : m.c.p.name, m.x, m.y + 15, 14, '#2a2140', 'rgba(255,255,255,.92)');
    if (v.z < 6) for (const [t, a, b] of LANDS) say(t, sx(toX(b)), sy(toY(a)), clamp(9 + v.z * 3, 12, 19), 'rgba(58,74,52,.9)', 'rgba(255,255,246,.6)', true);
    for (const [t, a, b, z] of SEAS) if (v.z >= z && v.z < z * 5 + 3) say(t, sx(toX(b)), sy(toY(a)), clamp(9 + v.z * 3, 12, z > 1 ? 15 : 20), 'rgba(255,255,255,.95)', 'rgba(20,82,140,.35)', true);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    // pins last, on top of everything
    for (const m of marks) if (m.from) { g.strokeStyle = 'rgba(90,50,0,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(...m.from); g.lineTo(m.x, m.y - 4); g.stroke(); }
    for (const m of marks) {
      const c = m.c, many = c.all.length > 1, picked = c.first === 0, type = many ? 'group' : c.type, done = !many && c.type !== 'pick' && !!stamps[c.p.id], im = sprite(type, many ? String(c.all.length) : type === 'gold' && v.z > 1.7 ? String(c.p.top) : '', picked, done, dpr), W2 = im.width / dpr, H2 = im.height / dpr;
      g.drawImage(im, m.x - W2 / 2, m.y - H2 * (many || type === 'candy' || type === 'star' ? .82 : .89), W2, H2);
    }
    const me = byId(api.here); here.hidden = !me; if (me) { const x = sx(pinX(me)), y = sy(pinY(me)); here.style.transform = `translate(${x}px,${y}px)`; here.hidden = x < -40 || x > w + 40 || y < -40 || y > h + 40; }
    if (spot) { const x = sx(spot.x), y = sy(spot.y), half = Math.min(120, w / 2 - 8); tip.style.transform = `translate(${x}px,${y}px)`; tip.firstChild.style.left = clamp(0, half + 8 - x, w - half - 8 - x) + 'px'; tip.classList.toggle('low', y < 120); tip.style.visibility = x < 0 || x > w || y < 0 || y > h ? 'hidden' : ''; }
    Object.assign(keep, { x: v.x, y: v.y, z: v.z });
  }

  // ----- fingers, mouse and keys on the map -----
  const fingers = new Map(); let pinch = null, moved = 0, trail = [];
  const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  listen(cv, 'pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button) return; e.preventDefault(); input.blur(); shut(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ } stop(); if (!fingers.size) { moved = 0; trail = []; } fingers.set(e.pointerId, at(e)); pinch = null; if (fingers.size > 1) moved = 99; cv.classList.add('grab'); });
  listen(cv, 'pointermove', (e) => {
    if (!fingers.has(e.pointerId)) { if (e.pointerType === 'mouse') cv.style.cursor = hit(...at(e)) ? 'pointer' : ''; return; }
    const was = fingers.get(e.pointerId), p = at(e); fingers.set(e.pointerId, p); moved += Math.hypot(p[0] - was[0], p[1] - was[1]);
    if (fingers.size === 1) { if (moved < 8) { if (moved < 5) fingers.set(e.pointerId, p); } v.x -= (p[0] - was[0]) / v.z; v.y -= (p[1] - was[1]) / v.z; trail.push([performance.now(), p[0], p[1]]); if (trail.length > 6) trail.shift(); }
    else {
      const [a, b] = [...fingers.values()], d = Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      if (pinch) { v.x -= (mx - pinch[1]) / v.z; v.y -= (my - pinch[2]) / v.z; zoomAt(d / pinch[0], mx, my); } pinch = [d, mx, my];
    }
    fix(); ask();
  });
  const lift = (e) => {
    if (!fingers.has(e.pointerId)) return; const last = fingers.get(e.pointerId); fingers.delete(e.pointerId); pinch = null; if (!fingers.size) cv.classList.remove('grab');
    if (e.type === 'pointercancel' || fingers.size) { moved = 99; return; }
    if (moved < 9) return tap(...last);
    const a = trail[0], n = trail[trail.length - 1]; if (!a || SOFT || performance.now() - n[0] > 60 || n[0] - a[0] < 8) return;   // let go while moving: keep sliding a bit
    let vx = (n[1] - a[1]) / (n[0] - a[0]), vy = (n[2] - a[2]) / (n[0] - a[0]), t0 = performance.now(); if (Math.hypot(vx, vy) < .15) return;
    move = (now) => { const dt = clamp(now - t0, 0, 40); t0 = now; v.x -= vx * dt / v.z; v.y -= vy * dt / v.z; const k = Math.exp(-dt / 240); vx *= k; vy *= k; if (Math.hypot(vx, vy) < .02) move = null; }; ask();
  };
  listen(cv, 'pointerup', lift); listen(cv, 'pointercancel', lift);
  listen(cv, 'wheel', (e) => { e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 300 : 1); zoomAt(Math.exp(-clamp(d, -160, 160) * (e.ctrlKey ? .01 : .0026)), ...at(e)); }, { passive: false });
  listen(cv, 'keydown', (e) => {
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (k) glide(v.x + k[0] * w * .3 / v.z, v.y + k[1] * h * .3 / v.z, v.z, 260); else if (e.key === '+' || e.key === '=') zoomAt(1.7, w / 2, h / 2, true); else if (e.key === '-') zoomAt(1 / 1.7, w / 2, h / 2, true); else if (e.key === 'Enter' || e.key === ' ') tap(w / 2, h / 2); else return;
    e.preventDefault();
  });
  const hit = (x, y) => { let best = null, top = 27; for (const m of spots()) { const d = Math.hypot(m.x - x, (m.y - 25) - y); if (d <= top) { top = d; best = m; } } return best; };
  function tap(x, y) {
    const m = hit(x, y); hideTip();
    if (m) {
      const c = m.c; beep(640, .06);
      if (c.all.length === 1) return choose(c.p, null, 0);
      const ps = c.all.map((q) => q.p), fit = frameAll(ps, .6); if (fit[2] > ZMAX * 2 || v.z > ZMAX * .7) { fan = { id: c.id, step: Math.round(Math.log2(v.z) * 3) }; groupKey = ''; return ask(); }
      return glide(fit[0], fit[1], Math.max(fit[2], v.z * 1.8), 700);
    }
    if (fan) { fan = null; groupKey = ''; return ask(); }
    if (sel) return closeCard();
    drop(toLat(v.y + (y - h / 2) / v.z), toLon(v.x + (x - w / 2) / v.z));
  }

  // ----- tapping bare sea or land -----
  const hideTip = () => { spot = null; tip.hidden = true; };
  async function drop(lat, lon) {
    const me = ++turn; spot = { x: toX(lon), y: toY(lat) }; beep(480, .06);
    tip.innerHTML = '<div class="wm-bub"><b>Looking...</b></div><span class="wm-bob"></span>'; tip.hidden = false; ask();
    const f = await nearby(lat, lon); if (me !== turn || dead || !spot) return;
    tip.firstChild.innerHTML = f ? `<b>${esc(f.name)}</b>${f.where ? `<small>${esc(f.where)}</small>` : ''}<button class="btn green" type="button">Fish here! 🎣</button>` : '<b>No water found here</b><small>Try a blue bit, or a place nearby.</small>'; ask();
    const b = tip.querySelector('button'); if (b) b.onclick = () => { hideTip(); beep(700, .08); choose(null, f); };
  }
  async function nearby(lat, lon) {
    try { await ready(); const r = await api.findPlaces(`${lat.toFixed(3)}, ${lon.toFixed(3)}`, 1); return (r && r[0]) || null; } catch (e) { console.error(e); return null; }
  }
  let loading = null, loaded = false;
  const ready = () => loading || (loading = Promise.resolve(api.loadPlaces && api.loadPlaces()).then(() => { loaded = true; }, (e) => { loading = null; throw e; }));

  // ----- the place card -----
  // p: a finished place. f: something the search found, which can become several kinds of water.
  function choose(p, f, z) {
    try {
      let kinds = []; if (f) { kinds = (api.kindsFor && api.kindsFor(f)) || []; p = p || api.makePlace(f, { kind: kinds[0] || f.kind }); }
      if (!p) return; const known = byId(p.id); sel = { p: known && !f ? known : p, f, kinds };
    } catch (e) { console.error(e); return; }
    hideTip(); fan = null; showCard(true); gather(); const big = z === 0 ? Math.max(v.z, 5) : 9; requestAnimationFrame(() => { if (sel && !dead) showPlace(sel.p, big); }); ask();
  }
  const look = (p) => { try { return api.viewUrl ? api.viewUrl(p) : null; } catch (e) { return null; } };
  function picture(p, el) {   // the painted view first, and the real picture as soon as we have it
    el.insertAdjacentHTML('afterbegin', painted(p)); const put = (u) => { if (!u || !el.isConnected) return; const im = new Image(); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.className = 'wm-photo'; im.onerror = () => im.remove(); im.src = u; el.insertBefore(im, el.children[1] || null); };
    const u = look(p); if (u && u.then) u.then(put, () => {}); else put(u);
  }
  let from = null;
  function showCard(fresh) {
    const { p, kinds } = sel, own = owned(p) || !price(p), cost = price(p), wait = lock(p), n = stamps[p.id] || 0, isHere = p.id === api.here, mineToo = mine.some((m) => m.id === p.id), poor = !own && (S.coins || 0) < cost;
    let fish = []; try { fish = api.fishAt(p.classic || p) || []; } catch (e) { console.error(e); }
    const got = fish.filter((s) => api.caught(s.id)).length;
    // caught ones first, then the most special ones
    const pick = [...fish].map((s, i) => [s, i]).sort((a, b) => api.caught(b[0].id) - api.caught(a[0].id) || (p.fish || []).includes(b[0].id) - (p.fish || []).includes(a[0].id) || b[0].r - a[0].r || a[1] - b[1]).map((x) => x[0]);
    const best = pick.splice(0, Math.min(got, 5)), dark = pick.filter((s) => !api.caught(s.id)).slice(0, 8 - best.length); pick.splice(0, pick.length, ...best, ...pick.filter((s) => api.caught(s.id)).slice(0, 8 - best.length - dark.length), ...dark);   // always leave some mystery
    if (fresh && card.hidden) from = document.activeElement;
    card.innerHTML = `<div class="wm-scroll"><div class="wm-hero"><button class="wm-back" type="button" aria-label="Back">${svg('back')}</button>${p.top ? `<span class="wm-rank">${+p.top}</span>` : ''}${n ? stampArt(p, n) : ''}<div class="wm-title"><h3>${esc(p.name)}</h3><span>${esc(p.where)}</span></div></div>
      <div class="wm-in"><div class="row">${kinds.length > 1 ? kinds.map((k) => `<button type="button" class="pill ${k === p.kind ? 'on' : ''}" data-k="${esc(k)}">${kindIcon(k)} ${esc(kindName(k))}</button>`).join('') : p.kind ? `<span class="tag">${kindIcon(p.kind)} ${esc(kindName(p.kind))}</span>` : ''}${isHere ? '<span class="tag new">You are here</span>' : ''}${!own && !wait && p.lvl > 1 ? `<span class="tag warn">Best from level ${+p.lvl}</span>` : ''}</div>
      <p class="wm-blurb">${esc(p.blurb)}</p>
      ${pick.length ? `<div class="wm-fishhead"><b>Who lives here?</b><button type="button" class="pill" data-book>📖 ${got} of ${fish.length}</button></div><div class="wm-fish">${pick.map((s) => `<div>${api.fishImg(s)}<span>${api.caught(s.id) ? esc(s.name) : '???'}</span></div>`).join('')}</div>` : ''}
      ${n ? `<p class="small">You have caught ${n} fish here!</p>` : ''}${mineToo && !isHere ? '<button type="button" class="wm-remove" data-del>Take off my list</button>' : ''}</div></div>
      <div class="wm-go">${own ? `<button type="button" class="btn green big" data-go>${isHere ? 'Keep fishing here!' : 'Go fishing here!'}</button>` : `<button type="button" class="btn gold big" data-buy ${poor || wait ? 'disabled' : ''}>${wait ? `🔒 Unlocks at level ${wait}` : `Buy for ${coins(cost)}`}</button>${wait ? `<small>Then it costs ${coins(cost)}. You are level ${S.lvl}.</small>` : poor ? `<small>You need ${coins(cost - (S.coins || 0))} more.</small>` : ''}`}</div>`;
    picture(p, card.querySelector('.wm-hero')); if (api.watch) api.watch(card);
    card.hidden = false; if (fresh) { card.classList.remove('up'); void card.offsetWidth; card.classList.add('up'); } root.classList.add('picked');
    const c = (s) => card.querySelector(s); c('.wm-back').onclick = () => { beep(420, .05); closeCard(); };
    if (c('[data-go]')) c('[data-go]').onclick = () => { tune([523, 659, 784]); api.go(p.classic || p); };
    if (c('[data-buy]')) c('[data-buy]').onclick = () => { api.buy(p.classic || p); if (!dead && sel && sel.p === p && root.isConnected) showCard(); };
    if (c('[data-book]')) c('[data-book]').onclick = () => api.openBook && api.openBook(p.classic || p);
    if (c('[data-del]')) c('[data-del]').onclick = (e) => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Really take it off? Tap again'; return; } api.remove(p.id); mine = mine.filter((m) => m.id !== p.id); closeCard(); };
    card.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { beep(560, .05); const y = c('.wm-scroll').scrollTop; try { sel.p = api.makePlace(sel.f, { kind: b.dataset.k }); } catch (e) { return console.error(e); } gather(); showCard(); c('.wm-scroll').scrollTop = y; const on = c('.pill.on'); if (on) on.focus({ preventScroll: true }); ask(); });
    cover();
  }
  function closeCard() { sel = null; card.hidden = true; card.innerHTML = ''; root.classList.remove('picked'); cover(); gather(); showList(true); ask(); if (from && from.isConnected && from !== document.body) from.focus({ preventScroll: true }); from = null; }
  // On tall screens the card climbs over the bottom of the map. Remember by how much, so the pin stays in view.
  const cover = () => { card.dataset.over = card.hidden ? 0 : Math.max(0, box.getBoundingClientRect().bottom - card.getBoundingClientRect().top) / 2 - 22; };

  // ----- the lists -----
  const rows = new Map(); let eyes = null;
  function row(p, badge) {
    const n = stamps[p.id] || 0, own = owned(p), info = own || !price(p) ? '' : lock(p) ? `<em>🔒 Level ${lock(p)}</em>` : `<em>${coins(price(p))}</em>`;
    return `<button type="button" class="wm-row ${p.id === api.here ? 'here' : ''}" data-id="${esc(p.id)}"><span class="wm-pic" data-pic="${esc(p.id)}">${badge ? `<u class="${p.top <= 3 ? 'm' + p.top : ''}">${badge}</u>` : ''}</span><span class="wm-name"><b>${esc(p.name)}</b><small>${p.classic ? esc(p.blurb) : `${kindIcon(p.kind)} ${esc(p.where)}`}</small></span>${p.id === api.here ? '<span class="tag new">Here</span>' : n ? '<span class="wm-tick" aria-label="Stamped">✓</span>' : info}</button>`;
  }
  function showList(stay) {
    const y = list.scrollTop, bars = [...list.querySelectorAll('.wm-chips')].map((b) => b.scrollLeft), t = keep.tab; root.querySelectorAll('[data-t]').forEach((b) => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-selected', b.dataset.t === t); });
    if (t === 'top') {
      const ps = shown(), chip = (a, k, i, n) => `<button type="button" class="pill ${keep[a] === k ? 'on' : ''}" data-${a}="${k}">${i} ${esc(n)}</button>`, parts = new Set(TOP100.map(partOf)), kinds = Object.keys(WATER).filter((k) => TOP100.some((p) => p.kind === k));
      list.innerHTML = `<div class="wm-chips">${PARTS.filter((p) => p[0] === 'all' || parts.has(p[0])).map((p) => chip('part', ...p)).join('')}</div><div class="wm-chips">${chip('kind', 'all', '💧', 'All water')}${kinds.map((k) => chip('kind', k, kindIcon(k), kindName(k))).join('')}</div>
        ${ps.length ? ps.map((p) => row(p, +p.top)).join('') : '<div class="wm-none"><i>🐟</i><b>None of those here!</b><p>Try a different water or part of the world.</p><button type="button" class="btn blue" data-reset>Show them all</button></div>'}`;
    } else if (t === 'mine') list.innerHTML = mine.length ? mine.map((p) => row(p)).join('') : '<div class="wm-none"><i>⭐</i><b>No places yet!</b><p>Type a town, a lake or a sea up at the top. When you fish there, it gets a star on your map.</p><button type="button" class="btn blue" data-type>Type a place</button></div>';
    else if (t === 'classic') list.innerHTML = SPOTS.map((p) => row(p)).join('');
    else {
      const got = TOP100.filter((p) => stamps[p.id]), extra = [...mine, ...SPOTS].filter((p) => stamps[p.id]), cell = (p) => `<button type="button" class="wm-st ${stamps[p.id] ? 'got' : ''}" data-id="${esc(p.id)}" aria-label="${esc(p.name)}">${stamps[p.id] ? stampArt(p, stamps[p.id], true) : `<span><b>${+p.top}</b></span>`}<small>${esc(p.name)}</small></button>`;
      list.innerHTML = `<div class="wm-pass"><h3>My Fishing Passport</h3><p><b>${got.length}</b> of ${TOP100.length || 100} stamps</p><div class="wm-bar"><i style="width:${got.length / (TOP100.length || 100) * 100}%"></i></div><p class="small">${got.length ? got.length >= TOP100.length ? 'You fished the whole world! 🎉' : 'Catch a fish at a Top 100 place to get its stamp.' : 'Catch a fish at any Top 100 place to get your first stamp!'}</p>
        <div class="wm-stamps">${got.map(cell).join('')}${TOP100.filter((p) => !stamps[p.id]).map(cell).join('')}</div>${extra.length ? `<h3>Extra stamps</h3><div class="wm-stamps">${extra.map((p) => cell(p)).join('')}</div>` : ''}</div>`;
    }
    if (eyes) eyes.disconnect(); eyes = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { eyes.unobserve(e.target); const p = byId(e.target.dataset.pic); if (p) picture(p, e.target); } }, { root: list, rootMargin: '200px' }); list.querySelectorAll('[data-pic]').forEach((el) => eyes.observe(el));
    list.scrollTop = stay ? y : 0; list.querySelectorAll('.wm-chips').forEach((b, i) => { if (bars[i]) b.scrollLeft = bars[i]; });
  }
  listen(list, 'click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; beep(540, .05);
    if (d.id) { const p = byId(d.id); if (p) choose(p); } else if (d.part || d.kind || 'reset' in d) { if (d.part) keep.part = d.part; if (d.kind) keep.kind = d.kind; if ('reset' in d) keep.part = keep.kind = 'all'; gather(); showList(); hideTip(); const ps = shown(); if (keep.part === 'all' && keep.kind === 'all') wholeWorld(); else if (ps.length) { const f = frameAll(ps); glide(f[0], f[1], Math.min(f[2], 8)); } ask(); } else if ('type' in d) input.focus();
  });
  q('.wm-tabs').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { keep.tab = b.dataset.t; beep(500, .05); showList(); } };
  const wholeWorld = () => glide(v.x, toY(18), zmin(), 700);
  q('.wm-zoom').onclick = (e) => { const b = e.target.closest('[data-z]'); if (!b) return; beep(520, .04); const k = b.dataset.z; if (k === 'in') zoomAt(1.9, w / 2, h / 2, true); else if (k === 'out') zoomAt(1 / 1.9, w / 2, h / 2, true); else if (k === 'all') wholeWorld(); else { const me = byId(api.here); if (me) { showPlace(me, 6); hideTip(); } } };

  // ----- the dice -----
  if (q('.wm-make')) q('.wm-make').onclick = () => { beep(700, .05); api.makeSpot(); };
  q('.wm-dice').onclick = async (e) => {
    const b = e.currentTarget; b.classList.remove('roll'); void b.offsetWidth; b.classList.add('roll'); tune([523, 659, 587, 784, 988]); const me = ++turn;
    if (Math.random() < .35 && api.findPlaces) for (let i = 0; i < 6; i++) { const f = await nearby(Math.asin(Math.random() * 1.7 - .8) / RAD * .9, Math.random() * 360 - 180); if (dead || me !== turn) return; if (f && f.name && /[a-z]/i.test(f.name)) return choose(null, f); }
    const fresh = TOP100.filter((p) => !stamps[p.id] && p.id !== api.here && !(sel && sel.p.id === p.id)), from = fresh.length ? fresh : [...TOP100, ...mine]; if (from.length) choose(from[Math.floor(Math.random() * from.length)]);
  };

  // ----- typing a place -----
  let hits = [], on = -1, wait = 0, ask2 = 0;
  const shut = () => { found.hidden = true; input.setAttribute('aria-expanded', 'false'); on = -1; };
  const open = () => { found.hidden = false; input.setAttribute('aria-expanded', 'true'); };
  const same = (a, b) => Math.abs(a.lat - b.lat) < .7 && Math.abs(a.lon - b.lon) < .9 && plain(a.name).slice(0, 5) === plain(b.name).slice(0, 5);
  function known(t) {   // our own pins that match what was typed: names that start with it come first
    const at = (p) => { const n = plain(p.name); return n.startsWith(t) ? 0 : n.includes(' ' + t) ? 1 : t.length > 3 && plain(p.where).includes(t) ? 2 : 9; };
    return all().map((p) => ({ p, s: at(p) })).filter((x) => x.s < 9).sort((a, b) => a.s - b.s).slice(0, 5);
  }
  function paintHits(text, busy) {
    const item = (o, i) => { const x = o.p || o.f, badge = o.p ? (o.p.top ? `<em class="gold">Top 100 · ${+o.p.top}</em>` : o.p.classic ? '<em>Classic</em>' : '<em>⭐ Mine</em>') : ''; return `<button type="button" role="option" class="wm-hit ${i === on ? 'on' : ''}" data-i="${i}"><i>${esc(o.f && o.f.icon && !WATER[o.f.kind] ? o.f.icon : x.kind ? kindIcon(x.kind) : o.p ? '🍬' : '📍')}</i><span><b>${esc(x.name)}</b><small>${esc(x.where)}</small></span>${badge}</button>`; };
    found.innerHTML = !text ? `<div class="wm-try"><b>Try one of these!</b><div class="row">${['Nile', 'Hawaii', 'Loch Ness', 'Amazon', 'Tokyo', 'Paris', 'North Pole'].map((t) => `<button type="button" class="pill" data-try="${t}">${t}</button>`).join('')}</div></div>`
      : hits.length ? hits.map(item).join('') + (busy ? '<div class="wm-wait">Looking for more...</div>' : `<button type="button" class="wm-hit wm-dream" data-dream><i>✨</i><span><small>Not the one? Dream up “${esc(text)}”</small></span></button>`)
        : busy ? '<div class="wm-wait"><i>🔎</i> Looking all over the world...</div>' : `<div class="wm-none"><i>🐠💭</i><b>I don't know that one.</b><p>Want me to dream it up?</p><button type="button" class="btn" data-dream>✨ Dream up “${esc(text.length > 24 ? text.slice(0, 23) + '…' : text)}”</button></div>`;
    open(); fitFound();
  }
  // Search. Our own pins show at once, and the big list of places follows.
  async function search(now) {
    clearTimeout(wait); const text = input.value.trim(), t = plain(text), me = ++ask2; q('.wm-clear').hidden = !input.value; on = -1;
    if (!t) { hits = []; paintHits(''); return; }
    const mineToo = known(t), strong = mineToo.map((x) => ({ p: x.p })); hits = strong; paintHits(text, true);
    if (!now) { await new Promise((ok) => { wait = setTimeout(ok, 90); }); if (me !== ask2 || dead) return; }
    let more = []; try { await ready(); if (me !== ask2 || dead) return; more = (await api.findPlaces(text, 8)) || []; } catch (e) { console.error(e); }
    if (me !== ask2 || dead) return;
    more = more.filter((f) => f && f.name && !strong.some((s) => same(s.p, f))).map((f) => ({ f }));
    const exact = more.filter((o) => plain(o.f.name) === t), first = mineToo.filter((x) => x.s < 2).map((x) => ({ p: x.p })), rest = mineToo.filter((x) => x.s >= 2).map((x) => ({ p: x.p }));
    const top = first.filter((o) => plain(o.p.name) === t);
    hits = [...top, ...exact, ...first.filter((o) => !top.includes(o)), ...more.filter((o) => !exact.includes(o)), ...rest].slice(0, 10); paintHits(text, false);
  }
  const wipe = () => { input.value = ''; hits = []; q('.wm-clear').hidden = true; };
  const take = (o) => { input.blur(); shut(); wipe(); ask2++; beep(700, .07); choose(o.p, o.f); };
  function dream() { const t = input.value.trim(); if (!t) return; input.blur(); shut(); wipe(); ask2++; tune([523, 698, 880, 1175]); try { const p = api.dreamPlace(t); if (p) choose(p); } catch (e) { console.error(e); } }
  let hold = 0;
  // While the on-screen keyboard is up, keep everything exactly the size it was.
  listen(input, 'focus', () => { clearTimeout(hold); root.style.height = root.offsetHeight + 'px'; root.dataset.typing = 1; if (input.value.trim() && hits.length) { open(); fitFound(); } else search(true); });
  listen(input, 'blur', () => { clearTimeout(hold); hold = setTimeout(() => { delete root.dataset.typing; root.style.height = ''; size(); }, 350); });
  listen(input, 'input', () => search());
  listen(input, 'keydown', async (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') { shut(); input.blur(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!hits.length) return; on = (on + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; found.querySelectorAll('[data-i]').forEach((b, i) => { b.classList.toggle('on', i === on); if (i === on) b.scrollIntoView({ block: 'nearest' }); }); }
    else if (e.key === 'Enter') { e.preventDefault(); if (e.isComposing || !input.value.trim()) return; if (on >= 0 && hits[on]) return take(hits[on]); await search(true); if (dead || document.activeElement !== input) return; if (hits[0]) take(hits[0]); else { const b = found.querySelector('[data-dream]'); if (b) b.classList.add('wm-nudge'); } }
  });
  listen(input, 'keyup', (e) => e.stopPropagation());
  listen(found, 'pointerdown', (e) => { if (e.pointerType === 'mouse') e.preventDefault(); });   // keep typing while the mouse picks
  listen(found, 'click', (e) => { const b = e.target.closest('button'); if (!b) return; if ('dream' in b.dataset) dream(); else if (b.dataset.try) { input.value = b.dataset.try; beep(560, .05); search(true); } else if (hits[+b.dataset.i]) take(hits[+b.dataset.i]); });
  q('.wm-clear').onclick = () => { input.value = ''; input.focus(); search(true); };
  listen(document, 'pointerdown', (e) => { if (!found.hidden && !e.target.closest('.wm-top')) { shut(); input.blur(); } });
  const vv = window.visualViewport, fitFound = () => { const top = found.getBoundingClientRect().top, end = vv ? vv.offsetTop + vv.height : innerHeight; found.style.maxHeight = Math.max(130, Math.min(end - top - 10, 460)) + 'px'; };
  if (vv) listen(vv, 'resize', () => { if (!found.hidden) fitFound(); });
  listen(root, 'keydown', (e) => { if (e.key === 'Escape' && sel) { e.stopPropagation(); closeCard(); } });

  // ----- size, start and tidy up -----
  function size() {
    if (dead || root.dataset.typing) return; const rw = root.clientWidth, rh = root.clientHeight; root.classList.toggle('wide', rw > 620 && rw > rh * 1.12); root.classList.toggle('flat', rh < 420);
    const a = box.clientWidth, b = box.clientHeight, d = Math.min(2, window.devicePixelRatio || 1); if (!a || !b || a === w && b === h && d === dpr) return;
    const first = !w; w = a; h = b; dpr = d; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    if (first && v.x === null) { const me = byId(api.here); v.x = me ? pinX(me) : toX(-40); v.y = me ? toY(toLat(pinY(me)) * .4 + 12) : toY(20); v.z = zmin() * 1.05; }
    fix(); cover(); cancelAnimationFrame(frame); frame = 0; if (world) draw(performance.now()); else ask();
  }
  const sizer = new ResizeObserver(() => { if (!root.isConnected) cleanup(); else size(); }); sizer.observe(root);
  function cleanup() {
    if (dead) return; dead = true; if (live === cleanup) live = null; cancelAnimationFrame(frame); clearTimeout(wait); clearTimeout(hold); clearTimeout(painting); move = null; sizer.disconnect(); if (eyes) eyes.disconnect(); bits.forEach((f) => f()); if (panel) panel.classList.remove('wm-panel');
  }
  live = cleanup; gather(); showList(); size();
  const warm = setTimeout(() => ready().catch((e) => console.error(e)), 400); bits.push(() => clearTimeout(warm));   // fetch the big list early, so the first search is quick
  if (document.fonts && document.fonts.load) document.fonts.load("800 16px 'Sniglet'").then(() => { if (!dead) { sprites.clear(); ask(); } }, () => {});
  return cleanup;
}

// ---------- How it looks ----------
function addStyle() {
  if (document.getElementById('wmStyle')) return;
  const s = document.createElement('style'); s.id = 'wmStyle'; s.textContent = `
#panel .card.wm-panel { width:min(100%,1240px); overflow:hidden; padding:10px; touch-action:none; }
.wm-panel .x { position:absolute; right:10px; top:10px; margin:0; width:50px; height:50px; float:none; z-index:12; }
.wm-panel #pbody { height:100%; }
.wm { --sn:'Sniglet',ui-rounded,'Nunito',system-ui,sans-serif; position:relative; height:100%; display:flex; flex-direction:column; gap:8px; text-align:left; font-weight:800; }
.wm [hidden] { display:none !important; }
.wm button { touch-action:manipulation; }
.wm button:focus-visible, .wm canvas:focus-visible { outline:3px solid #2f93ea; outline-offset:2px; }
.wm-top { position:relative; flex:none; margin-right:58px; z-index:10; }
.wm-search { display:flex; align-items:center; height:50px; border:3px solid var(--pink); border-radius:25px; background:#fff; padding:0 6px 0 13px; gap:8px; box-shadow:0 4px 0 #ffd0e6; }
.wm-search:focus-within { box-shadow:0 0 0 4px #ffc4e0; }
.wm-search svg { width:24px; height:24px; flex:none; color:var(--pink); }
.wm-search input { flex:1; min-width:0; height:100%; border:0; outline:0; background:none; font:800 19px 'Nunito',system-ui,sans-serif; color:var(--ink); padding:0; -webkit-user-select:text; user-select:text; touch-action:manipulation; text-overflow:ellipsis; }
.wm-search input::placeholder { color:#7d7192; opacity:1; }
.wm-clear { width:44px; height:44px; margin:-3px -6px; border:0; background:none; font-size:28px; font-weight:800; line-height:1; color:#8b7fa0; cursor:pointer; }
.wm-found { position:absolute; left:0; right:0; top:58px; background:#fff; border-radius:22px; border:3px solid var(--line); box-shadow:0 14px 34px rgba(20,20,60,.35); overflow:auto; overscroll-behavior:contain; touch-action:pan-y; padding:5px; max-width:640px; }
.wm-hit { width:100%; display:flex; align-items:center; gap:10px; min-height:54px; padding:5px 10px; border:0; border-radius:15px; background:none; text-align:left; cursor:pointer; font:inherit; color:inherit; }
.wm-hit.on, .wm-hit:active { background:#ffe6f3; } @media (hover:hover) { .wm-hit:hover { background:#fff0f8; } }
.wm-hit i { font-style:normal; font-size:25px; width:34px; text-align:center; flex:none; } .wm-hit span { flex:1; min-width:0; }
.wm-hit b { display:block; font:800 18px/1.15 var(--sn); } .wm-hit small { font-size:14px; opacity:.78; }
.wm-hit em, .wm-row em { font:800 14px 'Nunito',system-ui,sans-serif; background:#f0e6ff; color:#5a2fa8; border-radius:9px; padding:3px 8px; white-space:nowrap; } .wm-hit em.gold { background:#ffefc0; color:#7a4b00; }
.wm-dream { border-top:2px dashed var(--line); border-radius:0 0 15px 15px; }
.wm-wait, .wm-try { padding:12px; text-align:center; } .wm-wait i { font-style:normal; } .wm-try b { display:block; margin-bottom:8px; }
.wm-none { padding:16px 14px; text-align:center; } .wm-none i { font-style:normal; font-size:42px; display:block; line-height:1.2; } .wm-none b { font:800 22px var(--sn); }
.wm-nudge { animation:wmNudge .5s 2; } @keyframes wmNudge { 30% { transform:scale(1.07) rotate(-1.5deg); } 70% { transform:scale(1.05) rotate(1.5deg); } }
.wm-body { flex:1; min-height:0; display:flex; flex-direction:column; gap:8px; }
.wm-map { position:relative; flex:0 0 44%; border-radius:20px; overflow:hidden; background:#2f93cf; isolation:isolate; }
.wm-map::after { content:''; position:absolute; inset:0; border-radius:20px; box-shadow:inset 0 0 0 3px rgba(255,255,255,.55), inset 0 -14px 40px rgba(8,40,90,.2); pointer-events:none; }
.wm-map canvas { position:absolute; inset:0; width:100%; height:100%; display:block; touch-action:none; cursor:grab; border-radius:20px; } .wm-map canvas.grab { cursor:grabbing; }
.wm-side { position:relative; flex:1; min-height:0; min-width:0; display:flex; flex-direction:column; }
.wm.wide .wm-body { flex-direction:row; } .wm.wide .wm-map { flex:1; } .wm.wide .wm-side { flex:0 0 min(41%,400px); }
.wm-zoom { position:absolute; right:9px; top:9px; display:flex; flex-direction:column; gap:6px; z-index:3; }
.wm-zoom button { width:46px; height:46px; border:0; border-radius:15px; background:rgba(255,255,255,.93); color:var(--ink); box-shadow:0 3px 0 rgba(20,40,80,.28); cursor:pointer; padding:11px; } .wm-zoom button:active, .wm-dice:active { transform:translateY(2px); } .wm-zoom svg { display:block; width:24px; height:24px; }
.wm-dice { position:absolute; left:10px; bottom:12px; z-index:3; border:0; border-radius:18px; min-height:48px; padding:6px 16px 6px 11px; font:800 18px var(--sn); color:#4a2c00; background:linear-gradient(#ffe27a,#ffc21f); box-shadow:0 4px 0 #b97c00; cursor:pointer; display:flex; align-items:center; gap:7px; }
.wm-dice.wm-make { left:auto; right:10px; color:#fff; background:linear-gradient(#a874f5,#7a3fd0); box-shadow:0 4px 0 #532399; }
.wm-dice span { font-size:25px; display:block; } .wm-dice.roll span { animation:wmRoll .7s; } @keyframes wmRoll { to { transform:rotate(720deg); } 50% { transform:rotate(360deg) scale(1.4) translateY(-7px); } }
.wm-here { position:absolute; left:0; top:0; width:0; height:0; pointer-events:none; z-index:1; } .wm-here i { position:absolute; left:-30px; top:-30px; width:60px; height:60px; border-radius:50%; border:4px solid #ff2f8e; animation:wmPulse 2s infinite ease-out; opacity:0; } .wm-here i + i { animation-delay:1s; }
@keyframes wmIn { from { opacity:0; } }
@keyframes wmPulse { from { transform:scale(.15); opacity:1; } to { transform:scale(1); opacity:0; } }
.wm-tip { position:absolute; left:0; top:0; width:0; height:0; z-index:4; }
.wm-bub { position:absolute; left:0; bottom:26px; transform:translateX(-50%); width:max-content; max-width:min(240px,calc(100vw - 60px)); background:#fff; border-radius:18px; padding:9px 12px 8px; text-align:center; box-shadow:0 8px 22px rgba(10,20,60,.35); animation:wmPop .25s; } .wm-tip.low .wm-bub { bottom:auto; top:24px; }
.wm-bub b { display:block; font:800 17px/1.15 var(--sn); } .wm-bub small { display:block; font-size:14px; line-height:1.2; opacity:.8; } .wm-bub .btn { font-size:18px; padding:8px 14px; margin:7px 0 5px; min-height:44px; white-space:nowrap; } @keyframes wmPop { from { opacity:0; margin-bottom:-8px; } }
.wm-bob { position:absolute; left:-11px; top:-11px; width:22px; height:22px; border-radius:50%; background:linear-gradient(#e6332a 50%,#fff 50%); border:2px solid #fff; box-shadow:0 0 0 2px var(--ink), 0 4px 8px rgba(0,0,0,.4); }
.wm-tabs { flex:none; display:grid; grid-template-columns:repeat(4,1fr); gap:5px; background:#f4e6f1; border-radius:18px; padding:4px; }
.wm-tabs button { border:0; border-radius:14px; background:none; min-height:50px; padding:3px 0 5px; font:800 14px/1 var(--sn); color:var(--ink); cursor:pointer; white-space:nowrap; letter-spacing:-.2px; } .wm-tabs i { display:block; font-style:normal; font-size:21px; line-height:1.15; } .wm-tabs .on { background:#fff; box-shadow:0 3px 0 var(--pink); }
.wm-list { flex:1; min-height:0; overflow:auto; overscroll-behavior:contain; touch-action:pan-y; padding:7px 2px 10px; -webkit-overflow-scrolling:touch; }
.wm-chips { display:flex; gap:6px; overflow-x:auto; touch-action:pan-x pan-y; padding:1px 1px 7px; min-height:53px; scrollbar-width:none; } .wm-chips::-webkit-scrollbar { display:none; } .wm-chips .pill { flex:none; min-height:44px; padding:5px 12px; font-size:15px; border-width:2.5px; }
.wm-row { width:100%; display:flex; align-items:center; gap:10px; padding:5px; margin-bottom:6px; border:3px solid var(--line); border-radius:18px; background:#fff; text-align:left; cursor:pointer; font:inherit; color:inherit; padding-right:10px; content-visibility:auto; contain-intrinsic-size:auto 72px; } .wm-row.here { border-color:var(--pink); } .wm-row:active { background:#fff0f8; }
.wm-pic { position:relative; flex:none; width:92px; height:60px; border-radius:13px; overflow:hidden; background:#bfe3f2; } .wm-art, .wm-photo { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; display:block; }
.wm-pic u { position:absolute; left:4px; top:4px; z-index:1; text-decoration:none; min-width:27px; height:27px; padding:0 5px; border-radius:14px; background:linear-gradient(#ffe37a,#f7b118); color:#5a3200; font:800 16px/25px var(--sn); text-align:center; border:1.5px solid #8a5200; } .wm-pic u.m1 { box-shadow:0 0 0 2px #fff, 0 0 10px 3px #ffd23f; } .wm-pic u.m2 { background:linear-gradient(#fff,#bcc7d4); color:#334; border-color:#66758a; } .wm-pic u.m3 { background:linear-gradient(#f6c79a,#c98347); border-color:#7a4318; }
.wm-name { flex:1; min-width:0; } .wm-name b { display:block; font:800 18px/1.1 var(--sn); } .wm-name small { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; font-size:14px; line-height:1.2; opacity:.8; margin-top:2px; }
.wm-tick { flex:none; width:30px; height:30px; border-radius:50%; background:#35a849; color:#fff; font-size:18px; line-height:30px; text-align:center; }
.wm-card { position:absolute; inset:0; z-index:6; background:#fff8fc; border-radius:22px; overflow:hidden; display:flex; flex-direction:column; box-shadow:0 0 0 3px var(--line), 0 -8px 26px rgba(30,20,70,.22); } .wm:not(.wide) .wm-card { top:-74px; } .wm-card.up { animation:wmUp .34s cubic-bezier(.2,.9,.3,1.1); } @keyframes wmUp { from { transform:translateY(45%); opacity:0; } }
.wm-scroll { flex:1; min-height:0; overflow:auto; overscroll-behavior:contain; touch-action:pan-y; }
.wm-hero { position:relative; height:176px; overflow:hidden; color:#fff; } .wm:not(.wide) .wm-hero { height:clamp(112px,14.5vh,230px); } .wm.flat .wm-hero { height:104px !important; } .wm-hero::after { content:''; position:absolute; inset:0; background:linear-gradient(transparent 38%,rgba(0,12,36,.78)); }
.wm-title { position:absolute; left:14px; right:14px; bottom:9px; z-index:2; text-shadow:0 2px 5px rgba(0,0,0,.65); } .wm-title h3 { margin:0; font-size:27px; line-height:1.05; overflow-wrap:anywhere; } .wm-title span { font-size:16px; }
.wm-back { position:absolute; left:8px; top:8px; z-index:3; width:46px; height:46px; border:3px solid var(--ink); border-radius:50%; background:#fff; color:var(--ink); padding:7px; cursor:pointer; } .wm-back svg { display:block; width:100%; height:100%; }
.wm-rank { position:absolute; left:62px; top:12px; z-index:2; min-width:38px; height:38px; padding:0 9px; border-radius:20px; background:linear-gradient(#ffe37a,#f7b118); border:2px solid #8a5200; color:#5a3200; font:800 20px/34px var(--sn); text-align:center; }
.wm-stamp { display:block; width:100%; font-family:'Nunito',system-ui,sans-serif; } .wm-hero .wm-stamp { position:absolute; right:8px; top:6px; width:98px; z-index:2; background:rgba(255,253,244,.9); border-radius:50%; }
.wm-in { padding:9px 12px 12px; text-align:center; } .wm-in .row { gap:6px; } .wm-in .row .pill { min-height:44px; padding:5px 12px; } .wm-in .tag { padding:4px 10px; font-size:15px; } .wm-blurb { font-size:17px; line-height:1.3; margin:8px 0; }
.wm-fishhead { display:flex; align-items:center; justify-content:space-between; margin:4px 0 6px; } .wm-fishhead b { font:800 19px var(--sn); }
.wm-fish { display:grid; grid-template-columns:repeat(4,1fr); gap:7px; } .wm-fish div { min-width:0; } .wm-fish img, .wm-fish canvas { width:100%; border-radius:10px; display:block; } .wm-fish span { display:block; font-size:13px; letter-spacing:-.4px; line-height:1.1; margin-top:2px; overflow-wrap:anywhere; }
.wm-remove { border:0; background:none; min-height:44px; font:800 15px 'Nunito',system-ui,sans-serif; color:#a8145f; text-decoration:underline; cursor:pointer; margin-top:4px; }
.wm-go { flex:none; padding:7px 10px 11px; text-align:center; background:#fff8fc; box-shadow:0 -6px 14px rgba(60,30,90,.09); } .wm-go .btn { margin:0; width:100%; font-size:24px; padding:9px 12px; min-height:54px; } .wm-go small { display:block; margin-top:8px; font-size:15px; }
.wm-pass { text-align:center; background:repeating-linear-gradient(#0000 0 27px,#d9c8a033 27px 28px),#fdf6e3; border-radius:18px; padding:10px 9px 14px; border:3px solid #ecdcb8; } .wm-pass h3 { margin:2px 0; } .wm-pass > p { margin:3px 0; } .wm-pass > p > b { font:800 24px var(--sn); color:#b81f6c; }
.wm-bar { height:15px; border-radius:9px; background:#eadfc4; overflow:hidden; margin:5px 8px; } .wm-bar i { display:block; height:100%; border-radius:9px; background:linear-gradient(90deg,#ff7ac8,#ffc928); }
.wm-stamps { display:grid; grid-template-columns:repeat(auto-fill,minmax(98px,1fr)); gap:9px 5px; margin-top:10px; } .wm-st { border:0; background:none; padding:2px; cursor:pointer; font:inherit; color:inherit; min-width:0; } .wm-st small { display:block; font-size:13px; line-height:1.1; margin-top:3px; overflow-wrap:anywhere; opacity:.8; } .wm-st > span { display:flex; align-items:center; justify-content:center; aspect-ratio:1; border-radius:50%; border:3px dashed #cdbb92; margin:0 7px; color:#a8956a; } .wm-st > span b { font:800 23px var(--sn); } .wm-st .wm-stamp { mix-blend-mode:multiply; }
@media (min-width:700px) { .wm:not(.wide) .wm-list:has(> .wm-row) { display:grid; grid-template-columns:1fr 1fr; gap:0 8px; align-content:start; } .wm:not(.wide) .wm-chips, .wm:not(.wide) .wm-none { grid-column:1/-1; min-width:0; } .wm:not(.wide) .wm-fish { grid-template-columns:repeat(8,1fr); } .wm:not(.wide) .wm-stamps { grid-template-columns:repeat(auto-fill,minmax(112px,1fr)); } }
@media (max-width:420px) { .wm-search input { font-size:17px; } .wm-search { padding-left:11px; } .wm-map { flex-basis:43%; } .wm-zoom [data-z=all] { display:none; } .wm-dice { font-size:16px; min-height:46px; } .wm-zoom button { width:44px; height:44px; padding:10px; } .wm-title h3 { font-size:25px; } }
@media (prefers-reduced-motion:reduce) { .wm * { animation-duration:.01s !important; } .wm-here i { animation:none; opacity:.8; transform:scale(.6); } .wm-here i + i { display:none; } }
`; document.head.appendChild(s);
}
