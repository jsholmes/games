// Every fish in Candy Cast, and how it really behaves.
// Sizes are in inches. depth is how deep it lives in meters.
// weightK turns a length into a weight: pounds = weightK * inches * inches * inches.
// lvl and power say how good you and your tackle must be before it will bite.
//
// bite: how it takes the candy (see BITES in fight.js).
// fight.moves: what it does on the line. A bigger number means it does that more often.
// Other fight words:
//   speed     fastest burst in meters a second (left out: worked out from its length)
//   strength  how hard it pulls for its size (1 is normal)
//   stamina   how long it keeps going (1 is normal)
//   jumpH     how high it jumps, in meters
//   open      the first thing it does when hooked
//   far       how much longer than normal its first run is
//   boat      what it does when it sees you
//   cover     where it tries to hide: rocks, coral, weeds, kelp, roots, mangroves, wreck
//   hole      it lives in a hole
//   bottom    it stays near the bottom      flat    it is a flatfish
//   school    it swims in a group           lit     it lights up when excited
//   comb      it lifts a fin when excited      grunt   it makes a noise
//   puff      it can blow itself up         zap     it gives a tingly zap
// protect: true means it is looked after in real life, so we always let it go.
// magic: true means we made it up!

import FROM_FRESH from './species-fresh.js';
import FROM_SALT from './species-salt.js';
import FROM_DEEP from './species-deep.js';
import { HOMES_FRESH } from './homes-fresh.js';
import { HOMES_SALT } from './homes-salt.js';

export const SPECIES = [];
export const SPECIES_BY_ID = {};

const FRESH = { dock: true, river: true, amazon: true };
function add(s) {
  s.magic = !!s.magic; s.protect = !!s.protect;
  s.water = FRESH[s.spot] ? 'fresh' : 'salt';
  SPECIES.push(s); SPECIES_BY_ID[s.id] = s;
}

// How heavy is this fish, in pounds?
export function weightLb(s, inches) { return s.weightK * inches * inches * inches; }

  // ---------- dock ----------
add({ id: 'guppy', name: "Guppy", sci: 'Poecilia reticulata', spot: 'dock', min: 1, max: 2.5, r: 1, fav: 'lemon',
    depth: [0, 1], weightK: .0005, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'peck',
    fight: { moves: { run: 2, thrash: 2 }, school: true, speed: 1 },
    fact: "Mother guppies don't lay eggs. They give birth to tiny swimming babies!",
    moves: "Zips about in tiny darts and flutters all the way in" });
add({ id: 'perch', name: "Yellow Perch", sci: 'Perca flavescens', spot: 'dock', min: 5, max: 14, r: 1, fav: 'cherry',
    depth: [1, 8], weightK: .00046, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'tap',
    fight: { moves: { run: 2, shake: 3, dive: 1 }, school: true },
    fact: "Yellow perch swim in big schools, so where you find one you often find lots.",
    moves: "Quick little tugs with a fast wiggle of the head" });
add({ id: 'bluegill', name: "Bluegill", sci: 'Lepomis macrochirus', spot: 'dock', min: 5, max: 11, r: 1, fav: 'lime',
    depth: [0, 4], weightK: .00075, lvl: 1, power: 1, swim: 'labriform', bite: 'peck',
    fight: { moves: { circle: 5, shake: 2, run: 1 }, school: true },
    fact: "Bluegill dads fan out a round nest in the sand and guard the eggs.",
    moves: "Turns its flat side to you and swims round and round" });
add({ id: 'pumpkinseed', name: "Pumpkinseed", sci: 'Lepomis gibbosus', spot: 'dock', min: 4, max: 9, r: 1, fav: 'orange',
    depth: [0, 3], weightK: .0008, lvl: 1, power: 1, swim: 'labriform', bite: 'peck',
    fight: { moves: { circle: 5, shake: 2, run: 1 }, school: true },
    fact: "Pumpkinseeds have strong teeth in their throats for crunching up snails.",
    moves: "Pulls in tight little circles on its flat side" });
add({ id: 'crappie', name: "Black Crappie", sci: 'Pomoxis nigromaculatus', spot: 'dock', min: 7, max: 17, r: 1, fav: 'lemon',
    depth: [1, 6], weightK: .0006, lvl: 1, power: 1, swim: 'labriform', bite: 'lift',
    fight: { moves: { circle: 2, run: 1, shake: 1 }, school: true, strength: .8 },
    fact: "A crappie looks up for its food, so it often bites from below and lifts the bobber.",
    moves: "Lifts the bobber, then gives a light, fluttery pull" });
add({ id: 'catfish', name: "Channel Catfish", sci: 'Ictalurus punctatus', spot: 'dock', min: 12, max: 38, r: 2, fav: 'grape',
    depth: [1, 8], weightK: .00042, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'run',
    fight: { moves: { dive: 3, shake: 3, roll: 2, sulk: 2, run: 2 }, bottom: true },
    fact: "Catfish can taste with their whole skin, not just their whiskers.",
    moves: "Stays low, twists and pulls hard for the bottom" });
add({ id: 'smallmouth', name: "Smallmouth Bass", sci: 'Micropterus dolomieu', spot: 'dock', min: 10, max: 24, r: 2, fav: 'cherry',
    depth: [1, 8], weightK: .0006, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { jump: 5, dive: 3, shake: 4, run: 2 }, jumpH: .9, speed: 5, strength: 1.2, open: 'jump' },
    fact: "A smallmouth bass can change how dark its stripes are to match its home.",
    moves: "Jumps, dives, then jumps again. Tough for its size!" });
add({ id: 'walleye', name: "Walleye", sci: 'Sander vitreus', spot: 'dock', min: 12, max: 32, r: 2, fav: 'berry',
    depth: [2, 12], weightK: .00042, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'tap',
    fight: { moves: { shake: 6, dive: 3, run: 1 }, bottom: true },
    fact: "A walleye's eyes glow in the light, like a cat's, which helps it hunt in the dark.",
    moves: "Thump, thump, thump! Slow, heavy head shakes down deep" });
add({ id: 'carp', name: "Common Carp", sci: 'Cyprinus carpio', spot: 'dock', min: 15, max: 40, r: 2, fav: 'lemon',
    depth: [1, 6], weightK: .0006, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'slurp',
    fight: { moves: { run: 4, circle: 2, shake: 1, cover: 1 }, stamina: 1.2, strength: 1.15, cover: 'weeds', bottom: true },
    fact: "Carp have no teeth in their mouth. They grind food with teeth in their throat.",
    moves: "Slurps the bait, then sets off on long, steady runs" });
add({ id: 'gar', name: "Longnose Gar", sci: 'Lepisosteus osseus', spot: 'dock', min: 24, max: 60, r: 3, fav: 'lime',
    depth: [0, 4], weightK: .00015, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'run',
    fight: { moves: { roll: 5, jump: 2, thrash: 3, run: 1 }, jumpH: .6, speed: 5 },
    fact: "Gars were around with the dinosaurs, and they can gulp air at the surface.",
    moves: "Rolls like a spinning log and thrashes on top" });
add({ id: 'bowfin', name: "Bowfin", sci: 'Amia calva', spot: 'dock', min: 16, max: 34, r: 3, fav: 'berry',
    depth: [0, 4], weightK: .00042, lvl: 1, power: 1, swim: 'anguilliform', bite: 'inhale',
    fight: { moves: { run: 2, roll: 3, cover: 2, shake: 3, thrash: 2 }, cover: 'weeds', strength: 1.15 },
    fact: "A bowfin can breathe air and can swim backward by rippling its long back fin.",
    moves: "Twists, rolls and bulldogs into the weeds" });
add({ id: 'koi', name: "Golden Koi", sci: 'Cyprinus rubrofuscus', spot: 'dock', min: 12, max: 30, r: 3, fav: 'grape',
    depth: [0, 3], weightK: .00062, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'slurp',
    fight: { moves: { run: 4, circle: 3, shake: 1 } },
    fact: "Koi are colorful carp, and some can learn to eat from a person's hand.",
    moves: "A gentle sip, then smooth, strong runs" });
add({ id: 'bass', name: "Largemouth Bass", sci: 'Micropterus salmoides', spot: 'dock', min: 12, max: 28, r: 3, fav: 'rainbow',
    depth: [0, 5], weightK: .00062, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { jump: 4, shake: 4, dive: 2, cover: 3, thrash: 1 }, jumpH: .7, speed: 5, cover: 'weeds', open: 'jump' },
    fact: "A largemouth bass opens its giant mouth so fast that it sucks its food right in.",
    moves: "Jumps with its mouth wide open, shakes its head, then dives for the weeds" });
add({ id: 'pike', name: "Northern Pike", sci: 'Esox lucius', spot: 'dock', min: 20, max: 48, r: 3, fav: 'orange',
    depth: [0, 6], weightK: .0003, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'follow',
    fight: { moves: { run: 4, shake: 3, thrash: 2, roll: 1, jump: 1 }, jumpH: .6, speed: 8, boat: 'run' },
    fact: "Pike hide very still in the weeds, then shoot out like an arrow.",
    moves: "Follows the bait, lunges, and saves one last run for the boat" });
add({ id: 'muskie', name: "Muskellunge", sci: 'Esox masquinongy', spot: 'dock', min: 30, max: 58, r: 4, fav: 'rainbow',
    depth: [0, 8], weightK: .0003, lvl: 5, power: 3, swim: 'subcarangiform', bite: 'follow',
    fight: { moves: { run: 3, shake: 4, jump: 2, thrash: 3, dive: 2, roll: 1 }, jumpH: .9, speed: 9, boat: 'thrash', fig: true },
    fact: "Muskies are called the fish of ten thousand casts because they are so hard to catch.",
    moves: "Follows right to the dock, swims a figure eight, then explodes" });

// ---------- river ----------
add({ id: 'trout', name: "Rainbow Trout", sci: 'Oncorhynchus mykiss', spot: 'river', min: 8, max: 30, r: 1, fav: 'cherry',
    depth: [0, 4], weightK: .00042, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'sip',
    fight: { moves: { jump: 5, run: 4, shake: 2 }, jumpH: .9, speed: 4.5, open: 'jump' },
    fact: "Some rainbow trout swim to the sea, grow huge and silver, and are called steelhead.",
    moves: "Leaps and darts all over the stream" });
