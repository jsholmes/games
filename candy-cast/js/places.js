// What a "place" is, and which fish live there.
//
// Every place you can fish at is one plain object, so it can be put in a save file:
//   { id, name, where, lat, lon, kind, regions, temp, land, hills, light, water, landmark, fish, seed, blurb }
//   top   only for the built-in top 100     mood  only for made-up places (kind 'dream')
// All the words a place may use are in the lists below. find-place.js makes new places from what you type.
//
// Moods, for made-up places only:
//   space     black sky, stars and planets         candy   lollipops and sugar hills
//   fire      volcanoes and glowing red rock       ice     snow, crystals and northern lights
//   jungle    giant leaves and dinosaurs           cloud   floating islands up in the sky
//   spooky    fog, moonlight and bent old trees    gold    treasure, pirates and sunken gold
//   undersea  mermaids, bubbles, a warm bright sea magic   castles, wizards and rainbows

export const KIND_INFO = {
  lake:    { icon: '🏞️', label: 'Lake', line: 'Calm fresh water. Great for bobber fishing.', fresh: true, lives: ['lake'] },
  river:   { icon: '🛶', label: 'River', line: 'Moving water with fish facing upstream.', fresh: true, lives: ['river'] },
  jungle:  { icon: '🌴', label: 'Jungle river', line: 'Warm, dark water under giant trees.', fresh: true, lives: ['river'] },
  beach:   { icon: '🏖️', label: 'Beach', line: 'Cast past the waves from the sand.', lives: ['shore', 'flats'] },
  rocky:   { icon: '🪨', label: 'Rocky shore', line: 'Fish hide between the rocks and weeds.', lives: ['shore'] },
  harbour: { icon: '⚓', label: 'Harbor', line: 'Boats, piers and hungry fish by the wall.', lives: ['shore'] },
  reef:    { icon: '🪸', label: 'Coral reef', line: 'Bright corals and even brighter fish.', lives: ['reef'] },
  flats:   { icon: '🦀', label: 'Sandy flats', line: 'Warm water so shallow you can wade.', lives: ['flats'] },
  fjord:   { icon: '🏔️', label: 'Fjord', line: 'Deep salty water between steep mountains.', lives: ['shore'] },
  ice:     { icon: '🧊', label: 'Ice fishing', line: 'Freezing water for fish that love the cold.', lives: ['shore'] },
  ocean:   { icon: '🚤', label: 'Open ocean', line: 'Far from land, where the big fish roam.', lives: ['open'] },
  deep:    { icon: '🔦', label: 'Deep sea', line: 'Way down in the dark, where fish glow.', lives: ['deep'] },
  dream:   { icon: '🌈', label: 'Dream water', line: 'A made-up place where candy fish swim.', magic: true, lives: [] },
};
export const LAND_INFO = {
  pines: 'Pine forest', broadleaf: 'Leafy woods', palms: 'Palm trees', jungle: 'Jungle', desert: 'Desert', savanna: 'Savanna',
  tundra: 'Tundra', alpine: 'High mountains', moor: 'Grassy hills', bamboo: 'Bamboo', town: 'Town', snow: 'Snow', none: 'Just water',
};
export const LIGHT_INFO = {
  morning: 'Early morning', noon: 'Middle of the day', golden: 'Golden afternoon', sunset: 'Sunset',
  overcast: 'Cloudy', misty: 'Misty', night: 'Night', aurora: 'Northern lights',
};
export const WATER_INFO = {
  clear: 'Clear as glass', blue: 'Deep blue', turquoise: 'Turquoise', green: 'Green',
  tea: 'Brown like tea', muddy: 'Muddy', milky: 'Milky from glaciers', black: 'Dark',
};
export const LANDMARK_NAMES = {
  lighthouse: 'Lighthouse', volcano: 'Volcano', waterfall: 'Waterfall', castle: 'Castle', pagoda: 'Pagoda', torii: 'Torii gate',
  pyramid: 'Pyramids', baobab: 'Baobab trees', bridge: 'Bridge', skyline: 'City skyline', windmill: 'Windmill', iceberg: 'Icebergs',
  seastacks: 'Sea stacks', karst: 'Limestone towers', sugarloaf: 'Sugarloaf Mountain', fuji: 'Mount Fuji', glacier: 'Glacier',
  temple: 'Old temple', stilthouses: 'Houses on stilts', redbarn: 'Red barn', moai: 'Moai statues', arch: 'Rock arch',
  ferriswheel: 'Ferris wheel', cabin: 'Log cabin', rocket: 'Rocket launch tower', longtail: 'Longtail boats',
  palmisland: 'Palm island', cypress: 'Cypress trees', redrocks: 'Red rocks',
};
// Parts of the world. salt: true means a piece of sea. near: where to look next when a place has too few fish.
export const REGION_INFO = {
  nwamerica: { label: 'Western North America', near: ['namerica'] },
  namerica:  { label: 'Eastern North America', near: ['nwamerica', 'camerica'] },
  camerica:  { label: 'Central America', near: ['samerica', 'namerica'] },
  samerica:  { label: 'South America', near: ['camerica'] },
  europe:    { label: 'Europe', near: ['nasia'] },
  nasia:     { label: 'Northern Asia', near: ['europe', 'easia'] },
  easia:     { label: 'Eastern Asia', near: ['nasia', 'sasia'] },
  sasia:     { label: 'Southern Asia', near: ['easia'] },
  africa:    { label: 'Africa', near: ['europe', 'sasia'] },
  australia: { label: 'Australia', near: ['nzealand', 'sasia'] },
  nzealand:  { label: 'New Zealand', near: ['australia', 'europe'] },
  islands:   { label: 'Ocean islands', near: ['camerica', 'sasia'] },
  nepac:    { salt: true, label: 'Northeast Pacific', near: ['tepac', 'nwpac'] },
  tepac:    { salt: true, label: 'Tropical East Pacific', near: ['cpac', 'sepac', 'nepac'] },
  sepac:    { salt: true, label: 'Southeast Pacific', near: ['tepac', 'aus'] },
  nwatl:    { salt: true, label: 'Northwest Atlantic', near: ['neatl', 'carib'] },
  carib:    { salt: true, label: 'Caribbean and Gulf', near: ['nwatl', 'swatl'] },
  swatl:    { salt: true, label: 'Southwest Atlantic', near: ['carib', 'eatl'] },
  neatl:    { salt: true, label: 'Northeast Atlantic', near: ['med', 'nwatl', 'arctic'] },
  med:      { salt: true, label: 'Mediterranean', near: ['neatl', 'eatl'] },
  eatl:     { salt: true, label: 'East Atlantic', near: ['med', 'swatl'] },
  safrica:  { salt: true, label: 'Southern Africa', near: ['indian', 'eatl'] },
  indian:   { salt: true, label: 'Indian Ocean', near: ['wpac', 'safrica'] },
  wpac:     { salt: true, label: 'Tropical West Pacific', near: ['indian', 'cpac'] },
  nwpac:    { salt: true, label: 'Northwest Pacific', near: ['wpac', 'nepac'] },
  cpac:     { salt: true, label: 'Central Pacific', near: ['wpac', 'tepac'] },
  aus:      { salt: true, label: 'Southern Australia and New Zealand', near: ['wpac', 'safrica'] },
  southern: { salt: true, label: 'Southern Ocean', near: ['aus', 'sepac'] },
  arctic:   { salt: true, label: 'Arctic Ocean', near: ['neatl', 'nwatl', 'nepac'] },
};
export const KINDS = Object.keys(KIND_INFO), LANDS = Object.keys(LAND_INFO), LIGHTS = Object.keys(LIGHT_INFO),
  WATERS = Object.keys(WATER_INFO), LANDMARKS = Object.keys(LANDMARK_NAMES), REGIONS = Object.keys(REGION_INFO);
