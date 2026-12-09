#!/usr/bin/env python3
"""Make the old GitHub Pages address send players to the new one, saves and all.

The games moved from https://jsholmes.github.io/games/ to Cloudflare Pages. GitHub Pages
still publishes this repository, so every page carries a tiny script (between the
`<!-- moved -->` markers) that only runs on the old address. It packs up the saved games
kept in the browser there and hands them to move/index.html on the new address, which
copies them in and opens the same game. If the saves are too big to fit in a link,
the player simply stays on the old address, where everything still works.
Adding ?stay to an old link keeps the player on the old address (the move page offers
this when it can't confirm where the saves came from).
The grown-up's sign-in (family.session) is left behind on purpose: it is a secret,
and signing in again on the new address is easy.

Run this after changing NEW_SITE, or after adding a game page:
    python3 tools/forward-old-site.py
Tidecrawl and Deep Time are built from source/, so it edits their templates there too;
rebuild those two afterwards (see source/README.md).
"""
import pathlib
import re

NEW_SITE = "https://jsholmes-games.pages.dev"
OLD_HOST = "jsholmes.github.io"
OLD_BASE = "/games"

ROOT = pathlib.Path(__file__).resolve().parent.parent
START, END = "<!-- moved -->", "<!-- /moved -->"

SNIPPET = (
    START + "<script>/* The games moved to " + NEW_SITE + ". On the old address, bring the saved games along. */"
    "(function(){var L=location;if(L.hostname!=='" + OLD_HOST + "')return;"
    "var p=L.pathname,b='" + OLD_BASE + "';if(p.indexOf(b)!==0||/[?&]stay(=|&|$)/.test(L.search))return;"
    "var to=(p.slice(b.length)||'/')+L.search+L.hash,d={},n=0;"
    "try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k==='family.session')continue;d[k]=localStorage.getItem(k);n++;}}catch(e){}"
    "var u='" + NEW_SITE + "'+(n?'/move/#'+encodeURIComponent(JSON.stringify({to:to,data:d})):to);"
    # Browsers refuse very long links; then stay here rather than arrive without the saves.
    "if(u.length<1500000)L.replace(u);"
    "})();</script>" + END
)

PAGES = [p for p in ROOT.glob("**/index.html")
         if "node_modules" not in p.parts and p.parts[len(ROOT.parts)] not in ("source", "move")]
PAGES += [ROOT / "source/tidecrawl/src/template.html", ROOT / "source/deep-time/src/index.html"]

block = re.compile(re.escape(START) + r".*?" + re.escape(END) + r"\n?", re.S)
for page in sorted(PAGES):
    if page.relative_to(ROOT).parts[0] in ("tidecrawl", "deep-time"):
        continue  # built from source/: rebuild instead of editing by hand
    text = page.read_text()
    text = block.sub("", text)
    text, count = re.subn(r"(<head[^>]*>\n?)", lambda m: m.group(1) + SNIPPET + "\n", text, count=1)
    if not count:
        raise SystemExit(f"no <head> in {page}")
    page.write_text(text)
    print("forwarding", page.relative_to(ROOT))
