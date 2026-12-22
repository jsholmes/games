# Where these two games are going

This is the record of what John (Dad) is going for with Tidecrawl and Deep Time, what has been
decided since the games were first specified, what is still open, and what comes next. It was
written on 9 December 2026 from the conversation in which both games were built, so that
whoever works on them next does not have to guess.

Read `PREMISE.md` first: it holds the decisions from the opening interview (the world, the goal,
the realism rules). This file covers everything after that. Each game's `NOTES.md` explains how
its features work; this file explains why they exist.

Words in quotation marks are John's own. Anything not in quotation marks is a summary.

## The idea

John remembers E.V.O.: Search for Eden and wants a new game of that kind. Asked what the player
should be able to evolve, he listed body parts, stats, abilities and whole new forms, and added:
"Think real evolution." His children Kit and Addie play the games on this site, and their
reactions have driven most of the changes below.

## Why there are two games

Early on the choice was between a side-view game and a top-down one, and between "Retro pixel
art" and "3d ultra realistic AAA". John's answer was to build both:

> "spec the game both ways and have 2 different agents implement 2 different games. Then see
> what we like from each"

- **Tidecrawl** is the pixel-art, side-view game.
- **Deep Time** is the 3D game seen from "Above, looking down". He was told that AAA realism is
  out of reach for a browser game in one file, and chose to "Push realism anyway".
- Each game designs its own rules ("Different rules"). Both cover "Ocean plus first land era".

**The comparison has not happened yet.** Nobody has decided to drop either game or to merge
them. Until John says otherwise, keep both, and when he asks for a feature assume he wants it
in both, each in its own style (that is how the tutorial and the save slots were done).

## Decisions made along the way

### Learning about evolution

> "i want people to learn about evolution since we decided to base this on real life"

It should be "nothing super hard", and the game should be "at least as, if not more, fun".

- **The field guide is filled in by studying.** Watching an animal and tasting it each reveal
  part of its entry, with a small reward, and the game points the player towards the guide.
- **Bonus questions, not discounts.** Questions first gave a discount on a purchase. John
  rejected that: "a discount's easy to pass up because getting points is so easy in this game.
  But a permanent bonus that you can't get otherwise seems beneficial. Maybe certain things can
  just be locked unless you answer the question correctly." So a right answer now gives a
  permanent bonus that points cannot buy. A wrong answer costs nothing and can be tried again
  later.
- Deep Time added its own ideas in the same spirit: choosing between three slightly different
  siblings each generation (variation and selection), and predicting which body will cope with
  the coming conditions.
- **Laying eggs at spawning grounds** (Tidecrawl, 13 Dec 2026). Players kept seeing "Spawning
  ground reached" and asking what to do there. John: "We should like let people lay eggs, right?"
  Now you stop there to lay a clutch of your own kind of egg, and a sibling hatches from your last
  clutch if you fall. Shelled eggs go on dry land, which shows why the amniote egg mattered.

Keep to this when adding anything educational: the lesson should be something the player does
and is rewarded for, never a wall of text or a test that blocks play.

### Pointing players at the field guide (13 December)

> "when we notice a player never using the guide, we should think of sort of subtle ways to tell them that using the guide will be helpful to them. And keep doing this, Let's be persistent, but kind and gentle."

From a list of six, John chose: the GUIDE button glows (with a NEW dot) instead of nagging; a hint when stuck; "peek at the guide and try again" after a wrong bonus answer; and easing off after the guide is used, then gently coming back. He added: "if they lose to bosses maybe the guide on them would show you what to do", so boss pages now say how to win and the death screen points there. Not chosen: rewards for reading, and the creature "wondering" aloud.

### Bosses guard the way on (13 December)

The 9 December playtest found bosses could just be swum past. Reviewing the Permian plan, John agreed each boss should block the way on, and asked for "levels 1 and 2" to be checked for the same kinds of issues. Now, the first time through the Cambrian and Ordovician, the exit stays shut until the boss is beaten or slipped past without it seeing you, by that stage's own way round (a crack under a rock shelf; keeping up near the surface). Being seen is explained on the spot, and you can go back and try again. Later stages can switch it on with the same `guard` flag. The same check also made each guide page say what became of the animal's kind.

### Armour that means what it says (14 December)

