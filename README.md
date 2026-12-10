# Kit & Addie's Games

Every game Kit and Addie have made, plus a few of Mama's and Dad's, in one place: https://pandafox.games/

The site is hosted on Cloudflare Pages, which publishes `main` on every merge and gives each pull request its own preview link. The old address, https://jsholmes.github.io/games/, still works: it forwards players to the new one and brings their saved games along (see `tools/forward-old-site.py`).

To add a game, add a line to the `GAMES` list near the bottom of `index.html` (under `kit`, `addie`, `mama` or `dad`) and put a square picture in `img/`.

## Installing as apps

The home page is an app that can be installed on a phone, tablet or computer, and it saves every game in this repo so they work without internet. Each game here can also be installed on its own. On an iPhone or iPad: open the page in Safari, tap Share, then Add to Home Screen. In Chrome: use the install button on the home page, or Install in the browser menu.

After adding a game that lives in this repo, run `python3 tools/make-apps.py` (needs Pillow: `pip install pillow`). It makes the game's app icons, its `manifest.webmanifest`, and a short block in its `<head>`. `sw.js` is the offline helper; it finds each game's files by reading the pages, so it needs no list. Games on other websites (Cat Attack, Best Tree Friends, Pet Patch, BrainBlades) open in the browser and are installed from their own sites.

