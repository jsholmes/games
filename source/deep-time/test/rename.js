// rename a player from the title screen: the moved-in "Player 1", and a player who is not the last one played
const { launch } = require('./lib'); const path = require('path'), fs = require('fs');
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/old_save.json'), 'utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
(async () => {
  for (const [w, h, touch] of [[1280, 720, false], [390, 844, true], [844, 390, true]]) {
    console.log(`rename at ${w}x${h}`);
    let T = await launch({ w, h, touch, real: true, quiet: true });
    await T.ev(fx => { localStorage.clear(); localStorage.setItem('deeptime.v1.save', fx); }, FX.save); await T.page.reload(); await T.page.waitForFunction('window.__booted', null, { timeout: 60000 }); await T.frames(3);
    const before = await T.ev(() => { const s = __game.Slots.get(1); return { name: s.name, gen: s.gen, mp: s.mp, g: JSON.stringify(s.genome) }; });
    ok(before.name === 'Player 1', 'the moved-in game is called Player 1');
    const tapEl = async sel => { if (touch) await T.page.tap(sel); else await T.page.click(sel); await T.frames(2); };
    await tapEl('#slots [data-ren="1"]');
    ok(await T.ev(() => { const n = document.getElementById('nm'); return !!n && n.value === 'Player 1' && document.querySelector('#pause h2').textContent === 'New name?'; }), 'Name opens the field with the present name in it');
    await T.shot(`r3_rename_${w}x${h}`);
    await T.page.fill('#nm', 'Kit <b>'); await T.page.keyboard.press('Enter'); await T.frames(3);
    const after = await T.ev(() => { const s = __game.Slots.get(1); return { name: s.name, gen: s.gen, mp: s.mp, g: JSON.stringify(s.genome), state: __game.G.state, row: document.querySelector('#slots .slot b').innerHTML, btn: document.getElementById('t-start').textContent }; });
    ok(after.name === 'Kit <b>' && after.gen === before.gen && after.mp === before.mp && after.g === before.g, 'the name changes and nothing else does');
    ok(after.state === 'title' && after.row === 'Kit &lt;b&gt;' && after.btn === 'Continue as Kit <b>', 'still on the title, new name shown as text: ' + after.row + ' | ' + after.btn);
    // nothing overlaps in a used row
    const box = await T.ev(() => { const r = document.querySelector('#slots .slot.used'), q = s => r.querySelector(s).getBoundingClientRect(); const a = q('.sl-go'), b = q('.sl-ren'), c = q('.sl-del'); return { go: [a.left, a.right], ren: [b.left, b.right, b.width, b.height], del: [c.left, c.right], vw: innerWidth }; });
    ok(box.go[1] <= box.ren[0] + 0.5 && box.ren[1] <= box.del[0] + 0.5 && box.del[1] <= box.vw && box.ren[2] >= 44 && box.ren[3] >= 40, 'row, Name and delete sit side by side inside the screen ' + JSON.stringify(box.ren.map(Math.round)));
    await T.page.reload(); await T.page.waitForFunction('window.__booted', null, { timeout: 60000 }); await T.frames(3);
    ok(await T.ev(() => __game.Slots.name(1)) === 'Kit <b>', 'the new name survives a reload');
    // cancel leaves the name alone
    await tapEl('#slots [data-ren="1"]'); await T.page.fill('#nm', 'Nope'); await tapEl('#nm-no');
    ok(await T.ev(() => __game.Slots.name(1)) === 'Kit <b>', 'Cancel keeps the old name');
    ok(T.errors.length === 0, 'console errors: ' + T.errors.length + ' ' + T.errors.slice(0, 2).join(' | ').slice(0, 200));
    await T.browser.close();
  }
  console.log(fails ? `RENAME: ${fails} FAILED` : 'RENAME: all checks pass'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
