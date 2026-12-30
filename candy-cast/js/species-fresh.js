// More fish from the lakes and rivers of the whole world!
// Each one is written just like the fish in species.js (all the words are explained there), plus:
//   homes.in      the kinds of water it lives in: lake, river, shore, flats
//   homes.where   the parts of the world it lives in (the codes are in places.js)
//   homes.t       the coldest and warmest water it is happy in, in Celsius
//   wild: true    it lives out in the big wide world, not at one of the first ten spots
// spot is the old spot it is most like. It is only used for coins and tackle tips.

const LIST = [];
function add(s, waters, where, t) {
  s.magic = false; s.protect = !!s.protect; s.water = 'fresh'; s.wild = true;
  s.homes = { in: waters.split(' '), where: where.split(' '), t };
  LIST.push(s);
}

// ---------- North America ----------
add({ id: 'laketrout', name: "Lake Trout", sci: 'Salvelinus namaycush', spot: 'dock', min: 15, max: 50, r: 3, fav: 'berry',
    depth: [5, 40], weightK: .00038, lvl: 3, power: 2, swim: 'subcarangiform', bite: 'slam',
    fight: { moves: { dive: 5, shake: 4, roll: 2, run: 2 }, bottom: true, stamina: 1.1 },
    fact: "Lake trout grow slowly in icy lakes, and some live for more than 50 years.",
    moves: "Bores straight down deep and shakes its head" },
  'lake', 'nwamerica namerica europe easia samerica nzealand', [2, 14]);
add({ id: 'whitebass', name: "White Bass", sci: 'Morone chrysops', spot: 'dock', min: 8, max: 18, r: 1, fav: 'cherry',
    depth: [0, 6], weightK: .0005, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'slam',
    fight: { moves: { run: 4, shake: 3, dive: 2 }, school: true, strength: 1.15 },
    fact: "A school of white bass can chase tiny fish to the top and make the water look like it is boiling.",
    moves: "Hits fast and pulls hard for its size" },
  'lake river', 'namerica', [8, 29]);
add({ id: 'striper', name: "Striped Bass", sci: 'Morone saxatilis', spot: 'river', min: 18, max: 54, r: 3, fav: 'berry',
    depth: [0, 12], weightK: .00045, lvl: 5, power: 3, swim: 'subcarangiform', bite: 'slam',
    fight: { moves: { run: 6, dive: 3, shake: 4, thrash: 1 }, speed: 7, stamina: 1.1, open: 'run' },
    fact: "Striped bass live in the sea but swim up rivers to lay their eggs.",
    moves: "One big splash, then a long, strong run" },
  'river lake shore', 'namerica nwamerica nwatl nepac', [8, 26]);
add({ id: 'alligator', name: "Alligator Gar", sci: 'Atractosteus spatula', spot: 'river', min: 48, max: 100, r: 4, fav: 'rainbow',
    depth: [0, 6], weightK: .00028, lvl: 9, power: 5, swim: 'subcarangiform', bite: 'run',
    fight: { moves: { run: 4, roll: 3, thrash: 4, jump: 2, sulk: 2, shake: 2 }, jumpH: .8, speed: 6, air: true },
    fact: "An alligator gar has two rows of big teeth on top, a bit like a real alligator.",
    moves: "Swims off slowly with the bait, then rolls, runs and crashes about on top" },
  'river lake', 'namerica camerica', [14, 32]);
add({ id: 'paddlefish', name: "Paddlefish", sci: 'Polyodon spathula', spot: 'river', min: 40, max: 80, r: 4, fav: 'grape', protect: true,
    depth: [1, 10], weightK: .00025, lvl: 7, power: 4, swim: 'subcarangiform', bite: 'sip',
    fight: { moves: { run: 5, circle: 2, roll: 2, dive: 2 }, stamina: 1.15, speed: 5 },
    fact: "A paddlefish uses its long paddle to feel the tiny electric tingles of the little animals it eats.",
    moves: "Long, steady, heavy runs with the current" },
  'river lake', 'namerica', [8, 28]);
add({ id: 'bluecat', name: "Blue Catfish", sci: 'Ictalurus furcatus', spot: 'river', min: 20, max: 57, r: 3, fav: 'grape',
    depth: [2, 15], weightK: .0006, lvl: 6, power: 4, swim: 'subcarangiform', bite: 'run',
    fight: { moves: { dive: 4, run: 4, roll: 3, sulk: 2, shake: 2 }, bottom: true, strength: 1.1 },
    fact: "The blue catfish is the biggest catfish in North America.",
    moves: "Bends the rod right over, then rolls and pulls for the bottom" },
  'river lake', 'namerica camerica', [10, 31]);
add({ id: 'flathead', name: "Flathead Catfish", sci: 'Pylodictis olivaris', spot: 'river', min: 18, max: 55, r: 3, fav: 'orange',
    depth: [1, 10], weightK: .00054, lvl: 6, power: 4, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { cover: 4, dive: 4, sulk: 3, shake: 3, run: 2 }, cover: 'roots', bottom: true, strength: 1.15 },
    fact: "Flathead catfish hide under sunken logs all day and hunt live fish at night.",
    moves: "Bulldozes back to its sunken log" },
  'river lake', 'namerica camerica', [12, 31]);
add({ id: 'drum', name: "Freshwater Drum", sci: 'Aplodinotus grunniens', spot: 'dock', min: 10, max: 32, r: 1, fav: 'grape',
    depth: [1, 12], weightK: .00056, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'tap',
    fight: { moves: { dive: 3, shake: 4, run: 2, sulk: 1 }, bottom: true, grunt: true },
    fact: "Drum make a grunting sound, and they have big ear stones that people call lucky stones.",
    moves: "Slow, strong tugs down low, and it may grunt at you" },
  'lake river', 'namerica camerica', [6, 30]);
