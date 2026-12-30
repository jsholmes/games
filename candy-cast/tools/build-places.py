#!/usr/bin/env python3
"""Makes the little map files in candy-cast/data/ that let you type nearly any place on Earth.

You only need this if you want to change which places the game knows. To run it:

  1. Make a work folder for the big downloads (about 500 MB, never put it in the repo).
  2. pip install numpy scipy shapely pillow
  3. python3 candy-cast/tools/build-places.py /path/to/work-folder

What it does:
  - reads towns from GeoNames (the npm package "all-the-cities")
  - reads lakes, rivers, seas, islands, mountains, countries and states from Natural Earth
  - reads our own list of famous fishing places, extra-places.txt
  - works out for each place: how far the sea is, which river and lake are nearest,
    how high up it is, how hilly it is, and what the climate is like
  - packs it all into small text columns (one letter for each fact), so it downloads fast.

js/find-place.js unpacks these files. If you change the packing here, change it there too.
Where the data comes from, and who to thank, is in data/CREDITS.md.
"""
import io, json, math, os, re, sys, tarfile, unicodedata, urllib.request, zipfile
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
import shapely
from shapely.geometry import shape, Point, LineString

Image.MAX_IMAGE_PIXELS = None
WORK = os.path.abspath(sys.argv[1])
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'data')
NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/%s.geojson'
CITIES = 'https://registry.npmjs.org/all-the-cities/-/all-the-cities-3.1.0.tgz'
CLIMATE = 'https://files.pythonhosted.org/packages/py3/k/kgcpy/kgcpy-1.1.8-py3-none-any.whl'
TILE = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/7/%d/%d.png'

# Countries where we keep every town over 1000 people. Everywhere else needs a bigger town.
SMALL_TOWNS = {'US', 'CA', 'GB', 'IE', 'AU', 'NZ'}
BIG_ENOUGH = 8000        # people, for the rest of the world
BIG_ENOUGH_COAST = 4000  # seaside towns are good for fishing, so smaller ones count


# ---------- downloading ----------
def grab(url, path):
    path = os.path.join(WORK, path)
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        for attempt in range(4):
            try:
                data = urllib.request.urlopen(url, timeout=60).read()
                break
            except Exception as e:
                if getattr(e, 'code', 0) in (403, 404): data = b''; break
                if attempt == 3: raise
        with open(path + '.part', 'wb') as f: f.write(data)
        os.replace(path + '.part', path)
    return path

def layer(name):
    with open(grab(NE % name, 'ne/%s.json' % name), encoding='utf8') as f:
        return [({k.lower(): v for k, v in x['properties'].items()}, shape(x['geometry']))
                for x in json.load(f)['features'] if x['geometry']]


# ---------- small helpers ----------
def xyz(lat, lon):
    """A point on a ball 6371 km across, so distances work everywhere, even at the poles."""
    la, lo = np.radians(lat), np.radians(lon)
    return 6371 * np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], -1)

def km(a, b): return float(np.linalg.norm(xyz(*a) - xyz(*b)))

SWAP = {'ß': 'ss', 'ø': 'o', 'ł': 'l', 'đ': 'd', 'æ': 'ae', 'œ': 'oe', 'þ': 'th', 'ð': 'd', 'ı': 'i'}
def norm(s):
    """'Côte d'Azur' becomes 'cote dazur'. The game does the same to what you type."""
    s = ''.join(SWAP.get(c, c) for c in s.lower())
    s = ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c))
    s = re.sub(r"['’‘`ʻʼ]", '', s)
    return ' '.join(re.sub(r'[^a-z0-9]+', ' ', s).split())

DULL = {'lake', 'lac', 'lago', 'laguna', 'river', 'rio', 'the', 'of', 'mount', 'mt', 'mountain', 'loch', 'lough', 'reservoir',
        'island', 'isle', 'ile', 'isla', 'bay', 'sea', 'fiume', 'riviere', 'gulf', 'beach', 'de', 'national', 'park'}
def core(s): return ' '.join(w for w in norm(s).split() if w not in DULL) or norm(s)

def latin(s): return bool(s) and all(ord(c) < 0x250 or 0x1e00 <= ord(c) < 0x2000 or c in "’‘ʻ–" for c in s)

def dense(geom, step):
    """Lots of points along a line or an outline, at most `step` degrees apart."""
    try: return shapely.get_coordinates(shapely.segmentize(geom, step))
    except shapely.errors.GEOSException: return shapely.get_coordinates(geom)   # a few lines are broken: use them as they are


# ---------- packing ----------
ABC = ''.join(chr(c) for c in range(35, 127) if chr(c) != '\\')   # 91 safe letters
def one(v): return ABC[max(0, min(90, int(v)))]
def many(v, n):
    s = ''
    for _ in range(n): s = ABC[v % 91] + s; v //= 91
    return s


