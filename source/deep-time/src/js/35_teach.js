// ---------- teaching data: forecast predictions, what each stage lost, and which real animal a body resembles ----------
// predict.a lists the right answer first; the order shown is shuffled.
for (const k in EVENTS) EVENTS[k].id = k;
const PREDICT = {
  bloom: { a: ['A large body with a big appetite', 'A small, thrifty body', 'A heavily armoured body'], why: 'When food is no limit, size pays: a big body turns plenty into health and bite, and its extra need is easily met.' },
  cooling: { a: ['A small, thrifty body that needs little food', 'A large body with a big appetite', 'A fast, hungry metabolism'], why: 'With a third less to eat, every extra mouthful a body needs is harder to find. Small and slow-burning wins lean times.' },
  scorpions: { a: ['Armour or spines', 'Bigger eyes alone', 'A bigger appetite'], why: 'More hunters means more bites. Armour blunts each one, and spines make a hunter let go.' },
  reefbloom: { a: ['A fast swimmer with jaws', 'A slow, armoured grazer', 'A scrap-gatherer without jaws'], why: 'The extra food is shoals of quick little fish. Only speed and a mouth that can seize will catch them.' },
  deadwater: { a: ['One that can gulp air', 'A faster swimmer', 'A more heavily armoured one'], why: 'Gills take oxygen from water, and this water has none. A lung takes air from the surface instead, and the dead patches hold food nothing else can reach.' },
  neap: { a: ['Sturdier legs for quick crossings', 'A bigger tail fin', 'Thicker armour'], why: 'With the pools shrunk there is more dry mud to cross, and skin dries faster. A quicker walk means less time drying.' },
  fire: { a: ['One that swims well and keeps near water', 'A slow, heavy land-dweller', 'One with the biggest jaws'], why: 'Fire burns on land only. An animal at home in the pools can sit out the flames, then feed on what they drive into the open.' },
  oxygen: { a: ['A quick hunter of insects on land', 'A scrap-gatherer in the pools', 'A slow, armoured one'], why: 'The feast is on land: insects and millipedes in the litter. A fast walker with a good bite makes the most of it.' },
  drying: { a: ['Waterproof skin', 'A bigger tail fin', 'A larger body'], why: 'With ponds low and far apart, the danger is drying out. Skin that holds water in removes that danger altogether.' },
  collapse: { a: ['A shelled egg and waterproof skin', 'Stronger swimming', 'A larger body'], why: 'When standing water fails, an animal that neither dries out nor needs a pond to breed in is the one that carries on.' },
  ordovician: { a: ['A head with eyes', 'A longer body alone', 'A bigger appetite'], why: 'The Ordovician sea is full of hunters. Seeing them first is worth more than anything else a small animal can have.' },
  silurian: { a: ['Jaws', 'More armour alone', 'A smaller body'], why: 'On the reef, the food is other animals. Jaws turn a gatherer into a hunter.' },
  devonian: { a: ['Jaws and a bony frame', 'A soft, jawless body', 'A slow metabolism'], why: 'In the Age of Fishes nearly everything bites. Bone adds health and bite, and opens the way to a lung.' },
  estuary: { a: ['One that can gulp air', 'One with the biggest tail fin', 'One with the thickest armour'], why: 'Warm, shallow river water holds little oxygen. Air-breathers thrive where gill-breathers gasp.' },
  shore: { a: ['One with limbs and toes', 'One with a bigger tail fin', 'One with bigger gills'], why: 'Between the pools lies open mud. Limbs cross it faster, and a quicker crossing means less drying.' },
  swamp: { a: ['A sturdy walker', 'A pure swimmer', 'A tiny scrap-gatherer'], why: 'The food of the coal swamp crawls through the litter on land. An animal that walks well reaches it.' },
  uplands: { a: ['Waterproof skin and a shelled egg', 'Longer fins', 'A bigger appetite'], why: 'Upland ponds dry out. Only a body that holds its water, and an egg that carries its own, can stay.' },
};
PREDICT.stale = PREDICT.stale2 = PREDICT.deadwater;
const LOST = {
  cambrian: 'Anomalocaris and its kin, the radiodonts, died out, and so did the line of five-eyed Opabinia.',
  ordovician: 'The giant straight-shelled nautiloids died out. Conodont animals lasted until the end of the Triassic, then vanished.',
  silurian: 'Sea scorpions lasted until the great Permian extinction and left no descendants. The armoured jawless fishes were gone by the end of the Devonian.',
  devonian: 'Every placoderm, Dunkleosteus included, died out at the end of the Devonian. The trilobites followed in the Permian.',
  estuary: 'Fishapods like Tiktaalik gave way to their four-legged relatives. Most lobe-finned fishes died out; only lungfishes and coelacanths remain.',
  shore: 'Acanthostega, Ichthyostega and the other earliest four-legged animals were side branches that left no descendants.',
  swamp: 'Arthropleura and the giant griffinflies died out in the Permian, as the coal forests dried and shrank.',
  uplands: 'The scale trees dwindled as the climate dried. Their living relatives are small clubmosses and quillworts.',
};
function resembles(g) {
  const I = g.i, gr = gradeOf(g);
  if (gr === 0) return 'Pikaia'; if (gr === 1) return I.shield ? (I.pairedfins ? 'Hemicyclaspis' : 'Sacabambaspis') : 'Haikouichthys';
  if (gr === 2) return I.shield ? 'Coccosteus' : 'Climatius'; if (gr === 3) return I.lung && I.crushers ? 'Dipterus' : 'Cheirolepis';
  if (gr === 4) return 'Eusthenopteron'; if (gr === 5) return 'Tiktaalik'; if (gr === 6) return g.s.girth >= 5 ? 'Ichthyostega' : 'Acanthostega'; if (gr === 7) return 'Pederpes'; return 'Hylonomus';
}
