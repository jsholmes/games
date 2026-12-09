const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'); const { launch } = require('./lib'); const ROOT = path.join(__dirname, '..');
const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'];
(async () => {
  // 1. the CDN is unreachable
  let b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ARGS }); let p = await b.newPage();
  await p.route('https://cdn.jsdelivr.net/**', r => r.abort()); await p.goto('file://' + path.join(ROOT, 'dist/index.html')); await p.waitForSelector('#fatal.err', { timeout: 20000 });
  console.log('1 no library  ->', await p.evaluate(() => document.getElementById('fatal-msg').textContent + ' / ' + document.getElementById('fatal-sub').textContent.slice(0, 90))); await p.screenshot({ path: path.join(ROOT, 'shots/fatal_nolib.png') }); await b.close();
  // 2. WebGL is unavailable
  b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ARGS }); p = await b.newPage();
  await p.addInitScript(() => { HTMLCanvasElement.prototype.getContext = function () { return null; }; });
  await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**', r => { const f = r.request().url().replace('https://cdn.jsdelivr.net/npm/three@0.187.0/', path.join(ROOT, 'node_modules/three/')); r.fulfill({ body: fs.readFileSync(f), contentType: 'application/javascript' }); });
  p.on('pageerror', e => console.log('  pageerror', e.message.slice(0, 100)));
  await p.goto('file://' + path.join(ROOT, 'dist/index.html')); await p.waitForSelector('#fatal.err', { timeout: 20000 });
  console.log('2 no WebGL    ->', await p.evaluate(() => document.getElementById('fatal-msg').textContent + ' / ' + document.getElementById('fatal-sub').textContent.slice(0, 90))); await b.close();
  // 3. autosave and continue
  let T = await launch({ w: 800, h: 450, quiet: true }); await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  await T.page.click('#t-start'); await T.frames(1); await T.page.click('#card-go'); await T.frames(1);
  await T.ev(() => { __game.bot(true); for (let i = 0; i < 40 && __game.G.state === 'play'; i++) __game.step(600); });
  const a = await T.ev(() => { const ok = __game.G.state === 'evo'; if (ok) { __game.Evo.act('buy:cranium'); __game.Evo.act('hatch'); } return [ok, __game.state().gen, __game.Player.mp, __game.G.state]; });
  await T.page.reload(); await T.page.waitForFunction('window.__booted'); const label = await T.ev(() => document.getElementById('t-start').textContent);
  await T.page.click('#t-start'); await T.frames(2); const c = await T.ev(() => { const s = __game.state(); return [s.gen, s.grade, s.mp, s.state, __game.Game.pendingEvo]; });
  console.log('3 save        -> bred:', JSON.stringify(a), ' after reload button:', label, ' state:', JSON.stringify(c), 'errors', T.errors.length);
  // pause on hidden tab, pause button
  await T.ev(() => { const b = document.getElementById('card-go'); if (b) b.click(); }); await T.frames(2);
  await T.page.click('#h-pause'); const pz = await T.ev(() => [__game.G.paused, !document.getElementById('pause').classList.contains('hidden')]); await T.page.click('#p-res'); const pz2 = await T.ev(() => __game.G.paused);
  console.log('  pause button ->', JSON.stringify(pz), 'resumed paused=', pz2); await T.browser.close();
  // 4. soak: two minutes of real time with rendering, at 4x game speed
  T = await launch({ w: 640, h: 360, quiet: false }); await T.ev(() => { __game.setQuality('medium'); __game.lockScale(0.6); });
  await T.page.click('#t-start'); await T.frames(1);
  const m0 = await T.ev(() => ({ heap: performance.memory ? performance.memory.usedJSHeapSize : 0 }));
  await T.ev(() => { __game.setTimeScale(4); window.__auto = setInterval(() => { const g = __game; if (g.G.state === 'card') { const b = document.getElementById('card-go'); if (b) b.click(); } if (g.G.state === 'evo') g.Game.botEvolve(); if (g.G.state === 'play') g.bot(true); }, 300); });
  const t0 = Date.now(); let last; while (Date.now() - t0 < 125000) { await T.page.waitForTimeout(25000); last = await T.ev(() => { const g = __game, i = g.Gfx.renderer.info; return { st: g.state().stage, gen: g.state().gen, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0, geo: i.memory.geometries, tex: i.memory.textures, progs: i.programs.length, ents: g.Sim.ents.length, ms: Math.round(g.Gfx.frameMs) }; }); console.log('  soak', Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(last)); }
  console.log('4 soak        -> heap start MB', Math.round(m0.heap / 1048576), 'errors', T.errors.length, T.errors.slice(0, 3).join(' | ').slice(0, 300)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
