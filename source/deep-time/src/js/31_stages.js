// ---------- stages (data): one open biome per period ----------
// Distances inside hf/zf are in "ref" units (about one player body length for that period).
// hf(x,z) -> ground height; zf(x,z) -> 0 (safe shallows / nursery side) .. 1 (far, deep, dangerous).
const nz2 = (x, z, f, seed, oct) => fbm(x * f + 100, z * f + 100, seed, oct || 3) - 0.5;
const STAGES = [];
STAGES.push({
  id: 'cambrian', name: 'Cambrian shallows', period: 'Cambrian', ma: 515, era: 0, mode: 'sea', ref: 0.06, R: 78, gens: 2,
  blurb: 'A warm, shallow sea. Life has only just learned to move, to see and to bite.',
  zf: (x, z) => sat(0.5 + z / 120 + nz2(x, z, 0.012, 3) * 0.5),
  hf: (x, z) => -sat(0.5 + z / 120 + nz2(x, z, 0.012, 3) * 0.5) * 9 + nz2(x, z, 0.035, 5) * 3.2 + nz2(x, z, 0.14, 9, 2) * 0.5,
  zones: ['Sunlit shallows', 'Sponge gardens', 'Deeper mud'],
  pal: { fog: [0.2, 0.55, 0.58], fogDeep: [0.05, 0.22, 0.32], deep: [0.72, 0.94, 0.97], haze: 0.5, hazeDeep: 0.95, depthFog: 0.1, scatter: 0.35, scatterDeep: 0.8, sun: [1.0, 0.95, 0.84], sunI: 3.1, sunDeep: 1.2, sky: [0.45, 0.72, 0.78], ground: [0.3, 0.33, 0.28], ambI: 0.9, envI: 0.5, sat: 1.12,
    terA: [0.86, 0.78, 0.6], terB: [0.7, 0.62, 0.47], terC: [0.3, 0.42, 0.2], patch: 0.52, patchStr: 0.85, terRough: 0.85, nmap: 'nSand', nRep: 0.36, nScale: 0.75,
    caust: 1.25, caustDeep: 0.35, caustScale: 0.085, rim: [0.55, 0.75, 0.8], tint: [0.97, 1.01, 1.0], exposure: 1.0, bloom: 0.35, mote: [0.85, 0.95, 0.9] },
  props: [
    { type: 'stromatolite', n: 46, zone: [0, 0.45], sc: [1.6, 3.6], solid: 0.8 },
    { type: 'rock', n: 60, zone: [0, 1], sc: [0.7, 2.6], solid: 0.75 },
    { type: 'sponge', n: 110, zone: [0.3, 0.8], sc: [1.2, 2.8], solid: 0.3 },
    { type: 'algae', n: 260, zone: [0, 0.6], sc: [0.7, 1.5] },
    { type: 'pebbles', n: 260, zone: [0, 1], sc: [0.4, 1.0] },
  ],
  food: { scrap: 30, algae: 16 },
  spawns: [
    { sp: 'marrella', n: 9, zone: [0, 0.75] }, { sp: 'trilobite', n: 6, zone: [0.1, 1] }, { sp: 'hallucigenia', n: 4, zone: [0.2, 0.8] }, { sp: 'wiwaxia', n: 3, zone: [0.1, 0.7] },
    { sp: 'haikouichthys', n: 6, zone: [0, 0.6] }, { sp: 'jellyfish', n: 4, zone: [0.2, 1] }, { sp: 'opabinia', n: 2, zone: [0.35, 1] }, { sp: 'ottoia', n: 3, zone: [0.55, 1] }, { sp: 'anomalocaris', n: 1, zone: [0.55, 1], max: 1 },
  ],
  nursery: [0, -52], nurseryName: 'a hollow among the algal mats',
  events: [null, 'bloom'],
});
