// narration: playback of present recordings, queueing without overlap, ducking, subtitles for missing recordings, and no console errors
const { launch } = require('./lib');
// self-contained: makes three short tone files for ids that have no recording yet, rebuilds, and removes them again afterwards
const { execSync } = require('child_process'), fs = require('fs'), path = require('path'); const ROOT = path.join(__dirname, '..'), AD = path.join(ROOT, 'dist', 'audio'); const made = [];
function setup() { fs.mkdirSync(AD, { recursive: true }); for (const id of ['title', 'stage_cambrian', 'mature_first']) { const f = path.join(AD, id + '.mp3'); if (!fs.existsSync(f)) { execSync(`ffmpeg -loglevel error -y -f lavfi -i "sine=frequency=330:duration=1.2" -ac 1 -b:a 48k "${f}"`); made.push(f); } } execSync('node build.js', { cwd: ROOT }); }
function teardown() { for (const f of made) fs.unlinkSync(f); try { if (!fs.readdirSync(AD).length) fs.rmdirSync(AD); } catch (e) { } console.log(execSync('node build.js', { cwd: ROOT }).toString().split('\n')[0]); }
(async () => {
  setup();
  const T = await launch({ w: 900, h: 520 }); await T.ev(() => { __game.setQuality('low'); __game.lockScale(0.5); });
  const have = await T.ev(() => Object.keys(__game.Narr.have)); console.log('recordings embedded at build:', have.join(','));
  const before = await T.ev(() => ({ unlocked: __game.Narr.unlocked, cur: __game.Narr.cur, el: !!__game.Narr.el })); console.log('before first tap:', JSON.stringify(before));
  await T.ev(() => { const N = __game.Narr; window.__ev = []; let last = null; setInterval(() => { if (N.cur !== last) { if (last) window.__ev.push(['end', last, Math.round(performance.now())]); if (N.cur) window.__ev.push(['start', N.cur, Math.round(performance.now()), !!N.have[N.cur]]); last = N.cur; } }, 20); });
  await T.page.click('#t-start'); await T.frames(2);
  await T.ev(() => { const a = __game.Narr.el; if (a) { a.addEventListener('playing', () => window.__ev.push(['audio-playing', a.src.split('/').pop(), Math.round(performance.now())])); a.addEventListener('ended', () => window.__ev.push(['audio-ended', a.src.split('/').pop(), Math.round(performance.now())])); } });
  await T.page.click('#card-go'); await T.frames(2);
  // queue a line with no recording behind the two that have one, plus one more with a recording
  await T.ev(() => { __game.Narr.say('clutch_first'); __game.Narr.say('mature_first'); });
  const mid = await T.ev(() => ({ cur: __game.Narr.cur, q: __game.Narr.q.slice(), subs: document.getElementById('subs').textContent.slice(0, 40), subsHidden: document.getElementById('subs').classList.contains('hidden') })); console.log('while speaking:', JSON.stringify(mid));
  await T.page.waitForFunction(() => !__game.Narr.cur && !__game.Narr.q.length, null, { timeout: 60000 });
  const ev = await T.ev(() => window.__ev); const starts = ev.filter(e => e[0] === 'start'), ends = ev.filter(e => e[0] === 'end');
  console.log('lines spoken in order:', starts.map(e => e[1] + (e[3] ? '(audio)' : '(subtitle only)')).join(' > '));
  let overlap = false; for (let i = 1; i < starts.length; i++) if (starts[i][2] < ends[i - 1][2]) overlap = true; console.log('overlap between lines:', overlap);
  console.log('audio element events:', ev.filter(e => e[0].startsWith('audio')).map(e => e[0].slice(6) + ':' + e[1]).join(' '));
  console.log('subtitle hidden after the queue:', await T.ev(() => document.getElementById('subs').classList.contains('hidden')));
  // switching narration off stops the voice and hides the subtitle at once
  await T.ev(() => { __game.Narr.done = {}; __game.Narr.say('title', true); }); await T.frames(2);
  const off = await T.ev(() => { const g = __game; g.G.settings.narr = false; g.Narr.apply(); return { cur: g.Narr.cur, hidden: document.getElementById('subs').classList.contains('hidden'), paused: g.Narr.el ? g.Narr.el.paused : null }; }); console.log('after switching narration off:', JSON.stringify(off));
  await T.ev(() => { __game.G.settings.narr = true; });
  console.log('errors:', T.errors.length, T.errors.slice(0, 3).join(' | ').slice(0, 300)); await T.browser.close(); teardown();
})().catch(e => { console.error(e); try { teardown(); } catch (x) { } process.exit(1); });
