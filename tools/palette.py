"""
Kuleana master palette: the single source of colour for the whole game.

Every ramp below was measured from the work that defines the look (island flora sprites, the
obsidian and path tiles, the sun-court tiles, the water shader, the sea-cave pool, the dojo,
the weapon effects). New art must be drawn from these ramps (see STYLE.md).

    python3 tools/palette.py            -> writes js/palette.js and docs/palette.png
    python3 tools/palette.py audit      -> how closely every asset in assets/ sticks to the palette
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Each ramp runs dark -> light (index 0 is the darkest, usually the ramp's own outline colour).
RAMPS = {
    # ---- terrain
    "obsidian": [(10, 6, 20), (21, 16, 34), (36, 31, 49), (45, 40, 57), (62, 53, 72), (86, 76, 100), (118, 104, 136)],   # island lava rock
    "soil":     [(22, 15, 22), (36, 26, 32), (50, 37, 40), (66, 50, 50), (86, 68, 62), (108, 90, 76)],                 # volcanic soil (obsidian -> bark)
    "grass":    [(22, 84, 40), (2, 121, 46), (11, 140, 61), (22, 168, 63), (36, 191, 67), (63, 222, 83)],              # island meadow
    "sand":     [(176, 128, 70), (205, 156, 84), (248, 194, 96), (252, 221, 118), (254, 236, 160)],                    # island beach
    "glyph":    [(96, 62, 34), (142, 99, 54), (183, 138, 86), (211, 169, 111), (229, 189, 132), (251, 223, 158)],      # island carved path
    "stone":    [(22, 20, 28), (58, 56, 66), (88, 86, 94), (120, 118, 124), (156, 154, 156), (190, 188, 186)],          # temple stone
    # the Ancient Ruins' dressed stone (zone 3): the temple stone weathered by sun and sand, shadows pulled
    # toward the obsidian it was cut beside, lights warmed toward the sand that drifts over it
    "ruin":     [(26, 20, 32), (52, 46, 58), (78, 72, 80), (106, 98, 100), (136, 126, 120), (168, 156, 140), (204, 192, 168)],
    "sun":      [(110, 44, 18), (160, 64, 30), (200, 102, 40), (236, 152, 62), (252, 212, 96), (255, 232, 140), (255, 246, 200)],  # island sun court
    # ---- flora
    "palm":     [(14, 29, 29), (26, 61, 44), (29, 99, 56), (59, 112, 55), (69, 162, 61), (107, 196, 70), (187, 250, 108)],
    "fern":     [(0, 22, 9), (12, 34, 24), (19, 80, 54), (33, 126, 71), (43, 149, 71), (75, 178, 84), (119, 219, 101)],
    "taro":     [(26, 59, 46), (49, 106, 74), (68, 142, 76), (82, 157, 87), (98, 181, 92), (131, 218, 116)],
    "bark":     [(34, 18, 20), (69, 37, 44), (84, 51, 54), (106, 69, 63), (124, 87, 71), (146, 103, 76)],
    "hibiscus": [(90, 10, 30), (150, 18, 40), (188, 22, 44), (247, 69, 69), (255, 150, 130)],
    # ---- water and light
    # island ocean (js/water.js): deep -> mid -> shallow bands, then swash and foam
    "water":    [(8, 70, 110), (10, 126, 152), (14, 142, 166), (24, 162, 180), (70, 196, 206)],
    "water_shallow": [(18, 172, 182), (24, 190, 190), (46, 208, 198), (104, 232, 210), (164, 242, 226)],
    "foam":     [(96, 224, 208), (150, 238, 222), (204, 244, 238), (226, 250, 246), (250, 254, 252)],
    "river":    [(16, 144, 170), (26, 176, 190), (32, 192, 198), (58, 210, 206), (128, 236, 222)],
    # sea-cave bioluminescence (js/cave.js): three 8-step families the pool is painted with
    "bio_blue": [(4, 8, 22), (8, 18, 48), (14, 34, 86), (22, 58, 136), (36, 96, 186), (70, 150, 222), (140, 206, 244), (222, 246, 255)],
    "bio_teal": [(4, 12, 20), (8, 28, 44), (14, 52, 72), (22, 90, 108), (38, 136, 140), (78, 186, 172), (150, 226, 206), (226, 250, 236)],
    "bio_violet": [(10, 6, 24), (24, 14, 54), (46, 26, 96), (76, 44, 146), (116, 72, 196), (166, 116, 230), (214, 170, 246), (246, 226, 255)],
    "haze":     [(30, 58, 48), (48, 84, 60), (72, 120, 84), (108, 156, 120), (140, 184, 150), (190, 220, 200)],          # far valley air
    "fire":     [(42, 4, 8), (160, 26, 16), (236, 86, 28), (255, 182, 60), (255, 244, 184)],
    # ---- crafted things
    "koa":      [(30, 16, 10), (60, 30, 18), (90, 50, 32), (126, 80, 46), (168, 112, 66), (204, 150, 92), (216, 164, 98)],   # dojo planks, bridge, tiki wood
    "lauhala":  [(42, 26, 14), (110, 80, 48), (160, 122, 68), (200, 160, 96), (216, 180, 112)],                      # woven mats
    "kapa":     [(42, 26, 20), (138, 42, 26), (196, 62, 42), (232, 216, 184)],                                         # banners
    # brass and bronze for the old clockwork in the heiau (green-black in the deep shade, never orange like "sun")
    "brass":    [(22, 18, 14), (52, 40, 22), (92, 68, 30), (138, 104, 44), (184, 146, 64), (222, 190, 98), (248, 232, 170)],
    # bone and ash, for the sorcerer's charms and the dead
    "bone":     [(40, 32, 34), (84, 72, 70), (132, 118, 108), (180, 168, 150), (222, 212, 190), (246, 240, 224)],
    "steel":    [(20, 28, 42), (46, 95, 128), (134, 203, 230), (214, 246, 255), (255, 255, 255)],
    "skin":     [(52, 32, 40), (138, 84, 56), (178, 114, 74), (206, 142, 98)],
    "feather":  [(20, 40, 60), (40, 120, 140), (110, 200, 200), (230, 246, 240)],
}
INK = (36, 24, 30)          # the hero's outline: the darkest neutral used for characters

def write_js():
    js = "// Generated by tools/palette.py - the master palette. Edit RAMPS there, not here.\n"
    js += "(function () {\n  const R = " + json.dumps({k: [list(c) for c in v] for k, v in RAMPS.items()}) + ";\n"
    js += f"  const INK = {list(INK)};\n"
    js += r'''  const pk = (c) => (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
  const css = (c, a) => (a === undefined ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`);
  const PAL = (window.PAL = { R, INK, pk, css });
  PAL.packed = {}; for (const k in R) PAL.packed[k] = R[k].map(pk);
  // colour at a 0..1 position along a ramp (nearest step, never blended: keeps pixel art clean)
  PAL.at = (name, t) => { const r = R[name]; return r[Math.max(0, Math.min(r.length - 1, Math.round(t * (r.length - 1))))]; };
  PAL.pat = (name, t) => { const r = PAL.packed[name]; return r[Math.max(0, Math.min(r.length - 1, Math.round(t * (r.length - 1))))]; };
  PAL.i = (name, i) => { const r = PAL.packed[name]; return r[Math.max(0, Math.min(r.length - 1, i | 0))]; };
  // 4x4 ordered dither threshold (-0.5..0.5): the only way gradients are made in this game
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);
  PAL.bayer = (x, y) => B[(x & 3) | ((y & 3) << 2)];
  PAL.dpat = (name, t, x, y, spread) => PAL.pat(name, t + PAL.bayer(x, y) * (spread || 1) / (R[name].length - 1));
})();
'''
    open(os.path.join(ROOT, "js", "palette.js"), "w").write(js)

def swatch():
    rows = list(RAMPS.items()); sw = 26; lab = 96
    w = lab + max(len(v) for _, v in rows) * sw + 10; h = len(rows) * (sw + 6) + 10
    im = Image.new("RGB", (w, h), (24, 20, 28)); d = ImageDraw.Draw(im)
    for i, (k, v) in enumerate(rows):
        y = 6 + i * (sw + 6); d.text((6, y + 8), k, fill=(230, 220, 200))
        for j, c in enumerate(v): d.rectangle([lab + j * sw, y, lab + j * sw + sw - 3, y + sw - 1], fill=c)
    im.save(os.path.join(ROOT, "docs", "palette.png"))

def audit():
    allc = np.array([c for v in RAMPS.values() for c in v], float)
    print(f"{'asset':24s} {'on-palette':>10s}  (pixels within distance 28 of a palette colour)")
    for f in sorted(os.listdir(os.path.join(ROOT, "assets"))):
        if not f.endswith(".png") or " " in f: continue
        a = np.array(Image.open(os.path.join(ROOT, "assets", f)).convert("RGBA")).reshape(-1, 4)
        a = a[a[:, 3] > 0][:, :3].astype(float)
        if len(a) == 0: continue
        if len(a) > 40000: a = a[np.random.RandomState(1).choice(len(a), 40000, replace=False)]
        d = np.sqrt(((a[:, None, :] - allc[None]) ** 2).sum(-1)).min(1)
        print(f"{f:24s} {100 * (d < 28).mean():9.0f}%")

if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "audit": audit()
    else:
        write_js(); swatch(); print("wrote js/palette.js and docs/palette.png")
