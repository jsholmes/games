// round three: phone layout checks that do not depend on catching a moment in play. Each piece is forced on screen and measured.
// toast x discovery card x bars x buttons; Watching chip x LAY EGGS button; settings rows inside the sheet. At 390x844, 375x667 and 844x390.
const { launch } = require('./lib'); let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
(async () => { for (const [w, h] of [[390, 844], [375, 667], [844, 390]]) { const T = await launch({ w, h, touch: true, quiet: true }); await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); }); console.log(w + 'x' + h);
  await T.page.tap('#t-start'); await T.frames(2); await T.page.tap('#card-go'); await T.frames(2);
  await T.ev(() => { const g = __game; g.Input.setMode('touch'); g.Tut && g.Tut.finish(true); g.Player.mature = true; g.Player.growth = 1; g.Player.e.x = g.World.nursery.x; g.Player.e.z = g.World.nursery.z; g.step(2); }); await T.frames(4);
  const r = await T.ev(() => { const g = __game; const R = s => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); }, hit = (a, b) => !(a[2] <= b[0] || a[0] >= b[2] || a[3] <= b[1] || a[1] >= b[3]);
    g.UI.sighted(g.SPECIES.jellyfish); g.UI.toastNow('<b>That is biting.</b> Anything with a <b>green ring</b> will fit in your mouth.', 9000);       // the longest scientific name in the game, and the longest new toast
    const subs = document.getElementById('subs'); subs.textContent = 'A trilobite, armoured in a shell of three lobes. Animals like this will plough the sea floor for more than two hundred and fifty million years.'; subs.className = '';
    const watch = document.getElementById('watch'); watch.classList.remove('hidden'); watch.firstChild.textContent = 'Watching Pulmonoscorpius';
    const names = ['#toast .toast', '#sight', '#hud .tl', '#hud .tr', '#subs', '#watch', '#b-use', '#b-bite', '#b-sprint', '#stick', '#saved'], vis = x => x && !x.classList.contains('hidden') && x.offsetParent !== null && getComputedStyle(x).display !== 'none';
    const rs = names.filter(n => vis(document.querySelector(n))).map(n => [n, R(n)]), out = []; for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) if (hit(rs[i][1], rs[j][1])) out.push(rs[i][0] + ' x ' + rs[j][0]);
    const use = vis(document.getElementById('b-use')); document.getElementById('h-pause').click(); const box = document.querySelector('#pause .box').getBoundingClientRect();
    const past = [...document.querySelectorAll('#pause .row > *')].filter(x => { const b = x.getBoundingClientRect(); return b.right > box.right - 4 || b.left < box.left; }).map(x => x.textContent.slice(0, 20));
    return { shown: rs.map(x => x[0]).join(' '), out, use, past }; });
  console.log('    on screen together: ' + r.shown); ok(r.use, 'the LAY EGGS button is up (at the nursery, fully grown)'); ok(r.out.length === 0, 'no two of them overlap' + (r.out.length ? ': ' + r.out.join('; ') : ''));
  ok(r.past.length === 0, 'every settings row and its switch is inside the pause sheet' + (r.past.length ? ': ' + r.past.join('; ') : '')); await T.frames(3); await T.shot(`r3_layout_${w}x${h}`);
  console.log('    errors: ' + T.errors.length); fails += T.errors.length; await T.browser.close(); }
  console.log(fails ? 'LAYOUT3: ' + fails + ' FAILED' : 'LAYOUT3: all checks pass'); })().catch(e => { console.error(e); process.exit(1); });
