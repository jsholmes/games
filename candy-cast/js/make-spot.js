// The Make Spot button: type anything at all, and the game makes its best guess at that place.
// Real places come from find-place.js. Words nobody knows become a dream place.
import { loadPlaces, findPlaces, kindsFor, makePlace, dreamPlace, isRude } from './find-place.js';
import { KIND_INFO } from './places.js';

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IDEAS = ['Loch Ness', 'The Moon', 'Tokyo', 'Candy volcano', 'Grandma\'s pond', 'Hawaii', 'Pirate island', 'Mount Everest', 'Lake Tahoe', 'Dinosaur jungle', 'Paris', 'Under the sea', 'Egypt', 'Ghost ship', 'Antarctica', 'Rainbow castle'];

// What do these words mean? Gives { place, found, more }: the best guess, what the search found, and other guesses.
export function guess(text) {
  text = String(text).trim();
  if (isRude(text)) return { place: dreamPlace(text), found: null, more: [] };
  const hits = findPlaces(text, 5), best = hits[0];
  if (!best) return { place: dreamPlace(text), found: null, more: [] };
  return { place: makePlace(best, {}), found: best, more: hits.slice(1, 4) };
}

// host: where to draw. api: { fishAt, fishImg, caught, watch, go(place), owned(place), price(place), buy(place), S, tune, beep }
export function renderMakeSpot(host, api) {
  let now = null, words = '', live = true;
  const q = (s) => host.querySelector(s), some = [...IDEAS].sort(() => Math.random() - .5).slice(0, 4);
  host.innerHTML = `<h2>🪄 Make a Spot</h2><p>Type anything, and I'll turn it into a place to fish!</p>
    <form class="mk-form"><input type="text" maxlength="60" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="A town, a lake, the Moon..." aria-label="What should I make?"><button class="btn green" type="submit">Make it!</button></form>
    <div class="row mk-ideas">${some.map((s) => `<button type="button" class="pill">${esc(s)}</button>`).join('')}</div><div class="mk-out" aria-live="polite"></div>`;
  const input = q('input'), out = q('.mk-out');
  host.querySelectorAll('.mk-ideas button').forEach((b) => b.onclick = () => { input.value = b.textContent; make(); });
  q('form').onsubmit = (e) => { e.preventDefault(); make(); };

  async function make() {
    words = input.value.trim(); if (!words) { input.focus(); return; }
    const mine = words; input.blur(); out.innerHTML = '<p class="mk-wait">✨ Making it...</p>';
    let real = true;
    try { await loadPlaces(); } catch (e) { console.error(e); real = false; }   // no internet the very first time: we can still dream
    if (!live || mine !== words) return;
    try { now = real ? guess(words) : { place: dreamPlace(words), found: null, more: [] }; } catch (e) { console.error(e); now = { place: dreamPlace(words), found: null, more: [] }; }
    api.tune([523, 698, 880, 1175]); draw();
  }
  function draw() {
    const { place: p, found, more } = now, kinds = found ? kindsFor(found) : [], fish = api.fishAt(p), dream = p.kind === 'dream';
    const own = api.owned(p), cost = api.price(p), poor = cost - api.S.coins;
    const show = [...fish].sort((a, b) => (p.fish || []).includes(b.id) - (p.fish || []).includes(a.id)).slice(0, 6);
    out.innerHTML = `<div class="mk-card ${dream ? 'dream' : ''}"><h3>${KIND_INFO[p.kind].icon} ${esc(p.name)}</h3><p class="small">${esc(p.where)}</p><p>${esc(p.blurb)}</p>
      ${kinds.length > 1 ? `<div class="row">${kinds.map((k) => `<button type="button" class="pill ${k === p.kind ? 'on' : ''}" data-kind="${k}">${KIND_INFO[k].icon} ${KIND_INFO[k].label}</button>`).join('')}</div>` : ''}
      <div class="strip">${show.map((f) => api.fishImg(f)).join('')}</div>
      ${own || !cost ? `<button type="button" class="btn big green" data-go>🎣 Go fishing here!</button>${own ? '' : '<p class="small">🎁 Your first Make Spot place is free!</p>'}` : `<button type="button" class="btn big gold" data-go ${poor > 0 ? 'disabled' : ''}>Make it mine for 🪙&nbsp;${cost}</button><p class="small">${poor > 0 ? `You need ${poor} more ${poor === 1 ? 'coin' : 'coins'}. Catch some fish!` : 'Then it is yours to keep!'}</p>`}
      ${more.length || !dream ? `<p class="small">Not what you meant?</p><div class="row">${more.map((f, i) => `<button type="button" class="pill" data-more="${i}">${esc(f.name)}, ${esc(f.where)}</button>`).join('')}${dream ? '' : '<button type="button" class="pill" data-dream>✨ Make it magic</button>'}</div>` : ''}</div>`;
    out.querySelector('[data-go]').onclick = () => (api.owned(now.place) ? api.go(now.place) : api.buy(now.place));
    out.querySelectorAll('[data-kind]').forEach((b) => b.onclick = () => { api.beep(560, .05); now.place = makePlace(found, { kind: b.dataset.kind }); draw(); });
    out.querySelectorAll('[data-more]').forEach((b) => b.onclick = () => { api.beep(560, .05); const f = more[+b.dataset.more]; now = { place: makePlace(f, {}), found: f, more: [found, ...more].filter((x) => x && x !== f).slice(0, 3) }; draw(); });
    const d = out.querySelector('[data-dream]'); if (d) d.onclick = () => { api.beep(700, .05); now = { place: dreamPlace(words), found: null, more: [found, ...more].slice(0, 3) }; draw(); };
    api.watch(out); out.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  loadPlaces().catch(() => {});   // get the list of places ready while you type
  if (matchMedia('(hover: hover)').matches) input.focus();
  return () => { live = false; };
}
