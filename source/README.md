# Source for Dad's games

The two games under "Dad's games" on the home page are each published as one built file:

| Game | Published file | Source |
|---|---|---|
| Tidecrawl (pixel art, side view) | `tidecrawl/index.html` | `source/tidecrawl/` |
| Deep Time (3D, seen from above) | `deep-time/index.html` | `source/deep-time/` |

**Never edit the published `index.html` of these two games by hand.** Change the source, build, and copy the result across. Building the source as committed gives exactly the published file.

`PREMISE.md` and `TECH.md` are the shared brief both games were built from. `DIRECTION.md` records what John has decided since, in his own words where possible, what is still open, and what comes next: read it before adding or changing a feature. Each game folder also has `BRIEF.md` (its own brief), `NOTES.md` (how it works, decisions, known weak points) and `PROGRESS.md`.

## Build and publish

Needs Node 18 or later.

```sh
cd source/tidecrawl        # or source/deep-time
npm install                # once: Playwright for the tests (and three.js for Deep Time's)
npx playwright install chromium   # once, unless CHROME_PATH points at a Chrome you already have
npm run build              # writes dist/index.html
npm run publish            # builds, then copies dist/index.html over the published file
```

- **Tidecrawl**: `build.js` joins `src/*.js` in name order inside one function, with `src/style.css` and `src/template.html`.
- **Deep Time**: `build.js` joins `src/js/*.js` and `src/css/main.css`. three.js is loaded at run time from cdn.jsdelivr.net. Narration recordings, when there are any, go in `dist/audio/<id>.mp3` next to the page, one per line of `narration.json`; rebuild after adding them. Without recordings the lines show as subtitles only.

The `<!-- app: -->` block in each game's source page (`src/template.html`, `src/index.html`) is written by `tools/make-apps.py` at the top of the repo, which makes the game installable and playable offline. Rebuild and publish after that script changes it.

## Tests

The tests drive the built `dist/index.html` in headless Chrome, so build first. Screenshots go to `shots/` (not committed). Set `CHROME_PATH` to use an installed Chrome instead of Playwright's own.

```sh
npm test                   # the main set for that game
```

Tidecrawl tests take a screen size and a script: `node test/shot.js <desk|phone|land> test/<name>.js`.

| Script | What it covers |
|---|---|
| `tut.js` | new player, name entry, controls choice, every tutorial step with real keys or touches |
| `slots.js` | save slots: the move from the single save, two players, rename, erase, blocked storage |
| `tap.js` | the tap control scheme |
| `learn.js` | field guide study, bonus questions, saving, food and danger marks |
| `guide.js` | field guide NEW marks since the last look, era headings, smooth drag, flick and wheel scrolling |
| `armor.js` | light armour slows bites; hard shells (and a curled Isotelus) bounce bites until your jaws crack shells; molting and the bare tail of Bothriolepis |
| `eggs.js` | laying eggs at spawning grounds: stop or bite there, your own kind of egg, running past, hatching from your last clutch, shelled eggs on the dry bank |
| `guard.js` | a boss guards the way on in the first two seas: the exit stays shut until it is beaten or slipped past unseen, and a second try starts fresh |
| `nudge.js` | gentle pushes toward the guide: dot and glow, spawning-ground reminders that back off, death-screen tips (bosses from the first loss), peek after a wrong bonus answer |
| `bot.js` | an autopilot plays to the ending (`SEED=n` changes the run) |
| `mash.js` | pressing OK quickly after buying does not give the part back |
| `layers.js` | foreground plants stay on their floor from the surface to the bottom of every stage |
| `why.js` | the "why is this happening?" card before a stage event, shown once, and WHY? on the map |
| `sea.js` | the map fork after the Devonian Reef, the Dying Seas survival chapter and its bottleneck |
| `tree.js` | body plans as a tree: a side branch, ruling out the other branch, parts each branch keeps |
| `t3.js`, `t4.js`, `ui.js`, `soak.js` | smoke runs, menus at each size, a long run |
| `musiclive.js` | each stage plays its own song, and the stage song carries on after a boss |

`npm run music` (`node test/music.js [song]`) checks every song's bars and chords and renders each one to `shots/music/<song>.mp3` so you can listen without playing. The songs are written in `src/04b-songs.js`; the notation is explained at the top of that file and of the music part of `src/04-audio.js`.

Deep Time tests are run directly: `node test/<name>.js`. Deep Time needs WebGL; the tests run Chrome with software rendering, so they are slow but need no graphics card.

| Script | What it covers |
|---|---|
| `full.js` | an autopilot plays from a new game to the ending |
| `edge.js` | the world has no edge: swim past the old edge, jump far out in every stage |
| `tut.js keys\|touch\|land\|small\|practice` | every tutorial step, the bite lesson, the practice game |
| `slots.js`, `rename.js` | save slots, the move from the single save, rename, delete, blocked storage |
| `resume_cross.js`, `rebuild.js`, `robust.js` | reload during a stage crossing, a quality change during the tutorial, missing WebGL or library, a soak run |
| `r2a.js`, `r2b.js`, `r2c.js`, `narr.js`, `titles.js`, `layout3.js`, `bite3.js`, `ui.js` | questions, sibling choice, predictions, narration, title and phone layouts |

## Not yet done or checked

- Neither game has been tested on a real phone, only in Chrome's emulation.
- Deep Time's narration is written (`narration.json`) but not recorded.
- Both games lean easy, and nobody has listened to the sound.