# ---------- 1. countries and states ----------
print('countries')
countries = layer('ne_10m_admin_0_countries')
FIX_COUNTRY = {'United States of America': 'USA', 'United Kingdom': 'UK', 'Dem. Rep. Congo': 'DR Congo', "People's Republic of China": 'China',
               'Democratic Republic of the Congo': 'DR Congo', 'Republic of the Congo': 'Congo', 'United Republic of Tanzania': 'Tanzania',
               'Republic of Serbia': 'Serbia', 'The Bahamas': 'Bahamas', 'Macedonia': 'North Macedonia', 'Hong Kong S.A.R.': 'Hong Kong',
               'Macao S.A.R': 'Macau', 'Federated States of Micronesia': 'Micronesia', 'eSwatini': 'Eswatini', 'Ivory Coast': 'Ivory Coast',
               'São Tomé and Principe': 'Sao Tome and Principe', 'United States Virgin Islands': 'US Virgin Islands',
               'Saint Vincent and the Grenadines': 'St Vincent and the Grenadines', 'South Georgia and the Islands': 'South Georgia',
               'French Southern and Antarctic Lands': 'French Southern Lands', 'Northern Cyprus': 'Cyprus', 'Somaliland': 'Somalia'}
cc_name = {}
country_info = []
for p, g in countries:
    name = FIX_COUNTRY.get(p['admin'], p['admin'])
    iso = p['iso_a2_eh'] if p['iso_a2_eh'] != '-99' else p['iso_a2']
    cc_name.setdefault(iso, name)
    country_info.append((name, p['label_y'], p['label_x'], p['pop_est'] or 0, p['name_long'], p['continent'].replace('Seven seas (open ocean)', 'Far out at sea')))

states = layer('ne_10m_admin_1_states_provinces')
per_country = Counter(p['admin'] for p, g in states)
ENGLISH_AREA = {'Toscana': 'Tuscany', 'Piemonte': 'Piedmont', 'Lombardia': 'Lombardy', 'Sardegna': 'Sardinia', 'Sicilia': 'Sicily', 'Andalucía': 'Andalusia', 'Cataluña': 'Catalonia',
                'Bretagne': 'Brittany', 'Normandie': 'Normandy', 'Corse': 'Corsica', 'Islas Baleares': 'Balearic Islands', 'Canary Is.': 'Canary Islands', 'Foral de Navarra': 'Navarre', 'Occitanie': 'Occitania'}
def state_label(p):
    if p['admin'] == 'Singapore': return ''
    """The bigger area people would really say: 'Tuscany', not 'Siena'."""
    if p['admin'] == 'United Kingdom': return p['geonunit']
    if p['admin'] in ('Ireland', 'United States of America', 'Canada', 'Australia'): return p['name']
    if p['admin'] in ('France', 'Italy', 'Spain', 'Slovenia', 'Philippines') and latin(p['region']):
        n = re.sub(r'\s*\(.*', '', p['region']); return ENGLISH_AREA.get(n, n)
    n = p['name_en'] if latin(p['name_en']) else p['name']
    n = re.sub(r"^(Province of|Provincia de|Region of|State of|Municipality of)\s+", '', n or '')
    n = re.sub(r"\s+(Province|Region|District|Governorate|Oblast|Prefecture|Department|County|Municipality|Voivodeship|State|Krai|Raion|Parish|Division|"
               r"Autonomous Okrug|Autonomous Community|Special Administrative Region|Emirate|Wilaya|rayon)$", '', n, flags=re.I)
    return n
def tidy_label(n): return '' if len(n) > 26 or re.search(r'[A-Z]{5}', n) else n
st_geo = [g for p, g in states]
st_lab = [(FIX_COUNTRY.get(p['admin'], p['admin']), tidy_label(state_label(p) or '')) for p, g in states]
st_tree = shapely.STRtree(st_geo)
st_code = {(l, p['postal']) for (p, g), l in zip(states, st_lab) if p['admin'] in ('United States of America', 'Canada', 'Australia') and p['postal']}

def areas(lats, lons, far=2.0):
    """Which (country, state) each point is in. Points just off the coast get the nearest one."""
    pts = shapely.points(lons, lats)
    out = [None] * len(pts)
    a, b = st_tree.query(pts, predicate='intersects')
    for i, j in zip(a, b): out[i] = st_lab[j]
    miss = [i for i, o in enumerate(out) if o is None]
    if miss:
        a, b = st_tree.query_nearest(pts[miss], max_distance=far, all_matches=False)
        for i, j in zip(a, b): out[miss[i]] = st_lab[j]
    return out


# ---------- 2. towns ----------
print('towns')
def read_towns():
    raw = tarfile.open(grab(CITIES, 'all-the-cities.tgz')).extractfile('package/cities.pbf').read()
    pos = 0
    def num():
        nonlocal pos
        r = s = 0
        while True:
            c = raw[pos]; pos += 1; r |= (c & 127) << s
            if c < 128: return r
            s += 7
    zig = lambda v: (v >> 1) ^ -(v & 1)
    lat = lon = 0
    while pos < len(raw):
        size = num(); end = pos + size
        t = {'pop': 0, 'name': '', 'cc': '', 'code': '', 'adm': ''}
        while pos < end:
            tag = num()
            if tag & 7 == 2:
                n = num(); s = raw[pos:pos + n].decode(); pos += n
                key = {2: 'name', 3: 'cc', 7: 'code', 8: 'adm'}.get(tag >> 3)
                if key: t[key] = s
            else:
                v = num()
                if tag >> 3 == 9: t['pop'] = v
                elif tag >> 3 == 10: lon += zig(v); t['lon'] = lon / 1e5
                elif tag >> 3 == 11: lat += zig(v); t['lat'] = lat / 1e5
        yield t