add({ id: 'rockbass', name: "Rock Bass", sci: 'Ambloplites rupestris', spot: 'dock', min: 5, max: 12, r: 1, fav: 'lime',
    depth: [0, 5], weightK: .0008, lvl: 1, power: 1, swim: 'labriform', bite: 'inhale',
    fight: { moves: { circle: 3, shake: 3, cover: 2 }, cover: 'rocks' },
    fact: "Rock bass have bright red eyes, and they are really a kind of sunfish.",
    moves: "A quick gulp, a short tug, then it slides in sideways" },
  'lake river', 'namerica europe', [6, 28]);
add({ id: 'golden', name: "Golden Trout", sci: 'Oncorhynchus aguabonita', spot: 'river', min: 6, max: 20, r: 3, fav: 'lemon',
    depth: [0, 3], weightK: .00042, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'sip',
    fight: { moves: { run: 4, jump: 3, shake: 3 }, jumpH: .6, speed: 4 },
    fact: "The golden trout comes from streams high in the mountains, and it is California's state fish.",
    moves: "A tiny sip, then bright gold flashes all over the pool" },
  'river lake', 'nwamerica', [3, 17]);
add({ id: 'dolly', name: "Dolly Varden", sci: 'Salvelinus malma', spot: 'river', min: 8, max: 32, r: 1, fav: 'cherry',
    depth: [0, 6], weightK: .0004, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'slam',
    fight: { moves: { run: 4, shake: 3, roll: 3, dive: 1 }, school: true },
    fact: "This spotty fish is named after Dolly Varden, a girl in a Charles Dickens book who wore bright clothes.",
    moves: "Rolls, twists and tugs near the bottom" },
  'river lake shore', 'nwamerica nasia easia nepac nwpac', [2, 15]);
add({ id: 'pink', name: "Pink Salmon", sci: 'Oncorhynchus gorbuscha', spot: 'river', min: 14, max: 28, r: 1, fav: 'cherry',
    depth: [0, 8], weightK: .00045, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'tap',
    fight: { moves: { run: 4, shake: 2, jump: 2, roll: 1 }, jumpH: .6, school: true, speed: 5.5 },
    fact: "When male pink salmon swim home up the river, they grow a big hump on their backs.",
    moves: "Quick runs in a big, busy crowd" },
  'river shore', 'nwamerica namerica nasia easia nepac nwpac', [4, 15]);
add({ id: 'burbot', name: "Burbot", sci: 'Lota lota', spot: 'dock', min: 12, max: 38, r: 2, fav: 'grape',
    depth: [3, 30], weightK: .00032, lvl: 1, power: 1, swim: 'anguilliform', bite: 'suck',
    fight: { moves: { roll: 4, sulk: 3, dive: 2, shake: 1 }, bottom: true, strength: .8, speed: 2.5 },
    fact: "The burbot is a cousin of the cod that lives in fresh water, and it lays its eggs under the ice.",
    moves: "Twists like an eel and hugs the bottom" },
  'lake river', 'nwamerica namerica europe nasia easia', [0, 14]);
add({ id: 'redear', name: "Redear Sunfish", sci: 'Lepomis microlophus', spot: 'dock', min: 6, max: 15, r: 1, fav: 'orange',
    depth: [1, 5], weightK: .0008, lvl: 1, power: 1, swim: 'labriform', bite: 'crunch',
    fight: { moves: { circle: 5, dive: 2, shake: 2 }, school: true, bottom: true },
    fact: "People call the redear the shellcracker because it crunches up snails.",
    moves: "Pulls in strong circles close to the bottom" },
  'lake river', 'namerica nwamerica camerica islands', [11, 32]);
add({ id: 'shad', name: "American Shad", sci: 'Alosa sapidissima', spot: 'river', min: 14, max: 28, r: 2, fav: 'lime',
    depth: [0, 6], weightK: .00042, lvl: 1, power: 1, swim: 'carangiform', bite: 'tap',
    fight: { moves: { run: 5, jump: 4, shake: 2 }, jumpH: .8, speed: 6, school: true, open: 'run' },
    fact: "Shad can hear the super high clicks that dolphins make, so they know when to swim away.",
    moves: "Silvery runs, sudden turns and splashy jumps" },
  'river', 'namerica nwamerica', [8, 21]);

// ---------- Europe ----------
add({ id: 'roach', name: "Roach", sci: 'Rutilus rutilus', spot: 'dock', min: 5, max: 17, r: 1, fav: 'cherry',
    depth: [0, 5], weightK: .0006, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'peck',
    fight: { moves: { shake: 3, run: 2, circle: 1 }, school: true, strength: .9 },
    fact: "In spring, male roach grow tiny white bumps that make them feel like sandpaper.",
    moves: "Little nibbles, then a quick jagging wiggle" },
  'lake river', 'europe nasia australia africa islands', [3, 26]);
add({ id: 'bream', name: "Common Bream", sci: 'Abramis brama', spot: 'dock', min: 10, max: 30, r: 1, fav: 'lemon',
    depth: [1, 8], weightK: .0006, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'lift',
    fight: { moves: { circle: 3, sulk: 2, dive: 2, shake: 1 }, school: true, bottom: true, strength: .8, speed: 2.5 },
    fact: "A bream can push its mouth out into a tube to suck food from the mud.",
    moves: "Lifts the bobber, then leans its wide side on the line" },
  'lake river', 'europe nasia', [4, 27]);
