// Records the short gameplay clips the home page plays when you point at a game.
//
// It opens each game in a headless browser, gets past the start screen, plays for a while
// with pretend key presses and taps, and keeps three short moments as one small looping
// video in img/clips/<game>.mp4 (plus a contact sheet in /tmp/clips-check/ to look at).
//
// Setup, once:
//   - serve a folder that holds this repo as games/ and, for Kit's and Addie's games that
//     live in their own repos, cat-attack/ and best-tree-friends/ next to it:
//       mkdir -p /tmp/site && cd /tmp/site && ln -s ~/games games && ln -s ~/cat-attack && ln -s ~/best-tree-friends
//       python3 -m http.server 8123
//   - if the CDNs are blocked where you run this, put three.js from npm in a folder and pass it
//     as THREE_DIR (npm pack three@0.187.0 three@0.128.0, then untar each into three-<version>/).
// Run:   node tools/record-clips.js [game ...]      (no names = every game below)
// Needs: Playwright with Chromium, and ffmpeg.

const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const SITE = process.env.SITE || 'http://localhost:8123/';
const THREE_DIR = process.env.THREE_DIR || '';
const OUT = path.join(__dirname, '..', 'img', 'clips');
const CHECK = '/tmp/clips-check';
const SIZE = 720;            // the browser window: square, like the cards
const CLIP = 2.6;            // seconds per moment
const PLAY_FOR = 24000;      // milliseconds of play to choose moments from

// ---- little helpers the games below use ----
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];

// Click a button by its words or by a CSS selector, waiting for it to show up first.
// (A plain click() from script: some games animate their buttons, which Playwright waits on.)
async function tap(p, what, { wait = 700, within = 12000 } = {}) {
  const until = Date.now() + within;
  const src = what instanceof RegExp ? what.source : null, flags = what instanceof RegExp ? what.flags : '';
  while (Date.now() < until) {
    const ok = await p.evaluate(([sel, src, flags]) => {
      let el;
      if (src) {
        const re = new RegExp(src, flags);
        const all = [...document.querySelectorAll('button, [role=button], a, label, .card')].filter((e) => e.offsetParent && !e.disabled && re.test(e.textContent.trim()));
        el = all[all.length - 1];
      } else el = [...document.querySelectorAll(sel)].find((e) => e.offsetParent && !e.disabled);
      if (!el) return false;
      el.click();
      return true;
    }, [src ? null : what, src, flags]);
    if (ok) { await sleep(wait); return true; }
    await sleep(300);
  }
  if (within > 500) console.log(`   (could not find ${what})`);
  return false;
}
async function fill(p, sel, value) {
  await p.waitForSelector(sel, { timeout: 12000 }).catch(() => {});
  await p.evaluate(([sel, value]) => {
    const el = document.querySelector(sel); if (!el) return;
    el.value = value; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
  }, [sel, value]);
}
const clickText = (p, re, o) => tap(p, re, o);
const clickSel = (p, sel, o) => tap(p, sel, o);
// Wander with the arrow keys (and now and then the action key) until the time is up.
async function wander(p, ms, { action = ' ', keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], hold = [300, 900], actionEvery = 0.25 } = {}) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const k = pick(keys), k2 = Math.random() < 0.35 ? pick(keys) : null;
    await p.keyboard.down(k); if (k2 && k2 !== k) await p.keyboard.down(k2);
    await sleep(rand(...hold));
    if (action && Math.random() < actionEvery) await p.keyboard.press(action);
    await p.keyboard.up(k); if (k2 && k2 !== k) await p.keyboard.up(k2);
  }
}
// Drag a finger (the mouse) around the screen, the way the touch controls work.
async function steer(p, ms, { press = false } = {}) {
  const end = Date.now() + ms;
  let x = SIZE / 2, y = SIZE / 2;
  if (press) { await p.mouse.move(x, y); await p.mouse.down(); }
  while (Date.now() < end) {
    const nx = rand(80, SIZE - 80), ny = rand(80, SIZE - 80);
    await p.mouse.move(nx, ny, { steps: 25 });
    x = nx; y = ny;
    await sleep(rand(200, 700));
  }
  if (press) await p.mouse.up();
}
// Tap whatever buttons are on screen, like a curious kid.
async function tapAround(p, ms, { sel = 'button, [role=button], .card, .choice, .option', avoid = 'back|home|all games|levels|close|menu|sound|🔊|🔇|sign|grown|reset|delete|quit|exit|pause|⏸', gap = [500, 1100], real = false } = {}) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const hit = await p.evaluate(([sel, avoid, real]) => {
      const bad = new RegExp(avoid, 'i');
      const ok = [...document.querySelectorAll(sel)].filter((e) => {
        if (!e.offsetParent || e.disabled) return false;
        const r = e.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return false;
        return !bad.test((e.textContent || '') + (e.getAttribute('aria-label') || '') + (e.id || ''));
      });
      if (!ok.length) return false;
      const el = ok[Math.floor(Math.random() * ok.length)];
      if (real) { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
      el.click();
      return true;
    }, [sel, avoid, real]);
    if (Array.isArray(hit)) await p.mouse.click(hit[0], hit[1]);   // a real tap, for games that listen for pointerdown
    else if (!hit) await p.mouse.click(rand(100, SIZE - 100), rand(150, SIZE - 100));
    await sleep(rand(...gap));
  }
}
// A real tap on a button found by its words.
async function realTap(p, re) {
  const at = await p.evaluate(([src, flags]) => {
    const r = new RegExp(src, flags);
    const el = [...document.querySelectorAll('button, [role=button]')].find((e) => e.offsetParent && r.test(e.textContent));
    if (!el) return null; el.scrollIntoView({ block: 'center' });
    const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2];
  }, [re.source, re.flags]);
  if (at) await p.mouse.click(at[0], at[1]);
  return !!at;
}
// Keep tapping a talk box until it goes away.
async function skipTalk(p, sel, max = 12) {
  for (let i = 0; i < max; i++) {
    const open = await p.evaluate((sel) => { const e = document.querySelector(sel); return !!(e && e.offsetParent && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).opacity !== '0'); }, sel);
    if (!open) return;
    await p.evaluate((sel) => { const e = document.querySelector(sel); e.click(); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }, sel);
    await sleep(700);
  }
}

