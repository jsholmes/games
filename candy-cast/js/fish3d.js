// The fish! Each one starts as a photo of the real animal. We wrap the photo around a rounded 3D body,
// turn the fins into thin see-through sheets, add glassy eyes and a mouth that opens, and bend the
// whole thing in the graphics chip so it swims the way that kind of fish really swims.
//
//   const F = createFishFactory(THREE, { envMap });
//   await F.load(['mahi', 'tang']);
//   const M = F.make('mahi');  scene.add(M.group);  M.group.scale.setScalar(lengthInMetres);
//   M.update(dt, { beat: 2, amp: .4, turn: 0, mouthOpen: 0 });
//
// A fish is 1 unit long, nose toward +X, up is +Y.
import { FISH_SHAPES } from './fish-shapes.js';

const NR = 56, NC = 64;              // rings along the body, columns across the fins (build_shapes.py uses the same)
const HERE = import.meta.url;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const easeRing = (t) => 1 - Math.pow(1 - t, 1.55);

// ---------- How each fish is built and how it moves ----------

// Swimming styles. wave = side-to-side swing: a + b*s + c*s*s where s runs from nose (0) to tail (1),
// k = how many bends fit along the body. pec = pectoral fin flap, med = back and belly fins sweeping,
// rip = ripple running along the fins, wing = ray wings.
const STYLES = {
  anguilliform:    { a: .025, b: .02,  c: .085, k: 9.5 },
  shark:           { a: .02,  b: -.05, c: .15,  k: 5.4 },
  subcarangiform:  { a: .02,  b: -.06, c: .15,  k: 5.6 },
  carangiform:     { a: .012, b: -.06, c: .155, k: 5 },
  thunniform:      { a: .006, b: -.055, c: .15, k: 4.3 },
  labriform:       { a: .003, b: -.02, c: .06,  k: 4.5, pec: .85, rip: .25 },
  ostraciiform:    { a: 0,    b: -.03, c: .07,  k: 2.5, pec: .8, rip: .4, med: .15 },
  balistiform:     { a: 0,    b: -.02, c: .05,  k: 4,   pec: .25, rip: .5, med: .5 },
  mola:            { a: 0,    b: -.01, c: .02,  k: 2,   pec: .2,  med: 1 },
  gymnotiform:     { a: .008, b: 0,    c: .03,  k: 6,   rip: 1, pec: .2 },
  rajiform:        { a: 0,    b: 0,    c: .02,  k: 5,   wing: 1 },
  flat:            { a: .012, b: .01,  c: .06,  k: 7.5 },
};
const SWIM = {};
const swimIs = (style, ids) => ids.split(' ').forEach((i) => { SWIM[i] = style; });
swimIs('anguilliform', 'moray gulper oarfish dragon frilled wolffish lancet viper lingcod bowfin');
swimIs('thunniform', 'skipjack albacore yellowfin bluefin mako porbeagle greatwhite swordfish marlin sailfish wmarlin wahoo kingmack');
swimIs('carangiform', 'jack gt cayellow amberjack permit mahi rooster cobia sardine tarpon ladyfish mullet yellowtail bonefish snapper redfish flying gar arowana');
swimIs('labriform', 'parrot sheephead hogfish napoleon garibaldi tang butterfly angel idol opah discus clown lion pumpkinseed bluegill');
swimIs('ostraciiform', 'puffer cotton snowpuff lumpfish angler blobfish');
swimIs('balistiform', 'trigger');
swimIs('mola', 'mola');
swimIs('gymnotiform', 'elecel');
swimIs('rajiform', 'ray batray motoro mint');
swimIs('flat', 'flounder halibut athalibut plaice turbot fluke');
swimIs('shark', 'blacktip bonnethead lemonshark leopard sevengill gshark glowshark goblin sixgill blueshark hammerhead thresher gummyshark sturgeon catfish redtail');
swimIs('anguilliform', 'wolfeel snipeeel'); swimIs('thunniform', 'bigeye bonito blackmarlin'); swimIs('carangiform', 'garrick trumpeter'); swimIs('labriform', 'emperorangel ratfish');
swimIs('ostraciiform', 'footballfish'); swimIs('flat', 'starry'); swimIs('shark', 'tigershark remora');
// The fifty big deep sea fish.
swimIs('shark', 'sleeper megamouth prickly bigthresher gulpershark portdog sandtiger sharp7 falsecat roughshark'); swimIs('labriform', 'rabbitfish spookfish'); swimIs('rajiform', 'flapper torpedo');
swimIs('anguilliform', 'frostfish cutlass blackscab snakemack kingsalmon dealfish crestfish pinkling kingklip giantgren hoki blueling'); swimIs('flat', 'greenhal');
swimIs('carangiform', 'bluenose barrelfish alfonsino queensnap onaga opakapaka oilfish louvar sickle'); swimIs('thunniform', 'escolar');

// How wide a fish is compared with how tall (from in front). 1 = round like a barrel, .25 = thin like a plate.
const WIDE = {};
const wideIs = (w, ids) => ids.split(' ').forEach((i) => { WIDE[i] = w; });
wideIs(.22, 'butterfly idol'); wideIs(.27, 'angel discus hatchet permit'); wideIs(.31, 'tang mahi opah mola payara oarfish');
wideIs(.37, 'bluegill pumpkinseed crappie trigger hogfish piranha pacu arowana'); wideIs(.42, 'yellowtail sheepshead jack tarpon garibaldi dorado rooster gt rking');
wideIs(.5, 'perch bass brook trout brown cutthroat grayling coho sockeye chinook salmon char clown parrot snapper sardine opaleye kbass sheephead napoleon oscar peacock smelt sailfish wmarlin');
wideIs(.6, 'smallmouth walleye carp koi nassau ladyfish seatrout redfish snook bonefish cayellow wseabass pollock haddock kingmack amberjack marlin lancet coelacanth viper moray gulper');
wideIs(.72, 'gar pike muskie grouper mullet barracuda lingcod giantbass atcod cod arapaima elecel wolffish wahoo swordfish dragon barreleye guppy');
wideIs(.82, 'yellowfin skipjack albacore bluefin flying lumpfish icefish cobia bowfin angler frilled goblin hammerhead');
wideIs(.95, 'blacktip bonnethead lemonshark leopard sevengill gshark glowshark sixgill blueshark thresher mako porbeagle greatwhite sturgeon cabezon');
wideIs(1.05, 'catfish redtail blobfish puffer cotton snowpuff');

wideIs(.27, 'emperorangel'); wideIs(.42, 'galjoen'); wideIs(.5, 'redroman steenbras garrick trumpeter blackmarlin'); wideIs(.6, 'kob ratfish wolfeel snipeeel'); wideIs(.82, 'yelloweye'); wideIs(.72, 'chinarock greenling robalo bonito toothfish peacockgrouper'); wideIs(.82, 'marbledcod bigeye remora footballfish'); wideIs(.95, 'tigershark');
wideIs(.95, 'sleeper megamouth prickly bigthresher gulpershark portdog sandtiger sharp7 falsecat'); wideIs(.6, 'rabbitfish spookfish roughshark'); wideIs(1.2, 'monkfish');
wideIs(.4, 'frostfish cutlass blackscab'); wideIs(.31, 'kingsalmon dealfish crestfish'); wideIs(.72, 'snakemack pinkling kingklip giantgren blueling oilfish escolar sablefish skilfish tilefish tusk'); wideIs(.5, 'hoki alfonsino queensnap onaga opakapaka louvar');
wideIs(.6, 'wreckfish hapuku bluenose barrelfish roughy warsaw snowygroup cowcod shortraker'); wideIs(.31, 'sickle'); wideIs(.82, 'patooth');

const SHARKS = 'sleeper megamouth prickly bigthresher gulpershark portdog sandtiger sharp7 falsecat roughshark tigershark blacktip bonnethead lemonshark leopard sevengill gshark glowshark goblin sixgill blueshark hammerhead thresher mako porbeagle greatwhite frilled gummyshark'.split(' ');
const COUNTER = new Set('bigeye bonito blackmarlin garrick kob tigershark skipjack albacore yellowfin bluefin mako porbeagle greatwhite blueshark blacktip lemonshark thresher sailfish marlin wmarlin swordfish kingmack wahoo jack gt permit cayellow amberjack tarpon ladyfish bonefish mullet sardine snook seatrout barracuda flying cobia wseabass rooster smelt coho chinook salmon whitefish yellowtail'.split(' '));
const DEEP = 'blackscab giantgren footballfish snipeeel lantern hatchet dragon fangtooth barreleye gulper angler viper blobfish lancet coelacanth glowshark frilled goblin sixgill oarfish'.split(' ');

