const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async()=>{
  const b = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
  const p = await b.newPage();
  p.on('console', m=>console.log('console:', m.text())); p.on('pageerror', e=>console.log('pageerror', e.message));
  await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**', r=>{ const f = r.request().url().replace('https://cdn.jsdelivr.net/npm/three@0.187.0/', path.join(__dirname,'../node_modules/three/')); r.fulfill({body: fs.readFileSync(f), contentType:'application/javascript'}); });
  await p.goto('file://'+path.join(__dirname,'smoke.html'));
  await p.waitForFunction('window.__ok', null, {timeout:20000});
  console.log(JSON.stringify(await p.evaluate('window.__ok')));
  await b.close();
})().catch(e=>{console.error(e); process.exit(1)});