add({ id: 'tench', name: "Tench", sci: 'Tinca tinca', spot: 'dock', min: 8, max: 26, r: 2, fav: 'lime',
    depth: [1, 5], weightK: .0007, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'lift',
    fight: { moves: { cover: 3, dive: 3, run: 2, circle: 1 }, cover: 'weeds', bottom: true, strength: 1.15 },
    fact: "A tench has tiny scales, thick slime and little red eyes.",
    moves: "Fizzy bubbles, a slow lift, then a stubborn push into the weeds" },
  'lake river', 'europe nasia australia nzealand samerica africa sasia', [6, 28]);
add({ id: 'rudd', name: "Rudd", sci: 'Scardinius erythrophthalmus', spot: 'dock', min: 5, max: 17, r: 1, fav: 'orange',
    depth: [0, 2], weightK: .00064, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'sip',
    fight: { moves: { run: 3, shake: 2, circle: 2 }, school: true },
    fact: "A rudd's mouth points up, which is just right for sipping bugs off the top of the water.",
    moves: "Sips at the top, then dashes for the lily pads" },
  'lake river', 'europe nasia nzealand africa', [6, 28]);
add({ id: 'eperch', name: "European Perch", sci: 'Perca fluviatilis', spot: 'dock', min: 5, max: 20, r: 1, fav: 'cherry',
    depth: [0, 8], weightK: .00064, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'tap',
    fight: { moves: { shake: 4, dive: 3, run: 2 }, school: true },
    fact: "A mother perch lays her eggs in one long, lacy ribbon draped over the water plants.",
    moves: "Tap tap, then a bouncy, jagging fight" },
  'lake river', 'europe nasia australia nzealand africa islands', [3, 26]);
add({ id: 'zander', name: "Zander", sci: 'Sander lucioperca', spot: 'dock', min: 14, max: 40, r: 2, fav: 'berry',
    depth: [2, 12], weightK: .00038, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'tap',
    fight: { moves: { shake: 5, dive: 3, run: 2 }, bottom: true },
    fact: "The zander is a cousin of the walleye, and its big shiny eyes help it hunt in the gloom.",
    moves: "A sharp knock, then heavy head shakes down deep" },
  'lake river', 'europe nasia africa islands', [4, 28]);
add({ id: 'wels', name: "Wels Catfish", sci: 'Silurus glanis', spot: 'river', min: 36, max: 110, r: 4, fav: 'rainbow',
    depth: [1, 12], weightK: .00023, lvl: 9, power: 6, swim: 'anguilliform', bite: 'inhale',
    fight: { moves: { dive: 5, run: 4, sulk: 3, roll: 2, shake: 2 }, bottom: true, strength: 1.15, stamina: 1.1, speed: 5 },
    fact: "In one French river, wels catfish learned to lunge onto the bank to catch pigeons!",
    moves: "A giant gulp, then slow, mighty dives to the riverbed" },
  'river lake', 'europe nasia', [10, 29]);
add({ id: 'barbel', name: "Barbel", sci: 'Barbus barbus', spot: 'river', min: 14, max: 36, r: 2, fav: 'orange',
    depth: [1, 5], weightK: .00044, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'run',
    fight: { moves: { run: 5, dive: 4, sulk: 2, shake: 1 }, bottom: true, strength: 1.25, stamina: 1.2, open: 'run' },
    fact: "A barbel has four whiskers for feeling about for food between the river stones.",
    moves: "Whump! The rod bends over and it powers away along the bottom" },
  'river', 'europe', [6, 26]);
add({ id: 'chub', name: "Chub", sci: 'Squalius cephalus', spot: 'river', min: 8, max: 26, r: 1, fav: 'berry',
    depth: [0, 4], weightK: .00056, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'slurp',
    fight: { moves: { run: 3, cover: 4, shake: 2 }, cover: 'roots', open: 'cover' },
    fact: "Chub will eat almost anything, even blackberries that fall in the river.",
    moves: "One big gulp and a dash for the tree roots" },
  'river', 'europe', [4, 26]);
add({ id: 'ide', name: "Ide", sci: 'Leuciscus idus', spot: 'river', min: 8, max: 24, r: 1, fav: 'lemon',
    depth: [0, 5], weightK: .00056, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'sip',
    fight: { moves: { run: 3, shake: 3, circle: 1 }, school: true },
    fact: "There is a golden kind of ide, called the orfe, that people keep in garden ponds.",
    moves: "A soft sip, then steady tugs across the current" },
  'river lake', 'europe nasia', [3, 25]);
add({ id: 'asp', name: "Asp", sci: 'Leuciscus aspius', spot: 'river', min: 14, max: 40, r: 2, fav: 'lime',
    depth: [0, 4], weightK: .00036, lvl: 1, power: 1, swim: 'carangiform', bite: 'slam',
    fight: { moves: { run: 6, thrash: 2, shake: 2 }, speed: 7.5, open: 'run' },
    fact: "The asp is in the carp family, but it chases and eats other fish without any teeth in its jaws.",
    moves: "A huge splash, then one long, blazing run" },
  'river lake', 'europe', [6, 26]);
add({ id: 'gudgeon', name: "Gudgeon", sci: 'Gobio gobio', spot: 'river', min: 3, max: 7, r: 1, fav: 'berry',
    depth: [0, 3], weightK: .0005, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'peck',
    fight: { moves: { run: 1, thrash: 2, shake: 2 }, school: true, bottom: true, speed: 1.4 },
    fact: "Gudgeon make tiny squeaks to talk to each other.",
    moves: "Bold little bites and a tiny, tickly wiggle" },
  'river lake', 'europe', [3, 25]);
