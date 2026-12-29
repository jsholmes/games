// Tools for making real-looking shapes with maths: used by the angler, the rods and the reels.
//  - meshSdf(): turns a "how far am I from the surface?" function into a smooth skin, great for bodies
//  - Build: snaps turned, bent and boxy parts together into one mesh, great for reels and rods
//  - surfMaterial(), clothMaterial(), hairMaterial(): materials that know about cork, carbon, cloth and so on
import * as THREE from '../lib/three.module.min.js';

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- distance shapes ----------
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export function cone(x, y, z, ax, ay, az, bx, by, bz, ra, rb) { // a capsule that can be thicker at one end
  const vx = bx - ax, vy = by - ay, vz = bz - az, px = x - ax, py = y - ay, pz = z - az;
  const t = clamp((px * vx + py * vy + pz * vz) / (vx * vx + vy * vy + vz * vz), 0, 1);
  const dx = px - vx * t, dy = py - vy * t, dz = pz - vz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t);
}
export function ell(x, y, z, cx, cy, cz, rx, ry, rz) {
  x -= cx; y -= cy; z -= cz;
  const ax = x / rx, ay = y / ry, az = z / rz, k0 = Math.sqrt(ax * ax + ay * ay + az * az);
  const bx = ax / rx, by = ay / ry, bz = az / rz, k1 = Math.sqrt(bx * bx + by * by + bz * bz);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
}
export function rbox(x, y, z, cx, cy, cz, hx, hy, hz, r) {
  const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r, qz = Math.abs(z - cz) - hz + r;
  const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
  return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - r;
}

// Evenly spaced grid lines from a to b. fine is an optional function giving the step at a place.
export function grid(a, b, step) {
  const out = [a]; let v = a;
  while (v < b) { v += typeof step === 'function' ? step(v) : step; out.push(v); }
  return out;
}

// Surface nets: one point in every grid box the surface passes through, joined up into a skin.
export function meshSdf(f, xs, ys, zs) {
  const nx = xs.length, ny = ys.length, nz = zs.length, D = new Float32Array(nx * ny * nz), B = 4;
  const id = (i, j, k) => i + nx * (j + ny * k);
  // Skip big empty blocks quickly.
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) {
    const i1 = Math.min(nx - 1, i0 + B - 1), j1 = Math.min(ny - 1, j0 + B - 1), k1 = Math.min(nz - 1, k0 + B - 1);
    const cx = (xs[i0] + xs[i1]) / 2, cy = (ys[j0] + ys[j1]) / 2, cz = (zs[k0] + zs[k1]) / 2;
    const rad = Math.hypot(xs[i1] - xs[i0], ys[j1] - ys[j0], zs[k1] - zs[k0]) / 2, d = f(cx, cy, cz), far = Math.abs(d) > rad * 1.6 + .012;
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) D[id(i, j, k)] = far ? d : f(xs[i], ys[j], zs[k]);
  }
  const cell = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], c = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0;
    for (let q = 0; q < 8; q++) { c[q] = D[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) {
      const t = c[a] / (c[a] - c[b]);
      sx += lerp(a & 1, b & 1, t); sy += lerp(a >> 1 & 1, b >> 1 & 1, t); sz += lerp(a >> 2, b >> 2, t); n++;
    }
    cell[id(i, j, k)] = pos.length / 3;
    pos.push(lerp(xs[i], xs[i + 1], sx / n), lerp(ys[j], ys[j + 1], sy / n), lerp(zs[k], zs[k + 1], sz / n));
  }
  const quad = (a, b, d, e, flip) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (flip) idx.push(a, d, b, a, e, d); else idx.push(a, b, d, a, d, e); };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = D[id(i, j, k)] < 0;
    if (j > 0 && k > 0 && o !== D[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], !o);
    if (i > 0 && k > 0 && o !== D[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], !o);
    if (i > 0 && j > 0 && o !== D[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], !o);
  }
  // Slide every point exactly onto the surface and ask the shape which way is out.
  const N = new Float32Array(pos.length), e = .0012;
  for (let i = 0; i < pos.length; i += 3) for (let s = 0; s < 2; s++) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; N[i] = gx; N[i + 1] = gy; N[i + 2] = gz;
    if (s === 0) { const d = clamp(f(x, y, z), -.004, .004); pos[i] -= gx * d; pos[i + 1] -= gy * d; pos[i + 2] -= gz * d; }
  }
  return { pos, nor: N, idx };
}