add({ id: 'brook', name: "Brook Trout", sci: 'Salvelinus fontinalis', spot: 'river', min: 6, max: 20, r: 1, fav: 'orange',
    depth: [0, 3], weightK: .00042, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'sip',
    fight: { moves: { run: 4, shake: 3, circle: 1, jump: 1 }, jumpH: .4 },
    fact: "Brook trout are really char, and they need clean, cold water to live.",
    moves: "Quick darts and strong wiggles in the current" });
add({ id: 'whitefish', name: "Mountain Whitefish", sci: 'Prosopium williamsoni', spot: 'river', min: 8, max: 20, r: 1, fav: 'lemon',
    depth: [1, 4], weightK: .0004, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'tap',
    fight: { moves: { run: 2, shake: 2, dive: 2 }, school: true },
    fact: "Mountain whitefish have small mouths and nibble baby insects off the river stones.",
    moves: "Little taps, then steady tugs near the bottom" });
add({ id: 'brown', name: "Brown Trout", sci: 'Salmo trutta', spot: 'river', min: 10, max: 34, r: 2, fav: 'berry',
    depth: [0, 5], weightK: .00042, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'sip',
    fight: { moves: { run: 4, dive: 3, shake: 4, jump: 2, cover: 2 }, jumpH: .6, cover: 'rocks' },
    fact: "Big brown trout are shy and like to feed at night.",
    moves: "Digs deep and bores under the bank" });
add({ id: 'cutthroat', name: "Cutthroat Trout", sci: 'Oncorhynchus clarkii', spot: 'river', min: 8, max: 26, r: 2, fav: 'cherry',
    depth: [0, 4], weightK: .0004, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'sip',
    fight: { moves: { run: 3, shake: 3, roll: 2, jump: 2 }, jumpH: .5 },
    fact: "Cutthroat trout are named for the bright red slash under their chin.",
    moves: "Rises slowly, sips, then rolls and shakes" });
add({ id: 'grayling', name: "Arctic Grayling", sci: 'Thymallus arcticus', spot: 'river', min: 8, max: 22, r: 2, fav: 'lime',
    depth: [0, 3], weightK: .00036, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'sip',
    fight: { moves: { run: 3, circle: 3, jump: 2, shake: 2 }, jumpH: .4, school: true },
    fact: "The grayling has a back fin so tall that it looks like a sail.",
    moves: "Spreads its big fin in the current and twirls" });
add({ id: 'coho', name: "Coho Salmon", sci: 'Oncorhynchus kisutch', spot: 'river', min: 18, max: 34, r: 2, fav: 'grape',
    depth: [0, 10], weightK: .00042, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'slam',
    fight: { moves: { run: 4, jump: 5, roll: 2, shake: 2 }, jumpH: 1.1, speed: 6.5 },
    fact: "Baby coho are born in streams, grow up in the ocean, then find their way back home.",
    moves: "Wild jumps, sudden turns and fast runs" });
add({ id: 'sockeye', name: "Sockeye Salmon", sci: 'Oncorhynchus nerka', spot: 'river', min: 18, max: 32, r: 3, fav: 'cherry',
    depth: [0, 10], weightK: .00042, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'tap',
    fight: { moves: { run: 5, jump: 3, shake: 2 }, jumpH: .9, speed: 6.5, school: true },
    fact: "Sockeye salmon turn bright red with a green head when they swim home to lay eggs.",
    moves: "Fast, zippy runs with quick leaps" });
add({ id: 'chinook', name: "King Salmon", sci: 'Oncorhynchus tshawytscha', spot: 'river', min: 26, max: 56, r: 3, fav: 'orange',
    depth: [1, 15], weightK: .00048, lvl: 5, power: 3, swim: 'subcarangiform', bite: 'slam',
    fight: { moves: { run: 6, dive: 4, shake: 3, jump: 1 }, jumpH: .8, speed: 7, stamina: 1.2, strength: 1.15, open: 'run' },
    fact: "King salmon are the biggest salmon in the Pacific Ocean.",
    moves: "Long, powerful runs, then heavy head shakes down deep" });
add({ id: 'sturgeon', name: "White Sturgeon", sci: 'Acipenser transmontanus', spot: 'river', min: 48, max: 140, r: 4, fav: 'rainbow', protect: true,
    depth: [2, 15], weightK: .0003, lvl: 12, power: 6, swim: 'subcarangiform', bite: 'suck',
    fight: { moves: { run: 4, dive: 3, jump: 2, sulk: 3, shake: 1 }, jumpH: 1.2, speed: 5, stamina: 1.2, strength: 1.1, bottom: true },
    fact: "White sturgeon can live for about 100 years, and they have bony plates instead of scales.",
    moves: "Slow, enormous power, and then the giant jumps!" });

// ---------- reef ----------
add({ id: 'clown', name: "Clownfish", sci: 'Amphiprion ocellaris', spot: 'reef', min: 2, max: 4.5, r: 1, fav: 'orange',
    depth: [1, 6], weightK: .0007, lvl: 1, power: 1, swim: 'labriform', bite: 'peck',
    fight: { moves: { thrash: 2, cover: 2 }, cover: 'coral', speed: 1 },
    fact: "Clownfish live safely among the stinging arms of sea anemones.",
    moves: "Wiggles as fast as it can for home" });
add({ id: 'tang', name: "Blue Tang", sci: 'Paracanthurus hepatus', spot: 'reef', min: 5, max: 12, r: 1, fav: 'berry',
    depth: [1, 10], weightK: .0007, lvl: 1, power: 1, swim: 'labriform', bite: 'peck',
    fight: { moves: { circle: 4, run: 3, cover: 1 }, cover: 'coral', school: true },
    fact: "A blue tang has a sharp little spine by its tail to keep it safe.",
    moves: "Spins on its flat side in quick circles" });
add({ id: 'butterfly', name: "Foureye Butterflyfish", sci: 'Chaetodon capistratus', spot: 'reef', min: 3, max: 6, r: 1, fav: 'lemon',
    depth: [1, 10], weightK: .0009, lvl: 1, power: 1, swim: 'labriform', bite: 'peck',
    fight: { moves: { circle: 4, cover: 1 }, cover: 'coral', speed: 1.5 },
    fact: "The spot by a foureye butterflyfish's tail looks like an eye, to trick bigger fish.",
    moves: "Flutters and turns, flat as a pancake" });
add({ id: 'yellowtail', name: "Yellowtail Snapper", sci: 'Ocyurus chrysurus', spot: 'reef', min: 10, max: 30, r: 1, fav: 'lemon',
    depth: [1, 15], weightK: .0004, lvl: 1, power: 1, swim: 'carangiform', bite: 'tap',
    fight: { moves: { run: 5, dive: 3, shake: 2 }, school: true, speed: 6 },
    fact: "Yellowtail snappers swim up off the reef in groups to feed.",
    moves: "Fast runs and quick dives for the reef" });
add({ id: 'parrot', name: "Stoplight Parrotfish", sci: 'Sparisoma viride', spot: 'reef', min: 10, max: 24, r: 2, fav: 'lime',
    depth: [1, 12], weightK: .0006, lvl: 1, power: 1, swim: 'labriform', bite: 'crunch',
    fight: { moves: { cover: 4, dive: 3, circle: 2, shake: 1 }, cover: 'coral' },
    fact: "Parrotfish bite the reef and grind it up, and it comes out as sand!",
    moves: "Flaps its side fins and digs down for the coral" });
add({ id: 'lion', name: "Lionfish", sci: 'Pterois volitans', spot: 'reef', min: 8, max: 17, r: 2, fav: 'cherry',
    depth: [2, 20], weightK: .00047, lvl: 1, power: 1, swim: 'labriform', bite: 'inhale',
    fight: { moves: { drift: 5, shake: 1 }, speed: 2, stamina: .6, strength: .6, bottom: true },
    fact: "Lionfish spines carry venom, so other fish leave them alone.",
    moves: "Hardly fights. It just spreads its fins and floats in" });
add({ id: 'angel', name: "Queen Angelfish", sci: 'Holacanthus ciliaris', spot: 'reef', min: 8, max: 17, r: 2, fav: 'lemon',
    depth: [2, 15], weightK: .0008, lvl: 1, power: 1, swim: 'labriform', bite: 'peck',
    fight: { moves: { circle: 5, cover: 2, shake: 1 }, cover: 'coral' },
    fact: "The queen angelfish has a blue spot like a crown on top of its head.",
    moves: "Turns its flat side and pulls in circles" });
add({ id: 'puffer', name: "Porcupine Puffer", sci: 'Diodon holocanthus', spot: 'reef', min: 6, max: 18, r: 2, fav: 'orange',
    depth: [1, 12], weightK: .0009, lvl: 1, power: 1, swim: 'ostraciiform', bite: 'crunch',
    fight: { moves: { drift: 3, thrash: 2, shake: 2 }, puff: true, speed: 2, strength: .7, stamina: .7 },
    fact: "A puffer gulps water to blow up into a prickly ball.",
    moves: "Tugs a little, then blows up like a spiky balloon" });
add({ id: 'trigger', name: "Queen Triggerfish", sci: 'Balistes vetula', spot: 'reef', min: 9, max: 22, r: 2, fav: 'berry',
    depth: [2, 20], weightK: .0008, lvl: 1, power: 1, swim: 'balistiform', bite: 'crunch',
    fight: { moves: { cover: 4, circle: 3, dive: 3, shake: 3 }, cover: 'coral', strength: 1.2 },
    fact: "A triggerfish can lock up its back spine so nothing can pull it out of its hole.",
    moves: "Turns sideways, pulls hard, and tries to wedge in a hole" });
add({ id: 'hogfish', name: "Hogfish", sci: 'Lachnolaimus maximus', spot: 'reef', min: 10, max: 32, r: 2, fav: 'orange',
    depth: [3, 20], weightK: .0006, lvl: 1, power: 1, swim: 'labriform', bite: 'suck',
    fight: { moves: { dive: 4, shake: 3, run: 2, cover: 1 }, cover: 'coral', bottom: true },
    fact: "Hogfish use their long snouts to dig in the sand for shells and crabs.",
    moves: "Short, strong dives for the bottom" });
