// ---------- family players: kids from the family's Brainblades account (family/family.js, inlined by build.js) ----------
// Once a grown-up signs in on this device, each kid shows on the title above the four device slots. A kid's game is saved
// on this device at once and online in the background, so it follows them to other devices. Device slots are untouched.
const FAM_ID = 'deep-time';
const Fam = {
  wait: null,     // the kid whose online save is loading
  self: false,    // true while the game itself picks the family player, so its own change is not handled twice
  old: null,      // a device slot brought over for a kid: stays a fallback (loses to any online save) until they play on
  stale: false,   // a newer save from another device replaced this kid's here: don't save over it, pick it up at the title
  on() { try { return !!(window.Family && Family.config.supabaseAnonKey); } catch (e) { return false; } },
  signedIn() { try { return this.on() && Family.signedIn(); } catch (e) { return false; } },
  kids() { try { return this.on() ? Family.kids() : []; } catch (e) { return []; } },
  isKey(k) { return typeof k === 'string' && k.indexOf('kid:') === 0; },
  kid(key) { return this.kids().find(k => k.key === key) || null; },
  peek(key) { try { const d = Family.peek(FAM_ID, key); return d && d.v === 1 ? d : null; } catch (e) { return null; } },
  name(key) { const k = this.kid(key), s = this.peek(key); return Slots.clean(k ? k.name : s && s.name, 1); },
  pick(key) { this.self = true; try { Family.choose(key); } catch (e) { } this.self = false; },
  // a device slot (or nobody) is playing now: forget the family player and any kid still loading
  drop() { this.wait = null; this.old = null; this.stale = false; let p = null; try { p = this.on() && Family.player(); } catch (e) { } if (p && !p.guest) this.pick('guest'); },
  sig(sv) { const c = Object.assign({}, sv); delete c.t; return JSON.stringify(c); },
  save(key, data) {
    if (this.stale) return true;
    if (this.old != null && this.sig(data) !== this.old) this.old = null;
    try { return Family.save(FAM_ID, data, { player: key, fallback: this.old != null }) !== false; } catch (e) { return false; }
  },
  // load a kid's game (online first), then start it. The first time, a device slot with the kid's name moves over.
  enter(key) {
    const k = this.kid(key); if (!k || (this.wait && this.wait.key === key)) return;
    this.pick(key); this.wait = k; UI.renderSlots();
    const done = d => {
      if (this.wait !== k) return; this.wait = null; this.stale = false; this.old = null;
      let sv = d && d.v === 1 ? d : null;
      if (!sv) { const want = Slots.clean(k.name, 1).toLowerCase();
        for (let i = 1; i <= Slots.N && !sv; i++) { const s = Slots.get(i); if (s && Slots.clean(s.name, i).toLowerCase() === want) sv = JSON.parse(JSON.stringify(s)); }
        if (sv) { sv.name = Slots.clean(k.name, 1); this.old = this.sig(sv); try { Family.save(FAM_ID, sv, { player: key, fallback: true }); } catch (e) { } } }
      // a slot brought over earlier (maybe offline, before a reload) is still only a fallback until the kid plays on
      else { try { if (Family.isFallback(FAM_ID, key)) this.old = this.sig(sv); } catch (e) { } }
      if (G.state !== 'title') return;
      Game.startSlot(key, k.name);
    };
    try { Family.load(FAM_ID).then(done, () => done(null)); } catch (e) { done(null); }
  },
  // the family's own picker (sign in, sign out, switch)
  picked(p) {
    if (this.self || !p) return;
    if (G.state !== 'title') Game.toTitle();
    if (p.guest) { this.wait = null; this.old = null; this.stale = false; if (Fam.isKey(Store.get('cur'))) Store.del('cur'); UI.renderSlots(); }
    else this.enter(p.key);
  },
  open() { if (!this.on()) return; try { if (Family.player()) Family.showPicker(); else Family.whenPlayer().then(p => this.picked(p)); } catch (e) { } },
  replaced(e) {
    if (!e || e.gameId !== FAM_ID || e.key !== Game.slot) return;
    if (G.state === 'title') { UI.renderSlots(); return; }
    if (!this.stale) { this.stale = true; UI.toast(esc(Game.pname) + ' played on another device. Go back to the title to pick up that newer game.', 7000); }
  },
  init() {
    if (!this.on()) return;
    try {
      Family.hideBadge(); Family.onPlayerChange(p => this.picked(p)); Family.onSaveReplaced(e => this.replaced(e));
      // signing in or out in the picker changes the kid rows even when nobody new is picked
      if (Family.onPickerClose) Family.onPickerClose(() => { if (G.state === 'title') UI.renderSlots(); });
      // a kid played last on this device: their online save is fetched behind the title
      const p = Family.signedIn() && Family.player();
      if (p && !p.guest && this.kid(p.key)) { Store.set('cur', p.key); Family.load(FAM_ID).then(() => { if (G.state === 'title') UI.renderSlots(); }, () => { }); }
    } catch (e) { }
  },
};
