// Zone 3, the Ancient Ruins: its stone, its carvings, its things and its air. js/levels.js hands any level
// with `ruins` set to Ruins3.prepare, which returns the painters the level's ground is baked with:
//
//   floorAt  - temple flagstones (f: dressed blocks in courses, chipped, cracked, sand and moss in the joints,
//              blocks missing at the ragged edges of a court) and polished obsidian glyph tiles (g: carved
//              channels inlaid with sun-gold, or with the brood's glow in the halls); the halls' pools
//   wallAt   - the Great Heiau's masonry (coursed blocks, a niho frieze along every riser, moss runs) and the
//              halls' walls (dark fitted blocks, a ceiling of black above); the pass keeps the island's obsidian
//   voidAt   - the chasm under the pass, the heiau's foundations dropping to the jungle far below
//   decals   - works carved into the cliffs, baked into the rock: temple fronts with stacked kiʻi pilasters,
//              statue niches, petroglyph panels (kiʻi pōhaku), rock-cut stairs, cliff dwellings
//
// And the props (kiʻi statues, a colossal head in the sand, stelae, rubble, pili grass, the cliff village's
// huts, racks and drum), plus the life in the air: ropes of kapa pennants strung cliff to cliff, sand
// trickling off the lips of the cliffs, dust devils on the road, an ʻio circling high over the gorge.
// Everything is drawn from the master palette (the new `ruin` ramp is the ruins' dressed stone), lit from
// the top-left, outlined sel-out, gradients dithered.
(function () {
  const R3 = (window.Ruins3 = {});
  const T = 32, TAU = Math.PI * 2;
  const P8 = (n) => PAL.packed[n], B = (x, y) => PAL.bayer(x, y), H2 = K.hash2;
  const lum = (v) => (v & 255) * 0.3 + ((v >>> 8) & 255) * 0.59 + ((v >>> 16) & 255) * 0.11;
  const shade = (v, f) => (255 << 24) | (Math.min(255, ((v >>> 16) & 255) * f) << 16) | (Math.min(255, ((v >>> 8) & 255) * f) << 8) | Math.min(255, (v & 255) * f);
  const mix = (a, b, f) => { const ar = a & 255, ag = (a >>> 8) & 255, ab = (a >>> 16) & 255; return (255 << 24) | ((ab + (((b >>> 16) & 255) - ab) * f) << 16) | ((ag + (((b >>> 8) & 255) - ag) * f) << 8) | (ar + ((b & 255) - ar) * f); };
  const clampI = (i, a, b) => (i < a ? a : i > b ? b : i);
  const css = (c) => PAL.css(c);

  // a small pixel painter: set pixels, then upload (with a sel-out outline if asked)
  function painter(w, h) {
    const [c, ctx] = K.canvas(w, h), img = ctx.createImageData(w, h), d = new Uint32Array(img.data.buffer);
    const set = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h && col) d[y * w + x] = col; };
    const get = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? d[y * w + x] : 0);
    const done = (outline) => { if (outline) Ruins.selout(d, w, h); ctx.putImageData(img, 0, 0); return c; };
    return { c, ctx, d, w, h, set, get, done };
  }
  R3.painter = painter;

  // ================================================================== the carving language
  // Kū faces (the island's kuFace: brows ending in koru, shell eyes, the figure-eight mouth) cut in stone.
  // Returns a colour for a code from kuFace, in a given stone ramp.
  function carveCol(code, S, lit) {
    const O = P8("obsidian"), KP = P8("kapa");
    switch (code) {
      case 1: return S[Math.min(S.length - 1, 4 + lit)];
      case 2: return S[1];
      case 3: return S[S.length - 1];
      case 4: return O[0];
      case 5: return S[S.length - 1];
      case 6: return KP[1];
      case 7: return O[0];
      case 8: return KP[1];
      case 9: return O[1];
      default: return S[3 + lit];
    }
  }
  // stone dressed into a rounded form: index from a light direction on a cylinder (u -1..1 across)
  const cyl = (u) => (u < -0.55 ? 5 : u < -0.1 ? 4 : u < 0.45 ? 3 : u < 0.8 ? 2 : 1);

  // ================================================================== floors
  // Temple flagstones: big fitted slabs of dressed stone (a jittered grid of seeds, nearest seed per pixel,
  // the cells stretched wide so they lie like paving). Each slab has its own tone and is a little domed by
  // centuries of feet: lit toward its upper-left, falling away to the lower-right, with a bevel at its rim.
  // Grain and pitting, a crack across some, chipped edges; joints filled with sand, grit or moss.
  const SC = 24, SY = 1.45;
  function slab(x, y, salt) {
    const wx = x + K.noise(x / 11, y / 11) * 2.4, wy = (y + K.noise(x / 11 + 30, y / 11) * 2.4) * SY;
    const gx0 = Math.floor(wx / SC), gy0 = Math.floor(wy / SC);
    let d1 = 1e9, d2 = 1e9, id = 0, cx = 0, cy = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const gx = gx0 + i, gy = gy0 + j, sx = (gx + 0.18 + H2(gx, gy, salt + 81) * 0.64) * SC, sy = (gy + 0.18 + H2(gx, gy, salt + 82) * 0.64) * SC;
      const d = Math.hypot(wx - sx, wy - sy);
      if (d < d1) { d2 = d1; d1 = d; id = (gx * 7919 + gy * 104729) >>> 0; cx = sx; cy = sy; } else if (d < d2) d2 = d;
    }
    return { edge: (d2 - d1) * 0.5, id, dx: (wx - cx) / SC, dy: (wy - cy) / SC, cx, cy: cy / SY };
  }
  function flagstone(x, y, S, salt, b) {
    b = b || slab(x, y, salt);
    const { edge, id, dx, dy } = b, tone = H2(id, 3, salt);
    if (edge < 0.9 + H2(id, 7, salt) * 0.5) return -1;                                            // a joint
    let i = 4 + (tone > 0.72 ? 1 : tone < 0.3 ? -1 : 0);
    const dome = -(dx + dy * 0.9); if (dome > 0.4 && B(x, y) + 0.5 < (dome - 0.4) * 2) i++; else if (dome < -0.42 && B(x, y) + 0.5 < (-0.42 - dome) * 2) i--;
    if (edge < 1.8) i += dx + dy < -0.08 ? 1 : dx + dy > 0.15 ? -1 : 0;                          // the worn rim
    const n = K.noise(x / 2.4 + (id & 63), y / 2.4); if (n > 0.78) i++; else if (n < 0.17) i--;
    if (H2(x, y, salt + 11) > 0.986) i--;                                                         // a pit in the stone
    if (H2(id, 9, salt) > 0.74) {                                                                 // a crack across the slab
      const a = H2(id, 10, salt) * Math.PI, ux = Math.cos(a), uy = Math.sin(a), along = dx * ux + dy * uy, perp = (-dx * uy + dy * ux) * SC + Math.sin(along * 9 + id) * 1.1;
      if (Math.abs(perp) < 0.55 && Math.abs(along) < 0.4) i = 1; else if (Math.abs(perp - 1) < 0.5 && Math.abs(along) < 0.38) i = Math.max(1, i - 1);
    }
    const st = K.fbm(x / 64 + salt, y / 64, 2); if (st < 0.38 && B(x, y) + 0.5 < (0.38 - st) * 4.5) i--;
    return S[clampI(i, 1, S.length - 1)];
  }
  // a court's ragged edge: how near each tile is to ground that isn't paved (0 deep inside .. 1 at the edge)
  function edgeField(tm, code) {
    const { tw, th } = tm, f = new Float32Array(tw * th);
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
      if (tm.at(x, y) !== code) { f[y * tw + x] = 1; continue; }
      let d = 9; for (let r = 1; r <= 3 && d === 9; r++) for (let j = -r; j <= r && d === 9; j++) for (let i = -r; i <= r; i++) { const v = tm.at(x + i, y + j); if (v !== code && v !== 1 && v !== 8) { d = r; break; } }
      f[y * tw + x] = d === 1 ? 1 : d === 2 ? 0.3 : 0;
    }
    return (px, py) => { const gx = px / T - 0.5, gy = py / T - 0.5, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, at = (x, y) => f[clampI(y, 0, th - 1) * tw + clampI(x, 0, tw - 1)]; return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy; };
  }

  // Polished obsidian glyph tiles (the temple's inner floors): 32px squares of black glass with a sheen that
  // runs across them, each carved with one of five motifs in a channel inlaid with sun-gold (worn, some of it
  // gone). In the brood's halls the channels have filled with its glow.
  function motif(k, lx, ly) {
    const dx = lx - 15.5, dy = ly - 15.5, ax = Math.abs(dx), ay = Math.abs(dy), r = Math.hypot(dx, dy);
    let d = 9;
    if (k === 0) { d = Math.abs(Math.max(ax, ay) - 10); if (ay > 6 && ay < 10.5 && ax < 9) { const f = ((dx + 9) % 6) / 6; d = Math.min(d, Math.abs((ay - 6) - Math.abs(f - 0.5) * 9)); } }   // a frame with niho teeth inside it
    else if (k === 1) { d = Math.min(Math.abs(ax + ay - 11), Math.abs(ax + ay - 5)); if (r < 1.6) d = 0; }                                             // a lozenge within a lozenge (lei)
    else if (k === 2) { const a = Math.atan2(dy, dx), s = (r / 2.6 - a / TAU) % 1; d = r > 11 || r < 1.5 ? 9 : Math.abs(((s + 1) % 1) - 0.5) * 2.6 - 0.2; }   // a koru spiral
    else if (k === 3) { const a = Math.atan2(dy, dx), arm = Math.abs(Math.cos(a * 2)); d = Math.abs(r - (3 + arm * arm * 8.5)); if (r < 1.5) d = 0; }     // the four-pointed star (hōkū)
    else { for (let c = 0; c < 3; c++) d = Math.min(d, Math.abs(dy + 6 - c * 5 - ax * 0.7)); if (ax > 10) d = 9; }                                    // chevrons, pointing up the hall
    return d < 0.75 ? 1 : d < 1.55 ? 2 : 0;
  }
  function glyphTile(x, y, infest, bright) {
    const O = P8("obsidian"), S = P8("sun"), tx = x >> 5, ty = y >> 5, lx = x & 31, ly = y & 31, id = (tx * 131 + ty * 977) >>> 0;
    if (lx === 0 || ly === 0) return O[0];
    if (lx === 31 || ly === 31) return O[1];
    const chip = H2(tx, ty, 41) > 0.7 ? 1 + ((H2(tx, ty, 42) * 3) | 0) : 0, ex = Math.min(lx - 1, 30 - lx), ey = Math.min(ly - 1, 30 - ly);
    if (ex + ey < chip) return O[0];
    if (lx === 1 || ly === 1) return O[5];
    // the sheen: a soft band of reflected light sliding across the polish (dithered at its edges)
    const sh = ((x * 0.8 + y * 0.45 + H2(tx, ty, 3) * 60) % 110) / 110, band = Math.abs(sh - 0.5);
    let c = band < 0.05 ? O[4] : band < 0.11 ? (B(x, y) > 0 ? O[4] : O[3]) : band < 0.2 && B(x, y) > 0.2 ? O[3] : O[2];
    if (H2(x >> 1, y >> 1, id & 255) > 0.985) c = O[3];
    const carved = ((tx + ty) % 3 === 0 && (tx * 7 + ty) % 2 === 0) || H2(tx, ty, 13) > 0.86;
    const m = carved ? motif(id % 5, lx, ly) : 0;
    if (m === 1) {
      const worn = K.noise(x * 0.25 + id, y * 0.25) > 0.66;
      if (infest) c = K.noise(x * 0.2 + 7, y * 0.2) > 0.4 ? PAL.i("bio_teal", 5 + (H2(x, y, 9) > 0.8 ? 1 : 0)) : PAL.i("bio_teal", 3);
      else c = worn ? O[1] : S[(lx + ly) & 3 ? 3 : 4];
      if (bright) c = S[5];
    } else if (m === 2) c = O[1];
    // a crack running across some tiles
    if (H2(tx, ty, 77) > 0.8) { const a = H2(tx, ty, 78) * Math.PI, d2 = Math.abs((lx - 16) * Math.sin(a) - (ly - 16) * Math.cos(a) + Math.sin((lx + ly) * 0.6) * 1.2); if (d2 < 0.6) c = O[0]; }
    return c;
  }

  // ================================================================== carvings in the cliff (baked decals)
  // Each is painted at its own size and set with its foot on the floor under the face.
  function rockPx(R, x, y) { const OB = P8("obsidian"), v = R.rockTex[(x & 31) | ((y & 31) << 5)]; const l = lum(v); return l < 18 ? 0 : l < 33 ? 1 : l < 41 ? 2 : l < 48 ? 3 : l < 60 ? 4 : 5; }
  // a recessed plane cut back into the rock: darker, with a lit lip at the top-left and a dark one bottom-right
  function recess(P, x0, y0, x1, y1, R, depth) {
    const O = P8("obsidian");
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let i = Math.max(1, rockPx(R, x, y) - (depth || 1));
      if (y === y0 || x === x0) i = 0; else if (y === y0 + 1 || x === x0 + 1) i = 1;
      else if (x === x1) i = 5; else if (y === y1) i = Math.min(i, 2);
      P.set(x, y, O[clampI(i, 0, 6)]);
    }
  }
  // a pilaster of stacked Kū faces in relief, dressed stone
  function totem(P, cx, y0, y1, w, S, seed) {
    const fh = Math.round(w * 1.25);
    for (let y = y0; y <= y1; y++) for (let x = Math.round(cx - w / 2); x < Math.round(cx + w / 2); x++) {
      const u = (x + 0.5 - cx) / (w / 2), k = Math.floor((y - y0) / (fh + 3)), fy = (y - y0) - k * (fh + 3);
      let col;
      if (fy >= fh) col = fy === fh ? S[1] : S[4];                                                   // a carved band between the faces
      else col = carveCol(Props.kuFace(u * 1.05, fy / fh), S, u < -0.3 ? 1 : 0);
      if (Math.abs(u) > 0.9) col = u < 0 ? S[5] : S[1];                                              // the turned edges
      if (K.noise(x * 0.3 + seed, y * 0.3) > 0.78 && fy < fh * 0.3) col = PAL.i("fern", 3 + ((x + y) & 1));   // moss on a brow
      P.set(x, y, col);
    }
  }
  // a band of niho (shark's teeth) along a lintel
  function nihoBand(P, x0, x1, y0, h, S) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x <= x1; x++) {
      const k = Math.floor((x - x0) / 6), f = ((x - x0) % 6) / 6, tooth = (y - y0) < h - Math.abs(f - 0.5) * 2 * h;
      P.set(x, y, y === y0 ? S[5] : y === y0 + h - 1 ? S[1] : tooth ? (k & 1 ? P8("kapa")[1] : S[2]) : S[4]);
    }
  }
  function sunDisc(P, cx, cy, r, S, worn) {
    const U = P8("sun");
    for (let y = Math.floor(cy - r - 4); y <= cy + r + 4; y++) for (let x = Math.floor(cx - r - 4); x <= cx + r + 4; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, rr = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const ray = rr > r + 0.5 && rr < r + 4 && ((a / TAU) * 12 + 12.25) % 1 < 0.42;
      if (rr <= r) { let c = rr > r - 1 ? S[1] : rr > r - 2.2 ? (dx + dy < 0 ? U[4] : U[2]) : rr < r * 0.35 ? U[4] : U[3]; if (worn && K.noise(x * 0.5, y * 0.5) > 0.62) c = S[3]; P.set(x, y, c); }
      else if (ray) P.set(x, y, worn && H2(x, y, 4) > 0.6 ? S[2] : dx + dy < 0 ? U[3] : U[1]);
    }
  }
  // a temple front cut into the rock: two (or four) pilasters of stacked Kū faces, a doorway, a lintel of
  // niho, a sun above; "great" is the gate at the end of the pass, its doors a single carved slab
  function makeFacade(w, h, sub, R) {
    const P = painter(w, h), S = P8("ruin"), O = P8("obsidian"), great = sub === "great";
    recess(P, 3, great ? 2 : 10, w - 4, h - 1, R, 1);
    const pw = great ? 18 : 16, top = great ? 30 : 34;
    const pils = great ? [10 + pw / 2, w * 0.3, w * 0.7, w - 10 - pw / 2] : [9 + pw / 2, w - 9 - pw / 2];
    pils.forEach((cx, i) => totem(P, cx, top, h - 4, pw, S, i * 7));
    const pilasters = window.Friezes ? pils.map((cx, i) => [cx, Friezes.pilaster(pw, h - 4 - top, i * 7 + w)]) : [];
    // the cornice: a dressed beam across the top, niho cut into its face
    nihoBand(P, 5, w - 6, top - 10, 8, S);
    for (let x = 4; x < w - 4; x++) { P.set(x, top - 11, S[5]); P.set(x, top - 2, S[1]); }
    // the doorway (a stepped trapezoid), black inside, a breath of warm light at its sill
    const dw = great ? 70 : Math.min(40, Math.round(w * 0.32)), dh = Math.round(h * (great ? 0.62 : 0.5)), dx0 = Math.round(w / 2 - dw / 2), dy0 = h - dh;
    for (let y = dy0 - 4; y < h; y++) for (let x = dx0 - 5; x < dx0 + dw + 5; x++) {
      const v = (y - dy0) / dh, inset = Math.round((1 - v) * 5), lx = x - dx0;
      if (y < dy0) { if (lx > -5 + (dy0 - y) && lx < dw + 4 - (dy0 - y)) P.set(x, y, y === dy0 - 4 ? S[5] : S[3 + (lx < dw / 2 ? 1 : 0)]); continue; }   // the stepped lintel
      if (lx < inset - 4 || lx > dw - inset + 3) continue;
      if (lx < inset || lx > dw - inset) { P.set(x, y, lx < inset ? (lx === inset - 4 ? S[5] : S[4]) : S[2]); continue; }   // the jambs
      if (great) {
        // the sealed door: one great slab, carved with a Kū face, a seam down the middle
        const u = (lx - dw / 2) / (dw / 2 - inset), vv = (y - dy0 - 6) / (dh - 10);
        let col = vv >= 0 && vv <= 1 && Math.abs(u) < 0.95 ? carveCol(Props.kuFace(u, vv), S, u < -0.3 ? 1 : 0) : S[2];
        if (Math.abs(lx - dw / 2) < 0.6) col = O[0];
        P.set(x, y, col);
      } else {
        const dark = v < 0.82 ? O[0] : B(x, y) + 0.5 < (v - 0.82) * 4 ? P8("fire")[1] : O[0];
        P.set(x, y, v < 0.25 && B(x, y) + 0.5 < (0.25 - v) * 3 ? O[1] : dark);
      }
    }
    // the sun over the door
    sunDisc(P, w / 2, top - (great ? 18 : 22), great ? 11 : 8, S, !great);
    // three worn steps up to the threshold
    for (let k = 0; k < 3; k++) for (let x = dx0 - 8 + k * 3; x < dx0 + dw + 8 - k * 3; x++) { P.set(x, h - 1 - k * 2, S[2]); P.set(x, h - 2 - k * 2, S[5 - (k ? 1 : 0)]); }
    const out = P.done(false), oc = out.getContext("2d");
    for (const [cx, img] of pilasters) oc.drawImage(img, Math.round(cx - pw / 2), top);
    // roots hanging over the cornice
    const rr = K.rng(w * 3 + h);
    for (let k = 0; k < 5; k++) { let x = 6 + rr() * (w - 12), y = top - 12; const len = 10 + rr() * 30; for (let s = 0; s < len; s++) { oc.fillStyle = PAL.css(s % 4 === 0 ? PAL.R.koa[1] : (k % 2 ? PAL.R.koa[2] : PAL.R.fern[2])); oc.fillRect(Math.round(x), Math.round(y), 1, 1); x += Math.sin(s * 0.3 + k) * 0.5; y += 1; } }
    return out;
  }
  // an arched niche, empty but for a plinth (a statue stands in front of it, or did)
  function makeNiche(w, h, R, seed) {
    if (window.Friezes) return Friezes.niche(w, h, seed);
    const P = painter(w, h), S = P8("ruin"), O = P8("obsidian"), nw = 30, nh = 60, x0 = Math.round(w / 2 - nw / 2), y0 = h - nh;
    for (let y = y0 - 4; y < h; y++) for (let x = x0 - 4; x < x0 + nw + 4; x++) {
      const lx = x - x0, ly = y - y0, ar = ly < nw / 2 ? Math.hypot(lx - nw / 2 + 0.5, ly - nw / 2) : (Math.abs(lx - nw / 2 + 0.5) > nw / 2 ? 99 : 0);
      if (ar > nw / 2 + 4) continue;
      if (ar > nw / 2) { P.set(x, y, ar > nw / 2 + 3 ? O[0] : (lx < nw / 2 && ly < nw / 2 + 4) ? S[5] : S[3]); continue; }   // the dressed rim
      const back = ly / nh; let c = O[back < 0.4 ? 1 : 2];
      if (lx < 4) c = O[0];                                                                          // the deep shadow of its left wall
      if (Math.hypot(lx - nw / 2, ly - 16) < 6 && Math.hypot(lx - nw / 2, ly - 16) > 4.6) c = S[2];   // a sun ring cut in its back wall
      P.set(x, y, c);
    }
    // soot above it from the lamps that once burned here, and a lei left at its foot
    for (let y = y0 - 22; y < y0 - 4; y++) for (let x = x0 + 4; x < x0 + nw - 4; x++) if (B(x, y) + 0.5 < (1 - (y0 - 4 - y) / 18) * 0.55 * (1 - Math.abs(x - w / 2) / (nw / 2))) P.set(x, y, O[1]);
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI, lx = w / 2 + Math.cos(a) * 9, ly = h - 3 + Math.sin(a) * 2; P.set(lx, ly, k % 3 === 0 ? P8("sun")[4] : P8("hibiscus")[2]); }
    return P.done(false);
  }
  // a petroglyph panel: pecked figures on a smoothed face of the rock, paler than the stone around them
  function makeRelief(w, h, R, seed) {
    if (window.Friezes) return Friezes.panel(w, h, seed);
    const P = painter(w, h), O = P8("obsidian"), S = P8("ruin"), r = K.rng(seed), pw = w - 8, ph = Math.min(52, h - 30), px0 = 4, py0 = h - ph - 18;
    for (let y = py0; y < py0 + ph; y++) for (let x = px0; x < px0 + pw; x++) {
      const e = Math.min(x - px0, px0 + pw - 1 - x, y - py0, py0 + ph - 1 - y) + K.noise(x * 0.3, y * 0.3) * 4;
      if (e < 1) continue;
      P.set(x, y, O[e < 2.2 ? 5 : clampI(rockPx(R, x, y) + 1, 3, 5)]);
    }
    const peck = (x, y) => { P.set(x, y, S[6]); if (!P.get(x + 1, y + 1) || lum(P.get(x + 1, y + 1)) < lum(S[5])) P.set(x + 1, y + 1, O[2]); };
    const line = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) * 2; for (let k = 0; k <= n; k++) peck(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n)); };
    const ring = (cx, cy, rr) => { for (let a = 0; a < TAU; a += 0.5 / rr) peck(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr)); };
    const cols = Math.max(2, Math.floor(pw / 22));
    for (let k = 0; k < cols; k++) {
      const cx = px0 + 11 + k * (pw - 22) / Math.max(1, cols - 1), cy = py0 + ph / 2 + (r() - 0.5) * 8, kind = (r() * 5) | 0;
      if (kind <= 1) {                // a man (kiʻi kanaka): head, a triangle body, arms up or down, legs bent
        ring(cx, cy - 13, 2); line(cx - 6, cy - 9, cx + 6, cy - 9); line(cx - 6, cy - 9, cx, cy + 2); line(cx + 6, cy - 9, cx, cy + 2);
        const up = kind === 0 ? -1 : 1; line(cx - 6, cy - 9, cx - 10, cy - 9 + up * 6); line(cx + 6, cy - 9, cx + 10, cy - 9 + up * 6);
        line(cx, cy + 2, cx - 5, cy + 8); line(cx - 5, cy + 8, cx - 5, cy + 13); line(cx, cy + 2, cx + 5, cy + 8); line(cx + 5, cy + 8, cx + 5, cy + 13);
      } else if (kind === 2) {        // a turtle (honu)
        for (let a = 0; a < TAU; a += 0.12) peck(Math.round(cx + Math.cos(a) * 7), Math.round(cy + Math.sin(a) * 5));
        line(cx, cy - 5, cx, cy - 9); ring(cx, cy - 10, 1); for (const s of [-1, 1]) { line(cx + s * 6, cy - 3, cx + s * 11, cy - 7); line(cx + s * 5, cy + 4, cx + s * 9, cy + 8); }
        line(cx - 4, cy, cx + 4, cy); line(cx, cy - 4, cx, cy + 4);
      } else if (kind === 3) {        // a canoe under a crab-claw sail
        line(cx - 10, cy + 8, cx + 10, cy + 8); line(cx - 10, cy + 8, cx - 7, cy + 11); line(cx + 10, cy + 8, cx + 7, cy + 11); line(cx - 7, cy + 11, cx + 7, cy + 11);
        line(cx, cy + 8, cx - 2, cy - 12); line(cx - 2, cy - 12, cx + 8, cy - 4); line(cx + 8, cy - 4, cx, cy + 4);
      } else {                        // rings and dots (puka): a birth, a count of days
        ring(cx, cy, 6); ring(cx, cy, 3); peck(cx, cy); for (let d = 0; d < 5; d++) peck(Math.round(cx - 8 + d * 4), Math.round(cy + 11));
      }
    }
    return P.done(false);
  }
  // rock-cut stairs climbing the face to a doorway high up (the way to an old shrine on the cliff)
  function makeCutStair(w, h, R) {
    // each step a slab cut out of the cliff: a lit nosing, the tread, the riser in shadow, and the dark
    // flank of the cut down its right side; a lintelled doorway waits at the top
    const P = painter(w, h), S = P8("ruin"), O = P8("obsidian"), sw = 9, sr = 7, steps = Math.floor((h - 30) / sr);
    for (let k = 0; k < steps; k++) {
      const sx = 6 + k * sw, sy = h - sr - k * sr;
      for (let y = sy; y < h; y++) for (let x = sx; x < sx + sw + 6; x++) {
        if (y >= sy + sr && x < sx + sw) continue;                                 // (the step below shows there)
        const lx = x - sx, ly = y - sy;
        let c;
        if (x >= sx + sw) c = lx < sw + 2 ? O[1] : O[0];                            // the cut's flank
        else if (ly === 0) c = S[6]; else if (ly < 3) c = S[4 + (lx < 2 ? 1 : 0)]; else c = ly < sr - 1 ? (lx < 2 ? S[3] : S[2]) : S[1];
        if (ly > 2 && H2(x, y, 3) > 0.92) c = S[1];
        P.set(x, y, c);
      }
    }
    const dx = 6 + steps * sw, dy = h - sr - steps * sr + sr;
    for (let y = dy - 26; y < dy; y++) for (let x = dx - 2; x < dx + 18; x++) {
      const lx = x - dx, ly = y - (dy - 26);
      P.set(x, y, ly < 3 ? (ly === 0 ? S[6] : S[4]) : lx < 1 ? S[5] : lx > 15 ? S[2] : ly < 6 ? O[1] : O[0]);
    }
    return P.done(false);
  }
  // cliff dwellings: doorways in two tiers, koa beams jutting from the rock, a ladder, a kapa curtain
  function makeDwelling(w, h, R, seed) {
    const P = painter(w, h), S = P8("ruin"), O = P8("obsidian"), KO = P8("koa"), KP = P8("kapa"), r = K.rng(seed);
    const door = (x0, y0, dw, dh, curtain) => {
      for (let y = y0 - 3; y < y0 + dh; y++) for (let x = x0 - 3; x < x0 + dw + 3; x++) {
        const lx = x - x0, ly = y - y0, frame = lx < 0 || lx >= dw || ly < 0;
        if (frame) P.set(x, y, ly === -3 || lx === -3 ? S[5] : lx >= dw ? S[2] : S[4]);
        else if (curtain && ly < dh - 2) P.set(x, y, ((lx >> 1) + (ly >> 2)) % 4 === 0 ? KP[3] : ly < 2 ? KP[1] : (lx & 3) === 0 ? KP[1] : KP[2]);
        else P.set(x, y, ly < 3 ? O[1] : O[0]);
      }
    };
    const tiers = [[h - 26, 3], [h - 66, 2]];
    tiers.forEach(([ty, n], ti) => {
      for (let k = 0; k < n; k++) { const dx = 10 + k * Math.floor((w - 30) / Math.max(1, n - 1 || 1)) + ti * 12; door(dx, ty, 12, 18, r() < 0.35); }
      for (let x = 4; x < w - 4; x++) { P.set(x, ty + 20, S[5]); P.set(x, ty + 21, S[3]); P.set(x, ty + 22, O[1]); }        // the ledge in front of the tier
      for (let k = 0; k < 5; k++) { const bx = 8 + k * Math.floor((w - 16) / 4); for (let x = bx; x < bx + 3; x++) for (let y = ty - 6; y < ty - 3; y++) P.set(x, y, y === ty - 6 ? KO[5] : KO[2]); P.set(bx + 3, ty - 4, O[0]); }   // beam ends (vigas)
    });
    // a ladder of koa poles from the floor up to the first tier
    const lx0 = w - 22;
    for (let y = h - 30; y < h; y++) { P.set(lx0, y, KO[4]); P.set(lx0 + 1, y, KO[2]); P.set(lx0 + 8, y, KO[4]); P.set(lx0 + 9, y, KO[2]); if ((y - h) % 5 === 0) for (let x = lx0; x <= lx0 + 9; x++) P.set(x, y, KO[3]); }
    return P.done(false);
  }

  // a giant Kū face carved into a riser, painted with red ochre in its grooves (the masks on the temple's steps)
  function makeMask(w, h) {
    // a giant Kū face cut into a riser: real relief (Sculpt.face), framed by the dressed stone it is cut from,
    // red ochre still in its grooves, lichen on its brow
    const P = painter(w, h), S = P8("ruin"), fw = Math.min(w - 6, Math.round(h * 0.95)), x0 = Math.round((w - fw) / 2);
    for (let y = 0; y < h; y++) for (let x = x0 - 2; x < x0 + fw + 2; x++) P.set(x, y, y < 2 ? S[5] : x < x0 ? S[4] : x >= x0 + fw ? S[2] : S[3]);
    const pre = P.done(false), c = pre.getContext("2d");
    const face = window.Sculpt ? Sculpt.face(fw, h - 6, { seed: w * 3 + h, lichen: 0.4 }) : null;
    if (face) c.drawImage(face, x0, 3);
    return pre;
  }
  function makeTempleDoor(w, h, R) {
    // the way into the temple: a doorway three men tall in the summit's back wall, its jambs stacked Kū
    // faces, a lintel of niho and the sun, the dark going down beyond it
    const P = painter(w, h), S = P8("ruin"), O = P8("obsidian"), dw = 44, dx0 = Math.round(w / 2 - dw / 2), dy0 = 6;
    for (const cx of [dx0 - 11, dx0 + dw + 11]) totem(P, cx, dy0 + 4, h - 2, 18, S, cx);
    nihoBand(P, dx0 - 20, dx0 + dw + 20, dy0 - 6, 8, S);
    for (let x = dx0 - 21; x <= dx0 + dw + 21; x++) { P.set(x, dy0 - 7, S[6]); P.set(x, dy0 + 2, S[1]); P.set(x, dy0 + 3, S[1]); }
    for (let y = dy0 + 4; y < h; y++) for (let x = dx0; x < dx0 + dw; x++) {
      const v = (y - dy0) / (h - dy0);
      P.set(x, y, x === dx0 ? S[4] : x === dx0 + dw - 1 ? S[1] : v < 0.2 ? (B(x, y) + 0.5 < (0.2 - v) * 4 ? O[1] : O[0]) : O[0]);
    }
    // steps down into it, fading into the dark
    for (let k = 0; k < 4; k++) for (let x = dx0 + 2; x < dx0 + dw - 2; x++) { const y = h - 3 - k * 4; P.set(x, y, k < 2 ? S[3 - k] : O[2]); P.set(x, y + 1, O[1]); }
    sunDisc(P, w / 2, dy0 - 1, 0, S, false);
    return P.done(false);
  }

  // ================================================================== prepare a level
  R3.prepare = function (def, tm, terr, up, down, W, H, dn) {
    const A = Level.assets(), kind = def.ruins, R = { def, tm, terr, W, H, decals: [], lowDecals: [], rockTex: A.px.tex_rock.data };
    const FACE = def.wallFace, CL = def.cliff;
    const S = P8("ruin"), O = P8("obsidian"), FE = P8("fern"), SA = P8("sand");
    const fEdge = edgeField(tm, 17), at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : terr[y * W + x]);
    const salt = kind === "pass" ? 3 : kind === "heiau" ? 5 : 7;
    R.sunAt = kind === "heart" && R3.heartSun ? (x, y) => R3.heartSun(def, x, y) : null;
 // a level kind of its own (js/geyser.js, js/catacomb.js): R3.KIND[kind] = { floor, wall, void, overlay, light,
    // lights, prepare } paints it
    const KH = R3.KIND && R3.KIND[kind];
    if (KH && KH.prepare) KH.prepare(R, def, at, W, H, tm);
    R.floorAt = (t, x, y) => {
      if (KH && KH.floor) return KH.floor(R, t, x, y, at);
      if (kind === "temple" && R3.templeFloor && !Level.T_.isWet(t)) return R3.templeFloor(def, t, x, y, at);
      if (t === 18) return glyphTile(x, y, (kind === "halls" && K.fbm(x / 90 + 4, y / 90, 2) > 0.48) || kind === "glowcave", false);
      if (t >= 11 && t <= 13) return poolBase(x, y);
      // flagstones; at a court's ragged edge whole blocks are gone (sand or soil shows) and drifts lie over it
      const b = slab(x, y, salt), fe = fEdge(b.cx, b.cy), tl = tm.at(Math.floor(b.cx / T), Math.floor(b.cy / T));
      const under = () => (kind === "halls" || kind === "heart" ? R.soft(2, x, y) : R.soft(4, x, y));
      const tlOk = tl === 17 || tl === 1 || tl === 8 || tl === 6 || tl === 7 || tl === 9 || tl === 10 || (kind !== "pass" && tl === 0);
      if (!tlOk || (fe > 0.5 && H2(b.id, 21, salt) < (fe - 0.45) * 1.5 && kind === "pass")) return under();
      const drift = K.fbm(x / 40 + 3, y / 40 + 9, 3) + fEdge(x, y) * 0.25 + B(x, y) * 0.04;
      if (kind === "pass" && drift > 0.78) return under();
      let c = flagstone(x, y, S, salt, b);
      if (c === -1) {
        const m = K.fbm(x / 36 + 7, y / 36, 3) + (kind === "pass" ? -0.12 + (R.below[y * W + x] < 60 ? 0.12 : 0) : 0.05);
        c = m > 0.62 ? FE[(x + y) & 1 ? 3 : 2] : kind === "pass" ? (H2(x, y, 8) > 0.3 ? SA[1] : S[2]) : S[1];
        if (m > 0.68 && H2(x, y, 5) > 0.75) c = FE[4];
      } else if (kind === "pass" && drift > 0.7 && B(x, y) + 0.5 < (drift - 0.7) * 9) c = SA[2 + (H2(x, y, 6) > 0.7 ? 1 : 0)];
      else if (kind === "halls") c = shade(c, 0.72);
      else if (kind === "heart") c = mix(shade(c, 0.8), P8("kapa")[1], 0.12);
      return c;
    };
    // the halls' pools: deep, with a sunken stone edge (their glow is painted live, R3.drawGround)
    const poolBase = (x, y) => {
      if (kind === "glowcave") return PAL.i("bio_blue", 0);
      // a basin's kerb of dressed stone (lit along its far side, in shadow on the near), then the water
      let n = 9, dir = 0; for (let r = 1; r <= 4 && n === 9; r++) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (!Level.T_.isWet(at(x + dx, y + dy))) { n = r; dir = dy; break; }
      if (n === 1) return dir < 0 ? S[5] : S[3];
      if (n === 2) return dir < 0 ? S[3] : S[2];
      if (n === 3) return O[1];
      return PAL.i("bio_teal", 1);
    };
    // the basins of glowing water: each pixel's place in the brush strokes that turn round the basin (an
    // index into a colour table remade each frame, so light runs along the strokes)
    R.pools = [];
    if (kind === "halls") {
      const seen = new Uint8Array(tm.tw * tm.th);
      for (let ty = 0; ty < tm.th; ty++) for (let tx = 0; tx < tm.tw; tx++) {
        if (seen[ty * tm.tw + tx] || !Level.T_.isWet(tm.at(tx, ty))) continue;
        let x0 = tx, y0 = ty, x1 = tx, y1 = ty; const q = [[tx, ty]]; seen[ty * tm.tw + tx] = 1;
        while (q.length) { const [cx, cy] = q.pop(); x0 = Math.min(x0, cx); y0 = Math.min(y0, cy); x1 = Math.max(x1, cx); y1 = Math.max(y1, cy); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= tm.tw || ny >= tm.th || seen[ny * tm.tw + nx] || !Level.T_.isWet(tm.at(nx, ny))) continue; seen[ny * tm.tw + nx] = 1; q.push([nx, ny]); } }
        const X0 = x0 * T - 2, Y0 = y0 * T - 2, PW = (x1 - x0 + 1) * T + 4, PH = (y1 - y0 + 1) * T + 4, idx = new Uint8Array(PW * PH).fill(255);
        const cx = X0 + PW / 2, cy = Y0 + PH / 2, rnd = K.rng(x0 * 31 + y0);
        const dist = (x, y) => { let n = 9; for (let r = 1; r <= 4 && n === 9; r++) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (!Level.T_.isWet(at(x + dx, y + dy))) { n = r; break; } return n; };
        for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
          const wx = X0 + x, wy = Y0 + y; if (!Level.T_.isWet(at(wx, wy)) || dist(wx, wy) <= 3) continue;
          const n = K.fbm(wx / 26 + 9, wy / 26, 2); idx[y * PW + x] = (n > 0.6 ? 2 : n > 0.42 ? 1 : 0) << 5;
        }
        // strokes: traced along the current, a slow turning of the basin's water (an ellipse round its middle)
        const nStrokes = Math.floor(PW * PH / 150);
        for (let k = 0; k < nStrokes; k++) {
          let x = X0 + rnd() * PW, y = Y0 + rnd() * PH; const len = 10 + rnd() * 34, dir = rnd() < 0.85 ? 1 : -1;
          for (let s2 = 0; s2 < len; s2 += 0.7) {
            const ix = Math.round(x - X0), iy = Math.round(y - Y0); if (ix < 0 || iy < 0 || ix >= PW || iy >= PH || idx[iy * PW + ix] === 255) break;
            idx[iy * PW + ix] = (idx[iy * PW + ix] & 0x60) | 0x80 | ((Math.floor(s2 / len * 15) + k) & 15) | ((k & 1) << 4);
            const dx = (x - cx) / PW, dy = (y - cy) / PH, a = Math.atan2(dy, dx) + Math.PI / 2 * dir + K.noise(x / 40, y / 40) * 0.9;
            x += Math.cos(a) * 0.7; y += Math.sin(a) * 0.7;
          }
        }
        R.pools.push({ X0, Y0, PW, PH, idx });
      }
    }
    // how far each pixel lies below the rock above it, in its column (for the cliffs' soft shadow on the floor)
    const below = new Uint8Array(W * H);
    for (let x = 0; x < W; x++) { let d = 255; for (let y = 0; y < H; y++) { const i = y * W + x; if (terr[i] === 1) d = 0; else d = Math.min(255, d + 1); below[i] = d; } }
    // softened sideways, so the shadow doesn't step where the foot of the cliff steps
    const belowS = new Uint8Array(W * H), RAD = 10;
    for (let y = 0; y < H; y++) { let acc = 0; const row = y * W; for (let x = -RAD; x <= RAD; x++) acc += Math.min(64, below[row + clampI(x, 0, W - 1)]); for (let x = 0; x < W; x++) { belowS[row + x] = terr[row + x] === 1 ? 0 : Math.round(acc / (2 * RAD + 1)); acc += Math.min(64, below[row + Math.min(W - 1, x + RAD + 1)]) - Math.min(64, below[row + Math.max(0, x - RAD)]); } }
    R.below = belowS;
    const ROCK_LINE = PAL.pk([18, 13, 22]);
    const HZ = P8("haze");
    // the heiau's dressed masonry: courses of blocks in the ruin stone, each with its own tone, a lit top
    // edge and a shadowed foot; mortar joints; moss running down from the top; age darkening the lower courses
    const ashlar = (x, y, dark) => {
      const ch = 11, row = Math.floor(y / ch), ly = y - row * ch, bw = 20 + ((H2(row, 3, 9) * 3) | 0) * 5, off = (H2(row, 4, 9) * bw) | 0, xx = x + off, col = Math.floor(xx / bw), lx = xx - col * bw, id = row * 977 + col;
      if (ly === 0 || lx === 0) return S[1];
      let i = 3 + (H2(id, 1, 9) > 0.7 ? 1 : H2(id, 1, 9) < 0.25 ? -1 : 0) - (dark || 0);
      if (ly === 1) i += 2; else if (ly === ch - 1) i -= 1; else if (lx === 1) i += 1; else if (lx === bw - 1) i -= 1;
      if (H2(x, y, id & 255) > 0.97) i -= 1;
      return S[clampI(i, 1, 6)];
    };
    const masonryFace = (x, y, d, F) => {
      if (d <= 1) return ROCK_LINE;
      const top = F - d;                                                          // pixels down from the top of the face
      if (top < 2) return top === 0 ? S[6] : S[5];
      if (top < 10) {                                                             // the frieze: a band of niho along every riser
        const f = ((x % 8) + 8) % 8, tooth = top - 2 < 7 - Math.abs(f - 3.5) * 1.9;
        return top === 2 || top === 9 ? S[1] : tooth ? ((Math.floor(x / 8) & 1) ? P8("kapa")[1] : S[2]) : S[5];
      }
      let c = ashlar(x, y, d < 8 ? 1 : 0);
      const run = K.noise(x * 0.45, 3.3), len = run > 0.55 ? (run - 0.55) * 90 : 0;
      if (top - 10 < len && B(x, y) + 0.5 < 0.8 - (top - 10) / Math.max(1, len) * 0.6) c = FE[(x + y) & 1 ? 3 : 2];   // moss running down
      const iv = R.ivyAt(x, top - 4, F - 12); if (iv) c = iv;
      return c;
    };
    // ---- the halls are dark: only the braziers, the glowing pools and the brood's own light show the way.
    // A light map (8px cells) from every light source; the floor is painted dim and lit up near them.
    const indoor = kind === "halls" || kind === "heart" || kind === "glowcave" || kind === "temple" || !!(KH && KH.lights);
    if (indoor) {
      const LW = Math.ceil(W / 8), LH = Math.ceil(H / 8), lm = new Float32Array(LW * LH), tint = new Float32Array(LW * LH);
      const addLight = (px, py, R2, I, teal) => {
        const cx = px / 8, cy = py / 8, rr = R2 / 8;
        for (let y = Math.max(0, Math.floor(cy - rr)); y <= Math.min(LH - 1, Math.ceil(cy + rr)); y++) for (let x = Math.max(0, Math.floor(cx - rr)); x <= Math.min(LW - 1, Math.ceil(cx + rr)); x++) {
          const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 1.15) / rr; if (d >= 1) continue;
          const v = I * (1 - d) * (1 - d); lm[y * LW + x] = Math.min(1.2, lm[y * LW + x] + v); if (teal) tint[y * LW + x] = Math.min(1, tint[y * LW + x] + v);
        }
      };
      const warm = kind === "heart";
      if (KH && KH.lights) KH.lights(addLight, def, tm, T);
      if (kind === "temple") for (const p of def.props) {
        if (p.k === "bigtorch") addLight(p.x * T, p.y * T - 30, 300, 1.2);
        else if (p.k === "walltorch") addLight(p.x * T, p.y * T + 10, 210, 1.0);
        else if (p.k === "taltar") addLight(p.x * T, p.y * T - 10, 90, 0.5);
      }
      for (const p of def.props) {
        if (p.k === "brazier") addLight(p.x * T, p.y * T - 10, warm ? 170 : 150, 1, warm);
        else if (p.k === "gate") addLight(p.x * T, p.y * T - 20, 170, 1.1);
        else if (p.k === "growth" || p.k === "cocoon") addLight(p.x * T, p.y * T, 110, 0.7, 1);
        else if (p.k === "crystals" && kind === "glowcave") addLight(p.x * T, p.y * T - 8, 120, 0.8, 1);
        else if (p.k === "candles") addLight(p.x * T, p.y * T - 4, 80, 0.75, 1);
        else if (p.k === "idol" || p.k === "cage") addLight(p.x * T, p.y * T - 10, 90, 0.35, 1);
      }
      // the heart: sunlight where the shafts come down, and the glow of the machine's fires up out of the pits
      if (warm) {
        for (const sh of def.shafts || []) addLight((sh.x + Math.sin(sh.ang) * sh.len * 0.5) * T, (sh.y + sh.len * 0.55) * T, 120, 0.9);
        for (let ty = 0; ty < tm.th; ty += 2) for (let tx = 0; tx < tm.tw; tx += 2) if (tm.at(tx, ty) === 0) addLight(tx * T + 16, ty * T + 16, 90, 0.16, 1);
      }
      for (const [nx, ny] of def.nests || []) addLight(nx * T, ny * T, 120, 0.5, 1);
      for (let ty = 0; ty < tm.th; ty += 2) for (let tx = 0; tx < tm.tw; tx += 2) if (Level.T_.isWet(tm.at(tx, ty))) addLight(tx * T + 16, ty * T + 16, 120, kind === "glowcave" ? 0.3 : 0.22, 1);
      R.lightAt = (x, y) => { const gx = x / 8 - 0.5, gy = y / 8 - 0.5, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, a = (q, xx, yy) => q[clampI(yy, 0, LH - 1) * LW + clampI(xx, 0, LW - 1)];
        const L1 = (a(lm, x0, y0) * (1 - fx) + a(lm, x0 + 1, y0) * fx) * (1 - fy) + (a(lm, x0, y0 + 1) * (1 - fx) + a(lm, x0 + 1, y0 + 1) * fx) * fy;
        const T1 = (a(tint, x0, y0) * (1 - fx) + a(tint, x0 + 1, y0) * fx) * (1 - fy) + (a(tint, x0, y0 + 1) * (1 - fx) + a(tint, x0 + 1, y0 + 1) * fx) * fy;
        return [L1, T1]; };
      // the brood's growth spreads from each nest over floor and wall alike: a dark membrane near the nest,
      // veins branching out from it, glowing nodules along them
      const nests = (def.nests || []).map(([nx, ny], k) => ({ x: nx * T, y: ny * T, r: 70 + H2(k, 1, 3) * 50, s: k }));
      R.brood = (x, y) => {
        let best = null, bd = 9;
        for (const n of nests) { const d = Math.hypot(x - n.x, (y - n.y) * 1.2) / n.r; if (d < bd) { bd = d; best = n; } }
        if (!best || bd >= 1) return 0;
        const BV = P8("bio_violet"), BT = P8("bio_teal"), f = 1 - bd, wob = K.noise(x / 9 + best.s * 7, y / 9) * 0.5;
        if (bd < 0.28 + wob * 0.25) { const n = K.noise(x / 3.2 + best.s, y / 3.2); return n > 0.68 ? BV[3] : n > 0.4 ? BV[2] : BV[1]; }      // the membrane
        const vein = Math.abs(K.noise(x / 7 + best.s * 3, y / 7) - 0.5) + Math.abs(K.noise(x / 16 + 40, y / 16 + best.s) - 0.5) * 0.4;
        if (vein < 0.035 * f + 0.008) return H2(x >> 1, y >> 1, 9) > 0.9 ? BT[6] : f > 0.5 ? BT[4] : BV[3];
        if (vein < 0.06 * f + 0.01 && B(x, y) > 0.1) return BV[1];
        return 0;
      };
    }
    const hallFace = (x, y, d, F) => {
      // the halls' walls: great fitted blocks of dark stone, a band of carved niho at shoulder height, and a
      // heavy lintel course under the dark of the ceiling
      if (d <= 1) return ROCK_LINE;
      const top = F - d;
      if (top < 3) return top === 0 ? S[1] : top === 1 ? S[4] : S[2];
      if (top > 18 && top < 25) { const f = ((x % 10) + 10) % 10, tooth = top - 19 < 5 - Math.abs(f - 4.5) * 1.1; return top === 19 || top === 24 ? S[1] : tooth ? S[2] : S[4]; }
      let c = ashlar(x * 0.8, y, 2);
      if (d < 10) c = shade(c, 0.75);
      return c;
    };
    R.wallAt = (x, y, i, d) => {
      if (KH && KH.wall) return KH.wall(R, x, y, d, FACE, at);
      if (kind === "glowcave" && R3.caveWall) { const [L1, T1] = d <= FACE && at(x, y + d) !== 0 ? R.lightAt(x, y + d) : [0, 0]; return R3.caveWall(x, y, d, FACE, at, L1, T1, R.rockTex, R.brood); }
      if (kind === "temple" && R3.templeWall) {
        if (d <= FACE && at(x, y + d) !== 0) { const [L1, T1] = R.lightAt(x, y + d); return R3.templeLight(R3.templeWall(x, y, d, FACE, at, at(x, y + d)), L1, T1, x, y); }
        return R3.templeTop(x, y, at);
      }
      if (kind === "heart") {
        if (d <= FACE && at(x, y + d) !== 0) { const [L1, T1] = R.lightAt(x, y + d); return lightUp(R3.heartFace ? R3.heartFace(x, y, d, FACE, ashlar, ROCK_LINE) : hallFace(x, y, d, FACE), L1, T1, x, y); }
        if (at(x, y + 1) !== 1 || at(x, y + 2) !== 1) return S[1];
        return H2(x >> 2, y >> 2, 3) > 0.97 ? O[1] : O[0];
      }
      if (kind === "halls") {
        if (d <= FACE && at(x, y + d) !== 0) { let c = hallFace(x, y, d, FACE); const bv = R.brood(x, y); if (bv) c = bv; const [L1, T1] = R.lightAt(x, y + d); return lightUp(c, L1, T1, x, y); }
        // the ceiling's dark, a lit edge where it meets the top of a wall face
        if (at(x, y + 1) !== 1 || at(x, y + 2) !== 1) return S[1];
        return H2(x >> 2, y >> 2, 3) > 0.97 ? O[1] : O[0];
      }
      if (kind === "heiau") {
        if (d <= FACE && at(x, y + d) !== 0) return masonryFace(x, y, d, FACE);
        // the masonry's top where it rises above a face (the temple's back): broad dark slabs, grass in the joints
        let c = flagstone(x, y, S, 9); if (c === -1) c = K.noise(x * 0.2, y * 0.2) > 0.5 ? FE[2] : S[1]; else c = shade(c, 0.78);
        if (at(x, y - 1) !== 1) c = S[6]; else if (at(x, y - 2) !== 1) c = S[5];
        if (at(x - 1, y) !== 1 || at(x + 1, y) !== 1) c = ROCK_LINE;
        return c;
      }
      if (kind !== "pass") return undefined;
      // the pass's cliffs: the island's obsidian, taller and glassier. Lit at the top where the sun reaches
      // into the gorge, darker toward the foot; sharp conchoidal glints where the glass has broken; vertical
      // fissures; ivy strands; a tier further up the cliff is a little hazier than the one by the road
      if (d > FACE || at(x, y + d) === 0) return undefined;
      if (d <= 1) return ROCK_LINE;
      let ix = clampI(rockPx(R, x, y * 0.6) + 0, 0, 6);
      const hgt = d / FACE;                                                       // 0 at the foot .. 1 at the lip
      if (hgt > 0.86) ix += 1; else if (hgt < 0.3 && B(x, y) + 0.5 < (0.3 - hgt) * 3.2) ix -= 1;
      if ((x * 13 + (x >> 2) * 7) % 9 === 0) ix -= 1;                              // fissures
      const ledgeL = (d + ((H2(x >> 4, 1, 5) * 9) | 0)) % 13;
      if (ledgeL === 0 && d > 5 && d < FACE - 4) ix += 1; else if (ledgeL === 1 && d > 5 && d < FACE - 4) ix -= 1;
      let c = O[clampI(ix, 0, 6)];
      // conchoidal glints: short bright slashes where the glass caught the light when it broke
      const gx = x >> 3, gy = d >> 3;
      if (H2(gx, gy, 51) > 0.86) { const ox2 = (x & 7) - 3.5, oy2 = (d & 7) - 3.5, a = H2(gx, gy, 52) * 3 - 1.5; if (Math.abs(oy2 - ox2 * a * 0.4) < 0.5 && Math.abs(ox2) < 3) c = O[6]; else if (Math.abs(oy2 - ox2 * a * 0.4 - 1) < 0.5 && Math.abs(ox2) < 3) c = O[1]; }
      if (d > FACE - 3) c = d === FACE ? O[6] : O[5];                              // the sunlit lip
      const iv = R.ivyAt(x, FACE - d); if (iv) c = iv;
      return c;
    };
    R.voidAt = (x, y, i, k) => {
      if (KH && KH.void) return KH.void(R, x, y, k, at);
      if (kind === "temple") {
        // a pit into the dark under the temple: its lip of dressed stone, then nothing
        if (k > 22) return 0;
        let c = k < 2 ? S[3] : k < 4 ? S[1] : ashlar(x, y, 2);
        c = shade(c, Math.max(0, 0.7 - k / 26));
        const [L1, T1] = R.lightAt(x, y); return R3.templeLight(c, L1, T1, x, y);
      }
      if (kind === "heart") {
        if (k > 26) return 0;
        let c = k < 2 ? S[5] : k < 4 ? S[3] : ashlar(x, y, 2 + (k > 14 ? 1 : 0));
        if (k >= 4 && k < 7) c = (x >> 2) & 1 ? P8("brass")[3] : P8("brass")[2];        // a brass course along the lip
        c = shade(c, 1 - k / 34);
        const [L1, T1] = R.lightAt(x, y); return lightUp(c, L1, T1, x, y);
      }
      if (kind === "heiau") {
        if (k > CL) return undefined;                                              // the jungle floor below, in the map itself (as in the Highlands)
        const g0 = at(x, y - k); if (g0 !== 17 && g0 !== 6 && g0 !== 8 && g0 !== 1 && g0 !== 9 && g0 !== 10) return undefined;   // the mountain's own rock under the forecourt
        // the temple's foundations, course after course down into the haze; a step back every 64px
        const f = k / CL, step = Math.floor(k / 64), kk = k - step * 64;
        let c = kk < 2 ? S[6] : kk < 4 ? S[5] : ashlar(x + step * 7, y, 1 + (f > 0.5 ? 1 : 0));
        if (kk >= 4 && kk < 12) { const ff = ((x % 8) + 8) % 8; if (kk - 4 < 7 - Math.abs(ff - 3.5) * 1.9) c = (Math.floor(x / 8) & 1) ? P8("kapa")[1] : S[2]; }
        const iv = R.ivyAt(x, k, 60); if (iv && k > 3) c = iv;
        if (B(x, y) + 0.5 < f * 1.05) c = mix(c, HZ[2], 0.2 + f * 0.35);          // further down is further away
        if (k >= CL - 1) c = O[0];
        return c;
      }
      if (kind !== "pass" || k <= CL) return undefined;
      // the chasm: blackness with banks of mist far down in it, and a glint of crystal here and there
      const m = K.fbm(x / 50 + 2, y / 30, 3), d = Math.min(1, (k - CL) / 60);
      let c = m > 0.55 && B(x, y) + 0.5 < (m - 0.55) * 3 * (1 - d * 0.5) ? O[2] : m > 0.45 && B(x, y) + 0.5 < 0.3 ? O[1] : O[0];
      if (H2(x, y, 71) > 0.9993) c = PAL.i("bio_violet", 5);
      return c;
    };
    const lightUp = (c, L1, T1, x, y) => {
      if (kind === "heart") { const l = Math.min(1.1, 0.36 + L1 * 0.8), q = B(x, y) * 0.07; let out = shade(c, l + q); if (T1 > 0.08) out = mix(out, PAL.i("sun", 3), Math.min(0.28, T1 * 0.3)); return out; }
      // dim the stone, lift it where light falls, cool it toward the brood's teal where that is the light
      const l = Math.min(1, 0.3 + L1 * 0.85), q = B(x, y) * 0.08;
      let out = shade(c, l + q);
      if (T1 > 0.12) out = mix(out, PAL.i("bio_teal", 4), Math.min(0.35, T1 * 0.4));
      return out;
    };
    R.overlay = (c, t, x, y, i) => {
      if (KH && KH.overlay) return KH.overlay(R, c, t, x, y, at);
      if (kind === "temple") { const [L1, T1] = R.lightAt(x, y); return R3.templeLight(c, L1, T1, x, y); }
      if (kind === "heart") { const [L1, T1] = R.lightAt(x, y); return lightUp(c, L1, T1, x, y); }
      if (kind === "glowcave" && R3.caveFloor) { if (Level.T_.isWet(t)) return c; const [L1, T1] = R.lightAt(x, y); return R3.caveFloor(c, t, x, y, L1, T1, R.rockTex, R.brood, at); }
      if (kind === "halls") {
        if (!Level.T_.isWet(t)) { const bv = R.brood(x, y); if (bv) c = bv; }
        const [L1, T1] = R.lightAt(x, y);
        return Level.T_.isWet(t) ? c : lightUp(c, L1, T1, x, y);
      }
      if (kind === "heiau" && (t === 17 || t === 6)) {
        // a curb of dressed stone along every edge that drops away
        let e = 9; for (let dd = 1; dd <= 3 && e === 9; dd++) if (at(x - dd, y) === 0 || at(x + dd, y) === 0) e = dd;
        if (e <= 3) return e === 1 ? S[1] : e === 2 ? (at(x - 2, y) === 0 ? S[3] : S[5]) : S[6];
      }
      if (kind === "pass" && t === 4) {
        // black sand and gold: the island's sand, half of it ground from the obsidian walls. Drifts of black
        // grit lie across the gold (keeping the wind's ripples), with obsidian pebbles scattered through it
        // the gorge's sand: the island's, dimmed a little in the shade of the walls and darkened in broad
        // patches where black grit from the obsidian has drifted into it; chips of obsidian lie scattered
        const gr = K.fbm(x / 70 + 13, y / 54, 3);
        c = shade(c, gr > 0.6 ? (B(x, y) + 0.5 < (gr - 0.6) * 6 ? 0.8 : 0.88) : 0.94);
        const cg = H2(x >> 2, y >> 2, 61);
        if (cg > 0.991) { const lx = x & 3, ly = y & 3; if (ly === 1 && lx < 3) c = lx === 0 ? O[5] : O[3]; else if (ly === 2 && lx < 3) c = O[1]; }
        else if (H2(x, y, 63) > 0.9975) c = O[2];
      }
      if (kind === "pass" && t !== 1 && t !== 0) {
        // the cliffs' shadow lies across the floor at their foot, soft-edged
        const bw = R.below[i]; if (bw < 56) { const f = 1 - bw / 56; c = shade(c, B(x, y) + 0.5 < f * 1.6 - 0.3 ? 0.82 : f > 0.25 ? 0.9 : 0.96); }
      }
      // walkable stone over a drop gets the island's dark ledge edge on its sides as well
      if ((t === 17 || t === 18) && (at(x - 1, y) === 0 || at(x + 1, y) === 0)) return O[1];
      if ((t === 17 || t === 18) && at(x, y - 1) === 0) return O[1];
      return c;
    };
    // the stairs are the island's carved stairs, recut in the ruins' stone
    R.stairTint = kind === "halls" || kind === "heiau" || kind === "pass" || kind === "heart" || kind === "temple" ? (c) => { const l = lum(c); return S[l > 228 ? 6 : l > 196 ? 5 : l > 160 ? 4 : l > 120 ? 3 : l > 80 ? 2 : 1]; } : null;
    // ---- carvings in the cliff faces
    for (const cv of def.carvings || []) {
      const w = Math.round(cv.w * T), h = FACE, x0 = Math.round(cv.x * T - w / 2), y0 = Math.round(cv.y * T - h), seed = (cv.x * 13 + cv.y * 7) | 0;
      const footT = at(Math.round(cv.x * T), Math.round(cv.y * T) + 4), tramp = kind === "temple" && R3.templeTiles ? (footT === 18 ? R3.templeTiles().ORANGE : PAL.R.obsidian) : null;
      const img = tramp && cv.k === "relief" && window.Friezes ? Friezes.panel(w, h, seed, tramp) : tramp && cv.k === "niche" && window.Friezes ? Friezes.niche(w, h, seed, tramp) : cv.k === "mask" ? makeMask(w, h) : cv.k === "templedoor" ? makeTempleDoor(w, h, R) : cv.k === "facade" ? makeFacade(w, h, cv.sub, R) : cv.k === "niche" ? makeNiche(w, h, R, seed) : cv.k === "relief" ? makeRelief(w, h, R, seed) : cv.k === "cutstair" ? makeCutStair(w, h, R) : cv.k === "dwelling" ? makeDwelling(w, h, R, seed) : null;
      const im2 = img || (R3.extraDecal ? R3.extraDecal(cv.k, w, h, R, seed) : null);
      if (img && window.Sculpt && cv.k !== "mask" && !def.indoorArt) Sculpt.realize(img, { relief: cv.k === "templedoor" || cv.k === "facade" ? 0.7 : 0.55, lichen: def.ruins === "heiau" ? 0.4 : 0.22, pits: 0.03, grime: 0.45, cracks: 1 + (seed % 2), chips: 0.06, seed: seed + 3 });
      if (im2) R.decals.push({ img: im2, x: x0, y: y0, w, h, k: cv.k, sub: cv.sub });
    }
    return R;
  };

  // ================================================================== props
  const artCache = new Map();
  const cached = (key, fn) => { let a = artCache.get(key); if (!a) { a = fn(); artCache.set(key, a); } return a; };
  // a standing kiʻi of dressed stone on its plinth: the great head (a Kū face), a short body, arms bound over
  // the belly, bent legs; three headdresses (a crest of blades, a topknot, a round mahiole crest)
  function makeKii(v) {
    // the island's tiki (props.js TIKI_ART: the crest of blades, niho band, shell eyes, the Kū mouth, the
    // bound arms and bent legs), cut instead in the ruins' dressed stone (v0), in black obsidian with eyes of
    // inlaid sun-gold (v1), or in old stone gone green with moss, its crest broken off (v2)
    const A = Props.TIKI_ART, S = PAL.R.ruin, O = PAL.R.obsidian, KP = PAL.R.kapa, U = PAL.R.sun, FE = PAL.R.fern;
    const ob = v === 1, rp = ob ? [O[0], O[2], O[3], O[4], O[5], O[6]] : [S[0], S[1], S[2], S[3], S[4], S[5]];
    const C = { k: rp[0], 1: rp[1], 2: rp[2], 3: rp[3], 4: rp[4], 5: rp[5], r: ob ? U[3] : KP[2], R: ob ? U[1] : KP[1], w: ob ? U[5] : S[6], p: O[0], t: ob ? U[2] : KP[1], g: PAL.R.stone[2], G: PAL.R.stone[1], m: FE[3] };
    const w = A[0].length, h = A.length;
    return Ruins.raster(w, h, (x, y) => {
      const ch = A[y][x]; let c = C[ch]; if (!c) return 0;
      if (v === 2 && y < 6) return 0;                                                            // its crest long gone
      if (v === 2 && ch !== "p" && K.noise(x * 0.35 + 4, y * 0.3) > 0.62 - (y > h - 4 ? 0.2 : 0)) c = FE[(x + y) & 1 ? 3 : 4];
      if (v === 0 && ch !== "p" && K.noise(x * 0.4 + 9, y * 0.4) > 0.8) c = FE[3];
      if (ob && (ch === "4" || ch === "5") && H2(x, y, 7) > 0.8) c = O[6];                           // glints on the glass
      return PAL.pk(c);
    }, true);
  }
  function makeColossus(S) {
    // a colossal stone head sunk in the sand to its chin: cut as real relief (Sculpt.face) on a block whose
    // crown is rounded and broken, moss and fern on its brow, a crack down one cheek, sand drifted on it
    const w = 76, h = 60, [cv, c] = K.canvas(w, h), FE = PAL.R.fern, SA = PAL.R.sand;
    if (window.Sculpt) c.drawImage(Sculpt.face(68, 58, { seed: 77, lichen: 0.45, cracks: 2, chips: 0.25 }), 4, 0);
    const im = c.getImageData(0, 0, w, h), d = new Uint32Array(im.data.buffer), pk2 = (q) => (255 << 24) | (q[2] << 16) | (q[1] << 8) | q[0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, u = (x + 0.5 - w / 2) / 34, vv = y / 58;
      // the crown: rounded off at its corners, and broken away at one
      if (d[i] && (vv < 0.1 && Math.abs(u) > 0.7 - vv * 3 || (u > 0.5 && vv < 0.2 - (u - 0.5) * 0.3 && K.noise(x * 0.3, y * 0.3) > 0.35))) { d[i] = 0; continue; }
      if (d[i] && vv < 0.2 && K.fbm(x / 7, y / 7, 2) > 0.52 - vv) d[i] = pk2(FE[2 + ((x * 3 + y) % 3)]);         // moss and fern on its crown
      const sandLine = h - 11 + Math.sin(x * 0.18) * 2 + Math.sin(x * 0.07 + 1) * 3;
      if (y > sandLine && Math.abs(u) < 1.15) d[i] = pk2(y < sandLine + 1.5 ? SA[3] : B(x, y) > 0.1 ? SA[2] : SA[1]);
    }
    c.putImageData(im, 0, 0);
    return cv;
  }
  function makeFallen(S) {
    // a kiʻi toppled on its back, broken at the neck, half drowned in sand
    const src = makeKii(0), w = src.height, h = src.width + 6, [c, x] = K.canvas(w, h);
    x.save(); x.translate(0, h - 3); x.rotate(-Math.PI / 2); x.drawImage(src, 0, 0); x.restore();
    const im = x.getImageData(0, 0, w, h), d = new Uint32Array(im.data.buffer), SA = P8("sand");
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      const line = h - 8 + Math.sin(xx * 0.3) * 1.6 + Math.sin(xx * 0.11) * 2;
      if (yy > line && (d[yy * w + xx] || yy > line + 1)) d[yy * w + xx] = yy < line + 1.4 ? SA[3] : B(xx, yy) > 0.2 ? SA[2] : SA[1];
      if (Math.abs(xx - (w - 30)) < 1 && d[yy * w + xx]) d[yy * w + xx] = P8("obsidian")[0];     // the break at its neck
    }
    x.putImageData(im, 0, 0); return c;
  }
  function makeStele(v, S) {
    const w = 16, h = 40, P = painter(w, h), O = P8("obsidian"), U = P8("sun");
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2, topY = v === 2 ? 2 + Math.abs(px) * 0.3 : Math.abs(px) > 5 ? 3 : 1 + (H2(x, 1, v) > 0.5 ? 1 : 0);
      if (Math.abs(px) > 6.5 || y < topY) continue;
      if (y > h - 5) { if (Math.abs(px) < 8) P.set(x, y, y === h - 5 ? S[4] : S[2]); continue; }
      let col = S[cyl(px / 6.5)];
      if (y === Math.ceil(topY)) col = S[5];
      const ly = y - 6, lx = x - 4;
      if (v === 0 && ly > 0 && ly < 28 && lx >= 0 && lx < 8) { const g = (lx >> 2) * 7 + (ly >> 2), cell = H2(g, 1, 3); if (((lx & 3) === 0 && cell > 0.4) || ((ly & 3) === 0 && cell < 0.6)) col = S[1]; }   // columns of glyphs
      if (v === 1 && ly > 2 && ly < 26) { const d = Math.hypot(px, ly - 6); if (Math.abs(d - 2) < 0.6 || (Math.abs(px) < 0.6 && ly > 8 && ly < 18) || (ly === 11 && Math.abs(px) < 4) || (Math.abs(Math.abs(px) - (ly - 18) * 0.5) < 0.6 && ly > 18)) col = S[1]; }   // a petroglyph man
      if (v === 2 && ly > 2 && ly < 14) { const d = Math.hypot(px, ly - 7); if (d < 3) col = U[3]; else if (d < 4) col = S[1]; else if (d < 6 && (Math.atan2(ly - 7, px) * 4 / Math.PI + 8) % 1 < 0.4) col = U[2]; }   // a sun
      if (K.noise(x * 0.4 + v, y * 0.4) > 0.76) col = P8("fern")[3];
      P.set(x, y, col);
    }
    return P.done(true);
  }
  function makeRubble(s, S, seed) {
    const r = K.rng(seed), w = [22, 34, 46][s], h = [14, 20, 26][s], P = painter(w, h + 4);
    const blocks = [];
    for (let k = 0; k < 2 + s * 2; k++) blocks.push({ x: 3 + r() * (w - 14), y: h - 2 - r() * (h * 0.55), bw: 7 + r() * 8, bh: 5 + r() * 5 });
    blocks.sort((a, b) => a.y - b.y);
    for (const b of blocks) for (let y = Math.floor(b.y - b.bh); y < b.y; y++) for (let x = Math.floor(b.x); x < b.x + b.bw; x++) {
      const ly = y - (b.y - b.bh), lx = x - b.x, top = ly < b.bh * 0.35;
      P.set(x, y, top ? (ly < 1 ? S[6] : S[5]) : lx < 1.5 ? S[4] : lx > b.bw - 1.5 ? S[2] : S[3]);
    }
    return P.done(true);
  }
  function makeHut(v) {
    // a lean-to of koa poles thatched with lauhala, mats and a gourd inside
    const w = 54, h = 44, P = painter(w, h), KO = P8("koa"), LH = P8("lauhala"), O = P8("obsidian");
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const roofY = 6 + (x / w) * 10, eave = 26 + (x / w) * 4;
      if (y >= roofY && y < eave && x > 1 && x < w - 2) { const strand = (H2(x, Math.floor(y / 3), 9 + v) * 3) | 0; let c = LH[2 + (strand === 2 ? 1 : 0)]; if ((x + Math.floor(y / 2)) % 6 === 0) c = LH[1]; if (y < roofY + 1.5) c = LH[4]; if (y > eave - 2) c = LH[1]; P.set(x, y, c); continue; }
      if (y >= eave && y < h - 2 && x > 4 && x < w - 5) { P.set(x, y, y < eave + 3 ? O[0] : O[1]); if (y > h - 8 && x > 10 && x < w - 12) P.set(x, y, ((x + y) & 3) ? LH[2] : LH[1]); }
      if ((Math.abs(x - 5) < 1.5 || Math.abs(x - (w - 6)) < 1.5) && y > roofY && y < h - 1) P.set(x, y, x < w / 2 ? KO[4] : KO[2]);
    }
    for (let y = h - 9; y < h - 3; y++) for (let x = 30; x < 36; x++) if (Math.hypot(x - 33, y - (h - 6)) < 3.2) P.set(x, y, x < 32 ? P8("glyph")[4] : P8("glyph")[2]);   // a gourd
    return P.done(true);
  }
  function makeRack() {
    const w = 40, h = 34, P = painter(w, h), KO = P8("koa"), ST = P8("steel");
    for (let y = 0; y < h; y++) { P.set(3 + y * 0.12, y, KO[3]); P.set(w - 4 - y * 0.12, y, KO[2]); }
    for (let x = 2; x < w - 2; x++) { P.set(x, 4, KO[4]); P.set(x, 5, KO[1]); }
    for (let k = 0; k < 4; k++) { const sx = 8 + k * 8; for (let y = 1; y < h - 1; y++) P.set(sx, y, y < 6 ? ST[2] : KO[k & 1 ? 4 : 3]); P.set(sx, 0, ST[3]); }
    return P.done(true);
  }
  function makePahu() {
    const w = 16, h = 28, P = painter(w, h), KO = P8("koa"), KP = P8("kapa");
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2, hw = y < 14 ? 6.5 : 6.5 - (y - 14) * 0.18 + (y > 22 ? (y - 22) * 0.45 : 0);
      if (Math.abs(px) > hw) continue;
      let col = KO[cyl(px / hw) - 0 > 4 ? 5 : cyl(px / hw)];
      if (y < 2) col = y === 0 ? KP[3] : P8("glyph")[3];                         // the sharkskin head
      else if (y < 13 && (x + y) % 5 === 0) col = P8("lauhala")[3];               // the cord lacing
      else if (y > 16 && y < 22 && ((x >> 1) & 1)) col = KO[1];                   // carved openwork in the foot
      P.set(x, y, col);
    }
    return P.done(true);
  }
  // pili grass: golden blades that lean together in the wind (drawn live, it's only a few lines)
  function drawScrub(ctx, x, y, o, t, seed) {
    const s = K.sway(o, t, x, y, 10, 7, 4), Wd = R3.wind(t), lean = (s.level - 3) * 0.9 + Wd.w * 1.6 + Math.sin(Wd.gph * 2 + x * 0.05) * Wd.w * 0.6, GL = PAL.R.glyph, SA = PAL.R.sand;
    for (let k = 0; k < 9; k++) {
      const bx = Math.round(x - 7 + k * 1.7 + H2(seed, k, 3) * 2), hgt = 7 + ((H2(seed, k, 4) * 7) | 0), bend = lean * (0.6 + H2(seed, k, 5) * 0.6);
      for (let j = 0; j < hgt; j++) { const u = j / hgt; ctx.fillStyle = css(j < 2 ? GL[1] : u > 0.75 ? SA[4] : k & 1 ? GL[3] : GL[4]); ctx.fillRect(Math.round(bx + bend * u * u * 3), Math.round(y - j), 1, 1); }
    }
  }
  // a tall banner of kapa on a koa pole: stamped bands of red, black and cream, rippling and streaming in the
  // wind (the cloth is painted once; each frame it is drawn a row at a time, each row pushed by the wind)
  function bannerCloth(seed) {
    const w = 11, h = 34, P = painter(w, h), KP = P8("kapa"), O = P8("obsidian"), r = K.rng(seed);
    const bands = []; for (let y = 0; y < h;) { const bh = 3 + ((r() * 5) | 0); bands.push([y, bh, (r() * 4) | 0]); y += bh + 1; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (y > h - 6 && Math.abs(x - 5) > (h - y) * 1.1) continue;                  // a swallowtail at its foot
      const b = bands.find((q) => y >= q[0] && y < q[0] + q[1] + 1) || [0, 0, 0], ly = y - b[0];
      let c = KP[3];
      if (ly === b[1]) c = KP[1];
      else if (b[2] === 0) c = ((x + ly) % 4 === 0) ? KP[1] : KP[3];               // diagonal stamped lines
      else if (b[2] === 1) c = Math.abs(x - 5) < 2 - Math.abs(ly - b[1] / 2) * 0.6 + 1 ? O[1] : KP[3];   // a black diamond
      else if (b[2] === 2) c = KP[2];
      else c = (x & 1) ? KP[3] : KP[2];
      if (x === 0) c = shadeP(c, 1.08); else if (x === w - 1) c = shadeP(c, 0.8);
      P.set(x, y, c);
    }
    return P.done(false);
  }
  const shadeP = (c, f) => shade(c, f);
  function makeAltar() {
    const w = 34, h = 26, P = painter(w, h), S = P8("ruin"), FE = P8("fern"), HB = P8("hibiscus"), U = P8("sun"), LH = P8("lauhala");
    for (let y = 8; y < h; y++) for (let x = 1; x < w - 1; x++) {
      const ly = y - 8, top = ly < 5;
      let c = top ? (ly === 0 ? S[6] : S[5]) : x < 3 ? S[4] : x > w - 4 ? S[2] : S[3];
      if (!top && ly > 7 && ly < 14 && x > 6 && x < w - 7) { const u = (x + 0.5 - w / 2) / 10, v = (ly - 7) / 7; c = carveCol(Props.kuFace(u, v), S, 0); }
      P.set(x, y, c);
    }
    // offerings on top: a lei of red and gold blossoms, ti leaves, a bowl of fruit
    for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU, x = 10 + Math.cos(a) * 6, y = 9 + Math.sin(a) * 2; P.set(x, y, k & 1 ? HB[3] : U[4]); }
    for (let k = 0; k < 9; k++) { P.set(18 + k, 10 - Math.round(Math.sin(k * 0.4) * 2), FE[4]); P.set(18 + k, 11 - Math.round(Math.sin(k * 0.4) * 2), FE[2]); }
    for (let y = 5; y < 11; y++) for (let x = 25; x < 32; x++) if (Math.hypot(x - 28.5, (y - 9) * 1.4) < 4) P.set(x, y, y < 8 ? (x < 28 ? U[4] : HB[3]) : LH[2]);
    return P.done(true);
  }
  // the wind over the ruins: long lulls when the cloth hangs nearly still, then a gust builds, holds and dies away.
  // Two slow, unrelated waves set the strength; the cloth's phase is integrated from it, so a change in the
  // wind never makes a pennant jump.
  const WIND = { t: -1, w: 0.3, ph: 0, gph: 0 };
  R3.wind = function (t) {
    if (t === WIND.t) return WIND;
    const dt = WIND.t < 0 ? 0 : Math.min(0.1, Math.max(0, t - WIND.t)); WIND.t = t;
    const base = 0.5 + 0.5 * Math.sin(t * 0.11) * Math.cos(t * 0.043 + 1.1), gust = Math.max(0, Math.sin(t * 0.23 + 0.4) * Math.sin(t * 0.071 + 2.2));
    const w = Math.min(1.1, 0.04 + 0.42 * base * base + 0.9 * gust * gust * gust + 0.05 * Math.sin(t * 1.7));
    WIND.w += (w - WIND.w) * Math.min(1, dt * 1.5);
    WIND.ph += dt * (0.7 + 2.6 * WIND.w); WIND.gph += dt * (0.5 + 1.6 * WIND.w);
    return WIND;
  };
  // the ruins' stone, aged (js/sculpt.js): relit as relief, pitted, grimed, cracked, lichened
  R3.weathered = (cv, seed) => (window.Sculpt ? Sculpt.realize(cv, { relief: 0.6, lichen: 0.32, pits: 0.04, grime: 0.5, cracks: 1, chips: 0.1, seed, foot: true }) : cv);
  const PR = Level.PROPS;
  PR.banner = (p, L, o, x, y) => {
    const cloth = cached("cloth" + (((x * 7 + y * 3) | 0) % 4), () => bannerCloth(((x * 7 + y * 3) | 0) % 4)), ph = (x * 0.13 + y * 0.07) % 6, KO = PAL.R.koa;
    o.draw = (ctx, ox, oy, t) => {
      const X = Math.round(x - ox), Y = Math.round(y - oy), top = Y - 62, Wd = R3.wind(t), wind = Wd.w;
      ctx.fillStyle = css(KO[0]); ctx.fillRect(X - 1, top - 2, 3, 64); ctx.fillStyle = css(KO[3]); ctx.fillRect(X, top - 2, 1, 63);
      ctx.fillStyle = css(KO[0]); ctx.fillRect(X - 1, top, 14, 2); ctx.fillStyle = css(KO[4]); ctx.fillRect(X, top, 12, 1);
      ctx.fillStyle = css(PAL.R.sun[4]); ctx.fillRect(X - 1, top - 4, 3, 2);
      for (let r = 0; r < cloth.height; r++) { const u = r / cloth.height, dx = Math.round(Math.sin(Wd.gph * 1.6 - u * 4 + ph) * (0.4 + u * 2.2) * (0.25 + wind) + wind * u * u * 6); ctx.drawImage(cloth, 0, r, cloth.width, 1, X + 1 + dx, top + 2 + r, cloth.width, 1); }
    };
    o.solids = [[x - 3, y - 3, x + 3, y + 1]];
  };
  // the brood's growth: a heap of egg sacs, glistening, their insides glowing, tendrils clutching the stone
  function makeGrowth(seed) {
    const w = 40, h = 30, P = painter(w, h), BV = P8("bio_violet"), BT = P8("bio_teal"), r = K.rng(seed), sacs = [];
    for (let k = 0; k < 5 + ((r() * 3) | 0); k++) sacs.push({ x: 8 + r() * 24, y: 12 + r() * 14, rx: 3 + r() * 4, ry: 3 + r() * 5 });
    sacs.sort((a, b) => a.y - b.y);
    for (let k = 0; k < 7; k++) { const a = r() * TAU, len = 10 + r() * 10; for (let s2 = 0; s2 < len; s2 += 0.5) P.set(w / 2 + Math.cos(a) * s2 + Math.sin(s2 * 0.5 + k) * 1.5, h - 6 + Math.sin(a) * s2 * 0.4, s2 > len - 3 ? BV[2] : BV[3]); }
    for (const q of sacs) for (let y = Math.floor(q.y - q.ry); y <= q.y + q.ry; y++) for (let x = Math.floor(q.x - q.rx); x <= q.x + q.rx; x++) {
      const u = (x + 0.5 - q.x) / q.rx, v = (y + 0.5 - q.y) / q.ry, d = u * u + v * v; if (d > 1) continue;
      const lit = -u * 0.5 - v * 0.6;
      let c = d > 0.72 ? BV[2] : lit > 0.45 ? BT[6] : d < 0.3 ? BT[5] : BT[4];
      if (lit > 0.7 && d < 0.5) c = BT[7];                                        // the wet gleam
      if (Math.abs(u) < 0.15 && v > 0 && v < 0.6) c = BV[3];                     // a shadow of the thing inside
      P.set(x, y, c);
    }
    return P.done(true);
  }
  function makeCocoon(big, torn) {
    const w = big ? 26 : 18, h = big ? 48 : 34, P = painter(w, h), BV = P8("bio_violet"), BT = P8("bio_teal"), K3 = P8("kapa");
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = (x + 0.5 - w / 2) / (w * 0.42), v = (y - h * 0.18) / (h * 0.78);
      if (y < h * 0.18) { if (Math.abs(x + 0.5 - w / 2 - Math.sin(y * 0.7) * 2) < 1 && (y & 1)) P.set(x, y, BV[3]); continue; }   // the strands it hangs by
      const hw = Math.sin(Math.min(1, Math.max(0, v)) * Math.PI) * 1.05; if (Math.abs(u) > hw || v < 0 || v > 1) continue;
      if (torn && Math.abs(u) < hw * 0.55 && v > 0.12 && v < 0.8) { P.set(x, y, BV[0]); continue; }
      const wrap = ((y * 0.9 + u * 6 + Math.sin(v * 9) * 2) % 4 + 4) % 4;
      let c = wrap < 1 ? BV[2] : u < -0.3 ? BV[5] : u < 0.25 ? BV[4] : BV[3];
      if (K.noise(x * 0.6, y * 0.6) > 0.72) c = BT[5];
      if (big && !torn && Math.abs(u) < 0.3 && Math.abs(v - 0.28) < 0.06) c = K3[3];   // a face, pale, under the silk
      P.set(x, y, c);
    }
    return P.done(true);
  }
  PR.growth = (p, L, o, x, y) => {
    const seed = ((x * 3 + y * 7) | 0) % 6, img = cached("growth" + seed, () => makeGrowth(seed)), ph = seed * 1.3;
    o.draw = (ctx, ox, oy, t, g) => { ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height + 4 - oy)); if (g) Level.glowAt(g, x - ox, y - 10 - oy, 40, "92,226,200", 0.28 + 0.12 * Math.sin(t * 1.6 + ph)); };
    o.solids = [[x - 12, y - 6, x + 12, y + 1]];
  };
  PR.cocoon = (p, L, o, x, y) => {
    const big = !!p.big;
    o.draw = (ctx, ox, oy, t, g) => {
      const torn = big && Gear.rescued("kakau"), img = cached("cocoon" + (big ? 1 : 0) + (torn ? "t" : ""), () => makeCocoon(big, torn)), sw = Math.sin(t * 0.9 + x) * (big ? 1 : 1.5);
      ctx.save(); ctx.translate(Math.round(x - ox), Math.round(y - img.height - 8 - oy)); ctx.rotate(sw * 0.03); ctx.drawImage(img, -img.width / 2, 0); ctx.restore();
      if (g) Level.glowAt(g, x - ox, y - img.height * 0.5 - 8 - oy, big ? 46 : 26, "180,130,255", (big && !torn ? 0.4 : 0.22) + 0.1 * Math.sin(t * 2 + x));
    };
  };
  PR.altar = (p, L, o, x, y) => { const img = cached("altar", () => R3.weathered(makeAltar(), 41)); o.draw = (ctx, ox, oy) => ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height + 2 - oy)); o.solids = [[x - 16, y - 8, x + 16, y + 1]]; };
  PR.kii = (p, L, o, x, y) => { const img = cached("kii" + (p.v || 0), () => R3.weathered(makeKii(p.v || 0), 9 + (p.v || 0))); o.draw = (ctx, ox, oy) => ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height + 2 - oy)); o.solids = [[x - 9, y - 6, x + 9, y + 1]]; };
  PR.colossus = (p, L, o, x, y) => {
    if (window.Friezes) {
      // the toppled head: a fire of offerings kept burning in its mouth
      const A = cached("colossus2", () => Friezes.colossus()), img = A.img, X0 = x - img.width / 2, Y0 = y - img.height + 6, FI = PAL.R.fire;
      o.draw = (ctx, ox, oy, t) => {
        ctx.drawImage(img, Math.round(X0 - ox), Math.round(Y0 - oy));
        const mx = Math.round(X0 + A.mouth[0] - ox), my = Math.round(Y0 + A.mouth[1] - oy);
        for (let k = 0; k < 7; k++) { const fh = 2 + ((t * 13 + k * 1.7) % 5), fx = mx - 4 + k + (k % 2 ? 0 : Math.sin(t * 9 + k)); ctx.fillStyle = PAL.css(FI[1]); ctx.fillRect(Math.round(fx), Math.round(my - fh), 1, Math.ceil(fh)); ctx.fillStyle = PAL.css(FI[3]); ctx.fillRect(Math.round(fx), Math.round(my - fh * 0.6), 1, Math.ceil(fh * 0.5)); if (fh > 4) { ctx.fillStyle = PAL.css(FI[4]); ctx.fillRect(Math.round(fx), Math.round(my - fh), 1, 1); } }
        if (Math.random() < 0.15) Combat.addPart({ x: X0 + A.mouth[0] + (Math.random() - 0.5) * 6, y: Y0 + A.mouth[1] - 4, vx: (Math.random() - 0.5) * 10, vy: -20 - Math.random() * 20, g: -5, life: 0.8, col: PAL.css(FI[4]), size: 1, kind: "ember", glow: true });
      };
      o.solids = [[x - img.width * 0.42, y - 14, x + img.width * 0.42, y + 2]];
      return;
    }
    const img = cached("colossus", () => makeColossus(P8("ruin"))); o.draw = (ctx, ox, oy) => ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height + 4 - oy)); o.solids = [[x - 30, y - 12, x + 30, y + 2]]; };
  PR.fallenkii = (p, L, o, x, y) => { const img = cached("fallen", () => makeFallen(P8("ruin"))); o.draw = (ctx, ox, oy) => ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height + 4 - oy)); o.solids = [[x - 24, y - 10, x + 24, y + 2]]; };
  PR.stele = (p, L, o, x, y) => { const img = cached("stele" + (p.v || 0), () => R3.weathered(makeStele(p.v || 0, P8("ruin")), 21 + (p.v || 0))); o.draw = (ctx, ox, oy) => ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height + 2 - oy)); o.solids = [[x - 6, y - 5, x + 6, y + 1]]; };
  PR.rubble = (p, L, o, x, y) => { const s = p.s || 0, seed = (x * 7 + y * 3) | 0, img = cached("rubble" + s + ":" + (seed % 5), () => R3.weathered(makeRubble(s, P8("ruin"), seed % 5), 31 + seed % 5)); o.draw = (ctx, ox, oy) => ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height + 3 - oy)); o.solids = [[x - img.width * 0.4, y - img.height * 0.4, x + img.width * 0.4, y + 1]]; };
  PR.hut = (p, L, o, x, y) => { const img = cached("hut" + (p.v || 0), () => makeHut(p.v || 0)); o.draw = (ctx, ox, oy) => { const X = Math.round(x - img.width / 2 - ox), Y = Math.round(y - img.height + 2 - oy); if (p.v) { ctx.save(); ctx.translate(X + img.width, Y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); ctx.restore(); } else ctx.drawImage(img, X, Y); }; o.solids = [[x - 24, y - 12, x + 24, y + 1]]; };
  PR.rack = (p, L, o, x, y) => { const img = cached("rack", makeRack); o.draw = (ctx, ox, oy) => ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height + 2 - oy)); o.solids = [[x - 16, y - 4, x + 16, y + 1]]; };
  PR.pahu = (p, L, o, x, y) => { const img = cached("pahu", makePahu); o.draw = (ctx, ox, oy) => ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height + 2 - oy)); o.solids = [[x - 6, y - 4, x + 6, y + 1]]; };
  PR.scrub = (p, L, o, x, y) => { const seed = (x * 3 + y) | 0; o.draw = (ctx, ox, oy, t) => drawScrub(ctx, x - ox, y - oy, o, t, seed); };
  PR.bones = PR.remains = (p, L, o, x, y) => {
    // what a fight left: a broken spear in the sand, a split calabash
    o.ground = true;
    o.draw = (ctx, ox, oy) => { const X = Math.round(x - ox), Y = Math.round(y - oy), KO = PAL.R.koa, GL = PAL.R.glyph; for (let k = 0; k < 14; k++) { ctx.fillStyle = css(k < 3 ? PAL.R.steel[2] : KO[k & 1 ? 3 : 4]); ctx.fillRect(X - 8 + k, Y - 2 + Math.round(k * 0.2), 1, 1); } ctx.fillStyle = css(GL[3]); ctx.fillRect(X + 4, Y + 2, 5, 2); ctx.fillStyle = css(GL[1]); ctx.fillRect(X + 4, Y + 4, 5, 1); ctx.fillRect(X + 9, Y + 1, 1, 2); };
  };

  // ================================================================== the life of the level
  R3.update = function (L, dt, t, heroes, api) {
    const R = L.r3; if (!R) return;
    const KU = R3.KIND && R3.KIND[L.def.ruins]; if (KU && KU.update) KU.update(L, dt, t, heroes || [], api || {});
    if (!L.r3life) initLife(L);
    const Lf = L.r3life;
    for (const d of Lf.devils) {
      d.life -= dt;
      if (d.life <= 0) { if (Math.random() < dt * 0.15) { const p = Lf.road[(Math.random() * Lf.road.length) | 0]; if (p) Object.assign(d, { x: p.x, y: p.y, life: 4 + Math.random() * 4, max: 8, a: Math.random() * TAU }); } continue; }
      d.a += (Math.random() - 0.5) * dt; d.x += (Math.cos(d.a) * 14 + (K.W ? K.W.x * 20 : 6)) * dt; d.y += Math.sin(d.a) * 8 * dt;
      if (!Level.walkable(d.x, d.y)) d.life = 0;
    }
    for (const s of Lf.sand) for (const g of s.grains) { g.y += g.v * dt; g.v += 160 * dt; if (g.y > s.y1) { g.y = s.y0 + Math.random() * 3; g.v = 10 + Math.random() * 20; g.x = s.x + (Math.random() - 0.5) * 2; } }
  };
  function initLife(L) {
    const R = L.r3, def = L.def, r = K.rng(def.title.length * 17), Lf = (L.r3life = { devils: [], sand: [], road: [], hawks: [] });
    for (let k = 0; k < 600 && Lf.road.length < 80; k++) { const x = r() * L.W, y = r() * L.H; if (Level.T_.walk(L.terr[(y | 0) * L.W + (x | 0)]) && L.terr[(y | 0) * L.W + (x | 0)] === 4) Lf.road.push({ x, y }); }
    if (def.ruins === "pass") {
      for (let k = 0; k < 3; k++) Lf.devils.push({ x: 0, y: 0, life: 0, a: 0 });
      // sand trickling over the lip of the north cliff, piling at its foot
      for (let k = 0; k < 400 && Lf.sand.length < 14; k++) {
        const x = (r() * L.W) | 0, y = (r() * L.H) | 0, i = y * L.W + x;
        if (L.terr[i] !== 1 || L.terr[i + L.W] === 1) continue;           // the foot of a face
        let top = y; while (top > 0 && L.terr[(top - 1) * L.W + x] === 1 && y - top < def.wallFace) top--;
        if (y - top < def.wallFace - 4) continue;
        Lf.sand.push({ x, y0: top + 2, y1: y + 2, grains: Array.from({ length: 10 }, () => ({ x, y: top + Math.random() * (y - top), v: 30 + Math.random() * 60 })) });
      }
      for (let k = 0; k < 2; k++) Lf.hawks.push({ cx: r() * L.W, cy: L.H * (0.3 + r() * 0.4), r: 120 + r() * 80, a: r() * TAU, sp: 0.18 + r() * 0.08 });
    }
  }
  // drawn on the ground layer, under everything that stands: (the halls' pools and brood light will go here)
  let poolCv = null, poolCx = null, poolIm = null;
  const LUT = new Uint32Array(256);
  function drawPools(ctx, L, ox, oy, LW, LH, t) {
    const R = L.r3; if (!R || !R.pools.length) return;
    // the colour table for this moment: the wash in three depths, and the strokes, where light runs along each
    // one toward its end, pulsing (teal strokes and, every other stroke, violet)
    const BT = PAL.packed.bio_teal, BV = PAL.packed.bio_violet;
    for (let b = 0; b < 256; b++) {
      if (!(b & 0x80)) { LUT[b] = BT[1 + ((b >> 5) & 3)]; continue; }
      const ph = b & 15, fam = (b >> 4) & 1, base = (b >> 5) & 3, wave = Math.sin((ph / 16) * TAU * 1.5 - t * 2.4 + fam * 2) * 0.5 + 0.5;
      const lv = 2 + base + Math.round(wave * 3.2);
      LUT[b] = (fam ? BV : BT)[Math.min(7, lv)];
    }
    LUT[255] = 0;
    for (const P of R.pools) {
      const x0 = Math.max(P.X0, Math.floor(ox)), y0 = Math.max(P.Y0, Math.floor(oy)), x1 = Math.min(P.X0 + P.PW, Math.ceil(ox + LW)), y1 = Math.min(P.Y0 + P.PH, Math.ceil(oy + LH));
      if (x1 <= x0 || y1 <= y0) continue;
      const w = x1 - x0, h = y1 - y0;
      if (!poolCv || poolCv.width < w || poolCv.height < h) { [poolCv, poolCx] = K.canvas(Math.max(w, 520), Math.max(h, 300)); poolIm = poolCx.createImageData(poolCv.width, poolCv.height); }
      const d = new Uint32Array(poolIm.data.buffer), PWc = poolCv.width;
      for (let y = 0; y < h; y++) { const src = (y0 - P.Y0 + y) * P.PW + (x0 - P.X0), dst = y * PWc; for (let x = 0; x < w; x++) d[dst + x] = LUT[P.idx[src + x]]; }
      poolCx.putImageData(poolIm, 0, 0, 0, 0, w, h);
      ctx.drawImage(poolCv, 0, 0, w, h, x0 - ox, y0 - oy, w, h);
    }
  }
  R3.KIND = R3.KIND || {};
  R3.drawGround = function (ctx, L, ox, oy, LW, LH, t) {
    if (L.def.ruins === "heart" && R3.heartGround && L.r3) R3.heartGround(ctx, L, ox, oy, LW, LH, t);
    if (L.def.ruins === "halls") drawPools(ctx, L, Math.floor(ox), Math.floor(oy), LW, LH, t);
    if (L.def.ruins === "glowcave" && R3.glowPools) R3.glowPools(ctx, L, Math.floor(ox), Math.floor(oy), LW, LH, t);
    const KG = R3.KIND && R3.KIND[L.def.ruins]; if (KG && KG.ground && L.r3) KG.ground(ctx, L, Math.floor(ox), Math.floor(oy), LW, LH, t);
    const Lf = L.r3life; if (!Lf) return;
    // shadows of the ropes and pennants overhead, and of the ʻio wheeling high above
    ctx.fillStyle = "rgba(14,10,20,0.16)";
    for (const rp of L.def.ropes || []) eachRopePoint(rp, t, (x, y, k, pen) => { const sx = x + 10, sy = y + 36; if (sx < ox - 4 || sx > ox + LW + 4 || sy < oy - 4 || sy > oy + LH + 4) return; ctx.fillRect(Math.round(sx - ox), Math.round(sy - oy), pen ? 3 : 1, pen ? 3 : 1); });
    for (const h of Lf.hawks) { const x = h.cx + Math.cos(h.a + t * h.sp) * h.r + 40, y = h.cy + Math.sin(h.a + t * h.sp) * h.r * 0.6 + 70; if (x > ox - 20 && x < ox + LW + 20 && y > oy - 20 && y < oy + LH + 20) { ctx.fillStyle = "rgba(14,10,20,0.14)"; ctx.fillRect(Math.round(x - 7 - ox), Math.round(y - oy), 15, 2); ctx.fillRect(Math.round(x - 2 - ox), Math.round(y - 1 - oy), 5, 4); } }
    // sand piled where it falls
    for (const s of Lf.sand) { const X = Math.round(s.x - ox), Y = Math.round(s.y1 - oy); if (X < -10 || X > LW + 10 || Y < -10 || Y > LH + 10) continue; ctx.fillStyle = css(PAL.R.sand[2]); ctx.fillRect(X - 3, Y, 7, 1); ctx.fillStyle = css(PAL.R.sand[3]); ctx.fillRect(X - 1, Y - 1, 3, 1); }
  };
  function eachRopePoint(rp, t, fn) {
    const [x0, y0, x1, y1] = rp, X0 = x0 * T, Y0 = y0 * T, X1 = x1 * T, Y1 = y1 * T, n = Math.ceil(Math.hypot(X1 - X0, Y1 - Y0) / 3), sag = 26 + Math.sin(t * 0.7 + x0) * 2;
    for (let k = 0; k <= n; k++) { const u = k / n, x = X0 + (X1 - X0) * u, y = Y0 + (Y1 - Y0) * u + Math.sin(u * Math.PI) * sag; fn(x, y, k, k % 4 === 2 && k > 1 && k < n - 1); }
  }
  // over everything: the ropes of pennants, sand trickling off the cliffs, dust devils, the ʻio
  R3.drawAir = function (ctx, L, ox, oy, t, LW, LH) {
    if (Enemies.drawWards) Enemies.drawWards(ctx, L, ox, oy, t, null);
    const KA = R3.KIND && R3.KIND[L.def.ruins]; if (KA && KA.air) KA.air(ctx, L, ox, oy, t, LW, LH);
    const Lf = L.r3life; if (!Lf) return;
    const KP = PAL.R.kapa, KO = PAL.R.koa, Wd = R3.wind(t), wind = Wd.w, cols = [KP[2], KP[3], PAL.R.obsidian[1], PAL.R.sun[3], KP[1]];
    for (const rp of L.def.ropes || []) {
      if (rp[4] === "charms") { if (R3.drawCharms) R3.drawCharms(ctx, rp, ox, oy, t, LW, LH); continue; }
      const minX = Math.min(rp[0], rp[2]) * T - 20, maxX = Math.max(rp[0], rp[2]) * T + 20, minY = Math.min(rp[1], rp[3]) * T - 10, maxY = Math.max(rp[1], rp[3]) * T + 50;
      if (maxX < ox || minX > ox + LW || maxY < oy || minY > oy + LH) continue;
      eachRopePoint(rp, t, (x, y, k, pen) => {
        const X = Math.round(x - ox), Y = Math.round(y - oy);
        // a twisted cord of olonā: two strands, light and dark, three pixels to a twist
        ctx.fillStyle = css(k % 3 === 0 ? KO[1] : KO[4]); ctx.fillRect(X, Y, 2, 1); ctx.fillStyle = css(KO[1]); ctx.fillRect(X, Y + 1, 2, 1);
        if (pen) {
          // a pennant of kapa hanging from the cord: a long triangle that streams downwind and snaps back,
          // its stamped pattern showing on the lit side
          const c = cols[(k >> 2) % cols.length], dark = shadeCss(c), len = 9 + Math.round(wind * 2), ph = Wd.ph * 2.2 + k * 1.3 + Math.sin(k * 0.7) * 0.8;
          for (let j = 0; j < len; j++) {
            const u = j / len, hw = 3.2 * (1 - u), sway = Math.sin(ph - u * 2.6) * (0.6 + u * 2.2) * (0.2 + wind * 0.9), px = X + 1 + sway * u + wind * u * 5, py = Y + 2 + j;
            for (let i = -hw; i <= hw; i += 1) { ctx.fillStyle = (Math.round(i + j) & 3) === 0 && i < 0 ? css(PAL.R.kapa[3]) : i < 0 ? css(c) : dark; ctx.fillRect(Math.round(px + i), Math.round(py), 1, 1); }
          }
        }
      });
    }
    // sand pouring off the lip of the cliff
    for (const s of Lf.sand) { if (s.x < ox - 4 || s.x > ox + LW + 4) continue; for (const g of s.grains) { if (g.y < oy - 2 || g.y > oy + LH + 2) continue; ctx.fillStyle = css(PAL.R.sand[g.v > 60 ? 3 : 2]); ctx.fillRect(Math.round(g.x - ox), Math.round(g.y - oy), 1, 2); } }
    // dust devils: a spinning column of sand that wanders down the road
    for (const d of Lf.devils) {
      if (d.life <= 0 || d.x < ox - 30 || d.x > ox + LW + 30) continue;
      const fade = Math.min(1, d.life, (d.max - d.life) * 0.8);
      for (let k = 0; k < 40; k++) { const h = (k / 40) * 30, a = t * 9 + k * 0.9, rr = 2 + h * 0.28, X = d.x + Math.cos(a) * rr - ox, Y = d.y - h + Math.sin(a) * rr * 0.3 - oy; if (H2(k, (t * 8) | 0, 1) > fade) continue; ctx.fillStyle = css(PAL.R.sand[k % 3 + 1]); ctx.fillRect(Math.round(X), Math.round(Y), 1, 1); }
    }
    // an ʻio (the Hawaiian hawk) wheeling far overhead
    for (const h of Lf.hawks) {
      const x = h.cx + Math.cos(h.a + t * h.sp) * h.r, y = h.cy + Math.sin(h.a + t * h.sp) * h.r * 0.6, X = Math.round(x - ox), Y = Math.round(y - oy);
      if (X < -20 || X > LW + 20 || Y < -20 || Y > LH + 20) continue;
      const flap = Math.sin(t * 3 + h.a) > 0.6 ? -1 : 0, D = PAL.R.koa[0];
      ctx.fillStyle = css(D); ctx.fillRect(X - 7, Y + flap, 5, 1); ctx.fillRect(X + 3, Y + flap, 5, 1); ctx.fillRect(X - 2, Y - 1, 5, 2); ctx.fillRect(X - 1, Y + 1, 3, 2);
      ctx.fillStyle = css(PAL.R.koa[2]); ctx.fillRect(X - 6, Y + 1 + flap, 3, 1); ctx.fillRect(X + 4, Y + 1 + flap, 3, 1);
    }
  };
  const shadeCache = new Map();
  function shadeCss(c) { const k = c.join(); let v = shadeCache.get(k); if (!v) { v = css([c[0] * 0.7 | 0, c[1] * 0.7 | 0, c[2] * 0.75 | 0]); shadeCache.set(k, v); } return v; }
  // ---- the world far below the heiau, seen past its edges: a jungle canopy so far down its trees are a few
  // pixels across, rivers glinting, the dark crack of the Obsidian Pass winding through it, all pushed into the
  // haze; banks of cloud drift between, nearer and quicker. It moves at a fraction of the ground's speed, so
  // the drop reads as real height.
  const FAR_K = 0.35;
  function farCanvas(L) {
    if (L.r3far) return L.r3far;
    const W = Math.ceil(L.W * FAR_K + 520), H = Math.ceil(L.H * FAR_K + 320), [c, ctx] = K.canvas(W, H), im = ctx.createImageData(W, H), d = new Uint32Array(im.data.buffer);
    const HZ = P8("haze"), PA = P8("palm"), FE = P8("fern"), O = P8("obsidian"), SA = P8("sand"), WS = P8("water_shallow");
    const river = (x, y) => Math.abs(y - (H * 0.62 + Math.sin(x / 90) * 40 + Math.sin(x / 37 + 2) * 14)) - 2.2;
    const pass = (x, y) => Math.abs(x - (W * 0.3 + Math.sin(y / 70) * 30 + Math.sin(y / 23) * 8)) - 3.4;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      // canopy: crowns 3-7px across, each lit on its upper-left, packed tight; clearings of lighter grass
      const cs = 5, gx = Math.floor(x / cs), gy = Math.floor(y / cs);
      let best = 9, id = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const sx = (gx + i + H2(gx + i, gy + j, 5) * 0.9) * cs, sy = (gy + j + H2(gx + i, gy + j, 6) * 0.9) * cs, r = 2 + H2(gx + i, gy + j, 7) * 2.6, dd = Math.hypot(x - sx, y - sy) / r; if (dd < best) { best = dd; id = (gx + i) * 31 + (gy + j); } }
      let col;
      const lit = best < 0.45 ? 2 : best < 0.8 ? 1 : 0, tone = H2(id, 3, 1);
      col = best < 1 ? [PA[2], PA[3], PA[4]][lit] : PA[1];
      if (tone > 0.85 && best < 1) col = [FE[2], FE[3], FE[4]][lit];
      const field = K.fbm(x / 120 + 7, y / 120, 3);
      if (field > 0.66) col = B(x, y) > 0 ? HZ[3] : HZ[2];                       // a clearing
      const rv = river(x, y); if (rv < 0) col = rv < -1.2 ? WS[3] : WS[1]; else if (rv < 1) col = SA[1];
      const ps = pass(x, y); if (ps < 0) col = ps < -2 ? O[0] : O[2]; else if (ps < 1.2) col = O[4];
      // the haze over all of it, thicker in drifts
      const hz = 0.2 + K.fbm(x / 160 + 3, y / 140, 2) * 0.3;
      col = mix(col, HZ[4], B(x, y) + 0.5 < 0.5 ? hz : hz * 0.75);
      d[y * W + x] = col;
    }
    ctx.putImageData(im, 0, 0);
    // cloud banks: soft heaps, painted once, drifting at their own pace
    const clouds = [];
    for (let k = 0; k < 7; k++) {
      const cw = 90 + ((H2(k, 1, 3) * 120) | 0), ch = 26 + ((H2(k, 2, 3) * 22) | 0), [cc, cx2] = K.canvas(cw, ch), ci = cx2.createImageData(cw, ch), cd = new Uint32Array(ci.data.buffer);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
        const u = (x / cw - 0.5) * 2, v = (y / ch - 0.6) * 2, puff = 1 - u * u - v * v * 1.6 + (K.fbm(x / 18 + k * 5, y / 14, 3) - 0.5) * 1.1;
        if (puff <= 0) continue;
        const top = y / ch < 0.5 - puff * 0.2;
        if (B(x, y) + 0.5 < Math.min(1, puff * 2.2)) cd[y * cw + x] = top ? HZ[5] : puff > 0.5 ? PAL.pk([226, 238, 232]) : HZ[4];
      }
      cx2.putImageData(ci, 0, 0); clouds.push({ c: cc, x: H2(k, 4, 3) * W, y: H2(k, 5, 3) * H, sp: 3 + H2(k, 6, 3) * 5 });
    }
    return (L.r3far = { c, W, H, clouds });
  }
  R3.drawFar = function (ctx, L, ox, oy, LW, LH, t) {
    if (L.def.ruins === "heart" && R3.heartFar) return R3.heartFar(ctx, L, ox, oy, LW, LH, t);
    if (!L.def.farWorld) return;      // (no level uses the parallax far world now: the heiau drops to a real jungle floor)
    const F = farCanvas(L), fx = Math.round(ox * FAR_K), fy = Math.round(oy * FAR_K);
    ctx.drawImage(F.c, fx, fy, LW, LH, 0, 0, LW, LH);
    for (const cl of F.clouds) {
      const X = ((cl.x + t * cl.sp * (K.W ? 0.6 + K.W.x : 1)) % (F.W + 200)) - 100 - ox * 0.6, Y = cl.y - oy * 0.6;
      const wx = ((X % (F.W)) + F.W) % F.W - 200;
      if (wx > LW || wx + cl.c.width < 0 || Y > LH || Y + cl.c.height < 0) continue;
      ctx.globalAlpha = 0.85; ctx.drawImage(cl.c, Math.round(wx), Math.round(Y)); ctx.globalAlpha = 1;
    }
  };
  R3.drawLight = function (g, L, ox, oy, t) {
    const R = L.r3; if (!R) return;
    // the sun over the great gate breathes faintly; it blazes once the gate's fight is won
    for (const d of R.decals) if (d.k === "facade" && d.sub === "great") { const x = d.x + d.w / 2 - ox, y = d.y + 12 - oy; if (x > -100 && x < 600 && y > -100 && y < 400) Level.glowAt(g, x, y, 40, "255,200,110", 0.18 + 0.06 * Math.sin(t * 1.3)); }
  };
})();
