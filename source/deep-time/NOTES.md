# Deep Time: build notes

## Deliverable

- `dist/index.html`, one self-contained file, 420,080 bytes (about 410 KB) after round three (394,513 after round two). Rebuild with `node build.js` (concatenates `src/css/*.css` and `src/js/*.js` into `src/index.html`).
- Title: **Deep Time: an evolution game**
- `claude:search`: "Deep Time is a real-time 3D evolution game seen from above. You steer one animal through living Paleozoic seas and coal swamps, eat to grow, breed, and reshape each new generation from a worm-like early chordate into a fish, a fishapod and finally the first reptile-grade animal. It is rendered with procedural, realism-minded graphics: caustic-lit seabeds, wet mudflats and real prehistoric species. Genre: evolution and survival game in the spirit of classic creature-evolving games, playable with touch or keyboard."
- Library: three.js 0.187.0 only, loaded through an inline import map from `https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js` (that file pulls `three.core.js` from the same folder). No other network use. Every mesh, texture, shader, animation and sound is generated in code.
- If the library or WebGL 2 cannot be had, the page shows a plain message instead of a blank screen. A lost WebGL context pauses the game and shows a notice until it is restored.

## Round two: the educational pass

Principle kept throughout: learning pays off inside the game and never stands between the player and the fun. Nothing on the main path is locked by a question.

**1. Field guide that fills in by study** (`54_study.js`, `72_guide.js`). Seeing an animal gives its name, date, size and a first fact. Staying within about four body lengths of one for 4 seconds (a small "Watching" bar shows it) fills in its habits. The first bite either way (yours, or its bite, sting or trample) teaches a tip. Each discovery pays 2 points plus 1 per stage, floats "Habits learned +3" or "Tip learned +3" over the animal, and the tip itself is shown as a toast. The guide button flashes for 15 seconds and the guide opens on what was just learned. In an entry the tip comes first and the rest scrolls, so nothing is cut off on a small screen. Tips are generated from each species' real numbers (what sizes it hunts, how long it chases and rests, how much of a bite its armour turns, whether it can follow you into water), so they are true to the rules by construction.

**2. Bonus questions that master an innovation** (`73_quiz.js`). Taking any of twelve big innovations (the eight body plans, head shield, gut-pouch lung, waterproof skin, lateral line) brings up one three-answer question, shuffled, about how that change really evolved. The prize is shown before answering. A right answer masters it for good; a wrong answer costs nothing, shows the right answer and why, and can be retried after 30 more points have been earned (five of the twelve then ask a second question). The facts are the seventeen checked questions from the sister game, reused. Mastery bonuses, which points cannot buy:

| Innovation | Mastery bonus |
| --- | --- |
| Skull, eyes and gills | health +12% |
| Jaws | bite +15% |
| Bony skeleton | health +10%, swim speed +4% |
| Lobed fins | turning +15% |
| Neck and wrists | bite reaches 25% further |
| Limbs with digits | walking speed +12% |
| Sturdy spine and ribs | health +10%, walking speed +5% |
| Shelled egg | health +8%, a death costs 5% less |
| Bony head shield | 6% more of every bite turned |
| Gut-pouch lung | wounds heal 30% faster |
| Waterproof skin | 5% more of every bite turned |
| Lateral line | its range +60% |

**3. Predict, then watch.** Under every forecast in the World tab (twelve environment events and the seven new-period forecasts) a three-answer question asks which body will cope best. The call is stored, a toast recalls it when the generation starts, and the result with its reason is shown on the next clutch screen. A right call pays 8 points; a wrong one costs nothing. The right answer is fixed by the rules of the event, not measured from how the player actually fared.

**4. Deep-time recap.** When a stage ends, the next stage card opens with a recap: the timeline, what the lineage now is and how long, which real animal it most resembles (a table of nine grades and a few traits), and which side branches of that period died out. The ending card lists the whole path, stage by stage, with those extinct branches.

