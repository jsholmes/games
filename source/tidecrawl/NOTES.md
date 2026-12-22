# Tidecrawl: build notes

Deliverable: `dist/index.html` (one self-contained file, about 178 KB, no external requests).
Rebuild with `node build.js` (concatenates `src/*.js` and `src/style.css` into `src/template.html`).

Title: **Tidecrawl**

`claude:search`: "Tidecrawl is a retro pixel-art side-scrolling evolution game. You begin as a tiny
Cambrian sea creature, bite and eat real prehistoric animals to earn points, and spend them in an
evolution menu on jaws, fins, lungs, limbs and whole new body plans until your lineage crawls out of
the ocean and lays the first shelled egg. It plays like a 16-bit action game with a virtual stick and
buttons on phones and keyboard controls on a computer, and includes a field guide to the species you meet."

## Controls

- Keyboard: arrows or WASD move; Space or Z bite (hold to keep biting); X or Shift dash in water and
  jump on land; E or Enter opens the evolution menu; P or Esc pause; G field guide; M mute.
  In menus: arrows move, Z/Space/Enter confirm, Esc/X back.
- Touch: stick on the left; BITE, DASH/JUMP, EVOLVE and pause buttons (all at least 56 px). In
  portrait the screen is on top and the controls sit beneath it like a handheld; in menus the stick
  navigates and the buttons become OK/BACK. In landscape the controls overlay the screen edges during
  play and are hidden in menus, where everything is tapped directly (tabs, rows, action button, BACK).
- Whichever input was used last decides which hints are shown. The game pauses when the tab is hidden.

## Rules (all in data tables: `05-traits.js`, `06*-species-*.js`, `07*-stages-*.js`)

- **Points**: every creature you bite to death drops meat; eating it gives evolution points, refills
  energy and heals. Drifting scraps give 1 point each (the start, before you have a real mouth).
  Creatures respawn off-screen, and any unlocked stage can be replayed from the map.
- **Meters**: HP; EN (energy: drains with upkeep, dashing costs some; at zero you are slowed and HP
  sinks to 25%); O2 (breath: drains in dead water, or in air without lungs); H2 (skin moisture: drains
  on land until you have waterproof skin). Environment damage never takes you below 1 HP.
- **Evolution menu** (opens any time, game pauses): ten tabs: FORM, JAWS, HEAD, BODY, BACK, LIMB, TAIL,
  SKIN, GUTS (insides), EGGS. 8 body-plan grades and 35 traits. Each option shows cost, a
  tweak / new structure / new body plan tier, a "+" line, a "-" line, what it needs, what it replaces,
  a before/after sprite preview and the exact stat changes (green better, red worse).
- **Cost scales with the change**: tweaks 15 to 80, new structures 20 to 170, body plans 70 to 480.
- **Plausible path** (grades need parts): jawless fish needs tail fold + eyes; jawed fish needs sturdy
  gill arches; fishapod needs a gut air pouch; early tetrapod needs working lungs (which need the
  pouch); first amniote needs waterproof skin (needs thicker skin) + shelled egg (needs yolky eggs).
- **Trade-offs**: every trait has a stated downside (size: more food, slower turns, seen from farther,
  cannot use tunnels; armour: slower, hungrier; fast metabolism: speed for food; limbs: worse swimming).
  Exclusive pairs (sharp teeth / crushing plates, forked / paddle tail, scales / bony plates, slow /
  fast metabolism, huge clutches / yolky eggs) can be swapped: the old part refunds half its cost.
  Any optional trait can be given up for half its cost. Parts a new body plan cannot keep (dorsal fin,
  head shield, bony plates, tail fin, lateral line) are lost with half refunded, and the menu says so first.
- **Buying heals**: 30% for a trait, fully for a new body plan.
- **Stages**: Cambrian Shallows, Ordovician Open Sea, Silurian Reef, Devonian Reef, Devonian Estuary |
  Tidal Flats, Coal Swamp, Deep Swamp Forest, Drying Uplands. Reach the right-hand edge to cross.
- **Apex animals**: Anomalocaris, Cameroceras, Pterygotus, Dunkleosteus, Hyneria (optional), then
  Pulmonoscorpius and Proterogyrinus. All telegraph, attack, then rest (40% extra damage while resting).
  Front armour (Dunkleosteus, Pterygotus, Pulmonoscorpius) or shell (Cameroceras) blunts bites unless you
  have crushing plates or get behind. Every one can be passed without a fight: a tunnel under the arena
  (too tight for a giant body), swimming under or walking over a log bridge, camouflage, or line of sight.
  In the Cambrian and Ordovician the boss guards the way on (see "Bosses guard the way on" below).
- **Era gates**: the estuary exit needs the Fishapod form and working lungs, and says exactly which is
  missing. The Drying Uplands need the First amniote form; the map lists the missing parts.
- **Environment events** (announced on the map before you start): cooling seas (Ordovician: thin food,
  energy drains 60% faster in the cold shelf); dead water (Devonian: breath drains unless you have a
  lung, but the hollows hold free food); river current and a stagnant hollow (estuary); tide and drying
  skin (tidal flats); wildfire (coal swamp: warned by lightning, shelter in pools, leaves roasted food);
  no standing water (uplands).
- **Laying eggs** (13 Dec 2026, John: kids kept seeing "Spawning ground reached" and asking what to do there). A spawning ground no longer saves you just by swimming past. An empty one shows a breathing gold ring with sparkles; within about 14 tiles a bobbing arrow points at it and a line says "Go to the ring to lay eggs" ("Swim down..." when you are high above it), then "Stop here to lay eggs" once you touch the ring (`LAY.reach`). The line sits over your head when you are close, so it never covers you. Keep still on it for about half a second, or bite there, and your animal lays a clutch of its own kind of egg (`eggKind`: jelly, big yolky, shelled, or a heap of tiny ones for Huge clutches); the first clutch of each kind explains that kind in one line. Shelled eggs would drown, so they go on the nearest dry bank (`laySpot`). Run past one and, the first two times ever, a gentle line says you will hatch back at your last clutch. All in `13b-eggs.js`; `G.cp`/`G.cpCol` are the last clutch, `G.clutches` the ones laid this visit. Test: `test/eggs.js`.
- **Death**: you return at the last spawning ground (checkpoint) of the stage with 80% HP and lose 15%
  of unspent points. Huge clutches cut that to 8% (but 60% HP); yolky eggs return you at full HP.
  Traits are never lost.
- **Saving**: localStorage, after every purchase, death, stage, and every 30 s. Works without storage.
- **Eyes**: before you buy eyes the screen is dark beyond a small circle. It is the first lesson that
  evolving matters.

## Design decisions worth knowing

- View size adapts (256 to 432 wide, 176 to 264 tall) so pixels are always a whole number of device
  pixels and text stays readable on a phone; 1280x720 gives 320x180.
