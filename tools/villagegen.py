"""
Kuleana: the villagers, hand-pixelled in the hero's style (24x32 chibi frames, the shared outline and skin
colours; body rows 0..27, legs rows 28..31; front, back and side views and walking legs), so every one of
them can walk the island, be filmed in the cutscenes and fight beside you as a companion.

  chief   - Aliʻi Nohea, the chiefess of Kuleana. An elder of great dignity: silver hair in a high bun bound
            with a band of gold feathers, a lei hulu of gold and black feathers over her shoulders, a long
            holokū of deep indigo kapa printed with gold niho (shark-tooth) bands at the hem, a dot of kākau
            on her chin.
  builder - Pono, the builder. Broad and heavy-handed: a wide lauhala hat, a short beard, a red bandana at
            his throat, a sleeveless work vest of tan bark-cloth, a coil of olonā rope over one shoulder, a
            tool belt with a stone mallet, sturdy shorts.
  medic   - Lehua, the healer (a kahuna lāʻau lapaʻau). Long black hair to her waist, a red lehua blossom over
            her ear, a maile lei of glossy green leaves draped over her shoulders and down her front, a white
            kapa dress with a pale green leaf print, a satchel of herbs at her hip.
  warrior - Kekoa, the warrior. A crested mahiole helmet of red and gold feathers, a band of kākau across his
            eyes, a bare chest and arms tattooed in bands, a necklace of shark teeth, a red malo edged in gold.
  keeper  - Kahu Lā, the gatekeeper, walking (after js/ruins.js's still keeper): white hair and beard, a
            feathered ʻahuʻula cloak of hibiscus red with sun-gold crescents, a ti-leaf lei.
  vendor  - Makani the trader, walking (after the merchant in js/charart.js): a wide conical lauhala hat with
            a band, a vest, a tapa skirt.
Writes js/villageart.js (window.VILLART, with VILLART.frame(who, view, leg)) and a preview sheet.

Run:  python3 tools/villagegen.py [--preview out.png]
"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = {'o': [36, 24, 30], 'e': [22, 16, 22], 'm': [120, 62, 52], 'W1': [250, 248, 240]}

def legs_front(sk='S', s='s', k='k', d='d', x0=8, gap=1):
    a = '.' * x0
    return [
        [a + 'oSso.oSso' + '.' * (24 - x0 - 9), a + 'oSko.oSko' + '.' * (24 - x0 - 9), a + 'oddo.oddo' + '.' * (24 - x0 - 9), a + 'oooo.oooo' + '.' * (24 - x0 - 9)],
        [a + 'oSso.oSso' + '.' * (24 - x0 - 9), a + 'oddo.oSko' + '.' * (24 - x0 - 9), a + 'oooo.oddo' + '.' * (24 - x0 - 9), '.' * (x0 + 5) + 'oooo' + '.' * (24 - x0 - 9)],
        [a + 'oSso.oSso' + '.' * (24 - x0 - 9), a + 'oSko.oddo' + '.' * (24 - x0 - 9), a + 'oddo.oooo' + '.' * (24 - x0 - 9), a + 'oooo' + '.' * (24 - x0 - 4)],
    ]
SLEGS = [
    ["..........oSso..........", "..........oSko..........", "..........oddoo.........", "..........ooooo........."],
    [".........oSso.oSso......", "........oSko...oSko.....", "........oddoo..oddoo....", "........ooooo..ooooo...."],
    ["..........oSsoSso.......", "..........oSkSko........", "..........oddddoo.......", "..........ooooooo......."],
]

# ======================================================================== the chiefess, Aliʻi Nohea
CH = dict(BASE, **{
    's': [140, 88, 60], 'S': [104, 62, 44], 'k': [172, 116, 82], 'g': [30, 26, 34],
    'w': [226, 224, 220], 'W': [170, 166, 168], 'j': [255, 255, 250],
    'y': [238, 188, 62], 'Y': [176, 118, 30],
    'v': [44, 50, 104], 'V': [26, 28, 66], 'l': [72, 84, 150], 'q': [226, 182, 96], 'Q': [160, 116, 56],
    'd': [96, 60, 38], 't': [58, 34, 40],
})
CH_FRONT = [
    "........................",
    "..........oooo..........",
    ".........owwjwo.........",
    ".........owwwWo.........",
    "........oyYyyYyo........",
    ".......oowwwwwwoo.......",
    "......owwjjwwwwwWo......",
    ".....owwjwwwwwwwwWo.....",
    ".....owwwwwwwwwwwWo.....",
    ".....owwkkkkkkkkwWo.....",
    ".....owkkkkkkkkkkwo.....",
    ".....owkWWkkkkWWkWo.....",
    ".....oskkekkkkekkso.....",
    ".....oSkkekkkkekkSo.....",
    "......oSkkkmmkkkSo......",
    ".......ooSkktkSoo.......",
    ".........oSkkSo.........",
    "......ooyygyygyyoo......",
    ".....oyYyyyygyyyyYyo....",
    "....osoYgyyyyyyygYoso...",
    "....oskovvvlvvvvvVoko...",
    "....oskovllvvvvvvVoko...",
    "....oSsovlvvvvvvvVoSo...",
    "....oksovvvvvvvvvVoko...",
    ".....oovvvvvvvvvvVoo....",
    "......ovvqvvvvqvvVo.....",
    "......oqQqqQqqQqqQo.....",
    "......oVqVVqVVqVVVo.....",
]
CH_BACK = [
    "........................",
    "..........oooo..........",
    ".........owjwwo.........",
    ".........oWwwwo.........",
    "........oyYyyYyo........",
    ".......oowwwwwwoo.......",
    "......owwwwwwjjwwo......",
    ".....owwWwwwwwwjwwo.....",
    ".....owwwwwwwwwwwwo.....",
    ".....owwwwWwwwwwwwo.....",
    ".....owwwwwwwwWwwwo.....",
    ".....owwWwwwwwwwwWo.....",
    ".....owwwwwwwwwwwwo.....",
    "......owwwwwwwwwwo......",
    ".......oWwwwwwwWo.......",
    "........oSkkkkSo........",
    ".........oSSSSo.........",
    "......ooyygyygyyoo......",
    ".....oyYyyyyyyyyyYyo....",
    "....osoYyyyyyyyyyYoso...",
    "....oskovvvvvvvvvVoko...",
    "....oskovvvvvvvvvVoko...",
    "....oSsovvvvvvvvvVoSo...",
    "....oksovvvvvvvvvVoko...",
    ".....oovvvvvvvvvvVoo....",
    "......ovvvvvvvvvvVo.....",
    "......oqQqqQqqQqqQo.....",
    "......oVqVVqVVqVVVo.....",
]
CH_SIDE = [
    "........................",
    "..........oooo..........",
    ".........owwjwo.........",
    ".........owwwWo.........",
    "........oyYyyYyo........",
    "........owwwwwwoo.......",
    ".......owwwjjwwwwo......",
    "......owwwwwwwwwwWo.....",
    "......owwwwwwkkkkWo.....",
    "......owwwwwkkkkkko.....",
    "......owwwwWkkkWWko.....",
    "......owwwwSkkkkkeko....",
    "......owwwwSkkkkkeko....",
    ".......owwwSkkkkkkko....",
    "........owwoSkkkkmko....",
    ".........ooSSkktko......",
    "..........oSkkSo........",
    "........ooyyygyyoo......",
    ".......oyYyygyyyYyo.....",
    ".......oYyyyyyyyYYo.....",
    ".......ovvvvlvvvVVo.....",
    ".......ovlvvskkvVVo.....",
    ".......ovlvvsSkvVVo.....",
    ".......ovvvvvvvvVVo.....",
    ".......ovvvvvvvvVVo.....",
    ".......ovvqvvvqvVVo.....",
    ".......oqQqqQqqQqQo.....",
    ".......oVqVVqVVqVVo.....",
]
# her holokū reaches her ankles: below the hem only her feet show as she walks
CH_LEGS = [
    ["......oqQqqQqqQqqQo.....", "......oVVVVVVVVVVVo.....", "........oddo.oddo.......", "........oooo.oooo......."],
    ["......oqQqqQqqQqqQo.....", ".......oVVVVVVVVVVo.....", "........oddo..oddo......", "........oooo..oooo......"],
    ["......oqQqqQqqQqqQo.....", "......oVVVVVVVVVVo......", ".......oddo.oddo........", ".......oooo.oooo........"],
]
CH_SLEGS = [
    [".......oqQqqQqqQqQo.....", ".......oVVVVVVVVVVo.....", ".........oddddoo........", ".........ooooooo........"],
    [".......oqQqqQqqQqQo.....", "......oVVVVVVVVVVVo.....", "........oddo..oddoo.....", "........oooo..ooooo....."],
    [".......oqQqqQqqQqQo.....", ".......oVVVVVVVVVVo.....", ".........oddoddoo.......", ".........ooooooo........"],
]

# ======================================================================== the builder, Pono
PB = dict(BASE, **{
    's': [164, 102, 64], 'S': [122, 74, 46], 'k': [194, 134, 90], 'h': [40, 30, 34], 'H': [74, 60, 62],
    'a': [226, 194, 124], 'A': [184, 146, 84], 'z': [126, 92, 52], 'Z': [92, 64, 38],
    'r': [190, 50, 40], 'R': [130, 30, 30],
    'v': [176, 140, 92], 'V': [128, 98, 60], 'l': [208, 178, 124],
    'c': [214, 190, 132], 'C': [150, 124, 78],
    'u': [104, 66, 38], 'U': [70, 44, 28], 'G': [120, 118, 126], 'g': [80, 78, 90],
    'p': [70, 84, 104], 'P': [48, 56, 74], 'd': [92, 58, 34],
})
PB_FRONT = [
    "........................",
    "..........oooo..........",
    "........ooaaAAoo........",
    "......ooaaaaaaAAoo......",
    "...ooozzaaaaaaaAzzooo...",
    "..oaaaaaaaaaaaaaaaaAAo..",
    "..oAAaaaaaaaaaaaaaAAAo..",
    "...oozzzzzzzzzzzzzzoo...",
    ".....ohkkkkkkkkkkho.....",
    ".....ohkkkkkkkkkkho.....",
    ".....okhhkkkkkkhhko.....",
    ".....oskkekkkkekkso.....",
    ".....oSkkekkkkekkSo.....",
    ".....oShkkkkkkkkhSo.....",
    "......ohhhkmmkhhho......",
    ".......oohhhhhhoo.......",
    ".........oSkkSo.........",
    "....oooorrRrrRrroooo....",
    "...oskkovvvrrrvvvokkso..",
    "..oskkcovlvvvvvvVockkso.",
    "..oskcCovlvvvvvvVoCcsko.",
    "..oSkCcovvvvvvvvVocCkSo.",
    "..okkcCouuuGGuuuuoCckko.",
    "...ookkouuuGgUuuuokkoo..",
    "......oppppppPpppPo.....",
    "......opppPpppppPPo.....",
    "......oppPpo..oppPo.....",
    "......oPPPo....oPPo.....",
]
PB_BACK = [
    "........................",
    "..........oooo..........",
    "........ooAAaaoo........",
    "......ooAAaaaaaaoo......",
    "...ooozzAaaaaaaaazzooo..",
    "..oAAaaaaaaaaaaaaaaaao..",
    "..oAAAaaaaaaaaaaaaaaAo..",
    "...oozzzzzzzzzzzzzzoo...",
    ".....ohhhhhhhhhhhho.....",
    ".....ohhhHhhhhHhhho.....",
    ".....ohhhhhhhhhhhho.....",
    ".....ohhhhhhhhhhhho.....",
    ".....oShhhhhhhhhhSo.....",
    "......oShhhhhhhhSo......",
    ".......oSSSSSSSSo.......",
    "........oSkkkkSo........",
    ".........oSkkSo.........",
    "....oooorrRrrRrroooo....",
    "...oskkovvvvvvvvvokkso..",
    "..oskkcovvvvcvvvVockkso.",
    "..oskcCovvvcvvvvVoCcsko.",
    "..oSkCcovvcvvvvvVocCkSo.",
    "..okkcCouucuuuuuuoCckko.",
    "...ookkouUuuuuuUuokkoo..",
    "......oppppppPpppPo.....",
    "......opppPpppppPPo.....",
    "......oppPpo..oppPo.....",
    "......oPPPo....oPPo.....",
]
PB_SIDE = [
    "........................",
    "...........oooo.........",
    ".........ooaaAAoo.......",
    "........oaaaaaaAAo......",
    ".....ooozaaaaaaaAzooo...",
    "...oaaaaaaaaaaaaaaaaAAo.",
    "...oAAaaaaaaaaaaaaaAAAo.",
    "....oozzzzzzzzzzzzzzoo..",
    "......ohhhhkkkkkkkko....",
    "......ohhhhkkkkkkkko....",
    "......ohhhhkkkkhhhko....",
    "......ohhhhSkkkkkeko....",
    "......ohhhhSkkkkkekko...",
    ".......ohhhShkkkkkkko...",
    "........ooohhhkkmmho....",
    "..........oohhhhhoo.....",
    "...........oSkkSo.......",
    "........ooorrRrroo......",
    ".......ocCvvvvvvvVo.....",
    "......ocCcvlvvvvvVo.....",
    "......oCcCvlvsskvVo.....",
    "......ocCcvvvsSkvVo.....",
    ".......ouuuuGGuuuuo.....",
    ".......oUuuuGguuuUo.....",
    ".......oppppppPPpo......",
    ".......opppPpppPPo......",
    "........oppPppPPo.......",
    "........oPPPoPPPo.......",
]

# ======================================================================== the healer, Lehua
LH = dict(BASE, **{
    's': [176, 116, 80], 'S': [134, 84, 58], 'k': [206, 148, 106], 'h': [32, 24, 32], 'H': [62, 50, 66], 'j': [104, 92, 118],
    'r': [214, 44, 52], 'R': [150, 26, 40], 'y': [250, 214, 110],
    'g': [60, 132, 64], 'G': [36, 90, 44], 'n': [122, 190, 96],
    'w': [238, 232, 216], 'W': [196, 188, 170], 'p': [150, 196, 150],
    'u': [120, 80, 46], 'U': [84, 54, 30], 'd': [100, 64, 40],
})
LH_FRONT = [
    "........................",
    "..........oooo..........",
    "........oohhhhoo........",
    ".......ohhhjjhhho.......",
    "......ohhjjHhhhhho......",
    ".....ohhjHhhhhhhhho.....",
    "....rohhhhhhhhhhhhho....",
    "...rRrhhhhhhhhhhhhho....",
    "...oryhhkkkkkkkkhhho....",
    "....ohhkkkkkkkkkkhho....",
    "....ohkkhhkkkkhhkkho....",
    "....ohkkekkkkkkekkho....",
    "....ohSkekkkkkkekSho....",
    "....ohhSkkkmmkkkShho....",
    "....ohhooSkkkkSoohho....",
    "....ohho..oSkkSo.ohho...",
    "...ohhhoogggggggoohhho..",
    "...ohhognwwwwwwwngohho..",
    "...ohoskgnwwwwwwngksoho.",
    "...oho.skgwwpwwwgks.oho.",
    "...oho.okkgwwwwgko..oho.",
    "...ohho.owgnwwwngwo.oho.",
    "....oho.owwgwwgwwWuuo...",
    "....oho.owpwwwwwpWuUo...",
    ".....o..owwwwpwwwWoo....",
    "........owwwwwwwwWo.....",
    "........owpwwwwpwWo.....",
    "........oWwWwWwWwWo.....",
]
LH_BACK = [
    "........................",
    "..........oooo..........",
    "........oohhhhoo........",
    ".......ohhhhjjhho.......",
    "......ohhhhhHjjhho......",
    ".....ohhhhhhhhHjhho.....",
    "....ohhhhhhhhhhhhhhor...",
    "....ohhhhhhhhhhhhhhrRr..",
    "....ohhHhhhhhhhhhhhyro..",
    "....ohhhhhhhhhhhhhhho...",
    "....ohhhhhhHhhhhhhhho...",
    "....ohhhhhhhhhhhHhhho...",
    "....ohhHhhhhhhhhhhhho...",
    "....ohhhhhhhhhhhhhhho...",
    "....ohhhhhhHhhhhhhhho...",
    "....ohhhhhhhhhhhhhhho...",
    "....oohhhhhhhhhhhhhoo...",
    "...osohhhhhhhhhhhhhoso..",
    "...oskohhhhhHhhhhhoksoo.",
    "...oskohhhhhhhhhhhoks...",
    "...okkoohhhhhhhhhooko...",
    "....oo.owhhhhhhhhwoo....",
    "........owhhhhhhwWo.....",
    "........owwhhhhwwWo.....",
    "........owwwwwwwwWo.....",
    "........owwwwwwwwWo.....",
    "........owpwwwwpwWo.....",
    "........oWwWwWwWwWo.....",
]
LH_SIDE = [
    "........................",
    "..........oooo..........",
    "........oohhhhoo........",
    ".......ohhhhjjhho.......",
    "......ohhhhjjhhhho......",
    ".....ohhhhhhhhhhhho.....",
    "....ohhhhhhhhhhhhhho....",
    "....ohhhhrhhkkkkkkho....",
    "....ohhhrRrkkkkkkkho....",
    "....ohhhhykkkkhhkkko....",
    "....ohhhhhSkkkkkekko....",
    "....ohhhhhSkkkkkekko....",
    "....ohhhhhhSkkkkkkko....",
    "....ohhhhhhoSkkkkmko....",
    "....ohhhhhhooSkkkko.....",
    "....ohhhhhho.oSkkSo.....",
    "....ohhhhhhoggggggo.....",
    "....ohhhhhhgnwwwwgo.....",
    "....ohhhhhogwwwwskgo....",
    ".....ohhhhowwpwwsSgo....",
    ".....ohhhowwwwwwkkgo....",
    "......ohhoUuwwwwwgno....",
    "......ooouuuwwwwgwo.....",
    "........oUuwwpwwwo......",
    "........owwwwwwwwo......",
    "........owwwwwwwwo......",
    "........owpwwwwpwo......",
    "........oWwWwWwWwo......",
]
LH_LEGS = [
    ["........oWwWwWwWwWo.....", ".........oSso.oSso......", ".........oddo.oddo......", ".........oooo.oooo......"],
    ["........oWwWwWwWwWo.....", ".........oddo.oSso......", ".........oooo.oddo......", ".............oooo......."],
    ["........oWwWwWwWwWo.....", ".........oSso.oddo......", ".........oddo.oooo......", ".........oooo..........."],
]
LH_SLEGS = [
    ["........oWwWwWwWwo......", "..........oSso..........", "..........oddoo.........", "..........ooooo........."],
    ["........oWwWwWwWwo......", "........oSko...oSso.....", "........oddoo..oddoo....", "........ooooo..ooooo...."],
    ["........oWwWwWwWwo......", "..........oSkSko........", "..........oddddoo.......", "..........ooooooo......."],
]

# ======================================================================== the warrior, Kekoa
KK = dict(BASE, **{
    's': [150, 90, 56], 'S': [108, 62, 40], 'k': [180, 118, 76], 't': [44, 30, 36],
    'r': [200, 40, 36], 'R': [136, 24, 28], 'y': [244, 196, 64], 'Y': [184, 128, 34],
    'h': [26, 20, 26], 'n': [244, 240, 222], 'N': [190, 182, 160], 'c': [70, 44, 30],
    'q': [226, 196, 120], 'd': [80, 48, 30],
})
KK_FRONT = [
    "........................",
    "...........oo...........",
    "..........oyro..........",
    ".........oyrrro.........",
    ".......oooyrrrooo.......",
    "......orrryrrryrro......",
    ".....orrRryrrrryRrro....",
    ".....orRrryrrrryrRro....",
    ".....oyyyyyyyyyyyyyo....",
    ".....ookkkkkkkkkkkoo....",
    ".....otttttttttttttt....",
    ".....oSttnttttnttSo.....",
    ".....oskkekkkkekkso.....",
    ".....oSkkkkkkkkkkSo.....",
    "......oSkkkttkkkSo......",
    ".......ooSkkkkSoo.......",
    ".........oSkkSo.........",
    "...ooooSkknnnnkkSoooo...",
    "..oskkkkntNnnNtnkkkkso..",
    "..otttkkSkknnkkSkkttto..",
    "..oskkoSkkttttkkSokkso..",
    "..okttoSkktkktkkSottko..",
    "..oskkoSkkkkkkkkSokkso..",
    "...oooorrryyyyrrroooo...",
    "......orrRryyrRrro......",
    "......orrrryyrrrro......",
    "......oyrrro.orrryo.....",
    "......oyyyyo.oyyyyo.....",
]
KK_BACK = [
    "........................",
    "...........oo...........",
    "..........oyro..........",
    ".........oyrrro.........",
    ".......oooyrrrooo.......",
    "......orrryrrryrro......",
    ".....orrRryrrrryRrro....",
    ".....orRrryrrrryrRro....",
    ".....oyyyyyyyyyyyyyo....",
    ".....ohhhhhhhhhhhhho....",
    ".....ohhhhhhhhhhhhho....",
    ".....oShhhhhhhhhhhSo....",
    ".....oSkhhhhhhhhhkSo....",
    ".....oSkkkkkkkkkkkSo....",
    "......oSkkkkkkkkkSo.....",
    ".......ooSkkkkSoo.......",
    ".........oSkkSo.........",
    "...ooooSkkkkkkkkSoooo...",
    "..oskkkkkktttkkkkkkkso..",
    "..otttkkSkkktkkkSkkttto.",
    "..oskkoSkkktttkkSokkso..",
    "..okttoSkkkkkkkkSottko..",
    "..oskkoSkkkkkkkkSokkso..",
    "...oooorrrrrrrrrroooo...",
    "......orrRrrrrrRro......",
    "......orrrrrrrrrro......",
    "......oyrrro.orrryo.....",
    "......oyyyyo.oyyyyo.....",
]
KK_SIDE = [
    "........................",
    "..........oo............",
    ".........oyro...........",
    "........oryrrro.........",
    ".......orrryrrroo.......",
    "......orrrryrrrrro......",
    ".....orRrrryrrrrRro.....",
    ".....orRrrrryrrrrro.....",
    ".....oyyyyyyyyyyyyo.....",
    "......ohhhkkkkkkkko.....",
    "......ohhhttttttttto....",
    "......ohhhSttttnttto....",
    "......ohhhSkkkkkekko....",
    "......ohhhSkkkkkkkko....",
    ".......ohhSkkkkkkkko....",
    "........ooSSkkkkttko....",
    "..........oSkkkSoo......",
    "........ooSkknnSo.......",
    ".......okkkknnNkko......",
    ".......ottkkSkkSkko.....",
    ".......okkkSkttkkko.....",
    ".......ottkSkkkSkko.....",
    ".......okkkSkkkkkSo.....",
    ".......oorrryyyrrro.....",
    "........orrRyyrrRo......",
    "........orrryyrrro......",
    "........oyrrrrrryo......",
    "........oyyyyyyyyo......",
]

# ======================================================================== Kahu Lā walking
KL = dict(BASE, **{
    'w': [236, 232, 222], 'W': [184, 178, 170], 'k': [212, 160, 116], 'S': [150, 102, 72], 's': [184, 128, 90],
    'r': [214, 58, 60], 'R': [150, 34, 44], 'y': [250, 210, 96], 'Y': [210, 156, 52],
    'l': [110, 190, 90], 'L': [60, 130, 60], 't': [210, 186, 140], 'T': [170, 146, 108], 'd': [120, 80, 48],
})
KL_FRONT = [
    "........................",
    "..........oooo..........",
    ".........owwwwo.........",
    "........owwWWwwo........",
    ".......oowwwwwwoo.......",
    "......owwwWWWWwwwo......",
    ".....owwWwwwwwwwWwo.....",
    ".....owwwkkkkkkkkwwo....",
    ".....owkkkkkkkkkkkwo....",
    ".....owkeekkkkeekkwo....",
    ".....oSkkkkkkkkkkkSo....",
    ".....oSkwkkkkkkkwkSo....",
    "......okwwwkkkwwwko.....",
    "......owwwwwwwwwwwo.....",
    ".......owwwWwwwwwo......",
    "....oooyyowwwwwoyyooo...",
    "...oyyYyyLowwwoLyyYyyo..",
    "..orryYyyLLLlLLLyyYyrro.",
    "..orrrrrrrLLlLLrrrrrrro.",
    "..orrRrrrrrrrrrrrrRrrro.",
    "..orRRrrrrrrrrrrrrRRrro.",
    "..orRrrrrrrrrrrrrrrRrro.",
    "..orrrrrryrrrrryrrrrrro.",
    "..orrrrryyyrrryyyrrrrro.",
    "..orrrryyYyyryyYyyrrrro.",
    "...orryyYYyyyyyYYyyrro..",
    "...oyyyyyyyyyyyyyyyyyo..",
    "....otttttttttttttto....",
]
KL_BACK = [
    "........................",
    "..........oooo..........",
    ".........owwwwo.........",
    "........owwWWwwo........",
    ".......oowwwwwwoo.......",
    "......owwwWWWWwwwo......",
    ".....owwWwwwwwwwWwo.....",
    ".....owwwwwwwwwwwwwo....",
    ".....owwwwWwwwwwwwwo....",
    ".....owwwwwwwwwWwwwo....",
    ".....oWwwwwwwwwwwwWo....",
    ".....oWwwwwWwwwwwwWo....",
    "......oWwwwwwwwwwWo.....",
    "......oWwwwwwwwwwWo.....",
    ".......oWwwwwwwwWo......",
    "....oooyyoWWWWWoyyooo...",
    "...oyyYyyyyyyyyyyyYyyo..",
    "..orryYyyyyyyyyyyyYyrro.",
    "..orrrrrrrrrrrrrrrrrrro.",
    "..orrRrrrrryrrrrrrRrrro.",
    "..orRRrrrryyyrrrrrRRrro.",
    "..orRrrrryyYyyrrrrrRrro.",
    "..orrrrryyYYYyyrrrrrrro.",
    "..orrrrrryyYyyrrrrrrrro.",
    "..orrrrrrryyyrrrrrrrrro.",
    "...orrrrrrryrrrrrrrrro..",
    "...oyyyyyyyyyyyyyyyyyo..",
    "....otttttttttttttto....",
]
KL_SIDE = [
    "........................",
    "..........oooo..........",
    ".........owwwwo.........",
    "........owwwWwwo........",
    ".......owwwwwwwwo.......",
    "......owwwWWwwwwwo......",
    "......owwWwwwkkkkwo.....",
    "......owwwwwkkkkkkko....",
    "......owwwwkkkkkeekoo...",
    "......oWwwwSkkkkkkkko...",
    "......oWwwwSkkkkkkwko...",
    ".......oWwwSkkkwwwwo....",
    "........oWwwwwwwwwwo....",
    ".........oWwwwwwwwo.....",
    "..........oWwwwWWo......",
    "........ooyyowwoo.......",
    ".......oyyYyLLLyo.......",
    "......orryyyLLlyyo......",
    "......orrrrrrrrrrro.....",
    "......orrRrrrrrrrro.....",
    "......orRRrrrrrrrro.....",
    "......orRrrrrrrrrro.....",
    "......orrrrryrrrrro.....",
    "......orrrryyyrrrro.....",
    "......orrryyYyyrrro.....",
    "......orryyYYYyyrro.....",
    "......oyyyyyyyyyyyo.....",
    ".......otttttttttto.....",
]
KL_LEGS = [
    ["....otTtttTtttTtttTo....", ".....oooTTo..oTToo......", ".......oddo..oddo.......", ".......oooo..oooo......."],
    ["....otTtttTtttTtttTo....", ".....oooTTo..oTToo......", ".......oddo...oddo......", ".......oooo...oooo......"],
    ["....otTtttTtttTtttTo....", ".....oooTTo..oTToo......", "......oddo..oddo........", "......oooo..oooo........"],
]
KL_SLEGS = [
    [".......otTttTttTtto.....", ".........oTToTTo........", ".........oddddoo........", ".........ooooooo........"],
    [".......otTttTttTtto.....", "........oTTo..oTTo......", "........oddo..oddoo.....", "........oooo..ooooo....."],
    [".......otTttTttTtto.....", ".........oTTTTTo........", ".........oddoddoo.......", ".........ooooooo........"],
]

# ======================================================================== Makani walking (after the merchant)
MK = dict(BASE, **{
    'a': [232, 200, 130], 'A': [184, 146, 84], 'c': [196, 62, 46],
    's': [178, 114, 74], 'S': [138, 84, 56], 'k': [206, 142, 98], 'w': [250, 248, 240], 'p': [160, 70, 60],
    'v': [70, 120, 160], 'V': [44, 80, 116], 'b': [120, 74, 44], 't': [214, 186, 136], 'T': [168, 136, 92], 'h': [36, 30, 38], 'd': [96, 60, 38],
})
MK_FRONT = [
    "........................",
    "........................",
    "..........oooo..........",
    "........ooaaaaoo........",
    ".......oaaccaaaao.......",
    ".......oaaAAAAaao.......",
    "...ooooaaaaaaaaaaoooo...",
    "..oAaaaaaccaaaaaaaaaAo..",
    "..oAAAAaaaaaaaaaaAAAAo..",
    "...oooAAAAAAAAAAAAooo...",
    ".....ohhhhhhhhhhhho.....",
    ".....ohkwekkkkwekho.....",
    ".....ohkeekkkkeekho.....",
    ".....oSkpkkkkkkpkSo.....",
    "......oSkkkmmkkkSo......",
    "......oooSssssSooo......",
    ".........oSkkSo.........",
    ".....osoovvsssvvoso.....",
    "....oskovvvVvvvvvoko....",
    "....osSovVvvvvVvvoSo....",
    "....osSovvvvvvvVvoSo....",
    "....oksovVvvvvvvvoko....",
    "....oSsobbbbbbbbbbSo....",
    ".....ootttTTTttttoo.....",
    "......ottttTTttttTo.....",
    "......otTtttTTtttTo.....",
    "......oTTtTo.oTttTo.....",
    "......oo..o...o..oo.....",
]
MK_BACK = [
    "........................",
    "........................",
    "..........oooo..........",
    "........ooaaaaoo........",
    ".......oaaaaAAaao.......",
    ".......oaaAAAAaao.......",
    "...ooooaaaaaaaaaaoooo...",
    "..oAaaaaaaaaaaaaaaaaAo..",
    "..oAAAAaaaaaaaaaaAAAAo..",
    "...oooAAAAAAAAAAAAooo...",
    ".....ohhhhhhhhhhhho.....",
    ".....ohhhhhhhhhhhho.....",
    ".....ohhhhhhhhhhhho.....",
    ".....oShhhhhhhhhhSo.....",
    "......oSkkkkkkkkSo......",
    "......oooSssssSooo......",
    ".........oSkkSo.........",
    ".....osoovvvvvvvoso.....",
    "....oskovvvvvvvvvoko....",
    "....osSovvvvvvvvvoSo....",
    "....osSovvvvvvvvvoSo....",
    "....oksovvvvvvvvvoko....",
    "....oSsobbbbbbbbbbSo....",
    ".....ootttttTTtttoo.....",
    "......otttTttttttTo.....",
    "......otTtttTttttTo.....",
    "......oTTtTo.oTttTo.....",
    "......oo..o...o..oo.....",
]
MK_SIDE = [
    "........................",
    "........................",
    "..........oooo..........",
    "........ooaaaaoo........",
    ".......oaaaccaao........",
    ".......oaaAAAAao........",
    "...oooaaaaaaaaaaoooo....",
    "..oAaaaaaaaaccaaaaaAo...",
    "..oAAAaaaaaaaaaaAAAAo...",
    "...oooAAAAAAAAAAAoo.....",
    "......ohhhhhhkkkho......",
    "......ohhhhSkkwekko.....",
    "......ohhhhSkkeekko.....",
    "......ohhhhSkkkpkko.....",
    ".......ohhhSkkkmko......",
    "........oooSssso........",
    "..........oSkkSo........",
    "........ovvsssvvo.......",
    ".......ovvvvVvvvvo......",
    ".......ovVvvvssvvo......",
    ".......ovvvvvsSvvo......",
    ".......ovVvvvkkvvo......",
    ".......obbbbbbbbbo......",
    ".......otttTTTttto......",
    ".......ottttTTttto......",
    ".......otTtttTTtto......",
    "........oTTtTtTto.......",
    "........oo.o..oo........",
]

BAD = []
def check(name, rows, n):
    for i, r in enumerate(rows):
        if len(r) != 24: BAD.append((name, i, len(r), r))
    if len(rows) != n: BAD.append((name, 'rows', len(rows)))

OUT = {
    'chief': dict(pal=CH, front=CH_FRONT, back=CH_BACK, side=CH_SIDE, legs=CH_LEGS, slegs=CH_SLEGS),
    'builder': dict(pal=PB, front=PB_FRONT, back=PB_BACK, side=PB_SIDE, legs=legs_front(x0=7), slegs=SLEGS),
    'medic': dict(pal=LH, front=LH_FRONT, back=LH_BACK, side=LH_SIDE, legs=LH_LEGS, slegs=LH_SLEGS),
    'warrior': dict(pal=KK, front=KK_FRONT, back=KK_BACK, side=KK_SIDE, legs=legs_front(x0=7), slegs=SLEGS),
    'keeper': dict(pal=KL, front=KL_FRONT, back=KL_BACK, side=KL_SIDE, legs=KL_LEGS, slegs=KL_SLEGS),
    'vendor': dict(pal=MK, front=MK_FRONT, back=MK_BACK, side=MK_SIDE, legs=legs_front(x0=7), slegs=SLEGS),
}
for who, d in OUT.items():
    for v in ('front', 'back', 'side'): check(who + '.' + v, d[v], 28)
    for k, f in enumerate(d['legs']): check(who + '.legs' + str(k), f, 4)
    for k, f in enumerate(d['slegs']): check(who + '.slegs' + str(k), f, 4)
    used = set(''.join(''.join(d[v]) for v in ('front', 'back', 'side')) + ''.join(''.join(f) for f in d['legs'] + d['slegs']))
    for ch in used:
        if ch != '.' and ch not in d['pal']: BAD.append((who, 'colour', ch))
for b in BAD: print(b)
assert not BAD
for d in OUT.values(): d['pal'] = {k: v for k, v in d['pal'].items() if len(k) == 1}

FRAME_JS = r"""// a frame: who, a view (front/back/side), a leg frame (0 still, 1-2 walking); dim > 0 darkens it toward night
(function () {
  const C = {};
  VILLART.frame = function (who, view, leg, dim) {
    const key = who + view + (leg || 0) + ":" + (dim || 0); if (C[key]) return C[key];
    const d = VILLART[who], side = view === "side", rows = (d[view] || d.front).concat((side ? d.slegs : d.legs)[leg || 0]);
    let pal = d.pal;
    if (dim) { pal = {}; for (const ch in d.pal) { const c = d.pal[ch]; pal[ch] = ch === "o" ? c : [c[0] * (1 - dim * 0.62) + 4 * dim, c[1] * (1 - dim * 0.66) + 8 * dim, c[2] * (1 - dim * 0.55) + 22 * dim].map(Math.round); } }
    const [cv, x] = K.canvas(24, 32); K.pixmap(x, rows, pal, 0, 0, false, 24); return (C[key] = cv);
  };
})();"""
js = ['// The villagers of Kuleana, hand-pixelled in the hero\'s style; made by tools/villagegen.py (do not edit by hand).',
      '// 24x32 frames: body rows 0..27, legs rows 28..31; front, back and side views, three leg frames each.',
      'window.VILLART = ' + json.dumps(OUT, separators=(',', ':')) + ';',
      FRAME_JS]
open(os.path.join(ROOT, 'js', 'villageart.js'), 'w').write('\n'.join(js) + '\n')

if '--preview' in sys.argv:
    from PIL import Image
    out = sys.argv[sys.argv.index('--preview') + 1]
    rows_out = []
    for who, d in OUT.items():
        fr = []
        for view in ('front', 'back', 'side'):
            legs = d['slegs'] if view == 'side' else d['legs']
            for li in range(3 if view != 'back' else 1): fr.append(d[view] + legs[li])
        rows_out.append((d['pal'], fr))
    S = 5; W = max(len(f) for _, f in rows_out)
    im = Image.new('RGB', (W * 26 * S, len(rows_out) * 34 * S), (86, 120, 70))
    for j, (pal, frames) in enumerate(rows_out):
        for i, rows in enumerate(frames):
            for y, r in enumerate(rows):
                for x, ch in enumerate(r):
                    if ch == '.': continue
                    c = tuple(pal[ch])
                    for yy in range(S):
                        for xx in range(S): im.putpixel(((i * 26 + 1 + x) * S + xx, (j * 34 + 1 + y) * S + yy), c)
    im.save(out)
