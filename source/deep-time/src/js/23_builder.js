// ---------- procedural geometry toolkit for animals ----------
// Animals are built at unit body length along z: snout at z=+0.5 (t=0), tail tip at z=-0.5 (t=1).
// Every vertex carries: colour, uv, aAnim (t, mode, phase, amp), aPivot, aMat (rough, pattern weight, fin flag, no-rim flag).
function prof(P, t, k) {   // smooth piecewise interpolation of rows [t, a, b, ...]
  if (t <= P[0][0]) return P[0][k]; const n = P.length; if (t >= P[n - 1][0]) return P[n - 1][k];
  let i = 1; while (P[i][0] < t) i++;
  const a = P[i - 1], b = P[i]; let u = (t - a[0]) / (b[0] - a[0]); u = u * u * (3 - 2 * u); return a[k] + (b[k] - a[k]) * u;
}
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

class GB {
  constructor() { this.P = []; this.UV = []; this.C = []; this.A = []; this.PV = []; this.M = []; this.I = []; this.part(); this.n = 0; }
  // start a part: o = {mode, phase, amp, pivot:[x,y,z], rough, mark, fin, norim, t (fixed spine t), mx (mirror x)}
  part(o) {
    o = o || {}; this.mode = o.mode || 0; this.phase = o.phase || 0; this.amp = o.amp || 0; this.pivot = o.pivot || [0, 0, 0];
    this.rough = o.rough != null ? o.rough : 0.5; this.mark = o.mark != null ? o.mark : 1; this.finF = o.fin || 0; this.norim = o.norim || 0;
    this.tFix = o.t != null ? o.t : null; this.mx = o.mx || 1; return this;
  }
  v(x, y, z, u, v, c) {
    x *= this.mx;
    this.P.push(x, y, z); this.UV.push(u, v); this.C.push(lin(c[0]), lin(c[1]), lin(c[2]));
    this.A.push(this.tFix != null ? this.tFix : clamp(0.5 - z, 0, 1), this.mode, this.phase, this.amp * (this.mode === 1 || this.mode === 5 ? this.mx : this.mode === 2 ? this.mx : 1));
    this.PV.push(this.pivot[0] * this.mx, this.pivot[1], this.pivot[2]); this.M.push(this.rough, this.mark, this.finF, this.norim);
    return this.n++;
  }
  tri(a, b, c) { if (this.mx < 0) this.I.push(a, c, b); else this.I.push(a, b, c); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  // lofted body: o.fn(s) -> {x,y,z,w,h,flat,keel,sq}; o.col(s, up, side) -> rgb
  loft(o) {
    const R = o.rings, S = o.seg, first = this.n;
    for (let i = 0; i <= R; i++) {
      const s = lerp(o.s0 || 0, o.s1 != null ? o.s1 : 1, i / R), f = o.fn(s), e = 2 / (f.sq || 2);
      for (let j = 0; j <= S; j++) {
        const a0 = o.arc ? lerp(o.arc[0], o.arc[1], j / S) : -Math.PI / 2 + TAU * j / S;
        const cx = Math.cos(a0), sy = Math.sin(a0);
        let px = Math.sign(cx) * Math.pow(Math.abs(cx), e) * f.w * 0.5, py = Math.sign(sy) * Math.pow(Math.abs(sy), e) * f.h * 0.5;
        if (sy < 0 && f.flat) py *= 1 - f.flat;
        if (sy > 0 && f.keel) px *= 1 - f.keel * sy;
        this.v((f.x || 0) + px, (f.y || 0) + py, f.z, (o.uRep || 1) * j / S, (o.vLen || 1) * s + (o.v0 || 0), o.col(s, sy, cx));
      }
    }
    const W = S + 1;
    for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = first + i * W + j; this.quad(a, a + 1, a + W + 1, a + W); }
    return this;
  }
  // tube through points; rad: number | array | fn(i/(n-1)); col: rgb | fn(u)
  tube(pts, rad, seg, col, up) {
    const n = pts.length, first = this.n; seg = seg || 5; let N = up || [0, 1, 0];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = hyp(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      let ux = N[0], uy = N[1], uz = N[2]; if (Math.abs(tx * ux + ty * uy + tz * uz) > 0.95) { ux = 1; uy = 0; uz = 0.01; }
      let bx = ty * uz - tz * uy, by = tz * ux - tx * uz, bz = tx * uy - ty * ux; const bl = hyp(bx, by, bz) || 1; bx /= bl; by /= bl; bz /= bl;
      const nx = by * tz - bz * ty, ny = bz * tx - bx * tz, nz = bx * ty - by * tx;
      const u = i / (n - 1), r = typeof rad === 'function' ? rad(u) : Array.isArray(rad) ? rad[i] : rad, c = typeof col === 'function' ? col(u) : col;
      for (let j = 0; j <= seg; j++) { const ph = TAU * j / seg, cs = Math.cos(ph), sn = Math.sin(ph);
        this.v(pts[i][0] + r * (cs * nx + sn * bx), pts[i][1] + r * (cs * ny + sn * by), pts[i][2] + r * (cs * nz + sn * bz), j / seg, u, c); }
    }
    const W = seg + 1; for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = first + i * W + j; this.quad(a, a + W, a + W + 1, a + 1); }
    return this;
  }
  // membrane between a base polyline and a tip polyline (same count); rays sets the ray count across
  fin(base, tip, o) {
    o = o || {}; const n = base.length, rows = o.rows || 3, rays = o.rays || n * 2, c0 = o.c0, c1 = o.c1 || o.c0, th = o.thick || 0, ax = o.axis || [1, 0, 0];
    const sheet = (sgn) => { const first = this.n;
      for (let r = 0; r < rows; r++) { const v = r / (rows - 1), k = sgn * th * (1 - v) * (1 - v);
        for (let i = 0; i < n; i++) { const b = base[i], t = tip[i]; this.v(lerp(b[0], t[0], v) + ax[0] * k, lerp(b[1], t[1], v) + ax[1] * k, lerp(b[2], t[2], v) + ax[2] * k, rays * i / (n - 1), v, mix3(c0, c1, v)); } }
      for (let r = 0; r < rows - 1; r++) for (let i = 0; i < n - 1; i++) { const a = first + r * n + i; if (sgn >= 0) this.quad(a, a + 1, a + n + 1, a + n); else this.quad(a, a + n, a + n + 1, a + 1); } };
    if (th) { sheet(1); sheet(-1); } else sheet(0);
    return this;
  }
  ball(c, r, sc, col, lat, lon) {
    lat = lat || 6; lon = lon || 8; sc = sc || [1, 1, 1]; const first = this.n;
    for (let i = 0; i <= lat; i++) { const th = Math.PI * i / lat, st = Math.sin(th), ct = Math.cos(th);
      for (let j = 0; j <= lon; j++) { const ph = TAU * j / lon, nx = st * Math.cos(ph), ny = ct, nz = st * Math.sin(ph);
        const rr_ = typeof r === 'function' ? r(nx, ny, nz) : r;
        this.v(c[0] + nx * rr_ * sc[0], c[1] + ny * rr_ * sc[1], c[2] + nz * rr_ * sc[2], j / lon, i / lat, typeof col === 'function' ? col(nx, ny, nz) : col); } }
    const W = lon + 1; for (let i = 0; i < lat; i++) for (let j = 0; j < lon; j++) { const a = first + i * W + j; this.quad(a, a + 1, a + W + 1, a + W); }
    return this;
  }
  cone(base, tip, r, col, seg) { return this.tube([base, mix3(base, tip, 0.55), tip], [r, r * 0.55, 0.0], seg || 4, col); }
  // domed shield seen from above: outline(th) -> [rx, rz] radius scale; o.h height; o.pw dome power
  dome(c, o) {
    const R = o.rings || 4, S = o.seg || 12, first = this.n, pw = o.pw || 2, a0 = o.a0 || 0, a1 = o.a1 != null ? o.a1 : TAU;
    for (let i = 0; i <= R; i++) { const rho = i / R;
      for (let j = 0; j <= S; j++) { const th = lerp(a0, a1, j / S), r = o.outline(th);
        this.v(c[0] + Math.cos(th) * r * rho, c[1] + o.h * (1 - Math.pow(rho, pw)), c[2] + Math.sin(th) * r * rho, (o.uRep || 1) * j / S, (o.vRep || 1) * rho, o.col(rho, th)); } }
    const W = S + 1; for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = first + i * W + j; this.quad(a, a + W, a + W + 1, a + 1); }
    return this;
  }
  build(simple) {
    const g = new THREE.BufferGeometry(), P = new Float32Array(this.P), I = this.I, N = new Float32Array(P.length);
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
      const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
      N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
    }
    for (let i = 0; i < N.length; i += 3) { const l = hyp(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.UV), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.C), 3));
    if (!simple) { g.setAttribute('aAnim', new THREE.BufferAttribute(new Float32Array(this.A), 4)); g.setAttribute('aPivot', new THREE.BufferAttribute(new Float32Array(this.PV), 3));
      g.setAttribute('aMat', new THREE.BufferAttribute(new Float32Array(this.M), 4)); }
    g.setIndex(this.n > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1));
    g.computeBoundingSphere(); if (!simple) g.boundingSphere.radius *= 1.35;   // room for animation
    return g;
  }
}
// an eye: dark pupil facing outward along dir, pale iris ring, glossy
function gbEye(b, c, r, dir, iris) {
  const dl = hyp(dir[0], dir[1], dir[2]) || 1, d = [dir[0] / dl, dir[1] / dl, dir[2] / dl];
  b.part({ rough: 0.06, mark: 0, norim: 1, t: clamp(0.5 - c[2], 0, 1), mx: b.mx });
  b.ball(c, r, [1, 1, 1], (nx, ny, nz) => { const f = nx * d[0] + ny * d[1] + nz * d[2]; return f > 0.72 ? [0.01, 0.01, 0.012] : f > 0.35 ? iris : [0.03, 0.03, 0.03]; }, 6, 10);
}