// Special touches. gape = how far back the mouth opens, jaw = where the lower jaw ends (from the nose),
// pec = [length, height] of the side fins, teeth = size, silver = how mirror-like, pupil = size of the black of the eye,
// lit = the colours a fish flashes when it is excited, dots = rows of lights, fold = the back fin folds away at speed.
const MORE = {
  // The fifty big deep sea fish, one to a line.
  sleeper: { gape: .08, pec: [.11, .06, -.04] },
  megamouth: { gape: .16, jaw: 0, teeth: 0, pec: [.18, .06, -.05] },
  prickly: { gape: .08, pec: [.12, .07, -.05] },
  bigthresher: { gape: .06, pec: [.2, .05, -.04], pupil: .5 },
  gulpershark: { gape: .06, pec: [.12, .06, -.04], pupil: .5 },
  portdog: { gape: .06, pec: [.12, .06, -.04], pupil: .5 },
  sandtiger: { gape: .1, teeth: .008, pec: [.14, .07, -.05] },
  sharp7: { gape: .08, pec: [.1, .05, -.04], pupil: .5 },
  falsecat: { gape: .08, pec: [.11, .06, -.04] },
  rabbitfish: { gape: .04, silver: .3, pec: [.18, .1, -.03], pupil: .56 },
  spookfish: { gape: .03, jaw: .2, silver: .1, pec: [.16, .09, -.03], pupil: .56 },
  roughshark: { gape: .04, pec: [.14, .06, -.05] },
  flapper: { flatT: .07 },
  torpedo: { flatT: .09 },
  frostfish: { gape: .08, teeth: .006, silver: 1, pec: [.05, .025] },
  cutlass: { gape: .08, teeth: .006, silver: 1, pec: [.05, .025] },
  blackscab: { gape: .09, teeth: .008, silver: .4, pec: [.06, .025] },
  snakemack: { gape: .1, teeth: .006, silver: .7, pec: [.08, .025] },
  kingsalmon: { gape: .04, silver: .9, pec: [.05, .03] },
  dealfish: { gape: .04, silver: .9, pec: [.05, .03] },
  crestfish: { gape: .03, silver: .9, pec: [.06, .03] },
  pinkling: { gape: .07, pec: [.08, .06] },
  kingklip: { gape: .07, pec: [.08, .06] },
  giantgren: { gape: .06, pec: [.1, .05] },
  hoki: { gape: .07, silver: .7, pec: [.11, .04] },
  blueling: { gape: .08, teeth: .005, pec: [.09, .06] },
  wreckfish: { gape: .1, pec: [.13, .09] },
  hapuku: { gape: .1, pec: [.13, .08] },
  bluenose: { gape: .06, silver: .4, pec: [.18, .05] },
  barrelfish: { gape: .06, silver: .2, pec: [.17, .06] },
  roughy: { gape: .1, silver: .2, pec: [.16, .07] },
  alfonsino: { gape: .08, silver: .5, pec: [.16, .06], pupil: .55 },
  sablefish: { gape: .07, silver: .2, pec: [.12, .05] },
  skilfish: { gape: .09, pec: [.12, .08] },
  tilefish: { gape: .06, silver: .2, pec: [.17, .06] },
  warsaw: { gape: .12, pec: [.15, .1] },
  snowygroup: { gape: .1, pec: [.15, .1] },
  queensnap: { gape: .06, silver: .4, pec: [.17, .04] },
  onaga: { gape: .06, silver: .4, pec: [.17, .04] },
  opakapaka: { gape: .06, silver: .5, pec: [.17, .04] },
  oilfish: { gape: .1, teeth: .006, silver: .1, pec: [.1, .04] },
  escolar: { gape: .1, teeth: .006, silver: .1, pec: [.11, .04] },
  patooth: { gape: .1, teeth: .006, pec: [.15, .11] },
  louvar: { gape: .02, silver: .5, pec: [.14, .05] },
  sickle: { gape: .05, silver: .5, pec: [.24, .05] },
  cowcod: { gape: .1, pec: [.15, .1] },
  shortraker: { gape: .08, pec: [.15, .1] },
  greenhal: { darkUnder: 1 },   // dark on both sides, not just on top
  monkfish: { swim: { a: 0, b: -.03, c: .08, k: 3, wing: .25 }, swimName: 'rajiform', flatT: .1 },   // seen from above, like a ray; its tail does the pushing
  tusk: { gape: .07, pec: [.1, .07] },
  emperorangel: { pec: [.13, .07], gape: .03 }, tigershark: { gape: .12, pec: [.17, .07, -.05] }, trumpeter: { gape: .05, silver: .4, pec: [.13, .05] }, galjoen: { gape: .04, silver: .35, pec: [.15, .06] },
  redroman: { gape: .05, pec: [.2, .06] }, garrick: { gape: .1, silver: .8, pec: [.13, .035] }, kob: { gape: .07, silver: .7, pec: [.15, .045] }, steenbras: { gape: .05, silver: .6, pec: [.16, .045] },
  chinarock: { gape: .08, pec: [.13, .1] }, yelloweye: { gape: .06, pec: [.13, .09] }, greenling: { gape: .05, pec: [.14, .11] }, starry: {}, wolfeel: { gape: .05, teeth: .006, pec: [.07, .06], silver: .1 },
  toothfish: { gape: .1, teeth: .006, pec: [.15, .11] }, marbledcod: { gape: .08, pec: [.17, .14] }, robalo: { gape: .06, pec: [.12, .06] }, bigeye: { silver: .7, fold: .6, pec: [.27, .035, .02] },
  blackmarlin: { jaw: .26, silver: .5, lit: 'bill', fold: .5, pec: [.17, .03, -.05] }, bonito: { silver: .8, gape: .09, teeth: .005, pec: [.1, .035] }, remora: { gape: .05, pec: [.1, .035] },
  ratfish: { gape: .04, silver: .3, pec: [.18, .1, -.03], pupil: .56 }, snipeeel: { silver: .15, pec: [.012, .01] }, footballfish: { silver: .06, teeth: .02, rods: [{ x: .80, to: [.17, .05], bend: .12, r: .0065, blob: .02, glow: .13 }], pec: [.07, .08] },
  peacockgrouper: { gape: .08, pec: [.13, .09] },
  mahi: { silver: .5, lit: 'mahi', fold: .7, pec: [.085, .04, .045] },
  sailfish: { jaw: .12, silver: .5, lit: 'bill', fold: 1, sail: 1, pec: [.13, .02, 0] },
  marlin: { jaw: .26, silver: .5, lit: 'bill', fold: .6, pec: [.17, .03, -.05] },
  wmarlin: { jaw: .26, silver: .5, lit: 'bill', fold: .6, pec: [.16, .03, -.05] },
  swordfish: { jaw: .25, silver: .4, pec: [.08, .03, -.09] },
  goblin: { silver: .1, jaw: .11, teeth: .009, pec: [.1, .06, -.04], pupil: .6 },
  sturgeon: { gape: .06, jaw: .05, pec: [.1, .05, -.03] },
  yellowfin: { silver: .7, fold: .6, pec: [.27, .035, .073] }, bluefin: { silver: .7, fold: .6, pec: [.18, .035, 0] },
  albacore: { silver: .7, fold: .5, pec: [.4, .03, 0] }, skipjack: { silver: .8, fold: .6, pec: [.13, .04, -.01] },
  jack: { silver: .7, pec: [.2, .035, .02] }, gt: { pec: [.22, .035], silver: .7 }, permit: { silver: .8, pec: [.15, .06, .035] },
  rooster: { pec: [.17, .03], silver: .7 }, opah: { silver: .5, pec: [.1, .07, .2] }, cayellow: { silver: .6, pec: [.14, .035] }, amberjack: { silver: .6, pec: [.07, .04, -.035] },
  tarpon: { gape: .1, silver: 1, pec: [.13, .03] }, ladyfish: { gape: .07, silver: 1 }, bonefish: { silver: 1 }, sardine: { silver: 1 }, mullet: { silver: .8, pec: [.09, .045, -.015] },
  smelt: { silver: .9, pec: [.12, .03, -.01] }, hatchet: { silver: .8, spark: 1, bite: .12, pupil: .62, pec: [.10, .05, -.02] }, lantern: { silver: .6, spark: 1, pupil: .55, pec: [.09, .045, 0] },
  wahoo: { silver: .8, gape: .1, teeth: .006, pec: [.1, .03, 0] }, kingmack: { silver: .9, gape: .09, teeth: .006, pec: [.09, .035, -.02] },
  barracuda: { gape: .13, teeth: .012, silver: .6, pec: [.08, .03] }, oarfish: { silver: .8, pec: [.02, .014] },
  arowana: { gape: .09, silver: .8, pec: [.17, .03, .005] }, payara: { gape: .13, teeth: .032, silver: .9, pec: [.18, .045, .03] }, dorado: { gape: .09, teeth: .008, silver: .5 },
  flying: { silver: .8, wings: [.05, .67], pec: null }, cobia: { pec: [.16, .05, -.045] },
  bass: { gape: .12, pec: [.1, .06, -.02] }, smallmouth: { gape: .1, pec: [.1, .075, -.01] }, grouper: { gape: .12, pec: [.21, .12, .01] }, nassau: { gape: .1, pec: [.12, .06] }, giantbass: { gape: .1 },
  pike: { gape: .13, teeth: .007 }, muskie: { gape: .13, teeth: .007, pec: [.08, .04, -.03] }, gar: { gape: .2, teeth: .005, pec: [.07, .04, -.02] }, walleye: { gape: .09, eyeshine: 1 },
  lingcod: { gape: .12, teeth: .008, pec: [.12, .07] }, cabezon: { gape: .1, pec: [.15, .09] }, icefish: { gape: .16, pec: [.13, .07] },
  lion: { pec: [.36, .2], pecSpiky: 1 }, catfish: { gape: .06, pec: [.11, .035, -.025] }, redtail: { gape: .09, pec: [.13, .05] },
  moray: { gape: .1, teeth: .008, pec: null }, wolffish: { gape: .08, teeth: .012, pec: [.09, .07] }, arapaima: { gape: .06, pec: [.09, .03] },
  salmon: { silver: .6, pec: [.155, .035, .005] }, char: { pec: [.12, .035, .005] },
  elecel: { gape: .05, pec: [.035, .025, -.005] },
  piranha: { gape: .07, teeth: .01, silver: .5, pec: [.13, .05, .02] }, coelacanth: { silver: .1, pec: [.15, .09, -.04], pupil: .6 },
  gulper: { silver: .08, pec: [.018, .012], tailLight: 1 }, dragon: { silver: .12, teeth: .012, pec: null, spark: 1, rods: [{ x: .925, down: 1, to: [.035, -.075], bend: -.03, r: .0022, blob: .0055, glow: .05 }] },
  viper: { teeth: .023, spark: 1, silver: .4, pec: [.07, .03, -.02], rods: [{ x: .765, to: [.17, .06], bend: .075, r: .0022, blob: .0048, glow: .045 }] }, fangtooth: { silver: .06, teeth: .05, pec: [.13, .08, -.01] },
  angler: { silver: .06, teeth: .03, rods: [{ x: .80, to: [.20, .035], bend: .15, r: .0055, blob: .017, glow: .13 }], pec: [.07, .08] }, lancet: { teeth: .016, silver: .7, pec: [.15, .035, -.05] }, barreleye: { silver: .15, barrel: 1, pec: [.2, .09, -.05] },
  glowshark: { silver: .08, belly: 1, pec: [.1, .06, -.035], pupil: .5 }, frilled: { silver: .08, jaw: 0, teeth: .007, pec: [.08, .055, -.03] }, sixgill: { silver: .08, pec: [.13, .075, -.05], pupil: .46 }, hammerhead: { hammer: [.125, .036] }, bonnethead: { hammer: [.085, .045] },
  mola: { gape: .02, pec: [.12, .1, .02] }, puffer: { puff: .34, spines: .055, gape: .035, pec: [.11, .1], pupil: .58 },
  lumpfish: { gape: .05, pec: [.12, .1] }, tang: { gape: .025, pec: [.13, .06] }, trigger: { gape: .03, pec: [.08, .06] },
  parrot: { pec: [.15, .07], gape: .04 }, angel: { pec: [.15, .07], gape: .03 }, butterfly: { pec: [.15, .06], gape: .02 }, idol: { pec: [.15, .05], gape: .02 },
  napoleon: { pec: [.13, .06], gape: .06 }, sheephead: { pec: [.14, .07] }, hogfish: { pec: [.12, .08, .04] }, garibaldi: { pec: [.17, .09], gape: .04 },
  clown: { pec: [.2, .13], gape: .04 }, discus: { pec: [.15, .07], gape: .025 }, blobfish: { silver: .05, pec: [.17, .15, -.03], pupil: .56 },
  halibut: {}, flounder: {}, athalibut: {}, mint: { flatT: .075, pupil: .74 }, ray: { flatT: .085 }, batray: { flatT: .085 }, motoro: { flatT: .07 },
  gummy: { pupil: .74, pec: [.17, .1], gape: .05 }, jbean: { pupil: .74, pec: [.17, .1], gape: .07 }, taffy: { pupil: .74, pec: [.13, .06], gape: .06 },
  cotton: { pupil: .74, puff: .36, pec: [.14, .1], gape: .035 }, snowpuff: { pupil: .74, puff: .36, spines: .03, pec: [.13, .1], gape: .035 },
  aurora: { pec: [.24, .12], gape: .05, pupil: .74, lit: 'aurora' }, gummyshark: { gape: .1, pupil: .74 }, rking: { pupil: .74, pec: [.24, .12], gape: .06, lit: 'rainbow' },
  snapper: { pec: [.21, .05, 0] },
  guppy: { gape: .03, pec: [.09, .05, 0] }, bluegill: { gape: .05, pec: [.24, .05, .14] }, pumpkinseed: { gape: .05, pec: [.14, .07, .02] },
  crappie: { gape: .08, silver: .4, pec: [.15, .06, .02] }, bowfin: { gape: .08, pec: [.11, .06, -.025] },
  trout: { gape: .07, silver: .35, pec: [.135, .035, -.005] }, brook: { gape: .09, pec: [.08, .035, .045] }, brown: { gape: .08, pec: [.1, .04, -.015] },
  whitefish: { gape: .035, silver: .8, pec: [.11, .025, -.01] }, cutthroat: { gape: .08, pec: [.125, .035, -.01] }, grayling: { gape: .035, silver: .4, pec: [.085, .025, .007] },
  coho: { gape: .08, silver: .7, pec: [.12, .025, -.01] }, sockeye: { gape: .09, silver: .1, pec: [.1, .045, -.02] }, chinook: { gape: .08, silver: .7, pec: [.1, .045, -.04] },
  redfish: { pec: [.12, .06, .02] },
  sheepshead: { pec: [.27, .05, .04] },
  atcod: { pec: [.11, .05, -.015] },
  pollock: { pec: [.1, .04, 0] },
  snook: { pec: [.08, .05, -.01] },
  seatrout: { pec: [.1, .045, -.02] },
  greatwhite: { pec: [.17, .07, -.03] },
  tilapia: { wide: .4, gape: .04, pec: [.2, .05, 0] }, frontosa: { wide: .4, gape: .04, pec: [.16, .06, 0] }, zebracichlid: { wide: .5, gape: .04, pec: [.14, .06, 0] },
  sharptooth: { wide: .9, gape: .06, pec: [.09, .045, -.01], swim: STYLES.anguilliform }, vundu: { wide: .95, gape: .06, pec: [.09, .045, -.01], swim: STYLES.anguilliform },
  lungfish: { wide: .85, gape: .06, pec: [.15, .012, -.01], swim: STYLES.anguilliform }, auslungfish: { wide: .75, gape: .06, pec: [.13, .055, -.01] },
  yellowfish: { wide: .6, gape: .03, silver: .4, pec: [.11, .045, -.005] }, elephantnose: { wide: .42, gape: .015, pec: [.12, .05, 0] },
  murraycod: { wide: .75, gape: .1, pec: [.12, .07, -.02] }, goldenperch: { wide: .5, gape: .07, pec: [.13, .06, 0] }, ausbass: { wide: .48, gape: .07, pec: [.13, .05, 0] },
  sooty: { wide: .5, gape: .05, pec: [.13, .055, 0] }, saratoga: { wide: .42, gape: .09, silver: .6, pec: [.16, .035, 0] },
  surubim: { wide: .85, gape: .1, pec: [.1, .045, -.01] }, piraiba: { wide: .9, gape: .09, pec: [.12, .045, -.01] },
  jaguar: { wide: .45, gape: .06, pec: [.15, .08, 0] }, rainbowbass: { wide: .5, gape: .1, teeth: .004, pec: [.14, .06, 0] },
  angelfish: { wide: .22, gape: .025, silver: .4, pec: [.15, .06, 0] }, wolffish2: { wide: .8, gape: .08, teeth: .007, pec: [.11, .05, 0] },
  blackpiranha: { wide: .36, gape: .07, teeth: .01, silver: .4, pec: [.13, .05, 0] },
  ebass: { wide: .55, gape: .08, silver: .7, pec: [.12, .045, 0] }, gilthead: { wide: .45, gape: .05, silver: .7, pec: [.2, .045, 0] }, ballan: { wide: .5, gape: .04, pec: [.13, .07, 0] },
  opaleye: { gape: .04, pec: [.14, .06] }, rockfish: { gape: .09, pec: [.17, .08] }, kbass: { gape: .1, pec: [.14, .06] }, wseabass: { gape: .09, silver: .5, pec: [.11, .045] },
  // fish of Europe and the Atlantic coast of America
  mackerel: { swim: STYLES.thunniform, swimName: 'thunniform', wide: .72, silver: .7, fold: .5, pec: [.09, .025, .01] }, garfish: { wide: .7, gape: .2, jaw: .01, teeth: .004, silver: .8, pec: [.045, .02] },
  conger: { swim: STYLES.anguilliform, swimName: 'anguilliform', wide: .85, gape: .06, pec: [.045, .025] }, ling: { swim: STYLES.anguilliform, swimName: 'anguilliform', wide: .75, pec: [.09, .035] },
  plaice: { swim: STYLES.flat, swimName: 'flat' }, turbot: { swim: STYLES.flat, swimName: 'flat' }, fluke: { swim: STYLES.flat, swimName: 'flat' }, eagleray: { swim: STYLES.rajiform, swimName: 'rajiform', flatT: .085 },
  redmullet: { wide: .6, gape: .04, pec: [.12, .04] }, gurnard: { wide: .85, gape: .06, pec: null }, johndory: { wide: .3, gape: .09, pec: [.08, .05] }, cuckoo: { swim: STYLES.labriform, swimName: 'labriform', wide: .5, gape: .05, pec: [.12, .07] },
  catshark: { swim: STYLES.shark, swimName: 'shark', shark: true, wide: .95, gape: .08, jaw: .055, teeth: 0, pec: null }, dogfish: { swim: STYLES.shark, swimName: 'shark', shark: true, wide: .95, gape: .08, jaw: .055, teeth: 0, pec: null },
  dusky: { wide: .62, gape: .1, pec: [.13, .09] }, goliathgrouper: { wide: .8, gape: .1, pec: [.17, .1] }, bseabass: { gape: .1, pec: null }, tautog: { wide: .55, gape: .05, pec: null },
  dentex: { wide: .48, silver: .4, pec: [.2, .045] }, bluefish: { swim: STYLES.carangiform, swimName: 'carangiform', wide: .55, gape: .09, teeth: .005, silver: .7, pec: [.11, .04] }, scup: { wide: .38, gape: .04, silver: .6, pec: [.25, .05] },
  blackdrum: { wide: .5, gape: .05, pec: [.2, .06] }, mutton: { wide: .45, pec: [.12, .06] }, tripletail: { wide: .4, pec: [.12, .06] }, porcupine: { swim: STYLES.ostraciiform, swimName: 'ostraciiform', wide: 1, puff: .34, spines: .05, gape: .035, pec: [.12, .11], pupil: .62 },
  nurse: { shark: true, wide: .95, swim: STYLES.shark, swimName: 'shark', gape: .09, jaw: .035, teeth: 0, pec: null }, whitetip: { shark: true, wide: .95, swim: STYLES.shark, swimName: 'shark', gape: .1, jaw: .04, teeth: .005, pec: null }, zebrashark: { shark: true, wide: .95, swim: STYLES.shark, swimName: 'shark', gape: .08, jaw: .03, teeth: 0, pec: null },
  trumpet: { wide: .7, gape: .035, pec: [.035, .02] }, squirrelfish: { wide: .5, gape: .05, pec: [.12, .05], pupil: .62 }, emperor: { wide: .42, gape: .06, pec: [.17, .05] },
  coraltrout: { wide: .6, gape: .09, pec: [.12, .07] }, mangrovejack: { wide: .5, gape: .09, pec: [.17, .05] }, batfish: { wide: .24, gape: .03, pec: [.11, .07] },
  bluetrevally: { wide: .42, swim: STYLES.carangiform, swimName: 'carangiform', silver: .3, pec: [.24, .035] }, goldtrevally: { wide: .42, swim: STYLES.carangiform, swimName: 'carangiform', silver: .4, pec: [.25, .04] },
  milkfish: { wide: .6, swim: STYLES.carangiform, swimName: 'carangiform', silver: .8, gape: .035, pec: [.11, .03] }, dogtooth: { wide: .75, swim: STYLES.thunniform, swimName: 'thunniform', silver: .6, gape: .11, teeth: .007, fold: .6, pec: [.16, .035] },
  queenfish: { wide: .37, swim: STYLES.carangiform, swimName: 'carangiform', silver: .5, gape: .08, pec: [.11, .04] }, kingfish: { wide: .65, swim: STYLES.carangiform, swimName: 'carangiform', silver: .5, pec: [.11, .04] },
  madai: { wide: .5, pec: [.2, .05], gape: .05 }, ausnapper: { wide: .45, pec: [.22, .05], gape: .05 }, duskyflathead: { wide: 1, gape: .07, pec: [.09, .08] },
  kahawai: { wide: .55, swim: STYLES.carangiform, swimName: 'carangiform', silver: .5, pec: [.11, .04] }, bluecod: { wide: .8, pec: [.1, .08], gape: .06 }, suzuki: { wide: .55, silver: .4, gape: .08, pec: [.12, .045] },
  picasso: { wide: .37, swim: STYLES.balistiform, swimName: 'balistiform', gape: .025, pec: [.07, .06] }, titan: { wide: .4, swim: STYLES.balistiform, swimName: 'balistiform', gape: .035, pec: [.09, .08] }, clowntrigger: { wide: .4, swim: STYLES.balistiform, swimName: 'balistiform', gape: .03, pec: [.08, .06] },
  bluespot: { flatT: .075 },
  laketrout: { gape: .09, silver: .3, pec: [.11, .04, -.02] }, whitebass: { gape: .06, silver: .6, pec: [.12, .04, 0] }, striper: { gape: .1, silver: .6, pec: [.11, .045, -.01] },
  alligator: { gape: .13, teeth: .006, wide: .8, pec: [.07, .04, -.02] }, paddlefish: { jaw: .33, wide: .72, pupil: .6, pec: [.09, .04, -.03] }, bluecat: { gape: .06, wide: .9, pec: [.11, .04, -.025] }, flathead: { gape: .09, wide: 1, pec: [.09, .04, -.025] },
  drum: { gape: .05, silver: .4, pec: [.16, .05, .01] }, rockbass: { gape: .1, pec: [.13, .07, 0] }, golden: { gape: .08, pec: [.11, .035, -.005] }, dolly: { gape: .1, pec: [.11, .035, -.02] }, pink: { gape: .08, silver: .7, pec: [.1, .035, -.02] },
  burbot: { gape: .09, wide: .85, pec: [.12, .06, -.01] }, redear: { gape: .04, wide: .37, pec: [.2, .06, .03] }, shad: { gape: .06, silver: .9, pec: [.12, .03, -.01] }, roach: { gape: .035, silver: .7, pec: [.11, .04, -.01] },
  bream: { gape: .035, wide: .37, silver: .6, pec: [.14, .04, -.01] }, tench: { gape: .035, wide: .6, pec: [.12, .06, -.02] }, rudd: { gape: .035, silver: .6, pec: [.12, .04, -.01] }, eperch: { gape: .08, pec: [.13, .05, 0] },
  zander: { gape: .1, teeth: .007, eyeshine: 1, pec: [.1, .05, -.01] }, wels: { gape: .09, wide: .95, pupil: .55, pec: [.1, .05, -.02] }, barbel: { gape: .04, wide: .65, pec: [.12, .04, -.02] }, chub: { gape: .05, wide: .62, silver: .5, pec: [.12, .035, -.01] }, ide: { gape: .04, silver: .4, pec: [.12, .04, -.02] },
  asp: { gape: .07, wide: .5, silver: .7, pec: [.11, .035, -.01] }, gudgeon: { gape: .04, wide: .75, pec: [.12, .06, 0] }, eel: { swim: STYLES.anguilliform, swimName: 'anguilliform', wide: .85, gape: .04, pec: [.035, .022, 0] },
  huchen: { gape: .08, wide: .6, pec: [.1, .035, -.01] }, taimen: { gape: .08, wide: .65, pec: [.11, .035, 0] }, lenok: { gape: .06, wide: .55, pec: [.09, .04, 0] }, masu: { gape: .09, silver: .5, wide: .48, pec: [.12, .04, 0] },
  ayu: { gape: .08, silver: .5, wide: .5, pec: [.1, .03, 0] }, mahseer: { gape: .04, wide: .65, pec: [.13, .05, 0] }, grasscarp: { gape: .035, wide: .62, pec: [.13, .05, 0] }, crucian: { gape: .035, wide: .42, pec: [.14, .05, 0] },
  snakehead: { swim: STYLES.anguilliform, swimName: 'anguilliform', gape: .09, teeth: .005, wide: .8, pec: [.11, .06, 0] }, gsnakehead: { swim: STYLES.anguilliform, swimName: 'anguilliform', gape: .09, teeth: .005, wide: .75, pec: [.12, .06, 0] }, megacat: { gape: .05, wide: .7, silver: .4, pec: [.12, .035, 0] },
  giantbarb: { gape: .05, wide: .6, pec: [.12, .06, 0] }, barra: { gape: .08, wide: .48, silver: .5, pec: [.12, .05, 0] }, nileperch: { gape: .09, wide: .5, silver: .5, pec: [.12, .06, 0] }, archer: { gape: .08, wide: .37, silver: .4, pec: [.19, .035, 0] },
  gstingray: { swim: STYLES.rajiform, swimName: 'rajiform', flatT: .07 }, knifefish: { swim: STYLES.gymnotiform, swimName: 'gymnotiform', gape: .08, wide: .3, silver: .6, pec: [.11, .035, 0] },
  rohu: { gape: .03, wide: .55, pec: [.12, .04, 0] }, tinfoil: { gape: .035, wide: .36, silver: .6, pec: [.14, .04, 0] }, goonch: { gape: .06, wide: 1.05, pec: [.13, .06, 0] },
  tigerfish: { gape: .07, teeth: .014, wide: .5, silver: .6, pec: [.11, .03, 0] }, goliathtiger: { gape: .08, teeth: .02, wide: .52, silver: .5, pec: [.12, .035, 0] },
};
const CANDY = { gummy: 1, jbean: 2, taffy: 3, mint: 4, cotton: 5, snowpuff: 6, aurora: 7, gummyshark: 8, rking: 9 };

