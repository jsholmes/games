// The boat yard: pick a boat! A real 3D boat floats on real-looking water, and you can spin it round.
//
//   const leave = renderBoatYard(host, api);   // draws the screen. Call leave() when it closes.
//   boatIcon(id)                              // a little picture for the top of the screen
//
// There is only one small 3D painter here, and only while the screen is open. leave() gives it all back.
import * as THREE from '../lib/three.module.min.js';
import { NOISE, Baker, patchThree } from './world-shaders.js';
import { Kit } from './world-kit.js';
import { KIND_INFO } from './places.js';
import { BOATS as ALL } from './boats.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const safe = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICONS = { canoe: '🛶', kayak: '🛶', dugout: '🛶', rowboat: '🚣', driftboat: '🚣', raft: '🚣', paddleboard: '🏄', sailboat: '⛵', dhow: '⛵', felucca: '⛵', bangka: '⛵', outrigger: '🛶', gondola: '🛶', longtail: '🛶', sampan: '🛶', reedboat: '🛶', trawler: '🚢', sjark: '🚢', lobsterboat: '🚢', icetender: '🚢', sportfisher: '🛥️', walkaround: '🛥️', catamaran: '🛥️', pontoon: '🛥️', rocketboat: '🚀', candyboat: '🍭' };
const icon = (id) => ICONS[id] || '🚤';

export const boatIcon = icon;

// ---------- the boat builders ----------
let shed = null;
async function openShed() {
  if (shed) return shed;
  const got = await Promise.allSettled([import('./boats-small.js'), import('./boats-motor.js'), import('./boats-world.js')]), make = {}, info = {};
  got.forEach((g, i) => { if (g.status !== 'fulfilled') return console.warn('Some boats did not load', g.reason); const k = 'ABC'[i]; Object.assign(make, g.value['BOATS_' + k]); Object.assign(info, g.value['INFO_' + k]); });
  for (const [a, b] of [['runabout', 'speedster'], ['bayboat', 'baybout']]) for (const o of [make, info]) { o[a] ||= o[b]; o[b] ||= o[a]; if (!o[a]) { delete o[a]; delete o[b]; } } // boats with two names
  const all = { make, info }; if (got.every((g) => g.status === 'fulfilled')) shed = all; return all;
}

// ---------- the water, sky and light round the boat ----------
// Water colours: looking into it, and the glow where the sun shines through.
const WATERS = { clear: ['#14505c', '#3fb0a0'], blue: ['#0b3d66', '#2f8fc0'], turquoise: ['#0f7c8c', '#54e0cc'], green: ['#1c4a3c', '#5f9a5c'], tea: ['#33240f', '#8a5f22'], muddy: ['#5a4a2c', '#a08450'], milky: ['#3f7f88', '#9fd8d4'], black: ['#0c1a22', '#2c5560'], pink: ['#8a3a86', '#ff9adf'] };
const SPOTS = { dock: 'green', river: 'clear', reef: 'turquoise', flats: 'turquoise', kelp: 'green', amazon: 'tea', frosty: 'blue', trench: 'blue', lagoon: 'pink', ocean: 'blue' };
const SKY = /* glsl */`
#define PI 3.14159265
uniform vec3 uSun; uniform sampler2D tSky;
vec2 skyAt(vec3 d){ return vec2(atan(d.z,d.x)/(2.*PI)+.5, asin(clamp(d.y,-1.,1.))/PI+.5); }
vec3 sky(vec3 d,float lod){ return textureLod(tSky,skyAt(d),lod).rgb; }
`;
// Four small rolling waves. xy = which way and how tight, z = height, w = speed
const WAVE = [[7.3, .4, .030], [4.4, -.5, .018], [2.9, 1.3, .010], [1.8, .1, .005]].map(([len, dir, h]) => { const k = 6.2832 / len; return new THREE.Vector4(Math.cos(dir) * k, Math.sin(dir) * k, h, Math.sqrt(9.8 * k)); });
const waveAt = (x, z, t) => { let y = 0; WAVE.forEach((w, i) => { y += w.z * Math.sin(w.x * x + w.y * z - w.w * t + i * 1.7); }); return y; };

const SAILS = new Set(['sailboat', 'dhow', 'felucca', 'rocketboat']); // tall boats: show them right to the top. On others, only rods and aerials poke out
const STERN = new Set(['sportfisher', 'walkaround', 'lobsterboat', 'trawler', 'sailboat', 'dhow', 'felucca']), side = (id) => (STERN.has(id) ? .78 : 2.4); // you fish off the back of these, so walk round to show the front first

