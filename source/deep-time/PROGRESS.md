# Deep Time: progress notes

Build: `node build.js` -> dist/index.html. Tests in test/ (headless Chrome + SwiftShader, CDN intercepted to node_modules/three):
t1.js (title+play), t2.js (bot generation + evo), era.js (per-stage shot; POS=x,z env), sheet.js (model contact sheet), full.js (whole run to ending),
robust.js (no library / no WebGL / save+continue / pause / soak), ui.js (touch stick, death, portrait+landscape UI, frame times), endshot.js (title + ending).

## Done
All five steps of the plan: vertical slice; four ocean stages + estuary (leaving the water); shore, swamp, uplands, ending card; forecasts/events, field guide, autosave; visual and balance pass; audio.

## Possible next steps
- Light shafts, richer hazard visuals (flames, smoke), more varied scenery near nurseries.
- Jaw/tooth visibility from straight above; nicer limb gait (single rigid swing at present).
- Real-device frame-rate measurement.

## Known issues
See NOTES.md.

# ROUND TWO (educational pass) — plan and status. Update the checkboxes as you go.
Coordinator's fix to keep: save() stores `cross` with pendingEvo; startPressed() restores both (test/resume_cross.js).
Order: 6, 7, 1, 2, 5, 8, 3, 4. Build + test after each.
Design decisions:
- 6 Marks: coloured rings under animals (InstancedMesh in World): green food, grey too tough, amber bites back if bitten, red hunter; classes from Player.wouldEat / Sim.dangerous each frame. Base food edge marker for everyone; Keen smell widens it and adds a prey marker. One-line legend toast first time + legend in pause menu.
- 7 Saves: Store.set then read back; "Saved" chip; Save row in pause menu; title says what Continue loads; blocked storage reported once.
- 1 Study: Sim.seen[id] bitmask 1 seen / 2 watched (4 s near) / 4 tasted (first bite either way). Reward 2+stage points. Tips generated from the species' real numbers (54_study.js). Guide button flashes 15 s; guide opens on last learned; tip first, text scrolls.
- 2 Quiz (73_quiz.js): 12 mastery questions reusing the vetted facts from tidecrawl 05b-quiz.js (plus 5 alternates on retry). Mastery = permanent stat mod applied in computeStats via global Mastery.won (saved). Wrong: shows answer + why, retry after 30 more points earned. Bot never sees the card.
- 5 Clutch (74_clutch.js): after breeding, three siblings (parent sliders +-1 on one or two traits), pick one, then Evo with base = sibling. State 'clutch'.
- 8 Narration (75_narr.js): narration.json -> embedded by build.js as NARRATION; build.js also embeds the list of mp3 files found in dist/audio (NARR_HAVE) because any request for a missing file logs a console error in Chrome. Queue, subtitles always, ducking, settings (on/off, volume).
- 3 Predict: EVENTS[*].predict {q, a:[right, wrong, wrong], why}; asked on the forecast card in the Evo World tab; result shown on the next clutch screen, +8 points if right.
- 4 Recap: stage card gains a recap block (timeline + resembles); ending lists the path per stage with extinct side branches (stage.lost).
Status: [x]6 [x]7 [x]1 [x]2 [x]5 [x]8 [x]3 [x]4 code written and full.js passes; [x]screens checked at 3 sizes (test/r2a.js, r2b.js, r2c.js) [x]narration audio test (test/narr.js) [x]NOTES; final suite run done (full, resume_cross, robust, ui, narr, r2a-c all pass); report sent

ROUND THREE (tutorial + save slots)
Plan: (1) 55_slots.js + migration + title slot picker + name sheet + delete confirm + pause naming; (2) 77_tut.js six waiting steps + bite lesson + toast hold + no harm + Skip + How to play; (3) tests tut.js / slots.js / titles.js / layout3.js / bite3.js; (4) fresh screenshots at 1280x720, 390x844, 844x390, 375x667; (5) full regression; (6) NOTES.
Decisions:
- Slots: keys deeptime.v1.slot1..4 + deeptime.v1.cur; settings stay in deeptime.v1.settings. Old deeptime.v1.save -> first free slot as "Player 1", tut:1, deleted only after read-back; if the write fails Slots.legacy makes that slot read through to the old key.
- window.__dtTest (set by test/lib.js unless launch({real:true})) = no name sheet, no tutorial; bot also off. Game.startPressed kept for old tests.
- Tut.active => UI.toast holds, Player.hurt returns false, Sim.attack on the player makes the hunter rest, legacy Game.tutorial hints off (Game.tut = 9), #sight hidden on phones (body.tut-on).
- Practice animal: slowest non-hunting species of the stage (watch) or a soft one scaled to 0.26 x player length, top speed x0.3, tame, bite reach x1.5 (bite); placed by Tut.clear() in screen space measured from the player; marker class 'tu' in UI.markers.
- Bite lesson: first play with grade >= 1 and !tutBite (also for migrated saves); ends at breeding and returns next generation, 3 times at most (tutBiteN).
- "How to play": Game.practice, slot 0, nothing saved; after step 6 a card, then a lent skull (genome.i.cranium) and the bite lesson, then a closing card and the title.
- #tut lives inside #hud next to #toast, so sheets cover it and it hides with the HUD.
- Clutch ignores clicks for 600 ms after opening (ghost tap from LAY EGGS picked a sibling on touch).
Status: [x] slots [x] tutorial [x] tests written and passing [x] screenshots judged at four sizes [x] regression on the final build [x] NOTES
