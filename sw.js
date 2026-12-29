// The helper that lets the games work without internet.
//
// Every page on the site starts this one helper for the whole site (see the app block in
// each page's <head>, written by tools/make-apps.py).
// The first time it runs, it saves a copy of the home page, every game listed there, and
// everything those games load (pictures, three.js, fonts). After that:
//   - pages come from the internet when it answers within a few seconds, so new versions
//     show up straight away, and from the saved copy when it doesn't;
//   - code comes from the internet in the same way, so all the pieces of a game are the same version;
//   - pictures come from the saved copy at once and are refreshed in the background.
// Nothing needs to be listed here when a game is added: the helper finds files by reading
// the pages themselves (see findLinks below).

const CACHE = 'kit-addie-games-v2';   // other apps on jsholmes.github.io share cache storage, so keep the name ours
const SCOPE = self.registration.scope;               // https://jsholmes.github.io/games/
const CDN_HOSTS = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'unpkg.com',
  'fonts.googleapis.com', 'fonts.gstatic.com'];
const PAGE_WAIT_MS = 3000;
const MAX_FILES = 2500;   // a safety stop, well above what the games use today (Fastest Fish alone has over 200)

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('kit-addie-games-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
  // Not waited for: pages must not be held up while every game downloads. Every page also
  // asks for this on each visit (the app block in its <head>), so a download cut short is finished later.
  saveEverything();
});

// The home page asks for a fill-in on every visit, so games added later are saved too.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'save-everything') event.waitUntil(saveEverything());
});

// move/ hands saves over to the new website and must never come from a saved copy.
const inScope = (url) => url.startsWith(SCOPE) && !url.startsWith(SCOPE + 'sw.js') && !url.startsWith(SCOPE + 'move/');
const onCdn = (url) => { try { return CDN_HOSTS.includes(new URL(url).hostname); } catch { return false; } };
const storable = (res) => res && res.ok && !res.redirected;

// Cloudflare sends "quiz.html" on to "quiz", and browsers refuse a saved page that was sent on.
// So such a page is saved as a clean copy under its short address, and looked up there too.
const shortAddress = (url) => { const u = new URL(url); u.search = u.hash = ''; u.pathname = u.pathname.replace(/\.html$/, ''); return u.href; };
const sentOnPage = (res, url) => res && res.ok && res.redirected && /\.html$/.test(new URL(url).pathname) && res.url === shortAddress(url);
const cleanCopy = async (res) => new Response(await res.blob(), { status: res.status, headers: res.headers });
const findPage = async (cache, url) => (await cache.match(url, { ignoreSearch: true })) || cache.match(shortAddress(url), { ignoreSearch: true });

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;   // audio seeking goes straight to the network
  const url = req.url;
  if (inScope(url)) {
    const isPage = req.mode === 'navigate' || /\/$|\.html$/.test(new URL(url).pathname);
    const isCode = /\.(?:js|mjs|css|json|webmanifest)$/.test(new URL(url).pathname);
    event.respondWith(isPage || isCode ? networkFirst(event, req) : savedFirst(event, req, true));
  } else if (onCdn(url)) {
    // Font style sheets change now and then; everything else on a CDN has the version in its address.
    event.respondWith(savedFirst(event, req, url.startsWith('https://fonts.googleapis.com/')));
  }
});

