// Checks that typing a place still works. Run: node candy-cast/tools/test-places.mjs
import fs from 'node:fs';
import { SPECIES } from '../js/species.js';
import FRESH from '../js/species-fresh.js';
import SALT from '../js/species-salt.js';
import { HOMES_FRESH } from '../js/homes-fresh.js';
import { HOMES_SALT } from '../js/homes-salt.js';
import { cleanPlace, fishFor, isSalt, waterTemp, regionsAt, KINDS, KIND_INFO, REGION_INFO } from '../js/places.js';
import { loadPlaces, findPlaces, kindsFor, makePlace, dreamPlace, isRude } from '../js/find-place.js';

await loadPlaces(async (file) => JSON.parse(fs.readFileSync(new URL('../js/' + file, import.meta.url), 'utf8')));
const ALL = [...SPECIES, ...FRESH, ...SALT], homes = { ...HOMES_FRESH, ...HOMES_SALT };
for (const s of [...FRESH, ...SALT]) homes[s.id] = s.homes;
const homesOf = (id) => homes[id] || null;
let bad = 0;
const ok = (yes, ...what) => { if (!yes) { bad++; console.log('WRONG:', ...what); } };

// what you type, the name it should find first, somewhere in its label, and the kind of water
const WANT = [
  ['paris', 'Paris', 'France', 'river'], ['paris, texas', 'Paris', 'Texas'], ['nyc', 'New York City', 'USA', 'harbour'], ['la', 'Los Angeles', 'California'],
  ['Smith Lake, Alabama', 'Smith Lake', 'Alabama', 'lake'], ['the beach in Rio', 'Rio de Janeiro', 'Brazil', 'beach'], ['Nile river Egypt', 'Nile River', 'Egypt', 'river'],
  ['ocean near Hawaii', 'Hawaii', 'USA', 'ocean'], ['são paulo', 'São Paulo', 'Brazil'], ['munchen', 'Munich', 'Germany'], ['misissippi river', 'Mississippi River', 'USA', 'river'],
  ['zorp lake, alabama', 'Zorp Lake', 'Alabama', 'lake'], ['pine lake, georgia', 'Pine Lake', 'Georgia, USA', 'lake'], ['ice fishing minnesota', 'Minnesota', 'USA', 'ice'],
  ['caribean sea', 'Caribbean Sea', 'America', 'ocean'], ['loch ness', 'Loch Ness', 'Scotland', 'lake'], ['great barrier reef', 'Great Barrier Reef', 'Australia', 'reef'],
  ['virginia beach', 'Virginia Beach', 'Virginia', 'beach'], ['sidney australia', 'Sydney', 'Australia'], ['danube vienna', 'Vienna', 'Austria', 'river'], ['jupiter florida', 'Jupiter', 'Florida'],
  ['miller pond', 'Miller Pond', 'secret', 'lake'], ['fishing in texas', 'Texas', 'USA'], ['disney world', 'Orlando', 'Florida'], ['Hồ Chí Minh', 'Ho Chi Minh City', 'Vietnam'],
];
for (const [text, name, where, kind] of WANT) {
  const f = findPlaces(text)[0];
  ok(f && f.name === name && f.where.includes(where) && (!kind || (f.kind === kind && kindsFor(f)[0] === kind)), text, '->', f && [f.name, f.where, f.kind].join(' | '));
}
for (const text of ['unicorn lake', 'candy mountain', 'my bathtub', 'moon', 'hogwarts', 'asdfghjkl', '', '!!!']) ok(!findPlaces(text).length, text, 'should be a dream place');

function check(p, why) {
  ok(p && JSON.stringify(cleanPlace(JSON.parse(JSON.stringify(p)))) === JSON.stringify(p), 'does not come back the same from a save:', why);
  const fish = fishFor(p, ALL, homesOf);
  ok(fish.length >= 9 && fish.length <= (['ocean', 'deep'].includes(p.kind) ? 40 : 26) && fish.filter((s) => s.lvl <= 2).length >= 3, 'fish count', p.name, fish.length);
  ok(p.fish.every((id) => ALL.some((s) => s.id === id)), 'no such fish', p.name, p.fish);
  if (p.kind !== 'dream') for (const s of fish) ok(p.fish.includes(s.id) || homesOf(s.id).where.some((r) => !!REGION_INFO[r].salt === isSalt(p)), 'wrong water for', s.id, 'at', p.name);
}
// 300 pins dropped anywhere on the map, always the same ones
let seed = 11; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 300; i++) {
  const lat = Math.asin(dice() * 2 - 1) * 180 / Math.PI, lon = dice() * 360 - 180, [f] = findPlaces(lat.toFixed(3) + ', ' + lon.toFixed(3));
  ok(f, 'nothing at', lat, lon); for (const kind of kindsFor(f)) { const p = makePlace(f, { kind }); ok(p.kind === kind, kind, p.kind); check(p, f.name); }
}
for (const t of ['moon', 'candy mountain', 'my bathtub', 'dragon volcano', 'cloud castle', '<b>hi</b>', '🐟', 'x'.repeat(500), null]) { const p = dreamPlace(t); ok(p && p.kind === 'dream' && p.mood, 'dream', t); check(p, t); }
ok(dreamPlace('f u c k').name === 'Secret Spot' && !isRude('Scunthorpe') && !isRude('Bass Lake') && !isRude('Essex'), 'kind words only');

// Rubbish from a broken save must never get through.
const good = makePlace(findPlaces('boise')[0]);
for (const junk of [null, undefined, 5, 'hi', [], {}, { ...good, id: '../x' }, { ...good, kind: 'lava' }, { ...good, name: '<>' }, { ...good, lat: NaN }, { ...good, lon: '5' }, { ...good, kind: 'toString' }]) ok(cleanPlace(junk) === null, 'let junk in', JSON.stringify(junk));
const fixed = cleanPlace({ ...good, name: '<img src=x onerror="a()">Bob\'s "Pond" &lt;', hills: 99, temp: -500, fish: [1, 'bass', '<b>', 'bass'], regions: ['med', 'moon', 'europe'], land: 'cheese', extra: 1, seed: 1.5 });
ok(!/[<>&"]/.test(JSON.stringify(Object.values(fixed).filter((v) => typeof v === 'string')).replace(/"/g, '')) && fixed.hills === 1 && fixed.temp === -1 && fixed.fish.join() === 'bass' && fixed.regions.join() === 'europe' && !('extra' in fixed), 'cleaning', JSON.stringify(fixed));
for (const k of KINDS) ok(KIND_INFO[k].icon && KIND_INFO[k].label && KIND_INFO[k].line && isFinite(waterTemp(10, 10, k)), 'kind', k);
for (let la = -90; la <= 90; la += 2) for (let lo = -180; lo <= 180; lo += 3) for (const salt of [true, false]) ok(regionsAt(la, lo, salt).every((r) => !!REGION_INFO[r].salt === salt), 'region', la, lo);
console.log(bad ? bad + ' PROBLEMS' : 'All good!');
process.exit(bad ? 1 : 0);
