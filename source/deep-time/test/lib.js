const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..');
exports.launch = async function ({ w = 1280, h = 720, touch = false, quiet = false, real = false, init = null, routes = null, browser: shared = null } = {}) {
  const browser = shared || await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-gpu-vsync'] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const errors = [];
  if (!real) await page.addInitScript(() => { window.__dtTest = true; });      // real: behave as for a player (name entry and tutorial on)
  if (init) await page.addInitScript(init);
  if (routes) await routes(ctx);   // e.g. a pretend family cloud (test/family.js)
  page.on('console', m => { const t = m.text(); if (/GPU stall due to ReadPixels|GL Driver Message/.test(t)) return; if (m.type() === 'error' || m.type() === 'warning') { errors.push(m.type() + ': ' + t); if (!quiet) console.log('  [console.' + m.type() + '] ' + t.slice(0, 600)); } });
  page.on('pageerror', e => { errors.push('pageerror: ' + e.message); console.log('  [pageerror] ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')); });
  await page.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**', r => { const f = r.request().url().replace('https://cdn.jsdelivr.net/npm/three@0.187.0/', path.join(ROOT, 'node_modules/three/')); r.fulfill({ body: fs.readFileSync(f), contentType: 'application/javascript' }); });
  await page.goto('file://' + path.join(ROOT, 'dist/index.html'));
  await page.waitForFunction('window.__booted || document.querySelector("#fatal.err")', null, { timeout: 60000 });
  const fatal = await page.evaluate(() => document.querySelector('#fatal.err') ? document.getElementById('fatal-msg').textContent + ' | ' + document.getElementById('fatal-sub').textContent : null);
  if (fatal) console.log('FATAL: ' + fatal);
  const shot = async (name) => { const p = path.join(ROOT, 'shots', name + '.png'); await page.screenshot({ path: p }); return p; };
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const frames = async (n) => { await page.evaluate(n => new Promise(res => { let i = 0; const f = () => { if (++i >= n) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), n); };
  return { browser, ctx, page, errors, shot, ev, frames, fatal };
};
