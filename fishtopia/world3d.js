// Fishtopia in 3D: draws the homes, fish, decorations, coins and food with three.js.
//
// The game itself (index.html) still moves everything in screen pixels. This file only draws it.
// The camera is set up so the plane z = 0 lines up exactly with the screen, one unit per CSS pixel,
// so the fish are drawn right where the game thinks they are and taps still hit them.
// Things further back (z < 0) look smaller and fade into the water, which gives the depth.
// The game's own globals (W, H, R, fish, coins, food, S, T, unit, floorAt, fishSize, HAB, plants,
// decorSpots, pattern, cleanliness ...) are read straight from the page.
import * as THREE from './lib/three.module.min.js';

const TIME = { value: 0 };
const wx = (x) => x - W / 2, wy = (y) => H / 2 - y;
const rnd = (a, b) => a + Math.random() * (b - a);
let seed3 = 1;
const sr3 = () => { seed3 = (seed3 * 16807) % 2147483647; return (seed3 - 1) / 2147483646; };
const srange = (a, b) => a + sr3() * (b - a);

let renderer, scene, camera, envMap, D = 1000, eyeY = 0;
let world = null, PS = 1;          // PS: size of trees, reeds and other props, smaller on narrow screens          // everything for the current home (rebuilt when the home or screen changes)
let sun, hemi, amb;
const fishViews = new Map();
let coinPool = [], foodMesh = null, murk = null;
const TEX = {};

// ---------------------------------------------------------------- textures
function canvasTex(w, h, draw, { repeat = false, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
// small value-noise for textures
const NP = new Uint8Array(512);
{ const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) NP[i] = p[i & 255]; }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const h = (a, b) => NP[(NP[a & 255] + b) & 255] / 255;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += vnoise(x * f, y * f) * a; a *= 0.5; f *= 2; } return s; }
// tileable noise texture painted from two colours
function noiseTex(c1, c2, scale = 8, size = 256, extra) {
  return canvasTex(size, size, (g, w, h) => {
    const img = g.createImageData(w, h), A = new THREE.Color(c1), B = new THREE.Color(c2);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      // tile by blending four corners of the noise
      const fx = x / w, fy = y / h;
      const n = (fbm(fx * scale, fy * scale) * (1 - fx) * (1 - fy) + fbm((fx - 1) * scale, fy * scale) * fx * (1 - fy)
        + fbm(fx * scale, (fy - 1) * scale) * (1 - fx) * fy + fbm((fx - 1) * scale, (fy - 1) * scale) * fx * fy);
      const t = Math.min(1, Math.max(0, (n - 0.25) * 2));
      const i = (y * w + x) * 4;
      img.data[i] = (A.r + (B.r - A.r) * t) * 255; img.data[i + 1] = (A.g + (B.g - A.g) * t) * 255; img.data[i + 2] = (A.b + (B.b - A.b) * t) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    if (extra) extra(g, w, h);
  }, { repeat: true });
}
// Light patterns that dance on the bottom of the water: a few frames played back and forth.
function causticFrames() {
  const N = 12, S = 128, frames = [];
  for (let k = 0; k < N; k++) {
    frames.push(canvasTex(S, S, (g) => {
      const img = g.createImageData(S, S), time = k * 0.09 + 3;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        let px = (x / S) * 6.2831853 - 250, py = (y / S) * 6.2831853 - 250, ix = px, iy = py, c = 1;
        for (let n = 0; n < 5; n++) {
          const t = time * (1 - 3.5 / (n + 1));
          const nx = px + Math.cos(t - ix) + Math.sin(t + iy), ny = py + Math.sin(t - iy) + Math.cos(t + ix);
          ix = nx; iy = ny;
          c += 1 / Math.hypot(px / (Math.sin(ix + t) / 0.005), py / (Math.cos(iy + t) / 0.005));
        }
        c /= 5; c = 1.17 - Math.pow(c, 1.4);
        const v = Math.min(255, Math.pow(Math.abs(c), 8) * 255);
        const i = (y * S + x) * 4;
        img.data[i] = v * 0.85; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }, { repeat: true }));
  }
  return frames;
}
function makeTextures() {
  TEX.caustics = causticFrames();
  TEX.sand = noiseTex('#e8d2a0', '#c9a868', 10);
  TEX.mud = noiseTex('#5e4a33', '#3e3022', 10);
  TEX.soil = noiseTex('#7b5a3c', '#4e3826', 6, 256, (g, w, h) => {
    for (let i = 0; i < 90; i++) { const k = 90 + Math.random() * 50; g.fillStyle = `rgba(${k + 20},${k + 5},${k - 15},.7)`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 7, 2 + Math.random() * 5, Math.random() * 3, 0, 7); g.fill(); }
  });
  TEX.grass = noiseTex('#6fb648', '#3f8a2e', 12, 256, (g, w, h) => {
    g.strokeStyle = 'rgba(160,220,110,.35)';
    for (let i = 0; i < 700; i++) { const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 3 - 1.5, y - 4 - Math.random() * 5); g.stroke(); }
  });
  TEX.rock = noiseTex('#c4beb3', '#857f76', 9);
  TEX.wood = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8a5a32'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      const n = fbm(y * 0.05, 3.3);
      g.fillStyle = `rgba(${60 + n * 60},${30 + n * 30},${10},${0.25 + n * 0.25})`; g.fillRect(0, y, w, 1);
    }
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(40,20,5,.25)'; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w / 3, y + rnd(-6, 6), w * 2 / 3, y + rnd(-6, 6), w, y); g.stroke(); }
  }, { repeat: true });
  TEX.tile = canvasTex(256, 256, (g, w, h) => {
    const n = 4, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const l = 82 + Math.random() * 8;
      g.fillStyle = `hsl(${192 + Math.random() * 8},${55 + Math.random() * 10}%,${l}%)`; g.fillRect(i * s, j * s, s, s);
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(i * s + 3, j * s + 3, s * 0.4, 3);
    }
    g.strokeStyle = '#e9f4f8'; g.lineWidth = 4;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  }, { repeat: true });
  TEX.stone = noiseTex('#e7dccb', '#bfb19b', 14, 256, (g, w, h) => {
    g.strokeStyle = 'rgba(120,105,85,.5)'; g.lineWidth = 2;
    for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(0, i * h / 2); g.lineTo(w, i * h / 2); g.stroke(); }
    for (let j = 0; j < 2; j++) for (let i = 0; i <= 2; i++) { const x = (i + (j % 2) * 0.5) * w / 2; g.beginPath(); g.moveTo(x, j * h / 2); g.lineTo(x, (j + 1) * h / 2); g.stroke(); }
  });
  TEX.wall = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f3e2c6'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const n = Math.random() * 10; g.fillStyle = `rgba(150,120,80,${n / 300})`; g.fillRect(x, y, 2, 2); }
    g.fillStyle = 'rgba(205,170,120,.25)';
    for (let i = 0; i < 4; i++) g.fillRect(i * 64 + 28, 0, 8, h);
  }, { repeat: true });
  TEX.leaf = noiseTex('#5aa83c', '#2f6e24', 16);
  TEX.water = canvasTex(256, 256, (g, w, h) => {   // a wavy normal map for water surfaces
    const img = g.createImageData(w, h);
    const hgt = (x, y) => Math.sin(x * 0.098) * 0.5 + Math.sin((x + y) * 0.049 + 1) * 0.6 + Math.sin(y * 0.073 + 2) * 0.5 + fbm(x / 32, y / 32) * 1.2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1);
      const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { repeat: true, srgb: false });
  TEX.cloud = canvasTex(256, 128, (g, w, h) => {
    for (let i = 0; i < 26; i++) {
      const x = w * (0.18 + Math.random() * 0.64), y = h * (0.45 + Math.random() * 0.25), r = 14 + Math.random() * 30;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  });
  TEX.ray = canvasTex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,240,.9)'); gr.addColorStop(1, 'rgba(255,255,240,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h);
  });
}

// ---------------------------------------------------------------- setup
export function start() {
  const canvas = document.getElementById('gl');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera();
  makeTextures();
  envMap = makeEnv();
  scene.environment = envMap;
  hemi = new THREE.HemisphereLight(0xdff2ff, 0x8a7550, 1.0); scene.add(hemi);
  amb = new THREE.AmbientLight(0x6aa8d8, 0.25); scene.add(amb);
  sun = new THREE.DirectionalLight(0xfff3dc, 2.2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 1.5;
  scene.add(sun); scene.add(sun.target);
  // food: little pellets
  foodMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }), 160);
  foodMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); foodMesh.castShadow = true; foodMesh.frustumCulled = false;
  scene.add(foodMesh);
  return { build, render, icon, get world() { return world; } };
}