add({ id: 'idol', name: "Moorish Idol", sci: 'Zanclus cornutus', spot: 'reef', min: 5, max: 9, r: 3, fav: 'lemon',
    depth: [1, 15], weightK: .0008, lvl: 1, power: 1, swim: 'labriform', bite: 'peck',
    fight: { moves: { circle: 4, run: 1, cover: 1 }, cover: 'coral', speed: 1.6 },
    fact: "A Moorish idol pokes its long mouth into cracks in the reef to find food.",
    moves: "Dances in circles with its streamer flying" });
add({ id: 'moray', name: "Green Moray", sci: 'Gymnothorax funebris', spot: 'reef', min: 36, max: 90, r: 3, fav: 'grape',
    depth: [1, 20], weightK: .00008, lvl: 4, power: 2, swim: 'anguilliform', bite: 'crunch',
    fight: { moves: { cover: 6, roll: 5, shake: 2 }, cover: 'rocks', hole: true, bottom: true, speed: 3.5, strength: 1.2 },
    fact: "A moray has a second set of jaws in its throat that helps it swallow its food.",
    moves: "Backs into its hole, then twists itself into knots" });
add({ id: 'ray', name: "Spotted Eagle Ray", sci: 'Aetobatus narinari', spot: 'reef', min: 30, max: 80, r: 3, fav: 'grape', protect: true,
    depth: [1, 20], weightK: .0002, lvl: 1, power: 1, swim: 'rajiform', bite: 'crunch',
    fight: { moves: { run: 6, dive: 3, jump: 2, circle: 2 }, jumpH: 1.4, speed: 8, stamina: 1.2 },
    fact: "Spotted eagle rays flap like birds and sometimes leap right out of the water.",
    moves: "Flies away on huge wings, and may jump clear out" });
add({ id: 'barracuda', name: "Great Barracuda", sci: 'Sphyraena barracuda', spot: 'reef', min: 24, max: 66, r: 3, fav: 'berry',
    depth: [0, 15], weightK: .0002, lvl: 1, power: 1, swim: 'carangiform', bite: 'slam',
    fight: { moves: { run: 6, jump: 3, shake: 3, charge: 2 }, jumpH: 1.2, speed: 12, open: 'run', far: 1.6 },
    fact: "A barracuda can zoom at about 36 miles per hour in a short burst.",
    moves: "Blazing fast dashes with sudden leaps" });
add({ id: 'nassau', name: "Nassau Grouper", sci: 'Epinephelus striatus', spot: 'reef', min: 14, max: 44, r: 3, fav: 'lime', protect: true,
    depth: [3, 25], weightK: .0007, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { cover: 5, shake: 4, dive: 3, sulk: 1 }, cover: 'coral', hole: true, bottom: true, strength: 1.1 },
    fact: "Nassau groupers can change color in just a few minutes.",
    moves: "Gulps the bait and rushes for its hole" });
add({ id: 'snapper', name: "Red Snapper", sci: 'Lutjanus campechanus', spot: 'reef', min: 16, max: 38, r: 3, fav: 'rainbow',
    depth: [10, 60], weightK: .0006, lvl: 1, power: 1, swim: 'carangiform', bite: 'tap',
    fight: { moves: { shake: 6, dive: 5, run: 2 }, school: true, bottom: true, strength: 1.1 },
    fact: "A red snapper can live for more than 50 years.",
    moves: "Bangs its head and pulls straight down" });
add({ id: 'blacktip', name: "Blacktip Reef Shark", sci: 'Carcharhinus melanopterus', spot: 'reef', min: 36, max: 70, r: 4, fav: 'cherry',
    depth: [0, 10], weightK: .0003, lvl: 8, power: 4, swim: 'carangiform', bite: 'bump',
    fight: { moves: { run: 6, roll: 2, spin: 2, circle: 2, thrash: 2 }, jumpH: 1, speed: 8 },
    fact: "Blacktip reef sharks swim in water so shallow that their fins stick out.",
    moves: "Fast runs on the shallows, and a spinning leap" });
add({ id: 'napoleon', name: "Humphead Wrasse", sci: 'Cheilinus undulatus', spot: 'reef', min: 36, max: 88, r: 4, fav: 'rainbow', protect: true,
    depth: [3, 40], weightK: .00058, lvl: 10, power: 6, swim: 'labriform', bite: 'crunch',
    fight: { moves: { cover: 4, dive: 4, run: 2, circle: 2 }, cover: 'coral', strength: 1.1 },
    fact: "The humphead wrasse can grow longer than a grown-up is tall.",
    moves: "Heavy, steady power that heads for the coral" });
add({ id: 'grouper', name: "Goliath Grouper", sci: 'Epinephelus itajara', spot: 'reef', min: 40, max: 96, r: 4, fav: 'grape', protect: true,
    depth: [2, 30], weightK: .0008, lvl: 6, power: 6, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { cover: 6, sulk: 4, shake: 3, dive: 3 }, cover: 'rocks', hole: true, bottom: true, strength: 1.25, speed: 5, open: 'cover' },
    fact: "A goliath grouper can boom so loudly that divers feel it in their chests.",
    moves: "One giant gulp, then it bulldozes for its cave" });

// ---------- flats ----------
add({ id: 'mullet', name: "Striped Mullet", sci: 'Mugil cephalus', spot: 'flats', min: 8, max: 24, r: 1, fav: 'lemon',
    depth: [0, 3], weightK: .0005, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'sip',
    fight: { moves: { run: 4, jump: 5 }, school: true, jumpH: .8, speed: 5 },
    fact: "Mullet leap out of the water again and again, and nobody is quite sure why.",
    moves: "Quick dashes and lots of surprise jumps" });
add({ id: 'ladyfish', name: "Ladyfish", sci: 'Elops saurus', spot: 'flats', min: 12, max: 34, r: 1, fav: 'cherry',
    depth: [0, 4], weightK: .00023, lvl: 1, power: 1, swim: 'carangiform', bite: 'slam',
    fight: { moves: { jump: 7, run: 4, shake: 2 }, school: true, jumpH: 1, speed: 7, open: 'jump', strength: 1.1 },
    fact: "Ladyfish are cousins of the mighty tarpon.",
    moves: "Jumps like crazy, over and over" });
add({ id: 'seatrout', name: "Spotted Seatrout", sci: 'Cynoscion nebulosus', spot: 'flats', min: 12, max: 34, r: 1, fav: 'lime',
    depth: [0, 5], weightK: .00035, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { thrash: 5, shake: 4, run: 2 }, speed: 4.5 },
    fact: "Male spotted seatrout make a drumming sound with a special muscle.",
    moves: "Splashes and shakes its head on top" });
add({ id: 'sheepshead', name: "Sheepshead", sci: 'Archosargus probatocephalus', spot: 'flats', min: 10, max: 28, r: 1, fav: 'orange',
    depth: [1, 10], weightK: .00068, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'crunch',
    fight: { moves: { shake: 4, dive: 4, circle: 2, cover: 2 }, cover: 'rocks' },
    fact: "Sheepshead have front teeth that look a lot like people's teeth!",
    moves: "A tiny pinch, then stubborn dives for the posts" });
add({ id: 'flounder', name: "Southern Flounder", sci: 'Paralichthys lethostigma', spot: 'flats', min: 12, max: 32, r: 2, fav: 'berry',
    depth: [1, 15], weightK: .00044, lvl: 1, power: 1, swim: 'rajiform', bite: 'inhale',
    fight: { moves: { sulk: 4, dive: 4, shake: 3, run: 1 }, flat: true, bottom: true },
    fact: "A baby flounder has an eye on each side, then one eye moves over to join the other!",
    moves: "Lies like a doormat, then dives when it sees the light" });
add({ id: 'redfish', name: "Red Drum", sci: 'Sciaenops ocellatus', spot: 'flats', min: 16, max: 50, r: 2, fav: 'orange',
    depth: [0, 6], weightK: .00043, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'suck',
    fight: { moves: { run: 6, shake: 4, dive: 2, circle: 1 }, speed: 6, stamina: 1.15, strength: 1.1, open: 'run' },
    fact: "A red drum has a black spot near its tail that may fool animals that chase it.",
    moves: "Strong, steady runs with its spotted tail digging" });
add({ id: 'snook', name: "Common Snook", sci: 'Centropomus undecimalis', spot: 'flats', min: 18, max: 48, r: 2, fav: 'grape',
    depth: [0, 5], weightK: .00036, lvl: 1, power: 1, swim: 'carangiform', bite: 'inhale',
    fight: { moves: { cover: 5, jump: 4, run: 4, shake: 3 }, cover: 'mangroves', jumpH: .9, speed: 8, open: 'run' },
    fact: "Every snook has a dark racing stripe down its side.",
    moves: "Pops the bait, jumps, then runs for the mangroves" });
add({ id: 'bonefish', name: "Bonefish", sci: 'Albula vulpes', spot: 'flats', min: 14, max: 34, r: 3, fav: 'lemon', protect: true,
    depth: [0, 2], weightK: .0004, lvl: 1, power: 1, swim: 'carangiform', bite: 'tinytap',
    fight: { moves: { run: 7, circle: 2, shake: 1 }, speed: 11, stamina: 1.2, strength: 1.1, open: 'run', school: true, far: 3.2 },
    fact: "Bonefish are so shiny that they can look like ghosts on the flats.",
    moves: "One tiny tap, then ZOOM! A super long, super fast run" });
add({ id: 'jack', name: "Crevalle Jack", sci: 'Caranx hippos', spot: 'flats', min: 16, max: 44, r: 2, fav: 'berry',
    depth: [0, 10], weightK: .00046, lvl: 1, power: 1, swim: 'carangiform', bite: 'slam',
    fight: { moves: { circle: 6, run: 4, dive: 3, shake: 2 }, speed: 9, stamina: 1.35, strength: 1.25, school: true },
    fact: "Jacks hunt in packs and chase little fish until the water boils.",
    moves: "Never gives up. Pulls sideways in big, stubborn circles" });
add({ id: 'bonnethead', name: "Bonnethead Shark", sci: 'Sphyrna tiburo', spot: 'flats', min: 28, max: 52, r: 3, fav: 'cherry',
    depth: [0, 5], weightK: .00018, lvl: 1, power: 1, swim: 'carangiform', bite: 'bump',
    fight: { moves: { run: 5, thrash: 3, roll: 2, circle: 1 }, speed: 6 },
    fact: "Bonnetheads eat seagrass as well as crabs. They are sharks that like salad!",
    moves: "Quick, curvy runs across the shallows" });
