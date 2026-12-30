// All the menus: the start card, candy kitchen, tackle shop, map, fish book, home, and you.
// The fishing itself is in main.js. The sums and the save are in state.js.
import * as THREE from '../lib/three.module.min.js';
import { SPECIES, SPECIES_BY_ID as BY } from './species.js';
import { tackleStats, suits, bestFor, matches, ROD_BY_ID, REEL_BY_ID, HOOK_BY_ID } from './tackle.js';
import { tackleThumb, createAngler } from './angler3d.js';
import { createFishFactory } from './fish3d.js';
import { getPhoto, keepPhoto } from './photos.js';
import { renderMap } from './map.js';
import { renderMakeSpot } from './make-spot.js';
import { renderBoatYard, boatIcon } from './boat-yard.js';
import { loadPlaces, findPlaces, kindsFor, makePlace, dreamPlace } from './find-place.js';
import { KIND_INFO, REGION_INFO } from './places.js';
import { TOP_VIEWS } from './top-views.js';
import {
  S, save, saveNow, loadInto, needXp, addXp, skill, FLAVORS, FL, BAIT_COST, MAX_BAIT, SPOTS, SP, HATS, SKINS, HAIRS, CLOTHES, HAIR_STYLES, GLASSES, KIT_LOOK,
  COOK, QUALITY, BUCKET_MAX, RARITY_NAME, GEAR, baitLv, unlocked, sel, owned, canCatch, spotFish, fishAt, TOP100, dropPlace, isPlace, ownsPlace, placePrice, placeLock, buyPlace, ownsBoat, boatLock, buyBoat, boatNow, chooseBoat, boatsFor, shoreHere, BOATS, fishValue, weightText, sizeText, catchReward, addCatch,
} from './state.js';

const $ = (id) => document.getElementById(id);
const $$ = (q) => document.querySelectorAll(q);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const coins = (n) => Math.round(n).toLocaleString('en-US') + '🪙';
const stars = (n) => `<span class="stars">${'★'.repeat(n)}</span>`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

let game = {}, fish = null;
const tell = (name, ...a) => { try { return game[name] && game[name](...a); } catch (e) { console.error(e); } };

// ---------- Little menu sounds ----------
let AC = null;
function beep(f, d = .12, v = .06) {
  if (!S.settings.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d);
  } catch (e) { /* no sound here, never mind */ }
}
const tune = (notes, gap = .09) => notes.forEach((n, i) => setTimeout(() => beep(n, .16), i * gap * 1000));

// ---------- Pictures, made only when you can see them ----------
const pics = new Map();
const canvasUrl = (c) => new Promise((ok) => (typeof c === 'string' ? ok(c) : c.toBlob((b) => ok(b ? URL.createObjectURL(b) : ''), 'image/webp', .88)));
function fishPic(id, hidden, w = 240, h = 135) {
  const key = [id, hidden ? 1 : 0, w].join('|');
  if (!pics.has(key)) pics.set(key, Promise.resolve().then(() => fish.thumb(id, w, h, { hidden })).then(canvasUrl).catch(() => { pics.delete(key); return ''; }));
  return pics.get(key);
}
// <img data-fish="mahi"> or <img data-gear="rod|gold"> fill themselves in when they scroll into view.
const queue = []; let busy = false;
const watcher = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { watcher.unobserve(e.target); queue.push(e.target); } if (!busy) work(); }, { rootMargin: '150px' });
async function work() {
  busy = true;
  while (queue.length) {
    const el = queue.shift(); if (!el.isConnected) continue;
    const d = el.dataset; let url = '';
    try {
      if (d.fish) url = await fishPic(d.fish, d.hide === '1', +d.w || 240, +d.h || 135);
      else if (d.gear) { const [k, id] = d.gear.split('|'); url = tackleThumb(THREE, k, id, +d.w || 150, +d.h || 94); }
      else if (d.hatpic) url = hatPic(d.hatpic);
    } catch (e) { console.error(e); }
    if (url) el.src = url;
    if (!d.fish) await new Promise((r) => setTimeout(r, 0));   // let the page breathe between 3D pictures
  }
  busy = false;
}
const watch = (root) => root.querySelectorAll('img[data-fish],img[data-gear],img[data-hatpic]').forEach((el) => watcher.observe(el));
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const fishImg = (sp, o = {}) => { const hide = o.hide ?? !S.dex[sp.id]; return `<img class="pic ${hide ? 'dark' : ''}" src="${BLANK}" alt="" data-fish="${sp.id}" data-hide="${hide ? 1 : 0}" data-w="${o.w || 240}" data-h="${o.h || 135}">`; };
const gearImg = (k, id, w = 150, h = 94) => `<img src="${BLANK}" alt="" style="aspect-ratio:${w}/${h}" data-gear="${k}|${id}" data-w="${w}" data-h="${h}">`;
const dot = (f, extra = '') => `<span class="dot ${FL[f].c === 'rainbow' ? 'rainbow' : ''}" style="background-color:${FL[f].c === 'rainbow' ? '#fff' : FL[f].c};${extra}"></span>`;

// ---------- The top chips, messages and cards ----------
export function hud() {
  $('coins').textContent = S.coins.toLocaleString('en-US');
  $('lvl').textContent = 'Lv ' + S.lvl;
  $('xpfill').style.width = clamp(S.xp / needXp(S.lvl) * 100, 0, 100) + '%';
  const d = $('baitDot'), c = FL[S.bait].c; d.className = 'dot' + (c === 'rainbow' ? ' rainbow' : ''); d.style.backgroundColor = c === 'rainbow' ? '' : c;
  $('baitN').textContent = S.candy[S.bait] || 0;
  $('bucketN').textContent = `${S.bucket.length}/${BUCKET_MAX}`;
  $('spotName').textContent = '📍 ' + SP[S.spot].name;
  const b = boatNow(SP[S.spot]); $('boatChip').innerHTML = `${b ? boatIcon(b) : '🚤'} <b>${b ? esc(BOATS[b].name) : 'Boats'}</b>`;
}
let toastT = 0;
export function toast(html, ms = 2400) { const t = $('toast'); t.innerHTML = html; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }
export function setLoading(text) { $('loading').classList.toggle('show', !!text); if (text) $('loadText').textContent = text; }

const show = (id, on) => { $(id).classList.toggle('show', on); tell('paused', isOpen()); };
let openName = null;
export const isOpen = () => ['panel', 'sheet', 'catch', 'modal', 'start', 'pause'].some((id) => $(id).classList.contains('show'));

// buttons: [{ text, cls, go }]. Tapping any button closes the message first.
export function showMessage(html, buttons = [{ text: 'OK' }]) {
  $('mbody').innerHTML = html + `<div class="row">${buttons.map((b, i) => `<button class="btn ${b.cls || ''}" data-mb="${i}">${b.text}</button>`).join('')}</div>`;
  watch($('mbody'));
  $$('[data-mb]').forEach((el) => el.onclick = () => { show('modal', false); beep(600, .06); const b = buttons[+el.dataset.mb]; if (b.go) b.go(); });
  show('modal', true);
}
// ---------- Pause ----------
// Stops everything, even in the middle of a fight. The fish waits for you!
const isPaused = () => $('pause').classList.contains('show');
const soundWord = () => { $('pauseSound').textContent = S.settings.sound ? '🔊 Sound is on' : '🔇 Sound is off'; };
export function pause() {
  if (isOpen()) return;
  $('pauseWhat').textContent = !['wait', 'fight', 'land'].includes(game.state) ? 'Take a break! Your spot is saved.' : 'Take a break! Your fish will wait for you.';
  soundWord(); show('pause', true); save();
}
function unpause() { if (!isPaused()) return; beep(600, .06); show('pause', false); }
function sheet(html) { $('sbody').innerHTML = html; show('sheet', true); $('sheet').querySelector('.card').scrollTop = 0; watch($('sbody')); }
const closeSheet = () => { if (leaveMake) { leaveMake(); leaveMake = null; } if (leaveYard) { leaveYard(); leaveYard = null; } $('sbody').innerHTML = ''; show('sheet', false); };

