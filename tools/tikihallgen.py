"""
Kuleana, the third secret level: THE HALL OF TIKIS (where the third star fell, through the roof of a temple
older than the heiau, hidden in the ruins). Writes js/tikihall.js. Painted as the inner temple (ruins='temple').

Legend: # temple masonry   f flagstones   g the old orange stone   (space) a drop   S stairs

  A  the Stair down (the gate)
  B  THE HALL OF TURNING IMAGES: rows of kiʻi on plinths; the clockwork wakes inside them, the giant snails creep
  C  the Star-Wound: where the star came through the roof; the light changes what it touches (mutated
     clockwork and snails, glittering with the sky)
  D  THE ECLIPSE: a round hall under a broken dome, where the herald of the half sun and half moon waits
  E  the Long Gallery: a corridor of masks on the walls, and one that isn't on the wall (it moves when you
     look away)
  F  THE MOUTHS (the Abomination): the deepest hall, where the star's light pooled; two celestial shards
A timed run, like the other two: shells along the way for seconds, and the anomaly at the end.

Run:  python3 tools/tikihallgen.py
"""
import json, math, os, random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
random.seed(91)
def grid(w, h, ch='#'): return [[ch] * w for _ in range(h)]
def fill(g, x0, y0, x1, y1, ch, over=None):
    for y in range(max(0, y0), min(len(g), y1 + 1)):
        for x in range(max(0, x0), min(len(g[0]), x1 + 1)):
            if over is None or g[y][x] in over: g[y][x] = ch
def blob(g, cx, cy, rx, ry, ch, over=None):
    for y in range(len(g)):
        for x in range(len(g[0])):
            if math.hypot((x + .5 - cx) / rx, (y + .5 - cy) / ry) <= 1 and (over is None or g[y][x] in over): g[y][x] = ch
E = lambda e, x, y, **k: dict(e=e, x=x, y=y, **k)
P = lambda k, x, y, **kw: dict(k=k, x=round(x, 1), y=round(y, 1), **kw)

W, H = 92, 84
g = grid(W, H)
room = lambda x0, y0, x1, y1, ch='f': fill(g, x0, y0, x1, y1, ch)
# A: the stair down
room(4, 4, 16, 12); fill(g, 9, 1, 11, 3, 'S'); room(8, 5, 12, 11, 'g')
room(16, 7, 22, 9)
# B: the Hall of Turning Images
room(22, 3, 56, 20); room(24, 9, 54, 14, 'g')
# B -> C
room(52, 20, 58, 30); room(54, 20, 56, 30, 'g')
# C: the Star-Wound, a broken round floor, a drop where the star went through
room(44, 30, 76, 46); blob(g, 60, 38, 6, 4, ' '); blob(g, 60, 38, 9, 6, 'g', over='f')
# C -> D
room(26, 36, 44, 40)
# D: THE ECLIPSE, a round hall
blob(g, 18, 46, 13, 10, 'f'); blob(g, 18, 46, 7, 5, 'g')
# D -> E
room(14, 56, 18, 62)
# E: the Long Gallery, east along the south
room(14, 62, 70, 66); room(14, 63, 70, 65, 'g')
# E -> F
room(70, 58, 76, 70)
# F: THE MOUTHS
room(62, 70, 90, 82); blob(g, 76, 76, 9, 4.5, 'g', over='f')
fill(g, 64, 72, 65, 80, ' '); fill(g, 87, 72, 88, 80, ' ')
spawn = {'x': 10.5, 'y': 5.4}
def wall_foot(x, y):
    yy = int(y)
    while yy > 0 and g[yy][int(x)] != '#': yy -= 1
    return yy + 1
