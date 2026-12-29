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

// ---- little helpers the games below use ----
// Slow 3D games are recorded frame by frame (frames: true below): the page's clock only moves
// when we say so, one 30th of a second at a time, and we take a picture after each step. The
// headless browser draws 3D slowly, but the clip still comes out smooth and at full speed.
// In that mode sleep() moves the game's clock instead of waiting, and now() reads it.
const FPS = 30;
let PUMP = null;
const realSleep = (ms) => new Promise((r) => setTimeout(r, ms));
const now = () => (PUMP ? PUMP.vt : Date.now());
class Enough extends Error {}
async function sleep(ms) {
  if (!PUMP) return realSleep(ms);
  const steps = Math.max(1, Math.round(ms * FPS / 1000));
  for (let i = 0; i < steps; i++) {
    const P = PUMP;
    await P.p.evaluate((dt) => window.__step(dt), 1000 / FPS);
    P.vt += 1000 / FPS;
    if (P.tick++ % FPS === 0) await P.p.screenshot({ path: path.join(P.dir, `s${String(P.s++).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 60 });
    if (!P.playAt) continue;
    // Collect the moments. A moment is thrown away if the game says it went wrong part way
    // (say the fish got eaten), and tried again a second later.
    const t = (P.vt - P.playAt) / 1000;
    const want = P.done.length < P.moments.length && t >= Math.max(P.moments[P.done.length], P.retry);
    if (!P.cur && !want) continue;
    const ok = P.ok ? await P.p.evaluate(P.ok).catch(() => true) : true;
    if (!ok) {
      if (P.cur) { P.cur.forEach((f) => fs.rmSync(f, { force: true })); P.cur = null; }
      P.retry = t + 1;
      continue;
    }
    if (!P.cur) P.cur = [];
    const f = path.join(P.dir, `m${P.done.length}-${String(P.cur.length).padStart(4, '0')}.jpg`);
    await P.p.screenshot({ path: f, type: 'jpeg', quality: 92 });
    P.cur.push(f);
    if (P.cur.length >= Math.round(CLIP * FPS)) {
      P.done.push(P.cur); P.cur = null;
      if (P.done.length === P.moments.length) throw new Enough();
    }
  }
}
// Runs in the page before its own scripts: a clock, animation frames and timers that only move on __step().
function virtualClock() {
  let vt = performance.now();
  const t0 = vt, d0 = Date.now(), RealDate = Date;
  let frames = [], timers = [], id = 0;
  performance.now = () => vt;
  Date.now = () => d0 + (vt - t0);
  window.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(d0 + (vt - t0)); } static now() { return d0 + (vt - t0); } };
  window.requestAnimationFrame = (cb) => { frames.push([++id, cb]); return id; };
  window.cancelAnimationFrame = (i) => { frames = frames.filter((f) => f[0] !== i); };
  const add = (cb, ms, args, every) => { timers.push({ id: ++id, at: vt + Math.max(0, +ms || 0), cb, args, every }); return id; };
  window.setTimeout = (cb, ms, ...args) => add(cb, ms, args, 0);
  window.setInterval = (cb, ms, ...args) => add(cb, ms, args, Math.max(1, +ms || 0));
  window.clearTimeout = window.clearInterval = (i) => { timers = timers.filter((t) => t.id !== i); };
  window.__step = (dt) => {
    vt += dt;
    for (let guard = 0; guard < 1000; guard++) {
      const due = timers.filter((t) => t.at <= vt).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      if (due.every) due.at += due.every; else timers = timers.filter((t) => t !== due);
      try { typeof due.cb === 'function' ? due.cb(...due.args) : eval(due.cb); } catch (e) { console.error(e); }
    }
    const run = frames; frames = [];
    for (const [, cb] of run) try { cb(vt); } catch (e) { console.error(e); }
  };
}
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];

// Click a button by its words or by a CSS selector, waiting for it to show up first.
// (A plain click() from script: some games animate their buttons, which Playwright waits on.)
async function tap(p, what, { wait = 700, within = 12000 } = {}) {
  const until = now() + within;
  const src = what instanceof RegExp ? what.source : null, flags = what instanceof RegExp ? what.flags : '';
  while (now() < until) {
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
  const end = now() + ms;
  while (now() < end) {
    const k = pick(keys), k2 = Math.random() < 0.35 ? pick(keys) : null;
    await p.keyboard.down(k); if (k2 && k2 !== k) await p.keyboard.down(k2);
    await sleep(rand(...hold));
    if (action && Math.random() < actionEvery) await p.keyboard.press(action);
    await p.keyboard.up(k); if (k2 && k2 !== k) await p.keyboard.up(k2);
  }
}
// Drag a finger (the mouse) around the screen, the way the touch controls work.
async function steer(p, ms, { press = false } = {}) {
  const end = now() + ms;
  let x = SIZE / 2, y = SIZE / 2;
  if (press) { await p.mouse.move(x, y); await p.mouse.down(); }
  while (now() < end) {
    const nx = rand(80, SIZE - 80), ny = rand(80, SIZE - 80);
    await p.mouse.move(nx, ny, { steps: 25 });
    x = nx; y = ny;
    await sleep(rand(200, 700));
  }
  if (press) await p.mouse.up();
}
// Tap whatever buttons are on screen, like a curious kid.
async function tapAround(p, ms, { sel = 'button, [role=button], .card, .choice, .option', avoid = 'back|home|all games|levels|close|menu|sound|🔊|🔇|sign|grown|reset|delete|quit|exit|pause|⏸', gap = [500, 1100], real = false } = {}) {
  const end = now() + ms;
  while (now() < end) {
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
  'deep-blue': { url: 'games/fish/', frames: true, ok: () => window.__game.state === 'play', start: async (p) => { await tap(p, '#play', { within: 20000 }); }, play: async (p, ms) => { const end = now() + ms; while (now() < end) { await wander(p, 2000, { action: null, hold: [700, 1600] }); await tap(p, '#again', { within: 100 }); } } },
  'critter-quest': { url: 'games/critters/', start: async (p) => { await tap(p, /^Embercub/); }, play: async (p, ms) => { const end = now() + ms; while (now() < end) { await wander(p, 2500, { action: null, hold: [500, 1400] }); await tapAround(p, 1500, { sel: '#battle button, .moves button, .move', gap: [600, 900] }); } } },
  'star-chef': { url: 'games/chef/', start: async (p) => { await tap(p, '.lvl', { wait: 1500 }); }, play: (p, ms) => tapAround(p, ms, { sel: '#room .st, .item, #stopBtn, #holdBtn', gap: [900, 1600], real: true }) },
  'castle-charge': { url: 'games/castle-charge/', frames: true, moments: [2, 9, 16], start: async (p) => { await tap(p, '#startBtn'); }, play: (p, ms) => wander(p, ms, { keys: ['d', 'd', 'd', 's'], hold: [300, 700], actionEvery: 0.9 }) },
  'candy-cast': { url: 'games/candy-cast/', frames: true, moments: [.4, 3.6, 7], ok: () => window.__game.encounter && window.__game.state === 'fight',
    start: async (p) => {
      for (let i = 0; i < 80 && !(await p.evaluate(() => !!window.__game && window.__game.game.ready)); i++) { await realSleep(250); await sleep(40); }
      await p.evaluate(() => { const S = window.__game.S; Object.assign(S, { lvl: 20, xp: 5, rod: 'gold' }); S.candy.cherry = 30; });
      await tap(p, '#playBtn');
      await p.evaluate(() => { window.__game.goSpot('ocean'); }); await sleep(1500);
      // a mahi-mahi, straight to the exciting part
      await p.evaluate(() => { const g = window.__game; g.force({ species: 'mahi', sizeIn: 46 }); g.bot(true); for (let i = 0; i < 1800 && g.state !== 'fight'; i++) g.sim(1 / 30); });
    }, play: (p, ms) => sleep(ms) },
  'spooky-street': { url: 'games/spooky-street/', start: async (p) => { await tap(p, /Just play/, { within: 2000 }); await p.evaluate(() => { const g = window.__game; g.S.started = true; document.getElementById('start').classList.remove('show'); g.enterStreet(); g.bot(true); }); }, play: (p, ms) => sleep(ms) },
  'slam-cam': { url: 'games/slam-cam/', frames: true, moments: [1, 4, 13.2], start: async (p) => { await p.evaluate(() => { window.__game.start(); window.__game.G.diff = 'easy'; }); }, play: async (p, ms) => { const end = now() + ms; while (now() < end) { await p.evaluate(() => window.__game.autoRun()); await sleep(500); } } },
  'turbo-rally': { url: 'games/turbo-rally/', frames: true, moments: [3.6, 12, 26], start: async (p) => { await p.evaluate(() => window.__game.start({ track: 0, diff: 'normal', auto: true })); }, play: (p, ms) => sleep(ms) },
  'fishtopia': { url: 'games/fishtopia/', frames: true, start: async (p) => { await tap(p, '#slots button.empty'); await tap(p, '#nameGo'); await p.evaluate(() => { const g = window.__game; g.addCoins(1e6); for (let i = 0; i < 5; i++) g.moveHome(); for (const id of ['koi', 'frog', 'turtle', 'axolotl', 'tang', 'clown', 'puffer', 'catfish', 'angel', 'betta']) g.buyFish(id); g.buyDecor('castle'); g.buyDecor('chest'); g.buyDecor('arch'); g.fish.forEach((f) => { f.grow = 1; }); document.getElementById('modal').classList.remove('show'); setInterval(() => g.bot(), 700); }); }, play: (p, ms) => steerTaps(p, ms) },
  'evolvo': { url: 'games/evolvo/', frames: true, start: async (p) => { await tap(p, '#goBtn'); await p.evaluate(() => { const g = window.__game; for (const id of ['boing', 'stretch', 'wings', 'antennae']) { g.gainDna(1e6); g.openEvolve(); g.evolveTo(id); } for (const t of ['foot', 'eye', 'hand']) { g.gainDna(1e6); g.openEvolve(); g.evolveExtra(g.randomExtra(t)); } g.P.pos.set(10, 0, 40); g.P.pos.y = g.P.ground(); g.autopilot = true; }); }, play: async (p, ms) => { const end = now() + ms; while (now() < end) { await p.evaluate(() => window.__game.usePower('zap')); await sleep(1500); } } },
  'tank-attack': { url: 'games/tank-attack/', frames: true, moments: [6, 13, 22], start: async (p) => { await p.evaluate(() => { const g = window.__game; g.setUnit('tank'); g.start(); g.G.autoplay = true; }); }, play: (p, ms) => sleep(ms) },
  'go-bananas': { url: 'games/go-bananas/', start: async (p) => { await tap(p, '#playBtn'); }, play: (p, ms) => wander(p, ms, { action: null }) },
  'jungle-dash': { url: 'games/jungle-dash/', start: async (p) => { await fill(p, '#nameIn', 'Addie'); await tap(p, '#doneBtn'); await tap(p, '#playBtn'); await tap(p, /^(1|Level 1|▶)/, { within: 3000 }); }, play: async (p, ms) => { const end = now() + ms; while (now() < end) { await wander(p, 1500, { keys: ['ArrowRight'], action: ' ', actionEvery: 0.9, hold: [200, 500] }); await tap(p, '#againBtn', { within: 100, wait: 1200 }); } } },
  'golden-stone': { url: 'games/golden-stone/', frames: true, start: async (p) => { await tap(p, /New world/); await fill(p, '#nm', 'Addie'); await fill(p, '#wn', 'Sparkle'); await tap(p, '#ages button'); await tap(p, '#makeGo', { wait: 2500 }); for (let i = 0; i < 8; i++) { await p.mouse.click(360, 650); await sleep(600); } }, play: (p, ms) => wander(p, ms, { keys: ['w', 'w', 'w', 'a', 'd'], hold: [600, 1600] }) },
  'cloud-mystery': { url: 'games/cloud-mystery/', frames: true, start: async (p) => { await tap(p, /New world/); await tap(p, '#startB', { wait: 2500 }); for (let i = 0; i < 8; i++) { await p.mouse.click(360, 670); await sleep(600); } }, play: (p, ms) => wander(p, ms, { keys: ['w', 'w', 'w', 'a', 'd'], hold: [600, 1600], action: null }) },
  'starlight-stables': { url: 'games/starlight-stables/', frames: true, start: async (p) => { await tap(p, /New world/); await fill(p, '#rName', 'Addie'); await tap(p, '#sNext'); await fill(p, '#hName', 'Star'); await tap(p, '#sGo', { wait: 3000 }); await tap(p, /Ride!/, { wait: 2000, within: 5000 }); }, play: (p, ms) => wander(p, ms, { keys: ['w', 'w', 'w', 'a', 'd'], hold: [600, 1600], action: null }) },
  'sunny-acres': { url: 'games/sunny-acres/', start: async (p) => { await tap(p, /New farm/); await fill(p, 'input:not([value])', 'Addie'); await tap(p, /Start farming/); await tap(p, /Let's go/); }, play: (p, ms) => steerTaps(p, ms) },
  'dragons-dreamland': { url: 'games/dragons-dreamland/', start: async (p) => { await tap(p, '#newB'); await fill(p, '#ctrls input', 'Sparky'); await tap(p, '#goB', { wait: 1500 }); for (let i = 0; i < 6; i++) await p.keyboard.press('e'); await p.waitForTimeout(800); await p.evaluate(() => { W.stage = 4; }); }, play: async (p, ms) => { await wander(p, ms / 2, { action: ' ', actionEvery: 0.5 }); await p.keyboard.press('f'); await wander(p, ms / 2, { action: null }); } },
  'christmas-chaos': { url: 'games/christmas-chaos/', moments: [1.5, 8.5, 15], start: async (p) => { await tap(p, '#p2B'); await fill(p, '#ctrls input', 'Holly'); await tap(p, '#mkGo'); await fill(p, '#ctrls input', 'Jolly'); await tap(p, '#mkGo', { wait: 1000 }); }, play: async (p, ms) => { const end = now() + ms; await p.evaluate(() => { do SCN.hub.startChaos(); while (SCN.hub.ch.k !== 'presents'); }); await sleep(6000); await p.evaluate(() => { go('sled'); SCN.sled.cd = 0; SCN.sled.L[0].cpu = SCN.sled.L[1].cpu = true; }); await sleep(7000); await p.evaluate(() => { go('snow'); SCN.snow.cd = 0; SCN.snow.P.forEach((q) => { q.cpu = true; }); }); while (now() < end) await sleep(500); } },
  'midnight-milk-run': { url: 'games/midnight-milk-run/', view: [960, 720], start: async (p) => { await tap(p, /New game/, { wait: 2500 }); }, play: (p, ms) => wander(p, ms, { action: null, hold: [400, 1100] }) },
  // Tidecrawl has an autopilot for its tests: three different seas, each played by the autopilot
  'tidecrawl': { url: 'games/tidecrawl/', view: [1280, 720], frames: true, moments: [4.4, 11.4, 18.4],
    start: async (p) => { await p.evaluate(() => { const g = window.__game; g.newGame(); g.unlock(8); g.grant(3000); }); },
    play: async (p) => {
      for (const st of [1, 3, 6]) {
        await p.evaluate((st) => { const g = window.__game; g.start(st); g.bot(true); }, st);
        await sleep(7000);   // the stage's name shows for the first few seconds
      }
    } },
  // Deep Time has an autopilot for its tests too: three ages of the sea and shore
  'deep-time': { url: 'games/deep-time/', frames: true, moments: [3, 9, 15], init: () => { window.__dtTest = true; },
    start: async (p) => { await tap(p, /^Begin$/i, { wait: 3000 }); await tap(p, /Empty/, { wait: 3000, within: 4000 }); await tap(p, /^Begin$/i, { wait: 3000, within: 4000 }); },
    play: async (p) => {
      for (const st of [0]) {
        await p.evaluate((st) => {
          const g = window.__game; g.jump(st); g.bot(true);
          // a closer camera, and no hints or buttons over the picture
          if (!g.World.__near) { const cam = g.World.updateCamera.bind(g.World); g.World.updateCamera = (dt, x, y, z, len, lx, lz) => cam(dt, x, y, z, len * 0.28, lx, lz); g.World.__near = 1; }
          document.getElementById('ui').style.visibility = 'hidden';
        }, st);
        await sleep(20000);
      }
    } },
  'lo-que-comemos': { url: 'games/lo-que-comemos/', start: async (p) => { await tap(p, /Emparejar/); }, play: (p, ms) => tapAround(p, ms, { gap: [700, 1200] }) },
  'cat-attack': { url: 'cat-attack/', moments: [1, 4.5, 8], start: async (p) => { await tap(p, /^Play/); }, play: (p, ms) => wander(p, ms, { action: null, hold: [400, 1200] }) },
  'big-chomp': { url: 'cat-attack/dinos/', frames: true, ok: () => !document.getElementById('deadTitle').offsetParent, start: async (p) => { await fill(p, 'input', 'Kit'); await tap(p, /^OK$/); await tap(p, /^T-Rex/, { wait: 2500 }); await tap(p, /^(Play|Start|Go|Hunt)/i, { within: 3000 });}, play: async (p, ms) => { const end = now() + ms; while (now() < end) { await wander(p, 2000, { keys: ['ArrowUp', 'ArrowUp', 'ArrowLeft', 'ArrowRight'], hold: [500, 1500] }); await tap(p, /^Play again/, { within: 100, wait: 1500 }); } } },
  'best-tree-friends': { url: 'best-tree-friends/', start: async (p) => { await tap(p, /Start the quiz/); }, play: (p, ms) => tapAround(p, ms, { gap: [900, 1500] }) },
  'little-wings': { url: 'best-tree-friends/little-wings/', start: async (p) => { await tap(p, /^American Robin$/); await tap(p, /Flower Meadow/); await tap(p, '#goBtn', { wait: 2500 }); }, play: (p, ms) => wander(p, ms, { action: ' ', hold: [500, 1300] }) },
  'ferns-spa': { url: 'best-tree-friends/ferns-spa/', moments: [6.5, 13.5, 20], start: async (p) => { for (let i = 0; i < 2; i++) await tap(p, /^(Next ➜|Open the salon)/, { within: 3000, wait: 1000 }); },
    play: async (p, ms) => {   // pamper each customer for a while, then send them off and greet the next
      const end = now() + ms;
      while (now() < end) {
        await tapAround(p, 5000, { sel: '.tools button, .tabs button, [data-k], [data-a]', gap: [500, 900], real: true, avoid: 'shop|place|🪞|close|sound|🔊|🔇|world|back|all done|next customer|buy|hire' });
        await realTap(p, /All done/); await sleep(1500); await realTap(p, /Next customer/); await sleep(1500);
      }
    } },
};
// Tap spots on the ground to walk there, and now and then tap whatever is nearby.
async function steerTaps(p, ms) {
  const end = now() + ms;
  while (now() < end) {
    await p.mouse.click(rand(120, 600), rand(220, 620));
    await sleep(rand(900, 1800));
  }
}

// ---- recording ----
async function record(browser, slug, g) {
  const dir = fs.mkdtempSync('/tmp/clip-');
  const [W, H] = g.view || [SIZE, SIZE];
  const side = Math.min(W, H);
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, ...(g.frames ? {} : { recordVideo: { dir, size: { width: W, height: H } } }) });
  if (g.frames) await ctx.addInitScript(virtualClock);
  await ctx.addInitScript(() => {
    // "Just play" in the who's-playing picker, and keep its little badge out of the shot
    localStorage.setItem('family.player', JSON.stringify({ key: 'guest', id: null, name: 'Just play', guest: true }));
    addEventListener('DOMContentLoaded', () => {
      const s = document.createElement('style'); s.textContent = '.fam-chip{display:none!important}'; document.head.append(s);
    });
  });
  if (g.init) await ctx.addInitScript(g.init);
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
  const moments = g.moments || [3, 10, 18];
  let video, playStart = 0, ok = false;
  try {
    const p = await ctx.newPage();
    const t0 = Date.now();
    await p.goto(SITE + g.url, { waitUntil: 'load' });
    if (g.frames) PUMP = { p, vt: 0, playAt: 0, moments, ok: g.ok, done: [], cur: null, retry: 0, dir, s: 0, tick: 0 };
    await sleep(2000);
    await g.start(p);
    await sleep(800);
    await p.mouse.move(W / 2, H / 2);
    if (PUMP) PUMP.playAt = PUMP.vt;
    else playStart = (Date.now() - t0) / 1000;
    if (g.frames) {
      // play until every moment is in the bag (sleep() says so), or give up after a minute
      try { await g.play(p, 60000); } catch (e) { if (!(e instanceof Enough)) throw e; }
      if (PUMP.done.length < moments.length) throw new Error(`only ${PUMP.done.length} good moments`);
      let n = 0;
      for (const m of PUMP.done) for (const f of m) fs.renameSync(f, path.join(dir, `f${String(n++).padStart(5, '0')}.jpg`));
    } else {
      await g.play(p, (Math.max(...moments) + CLIP + 0.5) * 1000);
      video = await p.video().path();
    }
    ok = true;
  } finally {
    PUMP = null;
    await ctx.close();   // stop the page and finish the video, even when something went wrong
    if (!ok) fs.rmSync(dir, { recursive: true, force: true });
  }

  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(CHECK, { recursive: true });
  const out = path.join(OUT, `${slug}.mp4`);
  const enc = ['-an', '-c:v', 'libx264', '-profile:v', 'main', '-preset', 'slow', '-crf', '30', '-movflags', '+faststart', out];
  if (g.frames) {
    // the pictures taken inside the three moments, in order, are the clip
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, 'f%05d.jpg'),
      '-vf', `crop=${side}:${side},scale=320:320:flags=lanczos,format=yuv420p`, ...enc]);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '1', '-i', path.join(dir, 's%03d.jpg'), '-vf', `crop=${side}:${side},scale=160:160,tile=8x4`, '-frames:v', '1', path.join(CHECK, `${slug}-all.png`)]);
  } else {
    // three moments cut from the screen recording
    const at = moments.map((s) => playStart + s);
    const parts = at.map((s, i) => `[0:v]trim=start=${s.toFixed(2)}:duration=${CLIP},setpts=PTS-STARTPTS,crop=${side}:${side},scale=320:320:flags=lanczos,fps=${FPS}[c${i}]`);
    const filter = parts.join(';') + ';' + at.map((_, i) => `[c${i}]`).join('') + `concat=n=${at.length}:v=1:a=0,format=yuv420p[v]`;
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', video, '-filter_complex', filter, '-map', '[v]', ...enc]);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', video, '-vf', `fps=1,crop=${side}:${side},scale=160:160,tile=8x4`, '-frames:v', '1', path.join(CHECK, `${slug}-all.png`)]);
  }
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', out, '-vf', `fps=2,scale=160:160,tile=8x2`, '-frames:v', '1', path.join(CHECK, `${slug}.png`)]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`${slug}: ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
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
