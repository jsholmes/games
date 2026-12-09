// ---------- scenery, part B: reef builders, shore and forest plants ----------
const bandK = (v, n) => 0.8 + 0.2 * Math.sin(v * n);
PROPS.crinoid = { r: 0.12, shadow: true, noRecv: true,      // sea lily: stalk and a feathery crown of arms
  geo: (pd) => { const b = new GB(), c = pd.col || [0.82, 0.55, 0.4], st = [0.75, 0.7, 0.6];
    b.tube([[0, 0, 0], [0.05, 0.5, 0], [0.0, 1.0, 0.04], [0.06, 1.5, 0]], [0.035, 0.03, 0.028, 0.04], 5, u => mul3(st, Math.abs((u * 14) % 1 - 0.5) > 0.38 ? 0.7 : 1));
    b.ball([0.06, 1.55, 0], 0.1, [1, 0.9, 1], mul3(c, 0.8), 4, 7);
    for (let i = 0; i < 10; i++) { const a = TAU * i / 10, dx = Math.cos(a), dz = Math.sin(a), L = 0.62; const base = [], tip = [];
      for (let k = 0; k <= 5; k++) { const u = k / 5, r = 0.06 + L * Math.sin(u * 1.5) * 0.75, y = 1.58 + L * (u * 0.95 - 0.35 * u * u); const px = 0.06 + dx * r, pz = dz * r, w = 0.085 * (1 - u * 0.7); base.push([px - dz * w, y, pz + dx * w]); tip.push([px + dz * w, y, pz - dx * w]); }
      b.fin(base, tip, { c0: mul3(c, 0.85), c1: c, rows: 2 }); }
    return b.build(true); },
  mat: () => litMat({ vcol: true, rough: 0.6, sway: 0.035, swayF: 0.9, side: THREE.DoubleSide }) };
PROPS.brachiopods = { r: 0,
  geo: (pd) => { const b = new GB(), rg = mulberry(21), c = pd.col || [0.8, 0.74, 0.62]; for (let i = 0; i < 9; i++) { const a = rg() * TAU, d = rg() * 1.0, s = 0.1 + rg() * 0.12, k = 0.75 + rg() * 0.3, rot = rg() * TAU;
      b.ball([Math.cos(a) * d, s * 0.3, Math.sin(a) * d], s, [1.15, 0.55, 1], (nx, ny, nz) => mul3(c, k * (0.82 + 0.18 * Math.sin(Math.atan2(nz * Math.cos(rot) - nx * Math.sin(rot), ny + 1.2) * 22))), 5, 10); } return b.build(true); },
  mat: () => litMat({ vcol: true, normalMap: Tex.nRock, nScale: 0.5, rough: 0.55 }) };
PROPS.horncoral = { r: 0.2, shadow: true,
  geo: (pd) => { const b = new GB(), c = pd.col || [0.78, 0.62, 0.45];
    const horn = (x, z, h, w, lean) => { const pts = [], rad = []; for (let i = 0; i <= 5; i++) { const s = i / 5; pts.push([x + lean * s * s, s * h, z]); rad.push(w * (0.2 + 0.8 * Math.pow(s, 0.8))); }
      b.tube(pts, rad, 10, u => mul3(c, bandK(u, 40) * (0.7 + 0.3 * u))); const T = pts[5];
      for (let i = 0; i < 12; i++) { const a = TAU * i / 12; b.cone([T[0] + Math.cos(a) * w * 0.75, h * 0.98, T[2] + Math.sin(a) * w * 0.75], [T[0] + Math.cos(a) * w * 1.25, h * 1.12, T[2] + Math.sin(a) * w * 1.25], w * 0.12, [0.9, 0.5, 0.55], 3); }
      b.ball([T[0], h * 0.96, T[2]], w * 0.8, [1, 0.2, 1], [0.5, 0.25, 0.3], 3, 8); };
    horn(0, 0, 0.7, 0.26, 0.2); horn(0.4, 0.25, 0.45, 0.18, -0.12); return b.build(true); },
  mat: () => litMat({ vcol: true, normalMap: Tex.nCoral, nScale: 0.6, rough: 0.7, sway: 0.0 }) };