export const MOODS = ['space', 'candy', 'fire', 'ice', 'jungle', 'cloud', 'spooky', 'gold', 'undersea', 'magic'];

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Turns any words into a whole number. The same words always give the same number.
export function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return h >>> 0;
}

// Is it salt water? Ice fishing can be on a frozen lake or on the frozen sea: its regions tell us which.
export function isSalt(place) {
  if (place.kind === 'ice') return !place.regions || place.regions.some((r) => REGION_INFO[r] && REGION_INFO[r].salt);
  return !(KIND_INFO[place.kind] || {}).fresh;
}

// ---------- which part of the world is this? ----------

// The Pacific side and the Atlantic side of Central America, as a line of [lon, lat] points.
const ISTHMUS = [[-106, 25], [-100, 19], [-96, 17.4], [-94, 17], [-92, 15.8], [-89, 14.6], [-86, 12.6], [-84.5, 10.6], [-83, 9], [-81, 8.6], [-79.5, 9.1], [-78, 8.6], [-77, 7.5], [-76.5, 2]];
function pacificSide(lat, lon) {
  if (lon < -106) return true;
  if (lon > -76.5) return lat < 2;
  for (let i = 1; i < ISTHMUS.length; i++) {
    const [x0, y0] = ISTHMUS[i - 1], [x1, y1] = ISTHMUS[i];
    if (lon <= x1) return lat < y0 + (y1 - y0) * (lon - x0) / (x1 - x0);
  }
  return false;
}

