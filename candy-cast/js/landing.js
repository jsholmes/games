// How each kind of fish is brought ashore, the way real anglers do it, gently.
// This file only decides. landing-scene.js acts it out and landing-gear.js makes the nets and tools.
//
//   landingFor(species, sizeIn, place) -> { way, why, gear, habit, words, seconds, big, ... }
//
// place: { id, kind } is enough. The game also knows stand ('bank', 'ledge', 'rail') and high (meters above the water).
//
// The ways:
//   swing   tiny fish: up on the line and into your hand      over    a cold-water fish swung over the ice or the boat's side
//   scoop   a small wooden net, kneeling at the water         net     a long-handled landing net
//   lip     thumb in the lip (their teeth are like sandpaper) grip    a lip-grip tool, for sharp teeth or strong fish
//   glove   a thick glove, for catfish and spiky fish         tail    one hand round the tail, one under the tummy
//   cradle  a soft sling in the water for long fish           drop    a net on a rope, from high up
//   beach   it slides in with a wave                          flat    a wide, shallow net for flat fish and rays
//   slide   over the side of the boat on a wet mat            bill    held by the bill beside you, never lifted
//   leader  a giant, held beside you by the line, never lifted
//   deep    a net on a rope with a little lamp                eel     a deep net, because eels wriggle
//   puff    a round net with room to puff up                  magic   a sparkly net for candy fish

const set = (words) => new Set(words.split(' '));

// ---------- which fish likes which way ----------
const LIP = set('bass smallmouth peacock snook ausbass rockbass crappie kbass barra rainbowbass murraycod goldenperch whitebass sooty');
const TAIL = set('coho sockeye chinook salmon pink masu taimen huchen laketrout permit bonefish jack gt rooster goldtrevally bluetrevally queenfish milkfish kahawai garrick kingfish carp grasscarp koi mahseer dentex amberjack');
const SCOOP = set('trout brook brown cutthroat grayling whitefish golden dolly lenok char ayu chub ide roach rudd shad tench');
const CRADLE = set('pike muskie sturgeon arapaima gar alligator paddlefish megacat wels giantbarb piraiba goliathtiger auslungfish nileperch patooth pinkling kingklip');
const GRIP = set('barracuda bluefish payara tigerfish dorado snakehead gsnakehead wolffish2 piranha blackpiranha lingcod ladyfish seatrout redfish blackdrum striper suzuki asp saratoga arowana cayellow wseabass queensnap onaga opakapaka mangrovejack coraltrout mutton snapper lancet kob ebass bowfin titan sheepshead');
const BLUNT = set('redfish blackdrum striper suzuki asp arowana ladyfish kob ebass'); // strong, but not bitey
const GLOVE = set('catfish bluecat flathead redtail burbot wolffish sharptooth vundu surubim goonch gurnard cabezon duskyflathead lungfish');
const OVER = set('cod atcod pollock haddock ling icefish toothfish marbledcod rockfish chinarock yelloweye bluecod greenling cowcod shortraker tusk blueling hapuku sablefish');
const SLIDE = set('skipjack mahi kingmack cobia albacore wahoo yellowfin opah bluefin bigeye dogtooth bonito tripletail escolar oilfish louvar sickle bluenose');
const BILL = set('sailfish wmarlin swordfish marlin blackmarlin');
const SURF = set('leopard bonnethead catshark dogfish galjoen steenbras kob garrick mullet ebass striper redfish');
const DEEP = set('lantern hatchet dragon fangtooth barreleye viper blobfish lancet angler ratfish footballfish roughy alfonsino spookfish rabbitfish');
const EEL = set('moray eel conger wolfeel elecel knifefish gulper frilled snipeeel oarfish trumpet lungfish frostfish cutlass blackscab snakemack kingsalmon dealfish crestfish giantgren hoki');
const PUFF = set('puffer porcupine lumpfish');
const FLAT_TOP = set('mint ray batray eagleray bluespot motoro gstingray');

// What it does just before you have it: one last habit.
const HABIT = {
  flash: set('mahi sailfish wmarlin marlin blackmarlin'), gulp: set('tarpon arapaima gar alligator lungfish auslungfish bowfin arowana saratoga milkfish'),
  thrash: set('pike muskie dorado barracuda wahoo payara goliathtiger tigerfish kingmack taimen bluefish nileperch'), shake: set('bass smallmouth peacock snook barra murraycod rainbowbass ausbass redfish walleye zander snapper lingcod'),
  still: set('blobfish mola opah lumpfish burbot blackdrum tripletail discus monkfish torpedo flapper'), sing: set('drum gurnard redtail'),
};

// The old ten spots, for when a place has no kind.
const OLD = { dock: 'ledge', river: 'bank', reef: 'rail', flats: 'ledge', kelp: 'rail', amazon: 'ledge', frosty: 'ledge', trench: 'rail', lagoon: 'ledge', ocean: 'rail' };
const KIND = { lake: 'ledge', river: 'bank', jungle: 'ledge', beach: 'bank', rocky: 'ledge', harbour: 'ledge', reef: 'rail', flats: 'ledge', fjord: 'ledge', ice: 'ledge', ocean: 'rail', deep: 'rail', dream: 'ledge' };

