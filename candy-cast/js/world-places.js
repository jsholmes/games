// Any place in the world becomes a scene here: placeScene(place) gives the same kind of thing as one entry of SPOTS.
// Fresh water is built in world-fresh.js, salt water in world-sea.js, famous sights in world-landmarks.js.
import { FRESH_MAKERS } from './world-fresh.js';
import { SEA_MAKERS } from './world-sea.js';
import { landmark } from './world-landmarks.js';
import { extras } from './world-land.js';

// a place typed in by a player might miss something, so fill the gaps with sensible things
const whole = (p) => Object.assign({ id: 'my_place', name: 'Somewhere', kind: 'lake', temp: 15, land: 'broadleaf', hills: .3, light: 'morning', water: 'green', regions: [], lat: 45, lon: 0, seed: 1, landmark: null }, p);

export function placeScene(p) {
  const place = whole(p), make = FRESH_MAKERS[place.kind] || SEA_MAKERS[place.kind] || FRESH_MAKERS.lake, S = make(place), build = S.build;
  if (S.lamp && !S.lamp.at) S.lamp = Object.assign({}, S.lamp, { at: [-1.45, S.standY + 1.55, -.35] });
  S.build = (c) => { build(c); extras(c, place); if (place.landmark) landmark(c, place); };
  S.place = place; return S;
}
