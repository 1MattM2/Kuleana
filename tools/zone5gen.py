"""
Kuleana, Section 5 (the volcano): the level maps. Writes js/zone5.js. js/magma.js paints them.

Legend: # basalt (walls, cliffs)   . basalt ground   b cooling crust (dark, unstable: it cracks under you and
        sinks into the fire for a while)   f the tops of hexagonal basalt columns   g ash, drifted
        _ slag (sluggish, it burns slowly)   - a magma channel (a roll carries you over; standing in it burns)
        ~ lava (a lake of it: no one crosses)   S steps cut in the rock

  1. THE COOLING CRUST: the volcano's lower flank, a field of fire with a maze of causeways over it. Narrow
     fractured bridges and open pockets of stone; channels of magma to roll across; dark crust that cracks under
     you; veins in the rock that flare white and widen into lanes of fire; hexagonal columns for cover.
       A  the Landing (the gate)     B  THE FISSURE FIELD     C  the Causeways (a maze)
       D  THE COLONNADE (columns)    E  the Crust Bridges     F  THE CINDER GATE (the last fight)
  2. THE ASH-CHOKED LAVA TUBES: hollow tubes where the magma drained away: ribbed arches of basalt, stalactites
     of black glass, pools of slag, ash drifting; collapsed skylights let dusty shafts of light in. The tubes
     curve and branch into side pockets and run side by side (flank through the next one). Drafts sweep ash
     through (it closes in; stay near the glow); a roar brings glass down from the ceiling.
       A  the Mouth   B  THE RIBBED GALLERY   C  the Twin Tubes   D  THE SKYLIGHT HALL   E  the Slag Pockets
       F  THE GREAT VENT (the giant Gila monster)
  3. THE VOLCANIC ASCENT: up the mountain's flank to the crater: terraced ridges, switchbacks, narrow cliff
     trails, lava cascading from the tiers above in channels, boulders tumbling down; near the top eruptions
     come closer together and the wind pushes you off your line. Behind one cascade, a hollow.
       A  the Foot   B  THE FIRST TERRACE   C  the Switchbacks   D  THE CASCADES   E  the Windward Trail
       F  THE CRATER'S EDGE (the phoenix)

Run:  python3 tools/zone5gen.py
"""
import json, math, os, random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def grid(w, h, ch='#'): return [[ch] * w for _ in range(h)]
def segd(px, py, a, b):
    (x1, y1), (x2, y2) = a, b; dx, dy = x2 - x1, y2 - y1; l = dx * dx + dy * dy or 1
    t = max(0, min(1, ((px - x1) * dx + (py - y1) * dy) / l)); return math.hypot(x1 + dx * t - px, y1 + dy * t - py)
def blob(g, cx, cy, rx, ry, ch, over=None, ph=0.0):
    for y in range(max(0, int(cy - ry - 3)), min(len(g), int(cy + ry + 4))):
        for x in range(max(0, int(cx - rx - 3)), min(len(g[0]), int(cx + rx + 4))):
            a = math.atan2(y + .5 - cy, x + .5 - cx); k = 1 + 0.1 * math.sin(3 * a + ph) + 0.06 * math.sin(5 * a + ph * 2)
            if math.hypot((x + .5 - cx) / rx, (y + .5 - cy) / ry) / k <= 1 and (over is None or g[y][x] in over): g[y][x] = ch
def stroke(g, pts, w, ch, over=None):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    for y in range(max(0, int(min(ys) - w - 2)), min(len(g), int(max(ys) + w + 3))):
        for x in range(max(0, int(min(xs) - w - 2)), min(len(g[0]), int(max(xs) + w + 3))):
            if min(segd(x + .5, y + .5, pts[i], pts[i + 1]) for i in range(len(pts) - 1)) < w and (over is None or g[y][x] in over): g[y][x] = ch
def rect(g, x0, y0, x1, y1, ch, over=None):
    for y in range(max(0, y0), min(len(g), y1 + 1)):
        for x in range(max(0, x0), min(len(g[0]), x1 + 1)):
            if over is None or g[y][x] in over: g[y][x] = ch
