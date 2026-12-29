// The sky: air that scatters sunlight the way real air does, soft clouds marched through by the
// graphics chip once per spot, then a cheap dome that shows them drifting. Stars and moon at night.
import * as THREE from '../lib/three.module.min.js';
import { G, NOISE, AIR } from './world-shaders.js';

// Sky pictures keep most of their pixels in front of the angler. dir <-> uv:
export const SKYMAP = /* glsl */`
vec2 skyUV(vec3 d){ float a=atan(d.x,-d.z)/3.14159265, s=abs(a);
  float g=s<.4167? s*1.488 : .62+(s-.4167)*.65143;
  return vec2(.5+.5*sign(a)*g, pow(clamp(asin(clamp(d.y,-1.,1.))/1.5707963,0.,1.),.6)); }
vec3 skyDir(vec2 uv){ float g=abs(uv.x-.5)*2., s=g<.62? g/1.488 : .4167+(g-.62)/.65143, a=s*3.14159265*sign(uv.x-.5);
  float e=pow(uv.y,1./.6)*1.5707963; return vec3(sin(a)*cos(e), sin(e), -cos(a)*cos(e)); }
`;
const ATMO = /* glsl */`
uniform vec3 uSun; uniform vec4 uAir; uniform vec3 uTint; // uAir: haze, dust, brightness, -
const float RE=6371e3, RA=6431e3;
const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6), BO=vec3(.65e-6,1.88e-6,.085e-6);
float outT(vec3 o, vec3 d, float R){ float b=dot(o,d), c=dot(o,o)-R*R, h=b*b-c; return h<0.? -1. : -b+sqrt(h); }
vec3 od(vec3 p, vec3 d){ // how much air sunlight crosses to reach p
  float T=outT(p,d,RA), s=T/6.; vec3 a=vec3(0.);
  for(int i=0;i<6;i++){ float h=max(length(p+d*(float(i)+.5)*s)-RE,0.); a+=vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25e3)/15e3))*s; } return a; }
vec3 atmo(vec3 d){
  float BM=4e-6*uAir.x; vec3 o=vec3(0.,RE+30.,0.); d.y=max(d.y,.004); d=normalize(d);
  float T=outT(o,d,RA), mu=dot(d,uSun);
  float pr=.0597*(1.+mu*mu), g=.76, pm=.1194*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
  vec3 a=vec3(0.), R=vec3(0.), M=vec3(0.); float t0=0.;
  for(int i=0;i<24;i++){ float f=(float(i)+1.)/24., t1=T*f*f, s=t1-t0; vec3 p=o+d*(t0+s*.5); t0=t1;
    float h=max(length(p)-RE,0.); vec3 q=vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25e3)/15e3))*s; a+=q;
    vec3 b=a+od(p,uSun); vec3 e=exp(-(BR*b.x+BM*1.1*b.y+BO*b.z)); R+=e*q.x; M+=e*q.y; }
  vec3 c=(R*BR*pr+M*BM*pm)*20.;
  c+=vec3(.62,.74,1.)*(1.-exp(-(a.x*BR+a.y*BM)))*.16*smoothstep(-.1,.4,uSun.y); // light bounced many times
  float Yc=dot(c,vec3(.3,.6,.1)); c.g=min(c.g,mix(c.g,(c.r+c.b)*.5,.75)); // air never looks green
  return c*uAir.z*uTint; }
`;
const CLOUD = /* glsl */`
uniform vec4 uCov;   // cover, thickness (m), base height (m), softness
uniform vec4 uCov2;  // high wispy cloud, size of clouds (m), seed, darkness
uniform vec3 uSunC, uAmb, uAmbLow; uniform float uMilky; uniform sampler2D tAirB;
float bil(vec3 p){ return 1.-abs(vn3(p)*2.-1.); }
float dens(vec3 p, float hf, bool fine){
  vec3 q=p/uCov2.y+uCov2.z;
  float big=vn3(q*vec3(.42,.3,.42)+31.);
  float s=vn3(q)*.5+vn3(q*2.03+5.)*.27+vn3(q*4.1+9.)*.14+big*.32-.115;
  // flat bottoms, round tops
  float prof=smoothstep(0.,.10,hf)*smoothstep(1.,.25,hf);
  float d=s-(1.-uCov.x)-(1.-prof)*.32;
  if(d<=-.06) return 0.;
  if(fine){ vec3 w=q*9.; float e=bil(w)*.5+bil(w*2.1+3.)*.28+bil(w*4.3+7.)*.15+bil(w*8.9)*.09; d-=(1.-e)*mix(.13,.24,hf)*uCov.w; }
  return clamp(d*7.,0.,1.); }
vec4 clouds(vec3 d, vec2 px){
  if(d.y<.006) return vec4(0,0,0,1);
  float R=6371e3, b=d.y*R, H0=uCov.z, H1=uCov.z+uCov.y;
  float t0=-b+sqrt(b*b+2.*R*H0+H0*H0), t1=-b+sqrt(b*b+2.*R*H1+H1*H1);
  t1=min(t1,t0+uCov.y*7.);
  float mu=dot(d,uSun), hg=mix(.0796*(1.-.49)/pow(1.49-1.4*mu,1.5), .0796*(1.-.04)/pow(1.04+.4*mu,1.5), .55)*12.57;
  const int N=56; float s=(t1-t0)/float(N), t=t0+s*h21(px); float T=1.; vec3 L=vec3(0.); float far=0.,w=0.;
  for(int i=0;i<N;i++){ vec3 p=d*t; float y=length(p+vec3(0,R,0))-R, hf=(y-H0)/uCov.y; p.y=y;
    float D=dens(p,hf,true);
    if(D>.004){ float o=0., ls=uCov.y*.055; vec3 lp=p;
      for(int j=0;j<5;j++){ lp+=uSun*ls; float hh=(lp.y-H0)/uCov.y; if(hh>1.)break; o+=dens(lp,hh,j<2)*ls; ls*=1.8; }
      float k=.011*(.6+uCov2.w), sh=exp(-o*k)+.32*exp(-o*k*.22)*(.6+.4*mu*mu), e=D*k*s*1.4;
      float pow_=1.-.55*exp(-D*9.-hf*2.);
      vec3 c=uSunC*sh*hg*pow_+mix(uAmbLow,uAmb,smoothstep(-.1,.9,hf))*(.55+.45*exp(-D*2.));
      float a=1.-exp(-e); L+=T*a*c; far+=T*a*t; w+=T*a; T*=1.-a; if(T<.012) break; }
    t+=s; }
  far=w>0.? far/w : 0.;
  float A=1.-T; T=T<.015?0.:T;
  // far clouds melt into the haze
  float fd=exp(-far*2.4e-5*(1.+uAir.x*.12)); vec3 hz=texture2D(tAirB,skyUV(d)).rgb;
  L=mix(hz*A,L,fd);
  // high thin ice cloud
  if(uCov2.x>0.){ float tc=(-b+sqrt(b*b+2.*R*8500.)); vec2 p=(d*tc).xz/9000.+uCov2.z; p=mat2(.8,.6,-.6,.8)*p; vec2 q=p*vec2(1.,3.2)+fbm(p*1.6)*1.7;
    float c=fbm(q*1.3)*fbm(p*.8+4.)*2.2; c=smoothstep(.42,1.15,c+.18*fbm(q*7.))*uCov2.x*smoothstep(.02,.2,d.y);
    float a=c*.75; L+=T*a*(uSunC*(.34+.5*pow(max(mu,0.),6.))+uAmb*.35); T*=1.-a; }
  return vec4(L,T); }
vec3 milky(vec3 d){ // our galaxy: a glowing band with dark dusty lanes
  vec3 n=normalize(vec3(.30,-.49,-.405)), c=normalize(cross(n,vec3(.2,1.,.1)));
  float h=dot(d,n)+ .05*(fbm(d.xy*3.+7.)-.5), along=dot(d,c);
  float w=exp(-h*h*28.), core=exp(-pow(along-.35,2.)*3.);
  float cl=fbm(d.xz*6.+d.y*4.)*.65+fbm(d.zy*17.+3.)*.35, dust=smoothstep(.42,.75,fbm(d.xy*7.+d.z*5.+11.)*.75+.35*exp(-h*h*220.));
  vec3 g=(vec3(.52,.60,.85)*w*(.25+cl)+vec3(1.,.78,.55)*core*exp(-h*h*60.)*cl*.9)*(1.-.86*dust*exp(-h*h*50.));
  float dst=pow(h21(floor(d.xz*900.+d.y*500.)),40.)*w; return (g*.62+dst*.10)*smoothstep(.0,.30,d.y); }
`;

