// round three: an ignored bite lesson ends with the generation, returns in the next, and gives up after three (it must not be a permanent shield)
const { launch } = require('./lib'); let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
(async () => { const T = await launch({ real: true, quiet: true }), P = T.page; await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  await P.click('#t-start'); await T.frames(2); await P.keyboard.type('Bo'); await P.keyboard.press('Enter'); await T.frames(2); await P.click('#card-go'); await T.frames(2);
  const gen = buy => T.ev(buy => { const g = __game; g.grant(120); g.Game.onBreed('nursery'); g.Clutch.pick(0); g.Evo.silent = true; if (buy) g.Evo.act('buy:cranium'); g.Evo.act('hatch'); g.Evo.silent = false; if (g.G.state === 'card') document.getElementById('card-go').click();
    g.Player.e.invuln = 0;      // the brief protection every hatchling has is not what is being tested
    return { gen: g.Game.gen, bite: g.Tut.bite, n: g.Game.tutBiteN, done: g.Game.tutBite, hurt: g.Player.hurt(0.0001, null, 'bite') }; }, buy);
  await T.ev(() => __game.Tut.finish(true)); const seq = []; seq.push(await gen(true)); for (let k = 0; k < 3; k++) seq.push(await gen(false)); console.log('  ' + JSON.stringify(seq));
  ok(seq[0].bite && seq[1].bite && seq[2].bite, 'the lesson is shown in three generations running when it is ignored'); ok(!seq[3].bite && seq[3].done && seq[3].n === 3, 'in the fourth it is not shown again and is marked done');
  ok(!seq[0].hurt && seq[3].hurt, 'the player is protected while the lesson is up, and can be hurt again once it is gone');
  ok(await T.ev(() => __game.Slots.get(1).tb === 1 && __game.Slots.get(1).tbn === 3), 'both are saved in the slot'); console.log('  errors: ' + T.errors.length); fails += T.errors.length;
  console.log(fails ? 'BITE3: ' + fails + ' FAILED' : 'BITE3: all checks pass'); await T.browser.close(); })().catch(e => { console.error(e); process.exit(1); });