class Stage {
  constructor(canvas, place) {
    patchThree();
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
    r.toneMapping = THREE.CustomToneMapping; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMappingExposure = 1.0; r.info.autoReset = true;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    this.canvas = canvas; this.junk = []; this.t = 5; this.az = 2.4; this.el = .14; this.spin = .22; this.zoom = 1; this.px = Math.min(2, window.devicePixelRatio || 1); this.w = this.h = 0;
    const B = this.B = new Baker(r), S = this.scene = new THREE.Scene(), sun = this.sun = new THREE.DirectionalLight(0xffeed2, 3.5), dir = this.dir = new THREE.Vector3(.62, .72, .52).normalize();
    this.cam = new THREE.PerspectiveCamera(30, 2, .1, 900); this.mcam = new THREE.PerspectiveCamera();
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .02; sun.shadow.radius = 2.5; S.add(sun, sun.target);
    const magic = place && (place.kind === 'dream' || place.id === 'lagoon' || place.mood), land = place && ['ocean', 'deep'].includes(place.kind) || place && ['ocean', 'trench'].includes(place.id) ? 0 : 1;
    const snow = place && (place.kind === 'ice' || ['snow', 'tundra', 'alpine'].includes(place.land) || place.id === 'frosty') ? 1 : 0, sand = place && ['desert', 'savanna'].includes(place.land) ? 1 : 0;
    const water = WATERS[(place && (place.water in WATERS ? place.water : magic ? 'pink' : SPOTS[place.id])) || 'blue'];

    // paint the sky once: blue air, soft fair-weather clouds, and far hills in the haze
    const skyRT = B.rt(2048, 1024, { half: true, mips: true, wrap: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping }); this.junk.push(skyRT);
    B.run(NOISE + `#define PI 3.14159265
      uniform vec3 uSun; uniform vec4 uL; uniform vec3 uDeep;
      float fb3(vec3 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*vn3(p); a*=.5; p=p*2.03+7.1; } return s; }
      float cl(vec2 p){ float b=vn(p*.32+3.); return fbm(p*.9+fbm(p*.5)*1.2)*.72+fbm(p*4.6+9.)*.24+b*.36; }
      void main(){ float a=(vUv.x-.5)*2.*PI, e=(vUv.y-.5)*PI; vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e)); float y=max(d.y,0.), m=max(dot(d,uSun),0.);
        vec3 c=mix(vec3(.72,.83,.94),vec3(.10,.27,.66),pow(y,.46)); c=mix(c,vec3(.95,.93,.88),exp(-y*13.)*.45); c+=vec3(1.,.8,.55)*(pow(m,8.)*.16+pow(m,60.)*.35);
        c=mix(c,c*vec3(1.35,.84,1.12)+vec3(.07,.0,.05),uL.w);
        if(d.y>.015){ vec2 q=d.xz/(d.y+.10)*1.15; float n=cl(q), k=smoothstep(.70,.98,n)*smoothstep(.02,.13,d.y); float n2=cl(q+uSun.xz*.22), sh=clamp(.5+(n-n2)*3.2-(n-.75)*.7,0.,1.);
          vec3 cc=mix(vec3(.52,.60,.73),vec3(1.30,1.24,1.15),sh); cc=mix(cc,cc*vec3(1.1,.86,1.02),uL.w); c=mix(c,cc,k*.93); }
        if(uL.x>.5) for(int i=0;i<3;i++){ float f=float(i); vec3 p=vec3(cos(a),0.,sin(a))*(2.2+f*1.7)+f*13.; float r=1.-abs(vn3(p*1.4)*2.-1.); float tr=fb3(p*(f>1.5?34.:9.))*(f>1.5?.010:.006);
          float h=(f<.5? .012+.105*pow(fb3(p*1.25),1.5)*(.35+r) : f<1.5? .004+.062*pow(fb3(p*1.5),1.5)*(.4+r) : -.004+.034*pow(fb3(p*1.7),1.3)*(.5+r))+tr-.006;
          float lit=.75+.6*(fb3(vec3(p.x*7.,d.y*(60.+f*20.),p.z*7.))-.5);
          vec3 g=mix(vec3(.15,.23,.11),vec3(.52,.40,.24),uL.z); g=mix(g,vec3(.8,.86,.93),uL.y*(f<1.5?1.:.45)*smoothstep(.30,.62,fb3(p*5.+d.y*30.)+d.y*4.)); g=mix(g,vec3(.62,.34,.60),uL.w*.75);
          vec3 hz=vec3(.60,.73,.87)*mix(vec3(1.),vec3(1.2,.88,1.05),uL.w); vec3 col=mix(g*lit*1.15,hz,f<.5?.80:f<1.5?.56:.27); c=mix(c,col,smoothstep(.0016,-.0016,d.y-h)); }
        if(d.y<0.) c=mix(c,uDeep*1.5+vec3(.05,.08,.1),smoothstep(0.,-.05,d.y));
        gl_FragColor=vec4(c,1.); }`, { uSun: { value: dir }, uL: { value: new THREE.Vector4(land, snow, sand, magic ? 1 : 0) }, uDeep: { value: new THREE.Color(water[0]) } }, skyRT, 6);
    const st = skyRT.texture; st.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(r); const env = pm.fromEquirectangular(st); pm.dispose(); this.junk.push(env); S.environment = env.texture; S.environmentIntensity = .72; S.add(new THREE.HemisphereLight(0xfff4e4, 0xb8b4a4, .85)); // real daylight is whiter than blue sky alone

    // a tile of little ripples: forty small waves, all going their own way
    const rip = B.rt(512, 512, { mips: true, wrap: THREE.RepeatWrapping }); this.junk.push(rip); rip.texture.anisotropy = B.aniso;
    B.run(NOISE + 'void main(){ vec2 s=vec2(0.); for(int i=0;i<64;i++){ float f=float(i); float a=(h11(f+.7)-.5)*3.4, k=2.+pow(h11(f*1.9+3.),1.6)*34.; vec2 q=floor(vec2(cos(a),sin(a))*k+.5); if(dot(q,q)<1.) continue; float p=dot(q,vUv)*6.2831853+h11(f*3.1)*6.283; s+=normalize(q)*cos(p+.5*sin(p))*(.30+.5*h11(f+9.))*(1.-k*.014); } gl_FragColor=vec4(clamp(s*.085+.5,0.,1.),0.,1.); }', null, rip);
    this.foot = B.rt(256, 512, {}); this.junk.push(this.foot);
    const u = this.u = { uSun: { value: dir }, tSky: { value: st }, tRip: { value: rip.texture }, tMir: { value: null }, uMir: { value: new THREE.Matrix4() }, uT: { value: 0 }, uW: { value: WAVE }, tFoot: { value: this.foot.texture }, uFoot: { value: new THREE.Vector4(0, 0, 1, 1) }, uDeep: { value: new THREE.Color(water[0]) }, uGlow: { value: new THREE.Color(water[1]) } };

    const dome = this.dome = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: SKY + `uniform vec3 uDeep; varying vec3 d; void main(){ vec3 n=normalize(d); vec3 c=sky(n,0.); c=mix(sky(normalize(vec3(n.x,.004,n.z)),3.),c,step(0.,n.y)); if(n.y<-.02) c=uDeep*.8; gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); dome.renderOrder = -2; S.add(dome);

    // the water: rings of points, close together near the boat
    const P = [0, 0, 0], I = [], N = 120, rad = []; for (let q = .3; q < 560; q *= 1.085) rad.push(q); rad.forEach((q) => { for (let i = 0; i < N; i++) { const a = i / N * 6.28319; P.push(Math.cos(a) * q, 0, Math.sin(a) * q); } });
    for (let i = 0; i < N; i++) I.push(0, 1 + (i + 1) % N, 1 + i); for (let j = 1; j < rad.length; j++) for (let i = 0; i < N; i++) { const a = 1 + (j - 1) * N + i, b = 1 + (j - 1) * N + (i + 1) % N; I.push(a, b, a + N, b, b + N, a + N); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const wave = 'uniform vec4 uW[4]; uniform float uT; ';
    const sea = this.sea = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: wave + 'uniform mat4 uMir; varying vec3 vP; varying vec4 vM; void main(){ vec3 p=position; float f=1.-smoothstep(12.,34.,length(p.xz)); for(int i=0;i<4;i++) p.y+=uW[i].z*sin(dot(uW[i].xy,p.xz)-uW[i].w*uT+float(i)*1.7)*f; vP=p; vM=uMir*vec4(p.x,0.,p.z,1.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: NOISE + SKY + wave + `uniform sampler2D tRip,tMir,tFoot; uniform vec4 uFoot; uniform vec3 uDeep,uGlow; varying vec3 vP; varying vec4 vM;
      vec2 rp(vec2 p){ return (texture2D(tRip,p).xy-.5)*11.; }
      void main(){ vec2 p=vP.xz; vec4 ft=texture2D(tFoot,(p-uFoot.xy)*uFoot.zw+.5); vec2 e=abs((p-uFoot.xy)*uFoot.zw); if(max(e.x,e.y)>.5) ft=vec4(0.);
        if(ft.r>.5) discard;
        vec3 V=cameraPosition-vP; float D=length(V); V/=D; float t=uT;
        vec2 s=vec2(0.); for(int i=0;i<4;i++) s+=uW[i].xy*uW[i].z*cos(dot(uW[i].xy,p)-uW[i].w*t+float(i)*1.7);
        float gust=.45+.9*smoothstep(.25,.75,fbm(p*.045+t*.012)); float cal=1.-.45*ft.g;
        mat2 M=mat2(.8,.6,-.6,.8);
        vec2 r=(rp(p/5.2+t*vec2(-.050,.012))*.030+(rp(M*p/2.1+t*vec2(-.075,-.03)))*M*.026+(rp(p.yx/13.+t*.012)).yx*.034)*gust*cal; r+=rp(M*p/.8+t*.06)*M*.016*gust*(1.-smoothstep(3.,16.,D));
        s+=r; float far=smoothstep(8.,170.,D); vec3 N=normalize(vec3(-s.x*(1.-far*.55),1.,-s.y*(1.-far*.55)));
        float nv=max(dot(N,V),.03), F=.02+.98*pow(1.-nv,5.)*(1.-.25*far); vec3 R=reflect(-V,N); R.y=abs(R.y)+far*.085+.02; R=normalize(R);
        vec3 ref=sky(R,2.+far*3.); vec2 mu=vM.xy/vM.w+N.xz*vec2(.55,.30)*clamp(4./D,.05,.9); vec4 mr=textureLod(tMir,clamp(mu,.002,.998),1.); ref=mix(ref,mr.rgb/max(mr.a,.05),clamp(mr.a,0.,1.));
        vec3 body=uDeep*(.62+.35*N.y)*mix(1.,.62,ft.g); float back=pow(clamp(dot(-V.xz,uSun.xz)*.5+.5,0.,1.),2.); body+=uGlow*(.10+clamp(vP.y*3.4+.12,0.,.5)*(.25+back)+clamp(length(s)*.8,0.,.25)*.35)*(1.-.5*ft.g);
        vec3 c=mix(body,ref,F);
        vec3 H=normalize(V+uSun); float nh=max(dot(N,H),0.), a2=.0012+.02*far; float sp=exp((nh*nh-1.)/(nh*nh*a2))/(3.14*a2*nh*nh*nh*nh); c+=vec3(1.,.93,.8)*min(sp*.02*3.*(.2+pow(1.-max(dot(H,V),0.),5.)*3.),6.)*(1.-ft.g*.6);
        float line=smoothstep(.40,.60,ft.b)*(1.-smoothstep(.60,.80,ft.b)); float fo=line*smoothstep(.30,.85,fbm(p*16.+vec2(t*.2,-t*.13))*.6+.5*fbm(p*3.-t*.1)+.05*sin(t*1.1+p.x+p.y)); c=mix(c,vec3(.80,.88,.90),fo*.34);
        vec3 hd=normalize(vec3(-V.x,.004,-V.z)); float hz=1.-exp(-D*.0035); c=mix(c,sky(hd,3.),hz*.75);
        float al=mix(.80,1.,clamp(F*1.6+fo+smoothstep(3.,14.,D-length(cameraPosition)*.6),0.,1.)); gl_FragColor=vec4(c,al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); sea.renderOrder = -1; sea.frustumCulled = false; S.add(sea);

    // Which bits of water are inside the hull? Look up at the boat from under the water and keep the wide parts.
    this.flat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uFoot: u.uFoot }, vertexShader: `uniform vec4 uFoot; void main(){ vec4 p=vec4(position,1.);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      p=modelMatrix*p; gl_Position=vec4((p.xz-uFoot.xy)*uFoot.zw*2.,(p.y+3.)/3.012*2.-1.,1.); }`, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' });
    this.kit = new Kit(B); this.kit.tex = this.tex.bind(this); this.tiles = {}; this.now = null; this.b2 = new THREE.Vector2();
  }
  // Wood, rope and paint pictures are shared by all the boats, so each is painted only once.
  tex(name, size) { const k = this.kit, j = k.junk, c = k.cache; k.junk = this.junk; k.cache = this.tiles; try { return Kit.prototype.tex.call(k, name, size); } finally { k.junk = j; k.cache = c; } }