**5. Variation and selection** (`74_clutch.js`). After breeding, three siblings hatch. Each differs from the parent by one notch up on one slider and, three times in four, one notch down on another, for free. Each has its own turning 3D preview (longer siblings are drawn larger), a plain description ("Longer, smaller tail fin") and stat arrows. A line says that offspring vary and the survivors pass it on. The chosen sibling becomes the starting point for the evolution screen, where the two-notch limit applies as before.

**6. Food and danger at a glance.** Every animal on screen has a ring under it, different in shape as well as colour: solid green = you can eat it; dotted grey = too tough for your present mouth; broken amber = bites back, or hurts to touch or bite; toothed red = hunts you. Loose food has a small green ring. The class comes from the same functions the game uses to resolve bites and attacks, per individual, and changes as your body does. A one-line legend appears the first time an animal ring shows; it is repeated in the pause menu, where rings can be switched off. Everyone now has an edge marker pointing to the nearest food; Keen smell extends its range and adds a second marker for prey.

**7. Saving the player can see.** Every save is read back to check it. A small "Saved" note appears at each autosave (hatch, breed, sibling choice, pause, question answered). The pause menu has a Save row that confirms. The title says what Continue will load and when it was saved. If the browser blocks storage, a message says so once and the Save row says "Not saved".

**8. Narration** (`75_narr.js`, `narration.json`). 58 lines as `{id, text}`. Lines queue and never overlap, ambience ducks under them, nothing plays before the first tap, and the line is always shown as a subtitle whether or not a recording exists. Settings have Narration on/off and a volume control (Low, Mid, High), saved with the other settings.
- **Where recordings go:** `dist/audio/<id>.mp3`, beside `index.html`.
- **One step after adding them: run `node build.js` again.** Chrome logs a console error for any request for a missing file, so the page only asks for recordings the build found in `dist/audio`. Without a rebuild the game stays subtitles-only. Alternatively, opening the page with `?audio=all` makes it assume every recording is present.
- Ids: `title`, `stage_cambrian`, `stage_ordovician`, `stage_silurian`, `stage_devonian`, `stage_estuary`, `stage_shore`, `stage_swamp`, `stage_uplands`, `ev_bloom`, `ev_cooling`, `ev_scorpions`, `ev_reefbloom`, `ev_deadwater`, `ev_stale`, `ev_stale2`, `ev_neap`, `ev_fire`, `ev_oxygen`, `ev_drying`, `ev_collapse`, `grade_jawless`, `grade_jawed`, `grade_bony`, `grade_lobefin`, `grade_fishapod`, `grade_tetrapod`, `grade_walker`, `grade_amniote`, `see_anomalocaris`, `see_opabinia`, `see_trilobite`, `see_endoceras`, `see_megalograptus`, `see_sacabambaspis`, `see_eurypterus`, `see_pterygotus`, `see_cladoselache`, `see_dunkleosteus`, `see_hyneria`, `see_tiktaalik`, `see_ichthyostega`, `see_arthropleura`, `see_meganeura`, `see_pulmonoscorpius`, `see_crassigyrinus`, `see_proterogyrinus`, `see_eryops`, `see_hylonomus`, `clutch_first`, `mature_first`, `study_first`, `quiz_first`, `land_first`, `death_first`, `death_again`, `ending`, `ending_permian`

**Changes to earlier rules.** Points now also come from discoveries, predictions and the pieces above. Keen smell was reworded because everyone now gets a basic food marker. The save stores quiz state, lineage history, the pending prediction, which narration lines have played, and whether a sibling has been chosen; the coordinator's pending-crossing fix is kept and `test/resume_cross.js` passes (it now picks a sibling first when the reload lands on the clutch screen).

