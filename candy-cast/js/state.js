// The save file and all the sums: coins, levels, candy, what you own and which fish bites.
// Nothing here draws anything, so it can be tested on its own.
import { SPECIES, SPECIES_BY_ID, weightLb } from './species.js';
import { homesOf } from './species.js';
import { TOP100 } from './top100.js';
import { cleanPlace, fishFor } from './places.js';
import { BOATS, boatsFor, cleanBoats, shoreHere, SHORE } from './boats.js';
import { RODS, REELS, LINES, HOOKS, ROD_BY_ID, REEL_BY_ID, LINE_BY_ID, HOOK_BY_ID, starter, tackleStats, suits } from './tackle.js';
import { createSkill } from './fight.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

// ---------- The candy: Twinkle Drops ----------
export const FLAVORS = [
  { id: 'cherry',  name: 'Cherry',    c: '#ff3b5c', lvl: 1 },
  { id: 'lemon',   name: 'Lemon',     c: '#ffd93b', lvl: 1 },
  { id: 'lime',    name: 'Lime',      c: '#5ad84b', lvl: 2 },
  { id: 'orange',  name: 'Orange',    c: '#ff9a2e', lvl: 3 },
  { id: 'grape',   name: 'Grape',     c: '#a052e0', lvl: 4 },
  { id: 'berry',   name: 'Blueberry', c: '#3b8cff', lvl: 6 },
  { id: 'rainbow', name: 'Rainbow',   c: 'rainbow', lvl: 8 },
];
export const FL = Object.fromEntries(FLAVORS.map((f) => [f.id, f]));
export const BAIT_COST = [0, 0, 20, 50, 110, 220]; // cost to reach that level
export const MAX_BAIT = 5;

// ---------- Fishing spots ----------
// lvl is only advice for these ten: once you have the coins you can go.
export const SPOTS = [
  { id: 'dock',   name: 'Sunny Dock',     price: 0,    mult: 1,   lvl: 1,  water: ['#5f9a7a', '#1d4a3f'], blurb: 'A quiet lake in the morning. Great for beginners!' },
  { id: 'river',  name: 'Mountain River', price: 60,   mult: 1.3, lvl: 2,  water: ['#5fb0b5', '#1f5a66'], blurb: 'Cold, fast water full of trout and salmon.' },
  { id: 'reef',   name: 'Coral Reef',     price: 120,  mult: 1.6, lvl: 3,  water: ['#2ad0c8', '#087f9a'], blurb: 'Bright coral and super colorful fish.' },
  { id: 'flats',  name: 'Mangrove Flats', price: 250,  mult: 2,   lvl: 5,  water: ['#6cc7a8', '#1f7a72'], blurb: 'Warm shallow water where silver fish race.' },
  { id: 'kelp',   name: 'Kelp Forest',    price: 350,  mult: 2.4, lvl: 6,  water: ['#2f8e7a', '#0d4a4a'], blurb: 'Tall swaying kelp hides bigger fish.' },
  { id: 'amazon', name: 'Jungle River',   price: 600,  mult: 2.9, lvl: 7,  water: ['#8a7a3f', '#3a3a1c'], blurb: 'Monkeys in the trees and monsters in the water!' },
  { id: 'frosty', name: 'Frosty Bay',     price: 800,  mult: 3.4, lvl: 8,  water: ['#5fa8d8', '#173f73'], blurb: 'Brrr! Icy water and chilly fish.' },
  { id: 'trench', name: 'Deep Trench',    price: 1600, mult: 5,   lvl: 10, water: ['#1a3a6b', '#02081a'], blurb: 'Way out at night. Strange glowing deep sea fish!' },
  { id: 'lagoon', name: 'Candy Lagoon',   price: 3000, mult: 7,   lvl: 11, water: ['#ff8fd0', '#8a4fd6'], blurb: 'A magic lagoon where even the fish are sweet!' },
  { id: 'ocean',  name: 'Open Ocean',     price: 5000, mult: 10,  lvl: 12, water: ['#1f6fc0', '#03163a'], blurb: 'Far out at sea. Home of the giant fish!' },
];
const CLASSIC = Object.fromEntries(SPOTS.map((s) => [s.id, s]));
// Every place you can be right now, by id: the first ten spots, the top 100, and the ones you made yourself.
export const SP = { ...CLASSIC, ...Object.fromEntries(TOP100.map((p) => [p.id, p])) };
export { TOP100 };
export const MAX_PLACES = 40;
export const isPlace = (id) => !!SP[id] && !CLASSIC[id];   // out in the wide world

