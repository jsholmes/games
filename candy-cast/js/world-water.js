// The water. A sheet that follows the camera, lifted by real travelling waves (Gerstner waves), with
// finer ripples from a picture of a wind-blown sea laid on top several times over. It mirrors the
// sky and shore, sparkles in the sun, and lets you see the bottom where it is shallow and clear.
import * as THREE from '../lib/three.module.min.js';
import { G, NOISE, AIR } from './world-shaders.js';
import { Sky } from './world-sky.js';

const NW = 8, NR = 12, NF = 8, NS = 8;
const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------- a tile of wind-blown ripples, made the way ocean scientists do it (a sum of thousands of waves) ----------
function fft2(re, im, N) {
  const br = new Uint32Array(N), lg = Math.log2(N); for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < lg; b++) if (i >> b & 1) r |= 1 << (lg - 1 - b); br[i] = r; }
  const a = new Float64Array(N), b = new Float64Array(N);
  const line = (off, st) => {
    for (let i = 0; i < N; i++) { a[br[i]] = re[off + i * st]; b[br[i]] = im[off + i * st]; }
    for (let L = 2; L <= N; L <<= 1) { const an = 2 * Math.PI / L, H = L >> 1; for (let k = 0; k < H; k++) { const c = Math.cos(an * k), s = Math.sin(an * k); for (let i = k; i < N; i += L) { const j = i + H, x = a[j] * c - b[j] * s, y = a[j] * s + b[j] * c; a[j] = a[i] - x; b[j] = b[i] - y; a[i] += x; b[i] += y; } } }
    for (let i = 0; i < N; i++) { re[off + i * st] = a[i]; im[off + i * st] = b[i]; }
  };
  for (let y = 0; y < N; y++) line(y * N, 1); for (let x = 0; x < N; x++) line(x, N);
}
function rippleTile(N, aniso) {
  const R = rng(91), re = new Float64Array(N * N), im = new Float64Array(N * N), gs = () => Math.sqrt(-2 * Math.log(R() + 1e-9)) * Math.cos(6.2832 * R());
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const kx = x < N / 2 ? x : x - N, ky = y < N / 2 ? y : y - N, k = Math.hypot(kx, ky); if (k < 2 || k > N * .42) continue;
    const c = kx / k, dir = .22 + Math.pow(Math.abs(c), 2.2), p = Math.pow(k, -1.72) * Math.exp(-9 / (k * k)) * Math.exp(-Math.pow(k / (N * .30), 2)) * dir;
    re[y * N + x] = gs() * p; im[y * N + x] = gs() * p;
  }
  fft2(re, im, N);
  let s = 0; for (let i = 0; i < N * N; i++) s += re[i] * re[i]; s = Math.sqrt(s / N / N);
  const h = new Float32Array(N * N); for (let i = 0; i < N * N; i++) { const v = re[i] / s; h[i] = (Math.exp(.33 * v) - 1) / .33; } // pointy tops, round dips
  const d = new Uint8Array(N * N * 4); let v2 = 0; const sx = new Float32Array(N * N), sy = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; sx[i] = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]; sy[i] = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; v2 += sx[i] * sx[i] + sy[i] * sy[i]; }
  const q = 1 / Math.sqrt(v2 / N / N); // slopes now have an average size of 1
  for (let i = 0; i < N * N; i++) { const a = sx[i] * q, b = sy[i] * q, c = (v) => Math.max(0, Math.min(255, v)); d[i * 4] = c(127.5 + a * 36); d[i * 4 + 1] = c(127.5 + b * 36); d[i * 4 + 2] = c((a * a + b * b) * 25); d[i * 4 + 3] = c(127.5 + h[i] * 40); }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}

