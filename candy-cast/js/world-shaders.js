// Shared bits of shader code for the fishing world: air haze, water fog, caustics (the dancing net
// of sunlight you see on the bottom of a pool), tone mapping, noise, and a small "picture baker"
// that lets the graphics chip paint our textures when a spot opens.
import * as THREE from '../lib/three.module.min.js';

// One little block of numbers that EVERY material in the game can read. Because it is a typed array,
// three.js passes it around by reference, so changing it here changes it everywhere at once.
//  0: sun direction xyz, time        1: sun colour rgb, 1 = we are under water
//  2: haze colour rgb, haze per m    3: extra haze glow toward the sun rgb, haze height
//  4: deep water colour rgb, -       5: how fast water eats red, green, blue (per m), caustic strength
//  6: colour looking up rgb, 1 = capturing the sea bed picture
//  7: light left at depth (keep) , sun shafts, floor y, river flow
//  8: wind x, wind z, how fine the caustic net is, -           9: lamp position xyz, lamp on    10: lamp colour rgb, -
export const G = new Float32Array(48);
G[1] = 1; G[34] = 1.2;

export const NOISE = /* glsl */`
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
// smooth noise that repeats every 'r' cells, so textures tile
float vnT(vec2 p, vec2 r){ vec2 i=floor(p), f=p-i; f=f*f*f*(f*(f*6.-15.)+10.);
  vec2 a=mod(i,r), b=mod(i+1.,r);
  return mix(mix(h21(a),h21(vec2(b.x,a.y)),f.x),mix(h21(vec2(a.x,b.y)),h21(b),f.x),f.y); }
float fbmT(vec2 p, vec2 r, int o){ float s=0.,a=.5,t=0.; for(int i=0;i<10;i++){ if(i>=o)break; s+=a*vnT(p+float(i)*17.,r); t+=a; a*=.5; p*=2.; r*=2.; } return s/t; }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); a*=.5; p=mat2(1.6,1.2,-1.2,1.6)*p; } return s; }
float vn3(vec3 p){ vec3 i=floor(p), f=p-i; f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
// cells: x = distance to nearest point, y = second nearest, z = a random number for the cell
vec3 worT(vec2 p, vec2 r){ vec2 i=floor(p), f=p-i; float a=9.,b=9.,id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), c=mod(i+g,r); vec2 o=g+h22(c)-f; float d=dot(o,o);
    if(d<a){b=a;a=d;id=h21(c+7.7);} else if(d<b)b=d; } return vec3(sqrt(a),sqrt(b),id); }
`;