// A soft sky used for reflections on the fish, glass and water.
function makeEnv() {
  const s = new THREE.Scene();
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: {}, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 p; void main(){ float h = normalize(p).y; vec3 c = mix(vec3(.55,.62,.6), vec3(.75,.88,1.), smoothstep(-.2,.3,h)); c = mix(c, vec3(.35,.6,.95), smoothstep(.3,1.,h)); c += vec3(1.,.95,.8)*pow(max(0.,dot(normalize(p), normalize(vec3(.3,.8,.5)))),40.)*6.; gl_FragColor = vec4(c,1.); }' });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m));
  // a few bright panels so glossy things get nice highlights
  for (const [x, y, z, w] of [[4, 6, 5, 4], [-5, 5, 2, 3], [0, 8, -4, 5]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    p.position.set(x, y, z); p.lookAt(0, 0, 0); s.add(p);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const t = pm.fromScene(s, 0.02).texture; pm.dispose();
  return t;
}

// Lines the plane z = 0 up with the screen, with the eye at height eyeY (world units).
function setCamera() {
  D = H * 1.4;
  camera.position.set(0, eyeY, D); camera.rotation.set(0, 0, 0);
  camera.updateMatrixWorld();
  const n = 8, f = 40000, k = n / D;
  camera.near = n; camera.far = f;
  camera.projectionMatrix.makePerspective(-W / 2 * k, W / 2 * k, (H / 2 - eyeY) * k, (-H / 2 - eyeY) * k, n, f);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

// Underwater plants sway with a little vertex shader; every copy gets its own timing from where it stands.
function swayMat(params, amp = 0.22) {
  const m = new THREE.MeshStandardMaterial(Object.assign({ side: THREE.DoubleSide, roughness: 0.6 }, params));
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = TIME;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph = modelMatrix[3].x * 0.013 + modelMatrix[3].z * 0.011;
      #ifdef USE_INSTANCING
        ph += instanceMatrix[3].x * 0.021 + instanceMatrix[3].z * 0.017;
      #endif
      float k = max(position.y, 0.0);
      transformed.x += sin(uTime * 1.3 + ph + k * 2.6) * ${amp.toFixed(3)} * k * k;
      transformed.z += cos(uTime * 1.05 + ph * 1.3 + k * 2.0) * ${(amp * 0.6).toFixed(3)} * k * k;`);
  };
  m.customProgramCacheKey = () => 'sway' + amp;
  return m;
}
function bladeGeo(w = 0.1, segs = 8, taper = 0.85) {
  const g = new THREE.PlaneGeometry(w, 1, 1, segs);
  g.translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * taper)); p.setZ(i, Math.sin(y * 2) * 0.05); }
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- building a home
function clearWorld() {
  if (!world) return;
  scene.remove(world.group);
  world.group.traverse((o) => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); });
  for (const v of fishViews.values()) world.group.remove(v.root);
  world = null;
}
const STYLE = {
  tank:  { water: 0x2a8fd0, deep: 0x15608f, fog: 1500 },
  pool:  { water: 0x2aa6d8, deep: 0x1e8fc0, fog: 2200 },
  pond:  { water: 0x2f8a78, deep: 0x1a5a52, fog: 1100 },
  lake:  { water: 0x2a7c98, deep: 0x124e66, fog: 1500 },
  ocean: { water: 0x0f5f96, deep: 0x0a3f6a, fog: 1500 },
};
function build() {
  clearWorld();
  seed3 = 11 + S.hab * 7;
  const kind = R.kind, st = STYLE[kind];
  PS = clamp(Math.min(W, H) / 760, 0.45, 1.15);
  const g = new THREE.Group();
  world = { group: g, kind, st, anim: [], caustic: [], under: [], rays: [] };
  scene.add(g);
  eyeY = kind === 'tank' ? wy(R.frame.y + R.frame.h * 0.42) : wy(R.y) + Math.max(10, H * 0.02);
  setCamera();
  scene.fog = new THREE.Fog(st.water, D + 60, D + st.fog);
  scene.background = new THREE.Color(kind === 'tank' ? 0xf1dfc4 : 0x9fd3ff);
  ({ tank: buildTank, pool: buildPool, pond: buildPond, lake: buildLake, ocean: buildOcean })[kind](g, st);
  buildPlants(g);
  buildRays(g);
  // murky water: a green tint over the water that thickens as the gunk piles up
  murk = new THREE.Mesh(waterFrontGeo(), new THREE.MeshBasicMaterial({ color: 0x6f8c2a, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  murk.position.z = world.front + 2; murk.renderOrder = 5; g.add(murk);
  // sun: from above and a bit in front, its shadows fall on the floor behind the fish
  sun.position.set(-W * 0.25, wy(R.y) + H * 1.2, 700);
  sun.target.position.set(0, wy(R.y + R.h * 0.8), -200);
  const sc = sun.shadow.camera, half = Math.max(W, H) * 0.75;
  sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.near = 10; sc.far = H * 4 + 3000; sc.updateProjectionMatrix();
  for (const v of fishViews.values()) g.add(v.root);
  buildDecor();
}
// The shape of the water's front face (between the surface and the floor), in world units.
function waterFrontGeo() {
  const s = new THREE.Shape();
  const x0 = R.x, x1 = R.x + R.w;
  s.moveTo(wx(x0), wy(R.y));
  for (let i = 0; i <= 80; i++) { const x = x0 + (x1 - x0) * i / 80; s.lineTo(wx(x), wy(R.kind === 'tank' ? R.y + R.h : floorAt(x) + 14)); }
  s.lineTo(wx(x1), wy(R.y));
  return new THREE.ShapeGeometry(s);
}
function std(params) { return new THREE.MeshStandardMaterial(params); }
function under(m) { m.fog = true; return m; }
function above(m) { m.fog = false; return m; }
function addMesh(g, geo, mat, { shadow = false, receive = false } = {}) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; m.receiveShadow = receive; g.add(m); return m;
}
function texRepeat(t, rx, ry) { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); return c; }
function causticLayer(geo, g, pos, rot, opts = {}) {
  const m = new THREE.MeshBasicMaterial({ map: TEX.caustics[0], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: opts.op ?? 0.4, fog: true, polygonOffset: true, polygonOffsetFactor: -2 });
  const mesh = new THREE.Mesh(geo, m);
  if (pos) mesh.position.copy(pos);
  if (rot) mesh.rotation.copy(rot);
  g.add(mesh); world.caustic.push(m);
  return mesh;
}
// A terrain sheet: height(x, z) in world units, coloured by colour(x, y, z).
function terrain(x0, x1, z0, z1, nx, nz, height, colour) {
  const geo = new THREE.PlaneGeometry(x1 - x0, z0 - z1, nx, nz);
  geo.rotateX(-Math.PI / 2);
  geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = geo.attributes.position, cols = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = height(x, z);
    p.setY(i, y); colour(c, x, y, z); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 220, p.getZ(i) / 220);
  return geo;
}
// The cut-open front of the ground, below the floor line, so you can see the earth or sand in the cross-section.
function cutFace(g, z, tex, topAt, x0 = 0, x1 = W) {
  const s = new THREE.Shape();
  s.moveTo(wx(x0), wy(H + 40));
  for (let i = 0; i <= 100; i++) { const x = x0 + (x1 - x0) * i / 100; s.lineTo(wx(x), topAt(x)); }
  s.lineTo(wx(x1), wy(H + 40));
  const geo = new THREE.ShapeGeometry(s);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 260, uv.getY(i) / 260);
  const m = addMesh(g, geo, above(std({ map: tex, roughness: 0.95 })));
  m.position.z = z;
  // a darker edge just under the top, like the inside of the ground
  return m;
}
function sky(g, top = 0x3f8fe0, mid = 0x9fd3ff, low = 0xe6f5ff) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, c: { value: new THREE.Color(low) }, eye: { value: eyeY } },
    vertexShader: 'varying vec3 wp; void main(){ wp = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.); }',
    fragmentShader: 'uniform vec3 a,b,c; uniform float eye; varying vec3 wp; void main(){ vec3 d = normalize(wp - vec3(0.,eye,0.)); float h = d.y; vec3 col = mix(c, b, smoothstep(0.,.15,h)); col = mix(col, a, smoothstep(.15,.6,h)); gl_FragColor = vec4(col,1.); }' });
  const s = new THREE.Mesh(new THREE.SphereGeometry(30000, 32, 16), m);
  s.position.set(0, eyeY, 0); s.renderOrder = -10; g.add(s);
  // clouds
  for (let i = 0; i < 7; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.cloud, fog: false, depthWrite: false, transparent: true, opacity: 0.95 }));
    const z = -srange(5000, 14000), sc = srange(1800, 3600);
    sp.scale.set(sc, sc / 2, 1);
    sp.position.set(srange(-1, 1) * (W + Math.abs(z)) * 0.9, eyeY + srange(0.15, 0.5) * Math.abs(z) + 400, z);
    g.add(sp);
  }
}

// ---------- the tanks: a glass tank on a table in a cosy room
function buildTank(g, st) {
  const f = R.frame, depth = Math.min(380, Math.max(140, f.w * 0.42));
  const zf = depth * 0.3, zb = -depth * 0.7;
  world.front = zf;
  const L = wx(f.x), Rr = wx(f.x + f.w), T = wy(f.y), B = wy(f.y + f.h), cx = (L + Rr) / 2;
  const tableTop = wy(R.tableY);
  // room
  const wallZ = zb - 260;
  const wall = addMesh(g, new THREE.PlaneGeometry(W * 6, H * 6), above(std({ map: texRepeat(TEX.wall, W * 6 / 300, H * 6 / 300), roughness: 0.9 })), { receive: true });
  wall.position.set(0, 0, wallZ);
  // window with daylight
  if (f.x > 140) {
    const ww = Math.min(260, (f.x - 40) * 1.4), wh = ww * 0.8, wxp = L - ww * 0.9 - 60, wyp = T + wh * 0.4;
    const glass = addMesh(g, new THREE.PlaneGeometry(ww, wh), above(new THREE.MeshBasicMaterial({ color: 0xbfe6ff })));
    glass.position.set(wxp, wyp, wallZ + 1);
    const sunD = addMesh(g, new THREE.CircleGeometry(wh * 0.14, 24), above(new THREE.MeshBasicMaterial({ color: 0xfff6c8 })));
    sunD.position.set(wxp + ww * 0.22, wyp + wh * 0.2, wallZ + 2);
    const fm = above(std({ color: 0xffffff, roughness: 0.5 }));
    for (const [x, y, w, h] of [[0, wh / 2, ww + 16, 12], [0, -wh / 2, ww + 30, 16], [-ww / 2, 0, 12, wh], [ww / 2, 0, 12, wh], [0, 0, 8, wh], [0, 0, ww, 8]]) {
      const b = addMesh(g, new THREE.BoxGeometry(w, h, 10), fm, { receive: true }); b.position.set(wxp + x, wyp + y, wallZ + 6);
    }
  }
  // table
  const tw = W * 4, tableD = 1600;
  const table = addMesh(g, new THREE.BoxGeometry(tw, 60, tableD), above(std({ map: texRepeat(TEX.wood, tw / 400, 4), roughness: 0.45, metalness: 0 })), { receive: true });
  table.position.set(0, tableTop - 30, zb - 200 + tableD / 2 - 260);
  const legs = addMesh(g, new THREE.BoxGeometry(tw, 600, 40), above(std({ color: 0x5e3a1c, roughness: 0.7 })));
  legs.position.set(0, tableTop - 360, 200);
  // tank: dark rims, glass, gravel, water
  const frameM = above(std({ color: 0x1b242c, roughness: 0.35, metalness: 0.6 }));
  const rim = (y, h) => { const b = addMesh(g, new THREE.BoxGeometry(f.w + 8, h, depth + 8), frameM, { shadow: true, receive: true }); b.position.set(cx, y, (zf + zb) / 2); };
  rim(B + 6, 12); rim(T - 7, 14);
  for (const x of [L + 4, Rr - 4]) for (const z of [zf, zb]) { const p = addMesh(g, new THREE.BoxGeometry(7, f.h, 7), frameM); p.position.set(x, (T + B) / 2, z); }
  // the glass (front, back, sides): mostly see-through with reflections
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, envMapIntensity: 2.2, clearcoat: 1, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const pane = (w, h, x, y, z, ry) => { const m = addMesh(g, new THREE.PlaneGeometry(w, h), glassM); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 8; };
  pane(f.w, f.h, cx, (T + B) / 2, zf, 0);
  pane(depth, f.h, L + 2, (T + B) / 2, (zf + zb) / 2, Math.PI / 2); pane(depth, f.h, Rr - 2, (T + B) / 2, (zf + zb) / 2, Math.PI / 2);
  // water inside
  const wl = wx(R.x), wr = wx(R.x + R.w), wt = wy(R.y), floorY = wy(floorAt(R.x + 1));
  const back = addMesh(g, new THREE.PlaneGeometry(R.w, wt - B), under(std({ map: canvasTex(256, 256, (c2, w, h) => {
    const gr = c2.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5fc4f2'); gr.addColorStop(1, '#1a5f96'); c2.fillStyle = gr; c2.fillRect(0, 0, w, h);
    c2.globalAlpha = 0.35;
    for (let i = 0; i < 9; i++) { c2.fillStyle = ['#0f4f86', '#136f74', '#1c4c7a'][i % 3]; c2.beginPath(); c2.ellipse(Math.random() * w, h, 30 + Math.random() * 60, 60 + Math.random() * 120, 0, Math.PI, 7); c2.fill(); }
  }), roughness: 0.9 })), { receive: true });
  back.position.set((wl + wr) / 2, (wt + B) / 2, zb + 3);
  // water tint at the front
  const tint = addMesh(g, waterFrontGeo(), new THREE.MeshBasicMaterial({ color: st.water, transparent: true, opacity: 0.14, depthWrite: false, fog: false }));
  tint.position.z = zf - 2; tint.renderOrder = 6;
  // surface, seen from just below
  surface(g, wl, wr, wt, zf - 2, zb + 3, 0x9fe0ff, 0.55);
  // air gap under the lid: a soft light
  const lid = addMesh(g, new THREE.PlaneGeometry(R.w, T - wt - 14), above(new THREE.MeshBasicMaterial({ color: 0xfff7d6, transparent: true, opacity: 0.25, depthWrite: false })));
  lid.position.set(cx, (T - 14 + wt) / 2, zf - 3);
  // gravel bed
  const gh = floorY - B;
  const bed = addMesh(g, new THREE.BoxGeometry(R.w, gh, depth - 6), under(std({ map: texRepeat(TEX.sand, R.w / 160, gh / 160), roughness: 1 })), { receive: true });
  bed.position.set(cx, B + gh / 2, (zf + zb) / 2);
  pebbles(g, wl, wr, zf - 8, zb + 6, () => floorY, Math.min(1400, Math.round(R.w * depth / 70)), unit * 0.09,
    ['#c9b48e', '#a98f68', '#8a7a62', '#6f665a', '#b8a888', '#d98a9e', '#6fa8d8', '#e0c860', '#9d86d8', '#5e8f5a'], 0.25);
  causticLayer(new THREE.PlaneGeometry(R.w, depth), g, new THREE.Vector3(cx, floorY + 1.5, (zf + zb) / 2), new THREE.Euler(-Math.PI / 2, 0, 0)).material.map.repeat.set(R.w / 220, depth / 220);
  causticLayer(new THREE.PlaneGeometry(R.w, wt - floorY), g, new THREE.Vector3(cx, (wt + floorY) / 2, zb + 4), new THREE.Euler(), { op: 0.16 });
  // bubble stone
  const bs = addMesh(g, new THREE.SphereGeometry(10, 16, 10), under(std({ color: 0x7d8c99, roughness: 0.9 })), { shadow: true });
  bs.scale.set(1.2, 0.5, 1); bs.position.set(wx(R.x + R.w * 0.08), floorY + 2, -10);
  // a few rocks
  rocks(g, wl + 20, wr - 20, -depth * 0.2, zb + 30, () => floorY, 4 + S.hab * 2, unit * 0.55);
  world.underTop = wt;
  world.zBack = zb; world.zFront = zf;
  scene.background = new THREE.Color(0xf1dfc4);
  hemi.intensity = 1.1; hemi.color.set(0xfff2dd); hemi.groundColor.set(0x8a6a4a);
  amb.intensity = 0.25; sun.intensity = 2.0;
}
function surface(g, x0, x1, y, zf, zb, col, op) {
  const geo = new THREE.PlaneGeometry(x1 - x0, zf - zb, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const nm = texRepeat(TEX.water, (x1 - x0) / 300, (zf - zb) / 300);
  const m = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.08, metalness: 0, transparent: true, opacity: op, normalMap: nm, normalScale: new THREE.Vector2(0.6, 0.6), envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false, fog: false });
  const mesh = addMesh(g, geo, m);
  mesh.position.set((x0 + x1) / 2, y, (zf + zb) / 2); mesh.renderOrder = 4;
  world.anim.push((t) => { nm.offset.set(t * 0.02, t * 0.013); });
  return mesh;
}
function pebbles(g, x0, x1, z0, z1, yAt, n, s, cols, jitter = 0.2) {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (Math.random() - 0.5) * 0.25; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  geo.computeVertexNormals();
  const im = new THREE.InstancedMesh(geo, under(std({ roughness: 0.6, metalness: 0 })), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) {
    const x = srange(x0, x1), z = srange(z1, z0), r = s * srange(0.6, 1.4);
    e.set(sr3() * 3, sr3() * 3, sr3() * 3); q.setFromEuler(e);
    m.compose(new THREE.Vector3(x, yAt(x, z) + r * jitter, z), q, new THREE.Vector3(r * 1.3, r * 0.75, r));
    im.setMatrixAt(i, m);
    c.set(cols[Math.floor(sr3() * cols.length)]).offsetHSL(0, 0, (sr3() - 0.5) * 0.08); im.setColorAt(i, c);
  }
  im.receiveShadow = true; im.castShadow = false;
  g.add(im);
  return im;
}
function rockGeo(detail = 2) {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const p = geo.attributes.position, o = Math.random() * 10;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.75 + fbm(x * 1.3 + o, y * 1.3 + z) * 0.6;
    p.setXYZ(i, x * k, Math.max(-0.2, y * k), z * k);
  }
  geo.computeVertexNormals();
  return geo;
}
function rocks(g, x0, x1, z0, z1, yAt, n, s, mat) {
  mat = mat || under(std({ map: texRepeat(TEX.rock, 1, 1), roughness: 0.9 }));
  for (let i = 0; i < n; i++) {
    const m = addMesh(g, rockGeo(2), mat, { shadow: true, receive: true });
    const x = srange(x0, x1), z = srange(z1, z0), r = s * srange(0.6, 1.5);
    m.scale.set(r * srange(1, 1.6), r * srange(0.6, 1), r); m.rotation.y = sr3() * 6;
    m.position.set(x, yAt(x, z) - r * 0.15, z);
  }
}

// ---------- the pool
function buildPool(g, st) {
  sky(g);
  const surfY = wy(R.y), floorY = wy(R.y + R.h - 8), zf = 60, zb = -Math.max(700, W * 0.8);
  world.front = zf;
  const x0 = wx(R.x), x1 = wx(R.x + R.w), deckY = surfY + 10;
  // deck around the pool
  const deckM = above(std({ map: texRepeat(TEX.stone, 1, 1), roughness: 0.8 }));
  const deck = (xa, xb, za, zb2) => {
    const geo = new THREE.BoxGeometry(xb - xa, 30, za - zb2);
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (xb - xa) / 160, uv.getY(i) * (za - zb2) / 160);
    const m = addMesh(g, geo, deckM, { receive: true }); m.position.set((xa + xb) / 2, deckY - 15, (za + zb2) / 2);
  };
  deck(-W * 3, x0, 400, -6000); deck(x1, W * 3, 400, -6000); deck(x0, x1, zb, -6000);
  // lawn and hedge beyond the deck
  const lawn = addMesh(g, new THREE.PlaneGeometry(W * 20, 20000), above(std({ map: texRepeat(TEX.grass, 60, 60), roughness: 1 })), { receive: true });
  lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, deckY - 1, -16000);
  const hedge = addMesh(g, new THREE.BoxGeometry(W * 8, 260, 200), above(std({ map: texRepeat(TEX.leaf, 30, 2), roughness: 1 })), { receive: true });
  hedge.position.set(0, deckY + 130, -6200);
  // tiled walls and floor
  const tileM = (w, h) => under(std({ map: texRepeat(TEX.tile, w / 140, h / 140), color: 0x9fd6ee, roughness: 0.25, envMapIntensity: 0.4 }));
  const back = addMesh(g, new THREE.PlaneGeometry(x1 - x0, deckY - floorY), tileM(x1 - x0, deckY - floorY), { receive: true });
  back.position.set((x0 + x1) / 2, (deckY + floorY) / 2, zb);
  for (const [x, r] of [[x0, Math.PI / 2], [x1, -Math.PI / 2]]) {
    const s = addMesh(g, new THREE.PlaneGeometry(zf - zb, deckY - floorY), tileM(zf - zb, deckY - floorY), { receive: true });
    s.rotation.y = r; s.position.set(x, (deckY + floorY) / 2, (zf + zb) / 2);
  }
  const fl = addMesh(g, new THREE.PlaneGeometry(x1 - x0, zf - zb), tileM(x1 - x0, zf - zb), { receive: true });
  fl.rotation.x = -Math.PI / 2; fl.position.set((x0 + x1) / 2, floorY, (zf + zb) / 2);
  const lane = addMesh(g, new THREE.PlaneGeometry((x1 - x0) * 0.8, 14), under(std({ color: 0x1d3f8a, roughness: 0.3 })));
  lane.rotation.x = -Math.PI / 2; lane.position.set((x0 + x1) / 2, floorY + 0.5, (zf + zb) / 2);
  causticLayer(new THREE.PlaneGeometry(x1 - x0, zf - zb), g, new THREE.Vector3((x0 + x1) / 2, floorY + 1, (zf + zb) / 2), new THREE.Euler(-Math.PI / 2, 0, 0), { op: 0.3 }).material.map.repeat.set((x1 - x0) / 260, (zf - zb) / 260);
  causticLayer(new THREE.PlaneGeometry(x1 - x0, surfY - floorY), g, new THREE.Vector3((x0 + x1) / 2, (surfY + floorY) / 2, zb + 1), new THREE.Euler(), { op: 0.15 });
  // the cut-open front: concrete edges beside and under the pool
  const conc = above(std({ map: texRepeat(TEX.stone, 1, 1), color: 0xd9d2c4, roughness: 0.9 }));
  for (const [a, b] of [[wx(0) - 200, x0], [x1, wx(W) + 200]]) { const m = addMesh(g, new THREE.BoxGeometry(b - a, deckY - wy(H + 40), 20), conc); m.position.set((a + b) / 2, (deckY + wy(H + 40)) / 2, zf + 10); }
  const under0 = addMesh(g, new THREE.BoxGeometry(x1 - x0, floorY - wy(H + 40), 20), conc); under0.position.set((x0 + x1) / 2, (floorY + wy(H + 40)) / 2, zf + 10);
  // water
  const tint = addMesh(g, waterFrontGeo(), new THREE.MeshBasicMaterial({ color: 0x1aa0d8, transparent: true, opacity: 0.3, depthWrite: false, fog: false }));
  tint.position.z = zf; tint.renderOrder = 6;
  surface(g, x0, x1, surfY, zf, zb, 0x7fdcff, 0.6);
  // ladder
  const chrome = above(std({ color: 0xdfe6ea, metalness: 1, roughness: 0.15 }));
  const lx = x1 - 50, lz = zb + 40;
  for (const dx of [0, 34]) {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(lx + dx, surfY - 120, lz + 6), new THREE.Vector3(lx + dx, deckY + 40, lz + 6), new THREE.Vector3(lx + dx, deckY + 70, lz - 30), new THREE.Vector3(lx + dx, deckY, lz - 60)]);
    addMesh(g, new THREE.TubeGeometry(c, 30, 3, 8), chrome, { shadow: true });
  }
  for (let i = 0; i < 3; i++) { const s = addMesh(g, new THREE.BoxGeometry(34, 4, 12), chrome); s.position.set(lx + 17, surfY - 20 - i * 34, lz + 6); }
  // umbrella and chair on the deck
  const ux = wx(W * 0.15), uz = zb - 220;
  const pole = addMesh(g, new THREE.CylinderGeometry(4, 4, 260, 10), above(std({ color: 0xf2f2f2, roughness: 0.4 })), { shadow: true }); pole.position.set(ux, deckY + 130, uz);
  const cloth = canvasTex(256, 64, (c2, w, h) => { for (let i = 0; i < 8; i++) { c2.fillStyle = i % 2 ? '#ffffff' : '#ff4f6d'; c2.fillRect(i * w / 8, 0, w / 8, h); } });
  const umb = addMesh(g, new THREE.ConeGeometry(170, 60, 16, 1, true), above(std({ map: cloth, side: THREE.DoubleSide, roughness: 0.8 })), { shadow: true });
  umb.position.set(ux, deckY + 270, uz);
  const cx = wx(W * 0.8), cz = zb - 260, chairM = above(std({ color: 0xffffff, roughness: 0.5 })), padM = above(std({ color: 0x3a8fd8, roughness: 0.8 }));
  const seat = addMesh(g, new THREE.BoxGeometry(170, 8, 60), padM, { shadow: true }); seat.position.set(cx, deckY + 30, cz);
  const backr = addMesh(g, new THREE.BoxGeometry(70, 8, 60), padM, { shadow: true }); backr.position.set(cx + 100, deckY + 55, cz); backr.rotation.z = 0.7;
  for (const dx of [-70, 70]) { const l = addMesh(g, new THREE.BoxGeometry(6, 30, 56), chairM); l.position.set(cx + dx, deckY + 15, cz); }
  // floaties
  const ringTex = canvasTex(128, 32, (c2, w, h) => { for (let i = 0; i < 8; i++) { c2.fillStyle = i % 2 ? '#fff' : '#ff5a7a'; c2.fillRect(i * w / 8, 0, w / 8, h); } });
  const ring = addMesh(g, new THREE.TorusGeometry(34, 11, 12, 32), above(std({ map: ringTex, roughness: 0.35 })), { shadow: true });
  ring.rotation.x = -Math.PI / 2;
  const ballTex = canvasTex(256, 128, (c2, w, h) => { ['#ff4d4d', '#ffffff', '#3fa9ff', '#ffffff', '#ffd23f', '#ffffff'].forEach((c, i) => { c2.fillStyle = c; c2.fillRect(i * w / 6, 0, w / 6, h); }); });
  const ball = addMesh(g, new THREE.SphereGeometry(18, 24, 16), above(std({ map: ballTex, roughness: 0.3 })), { shadow: true });
  world.anim.push((t) => {
    ring.position.set(wx(R.x + R.w * 0.62) + Math.sin(t * 0.3) * 30, surfY + 2 + Math.sin(t * 1.3) * 2, -180);
    ball.position.set(wx(R.x + R.w * 0.3) + Math.sin(t * 0.2 + 1) * 40, surfY + 12 + Math.sin(t * 1.7) * 2, -320);
    ball.rotation.y = t * 0.4; ball.rotation.z = Math.sin(t) * 0.2;
  });
  palms(g, deckY, [[wx(W * 0.02), -900], [wx(W * 0.97), -1300], [wx(W * 0.55), -3200]]);
  world.underTop = surfY; world.zBack = zb; world.zFront = zf;
  hemi.intensity = 1.0; hemi.color.set(0xdff2ff); hemi.groundColor.set(0x8aa07a); amb.intensity = 0.2; sun.intensity = 2.4;
}
function palms(g, y, spots) {
  const trunkM = above(std({ color: 0x8a6a45, roughness: 0.9 })), leafM = above(std({ map: TEX.leaf, side: THREE.DoubleSide, roughness: 0.8 }));
  const leafGeo = bladeGeo(0.22, 6, 0.9);
  for (const [x, z] of spots) {
    const pts = [0, 1, 2, 3, 4].map((i) => new THREE.Vector3(x + Math.sin(i * 0.5) * 30 * PS, y + i * 90 * PS, z));
    addMesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 12 * PS, 8), trunkM, { shadow: true });
    const top = pts[4];
    for (let i = 0; i < 9; i++) {
      const l = addMesh(g, leafGeo, leafM, { shadow: true });
      l.scale.set(300 * PS, 260 * PS, 300 * PS); l.position.copy(top);
      l.rotation.set(0, i / 9 * Math.PI * 2, -1.1 - sr3() * 0.4, 'YXZ');
    }
  }
}

// ---------- pond and lake share their ground: a basin cut open at the front
function basin(g, st, opt) {
  sky(g, opt.skyTop, opt.skyMid, opt.skyLow);
  const surfY = wy(R.y), zf = 40, zBack = -opt.depth;
  world.front = zf; world.underTop = surfY; world.zBack = zBack; world.zFront = zf;
  const bankY = surfY + 12;
  // ground height: the floor curve near the front, rising to the bank at the back and beyond the sides
  const fy = (x) => wy(floorAt(clamp(x + W / 2, 0, W)));
  const height = (x, z) => {
    const back = clamp((-z - opt.depth * 0.55) / (opt.depth * 0.45), 0, 1);
    const floorH = fy(x) + fbm(x / 120, z / 120) * opt.bump - opt.bump * 0.3;
    const outside = x < -W / 2 || x > W / 2 ? 1 : 0;
    let y = lerp(floorH, bankY + fbm(x / 300, z / 300) * 60, Math.pow(back, 1.6));
    if (outside) y = Math.max(y, bankY);
    if (z < -opt.depth) y = bankY + (fbm(x / 400, z / 400) - 0.4) * 80 + (-z - opt.depth) * 0.02;
    return y;
  };
  const cA = new THREE.Color(opt.floor), cB = new THREE.Color(opt.floor2), cG = new THREE.Color(0x5fae3e), cG2 = new THREE.Color(0x3f8a2e), cBank = new THREE.Color(opt.bank);
  const geo = terrain(-W / 2 - 1600, W / 2 + 1600, zf, -opt.depth - 6000, 140, 110, height, (c, x, y, z) => {
    if (y > surfY + 4) c.copy(cG).lerp(cG2, fbm(x / 90, z / 90));
    else if (y > surfY - 30) c.copy(cBank).lerp(cA, (surfY - y) / 30);
    else c.copy(cA).lerp(cB, fbm(x / 60, z / 60));
  });
  addMesh(g, geo, under(std({ vertexColors: true, map: texRepeat(TEX.sand, 1, 1), roughness: 0.95 })), { receive: true });
  causticLayer(geo, g).material.map.repeat.set(0.9, 0.9);
  // front cut: earth under the floor and under the banks
  cutFace(g, zf, texRepeat(opt.cut, 1, 1), (x) => Math.min(wy(floorAt(x)) + 0, bankY));
  // grass lip on top of the cut where it is bank
  // water: front tint and the surface
  const tint = addMesh(g, waterFrontGeo(), new THREE.MeshBasicMaterial({ color: st.water, transparent: true, opacity: 0.2, depthWrite: false, fog: false }));
  tint.position.z = zf + 1; tint.renderOrder = 6;
  surface(g, -W / 2 - 1600, W / 2 + 1600, surfY, zf, -opt.depth * 1.02, opt.surf, 0.72);
  return { surfY, bankY, height };
}
function buildPond(g, st) {
  const b = basin(g, st, { depth: 1100, bump: 18, floor: 0x5b4a35, floor2: 0x3e3324, bank: 0x6d5a3e, cut: TEX.soil, surf: 0x4fa79a, skyTop: 0x4a96e6, skyMid: 0xa6d8ff, skyLow: 0xeaf7ff });
  // trees on the banks behind
  for (let i = 0; i < 14; i++) tree(g, srange(-1, 1) * Math.max(W * 1.5, 1400), b.bankY, -srange(1500, 4200), srange(0.8, 1.6) * PS);
  // cattails and reeds at the edges
  reeds(g, b, 110);
  // lily pads with flowers
  const padTex = canvasTex(128, 128, (c2, w, h) => { const gr = c2.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, '#6fbf4a'); gr.addColorStop(1, '#2f7a2a'); c2.fillStyle = gr; c2.beginPath(); c2.arc(64, 64, 62, 0.25, Math.PI * 2 - 0.25); c2.lineTo(64, 64); c2.fill(); c2.strokeStyle = 'rgba(30,80,20,.5)'; for (let i = 0; i < 10; i++) { c2.beginPath(); c2.moveTo(64, 64); c2.lineTo(64 + Math.cos(i * 0.6 + 0.4) * 60, 64 + Math.sin(i * 0.6 + 0.4) * 60); c2.stroke(); } });
  const padM = above(std({ map: padTex, transparent: true, alphaTest: 0.5, roughness: 0.5, side: THREE.DoubleSide }));
  const petalM = above(std({ color: 0xffb7d5, roughness: 0.6, side: THREE.DoubleSide }));
  for (let i = 0; i < 9; i++) {
    const pad = addMesh(g, new THREE.PlaneGeometry(1, 1), padM, { receive: true });
    const s = srange(50, 90), x = wx(R.x + R.w * srange(0.08, 0.92)), z = -srange(20, 700);
    pad.scale.set(s, s, 1); pad.rotation.set(-Math.PI / 2, 0, sr3() * 6); pad.position.set(x, b.surfY + 1.5, z);
    world.anim.push((t) => { pad.position.y = b.surfY + 1.5 + Math.sin(t + i) * 0.8; });
    if (i % 2 === 0) {
      for (let k = 0; k < 8; k++) {
        const p = addMesh(g, new THREE.SphereGeometry(1, 10, 6), petalM);
        p.scale.set(5, 12, 3); p.position.set(x + Math.cos(k * 0.8) * 6, b.surfY + 9, z + Math.sin(k * 0.8) * 6); p.rotation.set(Math.sin(k * 0.8) * 0.6, 0, -Math.cos(k * 0.8) * 0.6);
      }
      const c = addMesh(g, new THREE.SphereGeometry(4, 10, 8), above(std({ color: 0xffe14d, emissive: 0x403000 }))); c.position.set(x, b.surfY + 8, z);
    }
  }
  rocks(g, -W / 2 - 50, W / 2 + 50, -200, -900, (x, z) => b.height(x, z), 6, unit * 0.9);
  hemi.intensity = 0.9; hemi.color.set(0xe8f6ff); hemi.groundColor.set(0x6a7a4a); amb.intensity = 0.15; sun.intensity = 2.6;
}
function buildLake(g, st) {
  const b = basin(g, st, { depth: 1700, bump: 26, floor: 0xcdb98e, floor2: 0x9a8a6a, bank: 0xb7a27c, cut: TEX.sand, surf: 0x3b8fae, skyTop: 0x3c84d8, skyMid: 0x9ccaf5, skyLow: 0xf0f8ff });
  // mountains far away
  const mGeoM = above(std({ vertexColors: true, roughness: 0.95, flatShading: false }));
  for (let i = 0; i < 9; i++) {
    const h = srange(1800, 4200), r = h * srange(1.1, 1.6);
    const geo = new THREE.ConeGeometry(r, h, 48, 12);
    const p = geo.attributes.position, cols = new Float32Array(p.count * 3), c = new THREE.Color(), o = sr3() * 100;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
      const n = fbm(x / 600 + o, z / 600 + y / 800) - 0.5;
      p.setXYZ(k, x * (1 + n * 0.5), y + n * 300, z * (1 + n * 0.5));
      const hy = (y + h / 2) / h + n * 0.3;
      c.set(hy > 0.68 ? 0xf6f8fa : hy > 0.35 ? 0x7a8696 : 0x5d6e5a); cols[k * 3] = c.r; cols[k * 3 + 1] = c.g; cols[k * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const m = addMesh(g, geo, mGeoM);
    m.position.set(srange(-1, 1) * 12000, b.bankY + h / 2 - 200, -srange(14000, 22000));
  }
  // pine forest along the far shore
  const trunk = above(std({ color: 0x5a3d22, roughness: 0.9 })), pine = above(std({ map: TEX.leaf, color: 0x7fae8f, roughness: 0.9 }));
  const coneGeo = new THREE.ConeGeometry(1, 1.4, 10);
  const n = 70, im = new THREE.InstancedMesh(coneGeo, pine, n * 3), mt = new THREE.Matrix4();
  let k = 0;
  for (let i = 0; i < n; i++) {
    const x = srange(-1, 1) * Math.max(W * 3, 3000), z = -srange(2200, 6500), s = srange(70, 150) * PS, y = b.height(x, z);
    for (let j = 0; j < 3; j++) { mt.makeScale(s * (1 - j * 0.25), s * (1 - j * 0.2), s * (1 - j * 0.25)); mt.setPosition(x, y + s * (0.9 + j * 0.65), z); im.setMatrixAt(k++, mt); }
  }
  im.castShadow = true; g.add(im);
  reeds(g, b, 50);
  // dock on the left, with posts down to the bottom
  const dw = Math.min(300, W * 0.32), dx0 = wx(W * 0.01), dz = -160, wood = above(std({ map: texRepeat(TEX.wood, 2, 1), roughness: 0.7 }));
  const plank = addMesh(g, new THREE.BoxGeometry(dw, 12, 140), wood, { shadow: true, receive: true }); plank.position.set(dx0 + dw / 2, b.surfY + 26, dz);
  for (let i = 0; i < 3; i++) for (const z of [dz - 60, dz + 60]) {
    const x = dx0 + 12 + i * (dw - 24) / 2, bot = wy(floorAt(x + W / 2)) - 20;
    const post = addMesh(g, new THREE.CylinderGeometry(7, 7, b.surfY + 26 - bot, 10), under(std({ map: TEX.wood, color: 0x7a5a3a, roughness: 0.9 })), { shadow: true });
    post.position.set(x, (b.surfY + 26 + bot) / 2, z);
  }
  // a sailboat bobbing on the water
  const boat = new THREE.Group(); g.add(boat);
  const hull = new THREE.Shape(); hull.moveTo(-60, 14); hull.lineTo(64, 14); hull.quadraticCurveTo(50, -12, 20, -14); hull.lineTo(-44, -14); hull.quadraticCurveTo(-60, -4, -60, 14);
  const hg = new THREE.ExtrudeGeometry(hull, { depth: 40, bevelEnabled: true, bevelThickness: 6, bevelSize: 4, bevelSegments: 3 }); hg.translate(0, 0, -20);
  addMesh(boat, hg, above(std({ color: 0xc0392b, roughness: 0.4 })), { shadow: true });
  const mast = addMesh(boat, new THREE.CylinderGeometry(2.5, 2.5, 150, 8), above(std({ color: 0x7a5230 })), { shadow: true }); mast.position.y = 88;
  const sailM = above(std({ color: 0xfafaf2, side: THREE.DoubleSide, roughness: 0.9 }));
  const s1 = new THREE.Shape(); s1.moveTo(4, 160); s1.lineTo(56, 24); s1.lineTo(4, 24);
  const s2 = new THREE.Shape(); s2.moveTo(-4, 150); s2.lineTo(-48, 24); s2.lineTo(-4, 24);
  addMesh(boat, new THREE.ShapeGeometry(s1), sailM, { shadow: true }); addMesh(boat, new THREE.ShapeGeometry(s2), above(std({ color: 0xffe27a, side: THREE.DoubleSide, roughness: 0.9 })), { shadow: true });
  world.anim.push((t) => {
    boat.position.set(wx(R.x + R.w * 0.72) + Math.sin(t * 0.07) * R.w * 0.12, b.surfY + 2 + Math.sin(t * 1.2) * 2, -520);
    boat.rotation.z = Math.sin(t * 1.2) * 0.04; boat.rotation.x = Math.sin(t * 0.9) * 0.03;
  });
  rocks(g, -W / 2, W / 2, -150, -1200, (x, z) => b.height(x, z), 9, unit * 1.1);
  hemi.intensity = 0.9; hemi.color.set(0xe5f2ff); hemi.groundColor.set(0x6a6a5a); amb.intensity = 0.15; sun.intensity = 2.6;
}
function reeds(g, b, n) {
  const geo = bladeGeo(0.06, 6, 0.6), m = swayMat({ color: 0x5c9a34, roughness: 0.7 }, 0.08);
  const im = new THREE.InstancedMesh(geo, m, n), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const top = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1, 3, 4, 8), above(std({ color: 0x6b4223, roughness: 0.9 })), n);
  for (let i = 0; i < n; i++) {
    const side = sr3() < 0.5 ? -1 : 1;
    const x = side * (W / 2 - srange(-60, 90)), z = -srange(160, 1500), y = Math.max(b.height(x, z), b.surfY - 40), h = srange(120, 220) * PS;
    e.set(srange(-0.12, 0.12), sr3() * 6, srange(-0.12, 0.12)); q.setFromEuler(e);
    mt.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(h, h, h)); im.setMatrixAt(i, mt);
    mt.compose(new THREE.Vector3(x, y + h * 0.85, z), q, new THREE.Vector3(5 * PS, 7 * PS, 5 * PS)); top.setMatrixAt(i, mt);
  }
  im.castShadow = true; g.add(im); if (b) g.add(top);
}
function tree(g, x, y, z, s) {
  const trunk = addMesh(g, new THREE.CylinderGeometry(12 * s, 18 * s, 220 * s, 8), above(std({ color: 0x5e4029, roughness: 0.9 })), { shadow: true });
  trunk.position.set(x, y + 110 * s, z);
  const leaf = above(std({ map: TEX.leaf, roughness: 0.85 }));
  for (let i = 0; i < 6; i++) {
    const f = addMesh(g, rockGeo(3), leaf, { shadow: true });
    const r = srange(70, 120) * s;
    f.scale.set(r, r * 0.85, r); f.position.set(x + srange(-80, 80) * s, y + 240 * s + srange(-30, 90) * s, z + srange(-60, 60) * s);
  }
}

// ---------- the ocean
function buildOcean(g, st) {
  sky(g, 0x2f7fd6, 0x8fcaf8, 0xe8f6ff);
  const surfY = wy(R.y), zf = 40, depth = 2400;
  world.front = zf; world.underTop = surfY; world.zBack = -depth; world.zFront = zf;
  // sun disc
  const sunD = addMesh(g, new THREE.CircleGeometry(700, 32), above(new THREE.MeshBasicMaterial({ color: 0xfff4c0 })));
  sunD.position.set(9000, surfY + 6000, -26000);
  // sand floor rolling away into the blue
  const fy = (x) => wy(floorAt(clamp(x + W / 2, 0, W)));
  const height = (x, z) => fy(x) + (fbm(x / 160, z / 160) - 0.5) * 40 - Math.max(0, -z - 300) * 0.05 + Math.sin(x / 90 + z / 140) * 4;
  const geo = terrain(-W / 2 - 2500, W / 2 + 2500, zf, -depth - 800, 140, 90, height, (c, x, y, z) => c.set(0xe9d3a2).lerp(new THREE.Color(0xbfa070), fbm(x / 70, z / 70)));
  addMesh(g, geo, under(std({ vertexColors: true, map: texRepeat(TEX.sand, 1, 1), roughness: 1 })), { receive: true });
  causticLayer(geo, g).material.map.repeat.set(0.8, 0.8);
  cutFace(g, zf, texRepeat(TEX.sand, 1, 1), (x) => wy(floorAt(x)));
  // the sea's surface out to the horizon
  surface(g, -40000, 40000, surfY, zf, -40000, 0x1f6fa8, 0.95);
  const tint = addMesh(g, waterFrontGeo(), new THREE.MeshBasicMaterial({ color: st.water, transparent: true, opacity: 0.2, depthWrite: false, fog: false }));
  tint.position.z = zf + 1; tint.renderOrder = 6;
  // reef: coral, sea fans and rocks
  const rockM = under(std({ map: texRepeat(TEX.rock, 1, 1), color: 0x8d8a8a, roughness: 0.95 }));
  rocks(g, -W / 2 - 300, W / 2 + 300, -120, -1600, height, 16, unit * 1.2, rockM);
  const coralCols = [0xff6b8a, 0xff9f43, 0xb36bff, 0xff5ac8, 0xffd23f, 0x5fd3c8];
  for (let i = 0; i < 26; i++) {
    const x = srange(-W / 2 - 200, W / 2 + 200), z = -srange(80, 1500);
    const c = coralModel(coralCols[i % coralCols.length], i % 3);
    const s = unit * srange(0.9, 1.8); c.scale.setScalar(s); c.position.set(x, height(x, z) - 2, z); c.rotation.y = sr3() * 6;
    g.add(c);
  }
  // a shy school of little fish far away
  const school = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 4, 6).rotateZ(-Math.PI / 2), under(std({ color: 0x9fc8e8, metalness: 0.6, roughness: 0.3 })), 60);
  const sm = new THREE.Matrix4(), offs = [...Array(60)].map(() => [srange(-1, 1) * 160, srange(-1, 1) * 60, srange(-1, 1) * 120, sr3() * 6]);
  g.add(school);
  world.anim.push((t) => {
    const cx = Math.sin(t * 0.05) * W * 0.8, cy = surfY - H * 0.25, cz = -1300;
    offs.forEach(([a, b2, c, p], i) => { sm.makeScale(5, 5, 5); sm.setPosition(cx + a + Math.sin(t + p) * 10, cy + b2 + Math.sin(t * 1.3 + p) * 8, cz + c); school.setMatrixAt(i, sm); });
    school.instanceMatrix.needsUpdate = true;
  });
  hemi.intensity = 0.9; hemi.color.set(0xdff2ff); hemi.groundColor.set(0x2a5a7a); amb.intensity = 0.25; sun.intensity = 2.5;
}
function coralModel(col, type) {
  const g = new THREE.Group(), m = under(std({ color: col, roughness: 0.75 }));
  if (type === 0) {   // branching coral
    const br = (p, dir, len, r, d) => {
      const end = p.clone().addScaledVector(dir, len);
      const cyl = addMesh(g, new THREE.CylinderGeometry(r * 0.7, r, len, 7), m, { shadow: true });
      cyl.position.copy(p).lerp(end, 0.5); cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      if (d > 0) for (let i = 0; i < 2; i++) { const nd = dir.clone().add(new THREE.Vector3(srange(-0.7, 0.7), 0.3, srange(-0.7, 0.7))).normalize(); br(end, nd, len * 0.75, r * 0.7, d - 1); }
      else { const tip = addMesh(g, new THREE.SphereGeometry(r * 0.8, 8, 6), m); tip.position.copy(end); }
    };
    br(new THREE.Vector3(), new THREE.Vector3(0, 1, 0), 0.5, 0.09, 3);
  } else if (type === 1) {   // brain coral
    const b = addMesh(g, rockGeo(3), m, { shadow: true }); b.scale.set(0.5, 0.35, 0.5);
  } else {   // sea fan
    const fan = addMesh(g, new THREE.CircleGeometry(0.6, 24, 0, Math.PI), swayMat({ color: col, roughness: 0.8, transparent: true, opacity: 0.9 }, 0.05), { shadow: true });
    fan.position.y = 0.02;
  }
  return g;
}

// ---------- plants that sway (from the game's list, plus more further back)
function buildPlants(g) {
  const kind = world.kind;
  if (kind === 'pool') return;
  const list = [];
  for (const p of plants) list.push({ x: wx(p.x), z: -srange(world.kind === 'tank' ? 10 : 60, world.kind === 'tank' ? Math.abs(world.zBack) * 0.8 : 420), h: p.h, kind: p.kind });
  if (kind !== 'tank') for (let i = 0; i < 26; i++) list.push({ x: srange(-W / 2, W / 2), z: -srange(250, 1300), h: srange(0.2, 0.6) * H, kind: kind === 'ocean' && sr3() < 0.5 ? 'kelp' : 'weed' });
  const blade = bladeGeo(0.09, 8, 0.7), kelp = bladeGeo(0.05, 14, 0.4);
  const weedM = swayMat({ color: 0xffffff, roughness: 0.6 }, 0.2), kelpM = swayMat({ color: 0x5d6a1c, roughness: 0.55 }, 0.1);
  const weeds = list.filter((p) => p.kind !== 'kelp'), kelps = list.filter((p) => p.kind === 'kelp');
  const per = 5;
  const im = new THREE.InstancedMesh(blade, weedM, weeds.length * per), km = new THREE.InstancedMesh(kelp, kelpM, Math.max(1, kelps.length * 4));
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  const greens = [0x3fae4a, 0x2e8b3e, 0x5cc45a, 0x6bbf3a, 0x2f9a6a, 0x7fbf3f];
  const floorY = (x, z) => world.kind === 'tank' ? wy(floorAt(R.x + 1)) : wy(floorAt(clamp(x + W / 2, 0, W))) + (z < -300 ? -(-z - 300) * 0.05 : 0);
  let k = 0;
  for (const p of weeds) {
    const base = greens[Math.floor(sr3() * greens.length)];
    for (let i = 0; i < per; i++) {
      e.set(srange(-0.25, 0.25), sr3() * 6, srange(-0.25, 0.25)); q.setFromEuler(e);
      const h = p.h * srange(0.6, 1.1);
      mt.compose(new THREE.Vector3(p.x + srange(-8, 8), floorY(p.x, p.z) - 3, p.z + srange(-8, 8)), q, new THREE.Vector3(h, h, h));
      im.setMatrixAt(k, mt); c.set(base).offsetHSL(0, 0, (sr3() - 0.5) * 0.1); im.setColorAt(k, c); k++;
    }
  }
  im.castShadow = true; im.receiveShadow = true; g.add(im);
  k = 0;
  for (const p of kelps) for (let i = 0; i < 2; i++) {
    e.set(srange(-0.08, 0.08), sr3() * 6, srange(-0.08, 0.08)); q.setFromEuler(e);
    const h = (wy(R.y) - floorY(p.x, p.z)) * srange(0.7, 0.98);
    mt.compose(new THREE.Vector3(p.x + srange(-14, 14), floorY(p.x, p.z) - 3, p.z + srange(-14, 14)), q, new THREE.Vector3(h * 1.2, h, h)); km.setMatrixAt(k++, mt);
  }
  km.count = k; km.castShadow = true; g.add(km);
}
function buildRays(g) {
  const m = new THREE.MeshBasicMaterial({ map: TEX.ray, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.12, side: THREE.DoubleSide });
  const top = world.underTop, len = (world.kind === 'tank' ? R.h : H - R.y) * 1.2;
  for (let i = 0; i < 7; i++) {
    const r = addMesh(g, new THREE.PlaneGeometry(1, 1), m.clone());
    const w = srange(40, 120);
    r.scale.set(w, len, 1); r.rotation.z = -0.25; r.renderOrder = 3;
    const x = wx(R.x + R.w * srange(0, 1)), z = world.kind === 'tank' ? srange(world.zBack + 20, 0) : -srange(0, 600);
    r.position.set(x + len * 0.12, top - len / 2, z);
    world.rays.push({ mesh: r, ph: sr3() * 6 });
  }
}

// ---------------------------------------------------------------- fish
const geoCache = {}, matCache = {};
// A fish body: a tube that is round at the nose and thin at the tail. u runs tail to nose,
// v up the side, so the game's 2D colour patterns can be painted straight onto it.
function bodyGeo(h, w, opt = {}) {
  const key = `b${h}|${w}|${JSON.stringify(opt)}`;
  if (geoCache[key]) return geoCache[key];
  const NU = 40, NV = 28, pos = [], uv = [], idx = [];
  for (let i = 0; i <= NU; i++) {
    const t = i / NU;
    // from the tail stalk up to the deepest point, then a rounded head to the snout
    const pk = opt.peak || 0.6;
    let env = t < pk ? Math.pow(Math.sin(Math.PI / 2 * t / pk), opt.back || 1.1) : Math.pow(Math.cos(Math.PI / 2 * (t - pk) / (1 - pk)), opt.head || 0.6);
    env = Math.max(env, (opt.tail || 0.07) * (t < 0.25 ? 1 : 0));
    if (t === 1) env = 0;
    const yo = (opt.drop || 0) * Math.sin(Math.PI * t) * h;
    for (let j = 0; j <= NV; j++) {
      const a = j / NV * Math.PI * 2;
      const y = Math.cos(a) * h * 0.5 * env + yo, z = Math.sin(a) * w * 0.5 * env * (0.75 + 0.25 * Math.abs(Math.cos(a)));
      pos.push(t - 0.5, y, z);
      uv.push(t, 0.5 + y / h);
    }
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = i * (NV + 1) + j, b = a + NV + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  g.userData.keep = true;
  return (geoCache[key] = g);
}
// The skin: the 2D pattern, a darker back, a pale belly, little scales and a lateral line.
function skinTex(sp, scales = true) {
  const key = 'skin' + sp.id;
  if (matCache[key]) return matCache[key];
  const [main, belly] = sp.c;
  const map = canvasTex(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, shade(main, -0.28)); gr.addColorStop(0.35, main); gr.addColorStop(0.62, main); gr.addColorStop(0.85, belly); gr.addColorStop(1, belly);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h / 2);
    try { pattern(g, sp, w, h); } catch (e) {}
    g.restore();
    if (scales) {
      g.strokeStyle = 'rgba(0,0,0,.09)'; g.lineWidth = 1.2;
      for (let y = -6; y < h + 6; y += 9) for (let x = (y / 9 % 2) * 6; x < w; x += 12) { g.beginPath(); g.arc(x, y, 7, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,.08)';
      for (let y = -6; y < h + 6; y += 9) for (let x = (y / 9 % 2) * 6 + 1; x < w; x += 12) { g.beginPath(); g.arc(x, y - 1, 6, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke(); }
      g.strokeStyle = 'rgba(40,40,40,.2)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(w * 0.05, h * 0.47); g.quadraticCurveTo(w * 0.5, h * 0.36, w * 0.82, h * 0.42); g.stroke();
    }
    // gill line
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(w * 0.76, h * 0.25); g.quadraticCurveTo(w * 0.72, h * 0.5, w * 0.76, h * 0.75); g.stroke();
  });
  return (matCache[key] = map);
}
function shade(hex, k) { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k * 0.5); return '#' + c.getHexString(); }
function skinMat(sp, opt = {}) {
  const key = 'm' + sp.id + (opt.rubber ? 'r' : '');
  if (matCache[key]) return matCache[key];
  const m = new THREE.MeshPhysicalMaterial({
    map: skinTex(sp, !opt.rubber), roughness: opt.rubber ? 0.38 : 0.32, metalness: 0, clearcoat: opt.rubber ? 0.5 : 0.9, clearcoatRoughness: 0.25,
    iridescence: opt.rubber ? 0 : (opt.irid ?? 0.15), iridescenceIOR: 1.5, envMapIntensity: 0.9,
  });
  return (matCache[key] = m);
}
function finMat(col, op = 0.82) {
  const key = 'fin' + col + op;
  if (matCache[key]) return matCache[key];
  const map = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5;
    for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, i / 17 * h); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,.12)';
    for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, i / 17 * h + 3); g.stroke(); }
  });
  const m = new THREE.MeshPhysicalMaterial({ map, color: 0xffffff, transparent: true, opacity: op, side: THREE.DoubleSide, roughness: 0.4, depthWrite: false, sheen: 0.3, envMapIntensity: 0.8 });
  return (matCache[key] = m);
}
function shapeGeo(pts, curve = true) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
  if (curve) for (let i = 1; i < pts.length - 1; i += 2) s.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  else for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  const g = new THREE.ShapeGeometry(s, 10);
  // planar uv across the fin (rays fan out from its root)
  g.computeBoundingBox(); const bb = g.boundingBox, uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - bb.min.x) / (bb.max.x - bb.min.x || 1), (p.getY(i) - bb.min.y) / (bb.max.y - bb.min.y || 1));
  return g;
}
function eyes(parent, x, y, r, halfW, iris = 0xd8b04a) {
  const im = matCache['iris' + iris] || (matCache['iris' + iris] = new THREE.MeshPhysicalMaterial({ color: iris, roughness: 0.25, metalness: 0.4, clearcoat: 1 }));
  const pm = matCache.pupil || (matCache.pupil = new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 }));
  const sg = geoCache.eye || (geoCache.eye = new THREE.SphereGeometry(1, 16, 12)); sg.userData.keep = true;
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(sg, im); e.scale.set(r, r, r * 0.55); e.position.set(x, y, s * halfW); parent.add(e);
    const p = new THREE.Mesh(sg, pm); p.scale.set(r * 0.58, r * 0.58, r * 0.3); p.position.set(x + r * 0.06, y, s * (halfW + r * 0.32)); parent.add(p);
  }
}
// Builds a creature, about 1 unit long, facing +x. Returns its root group and how to animate it.
function makeCreature(sp) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const parts = { root, body, sp, tail: null, fins: [], pecs: [], extra: null };
  const shape = sp.shape;
  if (!shape || shape === 'dolphin' || shape === 'shark' || shape === 'whale') genericFish(parts);
  else if (shape === 'puffer') puffer(parts);
  else if (shape === 'turtle') turtle(parts);
  else if (shape === 'frog') frog(parts);
  else if (shape === 'axolotl') axolotl(parts);
  else if (shape === 'seahorse') seahorse(parts);
  else if (shape === 'jelly') jelly(parts);
  else if (shape === 'octo') octo(parts);
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  return parts;
}
function genericFish(P) {
  const sp = P.sp, big = sp.shape;
  const h = big === 'whale' ? 0.36 : big === 'shark' ? 0.27 : big === 'dolphin' ? 0.26 : sp.h, w = big ? h * 0.9 : h * (sp.h > 0.8 ? 0.28 : 0.5);
  const geo = bodyGeo(h, w, big === 'whale' ? { peak: 0.68, head: 0.35, back: 0.9, tail: 0.1, drop: -0.04 } : big === 'shark' ? { peak: 0.62, head: 0.7, back: 1.2, tail: 0.08 } : big ? { peak: 0.62, head: 0.75, back: 1.1, tail: 0.08 } : { peak: sp.h > 0.6 ? 0.55 : 0.6, head: 0.55, back: 1.1, tail: 0.1 });
  const mat = skinMat(sp, { rubber: !!big, irid: sp.id === 'tetra' || sp.id === 'trout' || sp.id === 'betta' ? 0.8 : 0.15 });
  const b = new THREE.Mesh(geo, mat); P.body.add(b);
  const fc = sp.c[2], fm = finMat(fc, big ? 1 : 0.82);
  // tail
  const tail = new THREE.Group(); tail.position.set(-0.43, 0, 0); P.body.add(tail); P.tail = tail;
  const ts = sp.fins === 'fan' ? 1.7 : sp.fins === 'flowy' ? 2 : 1;
  let tg;
  if (big === 'shark') tg = shapeGeo([[0.04, 0], [-0.04, 0.12], [-0.16, 0.3], [-0.12, 0.1], [-0.12, 0], [-0.1, -0.06], [-0.13, -0.15], [-0.05, -0.04], [0.04, 0]]);
  else if (big) { tg = shapeGeo([[0.04, 0], [-0.04, 0.03], [-0.15, 0.17], [-0.1, 0], [-0.15, -0.17], [-0.04, -0.03], [0.04, 0]]); tg.rotateX(Math.PI / 2); }
  else tg = shapeGeo([[0.05, 0], [-0.1 * ts, 0.25 * h * ts], [-0.2 * ts, 0.42 * h * ts], [-0.13 * ts, 0], [-0.2 * ts, -0.42 * h * ts], [-0.1 * ts, -0.25 * h * ts], [0.05, 0]]);
  const tm = new THREE.Mesh(tg, big ? mat : fm); tail.add(tm);
  if (big) tm.material = new THREE.MeshPhysicalMaterial({ color: sp.c[2], roughness: 0.4, clearcoat: 0.4, side: THREE.DoubleSide });
  P.flukes = !!big && big !== 'shark';
  // dorsal and belly fins
  const fin = (pts, mat2 = fm) => { const m = new THREE.Mesh(shapeGeo(pts), mat2); P.body.add(m); P.fins.push(m); return m; };
  const top = h * 0.42;
  if (big === 'shark') fin([[0.02, top * 0.8], [-0.04, top * 2.6], [-0.1, top * 2.8], [-0.07, top * 1.5], [-0.14, top * 0.8]], tm.material);
  else if (big === 'dolphin') fin([[0.02, top * 0.85], [-0.02, top * 2.2], [-0.12, top * 2.2], [-0.08, top * 1.4], [-0.14, top * 0.7]], tm.material);
  else if (big === 'whale') fin([[-0.18, top * 0.6], [-0.22, top * 1.0], [-0.27, top * 1.0], [-0.25, top * 0.7], [-0.29, top * 0.5]], tm.material);
  else if (sp.fins === 'tall') { fin([[0.05, top], [-0.05, top * 3.2], [-0.42, top * 2.9], [-0.25, top * 1.4], [-0.3, top * 0.3]]); fin([[0.05, -top], [-0.05, -top * 3.2], [-0.42, -top * 2.9], [-0.25, -top * 1.4], [-0.3, -top * 0.3]]); }
  else if (sp.fins === 'flowy') { fin([[0.1, top * 0.9], [-0.15, top * 2.4], [-0.5, top * 1.6], [-0.35, top * 0.9], [-0.35, top * 0.2]]); fin([[0.1, -top * 0.9], [-0.15, -top * 2.6], [-0.5, -top * 1.8], [-0.35, -top * 0.9], [-0.35, -top * 0.2]]); }
  else { fin([[0.14, top * 0.9], [0.02, top * 2.1], [-0.18, top * 1.0], [-0.2, top * 0.6], [-0.22, top * 0.75]]); fin([[-0.06, -top * 0.85], [-0.12, -top * 1.6], [-0.26, -top * 0.75], [-0.25, -top * 0.7], [-0.27, -top * 0.6]]); }
  // side fins
  const pg = big ? shapeGeo([[0, 0], [-0.04, -0.06], [-0.12, -0.16], [-0.08, -0.05], [-0.04, 0]]) : shapeGeo([[0, 0], [-0.06, -0.05], [-0.14, -0.04], [-0.08, 0.02], [0, 0]]);
  for (const s of [-1, 1]) {
    const pv = new THREE.Group(); pv.position.set(big === 'whale' ? 0.16 : 0.12, -h * 0.12, s * w * 0.42); P.body.add(pv);
    const m = new THREE.Mesh(pg, big ? tm.material : fm); m.rotation.x = s * 0.5; pv.add(m); pv.userData.s = s; P.pecs.push(pv);
  }
  const er = big === 'whale' ? 0.016 : big ? 0.02 : Math.max(0.03, h * 0.095);
  eyes(P.body, big === 'whale' ? 0.3 : 0.33, big === 'whale' ? -h * 0.06 : h * 0.07, er, w * (big ? 0.27 : 0.27), big ? 0x2a2a2a : sp.id === 'goldfish' ? 0xd8a040 : 0xc9c2a0);
  if (sp.whiskers) {
    const wm = new THREE.MeshStandardMaterial({ color: 0x3a2f25, roughness: 0.6 });
    for (const s of [-1, 1]) for (const k of [0, 1]) {
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0.48, -h * 0.05, s * 0.02), new THREE.Vector3(0.56, -h * (0.15 + k * 0.1), s * 0.05), new THREE.Vector3(0.58, -h * (0.4 + k * 0.15), s * 0.08)]);
      const m = new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.006, 5), wm); P.body.add(m);
    }
  }
  if (big === 'shark') {   // gill slits
    const gm = new THREE.MeshStandardMaterial({ color: 0x3d5468 });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.004, h * 0.32, 0.004), gm); m.position.set(0.22 - i * 0.025, 0, s * w * 0.34); P.body.add(m); }
  }
}
function puffer(P) {
  const sp = P.sp, geo = bodyGeo(0.72, 0.68, { peak: 0.55, head: 0.4, back: 0.5, tail: 0.12 });
  const b = new THREE.Mesh(geo, skinMat(sp, { irid: 0.1 })); P.body.add(b); P.bodyMesh = b;
  const sg = new THREE.ConeGeometry(0.012, 0.06, 5); sg.translate(0, 0.03, 0);
  const n = 70, sm = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: 0xc9a040, roughness: 0.5 }), n), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    const d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    q.setFromUnitVectors(up, d);
    mt.compose(new THREE.Vector3(d.x * 0.3, d.y * 0.33, d.z * 0.3), q, new THREE.Vector3(1, 1, 1)); sm.setMatrixAt(i, mt);
  }
  P.body.add(sm); P.spikes = sm;
  const tail = new THREE.Group(); tail.position.set(-0.36, 0, 0); P.body.add(tail); P.tail = tail;
  tail.add(new THREE.Mesh(shapeGeo([[0.04, 0], [-0.06, 0.12], [-0.12, 0.12], [-0.09, 0], [-0.12, -0.12], [-0.06, -0.12], [0.04, 0]]), finMat(sp.c[2])));
  for (const s of [-1, 1]) { const pv = new THREE.Group(); pv.position.set(0.1, 0, s * 0.24); P.body.add(pv); const m = new THREE.Mesh(shapeGeo([[0, 0], [-0.04, 0.06], [-0.1, 0.03], [-0.04, -0.03], [0, 0]]), finMat(sp.c[2])); m.rotation.x = s * 0.6; pv.add(m); pv.userData.s = s; P.pecs.push(pv); }
  eyes(P.body, 0.2, 0.08, 0.06, 0.2, 0x7ac84a);
}
function turtle(P) {
  const skin = new THREE.MeshPhysicalMaterial({ color: 0x9cc77a, roughness: 0.55, clearcoat: 0.3 });
  const shellTex = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#6aa84a'); gr.addColorStop(1, '#2f5a22'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d8c27a'; g.lineWidth = 4;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const x = c * 46 + (r % 2) * 23, y = r * 70 + 20; g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2; g.lineTo(x + Math.cos(a) * 28, y + Math.sin(a) * 28); } g.stroke(); }
  });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: shellTex, roughness: 0.35, clearcoat: 0.8 }));
  shell.scale.set(1, 0.55, 0.85); shell.position.y = -0.02; P.body.add(shell);
  const plast = new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 8), new THREE.MeshStandardMaterial({ color: 0xd9c98a, roughness: 0.6 })); plast.scale.set(1, 0.12, 0.82); plast.position.y = -0.03; P.body.add(plast);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), skin); head.scale.set(1.35, 0.95, 0.9); head.position.set(0.4, 0.02, 0); P.body.add(head);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.14, 12), skin); neck.rotation.z = Math.PI / 2; neck.position.set(0.31, 0, 0); P.body.add(neck);
  eyes(P.body, 0.46, 0.05, 0.02, 0.07, 0x3a2a10);
  for (const [x, s, big] of [[0.16, 1, 1], [0.16, -1, 1], [-0.22, 1, 0], [-0.22, -1, 0]]) {
    const pv = new THREE.Group(); pv.position.set(x, -0.03, s * 0.24); P.body.add(pv);
    const f = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), skin); f.scale.set(big ? 0.07 : 0.05, 0.02, big ? 0.17 : 0.09); f.position.set(-0.03, 0, s * (big ? 0.13 : 0.07)); pv.add(f);
    pv.userData.s = s; pv.userData.big = big; P.pecs.push(pv);
  }
}
function frog(P) {
  const m = new THREE.MeshPhysicalMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#4fbf33'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f8a1e'; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h * 0.6, 4 + Math.random() * 10, 0, 7); g.fill(); } g.fillStyle = '#d4f59a'; g.fillRect(0, h * 0.7, w, h * 0.3); }), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 28, 18), m); b.scale.set(1.35, 0.7, 0.85); P.body.add(b);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), m); head.scale.set(1.2, 0.7, 1.1); head.position.set(0.24, 0.03, 0); P.body.add(head);
  for (const s of [-1, 1]) {
    const bump = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), m); bump.position.set(0.27, 0.11, s * 0.08); P.body.add(bump);
  }
  eyes(P.body, 0.29, 0.13, 0.038, 0.11, 0xd4b03a);
  const leg = new THREE.MeshPhysicalMaterial({ color: 0x3d9a22, roughness: 0.35, clearcoat: 0.8 });
  P.legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(-0.22, -0.04, s * 0.12); P.body.add(hip);
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.16, 4, 8), leg); th.rotation.z = Math.PI / 2; th.position.x = -0.09; hip.add(th);
    const knee = new THREE.Group(); knee.position.x = -0.19; hip.add(knee);
    const sh = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.16, 4, 8), leg); sh.rotation.z = Math.PI / 2; sh.position.x = -0.09; knee.add(sh);
    const ft = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 6), leg); ft.scale.set(1.3, 0.25, 1); ft.position.x = -0.2; knee.add(ft);
    P.legs.push({ hip, knee, s });
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.1, 4, 8), leg); arm.position.set(0.14, -0.1, s * 0.12); arm.rotation.set(s * 0.4, 0, 0.6); P.body.add(arm);
  }
}
function axolotl(P) {
  const sp = P.sp;
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffbfd2, roughness: 0.35, clearcoat: 0.6, sheen: 0.6, sheenColor: new THREE.Color(0xffffff) });
  const b = new THREE.Mesh(bodyGeo(0.2, 0.2, { peak: 0.75, head: 0.4, back: 0.8, tail: 0.08 }), m); b.scale.set(0.85, 1, 1); b.position.x = -0.04; P.body.add(b);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), m); head.scale.set(1, 0.72, 1.15); head.position.set(0.32, 0.01, 0); P.body.add(head);
  eyes(P.body, 0.39, 0.04, 0.018, 0.1, 0x222222);
  const gm = new THREE.MeshStandardMaterial({ color: 0xff5f8f, roughness: 0.5 });
  P.gills = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); g.position.set(0.27, 0.04 + (1 - i) * 0.03, s * 0.11); g.rotation.set(s * (0.8 + i * 0.35), 0, 0.5 - i * 0.4); P.body.add(g);
    const st = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.11, 3, 6), gm); st.position.y = 0.06; g.add(st);
    for (let k = 0; k < 4; k++) { const fr = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), gm); fr.scale.set(1, 1.8, 0.6); fr.position.set(0.012, 0.03 + k * 0.025, 0); g.add(fr); }
    P.gills.push(g);
  }
  const tail = new THREE.Group(); tail.position.set(-0.4, 0, 0); P.body.add(tail); P.tail = tail;
  tail.add(new THREE.Mesh(shapeGeo([[0.25, 0.08], [0.05, 0.12], [-0.18, 0], [0.05, -0.08], [0.25, -0.05]]), new THREE.MeshPhysicalMaterial({ color: 0xffd9e5, transparent: true, opacity: 0.85, side: THREE.DoubleSide, roughness: 0.4 })));
  for (const [x, s] of [[0.18, 1], [0.18, -1], [-0.2, 1], [-0.2, -1]]) {
    const pv = new THREE.Group(); pv.position.set(x, -0.06, s * 0.08); P.body.add(pv);
    const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.08, 3, 6), m); l.position.y = -0.05; pv.add(l); pv.userData.s = s; P.pecs.push(pv);
  }
}
function seahorse(P) {
  const sp = P.sp;
  const pts = [[0.02, -0.28], [0.07, -0.12], [0.02, 0.08], [-0.06, 0.22], [-0.02, 0.36], [0.1, 0.4], [0.14, 0.32], [0.06, 0.3]].map(([x, y]) => new THREE.Vector3(x, -y, 0));
  const curve = new THREE.CatmullRomCurve3(pts);
  const tube = new THREE.TubeGeometry(curve, 60, 1, 12);
  const p = tube.attributes.position, nrm = tube.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const seg = Math.floor(i / 13) / 60, c = curve.getPointAt(Math.min(1, seg));
    const r = seg < 0.45 ? 0.09 * Math.sin(Math.PI * (0.15 + seg * 1.6)) + 0.03 : 0.06 * (1 - (seg - 0.45) / 0.55) + 0.008;
    const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).sub(c).normalize().multiplyScalar(r);
    p.setXYZ(i, c.x + v.x, c.y + v.y, c.z + v.z * 0.8);
  }
  tube.computeVertexNormals();
  const m = new THREE.MeshPhysicalMaterial({ map: canvasTex(128, 512, (g, w, h) => { g.fillStyle = sp.c[0]; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,60,0,.35)'; for (let y = 0; y < h; y += 10) g.fillRect(0, y, w, 3); }), roughness: 0.4, clearcoat: 0.7 });
  P.body.add(new THREE.Mesh(tube, m));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 12), m); head.position.set(0.02, 0.29, 0); P.body.add(head);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.16, 10), m); snout.rotation.z = Math.PI / 2 + 0.25; snout.position.set(0.12, 0.27, 0); P.body.add(snout);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 6), m); crown.position.set(-0.01, 0.38, 0); P.body.add(crown);
  eyes(P.body, 0.04, 0.3, 0.02, 0.055, 0x6a3a00);
  const fin = new THREE.Group(); fin.position.set(-0.08, 0.05, 0); P.body.add(fin); P.tail = fin;
  fin.add(new THREE.Mesh(shapeGeo([[0, 0.06], [-0.08, 0.04], [-0.06, 0], [-0.08, -0.04], [0, -0.06]]), finMat(sp.c[2], 0.7)));
  P.upright = true;
}
function jelly(P) {
  const sp = P.sp;
  const prof = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI / 2; prof.push(new THREE.Vector2(Math.sin(a) * 0.3 * (1 + (i > 13 ? (i - 13) * 0.03 : 0)), Math.cos(a) * 0.24)); }
  const bell = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), new THREE.MeshPhysicalMaterial({ color: sp.c[0], emissive: 0x401030, transparent: true, opacity: 0.6, roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, sheen: 1, sheenColor: new THREE.Color(0xffffff) }));
  P.body.add(bell); P.bell = bell;
  const inner = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xff7ac0, emissive: 0x802050, transparent: true, opacity: 0.8 })); inner.position.y = 0.02; P.body.add(inner);
  // tentacles: thin lines that wave
  P.tent = [];
  const lm = new THREE.LineBasicMaterial({ color: 0xffb6e6, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2, n = 24, pos = new Float32Array(n * 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const line = new THREE.Line(geo, lm); P.body.add(line);
    P.tent.push({ geo, a, n, r: i % 2 ? 0.26 : 0.12, len: i % 2 ? 0.7 : 0.45 });
  }
  P.noYaw = true;
}
function octo(P) {
  const sp = P.sp;
  const m = new THREE.MeshPhysicalMaterial({ map: canvasTex(256, 256, (g, w, h) => { g.fillStyle = sp.c[0]; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,${180 + Math.random() * 60},${160 + Math.random() * 40},.35)`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 4, 0, 7); g.fill(); } }), roughness: 0.35, clearcoat: 0.8, sheen: 0.4 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 28, 20), m); head.scale.set(1.05, 1.25, 1); head.position.set(-0.05, 0.1, 0); head.rotation.z = 0.35; P.body.add(head);
  eyes(P.body, 0.1, 0.02, 0.04, 0.13, 0xf0d070);
  P.arms = [];
  const sucker = new THREE.MeshStandardMaterial({ color: 0xffd2c4, roughness: 0.6 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, pv = new THREE.Group(); pv.position.set(Math.cos(a) * 0.07, -0.06, Math.sin(a) * 0.07); P.body.add(pv);
    const segs = [];
    let parent = pv;
    for (let k = 0; k < 6; k++) {
      const r = 0.045 * (1 - k / 7);
      const s = new THREE.Group(); s.position.y = k ? -0.07 : 0; parent.add(s);
      const c = new THREE.Mesh(new THREE.CapsuleGeometry(r, 0.05, 3, 8), m); c.position.y = -0.035; s.add(c);
      if (k > 0) { const su = new THREE.Mesh(new THREE.SphereGeometry(r * 0.45, 6, 4), sucker); su.position.set(Math.cos(a) * r, -0.035, Math.sin(a) * r); s.add(su); }
      segs.push(s); parent = s;
    }
    pv.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
    P.arms.push({ segs, a });
  }
  P.noYaw = false;
}

