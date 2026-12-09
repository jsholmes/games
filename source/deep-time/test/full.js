// scripted playthrough from a new game to the ending card, driven by the built-in autopilot
const { launch } = require('./lib');
(async () => {
  const maxGen = +(process.argv[2] || 60), shots = process.argv[3] === 'shots';
  const T = await launch({ w: 800, h: 450, quiet: false }); if (T.fatal) { await T.browser.close(); process.exit(1); }
  await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  await T.page.click('#t-start'); await T.frames(1);
  const t0 = Date.now(); let lastGen = 0, lastStage = '', simAt = 0, stuck = 0, ended = false;
  for (let i = 0; i < 4000; i++) {
    const s = await T.ev(() => { const g = __game; if (g.G.state === 'card') { const b = document.getElementById('card-go'); if (b) b.click(); } if (g.G.state === 'evo') g.Game.botEvolve(); if (g.G.state === 'play') { g.bot(true); g.step(900); } const st = g.state(); st.inn = Object.keys(g.Player.genome.i).length; st.size = g.Player.genome.s.size; st.sec = Math.round(g.G.stats.playSec); return st; });
    if (s.gen !== lastGen || s.stage !== lastStage) { console.log(`gen ${s.gen} ${s.stage} grade ${s.grade} inn ${s.inn} size ${s.size} mp ${s.mp} deaths ${s.deaths} playSec ${s.sec}`); if (shots && s.stage !== lastStage && s.state === 'play') { await T.ev(() => { __game.step(300); }); await T.frames(3); await T.shot('full_' + s.stage); } lastGen = s.gen; lastStage = s.stage; stuck = 0; }
    else if (++stuck > 60) { console.log('STUCK', JSON.stringify(s)); await T.shot('stuck'); break; }
    if (s.state === 'ending') { ended = true; console.log('ENDING reached. gens', s.gen, 'deaths', s.deaths, 'playSec', s.sec, 'wall', Math.round((Date.now() - t0) / 1000) + 's'); await T.frames(3); await T.shot('full_ending'); break; }
    if (s.gen > maxGen) { console.log('gen limit'); break; }
  }
  console.log('errors:', T.errors.length, T.errors.slice(0, 5).join(' | ').slice(0, 800));
  await T.browser.close();
  // getting stuck, hitting the generation limit or any console error fails the run
  if (!ended || T.errors.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
