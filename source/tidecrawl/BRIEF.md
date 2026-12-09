# Game 1 brief: Tidecrawl (working title), the pixel-art side-scroller

Read `../PREMISE.md` (the world, the eras, the species, the realism principles) and `../TECH.md`
(delivery rules, sandbox limits, testing) before designing anything. This brief says what is
particular to this game.

## In one line

A side-scrolling action game in retro pixel art, in the spirit of 16-bit console games. You swim,
bite and eat, and at any moment you can open a menu and spend points on evolving your creature,
from a Cambrian chordate to the first reptile.

## How it plays

- Side view. Ocean stages are free swimming in eight directions between seabed and surface, with
  currents, caves and reef to give the space shape. Land stages have gravity: walking, jumping,
  ledges, and pools to slip back into. The fishapod and early-tetrapod stretch blends the two:
  shallows, mudflats, tide pools.
- Core loop: bite a creature, it leaves meat, eating the meat heals you and earns evolution
  points, open the evolution menu (the game pauses), buy a change, and the sprite changes at
  once.
- Structure: a simple stage map. Roughly four or five ocean stages (Cambrian shallows,
  Ordovician open sea, Silurian reef, Devonian reef, Devonian estuary and shore) and three or
  four land stages (tidal flats, coal swamp, deep swamp forest with giant insects, drying
  uplands). A stage takes a few minutes, scrolls mostly left to right with some vertical room,
  and can be replayed to gather points.
- Apex encounters work as bosses: for example Anomalocaris, a giant straight-shelled nautiloid
  and Dunkleosteus in the ocean; Pulmonoscorpius and a swamp ambusher such as Crassigyrinus or
  Proterogyrinus on land. Each should be beatable by more than one kind of build (fast, armoured,
  big bite), and where it is true to life, avoidable by sneaking past.
- Era gates: leaving the ocean needs the body for it (working lungs and weight-bearing fins); the
  last stage needs the first-amniote grade. When the player lacks something, say exactly what.
- Environment events are tied to stages and announced on the map before the player commits
  ("The seas are cooling"). Ideas: cold water that thins out food, Devonian dead-water zones that
  drain breath unless you have a lung, a swamp wildfire to outrun, drying ponds that matter while
  your skin still needs to stay wet. Keep them gentle, as the premise says.

## Evolution rules (yours to design)

You design the trait list, the costs and all numbers. They must honour the premise's realism
principles. Starting points, not requirements:

- The evolution menu opens at any time and is organised by body region: jaws, head, body,
  back, fins or limbs, tail, skin, insides (lung, metabolism, senses), eggs.
- Every option shows its cost, what improves, what gets worse, and what it requires. Locked
  options stay visible with their requirement.
- Cost scales with the size of the change. Decide whether swapping or undoing a part gives a
  partial refund.
- Grades (jawless fish, jawed fish, lobe-fin, fishapod, tetrapod, amniote) are the big purchases.
  They change the base sprite and unlock new options.

## Look and sound

- Retro pixel art, all drawn in code. A low internal resolution (somewhere around 320 x 180 to
  400 x 225), scaled up by whole numbers with nearest-neighbour sampling. A limited palette per
  period. Parallax backgrounds. Animations of two to four frames. A chunky pixel font drawn in
  code.
- The player's sprite is assembled from layered parts so that every purchase shows.
- Hit flashes, small particles, a little screen shake.
- Phone portrait: the game screen across the top and the touch controls beneath it, like a
  handheld console. Landscape: controls overlaid at the screen edges.
- Chiptune-style effects, and simple music if time allows, synthesised with WebAudio. A mute
  button.

## Controls

- Keyboard: arrows or WASD to move; Space or Z to bite; X or Shift to jump on land and dash in
  water; E or Enter for the evolution menu; P or Esc to pause.
- Touch: stick on the left; Bite, Jump/Dash and Evolve buttons on the right.

## Death and saving

- Death returns you to the start of the stage or a mid-stage checkpoint with a modest points
  penalty of your design. Bought traits are never lost.
- Autosave after each stage and each purchase.

## Do not

- Do not reproduce E.V.O.: Search for Eden: not its chapter names, creature designs, part list,
  prices, text or music. This game is a new design in the same genre.
