// ---------- study: what each animal is to you right now, and a field guide that fills in as you pay attention ----------
// Sim.seen[id] is a bit mask: 1 seen, 2 watched (habits), 4 tasted (a tip for dealing with it).
const Study = {
  WATCH: 4, w: {}, cur: null, last: null, lastT: -99, legend: false,
  // 0 food, 1 too tough for this mouth, 2 bites back or hurts to touch, 3 hunts you. Follows the same rules the game uses.
  classOf(o) {
    const pl = Sim.player, st = Player.stats, sp = o.sp; if (!pl || !st) return 1;
    if ((sp.hunts && Sim.dangerous(o, pl)) || (o.state === 'chase' && o.target === pl) || o.state === 'lunge') return 3;
    const hurts = sp.biteK > 0 || sp.spiny || sp.sting || sp.ai === 'bulk';
    if (Player.wouldEat(o)) { const whole = o.len <= st.gape * st.len && (st.grade >= 2 || sp.soft); return (whole && !sp.sting) || !hurts ? 0 : 2; }
    return hurts ? 2 : 1;
  },
  level(id) { return Sim.seen[id] | 0; },
  surf() { if (!this._surf) { this._surf = {}; STAGES.forEach(s => { if (s.mode !== 'sea') s.spawns.forEach(d => this._surf[d.sp] = 1); }); } return this._surf; },
  firstFact(sp) { const t = sp.guide.text, i = t.indexOf('. '); return i < 0 ? t : t.slice(0, i + 1); },
  restFact(sp) { const t = sp.guide.text, i = t.indexOf('. '); return i < 0 ? '' : t.slice(i + 2); },
  habit(sp) {
    const a = sp.ai;
    if (a === 'drift') return 'It drifts with the water and chases nothing.';
    if (a === 'ambush') return 'It stays hidden in one spot and waits for a meal to come within reach.';
    if (a === 'aerial') return 'It patrols on the wing and dives on animals caught in the open.';
    if (a === 'bulk') return 'It ploughs through the litter feeding on plants. It does not hunt.';
    if (a === 'guard') return 'It keeps to a home patch and drives off anything that comes too close.';
    if (a === 'hunt') return sp.apex ? 'The top hunter here. It patrols its own stretch, chases, then rests.' : 'An active hunter. It patrols, chases smaller animals, then rests.';
    if (a === 'school') return 'It keeps to a shoal, and the whole shoal flees together.';
    if (sp.enroll) return 'It feeds along the bottom and rolls into an armoured ball when threatened.';
    if (a === 'flee') return 'Wary and quick: it darts away from anything large.';
    return 'It feeds slowly and keeps to a small home range.';
  },
  // a play tip built from the animal's real numbers, so it is always true to the rules of this game
  tip(sp) {
    const p = [], lo = sp.hunts ? fmtLen(sp.hunts[0] * sp.len) : '', hi = sp.hunts ? fmtLen(sp.hunts[1] * sp.len) : '';
    if (sp.hunts) {
      if (sp.ai === 'ambush') p.push(`It lunges when an animal ${lo} to ${hi} long passes within about ${fmtLen(sp.sight * sp.len)} of it. Give it a wide berth, or outgrow it.`);
      else if (sp.ai === 'guard') p.push(`It attacks animals ${lo} to ${hi} long that enter its patch, but it will not follow far. Back away and it loses interest.`);
      else if (sp.ai === 'aerial') p.push(`It swoops on animals ${lo} to ${hi} long caught in the open. It cannot strike you in water: wade into a pool until it climbs away.`);
      else p.push(`It hunts animals ${lo} to ${hi} long. It chases for about ${sp.chase || 4} seconds, and after a chase or two bites it rests for several seconds: the moment to slip past.`);
      if (sp.turnK && sp.turnK < 0.8) p.push('It turns slowly. Dodge sideways rather than fleeing in a straight line.');
      if (this.surf()[sp.id] && sp.medium === 'water') p.push('It cannot leave the water.'); else if (sp.medium === 'land') p.push('It cannot swim: water is safe from it.');
    } else if (sp.ai === 'bulk') p.push('It never hunts, but it tramples whatever it walks into. Stay beside or behind it.');
    else if (sp.sting) p.push('Only touching it stings. Your bite reaches further than your body, so do not bump into it.');
    if (sp.enroll) p.push('When it rolls up, its armour is a third stronger. Wait for it to unroll before you bite.');
    if (sp.armour >= 0.3) p.push(`Its armour turns about ${Math.round(sp.armour * 100)}% of an ordinary bite. Crushing tooth plates get through three-quarters of that; shearing teeth get no help.`);
    if (sp.spiny) p.push('Biting it pricks you unless your own armour is 30% or more. Swallowed whole, the spines do nothing.');
    if (sp.soft && !sp.hunts && !sp.sting) p.push('Soft-bodied: even a jawless mouth sucks it in whole once it is under a third of your length.');
    if ((sp.ai === 'flee' || sp.ai === 'school' || sp.ai === 'graze') && !sp.enroll && sp.spd > 1.5) p.push('It bolts sooner if you sprint at it. Drift close, then bite.');
    return p.join(' ') || 'Harmless and slow. Eat it if your mouth is big enough.';
  },
  gain(sp, bit, o) {
    if (!sp || !SPECIES[sp.id] || sp.hidden) return false; const cur = Sim.seen[sp.id] | 0; if (cur & bit) return false;
    Sim.seen[sp.id] = cur | bit | 1; if (bit === 1) return true;
    const r = 2 + Game.stageIdx; Player.mp += r; G.stats.earned = (G.stats.earned || 0) + r; this.last = sp.id; this.lastT = G.time; Audio_.play('sight');
    if (o) UI.float((bit === 2 ? 'Habits learned +' : 'Tip learned +') + r, o.x, o.y, o.z, 'st');
    if (bit === 4) UI.toast(`<em>${sp.name}:</em> ${this.tip(sp)}`, 9000); else UI.toast(`<em>${sp.name}</em> habits added to the field guide.`, 2600);
    UI.guideFlash(); if (bit === 2) Narr.say('study_first'); return true;
  },
  update(dt) {
    const pl = Sim.player; if (!pl || !pl.alive) return; const near = World.viewLen * 4.2; let best = null, bd = 1e9;
    for (const o of Sim.ents) { if (o.isPlayer || !o.alive) continue; const id = o.sp.id, lv = Sim.seen[id] | 0; if (!(lv & 1) || (lv & 2)) continue; const d = hyp(o.x - pl.x, o.z - pl.z); if (d < near && d < bd) { bd = d; best = o; } }
    if (best) { const id = best.sp.id; this.w[id] = (this.w[id] || 0) + dt; this.cur = best; if (this.w[id] >= this.WATCH) { this.gain(best.sp, 2, best); this.cur = null; } } else this.cur = null;
    const el2 = $('#watch'); if (el2) { if (this.cur) { el2.classList.remove('hidden'); el2.firstChild.textContent = 'Watching ' + this.cur.sp.name; el2.lastChild.firstChild.style.width = Math.min(100, this.w[this.cur.sp.id] / this.WATCH * 100) + '%'; } else el2.classList.add('hidden'); }
  },
};
