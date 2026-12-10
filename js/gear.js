// Gear: elemental shards, armour and cloth sets, the forge's recipes, and the village.
//
// Shards: creatures of an element sometimes drop a shard of it (somewhat rare). Three shards of an
// element can be forged into that element's weapon, or woven into its cloth set, at Kamaka's forge.
//
// Armour: one suit is worn at a time (Settings > Gear, or the armour stand in the forge).
//   - Six suits of battle armour, one won at the end of each zone, each a step up for its stage.
//   - Nine elemental cloth sets (three shards each), lighter, each with its element's gift.
//
// Village: buildings on the island, on staked plots. Rescuing someone can raise one (the smith raises
// the forge); later, buildings will be built by the player.
(function () {
  const Gear = (window.Gear = {});

  // ---------------------------------------------------------------- elements
  Gear.ELEMENTS = {
    tribal: { name: "Tribal", col: "#f2b45e", glow: "242,180,94", weapon: "kakau", cloth: "cloth_tribal" },
    fire: { name: "Fire", col: "#ff8a3a", glow: "255,138,58", weapon: "heel", cloth: "cloth_fire" },
    water: { name: "Water", col: "#5ab8ff", glow: "90,184,255", weapon: "tide", cloth: "cloth_water" },
    glow: { name: "Glowing water", col: "#5af2e8", glow: "90,242,232", weapon: "glowtide", cloth: "cloth_glow" },
    blood: { name: "Blood", col: "#ff5a6a", glow: "255,90,106", weapon: "fangs", cloth: "cloth_blood" },
    storm: { name: "Storm", col: "#a8c4ff", glow: "168,196,255", weapon: "storm", cloth: "cloth_storm" },
    celestial: { name: "Celestial", col: "#c8b4ff", glow: "200,180,255", weapon: "starfall", cloth: "cloth_celestial" },
    life: { name: "Life", col: "#7ad860", glow: "122,216,96", weapon: "maul", cloth: "cloth_life" },
    earth: { name: "Stone", col: "#d8c49a", glow: "216,196,154", weapon: "stone", cloth: "cloth_earth" },
    // plasma is every element at once: no creature carries it and it has no shard (see Gear.ORDER)
    plasma: { name: "Plasma", col: "#f4f6ff", glow: "255,255,255", weapon: "lua", cloth: "cloth_plasma" },
  };
  Gear.ORDER = ["tribal", "fire", "life", "water", "storm", "glow", "blood", "celestial", "earth"];
  // which creatures carry which element. Fire is kept for the first land and for the magma of the fifth; the
  // flyers and the sky-callers carry storm; the catacombs' dead are blood; celestial is not carried by any yet
  Gear.ELEMENT_OF = { firedancer: "fire", firegecko: "fire", wisp: "fire", hive: "fire", vine: "life", hydra: "life", snake: "life", gecko: "earth", runner: "earth",
    crab: "water", spitcrab: "water", shark: "water", bigshark: "water", spidercrab: "water", tshark: "water", ray: "storm", giantray: "storm", pueo: "storm", spear: "tribal", dart: "tribal", brute: "tribal",
    sentinel: "tribal", kahuna: "storm", moo: "water", mooalii: "water", kanapi: "glow", lantern: "glow", nest: "glow", broodhive: "glow", mite: "glow", kanapinui: "glow",
    kahuli: "life", hulinui: "earth", iole: "earth", huila: "earth", lewa: "storm", aka: "blood", puaa: "earth", anaana: "blood", anaanashade: "blood", lionsmane: "glow",
    rayling: "storm", mootail: "water", glowwisp: "glow", revenant: "blood", scarab: "blood", scarabball: "blood", python: "earth", stalker: "storm", umbra: "glow", orrery: "glow", goblinshark: "water", cursedmanta: "storm", triton: "water", oarfish: "glow", nautilus: "water", bloodbat: "blood", duelist: "tribal" };
  Gear.DROP = 0.1;               // a shard is a find, not a given (and each land's first clear guarantees one)
  Gear.dropChance = () => Gear.DROP * (S.charms.luck ? 2 : 1);
  Gear.WEAPON_EL = {};
  for (const [k, e] of Object.entries(Gear.ELEMENTS)) Gear.WEAPON_EL[e.weapon] = k;
  Gear.WEAPON_EL.heel = "fire";

  // ---------------------------------------------------------------- armour
  // stats: hp (extra hit points, 2 per heart), block (chance to turn a blow aside), speed, rollCd
  // (roll cooldown multiplier), kb (knockback multiplier), crit, el / elMul (bonus for that element's
  // weapons), momMul, startMom, regen (seconds per heal), lifesteal (hits per heal), chain (storm arc
  // chance), waterWalk, immune (hazards it ignores), fireSoak (fire blows deal 1 less).
  // pal: the vest's colours on the hero.
  Gear.ARMOR = {
    kapa: { name: "Kapa Wrap", tier: 1, src: "Zone 1, second land", desc: "Layers of beaten bark-cloth.", hp: 2, pal: { v: [196, 170, 130], V: [140, 110, 80], l: [232, 216, 184] } },
    lauhala: { name: "Lauhala Vest", tier: 2, src: "Zone 2, second land", desc: "Tight-woven pandanus turns a glancing blow.", hp: 2, block: 0.12, pal: { v: [190, 150, 90], V: [128, 94, 54], l: [228, 198, 132] } },
    koabark: { name: "Koa Bark Mail", tier: 3, src: "Zone 3, second land", desc: "Plates of koa bark: hard to knock down.", hp: 4, kb: 0.5, pal: { v: [130, 84, 52], V: [84, 50, 30], l: [176, 120, 76] } },
    niho: { name: "Niho Mano Coat", tier: 4, src: "Zone 4, second land", desc: "Shark-tooth scales: bite back harder.", hp: 4, block: 0.12, dmgAll: 0.1, pal: { v: [200, 204, 206], V: [120, 126, 132], l: [244, 244, 238] } },
    ahuula: { name: "ʻAhu ʻUla", tier: 5, src: "Zone 5, second land", desc: "A feather cloak of chiefs: swift and sure.", hp: 4, speed: 1.12, rollCd: 0.8, momMul: 1.15, pal: { v: [214, 60, 40], V: [150, 36, 30], l: [250, 200, 80] } },
    obsidian: { name: "Obsidian Guard", tier: 6, src: "Zone 6, second land", desc: "Volcanic glass, ground smooth and bound.", hp: 6, block: 0.2, hazardHalf: 1, pal: { v: [56, 50, 66], V: [30, 26, 38], l: [124, 112, 146] } },
    cloth_tribal: { name: "Kākau Cloth", el: "tribal", desc: "Momentum builds fast and you start every land fired up.", hp: 2, elMul: 1.2, momMul: 1.35, startMom: 34, pal: { v: [62, 42, 32], V: [32, 22, 18], l: [242, 172, 92] } },
    cloth_fire: { name: "Ahi Cloth", el: "fire", desc: "Burning ground and steam can't touch you.", hp: 2, elMul: 1.2, immune: ["flames", "steam", "boil", "fireball"], pal: { v: [230, 92, 32], V: [160, 50, 20], l: [255, 192, 82] } },
    cloth_water: { name: "Kai Cloth", el: "water", desc: "Wade through water as if it were dry sand.", hp: 2, elMul: 1.2, waterWalk: 1, pal: { v: [40, 112, 200], V: [24, 70, 140], l: [142, 212, 255] } },
    cloth_glow: { name: "Glowtide Cloth", el: "glow", desc: "The sea's glow mends you, a heart-half every few breaths.", hp: 2, elMul: 1.2, regen: 9, pal: { v: [60, 60, 172], V: [36, 30, 110], l: [92, 240, 230] } },
    cloth_blood: { name: "Mako Cloth", el: "blood", desc: "Every dozen blows you land heals you.", hp: 2, elMul: 1.2, lifesteal: 12, pal: { v: [160, 30, 44], V: [100, 16, 30], l: [255, 112, 122] } },
    cloth_storm: { name: "Uila Cloth", el: "storm", desc: "Your blows arc lightning to another foe; shocks can't hurt you.", hp: 2, elMul: 1.2, chain: 0.18, immune: ["zap", "bolt"], pal: { v: [70, 80, 142], V: [40, 46, 90], l: [202, 222, 255] } },
    cloth_celestial: { name: "Hōkū Cloth", el: "celestial", desc: "Starlight finds the weak spot: more critical hits.", hp: 2, elMul: 1.2, crit: 0.1, pal: { v: [70, 50, 140], V: [40, 28, 90], l: [242, 222, 142] } },
    cloth_life: { name: "Ola Cloth", el: "life", desc: "Woven with living fern: heals and berries mend you twice as much.", hp: 2, elMul: 1.2, healMul: 2, pal: { v: [58, 120, 44], V: [30, 70, 24], l: [168, 230, 112] } },
    cloth_earth: { name: "Pōhaku Cloth", el: "earth", desc: "Rooted like stone: nothing knocks you back.", hp: 4, elMul: 1.2, kb: 0, pal: { v: [122, 106, 88], V: [80, 68, 56], l: [202, 186, 152] } },
    // the plasma cloth: white, edged in every element's colour, and a little of every gift at once; you leave a trail of white light
    cloth_plasma: { name: "Kea Cloth", el: "plasma", desc: "White as the noon sun. A little of every gift: keen strikes, arcing shocks, mending, and fire and storm can't touch you.", hp: 4, elMul: 1.25, crit: 0.06, chain: 0.08, regen: 16, lifesteal: 18, speed: 1.05, immune: ["zap", "bolt", "flames", "steam", "boil"], trail: 1, pal: { v: [238, 240, 250], V: [176, 182, 206], l: [255, 255, 255] } },
  };
  Gear.NORMAL = ["kapa", "lauhala", "koabark", "niho", "ahuula", "obsidian"];
  const FIRE_SRC = /flame|fire|boil|steam|hive|wisp|mote|pulse|ember|talons|feather|rock|geyser/;

  // ---------------------------------------------------------------- shells: the island's money
  // Common shells wash up on every beach and fall from creatures now and then; uncommon ones are
  // scarcer; the rare ones come from the great beasts (bosses).
  Gear.SHELLS = {
    clam: { name: "Clam shell", tier: 0 }, auger: { name: "Lance auger", tier: 0 }, limpet: { name: "Hawaiian limpet", tier: 0 },
    cone: { name: "Leopard cone", tier: 1 }, triton: { name: "Nicobar triton", tier: 1 }, miter: { name: "Episcopal miter", tier: 1 },
    helmet: { name: "Horned helmet", tier: 2 }, trumpet: { name: "Triton's trumpet", tier: 2 },
  };
  Gear.TIER_NAME = ["common", "uncommon", "rare"];
  Gear.randomShell = (tier) => { const ks = Object.keys(Gear.SHELLS).filter((k) => Gear.SHELLS[k].tier === tier); return ks[(Math.random() * ks.length) | 0]; };
  // each shell drawn true to life by js/shellart.js (cached): 16x16 lying on the sand and on the HUD, and a
  // 32x32 icon for the purse and Makani's counter
  const shellCache = {}, iconCache = {};
  Gear.shellArt = (k) => shellCache[k] || (shellCache[k] = ShellArt.draw(k, 16));
  Gear.shellIcon = (k) => iconCache[k] || (iconCache[k] = ShellArt.draw(k, 32));

  // ---------------------------------------------------------------- Makani's trades
  // Prices: a common shell is worth about 1, an uncommon about 4, a rare about 15 (a level pays a handful). Heals to carry (H), elemental shards, talismans (one-use elemental super attacks, T to
  // unleash, Y to choose which), and the bestiary. Prices climb with what an item is worth: everyday
  // things cost common shells, strong ones want an uncommon shell too, the best a rare one.
  Gear.TALISMANS = {
    // each unleashes its element's weapon special, grander: wider (where the special is small) and harder
    t_fire: { name: "Ahi talisman", el: "fire", weapon: "heel", r: 1.3, desc: "Unleashes Pele's Stride, grander." },
    t_storm: { name: "Uila talisman", el: "storm", weapon: "storm", r: 1, desc: "Unleashes the Tempest (already vast), harder." },
    t_water: { name: "Kai talisman", el: "water", weapon: "tide", r: 1.5, desc: "Unleashes the Riptide, grander." },
    t_life: { name: "Ola talisman", el: "life", weapon: "maul", r: 1.5, desc: "Unleashes the Wildwood, grander." },
    t_tribal: { name: "Kū talisman", el: "tribal", weapon: "kakau", r: 1.3, desc: "Unleashes the Awakening, grander." },
    t_star: { name: "Hōkū talisman", el: "celestial", weapon: "starfall", r: 1.2, desc: "Unleashes the Heavens, grander." },
    t_glow: { name: "ʻŌlino talisman", el: "glow", weapon: "glowtide", r: 1.3, desc: "Unleashes the Glowing Maelstrom, grander." },
    t_blood: { name: "Mako talisman", el: "blood", weapon: "fangs", r: 1.3, desc: "Unleashes the Blood Frenzy, grander." },
    t_earth: { name: "Pōhaku talisman", el: "earth", weapon: "stone", r: 1.3, desc: "Unleashes the Earthshaker, grander." },
    t_plasma: { name: "Lā talisman", el: "plasma", weapon: "lua", r: 1.25, desc: "Unleashes Nā Lā Māhoe, the Twin Suns, grander." },
  };
  // Makani's market. Three things are always on the counter (the two heals and the bestiary); the rest is
  // a rotating stock drawn from a pool that grows as you clear levels (`from` = levels cleared, of the 18 in
  // the six zones; the final boss isn't counted). Every elemental shard and talisman enters the pool around
  // when its element starts turning up in the world, so the market fills gaps rather than racing ahead.
  //   cleared  0  1  2  3  4  5  6  ...  9  ...  12  ...  15  ...  17
  //   shards   tribal fire life water storm .. glow .. blood+earth(9: the Sun Gate wants one of each before the volcano) .. celestial
  //   talisman tribal(2) fire(3) life(4) water(5) storm(6) glow(8) blood(11) earth(12) star(13) plasma(17)
  // Prices: common shell ~1, uncommon ~4, rare ~15. An early shard is about a level's earnings; a late one,
  // in a land that pays more, still about one level's. Rotating slots: 2 shards + 1 talisman, then 2 + 2
  // once 3 levels are cleared, then 3 + 2 from 9 cleared.
  Gear.SHOP = [
    { id: "tonic", kind: "heal", name: "ʻŌhelo tonic", desc: "Heals two hearts. Carry up to 5 (H to drink).", cap: 5, cost: { clam: 2 } },
    { id: "salve", kind: "heal", name: "Noni salve", desc: "Heals you fully. Carry up to 3.", cap: 3, cost: { limpet: 2, cone: 1 } },
    { id: "book", kind: "book", name: "Moʻolelo of Beasts", desc: "A bestiary: what every creature is, and how it fights. (Settings > Bestiary)", cost: { trumpet: 1, triton: 3 } },
    { id: "shard_tribal", kind: "shard", el: "tribal", from: 0, name: "Tribal shard", desc: "Chipped from a tiki's mask.", cost: { clam: 3, auger: 2 } },
    { id: "shard_fire", kind: "shard", el: "fire", from: 1, name: "Fire shard", desc: "Still warm in the hand.", cost: { limpet: 3, cone: 1 } },
    { id: "shard_life", kind: "shard", el: "life", from: 2, name: "Life shard", desc: "A seed of green light.", cost: { auger: 3, triton: 1 } },
    { id: "shard_water", kind: "shard", el: "water", from: 3, name: "Water shard", desc: "Cool, with the sea inside it.", cost: { clam: 3, miter: 1 } },
    { id: "shard_storm", kind: "shard", el: "storm", from: 4, name: "Storm shard", desc: "It hums against your palm.", cost: { limpet: 2, cone: 1, miter: 1 } },
    { id: "shard_glow", kind: "shard", el: "glow", from: 6, name: "Glowing-water shard", desc: "It lights your hand from inside.", cost: { auger: 3, triton: 1, miter: 1 } },
    { id: "shard_blood", kind: "shard", el: "blood", from: 9, name: "Blood shard", desc: "Dark red, and warm, like something alive.", cost: { clam: 4, cone: 2, triton: 1 } },
    { id: "shard_celestial", kind: "shard", el: "celestial", from: 12, name: "Celestial shard", desc: "A sliver of night sky with a star in it.", cost: { limpet: 4, miter: 2, helmet: 1 } },
    { id: "shard_earth", kind: "shard", el: "earth", from: 9, name: "Stone shard", desc: "Heavy as the mountain it came from.", cost: { auger: 4, triton: 2, trumpet: 1 } },
    { id: "t_tribal", kind: "talisman", from: 2, cap: 3, cost: { clam: 3, cone: 1 } },
    { id: "t_fire", kind: "talisman", from: 3, cap: 3, cost: { auger: 2, cone: 1 } },
    { id: "t_life", kind: "talisman", from: 4, cap: 3, cost: { auger: 2, triton: 1 } },
    { id: "t_water", kind: "talisman", from: 5, cap: 3, cost: { clam: 2, miter: 1 } },
    { id: "t_storm", kind: "talisman", from: 6, cap: 3, cost: { limpet: 2, miter: 1 } },
    { id: "t_glow", kind: "talisman", from: 8, cap: 3, cost: { limpet: 3, miter: 1, cone: 1 } },
    { id: "t_blood", kind: "talisman", from: 11, cap: 3, cost: { clam: 3, triton: 2 } },
    { id: "t_star", kind: "talisman", from: 13, cap: 2, cost: { helmet: 1, cone: 1 } },
    { id: "t_earth", kind: "talisman", from: 12, cap: 2, cost: { helmet: 1, triton: 2 } },
    { id: "t_plasma", kind: "talisman", from: 17, cap: 1, cost: { helmet: 2, trumpet: 1 } },
  ];
  for (const it of Gear.SHOP) if (it.kind === "talisman") Object.assign(it, { name: Gear.TALISMANS[it.id].name, desc: Gear.TALISMANS[it.id].desc + " One use (T)." });
  Gear.FIXED = ["tonic", "salve", "book"];
  // how far the journey has come: levels cleared, of the eighteen (everything, in the test world)
  Gear.progress = () => (Gear.infinite ? 18 : window.Level && Level.ZONES ? Level.ZONES.reduce((n, z) => n + z.levels.filter((l) => Level.cleared.has(l)).length, 0) : 0);
  Gear.rerollStock = () => {
    const pr = Gear.progress(), pool = Gear.SHOP.filter((it) => !Gear.FIXED.includes(it.id) && (it.from || 0) <= pr);
    const shards = pool.filter((it) => it.kind === "shard"), tal = pool.filter((it) => it.kind === "talisman");
    const ns = pr >= 9 ? 3 : 2, nt = pr >= 3 ? 2 : 1;
    // the newest arrivals are a little likelier to be on the counter
    const pick = (a, n) => a.map((it) => ({ it, w: Math.random() * (1 + ((it.from || 0) >= pr - 3 ? 0.6 : 0)) })).sort((x, y) => y.w - x.w).slice(0, n).map((q) => q.it.id);
    S.stock = pick(shards, ns).concat(pick(tal, nt));
  };
  Gear.shopList = () => { if (!S.stock || !S.stock.length) Gear.rerollStock(); return Gear.SHOP.filter((it) => Gear.FIXED.includes(it.id) || S.stock.includes(it.id)); };
  Gear.soldOut = (it) => (it.kind === "book" ? S.book : it.cap ? (S.items[it.id] || 0) >= it.cap : false);
  Gear.canBuy = (it) => !Gear.soldOut(it) && (Gear.infinite || Object.entries(it.cost).every(([k, n]) => S.shells[k] >= n));
  Gear.buy = (it) => {
    if (!Gear.canBuy(it)) return false;
    if (!Gear.infinite) for (const [k, n] of Object.entries(it.cost)) S.shells[k] -= n;
    if (it.kind === "shard") S.shards[it.el]++; else if (it.kind === "book") S.book = true; else { S.items[it.id] = (S.items[it.id] || 0) + 1; if (it.kind === "talisman") S.pick = it.id; }
    Gear.changed(); return true;
  };
  Gear.shellTotal = () => Object.values(S.shells).reduce((a, b) => a + b, 0);
  // Shells are earned by finishing a level (and found on beaches). [common, uncommon, rare chance]
  // [common, uncommon, rare] for a first clear, by zone and level (a rare under 1 is a chance; 1.5 = one,
  // and an even chance of a second). Zones 3-6 are set out here ahead of their lands.
  Gear.PAY = [
    [[3, 0, 0], [4, 1, 0], [5, 2, 0]],
    [[5, 2, 0], [6, 2, 0.4], [7, 3, 1]],
    [[7, 3, 0.4], [8, 3, 0.6], [9, 4, 1]],
    [[9, 4, 0.6], [10, 4, 0.8], [11, 5, 1.3]],
    [[11, 5, 0.8], [12, 5, 1], [13, 6, 1.5]],
    [[13, 6, 1], [14, 6, 1.3], [15, 7, 2]],
  ];
  Gear.payout = (name) => {
    const D2 = window.Level && Level.DEFS[name], P = D2 && D2.zone && Gear.PAY[D2.zone - 1] && Gear.PAY[D2.zone - 1][D2.level - 1]; if (!P) return null;
    const first = !S.clears[name]; S.clears[name] = (S.clears[name] || 0) + 1;
    const rr = first ? P[2] : P[2] * 0.25, nc = first ? P[0] : Math.max(1, Math.round(P[0] * 0.6)), nu = first ? P[1] : Math.round(P[1] * 0.6), rare = Math.floor(rr) + (Math.random() < rr % 1 ? 1 : 0);
    const got = [];
    for (let i = 0; i < nc; i++) got.push(Gear.randomShell(0));
    for (let i = 0; i < nu; i++) got.push(Gear.randomShell(1));
    for (let i = 0; i < rare; i++) got.push(Gear.randomShell(2));
    for (const k of got) S.shells[k]++;
    Gear.changed();
    return { got, first, nc, nu, rare };
  };
  Gear.addShell = (k, n) => { if (!Gear.SHELLS[k]) return; S.shells[k] += n || 1; Gear.changed(); };
  Gear.count = (id) => S.items[id] || 0;
  Gear.PACK = 2;
  Gear.PERISH = () => ["tonic", "salve"].concat(Object.keys(Gear.TALISMANS));
  Gear.pack = () => S.pack;
  Gear.packFree = (id) => Gear.count(id) - S.pack.filter((q) => q === id).length;   // units not already packed
  // the battle pack holds one heal and one talisman; each is used once, then it's gone for that level
  Gear.HEALS = ["tonic", "salve", "draught"];
  Gear.ITEM_NAMES = { tonic: "ʻŌhelo tonic", salve: "Noni salve", draught: "Māmaki draught" };
  const isHeal = (id) => Gear.HEALS.includes(id);
  Gear.isHeal = isHeal;
  Gear.packAdd = (id) => { if (S.pack.length >= Gear.PACK || Gear.packFree(id) <= 0) return false; const same = S.pack.findIndex((q) => isHeal(q) === isHeal(id)); if (same >= 0) S.pack.splice(same, 1); S.pack.push(id); S.pack.sort((a, b) => (isHeal(a) ? 0 : 1) - (isHeal(b) ? 0 : 1)); Gear.changed(); return true; };
  Gear.packRemove = (i) => { S.pack.splice(i, 1); Gear.changed(); };
  // keep the pack honest, and fill empty slots (heals first) when nobody chose
  Gear.packTidy = (fill) => { const want = {}; S.pack = S.pack.filter((id) => { want[id] = (want[id] || 0) + 1; return want[id] <= Gear.count(id); }); const seen = {}; S.pack = S.pack.filter((id) => { const k = isHeal(id) ? "h" : "t"; if (seen[k]) return false; seen[k] = 1; return true; });
    if (fill) for (const id of Gear.PERISH()) if (S.pack.length < Gear.PACK && Gear.packFree(id) > 0 && !S.pack.some((q) => isHeal(q) === isHeal(id))) S.pack.push(id);
    S.pack.sort((a, b) => (isHeal(a) ? 0 : 1) - (isHeal(b) ? 0 : 1)); };
  Gear.units = () => Gear.PERISH().reduce((n, id) => n + Gear.count(id), 0);
  // in battle only what's packed can be used; elsewhere, anything you carry
  Gear.battle = false;
  Gear.infinite = false;   // the test world: consumables never run out, and the market asks nothing
  const takeFrom = (id) => { if (Gear.infinite) { if (!(S.items[id] > 0) && !S.pack.includes(id)) return false; if (Gear.battle && !S.pack.includes(id)) return false; return true; }   // (the test world: used, never used up)
   if (!S.items[id]) return false; if (Gear.battle) { const i = S.pack.indexOf(id); if (i < 0) return false; S.pack.splice(i, 1); } S.items[id]--; return true; };
  const usable = (id) => S.items[id] > 0 && (!Gear.battle || S.pack.includes(id));
  // drink a heal: the tonic first, the salve if there's no tonic or you're nearly out
  Gear.takeHeal = (hp, max) => { const useSalve = usable("salve") && (!usable("tonic") || hp <= 2 || max - hp > 6); const id = useSalve ? "salve" : usable("tonic") ? "tonic" : null; if (!id || !takeFrom(id)) return 0; Gear.changed(); return id === "salve" ? max : 4; };
  // the talisman in hand, and choosing another
  Gear.pick = () => { if (S.pick && usable(S.pick)) return S.pick; const k = Object.keys(Gear.TALISMANS).find((q) => usable(q)); S.pick = k || null; return S.pick; };
  Gear.nextPick = () => { const ks = Object.keys(Gear.TALISMANS).filter((q) => usable(q)); if (!ks.length) return null; S.pick = ks[(ks.indexOf(S.pick) + 1) % ks.length]; Gear.changed(); return S.pick; };
  Gear.spend = (id) => { if (!takeFrom(id)) return false; Gear.changed(); return true; };
  Gear.hasHeal = () => usable("tonic") || usable("salve");
  // the bestiary: who you've met, and how many you've beaten
  Gear.noteKill = (type) => { S.kills[type] = (S.kills[type] || 0) + 1; };
  Gear.hasBook = () => !!S.book;
  Gear.BEASTS = {
    gecko: ["Sun-crested gecko", "fire", "Darts in bursts, flares its crest, and lunges. Strike as it recovers."],
    vine: ["Vine-lasher", "earth", "Hides as a fern; lashes, sweeps, and spits thorn seeds, then tunnels away."],
    wisp: ["Sun-wisp", "fire", "A flame spirit: traced swoops, rings of fire, homing sparks; pairs sweep a beam."],
    spear: ["Tiki spearman", "tribal", "War-cries, lunges, jabs in threes. Guards from the front: get behind it."],
    dart: ["Tiki darter", "tribal", "Keeps away and shows its line of fire. Close the gap."],
    snake: ["Bush snake", "earth", "Slithers fast, coils, and lunges far for two hearts. Roll through the strike."],
    runner: ["Stampede gecko", "earth", "Charges in herds. Get out of the line."],
    hydra: ["Lau-Poʻo, the Many-Headed", "earth", "A giant plant whose heads lash and spit; wound it and it grows more. Mini-boss."],
    firedancer: ["Tiki fire-dancer", "fire", "Twirls a staff burning at both ends: a spinning wheel, a sweep, a ring of fire."],
    firegecko: ["Fire gecko", "fire", "Curls into a fireball and rolls at you, leaving flames behind."],
    hive: ["Kahu-Ahi, the Bonfire Hive", "fire", "A nest that pours out wisps, then gathers them into one fire spirit. Boss."],
    crab: ["ʻŌhiki, the sand crab", "water", "Zigzags in and scurries aside from blows. A pack rings you and strikes as one; a loner burrows to ambush."],
    spitcrab: ["Bubble crab", "water", "Hangs back with its pack, spitting foam; slams its claw when crowded."],
    brute: ["Makini, the gourd-masked champion", "tribal", "The tribe's giant under a gourd mask, swinging a war club edged with shark's teeth. Raises the club to guard, hooks, slams, heaves slabs; paws the ground and charges. Darters shelter behind him."],
    shark: ["Reef shark", "water", "A silhouette that lines up and lunges. Leaps sandbars, beaches itself after you. Strike it from the water."],
    bigshark: ["Tiger shark", "water", "The big one: slow, long, two-heart lunges. Comes with the feeding frenzy."],
    tshark: ["Thermal shark", "fire", "Big and hot: its lunges boil the water, and it scalds a line of steam toward you."],
    ray: ["Stingray", "storm", "A gliding shadow: lightning rings in the water, and arcs of current at anyone on the shore."],
    pueo: ["Pueo", "earth", "A great horned owl. Bombs you with a stone, then circles close and swoops. Flocks attack together."],
    spidercrab: ["Pāpaʻi-Loa, the giant spider crab", "water", "Stilt legs that stab, a sweeping claw, a trampling scuttle; calls the crabs. Boss of the Coral Atolls."],
    giantray: ["Kai-Uila, the Storm Ray", "storm", "Many rays as one: storm rings, called lightning, a lightning field; it breaks apart to swarm you. Boss of the Thermal Cliffs."],
    sentinel: ["Kiʻi Huli, the clockwork statue", "tribal", "One of the temple's stone kiʻi, until you come close: then the stone splits open on brass gears, four legs unfold and its head rises on a neck. It scuttles in jerks, scythes with obsidian blades, slams, and sends stone spikes at you. Its stone halves turn blows from the front; after a slam its core is open."],
    kahuna: ["Kahuna of the sun", "tribal", "The tribe's priest, crowned with a sunburst, a staff of gold. Wards a warrior with light, calls down pillars of sun where you stand, spins up storms of burning feathers, sweeps a lance of light across the ground, and blinks away if you close in. Take him early."],
    kahuli: ["Kāhuli, the giant tree snail", "life", "A tree snail the size of a boar, its shell banded like a jewel. Crawls the cliffs and temple faces, spits slime that slows you, then lets go and comes rolling, ricocheting off the walls. After a roll it lies upside down, dizzy: hit it then."],
    hulinui: ["Kiʻi Huli-nui, guardian of the heiau", "earth", "The clockwork in the temple's statues, grown into the temple's guardian: the temple's own face on a ratcheting neck, eight jointed legs, and arms of lazy-tongs that shoot out across the court in zigzags. It sweeps them round, stamps lines of spikes out of the stone, and spits rolling saw-gears. After a stamp it stands open, venting: strike then. Below half the stone falls off it, its face splits on a brass face of many eyes, and six forking arms bloom out in a turning star."],
    iole: ["ʻIole, the rats in the walls", "earth", "They come in packs along the walls, dart in to bite and run, and scatter when one falls."],
    huila: ["Huila, the machine's wheel", "earth", "A stone wheel rimmed in brass and toothed with obsidian. It spins up throwing sparks and rolls, ricocheting off the walls; after a few bounces it falls flat and is open."],
    lewa: ["Kiʻi Lewa, the hanging image", "tribal", "A carved puppet on strings from the dark. Dragged about in jerks, it whirls its obsidian blades and is yanked up and dropped on you. Cut it low and its strings go: it comes crawling."],
    aka: ["Aka, the spirit", "blood", "A spirit of dark violet smoke with two death sickles. In the dark it can't be touched: only its eyes show. It reaps in chains of cuts, throws a sickle that comes back to it, sinks into the floor and rises behind you, and whirls into a storm of blades. In the torchlight, or while it strikes, it is solid. Keep to the torches."],
    puaa: ["Puaʻa-hao, the iron boar", "fire", "A boar of black iron and bronze, smoke pouring from the stacks on its back, coals for eyes. It paws and charges (sidestep, and it may stun itself on a wall), gores with a toss of its tusks, rears and stamps, and when hurt vents scalding steam."],
    lionsmane: ["The lion's mane", "glow", "The largest jelly there is: a shadow in the deep pools, its mane of hair-thin tentacles streaming far behind it. It swims past you and turns hard, swinging the whole mane round; it spreads the mane over the water like a net and draws it in; risen, it tears off pieces of mane that drift and sting. Wade in to strike the bell."],
    anaana: ["ʻAnāʻanā, sorcerer of the Heart", "blood", "He prays men to death, in kapa and a mask of carved wood, with a staff of skulls; every wound he deals feeds him. Staff combos and a slam that rings with hex; gone in smoke and back behind you; bone spikes; the skulls of his staff hunt you; tiki darters called from the floor. At two-thirds the shadow rite: spirits of the dark beside him, hex circles, soul-flame. At a third the death prayer: three beams of curse turn round him; then he falls, spent."],
    moo: ["Moʻo, the cliff lizard", "water", "Runs the cliff faces out of reach, flares its dewlap and spits venom that pools. Then it drops on you: a long tongue, a whipping tail. Back up the wall it goes."],
    kanapi: ["Kanapī, the glowing centipede", "glow", "A crack of light under the floor, until it bursts up. Bites, and coils round you: its glowing body burns to touch. Roll out of the ring."],
    lantern: ["Lamakū, the lantern jelly", "glow", "A bell of light drifting through the dark halls. Gathers its glow and lets it go in a ring; its tentacles sting anyone beneath it."],
    nest: ["Brood sac", "glow", "The brood's eggs, clinging to the stone. Hatches mites while it lives: break it first."],
    mite: ["Brood mite", "glow", "Small, quick and hungry. Zigzags in, crouches, and pounces; a bite that lands latches on, and it rides you biting, each one slowing your feet and your blows (three at most). Dodge to throw them all off, or strike one twice."],
    broodhive: ["Brood hive", "glow", "Nest built on nest into one great swelling mass, where the brood has taken a place for its own. Mites pour out of it while it lives; break it and more spill from the wreck."],
    mooalii: ["Moʻo-Aliʻi, the guardian lizard", "water", "The great moʻo of the heiau's summit. Venom, a tongue like a spear, a tail that sweeps the court; wounded, it sheds its tail, which fights on, and climbs the temple to rain venom down. Boss of the Great Heiau."],
    kanapinui: ["Kanapī-Nui, mother of the brood", "glow", "A centipede the length of a hall, glowing. Tunnels under the flooded floor and bursts up, rears and strikes, rings the hall with her body, calls her brood. Boss of the Halls of the Brood."],
  };
  Object.assign(Gear.BEASTS, {
    glowwisp: ["Ahi-lewa, the deep wisp", "glow", "A spirit of the geyser basin's light: mist and sparks round a burning heart. When the deep erupts it swells, blazes red and pours out of the vents."],
    revenant: ["The skull-wall revenant", "blood", "The catacombs' warden: a tall hooded shroud gliding over the floor, one long arm of black glass. It sinks into the skull walls and slides through them; two eye-glints and the rattle of its bone chimes come just before it sweeps a dark crescent down the passage."],
    scarab: ["Bone scarab", "blood", "Beetles of bone that pour out of the catacomb walls all at once. Kill them quickly: left alone, they gather."],
    scarabball: ["A ball of scarabs", "blood", "Hundreds of bone scarabs balled together, rolling at you. Hit it enough and it bursts apart."],
    goblinshark: ["The goblin shark", "water", "A soft pink shark of the deep with a blade of a snout, the star's violet in its veins. It hangs still a moment, and its jaws shoot out of its head a long way and snap; or it rushes you."],
    cursedmanta: ["The cursed manta", "storm", "A giant manta whose back is the night sky. It flies straight over you and stars fall where its shadow passed; it rises, hangs, and dives onto you."],
    triton: ["The triton", "water", "A warrior of the deep, a man above and the tail of a great sea creature below, with a trident of old gold. Close in he strikes three times; further off he channels the water round his tines and blasts three torrents along three lines."],
    oarfish: ["The ribbon king", "glow", "A silver ribbon many times a man's length with a crimson crest down its back, changed by the star: eyes all along it that open and shoot, a mouth that splits four ways round a nest of tendrils. It lashes through you in a long S."],
    nautilus: ["The Nebula Nautilus", "water", "The anomaly in the deep: a chambered shell coiled in a golden spiral, full of nebula and stars. It jets shell foremost and rams, squirts burning clouds of ink, lashes with its tentacles, and spins like a top off the walls; its shell opened, it throws pearls of light along a golden spiral."],
    python: ["Naheka-nui, the great python", "earth", "A python many times a man's length, its back a net of black round saddles of gold, the sky's light in its spots. It circles at a distance, gathers into an S and strikes a long way; it coils round you at speed and squeezes. Its head lies open after a strike."],
    stalker: ["The star-stalker", "storm", "Tall, on long backward-jointed legs, its skin a window onto the night. Its spear of crystal crawls with lightning: it thrusts a long way, throws it and leaves a seam of lightning on the ground, and plants it to call bolts down where you stand."],
    umbra: ["The Eclipse Herald", "glow", "A floating herald in a mask split between the sun and the moon. In the sun's stance it shoots fast narrow rays; in the moon's it throws crescents of shadow that hang at the end of their reach and snap back."],
    orrery: ["The Orrery Titan", "glow", "The anomaly in the jungle: a star caged in turning rings of brass, its worlds riding them. Its worlds align and it shoots along the line, then its rings open; broken, its heart goes dark, it drags you in and lets out rings of flame with gaps in them."],
    bloodbat: ["ʻŌpeʻapeʻa-koko, the blood bat", "blood", "A vampire bat the size of a canoe that walks on its wrists. Wing slashes, charges, glides; at half health it drinks from you and screams in rings that bounce off the walls. Boss of the Obsidian Catacombs."],
  });
  // the book shows each creature's class as its shards are
  for (const k of Object.keys(Gear.BEASTS)) if (Gear.ELEMENT_OF[k]) Gear.BEASTS[k][1] = Gear.ELEMENT_OF[k];
  Gear.renderBook = (el) => {
    if (!S.book) { el.innerHTML = '<p class="mn-dim">Makani sells a bestiary, the Moʻolelo of Beasts, for a Triton\'s trumpet and a Nicobar triton.</p>'; return; }
    window.Bestiary.render(el);   // the list, and the chosen creature alive in its own ground (js/bestiary.js)
  };


  // ---------------------------------------------------------------- state
  // ---------------------------------------------------------------- Kaʻimi's workshop: Manu, the clockwork bird
  // Kaʻimi kept the heiau's machine before the sorcerer took it. Rescued, she builds you Manu: a bird of koa
  // and brass that flies at your shoulder. Three kits for it, built and tuned at her bench (shells, and shards
  // of the kit's element); one fitted at a time:
  //   striker  - it darts at the nearest creature and strikes (faster and harder as it's tuned);
  //   gatherer - it fetches what falls: shells, berries and shards come to you from further off;
  //   mender   - every so often, when you're hurt, it brings you a berry (half a heart; a whole one at its best).
  Gear.MANU = {
    striker:  { name: "Striker", el: "tribal", what: "a beak of obsidian and a spring of whale bone", lv: [{ every: 1.8, dmg: 5 }, { every: 1.45, dmg: 7 }, { every: 1.15, dmg: 10 }], descs: ["Strikes every 1.8s", "Strikes every 1.45s, harder", "Strikes every 1.15s, hardest"] },
    gatherer: { name: "Gatherer", el: "earth", what: "a net of olonā cord and a lodestone heart", lv: [{ r: 100 }, { r: 150 }, { r: 210 }], descs: ["Fetches from 3 strides", "Fetches from 5 strides", "Fetches from 7 strides"] },
    mender:   { name: "Mender", el: "life", what: "a crop of woven lauhala, and a nose for berries", lv: [{ every: 32, heal: 1 }, { every: 24, heal: 1 }, { every: 18, heal: 2 }], descs: ["Half a heart every 32s", "Half a heart every 24s", "A heart every 18s"] },
  };
  Gear.MANU_ORDER = ["striker", "gatherer", "mender"];
  const MANU_COST = [null, { shells: { cone: 2, triton: 1 }, n: 2 }, { shells: { helmet: 1, miter: 2 }, n: 3 }];
  const MANU_FIRST = { gatherer: { shells: { clam: 4, auger: 2 }, n: 1 }, mender: { shells: { limpet: 4, cone: 1 }, n: 1 } };
  Gear.manu = () => (Gear.rescued("tinker") ? S.manu : null);
  Gear.manuLevel = (k) => (S.manu && S.manu.lv[k]) || 0;
  Gear.manuCost = (k) => { const L = Gear.manuLevel(k); if (L >= 3) return null; const c = L === 0 ? MANU_FIRST[k] : MANU_COST[L]; if (!c) return { shells: {}, shard: [Gear.MANU[k].el, 0] }; return { shells: c.shells, shard: [Gear.MANU[k].el, c.n] }; };
  Gear.canTune = (k) => { const c = Gear.manuCost(k); if (!c || !S.manu) return false; if (Gear.infinite) return true; return (S.shards[c.shard[0]] || 0) >= c.shard[1] && Object.entries(c.shells).every(([q, n]) => S.shells[q] >= n); };
  Gear.tune = (k) => {
    if (!Gear.canTune(k)) return false; const c = Gear.manuCost(k);
    if (!Gear.infinite) { S.shards[c.shard[0]] -= c.shard[1]; for (const [q, n] of Object.entries(c.shells)) S.shells[q] -= n; }
    S.manu.lv[k] = Gear.manuLevel(k) + 1; if (!S.manu.kit || !Gear.manuLevel(S.manu.kit)) S.manu.kit = k;
    Gear.changed(); return true;
  };
  Gear.fitKit = (k) => { if (!S.manu || !Gear.manuLevel(k)) return false; S.manu.kit = k; Gear.changed(); return true; };
  Gear.manuNow = () => { const m = Gear.manu(); if (!m || !m.kit) return null; const L = Gear.manuLevel(m.kit); return L ? { kit: m.kit, lv: L, ...Gear.MANU[m.kit].lv[L - 1] } : null; };
  // (Noelani's motifs are set aside in js/stash/motifs.js: they give nothing now)
  Gear.motifFx = () => ({ dmgAll: 0, kbMul: 1, breath: 0, momMul: 1, block: 0, rollCdMul: 1, hp: 0, lifesteal: 0 });
  const fresh = () => ({ manu: { kit: "striker", lv: { striker: 1, gatherer: 0, mender: 0 } }, ink: [], awake: [], shards: Object.fromEntries(Gear.ORDER.map((k) => [k, 0])), armors: [], worn: null, village: { built: [], rescued: [] }, shells: Object.fromEntries(Object.keys(Gear.SHELLS).map((k) => [k, 0])), charms: { heart: 0, whet: 0, luck: 0 }, items: {}, pick: null, book: false, kills: {}, pack: [], stock: [], beach: null, beachDue: false, clears: {}, dojo: 1, up: {}, armUp: {}, ext: freshExt() });
  // the newer layers' state: the story's flags, building materials, what the builder has raised, the companions
  function freshExt() { return { flags: {}, mats: { wood: 0, stone: 0, rope: 0, thatch: 0, koa: 0, obsidian: 0 }, built: [], comp: { roster: {}, pick: null }, exped: null, seen: {} }; }
  Gear.ext = () => S.ext;
  Gear.flag = (k) => !!(S.ext && S.ext.flags[k]);
  Gear.setFlag = (k, v) => { S.ext.flags[k] = v === undefined ? 1 : v; Gear.changed(); };
  Gear.mats = () => S.ext.mats;
  Gear.addMat = (k, n) => { if (S.ext.mats[k] === undefined) S.ext.mats[k] = 0; S.ext.mats[k] += n || 1; Gear.changed(); };
  let S = fresh();
  Gear.state = () => S;
  Gear.reset = () => { S = fresh(); Gear.changed(); };
  // saves from before life replaced magma: their magma shards, talismans and cloth become life ones
  const migrate = (d) => {
    if (!d) return d;
    if (d.shards && d.shards.magma) { d.shards.life = (d.shards.life || 0) + d.shards.magma; delete d.shards.magma; }
    if (d.items && d.items.t_magma) { d.items.t_life = (d.items.t_life || 0) + d.items.t_magma; delete d.items.t_magma; }
    if (d.armors) d.armors = d.armors.map((k) => (k === "cloth_magma" ? "cloth_life" : k)); if (d.worn === "cloth_magma") d.worn = "cloth_life";
    if (d.pack) d.pack = d.pack.map((k) => (k === "t_magma" ? "t_life" : k)); if (d.pick === "t_magma") d.pick = "t_life";
    if (d.stock) d.stock = d.stock.map((k) => k.replace("magma", "life"));
    return d;
  };
  Gear.load = (d) => { d = migrate(d); S = fresh(); if (d) { Object.assign(S.shards, d.shards || {}); S.armors = (d.armors || []).filter((k) => Gear.ARMOR[k]); S.worn = Gear.ARMOR[d.worn] ? d.worn : null; S.village = { built: (d.village && d.village.built) || [], rescued: (d.village && d.village.rescued) || [] }; Object.assign(S.shells, d.shells || {}); Object.assign(S.charms, d.charms || {}); S.items = d.items || {}; S.pick = d.pick || null; S.book = !!d.book; S.kills = d.kills || {}; S.pack = d.pack || []; S.stock = d.stock || []; S.beach = d.beach || null; S.beachDue = !!d.beachDue; S.clears = d.clears || {}; S.dojo = d.dojo || 1; S.up = d.up || {}; S.armUp = d.armUp || {}; S.ink = (d.ink || []).slice(); S.awake = (d.awake || []).slice(); S.secret = d.secret || {}; if (d.ext) { const X = freshExt(); S.ext = Object.assign(X, d.ext); S.ext.mats = Object.assign(X.mats, d.ext.mats || {}); S.ext.flags = d.ext.flags || {}; S.ext.comp = Object.assign({ roster: {}, pick: null }, d.ext.comp || {}); S.ext.built = (d.ext.built || []).slice(); S.ext.seen = d.ext.seen || {}; } if (d.manu && d.manu.lv) { for (const k of Gear.MANU_ORDER) S.manu.lv[k] = Math.max(k === "striker" ? 1 : 0, Math.min(3, d.manu.lv[k] || 0)); S.manu.kit = Gear.MANU[d.manu.kit] && S.manu.lv[d.manu.kit] ? d.manu.kit : "striker"; } } Gear.changed(); };
  Gear.snapshot = () => JSON.parse(JSON.stringify(S));
  Gear.onChange = null;
  Gear.changed = () => { Gear.onChange && Gear.onChange(); window.Menu && Menu.refresh && Menu.refresh(); };

  Gear.addShard = (el, n) => { if (!S.shards[el] && S.shards[el] !== 0) return; S.shards[el] += n || 1; Gear.changed(); };
  Gear.hasArmor = (k) => S.armors.includes(k);
  Gear.gainArmor = (k) => { if (!Gear.ARMOR[k] || S.armors.includes(k)) return false; S.armors.push(k); if (!S.worn || (Gear.ARMOR[S.worn].tier || 0) < (Gear.ARMOR[k].tier || 0)) S.worn = k; Gear.changed(); return true; };
  Gear.wear = (k) => { if (k && !S.armors.includes(k)) return; S.worn = k; Gear.changed(); };
  Gear.worn = () => (S.worn ? Gear.ARMOR[S.worn] : null);
  Gear.wornId = () => S.worn;
  // the forge: three shards for the element's weapon or its cloth
  Gear.ZONE_DMG = [1, 1, 1.15, 1.3, 1.45, 1.6, 1.75];
  Gear.COST = 3;
  Gear.canCraft = (el, kind) => { const E = Gear.ELEMENTS[el]; if (!E || S.shards[el] < Gear.COST) return false; return kind === "weapon" ? !Combat.unlocked.has(E.weapon) : !S.armors.includes(E.cloth); };
  Gear.craft = (el, kind) => {
    if (!Gear.canCraft(el, kind)) return false;
    const E = Gear.ELEMENTS[el]; S.shards[el] -= Gear.COST;
    if (kind === "weapon") Combat.gain(E.weapon); else { S.armors.push(E.cloth); S.worn = S.worn || E.cloth; }
    Gear.changed(); return true;
  };

  // ---------------------------------------------------------------- the smith's upgrades
  // Kamaka can temper a weapon or reinforce a suit. Ordinary weapons take five levels (+12% damage each),
  // so an early club can keep up late in the game; elemental weapons, already strong, take two. Battle
  // suits take three (+1 heart and a little block each); a cloth, one. Each level asks for shells and
  // shards, and the shards climb through the elements of the journey (tribal, then storm, blood and
  // stone), so the top levels only come within reach later on.
  const SHELL_UP = [null, { clam: 2, limpet: 1 }, { auger: 2, cone: 1 }, { limpet: 3, triton: 1 }, { clam: 3, miter: 1, helmet: 1 }, { auger: 4, cone: 1, trumpet: 1 }];
  const SHARD_UP = [null, ["tribal", 1], ["tribal", 2], ["storm", 2], ["blood", 2], ["earth", 2]];
  const ARM_UP = [null, [{ limpet: 2, cone: 1 }, ["tribal", 2]], [{ clam: 3, triton: 1 }, ["water", 2]], [{ auger: 3, miter: 1, helmet: 1 }, ["earth", 2]]];
  Gear.UP_DMG = 0.12;
  Gear.upLevel = (kind, id) => (kind === "weapon" ? S.up[id] : S.armUp[id]) || 0;
  Gear.upMax = (kind, id) => (kind === "weapon" ? (Gear.WEAPON_EL[id] ? 2 : 5) : Gear.ARMOR[id] && Gear.ARMOR[id].el ? 1 : 3);
  Gear.upCost = (kind, id) => {
    const L = Gear.upLevel(kind, id) + 1; if (L > Gear.upMax(kind, id)) return null;
    if (kind === "weapon") { const el = Gear.WEAPON_EL[id]; return { shells: SHELL_UP[L], shards: el ? [el, 2 * L] : SHARD_UP[L] }; }
    const A = Gear.ARMOR[id]; if (A.el) return { shells: { cone: 1, miter: 1 }, shards: [A.el, 2] };
    return { shells: ARM_UP[L][0], shards: ARM_UP[L][1] };
  };
  Gear.canUpgrade = (kind, id) => { const c = Gear.upCost(kind, id); if (!c) return false; if (Gear.infinite) return true; return S.shards[c.shards[0]] >= c.shards[1] && Object.entries(c.shells).every(([k, n]) => S.shells[k] >= n); };
  Gear.upgrade = (kind, id) => {
    if (!Gear.canUpgrade(kind, id)) return false;
    const c = Gear.upCost(kind, id);
    if (!Gear.infinite) { S.shards[c.shards[0]] -= c.shards[1]; for (const [k, n] of Object.entries(c.shells)) S.shells[k] -= n; }
    if (kind === "weapon") S.up[id] = (S.up[id] || 0) + 1; else S.armUp[id] = (S.armUp[id] || 0) + 1;
    Gear.changed(); return true;
  };
  // ---------------------------------------------------------------- effects
  Gear.stats = () => {
    const a = Gear.worn() || {};
    const ch = S.charms;
    const up = S.worn ? S.armUp[S.worn] || 0 : 0, mf = Gear.motifFx();
    const ls = a.lifesteal && mf.lifesteal ? Math.min(a.lifesteal, mf.lifesteal) : a.lifesteal || mf.lifesteal || 0;
    const cm = window.Companions ? Companions.mods() : { hp: 0, guard: 0 };
    return { compGuard: cm.guard, hp: (a.hp || 0) + ch.heart * 2 + up * 2 + mf.hp + (S.ext && S.ext.flags.blessed ? 2 : 0) + cm.hp, block: (a.block || 0) + (a.el ? 0 : up * 0.03) + mf.block, speed: a.speed || 1, rollCd: (a.rollCd || 1) * mf.rollCdMul, kb: (a.kb === undefined ? 1 : a.kb) * mf.kbMul, crit: a.crit || 0, el: a.el || null, elMul: a.elMul || 1, dmgAll: (a.dmgAll || 0) + ch.whet * 0.08 + mf.dmgAll, breath: mf.breath,
      momMul: (a.momMul || 1) * mf.momMul, startMom: a.startMom || 0, regen: a.regen || 0, lifesteal: ls, chain: a.chain || 0, waterWalk: !!a.waterWalk, immune: a.immune || [], fireSoak: !!a.fireSoak, hazardHalf: !!a.hazardHalf, healMul: a.healMul || 1, trail: !!a.trail };
  };
  // push the worn armour's numbers into the combat engine
  Gear.applyCombat = () => {
    const st = Gear.stats();
    Combat.critBonus = st.crit; Combat.momMul = st.momMul; Combat.lifesteal = st.lifesteal; Combat.chainChance = st.chain;
    Combat.dmgMul = (wid) => (1 + st.dmgAll + (window.Companions ? Companions.mods().dmg : 0)) * (st.el && Gear.WEAPON_EL[wid] === st.el ? st.elMul : 1);
    Combat.upgrades = S.up;
  };
  // what a blow does to you after armour: returns the damage that lands (0 = none) and whether it was blocked
  Gear.incoming = (dmg, src) => {
    const st = Gear.stats();
    src = String(src || "");
    if (st.immune.some((k) => src.includes(k))) return { dmg: 0, immune: true };
    if (st.block && Math.random() < st.block) return { dmg: 0, blocked: true };
    // creatures hit harder deeper into the journey: zones 1-2 as tested, rising to double by zone 6
    const zone = window.Level && Level.cur && Level.cur.def.zone; if (zone) dmg = Math.max(1, Math.round(dmg * Gear.ZONE_DMG[zone - 1]));
    if (st.fireSoak && FIRE_SRC.test(src)) dmg -= 1;
    if (st.compGuard && dmg > 1 && Math.random() < st.compGuard * 5) dmg -= 1;     // Pono's steady wall: now and then a blow lands a half-heart lighter
    if (st.hazardHalf && /steam|boil|flames|rock|geyser|zap/.test(src) && dmg > 1) dmg -= 1;
    return { dmg: Math.max(0, dmg) };
  };

  // ---------------------------------------------------------------- the village
  // Plots on the island, staked out for buildings. The forge's plot is first; more come later.
  const T = 32;
  Gear.PLOTS = [
    { id: "forge", name: "The Forge", x: 44.5 * T, y: 23.2 * T, who: "smith" },
    { id: "stall", name: "Makani's stall", x: 0, y: 0, who: "vendor", hidden: true },
    { id: "workshop", name: "Kaʻimi's workshop", x: 53 * T, y: 21.4 * T, who: "tinker" },
  ];
  Gear.built = (id) => S.village.built.includes(id);
  Gear.rescued = (who) => S.village.rescued.includes(who);
  // someone rescued moves in; if they bring a building, it goes up at once
  Gear.rescue = (who) => {
    if (S.village.rescued.includes(who)) return false;
    S.village.rescued.push(who);   // (they come home with nothing: Pono builds their house, js/village.js)
    Gear.changed(); return true;
  };
  Gear.build = (id) => { if (!S.village.built.includes(id)) { S.village.built.push(id); Gear.changed(); } };

  // ---------------------------------------------------------------- Settings > Gear (the armour you wear, and your shards)
  Gear.renderTab = (el) => {
    const st = S, w = Gear.worn();
    const fmt = (a) => [a.hp ? `+${a.hp / 2} heart${a.hp > 2 ? "s" : ""}` : "", a.block ? `${Math.round(a.block * 100)}% block` : "", a.speed && a.speed !== 1 ? `+${Math.round((a.speed - 1) * 100)}% speed` : "", a.kb === 0 ? "no knockback" : a.kb ? "half knockback" : "", a.crit ? `+${Math.round(a.crit * 100)}% crits` : "", a.dmgAll ? `+${Math.round(a.dmgAll * 100)}% damage` : "", a.el ? `+${Math.round((a.elMul - 1) * 100)}% ${Gear.ELEMENTS[a.el].name.toLowerCase()} weapons` : ""].filter(Boolean).join(" · ");
    const list = Gear.NORMAL.concat(Gear.ORDER.map((k) => Gear.ELEMENTS[k].cloth)).filter((k) => st.armors.includes(k));
    el.innerHTML = `
      <p class="mn-note">Wearing: <b>${w ? w.name : "your island clothes"}</b>${w ? `<br><span class="mn-dim">${w.desc} ${fmt(w)}</span>` : ""}</p>
      <div class="mn-gear">${list.length ? list.map((k) => { const a = Gear.ARMOR[k], c = a.pal.l; return `<button class="mn-armor${st.worn === k ? " on" : ""}" data-wear="${k}"><i style="background:rgb(${a.pal.v})"></i><span>${a.name}</span><small>${fmt(a)}</small></button>`; }).join("") : '<p class="mn-dim">No armour yet. Clear a zone, or weave cloth at the forge.</p>'}
        ${st.worn ? '<button class="mn-armor" data-wear="">Take it off</button>' : ""}</div>
      <p class="mn-note" style="margin-top:10px">Shards <span class="mn-dim">(3 of one element makes its weapon or cloth at the forge)</span></p>
      <div class="mn-shards">${Gear.ORDER.map((k) => { const E = Gear.ELEMENTS[k]; return `<span class="mn-shard"><i style="background:${E.col}"></i>${E.name} <b>${st.shards[k]}</b></span>`; }).join("")}</div>
      <p class="mn-note" style="margin-top:10px">Shells <span class="mn-dim">(trade them at Makani's stall)</span></p>
      <div class="mn-shards">${Object.entries(Gear.SHELLS).map(([k, sh]) => `<span class="mn-shard"><img src="${Gear.shellArt(k).toDataURL()}" style="width:16px;height:16px;image-rendering:pixelated;vertical-align:-4px;margin-right:4px">${sh.name} <b>${st.shells[k]}</b> <span class="mn-dim">${Gear.TIER_NAME[sh.tier]}</span></span>`).join("")}</div>`;
    el.querySelectorAll("[data-wear]").forEach((b) => (b.onclick = () => { Gear.wear(b.dataset.wear || null); }));
  };
})();
