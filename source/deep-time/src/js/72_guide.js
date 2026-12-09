// ---------- field guide: fills in as you study each animal (seen, watched, tasted), with a turnable model ----------
const Guide = {
  isOpen: false, sel: null, order: null,
  list() { if (this.order) return this.order; const o = []; const first = {}; STAGES.forEach((s, i) => s.spawns.forEach(d => { if (first[d.sp] == null) first[d.sp] = i; })); first.pikaia = 0;
    for (const id in SPECIES) if (!SPECIES[id].hidden && first[id] != null) o.push({ id, st: first[id] }); o.sort((a, b) => a.st - b.st); return this.order = o; },
  known(id) { return !!Sim.seen[id] || id === 'pikaia'; },
  lv(id) { return id === 'pikaia' ? 7 : (Sim.seen[id] | 0); },
  open(id) {
    if (G.state === 'play' && !G.paused) Game.setPaused(true); $('#pause').classList.add('hidden'); $('#h-guide').classList.remove('flash'); $('#hud').classList.add('hidden'); $('#touch').classList.add('hidden');
    if (!id && Study.last && G.time - Study.lastT < 90) id = Study.last;       // open on what was just learned
    this.isOpen = true; const g = $('#guide'); g.classList.remove('hidden'); const L = this.list(), n = L.filter(e => this.known(e.id)).length;
    let h = `<div class="box"><div class="gh"><div><div class="cap">Field guide &middot; ${n} of ${L.length} met</div><h2>Life of the Paleozoic</h2></div><button class="btn sec" id="g-x">Close</button></div><div class="gb"><div class="gl">`; let st = -1;
    for (const e of L) { if (e.st !== st) { st = e.st; h += `<div class="cap">${STAGES[st].period}</div>`; } const k = this.known(e.id), lv = this.lv(e.id);
      h += `<button data-id="${e.id}" class="${k ? '' : 'un'}">${k ? SPECIES[e.id].name + `<span class="lv">${'●'.repeat(1 + ((lv & 2) ? 1 : 0) + ((lv & 4) ? 1 : 0))}${'○'.repeat(2 - ((lv & 2) ? 1 : 0) - ((lv & 4) ? 1 : 0))}</span>` : 'Not yet met'}</button>`; }
    h += '</div><div class="gd"><div id="guide-view"></div><div class="gt" id="g-text"></div></div></div></div>'; g.innerHTML = h;
    $('#g-x').onclick = () => this.close(); g.querySelector('.gl').onclick = ev => { const b = ev.target.closest('button'); if (b && this.known(b.dataset.id)) this.select(b.dataset.id); };
    Preview.bind($('#guide-view')); Preview.view = 'three'; Preview.spin = true;
    this.select(id && this.known(id) ? id : (this.sel && this.known(this.sel) ? this.sel : 'pikaia'));
    const on = g.querySelector('.gl button.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'center' });
  },
  // the learned tip comes first so it is never pushed off a small screen; the rest scrolls
  select(id) { this.sel = id; const sp = SPECIES[id], lv = this.lv(id); for (const b of document.querySelectorAll('#guide .gl button')) b.classList.toggle('on', b.dataset.id === id);
    let h = (lv & 4) ? `<div class="tipb"><span class="cap">How to deal with it</span>${id === 'pikaia' ? 'This is where your own lineage begins.' : Study.tip(sp)}</div>` : '';
    h += `<h3>${sp.name}</h3><i>${sp.sci || ''}</i><p><b>${sp.guide.size}</b> &middot; ${sp.guide.when}</p><p>${Study.firstFact(sp)}</p>`;
    h += (lv & 2) ? `<p>${id === 'pikaia' ? '' : Study.habit(sp) + ' '}${Study.restFact(sp)}</p>` : '<div class="todo">Habits: stay near one for a few seconds to learn how it lives.</div>';
    if (!(lv & 4)) h += '<div class="todo">Tip: the first bite, yours or its, teaches how to deal with it.</div>';
    const t = $('#g-text'); t.innerHTML = h; t.scrollTop = 0;
    Preview.begin(sp.medium === 'land' || sp.medium === 'air'); Preview.set(Creatures.model(sp), false); Preview.land = sp.medium === 'land'; },
  close() { this.isOpen = false; $('#guide').classList.add('hidden'); $('#guide').innerHTML = ''; if (Preview.mesh) { Creatures.dispose(Preview.mesh, false); Preview.mesh = null; } Preview.end(); if (G.state === 'play') { UI.setPlayUI(true); UI.openPause(); } },
  render(dt) { const v = $('#guide-view'); if (v) Preview.render(v, dt); },
};
