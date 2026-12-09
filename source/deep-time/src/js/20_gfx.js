// ---------- renderer, quality tiers, dynamic resolution, post-processing ----------
const TIERS = {
  low:    { pr: 1.0,  post: false, shadow: 0,    msaa: 0, dof: false, props: 0.55, parts: 0.45, ents: 30, detail: 0 },
  medium: { pr: 1.5,  post: true,  shadow: 0,    msaa: 0, dof: false, props: 0.8,  parts: 0.75, ents: 40, detail: 1 },
  high:   { pr: 2.0,  post: true,  shadow: 2048, msaa: 4, dof: true,  props: 1.0,  parts: 1.0,  ents: 48, detail: 2 },
};
const Gfx = {
  renderer: null, canvas: null, tierName: 'medium', tier: TIERS.medium, auto: true,
  scale: 1, lockedScale: 0, w: 1, h: 1, pr: 1, frameMs: 16, slowT: 0, fastT: 0, benchT: 0, benchN: 0, benchDone: false, lost: false,
  grade: { exposure: 1.0, contrast: 1.12, sat: 1.1, tint: new THREE.Vector3(1, 1, 1), shadowTint: new THREE.Vector3(0, 0, 0), vig: 0.55, bloom: 0.5, focus: 10, dofRange: 6, dofAmt: 0 },

  init() {
    const canvas = this.canvas = $('#gl');
    const mobile = this.mobile = (matchMedia && matchMedia('(pointer: coarse)').matches) || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    let r;
    try {
      r = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: false, powerPreference: 'high-performance', stencil: false });
    } catch (e) { throw new Error('WebGL is not available in this browser or it is switched off.'); }
    if (!r.capabilities.isWebGL2) throw new Error('WebGL 2 is not available.');
    this.renderer = r;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.setClearColor(0x06181c, 1);
    r.info.autoReset = false;
    this.maxAniso = Math.min(4, r.capabilities.getMaxAnisotropy());
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; Bus.emit('ctxlost'); });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.disposePost(); this.resize(true); Bus.emit('ctxrestored'); });
    const q = G.settings.quality;
    this.auto = !(q in TIERS);
    this.setTier(this.auto ? (mobile ? 'low' : 'medium') : q, true);
    this.fsGeo = new THREE.BufferGeometry();
    this.fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.fsMesh = new THREE.Mesh(this.fsGeo, null); this.fsMesh.frustumCulled = false;
    this.fsScene = new THREE.Scene(); this.fsScene.add(this.fsMesh);
    window.addEventListener('resize', () => this.resize());
    if (window.visualViewport) window.visualViewport.addEventListener('resize', () => this.resize());
    this.resize(true);
  },
  setTier(name, silent) {
    if (!TIERS[name]) return;
    const changed = name !== this.tierName;
    this.tierName = name; this.tier = TIERS[name];
    if (this.renderer) {
      this.renderer.shadowMap.enabled = this.tier.shadow > 0;
      this.disposePost(); this.resize(true);
      const v = $('#vig'); if (v) v.style.display = this.tier.post ? 'none' : 'block';
    }
    if (changed && !silent) Bus.emit('tier', name);
  },
  resize(force) {
    const app = $('#app'); const w = Math.max(64, app.clientWidth), h = Math.max(64, app.clientHeight);
    const s = this.lockedScale || this.scale;
    const pr = Math.max(0.5, Math.min(window.devicePixelRatio || 1, this.tier.pr) * s);
    if (!force && w === this.w && h === this.h && Math.abs(pr - this.pr) < 0.01) return;
    this.w = w; this.h = h; this.pr = pr;
    this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false);
    this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
    if (this.post) this.sizePost();
    Bus.emit('resize', w, h);
  },
  // called every frame with the real frame time
  tick(dtMs) {
    this.frameMs = lerp(this.frameMs, Math.min(dtMs, 100), 0.08);
    if (this.lockedScale) return;
    // quick benchmark on the title screen decides the tier when quality is "auto"
    if (this.auto && !this.benchDone) {
      this.benchN++; if (this.benchN > 20) this.benchT += dtMs;   // first frames compile shaders: ignored
      if (this.benchN >= 70) {
        const avg = this.benchT / 50, up = { low: 'medium', medium: 'high' }, down = { high: 'medium', medium: 'low' };
        this.benchN = 0; this.benchT = 0;
        if (this.benchUp && avg > 20.5) { this.setTier(down[this.tierName]); this.benchDone = true; }      // the step up was too much
        else if (avg < 17.6 && up[this.tierName] && !(this.mobile && this.tierName === 'medium')) { this.setTier(up[this.tierName]); this.benchUp = true; } // holding the display rate: try the next tier
        else { if (avg > 28 && down[this.tierName]) this.setTier(down[this.tierName]); this.benchDone = true; }
      }
    }
    if (this.frameMs > 24) { this.slowT += dtMs; this.fastT = 0; } else if (this.frameMs < 18.5) { this.fastT += dtMs; this.slowT = 0; } else { this.slowT = this.fastT = 0; }
    if (this.slowT > 900) {
      this.slowT = 0;
      if (this.scale > 0.56) { this.scale = Math.max(0.55, this.scale - 0.1); this.resize(); }
      else if (this.auto && this.tierName !== 'low') { this.lowT = (this.lowT || 0) + 1; if (this.lowT > 3) { this.lowT = 0; this.scale = 0.8; this.setTier(this.tierName === 'high' ? 'medium' : 'low'); } }
    }
    if (this.fastT > 2500) { this.fastT = 0; if (this.scale < 1) { this.scale = Math.min(1, this.scale + 0.1); this.resize(); } }
  },

  // ---- post chain ----
  disposePost() { if (this.post) { for (const k in this.post.rt) this.post.rt[k].dispose(); this.post = null; } },
  buildPost() {
    const mk = (type) => new THREE.WebGLRenderTarget(4, 4, { type: type || THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
    const t = this.tier, rt = {};
    rt.scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true, samples: t.msaa, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
    if (t.dof) { rt.scene.depthTexture = new THREE.DepthTexture(4, 4); rt.scene.depthTexture.type = THREE.UnsignedIntType; }
    rt.half = mk(); rt.q1 = mk(); rt.q2 = mk(); rt.e1 = mk(); rt.e2 = mk();
    const vs = 'varying vec2 vUv; void main(){ vUv = position.xy*0.5+0.5; gl_Position = vec4(position.xy,0.0,1.0); }';
    const M = (fs, uni) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: uni, depthTest: false, depthWrite: false });
    const mats = {};
    mats.down = M('uniform sampler2D tA; uniform vec2 px; uniform float thr; varying vec2 vUv; void main(){ vec3 c = texture2D(tA, vUv+px*vec2(-.5,-.5)).rgb + texture2D(tA, vUv+px*vec2(.5,-.5)).rgb + texture2D(tA, vUv+px*vec2(-.5,.5)).rgb + texture2D(tA, vUv+px*vec2(.5,.5)).rgb; c *= 0.25; c = min(c, vec3(24.0)); if (thr > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(thr*0.7, thr*1.6, l); } gl_FragColor = vec4(c,1.0); }',
      { tA: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 0 } });
    mats.blur = M('uniform sampler2D tA; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = texture2D(tA, vUv).rgb*0.227; c += (texture2D(tA, vUv+dir*1.385).rgb + texture2D(tA, vUv-dir*1.385).rgb)*0.316; c += (texture2D(tA, vUv+dir*3.231).rgb + texture2D(tA, vUv-dir*3.231).rgb)*0.0703; gl_FragColor = vec4(c,1.0); }',
      { tA: { value: null }, dir: { value: new THREE.Vector2() } });
    mats.comp = M(`
      uniform sampler2D tScene, tHalf, tB1, tB2; uniform sampler2D tDepth;
      uniform vec4 uG;      // exposure, contrast, saturation, vignette
      uniform vec4 uD;      // bloom, focus distance, dof range, dof amount
      uniform vec3 uTint, uShadowTint; uniform vec2 uNF; uniform vec2 px; uniform float uTime;
      varying vec2 vUv;
      #include <packing>
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        vec3 c = texture2D(tScene, vUv).rgb;
        #ifdef DOF
          float z = -perspectiveDepthToViewZ(texture2D(tDepth, vUv).x, uNF.x, uNF.y);
          float coc = clamp((abs(z - uD.y) - uD.z*0.35) / uD.z, 0.0, 1.0) * uD.w;
          vec3 b = (texture2D(tHalf, vUv + px*vec2(1.2,1.2)).rgb + texture2D(tHalf, vUv + px*vec2(-1.2,1.2)).rgb + texture2D(tHalf, vUv + px*vec2(1.2,-1.2)).rgb + texture2D(tHalf, vUv + px*vec2(-1.2,-1.2)).rgb) * 0.25;
          c = mix(c, b, coc);
        #endif
        vec3 bl = texture2D(tB1, vUv).rgb * 0.6 + texture2D(tB2, vUv).rgb * 0.8;
        c += bl * uD.x;
        c *= uG.x;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, uG.z);
        c = mix(c, c * uTint, 0.85) + uShadowTint * (1.0 - smoothstep(0.0, 0.5, l)) * 0.06;
        c = max(vec3(0.0), (c - 0.18) * uG.y + 0.18);
        vec2 q = vUv - 0.5; float v = 1.0 - dot(q, q) * uG.w * 1.6; c *= clamp(v, 0.0, 1.0);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += (hash(vUv * 917.0 + uTime) - 0.5) * 0.012;
      }`, { tScene: { value: null }, tHalf: { value: null }, tB1: { value: null }, tB2: { value: null }, tDepth: { value: null },
      uG: { value: new THREE.Vector4() }, uD: { value: new THREE.Vector4() }, uTint: { value: this.grade.tint }, uShadowTint: { value: this.grade.shadowTint },
      uNF: { value: new THREE.Vector2(0.1, 100) }, px: { value: new THREE.Vector2() }, uTime: { value: 0 } });
    if (t.dof) mats.comp.defines = { DOF: 1 };
    this.post = { rt, mats };
    this.sizePost();
  },
  sizePost() {
    const p = this.post; if (!p) return;
    const W = Math.max(8, Math.floor(this.w * this.pr)), H = Math.max(8, Math.floor(this.h * this.pr));
    p.W = W; p.H = H;
    p.rt.scene.setSize(W, H); p.rt.half.setSize(W >> 1, H >> 1);
    p.rt.q1.setSize(W >> 2, H >> 2); p.rt.q2.setSize(W >> 2, H >> 2); p.rt.e1.setSize(W >> 3, H >> 3); p.rt.e2.setSize(W >> 3, H >> 3);
  },
  pass(mat, target) { this.fsMesh.material = mat; this.renderer.setRenderTarget(target); this.renderer.render(this.fsScene, this.fsCam); },
  render(scene, camera) {
    const r = this.renderer; if (this.lost) return;
    r.info.reset();
    r.setViewport(0, 0, this.w, this.h); r.setScissorTest(false);
    if (!this.tier.post) { r.toneMappingExposure = this.grade.exposure; r.setRenderTarget(null); r.render(scene, camera); return; }
    if (!this.post) this.buildPost();
    const p = this.post, m = p.mats, rt = p.rt, g = this.grade;
    r.toneMappingExposure = 1.0;
    r.setRenderTarget(rt.scene); r.render(scene, camera);
    m.down.uniforms.tA.value = rt.scene.texture; m.down.uniforms.px.value.set(1 / p.W, 1 / p.H); m.down.uniforms.thr.value = 0; this.pass(m.down, rt.half);
    m.down.uniforms.tA.value = rt.half.texture; m.down.uniforms.px.value.set(2 / p.W, 2 / p.H); m.down.uniforms.thr.value = 1.25; this.pass(m.down, rt.q1);
    m.blur.uniforms.tA.value = rt.q1.texture; m.blur.uniforms.dir.value.set(4 / p.W, 0); this.pass(m.blur, rt.q2);
    m.blur.uniforms.tA.value = rt.q2.texture; m.blur.uniforms.dir.value.set(0, 4 / p.H); this.pass(m.blur, rt.q1);
    m.down.uniforms.tA.value = rt.q1.texture; m.down.uniforms.px.value.set(4 / p.W, 4 / p.H); m.down.uniforms.thr.value = 0; this.pass(m.down, rt.e1);
    m.blur.uniforms.tA.value = rt.e1.texture; m.blur.uniforms.dir.value.set(8 / p.W, 0); this.pass(m.blur, rt.e2);
    m.blur.uniforms.tA.value = rt.e2.texture; m.blur.uniforms.dir.value.set(0, 8 / p.H); this.pass(m.blur, rt.e1);
    const u = m.comp.uniforms;
    u.tScene.value = rt.scene.texture; u.tHalf.value = rt.half.texture; u.tB1.value = rt.q1.texture; u.tB2.value = rt.e1.texture;
    u.tDepth.value = rt.scene.depthTexture || null;
    u.uG.value.set(g.exposure, g.contrast, g.sat, g.vig); u.uD.value.set(g.bloom, g.focus, g.dofRange, g.dofAmt);
    u.uNF.value.set(camera.near, camera.far); u.px.value.set(1 / p.W, 1 / p.H); u.uTime.value = (G.time % 10);
    this.pass(m.comp, null);
  },
  // draw a second scene into a rectangle of the canvas (evolution preview, field guide), no post
  renderRect(scene, camera, rect, clearColor) {
    const r = this.renderer; if (this.lost) return;
    const y = this.h - rect.bottom;
    r.setRenderTarget(null); r.toneMappingExposure = 1.0;
    r.setViewport(rect.left, y, rect.width, rect.height); r.setScissor(rect.left, y, rect.width, rect.height); r.setScissorTest(true);
    if (clearColor != null) { r.setClearColor(clearColor, 1); r.clear(); r.setClearColor(0x06181c, 1); }
    r.render(scene, camera);
    r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h);
  },
  clear(color) { const r = this.renderer; r.setRenderTarget(null); r.setViewport(0, 0, this.w, this.h); r.setScissorTest(false); r.setClearColor(color, 1); r.clear(); r.setClearColor(0x06181c, 1); },
};
