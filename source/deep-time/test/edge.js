// the world has no edge: swim past where the old edge was, then jump far out in every stage and check the ground,
// water, scenery and animals keep coming, nothing errors, and tile counts stay bounded
const { launch } = require('./lib'); let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
const PATH = [[], ['cranium'], ['cranium', 'jaws', 'pairedfins'], ['cranium', 'jaws', 'pairedfins', 'bone'], ['cranium', 'jaws', 'pairedfins', 'bone', 'lung', 'lobefins', 'wrists'],
  ['cranium', 'jaws', 'pairedfins', 'bone', 'lung', 'lobefins', 'wrists', 'digits'], ['cranium', 'jaws', 'pairedfins', 'bone', 'lung', 'lobefins', 'wrists', 'digits', 'ribcage', 'dryskin', 'eyelids'],
  ['cranium', 'jaws', 'pairedfins', 'bone', 'lung', 'lobefins', 'wrists', 'digits', 'ribcage', 'dryskin', 'eyelids', 'amnion']];
const SIZE = [0, 3, 6, 9, 10, 11, 11, 9];
(async () => {
  const w = +(process.argv[2] || 1280), h = +(process.argv[3] || 720), only = process.argv[4];
  const T = await launch({ w, h, quiet: true }); await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  await T.page.click('#t-start'); await T.frames(2);
  const setup = (idx) => T.ev(([idx, inn, size]) => { const g = __game, ge = { s: { size, girth: 3, tail: 3, metab: 3, eyes: 3, fins: 3, jaw: 3, armour: 1 }, i: {}, hue: 1, pat: 0 }; inn.forEach(i => ge.i[i] = 1);
    g.Game.tut = 9; g.Tut.finish(true); g.jump(idx, ge); g.Player.e.invuln = 1e9; return { R: g.World.R, ref: g.World.ref, x: g.Player.e.x, z: g.Player.e.z }; }, [idx, PATH[idx], SIZE[idx]]);
  // 1. Cambrian: swim straight out past the old edge (it stopped you at 0.93 R from the middle)
  if (!only || only === 'swim') {
    const s = await setup(0);
    const r = await T.ev(() => { const g = __game, e = g.Player.e; let far = 0; for (let k = 0; k < 120; k++) { g.Input.auto = { x: k % 40 < 20 ? 0.15 : -0.15, z: -1, sprint: true }; g.Player.energy = 1; e.hp = e.maxHp; g.step(30); far = Math.max(far, Math.hypot(e.x, e.z)); }
      g.Input.auto = null; return { far, R: g.World.R, tiles: g.World.tiles.size, h: g.World.htiles.size }; });
    console.log('  ' + JSON.stringify(r)); ok(r.far > r.R * 1.2, `swam ${(r.far / r.R).toFixed(2)} x the old edge distance from the middle`); ok(r.tiles <= 49 && r.h <= 230, 'tiles stay bounded');
    await T.frames(4); await T.shot('edge_swim_' + w + 'x' + h);
  }
  // 2. every stage: jump far out in four directions and run the world there for a while
  for (let idx = 0; idx < 8; idx++) { if (only && only !== String(idx)) continue;
    const s = await setup(idx);
    for (const [dx, dz] of [[3, 0], [0, 3], [-3, 0], [0, -3], [12, 9]]) {
      const r = await T.ev(([dx, dz]) => { const g = __game, W = g.World, e = g.Player.e, t0 = performance.now(); e.x = dx * W.R; e.z = dz * W.R; W.focus.set(e.x, e.y, e.z); W.update(0, 0);
        const syncMs = performance.now() - t0; let worst = 0; for (let k = 0; k < 40; k++) { const a = performance.now(); W.update(1 / 60, k / 60); worst = Math.max(worst, performance.now() - a); }
        g.Sim.spawnTick(true); g.Foods.spawnTick(true); g.Player.energy = 1; e.hp = e.maxHp; g.step(240);
        let props = 0; for (const t of W.tiles.values()) props += t.objs.length; const hh = W.hAt(e.x, e.z);
        return { stage: W.stage.id, syncMs: Math.round(syncMs), worstFrameMs: Math.round(worst), tiles: W.tiles.size, objs: props, obs: W.obstacles.length, ents: g.Sim.ents.length, foods: g.Foods.list.length, h: +(hh / W.ref).toFixed(2), state: g.G.state, x: Math.round(e.x / W.R * 10) / 10, z: Math.round(e.z / W.R * 10) / 10 }; }, [dx, dz]);
      console.log('  ' + JSON.stringify(r));
      ok(r.tiles === 25 && r.objs > 25 && Number.isFinite(r.h), `${r.stage} at (${dx}, ${dz}) R: ground and scenery are there`);
      if (dx === 3 && dz === 0) { await T.frames(4); await T.shot(`edge_${idx}_${w}x${h}`); }
    }
  }
  console.log('  errors: ' + T.errors.length + ' ' + T.errors.slice(0, 3).join(' | ')); fails += T.errors.length;
  console.log(fails ? 'EDGE: ' + fails + ' FAILED' : 'EDGE: all checks pass'); await T.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
