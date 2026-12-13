// ---------- interface: HUD, markers, toasts, title, pause and settings ----------
const UI = {
  root: null, mk: [], seenQ: [], sightT: 0, hintsShown: {},
  init() {
    const r = this.root = $('#ui');
    r.innerHTML = `
    <div id="touch" class="hidden"><div id="stick"><i></i></div><button class="tb" id="b-sprint">Sprint</button><button class="tb" id="b-bite">Bite</button><button class="tb hidden" id="b-use">Lay<br>eggs</button></div>
    <div id="hud" class="hidden">
      <div id="flash"></div><div id="marks"></div><div id="floats"></div>
      <div class="tl"><div class="place" id="h-place"></div><div class="sub" id="h-sub"></div>
        <div class="bar hp"><i id="h-hp"></i><b>Health</b></div><div class="bar en"><i id="h-en"></i><b>Food</b></div><div class="bar sta"><i id="h-st"></i></div>
        <div class="bar gr"><i id="h-gr"></i><b>Growth</b></div><div class="bar br hidden" id="h-brw"><i id="h-br"></i><b>Breath</b></div><div class="bar mo hidden" id="h-mow"><i id="h-mo"></i><b>Skin moisture</b></div><div id="goal"></div></div>
      <div class="tr"><div class="mp"><span id="h-mp">0</span><small>POINTS</small></div><button class="ib" id="h-guide" aria-label="Field guide">&#9776;</button><button class="ib" id="h-mute" aria-label="Sound">&#9834;</button><button class="ib" id="h-pause" aria-label="Pause">&#10074;&#10074;</button></div>
      <div id="toast"></div><div id="tut" class="hidden"></div><div id="sight" class="hidden"></div>
      <div id="keys"><kbd>WASD</kbd> swim <span id="k-bite"><kbd>Space</kbd> bite </span><kbd>Shift</kbd> sprint <kbd>E</kbd> lay eggs <kbd>P</kbd> pause</div>
      <div id="watch" class="hidden"><span></span><div><i></i></div></div>
      <div id="fps" class="hidden"></div>
    </div>
    <div id="saved" class="hidden">&#10003; Saved</div><div id="subs" class="hidden"></div>
    <div id="title" class="screen hidden"><div class="logo"><h1>DEEP TIME</h1><div class="tag">An evolution game</div></div>
      <div class="tmain"><button class="btn go" id="t-start">Begin</button><div class="note" id="t-note"></div><div id="slots"></div>
      <div class="trow"><button class="btn sec" id="t-how">How to play</button><button class="btn sec" id="t-guide">Field guide</button><button class="btn sec" id="t-set">Settings</button><button class="btn sec hidden" id="t-fam">Family</button></div></div></div>
    <div id="pause" class="screen sheet hidden"><div class="box"></div></div>
    <div id="evo" class="screen hidden"></div>
    <div id="guide" class="screen sheet hidden"></div>
    <div id="card" class="screen hidden"></div>
    <div id="clutch" class="screen hidden"></div>
    <div id="quiz" class="screen sheet hidden"></div>`;
    this.hud = $('#hud'); this.touch = $('#touch'); this.goalEl = $('#goal'); this.toastEl = $('#toast');
    Input.bindTouch(this.touch, $('#stick'), { bite: $('#b-bite'), sprint: $('#b-sprint'), use: $('#b-use') });
    $('#h-pause').onclick = () => Game.togglePause(); $('#h-guide').onclick = () => Guide.open(); $('#h-mute').onclick = () => { G.settings.sound = !G.settings.sound; saveSettings(); Audio_.apply(); this.syncMute(); };
    $('#t-start').onclick = () => Game.primary(); $('#t-how').onclick = () => Game.howTo();
    $('#slots').onclick = e => { const kb = e.target.closest('[data-kid]'); if (kb) { Fam.enter(kb.dataset.kid); return; } const d = e.target.closest('[data-del]'), g = e.target.closest('[data-slot]'), r = e.target.closest('[data-ren]');
      if (r) { const i = +r.dataset.ren; this.askName(i, v => { Slots.rename(i, v); this.renderSlots(); }, Slots.name(i)); return; }
      if (d) { const i = +d.dataset.del, nm = esc(Slots.name(i)), s = Slots.get(i); this.confirm(`Delete ${nm}&rsquo;s game?`, `${nm}: ${s ? Slots.line(s) : ''}. This cannot be undone.`, () => { Slots.del(i); Game.toTitle(true); }); } else if (g) Game.pickSlot(+g.dataset.slot); };
    $('#t-guide').onclick = () => Guide.open(); $('#t-set').onclick = () => this.openPause(true); $('#t-fam').onclick = () => Fam.open();
    Bus.on('key', k => { if (k === 'pause') { if (G.state === 'play') Game.togglePause(); else if (!$('#pause').classList.contains('hidden')) this.closePause(); } else if (k === 'mute') $('#h-mute').onclick(); else if (k === 'guide' && (G.state === 'play' || G.state === 'title')) Guide.open(); });
    Bus.on('inputmode', () => this.useLabel());
    window.addEventListener('resize', () => this.fitSlots());
    this.syncMute();
  },
  saved() { const s = $('#saved'); s.classList.remove('hidden', 'go'); void s.offsetWidth; s.classList.add('go'); },
  guideFlash() { const b = $('#h-guide'); b.classList.add('flash'); clearTimeout(this._gf); this._gf = setTimeout(() => b.classList.remove('flash'), 15000); },
  // the four players on the title screen
  renderSlots() { const last = Slots.last(); let h = '';
    // family kids first: their games are saved online (no Name or delete here: grown-ups manage kids in Brainblades)
    for (const k of Fam.kids()) { const s = Slots.get(k.key), nm = esc(Slots.clean(k.name, 1)), busy = Fam.wait && Fam.wait.key === k.key;
      h += `<div class="slot used kid${k.key === last ? ' last' : ''}"><button class="sl-go" data-kid="${esc(k.key)}"><b>${nm}</b><span>${busy ? 'Loading&hellip;' : s ? Slots.line(s) : 'Tap to start'}</span><small>online${s ? ' &middot; saved ' + Slots.when(s.t) : ''}</small></button></div>`; }
    for (let i = 1; i <= Slots.N; i++) { const s = Slots.get(i), nm = esc(Slots.name(i));
      h += s ? `<div class="slot used${i === last ? ' last' : ''}"><button class="sl-go" data-slot="${i}"><b>${nm}</b><span>${Slots.line(s)}</span><small>saved ${Slots.when(s.t)}</small></button><button class="sl-ren" data-ren="${i}" aria-label="Rename ${nm}">Name</button><button class="sl-del" data-del="${i}" aria-label="Delete ${nm}'s game">&#10005;</button></div>`
        : `<div class="slot empty"><button class="sl-go" data-slot="${i}"><b>Empty</b><span>Tap to start a new player</span></button></div>`; }
    $('#slots').innerHTML = h; const s = last ? Slots.get(last) : null;
    const fb = $('#t-fam'); fb.classList.toggle('hidden', !Fam.on()); fb.textContent = Fam.signedIn() ? 'Family' : 'Family sign-in';
    $('#t-start').innerHTML = s ? 'Continue as ' + esc(Slots.name(last)) : 'Begin';
    $('#t-note').classList.toggle('warn', Game.storageOk === false);
    $('#t-note').innerHTML = s ? `${Slots.line(s)}. It restarts that generation with points and discoveries kept.` : (Game.storageOk === false ? 'This browser is blocking storage: you can play, but the game cannot be saved here.' : 'Start as a five-centimetre swimmer in a Cambrian sea, 515 million years ago.'); this.fitSlots(); },
  // a big family can make the list taller than the screen: then it scrolls, below the logo
  fitSlots() { const sl = $('#slots'), t = $('#title'); if (!sl || !t || t.classList.contains('hidden')) return; sl.style.maxHeight = '';
    const over = $('#title .logo').getBoundingClientRect().bottom + 6 - $('#title .tmain').getBoundingClientRect().top;
    if (over > 0) sl.style.maxHeight = Math.max(104, sl.offsetHeight - over) + 'px'; },
  // in-page name entry (prompt() is blocked where this is hosted): works with a phone keyboard and with Enter
  // cur: the present name, when this is a rename rather than a new player
  askName(i, done, cur) { const p = $('#pause'), b = p.firstElementChild, ren = cur != null; p.classList.remove('hidden'); p.classList.add('nm');      // the sheet sits at the top, clear of a phone keyboard
    b.innerHTML = `<div class="cap">${ren ? 'Rename player' : 'New player'}</div><h2>${ren ? 'New name?' : 'Who is playing?'}</h2><p>${ren ? 'The game itself is not changed.' : 'Each player keeps their own animal, points and field guide.'}</p><input id="nm" type="text" maxlength="12" placeholder="${Slots.defName(i)}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="${ren ? 'done' : 'go'}" aria-label="Player name">
      <div class="center"><button class="btn go" id="nm-ok">${ren ? 'Save' : 'Start'}</button><button class="btn sec" id="nm-no">Cancel</button></div>`;
    if (ren) $('#nm').value = cur;
    const inp = $('#nm'), shut = () => { inp.blur(); p.classList.add('hidden'); p.classList.remove('nm'); }, go = () => { const v = Slots.clean(inp.value, i); shut(); done(v); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } else if (e.key === 'Escape') shut(); e.stopPropagation(); });
    $('#nm-ok').onclick = go; $('#nm-no').onclick = shut; try { inp.focus(); if (ren) inp.select(); } catch (e) { } },
  syncMute() { $('#h-mute').style.opacity = G.settings.sound ? 1 : 0.4; },
  show(id, on) { $('#' + id).classList.toggle('hidden', !on); },
  setPlayUI(on) { this.hud.classList.toggle('hidden', !on); this.touch.classList.toggle('hidden', !on); },
  toast(html, ms) { if (Tut.active && G.state === 'play') return Tut.hold(html, ms);      // one instruction at a time: other messages wait until the tutorial step is done
    this.toastNow(html, ms); },
  toastNow(html, ms) { const t = el('div', 'toast', html), w = el('div'); w.appendChild(t); this.toastEl.appendChild(w); while (this.toastEl.children.length > 3) this.toastEl.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => w.remove(), 650); }, ms || 3600); },
  hint(id, html, ms) { if (this.hintsShown[id]) return; this.hintsShown[id] = 1; setTimeout(() => { this.hintsShown[id] = 0; }, 14000); this.toast(html, ms || 4500); },
  goal(html) { if (this._goal === html) return; this._goal = html; this.goalEl.innerHTML = html; this.goalEl.classList.toggle('hidden', !html); },
  float(text, x, y, z, cls) { const v = UI._v || (UI._v = new THREE.Vector3()); v.set(x, y, z).project(World.cam); const f = el('div', 'float' + (cls ? ' ' + cls : ''), text); f.style.left = ((v.x * 0.5 + 0.5) * Gfx.w) + 'px'; f.style.top = ((-v.y * 0.5 + 0.5) * Gfx.h - 20) + 'px'; $('#floats').appendChild(f); setTimeout(() => f.remove(), cls ? 1600 : 1000); },
  flash(k) { const f = $('#flash'); f.style.transition = 'none'; f.style.opacity = Math.min(1, 0.35 + k * 2); requestAnimationFrame(() => { f.style.transition = 'opacity .6s'; f.style.opacity = 0; }); },
  useLabel() { const b = $('#b-use'); b.classList.toggle('kb', Input.mode !== 'touch'); b.innerHTML = Input.mode === 'touch' ? 'Lay<br>eggs' : 'Lay eggs &nbsp;<kbd>E</kbd>'; },
  // first sighting card
  sighted(sp) { const s = $('#sight'); s.innerHTML = `<div class="cap">New in the field guide</div><h3>${sp.name}</h3><i>${sp.sci || ''}</i>`; s.classList.remove('hidden'); s.onclick = () => Guide.open(sp.id); this.sightT = 4.5; },
  updateHUD(dt) {
    const p = Player, e = p.e, st = p.stats; if (!e) return;
    const W = (id, v) => { $(id).style.width = (clamp(v, 0, 1) * 100).toFixed(1) + '%'; };
    W('#h-hp', e.hp / e.maxHp); W('#h-en', p.energy); W('#h-gr', p.growth); W('#h-st', p.stamina);
    $('#h-hp').parentNode.classList.toggle('low', e.hp < e.maxHp * 0.3); $('#h-en').parentNode.classList.toggle('low', p.energy < 0.15);
    const showB = p.breath < 0.999 || p.inDead, showM = World.stage.mode !== 'sea' && st.landTime !== Infinity && st.landBL > 0;
    $('#h-brw').classList.toggle('hidden', !showB); $('#h-mow').classList.toggle('hidden', !showM); if (showB) { W('#h-br', p.breath); $('#h-brw').classList.toggle('low', p.breath < 0.3); } if (showM) { W('#h-mo', p.moist); $('#h-mow').classList.toggle('low', p.moist < 0.3); }
    const mp = $('#h-mp'); if (mp._v !== p.mp) { mp._v = p.mp; mp.textContent = p.mp; }
    $('#b-use').classList.toggle('hidden', !p.atSite); document.body.classList.toggle('use-on', !!p.atSite);
    if (this.sightT > 0) { this.sightT -= dt; if (this.sightT <= 0) $('#sight').classList.add('hidden'); }
    if (G.settings.fps) { const f = $('#fps'); f.classList.remove('hidden'); f.textContent = (1000 / Gfx.frameMs).toFixed(0) + ' fps  ' + Gfx.tierName + ' x' + Gfx.pr.toFixed(2) + '  dc ' + Gfx.renderer.info.render.calls + '  tri ' + (Gfx.renderer.info.render.triangles / 1000 | 0) + 'k  ents ' + Sim.ents.length; } else $('#fps').classList.add('hidden');
  },
  // edge markers: list of {x,z,cls,label,txt}
  markers(list) {
    const box = $('#marks'), v = UI._v || (UI._v = new THREE.Vector3()), W = Gfx.w, H = Gfx.h, pad = 30, cx = W / 2, cy = H / 2;
    const tr = Tut.active ? $('#tut').getBoundingClientRect() : null;      // edge pointers step out from under the tutorial panel: step 6 tells the player to follow one
    while (this.mk.length < list.length) { const m = el('div', 'mk', '<s></s><u></u><small></small>'); box.appendChild(m); this.mk.push(m); }
    for (let i = 0; i < this.mk.length; i++) { const m = this.mk[i], d = list[i]; if (!d) { m.style.display = 'none'; continue; }
      v.set(d.x, d.y || World.focus.y, d.z).project(World.cam); let sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H; const on = sx > pad && sx < W - pad && sy > pad + 40 && sy < H - pad;
      if (on && !d.always) { m.style.display = 'none'; continue; }
      m.style.display = 'flex'; m.className = 'mk ' + d.cls; let ang = 0;
      if (!on) { const dx = sx - cx, dy = sy - cy, k = Math.min((cx - pad) / Math.abs(dx || 1e-3), (cy - pad - 20) / Math.abs(dy || 1e-3)); sx = cx + dx * k; sy = cy + dy * k + 10; ang = Math.atan2(dx, -dy); m.firstChild.style.display = ''; } else m.firstChild.style.display = 'none';
      if (tr && tr.width && !on && sx > tr.left - 20 && sx < tr.right + 20 && sy > tr.top - 34 && sy < tr.bottom + 26) sy = tr.bottom + 26;
      m.style.left = sx + 'px'; m.style.top = sy + 'px'; m.firstChild.style.transform = 'rotate(' + ang + 'rad)'; m.children[1].textContent = d.txt || ''; m.children[2].textContent = d.label || ''; }
  },
  confirm(title, text, yes) { const p = $('#pause'), b = p.firstElementChild; p.classList.remove('hidden');
    b.innerHTML = `<h2>${title}</h2><p>${text}</p><div class="center"><button class="btn" id="c-yes">Yes</button><button class="btn sec" id="c-no">Cancel</button></div>`;
    $('#c-yes').onclick = () => { p.classList.add('hidden'); yes(); }; $('#c-no').onclick = () => { p.classList.add('hidden'); if (G.state === 'play' && G.paused) this.openPause(); }; },
  openPause(fromTitle) {
    const p = $('#pause'), b = p.firstElementChild; p.classList.remove('hidden'); const q = G.settings.quality;
    const seg = (id, opts, cur) => `<div class="seg" id="${id}">` + opts.map(o => `<button data-v="${o[0]}" class="${o[0] === cur ? 'on' : ''}">${o[1]}</button>`).join('') + '</div>';
    b.innerHTML = `<div class="cap">${fromTitle ? 'Settings' : Game.practice ? 'Paused &middot; practice, not saved' : 'Paused &middot; ' + esc(Game.pname) + '&rsquo;s game'}</div><h2>${fromTitle ? 'Settings' : Game.stage().name}</h2>
      ${fromTitle ? '' : `<p>${GRADES[Player.stats.grade].name} &middot; generation ${Game.gen} &middot; ${Game.stage().period}, about ${Game.ma()} million years ago</p>`}
      <div class="row"><span>Graphics quality<br><small class="cap" id="q-now"></small></span>${seg('s-q', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Med'], ['high', 'High']], q in TIERS ? q : 'auto')}</div>
      <div class="row"><span>Sound</span>${seg('s-s', [['1', 'On'], ['0', 'Off']], G.settings.sound ? '1' : '0')}</div>
      <div class="row"><span>Narration<br><small class="cap">voice and subtitles</small></span>${seg('s-n', [['1', 'On'], ['0', 'Off']], G.settings.narr ? '1' : '0')}</div>
      <div class="row"><span>Narration volume</span>${seg('s-nv', [['0.4', 'Low'], ['0.7', 'Mid'], ['1', 'High']], G.settings.narrVol <= 0.5 ? '0.4' : G.settings.narrVol < 0.9 ? '0.7' : '1')}</div>
      <div class="row"><span>Rings under animals<br><small class="cap"><b style="color:#5fe870">food</b> &middot; <b style="color:#cfd8dc">too tough</b> &middot; <b style="color:#ffb52e">bites back</b> &middot; <b style="color:#ff5a4a">hunter</b></small></span>${seg('s-m', [['1', 'On'], ['0', 'Off']], G.settings.marks ? '1' : '0')}</div>
      <div class="row"><span>Frame-rate readout</span>${seg('s-f', [['1', 'On'], ['0', 'Off']], G.settings.fps ? '1' : '0')}</div>
      ${!fromTitle && Tut.active ? '<div class="row"><span>Tutorial<br><small class="cap">you can replay it from the title: How to play</small></span><button class="btn sec" id="p-skip">Skip tutorial</button></div>' : ''}
      ${fromTitle ? '' : '<div class="row"><span>Save game<br><small class="cap" id="sv-note">saved automatically at every hatch</small></span><button class="btn sec" id="p-save">Save now</button></div>'}
      ${fromTitle ? '' : '<div class="row"><span>Controls</span><span style="text-align:right;font-size:12px;color:var(--dim)">Stick or WASD: steer' + (Player.stats && Player.stats.grade >= 1 ? ' &middot; Bite: Space' : '') + '<br>Sprint: Shift &middot; Lay eggs: E &middot; Guide: G</span></div>'}
      <div class="center"><button class="btn go" id="p-res">${fromTitle ? 'Done' : 'Resume'}</button>${fromTitle ? '' : '<br><button class="btn sec" id="p-guide">Field guide</button><button class="btn sec" id="p-quit">Quit to title</button>'}</div>`;
    const now = () => { $('#q-now').textContent = 'now: ' + Gfx.tierName; }; now();
    const bind = (id, fn) => { $('#' + id).onclick = e => { const v = e.target.dataset.v; if (v == null) return; for (const c of $('#' + id).children) c.classList.toggle('on', c === e.target); fn(v); }; };
    bind('s-q', v => { G.settings.quality = v; saveSettings(); Gfx.auto = v === 'auto'; if (v !== 'auto') { Gfx.scale = 1; Gfx.setTier(v); } else { Gfx.benchDone = false; Gfx.benchN = 0; Gfx.benchT = 0; Gfx.benchUp = false; } now(); });
    bind('s-s', v => { G.settings.sound = v === '1'; saveSettings(); Audio_.apply(); this.syncMute(); });
    bind('s-f', v => { G.settings.fps = v === '1'; saveSettings(); });
    bind('s-m', v => { G.settings.marks = v === '1'; saveSettings(); });
    bind('s-n', v => { G.settings.narr = v === '1'; saveSettings(); if (typeof Narr !== 'undefined') Narr.apply(); });
    bind('s-nv', v => { G.settings.narrVol = +v; saveSettings(); if (typeof Narr !== 'undefined') Narr.apply(); });
    if (!fromTitle) $('#p-save').onclick = () => { const ok = Game.save(true); $('#sv-note').innerHTML = Game.practice ? 'Practice is not saved.' : ok ? `<b style="color:var(--green)">Saved</b>: ${esc(Game.pname)}, generation ${Game.gen}, ${Game.stage().name}. Continue restarts this generation.` : '<b style="color:#e6907f">Not saved</b>: this browser is blocking storage.'; };
    $('#p-res').onclick = () => this.closePause(); if ($('#p-skip')) $('#p-skip').onclick = () => { const pr = Game.practice; Tut.finish(true); this.closePause(); if (pr) Game.toTitle(true); };
    if (!fromTitle) { $('#p-guide').onclick = () => { p.classList.add('hidden'); Guide.open(); }; $('#p-quit').onclick = () => { p.classList.add('hidden'); Game.toTitle(); }; }
  },
  closePause() { $('#pause').classList.add('hidden'); if (G.state === 'play') Game.setPaused(false); },
  card(html, cls, onDone, btn) { const c = $('#card'); c.className = 'screen ' + (cls || ''); c.innerHTML = html + (btn ? `<div><button class="btn go" id="card-go">${btn}</button></div>` : '');
    if (btn) $('#card-go').onclick = () => { c.classList.add('hidden'); onDone && onDone(); }; },
};
