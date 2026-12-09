// ---------- evolution rules: grades, innovations, sliders, derived stats ----------
// Everything here is data so later eras can add to it.
const GRADES = [
  { id: 'chordate', short: 'Chordate', name: 'Early chordate', like: 'Pikaia-like' },
  { id: 'jawless', short: 'Jawless fish', name: 'Jawless fish', like: 'like the first fishes' },
  { id: 'jawed', short: 'Jawed fish', name: 'Jawed fish', like: 'like an early jawed fish' },
  { id: 'bony', short: 'Bony fish', name: 'Bony fish', like: 'like an early bony fish' },
  { id: 'lobefin', short: 'Lobe-fin', name: 'Lobe-finned fish', like: 'Eusthenopteron-like' },
  { id: 'fishapod', short: 'Fishapod', name: 'Fishapod', like: 'Tiktaalik-like' },
  { id: 'tetrapod', short: 'Tetrapod', name: 'Early tetrapod', like: 'Ichthyostega-like' },
  { id: 'walker', short: 'Walker', name: 'Amphibian-grade walker', like: 'like the first true walkers' },
  { id: 'amniote', short: 'Amniote', name: 'First amniote', like: 'Hylonomus-like' },
];

// kind: grade (new body plan, dearest) | structure (new organ) | sense | feeding | skin | life (reproduction, metabolism)
const INNOV = [
  { id: 'cranium', kind: 'grade', grade: 1, name: 'Skull, eyes and gills', cost: 50, req: [],
    plus: 'A head with eyes: you see danger coming, swim harder and can suck in small soft prey.', minus: 'A brain and eyes burn energy: more food needed.',
    looks: 'A distinct head with eyes and gill openings; a real tail fin.' },
  { id: 'jaws', kind: 'grade', grade: 2, name: 'Jaws', cost: 105, req: ['cranium'],
    plus: 'The front gill arches become jaws. You can bite, seize and swallow much larger prey.', minus: 'A heavier head: a little slower, hungrier.',
    looks: 'A hinged lower jaw with small teeth.' },
  { id: 'bone', kind: 'grade', grade: 3, name: 'Bony skeleton and scales', cost: 115, req: ['jaws'],
    plus: 'Bone braces the body: more health, a stronger bite, light scale armour.', minus: 'Bone is heavy and costly to grow: more food needed.',
    looks: 'Overlapping scales, gill covers, rayed fins.' },
  { id: 'lobefins', kind: 'grade', grade: 4, name: 'Lobed fins', cost: 125, req: ['bone', 'pairedfins'],
    plus: 'Fleshy fins with bones inside: sharp turns, and you can shove through shallows and weed.', minus: 'Less sleek: top swimming speed drops a little.',
    looks: 'Paired fins on muscular stalks.' },
  { id: 'wrists', kind: 'grade', grade: 5, name: 'Neck and wrists', cost: 145, req: ['lobefins', 'lung'],
    plus: 'A flat head on a neck and fins that prop you up. You can haul out onto mud for a short time.', minus: 'A body built for the shallows: slower in open water.',
    looks: 'Flat head with eyes on top, a neck, sturdy front fins.' },
  { id: 'digits', kind: 'grade', grade: 6, name: 'Limbs with digits', cost: 165, req: ['wrists'],
    plus: 'Fins become legs with toes. You walk on land, clumsily, for longer.', minus: 'Legs drag in water: worse swimming.',
    looks: 'Four legs with splayed toes.' },
  { id: 'ribcage', kind: 'grade', grade: 7, name: 'Sturdy spine and ribs', cost: 175, req: ['digits'],
    plus: 'Ribs and a locked spine carry your weight: faster walking, more health, long stays ashore.', minus: 'A stiff body swims poorly and needs more food.',
    looks: 'A barrel chest, longer legs, no tail fin.' },
  { id: 'amnion', kind: 'grade', grade: 8, name: 'Shelled egg', cost: 210, req: ['ribcage', 'dryskin'],
    plus: 'An egg with its own pond inside. You can nest on dry ground, far from water.', minus: 'Big yolky eggs take more food to produce.',
    looks: 'A slim, lizard-like body with claws.' },

  { id: 'pairedfins', kind: 'structure', name: 'Paired fins', cost: 65, req: ['cranium'],
    plus: 'A pair of fins behind the head: much tighter turns and quick braking.', minus: 'A little extra drag.',
    looks: 'Two side fins behind the gills.' },
  { id: 'shield', kind: 'structure', name: 'Bony head shield', cost: 65, req: ['cranium'],
    plus: 'Plates of bone over the head blunt every bite. Unlocks the armour slider.', minus: 'Heavy: slower and hungrier.',
    looks: 'A broad plated head.' },
  { id: 'spines', kind: 'structure', name: 'Fin spines', cost: 55, req: ['pairedfins'],
    plus: 'Stiff spines make you painful to swallow: attackers are hurt and often let go.', minus: 'Slightly worse turning.',
    looks: 'Sharp spines in front of the fins and along the back.' },
  { id: 'lung', kind: 'structure', name: 'Gut-pouch lung', cost: 80, req: ['bone'],
    plus: 'A pouch off the gut holds gulped air. Dead, oxygen-poor water no longer chokes you.', minus: 'Another organ to feed.',
    looks: 'Nostrils on the snout and a deeper throat.' },
  { id: 'dryskin', kind: 'skin', name: 'Waterproof skin', cost: 90, req: ['digits'],
    plus: 'Tough, horny skin holds water in. You stop drying out on land.', minus: 'Skin can no longer breathe underwater: shorter dives in dead water.',
    looks: 'Dry, finely scaled skin.' },

  { id: 'lateral', kind: 'sense', name: 'Lateral line', cost: 40, req: ['cranium'],
    plus: 'Pressure sensors along the flanks feel movement all around you, even in murk.', minus: 'A small running cost. Useless in air.',
    looks: 'A line of pale pores along each flank.' },
  { id: 'smell', kind: 'sense', name: 'Keen smell', cost: 40, req: ['cranium'],
    plus: 'You scent food from much farther away, and a second marker tracks the nearest prey you can eat.', minus: 'A small running cost.',
    looks: 'Fleshy barbels by the mouth.' },
  { id: 'eyelids', kind: 'sense', name: 'Eyelids', cost: 35, req: ['wrists'],
    plus: 'Lids and tears keep eyes wet in air: full eyesight on land.', minus: 'A small running cost.',
    looks: 'Hooded, lidded eyes.' },
  { id: 'ears', kind: 'sense', name: 'Eardrums', cost: 45, req: ['digits'],
    plus: 'You hear footsteps and wingbeats on land, all around you.', minus: 'A small running cost.',
    looks: 'A dark eardrum behind each eye.' },

  { id: 'fangs', kind: 'feeding', name: 'Shearing teeth', cost: 50, req: ['jaws'], excl: ['crushers'],
    plus: 'Blade-like teeth: bites on soft-bodied prey do far more damage.', minus: 'Poor against shells. Rules out crushing plates.',
    looks: 'Long pointed teeth.' },
  { id: 'crushers', kind: 'feeding', name: 'Crushing tooth plates', cost: 50, req: ['jaws'], excl: ['fangs'],
    plus: 'Flat grinding plates crack shells and armour that turn other bites.', minus: 'A slower, weaker bite on soft prey. Rules out shearing teeth.',
    looks: 'A broad, heavy snout.' },
  { id: 'tongue', kind: 'feeding', name: 'Sticky tongue', cost: 45, req: ['digits'],
    plus: 'On land, flick out a tongue to pick off insects from a distance.', minus: 'A small running cost.',
    looks: 'A pink tongue that flicks out when you bite on land.' },

  { id: 'camo', kind: 'skin', name: 'Disruptive camouflage', cost: 40, req: [],
    plus: 'Broken blotches hide your outline: hunters notice you later.', minus: 'Pigment cells cost a little energy.',
    looks: 'Dark blotches and bars over the back.' },
  { id: 'burst', kind: 'life', name: 'Fast-twitch muscle', cost: 50, req: ['cranium'],
    plus: 'White muscle for sprints: faster dashes that last longer.', minus: 'Muscle is hungry tissue.',
    looks: 'A thicker, more muscular tail stalk.' },
  { id: 'clutch', kind: 'life', name: 'Larger clutches', cost: 45, req: [],
    plus: 'More eggs, more surviving siblings: death costs you fewer points.', minus: 'More eggs to fill: more food needed before breeding.',
    looks: 'A fuller belly.' },
];
const INN = {}; INNOV.forEach(i => INN[i.id] = i);

