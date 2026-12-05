"""
Kuleana, Zone 3 (the Ancient Ruins): the three level maps. Writes js/zone3.js.

Legend: # rock (obsidian cliff, temple masonry or hall wall, by level)   (space) a drop
        : sand  . soil  , grass  f temple flagstones  g obsidian glyph tiles  % paving  = carved path
        o sun court  S stairs  H/V bridges  _ glowing water (the halls' pools)

Level design notes (what each level is for, and how it paces itself):
  1. THE OBSIDIAN PASS - an old road east through a gorge. Black cliffs tower on the north side, carved
     with the works of the people who lived here: a temple front, statue niches, petroglyph panels,
     rock-cut stairs up to cliff dwellings. Ropes strung with kapa pennants cross overhead. The road is
     sand, paved where the old courts were. Pockets of creatures between the fights: a statue that
     wakes, a moʻo on the cliff face, a tiki camp under the dwellings, a brute in the Throat. Three
     fights shut the road: the Court of Statues, the Cliff Village, and the Gate of Kū at the end
     (the Koa Blade, and the way to the temple).
  2. THE GREAT HEIAU - up the outside of a stepped temple the size of a mountain: terrace after
     terrace, switchbacks of stairs, bridges between its towers, the pass and the jungle hazy far below.
     Wind, banners, owls in the heights. The summit court belongs to Moʻo-Aliʻi, the great lizard.
  3. THE HALLS OF THE BROOD - inside the temple, where a glowing brood has taken the halls. Dark
     passages, chambers with pools of glowing water, nests on the walls, centipedes in the cracks. At the
     heart, the flooded Hall of the Sun and the brood's mother.

Run:  python3 tools/zone3gen.py
"""
import json, math, os, random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def grid(w, h, ch='#'): return [[ch] * w for _ in range(h)]
def fill(g, x0, y0, x1, y1, ch, over=None):
    for y in range(max(0, y0), min(len(g), y1 + 1)):
        for x in range(max(0, x0), min(len(g[0]), x1 + 1)):
            if over is None or g[y][x] in over: g[y][x] = ch
def segd(px, py, a, b):
    (x1, y1), (x2, y2) = a, b; dx, dy = x2 - x1, y2 - y1; l = dx * dx + dy * dy or 1
    t = max(0, min(1, ((px - x1) * dx + (py - y1) * dy) / l)); return math.hypot(x1 + dx * t - px, y1 + dy * t - py)
def blob(g, cx, cy, rx, ry, ch, over=None, ph=0.0):
    for y in range(len(g)):
        for x in range(len(g[0])):
            a = math.atan2(y + .5 - cy, x + .5 - cx); k = 1 + 0.1 * math.sin(3 * a + ph) + 0.06 * math.sin(5 * a + ph * 2)
            if math.hypot((x + .5 - cx) / rx, (y + .5 - cy) / ry) / k <= 1 and (over is None or g[y][x] in over): g[y][x] = ch
def stroke(g, pts, w, ch, over=None):
    for y in range(len(g)):
        for x in range(len(g[0])):
            if min(segd(x + .5, y + .5, pts[i], pts[i + 1]) for i in range(len(pts) - 1)) < w and (over is None or g[y][x] in over): g[y][x] = ch
E = lambda e, x, y, **k: dict(e=e, x=x, y=y, **k)
P = lambda k, x, y, **kw: dict(k=k, x=round(x, 1), y=round(y, 1), **kw)
OUT = {}

def scatter(g, kinds, n, seed, cells, avoid=(), mind=1.6, box=None, ring=1):
    r = random.Random(seed); out = []; H = len(g); W = len(g[0]); tries = 0
    x0, y0, x1, y1 = box or (2, 2, W - 3, H - 3)
    while len(out) < n and tries < n * 120:
        tries += 1; x = r.uniform(x0, x1); y = r.uniform(y0, y1); tx = int(x); ty = int(y)
        if not (0 < tx < W - 1 and 0 < ty < H - 1): continue
        if not all(g[ty + dy][tx + dx] in cells for dy in range(-ring, ring + 1) for dx in range(-ring, ring + 1)): continue
        if any(math.hypot(x - a[0], y - a[1]) < a[2] for a in avoid): continue
        if any(math.hypot(x - p['x'], y - p['y']) < mind for p in out): continue
        k = r.choices([k for k, _ in kinds], [w for _, w in kinds])[0]
        p = {'k': k, 'x': round(x, 1), 'y': round(y, 1)}
        if k == 'boulder': p['s'] = r.randint(1, 2)
        if k == 'rubble': p['s'] = r.randint(0, 2)
        out.append(p)
    return out

# ======================================================================= Level 1: The Obsidian Pass
W, H = 140, 40
g = grid(W, H)
rnd = random.Random(31)
# the road's middle and half-width as it runs east (tile units): narrows, courts and the Throat
COURTS = [(3, 18, 4.4), (40, 58, 4.6), (80, 99, 5.6), (117, 137, 4.9)]
def road(x):
    c = 22 + 2.6 * math.sin(x * 0.05 + 0.6) + 1.2 * math.sin(x * 0.12 + 2.1)
    w = 2.3
    for (a, b, ww) in COURTS:
        if a <= x <= b: k = min(1, (x - a) / 3.5, (b - x) / 3.5); w = max(w, ww * k + 2.3 * (1 - k))
    if 102 <= x <= 113: w = 1.8                                                                  # the Throat
    return c, w
north = [0] * W; south = [0] * W
for x in range(W):
    c, w = road(x)
    n = c - w + 0.5 * math.sin(x * 0.31) + 0.3 * math.sin(x * 0.67 + 1)
    s = c + w + 0.5 * math.sin(x * 0.27 + 3) + 0.3 * math.sin(x * 0.71)
    north[x] = int(round(n)); south[x] = int(round(s))
# the carved faces want flat feet
FLAT = [(8, 15), (23, 27), (30, 34), (43, 56), (62, 66), (84, 97), (105, 109), (121, 134)]
for (a, b) in FLAT:
    m = round(sum(north[a:b + 1]) / (b - a + 1))
    for x in range(a, b + 1): north[x] = m
for x in range(1, W - 1):
    if x < 3 or x > W - 4: continue
    for y in range(north[x], south[x] + 1): g[y][x] = ':'
# the cliff rises in tiers: a three-tile face, a narrow shelf, another face above it (unreachable shelves
# where statues and ruins stand looking down on the road)
SHELVES = [(17, 41, 4), (56, 66, 4), (73, 81, 4), (99, 119, 4), (24, 37, 8), (108, 125, 8), (44, 55, 8)]
shelfRow = {}
for (a, b, k) in SHELVES:
    r = min(north[a:b + 1]) - k
    for x in range(a, b + 1):
        if r > 1: g[r][x] = ',' if math.sin(x * 0.5 + k) > 0.3 else '.'; shelfRow[(x, k)] = r
# the old courts are paved with flagstones, and the old road runs between them, broken in places
for (a, b, ww) in COURTS:
    cx = (a + b) / 2; blob(g, cx, road(int(cx))[0], (b - a) / 2 - 1.2, ww - 1.2, 'f', ':', ph=cx * 0.1)