function traitsOf(id) {
  const m = MORE[id] || {}, shark = SHARKS.includes(id);
  return Object.assign({
    swim: STYLES[SWIM[id]] || STYLES.subcarangiform, swimName: SWIM[id] || 'subcarangiform', wide: WIDE[id] || .5, shark, deep: DEEP.includes(id), candy: CANDY[id] || 0,
    gape: shark ? .115 : .07, jaw: shark ? .055 : 0, teeth: shark ? .006 : 0, pec: shark ? null : [.13, .05], silver: .25, pupil: .5, puff: 0, spines: 0, flatT: .055,
  }, m);
}

// ---------- The outline of one fish, read from the table (or drawn by hand for candy fish) ----------

function readShape(raw) {
  const u = 1e-4, k = 1 / (raw.xs - raw.xt), n = raw.top.length;
  const s = { view: raw.view, a: raw.a, xt: raw.xt, xs: raw.xs, tb: raw.tb, k, raw, pairs: (raw.pairs || []).map((p) => p.map((v) => v * u)),
    top: raw.top.map((v) => v * u), bot: raw.bot.map((v) => v * u), ft: raw.ft.map((v) => v * u), fb: raw.fb.map((v) => v * u),
    photo: !!raw.file, lip: raw.lip ? raw.lip.map((v) => v * u) : null, eye: raw.eye, mouth: raw.mouth, pec: raw.pec, gill: raw.gill, back: raw.back, belly: raw.belly, lum: raw.lum, gain: raw.gain };
  s.x0 = raw.view === 'top' ? raw.xt : Math.max(raw.xt, raw.tb - .022);
  s.ringX = (t) => s.x0 + (raw.xs - .001 - s.x0) * easeRing(t);
  s.xRing = (x) => 1 - Math.pow(1 - clamp((x - s.x0) / (raw.xs - .001 - s.x0)), 1 / 1.55);
  const at = (arr, f) => { f = clamp(f) * (arr.length - 1); const i = Math.min(arr.length - 2, Math.floor(f)); return lerp(arr[i], arr[i + 1], f - i); };
  // the body rounds off softly where it slips into the tail fin
  const cap = (x) => raw.view === 'top' ? 1 : Math.sqrt(Math.max(.03, 1 - Math.pow(1 - clamp((x - s.x0) / .04), 2)));
  const TB = (x, w) => { const f = s.xRing(x), t = at(s.top, f), b = at(s.bot, f), m = (t + b) / 2, k = cap(x); return w ? m + (t - m) * k : m + (b - m) * k; };
  s.T = (x) => TB(x, 1); s.B = (x) => TB(x, 0);
  s.FT = (x) => at(s.ft, (x - raw.xt) / (raw.xs - raw.xt)); s.FB = (x) => at(s.fb, (x - raw.xt) / (raw.xs - raw.xt));
  let c = 0, h = 0; for (let i = 0; i < n; i++) { c += s.top[i] + s.bot[i]; h = Math.max(h, s.top[i] - s.bot[i]); }
  s.yc = raw.view === 'top' ? 0 : c / n / 2; s.hMax = h / 2;
  s.X = (x) => (x - (raw.xt + raw.xs) / 2) * k; s.Y = (y) => (y - s.yc) * k; s.V = (y) => .5 + y / raw.a;
  return s;
}

// ---------- Building the 3D shapes ----------

class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; this.k = []; this.g = []; this.ix = []; }
  get count() { return this.p.length / 3; }
  // k = [what part this is, and three numbers that part needs]; g = [ridge 0..1, thickness, up-down 0..1]
  add(x, y, z, nx, ny, nz, u, v, k, g) {
    const l = Math.hypot(nx, ny, nz) || 1;
    this.p.push(x, y, z); this.n.push(nx / l, ny / l, nz / l); this.uv.push(u, v); this.k.push(k[0], k[1] || 0, k[2] || 0, k[3] || 0); this.g.push(g ? g[0] : 0, g ? g[1] : 0, g ? g[2] : .5);
    return this.count - 1;
  }
  tri(a, b, c) { this.ix.push(a, b, c); }
  quad(a, b, c, d) { this.ix.push(a, b, c, a, c, d); }
  grid(rows, cols, id, flip) { for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) { const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1); flip ? this.quad(a, d, c, b) : this.quad(a, b, c, d); } }
  done(THREE) {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('uv', F(this.uv, 2)); g.setAttribute('aK', F(this.k, 4)); g.setAttribute('aG', F(this.g, 3));
    g.setIndex(this.ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), .85);
    return g;
  }
}
// What the first number of aK means:
const BODY = 0, JAW = 1, MOUTH = 2, EYE = 3, SPINE = 4, TOOTH = 5, LURE = 6, STALK = 7, TUBE = 8;      // solid parts
const MEDIAN = 0, PAIRED = 1, PEC = 2, TAIL = 3, GLOW = 4, FLUFF = 5, GLASS = 6;                        // see-through parts

// Everything about the rounded body: give it a place along the fish and an angle around it, get a point back.
function makeBody(S, tr) {
  const xs = S.xs, w0 = tr.wide * S.hMax;
  const front = tr.jaw;
  const cx = S.photo && S.mouth && !tr.hammer ? clamp(S.mouth[0], xs - .42, xs - Math.max(front, 0) - .018) : xs - Math.max(tr.gape, front + .02);      // corner of the mouth
  const noseY = (S.T(xs - .004) + S.B(xs - .004)) / 2;
  let my = S.mouth ? S.mouth[1] : noseY - .01, mx = S.mouth ? S.mouth[0] : xs - .03;
    const mouthY = (x) => {
    let y;
    if (S.lip && !tr.shark && x > cx) { const f = clamp((x - S.lip[0]) / (S.lip[1] - S.lip[0])) * (S.lip.length - 3), i = Math.min(S.lip.length - 4, Math.floor(f)); y = lerp(S.lip[2 + i], S.lip[3 + i], f - i); } else
    if (tr.shark) y = S.mouth && S.photo ? lerp(my, S.B(xs - front) + .006, clamp((x - mx) / (xs - front - mx))) : S.B(x) + .16 * (S.T(x) - S.B(x));
    else y = tr.jaw ? lerp(my, S.B(xs - front) + .004, clamp((x - mx) / (xs - front - mx))) : lerp(noseY, my, clamp((xs - x) / Math.max(.02, xs - mx), 0, 1));
    const lo = S.B(x) + (S.T(x) - S.B(x)) * .1, hi = S.B(x) + (S.T(x) - S.B(x)) * .72;
    y = clamp(y, lo, hi);
    return front ? lerp(S.B(x), y, smooth(xs - front, xs - front - .03, x)) : y;
  };
  const JM = 8, M = 13;                                   // the mouth sits on column 8 of 13
  const width = (x) => {
    const hh = (S.T(x) - S.B(x)) / 2, d = (xs - x) / (xs - S.x0);           // 0 nose .. 1 tail
    const prof = Math.pow(clamp(d / .3), .55) * (d < .34 ? 1 : lerp(1, .13, smooth(.34, 1.05, d)));
    let w = lerp(tr.wide * hh, w0 * prof, .5);
    if (tr.wide < .5) w = Math.max(w, hh * tr.wide);
    return Math.min(w, hh * Math.max(1.25, tr.wide * 1.3)) * smooth(S.x0 - .004, S.x0 + .05, x) + .0006;
  };
  const phiM = (x) => {
    if (front && x > xs - front + .002) return Math.PI - .0004;      // under a long snout the skin closes up again
    const base = Math.PI * JM / M, f = clamp((S.T(x) - mouthY(x)) / Math.max(1e-4, S.T(x) - S.B(x)));
    return lerp(base, Math.acos(1 - 2 * clamp(f, .02, .998)), smooth(cx - .12, cx - .01, x));
  };
  const phiOf = (x, j) => { const m = phiM(x); return j <= JM ? m * j / JM : m + (Math.PI - m) * (j - JM) / (M - JM); };
  const round = clamp(tr.wide * .55, .12, .5);
  const point = (x, phi, side, o) => {
    const t = S.T(x), b = S.B(x), h = (t - b) / 2, c = Math.cos(phi), sn = Math.max(0, Math.sin(phi));
    const belly = tr.shark ? .72 : .9, back = tr.wide > .7 ? .95 : 1.12;
    const w = width(x) * Math.pow(sn, c < 0 ? belly : back) * (1 - .16 * c * (tr.shark ? .4 : 1));
    o.x = S.X(x); o.y = S.Y((t + b) / 2 + h * c); o.z = side * w * S.k;
    // the photo is wrapped: mostly straight from the side, but it eases round the back and belly so it never smears
    const vv = (1 - round) * c + round * (1 - 2 * phi / Math.PI), inset = Math.min(h * .06, .004);
    o.u = x; o.v = S.V((t + b) / 2 + (h - inset) * vv);
    return o;
  };
  const A = {}, B2 = {}, C = {}, D = {};
  const normal = (x, phi, side, o) => {
    const e = .004, x1 = Math.min(xs - .0012, x + e), x0 = Math.max(S.x0, x - e), p0 = Math.max(.001, phi - .05), p1 = Math.min(Math.PI - .001, phi + .05);
    point(x0, phi, side, A); point(x1, phi, side, B2); point(x, p0, side, C); point(x, p1, side, D);
    const ax = B2.x - A.x, ay = B2.y - A.y, az = B2.z - A.z, bx = D.x - C.x, by = D.y - C.y, bz = D.z - C.z;
    o.nx = (ay * bz - az * by) * -side; o.ny = (az * bx - ax * bz) * -side; o.nz = (ax * by - ay * bx) * -side;
    if (phi < .02) { o.nz = 0; o.ny = Math.abs(o.ny) + 1e-6; } if (phi > Math.PI - .02) { o.nz = 0; o.ny = -Math.abs(o.ny) - 1e-6; }
    return o;
  };
  // find the angle where the photo lands at height y (used to put the eye in exactly the right place)
  const phiAt = (x, y) => { let a = .02, b = Math.PI - .02; const v = S.V(y), o = {}; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; point(x, m, 1, o); if (o.v > v) a = m; else b = m; } return (a + b) / 2; };
  return { width, mouthY, phiOf, point, normal, phiAt, JM, M, cx, front };
}

function buildSide(THREE, S, tr, lite) {
  const G = new Builder(), F = new Builder(), Bd = makeBody(S, tr), step = lite ? 2 : 1, o = {}, q = {};
  const { JM, M, cx } = Bd, rings = []; for (let i = 0; i < NR; i += step) rings.push(i / (NR - 1)); if (rings[rings.length - 1] !== 1) rings.push(1);
  // Slide the nearest ring onto the corner of the mouth so the mouth splits in the right place.
  let rc = 0, best = 9; rings.forEach((t, i) => { const d = Math.abs(S.ringX(t) - cx); if (d < best) { best = d; rc = i; } });
  const RX = rings.map((t, i) => i === rc ? cx : S.ringX(t));
  const vert = (i, j, side, part) => {
    const x = RX[i], ph = Bd.phiOf(x, j); Bd.point(x, ph, side, o); Bd.normal(x, ph, side, q);
    const c = Math.cos(ph), hh = (S.T(x) - S.B(x)) / 2 * S.k, w = Bd.width(x) * S.k;
    return G.add(o.x, o.y, o.z, q.nx, q.ny, q.nz, o.u, o.v, [part, S.X(cx), S.Y(Bd.mouthY(cx)), side], [Math.pow(Math.abs(c), 5) * clamp(w / hh * 1.3), Math.min(hh, w), (1 - c) / 2]);
  };
  const nose = [];
  for (const side of [1, -1]) {
    const up = [], lo = [];
    for (let i = 0; i < RX.length; i++) {
      up.push([]); lo.push([]);
      for (let j = 0; j <= M; j++) { if (i >= rc && j > JM) continue; up[i][j] = vert(i, j, side, BODY); }
      if (i >= rc) for (let j = JM; j <= M; j++) lo[i][j] = vert(i, j, side, JAW);
    }
    nose.push([up[RX.length - 1], lo[RX.length - 1]]);
    const face = (a, b, c, d) => side > 0 ? G.quad(a, d, c, b) : G.quad(a, b, c, d);
    for (let i = 0; i < RX.length - 1; i++) for (let j = 0; j < M; j++) {
      if (i < rc) { const e = (ii, jj) => ii === rc && jj > JM ? lo[ii][jj] : up[ii][jj]; face(e(i, j), e(i + 1, j), e(i + 1, j + 1), e(i, j + 1)); }
      else if (j >= JM && Bd.front && RX[i] > S.xs - Bd.front - .004) continue;
      else { const e = j < JM ? up : lo; face(e[i][j], e[i + 1][j], e[i + 1][j + 1], e[i][j + 1]); }
    }
  }
  // Close the tip of the nose and the chin, so a blunt fish has no little hole in front.
  for (let j = 0; j < M; j++) { if (j >= JM && Bd.front) break; const w = j < JM ? 0 : 1; G.quad(nose[0][w][j], nose[1][w][j], nose[1][w][j + 1], nose[0][w][j + 1]); G.quad(nose[0][w][j], nose[0][w][j + 1], nose[1][w][j + 1], nose[1][w][j]); }
  // Inside of the mouth: a roof and a floor that meet at the back.
  const depth0 = S.X(cx), deep = S.X(S.xs) - depth0;
  for (const part of [BODY, JAW]) {
    const ids = [];
    for (let i = rc; i < RX.length && !(Bd.front && RX[i] > S.xs - Bd.front + .004); i++) {
      const row = [];
      for (let c = 0; c <= 4; c++) {
        const s = c / 2 - 1; Bd.point(RX[i], Bd.phiOf(RX[i], JM), 1, o);
        const room = Math.abs((part === BODY ? S.T(RX[i]) : S.B(RX[i])) - Bd.mouthY(RX[i])) * S.k * .45, y = o.y + (part === BODY ? 1 : -1) * (1 - s * s) * Math.min(o.z * .35, room) * smooth(0, .3, (o.x - depth0) / deep);
        row.push(G.add(o.x, y, o.z * s * .985, 0, part === BODY ? -1 : 1, 0, o.u, o.v, [MOUTH, S.X(cx), S.Y(Bd.mouthY(cx)), part === JAW ? 1 : 0], [clamp((o.x - depth0) / deep), .02, Math.abs(s)]));
      }
      ids.push(row);
    }
    G.grid(ids.length, 5, (i, j) => ids[i][j], part !== BODY);
  }
  // Dark skin inside each cheek, so you never see right through an open mouth from the side.
  for (const side of [1, -1]) {
    const ids = []; for (let i = rc; i < RX.length; i++) {
      const f = (RX[i] - cx) / Math.max(.001, S.xs - (Bd.front || 0) - cx); if (f > .6) break;
      Bd.point(RX[i], Bd.phiOf(RX[i], JM), side, o); ids.push([0, 1].map((w) => G.add(o.x, o.y, o.z * (.86 - f * .55), 0, 0, side, o.u, o.v, [MOUTH, S.X(cx), S.Y(Bd.mouthY(cx)), w], [f * .5, .02, 0])));
    }
    G.grid(ids.length, 2, (i, j) => ids[i][j], side > 0);
  }
  if (tr.teeth) {
    const n = Math.round(clamp(.16 / tr.teeth, 5, 13));
    for (const side of [1, -1]) for (const part of [0, 1]) for (let i = 0; i < n; i++) {
      const f = (i + (part ? .8 : .3)) / n, x = lerp(cx + tr.gape * .15, S.xs - tr.jaw - .008, f);
      Bd.point(x, Bd.phiOf(x, JM), side, o); if (Math.abs(o.z) < .0045) continue;
      const L = tr.teeth * (.55 + .45 * Math.sin(i * 7.3 + part) ** 2) * (part ? .85 : 1) * (tr.teeth > .02 && (i > n - 4) ? 1.5 : 1), dir = part ? 1 : -1, r = L * .17 + .0008, z = o.z * .94, base = G.count;
      for (const [a, b] of [[r, 0], [-r * .5, r], [-r * .5, -r]]) G.add(o.x + a, o.y - dir * L * .12, z + b, a, 0, b, o.u, o.v, [TOOTH, S.X(cx), S.Y(Bd.mouthY(cx)), part], [0, .01, 0]);
      G.add(o.x - L * .22, o.y + dir * L, z * .97, -.2, dir, 0, o.u, o.v, [TOOTH, S.X(cx), S.Y(Bd.mouthY(cx)), part], [1, .01, 0]);
      for (let c = 0; c < 3; c++) { G.tri(base + c, base + (c + 1) % 3, base + 3); G.tri(base + c, base + 3, base + (c + 1) % 3); }
    }
  }
  if (tr.hammer) buildHammer(G, S, tr, Bd); else if (S.eye) for (const side of [1, -1]) eyeAt(G, S, Bd, tr, side);
  if (tr.spines) buildSpines(G, S, Bd, tr);
  for (const rod of tr.rods || []) buildRod(G, F, S, rod);
  if (tr.barrel) buildBarrel(G, F, S, Bd);
  buildFins(F, S, Bd, tr, lite);
  if (tr.candy === 5) buildFluff(F, S, Bd);
  return { body: G.done(THREE), fins: F.done(THREE) };
}