// Moves a fish's model to match the game, and animates fins and tails.
function poseFish(f, v, dt) {
  const L = fishSize(f), P = v.parts, t = f.t, sp = f.sp;
  const z = v.z;
  P.root.position.set(wx(f.x), wy(f.y), z);
  P.root.scale.setScalar(L);
  // turning: f.fx goes from 1 (facing right) to -1 (facing left)
  if (!P.noYaw) P.root.rotation.y = (1 - clamp(f.fx, -1, 1)) / 2 * Math.PI;
  let pitch = 0;
  if (f.jump) pitch = -Math.atan2(f.vy, Math.abs(f.vx));
  else if (!P.upright && !P.noYaw) pitch = clamp(-Math.atan2(f.vy, Math.abs(f.vx) + 1) * 0.5, -0.45, 0.45);
  v.pitch += (pitch - v.pitch) * Math.min(1, dt * 6);
  P.body.rotation.z = v.pitch;
  const speed = Math.hypot(f.vx, f.vy) / (unit * 1.2), beat = 6 + sp.spd * 3 + speed * 4;
  v.ph += dt * beat;
  const wag = Math.sin(v.ph);
  if (P.tail) {
    if (P.flukes) { P.tail.rotation.z = wag * 0.28; P.body.rotation.y = 0; }
    else if (sp.shape === 'seahorse') P.tail.rotation.y = Math.sin(t * 14) * 0.6;
    else { P.tail.rotation.y = wag * (0.35 + speed * 0.2); P.body.rotation.y = -wag * 0.06; }
  }
  for (const pv of P.pecs) {
    const s = pv.userData.s;
    if (sp.shape === 'turtle') pv.rotation.set(s * (Math.sin(t * 2.6 + (pv.userData.big ? 0 : 1.5)) * 0.6), Math.sin(t * 2.6) * 0.4 * s, 0);
    else if (sp.shape === 'axolotl') pv.rotation.z = Math.sin(t * 5 + s) * 0.5 + 0.4;
    else pv.rotation.y = s * (0.4 + Math.sin(t * 7 + s) * 0.35);
  }
  if (P.fins.length && sp.fins) for (const m of P.fins) m.rotation.y = Math.sin(t * 2) * 0.15;
  if (P.spikes) { const k = 1 + f.puff * 0.55; P.body.scale.setScalar(k); P.spikes.scale.setScalar(0.3 + f.puff * 0.9); }
  if (P.legs) { const k = (Math.sin(t * 5) + 1) / 2; for (const l of P.legs) { l.hip.rotation.y = l.s * (0.3 + k * 0.5); l.knee.rotation.y = -l.s * (0.4 + (1 - k) * 1.4); } }
  if (P.gills) P.gills.forEach((g, i) => { g.rotation.y = Math.sin(t * 3 + i) * 0.12; });
  if (P.arms) for (const a of P.arms) a.segs.forEach((s, k) => { s.rotation.x = Math.sin(t * 2.2 + a.a * 2 + k * 0.6) * 0.22; s.rotation.z = Math.cos(t * 1.8 + a.a + k * 0.5) * 0.18; });
  if (P.bell) {
    const pulse = 1 + Math.sin(t * 2.5) * 0.09;
    P.bell.scale.set(pulse, 1 / pulse, pulse);
    for (const tn of P.tent) {
      const p = tn.geo.attributes.position;
      for (let i = 0; i < tn.n; i++) {
        const k = i / (tn.n - 1), y = -k * tn.len;
        p.setXYZ(i, Math.cos(tn.a) * tn.r * pulse * (1 - k * 0.3) + Math.sin(t * 2 + k * 6 + tn.a) * 0.04 * k, y + 0.02, Math.sin(tn.a) * tn.r * pulse * (1 - k * 0.3) + Math.cos(t * 1.7 + k * 5 + tn.a) * 0.04 * k);
      }
      p.needsUpdate = true;
    }
  }
  if (P.upright) P.root.rotation.z = Math.sin(t * 1.3) * 0.08;
}

