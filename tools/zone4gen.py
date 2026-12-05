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
# the way out: THE INFESTED THROAT, a passage walled with the brood's pods (break a way through)
stroke(g, [(35, 56.5), (28, 58.5), (20, 59.5), (13, 61), (11, 64), (11, 66)], 2.9, '.')
spawn = {'x': 8.5, 'y': 3.5}
props = [
    P('crystals', 6, 10), P('crystals', 21.6, 8), P('growth', 9, 16.4), P('crystals', 23, 16.2),
    P('crystals', 30, 12.6), P('crystals', 51, 13.4), P('growth', 32, 24), P('crystals', 50.6, 24.4), P('cocoon', 30.6, 22.6),
    P('crystals', 58, 22), P('crystals', 88, 26), P('crystals', 59, 39), P('crystals', 87, 39), P('growth', 62, 22.6), P('growth', 85, 22.4),
    P('crystals', 68, 17.4), P('crystals', 77.4, 17.6), P('growth', 72.5, 17.2),
    P('growth', 80, 46), P('growth', 98, 50), P('cocoon', 84, 45.6), P('cocoon', 95, 47.4), P('crystals', 99.5, 57.4), P('growth', 87, 58),
    P('growth', 92, 44.6), P('growth', 78, 54), P('cocoon', 80, 57.4), P('cocoon', 97, 54.6), P('cocoon', 90.5, 59.6), P('growth', 97.4, 58.4), P('cocoon', 76, 50),
    P('crystals', 36, 47), P('crystals', 60, 47), P('crystals', 36, 59), P('crystals', 60, 59), P('growth', 48, 44.6), P('cocoon', 40, 45), P('cocoon', 56, 45.2),
    P('gate', 8.5, 2.6), P('gate', 11, 64.4),
    P('growth', 25, 57.4), P('growth', 18, 61.6), P('cocoon', 22, 56.8), P('cocoon', 15, 63), P('growth', 29, 60.6),
]
nests = [(24, 58.6), (18, 60.4), (14, 62.6), (9, 16.4), (32, 24), (62, 22.6), (85, 22.4), (80, 46), (98, 50), (87, 58), (48, 44.6), (89, 51), (92, 44.6), (78, 54), (97.4, 58.4), (83, 56), (95, 53)]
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
    dict(title='THE MOTHER POOL', sub='The oldest water', rect=[34, 43, 63, 62], final=1, unlocks='basin', reward='chain',
         seals=[[62.6, 52, 63.4, 55.9], [33.4, 54.4, 34.4, 58.9]],
         waves=[[E('lionsmane', 45, 53), E('tshark', 52, 53), E('mite', 38, 47), E('mite', 58, 47)],
                [E('kanapi', 40, 50, enter='burst'), E('kanapi', 56, 56, enter='burst'), E('nest', 37, 54), E('nest', 59, 51), E('mite', 44, 47), E('mite', 52, 59)],
                [E('lionsmane', 42, 53), E('lionsmane', 54, 53), E('tshark', 48, 53), E('kanapi', 48, 46, enter='burst')]]),
]
# every pool can be waded (no depth to stop you)
g = [['-' if ch == '~' else ch for ch in row] for row in g]
for y in range(H):
    for x in range(W):
        if (x < 1 or x > W - 3 or y > H - 2 or (y < 1 and not 4 <= x <= 10)) and g[y][x] != '#': g[y][x] = '#'
# the throat's pods, in staggered rows from wall to wall
# (a band two pods deep across the passage, close enough that nothing gets between them)
pods = []
for i, cx in enumerate((19.0, 20.4, 21.8)):
    cy = 54.0 + (0.45 if i % 2 else 0)
    while cy < 64:
        if any(g[int(cy + dy)][int(cx)] == '.' for dy in (-0.6, 0, 0.6)): pods.append(E('nest', cx, round(cy, 2), block=1))
        cy += 0.85