E = lambda e, x, y, **k: dict(e=e, x=x, y=y, **k)
P = lambda k, x, y, **kw: dict(k=k, x=round(x, 1), y=round(y, 1), **kw)
OUT = {}
random.seed(5)

# ======================================================================= Level 1: The Cooling Crust
W, H = 96, 72
g = grid(W, H)
# the field of fire inside the mountain's ring of rock
blob(g, 48, 37, 44, 32, '~', ph=0.3)
# causeway nodes (a maze on a rough grid) and the chambers at some of them
nodes = {}
for j, y in enumerate([12, 24, 37, 50, 61]):
    for i, x in enumerate([12, 28, 44, 60, 76, 86]):
        if (i, j) in [(5, 0), (0, 4), (5, 4)]: continue
        nodes[(i, j)] = (x + random.uniform(-2.5, 2.5), y + random.uniform(-2, 2))
# a spanning tree by random walk from the start, then a few loops
start = (0, 0); seen = {start}; edges = []; stack = [start]
while stack:
    cur = stack[-1]; nb = [(cur[0] + dx, cur[1] + dy) for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)] if (cur[0] + dx, cur[1] + dy) in nodes and (cur[0] + dx, cur[1] + dy) not in seen]
    if not nb: stack.pop(); continue
    n = random.choice(nb); seen.add(n); edges.append((cur, n)); stack.append(n)
allpairs = [((i, j), (i + 1, j)) for (i, j) in nodes if (i + 1, j) in nodes] + [((i, j), (i, j + 1)) for (i, j) in nodes if (i, j + 1) in nodes]
extra = [e for e in allpairs if e not in edges and (e[1], e[0]) not in edges]
random.shuffle(extra); edges += extra[:7]
crustE, channelE = [], []
for k, (a, b) in enumerate(edges):
    pa, pb = nodes[a], nodes[b]; mid = ((pa[0] + pb[0]) / 2 + random.uniform(-2, 2), (pa[1] + pb[1]) / 2 + random.uniform(-1.5, 1.5))
    r = random.random()
    if r < 0.2: stroke(g, [pa, mid, pb], 1.7, 'b'); crustE.append((a, b))          # a bridge of cooling crust
    else:
        stroke(g, [pa, mid, pb], 1.9 if r < 0.75 else 1.4, '.')
        if r > 0.62:                                                                       # a magma channel across it
            stroke(g, [(mid[0] + (pb[1] - pa[1]) * 0.12, mid[1] - (pb[0] - pa[0]) * 0.12), (mid[0] - (pb[1] - pa[1]) * 0.12, mid[1] + (pb[0] - pa[0]) * 0.12)], 0.9, '-', over='.'); channelE.append(mid)
for (i, j), (x, y) in nodes.items():
    blob(g, x, y, 3.4 + random.random() * 1.6, 2.6 + random.random() * 1.2, '.', ph=i + j)
# A: the Landing, from the gate at the north-west
stroke(g, [(8, 2), (10, 8), (12, 12)], 2.4, '.'); blob(g, 10, 5, 4, 3, '.')
# B: THE FISSURE FIELD (a broad pocket, veins through it)
blob(g, 30, 25, 9, 6.5, '.', ph=0.5); blob(g, 30, 25, 6, 4, 'g', over='.', ph=1.1)
# D: THE COLONNADE, its floor the tops of the columns
blob(g, 61, 37, 10, 7, 'c', ph=2.1); blob(g, 61, 37, 11.5, 8, '.', over='~', ph=2.1)
# E: the Crust Bridges, long spans of crust across the open lava
stroke(g, [(66, 50), (72, 53), (78, 56)], 1.5, 'b'); stroke(g, [(44, 50), (50, 55), (55, 60)], 1.5, 'b')
# F: THE CINDER GATE (south-east), the way on
blob(g, 78, 62, 10, 6, '.', ph=0.8); blob(g, 78, 62, 5, 3, 'g', over='.', ph=0.2)
stroke(g, [(84, 64), (90, 68), (92, 71)], 2.2, '.')
# the edge of the field: a lip of shallow slag where the fire meets stone
for y in range(1, H - 1):
    for x in range(1, W - 1):
        pass
