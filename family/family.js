/*
  family.js — one "Who's playing?" picker and one save system for every game.

  A grown-up signs in once per device with a code sent to their email. After that,
  each kid just taps their name. Saves are kept on the device straight away and
  copied to the family's Brainblades account in the background, so a kid's game
  follows them from the iPad to the iMac. "Just play" keeps everything on the
  device, like the games always did.

  How a game uses it:

    <script src="../family/family.js"></script>
    ...
    const save = await Family.load('go-bananas', { legacy: () => oldSaveOrNull });
    Family.save('go-bananas', { best: 3 });

  Family.load waits for someone to pick a player. Family.player() says who it is.
  Kids and sign-in live in the Brainblades family account (Supabase), and saves go
  to the Brainblades server's per-game save route. See family/README.md.
*/
(function () {
  'use strict';
  if (window.Family) return;

  const CONFIG = Object.assign(
    {
      supabaseUrl: 'https://ewyrannakvccsvuuvtpy.supabase.co',
      // The Brainblades Supabase "publishable" key. It is meant to be public (it is the
      // key web pages use). Blank means saves stay on the device.
      supabaseAnonKey: 'sb_publishable_jwRAxKNxaDfuDMI1ouWhRQ_o3hhMXVY',
      apiBase: 'https://brainblades-api.prue-starfield-cloudflare.workers.dev',
    },
    window.FAMILY_CONFIG || {},
  );
  const cloudOn = () => !!CONFIG.supabaseAnonKey;
  const PRE = 'family.';
  const GUEST = { key: 'guest', id: null, name: 'Just play', guest: true };
  const COLORS = ['#ff7a59', '#4fa9ff', '#4cbf5a', '#b36bff', '#f2a516', '#ff5a9e', '#21b5a5'];

  // ---------- little helpers ----------
  const store = {
    get(k) {
      try {
        const v = localStorage.getItem(PRE + k);
        return v == null ? null : JSON.parse(v);
      } catch (e) {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(PRE + k, JSON.stringify(v));
        return true;
      } catch (e) {
        return false;
      }
    },
    del(k) {
      try {
        localStorage.removeItem(PRE + k);
      } catch (e) {}
    },
  };
  const now = () => Date.now();
  const checkGameId = (id) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id === 'brainblades') throw new Error('Bad game id: ' + id);
    return id;
  };
  async function http(url, opts) {
    const res = await fetch(url, opts);
    let body = null;
    try {
      body = await res.json();
    } catch (e) {}
    if (!res.ok) {
      const err = new Error((body && (body.error_description || body.msg || body.error || body.message)) || 'HTTP ' + res.status);
      err.status = res.status;
      throw err;
    }
    return body;
  }

  // ---------- grown-up sign-in (Supabase email code) ----------
  const authHeaders = () => ({ apikey: CONFIG.supabaseAnonKey, 'Content-Type': 'application/json' });
  function keepSession(s, email) {
    const session = {
      access_token: s.access_token,
      refresh_token: s.refresh_token,
      expires_at: s.expires_at || Math.floor(now() / 1000) + (s.expires_in || 3600),
      email: email || (s.user && s.user.email) || (store.get('session') || {}).email || '',
    };
    store.set('session', session);
    return session;
  }
  async function sendCode(email) {
    // create_user:false — only grown-ups who already have a Brainblades account can sign in.
    await http(CONFIG.supabaseUrl + '/auth/v1/otp', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ email, create_user: false }),
    });
  }
  async function verifyCode(email, code) {
    const s = await http(CONFIG.supabaseUrl + '/auth/v1/verify', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ type: 'email', email, token: String(code).trim() }),
    });
    keepSession(s, email);
  }
  let refreshing = null;
  let authGen = 0; // goes up on sign-out, so late replies can't sign the device back in
  async function accessToken() {
    const s = store.get('session');
    if (!s) return null;
    if (s.expires_at - 60 > now() / 1000) return s.access_token;
    if (!refreshing) {
      const gen = authGen;
      refreshing = http(CONFIG.supabaseUrl + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ refresh_token: s.refresh_token }),
      })
        .then((n) => {
          if (gen !== authGen) throw new Error('signed out');
          return keepSession(n).access_token;
        })
        .catch((e) => {
          if (e.status === 400 || e.status === 401) store.del('session'); // signed out elsewhere
          throw e;
        })
        .finally(() => (refreshing = null));
    }
    return refreshing;
  }
  function signOut() {
    authGen++;
    const s = store.get('session');
    if (s && s.access_token) {
      // Also end the session on the server, so its refresh token stops working.
      fetch(CONFIG.supabaseUrl + '/auth/v1/logout?scope=local', {
        method: 'POST',
        headers: Object.assign(authHeaders(), { Authorization: 'Bearer ' + s.access_token }),
      }).catch(() => {});
    }
    store.del('session');
    store.del('kids');
    const p = store.get('player');
    if (p && !p.guest) store.del('player');
  }

  // ---------- the family's kids ----------
  async function fetchKids() {
    const gen = authGen;
    const token = await accessToken();
    if (!token) return [];
    const rows = await http(CONFIG.supabaseUrl + '/rest/v1/rpc/get_my_family', {
      method: 'POST',
      headers: Object.assign(authHeaders(), { Authorization: 'Bearer ' + token }),
      body: '{}',
    });
    const fam = Array.isArray(rows) ? rows[0] : rows;
    if (!fam) return [];
    store.set('role', fam.role || null);
    let kids = (fam.profiles || []).filter((p) => p.player_profile_id);
    // A child's own account may only play as that child.
    if (fam.role === 'child' && fam.member_player_profile_id)
      kids = kids.filter((p) => p.player_profile_id === fam.member_player_profile_id);
    kids = kids.map((p, i) => ({
      key: 'kid:' + p.player_profile_id,
      id: p.player_profile_id,
      name: p.display_name,
      skin: p.character_skin,
      color: COLORS[i % COLORS.length],
    }));
    if (gen !== authGen) return [];
    store.set('kids', kids);
    return kids;
  }

  // ---------- who is playing ----------
  let current = store.get('player');
  const waiting = [];
  const listeners = [];
  function choose(p) {
    const changed = !!current && current.key !== p.key; // a switch, not the first pick
    current = { key: p.key, id: p.id, name: p.name, guest: !!p.guest, color: p.color };
    store.set('player', current);
    updateChip();
    while (waiting.length) waiting.shift()(current);
    // Unless the game handles it, a switch reloads the page so the right save loads.
    // (Checked at switch time: a game's own script may run after a timer would.)
    if (changed) (listeners.length ? listeners : [() => location.reload()]).forEach((f) => f(current));
  }
  function whenPlayer() {
    if (current) return Promise.resolve(current);
    return new Promise((res) => {
      waiting.push(res);
      showPicker();
    });
  }

  // ---------- saves ----------
  const recKey = (who, gameId) => 'save.' + who + '.' + gameId;
  const savePath = (who, gameId) =>
    CONFIG.apiBase + '/api/v1/learning/learners/' + encodeURIComponent(who.id) + '/games/' + gameId + '/state';
  async function cloudGet(who, gameId) {
    const token = await accessToken();
    if (!token) return null;
    return http(savePath(who, gameId), { headers: { Authorization: 'Bearer ' + token } });
  }
  async function cloudPut(who, gameId, rec, keepalive) {
    const token = await accessToken();
    if (!token) return null;
    return http(savePath(who, gameId), {
      method: 'PUT',
      keepalive: !!keepalive,
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ expectedRevision: rec.rev || 0, state: { savedAt: rec.savedAt, data: rec.data } }),
    });
  }
  const usesCloud = (who) => cloudOn() && who && !who.guest && who.id;

  async function load(gameId, opts) {
    checkGameId(gameId);
    opts = opts || {};
    const who = await whenPlayer();
    const k = recKey(who.key, gameId);
    let rec = store.get(k);
    // An old save from before family.js goes to the first player who opens the game here.
    if (!rec && opts.legacy && !store.get('legacy.' + gameId)) {
      let old = null;
      try {
        old = opts.legacy();
      } catch (e) {}
      store.set('legacy.' + gameId, who.key);
      if (old != null) {
        // savedAt 0: an old save only counts if there is no online save for this player yet.
        rec = { data: old, savedAt: 0, rev: 0, dirty: true };
        store.set(k, rec);
      }
    }
    if (usesCloud(who)) {
      try {
        // Don't keep a kid waiting on a slow connection: after 5 seconds, play from the device copy.
        const cloud = await Promise.race([
          cloudGet(who, gameId),
          new Promise((_, no) => setTimeout(() => no(new Error('slow')), CONFIG.loadTimeoutMs || 5000)),
        ]);
        rec = store.get(k) || rec; // the game may have saved while we waited
        // An answer older than what this device has already uploaded is out of date: ignore it.
        if (cloud && !(rec && cloud.revision < (rec.rev || 0))) {
          const cs = cloud.state && typeof cloud.state === 'object' ? cloud.state : null;
          const cloudAt = cs ? cs.savedAt || 0 : 0;
          const both = cs && rec && rec.dirty && rec.rev !== cloud.revision && merges[gameId] ? joined(gameId, rec.data, cs.data) : null;
          if (both != null) {
            // Both copies moved on: keep one save holding both, and upload it.
            store.set('backup.' + who.key + '.' + gameId, { data: cs.data, savedAt: cloudAt });
            rec = { data: both, savedAt: Math.max(Date.now(), cloudAt + 1), rev: cloud.revision, dirty: true, joinable: true };
          } else if (cs && (!rec || !rec.dirty || cloudAt > rec.savedAt)) {
            if (rec && rec.dirty) store.set('backup.' + who.key + '.' + gameId, rec);
            rec = { data: cs.data, savedAt: cloudAt, rev: cloud.revision, dirty: false };
          } else if (rec) {
            if (cs && rec.rev !== cloud.revision) store.set('backup.' + who.key + '.' + gameId, { data: cs.data, savedAt: cloudAt });
            rec.rev = cloud.revision;
          }
          if (rec) store.set(k, rec);
        }
      } catch (e) {
        /* offline: play from the device copy and upload later */
      }
      if (rec && rec.dirty) schedule(who, gameId, 0);
    }
    return rec ? rec.data : null;
  }

  // opts.fallback: an old save brought over from before. It only counts if there is no online save yet.
  // opts.player: save for this player key instead of whoever is playing now (a game switching players saves the one leaving).
  function save(gameId, data, opts) {
    checkGameId(gameId);
    const pk = opts && opts.player;
    const who = pk
      ? pk === 'guest'
        ? GUEST
        : (store.get('kids') || []).find((k) => k.key === pk) || (/^kid:/.test(pk) ? { key: pk, id: pk.slice(4) } : null) // still saved here after signing out
      : current;
    if (!who) return false;
    const k = recKey(who.key, gameId);
    const old = store.get(k) || {};
    // Saving the same thing again keeps its time, so an old save brought over (time 0) stays a fallback
    // until the game really changes, even after a reload.
    const same = old.data !== undefined && JSON.stringify(old.data) === JSON.stringify(data);
    if (same && !old.dirty) return true;
    // false: this device would not keep it (storage full or blocked)
    const rec = { data, savedAt: opts && opts.fallback ? 0 : same ? old.savedAt : now(), rev: old.rev || 0, dirty: true };
    if (merges[gameId]) rec.joinable = true; // only a page that knows how to join it may upload it (see push)
    if (!store.set(k, rec)) return false;
    if (usesCloud(who)) schedule(who, gameId, 1500);
    return true;
  }

  const timers = {};
  const replaced = []; // games told when a newer save from another device replaces theirs
  const merges = {}; // gameId -> fn(a, b): joins two copies of a save (Family.merge)
  const tell = (key, gameId, data) => replaced.forEach((f) => { try { f({ key, gameId, data }); } catch (e) {} });
  function joined(gameId, a, b) {
    try { const d = merges[gameId](a, b); return d == null ? null : d; } catch (e) { return null; }
  }
  const busy = {};
  function schedule(who, gameId, wait) {
    const id = who.key + '|' + gameId;
    clearTimeout(timers[id]);
    timers[id] = setTimeout(() => push(who, gameId), wait);
  }
  async function push(who, gameId, keepalive) {
    const id = who.key + '|' + gameId;
    if (busy[id]) return schedule(who, gameId, 1000);
    const k = recKey(who.key, gameId);
    const rec = store.get(k);
    if (!rec || !rec.dirty) return;
    // A save that can be joined waits for its own game's page, which knows how (another page would pick a winner).
    if (rec.joinable && !merges[gameId]) return;
    busy[id] = true;
    try {
      let res;
      try {
        res = await cloudPut(who, gameId, rec, keepalive);
      } catch (e) {
        if (e.status !== 409) throw e;
        // Another device saved in between. The newest play wins; the other is kept as a backup.
        const cloud = await cloudGet(who, gameId);
        const cs = cloud && cloud.state && typeof cloud.state === 'object' ? cloud.state : null;
        const latest0 = store.get(k) || rec;
        const both = cs && merges[gameId] ? joined(gameId, latest0.data, cs.data) : null;
        if (both != null) {
          // The game can join the two: keep one save holding both, tell the game, and upload it.
          store.set('backup.' + who.key + '.' + gameId, cs);
          store.set(k, { data: both, savedAt: Math.max(Date.now(), (cs.savedAt || 0) + 1), rev: cloud.revision, dirty: true, joinable: true });
          if (JSON.stringify(both) !== JSON.stringify(latest0.data)) tell(who.key, gameId, both);
          schedule(who, gameId, 0);
          return;
        }
        if (cs && (cs.savedAt || 0) > rec.savedAt) {
          store.set('backup.' + who.key + '.' + gameId, rec);
          const latest = store.get(k);
          if (latest && latest.savedAt === rec.savedAt) {
            store.set(k, { data: cs.data, savedAt: cs.savedAt, rev: cloud.revision, dirty: false });
            tell(who.key, gameId, cs.data);
          }
          else if (latest) {
            store.set(k, Object.assign(latest, { rev: cloud.revision }));
            schedule(who, gameId, 0);
          }
          return;
        }
        if (cs) store.set('backup.' + who.key + '.' + gameId, cs);
        rec.rev = cloud ? cloud.revision : 0;
        res = await cloudPut(who, gameId, rec, keepalive);
      }
      if (!res) return;
      const latest = store.get(k);
      if (latest && latest.savedAt === rec.savedAt) store.set(k, Object.assign(latest, { rev: res.revision, dirty: false }));
      else if (latest) {
        latest.rev = res.revision;
        store.set(k, latest);
        schedule(who, gameId, 0);
      }
    } catch (e) {
      schedule(who, gameId, 30000); // offline or server trouble: try again in a bit
    } finally {
      busy[id] = false;
    }
  }
  const kidFromKey = (key) => ({ key, id: key.slice(4) });
  // Upload waiting saves for every player, not just the one playing now.
  function flushAll() {
    if (!cloudOn()) return;
    for (const id of Object.keys(timers)) {
      const [key, gameId] = id.split('|');
      clearTimeout(timers[id]);
      push(kidFromKey(key), gameId, true);
    }
  }
  // After a reload or a player switch, pick up saves that never reached the cloud.
  function resumePending() {
    if (!cloudOn() || !store.get('session')) return;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const m = /^family\.save\.(kid:[^.]+)\.([a-z0-9-]+)$/.exec(localStorage.key(i) || '');
        if (!m) continue;
        const rec = store.get('save.' + m[1] + '.' + m[2]);
        if (rec && rec.dirty) schedule(kidFromKey(m[1]), m[2], 2000);
      }
    } catch (e) {}
  }
  setTimeout(resumePending, 0);
  addEventListener('pagehide', flushAll);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushAll();
  });

  // ---------- the picker ----------
  const CSS = `
  .fam-wrap{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;
    background:rgba(20,30,50,.55);padding:12px;font-family:system-ui,-apple-system,'Nunito',sans-serif;touch-action:pan-y;
    -webkit-user-select:none;user-select:none}
  .fam-card{background:#fffaf0;color:#2b2233;border-radius:26px;padding:18px 18px 14px;width:min(560px,100%);
    max-height:calc(100% - 8px);overflow:auto;-webkit-overflow-scrolling:touch;text-align:center;
    box-shadow:0 8px 0 rgba(0,0,0,.15),0 18px 40px rgba(0,0,0,.3)}
  .fam-card h2{margin:4px 0 12px;font-size:clamp(24px,6vw,34px);line-height:1.1}
  .fam-card p{margin:6px 0 10px;font-size:16px}
  .fam-kids{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:10px;margin:6px 0 12px}
  .fam-kid{border:none;border-radius:20px;padding:14px 8px;background:#fff;box-shadow:0 4px 0 rgba(0,0,0,.12);cursor:pointer;
    font:inherit;font-size:20px;font-weight:800;color:#2b2233;min-height:56px}
  .fam-kid:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.12)}
  .fam-kid.on{outline:4px solid #4fa9ff}
  .fam-face{display:flex;align-items:center;justify-content:center;width:64px;height:64px;margin:0 auto 8px;border-radius:50%;
    color:#fff;font-size:34px;font-weight:900}
  .fam-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:6px}
  .fam-btn{border:none;border-radius:16px;padding:12px 18px;min-height:48px;font:inherit;font-size:17px;font-weight:800;cursor:pointer;
    background:#e9e2d4;color:#2b2233}
  .fam-btn.go{background:#4cbf5a;color:#fff}
  .fam-in{font:inherit;font-size:20px;padding:12px 14px;border-radius:14px;border:3px solid #d8cfbf;width:100%;max-width:340px;
    margin:4px 0 8px;-webkit-user-select:text;user-select:text}
  .fam-in.code{letter-spacing:8px;text-align:center;max-width:220px}
  .fam-err{color:#c0392b;font-weight:800;min-height:1.2em}
  .fam-small{font-size:14px;opacity:.75}
  .fam-chip{position:fixed;z-index:2147482000;right:calc(8px + env(safe-area-inset-right));bottom:calc(8px + env(safe-area-inset-bottom));
    border:none;border-radius:999px;padding:6px 12px 6px 6px;display:flex;align-items:center;gap:6px;
    background:rgba(255,250,240,.92);color:#2b2233;font:800 15px system-ui,-apple-system,sans-serif;
    box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:pointer;touch-action:manipulation}
  .fam-chip i{display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;color:#fff;font-style:normal}
  `;
  let styled = false;
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function face(p, size) {
    const f = el('span', 'fam-face', p.guest ? '🎮' : (p.name || '?').trim().charAt(0).toUpperCase());
    f.style.background = p.guest ? '#9aa5b1' : p.color || COLORS[0];
    if (size) {
      f.style.width = f.style.height = size + 'px';
      f.style.fontSize = size * 0.55 + 'px';
    }
    return f;
  }
  let wrap = null;
  const closed = [];
  function closePicker() {
    const was = !!wrap;
    if (wrap) wrap.remove();
    wrap = null;
    // A game that lists the kids itself redraws them (a grown-up may have signed in or out).
    if (was) closed.forEach((f) => { try { f(); } catch (e) {} });
  }
  function ensureStyle() {
    if (styled) return;
    styled = true;
    const s = el('style');
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  function showPicker() {
    ensureStyle();
    if (!document.body) return addEventListener('DOMContentLoaded', showPicker, { once: true });
    closePicker();
    wrap = el('div', 'fam-wrap');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-label', "Who's playing?");
    // Keep taps on the picker away from the game underneath.
    ['pointerdown', 'touchstart', 'keydown', 'mousedown'].forEach((t) => wrap.addEventListener(t, (e) => e.stopPropagation()));
    const card = el('div', 'fam-card');
    wrap.appendChild(card);
    document.body.appendChild(wrap);
    drawKids(card);
  }
  function drawKids(card) {
    card.innerHTML = '';
    card.appendChild(el('h2', null, "Who's playing?"));
    const grid = el('div', 'fam-kids');
    const signedIn = !!store.get('session');
    const kids = store.get('kids') || [];
    const add = (p) => {
      const b = el('button', 'fam-kid' + (current && current.key === p.key ? ' on' : ''));
      b.appendChild(face(p));
      b.appendChild(document.createTextNode(p.name));
      b.onclick = () => {
        closePicker();
        choose(p);
      };
      grid.appendChild(b);
    };
    kids.forEach(add);
    add(GUEST);
    card.appendChild(grid);
    const row = el('div', 'fam-row');
    if (cloudOn()) {
      if (signedIn) {
        const refresh = el('button', 'fam-btn', 'Refresh names');
        refresh.onclick = async () => {
          refresh.textContent = 'Looking…';
          try {
            await fetchKids();
          } catch (e) {}
          drawKids(card);
        };
        row.appendChild(refresh);
        const out = el('button', 'fam-btn', 'Grown-up: sign out');
        out.onclick = () => {
          signOut();
          drawKids(card);
        };
        row.appendChild(out);
      } else {
        const sign = el('button', 'fam-btn', 'Grown-up: sign in');
        sign.onclick = () => drawEmail(card);
        row.appendChild(sign);
      }
    }
    if (current) {
      const back = el('button', 'fam-btn', 'Close');
      back.onclick = closePicker;
      row.appendChild(back);
    }
    card.appendChild(row);
    if (cloudOn())
      card.appendChild(
        el(
          'p',
          'fam-small',
          signedIn
            ? 'Signed in as ' + ((store.get('session') || {}).email || 'a grown-up') + '. Saves follow each kid to other devices.'
            : '"Just play" saves on this device only. A grown-up can sign in so saves follow each kid.',
        ),
      );
    // Quietly refresh the list of kids while the picker is open.
    if (signedIn && !card.dataset.fetched) {
      card.dataset.fetched = '1';
      fetchKids()
        .then((list) => {
          if (wrap && wrap.contains(card) && JSON.stringify(list) !== JSON.stringify(kids)) drawKids(card);
        })
        .catch(() => {});
    }
  }
  function drawEmail(card) {
    card.innerHTML = '';
    card.appendChild(el('h2', null, 'Grown-up sign in'));
    card.appendChild(el('p', null, 'Use the email of your Brainblades family account. We will send a 6-digit code.'));
    const input = el('input', 'fam-in');
    input.type = 'email';
    input.autocomplete = 'email';
    input.placeholder = 'you@example.com';
    input.value = (store.get('session') || {}).email || store.get('lastEmail') || '';
    card.appendChild(input);
    const err = el('div', 'fam-err');
    card.appendChild(err);
    const row = el('div', 'fam-row');
    const back = el('button', 'fam-btn', 'Back');
    back.onclick = () => drawKids(card);
    const go = el('button', 'fam-btn go', 'Send code');
    const send = async () => {
      const email = input.value.trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) return (err.textContent = 'That email looks wrong.');
      go.disabled = true;
      go.textContent = 'Sending…';
      try {
        await sendCode(email);
        store.set('lastEmail', email);
        drawCode(card, email);
      } catch (e) {
        err.textContent = e.status === 429 ? 'Too many tries. Wait a minute.' : "Couldn't send a code. Is this the family's email?";
        go.disabled = false;
        go.textContent = 'Send code';
      }
    };
    go.onclick = send;
    input.onkeydown = (e) => {
      if (e.key === 'Enter') send();
    };
    row.appendChild(back);
    row.appendChild(go);
    card.appendChild(row);
    setTimeout(() => input.focus(), 50);
  }
  function drawCode(card, email) {
    card.innerHTML = '';
    card.appendChild(el('h2', null, 'Check your email'));
    card.appendChild(el('p', null, 'Type the code we sent to ' + email + '.'));
    const input = el('input', 'fam-in code');
    input.inputMode = 'numeric';
    input.autocomplete = 'one-time-code';
    input.maxLength = 10;
    card.appendChild(input);
    const err = el('div', 'fam-err');
    card.appendChild(err);
    const row = el('div', 'fam-row');
    const back = el('button', 'fam-btn', 'Back');
    back.onclick = () => drawEmail(card);
    const go = el('button', 'fam-btn go', 'Sign in');
    const verify = async () => {
      go.disabled = true;
      go.textContent = 'Checking…';
      try {
        await verifyCode(email, input.value);
        try {
          await fetchKids();
        } catch (e) {}
        drawKids(card);
      } catch (e) {
        err.textContent = 'That code did not work. Try again.';
        go.disabled = false;
        go.textContent = 'Sign in';
      }
    };
    go.onclick = verify;
    input.oninput = () => {
      if (input.value.replace(/\D/g, '').length === 6) verify();
    };
    row.appendChild(back);
    row.appendChild(go);
    card.appendChild(row);
    setTimeout(() => input.focus(), 50);
  }

  // A small name badge in the corner. Tap it to switch player.
  let chip = null;
  let chipWanted = true;
  function updateChip() {
    if (!chipWanted || !current) return;
    ensureStyle();
    if (!document.body) return addEventListener('DOMContentLoaded', updateChip, { once: true });
    if (!chip) {
      chip = el('button', 'fam-chip');
      chip.setAttribute('aria-label', 'Switch player');
      ['pointerdown', 'touchstart', 'mousedown'].forEach((t) => chip.addEventListener(t, (e) => e.stopPropagation()));
      chip.onclick = (e) => {
        e.stopPropagation();
        showPicker();
      };
      document.body.appendChild(chip);
    }
    chip.innerHTML = '';
    const i = el('i', null, current.guest ? '🎮' : (current.name || '?').charAt(0).toUpperCase());
    i.style.background = current.guest ? '#9aa5b1' : current.color || COLORS[0];
    chip.appendChild(i);
    chip.appendChild(document.createTextNode(current.name));
  }

  window.Family = {
    load,
    save,
    player: () => current,
    whenPlayer,
    // For games with their own "who's playing" screen: the family's kids as last fetched
    // (only when a grown-up is signed in), and a way to pick one of them, or 'guest'.
    kids: () => (store.get('session') ? store.get('kids') || [] : []),
    choose(key) {
      const p = key === 'guest' ? GUEST : (store.get('kids') || []).find((k) => k.key === key);
      if (p) choose(p);
      return !!p;
    },
    // A copy of a player's save on this device, without waiting (null if none here yet).
    peek(gameId, key) {
      const rec = store.get(recKey(key, checkGameId(gameId)));
      return rec ? rec.data : null;
    },
    // For games whose progress can be joined (like stars per level): fn(a, b) returns one save
    // holding both. When two devices disagree, the joined save is kept instead of picking a winner.
    merge(gameId, fn) {
      merges[checkGameId(gameId)] = fn;
    },
    // True while a player's save on this device is an old one brought over with { fallback: true }
    // that has not been checked against an online save yet. A game reopening it should keep saving
    // it as a fallback until the kid makes real progress, so it can't beat a newer online game.
    isFallback(gameId, key) {
      const rec = store.get(recKey(key, checkGameId(gameId)));
      return !!(rec && rec.dirty && !rec.savedAt);
    },
    showPicker,
    // Called with { key, gameId, data } when a newer save from another device replaced a player's save here.
    // A game that keeps its save in memory should switch to data, so its next save does not undo it.
    onSaveReplaced(fn) {
      replaced.push(fn);
    },
    // Called whenever the picker closes, for games that show the kids themselves:
    // a grown-up may have signed in or out there without picking anyone.
    onPickerClose(fn) {
      closed.push(fn);
    },
    // Called with the new player after a switch. Default: reload the page so the game starts fresh.
    onPlayerChange(fn) {
      listeners.push(fn);
    },
    // Hide the corner badge (for games that show the player themselves).
    hideBadge() {
      chipWanted = false;
      if (chip) chip.remove();
      chip = null;
    },
    signedIn: () => !!store.get('session'),
    // For grown-up pages (like feedback/): sign in with an emailed code, then read
    // one save of every kid in the family. Kids' own accounts only ever see themselves.
    sendCode,
    verifyCode,
    // gameIds: a list. Gives back each kid with { data: { gameId: save or null } }.
    async readFamily(gameIds) {
      gameIds.forEach(checkGameId);
      const kids = await fetchKids();
      if (store.get('role') === 'child') throw new Error('Grown-ups only');
      return Promise.all(
        kids.map(async (kid) => {
          const data = {};
          await Promise.all(
            gameIds.map(async (gameId) => {
              const cloud = await cloudGet(kid, gameId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
              const st = cloud && cloud.state && typeof cloud.state === 'object' ? cloud.state : null;
              data[gameId] = st ? st.data : null;
            }),
          );
          return { id: kid.id, name: kid.name, color: kid.color, data };
        }),
      );
    },
    config: CONFIG,
  };
  if (current) updateChip();
})();