// ---------- Tickets: what it costs to go somewhere new ----------
// You buy a place once, with coins from fishing, and then it is yours for good. Some also wait for your level.
const TICKET = { lake: [60, 1], river: [90, 2], beach: [100, 2], harbour: [120, 2], rocky: [150, 3], flats: [250, 4], reef: [300, 4], jungle: [300, 5], fjord: [350, 5], ice: [400, 6], ocean: [900, 7], deep: [1200, 8], dream: [150, 1] };
const FREE_PLACES = new Set(['w_erie', 'w_capecod', 'w_lochness', 'w_sydney']);   // four to start with
const STAR_PLACES = 20;   // the most famous ones cost half as much again
export const MAX_TICKETS = 400;
export const ownsPlace = (p) => (CLASSIC[p.id] ? S.spots.includes(p.id) : FREE_PLACES.has(p.id) || S.tickets.includes(p.id));
export function placePrice(p) {
  if (CLASSIC[p.id]) return CLASSIC[p.id].price;
  if (FREE_PLACES.has(p.id)) return 0;
  const [coins] = TICKET[p.kind] || TICKET.lake;
  if (p.top) return p.top <= STAR_PLACES ? coins * 1.5 : coins;
  return S.made ? Math.min(250, Math.round(coins * .06) * 10) : 0;   // places you make cost less, and the first one is a present
}
// The level a place waits for, or 0 when you may go. (The first ten spots, and the ones you make, never wait.)
export const placeLock = (p) => { const l = p.top && !ownsPlace(p) && !FREE_PLACES.has(p.id) ? (TICKET[p.kind] || TICKET.lake)[1] : 0; return l > S.lvl ? l : 0; };
// Pay for a place. Gives back the place when it is yours, or null.
export function buyPlace(p) {
  if (ownsPlace(p)) return CLASSIC[p.id] || SP[p.id] || addPlace(p);
  const cost = placePrice(p); if (placeLock(p) || S.coins < cost) return null;
  const at = CLASSIC[p.id] || (p.top && SP[p.id]) || addPlace(p); if (!at) return null;
  S.coins -= cost;
  if (CLASSIC[at.id]) S.spots.push(at.id); else S.tickets.push(at.id);
  if (!CLASSIC[at.id] && !at.top) S.made++;
  save(); return at;
}

