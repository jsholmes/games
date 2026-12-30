// The tackle box: every rod, reel, line and hook, and what each one is good at.
// This file is only facts and sums. It draws nothing, so it can be tested on its own.
//
// How strong is it?  power goes from 1 (a twig) to 10 (strong enough for giants).
// A set of tackle is only as strong as its weakest part, so a mighty rod with cotton
// string on it is still weak. But strong gear is thick and heavy and scares small fish.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- Rods ----------
// power: how big a fish it can lift.  cast: how far it can throw, in metres.
// feel: how well you feel a nibble (0..1).  give: how much it bends to soften a pull (0..1).
// fits: the sorts of reel that really go on it.  good: jobs it is extra good at.
// look: how to build it in 3D (len is the true length in metres).
export const RODS = [
  { id: 'twig', name: 'Twig Rod', price: 0, lvl: 1, power: 1, cast: 14, feel: .35, give: .5, fits: ['can', 'spincast', 'spin', 'pin', 'fly', 'inline'], good: [],
    blurb: 'A stick you found by the path. Fish do not mind one bit!',
    look: { kind: 'twig', len: 1.75, r0: .0095, r1: .0028, action: 'mod', bend: .8, grip: 'bark', col: '#6f5136', wrap: '#c9b48a', guides: 'loops' } },
  { id: 'cane', name: 'Cane Pole', price: 25, lvl: 1, power: 1.5, cast: 11, feel: .55, give: .7, fits: ['can', 'spincast', 'pin', 'fly'], good: ['small', 'still'],
    blurb: 'One long piece of river cane. The oldest way to catch a bluegill.',
    look: { kind: 'cane', len: 3.1, r0: .0115, r1: .0022, action: 'mod', bend: 1.1, grip: 'cord', col: '#cfa85a', wrap: '#8a3b22', guides: 'loops' } },
  { id: 'bamboo', name: 'Bamboo Rod', price: 50, lvl: 1, power: 2.2, cast: 20, feel: .6, give: .75, fits: ['spincast', 'spin', 'pin', 'fly', 'inline'], good: ['small', 'river'],
    blurb: 'Six strips of split bamboo, glued by hand. It bends all the way down.',
    look: { kind: 'splitcane', len: 2.1, r0: .0062, r1: .0014, action: 'slow', bend: 1.15, grip: 'cork', col: '#b9782f', wrap: '#b3122a', guides: 'spin' } },
  { id: 'ice', name: 'Ice Rod', price: 65, lvl: 2, power: 2.4, cast: 9, feel: .95, give: .35, fits: ['inline', 'spin', 'spincast'], good: ['ice', 'small'],
    blurb: 'Tiny, because you sit right by the hole. Feels the smallest tap.',
    look: { kind: 'ice', len: .78, r0: .0042, r1: .0011, action: 'fast', bend: 1, grip: 'eva', col: '#dfe9f2', wrap: '#1f7fd1', guides: 'spin' } },
  { id: 'ultralight', name: 'Ultralight Rod', price: 90, lvl: 2, power: 2.5, cast: 24, feel: .9, give: .8, fits: ['spin', 'spincast', 'inline'], good: ['small', 'river', 'shy'],
    blurb: 'Light as a pencil. Even a little trout feels like a monster.',
    look: { kind: 'spin', len: 1.68, r0: .0045, r1: .0009, action: 'mod', bend: 1.25, grip: 'cork', col: '#2f6b52', wrap: '#e3c25a', guides: 'spin' } },
  { id: 'tenkara', name: 'Tenkara Rod', price: 130, lvl: 3, power: 2.3, cast: 12, feel: .95, give: 1, fits: ['can', 'fly'], good: ['river', 'small', 'shy'],
    blurb: 'A long, whippy rod from the mountain streams of Japan.',
    look: { kind: 'tenkara', len: 3.5, r0: .0085, r1: .0007, action: 'slow', bend: 1.35, grip: 'cork', col: '#1d1b22', wrap: '#b3122a', guides: 'none' } },
  { id: 'glass', name: 'Sky Glass Rod', price: 180, lvl: 3, power: 3.6, cast: 30, feel: .6, give: .85, fits: ['spin', 'spincast', 'inline', 'pin'], good: ['jumpers'],
    blurb: 'Clear blue fibreglass. Tough, bendy and very forgiving.',
    look: { kind: 'glass', len: 2.05, r0: .0062, r1: .0015, action: 'slow', bend: 1.15, grip: 'cork', col: '#2f8fe0', wrap: '#f4f7fa', guides: 'spin' } },
  { id: 'noodle', name: 'Noodle Rod', price: 240, lvl: 4, power: 3.4, cast: 34, feel: .85, give: 1, fits: ['spin', 'pin'], good: ['river', 'shy', 'jumpers'],
    blurb: 'Extra long and bendy as spaghetti, so thin line does not snap.',
    look: { kind: 'spin', len: 3.2, r0: .0068, r1: .0011, action: 'slow', bend: 1.4, grip: 'cork', col: '#5b2230', wrap: '#e8c46a', guides: 'spin' } },
  { id: 'fly', name: 'Fly Rod', price: 300, lvl: 5, power: 3.8, cast: 24, feel: .85, give: .95, fits: ['fly'], good: ['river', 'flats', 'shy'],
    blurb: 'Throws a fly as light as a feather by swishing the heavy line.',
    look: { kind: 'fly', len: 2.74, r0: .0055, r1: .0009, action: 'mod', bend: 1.2, grip: 'cork', col: '#24452f', wrap: '#7d1f2b', guides: 'fly' } },
  { id: 'travel', name: 'Travel Rod', price: 360, lvl: 5, power: 4.2, cast: 34, feel: .7, give: .65, fits: ['spin', 'spincast', 'inline'], good: ['anywhere'],
    blurb: 'Comes apart in five pieces and fits in a backpack.',
    look: { kind: 'travel', len: 2.13, r0: .0066, r1: .0014, action: 'mod', bend: 1.05, grip: 'eva', col: '#4a4f38', wrap: '#e06a1c', guides: 'spin' } },
  { id: 'casting', name: 'Casting Rod', price: 430, lvl: 6, power: 4.8, cast: 36, feel: .75, give: .5, fits: ['cast'], good: ['weeds', 'lures'],
    blurb: 'Has a trigger to hold on to. Drops a lure right by the lily pads.',
    look: { kind: 'casting', len: 2.03, r0: .0068, r1: .0016, action: 'fast', bend: .95, grip: 'eva', col: '#27292e', wrap: '#c62a2a', guides: 'cast' } },
  { id: 'carbon', name: 'Pro Carbon Rod', price: 500, lvl: 6, power: 5.2, cast: 42, feel: .95, give: .45, fits: ['spin', 'cast'], good: ['lures', 'anywhere'],
    blurb: 'Woven carbon fibre: thin, strong and very quick to flick.',
    look: { kind: 'carbon', len: 2.18, r0: .0066, r1: .0013, action: 'fast', bend: 1, grip: 'eva', col: '#1b1d21', wrap: '#29313c', guides: 'spin' } },
  { id: 'surf', name: 'Surf Rod', price: 700, lvl: 7, power: 5.8, cast: 58, feel: .5, give: .6, fits: ['spin', 'conv'], good: ['far', 'bottom'],
    blurb: 'Taller than two of you. Made to throw right over the waves.',
    look: { kind: 'surf', len: 3.75, r0: .0098, r1: .0019, action: 'mod', bend: .95, grip: 'cork', col: '#1f3a55', wrap: '#f0b429', guides: 'spin' } },
  { id: 'jigging', name: 'Jigging Rod', price: 850, lvl: 8, power: 6.6, cast: 26, feel: .85, give: .7, fits: ['conv', 'spin', 'electric'], good: ['deep', 'bottom'],
    blurb: 'Short and springy, for dancing a jig straight up and down.',
    look: { kind: 'jig', len: 1.83, r0: .0066, r1: .0018, action: 'slow', bend: 1.2, grip: 'eva', col: '#5c1f7a', wrap: '#e9e6f0', guides: 'cast' } },
  { id: 'candycane', name: 'Candy Cane Rod', price: 950, lvl: 8, power: 6, cast: 38, feel: .8, give: .8, fits: ['spin', 'spincast', 'cast', 'inline', 'fly', 'can'], good: ['magic', 'jumpers'],
    blurb: 'Red and white all the way up. Sweet-toothed fish adore it.',
    look: { kind: 'candycane', len: 2.1, r0: .008, r1: .0018, action: 'mod', bend: 1.1, grip: 'cork', col: '#f7f4f2', col2: '#d5182c', wrap: '#1f8a3c', guides: 'spin' } },
  { id: 'gold', name: 'Golden Rod', price: 1200, lvl: 9, power: 7.2, cast: 44, feel: .8, give: .65, fits: ['spin', 'cast', 'conv'], good: ['anywhere', 'jumpers'],
    blurb: 'Gold from butt to tip. Strong enough for a real tarpon.',
    look: { kind: 'gold', len: 2.2, r0: .0082, r1: .0019, action: 'mod', bend: 1, grip: 'cork', col: '#d9a227', wrap: '#6b1420', guides: 'spin' } },
  { id: 'popping', name: 'Popping Rod', price: 1450, lvl: 10, power: 7.6, cast: 56, feel: .6, give: .6, fits: ['spin'], good: ['far', 'top', 'lures'],
    blurb: 'Throws a splashy popper a mile, then holds on to a giant trevally.',
    look: { kind: 'popping', len: 2.45, r0: .0095, r1: .0022, action: 'mod', bend: .95, grip: 'eva', col: '#12395f', wrap: '#2fc4d6', guides: 'spin' } },
  { id: 'boat', name: 'Boat Rod', price: 1700, lvl: 11, power: 8.2, cast: 24, feel: .45, give: .55, fits: ['conv', 'electric'], good: ['deep', 'bottom'],
    blurb: 'Short, thick and hard to break. Drops bait over the side.',
    look: { kind: 'boat', len: 1.95, r0: .0098, r1: .0028, action: 'mod', bend: .85, grip: 'eva', col: '#7a1a1a', wrap: '#e8d9a0', guides: 'boat' } },
  { id: 'star', name: 'Star Rod', price: 2500, lvl: 12, power: 9, cast: 52, feel: .95, give: .75, fits: ['spin', 'cast', 'conv', 'electric', 'fly'], good: ['anywhere', 'magic', 'jumpers'],
    blurb: 'Made from a fallen star, they say. It is good at everything.',
    look: { kind: 'star', len: 2.25, r0: .009, r1: .002, action: 'mod', bend: 1.05, grip: 'eva', col: '#3b1c78', wrap: '#ffd76a', guides: 'spin' } },
  { id: 'standup', name: 'Stand-Up Rod', price: 3400, lvl: 13, power: 9.5, cast: 22, feel: .4, give: .6, fits: ['conv', 'electric'], good: ['giants', 'deep'],
    blurb: 'Big-game rod you use on your feet, with the end in a belt cup.',
    look: { kind: 'standup', len: 1.72, r0: .0118, r1: .0034, action: 'mod', bend: .85, grip: 'eva', col: '#0f2f28', wrap: '#e0b23c', guides: 'roller' } },
  { id: 'bentbutt', name: 'Bent-Butt Rod', price: 5200, lvl: 15, power: 10, cast: 18, feel: .3, give: .5, fits: ['conv'], good: ['giants'],
    blurb: 'Has a bent metal end and roller guides. Made for marlin.',
    look: { kind: 'bentbutt', len: 2.05, r0: .0135, r1: .0042, action: 'mod', bend: .75, grip: 'eva', col: '#0c1a3a', wrap: '#e6bd4a', guides: 'roller' } },
];

