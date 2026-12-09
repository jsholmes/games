# Game 2 brief: Deep Time (working title), realism-pushed 3D seen from above

Read `../PREMISE.md` (the world, the eras, the species, the realism principles) and `../TECH.md`
(delivery rules, sandbox limits, testing) before designing anything. This brief says what is
particular to this game.

## In one line

A real-time 3D game seen from above. You steer one animal through a living ecosystem, eat to
grow, then breed and reshape the next generation, with visuals pushed as far toward realism as
code alone allows.

## The honest target for the visuals

The person asked for "3D ultra realistic AAA". He was told plainly that true AAA photorealism
needs art teams and hand-made models, textures and animation, and cannot be produced here. He
chose "push realism anyway", accepting rougher creatures and slower performance on phones. So
aim as high as procedural code can reach, and make sure it still runs.

## How it plays

- The camera sits above, looking down, and follows the player. A slight tilt is fine if it helps
  depth, as long as controls stay screen-relative and the view still reads as top-down.
- Movement is free steering on a plane. In the ocean the animal swims above a 3D seabed; depth
  zones (sunlit shallows, reef, dimmer deep water) are places on the map, not a vertical control.
  On land it walks over terrain and can enter pools.
- Generations: forage and hunt; eating fills a growth meter and earns mutation points; once
  grown, reach a breeding site and lay eggs; the evolution screen opens and you reshape the next
  generation; you hatch as the offspring with the new body. Time moves a step through the era
  every generation or few, and the world and its species change with the period.
- Death: you continue as a sibling from the same clutch and lose part of your unspent points
  (your design). The lineage is what persists.
- Ecosystem: other species behave simply but believably (graze, school, flee, ambush, hunt,
  guard). Populations respond a little to pressure: overhunt one prey and it thins out. Animals
  too big for you are to be avoided, and better senses (smell, lateral line, sight) widen what
  you are warned about, for example with markers at the screen edge.
- Progression: open biomes per period, reached as generations pass: Cambrian shallows,
  Ordovician sea, Silurian reef, Devonian reef and estuary, then the Devonian shore,
  Carboniferous coal swamp and drier uplands. Passing from ocean to land needs the body for it,
  and the game says exactly what is missing. Reaching the first-amniote grade gives the ending
  card that teases the Permian.
- Environment forecast: between generations, show what is about to change ("Seas cooling: less
  food in the shallows", "Dead water spreading in the estuary") so the player can adapt in the
  evolution screen. Keep events gentle, as the premise says.

## Evolution rules (yours to design)

You design the trait list, the costs and all numbers. They must honour the premise's realism
principles. Starting points, not requirements:

- Continuous traits on sliders (body length, girth, tail shape, fin size, jaw size, armour
  coverage, eye size and so on), priced by how far the slider moves.
- Discrete innovations (jaws, simple lung, lobed fins, digits, shelled egg and so on) on a
  branching tree with prerequisites. A new grade or body plan costs the most.
- A live 3D preview of the animal that updates as the player adjusts it, beside a stats panel
  that shows every trade-off (speed, turning, bite, armour, food needed, breath in dead water,
  time on land).
- A limited budget per generation keeps evolution gradual. Decide whether points can be banked.

## Look: push realism

- three.js (WebGL), a pinned version loaded from `cdn.jsdelivr.net/npm/` through an import map.
  Every model, texture and animation is generated in code. No external assets.
- Creatures: procedural meshes. A body lofted along a spine from cross-sections driven by the
  trait values; fins as thin translucent membranes with rays; jaws that open; eyes with
  highlights; plates, scales and spines; limbs with a simple procedural gait. Swimming is a wave
  travelling down the spine, with banking in turns. Skin comes from procedural shading:
  countershading, mottling or stripes from noise, wet highlights, a soft rim light.
- Rivals must be recognisable from above as their real species: the lobes and grasping limbs of
  Anomalocaris, a trilobite's segments, a straight nautiloid's shell and arms, the armoured head
  of Dunkleosteus.
- Water: depth-coloured fog, animated caustics on the seabed and on the animals' backs, light
  shafts, drifting particles, soft shadows beneath animals. Seabed of rippled sand, rocks,
  sponges, crinoids, corals, stromatolites and algal mats, right for each period.
- Land: wet mud with glossy puddles, a moving water's edge, mist, dappled light under the canopy,
  scale trees, horsetails and ferns from procedural geometry, fallen logs, shadows.
- Rendering: physically based materials, filmic tone mapping, careful colour grading. On capable
  devices add shadows, bloom, a touch of depth of field and vignette. Offer quality tiers (low,
  medium, high) chosen by a quick benchmark and changeable in settings, with dynamic resolution
  to hold frame rate. On the low tier, drop post-processing and shadows before creature detail.
- Interface: restrained and modern, like a natural-history documentary or a museum label. System
  fonts.
- Sound: synthesised underwater and swamp ambience and soft effects with WebAudio, if time
  allows. A mute button.

## Controls

- Keyboard: WASD or arrows to steer (screen-relative); Space to bite; Shift to sprint; E to
  interact (breed at a site); Esc or P to pause. Mouse is optional: hold to swim toward the
  pointer.
- Touch: stick on the left to steer; Bite and Sprint buttons on the right; a context button for
  breeding.

## Robustness

- If WebGL or the library fails to load, show a clear message in the page, never a blank screen.
- Handle a lost WebGL context.
- The phone experience must hold at least 30 fps on the low tier. Measure it.

## Do not

- Do not reproduce Spore, Thrive, E.V.O. or any other existing game: not their creatures, part
  lists, interface, text or music. This game is a new design in the same genre.
