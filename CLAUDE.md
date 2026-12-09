# Kit & Addie's Games

A family collection of small browser games, published with GitHub Pages at https://jsholmes.github.io/games/.

## Layout

- `index.html` is the home page. Its `GAMES` list decides which games appear and under whose heading.
- Each game is a folder with its own `index.html`, plus a picture in `img/` for the home page.
- Two games, `tidecrawl/` and `deep-time/`, are built from source in `source/`. Do not edit their `index.html` by hand: see `source/README.md` for how to build, test and publish them.
  Before changing either of them, read `source/PREMISE.md` (what was asked for) and `source/DIRECTION.md` (what has been decided since, what is still open, and what comes next).
- Every other game is a single hand-written `index.html` and is edited directly.
- The home page and each game here are installable apps that work offline. `sw.js` (one offline helper for the whole site) saves every page and file the games load, and `tools/make-apps.py` writes each game's `manifest.webmanifest`, its icons in `img/app/`, and an `<!-- app: -->` block in its `<head>`. Run that script after adding a game to `GAMES`. Don't hand-edit the app block.
- Installed apps on iPhone and iPad each keep their own storage, so the home-page app and a separately installed game do not share saves.
- `family/family.js` is the shared "Who's playing?" picker and save system, backed by the Brainblades family account. New saving should go through it: see `family/README.md`.

## Pull requests

- Work on a branch and open a pull request against `main`. Merging to `main` publishes the site.
- Codex reviews each pull request automatically. `.github/workflows/claude-code-review.yml` adds a Claude review once its credential is set up.
- Some of the authors here are children. Keep comments and commit messages plain and friendly.
