// The prop shop: textures, rocks, trees, planks, boats, coral and weeds, all grown from numbers.
import * as THREE from '../lib/three.module.min.js';
import { G, NOISE } from './world-shaders.js';
import { rng } from './world-water.js';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// smooth noise on the processor, for the shape of the land
const hsh = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(hsh(i, j), hsh(i + 1, j), u), lerp(hsh(i, j + 1), hsh(i + 1, j + 1), u), v); }
export function fbm(x, y, o = 5) { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); t += a; a *= .5; const n = x * 1.62 + y * 1.18; y = -x * 1.18 + y * 1.62; x = n + 7.3; } return s / t; }
export function ridge(x, y, o = 6) { let s = 0, a = .5, t = 0, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise(x, y) * 2 - 1); n *= n; s += a * n * w; t += a; w = clamp(n * 1.6); a *= .5; const m = x * 1.7 + y * 1.05; y = -x * 1.05 + y * 1.7; x = m + 3.1; } return s / t; }
export { lerp, clamp, sstep, rng };

// ---------- surface recipes (shader code: H = height, C = colour) ----------
const SURF = {
  // long grey boards that have seen many summers. u runs along the board
  wood: [`float H(vec2 u){ float w=fbmT(vec2(u.x*3.,u.y*5.),vec2(3.,5.),3); vec2 q=vec2(u.x*5.+w*1.2,u.y*70.+w*5.); float g=fbmT(q,vec2(5.,70.),4); float c=fbmT(vec2(u.x*4.,u.y*36.)+3.,vec2(4.,36.),4); return .55*g+.45*smoothstep(.30,.5,c); }
    vec4 C(vec2 u,float h,vec3 n){ float a=fbmT(u*vec2(2.,6.),vec2(2.,6.),5), b=fbmT(u*vec2(8.,120.),vec2(8.,120.),3); vec3 c=mix(vec3(.22,.185,.15),vec3(.47,.43,.38),smoothstep(.1,.9,h*.6+b*.45)); c=mix(c,vec3(.36,.25,.155),smoothstep(.5,.8,a)*.55); c*=.75+.45*a; c=mix(c,c*vec3(.62,.72,.5),smoothstep(.62,.8,fbmT(u*vec2(3.,9.)+5.,vec2(3.,9.),4))*.6); return vec4(c,1.); }`, 1024, 1.0],
  teak: [`float P(vec2 u){ return smoothstep(.0,.035,abs(fract(u.y*8.)-.5)*2.-.03)*0.+step(.045,fract(u.y*8.)); } float H(vec2 u){ float g=fbmT(vec2(u.x*6.,u.y*160.),vec2(6.,160.),3); return P(u)*(.7+.3*g); }
    vec4 C(vec2 u,float h,vec3 n){ float id=floor(u.y*8.), g=fbmT(vec2(u.x*5.+id*3.,u.y*140.),vec2(5.,140.),4), v=h11(id+3.); vec3 c=mix(vec3(.30,.19,.105),vec3(.56,.40,.25),g*.8+v*.3); c=mix(vec3(.025),c,P(u)); return vec4(c*(.85+.3*fbmT(u*3.,vec2(3.),4)),1.); }`, 512, .5],
  sand: [`float H(vec2 u){ float w=fbmT(u*3.,vec2(3.),4); float r=sin((u.y*11.+w*2.2+.5*fbmT(u*9.,vec2(9.),3))*6.2832); r=1.-pow(abs(r),.7); return r*.24*smoothstep(.35,.75,fbmT(u*2.+4.,vec2(2.),3))+.26*fbmT(u*60.,vec2(60.),3)+w*.5; }
    vec4 C(vec2 u,float h,vec3 n){ float g=h21(floor(u*1024.)), a=fbmT(u*4.,vec2(4.),5); vec3 c=mix(vec3(.60,.50,.36),vec3(.82,.74,.58),h*.5+a*.6-.1); c*=.86+.24*g; c=mix(c,vec3(.33,.27,.2),step(.985,h21(floor(u*300.)+3.))*.6); c=mix(c,vec3(.95,.92,.85),step(.988,h21(floor(u*210.)+9.))*.8); return vec4(c,1.); }`, 1024, .55],
  rock: [`float H(vec2 u){ float a=fbmT(u*4.,vec2(4.),7); vec2 w=vec2(a,fbmT(u*4.+7.,vec2(4.),4)); vec3 c=worT(u*5.+w*1.5,vec2(5.)); float cr=smoothstep(.0,.10,c.y-c.x); float b=fbmT(u*vec2(9.,22.)+w*2.,vec2(9.,22.),5); return a*.55+b*.35+cr*.12+c.z*.10; }
    vec4 C(vec2 u,float h,vec3 n){ float a=fbmT(u*3.+2.,vec2(3.),6), s=fbmT(u*40.,vec2(40.),3); vec3 c=mix(vec3(.16,.15,.14),vec3(.52,.49,.45),smoothstep(.25,.8,h)*.9+s*.25-.1); c=mix(c,c*vec3(1.18,1.,.78),smoothstep(.45,.7,a)*.8); float l=smoothstep(.60,.72,fbmT(u*11.+5.,vec2(11.),5)); c=mix(c,vec3(.46,.48,.36),l*.45); return vec4(c,1.); }`, 1024, 1.7],
  cobble: [`vec3 K(vec2 u,float s){ vec2 w=vec2(fbmT(u*8.,vec2(8.),2),fbmT(u*8.+5.,vec2(8.),2))*.7; return worT(u*s+w,vec2(s)); } float D(vec3 k){ return sqrt(clamp(1.-pow(k.x/(.5*(k.x+k.y)+.02),3.),0.,1.)); }
    float H(vec2 u){ vec3 a=K(u,8.),b=K(u+.37,17.),c=K(u+.11,38.); float ha=D(a)*step(.35,a.z), hb=D(b)*.55*step(.2,b.z), hc=D(c)*.3; return max(max(ha*(.7+.3*a.z),hb),hc)+.06*fbmT(u*90.,vec2(90.),2); }
    vec3 P(float r){ vec3 c=mix(vec3(.24,.24,.24),vec3(.52,.49,.44),fract(r*7.)); if(fract(r*13.)<.22) c=vec3(.46,.31,.22); else if(fract(r*17.)<.18) c=vec3(.23,.29,.27); else if(fract(r*23.)<.12) c=vec3(.72,.70,.65); return c; }
    vec4 C(vec2 u,float h,vec3 n){ vec3 a=K(u,8.),b=K(u+.37,17.),c=K(u+.11,38.); float ha=D(a)*step(.35,a.z)*(.7+.3*a.z),hb=D(b)*.55*step(.2,b.z); vec3 o=ha>max(hb,D(c)*.3)?P(a.z):hb>D(c)*.3?P(b.z*.77):P(c.z*.61); float s=fbmT(u*50.,vec2(50.),4); o*=.7+.6*s; o*=.18+.95*smoothstep(.0,.55,h); return vec4(o,1.); }`, 1024, 1.5],
  soil: [`float H(vec2 u){ return fbmT(u*7.,vec2(7.),7)*.7+.3*fbmT(u*40.,vec2(40.),3); } vec4 C(vec2 u,float h,vec3 n){ float a=fbmT(u*5.+3.,vec2(5.),6),b=fbmT(u*70.,vec2(70.),2); vec3 c=mix(vec3(.085,.065,.04),vec3(.27,.21,.135),h*.7+b*.4-.1); c=mix(c,vec3(.15,.17,.07),smoothstep(.45,.7,a)*.7); return vec4(c,1.); }`, 512, 1.2],
  grass: [`float H(vec2 u){ return fbmT(u*vec2(60.,60.),vec2(60.),3)*.6+fbmT(u*9.,vec2(9.),5)*.5; } vec4 C(vec2 u,float h,vec3 n){ float a=fbmT(u*6.,vec2(6.),6),b=fbmT(u*110.,vec2(110.),2); vec3 c=mix(vec3(.06,.085,.022),vec3(.26,.29,.09),h*.6+b*.5-.15); c=mix(c,vec3(.36,.32,.15),smoothstep(.5,.75,a)*.55); return vec4(c,1.); }`, 512, 1.3],
  snow: [`float H(vec2 u){ float w=fbmT(u*3.,vec2(3.),5); return w*.8+.12*fbmT(u*vec2(14.,40.)+w*3.,vec2(14.,40.),4)+.05*fbmT(u*90.,vec2(90.),2); } vec4 C(vec2 u,float h,vec3 n){ float a=fbmT(u*5.,vec2(5.),5),g=h21(floor(u*1024.)); return vec4(mix(vec3(.74,.82,.90),vec3(.93,.95,.97),smoothstep(.3,.65,h+a*.2))*(.96+.05*g),1.); }`, 1024, 1.0],
  ice: [`float H(vec2 u){ float w=fbmT(u*4.,vec2(4.),6); vec3 c=worT(u*4.+w,vec2(4.)); return w*.6+.25*smoothstep(0.,.05,c.y-c.x)+fbmT(u*vec2(30.,8.),vec2(30.,8.),4)*.25; } vec4 C(vec2 u,float h,vec3 n){ float w=fbmT(u*4.,vec2(4.),6),a=fbmT(u*7.+2.,vec2(7.),5); vec3 c=mix(vec3(.24,.52,.66),vec3(.80,.90,.95),smoothstep(.25,.75,w*.6+a*.6)); vec3 k=worT(u*4.+w,vec2(4.)); c=mix(vec3(.90,.95,.98),c,smoothstep(.0,.05,k.y-k.x)); return vec4(c,1.); }`, 1024, 1.0],
  bark: [`float H(vec2 u){ float w=fbmT(u*vec2(5.,2.),vec2(5.,2.),4); vec3 c=worT(vec2(u.x*12.+w*3.,u.y*4.+w),vec2(12.,4.)); return smoothstep(0.,.35,c.y-c.x)*.6+.45*fbmT(u*vec2(40.,14.),vec2(40.,14.),4); } vec4 C(vec2 u,float h,vec3 n){ float a=fbmT(u*4.,vec2(4.),5); vec3 c=mix(vec3(.05,.04,.032),vec3(.33,.27,.21),h); c=mix(c,vec3(.19,.23,.11),smoothstep(.5,.72,a)*.7); return vec4(c,1.); }`, 512, 1.8],
  coral: [`float H(vec2 u){ float w=fbmT(u*5.,vec2(5.),4); vec3 c=worT(u*26.,vec2(26.)); return w*.45+.5*(1.-smoothstep(.0,.5,c.x))*.7+.2*smoothstep(.0,.2,c.y-c.x); } vec4 C(vec2 u,float h,vec3 n){ float a=fbmT(u*6.+3.,vec2(6.),5); vec3 c=worT(u*26.,vec2(26.)); vec3 k=mix(vec3(.42,.36,.30),vec3(.86,.80,.70),h); k*=.7+.5*a; k=mix(k,vec3(.95,.92,.82),(1.-smoothstep(.0,.16,c.x))*.55); return vec4(k,1.); }`, 512, 1.6],
  brain: [`float M(vec2 u){ vec2 w=vec2(fbmT(u*7.,vec2(7.),3),fbmT(u*7.+3.,vec2(7.),3))-.5; float s=sin((fbmT(u*10.+w*2.6,vec2(10.),2)*9.+w.x*5.)*6.2832); return s; } float H(vec2 u){ return smoothstep(-.6,.7,M(u))*.8+.15*fbmT(u*60.,vec2(60.),2); } vec4 C(vec2 u,float h,vec3 n){ return vec4(mix(vec3(.23,.24,.10),vec3(.72,.62,.34),h)*(.8+.4*fbmT(u*4.,vec2(4.),4)),1.); }`, 512, 1.5],
  candy: [`float H(vec2 u){ return fbmT(u*50.,vec2(50.),3)*.6+.3*h21(floor(u*256.)); } vec4 C(vec2 u,float h,vec3 n){ float g=h21(floor(u*512.)); float a=fbmT(u*4.,vec2(4.),4); vec3 c=mix(vec3(.93,.62,.78),vec3(.98,.86,.90),a+.2*g-.1); c=mix(c,vec3(1.),step(.9,g)*.7); return vec4(c,1.); }`, 512, .8],
};