// ---------- pictures made with maths ----------
// Noise that repeats without a seam. p is how many bumps fit across.
function tileNoise(seed) {
  const T = new Float32Array(65536), r = rng(seed); for (let i = 0; i < 65536; i++) T[i] = r();
  return (x, y, p) => {
    x *= p; y *= p; const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = ((xi % p) + p) % p, b = ((yi % p) + p) % p, a1 = (a + 1) % p, b1 = (b + 1) % p, o = p * 7919;
    const q = (i, j) => T[(i + j * 257 + o) & 65535];
    return lerp(lerp(q(a, b), q(a1, b), u), lerp(q(a, b1), q(a1, b1), u), v);
  };
}
const N1 = tileNoise(7), N2 = tileNoise(99);
const fbm = (x, y, p, o, n = N1) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * n(x, y, p); t += a; p *= 2; a *= .5; } return s / t; };
function cells(x, y, p, seed = 3) { // distance to the nearest and second nearest random dot
  x *= p; y *= p; const xi = Math.floor(x), yi = Math.floor(y); let a = 9, b = 9, w = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = ((xi + i) % p + p) % p, cy = ((yi + j) % p + p) % p, h = Math.sin(cx * 127.1 + cy * 311.7 + seed) * 43758.5453, g = Math.sin(cx * 269.5 + cy * 183.3 + seed) * 43758.5453;
    const hx = h - Math.floor(h), hy = g - Math.floor(g), d = Math.hypot(xi + i + hx - x, yi + j + hy - y);
    if (d < a) { b = a; a = d; w = hx; } else if (d < b) b = d;
  }
  return [a, b, w];
}