towns = []
for t in read_towns():
    if t['code'] in ('PPLH', 'PPLW', 'PPLQ', 'PPLCH') or (t['code'] == 'PPLX' and (t['pop'] < 50000 or '(' in t['name'])): continue
    if not latin(t['name']): continue
    if t['cc'] in SMALL_TOWNS:
        if t['pop'] < 1000: continue
    elif t['pop'] < BIG_ENOUGH_COAST and t['code'] != 'PPLC': continue
    t['aka'] = set(); t['cap'] = t['code'] == 'PPLC'
    towns.append(t)

# Natural Earth knows English names (Cologne for Köln) and faraway little places GeoNames missed.
# A name only counts if the other town is really the same place: near it, with a like-sounding or big match.
tree = cKDTree(xyz(np.array([t['lat'] for t in towns]), np.array([t['lon'] for t in towns])))
for p, g in layer('ne_10m_populated_places'):
    la, lo = p['latitude'], p['longitude']
    names = [n for n in [p['name'], p.get('name_en'), p['nameascii']] + re.split(r'[|,]', p.get('namealt') or '') if latin(n)]
    near = [towns[i] for i in tree.query_ball_point(xyz(la, lo), 18)]
    keys = {norm(n) for n in names}
    hit = [t for t in near if norm(t['name']) in keys]
    if not hit:
        big = [t for t in near if t['pop'] > 30000 and .3 < t['pop'] / max(1, p['pop_max']) < 4]
        hit = sorted(big, key=lambda t: -t['pop'])[:1]
    if hit:
        t = max(hit, key=lambda t: t['pop'])
        for n in names:
            if norm(n) != norm(t['name']): t['aka'].add(n.strip())
        if p.get('name_en') and latin(p['name_en']) and (p['pop_max'] > 200000 or (p['pop_max'] > 40000 and norm(p['name_en']) == norm(p['name']))) and norm(p['name_en']) != norm(t['name']): t['english'] = p['name_en']
    elif p['pop_max'] < 60000 or not near:
        towns.append({'name': names[0] if names else p['nameascii'], 'cc': p['iso_a2'], 'lat': la, 'lon': lo, 'pop': max(300, p['pop_max']),
                      'code': 'NE', 'aka': {n for n in names[1:] if names and norm(n) != norm(names[0])}, 'cap': p['featurecla'] == 'Admin-0 capital', 'keep': True})
# GeoNames says which state a town is in, which is surer than looking it up near a border (hello, St. Louis!)
CANADA = dict(zip('01 02 03 04 05 07 08 09 10 11 12 13 14'.split(), 'AB BC MB NB NL NS ON PE QC SK YT NT NU'.split()))
AUSTRALIA = dict(zip('01 02 03 04 05 06 07 08'.split(), ['Australian Capital Territory', 'New South Wales', 'Northern Territory', 'Queensland', 'South Australia', 'Tasmania', 'Victoria', 'Western Australia']))
BRITAIN = {'ENG': 'England', 'SCT': 'Scotland', 'WLS': 'Wales', 'NIR': 'Northern Ireland'}
postal = {(l[0], c): l[1] for l, c in st_code}
def sure_state(t):
    a = t.get('adm')
    return {'US': postal.get(('USA', a)), 'CA': postal.get(('Canada', CANADA.get(a))), 'AU': AUSTRALIA.get(a), 'GB': BRITAIN.get(a)}.get(t['cc'])
for t, a in zip(towns, areas(np.array([t['lat'] for t in towns]), np.array([t['lon'] for t in towns]))):
    t['area'] = (cc_name.get(t['cc']) or (a[0] if a else 'Somewhere'), sure_state(t) or a[1] if a and a[0] == (cc_name.get(t['cc']) or a[0]) else '')


# ---------- 3. how far is the sea? ----------
print('coast')
land = layer('ne_10m_land')
coast = np.concatenate([dense(g, .01) for p, g in land] + [dense(g, .01) for p, g in layer('ne_10m_minor_islands')])
coast = coast[(coast[:, 1] > -85) & (np.abs(coast[:, 0]) < 179.99)]
coast_tree = cKDTree(xyz(coast[:, 1], coast[:, 0]))
reef = np.concatenate([dense(g, .02) for p, g in layer('ne_10m_reefs')])
reef_tree = cKDTree(xyz(reef[:, 1], reef[:, 0]))
SEA_KM = [1.5, 4, 7, 11, 20, 40, 80, 200]
def sea_code(lat, lon):
    p = xyz(lat, lon)
    d = coast_tree.query(p)[0]; r = reef_tree.query(p)[0]
    return np.searchsorted(SEA_KM, d) * 2 + (r < 60), d