// ---------- joining shapes ----------
export function join(list) { // many shapes become one, so the graphics chip draws them in a single go
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Float32Array(nv * 3).fill(1), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, k = 0;
  for (const g of list) { const a = g.attributes, n = a.position.count; P.set(a.position.array.subarray(0, n * 3), v * 3); if (a.normal) N.set(a.normal.array.subarray(0, n * 3), v * 3); if (a.uv) U.set(a.uv.array.subarray(0, n * 2), v * 2); if (a.color) C.set(a.color.array.subarray(0, n * 3), v * 3); if (g.index) for (let i = 0; i < g.index.count; i++) I[k++] = g.index.array[i] + v; else for (let i = 0; i < n; i++) I[k++] = i + v; v += n; g.dispose(); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.BufferAttribute(U, 2)); o.setAttribute('color', new THREE.BufferAttribute(C, 3)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o;
}
export function tint(g, r, gr, b, fn) { const n = g.attributes.position.count, c = new Float32Array(n * 3), p = g.attributes.position; for (let i = 0; i < n; i++) { const k = fn ? fn(p.getX(i), p.getY(i), p.getZ(i), i) : 1; c[i * 3] = r * k; c[i * 3 + 1] = gr * k; c[i * 3 + 2] = b * k; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3();
export function put(g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) { _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), typeof s === 'number' ? _s.set(s, s, s) : _s.set(...s)); return g.applyMatrix4(_m); }
// a tube along points, thinner or thicker at each one: pts [[x,y,z,r],...]
export function tube(pts, seg = 7, col, vs = 1) {
  const n = pts.length, P = [], N = [], U = [], I = [], C = []; const d = new V3(), a = new V3(1, 0, 0), b = new V3(), q = new V3(); let len = 0;
  for (let i = 0; i < n; i++) { const p = pts[i], o = pts[Math.max(0, i - 1)], e = pts[Math.min(n - 1, i + 1)]; d.set(e[0] - o[0], e[1] - o[1], e[2] - o[2]).normalize(); if (i) len += Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]); if (Math.abs(a.dot(d)) > .95) a.set(d.y, d.z, d.x); a.addScaledVector(d, -a.dot(d)).normalize(); b.crossVectors(d, a);
    for (let j = 0; j <= seg; j++) { const t = j / seg * 6.28318, c = Math.cos(t), s = Math.sin(t); q.set(a.x * c + b.x * s, a.y * c + b.y * s, a.z * c + b.z * s); P.push(p[0] + q.x * p[3], p[1] + q.y * p[3], p[2] + q.z * p[3]); N.push(q.x, q.y, q.z); U.push(j / seg, len * vs); const k = col ? (typeof col === 'function' ? col(i / (n - 1)) : col) : [1, 1, 1]; C.push(...k); }
    if (i) for (let j = 0; j < seg; j++) { const A = (i - 1) * (seg + 1) + j, B = A + seg + 1; I.push(A, A + 1, B, B, A + 1, B + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
// flat leaf-like cards. c: centre, u: half width vector, v: half height vector, n: normal used for light, rect in the atlas
class Cards {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; }
  add(c, u, v, n, r, col, k0 = 1, k1 = 1) { const o = this.P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.P.push(c.x + u.x * a + v.x * b, c.y + u.y * a + v.y * b, c.z + u.z * a + v.z * b); this.N.push(n.x, n.y, n.z); this.U.push(a < 0 ? r[0] : r[2], b < 0 ? r[1] : r[3]); const k = b < 0 ? k0 : k1; this.C.push(col[0] * k, col[1] * k, col[2] * k); } this.I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  geo() { const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.U, 2], ['color', this.C, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(this.I); return g; }
}
export { Cards };

export class Kit {
  constructor(B) { this.B = B; this.keep = {}; }
  begin(junk) { this.junk = junk; this.cache = {}; this.herd = []; this.cx = 1e9; }
  // Under water you can only see so far. Draw just the plants and rocks near the camera and in front of it.
  cull(cam, far) {
    const e = cam.matrixWorld.elements, x = e[12], z = e[14], y = e[13], fx = -e[8], fy = -e[9], fz = -e[10]; if (Math.hypot(x - this.cx, y - this.cy, z - this.cz) < .4 && fx * this.fx + fy * this.fy + fz * this.fz > .998) return;
    this.cx = x; this.cy = y; this.cz = z; this.fx = fx; this.fy = fy; this.fz = fz; const t = Math.tan(cam.fov * .00873) , cs = Math.cos(Math.min(1.5, Math.atan(t * Math.hypot(1, Math.max(cam.aspect, .6))) + .14)), f2 = far * far;
    for (let h = 0; h < this.herd.length; h++) { const H = this.herd[h], A = H.all, C = H.col, M = H.m.instanceMatrix.array, K = C && H.m.instanceColor.array; let n = 0; for (let i = 0; i < H.n; i++) { const o = i * 16, dx = A[o + 12] - x, dy = A[o + 13] - y, dz = A[o + 14] - z, d2 = dx * dx + dz * dz; if (d2 > f2) continue; if (d2 > 9) { const d = Math.sqrt(d2 + dy * dy * .2); if (dx * fx + dy * fy * .5 + dz * fz < cs * d - 1.6) continue; } const q = n * 16; for (let k = 0; k < 16; k++) M[q + k] = A[o + k]; if (C) { K[n * 3] = C[i * 3]; K[n * 3 + 1] = C[i * 3 + 1]; K[n * 3 + 2] = C[i * 3 + 2]; } n++; }
      H.m.count = n; H.m.instanceMatrix.needsUpdate = true; if (C) H.m.instanceColor.needsUpdate = true; }
  }
  tex(name, size) { return this.cache[name] ||= this.B.surface(SURF[name][0], size || SURF[name][1], SURF[name][2], this.junk); }
  mat(o) { const m = new THREE.MeshStandardMaterial(o); this.junk.push(m); return m; }
  surf(name, o = {}) { const t = this.tex(name); return this.mat(Object.assign({ map: t.map, normalMap: t.normalMap, vertexColors: true, roughness: .85, envMapIntensity: 1 }, o)); }
  canvas(w, h, fn, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); fn(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = o.data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = this.B.aniso; if (o.wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (o.linear) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } this.junk.push(t); return t; }
  mesh(parent, geo, mat, o = {}) { const m = new THREE.Mesh(geo, mat); m.castShadow = !!o.cast; m.receiveShadow = o.recv !== false; if (o.noBed) m.userData.noBed = true; if (o.noMirror) m.userData.noMirror = true; parent.add(m); return m; }
  // the same thing many times. items: {x,y,z,ry,rx,rz,s,(sy),c:[r,g,b]}
  many(parent, geo, mat, items, o = {}) {
    if (!items.length) { geo.dispose(); return null; } const m = new THREE.InstancedMesh(geo, mat, items.length), c = new THREE.Color(); items.forEach((t, i) => { _m.compose(_p.set(t.x, t.y, t.z), _q.setFromEuler(_e.set(t.rx || 0, t.ry || 0, t.rz || 0, 'YXZ')), _s.set(t.s * (t.sx || 1), t.s * (t.sy || 1), t.s * (t.sz || t.sx || 1))); m.setMatrixAt(i, _m); if (t.c) m.setColorAt(i, c.setRGB(...t.c)); });
    m.castShadow = !!o.cast; m.receiveShadow = o.recv !== false; m.frustumCulled = false; if (o.noBed) m.userData.noBed = true; if (o.noMirror) m.userData.noMirror = true; parent.add(m);
    if (parent.name === 'under' && items.length > 24) this.herd.push({ m, all: m.instanceMatrix.array.slice(), col: m.instanceColor && m.instanceColor.array.slice(), n: items.length }); // so far-off ones can be skipped
    return m;
  }
  // make a material bend like weed in the current. amp: metres at the tip; hgt: how tall the thing is
  sway(m, amp, hgt, speed = 1, pow = 1.6) {
    m.onBeforeCompile = (s) => { s.uniforms.wG = { value: G }; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec4 wG[12];\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 ip=vec3(0.);
      #ifdef USE_INSTANCING
        ip=instanceMatrix[3].xyz;
      #endif
      vec3 w=(modelMatrix*vec4(ip+transformed*${hgt > 6 ? '.0' : '1.'},1.)).xyz; float k=pow(clamp(position.y/${hgt.toFixed(3)},0.,1.2),${pow.toFixed(2)})*${amp.toFixed(3)}; float t=wG[0].w*${speed.toFixed(3)}; float ph=w.x*.35+w.z*.28;
      vec3 b=vec3(sin(t*.9+ph+position.y*${(2.4 / hgt).toFixed(3)})+.4*sin(t*2.1+ph*2.3+position.y*${(5 / hgt).toFixed(3)})+.35, 0., cos(t*.7+ph*1.3+position.y*${(2 / hgt).toFixed(3)})*.7)*k;
      #ifdef USE_INSTANCING
        b=b*mat3(instanceMatrix)/max(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),1e-4);
      #endif
      transformed+=b; }`); };
    m.customProgramCacheKey = () => 'sway' + amp + hgt + speed + pow; return m;
  }

  // things that float: they ride exactly on the drawn waves
  float(m, water, whole = false) {
    const u = water.u; m.onBeforeCompile = (s) => { s.uniforms.wG = { value: G }; s.uniforms.uW = u.uW; s.uniforms.uQ = u.uQ; s.vertexShader = s.vertexShader.replace('void main() {', 'uniform vec4 wG[12], uW[8], uQ[8];\nvoid main() {').replace('#include <project_vertex>', `
      vec4 mvPosition=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        mvPosition=instanceMatrix*mvPosition;
      #endif
      mvPosition=modelMatrix*mvPosition; { vec2 q=${whole ? 'instanceMatrix[3].xz' : 'mvPosition.xz'}; for(int i=0;i<8;i++){ float f=dot(uW[i].xy,q)-uW[i].w*wG[0].w+uQ[i].w; mvPosition.y+=uW[i].z*sin(f); mvPosition.xz+=uQ[i].xy*cos(f); } }
      mvPosition=viewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`); }; m.customProgramCacheKey = () => 'float' + whole; return m;
  }

  // ---------- land ----------
  // A ground sheet. fn(x,z) gives height. paint(x,y,z,slope) gives [second texture 0..1, rock 0..1, shade]
  land(parent, x0, x1, z0, z1, nx, nz, fn, paint, mat, o = {}) {
    const P = new Float32Array((nx + 1) * (nz + 1) * 3), W = new Float32Array(P.length), I = nx * nz > 65000 ? new Uint32Array(nx * nz * 6) : [], ez = o.easeZ || ((t) => t), ex = o.easeX || ((t) => t);
    for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k += 3) { let x = lerp(x0, x1, ex(i / nx)), z = lerp(z0, z1, ez(j / nz)); if (o.polar) { const r = z; z = -Math.cos(x) * r; x = Math.sin(x) * r; } P[k] = x; P[k + 1] = fn(x, z); P[k + 2] = z; }
    let q = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I[q++] = a; I[q++] = b; I[q++] = a + 1; I[q++] = b; I[q++] = b + 1; I[q++] = a + 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(Array.isArray(I) ? I : new THREE.BufferAttribute(I, 1)); g.computeVertexNormals();
    const N = g.attributes.normal; for (let k = 0; k < P.length; k += 3) { const w = paint(P[k], P[k + 1], P[k + 2], 1 - N.array[k + 1]); W[k] = w[0]; W[k + 1] = w[1]; W[k + 2] = w[2] ?? 1; }
    g.setAttribute('wm', new THREE.BufferAttribute(W, 3)); return this.mesh(parent, g, mat, o);
  }
  // land material: ground A mixed with ground B, bare rock where it is steep, snow up high, dark and wet at the water's edge
  landMat(a, b, r, o = {}) {
    const A = this.tex(a), Bt = this.tex(b), R = this.tex(r), m = this.mat({ roughness: o.rough ?? .95, envMapIntensity: o.env ?? 1 }), f = (x) => Number(x).toFixed(4);
    const u = { tA: { value: A.map }, tB: { value: Bt.map }, tR: { value: R.map }, nA: { value: A.normalMap }, nB: { value: Bt.normalMap }, nR: { value: R.normalMap }, cA: { value: new V3(...(o.colA || [1, 1, 1])) }, cB: { value: new V3(...(o.colB || [1, 1, 1])) }, cR: { value: new V3(...(o.colR || [1, 1, 1])) } };
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec3 wm; varying vec3 vMix;\nvarying vec3 vLP;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n vMix=wm;\n#ifdef USE_INSTANCING\n vLP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;\n#else\n vLP=(modelMatrix*vec4(position,1.)).xyz;\n#endif');
      s.fragmentShader = s.fragmentShader.replace('void main() {', NOISE + 'uniform sampler2D tA,tB,tR,nA,nB,nR; uniform vec3 cA,cB,cR; varying vec3 vMix; varying vec3 vLP; vec3 gNoff; float gRock;\nvoid main() {')
        .replace('#include <map_fragment>', `
        vec3 gN=normalize(normalize(vNormal)*mat3(viewMatrix)); vec3 P=vLP; float br=${o.face ? `fbm(vec2(P.x+P.z*.31,P.y*1.2+P.z*.12)*${f(o.breakup)})` : `fbm(P.xz*${f(o.breakup ?? .35)}+P.y*.2)`};
        vec2 ua=P.xz*${f(o.sA ?? .3)}, ub=P.xz*${f(o.sB ?? .3)}; float sr=${f(o.sR ?? .15)};
        vec3 a1=texture2D(tA,ua).rgb*cA; a1=mix(a1,texture2D(tA,ua.yx*.23+.3).rgb*cA,.4); vec3 b1=texture2D(tB,ub).rgb*cB; b1=mix(b1,texture2D(tB,ub.yx*.27+.6).rgb*cB,.35);
        vec3 bw=pow(abs(gN),vec3(4.)); bw/=bw.x+bw.y+bw.z; vec3 r1=(texture2D(tR,P.zy*sr).rgb*bw.x+texture2D(tR,P.xz*sr).rgb*bw.y+texture2D(tR,P.xy*sr).rgb*bw.z); r1=mix(r1,(texture2D(tR,P.zy*sr*.21).rgb*bw.x+texture2D(tR,P.xz*sr*.21).rgb*bw.y+texture2D(tR,P.xy*sr*.21).rgb*bw.z),.5)*cR;
        float wb=smoothstep(.35,.65,vMix.x+(br-.5)*.7); float rk=smoothstep(.38,.62,vMix.y+(1.-gN.y)*${f(o.slope ?? 1.4)}+(br-.5)*.5); gRock=rk;
        vec3 g1=mix(mix(a1,b1,wb),r1,rk);
        gNoff=mix(mix(vec3(texture2D(nA,ua).xy-.5,0.),vec3(texture2D(nB,ub).xy-.5,0.),wb).xzy*vec3(1.,0.,-1.), ((texture2D(nR,P.zy*sr).xyz-.5).zyx*vec3(0.,1.,1.)*bw.x+(texture2D(nR,P.xz*sr).xzy-.5)*vec3(1.,0.,-1.)*bw.y+(texture2D(nR,P.xy*sr).xyz-.5)*vec3(1.,1.,0.)*bw.z)*1.5, rk)*${f(o.bump ?? 1.6)};
        ${o.snow ? `{ float sn=smoothstep(-.12,.12,(P.y-${f(o.snow)})/${f(o.snow)}*.9+(br-.5)*.9+(gN.y-.62)*1.5+(fbm(vec2(P.x+P.z*.31,P.y*1.3)*.006)-.5)*1.1); g1=mix(g1,vec3(.88,.91,.95),sn); gNoff*=1.-sn*.7; }` : ''}
        ${o.wet ? `{ float wt=1.-smoothstep(.05,${f(o.wet)},P.y+(br-.5)*.25); g1*=mix(1.,.42,wt*step(-.6,P.y)); }` : ''}
        ${o.extra || ''}
        diffuseColor.rgb*=g1*vMix.z;`)
        .replace('#include <normal_fragment_maps>', 'normal=normalize(mat3(viewMatrix)*(normalize(normal*mat3(viewMatrix))+gNoff));');
    };
    m.customProgramCacheKey = () => 'land' + JSON.stringify(o); return m;
  }

  // low morning mist or steam: wide soft sheets that slowly change shape
  mist(parent, items, col, k = 1) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = items.length; const a = new Float32Array(items.length * 4), b = new Float32Array(items.length * 2); items.forEach((t, i) => { a.set([t.x, t.y, t.z, t.w], i * 4); b.set([t.h, i * 3.7], i * 2); }); g.setAttribute('a0', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('a1', new THREE.InstancedBufferAttribute(b, 2));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { wG: { value: G }, c: { value: new V3(...col) }, k: { value: k } }, vertexShader: `attribute vec4 a0; attribute vec2 a1; varying vec2 u; varying float s; varying float d; void main(){ vec2 f=normalize(vec2(-a0.z,a0.x)); vec3 p=a0.xyz+vec3(f.x,0.,f.y)*position.x*a0.w+vec3(0.,position.y*a1.x,0.); u=position.xy; s=a1.y; d=length(p-cameraPosition); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: NOISE + `uniform vec4 wG[12]; uniform vec3 c; uniform float k; varying vec2 u; varying float s; varying float d; void main(){ float t=wG[0].w; float n=fbm(vec2(u.x*3.+s+t*.02,u.y*1.4+s*.3-t*.012)); float a=smoothstep(1.,.45,abs(u.x))*smoothstep(1.,.0,u.y+(n-.5)*.7)*smoothstep(0.,.18,u.y)*smoothstep(.22,.72,n)*k*smoothstep(8.,22.,d); gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }); this.junk.push(m); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 6; parent.add(q); return q;
  }

  // ---------- rocks ----------
  rock(seed, det = 3, squash = .7, rough = .35) {
    const g = new THREE.SphereGeometry(1, 8 + det * 6, 6 + det * 4), p = g.attributes.position, R = rng(seed), cuts = Array.from({ length: 7 }, () => { const a = R() * 6.28, b = R() * 2 - 1, c = Math.sqrt(1 - b * b); return [Math.cos(a) * c, b, Math.sin(a) * c, .62 + R() * .3]; }), ax = 1 + (R() - .5) * .5, az = 1 + (R() - .5) * .5, o = seed * 3.1;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); let k = 1 + (fbm(x * 1.5 + o, y * 1.5 + z * 1.3 + o, 4) - .5) * rough * 2; x *= k; y *= k; z *= k; for (const c of cuts) { const d = x * c[0] + y * c[1] + z * c[2] - c[3]; if (d > 0) { x -= c[0] * d * .82; y -= c[1] * d * .82; z -= c[2] * d * .82; } } p.setXYZ(i, x * ax, y * squash, z * az); }
    g.computeVertexNormals(); // hide the seam of the ball
    const n = g.attributes.normal, w = g.parameters.widthSegments + 1; for (let r = 0; r < p.count / w; r++) { const a = r * w, b = a + w - 1; const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
    return g;
  }
  // rocks use the land material so they always match the ground: give them a 'wm'
  wm(g, a = 0, b = 1, c = 1) { const n = g.attributes.position.count, w = new Float32Array(n * 3); for (let i = 0; i < n; i++) { w[i * 3] = a; w[i * 3 + 1] = b; w[i * 3 + 2] = c * (typeof c === 'number' ? clamp(.55 + g.attributes.position.getY(i) * .8, .35, 1) : 1); } g.setAttribute('wm', new THREE.BufferAttribute(w, 3)); return g; }
}
