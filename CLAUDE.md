# Kit & Addie's Games

A family collection of small browser games, published with GitHub Pages at https://jsholmes.github.io/games/.

## Layout

- `index.html` is the home page. Its `GAMES` list decides which games appear and under whose heading.
- Each game is a folder with its own `index.html`, plus a picture in `img/` for the home page.
- Two games, `tidecrawl/` and `deep-time/`, are built from source in `source/`. Do not edit their `index.html` by hand: see `source/README.md` for how to build, test and publish them.
- Every other game is a single hand-written `index.html` and is edited directly.

## Pull requests

- Work on a branch and open a pull request against `main`. Merging to `main` publishes the site.
- Codex reviews each pull request automatically. `.github/workflows/claude-code-review.yml` adds a Claude review once its credential is set up.
- Some of the authors here are children. Keep comments and commit messages plain and friendly.