// ---------- Boats ----------
export const ownsBoat = (id) => S.boats.includes(id);
export const boatLock = (id) => (!ownsBoat(id) && BOATS[id].lvl > S.lvl ? BOATS[id].lvl : 0);
export function buyBoat(id) {
  const b = BOATS[id]; if (!b || ownsBoat(id) || boatLock(id) || S.coins < b.price) return false;
  S.coins -= b.price; S.boats.push(id); save(); return true;
}
const fits = (place, id) => ownsBoat(id) && boatsFor(place).some((b) => b.id === id);
// The boat you are in at a place, or null for the shore (or the plain boat that is already there).
// Somewhere new, you bring the boat you used last if it suits the water.
export function boatNow(place) {
  if (!place) return null;
  const mine = has(S.boat, place.id) ? S.boat[place.id] : null;
  if (mine === SHORE) return null;
  return [mine, S.lastBoat].find((id) => id && fits(place, id)) || null;
}
export function chooseBoat(place, id) {
  if (id !== SHORE && !fits(place, id)) return false;
  delete S.boat[place.id]; S.boat[place.id] = id; if (id !== SHORE) S.lastBoat = id;   // the newest goes last
  const ids = Object.keys(S.boat); if (ids.length > 200) delete S.boat[ids[0]];
  save(); return true;
}
export { shoreHere, boatsFor, BOATS };
// Keep a place you made. The newest goes first, and very old ones drop off the end.
export function addPlace(any) {
  const p = cleanPlace(any); if (!p || CLASSIC[p.id]) return null;
  if (SP[p.id] && SP[p.id].top) return SP[p.id];
  S.places = [p, ...S.places.filter((x) => x.id !== p.id)]; SP[p.id] = p; lists.delete(p.id);
  while (S.places.length > MAX_PLACES) { const old = S.places.findLast((x) => x.id !== S.spot && x !== p); dropPlace(old.id); }
  save(); return p;
}
export function dropPlace(id) { if (id === S.spot || !S.places.some((p) => p.id === id)) return; S.places = S.places.filter((p) => p.id !== id); delete SP[id]; delete S.stamps[id]; delete S.boat[id]; save(); }

export const RARITY_NAME = ['', 'Common', 'Uncommon', 'Rare', 'Legendary'];
const RARITY_W = [0, 60, 28, 12, 5];
const BASE_VALUE = [0, 4, 9, 22, 55];
const BASE_XP = [0, 5, 9, 18, 40];
export const BUCKET_MAX = 20;
const STAMP_COINS = 30;

// ---------- Looks ----------
export const HATS = [
  { id: 'none', name: 'No hat', price: 0 }, { id: 'cap', name: 'Cap', price: 0 }, { id: 'bucket', name: 'Bucket Hat', price: 30 },
  { id: 'beanie', name: 'Beanie', price: 40 }, { id: 'straw', name: 'Straw Hat', price: 40 }, { id: 'bow', name: 'Big Bow', price: 40 },
  { id: 'chef', name: 'Chef Hat', price: 60 }, { id: 'cowboy', name: 'Cowboy Hat', price: 90 }, { id: 'pirate', name: 'Pirate Hat', price: 120 },
  { id: 'wizard', name: 'Wizard Hat', price: 250 }, { id: 'crown', name: 'Crown', price: 400 },
];
export const SKINS = ['#ffe0c4', '#f9d3ba', '#f2c9a0', '#d9a273', '#a86b45', '#6b4226'];
export const HAIRS = ['#2a1a10', '#5a3a1a', '#ab8660', '#a0602a', '#e8c060', '#d04a2a', '#ff7ac8', '#6a8aff', '#f2f2f2'];
export const CLOTHES = ['#ff5a5a', '#ff9a2e', '#ffd23f', '#4cbf5a', '#4fa9ff', '#a052e0', '#ff7ac8', '#ffffff', '#333a4a', '#8a5a2b', '#bfe6d4'];
export const HAIR_STYLES = [['shaggy', 'Shaggy'], ['short', 'Short'], ['long', 'Long'], ['pony', 'Ponytail'], ['curly', 'Curly']];
export const GLASSES = [['none', 'None'], ['blue', 'Blue'], ['red', 'Red'], ['green', 'Green'], ['pink', 'Pink'], ['black', 'Black']];
// The look the game starts with.
export const KIT_LOOK = { skin: '#f9d3ba', hair: '#ab8660', hairStyle: 'shaggy', glasses: 'blue', hat: 'none', shirt: '#bfe6d4' };