  build(id, all) {
    const junk = [], deck = new THREE.Group(), info = all.info[id] || {}, k = this.kit; k.begin(junk); deck.name = 'deck'; const tick = [];
    const c = { THREE, B: this.B, kit: k, deck, above: deck, under: deck, both: deck, S: { standY: info.standY ?? .4 }, level: 1, standY: info.standY ?? .4, floorY: -3, bag: { junk, tick, deck, above: deck, under: deck, both: deck } };
    let out = null; const t0 = performance.now(); try { if (all.make[id]) out = all.make[id](c, { seed: 7, night: false }) || {}; } catch (e) { console.error('That boat did not build:', id, e); }
    if (!out) { deck.clear(); spare(c); out = {}; }
    deck.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); deck.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(deck); if (box.isEmpty()) box.set(new THREE.Vector3(-1, 0, -2), new THREE.Vector3(1, 1, 2));
    return { id, deck, junk, tick, box, info, out, ms: performance.now() - t0 };
  }
  free(b) { if (!b) return; this.scene.remove(b.deck); b.deck.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); b.junk.forEach((d) => d.dispose && d.dispose()); this.stale = b.junk; }
  // put a boat in the water
  moor(b) {
    this.scene.add(b.deck); const c = b.box.getCenter(new THREE.Vector3()), s = b.box.getSize(new THREE.Vector3()), r = Math.hypot(s.x, s.y, s.z) / 2 + .3, sh = this.sun.shadow.camera;
    this.sun.target.position.copy(c); this.sun.position.copy(this.dir).multiplyScalar(r + 5).add(c); Object.assign(sh, { left: -r, right: r, top: r, bottom: -r, near: 1, far: r * 2 + 10 }); sh.updateProjectionMatrix(); this.sun.shadow.normalBias = .008 + r * .003;
    const w = s.x + 2, d = s.z + 2, f = this.u.uFoot.value; f.set(c.x, c.z, 1 / w, 1 / d); b.deck.position.set(0, 0, 0); b.deck.rotation.set(0, 0, 0);
    const R = this.r, raw = this.B.rt(256, 512, { depth: true }), S = this.scene, cc = new THREE.Color(), hid = [this.dome, this.sea]; R.getClearColor(cc); hid.forEach((o) => { o.visible = false; }); const env = S.environment; S.overrideMaterial = this.flat; const au = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false;
    b.deck.traverse((o) => { if (o.isMesh) { o.userData.fc = o.frustumCulled; o.frustumCulled = false; } }); R.setClearColor(0x000000, 0); R.setRenderTarget(raw); R.clear(); R.render(S, this.cam); R.setRenderTarget(null);
    b.deck.traverse((o) => { if (o.isMesh) o.frustumCulled = o.userData.fc; }); S.overrideMaterial = null; S.environment = env; R.setClearColor(cc, 1); hid.forEach((o) => { o.visible = true; }); R.shadowMap.needsUpdate = au;
    // squeeze, so motors and rudders vanish; swell back almost to the hull; and blur it for the soft shade beside the boat
    const px = new THREE.Vector2(1 / w, 1 / d), thin = this.B.rt(256, 512), us = { t: { value: raw.texture }, k: { value: thin.texture }, m: { value: px } };
    this.B.run('uniform sampler2D t; uniform vec2 m; void main(){ float a=1.; for(int y=-5;y<=5;y++)for(int x=-5;x<=5;x++){ vec2 o=vec2(x,y)*.028; if(length(o)<.145) a=min(a,texture2D(t,vUv+o*m).r); } gl_FragColor=vec4(a); }', us, thin);
    this.B.run('uniform sampler2D t,k; uniform vec2 m; void main(){ float a=0.,b=0.,w=0.,n=0.,q=0.; for(int y=-5;y<=5;y++)for(int x=-5;x<=5;x++){ vec2 o=vec2(x,y); if(length(o)*.023<.118) a=max(a,texture2D(k,vUv+o*.023*m).r); float g=exp(-dot(o,o)*.09); b+=texture2D(t,vUv+o*.12*m).r*g; w+=g; q+=texture2D(t,vUv+o*.03*m).r*g; n+=g; } gl_FragColor=vec4(a,smoothstep(0.,.75,b/w),q/n+.18,1.); }', us, this.foot);
    raw.dispose(); thin.dispose(); this.settle(b, 0);
  }
  settle(b, dt) { // the boat rides the little waves
    const hz = Math.max(.8, (b.box.max.z - b.box.min.z) * .32), hx = Math.max(.35, (b.box.max.x - b.box.min.x) * .32), cz = (b.box.max.z + b.box.min.z) / 2, t = this.t, f = waveAt(0, cz - hz, t), k = waveAt(0, cz + hz, t), l = waveAt(-hx, cz, t), r = waveAt(hx, cz, t);
    b.deck.position.y = (f + k + l + r) / 4 * .7; b.deck.rotation.set(Math.atan2(k - f, 2 * hz) * -.6, 0, Math.atan2(r - l, 2 * hx) * .35); for (const fn of b.tick) { try { fn(t, dt); } catch { /* only decoration */ } }
  }
  // stand the camera where the whole boat fits
  aim(b, az, el, aspect, zoom = 1) {
    const s = b.box, C = this.cam, top = Math.min(s.max.y, 1.1 + (s.max.z - s.min.z) * (SAILS.has(b.id) ? .82 : .27)), tv = Math.tan(C.fov * .00873), th = tv * aspect * .94, up = tv * .92, dn = tv * .82; // a little room below, for the name
    // How far back must we be so that all eight corners of its box are in the picture? And how far to slide over?
    const fit = (a, far = 0) => { const S = Math.sin(a), c = Math.cos(a), se = Math.sin(el), ce = Math.cos(el); let L = -99, R = -99, T = -99, B = -99; const pt = [];
      for (const x of [s.min.x, s.max.x]) for (const z of [s.min.z, s.max.z]) for (const y of [-.12, top]) { const g = x * S + z * c, r = x * c - z * S, n = g * ce + y * se, u = y * ce - g * se; pt.push([r, u, n]); R = Math.max(R, r + th * n); L = Math.max(L, th * n - r); T = Math.max(T, u + up * n); B = Math.max(B, dn * n - u); }
      const d = Math.max((L + R) / (2 * th), (T + B) / (up + dn), far); return { d, pt, S, c, se, ce }; };
    const f = fit(az, mix(fit(az).d, fit(Math.PI / 2).d, .5)), d = Math.max(1.5, f.d); let ox = 0, oy = 0;
    for (let i = 0; i < 6; i++) { let a = 99, b2 = -99, e = 99, g = -99, m = 0; for (const [r, u, n] of f.pt) { const k = 1 / Math.max(.2, d - n), X = (r - ox) * k, Y = (u - oy) * k; a = Math.min(a, X); b2 = Math.max(b2, X); e = Math.min(e, Y); g = Math.max(g, Y); m += (d - n) / 8; } ox += (a + b2) / 2 * m * .9; oy += ((e + g) / 2 - tv * .05) * m * .9; } // slide until it sits in the middle
    C.zoom = zoom; C.aspect = aspect; C.rotation.set(-el, az, 0, 'YXZ');
    C.position.set(f.S * f.ce * d + f.c * ox - f.S * f.se * oy, Math.max(.3, f.se * d + f.ce * oy), f.c * f.ce * d - f.S * ox - f.c * f.se * oy); C.updateProjectionMatrix(); C.updateMatrixWorld();
  }
  mirror(w, h) { // the upside-down boat you see in the water
    const C = this.cam, M = this.mcam, u = this.u, mw = Math.max(64, w >> 1), mh = Math.max(64, h >> 1); if (!this.mir || this.mir.width !== mw || this.mir.height !== mh) { this.mir?.dispose(); this.mir = this.B.rt(mw, mh, { half: true, mips: true, depth: true }); u.tMir.value = this.mir.texture; }
    const e = C.matrixWorld.elements, p = new THREE.Vector3(e[12], -e[13], e[14]); M.position.copy(p); M.up.set(-e[4], e[5], -e[6]); M.lookAt(p.x - e[8], p.y + e[9], p.z - e[10]); M.projectionMatrix.copy(C.projectionMatrix); M.updateMatrixWorld();
    u.uMir.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(M.projectionMatrix).multiply(M.matrixWorldInverse);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), .0).applyMatrix4(M.matrixWorldInverse), P = M.projectionMatrix.elements, v = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), q = new THREE.Vector4((Math.sign(v.x) + P[8]) / P[0], (Math.sign(v.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    v.multiplyScalar(2 / v.dot(q)); P[2] = v.x; P[6] = v.y; P[10] = v.z + 1; P[14] = v.w; M.projectionMatrixInverse.copy(M.projectionMatrix).invert();
    this.sea.visible = this.dome.visible = false; const R = this.r; R.setClearColor(0x000000, 0); R.setRenderTarget(this.mir); R.clear(); R.render(this.scene, M); R.setRenderTarget(null); R.setClearColor(0x000000, 1); this.sea.visible = this.dome.visible = true;
  }
  paint(w, h) { this.u.uT.value = this.t; this.r.shadowMap.needsUpdate = true; this.mirror(w, h); this.r.render(this.scene, this.cam); }
  draw(dt) {
    const c = this.canvas, cw = c.clientWidth, ch = c.clientHeight; if (!this.now || !cw || !ch) return; if (cw !== this.w || ch !== this.h || this.r.getPixelRatio() !== this.px) { this.w = cw; this.h = ch; this.r.setPixelRatio(this.px); this.r.setSize(cw, ch, false); }
    this.t += dt; this.settle(this.now, dt); this.aim(this.now, this.az, this.el, cw / ch, this.zoom); this.paint(cw * this.px | 0, ch * this.px | 0);
    if (this.stale) { this.stale.forEach((d) => d.dispose && d.dispose()); this.stale = null; } // the shadow painter peeks at the last boat's pictures once more, so clear them again
  }
  // Take a small picture of a boat for its card. It is drawn in a corner of the same canvas, before anyone can see.
  snap(b) {
    const W = 336, H = 224, was = this.now, R = this.r; if (was && was !== b) this.scene.remove(was.deck); if (was !== b) this.moor(b); const old = R.getPixelRatio(), t = this.t; this.t = 5; this.settle(b, 0); this.aim(b, side(b.id), .15, W / H, 1.16);
    const el = R.domElement; if (el.width < W || el.height < H) { R.setPixelRatio(1); R.setSize(W, H, false); this.w = 0; } const pr = R.getPixelRatio(); R.setScissorTest(true); R.setViewport(0, 0, W / pr, H / pr); R.setScissor(0, 0, W / pr, H / pr); this.paint(W, H); 
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(el, 0, el.height - H, W, H, 0, 0, W, H); const url = c.toDataURL('image/jpeg', .86);
    R.setScissorTest(false); if (this.w) { R.setViewport(0, 0, this.w, this.h); } this.t = t; if (was !== b) { this.scene.remove(b.deck); if (was) this.moor(was); } if (was) this.draw(0); return url;
  }
  close() {
    this.free(this.now); this.now = this.stale = null; this.mir?.dispose(); this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); this.flat.dispose(); this.sun.dispose(); this.B.quad.geometry.dispose(); this.junk.forEach((d) => d.dispose()); this.junk.length = 0; this.tiles = {};
    this.r.dispose(); this.r.forceContextLoss();
  }
}
// A plain little boat, in case a real one can't be fetched
function spare({ kit, deck }) {
  const g = new THREE.CylinderGeometry(1, .72, .62, 40, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), n = Math.max(0, -z); p.setXYZ(i, p.getX(i) * .72 * (1 - n * n * .35), p.getY(i) + .12 + n * n * .22, z * 2.1); } g.computeVertexNormals();
  kit.mesh(deck, g, kit.mat({ color: 0xc8503c, roughness: .35, side: THREE.DoubleSide }), { cast: true }); const f = new THREE.CircleGeometry(1, 40); f.rotateX(-Math.PI / 2); f.scale(.58, 1, 1.7); f.translate(0, .06, 0); kit.mesh(deck, f, kit.mat({ color: 0xb98a55, roughness: .7 }));
  for (const z of [-.6, .7]) { const s = new THREE.BoxGeometry(1.25, .05, .26); s.translate(0, .28, z); kit.mesh(deck, s, kit.mat({ color: 0xa87642, roughness: .6 }), { cast: true }); }
}

