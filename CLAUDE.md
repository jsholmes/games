# Kit & Addie's Games

A family collection of small browser games, published with Cloudflare Pages at https://pandafox.games/.

## Layout

- `index.html` is the home page. Its `GAMES` list decides which games appear and under whose heading.
- Each game is a folder with its own `index.html`, plus a picture in `img/` for the home page.
- Pointing at a game on the home page plays a short gameplay clip from `img/clips/<picture name>.mp4`. `tools/record-clips.js` records them (how to run it is at the top of that file); a game without a clip just shows its picture.
- Two games, `tidecrawl/` and `deep-time/`, are built from source in `source/`. Do not edit their `index.html` by hand: see `source/README.md` for how to build, test and publish them.
  Before changing either of them, read `source/PREMISE.md` (what was asked for) and `source/DIRECTION.md` (what has been decided since, what is still open, and what comes next).
- Every other game is a single hand-written `index.html` and is edited directly.
- The home page and each game here are installable apps that work offline. `sw.js` (one offline helper for the whole site) saves every page and file the games load, and `tools/make-apps.py` writes each game's `manifest.webmanifest`, its icons in `img/app/`, and an `<!-- app: -->` block in its `<head>`. Run that script after adding a game to `GAMES`. Don't hand-edit the app block.
- Installed apps on iPhone and iPad each keep their own storage, so the home-page app and a separately installed game do not share saves.
- `_headers` sets the site's response headers on Cloudflare Pages.
- The old GitHub Pages address forwards to the new one: every page carries a small `<!-- moved -->` script that only runs there, and `move/index.html` copies the saves across. After adding a game page, run `python3 tools/forward-old-site.py` so its old link forwards too.
- `family/family.js` is the shared "Who's playing?" picker and save system, backed by the Brainblades family account. New saving should go through it: see `family/README.md`.

## Pull requests

- Work on a branch and open a pull request against `main`. Merging to `main` publishes the site. Cloudflare posts a preview link on each pull request.
- Codex reviews each pull request automatically. `.github/workflows/claude-code-review.yml` adds a Claude review once its credential is set up.
- Some of the authors here are children. Keep comments and commit messages plain and friendly.