const PAGES = { candy: renderCandy, shop: renderShop, spots: renderSpots, book: renderBook, home: renderHome, me: renderMe, settings: renderSettings };
export function openPanel(name) {
  if (name === 'fish' || !PAGES[name]) return closePanel();
  const why = tell('busy');
  if (why) return toast(typeof why === 'string' ? why : 'Finish this fish first! 🎣');
  if (name === 'home') { homeSel = -1; lastDish = null; }
  openName = name; closeSheet(); show('panel', true);
  render(); $('panel').querySelector('.card').scrollTop = 0;
}
export function closePanel() {
  if (leaveMap) { leaveMap(); leaveMap = null; }
  openName = null; batch++; closeSheet(); show('panel', false); $('pbody').innerHTML = ''; tabs(); hud();
}
const tabs = () => $$('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.p === (openName || 'fish')));
function render() {
  if (!openName) return;
  if (leaveMap) { leaveMap(); leaveMap = null; }
  const card = $('panel').querySelector('.card'), y = card.scrollTop;
  PAGES[openName]($('pbody')); card.scrollTop = y; watch($('pbody')); tabs(); hud(); save();
}

// A stop-the-needle game for making candy and cooking.
function meter(host, o, done) {
  const c = .25 + Math.random() * .5;
  host.innerHTML = `<div class="meter"><div class="good" style="left:${(c - o.good / 2) * 100}%;width:${o.good * 100}%"></div><div class="perfect" style="left:${(c - o.perfect / 2) * 100}%;width:${o.perfect * 100}%"></div><div class="needle"></div></div><button class="btn big gold">Stop!</button>`;
  const nd = host.querySelector('.needle'), btn = host.querySelector('button');
  let p = 0, d = 1, lt = performance.now(), live = true;
  (function tick(now) {
    if (!live || !host.isConnected) return;
    const dt = clamp((now - lt) / 1000, 0, .05); lt = now;
    p += d * o.speed * dt; if (p > 1) { p = 1; d = -1; } if (p < 0) { p = 0; d = 1; }
    nd.style.left = p * 100 + '%'; requestAnimationFrame(tick);
  })(lt);
  btn.addEventListener('pointerdown', stop); btn.onclick = stop;
  function stop() { if (!live) return; live = false; const off = Math.abs(p - c), q = off <= o.perfect / 2 ? 2 : off <= o.good / 2 ? 1 : 0; beep([300, 600, 900][q], .15); done(q); }
}
const levelUp = (info) => !info || !info.levels.length ? '' : `<p style="font-size:20px;color:#b06c00">⭐ Level ${info.levels[info.levels.length - 1]}! +${coins(info.coins)}</p>` + info.flavors.map((f) => `<p>${dot(f.id)} New candy: <b>${f.name}</b>!</p>`).join('');
const cheer = (info) => { if (info && info.levels.length) setTimeout(() => tune([784, 988, 1175, 1568], .12), 500); };

// ---------- Candy kitchen ----------
let candySel = null, batch = 0;
function renderCandy(host) {
  candySel = candySel || S.bait; batch++;
  const f = FL[candySel], lv = baitLv(f.id), un = unlocked(f.id);
  const fans = SPECIES.filter((x) => x.fav === f.id && S.dex[x.id]);
  host.innerHTML = `<h2>🍬 Candy Kitchen</h2>
    <p class="small">Fish love candy here! Every kind of fish has one flavor it loves best.</p>
    <div class="grid">${FLAVORS.map((x) => `<button class="tile ${x.id === candySel ? 'on' : ''} ${unlocked(x.id) ? '' : 'locked'}" data-f="${x.id}">
      ${dot(x.id)}<b>${x.name}</b>${unlocked(x.id) ? `<span data-count="${x.id}">× ${S.candy[x.id] || 0}</span>${stars(baitLv(x.id))}${x.id === S.bait ? '<span class="tag new">On your hook</span>' : ''}` : `<span>🔒 Level ${x.lvl}</span>`}</button>`).join('')}</div>
    <div id="kitchen">
      <h3>${dot(f.id)} ${f.name} Twinkle Drops</h3>
      ${un ? `<p>You have ${S.candy[f.id] || 0}. Bait level <span class="stars">${'★'.repeat(lv)}${'☆'.repeat(MAX_BAIT - lv)}</span></p>
      <div class="row">
        <button class="btn" id="makeBtn">Make candy</button>
        <button class="btn blue" id="useBtn" ${S.bait === f.id ? 'disabled' : ''}>${S.bait === f.id ? 'On your hook' : 'Use as bait'}</button>
        ${lv < MAX_BAIT ? `<button class="btn gold" id="upBtn" ${S.coins < BAIT_COST[lv + 1] ? 'disabled' : ''}>Level up ★ ${coins(BAIT_COST[lv + 1])}</button>` : '<span class="pill">⭐ Top level!</span>'}
      </div>
      <p class="small">A higher level brings bigger and rarer fish.</p>
      ${fans.length ? `<h3>Fish that love ${f.name}</h3><div class="likes">${fans.slice(0, 12).map((x) => `<div>${fishImg(x)}${x.name}</div>`).join('')}</div>` : `<p class="small">Catch fish to find out who loves ${f.name}!</p>`}` : `<p>Reach level ${f.lvl} to unlock this flavor!</p>`}
    </div>`;
  $$('[data-f]').forEach((el) => el.onclick = () => { candySel = el.dataset.f; beep(500, .05); render(); });
  if (!un) return;
  $('useBtn').onclick = () => { S.bait = f.id; beep(700, .1); toast(`${f.name} candy is on your hook!`); tell('baitChanged'); render(); };
  if ($('upBtn')) $('upBtn').onclick = () => { const c = BAIT_COST[lv + 1]; if (S.coins < c) return; S.coins -= c; S.blv[f.id] = lv + 1; tune([600, 800, 1000]); toast(`${f.name} bait is now level ${lv + 1}! ⭐`); render(); };
  $('makeBtn').onclick = () => makeCandy(f);
}
function makeCandy(f) {
  const k = $('kitchen'), me = ++batch; let round = 0, total = 0;
  k.innerHTML = `<h3>Cooking ${f.name} candy!</h3><p id="mkTip">Stop the needle in the <span style="color:#247a31">green</span> to make the most candy.</p><div id="mkRound"></div><div class="candyrow" id="mkCandy"></div><div id="mkMeter"></div>`;
  k.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  const next = () => {
    if (!$('mkMeter') || me !== batch) return;
    if (round >= 3) {
      S.candy[f.id] = (S.candy[f.id] || 0) + total; save(); hud();
      const cnt = document.querySelector(`[data-count="${f.id}"]`); if (cnt) cnt.textContent = '× ' + S.candy[f.id];
      $('mkRound').innerHTML = '';
      $('mkMeter').innerHTML = `<p style="font-size:21px">You made ${total} ${f.name} Twinkle Drops! 🎉</p><div class="row"><button class="btn" id="again">Make more</button><button class="btn blue" id="goFish">Go fishing!</button></div>`;
      tune([660, 880, 1100]);
      $('again').onclick = () => makeCandy(f);
      $('goFish').onclick = () => { S.bait = f.id; tell('baitChanged'); save(); closePanel(); };
      return;
    }
    $('mkRound').innerHTML = `<p>Stir ${round + 1} of 3 ${'🥄'.repeat(round + 1)}</p>`;
    meter($('mkMeter'), { speed: 1 + round * .2, good: .3, perfect: .12 }, (q) => {
      const n = q + 1; total += n; round++;
      $('mkTip').textContent = ['Oops! Just a little candy.', 'Nice stir!', 'Perfect stir! ✨'][q];
      for (let i = 0; i < n; i++) $('mkCandy').insertAdjacentHTML('beforeend', dot(f.id));
      setTimeout(next, 650);
    });
  };
  next();
}

// ---------- Tackle shop ----------
const TABS = [['rod', 'Rods'], ['reel', 'Reels'], ['line', 'Lines'], ['hook', 'Hooks']];
const ONE = { rod: 'rod', reel: 'reel', line: 'line', hook: 'hook' };
const BARS = [
  ['Strength', (t) => t.power / 10], ['Casting', (t) => t.castMax / 60], ['Reel speed', (t) => t.reelSpeed / 1.6],
  ['Line strength', (t) => Math.sqrt(t.lineLb / 130)], ['Sneaky', (t) => t.stealth],
];
let shopTab = 'rod';
// Bars for one set of tackle. With a second set, green shows what you gain and red what you lose.
function bars(now, then) {
  return `<div class="bars">${BARS.map(([n, get]) => {
    const a = clamp(get(now), .03, 1) * 100, b = then ? clamp(get(then), .03, 1) * 100 : a;
    return `<span>${n}</span><div class="bar">${b > a + .5 ? `<i class="up" style="width:${b}%"></i>` : ''}${b < a - .5 ? `<i class="down" style="width:${a}%"></i>` : ''}<i style="width:${Math.min(a, b)}%"></i></div>`;
  }).join('')}</div>`;
}
const goodFor = (set, list, n = 4) => { const p = tackleStats(set).power; return list.filter((f) => canCatch(f, p).ok).map((f) => ({ f, s: suits(set, f).score })).filter((x) => x.s > .5).sort((a, b) => b.s - a.s || b.f.r - a.f.r).slice(0, n).map((x) => x.f); };
const likesRow = (list) => `<div class="likes">${list.map((f) => `<div>${fishImg(f, { hide: false })}${f.name}</div>`).join('')}</div>`;
function renderShop(host) {
  const g = GEAR[shopTab], mine = sel(), st = tackleStats(mine), like = goodFor(mine, spotFish(S.spot)), fits = matches(ROD_BY_ID[S.rod], REEL_BY_ID[S.reel]);
  host.innerHTML = `<h2>🛒 Tackle Shop</h2>
    <div class="set">${TABS.map(([k]) => `<button class="tile ${k === shopTab ? 'on' : ''}" data-tab="${k}">${gearImg(k, S[k], 120, 75)}<b>${GEAR[k].by[S[k]].name}</b></button>`).join('')}</div>
    ${fits ? '' : '<p><span class="tag warn">This reel does not fit this rod very well, so it casts badly.</span></p>'}
    ${bars(st)}
    <p class="small">Your tackle is only as strong as its weakest part!</p>
    <button class="btn blue" id="yardBtn">🚤 Look at the boats</button>
    <button class="btn green" id="autoBtn">Pick the best for ${esc(SP[S.spot].name)}</button>
    ${like.length ? `<h3>Good here for</h3>${likesRow(like)}` : `<p>Nothing at ${esc(SP[S.spot].name)} suits this yet. Try something new!</p>`}
    <div class="tabs">${TABS.map(([k, n]) => `<button class="pill ${k === shopTab ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('')}</div>
    <div class="grid wide">${g.list.map((it) => {
      const own = S[g.own].includes(it.id), low = S.lvl < it.lvl;
      return `<button class="tile ${S[shopTab] === it.id ? 'on' : ''} ${!own && (low || S.coins < it.price) ? 'locked' : ''}" data-item="${it.id}">${gearImg(shopTab, it.id)}<b>${it.name}</b>
        <span>💪 ${it.power}</span>${S[shopTab] === it.id ? '<span class="tag good keep">Using it</span>' : own ? '<span class="tag keep">Yours</span>' : low ? `<span class="keep">🔒 Level ${it.lvl}</span>` : `<span class="keep">${coins(it.price)}</span>`}</button>`;
    }).join('')}</div>`;
  $$('[data-tab]').forEach((el) => el.onclick = () => { shopTab = el.dataset.tab; beep(500, .05); render(); });
  $$('[data-item]').forEach((el) => el.onclick = () => { beep(560, .05); showItem(shopTab, el.dataset.item); });
  $('yardBtn').onclick = openBoats;
  $('autoBtn').onclick = () => { const b = bestSet(); const same = TABS.every(([k]) => b[k] === S[k]); equip(b); toast(same ? 'You already have the best set on! 👍' : 'All set! This is your best tackle for here.'); };
}
const isRig = (k) => ({ mid: 'Swims in the middle of the water', top: 'Stays near the top', bottom: 'Sits on the bottom', deep: 'Sinks way, way down' }[k]);
function showItem(kind, id) {
  const g = GEAR[kind], it = g.by[id], own = S[g.own].includes(id), low = S.lvl < it.lvl, poor = S.coins < it.price, using = S[kind] === id;
  const then = { ...sel(), [kind]: id }, fits = matches(ROD_BY_ID[then.rod], REEL_BY_ID[then.reel]);
  const here = spotFish(S.spot), like = kind === 'hook' ? it.likes.map((x) => BY[x]).filter(Boolean).sort((a, b) => here.includes(b) - here.includes(a)).slice(0, 6) : goodFor(then, SPECIES.filter((f) => f.homes || S.spots.includes(f.spot)), 6);
  sheet(`<h2>${it.name}</h2><div style="max-width:340px;margin:0 auto">${gearImg(kind, id, 320, 180).replace('<img', '<img style="width:100%;border-radius:14px"')}</div>
    <p>${it.blurb}</p>
    <div class="row">${kind === 'line' ? `<span class="tag">Holds ${it.lb} lb</span>` : ''}${it.wire ? '<span class="tag good">Teeth cannot cut it</span>' : ''}${kind === 'hook' ? `<span class="tag">${isRig(it.where)}</span>` : ''}${fits ? '' : `<span class="tag warn">Does not fit your ${kind === 'rod' ? 'reel' : 'rod'} well</span>`}</div>
    ${using ? '<h3>With your tackle</h3>' : '<h3>If you put it on</h3>'}${bars(tackleStats(sel()), using ? null : tackleStats(then))}
    ${like.length ? `<h3>${kind === 'hook' ? 'Fish that like it' : 'Good for'}</h3>${likesRow(like)}` : ''}
    <div class="row">${using ? '<span class="pill">✅ You are using it</span>' : own ? '<button class="btn green" id="itemGo">Use it</button>' : low ? `<span class="pill">🔒 Reach level ${it.lvl} to buy this</span>`
      : `<button class="btn gold" id="itemGo" ${poor ? 'disabled' : ''}>Buy for ${coins(it.price)}</button>${poor ? `<p class="small" style="width:100%">You need ${coins(it.price - S.coins)} more.</p>` : ''}`}</div>`);
  if ($('itemGo')) $('itemGo').onclick = () => {
    if (!S[g.own].includes(id)) {
      if (S.coins < it.price || S.lvl < it.lvl) return;
      S.coins -= it.price; S[g.own].push(id); tune([523, 659, 784]); toast(`You got the ${it.name}! 🎣`);
    } else beep(600, .06);
    closeSheet(); equip({ [kind]: id });
  };
}
function equip(set) { for (const k of Object.keys(ONE)) if (set[k]) S[k] = set[k]; save(); tell('tackleChanged'); render(); }
// Try the best set for each fish here, and keep the one that suits the most fish.
function bestSet() {
  const here = spotFish(S.spot).filter((f) => S.lvl >= f.lvl), tries = [sel()];
  for (const f of here) { const b = bestFor(f, owned()); if (b) tries.push({ rod: b.rod, reel: b.reel, line: b.line, hook: b.hook }); }
  const id = (x) => (x && x.id) || x; let best = tries[0], top = -1;
  for (const t of tries) {
    const s = { rod: id(t.rod), reel: id(t.reel), line: id(t.line), hook: id(t.hook) }, p = tackleStats(s).power;
    let sum = 0; for (const f of here) if (canCatch(f, p).ok) sum += suits(s, f).score * (.7 + f.r * .3);
    if (sum > top + .001) { top = sum; best = s; }
  }
  return best;
}

// ---------- The map ----------
// Pictures of the spots, written out in full so the offline helper can find them.
const VIEWS = { dock: '../spots/dock.webp', river: '../spots/river.webp', reef: '../spots/reef.webp', flats: '../spots/flats.webp', kelp: '../spots/kelp.webp', amazon: '../spots/amazon.webp', frosty: '../spots/frosty.webp', trench: '../spots/trench.webp', lagoon: '../spots/lagoon.webp', ocean: '../spots/ocean.webp' };
// Real pictures of the top 100, all in one folder and named after the place.
const viewUrl = (p) => (VIEWS[p.id] || TOP_VIEWS[p.id] ? new URL(VIEWS[p.id] || TOP_VIEWS[p.id], import.meta.url).href : null);
const placeApi = () => ({ S, SPOTS, top100: TOP100, myPlaces: S.places, here: S.spot, stamps: S.stamps, owned: ownsPlace, price: placePrice, lock: placeLock,
  fishAt, caught: (id) => !!S.dex[id], fishImg: (f) => fishImg(f), viewUrl, watch, beep, tune, KIND_INFO, loadPlaces, findPlaces, kindsFor, makePlace, dreamPlace,
  go: (p) => { const here = buyPlace(p); if (here) goTo(here.id); }, buy, remove: (id) => dropPlace(id), makeSpot: openMakeSpot,
  openBook: (p) => { const known = SP[p.id]; bookSpot = known ? p.id : 'all'; openPanel('book'); } });
let leaveMap = null, leaveMake = null;
function renderSpots(host) { leaveMap = renderMap(host, placeApi()); }
export function openMakeSpot() {
  const why = tell('busy'); if (why) return toast(why);
  sheet(''); leaveMake = renderMakeSpot($('sbody'), placeApi());
}
function buy(p) {
  if (ownsPlace(p)) return; const s = buyPlace(p); if (!s) return;
  tune([523, 659, 784, 1047]); toast(`${esc(s.name)} is yours! 🎉`); goTo(s.id);
}

// ---------- The boat yard ----------
let leaveYard = null;
export function openBoats() {
  const why = tell('busy'); if (why) return toast(typeof why === 'string' ? why : 'Finish this fish first! 🎣');
  const place = SP[S.spot]; closeSheet(); sheet('');
  leaveYard = renderBoatYard($('sbody'), { S, place, BOATS, list: boatsFor(place), shore: shoreHere(place) ? 'Fish from the shore' : 'Use the plain boat', now: boatNow(place) || 'shore',
    owned: ownsBoat, price: (id) => BOATS[id].price, lock: boatLock, coins: () => S.coins, buy: (id) => { const ok = buyBoat(id); hud(); return ok; }, beep, tune, esc,
    choose: (id) => { const was = boatNow(place); if (!chooseBoat(place, id)) return; closePanel(); if (boatNow(place) !== was) tell('goSpot', S.spot); } });
}
const goTo = (id) => { if (id === S.spot) { closePanel(); return; } closePanel(); tell('goSpot', id); };

// ---------- Fish book ----------
let bookSpot = null;
const depthText = (sp) => { const [a, b] = sp.depth, ft = (m) => Math.round(m * 3.3 / (m > 30 ? 50 : 5)) * (m > 30 ? 50 : 5); return a < 2 ? `From the top down to about ${Math.max(3, ft(b)).toLocaleString('en-US')} feet` : `About ${ft(a).toLocaleString('en-US')} to ${ft(b).toLocaleString('en-US')} feet down`; };
function renderBook(host) {
  bookSpot = bookSpot || S.spot;
  if (bookSpot !== 'all' && !SP[bookSpot]) bookSpot = S.spot;
  const tabsNow = [...(isPlace(bookSpot) ? [SP[bookSpot]] : []), ...(isPlace(S.spot) && S.spot !== bookSpot ? [SP[S.spot]] : []), { id: 'all', name: 'All fish' }, ...SPOTS];
  const list = bookSpot === 'all' ? SPECIES : spotFish(bookSpot), all = Object.keys(S.dex).length;
  host.innerHTML = `<h2>📖 Fish Book</h2><p>You have caught <b>${all}</b> of ${SPECIES.length} kinds of fish!</p>
    <div class="swipe" id="bookTabs">${tabsNow.map((s) => `<button class="pill ${s.id === bookSpot ? 'on' : ''}" data-bs="${s.id}">${isPlace(s.id) ? '📍 ' : ''}${esc(s.name)}</button>`).join('')}</div>
    <div class="grid wide">${list.map((f) => { const d = S.dex[f.id]; return `<button class="tile" data-sp="${f.id}">${fishImg(f)}<b>${d ? f.name : '???'}</b>${stars(f.r)}<span>${d ? `Best ${sizeText(d.best)}` : 'Not caught yet'}</span></button>`; }).join('')}</div>`;
  const bar = $('bookTabs'), at = bar.querySelector('.on'); bar.scrollLeft = at.offsetLeft - bar.offsetLeft - bar.clientWidth / 2 + at.offsetWidth / 2;
  $$('[data-bs]').forEach((b) => b.onclick = () => { bookSpot = b.dataset.bs; beep(500, .05); render(); });
  $$('[data-sp]').forEach((b) => b.onclick = () => { beep(560, .05); showFish(BY[b.dataset.sp]); });
}
// "Coral Reef", or the parts of the world where it really swims.
function livesAt(f) { const w = f.homes ? f.homes.where.map((r) => REGION_INFO[r].label) : [], far = w.length > 4 ? w.slice(0, 3).join(', ') + ' and more places' : w.join(', '); return f.wild ? far : SP[f.spot].name + (far ? '. In real life: ' + far : ''); }
function showFish(f) {
  const d = S.dex[f.id], c = canCatch(f), tip = suits(sel(), f);
  sheet(`<h2>${d ? f.name : 'Mystery fish'}</h2>${d ? `<p class="small"><i>${f.sci || 'Made of magic!'}</i></p>` : ''}<div id="tankHost">${fishImg(f, { w: 520, h: 290 })}</div>${d ? '<p class="small">Swipe to spin it around</p>' : ''}
    <p>${stars(f.r)} ${RARITY_NAME[f.r]} ${f.protect ? '<span class="tag good">Protected: we always let it go</span>' : ''}</p>
    ${d ? `<div class="nums"><div>Caught<b>${d.n}</b></div><div>Your best<b>${sizeText(d.best)}</b></div><div>Weight<b>${weightText(f, d.best)}</b></div></div>` : ''}
    ${d ? '<div id="photoHost"></div>' : ''}<div class="facts">
      <div><em>Lives at:</em> ${livesAt(f)}. ${f.magic ? 'Only in dreams and candy lagoons.' : depthText(f) + '.'}</div>
      <div><em>Grows to:</em> ${sizeText(f.max)}, about ${weightText(f, f.max)}</div>
      ${d ? `<div><em>Did you know?</em> ${f.fact}</div><div><em>How it fights:</em> ${f.moves}.</div><div><em>Loves:</em> ${dot(f.fav)} ${FL[f.fav].name} candy</div>` : '<div><em>Its secrets:</em> Catch one to find out!</div>'}
      <div><em>Your tackle:</em> ${c.ok ? (d ? tip.tip : tip.score > .75 ? 'Just right for this one!' : c.strong ? 'Only just strong enough. Hold on tight!' : 'It could work. Something else may suit it better.') : c.why + '.'}</div>
    </div>`);
  if (d) { showPhoto(f, $('photoHost')); showTank(f, $('tankHost')).catch((e) => console.error(e)); } // if 3D can't start, the picture stays
}

// ---------- Home: cook your fish ----------
let homeSel = -1, lastDish = null;
const rawValue = () => S.bucket.reduce((a, b) => a + fishValue(BY[b.id], b.size), 0);
function renderHome(host) {
  if (homeSel >= S.bucket.length) homeSel = -1;
  const c = S.cooked;
  host.innerHTML = `<h2>🏠 Your Kitchen</h2>
    <div id="cookBox"></div>
    <h3>🪣 Your bucket (${S.bucket.length}/${BUCKET_MAX})</h3>
    ${S.bucket.length ? `<p class="small">Pick a fish to cook. Cooked fish are worth way more coins!</p><div class="grid">${S.bucket.map((b, i) => `<button class="tile ${i === homeSel ? 'on' : ''}" data-b="${i}">${fishImg(BY[b.id], { hide: false })}<b>${BY[b.id].name}</b><span>${sizeText(b.size)}</span><span>${coins(fishValue(BY[b.id], b.size))}</span></button>`).join('')}</div>` : '<p>Your bucket is empty. Go and catch some fish!</p><button class="btn blue" id="goFishH">Go fishing!</button>'}
    ${S.bucket.length > 1 ? `<div class="row" style="margin-top:10px"><button class="pill" id="sellAll">Sell them all raw for ${coins(rawValue())}</button></div>` : ''}
    <p class="small" style="margin-top:12px">Cooked so far: 🔥 ${c.roast} · ♨️ ${c.steam} · 🍳 ${c.fry}<br>Fish set free: 💙 ${S.freed}</p>`;
  $$('[data-b]').forEach((el) => el.onclick = () => { homeSel = +el.dataset.b; lastDish = null; beep(500, .05); render(); $('cookBox').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  if ($('goFishH')) $('goFishH').onclick = closePanel;
  if ($('sellAll')) $('sellAll').onclick = () => showMessage(`<h2>Sell all ${S.bucket.length} fish?</h2><p>You get ${coins(rawValue())}. Cooking them gives you more!</p>`, [
    { text: 'Sell them', cls: 'gold', go() { const v = rawValue(); S.coins += v; S.bucket = []; homeSel = -1; lastDish = null; tune([800, 1000]); toast(`Sold! +${coins(v)}`); render(); } }, { text: 'Keep them', cls: 'blue' }]);
  if (homeSel >= 0) cookChoice(); else if (lastDish) showDish();
}
function cookChoice() {
  const b = S.bucket[homeSel], sp = BY[b.id], raw = fishValue(sp, b.size);
  $('cookBox').innerHTML = `<h3>Cook your ${sp.name}</h3><div style="max-width:300px;margin:0 auto">${fishImg(sp, { hide: false, w: 520, h: 290 })}</div>
    <div class="row">${Object.entries(COOK).map(([k, m]) => `<button class="btn ${k === 'steam' ? 'blue' : k === 'fry' ? 'gold' : ''}" data-cook="${k}">${m.icon} ${m.name}</button>`).join('')}</div>
    <button class="pill" id="sellRaw">Sell it raw for ${coins(raw)}</button>`;
  $$('[data-cook]').forEach((el) => el.onclick = () => cook(el.dataset.cook));
  $('sellRaw').onclick = () => { S.coins += raw; S.bucket.splice(homeSel, 1); homeSel = -1; tune([800, 1000]); toast(`Sold! +${coins(raw)}`); render(); };
}
function cook(k) {
  const m = COOK[k], at = homeSel, b = S.bucket[at], sp = BY[b.id];
  $('cookBox').innerHTML = `<h3>${m.icon} ${m.name}ing your ${sp.name}...</h3><p>Stop the needle in the <span style="color:#247a31">green</span> for a perfect dish!</p><div id="ckMeter"></div>`;
  meter($('ckMeter'), m, (q) => {
    if (S.bucket[at] !== b) return;
    const value = Math.round(fishValue(sp, b.size) * QUALITY[q].mult), xp = 2 + q * 3;
    S.coins += value; S.cooked[k]++; S.bucket.splice(at, 1); homeSel = -1;
    const info = addXp(xp); tune(q === 2 ? [784, 988, 1175, 1568] : [660, 880]); cheer(info);
    lastDish = { sp, m, q, value, xp, info }; render(); $('cookBox').scrollIntoView({ block: 'center' });
  });
}
function showDish() {
  const { sp, m, q, value, xp, info } = lastDish;
  $('cookBox').innerHTML = `<h3>${m.verb} ${sp.name}</h3><canvas id="dish" width="640" height="380" style="width:min(100%,340px)"></canvas>
    <p style="font-size:21px">${QUALITY[q].name}</p><p>+${coins(value)} · +${xp} XP</p>${levelUp(info)}
    <button class="btn green" id="cookMore">${S.bucket.length ? 'Cook another' : 'Done'}</button>`;
  drawDish($('dish'), sp, m, q);
  $('cookMore').onclick = () => { lastDish = null; if (!S.bucket.length) closePanel(); else render(); };
}
// The real fish picture on a china plate, browned (or steamed) with lemon and herbs.
async function drawDish(cv, sp, m, q) {
  const g = cv.getContext('2d'), oval = (x, y, a, b, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  const grad = (y0, y1, a, b) => { const r = g.createLinearGradient(0, y0, 0, y1); r.addColorStop(0, a); r.addColorStop(1, b); return r; };
  g.filter = 'blur(12px)'; oval(320, 250, 290, 100, 'rgba(60,30,20,.4)'); g.filter = 'none';
  oval(320, 230, 300, 112, grad(120, 345, '#ffffff', '#c9ccd6')); oval(320, 224, 292, 105, grad(120, 330, '#eceef4', '#ffffff')); oval(320, 228, 226, 74, grad(150, 300, '#d5d8e2', '#fbfbfd'));
  g.strokeStyle = 'rgba(40,110,190,.55)'; g.lineWidth = 4; g.beginPath(); g.ellipse(320, 225, 270, 95, 0, 0, 7); g.stroke();
  const src = await fish.thumb(sp.id, 520, 300, {}); if (!cv.isConnected) return;
  const f = document.createElement('canvas'); f.width = 520; f.height = 300; const k = f.getContext('2d'); k.drawImage(src, 0, 0, 520, 300);
  k.globalCompositeOperation = 'source-atop';
  if (m.verb !== 'Steamed') {
    k.globalAlpha = q === 0 ? .72 : .5; k.fillStyle = m.tone; k.fillRect(0, 0, 520, 300); k.globalAlpha = 1;
    if (m.verb === 'Fried') for (let i = 0; i < 900; i++) { k.fillStyle = i % 2 ? 'rgba(255,214,120,.35)' : 'rgba(120,60,10,.3)'; k.beginPath(); k.arc(Math.random() * 520, Math.random() * 300, 1 + Math.random() * 3, 0, 7); k.fill(); }
    k.strokeStyle = 'rgba(50,18,0,.55)'; k.lineWidth = 8; for (let x = 120; x < 420; x += 46) { k.beginPath(); k.moveTo(x + 26, 40); k.lineTo(x - 26, 260); k.stroke(); }
  } else { k.globalAlpha = .4; k.fillStyle = m.tone; k.fillRect(0, 0, 520, 300); }
  k.globalAlpha = 1; const sh = k.createLinearGradient(0, 80, 0, 230); sh.addColorStop(0, 'rgba(255,255,255,.25)'); sh.addColorStop(.5, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(40,10,0,.3)'); k.fillStyle = sh; k.fillRect(0, 0, 520, 300);
  // herbs underneath, then the fish, then lemon
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; g.save(); g.translate(320 + Math.cos(a) * 205, 232 + Math.sin(a) * 52); g.rotate(a * 3); g.fillStyle = ['#3f8a36', '#5aa845', '#2f6e2c'][i % 3]; g.beginPath(); g.ellipse(0, 0, 15, 6, 0, 0, 7); g.fill(); g.restore(); }
  g.drawImage(f, 82, 72, 476, 275);
  for (const [x, y] of [[500, 262], [540, 236]]) { oval(x, y, 32, 24, '#e2ab10'); oval(x, y - 2, 29, 21, '#fff4b8'); oval(x, y - 2, 26, 18, '#ffdf4a'); g.strokeStyle = '#fff6c9'; g.lineWidth = 2.5; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(x, y - 2); g.lineTo(x + Math.cos(i * .785) * 26, y - 2 + Math.sin(i * .785) * 18); g.stroke(); } }
  g.filter = 'blur(7px)'; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 12; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(240 + i * 80, 130); g.bezierCurveTo(210 + i * 80, 90, 280 + i * 80, 60, 244 + i * 80, 12); g.stroke(); }
  g.filter = 'none';
}

// ---------- Me: hats and looks, on a real 3D you ----------
let me = null;
function getMe() {
  if (me) return me;
  const cv = document.createElement('canvas'); cv.id = 'me3d';
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  // A soft photo studio: bright above, warm below, so the light looks natural.
  const room = new THREE.Scene(), dome = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 12), new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })), p = dome.geometry.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 5, k = clamp(y * .5 + .5, 0, 1); col.push(.42 + k * .75, .4 + k * .85, .4 + k * 1.05); }
  dome.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); room.add(dome);
  const pm = new THREE.PMREMGenerator(r), env = pm.fromScene(room, .03).texture; pm.dispose();
  const scene = new THREE.Scene(); scene.environment = env;
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.2); sun.position.set(2, 3, -3); scene.add(sun);
  const A = createAngler(THREE, { envMap: env }), cam = new THREE.PerspectiveCamera(30, 1, .05, 30);
  scene.add(A.group);
  me = { cv, r, env, scene, A, cam, show: 'me', turn: .5, key: '', pose: { mode: 'idle', power: 0, castT: 0, bend: 0, aim: 0, lift: .5, reeling: 0, shake: 0 } };
  let drag = null;
  cv.addEventListener('pointerdown', (e) => { drag = e.clientX; }); addEventListener('pointerup', () => { drag = null; });
  cv.addEventListener('pointermove', (e) => { if (drag !== null) { me.touched = true; me.turn -= (e.clientX - drag) * .012; drag = e.clientX; } });
  return me;
}
// The kid looks out to sea (toward -Z), so the camera goes in front to see their face.
function aimMe(turn, y, dist) { const M = me; M.cam.position.set(Math.sin(turn) * dist, y + .1, -Math.cos(turn) * dist); M.cam.lookAt(0, y, 0); M.cam.updateProjectionMatrix(); }
function drawMe() {
  const M = me; if (!M || !M.cv.isConnected || M.show !== 'me') return;
  const w = M.cv.clientWidth || 340, h = M.cv.clientHeight || 300, key = w + 'x' + h;
  if (M.key !== key) { M.key = key; M.r.setSize(w, h, false); M.cam.aspect = w / h; }
  const now = performance.now(), dt = clamp((now - (M.last || now)) / 1000, 0, .05); M.last = now;
  M.A.update(dt, M.pose); aimMe(M.turn, .74, 3.05); M.r.render(M.scene, M.cam);
  requestAnimationFrame(drawMe);
}
const hatPics = {};
function hatPic(id) {
  if (hatPics[id]) return hatPics[id];
  const M = getMe(), k = M.key, lk = { ...S.look, hat: id };
  M.A.setLook(lk); M.A.update(.016, M.pose); M.r.setSize(120, 120, false); M.key = ''; M.cam.aspect = 1; aimMe(.55, 1.3, 1.25); M.r.render(M.scene, M.cam);
  const url = M.cv.toDataURL('image/webp', .9);
  M.A.setLook(S.look); if (k) { const [w, h] = k.split('x'); M.r.setSize(+w, +h, false); M.key = k; M.cam.aspect = w / h; }
  return (hatPics[id] = url);
}
const swatch = (k, c) => `<button class="sw ${S.look[k] === c ? 'on' : ''}" style="background:${c}" data-sw="${k}|${c}" aria-label="${k} color"></button>`;
function renderMe(host) {
  const lk = S.look, M = getMe();
  if (M.cv.parentNode) M.cv.remove();
  host.innerHTML = `<h2>🧢 You</h2><div id="meHost"></div><p class="small">Swipe to turn around</p>
    <p><span class="tag">Big fish skill: ${esc(skill.label())}</span> <span class="tag">${plural(Object.keys(S.dex).length, 'kind')} of fish caught</span></p>
    <div class="row"><button class="btn green" id="kitLook">✨ Kit look</button></div>
    <h3>🎩 Hats</h3>
    <div class="grid">${HATS.map((h) => { const own = S.hats.includes(h.id), on = lk.hat === h.id; return `<button class="tile ${on ? 'on' : ''} ${!own && S.coins < h.price ? 'locked' : ''}" data-hat="${h.id}">
      <img src="${hatPics[h.id] || BLANK}" ${hatPics[h.id] ? '' : `data-hatpic="${h.id}"`} alt="" style="aspect-ratio:1;max-width:84px"><b>${h.name}</b><span class="keep">${on ? 'Wearing it' : own ? 'Yours' : coins(h.price)}</span></button>`; }).join('')}</div>
    <h3>💇 Hair</h3><div class="row">${HAIR_STYLES.map(([k, n]) => `<button class="pill ${lk.hairStyle === k ? 'on' : ''}" data-hs="${k}">${n}</button>`).join('')}</div>
    <div class="row" style="margin-top:8px">${HAIRS.map((c) => swatch('hair', c)).join('')}</div>
    <h3>👓 Glasses</h3><div class="row">${GLASSES.map(([k, n]) => `<button class="pill ${lk.glasses === k ? 'on' : ''}" data-gl="${k}">${n}</button>`).join('')}</div>
    <h3>🙂 Skin</h3><div class="row">${SKINS.map((c) => swatch('skin', c)).join('')}</div>
    <h3>👕 Shirt</h3><div class="row">${CLOTHES.map((c) => swatch('shirt', c)).join('')}</div>
    <h3>👖 Pants</h3><div class="row">${CLOTHES.map((c) => swatch('pants', c)).join('')}</div>`;
  M.A.setLook(lk); M.A.setTackle(sel()); M.cv.className = ''; M.show = 'me'; $('meHost').appendChild(M.cv); requestAnimationFrame(drawMe);
  const changed = (face) => { if (face) for (const k of Object.keys(hatPics)) delete hatPics[k]; save(); tell('lookChanged'); render(); }; // a new face needs new hat pictures
  $$('[data-hat]').forEach((el) => el.onclick = () => {
    const h = HATS.find((x) => x.id === el.dataset.hat);
    if (!S.hats.includes(h.id)) { if (S.coins < h.price) return toast(`You need ${coins(h.price)} for the ${h.name}.`); S.coins -= h.price; S.hats.push(h.id); tune([523, 659, 784]); }
    lk.hat = h.id; beep(600, .05); changed();
  });
  $('kitLook').onclick = () => { Object.assign(lk, KIT_LOOK); tune([523, 659, 784]); changed(true); };
  $$('[data-gl]').forEach((el) => el.onclick = () => { lk.glasses = el.dataset.gl; beep(700, .04); changed(true); });
  $$('[data-hs]').forEach((el) => el.onclick = () => { lk.hairStyle = el.dataset.hs; beep(700, .04); changed(true); });
  $$('[data-sw]').forEach((el) => el.onclick = () => { const [k, c] = el.dataset.sw.split('|'); lk[k] = c; beep(700, .04); changed(k === 'hair' || k === 'skin'); });
}

// ---------- A fish you can spin, for the Fish Book ----------
// It borrows the photo studio from the Me page, so there is only ever one of them.
let tank = null, tankFor = 0;
async function showTank(f, host) {
  const M = getMe(), mine = ++tankFor; tank = tank || { F: createFishFactory(THREE, { envMap: M.env }), scene: null, fish: null };
  if (!tank.scene) { const s = tank.scene = new THREE.Scene(), d = new THREE.DirectionalLight(0xfff6e4, 2.4); d.position.set(1.5, 3, 2.5); s.add(d, new THREE.HemisphereLight(0xffffff, 0x9fc4cf, .5)); tank.cam = new THREE.PerspectiveCamera(28, 1.7, .05, 30); }
  await tank.F.load([f.id]); if (mine !== tankFor || !host.isConnected) return;
  if (tank.fish) tank.fish.dispose(); tank.F.rest([f.id]); // only one fish in the tank at a time
  const T = tank, fi = T.fish = T.F.make(f.id), box = new THREE.Box3(); T.scene.add(fi.group);
  for (const q of [fi.body, fi.fins]) if (q) { q.geometry.computeBoundingBox(); box.union(q.geometry.boundingBox); } const mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), top = fi.view === 'top';
  if (M.cv.parentNode) M.cv.remove(); M.cv.className = 'tank'; M.show = mine; M.key = ''; M.turn = -.25; M.touched = false; M.last = 0; host.innerHTML = ''; host.appendChild(M.cv);
  const pose = { beat: .9, amp: .3, turn: 0, mouthOpen: 0, puff: 0, lit: .5, pec: .4 }; let t = 0;
  const draw = () => {
    if (M.show !== mine || !M.cv.isConnected) return; requestAnimationFrame(draw);
    const w = M.cv.clientWidth || 340, h = M.cv.clientHeight || 200, key = w + 'x' + h; if (M.key !== key) { M.key = key; M.r.setSize(w, h, false); }
    const now = performance.now(), dt = clamp((now - (M.last || now)) / 1000, 0, .05); M.last = now; t += dt; if (!M.touched) M.turn += dt * .45;
    pose.mouthOpen = .25 * Math.max(0, Math.sin(t * 1.3)); pose.turn = Math.sin(t * .6) * .15; if (f.fight && f.fight.puff) pose.puff = clamp(Math.sin(t * .7) * 2, 0, 1); fi.update(dt, pose);
    const c = T.cam, half = Math.tan(c.fov * Math.PI / 360), up = top ? .85 : .2, wide = Math.max(size.x, size.z), high = top ? wide : size.y + .1; c.aspect = w / h;
    const d = Math.max(wide * .56 / (half * c.aspect), high * .56 / half) + (top ? .1 : .22); c.position.set(mid.x + Math.sin(M.turn) * Math.cos(up) * d, mid.y + Math.sin(up) * d, mid.z + Math.cos(M.turn) * Math.cos(up) * d); c.lookAt(mid); c.updateProjectionMatrix(); M.r.render(T.scene, c);
  };
  draw();
}
// The photo of you with your fish.
let photoUrl = '';
async function showPhoto(f, host) {
  const p = await getPhoto(f.id); if (!host.isConnected) return; if (photoUrl) URL.revokeObjectURL(photoUrl); photoUrl = '';
  if (!p) { host.innerHTML = '<p class="small">📷 No photo of you two yet. Catch another one and smile!</p>'; return; }
  photoUrl = URL.createObjectURL(p.blob); const day = new Date(p.when).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  host.innerHTML = `<figure class="photo"><img src="${photoUrl}" alt="You holding your ${f.name}"><figcaption>Me and my ${f.name}!<span>${sizeText(p.size)}${SP[p.spot] ? ', ' + esc(SP[p.spot].name) : ''}<br>${day}</span></figcaption></figure>`;
}

// ---------- Settings ----------
// Turns the credits file into simple lines: headings and table bars go, the words stay.
const plain = (t) => t.split('\n').filter((l) => !/^\|[-| ]+$/.test(l) && !/^\| *Fish *\|/.test(l)).map((l) => {
  if (l[0] !== '|') return l.replace(/^#+ */, '').replace(/[*][*]/g, '');
  const [name, ...rest] = l.split('|').map((c) => c.trim()).filter(Boolean); return `${name}: ${rest.join('. ')}\n`;
}).join('\n').trim();
function renderSettings(host) {
  const s = S.settings, two = (k, on, off) => `<div class="row"><button class="pill ${s[k] ? 'on' : ''}" data-set="${k}|1">${on}</button><button class="pill ${s[k] ? '' : 'on'}" data-set="${k}|0">${off}</button></div>`;
  host.innerHTML = `<h2>⚙️ Settings</h2>
    <div class="set-row"><span>🔊 Sound</span>${two('sound', 'On', 'Off')}</div>
    <div class="set-row"><span>🖼️ Pictures<br><span class="small">Pick Fast if the game feels slow</span></span><div class="row">${[['auto', 'Auto'], ['low', 'Fast'], ['high', 'Fancy']].map(([k, n]) => `<button class="pill ${s.quality === k ? 'on' : ''}" data-q="${k}">${n}</button>`).join('')}</div></div>
    <div class="set-row"><span>🎚️ Reel brake (drag)<br><span class="small">Let the reel choose, or set it yourself</span></span>${two('autoDrag', 'Helper', 'Me')}</div>
    <div class="set-row"><span>🏅 Big fish skill<br><span class="small">Fish get trickier as you get better</span></span><span class="tag good">${esc(skill.label())}</span></div>
    <div class="set-row"><span>🐟 Fish pictures</span><button class="pill" id="credBtn">Who made them</button></div>`;
  $('credBtn').onclick = async () => {
    const t = await fetch('fish/CREDITS.md').then((r) => (r.ok ? r.text() : '')).catch(() => '');
    sheet(`<h2>Fish pictures</h2><div class="credits">${esc(plain(t) || 'You need the internet to read this page.')}</div>`);
  };
  $$('[data-set]').forEach((b) => b.onclick = () => { const [k, v] = b.dataset.set.split('|'); s[k] = v === '1'; save(); tell('settingsChanged'); beep(700, .06); render(); });
  $$('[data-q]').forEach((b) => b.onclick = () => { s.quality = b.dataset.q; save(); beep(700, .06); render(); tell('setQuality', s.quality); });
}

// ---------- You caught one! ----------
export function showCatch({ species: sp, sizeIn, stats, result, photo, onDone }) {
  const st = stats || (result && result.stats) || {}, r = catchReward(sp, sizeIn), full = S.bucket.length >= BUCKET_MAX;
  const nums = [['Long', sizeText(sizeIn)], ['Weight', weightText(sp, sizeIn)]];
  if (st.jumps > 0) nums.push(['Jumps', Math.round(st.jumps)]);
  if (st.topSpeed > 0) nums.push(['Top speed', Math.max(1, Math.round(st.topSpeed * 2.237)) + ' mph']);
  if (st.seconds > 0) nums.push(['Fight', st.seconds < 60 ? Math.round(st.seconds) + ' sec' : `${Math.floor(st.seconds / 60)} min ${Math.round(st.seconds % 60)}`]);
  const keep = !sp.protect && !full, an = /^[AEIOU]/.test(sp.name) ? 'an' : 'a';
  $('cbody').innerHTML = `<h2>You caught ${an} ${sp.name}!</h2>
    <p>${stars(sp.r)} ${RARITY_NAME[sp.r]} ${r.isNew ? '<span class="tag new">✨ New fish!</span>' : ''}${r.isBest ? '<span class="tag good">🏆 Your biggest yet!</span>' : ''}</p>
    <div class="nums">${nums.map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join('')}</div>
    <p class="small">${r.isNew ? sp.fact : sp.moves + '.'}</p>
    ${sp.protect ? '<p>This fish is protected. Give it a science tag so we can learn where it swims!</p>' : full ? '<p>Your bucket is full, so this one swims home.</p>' : ''}
    <div class="row">${keep ? `<button class="btn" data-k="0">🪣 Keep it<br><span style="font-size:14px">worth ${coins(r.value)} or more</span></button>` : ''}
      <button class="btn blue" data-k="1">${sp.protect ? '🏷️ Tag it and let it go' : '💙 Let it go'}<br><span style="font-size:14px">${r.free.coins ? `+${coins(r.free.coins)} ` : ''}+${r.free.xp} XP</span></button></div>`;
  tune([523, 659, 784, 1047]);
  let done = false;
  $$('#cbody [data-k]').forEach((b) => b.onclick = () => {
    if (done) return; done = true;
    const snap = photo && photo(); if (snap) snap.then((b) => keepPhoto(sp.id, b, sizeIn));
    const got = addCatch(sp, sizeIn, { release: b.dataset.k === '1' }); hud(); show('catch', false); beep(660, .1);
    const end = () => { if (onDone) onDone(got); };
    if (got.levelInfo.levels.length) { cheer(got.levelInfo); showMessage(`<h2>Level up!</h2>${levelUp(got.levelInfo)}${newThings(got.levelInfo.levels)}`, [{ text: 'Yay!', cls: 'big', go: end }]); }
    else { toast(got.released ? `Bye bye, ${sp.name}! 👋<br>+${got.xp} XP${got.coins ? ` +${coins(got.coins)}` : ''}${got.stamp ? passport(got) : ''}` : `In the bucket! +${got.xp} XP${got.stamp ? passport(got) : ''}`, got.stamp ? 3600 : 2400); end(); }
  });
  show('catch', true); $('cbody').scrollTop = 0;
}
const passport = (got) => `<br>📔 New passport stamp: ${esc(SP[S.spot].name)}! +${coins(got.stamp)}`;
// What the shop and the water have for you now.
function newThings(levels) {
  const is = (x) => levels.includes(x.lvl), gear = Object.values(GEAR).flatMap((g) => g.list).filter(is), f = spotFish(S.spot).filter(is);
  return (f.length ? `<p>🐟 New fish may bite: ${f.slice(0, 4).map((x) => x.name).join(', ')}</p>` : '') + (gear.length ? `<p>🛒 New in the shop: ${gear.slice(0, 4).map((x) => x.name).join(', ')}</p>` : '');
}

// ---------- Start ----------
export function initPanels(o) {
  game = o.game || {}; fish = o.fish;
  $$('#nav button').forEach((b) => b.onclick = () => { beep(600, .05); openPanel(b.dataset.p); });
  $('px').onclick = closePanel; $('sx').onclick = closeSheet;
  $('panel').addEventListener('pointerdown', (e) => { if (e.target === $('panel')) closePanel(); });
  $('sheet').addEventListener('pointerdown', (e) => { if (e.target === $('sheet')) { e.preventDefault(); setTimeout(closeSheet, 0); } });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { if ($('sheet').classList.contains('show')) closeSheet(); else if (openName) closePanel(); } });
  $('pauseChip').onclick = pause; $('pauseGo').onclick = unpause;
  $('pauseSound').onclick = () => { S.settings.sound = !S.settings.sound; tell('settingsChanged'); soundWord(); beep(600, .06); save(); };
  addEventListener('keydown', (e) => { if (e.repeat || !/^(KeyP|Escape)$/.test(e.code) || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (isPaused()) unpause(); else if (e.code === 'KeyP') pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && ['charge', 'cast', 'wait', 'fight', 'land'].includes(game.state)) pause(); });   // went to another app? The game waits
  $('spotName').onclick = () => openPanel('spots'); $('makeChip').onclick = openMakeSpot; $('boatChip').onclick = openBoats;
  $('baitChip').onclick = () => openPanel('candy'); $('bucketChip').onclick = () => openPanel('home'); $('setChip').onclick = () => openPanel('settings');
  $('coinsChip').onclick = () => toast(`You have ${coins(S.coins)}<br>Cook fish at Home to earn more!`);
  $('lvlChip').onclick = () => toast(`Level ${S.lvl}<br>${S.xp} of ${needXp(S.lvl)} XP to the next level`);
  $('playBtn').onclick = begin;
  const ready = () => { $('playBtn').disabled = false; hud(); };
  const Fam = window.Family;
  if (Fam) {
    Fam.hideBadge();
    $('whoBtn').onclick = (e) => { e.preventDefault(); Fam.showPicker(); };
    return Fam.load('candy-cast').then((sv) => { loadInto(sv); $('whoName').textContent = Fam.player().name; $('who').style.display = ''; ready(); });
  }
  let sv = null; try { sv = JSON.parse(localStorage.getItem('candy-cast')); } catch (e) { /* no save yet */ }
  loadInto(sv); ready();
  return Promise.resolve();
}
async function begin() {
  $('playBtn').disabled = true; beep(660, .1);
  setLoading('Packing your tackle box...');
  await new Promise((r) => setTimeout(r, 40));   // let the loading picture show first
  try { await tell('start'); } finally { setLoading(null); }
  show('start', false); for (const id of ['hud', 'nav']) $(id).style.display = 'flex';
  hud();
  if (S.gift) {
    S.gift = false; saveNow();
    showMessage('<h2>The tackle box is here!</h2><p>Now you need a rod, a reel, a line and a hook. We gave you a set to go with your rods, for free!</p><p>There are lots more in the 🛒 Tackle Shop, and new places to fish on the 🗺️ map.</p>', [{ text: 'Let\'s go!', cls: 'big' }]);
  } else if (!Object.keys(S.dex).length) setTimeout(() => toast('Hold the big button, then let go to cast! 🎣', 3400), 500);
}