// ---------- Reels ----------
// type: what sort it is.  speed: metres of line wound in each second.  drag: hardest pull it can
// brake against, in pounds.  cap: metres of line it holds.  smooth: how evenly the drag slips.
// cast: a little cast bonus or penalty.  hand: which hand turns the handle.
export const REELS = [
  { id: 'can', name: 'Tin Can Reel', type: 'can', price: 0, lvl: 1, power: 1, speed: .55, drag: 3, cap: 40, smooth: .2, cast: .9, hand: 'L',
    blurb: 'Line wound on a soup can. People really do catch fish this way!',
    look: { kind: 'can', size: .034, col: '#c22f28', metal: '#c3c7cb' } },
  { id: 'spincast', name: 'Push-Button Reel', type: 'spincast', price: 30, lvl: 1, power: 2, speed: .7, drag: 6, cap: 70, smooth: .4, cast: .95, hand: 'L',
    blurb: 'Press the button, swing, let go. It almost never tangles.',
    look: { kind: 'spincast', size: .032, col: '#1c1e22', col2: '#c9cdd2' } },
  { id: 'spin1000', name: 'Mini Spinning Reel', type: 'spin', price: 70, lvl: 2, power: 2.4, speed: .75, drag: 7, cap: 100, smooth: .65, cast: 1.05, hand: 'L',
    blurb: 'Weighs less than an apple. Just right for little fish.',
    look: { kind: 'spin', size: .021, col: '#2c3036', col2: '#5fc0b4', spool: '#c8ccd2' } },
  { id: 'inline', name: 'Ice Reel', type: 'inline', price: 95, lvl: 2, power: 2.6, speed: .55, drag: 8, cap: 80, smooth: .6, cast: .75, hand: 'L',
    blurb: 'Lets line straight off, so your bait does not spin under the ice.',
    look: { kind: 'inline', size: .034, col: '#1d2024', col2: '#2f8fe0' } },
  { id: 'clickpawl', name: 'Click-and-Pawl Fly Reel', type: 'fly', price: 120, lvl: 3, power: 2.5, speed: .5, drag: 4, cap: 60, smooth: .5, cast: 1, hand: 'L',
    blurb: 'Goes click-click-click! Your palm on the rim is the brake.',
    look: { kind: 'fly', size: .041, col: '#7d858c', col2: '#3a3f45', holes: 14, width: .022 } },
  { id: 'centrepin', name: 'Centrepin Reel', type: 'pin', price: 210, lvl: 4, power: 3.4, speed: .8, drag: 7, cap: 150, smooth: .8, cast: .9, hand: 'L',
    blurb: 'One big smooth wheel. Floats a bait down the river so gently.',
    look: { kind: 'pin', size: .056, col: '#b98a3a', col2: '#d8dce0', holes: 10, width: .024 } },
  { id: 'spin3000', name: 'Spinning Reel', type: 'spin', price: 260, lvl: 4, power: 4.2, speed: .9, drag: 16, cap: 180, smooth: .75, cast: 1.05, hand: 'L',
    blurb: 'Flip the bail and cast. The reel most people learn on.',
    look: { kind: 'spin', size: .026, col: '#23262b', col2: '#c0392b', spool: '#d9b45a' } },
  { id: 'baitcaster', name: 'Baitcaster', type: 'cast', price: 420, lvl: 6, power: 5, speed: 1, drag: 18, cap: 130, smooth: .7, cast: 1, hand: 'R',
    blurb: 'Keep your thumb on the spool, or you get a bird\'s nest!',
    look: { kind: 'lowpro', size: .024, col: '#17191d', col2: '#c62a2a' } },
  { id: 'largearbor', name: 'Large Arbor Fly Reel', type: 'fly', price: 520, lvl: 7, power: 5.6, speed: .95, drag: 20, cap: 220, smooth: .95, cast: 1, hand: 'L',
    blurb: 'A wide spool that winds fast, for bonefish that run and run.',
    look: { kind: 'fly', size: .051, col: '#1f5f8f', col2: '#c9d2da', holes: 9, width: .032, arbor: true } },
  { id: 'roundcast', name: 'Round Casting Reel', type: 'cast', price: 640, lvl: 7, power: 6, speed: .9, drag: 22, cap: 220, smooth: .75, cast: 1, hand: 'R',
    blurb: 'A classic round reel. Holds plenty of line for muskie and catfish.',
    look: { kind: 'conv', size: .027, width: .046, col: '#b8322a', col2: '#d9dde2', star: true, level: true } },
  { id: 'spin8000', name: 'Surf Spinning Reel', type: 'spin', price: 800, lvl: 8, power: 6.6, speed: 1.05, drag: 28, cap: 320, smooth: .8, cast: 1.12, hand: 'L',
    blurb: 'A long tall spool, so the line slips off easily and flies far.',
    look: { kind: 'spin', size: .034, col: '#2b3440', col2: '#e0a92e', spool: '#e0a92e' } },
  { id: 'stardrag', name: 'Star Drag Reel', type: 'conv', price: 1000, lvl: 9, power: 7.4, speed: .95, drag: 32, cap: 380, smooth: .7, cast: .85, hand: 'R',
    blurb: 'Turn the star wheel to make the brake tighter. Tough as nails.',
    look: { kind: 'conv', size: .037, width: .062, col: '#15171a', col2: '#c9ced4', star: true } },
  { id: 'spin14000', name: 'Giant Spinning Reel', type: 'spin', price: 1500, lvl: 10, power: 8.2, speed: 1.3, drag: 50, cap: 450, smooth: .92, cast: 1.08, hand: 'L',
    blurb: 'Sealed against salt water. Can stop a giant trevally.',
    look: { kind: 'spin', size: .041, col: '#0f2f55', col2: '#d9b44a', spool: '#d9b44a' } },
  { id: 'electric', name: 'Electric Deep-Drop Reel', type: 'electric', price: 1800, lvl: 11, power: 8.6, speed: 1.6, drag: 55, cap: 900, smooth: .75, cast: .55, hand: 'R', deep: true,
    blurb: 'A motor winds it in, because the deep sea is half a mile down!',
    look: { kind: 'electric', size: .046, width: .072, col: '#1a1c20', col2: '#d8dce0' } },
  { id: 'lever', name: 'Lever Drag Reel', type: 'conv', price: 2400, lvl: 12, power: 9.2, speed: 1.1, drag: 65, cap: 650, smooth: .95, cast: .75, hand: 'R', deep: true,
    blurb: 'Push the lever and the brake comes on smooth as butter.',
    look: { kind: 'conv', size: .046, width: .066, col: '#b9bec4', col2: '#1d1f23', lever: true } },
  { id: 'twospeed', name: 'Two-Speed Big Game Reel', type: 'conv', price: 4800, lvl: 15, power: 10, speed: 1.25, drag: 100, cap: 1000, smooth: 1, cast: .7, hand: 'R', deep: true,
    blurb: 'Solid gold colour, with a low gear for when a marlin will not budge.',
    look: { kind: 'conv', size: .058, width: .08, col: '#d9a227', col2: '#e8bd4e', lever: true, big: true } },
];