// ---------- the nets and tools ----------
// shape: how the ring looks. deep: how deep the bag is (times the ring's width). knot: 'diamond' string or 'square' soft rubber.
const NETS = {
  scoop: { shape: 'drop', frame: 'wood', cord: '#5c6b4e', knot: 'square', deep: .62, thick: .0021 },
  net: { shape: 'round', frame: 'metal', ring: '#2a77c9', cord: '#23352c', knot: 'square', deep: .66, thick: .0025 },
  boat: { shape: 'round', frame: 'metal', ring: '#c9ced3', cord: '#2d7a4a', knot: 'diamond', deep: .72, thick: .0025 },
  flat: { shape: 'wide', frame: 'metal', ring: '#d8dcdf', cord: '#39424a', knot: 'square', deep: .30, thick: .0026 },
  eel: { shape: 'round', frame: 'metal', ring: '#2b2f35', cord: '#46514a', knot: 'diamond', deep: 1.05, thick: .0022 },
  puff: { shape: 'round', frame: 'metal', ring: '#f2a51f', cord: '#2f5f8a', knot: 'square', deep: .80, thick: .0024 },
  magic: { shape: 'heart', frame: 'candy', ring: '#ff7ac8', cord: '#ffe9a8', knot: 'diamond', deep: .72, thick: .0026, sparkle: true },
  drop: { shape: 'round', frame: 'metal', ring: '#3a4148', cord: '#c8b98f', knot: 'diamond', deep: .50, thick: .0026, rope: true },
  deep: { shape: 'round', frame: 'metal', ring: '#3a4148', cord: '#8fb7c8', knot: 'square', deep: .62, thick: .0024, rope: true, lamp: true },
  cradle: { shape: 'sling', frame: 'floats', ring: '#e8762c', cord: '#22303a', knot: 'square', deep: .40, thick: .0026, rope: true },
};

// ---------- the words: coming in, the big moment, up it comes, gently ----------
const WORDS = {
  swing: ['Here it comes!', 'Swing it in!', 'Into your hand!', 'Hello, little one!'], over: ['Nearly there!', 'Up and over!', 'Swing it in!', 'Got it!'],
  scoop: ['Get the net ready!', 'Into the net!', 'Up it comes!', 'Wet hands, gently!'], net: ['Get the net ready!', 'Into the net!', 'Lift!', 'Out comes the hook!'],
  lip: ['Bring it close!', 'Thumb in the lip!', 'Up you come!', 'Hold its tummy too!'], grip: ['Watch those teeth!', 'Clip on the lip grip!', 'Up it comes!', 'Hold its tummy too!'],
  glove: ['Glove on!', 'Get a good grip!', 'Up it comes!', 'Hold its tummy too!'], tail: ['Bring it close!', 'Hold it by the tail!', 'A hand under its tummy!', 'Lift gently!'],
  cradle: ['Get the cradle ready!', 'Into the cradle!', 'Nice and gentle!', 'What a long one!'], drop: ['Down goes the net!', 'Over the net!', 'Pull it up!', 'Got it!'],
  beach: ['Wait for a wave!', 'Slide it in!', 'Onto the wet sand!', 'Lift gently!'], flat: ['Get the wide net!', 'Slide it under!', 'Lift it flat!', 'Got it!'],
  slide: ['Wet mat ready!', 'Slide it aboard!', 'Heave!', 'Quick, a photo!'], bill: ['Easy now!', 'Hold the bill!', 'Keep it in the water!', 'What a fish!'],
  leader: ['Wow, so big!', 'Hold the line!', 'It stays in the water!', 'What a giant!'], deep: ['Down goes the lamp!', 'Over the net!', 'Up from the deep!', 'Look at that!'],
  eel: ['Get the deep net!', 'Into the net!', 'Wriggly!', 'Careful, it is slippery!'], puff: ['Get the net ready!', 'Into the net!', 'It is puffing up!', 'Just a sip of air!'], magic: ['Sparkle net ready!', 'Into the net!', 'It twinkles!', 'So sweet!'],
};

const flatFish = (s) => !!s.fight.flat || (s.swim === 'rajiform') || FLAT_TOP.has(s.id), shark = (s) => /shark|hammerhead|mako|porbeagle|thresher|sevengill|sixgill|goblin|frilled|whitetip|megamouth|sleeper|prickly|sandtiger|sharp7|portdog|falsecat/.test(s.id);
export const isBig = (s, sizeIn) => sizeIn * .0254 > 1.32 || s.weightK * sizeIn * sizeIn * sizeIn > 48;

