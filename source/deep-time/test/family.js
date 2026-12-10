// Family players: kids from the family account show on the title above the four device slots, their games are saved
// online, and a device slot with the same name moves over the first time. Uses a pretend Supabase and Brainblades server.
//   node test/family.js
const { chromium } = require('playwright'); const { launch } = require('./lib');
const SUPA = 'https://ewyrannakvccsvuuvtpy.supabase.co', API = 'https://brainblades-api.prue-starfield-cloudflare.workers.dev';
const KIT = '11111111-1111-4111-8111-111111111111', ADDIE = '22222222-2222-4222-8222-222222222222';
let fails = 0; const ok = (c, m, x) => { console.log((c ? '  ok   ' : '  FAIL ') + m + (x !== undefined && !c ? '  ' + JSON.stringify(x) : '')); if (!c) fails++; };
const cloud = { saves: {}, slow: false };
const routes = async ctx => {
  await ctx.route(SUPA + '/**', r => { const u = new URL(r.request().url()), json = (s, o) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (u.pathname === '/auth/v1/token') return json(200, { access_token: 'tok', refresh_token: 'ref', expires_in: 3600 });
    if (u.pathname === '/rest/v1/rpc/get_my_family') return json(200, [{ role: 'parent', member_player_profile_id: null, profiles: [{ player_profile_id: KIT, display_name: 'Kit' }, { player_profile_id: ADDIE, display_name: 'Addie' }] }]);
    return json(404, {}); });
  await ctx.route(API + '/**', async r => { if (cloud.down) return r.abort(); const q = r.request(), m = new URL(q.url()).pathname.match(/learners\/([^/]+)\/games\/([^/]+)\/state$/), k = m[1] + '/' + m[2];
    const json = (s, o) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (q.method() === 'GET') { while (cloud.slow) await new Promise(res => setTimeout(res, 50)); const c = cloud.saves[k] || { revision: 0, state: null }; return json(200, { revision: c.revision, state: c.state }); }
    const b = q.postDataJSON(), c = cloud.saves[k] || { revision: 0 }; if (b.expectedRevision !== c.revision) return json(409, {});
    cloud.saves[k] = { revision: c.revision + 1, state: b.state }; return json(200, { revision: c.revision + 1, state: b.state }); });
};
const seed = extra => { const d = Object.assign({ 'family.session': JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_at: 4e9 }),
  'family.kids': JSON.stringify([{ key: 'kid:' + KIT, id: KIT, name: 'Kit' }, { key: 'kid:' + ADDIE, id: ADDIE, name: 'Addie' }]) }, extra || {});
  return new Function(`if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); const d = ${JSON.stringify(d)}; for (const k in d) localStorage.setItem(k, d[k]); }`); };
