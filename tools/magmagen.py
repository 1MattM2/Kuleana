"""
Kuleana: Section 5, the volcano, from the user's own sheets (assets/Volcanic_tiles_concept.png and
assets/lava_tiles_concept.png): basalt ground strewn with stones, the tops of hexagonal basalt columns, cave walls
of fractured rock, the crust (dark lumpy cooled lava), crust with lava seeping at its edge, and a field of lava
with crust plates floating on it; and the props (a basalt column, column clusters, a block, rock piles, scree, a
spire, boulders, a fitted wall). Each piece is brought down by a majority vote of its own palette colours.
Writes js/magmaart.js and assets/m_*.png to look at.

Run:  python3 tools/magmagen.py
"""
import json, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda n: os.path.join(ROOT, 'assets', n)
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
src = None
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
    Image.fromarray(o.astype(np.uint8)).save(A('m_' + name + '.png')); OUT[name] = encode(o); print(name, o.shape[1], 'x', o.shape[0])

# ---- the lava sheet: three cells of ~158px square
src = np.asarray(Image.open(A('lava_tiles_concept.png')).convert('RGB')).astype(np.int32)
save(crisp(region(12, 10, 166, 164), (32, 32), 22), 'crust')
save(crisp(region(174, 10, 328, 164), (32, 32), 24), 'crustedge')
save(crisp(region(336, 10, 478, 164), (32, 32), 24), 'lava')
# ---- the volcanic sheet: four textures along the top, props below
src = np.asarray(Image.open(A('Volcanic_tiles_concept.png')).convert('RGB')).astype(np.int32)
save(crisp(region(4, 4, 296, 252), (62, 54), 26), 'basalt')
save(crisp(region(305, 4, 456, 252), (32, 52), 24), 'hex')
save(crisp(region(466, 4, 619, 252), (32, 52), 24), 'wall0')
save(crisp(region(628, 4, 782, 252), (32, 52), 24), 'wall1')
mask = np.zeros(src.shape[:2], bool)
mask[268:614] = ~isbg(src[268:614])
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
PK = 0.22
for i, (x0, y0, x1, y1) in enumerate(pieces):
    o = region(x0, y0, x1, y1, cut=True)
    tw, th = max(4, round((x1 - x0) * PK)), max(4, round((y1 - y0) * PK))
    save(crisp(o, (tw, th), 22, keep=0.45), 'p%d' % i)
print(len(pieces), 'props', pieces)
js = ['// Section 5, the volcano: the user\'s own art, cut by tools/magmagen.py. Do not edit by hand.',
      'window.MAGMA_ART = ' + json.dumps(OUT, separators=(',', ':')) + ';',
      'window.MAGMA_ART.ALPHA = ' + json.dumps(ALPHA) + ';']
open(os.path.join(ROOT, 'js', 'magmaart.js'), 'w').write('\n'.join(js) + '\n')
