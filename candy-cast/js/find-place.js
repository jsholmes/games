// Type nearly any place on Earth, and this finds it and turns it into a fishing spot.
//
//   await loadPlaces()              gets the map files (only needed once)
//   findPlaces('smith lake, al', 6) gives the best guesses, best first
//   kindsFor(found)                 which kinds of water are really there, best first
//   makePlace(found, { kind })      makes the fishing spot (same words in, same spot out)
//   dreamPlace('candy mountain')    makes a magic spot for places that are not real
//
// A guess (we call it Found) looks like:
//   { name, where, lat, lon, type, kind, sure, facts }
//   type  town lake river sea bay island mountain park country state beach reef region spot point guess
//   sure  true when it is on our map, false when we never heard of it and made our best guess
//   facts what the land and water are like there (climate, hills, how far the sea is)
//
// The map files are made by tools/build-places.py. Everything works without internet.

import { KIND_INFO, MOODS, hash, regionsAt, waterTemp, cleanText, cleanPlace } from './places.js';

// These names are written out in full so the offline helper (sw.js) can find the files.
const FILES = ['../data/places-towns.json', '../data/places-waters.json', '../data/places-world.json'];
const readFile = async (file) => {
  const res = await fetch(new URL(file, import.meta.url));
  if (!res.ok) throw new Error('Could not get the map: ' + res.status);
  return res.json();
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rest = () => new Promise((r) => setTimeout(r, 0));   // lets the screen draw between big jobs

// ---------- making words easy to compare ----------
const SWAP = { ß: 'ss', ø: 'o', ł: 'l', đ: 'd', æ: 'ae', œ: 'oe', þ: 'th', ð: 'd', ı: 'i' };
// 'Côte d'Azur!' becomes 'cote dazur'
export function norm(s) {
  s = s.toLowerCase();
  if (/^[a-z0-9]+(?: [a-z0-9]+)*$/.test(s)) return s;
  return s.replace(/[ßøłđæœþðı]/g, (c) => SWAP[c]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’‘`ʻʼ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}
// Words that don't help tell places apart: 'Lake Tahoe' is also just 'tahoe'
const DULL = new Set('lake lac lago laguna river rio the of mount mt mountain loch lough reservoir island islands isle isla ile bay sea gulf beach national park city de'.split(' '));
const core = (key) => key.split(' ').filter((w) => !DULL.has(w)).join(' ');
const SHORT = { st: 'saint', ste: 'sainte', mt: 'mount', ft: 'fort' };
const spell = (key) => key.replace(/\b(?:st|ste|mt|ft)\b/g, (w) => SHORT[w]);   // 'st louis' and 'saint louis' are the same
const title = (s) => cleanText(s, 60).toLowerCase().replace(/(^|[\s\-(])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/ (Of|The|In|And|De|La|Le|Du|On)(?= )/g, (m) => m.toLowerCase());

// Which letters are in a word, as bits. Comparing these is a very fast first check for typos.
function letters(s, from = 0) {
  let m = 0;
  for (let i = from; i < s.length; i++) { const c = s.charCodeAt(i) - 97; if (c >= 0 && c < 26) m |= 1 << c; }
  return m;
}
const bits = (v) => { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
// How many slips of the finger between two words? (extra, missing, wrong or swapped letters). Stops counting after `most`.
const R0 = new Uint8Array(64), R1 = new Uint8Array(64), R2 = new Uint8Array(64);
function slips(a, b, most) {
  let p2 = R0, p = R1, q = R2;
  for (let j = 0; j <= b.length; j++) p[j] = j;
  for (let i = 1; i <= a.length; i++) {
    q[0] = i; let low = i;
    for (let j = 1; j <= b.length; j++) {
      const same = a.charCodeAt(i - 1) === b.charCodeAt(j - 1);
      let v = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) v = Math.min(v, p2[j - 2] + 1);
      q[j] = v; if (v < low) low = v;
    }
    if (low > most) return 99;
    const t = p2; p2 = p; p = q; q = t;
  }
  return p[b.length];
}

// ---------- unpacking the map files ----------
const ABC = []; for (let c = 35, i = 0; c < 127; c++) if (c !== 92) ABC[c] = i++;   // the same 91 letters build-places.py uses
const at = (s, i) => ABC[s.charCodeAt(i)];
const num2 = (s, i) => at(s, i) * 91 + at(s, i + 1);
const num3 = (s, i) => num2(s, i) * 91 + at(s, i + 2);
const TYPES = { l: 'lake', r: 'river', s: 'sea', b: 'bay', i: 'island', m: 'mountain', p: 'park', C: 'country', S: 'state', B: 'beach', f: 'reef', d: 'region', x: 'spot' };

let M = null, loading = null;   // M is the whole map once it is unpacked
export const placesReady = () => !!M;
// read(file) can be swapped for another way to get the files (the tests do that).
export function loadPlaces(read = readFile) {
  if (!loading) loading = unpack(read).catch((e) => { loading = null; throw e; });
  return loading;
}

async function unpack(read) {
  const [T, W, G] = await Promise.all(FILES.map((f) => read(f)));
  await rest();
  const names = T.names.split('\n').concat(W.names.split('\n')), towns = T.pop.length, n = names.length;
  const m = {
    names, towns, lat: new Float32Array(n + 4000), lon: new Float32Array(n + 4000), fame: new Uint8Array(n + 4000), sea: new Uint8Array(n + 4000), kg: new Uint8Array(n + 4000),
    hills: new Uint8Array(n + 4000), elev: new Uint8Array(n + 4000), group: new Int16Array(n + 4000).fill(-1), river: new Uint8Array(n + 4000), lake: new Uint8Array(n + 4000),
    type: [], whereOf: [], groups: T.groups, more: W.more, areas: new Map(), copyOf: new Map(), continents: new Map(G.countries), coastOf: new Map(),
  };
  const facts = (from, to, k) => { m.sea[to] = at(from.sea, k); m.kg[to] = at(from.kg, k); m.hills[to] = at(from.hills, k); m.elev[to] = at(from.elev, k); };
  let i = 0;
  T.groups.forEach(([, , count, la, lo, dla, dlo], g) => {
    for (let e = i + count; i < e; i++) {
      m.lat[i] = la + num2(T.at, i * 4) / 8280 * dla; m.lon[i] = lo + num2(T.at, i * 4 + 2) / 8280 * dlo;
      m.fame[i] = at(T.pop, i); facts(T, i, i); m.group[i] = g; m.river[i] = at(T.river, i); m.lake[i] = at(T.lake, i);
    }
  });
  for (let k = 0; k < W.types.length; k++, i++) {
    m.lat[i] = num3(W.at, k * 6) / 753570 * 180 - 90; m.lon[i] = num3(W.at, k * 6 + 3) / 753570 * 360 - 180;
    m.fame[i] = at(W.fame, k); facts(W, i, k); m.type[i] = TYPES[W.types[k]]; m.whereOf[i] = W.labels[num2(W.where, k * 2)];
  }
  await rest();

  // Whole countries and states that are not on our own list: they borrow the facts of a town there.
  const have = new Set(), lands = new Map(G.countries.map(([name, continent]) => [name, continent]));
  for (const k in W.more) { const j = towns + +k, w = norm(names[j]); have.add(w + '|state'); if (m.type[j] !== 'state') have.add(w + '|country'); }
  const add = (name, type, where, town, fame) => {
    const j = names.length; names.push(name); m.type[j] = type; m.whereOf[j] = where; m.fame[j] = fame; m.copyOf.set(j, town);
    for (const k of ['lat', 'lon', 'sea', 'kg', 'hills', 'elev']) m[k][j] = m[k][town];
  };
  const country = new Map(); let first = 0;
  T.groups.forEach(([c, s, count], g) => {
    let sea = -1, big = first;
    for (let k = first; k < first + count; k++) { if (m.sea[k] < 4 && (sea < 0 || m.fame[k] > m.fame[sea])) sea = k; if (m.fame[k] > m.fame[big]) big = k; }
    const nation = country.get(c) || { sea: -1, big }; country.set(c, nation);
    if (sea >= 0 && (nation.sea < 0 || m.fame[sea] > m.fame[nation.sea])) nation.sea = sea;
    if (m.fame[big] > m.fame[nation.big]) nation.big = big;
    if (s) {
      if (sea >= 0) m.coastOf.set(norm(s), sea);
      if (!have.has(norm(s) + '|state') && norm(names[big]) !== norm(s) && names.length < n + 3500) add(s, 'state', c, sea >= 0 && m.fame[sea] > 45 ? sea : big, 46);
      const area = { c, s }; const w = norm(s); if (!m.areas.has(w) || ['USA', 'Canada', 'Australia', 'UK'].includes(c)) m.areas.set(w, area);
    }
    first += count;
  });
  for (const [c, v] of country) {
    if (v.sea >= 0) m.coastOf.set(norm(c), v.sea);
    const known = { USA: 'united states', UK: 'united kingdom' }[c] || norm(c);
    if (!have.has(known + '|country')) add(c, 'country', lands.get(c) || 'A whole country', v.sea >= 0 && m.fame[v.sea] > 45 ? v.sea : v.big, 62);
    const old = m.areas.get(norm(c)), area = { c, s: '' };
    if (old && old.s && old.c === 'USA') old.also = area; else { if (old && old.s) area.also = old; m.areas.set(norm(c), area); }   // Georgia is a state and a country
  }
  for (const [name, , long] of G.countries) if (long && m.areas.has(norm(name))) m.areas.set(norm(long), m.areas.get(norm(name)));
  for (const w of ['us', 'usa', 'america', 'united states', 'united states of america', 'the states']) m.areas.set(w, m.areas.get('usa'));
  for (const [w, c] of [['uk', 'uk'], ['united kingdom', 'uk'], ['great britain', 'uk'], ['britain', 'uk'], ['gb', 'uk'], ['nz', 'new zealand'], ['uae', 'united arab emirates'], ['holland', 'netherlands'],
    ['korea', 'south korea'], ['czech republic', 'czechia'], ['burma', 'myanmar'], ['turkiye', 'turkey'], ['the netherlands', 'netherlands'], ['the bahamas', 'bahamas'], ['the philippines', 'philippines'],
    ['the maldives', 'maldives'], ['brasil', 'brazil'], ['espana', 'spain'], ['deutschland', 'germany'], ['italia', 'italy'], ['nippon', 'japan'], ['eire', 'ireland']]) if (m.areas.has(c)) m.areas.set(w, m.areas.get(c));
  for (const [code, s, c] of T.codes) if (c !== 'Australia' || code.length > 2) if (!m.areas.has(code.toLowerCase())) m.areas.set(code.toLowerCase(), { c, s, code: true });
  if (m.areas.has('washington')) for (const w of ['washington state', 'wash']) m.areas.set(w, m.areas.get('washington'));
  await rest();

  // The search list: every name, and handy bits of names, in a-b-c order. After the tab comes
  // how good a match it is (0 the whole name, 1 the name without words like 'lake', 2 a later word) and which place it is.
  const list = [], put = (key, how, id) => { if (key) list.push(key + '\t' + how + id.toString(36)); };
  for (let k = 0; k < names.length; k++) {
    if (k % 20000 === 19999) await rest();
    const key = spell(norm(names[k])); put(key, 0, k);
    if (key.includes(' ')) {
      const c = core(key); if (c && c !== key && c.length > 1) put(c, 1, k);
      if (k >= towns || m.fame[k] > 40) for (let p = key.indexOf(' '); p > 0; p = key.indexOf(' ', p + 1)) { const w = key.slice(p + 1); if (w !== c && !DULL.has(w)) put(w, 2, k); }
    }
  }
  for (const line of T.aka.split('\n')) { const [a, id] = line.split('='); put(spell(a), 0, parseInt(id, 36)); }
  for (const k in W.more) for (const a of W.more[k].aka || []) put(spell(norm(a)), 0, towns + +k);
  await rest(); list.sort(); await rest();
  m.list = list; m.ends = new Uint8Array(list.length); m.masks = new Uint32Array(list.length);
  for (let k = 0; k < list.length; k++) { const s = list[k], e = s.indexOf('\t'); m.ends[k] = Math.min(255, e); m.masks[k] = letters(s.slice(0, e)); }

  // the climate of the whole world, as a picture 720 wide and 360 tall
  m.world = new Uint8Array(720 * 360); let c = 0;
  for (let k = 0; k < G.climate.length; k += 2) { const e = c + at(G.climate, k + 1); m.world.fill(at(G.climate, k), c, e); c = e; }
  M = m;
}

// ---------- looking up a name ----------
const FAME = .8;
function lookup(key, typos = true) {
  const got = new Map();   // place number -> how well it matches
  if (!key) return got;
  key = spell(key);
  const L = M.list, keep = (id, score) => { const old = got.get(id); if (old === undefined || score > old) got.set(id, score); };
  let a = 0, b = L.length;
  while (a < b) { const c = (a + b) >> 1; if (L[c] < key) a = c + 1; else b = c; }
  let exact = false;
  for (; a < L.length && L[a].startsWith(key); a++) {
    const s = L[a], e = M.ends[a], how = s.charCodeAt(e + 1) - 48, id = parseInt(s.slice(e + 2), 36), whole = e === key.length;
    if (whole && how < 2) exact = true;
    const wordEnd = s[key.length] === ' ';
    keep(id, whole ? [90, 80, 60][how] : [wordEnd ? 77 : 74, wordEnd ? 70 : 67, 38][how] - Math.min(6, (e - key.length) * .4));
  }
  const most = key.length < 4 ? 0 : key.length < 7 ? 1 : 2;
  if (typos && (!exact || typos === 'yes') && most && key.length < 40) {
    const mask = letters(key), len = key.length, c0 = key.charCodeAt(0), room = most * 2;
    for (let i = 0; i < L.length; i++) {
      const d = M.ends[i] - len; if (d > most || d < -most) continue;
      if (bits(M.masks[i] ^ mask) > room) continue;
      const s = L[i]; if (s.charCodeAt(0) !== c0 && s.charCodeAt(1) !== c0 && s.charCodeAt(0) !== key.charCodeAt(1) && !(len > 5 && s.charCodeAt(1) === key.charCodeAt(1))) continue;
      const how = s.charCodeAt(M.ends[i] + 1) - 48; if (how === 2) continue;
      const k = slips(key, s.slice(0, M.ends[i]), most); if (k > most) continue;
      keep(parseInt(s.slice(M.ends[i] + 2), 36), [90, 66, 50][k] - how * 14 - (s.charCodeAt(0) === c0 ? 0 : 8));
    }
  }
  return got;
}
const townWhere = (i) => { const g = M.groups[M.group[i]]; return g[1] && g[1] !== M.names[i] && g[1] !== g[0] ? g[1] + ', ' + g[0] : g[0]; };
const whereIs = (i) => {   // 'Fiji, Fiji' tells you nothing, so say 'Oceania' instead
  const w = i < M.towns ? townWhere(i) : M.whereOf[i], a = norm(M.names[i]); return norm(w) === a || norm(w) === a + ' ' + a ? M.continents.get(w.split(', ').pop()) || w : w;
};
function inArea(i, area) {
  if (i < M.towns) { const g = M.groups[M.group[i]]; if (g[0] === area.c && (!area.s || g[1] === area.s)) return true; }
  else {
    const w = ' ' + norm(M.whereOf[i]) + ' ';
    if (w.includes(' ' + norm(area.s || area.c) + ' ')) return true;
    if (!area.s && area.c === 'USA' && w.includes(' usa')) return true;
  }
  return area.also ? inArea(i, area.also) : false;
}

// ---------- water words ----------
const WATER_WORDS = [
  ['deep', 'deep sea|deep ocean|deep water|trench|abyss'], ['ice', 'ice fishing|frozen lake|frozen sea|ice hole|ice'],
  ['reef', 'coral reef|coral reefs|reef|reefs|corals|coral|atoll'], ['jungle', 'jungle river|jungle|rainforest|rain forest'],
  ['river', 'river|rivers|creek|stream|brook|canal|rapids|falls|waterfall|rio'],
  ['lake', 'lake|lakes|pond|ponds|reservoir|loch|lough|lago|lac|dam|swamp|marsh|quarry'],
  ['beach', 'beach|beaches|surf|shore|seaside|playa|sand|seashore|coast'], ['harbour', 'pier|harbor|harbour|port|marina|dock|docks|jetty|wharf|bay|inlet|estuary|sound'],
  ['rocky', 'rocky shore|rocks|cliffs|cliff|tide pools|cove|kelp'], ['fjord', 'fjord|fjords|fiord'], ['flats', 'flats|sandbar|lagoon|mangroves|mangrove'],
  ['ocean', 'open ocean|open sea|deep blue sea|ocean|sea|offshore|gulf|high seas'],
].flatMap(([kind, words]) => words.split('|').map((w) => [w, kind])).sort((a, b) => b[0].length - a[0].length);
const waterRe = new RegExp('(?:^| )(' + WATER_WORDS.map((w) => w[0]).join('|') + ')(?= |$)');
const SMALL_WATER = new Set(['creek', 'pond', 'ponds', 'stream', 'brook']);   // a famous city won't do for these
const KIND_OF_WORD = Object.fromEntries(WATER_WORDS);
const FILLER = /(?:^| )(?:fishing|fish|spot|spots|place|places|best|good|cool|the|a|an|my|some|to|go|going|i want|want|please|somewhere|water|waters|city|town|village|state|country|catch|visit|trip)(?= |$)/g;
const tidy = (s) => s.replace(FILLER, ' ').replace(/\s+/g, ' ').trim();
// 'smith lake' -> { kind: 'lake', left: 'smith' }
function waterWord(key) {
  const m = waterRe.exec(key);
  return m ? { word: m[1], kind: KIND_OF_WORD[m[1]], left: tidy((key.slice(0, m.index) + ' ' + key.slice(m.index + m[0].length)).replace(/ (?:in|near|at|of|off|by)(?= |$)/g, ' ')) } : { kind: null, left: tidy(key) };
}

// ---------- words we don't put on signs ----------
// (Real towns are fine. This is only for names people make up.)
const RUDE = new Set(('fuck fuk fuc fck shit shite shitty bitch bitches ass asshole arse arsehole dick dicks cock cocks cunt pussy penis vagina tits titty titties boob boobs porn sex sexy nude naked bastard slut whore ' +
  'nigger nigga faggot fag fags retard rape rapist nazi hitler kkk piss wank wanker bollocks dildo cum jizz twat prick hell damn goddamn crap suicide kill murder heroin cocaine meth weed vodka').split(' '));
const RUDE_BITS = /fuck|fuk|shit|bitch|cunt|nigg|faggot|asshole|pussy|penis|vagina|dildo|porn|hitler|whore|rapist/;
export function isRude(text) {
  const key = norm(String(text).replace(/[@4]/g, 'a').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/0/g, 'o').replace(/[$5]/g, 's').replace(/7/g, 't')), plain = norm(String(text));
  for (const k of [key, plain]) {
    if (k.split(' ').some((w) => RUDE.has(w))) return true;
    if (RUDE_BITS.test(k.replace(/ /g, '')) && !/scunthorpe|shitak|penistone/.test(k)) return true;
    if (/^(?:[a-z] ){2,}[a-z]$/.test(k) && RUDE.has(k.replace(/ /g, ''))) return true;
  }
  return false;
}

// ---------- finding ----------
function toFound(i, kind) {
  const type = i < M.towns ? 'town' : M.type[i], x = (i >= M.towns && M.more[i - M.towns]) || {}, g = i < M.towns ? M.groups[M.group[i]] : null;
  const f = {
    name: M.names[i], where: whereIs(i), lat: Math.round(M.lat[i] * 1e3) / 1e3, lon: Math.round(M.lon[i] * 1e3) / 1e3, type, kind: null, sure: true,
    facts: { climate: M.kg[i], hills: x.hills ?? M.hills[i] / 9, elev: M.elev[i] ** 2 * 5, sea: M.sea[i] >> 1, reef: !!(M.sea[i] & 1), fame: M.fame[i] },
  };
  if (g) {
    f.facts.city = true; f.facts.country = g[0]; f.facts.state = g[1];
    if (M.river[i]) f.facts.river = g[7].split('|')[M.river[i] - 1];
    if (M.lake[i]) f.facts.lake = g[8].split('|')[M.lake[i] - 1];
  } else f.facts.country = f.where.split(', ').pop();
  if (x.kind) f.facts.known = { kind: x.kind, lm: x.lm, land: x.land, water: x.water, light: x.light, fish: x.fish, say: x.say };
  if (type === 'country' || type === 'state') {   // a whole country can have a beach even when its first spot is inland
    const c = M.coastOf.get({ 'united states': 'usa', 'united kingdom': 'uk' }[norm(f.name)] || norm(f.name));
    if (c !== undefined) { f.facts.coast = c; f.facts.reef = f.facts.reef || !!(M.sea[c] & 1); }
  }
  const kinds = kindsFor(f);
  f.kind = kind ? (kinds.includes(kind) ? kind : swapKind(kind, kinds)) : kinds[0];
  return f;
}
// They asked for a beach, but there is no sea? Then offer the nearest thing.
const LIKE = { beach: ['flats', 'harbour', 'rocky', 'lake'], harbour: ['fjord', 'rocky', 'beach', 'river', 'lake'], rocky: ['harbour', 'beach', 'fjord'], fjord: ['rocky', 'harbour', 'lake'], reef: ['flats', 'rocky', 'beach', 'ocean'],
  flats: ['beach', 'reef', 'harbour'], ocean: ['deep', 'harbour', 'beach', 'lake', 'ice'], deep: ['ocean', 'harbour', 'lake'], jungle: ['river'], ice: ['lake'], river: ['jungle', 'lake'], lake: ['river'] };
const swapKind = (kind, kinds) => (LIKE[kind] || []).find((k) => kinds.includes(k)) || kinds[0];

// '40.7, -74' or '51.5 N, 0.1 W' or 51°30'N 0°7'W
function latLon(text) {
  const t = text.trim().replace(/−/g, '-');
  let m = /^([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([NS])?\s*[,;\s]\s*([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([EW])?$/i.exec(t), a, b;
  if (m) { if (!/[,.;°NSEW]/i.test(t)) return null; a = +m[1]; b = +m[3]; if (/s/i.test(m[2])) a = -Math.abs(a); if (/w/i.test(m[4])) b = -Math.abs(b); }
  else {
    m = /^(\d{1,3})°\s*(\d{1,2}(?:\.\d+)?)?['′’]?\s*(?:(\d{1,2}(?:\.\d+)?)["″”])?\s*([NS])[,\s]*(\d{1,3})°\s*(\d{1,2}(?:\.\d+)?)?['′’]?\s*(?:(\d{1,2}(?:\.\d+)?)["″”])?\s*([EW])$/i.exec(t);
    if (!m) return null;
    a = (+m[1] + (+m[2] || 0) / 60 + (+m[3] || 0) / 3600) * (/s/i.test(m[4]) ? -1 : 1); b = (+m[5] + (+m[6] || 0) / 60 + (+m[7] || 0) / 3600) * (/w/i.test(m[8]) ? -1 : 1);
  }
  return Math.abs(a) <= 90 && Math.abs(b) <= 180 ? [a, b] : null;
}
const OCEANS = { nepac: 'Pacific Ocean', tepac: 'Pacific Ocean', sepac: 'Pacific Ocean', cpac: 'Pacific Ocean', nwpac: 'Pacific Ocean', wpac: 'Pacific Ocean', nwatl: 'Atlantic Ocean', carib: 'Atlantic Ocean', swatl: 'Atlantic Ocean',
  neatl: 'Atlantic Ocean', eatl: 'Atlantic Ocean', med: 'Mediterranean Sea', safrica: 'Off southern Africa', indian: 'Indian Ocean', aus: 'Southern seas', southern: 'Southern Ocean', arctic: 'Arctic Ocean' };
function atPoint(lat, lon) {
  let best = -1, near = 1e9; const cos = Math.cos(lat * Math.PI / 180);
  for (let i = 0; i < M.towns; i++) {
    let dx = Math.abs(M.lon[i] - lon); if (dx > 180) dx = 360 - dx;
    const dy = M.lat[i] - lat, d = dx * dx * cos * cos + dy * dy; if (d < near) { near = d; best = i; }
  }
  near = Math.sqrt(near) * 111;
  const kg = M.world[clamp(Math.floor((90 - lat) * 2), 0, 359) * 720 + clamp(Math.floor((lon + 180) * 2), 0, 719)], sea = kg === 32;
  const spot = { lat: Math.round(lat * 1e3) / 1e3, lon: Math.round(lon * 1e3) / 1e3, sure: true };
  if (near < 70 && !(sea && near > 12)) {
    const t = toFound(best); spot.type = 'point'; spot.name = near < 6 ? t.name : 'Near ' + t.name; spot.where = t.where; spot.facts = { ...t.facts, town: t.name }; if (near >= 6) spot.facts.fame = 20;
    if (near > 8 && !sea) spot.facts.sea = Math.max(spot.facts.sea, 3);
  } else if (sea) {
    const ocean = OCEANS[regionsAt(lat, lon, true)[0]];
    spot.type = 'sea'; spot.name = near < 200 ? cleanText('Sea off ' + M.names[best], 40) : /^Off|seas$/.test(ocean) ? 'Wild Ocean' : 'Middle of the ' + ocean; spot.where = near < 200 ? townWhere(best) : ocean;
    spot.facts = { climate: 32, hills: 0, elev: 0, sea: 0, reef: near < 200 && !!(M.sea[best] & 1), fame: 20 };
  } else {
    spot.type = 'wild'; spot.name = 'Wild Country'; spot.where = near < 900 ? 'Far from ' + M.names[best] : 'Far from everywhere';
    spot.facts = { climate: kg, hills: M.hills[best] / 9, elev: near < 300 ? M.elev[best] ** 2 * 5 : 200, sea: 6, reef: false, fame: 10 };
    if (kg === 30) { spot.name = 'Frozen Wilds'; spot.facts.sea = 0; }
  }
  spot.kind = kindsFor(spot)[0];
  return spot;
}

// A place we have never heard of, but they told us where: put it near a real town there.
function guess(text, area, kind) {
  if (isRude(text)) text = 'Secret Spot';
  const seed = hash(norm(text) + '|' + area.s + area.c), fits = [];
  let first = 0;
  for (const [c, s, count] of M.groups) { if (c === area.c && (!area.s || s === area.s)) for (let i = first; i < first + Math.min(count, 60); i++) fits.push(i); first += count; }
  if (!fits.length) return null;
  const wet = kind && !KIND_INFO[kind].fresh && kind !== 'ice' ? fits.filter((i) => M.sea[i] < 4) : fits, from = wet.length ? wet : fits;
  const f = toFound(from[seed % from.length], kind);
  f.facts = { ...f.facts, river: undefined, lake: undefined, fame: 10 };
  return { ...f, name: title(text).slice(0, 40), where: area.s ? area.s + ', ' + area.c : area.c, type: 'guess', sure: false, kind: f.kind };
}

// The best places inside an area for a kind of water: 'lake in alabama'
function bestIn(area, kind, score, most = 6) {
  const out = [];
  const type = { lake: 'lake', river: 'river', jungle: 'river', reef: 'reef', beach: 'beach' }[kind];
  for (let i = M.towns; i < M.names.length; i++) {
    const x = M.more[i - M.towns]; if (M.copyOf.has(i) || !(M.type[i] === type || (x && x.kind === kind)) || (area && !inArea(i, area))) continue;
    out.push([i, score + M.fame[i] * FAME]);
  }
  return out.sort((a, b) => b[1] - a[1]).slice(0, most);
}

// text: whatever they typed. n: how many answers. Gives back [Found, ...], best guess first. Empty means: try dreamPlace.
export function findPlaces(text, n = 6) {
  if (!M || typeof text !== 'string') return [];
  text = text.slice(0, 90);
  const spot = latLon(text); if (spot) return [atPoint(spot[0], spot[1])];
  // 'bass fishing in texas' is about Texas, and only you know where 'my house' is
  text = text.replace(/\b(?:bass|trout|salmon|shark|tuna|marlin|carp|pike|catfish|walleye|cod|crab|fly|fish)\s+fishing\b/gi, 'fishing');
  const key = norm(text); if (!key || /\b(?:my|our|grand(?:ma|pa|dad|mother|father)s?|nanas?)\b/.test(key)) return [];
  const best = new Map();   // place number -> { score, kind }
  const keep = (i, score, kind) => { const old = best.get(i); if (!old || score > old.score) best.set(i, { score, kind }); };
  const isWater = (i, kind) => i >= M.towns && (M.type[i] === ({ ocean: 'sea', harbour: 'bay', jungle: 'river' }[kind] || kind) || (M.more[i - M.towns] || {}).kind === kind);
  const addAll = (got, plus, kind, area) => {
    for (const [i, s] of got) {
      if (area && !inArea(i, area)) continue;
      keep(i, s + M.fame[i] * FAME + plus + (kind && isWater(i, kind) ? 14 : 0), kind);
    }
  };

  // Only a water word, like 'lake' or 'deep sea': show the famous ones
  const w = waterWord(key);
  if (w.kind && !key.replace(w.word, '').replace(/\b(?:the|a|an|some|big|fish|fishing|place|spot|to|go)\b/g, '').trim()) return bestIn(null, w.kind, 0, n).map(([i]) => toFound(i, w.kind));

  // 1. just what they typed
  const whole = lookup(key, false);
    // A water word inside a real name ('Miami Beach') is a hint for a town, but our own list knows best.
  for (const [i, s] of whole) keep(i, s + M.fame[i] * FAME + (w.kind && isWater(i, w.kind) ? 14 : 0), i >= M.towns && M.more[i - M.towns]?.kind ? null : w.kind);
  const direct = [...whole.values()].some((s) => s >= 80);

  // 2. 'something, somewhere' or 'something in somewhere' or 'something somewhere'
  const splits = [], parts = text.toLowerCase().split(/\s*[,;]\s*|\s+(?:in|near|at|off|by|around|outside|from|inside)\s+/).map(norm).filter(Boolean);
  if (parts.length > 1) { splits.push([parts.slice(0, -1).join(' '), parts[parts.length - 1], 1]); if (parts.length > 2) splits.push([parts[0], parts[1], 1], [parts[0], parts.slice(1).join(' '), 1]); }
  const words = key.replace(/ (?:in|near|at|off)(?= )/g, '').split(' ');
  for (let k = Math.max(1, words.length - 4); k < words.length; k++) splits.push([words.slice(0, k).join(' '), words.slice(k).join(' '), 0]);
  for (let k = 1; k < Math.min(4, words.length); k++) splits.push([words.slice(k).join(' '), words.slice(0, k).join(' '), -1]);   // 'egypt nile river'
  let made = null, usedArea = null, areaHit = false;
  for (const [head, tail, sureSplit] of splits) {
    if (direct && sureSplit <= 0) continue;   // 'Virginia Beach' is a real name, not a beach in Virginia
    // 'danube vienna': do we know a town called that beside a river or lake called this?
    if (sureSplit >= 0 && tail.length > 2) {
      const hk = waterWord(head), wet = core(head) || hk.left;
      for (const [i, s] of lookup(tail, false)) {
        if (s < 80 || i >= M.towns) continue;
        const g = M.groups[M.group[i]], river = M.river[i] && core(norm(g[7].split('|')[M.river[i] - 1])) === wet, lake = M.lake[i] && core(norm(g[8].split('|')[M.lake[i] - 1])) === wet;
        if (wet && (river || lake)) { areaHit = true; keep(i, 130 + M.fame[i] * FAME, river && hk.kind !== 'lake' ? 'river' : 'lake'); }
      }
    }
    const hw = waterWord(head), area = M.areas.get(tidy(tail)) || M.areas.get(tail);
    if (area && !(area.code && head.length < 3)) {
      if (!hw.left) {
        usedArea = area; addAll(lookup(tidy(tail) || tail, false), 30, hw.kind, null);
        if (hw.kind) for (const [i, s] of bestIn(area, hw.kind, 76)) keep(i, s, hw.kind);
        continue;
      }
      let got = lookup(head), near = new Map([...got].filter(([i]) => inArea(i, area)));
      if (!near.size) { got = lookup(head, 'yes'); near = new Map([...got].filter(([i]) => inArea(i, area))); }   // 'sidney, australia'
      if (near.size) areaHit = true; addAll(near, 34 - (sureSplit < 0 ? 6 : 0), hw.kind, null);
      let good = [...near.values()].some((s) => s >= 74) || [...near.keys()].some((i) => near.get(i) >= 50 && (!hw.kind || i >= M.towns));
      if (hw.kind || hw.left !== head) {
        const short = new Map([...lookup(hw.left)].filter(([i]) => inArea(i, area)));
        if (short.size) areaHit = true; addAll(short, 22, hw.kind, null);
        // 'Smith Lake, Alabama' should be a lake, even when the only Smith we know there is a town
        if (!hw.kind && [...short.values()].some((s) => s >= 74)) good = true;
        if (hw.kind && [...short].some(([i, s]) => s >= 80 && (isWater(i, hw.kind) || (i < M.towns && s >= 90)))) good = true;
      }
      if (!good && sureSplit >= 0 && !(direct && !sureSplit) && (!made || sureSplit > made.sureSplit) && (sureSplit || hw.kind || head.length > 3)) made = { head, area, kind: hw.kind, sureSplit };
    } else if (sureSplit || hw.kind) {
      if (!hw.left) { addAll(lookup(tidy(tail) || tail), sureSplit > 0 ? 20 : -8, hw.kind, null); continue; }   // 'beach' + 'rio'
      if (sureSplit > 0) {   // 'central park, nyc': look for the first part close to the second
        const by = [...lookup(tidy(tail) || tail)].sort((a, b) => b[1] + M.fame[b[0]] * FAME - a[1] - M.fame[a[0]] * FAME)[0];
        if (by) {
          const [p] = by, tailPlaceIsGood = by[1] >= 60;
          for (const [i, s] of lookup(head)) if (Math.abs(M.lat[i] - M.lat[p]) < 1.5 && Math.abs(M.lon[i] - M.lon[p]) < 2) keep(i, s + M.fame[i] * FAME + 34, hw.kind);
          if (tailPlaceIsGood) addAll(new Map([by]), hw.kind ? 4 : -14, hw.kind, null);
        }
      }
    }
  }

  const bare = w.left ? lookup(w.left, false) : new Map();
  // 3. without the water words and little words, and allowing typos
  if (w.left && w.left !== key) addAll(lookup(w.left, !direct && !usedArea), direct ? -24 : -8, w.kind, null);
  if (!direct && best.size < 40) addAll(lookup(key), 0, w.kind, null);

  let out = [...best].sort((a, b) => b[1].score - a[1].score || a[0] - b[0]);
  // Is it really called that? 'boise river' is, but for 'miller pond' a town called Miller far away won't do.
  const solid = (i, left, kind) => { const c = norm(M.names[i]); if (isWater(i, kind) && key.length > 6 && slips(spell(key), spell(c), 2) <= 2) return true;   // 'caribean sea'
    if (SMALL_WATER.has(w.word)) return c === key;
    return (c === left || core(c) === left || spell(c) === spell(left)) && (M.fame[i] >= 50 || isWater(i, kind)); };
  // Leave out weak guesses when there is a strong one.
  if (out.length) { const top = out[0][1].score; out = out.filter(([, v]) => v.score > top - 62 && v.score > 58); }
  const found = [], seen = new Set();
  if (made && !(areaHit && !made.sureSplit)) { const g = guess(made.head, made.area, made.kind); if (g) { found.push(g); seen.add(norm(g.name + g.where)); } }
  for (const [i, v] of out) {
    if (found.length >= n) break;
    if (i < M.towns ? RUDE.has(norm(M.names[i])) : isRude(M.names[i])) continue;
    const f = toFound(i, v.kind), id = norm(f.name + ' ' + f.where); if (seen.has(id)) continue;
    seen.add(id); found.push(f);
  }
  // 'Unicorn Lake' or 'the moon' are for dreamPlace, unless there is a well known real place called that.
  const realName = [...whole.values()].some((s) => s >= 90) && key.split(' ').some(plainWord);
  if (!usedArea && !made && !areaHit && !realName && dreamWords(key) && !out.some(([i]) => M.fame[i] >= 50 && Math.max(whole.get(i) || 0, bare.get(i) || 0) >= 80)) return [];
  // A little pond nobody put on the map, and they didn't say where it is
  if (w.kind && w.left && !dreamWords(key) && !isRude(text) && (!found.length || (!made && !direct && !parts[1] && !areaHit && !out.slice(0, 3).some(([i]) => solid(i, w.left, w.kind))))) {
    const g = guess(text, M.areas.get('usa'), w.kind); if (g) found.unshift({ ...g, where: 'A secret spot' });
  }
  return found.slice(0, n);
}

// ---------- which waters are there? ----------
const WET_TROPICS = (c) => c >= 1 && c <= 2, COLD = (c) => c >= 18 && c <= 31, ICY = (c) => c === 30 || c === 31;
const COAST_KINDS = ['beach', 'harbour', 'rocky', 'reef', 'flats', 'fjord', 'ocean', 'deep'];
// Shallow seas with no deep dark water: North Sea and Baltic, Persian Gulf, Hudson Bay, Yellow Sea
const shallow = (lat, lon) => (lat > 51 && lat < 66 && lon > -2 && lon < 31 && !(lat > 58 && lon < 8)) || (lat > 23.5 && lat < 31 && lon > 47 && lon < 56) || (lat > 51 && lat < 65 && lon > -95 && lon < -76) || (lat > 32 && lat < 41 && lon > 117 && lon < 126);
const fjordland = (lat, lon) => (lat > 58 && lon > 4 && lon < 31) || (lat > 59 && lon > -56 && lon < -13) || (lat > 47.8 && lon < -121.5 && lon > -154) || (lat < -41 && lon < -71 && lon > -76) || (lat < -43.8 && lon > 165 && lon < 169) || (lat > 60 && lon > -95 && lon < -60);

// Towns beside one of these are lake towns, whatever little river runs through them.
const GREAT = /^(Lake (Michigan|Superior|Huron|Erie|Ontario|Champlain|Tahoe|Geneva|Zurich|Lucerne|Constance|Como|Garda|Maggiore|Balaton|Titicaca|Baikal|Taupo|Victoria|Tanganyika|Malawi|Okeechobee|Pontchartrain)|Great Salt Lake)$/;
const JUNGLES = new Set('Brazil Peru Colombia Ecuador Venezuela Guyana Suriname Bolivia Indonesia Malaysia Gabon Congo Cameroon Panama Thailand Laos'.split(' ').concat('DR Congo', 'Papua New Guinea', 'Costa Rica'));

// Every kind of water that makes sense there. The one they asked for (found.kind) comes first.
export function kindsFor(found) {
  const list = waters(found);
  if (found.type === 'guess' && waterRe.test(norm(found.name))) return found.kind === 'lake' && list.includes('ice') ? ['lake', 'ice'] : [found.kind];
  return list.includes(found.kind) ? [found.kind, ...list.filter((k) => k !== found.kind)] : list;
}
function waters(found) {
  const f = found.facts || {}, { lat, lon, type } = found, known = f.known, c = f.climate, list = [];
  const seaCold = waterTemp(lat, lon, 'rocky'), polar = (lat > 67 && seaCold < 5) || lat < -60, seaTemp = waterTemp(lat, lon, 'reef'), add = (...k) => { for (const x of k) if (!list.includes(x)) list.push(x); };
  if (known) add(known.kind);
  if (lat > 85) return ['ice'];
  const coral = seaTemp >= 23 && (f.reef || type === 'reef');
  if (type === 'sea' || type === 'reef' || (type === 'bay' && f.sea === 0 && f.climate === 32)) {
    if (polar) add('ice'); if (type === 'reef') add('reef');
    add('ocean'); if (type === 'reef' && seaTemp >= 24) add('flats'); if (coral || (seaTemp >= 25 && type === 'sea')) add('reef'); if (!shallow(lat, lon)) add('deep');
    if (known && known.kind !== 'ocean' && known.kind !== 'deep') add('harbour', 'beach');
    return list;
  }
  if (type === 'lake') { add('lake'); if (COLD(c) && lat > 40) add('ice'); if (!known || !COAST_KINDS.includes(known.kind)) return list; }
  if (type === 'river') { if (!known) add(WET_TROPICS(c) && f.elev < 500 ? 'jungle' : 'river'); add('river'); if (WET_TROPICS(c)) add('jungle'); if (!known || !COAST_KINDS.includes(known.kind)) return list; }

  const coastal = f.sea <= 2 || (type === 'town' && f.fame >= 60 && f.sea <= 5 && f.elev < 120) || f.coast !== undefined || ['beach', 'bay'].includes(type) || (type === 'island' && f.sea <= 5) || (known && COAST_KINDS.includes(known.kind)) || (known && known.kind === 'ice' && f.sea <= 5);
  if (coastal) {
    const steep = f.hills > .42, big = f.fame >= 52 && type === 'town';
    if (polar || (ICY(c) && lat > 60 && seaCold < 7)) add('ice');
    if (f.hills > .5 && fjordland(lat, lon)) add('fjord');
    if (coral && (type === 'island' || (type === 'town' && !big && seaTemp >= 26))) add('reef');
    if (c === 30) { add('ocean', 'deep'); return list; }
    if (f.river && f.sea > 2 && type === 'town') add('river');   // a big river city, with the sea a short drive away
    if (big) add('harbour', 'beach'); else if (steep || (lat > 54 && !polar)) add('rocky', 'harbour', 'beach'); else add('beach', 'harbour');
    add('rocky'); if (coral) add('reef'); if (seaTemp >= 25 && !steep) add('flats');
    add('ocean'); if (!shallow(lat, lon)) add('deep');
  }
  if (c === 30) { add('ice'); return list; }
  if (type === 'country' && JUNGLES.has(found.name)) add('jungle');
  const wild = f.fame < 55 || type !== 'town';
  if (WET_TROPICS(c) && wild && f.elev < 700) add('jungle');
  if (dryLand(f, found) && type === 'town') add('lake', 'river'); else if (f.lake && (!f.river || GREAT.test(f.lake))) add('lake', 'river'); else add('river', 'lake');
  if (COLD(c) && lat > 40 && (!coastal || type === 'country' || type === 'state')) add('ice');
  return list;
}

// ---------- making the place ----------
const DRY = (c) => c === 7 || c === 8, STEPPE = (c) => c === 5 || c === 6;
function landFor(kind, lat, lon, f, seed) {
  const c = f.climate, high = f.hills || 0, elev = f.elev || 0, a = Math.abs(lat), africa = lon > -20 && lon < 52 && lat < 20, eastAsia = lon > 100 && lon < 146 && lat > 20 && lat < 37;
  if (kind === 'ocean' || kind === 'deep') return 'none';
  if (kind === 'jungle') return 'jungle';
  if (c === 30 || (kind === 'ice' && (a > 66 || lat < -56))) return 'snow';
  if (c === 32) return a < 28 ? 'palms' : a > 60 ? 'tundra' : 'broadleaf';
  if (f.fame >= 53 && f.city && ['river', 'harbour'].includes(kind)) return 'town';
  if (c === 31) return a < 50 && elev > 1800 ? 'alpine' : 'tundra';
  if (elev > 1400 && high > .75 && a > 25 && !DRY(c)) return 'alpine';
  if (DRY(c)) return 'desert';
  const shore = !(KIND_INFO[kind].fresh || kind === 'ice');
  if (c === 9 && lat > 24 && lat < 29.3 && lon < -79 && lon > -84) return 'palms';   // Florida
  if ((kind === 'reef' || kind === 'flats') && a < 28) return 'palms';
  if (STEPPE(c)) return shore && a < 34.6 ? 'palms' : africa || (lat < -10 && lon > 110) ? 'savanna' : lon < -30 && lat > 30 ? (elev > 1000 || high > .5 ? 'pines' : 'broadleaf') : c === 5 ? 'desert' : lon > 45 && lat > 40 ? 'moor' : 'broadleaf';
  if (c <= 2) return shore ? 'palms' : 'jungle';
  if (c <= 4) return shore ? 'palms' : africa ? 'savanna' : lat < -10 && lon > 110 ? 'savanna' : seed % 3 ? 'jungle' : 'palms';
  if (c === 12 || c === 13 || c === 14) return shore && a < 35.5 ? 'palms' : 'pines';
  if (c >= 15 && c <= 17) return eastAsia ? 'bamboo' : elev > 1200 ? 'pines' : a < 24 && shore ? 'palms' : 'broadleaf';
  if (c === 9) return eastAsia ? 'bamboo' : shore && a < 31.5 ? 'palms' : a > 30 && a < 36 && seed % 3 === 0 ? 'pines' : 'broadleaf';
  if (c === 10 || c === 11) return (lon > -11 && lon < 0 && lat > 54.8) || (lon > -11 && lon < -8.5 && lat > 51) || (lon > -26 && lon < -5 && lat > 60) ? 'moor' : c === 11 ? 'tundra' : lon < -115 ? 'pines' : 'broadleaf';
  if (c === 20 || c === 21 || c === 24 || c === 28 || c === 29 || c === 25) return 'pines';
  return lat > 45.5 || elev > 900 ? 'pines' : 'broadleaf';
}
function lightFor(lat, f, land, kind, r) {
  const a = Math.abs(lat);
  if (a > 60 && r < .3) return 'aurora';
  let bag = 'morning noon golden sunset golden morning noon sunset overcast';
  if (land === 'moor' || f.climate === 10 || f.climate === 11) bag = 'overcast misty morning golden overcast morning noon sunset';
  else if (land === 'bamboo' || land === 'jungle') bag = 'misty morning noon golden overcast morning sunset';
  else if (land === 'desert' || land === 'savanna') bag = 'golden noon sunset golden morning sunset noon';
  else if (a < 27 && !KIND_INFO[kind].fresh) bag = 'noon noon morning golden sunset sunset noon';
  else if (land === 'snow') bag = 'noon morning overcast sunset golden';
  if (kind === 'deep') bag += ' night night overcast';
  bag = bag.split(' ');
  return bag[Math.floor(r * 997) % bag.length];
}
function waterColour(kind, lat, f, land, temp, r) {
  const warm = temp >= 24, elev = f.elev || 0;
  switch (kind) {
    case 'lake': return land === 'alpine' ? (r < .5 ? 'turquoise' : 'clear') : land === 'jungle' ? 'green' : land === 'moor' ? (r < .6 ? 'black' : 'tea') : land === 'pines' ? (r < .5 ? 'clear' : r < .8 ? 'blue' : 'tea') : elev > 1200 ? 'blue' : warm ? (r < .7 ? 'green' : 'muddy') : r < .6 ? 'green' : 'blue';
    case 'river': return land === 'alpine' ? (r < .4 ? 'milky' : r < .7 ? 'turquoise' : 'clear') : land === 'pines' || land === 'tundra' ? 'clear' : land === 'moor' ? 'tea' : warm || DRY(f.climate) ? (r < .55 ? 'muddy' : 'green') : r < .75 ? 'green' : f.hills > .3 ? 'clear' : 'muddy';
    case 'jungle': return r < .45 ? 'tea' : r < .8 ? 'muddy' : 'black';
    case 'reef': case 'flats': return 'turquoise';
    case 'beach': return warm && f.reef ? 'turquoise' : temp >= 20 ? 'blue' : 'green';
    case 'harbour': return temp >= 26 && f.reef ? 'turquoise' : r < .6 ? 'green' : 'blue';
    case 'rocky': return temp >= 24 && f.reef ? 'turquoise' : r < .5 ? 'blue' : 'green';
    case 'fjord': return r < .6 ? 'green' : 'blue';
    case 'ice': return r < .5 ? 'blue' : 'black';
    case 'deep': return 'black';
    default: return 'blue';
  }
}
// Cities with something famous by the water. Only things that are really there.
const CITY_MARKS = { 'paris france': 'bridge', 'london uk': 'bridge', 'budapest hungary': 'bridge', 'prague czechia': 'bridge', 'porto portugal': 'bridge', 'lisbon portugal': 'bridge', 'san francisco usa': 'bridge', 'istanbul turkey': 'bridge',
  'sydney australia': 'bridge', 'florence italy': 'bridge', 'rome italy': 'bridge', 'newcastle upon tyne uk': 'bridge', 'portland usa': 'bridge', 'pittsburgh usa': 'bridge', 'cairo egypt': 'pyramid', 'giza egypt': 'pyramid', 'al jizah egypt': 'pyramid',
  'rio de janeiro brazil': 'sugarloaf', 'cape town south africa': 'lighthouse', 'guilin china': 'karst', 'yangshuo china': 'karst', 'krabi thailand': 'karst', 'ao nang thailand': 'karst', 'ha long vietnam': 'karst', 'athens greece': 'temple', 'agrigento italy': 'temple',
  'kyoto japan': 'torii', 'nagasaki japan': 'bridge', 'hatsukaichi japan': 'torii', 'fujiyoshida japan': 'fuji', 'fujinomiya japan': 'fuji', 'fuji japan': 'fuji', 'numazu japan': 'fuji', 'shizuoka japan': 'fuji', 'naples italy': 'volcano', 'catania italy': 'volcano', 'kagoshima japan': 'volcano',
  'antigua guatemala guatemala': 'volcano', 'pucon chile': 'volcano', 'edinburgh uk': 'castle', 'conwy uk': 'castle', 'caernarfon uk': 'castle', 'inverness uk': 'castle', 'osaka japan': 'castle', 'himeji japan': 'castle', 'bratislava slovakia': 'castle', 'heidelberg germany': 'castle', 'salzburg austria': 'castle',
  'miami usa': 'skyline', 'panama city panama': 'skyline', 'honolulu usa': 'skyline', 'doha qatar': 'skyline', 'frankfurt germany': 'skyline',
  'santa monica usa': 'ferriswheel', 'cape canaveral usa': 'rocket', 'titusville usa': 'rocket', 'cocoa beach usa': 'rocket', 'kourou france': 'rocket', 'baykonur kazakhstan': 'rocket', 'niagara falls canada': 'waterfall', 'niagara falls usa': 'waterfall', 'moab usa': 'redrocks',
  'page usa': 'redrocks', 'sedona usa': 'redrocks', 'ilulissat greenland': 'iceberg', 'hangzhou china': 'pagoda', 'yangzhou china': 'pagoda', 'yangon myanmar': 'pagoda', 'hanoi vietnam': 'pagoda', 'morondava madagascar': 'baobab', 'alexandria egypt': 'lighthouse', 'st augustine usa': 'lighthouse', 'hilton head island usa': 'lighthouse' };
// Countries where even a middling big city has tall towers
const TALL = new Set(['USA', 'Canada', 'Australia', 'China', 'Japan', 'South Korea', 'Singapore', 'Hong Kong', 'United Arab Emirates', 'Qatar', 'Malaysia']);
function markFor(found, kind, land, r) {
  const f = found.facts, { lat, lon } = found, country = f.country, lakeish = kind === 'lake' || kind === 'ice';
  const m = (found.type === 'town' || found.type === 'point') && f.fame > 20 ? CITY_MARKS[norm((f.town || found.name) + ' ' + country)] : null;
  if (m && kind !== 'deep' && kind !== 'ocean' && !(m === 'bridge' && kind === 'lake')) return m;
  if (found.type === 'town' && f.fame >= (TALL.has(country) ? 58 : 67) && ['harbour', 'river', 'beach', 'lake'].includes(kind)) return 'skyline';
  if (country === 'Thailand' && ['river', 'beach', 'reef', 'harbour'].includes(kind)) return 'longtail';
  if (country === 'Netherlands' && ['river', 'lake'].includes(kind) && r < .7) return 'windmill';
  if ((country === 'Cambodia' || country === 'Brunei') && ['river', 'lake'].includes(kind)) return 'stilthouses';
  if (['Maldives', 'Tuvalu', 'Marshall Islands', 'Kiribati'].includes(country) && !KIND_INFO[kind].fresh && kind !== 'deep') return 'palmisland';
  if ((country === 'Greenland' && kind !== 'lake' && kind !== 'river') || (lat < -62 && kind === 'ice') || (lat < -62 && kind === 'ocean')) return 'iceberg';
  if (country === 'USA' && ['river', 'lake'].includes(kind) && lat < 33 && lon > -94.5 && f.hills < .15 && land !== 'town') return 'cypress';
  if (['Finland', 'Sweden', 'Norway', 'Canada'].includes(country) && lakeish && land === 'pines' && r < .6) return 'cabin';
  if (country === 'USA' && lakeish && land === 'pines' && lat > 43 && lon > -98 && r < .5) return 'cabin';
  if (country === 'USA' && kind === 'lake' && land === 'broadleaf' && f.climate >= 18 && f.climate <= 19 && f.hills < .3 && f.fame < 45 && lon > -98 && r < .35) return 'redbarn';
  return null;
}

const AT = { river: 'River near', lake: 'Lake near', jungle: 'Jungle river near', beach: 'Beach at', harbour: 'Harbor at', rocky: 'Rocky shore near', reef: 'Reef near', flats: 'Flats near', fjord: 'Fjord near', ice: 'Ice fishing near', ocean: 'Ocean off', deep: 'Deep sea off' };
const IN = { river: 'River in', lake: 'Lake in', jungle: 'Jungle river in', beach: 'Beach in', harbour: 'Harbor in', rocky: 'Rocky shore in', reef: 'Reef in', flats: 'Flats in', fjord: 'Fjord in', ice: 'Ice fishing in', ocean: 'Ocean off', deep: 'Deep sea off' };
const LAKEY = /\b(lake|lac|lago|loch|lough|llyn|reservoir|pond|sea|laguna|dam|water|mere|see|tarn)\b|(järvi|sjön|vatn|see|meer)$/i, RIVERY = /\b(river|creek|fork|brook|rio|río|canal|stream|bayou|kill|run)\b/i;
// A pool in the hot deserts of Africa and Arabia is called an oasis
const dryLand = (f, { lon }) => f.climate === 7 && !f.river && !f.lake && f.sea > 2 && lon > -18 && lon < 62;
function nameFor(found, kind) {
  const { name, type, facts: f } = found, fits = (s) => [...s].length <= 40;
  if (type === 'guess') {
    if (kind === found.kind) return waterRe.test(norm(name)) ? name : fits(name) ? name : 'Secret Spot';
    return fits(AT[kind] + ' ' + name) ? AT[kind] + ' ' + name : name;
  }
  if (type === 'wild') return { river: 'Wild River', lake: 'Wild Lake', jungle: 'Wild Jungle River', ice: 'Frozen Wilds' }[kind] || 'Wild ' + KIND_INFO[kind].label;
  if (type === 'town' || type === 'point') {
    const town = f.town || name;
    if ((kind === 'river' || kind === 'jungle') && f.river) for (const s of [f.river + (!RIVERY.test(f.river) && (norm(town).includes(norm(f.river)) || ['USA', 'Canada', 'Australia', 'New Zealand', 'South Africa'].includes(f.country)) ? ' River' : '') + ' at ' + town, f.river + (RIVERY.test(f.river) ? '' : ' River')]) if (fits(s)) return s;
    if (kind === 'lake' && f.lake) for (const s of [f.lake + ' near ' + town, f.lake]) if (fits(s)) return s;
    if (kind === 'beach' && /\b(beach|playa|praia|plage)\b/i.test(town)) return town;
    if (kind === 'harbour' && /\b(harbou?r|port|porto|puerto)\b/i.test(town)) return town;
    const s = (kind === 'lake' && dryLand(f, found) ? 'Oasis near' : AT[kind]) + ' ' + town; return fits(s) ? s : town;
  }
  if ((f.known && kind === f.known.kind) || (type === 'lake' && kind === 'lake') || (type === 'river' && (kind === 'river' || kind === 'jungle')) || (type === 'sea' && kind !== 'deep' && kind !== 'reef') || (type === 'reef' && kind === 'reef') || (type === 'bay' && kind !== 'lake' && kind !== 'river' && kind !== 'deep')) return name;
  if (kind === 'ice' && (type === 'lake' || type === 'sea')) return fits(name + ' on the ice') ? name + ' on the ice' : name;
  if (type === 'sea' || type === 'reef' || type === 'bay') { const s = { deep: /sea|ocean|gulf|bay\b/i.test(name) ? 'Deep ' : 'Deep sea off ', reef: 'Reef in ', harbour: 'Harbor by ', beach: 'Beach by ', flats: 'Flats by ', ocean: 'Ocean near ' }[kind]; return s && fits(s + name) ? s + name : name; }
  const s = (type === 'mountain' || type === 'spot' || type === 'park' || type === 'beach' ? AT[kind].replace(' at', ' near') : IN[kind]) + ' ' + name;
  return fits(s) ? s : name;
}

// One friendly sentence. Nothing here may claim something we don't know.
const BLURBS = {
  lake: ['Calm water, a little boat dock and plenty of time. Watch that bobber!', 'Some of the best fishing stories start at a lake like this.', 'Look for lily pads and shady spots. Fish love to hide there.', 'Sit still, keep quiet, and see who comes to visit.'],
  river: ['Cast upstream and let your candy drift down to the fish.', 'Fish rest behind rocks and bends where the water slows down.', 'The river keeps moving, and so do the fish!', 'Listen to the water, then drop your candy in the slow part.'],
  jungle: ['Warm brown water, tall trees and strong fish. Hold on tight!', 'Birds are calling, and something big is moving under the roots.', 'Cast close to the sunken trees. That is where the hunters wait.'],
  beach: ['Take off your shoes and cast out past the waves.', 'Fish follow the waves in to look for snacks in the sand.', 'Sand between your toes and a long cast. What will it be?'],
  rocky: ['Waves splash on the rocks, and fish hide in every crack.', 'Careful with your line here. The rocks like to grab it!', 'Seaweed, splashes and strong fish close to the shore.'],
  harbour: ['Boats bob up and down, and fish hang around the posts.', 'Drop your candy right beside the wall. Surprises live there!', 'A good place for a first sea fish. Mind the seagulls!'],
  reef: ['Bright fish everywhere! Look down before you cast.', 'A coral reef is like a busy city for fish.', 'Warm, clear water with colors in every corner.'],
  flats: ['The water is only knee deep, so walk softly and look for shadows.', 'Sneaky fish come here to dig up snacks. Shhh!', 'So shallow that you can see a fish’s tail stick out!'],
  fjord: ['Steep mountains, still water, and a very deep drop below you.', 'Cold, salty and deep. Big fish can live right by the shore here.', 'The mountains go down under the water as far as they go up.'],
  ice: ['Brrr! Put on your warmest hat and drop your line in the icy water.', 'It is freezing out here, but the fish don’t mind one bit.', 'Hot chocolate in one hand, fishing rod in the other.'],
  ocean: ['Blue water in every direction. The big, fast fish live out here.', 'Keep an eye out for birds. They know where the fish are!', 'Hold on to your hat, and hold on to your rod!'],
  deep: ['Far down there it is dark and cold, and some fish make their own light.', 'Let out lots and lots of line. It is a long way down!', 'Nobody knows everything that lives in the deep sea.'],
};
const slug = (s) => norm(s).replace(/ /g, '_').slice(0, 20).replace(/_+$/, '') || 'spot';
const pickBy = (list, seed) => list[seed % list.length];

export function makePlace(found, { kind } = {}) {
  let f = found; const kinds = kindsFor(found);
  if (!kinds.includes(kind)) kind = kinds.includes(found.kind) ? found.kind : kinds[0];
  const known = found.facts.known, mine = known && known.kind === kind, same = mine || (known && known.kind === 'lake' && kind === 'ice');
  // The sea side of a whole country is at one of its seaside towns.
  if (found.facts.coast !== undefined && !mine && COAST_KINDS.includes(kind) && found.facts.sea > 2 && M) {
    const t = toFound(found.facts.coast); f = { ...found, lat: t.lat, lon: t.lon, facts: { ...t.facts, fame: 30, country: found.facts.country, coast: found.facts.coast, known } };
  }
  const { lat, lon } = f, facts = f.facts, seed = hash(norm(found.name) + '|' + norm(found.where) + '|' + kind + (['point', 'sea', 'wild'].includes(found.type) ? lat + ',' + lon : ''));
  const r = (seed % 9973) / 9973, r2 = ((seed >>> 8) % 9973) / 9973, r3 = ((seed >>> 16) % 997) / 997;
  const frozenLake = kind === 'ice' && lat < 85 && facts.climate !== 30 && (found.type === 'lake' || (['country', 'state'].includes(found.type) && !(known && known.kind === 'ice') && facts.climate !== 31) || !(facts.sea <= 2 || facts.coast !== undefined || (known && known.kind === 'ice')));
  const salt = !KIND_INFO[kind].fresh && !frozenLake;
  const temp = waterTemp(lat, lon, kind, facts.elev, frozenLake), land = (known && known.land && kind !== 'ocean' && kind !== 'deep' && known.land) || landFor(kind, lat, lon, facts, seed);
  let hills = clamp(facts.hills || 0, 0, 1);
  if (kind === 'fjord') hills = Math.max(hills, .7); if (land === 'alpine') hills = Math.max(hills, .75);
  if (kind === 'ocean' || kind === 'deep') hills = mine ? Math.min(hills, .5) : 0;
  const name = nameFor(found, kind);
  const high = facts.elev > 1500 && KIND_INFO[kind].fresh && !(seed % 3) ? 'This water is about ' + Math.round(facts.elev / 100) * 100 + ' meters up. Take deep breaths and cast!' : null;
  return cleanPlace({
    id: ('my_' + slug(name) + '_' + kind + '_' + seed.toString(36)).slice(0, 40), name,
    where: found.type === 'country' && kind !== (known || {}).kind ? '' + found.where : found.where, lat, lon, kind,
    regions: regionsAt(lat, lon, salt), temp, land, hills: Math.round(hills * 100) / 100,
    light: (known && known.light) || lightFor(lat, facts, land, kind, r2), water: (mine && known.water) || waterColour(kind, lat, facts, land, temp, r),
    landmark: known ? (known.lm && kind !== 'deep' && (mine || !['spot', 'country', 'state', 'sea'].includes(found.type)) ? known.lm : null) : markFor(f, kind, land, r3),
    fish: (same && known.fish) || [], seed, blurb: (same && known.say) || high || pickBy(BLURBS[kind], seed >>> 5),
  });
}

// ---------- made-up places ----------
// Words that tell us what a made-up place should look like.
const DREAMS = [
  ['space', 'space moon mars planet planets star stars galaxy galaxies saturn jupiter pluto venus mercury neptune uranus rocket alien aliens gotham ufo asteroid comet universe astronaut spaceship cosmos solar tatooine nebula'],
  ['candy', 'candy candyland chocolate sugar lollipop gummy cake cookie cookies cupcake donut doughnut marshmallow sweets sweet syrup jelly bubblegum gumdrop caramel gingerbread wonka pie pancake pancakes waffle pudding frosting sprinkles taffy pizza soda'],
  ['fire', 'fire lava volcano hot flame flames burning magma dragon dragons inferno nether hades mordor phoenix ember'],
  ['ice', 'ice frozen snow snowy frost frosty winter arendelle blizzard icicle penguin penguins narnia santa christmas igloo snowman cold polar yeti hoth'],
  ['jungle', 'jungle dinosaur dinosaurs dino jurassic trex rainforest monkey monkeys gorilla kong tarzan tiger prehistoric swamp shrek wild safari treehouse ewok endor pandora'],
  ['cloud', 'cloud clouds sky heaven heavens floating flying air balloon balloons wind angel bird birds olympus skyland skylands'],
  ['spooky', 'spooky ghost ghosts haunted halloween witch witches vampire vampires zombie zombies monster monsters graveyard skeleton skeletons dark scary creepy nightmare werewolf pumpkin mummy bat bats'],
  ['gold', 'gold golden treasure pirate pirates neverland jewel jewels diamond diamonds rich money coin coins crown king kings queen royal cave aladdin genie'],
  ['undersea', 'undersea underwater atlantis mermaid mermaids bikini ocean sea bathtub bath bathroom sink toilet aquarium fishbowl bowl pool swimming nemo ariel ursula submarine bubble bubbles puddle water fishtank tank'],
  ['magic', 'hogwarts wizard wizards magic magical unicorn unicorns fairy fairies fairyland rainbow rainbows oz wonderland narnia hogsmeade castle princess elf elves enchanted hobbit hobbiton shire rivendell wakanda hyrule mushroom kingdom pokemon minecraft roblox dream dreams dreamland imagination'],
];
const DREAM_WORD = new Map(); for (const [mood, words] of DREAMS) for (const w of words.split(' ')) if (!DREAM_WORD.has(w)) DREAM_WORD.set(w, mood);
const WEAK = new Set('kings queens water sea ocean sun cold hot wild way ice cream king wind sky dark earth air bird star bottom black hole upside middle cave snow golden gold castle tiger queen swamp rich crown bowl pool stars dragon sweet royal bat pie bath eagle flying swimming money jungle volcano santa sugar angel phoenix treasure pirate pirates diamond diamonds crystal venus shire kong elf rainbow christmas mushroom penguin monkey bikini wizard magic princess pumpkin jewel hades dream heaven olympus'.split(' '));
// Is this clearly a made-up place? 'Unicorn Lake' is. 'Dark Lake' could be real.
const plainWord = (w) => !DREAM_WORD.has(w) && !KIND_OF_WORD[w] && tidy(w) !== '';
const dreamWords = (key) => key.split(' ').some((w) => DREAM_WORD.has(w) && !WEAK.has(w));

const LOOK = {
  space: { where: 'Somewhere in outer space', land: ['snow', 'none', 'desert'], light: ['night'], water: ['black', 'blue'], temp: 5, blurb: ['Three, two, one, cast! Fishing is floaty up here.', 'So many stars! Do fish up here need tiny helmets?'], regions: ['cpac'] },
  candy: { where: 'The Land of Sweets', land: ['palms', 'broadleaf'], light: ['golden', 'morning', 'sunset'], water: ['turquoise', 'milky'], temp: 24, blurb: ['It smells like sugar here. Please don’t lick the rocks!', 'The candy fish feel right at home here.'], regions: ['cpac'] },
  fire: { where: 'Close to the lava', land: ['desert', 'none'], light: ['sunset', 'night'], water: ['black', 'tea'], temp: 30, landmark: 'volcano', blurb: ['Warm toes, warm nose, and a warm glow on the water.', 'The fish here like it toasty.'], regions: ['cpac'] },
  ice: { where: 'The Frozen Lands', land: ['snow'], light: ['aurora', 'morning', 'night'], water: ['blue', 'clear'], temp: 0, landmark: 'iceberg', blurb: ['Everything sparkles. Don’t forget your mittens!', 'Snowflakes, starlight and frosty fish.'], regions: ['arctic'] },
  jungle: { where: 'Deep in the green', land: ['jungle'], light: ['misty', 'morning', 'golden'], water: ['green', 'tea'], temp: 27, blurb: ['The leaves are as big as boats. What was that noise?', 'Giant ferns, giant trees... giant fish?'], regions: ['wpac'] },
  cloud: { where: 'High up in the sky', land: ['none', 'broadleaf'], light: ['golden', 'morning', 'noon'], water: ['clear', 'milky'], temp: 18, blurb: ['Don’t look down! Just cast and enjoy the view.', 'The clouds are soft, and the fish are light as feathers.'], regions: ['cpac'] },
  spooky: { where: 'Where the fog never lifts', land: ['moor', 'pines'], light: ['misty', 'night'], water: ['black', 'green'], temp: 12, blurb: ['Boo! Oh, it was only a fish. Was it a fish?', 'Owls hoot and something goes splash in the dark.'], regions: ['neatl'] },
  gold: { where: 'X marks the spot', land: ['palms'], light: ['golden', 'sunset'], water: ['turquoise', 'green'], temp: 26, blurb: ['Something is glinting down there. Treasure, or a shiny fish?', 'Arrr! Drop your line where the X is.'], regions: ['carib'] },
  undersea: { where: 'Under the waves', land: ['none', 'palms'], light: ['noon', 'morning'], water: ['turquoise', 'blue'], temp: 25, blurb: ['Bubbles everywhere! The fish came to see who you are.', 'Splish, splash. The fish think this place is theirs.'], regions: ['cpac'] },
  magic: { where: 'Only on your map', land: ['broadleaf', 'pines', 'moor'], light: ['golden', 'morning', 'sunset', 'aurora'], water: ['turquoise', 'clear', 'blue'], temp: 18, blurb: ['You made this place up, so you get to fish here first.', 'No map has this place on it, except yours.'], regions: ['neatl'] },
};
// Real fish that suit each mood, to swim with the candy fish.
const DREAM_FISH = { space: ['mola', 'lantern', 'hatchet'], candy: ['clown', 'discus', 'koi'], fire: ['lion', 'garibaldi', 'oscar'], ice: ['char', 'icefish', 'smelt'], jungle: ['arapaima', 'piranha', 'arowana'], cloud: ['flying', 'ray', 'opah'],
  spooky: ['angler', 'viper', 'gulper', 'eel'], gold: ['koi', 'mahi', 'goldenperch', 'garibaldi'], undersea: ['clown', 'tang', 'puffer', 'angel'], magic: ['koi', 'discus', 'arowana'] };

export function dreamPlace(text) {
  text = typeof text === 'string' ? text.slice(0, 90) : '';
  const rude = isRude(text), key = rude ? 'secret spot' : norm(text), score = {};
  for (const w of key.split(' ')) { const m = DREAM_WORD.get(w) || DREAM_WORD.get(w.replace(/s$/, '')); if (m) score[m] = (score[m] || 0) + (WEAK.has(w) ? 1 : 2); }
  for (const [p, m] of [['ice cream', 'candy'], ['black hole', 'space'], ['bikini bottom', 'undersea'], ['el dorado', 'gold'], ['milky way', 'space'], ['middle earth', 'magic'], ['upside down', 'spooky'], ['fire water', 'fire']]) if (key.includes(p)) score[m] = (score[m] || 0) + 4;
  const seed = hash('dream|' + key), top = MOODS.filter((m) => score[m]).sort((a, b) => score[b] - score[a])[0], mood = top || 'magic', L = LOOK[mood];
  const name = rude ? 'Secret Spot' : cleanText(title(text), 40) || 'Secret Spot';
  return cleanPlace({
    id: 'my_dream_' + slug(key) + '_' + seed.toString(36), name, where: L.where, lat: null, lon: null, kind: 'dream', regions: L.regions, temp: L.temp, land: pickBy(L.land, seed), hills: Math.round((.2 + (seed % 71) / 100) * 100) / 100,
    light: pickBy(L.light, seed >>> 3), water: pickBy(L.water, seed >>> 6), landmark: L.landmark || (/castle|hogwarts|princess|king|queen/.test(key) ? 'castle' : null), fish: DREAM_FISH[mood], seed, blurb: pickBy(L.blurb, seed >>> 9), mood,
  });
}