spawn = {'x': 8.5, 'y': 2.5}
fiss = [  # the veins that flare: polylines across pockets and causeways
    [[24, 21], [28, 25], [33, 24], [37, 28]], [[26, 29], [31, 27], [35, 22]], [[56, 34], [61, 37], [66, 36]], [[73, 59], [78, 62], [83, 60]], [[40, 37], [46, 38], [50, 41]],
]
props = [P('gate', 8.5, 1.6), P('gate', 92, 70.6)]
for (i, j), (x, y) in nodes.items():
    if random.random() < 0.5: props.append(P(random.choice(['mcolumn', 'mcluster', 'mrocks', 'mscree', 'mboulder']), x + random.uniform(-2, 2), y + random.uniform(-1.5, 1.5)))
for x, y in [(56, 33), (66, 33), (56, 41), (66, 41), (61, 32.5), (61, 41.5), (53, 37), (69, 37)]: props.append(P('mhexpillar', x, y))
props += [P('mspire', 22, 22), P('mspire', 38, 29), P('mblock', 72, 58), P('mrocks', 84, 61), P('mvent', 30, 25.4), P('mvent', 78, 63), P('mvent', 50, 24)]
enemies = [E('magmagecko', 14, 12), E('magmagecko', 28, 13), E('gila', 44, 12), E('firedancer', 60, 12, tribe=51), E('flametiki', 62, 13, tribe=51),
           E('pelican', 44, 37), E('magmagecko', 12, 37), E('gila', 28, 50), E('firedancer', 12, 50, tribe=52), E('flametiki', 14, 51.5, tribe=52), E('spear', 16, 49, tribe=52),
           E('pelican', 76, 24), E('magmagecko', 86, 37), E('gila', 60, 61)]
arenas = [
    dict(title='THE FISSURE FIELD', sub='The veins flare before they open', rect=[21, 19, 40, 32], fissures=[0, 1],
         seals=[[20.4, 23, 21.4, 27], [39.6, 22, 40.4, 27]],
         waves=[[E('magmagecko', 26, 22), E('magmagecko', 34, 22), E('firedancer', 30, 28, tribe=53), E('flametiki', 26, 28, tribe=53)],
                [E('gila', 30, 23), E('magmagecko', 25, 28), E('magmagecko', 35, 28), E('pelican', 30, 26)]]),
    dict(title='THE COLONNADE', sub='Keep the columns between you', rect=[50, 29, 72, 45], fissures=[2],
         seals=[[49.4, 35, 50.4, 39], [71.6, 35, 72.4, 39]],
         waves=[[E('flametiki', 56, 33, tribe=54), E('flametiki', 66, 41, tribe=54), E('firedancer', 61, 37, tribe=54), E('spear', 56, 41, tribe=54), E('spear', 66, 33, tribe=54)],
                [E('pelican', 61, 33), E('pelican', 61, 41), E('gila', 54, 37), E('magmagecko', 68, 37)]]),
    dict(title='THE CINDER GATE', sub='The crust will not hold you long', rect=[67, 55, 89, 69], final=1, unlocks='tubes', reward='pololu', fissures=[3], zoneDone='THE CRUST IS CROSSED', zoneSub='The way up the mountain opens',
         seals=[[66.4, 59, 67.4, 64]],
         waves=[[E('gila', 74, 60), E('gila', 82, 64), E('magmagecko', 78, 58), E('magmagecko', 78, 66)],
                [E('flametiki', 72, 60, tribe=55), E('flametiki', 84, 60, tribe=55), E('firedancer', 78, 64, tribe=55), E('pelican', 78, 60)],
                [E('pelican', 72, 64), E('pelican', 84, 64), E('gila', 78, 61), E('magmagecko', 74, 58), E('magmagecko', 82, 58)]]),
]
OUT['crust'] = dict(title='THE COOLING CRUST', sub='Where the mountain begins to burn', zone=5, level=1, hpMul=2.2, ruins='magma', bg='abyss', cliff=60, wallFace=56, ivy=0, amb='volcano_crust', indoor=0, lava=1, magma='crust',
                    map=[''.join(r) for r in g], spawn=spawn, props=props, enemies=enemies, arenas=arenas, fissures=fiss, gates=[{'x': 8.5, 'y': 1.8, 'to': 'sanctum'}, {'x': 92, 'y': 70.8, 'to': 'sanctum'}])

