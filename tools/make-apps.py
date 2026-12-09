#!/usr/bin/env python3
"""Makes the home page and every game on this site installable as an app.

Run it after adding a game to the GAMES list in index.html:

    python3 tools/make-apps.py

It needs Pillow (pip install pillow). For the home page and each game in this repo it writes:
  - img/app/<folder>-192.png, -512.webp, -180.png: app icons made from the game's picture
  - <folder>/manifest.webmanifest: the app's name, icon and colours
  - a short block in the game's <head> that links those and starts sw.js (the offline helper)

Running it again just rewrites the same things. Games on other websites are skipped.
Tidecrawl and Deep Time are built from source/, so for those it edits the source page;
rebuild and publish them afterwards (see source/README.md).
"""
import json
import pathlib
import re
import sys

from PIL import Image, ImageDraw

import pandafox

ROOT = pathlib.Path(__file__).resolve().parent.parent
APP_IMG = ROOT / 'img' / 'app'
BUILT_FROM_SOURCE = {
    'tidecrawl': ROOT / 'source' / 'tidecrawl' / 'src' / 'template.html',
    'deep-time': ROOT / 'source' / 'deep-time' / 'src' / 'index.html',
}
START, END = '<!-- app:', '<!-- /app -->'
# Older copies of these tags inside a game page; the app block replaces them.
OLD_TAGS = re.compile(r'^[ \t]*<(?:meta name="(?:apple-mobile-web-app-capable|mobile-web-app-capable|apple-mobile-web-app-title)"'
                      r'|link rel="(?:apple-touch-icon|manifest)")[^>]*>[ \t]*\n', re.M)


def read_games():
    """The local games from the GAMES list in index.html, as dicts with name, short, url, img."""
    text = (ROOT / 'index.html').read_text()
    games = []
    for line in text.split('const GAMES')[1].split('};')[0].splitlines():
        if 'url:' not in line:
            continue
        get = lambda key: (re.search(key + r':\s*"([^"]*)"', line) or [None, None])[1]
        url = get('url')
        if not url or re.match(r'https?:', url):
            continue
        name = get('name').replace('­', '')
        games.append({'name': name, 'short': get('short') or name, 'folder': url.strip('/'), 'img': get('img')})
    return games


