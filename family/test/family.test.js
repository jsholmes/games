// Checks family.js with Go Bananas! in a real browser, with the sign-in and save servers faked.
// Run from the repo root:  node family/test/family.test.js
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '../..');
const SUPA = 'https://ewyrannakvccsvuuvtpy.supabase.co';
const API = 'https://brainblades-api.prue-starfield-cloudflare.workers.dev';
const KIT = '11111111-1111-1111-1111-111111111111';
const ADDIE = '22222222-2222-2222-2222-222222222222';

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml' };
  const server = http.createServer((req, res) => {
    let p;
    try {
      p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    } catch (e) {
      return res.writeHead(400).end();
    }
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    const rel = path.relative(ROOT, f);
    if (rel.startsWith('..') || path.isAbsolute(rel) || !fs.existsSync(f)) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

// A pretend Supabase + Brainblades server, shared by every "device" in a test.
function fakeCloud() {
  const cloud = { saves: {}, puts: [], codesSent: [] };
  cloud.attach = async (context) => {
    await context.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, body: '' }));
    await context.route(SUPA + '/**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const body = req.postDataJSON ? (() => { try { return req.postDataJSON(); } catch (e) { return null; } })() : null;
      const json = (status, obj) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(obj) });
      if (url.pathname === '/auth/v1/otp') {
        cloud.codesSent.push(body);
        return json(200, {});
      }
      if (url.pathname === '/auth/v1/verify') {
        if (body.token !== '123456') return json(400, { msg: 'bad code' });
        return json(200, { access_token: 'tok', refresh_token: 'ref', expires_in: 3600, user: { email: body.email } });
      }
      if (url.pathname === '/auth/v1/token') {
        while (cloud.slowRefresh) await new Promise((r) => setTimeout(r, 50));
        return json(200, { access_token: 'tok', refresh_token: 'ref2', expires_in: 3600 });
      }
      if (url.pathname === '/auth/v1/logout') {
        cloud.logouts = (cloud.logouts || 0) + 1;
        return route.fulfill({ status: 204, body: '' });
      }
      if (url.pathname === '/rest/v1/rpc/get_my_family') {
        assert.equal(req.headers()['authorization'], 'Bearer tok');
        return json(200, [{
          family_id: 'f', family_name: 'Holmes', role: 'parent', member_player_profile_id: null,
          profiles: [
            { player_profile_id: KIT, local_profile_id: 'kit', display_name: 'Kit', character_skin: 'x' },
            { player_profile_id: ADDIE, local_profile_id: 'addie', display_name: 'Addie', character_skin: 'y' },
          ],
        }]);
      }
      return json(404, {});
    });
    await context.route(API + '/**', async (route) => {
      const req = route.request();
      assert.equal(req.headers()['authorization'], 'Bearer tok');
      const m = new URL(req.url()).pathname.match(/learners\/([^/]+)\/games\/([^/]+)\/state$/);
      const k = m[1] + '/' + m[2];
      const cur = cloud.saves[k] || { revision: 0, state: null };
      const json = (status, obj) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(obj) });
      if (req.method() === 'GET' && cloud.staleGet) return json(200, Object.assign({ learnerId: m[1], gameId: m[2] }, cloud.staleGet));
      if (req.method() === 'GET') while (cloud.slow) await new Promise((r) => setTimeout(r, 50));
      const cur2 = cloud.saves[k] || { revision: 0, state: null };
      if (req.method() === 'GET') return json(200, { learnerId: m[1], gameId: m[2], revision: cur2.revision, state: cur2.state });
      if (false) return json(200, { learnerId: m[1], gameId: m[2], revision: cur.revision, state: cur.state });
      if (req.method() === 'PUT') {
        const b = req.postDataJSON();
        cloud.puts.push({ k, b });
        if (b.expectedRevision !== cur.revision) return json(409, { error: 'Game state is at revision ' + cur.revision });
        cloud.saves[k] = { revision: cur.revision + 1, state: b.state };
        return json(200, { learnerId: m[1], gameId: m[2], revision: cur.revision + 1, state: b.state });
      }
      return json(405, {});
    });
  };
  return cloud;
}