// ---------- Cooking ----------
export const COOK = {
  roast: { name: 'Roast', icon: '🔥', verb: 'Roasted', tone: '#7a3a10', k: .45, speed: 1.05, good: .3, perfect: .12 },
  steam: { name: 'Steam', icon: '♨️', verb: 'Steamed', tone: '#fff4e0', k: .5,  speed: .8,  good: .34, perfect: .14 },
  fry:   { name: 'Fry',   icon: '🍳', verb: 'Fried',   tone: '#d9902a', k: .55, speed: 1.35, good: .28, perfect: .11 },
};
export const QUALITY = [
  { name: 'A little crispy, still yummy!', mult: 1.3 },
  { name: 'Tasty!', mult: 2 },
  { name: 'PERFECT! Super yummy!', mult: 3 },
];

// ---------- The save ----------
// The four parts of your tackle: what the list of owned things is called in the save, and every item there is.
export const GEAR = {
  rod:  { own: 'rods',  list: RODS,  by: ROD_BY_ID },
  reel: { own: 'reels', list: REELS, by: REEL_BY_ID },
  line: { own: 'lines', list: LINES, by: LINE_BY_ID },
  hook: { own: 'hooks', list: HOOKS, by: HOOK_BY_ID },
};
export function fresh() {
  return {
    coins: 15, xp: 0, lvl: 1, candy: { cherry: 6, lemon: 3 }, blv: {}, bait: 'cherry',
    ...starter, rods: [starter.rod], reels: [starter.reel], lines: [starter.line], hooks: [starter.hook],
    hats: ['none', 'cap'], spot: 'dock', spots: ['dock'], places: [], stamps: {}, tickets: [], made: 0, boats: ['rowboat'], boat: {}, lastBoat: null,
    look: { ...KIT_LOOK, pants: '#333a4a' },
    bucket: [], dex: {}, cooked: { roast: 0, steam: 0, fry: 0 }, freed: 0,
    skill: null, settings: { sound: true, quality: 'auto', autoDrag: true }, gift: false,
  };
}
// Always the same object, so other files can hold on to it.
export const S = fresh();
export let skill = createSkill(null);

// Before the big update there were only rods. A player who had a strong rod gets
// a reel, line and hook to match, so they can still catch everything they could before.
const GIFTS = {
  bamboo: { reel: 'spincast', line: 'mono6', hook: 'bait' },
  glass:  { reel: 'spin3000', line: 'copoly', hook: 'jig' },
  carbon: { reel: 'baitcaster', line: 'braid20', hook: 'spoon' },
  gold:   { reel: 'stardrag', line: 'braid65', hook: 'circle' },
  star:   { reel: 'lever', line: 'dacron', hook: 'circle' },
};