// ---------- Lines ----------
// lb: how hard you can pull before it breaks.  stretch: 0 is like wire, 1 is like a rubber band.
// show: how easily fish can see it in clear water.  tough: how well it stands rubbing on rocks.
// thin: thin line casts farther.  wire: teeth cannot bite through it.
export const LINES = [
  { id: 'string', name: 'Cotton String', price: 0, lvl: 1, power: 1, lb: 4, stretch: .35, show: .8, tough: .15, thin: .35,
    blurb: 'Kite string from the kitchen drawer. It will do for now!', look: { col: '#efe6d2', w: 1.5, twist: true } },
  { id: 'mono6', name: 'Mono 6 lb', price: 15, lvl: 1, power: 2, lb: 6, stretch: .85, show: .3, tough: .35, thin: .9,
    blurb: 'Clear and stretchy, so a sudden tug does not snap it.', look: { col: '#dfeaf0', w: 1, clear: true } },
  { id: 'hivis', name: 'Hi-Vis Mono 10 lb', price: 40, lvl: 2, power: 3, lb: 10, stretch: .8, show: .7, tough: .45, thin: .8,
    blurb: 'Bright yellow, so you can see every little twitch.', look: { col: '#e6ff2e', w: 1.2, glow: .35 } },
  { id: 'copoly', name: 'Copolymer 12 lb', price: 80, lvl: 3, power: 3.8, lb: 12, stretch: .55, show: .25, tough: .55, thin: .85,
    blurb: 'Two plastics mixed together: strong, soft and hard to see.', look: { col: '#c9dcd2', w: 1, clear: true } },
  { id: 'liquorice', name: 'Liquorice Lace', price: 110, lvl: 3, power: 3.4, lb: 12, stretch: 1, show: .55, tough: .3, thin: .4, sweet: true,
    blurb: 'Super stretchy and very tasty. Fish sneak a nibble of it first.', look: { col: '#d01838', w: 1.8 } },
  { id: 'fluoro', name: 'Fluorocarbon 14 lb', price: 160, lvl: 4, power: 4.2, lb: 14, stretch: .4, show: .02, tough: .75, thin: .75,
    blurb: 'Bends light like water does, so fish can hardly see it.', look: { col: '#e6e2e8', w: .9, clear: true } },
  { id: 'flyline', name: 'Floating Fly Line', price: 190, lvl: 5, power: 4.6, lb: 20, stretch: .45, show: .45, tough: .4, thin: .5, fly: true,
    blurb: 'Fat and heavy so it can carry a fly, with a thin clear end.', look: { col: '#c8e85a', w: 1.9 } },
  { id: 'braid20', name: 'Braid 30 lb', price: 260, lvl: 5, power: 5.8, lb: 30, stretch: .05, show: .6, tough: .35, thin: 1,
    blurb: 'Thin, very strong, no stretch at all. You feel everything!', look: { col: '#3f7a3a', w: 1.1, twist: true } },
  { id: 'leadcore', name: 'Lead Core', price: 340, lvl: 6, power: 5.4, lb: 27, stretch: .25, show: .5, tough: .6, thin: .3, sinks: true,
    blurb: 'Has metal inside so it sinks. The colour changes every ten yards.', look: { col: '#a23ad0', w: 1.6, cols: ['#d8382c', '#e6b02a', '#2f9e44', '#2f6bd8', '#a23ad0'] } },
  { id: 'mono40', name: 'Mono 40 lb', price: 420, lvl: 7, power: 6.6, lb: 40, stretch: .8, show: .5, tough: .7, thin: .4,
    blurb: 'Thick and stretchy. Good shock absorber for jumping fish.', look: { col: '#a9d4e8', w: 1.4, clear: true } },
  { id: 'wire', name: 'Braid + Wire Leader 45 lb', price: 520, lvl: 7, power: 6.8, lb: 45, stretch: .08, show: .75, tough: .95, thin: .7, wire: true,
    blurb: 'A steel end that sharp teeth cannot bite through.', look: { col: '#8f979d', w: 1.1, twist: true } },
  { id: 'braid65', name: 'Braid 80 lb', price: 900, lvl: 9, power: 8.4, lb: 80, stretch: .05, show: .7, tough: .55, thin: .8,
    blurb: 'Eight thin strands woven into one. Lots of it fits on a reel.', look: { col: '#2f74c4', w: 1.2, twist: true } },
  { id: 'dacron', name: 'Dacron 100 lb', price: 1500, lvl: 11, power: 9.2, lb: 100, stretch: .3, show: .7, tough: .65, thin: .35,
    blurb: 'Woven line that big-game fishers have trusted for years.', look: { col: '#f2f0e6', w: 1.6, twist: true } },
  { id: 'cable', name: 'Big Game Mono + Steel 130 lb', price: 2800, lvl: 13, power: 10, lb: 130, stretch: .6, show: .8, tough: 1, thin: .25, wire: true,
    blurb: 'For sharks and giants. The last few metres are steel cable.', look: { col: '#f7a6c8', w: 1.8 } },
];