// Water and air. Used by every material through the patched fog chunk, and by our own shaders.
export const AIR = /* glsl */`
uniform vec4 wG[12];
#define wSun wG[0].xyz
#define wTime wG[0].w
#define wUnder wG[1].w
float wCaus(vec3 p){
  vec2 u=(p.xz - wSun.xz*p.y*.75)*.62*wG[8].z;
  // bend the net so it never looks like a grid
  u+=.35*vec2(sin(u.y*.7+wTime*.31),cos(u.x*.6-wTime*.27));
  vec2 q=mod(u*2.4,6.2831853)-250.; vec2 i=q; float c=1., t=wTime*.55+23.;
  for(int n=0;n<4;n++){ float a=t*(1.-3.5/float(n+1));
    i=q+vec2(cos(a-i.x)+sin(a+i.y), sin(a-i.y)+cos(a+i.x));
    c+=1./length(vec2(q.x/(sin(i.x+a)/.005), q.y/(cos(i.y+a)/.005))); }
  c=1.17-pow(c/4.,1.4); c=pow(abs(c),8.);
  float soft=clamp(-p.y*.035,0.,.8);
  return mix(clamp(c,0.,4.)*1.7+.42, 1., soft);
}
// how much of each colour of light is left at height y (negative = deeper)
vec3 wDim(float y){ return exp(min(y,0.)*wG[5].rgb*wG[7].x); }
// the colour of open water when you look along d from depth y
vec3 wDeep(vec3 d, float y){
  float up=clamp(d.y*.5+.5,0.,1.);
  vec3 c=mix(wG[4].rgb*.55, wG[4].rgb*1.25, smoothstep(.0,.62,up));
  c=mix(c, wG[6].rgb, pow(up,5.));
  vec3 s=normalize(vec3(wSun.x*.75,max(wSun.y,.55),wSun.z*.75));
  float sd=max(dot(d,s),0.);
  c+=(wG[4].rgb*1.1+wG[6].rgb*.12)*pow(sd,5.)+wG[6].rgb*pow(sd,40.)*.35;
  return c*wDim(y*.55);
}
vec3 wHaze(vec3 d){ float s=max(dot(normalize(vec3(d.x,0.,d.z)+1e-5),normalize(vec3(wSun.x,0.,wSun.z)+1e-5)),0.); return wG[2].rgb+wG[3].rgb*pow(s,6.); }
vec3 wFog(vec3 c, vec3 P, vec3 C){
  vec3 v=P-C; float L=length(v); vec3 d=v/max(L,1e-4);
  if(wUnder>.5){
    vec3 t=exp(-wG[5].rgb*L);
    return c*wDim(P.y)*t + wDeep(d,C.y)*(1.-t);
  }
  float hf=wG[3].w, a=max(C.y,0.), b=max(P.y,0.), dy=b-a;
  float e=abs(dy)<.01? exp(-a/hf) : hf*(exp(-a/hf)-exp(-b/hf))/dy;
  float f=1.-exp(-L*wG[2].w*e);
  return mix(c, wHaze(d), f);
}
`;

let patched = false;
// Teach every built-in three.js material our haze, water and caustics. Call once, before drawing.
export function patchThree() {
  if (patched) return; patched = true;
  const C = THREE.ShaderChunk;
  for (const k of ['standard', 'physical', 'basic', 'lambert', 'phong', 'points', 'sprite', 'dashed', 'toon', 'matcap']) {
    const L = THREE.ShaderLib[k]; if (L) L.uniforms.wG = { value: G };
  }
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vWP;\n#endif\n';
  C.fog_vertex = '#ifdef USE_FOG\n vWP=(mvPosition.xyz-viewMatrix[3].xyz)*mat3(viewMatrix);\n#endif\n';
  C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying vec3 vWP;\n' + AIR + '\n#endif\n';
  C.fog_fragment = '';
  C.tonemapping_fragment = `
#ifdef USE_FOG
  if(wG[6].w>.5) gl_FragColor.a=vWP.y;            // taking the sea bed picture: remember the height
  else {
    gl_FragColor.rgb=wFog(gl_FragColor.rgb,vWP,-viewMatrix[3].xyz*mat3(viewMatrix));
    #ifdef PREMULTIPLIED_ALPHA
    #endif
  }
#endif
` + C.tonemapping_fragment;
  // sunlight under water arrives as a dancing net
  C.lights_fragment_begin = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
    `getDirectionalLightInfo( directionalLight, directLight );
#ifdef USE_FOG
    if(wUnder>.5 && wG[5].w>0. && wG[6].w<.5) directLight.color*=.95*mix(1.,wCaus(vWP),wG[5].w*smoothstep(.15,-.25,vWP.y));
#endif
`);
  // and water glows softly from all around
  C.lights_fragment_begin += `
#if defined( RE_IndirectDiffuse ) && defined( USE_FOG )
  if(wUnder>.5 && wG[6].w<.5) irradiance+=mix(wG[4].rgb*1.5,wG[6].rgb,(normal*mat3(viewMatrix)).y*.5+.5)*(1.1*wG[7].x+.22);
#endif
`;
  // A gentle film curve: colours stay true in the middle, bright parts roll off softly like a real camera.
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
vec3 wCurve(vec3 x){
  const float m=.20,a=1.02,c=1.28,P=1.,l=.36;
  float l0=(P-m)*l/a, S0=m+l0, S1=m+a*l0, C2=a*P/(P-S1);
  vec3 w0=1.-smoothstep(0.,m,x), w2=step(m+l0,x), w1=1.-w0-w2;
  vec3 T=m*pow(max(x,0.)/m,vec3(c)), Lx=m+a*(x-m), S=P-(P-S1)*exp(-C2*(x-S0)/P);
  return T*w0+Lx*w1+S*w2; }