- All art is drawn in code by a small rasteriser (`02-spr.js`). One parametric vertebrate drawer
  (`08-vert.js`) draws the player at every grade and 22 backboned species, so each trait is a layer.
- Small land arthropods use group names (Springtail, Early millipede, Trigonotarbid, Early land
  scorpion, Roachoid) with the real genus named in the guide text, to avoid over-claiming.
- Stage dates are approximate and each stage blends animals a few million years apart (for example
  Haikouichthys with Burgess Shale animals; Pederpes and Crassigyrinus in one swamp; Eryops slightly
  early). Each field-guide entry gives the animal's own date. Springtails are drawn far larger than
  life, and the entry says so.
- `window.__game` is the test hook (state, grant, buy, start, tp, fast, run, bot, seed, perf).

## Verified (headless Chrome 158 through Playwright)

- No console or page errors in any run.
- Sizes: 390x844 touch (DPR 3) gives 292x264 at 4 device px; 844x390 touch gives 422x195 at 6;
  1280x720 gives 320x180 at 4.
- Real input: keyboard (title, card, move, bite, evolve menu, pause); touch with a held stick plus a
  second finger on BITE, EVOLVE, BACK, pause (`test/t3.js`).
- Flow by key presses: estuary gate refuses without lungs/fishapod and names both; passes with them;
  land card; map; walking to the nest; both ending cards; back to title (`test/t4.js`).
- Bot playthrough, no cheats (same inputs as a player; it steers, bites, eats and buys its own
  evolutions): title to ending on every seed of the final build that was tried: seeds 1 to 6 with the
  render loop frozen (deterministic) and six more runs with the live loop stepping in between:
  15 to 30 game-minutes, 0 to 4 deaths, 1,400 to 2,600 points left unspent (`test/bot.js`).
  The bot is a much more efficient hunter than a person, so read those times as a lower bound.
- Geometry check (`test/bridge.js`): small, bigger and giant bodies can all swim under both log
  bridges, climb out of the pool at the far end and mount the bridge from the water. An earlier build
  could trap a wide body under a bridge end; the bridges were shortened, and a general "unstick" step
  now moves any body that overlaps terrain to the nearest free spot (also covers growing inside a tunnel).
- Soak: 130 s real time at phone and desktop sizes: 60 fps (16.7 ms average frame), game logic +
  drawing 0.4 to 0.5 ms per frame on this machine, heap flat (`test/soak.js`).
- Screenshots in `shots/`: `{desk,phone,land}-1-title`, `-2-ocean`, `-3-evolve`, `-4-land`,
  `-5-evolve-land`, `-6-ending`; `desk-sheet` (all nine stages); `sprites` (every sprite);
  `desk-ui`, `phone-ui` (map, menus, guide, death, clear, cards).

## Not verified / weak spots

- No human has played it. Balance comes from the bot, which hunts more efficiently and less carefully
  than a person. A first run could be shorter or longer than 30 to 60 minutes.
- Sound effects were never heard, only checked not to throw. The music has been rendered to files
  (`npm run music` writes `shots/music/*.mp3`) and its levels measured, but the in-game balance of
  music against effects has not been checked by ear.
- Bite sounds (John, 14 Dec 2026): pressing bite only makes a faint water swish (`SFX.bite`). When your jaws meet a creature, `chomp(sp)` in `04-audio.js` plays one of four sounds by what it is made of (John asked for about four): `flesh` for fish, `crunch` for shells, exoskeletons and armoured fish (armour .25 or more), `squish` for soft bodies (`SOFT_BODY`: jellyfish, Ottoia, Hallucigenia, Opabinia), `tough` for amphibians and reptiles (body plan 6 and up). Bigger creatures sound deeper. Set `chew` on a species to choose by hand. A bite that bounces off armour plays only `SFX.clink`. John found the old buzzy beep on every press, hit or miss, annoying. Previews were rendered offline from the real `04-audio.js`.
- Not tested on a real phone or in Safari or Firefox.
- All bosses share one telegraph / charge / rest brain, so they can feel alike.
- Level shapes are simple (height map plus mounds, pillars, arches, tunnels, pools, bridges). Land
  stages are mostly flat; jumping only matters in the last stage.
- The game leans easy and generous: the bot ends with a third of its points unspent. The land era
  is quicker than the ocean for the bot (about 8 of 22 minutes). The last stage is a short victory lap.
- Sprites are procedural: readable, but some are generic (small Eurypterus, shark-like Dunkleosteus),
  and sprites never tilt when swimming up or down.
- The hearing bone (trait id `ears`), lateral line and the sticky tongue have small effects. The field guide has no plant entries.
- Portrait mode leaves empty space in the control panel. Movement needs a keyboard or touch.

## Changes after first playtest (8 Dec)

- **EVOLVE moved.** During play it now sits at the top right of the screen beside the points counter in every touch layout, far from BITE and DASH. In portrait menus it returns to the pad's bottom row as a shortcut. `placePad()` in `00-core.js` holds the positions.
- **Tap control scheme** (`G.save.ctl`: `'pad'` or `'tap'`, kept across new games; switched from the title screen or pause menu on touch devices).
  - Touch a spot to go there; the destination is kept after the finger lifts. Holding and dragging steers continuously.
  - Double-tap (two touches within 340 ms and 60 px) dashes in water and jumps on land.
  - Holding a finger on one creature for 0.28 s locks on: the player closes in and bites while the finger stays down. A quick tap on a creature only moves there.
  - On land, walking into a ledge hops it automatically.
  - Portrait: the screen sits mid-height with EVOLVE and pause above it; menus show a small stick and OK/BACK pad below it and also take direct taps.
  - Code: `tapDown`/`tapReset` in `03-input.js`, `tapAxis`/`tapPick` in `11-player.js`, `drawTapMarks` in `13-game.js`. Test: `node test/shot.js phone test/tap.js` (and `land`).

## Education, senses and saving (8 Dec, second round)

