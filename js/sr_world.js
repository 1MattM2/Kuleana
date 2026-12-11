// Nā Ala Kai: the sea itself. M0 greybox: one test area of Kuleana Waters (docs/SEA_ROADS.md, "Places", "The living sea").
//
// The beach and village shore run along the north with Nalu's pier, a rocky headland in the west, a broad sand flat
// in the lagoon that comes out of the water at low tide, the reef's edge with its rocks and one pass through it, and
// past the reef the drop-off into deep blue water. A small rock islet sits out east, where there is no reef.
//
// Built from tile-resolution fields, never from per-pixel Float32 temporaries (bible, "Mobile: Memory"):
//   - an 8px node grid holds the shore's signed distance (px, water positive) and the depth (fathoms, at mean tide);
//   - every pixel of the Water map (js/water.js) is read off those by bilinear interpolation, into Uint8 arrays;
//   - the gameplay grid is one cell per 32px tile: depth (fathoms), bottom type and hazard.
// The tide (SRTime.tideInfo) raises and lowers the water over a static map: a cheap overlay paints the sand and reef
// that the falling tide uncovers, and the same depth plus tide decides where a boat can float. Day, night, cloud and
// lantern light are one low-resolution multiply pass ("light" below, drawn after the boat).
//
// window.SRWorld: see the API notes at the bottom. Modules registered here: "world" (10: land, water, what lies
// beneath, the tide's sand, surf on the reef), "worldProps" (30: pier, rocks behind the boat), "worldFront" (60: rocks
// in front of the boat), "light" (90: day and night, cloud, lanterns, then the flames themselves).
(function () {
  const T = 32, TW = 64, TH = 44, W = TW * T, H = TH * T, C = 8, NW = W / C + 1, NH = H / C + 1;
  const B_LAND = 0, B_SAND = 1, B_GRASS = 2, B_REEF = 3, B_ROCK = 4, B_DEEP = 5;            // bottom types
  const HZ_NONE = 0, HZ_SHOAL = 1, HZ_REEF = 2, HZ_ROCK = 3;                                // hazards
  const TIDE_RANGE = 0.5;          // fathoms from the lowest spring low to the highest spring high (about 3 ft)
  const BOTTOM_NAMES = ["land", "sand", "seagrass", "reef", "rock", "deep"];
  const sm = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  const SRWorld = (window.SRWorld = {
    T, TW, TH, W, H, C, TIDE_RANGE, BOTTOM_NAMES,
    B: { LAND: B_LAND, SAND: B_SAND, GRASS: B_GRASS, REEF: B_REEF, ROCK: B_ROCK, DEEP: B_DEEP },
    HZ: { NONE: HZ_NONE, SHOAL: HZ_SHOAL, REEF: HZ_REEF, ROCK: HZ_ROCK },
    built: false, water: null, rocks: [], dock: null, spawn: null, lights: [], weather: { cloud: 0, fog: 0, rain: 0 },
  });

  // ---------------------------------------------------------------- the layout (tile units)
  const coastY = (tx) => 8.2 + 1.3 * Math.sin(tx * 0.12 + 0.6) + 0.6 * Math.sin(tx * 0.33 + 2) - 3.8 * sm(44, 58, tx);
  const reefY = (tx) => 26.5 + 2.2 * Math.sin(tx * 0.1 + 0.4) + 0.8 * Math.sin(tx * 0.27);
  const PASS_X = 35.5;
  const reefOn = (tx) => (1 - sm(45, 51, tx)) * (1 - Math.exp(-(((tx - PASS_X) / 1.5) ** 2)));
  const FLAT = { x: 31, y: 15.6, rx: 8.5, ry: 3.2 };
  const HEAD = { x: 6.5, y: 12, rx: 6, ry: 6.8 }, ISLET = { x: 56, y: 20.5, r: 1.7 };
  const flatE = (tx, ty) => Math.hypot((tx - FLAT.x) / FLAT.rx, (ty - FLAT.y) / FLAT.ry);
  // signed distance to the shore in px (water positive) and whether that shore is rock (headland, islet) or beach
  function shore(x, y) {
    const tx = x / T, ty = y / T;
    const sMain = (ty - coastY(tx)) * T * 0.92;
    const sHead = (Math.hypot((tx - HEAD.x) / HEAD.rx, (ty - HEAD.y) / HEAD.ry) - 1) * HEAD.rx * T * 0.9;
    const sIslet = (Math.hypot(tx - ISLET.x, ty - ISLET.y) - ISLET.r) * T;
    let s = sMain, rocky = 0;
    if (sHead < s) { s = sHead; rocky = 1; }
    if (sIslet < s) { s = sIslet; rocky = 2; }
    return [s + (K.fbm(x / 150, y / 150, 3) - 0.5) * 40, rocky];
  }
  // depth in fathoms at mean tide, for a water point s px from the shore
  function depthOf(x, y, s, rocky) {
    const tx = x / T, ty = y / T, st = Math.max(0, s) / T;
    const nz = K.noise(x / 70, y / 70) - 0.5, nz2 = K.noise(x / 23 + 40, y / 23) - 0.5;
    const steep = rocky ? 0.9 : lerp(0.3, 1.5, sm(42, 50, tx));
    const inshore = 0.1 + st * steep;
    const lag = 2.3 + nz * 1.0, dr = ty - reefY(tx), on = reefOn(tx);
    // without a reef the lagoon floor runs out and drops away past where the reef would be; the east has no lagoon
    const lagCap = lag + Math.max(0, dr + 1) * 6 + sm(44, 52, tx) * 40;
    const base = Math.min(inshore, lagCap);
    let reef;
    if (dr < -1.6) reef = base;
    else if (dr < -0.5) reef = lerp(Math.min(inshore, lag), 0.9 + nz2 * 0.4, sm(-1.6, -0.9, dr));
    else if (dr < 0.4) reef = 0.28 + nz2 * 0.36;
    else reef = 0.3 + (dr - 0.4) * 9;
    let d = lerp(base, reef, on);
    if (dr > 0.4) d = Math.max(d, lerp(d, 0.3 + (dr - 0.4) * 9, on));
    // the sand flat: nearly dry in the middle, with a few deeper pits that stay as tide pools
    const e = flatE(tx, ty);
    if (e < 1.3) { let f = 0.06 + 0.5 * sm(0.55, 1.25, e) + nz2 * 0.12; if (K.noise(x / 11 + 9, y / 11) > 0.74) f += 0.22; d = Math.min(d, f); }
    return Math.max(0.04, Math.min(70, d + Math.max(0, d - 12) * nz * 0.3));
  }
  // depth in fathoms -> the Water renderer's band value (16 / 32 / 54 split shallows, shallow, mid and deep water)
  const band = (d) => (d <= 0.6 ? 6 + (d / 0.6) * 8 : d <= 2.4 ? 14 + ((d - 0.6) / 1.8) * 16 : d <= 8 ? 30 + ((d - 2.4) / 5.6) * 22 : 52 + Math.min(70, (d - 8) * 1.6));

  // ---------------------------------------------------------------- building
  let N_S = null, N_D = null, N_R = null;          // node grids: shore distance, depth, rocky shore
  let G_D = null, G_B = null, G_H = null;          // gameplay grid: depth, bottom, hazard (per tile)
  let PX = null;                                   // the Water map's arrays
  const crest = [];                                // points along the reef crest, for the surf
  const flora = [];                                // what grows beneath the surface, seen through it
  function build() {
    if (SRWorld.built) return;
    const t0 = performance.now();
    // node grid
    N_S = new Float32Array(NW * NH); N_D = new Float32Array(NW * NH); N_R = new Uint8Array(NW * NH);
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) {
      const x = i * C, y = j * C, k = j * NW + i, [s, r] = shore(x, y);
      N_S[k] = s; N_R[k] = r; N_D[k] = s > 0 ? depthOf(x, y, s, r) : -Math.min(20, -s / T);
    }
    // rocks: on the reef crest, off the headland's tip, round the islet, and two alone in the lagoon
    const rng = K.rng(4242), rocks = [];
    const addRock = (tx, ty, r) => rocks.push({ x: tx * T, y: ty * T, r, seed: rocks.length * 7 + 3 });
    for (const tx of [4.5, 9.5, 14, 20.5, 26.5, 31, 40.5, 44]) addRock(tx + (rng() - 0.5), reefY(tx) + (rng() - 0.3) * 0.5, 6 + rng() * 5);
    for (const a of [0.35, 0.75, 1.05, 1.35]) addRock(HEAD.x + Math.cos(a) * (HEAD.rx + 0.6), HEAD.y + Math.sin(a) * (HEAD.ry + 0.6), 5 + rng() * 5);
    for (const a of [0.4, 2.2, 3.9]) addRock(ISLET.x + Math.cos(a) * (ISLET.r + 0.9), ISLET.y + Math.sin(a) * (ISLET.r + 0.9), 5 + rng() * 4);
    addRock(24, 21.5, 7); addRock(42, 19, 8);
    SRWorld.rocks = rocks;
    // the pier: a stem from the beach and a T at its end
    const dx = 17 * T, dTop = Math.round(coastY(17) * T - 24), dEnd = 15 * T;
    SRWorld.dock = { x: dx, stem: [dx - 14, dTop, dx + 14, dEnd - 22], tee: [dx - 56, dEnd - 22, dx + 56, dEnd + 6], deckH: 5 };
    SRWorld.spawn = { x: dx + 56 + 15, y: dEnd - 4, h: Math.PI / 2 + 0.12 };
    // the Water map, pixel by pixel (Uint8 only)
    const N = W * H, terr = new Uint8Array(N), waterDist = new Uint8Array(N), landDist = new Uint8Array(N), oceanMask = new Uint8Array(N), nearOcean = new Uint8Array(N);
    for (let y = 0; y < H; y++) {
      const fy = y / C, j = Math.min(NH - 2, fy | 0), v = fy - j, row = y * W;
      for (let x = 0; x < W; x++) {
        const fx = x / C, i = Math.min(NW - 2, fx | 0), u = fx - i, k = j * NW + i;
        let s = (N_S[k] * (1 - u) + N_S[k + 1] * u) * (1 - v) + (N_S[k + NW] * (1 - u) + N_S[k + NW + 1] * u) * v;
        if (s > -6 && s < 6) s += (K.noise(x / 5, y / 5) - 0.5) * 3;
        const p = row + x;
        if (s <= 0) {
          terr[p] = 1; landDist[p] = Math.min(255, 1 - s) | 0;
          if (-s < 10 && !N_R[k]) nearOcean[p] = 1;
        } else {
          oceanMask[p] = 1;
          const d = (N_D[k] * (1 - u) + N_D[k + 1] * u) * (1 - v) + (N_D[k + NW] * (1 - u) + N_D[k + NW + 1] * u) * v;
          waterDist[p] = Math.max(1, Math.min(255, band(d), s * 1.6 + 1)) | 0;
        }
      }
    }
    // rocks carve little islands into the map, so the water foams round them on its own
    for (const R of rocks) {
      const rx = R.r * 0.85, ry = R.r * 0.55, pad = 10;
      for (let y = Math.floor(R.y - ry - pad); y <= R.y + ry + pad; y++) for (let x = Math.floor(R.x - rx - pad); x <= R.x + rx + pad; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const p = y * W + x, e = Math.hypot((x - R.x) / rx, (y - R.y) / ry), rs = (e - 1) * ry + (K.noise(x / 3, y / 3) - 0.5) * 1.5;
        if (rs <= 0) { terr[p] = 1; oceanMask[p] = 0; landDist[p] = Math.min(255, 1 - rs) | 0; nearOcean[p] = 1; }
        else if (!terr[p]) waterDist[p] = Math.max(1, Math.min(waterDist[p], rs * 1.6 + 1)) | 0;
      }
    }
    PX = { terr, landDist };
    SRWorld.water = { W, H, terr, waterDist, landDist, oceanMask, nearOcean, sea: true };
    // the gameplay grid
    G_D = new Float32Array(TW * TH); G_B = new Uint8Array(TW * TH); G_H = new Uint8Array(TW * TH);
    for (let ty = 0; ty < TH; ty++) for (let tx = 0; tx < TW; tx++) {
      const g = ty * TW + tx, cx = tx * T + 16, cy = ty * T + 16, d = depthAt(cx, cy), [s, rocky] = shore(cx, cy);
      G_D[g] = d;
      let b, hz = HZ_NONE;
      const dr = ty + 0.5 - reefY(tx + 0.5), on = reefOn(tx + 0.5), e = flatE(tx + 0.5, ty + 0.5);
      if (s <= 0) b = B_LAND;
      else if (rocky && s < 1.5 * T) b = B_ROCK;
      else if (on > 0.5 && dr > -1.2 && dr < 0.6) b = B_REEF;
      else if (d > 12) b = B_DEEP;
      else if (e < 1.05) b = B_SAND;
      else b = K.noise(cx / 140 + 5, cy / 140) > 0.58 && d < 4 ? B_GRASS : B_SAND;
      if (b === B_REEF && d < 0.7) hz = HZ_REEF; else if (b !== B_LAND && d < 0.5) hz = HZ_SHOAL;
      for (const R of rocks) if (Math.abs(R.x - cx) < 24 && Math.abs(R.y - cy) < 24) hz = HZ_ROCK;
      G_B[g] = b; G_H[g] = hz;
    }
    // the reef crest, for its breaking surf
    for (let x = 4; x < W; x += 7) { const tx = x / T, on = reefOn(tx); if (on < 0.45) continue; crest.push({ x, y: reefY(tx) * T + (K.noise(x / 40, 3) - 0.5) * 10, on, ph: K.hash2(x, 1, 9) }); }
    plantFlora(rng);
    SRWorld.built = true;
    SRWorld.buildMs = Math.round(performance.now() - t0);
  }
  // coral, sponges and brain coral on the back reef and round the lagoon's rocks; seagrass on the flat's fringe and in
  // the grassy patches; dark heads of rock just under the surface along the crest
  function plantFlora(rng) {
    const A = window.Level && Level.assets ? Level.assets() : null, img = A ? A.img : {};
    const coral = ["f_coralmix", "f_sponges", "f_brain", "f_sponge", "f_coralmix"], grass = ["f_seagrass", "f_grass1"];
    const have = [];
    const free = (x, y, r) => !have.some(([hx, hy]) => Math.abs(hx - x) < r && Math.abs(hy - y) < r * 0.8);
    for (let k = 0; k < 2600 && flora.length < 105; k++) {
      const x = 16 + rng() * (W - 32), y = 16 + rng() * (H - 32), d = depthAt(x, y), b = bottomAt(x, y);
      if (d <= 0.45 || d > 3.2 || isLand(x, y)) continue;
      let names = null;
      if (b === B_REEF || (d > 0.8 && d < 2.6 && K.noise(x / 90, y / 90 + 7) > 0.62)) names = coral;
      else if (b === B_GRASS || (b === B_SAND && flatE(x / T, y / T) > 0.9 && flatE(x / T, y / T) < 1.4)) names = grass;
      if (!names || !free(x, y, 26)) continue;
      const name = names[(rng() * names.length) | 0], im = img[name]; if (!im) continue;
      const sway = names === grass && window.Props && Props.bendFrames ? art("fb" + name, () => Props.bendFrames(im, 2, 7)) : null;
      flora.push({ x, y, img: im, sway, ph: rng() * 6, flip: rng() < 0.5 }); have.push([x, y]);
    }
    // the dark rock heads under the crest: the reef's danger, read through the water
    for (const c of crest) if (K.hash2(c.x, 7, 3) > 0.72) flora.push({ x: c.x + (rng() - 0.5) * 10, y: c.y + (rng() - 0.2) * 14, img: art("head" + (c.x % 4), () => rockHead(c.x % 4)), ph: 0 });
    flora.sort((a, b) => a.y - b.y);
  }
  const cache = {};
  const art = (key, fn) => cache[key] || (cache[key] = fn());
  function rockHead(seed) {
    const w = 18, h = 12, [c, x] = K.canvas(w, h), im = x.createImageData(w, h), d = new Uint32Array(im.data.buffer), OB = PAL.packed.obsidian, FE = PAL.packed.fern;
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      const dx = (xx + 0.5 - w / 2) / (w / 2), dy = (yy + 0.5 - h / 2) / (h / 2), r = Math.hypot(dx, dy) + (K.noise(xx / 3 + seed * 5, yy / 3) - 0.5) * 0.5;
      if (r > 1) continue;
      let col = dy < -0.3 ? OB[5] : dx + dy > 0.5 ? OB[3] : OB[4];
      if (K.hash2(xx + seed * 31, yy, 5) > 0.7) col = K.hash2(xx, yy + seed, 6) > 0.5 ? FE[3] : FE[4];
      if (r > 0.82 && PAL.bayer(xx, yy) > 0) continue;
      d[yy * w + xx] = col;
    }
    x.putImageData(im, 0, 0); return c;
  }

  // ---------------------------------------------------------------- queries
  function nodeAt(arr, x, y) {
    const fx = Math.max(0, Math.min(NW - 1.001, x / C)), fy = Math.max(0, Math.min(NH - 1.001, y / C)), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = j * NW + i;
    return (arr[k] * (1 - u) + arr[k + 1] * u) * (1 - v) + (arr[k + NW] * (1 - u) + arr[k + NW + 1] * u) * v;
  }
  function depthAt(x, y) { return N_D ? nodeAt(N_D, x, y) : 10; }
  const tideOffset = () => { const E = window.SR && SR.env; return E ? (E.tide.h - 0.5) * TIDE_RANGE : 0; };
  function isLand(x, y) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return false; return PX.terr[y * W + x] === 1; }
  const gi = (x, y) => Math.max(0, Math.min(TH - 1, (y / T) | 0)) * TW + Math.max(0, Math.min(TW - 1, (x / T) | 0));
  function bottomAt(x, y) { return G_B ? G_B[gi(x, y)] : B_DEEP; }
  function inRect(x, y, r, pad) { return x >= r[0] - pad && x <= r[2] + pad && y >= r[1] - pad && y <= r[3] + pad; }
  function onDock(x, y, pad) { const D = SRWorld.dock; return !!D && (inRect(x, y, D.stem, pad || 0) || inRect(x, y, D.tee, pad || 0)); }
  function rockAt(x, y, pad) { for (const R of SRWorld.rocks) { const dx = x - R.x, dy = (y - R.y) * 1.35, rr = R.r + (pad || 0); if (dx * dx + dy * dy < rr * rr) return R; } return null; }
  // 0 free; 1 land; 2 rock; 3 too shallow for this draft (fathoms) at the present tide; 4 the pier; 5 the map's edge
  function blocked(x, y, draft) {
    if (x < 4 || y < 4 || x >= W - 4 || y >= H - 4) return 5;
    if (isLand(x, y)) return 1;
    if (onDock(x, y, 1)) return 4;
    if (rockAt(x, y, 0)) return 2;
    if (draft !== undefined && depthAt(x, y) + tideOffset() < draft) return 3;
    return 0;
  }
  // which way is open water from here (unit vector toward deeper water / away from the obstacle)
  function normalAt(x, y) {
    const R = rockAt(x, y, 6); if (R) { const dx = x - R.x, dy = (y - R.y) * 1.35, l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l }; }
    const D = SRWorld.dock;
    if (D && onDock(x, y, 8)) { const r = inRect(x, y, D.tee, 8) ? D.tee : D.stem, cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2, hx = (x - cx) / ((r[2] - r[0]) / 2), hy = (y - cy) / ((r[3] - r[1]) / 2); return Math.abs(hx) > Math.abs(hy) ? { x: Math.sign(hx) || 1, y: 0 } : { x: 0, y: Math.sign(hy) || 1 }; }
    const e = 6, a = (px, py) => (isLand(px, py) ? -2 : depthAt(px, py));
    let gx = a(x + e, y) - a(x - e, y), gy = a(x, y + e) - a(x, y - e);
    if (x < 8) gx += 1; if (x > W - 8) gx -= 1; if (y < 8) gy += 1; if (y > H - 8) gy -= 1;
    const l = Math.hypot(gx, gy); return l > 1e-6 ? { x: gx / l, y: gy / l } : { x: 0, y: 1 };
  }
  // how loud the surf is here (0..1): breakers on the reef crest and the wash on the beach and the rocks
  let surfT = -1, surfV = 0;
  function surfAt(x, y) {
    if (SR.time < surfT) return surfV; surfT = SR.time + 0.3;
    let s = 0;
    for (const c of crest) { const d = Math.hypot(c.x - x, c.y - y); if (d < 380) s += (1 - d / 380) * 0.05 * c.on; }
    const dc = Math.abs(y / T - coastY(x / T)) * T; s += Math.max(0, 1 - dc / 300) * 0.6;
    for (const R of SRWorld.rocks) { const d = Math.hypot(R.x - x, R.y - y); if (d < 160) s += (1 - d / 160) * 0.25; }
    return (surfV = Math.min(1, s));
  }

  // ---------------------------------------------------------------- the land (painted once per 256px chunk, when first seen)
  const CH = 256, CX = W / CH, CY = Math.ceil(H / CH);
  const ground = new Array(CX * CY).fill(undefined);
  const mixc = (a, b, f) => PAL.pk([((a & 255) + ((b & 255) - (a & 255)) * f) | 0, (((a >>> 8) & 255) + (((b >>> 8) & 255) - ((a >>> 8) & 255)) * f) | 0, (((a >>> 16) & 255) + (((b >>> 16) & 255) - ((a >>> 16) & 255)) * f) | 0]);
  const patchIdx = (x, y, salt) => {     // the island's own patch variation, so the 32px textures never visibly repeat
    const pcx = Math.floor((x + K.noise(x / 26, y / 26) * 30) / 72), pcy = Math.floor((y + K.noise(x / 26 + 70, y / 26) * 30) / 72);
    let u = (x + ((K.hash2(pcx, pcy, salt) * 32) | 0)) & 31; if (K.hash2(pcx, pcy, salt + 17) > 0.5) u = 31 - u;
    return u | (((y + ((K.hash2(pcx, pcy, salt + 9) * 32) | 0)) & 31) << 5);
  };
  function paintGround(ci) {
    const cx0 = (ci % CX) * CH, cy0 = ((ci / CX) | 0) * CH, terr = PX.terr, ld = PX.landDist;
    let any = false;
    for (let y = cy0; y < Math.min(H, cy0 + CH) && !any; y += 2) for (let x = cx0; x < cx0 + CH; x += 2) if (terr[y * W + x]) { any = true; break; }
    if (!any) return (ground[ci] = null);
    const A = Level.assets(), sandT = A.px.tex_sand.data, grassT = A.px.tex_grass.data, rockT = A.px.tex_rock.data;
    const SA = PAL.packed.sand, OB = PAL.packed.obsidian, GR = PAL.packed.grass, EDGE = PAL.pk([22, 84, 40]), EDGE2 = PAL.pk([36, 112, 46]);
    const [c, g] = K.canvas(CH, CH), im = g.createImageData(CH, CH), out = new Uint32Array(im.data.buffer);
    for (let y = cy0; y < Math.min(H, cy0 + CH); y++) for (let x = cx0; x < cx0 + CH; x++) {
      const p = y * W + x; if (!terr[p]) continue;
      const l = ld[p], k = Math.min(NW * NH - 1, Math.round(y / C) * NW + Math.round(x / C)), rocky = N_R[k] || rockAt(x, y, 4);
      let col;
      if (rocky) {
        // lava rock: the island's obsidian, a dark rim where the sea meets it and a lit north edge
        const edge = l + (K.noise(x / 9, y / 9) - 0.5) * 6;
        if (edge < 7 || N_R[k] === 2 || rockAt(x, y, 4)) {
          col = mixc(rockT[patchIdx(x, y, 5)], OB[1], 0.3);
          if (l < 2) col = OB[1]; else if (!terr[Math.max(0, p - W * 2)] && l < 5) col = OB[5];
        } else col = grassT[patchIdx(x, y, 3)];
      } else {
        const sandW = 30 + (K.noise(x / 40, y / 40) - 0.5) * 22;
        if (l < sandW) {
          col = sandT[patchIdx(x, y, 1)];
          if (l < 4) col = mixc(col, SA[0], 0.55); else if (l < 7 && PAL.bayer(x, y) > -0.1) col = mixc(col, SA[0], 0.3);
        } else if (l < sandW + 1.5) col = EDGE;
        else if (l < sandW + 3 && PAL.bayer(x, y) > 0) col = EDGE2;
        else { col = grassT[patchIdx(x, y, 3)]; if (K.fbm(x / 60, y / 60, 2) > 0.62 && PAL.bayer(x, y) > 0.1) col = GR[1]; }
      }
      out[(y - cy0) * CH + (x - cx0)] = col;
    }
    g.putImageData(im, 0, 0);
    // a few tufts on the grass above the beach
    if (window.Props && Props.make) {
      const r = K.rng(ci * 97 + 5);
      for (let n = 0; n < 14; n++) {
        const x = cx0 + 8 + r() * (CH - 16), y = cy0 + 8 + r() * (CH - 16), p = (y | 0) * W + (x | 0);
        if (y >= H || !terr[p] || ld[p] < 44) continue;
        const tfs = art("tuft" + (n % 4), () => Props.make.tuft(n % 4 + 1)), tf = Array.isArray(tfs) ? tfs[2] : tfs; if (!tf) continue; g.drawImage(tf, Math.round(x - cx0 - tf.width / 2), Math.round(y - cy0 - tf.height));
      }
    }
    return (ground[ci] = c);
  }

  // ---------------------------------------------------------------- the tide's sand: what a falling tide uncovers
  // Each 128px chunk that has ground within reach of the lowest tide keeps its depths (Uint8, 1/400 fathom) and is
  // repainted only when the waterline has moved a step (0.01 fathom, about every 10 s of srClock), lazily.
  const TC = 128, TCX = W / TC, TCY = Math.ceil(H / TC), EXPOSE = 0.33;
  const tch = new Array(TCX * TCY).fill(undefined);
  let tideLv = -999;
  const tideLevel = () => Math.round((0.04 - tideOffset()) * 100);      // exposed where depth < level / 100 fathoms
  function tideChunk(ci) {
    let q = tch[ci]; if (q !== undefined) return q;
    const cx0 = (ci % TCX) * TC, cy0 = ((ci / TCX) | 0) * TC, qd = new Uint8Array(TC * TC), kind = new Uint8Array(TC * TC);
    let any = false;
    for (let y = 0; y < TC; y++) for (let x = 0; x < TC; x++) {
      const wx = cx0 + x, wy = cy0 + y; if (wy >= H) { qd[y * TC + x] = 255; continue; }
      if (PX.terr[wy * W + wx]) { qd[y * TC + x] = 255; continue; }
      const d = depthAt(wx, wy);
      if (d < EXPOSE) { qd[y * TC + x] = Math.round(d * 400); kind[y * TC + x] = bottomAt(wx, wy) === B_REEF ? 2 : 1; any = true; } else qd[y * TC + x] = 255;
    }
    q = tch[ci] = any ? { cx0, cy0, qd, kind, cv: null, lv: -999 } : null;
    return q;
  }
  function paintTide(q, lv) {
    if (!q.cv) [q.cv, q.g] = K.canvas(TC, TC);
    q.lv = lv; const g = q.g, im = g.createImageData(TC, TC), out = new Uint32Array(im.data.buffer), th = lv * 4;   // (in qd units)
    const SA = PAL.packed.sand, OB = PAL.packed.obsidian, FO = PAL.packed.foam, WS = PAL.packed.water_shallow, FE = PAL.packed.fern, HI = PAL.packed.hibiscus;
    const t2 = (SR.time * 2) | 0;
    for (let y = 0; y < TC; y++) for (let x = 0; x < TC; x++) {
      const i = y * TC + x, d = q.qd[i]; if (d === 255) continue;
      const wx = q.cx0 + x, wy = q.cy0 + y, m = th - d;      // how far above the water this ground stands
      if (m <= 0) { if (m > -3 && K.hash2(wx, wy, t2 + 7) > 0.55) out[i] = FO[1]; continue; }     // a film of water at the edge
      if (m < 3) { out[i] = (wx + wy) & 1 ? FO[2] : WS[3]; continue; }
      if (q.kind[i] === 2) {
        const h = K.hash2(wx >> 1, wy >> 1, 41);
        out[i] = h > 0.93 ? (h > 0.97 ? HI[3] : PAL.pk(PAL.R.sun[4])) : h > 0.7 ? FE[3] : K.noise(wx / 4, wy / 4) > 0.55 ? OB[4] : OB[3];
        if (m < 7 && PAL.bayer(wx, wy) > 0) out[i] = WS[2];
      } else {
        const rip = ((wx * 0.32 + wy * 0.95 + K.noise(wx / 18, wy / 18) * 5) % 4.5 + 4.5) % 4.5;
        let c = m < 10 ? (PAL.bayer(wx, wy) + 0.5 < 1 - m / 10 ? SA[0] : SA[1]) : SA[1];
        if (rip < 0.9) c = SA[0]; else if (rip < 1.6 && m > 10) c = SA[2];
        if (K.hash2(wx, wy, 13) > 0.996) c = PAL.pk([250, 242, 226]);
        out[i] = c;
      }
    }
    g.putImageData(im, 0, 0);
  }

  // ---------------------------------------------------------------- the pier
  let dockArt = null;
  function makeDock() {
    const D = SRWorld.dock, x0 = D.tee[0] - 4, y0 = D.stem[1] - 8, w = D.tee[2] - D.tee[0] + 8, h = D.tee[3] - D.stem[1] + 16, Hh = D.deckH;
    const [c, g] = K.canvas(w, h), im = g.createImageData(w, h), out = new Uint32Array(im.data.buffer), KO = PAL.packed.koa, BR = PAL.packed.brass, LH = PAL.packed.lauhala;
    const set = (x, y, col) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < w && y < h) out[y * w + x] = col; };
    const rects = [D.stem, D.tee];
    const inDeck = (wx, wy) => rects.some((r) => wx >= r[0] && wx < r[2] && wy >= r[1] && wy < r[3]);
    // the front faces (south edges) and the pilings under them
    for (const r of rects) for (let wx = r[0]; wx < r[2]; wx++) {
      if (inDeck(wx, r[3])) continue;
      for (let k = 0; k < Hh; k++) set(wx - x0, r[3] - Hh + k - y0, k === 0 ? KO[1] : (wx - r[0]) % 18 < 3 ? KO[1] : KO[2]);
    }
    for (const r of rects) for (let wx = r[0] + 1; wx < r[2]; wx += 18) if (!inDeck(wx, r[3])) for (let k = 0; k < 4; k++) { set(wx - x0, r[3] - y0 + k, KO[1]); set(wx + 1 - x0, r[3] - y0 + k, KO[0]); }
    // the deck: planks across the pier's run, raised by its height
    for (let wy = y0; wy < y0 + h; wy++) for (let wx = x0; wx < x0 + w; wx++) {
      if (!inDeck(wx, wy)) continue;
      const tee = wy >= D.tee[1], along = tee ? wx - D.tee[0] : wy - D.stem[1], plank = Math.floor(along / 4), seam = along % 4 === 3;
      let col = seam ? KO[1] : plank % 3 === 0 ? KO[3] : KO[4];
      if (!seam && K.hash2(plank, tee ? wy : wx, 17) > 0.93) col = KO[5];
      if (!seam && K.hash2(plank, (tee ? wy : wx) >> 2, 3) > 0.985) col = KO[2];
      const lx = !inDeck(wx - 1, wy), rx = !inDeck(wx + 1, wy), ty = !inDeck(wx, wy - 1);
      if (lx || ty) col = KO[5]; else if (rx) col = KO[2];
      set(wx - x0, wy - Hh - y0, col);
    }
    // bollards at the T's corners, a coil of rope, and the lantern post at the end
    for (const [bx, by] of [[D.tee[0] + 3, D.tee[1] + 2], [D.tee[2] - 5, D.tee[1] + 2], [D.tee[0] + 3, D.tee[3] - 4], [D.tee[2] - 5, D.tee[3] - 4]]) for (let yy = -4; yy < 1; yy++) for (let xx = 0; xx < 3; xx++) set(bx + xx - x0, by + yy - Hh - y0, yy === -4 ? KO[5] : xx === 0 ? KO[3] : KO[1]);
    const cx = D.tee[0] + 22, cy = D.tee[1] + 12 - Hh;
    for (let yy = -4; yy <= 4; yy++) for (let xx = -6; xx <= 6; xx++) { const r = Math.hypot(xx, yy * 1.4); if (r < 5.6 && r > 1.4) set(cx + xx - x0, cy + yy - y0, ((Math.atan2(yy, xx) * 3 + r * 2.2) | 0) % 2 ? LH[3] : LH[1]); }
    const lx = D.x + 44, ly = D.tee[3] - 6 - Hh;
    for (let k = 0; k < 14; k++) set(lx - x0, ly - k - y0, k > 11 ? BR[4] : KO[2]);
    for (let yy = 0; yy < 4; yy++) for (let xx = -1; xx <= 1; xx++) set(lx + xx - x0, ly - 18 + yy - y0, yy === 0 || yy === 3 ? BR[3] : xx === 0 ? PAL.pk(PAL.R.fire[3]) : BR[5]);
    g.putImageData(im, 0, 0);
    dockArt = { c, x0, y0, lantern: { x: lx, y: ly - 16 } };
    return dockArt;
  }

  // ---------------------------------------------------------------- drawing: the world layer
  let UC = null, ux = null, uw = 0, uh = 0;
  function underLayer(w, h) { if (!UC || uw !== w || uh !== h) { [UC, ux] = K.canvas(w, h); uw = w; uh = h; } ux.globalCompositeOperation = "source-over"; ux.globalAlpha = 1; ux.clearRect(0, 0, w, h); return ux; }
  function drawWorld(g, S) {
    build();
    const ox = S.cam.ix, oy = S.cam.iy, VW = S.VW + 1, VH = S.VH + 1, t = S.time;
    // land
    for (let cy = Math.max(0, Math.floor(oy / CH)); cy <= Math.min(CY - 1, Math.floor((oy + VH) / CH)); cy++)
      for (let cx = Math.max(0, Math.floor(ox / CH)); cx <= Math.min(CX - 1, Math.floor((ox + VW) / CH)); cx++) {
        const ci = cy * CX + cx; let cv = ground[ci]; if (cv === undefined) cv = paintGround(ci);
        if (cv) g.drawImage(cv, cx * CH - ox, cy * CH - oy);
      }
    // the sea
    if (window.Water && Water.render) Water.render(g, ox, oy, VW, VH, t, SRWorld.water);
    // what lies beneath, seen through it: tinted by the depth of water over it and wavering with the refraction
    const u2 = underLayer(VW, VH); let anyU = false;
    for (const f of flora) {
      if (f.x < ox - 40 || f.x > ox + VW + 40 || f.y < oy - 40 || f.y > oy + VH + 50) continue;
      const im = f.sway ? f.sway.frames[Math.max(0, Math.min(f.sway.frames.length - 1, Math.round((Math.sin(t * 1.3 + f.ph) * 0.5 + 0.5) * (f.sway.frames.length - 1))))] : f.img, w = im.width, h = im.height;
      if (f.flip) { u2.save(); u2.translate(Math.round(f.x - ox), 0); u2.scale(-1, 1); u2.drawImage(im, Math.round(-w / 2), Math.round(f.y - h + 2 - oy)); u2.restore(); }
      else u2.drawImage(im, Math.round(f.x - w / 2 - ox), Math.round(f.y - h + 2 - oy));
      anyU = true;
    }
    if (anyU) {
      u2.globalCompositeOperation = "source-atop"; u2.fillStyle = "rgba(18,96,140,0.5)"; u2.fillRect(0, 0, VW, VH); u2.globalCompositeOperation = "source-over";
      for (let y = 0; y < VH; y += 3) { const dx = Math.round(Math.sin(t * 1.7 + (oy + y) * 0.16) * 0.9 + Math.sin(t * 0.9 + (oy + y) * 0.05) * 0.4); g.drawImage(UC, 0, y, VW, 3, dx, y, VW, 3); }
    }
    // the tide's sand
    const lv = tideLevel(); if (lv !== tideLv) tideLv = lv;
    let repaints = 0;
    if (lv > 0) for (let cy = Math.max(0, Math.floor(oy / TC)); cy <= Math.min(TCY - 1, Math.floor((oy + VH) / TC)); cy++)
      for (let cx = Math.max(0, Math.floor(ox / TC)); cx <= Math.min(TCX - 1, Math.floor((ox + VW) / TC)); cx++) {
        const q = tideChunk(cy * TCX + cx); if (!q) continue;
        if (q.lv !== lv && (repaints++ < 3 || !q.cv)) paintTide(q, lv);
        if (q.cv) g.drawImage(q.cv, q.cx0 - ox, q.cy0 - oy);
      }
    drawCatsPaws(g, S, ox, oy, VW, VH, t);
    drawSurf(g, ox, oy, VW, VH, t);
  }
  // cat's paws: gusts darken and ruffle the water in patches running downwind (the wind you can read on the sea)
  function drawCatsPaws(g, S, ox, oy, VW, VH, t) {
    const w = S.env && S.env.wind; if (!w || w.gust < 0.08 || K.perf.level > 1) return;     // (the first thing to go on a slow device)
    const k = Math.min(1, (w.gust - 0.08) / 0.3), sx = Math.cos(w.dir) * t * 70, sy = Math.sin(w.dir) * t * 70;
    // ripple ticks lie across the wind: short dashes perpendicular to where it blows
    const px = -Math.sin(w.dir), py = Math.cos(w.dir), thr = 0.76 - k * 0.1, cell = 8, f3 = (t * 4) | 0;
    g.fillStyle = PAL.css(PAL.R.water[1]);
    for (let gy = Math.floor(oy / cell); gy <= (oy + VH) / cell; gy++) for (let gx = Math.floor(ox / cell); gx <= (ox + VW) / cell; gx++) {
      const wx = gx * cell, wy = gy * cell, n = K.noise((wx - sx) / 110, (wy - sy) / 110);
      if (n < thr) continue;
      const h = K.hash2(gx, gy, f3); if (h > (n - thr) * 7) continue;
      if (isLand(wx, wy) || depthAt(wx, wy) < 1.2) continue;
      const x0 = wx + ((h * 997) | 0) % cell, y0 = wy + ((h * 6007) | 0) % cell;
      for (let q = -1; q <= 1; q++) g.fillRect(Math.round(x0 + px * q) - ox, Math.round(y0 + py * q) - oy, 1, 1);
    }
  }
  // the reef crest: swells stand up and break white along it, then run off in lace toward the lagoon
  function drawSurf(g, ox, oy, VW, VH, t) {
    const FO = PAL.R.foam, sw = window.SR && SR.clock ? SRTime.swell(SR.clock.t, SR.seed) : { h: 0.5, period: 9 };
    const per = Math.max(5, sw.period * 0.8);
    for (const c of crest) {
      if (c.x < ox - 20 || c.x > ox + VW + 20 || c.y < oy - 30 || c.y > oy + VH + 30) continue;
      const ph = ((t / per + c.ph * 0.35 + c.x * 0.0017) % 1 + 1) % 1;
      if (ph > 0.55) continue;
      const u = ph / 0.55, back = u * 16, len = Math.round(6 + (1 - u) * 4 * c.on + sw.h * 3);
      const y = Math.round(c.y + 8 - back - oy), x = Math.round(c.x - ox);
      const col = u < 0.25 ? FO[4] : u < 0.6 ? FO[2] : FO[1];
      g.fillStyle = PAL.css(col);
      for (let k = 0; k < len; k++) { if (u > 0.45 && (k + ((t * 8) | 0)) % 3 === 0) continue; g.fillRect(x + k - (len >> 1), y + Math.round(Math.sin((c.x + k) * 0.5) * 0.8), 1, 1); }
      if (u < 0.3) { g.fillStyle = PAL.css(FO[3]); for (let k = 0; k < len; k += 2) g.fillRect(x + k - (len >> 1), y - 1, 1, 1); }
    }
  }
  function drawRock(g, R, ox, oy, t) {
    if (!R.img) R.img = window.Props && Props.make ? Props.make.boulder(Math.round(R.r * 2 + 4), Math.round(R.r * 1.5 + 4), R.seed, false) : null;
    if (!R.img) return;
    const x = Math.round(R.x - R.img.width / 2 - ox), y = Math.round(R.y + R.r * 0.45 - R.img.height - oy);
    if (x > SR.VW + 4 || y > SR.VH + 4 || x + R.img.width < -4 || y + R.img.height < -4) return;
    g.drawImage(R.img, x, y);
    // the wash lapping round its foot
    const FO = PAL.R.foam;
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + t * 0.7 + R.seed, rr = R.r * 0.9 + 2 + Math.sin(t * 2 + k * 1.7) * 1.5; g.fillStyle = PAL.css(FO[k & 1 ? 2 : 4]); g.fillRect(Math.round(R.x + Math.cos(a) * rr - ox), Math.round(R.y + Math.sin(a) * rr * 0.55 - oy), 2, 1); }
  }
  function boatY() { return window.SR && SR.boat ? SR.boat.y : 1e9; }
  function drawProps(g, S) {
    const ox = S.cam.ix, oy = S.cam.iy, t = S.time, by = boatY();
    const D = SRWorld.dock, A = dockArt || makeDock();
    g.drawImage(A.c, A.x0 - ox, A.y0 - oy);
    // foam round the pilings under the T's front face
    g.fillStyle = PAL.css(PAL.R.foam[3]);
    for (const r of [D.stem, D.tee]) for (let wx = r[0] + 1; wx < r[2]; wx += 18) if (((t * 2 + wx * 0.1) | 0) % 3) g.fillRect(wx - 1 - ox + (((t * 3) | 0) % 2), r[3] + 3 - oy, 3, 1);
    for (const R of SRWorld.rocks) if (R.y < by) drawRock(g, R, ox, oy, t);
  }
  function drawFront(g, S) {
    const ox = S.cam.ix, oy = S.cam.iy, t = S.time, by = boatY();
    for (const R of SRWorld.rocks) if (R.y >= by) drawRock(g, R, ox, oy, t);
  }

  // ---------------------------------------------------------------- light: day and night, cloud, lanterns (one low-res multiply pass)
  // A 2px-cell map, aligned to the world's 2px grid so its dithering holds still as the camera moves, is filled with the
  // sky's colour (white at noon, gold at the low sun, moonlit blue at night), darkened under drifting cloud, and lit warm
  // round each lantern; then multiplied over everything below the HUD. Every gradient in it is ordered dithering.
  let LC = null, lg = null, lim = null, lout = null, lw = 0, lh = 0, CG = null, LSH = null, LST = null, lightFrame = 0, lastLX = null, lastLY = null;
  const LUT = new Uint32Array(10);
  const NIGHT = [58, 80, 136], GOLD = [255, 214, 168], LAMP = [255, 206, 128];
  function weatherAt(S) {
    const t = S.clock.t, wet = S.env.season.wet;
    const cloud = Math.max(0, Math.min(1, 0.2 + 0.45 * wet + (SRTime.noise(t / 520, S.seed + 91) - 0.5) * 0.9));
    SRWorld.weather.cloud = cloud;
    return SRWorld.weather;
  }
  function drawLight(g, S) {
    const E = S.env; if (!E) return;
    const Wx = weatherAt(S), L = E.light, warm = E.warmth, day = sm(0.15, 0.7, L);
    let base = [0, 1, 2].map((i) => lerp(NIGHT[i] + 40 * (L - 0.12), 255, day));
    base = base.map((v, i) => lerp(v, v * GOLD[i] / 255, warm * 0.85 * sm(0.18, 0.55, L)));
    const shadowK = K.perf.level > 1 ? 0 : day * sm(0.25, 0.6, Wx.cloud);
    // the lanterns (anything that put itself in SRWorld.lights this frame), plus the pier's own
    const lights = SRWorld.lights.slice();
    if (dockArt) lights.push({ x: dockArt.lantern.x, y: dockArt.lantern.y + 10, r: 64, k: 1, flame: { x: dockArt.lantern.x, y: dockArt.lantern.y } });
    const nightK = 1 - sm(0.3, 0.75, L);
    const white = base[0] > 252 && base[1] > 252 && base[2] > 252;
    if (white && shadowK < 0.02) { flames(g, S, lights, nightK); SRWorld.lights.length = 0; return; }
    const ox = S.cam.ix, oy = S.cam.iy, x0 = ox & ~1, y0 = oy & ~1, cw = ((S.VW + 4) >> 1) + 1, chh = ((S.VH + 4) >> 1) + 1;
    if (!LC || lw !== cw || lh !== chh) { [LC, lg] = K.canvas(cw, chh); lim = lg.createImageData(cw, chh); lout = new Uint32Array(lim.data.buffer); lw = cw; lh = chh; lastLX = null; }
    // a slower machine rebuilds the map every other frame (it is world-aligned: in between, the last one is drawn at
    // the new camera offset)
    lightFrame++;
    const reuse = K.perf.level >= 1 && (lightFrame & 1) && lastLX !== null && Math.abs(x0 - lastLX) <= 4 && Math.abs(y0 - lastLY) <= 4;
    // cloud shadows: fbm on a coarse 8px world grid (rotated, so the noise lattice never shows), sliding with the wind
    const w = E.wind, sx = Math.cos(w.dir) * S.clock.t * 9, sy = Math.sin(w.dir) * S.clock.t * 9, thr = 0.66 - 0.2 * Wx.cloud;
    const gx0 = (x0 >> 3) - 1, gy0 = (y0 >> 3) - 1, gw = (cw >> 2) + 4, gh = (chh >> 2) + 4;
    if (shadowK > 0.02 && !reuse) {
      if (!CG || CG.length < gw * gh) CG = new Float32Array(gw * gh);
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const X = (gx0 + i) * 8 - sx, Y = (gy0 + j) * 8 - sy; CG[j * gw + i] = K.fbm((X * 0.8 - Y * 0.6) / 300, (X * 0.6 + Y * 0.8) / 300, 2); }
    }
    const cloudAt = (wx, wy) => { const fx = wx / 8 - gx0, fy = wy / 8 - gy0, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, o = j * gw + i; return (CG[o] * (1 - u) + CG[o + 1] * u) * (1 - v) + (CG[o + gw] * (1 - u) + CG[o + gw + 1] * u) * v; };
    // (the lit colours, once a frame: 5 lamp steps over the plain sky and over cloud shade; the loops only index them)
    const shade = base.map((v) => v * 0.84);
    for (let k = 0; k <= 4; k++) for (let sh = 0; sh < 2; sh++) { const b2 = sh ? shade : base; LUT[sh * 5 + k] = PAL.pk([0, 1, 2].map((c2) => Math.round(lerp(b2[c2], LAMP[c2], k / 4)))); }
    const lit = lights.filter((l) => l.k * nightK > 0.02 && l.x + l.r > x0 && l.x - l.r < x0 + cw * 2 && l.y + l.r > y0 && l.y - l.r < y0 + chh * 2);
    if (!reuse) {
      lastLX = x0; lastLY = y0;
      if (!LSH || LSH.length < cw * chh) { LSH = new Uint8Array(cw * chh); LST = new Uint8Array(cw * chh); }
      const pkB = LUT[0], pkS = LUT[5];
      for (let j = 0; j < chh; j++) {
        const wy = y0 + j * 2, row = j * cw;
        for (let i = 0; i < cw; i++) {
          let sh = 0;
          if (shadowK > 0.02) { const wx = x0 + i * 2, d4 = PAL.bayer((wx >> 1) & 3, (wy >> 1) & 3) + 0.5; sh = cloudAt(wx, wy) > thr + (d4 - 0.5) * 0.05 ? 1 : 0; }
          LSH[row + i] = sh; LST[row + i] = 0; lout[row + i] = sh ? pkS : pkB;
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
      g.fillStyle = PAL.css(FI[fl > 0.7 ? 4 : 3]); g.fillRect(x, y, 1, 2);
      if (nightK > 0.3) { g.fillStyle = PAL.css(FI[2]); g.fillRect(x - 1, y + 1, 1, 1); g.fillRect(x + 1, y + 1, 1, 1); if (fl > 0) g.fillRect(x, y - 1, 1, 1); }
    }
  }

  // ---------------------------------------------------------------- API
  Object.assign(SRWorld, {
    build, depthAt, tideOffset, isLand, bottomAt, blocked, normalAt, rockAt, onDock, surfAt,
    // depth under a point with the present tide (fathoms)
    waterDepth: (x, y) => depthAt(x, y) + tideOffset(),
    hazardAt: (x, y) => (G_H ? G_H[gi(x, y)] : HZ_NONE),
    // one gameplay tile: { depth (fathoms at mean tide), bottom, bottomName, hazard }
    tile: (tx, ty) => { if (!G_D || tx < 0 || ty < 0 || tx >= TW || ty >= TH) return null; const g = ty * TW + tx; return { depth: G_D[g], bottom: G_B[g], bottomName: BOTTOM_NAMES[G_B[g]], hazard: G_H[g] }; },
    grid: () => ({ depth: G_D, bottom: G_B, hazard: G_H, TW, TH }),
    reefY: (x) => reefY(x / T) * T, coastY: (x) => coastY(x / T) * T, passX: PASS_X * T, flat: { x: FLAT.x * T, y: FLAT.y * T, rx: FLAT.rx * T, ry: FLAT.ry * T },
    // a light for this frame only: { x, y, r (px), k (0..1 strength), flame: {x, y} (optional: draws the flame) }
    light: (l) => SRWorld.lights.push(l),
  });
  if (window.SR) {
    SR.register("world", { order: 10, init() { build(); }, draw: drawWorld });
    SR.register("worldProps", { order: 30, draw: drawProps });
    SR.register("worldFront", { order: 60, draw: drawFront });
    SR.register("light", { order: 90, draw: drawLight });
  }
})();