la, lo = np.array([t['lat'] for t in towns]), np.array([t['lon'] for t in towns])
code, dist = sea_code(la, lo)
for t, c, d in zip(towns, code, dist): t['sea'] = int(c); t['d'] = float(d)
towns = [t for t in towns if t['cc'] in SMALL_TOWNS or t['cap'] or t.get('keep') or t['pop'] >= (BIG_ENOUGH_COAST if t['d'] < 5 else BIG_ENOUGH)]


# ---------- 4. our own list ----------
print('extra places')
extras, nicknames, famous, group = [], [], [], None
for line in open(os.path.join(HERE, 'extra-places.txt'), encoding='utf8'):
    line = line.strip()
    if not line or line[0] == '#': continue
    if line.startswith('=='):
        _, kind, fame = line.split(); group = (kind, int(fame)); continue
    if line[0] == '!':
        fame, target = line[1:].split(' ', 1); famous.append((int(fame), target)); continue
    if '|' not in line:
        a, b = line.split(' = '); nicknames.append(([norm(x) for x in a.split(',')], b.strip())); continue
    bits = line.split('|')
    la1, lo1 = map(float, bits[1].split(','))
    e = {'name': bits[0], 'lat': la1, 'lon': lo1, 'group': group[0], 'fame': group[1]}
    for x in (bits[2].split(';') if len(bits) > 2 else []):
        if x: k, v = x.split('=', 1); e[k] = v.strip()
    e['fame'] = int(e['fame'])
    extras.append(e)
print(len(extras), 'extras')

TYPE = {'lake': 'l', 'river': 'r', 'beach': 'B', 'rocky': 'x', 'harbour': 'x', 'reef': 'f', 'ocean': 's', 'deep': 's', 'fjord': 'b', 'ice': 'x',
        'mountain': 'm', 'spot': 'x', 'sea': 's', 'state': 'S', 'country': 'C'}
KIND = {'mountain': 'lake', 'spot': 'river', 'sea': 'ocean', 'state': 'lake', 'country': 'lake'}
features = []
for e in extras:
    f = {'name': e['name'], 'lat': e['lat'], 'lon': e['lon'], 'fame': e['fame'], 'type': TYPE[e['group']], 'x': {}}
    f['x']['kind'] = e.get('kind') or KIND.get(e['group'], e['group'])
    if e.get('aka'): f['x']['aka'] = [a.strip() for a in e['aka'].split(',')]
    if e.get('in'): f['where'] = e['in']
    for k in ('lm', 'land', 'water', 'light'):
        if e.get(k): f['x'][k] = e[k]
    if e.get('say'): f['x']['say'] = e['say']
    if e.get('hills'): f['x']['hills'] = float(e['hills'])
    if e.get('fish'): f['x']['fish'] = [s.strip() for s in e['fish'].split(',')]
    features.append(f)


# ---------- 5. lakes and rivers with names ----------
print('lakes and rivers')
def longer(n):
    """'S.  Fk.  Boise' is the South Fork Boise."""
    for a, b in (('N', 'North'), ('S', 'South'), ('E', 'East'), ('W', 'West'), ('M', 'Middle')): n = re.sub(r'\b%s\.\s*Fk\.?' % a, b + ' Fork', n)
    return ' '.join(re.sub(r'\bFk\.?', 'Fork', n).split())
MISSPELT = {'Al Furat': 'Euphrates', 'Amazonas': 'Amazon', 'Mahäna Nadï': 'Mahanadi', 'Ro Grande de Santiago': 'Río Grande de Santiago', 'Ro Grande de Matagalpa': 'Río Grande de Matagalpa',
            'Tikahtnu Inlet': 'Cook Inlet', 'Mainland Tasmania': 'Tasmania', 'Danau Toba': 'Lake Toba', 'Inarijrvi': 'Lake Inari', 'Biwa Ko': 'Lake Biwa', 'Lake Biwa Ko': 'Lake Biwa', 'Lake Inarijrvi': 'Lake Inari', 'Lake Danau Toba': 'Lake Toba', 'Tuotuo': 'Yangtze', 'Tongtian': 'Yangtze', 'Mountain Nile': 'White Nile'}
def best_name(p, first='name_en'):
    for k in (first, 'name', 'name_en'):
        n = p.get(k); n = MISSPELT.get(n, n)
        if n and latin(n) and not re.search(r'\d', n): return longer(re.sub(r'\s*\(.*?\)', '', n))
    return ''
def fame_of(rank): return round(68 - 3.2 * min(12, max(0, rank)))

