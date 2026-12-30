# Kit & Addie's Games

A family collection of small browser games, published with Cloudflare Pages at https://pandafox.games/.

## Layout

- `index.html` is the home page. Its `GAMES` list decides which games appear and under whose heading.
- Each game is a folder with its own `index.html`, plus a picture in `img/` for the home page.
- Pointing at a game on the home page plays a short gameplay clip from `img/clips/<picture name>.mp4`. `tools/record-clips.js` records them (how to run it is at the top of that file); a game without a clip just shows its picture.
- Two games, `tidecrawl/` and `deep-time/`, are built from source in `source/`. Do not edit their `index.html` by hand: see `source/README.md` for how to build, test and publish them.
  Before changing either of them, read `source/PREMISE.md` (what was asked for) and `source/DIRECTION.md` (what has been decided since, what is still open, and what comes next).
- Every other game is a single hand-written `index.html` and is edited directly.
- `fastest-fish/` has several pages that share its data files. Link between them with `.html` on the end (`quiz.html`, not `quiz`), because that is how `sw.js` finds pages to save for offline. Keep its pictures small (about 1200 pixels at most): every visitor's device saves them. Photo credits are in its `IMAGE-CREDITS.md`.
- `candy-cast/` is a real-fishing game in small code files under `js/`: `species.js` (the first fish and how they behave; `species-fresh.js` and `species-salt.js` hold the world fish, `species-deep.js` the fifty big deep sea ones, and `homes-*.js` where each one lives), `fight.js` (the fight and the adaptive difficulty), `tackle.js` (rods, reels, lines, hooks), `state.js` (saves, coins, and what places and boats cost), `world*.js` (water and places: `world-spots.js` has the ten hand-made spots, `world-places.js` builds any other place from its record), `top100.js` (the 100 real spots), `places.js` (what a place is, and which fish live there), `find-place.js` with `data/` (typing a place; made by `candy-cast/tools/build-places.py`, tested by `node candy-cast/tools/test-places.mjs`), `make-spot.js` (the Make Spot button), `boats.js` (all the boats, their prices and which waters they suit; the 3D boats are in `boats-small.js`, `boats-motor.js` and `boats-world.js`), `boat-yard.js` (the screen where you pick a boat), `world-afloat.js` (puts you in the boat you picked), `map.js` (the world map), `top-views.js` (map pictures in `views/`), `landing*.js` (how each fish is brought in: nets, cradles and so on), `fish3d.js` (3D fish made from the pictures in `fish/`), `hold3d.js` (hands that bend round the fish you caught), `photos.js` (catch photos for the Fish Book, kept only on this device), `main.js` (cameras and the game loop), `panels.js` (menus). A new code file also needs a `modulepreload` line in its `index.html`, or it won't be saved for offline. Fish picture credits are in `fish/CREDITS.md`. `fish-shapes.js` is generated.
- `404.html` must stay. Without it Cloudflare answers wrong addresses with the home page, and `sw.js` saves hundreds of copies of it.
- The home page and each game here are installable apps that work offline. `sw.js` (one offline helper for the whole site) saves every page and file the games load, and `tools/make-apps.py` writes each game's `manifest.webmanifest`, its icons in `img/app/`, and an `<!-- app: -->` block in its `<head>`. Code is fetched fresh when there is internet (so updates show at once); pictures come from the saved copy first. Run that script after adding a game to `GAMES`. Don't hand-edit the app block.
- Installed apps on iPhone and iPad each keep their own storage, so the home-page app and a separately installed game do not share saves.
- `_headers` sets the site's response headers on Cloudflare Pages.
- The old GitHub Pages address forwards to the new one: every page carries a small `<!-- moved -->` script that only runs there, and `move/index.html` copies the saves across. After adding a game page, run `python3 tools/forward-old-site.py` so its old link forwards too.
- `family/family.js` is the shared "Who's playing?" picker and save system, backed by the Brainblades family account. New saving should go through it: see `family/README.md`.

## Getting changes onto the site

- We work straight on `main` (trunk based). Make small changes, run the game's tests, commit to `main` and push. Pushing to `main` publishes the site, so only push what is tested and working.
- Don't open a pull request unless John asks for one. If one is open, Codex reviews it and Cloudflare posts a preview link on it.
- After pushing, check that the live page has the change, and close any issue it fixes.
- Some of the authors here are children. Keep comments and commit messages plain and friendly.