# ======================================================================= Level 2: The Ash-Choked Lava Tubes
W, H = 112, 64
g = grid(W, H)
tubeA = [(6, 4), (8, 12), (16, 18), (28, 20), (40, 17), (52, 18), (62, 24), (66, 34)]
tubeB = [(18, 26), (26, 32), (38, 34), (50, 32), (58, 36), (66, 34)]
tubeC = [(66, 34), (74, 40), (84, 38), (92, 42), (96, 50)]
stroke(g, tubeA, 3.4, '.'); stroke(g, tubeB, 3.0, '.'); stroke(g, tubeC, 3.6, '.')
stroke(g, [(16, 18), (18, 26)], 2.2, '.'); stroke(g, [(40, 17), (38, 34)], 2.0, '.'); stroke(g, [(52, 18), (50, 32)], 1.8, '.')
# side pockets off the tubes
for cx, cy, rx, ry in [(30, 12, 5, 3.4), (46, 26, 4, 3), (24, 40, 5, 3.4), (60, 46, 6, 4), (78, 30, 5, 3.6), (88, 50, 5, 3.4)]: blob(g, cx, cy, rx, ry, '.', ph=cx)
stroke(g, [(30, 15), (30, 18)], 1.6, '.'); stroke(g, [(26, 34), (24, 38)], 1.6, '.'); stroke(g, [(60, 40), (60, 44)], 1.6, '.'); stroke(g, [(78, 33), (77, 37)], 1.6, '.'); stroke(g, [(88, 44), (88, 47)], 1.6, '.')
# THE SKYLIGHT HALL (a widening of tube A where the roof fell in)
blob(g, 52, 19, 9, 6, '.', ph=0.7); blob(g, 52, 19, 5, 3, 'g', over='.')
# THE GREAT VENT (the boss): a vast round chamber at the end, slag in it
blob(g, 96, 54, 13, 9, '.', ph=1.4)
for cx, cy in [(90, 52), (102, 57), (96, 59)]: blob(g, cx, cy, 2.4, 1.6, '_', over='.', ph=cx)
stroke(g, [(104, 58), (108, 62), (110, 64)], 2.0, '.')
# slag pools along the way (stay near their glow when the ash comes)
for cx, cy in [(20, 20), (34, 32), (46, 18.5), (70, 37), (84, 40), (62, 46)]: blob(g, cx, cy, 2.2, 1.4, '_', over='.', ph=cx)
# a lava river in the twin tubes' floor (roll over it)
stroke(g, [(28, 30), (34, 34), (44, 33)], 0.8, '-', over='.')
spawn = {'x': 6.5, 'y': 3.5}
props = [P('gate', 6.5, 2.6), P('gate', 110, 63.4)]
for pts in [tubeA, tubeB, tubeC]:
    for i in range(len(pts) - 1):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        for f in (0.33, 0.8): props.append(P('mrib', x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + 2.6))
props += [P('mskylight', 52, 19), P('mskylight', 30, 12), P('mskylight', 78, 30), P('mlantern', 24, 40), P('mlantern', 60, 46), P('mlantern', 88, 50), P('mlantern', 16, 18),
          P('mglass', 22, 19), P('mglass', 36, 33), P('mglass', 56, 20), P('mglass', 72, 38), P('mspire', 46, 26), P('mrocks', 28, 22), P('mcluster', 64, 30)]
enemies = [E('magmagecko', 10, 10), E('gargoyle', 22, 18), E('flametiki', 30, 13, tribe=61), E('firedancer', 31, 11, tribe=61), E('gila', 24, 32), E('gargoyle', 40, 33),
           E('pelican', 46, 26), E('magmagecko', 58, 35), E('gargoyle', 74, 39), E('flametiki', 60, 45, tribe=62), E('spear', 62, 47, tribe=62), E('gila', 86, 39), E('gargoyle', 88, 49)]
