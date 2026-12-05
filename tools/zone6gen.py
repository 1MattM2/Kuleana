"""
Kuleana, Section 6 (the abyss under the village): the level maps. Writes js/zone6.js. js/abyss.js paints them.

Legend: # black rock (walls)   . flagstones   c glyph stones (carved, glowing)   b bone and ash   g moss
        (space) a chasm, falling away into the dark   S steps

  1. THE LABYRINTH BELOW: where the village fell. A maze of the old ones' corridors in the dark (three layouts:
     the maze is different each time you go down; the chambers stay where they are). The people huddle by a
     fire in the Landing; scouts go ahead and what they find shows on the fogged map. Things that look like
     your friends wait in dead ends. Something wearing your face runs on ahead.
       A  the Landing (the people's fire)       B  THE HALL OF ECHOES (the mimics)
       C  the chamber of the trickster (Māui shows himself)    D  THE BONE PITS
       E  THE MIRROR (the golem with your strength; the way on)
  2. THE ARENA OF THE GODS: an antechamber where an old man waits (the trap), then a great round floor ringed
     in glyphs with a nook in its wall where the people shelter by a fire; waves; a rift; the seal north.
  3. THE GREAT HALL: up a gulch of moss (the hog man, the green lady) to a shrine (the checkpoint), the great
     hall (the trickster in two forms), the abyssal hall over the chasm, and Kū's chamber.

Run:  python3 tools/zone6gen.py
"""
import json, math, os, random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def grid(w, h, ch='#'): return [[ch] * w for _ in range(h)]
def blob(g, cx, cy, rx, ry, ch, over=None, ph=0.0):
    for y in range(max(0, int(cy - ry - 3)), min(len(g), int(cy + ry + 4))):
        for x in range(max(0, int(cx - rx - 3)), min(len(g[0]), int(cx + rx + 4))):
            a = math.atan2(y + .5 - cy, x + .5 - cx); k = 1 + 0.08 * math.sin(3 * a + ph) + 0.05 * math.sin(5 * a + ph * 2)
            if math.hypot((x + .5 - cx) / rx, (y + .5 - cy) / ry) / k <= 1 and (over is None or g[y][x] in over): g[y][x] = ch
def rect(g, x0, y0, x1, y1, ch, over=None):
    for y in range(max(0, y0), min(len(g), y1 + 1)):
        for x in range(max(0, x0), min(len(g[0]), x1 + 1)):
            if over is None or g[y][x] in over: g[y][x] = ch
def segd(px, py, a, b):
    (x1, y1), (x2, y2) = a, b; dx, dy = x2 - x1, y2 - y1; l = dx * dx + dy * dy or 1
    t = max(0, min(1, ((px - x1) * dx + (py - y1) * dy) / l)); return math.hypot(x1 + dx * t - px, y1 + dy * t - py)
def stroke(g, pts, w, ch, over=None):
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    for y in range(max(0, int(min(ys) - w - 2)), min(len(g), int(max(ys) + w + 3))):
        for x in range(max(0, int(min(xs) - w - 2)), min(len(g[0]), int(max(xs) + w + 3))):
            if min(segd(x + .5, y + .5, pts[i], pts[i + 1]) for i in range(len(pts) - 1)) < w and (over is None or g[y][x] in over): g[y][x] = ch
E = lambda e, x, y, **k: dict(e=e, x=x, y=y, **k)
P = lambda k, x, y, **kw: dict(k=k, x=round(x, 1), y=round(y, 1), **kw)
OUT = {}