for x in range(4, W - 4):
    c, _ = road(x); cy = int(round(c))
    if (x // 7) % 5 == 4: continue
    for y in (cy - 1, cy, cy + 1):
        if g[y][x] == ':': g[y][x] = 'f'
# soil and scrub where the cliffs shelter it
for (cx, cy, rx, ry, ch) in [(75, 25, 3, 1.2, ','), (36, 20, 2, 1, ',')]:
    blob(g, cx, cy, rx, ry, ch, ':')
# the crevasse: the earth split across the road, crossed by a rope bridge
for x in range(67, 72):
    for y in range(north[x], south[x] + 1): g[y][x] = ' '
bc = int(round(road(69)[0]))
for x in range(66, 73):
    for y in range(bc - 1, bc + 2): g[y][x] = 'H'
# the cliff village: a raised ledge on the north side of the widest court, up a flight of rock-cut stairs
for x in range(84, 98):
    for y in range(north[x], north[x] + 3): g[y][x] = '#'
    for y in range(north[x] - 4, north[x]): g[y][x] = 'f'
for y in range(north[90] - 1, north[90] + 3):
    for x in (90, 91, 92): g[y][x] = 'S'
carv = [
    dict(k='facade', x=11.5, y=north[11], w=7, sub='ancestors'),
    dict(k='niche', x=25, y=north[25], w=2), dict(k='relief', x=32, y=north[32], w=5),
    dict(k='niche', x=45, y=north[45], w=2), dict(k='facade', x=49.5, y=north[49], w=6, sub='kii'), dict(k='niche', x=54.5, y=north[54], w=2),
    dict(k='cutstair', x=64.5, y=north[64], w=4),
    dict(k='dwelling', x=86.5, y=north[86] - 4, w=4), dict(k='relief', x=91, y=north[91] - 4, w=3.5), dict(k='dwelling', x=95, y=north[95] - 4, w=3),
    dict(k='niche', x=107, y=north[107], w=2),
    dict(k='facade', x=127.5, y=north[127], w=12, sub='great'),
]
straight = [[a - 1, north[a] - 4, b + 1, north[a] + 2] for (a, b) in FLAT]
spawn = {'x': 7.5, 'y': road(7)[0] + 1.6}
def ledge(x, k=4):  # a spot on a cliff shelf above the road at column x
    return shelfRow.get((int(x), k), north[int(x)] - k) + 0.7
props = [
    P('gate', 7.5, road(7)[0] + 0.2), P('gate', 135.6, road(135)[0] + 0.6),
    P('kii', 5, road(5)[0] + 2.2, v=1), P('kii', 10.2, road(10)[0] + 2.8, v=1),
    P('brazier', 15.6, road(15)[0] + 2.8), P('brazier', 4.6, road(4)[0] - 1.6),
    # the Court of Statues: kiʻi facing each other across the court, one fallen, a colossal head in the sand
    P('kii', 42.4, road(42)[0] - 2.4), P('kii', 46.6, road(46)[0] - 2.8, v=2), P('kii', 57.4, road(57)[0] - 2.4),
    P('kii', 43.4, road(43)[0] + 3.4, v=1), P('fallenkii', 50.4, road(50)[0] + 3.8), P('kii', 57, road(57)[0] + 3.4, v=2),
    P('colossus', 53.4, road(53)[0] + 0.6), P('column', 59.6, road(59)[0] - 1.6), P('column', 59.8, road(59)[0] + 2.4),
    P('stele', 38.4, road(38)[0] + 1.4), P('stele', 61.6, road(61)[0] + 1.2, v=1),
    # the crevasse
    P('rubble', 65.4, road(65)[0] - 1.3, s=2), P('rubble', 73.6, road(73)[0] + 1.3, s=1), P('stele', 74.6, road(74)[0] - 1.4, v=2),
    # the cliff village: lean-tos and racks on the ledge, a drum, fires
    P('hut', 86.6, north[86] - 1.2), P('hut', 95.4, north[95] - 1.1, v=1), P('rack', 88.8, north[88] - 3.0), P('pahu', 93.6, north[93] - 2.6),
    P('brazier', 83.4, road(83)[0] + 2.6), P('brazier', 97.6, road(97)[0] + 3.4), P('kii', 81.4, road(81)[0] + 3.4, v=2),
    P('stele', 99.4, road(99)[0] + 3.2),
    # the Throat and the Gate of Kū
    P('rubble', 104, road(104)[0] + 1.2, s=1), P('rubble', 112.6, road(112)[0] - 1.0, s=0),
    P('kii', 119.6, road(119)[0] - 2.4, v=1), P('kii', 135.4, road(135)[0] - 2.4, v=1), P('brazier', 121.6, road(121)[0] + 3.4), P('brazier', 133.8, road(133)[0] + 3.6),
    P('column', 118.8, road(118)[0] + 3.0), P('column', 136.6, road(136)[0] + 2.8), P('stele', 125, road(125)[0] + 4.0, v=2),
]
# things standing on the shelves of the cliff, looking down at the road
for (x, k, kind, v) in [(20, 4, 'kii', 0), (36, 4, 'column', 0), (39, 4, 'column', 0), (58, 8, 'kii', 1), (76, 4, 'rubble', 1), (100.5, 4, 'kii', 2), (114, 4, 'column', 0), (116, 8, 'kii', 0), (61, 4, 'scrub', 0), (29, 4, 'scrub', 0), (110, 4, 'scrub', 0)]:
    if (int(x), k) in shelfRow:
        p = P(kind, x + 0.5, ledge(x, k)); p['v'] = v
        if kind == 'rubble': p['s'] = 1
        props.append(p)
props += scatter(g, [('rubble', 3), ('remains', 1), ('scrub', 4)], 30, 5, ':', avoid=[(p['x'], p['y'], 2.4) for p in props] + [(69, bc, 6)], mind=3.4, box=(3, 3, W - 4, H - 4))
# the ropes of pennants strung across the road, cliff to cliff, slanting
ropes = []
for i, x in enumerate((14, 29, 47, 62, 78, 93, 110, 125)):
    dx = (3 if i % 2 else -3) + rnd.uniform(-1, 1)
    ropes.append([round(x, 1), north[x] - 4.6, round(x + dx, 1), south[int(x + dx)] + 1.4])
shafts = [dict(x=x, y=north[x] - 6, ang=0.42, w=2.2 + (i % 3) * 0.5, len=11) for i, x in enumerate((12, 34, 52, 88, 106, 128))]
enemies = [
    E('sentinel', 25, north[25] + 0.5, dormant=1), E('kahuli', 33, north[33] - 1.2, wall=1),
    E('kahuli', 64, north[64] - 1.3, wall=1), E('kahuli', 75, north[75] - 1.2, wall=1), E('dart', 75, road(75)[0] + 1, tribe=31),
    E('spear', 88, north[88] - 2, tribe=32), E('spear', 94, north[94] - 2.2, tribe=32), E('dart', 92, north[92] - 3, tribe=32), E('kahuna', 90, north[90] - 3.0, tribe=32),
    E('sentinel', 107, north[107] + 0.5, dormant=1), E('brute', 109, road(109)[0], tribe=33), E('kahuli', 113, north[113] - 1.2, wall=1),
]
arenas = [
    dict(title='THE COURT OF STATUES', sub='The kiʻi wake', rect=[40, north[50] - 1, 60, south[50] + 1],
         seals=[[39.4, road(40)[0] - 2.6, 40.4, road(40)[0] + 2.8], [60.6, road(60)[0] - 2.8, 61.6, road(60)[0] + 2.8]],
         waves=[[E('sentinel', 46.6, road(46)[0] - 2.4, enter='wake'), E('sentinel', 57.4, road(57)[0] - 2.2, enter='wake'), E('spear', 45, road(45)[0] + 1, tribe=34), E('spear', 55, road(55)[0] + 1, tribe=34), E('dart', 50, road(50)[0] + 2, tribe=34)],
                [E('kahuna', 50, road(50)[0] - 1.6, tribe=35), E('spear', 44, road(44)[0], tribe=35), E('spear', 56, road(56)[0], tribe=35), E('kahuli', 52, road(52)[0] + 2, enter='leap'), E('sentinel', 43.4, road(43)[0] + 3.2, enter='wake')]]),
    dict(title='THE CLIFF VILLAGE', sub='The tribe holds the ledge', rect=[80, north[90] - 5, 100, south[90] + 1],
         seals=[[79.4, road(80)[0] - 3.4, 80.4, road(80)[0] + 3.4], [100.6, road(100)[0] - 3.4, 101.6, road(100)[0] + 3.4]],
         waves=[[E('spear', 84, road(84)[0] + 1, tribe=36), E('spear', 96, road(96)[0] + 1, tribe=36), E('firedancer', 90, road(90)[0] + 2, tribe=36), E('dart', 88, north[88] - 2, tribe=36), E('dart', 94, north[94] - 2, tribe=36)],
                [E('brute', 90, road(90)[0] + 1, tribe=37), E('kahuna', 86, road(86)[0] + 2, tribe=37), E('kahuli', 95, road(95)[0], enter='leap'), E('spear', 84, road(84)[0] + 1, tribe=37)]]),
    dict(title='THE GATE OF KŪ', sub='The road ends at the temple', rect=[117, north[127] - 1, 137, south[127] + 1], unlocks='heiau', reward='koa',
         seals=[[116.4, road(117)[0] - 2.8, 117.4, road(117)[0] + 2.8]],
         waves=[[E('sentinel', 122, road(122)[0] - 1.6, enter='wake'), E('sentinel', 132, road(132)[0] - 1.6, enter='wake'), E('kahuna', 127, road(127)[0] - 2.4, tribe=38), E('spear', 124, road(124)[0] + 2, tribe=38), E('spear', 130, road(130)[0] + 2, tribe=38)],
                [E('brute', 127, road(127)[0] + 0.5, tribe=39), E('kahuli', 121, road(121)[0] - 1.6, enter='leap'), E('kahuli', 133, road(133)[0] - 1.6, enter='leap'), E('firedancer', 127, road(127)[0] + 3, tribe=39), E('kahuna', 131, road(131)[0] + 3, tribe=39)]]),
]
OUT['pass'] = dict(title='THE OBSIDIAN PASS', sub='The old road between black walls', zone=3, level=1, hpMul=1.5, ruins='pass', bg='chasm', cliff=150, wallFace=96, ivy=0.3, amb='ruins_pass',
                   map=[''.join(r) for r in g], spawn=spawn, props=props, enemies=enemies, arenas=arenas, carvings=carv, straight=straight, ropes=ropes, shafts=shafts,
                   gates=[dict(x=7.5, y=road(7)[0] + 1.4, to='sanctum'), dict(x=135.6, y=road(135)[0] + 1.8, to='sanctum')])

# ======================================================================= Level 2: The Great Heiau
# A stepped temple the size of a mountain, climbed up its outside. Seven tiers, each a terrace five tiles
# deep with a two-tile masonry riser in front of the next; the stairs cut through the risers at alternate
# ends so the climb switches back and forth across the south face: the base, a collapsed stretch of tier 1
# crossed on a rope bridge, the Stair of Offerings, then the windward east flank (three flights in a row up
# the very edge, the drop beside you, owls on the wind), the west bastion where the drummers keep tier 5,
# the great stair up the middle, and the summit court where Moʻo-Aliʻi waits.
W, H = 60, 96
g = grid(W, H, ' ')
def tier(k): return 82 - 7 * k, 86 - 7 * k, 6 + 2 * k, 54 - 2 * k          # terrace rows y0..y1, x0..x1
for k in range(7):
    y0, y1, x0, x1 = tier(k)
    fill(g, x0, y0, x1, y1, 'f'); fill(g, x0, y1 + 1, x1, y1 + 2, '#')       # the terrace, and its riser below it
# the summit: its own riser, the court, the temple's back wall with the great door
fill(g, 16, 18, 44, 37, 'f'); fill(g, 16, 38, 44, 39, '#'); fill(g, 16, 12, 44, 17, '#')
fill(g, 25, 24, 35, 31, 'o')
# the forecourt on the mountain's shoulder, where the road arrives
blob(g, 30, 91.5, 17, 4.2, ':', ' '); fill(g, 20, 89, 40, 90, 'f'); fill(g, 12, 94, 48, 95, '.')
for x in range(10, 50):
    if g[93][x] == ' ': g[93][x] = '.'
# the climb (stairs through each riser)
def stair(x0, x1, y0, y1): fill(g, x0, y0, x1, y1, 'S')
stair(28, 31, 87, 88)                                     # forecourt -> tier 0 (the great stair, its upper flights fallen)
stair(47, 49, 80, 81)                                     # 0 -> 1, east
stair(12, 14, 73, 74)                                     # 1 -> 2, west
stair(45, 47, 66, 67); stair(43, 45, 59, 60); stair(41, 43, 52, 53)   # 2 -> 3 -> 4 -> 5: the windward flank, up the east edge
stair(17, 19, 45, 46)                                     # 5 -> 6, from the bastion
stair(28, 31, 38, 39)                                     # 6 -> the summit
# tier 1 is broken in the middle: the masonry fell away; a rope bridge crosses
fill(g, 24, 75, 30, 79, ' '); fill(g, 23, 76, 31, 78, 'H')
# the west bastion off tier 5: a platform over the drop with a sun court, where the war drums are
fill(g, 2, 47, 16, 51, 'f'); fill(g, 4, 48, 10, 50, 'o'); stair(18, 20, 45, 46)
spawn = {'x': 30, 'y': 92.6}
props = [
    P('gate', 30, 93.6), P('gate', 30, 18.0), P('kii', 21.4, 90.4, v=1), P('kii', 38.6, 90.4, v=1), P('brazier', 24.6, 89.4), P('brazier', 35.4, 89.4), P('scrub', 17, 92), P('scrub', 43, 92.4),
    # tier 0
    P('rubble', 27.6, 81.6, s=2), P('rubble', 32.4, 82.4, s=1), P('rubble', 30, 84.6, s=0), P('banner', 7, 83), P('banner', 53, 83), P('kii', 14, 82.6), P('kii', 45.4, 82.6, v=2), P('stele', 38, 82.6), P('scrub', 20, 85.6), P('remains', 36, 85.4),
    # tier 1
    P('banner', 9.4, 75.6), P('kii', 18, 74.6, v=1), P('brazier', 34, 74.8), P('column', 40, 75.4), P('rubble', 21.6, 77.6, s=0), P('pahu', 44, 75.2), P('kii', 50, 74.6),
    # tier 2
    P('banner', 12.4, 68.4), P('kii', 22, 67.6, v=2), P('stele', 30, 67.6, v=1), P('brazier', 36, 67.8), P('scrub', 26, 70.6), P('kii', 40.4, 67.6),
    # the flank
    P('banner', 48.4, 61.6), P('banner', 46.4, 54.6), P('banner', 44.4, 47.6), P('scrub', 46, 63.8),
    # tier 3, 4
    P('kii', 18, 60.6), P('column', 24, 61), P('brazier', 32, 60.8), P('kii', 36, 60.6, v=1),
    P('kii', 22, 53.6, v=1), P('stele', 30, 53.8, v=2), P('column', 34, 54),
    # the bastion and tier 5
    P('hut', 13.6, 47.8), P('pahu', 11.4, 50.2), P('pahu', 14.6, 51.2), P('brazier', 3, 47.4), P('brazier', 3, 51.4), P('rack', 22, 51.2), P('banner', 2.4, 49.6), P('kii', 26, 47.6), P('brazier', 34, 47.8), P('kii', 38, 47.6, v=1),
    # tier 6, before the summit
    P('brazier', 24, 39.6), P('brazier', 36, 39.6), P('banner', 18.6, 40.8), P('banner', 41.4, 40.8), P('kii', 21, 40.4, v=1), P('kii', 39, 40.4, v=1),
    # the summit court
    P('brazier', 18.6, 19.4), P('brazier', 41.4, 19.4), P('kii', 18.6, 25, v=1), P('kii', 41.4, 25, v=1), P('kii', 18.6, 31, v=1), P('kii', 41.4, 31, v=1),
    P('altar', 30, 21), P('banner', 17, 36), P('banner', 43, 36),
]
carv = [dict(k='templedoor', x=30, y=18, w=9), dict(k='mask', x=11, y=82, w=2), dict(k='mask', x=49, y=82, w=2), dict(k='mask', x=30, y=67, w=2), dict(k='mask', x=26, y=53, w=2)]
enemies = [
    E('sentinel', 14, 83.6, dormant=1), E('spear', 40, 84, tribe=41), E('dart', 44, 84.6, tribe=41), E('kahuli', 22, 80.6, wall=1),
    E('kahuli', 38, 73.6, wall=1), E('spear', 36, 76, tribe=42),
    E('sentinel', 18, 61.6, dormant=1), E('dart', 26, 62, tribe=43), E('kahuli', 30, 58.8, wall=1), E('kahuna', 28, 55.4, tribe=43), E('spear', 24, 55.6, tribe=43),
    E('pueo', 30, 49), E('kahuli', 24, 45.8, wall=1), E('brute', 36, 49.4, tribe=49), E('dart', 38.4, 50.2, tribe=49),
]
arenas = [
    dict(title='THE STAIR OF OFFERINGS', sub='The kiʻi keep the way up', rect=[9, 75, 22, 79],
         seals=[[23.4, 75.2, 24.4, 79.8], [11.6, 73.2, 15.4, 74.2]],
         waves=[[E('sentinel', 14, 76, enter='wake'), E('sentinel', 20, 76, enter='wake'), E('spear', 17, 77, tribe=44), E('dart', 11, 77.4, tribe=44)],
                [E('kahuna', 16, 76, tribe=45), E('spear', 12, 76.6, tribe=45), E('spear', 21, 76.6, tribe=45), E('kahuli', 18, 74.8, enter='leap'), E('dart', 22, 77.6, tribe=45)]]),
    dict(title='THE WINDWARD FACE', sub='Hold the flank against the wind', rect=[37, 53, 49, 71], survive=36, herd=0,
         seals=[[36.6, 67.2, 37.4, 71.8], [36.6, 60.2, 37.4, 64.8], [36.6, 53.2, 37.4, 57.8], [41, 51.6, 44, 52.4]],
         waves=[[E('pueo', 44, 62), E('kahuli', 44, 68, enter='leap'), E('kahuli', 41, 57, enter='leap')], [E('spear', 44, 63, tribe=46), E('dart', 42, 56, tribe=46), E('kahuli', 46, 66, enter='leap')], [E('brute', 43, 60, tribe=50), E('kahuna', 45, 55, tribe=50)]]),
    dict(title='THE TERRACE OF DRUMS', sub='The war drums of the heiau', rect=[2, 47, 26, 51],
         seals=[[26.6, 47.2, 27.4, 51.8], [17.6, 46.6, 21.4, 47.2]],
         waves=[[E('firedancer', 8, 49, tribe=47), E('spear', 12, 49, tribe=47), E('spear', 20, 49.6, tribe=47), E('dart', 4, 50.6, tribe=47), E('kahuna', 6, 48.4, tribe=47)],
                [E('brute', 12, 49.6, tribe=48), E('sentinel', 22, 49, enter='wake'), E('kahuna', 5, 50, tribe=48), E('firedancer', 17, 50, tribe=48)]]),
    dict(title='KIʻI HULI-NUI', sub='The guardian of the summit', rect=[16, 18, 44, 37], unlocks='heart', reward='armor:koabark',
         seals=[[27.6, 37.6, 32.4, 38.4]], waves=[[E('hulinui', 30, 27, enter='wake')]]),
]
OUT['heiau'] = dict(title='THE GREAT HEIAU', sub='A temple the size of a mountain', zone=3, level=2, hpMul=1.6, ruins='heiau', bg='valley', cliff=150, wallFace=64, ivy=0.45, amb='ruins_heiau',
                    map=[''.join(r) for r in g], spawn=spawn, props=props, enemies=enemies, arenas=arenas, carvings=carv, sun={'x': 30.5, 'y': 28.2}, sun2={'x': 7.5, 'y': 49.5},
                    shafts=[dict(x=4, y=24, ang=0.5, w=3, len=24), dict(x=48, y=50, ang=0.45, w=2.4, len=18)],
                    gates=[dict(x=30, y=92.8, to='sanctum'), dict(x=30, y=19.2, to='sanctum')])

# ======================================================================= Level 3: The Halls of the Brood
# Inside the temple. You come down the stair from the summit into the Hall of Ancestors and wander the halls:
# the Hall of Pillars, the Pool Hall with its glowing basins, the tribe's barracks, the nest gallery where
# the brood is thickest, the Sunken Passage half under glowing water, the relief gallery, and at the heart
# the Hall of the Sun, flooded, where the brood's mother lives and its captive hangs in a cocoon.
W, H = 96, 76
g = grid(W, H, '#')
def room(x0, y0, x1, y1, ch='g'): fill(g, x0, y0, x1, y1, ch)
def hall(a, b, w, ch='f'):   # a straight corridor between two points, w tiles wide
    (x0, y0), (x1, y1) = a, b
    if y0 == y1: fill(g, min(x0, x1), y0 - w // 2, max(x0, x1), y0 - w // 2 + w - 1, ch)
    else: fill(g, x0 - w // 2, min(y0, y1), x0 - w // 2 + w - 1, max(y0, y1), ch)
# A: the Hall of Ancestors (where the stair from the summit comes down)
room(5, 6, 19, 16, 'f'); fill(g, 10, 2, 14, 5, 'S'); room(8, 9, 16, 13, 'g')
# B: the Hall of Pillars
hall((19, 11), (26, 11), 4); room(26, 5, 46, 17, 'g')
# C: the Pool Hall: two sunken basins of glowing water, walkways between
hall((46, 10), (52, 10), 4); room(52, 5, 70, 23, 'f'); room(55, 8, 60, 13, '_'); room(63, 8, 67, 13, '_'); room(55, 16, 67, 20, '_'); fill(g, 60, 16, 62, 20, 'f')
# D: the barracks of the tribe
hall((70, 9), (76, 9), 4); room(76, 4, 91, 16, 'f'); room(80, 7, 87, 13, 'g')
# E: the nest gallery, where the brood is thickest
hall((84, 16), (84, 24), 4); room(73, 24, 92, 42, 'g'); fill(g, 76, 27, 79, 30, '.'); fill(g, 86, 35, 90, 39, '.')
# F: the Sunken Passage, half under glowing water
hall((73, 34), (66, 34), 4); room(50, 28, 66, 40, 'f'); room(52, 31, 64, 37, '_'); fill(g, 52, 33, 64, 34, 'f')
# G: the relief gallery
hall((50, 34), (44, 34), 4); room(26, 26, 44, 40, 'g'); room(30, 29, 40, 37, 'f')
# a side way from B down to G, and from C down to F (loops, so it can be wandered)
hall((34, 17), (34, 26), 4); hall((61, 23), (61, 28), 3)
# H: the Hall of the Sun (the brood mother). A ring of floor round a flooded sun court
hall((35, 40), (35, 47), 4); room(18, 47, 76, 70, 'f'); room(26, 52, 68, 66, '_'); room(36, 56, 58, 62, 'o')
for (x, y) in [(22, 50), (72, 50), (22, 67), (72, 67)]: fill(g, x - 1, y - 1, x + 1, y + 1, 'f')
spawn = {'x': 12, 'y': 7.2}
cols = lambda x0, x1, y, step: [P('column', x, y) for x in range(x0, x1 + 1, step)]
props = [
    P('gate', 12, 6.4), P('brazier', 7, 8), P('brazier', 17, 8), P('kii', 6.4, 14.6, v=1), P('kii', 17.6, 14.6, v=1), P('altar', 12, 15.6),
    *cols(29, 44, 8, 5), *cols(29, 44, 14.6, 5), P('brazier', 27, 6.4), P('brazier', 45, 6.4),
    P('brazier', 53, 6), P('brazier', 69, 6), P('kii', 61.5, 6.4, v=0), P('column', 53.4, 22), P('column', 68.6, 22),
    P('hut', 79, 5.6), P('rack', 88, 5.6), P('pahu', 90, 13), P('brazier', 77, 15), P('brazier', 90, 6), P('kii', 77, 10, v=2),
    P('growth', 75, 26), P('growth', 90, 26.4), P('growth', 74.4, 40.6), P('growth', 91, 41), P('cocoon', 82, 24.6), P('cocoon', 88, 24.8), P('growth', 82, 33),
    P('growth', 51, 29), P('growth', 65, 39.4), P('brazier', 51.4, 39.4),
    P('stele', 28, 27.4), P('stele', 32, 27.4, v=1), P('stele', 38, 27.4, v=2), P('stele', 42, 27.4), P('brazier', 27, 39), P('brazier', 43, 39), P('kii', 35, 32.4, v=1),
    P('brazier', 33, 41), P('brazier', 37, 41),
    *cols(20, 74, 48.2, 9), P('growth', 20, 60), P('growth', 74, 58), P('growth', 47, 48.4), P('cocoon', 47, 47.6, big=1), P('kii', 19.4, 68.6, v=1), P('kii', 74.6, 68.6, v=1),
]
carv = [dict(k='relief', x=30, y=26, w=3), dict(k='relief', x=40, y=26, w=3), dict(k='mask', x=36, y=5, w=2), dict(k='mask', x=61, y=5, w=2), dict(k='relief', x=12, y=6, w=3), dict(k='mask', x=47, y=47, w=3)]
nests = [(75, 26), (90, 26.4), (74.4, 40.6), (91, 41), (82, 33), (51, 29), (65, 39.4), (20, 60), (74, 58), (47, 48.4), (35, 12), (58, 21)]
enemies = [
    E('mite', 14, 12), E('mite', 15.4, 13),
    E('kanapi', 36, 11), E('mite', 30, 12), E('mite', 41, 12), E('nest', 35, 12.6),
    E('lantern', 57.5, 10.6), E('lantern', 65, 18), E('mite', 61, 15), E('nest', 58, 21.4),
    E('spear', 80, 10, tribe=51), E('spear', 86, 11, tribe=51), E('dart', 83, 8, tribe=51), E('kahuna', 84, 12, tribe=51),
    E('lantern', 58, 35), E('lantern', 62, 32), E('kanapi', 55, 30),
    E('sentinel', 35, 38, dormant=1), E('dart', 30, 31, tribe=52), E('spear', 38, 30, tribe=52), E('kanapi', 40, 36),
]
arenas = [
    dict(title='THE HALL OF PILLARS', sub='Something stirs in the cracks', rect=[26, 5, 46, 17],
         seals=[[25.4, 9, 26.4, 12.9], [46.6, 8, 47.6, 11.9], [32.1, 17.6, 35.9, 18.4]],
         waves=[[E('kanapi', 32, 11, enter='burst'), E('mite', 36, 10), E('mite', 38, 12), E('mite', 30, 9), E('nest', 42, 14.4)],
                [E('kanapi', 40, 10, enter='burst'), E('kanapi', 30, 13, enter='burst'), E('lantern', 36, 9, enter='descend'), E('mite', 34, 14)]]),
    dict(title='THE NEST', sub='The brood is thickest here', rect=[73, 24, 92, 42],
         seals=[[82.1, 22.6, 85.9, 23.4], [72.4, 32, 73.4, 35.9]],
         waves=[[E('nest', 76, 32), E('nest', 89, 30), E('mite', 80, 29), E('mite', 86, 29), E('kanapi', 82, 36, enter='burst')],
                [E('kahuna', 82, 30, tribe=53), E('lantern', 78, 36, enter='descend'), E('lantern', 88, 35, enter='descend'), E('kanapi', 84, 38, enter='burst'), E('mite', 76, 38), E('mite', 90, 38)],
                [E('brute', 82, 33, tribe=54), E('kanapi', 76, 28, enter='burst'), E('nest', 88, 38), E('dart', 90, 32, tribe=54)]]),
    dict(title='KANAPĪ-NUI', rect=[18, 47, 76, 70], final=1, reward='rescue:kakau', zoneDone='ZONE 3 CLEARED', zoneSub='The Ancient Ruins are at peace',
         seals=[[32.1, 45.6, 37.9, 46.4]], waves=[[E('kanapinui', 47, 58, enter='burst')]]),
]
OUT['halls'] = dict(title='THE HALLS OF THE BROOD', sub='Where the glow has taken the temple', zone=4, level=0, hpMul=1.7, ruins='halls', bg='abyss', cliff=60, wallFace=56, ivy=0.15, amb='ruins_halls', indoor=0,
                    map=[''.join(r) for r in g], spawn=spawn, props=props, enemies=enemies, arenas=arenas, carvings=carv, nests=nests, sun={'x': 47.5, 'y': 59.5},
                    gates=[dict(x=12, y=7.0, to='sanctum'), dict(x=47, y=68.6, to='sanctum')])

# ======================================================================= Level 3: The Turning Heart
# Inside the heiau. Its makers built it round a machine: a sun-clock of stone and brass that turned the
# temple's year, its gears as tall as houses, its counterweights on chains down shafts into the dark. A
# sorcerer (ʻAnāʻanā, who prays men to death) has taken the halls and bent the machine to his own work: the
# clockwork kiʻi are his, he has the tribe in thrall, rats run in the walls, and the one who knew the
# machine best is hanging in a cage in his throne room. Warm torchlight in deep shadow; sunbeams falling
# through shafts in the roof; gears turning in the pits under the walkways; his charms of bone and cord
# strung across every doorway.
#   A  the Gallery of Kiʻi (down the stair from the summit door): statues that may not be statues
#   C  THE GEAR PIT: a ring of floor round a pit of turning gears, crossed by two bridges (arena)
#   E  the tribe's quarters: a war camp of the sorcerer's men
#   G  THE HALL OF STRINGS: a long hall where his puppets hang from the dark (arena)
#   I  THE GALLERY OF SHADOWS: a maze of piers, few lights; things live in the dark between them (arena)
#   K  the Throne of ʻAnāʻanā: a sun-dial floor ringed by columns between two machine pits (the boss)
W, H = 88, 74
g = grid(W, H, '#')
room = lambda x0, y0, x1, y1, ch='f': fill(g, x0, y0, x1, y1, ch)
def hall(a, b, w, ch='f'):
    (x0, y0), (x1, y1) = a, b
    if y0 == y1: fill(g, min(x0, x1), y0 - w // 2, max(x0, x1), y0 - w // 2 + w - 1, ch)
    else: fill(g, x0 - w // 2, min(y0, y1), x0 - w // 2 + w - 1, max(y0, y1), ch)
# A: the Gallery of Kiʻi, and the stair down from the summit
room(3, 5, 20, 15); room(7, 8, 16, 12, 'g'); fill(g, 8, 1, 11, 4, 'S')
# B -> C: the Gear Pit. The pit takes the middle; a bridge crosses each way
hall((20, 10), (27, 10), 4); room(27, 4, 56, 24); fill(g, 31, 8, 52, 20, ' ')
fill(g, 31, 13, 52, 15, 'H'); fill(g, 40, 8, 42, 20, 'V'); fill(g, 40, 13, 42, 15, 'f')
# D -> E: the tribe's quarters
hall((56, 13), (62, 13), 4); room(62, 4, 84, 20); room(66, 8, 80, 16, 'g')
# F -> G: the Hall of Strings (and a narrow way down to it from the Gear Pit)
hall((73, 20), (73, 30), 4); room(44, 30, 84, 40); hall((45, 24), (45, 30), 3)
# H -> I: the Gallery of Shadows, a maze of square piers
hall((44, 35), (36, 35), 4); room(9, 26, 36, 46, 'g')
for (x0, y0) in [(13, 30), (20, 30), (27, 30), (13, 38), (20, 38), (27, 38), (16.5, 34), (24, 34)]:
    x0 = int(x0); fill(g, x0, y0, x0 + 2, y0 + 2, '#')
# J -> K: the Throne of ʻAnāʻanā: a dial of sun-stone in the middle, a machine pit on either side
hall((22, 46), (22, 52), 4); room(6, 52, 62, 71); room(25, 56, 43, 67, 'o')
fill(g, 8, 55, 15, 68, ' '); fill(g, 53, 55, 60, 68, ' ')
spawn = {'x': 9.5, 'y': 6.4}
cols = lambda xs, y: [P('column', x, y) for x in xs]
props = [
    P('gate', 9.5, 5.4), P('gate', 34.5, 71.2), P('brazier', 4.6, 6.6), P('brazier', 18.6, 6.6), P('kii', 5, 14.4, v=0), P('kii', 18.4, 14.4, v=0), P('kii', 11.8, 14.6, v=1), P('candles', 7, 13.6), P('candles', 16, 13.6),
    P('brazier', 28, 5.4), P('brazier', 55, 5.4), P('brazier', 28, 23.4), P('brazier', 55, 23.4), P('counterweight', 34, 6.2), P('counterweight', 49, 6.4, ph=1.7), P('gearpost', 29.4, 13.4), P('gearpost', 54, 13.4),
    P('rack', 64, 5.6), P('pahu', 83, 6.4), P('pahu', 82, 9), P('brazier', 63, 19), P('brazier', 83, 19), P('remains', 68, 18.4), P('candles', 74, 7.4), P('idol', 73, 6.2),
    *cols([48, 54, 60, 66, 72, 78], 31.6), *cols([48, 54, 60, 66, 72, 78], 39.2), P('brazier', 45, 31), P('brazier', 83, 31), P('candles', 60, 35.4),
    P('brazier', 10, 27.4), P('brazier', 35, 45.4), P('candles', 22, 36.6), P('remains', 31, 44.2), P('remains', 12, 44),
    *cols([18, 22, 46, 50], 53.4), *cols([18, 22, 46, 50], 69.6), P('brazier', 17, 61), P('brazier', 51, 61), P('idol', 34, 54.2), P('cage', 41.5, 55.6), P('candles', 27, 58), P('candles', 41, 58), P('candles', 27, 65), P('candles', 41, 65),
    P('gearpost', 16.6, 55), P('gearpost', 51.4, 55),
]
carv = [dict(k='gearwall', x=42, y=4, w=4), dict(k='gearwall', x=73, y=4, w=3), dict(k='relief', x=12, y=5, w=3), dict(k='shrine', x=34, y=52, w=3), dict(k='gearwall', x=64, y=30, w=3), dict(k='shrine', x=22, y=26, w=2)]
ropes = [[20.5, 8.2, 20.5, 11.8, 'charms'], [56.5, 11.2, 56.5, 14.8, 'charms'], [44.4, 33.2, 44.4, 36.8, 'charms'], [21, 46.6, 23.8, 46.6, 'charms'], [62, 8, 62, 18, 'charms']]
enemies = [
    E('sentinel', 5, 14.4, dormant=1), E('sentinel', 18.4, 14.4, dormant=1), E('iole', 12, 10), E('iole', 13, 11), E('iole', 11, 11.5),
    E('iole', 24, 9.6), E('iole', 25, 10.8),
    E('spear', 68, 11, tribe=55), E('spear', 76, 13, tribe=55), E('dart', 70, 6.4, tribe=55), E('dart', 80, 9, tribe=55), E('firedancer', 74, 12, tribe=55), E('kahuna', 78, 15, tribe=55), E('brute', 72, 16, tribe=55),
    E('iole', 73, 24), E('iole', 74, 26), E('lewa', 52, 35), E('aka', 40, 35),
]
arenas = [
    dict(title='THE GEAR PIT', sub='The machine still turns', rect=[27, 4, 56, 24],
         seals=[[26.4, 8, 27.4, 11.9], [56.6, 11, 57.6, 14.9], [43.6, 24.6, 46.4, 25.4]],
         waves=[[E('huila', 30, 6), E('huila', 53, 22), E('iole', 29, 22), E('iole', 30, 22.6), E('iole', 54, 6), E('spear', 41, 14, tribe=56)],
                [E('brute', 41, 14, tribe=57), E('dart', 29, 6, tribe=57), E('dart', 54, 22, tribe=57), E('huila', 54, 6), E('kahuna', 30, 22, tribe=57)]]),
    dict(title='THE HALL OF STRINGS', sub='Something works them from the dark', rect=[44, 30, 84, 40],
         seals=[[71.1, 28.6, 74.9, 29.4], [43.6, 33, 44.4, 36.9], [44.1, 28.6, 46.9, 29.4]],
         waves=[[E('lewa', 52, 34, enter='descend'), E('lewa', 64, 36, enter='descend'), E('lewa', 76, 34, enter='descend'), E('iole', 60, 38), E('iole', 61, 38.6), E('iole', 70, 32)],
                [E('lewa', 58, 35, enter='descend'), E('lewa', 70, 35, enter='descend'), E('sentinel', 50, 38, enter='wake'), E('sentinel', 80, 32, enter='wake'), E('kahuna', 64, 32, tribe=58)]]),
    dict(title='THE GALLERY OF SHADOWS', sub='Keep to the light', rect=[9, 26, 36, 46],
         seals=[[36.6, 33, 37.4, 36.9], [20.1, 46.6, 23.9, 47.4]],
         waves=[[E('aka', 12, 28), E('aka', 33, 28), E('aka', 22, 44), E('iole', 16, 36), E('iole', 17, 37)],
                [E('aka', 12, 44), E('aka', 33, 44), E('spear', 22, 28, tribe=59), E('dart', 30, 36, tribe=59), E('firedancer', 15, 36, tribe=59)],
                [E('aka', 22, 28), E('aka', 12, 36), E('aka', 33, 36), E('sentinel', 22, 36, enter='wake'), E('lewa', 26, 42, enter='descend')]]),
    dict(title='ʻANĀʻANĀ', rect=[6, 52, 62, 71], final=1, reward='rescue:tinker', unlocks='grotto', zoneDone='ZONE 3 CLEARED', zoneSub='The Ancient Ruins are at peace',
         seals=[[20.1, 50.6, 23.9, 51.4]], waves=[[E('anaana', 34, 58, enter='blink')]]),
]
OUT['gearheart'] = dict(title='THE TURNING HEART', sub="The heiau's old machine still turns", zone=3, level=0, hpMul=1.7, ruins='heart', bg='abyss', cliff=60, wallFace=56, ivy=0.05, amb='ruins_heart', indoor=0,
                    map=[''.join(r) for r in g], spawn=spawn, props=props, enemies=enemies, arenas=arenas, carvings=carv, ropes=ropes, sun={'x': 34.5, 'y': 61.5},
                    shafts=[dict(x=11.5, y=5, ang=0.35, w=2.4, len=8), dict(x=41.5, y=4, ang=0.4, w=3, len=14), dict(x=64, y=30, ang=0.35, w=2, len=8), dict(x=34.5, y=52, ang=0.3, w=3.4, len=14)],
                    gates=[dict(x=9.5, y=5.6, to='sanctum'), dict(x=34.5, y=70.4, to='sanctum')])

# ======================================================================= Level 3: The Heart (the inner temple)
# Inside the heiau, the oldest part of it: an ancient, primal temple of the first people, carved deep and lit
# only by fire. Black stone and the old orange stone of the inner rooms lie side by side. The sorcerer
# ʻAnāʻanā keeps it now; the tribe serve him, the spirits of the dark move between the fires, and his iron
# boars are penned in the old courts. Wide corridors run between the rooms under great torches.
#   A  the Vestibule (down the stair from the summit door): black stone, two great torches
#   B  the Corridor of Fires: a wide way of black stone, a runner of the old orange stone down its middle
#   C  THE HALL OF KIʻI: a great orange hall lined with carved images and shrines (arena)
#   D  THE DARK BETWEEN: a black gallery of square piers, hardly lit: the spirits' place (arena)
#   E  THE PENS OF PUAʻA-HAO: the old courts where the iron boars are kept, broken walls and rubble (arena)
#   F  the Court of the ʻAnuʻu: the oracle tower, the offering stand, the golden altar
#   G  the Throne of ʻAnāʻanā: a hall of fire between two pits, the sun stone at its heart (the boss)
W, H = 96, 82
g = grid(W, H, '#')
room = lambda x0, y0, x1, y1, ch='f': fill(g, x0, y0, x1, y1, ch)
# A
room(4, 4, 19, 14); fill(g, 10, 1, 13, 3, 'S'); room(9, 5, 14, 13, 'g')
# B: the corridor of fires, six wide, an orange runner down it
room(19, 6, 34, 11); room(19, 8, 34, 9, 'g')
# C: the Hall of Kiʻi
room(34, 3, 62, 24); room(36, 5, 60, 22, 'g')
# C -> D
room(45, 24, 51, 32); room(47, 24, 49, 32, 'g')
# D: the Dark Between: black, a grid of piers
room(28, 32, 66, 50)
for px in (32, 39, 46, 53, 60):
    for py in (36, 43):
        if not (px == 46 and py == 36): fill(g, px, py, px + 2, py + 2, '#')
# D -> E
room(66, 38, 74, 44)
# E: the Pens: orange courts, broken walls standing in them
room(74, 28, 93, 56, 'g'); room(74, 28, 93, 29); room(74, 55, 93, 56)
for (x0, y0, x1, y1) in [(78, 34, 82, 35), (86, 40, 87, 46), (79, 48, 84, 49)]: fill(g, x0, y0, x1, y1, '#')
# E -> F
room(80, 56, 86, 62)
# F: the Court of the ʻAnuʻu
room(58, 62, 93, 78); room(62, 65, 89, 75, 'g')
# F -> G
room(46, 66, 58, 72); room(46, 68, 58, 69, 'g')
# G: the Throne: a hall of fire between two pits, the orange floor round the sun stone
room(4, 54, 46, 79); room(14, 58, 36, 75, 'g')
fill(g, 6, 57, 10, 76, ' '); fill(g, 40, 57, 44, 76, ' ')
room(23, 79, 27, 81)
spawn = {'x': 11.5, 'y': 5.4}
# where a wall's foot is (the floor just under a wall tile), for torches on the walls
def wall_foot(x, y):
    yy = int(y)
    while yy > 0 and g[yy][int(x)] != '#': yy -= 1
    return yy + 1
WT = lambda x, y: P('walltorch', x + 0.5, wall_foot(x, y) + 0.05)
props = [
    P('gate', 11.5, 4.4), P('gate', 25, 81.2),
    # A
    P('bigtorch', 6, 7), P('bigtorch', 17.6, 7), P('ttotem', 5.5, 13.4), P('ttotem', 18, 13.4),
    # B
    WT(22, 7), WT(28, 7), WT(33, 7), P('tpedestal', 24, 11.6), P('tpillar', 31, 11.6),
    # C: a row of kiʻi along the north wall, shrines, great torches, pillars down the hall
    P('anuu', 40, 6.6), P('lele', 55.5, 6.8), *[P('ttotem', x, 6.2) for x in (44, 47.5, 51)], P('taltar', 47.8, 9.6),
    P('bigtorch', 37, 5.6), P('bigtorch', 59.5, 5.6), P('bigtorch', 37, 22), P('bigtorch', 59.5, 22),
    *[P('tcolumn', x, 13) for x in (41, 55)], *[P('tcolumn', x, 19) for x in (41, 55)], P('tpillar', 48, 17),
    WT(38, 4), WT(58, 4), P('candles', 44.5, 9), P('candles', 51.5, 9),
    # C -> D
    WT(46, 25), P('remains', 50, 30),
    # D: hardly lit: two small lights at its far ends; ruins in the dark
    WT(30, 33), WT(64, 33), P('truin', 35, 49), P('tpillar', 57, 49.2), P('remains', 44, 47), P('remains', 62, 40),
    # E: the pens
    P('bigtorch', 76, 31), P('bigtorch', 91.5, 31), P('bigtorch', 76, 53.5), P('bigtorch', 91.5, 53.5),
    P('truin', 80, 37.8), P('truin', 89, 47.6), P('rack', 77.5, 44), P('remains', 84, 42), P('tpedestal', 90, 38), P('pahu', 82, 52.5),
    # F: the court of the ʻanuʻu
    P('anuu', 75.5, 66.2), P('lele', 68, 66.4), P('lele', 83, 66.4), P('taltar', 75.6, 70.4), *[P('ttotem', x, 74.8) for x in (66, 70, 81, 85)],
    P('bigtorch', 60, 64), P('bigtorch', 91.5, 64), P('bigtorch', 60, 77.5), P('bigtorch', 91.5, 77.5), WT(70, 62), WT(81, 62),
    # F -> G
    WT(50, 66), WT(55, 66),
    # G: the throne
    *[P('bigtorch', x, y) for (x, y) in ((13, 57), (37, 57), (13, 77), (37, 77))], P('taltar', 25, 59.4), P('ttotem', 20, 58.4), P('ttotem', 30, 58.4),
    P('cage', 32.5, 60.6, who='photog'), P('candles', 18, 61), P('candles', 32, 61.5), WT(16, 54), WT(34, 54), *[P('tcolumn', x, 66) for x in (12, 38)],
]
carv = [dict(k='relief', x=12, y=4, w=3), dict(k='relief', x=26, y=6, w=3), dict(k='relief', x=48, y=3, w=4), dict(k='niche', x=36.5, y=3, w=2), dict(k='niche', x=59.5, y=3, w=2),
        dict(k='relief', x=40, y=32, w=4), dict(k='relief', x=56, y=32, w=4), dict(k='niche', x=83, y=28, w=2), dict(k='relief', x=76, y=62, w=4), dict(k='relief', x=86, y=62, w=3),
        dict(k='relief', x=25, y=54, w=5), dict(k='niche', x=8, y=54, w=2), dict(k='niche', x=42, y=54, w=2)]
enemies = [
    E('spear', 7, 11, tribe=60), E('spear', 16, 11, tribe=60), E('dart', 12, 12.5, tribe=60),
    E('aka', 27, 10),
    E('kahuna', 70, 70, tribe=61), E('spear', 66, 72, tribe=61), E('spear', 86, 72, tribe=61), E('dart', 76, 74, tribe=61), E('aka', 90, 76), E('puaa', 52, 69),
]
arenas = [
    dict(title='THE HALL OF KIʻI', sub='The images watch', rect=[34, 3, 62, 24],
         seals=[[33.4, 6, 34.4, 11.9], [45, 24.6, 51.9, 25.4]],
         waves=[[E('spear', 40, 12, tribe=62), E('spear', 56, 12, tribe=62), E('dart', 42, 20, tribe=62), E('dart', 54, 20, tribe=62), E('kahuna', 48, 8, tribe=62)],
                [E('brute', 48, 14, tribe=63), E('puaa', 40, 18), E('kahuna', 56, 8, tribe=63), E('spear', 44, 20, tribe=63), E('firedancer', 52, 20, tribe=63)]]),
    dict(title='THE DARK BETWEEN', sub='Keep to the torches', rect=[28, 32, 66, 50],
         seals=[[45, 31.6, 51.9, 32.4], [66.6, 38, 67.4, 44.9]],
         waves=[[E('aka', 31, 40), E('aka', 47, 48), E('aka', 63, 40)],
                [E('aka', 36, 47), E('aka', 58, 34), E('dart', 47, 41, tribe=64), E('dart', 55, 46, tribe=64), E('firedancer', 40, 41, tribe=64)],
                [E('aka', 31, 47), E('aka', 63, 47), E('aka', 47, 34), E('puaa', 47, 41)]]),
    dict(title='THE PENS OF PUAʻA-HAO', sub='The iron boars', rect=[74, 28, 93, 56],
         seals=[[73.6, 38, 74.4, 44.9], [80, 56.6, 86.9, 57.4]],
         waves=[[E('puaa', 80, 32), E('puaa', 88, 52), E('spear', 77, 41, tribe=65), E('spear', 90, 43, tribe=65)],
                [E('puaa', 84, 44), E('brute', 78, 51, tribe=66), E('kahuna', 90, 33, tribe=66), E('dart', 77, 32, tribe=66), E('dart', 91, 50, tribe=66)]]),
    dict(title='ʻANĀʻANĀ', sub='The altar of the sorcerer', rect=[4, 54, 46, 79], final=1, altar=1, reward='rescue:photog', unlocks='grotto', zoneDone='ZONE 3 CLEARED', zoneSub='But something has woken',
         seals=[[46.6, 66, 47.4, 72.9]], waves=[[E('anaana', 25, 62, enter='blink')]]),
]
OUT['heart'] = dict(title='THE HEART OF THE HEIAU', sub='Where the old flames still burn', zone=3, level=3, hpMul=1.7, ruins='temple', bg='abyss', cliff=60, wallFace=64, ivy=0, amb='ruins_heart', indoor=0,
                    map=[''.join(r) for r in g], spawn=spawn, props=props, enemies=enemies, arenas=arenas, carvings=carv, sunTiles=[[25, 66]], sun={'x': 25.5, 'y': 66.5},
                    gates=[dict(x=11.5, y=4.6, to='sanctum'), dict(x=25, y=80.4, to='sanctum')])

# ======================================================================= write
def js_obj(d): return json.dumps(d, ensure_ascii=False, separators=(',', ':'))
lines = ['// Zone 3: the Ancient Ruins. Generated by tools/zone3gen.py (see its notes on the level design). Do not',
         '// edit by hand: change the generator and run it again.',
         '//   1. The Obsidian Pass: the old road east through a gorge of carved black cliffs.',
         '//   2. The Great Heiau: up the outside of a stepped temple the size of a mountain.',
         '//   3. The Turning Heart: inside the temple, round its old machine, where a sorcerer has made his throne.',
         '//   (The Halls of the Brood, D.halls, are kept here for the glowing caves of Zone 4; not in the zone list.)',
         '(function () {', '  const D = Level.DEFS;']
for k, v in OUT.items(): lines.append(f'  D.{k} = {js_obj(v)};')
lines.append('  Level.ZONES[2] = { name: "THE ANCIENT RUINS", lon: 4.3, lat: -0.45, levels: ' + json.dumps([k for k in ['pass', 'heiau', 'heart'] if k in OUT]) + ' };')
lines.append('})();')
open(os.path.join(ROOT, 'js', 'zone3.js'), 'w').write('\n'.join(lines) + '\n')
for k, v in OUT.items():
    print(k, len(v['map'][0]), 'x', len(v['map']))
    for row in v['map']: print(row)