**Round-two verification.** Headless Chrome with software WebGL, as before.
- `test/full.js`: new game to ending, 16 generations, 0 console errors (the autopilot skips the sibling screen and never sees a question).
- `test/r2a.js` (rings, watching, tip, guide entry, pause-menu save), `test/r2b.js` (title subtitle, sibling choice by touch and by key, question card wrong then right with the health stat rising, forecast question, hatch with saved note and subtitle, prediction result and its 8 points, recap card, ending path) and `test/r2c.js` (blocked storage reported, title Continue note, question lines on innovation cards): all with 0 console errors at 1280 x 720, and r2a/r2b also at 390 x 844 and 844 x 390 with touch.
- `test/narr.js`: makes three tone files, rebuilds, and checks: nothing before the first tap; recorded lines play through the audio element in order; a line without a recording shows its subtitle and makes no request; no overlap; subtitle hidden afterwards; switching narration off stops at once; 0 console errors. It then removes the tones and rebuilds.
- Screenshots opened and judged (in `shots/`): `r2_rings_1280x720`, `r2_clutch_1280x720`, `r2_clutch_390x844`, `r2_clutch_844x390`, `r2_quiz_ask_1280x720`, `r2_quiz_ask_390x844`, `r2_quiz_wrong_1280x720`, `r2_predict_1280x720`, `r2_recap_1280x720`, `r2_play_subs_390x844` (subtitle, saved note, touch controls), `r2_guide_390x844`, `r2_guide_844x390`, `r2_evo_inn_390x844`, `r2_ending_390x844`. Produced but not opened: `r2_quiz_right_*`, `r2_predres_*`, `r2_pause_*`, `r2_title_*`, `r2_subs_card_*`, `r2_ending_1280x720`, and the 844 x 390 versions of the question, forecast and recap screens.
- Fixed after looking: sibling previews were hidden behind an opaque panel; subtitles covered headers (non-play screens now make room for them); the HUD showed through the open guide; the saved note sat on the points counter; sponges had zebra stripes.

**Weakest parts of round two.**
- Narration has only been exercised with tone files. Real line lengths, pacing and how well the ducking sits are untested, and the volume control does nothing on iOS, where the system sets media volume.
- The extra build step for recordings is easy to forget.
- Tips are accurate but formulaic, because they are assembled from numbers.
- Sibling differences are one notch each: visible in the preview and stats, but subtle on small forms.
- Prediction results are judged against the event's rules, not against what happened to the player.
- The resemblance table is coarse.
- At a hatch up to three toasts and a subtitle can stack for a few seconds on a phone in portrait.
- None of this has been played by a person or run on a real device.

## Round three: a hands-on tutorial and save slots

Two requests from the family's first sessions: nobody had been told how to bite or dash, and two children share one browser.

**Save slots (`55_slots.js`).**
- Four named players, chosen on the title screen. A used row shows the name, form, generation, stage and when it was last saved, with a delete cross; an empty row says "Empty, tap to start a new player". The big button reads "Continue as NAME" for whoever played last (their row has an amber edge), or "Begin" when nobody has played.
- A new player types a name into an in-page field (no `prompt`): 12 characters at most, "Player N" if left blank, Enter or the phone keyboard's Go key starts. The sheet sits at the top of the screen so a phone keyboard does not cover it, and the field's text is 18 px so iOS does not zoom. While it is focused, game keys are ignored (typing "Addie" does not steer or mute). Names are HTML-escaped wherever they are shown.
- Delete uses the existing in-page confirm and names the player: "Delete Addie's game?".
- Storage: `deeptime.v1.slot1` to `slot4` hold everything a player owns (genome, points, stage, generation, field-guide study and watch progress, bonus-question results and retry counters, predictions, narration lines already heard, tutorial flags `tut`, `tb`, `tbn`, and `name`). `deeptime.v1.cur` remembers who played last. `deeptime.v1.settings` (quality, sound, narration, rings, frame-rate readout) stays shared by the device.
- **Migration.** On first load the old single save `deeptime.v1.save` is copied into the first free slot as "Player 1" with the tutorial marked done; the old key is deleted only after the copy has been read back and matches. If the copy cannot be written (storage full or read-only) the old key is left alone and slot 1 reads through to it, so the game is still offered and still loads. Tested with a save written by the round-two build (`test/fixtures/old_save.json`, made by `test/mkfixture.js` from `test/fixtures/round2_index.html`).
- The pause menu is headed "Paused · NAME's game" and the Save row reads "Saved: NAME, generation N, stage".
- Storage blocked: the title says so, a new player can still be named and play one unsaved game, and the same warning toast as before appears (after the tutorial rather than on top of it).
- Switching player resets everything held in memory, including lifetime stats, which the old code merged into whatever was there.