// ---------- Hooks and rigs ----------
// hold: how well it stays in.  window: how long you get to strike.  stealth: small neat rigs get bites sooner.
// where: which part of the water it fishes.  size: fish length in inches that fits it.  top power it can take: power.
// likes: fish that go for this rig more than any other.
export const HOOKS = [
  { id: 'bobber', name: 'Bobber Rig', price: 0, lvl: 1, power: 3, hold: .55, window: .75, stealth: .7, where: 'top', size: [0, 24],
    likes: ['guppy', 'perch', 'bluegill', 'pumpkinseed', 'crappie', 'koi', 'discus', 'clown', 'whitefish', 'mullet', 'jbean', 'gummy', 'snowpuff'],
    blurb: 'Watch the red and white float. When it dunks, strike!' },
  { id: 'bait', name: 'Bait Hook', price: 10, lvl: 1, power: 5, hold: .65, window: .6, stealth: .75, where: 'mid', size: [4, 40],
    likes: ['smallmouth', 'garibaldi', 'opaleye', 'yellowtail', 'trigger', 'oscar', 'pacu', 'carp', 'angel', 'hogfish', 'parrot', 'cotton', 'puffer', 'tang', 'butterfly', 'idol', 'sheepshead', 'lion'],
    blurb: 'A simple bent hook with a barb. Works nearly everywhere.' },
  { id: 'fly', name: 'Hand-Tied Fly', price: 35, lvl: 2, power: 4.6, hold: .5, window: .45, stealth: 1, where: 'top', size: [4, 38], light: true,
    likes: ['trout', 'brook', 'brown', 'cutthroat', 'grayling', 'char', 'bonefish', 'permit', 'taffy', 'sockeye', 'arowana'],
    blurb: 'Fur and feather that looks just like a bug. Trout love it.' },
  { id: 'jig', name: 'Jig Head', price: 60, lvl: 3, power: 6.5, hold: .7, window: .5, stealth: .6, where: 'bottom', size: [7, 60],
    likes: ['walleye', 'crappie', 'lingcod', 'rockfish', 'kbass', 'cabezon', 'flounder', 'seatrout', 'halibut', 'nassau', 'atcod', 'pollock', 'bass'],
    blurb: 'A heavy round head and a wiggly tail. Bounce it off the bottom.' },
  { id: 'feather', name: 'Feather Jigs', price: 75, lvl: 3, power: 6, hold: .5, window: .5, stealth: .7, where: 'mid', size: [4, 40],
    likes: ['sardine', 'smelt', 'flying', 'skipjack', 'albacore', 'ladyfish', 'cod', 'haddock', 'pollock'],
    blurb: 'Little feathers that flash like tiny fish. Tuna go crazy for it.' },
  { id: 'spoon', name: 'Silver Spoon', price: 120, lvl: 4, power: 7, hold: .55, window: .45, stealth: .5, where: 'mid', size: [10, 66], lure: true,
    likes: ['pike', 'coho', 'chinook', 'salmon', 'barracuda', 'kingmack', 'char', 'redfish', 'dorado', 'pollock', 'jack', 'cayellow'],
    blurb: 'A curved bit of metal that wobbles and flashes like a hurt fish.' },
  { id: 'bottom', name: 'Bottom Rig', price: 150, lvl: 4, power: 8, hold: .7, window: .7, stealth: .6, where: 'bottom', size: [6, 100],
    likes: ['catfish', 'carp', 'sturgeon', 'redtail', 'motoro', 'ray', 'batray', 'sheephead', 'hogfish', 'haddock', 'atcod', 'wolffish', 'icefish', 'moray', 'athalibut', 'leopard', 'lumpfish', 'mint', 'bowfin', 'snapper', 'elecel'],
    blurb: 'A sinker holds it on the sea floor, where catfish and rays eat.' },
  { id: 'treble', name: 'Treble Hook', price: 240, lvl: 5, power: 7.4, hold: .85, window: .4, stealth: .35, where: 'mid', size: [14, 84], lure: true,
    likes: ['muskie', 'gar', 'payara', 'piranha', 'wahoo', 'pike', 'peacock', 'dorado', 'gummyshark'],
    blurb: 'Three hooks in one, for fish that slash and dash.' },
  { id: 'popper', name: 'Popper', price: 380, lvl: 7, power: 8.6, hold: .6, window: .45, stealth: .3, where: 'top', size: [12, 80], lure: true,
    likes: ['bass', 'peacock', 'gt', 'rooster', 'jack', 'snook', 'mahi', 'arowana', 'cayellow', 'yellowfin', 'rking'],
    blurb: 'Goes bloop! across the top. Big fish come up and smash it.' },
  { id: 'circle', name: 'Circle Hook', price: 600, lvl: 8, power: 10, hold: .95, window: .9, stealth: .55, where: 'mid', size: [18, 330],
    likes: ['tarpon', 'grouper', 'giantbass', 'arapaima', 'blacktip', 'lemonshark', 'bonnethead', 'sevengill', 'blueshark', 'mako', 'hammerhead', 'thresher', 'greatwhite', 'porbeagle', 'gshark', 'cobia', 'amberjack', 'napoleon', 'wseabass', 'bluefin', 'opah', 'mola', 'redfish', 'snook'],
    blurb: 'Turns by itself and holds in the corner of the mouth. Kindest to fish.' },
  { id: 'deeplight', name: 'Deep-Drop Light Rig', price: 900, lvl: 9, power: 10, hold: .75, window: .65, stealth: .6, where: 'deep', size: [1, 330], glow: true,
    likes: ['lantern', 'hatchet', 'dragon', 'fangtooth', 'barreleye', 'gulper', 'angler', 'viper', 'blobfish', 'lancet', 'coelacanth', 'glowshark', 'frilled', 'goblin', 'sixgill', 'oarfish', 'swordfish', 'opah', 'aurora',
      'sleeper', 'megamouth', 'bigthresher', 'gulpershark', 'portdog', 'spookfish', 'blackscab', 'frostfish', 'cutlass', 'snakemack', 'kingsalmon', 'dealfish', 'crestfish', 'giantgren', 'hoki', 'roughy', 'alfonsino', 'bluenose', 'oilfish', 'escolar', 'patooth', 'louvar', 'sickle'],
    blurb: 'A heavy weight and a glowing light, for where the sun never shines.' },
  { id: 'skirt', name: 'Skirted Trolling Lure', price: 1600, lvl: 11, power: 10, hold: .7, window: .5, stealth: .35, where: 'top', size: [24, 200], lure: true,
    likes: ['marlin', 'wmarlin', 'sailfish', 'mahi', 'wahoo', 'yellowfin', 'bluefin', 'albacore', 'skipjack', 'kingmack'],
    blurb: 'Looks like a zooming squid. Marlin chase it across the sea.' },
];

