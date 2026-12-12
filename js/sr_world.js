// Nā Ala Kai: the sea itself. The whole Archipelago after the Seal, at the island's own scale (32 px tiles, a person
// 32 px tall): about 1000 x 770 tiles (some fifty screens across), five regions with open blue channels between them
// (docs/SEA_ROADS.md, "Places"):
//   Kuleana Waters   the home island, Nalu's pier on its south shore, a fringing reef with a pass, a sand flat in the
//                    lagoon that dries at low tide, a rock islet off the east end, a fishing bank to the south
//   Reef Isles       atolls (a ring of reef round a lagoon, sand motu on the rim, a pass or two) and Hōkū Lae, the high
//                    island among them
//   Awa Nui Coast    the big island in the south-east: deep water close under its eastern cliffs, reef on its west
//   Ke Ahi           black volcanic islands in the east: lava shores, black sand, little reef
//   The Teeth        the north-west: a field of rock spires and reefs, two small islands
//
// Nothing per-pixel is kept for the whole map (bible, "Mobile: Memory"). The sea is a pure function of the position:
// each island adds its own depth (a shore shaped by a few harmonics, a reef line at a distance from it with passes, a
// lagoon floor), the deepest open ocean sits under it all, and the shallowest answer wins. From that:
//   - tile regions (64 x 64 tiles, built when first asked): depth, bottom and hazard per 32 px tile, for routes and fish;
//   - node grids (one per 256 px chunk, an 8 px lattice): shore distance and depth, for point queries and the painting;
//   - painted chunks (256 px, near the camera only, LRU): the sea floor seen through the water (sand with ripples,
//     seagrass, live and dead coral, rubble, lava rock, each tinted by the depth over it) and the land, with coral heads
//     and seagrass planted on it; and the Water map's flags and distances for the same pixels;
//   - the Water window: the painted chunks round the camera packed into one map for js/water.js's worker (see-through
//     over the floor, opaque in the deep), moved on as the camera goes.
// The tide (SRTime.tideInfo) raises and lowers the water over the static map: a cheap overlay paints the sand and reef
// the falling tide uncovers, and the same depth plus tide decides where a boat can float. Day, night, cloud shadow and
// lantern light are one low-resolution multiply pass ("light", drawn after the boat).
//
// window.SRWorld: see the API notes at the bottom. Modules registered here: "world" (10: land, the floor, the water,
// the tide's sand, surf on the reef), "worldProps" (30: piers, rocks behind the boat), "worldFront" (60: rocks in front
// of the boat), "light" (90: day and night, cloud shadow, lanterns, then the flames themselves).
(function () {
  const T = 32, TW = 1024, TH = 768, W = TW * T, H = TH * T, C = 8;
  const CH = 256, NCX = W / CH, NCY = H / CH, NN = CH / C + 1;             // painted chunks, and their node lattice
  const RT = 64, RX = TW / RT, RY = TH / RT;                               // tile regions
  const B_LAND = 0, B_SAND = 1, B_GRASS = 2, B_REEF = 3, B_ROCK = 4, B_DEEP = 5;            // bottom types
  const V_NONE = 0, V_WHITE = 1, V_BLACK = 2, V_RUBBLE = 3, V_CREST = 4;                    // (how a bottom looks)
  const HZ_NONE = 0, HZ_SHOAL = 1, HZ_REEF = 2, HZ_ROCK = 3;                                // hazards
  const TIDE_RANGE = 0.5;          // fathoms from the lowest spring low to the highest spring high (about 3 ft)
  const BOTTOM_NAMES = ["land", "sand", "seagrass", "reef", "rock", "deep"];
  const HIGH = 0, ATOLL = 1, ROCKI = 2, MOTU = 3, BANK = 4;
  const TAU = Math.PI * 2;
  const sm = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const angD = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return Math.abs(d); };

  const SRWorld = (window.SRWorld = {
    T, TW, TH, W, H, C, TIDE_RANGE, BOTTOM_NAMES, CH,
    B: { LAND: B_LAND, SAND: B_SAND, GRASS: B_GRASS, REEF: B_REEF, ROCK: B_ROCK, DEEP: B_DEEP },
    HZ: { NONE: HZ_NONE, SHOAL: HZ_SHOAL, REEF: HZ_REEF, ROCK: HZ_ROCK },
    built: false, water: null, rocks: [], dock: null, spawn: null, lights: [], weather: { cloud: 0, fog: 0, rain: 0 },
    islands: [], places: [],
  });

  // ================================================================ the archipelago (from the save's seed)
  let ISL = [], BUCK = null, BKX = 0, BKY = 0, worldSeed = -1;
  const BK = 2048;
  function island(o) {
    const r = o.rng;
    const I = Object.assign({ kind: HIGH, reef: 0, passes: [], rockyArcs: [], reefArc: null, rocky: 0, steep: 1, lag: 2.2, flats: [], nzA: 40, name: "", region: "" }, o);
    delete I.rng;
    I.h = [0.05 + r() * 0.09, r() * TAU, 0.03 + r() * 0.07, r() * TAU, 0.015 + r() * 0.04, r() * TAU, r() * 0.02, r() * TAU];
    if (I.kind === ROCKI || I.kind === MOTU) { I.h[0] *= 1.6; I.h[2] *= 1.5; }
    I.nzA = Math.min(I.nzA, I.R * 0.22);
    I.inf = I.R * 1.42 + (I.reef || 0) + (I.kind === BANK ? I.R * 0.6 + 18 * T : I.kind === ATOLL ? 26 * T : I.kind === HIGH ? 32 * T : 18 * T);
    I.idx = ISL.length; ISL.push(I);
    return I;
  }
  const rAt = (I, a) => I.R * (1 + I.h[0] * Math.sin(a + I.h[1]) + I.h[2] * Math.sin(2 * a + I.h[3]) + I.h[4] * Math.sin(3 * a + I.h[5]) + I.h[6] * Math.sin(5 * a + I.h[7]));
  // a point on an island's shore (or its reef line, off = px seaward) at an angle
  const shorePt = (I, a, off) => { const r = rAt(I, a) + (off || 0) / 0.92; return { x: I.x + Math.cos(a) * r, y: I.y + Math.sin(a) * r }; };
  // how much reef there is at an angle round an island: its arc (some shores have none) and its passes (gaps in it)
  function arcOn(I, a) { return !I.reef ? 0 : I.reefArc ? 1 - sm(I.reefArc[1] * 0.75, I.reefArc[1], angD(a, I.reefArc[0])) : 1; }
  function passOn(I, a) {
    let on = 1; const rr = (I.R + I.reef) / T;
    for (const p of I.passes) { const at = angD(a, p.a) * rr; on *= 1 - Math.exp(-((at / p.w) ** 2)); }
    return on;
  }
  const reefOn = (I, a) => arcOn(I, a) * passOn(I, a);
  function rockyAt(I, a) {
    if (I.rocky) return I.rocky;
    for (const q of I.rockyArcs) if (angD(a, q.a) < q.w) return 1;
    return 0;
  }

  function generate(seed) {
    ISL = []; const rocks = []; const places = [];
    const r = K.rng((seed ^ 0x5eaf00d) >>> 0), jit = (v) => (r() - 0.5) * v;
    const tp = (x, y) => ({ x: x * T, y: y * T });
    // ---- Kuleana Waters: the home island, its reef and pass, the sand flat, the islet, the bank to the south
    const home = island({ rng: r, name: "Kuleana", region: "Kuleana Waters", x: 300 * T, y: 250 * T, R: 42 * T, reef: 12 * T, lag: 2.3, steep: 1,
      passes: [{ a: 1.86, w: 1.8 }, { a: 3.6, w: 1.6 }], rockyArcs: [{ a: 3.1, w: 0.42 }, { a: -0.45, w: 0.3 }], reefArc: [1.9, 2.6], nzA: 40 });
    home.h[0] = 0.07; home.h[2] = 0.05; home.h[4] = 0.025; home.h[6] = 0.01;
    { const p = shorePt(home, 1.15, 6.5 * T); home.flats.push({ x: p.x, y: p.y, rx: 8.5 * T, ry: 3.4 * T }); }
    const islet = island({ rng: r, kind: ROCKI, name: "the islet", region: "Kuleana Waters", x: home.x + 74 * T, y: home.y + 16 * T, R: 2.4 * T, rocky: 1, steep: 1.6 });
    const bank = island({ rng: r, kind: BANK, name: "the Kuleana bank", region: "Kuleana Waters", x: home.x + 10 * T, y: home.y + 112 * T, R: 14 * T, top: 3.2 });
    // ---- the Reef Isles (north-east): atolls with sand motu on their rims, and Hōkū Lae among them
    const atolls = [];
    for (const [ax, ay, aR] of [[560, 120, 30], [660, 70, 24], [730, 170, 34], [620, 240, 20], [820, 95, 22]]) {
      const A = island({ rng: r, kind: ATOLL, reef: 1, name: "", region: "Reef Isles", x: (ax + jit(16)) * T, y: (ay + jit(14)) * T, R: (aR + jit(4)) * T, lag: 4 + r() * 3.5,
        passes: [{ a: r() * TAU, w: 2.2 }].concat(r() < 0.6 ? [{ a: r() * TAU, w: 1.8 }] : []) });
      atolls.push(A);
      const nm = 3 + ((r() * 4) | 0);
      for (let k = 0; k < nm; k++) {
        const a = r() * TAU; if (A.passes.some((p) => angD(a, p.a) < 0.35)) continue;
        const p = shorePt(A, a, 0);
        island({ rng: r, kind: MOTU, region: "Reef Isles", x: p.x, y: p.y, R: (1.6 + r() * 2.4) * T, steep: 0.9, nzA: 10 });
      }
    }
    atolls[0].name = "the north atoll"; atolls[2].name = "the long atoll"; atolls[1].name = "the far atoll";
    const hoku = island({ rng: r, name: "Hōkū Lae", region: "Reef Isles", x: 690 * T, y: 300 * T, R: 22 * T, reef: 9 * T, lag: 2, passes: [{ a: r() * TAU, w: 1.8 }], rockyArcs: [{ a: -1.2, w: 0.5 }] });
    // ---- Awa Nui Coast (south-east): the big island, deep under its east cliffs, reef on the west
    const awa = island({ rng: r, name: "Awa Nui", region: "Awa Nui Coast", x: 640 * T, y: 600 * T, R: 78 * T, reef: 11 * T, lag: 2.6, steep: 1.2,
      reefArc: [Math.PI * 0.95, 1.25], passes: [{ a: Math.PI * 0.82, w: 2 }], rockyArcs: [{ a: -0.2, w: 0.85 }], nzA: 40 });
    island({ rng: r, kind: BANK, name: "the Awa Nui bank", region: "Awa Nui Coast", x: 470 * T, y: 660 * T, R: 12 * T, top: 2.6 });
    // ---- Ke Ahi (east): black lava islands, little reef
    const keahi = island({ rng: r, name: "Ke Ahi", region: "Ke Ahi", x: 905 * T, y: 420 * T, R: 34 * T, rocky: 2, steep: 1.8, reef: 7 * T, reefArc: [Math.PI, 0.9], passes: [{ a: Math.PI * 1.1, w: 1.6 }], nzA: 30 });
    for (const [kx, ky, kR] of [[960, 330, 9], [860, 520, 7], [975, 500, 5]]) island({ rng: r, name: "", region: "Ke Ahi", x: (kx + jit(10)) * T, y: (ky + jit(10)) * T, R: kR * T, rocky: 2, steep: 2 });
    // ---- the Teeth (north-west): a field of rock spires among reef patches, two small islands
    const teeth = [];
    for (let k = 0; k < 46; k++) {
      const x = 60 + r() * 220, y = 40 + r() * 150; if (Math.hypot(x - 300, y - 250) < 90) continue;
      teeth.push(island({ rng: r, kind: ROCKI, region: "The Teeth", x: x * T, y: y * T, R: (0.9 + r() * 2.6) * T, rocky: 1, steep: 2.2 }));
    }
    for (let k = 0; k < 7; k++) island({ rng: r, kind: BANK, region: "The Teeth", x: (70 + r() * 200) * T, y: (50 + r() * 140) * T, R: (5 + r() * 7) * T, top: 0.5 + r() * 1.2 });
    const tA = island({ rng: r, name: "Mokuʻā", region: "The Teeth", x: 150 * T, y: 95 * T, R: 13 * T, reef: 6 * T, lag: 1.8, passes: [{ a: r() * TAU, w: 1.6 }], rockyArcs: [{ a: r() * TAU, w: 0.8 }] });
    island({ rng: r, name: "", region: "The Teeth", x: 235 * T, y: 160 * T, R: 8 * T, rocky: 1, steep: 1.6 });
    // ---- a few more banks out in the channels
    for (const [bx, by] of [[450, 380], [180, 520], [800, 680], [420, 120]]) island({ rng: r, kind: BANK, region: "", x: (bx + jit(30)) * T, y: (by + jit(30)) * T, R: (8 + r() * 8) * T, top: 4 + r() * 5 });

    // ---- buckets: which islands can reach which 2048 px square
    BKX = Math.ceil(W / BK); BKY = Math.ceil(H / BK); BUCK = Array.from({ length: BKX * BKY }, () => []);
    for (const I of ISL) {
      const x0 = Math.max(0, Math.floor((I.x - I.inf) / BK)), x1 = Math.min(BKX - 1, Math.floor((I.x + I.inf) / BK)), y0 = Math.max(0, Math.floor((I.y - I.inf) / BK)), y1 = Math.min(BKY - 1, Math.floor((I.y + I.inf) / BK));
      for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) BUCK[by * BKX + bx].push(I);
    }
    // ---- rocks: awash on the reef crests, off the rocky shores, round the spires
    const addRock = (x, y, rr) => { if (x > 40 && y > 40 && x < W - 40 && y < H - 40) rocks.push({ x, y, r: rr, seed: rocks.length * 7 + 3 }); };
    for (const I of ISL) {
      if (I.kind === HIGH && I.reef) for (let a = 0; a < TAU; a += 0.09 + r() * 0.1) { if (reefOn(I, a) < 0.8 || r() > 0.42) continue; const p = shorePt(I, a, I.reef + jit(0.6 * T)); addRock(p.x, p.y, 13 + r() * 14); }
      if (I.kind === ATOLL) for (let a = 0; a < TAU; a += 0.12 + r() * 0.12) { if (I.passes.some((p) => angD(a, p.a) < 0.3) || r() > 0.35) continue; const p = shorePt(I, a, jit(0.8 * T)); addRock(p.x, p.y, 12 + r() * 12); }
      if (I.kind === HIGH) for (let a = 0; a < TAU; a += 0.1 + r() * 0.12) { if (!rockyAt(I, a) || r() > 0.5) continue; const p = shorePt(I, a, (1.2 + r() * 1.8) * T); addRock(p.x, p.y, 12 + r() * 15); }
      if (I.kind === ROCKI) for (let k = 0; k < 2 + ((r() * 3) | 0); k++) { const a = r() * TAU, p = shorePt(I, a, (0.8 + r() * 2) * T); addRock(p.x, p.y, 10 + r() * 14); }
    }
    SRWorld.rocks = rocks;
    ROCKB = new Map();
    for (const R of rocks) { const k = ((R.x / 512) | 0) + "," + ((R.y / 512) | 0); let a = ROCKB.get(k); if (!a) ROCKB.set(k, (a = [])); a.push(R); }
    // ---- Nalu's pier: from the beach on the home island's south shore into the lagoon, a T at its end
    const pa = 1.5, pb = shorePt(home, pa, 0), dx = Math.round(pb.x), dTop = Math.round(pb.y - 20), dEnd = Math.round(pb.y + 5.4 * T);
    SRWorld.dock = { x: dx, stem: [dx - 30, dTop, dx + 30, dEnd - 50], tee: [dx - 130, dEnd - 50, dx + 130, dEnd + 14], deckH: 12 };
    SRWorld.spawn = { x: dx + 130 + 46, y: dEnd + 30, h: Math.PI / 2 + 0.25 };
    // ---- the chart's named places (for orders to Nalu, and where you are)
    const out = (I, a, off) => { const p = shorePt(I, a, off); return { x: p.x, y: p.y }; };
    places.push(Object.assign({ id: "pier", name: "Nalu's pier", home: true }, { x: SRWorld.spawn.x, y: SRWorld.spawn.y }));
    places.push(Object.assign({ id: "flat", name: "the sand flat" }, { x: home.flats[0].x, y: home.flats[0].y + home.flats[0].ry + 2.4 * T }));
    places.push(Object.assign({ id: "pass", name: "the pass" }, out(home, home.passes[0].a, home.reef)));
    places.push(Object.assign({ id: "drop", name: "the drop-off" }, out(home, home.passes[0].a, home.reef + 9 * T)));
    places.push(Object.assign({ id: "islet", name: "the islet" }, { x: islet.x, y: islet.y + islet.R + 4 * T }));
    places.push(Object.assign({ id: "bank", name: "the Kuleana bank" }, { x: bank.x, y: bank.y }));
    places.push(Object.assign({ id: "teeth", name: "the Teeth" }, out(tA, Math.PI * 0.4, tA.reef + 14 * T)));
    places.push(Object.assign({ id: "atoll", name: "the north atoll's pass" }, out(atolls[0], atolls[0].passes[0].a, 6 * T)));
    places.push(Object.assign({ id: "hoku", name: "Hōkū Lae" }, out(hoku, hoku.passes[0].a, hoku.reef + 6 * T)));
    places.push(Object.assign({ id: "keahi", name: "Ke Ahi" }, out(keahi, Math.PI, keahi.reef + 10 * T)));
    places.push(Object.assign({ id: "awa", name: "Awa Nui" }, out(awa, awa.passes[0].a, awa.reef + 8 * T)));
    SRWorld.places = places;
    SRWorld.islands = ISL;
    SRWorld.home = home;
  }

  // ================================================================ the field: everything at one point
  // after field(x, y): FS signed distance to the shore (px, water positive; huge in open water), FD depth (fathoms at
  // mean tide; inland, minus the tiles to the water), FB bottom, FV how it looks, FR rocky shore (0 beach, 1 rock, 2
  // lava), FON how much reef there is (for the surf), FCR on the reef's crest
  let FS = 0, FD = 0, FB = 0, FV = 0, FR = 0, FON = 0, FCR = 0;
  const ocean = (x, y) => 38 + 120 * K.fbm(x / 5200 + 3.3, y / 5200, 2);
  const EMPTY = [];
  function field(x, y) {
    const bl = BUCK ? BUCK[clamp((y / BK) | 0, 0, BKY - 1) * BKX + clamp((x / BK) | 0, 0, BKX - 1)] : EMPTY;
    let bestD = ocean(x, y), bestB = B_DEEP, bestV = V_NONE, sMin = 1e9, sR = 0, on0 = 0, cr = 0;
    if (bl.length) {
      let nz = 0, nz2 = 0, nz3 = 0, noised = false;
      for (let q = 0; q < bl.length; q++) {
        const I = bl[q], dx = x - I.x, dy = y - I.y; if (Math.abs(dx) > I.inf || Math.abs(dy) > I.inf) continue;
        const dist = Math.sqrt(dx * dx + dy * dy); if (dist > I.inf) continue;
        if (!noised) { noised = true; nz = K.fbm(x / 150, y / 150, 3) - 0.5; nz2 = K.noise(x / 70, y / 70) - 0.5; nz3 = K.noise(x / 23 + 40, y / 23) - 0.5; }
        const a = Math.atan2(dy, dx);
        let d, b = B_SAND, v = V_NONE;
        if (I.kind === BANK) {
          const e = dist / I.R; d = I.top + e * e * 7 + nz2 * 0.9 + Math.max(0, e - 1) * 6;
          b = d < 5 ? B_REEF : d < 12 ? (nz3 > 0.1 ? B_ROCK : B_SAND) : B_DEEP; v = d < 5 ? V_NONE : V_RUBBLE;
          if (d < bestD) { bestD = d; bestB = b; bestV = v; on0 = 0; cr = 0; }
          continue;
        }
        const rr = rAt(I, a);
        if (I.kind === ATOLL) {
          const qq = (dist - rr) * 0.92 + nz * 24, cw = 0.9 * T, on = reefOn(I, a);
          let crest = 0;
          if (qq < -cw) {
            const inner = (-qq - cw) / T;
            d = lerp(0.7, I.lag + nz2 * 1.6, sm(0, 3.2, inner)); b = nz3 > 0.18 && d > 2 ? B_GRASS : B_SAND; v = V_WHITE;
            const pr = K.noise(x / 75 + I.idx * 7, y / 75); if (pr > 0.8) { d = Math.min(d, 0.45 + (0.9 - pr) * 14); b = B_REEF; v = V_NONE; }
          } else if (qq < cw) { d = 0.24 + nz3 * 0.3; b = B_REEF; v = V_CREST; crest = 1; }
          else { d = 0.3 + (qq - cw) / T * 7; b = d < 14 ? B_REEF : B_DEEP; v = d < 14 ? V_RUBBLE : V_NONE; }
          if (on < 1) { const ch = qq < -cw ? d : 2.6 + Math.max(0, (qq - cw) / T) * 6 + nz2; d = lerp(Math.max(d, ch), d, on); if (on < 0.5) { b = d > 12 ? B_DEEP : B_SAND; v = V_WHITE; crest = 0; } }
          if (d < bestD) { bestD = d; bestB = b; bestV = v; on0 = on; cr = crest; }
          continue;
        }
        // high islands, rock spires and motu
        const s = (dist - rr) * 0.92 + nz * I.nzA;
        if (s < sMin) { sMin = s; sR = I.kind === MOTU ? 0 : rockyAt(I, a); }
        if (s <= 0) continue;
        const st = s / T, rky = I.kind === MOTU ? 0 : rockyAt(I, a), steep = I.steep * (rky ? 1.6 : 1);
        const arc = arcOn(I, a), on = arc * passOn(I, a);
        let crest = 0;
        // no reef along this shore: the bottom shelves away steeply
        const steepD = st < 8 ? 0.1 + st * 0.9 * steep : 0.1 + 7.2 * steep + (st - 8) * 3.5 * steep;
        d = steepD;
        if (arc > 0.01) {
          const inshore = 0.1 + st * 0.35 * steep, lag = I.lag + nz2 * 1.0, dr = (s - I.reef) / T, pon = on / Math.max(0.01, arc);
          const base = Math.min(inshore, lag + Math.max(0, dr + 1) * 6);
          let dd;
          if (dr >= 0.4) dd = Math.max(base, 0.3 + (dr - 0.4) * 9);
          else {
            let rf;
            if (dr < -1.6) rf = base;
            else if (dr < -0.5) rf = lerp(Math.min(inshore, lag), 0.9 + nz3 * 0.4, sm(-1.6, -0.9, dr));
            else rf = 0.28 + nz3 * 0.36;
            dd = lerp(base, rf, pon);
          }
          d = lerp(steepD, dd, arc);
          if (on > 0.5 && dr > -1.2 && dr < 0.6) { b = B_REEF; v = dr > -0.4 ? V_CREST : V_NONE; crest = dr > -0.35 && dr < 0.35 && on > 0.45 ? 1 : 0; }
          else if (on > 0.5 && dr >= 0.6 && d < 14) { b = B_REEF; v = V_RUBBLE; }
        }
        for (const f of I.flats) { const e = Math.hypot((x - f.x) / f.rx, (y - f.y) / f.ry); if (e < 1.3) { let fl = 0.06 + 0.5 * sm(0.55, 1.25, e) + nz3 * 0.12; if (K.noise(x / 11 + 9, y / 11) > 0.74) fl += 0.22; if (fl < d) { d = fl; b = B_SAND; v = V_NONE; crest = 0; } } }
        if (b === B_SAND && !crest) {
          if (rky && st < 1.8) { b = B_ROCK; v = rky === 2 ? V_BLACK : V_NONE; }
          else if (d > 13) b = B_DEEP;
          else if (K.noise(x / 140 + 5, y / 140) > 0.58 && d < 4.5 && d > 0.5) b = B_GRASS;
          if (I.rocky === 2 && b === B_SAND) v = V_BLACK;
        }
        if (d < bestD) { bestD = d; bestB = b; bestV = v; on0 = on; cr = crest; }
      }
    }
    if (sMin <= 0) { FS = sMin; FD = sMin / T; FB = B_LAND; FV = 0; FR = sR; FON = 0; FCR = 0; return; }
    FS = Math.min(sMin, 4000); FD = Math.max(0.04, Math.min(160, bestD)); FB = bestB; FV = bestV; FR = sR; FON = on0; FCR = cr;
  }
  // depth in fathoms -> the Water renderer's band value (16 / 32 / 54 split shallows, shallow, mid and deep water)
  const band = (d) => (d <= 0.6 ? 6 + (d / 0.6) * 8 : d <= 2.4 ? 14 + ((d - 0.6) / 1.8) * 16 : d <= 8 ? 30 + ((d - 2.4) / 5.6) * 22 : 52 + Math.min(70, (d - 8) * 1.6));

  // ================================================================ node grids (per 256 px chunk, LRU)
  // S shore distance, D depth, KB bottom | look << 3, RK rocky | crest << 2; NA/NB the floor's slow noises, kept here so
  // the painter reads them by interpolation instead of computing them per pixel
  const nodes = new Map(); const NODE_CAP = 900;
  function nodeGrid(cx, cy) {
    const key = cy * NCX + cx; let n = nodes.get(key);
    if (n) return n;           // (first in, first out: a grid evicted near the boat is simply made again)
    const M = NN * NN;
    n = { S: new Float32Array(M), D: new Float32Array(M), KB: new Uint8Array(M), RK: new Uint8Array(M), ON: new Uint8Array(M) };
    const x0 = cx * CH, y0 = cy * CH;
    for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) {
      const k = j * NN + i; field(x0 + i * C, y0 + j * C);
      n.S[k] = FS; n.D[k] = FD; n.KB[k] = FB | (FV << 3); n.RK[k] = FR | (FCR << 2); n.ON[k] = Math.round(FON * 255);
    }
    nodes.set(key, n);
    if (nodes.size > NODE_CAP) nodes.delete(nodes.keys().next().value);
    return n;
  }
  // bilinear read of a node array at a world point
  let NQ_u = 0, NQ_v = 0, NQ_k = 0, NQ_n = null;
  function nodeAt(x, y) {
    x = clamp(x, 0, W - 0.01); y = clamp(y, 0, H - 0.01);
    const cx = (x / CH) | 0, cy = (y / CH) | 0, n = nodeGrid(cx, cy), fx = (x - cx * CH) / C, fy = (y - cy * CH) / C, i = fx | 0, j = fy | 0;
    NQ_u = fx - i; NQ_v = fy - j; NQ_k = j * NN + i; NQ_n = n; return n;
  }
  const bil = (A) => { const k = NQ_k, u = NQ_u, v = NQ_v; return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + NN] * (1 - u) + A[k + NN + 1] * u) * v; };
  function depthAt(x, y) { if (x < 0 || y < 0 || x >= W || y >= H) return 100; const n = nodeAt(x, y); return bil(n.D); }
  function shoreAt(x, y) { const n = nodeAt(x, y); let s = bil(n.S); if (s > -6 && s < 6) s += (K.noise(x / 5, y / 5) - 0.5) * 3; return s; }
  function isLand(x, y) { if (x < 0 || y < 0 || x >= W || y >= H) return false; return shoreAt(x, y) <= 0; }
  const tideOffset = () => { const E = window.SR && SR.env; return E ? (E.tide.h - 0.5) * TIDE_RANGE : 0; };

  // ================================================================ tile regions (64 x 64 tiles, LRU)
  const regions = new Map(); const REG_CAP = 260;
  function region(rx, ry) {
    const key = ry * RX + rx; let g = regions.get(key);
    if (g) return g;
    const N = RT * RT; g = { D: new Int16Array(N), B: new Uint8Array(N), Hz: new Uint8Array(N) };
    for (let j = 0; j < RT; j++) for (let i = 0; i < RT; i++) {
      const tx = rx * RT + i, ty = ry * RT + j, k = j * RT + i, cx = tx * T + 16, cy = ty * T + 16;
      field(cx, cy);
      g.D[k] = Math.round(clamp(FD, -300, 300) * 100); g.B[k] = FB;
      let hz = HZ_NONE;
      if (FB === B_REEF && FD < 0.7) hz = HZ_REEF; else if (FB !== B_LAND && FD < 0.5) hz = HZ_SHOAL;
      if (rocksNear(cx, cy, 24)) hz = HZ_ROCK;
      g.Hz[k] = hz;
    }
    regions.set(key, g);
    if (regions.size > REG_CAP) regions.delete(regions.keys().next().value);
    return g;
  }
  function tileRec(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= TW || ty >= TH) return -1;
    const g = region((tx / RT) | 0, (ty / RT) | 0); TR_g = g; return (ty % RT) * RT + (tx % RT);
  }
  let TR_g = null;
  // can a boat of this draft float in this tile at the present tide (no land, no rock, not the pier)? For routes.
  function tileOK(tx, ty, draft) {
    const k = tileRec(tx, ty); if (k < 0) return false;
    const g = TR_g; if (g.B[k] === B_LAND || g.Hz[k] === HZ_ROCK || g.D[k] / 100 + tideOffset() < draft) return false;
    const D = SRWorld.dock; if (D && onDock((tx + 0.5) * T, (ty + 0.5) * T, 20)) return false;
    return true;
  }
  function bottomAt(x, y) { const k = tileRec((x / T) | 0, (y / T) | 0); return k < 0 ? B_DEEP : TR_g.B[k]; }
  function tileDepth(tx, ty) { const k = tileRec(tx, ty); return k < 0 ? 100 : TR_g.D[k] / 100; }

  // ================================================================ rocks, the pier, what blocks her
  let ROCKB = new Map();
  function rocksNear(x, y, pad) {
    const bx = (x / 512) | 0, by = (y / 512) | 0;
    for (let j = by - 1; j <= by + 1; j++) for (let i = bx - 1; i <= bx + 1; i++) {
      const a = ROCKB.get(i + "," + j); if (!a) continue;
      for (const R of a) { const dx = x - R.x, dy = (y - R.y) * 1.35, rr = R.r + (pad || 0); if (dx * dx + dy * dy < rr * rr) return R; }
    }
    return null;
  }
  function rockAt(x, y, pad) { return rocksNear(x, y, pad); }
  function rocksIn(x0, y0, x1, y1) {
    const out = [];
    for (let j = Math.floor(y0 / 512) - 1; j <= Math.floor(y1 / 512) + 1; j++) for (let i = Math.floor(x0 / 512) - 1; i <= Math.floor(x1 / 512) + 1; i++) { const a = ROCKB.get(i + "," + j); if (a) for (const R of a) if (R.x > x0 - 60 && R.x < x1 + 60 && R.y > y0 - 60 && R.y < y1 + 80) out.push(R); }
    return out;
  }
  function inRect(x, y, r, pad) { return x >= r[0] - pad && x <= r[2] + pad && y >= r[1] - pad && y <= r[3] + pad; }
  function onDock(x, y, pad) { const D = SRWorld.dock; return !!D && (inRect(x, y, D.stem, pad || 0) || inRect(x, y, D.tee, pad || 0)); }
  // 0 free; 1 land; 2 rock; 3 too shallow for this draft (fathoms) at the present tide; 4 the pier; 5 the map's edge
  function blocked(x, y, draft) {
    if (x < 8 || y < 8 || x >= W - 8 || y >= H - 8) return 5;
    if (isLand(x, y)) return 1;
    if (onDock(x, y, 1)) return 4;
    if (rockAt(x, y, 0)) return 2;
    if (draft !== undefined && depthAt(x, y) + tideOffset() < draft) return 3;
    return 0;
  }
  // which way is open water from here (unit vector toward deeper water / away from the obstacle)
  function normalAt(x, y) {
    const R = rockAt(x, y, 14); if (R) { const dx = x - R.x, dy = (y - R.y) * 1.35, l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l }; }
    const D = SRWorld.dock;
    if (D && onDock(x, y, 18)) { const r = inRect(x, y, D.tee, 18) ? D.tee : D.stem, cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2, hx = (x - cx) / ((r[2] - r[0]) / 2), hy = (y - cy) / ((r[3] - r[1]) / 2); return Math.abs(hx) > Math.abs(hy) ? { x: Math.sign(hx) || 1, y: 0 } : { x: 0, y: Math.sign(hy) || 1 }; }
    const e = 12, a = (px, py) => (isLand(px, py) ? -2 : depthAt(px, py));
    let gx = a(x + e, y) - a(x - e, y), gy = a(x, y + e) - a(x, y - e);
    if (x < 16) gx += 1; if (x > W - 16) gx -= 1; if (y < 16) gy += 1; if (y > H - 16) gy -= 1;
    const l = Math.hypot(gx, gy); return l > 1e-6 ? { x: gx / l, y: gy / l } : { x: 0, y: 1 };
  }
  // how loud the surf is here (0..1): breakers on the reef crests within reach, and the rocks' wash
  let surfT = -1, surfV = 0, surfX = 0, surfY = 0;
  function surfAt(x, y) {
    if (SR.time < surfT && Math.abs(x - surfX) < 40 && Math.abs(y - surfY) < 40) return surfV;
    surfT = SR.time + 0.3; surfX = x; surfY = y;
    let s = 0;
    const R0 = 700, cx0 = Math.floor((x - R0) / CH), cx1 = Math.floor((x + R0) / CH), cy0 = Math.floor((y - R0) / CH), cy1 = Math.floor((y + R0) / CH);
    for (let cy = Math.max(0, cy0); cy <= Math.min(NCY - 1, cy1); cy++) for (let cx = Math.max(0, cx0); cx <= Math.min(NCX - 1, cx1); cx++) {
      const n = nodes.get(cy * NCX + cx); if (!n) continue;
      for (let k = 0; k < n.RK.length; k += 3) if (n.RK[k] & 4) { const px = cx * CH + (k % NN) * C, py = cy * CH + ((k / NN) | 0) * C, d = Math.hypot(px - x, py - y); if (d < R0) s += (1 - d / R0) * 0.012; }
    }
    for (const R of rocksIn(x - 360, y - 360, x + 360, y + 360)) { const d = Math.hypot(R.x - x, R.y - y); if (d < 360) s += (1 - d / 360) * 0.2; }
    return (surfV = Math.min(1, s));
  }
  // the region and the nearest named island, for the HUD and the logbook
  function regionAt(x, y) {
    let best = null, bd = 1e12;
    for (const I of ISL) { if (!I.region) continue; const d = Math.hypot(I.x - x, I.y - y) - I.R; if (d < bd) { bd = d; best = I; } }
    return best && bd < 160 * T ? best.region : "the open sea";
  }
  // the nearest stretch of reef crest (for a fish digging for it), within r px
  function crestNear(x, y, r) {
    let best = null, bd = r || 600;
    const cx0 = Math.floor((x - bd) / CH), cx1 = Math.floor((x + bd) / CH), cy0 = Math.floor((y - bd) / CH), cy1 = Math.floor((y + bd) / CH);
    for (let cy = Math.max(0, cy0); cy <= Math.min(NCY - 1, cy1); cy++) for (let cx = Math.max(0, cx0); cx <= Math.min(NCX - 1, cx1); cx++) {
      const n = nodeGrid(cx, cy);
      for (let k = 0; k < n.RK.length; k += 2) if (n.RK[k] & 4) { const px = cx * CH + (k % NN) * C, py = cy * CH + ((k / NN) | 0) * C, d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = { x: px, y: py }; } }
    }
    return best;
  }

  // ================================================================ building
  function build() {
    const S = window.SR, seed = S && Number.isFinite(S.seed) ? S.seed | 0 : 4242;
    if (SRWorld.built && seed === worldSeed) return;
    const t0 = performance.now();
    worldSeed = seed;
    nodes.clear(); regions.clear(); chunks.clear(); WIN = null; dockArt = null;
    generate(seed);
    SRWorld.water = null;
    SRWorld.built = true;
    SRWorld.buildMs = Math.round(performance.now() - t0);
  }

  // ================================================================ painted chunks: the floor, the land, the Water map
  const chunks = new Map(); let CHUNK_CAP = 60;
  const art = (key, fn) => cache[key] || (cache[key] = fn());
  const cache = {};
  const mixP = (a, b, f) => { const ar = a & 255, ag = (a >>> 8) & 255, ab = (a >>> 16) & 255; return (255 << 24) | ((ab + ((((b >>> 16) & 255) - ab) * f)) << 16) | ((ag + ((((b >>> 8) & 255) - ag) * f)) << 8) | (ar + (((b & 255) - ar) * f)); };
  const shadeP = (a, f) => (255 << 24) | (Math.min(255, ((a >>> 16) & 255) * f) << 16) | (Math.min(255, ((a >>> 8) & 255) * f) << 8) | Math.min(255, (a & 255) * f);
  let TX = null;
  function textures() {
    if (TX) return TX;
    const A = Level.assets(), px = A.px, t = (n, alt) => (px[n] ? px[n] : px[alt]);
    const P = PAL.packed;
    TX = {
      sand: t("tex_sand").data, grass: t("tex_grass").data, rock: t("tex_rock").data, sandO: t("tex_sand"), grassO: t("tex_grass"),
      live: t("tex_corallive", "tex_rock"), dead: t("tex_coraldead", "tex_rock"), pink: t("tex_pinkcoral", "tex_rock"), crock: t("tex_coralrock", "tex_rock"), peb: t("tex_pebble", "tex_sand"), bas: t("tex_basalt", "tex_rock"),
      SA: P.sand, OB: P.obsidian, GR: P.grass, FE: P.fern, PA: P.palm, BO: P.bone, WA: P.water, WS: P.water_shallow, ST: P.stone, SO: P.soil,
      EDGE: PAL.pk([22, 84, 40]), EDGE2: PAL.pk([36, 112, 46]), WHITE: PAL.pk([250, 242, 226]),
    };
    return TX;
  }
  // a texture laid in big patches, each shifted and sometimes mirrored, so its repeat never shows (wa, wb: the warp)
  const patch = (tx, x, y, wa, wb, salt, cell) => {
    const Sz = tx.w, M = Sz - 1, pcx = Math.floor((x + wa * 30) / cell), pcy = Math.floor((y + wb * 30) / cell);
    let u = (x + ((K.hash2(pcx, pcy, salt) * Sz) | 0)) & M; if (K.hash2(pcx, pcy, salt + 17) > 0.5) u = M - u;
    return tx.data[u + (((y + ((K.hash2(pcx, pcy, salt + 9) * Sz) | 0)) & M) * Sz)];
  };
  function makeChunk(cx, cy) {
    const c = { cx, cy, x0: cx * CH, y0: cy * CH, n: nodeGrid(cx, cy), row: 0, done: false, cv: null, g: null, im: null, out: null, flags: new Uint8Array(CH * CH), dist: new Uint8Array(CH * CH), crest: [], mask: null, tq: null, tide: null, lv: -999 };
    // the floor's slow noises at the nodes (read by interpolation per pixel)
    const M = NN * NN; c.aux = new Float32Array(M * 4);
    for (let j = 0; j < NN; j++) for (let i = 0; i < NN; i++) {
      const x = c.x0 + i * C, y = c.y0 + j * C, k = (j * NN + i) * 4;
      c.aux[k] = K.noise(x / 26, y / 26); c.aux[k + 1] = K.noise(x / 26 + 70, y / 26); c.aux[k + 2] = K.fbm(x / 40 + 9, y / 40, 2); c.aux[k + 3] = K.noise(x / 18, y / 18);
    }
    let shallowish = false; for (let k = 0; k < M; k++) if (c.n.D[k] < 0.55 && c.n.S[k] > -8) { shallowish = true; break; }
    if (shallowish) c.tq = { qd: new Uint8Array(CH * CH), kind: new Uint8Array(CH * CH) };
    [c.cv, c.g] = K.canvas(CH, CH); c.im = c.g.createImageData(CH, CH); c.out = new Uint32Array(c.im.data.buffer);
    for (let k = 0; k < M; k++) if (c.n.RK[k] & 4) { const i = k % NN, j = (k / NN) | 0; if (i < NN - 1 && j < NN - 1) c.crest.push({ x: c.x0 + i * C + (K.hash2(cx * 64 + i, cy * 64 + j, 3) - 0.5) * 6, y: c.y0 + j * C + (K.hash2(cx * 64 + i, cy * 64 + j, 4) - 0.5) * 6, on: c.n.ON[k] / 255, ph: K.hash2(cx * 64 + i, cy * 64 + j, 9) }); }
    return c;
  }
  const EXPOSE = 0.33;
  function bakeRows(c, n) {
    const X = textures(), N = c.n, S = N.S, D = N.D, KB = N.KB, RK = N.RK, AX = c.aux, out = c.out, flags = c.flags, dist = c.dist;
    const SA = X.SA, OB = X.OB, GR = X.GR, FE = X.FE, PA = X.PA, BO = X.BO, WA = X.WA, WS = X.WS;
    const B = PAL.bayer, y1 = Math.min(CH, c.row + n);
    for (let ly = c.row; ly < y1; ly++) {
      const j = ly >> 3, v = (ly & 7) / 8, wy = c.y0 + ly;
      for (let lx = 0; lx < CH; lx++) {
        const i = lx >> 3, u = (lx & 7) / 8, k = j * NN + i, wx = c.x0 + lx, p = ly * CH + lx;
        const w00 = (1 - u) * (1 - v), w10 = u * (1 - v), w01 = (1 - u) * v, w11 = u * v;
        let s = S[k] * w00 + S[k + 1] * w10 + S[k + NN] * w01 + S[k + NN + 1] * w11;
        if (s > -6 && s < 6) s += (K.noise(wx / 5, wy / 5) - 0.5) * 3;
        const ka = k * 4, a0 = AX[ka] * w00 + AX[ka + 4] * w10 + AX[ka + NN * 4] * w01 + AX[ka + NN * 4 + 4] * w11;
        const a1 = AX[ka + 1] * w00 + AX[ka + 5] * w10 + AX[ka + NN * 4 + 1] * w01 + AX[ka + NN * 4 + 5] * w11;
        const a2 = AX[ka + 2] * w00 + AX[ka + 6] * w10 + AX[ka + NN * 4 + 2] * w01 + AX[ka + NN * 4 + 6] * w11;
        const a3 = AX[ka + 3] * w00 + AX[ka + 7] * w10 + AX[ka + NN * 4 + 3] * w01 + AX[ka + NN * 4 + 7] * w11;
        const dth = B(wx, wy) + 0.5;
        // which node's bottom: by the bilinear weights against a dither, so two bottoms meet in a grainy blend
        const thr = dth * 0.55 + a0 * 0.45;
        const kk = thr < w00 ? k : thr < w00 + w10 ? k + 1 : thr < w00 + w10 + w01 ? k + NN : k + NN + 1;
        const rk = RK[kk] & 3;
        let col;
        if (s <= 0) {
          const l = -s;
          flags[p] = 1 | (l < 10 && rk === 0 ? 4 : 0); dist[p] = Math.min(255, 1 + l) | 0;
          if (rk) {
            // lava rock: the island's obsidian (or the black volcanic stone), a dark rim at the sea and a lit north edge
            const edge = l + (a3 - 0.5) * 12;
            if (edge < 14 || rk === 2) {
              col = rk === 2 ? patch(X.bas, wx, wy, a0, a1, 31, 150) : mixP(X.rock[(wx & 31) | ((wy & 31) << 5)], OB[1], 0.3);
              if (rk === 2 && edge > 40 && a2 > 0.55) col = mixP(X.grass[(wx & 31) | ((wy & 31) << 5)], OB[2], 0.45);
              if (l < 2) col = OB[1]; else if (l < 5 && edge < 9) col = mixP(col, OB[1], 0.35);
            } else col = patch(X.grassO, wx, wy, a0, a1, 3, 72);
          } else {
            const sandW = 52 + (a3 - 0.5) * 34;
            if (l < sandW) {
              col = patch(X.sandO, wx, wy, a0, a1, 1, 72);
              if (l < 7) col = mixP(col, SA[0], 0.55); else if (l < 12 && dth > 0.4) col = mixP(col, SA[0], 0.3);
              if (K.hash2(wx >> 1, wy >> 1, 91) > 0.9968) col = K.hash2(wx, wy, 3) > 0.5 ? X.WHITE : PAL.pk([246, 214, 204]);
            } else if (l < sandW + 2) col = X.EDGE;
            else if (l < sandW + 4 && dth > 0.5) col = X.EDGE2;
            else { col = patch(X.grassO, wx, wy, a0, a1, 3, 72); if (a2 > 0.64 && dth > 0.6) col = GR[1]; }
          }
          if (c.tq) c.tq.qd[p] = 255;
        } else {
          const d = D[k] * w00 + D[k + 1] * w10 + D[k + NN] * w01 + D[k + NN + 1] * w11;
          flags[p] = 2; dist[p] = Math.max(1, Math.min(255, band(d), s * 1.6 + 1)) | 0;
          const kb = KB[kk], bt = kb & 7, lk = kb >> 3;
          // the floor itself, lit from the top-left like everything else
          if (bt === B_REEF) {
            if (lk === V_CREST) { col = patch(X.dead, wx, wy, a0, a1, 41, 150); if (a3 > 0.66) col = mixP(col, OB[3], 0.5); }
            else if (lk === V_RUBBLE) col = mixP(patch(X.crock, wx, wy, a0, a1, 43, 150), WA[0], 0.25);
            else col = a2 > 0.6 ? patch(X.pink, wx, wy, a0, a1, 45, 150) : patch(X.live, wx, wy, a0, a1, 47, 150);
          } else if (bt === B_ROCK) {
            col = lk === V_BLACK ? patch(X.bas, wx, wy, a0, a1, 31, 150) : lk === V_RUBBLE ? patch(X.crock, wx, wy, a0, a1, 43, 150) : mixP(X.rock[(wx & 31) | ((wy & 31) << 5)], OB[2], 0.35);
          } else {
            // sand: drifts of pebbled grit, and the ripples the current leaves (wavy bars, lit on one flank)
            col = patch(X.sandO, wx, wy, a0, a1, 1, 72);
            if (lk === V_BLACK) col = mixP(col, OB[2], 0.72);
            else if (lk === V_WHITE) col = mixP(col, BO[5], 0.32);
            if (a2 > 0.7 && lk !== V_BLACK) col = patch(X.peb, wx, wy, a0, a1, 11, 150);
            const rip = ((wx * 0.3 + wy * 0.95 + a3 * 9) % 5.2 + 5.2) % 5.2;
            if (rip < 1) col = mixP(col, lk === V_BLACK ? OB[1] : SA[0], 0.4); else if (rip < 1.8) col = mixP(col, lk === V_BLACK ? OB[4] : SA[4], 0.28);
            if (bt === B_GRASS) {
              // seagrass: short blades leaning with the current, dark at the root, catching light at the tip
              const bl = K.hash2(wx, (wy + ((wx * 7) & 3)) >> 2, 77);
              if (bl < a2 * 0.85) col = (wy & 3) === 0 ? PA[4] : bl < a2 * 0.4 ? FE[2] : FE[3];
              else if (bl < a2) col = mixP(col, FE[1], 0.35);
            }
            if (bt === B_DEEP) col = mixP(col, WA[0], 0.5);
          }
          // the water over it: the floor drifts toward the sea's own colour with depth, in dithered steps
          const f = Math.min(0.9, 0.05 + d * 0.1), fq = Math.min(1, Math.floor((f + (dth - 0.5) * 0.14) * 7) / 7);
          col = mixP(col, d < 1.2 ? WS[3] : d < 3 ? WS[1] : d < 6 ? WA[3] : WA[1], fq);
          if (c.tq) { if (d < EXPOSE) { c.tq.qd[p] = Math.round(d * 400); c.tq.kind[p] = bt === B_REEF ? 2 : 1; } else c.tq.qd[p] = 255; }
        }
        out[p] = col;
      }
    }
    c.row = y1;
    if (c.row >= CH) finishChunk(c);
  }
  function finishChunk(c) {
    c.g.putImageData(c.im, 0, 0); c.im = null; c.out = null; c.aux = null; c.done = true;
    const N = c.n;
    // what grows on it: coral heads, sponges and brain coral on the reef and in the lagoon, seagrass in the beds,
    // dark heads of rock under the crest, all seen through the water (tinted by the depth over them)
    const A = window.Level && Level.assets ? Level.assets() : null, img = A ? A.img : {};
    const r = K.rng(((c.cx * 73856093) ^ (c.cy * 19349663) ^ worldSeed) >>> 0);
    const coral = ["f_coralmix", "f_sponges", "f_brain", "f_sponge", "f_coralmix"], grass = ["f_seagrass", "f_grass1"];
    const placed = [];
    for (let k = 0; k < 26 && placed.length < 7; k++) {
      const lx = 12 + r() * (CH - 24), ly = 16 + r() * (CH - 24), x = c.x0 + lx, y = c.y0 + ly;
      nodeAt(x, y); const d = bil(N.D), s = bil(N.S), kb = N.KB[NQ_k], bt = kb & 7, lk = kb >> 3;
      if (s < 18 || d <= 0.5 || d > 7.5 || lk === V_CREST) continue;
      let names = null;
      if (bt === B_REEF || (d > 0.8 && d < 3 && K.noise(x / 90, y / 90 + 7) > 0.64)) names = coral;
      else if (bt === B_GRASS) names = grass;
      if (!names || placed.some(([px, py]) => Math.abs(px - lx) < 30 && Math.abs(py - ly) < 24)) continue;
      const im = img[names[(r() * names.length) | 0]]; if (!im) continue;
      placed.push([lx, ly]);
      tinted(c.g, im, Math.round(lx - im.width / 2), Math.round(ly - im.height + 2), d, r() < 0.5);
    }
    for (const q of c.crest) if (K.hash2(q.x | 0, q.y | 0, 7) > 0.8) { const hd = art("head" + ((q.x | 0) % 4), () => rockHead((q.x | 0) % 4)); c.g.drawImage(hd, Math.round(q.x - c.x0 - hd.width / 2), Math.round(q.y - c.y0 - hd.height / 2)); }
    // the caustics' mask: where the water is shallow enough for the sun's net to show on the floor (4 px cells)
    let any = false; const [mc, mg] = K.canvas(64, 64), mi = mg.createImageData(64, 64), md = mi.data;
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) {
      const x = c.x0 + i * 4 + 2, y = c.y0 + j * 4 + 2; nodeAt(x, y); const d = bil(N.D), s = bil(N.S);
      if (s <= 4 || d > 3.4) continue;
      const a = Math.round((1 - d / 3.4) * 3) / 3; if (a <= 0) continue;
      const o = (j * 64 + i) * 4; md[o] = md[o + 1] = md[o + 2] = 255; md[o + 3] = a * 255; any = true;
    }
    if (any) { mg.putImageData(mi, 0, 0); c.mask = mc; }
  }
  // a sprite under the water: the depth's blue laid over it (source-atop), in steps
  let TMPC = null, tmpg = null;
  function tinted(g, im, x, y, d, flip) {
    const w = im.width, h = im.height;
    if (!TMPC || TMPC.width < w || TMPC.height < h) [TMPC, tmpg] = K.canvas(Math.max(64, w), Math.max(64, h));
    tmpg.globalCompositeOperation = "source-over"; tmpg.clearRect(0, 0, TMPC.width, TMPC.height);
    if (flip) { tmpg.save(); tmpg.translate(w, 0); tmpg.scale(-1, 1); tmpg.drawImage(im, 0, 0); tmpg.restore(); } else tmpg.drawImage(im, 0, 0);
    const k = Math.min(0.85, Math.round((0.12 + d * 0.1) * 6) / 6), c = PAL.R[d < 1.2 ? "water_shallow" : "water"][d < 1.2 ? 3 : d < 3 ? 4 : 3];
    tmpg.globalCompositeOperation = "source-atop"; tmpg.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${k})`; tmpg.fillRect(0, 0, w, h);
    g.drawImage(TMPC, 0, 0, w, h, x, y, w, h);
  }
  // a head of reef rock just under the surface: lumpy, lit from the top-left, with turf algae in clumps
  function rockHead(seed) {
    const w = 34, h = 22, [cv, x] = K.canvas(w, h), im = x.createImageData(w, h), d = new Uint32Array(im.data.buffer), OB = PAL.packed.obsidian, FE = PAL.packed.fern, ST = PAL.packed.stone;
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      const dx = (xx + 0.5 - w / 2) / (w / 2), dy = (yy + 0.5 - h / 2) / (h / 2), r = Math.hypot(dx, dy) + (K.fbm(xx / 7 + seed * 5, yy / 7, 2) - 0.5) * 0.6;
      if (r > 1) continue;
      const lump = K.noise(xx / 5 + seed * 9, yy / 5), up = K.noise(xx / 5 + seed * 9 - 0.25, (yy - 1.2) / 5);
      let ix = 3 + (lump > 0.55 ? 1 : 0) + (up - lump > 0.04 ? -1 : lump - up > 0.04 ? 1 : 0) - (dx + dy > 0.6 ? 1 : 0);
      let col = OB[clamp(ix, 2, 5)];
      if (K.fbm(xx / 6 + seed * 3, yy / 6 + 9, 2) > 0.6) col = lump > 0.5 ? FE[4] : FE[3];
      if (r > 0.86) { if (PAL.bayer(xx, yy) > 0) continue; col = ST[2]; }
      d[yy * w + xx] = col;
    }
    x.putImageData(im, 0, 0); return cv;
  }
  // a chunk, painted (now if it must be, else as far as it has got: null)
  function chunk(cx, cy, now) {
    if (cx < 0 || cy < 0 || cx >= NCX || cy >= NCY) return null;
    const key = cy * NCX + cx; let c = chunks.get(key);
    if (!c) { c = makeChunk(cx, cy); chunks.set(key, c); }
    else { chunks.delete(key); chunks.set(key, c); }
    if (!c.done && now) bakeRows(c, CH);
    return c.done ? c : null;
  }
  function trimChunks() {
    while (chunks.size > CHUNK_CAP) {
      const k = chunks.keys().next().value; chunks.delete(k);
    }
  }
  // the painter's spare time: the chunks just outside the view (and ahead of the boat) a few rows a frame
  function prebake(S, budget) {
    const t0 = performance.now(), B = S.boat, VW = S.VW, VH = S.VH;
    const lx = B ? clamp(B.vx * 2.5, -500, 500) : 0, ly = B ? clamp(B.vy * 2.5, -500, 500) : 0;
    const x0 = S.cam.x - 420 + Math.min(0, lx), x1 = S.cam.x + VW + 420 + Math.max(0, lx), y0 = S.cam.y - 420 + Math.min(0, ly), y1 = S.cam.y + VH + 420 + Math.max(0, ly);
    const mx = S.cam.x + VW / 2 + lx * 0.5, my = S.cam.y + VH / 2 + ly * 0.5;
    let guard = 0;
    while (performance.now() - t0 < budget && guard++ < 6) {
      let best = null, bd = 1e12;
      for (let cy = Math.max(0, Math.floor(y0 / CH)); cy <= Math.min(NCY - 1, Math.floor(y1 / CH)); cy++) for (let cx = Math.max(0, Math.floor(x0 / CH)); cx <= Math.min(NCX - 1, Math.floor(x1 / CH)); cx++) {
        const c = chunks.get(cy * NCX + cx); if (c && c.done) continue;
        const d = Math.hypot((cx + 0.5) * CH - mx, (cy + 0.5) * CH - my) - (c ? 100 : 0); if (d < bd) { bd = d; best = [cx, cy]; }
      }
      if (!best) break;
      const key = best[1] * NCX + best[0]; let c = chunks.get(key); if (!c) { c = makeChunk(best[0], best[1]); chunks.set(key, c); }
      bakeRows(c, 48);
    }
  }

  // ================================================================ the Water window (for js/water.js's worker)
  let WIN = null;
  function waterWindow(S) {
    const VW = S.VW + 1, VH = S.VH + 1, ox = S.cam.ix, oy = S.cam.iy, M = 40;
    if (WIN && ox - M >= WIN.x0 && oy - M >= WIN.y0 && ox + VW + M <= WIN.x0 + WIN.W && oy + VH + M <= WIN.y0 + WIN.H) return WIN;
    const pad = 300;
    const cx0 = clamp(Math.floor((ox - pad) / CH), 0, NCX - 1), cy0 = clamp(Math.floor((oy - pad) / CH), 0, NCY - 1), cx1 = clamp(Math.floor((ox + VW + pad) / CH), 0, NCX - 1), cy1 = clamp(Math.floor((oy + VH + pad) / CH), 0, NCY - 1);
    const Wn = (cx1 - cx0 + 1) * CH, Hn = (cy1 - cy0 + 1) * CH, flags = new Uint8Array(Wn * Hn), dist = new Uint8Array(Wn * Hn);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const c = chunk(cx, cy, true), bx = (cx - cx0) * CH, by = (cy - cy0) * CH;
      for (let y = 0; y < CH; y++) { const o = (by + y) * Wn + bx; flags.set(c.flags.subarray(y * CH, y * CH + CH), o); dist.set(c.dist.subarray(y * CH, y * CH + CH), o); }
    }
    WIN = { W: Wn, H: Hn, x0: cx0 * CH, y0: cy0 * CH, flags, dist, sea: true, see: true, cont: true, paintOpt: WIN ? WIN.paintOpt : { cloud: null } };
    SRWorld.water = WIN;
    if (CHUNK_CAP < (cx1 - cx0 + 3) * (cy1 - cy0 + 3) + 8) CHUNK_CAP = (cx1 - cx0 + 3) * (cy1 - cy0 + 3) + 8;
    return WIN;
  }

  // ================================================================ the tide's sand: what a falling tide uncovers
  const tideLevel = () => Math.round((0.04 - tideOffset()) * 100);      // exposed where depth < level / 100 fathoms
  // (repainted only when the waterline has moved a step, about every 10 s of srClock)
  function paintTide(c, lv) {
    const q = c.tq; if (!c.tide) c.tide = K.canvas(CH, CH);
    c.lv = lv;
    const g = c.tide[1], im = g.createImageData(CH, CH), out = new Uint32Array(im.data.buffer), th = lv * 4;   // (in qd units)
    const SA = PAL.packed.sand, OB = PAL.packed.obsidian, FO = PAL.packed.foam, WS = PAL.packed.water_shallow, FE = PAL.packed.fern, ST = PAL.packed.stone, BO = PAL.packed.bone;
    const t2 = (SR.time * 2) | 0;
    let any = false;
    for (let y = 0; y < CH; y++) for (let x = 0; x < CH; x++) {
      const i = y * CH + x, d = q.qd[i]; if (d === 255) continue;
      const wx = c.x0 + x, wy = c.y0 + y, m = th - d;      // how far above the water this ground stands
      if (m <= 0) { if (m > -4 && K.hash2(wx, wy, t2 + 7) > 0.6) { out[i] = FO[1]; any = true; } continue; }     // a film of water at the edge
      any = true;
      if (m < 4) { out[i] = (wx + wy) & 1 ? FO[2] : WS[3]; continue; }        // the foam lip where the water meets it
      if (q.kind[i] === 2) {
        // the reef top, awash: wet lumps of coral rock lit from the top-left, turf algae in clumps, pale dead coral
        const lump = K.noise(wx / 6, wy / 6), up = K.noise(wx / 6, (wy - 1.5) / 6), alg = K.fbm(wx / 14 + 3, wy / 14, 2);
        let ix = lump > 0.62 ? 4 : lump > 0.42 ? 3 : 2; if (up - lump > 0.05) ix--; else if (lump - up > 0.05) ix++;
        let col = OB[clamp(ix, 1, 5)];
        if (alg > 0.6) col = lump > 0.5 ? FE[3] : FE[2]; else if (alg < 0.3 && lump > 0.58) col = ix >= 4 ? BO[4] : ST[3];
        if (m < 10) col = mixP(col, OB[1], 0.4);              // still wet near the water: darker
        out[i] = col;
      } else {
        const rip = ((wx * 0.3 + wy * 0.95 + K.noise(wx / 18, wy / 18) * 9) % 5.2 + 5.2) % 5.2;
        let col = m < 14 ? (PAL.bayer(wx, wy) + 0.5 < 1 - m / 14 ? SA[0] : SA[1]) : SA[1];
        if (rip < 1) col = SA[0]; else if (rip < 1.8 && m > 14) col = SA[2];
        if (K.hash2(wx, wy, 13) > 0.997) col = PAL.pk([250, 242, 226]);
        out[i] = col;
      }
    }
    g.clearRect(0, 0, CH, CH); if (any) g.putImageData(im, 0, 0);
    c.tideAny = any;
  }

  // ================================================================ the pier
  let dockArt = null;
  function makeDock() {
    const D = SRWorld.dock, x0 = D.tee[0] - 8, y0 = D.stem[1] - 20, w = D.tee[2] - D.tee[0] + 16, h = D.tee[3] - D.stem[1] + 40, Hh = D.deckH;
    const [c, g] = K.canvas(w, h), im = g.createImageData(w, h), out = new Uint32Array(im.data.buffer), KO = PAL.packed.koa, BR = PAL.packed.brass, LH = PAL.packed.lauhala;
    const set = (x, y, col) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < w && y < h) out[y * w + x] = col; };
    const rects = [D.stem, D.tee];
    const inDeck = (wx, wy) => rects.some((r) => wx >= r[0] && wx < r[2] && wy >= r[1] && wy < r[3]);
    // the front faces (south edges) and the pilings under them
    for (const r of rects) for (let wx = r[0]; wx < r[2]; wx++) {
      if (inDeck(wx, r[3])) continue;
      for (let k = 0; k < Hh; k++) set(wx - x0, r[3] - Hh + k - y0, k < 2 ? KO[1] : (wx - r[0]) % 40 < 6 ? KO[1] : k > Hh - 3 ? KO[1] : KO[2]);
    }
    for (const r of rects) for (let wx = r[0] + 2; wx < r[2] - 4; wx += 40) if (!inDeck(wx, r[3])) for (let k = 0; k < 9; k++) for (let q = 0; q < 6; q++) set(wx + q - x0, r[3] - y0 + k, q < 2 ? KO[2] : q < 5 ? KO[1] : KO[0]);
    // the deck: planks across the pier's run, raised by its height
    for (let wy = y0; wy < y0 + h; wy++) for (let wx = x0; wx < x0 + w; wx++) {
      if (!inDeck(wx, wy)) continue;
      const tee = wy >= D.tee[1], along = tee ? wx - D.tee[0] : wy - D.stem[1], plank = Math.floor(along / 7), seam = along % 7 === 6;
      let col = seam ? KO[1] : plank % 3 === 0 ? KO[3] : KO[4];
      const across = tee ? wy : wx;
      if (!seam && K.hash2(plank, across >> 3, 17) > 0.9) col = KO[5];
      if (!seam && K.noise(along * 0.3, across * 0.08 + plank * 3) > 0.72) col = KO[3];
      if (!seam && K.hash2(plank, across, 3) > 0.992) col = KO[1];                 // a nail head
      const lx = !inDeck(wx - 2, wy), rx = !inDeck(wx + 2, wy), ty = !inDeck(wx, wy - 2);
      if (lx || ty) col = KO[5]; else if (rx) col = KO[2];
      set(wx - x0, wy - Hh - y0, col);
    }
    // bollards at the T's corners, a coil of rope, and the lantern post at the end
    for (const [bx, by] of [[D.tee[0] + 6, D.tee[1] + 6], [D.tee[2] - 12, D.tee[1] + 6], [D.tee[0] + 6, D.tee[3] - 10], [D.tee[2] - 12, D.tee[3] - 10]])
      for (let yy = -9; yy < 1; yy++) for (let xx = 0; xx < 7; xx++) set(bx + xx - x0, by + yy - Hh - y0, yy <= -8 ? KO[5] : xx < 2 ? KO[4] : xx < 5 ? KO[2] : KO[1]);
    const cx = D.tee[0] + 52, cy = D.tee[1] + 28 - Hh;
    for (let yy = -9; yy <= 9; yy++) for (let xx = -13; xx <= 13; xx++) { const r = Math.hypot(xx, yy * 1.4); if (r < 12.5 && r > 3) set(cx + xx - x0, cy + yy - y0, ((Math.atan2(yy, xx) * 3 + r * 1.1) | 0) % 2 ? (yy < 0 ? LH[4] : LH[3]) : LH[1]); }
    const lx = D.x + 100, ly = D.tee[3] - 14 - Hh;
    for (let k = 0; k < 30; k++) { set(lx - x0, ly - k - y0, k > 26 ? BR[4] : KO[3]); set(lx + 1 - x0, ly - k - y0, KO[1]); }
    for (let yy = 0; yy < 9; yy++) for (let xx = -3; xx <= 3; xx++) set(lx + xx - x0, ly - 39 + yy - y0, yy === 0 || yy === 8 ? BR[3] : Math.abs(xx) === 3 ? BR[2] : xx === 0 && yy > 2 && yy < 7 ? PAL.pk(PAL.R.fire[3]) : BR[5]);
    g.putImageData(im, 0, 0);
    dockArt = { c, x0, y0, lantern: { x: lx, y: ly - 35 } };
    return dockArt;
  }

  // ================================================================ drawing: the world layer
  // the floor (and the land) first, the sun's caustic net over the shallow floor, then the water itself (see-through in
  // the shallows, so the floor shows and fades out as it deepens), the sand and reef the tide uncovers, the gusts' cat's
  // paws and the surf on the reef
  let CAU = null, ML = null, mlg = null, CLY = null, cly = null;
  function causticTex() {
    if (CAU) return CAU;
    const S = 128, [cv, cx] = K.canvas(S, S), im = cx.createImageData(S, S), d = im.data, pts = [], r = K.rng(77);
    for (let k = 0; k < 20; k++) pts.push([r() * S, r() * S]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let d1 = 1e9, d2 = 1e9; for (const [px, py] of pts) for (let ox = -S; ox <= S; ox += S) for (let oy = -S; oy <= S; oy += S) { const dd = Math.hypot(x - px - ox, y - py - oy); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
      const e = d2 - d1, a = e < 1.3 ? 1 : e < 2.8 && PAL.bayer(x, y) > 0 ? 0.6 : 0, i = (y * S + x) * 4; d[i] = 190; d[i + 1] = 246; d[i + 2] = 255; d[i + 3] = a * 255;
    }
    cx.putImageData(im, 0, 0); return (CAU = cv);
  }
  function caustics(g, vis, ox, oy, VW, VH, t, k) {
    const masks = vis.filter((c) => c.mask); if (!masks.length || k < 0.02) return;
    if (!ML || ML.width !== VW || ML.height !== VH) { [ML, mlg] = K.canvas(VW, VH); [CLY, cly] = K.canvas(VW, VH); }
    mlg.clearRect(0, 0, VW, VH); mlg.imageSmoothingEnabled = true;
    for (const c of masks) mlg.drawImage(c.mask, c.x0 - ox, c.y0 - oy, CH, CH);
    const tex = causticTex(), Sz = tex.width;
    cly.globalCompositeOperation = "source-over"; cly.clearRect(0, 0, VW, VH);
    // two copies of the net drifting past each other: the light wavering over the floor
    for (const [sx, sy, op] of [[t * 7, t * 3, "source-over"], [-t * 4.5, t * 5.5, "lighter"]]) {
      cly.globalCompositeOperation = op;
      const x0 = -(((ox + sx) % Sz) + Sz) % Sz, y0 = -(((oy + sy) % Sz) + Sz) % Sz;
      for (let y = y0; y < VH; y += Sz) for (let x = x0; x < VW; x += Sz) cly.drawImage(tex, Math.round(x), Math.round(y));
    }
    cly.globalCompositeOperation = "destination-in"; cly.drawImage(ML, 0, 0); cly.globalCompositeOperation = "source-over";
    g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.2 * k; g.drawImage(CLY, 0, 0); g.restore();
  }
  function drawWorld(g, S) {
    build();
    const ox = S.cam.ix, oy = S.cam.iy, VW = S.VW + 1, VH = S.VH + 1, t = S.time;
    const vis = [];
    for (let cy = Math.max(0, Math.floor(oy / CH)); cy <= Math.min(NCY - 1, Math.floor((oy + VH) / CH)); cy++)
      for (let cx = Math.max(0, Math.floor(ox / CH)); cx <= Math.min(NCX - 1, Math.floor((ox + VW) / CH)); cx++) {
        const c = chunk(cx, cy, true); if (!c) continue;
        g.drawImage(c.cv, c.x0 - ox, c.y0 - oy); vis.push(c);
      }
    SRWorld.vis = vis;
    const L = S.env ? S.env.light : 1, Wx = S.env ? weatherAt(S) : SRWorld.weather;
    if (K.perf.level <= 1 && L > 0.3) caustics(g, vis, ox, oy, VW, VH, t, sm(0.3, 0.7, L) * (1 - shadowK(S) * 0.7));
    // the sea: the worker's water over the floor
    const Wn = waterWindow(S);
    Wn.paintOpt.cloud = cloudOpt(S);
    if (window.Water && Water.render) Water.render(g, ox, oy, VW, VH, t, Wn);
    // the tide's sand
    const lv = tideLevel(); let rp = 0;
    if (lv > 0) for (const c of vis) if (c.tq) { if (c.lv !== lv && (rp++ < 2 || !c.tide)) paintTide(c, lv); if (c.tide && c.tideAny) g.drawImage(c.tide[0], c.x0 - ox, c.y0 - oy); }
    drawCatsPaws(g, S, ox, oy, VW, VH, t);
    drawSurf(g, vis, ox, oy, VW, VH, t);
    trimChunks();
    prebake(S, K.perf.level ? 1.2 : 2.4);
  }
  // cat's paws: a gust darkens and ruffles the water in a patch running downwind (the wind you can read on the sea).
  // Each tick lies across the wind, placed, sized and turned a little differently, thinning out toward the patch's edge.
  function drawCatsPaws(g, S, ox, oy, VW, VH, t) {
    const w = S.env && S.env.wind; if (!w || w.gust < 0.08 || K.perf.level > 1) return;     // (the first thing to go on a slow device)
    const k = Math.min(1, (w.gust - 0.08) / 0.3), sx = Math.cos(w.dir) * t * 160, sy = Math.sin(w.dir) * t * 160;
    const px = -Math.sin(w.dir), py = Math.cos(w.dir), thr = 0.7 - k * 0.1, cell = 9, f3 = (t * 3) | 0;
    const C1 = PAL.css(PAL.R.water[1]), C2 = PAL.css(PAL.R.water[2]);
    for (let gy = Math.floor(oy / cell); gy <= (oy + VH) / cell; gy++) for (let gx = Math.floor(ox / cell); gx <= (ox + VW) / cell; gx++) {
      const wx = gx * cell, wy = gy * cell, n = K.noise((wx - sx) / 260 + 5.3, (wy - sy) / 260);
      if (n < thr - 0.06) continue;
      const p = sm(thr - 0.06, thr + 0.14, n) * (0.55 + 0.45 * k);
      const h = K.hash2(gx, gy, f3 + ((gx * 7 + gy * 3) & 3)); if (h > p + (PAL.bayer(gx, gy) * 0.2)) continue;
      const h2 = K.hash2(gx, gy, 911), h3 = K.hash2(gx, gy, 913);
      const x0 = wx + h2 * cell, y0 = wy + h3 * cell; if (depthAt(x0, y0) < 1.6) continue;
      const len = 1 + ((h2 * 7) | 0) % 3, tw = (h3 - 0.5) * 0.7, qx = px + py * tw, qy = py - px * tw;
      g.fillStyle = h < p * 0.35 ? C2 : C1;
      for (let q = -len; q <= len; q++) g.fillRect(Math.round(x0 + qx * q) - ox, Math.round(y0 + qy * q) - oy, 1, 1);
    }
  }
  // the reef crests: swells stand up and break white along them, then run off in lace toward the lagoon
  function drawSurf(g, vis, ox, oy, VW, VH, t) {
    const FO = PAL.R.foam, sw = window.SR && SR.clock ? SRTime.swell(SR.clock.t, SR.seed) : { h: 0.5, period: 9 };
    const per = Math.max(5, sw.period * 0.8);
    const cols = [PAL.css(FO[4]), PAL.css(FO[3]), PAL.css(FO[2]), PAL.css(FO[1])];
    for (const c of vis) for (const q of c.crest) {
      if (q.x < ox - 30 || q.x > ox + VW + 30 || q.y < oy - 50 || q.y > oy + VH + 50) continue;
      const ph = ((t / per + q.ph * 0.35 + q.x * 0.0011) % 1 + 1) % 1;
      if (ph > 0.6) continue;
      const u = ph / 0.6, back = u * 34, len = Math.round(8 + (1 - u) * 6 * q.on + sw.h * 5);
      const y = Math.round(q.y + 14 - back - oy), x = Math.round(q.x - ox);
      g.fillStyle = cols[u < 0.22 ? 0 : u < 0.5 ? 2 : 3];
      for (let k = 0; k < len; k++) { if (u > 0.4 && (k + ((t * 8) | 0) + (q.x | 0)) % 3 === 0) continue; g.fillRect(x + k - (len >> 1), y + Math.round(Math.sin((q.x + k) * 0.4) * 1.2), 1, 1); }
      if (u < 0.3) { g.fillStyle = cols[1]; for (let k = 0; k < len; k += 2) g.fillRect(x + k - (len >> 1), y - 1, 1, 1); }
      if (u < 0.15) { g.fillStyle = cols[0]; for (let k = 1; k < len - 1; k += 3) g.fillRect(x + k - (len >> 1), y - 2, 1, 1); }
    }
  }
  function drawRock(g, R, ox, oy, t) {
    if (!R.img) R.img = window.Props && Props.make ? Props.make.boulder(Math.round(R.r * 2 + 6), Math.round(R.r * 1.5 + 6), R.seed, false) : null;
    if (!R.img) return;
    const x = Math.round(R.x - R.img.width / 2 - ox), y = Math.round(R.y + R.r * 0.45 - R.img.height - oy);
    if (x > SR.VW + 4 || y > SR.VH + 4 || x + R.img.width < -4 || y + R.img.height < -4) return;
    g.drawImage(R.img, x, y);
    // the wash lapping round its foot
    const FO = PAL.R.foam;
    for (let k = 0; k < 10; k++) { const a = k * 0.63 + t * 0.7 + R.seed, rr = R.r * 0.95 + 3 + Math.sin(t * 2 + k * 1.7) * 2.5; g.fillStyle = PAL.css(FO[k & 1 ? 2 : 4]); g.fillRect(Math.round(R.x + Math.cos(a) * rr - ox), Math.round(R.y + Math.sin(a) * rr * 0.55 - oy), 3, 1); }
  }
  function boatY() { return window.SR && SR.boat ? SR.boat.y : 1e9; }
  let viewRocks = [];
  function drawProps(g, S) {
    const ox = S.cam.ix, oy = S.cam.iy, t = S.time, by = boatY();
    const D = SRWorld.dock;
    if (D && D.tee[2] > ox - 20 && D.tee[0] < ox + S.VW + 20 && D.stem[1] - 60 < oy + S.VH && D.tee[3] + 30 > oy) {
      const A = dockArt || makeDock();
      g.drawImage(A.c, A.x0 - ox, A.y0 - oy);
      // foam round the pilings under the front faces
      g.fillStyle = PAL.css(PAL.R.foam[3]);
      for (const r of [D.stem, D.tee]) for (let wx = r[0] + 2; wx < r[2] - 4; wx += 40) if (((t * 2 + wx * 0.1) | 0) % 3) g.fillRect(wx - 2 - ox + (((t * 3) | 0) % 2), r[3] + 9 - oy, 9, 1);
    }
    viewRocks = rocksIn(ox, oy, ox + S.VW, oy + S.VH);
    for (const R of viewRocks) if (R.y < by) drawRock(g, R, ox, oy, t);
  }
  function drawFront(g, S) {
    const ox = S.cam.ix, oy = S.cam.iy, t = S.time, by = boatY();
    for (const R of viewRocks) if (R.y >= by) drawRock(g, R, ox, oy, t);
  }

  // ================================================================ light: day and night, cloud shadow, lanterns (one low-res multiply pass)
  // A 2px-cell map, aligned to the world's 2px grid so its dithering holds still as the camera moves, is filled with the
  // sky's colour (white at noon, gold at the low sun, moonlit blue at night), darkened under drifting cloud, and lit warm
  // round each lantern; then multiplied over everything below the HUD. Every gradient in it is ordered dithering.
  // Cloud shadow: a continuous density (two octaves of large slow noise drifting at different speeds with the wind)
  // laid down in five dithered steps, darker under thick cloud, cooler and bluer than the sunlit sea; the water's glints
  // are kept out of it (the same field goes to the water's painter, cloudOpt).
  let LC = null, lg = null, lim = null, lout = null, lw = 0, lh = 0, CG = null, LSH = null, LST = null, lightFrame = 0, lastLX = null, lastLY = null;
  const LUT = new Uint32Array(25);
  const NIGHT = [58, 80, 136], GOLD = [255, 214, 168], LAMP = [255, 206, 128];
  function weatherAt(S) {
    const t = S.clock.t, wet = S.env.season.wet;
    const cloud = Math.max(0, Math.min(1, 0.22 + 0.45 * wet + (SRTime.noise(t / 520, S.seed + 91) - 0.5) * 0.9));
    if (!SRWorld.weather.forced) SRWorld.weather.cloud = cloud;
    return SRWorld.weather;
  }
  const shadowK = (S) => { const E = S.env; if (!E || K.perf.level > 1) return 0; return sm(0.15, 0.7, E.light) * sm(0.12, 0.5, SRWorld.weather.cloud); };
  // the cloud field's parameters (world px): drifting with the wind, the small octave faster than the large one
  let CO = { ax: 0, ay: 0, bx: 0, by: 0, s1: 980, s2: 430, thr: 0.6, k: 0 };
  function cloudOpt(S) {
    const E = S.env; if (!E) return null;
    const w = E.wind, t = S.clock.t, vx = Math.cos(w.dir), vy = Math.sin(w.dir), rx = vx * 0.8 - vy * 0.6, ry = vx * 0.6 + vy * 0.8;
    const cl = SRWorld.weather.cloud;
    CO = { ax: -rx * t * 16, ay: -ry * t * 16, bx: -rx * t * 27 + 4000, by: -ry * t * 27 - 2300, s1: 980, s2: 430, thr: 0.71 - 0.3 * cl, k: shadowK(S) };
    return CO;
  }
  // how deep in cloud shadow a world point is (0 sunlit .. 1 the darkest)
  function shadeAt(x, y) {
    if (CO.k < 0.02) return 0;
    const X = x * 0.8 - y * 0.6, Y = x * 0.6 + y * 0.8;
    const n = K.noise((X + CO.ax) / CO.s1, (Y + CO.ay) / CO.s1) * 0.65 + K.noise((X + CO.bx) / CO.s2 + 31.7, (Y + CO.by) / CO.s2) * 0.35;
    return sm(CO.thr - 0.1, CO.thr + 0.1, n) * CO.k;
  }
  function drawLight(g, S) {
    const E = S.env; if (!E) return;
    const Wx = weatherAt(S), L = E.light, warm = E.warmth, day = sm(0.15, 0.7, L);
    let base = [0, 1, 2].map((i) => lerp(NIGHT[i] + 40 * (L - 0.12), 255, day));
    base = base.map((v, i) => lerp(v, v * GOLD[i] / 255, warm * 0.85 * sm(0.18, 0.55, L)));
    const sk = shadowK(S);
    // the lanterns (anything that put itself in SRWorld.lights this frame), plus the pier's own
    const lights = SRWorld.lights.slice();
    if (dockArt) lights.push({ x: dockArt.lantern.x, y: dockArt.lantern.y + 24, r: 150, k: 1, flame: { x: dockArt.lantern.x, y: dockArt.lantern.y } });
    const nightK = 1 - sm(0.3, 0.75, L);
    const white = base[0] > 252 && base[1] > 252 && base[2] > 252;
    if (white && sk < 0.02) { flames(g, S, lights, nightK); SRWorld.lights.length = 0; return; }
    const ox = S.cam.ix, oy = S.cam.iy, x0 = ox & ~1, y0 = oy & ~1, cw = ((S.VW + 4) >> 1) + 1, chh = ((S.VH + 4) >> 1) + 1;
    if (!LC || lw !== cw || lh !== chh) { [LC, lg] = K.canvas(cw, chh); lim = lg.createImageData(cw, chh); lout = new Uint32Array(lim.data.buffer); lw = cw; lh = chh; lastLX = null; }
    // a slower machine rebuilds the map every other frame (it is world-aligned: in between, the last one is drawn at
    // the new camera offset)
    lightFrame++;
    const reuse = K.perf.level >= 1 && (lightFrame & 1) && lastLX !== null && Math.abs(x0 - lastLX) <= 4 && Math.abs(y0 - lastLY) <= 4;
    // the cloud density on a coarse 8px world grid, interpolated per cell
    const gx0 = (x0 >> 3) - 1, gy0 = (y0 >> 3) - 1, gw = (cw >> 2) + 4, gh = (chh >> 2) + 4;
    if (sk > 0.02 && !reuse) {
      if (!CG || CG.length < gw * gh) CG = new Float32Array(gw * gh);
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
        const x = (gx0 + i) * 8, y = (gy0 + j) * 8, X = x * 0.8 - y * 0.6, Y = x * 0.6 + y * 0.8;
        const n = K.noise((X + CO.ax) / CO.s1, (Y + CO.ay) / CO.s1) * 0.65 + K.noise((X + CO.bx) / CO.s2 + 31.7, (Y + CO.by) / CO.s2) * 0.35;
        CG[j * gw + i] = sm(CO.thr - 0.1, CO.thr + 0.1, n);
      }
    }
    const cloudAt = (wx, wy) => { const fx = wx / 8 - gx0, fy = wy / 8 - gy0, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, o = j * gw + i; return (CG[o] * (1 - u) + CG[o + 1] * u) * (1 - v) + (CG[o + gw] * (1 - u) + CG[o + gw + 1] * u) * v; };
    // (the lit colours, once a frame: 5 shade steps x 5 lamp steps; the loops only index them). The deepest shade:
    // about 0.9 under a thin cloud, 0.62 under a thick one, the blue kept more than the red (skylight, not sun)
    const dk = lerp(0.9, 0.62, sm(0.2, 0.9, Wx.cloud));
    for (let s = 0; s < 5; s++) {
      const f = 1 - (1 - dk) * (s / 4) * Math.min(1, sk * 1.4), b2 = [base[0] * f * (1 - (1 - f) * 0.35), base[1] * f * (1 - (1 - f) * 0.12), base[2] * Math.min(1, f * (1 + (1 - f) * 0.18))];
      for (let k = 0; k <= 4; k++) LUT[s * 5 + k] = PAL.pk([0, 1, 2].map((c2) => Math.round(clamp(lerp(b2[c2], LAMP[c2], k / 4), 0, 255))));
    }
    const lit = lights.filter((l) => l.k * nightK > 0.02 && l.x + l.r > x0 && l.x - l.r < x0 + cw * 2 && l.y + l.r > y0 && l.y - l.r < y0 + chh * 2);
    if (!reuse) {
      lastLX = x0; lastLY = y0;
      if (!LSH || LSH.length < cw * chh) { LSH = new Uint8Array(cw * chh); LST = new Uint8Array(cw * chh); }
      for (let j = 0; j < chh; j++) {
        const wy = y0 + j * 2, row = j * cw;
        for (let i = 0; i < cw; i++) {
          let sh = 0;
          if (sk > 0.02) { const wx = x0 + i * 2, d4 = PAL.bayer((wx >> 1) & 3, (wy >> 1) & 3); sh = clamp(Math.floor(cloudAt(wx, wy) * 4 + 0.5 + d4 * 0.9), 0, 4); }
          LSH[row + i] = sh; LST[row + i] = 0; lout[row + i] = LUT[sh * 5];
        }
      }
      // each lantern: only the cells in its reach (squared distance first; a root only inside it)
      for (const l of lit) {
        const kk = l.k * nightK, r2 = l.r * l.r;
        const i0 = Math.max(0, Math.floor((l.x - l.r - x0) / 2)), i1 = Math.min(cw - 1, Math.ceil((l.x + l.r - x0) / 2));
        const ry = l.r / 1.25, j0 = Math.max(0, Math.floor((l.y - ry - y0) / 2)), j1 = Math.min(chh - 1, Math.ceil((l.y + ry - y0) / 2));
        for (let j = j0; j <= j1; j++) {
          const wy = y0 + j * 2, dy = (wy - l.y) * 1.25, dy2 = dy * dy, row = j * cw;
          if (dy2 >= r2) continue;
          for (let i = i0; i <= i1; i++) {
            const wx = x0 + i * 2, dx = wx - l.x, d2 = dx * dx + dy2; if (d2 >= r2) continue;
            const f = (1 - Math.sqrt(d2) / l.r) * kk, d4 = PAL.bayer((wx >> 1) & 3, (wy >> 1) & 3) + 0.5;
            const st = Math.min(4, Math.floor(f * 1.6 * 4 + d4)), o = row + i;
            if (st > LST[o]) { LST[o] = st; lout[o] = LUT[LSH[o] * 5 + st]; }
          }
        }
      }
      lg.putImageData(lim, 0, 0);
    }
    g.save(); g.globalCompositeOperation = "multiply"; g.imageSmoothingEnabled = false;
    g.drawImage(LC, lastLX - ox, lastLY - oy, cw * 2, chh * 2);
    g.restore();
    flames(g, S, lights, nightK);
    SRWorld.lights.length = 0;
  }
  // the flames themselves are light, not lit: drawn after the multiply, flickering
  function flames(g, S, lights, nightK) {
    const FI = PAL.R.fire, t = S.time;
    for (const l of lights) {
      if (!l.flame) continue;
      const x = Math.round(l.flame.x - S.cam.ix), y = Math.round(l.flame.y - S.cam.iy), fl = Math.sin(t * 13 + l.x) + Math.sin(t * 7.3 + l.y) * 0.6;
      g.fillStyle = PAL.css(FI[fl > 0.7 ? 4 : 3]); g.fillRect(x, y, 1, 3); g.fillRect(x - 1, y + 1, 3, 2);
      if (nightK > 0.3) { g.fillStyle = PAL.css(FI[2]); g.fillRect(x - 2, y + 2, 1, 1); g.fillRect(x + 2, y + 2, 1, 1); if (fl > 0) g.fillRect(x, y - 1, 1, 1); }
    }
  }

  // ================================================================ API
  Object.assign(SRWorld, {
    build, depthAt, tideOffset, isLand, bottomAt, tileOK, blocked, normalAt, rockAt, onDock, surfAt, shoreAt, regionAt, crestNear, shadeAt, field,
    // depth under a point with the present tide (fathoms)
    waterDepth: (x, y) => depthAt(x, y) + tideOffset(),
    hazardAt: (x, y) => { const k = tileRec((x / T) | 0, (y / T) | 0); return k < 0 ? HZ_NONE : TR_g.Hz[k]; },
    // one gameplay tile: { depth (fathoms at mean tide), bottom, bottomName, hazard }
    tile: (tx, ty) => { const k = tileRec(tx, ty); if (k < 0) return null; return { depth: TR_g.D[k] / 100, bottom: TR_g.B[k], bottomName: BOTTOM_NAMES[TR_g.B[k]], hazard: TR_g.Hz[k] }; },
    tileDepth,
    // the tiles as a grid (built a region at a time as they are asked for)
    grid: () => ({ TW, TH, depth: (tx, ty) => tileDepth(tx, ty), bottom: (tx, ty) => { const k = tileRec(tx, ty); return k < 0 ? B_DEEP : TR_g.B[k]; } }),
    // the chart's marks, for orders to Nalu (js/sr_helm.js nudges each into water she can float in): { id, name, x, y, home? }
    marks: () => SRWorld.places.map((p) => Object.assign({}, p)),
    // a light for this frame only: { x, y, r (px), k (0..1 strength), flame: {x, y} (optional: draws the flame) }
    light: (l) => SRWorld.lights.push(l),
    stats: () => ({ chunks: chunks.size, nodes: nodes.size, regions: regions.size, win: WIN ? WIN.W + "x" + WIN.H : null, islands: ISL.length, rocks: SRWorld.rocks.length }),
  });
  if (window.SR) {
    SR.register("world", { order: 10, init() { build(); }, draw: drawWorld, exit() { chunks.clear(); WIN = null; SRWorld.water = null; } });
    SR.register("worldProps", { order: 30, draw: drawProps });
    SR.register("worldFront", { order: 60, draw: drawFront });
    SR.register("light", { order: 90, draw: drawLight });
  }
})();
