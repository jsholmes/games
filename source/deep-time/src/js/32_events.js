// ---------- environment events (data): gentle, always forecast one generation ahead ----------
// mods: foodMul, spawn {speciesId: multiplier}, waterDrop (ref units), dryMul, hazards: [{type, n, r:[min,max] ref units, zone:[a,b]}]
const EVENTS = {
  bloom: { title: 'Plankton bloom', text: 'Calm, warm water. Scraps and algae will be more plentiful than usual, and grazers will gather.', mods: { foodMul: 1.35 } },
};
