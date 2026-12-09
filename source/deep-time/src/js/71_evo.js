// ---------- the evolution screen and its live 3D preview ----------
const Preview = {
  scene: null, cam: null, mesh: null, rot: 0.6, drag: null, saved: null, spin: true, own: true,
  init() {
    const s = this.scene = new THREE.Scene();
    const key = new THREE.DirectionalLight(0xfff4e0, 3.0); key.position.set(-1.5, 3, 2); s.add(key);
    const rim = new THREE.DirectionalLight(0x9fd8e8, 1.6); rim.position.set(2, 1.2, -2.5); s.add(rim);
    s.add(new THREE.HemisphereLight(0x9cc4cc, 0x1a2420, 1.0));
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
    const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2);
    this.shadow = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: Tex.dot, transparent: true, opacity: 0.5, depthWrite: false })); s.add(this.shadow);
    this.pivot = new THREE.Group(); s.add(this.pivot);
  },
  bind(elm) { elm.onpointerdown = e => { this.drag = { x: e.clientX, r: this.rot }; this.spin = false; try { elm.setPointerCapture(e.pointerId); } catch (er) { } };
    elm.onpointermove = e => { if (this.drag) this.rot = this.drag.r + (e.clientX - this.drag.x) * 0.012; }; elm.onpointerup = elm.onpointercancel = () => { this.drag = null; }; },
  begin(land) {      // neutral "studio" atmosphere while the world is not being drawn
    if (!this.saved) this.saved = { w: GU.uWater.value.clone(), c: GU.uCaust.value.clone(), d: GU.uDapple.value.clone(), ref: GU.uRef.value, rim: GU.uRimCol.value.clone() };
    GU.uWater.value.set(0, 0, 0, 0.0); GU.uCaust.value.set(land ? 0 : 0.45, 0.5, 1, -1e6); GU.uDapple.value.x = 0; GU.uRef.value = 1; GU.uRimCol.value.setRGB(0.35, 0.55, 0.6); GU.uFade.value.z = 0;
    this.scene.environment = World.scene.environment; this.scene.environmentIntensity = 0.7;
  },
  end() { const s = this.saved; if (!s) return; GU.uWater.value.copy(s.w); GU.uCaust.value.copy(s.c); GU.uDapple.value.copy(s.d); GU.uRef.value = s.ref; GU.uRimCol.value.copy(s.rim); this.saved = null; },
  set(model, own) {     // model = {geo, look}; own: dispose the geometry when replaced
    if (this.mesh) { Creatures.dispose(this.mesh, this.own); this.mesh = null; }
    const m = this.mesh = Creatures.make(null, model); this.own = own !== false; m.userData.key = null; this.pivot.add(m);
    m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox; this.gy = bb.min.y; this.halfW = Math.max(bb.max.x, 0.12); this.top = bb.max.y;
    this.shadow.position.y = this.gy - 0.02; this.shadow.scale.set(this.halfW * 3.4, 1, 1.25);
  },
  sibs: [],
  setSibs(list) { this.clearSibs(); this.sibs = list.map(o => { const ph = phenoFromGenome(o.g), m = Creatures.make(null, { geo: buildVertebrate(ph, 1), look: vertebrateLook(ph) }), k = o.scale || 1; m.userData.key = null; m.scale.setScalar(k); m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox;
      return { m, gy: bb.min.y * k, halfW: Math.max(bb.max.x, 0.12) * k, top: bb.max.y * k, land: ph.grade >= 6 }; }); },
  clearSibs() { for (const s of this.sibs) Creatures.dispose(s.m, true); this.sibs = []; },
  renderSib(i, elm, dt) { const s = this.sibs[i]; if (!s) return; const keep = this.mesh; if (keep && keep.parent) this.pivot.remove(keep); for (const x of this.sibs) if (x.m.parent) this.pivot.remove(x.m); this.pivot.add(s.m);
    this.mesh = s.m; this.gy = s.gy; this.halfW = s.halfW; this.top = s.top; this.land = s.land; this.shadow.position.y = s.gy - 0.02; this.shadow.scale.set(s.halfW * 3.4, 1, 1.25); this.render(elm, i === 0 ? dt : 0); this.pivot.remove(s.m); this.mesh = keep; if (keep) this.pivot.add(keep); },
  setGenome(g) { const ph = phenoFromGenome(g); this.set({ geo: buildVertebrate(ph, 2), look: vertebrateLook(ph) }, true); this.land = ph.grade >= 6; },
  render(elm, dt, bg) {
    if (!this.mesh) return; const rc = elm.getBoundingClientRect(); if (rc.width < 8 || rc.height < 8) return;
    if (this.spin) this.rot += dt * 0.35; this.pivot.rotation.y = this.rot; this.shadow.rotation.y = this.rot;
    Creatures.animate(this.mesh, dt, 1.2, 0, 0.5 + 0.5 * Math.sin(G.time * 1.3) > 0.93 ? 1 : 0, this.land);
    const cam = this.cam; cam.aspect = rc.width / rc.height; const fit = Math.max(1.0, 0.72 / cam.aspect) * 2.35;
    if (this.view === 'top') cam.position.set(0, fit * 1.0, fit * 0.42); else cam.position.set(0, fit * 0.62, fit * 0.86); cam.lookAt(0, (this.top + this.gy) * 0.3, 0); cam.updateProjectionMatrix();
    GU.uTime.value = G.time;
    Gfx.renderRect(this.scene, cam, rc, bg != null ? bg : 0x0b1b20);
  },
};