const WAVES = /* glsl */`
uniform vec4 uW[${NW}]; uniform vec4 uQ[${NW}]; // uW: kx, kz, height, speed   uQ: steepness*dirx, *dirz, wavelength, phase
`;
const VERT = /* glsl */`
${AIR}
${WAVES}
uniform vec4 uCam; // camera x, z, cos, sin of its heading
varying vec3 vP; varying vec2 vR; varying vec4 vC; varying float vFade;
void main(){
  vec2 p=vec2(position.x*uCam.z+position.z*uCam.w, -position.x*uCam.w+position.z*uCam.z)+uCam.xy; vR=p;
  float cell=max(length(position.xz)*.045,.02); vec3 P=vec3(p.x,0.,p.y);
  for(int i=0;i<${NW};i++){ float f=dot(uW[i].xy,p)-uW[i].w*wTime+uQ[i].w, a=1.-smoothstep(uQ[i].z*.22,uQ[i].z*.5,cell); float c=cos(f)*a; P.y+=uW[i].z*sin(f)*a; P.xz+=uQ[i].xy*c; }
  vP=P; vC=projectionMatrix*viewMatrix*vec4(P,1.); gl_Position=vC; }
`;
const COMMON = /* glsl */`
${WAVES}
uniform sampler2D tRip, tFoam; uniform vec4 uRip; // ripple strength, tile size, wind patches, -
uniform vec4 uRing[${NR}]; uniform float uRings;
varying vec3 vP; varying vec2 vR; varying vec4 vC;
// slope of the big waves, and how squashed the water is (z), which is where white caps grow
vec3 bigSlope(float dist){ vec2 s=vec2(0.); float j=0.;
  for(int i=0;i<${NW};i++){ float f=dot(uW[i].xy,vR)-uW[i].w*wTime+uQ[i].w; float a=1.-smoothstep(uQ[i].z*14.,uQ[i].z*45.,dist);
    s+=uW[i].xy*(uW[i].z*cos(f)*a); j+=dot(uW[i].xy,uQ[i].xy)*sin(f)*a; } return vec3(s,j); }
vec2 ripS(vec4 t){ return (t.xy-.498)*7.08; }
vec2 rings(vec2 p){ vec2 s=vec2(0.); for(int i=0;i<${NR};i++){ if(float(i)>=uRings) break; vec4 r=uRing[i]; vec2 v=p-r.xy; float d=length(v)+1e-3, A=abs(r.w);
    float front=r.z*(.75+.55*min(A,2.)), w=.35+.25*min(A,2.)+r.z*.22, x=(d-front)/w;
    if(abs(x)<3.5){ float k=21./(1.+.6*A+r.z*.35); s+=v/d*cos((d-front)*k)*exp(-x*x*.8)*min(A,1.6)*.24*exp(-r.z*.6)/(1.+d*.10); } } return s; }
`;

