// jump to a stage with a plausible body for it and take a high-quality play screenshot
const { launch } = require('./lib');
const PATH = [[], ['cranium'], ['cranium', 'jaws', 'pairedfins'], ['cranium', 'jaws', 'pairedfins', 'bone'], ['cranium', 'jaws', 'pairedfins', 'bone', 'lung', 'lobefins', 'wrists'],
  ['cranium', 'jaws', 'pairedfins', 'bone', 'lung', 'lobefins', 'wrists', 'digits'], ['cranium', 'jaws', 'pairedfins', 'bone', 'lung', 'lobefins', 'wrists', 'digits', 'ribcage', 'dryskin', 'eyelids'],
  ['cranium', 'jaws', 'pairedfins', 'bone', 'lung', 'lobefins', 'wrists', 'digits', 'ribcage', 'dryskin', 'eyelids', 'amnion']];
const SIZE = [0, 3, 6, 9, 10, 11, 11, 9];
(async () => {
  const idx = +process.argv[2], w = +(process.argv[3] || 1280), h = +(process.argv[4] || 720), q = process.argv[5] || 'high', touch = process.argv[6] === '1', steps = +(process.argv[7] || 500), ev = process.argv[8];
  const T = await launch({ w, h, touch }); if (T.fatal) { await T.browser.close(); return; }
  await T.ev(q => { __game.setQuality(q); __game.lockScale(1); }, q);
  if (touch) await T.page.tap('#t-start'); else await T.page.click('#t-start'); await T.frames(1);
  const POS = process.env.POS ? process.env.POS.split(',').map(Number) : null;
  const s = await T.ev(([idx, inn, size, steps, ev, process_pos]) => { const g = __game, ge = { s: { size, girth: 3, tail: 3, metab: 3, eyes: 3, fins: 3, jaw: 3, armour: 1 }, i: {}, hue: idx % 6, pat: idx > 3 ? 1 : 0 }; inn.forEach(i => ge.i[i] = 1);
    if (ev != null) g.Game.genInStage = +ev; g.Player.genome = ge; g.Game.stageIdx = idx; if (ev != null) { g.Game.genInStage = +ev; g.Game.buildWorld(false); g.Game.beginPlay(); document.getElementById('card').classList.add('hidden'); document.getElementById('title').classList.add('hidden'); } else g.jump(idx, ge);
    g.Game.tut = 9; if (process_pos) { const e = g.Player.e; e.x = process_pos[0] * g.World.ref; e.z = process_pos[1] * g.World.ref; g.World.focus.set(e.x, e.y, e.z); g.Sim.spawnTick(true); g.Foods.spawnTick(true); } g.bot(true); g.Player.growth = 0.6; g.Player.applyGrowth(); g.step(steps); g.bot(false); return g.state(); }, [idx, PATH[idx], SIZE[idx], steps, ev, POS]);
  console.log(JSON.stringify(s).slice(0, 300));
  await T.frames(5); await T.shot(`era${idx}_${w}x${h}${ev != null ? '_ev' + ev : ''}`);
  console.log('info', JSON.stringify(await T.ev(() => ({ calls: __game.Gfx.renderer.info.render.calls, tris: __game.Gfx.renderer.info.render.triangles, ms: Math.round(__game.Gfx.frameMs) }))), 'errors:', T.errors.length, T.errors.slice(0, 3).join(' | ').slice(0, 500));
  await T.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
