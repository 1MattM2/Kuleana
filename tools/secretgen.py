"""
Kuleana, the secret levels (expeditions to where the sky fell). Writes js/secret.js.

A star (or something that came with it) fell into each of the first three lands, and where it lies the land
is going wrong: the further in you go, the more the creatures are warped toward the sky, until at the heart,
the anomaly, something celestial waits. They are found late (after the Glowing Deep), and are as hard as the
lands you find them from. Each is a timed run: the clock runs until you reach the anomaly's fight. Shells lie
everywhere, many off the way, but they are the run's alone: each takes seconds off your time, and you keep
none of them after. Beating the anomaly the first time gives two celestial shards.

Legend: # jungle thicket (walls)   . jungle floor   , trail   _ - ~ water (shallow, wading, deep)

  1. THE STARFALL WILDS (Section 1, found by Makani the Trader once he is free and the Glowing Deep is
     clear): the highlands' jungle at night, lit by tiki torches along an old trail, a meteor's crater at its
     heart.
       A  the Torchlit Trail: in from the highlands, geckos and vines; shells in the side clearings
       B  THE FALLEN GROVE: the first glints of the sky in the trees (arena)
       C  THE COILING HOLLOW: the great python (arena)
       D  the Warped Thicket: the plants and lizards going wrong; star-glass growing out of the ground
       E  THE RIFT: the star-stalkers and the Eclipse Herald (arena)
       F  the last torches; the ahu
       G  THE ANOMALY: the Orrery Titan, in the meteor's crater (the boss)

Run:  python3 tools/secretgen.py
"""
import json, math, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def grid(w, h, ch='#'): return [[ch] * w for _ in range(h)]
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

# ======================================================================= 1. The Starfall Wilds
W, H = 96, 86
g = grid(W, H)
# A: the trail in, side clearings
stroke(g, [(7, 0), (7, 6), (11, 11), (18, 15), (24, 18)], 2.3, '.')
blob(g, 4.5, 14, 3.2, 2.6, '.', ph=0.7); stroke(g, [(6, 9), (5, 13)], 1.4, '.')
blob(g, 19, 7, 3.4, 2.4, '.', ph=1.7); stroke(g, [(12, 10), (18, 7.5)], 1.3, '.')
# B: the Fallen Grove
blob(g, 34, 22, 11, 8, '.', ph=0.9)
# B -> C, a pocket off it
stroke(g, [(44, 23), (52, 21), (58, 26), (60, 30)], 2.2, '.')
blob(g, 54, 14, 3.6, 2.6, '.', ph=2.3); stroke(g, [(52, 21), (54, 15)], 1.3, '.')
# C: the Coiling Hollow
blob(g, 69, 36, 12.5, 9, '.', ph=1.4)
blob(g, 66, 40, 2.6, 1.6, '-', over='.'); blob(g, 66, 40, 3.6, 2.4, '_', over='.')
# C -> D, and a long detour east (the most shells, and the longest way round)
stroke(g, [(70, 45), (68, 50), (60, 54), (52, 57)], 2.3, '.')
stroke(g, [(80, 42), (86, 48), (87, 56), (82, 62), (74, 60), (68, 52)], 1.5, '.')
blob(g, 87, 54, 3, 3.5, '.', ph=0.4)
# D: the Warped Thicket
blob(g, 45, 58, 9, 6, '.', ph=2.9)
# E: the Rift
stroke(g, [(37, 60), (33, 62)], 2.2, '.')
blob(g, 26, 66, 11, 8, '.', ph=0.2)
blob(g, 13, 58, 3, 2.4, '.', ph=1.1); stroke(g, [(17, 62), (13, 59)], 1.3, '.')
# F: the last torches
stroke(g, [(27, 74), (30, 79), (40, 81), (46, 79.5), (54, 78.5)], 2.2, '.')
# G: the Anomaly
blob(g, 64, 74, 15, 9.5, '.', ph=1.9)
for y in range(H):
    for x in range(W):
        if (x < 1 or x > W - 2 or y > H - 2 or (y < 1 and not 6 <= x <= 8)) and g[y][x] != '#': g[y][x] = '#'