// ---------------------------------------------------------------- decorations
const decorViews = [];
function buildDecor() {
  for (const d of decorViews) world.group.remove(d.g);
  decorViews.length = 0;
  const s = unit * 0.9 * Math.sqrt(HAB().scale);
  S.decor.forEach((id, i) => {
    const x = R.x + R.w * decorSpots[i % decorSpots.length];
    const g = decorModel(id);
    const z = -30 - (i % 3) * 35;
    const fy = world.kind === 'tank' ? wy(floorAt(x)) : wy(floorAt(x));
    g.scale.setScalar(s); g.position.set(wx(x), fy + 2, z); g.rotation.y = (i % 2 ? -0.35 : 0.35);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    world.group.add(g);
    decorViews.push({ g, id, i });
  });
  world.decorKey = S.decor.join(',');
}
function decorModel(id) {
  const g = new THREE.Group();
  const m = (p) => under(std(p));
  switch (id) {
    case 'plant': {
      const im = new THREE.InstancedMesh(bladeGeo(0.18, 8, 0.6), swayMat({ color: 0x3fbf5a, roughness: 0.5 }, 0.25), 9), mt = new THREE.Matrix4(), q = new THREE.Quaternion();
      for (let i = 0; i < 9; i++) { q.setFromEuler(new THREE.Euler(rnd(-0.3, 0.3), rnd(0, 6), rnd(-0.3, 0.3))); const h = rnd(1.1, 1.8); mt.compose(new THREE.Vector3(rnd(-0.2, 0.2), 0, rnd(-0.2, 0.2)), q, new THREE.Vector3(h, h, h)); im.setMatrixAt(i, mt); }
      g.add(im); break;
    }
    case 'castle': {
      const stone = m({ map: texRepeat(TEX.stone, 2, 2), color: 0xc8b8e8, roughness: 0.85 }), roof = m({ color: 0xff6fb0, roughness: 0.5 });
      const keep = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.8), stone); keep.position.y = 0.4; g.add(keep);
      for (const x of [-0.6, 0.6]) {
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 1.3, 16), stone); t.position.set(x, 0.65, 0); g.add(t);
        const r = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 16), roof); r.position.set(x, 1.55, 0); g.add(r);
      }
      for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.8), stone); c.position.set(-0.42 + i * 0.21, 0.86, 0); g.add(c); }
      const door = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20, 1, false, 0, Math.PI), m({ color: 0x2a2040 })); door.rotation.set(Math.PI / 2, 0, Math.PI / 2); door.position.set(0, 0.2, 0.41); g.add(door);
      const dr = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.05), m({ color: 0x2a2040 })); dr.position.set(0, 0.1, 0.41); g.add(dr);
      break;
    }
    case 'chest': {
      const wood = m({ map: TEX.wood, roughness: 0.6 }), gold = m({ color: 0xffc928, metalness: 1, roughness: 0.25 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.7), wood); box.position.y = 0.25; g.add(box);
      for (const x of [-0.4, 0.4]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.72), gold); b.position.set(x, 0.25, 0); g.add(b); }
      const lid = new THREE.Group(); lid.position.set(0, 0.5, -0.35); g.add(lid);
      const lm = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.1, 16, 1, false, 0, Math.PI), wood); lm.rotation.z = Math.PI / 2; lm.position.z = 0.35; lid.add(lm);
      const coinsIn = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), m({ color: 0xffd23f, metalness: 1, roughness: 0.3, emissive: 0x402800 })); coinsIn.scale.set(1.1, 0.25, 0.7); coinsIn.position.y = 0.48; g.add(coinsIn);
      g.userData.anim = (t) => { lid.rotation.x = -((Math.sin(t * 0.8) + 1) / 2) * 1.1; };
      break;
    }
    case 'diver': {
      const brass = m({ color: 0xd4a04a, metalness: 1, roughness: 0.3 }), suit = m({ color: 0xe8b04a, roughness: 0.7 });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.5, 6, 12), suit); body.position.y = 0.65; g.add(body);
      for (const x of [-0.14, 0.14]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.3, 4, 8), suit); l.position.set(x, 0.2, 0); g.add(l); const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.3), m({ color: 0x333333 })); b.position.set(x, 0.04, 0.05); g.add(b); }
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 18), brass); helm.position.y = 1.25; g.add(helm);
      const win = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), new THREE.MeshPhysicalMaterial({ color: 0x6fc8ff, roughness: 0.05, metalness: 0.2, clearcoat: 1 })); win.position.set(0, 1.27, 0.33); g.add(win);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 20), brass); ring.position.copy(win.position); g.add(ring);
      break;
    }
    case 'arch': {
      const a = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.24, 14, 28, Math.PI), m({ map: TEX.rock, color: 0xe8e2d8, roughness: 0.95 }));
      const p = a.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (fbm(p.getX(i) * 4, p.getY(i) * 4 + p.getZ(i)) - 0.5) * 0.4; p.setXYZ(i, p.getX(i) * (0.95 + k * 0.05), p.getY(i) * (0.95 + k * 0.05), p.getZ(i) * k); }
      a.geometry.computeVertexNormals(); g.add(a);
      const moss = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), m({ color: 0x5bbf5a, roughness: 1 })); moss.scale.set(1.3, 0.3, 0.8); moss.position.set(0.15, 0.92, 0); g.add(moss);
      break;
    }
    case 'coral': { const c = coralModel(0xff6b8a, 0); c.scale.setScalar(2.2); g.add(c); const c2 = coralModel(0xffa04d, 0); c2.scale.setScalar(1.5); c2.position.set(0.5, 0, 0.2); g.add(c2); break; }
    case 'clam': {
      const sh = canvasTex(128, 128, (c2, w, h) => { c2.fillStyle = '#c690df'; c2.fillRect(0, 0, w, h); c2.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < w; i += 12) c2.fillRect(i, 0, 5, h); });
      const shm = m({ map: sh, roughness: 0.45, side: THREE.DoubleSide });
      const bot = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), shm); bot.scale.set(1, 0.4, 0.8); bot.position.y = 0.24; g.add(bot);
      const hinge = new THREE.Group(); hinge.position.set(0, 0.24, -0.45); g.add(hinge);
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), shm); top.scale.set(1, 0.45, 0.8); top.position.z = 0.45; hinge.add(top);
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xfff6fa, roughness: 0.1, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 })); pearl.position.set(0, 0.32, 0.05); g.add(pearl);
      g.userData.anim = (t) => { hinge.rotation.x = -(0.25 + (Math.sin(t * 0.7) + 1) * 0.25); };
      break;
    }
    case 'ship': {
      const wood = m({ map: texRepeat(TEX.wood, 2, 1), color: 0x8a6a4a, roughness: 0.85 });
      const hs = new THREE.Shape(); hs.moveTo(-1.4, 0.9); hs.lineTo(1.4, 0.9); hs.quadraticCurveTo(1.3, 0.1, 0.9, 0); hs.lineTo(-1.1, 0); hs.quadraticCurveTo(-1.4, 0.3, -1.4, 0.9);
      const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.9, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06 }), wood); hull.position.z = -0.45; g.add(hull);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.6, 8), wood); mast.position.set(0, 1.6, 0); mast.rotation.z = 0.15; g.add(mast);
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.7, 6, 6), m({ color: 0xe8dcc4, side: THREE.DoubleSide, transparent: true, opacity: 0.85, roughness: 1 })); sail.position.set(0.35, 1.8, 0.05); g.add(sail);
      for (let i = 0; i < 4; i++) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), m({ color: 0x1a120a })); h.position.set(-0.8 + i * 0.5, 0.45, 0.5); g.add(h); }
      g.rotation.z = -0.12;
      break;
    }
  }
  return g;
}

