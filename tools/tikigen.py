"""
Kuleana: the tiki brute and the tiki kahuna, painted in the style of the user's own tiki sprites
(assets/e_tikispear.png, e_tikidart.png): a walking carved idol, the mask most of the body, hand-painted koa
wood (soft light from the top-left, grain running down the log, many close tones jittered together), deep
carved recesses, a feather crest, a skirt of ti leaves, stubby legs, and the weapon a separate sprite so the
game can swing it (RotSprite, like the spear and blowpipe).

Writes js/tikiart.js (palette-indexed pixel maps the game decodes at start) and assets/e_tiki*.png to look at.

Run:  python3 tools/tikigen.py
"""
import json, math, os, random
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rnd = random.Random(7)

# ---- the user's colours (sampled from the tiki sprites)
WOOD = [(22, 5, 6), (32, 16, 19), (58, 24, 19), (79, 40, 33), (106, 61, 52), (120, 71, 58), (135, 84, 68), (152, 96, 77), (171, 110, 85), (180, 125, 104), (198, 142, 114), (214, 166, 136)]
DARKWOOD = [(8, 3, 10), (22, 7, 8), (31, 17, 20), (49, 24, 24), (62, 33, 29), (76, 51, 51), (101, 74, 68), (127, 87, 71), (148, 108, 89), (154, 120, 102), (172, 141, 119)]
LEAF = [(38, 25, 28), (56, 38, 39), (72, 63, 55), (86, 69, 59), (94, 82, 66), (112, 96, 79), (120, 107, 92), (143, 123, 110), (169, 148, 128), (188, 181, 160)]
BLACKF = [(8, 2, 9), (20, 17, 25), (31, 31, 35), (45, 41, 46), (60, 53, 56), (75, 90, 94), (82, 99, 102)]
SHELL = [(120, 107, 92), (169, 148, 128), (214, 200, 172), (250, 236, 200)]
RED = [(58, 14, 12), (96, 22, 18), (150, 40, 34), (196, 62, 44), (230, 96, 60)]
GOLD = [(88, 50, 20), (140, 84, 28), (196, 130, 40), (232, 176, 60), (252, 212, 96), (255, 240, 170)]
KAPA = [(96, 82, 70), (143, 123, 110), (188, 176, 152), (214, 200, 172), (236, 224, 196), (250, 244, 224)]
INK = (22, 5, 6)

def H(x, y, s=0):
    n = ((x * 0x27d4eb2d) ^ ((y * 0x165667b1) >> 1) ^ (s * 0x9E3779B1)) & 0xFFFFFFFF
    for _ in range(2):
        n = ((n ^ (n >> 15)) * 0x2c1b3c6d) & 0xFFFFFFFF
        n = ((n ^ (n >> 12)) * 0x297a2d39) & 0xFFFFFFFF
    return ((n ^ (n >> 15)) & 0xFFFF) / 65535.0

def vnoise(x, y, s=0):
    x0, y0 = math.floor(x), math.floor(y); fx, fy = x - x0, y - y0
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
    a, b, c, d = H(x0, y0, s), H(x0 + 1, y0, s), H(x0, y0 + 1, s), H(x0 + 1, y0 + 1, s)
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy

class Canvas:
    def __init__(s, w, h): s.w, s.h = w, h; s.px = [[None] * w for _ in range(h)]; s.ht = [[0.0] * w for _ in range(h)]; s.mat = [[None] * w for _ in range(h)]
    def ok(s, x, y): return 0 <= x < s.w and 0 <= y < s.h
    def set(s, x, y, mat, ht=0.0):
        x, y = int(x), int(y)
        if s.ok(x, y): s.mat[y][x] = mat; s.ht[y][x] = ht
        elif 0 <= x < s.w and -5 <= y < 0: s.mat[y][x] = mat; s.ht[y][x] = ht      # (wraps to the bottom rows, which a shift brings back up)
    def get(s, x, y): return s.mat[y][x] if s.ok(x, y) else None