const FRAG = /* glsl */`
${NOISE}
${AIR}
${COMMON}
${Sky.LOOK}
uniform vec3 uBody, uGlow; uniform float uFoamy;
uniform sampler2D tBed, tAux, tMir; uniform vec4 uRect; uniform vec3 uBedOn; // on, average depth far away, caustics
uniform float uMir; uniform vec2 uFov;
uniform vec4 uPuff[${NF}]; uniform float uPuffs;
uniform vec4 uFish[${NS}]; uniform vec2 uFishD[${NS}]; uniform float uFishes;
uniform vec3 uFoamC; uniform vec4 uHull; // boat: half width, front z, how much foam, back z
uniform float uHullW[24]; // half widths of your own boat from front to back
vec4 bed(vec2 p){ return texture2D(tBed,(p-uRect.xy)*uRect.zw); }
void main(){
  vec3 V=cameraPosition-vP; float dist=length(V); V/=dist;
  vec2 p=vP.xz; vec3 big=bigSlope(dist);
  vec2 auv=(p-uRect.xy)*uRect.zw; vec4 aux=texture2D(tAux,clamp(auv,.003,.997));
  float inMap=step(0.,auv.x)*step(auv.x,1.)*step(0.,auv.y)*step(auv.y,1.);
  // gusts: patches of ruffled and of glassy water
  vec2 w1=wG[8].xy; 
  float gust=texture2D(tRip,p/97.+w1*wTime*.006).a*.6+texture2D(tRip,p.yx/271.-w1*wTime*.003).a*.6-.1;
  float patchy=mix(1.,smoothstep(.25,.78,gust)*1.7+.12,uRip.z);
  float pw=0.; for(int i=0;i<${NF};i++){ if(float(i)>=uPuffs) break; vec4 f=uPuff[i]; pw+=f.w*(1.-smoothstep(.2,1.,length(p-f.xy)/f.z)); }
  float amp=uRip.x*patchy*mix(1.,aux.a*2.,inMap)+min(pw,1.)*.11;
  float T=uRip.y, t=wTime;
  vec2 s; float var;
#ifdef FLOW
  vec2 fl=(aux.rg*2.-1.)*wG[7].w; float ph=t*.45; float a0=fract(ph), a1=fract(ph+.5), m=abs(a0*2.-1.);
  vec2 wr=vec2(0.); 
  vec4 r1=texture2D(tRip,(p-fl*a0*2.2)/T), r2=texture2D(tRip,(p-fl*a1*2.2)/T+.37), r3=texture2D(tRip,(p.yx-fl.yx*a0*2.2)/(T*.31)), r4=texture2D(tRip,(p.yx-fl.yx*a1*2.2)/(T*.31)+.71);
  vec4 r5=texture2D(tRip,p/(T*2.3)+.13);
  vec4 A=mix(r1,r2,m), B2=mix(r3,r4,m); s=ripS(A)*.75+ripS(B2).yx*.6+ripS(r5)*.5; var=A.b*.6+B2.b*.4+r5.b*.2;
  s*=1.+.0*m;
#else
  mat2 M1=mat2(.94,.34,-.34,.94), M2=mat2(.77,-.64,.64,.77);
  vec4 r1=texture2D(tRip,(p-w1*t*.62)/T);
  vec4 r2=texture2D(tRip,(M1*p-w1*t*.40)/(T*.37)+.31);
  vec4 r3=texture2D(tRip,(M2*p-w1*t*1.15)/(T*3.7)+.67);
  vec4 r4=texture2D(tRip,(M1*p+w1.yx*t*.23)/(T*.13)+.11);
  float nearF=1.-smoothstep(3.,16.,dist);
  s=ripS(r1)*.62+(ripS(r2)*M1)*.52+(ripS(r3)*M2)*.55+(ripS(r4)*M1)*.42*nearF;
  var=r1.b*.38+r2.b*.27+r3.b*.30+r4.b*.18*nearF;
#endif
  var*=10.2; vec2 wr0=s*amp; float lost=max(var-dot(s,s),0.)*amp*amp*.5;
  vec2 rg=rings(p);
  vec2 S=big.xy+wr0+rg;
  // far away the slopes average out: calm the picture and widen the sparkle instead of shimmering
  float farK=1./(1.+dist*dist*2.2e-5); 
  float sig2=lost+dot(uRip.x*patchy,uRip.x*patchy)*.35*(1.-farK)+.00035; S*=mix(.55,1.,farK);
  vec3 N=normalize(vec3(-S.x,1.,-S.y));
  float nv=dot(N,V); if(nv<.02){ N=normalize(N+V*(.02-nv)); nv=.02; }
  // how mirror-like: low angles shine, steep angles let you see in
  vec3 dn=fwidth(N);
  float soft=sig2; sig2+=min(dot(dn,dn)*.30,.06); // tiny ripples smaller than a pixel become a soft shine, not speckles
  soft+=.012*dist/(dist+25.); float sg=sqrt(soft); float F=.02+.98*pow(1.-nv,5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5));
  vec3 R=reflect(-V,N); R.y=abs(R.y)+sg*.55*(1.-nv)*.6; R=normalize(R);
  vec3 sky=skyLookLod(R,clamp(log2(1.+sg*42.),0.,5.));
  if(uMir>.5){ vec2 uv=vC.xy/vC.w*.5+.5; vec2 fw=normalize(-V.xz), rt=vec2(-fw.y,fw.x);
    vec2 o=vec2(dot(N.xz,rt)*max(V.y,.05)*1.6, dot(N.xz,fw))/uFov; uv+=clamp(o,-.35,.35); uv.x=1.-uv.x;
    vec4 mr=textureLod(tMir,clamp(uv,.002,.998),clamp(log2(1.+sg*30.),0.,4.)); if(!(dot(mr,vec4(1.))<40.)) mr=vec4(0.); sky=mix(sky,clamp(mr.rgb/max(mr.a,.02),vec3(0.),vec3(3.)),clamp(mr.a,0.,1.)); }
  // sunlight sparkle: how many tiny facets tip the sun right at you
  vec3 H=normalize(V+uSun); float nh=max(dot(N,H),1e-3), hv=max(dot(H,V),0.); 
  float s2=max(sig2*1.1,.0006)+.0009; float c2=nh*nh; float D=exp((c2-1.)/(c2*s2))/(3.14159*s2*c2*c2);
  float Fh=.02+.98*pow(1.-hv,5.); float nl=max(dot(N,uSun),0.);
  float spec=min(D*Fh/(4.*max(nv,.09)),60.);
  vec3 sun=wG[1].rgb*spec*smoothstep(-.01,.03,uSun.y)*smoothstep(.0,.05,nl);
  // the boat lamp shining on the water at night
  if(wG[9].w>0.){ vec3 l=wG[9].xyz-vP; float ld=length(l); l/=ld; vec3 h=normalize(V+l); float n2=pow(max(dot(N,h),1e-3),2.), q=s2+.002; float DD=exp((n2-1.)/(n2*q))/(3.14*q*n2*n2);
    sun+=wG[10].rgb*wG[9].w*(DD*(.02+.98*pow(1.-max(dot(h,V),0.),5.))/(4.*max(nv,.1))+.02*max(dot(N,l),0.))/(1.+ld*ld*.12); }
  // looking in
  vec3 k=wG[5].rgb; float lit=clamp(uSun.y*1.2+.25,.2,1.);
  vec3 body=uBody*(.72+.5*max(dot(N,V),0.));
  float crest=clamp(vP.y*1.1+.35,0.,1.6); vec3 sh=normalize(vec3(uSun.x,0.,uSun.z)+1e-5);
  body+=uGlow*(pow(clamp(dot(-V,sh)*.5+.5,0.,1.),3.)*crest*(.35+1.4*clamp(length(big.xy),0.,.6))+.10*crest);
  vec3 col=body;
  if(uBedOn.x>.5){
    vec3 Q=refract(-V,normalize(vec3(N.x*.6,N.y,N.z*.6)),.752); float hgt=bed(p).a; float tt=0.; vec2 q=p;
    for(int i=0;i<4;i++){ tt=max((vP.y-hgt)/max(-Q.y,.25),0.); q=p+Q.xz*tt; hgt=mix(hgt,bed(q).a,.75); }
    tt=max((vP.y-hgt)/max(-Q.y,.25),0.); q=p+Q.xz*tt;
    vec3 b=textureLod(tBed,(q-uRect.xy)*uRect.zw,clamp(log2(1.+tt*(sg*10.+dist*.05)+dist*.02/max(nv,.1)),0.,5.)).rgb; float dep=max(-hgt,0.); 
    float ca=mix(1.,wCaus(vec3(q.x,hgt,q.y)),uBedOn.z*smoothstep(.03,.5,dep)*(1.-smoothstep(10.,38.,dist)));
    vec3 e=exp(-k*(tt+dep*.8)); 
    float out_=smoothstep(uBedOn.y,uBedOn.y*1.6+30.,dist);
    col=b*ca*e+body*(1.-exp(-k*tt*1.25)); col=mix(col,body+b*e*.6,out_);
  }
  // fish near the top show up as dark shapes
  for(int i=0;i<${NS};i++){ if(float(i)>=uFishes) break; vec4 f=uFish[i]; float dd=max(vP.y-f.y,0.); vec3 Q=refract(-V,vec3(N.x*.5,1.,N.z*.5),.752); vec2 q=p+Q.xz/max(-Q.y,.25)*dd-f.xz; vec2 u=vec2(dot(q,uFishD[i]),dot(q,vec2(-uFishD[i].y,uFishD[i].x)))/f.w;
    float wob=sin(t*6.+u.x*7.)*.03*(.5-u.x); u.y+=wob; float hw=.105*sqrt(max(1.-pow(abs(u.x-.08)/.42,2.),0.))+.06*smoothstep(-.36,-.5,u.x)*step(-.52,u.x); float a=(1.-smoothstep(hw*.55,hw+.05,abs(u.y)))*step(abs(u.x),.53);
    col*=1.-a*.84*exp(-dd*(k.g+.10)*1.2); }
  col=mix(col,sky,F)+sun;
  // foam: caps on steep waves, lace round posts and rocks, and whatever a splash leaves behind
  float cap=smoothstep(.55,1.05,big.z*1.0+gust*.35+.05)*uFoamy;
  float cov=cap+ (inMap>.5? aux.b*(.55+.6*gust):0.);
  vec2 fp=p*.31; 
#ifdef FLOW
  vec4 f1=mix(texture2D(tFoam,(p-fl*a0*2.2)*.31),texture2D(tFoam,(p-fl*a1*2.2)*.31+.5),m);
#else
  fp-=w1*t*.03; vec4 f1=texture2D(tFoam,fp+S*.02);
#endif
  vec4 f2=texture2D(tFoam,fp*2.7+.4);
  for(int i=0;i<${NF};i++){ if(float(i)>=uPuffs) break; vec4 f=uPuff[i]; float d=length(p-f.xy)/f.z; cov+=f.w*.76*(1.-smoothstep(.0,1.,d+(f1.g-.5)*.95+(f2.g-.5)*.5)); }
  float hl=uHull.z>0.? length(max(vec2(abs(p.x)-uHull.x,max(uHull.y-p.y,p.y-6.5)),0.))+min(max(abs(p.x)-uHull.x,max(uHull.y-p.y,p.y-6.5)),0.) : 9.;
  if(uHull.w>0.){ float hz=clamp((p.y-uHull.y)/(uHull.w-uHull.y),0.,1.)*22.99; int hi=int(hz); float hw=mix(uHullW[hi],uHullW[hi+1],fract(hz)), dz=max(uHull.y-p.y,p.y-uHull.w); hl=dz>0.? length(vec2(max(abs(p.x)-hw,0.),dz)) : abs(p.x)-hw; }
  cov+=uHull.z*smoothstep(.55,.02,hl+(f1.g-.5)*.5)*.8; col*=mix(.45,1.,smoothstep(-.05,.55,hl));
  cov=clamp(cov,0.,1.25); float ft=f1.r*.62+f2.r*.38; float fo=smoothstep(1.02-cov,1.32-cov*.9,ft+.02)*smoothstep(0.,.08,cov);
  vec3 fc=uFoamC*(.62+.38*max(dot(N,uSun),0.)+.25*(f2.g-.5));
  col=mix(col,fc,clamp(fo*.93,0.,1.)); col+=uGlow*.25*cov*(1.-fo)*.3;
  // haze: far water fades into the very same sky
  float f=1.-exp(-dist*wG[2].w); f=max(f,smoothstep(1100.,3300.,dist)*.9); vec3 hd=vec3(-V.x,.012,-V.z);
  col=mix(col,skyLookLod(normalize(hd),3.),f);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// The same sheet seen from below: a bright round window to the sky, silver mirror all around it.
const UNDER = /* glsl */`
${NOISE}
${AIR}
${COMMON}
${Sky.LOOK}
void main(){
  vec3 V=cameraPosition-vP; float dist=length(V); V/=dist; vec2 p=vP.xz; vec3 big=bigSlope(dist); vec2 w1=wG[8].xy; float T=uRip.y*1.4, t=wTime;
  vec4 r1=texture2D(tRip,(p-w1*t*.5)/T), r2=texture2D(tRip,(p.yx-w1*t*.35)/(T*.41)+.31), r3=texture2D(tRip,(p-w1.yx*t*.8)/(T*3.1)+.6);
  vec2 S=big.xy*1.1+(ripS(r1)*.6+ripS(r2).yx*.5+ripS(r3)*.6)*(uRip.x*.75+.035)+rings(p);
  vec3 N=normalize(vec3(S.x,-1.,S.y)); // facing down at us
  float c=dot(N,V); if(c<.02){ N=normalize(N+V*(.02-c)); c=.02; }
  vec3 I=-V, Q=refract(I,N,1.333); vec3 R=reflect(I,N); R.y=min(R.y,-.02);
  vec3 mir=wDeep(normalize(R),vP.y)*1.15; vec3 col=mir;
  float win=0.;
  if(dot(Q,Q)>.1){ float ct=dot(-N,Q); float a=(1.333*c-ct)/(1.333*c+ct), b=(c-1.333*ct)/(c+1.333*ct), F=clamp(.5*(a*a+b*b),0.,1.); win=1.-F;
    Q.y=abs(Q.y); vec3 s=skyLookLod(Q,2.); float mu=max(dot(normalize(Q),uSun),0.); s+=wG[1].rgb*(pow(mu,90.)*1.6+pow(mu,900.)*14.)*skyClear(uSun);
    col=mix(mir,s*mix(vec3(1.),wG[6].rgb/max(wG[6].b,wG[6].g)*1.15,.75),win); }
  else col+=wG[6].rgb*.35*smoothstep(.35,.9,length(S)*2.); // glints on the silver
    vec3 tr=exp(-wG[5].rgb*dist*.85); col=col*tr+wDeep(-V,cameraPosition.y)*(1.-tr);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export class Water {
  constructor(B, scene, sky) {
    const u = this.u = Object.assign({}, sky.u); this.B = B;
    const V4 = (n) => Array.from({ length: n }, () => new THREE.Vector4());
    const white = new THREE.DataTexture(new Uint8Array([128, 128, 0, 128]), 1, 1); white.needsUpdate = true; this.blank = white;
    const foam = this.foam = B.rt(512, 512, { mips: true, wrap: THREE.RepeatWrapping });
    B.run(NOISE + `float web(vec2 p, vec2 r){ vec2 w=vec2(fbmT(p*.5,r*.5,3),fbmT(p*.5+9.,r*.5,3)); vec3 c=worT(p+w*1.4,r); return 1.-smoothstep(0.,.42,c.y-c.x); }
      void main(){ vec2 u=vUv; float a=web(u*6.,vec2(6.)), b=web(u*13.+3.,vec2(13.)), c=web(u*29.+5.,vec2(29.)), n=fbmT(u*4.,vec2(4.),6), d=fbmT(u*48.,vec2(48.),3);
        float f=a*.34+b*.30+c*.20+(n-.5)*.75+.12+(d-.5)*.18; gl_FragColor=vec4(clamp(f,0.,1.),n,c,1.); }`, null, foam);
    Object.assign(u, {
      uW: { value: V4(NW) }, uQ: { value: V4(NW) }, uCam: { value: new THREE.Vector4() }, tRip: { value: rippleTile(256, B.aniso) }, tFoam: { value: foam.texture },
      uRip: { value: new THREE.Vector4(.05, 6, .5, 0) }, uRing: { value: V4(NR) }, uRings: { value: 0 }, uBody: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3() }, uFoamy: { value: 0 },
      tBed: { value: white }, tAux: { value: white }, tMir: { value: white }, uRect: { value: new THREE.Vector4(-32, -58, 1 / 64, 1 / 64) }, uBedOn: { value: new THREE.Vector3() }, uMir: { value: 0 }, uFov: { value: new THREE.Vector2(1, 1) },
      uPuff: { value: V4(NF) }, uPuffs: { value: 0 }, uFish: { value: V4(NS) }, uFishD: { value: Array.from({ length: NS }, () => new THREE.Vector2(1, 0)) }, uFishes: { value: 0 }, uFoamC: { value: new THREE.Vector3(1, 1, 1) }, uHull: { value: new THREE.Vector4() }, uHullW: { value: new Float32Array(24) },
    });
    const mk = (f, side, defines) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: f, side, defines: defines || {}, fog: false });
    this.top = mk(FRAG, THREE.DoubleSide); this.topFlow = mk(FRAG, THREE.DoubleSide, { FLOW: 1 }); this.bot = mk(UNDER, THREE.DoubleSide);
    // a fan of rings, crowded near the camera and in front of it
    const NA = 150, rad = [0]; let r = .25; while (r < 3600) { rad.push(r); r *= 1.062; r += .02; } const NRG = rad.length;
    const pos = new Float32Array((NA + 1) * NRG * 3), idx = [];
    for (let j = 0; j < NRG; j++) for (let i = 0; i <= NA; i++) { const s = i / NA * 2 - 1, a = Math.PI * (Math.abs(s) < .72 ? s * .55 : Math.sign(s) * (.396 + (Math.abs(s) - .72) / .28 * .604)), o = (j * (NA + 1) + i) * 3; pos[o] = Math.sin(a) * rad[j]; pos[o + 2] = -Math.cos(a) * rad[j]; }
    for (let j = 0; j < NRG - 1; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, this.top); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; scene.add(this.mesh);
    this.tris = idx.length / 3; this.n = NW; this.t = 0; this._d = new THREE.Vector3();
  }
  // w: { h: height of the bigger waves (m), long, short (wavelengths), dir (radians), spread, steep, ripple, tile, gusts, foam, body, glow, flow }
  set(w) {
    const u = this.u, R = rng(7), th = w.dir ?? .6; let e = 0; const L = [];
    for (let i = 0; i < NW; i++) { const f = i / (NW - 1), lam = w.long * Math.pow(w.short / w.long, f) * (.94 + R() * .12), a = Math.pow(lam, w.pow ?? .9); e += a * a / 2; L.push([lam, a, th + (R() * 2 - 1) * (w.spread ?? .7) * (.35 + f)]); }
    const sc = w.h / 4 / Math.sqrt(e);
    L.forEach(([lam, a, d], i) => { const k = 6.28318 / lam, am = a * sc, q = Math.min((w.steep ?? .8) * am, .9 / (k * NW * .5)); u.uW.value[i].set(Math.cos(d) * k, Math.sin(d) * k, am, Math.sqrt(9.81 * k) * (w.slow ?? 1)); u.uQ.value[i].set(Math.cos(d) * q, Math.sin(d) * q, lam, R() * 6.28); });
    u.uRip.value.set(w.ripple, w.tile || 6, w.gusts ?? .6, 0); u.uFoamy.value = w.foam || 0; u.uBody.value.set(...w.body); u.uGlow.value.set(...w.glow); u.uFoamC.value.set(...(w.foamC || [1, 1, 1]));
    G[32] = Math.cos(th); G[33] = Math.sin(th); G[31] = w.flow || 0; this.over = w.flow ? this.topFlow : this.top;
    u.uRings.value = u.uPuffs.value = u.uFishes.value = 0; u.uHull.value.set(...(w.hull || [0, 0, 0]), 0);
  }
  // foam and shade along the sides of your own boat (b comes from world-afloat.js). More foam on bigger waves
  setHull(b, h) { this.u.uHullW.value.set(b.prof); if (b.half > .1) this.u.uHull.value.set(b.half, b.front, Math.min(.95, .12 + h * 2), b.back); else this.u.uHull.value.set(0, 0, 0, 0); }
  // height of the real drawn surface at x,z
  height(x, z) {
    const W = this.u.uW.value, Q = this.u.uQ.value, t = G[3]; let px = x, pz = z, y = 0;
    for (let k = 0; k < 4; k++) { let dx = 0, dz = 0; y = 0; for (let i = 0; i < NW; i++) { const w = W[i], q = Q[i], f = w.x * px + w.y * pz - w.w * t + q.w, c = Math.cos(f); dx += q.x * c; dz += q.y * c; y += w.z * Math.sin(f); } px = x - dx; pz = z - dz; }
    return y;
  }
  follow(cam) {
    const d = cam.getWorldDirection(this._d), e = cam.matrixWorld.elements, l = Math.hypot(d.x, d.z) || 1;
    const c = l > .05 ? -d.z / l : 1, s = l > .05 ? -d.x / l : 0; this.u.uCam.value.set(e[12], e[14], c, s);
  }
}
export { NR, NF, NS, rng };