const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
export const ROD_BY_ID = byId(RODS), REEL_BY_ID = byId(REELS), LINE_BY_ID = byId(LINES), HOOK_BY_ID = byId(HOOKS);
export const KINDS = { rod: RODS, reel: REELS, line: LINES, hook: HOOKS };

// What a brand new player holds.
export const starter = { rod: 'twig', reel: 'can', line: 'string', hook: 'bobber' };

// Turn any selection (even a broken or old one) into four real items.
export function pick(sel) {
  const s = sel || {};
  return {
    rod: ROD_BY_ID[s.rod] || ROD_BY_ID.twig, reel: REEL_BY_ID[s.reel] || REEL_BY_ID.can,
    line: LINE_BY_ID[s.line] || LINE_BY_ID.string, hook: HOOK_BY_ID[s.hook] || HOOK_BY_ID.bobber,
  };
}
// Does this reel really belong on this rod?
export const matches = (rod, reel) => rod.fits.includes(reel.type);

// ---------- Add it all up ----------
export function tackleStats(sel) {
  const { rod, reel, line, hook } = pick(sel), fit = matches(rod, reel);
  // The weakest part matters most, but the other parts still help a bit.
  const low = Math.min(rod.power, reel.power, line.power), mean = (rod.power + reel.power + line.power) / 3;
  let power = Math.min(low * .62 + mean * .38, low + 1.4);
  if (!fit) power *= .9;
  power = clamp(power, 1, Math.max(1, hook.power + .8));
  // A fly only casts well with a fly rod and a fly line. A fly line is hopeless on anything else.
  const flySet = (rod.id === 'fly' || rod.id === 'tenkara' || rod.id === 'star') && line.fly;
  let cast = rod.cast * reel.cast * (.78 + .24 * line.thin) * (fit ? 1 : .72);
  if (line.fly) cast *= flySet ? 1.25 : .6;
  if (hook.light) cast *= flySet ? 1.1 : .7;
  if (hook.lure || hook.where === 'bottom' || hook.where === 'deep') cast *= 1.06;
  const castMax = Math.round(clamp(cast, 8, 60) * 10) / 10;
  const heavy = clamp((power - 2) / 8, 0, 1);
  const tags = [];
  const tag = (t, on) => { if (on) tags.push(t); };
  tag('wire', line.wire); tag('deep', reel.deep || (rod.good.includes('deep') && reel.cap >= 350)); tag('glow', hook.glow);
  tag('sinks', line.sinks || hook.where === 'bottom' || hook.where === 'deep'); tag('top', hook.where === 'top'); tag('bottom', hook.where === 'bottom');
  tag('lure', hook.lure); tag('circle', hook.id === 'circle'); tag('fly', flySet); tag('sweet', line.sweet || rod.id === 'candycane');
  tag('far', castMax > 42); tag('light', power < 3.2); tag('heavy', power > 7.5); tag('misfit', !fit);
  for (const g of rod.good) if (!tags.includes(g)) tags.push(g);
  return {
    power: Math.round(power * 10) / 10,
    castMax,
    reelSpeed: Math.round(reel.speed * (fit ? 1 : .85) * 100) / 100,
    dragMax: Math.round(Math.min(reel.drag, line.lb * .75, rod.power * 9)),
    lineLb: line.lb,
    lineCap: Math.round(reel.cap * (.55 + .55 * line.thin)),
    stretch: round2(clamp(line.stretch * .62 + rod.give * .38, 0, 1)),
    stealth: round2(clamp((1 - line.show) * .42 + hook.stealth * .33 + (1 - heavy) * .25 + (line.sweet ? .12 : 0), 0, 1)),
    abrasion: line.tough,
    sensitivity: round2(clamp(rod.feel * .42 + (1 - line.stretch) * .23 + hook.window * .35, 0, 1)),
    hookHold: round2(clamp(hook.hold * .72 + rod.give * .16 + reel.smooth * .12, 0, 1)),
    smooth: reel.smooth,
    tags,
  };
}
const round2 = (v) => Math.round(v * 100) / 100;

