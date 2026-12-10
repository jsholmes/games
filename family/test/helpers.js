// Shared by the family.js tests: a tiny web server for the repo, a pretend
// sign-in + save server, and a "device" (a fresh browser profile).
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
  // Games that draw with three.js load it from cdnjs, which tests can't reach: THREE_JS=<path to three.min.js r128> serves a copy.
  if (process.env.THREE_JS) await context.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', (r) =>
    r.fulfill({ path: process.env.THREE_JS, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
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

module.exports = { ROOT, SUPA, API, KIT, ADDIE, serve, fakeCloud, device, ls, kidButtons };