export function loadInto(raw) {
  const d = fresh(), v = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const num = (x, a = 0) => (x !== null && typeof x !== 'boolean' && Number.isFinite(+x) ? Math.max(0, +x) : a);
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  // Only keep things the game knows about, so an odd save can't put strange text on the page.
  const known = (x, by, base) => [...new Set([...base, ...(Array.isArray(x) ? x : [])])].filter((id) => has(by, id));
  d.coins = Math.round(num(v.coins, d.coins)); d.lvl = Math.max(1, Math.floor(num(v.lvl, 1))); d.xp = num(v.xp);
  if (v.candy && typeof v.candy === 'object') d.candy = {};
  for (const f of FLAVORS) {
    if (has(obj(v.candy), f.id)) d.candy[f.id] = Math.floor(num(v.candy[f.id]));
    if (has(obj(v.blv), f.id)) d.blv[f.id] = clamp(Math.round(num(v.blv[f.id], 1)), 1, MAX_BAIT);
  }
  if (has(FL, v.bait)) d.bait = v.bait;

  const oldSave = Array.isArray(v.rods) && !Array.isArray(v.reels);
  for (const [k, g] of Object.entries(GEAR)) {
    d[g.own] = known(v[g.own], g.by, d[g.own]);
    if (has(g.by, v[k])) { d[k] = v[k]; if (!d[g.own].includes(v[k])) d[g.own].push(v[k]); }
  }
  if (oldSave) {
    for (const r of d.rods) if (GIFTS[r]) for (const k of ['reel', 'line', 'hook']) if (!d[GEAR[k].own].includes(GIFTS[r][k])) d[GEAR[k].own].push(GIFTS[r][k]);
    if (GIFTS[d.rod]) Object.assign(d, GIFTS[d.rod]);
    d.gift = d.reels.length > 1;
  } else d.gift = v.gift === true;

  d.hats = known(v.hats, Object.fromEntries(HATS.map((h) => [h.id, 1])), d.hats);
  d.spots = known(v.spots, CLASSIC, d.spots);
  // The places you made. Another player's are forgotten first, and each one is checked before we use it.
  for (const p of S.places || []) delete SP[p.id];
  for (const x of (Array.isArray(v.places) ? v.places : []).slice(0, MAX_PLACES)) { const p = cleanPlace(x); if (p && /^my_/.test(p.id) && !has(SP, p.id)) { d.places.push(p); SP[p.id] = p; } }
  lists.clear();
  if (has(SP, v.spot)) { d.spot = v.spot; if (has(CLASSIC, v.spot) && !d.spots.includes(v.spot)) d.spots.push(v.spot); }
  for (const [k, n] of Object.entries(obj(v.stamps))) if (has(SP, k) && num(n) > 0) d.stamps[k] = Math.floor(num(n));
  // Tickets. In saves from when the whole world was free, you keep every place you caught a fish at or made, and the one you are at.
  const world = (id) => typeof id === 'string' && id.length <= 60 && (/^my_/.test(id) || (has(SP, id) && !has(CLASSIC, id)));
  d.tickets = [...new Set([...(Array.isArray(v.tickets) ? v.tickets : Object.keys(d.stamps)), ...d.places.map((p) => p.id), d.spot])].filter(world).slice(-MAX_TICKETS);
  d.made = Math.max(Math.floor(num(v.made)), d.places.length);
  d.boats = [...new Set(['rowboat', ...cleanBoats(v.boats)])];
  for (const [k, b] of Object.entries(obj(v.boat)).slice(-200)) if ((has(SP, k)) && (b === SHORE || d.boats.includes(b))) d.boat[k] = b;
  if (d.boats.includes(v.lastBoat)) d.lastBoat = v.lastBoat;
  const lk = obj(v.look), colors = [...SKINS, ...HAIRS, ...CLOTHES];
  for (const k of ['skin', 'hair', 'shirt', 'pants']) if (colors.includes(lk[k])) d.look[k] = lk[k];
  if (HAIR_STYLES.some(([k]) => k === lk.hairStyle)) d.look.hairStyle = lk.hairStyle;
  if (HATS.some((h) => h.id === lk.hat)) d.look.hat = lk.hat;
  if (GLASSES.some(([k]) => k === lk.glasses)) d.look.glasses = lk.glasses;
  else if (lk.skin) { // a save from before there were glasses: if you never changed your face or hair, you get the new starting look
    if (lk.skin === '#f2c9a0' && lk.hair === '#5a3a1a' && lk.hairStyle === 'short') Object.assign(d.look, KIT_LOOK, { shirt: d.look.shirt }, lk.hat === 'cap' ? {} : { hat: d.look.hat }); else d.look.glasses = 'none';
  }

  const keep = (b) => has(SPECIES_BY_ID, b && b.id);
  d.bucket = (Array.isArray(v.bucket) ? v.bucket : []).filter(keep).map((b) => ({ id: b.id, size: num(b.size) || SPECIES_BY_ID[b.id].min }));
  for (const [k, x] of Object.entries(obj(v.dex))) if (keep({ id: k }) && num(obj(x).n) > 0) d.dex[k] = { n: Math.floor(num(x.n)), best: num(x.best) };
  for (const k of Object.keys(COOK)) d.cooked[k] = Math.floor(num(obj(v.cooked)[k]));
  d.freed = Math.floor(num(v.freed));
  const st = obj(v.settings);
  d.settings.sound = st.sound !== undefined ? st.sound !== false : v.sound !== false;
  if (['auto', 'low', 'high'].includes(st.quality)) d.settings.quality = st.quality;
  d.settings.autoDrag = st.autoDrag !== false;
  skill = createSkill(v.skill);
  d.skill = skill.save();
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, d);
  loaded = true;
  return S;
}

