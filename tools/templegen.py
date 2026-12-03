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
sprite((0, 20, 300, 505), height=54, colors=18, name='doctor')                 # the witch doctor, without his staff
sprite((295, 55, 405, 470), height=46, colors=12, name='skullstaff', clean=False, keep=0.3)  # his staff of skulls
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
