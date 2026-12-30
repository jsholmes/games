// Every boat you can fish from, and which boats belong at which places.
//
//   BOATS.canoe                      a boat: { id, name, type, line, price, lvl, kinds, where(place) }
//   boatsFor(place)                  the boats that suit a place, best first: [{ id, fit, free, dream, why }]
//   shoreHere(place)                 true when you can stand on a dock, a bank, a beach or the ice there
//   cleanBoats(list)                 makes a list of boats from a save file safe
//
// A place is a record from places.js, or just the id of one of the first ten spots ('dock', 'river'...).
// free means it costs nothing. The rest you buy once with coins (state.js looks after that).
// dream marks the one, two or three fanciest boats here: something to save up for.
// The pictures of the boats are made in boats-small.js, boats-motor.js and boats-world.js. This file is only words and rules.
import { KIND_INFO, MOODS, isSalt } from './places.js';

export const SHORE = 'shore';

// ---------- the first ten spots, told like any other place ----------
const spot = (id, name, kind, lat, lon, regions, temp, land, hills, water) => ({ id, name, where: '', kind, lat, lon, regions, temp, land, hills, water, light: 'morning', seed: 1 });
const CLASSIC = {
  dock: spot('dock', 'Sunny Dock', 'lake', 45, -85, ['namerica'], 20, 'pines', .2, 'green'),
  river: spot('river', 'Mountain River', 'river', 45, -114, ['nwamerica'], 12, 'pines', .8, 'clear'),
  reef: spot('reef', 'Coral Reef', 'reef', 18, -76, ['carib'], 27, 'palms', 0, 'turquoise'),
  flats: spot('flats', 'Mangrove Flats', 'flats', 25.2, -80.9, ['carib'], 27, 'palms', 0, 'green'),
  kelp: spot('kelp', 'Kelp Forest', 'rocky', 36.6, -122, ['nepac'], 14, 'pines', .4, 'green'),
  amazon: spot('amazon', 'Jungle River', 'jungle', -3.1, -60, ['samerica'], 28, 'jungle', 0, 'tea'),
  frosty: spot('frosty', 'Frosty Bay', 'ice', 69, -51, ['arctic'], 0, 'snow', .4, 'blue'),
  trench: spot('trench', 'Deep Trench', 'deep', 12, 143, ['wpac'], 4, 'none', 0, 'black'),
  lagoon: { ...spot('lagoon', 'Candy Lagoon', 'dream', null, null, ['cpac'], 24, 'palms', .3, 'milky'), mood: 'candy' },
  ocean: spot('ocean', 'Open Ocean', 'ocean', 28, -60, ['nwatl'], 24, 'none', 0, 'blue'),
};
const CLASSIC_SHORE = new Set(['dock', 'river', 'amazon', 'frosty', 'lagoon']);
const asPlace = (p) => (typeof p === 'string' ? (Object.hasOwn(CLASSIC, p) ? CLASSIC[p] : null)
  : !p || typeof p !== 'object' ? null : typeof p.kind === 'string' && Object.hasOwn(KIND_INFO, p.kind) ? p : typeof p.id === 'string' && Object.hasOwn(CLASSIC, p.id) ? CLASSIC[p.id] : null);

// ---------- can you stand on land here? ----------
// The scenes roll dice (from the place's seed) to choose between a dock, a bank and a boat. This rolls the very same dice.
// If you change standFor() or a maker in world-fresh.js or world-sea.js, change it here too.
const dice = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const freshDice = (p, salt) => { let h = 2166136261; for (const c of (p.seed ?? 1) + '|' + salt) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const r = dice(h >>> 0); r(); return r; };
const seaDice = (p, n) => dice(Math.imul((p.seed | 0) + 11, 7919) + n * 104729 + 13);
const FEET = {   // on each kind of land: how often you get a dock, boat, cobble, grass, sand, rock, mud, snow
  snow: { dock: .5, boat: 0, cobble: .5, grass: 0, sand: 0, snow: 5 }, tundra: { dock: .3, cobble: 3, grass: 2, sand: .3, rock: 2 }, desert: { cobble: .6, grass: 0, sand: 2.4, rock: 2, dock: 1 },
  savanna: { cobble: .3, grass: 3, boat: 2, sand: 1 }, jungle: { cobble: .3, grass: .8, boat: 2.6, dock: 2.6, sand: .6, mud: 1 }, palms: { sand: 2.5, cobble: .3 },
  moor: { grass: 3, cobble: 2, rock: 2, dock: 1.2, sand: 0 }, alpine: { cobble: 2.6, grass: 2, rock: 1.6 }, town: { dock: 3.5, cobble: 1.5 },
};
function standsInBoat(p, r, still) {
  const w = Object.entries({ dock: still ? 3.4 : .7, boat: still ? 2 : .8, cobble: 1.6, grass: 1.5, sand: .7, rock: 1.1, mud: 0, snow: 0, ...FEET[p.land ?? 'broadleaf'] });
  let t = 0; for (const [, v] of w) t += v; t *= r(); for (const [k, v] of w) { t -= v; if (t <= 0) return k === 'boat'; } return false;
}
export function shoreHere(place) {
  const p = asPlace(place); if (!p) return false;
  if (CLASSIC[p.id] && CLASSIC[p.id].kind === p.kind) return CLASSIC_SHORE.has(p.id);
  switch (p.kind) {
    case 'lake': return !standsInBoat(p, freshDice(p, 'lake'), true);
    case 'river': case 'jungle': {
      const jungle = p.kind === 'jungle', r = freshDice(p, p.kind); r();
      const wild = Math.min(1, Math.max(0, (p.hills ?? .3) * 1.1 + (p.water === 'muddy' ? -.5 : 0) + (r() - .5) * .4));
      return !standsInBoat(p, r, jungle || wild < .25);
    }
    case 'fjord': { const r = seaDice(p, 2); r(); return !(r() < .35); }
    case 'reef': case 'flats': case 'ocean': case 'deep': return false;
    default: return true;   // beach, rocky, harbour, ice and dream places
  }
}