add({ id: 'permit', name: "Permit", sci: 'Trachinotus falcatus', spot: 'flats', min: 18, max: 44, r: 3, fav: 'lime',
    depth: [0, 5], weightK: .0006, lvl: 1, power: 1, swim: 'carangiform', bite: 'tap',
    fight: { moves: { circle: 6, run: 6, dive: 2, shake: 1 }, speed: 10, stamina: 1.3, strength: 1.2, far: 1.8, open: 'run' },
    fact: "Permit eat crabs and crunch them with hard plates in their throats.",
    moves: "Fussy about the bait, then long runs and flat-sided circles" });
add({ id: 'lemonshark', name: "Lemon Shark", sci: 'Negaprion brevirostris', spot: 'flats', min: 60, max: 120, r: 4, fav: 'grape', protect: true,
    depth: [0, 10], weightK: .00023, lvl: 12, power: 6, swim: 'carangiform', bite: 'bump',
    fight: { moves: { run: 6, circle: 3, roll: 2, shake: 2, thrash: 2 }, speed: 6, stamina: 1.1 },
    fact: "Baby lemon sharks grow up in the safe, shallow water around mangrove roots.",
    moves: "Long, strong runs over the flats" });
add({ id: 'tarpon', name: "Atlantic Tarpon", sci: 'Megalops atlanticus', spot: 'flats', min: 40, max: 96, r: 4, fav: 'rainbow', protect: true,
    depth: [0, 6], weightK: .00031, lvl: 8, power: 5, swim: 'carangiform', bite: 'gulp',
    fight: { moves: { jump: 8, run: 4, shake: 3, roll: 2 }, jumpH: 2.4, speed: 11, strength: 1.15, open: 'jump', rattle: true, boat: 'jump' },
    fact: "Tarpon can gulp air at the surface, and they are called the silver king.",
    moves: "Huge, twisting jumps that make its gills rattle. Bow to the king!" });

// ---------- kelp ----------
add({ id: 'sardine', name: "Pacific Sardine", sci: 'Sardinops sagax', spot: 'kelp', min: 5, max: 12, r: 1, fav: 'berry',
    depth: [0, 10], weightK: .0003, lvl: 1, power: 1, swim: 'carangiform', bite: 'peck',
    fight: { moves: { run: 3, thrash: 1 }, school: true, speed: 2 },
    fact: "Sardines swim in giant schools that twist and flash to confuse hungry animals.",
    moves: "Zips and flashes, and comes in quickly" });
add({ id: 'garibaldi', name: "Garibaldi", sci: 'Hypsypops rubicundus', spot: 'kelp', min: 6, max: 14, r: 1, fav: 'orange', protect: true,
    depth: [1, 15], weightK: .0009, lvl: 1, power: 1, swim: 'labriform', bite: 'crunch',
    fight: { moves: { circle: 4, cover: 3, shake: 2 }, cover: 'rocks' },
    fact: "The bright orange garibaldi is California's state marine fish.",
    moves: "Cross and brave, it turns circles back to its rocks" });
add({ id: 'opaleye', name: "Opaleye", sci: 'Girella nigricans', spot: 'kelp', min: 8, max: 24, r: 1, fav: 'lime',
    depth: [1, 10], weightK: .0007, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'sip',
    fight: { moves: { dive: 4, cover: 3, circle: 3, run: 2 }, cover: 'rocks', strength: 1.1 },
    fact: "Opaleyes are named for their blue-green eyes, which shine like opals.",
    moves: "Pulls hard for its size, straight for the rocks" });
add({ id: 'rockfish', name: "Vermilion Rockfish", sci: 'Sebastes miniatus', spot: 'kelp', min: 10, max: 28, r: 1, fav: 'cherry',
    depth: [15, 60], weightK: .00063, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { shake: 4, dive: 3, cover: 2 }, cover: 'rocks', bottom: true },
    fact: "Some kinds of rockfish can live for more than 100 years.",
    moves: "Thumps its head and tugs back to the bottom" });
add({ id: 'kbass', name: "Kelp Bass", sci: 'Paralabrax clathratus', spot: 'kelp', min: 10, max: 27, r: 2, fav: 'lime',
    depth: [1, 20], weightK: .0005, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'slam',
    fight: { moves: { cover: 5, shake: 3, dive: 3, run: 1 }, cover: 'kelp' },
    fact: "Kelp bass like to hide in the tall kelp, waiting for a snack to swim by.",
    moves: "Grabs the bait and dashes back into the kelp" });
add({ id: 'sheephead', name: "California Sheephead", sci: 'Bodianus pulcher', spot: 'kelp', min: 12, max: 34, r: 2, fav: 'grape',
    depth: [3, 30], weightK: .0007, lvl: 1, power: 1, swim: 'labriform', bite: 'crunch',
    fight: { moves: { dive: 5, shake: 4, cover: 4, circle: 1 }, cover: 'rocks', strength: 1.1 },
    fact: "All California sheephead start life as girls, and many turn into boys later!",
    moves: "Big, bossy tugs down toward the rocks" });
add({ id: 'cabezon', name: "Cabezon", sci: 'Scorpaenichthys marmoratus', spot: 'kelp', min: 12, max: 32, r: 2, fav: 'cherry',
    depth: [1, 20], weightK: .00065, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { cover: 5, sulk: 3, shake: 3 }, cover: 'rocks', hole: true, bottom: true },
    fact: "Cabezon means big head in Spanish. This fish hides by looking just like a rock.",
    moves: "Gulps, then wedges itself in the rocks" });
add({ id: 'lingcod', name: "Lingcod", sci: 'Ophiodon elongatus', spot: 'kelp', min: 20, max: 56, r: 3, fav: 'orange',
    depth: [5, 60], weightK: .00039, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { shake: 5, run: 4, dive: 4, cover: 2 }, cover: 'rocks', bottom: true, open: 'easy', boat: 'run', strength: 1.1 },
    fact: "Some lingcod have bright blue meat, and it turns white when it is cooked.",
    moves: "Comes in easy, then sees you and goes wild!" });
add({ id: 'halibut', name: "California Halibut", sci: 'Paralichthys californicus', spot: 'kelp', min: 20, max: 58, r: 3, fav: 'lemon',
    depth: [2, 30], weightK: .00043, lvl: 1, power: 1, swim: 'rajiform', bite: 'inhale',
    fight: { moves: { sulk: 4, dive: 5, shake: 4, run: 2 }, flat: true, bottom: true, boat: 'dive' },
    fact: "A halibut can have its eyes on its left side or its right side.",
    moves: "Comes up like a doormat, sees the light, and dives again" });
add({ id: 'cayellow', name: "California Yellowtail", sci: 'Seriola dorsalis', spot: 'kelp', min: 20, max: 55, r: 3, fav: 'berry',
    depth: [1, 25], weightK: .00036, lvl: 1, power: 1, swim: 'carangiform', bite: 'slam',
    fight: { moves: { run: 6, dive: 4, cover: 3, circle: 2 }, cover: 'kelp', speed: 11, stamina: 1.2, strength: 1.2, school: true, open: 'run', far: 1.6 },
    fact: "California yellowtail are in the jack family, and they race along in packs.",
    moves: "Super strong first run, right for the kelp" });
add({ id: 'wseabass', name: "White Seabass", sci: 'Atractoscion nobilis', spot: 'kelp', min: 24, max: 60, r: 3, fav: 'grape',
    depth: [2, 40], weightK: .00035, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'tap',
    fight: { moves: { run: 5, shake: 5, dive: 2, thrash: 1 }, speed: 7 },
    fact: "White seabass croak and drum. They belong to a family of noisy fish called croakers.",
    moves: "One long run, then slow, wide head shakes" });
add({ id: 'batray', name: "Bat Ray", sci: 'Myliobatis californica', spot: 'kelp', min: 24, max: 66, r: 3, fav: 'lemon',
    depth: [1, 15], weightK: .0004, lvl: 1, power: 1, swim: 'rajiform', bite: 'suck',
    fight: { moves: { run: 5, sulk: 5, dive: 3 }, bottom: true, speed: 5, stamina: 1.35, strength: 1.3, open: 'run' },
    fact: "A bat ray flaps its wings over the sand to uncover clams, then crunches the shells.",
    moves: "Power runs, then it sticks to the bottom like a plunger" });
add({ id: 'leopard', name: "Leopard Shark", sci: 'Triakis semifasciata', spot: 'kelp', min: 30, max: 66, r: 3, fav: 'rainbow',
    depth: [1, 10], weightK: .00017, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'bump',
    fight: { moves: { run: 4, roll: 4, circle: 2, shake: 2 }, speed: 5, bottom: true },
    fact: "Leopard sharks are gentle, and their babies are born live, not in egg cases.",
    moves: "Steady pulls, then it rolls up in the line" });
add({ id: 'sevengill', name: "Sevengill Shark", sci: 'Notorynchus cepedianus', spot: 'kelp', min: 60, max: 112, r: 4, fav: 'cherry',
    depth: [3, 40], weightK: .00021, lvl: 11, power: 6, swim: 'subcarangiform', bite: 'bump',
    fight: { moves: { run: 4, roll: 3, shake: 3, dive: 3, thrash: 2 }, speed: 6, bottom: true },
    fact: "Most sharks have five gills on each side, but this one has seven!",
    moves: "Slow, heavy runs with big rolls" });
add({ id: 'giantbass', name: "Giant Sea Bass", sci: 'Stereolepis gigas', spot: 'kelp', min: 48, max: 90, r: 4, fav: 'grape', protect: true,
    depth: [5, 40], weightK: .00076, lvl: 10, power: 7, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { run: 4, dive: 4, sulk: 4, cover: 2, shake: 2 }, cover: 'kelp', bottom: true, speed: 5, strength: 1.2 },
    fact: "Giant sea bass have spots, and you can tell each fish by its own pattern.",
    moves: "Slow and mighty, like hooking a truck" });
add({ id: 'mola', name: "Ocean Sunfish", sci: 'Mola mola', spot: 'kelp', min: 48, max: 120, r: 4, fav: 'rainbow',
    depth: [0, 40], weightK: .002, lvl: 13, power: 6, swim: 'mola', bite: 'sip',
    fight: { moves: { drift: 4, circle: 5, dive: 2 }, speed: 2.5, strength: .9 },
    fact: "An ocean sunfish lies on its side at the surface to warm up in the sun.",
    moves: "Like pulling in a barn door!" });