// ---------------------------------------------------------------- coins & food
const coinGeo = new THREE.CylinderGeometry(1, 1, 0.22, 28); coinGeo.rotateX(Math.PI / 2);
let coinMat = null;
function coinMesh() {
  if (!coinMat) {
    const face = canvasTex(128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); gr.addColorStop(0, '#ffe27a'); gr.addColorStop(1, '#d99400');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#a86e00'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h / 2, w * 0.38, 0, 7); g.stroke();
      g.fillStyle = '#b97800'; g.font = 'bold 60px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', w / 2, h / 2 + 3);
    });
    coinMat = new THREE.MeshStandardMaterial({ map: face, color: 0xffffff, metalness: 1, roughness: 0.22, envMapIntensity: 1.6, emissive: 0x3a2400 });
  }
  const m = new THREE.Mesh(coinGeo, coinMat); m.castShadow = true;
  return m;
}

// ---------------------------------------------------------------- each frame
const tmpM = new THREE.Matrix4(), tmpC = new THREE.Color();
let lastT = 0, cframe = 0;
function render() {
  if (!world || world.W !== W || world.H !== H) { build(); world.W = W; world.H = H; }
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  if (renderer.getPixelRatio() !== dpr) renderer.setPixelRatio(dpr);
  const sz = renderer.getSize(new THREE.Vector2());
  if (sz.x !== W || sz.y !== H) renderer.setSize(W, H, false);
  const dt = Math.min(0.1, Math.max(0, T - lastT)); lastT = T;
  TIME.value = T;
  if (world.decorKey !== S.decor.join(',')) buildDecor();
  for (const a of world.anim) a(T);
  for (const d of decorViews) if (d.g.userData.anim) d.g.userData.anim(T + d.i);
  // caustics: step through the frames, back and forth
  const fr = TEX.caustics.length, k = Math.floor(T * 8) % (fr * 2 - 2), idx = k < fr ? k : fr * 2 - 2 - k;
  if (idx !== cframe) { cframe = idx; for (const m of world.caustic) { const rep = m.map.repeat.clone(); m.map = TEX.caustics[idx]; m.map.repeat.copy(rep); } }
  for (const r of world.rays) r.mesh.material.opacity = 0.06 + 0.05 * Math.sin(T * 0.7 + r.ph);
  // fish
  const seen = new Set();
  fish.forEach((f, i) => {
    let v = fishViews.get(f);
    if (!v || v.sp !== f.sp) {
      if (v) world.group.remove(v.root);
      const parts = makeCreature(f.sp);
      v = { parts, root: parts.root, sp: f.sp, z: -2 - (i % 6) * 3 + (f.sp.size > 2 ? -25 : 0), pitch: 0, ph: Math.random() * 6 };
      fishViews.set(f, v); world.group.add(v.root);
    }
    seen.add(f);
    poseFish(f, v, dt);
  });
  for (const [f, v] of fishViews) if (!seen.has(f)) { world.group.remove(v.root); fishViews.delete(f); }
  // coins
  while (coinPool.length < coins.length) { const m = coinMesh(); scene.add(m); coinPool.push(m); }
  coinPool.forEach((m, i) => {
    const c = coins[i];
    m.visible = !!c && !(c.t > 13 && Math.sin(T * 20) < 0);
    if (!c) return;
    m.position.set(wx(c.x), wy(c.y + Math.sin(T * 2 + c.wob) * 2), 14);
    m.scale.setScalar(c.r); m.rotation.y = Math.sin(T * 1.6 + c.wob) * 0.9;
  });
  // food
  foodMesh.count = Math.min(food.length, 160);
  for (let i = 0; i < foodMesh.count; i++) {
    const p = food[i];
    tmpM.makeScale(p.r, p.r * 0.8, p.r); tmpM.setPosition(wx(p.x), wy(p.y), 6);
    foodMesh.setMatrixAt(i, tmpM); foodMesh.setColorAt(i, tmpC.set(p.col));
  }
  foodMesh.instanceMatrix.needsUpdate = true; if (foodMesh.instanceColor) foodMesh.instanceColor.needsUpdate = true;
  // murky water
  const cl = cleanliness();
  murk.material.opacity = Math.max(0, (1 - cl) * 0.4 - 0.02);
  murk.visible = murk.material.opacity > 0.01;
  renderer.render(scene, camera);
}