waters = []   # (name, 'l' or 'r', rank, points)
lakes = []
for src in ('ne_10m_lakes', 'ne_10m_lakes_north_america', 'ne_10m_lakes_europe', 'ne_10m_lakes_australia'):
    for p, g in layer(src):
        n = best_name(p, 'name')
        if not n: continue
        rank = p['scalerank'] + (2 if 'north' in src or 'aust' in src else 0)
        c = g.representative_point()
        if any(norm(x[0]) == norm(n) and km((x[1], x[2]), (c.y, c.x)) < 40 for x in lakes): continue
        if not re.search(r"\b(bay|channel|inlet|basin|sound|delta|lake|lac|lago|laguna|loch|lough|llyn|reservoir|pond|laguna|lagoa|dam|water|ozero|mar|sea|salar|embalse|represa|lagoon|see|flowage|tso|co|hu|nur|nuur)\b|(jarvi|järvi|järvet|sjön|sjø|sjøen|vatn|vatnet|vatnið|see|meer|träsk|selkä|vesi|jaure|javri|jávri|jävri)$", n, re.I):
            n = n + ' Lake' if -170 < c.x < -50 and c.y > 25 else 'Lake ' + n
        lakes.append((n, c.y, c.x, rank, 'Dry' in (p['featurecla'] or '') or 'Salar' in n))
        waters.append((n, 'l', rank, dense(g, .02)))
print(len(lakes), 'lakes')

rivers = defaultdict(list)
for src in ('ne_10m_rivers_lake_centerlines', 'ne_10m_rivers_north_america', 'ne_10m_rivers_europe', 'ne_10m_rivers_australia'):
    for p, g in layer(src):
        n = best_name(p); p['featurecla'] = p['featurecla'] or 'River'
        if not n or 'Intermittent' in p['featurecla'] or 'Canal' in p['featurecla'] or 'Canal' in n: continue
        n = re.sub(r'^River\s+|\s+River$', '', n)
        rank = p['scalerank'] + (1 if 'north' in src else 0)
        pts = dense(g, .02)
        waters.append((n, 'r', rank, pts))
        if 'Lake' not in p['featurecla']: rivers[n].append((rank, pts))
RIVERISH = re.compile(r"\b(river|rio|río|creek|brook|fork|wadi|oued|canal|bayou|delta|slough|channel|branch|branco|run|drain|kill|rivière|riviere|stream|water|he|jiang|ho|fiume|nahr|khlong|sungai|burn|prong|ouadi)\b|(älv|älven|elva|joki|jiang|fljót|ån)$", re.I)
def river_name(n, country):
    if RIVERISH.search(n): return n
    return 'River ' + n if country in ('UK', 'Ireland') else n + ' River'

# our own lakes count too, as a round blob about 6 km across
for f in features:
    if f['type'] == 'l': waters.append((f['name'], 'l', 6, np.array([[f['lon'], f['lat']]])))

# Did we already have this one? (looked up by name, so it stays quick)
by_core, counted = defaultdict(list), 0
def taken(n, la1, lo1, types, near):
    global counted
    for f in features[counted:]:
        for x in [f['name']] + f['x'].get('aka', []): by_core[core(x)].append(f)
    counted = len(features)
    return any(f['type'] in types and km((f['lat'], f['lon']), (la1, lo1)) < near for f in by_core.get(core(n), []))
for n, la1, lo1, rank, dry in lakes:
    if not taken(n, la1, lo1, 'lx', 90 if rank > 3 else 400):
        features.append({'name': n, 'lat': la1, 'lon': lo1, 'fame': fame_of(rank) - (15 if dry else 0), 'type': 'l', 'x': {}})