def ramp_at(R, v):
    v = max(0.0, min(0.999, v)); return R[int(v * len(R))]

def render(C, light=(-0.6, -0.7), grain=0.07, jitter=0.045, seed=1):
    """paint each material: wood is lit from the slope of its height (carved relief) plus a rounded log form,
    grain streaks down; leaves stripe; feathers vane; then the silhouette edge is inked"""
    out = [[None] * C.w for _ in range(C.h)]
    for y in range(C.h):
        for x in range(C.w):
            m = C.mat[y][x]
            if m is None: continue
            kind, a = m if isinstance(m, tuple) else (m, {})
            hc = C.ht[y][x]
            def hh(xx, yy):
                if not C.ok(xx, yy) or C.mat[yy][xx] is None: return hc - 0.6
                return C.ht[yy][xx]
            gx, gy = hh(x + 1, y) - hh(x - 1, y), hh(x, y + 1) - hh(x, y - 1)
            slope = max(-0.3, min(0.3, -(gx * light[0] + gy * light[1]) * 0.55))
            j = (H(x, y, seed) - 0.5) * jitter * 2
            if kind in ('wood', 'dwood'):
                R = WOOD if kind == 'wood' else DARKWOOD
                form = a.get('form', 0.0)
                g = (vnoise(x * 0.9, y * 0.18, seed) - 0.5) * grain * 2
                tone = a.get('tone', 0)
                v = 0.5 + hc * 0.15 + slope + form + g + j
                # lit wood keeps to the upper tones; only the carved recesses (a negative tone) go dark
                v = 0.3 + 0.7 * max(0, min(1, v)) + tone * 0.9
                out[y][x] = ramp_at(R, v)
            elif kind == 'flat':
                out[y][x] = a['c']
            elif kind == 'ramp':
                v = a.get('v', 0.5) + slope * a.get('k', 0.6) + j * a.get('j', 1)
                out[y][x] = ramp_at(a['R'], v)
    # the silhouette edge: inked, darker toward the bottom right (the light is top-left)
    for y in range(C.h):
        for x in range(C.w):
            if out[y][x] is None: continue
            if any(not C.ok(x + dx, y + dy) or out[y + dy][x + dx] is None for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                lit = (x + dx < x for dx in (0,))
                top = not C.ok(x, y - 1) or out[y - 1][x] is None
                left = not C.ok(x - 1, y) or out[y][x - 1] is None
                m = C.mat[y][x]
                if m and m[0] == 'ramp' and m[1].get('fe'):
                    out[y][x] = m[1]['R'][1 if (top or left) else 0]       # feathers: edged in their own darkest tone, not inked
                elif (top or left) and m and m[0] in ('wood', 'dwood') and H(x, y, 9) > 0.45:
                    out[y][x] = WOOD[2]
                else:
                    out[y][x] = INK if H(x, y, 4) > 0.3 else (32, 16, 19)
    return out

def fan(C, cx, cy, R0, a0, a1, n, body, tip, mid=None, ymax=None):
    """a fan of n feathers spread from (cx, cy) between angles a0..a1 (0 = straight up): a solid shape with a
    scalloped edge (each feather's rounded tip), the divisions between feathers a darker line, each feather lit
    on its left half, the tips in another colour; mid: the colour of the middle feather"""
    for y in range(-5, C.h):
        for x in range(C.w):
            dx, dy = x + 0.5 - cx, cy - (y + 0.5)
            if ymax is not None and y > ymax: continue
            if dy < 0: continue
            r, th = math.hypot(dx, dy), math.atan2(dx, dy)
            if th < a0 - 0.08 or th > a1 + 0.08: continue
            f = (th - a0) / (a1 - a0) * n; k = min(n - 1, max(0, int(f))); fr = f - k
            Rk = R0 * (0.86 + 0.14 * math.cos((k + 0.5 - n / 2) / n * 2.2)) - (1 - max(0.0, math.sin(math.pi * fr)) ** 0.5) * 2.2
            if r > Rk or r < 2: continue
            Rm = mid if (mid is not None and k == n // 2) else body
            edge = fr < 0.12 or fr > 0.9
            if r > Rk - 2.2: col = ('ramp', {'R': tip, 'v': 0.45 + 0.3 * (fr < 0.5), 'k': 0, 'fe': 1})
            elif edge: col = ('ramp', {'R': Rm, 'v': 0.12, 'k': 0, 'fe': 1})
            else: col = ('ramp', {'R': Rm, 'v': 0.42 + 0.3 * (fr < 0.5) + 0.12 * (abs(fr - 0.5) < 0.1) - r / R0 * 0.08 + (0.06 if th < 0 else -0.04), 'k': 0, 'fe': 1})
            C.set(x, y, col, 0.6)

def ell(cx, cy, rx, ry, x, y): return ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2

# =========================================================================== the BRUTE (Makini): a giant tiki
def brute():
    W, Hh = 40, 61
    C = Canvas(W, Hh)
    cx = 20
    # --- the feather crest: a fan of black feathers out of the crown, red-tipped, a white one in the middle
    fan(C, cx, 14, 18, -0.8, 0.8, 7, BLACKF, RED, mid=SHELL)
    # --- the mask: a broad carved block, its cheeks bulging, rounded crown
    top, bot = 9, 37
    for y in range(top, bot + 1):
        v = (y - top) / (bot - top)
        half = 13.2 + 1.6 * math.sin(min(1, v * 1.3) * math.pi * 0.9) - (2.5 * (1 - v / 0.12) if v < 0.12 else 0)
        for x in range(W):
            dx = x + 0.5 - cx
            if abs(dx) > half: continue
            # a rounded log: light on the left, falling off to the right
            form = -0.22 * (dx / half) - 0.18 * (dx / half) ** 2 * (1 if dx > 0 else 0.4) - 0.05 * v
            C.set(x, y, ('wood', {'form': form}), 0.4)
    def carve(fn):
        for y in range(Hh):
            for x in range(W):
                r = fn(x, y)
                if r is None or C.mat[y][x] is None: continue
                C.mat[y][x], C.ht[y][x] = r
    # the brow: a heavy ridge across, notched with a row of carved triangles (niho) along its lower edge
    def brow(x, y):
        if 11 <= y <= 15 and abs(x + 0.5 - cx) < 12.5:
            if y == 15 and (x % 3 == 0): return (('wood', {'tone': -0.35}), -0.4)
            if y == 14 and (x % 3 == 0): return (('wood', {'tone': -0.2}), 0.0)
            return (('wood', {'tone': 0.06 if y < 13 else 0.0}), 0.9 if y < 14 else 0.6)
    carve(brow)
    # the brows knit in a scowl: the ridge dips toward the nose
    def scowl(x, y):
        dx = x + 0.5 - cx
        if 2 < abs(dx) < 11 and 15 <= y <= 17 and y - 15 < (11 - abs(dx)) * 0.34: return (('wood', {'tone': 0.02}), 0.85)
    carve(scowl)
    # the eyes: deep oval sockets under the brow, a ring of shell inlay, a black pupil glaring forward
    for ex in (cx - 6.5, cx + 6.5):
        def eye(x, y, ex=ex):
            q = ell(ex, 19.5, 5.2, 3.6, x, y)
            if q > 1: return None
            if y < 18 and (y - 15) < (11 - abs(x + 0.5 - cx)) * 0.34: return None
            if q > 0.7: return (('wood', {'tone': -0.5}), -0.7)
            qi = ell(ex + (0.8 if ex < cx else -0.8), 19.8, 2.0, 1.3, x, y)
            if qi < 0.35: return (('flat', {'c': (255, 236, 200)}), -0.3)                 # a white-hot core
            if qi <= 1.0: return (('ramp', {'R': RED, 'v': 0.95 if qi < 0.7 else 0.7, 'k': 0}), -0.3)   # the burning pupil
            return (('flat', {'c': (14, 4, 6)}), -0.9)                                    # the socket, black
        carve(eye)
    # the nose: broad, flat, flaring to two great nostrils
    def nose(x, y):
        dx = x + 0.5 - cx
        if 16 <= y <= 26:
            w = 1.8 + (y - 16) * 0.45
            if abs(dx) < w:
                if y >= 24 and abs(abs(dx) - w * 0.55) < 1.0: return (('wood', {'tone': -0.55}), -0.6)
                return (('wood', {'tone': 0.08 if dx < 0 else -0.05}), 1.0 - (y - 16) * 0.02)
            if abs(dx) < w + 1: return (('wood', {'tone': -0.25}), 0.1)
    carve(nose)
    # cheek grooves curving from the nostrils round to the corners of the mouth
    def cheeks(x, y):
        for sgn in (-1, 1):
            t = (y - 23) / 6.0
            if 0 <= t <= 1 and abs((x + 0.5 - cx) - sgn * (6.5 + t * 4.0)) < 0.8: return (('wood', {'tone': -0.38}), -0.3)
    carve(cheeks)
    def warpaint(x, y):
        dx = x + 0.5 - cx
        for sgn in (-1, 1):
            for k in range(3):
                x0 = sgn * (8.5 + k * 1.6)
                if 21 <= y <= 27 and abs(dx - (x0 + sgn * (y - 21) * 0.35)) < 0.6: return (('ramp', {'R': RED, 'v': 0.55 - (y - 21) * 0.04, 'k': 0}), 0.45)
        if 9 <= y <= 36 and C.mat[y][x] and C.mat[y][x][0] == 'wood' and vnoise(x * 0.8, y * 0.08, 21) > 0.8: return (('wood', {'tone': -0.4}), C.ht[y][x])   # char in the grain
    carve(warpaint)
    # the mouth: the war god's grimace, stretched nearly ear to ear, lips rolled out, both rows of teeth bared
    # and the tongue thrust out
    def mouth(x, y):
        dx = x + 0.5 - cx
        q = ell(cx, 31.5, 12.4, 4.6, x, y)
        if q > 1.0: return None
        if q > 0.66: return (('wood', {'tone': 0.12 if y < 31 else 0.0}), 1.1)          # the lips, rolled out
        # fangs from above and below: sharp triangles, the long ones at the corners like a boar's
        fx = (x + 1) % 3; long_ = abs(dx) > 6.5 and abs(dx) < 8.5
        top_len = 3.2 if long_ else 2.0; bot_len = 2.8 if long_ else 1.6
        if abs(dx) < 10 and y + 0.5 > 28.4 and y + 0.5 < 28.4 + top_len and abs(fx - 1) <= (28.4 + top_len - (y + 0.5)) * 0.5: return (('ramp', {'R': SHELL, 'v': 0.75 if fx == 0 else 0.5, 'k': 0}), 0.4)
        if abs(dx) < 9.5 and y + 0.5 < 34.8 and y + 0.5 > 34.8 - bot_len and abs(fx - 1) <= ((y + 0.5) - (34.8 - bot_len)) * 0.5: return (('ramp', {'R': SHELL, 'v': 0.6, 'k': 0}), 0.4)
        if abs(dx) < 3.2 and y >= 31: return (('ramp', {'R': RED, 'v': 0.55 if dx < 0 else 0.35, 'k': 0.3}), 0.5)
        return (('flat', {'c': (40, 14, 12) if abs(dx) < 7 else (24, 8, 9)}), -0.6)
    carve(mouth)
    # the ears: flat carved spirals at the sides of the mask
    for sgn in (-1, 1):
        def ear(x, y, sgn=sgn):
            dx = x + 0.5 - cx
            if 17 <= y <= 25 and 12.2 < abs(dx) < 15.6 and dx * sgn > 0:
                r = math.hypot(abs(dx) - 13.9, (y + 0.5 - 21) * 0.6)
                if abs(r - 1.2) < 0.5: return (('wood', {'tone': -0.35}), -0.3)
                return (('wood', {'tone': -0.05}), 0.7)
        carve(ear)
    # --- the body under the mask: a short carved trunk, a shark-tooth band of kākau, the arms carved in
    for y in range(37, 46):
        for x in range(W):
            dx = x + 0.5 - cx
            if abs(dx) <= 10.5 + (y - 37) * 0.1:
                C.set(x, y, ('wood', {'form': -0.2 * dx / 11 - 0.12}), 0.3)
    def kakau(x, y):
        dx = x + 0.5 - cx
        if y == 37 and abs(dx) < 10: return (('flat', {'c': (34, 18, 14)}), 0.3)                                  # the cord
        if 38 <= y <= 40 and abs(dx) < 10 and (x % 2 == 0) and (y - 38) <= (1 if abs(dx) < 6 else 0): return (('ramp', {'R': SHELL, 'v': 0.7 - (y - 38) * 0.15, 'k': 0}), 0.8)   # teeth
        if 38 <= y <= 40 and False:
            f = (x % 4)
            if (y - 38) >= abs(f - 1.5) - 0.5 and abs(x + 0.5 - cx) < 10: return (('dwood', {'tone': -0.25}), -0.2)
    carve(kakau)
    # the navel and the belly line (the old images' fat belly, a sign of plenty)
    def belly(x, y):
        if y == 43 and abs(x + 0.5 - cx) < 0.8: return (('wood', {'tone': -0.45}), -0.5)
    carve(belly)
    # the far arm (left of the image): carved flat to the body, its hand on the belly
    for y in range(36, 45):
        for x in range(W):
            if 7.5 <= x + 0.5 <= 11.5 - (y - 36) * 0.1 and y < 42: C.set(x, y, ('wood', {'form': 0.05}), 0.9)
            if 9 <= x <= 15 and 41 <= y <= 43: C.set(x, y, ('wood', {'form': 0.08}), 1.0)
    for x in (11, 13): C.set(x, 42, ('wood', {'tone': -0.45}), 0.3)
    # the near arm: thick, out at the side, the fist (the club is put in it by the game) at (34, 41)
    for y in range(35, 45):
        for x in range(W):
            if ell(31.5, 38.5 + (y > 39) * 0.5, 3.6, 5.4, x, y) <= 1: C.set(x, y, ('wood', {'form': 0.0, 'tone': -0.05}), 0.9)
    for y in range(39, 45):
        for x in range(W):
            if ell(33.5, 42, 3.0, 2.8, x, y) <= 1: C.set(x, y, ('wood', {'form': 0.1}), 1.1)
    for y in (41, 43): C.set(34, y, ('wood', {'tone': -0.5}), 0.3)
    # --- the skirt of ti leaves, long strips swinging from a cord, ragged at the hem
    for y in range(45, 52):
        for x in range(W):
            dx = x + 0.5 - cx
            w = 11.5 + (y - 45) * 0.45
            if abs(dx) > w: continue
            strip = int((x + (y - 45) * 0.15) // 2)
            if y >= 50 and H(strip, 3, 1) > 0.55 + (y - 50) * 0.2: continue
            v = 0.62 - (dx / w) * 0.25 - (y - 45) * 0.03 + (0.12 if (x % 2 == 0) else -0.04)
            if y == 45: C.set(x, y, ('ramp', {'R': RED, 'v': 0.4 + 0.2 * (x % 2), 'k': 0}), 0.6); continue
            C.set(x, y, ('ramp', {'R': LEAF, 'v': v, 'k': 0.1, 'j': 0.8}), 0.2)
    # --- the legs: stubby, wide, carved in dark wood
    for y in range(51, 56):
        for x in range(W):
            for lx in (cx - 6, cx + 6):
                if abs(x + 0.5 - lx) <= 3.6 + (1 if y >= 54 else 0) * (1 if x + 0.5 > lx else 0.5):
                    C.set(x, y, ('dwood', {'form': -0.15 * (x + 0.5 - lx) / 4}), 0.5)
    for _ in range(5):
        C.mat.insert(0, C.mat.pop()); C.ht.insert(0, C.ht.pop())
    return C, dict(legs=5, top=14, grip=[34.0, 47.0], faceSprite=1)

def club():
    """a lāʻau pālau: a koa war club, broad and flat near the head, its edges set with shark teeth, the
    handle bound with olonā cord; it points up the sprite, held at (4.5, 30)"""
    W, Hh = 11, 36
    C = Canvas(W, Hh)
    for y in range(Hh):
        v = y / Hh
        half = 1.4 if v > 0.62 else 1.4 + 2.8 * math.sin(min(1, (0.62 - v) / 0.55) * math.pi * 0.62) - (1.6 if y < 2 else 0)
        for x in range(W):
            dx = x + 0.5 - 5.5
            if abs(dx) <= half:
                C.set(x, y, ('wood', {'form': -0.25 * dx / max(1, half), 'tone': 0.05}), 0.5 + (0.3 if abs(dx) < half * 0.4 else 0))
        # shark teeth along both edges of the head
        if 3 <= y <= 20 and y % 3 == 0:
            for sgn in (-1, 1):
                C.set(5.5 + sgn * (half + 1.0), y, ('ramp', {'R': SHELL, 'v': 0.85, 'k': 0}), 0.6)
                C.set(5.5 + sgn * (half + 0.2), y + 1, ('ramp', {'R': SHELL, 'v': 0.55, 'k': 0}), 0.6)
    # the binding on the grip
    for y in range(24, 34):
        if y % 2 == 0:
            for x in range(4, 7): C.set(x, y, ('ramp', {'R': KAPA, 'v': 0.45, 'k': 0.2}), 0.4)
    # a carved ridge down the middle of the head
    for y in range(4, 20): C.set(5, y, ('wood', {'tone': -0.3}), 0.2)
    return C, dict(grip=[5.5, 30.0])

# =========================================================================== the KAHUNA: the tribe's priest-image
def kahuna():
    W, Hh = 32, 52
    C = Canvas(W, Hh)
    cx = 15.5
    # --- the headdress: a fan of yellow feathers spread behind the head like the sun's rays, red at the tips
    fan(C, cx, 14.5, 18, -1.3, 1.3, 13, GOLD, RED)
    # --- the mask: long and narrow (a priest, not a warrior), crowned, its chin a long beard of carved wood
    top, bot = 10, 33
    for y in range(top, bot + 1):
        v = (y - top) / (bot - top)
        half = 8.0 + 0.8 * math.sin(v * math.pi) - (2 * (1 - v / 0.1) if v < 0.1 else 0) - (2.2 * (v - 0.85) / 0.15 if v > 0.85 else 0)
        for x in range(W):
            dx = x + 0.5 - cx
            if abs(dx) <= half: C.set(x, y, ('dwood', {'form': -0.2 * dx / half - 0.04 * v}), 0.4)
    def carve(fn):
        for y in range(Hh):
            for x in range(W):
                r = fn(x, y)
                if r is None or C.mat[y][x] is None: continue
                C.mat[y][x], C.ht[y][x] = r
    # white clay: a band across the brow, and stripes down the cheeks
    def clay(x, y):
        dx = x + 0.5 - cx
        if 10 <= y <= 11 and abs(dx) < 7.5: return (('ramp', {'R': RED, 'v': 0.55 - dx * 0.02 + (0.12 if x % 2 else 0), 'k': 0.2}), 1.0)
        if 13 <= y <= 14 and abs(dx) < 8: return (('ramp', {'R': KAPA, 'v': 0.75 - dx * 0.02, 'k': 0.3}), 0.9)
        if 21 <= y <= 27 and abs(abs(dx) - 6.0) < 0.9 and y % 2: return (('ramp', {'R': KAPA, 'v': 0.6, 'k': 0.2}), 0.6)
    carve(clay)
    # the eyes: long slits, heavy-lidded, half shut in the trance, a gleam of shell under the lid
    for ex in (cx - 3.8, cx + 3.8):
        def eye(x, y, ex=ex):
            q = ell(ex, 17.5, 3.4, 1.8, x, y)
            if q > 1: return None
            if y + 0.5 < 17.2: return (('dwood', {'tone': -0.1}), 1.0)            # the lid
            if q < 0.55 and y == 17: return (('ramp', {'R': SHELL, 'v': 0.8 if x < ex else 0.6, 'k': 0.1}), 0.2)
            return (('flat', {'c': (8, 3, 10)}), -0.5)
        carve(eye)
    # the nose: long and narrow, flaring at the bottom
    def nose(x, y):
        dx = x + 0.5 - cx
        if 15 <= y <= 24:
            w = 1.1 + max(0, y - 20) * 0.5
            if abs(dx) < w:
                if y == 24 and abs(dx) > 0.6: return (('flat', {'c': (22, 7, 8)}), -0.5)
                return (('dwood', {'tone': 0.12 if dx < 0 else 0.0}), 1.0)
            if abs(dx) < w + 1 and dx > 0: return (('dwood', {'tone': -0.25}), 0.1)
    carve(nose)
    # the mouth: turned down, open, a row of teeth; he is chanting
    def mouth(x, y):
        dx = x + 0.5 - cx
        q = ell(cx, 27.8 + abs(dx) * 0.12, 4.6, 2.0, x, y)
        if q > 1.0: return None
        if q > 0.6: return (('dwood', {'tone': 0.1}), 1.0)
        if y == 27 and x % 2: return (('ramp', {'R': SHELL, 'v': 0.6, 'k': 0.1}), 0.3)
        return (('flat', {'c': (30, 8, 10)}), -0.5)
    carve(mouth)
    # the beard: the chin carved into long locks
    def beard(x, y):
        if y >= 30 and (x % 2 == 0): return (('dwood', {'tone': -0.3}), 0.1)
    carve(beard)
    # --- the lei niho palaoa: braided cords round the neck, the hooked whale-tooth pendant on the chest
    for y in range(33, 36):
        for x in range(W):
            dx = x + 0.5 - cx
            if abs(dx) < 7.5 - (y - 33) * 1.6 and abs(dx) > 5.8 - (y - 33) * 1.8: C.set(x, y, ('ramp', {'R': BLACKF, 'v': 0.3 + 0.3 * ((x + y) % 2), 'k': 0.2}), 0.9)
    # --- the cloak: white kapa over the shoulders and down the body, a hem of red triangles; it hangs wide
    for y in range(33, 45):
        for x in range(W):
            dx = x + 0.5 - cx
            w = 9.5 + (y - 33) * 0.35
            if abs(dx) > w or (y == 33 and abs(dx) < 6): continue
            if C.mat[y][x] is not None and y < 36: continue
            fold = math.sin((x - y * 0.15) * 1.3) * 0.08
            v = 0.62 - (dx / w) * 0.3 + fold - (y - 33) * 0.01
            hem = y >= 42
            if hem:
                f = x % 4
                if (y - 42) <= abs(f - 1.5): C.set(x, y, ('ramp', {'R': RED, 'v': 0.5 - dx * 0.01, 'k': 0.1}), 0.5); continue
            C.set(x, y, ('ramp', {'R': KAPA, 'v': v, 'k': 0.4, 'j': 0.6}), 0.5)
    # the pendant: a hooked tooth of shell, white, on the chest
    for (x, y, v) in [(14, 35, 0.9), (15, 35, 0.8), (13, 36, 0.85), (14, 36, 0.6), (15, 36, 0.5), (16, 36, 0.7), (16, 37, 0.55), (13, 37, 0.7)]:
        C.set(x, y, ('ramp', {'R': SHELL, 'v': v, 'k': 0}), 1.2)
    # the near hand coming out of the cloak, holding the staff (put there by the game) at (25, 33)
    for y in range(30, 37):
        for x in range(W):
            if ell(24.5, 33.5, 2.4, 2.8, x, y) <= 1: C.set(x, y, ('dwood', {'form': 0.1}), 1.1)
    # --- legs: short, dark, under the cloak
    for y in range(44, 48):
        for x in range(W):
            for lx in (cx - 4, cx + 4):
                if abs(x + 0.5 - lx) <= 2.4 + (1 if y >= 46 and x + 0.5 > lx else 0): C.set(x, y, ('dwood', {'form': -0.1}), 0.5)
    # everything above was laid out from the brow down; drop it 4 rows so the fan of feathers fits
    for _ in range(4):
        C.mat.insert(0, C.mat.pop()); C.ht.insert(0, C.ht.pop())
    return C, dict(legs=4, top=12, grip=[24.5, 37.5], faceSprite=1)

def kahili():
    """the kāhili: a tall staff banded in dark and pale, crowned with a drum of yellow feathers ringed in red;
    it points up the sprite, held at (5.5, 34)"""
    W, Hh = 11, 50
    C = Canvas(W, Hh)
    for y in range(0, 15):
        for x in range(W):
            dx = x + 0.5 - 5.5
            w = 4.5 - (2.5 if y < 2 else 0) - (1 if y > 12 else 0)
            if abs(dx) > w: continue
            ring = y in (4, 9) or y >= 13
            if ring: C.set(x, y, ('ramp', {'R': RED, 'v': 0.6 - dx * 0.05, 'k': 0.2}), 0.8)
            else: C.set(x, y, ('ramp', {'R': GOLD, 'v': 0.7 - dx * 0.06 - (0.15 if (x + y) % 3 == 0 else 0), 'k': 0.3}), 0.8)
    for y in range(15, Hh):
        for x in (5, 6):
            band = (y // 3) % 2 == 0
            C.set(x, y, ('ramp', {'R': KAPA, 'v': 0.7 if x == 5 else 0.5, 'k': 0}) if band else ('dwood', {'form': 0.05 if x == 5 else -0.1}), 0.5)
    return C, dict(grip=[6.0, 34.0])

# =========================================================================== write
ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/!#$%&()*,-:;<=>?@[]^_`{|}~"
def encode(px):
    h, w = len(px), len(px[0])
    pal, idx = [], {}
    rows = []
    for y in range(h):
        r = ''
        for x in range(w):
            c = px[y][x]
            if c is None: r += '.'; continue
            c = tuple(c)
            if c not in idx:
                idx[c] = len(pal); pal.append(c)
            r += ALPHA[idx[c]]
        rows.append(r)
    assert len(pal) <= len(ALPHA), len(pal)
    return dict(w=w, h=h, pal=[list(c) for c in pal], rows=rows)

def save_png(px, name, scale=1):
    h, w = len(px), len(px[0]); im = Image.new('RGBA', (w, h))
    for y in range(h):
        for x in range(w):
            if px[y][x] is not None: im.putpixel((x, y), tuple(px[y][x]) + (255,))
    im.save(os.path.join(ROOT, 'assets', name))
    return im

OUTD = {}
for name, fn, seed in [('brute', brute, 3), ('club', club, 5), ('kahuna', kahuna, 11), ('kahili', kahili, 13)]:
    C, meta = fn()
    px = render(C, seed=seed)
    d = encode(px); d.update(meta); OUTD[name] = d
    save_png(px, 'e_tiki' + name + '.png')
    print(name, d['w'], 'x', d['h'], len(d['pal']), 'colours')
js = ['// The tiki brute and the tiki kahuna, painted like the tiki spearman and darter. Generated by',
      '// tools/tikigen.py: do not edit by hand. Each sprite is a palette and rows of palette indices (. is clear).',
      'window.TIKI_ART = ' + json.dumps(OUTD, separators=(',', ':')) + ';',
      'window.TIKI_ART.ALPHA = ' + json.dumps(ALPHA) + ';']
open(os.path.join(ROOT, 'js', 'tikiart.js'), 'w').write('\n'.join(js) + '\n')
