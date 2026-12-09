// round two, part B: sibling choice, bonus question (both phases), forecast prediction and its result, recap card, subtitles, saved note, ending path
const { launch } = require('./lib');
(async () => {
  const [w, h, touch] = [+(process.argv[2] || 1280), +(process.argv[3] || 720), process.argv[4] === '1']; const tag = `${w}x${h}`; const log = [];
  const T = await launch({ w, h, touch }); await T.ev(() => { __game.setQuality('medium'); __game.lockScale(1); });
  const tap = async sel => { if (touch) await T.page.tap(sel); else await T.page.click(sel); };
  await tap('#t-start'); await T.frames(2); await T.shot(`r2_subs_card_${tag}`); log.push('title line: ' + await T.ev(() => __game.Narr.played.join(',') + ' | subtitle: ' + document.getElementById('subs').textContent.slice(0, 40)));
  await tap('#card-go'); await T.frames(2);
  await T.ev(() => { const g = __game; g.Game.tut = 9; g.grant(120); g.step(60); g.G.state = 'play'; g.Game.onBreed('nursery'); }); await T.frames(4); await T.shot(`r2_clutch_${tag}`);
  log.push('clutch: ' + await T.ev(() => __game.G.state + ' ' + JSON.stringify(__game.Clutch.sibs.map(s => s.notes))));
  if (touch) await tap('.sib[data-i="1"]'); else await T.page.keyboard.press('Digit2'); await T.frames(3);
  log.push('after pick: ' + await T.ev(() => __game.G.state));
  await tap('[data-act="buy:cranium"]'); await T.frames(3); await T.shot(`r2_quiz_ask_${tag}`);
  // wrong answer first: nothing lost, retry after 30 more points
  await T.ev(() => { const q = __game.Quiz.cur; const wrong = [...document.querySelectorAll('#quiz .an')].find(b => b.dataset.k !== '0'); wrong.click(); }); await T.frames(3); await T.shot(`r2_quiz_wrong_${tag}`);
  log.push('after wrong: ' + await T.ev(() => JSON.stringify(__game.Quiz.state.cranium) + ' wait ' + __game.Quiz.wait('cranium') + ' mp ' + __game.Player.mp));
  if (touch) await tap('#qz-ok'); else await T.page.keyboard.press('Enter'); await T.frames(2);
  log.push('row while waiting: ' + await T.ev(() => { const q = document.querySelector('#evo-list .qz'); return q ? q.textContent.slice(0, 70) : 'none'; }));
  await T.ev(() => { __game.G.stats.earned += 30; __game.Evo.refresh(false); }); await tap('[data-act="quiz:cranium"]'); await T.frames(2);
  const before = await T.ev(() => { const g = __game; return document.querySelector('#e-stats .st b').textContent; });
  if (touch) await T.ev(() => document.querySelector('#quiz .an[data-k="0"]').click()); else { const idx = await T.ev(() => __game.Quiz.cur.order.indexOf(0) + 1); await T.page.keyboard.press('Digit' + idx); } await T.frames(3); await T.shot(`r2_quiz_right_${tag}`);
  await tap('#qz-ok'); await T.frames(2);
  log.push('mastered: ' + await T.ev(() => __game.Quiz.won('cranium')) + ' health shown ' + before + ' -> ' + await T.ev(() => document.querySelector('#e-stats .st b').textContent) + ' | row: ' + await T.ev(() => document.querySelector('#evo-list .qz.won') ? document.querySelector('#evo-list .qz.won').textContent.slice(0, 50) : 'none'));
  await tap('[data-act="tab:world"]'); await T.frames(3); await T.shot(`r2_predict_${tag}`);
  await T.ev(() => document.querySelector('[data-act="pred:0"]').click()); await T.frames(2);
  log.push('prediction stored: ' + await T.ev(() => JSON.stringify(__game.Game.predNext && { key: __game.Game.predNext.key, right: __game.Game.predNext.right })));
  await tap('#e-go'); await T.frames(3);
  log.push('hatched: ' + await T.ev(() => JSON.stringify({ st: __game.G.state, gen: __game.Game.gen, saved: document.getElementById('saved').className, subs: document.getElementById('subs').textContent.slice(0, 50), q: __game.Narr.q.length, played: __game.Narr.played.join(',') })));
  await T.frames(2); await T.shot(`r2_play_subs_${tag}`);
  const mp1 = await T.ev(() => { const g = __game; g.step(30); g.G.state = 'play'; const m = g.Player.mp; g.Game.onBreed('nursery'); return m; }); await T.frames(4); await T.shot(`r2_predres_${tag}`);
  log.push('prediction result: ' + await T.ev(() => { const p = document.querySelector('.predres'); return p ? p.textContent.slice(0, 90) : 'none'; }) + ' | mp ' + mp1 + ' -> ' + await T.ev(() => __game.Player.mp));
  await T.ev(() => { __game.Clutch.pick(0); __game.Evo.act('hatch'); }); await T.frames(4); await T.shot(`r2_recap_${tag}`);
  log.push('recap: ' + await T.ev(() => { const r = document.querySelector('.recap'); return (r ? r.textContent.replace(/\s+/g, ' ').slice(0, 150) : 'none') + ' | stage ' + __game.Game.stage().id; }));
  await T.ev(() => { const g = __game; document.getElementById('card-go').click(); const ge = { s: { size: 9, girth: 3, tail: 0, metab: 3, eyes: 3, fins: 3, jaw: 3, armour: 1 }, i: {}, hue: 2, pat: 2 }; ['cranium', 'jaws', 'pairedfins', 'bone', 'lung', 'lobefins', 'wrists', 'digits', 'ribcage', 'dryskin', 'eyelids', 'amnion'].forEach(i => ge.i[i] = 1);
    const like = ['Pikaia', 'Haikouichthys', 'Climatius', 'Cheirolepis', 'Tiktaalik', 'Acanthostega', 'Pederpes']; g.Game.hist = like.map((l, i) => ({ st: i, gen: i * 2 + 2, gr: [0, 1, 2, 3, 5, 6, 7][i], len: 0.05 * Math.pow(1.4, i), like: l }));
    g.jump(7, ge); g.Game.gen = 19; g.G.state = 'play'; g.Game.onBreed('goal'); }); await T.frames(6); await T.shot(`r2_ending_${tag}`);
  log.push('ending path nodes: ' + await T.ev(() => document.querySelectorAll('.pn').length) + ' state ' + await T.ev(() => __game.G.state));
  console.log(log.join('\n')); console.log('errors:', T.errors.length, T.errors.slice(0, 3).join(' | ').slice(0, 400)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