function dome(G, S, c, n, r, uv, side) {          // a glassy bump, centre c, facing n
  const t1 = norm(cross([0, 1, 0], n)), t2 = cross(n, t1), rows = [];
  for (let i = 0; i <= 4; i++) {
    const a = i / 4, row = [];
    for (let j = 0; j <= 14; j++) {
      const th = j / 14 * Math.PI * 2, dx = Math.cos(th) * a, dy = Math.sin(th) * a, h = Math.sqrt(1 - a * a * .96) * .42 - .13;
      const P = [0, 1, 2].map((m) => c[m] + (t1[m] * dx + t2[m] * dy + n[m] * h) * r), N = [0, 1, 2].map((m) => t1[m] * dx * .75 + t2[m] * dy * .75 + n[m] * Math.sqrt(1.05 - a * a));
      const e = uv(dx, dy);
      row.push(G.add(P[0], P[1], P[2], N[0], N[1], N[2], e[0], e[1], [EYE, dx, dy, side], [0, .02, .3]));
    }
    rows.push(row);
  }
  G.grid(5, 15, (i, j) => rows[i][j], false);
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

function eyeAt(G, S, Bd, tr, side) {
  const [ex, ey, er] = S.eye, o = {}, ph = Bd.phiAt(ex, ey); Bd.point(ex, ph, side, o); const c = [o.x, o.y, o.z]; Bd.normal(ex, ph, side, o);
  dome(G, S, c, norm([o.nx, o.ny * .6, o.nz]), er * S.k * 1.12, (dx, dy) => [ex + side * dx * er * 1.1, S.V(ey + dy * er * 1.1)], side);
}

// The wide head of a hammerhead: a flat wing across the nose with an eye at each end.
function buildHammer(G, S, tr, Bd) {
  const [hw, ht] = tr.hammer, xc = S.xs - .062, yy = (S.T(xc) + S.B(xc)) / 2 + .006, rows = [], n = 22, bon = hw < .1;
  for (let i = 0; i <= n; i++) {
    const s = i / n * 2 - 1, as = Math.abs(s), row = [], end = Math.pow(Math.max(0, 1 - Math.pow(as, bon ? 2.2 : 9)), .5);
    const chord = (bon ? .062 : .05 + .012 * as) * end + .001, sweep = bon ? -.055 * as * as : -.05 * as * as + .008 * Math.cos(s * 9) * (1 - as), th = ht * .5 * end * (1 - .3 * as);
    for (let j = 0; j <= 12; j++) {
      const a = j / 12 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), x = xc + sweep + ca * chord, y = yy + sa * th;
      const v = lerp(S.B(xc), S.T(xc), clamp(.5 + sa * .42));
      row.push(G.add(S.X(x), S.Y(y), s * hw * S.k, ca * .6, sa * 1.3, s * Math.pow(as, 6) * 2, xc - .02 + ca * .03, S.V(v), [BODY, 0, 0, Math.sign(s)], [.35, .02, .5 - sa * .5]));
    }
    rows.push(row);
  }
  G.grid(n + 1, 13, (i, j) => rows[i][j], true);
  const r = bon ? .0085 : .0095;
  for (const side of [1, -1]) dome(G, S, [S.X(xc + (bon ? -.03 : -.04)), S.Y(yy + .001), side * hw * .985 * S.k], norm([.25, .1, side]), r * S.k, (dx, dy) => [S.eye ? S.eye[0] + dx * .008 : .9, S.V(S.eye ? S.eye[1] + dy * .008 : 0)], side);
}

function buildSpines(G, S, Bd, tr) {
  const o = {}, n = 150;
  for (let i = 0; i < n; i++) {
    const f = (i + .5) / n, x = lerp(S.tb + .1, S.xs - .1, (i * .618034) % 1), ph = Math.acos(1 - 2 * clamp(f, .03, .97)), side = i % 2 ? 1 : -1;
    Bd.point(x, ph, side, o); Bd.normal(x, ph, side, o); const N = norm([o.nx, o.ny, o.nz]), t1 = norm(cross(N, [.3, .9, .2])), t2 = cross(N, t1), b = G.count, r = .0042;
    for (let c = 0; c < 3; c++) { const a = c * 2.0944, d = [0, 1, 2].map((m) => (t1[m] * Math.cos(a) + t2[m] * Math.sin(a))); G.add(o.x + d[0] * r, o.y + d[1] * r, o.z + d[2] * r, N[0] + d[0], N[1] + d[1], N[2] + d[2], o.u, o.v, [SPINE, 0, tr.spines, side], [0, .02, .5]); }
    G.add(o.x, o.y, o.z, N[0], N[1], N[2], o.u, o.v, [SPINE, 1, tr.spines, side], [0, .02, .5]);
    for (let c = 0; c < 3; c++) G.tri(b + c, b + (c + 1) % 3, b + 3);
  }
}

// A thin fishing rod or whisker with a glowing blob on the end, like the anglerfish has.
// x = where it grows from, to = [forward, up] from there to the tip, bend = how much it bows, r = thickness.
function buildRod(G, F, S, rod) {
  const n = 12, base = rod.down ? S.B(rod.x) + .006 : S.T(rod.x) - .006, pts = [], w = rod.down ? .5 : 1;
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([S.X(rod.x + rod.to[0] * t), S.Y(base + rod.to[1] * t + Math.sin(t * Math.PI * .9) * rod.bend), 0]); }
  const rows = pts.map((p, i) => { const q = pts[Math.min(n, i + 1)], o = pts[Math.max(0, i - 1)], d = norm([q[0] - o[0], q[1] - o[1], 0]), r = lerp(rod.r, rod.r * .45, i / n), row = [];
    for (let j = 0; j <= 6; j++) { const a = j / 6 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); row.push(G.add(p[0] - d[1] * c * r, p[1] + d[0] * c * r, s * r, -d[1] * c, d[0] * c, s, rod.x - .02, S.V(lerp(S.B(rod.x), S.T(rod.x), rod.down ? .2 : .75)), [STALK, i / n * w, 0, 0], [0, .01, .2])); } return row; });
  G.grid(n + 1, 7, (i, j) => rows[i][j], false);
  const e = pts[n], R = rod.blob, ball = [];
  for (let i = 0; i <= 8; i++) { const row = []; for (let j = 0; j <= 12; j++) { const a = i / 8 * Math.PI, b = j / 12 * Math.PI * 2, m = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; row.push(G.add(e[0] + m[0] * R, e[1] + m[1] * R * 1.2, m[2] * R, m[0], m[1], m[2], .5, .5, [LURE, w, 0, 0], [0, .02, .5])); } ball.push(row); }
  G.grid(9, 13, (i, j) => ball[i][j], true);
  glowAt(F, e[0], e[1], 0, rod.glow, w);
}
// The barreleye: two green eyes like little barrels, looking up through a see-through head.
function buildBarrel(G, F, S, Bd) {
  const x0 = .655, x1 = .945, o = {};
  for (const side of [1, -1]) {
    const c = [S.X(.80), S.Y(S.T(.80) - .012), side * .030], up = norm([.10, 1, side * .06]), t1 = norm(cross(up, [0, 0, 1])), t2 = cross(up, t1), H = .072, R = .028, rows = [];
    // [how far up, how wide, which way it faces]: the tube first, then a round green lens on top
    const prof = [[0, .92, 0], [.35, 1, 0], [.55, 1, 0], [.6, 1.05, .1], [.7, 1.05, .2], [.80, 1, .4], [.92, .88, .6], [1.02, .62, .8], [1.08, .3, .95], [1.1, .001, 1]];
    for (const [h, w, f] of prof) { const row = []; for (let j = 0; j <= 16; j++) { const a = j / 16 * Math.PI * 2, d = [0, 1, 2].map((m) => t1[m] * Math.cos(a) + t2[m] * Math.sin(a)), P = [0, 1, 2].map((m) => c[m] + up[m] * h * H + d[m] * w * R), N = [0, 1, 2].map((m) => d[m] * (1 - f) + up[m] * f); row.push(G.add(P[0], P[1], P[2], N[0], N[1], N[2], .74, S.V(0), [TUBE, h, 0, side], [0, .02, .3])); } rows.push(row); }
    G.grid(prof.length, 17, (i, j) => rows[i][j], false);
  }
  const rows = [], n = 20, m = 18;
  for (let i = 0; i <= n; i++) {
    const a = i / n, x = lerp(x0, x1, a), low = S.T(x) - .016, rise = Math.pow(Math.sin(Math.PI * Math.pow(a, .82)), .62) * .098 + .012, line = lerp(S.T(x0), S.T(x1), Math.pow(a, .9)), top = Math.max(S.T(x) - .002, line - .035 + rise), W = Math.max(Bd.width(x) * S.k * 1.0, .004) * (.98 + .12 * Math.sin(Math.PI * a)), row = [];
    for (let j = 0; j <= m; j++) { const b = (j / m * 2 - 1) * Math.PI * .5; row.push([S.X(x), S.Y(low + (top - low) * Math.pow(Math.cos(b), .8)), Math.sin(b) * W]); }
    rows.push(row);
  }
  const ids = rows.map((row, i) => row.map((p, j) => { const u = rows[Math.min(n, i + 1)][j], d = rows[Math.max(0, i - 1)][j], l = row[Math.max(0, j - 1)], q = row[Math.min(m, j + 1)], N = cross(u.map((v, k) => v - d[k]), q.map((v, k) => v - l[k])).map((v) => -v); return F.add(p[0], p[1], p[2], N[0], N[1], N[2], .8, S.V(0), [GLASS, i / n, j / m, 0], [0, .02, .5]); }));
  F.grid(n + 1, m + 1, (i, j) => ids[i][j], false);
}
function glowAt(F, x, y, z, r, w = 1) {
  const b = F.count; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.add(x, y, z, 0, 0, 1, .5, .5, [GLOW, a, c, r], [w, .02, .5]);
  F.quad(b, b + 1, b + 2, b + 3);
}

function buildFins(F, S, Bd, tr, lite) {
  const X = [], nc = lite ? 32 : NC; for (let i = 0; i < nc; i++) X.push(lerp(S.xt, S.xs, i / (nc - 1)));
  // k = [part, how far out 0..1, distance from the body, side]. Rows run from inside the body to the fin's edge.
  const pad = .004;
  const strip = (x0, x1, base, edge, rows, part, side, z0, lift, from) => {
    const xs = X.filter((x) => x > x0 && x < x1); xs.unshift(x0); xs.push(x1); const ids = [];
    let run = []; const flush = () => { if (run.length > 2) F.grid(run.length, rows + 1, (i, j) => run[i][j], false); run = []; };
    for (const x of xs) {
      const b = base(x), e = edge(x), up = e > b, tall = Math.abs(e - b);
      const row = []; for (let j = 0; j <= rows; j++) {
        const t = j / rows, y = lerp(b, e, t);
        row.push(F.add(S.X(x), S.Y(y) + (lift ? lift(x) : 0), z0 ? z0(x) * side : 0, 0, 0, side || 1, x, S.V(y), [part, t, (y - (from ? from(x) : b)) * S.k, side], [clamp((x - S.xt) / (S.xs - S.xt)), .004, up ? 1 : 0]));
      }
      const fin = Math.abs(e - (up ? S.T(x) : S.B(x))) - pad, had = run.length; run.push(row);
      if (fin < .005) { if (had < 2) run = [row]; else { flush(); run = [row]; } }
    }
    flush();
  };
  const inT = (x) => S.T(x) - Math.min(.012, (S.T(x) - S.B(x)) * .22), inB = (x) => S.B(x) + Math.min(.012, (S.T(x) - S.B(x)) * .22);
  const topEdge = (x) => Math.max(inT(x), S.FT(x) + pad);
  if (tr.wings && S.photo) {        // a flying fish: the big fins in the photo become a pair of wings
    const [a, b] = tr.wings; strip(b, S.xs - .02, inT, topEdge, 4, MEDIAN, 0);
    for (const side of [1, -1]) strip(a, b, (x) => x < S.tb + .08 ? Math.min(.05, topEdge(x) - .001) : inT(x), topEdge, 8, PAIRED, side, () => Bd.width(b - .05) * S.k * .75, () => -.02, (x) => S.T(Math.max(x, b - .2)) - .012);
  } else strip(S.tb, S.xs - .02, inT, topEdge, 4, MEDIAN, 0);
  // belly side, leaving out the fins that come in pairs
  let at = S.tb; for (const p of S.pairs) { if (p[0] > at) strip(at, p[0], inB, (x) => Math.min(inB(x), S.FB(x) - pad), 4, MEDIAN, 0); at = Math.max(at, p[1]); }
  if (at < Bd.cx - .03) strip(at, Bd.cx - .015, inB, (x) => Math.min(inB(x), S.FB(x) - pad), 3, MEDIAN, 0);
  for (const p of S.pairs) for (const side of [1, -1]) {
    // find where on the round belly this fin grows from
    const xm = (p[2] + p[3]) / 2, want = Bd.width(xm) * S.k * (tr.shark ? .6 : .34), o = {}; let ph = Math.PI - .02; while (ph > 1.7) { Bd.point(xm, ph, 1, o); if (o.z >= want) break; ph -= .03; }
    const root = { z: Math.min(want, o.z), up: o.y - S.Y(S.B(xm)) }; const rootY = (x) => S.B(x) + .004;      // start right at the skin, so no strip of belly shows twice
    strip(p[0], p[1], rootY, (x) => Math.min(rootY(x), S.FB(x) - pad), 4, PAIRED, side, (x) => .94 * Math.min(root.z, Bd.width(x) * S.k * (tr.shark ? .6 : .34)), (x) => Math.min(root.up, (S.T(x) - S.B(x)) * S.k * .16));
  }
  // tail
  const cols = lite ? 8 : 14, rows = lite ? 8 : 14, T = []; for (let i = 0; i <= cols; i++) {
    const x = lerp(S.tb + .004, S.xt - .002, i / cols), hi = tr.wings && S.photo ? Math.min(.05, S.FT(x) + pad) : S.FT(x) + pad, lo = S.FB(x) - pad, row = [];
    for (let j = 0; j <= rows; j++) { const y = lerp(lo, hi, j / rows); row.push(F.add(S.X(x), S.Y(y), 0, 0, 0, 1, x, S.V(y), [TAIL, i / cols, S.X(x), 0], [0, .004, j / rows])); }
    T.push(row);
  }
  F.grid(cols + 1, rows + 1, (i, j) => T[i][j], false);
  if (tr.pec && S.pec) {
    const [L, H, rise = 0] = tr.pec, [px, py0] = S.pec, o = {}, py = clamp(py0, S.B(px) + .012, S.T(px) - .02), na = tr.pecSpiky ? 12 : 8, nb = tr.pecSpiky ? 12 : 8;
    const ph = Bd.phiAt(px, py);
    for (const side of [1, -1]) {
      Bd.point(px, ph, side, o); const bx = o.x, by = o.y, bz = o.z + side * .0015, R = [];
      for (let i = 0; i <= na; i++) { const row = [], a = i / na; for (let j = 0; j <= nb; j++) {
        const b = j / nb * 2 - 1, half = H * (.16 + .84 * Math.pow(a, .8)) * .5, dx = -a * L * (1 - .1 * b * b), dy = b * half + a * rise - a * a * H * .15;
        row.push(F.add(bx, by, bz, 0, 0, side, px + dx, S.V(clamp(py + dy, S.B(px + dx) + .006, S.T(px + dx) - .006)), [PEC, dx * S.k, dy * S.k, side], [a, .003, b * .5 + .5]));
      } R.push(row); }
      F.grid(na + 1, nb + 1, (i, j) => R[i][j], side < 0);
    }
  }
}

// Cotton candy fluff: many see-through layers, each a little further out, each a little more wispy.
function buildFluff(F, S, Bd) {
  const o = {}, L = 9, nr = 22, M = 11;
  for (let l = 1; l <= L; l++) for (const side of [1, -1]) {
    const R = [], t = l / L; for (let i = 0; i <= nr; i++) { const row = [], x = lerp(S.tb - .01, S.xs - .002, easeRing(i / nr)), face = 1 - .75 * smooth(S.xs - .13, S.xs - .03, x);
      for (let j = 0; j <= M; j++) { const ph = lerp(.001, Math.PI - .001, j / M); Bd.point(x, ph, side, o); Bd.normal(x, ph, side, o); const N = norm([o.nx, o.ny, o.nz]), eyeGap = S.eye ? smooth(S.eye[2] * 1.1, S.eye[2] * 3, Math.hypot(x - S.eye[0], (o.v - S.V(S.eye[1])) * S.a)) : 1, d = t * .058 * face * eyeGap - (1 - eyeGap) * .004;
        row.push(F.add(o.x + N[0] * d, o.y + N[1] * d, o.z + N[2] * d, N[0], N[1], N[2], o.u, o.v, [FLUFF, t, d, side], [0, .02, j / M])); } R.push(row); }
    F.grid(nr + 1, M + 1, (i, j) => R[i][j], side > 0);
  }
}