**Tutorial (`77_tut.js`).**
- Generation 1 of a new player runs six steps, each of which waits for the real action and never advances on a timer: 1 swim, 2 eat a scrap, 3 dash (sprint held while moving for 0.6 s), 4 watch an animal until the Watching bar fills, 5 eat until fully grown, 6 return to the nursery and lay eggs.
- **Biting** is a seventh lesson that appears in the first generation that has a skull: a small soft animal of that period (Marrella in the Cambrian, a conodont, Loganellia, Cheirolepis, a roach-like insect later) is set down nearby at a quarter of the player's length, slowed, unafraid, with a slightly longer bite reach, and the lesson waits for a successful bite. A game saved before this round also gets it once, on its next generation with a skull, because that is exactly what was missed.
- One panel at a time, in the toast position (below the bars on an upright phone, between the two HUD blocks on a sideways one, top centre on a computer), headed "How to play · 2 of 6". The wording names the control for the input in use and follows a switch of input: keys on a computer (W A S D or arrows, Shift, Space, E); on touch the stick, SPRINT, BITE and LAY EGGS, and that control pulses with an amber ring.
- The practice animal for steps 4 and 7 is put in the clear part of the screen (not under the panel, bars or thumbs), ahead of the player, and wears a dashed ring labelled "watch this" or "bite this"; an arrow at the screen edge points to it if it drifts off.
- While a step is showing: toasts are held back (the first two and the latest are shown afterwards), the goal chip is hidden, and on a phone the "new in the field guide" card is hidden too (the guide button still flashes). Narration subtitles still play; they sit in their own place.
- The player cannot be hurt while a step is showing: `Player.hurt` does nothing and a hunter that reaches the player gives up and rests. Hunters are still seen, with their red rings.
- "Skip tutorial" is in the pause menu while it runs. "How to play" on the title starts an unsaved practice game that runs the six steps, lends a skull for the bite lesson, then returns to the title; it never touches a slot.
- Per player: `tut` (steps done or skipped) and `tb` (bite lesson done) are saved in the slot. A continued game does not replay the steps. A player who quits half-way through generation 1 gets them again from step 1.
- An ignored bite lesson ends with the generation and returns in the next, three times at most, so that it cannot become a permanent shield.
- Off for the autopilot and for automated tests: `test/lib.js` sets `window.__dtTest`, which also skips the name sheet, so every earlier test runs as before. The new tests launch with `real: true`.
- The BITE button is dimmed until the animal has a skull.
- No narration was added. `narration.json` is unchanged: the same 58 ids and texts as the round-two build (checked against the lines embedded in it).