// ---------- where in the world? ----------
// Boxes on the map: [south, north, west, east]
const ZONE = {
  usa: [[24.3, 49.2, -125.5, -66.5], [51, 72, -180, -130]], canada: [[43.2, 84, -141, -52]], alaska: [[51, 72, -180, -130]], pnw: [[42, 62, -170, -122]],
  florida: [[24.3, 30.9, -87.6, -79.8]], swamps: [[25, 30.6, -83.2, -80.2], [28.8, 31, -94.5, -88.8]], gulfcoast: [[24.3, 31, -98, -79.8], [31, 37.5, -81.6, -75]],
  neweng: [[40.4, 53, -74.1, -52]], mexico: [[14.4, 31.8, -117.5, -86.6]], pangas: [[14.4, 31.6, -118, -86.4], [7, 18.5, -92.5, -76.8], [-6, 7, -92.5, -77]],
  westrivers: [[35, 62, -168, -102.5]], patagonia: [[-56, -36, -76, -66]], nz: [[-48, -33.5, 165, 180]], topend: [[-14.6, -11.8, 129.8, 133.6]], aus: [[-45, -9.5, 112, 157]],
  uk: [[49.8, 61, -11, 2]], nordic: [[54.5, 71.5, 4.5, 31.6]], iceland: [[63, 67.2, -25, -13]], northsea: [[50.6, 62, -11, 13], [53.5, 66, 9.5, 30.5]], biscay: [[43, 51, -10, -1]],
  norway: [[57.8, 62.8, 4, 11.9], [62.8, 66.5, 5, 14], [66.5, 71.6, 8, 31.5]], faroe: [[61, 62.6, -8, -6]], svalbard: [[76, 81, 8, 35]], greenland: [[59, 84, -60, -17]],
  venice: [[45.3, 45.6, 12.15, 12.6]], med: [[30.5, 46, -5.6, 36.5]], euro: [[36, 71.5, -10, 45]], lakecomo: [[45.3, 46.7, 6, 11]],
  nile: [[15, 31.6, 29.5, 34.5]], arabia: [[12, 30.6, 47, 61], [11.8, 28.4, 34.4, 44.5]], redsea: [[12, 30, 32.4, 43.6]], swahili: [[-13.5, 12, 38.7, 51.5]], westindia: [[7.5, 24, 66.5, 77.6]], maldives: [[-1, 7.6, 72, 74.2]],
  comoros: [[-13.2, -11, 43, 45.5]], madagascar: [[-26, -11.8, 43, 51]], africa: [[-35, 15, -18, 41]], westafrica: [[4, 21.5, -18, 9.8]], congo: [[-13, 9, 9, 31]], greatlakesafrica: [[-15, 4.5, 28.5, 36]], zambezi: [[-21, -12, 20, 36.8]], safrica: [[-35.5, -26, 16, 33.2]], laketana: [[11.5, 12.4, 36.9, 37.7]],
  thai: [[5.6, 20.4, 97.3, 105.7]], burma: [[9.8, 28, 92.4, 98.9]], malaya: [[1, 7, 99, 104.6]], cambodia: [[10, 14.7, 102.3, 107.6]], andaman: [[6, 14.5, 92, 94.5]], vietnam: [[8.3, 23.3, 104.4, 109.9]], china: [[18, 42, 105, 123]], taiwan: [[21.8, 25.4, 119.9, 122.1]],
  philippines: [[4.6, 21.2, 116.8, 127]], indonesia: [[-11, 5.6, 95, 141]], japan: [[24, 31, 122.8, 132], [31, 46, 129.2, 146]], newguinea: [[-11.5, 0, 131, 156]], himalaya: [[26.5, 36, 72, 97]],
  polynesia: [[-30, 31, -180, -124], [-24, 22, 157, 180]], amazon: [[-14, 11, -76.3, -44], [-20, -14, -66, -44]], brazil: [[-34, 5, -74, -34]], titicaca: [[-17, -14.8, -70.7, -68.3]], andes: [[-23, -8, -79, -65.2]], huanchaco: [[-8.6, -7.5, -79.8, -78.7]], carib: [[10, 27.5, -89, -59]],
};
const BIG_LAKE = /superior|michigan|huron|erie|ontario|champlain|tahoe|okeechobee|great (?:bear|slave|salt)|winnipeg|of the woods|nipigon|athabasca|powell|mead\b|texoma|baikal|ladoga|onega|saimaa|v(?:ä|a)nern|v(?:ä|a)ttern|geneva|constance|bodensee|garda|como|maggiore|balaton|victoria|malawi|tanganyika|nasser|volta|kariba|turkana|albert|nicaragua|titicaca|maracaibo|biwa|wanaka|wakatipu|taupo|te anau|ness\b|lomond|caspian|issyk|chicago|milwaukee|cleveland|toronto/i;
const BIG_RIVER = /mississippi|missouri|ohio|columbia|lawrence|yukon|hudson|tennessee|potomac|delaware|sacramento|amazon|orinoco|paran(?:á|a)|uruguay|magdalena|nile|congo|niger\b|zambezi|danube|rhine|volga|dnipro|elbe|rhone|thames|seine|loire|ebro|vistula|po river|mekong|chao phraya|yangtze|yellow river|pearl river|ganges|brahmaputra|indus|irrawaddy|amur|lena\b|yenisei|murray|daly|fraser|mackenzie|st johns|niagara/i;
const TINY = /\b(?:pond|creek|brook|stream|beck|burn|puddle|bathtub|pool)\b/i;
const NO_MOTORS = /\bbled\b/i;   // Lake Bled only has quiet boats

// Everything the rules below want to know about a place.
function look(p) {
  const text = (p.name || '') + ' | ' + (p.where || ''), { lat, lon, kind } = p, real = typeof lat === 'number' && typeof lon === 'number' && kind !== 'dream';
  const z = (...names) => real && names.some((n) => ZONE[n].some(([s, t, w, e]) => lat >= s && lat <= t && lon >= w && lon <= e));
  const r = (...codes) => codes.some((c) => (p.regions || []).includes(c)), fresh = !!KIND_INFO[kind].fresh, town = p.land === 'town';
  const temp = p.temp ?? 15, hills = p.hills ?? .3, big = kind === 'lake' ? BIG_LAKE.test(text) : kind === 'river' && (BIG_RIVER.test(text) || town), tiny = fresh && !big && TINY.test(p.name || '');
  const wild = p.land === 'tundra' || p.land === 'snow' || (fresh && temp < 11);   // far from anywhere, or very cold
  const fast = kind === 'river' && !big && !tiny && (hills > .35 || p.land === 'alpine' || (p.land === 'tundra' && p.water !== 'tea'));
  const na = r('namerica', 'nwamerica') && (!z('mexico') || /usa/i.test(text)) && real && lat > 24 && lat < 62 + 12 && lon < -50, frozen = kind === 'ice' && !isSalt(p);
  return { p, text, kind, mood: p.mood, z, r, temp, hills, big, tiny, wild, fast, na, town, frozen, polar: real && (lat > 66 || lat < -55), wildSea: real && lat < -45 && (p.regions || [])[0] === 'southern' && (kind === 'ocean' || kind === 'deep'), farOut: kind === 'reef' && /middle of the/i.test(p.name || ''), crocs: fresh && z('aus') && lat > -19, motors: !tiny && !(kind === 'lake' && NO_MOTORS.test(p.name || '')) };
}
// The first country (or sea) that fits, for 'Fishers in Thailand use these'
const LANDS = [['norway', 'Norway'], ['iceland', 'Iceland'], ['faroe', 'the Faroe Islands'], ['svalbard', 'Svalbard'], ['greenland', 'Greenland']];
const landName = (q, list) => { for (const [zone, name] of list) if (q.z(zone)) return name; return null; };
const say = (fit, sure, why) => (sure ? [fit, why] : fit);   // only give the reason when it is really true here