arenas.append(dict(title='THE INFESTED THROAT', sub='Break a way through', rect=[9, 54, 32, 65], seals=[[32.6, 55, 33.4, 60.9]], waves=[pods]))
OUT['grotto'] = dict(title='THE STARWATER CAVES', sub='Where the glow begins', zone=4, level=1, hpMul=1.85, ruins='glowcave', bg='abyss', cliff=60, wallFace=96, ivy=0, amb='ruins_halls', indoor=0,
                     map=[''.join(r) for r in g], spawn=spawn, props=props, enemies=enemies, arenas=arenas, nests=nests,
                     gates=[dict(x=8.5, y=2.8, to='sanctum'), dict(x=11, y=64.6, to='sanctum')])

# ======================================================================= Level 2: The Geyser Basin
# A hydrothermal basin in the dark under the islands, like Yellowstone's: springs of prismatic water, sinter
# crust, geysers, steam vents, mud pots. The basin breathes: calm, then a rumble, then it erupts (the geysers
# scald, the brood burns red and frenzied, spirit-wisps swell and pour from the vents), then calm again.
#   A  the Steam Terraces: the way down, white sinter terraces and small springs
#   B  THE BOILING FIELD: geysers in a row across a broad field (arena)
#   C  THE PRISMATIC SPRING: the great spring, its rim walkable, thermal sharks in its heart (arena)
#   D  the Mud Hollows: mud pots, and the brood's pods everywhere
#   E  THE MOTHER'S DEN: Kanapī-Nui (the boss)
W, H = 112, 80
g = grid(W, H)
# A
stroke(g, [(9, 0), (10, 6), (14, 10)], 2.4, '.')
blob(g, 16, 13, 10, 6.5, '.', ph=0.3)
for (x, y, rx, ry) in [(12, 15, 2.6, 1.6), (20, 11.5, 2.2, 1.4)]: blob(g, x, y, rx, ry, '_', over='.')
# B: the Boiling Field
stroke(g, [(24, 14), (32, 18)], 3, '.')
blob(g, 46, 20, 16, 9, '.', ph=1.1)
for (x, y) in [(38, 16), (46, 15), (54, 17)]: blob(g, x, y + 7, 2.2, 1.4, '_', over='.')
# C: the Prismatic Spring
stroke(g, [(60, 22), (66, 26)], 3, '.')
blob(g, 80, 33, 17, 12, '.', ph=2.2)
blob(g, 80, 34, 13, 8.6, '_', over='.'); blob(g, 80, 34, 11.5, 7.5, '-'); blob(g, 80, 34.3, 6.5, 4, '~')
# D: the Mud Hollows
stroke(g, [(90, 44), (88, 52)], 3, '.')
blob(g, 84, 58, 13, 8, '.', ph=0.6); blob(g, 70, 60, 7, 5, '.', ph=1.9)
# E: the Mother's Den
stroke(g, [(64, 61), (54, 63)], 3, '.')
blob(g, 38, 62, 17, 12, '.', ph=2.6)
for (x, y, rx, ry) in [(30, 58, 3.2, 2), (47, 67, 3, 1.8)]: blob(g, x, y, rx, ry, '-', over='.'); blob(g, x, y, rx + 1.2, ry + 0.9, '_', over='.')
stroke(g, [(26, 71), (22, 77), (21, 79)], 2.2, '.')
for y in range(H):
    for x in range(W):
        if (x < 1 or x > W - 2 or (y > H - 2 and not 19 <= x <= 23) or (y < 1 and not 7 <= x <= 11)) and g[y][x] != '#': g[y][x] = '#'