**Layout fixes found on the way** (all at the end of `main.css`, after the coordinator's layout block, which is untouched):
- Tapping LAY EGGS on a phone could also choose a sibling: the lift of that finger arrived as a click on the sibling card that had just appeared under it. Clicks on the clutch are ignored for the first 0.6 s. This was present since round two.
- Upright phone: the Watching chip and the LAY EGGS button shared a corner (18 px overlap). The chip now rests while that button is up.
- Upright phone: a long scientific name wrapped the discovery card down onto the toast line. Name and species now keep to one line each, with an ellipsis.
- Sideways phone: toasts brushed the ends of the bars, and a wide discovery card ran under them. Toasts now sit between the two HUD blocks and the card stays under the buttons.
- Narrow phone: the "Rings under animals" row pushed its On/Off switch past the edge of the pause sheet.
- Edge pointers (food, nursery) could slide under a corner of the tutorial panel, which mattered in step 6 ("follow the nursery marker"). They now step out below it.

**New tests.** `test/tut.js keys|touch|land|small|practice` (every step completed by real key events or CDP touch events, with waiting, wording, pulsing, overlap, no-harm, skip, replay and continue checks), `test/slots.js` (two players across a reload, migration, delete, storage blocked, old save with unwritable storage), `test/titles.js` (title and name entry at four sizes), `test/layout3.js` (forced worst-case HUD at three phone sizes), `test/bite3.js` (the three-generation limit).

**Verified on the final build** (`dist/index.html`, 420,080 bytes, md5 17af070d78521b8af0cd09ff88c5d85d; software WebGL in headless Chrome):
- Earlier tests, unchanged in behaviour: `full.js` reaches the ending in 16 generations with 0 errors; `resume_cross.js` PASS; `robust.js` (no library, no WebGL, save and "Continue as Player 1" after a reload, pause, 125 s soak with the heap flat at 30 MB) 0 errors; `ui.js` 0 errors, median frame 67 ms low at 390 x 844, 167 ms low and 400 ms high at 1280 x 720 (as before); `r2a.js`, `r2b.js`, `r2c.js` 0 errors (run against the round-two build for comparison, `r2c.js` prints the same blocked-storage and resume lines; the Save row and the Continue button now carry the player's name); `narr.js` all checks, 0 errors.
- New: `tut.js keys` 44 checks, `touch` 46, `land` 46, `small` 46, `practice` 37; `slots.js` 34; `titles.js` 20; `layout3.js` 9; `bite3.js` 4. All pass with 0 console errors.
- Screenshots taken after that build and looked at: `shots/r3_slots_*`, `r3_name_*`, `r3_tut_1_move_*` to `r3_tut_8_after_bite_*`, `r3_pause_skip_*` at 1280x720, 390x844, 844x390 and 375x667, plus `r3_delete_1280x720`, `r3_migrated_390x844`, `r3_practice_*`.

**Weakest parts of round three.**
- Nothing here has been used by a child or run on a real phone. The touch runs use Chrome's touch emulation; a real on-screen keyboard was not available, so the name sheet's position (top of the screen, field in the top half) is by design rather than by observation.
- Step 5 (eat until fully grown) is the long one, a minute or two with only "keep eating" on screen.
- On a phone, discovery cards are hidden for the whole of generation 1 while the tutorial runs; the animals are still recorded.
- The practice animal is placed ahead of the player; a child who is dashing may run straight over it before reading the step.
- A hunter that reaches the player during the tutorial simply stops and rests, which looks odd if watched closely.
- If two players choose the same name the rows differ only by their details. There is no rename; delete and start again.
- The delete confirm's button says "Yes" (the shared confirm), not "Delete".
- At 320 px wide (smaller than the sizes asked for) a toast still touches the bottom of the bars by 2 px.
- Edge pointers ride the screen edge and can still cross other pieces there: the Watching chip at the right edge of an upright phone, the resting stick ring, and the key legend on a computer. Only the tutorial panel makes them step aside.
- The autopilot run is not perfectly repeatable: over five runs of `full.js` today it finished in 16 or 17 generations, with one death in one run and none in the others.

## Controls

- Keyboard: WASD or arrows steer (screen-relative), Space bites, Shift sprints, E (or Enter) lays eggs at a breeding site, P or Esc pauses, G opens the field guide, M mutes. Holding the mouse button swims toward the pointer.
- Touch: a stick under the left thumb (it appears where you touch on the left 60% of the screen), Bite and Sprint buttons on the right, and a Lay eggs button that appears at a breeding site. Multi-touch. Touch controls appear on the first touch, key hints on the first key.
- Pause button, field-guide button and sound button at the top right. The tab pauses itself when hidden.
- A new player is shown each of these in turn by the tutorial (round three); "How to play" on the title replays it.

## Rules (my design)

**Loop.** Hatch at the nursery, eat until the Growth bar fills, return to the nursery (amber edge marker), lay eggs, reshape the next generation in the evolution screen, hatch again. Time steps on each generation.

**Stages (eight biomes, 18 generations minimum).** Cambrian shallows (2 generations), Ordovician seas (2), Silurian reef (2), Devonian reef (3), Devonian estuary (2 or more), Devonian shore (2), Coal swamp (3), Carboniferous uplands (2 or more). Each sea stage slopes from sunlit shallows by the nursery to dim, deep water where the apex predator patrols. The estuary and the uplands are gates: time waits there until the body is ready. In the estuary you must haul over a mud bar and breed in the pool beyond (needs lung, lobed fins, neck and wrists; the game lists what is missing when you push at the shore and in the World tab). In the uplands, nesting in the hollow stump with the shelled egg gives the ending card (Dimetrodon on a Permian ridge).

**Points.** Loose food (scraps, algae, eggs, grubs) gives 2 to 3.4 points each, rising 30% per stage. Prey gives points in proportion to its weight against your own body, times a stage value (60 + 16 per stage for a full generation's worth), times a difficulty factor for armour, spines and hunters. Food eaten after you are fully grown is worth 60%. The first of each species eaten gives +8. Laying eggs gives 25 + 6 per stage. Points can be banked without limit.

**Costs scale with the size of the change.** Slider notches cost 6 to 8 plus 1.5 to 2 per notch away from the starting form (reductions half price). Senses, feeding and skin traits cost 35 to 50. New structures cost 55 to 90. New body plans cost 50, 105, 115, 125, 145, 165, 175 and 210.

**Gradualism.** Each slider moves at most two notches per generation. A new structure must build on something the lineage already had the generation before, which also means one new body plan per generation.

**The path.** Early chordate, jawless fish (skull, eyes, gills), jawed fish (jaws), bony fish (skeleton and scales), lobe-fin (needs paired fins), fishapod (neck and wrists; needs gut-pouch lung), tetrapod (digits), walker (spine and ribs), amniote (shelled egg; needs waterproof skin). Side options: bony head shield, fin spines, lateral line, keen smell, eyelids, eardrums, shearing teeth or crushing plates (exclusive), sticky tongue, camouflage, fast-twitch muscle, larger clutches. Eight sliders: body length, build, tail fin, metabolism, eyes, paired fins/limbs, jaw size, armour thickness. Colour and pattern are free.

**Trade-offs shown before purchase.** Every option lists benefit, downside, how it looks, cost and what it builds on; the stats panel (health, bite, armour, swim speed, turning, walk speed, food needed, senses, breath in dead water, time on land) shows green and red arrows against the parent generation. Examples: size adds health and bite but raises the food needed and widens turns; armour slows and costs upkeep; limbs cut swim speed; the lung costs upkeep but removes the breath limit; waterproof skin ends drying on land but shortens breath in dead water.

**Feeding.** Without a skull you can only gather. A jawless fish can also suck in small soft animals. Jaws bite: small prey is swallowed whole, larger prey takes several bites and leaves morsels. Armour turns weak bites (the game says so and suggests crushing plates); spiny prey hurts to bite.

**Ecosystem.** About forty species with simple behaviours: grazers, schoolers, drifters, hunters that chase and then rest, ambushers, territorial guards, a trampling Arthropleura and a swooping Meganeura. Hunters also take other animals. A species you over-hunt thins out for a while. Animals much bigger than you hunt you; red edge markers appear for hunters within your sense range (eyes, lateral line in water, eardrums on land), and keen smell adds a scent marker to food.

**Environment, always forecast one generation ahead in the evolution screen.** Plankton bloom, cooling seas (less food), sea scorpions gathering, reef bloom, dead water on the Devonian reef and in the estuary, low tides, wildfire, peak oxygen, dry season, rainforest collapse. Hazards never kill on their own: dead water, drying and starvation stop at a health floor and slow you. Dead water holds morsels that air-breathers can take undisturbed, and fires flush grubs to their edges, so adapted builds are rewarded.

**Death.** You carry on as a sibling at the nursery with half your growth and lose 25% of unspent points (12% with Larger clutches). Nothing else is lost.

**Save.** Autosave to localStorage at each hatch, breed and pause (works without it). Continue resumes at the start of the current generation, or in the evolution screen if you had just bred.

## Notable decisions

- The world is in metres. The camera zooms with body length, so growing makes the world look smaller. The largest animals are scaled down in play (Endoceras 1.7 m, Dunkleosteus 3 m) and the field guide gives real sizes.
- The player and all twenty fish and tetrapod species share one parametric body builder, so every purchase changes the same mesh you see in play and in the preview. Invertebrates have their own builders. Each animal is one draw call; swimming, legs, flaps, jaws and claws are animated in the vertex shader.
- Sea stages are drawn from inside the water; the estuary and land stages are drawn from above a water surface with a baked depth map.
- Quality tiers: low (no post, no shadow maps, no reflections, cheaper shader path, pixel ratio 1), medium (bloom and grading), high (shadow maps, 4x MSAA, depth of field). Auto mode starts low on phones and medium elsewhere, steps up after a short benchmark on the title screen if the display rate holds, and lowers resolution (to 55%) and then tier if frames run slow.
- Ammonoids are shown tilted so the spiral reads from above. Ears, eyelids and tongue are optional rather than required for the walker grade.

## What I verified, and how

Headless Chrome 158 with software WebGL (ANGLE on llvmpipe), jsDelivr requests intercepted and served from `node_modules/three`.

- `test/full.js`: the built-in autopilot plays from a new game to the ending card: 18 generations, all eight stages, 0 console errors. The final build was run four times in a row (908, 854, 828 s of game time and one more, 0 deaths each); earlier builds took 630 to 1170 s with 0 or 1 deaths. Three times during development the autopilot stalled (an unreachable mud-bar crossing for a very small animal, food inside scenery, chasing a flying Meganeura); each cause was fixed, the first two in the game itself.
- `test/robust.js`: CDN blocked gives the "could not be loaded" message; no WebGL gives the "WebGL is not available" message; breed, reload, Continue restores generation, grade and points; pause button pauses and resumes; a soak of 126 s of real time at 4x speed with rendering crossed five stages with 0 errors, JS heap flat at 25 MB, 20 to 31 geometries and 16 to 20 textures alive.
- `test/ui.js`: at 390 x 844 with touch emulation, tapping Begin switches to touch controls, a real touch drag on the stick moves the animal, a forced death respawns a sibling with 25% of points lost; 0 errors in portrait and at 844 x 390.
- Screenshots in `shots/`. Opened and judged: `title_1280x720`, `play_1280x720` (several rounds), `era1` Ordovician, `era2_844x390` Silurian with touch controls, `era3` Devonian reef, `era4` estuary, `era5` shore, `era6` swamp, `era7` uplands, `evo2_1280x720`, `evo2_390x844`, `evo_inn_844x390`, `play_touch_390x844`, `ending_1280x720`, `sheet_camb` and `sheet_b` (30 animal models). Produced but not opened: `era0`, `era2_1280x720`, `evo_inn_390x844`, `evo_world_390x844`, `guide_390x844`, `ending_390x844`, `title_390x844`, `fatal_nolib`.
- Fixes that came out of looking: colours were authored as sRGB but used as linear (everything washed out); a reversed `smoothstep` made all land wet and dark; scenery was drawn for the whole map every frame (800k to 1.2M triangles, now chunked and culled to 50k to 270k on the views measured, up to 485k in the fern-dense swamp on high); fog replaced by absorption tint; the nursery marker, water surface, mud texture and ending composition were reworked.

**Frame rate.** Only software rendering could be measured, and it says little about a real GPU. Median frame times on two CPU cores after round two: low tier at 390 x 844: 67 ms; low at 1280 x 720: 167 ms; high at 1280 x 720: 417 ms (before round two: 50, 150 and 433 ms). The low-tier view measured was 25 draw calls and about 50,000 triangles, one directional light, no shadow maps, no post-processing. I expect 30 fps or better on a mid-range phone, but that is an estimate, not a measurement. The automatic tier choice and dynamic resolution have not run on real hardware.

## Known issues and weakest parts

- This is stylised procedural realism, not AAA. Ferns and weeds are flat-shaded and low-poly, scenery near the nurseries is sparse, and the first three sea stages look alike (sand and caustics) until you reach the reef or meadow zones.
- Creature animation is simple: legs swing as rigid pieces, jaws and teeth barely show from above, and early forms (Pikaia especially) are thin slivers on screen.
- Balance was tuned with the autopilot only. It almost never dies, so I do not know how hard the game is for a person. Late in the run points pile up faster than there are things to buy. A strong predator can finish a generation in seconds; an oversized body can starve down to the health floor and has to gather its way out.
- Sixteen of the later species models (the land arthropods, Meganeura, several fish and tetrapods) were built and run without errors but not inspected in a contact sheet. Their attacks ran in the bot playthrough but were not checked one by one.
- Sound is synthesised and ran without errors, but nobody has heard it.
- Medium and high tiers need half-float render targets; on a device without them the page could fail to draw until quality is set to Low.
- Cut for time: light shafts, flames and smoke for wildfire (it is a flickering glow), dead water is a dark stain rather than a volume, no minimap.
- Field-guide wording is conservative. A few entries use generic names where I was not confident of a species (Devonian scorpion, early millipede, forest millipede, goniatite).

## Changes after first playtest (8 Dec)

- **Save fix.** Breeding at a far-site goal sets `Game.cross`, but the save stored only `pendingEvo`. Reloading on the evolution screen and continuing repeated the goal-gated stage. `save()` now stores the pending crossing and `startPressed()` restores it together with `pendingEvo`. Found by the Codex review on jsholmes/games pull request 38. Test: `node test/resume_cross.js`.

### After the round-three hand-back (8 Dec)

- **Rename.** A used slot row has a Name button beside the delete cross. It opens the same in-page name field with the present name selected; `Slots.rename()` rewrites only the name. This is for the moved-in game, which is called "Player 1" until someone says whose it is. Test: `node test/rename.js` (1280x720, 390x844, 844x390).

## Family players and online saves (10 Dec)

- `build.js` inlines `family/family.js` as a classic `<script>` before the module (`/*__FAMILY__*/` in `src/index.html`). `src/js/56_family.js` (`Fam`) is the glue.
- Once a grown-up signs in on this device, the title lists the family kids (green, "online") above the four device slots. Kid rows have no Name or delete: grown-ups manage kids in Brainblades.
- `Game.slot` is a number for a device slot or `'kid:<id>'` for a kid. A kid's save goes through `Family.save('deep-time', data, { player })`; device slots are untouched.
- First time a kid plays here with no online save, a device slot with the same name moves over as a fallback (it loses to any online save until they play on).
- Picking a device slot sets the family player to Just play. A Family / Family sign-in button on the title opens the family picker.
- If another device saved newer progress for the kid playing, this device stops saving over it and says so; the title picks up the newer game.
- Test: `node test/family.js` (pretend cloud, two devices).

## No world edge, and no bite hint before a mouth (13 Dec 2026)

John hit an invisible wall at the edge of the map: "either the world should be infinite and possibly procedural (preferred) or we should have some kind of obstacle that is the end of the world." He also saw "Space bite" before his animal could bite.

**The world goes on for ever** (`40_world.js`). The ground is built in square tiles (the size of the old ground chunks, a quarter of the old map across) from each stage's own height function, so it carries on as far as anyone goes. The 5 by 5 tiles around the player have ground, water and scenery; the nearest 3 by 3 are built at once and the rest one per frame, and tiles more than three away are dropped. Heights for anything that asks (`hAt`) come from height tiles made on demand and dropped when far. Scenery in a tile is seeded from the tile's position, so a tile looks the same every time it comes back, and grows as thickly as the old map had it where that kind can grow (estimated per kind when the stage is built). Each water tile has its own small height map. The stage layout (nursery, pools, goal, hazards) is still around the middle. Far out, each stage's height and zone functions simply continue: the sea stages run on as shallows one way and deep water the other, the estuary's banks and dry land go on beside it, and zone 1 (the far, dangerous end) goes on for ever. Animals and food were already spawned around the player. The edge stop for the player and animals, and the "Open water: turn back" hint, are gone.

**Bite** (`70_ui.js`, `90_game.js`, `main.css`). Until the lineage has a skull, the key legend leaves out "Space bite", the pause menu's controls line leaves out "Bite: Space", and the touch Bite button is hidden (it was dimmed) with Sprint moving into its corner. Pressing Space still says "No jaws yet".

**Test.** `test/edge.js [w h] [swim|0..7]` swims the Cambrian player 2.7 times past the old edge, then jumps 3 and 15 map-widths out in every stage and runs there, checking ground, scenery and bounded tile counts, with screenshots.