spawn = {'x': 7.5, 'y': 2.5}
props = [P('gate', 7.5, 1.4), P('gate', 76, 72.5),
    # the torches along the trail (fewer the deeper in, as if whoever set them stopped coming)
    P('jtorch', 9, 7), P('jtorch', 13, 12), P('jtorch', 19, 14.6), P('jtorch', 25, 20), P('jtorch', 27, 16),
    P('jtorch', 41, 17), P('jtorch', 43, 27), P('jtorch', 52, 19.5), P('jtorch', 60, 29),
    P('jtorch', 59, 34), P('jtorch', 78, 33), P('jtorch', 69, 46.5), P('jtorch', 58, 55.5),
    P('jtorch', 38, 58), P('jtorch', 30, 76.5), P('jtorch', 41, 79.5), P('jtorch', 49, 76),
    # the jungle's floor plants
    P('jfern', 6, 4), P('jfern', 10, 9), P('jfern', 16, 16.5), P('jfern', 22, 15.5), P('jfern', 28, 16), P('jfern', 26, 27), P('jfern', 40, 14.6), P('jfern', 45, 21), P('jfern', 55, 24),
    P('jfern', 62, 29), P('jfern', 77, 30), P('jfern', 80, 40), P('jfern', 64, 47), P('jfern', 50, 55), P('jfern', 84, 50), P('jfern', 76, 61),
    # the sky in the ground: glass growing deeper in
    P('starglass', 56, 31), P('starglass', 78, 38), P('starglass', 58, 41), P('starglass', 72, 48), P('starglass', 46, 53), P('starglass', 52, 61), P('starglass', 39, 57),
    P('starglass', 18, 64), P('starglass', 33, 71), P('starglass', 22, 72), P('starglass', 52, 70), P('starglass', 56, 80), P('starglass', 76, 79), P('starglass', 72, 67),
    P('crater', 64, 74.5),
]
# shells: on the way, and many more off it (the side clearings, the long detour east)
shells = [(7, 9), (14, 13), (4, 13), (5, 15), (3.5, 14.2), (19, 6.5), (21, 7.5), (17, 7.8),
          (30, 18), (38, 26), (49, 22), (54, 13.5), (55.5, 15), (52.5, 14.6), (57, 27),
          (64, 31), (74, 40), (68, 52), (81, 43), (85, 47), (87.5, 52), (86, 56), (88, 55), (84, 61), (78, 62), (73, 59),
          (44, 56), (49, 60), (40, 60), (13, 57), (12, 59.5), (14.5, 58), (22, 62), (30, 70),
          (28, 77), (35, 80.5), (44, 80)]
enemies = [
    E('gecko', 12, 11), E('gecko', 16, 14), E('vine', 22, 16.5), E('gecko', 5, 14), E('vine', 18, 6.5),
    E('vine', 53, 16), E('gecko', 50, 21), E('astragecko', 57, 25),
    E('astravine', 79, 44), E('astragecko', 85, 51), E('astragecko', 82, 61), E('astravine', 75, 60),
    E('astravine', 47, 56), E('astragecko', 42, 59), E('astragecko', 49, 59), E('stalker', 45, 61),
    E('astravine', 13, 58),
    E('stalker', 34, 79), E('astragecko', 40, 80),
]
arenas = [
    dict(title='THE FALLEN GROVE', sub='Something in the trees is wrong', rect=[23, 14, 45, 30],
         seals=[[22.4, 17, 23.4, 19.9], [44.6, 22, 45.4, 24.9]],
         waves=[[E('gecko', 30, 18), E('gecko', 38, 18), E('vine', 28, 25, enter='burst'), E('vine', 40, 25, enter='burst'), E('gecko', 34, 26)],
                [E('astragecko', 32, 20), E('astragecko', 37, 24), E('vine', 34, 18, enter='burst'), E('gecko', 28, 22), E('gecko', 40, 22)],
                [E('astravine', 34, 22, enter='burst'), E('astragecko', 29, 25), E('astragecko', 39, 19), E('gecko', 34, 27)]]),
    dict(title='THE COILING HOLLOW', sub='Something heavy moves in the roots', rect=[57, 27, 82, 46],
         seals=[[57.6, 28.5, 58.4, 31.9], [68.6, 45.6, 72.4, 46.4]],
         waves=[[E('python', 70, 34, enter='burst'), E('astragecko', 62, 32), E('astragecko', 77, 40)],
                [E('python', 64, 40, enter='burst'), E('astravine', 76, 31, enter='burst'), E('gecko', 70, 42)]]),
    dict(title='THE RIFT', sub='The sky is open here', rect=[15, 58, 38, 75],
         seals=[[36.6, 59.5, 37.4, 63.9], [25.6, 74.6, 29.4, 75.4]],
         waves=[[E('stalker', 22, 63), E('stalker', 31, 69), E('astragecko', 26, 70), E('astravine', 20, 70, enter='burst')],
                [E('umbra', 26, 65, enter='descend'), E('astragecko', 19, 64), E('astragecko', 33, 64)],
                [E('stalker', 20, 66), E('stalker', 32, 66), E('umbra', 26, 70, enter='descend')]]),
    dict(title='THE ORRERY TITAN', sub='The anomaly', rect=[48, 64, 80, 84], final=1, secret=1, shards=2, zoneDone='THE ANOMALY IS STILLED',
         seals=[[47.4, 77.5, 48.4, 81.9]], waves=[[E('orrery', 64, 72, enter='descend')]]),
]
OUT['starfall'] = dict(title='THE STARFALL WILDS', sub='Where the sky fell into the jungle', zone=1, level=4, hpMul=2.3, ruins='starfall', bg='abyss', cliff=60, wallFace=64, ivy=0,
                       amb='highlands', indoor=0, secret=dict(time=420, anomaly=[64, 74], start=[7.5, 2.5], shellSec=2),
                       map=[''.join(r) for r in g], spawn=spawn, props=props, enemies=enemies, arenas=arenas,
                       runShells=[list(s) for s in shells],
                       gates=[dict(x=7.5, y=1.8, to='sanctum'), dict(x=76, y=72.5, to='sanctum')])