// Flat fish and rays: a wide disc with real thickness, seen from above in the photo.
function buildTop(THREE, S, tr, lite) {
  const G = new Builder(), F = new Builder(), nx = lite ? 30 : 60, nz = lite ? 14 : 26, ray = tr.swim.wing;
  const L = S.xs - S.xt, xsAt = (i) => lerp(S.xt, S.xs - .0015, 1 - Math.pow(1 - i / nx, 1.35));
  const hi = (x) => S.FT(x) + .003, lo = (x) => S.FB(x) - .003;
  let span = 0; for (let i = 0; i < NC; i++) span = Math.max(span, S.ft[i], -S.fb[i]);
  const thick = (x, y) => {
    const w = (hi(x) - lo(x)) / 2, mid = (hi(x) + lo(x)) / 2, core = ray ? w : Math.max(.004, (S.T(x) - S.B(x)) / 2), cm = ray ? mid : (S.T(x) + S.B(x)) / 2, s = Math.abs(y - cm) / core;
    const along = clamp((x - S.tb) / (S.xs - S.tb)), pf = Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(along, ray ? .8 : .9) * .97 + .015)), .65);
    const bodyT = ray ? tr.flatT * pf * (Math.exp(-Math.pow((y - mid) / (span * .34), 2)) * .85 + .15 * (1 - s)) : tr.flatT * pf * Math.sqrt(Math.max(0, 1 - s * s));
    return Math.min(ray ? w * .8 : 1, Math.max(bodyT, x < S.tb + .05 ? Math.min(w * .8, .006) * (1 - s * s * .9) : 0)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(y - mid) / Math.max(.001, w - .004)), ray ? 3 : 6))) + .0007;
  };
  const P = (x, y, up) => [S.X(x), (up > 0 ? .66 : -.34) * thick(x, y) * S.k, -y * S.k];
  for (const up of [1, -1]) {
    const R = []; for (let i = 0; i <= nx; i++) { const x = xsAt(i), row = [], a = lo(x), b = hi(x); for (let j = 0; j <= nz; j++) {
      const y = lerp(a, b, .5 - .5 * Math.cos(j / nz * Math.PI)), e = .005, p = P(x, y, up), p1 = P(x + e, y, up), p2 = P(x, y + e, up), p0 = P(x - e, y, up), p3 = P(x, y - e, up);
      const n = cross(p1.map((v, m) => v - p0[m]), p2.map((v, m) => v - p3[m])), sg = n[1] * up < 0 ? -1 : 1;
      row.push(G.add(p[0], p[1], p[2], n[0] * sg, n[1] * sg, n[2] * sg, x, S.V(y), [BODY, 0, 0, up], [0, thick(x, y) * S.k, up > 0 ? 0 : 1]));
    } R.push(row); }
    G.grid(nx + 1, nz + 1, (i, j) => R[i][j], up < 0);
  }
  if (S.eye) for (const m of ray ? [1, -1] : [1]) {
    const [ex, ey0, er0] = S.eye, ey = ey0 * m, er = Math.max(er0, .008), p = P(ex, ey, 1);
    dome(G, S, [p[0], p[1] + er * .15, p[2]], norm([.1, 1, ray ? -m * 1.1 : 0]), er * S.k * 1.1, (dx, dy) => [ex + dx * er, S.V(ey + dy * er)], 1);
  }
  S.span = span * S.k;
  if (tr.candy === 5) buildFluff(F, S);
  return { body: G.done(THREE), fins: null };
}

// ---------- Bending and swimming (this part runs in the graphics chip) ----------

const VERT_HEAD = /* glsl */`
attribute vec4 aK; attribute vec3 aG;
uniform float uPh, uT, uAmp, uTurn, uMouth, uPuff, uFold, uPec, uOpen, uSpan, uFlutter;
uniform vec4 uW, uW2, uP;   // uW: swing a,b,c and k. uW2: pec, med, ripple, wing. uP: puff centre x,y, puff size, tail base x
varying vec4 vK; varying vec3 vG; varying vec3 vRest; varying float vNose;
void spin(inout vec2 v, float a){ float c=cos(a), s=sin(a); v=vec2(c*v.x-s*v.y, s*v.x+c*v.y); }
void swim(inout vec3 p, inout vec3 n, float lag){
  float s = .5 - p.x, ph = uPh - uW.w*s - lag, sn = sin(ph), cs = cos(ph);
  float e = (uW.x + uW.y*s + uW.z*s*s) * uAmp, de = (uW.y + 2.*uW.z*s) * uAmp;
  float off = e*sn, slope = de*sn - e*uW.w*cs;
#ifdef TOPVIEW
  p.y += off; float a = atan(slope); spin(n.xy, -a);
  float r = abs(p.z)/uSpan, fl = uAmp*uSpan*.62*uW2.w, wp = uPh - 3.2*s - r*.9;
  p.y += fl*pow(r,1.7)*(sin(wp)+.12); float dz = fl*1.7*pow(r,.7)/uSpan*sin(wp)*sign(p.z);
  n = normalize(vec3(n.x + n.y*fl*pow(r,1.7)*-3.2*cos(wp), n.y, n.z - n.y*dz));
  p.z *= 1. - .12*uAmp*uW2.w*r*abs(sin(wp));
  slope = 0.; off = 0.;
#endif
  float u = p.x - .12, b = atan(slope) + uTurn*1.25*u, z0 = p.z;
  float cb = cos(b), sb = sin(b);
  p.x = p.x - uTurn*uTurn*.26*u*u*u + z0*sb;
  p.z = off - uTurn*.625*u*u + z0*cb;
  n = vec3(n.x*cb + n.z*sb, n.y, -n.x*sb + n.z*cb);
}
void inflate(inout vec3 p, inout vec3 n){
  if(uP.z<=0.) return; float q = (p.x-uP.x)/uP.z, r = uP.z*sqrt(max(0.,1.-q*q)); vec2 d = p.yz-vec2(uP.y,0.); float l = length(d)+1e-5;
  float R = max(r, l), k = uPuff*smoothstep(0.,.35,1.-q*q); p.yz = vec2(uP.y,0.) + d/l*mix(l, R, k);
  n = normalize(mix(n, normalize(vec3(q*.9, d/l*sqrt(max(.05,1.-q*q)))), k*.9));
}
`;
const VERT_BODY = /* glsl */`
vec3 p = position, n = normal; float kd = aK.x; vRest = p;
if (kd==1. || ((kd==2.||kd==5.) && aK.w>.5)) { vec2 d = p.xy-aK.yz; float a = -uMouth*.62*smoothstep(-.004,.03,d.x); spin(d,a); p.xy = aK.yz+d; spin(n.xy,a); }
if (kd!=6.&&kd!=7.) inflate(p,n);
if (kd==4.) p += normalize(mix(vec3(-1.,0.,0.)+n*.35, n, smoothstep(0.,.8,uPuff))) * aK.y * aK.z * mix(.35,1.,uPuff);
if (kd==7.||kd==6.) { float w = sin(uT*1.7)*.02*aK.y; p.y += w; p.z += sin(uT*1.1)*.03*aK.y*aK.y; }
swim(p,n,0.);
vK = aK; vG = aG; vNose = normal.x;
`;
const VERT_FINS = /* glsl */`
vec3 p = position, n = normal; float kd = aK.x, lag = 0.; vRest = p; vec2 bill = vec2(0.);
if (kd==0.) {
  float t = aK.y, d = aK.z, s = .5-p.x, up = aG.z;
  float f = up*uFold*smoothstep(0.,.12,p.x-uP.w); p.y -= d*f*.86; p.x -= d*f*.75;
  float rp = sin(uPh*1.0 - 26.*s)*uW2.z*uAmp*1.3 + sin(uT*2.3 - 17.*s + up*2.)*.05*uFlutter;
  float md = sin(uPh)*uW2.y*(.35+uAmp)*.72;
  float a = t*(rp + md); p.z += abs(d)*sin(a); p.y -= d*(1.-cos(a)); n = normalize(vec3(-cos(uPh-26.*s)*uW2.z*uAmp*t*.8,0.,1.)); lag = t*.5;
} else if (kd==1.) {
  float d = aK.z, a = ((aG.z>.5 ? .42+.8*uPec : .62+.25*uPec) + .06*sin(uT*1.9+p.x*20.)*uFlutter)*aK.w; p.z += abs(d)*sin(a); p.y -= d*(1.-cos(a)); n = vec3(0., sin(a)*aK.w, cos(a)*aK.w); n.z = abs(n.z); 
} else if (kd==2.) {
  float a = (.16 + uPec*1.05)*uOpen + uW2.x*(.5+.5*sin(uPh))*(.4+uAmp)*.95 + .05*sin(uT*2.1)*uFlutter, sd = aK.w; vec3 d = vec3(aK.y, aK.z, 0.);
  float r = -d.x; a += sin(uPh-r*9.)*uW2.x*.35*r*5.; float ca = cos(a), sa = sin(a);
  float tw = (uW2.x*.5*cos(uPh)+uPec*.45); d.yz = vec2(d.y*cos(tw), d.y*sin(tw)*sd);
  p += vec3(d.x*ca, d.y - r*.18*uPec, r*sa*sd + d.z); n = normalize(vec3(sa, sin(tw)*.6, ca*sd));
} else if (kd==3.) { lag = aK.y*.75; float w = sin(uPh-2.6-aG.z*2.)*.0; n = vec3(0.,0.,1.); }
else if (kd==4.) { p.y += sin(uT*1.7)*.02*aG.x; p.z += sin(uT*1.1)*.03*aG.x*aG.x; bill = aK.yz*aK.w; }
if (kd!=3.&&kd!=4.) { if(uP.z>0.){ vec3 q=p; vec3 m=n; inflate(q,m); if(kd==5.){ q=p-normal*aK.z; m=normal; inflate(q,m); q+=m*aK.z*(1.+uPuff*.25); } p=q; n=m; } }
swim(p,n,lag);
vK = aK; vG = aG; vNose = normal.x;
`;

// ---------- Colour and shine ----------

const FRAG_HEAD = /* glsl */`
varying vec4 vK; varying vec3 vG; varying vec3 vRest; varying float vNose;
uniform float uT, uWet, uLit, uSilver, uPupil, uGain, uLitKind, uBellyGlow, uEyeshine; uniform vec2 uShade; uniform vec3 uGlow; uniform float uSpark; uniform vec4 uBox;
float gH, gH0; vec3 gGlow, gTilt; float gRough; float gMetal; float gCoat;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float noise3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float lumOf(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
vec3 rainbow(float t){ return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67))); }
vec3 bend(vec3 vp, vec3 N, vec2 dh){ vec3 sx=dFdx(vp), sy=dFdy(vp), r1=cross(sy,N), r2=cross(N,sx); float det=dot(sx,r1); vec3 g=sign(det)*(dh.x*r1+dh.y*r2); return normalize(abs(det)*N-g); }
vec3 excited(vec3 c, float f){         // the electric colours a fish flashes when it is fired up
  if(uLit<=.001) return c; float l=lumOf(c); vec3 s=max(vec3(0.),mix(vec3(l),c,1.7));
  float skin=step(vK.x,1.5)*ONBODY;
  if(uLitKind<1.5){ float n1=noise3(vRest*vec3(150.,150.,14.)), n2=noise3(vRest*vec3(16.,16.,3.)); float sp=smoothstep(.70,.86,n1)*smoothstep(.25,.6,n2)*skin; vec3 up=vec3(.0,.34,.52), mid=vec3(.08,.62,.26), lo=vec3(1.,.70,.03);
    vec3 m=mix(mix(up,mid,smoothstep(.05,.35,f)),lo,smoothstep(.4,.72,f)); vec3 r=mix(s,m*(l*2.4+.08),.5); r=mix(r,vec3(.02,.30,.9),sp*.75); gGlow+=uLit*(m*.05+sp*vec3(0.,.10,.42)*.5+m*pow(n2,3.)*.25*(.6+.4*sin(uT*5.+vRest.x*14.))); return mix(c,r,uLit); }
  if(uLitKind<2.5){ float st=max(smoothstep(.004,.06,gH0-lumOf(texture2D(map,vMapUv,5.5).rgb)),.5*smoothstep(.72,1.,sin(vRest.x*88.+vRest.y*6.)))*smoothstep(.66,.42,f)*smoothstep(-.44,-.3,vRest.x)*smoothstep(.24,.12,vRest.x)*skin;
    vec3 blue=s*vec3(.7,1.02,1.4); vec3 r=mix(blue,max(blue,vec3(.10,.62,1.)*(.35+l)),st*.75); float pulse=.7+.3*sin(uT*7.+vRest.x*18.); gGlow+=uLit*pulse*(st*vec3(.02,.26,.70)*.7+s*vec3(.05,.25,.7)*.35); return mix(c,r,uLit); }
  gGlow+=uLit*c*.35; return c*(1.+.25*uLit); }
`;
const FRAG_BODY = /* glsl */`
gGlow=vec3(0.); gTilt=vec3(0.); gRough=.5; gMetal=0.; gCoat=0.; gH=0.; float kd=floor(vK.x+.5); vec4 tx=texture2D(map,vMapUv); vec3 c=tx.rgb; gH0=lumOf(c); float vf=vG.z;
#ifdef TOPVIEW
  if(kd<.5 && tx.a<.42) discard;
#ifndef DARKUNDER
  if(vK.w<0. && kd<.5){ vec3 under=mix(vec3(.80,.77,.73),c*.8+.1,.14); under*=.86+.22*noise3(vRest*22.)*.8; c=mix(under,c,smoothstep(.0045,.0015,vG.y)*.5); }
#endif
#else
  if(kd<1.5){ // round the back and belly, melt into the soft colours of the photo's edge so nothing smears
    vec3 soft=texture2D(map,vMapUv,3.5).rgb; float gr=noise3(vRest*vec3(170.,170.,170.))*.6+noise3(vRest*70.)*.4; float ridge=max(smoothstep(.25,.85,vG.x),smoothstep(.72,.95,vNose)); c=mix(c,soft*(.78+.44*gr),ridge*.8); }
#endif
c*=uGain*(kd<1.5?mix(1.,uShade.x,smoothstep(.34,.04,vf))*mix(1.,uShade.y,smoothstep(.55,.9,vf)):1.);
float L=lumOf(c); c*=mix(1.,.82,smoothstep(.55,1.,L));            // calm the brightest camera glints: we add our own
float sat=(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))/(max(c.r,max(c.g,c.b))+.02);
gH=L; gMetal=uSilver*smoothstep(.08,.5,L)*(1.-sat*.8)*.8; gRough=mix(.52,.3,gMetal);
c=max(vec3(0.),mix(vec3(lumOf(c)),c,1.14)); c=excited(c,vf);
if(uSpark>0. && kd<1.5){ float sk=smoothstep(.20,.46,min(tx.g,tx.b)-tx.r); gGlow+=(uGlow*.55+vec3(.15,.75,.9))*sk*uSpark*(1.5+.5*sin(uT*1.3+vRest.x*9.)); }      // the light organs are painted pure blue-green, and that colour shines
if(uBellyGlow>0.&&kd<1.5){ float bn=noise3(vRest*vec3(210.)); gGlow+=uGlow*uBellyGlow*(pow(smoothstep(.40,.98,vf),1.5)*(.14+.16*bn+.12*noise3(vRest*14.))*(1.+.2*sin(uT*.9+vRest.x*6.))); }   // thousands of tiny lights under the belly
#ifdef CANDY
candyBody(c,kd,vf);
#endif
if(kd==2.){ float dp=vG.x; vec3 pk=mix(vec3(.16,.035,.03),vec3(.36,.15,.13),dp); c=mix(pk*(.05+.75*dp*dp),c*.5,smoothstep(.75,1.,vG.z)*.6); gRough=.8; gCoat=-1.; gMetal=0.; gGlow=vec3(0.); gH=0.; }
if(kd==5.){ c=vec3(.86,.83,.74)*(.65+.35*vG.x); gRough=.25; gMetal=0.; gGlow=vec3(0.); gH=0.; }
if(kd==4.){ c=mix(c,vec3(.75,.68,.52),.35+.4*vK.y); gH=0.; }
if(kd==7.){ gH=0.; }
if(kd==8.){ float g=smoothstep(.45,.62,vK.y); c=mix(vec3(.06,.10,.08)*(.6+1.2*vK.y+.5*noise3(vRest*vec3(260.,40.,260.))),vec3(.03,.62,.10),g); c=mix(c,vec3(.45,1.,.35),smoothstep(1.,1.1,vK.y)*.35); gGlow=vec3(.02,.30,.05)*g*(.8+.2*sin(uT*.8)); gRough=mix(.4,.12,g); gMetal=.0; gCoat=1.; gH=0.; }
if(kd==6.){ float f=.75+.25*sin(uT*2.4); c=vec3(.5,.7,.72); gGlow=uGlow*(1.6*f); gH=0.; }
if(kd==3.){ vec2 e=vK.yz; float r=length(e), a=atan(e.y,e.x); vec3 iris=texture2D(map,vMapUv,2.).rgb*uGain; float il=lumOf(iris);
  vec3 ic=mix(iris,vec3(il),.0)*(1.25+.0)+vec3(.02); ic*=.72+.5*noise3(vec3(a*7.,r*3.,2.))+.25*noise3(vec3(a*22.,r*2.,5.)); ic=max(ic,vec3(.035)); ic+=ic*smoothstep(uPupil+.16,uPupil,r)*.7;
  float pu=smoothstep(uPupil+.035,uPupil-.035,r); c=mix(ic,vec3(.003,.004,.006),pu); c*=mix(1.,.25,smoothstep(.8,.94,r)*(1.-smoothstep(.94,1.,r)*.6)); c=mix(c,tx.rgb*uGain*.8,smoothstep(.95,1.02,r));
  c*=1.-.35*smoothstep(.1,.9,e.y)*(1.-pu); gGlow=uEyeshine*pu*vec3(.05,.12,.09); gRough=.06; gMetal=0.; gCoat=1.; gH=0.; }
diffuseColor.rgb=c; diffuseColor.a=1.;
`;
const FRAG_FINS = /* glsl */`
gGlow=vec3(0.); gTilt=vec3(0.); gRough=.62; gMetal=0.; gCoat=0.; float kd=floor(vK.x+.5); vec4 tx=texture2D(map,vMapUv); vec3 c=tx.rgb*uGain; float al=tx.a; gH=gH0=lumOf(tx.rgb);
if(kd==4.){ float r=length(vK.yz); al=pow(max(0.,1.-r),2.2)*.55; c=vec3(0.); gGlow=uGlow*1.3; gH=0.; }
else if(kd==6.){ vec3 nn=normalize(vNormal), V6=normalize(vViewPosition); float fr=1.-abs(dot(nn,V6)); float hl=smoothstep(.965,.995,dot(nn,normalize(vec3(-.25,.75,.62))))+.5*smoothstep(.97,.99,dot(nn,normalize(vec3(.45,.45,.75)))); c=vec3(.55,.66,.70); al=.13+.62*pow(fr,2.4)+hl*.7; gGlow=vec3(.8,.95,1.)*hl*.5; gRough=.08; gCoat=1.; gH=0.; }
else if(kd==2.){ float a=vG.x, b=vG.y*0.+vG.z*2.-1.; float rays=.5+.5*cos(b*(10.+PECR*6.)*3.1416*.5); float edge=1.-PECS*.32*(1.-rays)*smoothstep(.3,1.,a);
#ifdef SHARKPEC
  rays=.55+.12*rays; edge=1.-.42*pow(b*.5+.5,1.5);
#endif
 
  vec3 sf=texture2D(map,vMapUv,2.5).rgb*uGain; c=mix(c,sf,.35)*(.72+.5*rays); 
  al=smoothstep(edge,edge-.05,a+b*b*.13)*mix(.96,mix(.62,.9,rays),smoothstep(.0,.6,a)); 
#ifdef LIONPEC
  vec3 band=mix(vec3(.23,.055,.045),vec3(.80,.72,.66),smoothstep(-.1,.1,sin(a*38.))); c=band*(.6+.5*rays); al*=mix(.55,1.,rays);
#endif
  c=excited(c,.12); }
else { c=excited(c,kd==0.&&vG.z>.5?.05:.6); float lum=lumOf(c); al*=mix(1.,.80,smoothstep(.1,.9,vK.y)*FINTHIN); if(kd==0.&&uTailGlow>0.) gGlow*=1.; }
if(kd==3.&&uTailGlow>0.) gGlow+=vec3(1.,.15,.35)*smoothstep(.75,1.,vK.y)*uTailGlow*(.6+.4*sin(uT*3.));
#ifdef CANDY
tx9=tx; candyFin(c,al,kd);
#endif
if(al<.06) discard;
diffuseColor.rgb=c; diffuseColor.a=al;
`;
// Fins let light through from behind.
const FRAG_THROUGH = /* glsl */`
#if NUM_DIR_LIGHTS > 0
{ vec3 Lb=directionalLights[0].direction; float th=max(0.,dot(-normal,Lb)); reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*th*.34; }
#endif
`;