# ======================================================================= Level 1: The Labyrinth Below
W, H = 100, 70
CW, CH_ = 24, 17                                          # maze cells (each 4 tiles, a corridor 2 wide)
ROOMS = [(2, 2, 17, 13), (40, 10, 55, 21), (70, 4, 85, 15), (20, 44, 35, 55), (74, 48, 95, 65)]
def maze(seed):
    random.seed(seed); g = grid(W, H)
    cell = lambda i, j: (2 + i * 4, 2 + j * 4)
    seen = {(0, 0)}; stack = [(0, 0)]; links = []
    while stack:
        c = stack[-1]; nb = [(c[0] + dx, c[1] + dy) for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)] if 0 <= c[0] + dx < CW and 0 <= c[1] + dy < CH_ and (c[0] + dx, c[1] + dy) not in seen]
        if not nb: stack.pop(); continue
        n = random.choice(nb); seen.add(n); links.append((c, n)); stack.append(n)
    # a few loops, so it isn't a tree (you can be cut off and go round)
    for _ in range(40):
        i, j = random.randrange(CW - 1), random.randrange(CH_ - 1); d = random.choice([(1, 0), (0, 1)]); links.append(((i, j), (i + d[0], j + d[1])))
    for i in range(CW):
        for j in range(CH_):
            x, y = cell(i, j); rect(g, x, y, x + 1, y + 1, '.')
    for a, b in links:
        (x0, y0), (x1, y1) = cell(*a), cell(*b); rect(g, min(x0, x1), min(y0, y1), max(x0, x1) + 1, max(y0, y1) + 1, '.')
    for (x0, y0, x1, y1) in ROOMS: rect(g, x0, y0, x1, y1, '.')
    # glyph stones here and there in the corridors, bone drifted in the dead ends
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            if g[y][x] != '.': continue
            open_ = sum(g[y + dy][x + dx] != '#' for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1)])
            if open_ <= 2 and random.random() < 0.08: g[y][x] = 'b'
            elif random.random() < 0.025: g[y][x] = 'c'
    # the chambers' floors: glyph rings, a chasm in the bone pits, the mirror's floor all glyph
    blob(g, 47.5, 15.5, 5, 3.5, 'c', over='.'); blob(g, 77.5, 9.5, 4, 3, 'c', over='.')
    blob(g, 27.5, 49.5, 4.5, 3, ' ', ph=0.4); blob(g, 84.5, 56.5, 7, 5, 'c', over='.', ph=1.1)
    for x in range(92, 97): g[66][x] = '.'; g[67][x] = '.'
    g[68][94] = '.'; g[68][95] = '.'
    return [''.join(r) for r in g]
layouts = [maze(61), maze(62), maze(63)]
props = [P('gate', 94.5, 68.4), P('abrazier', 9, 7), P('abones', 13, 11), P('abones', 4, 12)]
for (x0, y0, x1, y1) in ROOMS:
    for (x, y) in [(x0 + 1, y0 + 1.2), (x1, y0 + 1.2), (x0 + 1, y1 + 0.6), (x1, y1 + 0.6)]: props.append(P('alamp', x + 0.5, y))
props += [P('aidol', 77.5, 6.5), P('apillar', 42, 12), P('apillar', 53, 12), P('apillar', 42, 19.5), P('apillar', 53, 19.5),
          P('apillar', 77, 50), P('apillar', 92, 50), P('apillar', 77, 63), P('apillar', 92, 63)]
random.seed(64)
for _ in range(26): props.append(P('alamp', 2.5 + 4 * random.randrange(CW), 2.6 + 4 * random.randrange(CH_)))
enemies = [E('wallspider', 30, 6), E('aikanaka', 22, 18), E('voidstalker', 62, 30), E('wallspider', 46, 34), E('aikanaka', 58, 42), E('mimic', 34, 30, tribe=73),
           E('mimic', 66, 22, tribe=72), E('wallspider', 86, 30), E('voidstalker', 14, 30), E('aikanaka', 50, 58), E('mimic', 10, 50, tribe=71), E('wallspider', 66, 50),
           E('voidstalker', 40, 64)]
arenas = [
    dict(title='THE HALL OF ECHOES', sub='Not everyone here is who they look like', rect=[40, 10, 55, 21],
         seals=[[39.4, 12, 40.4, 20], [55.6, 12, 56.4, 20], [41, 9.4, 55, 10.4], [41, 21.6, 55, 22.4]],
         waves=[[E('mimic', 44, 13, tribe=74), E('mimic', 51, 18, tribe=75), E('wallspider', 47, 15)],
                [E('aikanaka', 44, 18), E('aikanaka', 51, 13), E('voidstalker', 47, 16)]]),
    dict(title='THE BONE PITS', sub='Something has been eating down here a long time', rect=[20, 44, 35, 55],
         seals=[[19.4, 45, 20.4, 55], [35.6, 45, 36.4, 55], [21, 43.4, 35, 44.4], [21, 55.6, 35, 56.4]],
         waves=[[E('wallspider', 23, 46), E('wallspider', 32, 53), E('aikanaka', 23, 53)],
                [E('voidstalker', 32, 46), E('aikanaka', 32, 53), E('aikanaka', 23, 46), E('mimic', 27, 54, tribe=76)]]),
    dict(title='THE MIRROR', sub='It has your face, and your strength', rect=[74, 48, 95, 65], final=1, unlocks='arena', zoneDone='THROUGH THE LABYRINTH', zoneSub='The way down goes on',
         seals=[[73.4, 49, 74.4, 65], [75, 47.4, 95, 48.4]], mirror=1, waves=[[E('mirrorgolem', 84.5, 56, enter='rise')]]),
]
OUT['labyrinth'] = dict(title='THE LABYRINTH BELOW', sub='Where the village fell', zone=6, level=1, hpMul=2.5, ruins='abyss', bg='abyss', cliff=60, wallFace=56, ivy=0, amb='ruins_halls', indoor=1, dark=1, fog=1, abyss=1,
                        map=layouts[0], layouts=layouts, spawn={'x': 6.5, 'y': 6.5}, props=props, enemies=enemies, arenas=arenas, gates=[{'x': 94.5, 'y': 68.6, 'to': 'arena'}])