PROPS.tabulate = { r: 0.95, shadow: true,      // honeycomb coral heads and stromatoporoid mounds
  geo: (pd) => { const b = new GB(), c = pd.col || [0.8, 0.72, 0.5], c2 = pd.col2 || [0.6, 0.5, 0.36];
    const head = (x, z, r, h, sd) => b.ball([x, 0, z], (nx, ny, nz) => r * (0.82 + 0.3 * dirN(nx, ny, nz, 2.2, sd)), [1, h, 1], (nx, ny, nz) => { const k = 0.65 + 0.5 * dirN(nx, ny, nz, 5, sd + 3); return mix3(mul3(c2, k), mul3(c, k), smooth(0.1, 0.8, ny)); }, 9, 18);
    head(0, 0, 1, 0.7, 5); head(0.8, 0.45, 0.6, 0.8, 9); head(-0.6, 0.6, 0.5, 0.65, 13); head(0.1, -0.75, 0.55, 0.6, 17); return b.build(true); },
  mat: (pd) => litMat({ vcol: true, normalMap: pd && pd.smooth ? Tex.nRock : Tex.nCoral, nScale: 1.3, rough: 0.75 }) };
PROPS.bryozoan = { r: 0.15,
  geo: (pd) => { const b = new GB(), rg = mulberry(33), c = pd.col || [0.72, 0.6, 0.72]; const twig = (p, dir, len, r, depth) => { const e = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len]; b.tube([p, e], [r, r * 0.7], 4, mul3(c, 0.7 + 0.3 * depth / 3));
      if (depth < 3) for (let k = 0; k < 2; k++) { const a = rg() * TAU, sp = 0.6; twig(e, [dir[0] + Math.cos(a) * sp, dir[1] + 0.1, dir[2] + Math.sin(a) * sp].map(v => v / 1.25), len * 0.72, r * 0.7, depth + 1); } };
    for (let i = 0; i < 3; i++) { const a = rg() * TAU; twig([Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1], [Math.cos(a) * 0.35, 0.9, Math.sin(a) * 0.35], 0.32, 0.035, 0); } return b.build(true); },
  mat: () => litMat({ vcol: true, rough: 0.7, sway: 0.03 }) };
PROPS.log = { r: 0.5, shadow: true, sink: 0.12,
  geo: (pd) => { const b = new GB(), c = pd.col || [0.46, 0.36, 0.26]; const pts = [], rad = []; for (let i = 0; i <= 8; i++) { const s = i / 8; pts.push([(s - 0.5) * 3.6, 0.28 + 0.05 * Math.sin(s * 5), 0.15 * Math.sin(s * 3)]); rad.push(0.36 - 0.1 * s + (i === 0 || i === 8 ? -0.05 : 0)); }
    b.tube(pts, rad, 10, u => mul3(c, 0.75 + 0.35 * fbm(u * 9, 1, 3, 2))); b.ball(pts[0], rad[0], [0.2, 1, 1], mul3(c, 1.5), 4, 10); b.ball(pts[8], rad[8], [0.2, 1, 1], mul3(c, 1.5), 4, 10);
    b.tube([[0.6, 0.3, 0], [0.9, 0.75, 0.3], [1.0, 1.0, 0.6]], [0.09, 0.06, 0.02], 5, mul3(c, 0.8)); return b.build(true); },
  mat: () => litMat({ vcol: true, normalMap: Tex.nBark, nScale: 1.2, rough: 0.85 }) };
PROPS.stump = { r: 0.75, shadow: true, sink: 0.05,      // hollow scale-tree stump
  geo: (pd) => { const b = new GB(), c = pd.col || [0.36, 0.3, 0.24]; const pts = [], rad = []; for (let i = 0; i <= 6; i++) { const s = i / 6; pts.push([0, s * 1.3, 0]); rad.push(0.7 + 0.45 * Math.pow(1 - s, 3)); }
    b.tube(pts, rad, 14, u => mul3(c, 0.7 + 0.4 * u)); const first = b.n;
    for (let j = 0; j <= 14; j++) { const a = TAU * j / 14, jag = 1.3 + 0.18 * Math.sin(j * 2.6); b.v(Math.cos(a) * 0.7, jag, Math.sin(a) * 0.7, j / 14, 0, mul3(c, 1.2)); b.v(Math.cos(a) * 0.5, 0.25, Math.sin(a) * 0.5, j / 14, 1, [0.03, 0.025, 0.02]); }
    for (let j = 0; j < 14; j++) { const a = first + j * 2; b.quad(a, a + 2, a + 3, a + 1); }
    b.ball([0, 0.25, 0], 0.5, [1, 0.1, 1], [0.03, 0.025, 0.02], 3, 12);
    for (let i = 0; i < 5; i++) { const a = TAU * i / 5 + 0.3; b.tube([[Math.cos(a) * 0.9, 0.25, Math.sin(a) * 0.9], [Math.cos(a) * 1.6, 0.08, Math.sin(a) * 1.6], [Math.cos(a + 0.2) * 2.3, -0.05, Math.sin(a + 0.2) * 2.3]], [0.24, 0.15, 0.04], 6, mul3(c, 0.85)); }
    return b.build(true); },
  mat: () => litMat({ vcol: true, normalMap: Tex.nBark, nScale: 1.4, rough: 0.9 }) };