// Sweets! Every candy fish has its own recipe.
const FRAG_CANDY = /* glsl */`
uniform vec3 uC1,uC2,uC3; float gGum=0.; float gThick=1.;
vec3 sprinkle(vec3 c, float amt){ vec3 q=vRest*150.; float s=h31(floor(q)); vec3 f=fract(q)-.5; float g=step(1.-amt,s)*smoothstep(.55,.2,length(f)); return mix(c,vec3(.95,.97,1.),g*.85); }
// little scales pressed into the sweet: gives a height for the bump
float scaleH(vec2 p){ p*=vec2(30.,26.); vec2 o=vec2(0.,0.); float h=0.; for(int i=0;i<2;i++){ vec2 q=p+vec2(float(i)*.5,float(i)*.5); vec2 f=fract(q)-.5; h=max(h,1.-length(f*vec2(1.,1.15)+vec2(.12,0.))*1.5); } return h; }
vec3 crystal(float size, out float id){ vec3 q=vRest*size; q+=2.2*vec3(noise3(q*.31),noise3(q*.31+7.),noise3(q*.31+13.)); vec3 k=floor(q); id=h31(k); return vec3(h31(k+3.1),h31(k+5.7),h31(k+9.2))-.5; }
float candyH(vec3 r){
#if CANDY==1
  return .02+scaleH(r.xy)*.38*smoothstep(.27,.2,r.x)*smoothstep(0.,.2,vG.z)*smoothstep(1.,.8,vG.z)+.1*noise3(r*13.);
#elif CANDY==3
  return .02+.16*noise3(vec3(r.x*9.,r.y*85.+sin(r.x*18.)*5.,3.));
#elif CANDY==4
  return .02+.05*noise3(r*26.);
#elif CANDY==5
  return .02+.24*noise3(r*40.);
#elif CANDY==6
  return .02+.3*noise3(r*34.);
#elif CANDY==7
  return .02+scaleH(r.xy)*.25*smoothstep(.27,.2,r.x);
#elif CANDY==9
  return .02+scaleH(r.xy)*.32*smoothstep(.29,.22,r.x);
#else
  return 0.;
#endif
}
void candyBody(inout vec3 c,float kd,float f){
  if(kd>1.5&&kd!=3.) return; if(kd==3.) return;
  gGlow=vec3(0.); gMetal=0.; gH=candyH(vRest); vec3 V=normalize(vViewPosition); float fres=1.-abs(dot(V,normalize(vNormal)));
#if CANDY==1
  c=mix(uC1,mix(uC2,uC3,smoothstep(-.1,-.38,vRest.x)),smoothstep(.2,-.16,vRest.x+.04*sin(vRest.y*25.))); gGum=1.; gRough=.16; gCoat=.8; gThick=1.05;
#elif CANDY==2
  gCoat=1.; gRough=.3; c=pow(c,vec3(1.35))*(.95+.1*noise3(vRest*40.));
#elif CANDY==3
  gCoat=.45; gRough=.36; float pull=noise3(vec3(vRest.x*9.,vRest.y*85.+sin(vRest.x*18.)*5.,3.)); c=pow(c,vec3(1.7))*(.86+.24*pull); gGum=.16; gThick=.7;
#elif CANDY==4
  gCoat=.9; gRough=.22; c=pow(c,vec3(1.5)); gGum=.3; gThick=.5;
#elif CANDY==5
  float n5=noise3(vRest*vec3(40.))*.6+noise3(vRest*95.)*.4; c=pow(c,vec3(1.6))*(.6+.6*n5); gRough=.95; gCoat=-1.;
#elif CANDY==6
  float id6; vec3 t6=crystal(150.,id6); float n6=noise3(vRest*34.); gTilt=t6*.45; gRough=.7; c=mix(c,vec3(.50,.72,.98),.45*(1.-n6)*smoothstep(.75,.1,f)+.12); c*=.86+.14*n6; gGlow+=smoothstep(.93,.99,id6)*pow(max(0.,dot(normalize(t6),V)),3.)*vec3(.7,.85,1.)*.9; gCoat=.1; gGum=.18; gThick=.35;
#elif CANDY==7
  float t7=vRest.x*1.3+noise3(vRest*vec3(5.,3.,3.)+vec3(uT*.12,0.,0.))*1.1+fres*.75-uT*.03; float q7=fract(t7);
  vec3 a7=mix(uC1,uC2,smoothstep(.0,.4,q7)); a7=mix(a7,uC3,smoothstep(.4,.7,q7)); a7=mix(a7,uC1,smoothstep(.75,1.,q7)); a7=pow(a7,vec3(1.25)); float cur=pow(noise3(vec3(vRest.x*20.+uT*.35,vRest.y*3.,uT*.15)),2.5);
  c=a7*(.32+.3*scaleH(vRest.xy)); gGlow+=a7*(cur*.55+.04+fres*fres*.25); gCoat=1.; gRough=.24; gMetal=.5;
#elif CANDY==8
  c=mix(uC1,uC2,smoothstep(.36,.62,f+.05*sin(vRest.x*9.)+.06*noise3(vRest*20.))); gGum=1.; gThick=.95; float g8; vec3 t8=crystal(165.,g8); float w8=smoothstep(.38,.62,g8+.35*noise3(vRest*30.)-.17); gTilt=t8*1.1*w8; gRough=mix(.3,.45,w8); c=mix(c,c*.35+.62,w8*.5); gGum*=1.-w8*.4; gGlow+=w8*pow(max(0.,dot(normalize(t8),V)),14.)*vec3(.9); gCoat=.12;
#elif CANDY==9
  float t9=vRest.x*1.1+f*.16; float s9=scaleH(vRest.xy); vec3 r9=pow(rainbow(-t9+.02),vec3(1.8)); c=r9*(.40+.55*s9); c=mix(c,rainbow(fres*1.3-t9+.3),.22); gMetal=.6; gRough=.22; gCoat=1.; gGlow+=r9*.05;
#endif
}
vec4 tx9; void candyFin(inout vec3 c,inout float al,float kd){
  float rays=smoothstep(.12,.75,tx9.g); gH=rays*.12;
#if CANDY==5
  if(kd==5.){ float t=vK.y; float n=noise3(vRest*vec3(62.))*.6+noise3(vRest*150.)*.4; al=smoothstep(t*.62+.10,t*.62+.30,n)*(1.-t*.7)*.9; c=pow(mix(uC1,uC2,smoothstep(.36,.64,noise3(vRest*vec3(5.,4.,4.)+3.))),vec3(1.7))*(.55+.6*t+.35*n); gRough=1.; gCoat=-1.; return; }
  c=mix(uC2,uC1,smoothstep(.2,1.,vK.y))*(.5+.55*rays); al*=.85;
#endif
  gCoat=.6; gRough=.25;
#if CANDY==1
  c=mix(uC1,mix(uC2,uC3,smoothstep(-.1,-.38,vRest.x)),smoothstep(.2,-.16,vRest.x)); c*=.8+.4*rays; gGum=1.; gThick=.62; al=min(1.,al*1.3);
#elif CANDY==2
  c=mix(uC2,uC3,smoothstep(.1,1.,vK.y)*.6)*(.55+.5*rays); c=pow(c,vec3(1.4)); gGum=.5; gThick=.4; al*=.95;
#elif CANDY==3
  c=pow(uC2,vec3(1.7))*(.6+.5*rays); gGum=.5; gThick=.4; al*=.9;
#elif CANDY==8
  c=mix(uC1,uC2,vG.z>.5&&kd==0.?0.:.75); float g8; vec3 t8=crystal(165.,g8); float w8=smoothstep(.4,.6,g8); gTilt=t8*.9*w8; gGum=1.-w8*.4; gThick=.6; c=mix(c,c*.35+.62,w8*.45); gGlow+=w8*pow(max(0.,dot(normalize(t8),normalize(vViewPosition))),14.)*vec3(.6); gCoat=.1; al=min(1.,al*1.3);
#elif CANDY==7
  float t7=vK.y*.5+vRest.x*1.5+sin(uT*.4)*.2; c=pow(mix(uC2,uC3,.5+.5*sin(t7*6.)),vec3(1.4))*(.5+.6*rays); gGlow=c*(.12+.35*vK.y); al*=mix(.95,.55,vK.y);
#elif CANDY==9
  c=pow(rainbow(-vRest.x*1.1+(kd!=3.&&vG.z>.5?-1.:1.)*vK.y*.4),vec3(1.7))*(.5+.6*rays); gGlow=c*.10; al*=mix(1.,.7,vK.y); gMetal=.3;
#elif CANDY==6
  c=mix(vec3(.38,.62,.92),vec3(.85,.93,1.),rays); al*=.8; gGlow=vec3(.01,.03,.05);
#endif
}
`;
const FRAG_GUM = /* glsl */`
#ifdef CANDY
if(gGum>0.){ // light soaks in, bounces about inside and comes out coloured, and thin edges glow
  vec3 Vv=normalize(vViewPosition); float nv=clamp(abs(dot(normal,Vv)),0.,1.); float th=gThick*(.2+nv*1.5); vec3 tint=pow(clamp(diffuseColor.rgb,vec3(.012),vec3(.97)),vec3(.18+th*.85));
  vec3 thru=refract(-Vv,normal,.72); vec3 amb=ambientLightColor*.5;
  #if NUM_HEMI_LIGHTS > 0
  amb+=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,.5+.5*dot(thru,hemisphereLights[0].direction));
  #endif
  #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
  amb+=getIBLRadiance(-thru,-thru,.45)*1.2;
  #endif
  #if NUM_DIR_LIGHTS > 0
  vec3 Ld=directionalLights[0].direction; amb+=directionalLights[0].color*(pow(clamp(dot(thru,Ld)*.5+.5,0.,1.),5.)*.6+.16+.12*max(0.,dot(normal,Ld)))*.42;
  #endif
  vec3 inner=tint*amb*(.5+.4*noise3(vRest*9.)); outgoingLight=mix(outgoingLight,totalSpecular+inner,gGum); }
#endif
`;

// ---------- Painting pictures for the candy fish (and for any fish whose photo is missing) ----------

