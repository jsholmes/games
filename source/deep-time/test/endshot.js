const { launch } = require('./lib');
(async () => {
  const w = +(process.argv[2] || 1280), h = +(process.argv[3] || 720);
  const T = await launch({ w, h }); await T.ev(() => { __game.setQuality('high'); __game.lockScale(1); });
  await T.frames(8); await T.shot(`title_${w}x${h}`);
  await T.page.click('#t-start'); await T.frames(1);
  await T.ev(() => { const g = __game; const ge = { s: { size: 9, girth: 3, tail: 0, metab: 3, eyes: 3, fins: 3, jaw: 3, armour: 1 }, i: {}, hue: 2, pat: 2 }; ['cranium', 'jaws', 'pairedfins', 'bone', 'lung', 'lobefins', 'wrists', 'digits', 'ribcage', 'dryskin', 'eyelids', 'amnion'].forEach(i => ge.i[i] = 1); g.jump(7, ge); g.Game.gen = 21; g.G.stats.playSec = 2400; g.G.stats.eaten = 312; g.G.stats.deaths = 4; g.Game.ending(); });
  await T.frames(6); await T.shot(`ending_${w}x${h}`); console.log('errors:', T.errors.length, T.errors.slice(0, 2).join('|').slice(0, 400)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