// sliders: notches moved cost more the further from the starting form they are
const SLIDERS = [
  { id: 'size', name: 'Body length', min: 0, max: 14, def: 0, base: 8, step: 2, req: null,
    plus: 'More health, stronger bite, bigger mouthfuls', minus: 'More food to grow, wider turns, easier to spot' },
  { id: 'girth', name: 'Build', min: 0, max: 8, def: 3, base: 6, step: 1.5, req: null,
    plus: 'More health and reserves', minus: 'More drag, more food' },
  { id: 'tail', name: 'Tail fin', min: 0, max: 8, def: 1, base: 6, step: 1.5, req: null,
    plus: 'Faster swimming and sprinting', minus: 'More food; drags on land' },
  { id: 'metab', name: 'Metabolism', min: 0, max: 8, def: 3, base: 6, step: 1.5, req: null,
    plus: 'Faster, quicker to recover from sprints and wounds', minus: 'Burns through food' },
  { id: 'eyes', name: 'Eyes', min: 0, max: 8, def: 2, base: 6, step: 1.5, req: 'cranium',
    plus: 'See threats and prey from further away', minus: 'Costly nerve tissue: more food' },
  { id: 'fins', name: 'Paired fins / limbs', min: 0, max: 8, def: 2, base: 6, step: 1.5, req: 'pairedfins',
    plus: 'Tighter turns; with legs, faster walking', minus: 'More drag when swimming' },
  { id: 'jaw', name: 'Jaw size', min: 0, max: 8, def: 2, base: 7, step: 1.5, req: 'jaws',
    plus: 'Harder bite, swallow bigger prey', minus: 'Heavy head: slower, hungrier' },
  { id: 'armour', name: 'Armour thickness', min: 0, max: 8, def: 1, base: 7, step: 1.5, req: 'shield|bone',
    plus: 'Shrug off more of every bite', minus: 'Slower and hungrier' },
];
const SLD = {}; SLIDERS.forEach(s => SLD[s.id] = s);
const MAX_SLIDER_STEP = 2;   // notches per generation: evolution is gradual