const CANDY_LOOK = {   // shape, three colours
  gummy: ['fish', '#ff1238', '#ff6a14', '#ffd21a'], jbean: ['deep', '#7a3cff', '#ffd23f', '#ff6ab0'], taffy: ['long', '#ff8fc4', '#7ad8ff', '#fff3d6'],
  mint: ['ray', '#5fe3b2', '#ffffff', '#1fb487'], cotton: ['round', '#ff8fd0', '#8fb8ff', '#cf9aff'], snowpuff: ['round', '#f4faff', '#bfe0ff', '#8cc0f5'],
  aurora: ['fancy', '#2ff0b0', '#8a5cff', '#ff6ad5'], gummyshark: ['shark', '#7dff3c', '#ff3f8e', '#ffe14a'], rking: ['fancy', '#ff4a6a', '#ffd23a', '#4ab8ff'],
};
// Outlines drawn by hand: points along the back and the belly from tail (0) to nose (1), and the fins.
const DRAWN = {
  fish: { a: .56, tb: .22, top: [.035, .045, .10, .155, .175, .17, .145, .09], bot: [-.035, -.05, -.11, -.155, -.165, -.155, -.13, -.09], tail: [[.24, .03], [.12, .15], [.02, .2], [.055, .08], [.075, 0], [.055, -.08], [.02, -.2], [.12, -.15], [.24, -.03]], dorsal: [[.32, .06], [.36, .20], [.52, .255], [.7, .2], [.78, .13]], anal: [[.3, -.06], [.32, -.2], [.42, -.19], [.52, -.12]], pelvic: [[.57, -.12], [.5, -.235], [.56, -.24], [.68, -.12]], eye: [.865, .035, .028], mouth: [.95, -.035], pec: [.7, -.04] },
  deep: { a: .58, tb: .22, top: [.04, .055, .12, .18, .195, .185, .15, .07], bot: [-.04, -.055, -.12, -.17, -.185, -.175, -.15, -.10], tail: [[.24, .035], [.13, .12], [.03, .17], [.06, .07], [.07, 0], [.06, -.07], [.03, -.17], [.13, -.12], [.24, -.035]], dorsal: [[.31, .07], [.34, .21], [.45, .22], [.5, .19], [.55, .25], [.68, .24], [.77, .14]], anal: [[.3, -.06], [.31, -.2], [.4, -.21], [.5, -.14]], pelvic: [[.58, -.13], [.5, -.24], [.56, -.255], [.68, -.13]], eye: [.86, .04, .024], mouth: [.95, -.05], pec: [.7, -.04] },
  long: { a: .4, tb: .17, top: [.03, .035, .07, .098, .105, .102, .088, .055], bot: [-.03, -.04, -.075, -.1, -.107, -.102, -.09, -.06], tail: [[.19, .025], [.1, .09], [.02, .13], [.055, .05], [.065, 0], [.055, -.05], [.02, -.13], [.1, -.09], [.19, -.025]], dorsal: [[.45, .08], [.46, .17], [.56, .18], [.64, .09]], anal: [[.27, -.05], [.27, -.13], [.34, -.13], [.41, -.08]], pelvic: [[.49, -.09], [.44, -.16], [.5, -.165], [.58, -.09]], eye: [.9, .022, .016], mouth: [.955, -.02], pec: [.76, -.045] },
  fancy: { a: .74, tb: .3, top: [.04, .05, .11, .165, .185, .18, .15, .08], bot: [-.04, -.05, -.105, -.15, -.17, -.165, -.14, -.09], tail: [[.32, .035], [.2, .2], [.03, .33], [.07, .2], [.02, .1], [.09, 0], [.02, -.1], [.07, -.2], [.03, -.33], [.2, -.2], [.32, -.035]], dorsal: [[.38, .06], [.3, .24], [.4, .3], [.56, .345], [.7, .26], [.8, .13]], anal: [[.36, -.06], [.27, -.23], [.38, -.28], [.47, -.24], [.56, -.13]], pelvic: [[.62, -.13], [.5, -.31], [.58, -.29], [.72, -.13]], eye: [.88, .035, .021], mouth: [.955, -.035], pec: [.74, -.045] },
  round: { a: .6, tb: .17, top: [.03, .05, .13, .2, .225, .22, .18, .10], bot: [-.035, -.055, -.15, -.215, -.235, -.22, -.175, -.10], tail: [[.19, .03], [.1, .075], [.025, .08], [.02, 0], [.025, -.08], [.1, -.075], [.19, -.03]], dorsal: [[.22, .06], [.2, .16], [.27, .19], [.33, .13]], anal: [[.22, -.06], [.2, -.16], [.27, -.19], [.33, -.14]], pelvic: null, eye: [.85, .055, .032], mouth: [.965, -.015], pec: [.68, -.02] },
  shark: { a: .46, tb: .2, top: [.018, .025, .06, .085, .095, .09, .075, .035], bot: [-.018, -.025, -.055, -.075, -.085, -.082, -.07, -.03], tail: [[.22, .018], [.12, .12], [.03, .2], [.07, .07], [.1, 0], [.07, -.09], [.14, -.05], [.22, -.018]], dorsal: [[.48, .08], [.46, .2], [.5, .2], [.62, .085]], anal: [[.27, -.035], [.25, -.08], [.28, -.08], [.33, -.05]], pelvic: [[.62, -.07], [.52, -.2], [.56, -.2], [.76, -.07]], eye: [.9, .012, .012], mouth: [.92, -.045], pec: [.72, -.05] },
  tall: { a: .72, tb: .2, top: [.04, .07, .19, .26, .27, .23, .15, .01], bot: [-.04, -.07, -.2, -.26, -.265, -.22, -.14, -.04], tail: [[.22, .035], [.1, .12], [.03, .14], [.05, 0], [.03, -.14], [.1, -.12], [.22, -.035]], dorsal: [[.26, .1], [.24, .27], [.4, .34], [.6, .31], [.74, .2]], anal: [[.26, -.1], [.24, -.27], [.36, -.33], [.55, -.27]], pelvic: [[.6, -.22], [.55, -.33], [.6, -.33], [.68, -.21]], eye: [.88, .03, .02], mouth: [.96, -.02], pec: [.72, -.03] },
  tuna: { a: .52, tb: .15, top: [.012, .025, .085, .125, .135, .125, .09, .01], bot: [-.012, -.028, -.09, -.125, -.135, -.125, -.09, -.03], tail: [[.17, .012], [.1, .1], [.02, .21], [.09, .05], [.11, 0], [.09, -.05], [.02, -.21], [.1, -.1], [.17, -.012]], dorsal: [[.4, .1], [.33, .2], [.4, .19], [.5, .13], [.6, .18], [.72, .11]], anal: [[.35, -.1], [.28, -.21], [.35, -.19], [.45, -.12]], pelvic: [[.62, -.11], [.57, -.17], [.62, -.17], [.7, -.11]], eye: [.9, .012, .014], mouth: [.955, -.02], pec: [.7, -.01] },
  eel: { a: .2, tb: .05, top: [.008, .025, .035, .04, .045, .045, .042, .01], bot: [-.008, -.025, -.035, -.04, -.045, -.045, -.04, -.02], tail: [[.06, .01], [.02, 0], [.06, -.01]], dorsal: [[.05, .01], [.1, .055], [.4, .07], [.7, .068], [.82, .04]], anal: [[.05, -.01], [.1, -.05], [.4, -.055], [.5, -.04]], pelvic: null, eye: [.945, .012, .007], mouth: [.96, -.008], pec: [.82, -.01] },
  bill: { a: .5, tb: .13, top: [.012, .025, .05, .07, .075, .06, .006, .002], bot: [-.012, -.025, -.055, -.07, -.075, -.055, -.012, -.004], tail: [[.15, .012], [.08, .1], [.02, .2], [.08, .05], [.1, 0], [.08, -.05], [.02, -.2], [.08, -.1], [.15, -.012]], dorsal: [[.25, .03], [.3, .08], [.5, .1], [.6, .19], [.68, .07]], anal: [[.3, -.05], [.26, -.13], [.3, -.12], [.38, -.06]], pelvic: [[.62, -.07], [.5, -.17], [.52, -.17], [.65, -.07]], eye: [.76, .015, .011], mouth: [.8, -.012], pec: [.66, -.02] },
  ray: { a: .92, tb: .42, disc: 1, eye: [.87, .055, .015], mouth: [.95, 0], pec: null },
};
const DRAW_AS = {};
const drawAs = (s, ids) => ids.split(' ').forEach((i) => { DRAW_AS[i] = s; });
drawAs('shark', SHARKS.join(' ') + ' sturgeon'); drawAs('tuna', 'skipjack albacore yellowfin bluefin cayellow amberjack jack gt'); drawAs('bill', 'sailfish marlin wmarlin swordfish');
drawAs('eel', 'moray gulper oarfish dragon elecel frilled'); drawAs('ray', 'ray batray motoro flounder halibut athalibut'); drawAs('tall', 'bluegill pumpkinseed crappie tang butterfly angel idol opah discus permit hatchet piranha pacu mola trigger garibaldi hogfish');
drawAs('round', 'puffer lumpfish angler blobfish fangtooth'); drawAs('long', 'gar pike muskie trout brook brown cutthroat whitefish grayling coho sockeye chinook salmon char barracuda mullet ladyfish seatrout snook bonefish smelt lingcod wolffish arapaima arowana payara viper lancet cobia wahoo kingmack flying walleye lantern barreleye icefish cod atcod haddock pollock bowfin mahi');
const PAINT = { tang: ['#1d4fe0', '#0a1440', '#ffd21f'], clown: ['#ff7a1a', '#ffffff', '#1a1a1a'], garibaldi: ['#ff7a12', '#ffa040', '#ffb35a'], moray: ['#5d7a2a', '#3f5a1c', '#8a9a40'], koi: ['#ffa21c', '#ffffff', '#ff7a1a'], mahi: ['#1f9a6a', '#ffd21f', '#1a62c0'], snapper: ['#d8453a', '#f2a090', '#e06050'], sockeye: ['#c8281e', '#3f6a3a', '#a02018'], angler: ['#2a211c', '#1a1512', '#403028'], blobfish: ['#d8a090', '#e8b8a8', '#c88878'], opah: ['#c05a48', '#b8c0d0', '#e02a1a'], arowana: ['#aab4b0', '#d8dcd0', '#889088'] };

function spline(pts, n) {      // a smooth curve through evenly spaced heights
  const out = [], m = pts.length - 1; for (let i = 0; i < n; i++) { const f = i / (n - 1) * m, k = Math.min(m - 1, Math.floor(f)), t = f - k, p = (j) => pts[clamp(j, 0, m)], a = p(k - 1), b = p(k), c = p(k + 1), d = p(k + 2); out.push(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)); } return out;
}
function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function paintFish(id) {
  const candy = CANDY_LOOK[id], look = candy ? candy.slice(1) : PAINT[id] || (DEEP.includes(id) ? ['#2c2a34', '#48424c', '#1c1a24'] : SHARKS.includes(id) ? ['#5f6a72', '#dcdedb', '#4a545c'] : ['#6f7f72', '#d8d8cc', '#5f6f62']);
  const D = DRAWN[candy ? candy[0] : DRAW_AS[id] || 'fish'], W = 1024, H = Math.round(W * D.a), cv = newCanvas(W, H), g = cv.getContext('2d'), [c1, c2, c3] = look;
  const X = (x) => x * W, Y = (y) => H / 2 - y * W, N = 90, xs = .98, xt = .02;
  const curve = (pts, close) => { g.beginPath(); g.moveTo(X(pts[0][0]), Y(pts[0][1])); for (let i = 1; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], e = i === pts.length - 2 ? b : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.quadraticCurveTo(X(a[0]), Y(a[1]), X(e[0]), Y(e[1])); } if (close) g.closePath(); };
  let top, bot, rnd = 7; const R = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
  const grad = (y0, y1, ...st) => { const q = g.createLinearGradient(0, y0, 0, y1); st.forEach((s, i) => q.addColorStop(i / (st.length - 1), s)); return q; };
  if (D.disc) {
    // a ray from above: wings, head and a long thin tail
    const pts = [[.98, 0], [.94, .075], [.86, .1], [.8, .2], [.68, .43], [.6, .42], [.52, .24], [.46, .1], [.4, .035], [.2, .014], [.02, .003]];
    const outline = () => { g.beginPath(); const all = pts.concat(pts.slice(0, -1).reverse().map(([x, y]) => [x, -y])); all.forEach((p, i) => { const q = all[(i + 1) % all.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!i) g.moveTo(X(pts[0][0]), Y(0)); g.quadraticCurveTo(X(p[0]), Y(p[1]), X(m[0]), Y(m[1])); }); g.closePath(); };
    outline(); const q = g.createRadialGradient(X(.68), Y(0), 20, X(.66), Y(0), W * .44); q.addColorStop(0, candy ? c3 : c1); q.addColorStop(.45, c1); q.addColorStop(1, candy ? '#d2fff0' : c1); g.fillStyle = q; g.fill(); g.save(); g.clip();
    if (candy) { g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 26; g.beginPath(); for (let k = 0; k <= 30; k++) { const r = 18 + k / 30 * W * .46, b = a + k / 30 * 1.5; g.lineTo(X(.68) + Math.cos(b) * r * .8, Y(0) + Math.sin(b) * r); } g.stroke(); } }
    else for (let i = 0; i < 1500; i++) { g.fillStyle = R() > .5 ? c3 + '55' : c2 + '22'; g.beginPath(); g.arc(R() * W, R() * H, 1 + R() * 5, 0, 7); g.fill(); }
    g.restore(); top = Array(33).fill(.06); bot = Array(33).fill(-.06);
  } else {
    const n = 120; const tC = spline(D.top, n), bC = spline(D.bot, n), xAt = (i) => lerp(D.tb - .03, xs, i / (n - 1)), cap = (i) => { const q = 1 - clamp((n - 1 - i) / (n * .13)); return Math.sqrt(Math.max(0, 1 - q * q)); };
    const mid = (D.top.at(-1) + D.bot.at(-1)) / 2; for (let i = 0; i < n; i++) { const k = cap(i); tC[i] = lerp(mid, tC[i], k); bC[i] = lerp(mid, bC[i], k); }
    const fin = (pts, col, col2) => { if (!pts) return; curve(pts, true); g.fillStyle = col; g.fill(); g.save(); g.clip(); const a = pts[0], b = pts.at(-1), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, tall = Math.max(...pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy)));
      for (let i = -5; i < 45; i++) { const t = i / 40, bx = lerp(a[0], b[0], t), by = lerp(a[1], b[1], t), f = pts[Math.floor(pts.length / 2)]; const dx = f[0] - cx - .06 * (pts === D.tail ? 0 : 1), dy = f[1] - cy; g.strokeStyle = candy ? (i % 2 ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.30)') : i % 2 ? col2 : 'rgba(0,0,0,.10)'; g.lineWidth = candy ? 6 : 3.2; g.beginPath(); g.moveTo(X(bx), Y(by)); if (pts === D.tail) g.lineTo(X(0), Y((t - .5) * D.a * 1.1)); else g.lineTo(X(bx + dx * 2), Y(by + dy * 2 + tall * 0)); g.stroke(); } g.restore(); };
    const fc = candy ? '#a8a8a8' : c3; fin(D.tail, fc, 'rgba(255,255,255,.28)'); fin(D.dorsal, fc, 'rgba(255,255,255,.28)'); fin(D.anal, fc, 'rgba(255,255,255,.28)'); fin(D.pelvic, fc, 'rgba(255,255,255,.28)');
    g.beginPath(); for (let i = 0; i < n; i++) g.lineTo(X(xAt(i)), Y(tC[i])); for (let i = n - 1; i >= 0; i--) g.lineTo(X(xAt(i)), Y(bC[i])); g.closePath(); g.save();
    const yT = Y(Math.max(...tC)), yB = Y(Math.min(...bC)); g.fillStyle = candy ? c1 : grad(yT, yB, c1, c1, c2, c2); g.fill(); g.clip();
    if (id === 'jbean') { g.fillStyle = grad(yT, yB, '#6a2cf0', '#8d4cff', '#ffd23f', '#ffc21a'); g.fillRect(0, 0, W, H); const cs = ['#ff4f9a', '#ffd23f', '#3fd0ff', '#5fe06a', '#ff8a2a', '#ff5a5a']; for (let i = 0; i < 26; i++) { const x = X(lerp(.27, .8, (i * .618) % 1)), y = lerp(yT + 40, yB - 60, (i + .5) / 26); g.save(); g.translate(x, y); g.rotate(R() * 3); g.fillStyle = 'rgba(30,0,60,.28)'; g.beginPath(); g.ellipse(3, 5, 25, 16, 0, 0, 7); g.fill(); const q = g.createRadialGradient(-7, -6, 1, 0, 0, 25); q.addColorStop(0, '#fff'); q.addColorStop(.25, cs[i % 6]); q.addColorStop(1, cs[i % 6]); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, 24, 15, 0, 0, 7); g.fill(); g.restore(); } }
    else if (id === 'taffy') { const cs = ['#ff7fbd', '#fff4dc', '#79d3ff', '#fff4dc', '#ffc2e0', '#ffe28a']; for (let i = -6; i < 40; i++) { g.fillStyle = cs[(i + 60) % 6]; g.beginPath(); const x = i * 40; g.moveTo(x, 0); g.bezierCurveTo(x + 70, H * .33, x + 20, H * .66, x + 120, H); g.lineTo(x + 162, H); g.bezierCurveTo(x + 62, H * .66, x + 112, H * .33, x + 42, 0); g.fill(); } g.fillStyle = grad(yT, yB, 'rgba(255,255,255,0)', 'rgba(255,255,255,0)', 'rgba(255,255,255,.5)'); g.fillRect(0, 0, W, H); }
    else if (id === 'cotton') { for (let i = 0; i < 260; i++) { const q = g.createRadialGradient(0, 0, 0, 0, 0, 90); g.save(); g.translate(R() * W, R() * H); q.addColorStop(0, [c1, c2, c3][i % 3] + '66'); q.addColorStop(1, [c1, c2, c3][i % 3] + '00'); g.fillStyle = q; g.fillRect(-90, -90, 180, 180); g.restore(); } }
    else if (id === 'snowpuff') { g.fillStyle = grad(yT, yB, '#a8d2fb', '#eaf5ff', '#ffffff', '#ffffff'); g.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { g.save(); g.translate(R() * W, lerp(yT, H * .55, R())); g.rotate(R() * 6); g.strokeStyle = 'rgba(90,160,230,.5)'; g.lineWidth = 3; const r = 10 + R() * 14; for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(r, 0); g.moveTo(r * .55, 0); g.lineTo(r * .8, r * .25); g.moveTo(r * .55, 0); g.lineTo(r * .8, -r * .25); g.stroke(); } g.restore(); } }
    else { // scales
      const sz = 15; for (let y = 0; y < H; y += sz * .6) for (let x = (Math.round(y / (sz * .6)) % 2) * sz / 2; x < W * .8; x += sz) { g.strokeStyle = candy ? 'rgba(255,255,255,.26)' : 'rgba(0,0,0,.16)'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, sz * .55, 1.9, 4.4); g.stroke(); }
      if (!candy) for (let i = 0; i < 900; i++) { g.fillStyle = R() > .5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)'; g.beginPath(); g.arc(R() * W, R() * H, 2 + R() * 14, 0, 7); g.fill(); } }
    if (!['gummy', 'gummyshark', 'cotton'].includes(id)) { g.strokeStyle = 'rgba(0,0,0,.20)'; g.lineWidth = 5; g.beginPath(); const gx = lerp(D.eye[0], D.pec[0], .75); g.ellipse(X(gx - .02), Y(D.eye[1] - .04), W * .035, W * (D.eye[2] * 2 + .035), 0, -1.35, 1.35); g.stroke(); }
    g.restore(); const at = (arr, x) => { const f = clamp((x - (D.tb - .03)) / (xs - D.tb + .03)) * (n - 1), k = Math.min(n - 2, Math.floor(f)); return lerp(arr[k], arr[k + 1], f - k); };
    D.at = [at, tC, bC];
  }
  // eye colour for the iris
  const [ex, ey, er] = D.eye; g.fillStyle = candy ? { gummy: '#fff0d8', gummyshark: '#fff6c8' }[id] || '#ffd76a' : '#b8a068'; for (const m of D.disc ? [1, -1] : [1]) { g.beginPath(); g.arc(X(ex), Y(ey * m), er * W * 1.02, 0, 7); g.fill(); }
  // measure it, the same way the picture script does
  const px = g.getImageData(0, 0, W, H).data, ft = [], fb = [], hi = [], lo = [];
  let x0 = W, x1 = 0; for (let x = 0; x < W; x++) { let a = -1, b = -1; for (let y = 0; y < H; y++) if (px[(y * W + x) * 4 + 3] > 128) { if (a < 0) a = y; b = y; } hi[x] = a; lo[x] = b; if (a >= 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); } }
  const XT = x0 / W, XS = x1 / W; for (let i = 0; i < NC; i++) { let a = 1e9, b = -1; const x = lerp(x0, x1 - 1, i / (NC - 1)), w = D.disc ? 1 : (x1 - x0) / NC; for (let k = Math.max(0, Math.floor(x - w)); k <= Math.min(W - 1, x + w); k++) if (hi[k] >= 0) { a = Math.min(a, hi[k]); b = Math.max(b, lo[k]); } ft.push(Math.round((H / 2 - a) / W * 1e4)); fb.push(Math.round((H / 2 - b) / W * 1e4)); }
  const bx0 = D.disc ? XT : D.tb - .022; top = []; bot = [];
  for (let i = 0; i < NR; i++) { const x = bx0 + (XS - .001 - bx0) * easeRing(i / (NR - 1)); if (D.disc) { top.push(600); bot.push(-600); } else { const [at, t, b] = D.at; top.push(at(t, x) * 1e4 + 10); bot.push(at(b, x) * 1e4 - 10); } }
  let pairs = []; if (D.pelvic) { const p = D.pelvic.map((q) => q[0]); pairs = [[Math.min(...p) * 1e4, Math.max(...p) * 1e4, D.pelvic[0][0] * 1e4, D.pelvic.at(-1)[0] * 1e4, 1000]]; }
  // spread the colours outward under the see-through part, so edges stay clean
  const out = newCanvas(W, H), og = out.getContext('2d'); for (const b of [24, 10, 4, 2]) { og.filter = `blur(${b}px)`; og.drawImage(cv, 0, 0); og.drawImage(cv, 0, 0); } og.filter = 'none'; og.drawImage(cv, 0, 0);
  const im = og.getImageData(0, 0, W, H); for (let i = 3; i < px.length; i += 4) im.data[i] = px[i]; og.putImageData(im, 0, 0);
  return { canvas: out, raw: { view: D.disc ? 'top' : 'side', a: H / W, xt: XT, xs: XS, tb: D.tb, top, bot, ft, fb, pairs, eye: D.eye, mouth: D.mouth, gill: .75, pec: D.pec, back: [.2, .2, .2], belly: [.5, .5, .5], lum: .25 } };
}