# ======================================================================= 2. The Drowned Star
# Section 2: the sea past the islands, down where the water is black, where a second star went in. The
# whole level is under the water: sand and reef rock, kelp forests, light coming down in shafts that fade the
# deeper you go; then the dark, and the sky's light in the water instead.
#   A  the Kelp Descent: in through a forest of kelp; reef sharks and rays as they always were
#   B  THE SHELF: the edge of the deep (arena): sharks, rays, the first triton
#   C  the Trench: the creatures going wrong: goblin sharks, the cursed manta; a cave of shells off the way
#   D  THE SUNKEN SPIRES: tritons, the oarfish (arena)
#   E  THE STARLIT ABYSS: the Eclipse Herald (arena)
#   F  the ahu; G  THE NEBULA NAUTILUS (the boss)
W, H = 100, 86
g = grid(W, H)
stroke(g, [(8, 0), (8, 6), (12, 12), (20, 16)], 2.6, '.')
blob(g, 15, 9, 6, 4.5, '.', ph=1.2)
blob(g, 4, 18, 3, 2.6, '.', ph=0.5); stroke(g, [(9, 13), (5, 17)], 1.3, '.')
blob(g, 32, 20, 12, 8, '.', ph=0.7)
stroke(g, [(43, 22), (52, 26), (58, 34), (60, 42)], 2.4, '.')
blob(g, 56, 30, 6, 4, '.', ph=2.1)
stroke(g, [(52, 26), (66, 18), (74, 16)], 1.5, '.'); blob(g, 77, 15, 4, 3.4, '.', ph=0.3)
blob(g, 64, 48, 13, 8.5, '.', ph=1.6)
stroke(g, [(64, 56), (56, 62), (46, 64)], 2.3, '.')
stroke(g, [(76, 52), (84, 56), (87, 60), (86, 62)], 1.5, '.'); blob(g, 87, 60.5, 2.8, 3, '.', ph=0.9)
blob(g, 34, 66, 11, 8, '.', ph=2.6)
stroke(g, [(28, 74), (30, 80), (44, 81), (52, 78.5)], 2.2, '.')
# the anomaly's chamber: tight, walled square, so its spin rattles back and forth across it like a thrown shell
for y in range(68, 81):
    for x in range(57, 76):
        if min(x - 57, 75 - x) + min(y - 68, 80 - y) >= 2: g[y][x] = '.'
stroke(g, [(52, 78.5), (58, 77)], 2.2, '.')
for y in range(H):
    for x in range(W):
        if (x < 1 or x > W - 2 or y > H - 2 or (y < 1 and not 7 <= x <= 9)) and g[y][x] != '#': g[y][x] = '#'
props = [P('gate', 8, 1.4), P('gate', 78, 72.5),
    P('kelp', 6, 5), P('kelp', 11, 4.5), P('kelp', 13, 13), P('kelp', 18, 6), P('kelp', 20, 12), P('kelp', 17, 17), P('kelp', 3, 17), P('kelp', 25, 15), P('kelp', 22, 25), P('kelp', 41, 15), P('kelp', 44, 26),
    P('kelp', 50, 25), P('kelp', 57, 27), P('kelp', 54, 33), P('kelp', 72, 15), P('kelp', 79, 17),
    P('seafan', 28, 14.5), P('seafan', 38, 26), P('seafan', 9, 9), P('seafan', 60, 38), P('seafan', 53, 46), P('seafan', 75, 43),
    P('anemone', 16, 15), P('anemone', 30, 27), P('anemone', 47, 23), P('anemone', 58, 40), P('anemone', 70, 53), P('anemone', 62, 58), P('anemone', 26, 62), P('anemone', 42, 70), P('anemone', 36, 79), P('anemone', 48, 80),
    P('starglass', 57, 51), P('starglass', 72, 44), P('starglass', 50, 63), P('starglass', 88, 59), P('starglass', 26, 70), P('starglass', 42, 62), P('starglass', 56, 78), P('starglass', 77, 80), P('starglass', 74, 68),
    P('bubbles', 24, 18), P('bubbles', 62, 44), P('bubbles', 38, 70), P('bubbles', 60, 70),
]
shells = [(8, 9), (12, 6), (19, 8), (3.5, 17.5), (4.5, 19), (5.5, 17), (24, 21), (40, 18), (46, 24), (55, 29), (57, 31.5),
          (70, 17), (76, 14), (78, 16.5), (79, 14.5), (62, 44), (70, 50), (58, 54), (77, 54), (82, 55.5), (85, 58), (87, 60), (88, 62), (86, 61.5),
          (50, 63), (30, 62), (40, 68), (25, 67), (32, 77), (40, 81), (48, 80)]