const LOOKS = {
  hues: [
    { name: 'Olive', top: [0.50, 0.52, 0.30], bot: [0.90, 0.88, 0.76], mark: [0.20, 0.22, 0.12] },
    { name: 'Slate', top: [0.40, 0.49, 0.56], bot: [0.90, 0.92, 0.9], mark: [0.14, 0.2, 0.26] },
    { name: 'Rust', top: [0.66, 0.40, 0.25], bot: [0.92, 0.84, 0.7], mark: [0.32, 0.15, 0.09] },
    { name: 'Sand', top: [0.76, 0.67, 0.48], bot: [0.94, 0.9, 0.8], mark: [0.45, 0.34, 0.2] },
    { name: 'Moss', top: [0.34, 0.52, 0.36], bot: [0.86, 0.9, 0.72], mark: [0.1, 0.24, 0.14] },
    { name: 'Ember', top: [0.3, 0.26, 0.25], bot: [0.88, 0.7, 0.5], mark: [0.85, 0.45, 0.15] },
  ],
  patterns: ['Plain', 'Mottled', 'Banded', 'Spotted'],
};

function newGenome() {
  const g = { s: {}, i: {}, hue: 0, pat: 0 };
  SLIDERS.forEach(s => g.s[s.id] = s.def);
  return g;
}
function cloneGenome(g) { return { s: Object.assign({}, g.s), i: Object.assign({}, g.i), hue: g.hue, pat: g.pat }; }
function gradeOf(g) { let gr = 0; for (const i of INNOV) if (i.kind === 'grade' && g.i[i.id] && i.grade > gr) gr = i.grade; return gr; }
function sliderUnlocked(g, s) { if (!s.req) return true; return s.req.split('|').some(r => g.i[r]); }
function notchCost(s, from, to) {   // cost of moving one notch from -> to (|to-from| = 1)
  const far = Math.abs(to - s.def), c = s.base + s.step * Math.max(0, far - 1);
  return Math.round(to > from ? c : c * 0.5);   // losing a structure is cheaper than building one
}
function sliderMoveCost(s, from, to) { let c = 0, d = to > from ? 1 : -1; for (let v = from; v !== to; v += d) c += notchCost(s, v, v + d); return c; }
function innovMissing(g, inn) { return inn.req.filter(r => !g.i[r]); }
function innovExcluded(g, inn) { return (inn.excl || []).filter(r => g.i[r]); }
const lenOfSize = n => 0.05 * Math.pow(1.26, n);