// ---------- amazon ----------
add({ id: 'discus', name: "Discus", sci: 'Symphysodon aequifasciatus', spot: 'amazon', min: 4, max: 8, r: 1, fav: 'berry',
    depth: [1, 4], weightK: .0009, lvl: 1, power: 1, swim: 'labriform', bite: 'peck',
    fight: { moves: { circle: 4, drift: 1 }, speed: 1.5, school: true },
    fact: "Baby discus eat a special slime from their parents' skin.",
    moves: "Gentle, round as a plate, and it turns in circles" });
add({ id: 'piranha', name: "Red-Bellied Piranha", sci: 'Pygocentrus nattereri', spot: 'amazon', min: 6, max: 13, r: 1, fav: 'cherry',
    depth: [0, 5], weightK: .001, lvl: 1, power: 1, swim: 'carangiform', bite: 'crunch',
    fight: { moves: { shake: 5, run: 3, thrash: 3 }, school: true },
    fact: "Red-bellied piranhas can bark! They make noises to warn each other away.",
    moves: "Fast bites and buzzing head shakes" });
add({ id: 'oscar', name: "Oscar", sci: 'Astronotus ocellatus', spot: 'amazon', min: 8, max: 16, r: 1, fav: 'orange',
    depth: [0, 4], weightK: .0009, lvl: 1, power: 1, swim: 'labriform', bite: 'inhale',
    fight: { moves: { shake: 4, circle: 3, cover: 2, run: 1 }, cover: 'roots' },
    fact: "Oscars are smart and can learn to know the person who feeds them.",
    moves: "Gulps the bait and tugs for the sunken roots" });
add({ id: 'arowana', name: "Silver Arowana", sci: 'Osteoglossum bicirrhosum', spot: 'amazon', min: 20, max: 44, r: 2, fav: 'lemon',
    depth: [0, 2], weightK: .00021, lvl: 1, power: 1, swim: 'anguilliform', bite: 'leapbite',
    fight: { moves: { jump: 7, run: 3, thrash: 2 }, jumpH: 1.3, speed: 6, open: 'jump' },
    fact: "An arowana can jump far above the water to grab a bug off a branch.",
    moves: "Jumps high, again and again" });
add({ id: 'peacock', name: "Peacock Bass", sci: 'Cichla ocellaris', spot: 'amazon', min: 14, max: 36, r: 2, fav: 'lime',
    depth: [0, 6], weightK: .0006, lvl: 1, power: 1, swim: 'labriform', bite: 'slam',
    fight: { moves: { run: 4, cover: 4, jump: 4, shake: 3 }, cover: 'roots', jumpH: .8, speed: 7, strength: 1.3, open: 'run' },
    fact: "A peacock bass has a spot like an eye on its tail to trick piranhas.",
    moves: "Smashes the bait, jumps, and charges for the roots" });
add({ id: 'pacu', name: "Tambaqui Pacu", sci: 'Colossoma macropomum', spot: 'amazon', min: 18, max: 42, r: 2, fav: 'grape',
    depth: [0, 8], weightK: .0009, lvl: 1, power: 2, swim: 'subcarangiform', bite: 'crunch',
    fight: { moves: { run: 5, circle: 4, dive: 3 }, speed: 6, strength: 1.2, stamina: 1.15 },
    fact: "Tambaqui eat fruit and nuts that fall into the flooded forest.",
    moves: "Crunch! Then big circles and deep, strong runs" });
add({ id: 'motoro', name: "Ocellate River Stingray", sci: 'Potamotrygon motoro', spot: 'amazon', min: 14, max: 36, r: 3, fav: 'lemon',
    depth: [0, 4], weightK: .0006, lvl: 1, power: 1, swim: 'rajiform', bite: 'suck',
    fight: { moves: { sulk: 6, run: 2, dive: 2 }, bottom: true, strength: 1.1 },
    fact: "River stingrays live their whole lives in fresh water.",
    moves: "Holds onto the river bottom like a suction cup" });
add({ id: 'payara', name: "Payara (Vampire Fish)", sci: 'Hydrolycus scomberoides', spot: 'amazon', min: 18, max: 46, r: 3, fav: 'cherry',
    depth: [1, 10], weightK: .00042, lvl: 1, power: 1, swim: 'carangiform', bite: 'slam',
    fight: { moves: { jump: 6, run: 5, shake: 4 }, jumpH: 1.6, speed: 9, strength: 1.2, open: 'run' },
    fact: "A payara's fangs are so long that its top jaw has holes for them to fit into.",
    moves: "Slashes, races through the current, and leaps with its fangs out" });
add({ id: 'dorado', name: "Golden Dorado", sci: 'Salminus brasiliensis', spot: 'amazon', min: 20, max: 46, r: 3, fav: 'orange',
    depth: [0, 5], weightK: .0006, lvl: 1, power: 1, swim: 'carangiform', bite: 'slam',
    fight: { moves: { jump: 8, run: 4, shake: 4 }, jumpH: 1.4, speed: 9, strength: 1.2, open: 'jump' },
    fact: "People call the golden dorado the tiger of the river.",
    moves: "Leaps like golden fire, again and again" });
add({ id: 'elecel', name: "Electric Eel", sci: 'Electrophorus electricus', spot: 'amazon', min: 36, max: 96, r: 3, fav: 'berry',
    depth: [0, 3], weightK: .00005, lvl: 4, power: 2, swim: 'gymnotiform', bite: 'gulp',
    fight: { moves: { roll: 3, sulk: 3, zap: 4, run: 1 }, zap: true, speed: 2.5, bottom: true },
    fact: "The electric eel isn't a true eel. It is a knifefish that can make a very big zap!",
    moves: "Slow twists, and a tingly zap up the line" });
add({ id: 'redtail', name: "Redtail Catfish", sci: 'Phractocephalus hemioliopterus', spot: 'amazon', min: 24, max: 54, r: 4, fav: 'grape',
    depth: [1, 10], weightK: .0007, lvl: 7, power: 4, swim: 'subcarangiform', bite: 'run',
    fight: { moves: { run: 4, dive: 5, cover: 3, sulk: 2, shake: 2 }, cover: 'roots', bottom: true, strength: 1.2, grunt: true },
    fact: "Redtail catfish can make loud honking and clicking sounds.",
    moves: "Dives deep and pulls like a bulldozer" });
add({ id: 'arapaima', name: "Arapaima", sci: 'Arapaima gigas', spot: 'amazon', min: 60, max: 120, r: 4, fav: 'rainbow', protect: true,
    depth: [0, 5], weightK: .00026, lvl: 10, power: 6, swim: 'subcarangiform', bite: 'gulp',
    fight: { moves: { run: 4, jump: 4, thrash: 3, shake: 3, dive: 1 }, jumpH: 1.2, speed: 7, strength: 1.15, air: true },
    fact: "An arapaima must come up to gulp air every 10 to 20 minutes.",
    moves: "Gulps air, then hurls its huge body out of the water" });

// ---------- frosty ----------
add({ id: 'smelt', name: "Rainbow Smelt", sci: 'Osmerus mordax', spot: 'frosty', min: 5, max: 11, r: 1, fav: 'lemon',
    depth: [1, 10], weightK: .0003, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'peck',
    fight: { moves: { run: 2, thrash: 1 }, school: true, speed: 1.6 },
    fact: "Rainbow smelt smell like fresh cucumbers!",
    moves: "Tiny quick wiggles, and in it comes" });
add({ id: 'cod', name: "Arctic Cod", sci: 'Boreogadus saida', spot: 'frosty', min: 6, max: 13, r: 1, fav: 'berry',
    depth: [1, 40], weightK: .0003, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'tap',
    fight: { moves: { dive: 2, shake: 2 }, school: true, speed: 1.6 },
    fact: "Arctic cod have a kind of antifreeze in their blood so they don't turn to ice.",
    moves: "Little tugs from under the ice" });
add({ id: 'icefish', name: "Blackfin Icefish", sci: 'Chaenocephalus aceratus', spot: 'frosty', min: 10, max: 28, r: 2, fav: 'lemon',
    depth: [5, 60], weightK: .00035, lvl: 1, power: 1, swim: 'labriform', bite: 'suck',
    fight: { moves: { drift: 3, shake: 2, dive: 1 }, bottom: true, speed: 2, strength: .7 },
    fact: "Icefish have clear blood. They don't have the red stuff that most animals have!",
    moves: "Slow and floppy, with a few cold shakes" });
add({ id: 'pollock', name: "Pollock", sci: 'Pollachius virens', spot: 'frosty', min: 12, max: 42, r: 1, fav: 'lime',
    depth: [3, 60], weightK: .0004, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'slam',
    fight: { moves: { dive: 6, run: 4, shake: 2 }, speed: 6, strength: 1.15 },
    fact: "Pollock hunt in big, fast schools around rocks and shipwrecks.",
    moves: "Crash dives, one after another" });
add({ id: 'haddock', name: "Haddock", sci: 'Melanogrammus aeglefinus', spot: 'frosty', min: 12, max: 32, r: 1, fav: 'cherry',
    depth: [10, 60], weightK: .00038, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'tap',
    fight: { moves: { shake: 5, dive: 3 }, bottom: true, school: true },
    fact: "A haddock has a dark mark above its side fin that people call the devil's thumbprint.",
    moves: "Quick, bouncy taps and head shakes" });
add({ id: 'lumpfish', name: "Lumpsucker", sci: 'Cyclopterus lumpus', spot: 'frosty', min: 6, max: 22, r: 2, fav: 'lime',
    depth: [1, 20], weightK: .001, lvl: 1, power: 1, swim: 'ostraciiform', bite: 'suck',
    fight: { moves: { sulk: 5, drift: 3 }, bottom: true, speed: 1.2, strength: .8 },
    fact: "A lumpsucker holds onto rocks with a suction cup on its belly.",
    moves: "Sticks to the bottom, then waddles in" });
add({ id: 'char', name: "Arctic Char", sci: 'Salvelinus alpinus', spot: 'frosty', min: 12, max: 36, r: 2, fav: 'orange',
    depth: [1, 15], weightK: .00042, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'sip',
    fight: { moves: { run: 5, roll: 3, shake: 3, jump: 1 }, jumpH: .5, speed: 5.5 },
    fact: "Arctic char live farther north than any other freshwater fish.",
    moves: "Fast runs with twisty rolls" });