PROPS.trunk = { r: 0.7, shadow: false, sink: 0.05, h: 20, ys: [0.9, 1.1],       // tall trunks dissolve above the animal so the ground stays readable
  geo: (pd) => { const b = new GB(), c = pd.col || [0.3, 0.27, 0.2], H = pd.tall || 16; const pts = [], rad = []; for (let i = 0; i <= 10; i++) { const s = i / 10; pts.push([0.15 * Math.sin(s * 4), s * H, 0]); rad.push(0.62 - 0.2 * s + 0.6 * Math.pow(1 - s, 6)); }
    b.tube(pts, rad, 14, u => mul3(c, 0.8 + 0.3 * fbm(u * 30, 2, 5, 2)));
    for (let i = 0; i < 6; i++) { const a = TAU * i / 6 + 0.5; b.tube([[Math.cos(a) * 0.8, 0.3, Math.sin(a) * 0.8], [Math.cos(a) * 1.7, 0.1, Math.sin(a) * 1.7], [Math.cos(a - 0.25) * 2.8, -0.06, Math.sin(a - 0.25) * 2.8]], [0.3, 0.17, 0.04], 6, mul3(c, 0.85)); }
    const g = b.build(true); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * H * 1.2); return g; },
  mat: () => litMat({ vcol: true, normalMap: Tex.nBark, nScale: 1.6, rough: 0.9, fade: true }) };
PROPS.fern = { r: 0, shadow: true, noRecv: true,
  geo: (pd) => { const b = new GB(), rg = mulberry(pd.seed || 41), c = pd.col || [0.25, 0.4, 0.17], nf = pd.fronds || 8, L = 1.0;
    for (let f = 0; f < nf; f++) { const a = TAU * f / nf + rg() * 0.5, dx = Math.cos(a), dz = Math.sin(a), len = L * (0.7 + rg() * 0.5), g = 0.75 + rg() * 0.4; const P = u => [dx * len * u, len * (0.55 * Math.sin(u * 2.4) + 0.03), dz * len * u];
      const pts = []; for (let k = 0; k <= 6; k++) pts.push(P(k / 6)); b.tube(pts, u => 0.018 * (1 - u * 0.8), 3, mul3(c, 0.6 * g));
      for (let k = 1; k <= 9; k++) { const u = k / 10, p = P(u), w = len * 0.22 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.12)), cc = mul3(c, g * (0.8 + 0.4 * u));
        for (const sg of [1, -1]) { const i0 = b.v(p[0], p[1], p[2], 0, 0, mul3(cc, 0.7)), i1 = b.v(p[0] - dz * w * sg + dx * 0.05, p[1] - 0.03, p[2] + dx * w * sg + dz * 0.05, 1, 0, cc), i2 = b.v(p[0] + dx * len * 0.075, p[1] - 0.004, p[2] + dz * len * 0.075, 0, 1, cc); b.tri(i0, i1, i2); } } }
    return b.build(true); },
  mat: () => litMat({ vcol: true, rough: 0.55, sway: 0.03, swayF: 1.6, side: THREE.DoubleSide }) };
PROPS.horsetail = { r: 0.1, shadow: true,
  geo: (pd) => { const b = new GB(), rg = mulberry(55), c = pd.col || [0.3, 0.5, 0.2];
    for (let s = 0; s < 4; s++) { const x = (rg() - 0.5) * 0.8, z = (rg() - 0.5) * 0.8, H = 1.2 + rg() * 1.4, n = 7;
      b.tube([[x, 0, z], [x + 0.03, H * 0.5, z], [x, H, z + 0.03]], [0.055, 0.045, 0.02], 6, u => mul3(c, Math.abs((u * n) % 1 - 0.5) > 0.4 ? 0.5 : 0.9));
      for (let k = 1; k <= n; k++) { const y = H * k / (n + 0.5), wl = 0.32 * (1 - 0.5 * k / n); for (let j = 0; j < 8; j++) { const a = TAU * j / 8 + k; b.cone([x, y, z], [x + Math.cos(a) * wl, y + wl * 0.45, z + Math.sin(a) * wl], 0.012, mul3(c, 1.15), 3); } } }
    return b.build(true); },
  mat: () => litMat({ vcol: true, rough: 0.6, sway: 0.012, swayF: 1.4 }) };