# ======================================================================= Level 2: The Arena of the Gods
W, H = 80, 74
g = grid(W, H)
stroke(g, [(40, 72), (40, 60)], 2.2, '.')                                 # the way in from the labyrinth
blob(g, 40, 54, 9, 5.5, '.', ph=0.3); blob(g, 40, 54, 4, 2.5, 'c', over='.')   # the antechamber (the old man)
stroke(g, [(40, 49), (40, 43)], 2.6, '.')
blob(g, 40, 27, 26, 17, '.', ph=0.8)                                      # the arena floor
for k in range(64):
    a = k / 64 * math.tau; x, y = 40 + math.cos(a) * 20, 27 + math.sin(a) * 13
    if 0 <= int(y) < H and 0 <= int(x) < W and g[int(y)][int(x)] == '.': g[int(y)][int(x)] = 'c'
blob(g, 40, 27, 4, 2.6, 'c', over='.')
rect(g, 6, 20, 14, 33, '.'); blob(g, 10, 26.5, 5, 6, '.', ph=1.3); rect(g, 13, 24, 15, 29, '.')   # the nook (the people)
stroke(g, [(40, 11), (40, 3)], 2.6, '.'); rect(g, 37, 1, 43, 3, '.')        # north, behind the seal
for cx, cy in [(22, 16), (58, 16), (22, 38), (58, 38)]: blob(g, cx, cy, 2.2, 1.6, ' ', ph=cx)   # pits in the floor
props = [P('gate', 40.5, 72.6), P('gate', 40.5, 2), P('aseal', 40.5, 11.4), P('abrazier', 9, 24), P('abones', 30, 40), P('abones', 52, 14),
         P('alamp', 33, 50), P('alamp', 48, 50), P('alamp', 36, 45), P('alamp', 45, 45), P('alamp', 7, 21), P('alamp', 7, 33)]
for k in range(10):
    a = k / 10 * math.tau + 0.3; props.append(P('apillar', 40 + math.cos(a) * 24, 27.5 + math.sin(a) * 15.5))
enemies = []
WAVES = [
    [E('aikanaka', 30, 20), E('aikanaka', 50, 20), E('wallspider', 40, 34), E('gargoyle', 40, 18, enter='descend')],
    [E('aqrab', 28, 27), E('aqrab', 52, 27), E('moai', 40, 20), E('voidstalker', 40, 34)],
    [E('magmagecko', 30, 22), E('magmagecko', 50, 22), E('gila', 40, 33), E('gargoyle', 32, 34, enter='descend'), E('gargoyle', 48, 34, enter='descend')],
    [E('hogman', 32, 22), E('greenlady', 48, 32), E('aikanaka', 40, 20), E('wallspider', 30, 34), E('wallspider', 50, 34)],
    [E('amalgam', 40, 24, enter='rift')],
]
arenas = [dict(title='THE ARENA OF THE GODS', sub='Fight, with whatever you have left', rect=[14, 10, 66, 44], final=1, unlocks='hall', cine='arena', zoneDone='THE ARENA FALLS SILENT', zoneSub='The seal waits for the hammer',
               seals=[[36, 44.6, 45, 45.4]], waves=WAVES, godArena=1)]
OUT['arena'] = dict(title='THE ARENA OF THE GODS', sub='Where the trickster plays', zone=6, level=2, hpMul=2.6, ruins='abyss', bg='abyss', cliff=60, wallFace=64, ivy=0, amb='ruins_halls', indoor=1, abyss=1,
                    map=[''.join(r) for r in g], spawn={'x': 40.5, 'y': 70.5}, props=props, enemies=enemies, arenas=arenas, nook=[10, 26.5],
                    gates=[{'x': 40.5, 'y': 72.8, 'to': 'labyrinth'}, {'x': 40.5, 'y': 2.2, 'to': 'hall', 'sealed': 1}])

# ======================================================================= Level 3: The Great Hall
W, H = 64, 142
g = grid(W, H)
# the gulch: moss and seeping water, winding up from the gate
stroke(g, [(32, 140), (28, 128), (36, 118), (26, 108), (32, 100)], 3.4, '.')
for y in range(100, 141):
    for x in range(W):
        if g[y][x] == '.' and math.sin(x * 0.4 + y * 0.25) + random.random() * 0.8 > 0.6: g[y][x] = 'g'
