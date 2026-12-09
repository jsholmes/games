// round two, part A: rings, food marker, watching, tips, guide entry, saved note, pause-menu save
const { launch } = require('./lib');
(async () => {
  const [w, h, touch] = [+(process.argv[2] || 1280), +(process.argv[3] || 720), process.argv[4] === '1'];
  const T = await launch({ w, h, touch }); await T.ev(() => { __game.setQuality('medium'); __game.lockScale(1); });
  if (touch) await T.page.tap('#t-start'); else await T.page.click('#t-start'); await T.frames(1);
  await T.ev(() => { const g = __game, ge = { s: { size: 2, girth: 3, tail: 3, metab: 3, eyes: 3, fins: 2, jaw: 2, armour: 1 }, i: { cranium: 1 }, hue: 2, pat: 0 }; g.jump(0, ge); g.Game.tut = 9; const e = g.Player.e; e.x = 4 * g.World.ref; e.z = -20 * g.World.ref; g.World.focus.set(e.x, e.y, e.z); g.Sim.spawnTick(true); g.Foods.spawnTick(true);
    // bring a few different animals close so every ring class is on screen
    const put = (id, dx, dz) => { const o = g.Sim.make(g.SPECIES[id], e.x + dx * g.World.ref, e.z + dz * g.World.ref); o.fade = 1; o.state = 'rest'; o.t = 99; return o; };
    put('marrella', 2.2, -1.2); put('trilobite', -2.6, -1.6); put('hallucigenia', 2.8, 1.6); put('opabinia', -3.2, 1.4); put('jellyfish', 0.5, -2.6); g.Player.e.invuln = 99; g.step(150); });
  await T.frames(5); await T.shot(`r2_rings_${w}x${h}`);
  const cls = await T.ev(() => { const g = __game; return g.Sim.ents.filter(o => !o.isPlayer && Math.hypot(o.x - g.Player.e.x, o.z - g.Player.e.z) < 5 * g.World.ref).map(o => o.sp.id + ':' + g.Study.classOf(o)).join(' '); });
  console.log('classes near player (0 food 1 tough 2 bites back 3 hunter):', cls);
  const st = await T.ev(() => { const g = __game; g.step(260); return { seen: JSON.stringify(g.Sim.seen), mp: g.Player.mp, last: g.Study.last, flash: document.getElementById('h-guide').classList.contains('flash') }; });
  console.log('after watching:', JSON.stringify(st));
  await T.ev(() => { const g = __game, o = g.Sim.ents.find(x => x.sp.id === 'trilobite'); g.Study.gain(o.sp, 4, o); g.Guide.open(); }); await T.frames(4); await T.shot(`r2_guide_${w}x${h}`);
  console.log('guide opened on:', await T.ev(() => __game.Guide.sel), '| tip:', await T.ev(() => __game.Study.tip(__game.SPECIES.trilobite)).then(s => s.slice(0, 160)));
  await T.ev(() => { __game.Guide.close(); }); await T.frames(2);
  const sv = await T.ev(() => { document.getElementById('p-save').click(); return [document.getElementById('sv-note').textContent, document.getElementById('saved').className]; }); console.log('pause save:', JSON.stringify(sv));
  await T.frames(2); await T.shot(`r2_pause_${w}x${h}`);
  console.log('errors:', T.errors.length, T.errors.slice(0, 3).join(' | ').slice(0, 300)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