// ---------- made-up places have rules of their own ----------
const MOOD_BOATS = {
  space: { rocketboat: [.97, 'It hovers over moon water'], candyboat: [.5, 'A sweet snack ship for the stars'], rowboat: [.4, 'Row slowly past the planets'] },
  candy: { candyboat: [.97, 'Made of sweets, just like this place'], rowboat: [.5, 'Little and wooden, like a wafer'], paddleboard: [.45, 'Glide over the sugary water'], rocketboat: [.4, 'Zoom over the lollipops'] },
  fire: { jonboat: [.9, 'Metal, so it does not mind warm water'], rocketboat: [.75, 'It hovers above the hot spots'], icetender: [.5, 'Tough, strong and nice and cool'] },
  ice: { icetender: [.95, 'Strong enough to push the ice aside'], rocketboat: [.6, 'It floats right over the snowflakes'], kayak: [.55, 'Slip quietly between the ice'], zodiac: [.5, 'Explorers use these in icy places'] },
  jungle: { dugout: [.95, 'Carved from one giant tree'], canoe: [.6, 'Quiet enough to hear every bird'], jonboat: [.5, 'Its flat bottom slides over roots'], rocketboat: [.4, 'Fast enough to outrun a dinosaur'] },
  cloud: { rocketboat: [.95, 'Made for floating up in the sky'], sailboat: [.7, 'There is lots of wind up here'], rowboat: [.5, 'Row from cloud to cloud'], candyboat: [.45, 'It matches the cotton candy clouds'] },
  spooky: { rowboat: [.95, 'Creak, creak. Perfect in the fog'], canoe: [.6, 'So quiet that no ghost will hear'], jonboat: [.5, 'Low, steady and not one bit scared'], rocketboat: [.4, 'Its lights shine through the fog'] },
  gold: { dhow: [.95, 'Traders carried treasure in these'], rowboat: [.7, 'Row ashore where the X is'], sailboat: [.65, 'Set sail for the treasure'], runabout: [.5, 'It shines like treasure too'] },
  undersea: { outrigger: [.95, 'Steady on the mermaids’ waves'], paddleboard: [.6, 'Look straight down at the fish'], catamaran: [.55, 'Lots of room to watch bubbles'], candyboat: [.45, 'The mermaids love its colors'] },
  magic: { candyboat: [.95, 'It came out of a wizard’s sweet shop'], rowboat: [.7, 'Every fairy tale lake has one'], rocketboat: [.65, 'It hovers, just like magic'], sailboat: [.5, 'Sail away under the rainbow'] },
};

