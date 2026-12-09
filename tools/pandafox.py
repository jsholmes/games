"""The PandaFox: our studio mascot, a red fox with panda eye patches, drawn as pixel art.

Each letter below is one pixel. tools/make-apps.py uses this to draw img/pandafox.svg
(the logo and the browser-tab icon) and the home page's app icons.
To change the mascot, edit the picture here and run python3 tools/make-apps.py.
"""
from PIL import Image

PICTURE = [
    "..KK............KK..",
    "..KDK..........KDK..",
    "..KDDK........KDDK..",
    "..KDPOK......KOPDK..",
    "..KOPPOKKKKKKOPPOK..",
    ".KOOPPOOOOOOOOPPOOK.",
    ".KOOOOOOOOOOOOOOOOK.",
    "KOOOOOOOOOOOOOOOOOOK",
    "KOOOOKKKOOOOKKKOOOOK",
    "KOOKKKEKKOOKKEKKKOOK",
    "KOKKKKKKKOOKKKKKKKOK",
    "KWKKKKKKOWWOKKKKKKWK",
    "KWWKKKKOWWWWOKKKKWWK",
    "KWWWKKWWWWWWWWKKWWWK",
    "KWWWWWWWWKKWWWWWWWWK",
    ".KWWWWWWWKKWWWWWWWK.",
    "..KWWWWWKWWKWWWWWK..",
    "...KKWWWWWWWWWWKK...",
    ".....KKKKKKKKKK.....",
]
COLOURS = {
    'K': '#2a1a28',   # outline and panda patches
    'O': '#f47b2a',   # fox orange
    'D': '#c4521c',   # darker orange inside the ear tips
    'P': '#ffbfa8',   # pink inside the ears
    'W': '#fff7ec',   # white face
    'E': '#ffffff',   # sparkle in the eyes
}
WIDTH, HEIGHT = len(PICTURE[0]), len(PICTURE)


def svg():
    """The mascot as a small SVG: one rectangle per run of same-coloured pixels."""
    rects = []
    for y, row in enumerate(PICTURE):
        x = 0
        while x < WIDTH:
            c = row[x]
            run = 1
            while x + run < WIDTH and row[x + run] == c:
                run += 1
            if c in COLOURS:
                rects.append(f'<rect x="{x}" y="{y}" width="{run}" height="1" fill="{COLOURS[c]}"/>')
            x += run
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -2 {WIDTH + 2} {WIDTH + 2}" '
            f'shape-rendering="crispEdges">' + ''.join(rects) + '</svg>\n')


def image(scale):
    """The mascot as a picture with a see-through background, each pixel scale x scale."""
    img = Image.new('RGBA', (WIDTH, HEIGHT), (0, 0, 0, 0))
    for y, row in enumerate(PICTURE):
        for x, c in enumerate(row):
            if c in COLOURS:
                img.putpixel((x, y), tuple(int(COLOURS[c][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return img.resize((WIDTH * scale, HEIGHT * scale), Image.NEAREST)