let saveTimer = 0, loaded = false;
export function saveNow() {
  clearTimeout(saveTimer); saveTimer = 0;
  if (!loaded || typeof window === 'undefined') return;
  S.skill = skill.save();
  if (window.Family) window.Family.save('candy-cast', S);
  else try { localStorage.setItem('candy-cast', JSON.stringify(S)); } catch (e) { /* storage is full or switched off */ }
}
export function save() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 300); }
if (typeof window !== 'undefined') {
  addEventListener('pagehide', () => { if (saveTimer) saveNow(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && saveTimer) saveNow(); });
}

// ---------- Candy ----------
export const baitLv = (f) => S.blv[f] || 1;
export const unlocked = (f) => S.lvl >= FL[f].lvl;
export const baitLeft = () => S.candy[S.bait] || 0;
export function useBait() {
  if (baitLeft() <= 0) return false;
  S.candy[S.bait]--; save(); return true;
}

// ---------- Levels ----------
export const needXp = (l) => 10 + l * 10;
export function addXp(n) {
  const out = { levels: [], flavors: [], coins: 0 };
  S.xp += Math.round(n);
  while (S.xp >= needXp(S.lvl)) {
    S.xp -= needXp(S.lvl); S.lvl++;
    S.coins += S.lvl * 10; out.coins += S.lvl * 10; out.levels.push(S.lvl);
    for (const f of FLAVORS) if (f.lvl === S.lvl) { out.flavors.push(f); S.candy[f.id] = (S.candy[f.id] || 0) + 3; }
  }
  return out;
}

// ---------- Tackle ----------
export const sel = () => ({ rod: S.rod, reel: S.reel, line: S.line, hook: S.hook });
export const owned = () => ({ rods: S.rods, reels: S.reels, lines: S.lines, hooks: S.hooks });

// Can you catch it right now? strong: it is a class above your tackle, so hold on tight!
export function canCatch(sp, power = tackleStats(sel()).power) {
  if (S.lvl < sp.lvl) return { ok: false, strong: false, why: `Reach level ${sp.lvl}` };
  if (sp.power > power + 1) return { ok: false, strong: true, why: `Needs stronger tackle (strength ${sp.power})` };
  return { ok: true, strong: sp.power > power + .35, why: '' };
}

// ---------- What a fish is worth ----------
// The first ten spots have their own fish. Anywhere else, places.js works out who really lives there.
const lists = new Map();
export const fishAt = (place) => (CLASSIC[place.id] ? SPECIES.filter((f) => f.spot === place.id && (!f.wild || f.abyss)) : fishFor(place, SPECIES, homesOf));
export function spotFish(id) { if (!lists.has(id)) lists.set(id, SP[id] ? fishAt(SP[id]) : []); return lists.get(id); }
const sizeFrac = (sp, size) => clamp((size - sp.min) / Math.max(.1, sp.max - sp.min), 0, 1);
export function fishValue(sp, size) {
  return Math.max(1, Math.round(BASE_VALUE[sp.r] * SP[sp.spot].mult * (1 + (sp.power - 1) * .12) * (.7 + .6 * sizeFrac(sp, size))));
}
export function fishXp(sp) { return Math.round(BASE_XP[sp.r] * (1 + SPOTS.indexOf(SP[sp.spot]) * .33) * (1 + (sp.power - 1) * .1)); }
export function weightText(sp, size) {
  const lb = weightLb(sp, size), oz = lb * 16;
  if (oz < 1) return 'less than 1 oz';
  if (lb < 1) return Math.min(15, Math.round(oz)) + ' oz';
  return (lb < 10 ? lb.toFixed(1) : Math.round(lb).toLocaleString('en-US')) + ' lb';
}
export function sizeText(inches) {
  if (inches < 36) return `${Math.round(inches * 10) / 10} in`;
  const t = Math.round(inches), ft = Math.floor(t / 12), i = t % 12;
  return i ? `${ft} ft ${i} in` : `${ft} ft`;
}