PROPS.lowplant = { r: 0,       // leafless forking stems of the first land plants
  geo: (pd) => { const b = new GB(), rg = mulberry(61), c = pd.col || [0.36, 0.5, 0.22]; const stem = (p, dir, len, r, d) => { const e = [p[0] + dir[0] * len, p[1] + dir[1] * len, p[2] + dir[2] * len]; b.tube([p, e], [r, r * 0.75], 4, mul3(c, 0.7 + 0.15 * d));
      if (d < 2) for (const sg of [1, -1]) { const a = rg() * TAU; stem(e, [dir[0] + Math.cos(a) * 0.4 * sg, dir[1], dir[2] + Math.sin(a) * 0.4 * sg].map(v => v / 1.1), len * 0.75, r * 0.75, d + 1); } else b.ball(e, r * 2.2, [1, 1.5, 1], [0.6, 0.45, 0.2], 3, 5); };
    for (let i = 0; i < 6; i++) { const a = rg() * TAU, d = rg() * 0.5; stem([Math.cos(a) * d, 0, Math.sin(a) * d], [Math.cos(a) * 0.2, 0.97, Math.sin(a) * 0.2], 0.3 + rg() * 0.15, 0.022, 0); } return b.build(true); },
  mat: () => litMat({ vcol: true, rough: 0.6, sway: 0.04, swayF: 1.5 }) };
PROPS.straps = { r: 0, shadow: true, noRecv: true,      // strap leaves (cordaites saplings) and water weed
  geo: (pd) => { const b = new GB(), rg = mulberry(pd.seed || 71), c = pd.col || [0.18, 0.36, 0.14], n = pd.n2 || 14; for (let i = 0; i < n; i++) { const a = rg() * TAU, l = 0.7 + rg() * 0.9, lean = 0.5 + rg() * 0.6, w = 0.03 + rg() * 0.025, dx = Math.cos(a), dz = Math.sin(a), g = 0.7 + rg() * 0.5;
      const base = [], tip = []; for (let k = 0; k <= 5; k++) { const s = k / 5, x = dx * lean * s * s * l, z = dz * lean * s * s * l, y = l * (s - 0.35 * s * s * s), ww = w * (1 - 0.8 * s * s); base.push([x - dz * ww, y, z + dx * ww]); tip.push([x + dz * ww, y + 0.02, z - dx * ww]); }
      b.fin(base, tip, { c0: mul3(c, g * 0.8), c1: mul3(c, g * 1.25), rows: 2 }); } return b.build(true); },
  mat: () => litMat({ vcol: true, rough: 0.5, sway: 0.05, swayF: 1.3, side: THREE.DoubleSide }) };
PROPS.litter = { r: 0,
  geo: (pd) => { const b = new GB(), rg = mulberry(81); for (let i = 0; i < 14; i++) { const a = rg() * TAU, d = rg() * 1.2, x = Math.cos(a) * d, z = Math.sin(a) * d, r = rg() * TAU, l = 0.06 + rg() * 0.1, w = 0.02 + rg() * 0.03, k = 0.55 + rg() * 0.5, c = [0.46 * k, 0.36 * k, 0.24 * k], y = 0.03 + rg() * 0.03;
      const i0 = b.v(x - Math.cos(r) * l, y, z - Math.sin(r) * l, 0, 0, c), i1 = b.v(x - Math.sin(r) * w, y + 0.01, z + Math.cos(r) * w, 1, 0, c), i2 = b.v(x + Math.cos(r) * l, y, z + Math.sin(r) * l, 1, 1, mul3(c, 1.2)), i3 = b.v(x + Math.sin(r) * w, y + 0.01, z - Math.cos(r) * w, 0, 1, c); b.quad(i0, i1, i2, i3); } return b.build(true); },
  mat: () => litMat({ vcol: true, rough: 0.8, side: THREE.DoubleSide }) };
