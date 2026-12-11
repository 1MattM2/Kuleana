// Nā Ala Kai: the fish. M0 greybox (docs/SEA_ROADS.md, "Fishing", "Fish", "The living sea"): four placeholder
// species, one for each fight archetype, living in the water as agents that see, smell, get hungry and get wary;
// schools; and the read-the-water cues (nervous water over a school, shadows, birds over a frenzy, flying fish
// skimming ahead of the bow, eyes in the dark).
//
// Truth sheet (placeholder, before the creature-pass):
//   pāpio  (young ulua / trevally, Caranx): silver with a blue-grey back and yellow-edged fins; schools of a handful
//          in the lagoon and along the reef edge; sight feeders that chase a twitched lure; quick taps, then the pull.
//          The plain fight: no signature move.
//   ono    (wahoo, Acanthocybium solandri): long, slim, steel-blue with vertical tiger bars; alone or in pairs in blue
//          water near the surface; hits a fast lure like a train and goes airborne. Signature: the JUMP (bow to it).
//   ulua   (giant trevally, Caranx ignobilis): deep-bodied, steep-headed, dark pewter; prowls the reef edge and the
//          rocks; noses a still bait, picks it up and moves off. Signature: the DIG for the rocks (side pressure).
//   ʻahi   (yellowfin tuna, Thunnus albacares): torpedo body, navy back, silver flanks, a yellow stripe and yellow
//          finlets; schools in deep water, often under birds when a bait ball is up. Signature: the RUN (chase it).
//
// The species table (SPECIES) is plain data and loads under node too (the fight tests read its fight numbers).
// Everything else runs in the browser: window.SRFish (see the API at the bottom).
(function () {
  // habitat: depth range in fathoms (at mean tide), bottoms it likes (SRWorld.B), how near the surface it swims (m)
  // feed: "sight" (lure action), "smell" (a still bait), both read through `likes`
  // fight: numbers for SRAngle's core (power and weight in line-strength units, speeds in m/s, stam in seconds of
  //        in-band work, recov per second); sig = its one signature move (null, "jump", "dig", "run")
  const SPECIES = {
    papio: { lw: 0.02,
      id: "papio", name: "Pāpio", en: "young trevally", arch: "core", order: 0,
      habitat: { minD: 0.7, maxD: 7, bottoms: [1, 2, 3], z: [0.4, 2.4], weight: 1.0 }, school: [3, 6],
      feed: "sight", sight: 92, smell: 40, aggr: 0.8, shy: 0.5, likes: { speed: [0.25, 1.1], twitch: 1.0, still: 0.2 },
      bite: "tap", kg: [0.9, 3.4], len: [11, 16], price: 6,
      fight: { power: 0.72, weight: 0.06, cruise: 3.0, burst: 5.0, stam: 14, recov: 0.05, sig: null, depth: [0.6, 3.2], shake: 0.32, charge: 0.1 },
      art: { tones: [["obsidian", 3], ["water", 0], ["steel", 1], ["stone", 4], ["foam", 2], ["bone", 5]], fin: ["sun", 4], tail: 0.34, deep: 0.26, fork: 0.5 },
      line: "Quick and bright, they come up the reef edge in a pack.",
    },
    ono: { lw: 0.006,
      id: "ono", name: "Ono", en: "wahoo", arch: "jumper", order: 1,
      habitat: { minD: 9, maxD: 99, bottoms: [5, 3], z: [0.3, 3], weight: 0.7 }, school: [1, 2],
      feed: "sight", sight: 120, smell: 20, aggr: 0.85, shy: 0.35, likes: { speed: [0.6, 1.4], twitch: 0.6, still: 0.0 },
      bite: "slam", kg: [7, 24], len: [26, 34], price: 9,
      fight: { power: 0.86, weight: 0.1, cruise: 3.6, burst: 7.5, stam: 26, recov: 0.04, sig: "jump", sigEvery: [7, 11], air: [0.7, 1.0], hop: [1.4, 2.4], depth: [0.4, 3.5], shake: 0.22, charge: 0.06 },
      art: { tones: [["bio_blue", 2], ["bio_blue", 3], ["steel", 1], ["bio_blue", 5], ["foam", 2], ["bone", 5]], fin: ["bio_blue", 3], bars: ["bio_blue", 1], tail: 0.24, deep: 0.12, fork: 0.6 },
      line: "Ono means delicious. It hits like a thrown spear and goes for the sky.",
    },
    ulua: { lw: 0.025,
      id: "ulua", name: "Ulua", en: "giant trevally", arch: "digger", order: 2,
      habitat: { minD: 1.5, maxD: 16, bottoms: [3, 4, 2], z: [1.2, 5], weight: 0.8, rocks: 1 }, school: [1, 2],
      feed: "smell", sight: 74, smell: 150, aggr: 0.7, shy: 0.6, likes: { speed: [0, 0.35], twitch: 0.3, still: 1.0 },
      bite: "take", kg: [9, 40], len: [20, 30], price: 8,
      fight: { power: 0.94, weight: 0.16, cruise: 2.8, burst: 5.5, stam: 30, recov: 0.05, sig: "dig", sigEvery: [8, 12], digLen: [2.6, 3.6], depth: [2, 8], shake: 0.26, charge: 0.04 },
      art: { tones: [["obsidian", 2], ["stone", 1], ["stone", 2], ["stone", 3], ["stone", 4], ["bone", 4]], fin: ["obsidian", 1], tail: 0.32, deep: 0.34, fork: 0.55 },
      line: "The ulua is the fish of the warrior. It knows every hole in the reef.",
    },
    ahi: { lw: 0.02,
      id: "ahi", name: "ʻAhi", en: "yellowfin tuna", arch: "runner", order: 3,
      habitat: { minD: 14, maxD: 99, bottoms: [5], z: [0.5, 9], weight: 0.8 }, school: [4, 7],
      feed: "sight", sight: 110, smell: 30, aggr: 0.75, shy: 0.55, likes: { speed: [0.7, 1.5], twitch: 0.4, still: 0.0 },
      bite: "run", kg: [14, 55], len: [24, 34], price: 12,
      fight: { power: 1.0, weight: 0.22, cruise: 4.0, burst: 10, stam: 32, recov: 0.04, sig: "run", sigEvery: [10, 14], runLen: [7, 9], depth: [3, 14], shake: 0.18, charge: 0.05 },
      art: { tones: [["bio_blue", 1], ["bio_blue", 2], ["steel", 1], ["stone", 4], ["bone", 4], ["bone", 5]], fin: ["sun", 4], stripe: ["sun", 3], finlets: ["sun", 5], tail: 0.3, deep: 0.22, fork: 0.7 },
      line: "Fire in the water. Where the birds work, the ʻahi are under them.",
    },
  };
  const LIST = Object.values(SPECIES).sort((a, b) => a.order - b.order);
  const avgKg = (sp) => (sp.kg[0] + sp.kg[1]) / 2;
  const landMethod = (kg) => (kg < 4 ? "swing" : kg < 16 ? "net" : "gaff");

  if (typeof module !== "undefined" && module.exports) module.exports = { SPECIES, LIST, avgKg, landMethod };
  if (typeof window === "undefined") return;

  // ================================================================ the browser: fish in the water
  const PXM = 8;                                       // world px per metre (the fight's distances; SRAngle.PX_M)
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ang = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  const sm = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  const R = () => Math.random();          // (cosmetic effects and the host's own moment-to-moment choices only; who lives
                                          //  where comes from the cells' seeded generators below)
  const P = (name, i) => PAL.packed[name][Math.max(0, Math.min(PAL.packed[name].length - 1, i))];
  // each species' shading ramp (dorsal dark -> belly light) and its accents, packed once
  for (const sp of LIST) {
    const a = sp.art;
    a.T = a.tones.map(([n, i]) => P(n, i)); a.F = P(...a.fin);
    if (a.bars) a.B = P(...a.bars); if (a.stripe) a.S = P(...a.stripe); if (a.finlets) a.FL = P(...a.finlets);
  }

  const FS = {
    SPECIES, LIST, avgKg, landMethod, PXM,
    list: [],           // every fish agent near the boat
    schools: [],
    lure: null,         // set by SRAngle each frame while a lure is in the water (see the bite handshake below)
    frenzy: null,       // the bait ball under the birds, when there is one
    flyers: [], birds: [], drops: [], rings: [], ripples: [], foam: [],
  };
  let nextId = -1, spawnT = 0, flyT = 4, frenzyT = 18, habT = 0;        // (ids not from a cell count down from -1)

  // ---------------------------------------------------------------- habitat
  function habitat(sp, x, y) {
    const W = window.SRWorld; if (!W || !W.built || x < 8 || y < 8 || x > W.W - 8 || y > W.H - 8 || W.isLand(x, y)) return 0;
    const d = W.depthAt(x, y), hb = sp.habitat;
    if (d < hb.minD * 0.8 || d > hb.maxD * 1.15) return 0;
    let s = hb.bottoms.includes(W.bottomAt(x, y)) ? 1 : 0.2;
    if (hb.rocks && W.rockAt(x, y, 40)) s *= 1.8;
    return s * hb.weight * sm(hb.minD * 0.8, hb.minD * 1.1, d) * (1 - sm(hb.maxD, hb.maxD * 1.15, d));
  }
  function pick(x, y, rnd) {
    let tot = 0; const sc = LIST.map((sp) => { const v = habitat(sp, x, y); tot += v; return v; });
    if (tot <= 0) return null;
    let q = (rnd || R)() * tot; for (let i = 0; i < LIST.length; i++) { q -= sc[i]; if (q <= 0) return LIST[i]; } return LIST[LIST.length - 1];
  }

  // ---------------------------------------------------------------- making fish
  // rnd: the generator to draw from (a cell's, so the same fish come out everywhere); id/key: its name (number, string)
  function makeFish(sp, x, y, sc, rnd, id, key) {
    rnd = rnd || R;
    const kr = Math.pow(rnd(), 1.7), kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * kr;
    const L = Math.round(sp.len[0] + (sp.len[1] - sp.len[0]) * kr);
    if (id === undefined) { id = nextId--; key = "x" + -id; }
    const f = {
      id, key, sp, sc, x, y, z: sp.habitat.z[0] + (sp.habitat.z[1] - sp.habitat.z[0]) * rnd(), zT: 0, h: sc ? sc.h : rnd() * TAU, v: 0,
      kg, L, hunger: 0.45 + rnd() * 0.5, wary: 0, st: "roam", stT: 0, slot: { a: rnd() * TAU, r: 6 + rnd() * 14 }, ph: rnd() * TAU, flash: 0, roll: 0,
      spine: [], tele: null, fight: null, seen: 0, curl: 0, beat: 1, gone: false,
    };
    f.zT = f.z;
    for (let i = 0; i < 7; i++) f.spine.push({ x: x - Math.cos(f.h) * (i * L) / 6, y: y - Math.sin(f.h) * (i * L) / 6 });
    FS.list.push(f);
    return f;
  }
  // o: { rnd, id (number), key (string): its name, and its fish are named key/0, key/1... ; cell: where it came from }
  function makeSchool(sp, x, y, n, o) {
    o = o || {}; const rnd = o.rnd || R;
    const id = o.id !== undefined ? o.id : nextId--, key = o.key || "x" + -id;
    const sc = { id, key, cell: o.cell || null, sp, x, y, h: rnd() * TAU, v: 0, n: 0, feed: null, wary: 0, turnT: 0 };
    n = n || Math.round(sp.school[0] + (sp.school[1] - sp.school[0]) * rnd());
    for (let i = 0; i < n; i++) { makeFish(sp, x + (rnd() - 0.5) * 20, y + (rnd() - 0.5) * 20, sc, rnd, o.id !== undefined ? (id * 8 + i + 1) | 0 : undefined, key + "/" + i); sc.n++; }
    FS.schools.push(sc);
    return sc;
  }

  // ---------------------------------------------------------------- who lives where: a pure function of (seed, cell, epoch)
  // The sea is cut into CELL px squares. A cell's schools for an epoch (EPOCH s of srClock) come out of a generator
  // seeded by the save's seed, the cell and the epoch, placed by the habitat there: every machine that asks gets the same
  // schools with the same names (srClaim{fid} can name one; a guest could rebuild the host's sea). Cells are filled when
  // any crew member's view comes near and retired when every view is far; a cell whose epoch has turned over is
  // restocked only while nobody is looking at it (so nothing pops in on screen). The host runs this; guests don't.
  const CELL = 256, EPOCH = 120, FILL = [470, 410, 350], RETIRE_R = 780, SLOTS = 2, LOOK_R = 300;
  const cells = new Map();        // "cx,cy" -> { cx, cy, epoch }
  FS.cells = cells; FS.CELL = CELL; FS.EPOCH = EPOCH;
  const epochOf = (t) => Math.floor((t || 0) / EPOCH);
  const cellSeed = (cx, cy, ep, seed) => (SRTime.hash((Math.imul(cx | 0, 73856093) ^ Math.imul(cy | 0, 19349663) ^ Math.imul(ep | 0, 83492791)) | 0, seed | 0) * 4294967296) >>> 0;
  // the schools a cell holds in an epoch, as plain data (no side effects: the tests and a guest can call it)
  function cellPlan(cx, cy, ep, seed) {
    const rnd = K.rng(cellSeed(cx, cy, ep, seed)), out = [];
    for (let k = 0; k < SLOTS; k++) {
      const roll = rnd(), x = cx * CELL + 8 + rnd() * (CELL - 16), y = cy * CELL + 8 + rnd() * (CELL - 16), pr = rnd();
      if (roll > 0.48) continue;
      let tot = 0; const sc = LIST.map((sp) => { const v = habitat(sp, x, y); tot += v; return v; });
      if (tot <= 0.05) continue;
      let q = pr * tot, sp = LIST[LIST.length - 1]; for (let i = 0; i < LIST.length; i++) { q -= sc[i]; if (q <= 0) { sp = LIST[i]; break; } }
      out.push({ sp: sp.id, x, y, key: `${cx},${cy},${ep},${k}`, id: (cellSeed(cx, cy, ep, seed + 7 + k) & 0x0fffffff) || 1, seed: cellSeed(cx, cy, ep, seed + 101 + k) });
    }
    return out;
  }
  FS.cellPlan = cellPlan;
  function fillCell(cx, cy, ep, S) {
    const c = { cx, cy, epoch: ep };
    cells.set(cx + "," + cy, c);
    for (const p of cellPlan(cx, cy, ep, S.seed)) makeSchool(SPECIES[p.sp], p.x, p.y, 0, { rnd: K.rng(p.seed), id: p.id, key: p.key, cell: c });
  }
  function retireCell(c) {
    for (const f of FS.list) if (f.sc && f.sc.cell === c && f.st !== "hooked" && f.st !== "bite") f.gone = true;
    for (const sc of FS.schools) if (sc.cell === c) sc.cell = null;
    cells.delete(c.cx + "," + c.cy);
  }
  // every crew member's view: here only ours (the boat and the camera); a host's guests add theirs through S.crewViews
  function views(S) {
    const v = [{ x: S.cam.x + S.VW / 2, y: S.cam.y + S.VH / 2 }];
    if (S.boat) v.push({ x: S.boat.x, y: S.boat.y });
    if (Array.isArray(S.crewViews)) for (const q of S.crewViews) if (q && Number.isFinite(q.x) && Number.isFinite(q.y)) v.push(q);
    return v;
  }
  function stockCells(S) {
    const W = window.SRWorld; if (!W || !W.built) return;
    const V = views(S), ep = epochOf(S.clock && S.clock.t), FILL_R = FILL[K.perf.level] || FILL[2];    // (a slower machine stocks a smaller circle: what is in a cell never changes)
    const near = (c, r) => { const mx = (c.cx + 0.5) * CELL, my = (c.cy + 0.5) * CELL; for (const q of V) if (Math.hypot(mx - q.x, my - q.y) < r + CELL * 0.7) return true; return false; };
    for (const c of [...cells.values()]) {
      if (!near(c, RETIRE_R)) retireCell(c);
      else if (c.epoch !== ep && !near(c, LOOK_R)) { retireCell(c); fillCell(c.cx, c.cy, ep, S); }      // (the old epoch's fish swim off unseen)
    }
    // fish that belong to no cell (let off the line, the frenzy's school) go when every view is far from them
    for (const f of FS.list) {
      if (f.gone || f.st === "hooked" || f.st === "bite" || (f.sc && f.sc.cell)) continue;
      let far = true; for (const q of V) if (Math.hypot(f.x - q.x, f.y - q.y) < RETIRE_R) { far = false; break; }
      if (far) f.gone = true;
    }
    for (const q of V) {
      const c0x = Math.floor((q.x - FILL_R) / CELL), c1x = Math.floor((q.x + FILL_R) / CELL), c0y = Math.floor((q.y - FILL_R) / CELL), c1y = Math.floor((q.y + FILL_R) / CELL);
      for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) {
        if (cx < 0 || cy < 0 || cx * CELL > W.W || cy * CELL > W.H || cells.has(cx + "," + cy)) continue;
        const c = { cx, cy }; if (near(c, FILL_R)) fillCell(cx, cy, ep, S);
      }
    }
  }

  // ---------------------------------------------------------------- the lure (set by SRAngle) and the bite handshake
  // FS.lure = { x, y (world px), z (m), speed (m/s), twitch (0..1, decays), still (s motionless), pause (s since it
  //   last moved after moving), splash: {x, y} (once, where it landed), biteOK (the rod is ready for a bite) }
  // When a fish commits it calls SRAngle.bite(fish); SRAngle answers through FS.hook(fish) / FS.spook / FS.drop.
  const likeSpeed = (sp, v) => { const [a, b] = sp.likes.speed; return v < a ? Math.max(0, 1 - (a - v) / Math.max(0.15, a)) * 0.6 : v > b ? Math.max(0, 1 - (v - b) / 0.8) : 1; };
  function strikeRate(f, L) {
    const sp = f.sp;
    let r;
    if (sp.bite === "tap") r = (L.pause > 0.15 && L.pause < 1.4 && L.twitchT < 2) ? 1.3 : likeSpeed(sp, L.speed) * 0.35 + (L.still > 2 ? 0.05 : 0);
    else if (sp.bite === "slam") r = likeSpeed(sp, L.speed) * 1.1 + L.twitch * 0.4;
    else if (sp.bite === "take") r = L.still > 1.2 ? 0.75 : likeSpeed(sp, L.speed) * 0.25;
    else r = likeSpeed(sp, L.speed) * 0.95 + L.twitch * 0.2;
    if (f.sc && f.sc.feed) r *= 2;
    return r * f.hunger * (1 - f.wary) * sp.aggr;
  }
  function lureSense(f, L, S, dt) {
    const sp = f.sp, dx = L.x - f.x, dy = L.y - f.y, d = Math.hypot(dx, dy);
    if (d > Math.max(sp.sight, sp.smell) * 1.2) return;
    const light = S.env ? S.env.light : 1;
    const range = sp.sight * (0.45 + 0.55 * light) * Math.max(0.3, 1 - 0.08 * Math.abs(L.z - f.z));
    const facing = Math.cos(ang(Math.atan2(dy, dx) - f.h)) > -0.35 || d < 26;
    let p = 0;
    if (d < range && facing) p += (likeSpeed(sp, L.speed) + L.twitch * sp.likes.twitch + (L.still > 1 ? sp.likes.still : 0)) * 1.1;
    if (d < sp.smell && L.still > 0.8) p += sp.likes.still * (1 - d / sp.smell) * 1.6;
    p *= f.hunger * (1 - f.wary) * sp.aggr * (f.sc && f.sc.feed ? 2.2 : 1);
    if (R() < p * dt * 0.9) { f.st = "notice"; f.stT = 0; f.flash = 1; }
  }
  // the cast's splash: right on top of them spooks them; a little way off, sight feeders come to look
  function lureSplash(L) {
    for (const f of FS.list) {
      if (f.gone || f.st === "hooked") continue;
      const d = Math.hypot(f.x - L.splash.x, f.y - L.splash.y);
      if (d < 22) spook(f, L.splash.x, L.splash.y, 0.75);
      else if (d < 80 && f.sp.feed === "sight" && f.st === "roam" && R() < 0.45 * (1 - f.wary)) { f.st = "notice"; f.stT = 0; }
    }
  }
  function spook(f, x, y, k) {
    f.wary = Math.min(1, f.wary + k); f.st = "flee"; f.stT = 0; f.fleeT = 1.8 + R() * 1.5; f.h = Math.atan2(f.y - y, f.x - x) + (R() - 0.5) * 0.6; f.zT = Math.min(f.sp.habitat.z[1] + 3, f.z + 3); f.flash = 1;
    if (f.sc) for (const m of FS.list) if (m.sc === f.sc && m !== f && m.st === "roam" && Math.hypot(m.x - f.x, m.y - f.y) < 50) { m.st = "flee"; m.stT = 0; m.fleeT = f.fleeT; m.h = f.h + (R() - 0.5) * 0.5; m.wary = Math.min(1, m.wary + k * 0.6); m.zT = f.zT; }
  }

  // ---------------------------------------------------------------- the fish, moving
  function steerHabitat(f, sp, x, y, h, look) {
    // look ahead; if the water there doesn't suit, turn toward the best of a fan of headings
    const px = x + Math.cos(h) * look, py = y + Math.sin(h) * look;
    if (habitat(sp, px, py) > 0.05) return h;
    let best = h + Math.PI, bv = -1;
    for (const d of [-0.6, 0.6, -1.2, 1.2, -1.9, 1.9, Math.PI]) { const hh = h + d, v = habitat(sp, x + Math.cos(hh) * look, y + Math.sin(hh) * look); if (v > bv) { bv = v; best = hh; } }
    return best;
  }
  function updateSchools(S, dt) {
    for (const sc of FS.schools) {
      sc.turnT -= dt;
      const sp = sc.sp, sp0 = sp.fight.cruise * PXM * 0.32;
      if (sc.feed) { const Fz = sc.feed; sc.h += dt * 1.2; sc.x = Fz.x + Math.cos(sc.h) * 18; sc.y = Fz.y + Math.sin(sc.h) * 12; continue; }
      if (sc.turnT <= 0) { sc.turnT = 0.4; sc.want = steerHabitat(sc, sp, sc.x, sc.y, (sc.want === undefined ? sc.h : sc.want) + (K.noise(S.clock.t * 0.05 + (sc.id % 9973), 3) - 0.5) * 0.9, 46); }
      sc.h += clamp(ang((sc.want === undefined ? sc.h : sc.want) - sc.h), -0.8 * dt, 0.8 * dt);
      sc.v += (sp0 - sc.v) * Math.min(1, dt * 0.8);
      sc.x += Math.cos(sc.h) * sc.v * dt; sc.y += Math.sin(sc.h) * sc.v * dt;
    }
  }
  function updateFish(S, dt) {
    const B = S.boat, L = FS.lure, light = S.env ? S.env.light : 1, kt = B ? B.kt : 0;
    if (L && L.splash) { lureSplash(L); L.splash = null; }
    for (const f of FS.list) {
      if (f.gone) continue;
      const sp = f.sp; f.stT += dt; f.flash = Math.max(0, f.flash - dt * 2);
      if (f.st === "hooked") { follow(f, dt); continue; }
      // the boat: noise with her speed, her shadow by day
      if (B) {
        const d = Math.hypot(f.x - B.x, f.y - B.y), Rn = 46 + 26 * kt;
        if (d < Rn) f.wary += dt * (0.25 + kt * 0.22) * (1 - d / Rn) * sp.shy * 1.6;
        if (light > 0.5 && d < 30 && f.z < 3) f.wary += dt * 0.5 * sp.shy;
        if (f.wary > 0.78 && f.st !== "flee" && f.st !== "bite") spook(f, B.x, B.y, 0);
      }
      f.wary = Math.max(0, f.wary - dt * 0.06);
      f.hunger = Math.min(1, f.hunger + dt * 0.004);
      let want = f.h, spd = sp.fight.cruise * PXM * 0.32, turn = 2.2;
      switch (f.st) {
        case "roam":
          if (f.sc) {
            const sc = f.sc, a = f.slot.a + sc.h, tx = sc.x + Math.cos(a) * f.slot.r, ty = sc.y + Math.sin(a) * f.slot.r * 0.7;
            const dx = tx - f.x, dy = ty - f.y, dd = Math.hypot(dx, dy);
            want = dd > 3 ? Math.atan2(dy, dx) : sc.h; spd = clamp(sc.v + dd * 0.9, 2, sp.fight.cruise * PXM * 0.7); turn = 3.2;
            if (sc.feed) { spd *= 1.6; if (R() < dt * 0.25) { f.zT = 0.2; } }
          } else want = f.h + (K.noise(S.clock.t * 0.08 + (f.id % 9973) * 3.1, f.id % 997) - 0.5) * 2;
          if (L && L.biteOK && f.hunger > 0.2) lureSense(f, L, S, dt);
          break;
        case "notice": {     // coming to look at the lure
          if (!L || !L.biteOK) { f.st = "roam"; break; }
          const dx = L.x - f.x, dy = L.y - f.y, d = Math.hypot(dx, dy);
          want = Math.atan2(dy, dx); spd = sp.fight.cruise * PXM * 0.6; f.zT = L.z;
          if (d < 12) { f.st = "follow"; f.stT = 0; }
          if (f.stT > 9) { f.st = "roam"; f.wary += 0.15; }
          break;
        }
        case "follow": {     // on its tail, deciding
          if (!L || !L.biteOK) { f.st = "roam"; break; }
          const lv = Math.hypot(L.vx || 0, L.vy || 0), bx = lv > 2 ? L.x - (L.vx / lv) * 9 : L.x - Math.cos(f.h) * 9, by = lv > 2 ? L.y - (L.vy / lv) * 9 : L.y - Math.sin(f.h) * 9;
          const dx = bx - f.x, dy = by - f.y, d = Math.hypot(dx, dy);
          want = d > 2 ? Math.atan2(dy, dx) : Math.atan2(L.y - f.y, L.x - f.x); spd = clamp(d * 3 + lv, 1, sp.fight.burst * PXM * 0.5); turn = 4; f.zT = L.z;
          if (B && Math.hypot(L.x - B.x, L.y - B.y) < 40) { f.wary += dt * 0.9 * sp.shy; if (f.wary > 0.55) { spook(f, B.x, B.y, 0.2); break; } }
          if (R() < strikeRate(f, L) * dt) { f.st = "strike"; f.stT = 0; f.flash = 1; }
          else if (f.stT > 5 + (f.id % 5)) { f.st = "roam"; f.wary = Math.min(1, f.wary + 0.25); f.h += Math.PI * 0.6; }
          break;
        }
        case "strike": {     // the rush
          if (!L || !L.biteOK) { f.st = "roam"; break; }
          const dx = L.x - f.x, dy = L.y - f.y, d = Math.hypot(dx, dy);
          want = Math.atan2(dy, dx); spd = sp.fight.burst * PXM * 0.7; turn = 9; f.zT = L.z;
          if (d < 4) { if (window.SRAngle && SRAngle.bite && SRAngle.bite(f)) { f.st = "bite"; f.stT = 0; } else f.st = "roam"; }
          if (f.stT > 2) f.st = "roam";
          break;
        }
        case "bite":         // mouthing it (SRAngle runs the bite, then hooks, spooks or drops it)
          if (L) { f.x += (L.x - Math.cos(f.h) * f.L * 0.4 - f.x) * Math.min(1, dt * 10); f.y += (L.y - Math.sin(f.h) * f.L * 0.4 - f.y) * Math.min(1, dt * 10); f.zT = L.z; }
          spd = 0; f.beat = 2.2; want = f.h + Math.sin(S.time * 9 + f.id) * 0.2;
          if (f.stT > 6) f.st = "roam";
          break;
        case "flee":
          spd = sp.fight.burst * PXM * 0.5 * (f.stT < 0.6 ? 1.3 : 1); turn = 3;
          if (f.stT > (f.fleeT || 2)) { f.st = "roam"; f.zT = sp.habitat.z[0] + (sp.habitat.z[1] - sp.habitat.z[0]) * R(); if (f.sc && Math.hypot(f.x - f.sc.x, f.y - f.sc.y) > 90) { f.sc.x = f.x; f.sc.y = f.y; f.sc.h = f.h; } }
          break;
      }
      if (f.st === "roam" && !f.sc) want = steerHabitat(f, sp, f.x, f.y, want, 30);
      f.h += clamp(ang(want - f.h), -turn * dt, turn * dt);
      f.v += (spd - f.v) * Math.min(1, dt * (f.st === "strike" || f.st === "flee" ? 6 : 2));
      const nx = f.x + Math.cos(f.h) * f.v * dt, ny = f.y + Math.sin(f.h) * f.v * dt;
      if (habitat(sp, nx, ny) > 0 || f.st !== "roam" || !window.SRWorld.isLand(nx, ny)) { if (!window.SRWorld.isLand(nx, ny)) { f.x = nx; f.y = ny; } else f.h += Math.PI * 0.5 * dt * 4; }
      const nightUp = light < 0.35 ? 0.6 : 0;
      f.z += (clamp(f.zT - nightUp, 0, 30) - f.z) * Math.min(1, dt * 0.9);
      f.beat = f.st === "bite" ? f.beat : 0.6 + f.v / (sp.fight.cruise * PXM * 0.4);
      f.ph += dt * 5 * f.beat;
      bendSpine(f);
      // nervous water: a school near the surface ruffles it
      if (f.z < 1.4 && R() < dt * (f.sc && f.sc.feed ? 4 : 0.9)) FS.ripples.push({ x: f.x + (R() - 0.5) * 4, y: f.y + (R() - 0.5) * 3, t: 0, life: 0.8 + R() * 0.5, big: f.sc && f.sc.feed ? 1 : 0 });
    }
    // (far ones go when their cell is retired: stockCells)
    let j = 0; for (const f of FS.list) if (!f.gone) FS.list[j++] = f; FS.list.length = j;
    for (const sc of FS.schools) sc.n = 0; for (const f of FS.list) if (f.sc) f.sc.n++;
    FS.schools = FS.schools.filter((sc) => sc.n > 0);
  }
  // a hooked fish follows the fight (SRAngle writes f.fight = { x, y, z, head, mode, tele, airborne, beaten, T })
  function follow(f, dt) {
    const F = f.fight; if (!F) return;
    const ox = f.x, oy = f.y;
    f.x = F.x; f.y = F.y; f.z = F.z; f.h += clamp(ang(F.head - f.h), -8 * dt, 8 * dt);
    const v = Math.hypot(f.x - ox, f.y - oy) / Math.max(1e-3, dt); f.v += (v - f.v) * Math.min(1, dt * 6);
    f.beat = F.beaten ? 0.5 : F.mode === "run" || F.mode === "surge" ? 3.4 : F.tele ? 4.5 : 1.4 + F.T * 1.5;
    f.ph += dt * 5 * f.beat;
    f.roll += ((F.beaten ? 1 : 0) - f.roll) * Math.min(1, dt * 2);
    f.curl += ((F.tele === "run" || F.tele === "dig" ? (F.teleDir || 1) : 0) - f.curl) * Math.min(1, dt * 10);
    if (F.tele) f.flash = Math.max(f.flash, 0.7);
    bendSpine(f);
  }
  function bendSpine(f) {
    // the head leads; every point behind keeps its distance from the one in front (the spine is the trail it swam)
    const s = f.spine, seg = f.L / 6;
    s[0].x = f.x; s[0].y = f.y;
    for (let i = 1; i < s.length; i++) {
      const a = s[i - 1], b = s[i]; let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1;
      // stiffness: points behind are pulled a little back into line with the heading (no kinks)
      const hx = -Math.cos(f.h), hy = -Math.sin(f.h); dx = dx / d * 0.7 + hx * 0.3; dy = dy / d * 0.7 + hy * 0.3; const l = Math.hypot(dx, dy) || 1;
      b.x = a.x + (dx / l) * seg; b.y = a.y + (dy / l) * seg;
    }
  }

  // ---------------------------------------------------------------- read the water: flying fish, the frenzy and its birds
  function updateFlyers(S, dt) {
    const B = S.boat, W = window.SRWorld; if (!B || !W) return;
    // mālolo get up ahead of a boat making way in open water and skim away over the crests
    flyT -= dt;
    if (flyT <= 0) {
      flyT = 1.4 + R() * 3.2;
      const fx = Math.cos(B.h), fy = Math.sin(B.h), ahead = 26 + R() * 30, x0 = B.x + fx * ahead, y0 = B.y + fy * ahead;
      if (B.kt > 2.2 && W.depthAt(x0, y0) > 3 && !W.isLand(x0, y0) && FS.flyers.length < 10) {
        const n = 1 + ((R() * 3.4) | 0), side = R() < 0.5 ? -1 : 1;
        for (let i = 0; i < n; i++) {
          const a = B.h + side * (0.35 + R() * 0.6), sp = 80 + R() * 40;
          FS.flyers.push({ x: x0 + (R() - 0.5) * 10, y: y0 + (R() - 0.5) * 8, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, z: 0, t: -i * 0.12, life: 0.9 + R() * 1.1, ph: R() * 6, dip: 0.45 + R() * 0.2, dipped: false });
        }
      }
    }
    for (let i = FS.flyers.length - 1; i >= 0; i--) {
      const q = FS.flyers[i]; q.t += dt; if (q.t < 0) continue;
      const u = q.t / q.life;
      if (u >= 1) { splash(q.x, q.y, 0.35); FS.flyers.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - dt * 0.25; q.vy *= 1 - dt * 0.25;
      // up off the water, a glide, a tap on a crest, the glide again, down
      q.z = 5 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - 0.8 * Math.exp(-(((u - q.dip) / 0.06) ** 2)));
      if (!q.dipped && u > q.dip) { q.dipped = true; FS.rings.push({ x: q.x, y: q.y, t: 0, life: 0.5, r: 2 }); }
      if (q.t < dt * 1.5) FS.rings.push({ x: q.x, y: q.y, t: 0, life: 0.4, r: 2 });
    }
  }
  function updateFrenzy(S, dt) {
    const B = S.boat, W = window.SRWorld; if (!B || !W) return;
    const Fz = FS.frenzy;
    if (!Fz) {
      frenzyT -= dt;
      if (frenzyT <= 0) {
        frenzyT = 70 + R() * 70;
        // somewhere in blue water you can sail to: a bait ball comes up, the ʻahi under it, the birds over it
        for (let k = 0; k < 14; k++) {
          const a = R() * TAU, r = 230 + R() * 220, x = B.x + Math.cos(a) * r, y = B.y + Math.sin(a) * r;
          if (habitat(SPECIES.ahi, x, y) < 0.3) continue;
          const z = { x, y, t: 0, dur: 75 + R() * 40, bait: [], sc: null, boilT: 1 };
          for (let i = 0; i < 46; i++) z.bait.push({ a: R() * TAU, r: R(), ph: R() * TAU, z: R() });
          z.sc = makeSchool(SPECIES.ahi, x + 30, y + 20, 5 + ((R() * 3) | 0), { key: "frenzy" + -nextId }); z.sc.feed = z;
          for (const f of FS.list) if (f.sc === z.sc) { f.hunger = 0.95; f.zT = 0.6 + R() * 1.5; }
          for (let i = 0; i < 7; i++) FS.birds.push({ cx: x, cy: y, a: R() * TAU, r: 16 + R() * 30, hgt: 12 + R() * 14, w: (R() < 0.5 ? -1 : 1) * (0.9 + R() * 0.7), ph: R() * 6, dive: 0, diveT: 2 + R() * 6, x: x, y: y, leave: 0, arrive: 1 });
          FS.frenzy = z; break;
        }
      }
      return;
    }
    Fz.t += dt;
    const live = Fz.t < Fz.dur;
    // boils: the ʻahi slashing up through the bait
    Fz.boilT -= dt;
    if (live && Fz.boilT <= 0) { Fz.boilT = 0.5 + R() * 1.3; const a = R() * TAU, r = R() * 14; splash(Fz.x + Math.cos(a) * r, Fz.y + Math.sin(a) * r * 0.6, 0.5 + R() * 0.4); if (R() < 0.3) window.Ambience && Ambience.sfx && Math.hypot(Fz.x - B.x, Fz.y - B.y) < 260 && Ambience.sfx("sr_boil"); }
    if (!live) {
      if (Fz.sc) { Fz.sc.feed = null; Fz.sc.h = R() * TAU; Fz.sc = null; for (const b of FS.birds) b.leave = Math.max(b.leave, 0.01); }
      if (Fz.t > Fz.dur + 8) FS.frenzy = null;
    }
  }
  function updateBirds(S, dt) {
    const Fz = FS.frenzy, B = S.boat;
    for (let i = FS.birds.length - 1; i >= 0; i--) {
      const b = FS.birds[i]; b.ph += dt * 7;
      if (b.leave > 0) { b.leave += dt; b.r += dt * 60; b.hgt += dt * 8; if (b.leave > 6) { FS.birds.splice(i, 1); continue; } }
      if (Fz) { b.cx += (Fz.x - b.cx) * Math.min(1, dt); b.cy += (Fz.y - b.cy) * Math.min(1, dt); }
      b.a += (b.w * dt * 34) / Math.max(10, b.r);
      // now and then one folds and drops on the bait
      b.diveT -= dt;
      if (b.dive === 0 && b.diveT <= 0 && b.leave === 0 && Fz && Fz.t < Fz.dur) { b.dive = 0.001; }
      if (b.dive > 0) { b.dive += dt; const u = b.dive / 1.1; if (u < 0.45) b.dz = -b.hgt * (u / 0.45) ** 2; else if (u < 0.6) { if (!b.hit) { b.hit = true; splash(b.x, b.y, 0.4); if (B && Math.hypot(b.x - B.x, b.y - B.y) < 240 && R() < 0.4) window.Ambience && Ambience.sfx && Ambience.sfx("sr_bird"); } b.dz = -b.hgt; } else if (u < 1) b.dz = -b.hgt * (1 - (u - 0.6) / 0.4); else { b.dive = 0; b.dz = 0; b.hit = false; b.diveT = 3 + R() * 7; } }
      b.x = b.cx + Math.cos(b.a) * b.r; b.y = b.cy + Math.sin(b.a) * b.r * 0.7;
    }
    if (Fz && Fz.t < Fz.dur && B && Math.hypot(Fz.x - B.x, Fz.y - B.y) < 300 && R() < dt * 0.12) window.Ambience && Ambience.sfx && Ambience.sfx("sr_bird");
  }

  // ---------------------------------------------------------------- splashes, rings, ripples
  function splash(x, y, k) {
    k = k || 0.6;
    const n = Math.round(4 + k * 14);
    for (let i = 0; i < n; i++) { const a = R() * TAU, v = (8 + R() * 26) * k; FS.drops.push({ x, y, z: 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: (22 + R() * 38) * (0.5 + k), t: 0, life: 0.5 + R() * 0.5 }); }
    FS.rings.push({ x, y, t: 0, life: 0.9 + k * 0.6, r: 2 + k * 6 });
    if (k > 0.5) FS.foam.push({ x, y, t: 0, life: 1.4 + k, r: 2 + k * 3, seed: (R() * 1000) | 0 });
  }
  FS.splash = splash;
  FS.ring = (x, y, r, life) => FS.rings.push({ x, y, t: 0, life: life || 0.8, r: r || 3 });
  function updateFx(dt) {
    for (let i = FS.drops.length - 1; i >= 0; i--) { const p = FS.drops[i]; p.t += dt; p.vz -= 170 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.z <= 0 || p.t > p.life) { FS.drops.splice(i, 1); } }
    for (const A of [FS.rings, FS.ripples, FS.foam]) for (let i = A.length - 1; i >= 0; i--) { A[i].t += dt; if (A[i].t > A[i].life) A.splice(i, 1); }
    if (FS.ripples.length > 160) FS.ripples.splice(0, FS.ripples.length - 160);
  }

  // ---------------------------------------------------------------- drawing: one pixel buffer for everything under the surface
  let UB = null, ub = null, uimg = null, U32 = null, ubW = 0, ubH = 0;
  function under(S) {
    const w = S.VW + 1, h = S.VH + 1;
    if (!UB || ubW !== w || ubH !== h) { [UB, ub] = K.canvas(w, h); uimg = ub.createImageData(w, h); U32 = new Uint32Array(uimg.data.buffer); ubW = w; ubH = h; }
    U32.fill(0);
  }
  const WAT = () => PAL.packed.water, WSH = () => PAL.packed.water_shallow, FOAM = () => PAL.packed.foam;
  // a fish, rasterised along its spine. Under the water it is a dark shape with a rim lit by the water's light, its
  // colours showing through only near the surface (ART_BIBLE, "Silhouettes in water"); out of the water (jumping, or
  // the airborne layer) it is fully drawn.
  function rasterFish(buf, bw, bh, ox, oy, f, t, air) {
    const sp = f.sp, A = sp.art, s = f.spine, L = f.L, N = s.length - 1;
    const z = air ? 0 : f.z;
    // how it shows: 0 full colour .. 1 silhouette .. fading out with depth
    // (the hooked fish never fades away entirely: its rim and its flashes show at any depth, so you can read it)
    const hooked = f.st === "hooked", sil = air ? 0 : sm(0.5, 2.2, z), fade = air ? 1 : Math.max(hooked ? 0.55 : 0, 1 - sm(3.5, 9, z));
    if (fade <= 0.02) return;
    const W0 = WAT(), WS = WSH();
    const darkC = W0[0], rimC = hooked ? FOAM()[z < 3 ? 3 : 2] : z < 3 ? WS[1] : W0[2];
    const amp = L * 0.07 * Math.min(1.4, 0.4 + f.beat * 0.3), wph = f.ph, curl = f.curl || 0;
    const roll = f.roll || 0, flash = f.flash || 0;
    const T = A.T;
    // spine with the travelling wave (and a C-curl on a run or a dig telegraph)
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, a = s[Math.min(N, i)], b = s[Math.max(0, i - 1)] , c = s[Math.min(N, i + 1)];
      let tx = c.x - b.x, ty = c.y - b.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const off = amp * Math.sin(wph - u * 2.6) * Math.pow(u, 1.4) + curl * L * 0.16 * Math.sin(Math.PI * u);
      pts.push({ x: a.x - ty * off, y: a.y + tx * off, tx, ty });
    }
    const put = (x, y, c) => { const px = Math.round(x) - ox, py = Math.round(y) - oy; if (px >= 0 && py >= 0 && px < bw && py < bh) buf[py * bw + px] = c; };
    const dith = (x, y) => PAL.bayer(Math.round(x), Math.round(y)) + 0.5;
    const deep = A.deep * (1 + roll * 0.8);        // (rolled on its side it shows its flank: broader)
    const halfW = (u) => (u < 0.28 ? Math.sqrt(u / 0.28) * (0.75 + 0.25 * u / 0.28) : u < 0.86 ? 1 - Math.pow((u - 0.28) / 0.58, 1.3) * 0.86 : 0.14) * deep * L;
    const lightN = [-0.62, -0.78];
    const steps = Math.ceil(L * 2.2);
    for (let k = 0; k <= steps; k++) {
      const u = (k / steps) * 0.92, fi = u * N, i0 = Math.min(N - 1, fi | 0), q = fi - i0, A0 = pts[i0], A1 = pts[i0 + 1];
      const cx = A0.x + (A1.x - A0.x) * q, cy = A0.y + (A1.y - A0.y) * q, tx = A0.tx + (A1.tx - A0.tx) * q, ty = A0.ty + (A1.ty - A0.ty) * q;
      const nx = -ty, ny = tx, w = halfW(u);
      for (let v = -w; v <= w; v += 0.5) {
        const x = cx + nx * v, y = cy + ny * v, e = Math.abs(v) / Math.max(0.6, w), lit = (nx * Math.sign(v) * lightN[0] + ny * Math.sign(v) * lightN[1]);
        const d = dith(x, y);
        if (fade < 1 && d > fade) continue;
        let c;
        if (sil > 0.5 && !(sil < 0.85 && d < (1 - sil) * 1.6)) {
          // a shape in the water: dark, the lit edge catching the light
          c = e > 0.72 && lit > 0.2 ? rimC : (e > 0.8 ? W0[1] : darkC);
          if (flash > 0.3 && e > 0.35 && e < 0.7 && d < flash * 0.6) c = WS[3];       // a flank turning, a flash of silver
        } else {
          // its own colours: dorsal dark down the middle, lighter to the flanks, lit side brighter
          let l = 1.2 + e * 2.6 + lit * 0.9 + roll * 1.6 + flash * 0.8 + (d - 0.5) * 0.8;
          if (A.bars && e < 0.65 && Math.sin(u * L * 0.95 + 0.5) > 0.35 && u > 0.18 && u < 0.85) l -= 1.6;
          c = T[clamp(Math.round(l), 0, T.length - 1)];
          if (A.S && e > 0.48 && e < 0.62 && u > 0.2 && u < 0.7) c = A.S;
          if (A.FL && e < 0.15 && u > 0.7 && ((u * L) | 0) % 2 === 0) c = A.FL;
          if (sil > 0.05 && d < sil) c = e > 0.7 && lit > 0.2 ? rimC : W0[1];          // the water over it, dithered in
        }
        put(x, y, c);
      }
      // eyes (near the surface or in the air)
      if (k === Math.round(steps * 0.07) && sil < 0.6) { put(cx + nx * w * 0.55, cy + ny * w * 0.55, PAL.pk(PAL.INK)); put(cx - nx * w * 0.55, cy - ny * w * 0.55, PAL.pk(PAL.INK)); }
      // pectoral fins
      if (k === Math.round(steps * 0.3)) for (const sg of [-1, 1]) { const fl = 1 + Math.sin(t * 6 + f.id + sg) * 0.4; for (let r = 1; r <= 2; r++) { const x = cx + nx * sg * (w + r * fl) - tx * r * 1.2, y = cy + ny * sg * (w + r * fl) - ty * r * 1.2; if (!(fade < 1 && dith(x, y) > fade)) put(x, y, sil > 0.5 ? darkC : A.F); } }
    }
    // the tail: a fork from the narrow wrist, each lobe swept back
    const P0 = pts[N - 1], P1 = pts[N], tl = A.tail * L, fork = A.fork;
    const bx = P0.x + (P1.x - P0.x) * 0.6, by = P0.y + (P1.y - P0.y) * 0.6, dx = P1.tx, dy = P1.ty;
    for (const sg of [-1, 1]) {
      const ex = bx + dx * tl * 0.75 - dy * sg * tl * fork, ey = by + dy * tl * 0.75 + dx * sg * tl * fork;
      const n = Math.ceil(tl * 1.6);
      for (let j = 0; j <= n; j++) { const q = j / n, x = bx + (ex - bx) * q, y = by + (ey - by) * q; if (fade < 1 && dith(x, y) > fade) continue; put(x, y, sil > 0.5 ? (q > 0.8 ? W0[1] : darkC) : q > 0.7 ? A.F : T[1]); if (q < 0.5) put(x + dx * 0.7, y + dy * 0.7, sil > 0.5 ? darkC : T[2]); }
    }
  }

  // ---------------------------------------------------------------- the modules' draws
  function drawUnder(g, S) {
    under(S);
    const ox = S.cam.ix, oy = S.cam.iy, w = ubW, h = ubH, t = S.time;
    let any = false;
    for (const f of FS.list) {
      if (f.gone || (f.fight && f.fight.airborne)) continue;
      if (f.x < ox - 40 || f.y < oy - 40 || f.x > ox + w + 40 || f.y > oy + h + 40) continue;
      rasterFish(U32, w, h, ox, oy, f, t, false); any = true;
      // the one on your line: a sun-glint at its head, blinking, so it stands out from its school
      if (f.st === "hooked" && Math.sin(t * 7) > -0.4) {
        const hx = Math.round(f.x) - ox, hy = Math.round(f.y) - oy, SN = PAL.packed.sun;
        for (const [dx, dy, c] of [[0, 0, SN[6]], [1, 0, SN[5]], [-1, 0, SN[5]], [0, -1, SN[5]], [0, 1, SN[4]]]) { const x = hx + dx, y = hy + dy; if (x >= 0 && y >= 0 && x < w && y < h) U32[y * w + x] = c; }
      }
    }
    // the bait ball: a swirl of silver flecks, flickering as they turn
    const Fz = FS.frenzy;
    if (Fz && Fz.t < Fz.dur + 4) {
      const k = Math.min(1, Fz.t / 4, (Fz.dur + 4 - Fz.t) / 4), ST = PAL.packed.steel, W0 = WAT();
      for (const b of Fz.bait) {
        const a = b.a + t * (0.9 + b.r * 0.6), r = 4 + b.r * 13 + Math.sin(t * 1.3 + b.ph) * 2;
        const x = Math.round(Fz.x + Math.cos(a) * r) - ox, y = Math.round(Fz.y + Math.sin(a) * r * 0.6 + Math.sin(t * 2 + b.ph) * 1.5) - oy;
        if (x < 0 || y < 0 || x >= w || y >= h || R() > k) continue;
        U32[y * w + x] = Math.sin(t * 8 + b.ph * 5) > 0.6 ? ST[3] : b.z > 0.5 ? ST[2] : W0[0];
        any = true;
      }
    }
    if (any) { ub.putImageData(uimg, 0, 0); g.drawImage(UB, 0, 0); }
    // nervous water, rings and foam on the surface
    const FO = PAL.R.foam, WSR = PAL.R.water_shallow;
    for (const r of FS.ripples) {
      const u = r.t / r.life, rad = 1 + u * (3 + r.big * 2);
      g.fillStyle = PAL.css(u < 0.5 ? WSR[4] : WSR[2]);
      for (let k = 0; k < 6; k++) { if ((k + ((r.x * 7) | 0)) % 3 === 0 && u > 0.4) continue; const a = (k / 6) * Math.PI - Math.PI * 0.1 + r.x; g.fillRect(Math.round(r.x + Math.cos(a) * rad) - ox, Math.round(r.y - Math.abs(Math.sin(a)) * rad * 0.5) - oy, 1, 1); }
    }
    for (const r of FS.foam) {
      const u = r.t / r.life;
      g.fillStyle = PAL.css(u < 0.4 ? FO[3] : FO[1]);
      for (let k = 0; k < 14; k++) { const h2 = K.hash2(r.seed, k, 3), a = h2 * TAU, rr = r.r * (0.3 + 0.7 * K.hash2(r.seed, k, 5)) * (1 + u * 0.5); if (K.hash2(r.seed, k, 9) < u) continue; g.fillRect(Math.round(r.x + Math.cos(a) * rr) - ox, Math.round(r.y + Math.sin(a) * rr * 0.6) - oy, 1, 1); }
    }
    for (const r of FS.rings) {
      const u = r.t / r.life, rad = r.r * (0.4 + u * 1.4), n = Math.max(8, Math.round(rad * 4));
      g.fillStyle = PAL.css(u < 0.35 ? FO[4] : u < 0.7 ? FO[2] : FO[0]);
      for (let k = 0; k < n; k++) { if (u > 0.5 && (k & 1)) continue; const a = (k / n) * TAU; g.fillRect(Math.round(r.x + Math.cos(a) * rad) - ox, Math.round(r.y + Math.sin(a) * rad * 0.55) - oy, 1, 1); }
    }
    // the frenzy's churned water
    if (Fz && Fz.t < Fz.dur) {
      g.fillStyle = PAL.css(FO[2]);
      for (let k = 0; k < 22; k++) { const h2 = K.hash2(k, (t * 6) | 0, 31); if (h2 > 0.55) continue; const a = K.hash2(k, 3, 7) * TAU + t * 0.4, rr = 3 + K.hash2(k, 5, 9) * 16; g.fillRect(Math.round(Fz.x + Math.cos(a) * rr) - ox, Math.round(Fz.y + Math.sin(a) * rr * 0.6) - oy, 1, 1); }
    }
  }
  // above the surface: a fish in the air, flying fish, drops of spray
  let AB = null, ab = null, aimg = null, A32 = null;
  function drawAir(g, S) {
    const ox = S.cam.ix, oy = S.cam.iy, w = S.VW + 1, h = S.VH + 1, t = S.time;
    let anyAir = false;
    for (const f of FS.list) {
      if (!f.fight || !f.fight.airborne || f.gone) continue;
      if (!AB || AB.width !== w || AB.height !== h) { [AB, ab] = K.canvas(w, h); aimg = ab.createImageData(w, h); A32 = new Uint32Array(aimg.data.buffer); }
      if (!anyAir) A32.fill(0);
      anyAir = true;
      // its shadow on the water, then the fish up in the air above it
      const hgt = Math.max(0, -f.fight.zAir) * PXM;
      g.fillStyle = PAL.css(PAL.R.water[0]);
      for (const p of f.spine) for (let k = -1; k <= 1; k++) if ((Math.round(p.x) + Math.round(p.y) + k) & 1) g.fillRect(Math.round(p.x + hgt * 0.3) - ox + k, Math.round(p.y + hgt * 0.15) - oy, 1, 1);
      rasterFish(A32, w, h, ox, oy + Math.round(hgt), f, t, true);
    }
    if (anyAir) { ab.putImageData(aimg, 0, 0); g.drawImage(AB, 0, 0); }
    // mālolo: a silver body, wings out (blue, catching the light as they tilt), the shadow under them
    const ST = PAL.R.steel, BB = PAL.R.bio_blue, W0 = PAL.R.water;
    for (const q of FS.flyers) {
      if (q.t < 0) continue;
      const x = Math.round(q.x) - ox, y = Math.round(q.y) - oy; if (x < -10 || y < -10 || x > w + 10 || y > h + 10) continue;
      const a = Math.atan2(q.vy, q.vx), cx = Math.cos(a), cy = Math.sin(a), hz = Math.round(q.z);
      g.fillStyle = PAL.css(W0[0]);
      for (let k = -2; k <= 2; k++) g.fillRect(Math.round(x + cx * k + hz * 0.4), Math.round(y + cy * k + hz * 0.25 + 1), 1, 1);
      const yy = y - hz, glint = Math.sin(t * 20 + q.ph) > 0.3;
      g.fillStyle = PAL.css(ST[2]); for (let k = -2; k <= 2; k++) g.fillRect(Math.round(x + cx * k), Math.round(yy + cy * k), 1, 1);
      g.fillStyle = PAL.css(ST[3]); g.fillRect(Math.round(x + cx * 2), Math.round(yy + cy * 2), 1, 1);
      g.fillStyle = PAL.css(glint ? BB[6] : BB[4]);
      for (const sg of [-1, 1]) for (let k = 1; k <= 3; k++) g.fillRect(Math.round(x - cy * sg * k - cx * k * 0.4), Math.round(yy + cx * sg * k - cy * k * 0.4), 1, 1);
    }
    // spray
    const FO = PAL.R.foam;
    for (const p of FS.drops) { g.fillStyle = PAL.css(p.t / p.life < 0.5 ? FO[4] : FO[2]); g.fillRect(Math.round(p.x) - ox, Math.round(p.y - p.z) - oy, 1, 1); }
  }
  // noio wheeling over the bait: dark birds with pale caps, wings beating then gliding, their shadows on the water
  function drawBirds(g, S) {
    const ox = S.cam.ix, oy = S.cam.iy, t = S.time;
    if (!FS.birds.length) return;
    const BD = PAL.R.soil, BN = PAL.R.bone, W0 = PAL.R.water;
    for (const b of FS.birds) {
      const H = b.hgt + (b.dz || 0), gx = b.x, gy = b.y, x = Math.round(gx) - ox, y = Math.round(gy - H) - oy;
      if (x < -20 || x > S.VW + 20 || y < -30 || y > S.VH + 30) continue;
      const head = b.a + (b.w > 0 ? Math.PI / 2 : -Math.PI / 2), cx = Math.cos(head), cy = Math.sin(head);
      const diving = b.dive > 0 && b.dive < 0.6 * 1.1, flap = diving ? -1 : Math.sin(b.ph) * (Math.sin(t * 0.7 + b.r) > 0 ? 1 : 0.15);
      // shadow
      g.fillStyle = PAL.css(W0[0]);
      const sx = Math.round(gx + H * 0.35) - ox, sy = Math.round(gy + H * 0.2) - oy;
      for (let k = -3; k <= 3; k++) if ((k & 1) === 0 || diving) g.fillRect(Math.round(sx - cy * k), Math.round(sy + cx * k * 0.6), 1, 1);
      // body and wings
      g.fillStyle = PAL.css(BD[2]);
      for (let k = -1; k <= 1; k++) g.fillRect(Math.round(x + cx * k), Math.round(y + cy * k), 1, 1);
      g.fillStyle = PAL.css(BN[4]); g.fillRect(Math.round(x + cx * 2), Math.round(y + cy * 2), 1, 1);
      const span = diving ? 2 : 4;
      for (const sg of [-1, 1]) for (let k = 1; k <= span; k++) { const lift = flap * (k / span) * 1.5; g.fillStyle = PAL.css(k > span - 1 ? BD[1] : BD[3]); g.fillRect(Math.round(x - cy * sg * k - cx * k * 0.35), Math.round(y + cx * sg * k * 0.7 - cy * k * 0.35 - lift), 1, 1); }
    }
  }
  // eyes in the dark: big fish down deep at night show a glint where nothing else of them can be seen
  function drawEyes(g, S) {
    const E = S.env; if (!E || E.light > 0.42) return;
    const ox = S.cam.ix, oy = S.cam.iy, k = 1 - sm(0.2, 0.42, E.light), BT = PAL.R.bio_teal;
    for (const f of FS.list) {
      if (f.gone || f.z < 1.2 || f.kg < 3 || f.z > 16) continue;
      const vis = k * (1 - sm(8, 16, f.z)); if (K.hash2(f.id, (S.time * 0.5) | 0, 7) > 0.85) continue;       // (they blink, and turn away)
      const s = f.spine[0], c = Math.cos(f.h), sn = Math.sin(f.h), wd = Math.max(1, f.L * f.sp.art.deep * 0.45);
      g.fillStyle = PAL.css(vis > 0.6 ? BT[6] : BT[5]);
      g.fillRect(Math.round(s.x - sn * wd - c * 1) - ox, Math.round(s.y + c * wd - sn * 1) - oy, 1, 1);
      g.fillRect(Math.round(s.x + sn * wd - c * 1) - ox, Math.round(s.y - c * wd - sn * 1) - oy, 1, 1);
    }
  }

  // ---------------------------------------------------------------- a side view, for the catch card
  // (lit from the top-left; dorsal dark, belly light; its marks and fins; the eye)
  function drawSide(ctx, sp, cx, cy, len, t) {
    const A = sp.art, T = A.T, Ld = Math.round(len), H0 = A.deep * 2.1 * Ld, w = Ld + 12, h = Math.ceil(H0 * 1.6) + 10;
    const [cv, c2] = K.canvas(w, h), im = c2.createImageData(w, h), d = new Uint32Array(im.data.buffer);
    const put = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) d[y * w + x] = col; };
    const x0 = 3, ymid = h / 2;
    const top = (u) => (u < 0.3 ? Math.sqrt(u / 0.3) : 1 - Math.pow((u - 0.3) / 0.62, 1.4) * 0.84) * H0 * 0.52;
    const bot = (u) => (u < 0.32 ? Math.sqrt(u / 0.32) : 1 - Math.pow((u - 0.32) / 0.6, 1.3) * 0.86) * H0 * 0.46;
    for (let xx = 0; xx <= Ld * 0.92; xx++) {
      const u = xx / Ld, yt = ymid - top(u), yb = ymid + bot(u);
      for (let y = Math.floor(yt); y <= Math.ceil(yb); y++) {
        const v = (y - yt) / Math.max(1, yb - yt);         // 0 dorsal .. 1 belly
        let l = 0.6 + v * 4.6 - (u < 0.2 ? 0.3 : 0) + (PAL.bayer(xx, y) * 0.9);
        if (y <= yt + 0.6) l = 0.2;
        if (A.bars && v < 0.55 && Math.sin(u * Ld * 0.62) > 0.2 && u > 0.18 && u < 0.86) l -= 1.4;
        let col = T[clamp(Math.round(l), 0, T.length - 1)];
        if (A.S && Math.abs(v - 0.42) < 0.06 && u > 0.18 && u < 0.78) col = A.S;
        if (y >= yb - 0.6) col = T[3];
        put(x0 + xx, y, col);
      }
    }
    // dorsal and anal fins, finlets, the pectoral, the forked tail
    const fin = A.F;
    for (let k = 0; k < Ld * 0.16; k++) { const u = 0.32 + k / Ld, yt = ymid - top(u); for (let j = 1; j <= Math.max(1, (Ld * 0.16 - k) * 0.35); j++) put(x0 + u * Ld, yt - j, k < 2 ? T[1] : fin); }
    for (let k = 0; k < Ld * 0.12; k++) { const u = 0.55 + k / Ld, yb = ymid + bot(u); for (let j = 1; j <= Math.max(1, (Ld * 0.12 - k) * 0.4); j++) put(x0 + u * Ld, yb + j, fin); }
    if (A.FL) for (let k = 0; k < 5; k++) { const u = 0.7 + k * 0.035; put(x0 + u * Ld, ymid - top(u) - 1, A.FL); put(x0 + u * Ld, ymid + bot(u) + 1, A.FL); }
    for (let k = 0; k < Ld * 0.12; k++) put(x0 + Ld * 0.27 + k, ymid + H0 * 0.05 + k * 0.35, fin);
    const tx = x0 + Ld * 0.92, tl = A.tail * Ld;
    for (let k = 0; k <= tl; k++) { const q = k / tl; for (const sg of [-1, 1]) { const y = ymid + sg * q * tl * A.fork * 1.3; put(tx + k * 0.8, y, q > 0.75 ? fin : T[1]); put(tx + k * 0.8, y + sg * -1, T[2]); } }
    // the eye and the gill line
    put(x0 + Ld * 0.08, ymid - H0 * 0.1, PAL.pk(PAL.INK)); put(x0 + Ld * 0.08 + 1, ymid - H0 * 0.1 - 1, P("bone", 5));
    for (let y = -H0 * 0.25; y < H0 * 0.25; y++) put(x0 + Ld * 0.17 + Math.abs(y) * 0.2, ymid + y, T[1]);
    c2.putImageData(im, 0, 0);
    ctx.drawImage(cv, Math.round(cx - w / 2), Math.round(cy - h / 2));
    return { w, h };
  }
  FS.drawSide = drawSide;

  // ---------------------------------------------------------------- the API for SRAngle
  FS.hook = (f) => { f.st = "hooked"; f.stT = 0; f.sc = null; f.fight = null; };
  FS.release = (f, how) => {             // how: "spook" (it bolts), "drop" (it lets go and wanders off), "landed" (out of the sea)
    if (!f) return;
    f.fight = null; f.roll = 0; f.curl = 0;
    if (how === "landed") { f.gone = true; return; }
    if (how === "spook") spook(f, f.x - Math.cos(f.h) * 10, f.y - Math.sin(f.h) * 10, 0.8);
    else { f.st = "roam"; f.wary = Math.min(1, f.wary + 0.4); f.hunger = Math.max(0, f.hunger - 0.2); }
  };
  FS.school = (id, x, y, n) => makeSchool(SPECIES[id], x, y, n);      // (tests and later stages: a school here, now)
  FS.near = (x, y, r) => FS.list.filter((f) => !f.gone && Math.hypot(f.x - x, f.y - y) < r);

  // (the cells are stocked on the first update, once the boat is placed; only the host stocks them)
  function init(S) { FS.list.length = 0; FS.schools.length = 0; cells.clear(); FS.flyers.length = 0; FS.birds.length = 0; FS.drops.length = 0; FS.rings.length = 0; FS.ripples.length = 0; FS.foam.length = 0; FS.frenzy = null; FS.lure = null; spawnT = 0; flyT = 4; frenzyT = 14 + R() * 10; }
  function update(dt, S) {
    if (!window.SRWorld || !SRWorld.built) return;
    if (SR.isHost()) {       // (host-authoritative: guests will be sent the fish; M0 plays solo)
      spawnT -= dt; if (spawnT <= 0) { spawnT = 0.5; stockCells(S); }
      updateSchools(S, dt); updateFish(S, dt); updateFrenzy(S, dt);
    }
    updateBirds(S, dt); updateFlyers(S, dt); updateFx(dt);
  }
  window.SRFish = FS;
  if (window.SR) {
    SR.register("fish", { order: 15, init, update, draw: drawUnder });
    SR.register("fishAir", { order: 72, draw: drawAir });
    SR.register("birds", { order: 86, draw: drawBirds });
    SR.register("fishEyes", { order: 95, draw: drawEyes });
  }
})();