// One stack of little tiling pictures: every hard thing in the game picks a layer from it.
// Red, green and blue tint the colour (.5 = leave it alone), alpha is the bump height.
export const L = { plain: 0, cork: 1, carbon: 2, eva: 3, bark: 4, cane: 5, thread: 6, wound: 7, knurl: 8, brushed: 9, candy: 10, straw: 11, felt: 12, rib: 13, stars: 14, cloth: 15 };
let layerTex = null;
export function layers() {
  if (layerTex) return layerTex;
  const S = 256, n = 16, d = new Uint8Array(S * S * 4 * n);
  const put = (l, fn) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = fn(x / S, y / S), o = (l * S * S + y * S + x) * 4; for (let i = 0; i < 4; i++) d[o + i] = clamp(c[i] * 255, 0, 255); } };
  const g = (v, h = .5) => [v, v, v, h];
  put(L.plain, (u, v) => g(.5 + (fbm(u, v, 8, 3) - .5) * .06, .5));
  put(L.cork, (u, v) => { const [a, b, w] = cells(u, v, 22), [a2, , w2] = cells(u, v, 9, 11), edge = smooth(.0, .16, b - a), pit = w2 > .72 ? smooth(.34, .2, a2 + (N1(u, v, 40) - .5) * .3) : 0, s = .36 + w * .2 + (N2(u, v, 64) - .5) * .08; const k = s * (.8 + .2 * edge) * (1 - pit * .62); return [k * 1.02, k * .98, k * .9, .55 + edge * .2 - pit * .5]; });
  put(L.carbon, (u, v) => { const x = Math.floor(u * 32), y = Math.floor(v * 32), over = ((x + y) & 3) < 2, fu = u * 32 % 1, fv = v * 32 % 1, t = over ? fv : fu, s = Math.sin(t * Math.PI), k = over ? .30 + s * .42 : .22 + s * .16; return [k, k * 1.02, k * 1.06, .4 + s * .2]; });
  put(L.eva, (u, v) => { const a = N1(u, v, 128), b = N2(u, v, 96); return g(.46 + (a - .5) * .16 + (b > .86 ? .1 : 0), .4 + a * .35); });
  put(L.bark, (u, v) => { const w = u + (fbm(u, v, 6, 3) - .5) * .12, r = Math.abs(fbm(w, v * .5, 14, 4, N2) - .5) * 5, k = .3 + clamp(r, 0, 1) * .3 + (N1(u, v, 50) - .5) * .14, li = smooth(.62, .74, fbm(u, v, 5, 4)); return [lerp(k, k * 1.05, li), lerp(k * .94, k * 1.25, li), lerp(k * .84, k * .95, li), clamp(r, 0, 1) * .8]; });
  put(L.cane, (u, v) => { const f = N1(u, v * .25, 128) * .5 + N2(u, v * .5, 64) * .5, m = fbm(u, v, 4, 3); const k = .42 + (f - .5) * .2 + (m - .5) * .22; return [k * 1.02, k * .98, k * .85, .5 + (f - .5) * .4]; });
  put(L.thread, (u, v) => { const t = Math.abs(((v * 24) % 1) - .5) * 2, s = Math.sqrt(1 - t * t * .96); return g(.3 + s * .24 + (N1(u, v, 100) - .5) * .06, s * .8); });
  put(L.wound, (u, v) => { const a = v * 26 + u * 1, b = v * 26 - u * 1, t = Math.abs((a % 1 + 1) % 1 - .5) * 2, s = Math.sqrt(1 - t * t * .95), q = Math.sin(b * Math.PI) * .5 + .5; return g(.28 + s * .24 + q * .05 + (N1(u, v, 30) - .5) * .1, s * .8); });
  put(L.knurl, (u, v) => { const a = Math.abs(((u + v) * 20) % 1 - .5) * 2, b = Math.abs((((u - v) * 20) % 1 + 1) % 1 - .5) * 2, h = Math.min(1 - a * .9, 1 - b * .9); return g(.36 + h * .3, h); });
  put(L.brushed, (u, v) => { const s = N1(u * .125, v, 128) * .6 + N2(u * .0625, v, 128) * .4; return g(.5 + (s - .5) * .16, .5 + (s - .5) * .35); });
  put(L.candy, (u, v) => { const t = ((u + v * 2) % 1 + 1) % 1, r = smooth(.0, .02, t) * smooth(.5, .48, t), th = smooth(.68, .69, t) * smooth(.74, .73, t), k = Math.max(r, th); return [lerp(.5, .46, k), lerp(.49, .03, k), lerp(.48, .06, k), .5]; });
  put(L.straw, (u, v) => { const n2 = 20, x = Math.floor(u * n2), y = Math.floor(v * n2), o = (x + y) & 1, fu = u * n2 % 1, fv = v * n2 % 1, a = o ? fu : fv, b = o ? fv : fu, s = Math.sin(b * Math.PI), e = Math.sin(a * Math.PI), h = Math.pow(s, .5) * (.5 + .5 * e), t = N1(u, v, 90), w = Math.sin(x * 12.9 + y * 78.2) * .5 + .5; const k = .2 + h * .28 + (t - .5) * .1 + w * .06; return [k * 1.02, k * .97, k * .82, h]; });
  put(L.felt, (u, v) => { const k = .47 + (fbm(u, v, 30, 3) - .5) * .22 + (N2(u, v, 8) - .5) * .08; return g(k, fbm(u, v, 60, 2)); });
  put(L.rib, (u, v) => { const x = u * 12 % 1, y = (v * 24 + Math.abs(x - .5) * 1.1) % 1, rib = Math.pow(Math.sin(x * Math.PI), .6), st = Math.sin(y * Math.PI); return g(.2 + rib * .24 + st * .08 + (N1(u, v, 100) - .5) * .06, rib * .75 + st * .2); });
  put(L.stars, (u, v) => { const [a, , w] = cells(u, v, 9, 21), s = w > .55 ? smooth(.14, .05, a) : 0, t = fbm(u, v, 4, 4); return [.42 + t * .16 + s, .38 + t * .16 + s * .9, .45 + t * .2 + s * .5, .5]; });
  put(L.cloth, (u, v) => { const x = u * 64, y = v * 64, o = (Math.floor(x) + Math.floor(y)) & 1, s = Math.sin((o ? y % 1 : x % 1) * Math.PI); return g(.4 + s * .13 + (fbm(u, v, 6, 3) - .5) * .12, s * .7); });
  const t = new THREE.DataArrayTexture(d, S, S, n);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return (layerTex = t);
}
// Slopes of a height picture, for cloth and skin: red and green are the slopes, blue is the height.
function slopeTex(S, fn, k) {
  const h = new Float32Array(S * S), d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) h[y * S + x] = fn(x / S, y / S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const o = (y * S + x) * 4, dx = h[y * S + (x + 1) % S] - h[y * S + (x + S - 1) % S], dy = h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x];
    d[o] = clamp(128 + dx * k, 0, 255); d[o + 1] = clamp(128 + dy * k, 0, 255); d[o + 2] = clamp(h[y * S + x] * 255, 0, 255); d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
