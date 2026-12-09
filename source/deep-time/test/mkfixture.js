// writes test/fixtures/old_save.json: a single-key save made by the round-two build (before save slots), for the migration test
const { launch } = require('./lib'); const fs = require('fs'), path = require('path');
(async () => {
  const T = await launch({ w: 800, h: 450, quiet: true }); await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  await T.page.click('#t-start'); await T.frames(1); await T.page.click('#card-go'); await T.frames(1);
  await T.ev(() => { const g = __game; g.Game.tut = 9; g.bot(true); for (let i = 0; i < 40 && g.G.state === 'play'; i++) g.step(600); g.bot(false); });
  await T.ev(() => { const g = __game; if (g.G.state === 'clutch') g.Clutch.pick(0); g.Evo.act('buy:cranium'); if (g.Quiz.cur) g.Quiz.answer(0); g.Quiz.close(); g.Game.setPred(0); g.Evo.act('hatch'); const c = document.getElementById('card-go'); if (c) c.click(); g.step(300); g.Game.save(true); });
  const raw = await T.ev(() => ({ save: localStorage.getItem('deeptime.v1.save'), settings: localStorage.getItem('deeptime.v1.settings'), keys: Object.keys(localStorage) }));
  fs.writeFileSync(path.join(__dirname, 'fixtures', 'old_save.json'), JSON.stringify(raw)); const s = JSON.parse(raw.save);
  console.log('fixture keys', raw.keys.join(','), '| gen', s.gen, 'grade inn', Object.keys(s.genome.i).join(','), 'mp', s.mp, 'seen', Object.keys(s.seen).length, 'quiz', JSON.stringify(s.x.quiz), 'pred', !!s.x.pred, 'bytes', raw.save.length);
  await T.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
