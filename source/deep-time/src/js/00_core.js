'use strict';
// ---------- core helpers: maths, random, noise, storage ----------
const TAU = Math.PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x;
const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hyp = Math.hypot;
const $ = (sel, el) => (el || document).querySelector(sel);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const lin = x => Math.pow(x < 0 ? 0 : x, 2.2);      // palette values are written as sRGB; shading works in linear
const setC = (col, a) => col.setRGB(a[0], a[1], a[2], THREE.SRGBColorSpace);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

function mulberry(seed) {
  let a = seed >>> 0;
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
let rnd = mulberry(1234567);
const rr = (a, b) => a + (b - a) * rnd();
const rint = (a, b) => Math.floor(rr(a, b + 1));
const pick = arr => arr[Math.floor(rnd() * arr.length)];

// hashed lattice value noise, optionally periodic (for tiling textures)
function hash2(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, y, seed, period) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  let fx = x - x0, fy = y - y0; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  let xa = x0, xb = x0 + 1, ya = y0, yb = y0 + 1;
  if (period) { xa = ((xa % period) + period) % period; xb = ((xb % period) + period) % period; ya = ((ya % period) + period) % period; yb = ((yb % period) + period) % period; }
  const a = hash2(xa, ya, seed), b = hash2(xb, ya, seed), c = hash2(xa, yb, seed), d = hash2(xb, yb, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(x, y, seed, oct, period) {
  let s = 0, amp = 0.5, n = 0;
  for (let i = 0; i < oct; i++) { s += amp * vnoise(x, y, seed + i * 17, period); n += amp; x *= 2; y *= 2; if (period) period *= 2; amp *= 0.5; }
  return s / n;
}
// periodic worley: returns [F1, F2]
function worley(x, y, seed, period) {
  const xi = Math.floor(x), yi = Math.floor(y); let f1 = 9, f2 = 9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    let cx = xi + i, cy = yi + j, hx = cx, hy = cy;
    if (period) { hx = ((cx % period) + period) % period; hy = ((cy % period) + period) % period; }
    const px = cx + hash2(hx, hy, seed), py = cy + hash2(hx, hy, seed + 7);
    const d = hyp(px - x, py - y);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  return [f1, f2];
}

// ---------- storage (may be unavailable in the sandbox) ----------
const Store = {
  key: 'deeptime.v1',
  get(k) { try { const s = window.localStorage.getItem(this.key + '.' + k); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
  set(k, v) { try { const s = JSON.stringify(v), key = this.key + '.' + k; window.localStorage.setItem(key, s); return window.localStorage.getItem(key) === s; } catch (e) { return false; } },   // read back: a browser that blocks storage is reported, not hidden
  del(k) { try { window.localStorage.removeItem(this.key + '.' + k); } catch (e) { } }
};

// tiny event bus
const Bus = { h: {}, on(n, f) { (this.h[n] = this.h[n] || []).push(f); }, emit(n, a, b, c) { const l = this.h[n]; if (l) for (let i = 0; i < l.length; i++) l[i](a, b, c); } };

// shared mutable game state (filled in by later modules)
const G = {
  state: 'boot',        // boot | title | play | evo | card | ending
  paused: false, time: 0, simTime: 0, timeScale: 1,
  settings: Object.assign({ quality: 'auto', sound: true, fps: false, marks: true, narr: true, narrVol: 0.9 }, Store.get('settings') || {}),
  stats: { deaths: 0, eaten: 0, gens: 0, playSec: 0, earned: 0 },
};
function saveSettings() { Store.set('settings', G.settings); }