WT = lambda x, y: P('walltorch', x + 0.5, wall_foot(x, y) + 0.05)
props = [P('gate', 10.5, 4.4), P('gate', 76, 82.2), P('bigtorch', 6, 6), P('bigtorch', 15, 6), P('ttotem', 6, 11.4), P('ttotem', 15, 11.4)]
# B: two rows of kiʻi on their plinths (some of them are clockwork), great torches
props += [P('ttotem', x, 5.4) for x in range(26, 54, 4)] + [P('ttotem', x, 19.2) for x in range(28, 54, 6)]
props += [P('bigtorch', 23.5, 4.5), P('bigtorch', 55, 4.5), P('bigtorch', 23.5, 19), P('bigtorch', 55, 19), P('taltar', 39, 8.4), P('candles', 35, 8.8), P('candles', 43, 8.8)]
# C: rubble from the roof, the star's light
props += [P('truin', 48, 33), P('truin', 72, 43), P('tpillar', 50, 44), P('remains', 66, 33), WT(50, 30), WT(70, 30)]
# D: pillars round the eclipse, the herald's dais
props += [P('tcolumn', 18 + math.cos(a) * 11, 46 + math.sin(a) * 8) for a in [k * math.tau / 8 + 0.4 for k in range(8)]] + [P('anuu', 18, 37.6)]
# E: the gallery of masks (lele stands and totems along it)
props += [P('lele', x, 62.4) for x in range(20, 68, 8)] + [WT(x, 62) for x in range(24, 68, 12)]
# F
props += [P('bigtorch', 64, 71), P('bigtorch', 89, 71), P('bigtorch', 64, 81), P('bigtorch', 89, 81), P('taltar', 76, 72.4), P('candles', 70, 73), P('candles', 82, 73)]
carv = [dict(k='relief', x=30, y=3, w=4), dict(k='relief', x=44, y=3, w=4), dict(k='niche', x=24, y=3, w=2), dict(k='niche', x=53, y=3, w=2),
        dict(k='relief', x=20, y=62, w=3), dict(k='relief', x=40, y=62, w=3), dict(k='relief', x=60, y=62, w=3), dict(k='relief', x=70, y=70, w=5), dict(k='relief', x=80, y=70, w=5)]
enemies = [E('sentinel', 30, 5.6), E('kahuli', 46, 16), E('astrasentinel', 50, 34), E('astrakahuli', 70, 40), E('masked', 34, 64), E('masked', 58, 64)]
arenas = [
    dict(title='THE HALL OF TURNING IMAGES', sub='The kiʻi are not all stone', rect=[22, 3, 56, 20],
         seals=[[21.4, 7, 22.4, 9.9], [52, 20.6, 58.9, 21.4]],
         waves=[[E('sentinel', 30, 10), E('sentinel', 48, 10), E('kahuli', 39, 16)],
                [E('sentinel', 26, 16), E('sentinel', 52, 16), E('kahuli', 34, 8), E('kahuli', 44, 8)]]),
    dict(title='THE STAR-WOUND', sub='The light has changed them', rect=[44, 30, 76, 46],
         seals=[[52, 29.4, 58.9, 30.4], [43.4, 36, 44.4, 40.9]],
         waves=[[E('astrasentinel', 50, 34), E('astrasentinel', 70, 42), E('astrakahuli', 50, 42)],
                [E('astrakahuli', 70, 34), E('astrasentinel', 48, 38), E('astrasentinel', 72, 38), E('umbra', 60, 32, enter='descend')]]),
    dict(title='THE ECLIPSE', sub='Half the sun, half the moon', rect=[5, 36, 31, 56],
         seals=[[31.6, 36, 32.4, 40.9], [14, 56.6, 18.9, 57.4]],
         waves=[[E('umbra', 18, 42, enter='descend'), E('astrasentinel', 10, 48), E('astrasentinel', 26, 48)], [E('umbra', 12, 44, enter='descend'), E('umbra', 24, 44, enter='descend')]]),
    dict(title='THE MOUTHS', sub='The anomaly', rect=[62, 70, 90, 82], final=1, secret=1, shards=2, zoneDone='THE ANOMALY IS STILLED',
         seals=[[70, 69.4, 76.9, 70.4]], waves=[[E('abomination', 76, 75, enter='rise')]]),
]
shells = [(14, 10), (34, 6), (48, 18), (56, 26), (60, 44), (36, 38), (10, 46), (16, 60), (30, 64), (50, 65), (66, 64), (73, 66)]
OUT = dict(title='THE HALL OF TIKIS', sub='Where the third star fell', zone=3, level=4, hpMul=2.8, ruins='temple', bg='abyss', cliff=60, wallFace=64, ivy=0, amb='ruins_heart', indoor=0,
           secret=dict(time=480, anomaly=[76, 76], start=[10.5, 5.4], shellSec=2),
           map=[''.join(r) for r in g], spawn=spawn, props=props, enemies=enemies, arenas=arenas, carvings=carv, runShells=[list(s) for s in shells],
           sun={'x': 18.5, 'y': 46.5}, sunTiles=[[18, 46]],
           gates=[dict(x=10.5, y=4.6, to='sanctum'), dict(x=76, y=82.4, to='sanctum')])
js = ['// The third secret level, the Hall of Tikis. Generated by tools/tikihallgen.py (see its notes). Do not edit by hand.',
      '(function () {', '  Level.DEFS.tikihall = ' + json.dumps(OUT, ensure_ascii=False, separators=(',', ':')) + ';',
      '  Level.SECRETS = Object.assign(Level.SECRETS || {}, { tikihall: 2 });', '})();']
open(os.path.join(ROOT, 'js', 'tikihall.js'), 'w').write('\n'.join(js) + '\n')
print('tikihall', W, 'x', H)
if '--show' in os.sys.argv: print('\n'.join(OUT['map']))