add({ id: 'salmon', name: "Atlantic Salmon", sci: 'Salmo salar', spot: 'frosty', min: 20, max: 50, r: 2, fav: 'cherry',
    depth: [0, 10], weightK: .00042, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'slam',
    fight: { moves: { run: 6, jump: 6, shake: 2 }, jumpH: 1.6, speed: 8, stamina: 1.1, open: 'run' },
    fact: "Salmon can jump up waterfalls taller than a grown-up to get home.",
    moves: "Long runs and big, silver leaps" });
add({ id: 'atcod', name: "Atlantic Cod", sci: 'Gadus morhua', spot: 'frosty', min: 18, max: 58, r: 2, fav: 'berry',
    depth: [10, 80], weightK: .00042, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { shake: 5, dive: 5, sulk: 1 }, bottom: true },
    fact: "The whisker on a cod's chin helps it feel and taste for food on the bottom.",
    moves: "Big, slow nods of the head and heavy dives" });
add({ id: 'wolffish', name: "Atlantic Wolffish", sci: 'Anarhichas lupus', spot: 'frosty', min: 24, max: 58, r: 3, fav: 'grape', protect: true,
    depth: [10, 80], weightK: .00022, lvl: 1, power: 2, swim: 'anguilliform', bite: 'crunch',
    fight: { moves: { cover: 4, roll: 4, shake: 4 }, cover: 'rocks', hole: true, bottom: true },
    fact: "Wolffish crunch crabs and sea urchins, and grow a whole new set of teeth each year.",
    moves: "Grips the rocks, then twists and rolls" });
add({ id: 'athalibut', name: "Atlantic Halibut", sci: 'Hippoglossus hippoglossus', spot: 'frosty', min: 40, max: 100, r: 4, fav: 'orange',
    depth: [10, 100], weightK: .00048, lvl: 10, power: 6, swim: 'rajiform', bite: 'suck',
    fight: { moves: { dive: 6, sulk: 4, run: 4, shake: 3 }, flat: true, bottom: true, boat: 'dive', strength: 1.15 },
    fact: "Atlantic halibut are the biggest flatfish in the world.",
    moves: "Rises like a barn door, then races back to the bottom" });
add({ id: 'porbeagle', name: "Porbeagle Shark", sci: 'Lamna nasus', spot: 'frosty', min: 60, max: 110, r: 4, fav: 'cherry', protect: true,
    depth: [0, 60], weightK: .00038, lvl: 11, power: 6, swim: 'thunniform', bite: 'bump',
    fight: { moves: { run: 6, dive: 4, shake: 3, circle: 2, jump: 1 }, jumpH: 1.2, speed: 12 },
    fact: "Porbeagles seem to play! People have seen them roll in seaweed and chase each other.",
    moves: "Fast, powerful runs in the icy water" });
add({ id: 'gshark', name: "Greenland Shark", sci: 'Somniosus microcephalus', spot: 'frosty', min: 96, max: 200, r: 4, fav: 'berry', protect: true,
    depth: [10, 100], weightK: .00024, lvl: 14, power: 7, swim: 'subcarangiform', bite: 'suck',
    fight: { moves: { drift: 5, sulk: 4, roll: 2 }, speed: 1.8, strength: 1, stamina: .75, bottom: true, open: 'easy' },
    fact: "Greenland sharks can live for more than 250 years, longer than any other animal with a backbone.",
    moves: "Hardly fights at all. It is just enormously heavy!" });

// ---------- trench ----------
add({ id: 'lantern', name: "Lanternfish", sci: 'Myctophum punctatum', spot: 'trench', min: 2, max: 6, r: 1, fav: 'berry',
    depth: [50, 400], weightK: .0004, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'peck',
    fight: { moves: { drift: 2, run: 1 }, school: true, speed: .8 },
    fact: "Every night, lanternfish swim up from the deep to eat, then go back down by day.",
    moves: "A tiny glowing flutter" });
add({ id: 'hatchet', name: "Hatchetfish", sci: 'Argyropelecus aculeatus', spot: 'trench', min: 1.5, max: 4, r: 1, fav: 'lemon',
    depth: [50, 400], weightK: .0008, lvl: 1, power: 1, swim: 'carangiform', bite: 'peck',
    fight: { moves: { drift: 2, run: 1 }, school: true, speed: .7 },
    fact: "Hatchetfish have lights on their bellies that help them hide from hunters below.",
    moves: "A little silver shiver in the dark" });
add({ id: 'dragon', name: "Black Dragonfish", sci: 'Idiacanthus atlanticus', spot: 'trench', min: 6, max: 16, r: 2, fav: 'grape',
    depth: [100, 600], weightK: .00005, lvl: 1, power: 1, swim: 'anguilliform', bite: 'lure',
    fight: { moves: { drift: 3, roll: 2 }, speed: 1, strength: .7 },
    fact: "A black dragonfish is so dark that light almost disappears on its skin.",
    moves: "Slow, inky wriggles" });
add({ id: 'fangtooth', name: "Fangtooth", sci: 'Anoplogaster cornuta', spot: 'trench', min: 3, max: 6.5, r: 2, fav: 'cherry',
    depth: [100, 600], weightK: .0008, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'crunch',
    fight: { moves: { shake: 3, drift: 2 }, speed: 1, strength: .8 },
    fact: "For its size, the fangtooth has some of the biggest teeth of any fish in the sea.",
    moves: "Small but bold. A few fierce little shakes" });
add({ id: 'barreleye', name: "Barreleye", sci: 'Macropinna microstoma', spot: 'trench', min: 3, max: 6, r: 2, fav: 'lime',
    depth: [100, 500], weightK: .0007, lvl: 1, power: 1, swim: 'labriform', bite: 'sip',
    fight: { moves: { drift: 4 }, speed: .8, strength: .6 },
    fact: "A barreleye has a see-through head, and it can look up through it!",
    moves: "Barely moves. It floats in like a bubble" });
add({ id: 'gulper', name: "Gulper Eel", sci: 'Eurypharynx pelecanoides', spot: 'trench', min: 16, max: 38, r: 2, fav: 'grape',
    depth: [100, 600], weightK: .00002, lvl: 1, power: 1, swim: 'anguilliform', bite: 'inhale',
    fight: { moves: { drift: 3, roll: 3 }, speed: 1, strength: .7, puff: true },
    fact: "A gulper eel's mouth opens like a giant umbrella to scoop up food.",
    moves: "Balloons its mouth, then trails in like a ribbon" });
add({ id: 'angler', name: "Humpback Anglerfish", sci: 'Melanocetus johnsonii', spot: 'trench', min: 3, max: 7, r: 3, fav: 'cherry',
    depth: [100, 600], weightK: .0012, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'lure',
    fight: { moves: { drift: 3, shake: 2 }, speed: .7, strength: .7, puff: true },
    fact: "Only the girl humpback anglerfish has a glowing fishing rod on her head.",
    moves: "Sits still, gulps, and bobs up like a cork" });
add({ id: 'viper', name: "Viperfish", sci: 'Chauliodus sloani', spot: 'trench', min: 6, max: 14, r: 3, fav: 'lime',
    depth: [100, 500], weightK: .0001, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'lure',
    fight: { moves: { shake: 2, roll: 2, drift: 2 }, speed: 1.4, strength: .8 },
    fact: "A viperfish has teeth so long that they don't fit inside its mouth.",
    moves: "A quick snap, then thin, twisty wriggles" });
add({ id: 'blobfish', name: "Blobfish", sci: 'Psychrolutes marcidus', spot: 'trench', min: 8, max: 13, r: 3, fav: 'orange',
    depth: [200, 600], weightK: .0009, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'suck',
    fight: { moves: { drift: 5 }, speed: .5, strength: .5, bottom: true },
    fact: "Deep down, a blobfish looks like a normal fish. It goes blobby when it is brought up.",
    moves: "Doesn't really fight. It just blobs along" });
add({ id: 'lancet', name: "Longnose Lancetfish", sci: 'Alepisaurus ferox', spot: 'trench', min: 36, max: 80, r: 3, fav: 'lemon',
    depth: [50, 400], weightK: .00004, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'slam',
    fight: { moves: { run: 2, roll: 3, drift: 2, shake: 2 }, speed: 4, strength: .8, stamina: .8 },
    fact: "A lancetfish has soft, watery muscles, but its fangs are very sharp.",
    moves: "One quick dash, then it goes floppy" });
add({ id: 'coelacanth', name: "Coelacanth", sci: 'Latimeria chalumnae', spot: 'trench', min: 40, max: 78, r: 4, fav: 'grape', protect: true,
    depth: [60, 200], weightK: .00048, lvl: 11, power: 4, swim: 'labriform', bite: 'suck',
    fight: { moves: { drift: 3, sulk: 3, dive: 3, cover: 2 }, cover: 'rocks', hole: true, bottom: true, speed: 3 },
    fact: "People thought coelacanths died out with the dinosaurs, until one was caught in 1938.",
    moves: "Slow, ancient strength, paddling back to its cave" });
add({ id: 'glowshark', name: "Kitefin Glow Shark", sci: 'Dalatias licha', spot: 'trench', min: 36, max: 70, r: 4, fav: 'rainbow',
    depth: [60, 300], weightK: .00019, lvl: 6, power: 2, swim: 'subcarangiform', bite: 'bump',
    fight: { moves: { dive: 4, roll: 3, drift: 2, shake: 2 }, speed: 2.5 },
    fact: "The kitefin shark glows blue, and it is the biggest glowing animal with a backbone we know.",
    moves: "Slow, glowing dives into the dark" });
add({ id: 'frilled', name: "Frilled Shark", sci: 'Chlamydoselachus anguineus', spot: 'trench', min: 40, max: 78, r: 4, fav: 'berry',
    depth: [60, 400], weightK: .00009, lvl: 8, power: 3, swim: 'anguilliform', bite: 'lure',
    fight: { moves: { roll: 5, drift: 3, shake: 2 }, speed: 3 },
    fact: "A frilled shark has about 300 teeth, and its body bends like an eel's.",
    moves: "Coils and rolls like a sea serpent" });
add({ id: 'goblin', name: "Goblin Shark", sci: 'Mitsukurina owstoni', spot: 'trench', min: 70, max: 150, r: 4, fav: 'cherry',
    depth: [80, 400], weightK: .00013, lvl: 11, power: 5, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { drift: 4, dive: 3, shake: 3, roll: 1 }, speed: 3, strength: .8, stamina: .85 },
    fact: "A goblin shark can shoot its jaws forward to grab a snack.",
    moves: "Soft and slow, but very heavy" });