// ---------- the screen ----------
const CSS = `
.by h2 { margin:2px 44px 8px; font-size:clamp(22px,5vw,30px); } .by h3 { margin:8px 0 2px; } .by-go .btn:disabled { opacity:1; background:#e6dcec; color:#5d5170; box-shadow:0 5px 0 #cfc2d8; }
.by-stage { position:relative; clear:both; border-radius:22px; overflow:hidden; height:clamp(210px,35vh,400px); background:linear-gradient(#8fc4e8,#dcecf3 52%,#2b7a94 53%,#0f4c66); touch-action:pan-y; cursor:grab; }
.by-stage:active { cursor:grabbing; } .by-stage canvas { width:100%; height:100%; display:block; opacity:0; transition:opacity .35s; } .by-stage.ready canvas { opacity:1; }
.by-stage .by-hint { position:absolute; left:12px; top:10px; padding:4px 11px; border-radius:12px; background:rgba(14,28,44,.5); color:#fff; font-weight:800; font-size:14px; pointer-events:none; transition:opacity .4s; }
.by-stage.spun .by-hint { opacity:0; }
.by-name { position:absolute; left:14px; right:14px; bottom:8px; text-align:left; color:#fff; pointer-events:none; display:flex; align-items:flex-end; justify-content:space-between; gap:8px; }
.by-name b { font:800 clamp(25px,6vw,36px)/1.05 'Sniglet',ui-rounded,'Nunito',system-ui,sans-serif; text-shadow:0 2px 6px rgba(0,15,35,.75),0 0 2px rgba(0,15,35,.6); }
.by-name span { flex:none; background:rgba(14,28,44,.6); border-radius:12px; padding:4px 11px; font-weight:800; font-size:16px; }
.by-stage .by-wait { position:absolute; inset:0; display:grid; place-items:center; pointer-events:none; opacity:0; transition:opacity .2s; } .by-stage.busy .by-wait { opacity:1; } .by-wait i { width:44px; height:44px; border-radius:50%; background:linear-gradient(#e6332a 50%,#fff 50%); box-shadow:inset -5px -6px 10px rgba(0,0,0,.25); animation:bob 1.1s infinite alternate ease-in-out; }
.by-about { min-height:78px; padding:4px 4px 0; } .by-about p { margin:5px auto; max-width:640px; } .by-about .why { color:#1f6b2c; } .by-about .why.no { color:#8a4b00; }
.by-go { display:flex; gap:4px 10px; justify-content:center; align-items:center; flex-wrap:wrap; min-height:66px; } .by-go .btn.big { font-size:clamp(20px,5.4vw,26px); padding:11px 26px; }
.by-wrap { position:relative; } .by-row { display:flex; gap:10px; overflow-x:auto; padding:6px 4px 12px; touch-action:pan-x pan-y; scrollbar-width:none; scroll-snap-type:x proximity; overscroll-behavior-x:contain; } .by-row::-webkit-scrollbar { display:none; }
.by-card { position:relative; flex:none; width:146px; padding:0 0 8px; border:4px solid var(--line); border-radius:18px; background:#fff; overflow:hidden; cursor:pointer; text-align:center; font:800 14px/1.2 'Nunito',system-ui,sans-serif; color:var(--ink); scroll-snap-align:center; display:flex; flex-direction:column; }
.by-card.on { border-color:var(--pink); background:#fff0f8; }
.by-pic { position:relative; aspect-ratio:3/2; width:100%; background:linear-gradient(#a9d2ec,#e3f0f4 50%,#3a879f 51%,#1b5c76); overflow:hidden; display:block; } .by-pic img { width:100%; height:100%; object-fit:cover; display:block; animation:by-in .3s; } @keyframes by-in { from { opacity:0; } }
.by-card b { font:800 17px/1.1 'Sniglet',ui-rounded,'Nunito',system-ui,sans-serif; padding:7px 5px 3px; } .by-card small { font-size:14px; padding:0 5px; }
.by-rib { position:absolute; left:0; top:7px; background:#2f8f40; color:#fff; font:800 14px/1 'Nunito',system-ui,sans-serif; padding:5px 10px 5px 8px; border-radius:0 11px 11px 0; box-shadow:0 2px 4px rgba(0,0,0,.25); } .by-rib.mine { background:#2478c4; } .by-rib.dream { background:#7a3fd0; } .by-rib.here { background:#c92f78; }
.by-all { display:grid; gap:10px; grid-template-columns:repeat(auto-fill,minmax(138px,1fr)); margin-top:8px; } .by-all .by-card { width:auto; } .by-card.no .by-pic { filter:grayscale(.6) opacity(.78); } .by-card.no b { opacity:.75; }
.by-card.no small { font-size:14px; } .by-card .nope { color:#8a4b00; }
.by-arrow { position:absolute; top:38%; width:44px; height:44px; border-radius:50%; border:3px solid var(--ink); background:#fff; font-size:24px; font-weight:800; line-height:1; cursor:pointer; z-index:2; padding:0; display:none; } .by-arrow.l { left:-6px; } .by-arrow.r { right:-6px; } @media (hover:hover) and (pointer:fine) { .by-arrow.show { display:block; } }
@media (min-width:760px) and (max-height:900px) { .by-stage { height:37vh; } } @media (max-height:700px) { .by-stage { height:clamp(180px,42vh,280px); } } @media (min-width:700px) { .by-card { width:156px; } } @media (min-width:700px) and (min-height:900px) { .by-stage { height:42vh; } }
@media (min-width:760px) { .by-mid { display:grid; grid-template-columns:1fr auto; gap:14px; align-items:center; padding:4px 6px; } .by-about { text-align:left; min-height:92px; display:flex; flex-direction:column; justify-content:center; } .by-about p { margin:3px 0; } .by-go { flex-direction:column; } }
@media (prefers-reduced-motion:reduce) { .by-pic img, .by-wait i { animation:none; } }
`;
const albums = new Map(); // small pictures of boats, kept until the page is closed. One album for each color of water