// ---------- Which fish suits which tackle? ----------
// These fish have teeth that cut ordinary line.
export const TOOTHY = new Set(['pike', 'muskie', 'gar', 'barracuda', 'kingmack', 'wahoo', 'payara', 'piranha', 'dorado', 'blacktip', 'lemonshark',
  'bonnethead', 'sevengill', 'porbeagle', 'gshark', 'glowshark', 'goblin', 'sixgill', 'frilled', 'blueshark', 'hammerhead', 'thresher', 'mako', 'greatwhite',
  'wolffish', 'moray', 'gummyshark', 'lancet', 'viper', 'sleeper', 'prickly', 'bigthresher', 'gulpershark', 'portdog', 'sandtiger', 'sharp7', 'falsecat', 'frostfish', 'cutlass', 'blackscab', 'snakemack', 'oilfish', 'escolar', 'monkfish']);
const JUMPY = new Set(['tarpon', 'mahi', 'sailfish', 'marlin', 'wmarlin', 'ladyfish', 'mako', 'dorado', 'salmon', 'coho', 'trout', 'smallmouth', 'bass', 'arowana', 'payara', 'thresher', 'muskie', 'snook']);
const SHY = new Set(['bonefish', 'permit', 'carp', 'brown', 'mullet', 'opaleye', 'trout', 'cutthroat', 'grayling', 'yellowtail', 'snapper', 'sheepshead']);
const ROCKY = new Set(['grouper', 'nassau', 'moray', 'cabezon', 'lingcod', 'rockfish', 'sheephead', 'giantbass', 'napoleon', 'gt', 'amberjack', 'wolffish', 'trigger', 'cayellow', 'snook', 'wreckfish', 'hapuku', 'warsaw', 'snowygroup', 'tilefish', 'cowcod', 'shortraker', 'tusk', 'pinkling', 'kingklip']);
const CLEAR = new Set(['river', 'reef', 'flats', 'frosty']);