add({ id: 'eel', name: "European Eel", sci: 'Anguilla anguilla', spot: 'river', min: 14, max: 44, r: 3, fav: 'grape', protect: true,
    depth: [0, 8], weightK: .00009, lvl: 1, power: 1, swim: 'anguilliform', bite: 'run',
    fight: { moves: { roll: 5, cover: 3, sulk: 2, shake: 1 }, cover: 'weeds', bottom: true, speed: 2.5 },
    fact: "European eels swim thousands of miles to the Sargasso Sea to lay their eggs.",
    moves: "Swims backward and ties itself in wiggly knots" },
  'river lake shore', 'europe africa neatl med', [5, 27]);
add({ id: 'huchen', name: "Huchen", sci: 'Hucho hucho', spot: 'river', min: 24, max: 58, r: 4, fav: 'orange', protect: true,
    depth: [1, 6], weightK: .00036, lvl: 5, power: 3, swim: 'subcarangiform', bite: 'slam',
    fight: { moves: { run: 4, shake: 5, roll: 3, dive: 3 }, bottom: true, strength: 1.1, speed: 6 },
    fact: "People call the huchen the Danube salmon, but it lives in rivers its whole life and never goes to sea.",
    moves: "Heavy head shakes, then a strong roll in the fast water" },
  'river', 'europe', [2, 16]);

// ---------- Asia ----------
add({ id: 'taimen', name: "Taimen", sci: 'Hucho taimen', spot: 'river', min: 30, max: 72, r: 4, fav: 'rainbow', protect: true,
    depth: [0, 6], weightK: .00036, lvl: 8, power: 5, swim: 'subcarangiform', bite: 'slam',
    fight: { moves: { run: 5, shake: 4, jump: 2, thrash: 3, roll: 2 }, jumpH: .9, speed: 7, strength: 1.1 },
    fact: "The taimen is the biggest member of the salmon family in the whole world.",
    moves: "Smashes the bait on top, then thrashes and charges downstream" },
  'river lake', 'nasia easia', [2, 18]);
add({ id: 'lenok', name: "Lenok", sci: 'Brachymystax lenok', spot: 'river', min: 10, max: 28, r: 1, fav: 'orange',
    depth: [0, 4], weightK: .0004, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'sip',
    fight: { moves: { run: 3, shake: 3, roll: 2, dive: 1 }, bottom: true },
    fact: "Some lenok have blunt noses and some have pointy ones, and they live in cold Asian rivers.",
    moves: "A slow sip, then rolls and tugs near the stones" },
  'river lake', 'nasia easia', [1, 18]);
add({ id: 'mahseer', name: "Golden Mahseer", sci: 'Tor putitora', spot: 'river', min: 18, max: 60, r: 4, fav: 'rainbow', protect: true,
    depth: [0, 6], weightK: .00042, lvl: 6, power: 4, swim: 'subcarangiform', bite: 'slam',
    fight: { moves: { run: 8, dive: 3, cover: 2, shake: 1 }, cover: 'rocks', speed: 8, strength: 1.3, stamina: 1.2, open: 'run', far: 1.6 },
    fact: "A big golden mahseer can have scales as large as the palm of your hand.",
    moves: "Races away down the rapids like a runaway train" },
  'river lake', 'sasia', [11, 28]);
add({ id: 'masu', name: "Cherry Salmon", sci: 'Oncorhynchus masou', spot: 'river', min: 8, max: 26, r: 2, fav: 'cherry',
    depth: [0, 5], weightK: .00044, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'sip',
    fight: { moves: { run: 4, jump: 3, roll: 3, shake: 2 }, jumpH: .7, speed: 5 },
    fact: "Some cherry salmon go to sea, and others stay in the river all their lives. In Japan those are called yamame.",
    moves: "Darts, leaps, then spins in the current" },
  'river lake shore', 'easia nasia nwpac', [3, 18]);
add({ id: 'ayu', name: "Ayu", sci: 'Plecoglossus altivelis', spot: 'river', min: 4, max: 12, r: 1, fav: 'lime',
    depth: [0, 2], weightK: .00034, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'bump',
    fight: { moves: { run: 4, circle: 2, thrash: 1 }, speed: 2.5, strength: 1.1 },
    fact: "Ayu are called sweetfish, and they smell like melon or cucumber!",
    moves: "Bumps the bait to guard its patch, then zips about the rapids" },
  'river', 'easia', [10, 26]);
add({ id: 'grasscarp', name: "Grass Carp", sci: 'Ctenopharyngodon idella', spot: 'dock', min: 18, max: 48, r: 2, fav: 'lime',
    depth: [0, 5], weightK: .0005, lvl: 3, power: 2, swim: 'subcarangiform', bite: 'slurp',
    fight: { moves: { run: 6, thrash: 2, circle: 2, jump: 1 }, jumpH: .5, stamina: 1.15, boat: 'run' },
    fact: "Grass carp munch water plants like a lawn mower, so people use them to clear weedy ponds.",
    moves: "Comes in calmly, sees you, and zooms off again" },
  'lake river', 'easia nasia europe namerica camerica sasia africa nzealand samerica', [9, 31]);
add({ id: 'snakehead', name: "Northern Snakehead", sci: 'Channa argus', spot: 'dock', min: 12, max: 36, r: 2, fav: 'grape',
    depth: [0, 3], weightK: .00042, lvl: 1, power: 1, swim: 'anguilliform', bite: 'inhale',
    fight: { moves: { cover: 4, thrash: 4, roll: 2, shake: 3, run: 2 }, cover: 'weeds', strength: 1.15, air: true },
    fact: "A snakehead breathes air, and it can live out of water for days if it stays damp.",
    moves: "Explodes out of the weeds, then twists right back in" },
  'lake river', 'easia nasia namerica', [8, 30]);