// ---------- the fleet ----------
// The rules: each gets q (see look above) and gives back how well the boat fits, 0 (never) to 1 (perfect),
// and maybe a reason that is only true here: [fit, reason]. usual is the reason to give anywhere else.
const LIST = [
  // small ones
  { id: 'rowboat', name: 'Rowboat', type: 'Clinker wooden rowboat', price: 0, lvl: 1, kinds: ['lake', 'river', 'jungle', 'harbour', 'beach', 'rocky', 'fjord'],
    line: 'You row it facing backwards, so remember to peek over your shoulder!', usual: 'Slow, steady and easy to row',
    fit(q) {
      if (q.kind === 'lake') return /\bbled\b/i.test(q.p.name) ? [.97, 'Rowing is how you get around Lake Bled'] : q.z('uk') ? [.93, 'Lake fishers here love wooden boats'] : q.z('nordic') ? [.92, 'Many lake cabins here have one'] : q.r('europe', 'nasia') ? [.85, 'Wooden boats like this are at home here'] : q.big ? .5 : q.wild ? .6 : .72;
      if (q.kind === 'river') return q.z('iceland') ? [.85, 'Wooden boats like this are used on rivers here'] : q.fast ? 0 : q.town || q.big ? say(q.z('euro', 'uk') ? .8 : .5, q.z('euro', 'uk') && q.town, 'People love rowing on city rivers here') : q.z('uk', 'euro') ? [.9, 'Rowing is an old river tradition here'] : .6;
      if (q.kind === 'beach') return q.z('uk', 'biscay') ? [.84, 'Wooden boats were launched off beaches here'] : q.temp > 24 ? .3 : .4;
      if (q.kind === 'fjord') return q.z('norway') ? [.8, 'Norway has built wooden rowboats for ages'] : .45;
      if (q.kind === 'harbour') return q.z('med') && !q.z('venice') ? [.86, 'Little wooden boats fill harbors here'] : .5;
      if (q.kind === 'rocky') return q.z('med') ? [.86, 'Little wooden boats fish close in here'] : 0;
      return .4;
    } },
  { id: 'canoe', name: 'Canoe', type: 'Cedar strip canoe', price: 50, lvl: 1, kinds: ['lake', 'river', 'jungle'],
    line: 'The first people of North America made canoes in this shape out of birch bark.', usual: 'Light, quiet and good in calm water',
    fit(q) {
      if (q.crocs) return 0;
      if (q.kind === 'lake') return q.na && q.p.land === 'pines' && (!q.big || /woods|nipigon|winnipeg|athabasca/i.test(q.p.name)) ? [.94, 'Canoes like this come from North America'] : q.big ? (q.na && q.p.lat > 45 ? .6 : 0) : q.na ? .74 : .6;
      if (q.kind === 'river') return q.z('norway') || (q.z('nordic') && q.p.lat > 65) ? [.9, 'Salmon fishers here use long thin boats'] : q.z('zambezi') ? [.93, 'People take canoe trips on this river'] : q.fast ? (q.hills > .75 ? .38 : .5) : q.big ? .4 : q.na ? [.86, 'Canoes like this come from North America'] : .65;
      return .55;
    } },
  { id: 'paddleboard', name: 'Paddleboard', type: 'Wide fishing paddleboard', price: 80, lvl: 1, kinds: ['lake', 'river', 'beach', 'harbour', 'reef', 'flats'],
    line: 'Stand up, paddle along and spot the fish. The cooler is your seat!', usual: 'Stand up tall and spot the fish',
    fit(q) {
      if (q.crocs || q.farOut || q.temp < 18 || (KIND_INFO[q.kind].fresh && q.z('africa') && !q.z('safrica')) || q.fast || (q.kind === 'river' && q.big)) return 0;
      if (q.z('polynesia')) return say(.62, /hawaii/i.test(q.text), 'Stand up paddling grew up in Hawaii');
      return { lake: q.big ? .36 : .5, river: .36, beach: .42, harbour: .4, reef: .5, flats: .62 }[q.kind];
    } },
  { id: 'kayak', name: 'Fishing Kayak', type: 'Stand-up fishing kayak', price: 60, lvl: 1, kinds: ['lake', 'river', 'jungle', 'beach', 'rocky', 'harbour', 'reef', 'flats', 'fjord', 'ice'],
    line: 'The very first kayaks were made by Arctic hunters from seal skin and driftwood.', usual: 'Sneaks in close without a sound',
    fit(q) {
      if (q.crocs || q.farOut) return 0; if (q.kind === 'ice') return q.z('greenland') ? [.8, 'Kayaks were invented in the Arctic'] : q.frozen ? .42 : [.55, 'Slip quietly between the ice'];
      if (q.kind === 'fjord') return q.z('nz') ? [.86, 'Paddling here is a famous adventure'] : [.7, 'Paddle right up to the mountains'];
      if (q.kind === 'beach') return q.z('nz') ? [.88, 'Kayak fishing is big in New Zealand'] : [.68, 'You can launch it right off the sand'];
      if (q.kind === 'river') return q.fast ? (q.hills > .75 ? .5 : .6) : q.big ? .45 : .66;
      return { lake: q.big ? .5 : .66, jungle: .5, rocky: .72, harbour: .55, reef: .55, flats: .74 }[q.kind];
    } },
  { id: 'dugout', name: 'Dugout Canoe', type: 'Carved wooden dugout', price: 90, lvl: 2, kinds: ['jungle', 'river', 'lake', 'flats', 'beach', 'harbour'],
    line: 'It is carved from one single tree trunk. People have made boats this way for thousands of years.', usual: 'Carved from one tree, made for warm rivers',
    fit(q) {
      const w = 'Fishers here carve boats from one tree', river = q.kind === 'jungle' || q.kind === 'river', sea = q.kind === 'flats' || q.kind === 'beach' || q.kind === 'harbour';
      if (q.z('safrica') || q.temp < 17) return 0;
      if (q.kind === 'jungle') return q.z('amazon', 'congo', 'westafrica', 'newguinea') ? [.95, w] : q.z('pangas') ? [.8, w] : q.z('indonesia') ? [.88, w] : .55;
      if (sea) return q.z('westafrica') ? [.93, 'West African fishers use long wooden boats'] : q.z('brazil') && q.kind !== 'flats' ? [.66, 'Old Brazilian fishing canoes look like this'] : 0;
      if (q.kind === 'lake') return q.z('laketana') ? 0 : q.z('greatlakesafrica') ? [.92, w] : q.z('westafrica', 'congo', 'newguinea') ? [.85, w] : q.z('amazon') && q.temp > 23 ? [.88, w] : 0;
      return river && q.z('zambezi') ? [.88, w] : q.z('nile') ? 0 : q.z('congo', 'westafrica', 'newguinea', 'greatlakesafrica') ? [.92, w] : q.z('amazon') && q.temp > 22 ? [.85, w] : 0;
    } },
  { id: 'jonboat', name: 'Jon Boat', type: 'Flat aluminum fishing boat', price: 120, lvl: 2, kinds: ['lake', 'river', 'jungle', 'harbour', 'beach', 'flats', 'ice'],
    line: 'The flat bottom floats in water that would only reach your knees.', usual: 'Its flat bottom loves shallow water',
    fit(q) {
      if (!q.motors) return q.tiny ? .5 : 0;
      if (q.z('aus')) { const k = { lake: .86, river: .95, jungle: .95, harbour: .88, beach: .6, flats: .72 }[q.kind]; return k ? [k, 'Australians call little metal boats tinnies'] : 0; }
      if (q.kind === 'ice') return q.frozen ? [.6, 'Strong metal does not mind the cold'] : 0;
      if (q.kind === 'beach' || q.kind === 'harbour' || q.kind === 'flats') return q.kind === 'flats' && q.z('swamps', 'gulfcoast') ? .6 : 0;
      if (q.kind === 'lake') return q.wild && q.na ? [.95, 'Metal boats are tough enough for the far north'] : q.z('nz') ? [.86, 'Little metal boats are popular here'] : q.na ? .78 : q.big ? .58 : .62;
      if (q.kind === 'jungle') return /pantanal/i.test(q.p.name) ? [.96, 'Metal boats like this explore the Pantanal'] : .7;
      return q.fast ? (q.z('alaska') ? .5 : 0) : q.na ? [.88, 'River fishers here love flat metal boats'] : q.z('euro') ? .6 : .72;
    } },
  { id: 'raft', name: 'River Raft', type: 'Blow-up raft with a rowing frame', price: 150, lvl: 2, kinds: ['river'],
    line: 'It is full of air, so it bounces off rocks instead of bumping into them.', usual: 'Bounces gently past the rocks',
    fit(q) {
      if (!q.fast) return q.big || q.town || q.tiny ? 0 : q.z('nile') ? 0 : .35;
      return q.z('himalaya') ? [.95, 'Rafts ride the rivers from these mountains'] : q.r('nasia', 'easia') ? [.93, 'Fishers float wild rivers here on rafts'] : q.z('alaska') ? [.84, 'Fishers float down Alaska’s rivers on these'] : .8;
    } },
  { id: 'reedboat', name: 'Reed Boat', type: 'Totora reed boat', price: 180, lvl: 3, kinds: ['lake', 'beach'],
    line: 'People on Lake Titicaca tie bundles of reeds together to make a boat that floats like a cork.', usual: 'Woven from reeds that grow in the lake',
    fit(q) {
      if (q.kind === 'beach') return q.z('huanchaco') ? [.9, 'Fishers on this beach use reed boats'] : 0;
      return q.z('titicaca') ? [.98, 'Made by hand from Titicaca’s own reeds'] : q.z('laketana') ? [.95, 'Boats on Lake Tana are made of papyrus'] : q.z('andes') && q.temp < 19 ? [.9, 'Reed boats come from high lakes like this'] : 0;
    } },
  { id: 'sampan', name: 'Sampan', type: 'Flat wooden sampan', price: 300, lvl: 3, kinds: ['river', 'jungle', 'lake', 'harbour', 'beach', 'flats', 'rocky'],
    line: 'Its name means three planks, because the first ones were made from just three boards.', usual: 'A gentle wooden boat from Asia',
    fit(q) {
      const k = { river: .95, jungle: .9, lake: .93, harbour: .92, beach: .75, flats: .8, rocky: .78 }[q.kind];
      return q.fast && !q.z('china') ? 0 : q.z('vietnam') && !/thailand|cambodia/i.test(q.text) ? [k, 'People in Vietnam use these every day'] : q.z('china', 'taiwan') && !/thailand|philippines|korea/i.test(q.text) ? [k, 'People in China have used these for ages'] : q.z('cambodia', 'malaya') ? [k * .75, 'Little wooden boats like this work here'] : 0;
    } },
  { id: 'driftboat', name: 'Drift Boat', type: 'High-ended river dory', price: 350, lvl: 3, kinds: ['river'],
    line: 'Both ends curve up high, so it dances over bumpy water.', usual: 'Dances over bumpy river water',
    fit(q) {
      if (/niagara/i.test(q.p.name)) return [.9, 'Fishing guides drift this river in these']; if (q.tiny || q.town || q.temp > 20) return 0;
      if (q.z('westrivers')) return q.fast || /columbia|kenai|fraser|snake/i.test(q.text) ? say(.96, q.z('usa'), 'Made for rocky rivers in the American West') : .6;
      return q.z('nz') ? [.86, 'Trout guides here drift rivers in these'] : q.z('patagonia') ? [.9, 'Trout guides here drift rivers in these'] : q.fast && q.na ? .84 : q.fast && q.z('euro') ? .45 : 0;
    } },
  { id: 'outrigger', name: 'Outrigger Canoe', type: 'Polynesian outrigger canoe', price: 380, lvl: 4, kinds: ['reef', 'flats', 'beach', 'harbour', 'rocky', 'ocean', 'deep'],
    line: 'Sailors from Polynesia crossed the giant Pacific in canoes with outriggers.', usual: 'The side float keeps it from tipping',
    fit(q) {
      if (q.kind === 'deep') return q.z('comoros') ? [.93, 'Fishers in the Comoros use outrigger canoes'] : 0;
      if (q.kind === 'ocean') return q.z('polynesia') && q.p.land !== 'none' ? [.92, 'Island fishers have used these for ages'] : 0;
      const k = { reef: .93, flats: .92, beach: .93, harbour: .87, rocky: .87 }[q.kind];
      return q.z('polynesia') ? [k, 'Island fishers have used these for ages'] : q.z('madagascar', 'comoros', 'swahili') ? [q.kind === 'flats' ? .92 : .78, 'Fishers here use canoes with side floats'] : q.z('newguinea') ? [.85, 'Islanders here use canoes with side floats'] : 0;
    } },
  { id: 'zodiac', name: 'Inflatable Boat', type: 'Blow-up boat with a motor', price: 400, lvl: 4, kinds: ['rocky', 'fjord', 'ice', 'reef', 'beach', 'harbour', 'lake', 'dream'],
    line: 'The sides are big tubes of air. Scientists and divers love how hard it is to sink.', usual: 'Zips along on big tubes of air',
    fit(q) {
      if (q.farOut) return 0; if (q.kind === 'ice') return q.frozen ? .45 : q.r('southern') ? [.94, 'Explorers in Antarctica ride in these'] : [.8, 'Explorers use these in icy places'];
      if (q.kind === 'fjord') return q.r('southern') ? [.92, 'Explorers near Antarctica ride in these'] : .68;
      if (q.kind === 'lake') return q.big && q.wild ? [.75, 'Tough enough for a huge, chilly lake'] : 0;
      return { rocky: .7, reef: q.temp > 23 ? .5 : .6, beach: .5, harbour: .5 }[q.kind] + (q.temp < 16 ? .06 : 0);
    } },
  // boats from around the world
  { id: 'panga', name: 'Panga', type: 'Open tropical fishing boat', price: 500, lvl: 4, kinds: ['ocean', 'reef', 'beach', 'rocky', 'harbour', 'flats', 'jungle', 'lake', 'deep'],
    line: 'The tall pointy bow slices through waves. Fishers in Mexico drive these right onto the beach!', usual: 'A tough open boat for warm seas',
    fit(q) {
      if (q.z('pangas') && !/usa|cuba|cayman|jamaica/i.test(q.text)) { const k = { ocean: .94, reef: .94, beach: .93, rocky: .93, harbour: .9, flats: .94, jungle: .92, lake: q.big ? .92 : 0, deep: .87 }[q.kind], n = /costa rica/i.test(q.text) ? 'Costa Rica' : /panama/i.test(q.text) ? 'Panama' : /belize/i.test(q.text) ? 'Belize' : /nicaragua/i.test(q.text) ? 'Nicaragua' : /ecuador|gal(?:á|a)pagos/i.test(q.text) ? 'Ecuador' : /mexico/i.test(q.text) ? 'Mexico' : null; return [k, n ? 'Fishers in ' + n + ' use these' : 'Fishers on this coast use these']; }
      if (q.kind === 'jungle' || q.kind === 'lake' || q.temp < 21 && q.kind !== 'deep' || q.kind === 'deep' && !(Math.abs(q.p.lat) < 25)) return 0;
      if (q.z('usa')) return 0;
      if (q.z('westafrica') || /cape verde/i.test(q.text)) return [.9, 'Small open boats like this fish here'];
      return { ocean: .5, reef: .62, beach: .62, rocky: .55, harbour: .5, flats: .55, deep: .4 }[q.kind];
    } },
  { id: 'bangka', name: 'Bangka', type: 'Philippine double outrigger', price: 650, lvl: 5, kinds: ['reef', 'beach', 'flats', 'harbour', 'rocky', 'ocean', 'lake', 'deep'],
    line: 'Two bamboo arms stick out like spider legs and stop it from tipping over.', usual: 'Its bamboo arms stop it from tipping',
    fit(q) {
      const k = { reef: .97, beach: .96, flats: .95, harbour: .93, rocky: .94, ocean: .94, lake: .9, deep: .88 }[q.kind];
      return q.z('philippines') && !/malaysia|indonesia|taiwan/i.test(q.text) ? [k, 'Fishers in the Philippines use these'] : q.z('indonesia') && q.kind !== 'lake' && !/singapore|malaysia|thailand/i.test(q.text) && !(q.p.lon > 138) ? [k - .05, 'Boats with side floats fish here too'] : 0;
    } },
  { id: 'longtail', name: 'Longtail Boat', type: 'Thai longtail boat', price: 700, lvl: 5, kinds: ['reef', 'beach', 'harbour', 'rocky', 'flats', 'river', 'jungle', 'lake', 'ocean'],
    line: 'The propeller sits on a very long pole, and flowers on the front bring good luck.', usual: 'Flowers on the bow bring good luck',
    fit(q) {
      const k = { reef: .96, beach: .96, harbour: .93, rocky: .95, flats: .95, river: .95, jungle: .94, lake: .9, ocean: .8 }[q.kind];
      if (q.fast && !q.big && q.hills > .8) return 0;
      return /mekong/i.test(q.p.name) && !/vietnam/i.test(q.text) ? [k, 'People on the Mekong use long thin boats'] : /thailand/i.test(q.text) || (q.z('thai') && !/myanmar|malaysia|cambodia|vietnam|laos/i.test(q.text)) ? [k, 'Fishers in Thailand use these'] : /laos|cambodia/i.test(q.text) ? [k - .05, 'Boats with long tails zoom along here too'] : q.z('burma') && /myanmar/i.test(q.text) ? [k - .05, 'Boats with long tails zoom along here too'] : q.z('andaman') && q.kind !== 'ocean' ? [.88, 'These come from across the Andaman Sea'] : 0;
    } },
  { id: 'gondola', name: 'Gondola', type: 'Venetian gondola', price: 800, lvl: 5, kinds: ['harbour', 'river', 'flats', 'lake'],
    line: 'One side is a little wider than the other, so it goes straight with only one oar.', usual: 'It glides through Venice with one oar',
    fit(q) { return q.z('venice') ? [.99, 'Venice is the home of the gondola'] : 0; } },
  { id: 'felucca', name: 'Felucca', type: 'Nile sailing boat', price: 900, lvl: 6, kinds: ['river', 'lake', 'harbour'],
    line: 'The river pushes it north and the wind blows it back south, so it needs no motor on the Nile.', usual: 'Sails the Nile with just the wind',
    fit(q) { return q.z('nile') && (q.kind !== 'harbour' || q.p.lon < 32.4) ? [{ river: .97, lake: .93, harbour: .85 }[q.kind], 'These have sailed the Nile for ages'] : 0; } },
  { id: 'dhow', name: 'Dhow', type: 'Wooden dhow with a slanted sail', price: 1900, lvl: 8, kinds: ['harbour', 'beach', 'reef', 'rocky', 'ocean', 'deep'],
    line: 'Dhows carried spices, dates and pearls across the Indian Ocean long before engines.', usual: 'It crossed oceans with just one big sail',
    fit(q) {
      const k = { harbour: .95, beach: .9, reef: .9, rocky: .9, ocean: .93, deep: .85 }[q.kind];
      if (/israel|jordan/i.test(q.text)) return 0;
      return q.z('maldives') ? [k, 'Maldives boats, called dhonis, are cousins'] : q.z('swahili', 'comoros') ? [k, 'Dhows still sail along East Africa'] : q.z('redsea') ? [k * .96, 'Dhows sailed the Red Sea long ago'] : q.z('arabia') ? [k, 'Dhows come from the seas around Arabia'] : q.z('madagascar') ? [k * .9, 'Dhows sail here with the sea wind'] : q.z('westindia') ? [k * .94, 'India has built dhows for ages'] : 0;
    } },
  // motor boats
  { id: 'flatsskiff', name: 'Flats Skiff', type: 'Shallow skiff with a poling platform', price: 1100, lvl: 6, kinds: ['flats', 'reef', 'harbour'],
    line: 'A friend stands on the platform and pushes with a long pole, so shy fish hear no motor.', usual: 'Made to sneak over shallow sand',
    fit(q) { return q.kind === 'flats' ? (q.z('florida') ? [.96, 'This kind of boat was born in Florida'] : q.z('philippines', 'thai', 'indonesia') ? .75 : .9) : q.kind === 'reef' ? (q.z('florida', 'carib') ? .4 : 0) : q.z('florida') ? .45 : 0; } },
  { id: 'pontoon', name: 'Pontoon Boat', type: 'Deck boat on two metal tubes', price: 1300, lvl: 7, kinds: ['lake', 'river'],
    line: 'It is like a floating living room on two metal tubes. Bring all your friends!', usual: 'Room for all your friends',
    fit(q) { if (!q.motors || q.wild || q.fast || q.temp < 14) return 0; return q.kind === 'lake' ? (q.na ? [.72, 'Families on lakes here love these'] : q.z('nordic', 'euro', 'aus', 'nz') ? .5 : q.p.land === 'jungle' ? 0 : .4) : q.big ? (q.z('zambezi') ? [.6, 'River safaris here use boats like this'] : q.na || q.town ? .5 : 0) : /broads/i.test(q.p.name) ? .5 : 0; } },
  { id: 'airboat', name: 'Airboat', type: 'Swamp boat with a giant fan', price: 1500, lvl: 7, kinds: ['lake', 'river', 'flats', 'ice'],
    line: 'A giant fan pushes it along, so it can skim over grass and mud with nothing in the water.', usual: 'It skims right over grass and mud',
    fit(q) {
      if (q.kind === 'ice') return q.frozen ? [.66, 'Rescue teams drive airboats over ice'] : 0;
      return q.tiny || q.fast || q.kind === 'river' && q.big && !q.z('topend') || !q.z('swamps', 'topend') || (q.z('topend') && q.kind === 'flats') || /keys|key west|islamorada|biscayne|miami beach/i.test(q.text) ? 0 : q.z('topend') ? [.6, 'Airboats skim over the wetlands here'] : q.p.lon < -87 ? say(q.kind === 'flats' ? .84 : .92, /louisiana/i.test(q.text), 'Louisiana’s swamps are airboat country') : [q.kind === 'flats' ? .72 : .95, 'Florida’s swamps are airboat country'];
    } },
  { id: 'bassboat', name: 'Bass Boat', type: 'Sparkly low bass boat', price: 1600, lvl: 8, kinds: ['lake', 'river', 'jungle'],
    line: 'It has sparkly paint, two high seats, and a quiet little motor for sneaking up on bass.', usual: 'Low, sparkly and very fast',
    fit(q) {
      if (!q.motors || q.fast || q.wild) return 0;
      if (q.kind === 'jungle') return q.z('brazil') ? [.74, 'Peacock bass fishers here use bass boats'] : 0;
      if (q.kind === 'river') return q.temp < 16 || q.town && !q.na ? 0 : q.big ? (q.na ? .84 : q.z('euro', 'aus') ? .7 : 0) : q.na && q.temp >= 19 ? .55 : 0;
      if (/\btahoe\b/i.test(q.p.name) || q.p.land === 'alpine') return 0;
      return q.na && q.temp >= 15 ? [q.p.land === 'pines' && q.p.lat > 44 ? .8 : .9, 'Bass fishers here zoom around in these'] : q.z('japan') ? [.93, 'Bass fishing is a big hit in Japan'] : q.z('mexico') ? [.9, 'Bass fishers here zoom around in these'] : q.z('aus') && q.temp > 16 ? [.84, 'Great for casting at sunken trees'] : q.z('safrica') ? .84 : q.temp >= 17 && q.z('euro') ? .5 : 0;
    } },
  { id: 'bayboat', name: 'Bay Boat', type: 'Center console bay boat', price: 1800, lvl: 8, kinds: ['flats', 'harbour', 'beach', 'reef', 'lake'],
    line: 'Happy in shallow bays and brave enough for small waves near the beach.', usual: 'Good in shallow bays and small waves',
    fit(q) {
      if (q.kind === 'lake') return /pontchartrain|maracaibo/i.test(q.text) ? .9 : 0;
      const k = { flats: .82, harbour: .7, beach: .64, reef: .5 }[q.kind];
      return q.temp < 15 ? 0 : q.z('gulfcoast') ? [{ flats: .92, harbour: .92, beach: .84, reef: .55 }[q.kind], 'Made for the bays along this coast'] : q.z('usa') ? k + .06 : k - .1;
    } },
  { id: 'runabout', name: 'Wooden Speedboat', type: 'Classic mahogany runabout', price: 2300, lvl: 9, kinds: ['lake', 'river', 'harbour'],
    line: 'It gets coat after coat of shiny varnish, until you can see your face in the wood.', usual: 'A shiny classic for calm water',
    fit(q) {
      if (!q.motors || q.fast || q.wild || q.p.land === 'savanna' || q.p.land === 'desert' && !q.na) return 0;
      if (q.z('venice')) return [.84, 'Venice has shiny wooden water taxis']; if (q.kind === 'harbour') return q.z('med') ? .5 : 0;
      if (q.kind === 'river') return q.big && q.z('euro', 'usa') ? .42 : /broads/i.test(q.p.name) ? .45 : 0;
      return /tahoe/i.test(q.p.name) ? [.84, 'Lake Tahoe is famous for wooden boats'] : q.z('lakecomo') && q.r('europe') ? [.84, 'Shiny wooden boats cruise the lakes here'] : q.z('usa', 'canada') && q.p.lat > 37 ? .56 : q.r('europe', 'nzealand') ? .5 : 0;
    } },
  { id: 'sjark', name: 'Sjark', type: 'Small Norwegian fishing boat', price: 2400, lvl: 9, kinds: ['fjord', 'rocky', 'harbour', 'ocean', 'deep', 'beach', 'ice'],
    line: 'One person can run this sturdy little boat alone, even in Norway’s snowy cod season.', usual: 'Small, strong and happy in cold waves',
    fit(q) {
      const n = landName(q, LANDS), k = { fjord: .97, rocky: .95, harbour: .94, ocean: .94, deep: .92, beach: .8, ice: .7 }[q.kind]; if (/sweden|denmark|finland|russia/i.test(q.text)) return 0;
      return !n ? 0 : n === 'Norway' ? [k, 'Fishers in Norway use these'] : n === 'Iceland' || n === 'the Faroe Islands' ? [k - .02, 'Little boats like this fish in ' + n] : [q.kind === 'ice' ? .7 : .84, 'Built for cold northern seas'];
    } },
  { id: 'sailboat', name: 'Sailboat', type: 'Cruising sloop', price: 2600, lvl: 9, kinds: ['harbour', 'ocean', 'rocky', 'reef', 'fjord', 'beach', 'lake', 'river', 'deep'],
    line: 'Some people sail boats like this all the way around the world, using only the wind.', usual: 'Quiet, because the wind does the work',
    fit(q) {
      if (q.kind === 'lake') return !q.motors || !q.big || q.wild || /okeechobee|nasser/i.test(q.text) ? 0 : .52;
      if (q.kind === 'river') return /broads/i.test(q.p.name) ? [.72, 'Sailing the Broads is a big tradition'] : 0;
      if (q.polar && (q.kind === 'ocean' || q.kind === 'deep')) return [.42, 'Brave sailors visit icy seas in strong boats']; if (q.temp < 5 && q.kind !== 'deep') return 0;
      const k = { harbour: .66, ocean: .58, rocky: .55, reef: .55, fjord: .56, beach: .4, deep: .45 }[q.kind];
      return /sydney/i.test(q.text) ? [.82, 'Sydney Harbour is full of sails'] : /rio de janeiro/i.test(q.text) ? .72 : q.z('med') ? [Math.min(.82, k + .18), 'The Mediterranean is lovely for sailing'] : q.r('carib') && q.p.lat < 28 ? [k + .1, 'Sailors love these warm trade winds'] : q.z('nz') ? [k + .16, 'New Zealanders love to sail'] : k;
    } },
  { id: 'lobsterboat', name: 'Lobster Boat', type: 'New England lobster boat', price: 2800, lvl: 10, kinds: ['rocky', 'harbour', 'ocean', 'beach', 'fjord', 'deep'],
    line: 'Lobster crews paint their buoys their own colors, so everyone knows whose traps are whose.', usual: 'Low sides make it easy to haul things in',
    fit(q) {
      if (!q.z('neweng') || q.p.lon < -73.6) return 0; const near = q.p.lon > -71.2, k = { rocky: .95, harbour: .94, ocean: .95, beach: .9, fjord: .92, deep: .9 }[q.kind];
      return near ? [k, q.p.lat > 44.5 && /canada/i.test(q.text) ? 'Fishers in Atlantic Canada use these' : 'Fishers in New England use these'] : [.8, 'Fishers up the coast use these'];
    } },
  { id: 'walkaround', name: 'Cabin Boat', type: 'Walkaround with a small cabin', price: 3000, lvl: 10, kinds: ['ocean', 'rocky', 'harbour', 'beach', 'fjord', 'lake', 'deep', 'reef'],
    line: 'You can walk all the way around the little cabin, and hide inside when it rains.', usual: 'A warm little cabin for chilly days',
    fit(q) {
      if (q.kind === 'lake') return q.motors && q.big && (q.na || q.wild || q.z('nz')) && !/okeechobee/i.test(q.text) && q.p.land !== 'savanna' ? (/erie|michigan|huron|superior|ontario/i.test(q.text) && q.na && !/minnesota/i.test(q.text) ? [.92, 'Great Lakes fishers like a cabin'] : .5) : 0;
      if (q.kind === 'reef' && q.temp > 23) return 0; if (q.temp > 24 && q.kind !== 'deep' || q.polar && q.temp < 5) return 0; if (q.wildSea) return .5;
      const k = { ocean: .76, rocky: .7, harbour: .7, beach: .6, fjord: .8, deep: .74, reef: .5 }[q.kind];
      return q.z('pnw') ? [Math.min(.93, k + .13), q.z('alaska') ? 'A warm cabin is great in Alaska' : 'A dry cabin is great on this rainy coast'] : q.z('nz') ? [k + .12, 'New Zealand fishers like a cabin'] : q.p.lat && Math.abs(q.p.lat) < 30 ? k - .25 : q.z('usa', 'uk') ? k + .06 : k;
    } },
  { id: 'icetender', name: 'Polar Workboat', type: 'Orange polar workboat', price: 3200, lvl: 11, kinds: ['ice', 'fjord', 'ocean', 'deep', 'harbour', 'rocky'],
    line: 'It is painted bright orange so everyone can spot it in all that white snow.', usual: 'Strong enough to nudge ice away',
    fit(q) { return q.kind === 'ice' ? (q.frozen ? [.9, 'Strong enough to nudge ice away'] : [.93, 'Built for icy water like this']) : q.kind !== 'deep' && (q.temp < 6 || (q.r('southern') && q.temp < 9)) ? { fjord: .8, ocean: .88, deep: .5, harbour: .8, rocky: .8 }[q.kind] : (q.polar || q.r('arctic', 'southern') && (Math.abs(q.p.lat) > 60 || q.p.lat < -45)) ? (q.kind === 'deep' ? .85 : .84) : 0; } },
  { id: 'catamaran', name: 'Power Catamaran', type: 'Two-hulled fishing boat', price: 3600, lvl: 11, kinds: ['ocean', 'reef', 'beach', 'rocky', 'harbour', 'deep'],
    line: 'Two skinny hulls instead of one fat one, so it hardly rocks at all.', usual: 'Two hulls keep it steady',
    fit(q) {
      const k = { ocean: .66, reef: .66, beach: .45, rocky: .5, harbour: .5, deep: .6 }[q.kind]; if (q.polar || q.wildSea || q.temp < 12 && q.kind !== 'deep') return 0;
      return q.z('safrica') ? [.93, 'South Africans launch these off the beach'] : q.z('aus') ? [q.kind === 'reef' ? .93 : q.kind === 'beach' ? .87 : k + .17, 'Steady boats like this love Aussie waves'] : k;
    } },
  { id: 'trawler', name: 'Fishing Trawler', type: 'Little North Sea trawler', price: 3800, lvl: 12, kinds: ['harbour', 'ocean', 'deep', 'rocky', 'fjord', 'ice', 'beach'],
    line: 'The crew steers from the wheelhouse, high and dry, while the gulls follow along.', usual: 'A sturdy ship for rough, cold seas',
    fit(q) {
      const k = { harbour: .93, ocean: .92, deep: .9, rocky: .86, fjord: .7, ice: .5, beach: .5 }[q.kind];
      if (q.temp > 21 && !q.z('japan')) return 0; if (q.kind === 'ice') return q.frozen ? 0 : q.r('southern') ? 0 : .5;
      return q.z('northsea', 'biscay') ? [k, 'Fishing towns around here have these'] : q.z('japan') ? [k - .03, 'Boats with a wheelhouse fish these seas'] : q.temp < 17 && Math.abs(q.p.lat) > 34 ? k - .28 : 0;
    } },
  { id: 'console', name: 'Center Console', type: 'Big offshore center console', price: 4200, lvl: 12, kinds: ['ocean', 'reef', 'beach', 'rocky', 'harbour', 'deep'],
    line: 'The wheel is in the middle, so you can chase a fish all the way around the boat.', usual: 'Fast, open and ready for big fish',
    fit(q) { const k = { ocean: .85, reef: .8, beach: .62, rocky: .74, harbour: .76, deep: .83 }[q.kind]; return q.polar || q.wildSea || q.temp < 9 && q.kind !== 'deep' ? 0 : Math.abs(q.p.lat) > 55 ? k - .35 : q.z('usa') && !q.z('pnw') ? [k + .1, 'You see lots of these on this coast'] : q.temp < 14 && q.kind !== 'deep' ? k - .2 : k; } },
  { id: 'sportfisher', name: 'Sportfisher', type: 'Big game boat with a fighting chair', price: 6000, lvl: 15, kinds: ['ocean', 'deep', 'reef', 'harbour', 'beach'],
    line: 'It has a strong chair to sit in while you battle a fish bigger than you.', usual: 'The biggest boat for the biggest fish',
    fit(q) {
      if (q.kind === 'deep' ? Math.abs(q.p.lat) > 42 : q.temp < 17) return 0;
      return q.kind === 'ocean' ? [.84, 'Built for giant ocean fish'] : { deep: .8, reef: .5, harbour: .55, beach: q.z('usa') ? .5 : .36 }[q.kind];
    } },
  // magic
  { id: 'candyboat', name: 'Candy Boat', type: 'Magic sweet shop boat', price: 2000, lvl: 8, kinds: ['dream'],
    line: 'Glossy like a lollipop. Please do not lick the boat!', usual: 'Sweet boats like it where magic is', fit: () => 0 },
  { id: 'rocketboat', name: 'Rocket Boat', type: 'Magic space hover boat', price: 5000, lvl: 14, kinds: ['dream'],
    line: 'It hums softly and floats just above the water. Astronaut hats are optional.', usual: 'It hovers wherever you dream', fit: () => 0 },
];
for (const m of Object.values(MOOD_BOATS)) for (const id in m) { const b = LIST.find((x) => x.id === id); if (!b.kinds.includes('dream')) b.kinds.push('dream'); }