arenas = [
    dict(title='THE RIBBED GALLERY', sub='Something sleeps on the arches', rect=[12, 13, 32, 24],
         seals=[[11.4, 15, 12.4, 21], [31.6, 16, 32.4, 23]],
         waves=[[E('gargoyle', 18, 16, enter='descend'), E('gargoyle', 26, 20, enter='descend'), E('magmagecko', 22, 18)],
                [E('gila', 22, 19), E('flametiki', 16, 21, tribe=63), E('firedancer', 28, 17, tribe=63)]]),
    dict(title='THE SKYLIGHT HALL', sub='Light comes down through the broken roof', rect=[43, 13, 61, 25], reward='armor:ahuula', ashGust=1,
         seals=[[42.4, 15, 43.4, 21], [60.6, 19, 61.4, 26]],
         waves=[[E('pelican', 48, 16), E('pelican', 56, 22), E('gargoyle', 52, 19, enter='descend'), E('magmagecko', 46, 22)],
                [E('gila', 52, 16), E('gila', 52, 22), E('flametiki', 47, 19, tribe=64), E('flametiki', 57, 19, tribe=64)],
                [E('gargoyle', 48, 22, enter='descend'), E('gargoyle', 56, 16, enter='descend'), E('pelican', 52, 19)]]),
    dict(title='THE GREAT VENT', sub='The giant Gila monster', rect=[83, 45, 109, 63], final=1, unlocks='ascent', reward='koi', glass=1, zoneDone='THE TUBES ARE CLEAR', zoneSub='The summit waits',
         seals=[[87, 44.4, 93, 45.4]], waves=[[E('gilanui', 96, 54, enter='burst')]]),
]
OUT['tubes'] = dict(title='THE ASH-CHOKED LAVA TUBES', sub='Where the fire drained away', zone=5, level=2, hpMul=2.3, ruins='magma', bg='abyss', cliff=60, wallFace=64, ivy=0, amb='volcano_tubes', indoor=1, lava=1, magma='tubes', ash=1,
                    map=[''.join(r) for r in g], spawn=spawn, props=props, enemies=enemies, arenas=arenas, gates=[{'x': 6.5, 'y': 2.8, 'to': 'sanctum'}, {'x': 110, 'y': 63.6, 'to': 'sanctum'}])

# ======================================================================= Level 3: The Volcanic Ascent
W, H = 80, 128
g = grid(W, H)
# terraces climbing north, each a long ledge; switchback stairs between; cascades of lava in channels down the slope
ledges = [(118, 10, 70), (104, 6, 58), (90, 22, 74), (76, 8, 62), (62, 18, 72), (48, 6, 56), (34, 14, 70)]
for y, x0, x1 in ledges: stroke(g, [(x0, y), ((x0 + x1) / 2, y - 1.5), (x1, y)], 3.0, '.')
stairs = [((64, 118), (54, 104)), ((14, 104), (26, 90)), ((70, 90), (56, 76)), ((12, 76), (24, 62)), ((68, 62), (52, 48)), ((10, 48), (20, 34))]
for (a, b) in stairs: stroke(g, [a, b], 2.0, 'S')
# A: the foot (the gate), south
blob(g, 40, 122, 8, 4, '.'); stroke(g, [(40, 126), (40, 127)], 2, '.')
# the cascades: lava pouring down from the tiers above through channels in the slope (crossed by crust bridges)
for x, y0, y1 in [(32, 92, 118), (46, 64, 88), (30, 36, 60), (58, 100, 116)]:
    stroke(g, [(x, y0), (x + 2, (y0 + y1) / 2), (x - 1, y1)], 1.6, '-')
    stroke(g, [(x - 3, (y0 + y1) / 2 + 3), (x + 4, (y0 + y1) / 2 + 3)], 1.0, 'b', over='-')
