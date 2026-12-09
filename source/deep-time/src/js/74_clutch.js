// ---------- variation and selection: each clutch hatches three siblings that differ a little; you choose which one carries the line ----------
const Clutch = {
  sibs: [], open_: false, sel: 0,
  WORDS: { size: ['longer', 'shorter'], girth: ['stockier', 'slimmer'], tail: ['bigger tail fin', 'smaller tail fin'], metab: ['livelier', 'calmer'], eyes: ['bigger eyes', 'smaller eyes'], fins: ['bigger fins', 'smaller fins'], jaw: ['bigger jaws', 'smaller jaws'], armour: ['thicker armour', 'thinner armour'] },
  // small, free differences in one or two traits: the raw material selection works on
  make(parent) {
    const ids = SLIDERS.filter(s => sliderUnlocked(parent, s)).map(s => s.id), out = [], firsts = {};
    for (let k = 0; k < 3; k++) { const g = cloneGenome(parent), notes = [], used = {}; let tries = 0;
      const vary = (dir) => { for (let t = 0; t < 12; t++) { const id = ids[Math.floor(Math.random() * ids.length)], s = SLD[id], v = g.s[id] + dir; if (used[id] || v < s.min || v > s.max) continue; if (!notes.length && firsts[id + dir] && tries++ < 8) continue; used[id] = 1; g.s[id] = v; if (!notes.length) firsts[id + dir] = 1;
          notes.push(this.WORDS[id][dir > 0 ? 0 : 1].replace('fins', gradeOf(g) >= 6 ? 'limbs' : 'fins')); return; } };
      vary(1); if (Math.random() < 0.75) vary(-1);
      out.push({ g, notes }); }
    return out;
  },
  open() {
    const parent = Player.genome; this.sibs = this.make(parent); this.open_ = true; this.sel = 0; const A = displayStats(parent), pl = computeStats(parent).len;
    Preview.begin(gradeOf(parent) >= 6); Preview.view = 'three'; Preview.spin = true; Preview.setSibs(this.sibs.map(s => ({ g: s.g, scale: computeStats(s.g).len / pl })));
    const res = Game.predResult(); const c = $('#clutch'); c.classList.remove('hidden');
    let h = `<div class="chead"><div class="cap">Generation ${Game.gen} has bred</div><h2>Your clutch has hatched</h2><p>No two offspring are quite alike. Those that survive to breed pass their differences on: that is natural selection. Choose which sibling carries your line.</p>${res}</div><div class="sibs">`;
    this.sibs.forEach((s, i) => { const B = displayStats(s.g); let d = '';
      for (const [key, label, fmt, hib] of STAT_ROWS) { const dv = B[key] - A[key]; if (Math.abs(dv) < 1e-6) continue; const good = (dv > 0) === !!hib; d += `<span class="${good ? 'up' : 'dn'}">${label} ${dv > 0 ? '▲' : '▼'}</span>`; }
      h += `<button class="sib" data-i="${i}"><div class="sv" id="sib-v${i}"></div><div class="si"><b><kbd>${i + 1}</kbd> ${s.notes.map((n, j) => j ? n : n[0].toUpperCase() + n.slice(1)).join(', ')}</b><div class="sd">${d || 'Much like the parent'}</div><span class="pick">Choose</span></div></button>`; });
    c.innerHTML = h + '</div>';
    // the tap that laid the eggs must not also choose a sibling: on a phone the lift of that finger arrives as a click on whatever is now underneath it
    this.t0 = performance.now(); c.querySelector('.sibs').onclick = e => { if (performance.now() - this.t0 < 600) return; const b = e.target.closest('.sib'); if (b) this.pick(+b.dataset.i); };
    Narr.say('clutch_first');
  },
  pick(i) { const s = this.sibs[i]; if (!s || !this.open_) return; this.open_ = false; Player.genome = cloneGenome(s.g); Game.sibDone = true; $('#clutch').classList.add('hidden'); $('#clutch').innerHTML = ''; Preview.clearSibs(); Audio_.play('tick');
    G.state = 'evo'; Game.save(); Evo.open(); },
  render(dt) { for (let i = 0; i < this.sibs.length; i++) { const v = $('#sib-v' + i); if (v) Preview.renderSib(i, v, dt); } },
  key(code) { if (!this.open_) return false; const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(code); if (i >= 0) this.pick(i); return true; },
};
