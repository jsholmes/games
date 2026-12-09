// A change of graphics quality rebuilds the world and empties the simulation. The tutorial's practice animal
// (watch step and bite lesson) must be replaced, not left as a pointer to an animal that is no longer there.
const { launch } = require('./lib');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
(async () => {
  const T = await launch({ w: 1280, h: 720, real: true, quiet: true }); await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  await T.page.click('#t-start'); await T.frames(2); await T.page.keyboard.type('Kit'); await T.page.keyboard.press('Enter'); await T.frames(3);
  // through the opening card and into generation 1
  await T.page.click('#card-go'); await T.frames(4);
  ok(await T.ev(() => __game.G.state === 'play' && __game.Tut.on), 'a new player is in the tutorial');
  const pet = () => T.ev(() => { const g = __game, p = g.Tut.pet; return { has: !!p, inSim: !!p && g.Sim.ents.indexOf(p) >= 0, name: p ? p.sp.name : null, step: g.Tut.bite ? 'bite' : g.Tut.STEPS[g.Tut.i].id }; });
  // ---- watch step ----
  await T.ev(() => { const g = __game, t = g.Tut; t.i = t.STEPS.findIndex(s => s.id === 'watch'); t.enter(); g.step(20); });
  let a = await pet(); ok(a.step === 'watch' && a.has && a.inSim, 'watch step: a practice animal is in the water: ' + JSON.stringify(a));
  await T.ev(() => { __game.setQuality('medium'); }); await T.frames(3);
  let mid = await T.ev(() => { const g = __game, p = g.Tut.pet; return !!p && g.Sim.ents.indexOf(p) < 0; });
  console.log('    right after the rebuild the old animal is ' + (mid ? 'gone from the simulation (the case to recover from)' : 'still present or already replaced'));
  await T.ev(() => { __game.step(30); }); await T.frames(2);
  let b = await pet(); ok(b.step === 'watch' && b.has && b.inSim, 'watch step: after a quality change there is a practice animal in the water again: ' + JSON.stringify(b));
  // ---- bite lesson ----
  await T.ev(() => { const g = __game; g.Tut.finish(false); g.Game.tutBite = false; if (!g.Tut.bite) g.Tut.startBite(); g.step(10); });
  const started = await T.ev(() => ({ bite: __game.Tut.bite, grade: __game.Player.stats.grade, st: __game.G.state }));
  if (!started.bite) { console.log('    (could not enter the bite lesson from this state: ' + JSON.stringify(started) + ')'); ok(false, 'bite lesson started'); }
  else {
    a = await pet(); ok(a.step === 'bite' && a.has && a.inSim, 'bite lesson: a practice animal is in the water: ' + JSON.stringify(a));
    await T.ev(() => { __game.setQuality('low'); }); await T.frames(3); await T.ev(() => { __game.step(30); }); await T.frames(2);
    b = await pet(); ok(b.step === 'bite' && b.has && b.inSim, 'bite lesson: after a quality change there is a practice animal in the water again: ' + JSON.stringify(b));
  }
  ok(T.errors.length === 0, 'console errors: ' + T.errors.length + ' ' + T.errors.slice(0, 2).join(' | ').slice(0, 240));
  await T.browser.close(); console.log(fails ? `REBUILD: ${fails} FAILED` : 'REBUILD: all checks pass'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