for n, parts in rivers.items():
    rank = min(r for r, _ in parts)
    pts = np.concatenate([q for _, q in parts])
    spots = areas(pts[:, 1], pts[:, 0], .3)
    by = defaultdict(list)
    for a, q in zip(spots, pts):
        if a: by[a if a[0] in ('USA', 'Canada', 'Australia') else (a[0], '')].append(q)
    longest = max((len(v) for v in by.values()), default=0)
    for a, q in by.items():
        if len(q) < 8 and len(q) < longest: continue
        la1, lo1 = q[len(q) // 2][1], q[len(q) // 2][0]
        nm = river_name(n, a[0])
        if taken(nm, la1, lo1, 'r', 250): continue
        features.append({'name': nm, 'lat': la1, 'lon': lo1, 'fame': fame_of(rank) - (0 if len(q) == longest else 3 + min(8, 5 * (1 - len(q) / longest))), 'type': 'r', 'x': {}})


# ---------- 6. seas, islands, mountains, parks ----------
print('seas and more')
for p, g in layer('ne_10m_geography_marine_polys'):
    n = best_name(p)
    if not n: continue
    if n.isupper(): n = n.title()
    c = g.representative_point(); k = p['featurecla']
    if k == 'ocean' or 'Pacific' in n or 'Atlantic' in n: far = 9999
    else: far = 0
    if taken(n, c.y, c.x, 'sbrxfl', far or 1500 if k in ('ocean', 'sea', 'gulf') else 300): continue
    f = {'name': n, 'lat': c.y, 'lon': c.x, 'fame': fame_of(p['scalerank'] * 1.4), 'type': 's' if k in ('ocean', 'sea', 'strait', 'channel', 'reef') else 'b', 'x': {}}
    if k == 'ocean': f['where'] = 'The big blue sea'
    if k in ('fjord',) or re.search('fjord', n, re.I): f['x']['kind'] = 'fjord'
    if k == 'reef' or 'Reef' in n: f['type'] = 'f'; f['x']['kind'] = 'reef'
    features.append(f)
REGION_KEEP = {'Island': 'i', 'Island group': 'i', 'Peninsula': 'd', 'Range/mtn': 'm', 'Desert': 'd', 'Delta': 'd', 'Wetlands': 'd', 'Coast': 'd', 'Pen/cape': 'd',
               'Plateau': 'd', 'Valley': 'd', 'Basin': 'd', 'Plain': 'd', 'Tundra': 'd', 'Lowland': 'd', 'Foothills': 'd', 'Gorge': 'd', 'Geoarea': 'd', 'Isthmus': 'd'}
for p, g in layer('ne_10m_geography_regions_polys'):
    t = REGION_KEEP.get(p['featurecla']); n = best_name(p)
    if not t or not n: continue
    if n.isupper(): n = n.title()
    c = g.representative_point()
    if taken(n, c.y, c.x, 'ifxmCSsd', 2500 if p['scalerank'] < 5 else 600): continue
    features.append({'name': n, 'lat': c.y, 'lon': c.x, 'fame': fame_of(p['scalerank'] * 1.3) - 4, 'type': t, 'x': {}})
for src in ('ne_10m_geography_regions_points', 'ne_10m_geography_regions_elevation_points'):
    for p, g in layer(src):
        n = best_name(p); k = p['featurecla']
        if not n or k in ('pole', 'plain'): continue
        t = {'island': 'i', 'mountain': 'm', 'spot elevation': 'm', 'waterfall': 'r', 'cape': 'd', 'depression': 'd', 'pass': 'm'}.get(k, 'd')
        if taken(n, g.y, g.x, 'ifxmCSsdr', 200): continue
        f = {'name': n, 'lat': g.y, 'lon': g.x, 'fame': fame_of(p['scalerank'] * 1.2) - 3, 'type': t, 'x': {}}
        if k == 'waterfall': f['x'] = {'kind': 'river', 'lm': 'waterfall'}
        features.append(f)
for src in ('ne_10m_parks_and_protected_lands_area', 'ne_10m_parks_and_protected_lands_point', 'ne_10m_parks_and_protected_lands_line'):
    for p, g in layer(src):
        u = p['unit_type'] or ''
        full = {'National Park': 'National Park', 'National Seashore': 'National Seashore', 'National Lakeshore': 'National Lakeshore', 'National Preserve': 'National Preserve',
                'National Recreation Area': 'Recreation Area', 'National River': 'National River', 'National Monument': 'National Monument'}.get(u)
        if not full: continue
        n = p['name'] if re.search(r'National|Seashore', p['name']) else re.sub(r'\s+(N[A-Z]{1,3}|N PRES)\b.*$', '', p['name']).replace('T. Roosevelt', 'Theodore Roosevelt').replace('  ', ' ') + ' ' + full
        c = g.representative_point()
        if any(core(f['name']) == core(n) and km((f['lat'], f['lon']), (c.y, c.x)) < 150 for f in features if f['fame'] > 45): continue
        features.append({'name': n, 'lat': c.y, 'lon': c.x, 'fame': 52 if u == 'National Park' else 42, 'type': 'p', 'x': {'kind': 'beach'} if 'shore' in full else {}})

# a town that is also on our own list: keep ours, and let it be as famous as the town
own = [f for f in features if f['x'].get('kind') and f['type'] in 'Bxfsm']
own_tree = cKDTree(xyz(np.array([f['lat'] for f in own]), np.array([f['lon'] for f in own])))
gone = set()
for i, t in enumerate(towns):
    for j in own_tree.query_ball_point(xyz(t['lat'], t['lon']), 30):
        f = own[j]
        if norm(f['name']) == norm(t['name']):
            f['fame'] = max(f['fame'], 10 * math.log10(max(10, t['pop']))); gone.add(i)
towns = [t for i, t in enumerate(towns) if i not in gone]


# ---------- 7. how high, how hilly, and what climate ----------
print('heights')
everything = towns + features
la, lo = np.array([t['lat'] for t in everything]), np.array([t['lon'] for t in everything])
N = 128 * 256
px = ((lo + 180) / 360 * N) % N
py = (1 - np.arcsinh(np.tan(np.radians(np.clip(la, -84.9, 84.9)))) / np.pi) / 2 * N
def window(i):
    r = max(4, min(40, int(12 / (40075 * math.cos(math.radians(min(84, abs(la[i])))) / N))))   # 12 km each way
    return int(px[i]) - r, int(py[i]) - r, 2 * r + 1
need = defaultdict(list)
for i in range(len(everything)):
    x, y, w = window(i)
    for tx in range(x // 256, (x + w) // 256 + 1):
        for ty in range(max(0, y // 256), min(127, (y + w) // 256) + 1): need[(tx % 128, ty)].append(i)
print(len(need), 'height tiles')
with ThreadPoolExecutor(24) as pool: list(pool.map(lambda k: grab(TILE % k, 'tiles/%d-%d.png' % k), need))
cache = {}
def tile(k):
    if k not in cache:
        if len(cache) > 60: cache.pop(next(iter(cache)))
        path = grab(TILE % k, 'tiles/%d-%d.png' % k)
        if os.path.getsize(path) == 0: cache[k] = np.zeros((256, 256), 'f4')
        else:
            a = np.asarray(Image.open(path).convert('RGB')).astype('f4')
            cache[k] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    return cache[k]
for i in sorted(range(len(everything)), key=lambda i: (int(py[i]) // 256, int(px[i]) // 256)):
    x, y, w = window(i); y = max(0, min(N - w, y))
    big = np.zeros((w, w), 'f4')
    for tx in range(x // 256, (x + w - 1) // 256 + 1):
        for ty in range(y // 256, (y + w - 1) // 256 + 1):
            a = tile((tx % 128, ty)); ox, oy = tx * 256 - x, ty * 256 - y
            x0, y0, x1, y1 = max(0, ox), max(0, oy), min(w, ox + 256), min(w, oy + 256)
            big[y0:y1, x0:x1] = a[y0 - oy:y1 - oy, x0 - ox:x1 - ox]
    big = np.maximum(big, 0)
    e = everything[i]; m = w // 2
    e['elev'] = float(np.median(big[m - 1:m + 2, m - 1:m + 2]))
    e['hills'] = min(1, ((np.percentile(big, 97) - np.percentile(big, 4)) / 1000) ** .65)

print('climate')
kg = np.array(Image.open(io.BytesIO(zipfile.ZipFile(grab(CLIMATE, 'kgcpy.whl')).read('kgcpy/kmz_int_reshape.png'))))
H, W = kg.shape
def climate(la1, lo1):
    y, x = int((90 - la1) / 180 * H), int((lo1 + 180) / 360 * W)
    for r in (0, 1, 3, 6, 12, 40):    # at the seaside, look a little further for land
        a = kg[max(0, y - r):y + r + 1, max(0, x - r):x + r + 1]; a = a[(a > 0) & (a < 32)]
        if len(a): return int(np.bincount(a).argmax())
    return 32
for e in everything: e['kg'] = climate(e['lat'], e['lon'])
code, dist = sea_code(la, lo)
on_land = np.zeros(len(everything), bool)
lt = shapely.STRtree(shapely.get_parts(np.array([g for p, g in land])))
on_land[np.unique(lt.query(shapely.points(lo, la), predicate='intersects')[0])] = True
for e, c, ok in zip(everything, code, on_land):
    e['sea'] = int(c)
    if e.get('type') in ('s', 'b', 'f') and not ok: e['sea'] = int(c) % 2    # it IS the sea

# ---------- 8. the nearest lake and river to each town ----------
print('nearest waters')
def nearest(kind, far):
    sel = [w for w in waters if w[1] == kind]
    ids = np.repeat(np.arange(len(sel)), [len(w[3]) for w in sel]); pts = np.concatenate([w[3] for w in sel])
    tr = cKDTree(xyz(pts[:, 1], pts[:, 0]))
    for t, hits in zip(towns, tr.query_ball_point(xyz(np.array([t['lat'] for t in towns]), np.array([t['lon'] for t in towns])), far)):
        best = None
        if hits:
            here = xyz(t['lat'], t['lon']); d = np.linalg.norm(tr.data[hits] - here, axis=1); found = {}
            for h, q in zip(hits, d): j = ids[h]; found[j] = min(found.get(j, 99), q)
            j = min(found, key=lambda j: found[j] + 1.3 * min(12, sel[j][2]))    # near is good, big is good too
            best = sel[j][0]
        t[kind] = best
nearest('r', 16); nearest('l', 20)


# ---------- 9. pack it ----------
print('packing')
def height(m): return round(math.sqrt(max(0, m) / 5))
groups = defaultdict(list)
for t in towns:
    if t.get('english'): t['aka'].add(t['name']); t['name'] = t.pop('english')
    groups[t['area']].append(t)
cols = {k: [] for k in ('names', 'at', 'pop', 'sea', 'kg', 'hills', 'elev', 'river', 'lake')}
heads, akas, index = [], [], 0
where = {}
# lots of tiny areas (Slovenia has 200!) don't help anybody, so join those up
for c in {a[0] for a in groups} - {'USA', 'Canada', 'UK', 'Ireland', 'Australia'}:
    mine = [a for a in groups if a[0] == c]
    if len(mine) > 12 and sum(len(groups[a]) for a in mine) / len(mine) < 3.5:
        for a in mine:
            if a[1]: groups[(c, '')] += groups.pop(a)
for area in sorted(groups, key=lambda a: (a[0], -sum(t['pop'] for t in groups[a]))):
    g = sorted(groups[area], key=lambda t: -t['pop'])
    la0, lo0 = min(t['lat'] for t in g), min(t['lon'] for t in g)
    dla, dlo = max(1e-3, max(t['lat'] for t in g) - la0), max(1e-3, max(t['lon'] for t in g) - lo0)
    refs = {}
    for kind in 'rl':
        refs[kind] = [n for n, _ in Counter(t[kind] for t in g if t[kind]).most_common(89)]
    for t in g:
        cols['names'].append(t['name'].replace('\n', ' '))
        cols['at'].append(many(round((t['lat'] - la0) / dla * 8280), 2) + many(round((t['lon'] - lo0) / dlo * 8280), 2))
        cols['pop'].append(one(10 * math.log10(max(10, t['pop'])) + (4 if t['cap'] else 0)))
        cols['sea'].append(one(t['sea'])); cols['kg'].append(one(t['kg']))
        cols['hills'].append(one(round(t['hills'] * 9))); cols['elev'].append(one(height(t['elev'])))
        cols['river'].append(one(refs['r'].index(t['r']) + 1 if t['r'] in refs['r'] else 0))
        cols['lake'].append(one(refs['l'].index(t['l']) + 1 if t['l'] in refs['l'] else 0))
        seen = {norm(t['name'])}
        for a in sorted(t['aka']):
            if norm(a) and norm(a) not in seen: seen.add(norm(a)); akas.append([norm(a), index])
        where[(norm(t['name']), area)] = where.get((norm(t['name']), area), index)
        for a in t['aka']: where.setdefault((norm(a), area), index)
        index += 1
    heads.append([area[0], area[1], len(g), round(la0, 3), round(lo0, 3), round(dla, 3), round(dlo, 3), '|'.join(refs['r']), '|'.join(refs['l'])])
for nicks, target in nicknames:
    town, place = [x for x in target.rsplit(', ', 1)]
    if target == 'Washington, D.C.': town, place = 'Washington', 'District of Columbia'
    hits = [i for (n, a), i in where.items() if n == norm(town) and place in (a[0], a[1])]
    if not hits: print('  nickname has no town:', target); continue
    i = min(hits, key=lambda i: -ord(cols['pop'][i]))
    akas += [[n, i] for n in nicks if n]
for fame, target in famous:
    town, place = target.rsplit(', ', 1)
    hits = [i for (n, a), i in where.items() if n == norm(town) and place in (a[0], a[1])]
    if hits: i = min(hits, key=lambda i: -ord(cols['pop'][i])); cols['pop'][i] = one(fame)
    else: print('  famous town not found:', target)
codes = sorted([[c, l[1], l[0]] for l, c in st_code])
def write(name, data):
    path = os.path.join(OUT, name)
    with open(path, 'w', encoding='utf8') as f: json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    import gzip
    print(name, os.path.getsize(path), 'bytes,', len(gzip.compress(open(path, 'rb').read(), 9)), 'zipped')
sep = {'names': '\n'}
write('places-towns.json', dict({k: sep.get(k, '').join(v) for k, v in cols.items()}, groups=heads, codes=codes,
                                aka='\n'.join('%s=%s' % (a, np.base_repr(i, 36).lower()) for a, i in akas)))

# lakes, rivers, seas, and all the other places
rows = {k: [] for k in ('names', 'types', 'at', 'fame', 'sea', 'kg', 'hills', 'elev', 'where')}
labels, more = {}, {}
spots = areas([f['lat'] for f in features], [f['lon'] for f in features], 6)
order = sorted(range(len(features)), key=lambda i: (features[i]['type'], (spots[i] or ('', ''))[0], (spots[i] or ('', ''))[1], features[i]['name']))
for n, i in enumerate(order):
    f, a = features[i], spots[i]
    w = f.get('where') or (a and (a[1] + ', ' + a[0] if a[0] in ('USA', 'Canada', 'Australia', 'UK') and a[1] and (f['x'] or f['type'] != 's') else a[0])) or ('The big blue sea' if f['type'] in 'sbf' else 'Far away')
    rows['names'].append(f['name']); rows['types'].append(f['type'])
    rows['at'].append(many(round((f['lat'] + 90) / 180 * 753570), 3) + many(round((f['lon'] + 180) / 360 * 753570), 3))
    rows['fame'].append(one(f['fame'])); rows['sea'].append(one(f['sea'])); rows['kg'].append(one(f['kg']))
    rows['hills'].append(one(round(f['hills'] * 9))); rows['elev'].append(one(height(f['elev'])))
    rows['where'].append(many(labels.setdefault(w, len(labels)), 2))
    if f['x']: more[n] = f['x']
write('places-waters.json', dict({k: sep.get(k, '').join(v) for k, v in rows.items()}, labels=list(labels), more=more))

# the whole world as a 720 by 360 picture of climates, for when somebody types a latitude and longitude
cells = []
for y in range(360):
    for x in range(720):
        a = kg[y * H // 360:(y + 1) * H // 360, x * W // 720:(x + 1) * W // 720]
        cells.append(int(np.bincount(a.ravel()).argmax()))
runs, i = '', 0
while i < len(cells):
    j = i
    while j < len(cells) and cells[j] == cells[i] and j - i < 90: j += 1
    runs += one(cells[i]) + one(j - i); i = j
done = {norm(f['name']) for f in features if f['type'] == 'C'}
write('places-world.json', {'climate': runs, 'countries': [[n, continent, long if long != n else ''] for n, a, b, pop, long, continent in country_info]})
print(len(towns), 'towns,', len(features), 'other places,', len(heads), 'areas')
json.dump([[f['name'], f['type'], round(f['lat'], 2), round(f['lon'], 2), f['fame'], f['x']] for f in features], open(os.path.join(WORK, 'features-check.json'), 'w'), ensure_ascii=False)