// ---------- The factory ----------

export function createFishFactory(THREE, opts = {}) {
  let env = opts.envMap || null; const kinds = new Map(), loading = new Map(), mats = new Set();
  const hexLin = (h) => new THREE.Color(h);
  const url = (raw) => new URL(raw.file, opts.base && opts.base !== './' ? new URL(opts.base + 'js/', location.href) : HERE).href;

  const loadImage = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
  function texFrom(img) {
    const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = opts.anisotropy || 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.premultiplyAlpha = false; t.needsUpdate = true; return t;
  }
  function kindFrom(id, img, raw, painted) {
    const tr = traitsOf(id), S = readShape(raw), top = raw.view === 'top';
    if (top && !tr.swim.wing && SWIM[id] !== 'flat') tr.swim = STYLES.rajiform;
    return { id, tr, S, top, painted, map: texFrom(img), geo: {}, pool: [], img };
  }
  function loadOne(id) {
    if (kinds.has(id)) return Promise.resolve(kinds.get(id));
    if (!loading.has(id)) {
      const raw = FISH_SHAPES[id];
      loading.set(id, (raw ? loadImage(url(raw)).then((im) => kindFrom(id, im, raw, false)) : Promise.reject(new Error('no photo')))
        .catch(() => { const p = paintFish(id); return kindFrom(id, p.canvas, p.raw, true); })
        .then((k) => { if (!kinds.has(id)) kinds.set(id, k); loading.delete(id); return kinds.get(id); }));
    }
    return loading.get(id);
  }
  // If make() is asked for a fish that has not loaded yet, a painted stand-in keeps the game going.
  function kindNow(id) { let k = kinds.get(id); if (!k) { const p = paintFish(id); k = kindFrom(id, p.canvas, p.raw, true); if (!FISH_SHAPES[id]) kinds.set(id, k); } return k; }
  function geoOf(k, lite) { const n = lite ? 'lite' : 'full'; return k.geo[n] || (k.geo[n] = k.top ? buildTop(THREE, k.S, k.tr, lite) : buildSide(THREE, k.S, k.tr, lite)); }

  function makeMaterial(k, U, fins) {
    const tr = k.tr, defs = {}; if (k.top) defs.TOPVIEW = 1; if (k.top && tr.darkUnder) defs.DARKUNDER = 1; if (tr.candy) defs.CANDY = tr.candy;
    defs.ONBODY = fins ? '0.' : '1.'; if (fins) { defs.FINTHIN = k.painted ? '.4' : '1.'; defs.PECR = tr.pecSpiky ? '1.' : '.4'; defs.PECS = tr.pecSpiky ? '1.' : tr.candy ? '.3' : '.16'; if (tr.pecSpiky) defs.LIONPEC = 1; if (tr.shark) defs.SHARKPEC = 1; }
    const m = new THREE.MeshPhysicalMaterial({ map: k.map, roughness: .5, metalness: 0, clearcoat: .1, clearcoatRoughness: .12, envMap: env, envMapIntensity: 1, side: fins ? THREE.DoubleSide : THREE.FrontSide, transparent: !!fins, forceSinglePass: true });
    if (k.top) m.side = THREE.DoubleSide;
    Object.assign(m.defines, defs); const key = 'fish' + (fins ? 'F' : 'B') + JSON.stringify(defs);
    m.customProgramCacheKey = () => key;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD)
        .replace('#include <beginnormal_vertex>', (fins ? VERT_FINS : VERT_BODY) + '\nvec3 objectNormal=n;')
        .replace('#include <begin_vertex>', 'vec3 transformed=p;');
      if (fins) sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition=modelViewMatrix*vec4(transformed,1.); mvPosition.xy+=bill*length(modelViewMatrix[0].xyz); gl_Position=projectionMatrix*mvPosition;');
      const bumpy = tr.candy ? .02 : .0035;
      sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\nuniform float uTailGlow;\n' + FRAG_HEAD + (tr.candy ? FRAG_CANDY : ''))
        .replace('#include <map_fragment>', fins ? FRAG_FINS : FRAG_BODY)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough-.06*uWet,.04,1.);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
        .replace('#include <normal_fragment_maps>', `{ if(dot(normal,vViewPosition)<0.) normal=-normal; nonPerturbedNormal=normal; vec2 dh; ${tr.candy ? `vec3 rx=dFdx(vRest), ry=dFdy(vRest); dh=gH>0.?vec2(${fins ? 'dFdx(gH),dFdy(gH)' : 'candyH(vRest+rx)-gH,candyH(vRest+ry)-gH'}):vec2(0.);` : 'vec2 tdx=dFdx(vMapUv), tdy=dFdy(vMapUv); dh=gH>0.?vec2(lumOf(texture2D(map,vMapUv+tdx).rgb),lumOf(texture2D(map,vMapUv+tdy).rgb))-gH0:vec2(0.);'} normal=bend(-vViewPosition,normal,clamp(dh,vec2(-.2),vec2(.2))*${bumpy.toFixed(4)}*uBox.x); normal=normalize(normal+gTilt); }`)
        .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal=normalize(mix(nonPerturbedNormal,normal,.35));')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat=gCoat<0.?0.:saturate(max(gCoat,mix(.06,.85,uWet))); material.clearcoatRoughness=mix(.3,.09,max(gCoat,uWet));')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGlow;');
      if (fins) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>\n', '#include <lights_physical_fragment>\nmaterial.specularF90*=.3; material.specularColor*=.55;\n').replace('mix(.06,.85,uWet)','mix(.03,.22,uWet)').replace('mix(.3,.09,max(gCoat,uWet))','mix(.4,.22,uWet)').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + FRAG_THROUGH);
      if (tr.candy) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', FRAG_GUM + '\n#include <opaque_fragment>');
    };
    mats.add(m); return m;
  }

  // Open-water fish are dark on top and pale below. Sunlight in the photo can hide that, so nudge it back.
  function shadeOf(k) {
    const S = k.S, l = (c) => c[0] * .2126 + c[1] * .7152 + c[2] * .0722; if (k.painted || k.top || !COUNTER.has(k.id)) return new THREE.Vector2(1, 1);
    return new THREE.Vector2(clamp(.7 * S.lum / Math.max(.01, l(S.back)), .42, 1), clamp(1.15 * S.lum / Math.max(.01, l(S.belly)), 1, 1.8));
  }

  function newInstance(k, lite) {
    const tr = k.tr, S = k.S, w = tr.swim, V4 = THREE.Vector4, u = (v) => ({ value: v }), candy = CANDY_LOOK[k.id];
    const gain = S.gain || (k.painted ? 1 : clamp(Math.pow(.17 / Math.max(.02, S.lum), .3), .75, tr.deep ? 1.25 : 1.7));
    const U = { uPh: u(Math.random() * 6), uT: u(Math.random() * 50), uAmp: u(.4), uTurn: u(0), uMouth: u(0), uPuff: u(0), uFold: u(0), uPec: u(0), uOpen: u(tr.pec ? Math.min(1, .16 / tr.pec[0]) : 1), uFlutter: u(1), uSpan: u(S.span || .4),
      uW: u(new V4(w.a, w.b, w.c, w.k)), uW2: u(new V4(w.pec || 0, w.med || 0, w.rip || 0, w.wing || 0)), uP: u(new V4(S.X(.56), 0, tr.puff, S.X(S.tb))),
      uWet: u(0), uLit: u(0), uSilver: u(tr.silver), uPupil: u(tr.pupil), uGain: u(gain), uLitKind: u({ mahi: 1, bill: 2 }[tr.lit] || 3), uBellyGlow: u(tr.belly || 0), uEyeshine: u(tr.eyeshine || 0), uTailGlow: u(tr.tailLight || 0),
      uShade: u(shadeOf(k)), uGlow: u(new THREE.Color(k.id === 'glowshark' ? '#2affc0' : k.id === 'angler' ? '#9ff0ff' : '#58b8ff')), uSpark: u(tr.spark || 0), uBox: u(new V4(1, 1, 1, 1)),
      uC1: u(hexLin(candy ? candy[1] : '#fff')), uC2: u(hexLin(candy ? candy[2] : '#fff')), uC3: u(hexLin(candy ? candy[3] : '#fff')) };
    const g = geoOf(k, lite), group = new THREE.Group(), body = new THREE.Mesh(g.body, makeMaterial(k, U, false)); group.add(body); let fins = null;
    U.uSpan.value = S.span || .4;
    if (g.fins && g.fins.index.count) { fins = new THREE.Mesh(g.fins, makeMaterial(k, U, true)); fins.renderOrder = 1; group.add(fins); }
    group.name = 'fish-' + k.id; const scale = new THREE.Vector3(); let fold = 0, pec = 0, amp = .3, turn = 0, mouth = 0, breathe = Math.random() * 9;
    const M = {
      group, id: k.id, view: k.top ? 'top' : 'side', body, fins, uniforms: U,
      // pose: beat (tail beats a second), amp 0..1, turn -1..1, mouthOpen, puff, lit (all 0..1). Optional: sail 0..1 (1 = back fin fully up), pec 0..1 (side fins held out).
      update(dt, pose) {
        const beat = pose.beat || 0, e = 1 - Math.exp(-dt * 9), slow = 1 - Math.exp(-dt * 3.5);
        U.uPh.value = (U.uPh.value + beat * dt * 6.2832) % 6283.185; U.uT.value = (U.uT.value + dt) % 1000;
        amp += (clamp(pose.amp || 0, 0, 1.4) - amp) * e; turn += (clamp(pose.turn || 0, -1.3, 1.3) - turn) * e; breathe += dt * (1.6 + beat);
        const pant = Math.max(0, Math.sin(breathe)) * .05, mo = clamp(pose.mouthOpen || 0); mouth += (Math.max(mo, pant) - mouth) * Math.min(1, dt * 16);
        const wantFold = pose.sail != null ? 1 - pose.sail : (tr.fold || 0) * clamp((beat * (pose.amp || 0) - .9) / 1.4) * (1 - .8 * (pose.lit || 0)); fold += (wantFold - fold) * slow;
        const wantPec = pose.pec != null ? pose.pec : pose.airborne ? 1 : clamp(Math.abs(turn) * .6 + (beat < 1 ? .3 : .05)); pec += (wantPec - pec) * slow;
        U.uAmp.value = amp; U.uTurn.value = turn; U.uMouth.value = mouth * (tr.bite || 1); U.uFold.value = fold; U.uPec.value = pec; U.uPuff.value = clamp(pose.puff || 0); U.uLit.value = tr.lit ? clamp(pose.lit || 0) : 0;
        U.uFlutter.value = pose.airborne ? 2 : 1; group.getWorldScale(scale); U.uBox.value.x = scale.x;
      },
      setWet(v) { U.uWet.value = clamp(v); },
      triangles: (g.body.index.count + (fins ? g.fins.index.count : 0)) / 3,
      dispose() { if (group.parent) group.parent.remove(group); if (!M.free) { M.free = true; (k.pool[lite ? 1 : 0] = k.pool[lite ? 1 : 0] || []).push(M); } },   // kept for the next fish of this kind
    };
    return M;
  }

  function make(id, o = {}) {
    const k = kindNow(id), L = o.lite ? 1 : 0, M = (k.pool[L] && k.pool[L].pop()) || newInstance(k, !!o.lite);
    M.free = false; const U = M.uniforms; U.uWet.value = U.uLit.value = U.uPuff.value = U.uMouth.value = U.uTurn.value = 0; M.group.position.set(0, 0, 0); M.group.rotation.set(0, 0, 0); M.group.scale.setScalar(1); M.group.visible = true;
    return M;
  }

  // ----- Pictures for the fish book -----
  let studio = null; const shots = new Map();
  function candyShot(id) {      // candy fish are drawn in 3D with their own tiny camera
    if (!studio) { const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(640, 480, false); r.toneMapping = THREE.ACESFilmicToneMapping; const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 4 / 3, .1, 20); cam.position.set(.35, .35, 3.05); cam.lookAt(0, 0, 0);
      const d = new THREE.DirectionalLight('#fff', 2); d.position.set(1, 2.4, 1.8); sc.add(d, new THREE.HemisphereLight('#fff', '#ffd8ea', .7)); studio = { r, sc, cam, F: createFishFactory(THREE, { envMap: softBox(THREE, r) }) }; }
    const { r, sc, cam, F } = studio; return F.load([id]).then(() => { const M = F.make(id); M.setWet(.4); if (M.view === 'top') M.group.rotation.set(.95, .35, 0); else M.group.rotation.y = -.28; M.update(.001, { beat: 0, amp: .25, sail: 1, pec: .5 }); sc.add(M.group); r.render(sc, cam); const c = newCanvas(640, 480); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(r.domElement, 0, 0); M.dispose(); return trim(c, g); });
  }
  function trim(c, g) {        // cut away the empty space around a picture
    const w = c.width, h = c.height, d = g.getImageData(0, 0, w, h).data; let a = w, b = 0, t = h, u = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 12) { if (x < a) a = x; if (x > b) b = x; if (y < t) t = y; if (y > u) u = y; }
    if (b <= a) return c; const o = newCanvas(b - a + 1, u - t + 1); o.getContext('2d').drawImage(c, -a, -t); return o;
  }
  async function thumb(id, w = 320, h = 180, o = {}) {
    const m3 = MORE[id] || {}, candy = !!CANDY_LOOK[id] || !!(m3.rods || m3.barrel || m3.teeth > .012 && DEEP.includes(id)); let src;
    if (candy && !shots.has(id)) shots.set(id, await candyShot(id).catch(() => FISH_SHAPES[id] ? loadImage(url(FISH_SHAPES[id])) : paintFish(id).canvas));
    if (candy) src = shots.get(id); else src = kinds.has(id) ? kinds.get(id).img : FISH_SHAPES[id] ? await loadImage(url(FISH_SHAPES[id])).catch(() => paintFish(id).canvas) : paintFish(id).canvas;
    const c = newCanvas(w, h), g = c.getContext('2d'), iw = src.width, ih = src.height, k = Math.min(w * .94 / iw, h * .84 / ih) , W = iw * k, H = ih * k, x = (w - W) / 2, y = (h - H) / 2 - h * .02;
    g.imageSmoothingQuality = 'high';
    if (o.hidden) { const t = newCanvas(w, h), q = t.getContext('2d'); q.imageSmoothingQuality = 'high'; for (let i = 0; i < 4; i++) q.drawImage(src, x, y, W, H); q.globalCompositeOperation = 'source-in'; const s = q.createLinearGradient(0, y, 0, y + H); s.addColorStop(0, '#25384a'); s.addColorStop(1, '#0d1a26'); q.fillStyle = s; q.fillRect(0, 0, w, h); g.drawImage(t, 0, 0); return c; }
    g.shadowColor = 'rgba(8,24,40,.38)'; g.shadowBlur = h * .06; g.shadowOffsetY = h * .035; g.drawImage(src, x, y, W, H); return c;
  }

  return {
    load: (ids) => Promise.all((Array.isArray(ids) ? ids : [ids]).map(loadOne)).then(() => {}),
    make, thumb,
    setEnv(tex) { env = tex; for (const m of mats) { if (!!m.envMap !== !!tex) m.needsUpdate = true; m.envMap = tex; } },
    // Give back the memory of fish we are not using. They come back by themselves the next time they are drawn.
    rest(keep = []) { for (const [id, k] of kinds) if (!keep.includes(id)) { k.map.dispose(); for (const g of Object.values(k.geo)) { g.body.dispose(); if (g.fins) g.fins.dispose(); } k.geo = {}; k.pool.forEach((l) => l.forEach((M) => { for (const q of [M.body, M.fins]) if (q) { mats.delete(q.material); q.material.dispose(); } })); k.pool = []; } },
    hasPhoto: (id) => !!FISH_SHAPES[id], view: (id) => (FISH_SHAPES[id] || {}).view || (['mint'].includes(id) || DRAW_AS[id] === 'ray' ? 'top' : 'side'),
  };
}

// A soft white photo studio for shiny things to reflect.
function softBox(THREE, renderer) {
  const s = new THREE.Scene(), box = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 12), new THREE.MeshBasicMaterial({ color: '#9fb4c4', side: THREE.BackSide })); s.add(box);
  const lamp = (x, y, z, w, h, v) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lamp(0, 4, 1, 5, 2, 5); lamp(-4, 1, 2, 1.2, 3, 2.5); lamp(4, 1.5, 1, 1.5, 3, 3); lamp(0, -3.5, 0, 6, 6, .7);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}
