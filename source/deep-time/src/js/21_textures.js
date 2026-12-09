// ---------- procedural textures (all generated on the CPU at start-up) ----------
const Tex = {
  data(size, fill) {      // fill(u,v,out) writes 0..1 rgba
    const d = new Uint8Array(size * size * 4), o = [0, 0, 0, 1];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      fill(x / size, y / size, o); const i = (y * size + x) * 4;
      d[i] = sat(o[0]) * 255; d[i + 1] = sat(o[1]) * 255; d[i + 2] = sat(o[2]) * 255; d[i + 3] = sat(o[3]) * 255;
    }
    const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    t.anisotropy = Gfx.maxAniso || 1; t.needsUpdate = true; return t;
  },
  normal(size, hf, strength) {     // height function (periodic in u,v) -> tangent-space normal map
    const h = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = hf(x / size, y / size);
    const d = new Uint8Array(size * size * 4), m = size - 1;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = (h[y * size + ((x + 1) & m)] - h[y * size + ((x - 1) & m)]) * strength;
      const dy = (h[((y + 1) & m) * size + x] - h[((y - 1) & m) * size + x]) * strength;
      const l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y * size + x) * 4;
      d[i] = (-dx * l * 0.5 + 0.5) * 255; d[i + 1] = (-dy * l * 0.5 + 0.5) * 255; d[i + 2] = (l * 0.5 + 0.5) * 255; d[i + 3] = h[y * size + x] * 255;
    }
    const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    t.anisotropy = Gfx.maxAniso || 1; t.needsUpdate = true; return t;
  },
  init() {
    // RGBA noise: R low fbm, G mid fbm, B worley F1, A fine grain
    this.noise = this.data(256, (u, v, o) => {
      o[0] = fbm(u * 4, v * 4, 11, 4, 4); o[1] = fbm(u * 9, v * 9, 23, 3, 9);
      o[2] = Math.min(1, worley(u * 10, v * 10, 5, 10)[0]); o[3] = fbm(u * 40, v * 40, 91, 2, 40);
    });
    // caustic network: bright cell walls of a warped worley pattern
    this.caust = this.data(256, (u, v, o) => {
      const wx = (fbm(u * 3, v * 3, 3, 2, 3) - 0.5) * 0.5, wy = (fbm(u * 3, v * 3, 8, 2, 3) - 0.5) * 0.5;
      const a = worley((u + wx) * 5, (v + wy) * 5, 13, 5), e = a[1] - a[0];
      const b = worley((u - wy) * 9 + 0.3, (v + wx) * 9, 29, 9), e2 = b[1] - b[0];
      const c = Math.pow(sat(1 - e * 2.6), 7) + 0.35 * Math.pow(sat(1 - e2 * 2.2), 5) + 0.06 * sat(1 - e * 1.1);
      o[0] = o[1] = o[2] = sat(c); o[3] = 1;
    });
    const N = (hf, s, size) => this.normal(size || 256, hf, s);
    this.nSand = N((u, v) => { const w = fbm(u * 3, v * 3, 5, 3, 3) * 2.4; const r = 0.5 + 0.5 * Math.sin(TAU * (u * 2 + v * 8) + w * 7.0); return r * r * 0.7 + fbm(u * 32, v * 32, 2, 2, 32) * 0.3; }, 2.2);
    this.nMud = N((u, v) => { const a = worley(u * 19, v * 19, 4, 19), cr = smooth(0.0, 0.06, a[1] - a[0]); return fbm(u * 5, v * 5, 9, 5, 5) * 0.86 + cr * 0.06 + fbm(u * 40, v * 40, 3, 2, 40) * 0.08; }, 3.2);
    this.nRock = N((u, v) => { const a = worley(u * 12, v * 12, 6, 12); return fbm(u * 5, v * 5, 14, 4, 5) * 0.6 + Math.min(1, a[0]) * 0.4; }, 3.4);
    this.nCoral = N((u, v) => { const a = worley(u * 18, v * 18, 16, 18); return 1 - Math.pow(sat(1 - a[0] * 1.5), 2.0); }, 3.0, 128);
    this.nSkin = N((u, v) => fbm(u * 24, v * 24, 31, 3, 24), 1.4, 128);
    this.nScale = N((u, v) => {
      const f = (x, y) => { const cx = (x - Math.floor(x)) - 0.5, cy = (y - Math.floor(y)); return sat(1 - cx * cx * 4 - cy) ; };
      const U = u * 10, V = v * 10; return Math.max(f(U, V), f(U + 0.5, V + 0.5));
    }, 2.4, 128);
    this.nWart = N((u, v) => { const a = worley(u * 14, v * 14, 44, 14); return 1 - smooth(0.05, 0.42, a[0]) + fbm(u * 30, v * 30, 2, 2, 30) * 0.25; }, 2.0, 128);
    this.nPlate = N((u, v) => { const a = worley(u * 26, v * 26, 51, 26); return (1 - smooth(0.0, 0.5, a[0])) * 0.5 + fbm(u * 8, v * 8, 77, 3, 8) * 0.5; }, 1.6, 128);
    this.nBark = N((u, v) => { // diamond leaf-scar pattern of scale trees
      const U = u * 8, V = v * 8, a = (U + V) % 1, b = (U - V + 16) % 1; const d = Math.max(Math.abs(a - 0.5), Math.abs(b - 0.5)); return smooth(0.5, 0.3, d) * 0.8 + fbm(u * 20, v * 20, 3, 2, 20) * 0.2; }, 2.6, 128);
    // soft round sprite for particles and blob shadows
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    this.dot = new THREE.CanvasTexture(c);
  }
};