// How strong must the tackle be for this fish? The fish list says; if it does not, guess from the size.
function needs(sp) { return sp.power || clamp((sp.max || 12) / 14, 1, 10); }

// How well does a set of tackle suit a fish? Gives { score: 0..1, tip: 'one short helpful line' }.
// The tip talks about whatever is most wrong, or cheers you on if nothing is.
export function suits(sel, sp) {
  const it = pick(sel), st = tackleStats(sel), size = ((sp.min || 8) + (sp.max || 16)) / 2, need = needs(sp);
  let score = .9 + (special(it, st, sp, size) ? .1 : 0), worst = 1, tip = '';
  const judge = (k, words) => { score *= k; if (k < worst - .001) { worst = k; tip = words; } };
  const name = sp.name || 'fish';
  if (st.power < need) judge(clamp(1 - (need - st.power) * .3, .05, .95), `Too light for a ${name}. Try a stronger ${weakest(it)}.`);
  if (st.power > need + 2.5 && sp.spot !== 'trench') judge(clamp(1 - (st.power - need - 2.5) * .11, .3, 1), `That is heavy gear for a ${name}. Lighter tackle gets more bites.`);
  if (TOOTHY.has(sp.id) && !it.line.wire) judge(.55, 'Sharp teeth! A wire leader stops it biting the line.');
  if (it.line.wire && !TOOTHY.has(sp.id)) judge(size < 24 ? .62 : .85, 'It has no cutting teeth, so softer line would fool it better.');
  if (sp.spot === 'trench' && !st.tags.includes('deep')) judge(.5, 'It is a very long way down. A deep-drop reel would help.');
  if (sp.spot === 'trench' && !it.hook.glow) judge(.6, 'It is pitch dark down there. A glowing light rig gets noticed.');
  if (it.hook.where === 'deep' && sp.spot !== 'trench' && !it.hook.likes.includes(sp.id)) judge(.55, 'That light rig is for the deep sea. Try a different hook here.');
  if (size < it.hook.size[0] || size > it.hook.size[1]) judge(.45, size < it.hook.size[0] ? 'That hook is too big for its mouth.' : 'That hook is too small for such a big mouth.');
  else if (!it.hook.likes.includes(sp.id)) { const h = favouriteHook(sp); judge(.82, h ? `A ${h.name} would tempt it more.` : 'Another hook may tempt it more.'); }
  if (it.line.show > .5 && CLEAR.has(sp.spot) && !it.line.wire) judge(SHY.has(sp.id) ? .6 : .8, 'The water is clear and it can see your line. Try fluorocarbon.');
  if (SHY.has(sp.id) && st.stealth < .6) judge(.8, 'This one is shy. Use thin clear line and a small hook.');
  if (JUMPY.has(sp.id) && st.stretch < .35) judge(.85, 'It jumps a lot! Stretchy line or a bendy rod helps it stay on.');
  if (ROCKY.has(sp.id) && st.abrasion < .5) judge(.82, 'It dives for the rocks. Tougher line will not fray.');
  if (st.lineCap < clamp(size * 2.2, 20, 260)) judge(.8, 'It can run a long way. A reel that holds more line would help.');
  if (!matches(it.rod, it.reel)) judge(.72, `A ${it.reel.name} does not really belong on a ${it.rod.name}.`);
  if (it.hook.light && !st.tags.includes('fly')) judge(.8, 'A fly is too light to throw without a fly rod and fly line.');
  if (it.line.sinks && it.hook.where === 'top') judge(.8, 'Sinking line pulls your bait under. Use a rig that fishes deeper.');
  if (sp.magic && !st.tags.includes('sweet')) judge(.92, 'Candy fish love sweet things. Try liquorice line!');
  if (sp.spot === 'frosty' && it.rod.good.includes('ice') && need <= 3) score = Math.min(1, score * 1.12);
  score = round2(clamp(score, .02, 1));
  if (!tip) tip = `Perfect tackle for a ${name}!`;
  return { score, tip };
}
// Is some part of this set made for just this kind of fishing?
const WEEDY = new Set(['bass', 'pike', 'muskie', 'bowfin', 'gar', 'peacock', 'snook', 'arowana']);
function special(it, st, sp, size) {
  const job = { small: sp.max <= 14, still: sp.spot === 'dock', river: sp.spot === 'river', ice: sp.spot === 'frosty', flats: sp.spot === 'flats', shy: SHY.has(sp.id), jumpers: JUMPY.has(sp.id),
    weeds: WEEDY.has(sp.id), lures: !!it.hook.lure, deep: sp.spot === 'trench' || size > 70, bottom: it.hook.where === 'bottom', giants: size > 80, far: sp.spot === 'ocean' || sp.spot === 'flats', top: it.hook.where === 'top' && size > 20, magic: !!sp.magic };
  return it.rod.good.some((g) => job[g]);
}
function weakest(it) { const l = [[it.rod.power, 'rod'], [it.reel.power, 'reel'], [it.line.power, 'line']].sort((a, b) => a[0] - b[0]); return l[0][1]; }
export function favouriteHook(sp) {
  const s = ((sp.min || 8) + (sp.max || 16)) / 2;
  return HOOKS.find((h) => h.likes.includes(sp.id) && s >= h.size[0] && s <= h.size[1]) || HOOKS.find((h) => h.likes.includes(sp.id)) || null;
}

