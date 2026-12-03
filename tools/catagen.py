"""
Kuleana: the Obsidian Catacombs (Zone 4, level 3) from the user's sheet (assets/catacombs_tiles.png): floors of
black cobble and of rough grey stone, wall courses of obsidian skulls and of fitted black brick, and the props
(rubble, rock spires, a vase, slabs, arches, pillars, ruined walls, cracks and holes in the floor, bones).
Each piece is brought down by a majority vote of its own palette colours (as tools/build_assets.py's crisp).
Writes js/cataart.js and assets/c_*.png to look at.

Run:  python3 tools/catagen.py
"""
import json, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda n: os.path.join(ROOT, 'assets', n)
src = np.asarray(Image.open(A('catacombs_tiles.png')).convert('RGB')).astype(np.int32)
BG = np.array([57, 68, 82])

def palette_of(a, colors):
    op = a[..., 3] > 0; px = a[op][:, :3].astype(np.uint8)
    q = Image.fromarray(px[None]).quantize(colors=colors, method=Image.MEDIANCUT, dither=Image.NONE)
    n = len(set(np.array(q).ravel().tolist()))
    return np.array(q.getpalette()[:3 * max(n, 1)]).reshape(-1, 3).astype(np.int32)
def snap(a, pal):
    flat = a[..., :3].reshape(-1, 3); best = np.zeros(len(flat), np.int32); bd = np.full(len(flat), 1 << 30)
    for k, c in enumerate(pal):
        d = ((flat - c) ** 2).sum(1); m = d < bd; bd[m] = d[m]; best[m] = k
    return best.reshape(a.shape[:2])
def crisp(a, size, colors, keep=0.5):
    pal = palette_of(a, colors); idx = snap(a, pal)
    h, w = a.shape[:2]; tw, th = size; op = a[..., 3] > 0; n = len(pal)
    lab = np.where(op, idx, n)
    cy = np.minimum((np.arange(h) * th) // h, th - 1); cx = np.minimum((np.arange(w) * tw) // w, tw - 1)
    cell = cy[:, None] * tw + cx[None, :]
    counts = np.bincount((cell * (n + 1) + lab).ravel(), minlength=tw * th * (n + 1)).reshape(th * tw, n + 1)
    tot = counts.sum(1); best = counts[:, :n].argmax(1)
    out = np.zeros((th, tw, 4), np.int32); out[..., :3] = pal[best].reshape(th, tw, 3)
    out[..., 3] = np.where(counts[:, n] < tot * keep, 255, 0).reshape(th, tw)
    return out
# the sheet's ground is a blue-tinted slate (and its grid lines a lighter one); the pieces are neutral greys
def isbg(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; s2 = a.sum(2)
    return (b - r > 14) & (g - r > 5) & (s2 > 150) & (s2 < 300)
def region(x0, y0, x1, y1, cut=False, tol=34):
    a = src[y0:y1, x0:x1]; o = np.zeros(a.shape[:2] + (4,), np.int32); o[..., :3] = a; o[..., 3] = 255
    if cut:
        bgm = isbg(a)
        # anything the background can't reach from the edge of the box is inside the piece (its holes are filled)
        h, w = bgm.shape; out = np.zeros_like(bgm); st = [(y, x) for y in range(h) for x in (0, w - 1)] + [(y, x) for x in range(w) for y in (0, h - 1)]
        while st:
            y, x = st.pop()
            if out[y, x] or not bgm[y, x]: continue
            out[y, x] = True
            if y > 0: st.append((y - 1, x))
            if y < h - 1: st.append((y + 1, x))
            if x > 0: st.append((y, x - 1))
            if x < w - 1: st.append((y, x + 1))
        o[..., 3] = np.where(out, 0, 255)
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
OUT = {}
def save(o, name):
    Image.fromarray(o.astype(np.uint8)).save(A('c_' + name + '.png')); OUT[name] = encode(o); print(name, o.shape[1], 'x', o.shape[0])

K = 32 / 170          # the sheet's cells are ~170px to a 32px tile
# floors: two 32x32 tiles from the cobble (it is two cells wide), one from the rough stone
for i, (x0, y0) in enumerate([(4, 6), (170, 6), (4, 110), (170, 110)]):
    save(crisp(region(x0, y0, x0 + 166, y0 + 166), (32, 32), 24), 'f_cobble%d' % i)
save(crisp(region(690, 6, 846, 162), (32, 32), 24), 'f_rough0')
save(crisp(region(690, 110, 846, 266), (32, 32), 24), 'f_rough1')
# walls: a course 32 wide and 56 tall of each
save(crisp(region(516, 2, 680, 284), (32, 56), 28), 'w_skulls')
save(crisp(region(345, 2, 509, 284), (32, 56), 28), 'w_brick')

# props: every separate thing in the lower part of the sheet, cut out by its own outline
mask = np.zeros(src.shape[:2], bool)
a = src[300:1024]
mask[300:1024] = ~isbg(a)
# connected pieces on a 4px grid (no scipy here)
g = 4; mh, mw = mask.shape[0] // g, mask.shape[1] // g
m = mask[:mh * g, :mw * g].reshape(mh, g, mw, g).mean(axis=(1, 3)) > 0.3
seen = np.zeros_like(m); pieces = []
for y in range(mh):
    for x in range(mw):
        if not m[y, x] or seen[y, x]: continue
        st = [(y, x)]; seen[y, x] = True; ys, xs = [], []
        while st:
            cy, cx = st.pop(); ys.append(cy); xs.append(cx)
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < mh and 0 <= nx < mw and m[ny, nx] and not seen[ny, nx]: seen[ny, nx] = True; st.append((ny, nx))
        if len(ys) > 30: pieces.append((min(xs) * g, min(ys) * g, (max(xs) + 1) * g, (max(ys) + 1) * g))
pieces.sort(key=lambda b: (b[1] // 150, b[0]))
PK = 0.24
for i, (x0, y0, x1, y1) in enumerate(pieces):
    o = region(x0, y0, x1, y1, cut=True)
    tw, th = max(4, round((x1 - x0) * PK)), max(4, round((y1 - y0) * PK))
    save(crisp(o, (tw, th), 24, keep=0.45), 'p%d' % i)
print(len(pieces), 'props', pieces)
js = ['// The Obsidian Catacombs (Zone 4, level 3): the user\'s own art, cut by tools/catagen.py. Do not edit by hand.',
      'window.CATA_ART = ' + json.dumps(OUT, separators=(',', ':')) + ';',
      'window.CATA_ART.ALPHA = ' + json.dumps(ALPHA) + ';']
open(os.path.join(ROOT, 'js', 'cataart.js'), 'w').write('\n'.join(js) + '\n')
