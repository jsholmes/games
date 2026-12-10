// ---------- save slots: four named players on one browser. Everything a player owns lives in their slot; device settings stay shared ----------
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const Slots = {
  N: 4, legacy: 0,
  key(i) { return 'slot' + i; },
  get(i) { if (Fam.isKey(i)) return Fam.peek(i); let s = Store.get(this.key(i)); if (!s && this.legacy === i) { s = Store.get('save'); if (s) { s.name = s.name || this.defName(i); s.tut = 1; } } return s && s.v === 1 ? s : null; },
  defName(i) { return 'Player ' + i; },
  clean(name, i) { name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 12); return name || this.defName(i); },
  name(i) { if (Fam.isKey(i)) return Fam.name(i); const s = this.get(i); return s ? (s.name || this.defName(i)) : this.defName(i); },
  last() { const c = Store.get('cur'); if (Fam.isKey(c) && !Fam.kid(c)) { /* signed out: back to the device slots */ } else if (c && this.get(c)) return c; for (let i = 1; i <= this.N; i++) if (this.get(i)) return i; return 0; },
  firstEmpty() { for (let i = 1; i <= this.N; i++) if (!this.get(i)) return i; return 0; },
  // a new name for a player, whether or not theirs is the game in memory. A moved-in save is called Player 1 until someone renames it.
  rename(i, name) { const s = this.get(i); if (!s) return false; s.name = this.clean(name, i); const ok = Store.set(this.key(i), s); if (ok && this.legacy === i) { Store.del('save'); this.legacy = 0; } if (ok && Game.slot === i) Game.pname = s.name; return ok; },
  del(i) { Store.del(this.key(i)); if (this.legacy === i) { Store.del('save'); this.legacy = 0; } },
  // the single save from before slots existed moves into the first free slot, once; it is removed only after the copy reads back correctly.
  // If the copy cannot be written (storage full or read-only), the old save is left where it is and that slot reads through to it.
  migrate() { const old = Store.get('save'); if (!old || old.v !== 1) return 0; const i = this.firstEmpty(); if (!i) return 0;
    old.name = old.name || this.defName(i); old.tut = 1; if (Store.set(this.key(i), old)) { Store.del('save'); Store.set('cur', i); return i; } this.legacy = i; return 0; },
  when(t) { if (!t) return ''; const d = new Date(t), n = new Date(), hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    return d.toDateString() === n.toDateString() ? 'today ' + hm : d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' ' + hm; },
  line(s) { return `${GRADES[gradeOf(s.genome)].short} · generation ${s.gen} · ${STAGES[Math.min(s.stageIdx, STAGES.length - 1)].name}`; },
};