enemies = [E('shark', 12, 10), E('ray', 17, 14), E('ray', 5, 18), E('shark', 22, 16),
           E('goblinshark', 55, 30), E('ray', 58, 37), E('cursedmanta', 74, 16), E('goblinshark', 82, 56), E('ray', 86, 60),
           E('goblinshark', 50, 63), E('triton', 47, 64), E('cursedmanta', 38, 79), E('goblinshark', 46, 80)]
arenas = [
    dict(title='THE SHELF', sub='The edge of the deep', rect=[19, 11, 45, 29], seals=[[18.4, 14, 19.4, 17.9], [43.6, 20, 44.4, 23.9]],
         waves=[[E('shark', 28, 16), E('shark', 36, 24), E('ray', 30, 22), E('ray', 38, 17)],
                [E('triton', 32, 20, enter='descend'), E('shark', 26, 24), E('ray', 38, 24)],
                [E('triton', 28, 18, enter='descend'), E('goblinshark', 36, 22), E('ray', 32, 26), E('ray', 26, 17)]]),
    dict(title='THE SUNKEN SPIRES', sub='Something long moves in the dark', rect=[50, 39, 78, 57], seals=[[58.6, 39.4, 61.4, 40.4], [62.6, 56.6, 66.4, 57.4]],
         waves=[[E('triton', 58, 45), E('triton', 70, 50), E('goblinshark', 64, 48)],
                [E('oarfish', 64, 46, enter='descend'), E('triton', 56, 52)],
                [E('oarfish', 60, 44, enter='descend'), E('cursedmanta', 70, 52), E('goblinshark', 58, 52)]]),
    dict(title='THE STARLIT ABYSS', sub='The sky is in the water here', rect=[23, 58, 46, 75], seals=[[44.6, 62, 45.4, 65.9], [27.6, 74.6, 31.4, 75.4]],
         waves=[[E('umbra', 34, 64, enter='descend'), E('goblinshark', 28, 68), E('goblinshark', 40, 68)],
                [E('oarfish', 34, 66, enter='descend'), E('umbra', 28, 64, enter='descend'), E('triton', 40, 70)]]),
    dict(title='THE NEBULA NAUTILUS', sub='The anomaly', rect=[50, 64, 82, 84], final=1, secret=1, shards=2, zoneDone='THE ANOMALY IS STILLED',
         seals=[[49.4, 77, 50.4, 80.9]], waves=[[E('nautilus', 66, 72, enter='descend')]]),
]
OUT['starsea'] = dict(title='THE DROWNED STAR', sub='Where the sky went into the sea', zone=2, level=4, hpMul=2.6, ruins='starsea', underwater=1, bg='abyss', cliff=60, wallFace=56, ivy=0,
                      amb='sea_cave', indoor=0, secret=dict(time=480, anomaly=[66, 74], start=[8, 2.5], shellSec=2),
                      map=[''.join(r) for r in g], spawn={'x': 8, 'y': 2.5}, props=props, enemies=enemies, arenas=arenas,
                      runShells=[list(s) for s in shells],
                      gates=[dict(x=8, y=1.8, to='sanctum'), dict(x=73.5, y=69.6, to='sanctum')])

# ======================================================================= write
def js_obj(d): return json.dumps(d, ensure_ascii=False, separators=(',', ':'))
lines = ['// The secret levels (expeditions to where the sky fell). Generated by tools/secretgen.py (see its notes).',
         '// Do not edit by hand: change the generator and run it again.',
         '(function () {', '  const D = Level.DEFS;']
for k, v in OUT.items(): lines.append(f'  D.{k} = {js_obj(v)};')
lines.append('  Level.SECRETS = ' + json.dumps({k: (0 if k == 'starfall' else 1) for k in OUT}) + ';   // which land each lies in (Level.ZONES index)')
lines.append('})();')
open(os.path.join(ROOT, 'js', 'secret.js'), 'w').write('\n'.join(lines) + '\n')
for k, v in OUT.items():
    print(k, len(v['map'][0]), 'x', len(v['map']))
    for row in v['map']: print(row)
