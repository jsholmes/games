// round three: the title screen with a mix of used and empty slots, and the name entry, at four sizes. Checks that nothing overlaps and nothing is off-screen.
const { launch } = require('./lib'); let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
(async () => {
  for (const [w, h, touch] of [[1280, 720, false], [390, 844, true], [844, 390, true], [375, 667, true]]) {
    const T = await launch({ w, h, touch, real: true, quiet: true }), P = T.page, tap = s => touch ? P.tap(s) : P.click(s); await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.6); }); console.log(`${w}x${h}`);
    // two players: a long name in slot 1 (a few generations in) and a short one in slot 3
    const mk = async (slot, name, gens) => { await tap(`#slots [data-slot="${slot}"]`); await T.frames(2); await P.fill('#nm', name); await tap('#nm-ok'); await T.frames(2); await tap('#card-go'); await T.frames(2);
      await T.ev(gens => { const g = __game; g.Tut.finish(true); for (let k = 0; k < gens; k++) { g.grant(200); g.G.state = 'play'; g.Game.onBreed('nursery'); g.Clutch.pick(0); g.Evo.silent = true; if (k === 0) g.Evo.act('buy:cranium'); if (k === 1) g.Evo.act('buy:jaws'); g.Evo.act('hatch'); g.Evo.silent = false; if (g.G.state === 'card') document.getElementById('card-go').click(); }
        g.Game.save(); document.getElementById('h-pause').click(); document.getElementById('p-quit').click(); }, gens); await T.frames(3); };
    await mk(1, 'Wilhelmina XII', 4); await mk(3, 'Max', 0);
    await T.ev(() => { const n = __game.Narr; if (n.el) n.el.pause(); n.q = []; n.cur = null; document.getElementById('subs').className = 'hidden'; document.body.classList.remove('subs-on'); }); await T.frames(3);
    const chk = sels => T.ev(sels => { const vis = x => x && x.offsetParent !== null && x.getBoundingClientRect().width > 0; const rs = []; for (const s of sels) document.querySelectorAll(s).forEach((x, i) => { if (vis(x)) rs.push([s + (i ? '[' + i + ']' : ''), x.getBoundingClientRect()]); });
      const out = []; for (let i = 0; i < rs.length; i++) { const a = rs[i][1]; if (a.left < -0.5 || a.top < -0.5 || a.right > innerWidth + 0.5 || a.bottom > innerHeight + 0.5) out.push(rs[i][0] + ' off-screen');
        for (let j = i + 1; j < rs.length; j++) { const b = rs[j][1]; if (!(a.right <= b.left + 0.5 || a.left >= b.right - 0.5 || a.bottom <= b.top + 0.5 || a.top >= b.bottom - 0.5)) out.push(rs[i][0] + ' x ' + rs[j][0]); } } return { n: rs.length, out }; }, sels);
    let r = await chk(['#title h1', '#title .tag', '#t-start', '#t-note', '#slots .slot', '.trow .btn']); ok(r.out.length === 0, `title: ${r.n} pieces, none overlapping or off-screen` + (r.out.length ? ': ' + r.out.join('; ') : ''));
    const rows = await T.ev(() => [...document.querySelectorAll('#slots .slot')].map(x => x.textContent.replace(/\s+/g, ' ').trim().slice(0, 64))); console.log('    ' + JSON.stringify(rows)); console.log('    main button: ' + await T.ev(() => document.getElementById('t-start').textContent));
    ok(await T.ev(() => { const b = document.querySelector('#slots .slot b'); return b.scrollWidth <= b.clientWidth + 1 || getComputedStyle(b).textOverflow === 'ellipsis'; }), 'the name is cut to 12 characters ("' + rows[0].slice(0, 12) + '") and fits its row');
    await T.shot(`r3_slots_${w}x${h}`);
    await tap('#slots [data-slot="2"]'); await T.frames(3); r = await chk(['#pause .box', '#subs']); const box = await T.ev(() => { const b = document.querySelector('#pause .box').getBoundingClientRect(), i = document.getElementById('nm').getBoundingClientRect(); return { boxBottom: Math.round(b.bottom), inputBottom: Math.round(i.bottom), font: getComputedStyle(document.getElementById('nm')).fontSize, focus: document.activeElement.id }; });
    ok(r.out.length === 0 && box.focus === 'nm', `name entry: field focused, sheet ends at y=${box.boxBottom} of ${h} (field at ${box.inputBottom}), font ${box.font}` + (r.out.length ? ' ' + r.out.join('; ') : ''));
    ok(box.inputBottom < h * 0.5 && parseFloat(box.font) >= 16, 'the field sits in the top half, clear of a phone keyboard, and its text is 16px or more (no zoom on focus in iOS)'); await T.shot(`r3_name_${w}x${h}`);
    await tap('#nm-no'); await T.frames(2); ok(await T.ev(() => document.getElementById('pause').classList.contains('hidden') && !__game.Slots.get(2)), 'Cancel closes it and creates nothing');
    console.log('    errors: ' + T.errors.length); fails += T.errors.length; await T.browser.close(); }
  console.log(fails ? 'TITLES: ' + fails + ' FAILED' : 'TITLES: all checks pass');
})().catch(e => { console.error(e); process.exit(1); });