# D: THE CASCADES (a wide terrace with two falls through it)
blob(g, 40, 76, 12, 5, '.', ph=0.9)
# the hollow behind the cascade (Kekoa is in it): a pocket off the terrace below the rim, its mouth under a lava fall
blob(g, 70, 30, 4.2, 3, '.', ph=0.3); stroke(g, [(68, 34), (70, 32)], 1.4, '.')
# F: the crater: its rim a ring of walkable stone round a lake of fire
blob(g, 40, 16, 24, 12, '.', ph=1.2); blob(g, 40, 14, 15, 7.5, '~', ph=0.6)
# the way on: a gate on the crater's far rim, past the fire (shut until the summit is won)
blob(g, 40, 4.6, 4.5, 2.0, '.'); stroke(g, [(40, 3.4), (40, 5)], 2.2, '.')
stroke(g, [(20, 34), (26, 26)], 2.2, '.')
# ash drifted on the windward side
for y in range(H):
    for x in range(W):
        if g[y][x] == '.' and y < 60 and math.sin(x * 0.3 + y * 0.2) + math.sin(x * 0.11) > 1.2: g[y][x] = 'g'
for y in range(1, H - 1):
    for x in range(1, W - 1):
        pass
spawn = {'x': 40.5, 'y': 124.5}
props = [P('gate', 40.5, 126.6), P('gate', 40.5, 3.4), P('mlavafall', 70, 34.2, hollow=1)]
for x, y0, y1 in [(32, 92, 118), (46, 64, 88), (30, 36, 60), (58, 100, 116)]: props.append(P('mlavafall', x, y0 + 0.4))
props += [P('mspire', 20, 117), P('mboulder', 60, 103), P('mcluster', 28, 89), P('mrocks', 66, 75), P('mscree', 18, 61), P('mcolumn', 60, 47), P('mspire', 16, 33),
          P('mboulder', 50, 117), P('mrocks', 36, 103), P('mvent', 40, 76), P('mvent', 28, 20), P('mvent', 54, 22)]
enemies = [E('moai', 26, 117), E('aqrab', 52, 117), E('gila', 30, 104), E('pelican', 46, 104), E('moai', 60, 90), E('aqrab', 34, 90), E('gila', 18, 76),
           E('aqrab', 58, 62), E('pelican', 30, 62), E('moai', 44, 48), E('aqrab', 24, 48), E('pelican', 56, 34)]
arenas = [
    dict(title='THE FIRST TERRACE', sub='The stone heads are watching', rect=[22, 99, 60, 109], rockfall=1,
         seals=[[21.4, 102, 22.4, 106], [59.6, 102, 60.4, 106]],
         waves=[[E('moai', 30, 102), E('moai', 50, 106), E('aqrab', 40, 104)],
                [E('aqrab', 30, 106), E('aqrab', 50, 102), E('pelican', 40, 104), E('gila', 40, 101)]]),
    dict(title='THE CASCADES', sub='Fire pours from the tiers above', rect=[28, 71, 54, 82], reward='armor:obsidian', rockfall=1,
         seals=[[27.4, 74, 28.4, 79], [53.6, 74, 54.4, 79]],
         waves=[[E('aqrab', 34, 74), E('aqrab', 48, 78), E('moai', 41, 79), E('pelican', 41, 73)],
                [E('moai', 33, 79), E('moai', 49, 73), E('aqrab', 41, 76), E('gila', 36, 76), E('gila', 46, 76)]]),
    dict(title="THE CRATER'S EDGE", sub='Something burns in the fire', rect=[16, 4, 64, 30], final=1, unlocks='labyrinth', reward='rescue:warrior', rescueAt=[70, 29.4], cine='summit', zoneDone='THE MOUNTAIN IS CLIMBED', zoneSub='But the fire is lit',
         seals=[[19, 30.4, 25, 31.4]], waves=[[E('phoenix', 40, 12, enter='descend')]]),
]
# ---- the hike's views (after the temple's): the map is widened and the mountain cut to the outline of its own
# trail, so every switchback ends at the edge of a drop, and far below lies what the fire has done to the land
# (lava rivers, black flows, ash, burnt forest; magma.js paints it). Three spurs jut out over it: lookouts, where
# the camera eases out over the drop and the view is named.
SH = 20
W2 = W + SH * 2
old = g
wk = set('.SbfgL_-~')
cols = {}
for y in range(H):
    xs = [x for x in range(W) if old[y][x] in wk]
    if xs: cols[y] = (min(xs), max(xs))
