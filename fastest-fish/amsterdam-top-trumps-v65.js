// Amsterdam-destination Top Trumps expansion — researched 2026-08-08 from live sources.
//
// Maximum length, published weight and reported maximum age are retained in
// metric source units (FishBase claim-bound unless a per-card weight source is
// cited), then converted once for the game. Speed uses a cited measured maximum
// where one was found; otherwise it is a labelled estimated comparison band.
// Body height/width is estimated from the sourced maximum
// length and the cited body form. SL and FL maxima keep their measurement
// basis visibly labelled in the game rather than posing as total length.
const amsterdamTopTrumpsMethodology = Object.freeze({
  researchedOn: '2026-08-08',
  speedBandsMph: [5, 8, 12, 15, 20, 25, 30, 35, 36, 37, 40],
  lengthMeaning: 'Maximum reported length as published (TL, SL or FL), never silently converted.',
  heightMeaning: 'Estimated maximum trunk depth excluding fins; flatfish and ray cards use body/disc width and say so.',
  lifespanMeaning: 'Source-reported maximum ages with per-card citations, unlike the provisional Keys lifespans.',
});

function __amsterdamFreeze(value) {
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) __amsterdamFreeze(value[key]);
    Object.freeze(value);
  }
  return value;
}

const amsterdamTopTrumpFish = [
  {
    "id": "zander",
    "rank": 100,
    "name": "Zander",
    "latin": "Sander lucioperca",
    "destination": "amsterdam-lakes",
    "zone": "open-lake",
    "maxLengthCm": 100,
    "lengthType": "SL",
    "maxWeightKg": 20.0,
    "lifespan": 17,
    "speed": 15,
    "bodyDepthRatio": 0.17,
    "bodyForm": "elongated pike-like percid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 3.28,
    "weightLb": 44.1,
    "heightIn": 7,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/amsterdam-lakes/zander.jpg",
    "gradient": "linear-gradient(135deg,#0d4f63,#0a2836)",
    "lightBg": false,
    "kitCatch": true,
    "kitCatchDetails": "🎣 Kit caught 1 giant zander — Amsterdam fishing trip, August 18, 2026 — photo-confirmed",
    "catchPhoto": "images/100-zander-kit.jpg",
    "catchDate": "2026-08-18",
    "catchCount": 1,
    "catchCountExact": true,
    "catchLabel": "Kit caught 1!",
    "catchLocation": {
      "atlasX": 919.8,
      "atlasY": 112.7,
      "label": "Amsterdam fishing trip, Netherlands",
      "precision": "Photo-confirmed — approximate Amsterdam outing vicinity",
      "evidence": "A same-day family report and the supplied photo confirm this catch during the Amsterdam fishing trip. The Discord image has no embedded metadata or GPS, so the public marker is deliberately coarse. The personal photograph is published with explicit family approval."
    },
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 100,
        "unit": "cm",
        "measurement": "SL",
        "url": "https://www.fishbase.se/summary/Sander-lucioperca"
      },
      "maxWeightKg": {
        "value": 20.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Sander-lucioperca"
      },
      "lifespan": {
        "value": 17,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Sander-lucioperca"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 15 mph is a labelled game band based on elongated pike-like percid and pairwise placement against the existing deck. Pursuit-ambush percid of open water; faster than perch, without pike's explosive fast-start.",
      "lengthFt": "FishBase maximum 100 cm SL (male/unsexed); the biggest fish exceed this in total length. FishBase publishes standard length for this species; the game visibly labels it SL rather than presenting it as total length.",
      "heightIn": "Estimated as 17% of the sourced maximum length for a elongated pike-like percid; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 17 years.",
      "weightLb": "FishBase maximum published weight 20.0 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Sander-lucioperca"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Zander"
      }
    ]
  },
  {
    "id": "european-perch",
    "rank": 101,
    "name": "European Perch",
    "latin": "Perca fluviatilis",
    "destination": "amsterdam-lakes",
    "zone": "dyke-structure",
    "maxLengthCm": 60,
    "lengthType": "SL",
    "maxWeightKg": 4.8,
    "lifespan": 22,
    "speed": 12,
    "bodyDepthRatio": 0.31,
    "bodyForm": "deep-bodied hump-backed percid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 1.97,
    "weightLb": 10.6,
    "heightIn": 7,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/amsterdam-lakes/european-perch.jpg",
    "gradient": "linear-gradient(135deg,#4a5d23,#1f2b12)",
    "lightBg": false,
    "kitCatch": true,
    "kitCatchDetails": "🎣 Kit caught 1 European perch — Amsterdam fishing trip, August 18, 2026 — photo-confirmed",
    "catchPhoto": "images/101-european-perch-kit.jpg",
    "catchDate": "2026-08-18",
    "catchCount": 1,
    "catchCountExact": true,
    "catchLabel": "Kit caught 1!",
    "catchLocation": {
      "atlasX": 919.8,
      "atlasY": 112.7,
      "label": "Amsterdam fishing trip, Netherlands",
      "precision": "Photo-confirmed — approximate Amsterdam outing vicinity",
      "evidence": "A same-day family report and the supplied photo confirm this catch during the Amsterdam fishing trip. The Discord image has no embedded metadata or GPS, so the public marker is deliberately coarse. The personal photograph is published with explicit family approval."
    },
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 60,
        "unit": "cm",
        "measurement": "SL",
        "url": "https://www.fishbase.se/summary/Perca-fluviatilis"
      },
      "maxWeightKg": {
        "value": 4.8,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Perca-fluviatilis"
      },
      "lifespan": {
        "value": 22,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Perca-fluviatilis"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 12 mph is a labelled game band based on deep-bodied hump-backed percid and pairwise placement against the existing deck. Schooling ambusher making short chases around cover, not a sustained swimmer.",
      "lengthFt": "FishBase maximum 60 cm SL (male/unsexed). FishBase publishes standard length for this species; the game visibly labels it SL rather than presenting it as total length.",
      "heightIn": "Estimated as 31% of the sourced maximum length for a deep-bodied hump-backed percid; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 22 years.",
      "weightLb": "FishBase maximum published weight 4.8 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Perca-fluviatilis"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/European_perch"
      }
    ]
  },
  {
    "id": "northern-pike",
    "rank": 102,
    "name": "Northern Pike",
    "latin": "Esox lucius",
    "destination": "amsterdam-lakes",
    "zone": "sheltered-shallows",
    "maxLengthCm": 150,
    "lengthType": "TL",
    "maxWeightKg": 28.4,
    "lifespan": 30,
    "speed": 25,
    "bodyDepthRatio": 0.14,
    "bodyForm": "torpedo-shaped ambush predator with rear-set fins",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 4.92,
    "weightLb": 62.6,
    "heightIn": 8,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/amsterdam-lakes/northern-pike.jpg",
    "gradient": "linear-gradient(135deg,#1d6a4f,#0c3328)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 150,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Esox-lucius"
      },
      "maxWeightKg": {
        "value": 28.4,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Esox-lucius"
      },
      "lifespan": {
        "value": 30,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Esox-lucius"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 25 mph is a labelled game band based on torpedo-shaped ambush predator with rear-set fins and pairwise placement against the existing deck. Archetypal burst ambusher; rear-set dorsal and anal fins work like a second tail for explosive fast-starts, with little endurance.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 14% of the sourced maximum length for a torpedo-shaped ambush predator with rear-set fins; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 30 years.",
      "weightLb": "FishBase maximum published weight 28.4 kg; IGFA all-tackle record 25 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Esox-lucius"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Northern_pike"
      }
    ]
  },
  {
    "id": "asp",
    "rank": 103,
    "name": "Asp",
    "latin": "Leuciscus aspius",
    "destination": "amsterdam-lakes",
    "zone": "dyke-structure",
    "maxLengthCm": 120,
    "lengthType": "TL",
    "maxWeightKg": 9.0,
    "lifespan": 11,
    "speed": 20,
    "bodyDepthRatio": 0.25,
    "bodyForm": "long predatory cyprinid with a pointed head",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 3.94,
    "weightLb": 19.8,
    "heightIn": 12,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/amsterdam-lakes/asp.jpg",
    "gradient": "linear-gradient(135deg,#4a5d23,#1f2b12)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 120,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Leuciscus-aspius"
      },
      "maxWeightKg": {
        "value": 9.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Leuciscus-aspius"
      },
      "lifespan": {
        "value": 11,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Leuciscus-aspius"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 20 mph is a labelled game band based on long predatory cyprinid with a pointed head and pairwise placement against the existing deck. A genuine open-water surface hunter among cyprinids, famous for slashing strikes into baitfish shoals.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 25% of the sourced maximum length for a long predatory cyprinid with a pointed head; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 11 years.",
      "weightLb": "FishBase maximum published weight 9.0 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Leuciscus-aspius"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Asp_(fish)"
      }
    ]
  },
  {
    "id": "ide",
    "rank": 104,
    "name": "Ide",
    "latin": "Leuciscus idus",
    "destination": "amsterdam-lakes",
    "zone": "dyke-structure",
    "maxLengthCm": 85,
    "lengthType": "SL",
    "maxWeightKg": 4.0,
    "lifespan": 29,
    "speed": 12,
    "bodyDepthRatio": 0.28,
    "bodyForm": "plump sturdily built cyprinid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 2.79,
    "weightLb": 8.8,
    "heightIn": 9,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/amsterdam-lakes/ide.jpg",
    "gradient": "linear-gradient(135deg,#4a5d23,#1f2b12)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 85,
        "unit": "cm",
        "measurement": "SL",
        "url": "https://www.fishbase.se/summary/Leuciscus-idus"
      },
      "maxWeightKg": {
        "value": 4.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Leuciscus-idus"
      },
      "lifespan": {
        "value": 29,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Leuciscus-idus"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 12 mph is a labelled game band based on plump sturdily built cyprinid and pairwise placement against the existing deck. Sturdy mid-water cyprinid cruiser, not a specialist hunter.",
      "lengthFt": "FishBase maximum 85 cm SL (male/unsexed). FishBase publishes standard length for this species; the game visibly labels it SL rather than presenting it as total length.",
      "heightIn": "Estimated as 28% of the sourced maximum length for a plump sturdily built cyprinid; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 29 years.",
      "weightLb": "FishBase maximum published weight 4.0 kg; European rod records reach 5.5 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Leuciscus-idus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Ide_(fish)"
      }
    ]
  },
  {
    "id": "silver-bream",
    "rank": 105,
    "name": "Silver Bream",
    "latin": "Blicca bjoerkna",
    "destination": "amsterdam-lakes",
    "zone": "dyke-structure",
    "maxLengthCm": 45.5,
    "lengthType": "TL",
    "maxWeightKg": 1.5,
    "lifespan": 16,
    "speed": 8,
    "bodyDepthRatio": 0.4,
    "bodyForm": "strongly compressed deep silver bream",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 1.49,
    "weightLb": 3.3,
    "heightIn": 7,
    "estimatedStats": [
      "speed",
      "heightIn",
      "lifespan"
    ],
    "img": "images/destinations/amsterdam-lakes/silver-bream.jpg",
    "gradient": "linear-gradient(135deg,#4a5d23,#1f2b12)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 45.5,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Blicca-bjoerkna"
      },
      "maxWeightKg": {
        "value": 1.5,
        "unit": "kg",
        "url": "https://www.fish-uk.com/uk_rod_caught_fish_records.htm"
      },
      "lifespan": {
        "value": 16,
        "unit": "years",
        "evidenceType": "provisional-game-value",
        "url": null
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on strongly compressed deep silver bream and pairwise placement against the existing deck. Deep flattened shoaling bream built for manoeuvring along margins, not speed.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 40% of the sourced maximum length for a strongly compressed deep silver bream; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Provisional game value from the reviewed literature; visibly estimated, not presented as an exact source-reported maximum age.",
      "weightLb": "FishBase publishes no reliable maximum weight; the UK rod-caught record of about 1.5 kg is used, recorded at reconciliation pending live re-verification."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Blicca-bjoerkna"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Silver_bream"
      },
      {
        "label": "UK rod-caught coarse records",
        "url": "https://www.fish-uk.com/uk_rod_caught_fish_records.htm"
      }
    ]
  },
  {
    "id": "common-bream",
    "rank": 106,
    "name": "Common Bream",
    "latin": "Abramis brama",
    "destination": "amsterdam-lakes",
    "zone": "sheltered-shallows",
    "maxLengthCm": 82,
    "lengthType": "TL",
    "maxWeightKg": 6.0,
    "lifespan": 23,
    "speed": 8,
    "bodyDepthRatio": 0.42,
    "bodyForm": "very deep, strongly compressed bream",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 2.69,
    "weightLb": 13.2,
    "heightIn": 14,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/amsterdam-lakes/common-bream.jpg",
    "gradient": "linear-gradient(135deg,#1d6a4f,#0c3328)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 82,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Abramis-brama"
      },
      "maxWeightKg": {
        "value": 6.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Abramis-brama"
      },
      "lifespan": {
        "value": 23,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Abramis-brama"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on very deep, strongly compressed bream and pairwise placement against the existing deck. Deep flattened bottom-grubbing body built for manoeuvring over silt, not speed.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 42% of the sourced maximum length for a very deep, strongly compressed bream; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 23 years.",
      "weightLb": "FishBase maximum published weight 6.0 kg; records above 9 kg exist."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Abramis-brama"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Common_bream"
      }
    ]
  },
  {
    "id": "roach",
    "rank": 107,
    "name": "Roach",
    "latin": "Rutilus rutilus",
    "destination": "amsterdam-lakes",
    "zone": "sheltered-shallows",
    "maxLengthCm": 50.2,
    "lengthType": "TL",
    "maxWeightKg": 1.8,
    "lifespan": 14,
    "speed": 12,
    "bodyDepthRatio": 0.3,
    "bodyForm": "laterally compressed silver cyprinid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 1.65,
    "weightLb": 4.0,
    "heightIn": 6,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/amsterdam-lakes/roach.jpg",
    "gradient": "linear-gradient(135deg,#1d6a4f,#0c3328)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 50.2,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Rutilus-rutilus"
      },
      "maxWeightKg": {
        "value": 1.8,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Rutilus-rutilus"
      },
      "lifespan": {
        "value": 14,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Rutilus-rutilus"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 12 mph is a labelled game band based on laterally compressed silver cyprinid and pairwise placement against the existing deck. Nimble shoaling cyprinid; quick darts, no sustained speed.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 30% of the sourced maximum length for a laterally compressed silver cyprinid; here height means maximum trunk depth excluding fins, which is not routinely published. FishBase describes body depth 25-35% SL; midpoint used.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 14 years.",
      "weightLb": "FishBase maximum published weight 1.8 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Rutilus-rutilus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Common_roach"
      }
    ]
  },
  {
    "id": "rudd",
    "rank": 108,
    "name": "Rudd",
    "latin": "Scardinius erythrophthalmus",
    "destination": "amsterdam-lakes",
    "zone": "sheltered-shallows",
    "maxLengthCm": 61.7,
    "lengthType": "TL",
    "maxWeightKg": 2.1,
    "lifespan": 19,
    "speed": 12,
    "bodyDepthRatio": 0.3,
    "bodyForm": "deep keel-bellied surface-feeding cyprinid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 2.02,
    "weightLb": 4.6,
    "heightIn": 7,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/amsterdam-lakes/rudd.jpg",
    "gradient": "linear-gradient(135deg,#1d6a4f,#0c3328)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 61.7,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Scardinius-erythrophthalmus"
      },
      "maxWeightKg": {
        "value": 2.1,
        "unit": "kg",
        "url": "https://www.fish-uk.com/uk_rod_caught_fish_records.htm"
      },
      "lifespan": {
        "value": 19,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Scardinius-erythrophthalmus"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 12 mph is a labelled game band based on deep keel-bellied surface-feeding cyprinid and pairwise placement against the existing deck. Shoaling cyprinid comparable to roach; short darts to the surface film.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 30% of the sourced maximum length for a deep keel-bellied surface-feeding cyprinid; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 19 years.",
      "weightLb": "FishBase publishes no maximum weight; UK rod-caught record 2.098 kg (2001) used."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Scardinius-erythrophthalmus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Common_rudd"
      },
      {
        "label": "UK rod-caught coarse records",
        "url": "https://www.fish-uk.com/uk_rod_caught_fish_records.htm"
      }
    ]
  },
  {
    "id": "tench",
    "rank": 109,
    "name": "Tench",
    "latin": "Tinca tinca",
    "destination": "amsterdam-lakes",
    "zone": "sheltered-shallows",
    "maxLengthCm": 70,
    "lengthType": "SL",
    "maxWeightKg": 7.5,
    "lifespan": 20,
    "speed": 8,
    "bodyDepthRatio": 0.32,
    "bodyForm": "thickset slime-coated weed-bed cyprinid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 2.3,
    "weightLb": 16.5,
    "heightIn": 9,
    "estimatedStats": [
      "speed",
      "heightIn",
      "lifespan"
    ],
    "img": "images/destinations/amsterdam-lakes/tench.jpg",
    "gradient": "linear-gradient(135deg,#1d6a4f,#0c3328)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 70,
        "unit": "cm",
        "measurement": "SL",
        "url": "https://www.fishbase.se/summary/Tinca-tinca"
      },
      "maxWeightKg": {
        "value": 7.5,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Tinca-tinca"
      },
      "lifespan": {
        "value": 20,
        "unit": "years",
        "evidenceType": "provisional-game-value",
        "url": null
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on thickset slime-coated weed-bed cyprinid and pairwise placement against the existing deck. Slow, powerful weed-bed forager; short digs rather than sprints.",
      "lengthFt": "FishBase-published maximum of 70 cm (recorded as SL) in the reconciliation ledger; live re-verification was unavailable on 2026-08-08 - re-check the claim-bound URL. FishBase publishes standard length for this species; the game visibly labels it SL rather than presenting it as total length.",
      "heightIn": "Estimated as 32% of the sourced maximum length for a thickset slime-coated weed-bed cyprinid; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Provisional game value from the reviewed literature; visibly estimated, not presented as an exact source-reported maximum age.",
      "weightLb": "FishBase-published maximum weight of 7.5 kg as recorded at reconciliation pending live re-verification."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Tinca-tinca"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Tench"
      }
    ]
  },
  {
    "id": "common-carp",
    "rank": 110,
    "name": "Common Carp",
    "latin": "Cyprinus carpio",
    "destination": "amsterdam-lakes",
    "zone": "sheltered-shallows",
    "maxLengthCm": 120,
    "lengthType": "TL",
    "maxWeightKg": 40.1,
    "lifespan": 38,
    "speed": 12,
    "bodyDepthRatio": 0.33,
    "bodyForm": "robust deep-bodied cyprinid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 3.94,
    "weightLb": 88.4,
    "heightIn": 16,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/amsterdam-lakes/common-carp.jpg",
    "gradient": "linear-gradient(135deg,#1d6a4f,#0c3328)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 120,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Cyprinus-carpio"
      },
      "maxWeightKg": {
        "value": 40.1,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Cyprinus-carpio"
      },
      "lifespan": {
        "value": 38,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Cyprinus-carpio"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 12 mph is a labelled game band based on robust deep-bodied cyprinid and pairwise placement against the existing deck. Powerful but stocky bottom-oriented cyprinid; strong runs, modest top speed.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 33% of the sourced maximum length for a robust deep-bodied cyprinid; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 38 years.",
      "weightLb": "FishBase maximum published weight 40.1 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Cyprinus-carpio"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Common_carp"
      }
    ]
  },
  {
    "id": "wels-catfish",
    "rank": 111,
    "name": "Wels Catfish",
    "latin": "Silurus glanis",
    "destination": "amsterdam-lakes",
    "zone": "open-lake",
    "maxLengthCm": 273,
    "lengthType": "TL",
    "maxWeightKg": 130.0,
    "lifespan": 80,
    "speed": 12,
    "bodyDepthRatio": 0.18,
    "bodyForm": "scaleless tapering giant catfish",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 8.96,
    "weightLb": 286.6,
    "heightIn": 19,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/amsterdam-lakes/wels-catfish.jpg",
    "gradient": "linear-gradient(135deg,#0d4f63,#0a2836)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 273,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Silurus-glanis"
      },
      "maxWeightKg": {
        "value": 130.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Silurus-glanis"
      },
      "lifespan": {
        "value": 80,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Silurus-glanis"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 12 mph is a labelled game band based on scaleless tapering giant catfish and pairwise placement against the existing deck. Ambush predator capable of short powerful lunges only; not a sustained swimmer despite its size.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 18% of the sourced maximum length for a scaleless tapering giant catfish; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 80 years.",
      "weightLb": "FishBase maximum published weight 130 kg; heaviest authenticated specimen 134.97 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Silurus-glanis"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Wels_catfish"
      }
    ]
  },
  {
    "id": "round-goby",
    "rank": 112,
    "name": "Round Goby",
    "latin": "Neogobius melanostomus",
    "destination": "amsterdam-lakes",
    "zone": "dyke-structure",
    "maxLengthCm": 35,
    "lengthType": "TL",
    "maxWeightKg": 0.38,
    "lifespan": 6,
    "speed": 5,
    "bodyDepthRatio": 0.18,
    "bodyForm": "blunt-headed benthic goby",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 1.15,
    "weightLb": 0.8,
    "heightIn": 2,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/amsterdam-lakes/round-goby.jpg",
    "gradient": "linear-gradient(135deg,#4a5d23,#1f2b12)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 35,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Neogobius-melanostomus"
      },
      "maxWeightKg": {
        "value": 0.38,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Neogobius-melanostomus"
      },
      "lifespan": {
        "value": 6,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Neogobius-melanostomus"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 5 mph is a labelled game band based on blunt-headed benthic goby and pairwise placement against the existing deck. Benthic hopper without a swim bladder; moves in short darts along the bottom.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 18% of the sourced maximum length for a blunt-headed benthic goby; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 6 years.",
      "weightLb": "FishBase maximum published weight 381 g."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Neogobius-melanostomus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Round_goby"
      }
    ]
  },
  {
    "id": "ruffe",
    "rank": 113,
    "name": "Ruffe",
    "latin": "Gymnocephalus cernua",
    "destination": "amsterdam-lakes",
    "zone": "open-lake",
    "maxLengthCm": 25,
    "lengthType": "TL",
    "maxWeightKg": 0.4,
    "lifespan": 10,
    "speed": 5,
    "bodyDepthRatio": 0.25,
    "bodyForm": "small spiny perch-like percid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 0.82,
    "weightLb": 0.9,
    "heightIn": 2,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/amsterdam-lakes/ruffe.jpg",
    "gradient": "linear-gradient(135deg,#0d4f63,#0a2836)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 25,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Gymnocephalus-cernua"
      },
      "maxWeightKg": {
        "value": 0.4,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Gymnocephalus-cernua"
      },
      "lifespan": {
        "value": 10,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Gymnocephalus-cernua"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 5 mph is a labelled game band based on small spiny perch-like percid and pairwise placement against the existing deck. Small sluggish benthic percid; short darts along the bottom.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 25% of the sourced maximum length for a small spiny perch-like percid; here height means maximum trunk depth excluding fins, which is not routinely published. FishBase gives body depth 24-27% SL; midpoint used.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 10 years.",
      "weightLb": "FishBase maximum published weight 400 g."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Gymnocephalus-cernua"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Eurasian_ruffe"
      }
    ]
  },
  {
    "id": "european-seabass",
    "rank": 114,
    "name": "European Seabass",
    "latin": "Dicentrarchus labrax",
    "destination": "north-sea-amsterdam",
    "zone": "beach-surf",
    "maxLengthCm": 103,
    "lengthType": "TL",
    "maxWeightKg": 12.0,
    "lifespan": 30,
    "speed": 20,
    "bodyDepthRatio": 0.25,
    "bodyForm": "perch-like fusiform coastal predator",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 3.38,
    "weightLb": 26.5,
    "heightIn": 10,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/european-seabass.jpg",
    "gradient": "linear-gradient(135deg,#8a6d2f,#1d4568)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 103,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Dicentrarchus-labrax"
      },
      "maxWeightKg": {
        "value": 12.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Dicentrarchus-labrax"
      },
      "lifespan": {
        "value": 30,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Dicentrarchus-labrax"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 20 mph is a labelled game band based on perch-like fusiform coastal predator and pairwise placement against the existing deck. Active coastal predator running down baitfish in surf; faster than gadoids, below mackerel class.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 25% of the sourced maximum length for a perch-like fusiform coastal predator; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 30 years.",
      "weightLb": "FishBase maximum published weight 12.0 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Dicentrarchus-labrax"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/European_bass"
      }
    ]
  },
  {
    "id": "atlantic-mackerel",
    "rank": 115,
    "name": "Atlantic Mackerel",
    "latin": "Scomber scombrus",
    "destination": "north-sea-amsterdam",
    "zone": "offshore-wrecks",
    "maxLengthCm": 60,
    "lengthType": "FL",
    "maxWeightKg": 3.4,
    "lifespan": 17,
    "speed": 12.3,
    "bodyDepthRatio": 0.17,
    "bodyForm": "sleek fusiform scombrid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 1.97,
    "weightLb": 7.5,
    "heightIn": 4,
    "estimatedStats": [
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/atlantic-mackerel.jpg",
    "gradient": "linear-gradient(135deg,#123a6b,#0a1f3c)",
    "lightBg": false,
    "speedEstimated": false,
    "fieldSources": {
      "maxLengthCm": {
        "value": 60,
        "unit": "cm",
        "measurement": "FL",
        "url": "https://www.fishbase.se/summary/Scomber-scombrus"
      },
      "maxWeightKg": {
        "value": 3.4,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Scomber-scombrus"
      },
      "lifespan": {
        "value": 17,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Scomber-scombrus"
      },
      "speed": {
        "value": 12.3,
        "unit": "mph",
        "evidenceType": "measured-converted",
        "url": "https://onlinelibrary.wiley.com/doi/abs/10.1111/j.1095-8649.1988.tb05382.x"
      }
    },
    "statNotes": {
      "speed": "Measured highest burst speed: 5.50 m/s in Wardle & He (1988), converted to 12.3 mph.",
      "lengthFt": "FishBase maximum is 60 cm fork length; retained as published rather than converted. The game visibly labels it FL rather than presenting it as total length.",
      "heightIn": "Estimated as 17% of the sourced maximum length for a sleek fusiform scombrid; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 17 years.",
      "weightLb": "FishBase maximum published weight 3.4 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Scomber-scombrus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Atlantic_mackerel"
      },
      {
        "label": "Measured burst-speed study",
        "url": "https://onlinelibrary.wiley.com/doi/abs/10.1111/j.1095-8649.1988.tb05382.x"
      }
    ]
  },
  {
    "id": "atlantic-horse-mackerel",
    "rank": 116,
    "name": "Atlantic Horse Mackerel",
    "latin": "Trachurus trachurus",
    "destination": "north-sea-amsterdam",
    "zone": "pier-harbour",
    "maxLengthCm": 70,
    "lengthType": "TL",
    "maxWeightKg": 2.0,
    "lifespan": 40,
    "speed": 20,
    "bodyDepthRatio": 0.2,
    "bodyForm": "fusiform armoured-line carangid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 2.3,
    "weightLb": 4.4,
    "heightIn": 6,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/atlantic-horse-mackerel.jpg",
    "gradient": "linear-gradient(135deg,#54616e,#212b36)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 70,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Trachurus-trachurus"
      },
      "maxWeightKg": {
        "value": 2.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Trachurus-trachurus"
      },
      "lifespan": {
        "value": 40,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://en.wikipedia.org/wiki/Atlantic_horse_mackerel"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 20 mph is a labelled game band based on fusiform armoured-line carangid and pairwise placement against the existing deck. Schooling carangid, quicker than herring but below blue-runner class and true mackerel.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 20% of the sourced maximum length for a fusiform armoured-line carangid; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: Reported maximum age up to 40 years in the northeast Atlantic (Wikipedia, citing regional ageing work); FishBase's resilience note gives a lower 11-year figure.",
      "weightLb": "FishBase maximum published weight 2.0 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Trachurus-trachurus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Atlantic_horse_mackerel"
      }
    ]
  },
  {
    "id": "garfish",
    "rank": 117,
    "name": "Garfish",
    "latin": "Belone belone",
    "destination": "north-sea-amsterdam",
    "zone": "pier-harbour",
    "maxLengthCm": 104,
    "lengthType": "TL",
    "maxWeightKg": 1.4,
    "lifespan": 8,
    "speed": 25,
    "bodyDepthRatio": 0.05,
    "bodyForm": "needle-like surface pelagic",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 3.41,
    "weightLb": 3.1,
    "heightIn": 2,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/garfish.jpg",
    "gradient": "linear-gradient(135deg,#54616e,#212b36)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 104,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Belone-belone"
      },
      "maxWeightKg": {
        "value": 1.4,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Belone-belone"
      },
      "lifespan": {
        "value": 8,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.cambridge.org/core/journals/journal-of-the-marine-biological-association-of-the-united-kingdom/article/abs/age-growth-and-mortality-of-the-garfish-belone-belone-l-1761-in-the-adriatic-sea/A2BC41D786B5FAAF4C7C4A15C58B3F5C"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 25 mph is a labelled game band based on needle-like surface pelagic and pairwise placement against the existing deck. Fast surface hunter that leaps clear of the water when hooked; needlefish-type burst swimmer in the ladyfish band.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 5% of the sourced maximum length for a needle-like surface pelagic; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: Adriatic otolith-ageing study (JMBA): oldest fish 8+ years; FishBase reports no maximum age.",
      "weightLb": "FishBase maximum published weight 1.4 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Belone-belone"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Garfish"
      }
    ]
  },
  {
    "id": "whiting",
    "rank": 118,
    "name": "Whiting",
    "latin": "Merlangius merlangus",
    "destination": "north-sea-amsterdam",
    "zone": "beach-surf",
    "maxLengthCm": 91.5,
    "lengthType": "TL",
    "maxWeightKg": 3.1,
    "lifespan": 20,
    "speed": 12,
    "bodyDepthRatio": 0.18,
    "bodyForm": "slender gadoid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 3.0,
    "weightLb": 6.8,
    "heightIn": 6,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/whiting.jpg",
    "gradient": "linear-gradient(135deg,#8a6d2f,#1d4568)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 91.5,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Merlangius-merlangus"
      },
      "maxWeightKg": {
        "value": 3.1,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Merlangius-merlangus"
      },
      "lifespan": {
        "value": 20,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Merlangius-merlangus"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 12 mph is a labelled game band based on slender gadoid and pairwise placement against the existing deck. Benthopelagic gadoid cruiser alongside cod, far below pelagic sprinters.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 18% of the sourced maximum length for a slender gadoid; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 20 years.",
      "weightLb": "FishBase maximum published weight 3.1 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Merlangius-merlangus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Merlangius"
      }
    ]
  },
  {
    "id": "pouting",
    "rank": 119,
    "name": "Pouting",
    "latin": "Trisopterus luscus",
    "destination": "north-sea-amsterdam",
    "zone": "pier-harbour",
    "maxLengthCm": 46,
    "lengthType": "TL",
    "maxWeightKg": 2.5,
    "lifespan": 4,
    "speed": 8,
    "bodyDepthRatio": 0.32,
    "bodyForm": "deep-bodied small gadoid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 1.51,
    "weightLb": 5.5,
    "heightIn": 6,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/pouting.jpg",
    "gradient": "linear-gradient(135deg,#54616e,#212b36)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 46,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Trisopterus-luscus"
      },
      "maxWeightKg": {
        "value": 2.5,
        "unit": "kg",
        "url": "https://britishseafishing.co.uk/pouting/"
      },
      "lifespan": {
        "value": 4,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Trisopterus-luscus"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on deep-bodied small gadoid and pairwise placement against the existing deck. Small deep-bodied structure-hugging gadoid; a sluggish schooler below cod and whiting.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 32% of the sourced maximum length for a deep-bodied small gadoid; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 4 years.",
      "weightLb": "FishBase publishes no maximum weight; UK boat rod-caught record about 2.5 kg used."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Trisopterus-luscus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Trisopterus_luscus"
      },
      {
        "label": "British Sea Fishing species guide",
        "url": "https://britishseafishing.co.uk/pouting/"
      }
    ]
  },
  {
    "id": "atlantic-cod",
    "rank": 120,
    "name": "Atlantic Cod",
    "latin": "Gadus morhua",
    "destination": "north-sea-amsterdam",
    "zone": "offshore-wrecks",
    "maxLengthCm": 200,
    "lengthType": "TL",
    "maxWeightKg": 96.0,
    "lifespan": 25,
    "speed": 12,
    "bodyDepthRatio": 0.2,
    "bodyForm": "robust heavy-bodied gadoid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 6.56,
    "weightLb": 211.6,
    "heightIn": 16,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/atlantic-cod.jpg",
    "gradient": "linear-gradient(135deg,#123a6b,#0a1f3c)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 200,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Gadus-morhua"
      },
      "maxWeightKg": {
        "value": 96.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Gadus-morhua"
      },
      "lifespan": {
        "value": 25,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Gadus-morhua"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 12 mph is a labelled game band based on robust heavy-bodied gadoid and pairwise placement against the existing deck. Powerful cruising benthopelagic gadoid, not a sprint predator.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 20% of the sourced maximum length for a robust heavy-bodied gadoid; here height means maximum trunk depth excluding fins, which is not routinely published. FishBase notes body depth about one-fifth of total length.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 25 years.",
      "weightLb": "FishBase maximum published weight 96.0 kg (historical giant)."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Gadus-morhua"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Atlantic_cod"
      }
    ]
  },
  {
    "id": "pollack",
    "rank": 121,
    "name": "Pollack",
    "latin": "Pollachius pollachius",
    "destination": "north-sea-amsterdam",
    "zone": "offshore-wrecks",
    "maxLengthCm": 130,
    "lengthType": "TL",
    "maxWeightKg": 18.1,
    "lifespan": 15,
    "speed": 15,
    "bodyDepthRatio": 0.2,
    "bodyForm": "elongate fusiform gadid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 4.27,
    "weightLb": 39.9,
    "heightIn": 10,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/pollack.jpg",
    "gradient": "linear-gradient(135deg,#123a6b,#0a1f3c)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 130,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Pollachius-pollachius"
      },
      "maxWeightKg": {
        "value": 18.1,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Pollachius-pollachius"
      },
      "lifespan": {
        "value": 15,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://en.wikipedia.org/wiki/Pollachius_pollachius"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 15 mph is a labelled game band based on elongate fusiform gadid and pairwise placement against the existing deck. Active benthopelagic gadid predator; faster than cod around structure, far below scombrids.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 20% of the sourced maximum length for a elongate fusiform gadid; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: Maximum age 15 years per the species literature (Wikipedia); FishBase lists a lower 8-year figure.",
      "weightLb": "FishBase maximum published weight 18.1 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Pollachius-pollachius"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Pollachius_pollachius"
      }
    ]
  },
  {
    "id": "saithe",
    "rank": 122,
    "name": "Saithe",
    "latin": "Pollachius virens",
    "destination": "north-sea-amsterdam",
    "zone": "offshore-wrecks",
    "maxLengthCm": 130,
    "lengthType": "TL",
    "maxWeightKg": 32.0,
    "lifespan": 25,
    "speed": 15,
    "bodyDepthRatio": 0.19,
    "bodyForm": "fast schooling fusiform gadid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 4.27,
    "weightLb": 70.5,
    "heightIn": 10,
    "estimatedStats": [
      "speed",
      "heightIn",
      "lifespan"
    ],
    "img": "images/destinations/north-sea-amsterdam/saithe.jpg",
    "gradient": "linear-gradient(135deg,#123a6b,#0a1f3c)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 130,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Pollachius-virens"
      },
      "maxWeightKg": {
        "value": 32.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Pollachius-virens"
      },
      "lifespan": {
        "value": 25,
        "unit": "years",
        "evidenceType": "provisional-game-value",
        "url": null
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 15 mph is a labelled game band based on fast schooling fusiform gadid and pairwise placement against the existing deck. The most active swimmer of the cod family here; schools hunt in midwater, placed with pollack below seabass.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 19% of the sourced maximum length for a fast schooling fusiform gadid; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Provisional game value from the reviewed literature; visibly estimated, not presented as an exact source-reported maximum age.",
      "weightLb": "FishBase-published maximum weight of 32 kg as recorded at reconciliation pending live re-verification."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Pollachius-virens"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Pollachius_virens"
      }
    ]
  },
  {
    "id": "ling",
    "rank": 123,
    "name": "Ling",
    "latin": "Molva molva",
    "destination": "north-sea-amsterdam",
    "zone": "offshore-wrecks",
    "maxLengthCm": 200,
    "lengthType": "TL",
    "maxWeightKg": 45.0,
    "lifespan": 25,
    "speed": 8,
    "bodyDepthRatio": 0.11,
    "bodyForm": "very elongate eel-like gadoid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 6.56,
    "weightLb": 99.2,
    "heightIn": 9,
    "estimatedStats": [
      "speed",
      "heightIn",
      "lifespan"
    ],
    "img": "images/destinations/north-sea-amsterdam/ling.jpg",
    "gradient": "linear-gradient(135deg,#123a6b,#0a1f3c)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 200,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Molva-molva"
      },
      "maxWeightKg": {
        "value": 45.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Molva-molva"
      },
      "lifespan": {
        "value": 25,
        "unit": "years",
        "evidenceType": "provisional-game-value",
        "url": null
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on very elongate eel-like gadoid and pairwise placement against the existing deck. Sluggish deep-structure ambusher; short powerful lunges only.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 11% of the sourced maximum length for a very elongate eel-like gadoid; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Provisional game value from the reviewed literature; visibly estimated, not presented as an exact source-reported maximum age.",
      "weightLb": "FishBase-published maximum weight of 45 kg as recorded at reconciliation pending live re-verification."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Molva-molva"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Common_ling"
      }
    ]
  },
  {
    "id": "european-flounder",
    "rank": 124,
    "name": "European Flounder",
    "latin": "Platichthys flesus",
    "destination": "north-sea-amsterdam",
    "zone": "beach-surf",
    "maxLengthCm": 60,
    "lengthType": "TL",
    "maxWeightKg": 2.9,
    "lifespan": 15,
    "speed": 5,
    "bodyDepthRatio": 0.45,
    "bodyForm": "oval right-eyed flatfish",
    "heightMeaning": "body width across the disc",
    "lengthFt": 1.97,
    "weightLb": 6.4,
    "heightIn": 11,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/european-flounder.jpg",
    "gradient": "linear-gradient(135deg,#8a6d2f,#1d4568)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 60,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Platichthys-flesus"
      },
      "maxWeightKg": {
        "value": 2.9,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Platichthys-flesus"
      },
      "lifespan": {
        "value": 15,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Platichthys-flesus"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 5 mph is a labelled game band based on oval right-eyed flatfish and pairwise placement against the existing deck. Benthic flatfish that lies buried and moves in short undulating bursts.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 45% of the sourced maximum length for a oval right-eyed flatfish; here height means body width across the disc, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 15 years.",
      "weightLb": "FishBase maximum published weight 2.9 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Platichthys-flesus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/European_flounder"
      }
    ]
  },
  {
    "id": "european-plaice",
    "rank": 125,
    "name": "European Plaice",
    "latin": "Pleuronectes platessa",
    "destination": "north-sea-amsterdam",
    "zone": "offshore-wrecks",
    "maxLengthCm": 100,
    "lengthType": "SL",
    "maxWeightKg": 7.0,
    "lifespan": 50,
    "speed": 5,
    "bodyDepthRatio": 0.45,
    "bodyForm": "oval right-eyed flatfish",
    "heightMeaning": "body width across the disc",
    "lengthFt": 3.28,
    "weightLb": 15.4,
    "heightIn": 18,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/european-plaice.jpg",
    "gradient": "linear-gradient(135deg,#123a6b,#0a1f3c)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 100,
        "unit": "cm",
        "measurement": "SL",
        "url": "https://www.fishbase.se/summary/Pleuronectes-platessa"
      },
      "maxWeightKg": {
        "value": 7.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Pleuronectes-platessa"
      },
      "lifespan": {
        "value": 50,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Pleuronectes-platessa"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 5 mph is a labelled game band based on oval right-eyed flatfish and pairwise placement against the existing deck. Typical slow-cruising pleuronectid that spends most time part-buried on sand.",
      "lengthFt": "FishBase maximum 100 cm SL (male/unsexed); typical fish are far smaller. FishBase publishes standard length for this species; the game visibly labels it SL rather than presenting it as total length.",
      "heightIn": "Estimated as 45% of the sourced maximum length for a oval right-eyed flatfish; here height means body width across the disc, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 50 years.",
      "weightLb": "FishBase maximum published weight 7.0 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Pleuronectes-platessa"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/European_plaice"
      }
    ]
  },
  {
    "id": "common-dab",
    "rank": 126,
    "name": "Common Dab",
    "latin": "Limanda limanda",
    "destination": "north-sea-amsterdam",
    "zone": "pier-harbour",
    "maxLengthCm": 40,
    "lengthType": "SL",
    "maxWeightKg": 1.0,
    "lifespan": 12,
    "speed": 5,
    "bodyDepthRatio": 0.4,
    "bodyForm": "small oval right-eyed flatfish",
    "heightMeaning": "body width across the disc",
    "lengthFt": 1.31,
    "weightLb": 2.2,
    "heightIn": 6,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/common-dab.jpg",
    "gradient": "linear-gradient(135deg,#54616e,#212b36)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 40,
        "unit": "cm",
        "measurement": "SL",
        "url": "https://www.fishbase.se/summary/Limanda-limanda"
      },
      "maxWeightKg": {
        "value": 1.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Limanda-limanda"
      },
      "lifespan": {
        "value": 12,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Limanda-limanda"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 5 mph is a labelled game band based on small oval right-eyed flatfish and pairwise placement against the existing deck. Small sandy-bottom flatfish; the weakest swimmer on these cards.",
      "lengthFt": "FishBase maximum 40 cm SL (male/unsexed). FishBase publishes standard length for this species; the game visibly labels it SL rather than presenting it as total length.",
      "heightIn": "Estimated as 40% of the sourced maximum length for a small oval right-eyed flatfish; here height means body width across the disc, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 12 years.",
      "weightLb": "FishBase maximum published weight 1.0 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Limanda-limanda"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Common_dab"
      }
    ]
  },
  {
    "id": "common-sole",
    "rank": 127,
    "name": "Common Sole",
    "latin": "Solea solea",
    "destination": "north-sea-amsterdam",
    "zone": "beach-surf",
    "maxLengthCm": 70,
    "lengthType": "SL",
    "maxWeightKg": 3.0,
    "lifespan": 26,
    "speed": 5,
    "bodyDepthRatio": 0.4,
    "bodyForm": "tongue-shaped nocturnal flatfish",
    "heightMeaning": "body width across the disc",
    "lengthFt": 2.3,
    "weightLb": 6.6,
    "heightIn": 11,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/common-sole.jpg",
    "gradient": "linear-gradient(135deg,#8a6d2f,#1d4568)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 70,
        "unit": "cm",
        "measurement": "SL",
        "url": "https://www.fishbase.se/summary/Solea-solea"
      },
      "maxWeightKg": {
        "value": 3.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Solea-solea"
      },
      "lifespan": {
        "value": 26,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Solea-solea"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 5 mph is a labelled game band based on tongue-shaped nocturnal flatfish and pairwise placement against the existing deck. Nocturnal burrowing soleid that creeps over the bottom; among the slowest fish in the deck.",
      "lengthFt": "FishBase maximum 70 cm SL (male/unsexed). FishBase publishes standard length for this species; the game visibly labels it SL rather than presenting it as total length.",
      "heightIn": "Estimated as 40% of the sourced maximum length for a tongue-shaped nocturnal flatfish; here height means body width across the disc, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 26 years.",
      "weightLb": "FishBase maximum published weight 3.0 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Solea-solea"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Common_sole"
      }
    ]
  },
  {
    "id": "turbot",
    "rank": 128,
    "name": "Turbot",
    "latin": "Scophthalmus maximus",
    "destination": "north-sea-amsterdam",
    "zone": "offshore-wrecks",
    "maxLengthCm": 100,
    "lengthType": "SL",
    "maxWeightKg": 25.0,
    "lifespan": 25,
    "speed": 8,
    "bodyDepthRatio": 0.55,
    "bodyForm": "nearly circular left-eyed flatfish",
    "heightMeaning": "body width across the disc",
    "lengthFt": 3.28,
    "weightLb": 55.1,
    "heightIn": 22,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/turbot.jpg",
    "gradient": "linear-gradient(135deg,#123a6b,#0a1f3c)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 100,
        "unit": "cm",
        "measurement": "SL",
        "url": "https://www.fishbase.se/summary/Scophthalmus-maximus"
      },
      "maxWeightKg": {
        "value": 25.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Scophthalmus-maximus"
      },
      "lifespan": {
        "value": 25,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Scophthalmus-maximus"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on nearly circular left-eyed flatfish and pairwise placement against the existing deck. Large ambush predator capable of fast short lunges, but still a benthic flatfish.",
      "lengthFt": "FishBase maximum 100 cm SL (male/unsexed). FishBase publishes standard length for this species; the game visibly labels it SL rather than presenting it as total length.",
      "heightIn": "Estimated as 55% of the sourced maximum length for a nearly circular left-eyed flatfish; here height means body width across the disc, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 25 years.",
      "weightLb": "FishBase maximum published weight 25.0 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Scophthalmus-maximus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Turbot"
      }
    ]
  },
  {
    "id": "brill",
    "rank": 129,
    "name": "Brill",
    "latin": "Scophthalmus rhombus",
    "destination": "north-sea-amsterdam",
    "zone": "offshore-wrecks",
    "maxLengthCm": 75,
    "lengthType": "TL",
    "maxWeightKg": 8.0,
    "lifespan": 6,
    "speed": 8,
    "bodyDepthRatio": 0.5,
    "bodyForm": "broad oval left-eyed flatfish",
    "heightMeaning": "body width across the disc",
    "lengthFt": 2.46,
    "weightLb": 17.6,
    "heightIn": 15,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/brill.jpg",
    "gradient": "linear-gradient(135deg,#123a6b,#0a1f3c)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 75,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Scophthalmus-rhombus"
      },
      "maxWeightKg": {
        "value": 8.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Scophthalmus-rhombus"
      },
      "lifespan": {
        "value": 6,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Scophthalmus-rhombus"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on broad oval left-eyed flatfish and pairwise placement against the existing deck. Ambush piscivore striking from the sand like turbot; benthic flatfish otherwise.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 50% of the sourced maximum length for a broad oval left-eyed flatfish; here height means body width across the disc, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 6 years.",
      "weightLb": "FishBase maximum published weight 8.0 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Scophthalmus-rhombus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Brill_(fish)"
      }
    ]
  },
  {
    "id": "tub-gurnard",
    "rank": 130,
    "name": "Tub Gurnard",
    "latin": "Chelidonichthys lucerna",
    "destination": "north-sea-amsterdam",
    "zone": "offshore-wrecks",
    "maxLengthCm": 82.8,
    "lengthType": "TL",
    "maxWeightKg": 6.6,
    "lifespan": 15,
    "speed": 8,
    "bodyDepthRatio": 0.18,
    "bodyForm": "big-headed armoured gurnard",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 2.72,
    "weightLb": 14.6,
    "heightIn": 6,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/tub-gurnard.jpg",
    "gradient": "linear-gradient(135deg,#123a6b,#0a1f3c)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 82.8,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Chelidonichthys-lucerna"
      },
      "maxWeightKg": {
        "value": 6.6,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Chelidonichthys-lucerna"
      },
      "lifespan": {
        "value": 15,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Chelidonichthys-lucerna"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on big-headed armoured gurnard and pairwise placement against the existing deck. Benthic walker on finger-like fin rays; short powered dashes only.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 18% of the sourced maximum length for a big-headed armoured gurnard; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 15 years.",
      "weightLb": "FishBase maximum published weight 6.6 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Chelidonichthys-lucerna"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Tub_gurnard"
      }
    ]
  },
  {
    "id": "grey-gurnard",
    "rank": 131,
    "name": "Grey Gurnard",
    "latin": "Eutrigla gurnardus",
    "destination": "north-sea-amsterdam",
    "zone": "offshore-wrecks",
    "maxLengthCm": 60,
    "lengthType": "TL",
    "maxWeightKg": 0.956,
    "lifespan": 15,
    "speed": 8,
    "bodyDepthRatio": 0.16,
    "bodyForm": "slim armoured gurnard",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 1.97,
    "weightLb": 2.1,
    "heightIn": 4,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/grey-gurnard.jpg",
    "gradient": "linear-gradient(135deg,#123a6b,#0a1f3c)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 60,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Eutrigla-gurnardus"
      },
      "maxWeightKg": {
        "value": 0.956,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Eutrigla-gurnardus"
      },
      "lifespan": {
        "value": 15,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.first-nature.com/fishes/eutrigla-gurnardus.php"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on slim armoured gurnard and pairwise placement against the existing deck. Benthic walker that also darts into midwater after small fish; top of the gurnard band.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 16% of the sourced maximum length for a slim armoured gurnard; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: Species accounts report more than 15 years (First Nature; ICES stock factsheets); the fetched FishBase page states no maximum age.",
      "weightLb": "FishBase maximum published weight 956 g."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Eutrigla-gurnardus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Grey_gurnard"
      },
      {
        "label": "First Nature species account",
        "url": "https://www.first-nature.com/fishes/eutrigla-gurnardus.php"
      }
    ]
  },
  {
    "id": "lesser-weever",
    "rank": 132,
    "name": "Lesser Weever",
    "latin": "Echiichthys vipera",
    "destination": "north-sea-amsterdam",
    "zone": "beach-surf",
    "maxLengthCm": 27.7,
    "lengthType": "TL",
    "maxWeightKg": 0.166,
    "lifespan": 15,
    "speed": 8,
    "bodyDepthRatio": 0.18,
    "bodyForm": "small sand-ambushing weever",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 0.91,
    "weightLb": 0.4,
    "heightIn": 2,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/lesser-weever.jpg",
    "gradient": "linear-gradient(135deg,#8a6d2f,#1d4568)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 27.7,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Echiichthys-vipera"
      },
      "maxWeightKg": {
        "value": 0.166,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Echiichthys-vipera"
      },
      "lifespan": {
        "value": 15,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.cambridge.org/core/journals/journal-of-the-marine-biological-association-of-the-united-kingdom/article/abs/seasonal-and-agerelated-migrations-in-the-unexpectedly-longlived-benthic-fish-the-lesser-weever-echiichthys-vipera-cuvier-1829/A161E958159D39053B67EB876819E648"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on small sand-ambushing weever and pairwise placement against the existing deck. Sand-buried ambush predator that lunges upward at prey; no sustained swimming.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 18% of the sourced maximum length for a small sand-ambushing weever; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: Southern North Sea ageing study (JMBA) found this 'unexpectedly long-lived' fish reaching 15 years.",
      "weightLb": "FishBase maximum published weight 166 g."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Echiichthys-vipera"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Lesser_weever"
      },
      {
        "label": "JMBA ageing study",
        "url": "https://www.cambridge.org/core/journals/journal-of-the-marine-biological-association-of-the-united-kingdom/article/abs/seasonal-and-agerelated-migrations-in-the-unexpectedly-longlived-benthic-fish-the-lesser-weever-echiichthys-vipera-cuvier-1829/A161E958159D39053B67EB876819E648"
      }
    ]
  },
  {
    "id": "starry-smooth-hound",
    "rank": 133,
    "name": "Starry Smooth-hound",
    "latin": "Mustelus asterias",
    "destination": "north-sea-amsterdam",
    "zone": "offshore-wrecks",
    "maxLengthCm": 154,
    "lengthType": "TL",
    "maxWeightKg": 12.757,
    "lifespan": 20,
    "speed": 20,
    "bodyDepthRatio": 0.13,
    "bodyForm": "slender small houndshark",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 5.05,
    "weightLb": 28.1,
    "heightIn": 8,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/starry-smooth-hound.jpg",
    "gradient": "linear-gradient(135deg,#123a6b,#0a1f3c)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 154,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Mustelus-asterias"
      },
      "maxWeightKg": {
        "value": 12.757,
        "unit": "kg",
        "url": "https://anglingtrust.net/wp-content/uploads/2021/07/BRFC_SEA_FISH_LISTINGS_July-2021.pdf"
      },
      "lifespan": {
        "value": 20,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://academic.oup.com/icesjms/article/67/5/931/608786"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 20 mph is a labelled game band based on slender small houndshark and pairwise placement against the existing deck. Lively open-water small shark placed with the blacktip-shark estimate band.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 13% of the sourced maximum length for a slender small houndshark; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: Vertebral ageing in the NE Atlantic estimated female longevity at 20.2 years (Farrell et al. 2010, ICES Journal of Marine Science).",
      "weightLb": "Angling Trust British record for confirmed Starry Smooth-hound: 28 lb 2 oz (12.757 kg)."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Mustelus-asterias"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Starry_smooth-hound"
      },
      {
        "label": "ICES JMS ageing study",
        "url": "https://academic.oup.com/icesjms/article/67/5/931/608786"
      },
      {
        "label": "Maximum-weight record source",
        "url": "https://anglingtrust.net/wp-content/uploads/2021/07/BRFC_SEA_FISH_LISTINGS_July-2021.pdf"
      }
    ]
  },
  {
    "id": "lesser-spotted-dogfish",
    "rank": 134,
    "name": "Lesser-spotted Dogfish",
    "latin": "Scyliorhinus canicula",
    "destination": "north-sea-amsterdam",
    "zone": "offshore-wrecks",
    "maxLengthCm": 100,
    "lengthType": "TL",
    "maxWeightKg": 3.7,
    "lifespan": 14,
    "speed": 8,
    "bodyDepthRatio": 0.12,
    "bodyForm": "very slender small catshark",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 3.28,
    "weightLb": 8.2,
    "heightIn": 5,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/lesser-spotted-dogfish.jpg",
    "gradient": "linear-gradient(135deg,#123a6b,#0a1f3c)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 100,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Scyliorhinus-canicula"
      },
      "maxWeightKg": {
        "value": 3.7,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Scyliorhinus-canicula"
      },
      "lifespan": {
        "value": 14,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://en.wikipedia.org/wiki/Small-spotted_catshark"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on very slender small catshark and pairwise placement against the existing deck. Sluggish nocturnal bottom-dweller; bottom of the small-shark band.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 12% of the sourced maximum length for a very slender small catshark; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: Tag-recapture tracking shows at least 14 years (Wikipedia, citing Swedish data); FishBase reports 12 years.",
      "weightLb": "FishBase maximum published weight 3.7 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Scyliorhinus-canicula"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Small-spotted_catshark"
      }
    ]
  },
  {
    "id": "thornback-ray",
    "rank": 135,
    "name": "Thornback Ray",
    "latin": "Raja clavata",
    "destination": "north-sea-amsterdam",
    "zone": "offshore-wrecks",
    "maxLengthCm": 139,
    "lengthType": "TL",
    "maxWeightKg": 18.0,
    "lifespan": 15,
    "speed": 8,
    "bodyDepthRatio": 0.65,
    "bodyForm": "diamond-shaped thorny skate",
    "heightMeaning": "disc width relative to total length",
    "lengthFt": 4.56,
    "weightLb": 39.7,
    "heightIn": 36,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/thornback-ray.jpg",
    "gradient": "linear-gradient(135deg,#123a6b,#0a1f3c)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 139,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Raja-clavata"
      },
      "maxWeightKg": {
        "value": 18.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Raja-clavata"
      },
      "lifespan": {
        "value": 15,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Raja-clavata"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on diamond-shaped thorny skate and pairwise placement against the existing deck. Undulating benthic flapper, not a fast cruiser.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 65% of the sourced maximum length for a diamond-shaped thorny skate; here height means disc width relative to total length, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 15 years.",
      "weightLb": "FishBase maximum published weight 18.0 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Raja-clavata"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Thornback_ray"
      }
    ]
  },
  {
    "id": "european-conger",
    "rank": 136,
    "name": "European Conger",
    "latin": "Conger conger",
    "destination": "north-sea-amsterdam",
    "zone": "offshore-wrecks",
    "maxLengthCm": 300,
    "lengthType": "TL",
    "maxWeightKg": 110.0,
    "lifespan": 30,
    "speed": 8,
    "bodyDepthRatio": 0.08,
    "bodyForm": "massive scaleless true eel",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 9.84,
    "weightLb": 242.5,
    "heightIn": 9,
    "estimatedStats": [
      "speed",
      "heightIn",
      "lifespan"
    ],
    "img": "images/destinations/north-sea-amsterdam/european-conger.jpg",
    "gradient": "linear-gradient(135deg,#123a6b,#0a1f3c)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 300,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Conger-conger"
      },
      "maxWeightKg": {
        "value": 110.0,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Conger-conger"
      },
      "lifespan": {
        "value": 30,
        "unit": "years",
        "evidenceType": "provisional-game-value",
        "url": null
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on massive scaleless true eel and pairwise placement against the existing deck. Powerful serpentine structure-dweller; strength over speed.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 8% of the sourced maximum length for a massive scaleless true eel; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Provisional game value from the reviewed literature; visibly estimated, not presented as an exact source-reported maximum age.",
      "weightLb": "FishBase-published maximum weight of 110 kg as recorded at reconciliation pending live re-verification."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Conger-conger"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/European_conger"
      }
    ]
  },
  {
    "id": "atlantic-herring",
    "rank": 137,
    "name": "Atlantic Herring",
    "latin": "Clupea harengus",
    "destination": "north-sea-amsterdam",
    "zone": "pier-harbour",
    "maxLengthCm": 45,
    "lengthType": "SL",
    "maxWeightKg": 1.1,
    "lifespan": 25,
    "speed": 8,
    "bodyDepthRatio": 0.2,
    "bodyForm": "slender schooling clupeid",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 1.48,
    "weightLb": 2.4,
    "heightIn": 4,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/atlantic-herring.jpg",
    "gradient": "linear-gradient(135deg,#54616e,#212b36)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 45,
        "unit": "cm",
        "measurement": "SL",
        "url": "https://www.fishbase.se/summary/Clupea-harengus"
      },
      "maxWeightKg": {
        "value": 1.1,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Clupea-harengus"
      },
      "lifespan": {
        "value": 25,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Clupea-harengus"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on slender schooling clupeid and pairwise placement against the existing deck. Fast schooling escape swimmer; conservatively placed below the directly measured Atlantic mackerel and alongside small clupeids.",
      "lengthFt": "FishBase maximum 45 cm SL (male/unsexed). FishBase publishes standard length for this species; the game visibly labels it SL rather than presenting it as total length.",
      "heightIn": "Estimated as 20% of the sourced maximum length for a slender schooling clupeid; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 25 years.",
      "weightLb": "FishBase maximum published weight 1.1 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Clupea-harengus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Atlantic_herring"
      }
    ]
  },
  {
    "id": "thicklip-grey-mullet",
    "rank": 138,
    "name": "Thicklip Grey Mullet",
    "latin": "Chelon labrosus",
    "destination": "north-sea-amsterdam",
    "zone": "pier-harbour",
    "maxLengthCm": 75,
    "lengthType": "SL",
    "maxWeightKg": 4.5,
    "lifespan": 25,
    "speed": 15,
    "bodyDepthRatio": 0.22,
    "bodyForm": "torpedo-shaped grey mullet",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 2.46,
    "weightLb": 9.9,
    "heightIn": 6,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/thicklip-grey-mullet.jpg",
    "gradient": "linear-gradient(135deg,#54616e,#212b36)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 75,
        "unit": "cm",
        "measurement": "SL",
        "url": "https://www.fishbase.se/summary/Chelon-labrosus"
      },
      "maxWeightKg": {
        "value": 4.5,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Chelon-labrosus"
      },
      "lifespan": {
        "value": 25,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Chelon-labrosus"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 15 mph is a labelled game band based on torpedo-shaped grey mullet and pairwise placement against the existing deck. Strong cruising coastal schooler, quick when spooked, not a pelagic sprinter.",
      "lengthFt": "FishBase maximum 75 cm SL (male/unsexed). FishBase publishes standard length for this species; the game visibly labels it SL rather than presenting it as total length.",
      "heightIn": "Estimated as 22% of the sourced maximum length for a torpedo-shaped grey mullet; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 25 years.",
      "weightLb": "FishBase maximum published weight 4.5 kg."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Chelon-labrosus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Thicklip_grey_mullet"
      }
    ]
  },
  {
    "id": "corkwing-wrasse",
    "rank": 139,
    "name": "Corkwing Wrasse",
    "latin": "Symphodus melops",
    "destination": "north-sea-amsterdam",
    "zone": "pier-harbour",
    "maxLengthCm": 28,
    "lengthType": "SL",
    "maxWeightKg": 0.36,
    "lifespan": 9,
    "speed": 8,
    "bodyDepthRatio": 0.32,
    "bodyForm": "deep-bodied small wrasse",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 0.92,
    "weightLb": 0.8,
    "heightIn": 4,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/corkwing-wrasse.jpg",
    "gradient": "linear-gradient(135deg,#54616e,#212b36)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 28,
        "unit": "cm",
        "measurement": "SL",
        "url": "https://www.fishbase.se/summary/Symphodus-melops"
      },
      "maxWeightKg": {
        "value": 0.36,
        "unit": "kg",
        "url": "https://anglingtrust.net/wp-content/uploads/2025/06/BRFC_SEA_FISH_LISTINGS_June-23-2025-1.pdf"
      },
      "lifespan": {
        "value": 9,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Symphodus-melops"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on deep-bodied small wrasse and pairwise placement against the existing deck. Small pectoral-sculling reef dweller that manoeuvres rather than sprints.",
      "lengthFt": "FishBase maximum 28 cm SL (male/unsexed). FishBase publishes standard length for this species; the game visibly labels it SL rather than presenting it as total length.",
      "heightIn": "Estimated as 32% of the sourced maximum length for a deep-bodied small wrasse; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 9 years.",
      "weightLb": "FishBase publishes no maximum weight; British rod-caught record 360 g (BRFC list, 2025) used."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Symphodus-melops"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Corkwing_wrasse"
      },
      {
        "label": "BRFC sea records list (2025)",
        "url": "https://anglingtrust.net/wp-content/uploads/2025/06/BRFC_SEA_FISH_LISTINGS_June-23-2025-1.pdf"
      }
    ]
  },
  {
    "id": "viviparous-eelpout",
    "rank": 140,
    "name": "Viviparous Eelpout",
    "latin": "Zoarces viviparus",
    "destination": "north-sea-amsterdam",
    "zone": "pier-harbour",
    "maxLengthCm": 52,
    "lengthType": "TL",
    "maxWeightKg": 0.51,
    "lifespan": 10,
    "speed": 5,
    "bodyDepthRatio": 0.09,
    "bodyForm": "eel-like tapering bottom fish",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 1.71,
    "weightLb": 1.1,
    "heightIn": 2,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/viviparous-eelpout.jpg",
    "gradient": "linear-gradient(135deg,#54616e,#212b36)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 52,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Zoarces-viviparus"
      },
      "maxWeightKg": {
        "value": 0.51,
        "unit": "kg",
        "url": "https://www.fishbase.se/summary/Zoarces-viviparus"
      },
      "lifespan": {
        "value": 10,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Zoarces-viviparus"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 5 mph is a labelled game band based on eel-like tapering bottom fish and pairwise placement against the existing deck. Sluggish shelter-hugging bottom fish; the lowest band.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 9% of the sourced maximum length for a eel-like tapering bottom fish; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 10 years.",
      "weightLb": "FishBase maximum published weight 510 g."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Zoarces-viviparus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Viviparous_eelpout"
      }
    ]
  },
  {
    "id": "shorthorn-sculpin",
    "rank": 141,
    "name": "Shorthorn Sculpin",
    "latin": "Myoxocephalus scorpius",
    "destination": "north-sea-amsterdam",
    "zone": "pier-harbour",
    "maxLengthCm": 60,
    "lengthType": "TL",
    "maxWeightKg": 1.36,
    "lifespan": 18,
    "speed": 8,
    "bodyDepthRatio": 0.25,
    "bodyForm": "squat big-headed sculpin",
    "heightMeaning": "maximum trunk depth excluding fins",
    "lengthFt": 1.97,
    "weightLb": 3.0,
    "heightIn": 6,
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "img": "images/destinations/north-sea-amsterdam/shorthorn-sculpin.jpg",
    "gradient": "linear-gradient(135deg,#54616e,#212b36)",
    "lightBg": false,
    "speedEstimated": true,
    "fieldSources": {
      "maxLengthCm": {
        "value": 60,
        "unit": "cm",
        "measurement": "TL",
        "url": "https://www.fishbase.se/summary/Myoxocephalus-scorpius"
      },
      "maxWeightKg": {
        "value": 1.36,
        "unit": "kg",
        "url": "https://britishseafishing.co.uk/short-spined-sea-scorpion/"
      },
      "lifespan": {
        "value": 18,
        "unit": "years",
        "evidenceType": "source-reported",
        "url": "https://www.fishbase.se/summary/Myoxocephalus-scorpius"
      }
    },
    "statNotes": {
      "speed": "No validated adult maximum burst speed was found; 8 mph is a labelled game band based on squat big-headed sculpin and pairwise placement against the existing deck. Ambush predator with short lunging bursts, no sustained swimming.",
      "lengthFt": "Maximum reported total length from the claim-bound FishBase species source.",
      "heightIn": "Estimated as 25% of the sourced maximum length for a squat big-headed sculpin; here height means maximum trunk depth excluding fins, which is not routinely published.",
      "lifespan": "Source-reported maximum age, not a game estimate: FishBase maximum reported age 18 years.",
      "weightLb": "FishBase publishes no maximum weight; the angling-literature maximum of about 1.36 kg (3 lb) used, corroborated by UK and Danish rod records."
    },
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Myoxocephalus-scorpius"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Shorthorn_sculpin"
      },
      {
        "label": "British Sea Fishing species guide",
        "url": "https://britishseafishing.co.uk/short-spined-sea-scorpion/"
      }
    ]
  }
].map(card => __amsterdamFreeze(card));

const topTrumpsFishData = Object.freeze([...fishData, ...keysTopTrumpFish, ...amsterdamTopTrumpFish]);
