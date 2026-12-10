"""
Kuleana: the hand-pixelled NPCs rescued later in the game, in the hero's style (24x32 chibi frames, the shared
outline and skin colours, body rows 0..27, legs rows 28..31):
  Kawika - the photographer and explorer (rescued from the Turning Heart). A wide lauhala hat with a red
           band and a pueo feather, a weathered olive field shirt with its sleeves rolled, a box camera on a
           strap at his chest (black, a brass-ringed lens), a satchel slung across him, khaki shorts, sandals.
  Kaimi  - the keeper of the machine (rescued from the Obsidian Catacombs). An old woman, quick and bright:
           white hair in a high bun skewered with two koa pins, a pearl-shell loupe over one eye on a brass
           arm, a deep blue kapa dress with a white zig-zag hem, a leather work apron of pockets full of tools,
           brass bangles, a measuring cord over her shoulder.
Writes js/npcart.js (window.NPCART) and a preview sheet (run with --preview <path>).

Run:  python3 tools/npcgen.py [--preview out.png]
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = {
    'o': [36, 24, 30], 'e': [22, 16, 22], 'm': [120, 62, 52], 'W': [250, 248, 240],
}

# ======================================================================== Kawika
KW = dict(BASE, **{
    'h': [34, 28, 36], 'H': [64, 54, 70],
    's': [164, 104, 66], 'S': [124, 76, 50], 'k': [194, 134, 90],
    'a': [226, 194, 124], 'A': [184, 146, 84], 'z': [126, 92, 52], 'Z': [92, 64, 38],
    'r': [182, 46, 40], 'R': [126, 30, 32],
    'f': [236, 226, 204], 'F': [120, 96, 74],
    'v': [104, 116, 74], 'V': [70, 82, 52], 'l': [140, 152, 100], 'b': [214, 200, 160],
    'g': [30, 30, 38], 'G': [74, 76, 90], 'n': [120, 176, 196], 'N': [200, 236, 244], 'y': [220, 176, 84],
    'c': [94, 56, 34], 'u': [146, 94, 52], 'U': [104, 64, 36],
    'q': [180, 154, 112], 'Q': [138, 114, 82], 'd': [86, 54, 34],
})
KW_FRONT = [
    "........................",
    "..........oooo..........",
    ".........oaaAAo.....of..",
    "........oaaaAAAo...ofF..",
    "........oaaaaAAo..ofF...",
    "........orrrrrRo.ofF....",
    "...oooooaaaaaaAzoFFoo...",
    "..oaaaaaaaaaaaaaaaaAAo..",
    "..oAaaaaaaaaaaaaaaAAAo..",
    "...oozzzzzzzzzzzzzzoo...",
    ".....ohZZZZZZZZZZho.....",
    ".....ohSkkkkkkkkShho....",
    ".....oskkekkkkekkso.....",
    ".....oSkkekkkkekkSo.....",
    "......oSkkkmmkkkSo......",
    ".......ooSkkkkSoo.......",
    ".........oSkkSo.........",
    "......ovvbvSSvbvvo......",
    "....oovlvvcvvcvvVVoo....",
    "...oslvlvvvcgcvvvVVso...",
    "...oklvlvvogGgovvVVko...",
    "...oklvlvvoGnGovvVcko...",
    "...oskvvvvogggovvcVso...",
    "....okvvvvvooovvcVVko...",
    "....oSoouuuuuuuucuoSo...",
    ".......oqqqqQcqqqQo.....",
    ".......oqqqQqqqqqQo.....",
    ".......oqqQo..oqqQo.....",
]
KW_BACK = [
    "........................",
    "..........oooo..........",
    ".........oAAaao.....of..",
    "........oAAAaaao...ofF..",
    "........oAAaaaao..ofF...",
    "........oRrrrrro.ofF....",
    "...oooozAaaaaaaoFFoo....",
    "..oAAaaaaaaaaaaaaaaaao..",
    "..oAAAaaaaaaaaaaaaaaAo..",
    "...oozzzzzzzzzzzzzzoo...",
    ".....ohhhhhhhhhhhho.....",
    ".....ohhhHhhhhHhhho.....",
    ".....ohhhhhhhhhhhho.....",
    "......ohhhhhhhhhho......",
    ".......oShhhhhhSo.......",
    "........oSSSSSSo........",
    ".........oSSSSo.........",
    "......ovvvvvvvvvvo......",
    "....oovvcvvvvvvvVVoo....",
    "...osvvvvcvvvvvvvVVso...",
    "...okvvvvvcvvvvvvVVko...",
    "...okvvvvvvcvvvvvVVko...",
    "...osvvvvvvvcvvvVVVso...",
    "....okvvvvvvvcvVVko.....",
    "....oSoouuuuuuucUoSo....",
    ".......oqqqqqqcuuUo.....",
    ".......oqqqQqqouUUo.....",
    ".......oqqQo..oqqQo.....",
]
KW_SIDE = [
    "........................",
    "..........oooo..........",
    ".........oaaAAo.........",
    "........oaaaAAAo........",
    "....of..oaaaaAAo........",
    "...ofF..orrrrrRo........",
    "....oFFoaaaaaaAzoooo....",
    ".....oaaaaaaaaaaaaaAAo..",
    "...oaaaaaaaaaaaaaaaAAo..",
    "....oozzzzzzzzzzzzzoo...",
    "......ohhhZZZZZZZZo.....",
    "......ohhhhkkkkkkko.....",
    "......ohhhhkkkkhhko.....",
    "......ohhhSkkkkkeko.....",
    "......ohhhSkkkkkekko....",
    ".......ohhSkkkkkkkko....",
    "........ooSSkkkkmko.....",
    ".........oSkkkSoo.......",
    "........ovvSkkvo........",
    ".......ovvvvvvvvo.......",
    ".......ovlvvvvvcGgo.....",
    ".......ovlvvvvcgGNo.....",
    ".......okllvvvogGno.....",
    ".......oskvvvvvogoo.....",
    ".......osuuuuucuuo......",
    ".......oUqqqqqcqqo......",
    "........oqqqqqqqo.......",
    "........oqqQqqqQo.......",
]
# legs: rows 28..31; front frames (still, step left, step right) and side frames (still, stride, passing)
KW_LEGS = [
    ["........oSso.oSso.......", "........oSko.oSko.......", "........oddo.oddo.......", "........oooo.oooo......."],
    ["........oSso.oSso.......", "........oddo.oSko.......", "........oooo.oddo.......", ".............oooo......."],
    ["........oSso.oSso.......", "........oSko.oddo.......", "........oddo.oooo.......", "........oooo............"],
]
KW_SLEGS = [
    ["..........oSso..........", "..........oSko..........", "..........oddoo.........", "..........ooooo........."],
    [".........oSso.oSso......", "........oSko...oSko.....", "........oddoo..oddoo....", "........ooooo..ooooo...."],
    ["..........oSsoSso.......", "..........oSkSko........", "..........oddddoo.......", "..........ooooooo......."],
]
# raising the camera to his eye (side view, both hands on it, the lens forward)
KW_SHOOT = [r for r in KW_SIDE]
KW_SHOOT[12] = "......ohhhhkkkkgggo....."
KW_SHOOT[13] = "......ohhhSkkkgGGGgo...."
KW_SHOOT[14] = "......ohhhSkkkgGnNgo...."
KW_SHOOT[15] = ".......ohhSkkkgGnngo...."
KW_SHOOT[16] = "........ooSSkkkgggo....."
KW_SHOOT[17] = ".........oSkkkoSkko....."
KW_SHOOT[18] = "........ovvSkkvokko....."
KW_SHOOT[19] = ".......ovvvvvvvkko......"
KW_SHOOT[20] = ".......ovlvvvvvvvo......"
KW_SHOOT[21] = ".......ovlvvvvvcvo......"
KW_SHOOT[22] = ".......okllvvvcvvo......"
KW_SHOOT[23] = ".......oskvvvcvvvo......"

# ======================================================================== Kaimi
KM = dict(BASE, **{
    'h': [196, 192, 186], 'H': [228, 226, 220], 'j': [252, 252, 248], 'x': [140, 134, 132],
    's': [150, 96, 66], 'S': [112, 68, 48], 'k': [180, 124, 88],
    'p': [126, 82, 46], 'P': [86, 52, 30],
    'y': [228, 184, 84], 'Y': [160, 118, 46], 'n': [196, 226, 226], 'N': [248, 252, 246],
    'v': [44, 62, 120], 'V': [28, 38, 80], 'l': [72, 98, 164], 'w': [236, 230, 210],
    'u': [128, 80, 46], 'U': [92, 54, 30], 'b': [168, 112, 66],
    'g': [150, 160, 176], 'G': [86, 92, 108], 'r': [196, 62, 42], 'c': [210, 190, 140], 'd': [96, 60, 38],
})
KM_FRONT = [
    "........................",
    "...........oo...........",
    "........o.ohho.o........",
    ".........pojjhop........",
    "..........ohHho.........",
    "........oohHHhhoo.......",
    ".......ohjjHHHhhho......",
    "......ohjHHhhhhhhho.....",
    "......ohHhhhhhhhhxo.....",
    "......ohhkkkkkkkkho.....",
    "......ohkxxkkkkxxko.....",
    "......oskekkkkyyyko.....",
    "......oSkekkkyNnnyo.....",
    "......oSkkkkkkynnyo.....",
    ".......oSkkmmkkyyo......",
    "........ooSkkSoo........",
    ".........oSkkSo.........",
    ".......ovvwvvvvvvo......",
    ".....oovvcuuuuuuvVoo....",
    "....osvvcuubuubuuvVso...",
    "....okvcvugUugUuuvVko...",
    "....oyvcvuuuuuuuuvVyo...",
    "....oscvvuubbuubuvVso...",
    "....okvvvuuuuuuuuvVko...",
    ".....oovvuuuuuuuuVoo....",
    "......ovvvUuuuuUvVVo....",
    "......owvwvwvwvwvwVo....",
    "......oVwVwVwVwVwVwo....",
]
KM_BACK = [
    "........................",
    "...........oo...........",
    "........o.ohho.o........",
    ".........pohhjop........",
    "..........ohHho.........",
    "........oohhHHhoo.......",
    ".......ohhhHHjjhho......",
    "......ohhhhHHhhjho......",
    "......ohhhhhhhhhhho.....",
    "......ohhhhxhhhhhho.....",
    "......ohhhhhxhhhhho.....",
    "......ohxhhhhhhhhho.....",
    ".......ohhhhhhhhho......",
    ".......oShhhhhhhSo......",
    "........oSSSSSSSo.......",
    ".........oSSSSSo........",
    ".........oSkkSo.........",
    ".......ovvvvvvvvvo......",
    ".....oovvvuvvvuvvVoo....",
    "....osvvvvvuvuvvvvVso...",
    "....okvvvvvvuvvvvvVko...",
    "....oyvvvvvuvuvvvvVyo...",
    "....osvvvvuvvvuvvvVso...",
    "....okvvvvvvvvvvvvVko...",
    ".....oovvvvvvvvvvVoo....",
    "......ovvvvvvvvvVVo.....",
    "......owvwvwvwvwvwVo....",
    "......oVwVwVwVwVwVwo....",
]
KM_SIDE = [
    "........................",
    "...........oo...........",
    ".........oohhoo.........",
    "........pojjhhop........",
    ".........ohHHho.........",
    "........ohhHHhho........",
    ".......ohjjHHhhho.......",
    "......ohjHHhhhhhho......",
    "......ohHhhhhhxkko......",
    "......ohhhhhhkkkko......",
    "......ohhhhhkxxkko......",
    "......ohhhhSkkyyyo......",
    "......ohhhhSkyNnnyo.....",
    "......ohhhhSkkynnyo.....",
    ".......ohhhSkkkyyko.....",
    "........oohSkkmko.......",
    ".........oSkkSoo........",
    "........ovvSkkvo........",
    ".......ovvvvuuuuo.......",
    ".......ovlvvubuuo.......",
    ".......ovlvvugUuo.......",
    ".......oylvvuuuuo.......",
    ".......oslvvubuuo.......",
    ".......okvvvuuuuo.......",
    ".......ovvvvuuuuo.......",
    ".......ovvvvUuuUo.......",
    ".......owvwvwvwvo.......",
    ".......oVwVwVwVwo.......",
]
KM_LEGS = [
    ["........oSso.oSso.......", "........oSko.oSko.......", "........oddo.oddo.......", "........oooo.oooo......."],
    ["........oSso.oSso.......", "........oddo.oSko.......", "........oooo.oddo.......", ".............oooo......."],
    ["........oSso.oSso.......", "........oSko.oddo.......", "........oddo.oooo.......", "........oooo............"],
]
KM_SLEGS = KW_SLEGS
# at the bench: her front, both forearms forward onto the work (drawn over the apron), the loupe down
KM_WORK = [r for r in KM_FRONT]
KM_WORK[19] = "....osvvcuubuubuuvVso..."
KM_WORK[20] = "....okkcvugUugUuuvkko..."
KM_WORK[21] = "....oykkkuuuuuuukkkyo..."
KM_WORK[22] = ".....okkkkuuuuukkkko...."

# ======================================================================== Nalu
# the fisherman (comes to the rebuilt canoe landing): an old man, lean and dark from the sun, short white hair and a
# clipped white beard, a blue-and-white palaka shirt (the plantation check) with the sleeves short, a bone makau
# (fishhook) on a cord at his throat, a rope belt, khaki trousers rolled to the shin, bare feet
NA = dict(BASE, **{
    'h': [214, 212, 206], 'H': [244, 242, 236], 'x': [150, 146, 142], 'j': [226, 224, 218],
    's': [146, 92, 58], 'S': [108, 66, 42], 'k': [178, 120, 80],
    'P': [40, 66, 124], 'p': [26, 42, 86], 'w': [222, 228, 236], 'q': [150, 164, 190],
    'y': [240, 230, 204], 'c': [70, 48, 34], 'r': [168, 136, 88],
    'a': [196, 176, 128], 'A': [150, 132, 92], 'b': [220, 206, 166], 'd': [120, 74, 50],
})
def R(left, body): return '.' * left + body + '.' * (24 - left - len(body))
def palaka(rows):
    # the check: white threads every third pixel across, every other down, on a deep blue; darker toward his right
    out = []
    for y, r in enumerate(rows):
        t = ''
        for x, ch in enumerate(r):
            if ch != 'Q': t += ch; continue
            white = (x % 2 == 0) if y % 3 == 0 else (x % 3 == 0)
            t += ('q' if x >= 15 else 'w') if white else ('p' if x >= 15 else 'P')
        out.append(t)
    return out
NA_FRONT = palaka([
    R(0, ''), R(0, ''), R(10, 'oooo'), R(8, 'oohHHhoo'), R(7, 'ohHHHhhhho'), R(6, 'ohHhhhhhhhho'),
    R(6, 'ohxkkkkkkxho'), R(6, 'oxkkkkkkkkxo'), R(6, 'oskHHkkHHkSo'), R(6, 'oskekkkkekSo'), R(6, 'oskkkkkkkkSo'),
    R(6, 'oSkkkSSkkkSo'), R(6, 'ojjjjmmjjjjo'), R(7, 'ojjjjjjjjo'), R(8, 'ojjjjjjo'), R(9, 'oojjoo'), R(9, 'oSkkSo'),
    R(6, 'ooQQQskQQQoo'), R(5, 'oQQQQsyskQQQQo'), R(4, 'oQQQQQQcyQQQQQQo'), R(4, 'oQQQQQQQyQQQQQQo'),
    R(4, 'osQQQQQQQQQQQQso'), R(4, 'okQQQQQQQQQQQQko'), R(4, 'okQQQQQQQQQQQQko'), R(4, 'osSoQQQQQQQQoSso'),
    R(7, 'orrrrrrrro'), R(7, 'oaaaAAaaao'), R(7, 'oaaAooAaao'),
])
NA_BACK = palaka([
    R(0, ''), R(0, ''), R(10, 'oooo'), R(8, 'oohHHhoo'), R(7, 'ohHHHhhhho'), R(6, 'ohHhhhhhhhho'),
    R(6, 'ohhhhhhhhhxo'), R(6, 'ohhhhhhhhhxo'), R(6, 'ohhhhhhhhxxo'), R(6, 'ohhhhhhhhhxo'), R(6, 'oxhhhhhhhhxo'),
    R(6, 'oSxhhhhhhxSo'), R(6, 'ojSxxxxxxSjo'), R(7, 'ojSSSSSSjo'), R(8, 'ooSSSSoo'), R(9, 'oSSSSo'), R(9, 'oSkkSo'),
    R(6, 'ooQQQQQQQQoo'), R(5, 'oQQQQQQQQQQQQo'), R(4, 'oQQQQQQQQQQQQQQo'), R(4, 'oQQQQQQQQQQQQQQo'),
    R(4, 'osQQQQQQQQQQQQso'), R(4, 'okQQQQQQQQQQQQko'), R(4, 'okQQQQQQQQQQQQko'), R(4, 'osSoQQQQQQQQoSso'),
    R(7, 'orrrrrrrro'), R(7, 'oaaaAAaaao'), R(7, 'oaaAooAaao'),
])
NA_SIDE = palaka([
    R(0, ''), R(0, ''), R(10, 'oooo'), R(8, 'oohHHhoo'), R(7, 'ohHHHhhhho'), R(6, 'ohHhhhhhhhho'),
    R(6, 'ohhhhhxkkkko'), R(6, 'ohhhhxkkkkko'), R(6, 'ohhhhxkHHkko'), R(6, 'ohhhhSkkkeko'), R(6, 'ohhhhSkkkkkko'),
    R(6, 'oxhhhSkkkkSo'), R(6, 'oxhhjjjjmjjo'), R(7, 'oxhjjjjjjjo'), R(8, 'oojjjjjjo'), R(9, 'oSjjjoo'), R(9, 'oSkkSo'),
    R(8, 'oQQskQQo'), R(7, 'oQQQQsyQQo'), R(7, 'oQQQQQcyQo'), R(7, 'oQQQQQQQQo'),
    R(7, 'oQsQQQQQQo'), R(7, 'oQkQQQQQQo'), R(7, 'oQkQQQQQQo'), R(7, 'oQSsQQQQQo'),
    R(8, 'orrrrrro'), R(8, 'oaaaAaao'), R(8, 'oaaAaaAo'),
])
# trousers rolled to the shin: the cuff, then bare legs and feet
NA_LEGS = [[f[0].replace('S', 'b').replace('s', 'b')] + f[1:] for f in KW_LEGS]
NA_SLEGS = [[f[0].replace('S', 'b').replace('s', 'b')] + f[1:] for f in KW_SLEGS]

BAD = []
def check(name, rows, n):
    for i, r in enumerate(rows):
        if len(r) != 24: BAD.append((name, i, len(r), r))
    if len(rows) != n: BAD.append((name, 'rows', len(rows)))
for nm, rows in [('KW_FRONT', KW_FRONT), ('KW_BACK', KW_BACK), ('KW_SIDE', KW_SIDE), ('KW_SHOOT', KW_SHOOT), ('KM_FRONT', KM_FRONT), ('KM_BACK', KM_BACK), ('KM_SIDE', KM_SIDE), ('KM_WORK', KM_WORK), ('NA_FRONT', NA_FRONT), ('NA_BACK', NA_BACK), ('NA_SIDE', NA_SIDE)]:
    check(nm, rows, 28)
for nm, L in [('KW_LEGS', KW_LEGS), ('KW_SLEGS', KW_SLEGS), ('KM_LEGS', KM_LEGS)]:
    for k, f in enumerate(L): check(nm + str(k), f, 4)
for b in BAD: print(b)
assert not BAD

FRAME_JS = r"""// a frame: who, a view (front/back/side, or a pose), a leg frame (0 still, 1-2 walking); dim > 0 darkens it
// toward the night (for the Star Cave, where the only light is the pool's)
(function () {
  const C = {};
  NPCART.frame = function (who, view, leg, dim) {
    const key = who + view + (leg || 0) + ":" + (dim || 0); if (C[key]) return C[key];
    const d = NPCART[who], side = view === "side" || view === "shoot", rows = (d[view] || d.front).concat((side ? d.slegs : d.legs)[leg || 0]);
    let pal = d.pal;
    if (dim) { pal = {}; for (const ch in d.pal) { const c = d.pal[ch], red = c[0] > c[1] * 1.6 && c[0] > 120; pal[ch] = ch === "o" ? c : [c[0] * (1 - dim * (red ? 0.35 : 0.62)) + 4 * dim, c[1] * (1 - dim * 0.66) + 8 * dim, c[2] * (1 - dim * 0.55) + 22 * dim].map(Math.round); } }
    const [cv, x] = K.canvas(24, 32); K.pixmap(x, rows, pal, 0, 0, false, 24); return (C[key] = cv);
  };
})();"""
OUT = {
    'kawika': dict(pal=KW, front=KW_FRONT, back=KW_BACK, side=KW_SIDE, shoot=KW_SHOOT, legs=KW_LEGS, slegs=KW_SLEGS),
    'kaimi': dict(pal=KM, front=KM_FRONT, back=KM_BACK, side=KM_SIDE, work=KM_WORK, legs=KM_LEGS, slegs=KM_SLEGS),
    'nalu': dict(pal=NA, front=NA_FRONT, back=NA_BACK, side=NA_SIDE, legs=NA_LEGS, slegs=NA_SLEGS),
}
js = ['// Hand-pixelled NPCs (Kawika the photographer, Kaʻimi the keeper of the machine, Nalu the fisherman), made by tools/npcgen.py.',
      '// 24x32 frames in the hero\'s style: body rows 0..27, legs rows 28..31.',
      'window.NPCART = ' + json.dumps(OUT, separators=(',', ':')) + ';',
      FRAME_JS]
open(os.path.join(ROOT, 'js', 'npcart.js'), 'w').write('\n'.join(js) + '\n')

if '--preview' in sys.argv:
    from PIL import Image
    out = sys.argv[sys.argv.index('--preview') + 1]
    frames = []
    for who in ('kawika', 'kaimi', 'nalu'):
        d = OUT[who]
        for view in ('front', 'back', 'side') + (('shoot',) if who == 'kawika' else ('work',) if who == 'kaimi' else ()):
            legs = d['slegs'] if view in ('side', 'shoot') else d['legs']
            for li in range(3 if view in ('front', 'side') else 1):
                frames.append((d['pal'], d[view] + legs[li]))
    S = 8; im = Image.new('RGB', (len(frames) * 26 * S, 34 * S), (70, 90, 80))
    for i, (pal, rows) in enumerate(frames):
        for y, r in enumerate(rows):
            for x, ch in enumerate(r):
                if ch == '.' or ch not in pal: continue
                for yy in range(S):
                    for xx in range(S): im.putpixel(((i * 26 + 1 + x) * S + xx, (1 + y) * S + yy), tuple(pal[ch]))
    im.save(out)