const Evo = {
  base: null, draft: null, tab: 'inn', bought: [],
  open() {
    this.base = cloneGenome(Player.genome); this.draft = cloneGenome(Player.genome); this.bought = []; this.tab = 'inn';
    const ev = $('#evo'); ev.classList.remove('hidden');
    ev.innerHTML = `<div class="head"><div style="min-width:0"><div class="cap" id="e-cap"></div><h2 id="e-title">Shape the next generation</h2></div><div class="mp"><span id="e-mp"></span><small>POINTS</small></div></div>
      <div class="body"><div class="left"><div id="evo-view"><div class="hintr">drag to turn</div><div class="nm"><h3 id="e-name"></h3><span id="e-like"></span></div></div><div class="stats" id="e-stats"></div></div>
      <div class="right"><div class="tabs"><button data-act="tab:inn">Innovations</button><button data-act="tab:body">Body</button><button data-act="tab:world">World <i id="e-warn"></i></button></div>
      <div id="evo-list"></div><div class="foot"><div class="cost" id="e-cost"></div><div style="white-space:nowrap"><button class="btn sec" data-act="reset">Reset</button><button class="btn go" data-act="hatch" id="e-go">Hatch</button></div></div></div></div>`;
    ev.onclick = e => { const t = e.target.closest('[data-act]'); if (t && !t.disabled) this.act(t.dataset.act); };
    Preview.bind($('#evo-view')); Preview.spin = true; Preview.view = 'three'; Preview.begin(gradeOf(this.draft) >= 6);
    const fk = Game.forecastKey(); this.predOrder = [0, 1, 2].sort(() => Math.random() - 0.5); if (fk && fk.kind === 'ev') Narr.say('ev_' + fk.key);
    $('#e-cap').textContent = 'Generation ' + Game.gen + ' has bred · ' + Game.stage().period + ', ' + Game.ma() + ' million years ago';
    this.refresh(true);
  },
  close() { $('#evo').classList.add('hidden'); $('#evo').innerHTML = ''; Preview.end(); if (Quiz.cur) { Quiz.cur.done = null; Quiz.close(); } },
  cost() { let c = 0; for (const s of SLIDERS) if (this.draft.s[s.id] !== this.base.s[s.id]) c += sliderMoveCost(s, this.base.s[s.id], this.draft.s[s.id]); for (const id of this.bought) c += INN[id].cost; return c; },
  act(a) {
    const [k, v] = a.split(':'), d = this.draft, b = this.base;
    if (k === 'tab') { this.tab = v; this.refresh(false); $('#evo-list').scrollTop = 0; return; }
    if (k === 'inc' || k === 'dec') { const s = SLD[v], nv = d.s[v] + (k === 'inc' ? 1 : -1); if (nv < s.min || nv > s.max || Math.abs(nv - b.s[v]) > MAX_SLIDER_STEP) return; const old = d.s[v]; d.s[v] = nv; if (this.cost() > Player.mp) { d.s[v] = old; UI.toast('Not enough points for that.', 1800); return; } }
    else if (k === 'buy') { const i = this.bought.indexOf(v); if (i >= 0) { this.bought.splice(i, 1); delete d.i[v]; for (const s of SLIDERS) if (!sliderUnlocked(d, s)) d.s[s.id] = b.s[s.id]; }
      else { const inn = INN[v]; if (innovMissing(b, inn).length || innovExcluded(d, inn).length) return; if (this.cost() + inn.cost > Player.mp) { UI.toast('Not enough points for that.', 1800); return; } this.bought.push(v); d.i[v] = 1; if (QUIZ[v] && Quiz.ready(v) && !Game.botOn && !this.silent) { this.refresh(true); Quiz.open(v, () => this.refresh(true)); return; } } }
    else if (k === 'quiz') { Quiz.open(v, () => this.refresh(true)); return; }
    else if (k === 'pred') { Game.setPred(+v); this.refresh(false); return; }
    else if (k === 'hue') d.hue = +v; else if (k === 'pat') d.pat = +v;
    else if (k === 'reset') { this.draft = cloneGenome(b); this.bought = []; }
    else if (k === 'hatch') { Player.mp -= this.cost(); const bought = this.bought.slice(); Player.genome = cloneGenome(d); this.close(); Game.hatch(bought); return; }
    Audio_.play('tick'); this.refresh(true);
  },
  refresh(model) {
    const d = this.draft, b = this.base, gr = gradeOf(d), cost = this.cost(), left = Player.mp - cost;
    if (model) { Preview.setGenome(d); Preview.begin(gr >= 6); }
    $('#e-mp').textContent = left; $('#e-name').textContent = GRADES[gr].name; $('#e-like').textContent = GRADES[gr].like + ' · ' + fmtLen(lenOfSize(d.s.size));
    $('#e-cost').innerHTML = cost ? `Spending <b>${cost}</b> of ${Player.mp}` : `<b>${Player.mp}</b> points to spend<br>or bank them for later`;
    $('#e-go').textContent = 'Hatch generation ' + (Game.gen + 1);
    for (const t of document.querySelectorAll('#evo .tabs button')) t.classList.toggle('on', t.dataset.act === 'tab:' + this.tab);
    const fc = Game.forecast(); $('#e-warn').textContent = fc && fc.warn ? '!' : '';
    // stats with trade-off arrows against the parent generation
    const A = displayStats(b), B = displayStats(d); let h = '';
    for (const [key, label, fmt, hib] of STAT_ROWS) { const dv = B[key] - A[key], ch = Math.abs(dv) > 1e-6, good = (dv > 0) === !!hib; h += `<div class="st"><span>${label}</span><b class="${ch ? (good ? 'up' : 'dn') : ''}">${fmt(B[key])}${ch ? (dv > 0 ? ' ▲' : ' ▼') : ''}</b></div>`; }
    $('#e-stats').innerHTML = h;
    const L = $('#evo-list'), sc = L.scrollTop; L.innerHTML = this.tab === 'body' ? this.htmlBody(left) : this.tab === 'inn' ? this.htmlInn(left) : this.htmlWorld(); L.scrollTop = sc;
  },
  htmlBody(left) {
    const d = this.draft, b = this.base; let h = '<div class="fc" style="margin-top:10px">Evolution is gradual: each slider can move at most two notches per generation. Bigger changes cost more.</div>';
    for (const s of SLIDERS) { const un = sliderUnlocked(d, s), v = d.s[s.id], bv = b.s[s.id], n = s.max - s.min + 1; let pips = '';
      for (let i = s.min; i <= s.max; i++) pips += `<i class="${i <= Math.min(v, bv) ? 'on' : i <= v ? 'new' : i <= bv ? 'cut' : ''}${Math.abs(i - bv) <= MAX_SLIDER_STEP && i > bv ? ' lim' : ''}"></i>`;
      const cUp = v < s.max ? notchCost(s, v, v + 1) : 0, canUp = un && v < s.max && v - bv < MAX_SLIDER_STEP, canDn = un && v > s.min && bv - v < MAX_SLIDER_STEP;
      const extra = s.id === 'size' ? ' &middot; ' + fmtLen(lenOfSize(v)) : '';
      h += `<div class="sl ${un ? '' : 'locked'}"><div class="top"><b>${s.name}${extra}</b><span>${un ? (v < s.max ? 'next notch ' + cUp + ' pts' : 'at maximum') : 'needs ' + s.req.split('|').map(r => INN[r].name).join(' or ')}</span></div>
        <div class="ctl"><button class="pm" data-act="dec:${s.id}" ${canDn ? '' : 'disabled'}>&minus;</button><div class="pips">${pips}</div><button class="pm" data-act="inc:${s.id}" ${canUp && cUp <= left + 1e-9 ? '' : 'disabled'}>+</button></div>
        <div class="fx"><span class="p">+ ${s.plus}</span><br><span class="m">&minus; ${s.minus}</span></div></div>`; }
    h += '<div class="grp cap">Colour and pattern (free: drift costs nothing)</div><div class="sw">' + LOOKS.hues.map((c, i) => `<button data-act="hue:${i}" class="${d.hue === i ? 'on' : ''}" style="background:rgb(${c.top.map(x => Math.round(Math.sqrt(x) * 255)).join(',')})" aria-label="${c.name}"></button>`).join('') + '</div>';
    h += '<div class="sw">' + LOOKS.patterns.map((p, i) => `<button class="pt ${((d.pat || 0) === i) ? 'on' : ''}" data-act="pat:${i}">${p}</button>`).join('') + '</div>';
    return h;
  },
  htmlInn(left) {
    const d = this.draft, b = this.base; const rows = { a: [], l: [], o: [] };
    for (const inn of INNOV) { const own = b.i[inn.id], sel = this.bought.includes(inn.id), miss = innovMissing(b, inn), ex = innovExcluded(d, inn).filter(x => x !== inn.id), locked = !own && (miss.length || ex.length);
      const kindName = { grade: 'New body plan', structure: 'New structure', sense: 'Sense', feeding: 'Feeding', skin: 'Skin', life: 'Life history' }[inn.kind];
      let req = ''; if (inn.req.length) req = 'Builds on: ' + inn.req.map(r => `<span class="${b.i[r] ? 'ok' : 'no'}">${INN[r].name} ${b.i[r] ? '✓' : '✗'}</span>`).join(', ');
      if (!own && miss.length && miss.some(m => d.i[m])) req += ' <span class="no">(must be in place for a generation first)</span>';
      if (ex.length) req += (req ? ' &middot; ' : '') + `<span class="no">Ruled out by ${ex.map(x => INN[x].name).join(', ')}</span>`;
      const btn = own ? '<span class="cap">in your lineage</span>' : `<button class="buy ${sel ? 'sel' : ''}" data-act="buy:${inn.id}" ${locked || (!sel && inn.cost > left) ? 'disabled' : ''}>${sel ? '✓ ' : ''}${inn.cost} pts</button>`;
      const html = `<div class="inn ${own ? 'own' : locked ? 'locked' : ''}"><div class="top"><div><div class="tagk ${inn.kind}">${kindName}</div><h4>${inn.name}</h4></div>${btn}</div>
        <div class="fx"><span class="p">+ ${inn.plus}</span><br><span class="m">&minus; ${inn.minus}</span><br>Looks: ${inn.looks}</div>${Quiz.line(inn.id, own || sel)}${req ? `<div class="req">${req}</div>` : ''}</div>`;
      (own ? rows.o : locked ? rows.l : rows.a).push(html); }
    return (rows.a.length ? '<div class="grp cap">Within reach</div>' + rows.a.join('') : '<div class="fc">Nothing new is within reach this generation. Adjust the body, or bank your points.</div>') +
      (rows.l.length ? '<div class="grp cap">Not yet possible</div>' + rows.l.join('') : '') + (rows.o.length ? '<div class="grp cap">Already evolved</div>' + rows.o.join('') : '');
  },
  htmlWorld() {
    const fc = Game.forecast(), g = Game.goalInfo(this.draft); let h = '';
    if (fc) h += `<div class="fc ${fc.warn ? 'warn' : ''}"><div class="cap">Forecast for the next generation</div><h4>${fc.title}</h4>${fc.text}</div>`;
    const fk = Game.forecastKey(), P = fk && PREDICT[fk.key];
    if (P) { const pn = Game.predNext && Game.predNext.key === fk.key ? Game.predNext : null;
      h += pn ? `<div class="fc pq"><div class="cap">Your prediction</div><b>${pn.pick}.</b> You will see how it went when the next generation breeds.</div>`
        : `<div class="fc pq"><div class="cap">Predict, then watch</div><b>Which kind of body will cope best with this?</b><div class="ans">${this.predOrder.map(k => `<button class="an" data-act="pred:${k}">${P.a[k]}</button>`).join('')}</div><small>A right call earns 8 points when that generation breeds. A wrong one costs nothing.</small></div>`; }
    h += `<div class="fc"><div class="cap">${g.title}</div><div class="chk">${g.items.map(i => `<div class="${i.ok ? 'ok' : 'no'}">${i.ok ? '✓' : '✗'} ${i.name}</div>`).join('')}</div>${g.note}</div>`;
    const tl = Game.timeline(); h += `<div class="grp cap">Deep time</div><div class="tline">${tl.map(t => `<i class="${t}"></i>`).join('')}</div><div class="fx">${Game.timelineText()}</div>`;
    h += `<div class="fc" style="margin-top:14px"><div class="cap">How evolution works here</div>Points come from what you eat and from breeding. A new structure must build on one your lineage already has. If you die you carry on as a sibling and lose ${Math.round(computeStats(this.draft).deathLoss * 100)}% of unspent points, so banking is a gamble.</div>`;
    return h;
  },
};
const fmtLen = m => m < 0.1 ? (m * 100).toFixed(1) + ' cm' : m < 1 ? Math.round(m * 100) + ' cm' : m.toFixed(2) + ' m';