spawn = {'x': 9.5, 'y': 2.5}
props = [
    P('gate', 9.5, 1.6), P('gate', 21, 79.2),
    # A: terraces and a vent
    P('terrace', 18, 9.6), P('terrace', 11, 18.4), P('fumarole', 22, 15.6), P('crystals', 7.6, 10),
    # B: the row of geysers, vents between them, a mud pot
    P('geyser', 38, 18.2), P('geyser', 46, 17.4), P('geyser', 54, 18.6), P('fumarole', 42, 25), P('fumarole', 51, 25.4), P('mudpot', 35, 25), P('terrace', 57, 26.4),
    # C: round the spring
    P('fumarole', 68, 28), P('fumarole', 92, 40), P('geyser', 70, 44), P('terrace', 93, 27), P('mudpot', 88, 44.6),
    # D: mud pots among the pods
    P('mudpot', 80, 56), P('mudpot', 88, 62), P('mudpot', 70, 61), P('fumarole', 92, 55), P('growth', 78, 62.4), P('growth', 90, 57),
    P('cocoon', 76, 54.6), P('cocoon', 94, 60.6),
    # E: the den
    P('geyser', 28, 66.4), P('geyser', 50, 56.6), P('fumarole', 34, 54), P('fumarole', 44, 71), P('mudpot', 24, 60), P('crystals', 52, 70),
]
nests = [(78, 62.4), (90, 57), (84, 55), (73, 58.6)]
enemies = [
    E('glowwisp', 15, 12), E('mite', 18, 15), E('mite', 14, 14),
    E('tshark', 82, 34), E('glowwisp', 66, 26),
    E('nest', 78, 62.6), E('nest', 90.4, 57.2), E('nest', 84.4, 55.4), E('nest', 73, 58.8), E('kanapi', 86, 60), E('mite', 82, 58), E('mite', 79, 59), E('glowwisp', 70, 60),
]
arenas = [
    dict(title='THE BOILING FIELD', sub='Mind the geysers', rect=[30, 11, 62, 29], breath=[0, 1, 1],
         seals=[[29.4, 15, 30.4, 20.9], [61.6, 21, 62.4, 26.9]],
         waves=[[E('glowwisp', 40, 14), E('glowwisp', 52, 14), E('mite', 36, 22), E('mite', 56, 22), E('kanapi', 46, 26, enter='burst')],
                [E('glowwisp', 46, 22), E('kanapi', 38, 24, enter='burst'), E('kanapi', 54, 24, enter='burst'), E('mite', 42, 14), E('mite', 50, 14)],
                [E('glowwisp', 40, 22), E('glowwisp', 52, 22), E('kanapi', 46, 14, enter='burst'), E('mite', 36, 18), E('mite', 56, 18), E('mite', 46, 26)]]),
    dict(title='THE PRISMATIC SPRING', sub='Thermal sharks in the hot water', rect=[63, 21, 97, 46], breath=[0, 1, 1],
         seals=[[63.4, 24, 64.4, 28.9], [86.6, 46.6, 91.4, 47.4]],
         waves=[[E('tshark', 78, 34), E('tshark', 84, 33), E('glowwisp', 68, 30), E('glowwisp', 92, 36), E('mite', 74, 44)],
                [E('tshark', 80, 34), E('glowwisp', 70, 40), E('glowwisp', 90, 30), E('kanapi', 68, 36, enter='burst'), E('kanapi', 92, 40, enter='burst'), E('mite', 80, 25)],
                [E('tshark', 76, 33), E('tshark', 86, 35), E('glowwisp', 72, 26), E('kanapi', 90, 42, enter='burst'), E('mite', 68, 40), E('mite', 92, 28)]]),
    dict(title='KANAPĪ-NUI', sub='The mother of the brood', rect=[21, 50, 56, 74], final=1, unlocks='catacombs', reward='armor:niho',
         seals=[[55.6, 60, 56.4, 65.9], [20.1, 74.6, 23.9, 75.4]], waves=[[E('kanapinui', 38, 62, enter='burst')]]),
]
# where she passes beneath the basin outside the fights: the Terraces only show it (a heave, a rumble, calm
# again); the Mud Hollows erupt for a while once you are among the pods
breathZones = [dict(rect=[11, 8, 24, 18], dur=0, title='THE GROUND HEAVES', sub='Something vast moves beneath the basin'),
               dict(rect=[68, 50, 98, 66], dur=40, title='SHE PASSES BENEATH', sub='The hollows begin to boil')]
OUT['basin'] = dict(title='THE GEYSER BASIN', sub='Where the deep breathes', zone=4, level=2, hpMul=1.95, ruins='geyser', geyser=1, breathZones=breathZones, bg='abyss', cliff=60, wallFace=96, ivy=0, amb='ruins_halls', indoor=0,
                    map=[''.join(r) for r in g], spawn=spawn, props=props, enemies=enemies, arenas=arenas, nests=nests,
                    gates=[dict(x=9.5, y=1.8, to='sanctum'), dict(x=21, y=78.4, to='sanctum')])

