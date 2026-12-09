const { launch } = require('./lib');
(async () => {
  const T = await launch({ w: 390, h: 844, touch: true });
  await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  await T.page.tap('#t-start'); await T.frames(2); await T.page.click('#card-go'); await T.frames(2);
  await T.ev(() => __game.bot(true));
  for (let i = 0; i < 12; i++) { const s = await T.ev(() => { const g = __game; g.step(900); const e = g.Player.e, f = g.Foods.nearest(e.x, e.z); const th = g.Sim.ents.filter(o => !o.isPlayer && (g.Sim.dangerous(o, e) || o.sp.sting)).map(o => [o.sp.id, +(Math.hypot(o.x - e.x, o.z - e.z) / g.World.viewLen).toFixed(1), o.state]).sort((a, b) => a[1] - b[1]).slice(0, 3);
    return { t: g.G.simTime | 0, gr: g.Player.growth.toFixed(2), en: g.Player.energy.toFixed(2), spd: (e.spd / e.len).toFixed(2), top: (e.top / e.len).toFixed(2), auto: g.Input.auto, fd: f ? (Math.hypot(f.x - e.x, f.z - e.z) / g.World.viewLen).toFixed(1) : null, th, mode: g.Input.mode, mx: g.Input.mx, stick: !!g.Input.stick }; });
    console.log(JSON.stringify(s)); }
  await T.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
