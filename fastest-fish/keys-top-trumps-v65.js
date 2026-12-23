// Florida Keys Top Trumps expansion — researched 2026-08-06.
//
// Maximum total length, published weight and age are retained in metric source
// units, then converted once for the existing game. Speed is deliberately an
// estimated comparison band: species-specific adult burst maxima do not exist
// for nearly all of these fish. Body depth is also estimated from published
// total length and the cited body form. The game marks every estimate visibly.
const keysTopTrumpsMethodology = Object.freeze({
  researchedOn: '2026-08-06',
  speedBandsMph: [5, 8, 12, 15, 20, 25, 30, 35, 36, 37, 40],
  lengthMeaning: 'Maximum reported total length; fork-length records are retained only where no total-length maximum was found.',
  heightMeaning: 'Estimated maximum trunk depth excluding fins; published maximum body-depth measurements were unavailable.',
  lifespanMeaning: 'All expansion lifespan values are visibly labelled provisional game estimates; they are not presented as source-reported maxima.',
});

const keysTopTrumpFish = [
  {
    "id": "common-snook",
    "rank": 60,
    "name": "Common Snook",
    "latin": "Centropomus undecimalis",
    "zone": "flats",
    "maxLengthCm": 140,
    "maxWeightKg": 24.3,
    "lifespan": 21,
    "speed": 15,
    "bodyDepthRatio": 0.19,
    "rarity": 3,
    "bodyForm": "fusiform ambush predator",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Centropomus-undecimalis"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Common_snook"
      },
      {
        "label": "NOAA research publication",
        "url": "https://spo.nmfs.noaa.gov/content/age-growth-maturation-and-protandric-sex-reversal-common-snook-centropomus-undecimalis-east"
      }
    ]
  },
  {
    "id": "red-drum",
    "rank": 61,
    "name": "Red Drum",
    "latin": "Sciaenops ocellatus",
    "zone": "flats",
    "maxLengthCm": 155,
    "maxWeightKg": 45,
    "lifespan": 50,
    "speed": 12,
    "bodyDepthRatio": 0.24,
    "rarity": 3,
    "bodyForm": "long, robust croaker",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Sciaenops-ocellatus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Red_drum"
      }
    ]
  },
  {
    "id": "spotted-seatrout",
    "rank": 62,
    "name": "Spotted Seatrout",
    "latin": "Cynoscion nebulosus",
    "zone": "flats",
    "maxLengthCm": 100,
    "maxWeightKg": 7.9,
    "lifespan": 18,
    "speed": 15,
    "bodyDepthRatio": 0.23,
    "rarity": 3,
    "bodyForm": "elongated, moderately compressed croaker",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Cynoscion-nebulosus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Cynoscion_nebulosus"
      }
    ]
  },
  {
    "id": "ladyfish",
    "rank": 63,
    "name": "Ladyfish",
    "latin": "Elops saurus",
    "zone": "flats",
    "maxLengthCm": 100,
    "maxWeightKg": 10.1,
    "lifespan": 6,
    "speed": 25,
    "bodyDepthRatio": 0.16,
    "rarity": 3,
    "bodyForm": "very slender, fork-tailed open-water fish",
    "estimatedStats": [
      "speed",
      "heightIn",
      "lifespan"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Elops-saurus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Elops_saurus"
      },
      {
        "label": "Peer-reviewed research index",
        "url": "https://pubmed.ncbi.nlm.nih.gov/26734504/"
      }
    ]
  },
  {
    "id": "florida-pompano",
    "rank": 64,
    "name": "Florida Pompano",
    "latin": "Trachinotus carolinus",
    "zone": "flats",
    "maxLengthCm": 64,
    "maxWeightKg": 3.8,
    "lifespan": 7,
    "speed": 12,
    "bodyDepthRatio": 0.43,
    "rarity": 6,
    "bodyForm": "deep, strongly compressed jack",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Trachinotus-carolinus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Florida_pompano"
      },
      {
        "label": "Florida Fish and Wildlife evidence",
        "url": "https://myfwc.com/research/saltwater/fish/pompano-permit/"
      }
    ]
  },
  {
    "id": "tripletail",
    "rank": 65,
    "name": "Tripletail",
    "latin": "Lobotes surinamensis",
    "zone": "flats",
    "maxLengthCm": 110,
    "maxWeightKg": 19.2,
    "lifespan": 7,
    "speed": 8,
    "bodyDepthRatio": 0.44,
    "rarity": 5,
    "bodyForm": "deep, leaf-shaped ambush fish",
    "estimatedStats": [
      "speed",
      "heightIn",
      "lifespan"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Lobotes-surinamensis"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Atlantic_tripletail"
      },
      {
        "label": "USGS age-data limitations study",
        "url": "https://pubs.usgs.gov/publication/70196831"
      }
    ]
  },
  {
    "id": "sheepshead",
    "rank": 66,
    "name": "Sheepshead",
    "latin": "Archosargus probatocephalus",
    "zone": "flats",
    "maxLengthCm": 91,
    "maxWeightKg": 9.6,
    "lifespan": 20,
    "speed": 8,
    "bodyDepthRatio": 0.43,
    "rarity": 3,
    "bodyForm": "deep-bodied sparid",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Archosargus-probatocephalus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Archosargus_probatocephalus"
      },
      {
        "label": "NOAA research publication",
        "url": "https://spo.nmfs.noaa.gov/content/fishery-bulletin/age-and-growth-sheepshead-archosargus-probatocephalus-tampa-bay-florida"
      }
    ]
  },
  {
    "id": "blacktip-shark",
    "rank": 67,
    "name": "Blacktip Shark",
    "latin": "Carcharhinus limbatus",
    "zone": "flats",
    "maxLengthCm": 286,
    "maxWeightKg": 122.8,
    "lifespan": 12,
    "speed": 20,
    "bodyDepthRatio": 0.19,
    "rarity": 8,
    "bodyForm": "streamlined, stout requiem shark",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Carcharhinus-limbatus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Blacktip_shark"
      },
      {
        "label": "Peer-reviewed swimming study",
        "url": "https://www.mdpi.com/2504-446X/4/4/78"
      }
    ]
  },
  {
    "id": "bonnethead-shark",
    "rank": 68,
    "name": "Bonnethead Shark",
    "latin": "Sphyrna tiburo",
    "zone": "flats",
    "maxLengthCm": 150,
    "maxWeightKg": 10.8,
    "lifespan": 17,
    "speed": 15,
    "bodyDepthRatio": 0.18,
    "rarity": 6,
    "bodyForm": "small, streamlined hammerhead shark",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Sphyrna-tiburo"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Bonnethead"
      },
      {
        "label": "NOAA research publication",
        "url": "https://repository.library.noaa.gov/view/noaa/51014"
      }
    ]
  },
  {
    "id": "atlantic-sharpnose-shark",
    "rank": 69,
    "name": "Atlantic Sharpnose Shark",
    "latin": "Rhizoprionodon terraenovae",
    "zone": "flats",
    "maxLengthCm": 110,
    "maxWeightKg": 7.3,
    "lifespan": 19,
    "speed": 12,
    "bodyDepthRatio": 0.18,
    "rarity": 7,
    "bodyForm": "small, slim requiem shark",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Rhizoprionodon-terraenovae"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Atlantic_sharpnose_shark"
      },
      {
        "label": "Peer-reviewed research index",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC4314659/"
      }
    ]
  },
  {
    "id": "gray-snapper",
    "rank": 70,
    "name": "Gray Snapper",
    "latin": "Lutjanus griseus",
    "zone": "reef",
    "maxLengthCm": 89,
    "maxWeightKg": 20,
    "lifespan": 30,
    "speed": 15,
    "bodyDepthRatio": 0.31,
    "rarity": 2,
    "bodyForm": "oblong reef snapper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Lutjanus-griseus.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Lutjanus_griseus"
      },
      {
        "label": "Florida Fish and Wildlife evidence",
        "url": "https://myfwc.com/wildlifehabitats/profiles/saltwater/snapper/gray-snapper/"
      }
    ]
  },
  {
    "id": "yellowtail-snapper",
    "rank": 71,
    "name": "Yellowtail Snapper",
    "latin": "Ocyurus chrysurus",
    "zone": "reef",
    "maxLengthCm": 86.3,
    "maxWeightKg": 4.1,
    "lifespan": 19,
    "speed": 20,
    "bodyDepthRatio": 0.25,
    "rarity": 1,
    "bodyForm": "slender, fork-tailed snapper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Ocyurus-chrysurus.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Yellowtail_snapper"
      }
    ]
  },
  {
    "id": "mutton-snapper",
    "rank": 72,
    "name": "Mutton Snapper",
    "latin": "Lutjanus analis",
    "zone": "reef",
    "maxLengthCm": 94,
    "maxWeightKg": 15.6,
    "lifespan": 29,
    "speed": 15,
    "bodyDepthRatio": 0.32,
    "rarity": 4,
    "bodyForm": "robust, oblong reef snapper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Lutjanus-analis"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Mutton_snapper"
      }
    ]
  },
  {
    "id": "lane-snapper",
    "rank": 73,
    "name": "Lane Snapper",
    "latin": "Lutjanus synagris",
    "zone": "reef",
    "maxLengthCm": 60,
    "maxWeightKg": 3.5,
    "lifespan": 10,
    "speed": 15,
    "bodyDepthRatio": 0.31,
    "rarity": 3,
    "bodyForm": "compact reef snapper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Lutjanus-synagris.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Lane_snapper"
      }
    ]
  },
  {
    "id": "schoolmaster-snapper",
    "rank": 74,
    "name": "Schoolmaster Snapper",
    "latin": "Lutjanus apodus",
    "zone": "reef",
    "maxLengthCm": 82.5,
    "lengthType": "convertedTL",
    "lengthBasis": "Converted to TL from 79.1 cm FL using FishBase relation TL=0.996+1.030×FL.",
    "maxWeightKg": 10.8,
    "lifespan": 42,
    "speed": 15,
    "bodyDepthRatio": 0.32,
    "rarity": 4,
    "bodyForm": "robust, oblong reef snapper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Lutjanus-apodus.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Schoolmaster_snapper"
      }
    ]
  },
  {
    "id": "red-snapper",
    "rank": 75,
    "name": "Red Snapper",
    "latin": "Lutjanus campechanus",
    "zone": "reef",
    "maxLengthCm": 100,
    "maxWeightKg": 22.8,
    "lifespan": 57,
    "speed": 15,
    "bodyDepthRatio": 0.33,
    "rarity": 6,
    "bodyForm": "robust offshore snapper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Lutjanus-campechanus.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Northern_red_snapper"
      },
      {
        "label": "NOAA Fisheries species evidence",
        "url": "https://www.fisheries.noaa.gov/species/red-snapper"
      }
    ]
  },
  {
    "id": "cubera-snapper",
    "rank": 76,
    "name": "Cubera Snapper",
    "latin": "Lutjanus cyanopterus",
    "zone": "reef",
    "maxLengthCm": 160,
    "maxWeightKg": 57,
    "lifespan": 55,
    "speed": 20,
    "bodyDepthRatio": 0.34,
    "rarity": 8,
    "bodyForm": "very large, powerful snapper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Lutjanus-cyanopterus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Cubera_snapper"
      }
    ]
  },
  {
    "id": "hogfish",
    "rank": 77,
    "name": "Hogfish",
    "latin": "Lachnolaimus maximus",
    "zone": "reef",
    "maxLengthCm": 91,
    "maxWeightKg": 11,
    "lifespan": 23,
    "speed": 12,
    "bodyDepthRatio": 0.39,
    "rarity": 4,
    "bodyForm": "deep-bodied wrasse",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Lachnolaimus-maximus.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Lachnolaimus_maximus"
      },
      {
        "label": "Florida Fish and Wildlife evidence",
        "url": "https://myfwc.com/research/saltwater/hogfish/"
      }
    ]
  },
  {
    "id": "black-grouper",
    "rank": 78,
    "name": "Black Grouper",
    "latin": "Mycteroperca bonaci",
    "zone": "reef",
    "maxLengthCm": 150,
    "maxWeightKg": 100,
    "lifespan": 30,
    "speed": 15,
    "bodyDepthRatio": 0.27,
    "rarity": 5,
    "bodyForm": "large, robust grouper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Mycteroperca-bonaci"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Mycteroperca_bonaci"
      },
      {
        "label": "NOAA Fisheries species evidence",
        "url": "https://www.fisheries.noaa.gov/species/black-grouper"
      }
    ]
  },
  {
    "id": "red-grouper",
    "rank": 79,
    "name": "Red Grouper",
    "latin": "Epinephelus morio",
    "zone": "reef",
    "maxLengthCm": 125,
    "maxWeightKg": 23,
    "lifespan": 25,
    "speed": 12,
    "bodyDepthRatio": 0.33,
    "rarity": 5,
    "bodyForm": "heavy, oval grouper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Epinephelus-morio.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Red_grouper"
      }
    ]
  },
  {
    "id": "gag-grouper",
    "rank": 80,
    "name": "Gag Grouper",
    "latin": "Mycteroperca microlepis",
    "zone": "reef",
    "maxLengthCm": 145,
    "maxWeightKg": 36.5,
    "lifespan": 31,
    "speed": 15,
    "bodyDepthRatio": 0.3,
    "rarity": 6,
    "bodyForm": "long, robust grouper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Mycteroperca-microlepis"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Mycteroperca_microlepis"
      }
    ]
  },
  {
    "id": "scamp",
    "rank": 81,
    "name": "Scamp",
    "latin": "Mycteroperca phenax",
    "zone": "reef",
    "maxLengthCm": 107,
    "maxWeightKg": 14.2,
    "lifespan": 21,
    "speed": 15,
    "bodyDepthRatio": 0.295,
    "rarity": 7,
    "bodyForm": "elongated grouper with a concave tail",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Mycteroperca-phenax.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Mycteroperca_phenax"
      }
    ]
  },
  {
    "id": "yellowfin-grouper",
    "rank": 82,
    "name": "Yellowfin Grouper",
    "latin": "Mycteroperca venenosa",
    "zone": "reef",
    "maxLengthCm": 100,
    "maxWeightKg": 18.5,
    "lifespan": 31,
    "speed": 15,
    "bodyDepthRatio": 0.302,
    "rarity": 8,
    "bodyForm": "robust, compressed grouper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Mycteroperca-venenosa.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Mycteroperca_venenosa"
      },
      {
        "label": "Peer-reviewed age study",
        "url": "https://peerj.com/articles/1099/"
      }
    ]
  },
  {
    "id": "goliath-grouper",
    "rank": 83,
    "name": "Goliath Grouper",
    "latin": "Epinephelus itajara",
    "zone": "reef",
    "maxLengthCm": 250,
    "maxWeightKg": 455,
    "lifespan": 37,
    "speed": 8,
    "bodyDepthRatio": 0.326,
    "rarity": 4,
    "bodyForm": "massive, thick-bodied grouper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Epinephelus-itajara"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Atlantic_goliath_grouper"
      },
      {
        "label": "Florida Museum species profile",
        "url": "https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/goliath-grouper/"
      }
    ]
  },
  {
    "id": "gray-triggerfish",
    "rank": 84,
    "name": "Gray Triggerfish",
    "latin": "Balistes capriscus",
    "zone": "reef",
    "maxLengthCm": 66,
    "maxWeightKg": 6.2,
    "lifespan": 15,
    "speed": 8,
    "bodyDepthRatio": 0.48,
    "rarity": 3,
    "bodyForm": "very deep, laterally compressed triggerfish",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Balistes-capriscus.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Grey_triggerfish"
      }
    ]
  },
  {
    "id": "white-grunt",
    "rank": 85,
    "name": "White Grunt",
    "latin": "Haemulon plumierii",
    "zone": "reef",
    "maxLengthCm": 53,
    "maxWeightKg": 4.4,
    "lifespan": 13,
    "speed": 12,
    "bodyDepthRatio": 0.35,
    "rarity": 1,
    "bodyForm": "oblong, moderately compressed grunt",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Haemulon-plumierii.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Haemulon_plumierii"
      }
    ]
  },
  {
    "id": "jolthead-porgy",
    "rank": 86,
    "name": "Jolthead Porgy",
    "latin": "Calamus bajonado",
    "zone": "reef",
    "maxLengthCm": 84.9,
    "lengthType": "convertedTL",
    "lengthBasis": "Converted to TL from 76 cm FL; the cited Florida ageing study reports the 849 mm TL equivalent.",
    "maxWeightKg": 10.6,
    "lifespan": 13,
    "speed": 8,
    "bodyDepthRatio": 0.42,
    "rarity": 6,
    "bodyForm": "deep-bodied porgy",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Calamus-bajonado.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Jolthead_porgy"
      },
      {
        "label": "Peer-reviewed research index",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC5592901/"
      }
    ]
  },
  {
    "id": "blue-runner",
    "rank": 87,
    "name": "Blue Runner",
    "latin": "Caranx crysos",
    "zone": "reef",
    "maxLengthCm": 70,
    "maxWeightKg": 5.1,
    "lifespan": 11,
    "speed": 25,
    "bodyDepthRatio": 0.31,
    "rarity": 1,
    "bodyForm": "streamlined, fork-tailed jack",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Caranx-crysos"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Blue_runner"
      }
    ]
  },
  {
    "id": "spanish-mackerel",
    "rank": 88,
    "name": "Spanish Mackerel",
    "latin": "Scomberomorus maculatus",
    "zone": "reef",
    "maxLengthCm": 103.6,
    "lengthType": "convertedTL",
    "lengthBasis": "Converted to TL from 91 cm FL using FishBase relation TL=1.167+1.126×FL.",
    "maxWeightKg": 5.9,
    "lifespan": 12,
    "speed": 30,
    "bodyDepthRatio": 0.17,
    "rarity": 3,
    "bodyForm": "torpedo-shaped mackerel with a deeply forked tail",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Scomberomorus-maculatus.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Atlantic_Spanish_mackerel"
      },
      {
        "label": "NOAA Fisheries species evidence",
        "url": "https://www.fisheries.noaa.gov/species/spanish-mackerel"
      }
    ]
  },
  {
    "id": "greater-amberjack",
    "rank": 89,
    "name": "Greater Amberjack",
    "latin": "Seriola dumerili",
    "zone": "reef",
    "maxLengthCm": 190,
    "maxWeightKg": 80.6,
    "lifespan": 17,
    "speed": 25,
    "bodyDepthRatio": 0.27,
    "rarity": 4,
    "bodyForm": "large, powerful open-water jack",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Seriola-dumerili"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Greater_amberjack"
      }
    ]
  },
  {
    "id": "almaco-jack",
    "rank": 90,
    "name": "Almaco Jack",
    "latin": "Seriola rivoliana",
    "zone": "reef",
    "maxLengthCm": 160,
    "lengthType": "FL",
    "lengthBasis": "FishBase maximum is 160 cm FL; retained conservatively because its TL extrapolation exceeds NOAA's little-over-five-feet profile.",
    "maxWeightKg": 59.9,
    "lifespan": 22,
    "speed": 25,
    "bodyDepthRatio": 0.31,
    "rarity": 6,
    "bodyForm": "deep-bodied amberjack",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Seriola-rivoliana"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Almaco_jack"
      },
      {
        "label": "NOAA Fisheries species evidence",
        "url": "https://www.fisheries.noaa.gov/species/almaco-jack"
      }
    ]
  },
  {
    "id": "african-pompano",
    "rank": 91,
    "name": "African Pompano",
    "latin": "Alectis ciliaris",
    "zone": "reef",
    "maxLengthCm": 150,
    "maxWeightKg": 22.9,
    "lifespan": 9,
    "speed": 25,
    "bodyDepthRatio": 0.34,
    "rarity": 8,
    "bodyForm": "very deep, strongly compressed jack",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Alectis-ciliaris.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/African_pompano"
      },
      {
        "label": "Peer-reviewed age study",
        "url": "https://onlinelibrary.wiley.com/doi/10.1002/aff2.70145"
      }
    ]
  },
  {
    "id": "vermilion-snapper",
    "rank": 92,
    "name": "Vermilion Snapper",
    "latin": "Rhomboplites aurorubens",
    "zone": "offshore",
    "maxLengthCm": 60,
    "maxWeightKg": 3.2,
    "lifespan": 15,
    "speed": 15,
    "bodyDepthRatio": 0.26,
    "rarity": 7,
    "bodyForm": "slender, fork-tailed deepwater snapper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Rhomboplites-aurorubens"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Vermilion_snapper"
      },
      {
        "label": "NOAA Fisheries species evidence",
        "url": "https://www.fisheries.noaa.gov/species/vermilion-snapper"
      }
    ]
  },
  {
    "id": "silk-snapper",
    "rank": 93,
    "name": "Silk Snapper",
    "latin": "Lutjanus vivanus",
    "zone": "offshore",
    "maxLengthCm": 83,
    "maxWeightKg": 8.3,
    "lifespan": 33,
    "speed": 15,
    "bodyDepthRatio": 0.3,
    "rarity": 8,
    "bodyForm": "oblong, compressed deepwater snapper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Lutjanus-vivanus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Silk_snapper"
      }
    ]
  },
  {
    "id": "blackfin-snapper",
    "rank": 94,
    "name": "Blackfin Snapper",
    "latin": "Lutjanus buccanella",
    "zone": "offshore",
    "maxLengthCm": 75,
    "maxWeightKg": 14,
    "lifespan": 43,
    "speed": 12,
    "bodyDepthRatio": 0.34,
    "rarity": 9,
    "bodyForm": "relatively deep, compressed snapper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Lutjanus-buccanella"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Blackfin_snapper"
      },
      {
        "label": "NOAA research publication",
        "url": "https://repository.library.noaa.gov/view/noaa/60683"
      }
    ]
  },
  {
    "id": "queen-snapper",
    "rank": 95,
    "name": "Queen Snapper",
    "latin": "Etelis oculatus",
    "zone": "offshore",
    "maxLengthCm": 100,
    "maxWeightKg": 6.3,
    "lifespan": 45,
    "speed": 20,
    "bodyDepthRatio": 0.22,
    "rarity": 9,
    "bodyForm": "elongated, fork-tailed deepwater snapper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Etelis-oculatus.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Queen_snapper"
      },
      {
        "label": "NOAA Fisheries species evidence",
        "url": "https://www.fisheries.noaa.gov/feature-story/queen-snapper-fish-live-45-years-and-use-deep-sea-corals-habitat"
      }
    ]
  },
  {
    "id": "snowy-grouper",
    "rank": 96,
    "name": "Snowy Grouper",
    "latin": "Hyporthodus niveatus",
    "zone": "offshore",
    "maxLengthCm": 122,
    "maxWeightKg": 30,
    "lifespan": 56,
    "speed": 8,
    "bodyDepthRatio": 0.36,
    "rarity": 8,
    "bodyForm": "robust deep-slope grouper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Hyporthodus-niveatus.html"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Snowy_grouper"
      },
      {
        "label": "Peer-reviewed age study",
        "url": "https://afspubs.onlinelibrary.wiley.com/doi/full/10.1002/fsh.10291"
      }
    ]
  },
  {
    "id": "golden-tilefish",
    "rank": 97,
    "name": "Golden Tilefish",
    "latin": "Lopholatilus chamaeleonticeps",
    "zone": "offshore",
    "maxLengthCm": 125,
    "maxWeightKg": 30,
    "lifespan": 35,
    "speed": 5,
    "bodyDepthRatio": 0.31,
    "rarity": 8,
    "bodyForm": "robust, low-speed burrow-dwelling tilefish",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Lopholatilus-chamaeleonticeps"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Great_northern_tilefish"
      },
      {
        "label": "NOAA Fisheries species evidence",
        "url": "https://www.fisheries.noaa.gov/species/golden-tilefish"
      }
    ]
  },
  {
    "id": "blueline-tilefish",
    "rank": 98,
    "name": "Blueline Tilefish",
    "latin": "Caulolatilus microps",
    "zone": "offshore",
    "maxLengthCm": 90,
    "maxWeightKg": 7,
    "lifespan": 25,
    "speed": 8,
    "bodyDepthRatio": 0.32,
    "rarity": 8,
    "bodyForm": "robust, quadrangular deepwater tilefish",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Caulolatilus-microps.html"
      },
      {
        "label": "NOAA Fisheries species evidence",
        "url": "https://www.fisheries.noaa.gov/species/blueline-tilefish"
      },
      {
        "label": "Peer-reviewed research index",
        "url": "https://pubmed.ncbi.nlm.nih.gov/37423900/"
      }
    ]
  },
  {
    "id": "yellowedge-grouper",
    "rank": 99,
    "name": "Yellowedge Grouper",
    "latin": "Hyporthodus flavolimbatus",
    "zone": "offshore",
    "maxLengthCm": 115,
    "maxWeightKg": 18.6,
    "lifespan": 85,
    "speed": 8,
    "bodyDepthRatio": 0.36,
    "rarity": 9,
    "bodyForm": "robust, oval deep-slope grouper",
    "estimatedStats": [
      "speed",
      "heightIn"
    ],
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Hyporthodus-flavolimbatus"
      },
      {
        "label": "Wikipedia species overview",
        "url": "https://en.wikipedia.org/wiki/Yellowedge_grouper"
      },
      {
        "label": "Primary bomb-radiocarbon age validation",
        "url": "https://link.springer.com/article/10.1007/s10641-009-9536-x"
      }
    ]
  }
].map(card => {
  const round = (value, places = 0) => {
    const scale = 10 ** places;
    return Math.round(value * scale) / scale;
  };
  const lengthFt = round(card.maxLengthCm / 30.48, 2);
  const weightLb = round(card.maxWeightKg * 2.2046226218, 1);
  const heightIn = round((card.maxLengthCm / 2.54) * card.bodyDepthRatio);
  const lengthType = card.lengthType || 'TL';
  const estimatedStats = Object.freeze([
    ...new Set([...card.estimatedStats, 'lifespan', ...(lengthType === 'convertedTL' ? ['lengthFt'] : [])]),
  ]);
  const fishBaseSource = card.sources.find(source => /FishBase/i.test(source.label));
  const zoneGradients = {
    flats: 'linear-gradient(135deg,#145a58,#0b3338)',
    reef: 'linear-gradient(135deg,#145273,#35155c)',
    offshore: 'linear-gradient(135deg,#071f4a,#143d59)',
  };
  return Object.freeze({
    ...card,
    lengthFt,
    lengthType,
    heightIn,
    weightLb,
    estimatedStats,
    img: `images/destinations/florida-keys/${card.id}.jpg`,
    gradient: zoneGradients[card.zone],
    lightBg: false,
    speedEstimated: true,
    fieldSources: Object.freeze({
      maxLengthCm: Object.freeze({
        value: card.maxLengthCm,
        unit: 'cm',
        measurement: lengthType,
        url: fishBaseSource.url,
      }),
      maxWeightKg: Object.freeze({ value: card.maxWeightKg, unit: 'kg', url: fishBaseSource.url }),
      lifespan: Object.freeze({
        value: card.lifespan,
        unit: 'years',
        evidenceType: 'provisional-game-value',
        url: null,
      }),
    }),
    statNotes: Object.freeze({
      speed: `No validated adult maximum burst speed was found; ${card.speed} mph is a labelled game band based on ${card.bodyForm} and pairwise placement against the existing deck.`,
      lengthFt: lengthType === 'convertedTL'
        ? `${card.lengthBasis} The converted total length is visibly marked approximate in the game.`
        : lengthType === 'FL'
          ? `${card.lengthBasis} The game visibly labels it FL rather than presenting it as total length.`
          : 'Maximum reported total length from the claim-bound FishBase species source.',
      heightIn: `Estimated as ${Math.round(card.bodyDepthRatio * 100)}% of the sourced maximum length for a ${card.bodyForm}; maximum anatomical body depth is not routinely published.`,
      lifespan: 'Provisional game value chosen from the reviewed evidence; it is visibly estimated and is not presented as an exact source-reported maximum age.',
    }),
  });
});

// The combined battle deck is assembled in amsterdam-top-trumps-v65.js, which
// loads after this file and appends the Amsterdam-destination expansions.