// The way this fish would like best, if you stood right at the water.
function bestWay(s, L, lb, big) {
  if (big) return BILL.has(s.id) ? 'bill' : CRADLE.has(s.id) || EEL.has(s.id) ? 'cradle' : 'leader';
  if (s.magic) return 'magic';
  if (PUFF.has(s.id) || (s.fight.puff && !DEEP.has(s.id) && !EEL.has(s.id))) return 'puff';
  if (DEEP.has(s.id)) return 'deep';
  if (EEL.has(s.id)) return 'eel';
  if (flatFish(s)) return 'flat';
  if (L < .20 && !GRIP.has(s.id)) return 'swing';
  if (BILL.has(s.id)) return 'bill';
  if (shark(s)) return L > .9 ? 'cradle' : 'tail';
  if (CRADLE.has(s.id)) return L > .62 ? 'cradle' : 'net';
  if (SLIDE.has(s.id)) return L > .55 ? 'slide' : 'net';
  if (OVER.has(s.id)) return lb < 9 ? 'over' : 'net';
  if (GLOVE.has(s.id)) return 'glove';
  if (LIP.has(s.id)) return L < .24 ? 'swing' : 'lip';
  if (SCOOP.has(s.id)) return L > .66 ? 'tail' : 'scoop';
  if (TAIL.has(s.id)) return L < .42 ? 'net' : 'tail';
  if (GRIP.has(s.id)) return 'grip';
  return 'net';
}

export function landingFor(s, sizeIn, place) {
  const p = place || {}, L = sizeIn * .0254, lb = s.weightK * sizeIn * sizeIn * sizeIn, big = isBig(s, sizeIn), stand = p.stand || OLD[p.id] || KIND[p.kind] || 'ledge';
  const high = p.high != null ? p.high : stand === 'rail' ? 1.35 : stand === 'bank' ? .2 : p.kind === 'harbour' ? 1 : .6, beach = p.kind === 'beach', top = flatFish(s);
  let way = bestWay(s, L, lb, big);
  // now see what works from here
  if (beach && !s.magic && way !== 'puff' && way !== 'swing' && way !== 'eel' && L > .32 && (SURF.has(s.id) || shark(s) || big || L > .75) && !(big && BILL.has(s.id))) way = 'beach';
  else if (big && way === 'bill' && (stand === 'rail' || high > .45)) way = 'leader'; // too far down to reach the bill, so you hold the line close to it
  else if (!big) {
    const wall = stand === 'ledge' && high > .82, far = stand === 'rail' || wall;
    if (way === 'slide' && stand !== 'rail') way = L > 1 ? 'cradle' : TAIL.has(s.id) && stand === 'bank' ? 'tail' : 'net';
    if (way === 'scoop' && stand !== 'bank') way = 'net'; // the little net is too short to reach down from a dock
    if (way === 'tail' && stand !== 'bank') way = L > .98 ? 'cradle' : 'net';
    if ((way === 'lip' || way === 'grip' || way === 'glove') && (far || L > .95 || lb > 22)) way = L > .98 ? 'cradle' : 'net';
    if (way === 'net' && L > 1) way = stand === 'bank' ? 'tail' : 'cradle';
    if (wall && ['net', 'flat', 'puff', 'eel', 'scoop'].includes(way) && !top) way = 'drop';
  }
  const kind = way === 'net' ? (stand === 'rail' ? 'boat' : 'net') : way, net = NETS[kind] || null, habit = Object.keys(HABIT).find((k) => HABIT[k].has(s.id)) || (way === 'puff' ? 'puff' : way === 'eel' ? 'wriggle' : s.magic ? 'sparkle' : L > .3 ? 'splash' : 'flick');
  return { way, big, stand, high, top, habit, net, ring: ringFor(way, L, sizeIn, top), glove: way === 'glove' ? '#e08a2a' : null, lit: way === 'deep', words: words(s, way, big), seconds: Math.min(6, (way === 'swing' ? 3.5 : way === 'drop' || way === 'deep' ? 5 : way === 'slide' ? 4.7 : 4.5) + Math.min(.6, L * .4)) };
}
function words(s, way, big) { const w = WORDS[way].slice(); if (big && way !== 'bill' && way !== 'cradle') { w[2] = 'It stays in the water!'; w[3] = 'What a giant!'; } if (way === 'eel' && s.fight.zap) w[3] = 'Rubber gloves for this one!'; if (way === 'leader' && BILL.has(s.id)) w.splice(0, 1, 'Easy now!'); if (way === 'slide' && s.id === 'mahi') w[2] = 'Look at those colors!'; if (way === 'grip' && BLUNT.has(s.id)) w[0] = 'Get the lip grip!'; return w; }
// Half the width and half the length of the ring, in meters. The fish must fit in with a bit to spare.
function ringFor(way, L, inches, top) {
  if (way === 'cradle') return [Math.min(1.75, L * .5 + .12), Math.max(.17, Math.min(.36, L * .2))];
  const a = Math.min(.60, Math.max(.155, L * (way === 'eel' ? .36 : .5) + .055)); // (an eel curls up)
  return [a, top || way === 'flat' ? Math.min(.5, a * .92) : way === 'scoop' ? Math.max(.12, a * .62) : Math.max(.15, a * .80)];
}
export const WAYS = Object.keys(WORDS);