add({ id: 'crucian', name: "Crucian Carp", sci: 'Carassius carassius', spot: 'dock', min: 4, max: 14, r: 1, fav: 'orange',
    depth: [0, 3], weightK: .0009, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'peck',
    fight: { moves: { circle: 3, shake: 2, run: 2 }, school: true, bottom: true },
    fact: "Crucian carp can live for months under winter ice with almost no oxygen.",
    moves: "Tiny, shy bites, then plump little circles" },
  'lake river', 'europe nasia easia samerica', [4, 29]);
add({ id: 'gsnakehead', name: "Giant Snakehead", sci: 'Channa micropeltes', spot: 'amazon', min: 16, max: 44, r: 3, fav: 'berry',
    depth: [0, 5], weightK: .0004, lvl: 3, power: 2, swim: 'anguilliform', bite: 'slam',
    fight: { moves: { dive: 4, cover: 4, thrash: 3, shake: 4, run: 2 }, cover: 'roots', strength: 1.3, speed: 6, air: true },
    fact: "Giant snakehead parents guard their babies, which swim about in a bright red ball.",
    moves: "Crashes the bait and dives straight for the sunken trees" },
  'lake river', 'sasia', [21, 33]);
add({ id: 'megacat', name: "Mekong Giant Catfish", sci: 'Pangasianodon gigas', spot: 'amazon', min: 60, max: 106, r: 4, fav: 'rainbow', protect: true,
    depth: [2, 15], weightK: .0005, lvl: 12, power: 7, swim: 'subcarangiform', bite: 'suck',
    fight: { moves: { run: 7, dive: 4, circle: 2, sulk: 2 }, bottom: true, stamina: 1.15, speed: 6, open: 'run' },
    fact: "Baby Mekong giant catfish have teeth, but the grown-ups have none and mostly eat water plants.",
    moves: "One giant run that just keeps on going" },
  'river lake', 'sasia', [21, 32]);
add({ id: 'giantbarb', name: "Giant Barb", sci: 'Catlocarpio siamensis', spot: 'amazon', min: 36, max: 90, r: 4, fav: 'lemon', protect: true,
    depth: [1, 12], weightK: .0006, lvl: 10, power: 6, swim: 'subcarangiform', bite: 'slurp',
    fight: { moves: { run: 5, dive: 4, circle: 3, shake: 1 }, bottom: true, stamina: 1.15, speed: 5.5 },
    fact: "The giant barb is the biggest fish in the carp family, and the national fish of Cambodia.",
    moves: "Sips so softly, then plows away like a tugboat" },
  'river lake', 'sasia', [21, 32]);
add({ id: 'barra', name: "Barramundi", sci: 'Lates calcarifer', spot: 'river', min: 18, max: 55, r: 3, fav: 'orange',
    depth: [0, 6], weightK: .00046, lvl: 5, power: 3, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { jump: 6, run: 4, shake: 4, cover: 3 }, cover: 'mangroves', jumpH: 1.1, speed: 7, strength: 1.15, open: 'jump' },
    fact: "Most barramundi start life as boys and turn into girls when they grow big.",
    moves: "Boof! It gulps the bait and leaps with its gills rattling" },
  'river lake shore', 'australia sasia wpac indian', [21, 33]);
add({ id: 'archer', name: "Archerfish", sci: 'Toxotes jaculatrix', spot: 'river', min: 4, max: 11, r: 1, fav: 'berry',
    depth: [0, 2], weightK: .0006, lvl: 1, power: 1, swim: 'labriform', bite: 'leapbite',
    fight: { moves: { run: 3, jump: 3, circle: 2 }, jumpH: .5, school: true, speed: 2.5 },
    fact: "An archerfish spits a jet of water to knock bugs off leaves!",
    moves: "Pops up to grab the bait, then zips and hops" },
  'river', 'sasia australia islands', [21, 33]);
add({ id: 'gstingray', name: "Giant Freshwater Stingray", sci: 'Urogymnus polylepis', spot: 'amazon', min: 36, max: 86, r: 4, fav: 'grape', protect: true,
    depth: [2, 20], weightK: .001, lvl: 13, power: 7, swim: 'rajiform', bite: 'suck',
    fight: { moves: { sulk: 8, run: 3, dive: 3 }, bottom: true, strength: 1.2, stamina: 1.1, speed: 4 },
    fact: "A giant freshwater stingray found in Cambodia weighed about 660 pounds, as much as a grizzly bear!",
    moves: "Sticks to the riverbed like a giant plunger, then glides away" },
  'river', 'sasia', [21, 32]);
add({ id: 'knifefish', name: "Clown Knifefish", sci: 'Chitala ornata', spot: 'amazon', min: 12, max: 38, r: 2, fav: 'lemon',
    depth: [0, 5], weightK: .00022, lvl: 1, power: 1, swim: 'gymnotiform', bite: 'inhale',
    fight: { moves: { jump: 3, roll: 3, run: 3, shake: 2 }, jumpH: .7, speed: 4, air: true },
    fact: "A clown knifefish ripples one long fin under its belly to swim forward or backward.",
    moves: "Flips, rolls and jumps like a silver ribbon" },
  'river lake', 'sasia namerica', [22, 32]);
add({ id: 'rohu', name: "Rohu", sci: 'Labeo rohita', spot: 'river', min: 14, max: 40, r: 1, fav: 'lemon',
    depth: [0, 6], weightK: .00055, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'slurp',
    fight: { moves: { run: 5, dive: 2, circle: 2 }, stamina: 1.15, strength: 1.1 },
    fact: "Rohu have soft, fringed lips for nibbling tiny plants, and they are a favorite fish in India.",
    moves: "A gentle slurp, then long, strong runs" },
  'river lake', 'sasia', [15, 33]);
