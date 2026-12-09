const { launch } = require('./lib');
(async () => {
  const [w, h, touch, q] = [+(process.argv[2] || 1280), +(process.argv[3] || 720), process.argv[4] === '1', process.argv[5] || 'high'];
  const T = await launch({ w, h, touch }); if (T.fatal) { await T.shot('fatal'); await T.browser.close(); return; }
  const t0 = Date.now();
  await T.ev(q => { __game.setQuality(q); __game.lockScale(1); }, q);
  await T.frames(6); await T.shot(`title_${w}x${h}`);
  console.log('title ok', Date.now() - t0, 'ms', JSON.stringify(await T.ev(() => __game.state())));
  await T.page.click('#t-start'); await T.frames(2); await T.page.click('#card-go'); await T.frames(3);
  console.log(JSON.stringify(await T.ev(() => __game.step(120))));
  await T.frames(4); await T.shot(`play_${w}x${h}`);
  console.log('info', JSON.stringify(await T.ev(() => ({ calls: __game.Gfx.renderer.info.render.calls, tris: __game.Gfx.renderer.info.render.triangles, ms: __game.Gfx.frameMs, progs: __game.Gfx.renderer.info.programs.length }))));
  console.log('errors:', T.errors.length);
  await T.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
