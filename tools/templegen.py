"""
Kuleana: the user's temple art (assets/Temple_enemies.png, assets/Temple_inside_variation.png) cut into
game sprites and tiles. Writes js/templeart.js (palette-indexed pixel maps the game decodes at start) and
assets/t_*.png to look at.

  Temple_enemies.png: the witch doctor (ʻAnāʻanā, in kapa, a staff of skulls), the spirit (recoloured a darker
    purple), the sun-crowned kahuna (replaces the old one everywhere), the mechanical boar.
  Temple_inside_variation.png: a 6-column sheet: six floor tiles; stairs, a carved face block and four wall
    tiles; six props (a broken pillar, a column with vines, a pedestal, a tiki totem, broken wall and rubble,
    a golden altar).
The art is drawn at ~5px per art pixel; each piece is brought down by a majority vote of its own palette
colours (as tools/build_assets.py's crisp) so it stays sharp at game size.

Run:  python3 tools/templegen.py
"""
import json, os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda n: os.path.join(ROOT, 'assets', n)

def palette_of(a, colors):
    op = a[..., 3] > 0
    px = a[op][:, :3].astype(np.uint8)
    if len(px) == 0: return np.zeros((1, 3), np.int32)
    q = Image.fromarray(px[None]).quantize(colors=colors, method=Image.MEDIANCUT, dither=Image.NONE)
    n = len(set(np.array(q).ravel().tolist()))
    return np.array(q.getpalette()[:3 * max(n, 1)]).reshape(-1, 3).astype(np.int32)

def snap(a, pal):
    flat = a[..., :3].reshape(-1, 3).astype(np.int32)
    best = np.zeros(len(flat), np.int32); bd = np.full(len(flat), 1 << 30)
    for k, c in enumerate(pal):
        d = ((flat - c) ** 2).sum(1); m = d < bd; bd[m] = d[m]; best[m] = k
    return best.reshape(a.shape[:2])

def crisp(a, size, colors, sharpen=True, keep=0.5):
    a = a.copy()
    if sharpen:
        rgb = Image.fromarray(a[..., :3].astype(np.uint8)).filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=3))
        a[..., :3] = np.array(rgb).astype(np.int32)
    pal = palette_of(a, colors); idx = snap(a, pal)
    h, w = a.shape[:2]; tw, th = size
    op = a[..., 3] > 0; n = len(pal)
    lab = np.where(op, idx, n)
    cy = np.minimum((np.arange(h) * th) // h, th - 1); cx = np.minimum((np.arange(w) * tw) // w, tw - 1)
    cell = cy[:, None] * tw + cx[None, :]
    counts = np.bincount((cell * (n + 1) + lab).ravel(), minlength=tw * th * (n + 1)).reshape(th * tw, n + 1)
    tot = counts.sum(1); best = counts[:, :n].argmax(1)
    out = np.zeros((th, tw, 4), np.int32)
    out[..., :3] = pal[best].reshape(th, tw, 3)
    out[..., 3] = np.where(counts[:, n] < tot * keep, 255, 0).reshape(th, tw)
    return out

def load(n):
    return np.asarray(Image.open(A(n)).convert('RGB')).astype(np.int32)

def cut(img, box, bg, tol=34):
    """the piece in box (x0,y0,x1,y1) with the background made clear, trimmed to what is left"""
    x0, y0, x1, y1 = box
    a = img[y0:y1, x0:x1]
    d = np.abs(a - np.array(bg)).sum(2)
    al = (d > tol).astype(np.int32) * 255
    ys, xs = np.nonzero(al)
    a2 = np.zeros(a.shape[:2] + (4,), np.int32); a2[..., :3] = a; a2[..., 3] = al
    return a2[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def outline_clean(o):
    """drop lone opaque pixels"""
    al = o[..., 3] > 0; h, w = al.shape
    for y in range(h):
        for x in range(w):
            if not al[y, x]: continue
            n = sum(al[yy, xx] for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)) if 0 <= yy < h and 0 <= xx < w)
            if n == 0: o[y, x, 3] = 0
    return o