const NONE = [0, ''];
function judge(b, q) {
  let a;
  if (q.kind === 'dream') a = (MOOD_BOATS[MOODS.includes(q.mood) ? q.mood : 'magic'] || {})[b.id];
  else if (b.kinds.includes(q.kind)) a = b.fit(q);
  if (!a || (Array.isArray(a) && !a[0])) return NONE;
  if (!Array.isArray(a)) a = [a];
  return [Math.round(Math.min(1, Math.max(0, a[0])) * 100) / 100, a[1] || b.usual];
}
export const BOATS = Object.fromEntries(LIST.map((b) => [b.id, {
  id: b.id, name: b.name, type: b.type, line: b.line, price: b.price, lvl: b.lvl, kinds: b.kinds,
  where: (place) => { const p = asPlace(place); return p ? judge(b, look(p))[0] : 0; },
}]));
export const BOAT_IDS = LIST.map((b) => b.id);
export const isBoat = (id) => typeof id === 'string' && Object.hasOwn(BOATS, id);

// ---------- choosing ----------
const ENOUGH = .35;   // below this a boat would look silly there
export function boatsFor(place) {
  const p = asPlace(place); if (!p) return [];
  const q = look(p);
  let list = LIST.map((b) => { const [fit, why] = judge(b, q); return { id: b.id, fit, free: b.price === 0, dream: false, why }; }).filter((x) => x.fit >= ENOUGH).sort((a, b) => b.fit - a.fit);
  const cost = (x) => BOATS[x.id].price, fancy = list.filter((x) => !x.free).sort((a, b) => cost(b) - cost(a)).slice(0, list.length > 7 ? 3 : list.length > 5 ? 2 : 1);
  for (const x of fancy) x.dream = true;
  return list;
}

// Takes anything at all from a save file. Gives back a list of real boats, each one once.
export const cleanBoats = (list) => (Array.isArray(list) ? [...new Set(list.slice(0, 200).filter(isBoat))] : []);