export class Sky {
  constructor(B, scene) {
    this.B = B; this.u = {
      tAir: { value: null }, tCloud: { value: null }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uDisc: { value: new THREE.Vector4(1, 1, 1, 1) },
      uNight: { value: 0 }, uDrift: { value: 0 }, uEnv: { value: 0 }, uGround: { value: new THREE.Color() }, wG: { value: G },
    };
    this.air = B.rt(256, 128, { half: true, wrap: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping });
    this.cloudSize = 0; this.cloud = null;
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); gl_Position=p.xyww; }',
      fragmentShader: 'varying vec3 vD;\n' + NOISE + AIR + Sky.LOOK + `
        uniform vec4 uDisc; uniform float uEnv; uniform vec3 uGround;
        void main(){ vec3 d=normalize(vD);
          if(wUnder>.5){ gl_FragColor=vec4(wDeep(d,cameraPosition.y),1.); }
          else {
            vec3 c=skyLook(d);
            float mu=dot(d,uSunD);
            if(uNight>.5) c+=stars(d)*skyClear(d);
            float seen=skyClear(d); vec3 x=normalize(cross(uSunD,vec3(0,1,0))), y=cross(x,uSunD); vec2 m=vec2(dot(d,x),dot(d,y))/uDisc.w;
            float r=length(m);
            if(uNight>.5){ // the moon, with its grey seas
              float disc=smoothstep(1.,.93,r)*step(0.,mu); float seas=smoothstep(.35,.75,fbm(m*1.7+3.))*.45+fbm(m*7.)*.18;
              c=mix(c,uDisc.rgb*(1.05-seas),disc*seen*(1.-uEnv)); c+=uDisc.rgb*.06*exp(-max(r-1.,0.)*.55)*(.3+.7*seen); }
            else if(mu>0.&&uEnv<.5){ c+=uDisc.rgb*(smoothstep(1.15,.9,r)*22.*seen*seen + exp(-r*.75)*.55*seen + .10*exp(-r*.13)*(.35+.65*seen)); }
            if(d.y<0.) c=mix(c,uGround,smoothstep(0.,-.12,d.y)*uEnv);
            gl_FragColor=vec4(c,1.);
          }
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb+=(h21(gl_FragCoord.xy)-.5)/255.;
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), this.mat);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; scene.add(this.mesh);
  }
  // shader words the water uses too, so it mirrors exactly the same sky
  static LOOK = SKYMAP + /* glsl */`
    uniform sampler2D tAir, tCloud; uniform vec3 uSun; uniform float uNight, uDrift;
    #define uSunD uSun
    vec4 skyCloud(vec3 d, float lod){ float c=cos(uDrift), s=sin(uDrift); d.xz=mat2(c,s,-s,c)*d.xz; vec4 k=textureLod(tCloud,skyUV(d),lod); return k; }
    vec3 skyLookLod(vec3 d, float lod){ d.y=max(d.y,0.); vec3 a=textureLod(tAir,skyUV(d),0.).rgb; vec4 k=skyCloud(d,lod); return a*k.a+k.rgb; }
    vec3 skyLook(vec3 d){ return skyLookLod(d,0.); }
    float skyClear(vec3 d){ return skyCloud(d,0.).a*smoothstep(-.004,.004,d.y); }
    vec3 stars(vec3 d){ vec3 a=abs(d); vec2 p; float f=0.; if(a.y>a.x&&a.y>a.z){p=d.xz/a.y;} else if(a.x>a.z){p=d.zy/a.x;f=31.;} else {p=d.xy/a.z;f=57.;}
      vec3 s=vec3(0.); for(int i=0;i<2;i++){ float k=i==0?46.:120.; vec2 q=p*k+f, c=floor(q); vec2 r=h22(c+f); float m=h21(c+3.3); vec2 o=q-c-.2-.6*r;
        float b=pow(m,i==0?22.:14.)*(i==0?3.4:.8), w=(fwidth(q.x)+fwidth(q.y))*.34+.004; s+=b*exp(-dot(o,o)/(w*w))*mix(vec3(1.,.8,.6),vec3(.7,.82,1.),h21(c+9.)); }
      return s*smoothstep(0.,.25,d.y)*(.85+.15*sin(wTime*3.+d.x*900.)); }
  `;
  // paint a new sky. s: { sun:[x,y,z], air:[haze,dust,bright], tint, cover, thick, base, soft, high, size, seed, dark, sunC, amb, ambLow, night, disc }
  bake(s, size) {
    const B = this.B, V3 = (a) => new THREE.Vector3(...a);
    const sun = V3(s.sun).normalize(); this.u.uSun.value.copy(sun);
    const us = {
      uSun: { value: sun }, uAir: { value: new THREE.Vector4(s.air[0], 0, s.air[1], 0) }, uTint: { value: V3(s.tint || [1, 1, 1]) },
      uCov: { value: new THREE.Vector4(s.cover, s.thick || 1500, s.base || 1100, s.soft ?? 1) }, uCov2: { value: new THREE.Vector4(s.high || 0, s.size || 1500, s.seed || 1, s.dark || .4) },
      uSunC: { value: V3(s.sunC) }, uAmb: { value: V3(s.amb) }, uAmbLow: { value: V3(s.ambLow || s.amb) }, uMilky: { value: s.night ? 1 : 0 }, tAirB: { value: null },
    };
    B.run(NOISE + SKYMAP + ATMO + CLOUD + 'void main(){ vec3 d=skyDir(vUv); gl_FragColor=vec4(atmo(d)+(uMilky>.5? milky(d):vec3(0.)),1.); }', us, this.air);
    us.tAirB.value = this.air.texture;
    if (this.cloudSize !== size) { this.cloud?.dispose(); this.cloud = B.rt(size, size / 2, { half: true, mips: true, wrap: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping }); this.cloud.texture.anisotropy = 1; this.cloudSize = size; }
    // march through the clouds, then smooth away the speckle the marching leaves behind
    const raw = B.rt(size, size / 2, { half: true, wrap: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping });
    B.run(NOISE + SKYMAP + ATMO + CLOUD + 'void main(){ gl_FragColor=clouds(skyDir(vUv),gl_FragCoord.xy); }', us, raw, 8);
    B.run(`uniform sampler2D t; uniform vec2 px; void main(){ vec4 c=vec4(0.); float w=0.; for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ float k=exp(-float(x*x+y*y)*.42); c+=k*texture2D(t,vUv+vec2(x,y)*px); w+=k; } gl_FragColor=c/w; }`, { t: { value: raw.texture }, px: { value: new THREE.Vector2(1 / size, 2 / size) } }, this.cloud, 2); raw.dispose();
    this.u.tAir.value = this.air.texture; this.u.tCloud.value = this.cloud.texture;
    this.u.uNight.value = s.night ? 1 : 0; this.u.uDisc.value.set(...s.disc, s.discR || .0052); this.u.uDrift.value = 0;
    this.u.uGround.value.setRGB(...(s.ground || [.05, .07, .08]));
    // read back the haze colour near the horizon, so far away things fade into exactly this sky
    const t = B.rt(4, 1), px = new Uint8Array(16);
    B.run(NOISE + SKYMAP + ATMO + `void main(){ float i=floor(gl_FragCoord.x); vec3 sh=normalize(vec3(uSun.x,0.,uSun.z)); vec3 d=i<1.? vec3(-sh.z,.03,sh.x) : i<2.? vec3(sh.z,.03,-sh.x) : i<3.? vec3(-sh.x,.03,-sh.z) : vec3(sh.x,.03,sh.z); gl_FragColor=vec4(sqrt(atmo(normalize(d))/8.),1.); }`, us, t);
    B.r.readRenderTargetPixels(t, 0, 0, 4, 1, px); t.dispose();
    const c = (i, k) => (px[i * 4 + k] / 255) ** 2 * 8;
    return { side: [0, 1, 2].map((k) => (c(0, k) + c(1, k) + c(2, k)) / 3), sun: [0, 1, 2].map((k) => c(3, k)) };
  }
}