# ======================================================================= Level 3: The Obsidian Catacombs
# The oldest dead of the islands, laid in the rock under the Glowing Deep: walls built of obsidian skulls,
# black cobbled floors, pools of blood, red fire. Blood things live here.
#   A  the Ossuary Stair: down into the bone-walls; narrow ways (the scarabs pour out of the walls)
#   B  THE HALL OF SKULLS: a pillared hall (arena)
#   C  the Blood Gallery: pools of blood; scarab balls already made
#   D  THE NARROWS: a maze of narrow ways where the revenants slide through the walls (arena)
#   E  THE BLOOD NEST: ʻŌpeʻapeʻa-koko, and Kaʻimi in a cage (the boss)
W, H = 100, 84
g = grid(W, H)
room = lambda x0, y0, x1, y1, ch='.': fill(g, x0, y0, x1, y1, ch)
# A: the stair and the first narrow ways
room(8, 0, 11, 6); room(5, 6, 16, 14); room(16, 9, 30, 11); room(28, 9, 30, 22)
# B: the Hall of Skulls
room(22, 22, 48, 38); room(30, 26, 40, 34, 'g')
for (x, y) in [(25, 25), (45, 25), (25, 35), (45, 35)]: fill(g, x, y, x + 1, y + 1, '#')
# B -> C
room(48, 29, 60, 31)
# C: the Blood Gallery
room(60, 18, 84, 40); room(64, 24, 70, 28, '_'); room(74, 30, 80, 35, '_'); room(66, 33, 68, 36, '_'); room(76, 20, 80, 23, 'g')
# C -> D
room(70, 40, 72, 48)
# D: the Narrows: a maze of ways three wide
for (x0, y0, x1, y1) in [(50, 48, 90, 50), (50, 48, 52, 66), (60, 48, 62, 60), (70, 52, 72, 66), (80, 48, 82, 60), (88, 48, 90, 66), (50, 56, 62, 58), (60, 62, 90, 64), (70, 52, 82, 54)]: room(x0, y0, x1, y1)
# D -> E
room(50, 64, 52, 70); room(40, 68, 52, 70)
# E: the Blood Nest
room(8, 56, 40, 80); room(14, 62, 34, 76, 'g'); room(10, 58, 13, 61, '_'); room(35, 74, 38, 77, '_'); room(18, 64, 21, 66, '_')
for (x, y) in [(13, 60), (33, 60), (13, 74), (33, 74)]: fill(g, x, y, x + 1, y + 1, '#')
room(22, 80, 25, 83)
spawn = {'x': 9.5, 'y': 1.5}
props = [
    P('gate', 9.5, 0.6), P('gate', 23.5, 83.2),
    P('bloodbrazier', 6.5, 8), P('bloodbrazier', 15, 8), P('cbones', 10, 12.6), P('ccrack', 13, 11), P('cvase', 6, 13.4), P('candles', 29, 15),
    P('crubble', 20, 11.6), P('chole', 29, 19), P('cbones', 29, 12.4),
    # B
    P('bloodbrazier', 23.5, 24), P('bloodbrazier', 46.5, 24), P('bloodbrazier', 23.5, 37.6), P('bloodbrazier', 46.5, 37.6),
    P('carch', 35, 23), P('cpillar', 31, 25.4), P('cpillar', 39, 25.4), P('cbrokenpillar', 31, 35.4), P('cpillar', 39, 35.4), P('cslabs', 35, 30), P('cbones', 28, 30), P('ccrack', 42, 31), P('cvase', 47, 27),
    # C
    P('bloodbrazier', 62, 20), P('bloodbrazier', 82.5, 20), P('bloodbrazier', 62, 39), P('bloodbrazier', 82.5, 39),
    P('cspire', 72, 21), P('crubble', 64, 36.6), P('cruin', 82, 26), P('cbricks', 70, 31), P('cbones', 72, 37), P('cdoor', 78, 18.4), P('ccrack', 78, 28),
    # D
    P('candles', 51, 50), P('candles', 89, 50), P('candles', 71, 64), P('cbones', 61, 55), P('crubble', 81, 57), P('chole', 89, 60), P('cbones', 51, 62),
    # E: the nest
    P('bloodbrazier', 10, 57.6), P('bloodbrazier', 38, 57.6), P('bloodbrazier', 10, 79.4), P('bloodbrazier', 38, 79.4),
    P('cage', 24, 60.6, who='tinker'), P('cbones', 18, 70), P('cbones', 30, 68), P('cbones', 26, 76), P('cspire', 9.6, 70), P('cspire', 38.6, 66), P('ccrack', 22, 72), P('chole', 28, 64.6), P('cruin', 36.6, 62),
]
# where the scarabs come out of the walls: just under a wall face, along the narrow ways
walls_at = [(12, 6.4), (20, 9.4), (29, 15), (50, 29.4), (56, 31.6), (70, 44), (55, 48.4), (85, 48.4), (61, 59.6), (71, 56)]
enemies = [E('scarabwall', x, y) for (x, y) in walls_at] + [
    E('revenant', 29, 18), E('aka', 12, 12),
    E('scarabball', 72, 26), E('scarabball', 66, 37), E('aka', 80, 25), E('revenant', 76, 37),
    E('aka', 46, 69),
]
arenas = [
    dict(title='THE HALL OF SKULLS', sub='The dead wake', rect=[22, 22, 48, 38],
         seals=[[28, 21.6, 30.9, 22.4], [48.6, 29, 49.4, 31.9]],
         waves=[[E('revenant', 35, 26), E('aka', 26, 30), E('aka', 44, 30), E('scarab', 30, 36), E('scarab', 31, 36), E('scarab', 32, 36), E('scarab', 38, 36), E('scarab', 39, 36), E('scarab', 40, 36)],
                [E('revenant', 27, 27), E('revenant', 43, 33), E('scarabball', 35, 34), E('aka', 35, 25)]]),
    dict(title='THE NARROWS', sub='The walls are not empty', rect=[50, 48, 90, 66],
         seals=[[70, 47.6, 72.9, 48.4], [50, 66.6, 52.9, 67.4]],
         waves=[[E('revenant', 61, 49), E('revenant', 81, 63), E('scarab', 51, 57), E('scarab', 52, 57), E('scarab', 51, 58), E('scarab', 89, 55), E('scarab', 88, 56), E('scarab', 89, 57)],
                [E('revenant', 71, 53), E('aka', 51, 52), E('aka', 89, 62), E('scarabball', 70, 63)]]),
    dict(title='ʻŌPEʻAPEʻA-KOKO', sub='The blood bat', rect=[8, 56, 40, 80], final=1, reward='rescue:medic', zoneDone='ZONE 4 CLEARED', zoneSub='The Glowing Deep is quiet. Makani has news for you',
         seals=[[40.6, 68, 41.4, 70.9]], waves=[[E('bloodbat', 24, 70, enter='descend')]]),
]
OUT['catacombs'] = dict(title='THE OBSIDIAN CATACOMBS', sub='The oldest dead', zone=4, level=3, hpMul=2.05, ruins='catacomb', bg='abyss', cliff=60, wallFace=56, ivy=0, amb='ruins_halls', indoor=0,
                        map=[''.join(r) for r in g], spawn=spawn, props=props, enemies=enemies, arenas=arenas,
                        gates=[dict(x=9.5, y=0.8, to='sanctum'), dict(x=23.5, y=83, to='sanctum')])

# ======================================================================= write
def js_obj(d): return json.dumps(d, ensure_ascii=False, separators=(',', ':'))
lines = ['// Zone 4: the Glowing Deep. Generated by tools/zone4gen.py (see its notes on the level design). Do not',
         '// edit by hand: change the generator and run it again.',
         '//   1. The Starwater Caves: obsidian caves under the island chain, pools of glowing water, the brood.',
         '(function () {', '  const D = Level.DEFS;']
for k, v in OUT.items(): lines.append(f'  D.{k} = {js_obj(v)};')
lines.append('  Level.ZONES[3] = { name: "THE GLOWING DEEP", lon: 6.1, lat: 0.25, levels: ' + json.dumps([k for k in ['grotto', 'basin', 'catacombs'] if k in OUT]) + ' };')
lines.append('})();')
open(os.path.join(ROOT, 'js', 'zone4.js'), 'w').write('\n'.join(lines) + '\n')
for k, v in OUT.items():
    print(k, len(v['map'][0]), 'x', len(v['map']))
    for row in v['map']: print(row)
