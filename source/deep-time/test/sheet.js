const { launch } = require('./lib');
(async () => {
  const name = process.argv[2], view = process.argv[3] || 'three', ids = process.argv[4], cols = +(process.argv[5] || 0), w = +(process.argv[6] || 1280), h = +(process.argv[7] || 720);
  const T = await launch({ w, h }); if (T.fatal) { await T.browser.close(); return; }
  await T.ev(() => { __game.setQuality('high'); __game.lockScale(1); });
  await T.ev(([ids, view, cols]) => { const list = ids.startsWith('[') ? JSON.parse(ids) : ids.split(','); __game.sheet(list, view, cols || undefined); }, [ids, view, cols]);
  await T.frames(5); await T.shot(name); console.log('errors:', T.errors.length); await T.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