add({ id: 'tinfoil', name: "Tinfoil Barb", sci: 'Barbonymus schwanenfeldii', spot: 'amazon', min: 5, max: 14, r: 1, fav: 'cherry',
    depth: [0, 4], weightK: .0007, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'peck',
    fight: { moves: { run: 4, circle: 2, jump: 1 }, jumpH: .4, school: true, speed: 3.5 },
    fact: "A tinfoil barb's scales shine like crinkly silver foil.",
    moves: "Fast nips, then flashy silver dashes" },
  'river lake', 'sasia', [20, 32]);
add({ id: 'goonch', name: "Goonch Catfish", sci: 'Bagarius yarrelli', spot: 'river', min: 24, max: 72, r: 4, fav: 'berry', protect: true,
    depth: [1, 12], weightK: .0004, lvl: 8, power: 5, swim: 'subcarangiform', bite: 'run',
    fight: { moves: { sulk: 5, dive: 4, cover: 3, run: 2, shake: 2 }, cover: 'rocks', bottom: true, strength: 1.2, speed: 4.5 },
    fact: "A goonch has rough, bumpy skin that makes it look just like a rock on the riverbed.",
    moves: "Clamps down between the boulders and will not budge" },
  'river', 'sasia easia', [12, 28]);

// ---------- Africa ----------
add({ id: 'nileperch', name: "Nile Perch", sci: 'Lates niloticus', spot: 'river', min: 24, max: 76, r: 4, fav: 'rainbow',
    depth: [1, 20], weightK: .0006, lvl: 9, power: 6, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { run: 4, jump: 3, dive: 4, shake: 4 }, jumpH: .9, speed: 6, strength: 1.1 },
    fact: "A Nile perch can grow longer than a tall grown-up, and its eyes glow gold in the dark.",
    moves: "A huge gulp, deep dives, and a jump that shakes the lake" },
  'lake river', 'africa', [20, 31]);
add({ id: 'tigerfish', name: "African Tigerfish", sci: 'Hydrocynus vittatus', spot: 'river', min: 14, max: 40, r: 3, fav: 'orange',
    depth: [0, 5], weightK: .00048, lvl: 1, power: 1, swim: 'carangiform', bite: 'slam',
    fight: { moves: { jump: 7, run: 5, shake: 5 }, jumpH: 1.2, speed: 9, strength: 1.2, open: 'run' },
    fact: "Tigerfish have been filmed leaping out of the water to catch flying birds!",
    moves: "A smashing bite, a racing run, then leap after leap" },
  'river lake', 'africa', [18, 31]);
add({ id: 'goliathtiger', name: "Goliath Tigerfish", sci: 'Hydrocynus goliath', spot: 'amazon', min: 24, max: 58, r: 4, fav: 'cherry',
    depth: [0, 10], weightK: .00045, lvl: 7, power: 4, swim: 'carangiform', bite: 'slam',
    fight: { moves: { run: 6, jump: 5, shake: 5, thrash: 2 }, jumpH: 1.3, speed: 10, strength: 1.2, open: 'run' },
    fact: "A goliath tigerfish has 32 huge teeth, and it lives in the mighty Congo River.",
    moves: "Hits like a train, then runs and leaps in the rapids" },
  'river', 'africa', [22, 30]);
add({ id: 'tilapia', name: "Nile Tilapia", sci: 'Oreochromis niloticus', spot: 'dock', min: 5, max: 22, r: 1, fav: 'lime',
    depth: [0, 5], weightK: .0008, lvl: 1, power: 1, swim: 'labriform', bite: 'peck',
    fight: { moves: { circle: 4, run: 3, dive: 1 }, school: true, strength: 1.1 },
    fact: "A mother Nile tilapia keeps her eggs and babies safe inside her mouth.",
    moves: "Nibble, nibble, then strong flat-sided circles" },
  'lake river', 'africa sasia easia camerica samerica namerica australia islands', [17, 33]);
add({ id: 'sharptooth', name: "Sharptooth Catfish", sci: 'Clarias gariepinus', spot: 'river', min: 14, max: 55, r: 1, fav: 'grape',
    depth: [0, 6], weightK: .0003, lvl: 1, power: 1, swim: 'anguilliform', bite: 'run',
    fight: { moves: { run: 3, roll: 3, sulk: 2, dive: 3, thrash: 1 }, bottom: true, stamina: 1.15, air: true },
    fact: "This catfish can breathe air and wriggle over wet land to find a new pond.",
    moves: "Slides off with the bait, then twists and pulls and pulls" },
  'river lake', 'africa sasia', [14, 33]);
add({ id: 'vundu', name: "Vundu", sci: 'Heterobranchus longifilis', spot: 'river', min: 24, max: 60, r: 3, fav: 'berry',
    depth: [1, 12], weightK: .00045, lvl: 7, power: 4, swim: 'anguilliform', bite: 'run',
    fight: { moves: { run: 6, dive: 4, sulk: 3, roll: 1 }, bottom: true, strength: 1.2, stamina: 1.2, open: 'run', far: 1.5 },
    fact: "The vundu is the biggest freshwater fish in southern Africa.",
    moves: "Huge, slow runs that take line and never seem to stop" },
  'river lake', 'africa', [19, 31]);