function seaAt(lat, lon) {
  if (lat < -54) return ['southern'];
  if (lat > 71 && lat < 76 && lon > -12 && lon < 45) return ['neatl', 'arctic'];
  if (lat > 71 || (lat > 62 && lon > -100 && lon < -55) || (lat > 51 && lon > -96 && lon < -76)) return ['arctic'];
  // the Americas
  if (lon < -30) {
    if (lat > 58 && lon > -56) return ['arctic', 'nwatl'];            // Greenland
    if (lon < -145 && lat < 31) return ['cpac'];                       // Hawaii and Polynesia
    if (lat > 57 && lon < -150) return lat > 66 ? ['arctic'] : ['nepac', 'arctic'];   // Bering Sea
    if (lon < -100 && lat > 28 && !(lon > -114.8 && lat < 32)) return ['nepac'];
    if (lat > 8 || lon < -70 || lat > -4) {
      if (lat > -4 && lat < 33 && (pacificSide(lat, lon))) {
        if (lon < -119) return ['cpac'];
        return lat > 23 ? ['tepac', 'nepac'] : lat < 0 && lon > -84 ? ['tepac', 'sepac'] : ['tepac'];
      }
      if (lat <= -4 && lon < -68.5) return lat < -47 ? ['southern', 'sepac'] : lon < -100 ? ['cpac', 'sepac'] : ['sepac'];
      if (lat > 35) return lat > 50 ? ['nwatl', 'arctic'] : ['nwatl'];
      if (lat > 30.6) return ['nwatl', 'carib'];
      if (lat > 8.6) return ['carib'];
    }
    return lat < -46 ? ['southern', 'swatl'] : lat > 3 ? ['swatl', 'carib'] : ['swatl'];
  }
  // Europe and Africa
  if (lat > 30 && lat < 47.5 && lon > -5.6 && lon < 42) {
    const spain = lon < 0 && lat > 41.6, france = lon < 2 && lat > 43.2, suez = lon > 31.9 && lat < 31, morocco = lon < 0 && lat < 34.5;
    if (!spain && !france && !suez && !morocco) return ['med'];
  }
  if (lat > 36.4 && lon < 45) return lat > 66 ? ['neatl', 'arctic'] : lat < 42 ? ['neatl', 'eatl'] : ['neatl'];
  if (lon < 20 && lat > -35 - (lon > 10 ? 9 : 0)) {
    if (lat > -17) return lat > 32 ? ['eatl', 'neatl'] : ['eatl'];
    if (lon > 8) return lat > -27 ? ['safrica', 'eatl'] : ['safrica'];
    return ['eatl', 'swatl'];
  }
  if (lat < -45 && lon < 160) return ['southern'];
  if (lat < -30 && lon < 10) return ['swatl', 'safrica'];                  // Tristan da Cunha
  if (lon < 40 && lat < -20) return lat < -27.5 ? ['safrica', 'indian'] : ['indian', 'safrica'];
  // Asia and Australia
  if (lon < 78 && lat < 32) return lat < -32 ? ['safrica', 'indian'] : ['indian'];
  if (lon < 100 && lat < 25 && lat > -30) return ['indian', 'wpac'];
  if (lat < -30.5 && lon > 100 && lon < 173) return ['aus'];
  if (lat < -33 && lon >= 173) return ['aus'];
  if (lat < -23.5 && lon < 116) return ['indian', 'aus'];
  if (lat < -10 && lon < 130) return ['indian', 'wpac'];
  if (lat < -24 && lon < 165) return ['wpac', 'aus'];
  if (lat < 21.5) return lon < 145 ? ['wpac'] : lon < 170 ? ['wpac', 'cpac'] : ['cpac'];
  if (lat < 28.5) return lon > 160 ? ['cpac', 'nwpac'] : ['nwpac', 'wpac'];
  return lat > 63 ? ['arctic', 'nwpac'] : ['nwpac'];
}

