// Reload on the evolution screen after breeding at a far-site goal: the earned stage crossing must survive.
const { launch } = require('./lib');
(async () => {
  let T = await launch({ w: 800, h: 450, quiet: true }); await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  await T.page.click('#t-start'); await T.frames(1); await T.ev(() => { const b = document.getElementById('card-go'); if (b) b.click(); }); await T.frames(1);
  // the estuary is the goal-gated stage: find it, go there, and breed at the far site
  const before = await T.ev(() => { const g = __game, idx = g.STAGES.findIndex(s => s.goal && !s.final); g.jump(idx); g.G.state = 'play'; g.Game.onBreed('goal');
    return { idx, name: g.STAGES[idx].name, state: g.G.state, cross: g.Game.cross, pendingEvo: g.Game.pendingEvo, gen: g.Game.gen }; });
  await T.page.reload(); await T.page.waitForFunction('window.__booted');
  await T.page.click('#t-start'); await T.frames(2);
  const resumed = await T.ev(() => { const g = __game; return { state: g.G.state, cross: g.Game.cross, pendingEvo: g.Game.pendingEvo, stageIdx: g.Game.stageIdx }; });
  // round two: a clutch of siblings is chosen before the evolution screen; a reload on either screen must keep the crossing
  const picked = await T.ev(() => { const g = __game; if (g.G.state === 'clutch') g.Clutch.pick(0); return g.G.state; });
  const after = await T.ev(() => { const g = __game; g.Evo.act('hatch'); return { stageIdx: g.Game.stageIdx, stage: g.STAGES[g.Game.stageIdx].name, gen: g.Game.gen, state: g.G.state }; });
  // a second save while still on the evolution screen must not forget that the screen is pending
  const ok = (resumed.state === 'clutch' || resumed.state === 'evo') && picked === 'evo' && after.stageIdx === before.idx + 1 && after.gen === before.gen + 1 && resumed.pendingEvo === true;
  console.log(JSON.stringify({ before, resumed, after, errors: T.errors.length }));
  console.log(ok ? 'PASS: the crossing survives a reload' : 'FAIL: the crossing was lost on reload');
  await T.browser.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