async function device(browser, cloud, { key = 'anon-key', before } = {}) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 760 } });
  if (cloud) await cloud.attach(context);
  else await context.route('https://**', (r) => r.abort());
  await context.addInitScript(([k, init]) => {
    window.FAMILY_CONFIG = { supabaseAnonKey: k };
    if (init && !sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      for (const [a, b] of Object.entries(init)) localStorage.setItem(a, b);
    }
  }, [key, before || null]);
  const page = await context.newPage();
  page.on('pageerror', (e) => { throw e; });
  return { context, page };
}

const ls = (page, k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), k);
const kidButtons = (page) => page.$$eval('.fam-kid', (bs) => bs.map((b) => b.textContent.replace(/^\S+/, '').trim() || b.textContent));

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/go-bananas/`;
  const browser = await chromium.launch();
  let passed = 0;
  const test = async (name, fn) => { await fn(); passed++; console.log('ok -', name); };

  await test('without the cloud key, Just play works and keeps the old best monkey', async () => {
    const { context, page } = await device(browser, null, { key: '', before: { gobananasBest: '4' } });
    await page.goto(base);
    await page.waitForSelector('.fam-wrap');
    assert.equal(await page.$('text=Grown-up: sign in'), null, 'no sign-in without a key');
    await page.click('.fam-kid >> text=Just play');
    await page.waitForFunction(() => document.getElementById('who').style.display === '');
    assert.match(await page.textContent('#best'), /biggest so far/);
    const rec = await ls(page, 'family.save.guest.go-bananas');
    assert.equal(rec.data.best, 4);
    // Next visit goes straight in, with no picker.
    await page.reload();
    await page.waitForFunction(() => document.getElementById('who').style.display === '');
    assert.equal(await page.$('.fam-wrap'), null);
    await context.close();
  });

  const cloud = fakeCloud();
  await test('a grown-up signs in with an emailed code and a kid picks their name', async () => {
    const { context, page } = await device(browser, cloud, { before: { gobananasBest: '3' } });
    await page.goto(base);
    await page.click('text=Grown-up: sign in');
    await page.fill('.fam-in', 'parent@example.com');
    await page.click('text=Send code');
    await page.waitForSelector('.fam-in.code');
    assert.deepEqual(cloud.codesSent[0], { email: 'parent@example.com', create_user: false });
    await page.fill('.fam-in.code', '000000');
    await page.waitForSelector('text=That code did not work');
    await page.fill('.fam-in.code', '123456');
    await page.waitForSelector('.fam-kid >> text=Kit');
    const names = await page.$$eval('.fam-kid', (bs) => bs.map((b) => b.innerText.split('\n').pop().trim()));
    assert.deepEqual(names, ['Kit', 'Addie', 'Just play']);
    await page.click('.fam-kid >> text=Kit');
    await page.waitForFunction(() => document.getElementById('whoName').textContent === 'Kit');
    // The old save on this device became Kit's and is uploaded.
    await page.waitForFunction(() => !JSON.parse(localStorage.getItem('family.save.kid:11111111-1111-1111-1111-111111111111.go-bananas')).dirty);
    assert.equal(cloud.saves[KIT + '/go-bananas'].state.data.best, 3);
    // Playing saves a new best, which reaches the cloud after a short wait.
    await page.evaluate(() => { Family.save('go-bananas', { best: 6 }); });
    await page.waitForFunction(() => !JSON.parse(localStorage.getItem('family.save.kid:11111111-1111-1111-1111-111111111111.go-bananas')).dirty, null, { timeout: 5000 });
    assert.equal(cloud.saves[KIT + '/go-bananas'].state.data.best, 6);
    assert.equal(cloud.saves[KIT + '/go-bananas'].revision, 2);
    await context.close();
  });

  await test("Kit's save follows Kit to another device, and Addie starts fresh", async () => {
    const { context, page } = await device(browser, cloud, {
      before: {
        'family.session': JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_at: Date.now() / 1000 + 3600, email: 'parent@example.com' }),
        'family.kids': JSON.stringify([
          { key: 'kid:' + KIT, id: KIT, name: 'Kit' },
          { key: 'kid:' + ADDIE, id: ADDIE, name: 'Addie' },
        ]),
      },
    });
    await page.goto(base);
    await page.click('.fam-kid >> text=Kit');
    await page.waitForFunction(() => /biggest so far/.test(document.getElementById('best').textContent));
    assert.equal(await page.evaluate(() => window.__game && 1), 1);
    const rec = await ls(page, 'family.save.kid:' + KIT + '.go-bananas');
    assert.equal(rec.data.best, 6);
    // Switch to Addie: the page reloads and Addie has no best yet.
    await page.click('#whoBtn');
    await Promise.all([page.waitForNavigation(), page.click('.fam-kid >> text=Addie')]);
    await page.waitForFunction(() => document.getElementById('whoName').textContent === 'Addie');
    assert.equal(await page.textContent('#best'), '');
    await context.close();
  });

  await test('a game with its own player screen: kids, choose, peek, and an old save that only counts if nothing is online', async () => {
    const own = fakeCloud();
    own.saves[ADDIE + '/test-game'] = { revision: 1, state: { savedAt: 1000, data: { x: 'online' } } };
    const { context, page } = await device(browser, own, {
      before: {
        'family.session': JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_at: Date.now() / 1000 + 3600 }),
        'family.kids': JSON.stringify([{ key: 'kid:' + KIT, id: KIT, name: 'Kit' }, { key: 'kid:' + ADDIE, id: ADDIE, name: 'Addie' }]),
      },
    });
    // A pretend game with its own player screen: it handles switching itself, so the page does not reload.
    const own_url = new URL('../own-screen.html', base).href;
    await context.route(own_url, (r) => r.fulfill({ status: 200, contentType: 'text/html',
      body: '<!doctype html><body><script src="/family/family.js"></script><script>Family.hideBadge();Family.onPlayerChange(() => {});</script></body>' }));
    await page.goto(own_url);
    await page.waitForFunction(() => window.Family);
    assert.deepEqual(await page.evaluate(() => Family.kids().map((k) => k.name)), ['Kit', 'Addie']);
    assert.equal(await page.evaluate(() => Family.choose('kid:nobody')), false);
    // Addie already has an online save: her old device save is only a fallback, so the online one wins.
    const addie = await page.evaluate(async (id) => {
      Family.choose('kid:' + id);
      Family.save('test-game', { x: 'old' }, { fallback: true });
      return (await Family.load('test-game')).x;
    }, ADDIE);
    assert.equal(addie, 'online');
    // Kit has nothing online: the old save goes up.
    let navs = 0;
    page.on('framenavigated', () => navs++);
    await page.evaluate((id) => Family.choose('kid:' + id), KIT);
    await page.evaluate(async () => {
      Family.save('test-game', { x: 'kit-old' }, { fallback: true });
      await Family.load('test-game');
    });
    assert.equal(navs, 0, 'a game that handles switching itself is not reloaded');
    await page.waitForTimeout(2200);
    assert.equal(own.saves[ADDIE + '/test-game'].state.data.x, 'online');
    assert.equal(own.saves[KIT + '/test-game'].state.data.x, 'kit-old');
    assert.equal(await page.evaluate((id) => Family.peek('test-game', 'kid:' + id).x, ADDIE), 'online');
    assert.equal(await page.evaluate(() => Family.player().name), 'Kit');
    // Saving the same old save again (say after a reload) keeps it a fallback; a real change gets a time.
    const times = await page.evaluate((id) => {
      const k = 'family.save.kid:' + id + '.again';
      Family.save('again', { x: 1 }, { player: 'kid:' + id, fallback: true });
      Family.save('again', { x: 1 }, { player: 'kid:' + id });
      const a = JSON.parse(localStorage.getItem(k)).savedAt;
      Family.save('again', { x: 2 }, { player: 'kid:' + id });
      return [a, JSON.parse(localStorage.getItem(k)).savedAt];
    }, ADDIE);
    assert.equal(times[0], 0);
    assert.ok(times[1] > 0);
    // isFallback: true only while an old save brought over has not met an online save or real progress.
    const fb = await page.evaluate((id) => {
      const k = 'kid:' + id;
      Family.save('fb-test', { x: 1 }, { player: k, fallback: true });
      const a = Family.isFallback('fb-test', k);
      Family.save('fb-test', { x: 2 }, { player: k });
      return [a, Family.isFallback('fb-test', k), Family.isFallback('nothing-here', k)];
    }, ADDIE);
    assert.deepEqual(fb, [true, false, false]);
    // Storage full: save says so instead of pretending.
    const full = await page.evaluate((id) => {
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = () => { throw new Error('full'); };
      const r = Family.save('again', { x: 3 }, { player: 'kid:' + id });
      Storage.prototype.setItem = orig;
      return r;
    }, ADDIE);
    assert.equal(full, false);
    // A grown-up signs out mid-game: the kid's game still saves on this device.
    const after = await page.evaluate((id) => {
      localStorage.removeItem('family.kids');
      Family.save('test-game', { x: 'after' }, { player: 'kid:' + id });
      return Family.peek('test-game', 'kid:' + id);
    }, KIT);
    assert.deepEqual(after, { x: 'after' });
    await context.close();
  });

  await test('two devices saving at once: the newest play wins and the other is kept as a backup', async () => {
    const seed = {
      'family.session': JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_at: Date.now() / 1000 + 3600 }),
      'family.player': JSON.stringify({ key: 'kid:' + KIT, id: KIT, name: 'Kit' }),
    };
    const a = await device(browser, cloud, { before: seed });
    await a.page.goto(base);
    await a.page.waitForFunction(() => document.getElementById('whoName').textContent === 'Kit');
    // Meanwhile another device moves the cloud save on.
    cloud.saves[KIT + '/go-bananas'] = { revision: 5, state: { savedAt: 1, data: { best: 2 } } };
    await a.page.evaluate(() => Family.save('go-bananas', { best: 9 }));
    await a.page.waitForFunction(() => !JSON.parse(localStorage.getItem('family.save.kid:11111111-1111-1111-1111-111111111111.go-bananas')).dirty, null, { timeout: 5000 });
    assert.equal(cloud.saves[KIT + '/go-bananas'].state.data.best, 9);
    assert.equal(cloud.saves[KIT + '/go-bananas'].revision, 6);
    const backup = await ls(a.page, 'family.backup.kid:' + KIT + '.go-bananas');
    assert.equal(backup.data.best, 2);
    await a.context.close();
  });

  await test('an older save from a device that was offline does not beat newer play elsewhere', async () => {
    cloud.saves[KIT + '/go-bananas'] = { revision: 3, state: { savedAt: Date.now() + 60000, data: { best: 12 } } };
    const { context, page } = await device(browser, cloud, {
      before: {
        'family.session': JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_at: Date.now() / 1000 + 3600 }),
        'family.player': JSON.stringify({ key: 'kid:' + KIT, id: KIT, name: 'Kit' }),
      },
    });
    await page.goto(base);
    await page.waitForFunction(() => document.getElementById('whoName').textContent === 'Kit');
    // Pretend this device played earlier while offline, then the cloud moved on.
    await page.evaluate(() => {
      localStorage.setItem('family.save.kid:11111111-1111-1111-1111-111111111111.go-bananas',
        JSON.stringify({ data: { best: 4 }, savedAt: Date.now() - 60000, rev: 1, dirty: true }));
      Family.save; // keep linter quiet
    });
    // Trigger an upload of that old record by saving it again with its old time.
    await page.evaluate(() => {
      const k = 'family.save.kid:11111111-1111-1111-1111-111111111111.go-bananas';
      Family.save('go-bananas', { best: 4 });
      const r = JSON.parse(localStorage.getItem(k)); r.savedAt = Date.now() - 60000; r.rev = 1;
      localStorage.setItem(k, JSON.stringify(r));
    });
    await page.waitForFunction(() => !JSON.parse(localStorage.getItem('family.save.kid:11111111-1111-1111-1111-111111111111.go-bananas')).dirty, null, { timeout: 5000 });
    assert.equal(cloud.saves[KIT + '/go-bananas'].state.data.best, 12, 'cloud keeps the newer play');
    assert.equal((await ls(page, 'family.save.kid:' + KIT + '.go-bananas')).data.best, 12);
    assert.equal((await ls(page, 'family.backup.kid:' + KIT + '.go-bananas')).data.best, 4);
    await context.close();
  });

  await test('a save made while the cloud copy is still loading is not lost', async () => {
    cloud.saves[ADDIE + '/go-bananas'] = { revision: 1, state: { savedAt: 1, data: { best: 1 } } };
    cloud.slow = true;
    const { context, page } = await device(browser, cloud, {
      before: {
        'family.session': JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_at: Date.now() / 1000 + 3600 }),
        'family.player': JSON.stringify({ key: 'kid:' + ADDIE, id: ADDIE, name: 'Addie' }),
      },
    });
    await page.goto(base);
    await page.evaluate(() => Family.save('go-bananas', { best: 5 }));
    cloud.slow = false;
    await page.waitForFunction(() => document.getElementById('whoName').textContent === 'Addie');
    assert.equal((await ls(page, 'family.save.kid:' + ADDIE + '.go-bananas')).data.best, 5);
    await page.waitForFunction(() => !JSON.parse(localStorage.getItem('family.save.kid:22222222-2222-2222-2222-222222222222.go-bananas')).dirty, null, { timeout: 5000 });
    assert.equal(cloud.saves[ADDIE + '/go-bananas'].state.data.best, 5);
    await context.close();
  });

  await test('signing out sticks, even if a sign-in refresh was on its way', async () => {
    cloud.slowRefresh = true;
    const { context, page } = await device(browser, cloud, {
      before: {
        'family.session': JSON.stringify({ access_token: 'old', refresh_token: 'ref', expires_at: 1 }),
        'family.kids': JSON.stringify([{ key: 'kid:' + KIT, id: KIT, name: 'Kit' }]),
      },
    });
    await page.goto(base);
    await page.waitForSelector('text=Grown-up: sign out');
    await page.click('text=Grown-up: sign out');
    await page.waitForSelector('text=Grown-up: sign in');
    cloud.slowRefresh = false;
    await page.waitForTimeout(1200);
    assert.equal(await ls(page, 'family.session'), null);
    assert.equal(await ls(page, 'family.kids'), null);
    assert.equal(cloud.logouts, 1);
    await context.close();
  });

  await test('an old best from before family.js does not replace a better online save', async () => {
    cloud.saves[ADDIE + '/go-bananas'] = { revision: 4, state: { savedAt: 100, data: { best: 9 } } };
    const { context, page } = await device(browser, cloud, {
      before: {
        gobananasBest: '2',
        'family.session': JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_at: Date.now() / 1000 + 3600 }),
        'family.player': JSON.stringify({ key: 'kid:' + ADDIE, id: ADDIE, name: 'Addie' }),
      },
    });
    await page.goto(base);
    await page.waitForFunction(() => document.getElementById('whoName').textContent === 'Addie');
    assert.equal((await ls(page, 'family.save.kid:' + ADDIE + '.go-bananas')).data.best, 9);
    await page.waitForTimeout(300);
    assert.equal(cloud.saves[ADDIE + '/go-bananas'].state.data.best, 9);
    await context.close();
  });

  await test('Play waits for the save to load, but not forever', async () => {
    cloud.slow = true;
    const { context, page } = await device(browser, cloud, {
      before: {
        'family.session': JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_at: Date.now() / 1000 + 3600 }),
        'family.player': JSON.stringify({ key: 'kid:' + KIT, id: KIT, name: 'Kit' }),
      },
    });
    await page.goto(base);
    assert.equal(await page.$eval('#playBtn', (b) => b.disabled), true);
    await page.waitForFunction(() => !document.getElementById('playBtn').disabled, null, { timeout: 8000 });
    cloud.slow = false;
    await context.close();
  });

  await test("switching player still uploads the last player's waiting save", async () => {
    const { context, page } = await device(browser, cloud, {
      before: {
        'family.session': JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_at: Date.now() / 1000 + 3600 }),
        'family.kids': JSON.stringify([{ key: 'kid:' + KIT, id: KIT, name: 'Kit' }, { key: 'kid:' + ADDIE, id: ADDIE, name: 'Addie' }]),
        'family.player': JSON.stringify({ key: 'kid:' + KIT, id: KIT, name: 'Kit' }),
      },
    });
    await page.goto(base);
    await page.waitForFunction(() => document.getElementById('whoName').textContent === 'Kit');
    const before = cloud.saves[KIT + '/go-bananas'].revision;
    await page.evaluate(() => Family.save('go-bananas', { best: 33 }));
    await page.click('#whoBtn');
    await Promise.all([page.waitForNavigation(), page.click('.fam-kid >> text=Addie')]);
    await page.waitForFunction(() => !JSON.parse(localStorage.getItem('family.save.kid:11111111-1111-1111-1111-111111111111.go-bananas')).dirty, null, { timeout: 6000 });
    assert.equal(cloud.saves[KIT + '/go-bananas'].state.data.best, 33);
    assert(cloud.saves[KIT + '/go-bananas'].revision > before);
    await context.close();
  });

  await test('a late, out-of-date cloud answer does not undo a newer upload', async () => {
    cloud.saves[ADDIE + '/go-bananas'] = { revision: 1, state: { savedAt: 1, data: { best: 2 } } };
    cloud.staleGet = { revision: 1, state: { savedAt: 1, data: { best: 2 } } };
    const { context, page } = await device(browser, cloud, {
      before: {
        'family.session': JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_at: Date.now() / 1000 + 3600 }),
        'family.player': JSON.stringify({ key: 'kid:' + ADDIE, id: ADDIE, name: 'Addie' }),
        // Already uploaded as revision 2 on an earlier visit.
        ['family.save.kid:' + ADDIE + '.go-bananas']: JSON.stringify({ data: { best: 5 }, savedAt: 50, rev: 2, dirty: false }),
      },
    });
    await page.goto(base);
    await page.waitForFunction(() => document.getElementById('whoName').textContent === 'Addie');
    const rec = await ls(page, 'family.save.kid:' + ADDIE + '.go-bananas');
    assert.equal(rec.data.best, 5);
    assert.equal(rec.rev, 2);
    cloud.staleGet = null;
    await context.close();
  });

  await test('offline: saves stay on the device and the game still works', async () => {
    const { context, page } = await device(browser, null, {
      before: {
        'family.session': JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_at: Date.now() / 1000 + 3600 }),
        'family.player': JSON.stringify({ key: 'kid:' + KIT, id: KIT, name: 'Kit' }),
        ['family.save.kid:' + KIT + '.go-bananas']: JSON.stringify({ data: { best: 7 }, savedAt: 5, rev: 6, dirty: false }),
      },
    });
    await page.goto(base);
    await page.waitForFunction(() => /biggest so far/.test(document.getElementById('best').textContent));
    await page.evaluate(() => Family.save('go-bananas', { best: 8 }));
    const rec = await ls(page, 'family.save.kid:' + KIT + '.go-bananas');
    assert.equal(rec.data.best, 8);
    assert.equal(rec.dirty, true);
    await context.close();
  });

  for (const [w, h, name] of [[390, 700, 'phone'], [1024, 1366, 'ipad']]) {
    await test('picker fits on a ' + name, async () => {
      const context = await browser.newContext({ viewport: { width: w, height: h } });
      await context.route('https://**', (r) => r.abort());
      await context.addInitScript(() => { window.FAMILY_CONFIG = { supabaseAnonKey: 'k' }; });
      const page = await context.newPage();
      await page.goto(base);
      const box = await (await page.waitForSelector('.fam-card')).boundingBox();
      assert(box.x >= 0 && box.x + box.width <= w && box.y >= 0 && box.y + box.height <= h, JSON.stringify(box));
      if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, 'picker-' + name + '.png') });
      await context.close();
    });
  }

  // Ratings: a kid rates a game on the home page, and only the grown-ups' page (with a fresh code) shows it.
  const home = base.replace('go-bananas/', '');
  const signedInAs = (who) => ({
    'family.session': JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_at: Date.now() / 1000 + 3600 }),
    'family.player': JSON.stringify({ key: 'kid:' + who.id, id: who.id, name: who.name }),
    'pandafox.recent': JSON.stringify(['tidecrawl/', 'go-bananas/']),
  });
  for (const [who, url, stars, note] of [[{ id: KIT, name: 'Kit' }, 'go-bananas/', 5, 'More gorillas!'], [{ id: ADDIE, name: 'Addie' }, 'go-bananas/', 3, '']]) {
    await test(`${who.name} rates a game from Keep playing and it goes to the family account`, async () => {
      const { context, page } = await device(browser, cloud, { before: signedInAs(who) });
      await page.goto(home);
      await page.click(`.slot:has(a[href="${url}"]) button.rate`);
      await page.click(`#rate .stars button:nth-child(${stars})`);
      if (note) await page.fill('#rate-note', note);
      await page.click('#rate-send');
      await page.waitForSelector('#rate-who >> text=Dad will see it');
      await page.waitForFunction((k) => !JSON.parse(localStorage.getItem(k)).dirty, `family.save.kid:${who.id}.rate-go-bananas`, { timeout: 5000 });
      const r = cloud.saves[who.id + '/rate-go-bananas'].state.data;
      if (note) await page.waitForFunction((k) => !JSON.parse(localStorage.getItem(k)).dirty, `family.save.kid:${who.id}.note-go-bananas`, { timeout: 5000 });
      assert.equal(r.stars, stars); assert.equal((cloud.saves[who.id + '/note-go-bananas'] || { state: { data: {} } }).state.data.note || '', note); assert.equal(r.game, 'Go Bananas!');
      await page.click('#rate-ok');
      assert.equal(await page.textContent(`.slot:has(a[href="${url}"]) button.rate`), '★'.repeat(stars) + '☆'.repeat(5 - stars));
      await context.close();
    });
  }

  await test("the grown-ups' page asks for a fresh code, then shows every kid's ratings", async () => {
    const { context, page } = await device(browser, cloud, { before: signedInAs({ id: KIT, name: 'Kit' }) });
    await page.goto(home + 'feedback/');
    assert.equal(await page.isVisible('#results'), false, 'nothing shown before the code');
    await page.fill('#email', 'parent@example.com');
    await page.click('#send');
    await page.fill('#code', '123456');
    await page.waitForSelector('#results:not([hidden])');
    const text = await page.textContent('#games');
    assert.match(text, /Go Bananas!/); assert.match(text, /More gorillas!/); assert.match(text, /Addie/); assert.match(text, /4\.0 from 2/);
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, 'feedback.png'), fullPage: true });
    await context.close();
  });

  await test('changing the stars later keeps the note, and the note is never shown again on the home page', async () => {
    const { context, page } = await device(browser, cloud, { before: signedInAs({ id: KIT, name: 'Kit' }) });
    await page.goto(home);
    await page.click('.slot:has(a[href="go-bananas/"]) button.rate');
    assert.equal(await page.inputValue('#rate-note'), '');
    await page.click('#rate .stars button:nth-child(4)');
    await page.click('#rate-send');
    await page.waitForSelector('#rate-who >> text=Dad will see it');
    await page.waitForFunction((k) => !JSON.parse(localStorage.getItem(k)).dirty, 'family.save.kid:' + KIT + '.rate-go-bananas', { timeout: 5000 });
    const r = cloud.saves[KIT + '/rate-go-bananas'].state.data;
    assert.equal(r.stars, 4); assert.equal(cloud.saves[KIT + '/note-go-bananas'].state.data.note, 'More gorillas!');
    await context.close();
  });

  await test('on a slow connection, closing the sheet and rating another game keeps both ratings right', async () => {
    const { context, page } = await device(browser, cloud, { before: signedInAs({ id: ADDIE, name: 'Addie' }) });
    await page.goto(home);
    cloud.slow = true;
    await page.click('.slot:has(a[href="tidecrawl/"]) button.rate');
    await page.click('#rate .stars button:nth-child(2)');
    await page.fill('#rate-note', 'Too scary');
    await page.click('#rate-send');
    await page.click('#rate-later');
    await page.click('.slot:has(a[href="go-bananas/"]) button.rate');
    await page.click('#rate .stars button:nth-child(5)');
    cloud.slow = false;
    await page.click('#rate-send');
    await page.waitForSelector('#rate-who >> text=Dad will see it');
    await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty && r.data.stars === 5; },
      'family.save.kid:' + ADDIE + '.rate-go-bananas', { timeout: 5000 });
    await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, 'family.save.kid:' + ADDIE + '.rate-tidecrawl', { timeout: 5000 });
    await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; }, 'family.save.kid:' + ADDIE + '.note-tidecrawl', { timeout: 5000 });
    assert.equal(cloud.saves[ADDIE + '/rate-tidecrawl'].state.data.stars, 2);
    assert.equal(cloud.saves[ADDIE + '/note-tidecrawl'].state.data.note, 'Too scary');
    assert.equal(cloud.saves[ADDIE + '/rate-go-bananas'].state.data.stars, 5);
    await context.close();
  });

  await test('a rating sent just before leaving the page is saved the next time', async () => {
    const { context, page } = await device(browser, cloud, { before: signedInAs({ id: KIT, name: 'Kit' }) });
    await page.goto(home);
    cloud.slow = true;
    await page.click('.slot:has(a[href="tidecrawl/"]) button.rate');
    await page.click('#rate .stars button:nth-child(3)');
    await page.click('#rate-send');
    await page.goto(home + 'go-bananas/');   // off to play before the save loaded
    cloud.slow = false;
    await page.goto(home);
    await page.waitForFunction((k) => { const r = JSON.parse(localStorage.getItem(k)); return r && !r.dirty; },
      'family.save.kid:' + KIT + '.rate-tidecrawl', { timeout: 8000 });
    assert.equal(cloud.saves[KIT + '/rate-tidecrawl'].state.data.stars, 3);
    assert.deepEqual(await ls(page, 'pandafox.pendingRatings'), []);
    await context.close();
  });

  await test('an older waiting rating does not replace a newer one from another device', async () => {
    cloud.saves[KIT + '/rate-castle-charge'] = { revision: 1, state: { savedAt: Date.now() + 60000, data: { stars: 5, game: 'Castle Charge', url: 'castle-charge/', at: Date.now() + 60000 } } };
    const old = { id: 1, at: Date.now() - 60000, who: 'kid:' + KIT, game: { url: 'castle-charge/', name: 'Castle Charge', img: 'img/castle-charge.png' }, stars: 1, note: '' };
    const { context, page } = await device(browser, cloud, { before: Object.assign(signedInAs({ id: KIT, name: 'Kit' }), { 'pandafox.pendingRatings': JSON.stringify([old]) }) });
    await page.goto(home);
    await page.waitForFunction(() => { const r = JSON.parse(localStorage.getItem('family.save.kid:11111111-1111-1111-1111-111111111111.rate-castle-charge')); return r && r.data.stars === 5; });
    await page.waitForTimeout(300);
    assert.equal(cloud.saves[KIT + '/rate-castle-charge'].state.data.stars, 5);
    await context.close();
  });

  await test('with nobody picked yet, Rate it asks who is playing first', async () => {
    const { context, page } = await device(browser, cloud, { before: { 'pandafox.recent': JSON.stringify(['go-bananas/']) } });
    await page.goto(home);
    await page.click('.slot button.rate');
    await page.click('.fam-kid >> text=Just play');
    await page.click('#rate .stars button:nth-child(2)');
    await page.click('#rate-send');
    await page.waitForSelector('#rate-who >> text=saved on this device only');
    await context.close();
  });

  await test("the grown-ups' page hides the notes again when you leave it", async () => {
    const { context, page } = await device(browser, cloud);
    await page.goto(home + 'feedback/');
    await page.fill('#email', 'parent@example.com');
    await page.click('#send');
    await page.fill('#code', '123456');
    await page.waitForSelector('#results:not([hidden])');
    await page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    assert.equal(await page.isVisible('#results'), false);
    assert.equal(await page.textContent('#games'), '');
    await context.close();
  });

  await test("a kid's own account can't open the grown-ups' page", async () => {
    const kidCloud = fakeCloud();
    const { context, page } = await device(browser, kidCloud);
    await context.route(SUPA + '/rest/v1/rpc/get_my_family', (r) => r.fulfill({ status: 200, contentType: 'application/json',
      body: JSON.stringify([{ role: 'child', member_player_profile_id: KIT, profiles: [{ player_profile_id: KIT, display_name: 'Kit' }] }]) }));
    await page.goto(home + 'feedback/');
    await page.fill('#email', 'kit@example.com');
    await page.click('#send');
    await page.fill('#code', '123456');
    await page.waitForSelector('#err >> text=grown-ups');
    assert.equal(await page.isVisible('#results'), false);
    await context.close();
  });

  await browser.close();
  server.close();
  console.log(`\n${passed} passed`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
