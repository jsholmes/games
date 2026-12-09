const { launch } = require('./lib');
(async () => {
  const T = await launch({ w: 900, h: 300 }); if (T.fatal) { await T.browser.close(); return; }
  await T.ev(() => { __game.setQuality('high'); __game.lockScale(1); __game.sheet(['trilobite', 'trilobite', 'trilobite'], 'three', 3);
    const P = __game.Preview; });
  await T.frames(3);
  // probe pixel colours in the middle of each cell under variants
  const res = await T.ev(() => { const P = __game.Preview, gl = __game.Gfx.renderer.getContext(); const out = {};
    const probe = (label) => { __game.Game.sheetFn(0.016); const W = gl.drawingBufferWidth / 3 | 0, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); let best = [0, 0, 0], bl = 0, sum = [0, 0, 0], n = 0; for (let i = 0; i < px.length; i += 4) { const l = px[i] + px[i + 1] + px[i + 2]; if (l > 120) { sum[0] += px[i]; sum[1] += px[i + 1]; sum[2] += px[i + 2]; n++; } if (l > bl) { bl = l; best = [px[i], px[i + 1], px[i + 2]]; } } out[label] = { max: best, avg: sum.map(v => Math.round(v / (n || 1))), n }; };
    probe('default');
    const env = P.scene.environment; P.scene.environment = null; const b0 = P.begin; P.begin = function (l) { b0.call(P, l); P.scene.environment = null; }; probe('noenv');
    P.scene.children.forEach(c => { if (c.isLight) c.intensity = 0; }); probe('nolights_noenv');
    return out; });
  console.log(JSON.stringify(res)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