// ---- the games ----
// start(p): gets from the title screen into the game.  play(p, ms): plays.
// moments: which seconds of play to keep (picked by watching the contact sheet).
const GAMES = {
  'deep-blue': { url: 'games/fish/', start: async (p) => { await tap(p, '#play', { within: 20000 }); }, play: (p, ms) => wander(p, ms, { action: null, hold: [600, 1500] }) },
  'critter-quest': { url: 'games/critters/', start: async (p) => { await tap(p, /^Embercub/); }, play: async (p, ms) => { const end = Date.now() + ms; while (Date.now() < end) { await wander(p, 2500, { action: null, hold: [500, 1400] }); await tapAround(p, 1500, { sel: '#battle button, .moves button, .move', gap: [600, 900] }); } } },
  'star-chef': { url: 'games/chef/', start: async (p) => { await tap(p, '.lvl', { wait: 1500 }); }, play: (p, ms) => tapAround(p, ms, { sel: '#room .st, .item, #stopBtn, #holdBtn', gap: [900, 1600], real: true }) },
  'castle-charge': { url: 'games/castle-charge/', moments: [0.5, 3.2, 6], start: async (p) => { await tap(p, '#startBtn'); }, play: (p, ms) => wander(p, ms, { keys: ['d', 'd', 'w', 's', 'a'], actionEvery: 0.8 }) },
  'go-bananas': { url: 'games/go-bananas/', start: async (p) => { await tap(p, '#playBtn'); }, play: (p, ms) => wander(p, ms, { action: null }) },
  'jungle-dash': { url: 'games/jungle-dash/', start: async (p) => { await fill(p, '#nameIn', 'Addie'); await tap(p, '#doneBtn'); await tap(p, '#playBtn'); await tap(p, /^(1|Level 1|▶)/, { within: 3000 }); }, play: async (p, ms) => { const end = Date.now() + ms; while (Date.now() < end) { await wander(p, 1500, { keys: ['ArrowRight'], action: ' ', actionEvery: 0.9, hold: [200, 500] }); await tap(p, '#againBtn', { within: 100, wait: 1200 }); } } },
  'golden-stone': { url: 'games/golden-stone/', start: async (p) => { await tap(p, /New world/); await fill(p, '#nm', 'Addie'); await fill(p, '#wn', 'Sparkle'); await tap(p, '#ages button'); await tap(p, '#makeGo', { wait: 2500 }); for (let i = 0; i < 8; i++) { await p.mouse.click(360, 650); await sleep(600); } }, play: (p, ms) => wander(p, ms, { keys: ['w', 'w', 'w', 'a', 'd'], hold: [600, 1600] }) },
  'cloud-mystery': { url: 'games/cloud-mystery/', start: async (p) => { await tap(p, /New world/); await tap(p, '#startB', { wait: 2500 }); for (let i = 0; i < 8; i++) { await p.mouse.click(360, 670); await sleep(600); } }, play: (p, ms) => wander(p, ms, { keys: ['w', 'w', 'w', 'a', 'd'], hold: [600, 1600], action: null }) },
  'starlight-stables': { url: 'games/starlight-stables/', start: async (p) => { await tap(p, /New world/); await fill(p, '#rName', 'Addie'); await tap(p, '#sNext'); await fill(p, '#hName', 'Star'); await tap(p, '#sGo', { wait: 3000 }); await tap(p, /Ride!/, { wait: 2000, within: 5000 }); }, play: (p, ms) => wander(p, ms, { keys: ['w', 'w', 'w', 'a', 'd'], hold: [600, 1600], action: null }) },
  'sunny-acres': { url: 'games/sunny-acres/', start: async (p) => { await tap(p, /New farm/); await fill(p, 'input:not([value])', 'Addie'); await tap(p, /Start farming/); await tap(p, /Let's go/); }, play: (p, ms) => steerTaps(p, ms) },
  'midnight-milk-run': { url: 'games/midnight-milk-run/', view: [960, 720], start: async (p) => { await tap(p, /New game/, { wait: 2500 }); }, play: (p, ms) => wander(p, ms, { action: null, hold: [400, 1100] }) },
  'tidecrawl': { url: 'games/tidecrawl/', view: [1280, 720], start: async (p) => { await p.mouse.click(640, 377 * 720 / 720); await sleep(1200); await p.keyboard.type('Kit'); await p.keyboard.press('Enter'); for (let i = 0; i < 6; i++) { await sleep(900); await p.keyboard.press('Enter'); } }, play: (p, ms) => wander(p, ms, { action: 'z', actionEvery: 0.5 }) },
  'deep-time': { url: 'games/deep-time/', start: async (p) => { await tap(p, /^Begin$/i, { wait: 3000 }); await tap(p, /^Begin$/i, { wait: 2000, within: 6000 }); await fill(p, '#nm', 'Kit'); await tap(p, '#nm-ok', { wait: 2500 }); await tap(p, /^Begin$/i, { wait: 3000 }); }, play: (p, ms) => steer(p, ms, { press: true }) },
  'lo-que-comemos': { url: 'games/lo-que-comemos/', start: async (p) => { await tap(p, /Emparejar/); }, play: (p, ms) => tapAround(p, ms, { gap: [700, 1200] }) },
  'cat-attack': { url: 'cat-attack/', moments: [1, 4.5, 8], start: async (p) => { await tap(p, /^Play/); }, play: (p, ms) => wander(p, ms, { action: null, hold: [400, 1200] }) },
  'big-chomp': { url: 'cat-attack/dinos/', start: async (p) => { await fill(p, 'input', 'Kit'); await tap(p, /^OK$/); await tap(p, /^T-Rex/, { wait: 2500 }); await tap(p, /^(Play|Start|Go|Hunt)/i, { within: 3000 }); }, play: (p, ms) => wander(p, ms, { keys: ['ArrowUp', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'w'], hold: [500, 1500] }) },
  'best-tree-friends': { url: 'best-tree-friends/', start: async (p) => { await tap(p, /Start the quiz/); }, play: (p, ms) => tapAround(p, ms, { gap: [900, 1500] }) },
  'little-wings': { url: 'best-tree-friends/little-wings/', start: async (p) => { await tap(p, /^American Robin$/); await tap(p, /Flower Meadow/); await tap(p, '#goBtn', { wait: 2500 }); }, play: (p, ms) => wander(p, ms, { action: ' ', hold: [500, 1300] }) },
  'ferns-spa': { url: 'best-tree-friends/ferns-spa/', moments: [6.5, 13.5, 20], start: async (p) => { for (let i = 0; i < 2; i++) await tap(p, /^(Next ➜|Open the salon)/, { within: 3000, wait: 1000 }); },
    play: async (p, ms) => {   // pamper each customer for a while, then send them off and greet the next
      const end = Date.now() + ms;
      while (Date.now() < end) {
        await tapAround(p, 5000, { sel: '.tools button, .tabs button, [data-k], [data-a]', gap: [500, 900], real: true, avoid: 'shop|place|🪞|close|sound|🔊|🔇|world|back|all done|next customer|buy|hire' });
        await realTap(p, /All done/); await sleep(1500); await realTap(p, /Next customer/); await sleep(1500);
      }
    } },
};
// Tap spots on the ground to walk there, and now and then tap whatever is nearby.
async function steerTaps(p, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    await p.mouse.click(rand(120, 600), rand(220, 620));
    await sleep(rand(900, 1800));
  }
}

// ---- recording ----
async function record(browser, slug, g) {
  const dir = fs.mkdtempSync('/tmp/clip-');
  const [W, H] = g.view || [SIZE, SIZE];
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir, size: { width: W, height: H } } });
  await ctx.addInitScript(() => {
    // "Just play" in the who's-playing picker, and keep its little badge out of the shot
    localStorage.setItem('family.player', JSON.stringify({ key: 'guest', id: null, name: 'Just play', guest: true }));
    addEventListener('DOMContentLoaded', () => {
      const s = document.createElement('style'); s.textContent = '.fam-chip{display:none!important}'; document.head.append(s);
    });
  });
  // Hand the page three.js from THREE_DIR instead of the CDN. Only exact CDN addresses, and
  // only files inside THREE_DIR, are served; anything else is refused.
  const root = path.resolve(THREE_DIR || '.');
  const serve = (r, file) => {
    const full = path.resolve(file);
    if (!full.startsWith(root + path.sep) || !fs.existsSync(full)) return r.abort();
    r.fulfill({ path: full, contentType: full.endsWith('.js') ? 'text/javascript' : undefined, headers: { 'access-control-allow-origin': '*' } });
  };
  if (THREE_DIR) {
    await ctx.route('https://cdn.jsdelivr.net/npm/**', (r) => {
      const m = new URL(r.request().url()).pathname.match(/^\/npm\/three@(\d+\.\d+\.\d+)\/([\w./-]+)$/);
      if (!m) return r.abort();
      serve(r, path.join(root, `three-${m[1]}`, 'package', m[2]));
    });
    await ctx.route('https://cdnjs.cloudflare.com/ajax/libs/**', (r) => {
      const m = new URL(r.request().url()).pathname.match(/^\/ajax\/libs\/three\.js\/r(\d+)\/([\w.-]+)$/);
      if (!m) return r.abort();
      serve(r, path.join(root, `three-0.${m[1]}.0`, 'package', 'build', m[2]));
    });
  }
  const t0 = Date.now();
  let video, playStart;
  try {
    const p = await ctx.newPage();
    await p.goto(SITE + g.url, { waitUntil: 'load' });
    await sleep(2000);
    await g.start(p);
    await sleep(800);
    await p.mouse.move(W / 2, H / 2);
    playStart = (Date.now() - t0) / 1000;
    await g.play(p, PLAY_FOR);
    video = await p.video().path();
  } finally {
    await ctx.close();   // stop the page and finish the video, even when something went wrong
    if (!video) fs.rmSync(dir, { recursive: true, force: true });
  }

  // three moments, spread over the play, unless the game says which
  const at = (g.moments || [3, 10, 18]).map((s) => playStart + s);
  const parts = at.map((s, i) => `[0:v]trim=start=${s.toFixed(2)}:duration=${CLIP},setpts=PTS-STARTPTS,crop=${Math.min(W, H)}:${Math.min(W, H)},scale=320:320:flags=lanczos,fps=24[c${i}]`);
  const filter = parts.join(';') + ';' + at.map((_, i) => `[c${i}]`).join('') + `concat=n=${at.length}:v=1:a=0,format=yuv420p[v]`;
  fs.mkdirSync(OUT, { recursive: true });
  const out = path.join(OUT, `${slug}.mp4`);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', video, '-filter_complex', filter, '-map', '[v]', '-an',
    '-c:v', 'libx264', '-profile:v', 'main', '-preset', 'slow', '-crf', '31', '-movflags', '+faststart', out]);
  // contact sheet: a frame every second, to check the clip shows real play
  fs.mkdirSync(CHECK, { recursive: true });
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', video, '-vf', `fps=1,crop=${Math.min(W, H)}:${Math.min(W, H)},scale=160:160,tile=8x4`, '-frames:v', '1', path.join(CHECK, `${slug}-all.png`)]);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', out, '-vf', `fps=2,scale=160:160,tile=8x2`, '-frames:v', '1', path.join(CHECK, `${slug}.png`)]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`${slug}: ${(fs.statSync(out).size / 1024).toFixed(0)} KB, play began at ${playStart.toFixed(1)}s`);
}

(async () => {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(GAMES);
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const slug of names) {
    if (!GAMES[slug]) { console.log(`${slug}: not in the list`); continue; }
    try { await record(browser, slug, GAMES[slug]); } catch (e) { console.log(`${slug}: FAILED ${e.message.split('\n')[0]}`); }
  }
  await browser.close();
})();

module.exports = { GAMES };
