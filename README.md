# Kit & Addie's Games

Every game Kit and Addie have made, plus a few of Dad's, in one place: https://jsholmes-games.pages.dev/

The site is hosted on Cloudflare Pages, which publishes `main` on every merge and gives each pull request its own preview link. The old address, https://jsholmes.github.io/games/, still works: it forwards players to the new one and brings their saved games along (see `tools/forward-old-site.py`).

To add a game, add a line to the `GAMES` list near the bottom of `index.html` (under `kit`, `addie` or `dad`) and put a square picture in `img/`.