for cx, cy in [(22, 124), (42, 112), (20, 104)]: blob(g, cx, cy, 5, 3.4, 'g', ph=cx)
# the shrine (checkpoint)
blob(g, 32, 96, 6, 4, 'c', ph=0.2)
stroke(g, [(32, 93), (32, 90)], 2.4, '.')
# THE GREAT HALL: a long hall of pillars
rect(g, 14, 66, 50, 89, '.'); blob(g, 32, 78, 8, 5, 'c', over='.')
# the abyssal hall: a causeway over the chasm, north
rect(g, 8, 22, 56, 65, ' '); stroke(g, [(32, 66), (31, 52), (33, 38), (32, 26)], 2.0, '.')
for y in [56, 44, 32]: rect(g, 27, y, 37, y + 2, 'c')
# Kū's chamber
blob(g, 32, 13, 24, 11, '.', ph=0.9); blob(g, 32, 12, 9, 5, 'c', over='.', ph=0.4)
for cx in [14, 50]: blob(g, cx, 10, 3, 2, ' ', ph=cx)
props = [P('gate', 32.5, 140.6), P('aidol', 32, 94), P('alamp', 27, 97), P('alamp', 37, 97)]
for x in range(18, 50, 8):
    props += [P('apillar', x, 70), P('apillar', x, 87)]
props += [P('alamp', 15, 67.5), P('alamp', 49, 67.5), P('alamp', 15, 88.6), P('alamp', 49, 88.6)]
for y in [58, 46, 34]: props += [P('alamp', 27.5, y + 0.4), P('alamp', 36.5, y + 0.4)]
props += [P('aidol', 14, 15), P('aidol', 50, 15), P('apillar', 20, 6), P('apillar', 44, 6), P('apillar', 10, 18), P('apillar', 54, 18)]
enemies = [E('hogman', 30, 130), E('greenlady', 24, 122), E('hogman', 38, 116), E('greenlady', 28, 108), E('aikanaka', 34, 104), E('voidstalker', 32, 60), E('wallspider', 33, 40)]
arenas = [
    dict(title='THE GULCH', sub='Something walks in the moss', rect=[18, 102, 46, 126],
         seals=[[26, 126.6, 38, 127.4], [27, 101.4, 37, 102.4]],
         waves=[[E('greenlady', 24, 110), E('greenlady', 40, 118), E('hogman', 32, 114)], [E('hogman', 26, 120), E('hogman', 38, 108), E('aikanaka', 32, 114)]]),
    dict(title='THE GREAT HALL', sub='The trickster, in his own skin', rect=[14, 66, 50, 89], checkpoint=[32, 96], cine='demigod',
         seals=[[28, 89.6, 36, 90.4], [28, 65.4, 36, 66.4]], waves=[[E('demigod', 32, 74)]]),
    dict(title='THE ABYSS ITSELF', sub='Kū', rect=[8, 2, 56, 24], final=1, unlocks='ending', cine='ku', checkpoint=[32, 30],
         seals=[[28, 24.6, 36, 25.4]], waves=[[E('ku', 32, 10)]]),
]
OUT['hall'] = dict(title='THE GREAT HALL', sub='At the bottom of everything', zone=6, level=3, hpMul=2.7, ruins='abyss', bg='abyss', cliff=60, wallFace=72, ivy=0, amb='ruins_halls', indoor=1, abyss=1,
                   map=[''.join(r) for r in g], spawn={'x': 32.5, 'y': 138.5}, props=props, enemies=enemies, arenas=arenas, gates=[{'x': 32.5, 'y': 140.8, 'to': 'arena'}])

js = ['// Section 6, the abyss. Generated by tools/zone6gen.py (see its notes on the level design). Do not edit by',
      '// hand: change the generator and run it again.',
      '(function () {', '  const D = Level.DEFS;']
for k, v in OUT.items(): js.append('  D.%s = %s;' % (k, json.dumps(v, ensure_ascii=False, separators=(',', ':'))))
js += ['  Level.ZONES[5] = { name: "THE ABYSS", lon: 0, lat: 0, levels: ["labyrinth", "arena", "hall"] };', '})();']
open(os.path.join(ROOT, 'js', 'zone6.js'), 'w').write('\n'.join(js) + '\n')
for k, v in OUT.items():
    print(k, len(v['map'][0]), 'x', len(v['map']))
    if '--show' in os.sys.argv: print('\n'.join(v['map']))
