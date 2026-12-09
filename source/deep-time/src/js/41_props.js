// ---------- scenery: procedural instanced props, sized in "ref" units ----------
const PROPS = {};
const dirN = (x, y, z, f, seed) => fbm(x * f + 7.3, y * f + z * f * 1.7 + 3.1, seed, 3);
function lumpy(b, c, r, sc, colFn, lat, lon, amp, f, seed) { return b.ball(c, (nx, ny, nz) => r * (1 - amp + 2 * amp * dirN(nx, ny, nz, f, seed)), sc, colFn, lat, lon); }

PROPS.rock = { r: 0.9, shadow: true,
  geo: () => { const b = new GB(); lumpy(b, [0, 0.25, 0], 1, [1, 0.62, 0.85], (nx, ny, nz) => { const k = 0.55 + 0.6 * dirN(nx, ny, nz, 2.3, 4) + 0.15 * ny; return [0.62 * k, 0.59 * k, 0.53 * k]; }, 9, 16, 0.22, 1.6, 12); return b.build(true); },
  mat: () => litMat({ vcol: true, normalMap: Tex.nRock, nScale: 1.2, rough: 0.9 }) };
PROPS.pebbles = { r: 0,
  geo: () => { const b = new GB(); let rg = mulberry(5); for (let i = 0; i < 7; i++) { const a = rg() * TAU, d = rg() * 1.1, s = 0.04 + rg() * rg() * 0.16, k = 0.45 + rg() * 0.6, w = rg() * 0.12; lumpy(b, [Math.cos(a) * d, s * 0.2, Math.sin(a) * d], s, [1, 0.5, 0.7 + rg() * 0.5], [(0.68 + w) * k, 0.63 * k, (0.55 - w) * k], 4, 7, 0.18, 2.5, i); } return b.build(true); },
  mat: () => litMat({ vcol: true, normalMap: Tex.nRock, rough: 0.85 }) };
PROPS.stromatolite = { r: 1.0, shadow: true,
  geo: () => { const b = new GB(); const dome = (x, z, r, h) => b.ball([x, 0, z], (nx, ny, nz) => r * (0.9 + 0.2 * dirN(nx, ny, nz, 1.4, 31)), [1, h, 1], (nx, ny, nz) => { const lam = 0.78 + 0.22 * Math.sin(ny * 26 + nx * 2), k = lam * (0.7 + 0.3 * ny); return mix3([0.7 * k, 0.66 * k, 0.56 * k], [0.36, 0.48, 0.26], smooth(0.5, 0.95, ny) * 0.75); }, 9, 18);
    dome(0, 0, 1, 0.75); dome(0.85, 0.3, 0.62, 0.8); dome(-0.5, 0.75, 0.5, 0.7); return b.build(true); },
  mat: () => litMat({ vcol: true, normalMap: Tex.nRock, nScale: 0.8, rough: 0.8 }) };
PROPS.sponge = { r: 0.35, shadow: true,
  geo: () => { const b = new GB(); const tube = (x, z, h, w, lean) => { const pts = [], rad = []; for (let i = 0; i <= 6; i++) { const s = i / 6; pts.push([x + lean * s * s, s * h, z + lean * 0.4 * s]); rad.push(w * (0.35 + 0.65 * Math.pow(s, 0.7))); }
      b.tube(pts, rad, 9, u => { const k = 0.75 + 0.25 * u; return [0.88 * k, 0.74 * k, 0.46 * k]; }); b.ball([pts[6][0], h * 0.97, pts[6][2]], w * 0.8, [1, 0.25, 1], [0.42, 0.3, 0.16], 3, 9); };
    tube(0, 0, 1.0, 0.3, 0.12); tube(0.34, 0.2, 0.7, 0.22, 0.2); tube(-0.26, 0.28, 0.5, 0.18, -0.15); return b.build(true); },
  mat: () => litMat({ vcol: true, normalMap: Tex.nSkin, nScale: 0.5, rough: 0.8, sway: 0.02 }) };
PROPS.algae = { r: 0, noRecv: true,
  geo: () => { const b = new GB(), rg = mulberry(9); for (let i = 0; i < 16; i++) { const a = rg() * TAU, l = 0.35 + rg() * 0.55, lean = 0.25 + rg() * 0.4, w = 0.025 + rg() * 0.03, dx = Math.cos(a), dz = Math.sin(a), g = 0.6 + rg() * 0.5, red = rg() < 0.3 ? 1 : 0;
      const base = [], tip = []; for (let k = 0; k <= 4; k++) { const s = k / 4, x = dx * lean * s * s, z = dz * lean * s * s, y = l * s, ww = w * (1 - 0.7 * s * s); base.push([x - dz * ww, y, z + dx * ww]); tip.push([x + dz * ww, y, z - dx * ww]); }
      b.fin(base, tip, red ? { c0: [0.4 * g, 0.2 * g, 0.16 * g], c1: [0.62 * g, 0.34 * g, 0.24 * g], rows: 2 } : { c0: [0.22 * g, 0.36 * g, 0.14 * g], c1: [0.4 * g, 0.52 * g, 0.2 * g], rows: 2 }); } return b.build(true); },
  mat: () => litMat({ vcol: true, rough: 0.6, sway: 0.1, side: THREE.DoubleSide }) };