add({ id: 'sixgill', name: "Bluntnose Sixgill Shark", sci: 'Hexanchus griseus', spot: 'trench', min: 80, max: 180, r: 4, fav: 'lime', protect: true,
    depth: [60, 400], weightK: .00022, lvl: 14, power: 8, swim: 'subcarangiform', bite: 'bump',
    fight: { moves: { dive: 5, sulk: 3, roll: 3, shake: 2, run: 2 }, speed: 4, strength: 1.15, stamina: 1.1, bottom: true },
    fact: "Most sharks have five gills on each side, but the sixgill has six!",
    moves: "A deep, slow giant that keeps going back down" });
add({ id: 'oarfish', name: "Giant Oarfish", sci: 'Regalecus glesne', spot: 'trench', min: 110, max: 320, r: 4, fav: 'lemon',
    depth: [50, 400], weightK: .000018, lvl: 16, power: 7, swim: 'gymnotiform', bite: 'sip',
    fight: { moves: { drift: 5, roll: 2, dive: 1 }, speed: 2.5, strength: .7, stamina: .75 },
    fact: "The giant oarfish is the longest bony fish in the world.",
    moves: "Ripples in slowly, on and on, like a silver ribbon" });

// ---------- ocean ----------
add({ id: 'flying', name: "Flying Fish", sci: 'Cheilopogon melanurus', spot: 'ocean', min: 7, max: 16, r: 1, fav: 'berry',
    depth: [0, 3], weightK: .0003, lvl: 1, power: 1, swim: 'carangiform', bite: 'sip',
    fight: { moves: { glide: 6, run: 3 }, school: true, speed: 8, jumpH: .8, open: 'glide' },
    fact: "Flying fish leap from the water and glide on their big fins to escape hungry fish.",
    moves: "Bursts out and glides over the waves" });
add({ id: 'skipjack', name: "Skipjack Tuna", sci: 'Katsuwonus pelamis', spot: 'ocean', min: 14, max: 38, r: 1, fav: 'lemon',
    depth: [0, 30], weightK: .0006, lvl: 1, power: 1, swim: 'thunniform', bite: 'slam',
    fight: { moves: { run: 5, dive: 5, circle: 3 }, school: true, speed: 12, strength: 1.2, open: 'run', far: 1.6 },
    fact: "Skipjack tuna never stop swimming, not even to sleep.",
    moves: "Buzzing fast runs, like a wind-up toy" });
add({ id: 'mahi', name: "Mahi-Mahi", sci: 'Coryphaena hippurus', spot: 'ocean', min: 20, max: 68, r: 1, fav: 'orange',
    depth: [0, 20], weightK: .00023, lvl: 1, power: 1, swim: 'carangiform', bite: 'slam',
    fight: { moves: { jump: 8, tail: 4, grey: 3, plane: 5, run: 4, shake: 2 }, jumpH: 1.9, speed: 13, strength: 1.1, stamina: 1.35, lit: true, school: true, open: 'jump', boat: 'jump' },
    fact: "A mahi-mahi flashes gold, green and blue, and it can grow to full size in about a year.",
    moves: "Lights up neon, races sideways, and leaps again and again right up to the boat" });
add({ id: 'kingmack', name: "King Mackerel", sci: 'Scomberomorus cavalla', spot: 'ocean', min: 24, max: 66, r: 2, fav: 'cherry',
    depth: [0, 20], weightK: .00023, lvl: 1, power: 1, swim: 'thunniform', bite: 'skyrocket',
    fight: { moves: { run: 7, shake: 2, circle: 2, charge: 1 }, jumpH: 2.5, speed: 15, open: 'run', boat: 'run', far: 2 },
    fact: "King mackerel leap high in the air when they chase a snack. It's called skyrocketing.",
    moves: "Rockets out on the bite, then one sizzling run" });
add({ id: 'amberjack', name: "Greater Amberjack", sci: 'Seriola dumerili', spot: 'ocean', min: 24, max: 68, r: 2, fav: 'lime',
    depth: [10, 60], weightK: .00044, lvl: 1, power: 3, swim: 'carangiform', bite: 'inhale',
    fight: { moves: { dive: 7, shake: 4, cover: 3, circle: 2 }, cover: 'wreck', speed: 8, strength: 1.3, stamina: 1.15 },
    fact: "Fishers call big amberjacks reef donkeys because they pull so hard.",
    moves: "Digs straight down for the wreck like a stubborn donkey" });
add({ id: 'cobia', name: "Cobia", sci: 'Rachycentron canadum', spot: 'ocean', min: 28, max: 70, r: 2, fav: 'grape',
    depth: [0, 20], weightK: .00037, lvl: 1, power: 3, swim: 'subcarangiform', bite: 'inhale',
    fight: { moves: { run: 5, dive: 3, roll: 2, thrash: 3, shake: 2, jump: 1 }, jumpH: .7, speed: 8, strength: 1.15, boat: 'thrash' },
    fact: "Cobia like to follow rays and turtles, and they swim right up to look at boats.",
    moves: "Can come in quietly, then goes wild at the boat" });
add({ id: 'rooster', name: "Roosterfish", sci: 'Nematistius pectoralis', spot: 'ocean', min: 24, max: 60, r: 3, fav: 'orange',
    depth: [0, 15], weightK: .00039, lvl: 1, power: 3, swim: 'carangiform', bite: 'chase',
    fight: { moves: { run: 6, shake: 3, circle: 3, dive: 2 }, speed: 11, strength: 1.15, stamina: 1.1, comb: true },
    fact: "A roosterfish lifts seven tall spines on its back, like a rooster's comb.",
    moves: "Comb up, it chases hard and makes run after run" });
add({ id: 'albacore', name: "Albacore", sci: 'Thunnus alalunga', spot: 'ocean', min: 24, max: 50, r: 2, fav: 'berry',
    depth: [5, 60], weightK: .0006, lvl: 1, power: 3, swim: 'thunniform', bite: 'slam',
    fight: { moves: { run: 4, dive: 6, circle: 5 }, speed: 14, strength: 1.15, school: true },
    fact: "Albacore have side fins that are nearly half as long as their body.",
    moves: "Dives fast, then swims big circles under you" });
add({ id: 'wahoo', name: "Wahoo", sci: 'Acanthocybium solandri', spot: 'ocean', min: 36, max: 84, r: 2, fav: 'berry',
    depth: [0, 30], weightK: .00022, lvl: 1, power: 1, swim: 'thunniform', bite: 'slam',
    fight: { moves: { run: 7, shake: 3, charge: 4 }, speed: 22, strength: 1.1, stamina: .9, open: 'run', boat: 'run', far: 2.2 },
    fact: "A wahoo is one of the fastest fish. In short bursts it can swim close to 50 miles per hour.",
    moves: "One blistering run, then it turns and races right at you" });
add({ id: 'yellowfin', name: "Yellowfin Tuna", sci: 'Thunnus albacares', spot: 'ocean', min: 30, max: 82, r: 2, fav: 'lemon',
    depth: [1, 60], weightK: .00057, lvl: 1, power: 3, swim: 'thunniform', bite: 'slam',
    fight: { moves: { dive: 8, circle: 6, run: 4 }, speed: 16, strength: 1.25, stamina: 1.2, open: 'dive', school: true },
    fact: "A yellowfin tuna can swim across a whole ocean, and it must keep swimming to breathe.",
    moves: "Dives straight down, then swims pinwheel circles under the boat" });
add({ id: 'gt', name: "Giant Trevally", sci: 'Caranx ignobilis', spot: 'ocean', min: 24, max: 62, r: 3, fav: 'lime',
    depth: [1, 30], weightK: .0006, lvl: 8, power: 5, swim: 'carangiform', bite: 'slam',
    fight: { moves: { run: 6, cover: 5, circle: 4, dive: 3, shake: 2 }, cover: 'coral', speed: 13, strength: 1.35, stamina: 1.15, open: 'cover', far: 1.4 },
    fact: "Giant trevally have been filmed leaping up to catch birds!",
    moves: "Hits like a train and charges for the reef" });
add({ id: 'opah', name: "Opah (Moonfish)", sci: 'Lampris guttatus', spot: 'ocean', min: 28, max: 66, r: 3, fav: 'cherry',
    depth: [20, 100], weightK: .0014, lvl: 8, power: 4, swim: 'labriform', bite: 'inhale',
    fight: { moves: { circle: 6, dive: 4, run: 3 }, speed: 7, strength: 1.1, stamina: 1.1 },
    fact: "The opah can keep its whole body warm, even its heart. That is very rare for a fish.",
    moves: "Flaps its fins like wings and swims wide, heavy circles" });
add({ id: 'blueshark', name: "Blue Shark", sci: 'Prionace glauca', spot: 'ocean', min: 60, max: 130, r: 3, fav: 'grape',
    depth: [0, 60], weightK: .00016, lvl: 8, power: 5, swim: 'carangiform', bite: 'bump',
    fight: { moves: { run: 4, roll: 6, circle: 3, dive: 2 }, speed: 9 },
    fact: "Blue sharks travel thousands of miles, right across the ocean.",
    moves: "Smooth runs, then it rolls up in the line like yarn" });
add({ id: 'hammerhead', name: "Great Hammerhead", sci: 'Sphyrna mokarran', spot: 'ocean', min: 90, max: 200, r: 4, fav: 'berry', protect: true,
    depth: [0, 60], weightK: .00019, lvl: 14, power: 8, swim: 'carangiform', bite: 'bump',
    fight: { moves: { run: 7, circle: 3, thrash: 2, dive: 2, shake: 2 }, speed: 11, strength: 1.15, open: 'run', far: 1.5 },
    fact: "A hammerhead's wide head helps it find rays hiding under the sand.",
    moves: "Long, zooming runs with its tall fin cutting the water" });
add({ id: 'thresher', name: "Thresher Shark", sci: 'Alopias vulpinus', spot: 'ocean', min: 100, max: 220, r: 4, fav: 'lime',
    depth: [0, 80], weightK: .00009, lvl: 13, power: 7, swim: 'carangiform', bite: 'tailslap',
    fight: { moves: { dive: 5, jump: 4, run: 4, shake: 2 }, jumpH: 2.5, speed: 12, strength: 1.15, stamina: 1.1 },
    fact: "A thresher shark's tail can be as long as its body, and it slaps fish to stun them.",
    moves: "Slaps the bait with its tail, then dives deep and leaps" });
