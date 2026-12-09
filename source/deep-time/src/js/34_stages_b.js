// ---------- stages, part B: Ordovician sea to the Carboniferous uplands ----------
const poolF = (h, x, z, cx, cz, r, depth) => { const d = hyp(x - cx, z - cz); return d < r ? lerp(h, -depth, smooth(r, r * 0.45, d)) : h; };
const seaZ = (x, z, sd) => sat(0.5 + z / 120 + nz2(x, z, 0.012, sd) * 0.5);
STAGES[0].forecast = STAGES[0].blurb;
STAGES.push({
  id: 'ordovician', name: 'Ordovician seas', period: 'Ordovician', ma: 462, maStep: 8, era: 0, mode: 'sea', ref: 0.14, R: 80, gens: 2,
  blurb: 'Sea lilies sway over shell beds, the first armoured fish grub in the mud, and straight-shelled nautiloids as long as a boat patrol the open water.',
  forecast: 'Fifty million years on. The sea is fuller: schools of conodont animals to chase, armoured fish and trilobites that shrug off weak bites, sea scorpions in the meadows and giant nautiloids over the deep. A head with eyes is close to essential now.',
  zf: (x, z) => seaZ(x, z, 13), hf: (x, z) => -seaZ(x, z, 13) * 10 + nz2(x, z, 0.03, 15) * 3.4 + nz2(x, z, 0.13, 19, 2) * 0.5,
  zones: ['Sea-lily meadows', 'Shell beds', 'Open water'],
  pal: { fog: [0.14, 0.42, 0.56], fogDeep: [0.03, 0.13, 0.3], deep: [0.66, 0.88, 0.98], haze: 0.55, hazeDeep: 1.0, depthFog: 0.11, scatter: 0.38, scatterDeep: 0.85, sun: [0.95, 0.97, 0.92], sunI: 2.5, sunDeep: 1.0, sky: [0.4, 0.62, 0.8], ground: [0.25, 0.3, 0.32], ambI: 0.9, envI: 0.5,
    terA: [0.74, 0.73, 0.66], terB: [0.56, 0.57, 0.54], terC: [0.86, 0.8, 0.66], patch: 0.52, patchStr: 0.75, terRough: 0.85, nmap: 'nSand', nRep: 0.3, nScale: 0.6, caust: 0.7, caustDeep: 0.2, caustScale: 0.075, rim: [0.5, 0.7, 0.85], tint: [0.96, 1.0, 1.03], bloom: 0.35, mote: [0.85, 0.92, 1.0] },
  props: [
    { type: 'crinoid', n: 230, zone: [0, 0.55], sc: [1.3, 2.6], solid: 0.5 }, { type: 'crinoid', n: 60, zone: [0.3, 0.8], sc: [1.4, 2.4], solid: 0.5, col: [0.8, 0.74, 0.5] },
    { type: 'brachiopods', n: 260, zone: [0.2, 0.9], sc: [0.8, 1.6] }, { type: 'horncoral', n: 90, zone: [0.1, 0.7], sc: [0.8, 1.6], solid: 0.6 }, { type: 'bryozoan', n: 120, zone: [0, 0.7], sc: [0.8, 1.6] },
    { type: 'rock', n: 50, zone: [0, 1], sc: [0.8, 3.0], solid: 0.75 }, { type: 'sponge', n: 40, zone: [0.4, 1], sc: [1.2, 2.4], solid: 0.3 }, { type: 'pebbles', n: 160, zone: [0, 1], sc: [0.5, 1.2] },
  ],
  food: { scrap: 24, algae: 10, egg: 5 },
  spawns: [{ sp: 'conodont', n: 10, zone: [0, 0.8] }, { sp: 'flexicalymene', n: 6, zone: [0, 0.9] }, { sp: 'sacabambaspis', n: 5, zone: [0.1, 0.8] }, { sp: 'isotelus', n: 2, zone: [0.3, 1] }, { sp: 'orthoceras', n: 3, zone: [0.3, 1] },
    { sp: 'megalograptus', n: 1, zone: [0.35, 0.9], max: 1 }, { sp: 'endoceras', n: 1, zone: [0.6, 1], max: 1 }, { sp: 'jellyfish', n: 3, zone: [0.3, 1] }],
  nursery: [0, -54], events: [null, 'cooling'],
});
STAGES.push({
  id: 'silurian', name: 'Silurian reef', period: 'Silurian', ma: 428, maStep: 5, era: 0, mode: 'sea', ref: 0.3, R: 80, gens: 2,
  blurb: 'After the ice, warm seas return and corals and sponges raise the first great reefs. Fish with jaws appear among them, and the sea scorpions grow enormous.',
  forecast: 'The ice has melted and reefs are rising. Expect spiny little jawed fish, shield-headed bottom feeders, and sea scorpions of every size, from hand-length Eurypterus to man-sized Pterygotus on the outer slope. Jaws will let you hunt rather than gather.',
  zf: (x, z) => seaZ(x, z, 23), hf: (x, z) => -seaZ(x, z, 23) * 10 + nz2(x, z, 0.03, 25) * 3.6 + nz2(x, z, 0.13, 29, 2) * 0.6,
  zones: ['Back-reef lagoon', 'Reef crest', 'Fore-reef slope'],
  pal: { fog: [0.16, 0.6, 0.62], fogDeep: [0.03, 0.2, 0.36], deep: [0.7, 0.95, 0.96], haze: 0.5, hazeDeep: 1.0, depthFog: 0.1, scatter: 0.35, scatterDeep: 0.85, sun: [1.0, 0.97, 0.88], sunI: 2.9, sunDeep: 1.1, sky: [0.4, 0.75, 0.8], ground: [0.3, 0.34, 0.3], ambI: 0.9, envI: 0.5, sat: 1.14,
    terA: [0.88, 0.83, 0.7], terB: [0.72, 0.68, 0.56], terC: [0.5, 0.5, 0.4], patch: 0.52, patchStr: 0.7, terRough: 0.85, nmap: 'nSand', nRep: 0.3, nScale: 0.6, caust: 1.0, caustDeep: 0.3, caustScale: 0.07, rim: [0.55, 0.78, 0.8], tint: [0.98, 1.01, 1.0], bloom: 0.38 },
  props: [
    { type: 'tabulate', n: 80, zone: [0.2, 0.75], sc: [1.6, 4.2], solid: 0.85 }, { type: 'tabulate', n: 50, zone: [0.3, 0.8], sc: [1.4, 3.2], solid: 0.85, col: [0.72, 0.56, 0.6], col2: [0.5, 0.36, 0.42] },
    { type: 'tabulate', n: 40, zone: [0.1, 0.9], sc: [1.2, 3.0], solid: 0.85, col: [0.6, 0.66, 0.5], col2: [0.42, 0.44, 0.36], smooth: true },
    { type: 'horncoral', n: 150, zone: [0.1, 0.8], sc: [0.8, 1.8], solid: 0.6 }, { type: 'horncoral', n: 80, zone: [0.2, 0.8], sc: [0.8, 1.6], solid: 0.6, col: [0.6, 0.7, 0.5] },
    { type: 'crinoid', n: 110, zone: [0.3, 0.9], sc: [1.2, 2.4], solid: 0.5, col: [0.86, 0.7, 0.36] }, { type: 'bryozoan', n: 120, zone: [0, 0.8], sc: [0.8, 1.8] }, { type: 'algae', n: 160, zone: [0, 0.5], sc: [0.8, 1.6] },
    { type: 'rock', n: 40, zone: [0, 1], sc: [0.8, 2.6], solid: 0.75 }, { type: 'brachiopods', n: 140, zone: [0, 1], sc: [0.7, 1.4] }, { type: 'pebbles', n: 160, zone: [0, 1], sc: [0.5, 1.2] },
  ],
  food: { scrap: 18, algae: 10, egg: 6 },
  spawns: [{ sp: 'loganellia', n: 9, zone: [0, 0.8] }, { sp: 'climatius', n: 8, zone: [0.1, 0.9] }, { sp: 'calymene', n: 5, zone: [0, 0.9] }, { sp: 'hemicyclaspis', n: 5, zone: [0, 0.7] }, { sp: 'eurypterus', n: 3, zone: [0.2, 0.9] },
    { sp: 'orthoceras', n: 2, zone: [0.4, 1] }, { sp: 'pterygotus', n: 1, zone: [0.6, 1], max: 1 }],
  nursery: [0, -54], events: [null, 'scorpions'],
});
STAGES.push({
  id: 'devonian', name: 'Devonian reef', period: 'Devonian', ma: 384, maStep: 4, era: 0, mode: 'sea', ref: 0.5, R: 80, gens: 3,
  blurb: 'The Age of Fishes. Armoured placoderms, early sharks and the first bony fish crowd reefs larger than any before, under the shadow of Dunkleosteus.',
  forecast: 'The Age of Fishes begins. Nearly everything out there now has jaws: armoured placoderms, fast early sharks, and bony fish with scales and a lung of sorts. A bony skeleton, and the lung that comes with it, are the next steps toward the shore.',
  zf: (x, z) => seaZ(x, z, 33), hf: (x, z) => -seaZ(x, z, 33) * 11 + nz2(x, z, 0.028, 35) * 4 + nz2(x, z, 0.13, 39, 2) * 0.6,
  zones: ['Reef flat', 'Reef wall', 'Open basin'],
  pal: { fog: [0.1, 0.42, 0.46], fogDeep: [0.02, 0.12, 0.2], deep: [0.62, 0.9, 0.9], haze: 0.55, hazeDeep: 1.05, depthFog: 0.11, scatter: 0.4, scatterDeep: 0.88, sun: [1.0, 0.97, 0.9], sunI: 2.6, sunDeep: 0.9, sky: [0.36, 0.66, 0.7], ground: [0.26, 0.3, 0.28], ambI: 0.9, envI: 0.5,
    terA: [0.82, 0.78, 0.64], terB: [0.64, 0.62, 0.52], terC: [0.44, 0.47, 0.34], patch: 0.54, patchStr: 0.7, terRough: 0.85, nmap: 'nSand', nRep: 0.3, nScale: 0.6, caust: 0.8, caustDeep: 0.2, caustScale: 0.065, rim: [0.5, 0.74, 0.76], tint: [0.97, 1.01, 1.0], bloom: 0.36 },
  props: [
    { type: 'tabulate', n: 90, zone: [0.15, 0.8], sc: [1.8, 4.6], solid: 0.85, col: [0.76, 0.7, 0.46], col2: [0.52, 0.46, 0.3] }, { type: 'tabulate', n: 60, zone: [0.2, 0.85], sc: [1.4, 3.6], solid: 0.85, col: [0.58, 0.5, 0.62], col2: [0.4, 0.33, 0.44], smooth: true },
    { type: 'horncoral', n: 170, zone: [0.1, 0.85], sc: [0.8, 2.0], solid: 0.6 }, { type: 'crinoid', n: 120, zone: [0.2, 0.9], sc: [1.2, 2.6], solid: 0.5, col: [0.7, 0.4, 0.5] }, { type: 'sponge', n: 90, zone: [0.2, 1], sc: [1.2, 2.8], solid: 0.3 },
    { type: 'bryozoan', n: 100, zone: [0, 0.9], sc: [0.8, 1.8] }, { type: 'algae', n: 150, zone: [0, 0.5], sc: [0.8, 1.6] }, { type: 'rock', n: 50, zone: [0, 1], sc: [0.8, 3.0], solid: 0.75 }, { type: 'brachiopods', n: 120, zone: [0, 1], sc: [0.7, 1.4] }, { type: 'pebbles', n: 140, zone: [0, 1], sc: [0.5, 1.2] },
  ],
  food: { scrap: 16, algae: 8, egg: 6 },
  spawns: [{ sp: 'cheirolepis', n: 9, zone: [0, 0.9] }, { sp: 'ammonoid', n: 6, zone: [0.2, 1] }, { sp: 'bothriolepis', n: 5, zone: [0, 0.7] }, { sp: 'climatius', n: 6, zone: [0, 0.6] }, { sp: 'coccosteus', n: 3, zone: [0.25, 0.9] },
    { sp: 'cladoselache', n: 1, zone: [0.45, 1], max: 1 }, { sp: 'dunkleosteus', n: 1, zone: [0.6, 1], max: 1 }],
  nursery: [0, -54], events: [null, 'reefbloom', 'deadwater'],
});
STAGES.push({
  id: 'estuary', name: 'Devonian estuary', period: 'Late Devonian', ma: 375, maStep: 2, era: 0, mode: 'surface', ref: 0.6, R: 80, gens: 2,
  blurb: 'Where a river meets the sea the water is warm, shallow and often stale. Giant lobe-finned fish own the channel. Beyond the mud bar lies a quiet pool that no fish can reach.',
  forecast: 'Your lineage is moving into a river mouth. The water is shallow, weedy and short of oxygen, and a three-metre Hyneria hunts the deep channel. To leave the water you will need a lung, lobed fins, and a neck and wrists. Time will wait here until you have them.',
  zf: (x, z) => sat((z + 22) / 72 + nz2(x, z, 0.02, 43) * 0.3),
  hf: (x, z) => { const n = nz2(x, z, 0.03, 45) * 2, n2 = nz2(x, z, 0.11, 46, 2); let h;
    if (z > -30) h = -0.3 - 1.5 * sat((z + 30) / 34) - 5.5 * Math.pow(sat((z - 8) / 55), 1.5) + n * 0.55 * sat((z + 30) / 10) + n2 * 0.3; else h = 0.3 + 0.03 * (-30 - z) + n * 0.25 + n2 * 0.15;
    h = lerp(h, 0.45 + n2 * 0.15, smooth(3, 0.5, Math.abs(z + 32.5)) * 0.85); h = poolF(h, x, z, 0, -45, 10, 1.5); return lerp(h, 1.2 + n * 0.3, smooth(60, 74, Math.abs(x))); },
  zones: ['Weedy shallows', 'Sand bars', 'Deep channel'], tideAmp: 0.05,
  pal: { fog: [0.78, 0.82, 0.8], haze: 0.16, deep: [0.1, 0.2, 0.15], murk: 0.42, sun: [1.0, 0.95, 0.85], sunI: 3.6, sky: [0.6, 0.72, 0.8], skyRefl: [0.66, 0.78, 0.86], ground: [0.32, 0.3, 0.22], ambI: 0.85, envI: 0.6,
    terA: [0.68, 0.58, 0.4], terB: [0.54, 0.46, 0.33], terC: [0.38, 0.44, 0.24], patch: 0.55, patchStr: 0.55, wetBand: 0.55, terRough: 0.82, nmap: 'nMud', nRep: 0.22, nScale: 0.9, caust: 0.9, caustScale: 0.085, rim: [0.6, 0.66, 0.6], tint: [1.0, 1.0, 0.98], bloom: 0.3, mote: [1, 1, 0.9], sunDir: [0.45, 1, 0.3] },
  props: [
    { type: 'straps', n: 200, zone: [0, 0.7], sc: [0.6, 1.3], wet: 0.5, col: [0.26, 0.36, 0.16] }, { type: 'algae', n: 160, zone: [0, 1], sc: [0.7, 1.4], wet: 0.4 }, { type: 'rock', n: 70, zone: [0, 1], sc: [0.7, 2.4], solid: 0.75 },
    { type: 'log', n: 22, zone: [0, 0.6], sc: [0.8, 1.4], shore: 1.2, solid: 0.6 }, { type: 'pebbles', n: 200, zone: [0, 1], sc: [0.5, 1.2] },
    { type: 'lowplant', n: 260, zone: [0, 1], sc: [0.8, 1.7], land: 0.3 }, { type: 'fern', n: 110, zone: [0, 1], sc: [1.0, 2.0], land: 0.6, col: [0.24, 0.44, 0.16], fronds: 7 }, { type: 'trunk', n: 34, zone: [0, 1], sc: [1.0, 1.6], land: 0.8, solid: 0.9, col: [0.36, 0.3, 0.22] },
  ],
  food: { scrap: 16, algae: 10, egg: 6, grub: 8 },
  spawns: [{ sp: 'cheirolepis', n: 8, zone: [0, 0.8] }, { sp: 'dipterus', n: 5, zone: [0, 0.6] }, { sp: 'bothriolepis', n: 4, zone: [0, 0.7] }, { sp: 'eusthenopteron', n: 2, zone: [0.3, 1] }, { sp: 'tiktaalik', n: 1, zone: [0, 0.35], max: 1 },
    { sp: 'hyneria', n: 1, zone: [0.6, 1], max: 1 }, { sp: 'millipede', n: 5, zone: [0, 1] }],
  nursery: [0, -10], goal: [0, -45], goalReq: ['lung', 'lobefins', 'wrists'], goalName: 'quiet pool', events: ['stale', 'stale2'],
});
STAGES.push({
  id: 'shore', name: 'Devonian shore', period: 'Late Devonian', ma: 365, maStep: 3, era: 1, mode: 'surface', ref: 0.7, R: 78, gens: 2,
  blurb: 'Tidal mudflats under the first forests. Millipedes and scorpions already own the land. Your kind still needs water to keep its skin wet and its eggs alive.',
  forecast: 'Beyond the bar: tide pools and open mud. Nothing on land hunts you yet, and the ground crawls with slow food, but your skin dries fast and your eggs must stay in water. Real limbs with toes come next. In the river channel, Hyneria is still waiting.',
  zf: (x, z) => sat(hyp(x, z) / 70),
  hf: (x, z) => { const n = nz2(x, z, 0.035, 51) * 2, n2 = nz2(x, z, 0.12, 52, 2); let h = 0.42 + n * 0.5 + n2 * 0.22; const p = nz2(x, z, 0.06, 53); if (p < -0.13) h = lerp(h, -0.9, smooth(-0.13, -0.3, p));
    h = poolF(h, x, z, 0, 0, 10, 1.5); h = poolF(h, x, z, -34, -18, 8, 1.3); h = poolF(h, x, z, 30, -28, 9, 1.4); h = poolF(h, x, z, 26, 22, 7, 1.2); h = poolF(h, x, z, -30, 28, 8, 1.3);
    if (z > 44) h = lerp(h, -0.5 - 4 * sat((z - 48) / 26), smooth(44, 52, z)); if (z < -50) h = lerp(h, 1.4 + n * 0.4, smooth(-50, -62, z)); return h; },
  zones: ['Home pool', 'Mudflats', 'Far shore'], tideAmp: 0.07,
  pal: { fog: [0.84, 0.8, 0.72], haze: 0.2, deep: [0.12, 0.2, 0.16], murk: 0.55, sun: [1.0, 0.92, 0.78], sunI: 3.8, sky: [0.62, 0.72, 0.8], skyRefl: [0.72, 0.8, 0.86], ground: [0.36, 0.32, 0.24], ambI: 0.8, envI: 0.6,
    terA: [0.62, 0.52, 0.38], terB: [0.5, 0.42, 0.31], terC: [0.4, 0.44, 0.26], patch: 0.56, patchStr: 0.5, wetBand: 0.6, terRough: 0.8, nmap: 'nMud', nRep: 0.22, nScale: 1.0, caust: 0.8, caustScale: 0.09, rim: [0.66, 0.66, 0.6], tint: [1.02, 1.0, 0.96], bloom: 0.3, mote: [1, 0.96, 0.85], sunDir: [0.55, 1, 0.3] },
  props: [
    { type: 'rock', n: 80, zone: [0, 1], sc: [0.6, 2.4], solid: 0.75 }, { type: 'pebbles', n: 240, zone: [0, 1], sc: [0.5, 1.2] }, { type: 'log', n: 26, zone: [0, 1], sc: [0.8, 1.5], land: 0.1, solid: 0.6 },
    { type: 'lowplant', n: 420, zone: [0, 1], sc: [0.8, 1.8], land: 0.25 }, { type: 'fern', n: 150, zone: [0.3, 1], sc: [1.0, 2.2], land: 0.5, col: [0.24, 0.44, 0.16], fronds: 7 }, { type: 'trunk', n: 46, zone: [0.5, 1], sc: [1.0, 1.7], land: 0.7, solid: 0.9, col: [0.36, 0.3, 0.22] },
    { type: 'straps', n: 140, zone: [0, 1], sc: [0.6, 1.2], wet: 0.5, col: [0.26, 0.36, 0.16] }, { type: 'litter', n: 200, zone: [0.3, 1], sc: [0.8, 1.6], land: 0.3 },
  ],
  food: { scrap: 8, egg: 6, grub: 16 },
  spawns: [{ sp: 'millipede', n: 8, zone: [0, 1] }, { sp: 'trigonotarbid', n: 6, zone: [0, 1] }, { sp: 'scorpion', n: 3, zone: [0.25, 1] }, { sp: 'cheirolepis', n: 5, zone: [0, 1] }, { sp: 'acanthostega', n: 3, zone: [0.2, 1] },
    { sp: 'ichthyostega', n: 1, zone: [0.3, 0.9], max: 1 }, { sp: 'hyneria', n: 1, zone: [0.6, 1], max: 1 }],
  nursery: [0, 0], events: [null, 'neap'],
});
STAGES.push({
  id: 'swamp', name: 'Coal swamp', period: 'Carboniferous', ma: 318, maStep: 4, era: 1, mode: 'surface', ref: 0.75, R: 80, gens: 3,
  blurb: 'Scale trees thirty metres tall stand in black water. The air is thick with oxygen, and the insects and millipedes have grown to match.',
  forecast: 'Forty million years on, forests cover the lowlands. Giant insects and millipedes mean plenty to eat on land, but also Pulmonoscorpius on the ground, Meganeura overhead and crocodile-sized amphibians in the pools. A sturdy spine and ribs will carry you properly on land.',
  zf: (x, z) => sat(hyp(x, z) / 72),
  hf: (x, z) => { const n = nz2(x, z, 0.028, 61, 3) * 2, n2 = nz2(x, z, 0.1, 62, 2); let h = clamp((n + 0.07) * 3.2 + n2 * 0.4, -2.2, 2.0); return poolF(h, x, z, 0, 0, 10, 1.6); },
  zones: ['Home pool', 'Flooded forest', 'Deep swamp'], tideAmp: 0.02,
  pal: { fog: [0.62, 0.7, 0.58], haze: 0.24, deep: [0.06, 0.075, 0.04], murk: 0.6, sun: [1.0, 0.96, 0.8], sunI: 4.4, sky: [0.62, 0.7, 0.62], skyRefl: [0.42, 0.52, 0.44], ground: [0.32, 0.3, 0.2], ambI: 0.9, envI: 0.6, dapple: 0.36, dappleScale: 0.03,
    terA: [0.5, 0.4, 0.27], terB: [0.38, 0.3, 0.21], terC: [0.36, 0.44, 0.2], patch: 0.56, patchStr: 0.62, wetBand: 0.45, terRough: 0.85, nmap: 'nMud', nRep: 0.24, nScale: 1.1, caust: 0.25, caustScale: 0.09, rim: [0.5, 0.6, 0.45], tint: [1.0, 1.01, 0.96], bloom: 0.4, exposure: 1.1, mote: [0.95, 1, 0.8], sunDir: [0.4, 1, 0.35], sat: 1.12 },
  props: [
    { type: 'trunk', n: 110, zone: [0, 1], sc: [1.0, 1.9], land: 0.15, solid: 0.9 }, { type: 'stump', n: 30, zone: [0, 1], sc: [0.8, 1.3], land: 0.2, solid: 0.9 }, { type: 'log', n: 46, zone: [0, 1], sc: [0.9, 1.7], solid: 0.6 },
    { type: 'fern', n: 420, zone: [0, 1], sc: [1.0, 2.4], land: 0.25 }, { type: 'fern', n: 160, zone: [0, 1], sc: [1.6, 3.0], land: 0.4, col: [0.16, 0.36, 0.14], fronds: 10, seed: 43 }, { type: 'horsetail', n: 200, zone: [0, 1], sc: [0.8, 1.8], shore: 0.6 },
    { type: 'litter', n: 360, zone: [0, 1], sc: [0.8, 1.8], land: 0.2 }, { type: 'straps', n: 120, zone: [0, 1], sc: [0.8, 1.4], wet: 0.4, col: [0.16, 0.3, 0.12] }, { type: 'rock', n: 30, zone: [0, 1], sc: [0.6, 1.8], solid: 0.75 },
  ],
  food: { egg: 6, grub: 18, scrap: 5 },
  spawns: [{ sp: 'roachoid', n: 10, zone: [0, 1] }, { sp: 'bigmillipede', n: 6, zone: [0, 1] }, { sp: 'elonichthys', n: 6, zone: [0, 1] }, { sp: 'pederpes', n: 2, zone: [0.2, 1] }, { sp: 'pulmonoscorpius', n: 2, zone: [0.3, 1] },
    { sp: 'meganeura', n: 2, zone: [0.2, 1] }, { sp: 'arthropleura', n: 1, zone: [0.25, 1], max: 1 }, { sp: 'crassigyrinus', n: 1, zone: [0.3, 1], max: 1 }, { sp: 'proterogyrinus', n: 1, zone: [0.5, 1], max: 1 }],
  nursery: [0, 0], events: [null, 'fire', 'oxygen'],
});
STAGES.push({
  id: 'uplands', name: 'Carboniferous uplands', period: 'Late Carboniferous', ma: 310, maStep: 2, era: 1, mode: 'surface', ref: 0.6, R: 78, gens: 2, final: true,
  blurb: 'Higher, drier ground. Ponds come and go with the seasons, and hollow stumps of dead scale trees make dry shelters, far from any water.',
  forecast: 'The climate is drying and the lowland swamps are breaking up. On the uplands, water is scarce and seasonal. Whatever can keep its skin from drying and lay an egg that holds its own water will inherit this ground. Time will wait here until your lineage can.',
  zf: (x, z) => sat(hyp(x, z - 8) / 70),
  hf: (x, z) => { const n = nz2(x, z, 0.03, 71, 3) * 2, n2 = nz2(x, z, 0.11, 72, 2); let h = Math.max(1.0 + n * 1.6 + n2 * 0.3, 0.3 + n2 * 0.12);
    h = poolF(h, x, z, 0, 8, 9, 2.8); h = poolF(h, x, z, -38, -20, 7, 1.3); h = poolF(h, x, z, 36, 30, 7, 1.2); h = poolF(h, x, z, 34, -34, 6, 1.0); const d = hyp(x - 16, z + 40); return d < 9 ? lerp(h, 1.3, smooth(9, 5, d)) : h; },
  zones: ['Home pond', 'Open woodland', 'Dry ridges'], tideAmp: 0.015,
  pal: { fog: [0.84, 0.78, 0.66], haze: 0.22, deep: [0.08, 0.1, 0.05], murk: 0.8, sun: [1.0, 0.92, 0.76], sunI: 4.0, sky: [0.62, 0.72, 0.8], skyRefl: [0.7, 0.78, 0.84], ground: [0.38, 0.3, 0.2], ambI: 0.75, envI: 0.55, dapple: 0.32, dappleScale: 0.026,
    terA: [0.66, 0.52, 0.34], terB: [0.54, 0.41, 0.28], terC: [0.44, 0.44, 0.22], patch: 0.55, patchStr: 0.6, wetBand: 0.4, terRough: 0.88, nmap: 'nMud', nRep: 0.24, nScale: 1.2, caust: 0.3, caustScale: 0.09, rim: [0.66, 0.6, 0.5], tint: [1.03, 1.0, 0.95], bloom: 0.34, mote: [1, 0.95, 0.8], sunDir: [0.6, 1, 0.3] },
  props: [
    { type: 'trunk', n: 60, zone: [0, 1], sc: [0.9, 1.6], land: 0.3, solid: 0.9, col: [0.4, 0.33, 0.24] }, { type: 'stump', n: 40, zone: [0, 1], sc: [0.8, 1.3], land: 0.3, solid: 0.9 }, { type: 'log', n: 40, zone: [0, 1], sc: [0.9, 1.6], land: 0.2, solid: 0.6 },
    { type: 'fern', n: 300, zone: [0, 1], sc: [1.0, 2.2], land: 0.3, col: [0.3, 0.44, 0.16] }, { type: 'straps', n: 200, zone: [0, 1], sc: [0.45, 0.95], land: 0.4, col: [0.3, 0.38, 0.2], seed: 77 }, { type: 'horsetail', n: 70, zone: [0, 1], sc: [0.8, 1.6], shore: 0.5 },
    { type: 'litter', n: 420, zone: [0, 1], sc: [0.8, 1.8], land: 0.2 }, { type: 'rock', n: 90, zone: [0, 1], sc: [0.6, 2.4], solid: 0.75 }, { type: 'pebbles', n: 200, zone: [0, 1], sc: [0.5, 1.2] },
  ],
  food: { egg: 3, grub: 18 },
  spawns: [{ sp: 'roachoid', n: 10, zone: [0, 1] }, { sp: 'bigmillipede', n: 6, zone: [0, 1] }, { sp: 'hylonomus', n: 5, zone: [0.1, 1] }, { sp: 'elonichthys', n: 3, zone: [0, 1] }, { sp: 'pulmonoscorpius', n: 2, zone: [0.3, 1] },
    { sp: 'meganeura', n: 1, zone: [0.3, 1] }, { sp: 'arthropleura', n: 1, zone: [0.3, 1], max: 1 }, { sp: 'eryops', n: 1, zone: [0, 0.6], max: 1 }],
  nursery: [0, 8], goal: [16, -40], goalReq: ['amnion'], goalName: 'hollow stump', events: ['drying', 'collapse'],
});
Object.assign(EVENTS, {
  cooling: { title: 'Seas cooling and falling', short: 'Food is thin this generation.', warn: true, text: 'Ice is building over the southern pole. As the sea drains off the shelves the shallows shrink and food thins out. A lean generation: thrifty bodies will cope best, and big appetites will struggle.', mods: { foodMul: 0.7, spawn: { conodont: 0.7, flexicalymene: 0.8 } } },
  scorpions: { title: 'Sea scorpions gather', short: 'More sea scorpions in the lagoon.', warn: true, text: 'Sea scorpions are massing in the lagoon to moult and mate. Expect more hunters in the shallows: armour, spines or speed will each help. Shoals of small fish follow them in, so there is more to eat as well.', mods: { spawn: { eurypterus: 1.8, loganellia: 1.3 } } },
  reefbloom: { title: 'The reef in bloom', short: 'Plenty of small fish on the reef.', text: 'A calm, rich season. Shoals of small fish crowd the reef flat. Good hunting for anything quick enough to catch them.', mods: { foodMul: 1.2, spawn: { cheirolepis: 1.5 } } },
  deadwater: { title: 'Dead water rising', short: 'Dark patches hold no oxygen. Morsels lie in them for anyone who can gulp air.', warn: true, text: 'Oxygen-poor water is welling up over the deeper reef. In the dark patches gill-breathers choke and must turn back. An animal that can gulp air could feed in there undisturbed on what the dead water has killed.', mods: { hazards: [{ type: 'dead', n: 5, r: [8, 12], zone: [0.35, 1] }] } },
  stale: { title: 'Stale water in the channel', short: 'Dark patches hold no oxygen.', warn: true, text: 'Rotting weed has used up the oxygen in the deeper pools of the estuary. Fish avoid those patches. A lung turns them into a private larder.', mods: { hazards: [{ type: 'dead', n: 4, r: [8, 11], zone: [0.3, 1] }] } },
  stale2: { title: 'A long, hot season', short: 'Stale patches are spreading.', warn: true, text: 'The river is low and warm and the stale patches are spreading across the shallows. Air-breathers barely notice.', mods: { hazards: [{ type: 'dead', n: 6, r: [8, 12], zone: [0.15, 1] }], foodMul: 0.9 } },
  neap: { title: 'Low tides', short: 'Pools are shrinking; you dry out faster.', warn: true, text: 'A run of low tides. The pools shrink and the mud bakes hard between them, so skin dries faster away from water. Sturdier legs shorten the crossings.', mods: { waterDrop: 0.35, dryMul: 1.25 } },
  fire: { title: 'Wildfire season', short: 'Burning patches on land. Water is safe.', warn: true, text: 'With so much oxygen in the air, lightning sets even damp forest alight. Burning patches will scorch anything that lingers on them: water is the safe place to be. Fire also drives insects into the open.', mods: { hazards: [{ type: 'fire', n: 6, r: [6, 9], zone: [0.15, 1] }], spawn: { roachoid: 1.4 } } },
  oxygen: { title: 'Oxygen at its peak', short: 'Insects everywhere, and griffinflies overhead.', text: 'The air has never been richer. Insects and millipedes swarm through the litter, and the griffinflies that hunt them are everywhere. Stay near cover or water when a shadow passes.', mods: { spawn: { roachoid: 1.5, bigmillipede: 1.4, meganeura: 1.6 } } },
  drying: { title: 'The dry season', short: 'Ponds are low; you dry out faster.', warn: true, text: 'Months without rain. The ponds are low and the ground between them is dusty, so skin dries faster. Waterproof skin would end that worry for good.', mods: { waterDrop: 0.5, dryMul: 1.3 } },
  collapse: { title: 'The rainforest breaks up', short: 'Water is scarce; the forest is in fragments.', warn: true, text: 'The great swamp forests are collapsing into scattered islands of green. Standing water is scarce. An egg with its own shell, laid in a dry hollow stump, would free your lineage from the ponds altogether.', mods: { waterDrop: 0.9, dryMul: 1.5 } },
});
EVENTS.bloom.short = 'More scraps and algae this generation.';