function landAt(lat, lon) {
  if (lat < -56) return ['samerica'];
  if (lon < -28) {
    if (lat > 59 && lon > -56) return ['europe', 'namerica'];           // Greenland
    if (lat < 30 && lon < -125) return ['islands'];                      // Hawaii and Polynesia
    if (lat > 30 && lat < 34 && lon > -68) return ['islands', 'namerica'];   // Bermuda
    if (lat > (lon < -62 ? 12 : 10.9) && lat < 27.5 && lon > -85 && !(lat > 24.4 && lon < -79.9) && !(lon < -83 && lat < 17)) return ['islands', 'camerica'];   // the Caribbean
    if (lat < 13 && lon > -77.3) return ['samerica'];
    if (lat < 8 && lon > -83) return ['samerica'];
    if (lat < 7) return ['samerica', 'islands'];                         // Galapagos
    if (lat < 18 && lon < -77.2) return ['camerica'];
    if (lat < 25.8 && lon < -84) return lat > 21 ? ['camerica', 'namerica'] : ['camerica'];
    if (lat < 32.5 && lon < -102.5 && lon > -118 && lat < 31.3) return ['camerica', 'nwamerica', 'namerica'];   // north Mexico
    // the Rocky Mountains lean to the west as you go north
    const rockies = lat < 40 ? -105.5 : -105.5 - (lat - 40) * .9;
    if (lat > 58 && lon < -95 && lon > -128) return ['nwamerica', 'namerica'];
    return lon < rockies - 3.5 ? ['nwamerica'] : lon < rockies + 2.5 ? ['nwamerica', 'namerica'] : ['namerica'];
  }
  if (lat < 40 && lon < -13 && lat > 25) return ['islands', 'europe'];   // Azores, Madeira, Canaries
  if (lat < 18 && lat > 13 && lon < -22) return ['islands', 'africa'];   // Cape Verde
  if (lat > 35.8 && lon < 27) return ['europe'];
  if (lat > 40.9 && lon < 58) return ['europe'];
  if (lat > 34 && lon < 45) return ['europe'];                           // Turkey, Cyprus
  if (lon < 36.5 && lat > 29.4 && lon > 34) return ['africa', 'europe']; // Israel and Jordan
  if (lat > 27 && lon < 34) return ['africa', 'europe'];                 // North Africa
  if (lon < 43 && lat < 12) return ['africa'];
  if (lat < 27.1 && lon < 37 - Math.max(0, lat - 20) * .4) return ['africa'];
  if (lat < -10 && lat > -27 && lon < 51) return ['africa', 'islands'];  // Madagascar
  if (lat < 12.5 && lon < 51.5) return ['africa'];
  if (lat < 7.8 && lon < 74.5) return ['islands'];                       // Seychelles, Mauritius, Maldives
  if (lat < 40 && lon < 62) return ['sasia', 'europe'];                  // Arabia, Iraq, Iran
  if (lat < -33.5 && lon > 165) return ['nzealand'];
  if (lon > 154 && lat < 22) return ['islands'];                         // Pacific islands
  if (lat < -10.2 && lon > 112) return ['australia'];
  if (lat < 0 && lon > 129) return ['australia', 'sasia'];               // New Guinea
  if (lat > 46 && lon > 58 && (lon < 118 || lat > 53.5 || lon > 134.8)) return ['nasia'];
  if (lat > 42 && lon < 97) return ['nasia'];                            // Central Asia
  if (lat > 37 && lon < 76) return ['nasia', 'sasia'];
  if (lat > 41.6 && lon < 112) return ['nasia', 'easia'];                // Mongolia
  if (lat > 21.5 && lon > 98.5) return lat > 46 ? ['easia', 'nasia'] : lat < 24.5 && lon < 118 ? ['easia', 'sasia'] : ['easia'];
  if (lat > 29.5 && lon > 80) return ['easia', 'nasia'];                 // Tibet
  return ['sasia'];
}

