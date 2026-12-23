/* Fastest Fish KEEP/EAT guide and 141-fish catalogue adapter (v72).
 * Retention is never a species-wide promise: worldwide profiles say CHECK LOCAL.
 * Destination expansion profiles derive retention from their local field-guide rule record.
 */
(function (root) {
  'use strict';

  const iconConcepts = Object.freeze({
    keep: Object.freeze([
      { id:'fish-over-open-keeper-box', name:'Fish over an open keeper box', score:50 },
      { id:'tail-in-cooler', name:'Tail protruding from a closed cooler', score:46 },
      { id:'fish-in-bucket', name:'Fish in a child’s bucket', score:45 },
      { id:'fish-in-creel', name:'Fish in a woven creel', score:34 },
      { id:'fish-in-keepnet', name:'Fish inside a cylindrical keepnet', score:27 },
      { id:'fish-on-stringer', name:'Fish on a stringer ring', score:31 },
      { id:'fish-on-tray', name:'Fish on a raised-edge retention tray', score:38 },
      { id:'fish-in-brackets', name:'Fish enclosed by closing brackets', score:35 },
      { id:'fish-through-gate', name:'Fish passing through a one-way keeper gate', score:30 },
      { id:'fish-with-tag', name:'Fish attached to a retention tag', score:37 },
    ]),
    eat: Object.freeze([
      { id:'fish-beside-fork', name:'Fish beside a fork', score:50 },
      { id:'fish-on-plate', name:'Whole fish on a plate', score:44 },
      { id:'bitten-fish', name:'Fish with one large bite removed', score:40 },
      { id:'fish-steak', name:'Fish steak cross-section', score:35 },
      { id:'fish-place-setting', name:'Fish plate between fork and knife', score:36 },
      { id:'fish-tail-bowl', name:'Fish tail rising from a bowl', score:39 },
      { id:'fish-under-cloche', name:'Fish under a lifted serving cloche', score:30 },
      { id:'mouth-and-fish', name:'Open mouth approaching a fish', score:31 },
      { id:'fish-with-chopsticks', name:'Fish held by chopsticks', score:32 },
      { id:'fish-over-grill', name:'Fish over a grill grate', score:41 },
    ]),
  });

  const iconWinners = Object.freeze({ keep:'fish-over-open-keeper-box', eat:'fish-beside-fork' });
  const icons = Object.freeze({
    keep: '<svg data-icon="keep" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 7c1.6-2.2 3.8-3.3 6.7-3.3 2.2 0 4 .7 5.2 2l3-1.7-.8 3 .8 3-3-1.7c-1.2 1.3-3 2-5.2 2C6.8 10.3 4.6 9.2 3 7Z" fill="currentColor"/><path d="M4 13h16v7H4zM3.5 13h17M4 13v-1.3M20 13v-1.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    eat: '<svg data-icon="eat" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2.5 12c1.5-2.5 3.7-3.8 6.7-3.8 2.1 0 3.8.7 5 2l2.5-1.5-.7 3.3.7 3.3-2.5-1.5c-1.2 1.3-2.9 2-5 2-3 0-5.2-1.3-6.7-3.8Z" fill="currentColor"/><path d="M20 4.5v15M17.4 4.5v4.8M20 4.5v4.8M22.6 4.5v4.8M17.4 9.3c0 1.4.9 2.1 2.6 2.1s2.6-.7 2.6-2.1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  });

  const CHECKED_ON = '2026-08-09';
  function authority(label, url, role, jurisdiction) {
    return Object.freeze({ label, url, role, jurisdiction, checkedOn:CHECKED_ON });
  }
  const sources = Object.freeze({
    localBoundary: authority('Keeping rules depend on exact place, date, size, season and licence', 'https://www.fisheries.noaa.gov/topic/resources-fishing#recreational-fishing', 'retention-boundary', 'worldwide'),
    fdaChild: authority('FDA/EPA Advice about Eating Fish', 'https://www.fda.gov/food/consumers/advice-about-eating-fish', 'child-food-safety', 'United States'),
    fdaHandling: authority('FDA selecting and serving seafood safely', 'https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-fresh-and-frozen-seafood-safely', 'food-handling', 'United States'),
    floridaRules: authority('FWC current saltwater recreational regulations', 'https://myfwc.com/fishing/saltwater/recreational/', 'retention', 'Florida salt water'),
    floridaSharks: authority('FWC current shark harvest rules', 'https://myfwc.com/fishing/saltwater/recreational/sharks/', 'retention', 'Florida salt water'),
    floridaAdvisories: authority('Florida Department of Health live fish-advisory search', 'https://dchpexternalapps.doh.state.fl.us/fishadvisory/', 'food-safety', 'Florida'),
    floridaCiguatera: authority('Florida Department of Health ciguatera guidance', 'https://www.floridahealth.gov/diseases-and-conditions/disease/seafood-poisoning/', 'toxin-safety', 'Florida'),
    noaaHms: authority('NOAA current highly migratory species rules and fishery status', 'https://www.fisheries.noaa.gov/atlantic-highly-migratory-species/atlantic-highly-migratory-species-minimum-sizes-and-bag-limits', 'retention', 'US Atlantic federal waters'),
    dutchInlandRules: authority('Official 2026–2028 VISpas conditions', 'https://a.storyblok.com/f/287388201423845/x/51f9506166/gezamenlijkelijst2026_2028_v2.pdf', 'retention', 'listed Dutch inland waters'),
    dutchSeaRules: authority('RVO recreational fishing in Dutch salt waters', 'https://english.rvo.nl/topics/recreational-fishing-salt-waters', 'retention', 'Dutch salt waters'),
    dutchFreshFood: authority('Voedingscentrum advice on self-caught freshwater fish', 'https://www.voedingscentrum.nl/nl/service/vraag-en-antwoord/veilig-eten-en-e-nummers/kan-ik-veilig-zelfgevangen-vis-eten-.aspx', 'food-safety', 'Netherlands freshwater'),
    dutchSeaFood: authority('Voedingscentrum fish advice', 'https://www.voedingscentrum.nl/encyclopedie/vis.aspx', 'food-safety', 'Netherlands'),
    rivmPfas: authority('RIVM PFAS health guidance', 'https://www.rivm.nl/pfas/vraag-antwoord/efsa', 'contaminant-safety', 'Netherlands'),
  });

  const foodClassMembers = Object.freeze({
    'edible-limited-use': Object.freeze(['Bonefish','Atlantic Tarpon','Crevalle Jack','Wild Oscar','Ladyfish','Blue Runner','Ide','Silver Bream','Roach','Rudd','Round Goby','Ruffe','Corkwing Wrasse','Viviparous Eelpout','Shorthorn Sculpin']),
    'do-not-present-as-food': Object.freeze(['Great White Shark','Whale Shark','Great Hammerhead','Goliath Grouper']),
    'avoid-toxin-risk': Object.freeze(['Ocean Sunfish (Mola mola)']),
    'food-use-unsupported': Object.freeze(['Dwarf Lantern Shark']),
    'edible-food-use': Object.freeze(['Black Marlin','Sailfish','Swordfish','Blue Marlin','Striped Marlin','White Marlin','Wahoo','Yellowfin Tuna','Shortfin Mako Shark','King Mackerel','Narrow-barred Spanish Mackerel','Atlantic Bluefin Tuna','Pacific Bluefin Tuna','Southern Bluefin Tuna','Skipjack Tuna','Blue Shark','Salmon Shark','Bigeye Tuna','Dogtooth Tuna','Albacore','Blackfin Tuna','Little Tunny','Frigate Tuna','Bullet Tuna','Atlantic Bonito','Pacific Bonito','Cobia','Golden Dorado','Cero Mackerel','Giant Trevally','Rainbow Runner','Great Barracuda','Mahi-Mahi','Permit','Porbeagle Shark','Spinner Shark','Thresher Shark','Tiger Shark','Flying Fish','Opah (Moonfish)','Peacock Bass','Smallmouth Bass','Tiger Trout','Black Sea Bass','Scup (Porgy)','Sea Robin','Little Skate','Summer Flounder (Fluke)','Brown Bullhead','Green Sunfish','Common Snook','Red Drum','Spotted Seatrout','Florida Pompano','Tripletail','Sheepshead','Blacktip Shark','Bonnethead Shark','Atlantic Sharpnose Shark','Gray Snapper','Yellowtail Snapper','Mutton Snapper','Lane Snapper','Schoolmaster Snapper','Red Snapper','Cubera Snapper','Hogfish','Black Grouper','Red Grouper','Gag Grouper','Scamp','Yellowfin Grouper','Gray Triggerfish','White Grunt','Jolthead Porgy','Spanish Mackerel','Greater Amberjack','Almaco Jack','African Pompano','Vermilion Snapper','Silk Snapper','Blackfin Snapper','Queen Snapper','Snowy Grouper','Golden Tilefish','Blueline Tilefish','Yellowedge Grouper','Zander','European Perch','Northern Pike','Asp','Common Bream','Tench','Common Carp','Wels Catfish','European Seabass','Atlantic Mackerel','Atlantic Horse Mackerel','Garfish','Whiting','Pouting','Atlantic Cod','Pollack','Saithe','Ling','European Flounder','European Plaice','Common Dab','Common Sole','Turbot','Brill','Tub Gurnard','Grey Gurnard','Lesser Weever','Starry Smooth-hound','Lesser-spotted Dogfish','Thornback Ray','European Conger','Atlantic Herring','Thicklip Grey Mullet']),
  });

  const warningGuidance = Object.freeze({
    'high-mercury-sensitive-groups': Object.freeze({ short:'High mercury', detail:'High-mercury fish: children and pregnancy should not eat it.' }),
    'mercury-check': Object.freeze({ short:'Mercury check', detail:'Mercury varies: check current child and pregnancy advice before eating.' }),
    'ciguatera': Object.freeze({ short:'Ciguatera', detail:'Ciguatera toxin risk: cooking does not destroy it. Check current Florida advice.' }),
    'florida-sensitive-group-mercury-limit': Object.freeze({ short:'Florida mercury limit', detail:'Florida sensitive-group mercury advice applies; check today’s local limits.' }),
    'self-caught-freshwater-contaminants': Object.freeze({ short:'Contaminants / PFAS', detail:'Self-caught freshwater fish can carry contaminants including PFAS. Follow current Dutch advice rather than treating it like shop-bought fish.' }),
    'venomous-spines-adult-handling': Object.freeze({ short:'Venomous spines', detail:'Venomous spines: an adult must handle this fish safely.' }),
    'toxin-risk': Object.freeze({ short:'Toxin risk', detail:'Toxin risk: do not use this fish as food.' }),
    'release-not-food': Object.freeze({ short:'Release, not food', detail:'This fish must or should be released, so it is not a food choice.' }),
  });

  const foodClassByName = new Map();
  Object.entries(foodClassMembers).forEach(([foodClass, names]) => names.forEach(name => {
    if (foodClassByName.has(name)) throw new Error(`Duplicate food-use assignment for ${name}`);
    foodClassByName.set(name, foodClass);
  }));

  const requiredReleaseByDestination = Object.freeze({
    'florida-keys': new Set(['Bonefish','Atlantic Tarpon','Shortfin Mako Shark','Great White Shark','Whale Shark','Great Hammerhead','Tiger Shark']),
    'amsterdam-lakes': new Set(['Common Carp','Wels Catfish']),
    'north-sea-amsterdam': new Set(),
  });
  const specialPermitByDestination = Object.freeze({
    'florida-keys': new Set(['Goliath Grouper']),
    'amsterdam-lakes': new Set(),
    'north-sea-amsterdam': new Set(),
  });
  const fdaChildAvoid = new Set(['Black Marlin','Sailfish','Swordfish','Blue Marlin','Striped Marlin','White Marlin','King Mackerel','Bigeye Tuna']);
  const ciguateraNames = new Set(['King Mackerel','Great Barracuda','Cubera Snapper','Hogfish','Black Grouper','Yellowfin Grouper','Greater Amberjack','Blackfin Snapper']);
  const bluefinNames = new Set(['Atlantic Bluefin Tuna','Pacific Bluefin Tuna','Southern Bluefin Tuna']);
  const floridaMercuryLimitNames = new Set(['Great Barracuda','Crevalle Jack','Little Tunny']);

  const labels = Object.freeze({
    keep: Object.freeze({
      'check-local': { short:'WHERE?', full:'Choose the fishing destination or location before deciding whether this fish may be kept', modifier:'?' },
      'check-rules': { short:'LIMITS', full:'Potentially keepable here — current size, season, bag, licence and exact-zone rules decide today', modifier:'!' },
      'release-required': { short:'NO', full:'Release required in this stated fishing context', modifier:'↩' },
      'release-recommended': { short:'RELEASE', full:'Please release — this is a conservation recommendation, not a universal legal rule', modifier:'↩' },
      'special-permit': { short:'PERMIT', full:'Release unless an adult verifies the exact current permit and live fishery status', modifier:'!' },
    }),
    eat: Object.freeze({
      good: { short:'FOOD', full:'Eaten as food — only if legally kept and current local health advice allows', modifier:'✓' },
      'limit-check': { short:'CHECK', full:'Ask an adult to check child, mercury, toxin and local health advice', modifier:'!' },
      avoid: { short:'NO', full:'Do not eat — child-safety, toxin or unsupported-food warning', modifier:'/' },
      'release-not-food': { short:'NO', full:'Not for dinner — this fish goes back', modifier:'↩' },
    }),
  });

  function cloneSource(source) { return Object.freeze({ ...source }); }

  function retentionFromTarget(fish, target) {
    if (!target) return 'check-local';
    const destination = fish.destination;
    if (requiredReleaseByDestination[destination]?.has(fish.name)) return 'release-required';
    if (specialPermitByDestination[destination]?.has(fish.name)) return 'special-permit';
    if (target.ruleStatus === 'catch-and-release') return 'release-recommended';
    if (target.ruleStatus === 'permit-required') return 'special-permit';
    if (target.ruleStatus === 'check-current-rules') return 'check-rules';
    throw new Error(`Unknown destination ruleStatus for ${target.name}: ${target.ruleStatus}`);
  }

  function foodWarningsFor(fish, keep) {
    const warnings = [];
    if (/shark|dogfish|smooth-hound/i.test(fish.name)) warnings.push('high-mercury-sensitive-groups');
    if (fdaChildAvoid.has(fish.name)) warnings.push('high-mercury-sensitive-groups');
    if (bluefinNames.has(fish.name)) warnings.push('mercury-check');
    if (fish.destination === 'florida-keys' && ciguateraNames.has(fish.name)) warnings.push('ciguatera');
    if (fish.destination === 'florida-keys' && floridaMercuryLimitNames.has(fish.name)) warnings.push('florida-sensitive-group-mercury-limit');
    if (fish.destination === 'amsterdam-lakes') warnings.push('self-caught-freshwater-contaminants');
    if (fish.name === 'Lesser Weever') warnings.push('venomous-spines-adult-handling');
    if (fish.name === 'Ocean Sunfish (Mola mola)') warnings.push('toxin-risk');
    if (['release-required','release-recommended','special-permit'].includes(keep)) warnings.push('release-not-food');
    return Object.freeze([...new Set(warnings)]);
  }

  function sourceSetFor(fish, warnings) {
    const selected = [];
    if (fish.destination === 'florida-keys') {
      selected.push(sources.floridaRules, sources.floridaAdvisories, sources.floridaCiguatera);
      if (/shark/i.test(fish.name)) selected.push(sources.floridaSharks);
      if (/marlin|sailfish|swordfish|tuna|shark/i.test(fish.name)) selected.push(sources.noaaHms);
    } else if (fish.destination === 'amsterdam-lakes') {
      selected.push(sources.dutchInlandRules, sources.dutchFreshFood, sources.rivmPfas);
    } else if (fish.destination === 'north-sea-amsterdam') {
      selected.push(sources.dutchSeaRules, sources.dutchSeaFood);
    } else {
      selected.push(sources.localBoundary, sources.fdaChild);
    }
    if (warnings.some(warning => /mercury/.test(warning)) && !selected.includes(sources.fdaChild)) selected.push(sources.fdaChild);
    if (!selected.includes(sources.fdaHandling)) selected.push(sources.fdaHandling);
    return Object.freeze([...new Set(selected)].map(cloneSource));
  }

  function resolveDisposition(fish, target) {
    if (!fish || !Number.isInteger(fish.rank) || fish.rank < 1 || fish.rank > 141) {
      throw new Error('Disposition requires a ranked fish from 1 to 141');
    }
    const keep = retentionFromTarget(fish, target || fish.destinationTarget);
    const foodClass = foodClassByName.get(fish.name);
    if (!foodClass) throw new Error(`Missing explicit food-use assignment for ${fish.name}`);
    const warnings = foodWarningsFor(fish, keep);
    let eat = 'good';
    if (['release-required','release-recommended','special-permit'].includes(keep)) eat = 'release-not-food';
    else if (['do-not-present-as-food','avoid-toxin-risk'].includes(foodClass) || fdaChildAvoid.has(fish.name) || (/shark/i.test(fish.name) && foodClass !== 'food-use-unsupported') || (fish.destination === 'florida-keys' && fish.name === 'Great Barracuda')) eat = 'avoid';
    else if (foodClass !== 'edible-food-use' || warnings.length) eat = 'limit-check';
    const keepText = labels.keep[keep];
    const eatText = labels.eat[eat];
    return Object.freeze({
      keep, eat, foodClass, warnings,
      keepLabel: keepText.full,
      keepShort: keepText.short,
      keepModifier: keepText.modifier,
      eatLabel: eatText.full,
      eatShort: eatText.short,
      eatModifier: eatText.modifier,
      context: fish.destination || 'worldwide',
      checkedOn: CHECKED_ON,
      sources: sourceSetFor(fish, warnings),
    });
  }

  function categoryFor(fish) {
    if (fish.kitCatch === true) return 'kit';
    if (/shark|dogfish|smooth-hound/i.test(fish.name)) return 'sharks';
    if (/tuna|bonito/i.test(fish.name)) return 'tuna';
    if (/marlin|sailfish|swordfish/i.test(fish.name)) return 'billfish';
    return 'other';
  }

  function findTarget(destinations, fish, destinationSlug) {
    const destination = destinations.find(entry => entry.slug === destinationSlug);
    if (!destination) throw new Error(`Missing destination ${destinationSlug} for ${fish.name}`);
    const target = destination.species.find(entry => entry.id === fish.id && entry.latin === fish.latin);
    if (!target) throw new Error(`Missing destination target ${fish.id} (${fish.name})`);
    const zone = destination.zones.find(entry => entry.id === target.zone);
    if (!zone) throw new Error(`Missing destination zone ${target.zone} for ${fish.name}`);
    return { destination, target, zone };
  }

  function normaliseExpansion(fish, destinationSlug, destinations) {
    const match = findTarget(destinations, fish, destinationSlug);
    const result = {
      ...fish,
      destination: destinationSlug,
      destinationName: match.destination.name,
      destinationTarget: match.target,
      destinationZone: match.zone,
      profileKind: 'destination-stats',
      speedKmh: Math.round(fish.speed * 1.609344 * 10) / 10,
      lengthLabel: `${fish.lengthFt} ft${fish.lengthType ? ` ${fish.lengthType}` : ''}`,
      weightLabel: `${fish.weightLb} lb`,
      heightLabel: fish.heightMeaning || 'estimated maximum body depth',
      category: categoryFor(fish),
      barColor: '#4fc3f7',
      catalogueSection: destinationSlug,
      habitatText: `${match.zone.name} · ${match.zone.water}`,
      funFact: match.target.fact,
      lookFor: match.target.fact,
    };
    result.disposition = resolveDisposition(result, match.target);
    return result;
  }

  function createCatalogue(canonicalFish, keysFish, amsterdamFish, destinations, rarityEntries) {
    if (canonicalFish.length !== 59 || keysFish.length !== 40 || amsterdamFish.length !== 42) {
      throw new Error(`Catalogue inputs must be 59 + 40 + 42; got ${canonicalFish.length} + ${keysFish.length} + ${amsterdamFish.length}`);
    }
    if (!Array.isArray(rarityEntries) || rarityEntries.length !== 141) {
      throw new Error(`Rarity ledger must contain 141 entries; got ${rarityEntries?.length || 0}`);
    }
    const rarityByRank = new Map(rarityEntries.map(entry => [entry.rank, entry]));
    if (rarityByRank.size !== 141 || rarityEntries.some((entry, index) => entry.rank !== index + 1)) {
      throw new Error('Rarity ledger rank closure failed');
    }
    const canonical = canonicalFish.map(fish => {
      const copy = { ...fish, profileKind:'canonical-rich' };
      copy.disposition = resolveDisposition(copy, null);
      return copy;
    });
    const keys = keysFish.map(fish => normaliseExpansion(fish, 'florida-keys', destinations));
    const amsterdam = amsterdamFish.map(fish => normaliseExpansion(fish, fish.destination, destinations));
    const catalogue = [...canonical, ...keys, ...amsterdam].sort((a,b) => a.rank - b.rank);
    if (catalogue.length !== 141 || new Set(catalogue.map(fish => fish.rank)).size !== 141 ||
        new Set(catalogue.map(fish => fish.name)).size !== 141 ||
        catalogue.some((fish, index) => fish.rank !== index + 1)) {
      throw new Error('Catalogue identity closure failed');
    }
    const catalogueNames = new Set(catalogue.map(fish => fish.name));
    const staleFoodAssignments = [...foodClassByName.keys()].filter(name => !catalogueNames.has(name));
    const missingFoodAssignments = catalogue.filter(fish => !foodClassByName.has(fish.name)).map(fish => fish.name);
    if (foodClassByName.size !== 141 || staleFoodAssignments.length || missingFoodAssignments.length) {
      throw new Error(`Food-use ledger does not close over the catalogue; stale=${staleFoodAssignments.join('|')} missing=${missingFoodAssignments.join('|')}`);
    }
    const scoredCatalogue = catalogue.map(fish => {
      const rarity = rarityByRank.get(fish.rank);
      if (!rarity || rarity.name !== fish.name || rarity.latin !== fish.latin ||
          !Number.isInteger(rarity.score) || rarity.score < 1 || rarity.score > 10) {
        throw new Error(`Rarity identity or score mismatch at rank ${fish.rank}: ${fish.name}`);
      }
      return Object.freeze({
        ...fish,
        rarity: rarity.score,
        rarityContext: rarity.context,
        rarityRationale: rarity.rationale,
        rarityConfidence: rarity.confidence,
        rarityEvidenceType: rarity.evidenceType,
        raritySources: Object.freeze(rarity.sources.map(source => Object.freeze({ ...source }))),
      });
    });
    return Object.freeze(scoredCatalogue);
  }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  }

  function renderBadge(kind, disposition) {
    const status = disposition[kind];
    const short = disposition[`${kind}Short`];
    const full = disposition[`${kind}Label`];
    const modifier = disposition[`${kind}Modifier`];
    const warningText = kind === 'eat' && disposition.warnings.length
      ? ` Warnings: ${disposition.warnings.map(token => warningGuidance[token]?.short || token).join('; ')}.`
      : '';
    return `<span class="disposition-badge disposition-badge--${kind} disposition-badge--${esc(status)}" aria-label="${kind.toUpperCase()}: ${esc(full + warningText)}"><span class="disposition-badge__icon">${icons[kind]}<b aria-hidden="true">${esc(modifier)}</b></span><span class="disposition-badge__word">${kind.toUpperCase()}</span><strong>${esc(short)}</strong></span>`;
  }

  function renderBadges(fish, options = {}) {
    const disposition = options.disposition || fish?.disposition || resolveDisposition(fish, options.target);
    return `<div class="fish-disposition" role="group" aria-label="Keeping and eating guide">${renderBadge('keep', disposition)}${renderBadge('eat', disposition)}</div>`;
  }

  function renderGuidance(fish, options = {}) {
    const disposition = options.disposition || fish?.disposition || resolveDisposition(fish, options.target);
    const warningItems = disposition.warnings
      .map(token => warningGuidance[token] || { short:token, detail:token })
      .map(item => `<li><strong>${esc(item.short)}:</strong> ${esc(item.detail)}</li>`)
      .join('');
    const handling = ['good','limit-check'].includes(disposition.eat)
      ? '<p class="disposition-handling"><strong>If it is legally kept for food:</strong> keep it cold, avoid cross-contamination, and cook it safely. Current local advisories still apply.</p>'
      : '';
    const sourceLinks = options.sources === false ? '' : `<details class="disposition-sources"><summary>Official guidance</summary><ul>${disposition.sources.map(source =>
      `<li><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.label)}</a> <small>${esc(source.jurisdiction)} · checked ${esc(source.checkedOn)}</small></li>`).join('')}</ul></details>`;
    return `<div class="disposition-guidance">${warningItems ? `<ul class="disposition-warnings">${warningItems}</ul>` : ''}${handling}${sourceLinks}</div>`;
  }

  function renderLegend() {
    return '<div class="disposition-legend"><strong>Kit’s two questions</strong><span>Keeper box = may I keep it?</span><span>Fish + fork = is it food?</span><small>WHERE? means choose a fishing location first. LIMITS means it may be keepable there, but current size, season, bag, licence and zone rules decide. RELEASE and PERMIT mean the fish goes back unless the stated rule allows otherwise.</small></div>';
  }

  root.FastestFishGuide = Object.freeze({
    iconConcepts, iconWinners, icons, sources, labels, warningGuidance,
    createCatalogue, resolveDisposition, renderBadges, renderGuidance, renderLegend,
  });
})(globalThis);