def despeckle(o, passes=2):
    """a pixel unlike all eight of its neighbours, where most of them agree, takes their colour (the pattern
    noise a reduction leaves inside a cloth or a plate); stray pixels hanging off the silhouette go"""
    h, w = o.shape[:2]
    for _ in range(passes):
        src = o.copy()
        for y in range(h):
            for x in range(w):
                if src[y, x, 3] == 0: continue
                cols = {}; nop = 0
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        if not dx and not dy: continue
                        yy, xx = y + dy, x + dx
                        if 0 <= yy < h and 0 <= xx < w and src[yy, xx, 3]:
                            nop += 1; k = tuple(src[yy, xx, :3]); cols[k] = cols.get(k, 0) + 1
                if nop <= 1: o[y, x, 3] = 0; continue
                me = tuple(src[y, x, :3])
                if cols.get(me, 0) == 0:
                    best = max(cols.items(), key=lambda kv: kv[1])
                    if best[1] >= 4: o[y, x, :3] = best[0]
    return o

def selout(o, f=0.36):
    """a dark outline round the silhouette, each pixel a darkened shade of what it borders"""
    h, w = o.shape[:2]; src = o.copy()
    for y in range(h):
        for x in range(w):
            if src[y, x, 3]: continue
            nb = [src[yy, xx] for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)) if 0 <= yy < h and 0 <= xx < w and src[yy, xx, 3]]
            if not nb: continue
            c = min(nb, key=lambda q: q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11)
            o[y, x, :3] = (c[:3] * f + np.array([10, 5, 8])).astype(np.int32); o[y, x, 3] = 255
    return o

def to_purple(o):
    """the spirit, a darker purple: its tones by brightness onto a violet ramp"""
    R = [(14, 6, 26), (30, 12, 52), (52, 22, 86), (78, 36, 122), (108, 58, 160), (146, 96, 200), (196, 160, 236)]
    o = o.copy()
    l = o[..., 0] * 0.3 + o[..., 1] * 0.59 + o[..., 2] * 0.11
    lo, hi = np.percentile(l[o[..., 3] > 0], 3), np.percentile(l[o[..., 3] > 0], 99)
    k = np.clip(((l - lo) / max(1, hi - lo)) * (len(R) - 0.01), 0, len(R) - 1).astype(int)
    for i, c in enumerate(R): o[k == i, :3] = c
    return o

ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/!#$%&()*,-:;<=>?@[]^_`{|}~"
def encode(o):
    h, w = o.shape[:2]; pal, idx, rows = [], {}, []
    for y in range(h):
        r = ''
        for x in range(w):
            if o[y, x, 3] == 0: r += '.'; continue
            c = tuple(int(v) for v in o[y, x, :3])
            if c not in idx: idx[c] = len(pal); pal.append(c)
            r += ALPHA[idx[c]]
        rows.append(r)
    assert len(pal) <= len(ALPHA), len(pal)
    return dict(w=w, h=h, pal=[list(c) for c in pal], rows=rows)

def save(o, name):
    Image.fromarray(o.astype(np.uint8), 'RGBA').save(A(name))

