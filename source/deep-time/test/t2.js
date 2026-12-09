// one generation with the autopilot, then the evolution screen
const { launch } = require('./lib');
(async () => {
  const [w, h, touch, q] = [+(process.argv[2] || 1280), +(process.argv[3] || 720), process.argv[4] === '1', process.argv[5] || 'high'];
  const T = await launch({ w, h, touch }); if (T.fatal) { await T.browser.close(); return; }
  await T.ev(q => { __game.setQuality(q); __game.lockScale(1); }, q);
  if (touch) await T.page.tap('#t-start'); else await T.page.click('#t-start'); await T.frames(2); await T.page.click('#card-go'); await T.frames(2);
  await T.ev(() => __game.bot(true));
  let s; for (let i = 0; i < 60; i++) { s = await T.ev(() => __game.step(600)); if (s.state !== 'play') break; if (i % 4 === 0) console.log(JSON.stringify(s)); if (i === 3) { await T.frames(3); await T.shot(`play2_${w}x${h}`); } }
  console.log('after gen:', JSON.stringify(s));
  await T.frames(4); await T.shot(`evo_${w}x${h}`);
  await T.ev(() => { __game.grant(200); __game.Evo.act('buy:cranium'); __game.Evo.act('tab:body'); __game.Evo.act('inc:size'); __game.Evo.act('inc:tail'); });
  await T.frames(4); await T.shot(`evo2_${w}x${h}`);
  console.log('errors:', T.errors.length); await T.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
