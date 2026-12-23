// Fastest Fish encounter-rarity calibration v82.
// Scores are contextual, source-grounded recommendations—not conservation status.
function __rarityDeepFreezeV82(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(__rarityDeepFreezeV82);
  }
  return value;
}
const rarityScaleV82 = __rarityDeepFreezeV82({
  "id": "ordinary-angling-encounter-v2",
  "label": "Encounter rarity",
  "minimum": 1,
  "maximum": 10,
  "higherMeans": "rarer",
  "meaning": "How unusual it is for an ordinary angler to encounter or hook this species in appropriate habitat and season within the card's stated geographic context.",
  "excludes": [
    "conservation status",
    "iucn",
    "prestige",
    "fish size",
    "legal retention"
  ],
  "contexts": {
    "worldwide": "Ranks 1–59 use appropriate habitat and season within each species' normal range.",
    "florida-keys": "Ranks 60–99 use the Florida Keys habitat, season and practical access recorded by the destination guide.",
    "amsterdam": "Ranks 100–141 use Amsterdam Lakes or the nearby North Sea habitat, season and practical access recorded by the destination guide."
  },
  "bands": [
    {
      "score": 1,
      "label": "Ubiquitous",
      "definition": "A core, ordinary catch in suitable habitat."
    },
    {
      "score": 2,
      "label": "Common",
      "definition": "Commonly encountered with ordinary local tactics."
    },
    {
      "score": 3,
      "label": "Regular",
      "definition": "A regular catch with some habitat or seasonal dependence."
    },
    {
      "score": 4,
      "label": "Occasional",
      "definition": "An occasional encounter; location or timing matters."
    },
    {
      "score": 5,
      "label": "Uncommon",
      "definition": "Uncommon enough that deliberate targeting materially helps."
    },
    {
      "score": 6,
      "label": "Scarce",
      "definition": "A scarce catch usually requiring specialist access or tactics."
    },
    {
      "score": 7,
      "label": "Rare",
      "definition": "A genuinely rare angling encounter even in appropriate water."
    },
    {
      "score": 8,
      "label": "Very rare",
      "definition": "Very rare, highly local, deep-water or otherwise unusually inaccessible."
    },
    {
      "score": 9,
      "label": "Exceptional",
      "definition": "An exceptional documented angling encounter."
    },
    {
      "score": 10,
      "label": "Extraordinary",
      "definition": "Effectively once-in-a-lifetime or beyond ordinary angling access."
    }
  ],
  "method": "A source-grounded recommendation: sources establish identity, range, habitat, season and documented local fishery context; the score is an authored calibration, not a directly measured population statistic.",
  "calibratedOn": "2026-08-19",
  "catalogueCount": 141,
  "independentReview": {
    "initialReviewer": "claude-opus-5",
    "initialCoverage": 141,
    "initialPass": 94,
    "initialAmend": 47,
    "initialBlock": 0,
    "reconciledAmendments": 47,
    "firstClosureRepairs": 6,
    "secondClosureRepairs": 34,
    "deltaClosureRepairs": 13,
    "finalClosureRequired": true
  }
});
const rarityLedgerV82 = __rarityDeepFreezeV82([
  {
    "rank": 1,
    "name": "Black Marlin",
    "latin": "Istiompax indica",
    "score": 6,
    "context": "Tropical Indo-Pacific blue water, especially established Great Barrier Reef charter grounds",
    "rationale": "Black marlin require dedicated offshore trolling and specialist blue-water access, but the long-running Great Barrier Reef charter fishery records productive encounters in appropriate seasonal grounds, so the species is scarce rather than genuinely rare there.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Istiompax indica",
        "url": "https://www.fishbase.se/summary/Istiompax-indica",
        "claim": "Corroborates the accepted identity and tropical Indo-Pacific pelagic-oceanic habitat of Istiompax indica."
      },
      {
        "label": "ICES Journal of Marine Science — 50 years of black marlin charter catch-effort data",
        "url": "https://academic.oup.com/icesjms/article/82/10/fsaf182/8288972",
        "claim": "Analyzes 1970–2023 daily catch-effort diaries from the directed Great Barrier Reef black marlin charter fishery and documents a productive, persistent specialist fishery."
      }
    ]
  },
  {
    "rank": 2,
    "name": "Sailfish",
    "latin": "Istiophorus platypterus",
    "score": 4,
    "context": "Tropical and subtropical offshore waters, especially seasonal eastern Pacific sailfish concentrations",
    "rationale": "Sailfish require offshore access, but strong seasonal concentrations make them an occasional and often highly productive charter encounter in prime grounds; they are more encounterable than the specialist marlins while still less routine than common schooling pelagics.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Istiophorus platypterus",
        "url": "https://www.fishbase.se/summary/Istiophorus-platypterus",
        "claim": "Corroborates the accepted identity and circumtropical pelagic-oceanic habitat of Istiophorus platypterus."
      },
      {
        "label": "ICES Journal of Marine Science — Guatemala sailfish availability and catchability",
        "url": "https://academic.oup.com/icesjms/article/82/9/fsaf152/8250422",
        "claim": "Primary analysis documents pronounced seasonal catchability and high catch rates in Guatemala's charter and tournament sport fisheries when habitat is compressed near the surface."
      },
      {
        "label": "Marlin — Guatemala sailfish charter fishery",
        "url": "https://www.marlinmag.com/travel/guatemala-best-destination-sailfish/",
        "claim": "Reports top Guatemala charter boats commonly releasing multiple sailfish per day, with exceptionally high peak-season days."
      }
    ]
  },
  {
    "rank": 3,
    "name": "Swordfish",
    "latin": "Xiphias gladius",
    "score": 6,
    "context": "Temperate and tropical deep offshore water with established night and daytime deep-drop fisheries",
    "rationale": "Swordfish usually require offshore range, deep presentations and specialized night or daytime deep-drop tactics, but established recreational fisheries show that deliberate targeting works in appropriate water; this is a scarce specialist catch rather than a genuinely rare encounter.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Xiphias gladius",
        "url": "https://www.fishbase.se/summary/Xiphias-gladius",
        "claim": "Corroborates the accepted identity, global pelagic range and very broad depth use of Xiphias gladius."
      },
      {
        "label": "California Fish and Wildlife Journal — developing recreational swordfish deep-drop fishery",
        "url": "https://journal.wildlife.ca.gov/2022/06/30/characterization-of-a-developing-recreational-deep-drop-fishery-for-swordfish-off-southern-california/",
        "claim": "Primary fishery study documents the development and increasing catch of a dedicated recreational deep-drop swordfish fishery off southern California."
      },
      {
        "label": "NOAA Fisheries — southern California recreational deep-drop swordfish",
        "url": "https://www.fisheries.noaa.gov/feature-story/catch-swordfish-takes-southern-california-anglers-embrace-new-technique",
        "claim": "Documents dramatic growth in recreational swordfish catches after anglers adopted deep-drop techniques."
      }
    ]
  },
  {
    "rank": 4,
    "name": "Blue Marlin",
    "latin": "Makaira nigricans",
    "score": 6,
    "context": "Tropical and subtropical blue water in recognized offshore trolling grounds",
    "rationale": "Dedicated offshore trolling produces blue marlin in recognized grounds, but shared-water tournament records show markedly fewer blue marlin encounters than white marlin; specialist access and low strike frequency keep blue marlin in the scarce band.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Makaira nigricans",
        "url": "https://www.fishbase.se/summary/Makaira-nigricans",
        "claim": "Corroborates the accepted identity and pantropical pelagic-oceanic habitat of Makaira nigricans."
      },
      {
        "label": "The MidAtlantic — official 2025 tournament report",
        "url": "https://themidatlantic.com/news/epic-white-marlin-bite-continues-as-34th-midatlantic-wraps-up/",
        "claim": "Official event totals document far more white marlin and roundscale spearfish encounters than blue marlin encounters under the same tournament effort."
      },
      {
        "label": "The MidAtlantic — tournament records",
        "url": "https://themidatlantic.com/tournament-records/",
        "claim": "Historical official records likewise show white marlin releases greatly outnumbering blue marlin in shared Mid-Atlantic tournament fisheries."
      }
    ]
  },
  {
    "rank": 5,
    "name": "Striped Marlin",
    "latin": "Kajikia audax",
    "score": 5,
    "context": "Seasonal Indo-Pacific offshore fronts, including established Los Cabos sport-fishing grounds",
    "rationale": "Directed sport fishing at Los Cabos documented seasonally productive striped-marlin catches, while offshore access and timing still make deliberate targeting materially helpful; band 5 aligns striped marlin with white marlin and keeps both more encounterable than the blue and black marlins in band 6.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Kajikia audax",
        "url": "https://www.fishbase.se/summary/Kajikia-audax",
        "claim": "Corroborates the accepted identity, Indo-Pacific pelagic-oceanic range and 0–200 m depth range of Kajikia audax."
      },
      {
        "label": "Revista de Biología Tropical — Los Cabos striped-marlin sport-fishery CPUE",
        "url": "https://tropicalstudies.org/rbt/attachments/volumes/vol51-2/26-Ponce-Lunar.pdf",
        "claim": "Primary study analyzes 3,377 trips by the Cabo San Lucas sport-fishing fleet and reports monthly striped-marlin CPUE ranging from about one to four fish per trip during the studied period."
      }
    ]
  },
  {
    "rank": 6,
    "name": "White Marlin",
    "latin": "Kajikia albida",
    "score": 5,
    "context": "Atlantic tropical and subtropical blue water, especially seasonal Mid-Atlantic canyon grounds",
    "rationale": "Seasonal canyon trolling can produce many white marlin encounters in established Mid-Atlantic fisheries, substantially more often than blue marlin, but offshore access and deliberate billfish tactics still make the species uncommon rather than routine.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Kajikia albida",
        "url": "https://www.fishbase.se/summary/Kajikia-albida",
        "claim": "Corroborates the accepted identity, Atlantic range and shallow pelagic-oceanic habitat of Kajikia albida."
      },
      {
        "label": "The MidAtlantic — official 2025 tournament report",
        "url": "https://themidatlantic.com/news/epic-white-marlin-bite-continues-as-34th-midatlantic-wraps-up/",
        "claim": "Official event reporting documents hundreds of white marlin and roundscale spearfish releases during concentrated seasonal tournament effort and far fewer blue marlin."
      },
      {
        "label": "The MidAtlantic — tournament records",
        "url": "https://themidatlantic.com/tournament-records/",
        "claim": "Historical official records establish that high white marlin release totals recur in this directed seasonal fishery."
      }
    ]
  },
  {
    "rank": 7,
    "name": "Wahoo",
    "latin": "Acanthocybium solandri",
    "score": 4,
    "context": "Warm-ocean current edges and reefs",
    "rationale": "Wahoo are regular seasonal trolling fish around structure and current edges, placing them above common coastal mackerels but below specialist billfish.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Acanthocybium-solandri",
        "claim": "Classifies Acanthocybium solandri as Marine; pelagic-oceanic; oceanodromous ; depth range 0 - 20 m , usually 0 - 12 m . Subtropical; 59°N - 48°S, 180°W - 180°E and documents its geographic range."
      }
    ]
  },
  {
    "rank": 8,
    "name": "Yellowfin Tuna",
    "latin": "Thunnus albacares",
    "score": 4,
    "context": "Tropical offshore schools and current lines",
    "rationale": "Yellowfin schools support regular offshore fishing, yet boat range and shifting aggregations make encounters less ordinary than skipjack or small coastal tunas.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Thunnus-albacares",
        "claim": "Classifies Thunnus albacares as Marine; brackish; pelagic-oceanic; oceanodromous ; depth range 1 - 1602 m, usually 1 - 250 m . Tropical; 15°C - 31°C ; 50°N - 50°S, 180°W - 180°E and documents its geographic range."
      }
    ]
  },
  {
    "rank": 9,
    "name": "Shortfin Mako Shark",
    "latin": "Isurus oxyrinchus",
    "score": 5,
    "context": "Temperate and tropical offshore water with regional directed shark fisheries",
    "rationale": "Shortfin makos require deliberate offshore shark tactics, but official fishery records document substantial regional recreational catches and a long-standing directed angling fishery; deliberate targeting materially helps, placing them in the uncommon band rather than the rare band.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Isurus oxyrinchus",
        "url": "https://www.fishbase.se/summary/Isurus-oxyrinchus",
        "claim": "Corroborates the accepted identity and worldwide temperate-to-tropical pelagic range of Isurus oxyrinchus."
      },
      {
        "label": "California Department of Fish and Game — Shortfin Mako Shark fishery status",
        "url": "https://nrm.dfg.ca.gov/FileHandler.ashx?DocumentID=34411",
        "claim": "Official fishery report documents a substantial southern California recreational mako fishery and long time series of recreational catches."
      },
      {
        "label": "NOAA Fisheries — Large Pelagics Survey at a glance",
        "url": "https://www.fisheries.noaa.gov/recreational-fishing-data/large-pelagics-survey-glance",
        "claim": "Defines the directed-trip and catch survey used to estimate Atlantic recreational shark effort and catches in the principal season."
      }
    ]
  },
  {
    "rank": 10,
    "name": "King Mackerel",
    "latin": "Scomberomorus cavalla",
    "score": 3,
    "context": "Western Atlantic nearshore and offshore migration routes",
    "rationale": "King mackerel are regular seasonal coastal targets with ordinary trolling access, rarer than ubiquitous inshore fish but easier to meet than wahoo.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Scomberomorus-cavalla",
        "claim": "Classifies Scomberomorus cavalla as Marine; pelagic-neritic; oceanodromous ; depth range 5 - 140 m , usually 5 - 15 m . Tropical; 44°N - 22°S, 98°W - 34°W and documents its geographic range."
      }
    ]
  },
  {
    "rank": 11,
    "name": "Narrow-barred Spanish Mackerel",
    "latin": "Scomberomorus commerson",
    "score": 3,
    "context": "Indo-West Pacific coastal shelf waters",
    "rationale": "This shallow neritic mackerel is a regular regional trolling catch, calibrated with king mackerel and below offshore wahoo.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Scomberomorus-commerson",
        "claim": "Classifies Scomberomorus commerson as Marine; pelagic-neritic; oceanodromous ; depth range 10 - 70 m . Tropical; 39°N - 41°S, 7°W - 170°W and documents its geographic range."
      }
    ]
  },
  {
    "rank": 12,
    "name": "Atlantic Bluefin Tuna",
    "latin": "Thunnus thynnus",
    "score": 5,
    "context": "North Atlantic seasonal feeding grounds with established offshore charter fisheries",
    "rationale": "Seasonal migrations support established directed fisheries in North Atlantic feeding grounds, so deliberate targeting can be effective; offshore travel and patchy timing keep Atlantic bluefin uncommon relative to yellowfin without invoking tackle strength or retention rules.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Thunnus thynnus",
        "url": "https://www.fishbase.se/summary/Thunnus-thynnus",
        "claim": "Corroborates the accepted identity, North Atlantic distribution and pelagic migratory habitat of Thunnus thynnus."
      },
      {
        "label": "NOAA Fisheries — Atlantic Bluefin Tuna recent fishery trends",
        "url": "https://www.fisheries.noaa.gov/s3/2023-05/BFT-Recent-Fishery-Trends-2023-Final.pdf",
        "claim": "Official fishery-trends report documents a substantial U.S. recreational bluefin fishery using survey, catch-card and mandatory reporting data."
      },
      {
        "label": "NOAA Fisheries — Western Atlantic Bluefin Tuna",
        "url": "https://www.fisheries.noaa.gov/species/western-atlantic-bluefin-tuna",
        "claim": "Corroborates highly migratory North Atlantic habitat and the existence of an economically important recreational fishery."
      }
    ]
  },
  {
    "rank": 13,
    "name": "Pacific Bluefin Tuna",
    "latin": "Thunnus orientalis",
    "score": 4,
    "context": "North Pacific seasonal coastal-offshore grounds, especially the southern California and northern Baja fishery",
    "rationale": "Pacific bluefin form a strong seasonal recreational target off southern California and northern Baja, with large party-boat catches in productive years; offshore access and boom-bust migration timing keep them occasional rather than regular across the wider context.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Thunnus orientalis",
        "url": "https://www.fishbase.se/summary/Thunnus-orientalis",
        "claim": "Corroborates the accepted identity and North Pacific pelagic range of Thunnus orientalis."
      },
      {
        "label": "NOAA Fisheries — Pacific Bluefin Tuna",
        "url": "https://www.fisheries.noaa.gov/species/pacific-bluefin-tuna",
        "claim": "Documents the May–October recreational fishery off southern California and northern Baja using live bait, cast or trolled jigs and commercial passenger fishing vessels."
      },
      {
        "label": "California Department of Fish and Wildlife — pelagic fishery catches",
        "url": "https://wildlife.ca.gov/Conservation/Marine/Pelagic-Fisheries/Catch",
        "claim": "Provides official California commercial and recreational catch series for pelagic species, including Pacific bluefin tuna."
      }
    ]
  },
  {
    "rank": 14,
    "name": "Southern Bluefin Tuna",
    "latin": "Thunnus maccoyii",
    "score": 5,
    "context": "Southern temperate offshore waters with seasonal recreational fisheries such as Portland, Victoria",
    "rationale": "Southern bluefin support a large seasonal recreational fishery off Portland and other southern Australian ports, so they are predictably targetable in appropriate water; limited geography, offshore access and migration timing keep them uncommon rather than occasional.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Thunnus maccoyii",
        "url": "https://www.fishbase.se/summary/Thunnus-maccoyii",
        "claim": "Corroborates the accepted identity and southern temperate pelagic range of Thunnus maccoyii."
      },
      {
        "label": "Victorian Fisheries Authority — direct value of the Portland recreational SBT fishery",
        "url": "https://vfa.vic.gov.au/about/publications-and-resources/assessing-the-economic-value-of-the-2012-victorian-recreational-southern-bluefin-tuna-fishery-in-portland/direct-value-of-the-recreational-sbt-fishery-in-portland",
        "claim": "Official survey reports 19,205 southern bluefin retained by recreational anglers at Portland in 2011, demonstrating a large, accessible seasonal recreational fishery."
      },
      {
        "label": "Victorian Fisheries Authority — Portland recreational SBT study",
        "url": "https://vfa.vic.gov.au/about/publications-and-resources/assessing-the-economic-value-of-the-2012-victorian-recreational-southern-bluefin-tuna-fishery-in-portland",
        "claim": "Documents the scale and participation of the directed Portland recreational southern bluefin fishery."
      }
    ]
  },
  {
    "rank": 15,
    "name": "Skipjack Tuna",
    "latin": "Katsuwonus pelamis",
    "score": 2,
    "context": "Warm-ocean surface schools",
    "rationale": "Cosmopolitan surface schools make skipjack a core offshore catch, slightly less accessible than shore fish but more routine than other large tunas.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Katsuwonus-pelamis",
        "claim": "Classifies Katsuwonus pelamis as Marine; pelagic-oceanic; oceanodromous ; depth range 0 - 260 m , usually 0 - ? m . Tropical; 15°C - 30°C ; 63°N - 47°S, 180°W - 180°E and documents its geographic range."
      }
    ]
  },
  {
    "rank": 16,
    "name": "Blue Shark",
    "latin": "Prionace glauca",
    "score": 4,
    "context": "Temperate open ocean beyond the shelf during productive seasonal shark fisheries",
    "rationale": "Blue sharks are routinely caught in established seasonal offshore chum fisheries and are the dominant recreational pelagic shark in parts of the North Atlantic; beyond-shelf boat access keeps them occasional rather than an ordinary local catch.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Prionace glauca",
        "url": "https://www.fishbase.se/summary/Prionace-glauca",
        "claim": "Corroborates the accepted identity, worldwide oceanic range and upper-water habitat of Prionace glauca."
      },
      {
        "label": "ICCAT — 2023 Blue Shark Data Preparatory Meeting report",
        "url": "https://www.iccat.int/Documents/Meetings/Docs/2023/REPORTS/2023_BSH_DP_ENG.pdf",
        "claim": "Reports 108,731 blue sharks caught over 56,650 fishing days in the Southwest England recreational fishery from 1953–2021, an overall nominal CPUE of 1.92 fish per trip."
      },
      {
        "label": "Marine Policy — UK recreational anglers and blue sharks",
        "url": "https://www.sciencedirect.com/science/article/pii/S0308597X23003640",
        "claim": "Peer-reviewed study identifies blue sharks as commonly caught by recreational anglers around the United Kingdom."
      }
    ]
  },
  {
    "rank": 17,
    "name": "Salmon Shark",
    "latin": "Lamna ditropis",
    "score": 6,
    "context": "Cold North Pacific offshore waters, especially summer aggregations in Prince William Sound",
    "rationale": "Summer aggregations in Prince William Sound support a documented specialist charter fishery, so anglers using the right seasonal access can encounter salmon sharks; the narrow region and specialist methods keep the species scarce but not genuinely rare in appropriate water.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Lamna ditropis",
        "url": "https://www.fishbase.se/summary/Lamna-ditropis",
        "claim": "Corroborates the accepted identity and cold North Pacific pelagic range of Lamna ditropis."
      },
      {
        "label": "Alaska Department of Fish and Game — Hot blooded predator: The Salmon Shark",
        "url": "https://www.adfg.alaska.gov/index.cfm?adfg=wildlifenews.view_article&articles_id=152",
        "claim": "Documents large Prince William Sound aggregations and sportfishing charter companies doing brisk business targeting salmon sharks."
      },
      {
        "label": "NOAA Institutional Repository — salmon shark movements, diet and abundance",
        "url": "https://repository.library.noaa.gov/view/noaa/4968",
        "claim": "Primary research reports a systematic aerial-survey estimate of about 2,000 salmon sharks at the surface of Port Gravina in August 2000."
      }
    ]
  },
  {
    "rank": 18,
    "name": "Bigeye Tuna",
    "latin": "Thunnus obesus",
    "score": 6,
    "context": "Deep tropical and subtropical offshore water",
    "rationale": "Bigeye range deeper than yellowfin and are usually a deliberate offshore target or bycatch, placing them above albacore but below opah.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Thunnus-obesus",
        "claim": "Classifies Thunnus obesus as Marine; pelagic-oceanic; oceanodromous ; depth range 0 - 1500 m , usually 0 - 500 m . Subtropical; 13°C - 29°C ; 52°N - 48°S, 180°W - 180°E and documents its geographic range."
      }
    ]
  },
  {
    "rank": 19,
    "name": "Dogtooth Tuna",
    "latin": "Gymnosarda unicolor",
    "score": 6,
    "context": "Remote tropical Indo-Pacific reef drop-offs",
    "rationale": "Dogtooth tuna occupy tropical Indo-Pacific reef edges and drop-offs, but ordinary anglers usually need specialist access to remote oceanic islands or atolls and deliberate reef-edge tactics; that access constraint supports scarce band 6 without relying on landing difficulty.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Gymnosarda unicolor",
        "url": "https://www.fishbase.se/summary/Gymnosarda-unicolor",
        "claim": "Corroborates the accepted identity, tropical Indo-Pacific distribution, reef-associated habitat and 0–250 m depth range of Gymnosarda unicolor."
      }
    ]
  },
  {
    "rank": 20,
    "name": "Albacore",
    "latin": "Thunnus alalunga",
    "score": 4,
    "context": "Seasonal temperate offshore schools",
    "rationale": "Albacore can be a regular seasonal school fish, but reaching moving offshore grounds makes them less accessible than coastal bonitos and more common than bigeye.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Thunnus-alalunga",
        "claim": "Classifies Thunnus alalunga as Marine; pelagic-oceanic; oceanodromous ; depth range 0 - 600 m . Subtropical; 10°C - 25°C ; 60°N - 50°S, 180°W - 180°E and documents its geographic range."
      }
    ]
  },
  {
    "rank": 21,
    "name": "Blackfin Tuna",
    "latin": "Thunnus atlanticus",
    "score": 3,
    "context": "Warm western Atlantic surface waters",
    "rationale": "Blackfin are regular regional tuna catches in shallow offshore water, less ubiquitous than little tunny but easier to encounter than yellowfin.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Thunnus-atlanticus",
        "claim": "Classifies Thunnus atlanticus as Marine; pelagic-oceanic; oceanodromous ; depth range 0 - 50 m. Tropical; 20°C - ? ; 43°N - 28°S, 100°W - 26°W and documents its geographic range."
      }
    ]
  },
  {
    "rank": 22,
    "name": "Little Tunny",
    "latin": "Euthynnus alletteratus",
    "score": 2,
    "context": "Atlantic and Mediterranean coastal-offshore schools",
    "rationale": "Broad warm-water distribution and near-shelf schools make little tunny a common ordinary catch, comparable to bonito and easier than blackfin.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Euthynnus-alletteratus",
        "claim": "Classifies Euthynnus alletteratus as Marine; brackish; pelagic-oceanic; oceanodromous ; depth range 1 - 150 m . Tropical; 56°N - 30°S, 92°W - 42°E and documents its geographic range."
      }
    ]
  },
  {
    "rank": 23,
    "name": "Frigate Tuna",
    "latin": "Auxis thazard",
    "score": 3,
    "context": "Tropical neritic waters near the shelf",
    "rationale": "Frigate tuna are widespread schooling fishes but are less consistently sought or encountered than little tunny and more accessible than larger oceanic tunas.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Auxis-thazard",
        "claim": "Classifies Auxis thazard as Marine; pelagic-neritic; oceanodromous ; depth range 50 - ? m . Subtropical; 27°C - 28°C; 61°N - 51°S, 180°W - 180°E and documents its geographic range."
      }
    ]
  },
  {
    "rank": 24,
    "name": "Bullet Tuna",
    "latin": "Auxis rochei",
    "score": 3,
    "context": "Warm neritic Atlantic, Indian and western Pacific waters",
    "rationale": "Bullet tuna are broad-ranging shelf-school fish, calibrated with frigate tuna above the routine bonitos but far below bigeye.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Auxis-rochei",
        "claim": "Classifies Auxis rochei as Marine; brackish; pelagic-neritic; oceanodromous ; depth range 10 - ? m . Tropical; ? - 28°C ; 61°N - 51°S, 180°W - 180°E and documents its geographic range."
      }
    ]
  },
  {
    "rank": 25,
    "name": "Atlantic Bonito",
    "latin": "Sarda sarda",
    "score": 2,
    "context": "Atlantic and Mediterranean shelf waters",
    "rationale": "Atlantic bonito form accessible coastal schools and are a regular seasonal catch, rarer than ubiquitous freshwater panfish but easier than albacore.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Sarda-sarda",
        "claim": "Classifies Sarda sarda as Marine; brackish; pelagic-neritic; oceanodromous ; depth range 80 - 200 m . Subtropical; 12°C - 27°C ; 62°N - 40°S, 98°W - 42°E and documents its geographic range."
      }
    ]
  },
  {
    "rank": 26,
    "name": "Pacific Bonito",
    "latin": "Sarda chiliensis",
    "score": 2,
    "context": "Eastern Pacific coastal shelf waters",
    "rationale": "Pacific bonito are routine seasonal nearshore-school targets where present, matching Atlantic bonito and below offshore albacore.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Sarda-chiliensis",
        "claim": "Classifies Sarda chiliensis as Marine; pelagic-neritic; oceanodromous ; depth range 0 - 100 m. Subtropical; 60°N - 37°S, 149°W - 70°W and documents its geographic range."
      }
    ]
  },
  {
    "rank": 27,
    "name": "Cobia",
    "latin": "Rachycentron canadum",
    "score": 3,
    "context": "Warm coastal structure and migration corridors",
    "rationale": "Cobia are conspicuous and regularly targeted around structure and during migrations, but their patchiness keeps them above common jacks and below wahoo.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Rachycentron-canadum",
        "claim": "Classifies Rachycentron canadum as Marine; brackish; reef-associated; oceanodromous ; depth range 0 - 1200 m . Subtropical; 17°C - 32°C ; 47°N - 37°S, 98°W - 166°E and documents its geographic range."
      }
    ]
  },
  {
    "rank": 28,
    "name": "Bonefish",
    "latin": "Albula vulpes",
    "score": 4,
    "context": "Western Atlantic and Caribbean shallow flats and lagoons",
    "rationale": "Albula vulpes can be a regular sight-fishing target on prime western Atlantic and Caribbean flats, but suitable shallow habitat, tides and deliberate presentation make encounters occasional overall; the restricted context avoids conflating Indo-Pacific bonefish species.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Albula vulpes",
        "url": "https://www.fishbase.se/summary/Albula-vulpes",
        "claim": "Corroborates shallow flats habitat while flagging unresolved historical distribution and species-complex treatment for Albula vulpes."
      },
      {
        "label": "American Fisheries Society — lingering taxonomic challenges in global bonefishes",
        "url": "https://biology.byu.edu/00000172-3294-d079-ab7e-72bfba1b0000/lingering-taxonomic-challenges-hinder-conservation-and-management-of-global-bonefishes",
        "claim": "Reviews the Albula vulpes species complex and the taxonomic separation of superficially similar bonefishes across ocean basins."
      },
      {
        "label": "Florida Museum — Bonefish",
        "url": "https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/albula-vulpes/",
        "claim": "Institutional species profile places western Atlantic Albula vulpes from the southeastern United States through the Bahamas, Caribbean and Brazil, with greatest regional abundance in southern Florida, the Bahamas and Bermuda."
      }
    ]
  },
  {
    "rank": 29,
    "name": "Golden Dorado",
    "latin": "Salminus brasiliensis",
    "score": 5,
    "context": "Paraná-Paraguay-Uruguay river systems",
    "rationale": "Golden dorado are established sport targets in their native rivers, but limited geography and migratory timing make them scarcer than peacock bass and less exceptional than remote reef specialists.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Salminus-brasiliensis",
        "claim": "Classifies Salminus brasiliensis as Freshwater; benthopelagic; potamodromous . Tropical and documents its geographic range."
      }
    ]
  },
  {
    "rank": 30,
    "name": "Cero Mackerel",
    "latin": "Scomberomorus regalis",
    "score": 3,
    "context": "Shallow western Atlantic reefs and coastal waters",
    "rationale": "Cero are accessible shallow-reef trolling fish in their regional range, less routine than barracuda but easier than wahoo.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Scomberomorus-regalis",
        "claim": "Classifies Scomberomorus regalis as Marine; reef-associated; oceanodromous ; depth range 1 - 20 m , usually 1 - ? m . Tropical; 41°N - 24°S, 99°W - 34°W and documents its geographic range."
      }
    ]
  },
  {
    "rank": 31,
    "name": "Giant Trevally",
    "latin": "Caranx ignobilis",
    "score": 5,
    "context": "Tropical Indo-Pacific reefs, atolls and passes",
    "rationale": "Giant trevally are established specialist targets in productive reef and atoll systems, but reaching suitable passes and locating patchy fish makes deliberate destination and tactic choice materially helpful; the score does not depend on trophy size or landing difficulty.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Caranx ignobilis",
        "url": "https://www.fishbase.se/summary/Caranx-ignobilis",
        "claim": "Corroborates the accepted identity, tropical Indo-Pacific distribution and reef-associated habitat of Caranx ignobilis."
      },
      {
        "label": "Fisheries Research — giant trevally catch-and-release recreational fishery",
        "url": "https://www.fecpl.ca/wp-content/uploads/2022/04/1-s2.0-S016578362200114X-main.pdf",
        "claim": "Primary study documents giant trevally as a growing tourism-based recreational target in a specialist Seychelles fly-fishing fishery."
      }
    ]
  },
  {
    "rank": 32,
    "name": "Rainbow Runner",
    "latin": "Elagatis bipinnulata",
    "score": 3,
    "context": "Tropical reef edges and offshore structure",
    "rationale": "Rainbow runners often school near shallow offshore structure, making them less routine than crevalle jacks but more accessible than giant trevally.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Elagatis-bipinnulata",
        "claim": "Classifies Elagatis bipinnulata as Marine; reef-associated; depth range 0 - 150 m , usually 2 - 10 m . Subtropical; 44°N - 41°S, 180°W - 180°E and documents its geographic range."
      }
    ]
  },
  {
    "rank": 33,
    "name": "Great Barracuda",
    "latin": "Sphyraena barracuda",
    "score": 2,
    "context": "Shallow tropical reefs, flats and mangroves",
    "rationale": "Great barracuda occupy accessible shallow habitats and are frequent incidental or targeted catches, placing them with common jacks below specialist flats fish.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Sphyraena-barracuda",
        "claim": "Classifies Sphyraena barracuda as Marine; brackish; reef-associated; depth range 0 - 100 m , usually 3 - 30 m . Subtropical; 42°N - 35°S, 180°W - 180°E and documents its geographic range."
      }
    ]
  },
  {
    "rank": 34,
    "name": "Mahi-Mahi",
    "latin": "Coryphaena hippurus",
    "score": 3,
    "context": "Warm offshore surface water and floating structure",
    "rationale": "Mahi-mahi are regular seasonal catches around weed lines and debris, but offshore access keeps them above coastal jacks and below wahoo.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Coryphaena-hippurus",
        "claim": "Classifies Coryphaena hippurus as Marine; brackish; pelagic-neritic; oceanodromous ; depth range 0 - 85 m , usually 5 - 10 m . Subtropical; 21°C - 30°C ; 50°N - 40°S, 180°W - 180°E and documents its geographic range."
      }
    ]
  },
  {
    "rank": 35,
    "name": "Atlantic Tarpon",
    "latin": "Megalops atlanticus",
    "score": 4,
    "context": "Warm Atlantic coasts, estuaries and passes",
    "rationale": "Tarpon are predictably encountered in seasonal hotspots and accessible inshore habitats, but migration timing keeps them above common jacks and below permit.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Megalops-atlanticus",
        "claim": "Classifies Megalops atlanticus as Marine; freshwater; brackish; reef-associated; anadromous ; depth range 0 - 40 m , usually 0 - 15 m . Subtropical; 10°C - 40°C ; 49°N - 44°S, 99°W - 14°E and documents its geographic range."
      }
    ]
  },
  {
    "rank": 36,
    "name": "Permit",
    "latin": "Trachinotus falcatus",
    "score": 5,
    "context": "Western Atlantic flats, channels and reefs",
    "rationale": "Permit occur in accessible shallows but are dispersed and usually require deliberate targeting, making them rarer than bonefish and far more reachable than oceanic sharks.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Trachinotus-falcatus",
        "claim": "Classifies Trachinotus falcatus as Marine; brackish; reef-associated; depth range 0 - 36 m , usually 0 - 30 m . Subtropical; 42°N - 25°S, 100°W - 30°W and documents its geographic range."
      }
    ]
  },
  {
    "rank": 37,
    "name": "Crevalle Jack",
    "latin": "Caranx hippos",
    "score": 2,
    "context": "Atlantic coastal shelf and estuaries",
    "rationale": "Crevalle jacks are broad, aggressive coastal catches with little specialist access, matching barracuda and below cobia.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Caranx-hippos",
        "claim": "Classifies Caranx hippos as Marine; brackish; pelagic-neritic; oceanodromous ; depth range 1 - 350 m , usually 1 - 200 m . Subtropical and documents its geographic range."
      }
    ]
  },
  {
    "rank": 38,
    "name": "Great White Shark",
    "latin": "Carcharodon carcharias",
    "score": 8,
    "context": "Temperate coastal and offshore waters worldwide, including seasonal Cape Cod hotspots",
    "rationale": "White sharks are globally distributed but relatively rare, and ordinary encounters cluster in specialist seasonal hotspots such as Cape Cod. Documented shore-angling interactions there show that the opportunity is not limited to exceptional one-off records, while the narrow and unusual access still supports very rare band 8.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Carcharodon carcharias",
        "url": "https://www.fishbase.se/summary/Carcharodon-carcharias",
        "claim": "Corroborates the accepted identity, worldwide distribution and broad coastal-to-oceanic habitat range of Carcharodon carcharias."
      },
      {
        "label": "NOAA Fisheries — White sharks and gray seals off Cape Cod",
        "url": "https://www.fisheries.noaa.gov/feature-story/together-again-white-sharks-and-gray-seals-cape-cod",
        "claim": "Reports that white sharks and gray seals share Cape Cod coastal waters in warmer months, describes white sharks as relatively rare and confirms that fishermen may hook and release them."
      },
      {
        "label": "Massachusetts Division of Marine Fisheries — shore-based shark-fishing regulations",
        "url": "https://www.mass.gov/news/new-regulations-for-shore-based-shark-fishing",
        "claim": "Documents several instances of anglers likely targeting white sharks from shore and identifies the Cape Cod shoreline area where white sharks are most commonly found."
      }
    ]
  },
  {
    "rank": 39,
    "name": "Porbeagle Shark",
    "latin": "Lamna nasus",
    "score": 6,
    "context": "Cold-temperate offshore waters with established British Isles recreational fisheries",
    "rationale": "A long-running British Isles recreational fishery recorded 1,883 porbeagle captures from 1960–2020, and anglers selectively targeted the species in identified areas. Encounters remain scarce and generally require specialist offshore shark-fishing access, but the documented fishery supports band 6 rather than genuinely rare band 7.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Lamna nasus",
        "url": "https://www.fishbase.se/summary/Lamna-nasus",
        "claim": "Corroborates the accepted identity and cold-temperate, pelagic-oceanic distribution of Lamna nasus."
      },
      {
        "label": "ICCAT Collective Volume — United Kingdom recreational porbeagle fishery, 1960–2020",
        "url": "https://www.iccat.int/Documents/CVSP/CV078_2021/n_9/CV078090001.pdf",
        "claim": "Primary analysis records 1,883 UK recreational porbeagle captures from 1960–2020, describes a sport fishery dating to the 1950s and documents areas where porbeagle were selectively targeted."
      }
    ]
  },
  {
    "rank": 40,
    "name": "Spinner Shark",
    "latin": "Carcharhinus brevipinna",
    "score": 4,
    "context": "Warm shallow coastal and reef waters, including the southeastern United States recreational shark fishery",
    "rationale": "Spinner sharks occupy accessible coastal water and are documented as commonly caught in the southeastern recreational shark fishery; location and shark-fishing tactics still matter, making them occasional at band 4, aligned with blue shark rather than incorrectly placed below it.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Carcharhinus brevipinna",
        "url": "https://www.fishbase.se/summary/Carcharhinus-brevipinna",
        "claim": "Corroborates the accepted identity, reef-associated habitat and shallow 0–100 m depth range of Carcharhinus brevipinna."
      },
      {
        "label": "New England Aquarium — recreational spinner-shark research",
        "url": "https://www.neaq.org/aquarium-scientists-investigate-effects-of-recreational-fishing-on-spinner-sharks/",
        "claim": "Institutional research report describes spinner sharks as one of the most common recreationally caught sharks in the Southeast and documents a NOAA-funded study of that fishery."
      }
    ]
  },
  {
    "rank": 41,
    "name": "Whale Shark",
    "latin": "Rhincodon typus",
    "score": 7,
    "context": "Seasonal warm-ocean feeding aggregations in coastal and shelf-edge hotspots",
    "rationale": "In appropriate seasonal aggregation areas, whale sharks return reliably and can gather in the hundreds, making vessel sightings repeatable. Because those opportunities remain confined to a small number of aggregation hotspots, the species is a rare band-7 encounter rather than very rare band 8.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Rhincodon typus",
        "url": "https://www.fishbase.se/summary/Rhincodon-typus",
        "claim": "Corroborates the accepted identity, warm-ocean distribution, aggregations exceeding 100 individuals and annual return to the same sites for Rhincodon typus."
      },
      {
        "label": "NOAA Fisheries — whale shark movements in the Gulf of Mexico",
        "url": "https://www.fisheries.noaa.gov/feature-story/new-publication-highlights-whale-shark-movements-gulf-mexico",
        "claim": "Reports more than 800 northern Gulf sightings from 1989–2016 and a seasonal summer-and-fall occurrence pattern."
      },
      {
        "label": "PLOS ONE — largest whale shark aggregation recorded in the Yucatán",
        "url": "https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0018994",
        "claim": "Primary study documents a seasonal Yucatán aggregation and up to 420 whale sharks counted in a single aerial survey during the 2009 Afuera event."
      }
    ]
  },
  {
    "rank": 42,
    "name": "Ocean Sunfish (Mola mola)",
    "latin": "Mola mola",
    "score": 4,
    "context": "Temperate and tropical open-ocean surface waters, especially seasonal coastal-offshore occurrence areas",
    "rationale": "Seasonal aerial-survey records and habitual surface behavior make Mola mola an occasional boat-angler encounter in suitable water; open-ocean access and patchy surface occurrence keep it less routine than flying fish, supporting band 4.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Mola mola",
        "url": "https://www.fishbase.se/summary/Mola-mola",
        "claim": "Corroborates the accepted identity, circumglobal oceanic range and habitual surface drifting or near-surface swimming behavior of Mola mola."
      },
      {
        "label": "Scientific Reports — abundance and seasonal distribution of Mola mola",
        "url": "https://www.nature.com/articles/s41598-017-02103-6",
        "claim": "Primary aerial surveys recorded 172 sightings comprising 181 individuals in summer and 72 single-individual sightings in winter in the northeast Atlantic."
      }
    ]
  },
  {
    "rank": 43,
    "name": "Great Hammerhead",
    "latin": "Sphyrna mokarran",
    "score": 6,
    "context": "Warm coastal and pelagic waters, including seasonal Florida shark and tarpon hotspots",
    "rationale": "Florida studies document repeated great hammerhead interactions at tarpon hotspots and hundreds of self-reported catches by shore-based shark anglers, ruling out a very-rare score; outside those specialist seasonal contexts, encounters remain scarce and usually require targeted access or tactics.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Sphyrna mokarran",
        "url": "https://www.fishbase.se/summary/Sphyrna-mokarran",
        "claim": "Corroborates the accepted identity and warm coastal-to-pelagic habitat of Sphyrna mokarran."
      },
      {
        "label": "Marine and Coastal Fisheries — Great Hammerhead and Tarpon spatial overlap",
        "url": "https://academic.oup.com/mcf/article/16/1/e210277/7811039",
        "claim": "Primary study documents non-random spatial overlap and repeated Great Hammerhead interactions with a Florida Keys recreational tarpon fishery; its 15.3% figure is for combined shark depredation and immediate postrelease predation, not Great Hammerheads alone."
      },
      {
        "label": "Marine and Coastal Fisheries — Florida shore-based shark angler survey",
        "url": "https://academic.oup.com/mcf/article/13/6/693/7819945?guestAccessKey=",
        "claim": "Primary survey of 856 Florida shore-based shark anglers records 309 self-reported Great Hammerhead catches among 9,617 sharks caught during the surveyed 12-month period."
      }
    ]
  },
  {
    "rank": 44,
    "name": "Thresher Shark",
    "latin": "Alopias vulpinus",
    "score": 5,
    "context": "Temperate coastal and offshore shelf waters, including Southern California nearshore nursery grounds",
    "rationale": "Common threshers support a directed Southern California recreational fishery and can move into accessible nearshore waters, but the opportunity is regional and seasonal enough that deliberate targeting materially helps; this is uncommon rather than specialist-scarce.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Alopias vulpinus",
        "url": "https://www.fishbase.se/summary/Alopias-vulpinus",
        "claim": "Corroborates the accepted identity and temperate-to-tropical coastal and oceanic range of the common thresher, Alopias vulpinus."
      },
      {
        "label": "Marine Biology — archival tagging of common thresher sharks off Southern California",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC3873052/",
        "claim": "Primary Marine Biology tagging study states that common threshers support a growing recreational fishery in California waters and documents movements of tagged sharks in the Southern California Bight."
      }
    ]
  },
  {
    "rank": 45,
    "name": "Tiger Shark",
    "latin": "Galeocerdo cuvier",
    "score": 6,
    "context": "Warm coastal, island and offshore waters, including Florida shore-based shark-fishing grounds",
    "rationale": "Tiger sharks are documented in Florida's shore-based shark fishery, but the same survey recorded fewer tiger-shark catches than great-hammerhead catches; the raw self-reported totals support a scarce, targeted encounter at band 6 without imposing a false ordering between the two same-band species, while spinner shark remains more accessible at band 4.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Galeocerdo cuvier",
        "url": "https://www.fishbase.se/summary/Galeocerdo-cuvier",
        "claim": "Corroborates the accepted identity, circumglobal warm-water range and coastal-to-offshore depth use of Galeocerdo cuvier."
      },
      {
        "label": "Marine and Coastal Fisheries — Florida shore-based shark angler survey",
        "url": "https://academic.oup.com/mcf/article/13/6/693/7819945?guestAccessKey=",
        "claim": "Primary survey of 856 Florida shore-based shark anglers reports 262 self-reported Tiger Shark catches and 309 Great Hammerhead catches among 9,617 sharks caught during the surveyed 12-month period."
      }
    ]
  },
  {
    "rank": 46,
    "name": "Flying Fish",
    "latin": "Exocoetidae",
    "score": 2,
    "context": "Warm-ocean surface waters worldwide",
    "rationale": "Flying-fish sightings can be routine from vessels in suitable seas even though hook catches are unusual, placing the family among common encounters rather than targeted gamefish.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "low",
    "sources": [
      {
        "label": "National Wildlife Federation — Flying Fish",
        "url": "https://www.nwf.org/Educational-Resources/Wildlife-Guide/Fish/Flying-Fish",
        "claim": "Describes roughly 40 species across tropical and temperate Atlantic, Pacific and Indian waters."
      }
    ]
  },
  {
    "rank": 47,
    "name": "Opah (Moonfish)",
    "latin": "Lampris guttatus",
    "score": 9,
    "context": "Deep pelagic waters of the North Atlantic, including the Mediterranean",
    "rationale": "Under the post-2018 species split, Lampris guttatus is the North Atlantic opah rather than the California and Hawaii Lampris species covered by Pacific fishery reports; verified rod-and-line records exist, but they are exceptional documented encounters, so score 9 is retained on taxon-matched evidence.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Zootaxa — taxonomic review of Lampris guttatus",
        "url": "https://www.mapress.com/zt/article/view/zootaxa.4413.3.9",
        "claim": "Primary taxonomic revision supports five species formerly subsumed under Lampris guttatus, restricts L. guttatus, resurrects L. lauta and describes three new Lampris species."
      },
      {
        "label": "FishBase — Lampris guttatus",
        "url": "https://www.fishbase.se/summary/Lampris-guttatus",
        "claim": "Flags the species-complex revision and identifies Lampris guttatus with the North Atlantic, including the Irish Sea, North Sea and Mediterranean; legacy global fields are explicitly under modification."
      },
      {
        "label": "Angling Trust — British Record Fish Committee sea-fish records",
        "url": "https://anglingtrust.net/wp-content/uploads/2025/06/BRFC_SEA_FISH_LISTINGS_June-23-2025-1.pdf",
        "claim": "Official British rod-caught record list documents a 128 lb Lampris guttatus caught from a boat in Mounts Bay in 1973, providing a taxon- and region-matched exceptional angling record."
      }
    ]
  },
  {
    "rank": 48,
    "name": "Peacock Bass",
    "latin": "Cichla ocellaris",
    "score": 3,
    "context": "Guianas rivers and established warm-water introductions, especially southeast Florida canals",
    "rationale": "Cichla ocellaris has a narrower native range than the incumbent context implied, but it is a regular deliberate catch in established warm-water fisheries; geographic and temperature limits keep it above ubiquitous and common freshwater species.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Cichla ocellaris",
        "url": "https://www.fishbase.se/summary/Cichla-ocellaris",
        "claim": "Places the accepted species in the Marowijne-to-Essequibo drainages of the Guianas rather than across tropical South American rivers generally."
      },
      {
        "label": "Florida Fish and Wildlife Conservation Commission — Butterfly Peacock",
        "url": "https://myfwc.com/wildlifehabitats/profiles/freshwater/butterfly-peacock/",
        "claim": "Documents the established Miami-Dade and Broward canal fishery, its availability to boat and bank anglers, and the cold- and salinity-limited Florida footprint."
      }
    ]
  },
  {
    "rank": 49,
    "name": "Wild Oscar",
    "latin": "Astronotus ocellatus",
    "score": 2,
    "context": "Amazon-Orinoco floodplains and introduced warm waters",
    "rationale": "Oscars occupy accessible freshwater habitats and are readily catchable where established, placing them near common sunfish rather than specialist river predators.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Astronotus-ocellatus",
        "claim": "Classifies Astronotus ocellatus as Freshwater; benthopelagic; pH range: 6.0 - 8.0; dH range: 5 - 19. Tropical; 22°C - 25°C ; 4°N - 15°S, 78°W - 47°W and documents its geographic range."
      }
    ]
  },
  {
    "rank": 50,
    "name": "Dwarf Lantern Shark",
    "latin": "Etmopterus perryi",
    "score": 10,
    "context": "Upper continental slopes off Colombia and Venezuela at roughly 283–439 metres",
    "rationale": "A tiny shark known only from a narrow deep continental-slope range hundreds of metres below ordinary fishing access is effectively beyond an ordinary angler encounter, exceeding every surface pelagic in contextual rarity.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Smithsonian Ocean — Dwarf Lantern Shark",
        "url": "https://ocean.si.edu/ocean-life/sharks-rays/dwarf-lantern-shark",
        "claim": "Places the species off northern South America at depths of 283–439 metres and notes that it has only rarely been observed."
      },
      {
        "label": "U.S. Fish and Wildlife Service — Etmopterus perryi",
        "url": "https://www.fws.gov/species/dwarf-lantern-shark-etmopterus-perryi",
        "claim": "Binds the common name Dwarf Lantern Shark to the exact scientific identity Etmopterus perryi."
      },
      {
        "label": "PubMed — Etmopterus perryi population study",
        "url": "https://pubmed.ncbi.nlm.nih.gov/33887072/",
        "claim": "Reports the long evidence gap after the species description and a later Colombian deep-water population study."
      }
    ]
  },
  {
    "rank": 51,
    "name": "Smallmouth Bass",
    "latin": "Micropterus dolomieu",
    "score": 1,
    "context": "North American lakes and rivers",
    "rationale": "A broad shallow freshwater range and major sport fishery make smallmouth bass a core ordinary catch, less rare than any habitat-specialist species here.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Micropterus-dolomieu",
        "claim": "Classifies Micropterus dolomieu as Freshwater; benthopelagic; potamodromous ; depth range 1 - 7 m . Subtropical; 9°C - 30°C ; 50°N - 33°N, 95°W - 63°W and documents its geographic range."
      }
    ]
  },
  {
    "rank": 52,
    "name": "Tiger Trout",
    "latin": "Salmo trutta × Salvelinus fontinalis",
    "score": 4,
    "context": "Selected cold-water stocked lakes and streams",
    "rationale": "Tiger trout can be routine soon after stocking but occur only in selected managed waters, making them less accessible than common bass and more encounterable than naturally scarce specialists.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "Nevada Department of Wildlife — Tiger Trout",
        "url": "https://www.ndow.org/species/tiger-trout/",
        "claim": "Explains that hatchery-produced tiger trout are stocked in selected northern Nevada lakes, reservoirs and streams for anglers."
      }
    ]
  },
  {
    "rank": 53,
    "name": "Black Sea Bass",
    "latin": "Centropristis striata",
    "score": 2,
    "context": "Northwest Atlantic reefs and wrecks",
    "rationale": "A managed recreational fishery on accessible structure makes black sea bass a regular catch, slightly less ubiquitous than scup but far below specialist offshore species.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Centropristis-striata",
        "claim": "Classifies Centropristis striata as Marine; reef-associated; oceanodromous ; depth range 1 - ? m . Temperate; 45°N - 25°N and documents its geographic range."
      },
      {
        "label": "NOAA Fisheries — Black Sea Bass",
        "url": "https://www.fisheries.noaa.gov/species/black-sea-bass",
        "claim": "Documents the active state and federal recreational fishery."
      }
    ]
  },
  {
    "rank": 54,
    "name": "Scup (Porgy)",
    "latin": "Stenotomus chrysops",
    "score": 1,
    "context": "Northwest Atlantic inshore and shelf schools",
    "rationale": "Scup support an ordinary seasonal recreational fishery and commonly school in accessible water, placing them in the deck’s routine-catch floor.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Stenotomus-chrysops",
        "claim": "Classifies Stenotomus chrysops as Marine; demersal; oceanodromous ; depth range 15 - ? m . Subtropical; 46°N - 25°N and documents its geographic range."
      },
      {
        "label": "NOAA Fisheries — Scup",
        "url": "https://www.fisheries.noaa.gov/species/scup",
        "claim": "Documents a recreational fishery managed with size, season and bag limits."
      }
    ]
  },
  {
    "rank": 55,
    "name": "Sea Robin",
    "latin": "Prionotus spp.",
    "score": 1,
    "context": "Warm and temperate sandy or muddy sea floors",
    "rationale": "Sea robins are widespread bottom-fishing encounters and frequent incidental catches, calibrated with scup rather than rarer specialist targets.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "Chesapeake Bay Program — Northern Sea Robin",
        "url": "https://www.chesapeakebay.net/discover/field-guide/entry/northern-searobin",
        "claim": "Documents a representative Prionotus sea robin as a bottom-feeder in Northwest Atlantic coastal waters."
      }
    ]
  },
  {
    "rank": 56,
    "name": "Little Skate",
    "latin": "Leucoraja erinacea",
    "score": 2,
    "context": "Northwest Atlantic sandy and gravel bottoms",
    "rationale": "Little skates are a dominant regional bottom-community member and fishery catch, but bottom-specific access makes them slightly less routine than scup or sea robins.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Leucoraja-erinacea",
        "claim": "Classifies Leucoraja erinacea as Marine; demersal; oceanodromous ; depth range 10 - 914 m . Temperate; 49°N - 33°N, 78°W - 59°W and documents its geographic range."
      },
      {
        "label": "NOAA Fisheries — Northeast Skate Complex",
        "url": "https://www.fisheries.noaa.gov/species/northeast-skate-complex/resources",
        "claim": "Identifies little skate as a primary Northeast skate fishery species harvested for bait."
      }
    ]
  },
  {
    "rank": 57,
    "name": "Summer Flounder (Fluke)",
    "latin": "Paralichthys dentatus",
    "score": 2,
    "context": "Northwest Atlantic bays and inner shelf",
    "rationale": "Summer flounder support a large, accessible seasonal recreational fishery, making them a regular catch above scup only for habitat and season dependence.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Paralichthys-dentatus",
        "claim": "Classifies Paralichthys dentatus as Marine; brackish; demersal; oceanodromous; depth range 10 - 183 m , usually ? - 37 m . Temperate; 45°N - 25°N, 81°W - 57°W and documents its geographic range."
      },
      {
        "label": "NOAA Fisheries — Summer Flounder",
        "url": "https://www.fisheries.noaa.gov/species/summer-flounder",
        "claim": "Documents the managed recreational summer flounder fishery."
      }
    ]
  },
  {
    "rank": 58,
    "name": "Brown Bullhead",
    "latin": "Ameiurus nebulosus",
    "score": 1,
    "context": "Shallow North American lakes, ponds and slow rivers",
    "rationale": "Brown bullheads are broad-ranging shallow-water fish caught with ordinary tackle, placing them at the routine freshwater floor with smallmouth bass.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Ameiurus-nebulosus",
        "claim": "Classifies Ameiurus nebulosus as Freshwater; demersal; potamodromous ; depth range 0 - 12 m . Subtropical; 0°C - 37°C ; 54°N - 25°N, 104°W - 61°W and documents its geographic range."
      }
    ]
  },
  {
    "rank": 59,
    "name": "Green Sunfish",
    "latin": "Lepomis cyanellus",
    "score": 1,
    "context": "Central North American streams, ponds and lakes",
    "rationale": "Green sunfish are widespread, shallow and readily caught, matching bullheads and smallmouth bass as core ordinary encounters.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Lepomis-cyanellus",
        "claim": "Classifies Lepomis cyanellus as Freshwater; benthopelagic; pH range: 7.0 - 7.5; dH range: 10 - 15. Subtropical; 18°C - 32°C ; 50°N - 26°N and documents its geographic range."
      }
    ]
  },
  {
    "rank": 60,
    "name": "Common Snook",
    "latin": "Centropomus undecimalis",
    "score": 3,
    "context": "Islamorada and Upper Keys–Everglades backcountry mangrove shorelines and channels; boat access improves coverage, with seasonal shifts in where fish hold",
    "rationale": "Islamorada fishery evidence describes common snook in mangrove backcountry and predictable structure use, so an ordinary angler in the right habitat has a regular opportunity; dependence on backcountry access and precise cover keeps the species above the common band.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Centropomus undecimalis",
        "url": "https://www.fishbase.se/summary/Centropomus-undecimalis",
        "claim": "Corroborates the accepted Common Snook identity and its use of coastal waters, estuaries and lagoons, usually at depths under 20 metres."
      },
      {
        "label": "Islamorada on the Fly — Snook Fishing in the Florida Keys",
        "url": "https://islamoradaonthefly.com/islamorada-and-florida-keys-snook-fishing/",
        "claim": "Describes Islamorada snook as backcountry fish that seek mangrove-shoreline cover and says 5–10 lb snook are common locally."
      }
    ]
  },
  {
    "rank": 61,
    "name": "Red Drum",
    "latin": "Sciaenops ocellatus",
    "score": 4,
    "context": "Upper Keys and Everglades backcountry flats, creeks and channel runoffs; available year-round, with cooler months favoring deeper channels; skiff or small boat preferred",
    "rationale": "Red drum are a recognized Upper Keys backcountry target and can be found year-round, with schools and singles available in the correct flats, creeks and channel habitat. The restricted geography and boat-dependent search make encounters occasional, but the local evidence is too productive for the uncommon band.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "Sport Fishing — Florida Keys fish for every season",
        "url": "https://www.sportfishingmag.com/florida-keys-fish-for-every-season/",
        "claim": "Reports that Upper Keys redfish cooperate year-round, describes December–February channel tactics, and notes heavily schooling fish during cold fronts."
      },
      {
        "label": "Florida Sportsman — How to Find Redfish in the Keys",
        "url": "https://www.floridasportsman.com/editorial/redfish-fishing-florida-keys/538520",
        "claim": "Describes redfish as a main Islamorada backcountry objective, with large schools moving onto Everglades banks and singles commonly found tailing in clear water."
      }
    ]
  },
  {
    "rank": 62,
    "name": "Spotted Seatrout",
    "latin": "Cynoscion nebulosus",
    "score": 3,
    "context": "Florida Keys backcountry seagrass basins from Flamingo to Key West; winter through spring; normally reached by skiff",
    "rationale": "Keys backcountry guides report excellent winter-through-spring fishing and schools in seagrass beds, making spotted seatrout a regular catch in the correct cool-season habitat rather than a year-round core Keys encounter.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Cynoscion nebulosus",
        "url": "https://www.fishbase.se/summary/Cynoscion-nebulosus",
        "claim": "Corroborates the accepted identity and association of Cynoscion nebulosus with shallow coastal waters and seagrass beds."
      },
      {
        "label": "Fish Key West Guides — Fishing for Spotted Trout in Key West",
        "url": "https://www.fishkeywestguides.com/fishing-for-spotted-trout-in-key-west/",
        "claim": "Reports excellent Keys backcountry trout fishing from winter through spring and describes guides locating schools in seagrass basins from Flamingo to Key West."
      }
    ]
  },
  {
    "rank": 63,
    "name": "Ladyfish",
    "latin": "Elops saurus",
    "score": 1,
    "context": "Key West channels, flats, mangrove edges, shallow bars and beaches; accessible from shore or a short inshore boat trip",
    "rationale": "Ladyfish occupy several readily accessible Key West inshore habitats and take ordinary lures or bait, making them a core ordinary encounter where present. The Elops saurus label carries a cryptic-species caveat because E. smithi overlaps in Florida and cannot be separated reliably by ordinary external appearance.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "Fish Key West — Fishing for Ladyfish",
        "url": "https://www.fishkeywest.com/species/fishing-for-ladyfish-in-key-west/",
        "claim": "Documents Key West ladyfish use of channels, mangrove banks, shallow bars, grass flats and beaches and describes ordinary lure and bait presentations."
      },
      {
        "label": "Zootaxa — A new species of ladyfish from the western Atlantic",
        "url": "https://www.mapress.com/zootaxa/2010/f/zt02346p041.pdf",
        "claim": "Establishes genetically distinct E. saurus and E. smithi lineages in Florida and explains the limited ordinary morphological separation."
      }
    ]
  },
  {
    "rank": 64,
    "name": "Florida Pompano",
    "latin": "Trachinotus carolinus",
    "score": 5,
    "context": "Key West backcountry shallows; schooling fish, but a specialist target best pursued deliberately with one of the few guides who understands the species' local habits",
    "rationale": "Key West Pro Guides says pompano have long been a well-kept secret of very few local guides and that most anglers have never seen, much less landed, one. Although a located school can provide fast action in the shallows, that Keys-specific encounter evidence makes deliberate specialist targeting materially helpful and supports the uncommon band rather than an ordinary occasional encounter.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Key West Pro Guides — Species: Pompano",
        "url": "https://www.keywestproguides.com/fishing-info/species",
        "claim": "The exact Pompano section identifies Trachinotus carolinus, says the fish have been a well-kept secret of very few Key West guides for years, states that most anglers have never seen or landed one, and describes deliberate backcountry and shallow-water targeting."
      },
      {
        "label": "Florida Fish and Wildlife Conservation Commission — Florida Pompano",
        "url": "https://myfwc.com/wildlifehabitats/profiles/saltwater/jacks/florida-pompano/",
        "claim": "Documents Florida pompano use of inshore and nearshore sandy-beach, oyster-bar and seagrass habitat and their tide- and temperature-driven movements."
      }
    ]
  },
  {
    "rank": 65,
    "name": "Tripletail",
    "latin": "Lobotes surinamensis",
    "score": 5,
    "context": "Florida Keys buoys, pilings, floating debris and other nearshore or offshore cover; spring through fall, especially warm months; active boat search required",
    "rationale": "Tripletail are scattered and not abundant in any one Keys location, but deliberate boat searching around floating or fixed cover can find them during the warm-season window. That material benefit from targeted searching fits the uncommon band without treating the species as genuinely rare.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Fish Key West — Tripletail",
        "url": "https://www.fishkeywest.com/species/tripletail/",
        "claim": "States that tripletail are not very abundant in any particular location, associates them with buoys, pilings, wrecks and floating debris, and places Florida occurrence mainly in spring, summer and fall."
      }
    ]
  },
  {
    "rank": 66,
    "name": "Sheepshead",
    "latin": "Archosargus probatocephalus",
    "score": 3,
    "context": "Bridge pilings and other encrusted structure, especially around Marathon and Key Largo; strongest from December through April; shore, pier or small-boat access",
    "rationale": "Sheepshead are a dependable cool-season structure fish around Marathon and Key Largo, but sharply uneven availability within the Keys—including low likelihood around Key West—makes them regular and geographically dependent rather than common Keys-wide. Bite detection and landing skill are excluded from the score.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "SaltwaterMecca — Complete Guide to Sheepshead Fishing in Florida",
        "url": "https://saltwatermecca.com/sheepshead-fishing-in-florida/",
        "claim": "Identifies Marathon and Key Largo as good Keys sheepshead areas with abundant bridge pilings and describes December–April as the easiest period for locating fish around structure."
      },
      {
        "label": "All Water Charters — Key West Fish Species",
        "url": "https://fishingtripkeywest.com/key-west-fish-species/",
        "claim": "A Key West operator lists sheepshead among species that are possible but unlikely around Key West, establishing strong within-Keys geographic dependence."
      }
    ]
  },
  {
    "rank": 67,
    "name": "Blacktip Shark",
    "latin": "Carcharhinus limbatus",
    "score": 3,
    "context": "Florida Keys coastal flats, channels, bays and nearshore water; available broadly with strongest guided concentrations in late winter and spring",
    "rationale": "Blacktip sharks are common in Florida coastal habitat and are readily available to Keys guides during seasonal concentrations. Appropriate tackle, handling and safety practices affect how anglers pursue them but do not make the biological encounter rare.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Florida Fish and Wildlife Conservation Commission — Blacktip Shark",
        "url": "https://myfwc.com/wildlifehabitats/profiles/saltwater/sharks/blacktip-shark/",
        "claim": "Officially describes blacktip sharks as common in Florida coastal waters, bays and estuaries."
      },
      {
        "label": "Sport Fishing — Florida Keys fish for every season",
        "url": "https://www.sportfishingmag.com/florida-keys-fish-for-every-season/",
        "claim": "Reports blacktip sharks readily available to Florida Keys guides from February through April."
      }
    ]
  },
  {
    "rank": 68,
    "name": "Bonnethead Shark",
    "latin": "Sphyrna tiburo",
    "score": 3,
    "context": "Florida Keys shallow sand, mud and seagrass flats; year-round; shore or flats-skiff access",
    "rationale": "Bonnetheads are abundant in nearshore Florida water and commonly occupy shallow flats, so they are regular encounters in appropriate Keys habitat. Local flats access and species identification matter, but neither makes the encounter scarce.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Florida Fish and Wildlife Conservation Commission — Bonnethead Shark",
        "url": "https://myfwc.com/wildlifehabitats/profiles/saltwater/sharks/bonnethead-shark/",
        "claim": "Describes bonnetheads as abundant in nearshore Florida waters and commonly seen over shallow sand and mud flats."
      },
      {
        "label": "Fishing Florida Keys — Lower Keys Flats Fishing",
        "url": "https://www.fishingfloridakeys.com/lower-keys-flats-fishing/",
        "claim": "Lists bonnethead sharks among the species encountered on Lower Keys flats trips."
      }
    ]
  },
  {
    "rank": 69,
    "name": "Atlantic Sharpnose Shark",
    "latin": "Rhizoprionodon terraenovae",
    "score": 3,
    "context": "Florida Keys coastal, bay and estuarine waters, including near-surf habitat",
    "rationale": "FWC calls the Atlantic sharpnose an abundant small coastal shark that is caught frequently and says it is common in bays and estuaries. The operator's Keys inventory confirms the local species context. That evidence supports a regular habitat-dependent encounter at score 3, without penalizing the shark for being less characteristic of flats than bonnetheads when flats are not its stated habitat.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Florida Fish and Wildlife Conservation Commission — Atlantic Sharpnose Shark",
        "url": "https://myfwc.com/wildlifehabitats/profiles/saltwater/sharks/atlantic-sharpnose-shark/",
        "claim": "Identifies Rhizoprionodon terraenovae, places it in coastal and near-surf waters and calls it common in bays and estuaries; crucially, FWC states that this abundant small coastal shark is caught frequently."
      },
      {
        "label": "Florida Keys Flats — Fish of the Florida Keys",
        "url": "https://floridakeysflats.com/fish-keys/",
        "claim": "Includes Atlantic Sharpnose Shark in the operator's Florida Keys fish inventory, supporting the local geographic context without being used as abundance evidence."
      }
    ]
  },
  {
    "rank": 70,
    "name": "Gray Snapper",
    "latin": "Lutjanus griseus",
    "score": 1,
    "context": "Florida Keys canals, mangroves, flats, bridges and reefs; available across seasons from shore or boat",
    "rationale": "Gray snapper are encountered frequently across an unusually broad set of accessible Keys habitats, from canals and flats to reefs, making them a core ordinary catch in suitable structure rather than merely a location-specific target.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Florida Fish and Wildlife Conservation Commission — Gray Snapper",
        "url": "https://myfwc.com/wildlifehabitats/profiles/saltwater/snapper/gray-snapper/",
        "claim": "Binds Gray Snapper to Lutjanus griseus and places the species in coastal structure including reefs, mangroves and seagrass."
      },
      {
        "label": "Main Attraction — Florida Keys Gray Snapper Facts",
        "url": "https://mainattraction.org/florida-keys-gray-snapper-facts/",
        "claim": "A Florida Keys operator says anglers encounter gray snapper frequently and describes their occurrence from canals and flats to reefs and open water."
      }
    ]
  },
  {
    "rank": 71,
    "name": "Yellowtail Snapper",
    "latin": "Ocyurus chrysurus",
    "score": 1,
    "context": "Florida Keys coral and patch reefs; accessible on ordinary reef trips where chumming is effective",
    "rationale": "Across the extensive Keys reef system, ordinary chumming can aggregate large yellowtail schools behind the boat, making yellowtail snapper a quintessential core reef encounter rather than a specialist or occasional catch.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Ocyurus chrysurus",
        "url": "https://www.fishbase.se/summary/Ocyurus-chrysurus.html",
        "claim": "Corroborates the accepted Yellowtail Snapper identity and its adult association with coastal coral reefs."
      },
      {
        "label": "Florida Sport Fishing — Staying Stealthy for Yellowtail",
        "url": "https://www.floridasportfishing.com/offshore/staying-stealthy-for-yellowtail-how-to-catch-the-big-ones/article_6fb3168d-4259-5407-8a0f-dcc0e97a148a.html",
        "claim": "Reports that anglers can readily chum up large schools of yellowtail snapper across much of the Florida Keys reef system."
      }
    ]
  },
  {
    "rank": 72,
    "name": "Mutton Snapper",
    "latin": "Lutjanus analis",
    "score": 3,
    "context": "Florida Keys reefs, wrecks and adjacent sand or grass; available year-round with the most consistent reef fishing during the summer spawning period",
    "rationale": "Mutton snapper can be caught consistently with the right reef or wreck presentation and are available year-round, but seasonal peaks and more specific bottom positioning keep them in the regular band above the schooling core snappers.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Lutjanus analis",
        "url": "https://www.fishbase.se/summary/Lutjanus-analis",
        "claim": "Corroborates the accepted Mutton Snapper identity and reef-associated habitat of Lutjanus analis."
      },
      {
        "label": "Main Attraction — Successful Mutton Snapper Fishing Trips",
        "url": "https://mainattraction.org/the-secret-to-successful-mutton-snapper-fishing-trips/",
        "claim": "A Florida Keys operator reports year-round reef and wreck catches, consistent results with the right technique, and a stronger summer spawning-period opportunity."
      }
    ]
  },
  {
    "rank": 73,
    "name": "Lane Snapper",
    "latin": "Lutjanus synagris",
    "score": 2,
    "context": "Middle Florida Keys shallow reef, vegetated sand and other suitable bottom habitat; seasonally variable but available on ordinary bottom-fishing trips",
    "rationale": "Lane snapper occupy ordinary reef and vegetated-sand bottom habitat and are one of the principal snapper species recruiting in the Middle Keys; broad suitable habitat supports a common-band calibration, while strong seasonal and annual recruitment variation keeps the claim contextual rather than universal.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Lutjanus synagris",
        "url": "https://www.fishbase.se/summary/Lutjanus-synagris.html",
        "claim": "Corroborates the accepted Lane Snapper identity and adult use of coral reefs and vegetated sandy bottom."
      },
      {
        "label": "Gulf and Caribbean Research — Snapper Recruitment in the Florida Keys",
        "url": "https://aquila.usm.edu/gcr/vol35/iss1/5/",
        "claim": "Primary study includes Lane Snapper among five snapper species recorded in 1,314 Middle Florida Keys seine samples and documents strong seasonal and interannual recruitment variation."
      }
    ]
  },
  {
    "rank": 74,
    "name": "Schoolmaster Snapper",
    "latin": "Lutjanus apodus",
    "score": 2,
    "context": "Florida Keys mangroves, seagrass margins, bridges and shallow coral reefs; year-round; shore or short-boat access",
    "rationale": "Schoolmaster snapper occupy shallow Keys nursery and reef habitat and are encountered with ordinary bait-fishing tactics from readily reached inshore and nearshore structure. Habitat specificity keeps them just above the ubiquitous floor, but neither specialist access nor rare timing is required.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Lutjanus apodus",
        "url": "https://www.fishbase.se/summary/Lutjanus-apodus.html",
        "claim": "Places adults in shallow warm coral-reef water and juveniles over sand, seagrass, mud and mangrove habitat at depths of 2–63 metres."
      },
      {
        "label": "Gulf and Caribbean Research — juvenile snapper recruitment in the Middle Florida Keys",
        "url": "https://aquila.usm.edu/gcr/vol35/iss1/5/",
        "claim": "Primary Middle Florida Keys monitoring documents recurring Schoolmaster recruitment and fine-scale juvenile habitat associations."
      },
      {
        "label": "Florida Fish and Wildlife Conservation Commission — Snappers",
        "url": "https://myfwc.com/fishing/saltwater/recreational/snappers/",
        "claim": "Lists Schoolmaster as an open year-round recreational snapper species in Florida, corroborating an ordinary active fishery rather than a specialist seasonal opportunity."
      }
    ]
  },
  {
    "rank": 75,
    "name": "Red Snapper",
    "latin": "Lutjanus campechanus",
    "score": 5,
    "context": "Florida Keys deep rocky bottom and wrecks, especially beyond 200 feet off Key West and around the Dry Tortugas; year-round presence; full-day offshore boat access",
    "rationale": "Red snapper are infrequent in the shallow water used by most Keys charters and require deliberate deep-water access, making them uncommon for an ordinary Keys angler. They are nevertheless reported abundant beyond 200 feet off Key West and increasingly encountered around the Dry Tortugas, so they are not scarce once suitable local habitat is reached; retention windows are excluded.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "SEDAR — Red Snapper Fishery Performance Report",
        "url": "https://sedarweb.org/documents/sedar-90-rd01-s73-rd14-red-snapper-fishery-performance-report-2020/",
        "claim": "Reports that Keys charter fleets rarely target red snapper because they lie mainly at 200–230 feet, while fishers report more encounters around the Dry Tortugas and abundance off Key West from beyond 200 to 500 feet."
      },
      {
        "label": "NOAA Fisheries — Red Snapper",
        "url": "https://www.fisheries.noaa.gov/species/red-snapper",
        "claim": "Corroborates the accepted identity and adult association with rocky bottoms, ledges, ridges and artificial structures across roughly 30–620 feet."
      }
    ]
  },
  {
    "rank": 76,
    "name": "Cubera Snapper",
    "latin": "Lutjanus cyanopterus",
    "score": 7,
    "context": "Highly localized Florida Keys deep wreck and reef structure, especially northern Key Largo spawning grounds from July to mid-September; specialist night or full-day boat trip",
    "rationale": "Florida Keys cubera opportunities are concentrated at very few known deep spawning sites and a narrow warm-season window, with deliberate heavy-structure tactics still offering no routine encounter. That combination makes cubera genuinely rare for ordinary anglers even in the relevant regional fishery.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Lutjanus cyanopterus",
        "url": "https://www.fishbase.se/summary/Lutjanus-cyanopterus",
        "claim": "Corroborates the accepted identity, 18–70 metre reef-associated habitat and apparent rarity in the Gulf of Mexico."
      },
      {
        "label": "George Poveromo — How to Catch Cubera Snapper",
        "url": "https://georgepoveromo.com/how_to_catch_cubera_snapper.html",
        "claim": "Describes the 220–250 foot northern Key Largo wreck as a rare spawning site and the July-to-mid-September aggregation as one of very few known regional concentrations."
      }
    ]
  },
  {
    "rank": 77,
    "name": "Hogfish",
    "latin": "Lachnolaimus maximus",
    "score": 5,
    "context": "Florida Keys reef and hardbottom with sea fans and rocky patches; strongest documented hook-and-line window in winter through March; targeted boat trip",
    "rationale": "Hogfish may be visible to divers, but they have historically been seldom caught on hook and line because their sand-sifting feeding behavior makes ordinary presentations less effective. Keys specialists can deliberately target them over the right winter hardbottom, placing the angling encounter in the uncommon rather than scarce band.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Florida Sportsman — Hogfish on the Hook",
        "url": "https://www.floridasportsman.com/editorial/hogfish-on-the-hook/400597",
        "claim": "Reports that hogfish historically were seldom caught on hook and line and documents a Marathon specialist targeting them over 25–35 foot rocky, sea-fan bottom from winter cold fronts through March."
      },
      {
        "label": "University of Florida IFAS Extension — Hogfish",
        "url": "https://blogs.ifas.ufl.edu/pascoco/2025/02/04/gulf-catchandcook-hogfish/",
        "claim": "Explains that sediment-digging feeding behavior makes hogfish more difficult to catch by typical hook and line and helps explain their frequent spearfishing capture."
      }
    ]
  },
  {
    "rank": 78,
    "name": "Black Grouper",
    "latin": "Mycteroperca bonaci",
    "score": 4,
    "context": "Atlantic-side Florida Keys coral heads, wrecks, ledges and live bottom; principally a boat fishery within roughly ten miles of the coast",
    "rationale": "Black grouper are an established target on several kinds of Atlantic-side Keys structure and productive grounds are reachable by ordinary offshore boats, but selecting the correct reef, wreck or ledge still makes encounters occasional rather than regular.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "NOAA Fisheries — Black Grouper",
        "url": "https://www.fisheries.noaa.gov/species/black-grouper",
        "claim": "Binds Black Grouper to Mycteroperca bonaci and documents Florida Keys rocky, coral and artificial reef habitat."
      },
      {
        "label": "Salt Water Sportsman — Black Grouper Fishing in the Florida Keys",
        "url": "https://www.saltwatersportsman.com/story/travel/black-grouper-fishing-in-the-florida-keys/",
        "claim": "Describes directed Keys fishing around Atlantic-side coral heads, wrecks, live bottom and ledges and notes that many grounds lie about ten miles offshore or closer."
      }
    ]
  },
  {
    "rank": 79,
    "name": "Red Grouper",
    "latin": "Epinephelus morio",
    "score": 4,
    "context": "Key West and lower Florida Keys bottom grounds, especially rocky, muddy and other productive bottom reached by boat",
    "rationale": "Red grouper are a normal component of the Key West bottom fishery, so deliberate fishing on productive bottom gives a realistic opportunity; dependence on boat access and selected bottom areas keeps the ordinary encounter occasional rather than regular.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Epinephelus morio",
        "url": "https://www.fishbase.se/summary/Epinephelus-morio.html",
        "claim": "Corroborates the accepted Red Grouper identity and states that adults occur mainly over rocky and muddy bottoms."
      },
      {
        "label": "Delph Fishing — Red Grouper Fishing in the Florida Keys",
        "url": "https://delphfishing.com/red-grouper-fishing-key-west-florida-keys/",
        "claim": "A Key West operator describes Red Grouper as a mainstay of the Florida Keys bottom fishery and Key West as its strongest Keys area."
      }
    ]
  },
  {
    "rank": 80,
    "name": "Gag Grouper",
    "latin": "Mycteroperca microlepis",
    "score": 5,
    "context": "Lower Keys Gulf-side grass bottom, ledges, reefs and wrecks; boat access and correct side of the island chain materially improve the chance",
    "rationale": "Gag grouper are most characteristic of the Gulf side and use several bottom structures there, so deliberate selection of region and habitat materially helps; that restricted practical opportunity makes them uncommon in the Keys context without treating the fish as intrinsically rare.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Mycteroperca microlepis",
        "url": "https://www.fishbase.se/summary/Mycteroperca-microlepis",
        "claim": "Corroborates the accepted Gag Grouper identity and identifies it as the most common grouper on rocky ledges in the eastern Gulf."
      },
      {
        "label": "Delph Fishing — Gag Grouper Fishing in the Florida Keys",
        "url": "https://delphfishing.com/gag-grouper-fishing-key-west-florida-keys/",
        "claim": "A Key West operator says gag grouper are most common in the Gulf of Mexico and occur from shallow grass bottom to ledges, reefs and wrecks."
      }
    ]
  },
  {
    "rank": 81,
    "name": "Scamp",
    "latin": "Mycteroperca phenax",
    "score": 6,
    "context": "Deeper ledges, high-relief rocky bottom and reef habitat off Florida and the Keys; specialist boat access is normally required",
    "rationale": "Scamp are targetable by dedicated bottom fishermen, but their characteristic 30–100 metre ledge and high-relief habitat puts much of the opportunity beyond ordinary short-trip access; this makes the Keys encounter scarce because of depth and access, not conservation status or fish size.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Mycteroperca phenax",
        "url": "https://www.fishbase.se/summary/Mycteroperca-phenax.html",
        "claim": "Corroborates the accepted Scamp identity, a 30–100 metre depth range, and use of ledges and high-relief rocky or coral bottom off Florida."
      },
      {
        "label": "Delph Fishing — Scamp Grouper Fishing in the Florida Keys",
        "url": "https://delphfishing.com/scamp-grouper-fishing-key-west-florida-keys/",
        "claim": "A Keys offshore operator binds Scamp to Mycteroperca phenax and documents a directed bottom-fishing opportunity in the Key West and Dry Tortugas fishery."
      }
    ]
  },
  {
    "rank": 82,
    "name": "Yellowfin Grouper",
    "latin": "Mycteroperca venenosa",
    "score": 7,
    "context": "Florida Keys tropical reef habitat; possible year-round; full-day mixed reef trip",
    "rationale": "Yellowfin grouper occur in Florida Keys reef habitat but remain unusual individual catches rather than routine mixed-grouper targets. A capable full-day charter can reach appropriate water, yet the ordinary angler encounter remains genuinely rare.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "PeerJ — Age and growth of Yellowfin Grouper",
        "url": "https://peerj.com/articles/1099/",
        "claim": "The species-specific study binds Mycteroperca venenosa and documents its western Atlantic range through the Florida Keys."
      },
      {
        "label": "South Florida Reefs — Yellowfin Grouper",
        "url": "https://reefguide.org/keys/yellowfingrouper.html",
        "claim": "Provides a species-specific South Florida and Florida Keys reef record for Mycteroperca venenosa."
      },
      {
        "label": "USA Today Outdoors — Rare Yellowfin Grouper catch off Florida",
        "url": "https://ftw.usatoday.com/story/sports/outdoors/2024/07/09/tax-man-collects-portion-rare-yellowfin-grouper-caught-off-florida/74338531007/",
        "claim": "Reports a Florida guide describing a caught Yellowfin Grouper as a very rare local catch."
      }
    ]
  },
  {
    "rank": 83,
    "name": "Goliath Grouper",
    "latin": "Epinephelus itajara",
    "score": 3,
    "context": "Key West wrecks, high-relief structure, bridge pilings and mangrove ledges; encounters are possible year-round when those habitats are visited",
    "rationale": "Around Key West, adults occur on many suitable wrecks and large structures while juveniles are easy to locate along mangrove ledges, making encounters regular in the stated habitat. Legal status, retention, fish size and landing difficulty are excluded from this score.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "Florida Museum — Goliath Grouper",
        "url": "https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/goliath-grouper/",
        "claim": "Binds Goliath Grouper to Epinephelus itajara and documents mangrove juvenile habitat plus caves, wrecks, ledges and patch reefs as adult refuge or spawning structure."
      },
      {
        "label": "Fish Key West — Goliath Grouper",
        "url": "https://www.fishkeywest.com/species/goliath-grouper/",
        "claim": "Reports Goliath Grouper on nearly any sufficiently high-relief Key West wreck or structure and describes juveniles as easy to find along mangrove ledges and drop-offs."
      }
    ]
  },
  {
    "rank": 84,
    "name": "Gray Triggerfish",
    "latin": "Balistes capriscus",
    "score": 3,
    "context": "Florida Keys hard-bottom, reef and ledge habitat reached by private, charter or headboat; observed Keys for-hire catches were mostly in water shallower than 20 metres",
    "rationale": "The Florida Museum describes Balistes capriscus as abundant in nearshore and offshore hard-bottom, reef and ledge habitat. Gray-triggerfish-specific SEDAR evidence directly documents recreational catches in the Florida Keys, defined as Monroe County, and reports that more than 80 percent of observed Keys charter- and headboat-caught fish were taken in less than 20 metres of water. Together these support a regular score-3 encounter with habitat and boat-access dependence.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Florida Museum — Gray Triggerfish",
        "url": "https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/gray-triggerfish/",
        "claim": "Binds Gray Triggerfish to Balistes capriscus and describes it as abundant in nearshore and offshore hard-bottom, reef and ledge habitat."
      },
      {
        "label": "SEDAR 82-DW13 — Florida Atlantic Coast Gray Triggerfish Recreational Fishery",
        "url": "https://sedarweb.org/documents/sedar-82-dw13-descriptions-of-floridas-atlantic-coast-gray-triggerfish-balistes-capriscus-recreational-fishery-assessed-using-fishery-dependent-survey-data/",
        "claim": "Uses Gray Triggerfish catch data from private, charter and headboat fleets; defines the Florida Keys region as Monroe County and reports that more than 80 percent of observed Keys charter and headboat encounters occurred in water shallower than 20 metres."
      }
    ]
  },
  {
    "rank": 85,
    "name": "White Grunt",
    "latin": "Haemulon plumierii",
    "score": 1,
    "context": "Key West shore-to-outer-reef structure and offshore hard bottom, especially water shallower than 80 feet",
    "rationale": "White grunt occupy a broad, accessible depth and habitat range around Key West, and local charter observations report many fish per angler; this supports a core ordinary-catch score without relying on retention or culinary value.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Haemulon plumierii",
        "url": "https://www.fishbase.se/summary/Haemulon-plumierii.html",
        "claim": "Corroborates the accepted White Grunt identity and reef-associated ecology of Haemulon plumierii."
      },
      {
        "label": "Offshore Hustler — Key West Grunt aka White Grunt",
        "url": "https://offshorehustler.com/fishid/white-grunt.php",
        "claim": "A Key West charter source places White Grunt from shore to the outer reef and offshore hard bottom, says they are most abundant above 80 feet, and reports average catches of roughly 15–20 fish per angler."
      }
    ]
  },
  {
    "rank": 86,
    "name": "Jolthead Porgy",
    "latin": "Calamus bajonado",
    "score": 4,
    "context": "Florida Keys reef edges, hardbottom and wreck structure; year-round; half-day to six-hour bottom-fishing trip",
    "rationale": "Jolthead porgy are established Florida reef fish represented in recreational catches, but they are occasional members of a mixed bottom-fishing catch rather than a core target. Choosing suitable reef or hardbottom habitat materially helps without requiring specialist deep-water access.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "Florida Fish and Wildlife Conservation Commission — Jolthead Porgy",
        "url": "https://myfwc.com/wildlifehabitats/profiles/saltwater/porgy/jolthead-porgy/",
        "claim": "Binds Calamus bajonado and places the species in Florida coastal water to about 150 feet."
      },
      {
        "label": "PeerJ — Jolthead Porgy age, growth and reproduction",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC5592901/",
        "claim": "Species-specific Florida research analysed 635 Jolthead Porgy from commercial and recreational fisheries."
      },
      {
        "label": "Florida Keys Flats — Fish of the Florida Keys",
        "url": "https://floridakeysflats.com/fish-keys/",
        "claim": "Includes Jolthead Porgy in the operator's Florida Keys fish inventory."
      }
    ]
  },
  {
    "rank": 87,
    "name": "Blue Runner",
    "latin": "Caranx crysos",
    "score": 1,
    "context": "Florida Keys bays, backcountry, bridges, nearshore structure, reefs, wrecks and offshore weed lines; accessible from shore or boat",
    "rationale": "Blue runners occur across the Keys from bays to offshore weed lines and form schools around common structure such as piers, reefs and wrecks, giving ordinary anglers dependable opportunities across multiple access modes.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Florida Fish and Wildlife Conservation Commission — Blue Runner",
        "url": "https://myfwc.com/wildlifehabitats/profiles/saltwater/jacks/blue-runner/",
        "claim": "Binds Blue Runner to Caranx crysos and documents young fish schooling near floating objects or structure."
      },
      {
        "label": "Fishing Key West — Blue Runner",
        "url": "https://key-west-fishing.link/blue-runner.htm",
        "claim": "A local charter source reports blue runners throughout the Florida Keys from bays and backcountry to offshore weed lines."
      },
      {
        "label": "Florida Sport Fishing — Blue Runner vs. Goggle Eye",
        "url": "https://www.floridasportfishing.com/offshore/blue-runner-vs-goggle-eye/article_bbf00bd5-1c93-5ba8-abeb-67491f217284.html",
        "claim": "Describes schooling blue runners occupying seawalls, inlets, piers, nearshore reefs, wrecks and ledges along Florida coasts."
      }
    ]
  },
  {
    "rank": 88,
    "name": "Spanish Mackerel",
    "latin": "Scomberomorus maculatus",
    "score": 3,
    "context": "Florida Keys reef and nearby surface waters during the cool-season arrival of mackerel schools, especially on winter reef trips",
    "rationale": "Spanish mackerel form fast-moving schools and spend winter off Florida, while the Keys operator reports mackerel schools appearing as water cools and Spanish mackerel being caught on winter reef trips. The same operator explicitly says Spanish mackerel are not caught nearly as often as Cero and Kings. That local within-season qualifier rules out the common band but supports a regular, season- and habitat-dependent score of 3.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "Main Attraction — Mackerel Fishing in the Florida Keys",
        "url": "https://mainattraction.org/mackerel-fishing-in-the-florida-keys/",
        "claim": "Reports mackerel schools appearing throughout the Florida Keys as water cools, describes winter reef trips, and states that Spanish mackerel are not caught nearly as often as Cero and Kings."
      },
      {
        "label": "NOAA Fisheries — Spanish Mackerel",
        "url": "https://www.fisheries.noaa.gov/species/spanish-mackerel",
        "claim": "Binds Spanish Mackerel to Scomberomorus maculatus and documents large fast-moving schools, temperature-driven migration, winter occurrence off Florida, and use of open water, reefs and shallow estuaries."
      }
    ]
  },
  {
    "rank": 89,
    "name": "Greater Amberjack",
    "latin": "Seriola dumerili",
    "score": 4,
    "context": "Florida Keys deep reefs and wrecks, including productive winter wreck fishing; normally reached by boat",
    "rationale": "Greater amberjack are an established target directly over Keys wrecks and can be hooked reliably when productive structure is reached, but deep-water boat access and the need to select the right wreck make the ordinary encounter occasional rather than regular. Fighting and landing difficulty are excluded.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishBase — Seriola dumerili",
        "url": "https://www.fishbase.se/summary/Seriola-dumerili",
        "claim": "Corroborates the accepted Greater Amberjack identity and adult association with deep seaward reefs."
      },
      {
        "label": "Main Attraction — Wintertime Wreck Fishing in the Florida Keys",
        "url": "https://mainattraction.org/winter-wreck-fishing-florida-keys/",
        "claim": "A Florida Keys operator describes Greater Amberjack as a wreck target taken directly on or above the structure during local winter wreck trips."
      }
    ]
  },
  {
    "rank": 90,
    "name": "Almaco Jack",
    "latin": "Seriola rivoliana",
    "score": 5,
    "context": "Selected deep Atlantic-side Key West wrecks and reefs; boat access and deliberate jig or live-bait fishing are required",
    "rationale": "Almaco jack are realistic targets on selected deep Key West wrecks, but only some structures hold them in useful numbers and offshore access is required; deliberate deep-structure fishing materially improves the chance, fitting the uncommon band.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "NOAA Fisheries — Almaco Jack",
        "url": "https://www.fisheries.noaa.gov/species/almaco-jack",
        "claim": "Binds Almaco Jack to Seriola rivoliana, gives a 15–110 metre depth range, associates the species with reef structure, and notes incidental angler catches while targeting amberjack and other reef fish."
      },
      {
        "label": "Key West Pro Guides — Species: Almaco Jack",
        "url": "https://www.keywestproguides.com/fishing-info/species",
        "claim": "A Key West guide identifies Almaco Jack on deep Atlantic-side wrecks, notes that only some wrecks hold more than Greater Amberjack, and describes jigging or small live baits as the directed methods."
      }
    ]
  },
  {
    "rank": 91,
    "name": "African Pompano",
    "latin": "Alectis ciliaris",
    "score": 6,
    "context": "Key West deep wrecks and rocky offshore structure; year-round; full-day specialist boat trip",
    "rationale": "African pompano are recognised Key West deep-wreck catches, but reaching them requires offshore structure, deliberate live-bait or jig tactics and a specialist boat day. The access burden makes the encounter scarce without making the fish exceptionally rare in suitable water.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Fish Key West — African Pompano",
        "url": "https://www.fishkeywest.com/species/african-pompano/",
        "claim": "States that African Pompano are often caught around deep wrecks and rocky outcroppings in Key West."
      },
      {
        "label": "Florida Sport Fishing — African Pompano species spotlight",
        "url": "https://www.floridasportfishing.com/offshore/species-spotlight-african-pompano/article_fa76fbde-e0ba-11ee-8cc6-bb77cab7e680.html",
        "claim": "Describes anglers deliberately targeting African Pompano over offshore wrecks with live bait and jigs."
      },
      {
        "label": "U.S. Fish and Wildlife Service — Alectis ciliaris",
        "url": "https://www.fws.gov/species/african-pompano-alectis-ciliaris",
        "claim": "Binds the common name African Pompano to the exact scientific identity Alectis ciliaris."
      }
    ]
  },
  {
    "rank": 92,
    "name": "Vermilion Snapper",
    "latin": "Rhomboplites aurorubens",
    "score": 4,
    "context": "Florida Keys deeper reef, ledge and hardbottom habitat, chiefly 60–180 feet; year-round; offshore reef charter",
    "rationale": "Vermilion snapper are abundant schooling fish over suitable deeper bottom, but reaching and holding over that offshore habitat limits ordinary Keys access. The resulting opportunity is occasional at the destination scale even though the fish are not rare once the correct reef or ledge is reached.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "NOAA Fisheries — Vermilion Snapper",
        "url": "https://www.fisheries.noaa.gov/species/vermilion-snapper",
        "claim": "Places vermilion snapper at 60–400 feet, most abundantly shallower than 180 feet, commonly over shelf-edge rock, gravel or sand in large schools."
      },
      {
        "label": "Gulf of Mexico Fishery Management Council — Vermilion Snapper",
        "url": "https://gulfcouncil.org/species/vermilion-snapper-fishing-regulations/",
        "claim": "Describes vermilion snapper as abundant over deeper rocky reef, gravel and sand bottom, with adults forming large schools."
      }
    ]
  },
  {
    "rank": 93,
    "name": "Silk Snapper",
    "latin": "Lutjanus vivanus",
    "score": 6,
    "context": "Florida Keys deep rocky ledges and slope habitat, generally about 300–600 feet; possible year-round; full-day specialist deep-drop trip",
    "rationale": "Silk snapper are common in very deep south Florida habitat and respond to standard deep-drop baits, but electric-reel or equivalent specialist boat access is normally required to reach them. The scarcity lies in access and tactics rather than rarity of the fish in appropriate water, matching band 6.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Florida Fish and Wildlife Conservation Commission — Silk Snapper",
        "url": "https://myfwc.com/wildlifehabitats/profiles/saltwater/snapper/silk-snapper/",
        "claim": "Describes silk snapper as common offshore over rocky ledges in very deep water and most common in south Florida."
      },
      {
        "label": "FishBase — Lutjanus vivanus",
        "url": "https://www.fishbase.se/summary/Lutjanus-vivanus",
        "claim": "Places silk snapper on deep reef habitat at 90–242 metres, usually 90–140 metres, and identifies greatest abundance around the Antilles and Bahamas."
      },
      {
        "label": "Salt Water Sportsman — Deep Dropping 101",
        "url": "https://www.saltwatersportsman.com/deep-dropping-101/",
        "claim": "Lists silk snapper among established Florida deep-drop species and describes effective ordinary deep-drop baits and specialist depths."
      }
    ]
  },
  {
    "rank": 94,
    "name": "Blackfin Snapper",
    "latin": "Lutjanus buccanella",
    "score": 6,
    "context": "Florida Keys offshore sandy or rocky ledges, chiefly around 200–300 feet; possible year-round; specialist deep-bottom boat trip",
    "rationale": "Blackfin snapper are common Caribbean deep-ledge fish and occur shallower than several other deep-drop species, but ordinary Keys anglers still need offshore boat access and specialized bottom-fishing tactics. That makes them scarce by practical access, not exceptional or intrinsically rare in appropriate habitat.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Gulf of Mexico Fishery Management Council — Blackfin Snapper",
        "url": "https://gulfcouncil.org/species/blackfin-snapper-fishing-regulations/",
        "claim": "Describes blackfin snapper as very common in the Caribbean, especially the Antilles, with adults preferring sandy or rocky ledges at roughly 197–295 feet."
      },
      {
        "label": "Florida Museum of Natural History — Blackfin Snapper",
        "url": "https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/blackfin-snapper/",
        "claim": "Places adults over offshore sandy and rocky ledges at 200–300 feet and describes the species as common throughout the Caribbean."
      }
    ]
  },
  {
    "rank": 95,
    "name": "Queen Snapper",
    "latin": "Etelis oculatus",
    "score": 7,
    "context": "Florida Keys deep slope and coral habitat, commonly 600–900 feet when deliberately targeted; fish feed year-round, with summer and fall usually providing the calmer conditions needed for a dedicated deep-drop trip.",
    "rationale": "Queen snapper requires unusually deep, current-sensitive access and deliberate searching for mobile schools, so it is genuinely rare for an ordinary angler. It is nevertheless an established and repeatable Florida Keys target rather than a very-rare one-off, making band 7 more coherent than band 8.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "NOAA Fisheries — queen snapper depth and coral habitat",
        "url": "https://www.fisheries.noaa.gov/feature-story/queen-snapper-fish-live-45-years-and-use-deep-sea-corals-habitat",
        "claim": "NOAA documents Etelis oculatus at depths of 100–500 metres (330–1,640 feet) and describes research linking queen snapper assemblages with deep-sea coral habitat."
      },
      {
        "label": "Main Attraction — Florida Keys queen snapper targeting",
        "url": "https://mainattraction.org/all-about-queen-snapper-florida-keys-fish-facts/",
        "claim": "The Florida Keys operator normally searches 600–900 feet, reports year-round feeding, and identifies summer and fall as the best practical window because weather is calmer."
      }
    ]
  },
  {
    "rank": 96,
    "name": "Snowy Grouper",
    "latin": "Hyporthodus niveatus",
    "score": 6,
    "context": "Florida Keys holes, trenches, ledges and humps around 500–800 feet; a specialist deep-drop trip of at least about seven hours with electric reels and chicken rigs.",
    "rationale": "Snowy grouper is inaccessible to an ordinary casual trip because it requires offshore deep-drop access and specialist presentation. However, it is one of the most common targets on the appropriate Keys deep-drop trip, which fits the specialist-access band 6 better than band 7's rarity even in appropriate water.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishingBooker — Florida Keys deep-drop fishery",
        "url": "https://fishingbooker.com/blog/deep-sea-fishing-in-the-florida-keys/",
        "claim": "The Keys guide says specialist electric equipment is normally used and names snowy and yellowedge groupers as the most common deep-drop targets."
      },
      {
        "label": "Main Attraction — Keys deep-drop methods",
        "url": "https://mainattraction.org/the-secret-to-successful-deep-drop-fishing/",
        "claim": "The operator finds snowy grouper on holes, trenches, ledges and humps in 500–800 feet, catches them on chicken rigs, and recommends at least a seven-hour deep-drop charter."
      }
    ]
  },
  {
    "rank": 97,
    "name": "Golden Tilefish",
    "latin": "Lopholatilus chamaeleonticeps",
    "score": 6,
    "context": "Florida Keys deep mud or sand bottom, typically targeted by a full-day specialist deep-drop with heavy or electric tackle; suitable burrow habitat may occur from roughly 250 to 1,500 feet.",
    "rationale": "Golden tilefish requires deep-water access, heavy presentation and deliberate selection of soft burrow bottom, placing it beyond ordinary casual fishing. Because it is an established, repeatable target once a specialist trip reaches the correct bottom, band 6 is better than band 7's genuinely rare encounter in appropriate water.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "NOAA Fisheries — golden tilefish habitat",
        "url": "https://www.fisheries.noaa.gov/species/golden-tilefish",
        "claim": "NOAA places golden tilefish in 250–1,500 feet and documents mud- or sand-sediment burrows, with vertical burrows the common habitat type."
      },
      {
        "label": "Sweet Enuf Charters — Florida Keys deep-drop guide",
        "url": "https://www.sweetenufcharters.com/florida-keys-deep-dropping-fishing-ultimate-guide/",
        "claim": "The Keys operator describes golden tilefish on muddy bottom in deep water and treats them as a deliberate deep-drop target using specialist equipment."
      }
    ]
  },
  {
    "rank": 98,
    "name": "Blueline Tilefish",
    "latin": "Caulolatilus microps",
    "score": 6,
    "context": "Florida Keys irregular deep bottom, rock ledges and humps, commonly around 450–700 feet; full-day specialist deep-drop access, sometimes reachable with conventional tackle at the shallower end.",
    "rationale": "Blueline tilefish still requires offshore deep-water access and deliberate bottom presentation, but it is shallower and more accessible than the golden tilefish and queen snapper contexts. That is a specialist-access catch at 6, not a genuinely rare encounter at 7.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "NOAA Fisheries — blueline tilefish",
        "url": "https://www.fisheries.noaa.gov/species/blueline-tilefish",
        "claim": "NOAA confirms the species identity and a recreational rod-and-reel fishery for blueline tilefish."
      },
      {
        "label": "Sweet Enuf Charters — Florida Keys blueline tilefish",
        "url": "https://www.sweetenufcharters.com/florida-keys-deep-dropping-fishing-ultimate-guide/",
        "claim": "The Keys guide places blueline tilefish on ledges and humps in about 450–700 feet, materially shallower than the most extreme deep-drop targets."
      }
    ]
  },
  {
    "rank": 99,
    "name": "Yellowedge Grouper",
    "latin": "Hyporthodus flavolimbatus",
    "score": 6,
    "context": "Florida Keys deep humps and hardbottom, with documented targeting around 600–630 feet; chicken-rig fishing on a specialist deep-drop trip of at least about seven hours.",
    "rationale": "Yellowedge grouper demands deep offshore access and specialist tackle, so it remains scarce to an ordinary casual angler. Yet Keys fishery evidence names it with snowy grouper as a most-common deep-drop target and documents a repeatable depth and rig, making 6 more coherent than either the original 9 or Opus's 7.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "FishingBooker — Florida Keys deep-drop targets",
        "url": "https://fishingbooker.com/blog/deep-sea-fishing-in-the-florida-keys/",
        "claim": "The guide identifies snowy and yellowedge groupers as the most common targets on Keys deep-drop trips using specialist equipment."
      },
      {
        "label": "Main Attraction — yellowedge grouper method",
        "url": "https://mainattraction.org/the-secret-to-successful-deep-drop-fishing/",
        "claim": "The Keys operator reports catching yellowedge grouper with a chicken rig on small humps in 600–630 feet and recommends a minimum seven-hour deep-drop charter."
      }
    ]
  },
  {
    "rank": 100,
    "name": "Zander",
    "latin": "Sander lucioperca",
    "score": 3,
    "context": "Amsterdam Lakes — open-lake channel edges; late June–November; half-day boat trip, with sonar/guidance strongly improving odds.",
    "rationale": "A managed core predator and practical boat target, but depth, location and boat access keep it above ubiquitous shore species.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Wageningen Marine Research stock overview",
        "url": "https://research.wur.nl/en/publications/bestandsoverzicht-van-snoekbaars-baars-blankvoorn-en-brasem-in-he-6/",
        "claim": "Zander is one of the four key IJsselmeer/Markermeer species covered by the stock assessment."
      },
      {
        "label": "Markermeer angling guide",
        "url": "https://hengelhero.nl/vissen-op-het-markermeer/",
        "claim": "The guide places summer zander on deeper channels and recommends bottom-presented shads and boat tactics."
      }
    ]
  },
  {
    "rank": 101,
    "name": "European Perch",
    "latin": "Perca fluviatilis",
    "score": 1,
    "context": "Amsterdam Lakes — dyke rip-rap and harbour moles; July–October, especially warm August stone banks.",
    "rationale": "Perch is among the monitored lake staples and is a very high-targetability shore fish once a mobile shoal is found.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "WMR long-term lake monitoring",
        "url": "https://www.vliz.be/imisdocs/publications/370770.pdf",
        "claim": "The reviewed 1989–2020 IJsselmeer/Markermeer monitoring places perch among the most frequently caught species."
      }
    ]
  },
  {
    "rank": 102,
    "name": "Northern Pike",
    "latin": "Esox lucius",
    "score": 3,
    "context": "Amsterdam Lakes — Gouwzee weed beds, reed edges and marina mouths; strongest September–March, workable early/late in summer.",
    "rationale": "A regular local predator in the right shallow, vegetated habitat, but less universal than perch and usually needs lure fishing from a small boat or suitable bank.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Markermeer angling guide",
        "url": "https://hengelhero.nl/vissen-op-het-markermeer/",
        "claim": "The guide identifies extensive plant beds as pike hunting habitat and describes catches as attractive but earned."
      }
    ]
  },
  {
    "rank": 103,
    "name": "Asp",
    "latin": "Leuciscus aspius",
    "score": 5,
    "context": "Amsterdam Lakes, within the species' broader Dutch range in connected lakes and canals; late May to late September; target visible surface hunts with long, accurate casts and fast-moving lures.",
    "rationale": "Asp is established in connected Dutch lakes and canals but remains an uncommon deliberate target in the Amsterdam Lakes scope. Its conspicuous surface feeding windows can be brief, and accurate fast-lure presentation materially improves the chance of contact, fitting band 5. Hengelhero is used only for generic asp season and tactics, not as evidence for an Amsterdam dyke or rip-rap venue.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "RAVON — asp distribution in Dutch connected waters",
        "url": "https://www.ravon.nl/vissen/roofblei/",
        "claim": "RAVON reports asp in all major Dutch rivers and their connected waters, including lakes and canals."
      },
      {
        "label": "Hengelhero — generic asp season and tactics only",
        "url": "https://hengelhero.nl/vissen-op-roofblei/",
        "claim": "The tactics guide supports a late-May to late-September window, visible surface hunting, and long, accurate casting with tightly worked lures; it is not used as Amsterdam venue evidence."
      }
    ]
  },
  {
    "rank": 104,
    "name": "Ide",
    "latin": "Leuciscus idus",
    "score": 4,
    "context": "Amsterdam Lakes and connected waters, especially harbour mouths, channel influence and stony margins; May–October with location and roaming-group timing important.",
    "rationale": "Ide is established in large connected Dutch waters and is a plausible Markermeer catch, but its river-channel affinity and roaming groups make it materially less dependable than core lake shoal fish. An occasional, location-sensitive score of 4 is the best fit.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "RAVON — ide profile",
        "url": "https://www.ravon.nl/vissen/winde/",
        "claim": "RAVON describes ide as fairly common in major Dutch rivers and connected waters, with adults mainly in slower lower-river main channels and connected waters."
      },
      {
        "label": "Sportvisbrigade — Markermeer coarse fishing",
        "url": "https://www.sportvisbrigade.nl/vissen-in-de-regio/noord-holland/vissen-op-het-markermeer/",
        "claim": "The Markermeer angling guide explicitly includes ide among summer coarse-fish groups that can move through and consume a baited swim."
      }
    ]
  },
  {
    "rank": 105,
    "name": "Silver Bream",
    "latin": "Blicca bjoerkna",
    "score": 3,
    "context": "Amsterdam Lakes and Markermeer shore zones, including stone, reed and fore-shore habitats; monitoring over 2011–2020 places silver bream among the ten most-caught shore species.",
    "rationale": "Silver bream is a regular Markermeer shore-zone fish rather than merely an occasional record. Habitat and identification still matter, so band 3 is preferable to the ubiquitous or common bands used for the most dependable lake staples.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Wageningen Marine Research — Rijkswater fish monitoring through 2020",
        "url": "https://www.vliz.be/imisdocs/publications/370770.pdf",
        "claim": "WMR report C096/21 lists kolblei among the ten species most caught along Markermeer shores during the preceding decade and says it is relatively more common there than along IJsselmeer shores."
      }
    ]
  },
  {
    "rank": 106,
    "name": "Common Bream",
    "latin": "Abramis brama",
    "score": 2,
    "context": "Amsterdam Lakes sheltered silty bays, harbours and calm corners; especially productive in summer with ordinary feeder, waggler or baited-swim tactics.",
    "rationale": "Common bream is a core monitored Markermeer species and local guides describe summer shoals as readily catchable from suitable sheltered water. It is common with ordinary tactics but habitat-specific enough not to require score 1.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Wageningen Marine Research — IJsselmeer/Markermeer stock overview",
        "url": "https://research.wur.nl/en/publications/bestandsoverzicht-van-snoekbaars-baars-blankvoorn-en-brasem-in-he-6/",
        "claim": "The WUR report specifically assesses common bream as one of four principal IJsselmeer/Markermeer fish stocks."
      },
      {
        "label": "Sportvisbrigade — Markermeer coarse-fishing guide",
        "url": "https://www.sportvisbrigade.nl/vissen-in-de-regio/noord-holland/vissen-op-het-markermeer/",
        "claim": "The guide says Markermeer bream are excellent summer catches and describes groups of bream rapidly consuming a baited swim."
      },
      {
        "label": "Van Ginkel Hengelsport — Markermeer bream locations",
        "url": "https://vanginkelhengelsport.nl/blog/beste-vislocaties-markermeer-ijsselmeer/",
        "claim": "The local guide describes dense bream shoals in calm Markermeer bays and documents feeder tactics with groundbait and maize."
      }
    ]
  },
  {
    "rank": 107,
    "name": "Roach",
    "latin": "Rutilus rutilus",
    "score": 1,
    "context": "Amsterdam Lakes — marinas, harbour walls and sheltered corners; year-round, easiest May–September.",
    "rationale": "A staple harbour catch and the lowest-threshold ordinary family target on simple float gear.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Wageningen Marine Research stock overview",
        "url": "https://research.wur.nl/en/publications/bestandsoverzicht-van-snoekbaars-baars-blankvoorn-en-brasem-in-he-6/",
        "claim": "Roach is one of the four key IJsselmeer/Markermeer species covered by the stock assessment."
      }
    ]
  },
  {
    "rank": 108,
    "name": "Rudd",
    "latin": "Scardinius erythrophthalmus",
    "score": 4,
    "context": "Amsterdam Lakes — Markermeer reed, fore-shore and shallow Gouwzee weed habitat. Rudd is a decade-scale Markermeer shore-monitoring species, but location matters because most of the shoreline is stone and earlier monitoring found it sparse or absent there.",
    "rationale": "Rudd is better evidenced than an uncertain band-5 bonus: C096/21 places it among the ten species most caught along Markermeer shores over the preceding decade and says it is comparatively more common there than along IJsselmeer shores. However, 2007–2009 monitoring concentrated catches at reed and fore-shore habitat and found almost none at stone shores, which dominate the lake. That combination fits the location-sensitive occasional band 4 rather than band 3 or 5.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "Wageningen Marine Research C096/21 — Markermeer shore monitoring",
        "url": "https://www.vliz.be/imisdocs/publications/370770.pdf",
        "claim": "C096/21 lists rietvoorn among the ten species most caught along Markermeer shores during the preceding decade, calls it comparatively more common there than along IJsselmeer shores, and notes that most Markermeer shoreline is stone."
      },
      {
        "label": "Wageningen Marine Research C037/10 — rudd habitat catches",
        "url": "https://edepot.wur.nl/136326",
        "claim": "Appendix 6.6.1 records Markermeer rudd at 5.6, 8.7 and 14.1 fish per hectare at reed shores in 2007–2009 and 16.8 at fore-shore in 2007, versus 0.5, 0 and 0 at stone shores."
      },
      {
        "label": "Natura 2000 — Gouwzee charophyte habitat",
        "url": "https://www.natura2000.nl/gebieden/flevoland/markermeer-ijmeer",
        "claim": "The official area profile states that the southern Gouwzee contains the country's largest area of charophyte vegetation with sterkranswier."
      }
    ]
  },
  {
    "rank": 109,
    "name": "Tench",
    "latin": "Tinca tinca",
    "score": 6,
    "context": "Amsterdam Lakes and Markermeer vegetated-shore scope, especially shallow Gouwzee charophyte habitat. The habitat is plausible for tench, but WMR shore monitoring recorded no tench in any Markermeer habitat in 2007–2009 and reported tench only in IJsselmeer in 2010.",
    "rationale": "The earlier local-presence premise misattributed IJsselmeer detections to Markermeer. WMR describes tench as a fish of small waters rich in submerged vegetation, while its cited surveys provide no Markermeer detection across four consecutive years. Keeping the current Markermeer scope therefore makes tench a scarce, habitat-dependent encounter and supports band 6 rather than 5.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "Wageningen Marine Research C037/10 — Markermeer and IJsselmeer shore tables",
        "url": "https://edepot.wur.nl/136326",
        "claim": "Appendix 6.6.1 records zero tench in every sampled Markermeer shore habitat in 2007, 2008 and 2009; the non-zero 2007 and 2008 records are in appendix 6.6.2 for IJsselmeer."
      },
      {
        "label": "Wageningen Marine Research C041/11 — tench habitat and lake attribution",
        "url": "https://edepot.wur.nl/167477",
        "claim": "C041/11 describes tench as living in small waters with rich submerged vegetation and states that in 2010 tench was caught only in IJsselmeer."
      },
      {
        "label": "Natura 2000 — Gouwzee charophyte habitat",
        "url": "https://www.natura2000.nl/gebieden/flevoland/markermeer-ijmeer",
        "claim": "The official profile documents extensive charophyte vegetation in the southern Gouwzee, including the country's largest area with sterkranswier."
      }
    ]
  },
  {
    "rank": 110,
    "name": "Common Carp",
    "latin": "Cyprinus carpio",
    "score": 5,
    "context": "Amsterdam Lakes — windward banks and sheltered harbour corners; May–October; half-day or longer after pre-baiting.",
    "rationale": "A genuine summer target, but the local guide says pre-baiting is nearly essential, making it uncommon for an ordinary unplanned session.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Markermeer angling guide",
        "url": "https://hengelhero.nl/vissen-op-het-markermeer/",
        "claim": "The guide states that pre-baiting is almost indispensable and recommends wind-affected margins, reed edges and hard spots."
      }
    ]
  },
  {
    "rank": 111,
    "name": "Wels Catfish",
    "latin": "Silurus glanis",
    "score": 8,
    "context": "Amsterdam Lakes — deep harbour/channel edges on warm June–September nights; heavy specialist tackle.",
    "rationale": "Wels occur in greater Amsterdam, but lake density is unknown and there is no established Markermeer fishery; even the best summer window remains a lottery ticket.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "low",
    "sources": [
      {
        "label": "AT5 Amsterdam wels report",
        "url": "https://www.at5.nl/artikelen/185087/ryhfshgs",
        "claim": "The report says only a few wels are caught each year in Amsterdam waters."
      },
      {
        "label": "RAVON 2026 Netherlands wels review",
        "url": "https://natuurtijdschriften.nl/pub/1034252/RAVON2026028001004.pdf",
        "claim": "The national review grounds the species’ expansion context while leaving local Markermeer density uncertain."
      }
    ]
  },
  {
    "rank": 112,
    "name": "Round Goby",
    "latin": "Neogobius melanostomus",
    "score": 1,
    "context": "Amsterdam Lakes — basalt rip-rap and harbour walls; May–October; tiny worm bait between stones.",
    "rationale": "An invasive dominant of hard banks and a top-ten monitoring species; in suitable structure it is one of the most approachable ordinary catches.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Nature Today Markermeer goby report",
        "url": "https://www.naturetoday.com/intl/nl/nature-reports/message/?msg=18766",
        "claim": "The report documents the spectacular expansion of round goby in the Markermeer."
      },
      {
        "label": "WMR long-term lake monitoring",
        "url": "https://www.vliz.be/imisdocs/publications/370770.pdf",
        "claim": "The reviewed monitoring places gobies among the frequent lake records."
      }
    ]
  },
  {
    "rank": 113,
    "name": "Ruffe",
    "latin": "Gymnocephalus cernua",
    "score": 1,
    "context": "Amsterdam Lakes — harbour bottoms and open-lake bottom; year-round; usually worm-bait bycatch.",
    "rationale": "The single most frequently recorded fish in the long-term lake survey and a steady incidental bait catch, so contextual encounter rarity is minimal.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "WMR long-term lake monitoring",
        "url": "https://www.vliz.be/imisdocs/publications/370770.pdf",
        "claim": "The 1989–2020 IJsselmeer/Markermeer monitoring identifies ruffe as the most frequently recorded species."
      }
    ]
  },
  {
    "rank": 114,
    "name": "European Seabass",
    "latin": "Dicentrarchus labrax",
    "score": 3,
    "context": "North Sea near Amsterdam — Zandvoort/IJmuiden surf and piers; June–October, dawn or moving tide.",
    "rationale": "A regular summer shore target and locally well known, but mobile schools and tide/light dependence keep a hook-up from being routine.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "IJmuiden pier guide",
        "url": "https://www.ijmuiden.nl/en/piers/",
        "claim": "The official visitor page says the piers see substantial seabass fishing."
      },
      {
        "label": "De Strandvisser summer pier guide",
        "url": "https://www.destrandvisser.nl/videopag/zomervissenpier.php",
        "claim": "The guide describes seabass as a popular Dutch summer pier target and sets out dedicated tactics."
      }
    ]
  },
  {
    "rank": 115,
    "name": "Atlantic Mackerel",
    "latin": "Scomber scombrus",
    "score": 1,
    "context": "North Sea near Amsterdam — IJmuiden summer charters and passing pier shoals; mid-May–September.",
    "rationale": "The flagship family charter catch: operators actively locate shoals, and multiple fish on one drop are ordinary in season.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Visserij Vetje IJmuiden trips",
        "url": "https://vetje.nl/diensten/",
        "claim": "The operator states that mackerel fishing runs from mid-May to end-September and boats search for shoals."
      }
    ]
  },
  {
    "rank": 116,
    "name": "Atlantic Horse Mackerel",
    "latin": "Trachurus trachurus",
    "score": 2,
    "context": "North Sea near Amsterdam — piers, harbour structure and mackerel charters; July–September, often dusk.",
    "rationale": "A regular warm-season catch on small feathers or sabikis and explicitly common at IJmuiden piers, with moderate seasonal dependence.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "IJmuiden pier guide",
        "url": "https://www.ijmuiden.nl/en/piers/",
        "claim": "The official page lists horse mackerel among fish commonly pursued from the piers."
      },
      {
        "label": "Beet summer boat-fishing calendar",
        "url": "https://beet.nl/zeevissen-vanaf-een-boot/",
        "claim": "The guide describes horse mackerel as a recurring summer catch around Dutch wreck and boat fishing."
      }
    ]
  },
  {
    "rank": 117,
    "name": "Garfish",
    "latin": "Belone belone",
    "score": 3,
    "context": "North Sea near Amsterdam — IJmuiden piers, upper water column; May–August, strongest before the season tails off.",
    "rationale": "A normal seasonal pier target with dedicated float tactics, but a shorter window and mobile surface shoals make it less assured than mackerel.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "De Strandvisser summer pier guide",
        "url": "https://www.destrandvisser.nl/videopag/zomervissenpier.php",
        "claim": "The summer pier guide treats garfish as a dedicated warm-season target alongside mackerel and seabass."
      }
    ]
  },
  {
    "rank": 118,
    "name": "Whiting",
    "latin": "Merlangius merlangus",
    "score": 2,
    "context": "North Sea near Amsterdam from IJmuiden piers, beach surf and anchor trips; principally October–March, with ordinary bottom bait and anchor tactics.",
    "rationale": "Whiting is a normal cold-season shore and anchor catch in the stated local fishery. Because the rarity semantics already assume the appropriate season, summer absence cannot justify score 3; ordinary access and routine catches support 2.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "IJmuiden official pier guide",
        "url": "https://www.ijmuiden.nl/en/piers/",
        "claim": "The official visitor guide explicitly lists whiting among fish pursued from the IJmuiden piers."
      },
      {
        "label": "Visserij Vetje — IJmuiden anchor trips",
        "url": "https://vetje.nl/diensten/",
        "claim": "The local operator lists whiting among the ordinary catches on its anchored trips."
      }
    ]
  },
  {
    "rank": 119,
    "name": "Pouting",
    "latin": "Trisopterus luscus",
    "score": 2,
    "context": "North Sea wrecks reached from IJmuiden, using ordinary local wreck-fishing presentations around structure.",
    "rationale": "Pouting is listed as a normal IJmuiden wreck catch, and a broader Dutch boat-fishing guide says it is consistently available on wrecks alongside mackerel and horse mackerel. In the appropriate wreck context it is a common encounter with ordinary tactics, supporting band 2 without relying on the unsupported claim that it is routinely caught straight down the pier wall.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Sportvisserij IJmuiden — wreck-fishing catches",
        "url": "https://sportvisserijijmuiden.nl/",
        "claim": "The IJmuiden operator names steenbolk alongside cod, saithe and sea bass among fish found on North Sea wreck trips."
      },
      {
        "label": "Beet — Dutch boat-fishing calendar",
        "url": "https://beet.nl/zeevissen-vanaf-een-boot/",
        "claim": "The Dutch angling guide says mackerel, horse mackerel and steenbolk are consistently available on wrecks."
      }
    ]
  },
  {
    "rank": 120,
    "name": "Atlantic Cod",
    "latin": "Gadus morhua",
    "score": 4,
    "context": "North Sea near Amsterdam on offshore wrecks; principally October–May on a full-day IJmuiden wreck charter.",
    "rationale": "Cod requires the right season, wreck location and full-day boat access, so it is not an ordinary casual shore catch. Within that exact charter context it is the usual catch, supporting 4 for location- and access-dependent encounters rather than 5 based on excluded stock or fish-size reasoning.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Visserij Vetje — IJmuiden wreck trips",
        "url": "https://vetje.nl/diensten/",
        "claim": "The operator runs wreck fishing from October through May and states that the fish usually caught there is cod."
      },
      {
        "label": "Valkyrie — North Sea wreck catches",
        "url": "https://www.valkyriezeehengelsport.nl/wrakvissen-2/",
        "claim": "The wreck operator names cod, pollack and whiting as its principal wreck catches and notes that it travels to distant wrecks to improve the chance of a catch."
      }
    ]
  },
  {
    "rank": 121,
    "name": "Pollack",
    "latin": "Pollachius pollachius",
    "score": 5,
    "context": "North Sea near Amsterdam on offshore wrecks; a full-day specialist wreck charter, with October–May access from IJmuiden and other seasonal opportunities on suitable wrecks.",
    "rationale": "Pollack is a principal wreck species rather than a merely scarce alternative, but deliberate offshore wreck access still materially improves the chance for an ordinary angler. Score 5 preserves that access and targeting penalty without falsely describing it as scarce in the proper fishery.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Valkyrie — North Sea wreck fishing",
        "url": "https://www.valkyriezeehengelsport.nl/wrakvissen-2/",
        "claim": "The operator explicitly lists pollack with cod and whiting as the principal catches on its wreck trips."
      },
      {
        "label": "Visserij Vetje — IJmuiden wreck trips",
        "url": "https://vetje.nl/diensten/",
        "claim": "The IJmuiden operator lists pollack among fish found around wrecks and documents its October–May wreck-trip format."
      }
    ]
  },
  {
    "rank": 122,
    "name": "Saithe",
    "latin": "Pollachius virens",
    "score": 6,
    "context": "North Sea wrecks reached from IJmuiden, especially deeper offshore structure requiring a dedicated wreck trip.",
    "rationale": "Saithe requires offshore wreck access and is not an ordinary shore catch near Amsterdam, but an IJmuiden operator explicitly lists it among its named wreck-trip catches. That is a scarce specialist encounter at band 6, not a very-rare encounter at band 8.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Sportvisserij IJmuiden — koolvis on wreck trips",
        "url": "https://sportvisserijijmuiden.nl/",
        "claim": "The local operator explicitly lists koolvis among cod, pouting and sea bass found on its North Sea wreck-fishing trips."
      },
      {
        "label": "FishBase — Pollachius virens",
        "url": "https://www.fishbase.se/summary/Pollachius-virens",
        "claim": "FishBase identifies Pollachius virens as a marine demersal, oceanodromous species with a reported depth range of 37–364 metres."
      }
    ]
  },
  {
    "rank": 123,
    "name": "Ling",
    "latin": "Molva molva",
    "score": 8,
    "context": "Deep offshore North Sea rocky bottoms and wrecks; adults chiefly at roughly 300–400 metres, requiring extended specialist access from the Dutch coast.",
    "rationale": "Adult ling inhabit deep hard bottom and wrecks, are scarce or nearly absent across large parts of the North Sea, and are only very rarely recorded as young fish along the Dutch coast. Even in the most appropriate reachable context, this remains a very rare, deep-water encounter at band 8.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "NDFF Verspreidingsatlas — Molva molva",
        "url": "https://www.verspreidingsatlas.nl/V126461",
        "claim": "The Dutch atlas places adults on hard bottom at 300–400 metres or deeper, often in wrecks, says large adults are scarce or virtually absent in much of the North Sea, and reports young ling only very rarely along the Dutch coast."
      },
      {
        "label": "FishBase — Molva molva",
        "url": "https://www.fishbase.se/summary/Molva-molva",
        "claim": "FishBase identifies ling as a demersal species usually found at 100–400 metres and mainly on rocky bottom in deep water."
      }
    ]
  },
  {
    "rank": 124,
    "name": "European Flounder",
    "latin": "Platichthys flesus",
    "score": 2,
    "context": "North Sea near Amsterdam — estuary-mouth surf, beach and pier; May–October, especially a rising tide.",
    "rationale": "A dependable summer bottom fish and a normal anchor catch, so in suitable sandy/estuarine habitat it is common rather than scarce.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "Visserij Vetje anchor trips",
        "url": "https://vetje.nl/diensten/",
        "claim": "The IJmuiden operator lists flounder/bot among normal anchor-trip catches."
      },
      {
        "label": "Beet Dutch sea-angling guide",
        "url": "https://beet.nl/zeevissen-vanaf-een-boot/",
        "claim": "The guide treats flounder as a frequent Dutch coastal flatfish target."
      }
    ]
  },
  {
    "rank": 125,
    "name": "European Plaice",
    "latin": "Pleuronectes platessa",
    "score": 3,
    "context": "North Sea near Amsterdam — offshore sand and anchor charters; best October–May, with some autumn shore fish.",
    "rationale": "A regular seasonal boat target, but it needs appropriate sand/anchor access and is less immediate than flounder or dab from shore.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Visserij Vetje anchor trips",
        "url": "https://vetje.nl/diensten/",
        "claim": "The IJmuiden operator lists plaice/schol among expected anchor-trip catches."
      }
    ]
  },
  {
    "rank": 126,
    "name": "Common Dab",
    "latin": "Limanda limanda",
    "score": 2,
    "context": "North Sea near Amsterdam on IJmuiden piers, clean sand and anchor grounds; strongest in the cooler part of the year with ordinary bottom rigs.",
    "rationale": "Dab is shore-accessible at IJmuiden, an expected anchor catch, and can occur in high numbers in its appropriate window. Those converging local fishery signals support common encounter score 2 rather than 3.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "IJmuiden official pier guide",
        "url": "https://www.ijmuiden.nl/en/piers/",
        "claim": "The official page lists dab among species fished from the IJmuiden piers."
      },
      {
        "label": "TotalFishing — Noordpier dab report",
        "url": "https://www.totalfishing.nl/laatste-nieuws/articles/lucky-luc-op-zout-69-schar-terug-op-noordpier-en-haringsessie-ijmuiden",
        "claim": "The report documents a strong returning dab fishery directly from the Noordpier at IJmuiden."
      },
      {
        "label": "Visserij Vetje — anchor catches",
        "url": "https://vetje.nl/diensten/",
        "claim": "The IJmuiden operator lists dab first among the fish anglers can catch on anchor trips."
      }
    ]
  },
  {
    "rank": 127,
    "name": "Common Sole",
    "latin": "Solea solea",
    "score": 3,
    "context": "North Sea near Amsterdam — beach surf after dusk; May–September.",
    "rationale": "A regular warm-season night target on simple bottom rigs, but nocturnal timing and sandy-gully placement keep it season/habitat dependent.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Beet Dutch boat/shore season guide",
        "url": "https://beet.nl/zeevissen-vanaf-een-boot/",
        "claim": "The guide states that common sole can be caught well in summer and treats it as a normal seasonal target."
      }
    ]
  },
  {
    "rank": 128,
    "name": "Turbot",
    "latin": "Scophthalmus maximus",
    "score": 6,
    "context": "Dutch North Sea sandy, rocky or mixed bottom at selected coastal sites and offshore banks; most effectively approached by a deliberate boat drift over the correct ground.",
    "rationale": "Turbot occurs in the regional habitat but is treated by a Dutch shore guide as bycatch at specific locations rather than a routine catch. Deliberate location choice and boat-drift presentation materially improve the odds, supporting the scarce specialist band 6 without relying on an unsupported August–October or 8–10-hour claim.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Scophthalmus maximus",
        "url": "https://www.fishbase.se/summary/Scophthalmus-maximus",
        "claim": "FishBase identifies turbot as a demersal fish of sandy, rocky or mixed bottoms, with a reported depth range of 20–70 metres."
      },
      {
        "label": "Van Ginkel Hengelsport — Dutch shore-fishing guide",
        "url": "https://vanginkelhengelsport.nl/blog/beginnen-zeevissen-pier-strand/",
        "claim": "The Dutch coastal guide classifies turbot, brill and pouting as bycatch at specific locations rather than year-round staple catches."
      },
      {
        "label": "TotalFishing — directed turbot boat-drift method",
        "url": "https://www.totalfishing.nl/laatste-nieuws/articles/tarbot-vissen-vanaf-de-boot-op-de-langelandsbaelt-in-denemarken-deel-2",
        "claim": "The angling guide documents deliberate boat drifting over selected bottom as an effective turbot method and notes that brill is taken on the same presentation."
      }
    ]
  },
  {
    "rank": 129,
    "name": "Brill",
    "latin": "Scophthalmus rhombus",
    "score": 6,
    "context": "Dutch North Sea sandy or mixed bottom at selected coastal sites and offshore banks; most effectively approached on the same deliberate boat drifts used for turbot.",
    "rationale": "Brill shares turbot's location-sensitive bottom habitat and appears locally as bycatch at specific sites rather than a dependable catch. No source supports making it easier to encounter than turbot, so equal specialist access and encounter evidence support the same scarce band 6.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "FishBase — Scophthalmus rhombus",
        "url": "https://www.fishbase.se/summary/Scophthalmus-rhombus",
        "claim": "FishBase identifies brill as a demersal fish of sandy or mixed bottoms, with a reported depth range of 5–50 metres."
      },
      {
        "label": "Van Ginkel Hengelsport — Dutch shore-fishing guide",
        "url": "https://vanginkelhengelsport.nl/blog/beginnen-zeevissen-pier-strand/",
        "claim": "The Dutch coastal guide classifies brill, turbot and pouting as bycatch at specific locations rather than routine staple catches."
      },
      {
        "label": "TotalFishing — shared turbot and brill boat-drift method",
        "url": "https://www.totalfishing.nl/laatste-nieuws/articles/tarbot-vissen-vanaf-de-boot-op-de-langelandsbaelt-in-denemarken-deel-2",
        "claim": "The angling guide documents directed bottom drifting for turbot and explicitly reports brill on the same boat presentation."
      }
    ]
  },
  {
    "rank": 130,
    "name": "Tub Gurnard",
    "latin": "Chelidonichthys lucerna",
    "score": 4,
    "context": "Nearby North Sea mixed-species boat fishing in the Amsterdam destination scope; a gurnard is a possible bonus among special catches, with no species-specific venue or month asserted.",
    "rationale": "The available source refers to gurnards only generically, placing ponen among special catches and describing a nice gurnard as requiring a little luck. That supports an occasional bonus encounter at band 4, not a routine band-2 catch. No tub-gurnard-specific frequency, venue or prime-month claim is made.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "low",
    "sources": [
      {
        "label": "Beet — generic gurnard bonus framing in Dutch boat fishing",
        "url": "https://beet.nl/zeevissen-vanaf-een-boot/",
        "claim": "Beet refers only to gurnards generically: ponen are grouped among bijzondere soorten on wrecks, and the summer overview says a nice gurnard may appear met een beetje geluk; it does not identify tub gurnard specifically."
      }
    ]
  },
  {
    "rank": 131,
    "name": "Grey Gurnard",
    "latin": "Eutrigla gurnardus",
    "score": 2,
    "context": "Southern North Sea sandy ground near Amsterdam, especially on mixed boat trips in summer when the species occupies shallower water in large numbers.",
    "rationale": "Grey gurnard is the most common North Sea gurnard and is present in very large numbers on shallow southern North Sea grounds in summer. Boat access keeps it from the broadest shore-access score, but an ordinary in-season mixed charter encounter belongs at 2.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "VISwijzer — grey gurnard in the North Sea",
        "url": "https://www.goedevis.nl/fishtype/grauwe-poon/",
        "claim": "The species page calls grey gurnard the most common gurnard in the North Sea and says it occurs in enormous numbers in shallow southern North Sea water during summer."
      },
      {
        "label": "Beet — Dutch summer boat fishing",
        "url": "https://beet.nl/zeevissen-vanaf-een-boot/",
        "claim": "The Dutch angling guide includes gurnards among recurring catches in the summer mixed-species boat season."
      }
    ]
  },
  {
    "rank": 132,
    "name": "Lesser Weever",
    "latin": "Echiichthys vipera",
    "score": 2,
    "context": "North Sea near Amsterdam — warm shallow beach sand; June–September, mostly incidental bycatch/hazard.",
    "rationale": "Peak-summer weevers are common enough in the shallows to be a routine safety issue; hooking one is incidental but not rare in the appropriate season.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Beet summer boat-fishing calendar",
        "url": "https://beet.nl/zeevissen-vanaf-een-boot/",
        "claim": "The guide lists weevers (pietermannen) among warm-season Dutch sea-fishing catches."
      },
      {
        "label": "Dutch Red Cross weever guidance",
        "url": "https://www.rodekruis.nl/ehbo-wat-te-doen-bij/steek-van-de-pieterman/",
        "claim": "The national first-aid page confirms the practical coastal encounter hazard that underpins the incidental-catch framing."
      }
    ]
  },
  {
    "rank": 133,
    "name": "Starry Smooth-hound",
    "latin": "Mustelus asterias",
    "score": 5,
    "context": "North Sea near Amsterdam — offshore sandy anchor grounds; May–September; crab baits on shark/ray charters.",
    "rationale": "Very catchable when deliberately targeted in summer, but offshore access, specialised bait and focused charters keep it uncommon for an ordinary angler.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Beet Dutch shark-fishing guide",
        "url": "https://beet.nl/vissen-op-nederlandse-haai/",
        "claim": "The guide shows Dutch sharks can be deliberately targeted in summer with purpose-built rigs and also occur among mixed catches."
      },
      {
        "label": "Beet summer boat-fishing calendar",
        "url": "https://beet.nl/zeevissen-vanaf-een-boot/",
        "claim": "The seasonal guide identifies sharks as a principal summer large-fish option."
      }
    ]
  },
  {
    "rank": 134,
    "name": "Lesser-spotted Dogfish",
    "latin": "Scyliorhinus canicula",
    "score": 5,
    "context": "North Sea near Amsterdam on deeper offshore bottom grounds; encountered on long bottom-fishing or shark trips rather than from ordinary local shore sessions.",
    "rationale": "Lesser-spotted dogfish is not well supported as a steady IJmuiden bycatch, but neither is it shown to be rare in the appropriate North Sea habitat: a regional operator describes dogfish among the sea's most common sharks. Offshore access and deliberate bottom or shark fishing materially improve an ordinary angler's chance, supporting 5 rather than Opus's 6.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "Sportvisserij Den Helder — North Sea sharks and rays",
        "url": "https://www.sportvisserijdenhelder.nl/vissen-haaien-en-roggen-in-de-noordzee/",
        "claim": "The North Sea operator names dogfish among the shark species that occur most often and notes that these sharks occupy deeper offshore water rather than commonly approaching the coast."
      },
      {
        "label": "Beet — Dutch shark-fishing method",
        "url": "https://beet.nl/vissen-op-nederlandse-haai/",
        "claim": "The Dutch angling guide documents attainable shark fishing with adapted bottom rigs, while not identifying lesser-spotted dogfish as a routine IJmuiden catch."
      }
    ]
  },
  {
    "rank": 135,
    "name": "Thornback Ray",
    "latin": "Raja clavata",
    "score": 5,
    "context": "North Sea sandy bottom on summer anchor or ray-focused charters; deliberate offshore targeting with suitable bottom rigs materially improves the chance.",
    "rationale": "Thornback ray is among the more frequently encountered small North Sea rays, but it is not a routine IJmuiden mixed-trip catch and generally benefits from a focused offshore trip. That maps cleanly to band 5.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "Sportvisserij Den Helder — North Sea rays",
        "url": "https://www.sportvisserijdenhelder.nl/vissen-haaien-en-roggen-in-de-noordzee/",
        "claim": "The regional operator says thornback ray is among the small ray species seen most often in the North Sea."
      },
      {
        "label": "Beet — Dutch summer boat-fishing calendar",
        "url": "https://beet.nl/zeevissen-vanaf-een-boot/",
        "claim": "The guide describes summer as the season for deliberate Dutch shark and ray boat fishing with suitable bottom rigs and bait."
      }
    ]
  },
  {
    "rank": 136,
    "name": "European Conger",
    "latin": "Conger conger",
    "score": 8,
    "context": "North Sea and Noordzeekanaal rocky or sandy structure near Amsterdam, with nocturnal coastal opportunity for young fish and deeper offshore access for adults.",
    "rationale": "European conger is only seldom observed along the Dutch coast, often as dead specimens, and the documented Noordzeekanaal fish was the first known record there. Occasional offshore captures prevent an exceptional band 9, but local encounter evidence clearly supports very rare band 8.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "Nature Today — first Noordzeekanaal conger record",
        "url": "https://www.naturetoday.com/intl/nl/nature-reports/message/?msg=18886",
        "claim": "The report says Conger conger is seldom observed along the Dutch coast, often only as dead specimens, that larger fish are caught offshore only sporadically, and that the reported fish was the first known Noordzeekanaal record."
      },
      {
        "label": "FishBase — Conger conger",
        "url": "https://www.fishbase.se/summary/Conger-conger",
        "claim": "FishBase identifies European conger as a nocturnal marine demersal fish of rocky and sandy bottoms, with young fish nearer shore and adults moving deeper."
      }
    ]
  },
  {
    "rank": 137,
    "name": "Atlantic Herring",
    "latin": "Clupea harengus",
    "score": 2,
    "context": "IJmuiden sluice area during the spring herring run, using feather rigs or other small flashing lures when shoals feed in the sluice flow.",
    "rationale": "Spring shoals can produce repeated shore catches with ordinary tackle around the IJmuiden sluices. Dependence on shoal arrival and unpredictable sluice discharge keeps the species above ubiquitous band 1, but in the correct place and window it is common enough for band 2.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "TotalFishing — IJmuiden spring herring session",
        "url": "https://www.totalfishing.nl/laatste-nieuws/articles/lucky-luc-op-zout-69-schar-terug-op-noordpier-en-haringsessie-ijmuiden",
        "claim": "The local report places abundant herring around the IJmuiden sluice area in spring, documents feather-rig catches, and says feeding begins when the pumping station creates flow."
      },
      {
        "label": "Beet — Brouwersdam herring-rig tactics",
        "url": "https://beet.nl/tips-tricks-haring-zitten-er-weer/",
        "claim": "This separate Brouwersdam/Grevelingen report corroborates the feather-rig method and multiple-fish catches when a herring shoal is present; it is used only for tactics, not IJmuiden geography."
      }
    ]
  },
  {
    "rank": 138,
    "name": "Thicklip Grey Mullet",
    "latin": "Chelon labrosus",
    "score": 5,
    "context": "North Sea near Amsterdam — pier walls and warm outflows; June–September; bread, groundbait and tiny hooks.",
    "rationale": "Shoals are visible and present in summer, but the species is famously difficult to hook, so deliberate stalking helps substantially.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "Beet sea-fishing startup guide",
        "url": "https://beet.nl/zeevissen-start-up-vragen-tips-antwoorden/",
        "claim": "The guide places mullet among the warm-season fish that arrive along the Dutch coast."
      },
      {
        "label": "FishBase species summary",
        "url": "https://www.fishbase.se/summary/Chelon-labrosus",
        "claim": "The species profile supports coastal/estuarine habitat and schooling ecology."
      }
    ]
  },
  {
    "rank": 139,
    "name": "Corkwing Wrasse",
    "latin": "Symphodus melops",
    "score": 7,
    "context": "Dutch North Sea rocky, weed-fringed shore structure during warmer periods, including IJmuiden pier habitat; a deliberate mini-species target rather than an expected general catch.",
    "rationale": "Corkwing wrasse is only incidentally recorded along the Dutch coast and fluctuates sharply with warm years and cold winters. Directed wrasse tactics can work at rocky, weed-fringed sites including IJmuiden, but the species remains a genuinely rare local angling encounter at band 7.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "NDFF Verspreidingsatlas — Symphodus melops",
        "url": "https://www.verspreidingsatlas.nl/V273571",
        "claim": "The Dutch atlas says corkwing wrasse is observed only incidentally along the Dutch coast, mainly in Zeeland, and can be more common in warm years before nearly disappearing again."
      },
      {
        "label": "Het VISblad — directed Dutch wrasse fishing",
        "url": "https://hetvisblad.sportvisserijnederland.nl/50982/zeevissen",
        "claim": "Sportvisserij Nederland documents directed wrasse tactics at rocky, weed-fringed shore sites and identifies the piers of Scheveningen and IJmuiden among Dutch report locations, while explicitly distinguishing Symphodus melops."
      }
    ]
  },
  {
    "rank": 140,
    "name": "Viviparous Eelpout",
    "latin": "Zoarces viviparus",
    "score": 4,
    "context": "North Sea near Amsterdam tight to pier-base rocks, breakwaters and loose stone; principally a cool-season incidental catch on ordinary bottom gear.",
    "rationale": "Viviparous eelpout is habitat-localised and normally incidental, so it is not a routine open-beach catch. However, Dutch shore-angling evidence calls rocky breakwaters strong habitat and says a chance is always present when fishing tight to loose stones; no specialist offshore access is required, making 4 more defensible than Opus's 6.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "medium",
    "sources": [
      {
        "label": "TotalFishing — North Holland breakwater guide",
        "url": "https://www.totalfishing.nl/laatste-nieuws/articles/groote-keeten-nader-belicht",
        "claim": "The Dutch shore guide calls breakwaters magnets for eelpout and states that when fishing close among loose stones the chance of eelpout is always present."
      },
      {
        "label": "IJmuiden official pier guide",
        "url": "https://www.ijmuiden.nl/en/piers/",
        "claim": "The official page documents ordinary angling access to the deep, current-swept stone piers that form the relevant local structure context."
      }
    ]
  },
  {
    "rank": 141,
    "name": "Shorthorn Sculpin",
    "latin": "Myoxocephalus scorpius",
    "score": 4,
    "context": "Dutch coastal bottom at roughly 4–60 metres on sand, among stones or in weed; incidental on ordinary bottom-fishing tackle, with deeper access improving shore-angler odds.",
    "rationale": "Shorthorn sculpin is fairly common in Dutch coastal waters but is not an assured shore catch because much of its habitat is deeper. It is encountered incidentally rather than through highly specialized targeting, so the location-dependent occasional band 4 remains the best fit.",
    "evidenceType": "source-grounded-recommendation",
    "confidence": "high",
    "sources": [
      {
        "label": "NDFF Verspreidingsatlas — Myoxocephalus scorpius",
        "url": "https://www.verspreidingsatlas.nl/V127203",
        "claim": "The Dutch atlas identifies Myoxocephalus scorpius as fairly common along the Dutch coast and places it on sand, among stones and in weed at depths of 4–60 metres."
      },
      {
        "label": "British Sea Fishing — short-spined sea scorpion",
        "url": "https://britishseafishing.co.uk/short-spined-sea-scorpion/",
        "claim": "The species guide says shorthorn sculpin lives in relatively deep rocky or mixed habitat and is therefore somewhat uncommon for shore anglers, correcting the prior claim that the page described an ordinary inshore catch."
      }
    ]
  }
]);
globalThis.FastestFishRarityV82 = __rarityDeepFreezeV82({ scale: rarityScaleV82, entries: rarityLedgerV82 });