// ---------------------------------------------------------------- shop pictures
let iconR = null, iconScene = null, iconCam = null;
function icon(id, kind) {
  if (!iconR) {
    const c = document.createElement('canvas');
    iconR = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
    iconR.setSize(220, 140, false); iconR.setPixelRatio(1);
    iconR.outputColorSpace = THREE.SRGBColorSpace; iconR.toneMapping = THREE.ACESFilmicToneMapping;
    iconScene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(iconR);
    // copy the sky reflections for the little renderer
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.MeshBasicMaterial({ color: 0xbfdcf0, side: THREE.BackSide })));
    for (const [x, y, z] of [[4, 6, 5], [-5, 5, 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); s.add(p); }
    iconScene.environment = pm.fromScene(s, 0.02).texture;
    iconScene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.2));
    const d = new THREE.DirectionalLight(0xffffff, 2); d.position.set(1, 2, 3); iconScene.add(d);
    iconCam = new THREE.PerspectiveCamera(30, 220 / 140, 0.1, 100);
  }
  let obj, size;
  if (kind === 'fish') {
    const P = makeCreature(SP[id]);
    obj = P.root;
    const fake = { x: 0, y: 0, vx: 0, vy: 0, fx: 1, t: 1, puff: 0, jump: null, sp: SP[id] };
    if (P.bell) poseFishIcon(P, fake);
  } else obj = decorModel(id);
  if (kind === 'fish' && !SP[id].shape) obj.rotation.y = 0.35;
  else if (kind === 'fish') obj.rotation.y = 0.2;
  iconScene.add(obj);
  const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  size = Math.max(sz.x / 1.57, sz.y) * 0.62;
  iconCam.position.set(c.x + size * 0.15, c.y + size * 0.35, c.z + size * 3.6); iconCam.lookAt(c);
  iconR.render(iconScene, iconCam);
  const url = iconR.domElement.toDataURL();
  iconScene.remove(obj);
  return url;
}
function poseFishIcon(P, f) {
  for (const tn of P.tent) {
    const p = tn.geo.attributes.position;
    for (let i = 0; i < tn.n; i++) { const k = i / (tn.n - 1); p.setXYZ(i, Math.cos(tn.a) * tn.r * (1 - k * 0.3) + Math.sin(k * 6 + tn.a) * 0.04 * k, -k * tn.len + 0.02, Math.sin(tn.a) * tn.r * (1 - k * 0.3)); }
    p.needsUpdate = true;
  }
}
