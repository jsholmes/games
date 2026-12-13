// ---------- shared shading: lit materials with underwater light, caustics, wetness, creature animation ----------
const GU = {      // global uniforms shared by every lit material
  uTime: { value: 0 }, uNoise: { value: null }, uCaustTex: { value: null },
  uCaust: { value: new THREE.Vector4(1, 0.12, 1, 0) },        // strength, scale, speed, -
  uWater: { value: new THREE.Vector4(0, 0, 0.5, 0.02) },      // mode 0 sea / 1 surface, water level, murk per metre, haze density
  uFogCol: { value: new THREE.Color(0x0a3a48) }, uDeepCol: { value: new THREE.Color(0x06222a) }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  uRimCol: { value: new THREE.Color(0.3, 0.5, 0.6) },
  uDapple: { value: new THREE.Vector4(0, 0.05, 1, 0) },       // strength, scale, -, -
  uRef: { value: 1 }, uFade: { value: new THREE.Vector4(1e6, 1, 0, 0) },   // fade height (trunks dissolve above), band
};
const SH = {};
SH.vHead = `
varying vec3 vWPos;
#ifdef DT_CREATURE
attribute vec4 aAnim; attribute vec3 aPivot; attribute vec4 aMat;
uniform vec4 uAnim; uniform vec4 uAnim2; uniform vec4 uBody;
varying vec4 vMat; varying vec2 vCUv;
#endif
#ifdef DT_SWAY
uniform float uTime; uniform vec4 uSway;
#endif
`;
SH.vBegin = `
vec3 transformed = vec3(position);
#ifdef DT_CREATURE
{
  float mode = aAnim.y;
  if (mode > 0.5) {
    vec3 q = transformed - aPivot; float ang; float c; float s;
    if (mode < 1.5) { float ph = uAnim.w + aAnim.z; ang = aAnim.w * sin(ph) * uAnim2.w; c = cos(ang); s = sin(ang);
      q = vec3(c*q.x + s*q.z, q.y, -s*q.x + c*q.z); q.y += max(0.0, cos(ph)) * abs(aAnim.w) * 0.3 * length(q.xz) * uAnim2.w; }
    else if (mode < 2.5) { ang = aAnim.w * sin(uAnim2.y + aAnim.z); c = cos(ang); s = sin(ang); q = vec3(c*q.x - s*q.y, s*q.x + c*q.y, q.z); }
    else if (mode < 3.5) { ang = aAnim.w * uAnim2.x; c = cos(ang); s = sin(ang); q = vec3(q.x, c*q.y - s*q.z, s*q.y + c*q.z); }
    else if (mode < 4.5) { ang = aAnim.w * (0.35*sin(uAnim2.y*0.6 + aAnim.z) + uAnim2.x); c = cos(ang); s = sin(ang); q = vec3(q.x, c*q.y - s*q.z, s*q.y + c*q.z); }
    else if (mode < 5.5) { ang = aAnim.w * (0.35*sin(uAnim2.y*0.6 + aAnim.z) + uAnim2.x); c = cos(ang); s = sin(ang); q = vec3(c*q.x + s*q.z, q.y, -s*q.x + c*q.z); }
    else { q.z += aAnim.w * uAnim2.x; }
    transformed = aPivot + q;
  }
  float t = aAnim.x;
  float env = uBody.y + (1.0 - uBody.y) * t * t;
  transformed.x += uAnim.y * env * sin(uAnim.x - t * uBody.x) + uAnim.z * (t - 0.25) * abs(t - 0.25);
  vMat = aMat; vCUv = uv;
}
#endif
#ifdef DT_SWAY
{
  vec3 ip = vec3(0.0);
  #ifdef USE_INSTANCING
    ip = instanceMatrix[3].xyz;
  #endif
  float hgt = max(0.0, position.y);
  float ph = uTime * uSway.y + ip.x * 3.1 + ip.z * 2.3;
  transformed.x += sin(ph) * uSway.x * hgt * hgt; transformed.z += cos(ph * 0.8 + 1.0) * uSway.x * 0.7 * hgt * hgt;
}
#endif
`;
SH.vWorld = `
#include <project_vertex>
{ vec4 wp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    wp = instanceMatrix * wp;
  #endif
  vWPos = (modelMatrix * wp).xyz; }
`;
SH.fHead = `
varying vec3 vWPos;
uniform float uTime; uniform sampler2D uNoise; uniform sampler2D uCaustTex;
uniform vec4 uCaust; uniform vec4 uWater; uniform vec3 uFogCol; uniform vec3 uDeepCol; uniform vec3 uSunCol; uniform vec3 uRimCol; uniform vec4 uDapple; uniform float uRef; uniform vec4 uFade;
float dtWet = 0.0;
float dtCaustics(vec2 p) { vec2 a = p * uCaust.y; float t = uTime * uCaust.z;
  #ifdef DT_LOW
    return texture2D(uCaustTex, a + vec2(t*0.010, t*0.007)).r * (0.45 + 1.1 * texture2D(uCaustTex, a * 0.53 + vec2(-t*0.006, t*0.008) + 0.37).r);
  #endif
  vec2 w = texture2D(uNoise, a * 0.9 + vec2(t * 0.013, -t * 0.011)).rg - 0.5;
  float c1 = texture2D(uCaustTex, a + w * 0.16 + vec2(t*0.008, t*0.006)).r; float c2 = texture2D(uCaustTex, a * 0.47 - w * 0.1 + vec2(-t*0.005, t*0.007) + 0.37).r;
  return c1 * (0.55 + 0.9 * c2) + c2 * 0.18; }
#ifdef DT_CREATURE
varying vec4 vMat; varying vec2 vCUv; uniform vec4 uPat; uniform vec3 uMark; uniform vec4 uTintC;
#endif
#ifdef DT_TERRAIN
uniform vec3 uTerA; uniform vec3 uTerB; uniform vec3 uTerC; uniform vec4 uTer;
#endif
`;
SH.fColor = `
#include <color_fragment>
#ifdef DT_FADE
{ float n = texture2D(uNoise, gl_FragCoord.xy / 96.0).a; if (vWPos.y > uFade.x + (n - 0.5) * uFade.y) discard; }
#endif
#ifdef DT_CREATURE
{
  vec4 nz = texture2D(uNoise, vCUv * vec2(1.0, 2.0) * uPat.y);
  float m = 0.0; float pt = uPat.x;
  if (pt > 0.5 && pt < 1.5) m = smoothstep(0.46, 0.6, nz.r * 0.65 + nz.g * 0.35);
  else if (pt > 1.5 && pt < 2.5) m = smoothstep(0.25, 0.6, sin(vCUv.y * uPat.y * 26.0 + nz.r * 4.0));
  else if (pt > 2.5 && pt < 3.5) m = 1.0 - smoothstep(0.16, 0.3, texture2D(uNoise, vCUv * vec2(1.0, 2.0) * uPat.y * 0.7).b);
  else if (pt > 3.5) m = smoothstep(0.3, 0.8, sin((vCUv.y * 2.0 - abs(vCUv.x - 0.5) * 0.55) * uPat.y * 30.0)) * 0.7;
  diffuseColor.rgb = mix(diffuseColor.rgb, uMark, m * uPat.z * vMat.y);
  diffuseColor.rgb *= 0.84 + 0.32 * nz.a;
  if (vMat.z > 0.5) { float ray = 0.5 + 0.5 * sin(vCUv.x * 6.2832); diffuseColor.rgb *= mix(0.7, 1.12, ray); diffuseColor.a *= mix(0.5, 0.92, ray) * (1.0 - 0.35 * vCUv.y) * uPat.w; }
  diffuseColor.rgb = mix(diffuseColor.rgb, uTintC.rgb, uTintC.a);
}
#endif
#ifdef DT_TERRAIN
{
  vec2 p = vWPos.xz / uRef;
  vec4 n1 = texture2D(uNoise, p * 0.011); vec4 n2 = texture2D(uNoise, p * 0.07 + 0.31); vec4 n3 = texture2D(uNoise, p * 0.37);
  float ptch = smoothstep(uTer.x - 0.07, uTer.x + 0.07, n1.r * 0.65 + n2.g * 0.35);
  vec3 base = mix(uTerA, uTerB, n2.r * 0.75 + n3.a * 0.25);
  base = mix(base, uTerC * (0.7 + 0.6 * n3.g), ptch * uTer.y);
  #ifdef DT_LOW
    base *= (0.74 + 0.36 * n3.g) * (0.82 + 0.36 * n3.a);
  #else
    float grain = texture2D(uNoise, p * 1.9).a;
    base *= (0.78 + 0.3 * n3.g) * (0.8 + 0.42 * grain) * (0.9 + 0.2 * n3.a);
  #endif
  diffuseColor.rgb *= base;
  if (uWater.x > 0.5) { dtWet = 1.0 - smoothstep(uWater.y + uTer.z * uRef * 0.25, uWater.y + uTer.z * uRef, vWPos.y + (n2.b - 0.4) * uTer.z * uRef * 0.5); diffuseColor.rgb *= mix(1.0, 0.5, dtWet); }
}
#endif
`;
SH.fRough = `
#include <roughnessmap_fragment>
#ifdef DT_CREATURE
roughnessFactor = clamp(roughnessFactor * vMat.x * 2.0, 0.05, 1.0);
#endif
#ifdef DT_TERRAIN
roughnessFactor = mix(roughnessFactor, 0.07, dtWet * 0.9);
#endif
`;
SH.fEmis = `
#include <emissivemap_fragment>
{
  vec3 wN = inverseTransformDirection(normal, viewMatrix);
  float dw = uWater.y - vWPos.y;
  float under = uWater.x < 0.5 ? 1.0 : smoothstep(0.0, 0.08 * uRef, dw) * exp(-max(dw, 0.0) / (uRef * 9.0));
  float ca = dtCaustics(vWPos.xz / uRef) * uCaust.x * under * (0.25 + 0.75 * max(wN.y, 0.0));
  totalEmissiveRadiance += diffuseColor.rgb * (ca - 0.22 * uCaust.x * under) * uSunCol;
  #ifdef DT_CREATURE
    float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
    totalEmissiveRadiance += uRimCol * rim * 0.3 * (1.0 - vMat.w);
    totalEmissiveRadiance += diffuseColor.rgb * vMat.z * 0.22 * uSunCol;
  #endif
}
`;
SH.fOut = `
#include <opaque_fragment>
{
  float vd = length(vViewPosition);
  if (uDapple.x > 0.0) { vec2 dp = vWPos.xz / uRef * uDapple.y;
    float d1 = texture2D(uNoise, dp + uTime * 0.003).r; float d2 = texture2D(uNoise, dp * 2.7 - uTime * 0.004).g;
    float dl = smoothstep(0.40, 0.60, d1 * 0.62 + d2 * 0.38); gl_FragColor.rgb *= mix(1.0 - uDapple.x, 1.0 + uDapple.x * 0.4, dl); }
  if (uWater.x < 0.5) { float f = 1.0 - exp(-uWater.w * uWater.w * vd * vd) * exp(-max(0.0, uCaust.w - vWPos.y) * uFade.z);
    gl_FragColor.rgb *= mix(vec3(1.0), uDeepCol, min(1.0, f * 1.15)); gl_FragColor.rgb = mix(gl_FragColor.rgb, uFogCol, f * uFade.w); }
  else {
    float dw = max(0.0, uWater.y - vWPos.y); float f = 1.0 - exp(-dw * uWater.z);
    gl_FragColor.rgb = mix(gl_FragColor.rgb * mix(vec3(1.0), uDeepCol * 3.0 + 0.25, f), uDeepCol, f * 0.92);
    float h = 1.0 - exp(-uWater.w * uWater.w * vd * vd); gl_FragColor.rgb = mix(gl_FragColor.rgb, uFogCol, h);
  }
}
`;
function dtPatch(mat, flags, extra) {
  mat.userData.u = extra || {}; if (Gfx.tier.detail === 0) flags = flags.concat(['DT_LOW']);
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, GU, mat.userData.u);
    let d = ''; for (const f of flags) d += '#define ' + f + '\n';
    sh.vertexShader = d + sh.vertexShader.replace('#include <common>', '#include <common>\n' + SH.vHead)
      .replace('#include <begin_vertex>', SH.vBegin).replace('#include <project_vertex>', SH.vWorld);
    sh.fragmentShader = d + sh.fragmentShader.replace('#include <common>', '#include <common>\n' + SH.fHead)
      .replace('#include <color_fragment>', SH.fColor).replace('#include <roughnessmap_fragment>', SH.fRough)
      .replace('#include <emissivemap_fragment>', SH.fEmis).replace('#include <opaque_fragment>', SH.fOut).replace('#include <fog_fragment>', '');
  };
  mat.customProgramCacheKey = () => 'dt:' + flags.join(',');
  return mat;
}
// generic lit material for props and terrain
function litMat(o) {
  const m = new THREE.MeshStandardMaterial({ color: o.color != null ? o.color : 0xffffff, roughness: o.rough != null ? o.rough : 0.8, metalness: 0, vertexColors: !!o.vcol,
    normalMap: o.normalMap || null, side: o.side || THREE.FrontSide, flatShading: !!o.flat });
  if (o.normalMap) m.normalScale.set(o.nScale || 1, o.nScale || 1);
  const flags = [], u = {};
  if (o.terrain) { flags.push('DT_TERRAIN'); u.uTerA = { value: new THREE.Color() }; u.uTerB = { value: new THREE.Color() }; u.uTerC = { value: new THREE.Color() }; u.uTer = { value: new THREE.Vector4(0.5, 1, 0.5, 0.8) }; }
  if (o.sway) { flags.push('DT_SWAY'); u.uSway = { value: new THREE.Vector4(o.sway, o.swayF || 1.2, 0, 0) }; }
  if (o.fade) flags.push('DT_FADE');
  if (o.envI != null) m.envMapIntensity = o.envI;
  return dtPatch(m, flags, u);
}
// depth material that follows the same vertex animation (for real shadows)
function depthMatFor(flags, u) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: GU.uTime }, u);
    let d = ''; for (const f of flags) d += '#define ' + f + '\n';
    sh.vertexShader = d + sh.vertexShader.replace('#include <common>', '#include <common>\n' + SH.vHead.replace('varying vec3 vWPos;', '').replace('varying vec4 vMat; varying vec2 vCUv;', ''))
      .replace('#include <begin_vertex>', SH.vBegin.replace('vMat = aMat; vCUv = uv;', ''));
  };
  m.customProgramCacheKey = () => 'dtd:' + flags.join(',');
  return m;
}
const SKIN_N = { smooth: 'nSkin', scales: 'nScale', warty: 'nWart', plate: 'nPlate', bark: 'nBark' };
// one material per animal; the program is shared, the uniforms are its own
function creatureMat(look) {
  look = look || {};
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: look.rough != null ? look.rough : 0.42, metalness: 0, vertexColors: true,
    normalMap: Tex[SKIN_N[look.skin || 'smooth']], transparent: true, side: THREE.DoubleSide });
  const ns = look.bump != null ? look.bump : 0.6; m.normalScale.set(ns, ns);
  if (m.normalMap) { m.normalMap = m.normalMap.clone(); const rp = look.bumpRep || [3, 6]; m.normalMap.repeat.set(rp[0], rp[1]); m.normalMap.needsUpdate = true; }
  m.envMapIntensity = look.env != null ? look.env : 0.55;
  const u = {
    uAnim: { value: new THREE.Vector4(0, 0, 0, 0) }, uAnim2: { value: new THREE.Vector4(0, 0, 0, 0) },
    uBody: { value: new THREE.Vector4(look.waveK != null ? look.waveK : 6, look.waveHead != null ? look.waveHead : 0.12, 0, 0) },
    uPat: { value: new THREE.Vector4(look.pat || 0, look.patScale || 3, look.patStr != null ? look.patStr : 0.8, look.finAlpha != null ? look.finAlpha : 1) },
    uMark: { value: setC(new THREE.Color(), look.mark || [0.1, 0.1, 0.1]) }, uTintC: { value: new THREE.Vector4(1, 1, 1, 0) },
  };
  dtPatch(m, ['DT_CREATURE'], u);
  m.userData.depth = () => depthMatFor(['DT_CREATURE'], { uAnim: u.uAnim, uAnim2: u.uAnim2, uBody: u.uBody });
  return m;
}
// water surface for shore, swamp and estuary: reflections, glints and a soft waterline over a baked depth map
function waterSurfaceMat(heightTex, mapSize) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: GU.uTime, uNoise: GU.uNoise, uWater: GU.uWater, uRef: GU.uRef, uH: { value: heightTex }, uMap: { value: new THREE.Vector4(mapSize, 0, 0, 0) },
      uSky: { value: new THREE.Color(0.55, 0.66, 0.7) }, uSun: { value: new THREE.Vector3(0.4, 0.8, 0.3) }, uSunCol: GU.uSunCol, uHRange: { value: new THREE.Vector2(-1, 1) }, uFogCol: GU.uFogCol },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
      uniform float uTime; uniform sampler2D uNoise; uniform sampler2D uH; uniform vec4 uWater; uniform float uRef; uniform vec4 uMap; uniform vec3 uSky; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec2 uHRange; uniform vec3 uFogCol;
      varying vec3 vW;
      void main(){
        vec2 huv = (vW.xz - uMap.yz) / uMap.x + 0.5;
        float hgt = mix(uHRange.x, uHRange.y, texture2D(uH, huv).r);
        float depth = uWater.y - hgt;
        if (depth < 0.0) discard;
        vec2 p = vW.xz / uRef;
        vec2 n1 = texture2D(uNoise, p * 0.05 + vec2(uTime * 0.012, uTime * 0.008)).rg - 0.5;
        vec2 n2 = texture2D(uNoise, p * 0.13 - vec2(uTime * 0.016, -uTime * 0.011)).gr - 0.5;
        vec3 n = normalize(vec3((n1.x + n2.x) * 0.2, 1.0, (n1.y + n2.y) * 0.2));
        vec3 V = normalize(cameraPosition - vW);
        float fr = 0.03 + 0.97 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
        vec3 R = reflect(-V, n);
        vec3 sky = mix(uSky * 0.45, uSky, smoothstep(-0.2, 0.9, R.y)) ;
        float canopy = smoothstep(0.38, 0.62, texture2D(uNoise, p * 0.02 + R.xz * 0.6).r);
        sky *= mix(0.35, 1.25, canopy);
        vec3 n3 = normalize(vec3((n1.x + n2.x) * 0.9, 1.0, (n1.y + n2.y) * 0.9)); vec3 R3 = reflect(-V, n3);
        float glint = pow(max(dot(R3, normalize(uSun)), 0.0), 260.0) * 6.0 + pow(max(dot(R, normalize(uSun)), 0.0), 30.0) * 0.2;
        float edge = 1.0 - smoothstep(0.0, 0.022 * uRef, depth);
        float shallow = smoothstep(0.0, 0.5 * uRef, depth);
        vec3 col = sky + uSunCol * glint;
        float a = clamp(fr * 1.6 + glint * 0.5, 0.0, 0.92) * (0.3 + 0.7 * shallow) + edge * 0.16;
        gl_FragColor = vec4(col + edge * 0.25, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}
// drifting motes: marine snow underwater, spores and dust on land
function particleMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.NormalBlending,
    uniforms: { uTime: GU.uTime, uBox: { value: new THREE.Vector3(10, 4, 10) }, uCenter: { value: new THREE.Vector3() }, uSize: { value: 8 }, uCol: { value: new THREE.Color(0.8, 0.9, 0.9) }, uDrift: { value: new THREE.Vector3(0.02, -0.03, 0.01) }, uAlpha: { value: 0.5 } },
    vertexShader: `uniform float uTime; uniform vec3 uBox; uniform vec3 uCenter; uniform float uSize; uniform vec3 uDrift; varying float vA;
      void main(){ vec3 p = position + uDrift * uTime + vec3(sin(uTime*0.5 + position.y*40.0), 0.0, cos(uTime*0.4 + position.x*40.0)) * 0.004;
        p = (fract(p - uCenter / uBox + 0.5) - 0.5) * uBox + uCenter;
        vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        float s = 0.4 + fract(position.x * 91.7 + position.z * 37.3) * 0.9;
        gl_PointSize = uSize * s / -mv.z; vA = 0.4 + 0.6 * fract(position.y * 53.1);
        vec3 e = abs((p - uCenter) / uBox) * 2.0; vA *= 1.0 - smoothstep(0.75, 1.0, max(e.x, max(e.y, e.z))); }`,
    fragmentShader: `uniform vec3 uCol; uniform float uAlpha; varying float vA;
      void main(){ vec2 q = gl_PointCoord - 0.5; float d = 1.0 - smoothstep(0.1, 0.5, length(q)); gl_FragColor = vec4(uCol, d * vA * uAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}
// soft contact shadows under animals (all tiers)
function blobShadowMat() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'attribute float aAlpha; varying vec2 vU; varying float vA; void main(){ vU = uv; vA = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vU; varying float vA; void main(){ vec2 q = vU - 0.5; float d = 1.0 - smoothstep(0.08, 0.5, length(q)); gl_FragColor = vec4(0.0, 0.02, 0.03, d * d * vA); }'
  });
}

// rings under animals: what each one is to you (0 food, 1 too tough, 2 bites back, 3 hunts you). Shape differs as well as colour.
function ringMat() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uTime: GU.uTime },
    vertexShader: 'attribute vec2 aK; varying vec2 vU; varying vec2 vK; void main(){ vU = uv; vK = aK; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vU; varying vec2 vK;
      void main(){ vec2 q = (vU - 0.5) * 2.0; float r = length(q); float a = atan(q.y, q.x); float k = vK.x; vec3 col; float m;
        if (k < 0.5) { col = vec3(0.3, 0.95, 0.38); m = smoothstep(0.80, 0.84, r) * (1.0 - smoothstep(0.90, 0.94, r)); }
        else if (k < 1.5) { col = vec3(0.82, 0.86, 0.88); m = smoothstep(0.80, 0.84, r) * (1.0 - smoothstep(0.88, 0.92, r)) * step(0.5, fract(a * 16.0 / 6.2832)); }
        else if (k < 2.5) { col = vec3(1.0, 0.7, 0.16); m = smoothstep(0.77, 0.81, r) * (1.0 - smoothstep(0.91, 0.95, r)) * step(0.24, fract(a * 4.0 / 6.2832 + 0.12)); }
        else { col = vec3(1.0, 0.22, 0.18); float t = abs(fract((a + uTime * 0.5) * 10.0 / 6.2832) - 0.5) * 2.0; float inner = 0.64 + 0.16 * t; m = smoothstep(inner, inner + 0.04, r) * (1.0 - smoothstep(0.93, 0.97, r)); }
        gl_FragColor = vec4(col, m * vK.y);
        #include <colorspace_fragment>
      }` });
}