const texCache = {};
const once = (k, fn) => texCache[k] || (texCache[k] = fn());
const ridge = (v) => { const a = 1 - Math.abs(v * 2 - 1); return a * a; };
export const weaveTex = () => once('weave', () => slopeTex(256, (u, v) => { const x = u * 48, y = v * 48, t = (Math.floor(x) + Math.floor(y)) % 3; return .35 + .5 * Math.sin((t ? y % 1 : x % 1) * Math.PI) * (.8 + .4 * N1(u, v, 90)); }, 230));
export const creaseTex = () => once('crease', () => slopeTex(512, (u, v) => {
  // Soft cloth creases: long thin ridges, pushed about so no two are the same.
  const wx = (fbm(u, v, 3, 3) - .5) * .34, wy = (fbm(u, v, 3, 3, N2) - .5) * .34;
  return .55 * Math.pow(ridge(fbm(u + wx, v + wy, 4, 2)), 2) + .3 * Math.pow(ridge(fbm(u + wy, v - wx, 7, 2, N2)), 2) + .15 * fbm(u, v, 5, 3);
}, 1500));
export const poreTex = () => once('pore', () => slopeTex(256, (u, v) => { const [a, b] = cells(u, v, 40); return .5 * smooth(0, .3, b - a) + .3 * fbm(u, v, 12, 3) + .2 * N1(u, v, 120); }, 200));