John noticed the game said "too tough for your jaws" while he went on eating the animal anyway: "some creatures I just can't affect... this applies to all levels and eras." He chose two kinds of armour for Tidecrawl. Light armour only slows your bites. Hard shells stop them completely until your jaws can crack shells, except at a weak moment the real animal had (a freshly molted trilobite or Arthropleura, Bothriolepis' bare tail). The guide explains why each shell works instead of pointing at a menu. How it works: `tidecrawl/NOTES.md`, "Light armour and hard shells".

### Making the world readable

John could not tell where food was or what was safe to eat: "I can't really tell which things I
can versus can't eat, just in an obvious way." He asked for about five ideas and for the best
one or two to be built. What was built: marks at the edge of the screen pointing to food before
the animal has eyes, and a mark on each animal showing what it is to you (food, too tough,
leaves you alone, dangerous). Deep Time uses coloured rings and an edge pointer.

### Controls (Tidecrawl)

- The Evolve button sat too close to the buttons pressed all the time, so it was moved.
- A second touch scheme was added at his request: "you just touch where you want to go and
  double tap to dash or hold on another creature to bite it. This can be a preference."
- The two schemes are TAP and STICK. New players on a touch screen are shown both and told TAP
  is the easiest and STICK gives more control.

### Biting: still open

John thinks a bite should not need a button: "It should happen as soon as you run into them if
there's something you can bite." His one reservation: "the only reason we wouldn't want
automatic biting is if it were very clear to the player which things they should bite and which
things they should not bite."

He was asked, and has not answered, how automatic biting should treat animals that only fight
back when provoked: (A) bite them too, or (B) mark them and bite them only when the player
dashes at them. **Biting is therefore still a button** in the stick and keyboard schemes. Do not
change it without asking him.

### Saving and players

- "since these games are long and involved, let's give the ability for players to save their
  game / progress." Saving is automatic and visible, with a save row in the pause menu.
- "I'd also like to add save slots so that multiple different people can play on the same
  browser." Each game has four named slots. A game saved before slots existed appears as
  "Player 1" and can be renamed.

### Tutorials

> "people don't understand that there are two different control schemes you can pick and which
> one is better. And also, Addie didn't know how to attack something or that you could dash or
> how to dash."

Hints on screen had not been enough. Both games now open with a hands-on tutorial in which each
step waits until the player has done the thing. Anything new that a player must do to get
anywhere should be taught the same way.

### Narration (Deep Time only)

John has an ElevenLabs account and suggested a voiceover, then wondered whether it would be
"out of place in the 8-bit world", so it is for the 3D game only. The voice he asked for:

> "a warm, hushed documentary narrator voice with a British accent... A sort of older, British,
> hushed, warm man."

It is to be an original narrator, not an imitation of any real presenter.

**Where it stands:** the script is written (58 lines in `deep-time/narration.json`) and the
game already plays `audio/<id>.mp3` beside the page when the files exist, showing subtitles
either way. One test line has been recorded in his ElevenLabs account, in a flow called "Deep
Time narration", with the library voice "Liam Dale" directed to speak softly and warmly. He has
not yet said whether that voice is right. The rest is not recorded, because the workspace the
games were built in could not download audio from ElevenLabs; the files need another route
into the repository.

### Tidecrawl grows into a branching tree (9 December)

John asked to make Tidecrawl "much bigger / longer / more replayable" in three ways: "multiple
valid paths through the game so that different players can evolve different things and still
make it through", bigger environments, and "more eras of fish". This applies to **Tidecrawl
only** for now. The full plan, with a diagram, is the doc "Tidecrawl: the branching map"
(https://claude.ai/artifact/8x8NMfj1jbWsb8Dkz7v6Ks). What he decided:

- **Different endings.** Nine branches (placoderm, shark and ray, ray-finned fish, lobe-fin fish,
  amphibian, mammal, reptile, pterosaur, dinosaur to bird) with about 30 endings, each a real
  kind of animal, chosen by the body you have built. Not one ending per branch: "not just bat or
  whale for mammal". One ending is a person: "yes you should be able to evolve to a person".
- **All the way to today, "and even the future"**, on both the sea route and the land route, with
  flight on land and routes back to the sea ("back to seas for sure!").
- **Length.** About 3 to 5 hours per ending, in era chapters of 30 to 45 minutes; 15 hours or
  more to see every ending.
- **Mass extinctions** are survival chapters, warned a chapter ahead. A body that does not fit
  comes out smaller, with half the cost of lost parts refunded. Never a game over.
- **When your branch really died out** (placoderms, pterosaurs, mosasaurs), "players should carry
  on as a surviving cousin, but it should be really clear that YOU died out and you get an option
  of a few cousins", with a free respec "so you can see what things DID work".
- **Record of Evolution** (from E.V.O.): save bodies and switch back to one, but switching costs
  points, because "otherwise it's like a free respec".
- **Replay.** A new run keeps no power. It keeps the album, the tree of endings found, and starts
  at any era already reached.
- **Bosses are not playable**, though a branch can grow into something like one.
- **Wild Evolution** after the first ending: strange combinations (claws on a shark, wings on a
  fish) are allowed, but "you have to get there through some process that is at least
  plausible". Creations are marked as imagined. Mythical creatures (unicorns, dragons) are for a
  possible v3 after the expansion.
- **Order.** "bigger and branching 1st", then new eras, released in waves "and we get a chance to
  polish as we go". Later waves are planned separately.

### The Permian, one stage at a time (13 December)

John agreed that the Permian Drylands ship one stage per release, each played by John and the
children before the next is built: first the Red Beds (the mammal-or-reptile fork, grazing, the dry
season's heat, Dimetrodon), then the Great Desert (digging, climbing, day and night), then the Karoo
(herds, burrow nests, the smoke before the Great Dying). Games that already reached the first egg on
dry land carry on into the Red Beds with the body they built. Dimetrodon guards the way on like the first
two bosses (see "Bosses guard the way on" above); you can slip past it only while it lies cooling
in the mud. The plan is the doc "Tidecrawl wave 3"
(https://claude.ai/artifact/2ThwU6qgAaQC4cgsmH9BTk).

### Ten fixes from playtest 2 (15 December)
A recorded playthrough, four critics and three models (Claude, Astra 6.3, Gemini 4 Neon) agreed on ten fixes, built together:
going back to play after evolving shows eggs hatching "many generations later"; cards wait about a second and a half before a
press goes on, and BACK steps back a page; more food in the Ordovician and the Coal Swamp; a bite just after a dash (or during
a jump) is a POUNCE that hits twice as hard; a doomed placoderm stops fighting when badly hurt and sinks while the screen says
why, with no death or lost points; cousin cards show what each cousin is worth; small iPhones get bigger text; the iPad
landscape controls card fits; and several science fixes (live birth wording, Dunkleosteus size, Hylonomus, the ground-feeling
bone instead of a hearing bone, fleshy tongue, Dimetrodon's sail). Ideas list and comparison: project files
tidecrawl-playtest-2/.

### How changes reach the site

The games are published from this repository, at John's request, so the children can play on
any computer. Codex reviews every pull request, and a Claude review is set up but waiting for
John to install the app and add its credential (see `.github/workflows/claude-code-review.yml`).

On 8 December John told the agent building these games: "From now on after codex review and
Claude review are satisfied with the code go ahead and merge". That was said to that agent in
that conversation. If you are a new session, check with him before relying on it.

On 22 December he replaced that: "why do you keep putting up PRs? i want changes to the game, not
PRs. use trunk based development". So tested changes now go straight to `main`, with no pull
request unless he asks for one. `CLAUDE.md` says how.

## Asked of John and not yet answered

Do not treat any of these as decided.

- How automatic biting should work (above).
- Whether the narration test voice is right, and how to bring the recordings across.
- An offer of a short save code for moving a game from one device to another.

## Known weak points

- Neither game has been played on a real phone by the people building it. All touch testing is
  Chrome's emulation, including the on-screen keyboard over the name field.
- Both games lean easy. John has noticed that points are easy to come by.
- Nobody building the games has heard their sound, and the narration has never been heard in
  the game.
- Deep Time's speed on a real phone is unknown.
- Each `NOTES.md` lists more, feature by feature.

## What comes next

In the order they were last discussed:

1. **Narration**: get John's verdict on the voice, record the lines, and ship the audio beside
   Deep Time's page.
2. **Claude review**: John finishes the two setup steps; the first pull request after that is
   the real test of the workflow.
3. **Watch the children play.** Every improvement so far came from something that confused
   them. Real phones and tablets in particular have never been tried.
4. **Compare the two games** and "see what we like from each".
5. **More of the world**, from the premise: later eras after the two built so far, and one day
   "expansions could unlock alien worlds". Eras, species and traits were kept in data tables
   for this reason.
6. **Tidecrawl's branching expansion** (see "Tidecrawl grows into a branching tree" above), in
   waves: first the body plans become a branching tree, the first four chapters get bigger with
   hazards that more than one body can pass, the first survival chapters and the Placoderm branch
   arrive, along with the Record of Evolution, album and endings tree; then the new eras.