OUT = {}
# ---------------------------------------------------------------- the creatures
E = load('Temple_enemies.png'); BG = (2, 8, 13)
# the art is drawn on a 5px grid: find its offset (the one whose cells are most uniform) and take each cell's
# middle, so the pieces start from the artist's own pixels
def native(img, g=5):
    best = None
    for oy in range(g):
        for ox in range(g):
            a = img[oy:oy + (img.shape[0] - oy) // g * g, ox:ox + (img.shape[1] - ox) // g * g]
            c = a.reshape(a.shape[0] // g, g, a.shape[1] // g, g, 3)
            v = c.var(axis=(1, 3)).mean()
            if best is None or v < best[0]: best = (v, ox, oy)
    _, ox, oy = best
    return img[oy + g // 2::g, ox + g // 2::g], ox, oy, g
EN, EOX, EOY, EG = native(E)
print('native grid offset', EOX, EOY)
def sprite(box, height=None, width=None, colors=28, purple=False, keep=0.5, name=None, clean=True, contrast=1.0, passes=2):
    x0, y0, x1, y1 = box
    a = cut(EN, ((x0 - EOX) // EG, (y0 - EOY) // EG, (x1 - EOX) // EG, (y1 - EOY) // EG), BG)
    if contrast != 1.0:
        op = a[..., 3] > 0; m = a[op][:, :3].mean(0)
        a[..., :3] = np.clip((a[..., :3] - m) * contrast + m + 6, 0, 255).astype(np.int32)
    h, w = a.shape[:2]
    if height: tw, th = max(1, round(w * height / h)), height
    else: tw, th = width, max(1, round(h * width / w))
    a2 = np.zeros((a.shape[0] + 2, a.shape[1] + 2, 4), np.int32); a2[1:-1, 1:-1] = a; a = a2
    th2, tw2 = th, tw
    o = crisp(a, (tw2, th2), colors, sharpen=False, keep=keep)
    if clean: o = despeckle(outline_clean(o), passes)
    if purple: o = to_purple(o)
    big = np.zeros((o.shape[0] + 2, o.shape[1] + 2, 4), np.int32); big[1:-1, 1:-1] = o; o = selout(big)
    save(o, 't_' + name + '.png'); OUT[name] = encode(o)
    print(name, tw, 'x', th)
    return o
sprite((0, 20, 300, 505), height=70, colors=32, name='doctor', contrast=1.25, passes=1)                 # the witch doctor, without his staff
sprite((295, 55, 405, 470), height=58, colors=16, name='skullstaff', clean=False, keep=0.3, contrast=1.2)  # his staff of skulls
sprite((405, 60, 660, 470), height=40, colors=14, purple=True, keep=0.42, name='spirit')
SP = sprite((140, 525, 400, 975), height=64, colors=32, name='sunpriest', contrast=1.3, passes=1)
# the priest's face and dress drawn in over the cut (the concept's face is lost in shadow at this size): a gold
# brow band under the crown, eyes catching the light, a carved nose and set mouth; a collar of gold beads, a
# sash of patterned kapa down his front, a belt
def detail_priest(o):
    h, w = o.shape[:2]
    SK, SKL, SKD, GD, GL, DK = (124, 80, 54), (162, 108, 72), (58, 34, 26), (232, 182, 86), (255, 228, 150), (34, 20, 18)
    def put(x, y, c):
        if 0 <= x < w and 0 <= y < h and o[y, x, 3]: o[y, x, :3] = c
    for x in range(10, 18): put(x, 16, GD if x % 2 else GL)                       # the brow band
    for y in range(17, 22):
        for x in range(10, 18): put(x, y, SK if x < 14 else (SKD if y > 19 else SK))
    for x in (11, 15): put(x, 18, DK); put(x + 1, 18, GL)                            # the eyes, a glint in each
    put(13, 19, SKL); put(13, 20, SKL); put(14, 20, SK)                              # the nose
    for x in range(12, 16): put(x, 21, DK)                                           # the mouth
    put(11, 19, SKL)
    for x in range(8, 21):                                                           # the collar of gold beads
        y = 23 + (0 if 11 <= x <= 17 else 1)
        put(x, y, GL if x % 2 == 0 else GD); put(x, y + 1, DK if x % 2 else GD)
    for y in range(27, 61):                                                          # the sash
        for x in (13, 14, 15):
            k = (y - 27) % 6
            c = GD if (x == 13 or x == 15) else (GL if k in (0, 3) else (DK if k in (1, 4) else (176, 60, 40)))
            put(x, y, c)
    for x in range(7, 21): put(x, 36, GD if x % 3 else DK); put(x, 37, (120, 84, 40))   # the belt
    return o
o2 = detail_priest(SP.copy())
save(o2, 't_sunpriest.png'); OUT['sunpriest'] = encode(o2)
sprite((480, 525, 975, 975), width=48, colors=18, name='boar')

# ---------------------------------------------------------------- the temple: tiles and props
T = load('Temple_inside_variation.png'); TBG = (12, 18, 32)
# the sheet's grid lines (blue-grey, a few px wide) run through the tall props: take them out
for k in range(1, 6):
    for c in (int(k * 1024 / 6) - 3 + i for i in range(7)):
        for arr in (T[c, :], T[:, c]):
            m = (arr[:, 2] > arr[:, 0] + 4) & (arr.sum(1) < 200)
            arr[m] = TBG
C = 1024 / 6
def cell(col, row, rows=1, size=32, name=None, colors=32, trim=True):
    x0, y0 = int(col * C) + 2, int(row * C) + 2
    x1, y1 = int((col + 1) * C) - 2, int((row + rows) * C) - 2
    a = cut(T, (x0, y0, x1, y1), TBG, tol=40) if trim else None
    h, w = a.shape[:2]
    if rows == 1 and size: tw, th = size, size
    else: k = 32 / (C - 8); tw, th = max(1, round(w * k)), max(1, round(h * k))
    o = crisp(a, (tw, th), colors, keep=0.5)
    save(o, 't_' + name + '.png'); OUT[name] = encode(o)
    print(name, tw, 'x', th)
for i, n in enumerate(['f_cobble', 'f_carved', 'f_vines', 'f_sun', 'f_broken', 'f_slab']): cell(i, 0, name=n)
for i, n in enumerate(['stairs', 'stairs_side', 'w_face', 'w_frieze', 'w_plain', 'w_crenel']): cell(i, 2, name=n)
for i, n in enumerate(['p_brokenpillar', 'p_column', 'p_pedestal', 'p_totem', 'p_ruinwall', 'p_altar']): cell(i, 3, rows=2, size=None, name=n)

js = ['// The temple of the Heart (Zone 3, level 3): the user\'s own art, cut by tools/templegen.py. Do not edit by',
      '// hand. Each piece is a palette and rows of palette indices (. is clear).',
      'window.TEMPLE_ART = ' + json.dumps(OUT, separators=(',', ':')) + ';',
      'window.TEMPLE_ART.ALPHA = ' + json.dumps(ALPHA) + ';']
open(os.path.join(ROOT, 'js', 'templeart.js'), 'w').write('\n'.join(js) + '\n')

# ---------------------------------------------------------------- ʻAnāʻanā, painted by hand to the concept's design
# (the concept's detail is lost when it is cut down to this size): a carved mask of pale wood, its brow heavy, its
# eyes burning in black sockets, fangs and tusks; a crown of black feathers tipped red with spikes of bone among
# them; black hair hanging behind; a cloak of kapa stamped with bands of zigzags, triangles and checks; a necklace of
# small skulls; a red sash; bony hands; bare feet with bone anklets. Facing the viewer, a little to his right.
def paint_doctor():
    import math
    W, H = 48, 76
    o = np.zeros((H, W, 4), np.int32)
    def put(x, y, c):
        x, y = int(round(x)), int(round(y)) + 6
        if 0 <= x < W and 0 <= y < H: o[y, x, :3] = c; o[y, x, 3] = 255
    def get(x, y): y += 6; return 0 <= x < W and 0 <= y < H and o[y, x, 3] > 0
    WOOD = [(96, 70, 52), (150, 116, 84), (196, 164, 120), (226, 200, 160), (244, 226, 192)]
    FEA = [(18, 14, 22), (36, 30, 42), (60, 52, 70), (92, 84, 104)]
    BONE = [(150, 138, 120), (204, 192, 168), (236, 228, 206)]
    KAPA = [(120, 100, 76), (170, 148, 112), (206, 186, 146), (228, 212, 176)]
    PAT, PAT2 = (66, 42, 32), (132, 48, 36)
    SKIN = [(70, 42, 34), (104, 66, 50), (138, 92, 68)]
    RED = [(110, 20, 26), (156, 32, 34), (204, 58, 46)]
    HAIR = [(14, 10, 14), (30, 22, 28)]
    cx = 23
    # the hair hanging behind the mask
    for y in range(14, 34):
        for x in list(range(cx - 13, cx - 8)) + list(range(cx + 9, cx + 14)):
            if abs(x - cx) - 9 < (y - 14) * 0.25 + 3: put(x, y, HAIR[(x + y) % 3 == 0])
    # the crown of feathers: long, black, red-tipped, fanned up from behind the mask; bone spikes between them
    for k in range(13):
        a = -math.pi / 2 + (k - 6) * 0.2
        L = 19 + 4 * math.cos((k - 6) * 0.35)
        bx, by = cx + (k - 6) * 1.1, 15
        bone = k % 4 == 2
        for s in range(int(L)):
            fx, fy = bx + math.cos(a) * s, by + math.sin(a) * s
            wd = 1.6 if s < L - 3 else 0.9
            for o2 in (-1, 0, 1):
                if abs(o2) > wd: continue
                px, py = fx - math.sin(a) * o2, fy + math.cos(a) * o2
                if bone: c = BONE[2 if o2 < 0 else 1] if s < L - 1 else BONE[2]
                elif s > L - 3: c = RED[2 if o2 < 0 else 1]
                else: c = FEA[2 if o2 < 0 else 1] if o2 != 0 else FEA[3 if s % 3 == 0 else 2]
                put(px, py, c)
    # the mask: a shield of carved wood, broad at the brow, narrowing to the chin
    top, bot = 9, 29
    for y in range(top, bot + 1):
        v = (y - top) / (bot - top)
        half = 9.6 - 1.2 * max(0, (v - 0.55)) * 6 if v > 0.55 else 9.6 + 0.6 * math.sin(v * 5)
        half = max(3, half - (2.5 * (1 - v / 0.12) if v < 0.12 else 0))
        for x in range(W):
            dx = x + 0.5 - cx
            if abs(dx) > half: continue
            lit = -dx / half * 0.5 - (v - 0.4) * 0.6
            put(x, y, WOOD[3 if lit > 0.25 else 2 if lit > -0.2 else 1])
    # carving: the brow ridge, deep sockets with burning eyes, the nose, the cheek grooves, the snarl, fangs, tusks
    for x in range(cx - 8, cx + 9):
        put(x, 13, WOOD[4] if x < cx else WOOD[3]); put(x, 14, WOOD[1])
    for ex in (cx - 4.5, cx + 4.5):
        for y in range(15, 19):
            for x in range(int(ex - 3), int(ex + 3)):
                q = ((x + 0.5 - ex) / 2.8) ** 2 + ((y - 16.6) / 1.9) ** 2
                if q <= 1: put(x, y, (14, 8, 10))
        put(ex - 0.5, 16, (255, 70, 40)); put(ex + 0.5, 16, (255, 70, 40)); put(ex - 0.5, 17, (255, 210, 170) if ex < cx else (255, 140, 90))
    for y in range(15, 22): put(cx, y, WOOD[4] if y < 19 else WOOD[3]); put(cx + 1, y, WOOD[1])
    put(cx - 1, 21, WOOD[0]); put(cx + 2, 21, WOOD[0])
    for k in range(5): put(cx - 7 + k * 0.3, 19 + k, WOOD[0]); put(cx + 7 - k * 0.3, 19 + k, WOOD[0])
    for y in range(22, 27):
        for x in range(cx - 6, cx + 7):
            if y in (22, 26) and abs(x + 0.5 - cx) > 5: continue
            put(x, y, (24, 8, 10))
    for x in range(cx - 5, cx + 6):
        if x % 2 == 0: put(x, 23, BONE[2]); put(x, 25, BONE[1])
    for x in (cx - 1, cx, cx + 1): put(x, 24, RED[1])                                     # the tongue
    for sgn in (-1, 1):                                                                   # the tusks
        for s in range(6):
            put(cx + sgn * (7 + s * 0.6), 25 - s * 1.1, BONE[2 if s < 3 else 1]); put(cx + sgn * (7 + s * 0.6) + sgn, 25 - s * 1.1, BONE[0])
    for x in range(cx - 8, cx + 9):                                                       # red ochre under the eyes
        if abs(x - cx) > 3 and (x % 2 == 0): put(x, 19, RED[1])
    # the cloak: kapa, broad, draped in folds, stamped in bands
    for y in range(28, 64):
        v = (y - 28) / 35
        half = 11 + v * 12
        for x in range(W):
            dx = x + 0.5 - cx
            if abs(dx) > half: continue
            fold = math.sin(dx * 0.9 + y * 0.05) * 0.5
            lit = -dx / half * 0.55 + fold * 0.6
            c = KAPA[3 if lit > 0.35 else 2 if lit > -0.05 else 1 if lit > -0.45 else 0]
            if abs(dx) > half - 1.2: c = KAPA[0]
            band = y - 28
            if 6 <= band <= 8:                                                              # zigzag
                if (band - 6) == abs(((x % 6) - 3)) // 1 % 3: c = PAT
            if 16 <= band <= 19:                                                            # triangles
                if (band - 16) >= abs((x % 5) - 2): c = PAT2 if (x // 5) % 2 else PAT
            if band >= 31:                                                                  # the hem: checks
                if ((x // 2) + (band // 2)) % 2 == 0: c = PAT
            if 24 <= band <= 25 and x % 3 == 0: c = PAT
            put(x, y, c)
    # the opening down his front, dark, and the red sash across it
    for y in range(32, 62):
        for x in range(cx - 1, cx + 2): put(x, y, KAPA[0] if x != cx else PAT)
    for k in range(-12, 13):
        put(cx + k, 40 + k * 0.45, RED[2]); put(cx + k, 41 + k * 0.45, RED[1]); put(cx + k, 42 + k * 0.45, RED[0])
    # the necklace of skulls across his chest
    for k in range(5):
        sx2 = cx - 10 + k * 5
        sy2 = 31 + (2 - abs(k - 2)) * 0.9
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                if (abs(dx) == 2 and abs(dy) == 2) or (dy == 2 and abs(dx) == 2): continue
                put(sx2 + dx, sy2 + dy, BONE[2] if dx < 0 and dy < 0 else BONE[1] if dy < 2 else BONE[0])
        put(sx2 - 1, sy2, (20, 10, 12)); put(sx2 + 1, sy2, (20, 10, 12)); put(sx2, sy2 + 2, (20, 10, 12))
    for x in range(cx - 10, cx + 11): put(x, 29 + abs(x - cx) * 0.12, (40, 26, 22)) if not get(x, int(29 + abs(x - cx) * 0.12)) else None
    # the left hand hanging out of the cloak, holding a bone fetish; the right hand up at the staff (the game puts the staff there)
    for y in range(40, 47):
        for x in range(4, 9):
            if ((x - 6.5) / 2.4) ** 2 + ((y - 43.5) / 3.2) ** 2 <= 1: put(x, y, SKIN[2 if x < 6 else 1])
    for y in range(46, 52): put(6, y, BONE[2] if y % 2 else BONE[1])
    for y in range(31, 37):
        for x in range(39, 45):
            if ((x - 41.5) / 2.6) ** 2 + ((y - 34) / 2.6) ** 2 <= 1: put(x, y, SKIN[2 if x < 41 else 1])
    for y in range(34, 42):
        for x in range(35, 41):
            if abs((x - 37.5) - (41 - y) * 0.4) < 1.6 and not (y < 36 and x > 39): put(x, y, KAPA[2] if x < 38 else KAPA[1])
    # bare feet with bone anklets
    for fx in (cx - 6, cx + 5):
        for y in range(63, 69):
            for x in range(fx - 2, fx + 4):
                if y < 65 and abs(x - fx - 0.5) > 1.6: continue
                put(x, y, BONE[1] if y == 64 else SKIN[1 if x > fx else 2])
    # the outline, dark, round everything
    al = o[..., 3] > 0; src = o.copy()
    for y in range(H):
        for x in range(W):
            if al[y, x]: continue
            if any(0 <= y + dy < H and 0 <= x + dx < W and al[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                o[y, x, :3] = (20, 10, 14); o[y, x, 3] = 255
    return o
DOC = paint_doctor()
save(DOC, 't_doctor.png'); OUT['doctor'] = encode(DOC)
js = ['// The temple of the Heart (Zone 3, level 3): the user\'s own art, cut by tools/templegen.py. Do not edit by',
      '// hand. Each piece is a palette and rows of palette indices (. is clear).',
      'window.TEMPLE_ART = ' + json.dumps(OUT, separators=(',', ':')) + ';',
      'window.TEMPLE_ART.ALPHA = ' + json.dumps(ALPHA) + ';']
open(os.path.join(ROOT, 'js', 'templeart.js'), 'w').write('\n'.join(js) + '\n')
print('doctor painted', DOC.shape)