// Whose fish live at this spot on the map? salt: true asks about the sea, false about lakes and rivers.
export function regionsAt(lat, lon, salt) {
  lat = clamp(+lat || 0, -90, 90); lon = ((+lon || 0) % 360 + 540) % 360 - 180;
  return salt ? seaAt(lat, lon) : landAt(lat, lon);
}

// ---------- how warm is the water? ----------

// Reads a value off a little table of [latitude, degrees], drawing straight lines in between.
function table(rows, x) {
  for (let i = 1; i < rows.length; i++) if (x <= rows[i][0]) {
    const [a, u] = rows[i - 1], [b, v] = rows[i]; return u + (v - u) * (x - a) / (b - a);
  }
  return rows[rows.length - 1][1];
}
const SEA_WARMTH = [[0, 28], [10, 28.3], [20, 27], [25, 25.5], [30, 23], [35, 20], [40, 16.5], [45, 14], [50, 11.5], [55, 9.5], [60, 7.5], [65, 5], [70, 2.5], [75, .5], [80, -1], [90, -1]];
const LAKE_WARMTH = [[0, 27], [10, 28], [20, 27], [30, 25.5], [35, 23.5], [40, 21], [45, 18.5], [50, 17], [55, 15], [60, 12.5], [65, 10.5], [70, 7], [80, 3], [90, 1]];
// Big ocean currents carry warm or cold water along some coasts: [south, north, west, east, degrees warmer]
const CURRENTS = [
  [42, 73, -25, 32, 4], [36, 47, 0, 42, 5], [30, 36, 0, 36, 3],            // the Gulf Stream warms Europe; the Mediterranean is a warm bowl
  [22, 42, -82, -58, 3], [24, 38, 120, 146, 3], [12, 31, 32, 57, 2],       // warm: US east coast, Japan, Red Sea and Persian Gulf
  [23, 31, -98, -80, 2],                                                   // warm: Gulf of Mexico
  [30, 45, -128, -115, -4], [-40, -5, -82, -69, -6], [-35, -13, 7, 18.7, -6], [15, 33, -20, -9, -3],   // cold: California, Peru and Chile, Namibia, Canaries
  [43, 60, -68, -45, -4], [-60, -40, -76, -60, -1], [43, 60, 140, 165, -2],   // cold: Newfoundland, Patagonia, Kamchatka
  [-40, -24, 145, 156, 2],                                                 // warm: east Australia
];
// A typical water temperature in the fishing season, in Celsius. elev is meters above the sea.
export function waterTemp(lat, lon, kind, elev = 0, inland = false) {
  const a = Math.abs(+lat || 0);
  if (kind === 'deep') return 4;
  if (kind === 'ice') return inland ? 2 : -1;
  if ((KIND_INFO[kind] || {}).fresh) {
    let t = table(LAKE_WARMTH, a) - Math.max(0, +elev || 0) * .0038 - (kind === 'river' ? 1.5 : 0);
    if (kind === 'jungle') t = Math.max(t, 23);
    return Math.round(clamp(t, 3, 32));
  }
  let t = table(SEA_WARMTH, a);
  for (const [s, n, w, e, d] of CURRENTS) if (lat >= s && lat <= n && lon >= w && lon <= e) { t += d; break; }
  if (kind === 'flats') t += 1;
  return Math.round(clamp(t, -1, 32));
}

// ---------- checking a place that comes out of a save file ----------

