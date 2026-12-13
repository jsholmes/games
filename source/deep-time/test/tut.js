// round three: the hands-on tutorial, completed by really doing each step.
// Usage: node test/tut.js keys|touch|small|land|practice   (keys 1280x720 keyboard; touch 390x844; land 844x390; small 375x667, all touch;
//        practice = "How to play" from the title, played to its end with the keyboard)
const { launch } = require('./lib'); const MODE = process.argv[2] || 'keys';
const CFG = { keys: [1280, 720, false], practice: [1280, 720, false], touch: [390, 844, true], land: [844, 390, true], small: [375, 667, true] }[MODE]; const [W, H, TOUCH] = CFG, PRACTICE = MODE === 'practice', TAG = `${W}x${H}` + (PRACTICE ? '_practice' : '');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
(async () => {
  const T = await launch({ w: W, h: H, touch: TOUCH, real: true, quiet: true }); const P = T.page; await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.6); });
  const cdp = await P.context().newCDPSession(P); const tp = {};       // live touch points by id
  const touch = async (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: Object.entries(tp).map(([id, p]) => ({ x: p.x, y: p.y, id: +id })) });
  const SX = Math.round(W * 0.24), SY = Math.round(H * 0.72);      // where the thumb goes down for the stick
  const centre = sel => T.ev(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  let down = {};      // keyboard keys currently held
  // steer by real input: dx, dz is the wanted world direction (x right, z down the screen); 0,0 lets go
  const steer = async (dx, dz) => {
    if (TOUCH) { const d = Math.hypot(dx, dz); if (!d) { if (tp[1]) { delete tp[1]; await touch(Object.keys(tp).length ? 'touchMove' : 'touchEnd'); } return; }
      if (!tp[1]) { tp[1] = { x: SX, y: SY }; await touch('touchStart'); } tp[1] = { x: SX + dx / d * 50, y: SY + dz / d * 50 }; await touch('touchMove'); return; }
    const want = {}; const t = 0.38 * Math.hypot(dx, dz); if (dx > t) want.KeyD = 1; if (dx < -t) want.KeyA = 1; if (dz > t) want.KeyS = 1; if (dz < -t) want.KeyW = 1;
    for (const k of Object.keys(down)) if (!want[k]) { await P.keyboard.up(k); delete down[k]; } for (const k of Object.keys(want)) if (!down[k]) { await P.keyboard.down(k); down[k] = 1; } };
  const hold = async (name, on) => {      // sprint / bite / use by key or by on-screen button
    if (TOUCH) { const id = { sprint: 2, bite: 3, use: 4 }[name]; if (on) { tp[id] = await centre('#b-' + name); await touch('touchStart'); } else if (tp[id]) { delete tp[id]; await touch(Object.keys(tp).length ? 'touchMove' : 'touchEnd'); } return; }
    const key = { sprint: 'ShiftLeft', bite: 'Space', use: 'KeyE' }[name]; if (on) await P.keyboard.down(key); else await P.keyboard.up(key); };
  const press = async name => { await hold(name, true); await T.ev(() => __game.step(3)); await hold(name, false); };
  const info = () => T.ev(() => { const g = __game, e = g.Player.e, t = g.Tut; return { st: g.G.state, on: t.on, bite: t.bite, i: t.i, x: e.x, z: e.z, len: e.len, mature: g.Player.mature, growth: g.Player.growth, eaten: g.G.stats.eaten, hp: e.hp / e.maxHp, alive: e.alive,
    text: (document.querySelector('#tut .tt') || {}).textContent || '', cap: (document.querySelector('#tut .cap') || {}).textContent || '', shown: !document.getElementById('tut').classList.contains('hidden'),
    pulse: [...document.querySelectorAll('.tutp')].map(x => x.id).join(','), toasts: document.querySelectorAll('#toast .toast').length, goal: !document.getElementById('goal').classList.contains('hidden'), mode: g.Input.mode,
    pet: t.pet && t.pet.alive ? { x: t.pet.x, z: t.pet.z, name: t.pet.sp.name } : null, atSite: g.Player.atSite, nur: { x: g.World.nursery.x, z: g.World.nursery.z }, mp: g.Player.mp }; });
  const food = () => T.ev(() => { const g = __game, e = g.Player.e; let b = null, bd = 1e9; for (const f of g.Foods.list) { const d = Math.hypot(f.x - e.x, f.z - e.z); if (d < bd) { bd = d; b = f; } } return b ? { x: b.x, z: b.z } : null; });
  const go = async (n) => T.ev(n => __game.step(n), n);
  // swim toward a moving target until done() is true; real input every few simulated frames
  const chase = async (target, done, max = 4000, stopAt = 0) => { for (let k = 0; k < max; k++) { const s = await info(); if (await done(s)) { await steer(0, 0); return s; } const t = await target(s); if (t) { const dx = t.x - s.x, dz = t.z - s.z; if (Math.hypot(dx, dz) < stopAt) await steer(0, 0); else await steer(dx, dz); } await go(6); } await steer(0, 0); return info(); };
  const overlap = () => T.ev(() => { const vis = x => x && !x.classList.contains('hidden') && x.offsetParent !== null && x.getBoundingClientRect().width > 0; const R = s => { const x = document.querySelector(s); return vis(x) ? x.getBoundingClientRect() : null; };
    const t = R('#tut'); if (!t) return ['no panel']; const out = []; const names = ['#hud .tl', '#hud .tr', '#b-sprint', '#b-bite', '#b-use', '#stick', '#keys', '#watch', '#sight', '#subs', '#saved', '#goal'];
    for (const n of names) { const r = R(n); if (r && !(r.right <= t.left || r.left >= t.right || r.bottom <= t.top || r.top >= t.bottom)) out.push(n); }
    for (const x of document.querySelectorAll('#toast .toast')) out.push('toast "' + x.textContent.slice(0, 40) + '"');
    for (const m of document.querySelectorAll('#marks .mk')) { if (m.style.display === 'none' || m.classList.contains('tu')) continue; const r = m.getBoundingClientRect(), l = m.lastChild.getBoundingClientRect(), b = Math.max(r.bottom, l.bottom); if (!(r.right <= t.left || r.left >= t.right || b <= t.top || r.top >= t.bottom)) out.push('edge pointer "' + m.textContent.trim() + '"'); } if (t.left < 0 || t.right > innerWidth || t.top < 0) out.push('off-screen');
    // the animal is drawn at the screen centre: the panel must not cover it
    const cx = innerWidth / 2, cy = innerHeight / 2; if (cx > t.left && cx < t.right && cy > t.top - 30 && cy < t.bottom + 30) out.push('covers the animal'); return out; });
  // every pair of on-screen HUD pieces, not only the tutorial panel
  const pairs = () => T.ev(() => { const vis = x => x && !x.classList.contains('hidden') && x.offsetParent !== null && x.getBoundingClientRect().width > 0; const names = ['#hud .tl', '#hud .tr', '#b-sprint', '#b-bite', '#b-use', '#stick', '#keys', '#watch', '#sight', '#subs', '#saved', '#tut'];
    const rs = names.map(n => { const x = document.querySelector(n); return vis(x) ? [n, x.getBoundingClientRect()] : null; }).filter(Boolean); const out = [];
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i][1], b = rs[j][1]; if (!(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom)) out.push(rs[i][0] + ' x ' + rs[j][0]); } return out; });
  const shot = async n => { await T.frames(3); const o = await overlap(); const s = await info(); console.log(`    [${n}] "${s.cap}" ${s.text.slice(0, 96)}${s.pulse ? ' | pulsing: ' + s.pulse : ''}`); ok(o.length === 0, 'panel overlaps nothing' + (o.length ? ': ' + o.join(', ') : '')); const pr = await pairs(); ok(pr.length === 0, 'no two HUD pieces overlap' + (pr.length ? ': ' + pr.join('; ') : '')); await T.shot(`r3_tut_${n}_${TAG}`); };

  console.log(`TUTORIAL (${MODE}, ${TAG})`);
  // ---- new player ----
  if (PRACTICE) { await P.click('#t-how'); await T.frames(2); }
  else { if (TOUCH) await P.tap('#t-start'); else await P.click('#t-start'); await T.frames(2); await T.shot(`r3_name_${TAG}`);
    if (TOUCH) { await P.fill('#nm', 'Addie'); await P.tap('#nm-ok'); } else { await P.keyboard.type('Addie'); await P.keyboard.press('Enter'); } await T.frames(2); }
  if (TOUCH) await P.tap('#card-go'); else await P.click('#card-go'); await T.frames(3);
  let s = await info(); ok(s.st === 'play' && s.on && s.i === 0 && s.shown, 'the tutorial starts in generation 1 of a new player'); ok(/1 of 6/.test(s.cap), 'the panel has a step counter: "' + s.cap + '"');
  // step 1 waits: a long time passes with no input and nothing advances
  await go(1500); s = await info(); ok(s.i === 0 && s.toasts === 0 && !s.goal, '25 simulated seconds with no input: still on step 1, no other toast or goal chip showing');
  if (TOUCH) ok(s.mode === 'touch' && /thumb/.test(s.text), 'on a touch screen the very first instruction is already the touch one (no keyboard wording before the first drag)');
  await shot('1_move'); s = await info(); ok(TOUCH ? /thumb/.test(s.text) && s.pulse === 'stick' : /W A S D/.test(s.text), 'step 1 names the control in use');
  if (!TOUCH) {      // the text follows the input in use: a touch switches it, a key switches it back
    await T.ev(() => __game.Input.setMode('touch')); await T.frames(2); const a = await info(); await T.ev(() => __game.Input.setMode('keys')); await P.keyboard.press('KeyQ'); await T.frames(2); const b = await info();
    ok(/thumb/.test(a.text) && /W A S D/.test(b.text), 'switching input switches the wording (touch: "' + a.text.slice(0, 40) + '...", keys: "' + b.text.slice(0, 30) + '...")'); }
  await steer(1, 0.2); await go(140); await steer(0, 0); s = await info(); ok(s.i === 1, 'swimming completes step 1');
  // step 2: eat a scrap
  // a loose scrap that happens to lie right under the still-gliding animal would be eaten by chance: move such strays off first
  await T.ev(() => { const g = __game, e = g.Player.e; for (const f of g.Foods.list) if (Math.hypot(f.x - e.x, f.z - e.z) < e.len * 2.5) { f.x += e.len * 40; f.z += e.len * 40; } });
  await shot('2_eat'); const e0 = s.eaten; await go(600); s = await info(); ok(s.i === 1, 'step 2 waits while nothing is eaten');
  s = await chase(() => food(), s => s.i !== 1); ok(s.i === 2 && s.eaten > e0, 'eating a scrap completes step 2');
  // step 3: sprint
  await shot('3_sprint'); s = await info(); ok(TOUCH ? /SPRINT/.test(s.text) && s.pulse === 'b-sprint' : /Shift/.test(s.text), 'step 3 names the sprint control' + (TOUCH ? ' and pulses the SPRINT button' : ''));
  await steer(-1, 0); await go(200); s = await info(); ok(s.i === 2, 'swimming without sprint does not complete step 3');
  await hold('sprint', true); await go(60); await hold('sprint', false); await steer(0, 0); s = await info(); ok(s.i === 3, 'holding sprint while swimming completes step 3');
  // step 4: watch an animal
  await shot('4_watch'); s = await info(); ok(!!s.pet && s.text.includes(s.pet.name), 'step 4 puts a harmless animal nearby and names it: ' + (s.pet && s.pet.name));
  s = await chase(s => s.pet, s => s.i !== 3, 3000, s.len * 2.5); ok(s.i === 4, 'staying beside it until the Watching bar fills completes step 4');
  ok(await T.ev(() => Object.values(__game.Sim.seen).some(v => v & 2)), 'its habits are in the field guide');
  // step 5: grow up (hunters do no harm meanwhile)
  await shot('5_grow'); await T.ev(() => { const g = __game, e = g.Player.e, o = g.Sim.make(g.SPECIES.anomalocaris, e.x + 0.3, e.z); o.state = 'chase'; o.target = e; o.t = 20; }); let minHp = 1;
  s = await chase(() => food(), s => { minHp = Math.min(minHp, s.hp); return s.i !== 4 || !s.alive; }, 9000); ok(s.i === 5 && s.mature, 'eating until fully grown completes step 5 (growth ' + s.growth.toFixed(2) + ')');
  ok(s.alive && minHp > 0.99, 'an Anomalocaris set on the player did no harm during the tutorial (lowest health ' + Math.round(minHp * 100) + '%)');
  // step 6: nursery and lay eggs
  await shot('6_breed'); s = await info(); ok(TOUCH ? /LAY EGGS/.test(s.text) : /press E/.test(s.text), 'step 6 names the lay-eggs control');
  s = await chase(s => s.nur, s => !!s.atSite, 6000); ok(!!s.atSite, 'reached the nursery'); await T.frames(3); if (TOUCH) { const u = await info(); ok(u.pulse === 'b-use', 'the LAY EGGS button pulses'); const pr = await pairs(); ok(pr.length === 0, 'at the nursery no two HUD pieces overlap' + (pr.length ? ': ' + pr.join('; ') : '')); await T.shot(`r3_tut_6b_nursery_${TAG}`); }
  if (PRACTICE) {      // practice goes on to a borrowed skull and the bite lesson, then back to the title with nothing saved
    await press('use'); await T.frames(3); const c1 = await T.ev(() => ({ st: __game.G.state, h: (document.querySelector('#card h1') || {}).textContent })); ok(c1.st === 'card' && /biting/.test(c1.h), 'laying eggs in practice leads to: "' + c1.h + '"'); await T.shot(`r3_practice_card_${TAG}`);
    await P.click('#card-go'); await T.frames(4); s = await info(); ok(s.st === 'play' && s.bite && !!s.pet && /Space/.test(s.text), 'the bite lesson follows, with ' + (s.pet && s.pet.name)); await shot('7_bite');
    for (let k = 0; k < 40; k++) { s = await chase(s => s.pet, async s => !s.bite || (s.pet && Math.hypot(s.pet.x - s.x, s.pet.z - s.z) < s.len * 0.7), 400); if (!s.bite) break; await press('bite'); s = await info(); if (!s.bite) break; }
    ok(!s.bite, 'a real bite completes it'); await P.waitForTimeout(1500); await T.frames(2); const c2 = await T.ev(() => ({ st: __game.G.state, h: (document.querySelector('#card h1') || {}).textContent })); ok(c2.st === 'card' && /everything/.test(c2.h), 'then the closing card: "' + c2.h + '"'); await T.shot(`r3_practice_end_${TAG}`);
    await P.click('#card-go'); await T.frames(3); ok(await T.ev(() => __game.G.state === 'title' && [1, 2, 3, 4].every(i => !__game.Slots.get(i)) && !localStorage.getItem('deeptime.v1.cur')), 'back on the title, and practice saved nothing (four empty slots)');
    console.log('  console errors: ' + T.errors.length); fails += T.errors.length; console.log(fails ? `TUTORIAL ${MODE}: ${fails} FAILED` : `TUTORIAL ${MODE}: all checks pass`); await T.browser.close(); return; }
  await press('use'); await T.frames(3); s = await info(); ok(s.st === 'clutch' && !s.on && !s.shown, 'laying eggs completes the tutorial (6 of 6) and the clutch hatches' + (s.st === 'clutch' ? '' : ' [state ' + s.st + ', on ' + s.on + ', shown ' + s.shown + ', atSite ' + s.atSite + ']'));
  ok(await T.ev(() => { const v = __game.Slots.get(1); return v && v.tut === 1 && v.name === 'Addie'; }), 'tutorial-done is saved in the player\'s slot');
  // ---- the bite lesson: first generation with a skull ----
  await T.ev(() => { const g = __game; g.Clutch.pick(0); if (g.Player.mp < 60) g.grant(60); g.Evo.silent = true; g.Evo.act('buy:cranium'); g.Evo.act('hatch'); g.Evo.silent = false; if (g.G.state === 'card') document.getElementById('card-go').click(); }); await T.frames(4);
  s = await info(); ok(s.st === 'play' && s.bite && s.shown && !!s.pet, 'generation 2 with a skull: the bite lesson appears with a small animal nearby: ' + (s.pet && s.pet.name));
  await shot('7_bite'); ok(TOUCH ? /BITE/.test(s.text) && s.pulse === 'b-bite' : /Space/.test(s.text), 'it names the bite control' + (TOUCH ? ' and pulses the BITE button' : ''));
  await go(900); s = await info(); ok(s.bite, 'the bite lesson waits');
  const eat1 = s.eaten; let tries = 0;
  for (; tries < 40; tries++) { s = await chase(s => s.pet, async s => !s.bite || (s.pet && Math.hypot(s.pet.x - s.x, s.pet.z - s.z) < s.len * 0.7), 400); if (!s.bite) break; await press('bite'); s = await info(); if (!s.bite) break; }
  ok(!s.bite && s.eaten > eat1 && !s.shown, 'a real bite on the animal completes it (after ' + (tries + 1) + ' approach' + (tries ? 'es' : '') + ')'); await T.frames(4); await T.shot(`r3_tut_8_after_bite_${TAG}`);
  ok(await T.ev(() => __game.Slots.get(1).tb === 1), 'bite-lesson-done is saved in the slot');
  // ---- a continued game does not replay it ----
  await P.reload(); await P.waitForFunction('window.__booted'); await T.frames(2); await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.6); }); await T.shot(`r3_slots_one_${TAG}`);
  if (TOUCH) await P.tap('#t-start'); else await P.click('#t-start'); await T.frames(3); await T.ev(() => { if (__game.G.state === 'card') document.getElementById('card-go').click(); }); await T.frames(3);
  s = await info(); ok(s.st === 'play' && !s.on && !s.bite && !s.shown, 'Continue as Addie: no tutorial, no bite lesson');
  // ---- How to play (practice) and Skip ----
  await T.ev(() => { document.getElementById('h-pause').click(); document.getElementById('p-quit').click(); }); await T.frames(3); const before = await T.ev(() => localStorage.getItem('deeptime.v1.slot1'));
  if (TOUCH) await P.tap('#t-how'); else await P.click('#t-how'); await T.frames(2); if (TOUCH) await P.tap('#card-go'); else await P.click('#card-go'); await T.frames(3);
  s = await info(); ok(s.st === 'play' && s.on && s.i === 0, '"How to play" on the title replays the tutorial as a practice game');
  await T.ev(() => document.getElementById('h-pause').click()); await T.frames(3); await T.shot(`r3_pause_skip_${TAG}`); ok(await T.ev(() => !!document.getElementById('p-skip')), 'the pause menu offers Skip tutorial while it runs');
  if (TOUCH) await P.tap('#p-skip'); else await P.click('#p-skip'); await T.frames(3); s = await info(); ok(s.st === 'title' && !s.on, 'Skip ends the practice and returns to the title');
  ok(before === await T.ev(() => localStorage.getItem('deeptime.v1.slot1')), 'practice did not touch the saved game');
  console.log('  console errors: ' + T.errors.length); T.errors.slice(0, 5).forEach(e => console.log('    ' + e.slice(0, 200))); fails += T.errors.length;
  console.log(fails ? `TUTORIAL ${MODE}: ${fails} FAILED` : `TUTORIAL ${MODE}: all checks pass`); await T.browser.close(); if (fails) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