add({ id: 'mako', name: "Shortfin Mako", sci: 'Isurus oxyrinchus', spot: 'ocean', min: 70, max: 145, r: 4, fav: 'cherry', protect: true,
    depth: [0, 60], weightK: .0003, lvl: 13, power: 7, swim: 'thunniform', bite: 'bump',
    fight: { moves: { jump: 7, run: 6, charge: 2, dive: 3, shake: 2 }, jumpH: 6, speed: 17, strength: 1.2, open: 'run', far: 1.6 },
    fact: "The shortfin mako is the fastest shark in the sea, and it can jump about 20 feet high.",
    moves: "Rockets away, then leaps higher than a house door" });
add({ id: 'bluefin', name: "Bluefin Tuna", sci: 'Thunnus thynnus', spot: 'ocean', min: 60, max: 125, r: 3, fav: 'grape',
    depth: [0, 100], weightK: .0006, lvl: 10, power: 7, swim: 'thunniform', bite: 'slam',
    fight: { moves: { dive: 8, run: 6, circle: 6 }, speed: 18, strength: 1.3, stamina: 1.25, open: 'run', far: 1.7 },
    fact: "Bluefin tuna are warm inside, which helps them power through cold water.",
    moves: "Giant runs, brutal dives, and slow circles that never seem to end" });
add({ id: 'sailfish', name: "Sailfish", sci: 'Istiophorus platypterus', spot: 'ocean', min: 60, max: 124, r: 3, fav: 'cherry',
    depth: [0, 30], weightK: .0001, lvl: 12, power: 5, swim: 'thunniform', bite: 'bill',
    fight: { moves: { grey: 6, jump: 6, tail: 5, run: 5, shake: 3 }, jumpH: 2, speed: 18, lit: true, open: 'grey' },
    fact: "Sailfish use their long bills to tap and slash at little fish.",
    moves: "Taps with its bill, then greyhounds and tail-walks across the waves" });
add({ id: 'wmarlin', name: "White Marlin", sci: 'Kajikia albida', spot: 'ocean', min: 54, max: 105, r: 3, fav: 'lemon',
    depth: [0, 40], weightK: .00014, lvl: 11, power: 5, swim: 'thunniform', bite: 'bill',
    fight: { moves: { grey: 5, jump: 7, tail: 4, run: 4, shake: 3 }, jumpH: 2, speed: 17, lit: true, open: 'jump' },
    fact: "White marlin have a rounded fin tip, and blue marlin have a pointy one.",
    moves: "Quick, twisting jumps all around the boat" });
add({ id: 'swordfish', name: "Swordfish", sci: 'Xiphias gladius', spot: 'ocean', min: 60, max: 160, r: 4, fav: 'rainbow',
    depth: [50, 300], weightK: .00024, lvl: 15, power: 8, swim: 'thunniform', bite: 'bill',
    fight: { moves: { dive: 8, shake: 6, run: 4, sulk: 2, jump: 1 }, jumpH: 1.8, speed: 15, strength: 1.25, stamina: 1.2, open: 'dive' },
    fact: "Swordfish have special heaters for their eyes, so they can see well in cold, deep water.",
    moves: "Slashes the bait, then fights deep and will not quit" });
add({ id: 'marlin', name: "Blue Marlin", sci: 'Makaira nigricans', spot: 'ocean', min: 90, max: 180, r: 4, fav: 'rainbow',
    depth: [0, 80], weightK: .00022, lvl: 18, power: 8, swim: 'thunniform', bite: 'bill',
    fight: { moves: { grey: 5, jump: 5, tail: 4, dive: 5, run: 5, shake: 3 }, jumpH: 2.4, speed: 18, strength: 1.2, stamina: 1, lit: true, open: 'grey' },
    fact: "Blue marlin girls grow much bigger than the boys.",
    moves: "Tail-walks, greyhounds, then dives deep and does it all again" });
add({ id: 'greatwhite', name: "Great White Shark", sci: 'Carcharodon carcharias', spot: 'ocean', min: 110, max: 230, r: 4, fav: 'rainbow', protect: true,
    depth: [0, 60], weightK: .00033, lvl: 18, power: 9, swim: 'thunniform', bite: 'bump',
    fight: { moves: { run: 7, shake: 4, dive: 4, circle: 3, breach: 2, thrash: 1 }, jumpH: 2.4, speed: 12, strength: 1.25, stamina: 1.1, open: 'run' },
    fact: "A great white can sense the tiny bit of electricity that other animals make.",
    moves: "Long, unstoppable runs, and once in a while a giant breach" });

// ---------- lagoon ----------
add({ id: 'gummy', name: "Gummy Fish", sci: '', spot: 'lagoon', min: 4, max: 8, r: 1, fav: 'cherry', magic: true,
    depth: [0, 6], weightK: .0005, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'peck',
    fight: { moves: { bounce: 5, run: 1 }, school: true, speed: 2 },
    fact: "A gummy fish is so stretchy that it can tie itself in a bow.",
    moves: "Boing! It stretches way out and springs right back" });
add({ id: 'jbean', name: "Jelly Bean Bass", sci: '', spot: 'lagoon', min: 8, max: 16, r: 1, fav: 'grape', magic: true,
    depth: [0, 6], weightK: .0006, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'crunch',
    fight: { moves: { jump: 4, bounce: 3, roll: 2 }, jumpH: .6 },
    fact: "Every jelly bean bass has its own flavor of spots.",
    moves: "Hops and rolls like a dropped jelly bean" });
add({ id: 'taffy', name: "Taffy Trout", sci: '', spot: 'lagoon', min: 10, max: 20, r: 2, fav: 'lemon', magic: true,
    depth: [0, 6], weightK: .0004, lvl: 1, power: 1, swim: 'subcarangiform', bite: 'slurp',
    fight: { moves: { stretch: 6, run: 2, shake: 1 }, speed: 4 },
    fact: "Taffy trout get longer when they yawn.",
    moves: "Streeeetches the line like warm taffy" });
add({ id: 'mint', name: "Mint Ray", sci: '', spot: 'lagoon', min: 20, max: 36, r: 2, fav: 'lime', magic: true,
    depth: [0, 6], weightK: .0003, lvl: 1, power: 1, swim: 'rajiform', bite: 'suck',
    fight: { moves: { sulk: 3, run: 3, glide: 2 }, jumpH: .6, bottom: true },
    fact: "A mint ray leaves a cool, tingly trail behind it.",
    moves: "Glides around, cool and smooth" });
add({ id: 'cotton', name: "Cotton Candy Puffer", sci: '', spot: 'lagoon', min: 8, max: 14, r: 3, fav: 'berry', magic: true,
    depth: [0, 6], weightK: .0003, lvl: 1, power: 1, swim: 'ostraciiform', bite: 'sip',
    fight: { moves: { drift: 4, bounce: 2 }, puff: true, speed: 1.5, strength: .7 },
    fact: "Cotton candy puffers are lighter than they look, because they are mostly fluff.",
    moves: "Puffs up into a big pink cloud and floats" });
add({ id: 'snowpuff', name: "Snow Puffer", sci: '', spot: 'lagoon', min: 6, max: 12, r: 3, fav: 'grape', magic: true,
    depth: [0, 6], weightK: .0004, lvl: 1, power: 1, swim: 'ostraciiform', bite: 'sip',
    fight: { moves: { drift: 3, roll: 3, bounce: 1 }, puff: true, speed: 2, strength: .7 },
    fact: "Snow puffers roll themselves in sugar to look like snowballs.",
    moves: "Puffs up and rolls like a snowball" });
add({ id: 'aurora', name: "Aurora Fish", sci: '', spot: 'lagoon', min: 18, max: 30, r: 4, fav: 'rainbow', magic: true,
    depth: [0, 10], weightK: .0004, lvl: 5, power: 2, swim: 'carangiform', bite: 'sip',
    fight: { moves: { circle: 4, grey: 3, plane: 3, jump: 3 }, jumpH: 1.4, speed: 8, lit: true },
    fact: "An aurora fish glows with every color of the northern lights.",
    moves: "Dances in glowing loops and leaps in ribbons of light" });
add({ id: 'gummyshark', name: "Sour Gummy Shark", sci: '', spot: 'lagoon', min: 30, max: 50, r: 3, fav: 'lime', magic: true,
    depth: [0, 8], weightK: .00025, lvl: 1, power: 1, swim: 'carangiform', bite: 'bump',
    fight: { moves: { run: 4, bounce: 3, shake: 4, jump: 1 }, jumpH: .9, speed: 7, strength: 1.1 },
    fact: "A sour gummy shark is sour on the outside and sweet on the inside.",
    moves: "Sour, zippy runs, then it bounces back" });
add({ id: 'rking', name: "Rainbow King", sci: '', spot: 'lagoon', min: 24, max: 40, r: 4, fav: 'rainbow', magic: true,
    depth: [0, 8], weightK: .0006, lvl: 7, power: 4, swim: 'carangiform', bite: 'slam',
    fight: { moves: { jump: 5, run: 5, tail: 3, circle: 3, shake: 2, bounce: 1 }, jumpH: 1.8, speed: 10, strength: 1.2, lit: true },
    fact: "The Rainbow King wears a different color for every day of the week.",
    moves: "Does a bit of everything, with a royal leap to finish" });

// ---------- the fish of the whole world ----------
// They live in their own files: rivers and lakes in species-fresh.js, the seas in species-salt.js.
for (const f of [...FROM_FRESH, ...FROM_SALT, ...FROM_DEEP]) add(f);

// Where does a fish live? { in: kinds of water, where: parts of the world, t: [coldest, warmest] }, or null for magic fish.
for (const f of SPECIES) {
  const a = HOMES_FRESH[f.id], b = HOMES_SALT[f.id];
  f.homes = f.homes || a || b || null;
  // Salmon and other wanderers are in both lists, so join them.
  if (a && b) f.homes = { in: [...new Set([...a.in, ...b.in])], where: [...new Set([...a.where, ...b.where])], t: [Math.min(a.t[0], b.t[0]), Math.max(a.t[1], b.t[1])] };
}
export const homesOf = (id) => (SPECIES_BY_ID[id] ? SPECIES_BY_ID[id].homes : null);