add({ id: 'yellowfish', name: "Yellowfish", sci: 'Labeobarbus aeneus', spot: 'river', min: 8, max: 28, r: 1, fav: 'lemon',
    depth: [0, 4], weightK: .00045, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'tap',
    fight: { moves: { run: 6, dive: 2, shake: 2 }, speed: 5.5, strength: 1.2, stamina: 1.15, open: 'run' },
    fact: "Some yellowfish have thin lips and others grow thick, rubbery ones for poking around stones.",
    moves: "A tiny tap, then a zooming run through the rapids" },
  'river lake', 'africa', [9, 28]);
add({ id: 'lungfish', name: "African Lungfish", sci: 'Protopterus aethiopicus', spot: 'river', min: 18, max: 60, r: 3, fav: 'grape',
    depth: [0, 4], weightK: .00015, lvl: 2, power: 1, swim: 'anguilliform', bite: 'suck',
    fight: { moves: { roll: 4, sulk: 3, cover: 2, shake: 1 }, cover: 'weeds', bottom: true, speed: 2, air: true },
    fact: "When its pond dries up, a lungfish can sleep in the mud for months until the rain comes back.",
    moves: "Slow and twisty, with a gulp of air at the top" },
  'lake river', 'africa', [19, 32]);
add({ id: 'zebracichlid', name: "Zebra Cichlid", sci: 'Maylandia zebra', spot: 'dock', min: 2, max: 5, r: 1, fav: 'berry',
    depth: [0, 8], weightK: .0007, lvl: 1, power: 1, swim: 'labriform', bite: 'peck',
    fight: { moves: { circle: 2, thrash: 1, cover: 2 }, cover: 'rocks', school: true, speed: 1.2 },
    fact: "Zebra cichlids live wild in only one place on Earth: Lake Malawi in Africa.",
    moves: "Quick nips, then a blue dart for the rocks" },
  'lake', 'africa', [22, 29]);
add({ id: 'frontosa', name: "Frontosa", sci: 'Cyphotilapia frontosa', spot: 'dock', min: 5, max: 13, r: 2, fav: 'grape',
    depth: [8, 40], weightK: .0009, lvl: 1, power: 1, swim: 'labriform', bite: 'suck',
    fight: { moves: { dive: 3, circle: 3, shake: 1 }, school: true, strength: .8 },
    fact: "Frontosa grow a big bump on their foreheads, and they come from deep in Lake Tanganyika.",
    moves: "A calm, slow pull back down to the deep rocks" },
  'lake', 'africa', [22, 28]);
add({ id: 'elephantnose', name: "Elephantnose Fish", sci: 'Gnathonemus petersii', spot: 'amazon', min: 4, max: 11, r: 2, fav: 'lime',
    depth: [0, 4], weightK: .00025, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'peck',
    fight: { moves: { shake: 2, run: 2, cover: 2 }, cover: 'roots', bottom: true, speed: 1.6, strength: .8 },
    fact: "Its trunk is really a long chin, and it finds food in the dark with tiny electric signals.",
    moves: "Pokes at the bait with its trunk, then scoots for the roots" },
  'river', 'africa', [21, 30]);

// ---------- Australia ----------
add({ id: 'murraycod', name: "Murray Cod", sci: 'Maccullochella peelii', spot: 'river', min: 20, max: 60, r: 4, fav: 'rainbow', protect: true,
    depth: [1, 8], weightK: .00064, lvl: 8, power: 5, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { cover: 5, dive: 4, shake: 4, sulk: 3, run: 1 }, cover: 'roots', bottom: true, strength: 1.2, open: 'cover' },
    fact: "The Murray cod is the biggest fish that spends its whole life in Australia's rivers.",
    moves: "Boof! A giant gulp, then it bullies its way back to its log" },
  'river lake', 'australia', [9, 29]);
add({ id: 'goldenperch', name: "Golden Perch", sci: 'Macquaria ambigua', spot: 'dock', min: 8, max: 28, r: 1, fav: 'lemon',
    depth: [1, 8], weightK: .0007, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'tap',
    fight: { moves: { dive: 4, shake: 3, circle: 2, cover: 1 }, cover: 'roots', bottom: true },
    fact: "Golden perch can swim hundreds of miles along a river when it floods.",
    moves: "A tap or two, then a deep, stubborn pull" },
  'lake river', 'australia', [9, 31]);
add({ id: 'saratoga', name: "Saratoga", sci: 'Scleropages leichardti', spot: 'river', min: 16, max: 36, r: 3, fav: 'cherry',
    depth: [0, 2], weightK: .00022, lvl: 1, power: 1, swim: 'anguilliform', bite: 'leapbite',
    fight: { moves: { jump: 7, thrash: 3, run: 3, shake: 2 }, jumpH: 1.1, speed: 6, open: 'jump' },
    fact: "A mother saratoga carries her eggs in her mouth until the babies are ready to swim.",
    moves: "Grabs the bait off the top and leaps again and again" },
  'river lake', 'australia', [18, 32]);
add({ id: 'ausbass', name: "Australian Bass", sci: 'Percalates novemaculeata', spot: 'river', min: 7, max: 23, r: 1, fav: 'orange',
    depth: [0, 5], weightK: .0006, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'slam',
    fight: { moves: { cover: 4, dive: 3, run: 3, shake: 3 }, cover: 'roots', strength: 1.25, speed: 4.5, open: 'cover' },
    fact: "Australian bass live in rivers but swim down to salty water to lay their eggs.",
    moves: "A loud smack, then a mad dash for the snags" },
  'river lake', 'australia', [10, 28]);