// natural scaling shared by the player and every other animal
const natHP = len => 20 * (len / 0.05);
const natBite = len => 6 * (len / 0.05);
const natSpeed = (bls, len) => bls * Math.pow(len, 0.8) * Math.pow(0.05, 0.2);

function computeStats(g) {
  const s = g.s, I = g.i, gr = gradeOf(g);
  const len = lenOfSize(s.size), girth = 0.8 + 0.08 * s.girth;
  const st = { grade: gr, len, girth };
  const armourOn = I.shield || I.bone;
  const fins = I.pairedfins ? s.fins : 0, jaw = I.jaws ? s.jaw : 0, eyes = I.cranium ? s.eyes : 0, arm = armourOn ? s.armour : 0;
  st.hp = natHP(len) * (0.7 + 0.1 * s.girth) * (1 + (I.bone ? 0.2 : 0) + (I.ribcage ? 0.2 : 0));
  let biteK = gr < 1 ? 0.12 : gr < 2 ? 0.3 : 0.7 + 0.13 * jaw;
  if (I.bone) biteK *= 1.15; if (I.fangs) biteK *= 1.45; if (I.crushers) biteK *= 0.9;
  st.bite = natBite(len) * biteK;
  st.pierce = I.crushers ? 0.75 : I.fangs ? 0 : 0.15;
  st.gape = gr < 1 ? 0.22 : gr < 2 ? 0.34 : 0.42 + 0.045 * jaw;
  st.armour = Math.min(0.62, (I.shield ? 0.14 + 0.045 * arm : 0) + (I.bone ? 0.06 + 0.02 * arm : 0) + (I.dryskin ? 0.04 : 0));
  const heavy = (I.shield ? 0.14 + 0.04 * arm : 0) + (I.bone ? 0.012 * arm : 0);
  const gradeSwim = [0.8, 1, 1, 1.03, 0.97, 0.84, 0.72, 0.6, 0.5][gr];
  let bls = 2.3 + 0.2 * s.tail + 0.11 * s.metab - 0.09 * (s.girth - 3) - 0.03 * jaw - 0.02 * fins - (I.spines ? 0.03 : 0);
  bls = Math.max(0.9, bls * gradeSwim * (1 - heavy));
  st.swimBL = bls; st.swim = natSpeed(bls, len);
  const landBase = [0, 0, 0, 0, 0, 0.95, 1.35, 1.9, 2.5][gr];
  let lbl = landBase ? landBase + 0.09 * fins + 0.06 * s.metab - 0.05 * s.tail - 0.07 * (s.girth - 3) : 0;
  lbl = Math.max(landBase ? 0.5 : 0, lbl * (1 - heavy));
  st.landBL = lbl; st.land = natSpeed(lbl, len);
  st.sprintMul = 1.55 + (I.burst ? 0.2 : 0);
  st.stamina = 2.4 + 0.3 * s.metab + (I.burst ? 1.6 : 0);
  st.turn = Math.max(1.7, 3.4 * Math.pow(0.05 / len, 0.22) * (1 + (I.pairedfins ? 0.3 + 0.07 * fins : 0) + (I.lobefins ? 0.15 : 0)) * (1 - 0.025 * s.girth) * (I.spines ? 0.94 : 1));
  let up = 1 + 0.08 * (s.metab - 3) + 0.035 * s.tail + 0.05 * (s.girth - 3) + 0.025 * eyes + 0.03 * jaw + 0.02 * fins;
  up += (I.cranium ? 0.12 : 0) + (I.jaws ? 0.06 : 0) + (I.bone ? 0.08 : 0) + (I.shield ? 0.1 + 0.035 * arm : 0) + (I.lung ? 0.05 : 0) + (I.ribcage ? 0.08 : 0);
  ['lateral', 'smell', 'eyelids', 'ears', 'tongue', 'camo'].forEach(k => { if (I[k]) up += 0.025; });
  if (I.burst) up += 0.07;
  st.upkeep = Math.max(0.5, up);
  st.growMul = (0.7 + 0.1 * s.girth) * (1 + (I.clutch ? 0.12 : 0) + (I.amnion ? 0.12 : 0));
  st.sight = gr < 1 ? 3.5 : 5.5 + 1.5 * eyes;          // body lengths
  st.sightAir = st.sight * (I.eyelids ? 1 : 0.55);
  st.lateral = I.lateral ? 10 : 0; st.hear = I.ears ? 15 : 0; st.smell = I.smell ? 34 : 0;
  st.stealth = (I.camo ? 0.7 : 1);
  st.breath = I.lung ? Infinity : Math.round((16 - 0.6 * s.metab + (gr >= 1 ? 2 : 0)) * (I.dryskin ? 0.6 : 1));
  st.landTime = I.dryskin ? Infinity : [0, 0, 0, 0, 0, 26, 44, 80, 80][gr];
  st.deathLoss = I.clutch ? 0.12 : 0.25;
  st.regen = 0.012 + 0.004 * s.metab;
  st.spiny = I.spines ? 1 : 0; st.tongue = I.tongue ? 1 : 0;
  Quiz.apply(st, I);      // mastered innovations: permanent bonuses won by answering, never bought
  return st;
}
// stats shown in the evolution screen: [key, label, formatter, higherIsBetter, normaliser for the bar]
const STAT_ROWS = [
  ['hp', 'Health', v => Math.round(v), 1],
  ['bite', 'Bite', v => v < 10 ? v.toFixed(1) : Math.round(v), 1],
  ['armourPct', 'Armour', v => Math.round(v) + '%', 1],
  ['swimBL', 'Swim speed', v => v.toFixed(2), 1],
  ['turn', 'Turning', v => v.toFixed(2), 1],
  ['landBL', 'Walk speed', v => v ? v.toFixed(2) : 'none', 1],
  ['food', 'Food needed', v => v.toFixed(2), 0],
  ['senses', 'Senses', v => v.toFixed(1), 1],
  ['breathS', 'Breath in dead water', v => v > 900 ? 'no limit' : Math.round(v) + ' s', 1],
  ['landS', 'Time on land', v => v > 900 ? 'no limit' : v ? Math.round(v) + ' s' : 'none', 1],
];
function displayStats(g) {
  const st = computeStats(g);
  return { hp: st.hp, bite: st.bite, armourPct: st.armour * 100, swimBL: st.swimBL, turn: st.turn, landBL: st.landBL,
    food: st.upkeep * st.growMul * Math.pow(st.len / 0.05, 0.35), senses: Math.max(st.sight, st.lateral, st.hear) + (st.smell ? 2 : 0) + (st.lateral ? 2 : 0) + (st.hear ? 2 : 0),
    breathS: st.breath === Infinity ? 999 : st.breath, landS: st.landTime === Infinity ? 999 : st.landTime };
}