// ---------- materials ----------
const HARD_V = 'attribute vec4 aSurf; attribute vec2 aUv; varying vec4 vSurf; varying vec2 vUvS; flat varying float vLay;\n';
// One material for all hard things. Every point says how shiny (x), how metallic (y), which layer (z) and how bumpy (w) it is.
export function surfMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 1, metalness: 1 }, o));
  m.onBeforeCompile = (s) => {
    s.uniforms.uLayers = { value: layers() };
    s.vertexShader = HARD_V + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSurf = aSurf; vUvS = aUv; vLay = aSurf.z;');
    s.fragmentShader = 'precision highp sampler2DArray; uniform sampler2DArray uLayers; varying vec4 vSurf; varying vec2 vUvS; flat varying float vLay;\n' + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n vec4 lay = texture(uLayers, vec3(vUvS, vLay)); diffuseColor.rgb *= lay.rgb * 2.0;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * clamp(vSurf.x, 0.04, 1.0);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * vSurf.y;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (vSurf.w > 0.0) {
          vec2 hd = vec2(texture(uLayers, vec3(vUvS + dFdx(vUvS), vLay)).a - lay.a, texture(uLayers, vec3(vUvS + dFdy(vUvS), vLay)).a - lay.a) * vSurf.w * 0.001;
          vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
          float det = dot(px, r1) * faceDirection;
          normal = normalize(abs(det) * normal - sign(det) * (hd.x * r1 + hd.y * r2));
        }`);
  };
  m.customProgramCacheKey = () => 'surf';
  return m;
}
// Cloth and skin: the fine pattern is laid on from three sides, so no seams and no stretching.
export function clothMaterial(o = {}, c = {}) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .92, metalness: 0 }, o));
  const u = m.userData.u = { uA: { value: c.fine || weaveTex() }, uB: { value: c.big || creaseTex() }, uK: { value: new THREE.Vector4(c.fineScale || 9, c.fineBump ?? .35, c.bigScale || 1.7, c.bigBump ?? .5) }, uSheen: { value: new THREE.Vector4(...(c.sheen || [1, 1, 1, .12])) }, uSoft: { value: c.soft || 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'varying vec3 vRest, vRestN; varying mat3 vRN;\n' + s.vertexShader.replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
      vRest = position; vRestN = normal;
      #ifdef USE_SKINNING
        vRN = normalMatrix * mat3(skinMatrix);
      #else
        vRN = normalMatrix;
      #endif`);
    s.fragmentShader = `uniform sampler2D uA, uB; uniform vec4 uK, uSheen; uniform float uSoft; varying vec3 vRest, vRestN; varying mat3 vRN;
      vec3 triSlope(sampler2D t, vec3 p, vec3 w, out float h) {
        vec3 a = texture2D(t, p.zy).rgb, b = texture2D(t, p.xz + 0.37).rgb, c = texture2D(t, p.xy + 0.71).rgb; h = a.b * w.x + b.b * w.y + c.b * w.z;
        a.rg -= 0.502; b.rg -= 0.502; c.rg -= 0.502;
        return vec3(0.0, a.g, a.r) * w.x + vec3(b.r, 0.0, b.g) * w.y + vec3(c.r, c.g, 0.0) * w.z;
      }\n` + s.fragmentShader
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 tw = pow(abs(normalize(vRestN)), vec3(5.0)); tw /= tw.x + tw.y + tw.z; float h1, h2;
        vec3 sl = triSlope(uA, vRest * uK.x, tw, h1) * uK.y + triSlope(uB, vRest * uK.z, tw, h2) * uK.w;
        normal = normalize(normal - vRN * sl * 2.0 * faceDirection);
        diffuseColor.rgb *= mix(1.0, 0.78 + 0.5 * h1, min(1.0, uK.y * 1.5)) * mix(1.0, 0.86 + 0.42 * h2, min(1.0, uK.w));`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        #if NUM_DIR_LIGHTS > 0
        { // Light soaks a little way into skin and cloth, so the edge of the shadow is soft.
          float nl = dot(normal, directionalLights[0].direction); float w = max(0.0, (nl + uSoft) / (1.0 + uSoft)) - max(0.0, nl);
          reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * uSheen.rgb * w * uSoft * RECIPROCAL_PI * 1.6;
        }
        #endif`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(1.28, 0.98, 0.84), min(1.0, uSoft * 2.5));\n reflectedLight.indirectDiffuse += reflectedLight.indirectDiffuse * uSheen.rgb * uSheen.a * 4.0 * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);');
  };
  m.customProgramCacheKey = () => 'cloth';
  return m;
}
// Hair: a picture of strands, and the two bright bands real hair has when light slides along it.
export const strandTex = () => once('strand', () => {
  const W = 256, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), im = g.createImageData(W, H), r = rng(5), tone = new Float32Array(W), len = new Float32Array(W);
  for (let x = 0; x < W; x++) { tone[x] = .5 + (N1(x / W, .3, 64) - .5) * .55 + (r() - .5) * .35 + (N2(x / W, .1, 12) - .5) * .35; len[x] = .72 + .28 * N1(x / W, .7, 40) - (r() < .3 ? r() * .3 : 0); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = y / H, sx = (x + Math.sin(v * 5 + x * .05) * 3 + W) % W, a = Math.floor(sx), t = clamp(tone[a] + (N1(x / W, v, 32) - .5) * .12, .08, 1), u = x / W, edge = Math.min(u, 1 - u) * 2;
    const al = v < .1 || v < len[a] && edge > (1 - tone[(a * 7) % W]) * .42 * v ? 1 : 0, o = (y * W + x) * 4;
    im.data[o] = im.data[o + 1] = im.data[o + 2] = t * 255; im.data[o + 3] = al * 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; t.flipY = false; return t;
});
export function hairMaterial(o = {}) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .55, metalness: 0, map: strandTex(), alphaTest: .22, alphaToCoverage: true, side: THREE.DoubleSide }, o));
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'attribute vec3 aT; varying vec3 vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = normalize(normalMatrix * aT);');
    s.fragmentShader = 'varying vec3 vT;\n' + s.fragmentShader
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n vec3 side2 = normalize(cross(normal, vT)); float st = texture2D(map, vMapUv * vec2(1.0, 0.3)).r - 0.5; normal = normalize(normal * (faceDirection) + side2 * st * 1.1);')
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        #if NUM_DIR_LIGHTS > 0
        { vec3 V = normalize(vViewPosition), Ld = directionalLights[0].direction, Hh = normalize(V + Ld), T1 = normalize(vT + normal * (0.12 + st * 0.25)), T2 = normalize(vT + normal * (-0.18 + st * 0.3));
          float a1 = dot(T1, Hh), a2 = dot(T2, Hh), lit = smoothstep(-0.3, 0.5, dot(normal, Ld));
          float k1 = pow(max(0.0, 1.0 - a1 * a1), 90.0), k2 = pow(max(0.0, 1.0 - a2 * a2), 22.0);
          reflectedLight.directSpecular += directionalLights[0].color * lit * (k1 * 0.045 + k2 * diffuseColor.rgb * 0.16); }
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= vec3(1.22, 1.0, 0.82);');
  };
  m.customProgramCacheKey = () => 'hair';
  return m;
}