// Makes any text safe to show: no code, no hidden letters, not too long.
export function cleanText(v, max) {
  if (typeof v !== 'string') return '';
  const s = v.slice(0, 400).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ')
    .replace(/&(?:#?\w{1,10};)?/g, ' ').replace(/[<>"`\\{}]/g, '').replace(/'/g, '’').replace(/\s+/g, ' ').trim();
  return [...s].slice(0, max).join('').trim();
}
const num = (v, a, b, or) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : or);
const oneOf = (v, list, or) => (typeof v === 'string' && list.includes(v) ? v : or);
const plain = (v) => { try { return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; } };

// Takes anything at all. Gives back a safe, complete place, or null if it is hopeless.
export function cleanPlace(any) {
  const p = plain(any);
  if (!p) return null;
  const kind = oneOf(p.kind, KINDS, null), name = cleanText(p.name, 40);
  if (!kind || !name || typeof p.id !== 'string' || !/^[a-z0-9_]{1,40}$/.test(p.id)) return null;
  const dream = kind === 'dream';
  const lat = num(p.lat, -90, 90, null), lon = num(p.lon, -180, 180, null);
  if (!dream && (lat === null || lon === null)) return null;
  const freshKind = !!KIND_INFO[kind].fresh;
  let regions = Array.isArray(p.regions) ? [...new Set(p.regions.slice(0, 12).filter((r) => typeof r === 'string' && REGIONS.includes(r)))] : [];
  // no sea fish in lakes, and no lake fish in the sea
  if (!dream && kind !== 'ice') regions = regions.filter((r) => !!REGION_INFO[r].salt !== freshKind);
  if (kind === 'ice' && regions.length) regions = regions.filter((r) => !!REGION_INFO[r].salt === !!REGION_INFO[regions[0]].salt);
  regions = regions.slice(0, 3);
  if (!regions.length) regions = dream ? ['cpac'] : regionsAt(lat, lon, !freshKind);
  const out = {
    id: p.id, name, where: cleanText(p.where, 50), lat: dream ? lat : Math.round(lat * 1e4) / 1e4, lon: dream ? lon : Math.round(lon * 1e4) / 1e4, kind, regions,
    temp: num(p.temp, -1, 32, dream ? 22 : waterTemp(lat, lon, kind)),
    land: oneOf(p.land, LANDS, 'broadleaf'), hills: num(p.hills, 0, 1, .2), light: oneOf(p.light, LIGHTS, 'morning'),
    water: oneOf(p.water, WATERS, 'blue'), landmark: oneOf(p.landmark, LANDMARKS, null),
    fish: Array.isArray(p.fish) ? [...new Set(p.fish.slice(0, 40).filter((f) => typeof f === 'string' && /^[a-z0-9]{1,20}$/.test(f)))].slice(0, 12) : [],
    seed: Math.floor(num(p.seed, 0, 4294967295, hash(p.id))), blurb: cleanText(p.blurb, 110),
  };
  if (dream) out.mood = oneOf(p.mood, MOODS, 'magic');
  if (Number.isInteger(p.top) && p.top >= 1 && p.top <= 100) out.top = p.top;
  return out;
}

// ---------- which fish live here? ----------

// Some fish live in only a corner of their part of the world: [south, north, west, east].
const CORNERS = {
  // North America
  bass: [8, 50, -180, 180], bluegill: [8, 50, -180, 180], redear: [14, 43, -180, 180], grasscarp: [-40, 53, -180, 180], pumpkinseed: [25, 52, -180, 180], crappie: [18, 50, -130, -60], smallmouth: [-40, 51, -180, 180], rockbass: [30, 52, -130, -60],
  catfish: [18, 51, -180, 180], bluecat: [18, 45, -125, -70], flathead: [18, 46, -120, -70], alligator: [18, 37, -100, -82], gar: [25, 47, -105, -70], bowfin: [25, 47, -100, -70], paddlefish: [29, 48.5, -112, -78],
  whitebass: [25, 50, -120, -68], drum: [15, 53, -112, -68], muskie: [34, 51, -100, -64], striper: [25, 49, -125, -58], shad: [28, 51, -130, -58], walleye: [30, 63, -125, -60], perch: [30, 62, -125, -58],
  golden: [35, 45, -121, -106], whitefish: [36, 62, -130, -104], cutthroat: [32, 61, -150, -103], sturgeon: [36, 57, -145, -112], brook: [33, 62, -180, 180], grayling: [44, 72, -170, 180],
  chinook: [-56, 70, -180, 180], redfish: [18, 42, -98, -70],
  // South and Central America
  jaguar: [7, 17, -93, -76], rainbowbass: [7, 17, -93, -76], arapaima: [-15, 8, -78, -47], arowana: [-15, 8, -78, -47], discus: [-8, 2, -72, -48], angelfish: [-14, 8, -78, -47], elecel: [-15, 9, -78, -47], redtail: [-17, 9, -78, -46],
  piraiba: [-17, 10, -78, -46], payara: [-17, 9, -76, -50], blackpiranha: [-17, 9, -78, -46], peacock: [-24, 28, -84, -40], dorado: [-36, -8, -68, -43], surubim: [-36, 9, -76, -43],
  // Africa
  goliathtiger: [-12, 6, 12, 32], frontosa: [-9.5, -3, 28.5, 32], zebracichlid: [-15, -9, 33, 36], elephantnose: [-12, 12, -10, 32], nileperch: [-5, 31, -17, 41], yellowfish: [-35, -10, 14, 36], vundu: [-20, 16, -10, 41], tigerfish: [-29, 26, -17, 41],
  // Asia
  mahseer: [8, 36, 65, 102], goonch: [18, 36, 68, 106], rohu: [8, 34, 65, 98], megacat: [8, 23, 97, 109], giantbarb: [8, 20, 97, 109], gstingray: [-4, 19, 96, 119], tinfoil: [-7, 20, 96, 119], knifefish: [-7, 22, 96, 119], gsnakehead: [-8, 18, 96, 119],
  archer: [-20, 24, 70, 155], ayu: [22, 45, 105, 146], masu: [22, 62, 126, 165], snakehead: [22, 54, -180, 180], taimen: [42, 73, 55, 146], lenok: [38, 73, 65, 146], huchen: [42, 51, 6, 28], suzuki: [20, 46, 105, 146],
  // Australia
  barra: [-27, 30, 45, 155], saratoga: [-27, -6, 128, 155], sooty: [-27, -6, 128, 155], murraycod: [-39, -24, 136, 154], goldenperch: [-39, -18, 134, 154], ausbass: [-39, -24, 144, 154], auslungfish: [-29, -24, 150, 154], mangrovejack: [-32, 32, 30, 180],
};
// Pacific salmon in Asia stay near the Pacific side.
for (const id of ['coho', 'sockeye', 'pink', 'dolly']) CORNERS[id] = [35, 72, 130, -100];
// Cool-water fish that people have moved about a lot, but that don't live in the hot middle of the world.
const NOT_HOT = new Set(['roach', 'rudd', 'eperch', 'zander', 'tench', 'crucian', 'smallmouth', 'grasscarp', 'eel']);
function outsideCorner(id, place) {
  if (typeof place.lat === 'number' && Math.abs(place.lat) < 24 && NOT_HOT.has(id)) return true;
  if (id === 'mullet' && !(place.temp >= 16 && (place.fish || []).includes('mullet'))) return true;   // it comes up rivers from the sea, but not to mountain lakes
  const c = CORNERS[id]; if (!c || typeof place.lat !== 'number' || typeof place.lon !== 'number') return false;
  if (id === 'chinook') return place.lon > 0 && place.lon < 130 && place.lat > 0;
  const { lat, lon } = place;
  return lat < c[0] || lat > c[1] || (c[2] <= c[3] ? lon < c[2] || lon > c[3] : lon < c[2] && lon > c[3]);
}

const LEAST = 9, EASY = 3, MOST = 26, DEEP_MOST = 40, FROM_BELOW = 10;   // the deep sea has so many giants that it may keep more
// Widen the search bit by bit: [0 = here, 1 = next door, 2 = anywhere], and how many degrees too warm or cold is fine.
const STEPS = [[0, 0], [0, 2], [0, 4], [1, 1], [1, 4], [0, 8], [2, 1], [2, 5], [2, 60]];

// place: any place. SPECIES: the list of fish. homesOf(id): where that fish lives, or null if nobody knows.
// Gives back 9 to 26 fish, the famous ones first. The same place always has the same fish.
export function fishFor(place, SPECIES, homesOf) {
  const here = place.regions || [], salt = isSalt(place), dream = place.kind === 'dream';
  const byId = new Map(SPECIES.map((s) => [s.id, s]));
  const famous = [...new Set(place.fish || [])].map((id) => byId.get(id)).filter(Boolean);
  if (dream) {
    const magic = SPECIES.filter((s) => s.magic && !famous.includes(s));
    return [...famous, ...magic].slice(0, MOST);
  }
  const most = place.kind === 'deep' ? DEEP_MOST : MOST;
  const lives = place.kind === 'ice' && !salt ? ['lake'] : KIND_INFO[place.kind].lives;
  const next = new Set(here); for (const r of here) for (const n of REGION_INFO[r].near) next.add(n);
  const temp = typeof place.temp === 'number' ? place.temp : 15;

  // Give every fish that could live in this kind of water its step and a score. Low scores get picked first.
  const maybe = [];
  for (const s of SPECIES) {
    if (s.magic || famous.includes(s)) continue;
    const h = homesOf(s.id);
    if (!h || !h.in || !h.where || !h.in.some((w) => lives.includes(w))) continue;
    // Salmon and friends swim in rivers and the sea, so trust the regions as well as the kind of water.
    if (!h.where.some((r) => REGION_INFO[r] && !!REGION_INFO[r].salt === salt)) continue;
    const ring = h.where.some((r) => here.includes(r)) ? 0 : h.where.some((r) => next.has(r)) ? 1 : 2;
    const [cold, warm] = h.t || [-1, 32], off = Math.max(0, cold - temp, temp - warm);
    let step = STEPS.findIndex(([r, d]) => ring <= r && off <= d);
    if (!salt && outsideCorner(s.id, place)) step = STEPS.length + step;   // only if there is really nobody else
    // Fish from only a few places are the special locals, so they go first. A dash of luck makes places differ.
    const local = Math.min(8, h.where.filter((r) => !!REGION_INFO[r]?.salt === salt).length);
    maybe.push({ s, step, score: local * .9 + off * .3 + (h.in[0] && lives.includes(h.in[0]) ? 0 : 1) + (hash(place.seed + s.id) % 1000) / 1000 * 3.5 });
  }
  maybe.sort((a, b) => a.score - b.score || (a.s.id < b.s.id ? -1 : 1));

  const out = [...famous], easy = () => out.filter((s) => s.lvl <= 2).length;
  // First everybody who really belongs here, taking turns between small, middling and big fish so there is a mix.
  const piles = [[], [], [], []];
  for (const m of maybe) if (m.step === 0) piles[Math.min(3, Math.floor((m.s.lvl - 1) / 2))].push(m.s);
  while (out.length < most && piles.some((p) => p.length)) for (const p of piles) if (p.length && out.length < most) out.push(p.shift());
  // Then, only while there are too few, look a little further away.
  for (let i = 1; i < STEPS.length * 2 && (out.length < LEAST || easy() < EASY); i++) {
    for (const m of maybe) {
      if (m.step !== i || out.includes(m.s)) continue;
      const needEasy = easy() < EASY;
      if (out.length >= LEAST && !needEasy) break;
      if (m.s.lvl <= 2 || LEAST - out.length > EASY - easy()) out.push(m.s);
    }
  }
  // Far below a boat on the open ocean, it is the deep sea. A few big ones from down there come along too.
  const below = place.kind === 'ocean' ? SPECIES.filter((s) => !s.magic && s.lvl >= 5 && !out.includes(s) && homesOf(s.id)?.in.includes('deep') && homesOf(s.id).where.some((r) => here.includes(r)))
    .sort((a, b) => hash(place.seed + a.id) - hash(place.seed + b.id)).slice(0, FROM_BELOW) : [];
  // Famous ones first, then the special locals.
  const rank = new Map(maybe.map((m, i) => [m.s, i + (m.step > 0 ? 999 : 0)])), n = famous.length;
  return [...out.slice(0, n), ...out.slice(n).sort((a, b) => rank.get(a) - rank.get(b)), ...below];
}