g = [[' '] * W2 for _ in range(H)]
for y in range(H):
    near = [cols[yy] for yy in range(y - 6, y + 7) if yy in cols]
    if not near: continue
    lo = min(c[0] for c in near) - 2.5 - 1.5 * math.sin(y * 0.37) - 1.0 * math.sin(y * 0.11 + 2)
    hi = max(c[1] for c in near) + 2.5 + 1.5 * math.sin(y * 0.29 + 1) + 1.0 * math.sin(y * 0.13)
    for x in range(W):
        if lo <= x <= hi: g[y][x + SH] = old[y][x]
# the lookouts: spurs of rock thrust out over the drop, a cairn at each tip
VISTAS = [
    dict(a=(6, 104), b=(-9, 107), name='THE BURNT PLAIN', sub='Where the forest was', dx=-150, dy=40),
    dict(a=(74, 90), b=(90, 87), name='THE RIVERS OF FIRE', sub='The mountain bleeding to the sea', dx=150, dy=20),
    dict(a=(6, 48), b=(-10, 44), name='THE ASH LANDS', sub='Nothing grows there now', dx=-150, dy=10),
]
for v in VISTAS:
    a = (v['a'][0] + SH, v['a'][1]); b = (v['b'][0] + SH, v['b'][1])
    stroke(g, [a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1), b], 2.0, '.')
    blob(g, b[0], b[1], 3.2, 2.4, '.')
    v['x'] = b[0] + 0.5; v['y'] = b[1] + 0.5
W = W2
sh = lambda o: dict(o, x=round(o['x'] + SH, 1))
props = [sh(o) for o in props] + [P('mcairn', v['x'], v['y'] - 0.6) for v in VISTAS]
enemies = [sh(o) for o in enemies]
for a in arenas:
    r = a['rect']; a['rect'] = [r[0] + SH, r[1], r[2] + SH, r[3]]
    a['seals'] = [[q[0] + SH, q[1], q[2] + SH, q[3]] for q in a['seals']]
    a['waves'] = [[sh(o) for o in w] for w in a['waves']]
    if 'rescueAt' in a: a['rescueAt'] = [a['rescueAt'][0] + SH, a['rescueAt'][1]]
spawn = dict(spawn, x=spawn['x'] + SH)
vistas = [dict(x=v['x'], y=v['y'], r=3.2, dx=v['dx'], dy=v['dy'], name=v['name'], sub=v['sub']) for v in VISTAS]
OUT['ascent'] = dict(title='THE VOLCANIC ASCENT', sub='Up to the crater', zone=5, level=3, hpMul=2.4, ruins='magma', bg='valley', cliff=120, wallFace=48, ivy=0, amb='volcano_ascent', indoor=0, lava=1, magma='ascent', wind=1, shift=SH, vistas=vistas,
                     map=[''.join(r) for r in g], spawn=spawn, props=props, enemies=enemies, arenas=arenas, gates=[{'x': 40.5 + SH, 'y': 126.8, 'to': 'sanctum'}, {'x': 40.5 + SH, 'y': 3.6, 'to': 'sanctum'}])

js = ['// Section 5, the volcano. Generated by tools/zone5gen.py (see its notes on the level design). Do not edit by',
      '// hand: change the generator and run it again.',
      '(function () {', '  const D = Level.DEFS;']
for k, v in OUT.items(): js.append('  D.%s = %s;' % (k, json.dumps(v, ensure_ascii=False, separators=(',', ':'))))
js += ['  Level.ZONES[4] = { name: "THE VOLCANO", lon: 1.2, lat: -0.6, levels: ["crust", "tubes", "ascent"] };', '})();']
open(os.path.join(ROOT, 'js', 'zone5.js'), 'w').write('\n'.join(js) + '\n')
for k, v in OUT.items():
    print(k, len(v['map'][0]), 'x', len(v['map']))
    if '--show' in os.sys.argv: print('\n'.join(v['map']))
