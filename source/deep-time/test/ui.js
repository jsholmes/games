const { launch } = require('./lib');
const ft = (T, n) => T.ev(n => new Promise(res => { const ts = []; const f = t => { ts.push(t); if (ts.length > n) { const d = []; for (let i = 1; i < ts.length; i++) d.push(ts[i] - ts[i - 1]); d.sort((a, b) => a - b); res({ median: Math.round(d[d.length >> 1]), p90: Math.round(d[Math.floor(d.length * 0.9)]), calls: __game.Gfx.renderer.info.render.calls, tris: __game.Gfx.renderer.info.render.triangles, px: __game.Gfx.renderer.domElement.width + 'x' + __game.Gfx.renderer.domElement.height }); } else requestAnimationFrame(f); }; requestAnimationFrame(f); }), n);
(async () => {
  let T = await launch({ w: 390, h: 844, touch: true }); await T.ev(() => { __game.setQuality('low'); __game.lockScale(1); });
  await T.page.tap('#t-start'); await T.frames(2); await T.page.tap('#card-go'); await T.frames(2);
  console.log('mode after taps:', await T.ev(() => __game.Input.mode), ' touch UI visible:', await T.ev(() => getComputedStyle(document.getElementById('b-bite')).display));
  // drag the stick with a real touch and check the animal moves
  const p0 = await T.ev(() => [__game.Player.e.x, __game.Player.e.z]);
  const cdp = await T.page.context().newCDPSession(T.page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: 700, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 140, y: 660, id: 1 }] });
  await T.ev(() => __game.step(90)); const p1 = await T.ev(() => [__game.Player.e.x, __game.Player.e.z, __game.Input.mx, __game.Input.mz]);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 140, y: 660, id: 1 }, { x: 340, y: 770, id: 2 }] }).catch(() => { });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  console.log('stick drag moved by', ((p1[0] - p0[0]) * 100).toFixed(1), ((p1[1] - p0[1]) * 100).toFixed(1), 'cm; input', p1[2].toFixed(2), p1[3].toFixed(2));
  console.log('frame low 390x844:', JSON.stringify(await ft(T, 40)));
  await T.frames(2); await T.shot('play_touch_390x844');
  // death and sibling
  const d = await T.ev(() => { const g = __game; g.grant(40); const before = g.Player.mp; const o = g.Sim.ents.find(e => !e.isPlayer); g.Player.e.invuln = 0; g.Player.hurt(1e9, o, 'bite'); const dead = !g.Player.e.alive; g.step(200); return { dead, before, after: g.Player.mp, alive: g.Player.e.alive, deaths: g.G.stats.deaths, state: g.G.state }; });
  console.log('death:', JSON.stringify(d));
  await T.ev(() => { __game.bot(true); for (let i = 0; i < 60 && __game.G.state === 'play'; i++) __game.step(600); });
  await T.frames(4); await T.shot('evo_inn_390x844');
  await T.ev(() => { __game.Evo.act('tab:world'); }); await T.frames(3); await T.shot('evo_world_390x844');
  await T.ev(() => { __game.grant(100); __game.Evo.act('buy:cranium'); __game.Evo.act('hatch'); }); await T.frames(2);
  await T.ev(() => { __game.step(300); __game.Guide.open('trilobite'); }); await T.frames(4); await T.shot('guide_390x844');
  console.log('errors portrait:', T.errors.length, T.errors.slice(0, 3).join(' | ').slice(0, 300)); await T.browser.close();
  T = await launch({ w: 844, h: 390, touch: true }); await T.ev(() => { __game.setQuality('low'); __game.lockScale(1); });
  await T.page.tap('#t-start'); await T.frames(2); await T.page.tap('#card-go'); await T.frames(2);
  await T.ev(() => { __game.bot(true); for (let i = 0; i < 60 && __game.G.state === 'play'; i++) __game.step(600); __game.grant(120); });
  await T.ev(() => __game.Evo.refresh(true)); await T.frames(4); await T.shot('evo_inn_844x390'); console.log('errors landscape:', T.errors.length); await T.browser.close();
  T = await launch({ w: 1280, h: 720 }); await T.ev(() => { __game.setQuality('high'); __game.lockScale(1); }); await T.page.click('#t-start'); await T.frames(2); await T.page.click('#card-go'); await T.frames(3);
  console.log('frame high 1280x720:', JSON.stringify(await ft(T, 30))); await T.ev(() => __game.setQuality('low')); await T.frames(3); console.log('frame low 1280x720:', JSON.stringify(await ft(T, 30))); await T.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