add({ id: 'auslungfish', name: "Australian Lungfish", sci: 'Neoceratodus forsteri', spot: 'river', min: 30, max: 60, r: 4, fav: 'lime', protect: true,
    depth: [0, 5], weightK: .00038, lvl: 5, power: 3, swim: 'anguilliform', bite: 'suck',
    fight: { moves: { sulk: 4, run: 2, roll: 2, cover: 1 }, cover: 'weeds', bottom: true, strength: .8, stamina: .9, speed: 3, air: true },
    fact: "An Australian lungfish called Granddad lived in a Chicago aquarium for more than 80 years.",
    moves: "Slow and sleepy, but as heavy as a log" },
  'river lake', 'australia', [12, 30]);
add({ id: 'sooty', name: "Sooty Grunter", sci: 'Hephaestus fuliginosus', spot: 'river', min: 6, max: 19, r: 1, fav: 'berry',
    depth: [0, 4], weightK: .0008, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'crunch',
    fight: { moves: { cover: 4, run: 3, dive: 3, shake: 2 }, cover: 'rocks', strength: 1.25, grunt: true },
    fact: "Sooty grunters wait under fig trees to eat the fruit that plops into the river.",
    moves: "Crunch! Then short, tough dashes for the rocks" },
  'river lake', 'australia', [18, 32]);

// ---------- Central and South America ----------
add({ id: 'surubim', name: "Tiger Shovelnose Catfish", sci: 'Pseudoplatystoma fasciatum', spot: 'amazon', min: 18, max: 50, r: 2, fav: 'berry',
    depth: [1, 10], weightK: .00035, lvl: 3, power: 2, swim: 'subcarangiform', bite: 'run',
    fight: { moves: { run: 5, dive: 4, shake: 2, sulk: 1 }, bottom: true, strength: 1.1, speed: 5.5 },
    fact: "This catfish has tiger stripes, a flat shovel nose and long whiskers for feeling around at night.",
    moves: "Grabs the bait and runs hard along the bottom" },
  'river lake', 'samerica', [18, 31]);
add({ id: 'piraiba', name: "Piraiba", sci: 'Brachyplatystoma filamentosum', spot: 'amazon', min: 48, max: 108, r: 4, fav: 'grape',
    depth: [3, 25], weightK: .00042, lvl: 11, power: 7, swim: 'subcarangiform', bite: 'run',
    fight: { moves: { run: 7, dive: 5, sulk: 2, circle: 1 }, bottom: true, strength: 1.2, stamina: 1.15, speed: 6.5, open: 'run', far: 1.5 },
    fact: "The piraiba is the biggest catfish in the Amazon and can grow longer than a sofa.",
    moves: "Heads down the deep channel and tows you along" },
  'river', 'samerica', [22, 31]);
add({ id: 'jaguar', name: "Jaguar Cichlid", sci: 'Parachromis managuensis', spot: 'amazon', min: 5, max: 18, r: 1, fav: 'grape',
    depth: [0, 5], weightK: .0008, lvl: 1, power: 1, swim: 'labriform', bite: 'inhale',
    fight: { moves: { shake: 4, cover: 3, circle: 2, run: 2 }, cover: 'rocks', strength: 1.1 },
    fact: "It has spots like a jaguar, and both parents work together to guard their babies.",
    moves: "A quick gulp, then angry shakes and a rush for home" },
  'lake river', 'camerica islands', [20, 34]);
add({ id: 'rainbowbass', name: "Rainbow Bass", sci: 'Parachromis dovii', spot: 'amazon', min: 10, max: 28, r: 2, fav: 'lime',
    depth: [0, 8], weightK: .00068, lvl: 1, power: 1, swim: 'labriform', bite: 'slam',
    fight: { moves: { cover: 4, dive: 4, shake: 4, run: 3, jump: 1 }, cover: 'roots', jumpH: .5, strength: 1.25, speed: 5.5 },
    fact: "Its other name is guapote, from the Spanish word for handsome.",
    moves: "Slams the bait and dives hard for the sunken wood" },
  'lake river', 'camerica', [20, 32]);
add({ id: 'angelfish', name: "Freshwater Angelfish", sci: 'Pterophyllum scalare', spot: 'amazon', min: 2, max: 6, r: 1, fav: 'lemon',
    depth: [0, 3], weightK: .001, lvl: 1, power: 1, swim: 'labriform', bite: 'peck',
    fight: { moves: { circle: 4, drift: 2 }, school: true, speed: 1.2, strength: .8 },
    fact: "Angelfish parents lay their eggs on a leaf and fan them with their fins.",
    moves: "Flutters round in little circles like a kite" },
  'river lake', 'samerica', [22, 31]);
add({ id: 'wolffish2', name: "Wolf Fish", sci: 'Hoplias malabaricus', spot: 'amazon', min: 8, max: 24, r: 1, fav: 'cherry',
    depth: [0, 3], weightK: .0006, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { thrash: 4, shake: 4, cover: 3, jump: 2 }, cover: 'weeds', jumpH: .5, bottom: true, strength: 1.1 },
    fact: "Wolf fish dads stay by the nest and guard the eggs until they hatch.",
    moves: "Ambush! A big snap, then splashing and shaking" },
  'lake river', 'samerica camerica', [15, 32]);
add({ id: 'blackpiranha', name: "Black Piranha", sci: 'Serrasalmus rhombeus', spot: 'amazon', min: 6, max: 17, r: 2, fav: 'cherry',
    depth: [1, 10], weightK: .0011, lvl: 1, power: 1, swim: 'carangiform', bite: 'crunch',
    fight: { moves: { shake: 5, run: 4, dive: 3 }, strength: 1.2, speed: 4.5 },
    fact: "For its size, the black piranha has one of the strongest bites of any fish.",
    moves: "Chomp! Fast, buzzing shakes and hard little runs" },
  'river lake', 'samerica', [20, 31]);

export default LIST;