// The best set for a fish out of the things you own. owned = { rods, reels, lines, hooks } (lists of ids).
// Leave owned out to search the whole shop.
export function bestFor(sp, owned) {
  const have = (list, ids, first) => { const l = ids ? list.filter((x) => ids.includes(x.id)) : list; return l.length ? l : [first]; };
  const o = owned || {}, A = have(RODS, o.rods, RODS[0]), B = have(REELS, o.reels, REELS[0]), C = have(LINES, o.lines, LINES[0]), D = have(HOOKS, o.hooks, HOOKS[0]);
  let best = null, top = -1;
  const sel = { rod: '', reel: '', line: '', hook: '' };
  // When two sets suit the fish equally well, take the nicer one to use.
  let rank = -1;
  const look = () => { const s = suits(sel, sp).score, st = tackleStats(sel), r = s + (st.sensitivity + st.hookHold + st.stealth + st.smooth + st.castMax / 60 + st.reelSpeed / 2) * .03; if (r > rank) { rank = r; top = s; best = { ...sel }; } };
  // Hooks first with middling gear, then every rod, reel and line with the three likeliest hooks.
  const hooks = D.map((h) => { const s = ((sp.min || 8) + (sp.max || 16)) / 2; return [h, (h.likes.includes(sp.id) ? 2 : 0) + (s >= h.size[0] && s <= h.size[1] ? 1.5 : 0) + (h.power >= needs(sp) - .8 ? 1 : 0) + (h.glow ? (sp.spot === 'trench' ? 3 : -2) : 0)]; })
    .sort((a, b) => b[1] - a[1]).slice(0, 3);
  for (const [h] of hooks) for (const a of A) for (const b of B) { if (!matches(a, b) && B.length > 1 && A.length > 1 && top > .5) continue; for (const c of C) { sel.rod = a.id; sel.reel = b.id; sel.line = c.id; sel.hook = h.id; look(); } }
  return { ...best, score: top };
}
