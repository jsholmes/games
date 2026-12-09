// round two, part C: blocked storage is reported; the title says what Continue loads; innovation cards show the bonus-question lines
const { chromium } = require('playwright'); const { launch } = require('./lib'); const path = require('path'), fs = require('fs'); const ROOT = path.join(__dirname, '..');
(async () => {
  // 1. a browser that refuses to store anything
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }); const p = await b.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/GL Driver|GPU stall/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(() => { window.__dtTest = true; Storage.prototype.setItem = function () { throw new Error('blocked'); }; });
  await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**', r => { const f = r.request().url().replace('https://cdn.jsdelivr.net/npm/three@0.187.0/', path.join(ROOT, 'node_modules/three/')); r.fulfill({ body: fs.readFileSync(f), contentType: 'application/javascript' }); });
  await p.goto('file://' + path.join(ROOT, 'dist/index.html')); await p.waitForFunction('window.__booted');
  await p.evaluate(() => { __game.setQuality('low'); __game.lockScale(0.5); }); await p.click('#t-start'); await p.waitForTimeout(300); await p.click('#card-go'); await p.waitForTimeout(400);
  const blocked = await p.evaluate(() => { const t = [...document.querySelectorAll('.toast')].map(x => x.textContent).join(' | '); document.getElementById('h-pause').click(); document.getElementById('p-save').click(); return { toast: t.slice(0, 120), row: document.getElementById('sv-note').textContent, ok: __game.Game.saveOk }; });
  console.log('blocked storage ->', JSON.stringify(blocked), 'errors', errs.length); await b.close();
  // 2. title note after a real save; 3. innovation cards
  for (const [w, h, touch] of [[390, 844, true], [844, 390, true]]) {
    const T = await launch({ w, h, touch, quiet: true }); await T.ev(() => { __game.setQuality('medium'); __game.lockScale(1); });
    await T.page.tap('#t-start'); await T.frames(1); await T.page.tap('#card-go'); await T.frames(1);
    await T.ev(() => { const g = __game; g.grant(300); g.G.state = 'play'; g.Game.onBreed('nursery'); g.Clutch.pick(0); g.Evo.silent = true; g.Evo.act('buy:cranium'); g.Evo.act('hatch'); g.G.state = 'play'; g.Game.onBreed('nursery'); g.Clutch.pick(1);
      g.Quiz.state.cranium = { s: 1, n: 1 }; g.Evo.act('buy:jaws'); g.Evo.silent = false; g.Quiz.state.jaws = { s: 2, at: g.G.stats.earned, n: 1 }; g.Evo.refresh(true); }); await T.frames(4); await T.shot(`r2_evo_inn_${w}x${h}`);
    const lines = await T.ev(() => [...document.querySelectorAll('#evo-list .qz')].map(x => x.textContent.slice(0, 46)).slice(0, 5)); console.log(w + 'x' + h, 'question lines:', JSON.stringify(lines));
    await T.page.reload(); await T.page.waitForFunction('window.__booted'); await T.frames(3); console.log('  title note:', await T.ev(() => document.getElementById('t-note').textContent.slice(0, 130))); await T.shot(`r2_title_${w}x${h}`);
    await T.page.tap('#t-start'); await T.frames(2); const res = await T.ev(() => ({ st: __game.G.state, won: __game.Quiz.won('cranium'), wait: __game.Quiz.wait('jaws'), hist: __game.Game.hist.length })); console.log('  resumed:', JSON.stringify(res), 'errors', T.errors.length);
    if (w > h) { await T.ev(() => { const g = __game; if (g.G.state === 'clutch') g.Clutch.pick(0); g.Evo.act('hatch'); const c = document.getElementById('card-go'); if (c) c.click(); g.step(200); g.Sim.seen.trilobite = 7; g.Guide.open('trilobite'); }); await T.frames(4); await T.shot(`r2_guide_${w}x${h}`); }
    await T.browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