def edge_colour(img):
    """A colour for the splash screen: the average of the picture's border."""
    small = img.convert('RGB').resize((16, 16))
    px = [small.getpixel((x, y)) for x in range(16) for y in range(16) if x in (0, 15) or y in (0, 15)]
    return '#%02x%02x%02x' % tuple(sum(p[i] for p in px) // len(px) for i in range(3))


def save_icons(img, stem):
    APP_IMG.mkdir(parents=True, exist_ok=True)
    img = img.convert('RGB')
    img.resize((192, 192), Image.LANCZOS).save(APP_IMG / f'{stem}-192.png', optimize=True)
    img.resize((180, 180), Image.LANCZOS).save(APP_IMG / f'{stem}-180.png', optimize=True)
    img.resize((512, 512), Image.LANCZOS).save(APP_IMG / f'{stem}-512.webp', quality=88)


def icon_list(prefix, stem):
    return [
        {'src': f'{prefix}img/app/{stem}-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
        {'src': f'{prefix}img/app/{stem}-512.webp', 'sizes': '512x512', 'type': 'image/webp', 'purpose': 'any'},
        {'src': f'{prefix}img/app/{stem}-512.webp', 'sizes': '512x512', 'type': 'image/webp', 'purpose': 'maskable'},
    ]


def write_manifest(path, manifest):
    path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')


def add_head_block(page, prefix, stem, short, manifest_href):
    """Puts the app block just before </head>, replacing an older one."""
    html = page.read_text()
    html = re.sub(re.escape(START) + r'.*?' + re.escape(END) + r'\n', '', html, flags=re.S)
    html = OLD_TAGS.sub('', html)
    scope = prefix or './'
    block = (f'{START} lets this be installed and played offline. Made by tools/make-apps.py -->\n'
             f'<link rel="manifest" href="{manifest_href}">\n'
             f'<link rel="apple-touch-icon" href="{prefix}img/app/{stem}-180.png">\n'
             f'<meta name="apple-mobile-web-app-capable" content="yes">\n'
             f'<meta name="mobile-web-app-capable" content="yes">\n'
             f'<meta name="apple-mobile-web-app-title" content="{short}">\n'
             f'<script>if("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker'
             f'.register("{prefix}sw.js", {{ scope: "{scope}", updateViaCache: "none" }}).then(() => navigator.serviceWorker.ready)'
             f'.then((r) => r.active && r.active.postMessage({{ type: "save-everything" }})).catch(() => {{}});</script>\n'
             f'{END}\n')
    if '</head>' not in html:
        sys.exit(f'{page}: no </head>')
    html = html.replace('</head>', block + '</head>', 1)
    page.write_text(html)


NIGHT = '#1b1033'   # the home page's night-sky colour


def make_launcher_icon():
    """The PandaFox mascot on the night sky, for the home page's app icon and browser tab."""
    (ROOT / 'img' / 'pandafox.svg').write_text(pandafox.svg())
    size = 512
    icon = Image.new('RGB', (size, size), NIGHT)
    draw = ImageDraw.Draw(icon)
    for x, y, s in [(70, 80, 10), (430, 60, 8), (450, 400, 10), (60, 420, 8), (250, 40, 6), (120, 250, 6), (400, 240, 6)]:
        draw.rectangle((x, y, x + s - 1, y + s - 1), fill='#ffe27a')   # pixel stars
    draw.ellipse((56, 56, size - 56, size - 56), fill='#3a2472')        # a glow, so the dark outline shows
    fox = pandafox.image(16)                 # 320 x 304: stays inside the middle 75%, so round masks don't cut it
    icon.paste(fox, ((size - fox.width) // 2, (size - fox.height) // 2 + 8), fox)
    save_icons(icon, 'launcher')
    tab = Image.new('RGBA', (64, 64), (0, 0, 0, 0))   # browser-tab icon for browsers that can't show the SVG
    fox = pandafox.image(3)
    tab.paste(fox, ((64 - fox.width) // 2, (64 - fox.height) // 2), fox)
    tab.save(APP_IMG / 'favicon-64.png', optimize=True)


def main():
    games = read_games()
    make_launcher_icon()
    write_manifest(ROOT / 'manifest.webmanifest', {
        'name': 'PandaFox Games', 'short_name': 'PandaFox',
        'description': 'All of Kit and Addie\'s games (and a few of Dad\'s) in one app.',
        'start_url': './', 'scope': './', 'display': 'standalone',
        'background_color': NIGHT, 'theme_color': NIGHT,
        'icons': icon_list('', 'launcher'),
    })
    add_head_block(ROOT / 'index.html', '', 'launcher', 'PandaFox', 'manifest.webmanifest')

    for g in games:
        folder = ROOT / g['folder']
        picture = Image.open(ROOT / g['img'])
        save_icons(picture, g['folder'])
        main_page = BUILT_FROM_SOURCE.get(g['folder'], folder / 'index.html')
        theme = re.search(r'name="theme-color" content="([^"]+)"', main_page.read_text())
        colour = theme[1] if theme else edge_colour(picture)
        write_manifest(folder / 'manifest.webmanifest', {
            'name': g['name'], 'short_name': g['short'],
            'start_url': './', 'scope': './', 'display': 'fullscreen',
            'background_color': colour, 'theme_color': colour,
            'icons': icon_list('../', g['folder']),
        })
        pages = [main_page] + sorted(p for p in folder.glob('*/index.html'))
        for page in pages:
            depth = 1 if page == main_page else 2
            add_head_block(page, '../' * depth, g['folder'], g['short'], '../' * (depth - 1) + 'manifest.webmanifest')
        print(f"{g['name']}: {len(pages)} page(s)")
    print('Done. If Tidecrawl or Deep Time changed, rebuild them: cd source/<game> && npm run publish')


if __name__ == '__main__':
    main()