export function renderBoatYard(host, api) {
  if (!document.getElementById('by-css')) { const s = document.createElement('style'); s.id = 'by-css'; s.textContent = CSS; document.head.append(s); }
  const { BOATS = ALL, place = {} } = api, esc = api.esc || safe, beep = api.beep || (() => {}), tune = api.tune || (() => {});
  const album = [place.kind, place.water, place.land, place.mood, place.id in SPOTS ? place.id : ''].join('|'), pics = albums.get(album) || new Map(); albums.set(album, pics); if (albums.size > 6) albums.delete(albums.keys().next().value);
  const list = (api.list || []).filter((x) => BOATS[x.id]), here = new Map(list.map((x) => [x.id, x])), own = (id) => !!(api.owned && api.owned(id)), order = [...list.filter((x) => own(x.id)), ...list.filter((x) => !own(x.id))], rest = Object.keys(BOATS).filter((id) => !here.has(id));
  const coins = () => { const c = typeof api.coins === 'function' ? api.coins() : api.S && api.S.coins; return Number.isFinite(c) ? c : +api.coins || 0; }, free = (id) => !!(here.get(id) && here.get(id).free), lock = (id) => (api.lock ? api.lock(id) : 0), price = (id) => Math.max(0, Math.round(+(api.price ? api.price(id) : BOATS[id].price) || 0));
  const fmt = (n) => n.toLocaleString('en-US');
  let sel = here.has(api.now) ? api.now : order[0] ? order[0].id : rest[0], all = null, live = true, stage = null, raf = 0, timer = 0, last = 0, seen = true, slow = 0, open = false, held = null, want = null, bought = null;

  const card = (id) => { const b = BOATS[id], ok = here.has(id), at = api.now === id, p = price(id);
    const rib = at ? '<span class="by-rib here">Your boat</span>' : own(id) ? '<span class="by-rib mine">Yours!</span>' : here.get(id) && here.get(id).dream ? '<span class="by-rib dream">⭐ Dream boat</span>' : '';
    const foot = !ok ? `<small class="nope">Not for this water</small><small>${uses(id, 2)}</small>` : `<small>${own(id) ? 'You own it' : lock(id) ? `🔒 Level ${lock(id)}` : `🪙 ${fmt(p)}`}</small>`;
    return `<button type="button" class="by-card ${id === sel ? 'on' : ''} ${ok ? '' : 'no'}" data-boat="${esc(id)}" aria-pressed="${id === sel}"><span class="by-pic">${pics.has(id) ? `<img src="${pics.get(id)}" alt="">` : ''}${rib}</span><b>${esc(b.name)}</b>${foot}</button>`; };
  const uses = (id, n = 9) => { const k = (BOATS[id].kinds || []).filter((x) => KIND_INFO[x]); return k.slice(0, n).map((x) => `${KIND_INFO[x].icon} ${KIND_INFO[x].label}`).join(n > 3 ? ', ' : '<br>'); };

  host.innerHTML = `<div class="by"><h2>🚤 Boats for ${esc(place.name || 'this place')}</h2>
    <div class="by-stage busy"><canvas aria-label="The boat in 3D. Drag to spin it."></canvas><div class="by-wait"><i></i></div><div class="by-hint">👆 Drag to spin me</div><div class="by-name"><b></b><span hidden></span></div></div>
    <div class="by-mid"><div class="by-about" aria-live="polite"></div><div class="by-go"></div></div>
    ${order.length ? `<h3>Good boats here</h3><div class="by-wrap"><button type="button" class="by-arrow l" aria-label="Back">‹</button><div class="by-row"></div><button type="button" class="by-arrow r" aria-label="More">›</button></div>` : ''}
    ${rest.length ? `<button type="button" class="btn blue" data-all aria-expanded="false">See all boats</button><div class="by-all" hidden></div>` : ''}</div>`;
  const q = (s) => host.querySelector(s), box = q('.by-stage'), cv = q('canvas'), row = q('.by-row'), grid = q('.by-all'), tag = q('.by-name span');

  function cards() { if (row) row.innerHTML = order.map((x) => card(x.id)).join(''); if (grid && open) grid.innerHTML = rest.map(card).join(''); host.querySelectorAll('[data-boat]').forEach((el) => { eye.observe(el); }); }
  function mark() { host.querySelectorAll('[data-boat]').forEach((el) => { const on = el.dataset.boat === sel; el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); }); }
  function words() {
    const b = BOATS[sel]; if (!b) { q('.by-about').innerHTML = '<p>No boats for this water. Fish from the shore!</p>'; return; } const h = here.get(sel), inf = (all && all.info[sel]) || {}, m = inf.length || b.length;
    q('.by-name b').textContent = b.name; tag.hidden = !m; if (m) tag.textContent = `📏 ${Math.round(m * 3.281)} feet long`;
    q('.by-about').innerHTML = `<p>${esc(b.line || '')}</p>${h ? `<p class="why">${h.why ? '✓ ' + esc(h.why) : ''}</p>` : `<p class="why no">This boat isn't made for this water. It likes: ${uses(sel) || 'faraway places'}</p>`}`;
    const p = price(sel), mine = own(sel) || free(sel), miss = p - coins(), at = api.now === sel; let go;
    if (!h) go = '<button type="button" class="btn big" disabled>Not for this water</button>';
    else if (mine) go = `<button type="button" class="btn big green" data-go>🎣 ${at ? 'Keep fishing!' : 'Fish from this boat!'}</button>`;
    else if (lock(sel)) go = `<div><button type="button" class="btn big gold" disabled>🔒 Unlocks at level ${lock(sel)}</button><p class="small" style="margin:0">Then it costs 🪙 ${fmt(p)}. Catch fish to level up!</p></div>`;
    else if (miss > 0) go = `<div><button type="button" class="btn big gold" disabled>Buy 🪙 ${fmt(p)}</button><p class="small" style="margin:0">You need ${fmt(miss)} more ${miss === 1 ? 'coin' : 'coins'}. Catch some fish!</p></div>`;
    else go = `<button type="button" class="btn big gold" data-buy>Buy 🪙 ${fmt(p)}</button>`;
    q('.by-go').innerHTML = (bought === sel ? '<p style="width:100%;margin:0;font-size:20px">🎉 It\'s yours!</p>' : '') + go + (api.shore ? `<button type="button" class="btn blue" data-shore>${api.now === 'shore' ? 'Stay as I am' : esc(api.shore)}</button>` : '');
  }

  // ---------- 3D ----------
  const put = (id, url) => { pics.set(id, url); host.querySelectorAll('[data-boat]').forEach((el) => { if (el.dataset.boat === id && !el.querySelector('img')) el.querySelector('.by-pic').insertAdjacentHTML('afterbegin', `<img src="${url}" alt="">`); }); };
  const near = new Set(), eye = new IntersectionObserver((L) => { for (const e of L) e.isIntersecting ? near.add(e.target.dataset.boat) : near.delete(e.target.dataset.boat); next(); }, { rootMargin: '60px 120px' });
  const eye2 = new IntersectionObserver((L) => { seen = L[L.length - 1].isIntersecting; if (seen) run(); }); eye2.observe(box);
  function run() { if (live && seen && stage && !raf) { last = 0; raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0; if (!live) return; if (!host.isConnected || !cv.isConnected) return leave(); if (!seen) return; const gap = last ? now - last : 16, dt = clamp(gap / 1000, 0, .06); last = now;
    if (held === null) { stage.az += stage.spin * dt; stage.spin = mix(stage.spin, stage.spin < 0 ? -.22 : .22, 1 - Math.exp(-dt * 1.6)); } stage.zoom = mix(stage.zoom, 1, 1 - Math.exp(-dt * 4)); stage.draw(dt);
    if (gap < 400) { slow = mix(slow, gap, .05); if (slow > 42 && stage.px > 1) { stage.px = Math.max(1, stage.px - .5); slow = 20; } } // an older tablet: draw a bit softer, so it stays smooth
    raf = requestAnimationFrame(frame);
  }
  function show(id) { // swap the big boat. A short wait lets the new words appear first
    want = id; box.classList.add('busy'); clearTimeout(timer); timer = setTimeout(() => {
      timer = 0; if (!live || !stage || !all) return; try { const b = stage.build(id, all), old = stage.now; stage.free(old); stage.now = b; stage.moor(b); stage.zoom = .86; stage.az = side(id); stage.spin = .22; if (!pics.has(id)) put(id, stage.snap(b)); stage.draw(0); box.classList.add('ready'); } catch (e) { console.error(e); }
      want = null; box.classList.remove('busy'); run(); next(); }, 30);
  }
  function next() { // photograph the boats on the cards you can see, one at a time
    if (!live || timer || want || !stage || !all) return; const id = [...near].find((x) => !pics.has(x)); if (!id) return;
    timer = setTimeout(() => { timer = 0; if (!live) return; if (held === null && !want) { let b = null; try { b = stage.build(id, all); put(id, stage.snap(b)); } catch (e) { console.error(e); pics.set(id, ''); } stage.free(b); last = 0; } next(); }, 140);
  }
  function pick(id) { if (!BOATS[id] || id === sel) return; sel = id; bought = null; beep(560, .05); mark(); words(); if (stage) show(id); const c = host.closest('.card'); if (c && box.getBoundingClientRect().bottom < c.getBoundingClientRect().top + 120) box.scrollIntoView({ block: 'start', behavior: 'smooth' }); }

  // drag to spin. Sliding up or down still scrolls the page on a tablet
  const down = (e) => { if (e.button) return; held = { x: e.clientX, y: e.clientY, t: e.timeStamp, v: 0 }; try { box.setPointerCapture(e.pointerId); } catch { /* fine */ } };
  const move = (e) => { if (held === null || !stage) return; const dx = e.clientX - held.x, dy = e.clientY - held.y, dt = Math.max(1, e.timeStamp - held.t); stage.az -= dx * .0095; if (e.pointerType === 'mouse') stage.el = clamp(stage.el + dy * .004, .07, .8); held.v = mix(held.v, -dx * .0095 / dt * 1000, .5); held.x = e.clientX; held.y = e.clientY; held.t = e.timeStamp; if (Math.abs(dx) > 1) box.classList.add('spun'); };
  const up = (e) => { if (held === null) return; if (stage) { const v = e.timeStamp - held.t > 90 ? 0 : clamp(held.v, -6, 6); stage.spin = Math.abs(v) < .3 ? (stage.spin < 0 ? -.05 : .05) : v; } held = null; next(); };
  box.addEventListener('pointerdown', down); box.addEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) box.addEventListener(n, up);
  const lost = (e) => { e.preventDefault(); if (!live) return; box.classList.remove('ready'); try { cancelAnimationFrame(raf); raf = 0; } catch { /* fine */ } stage = null; }; cv.addEventListener('webglcontextlost', lost);

  const click = (e) => { const t = e.target.closest('button'); if (!t || !live || t.disabled) return;
    if (t.dataset.boat) return pick(t.dataset.boat);
    if ('go' in t.dataset) { beep(700, .08); return api.choose(sel); }
    if ('shore' in t.dataset) { beep(600, .08); return api.choose('shore'); }
    if ('buy' in t.dataset) { if (lock(sel) || coins() < price(sel)) return words(); t.disabled = true; const id = sel; Promise.resolve(api.buy(id)).then((r) => { if (!live) return; if (r !== false && own(id)) { bought = id; tune([660, 880, 1100, 1320]); } cards(); words(); }).catch((x) => { console.error(x); if (live) words(); }); return; }
    if ('all' in t.dataset) { open = !open; beep(520, .05); t.textContent = open ? 'Hide the other boats' : 'See all boats'; t.setAttribute('aria-expanded', open); grid.hidden = !open; grid.innerHTML = open ? rest.map(card).join('') : ''; near.clear(); eye.disconnect(); host.querySelectorAll('[data-boat]').forEach((el) => eye.observe(el)); if (open) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    if (t.classList.contains('by-arrow')) row.scrollBy({ left: (t.classList.contains('l') ? -1 : 1) * row.clientWidth * .8, behavior: 'smooth' }); };
  host.addEventListener('click', click);
  const arrows = () => { if (!row) return; q('.by-arrow.l').classList.toggle('show', row.scrollLeft > 8); q('.by-arrow.r').classList.toggle('show', row.scrollLeft + row.clientWidth < row.scrollWidth - 8); }; if (row) row.addEventListener('scroll', arrows, { passive: true });

  function leave() {
    if (!live) return; live = false; cancelAnimationFrame(raf); clearTimeout(timer); clearTimeout(first); eye.disconnect(); eye2.disconnect(); host.removeEventListener('click', click); cv.removeEventListener('webglcontextlost', lost); try { stage && stage.close(); } catch (e) { console.error(e); } stage = null;
  }
  cards(); words(); arrows();
  const first = setTimeout(async () => { // let the words show before the heavy work begins
    try { all = await openShed(); if (!live) return; stage = new Stage(cv, place); } catch (e) { console.error(e); box.classList.remove('busy'); q('.by-hint').textContent = 'The 3D boat is having a nap'; if (live) words(); return; }
    words(); const at = row && row.querySelector('.on'); if (at) row.scrollLeft = at.offsetLeft - row.clientWidth / 2 + at.offsetWidth / 2; if (sel) show(sel); else box.classList.remove('busy');
  }, 40);
  leave.stage = () => stage; // so the tests can look inside
  return leave;
}
