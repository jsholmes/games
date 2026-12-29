// Splashes, spray, rings, bubbles, sun shafts and drifting specks. Everything here lives in fixed-size
// pools: a new drop takes over the oldest drop's place, so nothing is ever created while you play.
import * as THREE from '../lib/three.module.min.js';
import { G, NOISE, AIR } from './world-shaders.js';
import { NR, NF, rng } from './world-water.js';

const QUAD = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };

class Pool { // instanced little pictures that fly by themselves on the graphics chip
  constructor(n, scene, vert, frag, uniforms, opts = {}) {
    this.n = n; this.i = 0; this.a = new Float32Array(n * 4).fill(-999); this.b = new Float32Array(n * 4);
    const g = opts.geo || QUAD(); g.instanceCount = n;
    this.A = new THREE.InstancedBufferAttribute(this.a, 4); this.B = new THREE.InstancedBufferAttribute(this.b, 4); this.A.usage = this.B.usage = THREE.DynamicDrawUsage;
    g.setAttribute('a0', this.A); g.setAttribute('a1', this.B);
    this.mat = new THREE.ShaderMaterial({ vertexShader: AIR + 'attribute vec4 a0,a1; varying vec2 vQ; varying vec4 vX; varying vec3 vW;\n' + vert, fragmentShader: NOISE + AIR + 'varying vec2 vQ; varying vec4 vX; varying vec3 vW;\n' + frag, uniforms: Object.assign({ wG: { value: G } }, uniforms), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: opts.add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = opts.order || 10; this.mesh.visible = false; this.until = -1; scene.add(this.mesh);
  }
  put(x, y, z, t, vx, vy, vz, s) { const o = this.i * 4; this.i = (this.i + 1) % this.n; const a = this.a, b = this.b; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = t; b[o] = vx; b[o + 1] = vy; b[o + 2] = vz; b[o + 3] = s; this.A.needsUpdate = this.B.needsUpdate = true; if (t + 5 > this.until) this.until = t + 5; }
  tick(t, on) { this.mesh.visible = on && t < this.until; }
}

export class Fx {
  constructor(scene, water, sky) {
    this.water = water; this.R = rng(5); this.t = 0;
    const common = { uSkyA: { value: new THREE.Vector3(.6, .7, .8) } }; this.skyA = common.uSkyA.value;
    // water drops, drawn as short streaks like in a photograph
    this.drops = new Pool(2600, scene, `
      void main(){ float t=wTime-a0.w; vec3 v0=a1.xyz; float dr=.55; float e=(1.-exp(-dr*t))/dr; vec3 p=a0.xyz+v0*e; p.y-=4.9*t*t*(1.-.12*t); vec3 v=v0*exp(-dr*t); v.y-=9.8*t;
        float s=a1.w; bool dead=t<0.||t>4.||(p.y<-.05&&v.y<0.);
        vec4 c=viewMatrix*vec4(p,1.); vec3 cv=(viewMatrix*vec4(v,0.)).xyz; vec2 d=cv.xy; float sp=length(d); d=sp>.01?d/sp:vec2(0,1);
        float px=-c.z*.0011; float w=max(s,px*.6), l=w+min(sp*.011,.12); vec2 o=vec2(-d.y,d.x)*position.x*w+d*position.y*l;
        vQ=position.xy; vX=vec4(clamp(s/w,.25,1.),l/w,h11(a0.x*91.+a1.x*7.),0.); vW=p; c.xy+=o; gl_Position=dead? vec4(2.,2.,2.,1.): projectionMatrix*c; }`,
      `uniform vec3 uSkyA; void main(){ float r=length(vQ); float a=(1.-smoothstep(.55,1.,r))*vX.x; if(a<.02) discard;
        vec3 c=mix(uSkyA*.30,uSkyA*.92,smoothstep(-.7,.8,vQ.y+vX.z*.8-.4)); c+=wG[1].rgb*(.015+.35*exp(-dot(vQ-vec2(-.25,.3),vQ-vec2(-.25,.3))*16.)*step(.7,vX.z));
        c+=wG[10].rgb*wG[9].w*.05/(1.+.1*dot(wG[9].xyz-vW,wG[9].xyz-vW));
        gl_FragColor=vec4(wFog(c,vW,cameraPosition),a*(.30+.50*r*r)); 
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, common, { order: 12 });
    // soft white spray hanging in the air
    this.mist = new Pool(260, scene, `
      void main(){ float t=wTime-a0.w, L=.55+a1.w*.5, k=t/L; vec3 v=a1.xyz; float e=(1.-exp(-2.6*t))/2.6; vec3 p=a0.xyz+v*e; p.y-=1.7*t*t; float s=a1.w*(.35+1.1*sqrt(max(k,0.)));
        vec4 c=viewMatrix*vec4(p,1.); float r=h11(a0.x*13.+a1.z)*6.28; vec2 q=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy; c.xy+=q*s; vQ=position.xy; vX=vec4(clamp(1.-k,0.,1.)*smoothstep(0.,.08,t),r,p.y,0.); vW=p; gl_Position=(t<0.||k>1.)? vec4(2.,2.,2.,1.):projectionMatrix*c; }`,
      `uniform vec3 uSkyA; void main(){ float r=length(vQ); float n=fbm(vQ*2.6+vX.y*7.)*.75+fbm(vQ*9.+vX.y*3.)*.35; float a=smoothstep(1.,.15,r+n*.55-.1)*n*1.25*vX.x*vX.x; a*=smoothstep(-.12,.12,vX.z); if(a<.01) discard;
        vec3 c=uSkyA*(.62+.30*vQ.y+.35*(n-.5))+wG[1].rgb*.018*(1.+n); gl_FragColor=vec4(wFog(c,vW,cameraPosition),min(a*.8,.40));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, common, { order: 11 });
    // the crown: a thin torn sheet of water that jumps up in a ring
    const cg = new THREE.InstancedBufferGeometry().copy(new THREE.CylinderGeometry(1, 1, 1, 56, 12, true)); 
    this.crown = new Pool(6, scene, `
      void main(){ float t=wTime-a0.w, S=a1.x, L=.34+.24*sqrt(S), k=t/L; float a=atan(position.z,position.x), h=position.y+.5; float n=vn(vec2(a*2.6+a1.y*9.,a1.y*31.))*.45+vn(vec2(a*6.+a1.y*5.,3.))*.3+vn(vec2(a*15.+a1.y*5.,7.))*.25; 
        // keep the seam closed
        float sm=smoothstep(3.14159,2.7,abs(a)); n=mix(.5,n,sm);
        float H=S*(.12+1.5*n*n)*4.*k*(1.-k)*.85, r=S*(.16+.46*pow(max(k,0.),.6))*(1.+h*h*(.35+.6*n)*(.5+k)); vec3 p=vec3(a0.x+cos(a)*r,a0.y-.06*S+h*H,a0.z+sin(a)*r);
        vQ=vec2(a*3.,h); vX=vec4(k,n,S,a1.y); vW=p; gl_Position=(t<0.||k>1.)? vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }`,
      `uniform vec3 uSkyA; void main(){ float k=vX.x,h=vQ.y; float n=fbm(vec2(vQ.x*3.6+vX.w*9.,h*1.1-k*1.2))*.65+fbm(vec2(vQ.x*11.,h*3.2-k*2.)+vX.w*3.)*.5; float hole=.12+h*.42+k*.55; float a=smoothstep(hole-.10,hole+.16,n+.02); if(a<.02) discard;
        vec3 N=normalize(cross(dFdx(vW),dFdy(vW))); vec3 V=normalize(cameraPosition-vW); float f=pow(1.-abs(dot(N,V)),2.); vec3 c=mix(wG[6].rgb*.25+uSkyA*.25,uSkyA*.95,clamp(f*.8+h*.35+n*.35,0.,1.)); 
        vec3 H=normalize(V+wSun); c+=wG[1].rgb*(pow(abs(dot(N,H)),60.)*.25+.01); gl_FragColor=vec4(wFog(c,vW,cameraPosition),a*(.20+.42*h*h+.38*f)*(1.-k*k*.7)*smoothstep(0.,.12,h));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, common, { order: 10, geo: cg });
    // bubbles, wobbling up to the top
    this.bubs = new Pool(720, scene, `
      void main(){ float t=wTime-a0.w, s=a1.w; vec3 p=a0.xyz+a1.xyz*(1.-exp(-3.*t))/3.; float sp=.16+min(s*9.,.3); p.y+=sp*t; float ph=h11(a0.z*17.+a1.x*3.)*6.28; p.x+=sin(t*7.+ph)*s*1.2; p.z+=cos(t*6.+ph)*s*1.2; vec4 c=viewMatrix*vec4(p,1.);
        c.xy+=position.xy*s*vec2(1.12+.14*sin(t*13.+ph),.9-.1*sin(t*13.+ph)); vQ=position.xy; vX=vec4(smoothstep(5.,4.,t),ph,0.,0.); vW=p; gl_Position=(t<0.||t>5.||p.y>-.01)? vec4(2.,2.,2.,1.):projectionMatrix*c; }`.replace('void main', 'float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }\nvoid main'),
      `void main(){ float r=length(vQ); if(r>1.) discard; vec3 n=vec3(vQ,sqrt(1.-r*r)); vec3 up=wG[6].rgb*wDim(vW.y*.5); float rim=pow(r,4.); vec3 c=up*(.35+1.3*rim*smoothstep(-.5,.8,vQ.y)+2.4*exp(-dot(vQ-vec2(-.3,.42),vQ-vec2(-.3,.42))*26.)+.8*exp(-dot(vQ-vec2(.25,-.5),vQ-vec2(.25,-.5))*18.)); float a=(.16+.75*rim)*vX.x*smoothstep(1.,.93,r)+.5*exp(-dot(vQ-vec2(-.3,.42),vQ-vec2(-.3,.42))*26.);
        gl_FragColor=vec4(wFog(c,vW,cameraPosition),clamp(a,0.,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, {}, { order: 9 });
    for (const p of [this.drops, this.crown, this.mist]) { p.mat.vertexShader = NOISE + p.mat.vertexShader; }
    // drifting specks around the under-water camera
    const N = 900, sp = new Float32Array(N * 3), r = rng(4); for (let i = 0; i < N * 3; i++) sp[i] = r();
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.snowU = { wG: { value: G }, uSnow: { value: new THREE.Vector4(.02, .5, 1, 0) }, uSnowC: { value: new THREE.Vector3(1, 1, 1) }, uPx: { value: 500 } };
    this.snow = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.snowU, vertexShader: AIR + `uniform vec4 uSnow; uniform float uPx; varying float vA; varying vec3 vW;
      void main(){ vec3 B=vec3(9.,6.,9.); vec3 q=position*B; q.y-=wTime*uSnow.x*(.5+position.x); q.x+=sin(wTime*.21+position.y*40.)*.25; q.z+=cos(wTime*.17+position.x*40.)*.25; vec3 p=mod(q-cameraPosition+B*.5,B)+cameraPosition-B*.5; vec4 c=viewMatrix*vec4(p,1.); float d=-c.z; float s=.0035*uSnow.y*(1.+3.*pow(position.z,8.)); float px=s*uPx/max(d,.05); gl_PointSize=clamp(px,1.6,26.); vA=min(1.,px/1.6)*smoothstep(.12,.8,d)*(1.-smoothstep(3.,4.6,length(p-cameraPosition)))*min(1.,9./px)*step(p.y,-.03); vW=p; gl_Position=projectionMatrix*c; }`,
      fragmentShader: AIR + `uniform vec4 uSnow; uniform vec3 uSnowC; varying float vA; varying vec3 vW; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.2,r)*vA*uSnow.z*.6; if(a<.01) discard; vec3 c=uSnowC*(wG[6].rgb*.6*wDim(vW.y)+wG[10].rgb*wG[9].w*.35); gl_FragColor=vec4(wFog(c,vW,cameraPosition),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    this.snow.frustumCulled = false; this.snow.renderOrder = 8; scene.add(this.snow);
    // sun shafts: tall faint sheets that lean the way the light does
    const NS = 90, qg = new THREE.InstancedBufferGeometry(); qg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); qg.setIndex([0, 1, 2, 0, 2, 3]); qg.instanceCount = NS;
    const sa = new Float32Array(NS * 4); for (let i = 0; i < NS * 4; i++) sa[i] = r(); qg.setAttribute('a0', new THREE.InstancedBufferAttribute(sa, 4));
    this.rayU = { wG: { value: G }, uLen: { value: 14 } };
    this.rays = new THREE.Mesh(qg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: this.rayU, vertexShader: AIR + `attribute vec4 a0; uniform float uLen; varying vec2 vQ; varying float vA; varying vec3 vW;
      void main(){ vec2 B=vec2(26.); vec2 c=mod(a0.xy*B+vec2(wTime*.05,0.)-cameraPosition.xz+B*.5,B)+cameraPosition.xz-B*.5; vec3 s=normalize(vec3(wSun.x*.75,max(wSun.y,.6),wSun.z*.75)); vec3 top=vec3(c.x,0.,c.y), mid=top-s*uLen*.5; vec3 v=normalize(cameraPosition-mid), side=normalize(cross(s,v)); float w=.10+.7*a0.z*a0.z; float h=1.-position.y; vec3 p=top-s*uLen*h+side*position.x*w*(1.+h*.6); vQ=vec2(position.x,h); 
        float d=length(cameraPosition.xz-(top-s*(-cameraPosition.y)/s.y).xz); vA=(.35+.65*sin(wTime*(.25+a0.w*.5)+a0.z*40.))*smoothstep(1.5,6.,d)*smoothstep(13.,8.,d); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: AIR + `varying vec2 vQ; varying float vA; varying vec3 vW; void main(){ float x=1.-vQ.x*vQ.x; float a=x*x*x*max(vA,0.)*exp(-vQ.y*2.2)*smoothstep(0.,.4,vQ.y); float d=length(vW-cameraPosition); vec3 c=wG[6].rgb*a*.020*wG[7].y*exp(-wG[5].rgb*d); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` }));
    this.rays.frustumCulled = false; this.rays.renderOrder = 7; scene.add(this.rays);
    this.rk = 0; this.fk = 0; this.ringT = new Float32Array(NR).fill(-99); this.puffT = new Float32Array(NF).fill(-99); this.puffS = new Float32Array(NF); this.puffL = new Float32Array(NF);
    this.dens = 1;
  }
  ripple(x, z, size = .5) { const i = this.rk; this.rk = (i + 1) % NR; this.water.u.uRing.value[i].set(x, z, 0, size); this.ringT[i] = this.t; }
  splash(x, z, size = 1, o) {
    const R = this.R, y = o?.y ?? this.water.height(x, z), t = this.t, S = Math.max(.02, size), vx = o?.vx || 0, vz = o?.vz || 0, dn = this.dens;
    this.ripple(x, z, Math.min(1.9, .22 + S * .7));
    if (S > .5) this.ripple(x, z, Math.min(1.2, S * .4));
    if (S > .12) { // foam left behind
      const i = this.fk; this.fk = (i + 1) % NF; this.water.u.uPuff.value[i].set(x, z, .3 + S * .5, 0); this.puffT[i] = t; this.puffS[i] = .35 + S * 1.15; this.puffL[i] = 2 + S * 3.2;
    }
    if (S > .15) { this.crown.put(x, y, z, t, S * .85, R(), 0, 1); if (S > 1.1) this.crown.put(x + vx * .05, y, z + vz * .05, t + .07, S * .6, R(), 0, 1); }
    // drops fly in bunches, the way water really tears: a few long fingers and lots of fine spray
    const n = Math.round((12 + 330 * Math.pow(S, .85)) * dn), up = 1.5 + 2.3 * Math.sqrt(S), jets = 5 + Math.round(S * 6); let ja = 0, jv = 1, jo = 1;
    for (let i = 0; i < n; i++) { if (i % Math.max(3, (n / jets) | 0) === 0) { ja = R() * 6.283; jv = .55 + R() * .85; jo = .5 + R() * .9; } const loose = R() < .3, a = loose ? R() * 6.283 : ja + (R() - .5) * .35, q = .30 + .75 * Math.sqrt(R()), out = up * .42 * (loose ? .3 + R() * 1.3 : jo * q), r0 = S * (.08 + .22 * R()), v = up * (loose ? .25 + R() * R() * 1.0 : jv * q), big = Math.pow(R(), 3);
      this.drops.put(x + Math.cos(a) * r0, y + .02, z + Math.sin(a) * r0, t + R() * .07 * S, Math.cos(a) * out + vx * .35 + (R() - .5) * .3, v, Math.sin(a) * out + vz * .35 + (R() - .5) * .3, (.0028 + .0105 * big) * (.85 + .3 * S)); }
    if (S > .3) { const m = Math.round((6 + 30 * S) * dn); for (let i = 0; i < m; i++) { const a = R() * 6.283, o2 = R() * up * .55; this.mist.put(x + Math.cos(a) * S * .2, y + .04, z + Math.sin(a) * S * .2, t + R() * .12, Math.cos(a) * o2 + vx * .3, up * (.2 + .9 * R()), Math.sin(a) * o2 + vz * .3, S * (.08 + .22 * R())); } }
    if (S > .1) { const b = Math.round(16 + 70 * S); for (let i = 0; i < b; i++) { const a = R() * 6.283, d = R() * S * .4; this.bubs.put(x + Math.cos(a) * d, y - .1 - R() * S * .7, z + Math.sin(a) * d, t + R() * .25, (R() - .5) * S, -R() * S * 1.6, (R() - .5) * S, .004 + .030 * Math.pow(R(), 3)); } }
  }
  // call often behind anything moving fast: bubbles under water, falling drops above it
  trail(x, y, z, n = 1, vx = 0, vy = 0, vz = 0) {
    const R = this.R, h = this.water.height(x, z), k = Math.max(1, Math.round(n * this.dens));
    if (y < h) for (let i = 0; i < k; i++) this.bubs.put(x + (R() - .5) * .12, y + (R() - .5) * .1, z + (R() - .5) * .12, this.t, (R() - .5) * .3 + vx * .2, (R() - .5) * .2, (R() - .5) * .3 + vz * .2, .003 + .015 * Math.pow(R(), 2.5));
    else for (let i = 0; i < k; i++) this.drops.put(x + (R() - .5) * .15, y + (R() - .5) * .15, z + (R() - .5) * .15, this.t, vx * .75 + (R() - .5) * 1.1, vy * .75 + (R() - .2) * .9, vz * .75 + (R() - .5) * 1.1, .003 + .008 * Math.pow(R(), 3));
  }
  update(t, dt) {
    this.t = t; const u = this.water.u, rg = u.uRing.value, pf = u.uPuff.value; let a = 0, b = 0;
    for (let i = 0; i < NR; i++) { const s = t - this.ringT[i]; if (s < 9) { rg[i].z = s; a = i + 1; } else { rg[i].z = 99; rg[i].w = 0; } }
    for (let i = 0; i < NF; i++) { const s = t - this.puffT[i], L = this.puffL[i]; if (s < L) { pf[i].z = this.puffS[i] * (.45 + .75 * Math.sqrt(s / L * 1.2 + .02)); pf[i].w = 1.15 * Math.min(1, s * 9) * Math.pow(1 - s / L, .8); b = i + 1; } else pf[i].w = 0; }
    u.uRings.value = a; u.uPuffs.value = b;
  }
  show(under, spot) { const t = this.t; this.drops.tick(t, !under); this.mist.tick(t, !under); this.crown.tick(t, !under); this.bubs.tick(t, under); this.snow.visible = under; this.rays.visible = under && G[29] > 0; }
  clear() { for (const p of [this.drops, this.mist, this.crown, this.bubs]) { p.a.fill(-999); p.A.needsUpdate = true; p.until = -1; } this.ringT.fill(-99); this.puffT.fill(-99); }
}
