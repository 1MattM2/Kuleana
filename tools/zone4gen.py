"""
Kuleana, Zone 4 (the Glowing Deep): the level maps. Writes js/zone4.js.

Legend: # obsidian (cave rock)   . cave floor (wet basalt)
        _ shallows   - wading water (waist deep, slow: sharks and jellies reach you here). Every pool can be
        waded: there is no water too deep to cross here.

  1. THE STARWATER CAVES - under the island chain, where the glow begins. The rock is obsidian everywhere; the
     floor is wet basalt; old obsidian tiles show where someone built down here once. Pools of glowing water
     lie all along the way, painted like the Star Cave's: brush strokes that turn with the current, light
     running along them. The way crosses the water more than once: you wade, and in the water you can be
     reached. Tiger sharks in the channels; lion's mane jellyfish (vast, their tentacles a drifting mane) in
     the deep pools; the brood (mites, their nests, centipedes) in the dry hollows.
       A  the Drip Chamber: the way down, a first small pool, mites
       B  THE WADING GALLERY: a hall cut through by a channel, deep at both ends (tiger sharks)
       C  THE STAR POOL: a vast pool, crossed by a drowned causeway between the jellies; a sunken shrine
       D  the Brood Hollows: nests on the walls, centipedes under the floor
       E  THE MOTHER POOL: the last fight, round the oldest pool

Run:  python3 tools/zone4gen.py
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

# ======================================================================= Level 1: The Starwater Caves
W, H = 104, 66
g = grid(W, H)
# A: down from the island's tunnel into the Drip Chamber
stroke(g, [(7, 0), (8, 5), (12, 9)], 2.0, '.')
blob(g, 14, 12, 9, 6, '.', ph=0.4)
blob(g, 18, 14.5, 3.2, 2.0, '-', over='.'); blob(g, 18, 14.5, 4.2, 2.8, '_', over='.')
# B: the Wading Gallery, a channel across it, deep at its ends
stroke(g, [(20, 12), (26, 15), (30, 17)], 2.2, '.')
blob(g, 41, 18, 13, 8.5, '.', ph=1.3)
stroke(g, [(41, 8), (40, 18), (41, 29)], 3.4, '-', over='.#')
blob(g, 41, 10.5, 4.6, 3.2, '~'); blob(g, 41, 26.5, 4.6, 3.2, '~')
stroke(g, [(41, 8), (40, 18), (41, 29)], 4.6, '_', over='.')
# C: the Star Pool: a vast pool, a drowned causeway across it, a sunken shrine of old tiles to the north
stroke(g, [(53, 20), (58, 25), (60, 28)], 2.2, '.')
blob(g, 73, 31, 17, 11.5, '.', ph=2.1)
blob(g, 73, 32, 13.4, 8.6, '_', over='.'); blob(g, 73, 32, 12.4, 7.8, '-'); blob(g, 73, 32.4, 11.2, 6.8, '~')
stroke(g, [(59, 31), (87, 32)], 1.25, '-', over='~')
blob(g, 72.5, 18.5, 7, 3.4, '.', ph=0.7)                                   # a dry alcove over the pool
# D: the Brood Hollows: an infested place, nest built on nest round a great hive
stroke(g, [(86, 38), (89, 44)], 2.6, '.')
blob(g, 88, 51, 13.5, 10, '.', ph=0.9); blob(g, 97.5, 56, 4, 3.4, '.', ph=1.7); blob(g, 77, 58, 5, 3.5, '.', ph=0.2)
# E: the Mother Pool (and the way out, west)
stroke(g, [(78, 54), (63, 54)], 2.0, '.')
blob(g, 48, 52, 14, 9, '.', ph=2.7)
blob(g, 48, 53, 9.6, 5.6, '_', over='.'); blob(g, 48, 53, 8.6, 4.8, '-'); blob(g, 48, 53.2, 7.2, 3.8, '~')
stroke(g, [(35, 56), (29, 60), (26, 62)], 2.0, '.')
spawn = {'x': 8.5, 'y': 3.5}
props = [
    P('crystals', 6, 10), P('crystals', 21.6, 8), P('growth', 9, 16.4), P('crystals', 23, 16.2),
    P('crystals', 30, 12.6), P('crystals', 51, 13.4), P('growth', 32, 24), P('crystals', 50.6, 24.4), P('cocoon', 30.6, 22.6),
    P('crystals', 58, 22), P('crystals', 88, 26), P('crystals', 59, 39), P('crystals', 87, 39), P('growth', 62, 22.6), P('growth', 85, 22.4),
    P('crystals', 68, 17.4), P('crystals', 77.4, 17.6), P('growth', 72.5, 17.2),
    P('growth', 80, 46), P('growth', 98, 50), P('cocoon', 84, 45.6), P('cocoon', 95, 47.4), P('crystals', 99.5, 57.4), P('growth', 87, 58),
    P('growth', 92, 44.6), P('growth', 78, 54), P('cocoon', 80, 57.4), P('cocoon', 97, 54.6), P('cocoon', 90.5, 59.6), P('growth', 97.4, 58.4), P('cocoon', 76, 50),
    P('crystals', 36, 47), P('crystals', 60, 47), P('crystals', 36, 59), P('crystals', 60, 59), P('growth', 48, 44.6), P('cocoon', 40, 45), P('cocoon', 56, 45.2),
    P('gate', 8.5, 2.6), P('gate', 26.5, 62.6),
]
nests = [(9, 16.4), (32, 24), (62, 22.6), (85, 22.4), (80, 46), (98, 50), (87, 58), (48, 44.6), (89, 51), (92, 44.6), (78, 54), (97.4, 58.4), (83, 56), (95, 53)]
enemies = [
    E('mite', 13, 11), E('mite', 15, 12.4), E('nest', 9.4, 16.6),
    E('kanapi', 26, 15),
    E('lionsmane', 70, 33), E('mite', 64, 22), E('mite', 82, 24),
    E('kanapi', 88, 43), E('broodhive', 89, 51.6), E('nest', 80.4, 46.4), E('nest', 97.6, 50.4), E('nest', 92.4, 45), E('nest', 78.4, 54.4), E('nest', 83, 56.6), E('nest', 95.4, 55.2),
    E('mite', 86, 50), E('mite', 92, 52), E('mite', 84, 48), E('kanapi', 89, 57),
    E('tshark', 41, 10.6), E('kanapi', 70, 54),
]
arenas = [
    dict(title='THE WADING GALLERY', sub='Wade, or go back', rect=[28, 10, 54, 27],
         seals=[[27.4, 15, 28.4, 18.9], [53.6, 18, 54.6, 22.9]],
         waves=[[E('tshark', 41, 11), E('tshark', 41, 26), E('mite', 33, 15), E('mite', 34, 20), E('mite', 48, 18), E('kanapi', 47, 14, enter='burst')],
                [E('kanapi', 34, 22, enter='burst'), E('kanapi', 48, 22, enter='burst'), E('nest', 50, 12), E('mite', 33, 12), E('mite', 49, 25)]]),
    dict(title='THE STAR POOL', sub='Something vast drifts in the light', rect=[56, 19, 90, 43],
         seals=[[58.6, 24, 59.4, 28.9], [85.1, 37.6, 88.9, 38.4]],
         waves=[[E('lionsmane', 68, 33), E('mite', 60, 31), E('mite', 86, 31), E('mite', 73, 22), E('tshark', 80, 31)],
                [E('lionsmane', 79, 33), E('kanapi', 63, 26, enter='burst'), E('kanapi', 84, 28, enter='burst'), E('nest', 73, 40), E('mite', 61, 36), E('mite', 85, 36)]]),
    dict(title='THE MOTHER POOL', sub='The oldest water', rect=[34, 43, 63, 62], final=1,
         seals=[[62.6, 52, 63.4, 55.9], [34.1, 56.6, 36.9, 57.4]],
         waves=[[E('lionsmane', 45, 53), E('tshark', 52, 53), E('mite', 38, 47), E('mite', 58, 47)],
                [E('kanapi', 40, 50, enter='burst'), E('kanapi', 56, 56, enter='burst'), E('nest', 37, 54), E('nest', 59, 51), E('mite', 44, 47), E('mite', 52, 59)],
                [E('lionsmane', 42, 53), E('lionsmane', 54, 53), E('tshark', 48, 53), E('kanapi', 48, 46, enter='burst')]]),
]
# every pool can be waded (no depth to stop you)
g = [['-' if ch == '~' else ch for ch in row] for row in g]
for y in range(H):
    for x in range(W):
        if (x < 1 or x > W - 3 or y > H - 2 or (y < 1 and not 4 <= x <= 10)) and g[y][x] != '#': g[y][x] = '#'
OUT['grotto'] = dict(title='THE STARWATER CAVES', sub='Where the glow begins', zone=4, level=1, hpMul=1.85, ruins='glowcave', bg='abyss', cliff=60, wallFace=96, ivy=0, amb='ruins_halls', indoor=0,
                     map=[''.join(r) for r in g], spawn=spawn, props=props, enemies=enemies, arenas=arenas, nests=nests,
                     gates=[dict(x=8.5, y=2.8, to='sanctum'), dict(x=26.5, y=62.8, to='sanctum')])

# ======================================================================= write
def js_obj(d): return json.dumps(d, ensure_ascii=False, separators=(',', ':'))
lines = ['// Zone 4: the Glowing Deep. Generated by tools/zone4gen.py (see its notes on the level design). Do not',
         '// edit by hand: change the generator and run it again.',
         '//   1. The Starwater Caves: obsidian caves under the island chain, pools of glowing water, the brood.',
         '(function () {', '  const D = Level.DEFS;']
for k, v in OUT.items(): lines.append(f'  D.{k} = {js_obj(v)};')
lines.append('  Level.ZONES[3] = { name: "THE GLOWING DEEP", lon: 6.1, lat: 0.25, levels: ["grotto"] };')
lines.append('})();')
open(os.path.join(ROOT, 'js', 'zone4.js'), 'w').write('\n'.join(lines) + '\n')
for k, v in OUT.items():
    print(k, len(v['map'][0]), 'x', len(v['map']))
    for row in v['map']: print(row)
