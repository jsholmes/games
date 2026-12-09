// round three: save slots. Two players stay independent across a reload; the old single save migrates into slot 1; delete; storage blocked.
const { chromium } = require('playwright'); const { launch } = require('./lib'); const path = require('path'), fs = require('fs'); const ROOT = path.join(__dirname, '..');
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/old_save.json'), 'utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
const slotsOf = T => T.ev(() => [1, 2, 3, 4].map(i => { const s = __game.Slots.get(i); return s ? { name: s.name, gen: s.gen, mp: s.mp, seen: Object.keys(s.seen || {}).length, tut: s.tut, inn: Object.keys(s.genome.i).join(',') } : null; }));
const rows = T => T.ev(() => [...document.querySelectorAll('#slots .slot')].map(r => r.textContent.replace(/\s+/g, ' ').trim().slice(0, 90)));
(async () => {
  // ---------- A. two players, a real name typed on a keyboard, and a reload ----------
  console.log('A. two players in two slots (1280x720, keyboard; real player flow: name entry on)');
  let T = await launch({ w: 1280, h: 720, real: true, quiet: true }); await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  ok((await rows(T)).every(r => /^Empty/.test(r)), 'a new browser shows four empty slots'); ok(await T.ev(() => document.getElementById('t-start').textContent) === 'Begin', 'the main button says Begin');
  await T.page.click('#t-start'); await T.frames(2);
  ok(await T.ev(() => !!document.getElementById('nm') && document.activeElement.id === 'nm'), 'Begin opens the in-page name field, focused'); await T.shot('r3_name_1280x720');
  await T.page.keyboard.type('Addie'); ok(await T.ev(() => __game.G.state) === 'title', 'typing a name does not start or steer the game (A, D and E are game keys)');
  await T.page.keyboard.press('Enter'); await T.frames(2);
  ok(await T.ev(() => __game.Game.pname === 'Addie' && __game.Game.slot === 1 && __game.G.state === 'card'), 'Enter starts Addie in slot 1');
  await T.page.click('#card-go'); await T.frames(2);
  ok(await T.ev(() => __game.Tut.on && __game.Tut.i === 0), 'a new player gets the tutorial');
  // play a little as Addie: skip the tutorial through the pause menu, earn points, study an animal, breed, buy a skull
  await T.page.keyboard.press('KeyP'); await T.frames(2); const pauseHead = await T.ev(() => document.querySelector('#pause .cap').textContent + ' | skip button: ' + !!document.getElementById('p-skip')); console.log('    pause menu: ' + pauseHead);
  ok(/Addie/.test(pauseHead), 'the pause menu says whose game it is'); await T.shot('r3_pause_tut_1280x720');
  await T.page.click('#p-save'); await T.frames(2); const svRow = await T.ev(() => document.getElementById('sv-note').textContent); console.log('    save row: ' + svRow.slice(0, 90)); ok(/Saved: Addie/.test(svRow), 'the Saved row names the player');
  await T.page.click('#p-skip'); await T.frames(2); ok(await T.ev(() => !__game.Tut.active && __game.Game.tutDone && !__game.G.paused), 'Skip tutorial ends it and resumes play');
  await T.ev(() => { const g = __game; g.grant(300); g.Sim.seen.trilobite = 3; g.Game.onBreed('nursery'); g.Clutch.pick(0); g.Evo.silent = true; g.Evo.act('buy:cranium'); g.Evo.act('hatch'); if (g.G.state === 'card') document.getElementById('card-go').click(); });
  await T.frames(3); ok(await T.ev(() => __game.Tut.bite), 'first generation with a skull: the bite lesson starts even though the tutorial was skipped earlier? ' + (await T.ev(() => 'tutBite=' + __game.Game.tutBite)));
  await T.page.keyboard.press('KeyP'); await T.frames(2); await T.page.click('#p-quit'); await T.frames(3);
  console.log('    title rows: ' + JSON.stringify(await rows(T))); ok(/Continue as Addie/.test(await T.ev(() => document.getElementById('t-start').textContent)), 'Continue names the player: "' + await T.ev(() => document.getElementById('t-start').textContent) + '"');
  // second player in slot 2
  await T.page.click('#slots [data-slot="2"]'); await T.frames(2); await T.page.fill('#nm', '<b>Zo&e'); await T.page.click('#nm-ok'); await T.frames(2);
  ok(await T.ev(() => __game.Game.pname === '<b>Zo&e' && __game.Game.slot === 2 && __game.Game.gen === 1 && __game.Player.mp === 0 && Object.keys(__game.Sim.seen).length === 0 && !__game.Game.tutDone), 'slot 2 starts clean: generation 1, 0 points, empty field guide, tutorial not done');
  await T.page.click('#card-go'); await T.frames(2); await T.ev(() => { __game.Tut.finish(true); __game.grant(40); __game.Game.save(); });
  await T.page.keyboard.press('KeyP'); await T.frames(2); await T.page.click('#p-quit'); await T.frames(3);
  ok(await T.ev(() => !document.querySelector('#slots b b') && /&lt;b&gt;Zo&amp;e/.test(document.getElementById('slots').innerHTML)), 'a name with markup in it is shown as text, not as HTML');
  await T.shot('r3_slots_1280x720'); const before = await slotsOf(T); console.log('    before reload: ' + JSON.stringify(before));
  await T.page.reload(); await T.page.waitForFunction('window.__booted'); await T.frames(3); const after = await slotsOf(T);
  ok(JSON.stringify(before) === JSON.stringify(after), 'both slots are unchanged after a reload'); ok(after[0].name === 'Addie' && after[0].gen === 2 && after[0].inn === 'cranium' && after[1].name === '<b>Zo&e' && after[1].gen === 1 && after[1].inn === '', 'Addie: generation 2 with a skull; the other player: generation 1 without');
  ok(/Continue as &lt;b&gt;Zo&amp;e/.test(await T.ev(() => document.getElementById('t-start').innerHTML)), 'Continue offers the player who played last');
  await T.page.click('#slots [data-slot="1"]'); await T.frames(3);
  ok(await T.ev(() => __game.Game.pname === 'Addie' && __game.Game.gen === 2 && __game.Player.genome.i.cranium && __game.Sim.seen.trilobite === 3 && __game.Game.tutDone), 'choosing slot 1 loads Addie with her skull and field guide');
  ok(await T.ev(() => { const c = document.getElementById('card-go'); if (c) c.click(); return !__game.Tut.on; }), 'a continued game does not replay the tutorial');
  await T.page.keyboard.press('KeyP'); await T.frames(2); await T.page.click('#p-quit'); await T.frames(3);
  // ---------- delete ----------
  await T.page.click('#slots [data-del="2"]'); await T.frames(2); const q = await T.ev(() => document.querySelector('#pause h2').textContent); console.log('    delete asks: "' + q + '"'); ok(/Zo&e/.test(q) && /Delete/.test(q), 'the in-page confirm names the player'); await T.shot('r3_delete_1280x720');
  await T.page.click('#c-no'); await T.frames(2); ok(!!(await slotsOf(T))[1], 'Cancel keeps the slot');
  await T.page.click('#slots [data-del="2"]'); await T.frames(2); await T.page.click('#c-yes'); await T.frames(3); const afterDel = await slotsOf(T);
  ok(!afterDel[1] && afterDel[0] && afterDel[0].name === 'Addie', 'confirming deletes only that slot'); ok(/Continue as Addie/.test(await T.ev(() => document.getElementById('t-start').textContent)), 'Continue falls back to the remaining player');
  console.log('    errors: ' + T.errors.length); fails += T.errors.length; await T.browser.close();

  // ---------- B. migration of the save written by the build that is live now ----------
  console.log('B. migration from the old single-save key (fixture written by the round-two build)');
  T = await launch({ w: 390, h: 844, touch: true, real: true, quiet: true, init: `if (!localStorage.getItem('__seeded')) { localStorage.setItem('__seeded', '1'); localStorage.setItem('deeptime.v1.save', ${JSON.stringify(FX.save)}); ${FX.settings ? `localStorage.setItem('deeptime.v1.settings', ${JSON.stringify(FX.settings)});` : ''} }` });
  const old = JSON.parse(FX.save); const m = await T.ev(() => ({ old: localStorage.getItem('deeptime.v1.save'), s1: __game.Slots.get(1), cur: __game.Store.get('cur'), btn: document.getElementById('t-start').textContent, rows: [...document.querySelectorAll('#slots .slot')].map(r => r.textContent.replace(/\s+/g, ' ').trim().slice(0, 70)) }));
  console.log('    rows: ' + JSON.stringify(m.rows)); ok(m.old === null, 'the old key is gone'); ok(m.s1 && m.s1.name === 'Player 1' && m.s1.tut === 1, 'slot 1 holds it as "Player 1", tutorial marked done');
  const same = ['genome', 'mp', 'stageIdx', 'gen', 'genInStage', 'seen', 'eaten', 'stats', 'x'].filter(k => JSON.stringify(m.s1[k]) !== JSON.stringify(old[k]));
  ok(same.length === 0, 'genome, points, stage, generation, field guide, question results and predictions are byte-identical' + (same.length ? ' (differ: ' + same + ')' : '')); ok(m.btn === 'Continue as Player 1', 'the title offers "' + m.btn + '"');
  await T.shot('r3_migrated_390x844'); await T.page.reload(); await T.page.waitForFunction('window.__booted'); await T.frames(2);
  ok(await T.ev(() => !__game.Slots.get(2) && __game.Slots.get(1).name === 'Player 1'), 'a second load does not migrate again');
  await T.page.tap('#t-start'); await T.frames(3); const r = await T.ev(() => ({ st: __game.G.state, gen: __game.Game.gen, mp: __game.Player.mp, inn: Object.keys(__game.Player.genome.i).join(','), quiz: JSON.stringify(__game.Quiz.state), pred: !!__game.Game.pred, tutOn: __game.Tut.on }));
  console.log('    continued: ' + JSON.stringify(r)); ok(r.gen === old.gen && r.mp === old.mp && r.inn === Object.keys(old.genome.i).join(',') && r.quiz === JSON.stringify(old.x.quiz) && !r.tutOn, 'Continue resumes the migrated game with no tutorial replay');
  console.log('    errors: ' + T.errors.length); fails += T.errors.length; await T.browser.close();

  // ---------- C. storage blocked ----------
  console.log('C. storage blocked (setItem throws)');
  T = await launch({ w: 390, h: 844, touch: true, real: true, quiet: true, init: `Storage.prototype.setItem = function () { throw new Error('blocked'); };` }); await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  const note = await T.ev(() => document.getElementById('t-note').textContent); console.log('    title note: ' + note); ok(/blocking storage/.test(note), 'the title says the game cannot be saved here');
  await T.page.tap('#t-start'); await T.frames(2); await T.page.fill('#nm', 'Sam'); await T.page.tap('#nm-ok'); await T.frames(2); await T.page.tap('#card-go'); await T.frames(2);
  ok(await T.ev(() => __game.G.state === 'play' && __game.Game.pname === 'Sam' && __game.Game.saveOk === false), 'one unsaved game still starts and plays');
  await T.ev(() => __game.Tut.finish(true)); await T.ev(() => __game.Game.save(true)); await T.frames(3); const toast = await T.ev(() => [...document.querySelectorAll('.toast')].map(x => x.textContent).join(' | ')); console.log('    toast: ' + toast.slice(0, 90)); ok(/blocking storage/.test(toast), 'the same warning as before appears');
  console.log('    errors: ' + T.errors.length); fails += T.errors.length; await T.browser.close();
  // ---------- D. the old save exists but nothing can be written (storage full or read-only): it must not be lost or hidden ----------
  console.log('D. old single save present, storage refuses writes');
  T = await launch({ w: 1280, h: 720, real: true, quiet: true, init: `if (!localStorage.getItem('deeptime.v1.save')) localStorage.setItem('deeptime.v1.save', ${JSON.stringify(FX.save)}); Storage.prototype.setItem = function () { throw new Error('blocked'); };` }); await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  const d = await T.ev(() => ({ old: !!localStorage.getItem('deeptime.v1.save'), btn: document.getElementById('t-start').textContent, row: document.querySelector('#slots .slot').textContent.replace(/\s+/g, ' ').slice(0, 60) })); console.log('    ' + JSON.stringify(d));
  ok(d.old && d.btn === 'Continue as Player 1', 'the old save is left in place and still offered as Player 1');
  await T.page.click('#t-start'); await T.frames(3); ok(await T.ev(o => __game.Game.gen === o.gen && __game.Player.mp === o.mp && !!__game.Player.genome.i.cranium, JSON.parse(FX.save)), 'and it still loads'); ok(await T.ev(() => !!localStorage.getItem('deeptime.v1.save')), 'the old key is still there afterwards');
  console.log('    errors: ' + T.errors.length); fails += T.errors.length; await T.browser.close();
  console.log(fails ? 'SLOTS: ' + fails + ' FAILED' : 'SLOTS: all checks pass'); if (fails) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