const rows = T => T.ev(() => [...document.querySelectorAll('#slots .slot')].map(r => r.textContent.replace(/\s+/g, ' ').trim().slice(0, 70)));
const until = async (T, fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 5000)) { if (await T.ev(fn)) return true; await T.page.waitForTimeout(60); } return false; };
const st = T => T.ev(() => { const g = __game; return { state: g.G.state, slot: g.Game.slot, name: g.Game.pname, mp: g.Player.mp, gen: g.Game.gen, player: Family.player() && Family.player().name }; });
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-gpu-vsync'] });
  console.log('A. one device: kids on the title, a same-name slot moves over, a new kid, back to a device slot');
  let T = await launch({ browser, routes, init: seed(), quiet: true }); await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  await T.ev(() => { const g = __game; g.Game.startSlot(1, 'Kit'); g.grant(77); g.Game.save(); g.Game.toTitle(); }); await T.frames(2);
  let r = await rows(T); console.log('    title rows: ' + JSON.stringify(r));
  ok(/^Kit.*online$/.test(r[0]) && /^Addie.*online$/.test(r[1]) && /^KitChordate.*Name/.test(r[2]) && r.length === 6, 'two family kids first, then the four device slots', r);
  ok(await T.ev(() => document.getElementById('t-fam').textContent === 'Family' && !document.getElementById('t-fam').classList.contains('hidden')), 'a Family button sits with the other title buttons');
  await T.shot('family_title_1280x720');
  await T.page.click(`#slots [data-kid="kid:${KIT}"]`); ok(await until(T, () => __game.G.state === 'card'), 'tapping Kit starts their game');
  let s = await st(T); ok(s.slot === 'kid:' + KIT && s.name === 'Kit' && s.mp === 77 && s.player === 'Kit', "Kit's device game moved over to Kit (family)", s);
  const rec = await T.ev(k => JSON.parse(localStorage.getItem('family.save.' + k + '.deep-time')), 'kid:' + KIT);
  ok(rec && rec.savedAt === 0, 'the moved-over game stays a fallback until Kit plays on', rec && rec.savedAt);
  await T.ev(() => { __game.grant(5); __game.Game.save(); }); await T.page.waitForTimeout(2300);
  const kc = cloud.saves[KIT + '/deep-time']; ok(kc && kc.state.data.mp === 82 && kc.state.savedAt > 0, "Kit's game went online", kc && kc.state.data.mp);
  ok(await T.ev(() => __game.Slots.get(1).mp === 77), 'the device slot is left as it was');
  await T.ev(() => __game.Game.toTitle()); await T.frames(2);
  await T.page.click(`#slots [data-kid="kid:${ADDIE}"]`); ok(await until(T, () => __game.G.state === 'card'), 'tapping Addie starts a game');
  s = await st(T); ok(s.slot === 'kid:' + ADDIE && s.name === 'Addie' && s.mp === 0 && s.gen === 1, 'Addie starts fresh with her own name', s);
  // switching kids in the family picker while playing saves the one leaving under their own name
  await T.ev(() => { document.getElementById('card-go') && document.getElementById('card-go').click(); __game.grant(9); });
  await T.ev(k => Family.choose(k), 'kid:' + KIT); ok(await until(T, () => __game.G.state === 'card' && __game.Game.slot.indexOf('1111') > 0), 'picking Kit in the family picker goes to Kit');
  s = await st(T); const ad = await T.ev(k => Family.peek('deep-time', k).mp, 'kid:' + ADDIE);
  ok(s.mp >= 82 && s.mp < 90 && ad === 9, "each kid keeps their own game when switching", { kit: s.mp, addie: ad });
  await T.ev(() => __game.Game.toTitle()); await T.frames(2);
  await T.page.click('#slots [data-slot="1"]'); await T.frames(2); s = await st(T);
  ok(s.slot === 1 && s.mp === 77 && s.player === 'Just play', 'a device slot still plays, and the family player goes to Just play', s);
  // slow connection: a device slot picked while a kid is loading stays
  await T.ev(() => __game.Game.toTitle()); await T.frames(2); cloud.slow = true;
  await T.page.click(`#slots [data-kid="kid:${KIT}"]`); await T.frames(2); r = await rows(T); ok(/Loading/.test(r[0]), 'a kid loading says so', r[0]);
  await T.page.click('#slots [data-slot="1"]'); await T.frames(2); cloud.slow = false; await T.page.waitForTimeout(800); s = await st(T);
  ok(s.slot === 1 && s.mp === 77, 'a device slot picked while a kid loads is kept, and the late load is ignored', s);
  await T.ev(() => __game.Game.toTitle()); await T.frames(2);
  ok(T.errors.length === 0, 'no errors on device A', T.errors);

  console.log('B. a second device (phone) with only the sign-in, last played as Kit');
  const P = await launch({ browser, routes, w: 390, h: 844, touch: true, init: seed({ 'family.player': JSON.stringify({ key: 'kid:' + KIT, id: KIT, name: 'Kit' }) }), quiet: true });
  await P.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  ok(await until(P, () => /Continue as Kit/.test(document.getElementById('t-start').textContent) && /generation/.test(document.querySelector('#slots .slot').textContent)), 'the title offers Continue as Kit once the online save arrives');
  await P.shot('family_title_390x844');
  await P.page.click('#t-start'); ok(await until(P, () => __game.G.state === 'card'), 'Continue starts Kit');
  s = await st(P); const kOnline = cloud.saves[KIT + '/deep-time'].state.data.mp; ok(s.slot === 'kid:' + KIT && s.mp === kOnline && s.mp >= 82, "Kit's online game is here", { s, kOnline });
  ok(P.errors.length === 0, 'no errors on device B', P.errors);

  console.log('D. offline: a slot moved over for a kid stays a fallback after a reload, until the kid plays on');
  cloud.down = true;
  const D = await launch({ browser, routes, init: seed(), quiet: true }); await D.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  await D.ev(() => { const g = __game; g.Game.startSlot(2, 'Addie'); g.grant(30); g.Game.save(); g.Game.toTitle(); }); await D.frames(2);
  await D.page.click(`#slots [data-kid="kid:${ADDIE}"]`); ok(await until(D, () => __game.G.state === 'card'), 'tapping Addie offline starts her moved-over game');
  const fbRec = () => D.ev(k => JSON.parse(localStorage.getItem('family.save.' + k + '.deep-time')), 'kid:' + ADDIE);
  ok((await fbRec()).savedAt === 0, 'it starts as a fallback');
  await D.page.reload(); await D.page.waitForFunction('window.__booted', null, { timeout: 60000 }); await D.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  await D.page.click(`#slots [data-kid="kid:${ADDIE}"]`); ok(await until(D, () => __game.G.state === 'card'), 'after a reload, tapping Addie opens it again');
  s = await st(D); ok(s.slot === 'kid:' + ADDIE && s.mp === 30, 'the moved-over game is the one that opens', s);
  await D.ev(() => __game.Game.save()); let fr = await fbRec();
  ok(fr.savedAt === 0, 'saving with no new progress keeps it a fallback, so it cannot beat her online game', fr.savedAt);
  await D.ev(() => { __game.grant(1); __game.Game.save(); }); fr = await fbRec();
  ok(fr.savedAt > 0 && fr.data.mp === 31, 'real progress makes it count', fr.savedAt);
  const dErr = D.errors.filter(e => !/Failed to load resource/.test(e)); ok(dErr.length === 0, 'no errors on device D (besides the made-up lost connection)', dErr);
  cloud.down = false;

  console.log('E. the name form, signing out in the picker, and a big family on small screens');
  cloud.slow = true; await T.page.click(`#slots [data-kid="kid:${KIT}"]`); await T.frames(2);
  await T.ev(() => { __game.Slots.del(4); window.__dtTest = false; __game.Game.pickSlot(4); }); cloud.slow = false; await T.page.waitForTimeout(800);
  s = await st(T); ok(s.state === 'title' && !(await T.ev(() => document.getElementById('pause').classList.contains('hidden'))), 'a kid still loading does not open behind the new-player name form', s);
  await T.page.click('#nm-no'); await T.ev(() => { window.__dtTest = true; }); await T.frames(2); s = await st(T);
  ok(s.state === 'title', 'cancelling the name form leaves the title', s);
  await T.ev(() => Family.showPicker()); await T.page.click('.fam-wrap >> text=Grown-up: sign out'); await T.frames(2);
  await T.page.click('.fam-wrap >> text=Close'); await T.frames(2);
  r = await rows(T); ok(r.length === 4 && !(await T.page.$('#slots [data-kid]')), 'signing out in the picker, then closing it, clears the kid rows', r);
  ok(await T.ev(() => document.getElementById('t-fam').textContent === 'Family sign-in'), 'and the Family button offers sign-in again');
  const many = [['Kit', KIT], ['Addie', ADDIE], ['Mo', '33333333-3333-4333-8333-333333333333'], ['Bea', '44444444-4444-4444-8444-444444444444'], ['Zed', '55555555-5555-4555-8555-555555555555']]
    .map(([n, id]) => ({ key: 'kid:' + id, id, name: n }));
  for (const [w, h, nm] of [[375, 667, 'family_many_375x667'], [390, 844, 'family_many_390x844'], [844, 390, 'family_many_844x390'], [1280, 720, 'family_many_1280x720']]) {
    const M = await launch({ browser, routes, w, h, touch: w < 900, init: seed({ 'family.kids': JSON.stringify(many) }), quiet: true });
    await M.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); }); await M.frames(3);
    const g = await M.ev(() => { const sl = document.getElementById('slots').getBoundingClientRect(), lg = document.querySelector('#title .logo').getBoundingClientRect(), st = document.getElementById('t-start').getBoundingClientRect(), tr = document.querySelector('#title .trow').getBoundingClientRect();
      return { slTop: Math.round(sl.top), logoBottom: Math.round(lg.bottom), startTop: Math.round(st.top), rowBottom: Math.round(tr.bottom), h: innerHeight, scrolls: document.getElementById('slots').scrollHeight > document.getElementById('slots').clientHeight + 2 }; });
    ok(g.startTop >= g.logoBottom && g.rowBottom <= g.h, `${w}x${h}: with five kids, Begin and the buttons stay on screen below the logo`, g);
    await M.shot(nm); await M.ctx.close();
  }

  console.log('C. signed out: only the device slots');
  await T.ev(() => { localStorage.removeItem('family.session'); localStorage.removeItem('family.kids'); __game.UI.renderSlots(); });
  r = await rows(T); ok(r.length === 4 && /^KitChordate/.test(r[0]), 'four device slots, no kids', r);
  ok(await T.ev(() => document.getElementById('t-fam').textContent === 'Family sign-in'), 'the Family button offers sign-in');
  await browser.close();
  console.log(fails ? 'FAMILY: ' + fails + ' FAILED' : 'FAMILY: all checks pass'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