// What will happen if you keep it or let it go? (For the buttons on the catch card.)
// Fish that are protected in real life always get a science tag and swim home. The scientists pay you!
export function catchReward(sp, size) {
  const xp = fishXp(sp), value = fishValue(sp, size), d = S.dex[sp.id];
  return { isNew: !d, isBest: !!d && size > d.best, value, keep: { xp }, free: { xp: Math.round(xp * (sp.protect ? 2 : 1.6)), coins: sp.protect ? Math.round(value * 2) : 0 } };
}
export function addCatch(sp, size, { release = false } = {}) {
  const r = catchReward(sp, size), full = S.bucket.length >= BUCKET_MAX, released = !!(release || sp.protect || full);
  const d = S.dex[sp.id] || (S.dex[sp.id] = { n: 0, best: 0 });
  d.n++; d.best = Math.max(d.best, size);
  if (released) S.freed++; else S.bucket.push({ id: sp.id, size });
  const got = released ? r.free : { xp: r.keep.xp, coins: 0 };
  const stamp = !S.stamps[S.spot] && isPlace(S.spot);   // your first fish at a place in the world: a stamp in your passport
  S.stamps[S.spot] = (S.stamps[S.spot] || 0) + 1;
  S.coins += got.coins + (stamp ? STAMP_COINS : 0);
  const levelInfo = addXp(got.xp);
  save();
  return { isNew: r.isNew, isBest: r.isBest, value: r.value, xp: got.xp, coins: got.coins, released, levelInfo, stamp: stamp ? STAMP_COINS : 0 };
}
export function recordFight(info) { skill.record(info); save(); }

// ---------- Which fish comes to your candy? ----------
export function rollFish({ far = 0, rng = Math.random } = {}) {
  const lv = baitLv(S.bait) + (S.bait === 'rainbow' ? 1 : 0), here = spotFish(S.spot), my = sel(), power = tackleStats(my).power;
  let list = here.map((sp) => ({ sp, c: canCatch(sp, power) })).filter((x) => x.c.ok);
  // Way out of your depth? Then the gentlest fish here comes to say hello.
  if (!list.length) list = [{ sp: here.reduce((a, b) => (b.power < a.power || (b.power === a.power && b.lvl < a.lvl) ? b : a)), c: { ok: true, strong: true } }];
  const w = list.map(({ sp, c }) => {
    let x = RARITY_W[sp.r] * (1 + (lv - 1) * .3 * (sp.r - 1)) * (1 + clamp(far, 0, 1) * .4 * (sp.r - 1));
    if (sp.fav === S.bait || (S.bait === 'rainbow' && sp.r >= 3)) x *= 3;
    x *= .15 + suits(my, sp).score ** 1.5;           // the right hook, line and strength really help
    if (!S.dex[sp.id]) x *= 1.35;                    // a little luck for fish you have never met
    if (c.strong) x *= .35;                          // a monster! Not too often
    return x;
  });
  let k = rng() * w.reduce((a, b) => a + b, 0), i = 0;
  while (i < list.length - 1 && (k -= w[i]) > 0) i++;
  const { sp, c } = list[i];
  const sizeIn = Math.round(lerp(sp.min, sp.max, Math.pow(rng(), 1.7 - lv * .1)) * 10) / 10;
  return { species: sp, sizeIn, tooStrong: c.strong, tip: suits(my, sp).tip };
}