async function networkFirst(event, req) {
  const cache = await caches.open(CACHE);
  // 'no-cache' asks the website "has this changed?" every time. Without it the browser hands
  // back its own old copy for hours after an update. Pages opened by hand can't be asked that way.
  const fromNet = fetch(req, req.mode === 'navigate' ? undefined : { cache: 'no-cache' }).then((res) => {
    if (storable(res)) cache.put(req.url, res.clone());
    return res;
  });
  event.waitUntil(fromNet.catch(() => {}));
  const quick = await Promise.race([
    fromNet.catch(() => null),
    new Promise((resolve) => setTimeout(resolve, PAGE_WAIT_MS, null)),
  ]);
  if (quick && (quick.ok || quick.type === 'opaqueredirect')) return quick;   // the browser follows a "sent on" answer itself
  const saved = await findPage(cache, req.url);
  if (saved) return saved;
  if (quick) return quick;                 // a real error page (say a 404) when nothing is saved
  if (req.mode !== 'navigate' && !/\/$|\.html$/.test(new URL(req.url).pathname)) return fromNet;   // a missing piece of code is just missing
  return fromNet.catch(() => new Response(
    '<!doctype html><meta name="viewport" content="width=device-width"><title>No internet</title>' +
    '<p style="font:24px system-ui;text-align:center;margin-top:30vh">This game hasn\'t been saved yet.<br>' +
    'Open it once with internet, then it works without.</p>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
}

async function savedFirst(event, req, refresh) {
  const cache = await caches.open(CACHE);
  let saved = await cache.match(req.url);
  // A page that gives a file's fingerprint (integrity) gets a saved copy only if it still matches,
  // so a bad download is thrown away and fetched again instead of being kept forever.
  if (saved && req.integrity && !(await matches(saved.clone(), req.integrity))) {
    await cache.delete(req.url);
    saved = null;
  }
  if (saved && !refresh) return saved;   // versioned CDN files never change, so don't ask again
  const fromNet = fetch(req).then((res) => {
    // A no-cors answer can't be read, and would break a later cors request for the same file.
    if (storable(res) && res.type !== 'opaque') cache.put(req.url, res.clone());
    return res;
  });
  if (saved) {
    event.waitUntil(fromNet.catch(() => {}));
    return saved;
  }
  return fromNet;
}

async function matches(res, integrity) {
  const bytes = await res.arrayBuffer();
  let known = false;
  for (const want of integrity.split(/\s+/)) {
    const [alg, hash] = want.split(/-(.*)/s);
    const name = { sha256: 'SHA-256', sha384: 'SHA-384', sha512: 'SHA-512' }[alg];
    if (!name) continue;
    known = true;
    const got = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest(name, bytes))));
    if (got === hash) return true;
  }
  return !known;
}

// ---- Saving everything ----

let saving = null;
function saveEverything() {
  if (!saving) saving = fill().finally(() => { saving = null; });
  return saving;
}

async function fill() {
  const cache = await caches.open(CACHE);
  const seen = new Set([SCOPE]);
  const queue = [{ url: SCOPE, depth: 0 }];
  let saved = 0, missing = 0;   // missing: CDN code (three.js, fonts) that could not be saved
  const worker = async () => {
    while (queue.length) {
      const { url, depth } = queue.shift();
      let res = await cache.match(url) || (/\.html$/.test(new URL(url).pathname) && await cache.match(shortAddress(url)));
      if (!res) {
        let unreachable = false;   // a 404 just means a wrong guess; no answer or a server error means try again later
        try {
          res = await fetch(url, { mode: inScope(url) ? 'same-origin' : 'cors', credentials: 'omit',
            signal: AbortSignal.timeout(30000) });
          if (res.status >= 500) unreachable = true;
          if (sentOnPage(res, url)) {
            res = await cleanCopy(res);
            await cache.put(shortAddress(url), res.clone());
          } else if (storable(res)) await cache.put(url, res.clone()); else res = null;
        } catch { res = null; unreachable = true; }
        if (!res && unreachable && onCdn(url)) missing++;
      }
      if (!res) continue;
      saved++;
      const type = res.headers.get('content-type') || '';
      if (depth < 4 && /html|javascript|css/.test(type)) {
        for (const link of findLinks(await res.text(), url)) {
          if (seen.size >= MAX_FILES || seen.has(link)) continue;
          seen.add(link);
          queue.push({ url: link, depth: depth + 1 });
        }
      }
    }
  };
  // A few at a time. Workers that find the queue empty stop early, so keep starting them
  // until a round adds nothing new.
  while (queue.length) await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  for (const client of await self.clients.matchAll()) client.postMessage({ type: 'saved', files: saved, missing });
}

// Reads a page, script or style sheet and picks out the addresses of files it loads:
// anything quoted (or in url(...)) that looks like a file or a folder on this site,
// or a file on one of the CDNs above. Guesses that turn out wrong just fail to download.
const FILE = /\.(?:html|js|mjs|css|json|png|jpe?g|gif|webp|svg|mp3|ogg|wav|m4a|glb|gltf|woff2?|ttf)(?:\?.*)?$/i;
function findLinks(text, base) {
  const out = new Set();
  for (const m of text.matchAll(/["'`(]([^"'`()\s<>{}\\]{1,300})["'`)]/g)) {
    const raw = m[1].replace(/&amp;/g, '&');
    if (/^(?:#|data:|blob:|javascript:|mailto:|\/\/)/.test(raw)) continue;
    const absolute = /^https?:/.test(raw);
    if (!absolute && !FILE.test(raw) && !/^[\w\-./]*\/$/.test(raw)) continue;
    let url;
    try { url = new URL(raw, base); } catch { continue; }
    url.hash = '';
    const href = url.href;
    const cdnFile = onCdn(href) && (FILE.test(url.pathname) || url.pathname === '/css2' || url.pathname === '/css');
    if (inScope(href) || cdnFile) out.add(href);
  }
  return out;
}