// ---------- Build: many parts, one mesh ----------
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3(), _c = new THREE.Color(), _m = new THREE.Matrix4();
const I4 = new THREE.Matrix4();
// A finish: colour, roughness, metalness, layer, bump, and how many times the layer repeats (around, per metre along).
export const fin = (col, rough = .5, metal = 0, layer = 0, bump = 0, ru = 1, rv = 10) => ({ col, rough, metal, layer, bump, ru, rv });
export class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; this.u = []; this.i = []; this.w = null; this.m = I4; }
  get tris() { return this.i.length / 3; }
  at(m) { this.m = m || I4; return this; } // where the next parts go
  vert(x, y, z, nx, ny, nz, u, v, f, tint) {
    _v.set(x, y, z).applyMatrix4(this.m); _n.set(nx, ny, nz).applyMatrix3(_nm.getNormalMatrix(this.m)).normalize();
    this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z); _c.set(tint || f.col); this.c.push(_c.r, _c.g, _c.b);
    this.s.push(f.rough, f.metal, f.layer, f.bump); this.u.push(u, v);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) { if (this.m.determinant() < 0) this.i.push(a, c, b); else this.i.push(a, b, c); }
  // Turned on a lathe round the Y axis. pts = [[radius, y], ...]. Corners sharper than about 35 degrees stay crisp.
  // A third number in a point changes the finish from there on: [r, y, finish].
  lathe(pts, f, seg = 16, a0 = 0, a1 = Math.PI * 2, shape) {
    const P = pts, dir = []; let fi = f, len = 0;
    for (let i = 0; i < P.length - 1; i++) { const dx = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1], l = Math.hypot(dx, dy) || 1; dir.push([dy / l, -dx / l]); }
    const ring = (r, y, nr, ny, fv, v) => { const s = this.p.length / 3; for (let k = 0; k <= seg; k++) { const a = a0 + (a1 - a0) * k / seg, c = Math.cos(a), q = Math.sin(a), sc = shape ? shape(a, y) : 1; this.vert(c * r * sc, y, q * r * sc, c * nr, ny, q * nr, k / seg * fv.ru, v * fv.rv, fv); } return s; };
    let prev = -1;
    for (let i = 0; i < P.length - 1; i++) {
      if (P[i][2]) { fi = P[i][2]; prev = -1; }
      const d = dir[i], dn = dir[i + 1], dl = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
      if (dl < 1e-7) continue;
      if (prev < 0) prev = ring(P[i][0], P[i][1], d[0], d[1], fi, len);
      const soft = dn && !P[i + 1][2] && d[0] * dn[0] + d[1] * dn[1] > .8; let nr = d[0], ny = d[1];
      if (soft) { nr += dn[0]; ny += dn[1]; const l = Math.hypot(nr, ny); nr /= l; ny /= l; }
      len += dl;
      const cur = ring(P[i + 1][0], P[i + 1][1], nr, ny, fi, len);
      for (let k = 0; k < seg; k++) { const a = prev + k, b = cur + k; if (P[i][0] > 1e-6) this.tri(a, b, a + 1); if (P[i + 1][0] > 1e-6) this.tri(a + 1, b, b + 1); }
      prev = soft ? cur : -1;
    }
    return this;
  }
  // A bent rod or wire through points. r is a number or a function of 0..1. flat squashes it into a strap.
  tube(pts, r, f, seg = 8, { closed = false, flat = 1, up = null, caps = true } = {}) {
    const n = pts.length, V = pts.map((q) => (q.isVector3 ? q : new THREE.Vector3(...q))), T = new THREE.Vector3(), A = new THREE.Vector3(), Bn = new THREE.Vector3(), start = []; let len = 0;
    for (let i = 0; i < n; i++) {
      const a = V[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = V[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]; T.subVectors(b, a).normalize();
      if (i === 0) { if (up) A.set(...up); else A.set(Math.abs(T.y) > .9 ? 1 : 0, Math.abs(T.y) > .9 ? 0 : 1, 0); }
      A.addScaledVector(T, -A.dot(T)).normalize(); Bn.crossVectors(T, A); if (i) len += V[i].distanceTo(V[i - 1]);
      const R = typeof r === 'function' ? r(i / (n - 1)) : r, s = this.p.length / 3; start.push(s);
      for (let k = 0; k <= seg; k++) { const an = k / seg * Math.PI * 2, c = Math.cos(an), q = Math.sin(an) * flat; const nx = A.x * c + Bn.x * Math.sin(an) / flat, ny = A.y * c + Bn.y * Math.sin(an) / flat, nz = A.z * c + Bn.z * Math.sin(an) / flat; this.vert(V[i].x + (A.x * c + Bn.x * q) * R, V[i].y + (A.y * c + Bn.y * q) * R, V[i].z + (A.z * c + Bn.z * q) * R, nx, ny, nz, k / seg * f.ru, len * f.rv, f); }
    }
    for (let i = 0; i < (closed ? n : n - 1); i++) { const a = start[i], b = start[(i + 1) % n]; for (let k = 0; k < seg; k++) { this.tri(a + k, a + k + 1, b + k); this.tri(a + k + 1, b + k + 1, b + k); } }
    if (!closed && caps) for (const e of [0, 1]) { const i = e ? n - 1 : 0, q = V[i]; T.subVectors(V[e ? n - 1 : 1], V[e ? n - 2 : 0]).multiplyScalar(e ? 1 : -1).normalize(); const m = this.vert(q.x, q.y, q.z, T.x, T.y, T.z, 0, 0, f), s = this.p.length / 3; for (let k = 0; k <= seg; k++) { const o = (start[i] + k) * 3; this.p.push(this.p[o], this.p[o + 1], this.p[o + 2]); const mm = m * 3; this.n.push(this.n[mm], this.n[mm + 1], this.n[mm + 2]); this.c.push(this.c[mm], this.c[mm + 1], this.c[mm + 2]); this.s.push(f.rough, f.metal, f.layer, f.bump); this.u.push(0, 0); } for (let k = 0; k < seg; k++) e ? this.tri(m, s + k, s + k + 1) : this.tri(m, s + k + 1, s + k); }
    return this;
  }
  ring(R, r, f, seg = 20, side = 6) { const q = []; for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; q.push([Math.cos(a) * R, 0, Math.sin(a) * R]); } return this.tube(q, r, f, side, { closed: true, up: [0, 1, 0] }); }
  ball(r, f, seg = 14, sy = 1) { const q = [], n = Math.max(4, Math.round(seg / 2)); for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; q.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r * sy]); } return this.lathe(q, f, seg); }
  rod(r0, r1, y0, y1, f, seg = 12, bev = .0006) { return this.lathe([[0, y0], [Math.max(0, r0 - bev), y0], [r0, y0 + bev], [r1, y1 - bev], [Math.max(0, r1 - bev), y1], [0, y1]], f, seg); }
  // A flat plate cut to an outline ([x, y] points going round), with softened edges.
  plate(out, th, f, bev = .0008, back = true) {
    const n = out.length, sh = THREE.ShapeUtils, C = out.map((q) => new THREE.Vector2(q[0], q[1])); if (sh.isClockWise(C)) { C.reverse(); }
    const faces = sh.triangulateShape(C, []), nor = C.map((q, i) => { const a = C[(i - 1 + n) % n], b = C[(i + 1) % n]; return new THREE.Vector2(b.y - a.y, a.x - b.x).normalize(); }), h = th / 2;
    for (const s of back ? [1, -1] : [1]) { const o = this.p.length / 3; C.forEach((q, i) => this.vert(q.x - nor[i].x * bev, q.y - nor[i].y * bev, s * h, 0, 0, s, q.x * f.rv, q.y * f.rv, f)); for (const t of faces) s > 0 ? this.tri(o + t[0], o + t[1], o + t[2]) : this.tri(o + t[0], o + t[2], o + t[1]); }
    const rows = [[-bev, h, .7], [0, h - bev, .3], [0, -h + bev, -.3], [-bev, -h, -.7]], o = this.p.length / 3;
    for (const [b, z, nz] of rows) for (let i = 0; i <= n; i++) { const q = C[i % n], m = nor[i % n]; this.vert(q.x + m.x * b, q.y + m.y * b, z, m.x, m.y, nz, i / n * f.ru, z * f.rv, f); }
    for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const a = o + r * (n + 1) + i, b = a + n + 1; this.tri(a, b, a + 1); this.tri(a + 1, b, b + 1); }
    return this;
  }
  box(w, h, d, f, r = .002) { // a box with rounded sides
    const o = [], x = w / 2 - r, y = h / 2 - r; for (let c = 0; c < 4; c++) for (let k = 0; k <= 3; k++) { const a = (c + k / 3) * Math.PI / 2, sx = c === 0 || c === 3 ? 1 : -1, sy = c < 2 ? 1 : -1; o.push([sx * x + Math.cos(a) * r, sy * y + Math.sin(a) * r]); }
    return this.plate(o, d, f, Math.min(r * .5, d * .3));
  }
  // A sheet made from a function (u,v 0..1) -> [x,y,z]. Good for hats, hair and leaves.
  sheet(nu, nv, fn, f, tint, both = false) {
    const o = this.p.length / 3, P = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(new THREE.Vector3(...fn(i / nu, j / nv)));
    const at = (i, j) => P[clamp(j, 0, nv) * (nu + 1) + clamp(i, 0, nu)], wrap = P[0].distanceTo(P[nu]) < 1e-5 && P[(nu + 1) * (nv >> 1)].distanceTo(P[(nu + 1) * (nv >> 1) + nu]) < 1e-5, a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const w = wrap && (i === 0 || i === nu); a.subVectors(w ? at(1, j) : at(i + 1, j), w ? at(nu - 1, j) : at(i - 1, j)); b.subVectors(at(i, j + 1), at(i, j - 1));
      if (a.lengthSq() < 1e-12) a.subVectors(at(i + 1, clamp(j, 1, nv - 1)), at(i - 1, clamp(j, 1, nv - 1)));
      a.cross(b); if (a.lengthSq() < 1e-16) a.set(0, 1, 0); a.normalize(); const q = at(i, j); this.vert(q.x, q.y, q.z, a.x, a.y, a.z, i / nu * f.ru, j / nv * f.rv, f, tint && tint(i / nu, j / nv));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = o + j * (nu + 1) + i, r = q + nu + 1; this.tri(q, q + 1, r); this.tri(q + 1, r + 1, r); }
    if (both) { const c = this.p.length / 3; for (let k = o; k < c; k++) { for (const [arr, n] of [[this.p, 3], [this.c, 3], [this.s, 4], [this.u, 2]]) for (let q = 0; q < n; q++) arr.push(arr[k * n + q]); for (let q = 0; q < 3; q++) this.n.push(-this.n[k * 3 + q]); } const e = this.i.length; for (let k = e - nu * nv * 6; k < e; k += 3) this.i.push(this.i[k] + c - o, this.i[k + 2] + c - o, this.i[k + 1] + c - o); }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('color', F(this.c, 3)); g.setAttribute('aSurf', F(this.s, 4)); g.setAttribute('aUv', F(this.u, 2));
    g.setIndex(this.i); return g;
  }
}
// Handy: a matrix from a place, a turn (in radians) and a size.
export function M4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)); }
// A matrix that points the Y axis along a direction.
export function aim(x, y, z, dx, dy, dz) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize()), new THREE.Vector3(1, 1, 1)); }
export const mul = (...a) => a.reduce((x, y) => new THREE.Matrix4().multiplyMatrices(x, y));