- **Field guide fills in by study** (`06c-study.js`). Seeing an animal gives its first fact. Staying within about 84 px for 4 s (`STUDY_WATCH`) teaches its habits; the first bite either way teaches a play tip (`TIPS`, one per species, true to the game's rules). Each discovery pays `2 + stage` points and shows on screen; the tip itself appears as a banner. Guide rows carry two pips (watched, tasted). The guide opens on whatever was learned last. `G.save.study[id]` holds the bits.
- **GUIDE button** on touch layouts beside EVOLVE at the top; it flashes when there is something new. Keyboard players get a "G: GUIDE +n" note.
- **Bonus questions** (`05b-quiz.js`). Seventeen questions on the big innovations and body plans. The question comes up when you evolve the thing, or from the BONUS QUESTION button on anything you already own. A right answer masters it: a permanent stat bonus (`QUIZ[id].m`, applied in `calcStats` through `masteryMods`) that points cannot buy. A wrong answer costs nothing, shows the answer, and can be retried after earning `QUIZ_RETRY` more points. Nothing on the main path is locked by a question. An earlier draft gave a 20% discount instead; that was replaced because points are plentiful.
- **Smell and food marks** (`kindOf`, `drawKindMarks`, `drawSmell`, `drawKeen` in `13-game.js`). Every animal on screen carries a mark: green arrowhead food, grey block too tough for your jaws, yellow dot fights only if bitten, red "!" danger. The class follows the real rules, so crushing plates turn armoured prey green. Before eyes, marks on the rim of the lit circle point to the nearest food and danger. Mastering Eyes adds green arrows at the screen edge for food beyond it.
- **Saving made visible.** `saveGame()` reads the save back and reports failure. A small "saved" note shows at autosaves, the pause menu has a Save game row, the title shows what Continue will load, and a browser that refuses storage is called out.
- **Tap scheme fix.** Holding a finger on a creature now locks on even when the view scrolls under the finger as you start to move (the creature under the finger at touch-down stays the candidate while the finger keeps still).
- **Enter key.** Enter both confirms and toggles the evolve menu; the menu no longer closes on the press that opens a question.
- Tests: `node test/shot.js <desk|phone|land> test/learn.js`; `test/tap.js` updated for the new pause rows.
- **Field-guide paging.** Long entries no longer lose their end at 320 x 180: the tip comes right after the first fact, and entries that overflow turn over in pages (Z or a tap). Found by the Codex review on jsholmes/games pull request 39.
- **Field guide: NEW marks, eras, smooth scrolling** (Dec 2026, John's ask). `G.save.gseen[id]` keeps the bits (4 met, 1 watched, 2 tasted) the player has already looked at; anything learned since shows a yellow NEW tag and bar on its row, the header shows "n NEW" (tap it, or press N, to jump to the next one), and inside the entry the newly learned lines carry a yellow bar. Opening an entry uses up its NEW (the marks stay for the rest of that visit). Saves from before this get a baseline as they load (`parseSave`), so only what is learned after the update shows as NEW. The list is grouped under era headings (your body plans, then each period, oldest first, from each animal's first stage). Both the list and the entry text scroll by pixels: drag with a finger (a flick coasts), mouse wheel or trackpad glide; keys still move the selection, Z or a tap moves the text on, `]`/`[` scroll it. This replaced the old page buttons and text pages. Test: `test/guide.js`.
- **Nudges toward the guide** (13 Dec 2026, John: "persistent, but kind and gentle"; he picked the glow, hints when stuck, the quiz tie-in and easing off, and added bosses). All in `14b-nudge.js`. `G.save.nudge` keeps `at` (play time of the last guide visit), `n` (reminders since) and `last`. (1) GUIDE buttons carry a yellow dot while any page is unread (touch pad, map, pause menu count, keyboard `G: GUIDE n` under the points); once pages have waited `NUDGE.first` (150 s, never opened) or `NUDGE.quiet` (300 s after a visit) the touch button glows slowly (CSS `#bG.glow`, never a blink) and the keyboard note pulses. (2) At a spawning ground, with unread pages and the same wait, a one-line reminder; the gaps after it grow 2, 4, 8, then 15 minutes, and opening the guide starts over. (3) Deaths are counted per animal since its page was last read (`G.killBy`, reset per stage visit): a boss gets a death-screen note from the first loss, anything else from the second, then every other loss; its button (G) hatches the sibling and opens the guide on that page, back to play after. Boss pages have `BOSS_HOW` steps under the tip. Bites bouncing off armour four times (then every ten) point at that animal's tip. (4) A first wrong bonus answer, when a found guide page holds it (`QUIZ_PAGE`), offers PEEK IN THE GUIDE (opens that page, then the question again, freshly shuffled) or JUST SHOW ME (the old ending). Test: `test/nudge.js`.

## Tutorial and save slots (8 Dec, after the children played)

- **Players.** Four save slots, one per player, chosen on the title screen (`Players`). Keys: `tidecrawl.slot<N>.v1` for each save and `tidecrawl.meta.v1` for the current slot and the sound setting. The single save from before slots (`tidecrawl.save.v1`) moves into slot 1 once, as "Player 1", and is left in place as a backup; `meta.moved` stops it coming back after an erase. Players can be renamed (NAME) and erased (X, with a question that defaults to keeping). Names are typed into a real text field (`#nm`, outside `#app`) so phone keyboards work; the game's key handler ignores keys typed there. Names are cut to 10 plain ASCII characters because the pixel font has nothing else.
- **Tutorial** (`src/15-tutorial.js`). A new player's first stage runs six steps that each wait for the action: swim to a marker, eat a scrap, bite an animal until it drops meat, eat the meat, dash, evolve. The text follows the controls in use (keys, stick and buttons, or tap), the button being asked for flashes, markers are drawn over the darkness, the player cannot be hurt, other hints are held back, and the first purchase is topped up to 15 points once per player. "Skip tutorial" is in the pause menu while it runs; "How to play" on the title replays it. `save.tut` is 1 until it is finished or skipped.
- **Controls choice.** On a touch screen a new player picks TAP ("easiest") or STICK ("more control") from a screen that explains both, before the first stage. The Controls row on the title and in the pause menu opens the same screen instead of flipping the setting blind.
- Tests: `test/tut.js` (desk, phone, land: every step done with real keys or touches, both touch schemes), `test/slots.js` (desk: move of a save written by the previous build, two players, rename, erase, blocked storage). `tap.js`, `learn.js` and `t3.js` were updated for the new screens.

## Hidden traits made visible (9 Dec, after a playtest)

Looks only: nothing here changes the rules.

- **Bolder marks** (`08-vert.js`): eggs show as a small window in the belly (speckled roe, one yolky egg, or a white shelled egg); the air pouch and lungs are a pale blue air sac with a dark rim; the lateral line is a solid stripe; the hearing bone (`ears`) is a small round mark by the head; thicker skin has more speckles; the metabolism tints are stronger.
- **Evolve menu**: the pixels that change blink on the "after" picture (`diffSpr` in `14-ui.js`), so even a small change is easy to spot. It is skipped when most of the body changes, as with a new body plan.
- **Things your traits do** (`traitFx` in `11-player.js`): lungs or an air pouch gulp air at the surface and leave a trail of bubbles in dead water; a fast metabolism beats the tail quicker and leaves speed streaks, a slow one beats lazily; camouflage fades you while you keep still; after a death you hatch from your own kind of egg at the spawning ground (`G.hatch`); the lateral line sends ripple rings out from a buried hunter; the hearing bone shows sound waves by your head when they pick something up.

## Pacing and the purchase mash (9 Dec, from the playtest)

- **Body plans cost more**, climbing faster at each step: 70, 140, 220, 320, 440, 560, 680, 800 (were 70 to 480). Over six autopilot runs (seeds 1 to 6) every run still reached the ending, in 18 to 28 game-minutes; the first amniote now arrives in the Coal Swamp or later instead of on the Tidal Flats, and 800 to 1,700 points are left unspent instead of 1,400 to 2,600. Cutting land-animal points by a fifth as well was tried and dropped: at the Amphibian-grade walker the autopilot got stuck dying in the Deep Swamp Forest.
- **A purchase can no longer be undone by mashing.** For 1.5 s after a purchase the button shows OWNED and ignores presses, and the GIVE UP confirmation only counts a second press made at least 0.4 s after the first. Test: `test/mash.js`.

## Evolve menu: saying how to get a locked thing (December 2026)

- **Needs come first.** In the detail panel the NEEDS list is drawn straight after the name, before the plus and minus lines and the bonus question text. Before this, the single "Needs:" line was last and was cut off on the desktop-sized layout.
- **One row per step** (`needRows` in `05-traits.js`): the form before it, then each part, with the parts it is built on listed first. A row shows a tick or a padlock, the tab it is in and its cost. An arrow in front of a name means "built on the row above".
- **Rows are the links.** Tapping or clicking a missing step jumps to it (`evoGoto`). With keys or the OK button, Z or OK on a locked thing goes to the first missing step, which blinks. BACK returns to where you came from (`EV.hist`) before it closes the menu. There is no button under a locked thing.
- **Tabs that hold a missing step get a gold frame** (`EV.need`).
- **The panel scrolls** when its text is too long: finger drag or mouse wheel (`Input.scroll`), with a bar at the right and a blinking "more". A tap only counts as a tap if the finger did not move (`Input.tapUp`). On a keyboard, ] or Page Down scrolls down and [ or Page Up scrolls up.
- **"Show me".** On the map, a level that is waiting on a body plan shows SHOW ME instead of LOCKED and opens the menu on that body plan. At the estuary exit the banner ends with "Press E to see how" and the menu opens on the missing thing (`G.evoGo`).
- John's rule for this menu: explain, do not steer. No recommended path, no goal tracker.
- Checked at iMac, iPad and iPhone sizes, upright and sideways.

## Body plans form a tree (9 Dec, wave 1 of the branching expansion)

No visible change yet: the nine body plans still run in one line. What changed is how they are stored, so that later waves can add branches as data rows. Plan for the whole expansion: `../DIRECTION.md`, "Tidecrawl grows into a branching tree".

### What exists now (`src/05-traits.js`)

- `GRADES[i].from`: the parent body plan (an index). A build's form `b.g` is an index into `GRADES`; new body plans are appended, so indexes no longer run in one line.
- Filled in at load: `g.i` (own index), `g.lvl` (steps from the start; the old grade number on the main line), `g.art` (which body plan's drawing to start from; defaults to itself), `g.land` (inherited from the parent; set on the Fishapod).
- `TRAITS[].g`: the body plan that must be your form or an ancestor before you can buy the part. `TRAITS[].lose`: body plans that drop the part (lost when your form is one of them or descends from one); the older `gx` becomes `lose:[gx+1]`. `TRAITS[].from`: parts this part grows from (the older `req`).
- Helpers: `lineOf(gi)` (start to gi), `hasForm(b,gi)`, `childrenOf(gi)`, `reachable(b,gi)`, `optOf(id)`, `isGradeId(id)` (`g` plus any number). An option on a branch your lineage did not take, or a part tied to one, is `'late'` (NOT POSSIBLE). The FORM tab lists your own line, then every body plan you could still become, nearest first; branches your lineage did not take are left out.
- Test: `test/tree.js` adds a made-up side branch and checks choosing, ruling out the other branch, keeping a part the main line drops, and the lineage.

### Agreed for later waves (not built yet)

The planning threads for waves 3 to 6 asked for these; build them into the same tables when they are needed.

- **Chapters as a graph.** A stage can be entered from more than one earlier stage and by several body plans, with exits that lead to a different route (whales walk from the land route into the sea route). The Future chapter is entered from either route.
- **Endings as data.** Rules over the final build (form, parts, size, diet), first match wins, with a fallback per branch, judged at the end of chapter 8. A save keeps a list of endings, so a real ending and an optional imagined one can both be stored. Early endings leave the save playable for the next wave.
- **Dying out.** A table of form, date, reason, cousins (each with its signature parts already owned) and a full free respec. Placoderms are the first row; later waves add pterosaurs, mosasaurs, megalodon and others. Saved bodies of a died-out form become fossils you can look at but not switch to.
- **Survival chapters.** A stage type with timed beats, hazard zones that grow, refuge checkpoints and no boss. At the end, parts tagged as at risk are lost with half refunded and size drops a step.
- **Conditions several parts can answer** (dead water, cold, heat, drying), instead of one hard-coded part.
- **Imagined things.** `imagined`, `basedOn` and `stamp` fields on species, parts and endings, and a save `mode` of `'story'` or `'wild'`; only story saves fill the endings tree.

## The sea route and the first survival chapter (9 Dec, wave 1)

- **The map forks.** Stages now say which stages they open (`next`, default the one after). The Devonian Reef opens both the Devonian Estuary (land route) and **The Dying Seas** (sea route, `src/07c-stages-sea.js`). New stages are appended to `STAGES`, so older indexes and saves do not move. On the map a sea-route stage sits above the stage it forks beside; left and right walk the stages in order, up and down switch between the forks. `nextOf(i)`, `prevOf(i)` and `stageLock(i)` (open once any stage leading to it is crossed) hold the rules.
- **The Dying Seas** (Late Devonian, about 372 to 359 million years ago) is a survival chapter (`survival` on the stage): no boss, no free scraps, energy that drains twice as fast (`hunger`) from a start at 60% (`startEn`), and dead water that fills each gap between the high banks as you get further in (`rise`, `rmin`, `p0`, `p1` on a zone; `zoneTop(q)` follows `G.far`, the furthest column reached, never a clock). By column 190 only a thin strip under the surface is clear, so each gap is a held breath from bank to bank; the banks, where the spawning grounds are, stay clear. The dead hollows hold free food. Two fun checks by a separate playtesting agent shaped this: the first version could be crossed by holding Right in clear mid-water. Holding Right now runs a body with no lifeline out of breath and energy. The HUD shows LIFELINE (your lifeline part, flashing while it keeps you alive in dead water) or NO LIFELINE.
- **Why is this happening?** Every stage event has `why` on it: four questions a curious child might ask, each with a one- or two-sentence answer (what causes it, and how scientists know). The first time a player presses START on that stage, a card (`whyCard` in `14-ui.js`) shows them before play, questions in gold, paged so a question never leaves its answer behind. It shows once per save (`save.why[stage id]`); WHY? on the map's event text (tap it, or press Y) brings it back. John asked for this (Dec 2026) after the Devonian Reef said dead water was spreading without saying why; he wanted about twice as much teaching, "without having a whole book about it". The map keeps the short how-to-play text. Each question has its own page and its own little animated scene above it (`WHY_ART` in `14c-why-art.js`, one function per stage that draws the scene for question q; `u` is time on that page, for things that happen once, like the sea falling). John asked for these (13 Dec 2026): before them the card only showed your animal swimming back and forth.
- **The bottleneck** (`bottleneck(rule)` in `13-game.js`) runs when the chapter is crossed. Owning any lifeline part (air pouch, working lungs, slow metabolism) keeps the body as it is. Otherwise the body comes out one size step smaller (Giant to Bigger, or Bigger to normal) with half that step's cost given back, and keeps every other part: John's choice on 9 December, made in the wave 3 planning thread. A card says what happened, then, because the sea route goes no further yet, a second card says the story continues in a later update and the map points back at the river mouth.

## The placoderm branch and dying out (9 Dec, wave 2)

- **Two new body plans on a side branch** from Jawed fish: Armoured fish (like Coccosteus, needs Bony head shield) and Giant armoured fish (like Dunkleosteus, needs Strong jaw muscles). Grade rows can now carry `armor` (built-in armour) and `look` (drawing overrides: `shield`, `plates`, `crush`, `body` colour, `szM` size).
- Parts and body plans on other branches say why they are NOT POSSIBLE (`lateWhy`): "Only bony fishes and their descendants grow it", "Your lineage took another branch", "This line died out".
- At the river mouth exit an armoured fish is told its line never grew legs and that the SEA route goes on from the reef.
- **Dying out.** `DIEOUT` rows: `{form, n, when, why, cousins:[{g, t, note}]}`. A survival stage with `survival.dieOut` checks `dieOutOf(build)` at its end instead of shrinking you. Cards: YOUR LINE DIED OUT (your body as a fossil), CHOOSE A COUSIN (left/right or tap, then BECOME THIS COUSIN; presses in the first 0.6 s are ignored), A FRESH START. `becomeCousin` gives back every point spent on the old body (`spentOn`) less the cousin body's own cost, never below zero, and marks the form in `save.gone`; gone forms and their descendants are 'late' for the rest of that save.
- Bonus questions: Materpiscis (live birth in a placoderm) and Dunkleosteus' self-sharpening jaw blades.
- After the fun check: the cousin card starts with nothing picked, shows the points each cousin gives back, needs 1.5 s and a picked cousin held for 0.8 s before BECOME works, and tapping a panel only selects it. The FORM list shows body plans on closed branches last, greyed, with the reason first in the panel; a form at a fork needs a second press (SURE?) and names what it closes. In a survival chapter heavy armour uses up breath faster (×1 + 1.5 × armour) and suffocating hurts more (8% a second): holding right now kills an armoured fish. The map and HUD say plainly that placoderms will not come through (THE LAST PLACODERMS), and the river route's map text warns a legless line early. The fossil is the real sprite in bone colours on a slab.
- Test: `test/placo.js` (desk, phone, landscape).

## The Great Freeze (10 Dec, wave 2)
- The end-Ordovician extinction is a survival chapter on the main line, between the Ordovician Open Sea and the Silurian Reef (`src/07d-stages-freeze.js`). It is pushed onto the end of `STAGES`, so old stage numbers and saves do not move. `next` links put it in the story, and `at:1` puts it on the map (`mapMain()` in 14-ui.js).
- `stageLock` keeps a stage open if the save already cleared it. Old saves that crossed the Silurian before the freeze existed keep it.
- Cold water sinks as you swim, not as time passes (`zoneBot`, the `sink` zone). By the end only the bottoms of the deep basins stay warm. In a survival chapter's cold you use energy 2.2 times as fast and swim a little slower. Starving there drains health below a quarter and can kill you. Without that, the stage had no threat (fun check).
- Lifelines are Slow metabolism or Huge clutches. Without one you lose one size step with half the points back, as John chose for every extinction. The card now names the lifeline that would have helped.
- **After a survival chapter, three cards** (`survivalCards` in `14-ui.js`). First WHY YOU CAME THROUGH: each lifeline part your body had, with what it did in this chapter (`survival.parts`). John (13 Dec 2026) asked that it NOT list what else would have saved you; without a lifeline, WHY YOU SHRANK says only what happened. Then WHO DIED OUT (`survival.gone`: lines plus `pics`, a fossil for each major group) and WHO MADE IT (`survival.made`, the groups alive). A picture is a species id, a DECO scenery id, `grapto`, or `you`. Every later extinction should fill in the same fields.
- How you swam shows on the first of those cards: seconds spent in the cold, and 20 points for 30 s or less. A careful route takes about 22 to 24 s, and swimming along the top takes 40 s or more. Skill earns points but never changes the extinction rule.
- Orthocone hunters live in each deep basin, so the warm water is not a safe room.
- Not done from the fun check: text is still small on a small iPhone (an old layout issue across the whole game). The survivors card now shows your own creature, but not a before and after.

## Family players and online saves (10 Dec)

- `build.js` inlines `family/family.js` (a second `<script>` in `template.html`, `/*FAMILY*/`).
- When a grown-up has signed in on this device, WHO IS PLAYING? lists the family kids (green rows) above the four device slots. Kid rows have no NAME or X: grown-ups manage kids in Brainblades.
- A kid's game is `Store.fam` + `G.save`, saved with `Family.save('tidecrawl', ...)` (on the device at once, online in the background). Device slots are untouched.
- First time a kid plays here with no online save, a device slot with the same name moves over (as a fallback that loses to any online save).
- FAMILY / SIGN IN button next to BACK opens the family picker. Picking "Just play" there goes back to the device slot.
- On boot, if the last player was a kid, their online save loads behind the title ("Loading Kit...").
- Test: `node test/shot.js desk test/family.js` (pretend cloud, two devices).

## Boss victories (11 Dec)

John found beating the first boss flat: "the defeated thing went away fast". `src/12b-victory.js` now gives each boss win a proper moment.
- **The fall** (every time): time slows for a moment, the screen flashes, a shock ring spreads, and the boss flickers white, rolls belly-up and sinks (ground bosses slump instead) in a gold glow for about 1.75 s, then bursts into its feast. It is drawn above the dark of an eyeless body so it always shows. The player cannot be hurt while it plays.
- **The victory screen** (first win against each boss only; replays get the fall and a "defeated" banner): gold rays, confetti, the boss drawn big, a trophy cup, a line per boss in `VICTORY`, its size and a fanfare (`sfx('fanfare')`). Its button wakes after 1.2 s, so mashing bite through the fight cannot skip it. The field guide shows a gold cup and TROPHY on beaten bosses.
- The autopilot never sees the screen. `test/victory.js` covers the fall, the screen, the no-skip wait, the feast and the replay (`STAGES=0,6` by default).

## Each era looks like its own place (13 Dec)

John said the maps all looked alike. A review found the six sea stages shared one backdrop, floor and set of plants (Cambrian and Silurian were nearly the same teal, Ordovician and Devonian the same blue), and Coal Swamp and Deep Swamp were the same scene. Part 1 (this change) gives each stage its own colours, skyline and plants, and fixes what was wrong for its time:
- **Skylines** (`far` on a stage, drawn in `makeBG`): `mounds` Cambrian stromatolites, `lilies` Ordovician sea-lily forest, `bergs` Great Freeze ice keels, `reef` Silurian reef towers, `wall` Devonian reef cliffs, `archaeo` the first forests (Archaeopteris) on the Tidal Flats, `trees` Coal Swamp, `trunks` Deep Swamp (stretched up out of sight), `mesa` the Drying Uplands.
- **Stage flags drawn in `drawBG`**: `rays` (light shaft strength; bright Cambrian, dim Freeze), `ice` (a sea-ice roof with a ragged underside, and falling snow: the Freeze's ice is now on the surface, not a snowy sea floor), `canopy` and `fog` (the Deep Swamp's dark roof and mist). These are drawn behind everything and change nothing about play.
- **Era plants** (`DECO`): Cambrian microbial mats, archaeocyath cups and big stromatolites; Ordovician tall sea lilies and bryozoan fans; Silurian honeycomb (Favosites) and chain (Halysites) corals and layered stromatoporoids; Devonian horn corals and empty ammonoid shells; frosted rocks in the Freeze; Rhacophyton on the Tidal Flats; early conifers (Walchia) and Cordaites in the Uplands, which now have red soil.
- **Part 2: ground, foreground, landforms** (John chose this on 13 Dec). `tex` on a stage names a surface per tile kind (`TEX` in `10-stage.js`: `layers` stromatolites and stromatoporoids, `honey` honeycomb coral, `bleach` dead reef, `ripple` mud, `moss`, `icecrust`, `strata` red beds). `fg` picks a foreground kind (`FGK`: sponge, lilies, coral, ghost, reeds, rhaco, lepido full-height trunks, scrub), drawn by `drawFG` after the zones at 1.25x the camera speed; `fgGap`, `fgSway`, `fgCol` tune it. Foreground shapes fade over you, every animal on screen and the spawning-ground eggs. Short foreground plants belong to a place on the floor (`fgFoot`): each stands a few pixels in front of the floor it is over when it is mid-screen, slides sideways at 1.25x but moves up and down with the world, so it stays on the floor when you swim up (until 13 Dec 2026 they were glued to the bottom of the screen, so they rode up onto the hills near the surface and over the dirt near the floor). `test/layers.js` checks this on every stage. New landforms: stromatolite mounds in the Cambrian, and `butte` mesas in the Drying Uplands that climb in one-tile steps.
- The fun check (a separate playtesting agent, all four screens, keys, TAP and STICK) found: two big stumps added to the Deep Swamp were too tall for an Early tetrapod or Amphibian walker to jump (jump heights: Fishapod 5.6 px, Early tetrapod 13.4, Amphibian walker 22.9, First amniote 29.9), so they were taken out; trunks hid danger animals and an egg, so the fade now covers them; hanging foreground ice in the Freeze crossed the HP bar, so it was dropped (the ice roof stays); Silurian, Ordovician and Dying Seas colours moved further from their look-alikes.
- **Parallax up and down** (John, 13 Dec: "the distant trees seem to go up and down"). The far layers used to move up and down at 0.6 and 0.8 of the camera while moving sideways at 0.25 and 0.5, so they bobbed when you swam or jumped. Now each moves up and down at its sideways rate, anchored to where you usually are (`ref` in `drawBG`: the sea floor, or standing at the horizon on land), with the ground under the silhouettes filled in so they never float. The land sky barely moves up and down; under a sea the water colours still follow the surface.
- **Look pass and depth** (John, 13 Dec: the Freeze "looks like it's snowing, weird underwater"; check every level's look and use parallax for delight). `src/10c-scenery.js` adds a coloured middle layer for each stage (`mid`: strom, lilies, keels hanging from the sea ice with `midTop`, tabulate, wall, deadwall, roots, archaeo, lepido and trunksD with `midTall`, buttes), drawn at 0.62 of the camera both ways and hazed toward the water or sky (`midHaze`); distant animals crossing the far layers (`swim`: anomalo, ortho, euryp, fish, fly; in the sea they keep to the upper water); clouds on land (`clouds`); and, after the level is drawn, rising bubbles (`bubbles:0` turns them off) and sunlight rippling on a shallow floor (`caust`). The falling white flakes in cold water are gone (`coldShimmer` in 13-game.js draws drifting pale streaks instead), and the Freeze lost its frosty white ground and rock caps. The Cambrian is now a warm sunlit lagoon. A fresh-eyes reviewer agent checked every stage on desk and phone: it found the Devonian wall too heavy, the Freeze too flat and grey, distant Anomalocaris reading as barcodes near food, and the swamp front trunks too dark; all were toned down or changed.

## Bosses guard the way on, and the first two seas checked (13 Dec)

John agreed with the Permian plan review (bosses should block the way on; animals in the wrong place or time; say
what became of each kind) and asked for the same check on the Cambrian Shallows and Ordovician Open Sea.

- **Guarding bosses** (stage flag `guard`, set on stages 0 and 1 only; `guardOn`, `guardUpdate`, `guardHint` in
  `13-game.js`). The first time through the stage (`!sv.cleared[i]`) the exit pushes you back, shows GUARDED over its
  arrow and explains, until the boss is beaten (`G.bossDown`) or slipped past (`G.slip`). Slipping past = crossing the
  arena from its left side (`x < a0-12 px`) to its right (`x > a1+30 px`) without the boss once seeing you
  (`G.bossSee`, set in `updateBoss` whenever `see` is true). Seen on the way: a line says so at once (before the long
  swim to the exit); going back out of its reach to the left resets the try. Each boss row has a `sneak` line for
  its way round: Cambrian, the crack under the rock shelf (rows 28-29 at col 330, LOS-blocked); Ordovician, keep up
  near the surface (the shell hunts down low). Both are also step 4 of `BOSS_HOW`. A replay of a crossed stage is
  open. The autopilot goes and fights a guarding boss once it is ready. Test: `test/guard.js` (desk, phone, land).
- **After the fun check** (a separate playtester, keys, stick and tap): hatching from eggs starts a fresh try (the
  Ordovician spawning ground at col 228 sits just inside the old reset line, so the line moved to `a0-12 px` and
  `respawn` clears the try); Anomalocaris has 46 HP, not 60 (a new player who dodged well still could not win); the
  Ottoia that sat inside the crack is gone; once the game has told you about the crack, its mouth gets a mark and
  bubbles drawn over the darkness (`boss.hole`, `guardDraw`; told first, marked after, so it explains without
  steering); the hint is two short lines; in TAP, a fish pinned against a wall sinks instead of rising when the
  tapped spot is close by, lower, and there is room (it used to be lifted onto the shelf and seen). Left as they are: the
  Ordovician surface route is easy, and its last spawning ground is past the arena (a long swim back to retry).
- **Dates and places.** The Cambrian map date is now "about 518 to 505 million years ago" (Haikouichthys from
  Chengjiang, China, about 518; the rest from the Burgess Shale, Canada, about 508), and both intros say the animals
  come from different places (Cambrian: Canada and China; Ordovician: North America, Bolivia, Sweden). No animal
  was swapped: neither stage names a single place, so none is "in the wrong part of the world".
- **Guide pages say what became of each kind** (and a little more on how we know): marrellomorphs to the Devonian,
  trilobites and sea scorpions to the Great Dying, radiodonts about 400 Ma, conodonts about 200 Ma, Astraspis and
  the arandaspids gone in the Ordovician, velvet worms and burrowing worms alive today, Burgessomedusa (2023),
  Isotelus as Ohio's state fossil, the 2023 study finding Anomalocaris's limbs too delicate for trilobite shells,
  and the nautilus's pinhole eyes as a hint for Cameroceras.

## The Permian, release 1: the Red Beds (13 Dec, wave 3)

John agreed (13 Dec) to ship the Permian Drylands one stage per release, each playtested before the next: the Red Beds now, then the Great Desert (digging, climbing, day and night), then the Karoo (herds, burrow nests, the smoke). The plan is the doc "Tidecrawl wave 3" (https://claude.ai/artifact/2ThwU6qgAaQC4cgsmH9BTk), section "Building the Permian".
- **Saves carry on.** The Red Beds are pushed onto the end of `STAGES` (index 11, `src/07e-stages-permian.js`) and the Drying Uplands now lead to them (`STAGES[8].next`). Clearing the Uplands still shows THE FIRST EGG ON DRY LAND, then NEXT: THE PERMIAN, which now ends on the map at the Red Beds instead of the title. A game finished before this (`done`, stage 8) is moved to the Red Beds when it loads (`parseSave`). The newest stage shows `cont` (TO BE CONTINUED) when crossed, then the map.
- **The fork** (`src/05-traits.js`). From the First amniote: Early mammal cousin (`g11`, like Haptodus; needs Tooth kinds) or Early reptile (`g12`, like Captorhinus; needs Water-saving insides). Each part is lost on the other side (`lose`), so a body goes one way only. Grinding mouth (`grind`, either side) makes seed ferns food.
- **The dry season** (`src/13c-drylands.js`). The stage dries as you go: full pond, smaller ponds, cracked dry beds with lungfish (Gnathorhiza) asleep in them, a deep pool whose flooded channel leads to a spring cave with an air pocket and a spined shark (Orthacanthus), then open sun with shade thickets, a last waterhole with bonus meat, and Dimetrodon. In `heat` columns, out of `shade` and water, the sun builds up (`P.sun`) and when full you pant: energy drains faster (x2.6, or x1.6 with Water-saving insides) and you walk 10% slower. Shade or water cools you in about 1.4 s. Heat never hurts. Water-saving insides make the sun build 2.5 times slower.
- **Grazing.** `plants` spans put seed ferns on the ground (`G.plants`). With a grinding mouth, walking through one eats it (3 points, +5 every fifth in a row) and it regrows after 45 s. Without one, a hint says what would help.
- **Dimetrodon guards the way on** with the same `guard` flag as the first two seas (see "Bosses guard the way on" above): the first time through, the exit stays shut until it is beaten or slipped past unseen. It cannot see while it lies cooling in the mud, so running past then is the way round.
- **Dimetrodon warms up** (`boss.warm`). It starts half warm and the sun warms it all the time, seen or not, so its pattern can be watched: slow and stiff while cool, faster as it warms (its sail glows redder: sprite ids `dimetro_w`, `dimetro_h`; a SUN strip under its health bar). When hot it flops into the mud for 4.5 s: it cannot hurt you by touch or see you, and bites do double damage. It has no other rest bonus.
- New look pieces: `redmud` ground, `flood` skyline, `seedfern` foreground and plants, `seedferns` middle layer, distant sail-backs walking (`swim:['sail',...]`, ground walkers in `SWIM_GROUND`) and giant dragonflies. New vertebrate looks in `08-vert.js`: `sail` (with `sailBars`, `sailCol`, `sailSp`), `boomer` (Diplocaulus), `hspine`, `fen`, `rept`, `fang`, `grind`.
- Teaching: the dry season's why card (4 Q&As and scenes in `src/14d-why-permian.js`), field-guide pages for both new body plans and every new animal, quiz questions for g11, g12, Tooth kinds, Water-saving insides and Grinding mouth, a how-to-win page and victory line for Dimetrodon.
- **Fun check** (a separate playtesting agent, all four screens, keys, STICK and TAP) found: the spring cave could not be reached (a rock wall between pool and channel; now carved through, with meat inside, and `test/redbeds.js` swims in and out with held keys); Dimetrodon died in 3 s and never flopped (now 1000 HP and it flops within about 10 s, as above); heat was nearly invisible and cost little (now a SUN bar in the HUD, a tongue and puffs when panting, the hot hint pushes ahead of others for the first three pants, 20% slower and 3x energy while panting, slower cooling in shade, and fewer shade spots, each a dark canopy with a shadow); the gate was an invisible wall under the exit arrow (now the shared `guard`, which says GUARDED over the arrow); egg prompts, "New:" labels and tips covered the fight (held back while a boss is on screen, `bossFight()`); a giant dragonfly flew behind the HUD (`low` fliers); food ferns looked like grass (now bright fans with seeds and a leaf mark; Grinding mouth costs 8% bite, not 15%); the stage needed no jumps (a ledge and a butte added). Stages new since a finished story say NEW on the map until first started.
- The autopilot now goes on after the first ending and crosses the Red Beds as a mammal cousin (`BOT_ORDER`, `BOT_GOAL[11]`); `test/bot.js` fails unless it does. `test/redbeds.js` covers the save carry-on, the fork, grazing, heat, the cave, the guard and the flop.

## Light armour and hard shells (14 Dec)

John: "sometimes the game says 'too tough for your jaws', but I still eat the thing." Armour used to only shave damage, so every armoured animal could be chewed down. He chose two kinds of armour, in every era (all in `12-enemy.js`, `shellOf`):
- **Light armour** (`sp.armor` alone: Olenoides, Astraspis, Sacabambaspis, Ateleaspis, Coccosteus, ammonoids, millipedes) takes some of the sting out of a bite, as before. Green food mark, no "too tough" message. A curled Olenoides only gets harder to dent (armour .75), so a tiny early player can still eat it.
- **Hard shells** (`sp.shell`: Wiwaxia, Isotelus, Bothriolepis, Arthropleura, and a curled Isotelus) stop a bite dead: a clink, one "0" over the shell (refreshed, never stacked), no damage, grey mark, until your jaws crack shells (`S.pierce >= SHELL_CRACK`, 0.5: Crushing plates, or the reptile-only Rows of teeth). The first bounce ever explains in one line (`hints.shell`); bounces then feed `nudgeClink` (fourth, then every tenth, points at the guide).
- **Weak moments** where the real animal had one: `sp.molt` arthropods (Isotelus, Arthropleura) shed their shell every 28 to 48 s (first 6 to 26 s after coming into range), leaving a faint empty shell for 22 s (`drawShed`), and stay soft, pale and pulsing, with a green mark, for 9 s (`MOLT`). `sp.bareTail` (Bothriolepis) has no armour behind; `tailSide` decides with a margin so the mark does not flicker.
- Explain, not steer: each hard-shelled animal's guide page has a HARD SHELL paragraph (`SHELL_WHY` in `06c-study.js`) saying why and how real animals got past; the Crushing plates and Rows of teeth cards list the hard shells you have met. Bosses keep their own front-armour rules.
- Not done: the mammal-cousin line has no shell-cracking part (Tooth kinds needs Sharp teeth, which excludes Crushing plates). No Permian animal has a hard shell yet; give that line a cracker when one arrives (real molars come later).
- Fun check (separate reviewer): curling first blocked bites completely, which made Olenoides take about 10 s each for a new player and blamed it in the "too tough" messages; fixed as above. Also fixed: stacked 0s on phones, Bothriolepis mark flicker, soft animal and empty shell looking alike. Test: `test/armor.js`; pictures: `test/armorshots.js`.


## Ten fixes from playtest 2 (15 Dec)
- Evolution moment: `13e-evomoment.js`. Buying in the evolve menu during play records the names in `EV.bought`; `closeEvolve`
  starts `G.evoMo` (about 3 s, world paused, egg then hatch; bite or dash skips). Quick buys from tests or the bot never start it.
- Cards resist mashing: `CARD_HOLD`/`CARD_READ` in `14-ui.js`. Tests skip the wait through `window.__quickCards` (set by
  `test/shot.js`); `CARDWAIT=1 node test/shot.js desk test/cards.js` checks the real wait.
- Pounce: `POUNCE_T`/`POUNCE_M` in `11-player.js`; `P.lunge` counts time since the last dash or jump.
- Last swim: `13d-lastswim.js`. In a `survival.dieOut` stage a doomed body that falls to a quarter HP (or would die) sinks for
  `LAST_T` seconds, then `stageClear()`. No death is counted.
- Layout: portrait touch screens divide by 240 instead of 256, so a 375-wide iPhone gets scale 3.
- `test/ten.js` covers pounce, the moment, the last swim and the cousin card.

## Progression & combat feel (issues #151, #152, #159)
- Pounce in TAP mode and on land (`03-input.js`, `11-player.js`, `12-enemy.js`, `13-game.js`):
  - Double-tapping a creature in TAP mode locks on at once (no 0.28 s hold) and dashes/jumps in; a quick double-tap (finger lifted) keeps the lock briefly (`plock`) for one clean pounce bite and then lets go.
  - On land, an airborne jump-pounce (`P.jumpPounce`) stretches the bite area down by `POUNCE_DROP` (10 px) so jumping over ground prey connects; ordinary ground bites and non-jump falls keep their original reach.
  - `POUNCE!` is drawn at scale 2 with an 8-way dark outline (`#201000`), high enough above `"Tip learned"` not to overlap.
  - The pounce hint uses sea-only wording in the sea (`pounce`) and land wording on land (`pounceLand`), repeating once per later stage until the player lands their first pounce.
- Deep Swamp death loop (`13-game.js`, `14-ui.js`, `07b-stages-land.js`, `06b-species-land.js`):
  - Death EP loss is capped at `PEN_CAP = 40` (scaling proportionally to 21 with Huge clutches), so saving for First amniote (660) or a Permian form (960) cannot spiral backward.
  - Deep Swamp's fallen-trunk bridge gaps over the black pool narrow from 6 tiles to 4 tiles so an amphibian walker can jump them cleanly, and Proterogyrinus gets a fairer telegraph (`0.68 s`, `atkV: 175`, `dmg: 13`).
  - After 2+ deaths on a later stage, the death screen (when no guide tip is shown) and respawn hint gently remind the player they can pause and return to the map to gather points in an easier stage.
- Starving behind a guarded boss (`13-game.js`, `07a-stages-ocean.js`):
  - `bossFoodUpdate` slowly returns drifting scraps (sea) or a harmless crawler (land) near any non-survival boss/guarded exit when local food runs bare, and narrow spawn groups use a smaller off-screen respawn radius so exit zones stop deadlocking.
  - Starving behind a guarding boss (or repeatedly bumping a guarded exit) shows a gentle hint to go back left and feed (or pause to visit an earlier stage).
  - Ordovician drops its post-boss checkpoint (`cps: [140, 228]`) so dying never traps you behind Cameroceras, and adds `hole: [230, 6]` to mark the surface sneak lane once told.
- `test/pounce.js` (desk, phone, land) covers all three changes.

## Placoderm die-out polish (issues #153, #155, #158)
- The last swim (`13d-lastswim.js`) also starts by itself at `survival.last` (column 408, just past the last bank of The Dying
  Seas), so every doomed player sees it and being bitten is not the only way to it. It still starts early at a quarter HP, with
  nothing lost. Someone who swam all the way is told so.
- While it runs, the HUD is not drawn, the EVOLVE and GUIDE buttons do not flash, and leaving the window does not open Pause
  (`awayPauses` in `18-main.js`): "Back to map" there used to cancel the die-out.
- Cousins are built from the points you spent (`cousinFor` in `05-traits.js`): extra parts (air pouch, lungs) are left off, last
  one first, until the body fits, and the card names them with their prices. The body plan itself always stays, so nobody is
  left without a choice. An Armoured fish with nothing extra is worth 575 and a bare Lobe-finned fish 825, so 250 is still
  a gift in that one case.
- `test/ten.js` covers the last swim; `test/placo.js` covers the cousins.

## Small screens and leftover screen fixes (issues #157, #160, #161, #162)
- Evolve menu (`drawEvolve`): tabs go in two rows of five when one row would give each less than 30 pixels. A long name in the
  list takes a second line when there is room, else the list gets wider (up to 53% of the screen).
- After buying, the button stays OWNED until you look at another part (`EV.just`), so GIVE UP is never under the finger that bought.
- Cousin cards (`drawChoiceCard`) are as wide as their longest word needs.
- Turning the screen on a story card keeps your place: `drawCard` remembers the first line showing (`c.keep`), finds its new page
  and does not restart the reading wait. Lines that were not on the old page are still typed out.
- The map is titled MAP (Deep Time is the other game). SEA and RIVER sit above and below the band, clear of their icons.
- EVOLVE on the touch pad only shows where it does something: play, map and the evolve menu (`noevo` in `drawPadButtons`).
- Tutorial: the meat step stays up for `MEAT_READ` seconds even if the meat drops into your mouth, and the banner hides during the
  evolution moment.
- `placoFossil` draws the die-out fossil as armour plates, jaw blades and a thin backbone, which is what rock keeps of a placoderm.
- `test/small.js` (mini, phone, ipadl, desk) covers these.