vec3 CustomToneMapping( vec3 color ) {
  color*=toneMappingExposure;
  float Y=max(dot(color,vec3(.2126,.7152,.0722)),1e-5);
  vec3 a=wCurve(color), b=color*(wCurve(vec3(Y)).x/Y);
  b=mix(b,vec3(1.),smoothstep(.9,3.5,max(b.r,max(b.g,b.b)))); 
  return clamp(mix(a,b,.35),0.,1.); }
`);
}

// ---------- the picture baker ----------
const QV = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Baker {
  constructor(renderer) {
    this.r = renderer; this.scene = new THREE.Scene(); this.cam = new THREE.Camera();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); this.quad.frustumCulled = false; this.scene.add(this.quad);
    this.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  // run a full-screen shader into a render target. tiles>1 draws it in strips so the chip never stalls for long.
  run(frag, uniforms, rt, tiles = 1) {
    const r = this.r, m = new THREE.ShaderMaterial({ vertexShader: QV, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms: uniforms || {}, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false, fog: false });
    this.quad.material = m;
    const old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false;
    if (tiles > 1) { rt.scissorTest = true; const h = Math.ceil(rt.height / tiles); for (let i = 0; i < tiles; i++) { rt.scissor.set(0, i * h, rt.width, h); r.setRenderTarget(rt); r.render(this.scene, this.cam); r.getContext().flush(); } rt.scissorTest = false; rt.scissor.set(0, 0, rt.width, rt.height); } 
    else { r.setRenderTarget(rt); r.render(this.scene, this.cam); }
    r.setRenderTarget(old); r.autoClear = ac; m.dispose();
    return rt.texture;
  }
  rt(w, h, o = {}) {
    const t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: !!o.depth, type: o.half ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: o.mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: !!o.mips, wrapS: o.wrap ?? THREE.ClampToEdgeWrapping, wrapT: o.wrapT ?? o.wrap ?? THREE.ClampToEdgeWrapping, anisotropy: o.mips ? this.aniso : 1, colorSpace: o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace, samples: o.samples || 0 });
    return t;
  }
  // Paint a surface. glsl must define:  float H(vec2 u)  height 0..1   and   vec4 C(vec2 u, float h, vec3 n)  colour + roughness
  // u goes 0..1 and must tile. Gives { map, normalMap, roughnessMap } ready for a standard material.
  surface(glsl, size = 512, bump = 1, list = null) {
    const e = (1 / size).toFixed(8), B = (bump * size / 256).toFixed(4);
    const head = NOISE + glsl + `
      vec3 nrm(vec2 u){ float a=H(u-vec2(${e},0)),b=H(u+vec2(${e},0)),c=H(u-vec2(0,${e})),d=H(u+vec2(0,${e})); return normalize(vec3((a-b)*${B}*16.,(c-d)*${B}*16.,1.)); }`;
    const A = this.rt(size, size, { mips: true, wrap: THREE.RepeatWrapping, srgb: true }), N = this.rt(size, size, { mips: true, wrap: THREE.RepeatWrapping });
    this.run(head + 'void main(){ vec4 c=C(vUv,H(vUv),nrm(vUv)); gl_FragColor=vec4(max(c.rgb,0.),1.); }', null, A, size > 512 ? 4 : 1);
    this.run(head + 'void main(){ vec3 n=nrm(vUv); gl_FragColor=vec4(n*.5+.5,1.); }', null, N, size > 512 ? 4 : 1);
    if (list) list.push(A, N);
    return { map: A.texture, normalMap: N.texture };
  }
}
