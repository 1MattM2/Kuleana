// Section 5, the volcano (R3.KIND.magma), painted from the user's own sheets (js/magmaart.js, cut by
// tools/magmagen.py): basalt ground strewn with stones, the hexagonal tops of basalt columns, cooled crust,
// crust with lava at its edge, a lava field with crust plates floating on it, cave walls of fractured rock;
// columns, clusters, spires, boulders and scree for props.
// The fire lives: lava breathes and bubbles and its crust plates drift; it lights everything near it red.
// The hazards, each shown before it hurts:
//   lava       standing in it burns (a roll carries you over a channel unharmed); slag burns slowly
//   fissures   veins in the rock flare white-orange, then split open into a lane of fire for a few breaths
//   crust      the dark crust cracks under your weight (its cracks glow), sinks into the fire, cools again
//   ash        drafts sweep banks of ash through the tubes: the dark closes in except near the glow
//   glass      a roar shakes the ceiling: dust falls on the marked spots, then stalactites of black glass,
//              which stand where they fell for a while (cover, and in the way)
//   rockfall   boulders tumble down the slope from above (their dust and their shadow come first)
//   the summit near the crater: lava bombs, the wind pushing you off your line
(function () {
  const R3 = window.Ruins3, T = 32, H2 = K.hash2, B = (x, y) => PAL.bayer(x, y), TAU = Math.PI * 2;
  const pk = (r, g, b) => (255 << 24) | ((Math.max(0, Math.min(255, b)) | 0) << 16) | ((Math.max(0, Math.min(255, g)) | 0) << 8) | (Math.max(0, Math.min(255, r)) | 0);
  const shade = (v, f) => pk((v & 255) * f, ((v >>> 8) & 255) * f, ((v >>> 16) & 255) * f);
  const mixc = (c, r2, g2, b2, a) => { const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255; return pk(r + (r2 - r) * a, g + (g2 - g) * a, b + (b2 - b) * a); };
  const LAVA = ["#3a0806", "#7a1a0a", "#c8400e", "#f07a1e", "#ffc04a", "#fff2b0"];
  let TX = null;
  function art() {
    if (TX) return TX;
    const A = window.MAGMA_ART, AL = A.ALPHA; TX = {};
    for (const n in A) { if (n === "ALPHA") continue; const d = A[n], o = new Uint32Array(d.w * d.h); for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { const ch = d.rows[y][x]; if (ch === ".") continue; const q = d.pal[AL.indexOf(ch)]; o[y * d.w + x] = pk(q[0], q[1], q[2]); } TX[n] = { w: d.w, h: d.h, d: o }; }
    return TX;
  }
  const tex = (t, x, y, fx, fy) => { const xx = ((x % t.w) + t.w) % t.w, yy = ((y % t.h) + t.h) % t.h; return t.d[(fy ? t.h - 1 - yy : yy) * t.w + (fx ? t.w - 1 - xx : xx)]; };
  const W_ = (at, x, y) => Level.T_.isWet(at(x, y));
  // how far into the fire a point is (negative: how far from it), ragged along its shore
  function fireField(x, y, at) {
    const wet = W_(at, x, y); let d = 12;
    for (let r = 2; r <= 12; r += 2) if (W_(at, x + r, y) !== wet || W_(at, x - r, y) !== wet || W_(at, x, y + r) !== wet || W_(at, x, y - r) !== wet || W_(at, x + r * 0.7, y + r * 0.7) !== wet || W_(at, x - r * 0.7, y - r * 0.7) !== wet) { d = r; break; }
    return (wet ? d : -d) + (K.noise(x / 9 + 7, y / 9) - 0.5) * 8;
  }
  // the fire itself, painted as the sheet's lava tile is: plates of dark crust drifting on it, glowing seams
  // between them that widen into open fire; slag (the shallows) mostly crusted, dull
  const LV = [[34, 10, 8], [62, 20, 12], [92, 34, 18], [150, 46, 14], [214, 86, 22], [244, 146, 44], [255, 206, 96], [255, 240, 180]];
  function worley(x, y, s) {
    const gx = Math.floor(x / s), gy = Math.floor(y / s); let f1 = 1e9, f2 = 1e9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = (gx + i + H2(gx + i, gy + j, 41)) * s, cy = (gy + j + H2(gx + i, gy + j, 42)) * s, d = Math.hypot(x - cx, y - cy); if (d < f1) { f2 = f1; f1 = d; id = (gx + i) * 7919 + (gy + j); } else if (d < f2) f2 = d; }
    return [f1, f2, id];
  }
  // (remade) everything is built from structure in world space, so it never repeats and lines up across tiles:
  // cells of a Voronoi pattern for stones, plates and pillows; hexes for the column tops; fracture planes for walls
  // (each pattern keeps the nine seeds round the last cell it was asked about: neighbouring pixels share them)
  const cellCache = {};
  function cell(x, y, s, seed) {
    const gx = Math.floor(x / s), gy = Math.floor(y / s), key = s * 1000 + seed; let C2 = cellCache[key];
    if (!C2) C2 = cellCache[key] = { gx: 1e9, gy: 1e9, sx: new Float32Array(9), sy: new Float32Array(9), id: new Float64Array(9) };
    if (C2.gx !== gx || C2.gy !== gy) { C2.gx = gx; C2.gy = gy; let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++, n++) { C2.sx[n] = (gx + i + 0.15 + H2(gx + i, gy + j, seed) * 0.7) * s; C2.sy[n] = (gy + j + 0.15 + H2(gx + i, gy + j, seed + 1) * 0.7) * s; C2.id[n] = (gx + i) * 7919 + (gy + j) * 104729; } }
    let f1 = 1e9, f2 = 1e9, id = 0, dx = 0, dy = 0;
    for (let n = 0; n < 9; n++) { const ex = x - C2.sx[n], ey = y - C2.sy[n], d = Math.sqrt(ex * ex + ey * ey); if (d < f1) { f2 = f1; f1 = d; id = C2.id[n]; dx = ex; dy = ey; } else if (d < f2) f2 = d; }
    return { f1, f2, id, dx, dy };
  }
  const BAS = [[14, 13, 17], [24, 22, 28], [35, 32, 39], [48, 44, 52], [63, 58, 67], [80, 74, 83], [100, 94, 102]];
  const RUSTB = [[34, 22, 18], [52, 34, 26], [70, 48, 36], [90, 64, 46]];
  const ASHB = [[44, 42, 46], [62, 60, 64], [82, 80, 82], [104, 100, 100]];
  const ramp = (R, l, x, y) => { const k = Math.max(0, Math.min(R.length - 1, Math.round(l * (R.length - 1) + B(x, y) * 0.7))); const c = R[k]; return pk(c[0], c[1], c[2]); };
  // (remade again) the big ground: smooth sheet basalt, a flow that set where it lay. Its surface rolls in long low
  // waves (the folds it pushed up as it crept), the waves wandering in direction and spacing; their crests catch the
  // light from the top-left with a dull sheen, their troughs fold into a thin dark crease. A crack across it now and
  // then, a loose stone or two, a broad swell under it all. Nothing cobbled
  function basaltAt(x, y, darker) {
    // each lobe of the flow (a big cell) crept its own way; where two lobes met, a seam
    const lb = cell(x + (K.noise(x / 40, y / 40) - 0.5) * 30, y + (K.noise(x / 40 + 8, y / 40) - 0.5) * 30, 170, 301), fa = H2(lb.id, 1, 7) * Math.PI, ca = Math.cos(fa), sa = Math.sin(fa);
    const lx = lb.dx, ly = lb.dy, u = lx * ca + ly * sa + K.noise(x / 70 + 2, y / 70) * 46 + K.noise(x / 23, y / 23 + 5) * 7, v = -lx * sa + ly * ca;
    const ph = (u / (22 + H2(lb.id, 2, 7) * 10)) * TAU + Math.sin(v / 70) * 1.2;
    const sn = Math.sin(ph), cs = Math.cos(ph), face = cs * (0.55 * ca + 0.75 * sa);
    // a lit slope where the wave faces the light (rounded, so the crest is broad and the trough narrow); the swell
    // under it all lit the same way
    let l = 0.36 + Math.sign(face) * Math.pow(Math.abs(face), 0.7) * 0.2 + sn * 0.06 + (K.noise(x / 56, y / 56) - K.noise((x + 5) / 56, (y + 6) / 56)) * 2.2 + (K.noise(x / 75 + 20, y / 75) - 0.5) * 0.12 - darker;
    if (sn < -0.975) l -= 0.1;                                             // the crease in the trough
    const lseam = lb.f2 - lb.f1; if (lseam < 2.2) return ramp(BAS, lseam < 1 ? 0.03 : 0.5, x, y);   // where two lobes met: a crack, its lit lip
    if (lseam < 6) l -= (6 - lseam) * 0.025;
    // a crack, wandering across a few waves
    const ck = cell(x + (K.noise(x / 8, y / 8) - 0.5) * 5, y + (K.noise(x / 8 + 3, y / 8) - 0.5) * 5, 52, 63);
    if (ck.f2 - ck.f1 < 0.9 && K.noise(x / 26 + 7, y / 26) > 0.5) return ramp(BAS, 0.04, x, y);
    // a loose stone
    const p = cell(x, y, 11, 77);
    if (p.f1 < 2.2 && H2(p.id, 1, 3) > 0.94) return ramp(BAS, 0.45 - (p.dx + p.dy) * 0.12, x, y);
    if (p.f1 < 3 && H2(p.id, 1, 3) > 0.94 && p.dx + p.dy > 0) l -= 0.12;   // its shadow
    let c = ramp(BAS, l, x, y);
    if (face > 0.12 && sn > -0.2) c = mixc(c, 128, 132, 150, 0.1 + (sn - 0.6) * 0.3);   // the sheen on a crest
    const rust = K.noise(x / 48 + 60, y / 48);
    if (rust > 0.74) c = mixc(c, 96, 58, 38, Math.min(0.25, (rust - 0.74) * 2));
    return c;
  }
  // hexagonal column tops (flat-topped hexes), each its own height: the higher ones show a sliver of their side
  function hexAt(x, y) {
    const s = 13, h = s * Math.sqrt(3) / 2; let best = null, bd = 1e9;
    const qx = Math.floor(x / (s * 1.5)); for (let i = qx - 1; i <= qx + 1; i++) { const off = (i & 1) ? h : 0, cy0 = Math.floor((y - off) / (2 * h)); for (let j = cy0 - 1; j <= cy0 + 1; j++) { const cx = i * s * 1.5, cy = j * 2 * h + off, d = Math.hypot(x - cx, y - cy); if (d < bd) { bd = d; best = [cx, cy, i, j]; } } }
    const [cx, cy, i, j] = best, dx = x - cx, dy = y - cy, ht = H2(i, j, 81), lift = ht > 0.7 ? 3 : ht > 0.4 ? 1.5 : 0;
    const ax = Math.abs(dx), ay = Math.abs(dy + lift), edge = Math.max(ax * 0.866 + ay * 0.5, ay) / h;
    if (dy > h - lift * 2 && dy > 0) return ramp(BAS, 0.12, x, y);         // its side, in shadow
    if (edge > 0.9) return ramp(BAS, edge > 0.96 ? 0.02 : (dx + dy < 0 ? 0.62 : 0.2), x, y);
    let l = 0.4 + (ht - 0.5) * 0.18 - (dx + dy) / s * 0.06;
    if (Math.abs(K.noise(x / 6 + i, y / 6 + j) - 0.5) < 0.03) l -= 0.18;   // a crack across its face
    return ramp(BAS, l, x, y);
  }
  // pahoehoe: ropy pillows of cooling crust, stretched along the flow, wrinkled across it, warm in their seams
  const CRU = [[18, 10, 10], [30, 18, 16], [44, 26, 22], [60, 38, 30], [80, 52, 40]];
  function crustAt2(x, y) {
    const fa = K.noise(x / 120, y / 120) * TAU, ca = Math.cos(fa), sa = Math.sin(fa), u = x * ca + y * sa, v = -x * sa + y * ca;
    const c = cell(u / 1.6, v, 11, 91), seam = c.f2 - c.f1;
    if (seam < 1.2) return seam < 0.6 ? pk(150, 46, 16) : pk(70, 24, 12);
    const rope = Math.sin((u / 1.6 - c.dx) * 1.4) * 0.07;
    const l = 0.48 - (c.dx * 0.5 + c.dy) / 9 * 0.25 - c.f1 / 9 * 0.18 + rope + (H2(c.id, 2, 4) - 0.5) * 0.12;
    return ramp(CRU, l, x, y);
  }
  // the fire: molten rock flowing in ropy bands under plates of dark crust (domed, their rims glowing orange,
  // white-hot in the seams); the plates crowd the shallows (slag) and open in the deep
  const LV2 = [[60, 12, 6], [140, 36, 10], [210, 80, 18], [244, 132, 34], [255, 190, 72], [255, 230, 150], [255, 250, 220]];
  const PL = [[16, 8, 8], [30, 14, 10], [48, 22, 14], [70, 34, 20], [96, 50, 28]];
  function lavaAt(t, f, x, y) {
    const fa = K.noise(x / 160 + 9, y / 160) * TAU, u = x * Math.cos(fa) + y * Math.sin(fa), v = -x * Math.sin(fa) + y * Math.cos(fa);
    const band = Math.sin(v * 0.32 + K.noise(u / 30, v / 30) * 6) * 0.5 + 0.5;
    const molten = 0.22 + band * 0.22 + Math.min(1, f / 12) * 0.12 + (K.noise(x / 14, y / 14) > 0.7 ? 0.14 : 0);
    const coverage = (t === 11 ? 0.92 : t === 12 ? 0.78 : 0.6) + (K.noise(x / 60, y / 60) - 0.5) * 0.3 - Math.min(0.15, f * 0.01);
    const c = cell(x + (K.noise(x / 25, y / 25) - 0.5) * 8, y + (K.noise(x / 25 + 4, y / 25) - 0.5) * 8, 20, 23), seam = c.f2 - c.f1;
    const plated = H2(c.id, 4, 4) < coverage;
    if (plated && seam > 1.6) {
      const rim = Math.min(1, (seam - 1.6) / 2.4);
      if (rim < 0.3) return ramp(LV2, 0.42 - rim * 0.8, x, y);             // its glowing rim
      const l = 0.5 - (c.dx + c.dy) / 17 * 0.22 - c.f1 / 17 * 0.2 + (H2(c.id, 6, 2) - 0.5) * 0.15;
      return ramp(PL, l, x, y);
    }
    if (plated && seam <= 1.6) return ramp(LV2, seam < 0.8 ? 0.72 : 0.55, x, y);   // a seam between plates, hottest in its middle
    return ramp(LV2, molten, x, y);                                        // open fire
  }
  function floorAt(R, t, x, y, at) {
    const ff = fireField(x, y, at);
    if (ff > 0) return lavaAt(t, ff, x, y);
    let c;
    if (t === 8) {
      // steps cut into the mountain: each a lit nosing, a tread of dark basalt worn smoother in its middle, a
      // shadowed riser; cheeks of columnar basalt where the stair meets the rock either side
      let eL = 99, eR = 99; for (let d = 1; d <= 6; d++) { if (eL === 99 && at(x - d, y) !== 8) eL = d; if (eR === 99 && at(x + d, y) !== 8) eR = d; }
      if (eL <= 5 || eR <= 5) { const o = Math.min(eL, eR); return ramp(BAS, o === 1 ? 0.02 : o === 2 ? 0.55 : 0.32 + (H2(x >> 3, y >> 3, 5) - 0.5) * 0.15 - ((y % 10) === 0 ? 0.2 : 0), x, y); }
      const ly = ((y % 8) + 8) % 8, wear = 1 - Math.min(1, Math.min(eL, eR) / 14);
      c = ly === 0 ? ramp(BAS, 0.66, x, y) : ly === 1 ? ramp(BAS, 0.5, x, y) : ly >= 6 ? ramp(BAS, ly === 7 ? 0.04 : 0.12, x, y) : ramp(BAS, 0.3 - wear * 0.08 + (K.noise(x / 3, y / 3) - 0.5) * 0.2 + (H2(x >> 2, y >> 3, 9) > 0.93 ? -0.15 : 0), x, y);
      if (at(x, y - 1) === 1 || at(x, y - 3) === 1) c = shade(c, 0.55);
      return c;
    }
    if (t === 15) c = crustAt2(x, y);
    else if (t === 14) c = hexAt(x, y);
    else { c = basaltAt(x, y, 0); if (t === 18) { const a = K.fbm(x / 22, y / 22, 3) + B(x, y) * 0.1; c = mixc(c, 112, 106, 104, a > 0.58 ? 0.45 : a > 0.48 ? 0.25 : 0.0); } }
    // the shore: scorched and crusted, warm close to the fire
    if (ff > -3) c = mixc(crustAt2(x, y), 255, 120, 40, 0.18 * (1 + ff / 3));
    else if (ff > -8) c = mixc(c, 70, 24, 14, 0.3 * (1 + (ff + 3) / 5));
    if (at(x, y - 1) === 1 || at(x, y - 3) === 1) c = shade(c, 0.55);
    return c;
  }
  // the cliff walls (remade again, after the old sheet's): rock fractured into long angular shards leaning this way and
  // that, each a flat facet catching the light by its own angle, black cracks between, a lit edge where a shard
  // stands proud; darker toward the foot. Computed in world space, so faces line up across tiles
  function wallAt(R, x, y, d, F, at) {
    if (d <= F && at(x, y + d) !== 0) {
      if (d <= 1) return pk(8, 7, 10);
      const top = F - d, fy = top / F;
      const rx = x + (K.noise(x / 3, y / 3) - 0.5) * 1.6 + (K.noise(x / 50, y / 50) - 0.5) * 22;
      const c = cell(rx + y * 0.3, y * 0.5, 13, 171), seam = c.f2 - c.f1;
      const gx = H2(c.id, 1, 5) - 0.5, gy = H2(c.id, 2, 5) - 0.5;
      let l = 0.34 + (H2(c.id, 3, 5) - 0.5) * 0.26 + (gx * c.dx + gy * c.dy) / 13 * 0.7 - fy * 0.24;
      if (seam < 0.75) l = 0.02;                                           // a crack between shards
      else if (seam < 1.7 && c.dx < 0) l += 0.16;                          // a shard's edge standing proud
      else if (seam < 1.5) l -= 0.1;
      if (top < 3) l += 0.2;                                               // the lit rim at the top of the face
      let k = ramp(BAS, l, x, y); if (d < 8) k = shade(k, 0.6 + d * 0.05);
      const [L1, T1] = R.lightAt ? R.lightAt(x, y + d) : [1, 0]; return light(k, L1, T1, x, y, R);
    }
    if (at(x, y + 1) !== 1 || at(x, y + 2) !== 1) return pk(58, 50, 52);
    return topAt(x, y);
  }
  // the tops of the rock (higher than any path): the ends of basalt columns, seen from above. A hex lattice with its
  // centres jittered, so the joints make the irregular, mostly six-sided paving real columns break into; the
  // coordinates roughened at a fine scale so every joint zig-zags and every edge is chipped. Each column its own
  // height (the taller show their shadowed side to the south), cracked across, ash settled on the lowest
  const hxC = { gx: 1e9, r: 1e9, sx: new Float32Array(36), sy: new Float32Array(36), id: new Float64Array(36) };
  function hexCell(x, y, s, seed) {
    const h = s * 0.866, r0 = Math.floor(y / h), gx = Math.floor(x / s);
    if (hxC.gx !== gx || hxC.r !== r0) {
      hxC.gx = gx; hxC.r = r0; let n = 0;
      for (let r = r0 - 1; r <= r0 + 1; r++) { const off = (r & 1) ? s / 2 : 0; for (let c = gx - 2; c <= gx + 1; c++, n++) { hxC.sx[n] = (c + 0.5) * s + off + (H2(c, r, seed) - 0.5) * s * 0.26; hxC.sy[n] = (r + 0.5) * h + (H2(c, r, seed + 1) - 0.5) * h * 0.26; hxC.id[n] = c * 7919 + r * 104729; } }
    }
    let f1 = 1e9, f2 = 1e9, id = 0, dx = 0, dy = 0;
    for (let n = 0; n < 12; n++) { const ex = x - hxC.sx[n], ey = y - hxC.sy[n], d = Math.sqrt(ex * ex + ey * ey); if (d < f1) { f2 = f1; f1 = d; id = hxC.id[n]; dx = ex; dy = ey; } else if (d < f2) f2 = d; }
    return { f1, f2, id, dx, dy };
  }
  function topAt(x, y) {
    const jx = x + (K.noise(x / 3.5, y / 3.5) - 0.5) * 2, jy = y + (K.noise(x / 3.5 + 9, y / 3.5) - 0.5) * 2;
    const c = hexCell(jx, jy, 17, 151), seam = c.f2 - c.f1, ht = H2(c.id, 5, 7), lift = ht > 0.72 ? 3 : ht > 0.38 ? 1.6 : 0.4;
    if (seam < 1.05) return ramp(BAS, 0.0, x, y);                          // the joint, black
    if (c.dy > 0 && c.dy > Math.abs(c.dx) * 0.35 && seam < 1.05 + lift * 1.3) return ramp(BAS, ((x + (c.id & 3)) % 3 === 0 ? 0.04 : 0.11) + lift * 0.01, x, y);   // its side, in shadow
    const lit = c.dx * 0.6 + c.dy;
    let l = 0.3 + (ht - 0.5) * 0.26 + (H2(c.id, 8, 1) - 0.5) * 0.1 + (K.noise(x / 5, y / 5) - 0.5) * 0.08;   // flat: one tone, a little grain
    if (seam < 2.6 && lit < 0) l += 0.22; else if (seam < 2 && lit > 0) l -= 0.08;                                    // its lit rim
    if (seam < 2.8 && H2(jx >> 1, jy >> 1, 11) > 0.86) l -= 0.15;          // chips broken from the edge
    if (H2(c.id, 2, 2) > 0.6) { const an = H2(c.id, 3, 3) * Math.PI; if (Math.abs(c.dx * Math.sin(an) - c.dy * Math.cos(an)) < 0.55 + K.noise(x / 2, y / 2) * 0.4) l -= 0.2; }   // a crack across it
    if (H2(x >> 2, y >> 2, 3) > 0.9988) return pk(120, 44, 20);           // a cinder still red
    const ash = K.fbm(x / 34 + 3, y / 34, 2);
    if (ht < 0.38 && ash > 0.52) return ramp(ASHB, 0.12 + l * 0.7, x, y);  // ash settled on the lowest
    return ramp(H2(c.id, 9, 9) > 0.95 ? RUSTB : BAS, l, x, y);
  }
  // ================================================================== the ascent's views
  // Below the trail the mountain's own cliff drops away (columnar basalt, hazing as it falls); beyond it, far below,
  // the land the fire has had: rivers of lava winding to the sea with a red heat round them, black sheets of new
  // pahoehoe with a silver sheen, plains of grey ash rippled by the wind, burnt forest (rust-brown earth, black char,
  // pale rings of ash where trees stood) and cinder cones. All of it a little lost in the smoke between.
  const HAZE = [72, 54, 50];
  // (remade, after the user's note that the far plain gave no sense of scale) Below the cliff the mountain goes on
  // down, physically there: terraces of dark rock stepping away from the trail, each a shelf of the volcano's floor
  // (dark obsidian seamed with glowing cracks, as under the Sanctum) and at its foot a step of cliff down to the
  // next. The lower a terrace, the smaller its stones and the deeper in the smoke. Rivers of lava run down the slope,
  // pouring over every step in a fall; burnt trees and boulders on the shelves, sized for how far down they are,
  // give the drop its scale.
  const OBS = [[8, 6, 10], [16, 13, 18], [26, 22, 28], [38, 33, 40], [52, 46, 54], [70, 62, 70]];
  const SMOKE = [30, 16, 16];
  const PER = 84;
  // how far down the mountain a point of the drop is: its distance from the nearest rock of the trail (a distance
  // field over the level's tiles, found once, read smoothly between tile centres), less the cliff under the trail.
  // So the terraces ring the mountain like the contours of its flanks
  function dfield(def) {
    if (def._df) return def._df; const M = def.map, tw = M[0].length, th = M.length, D = new Float32Array(tw * th).fill(1e9), Q = [];
    for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) if (M[y][x] !== " ") { D[y * tw + x] = 0; Q.push(y * tw + x); }
    for (let pass = 0; pass < 2; pass++) for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const i = y * tw + x; let d = D[i];   // (a two-pass chamfer)
      const nb = pass === 0 ? [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.414], [1, -1, 1.414]] : [[1, 0, 1], [0, 1, 1], [1, 1, 1.414], [-1, 1, 1.414]];
      for (const [dx, dy, w] of nb) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= tw || Y >= th) continue; d = Math.min(d, D[Y * tw + X] + w); } D[i] = d; }
    for (let pass = 0; pass < 2; pass++) for (let y = th - 1; y >= 0; y--) for (let x = tw - 1; x >= 0; x--) { const i = y * tw + x; let d = D[i];
      const nb = pass === 0 ? [[1, 0, 1], [0, 1, 1], [1, 1, 1.414], [-1, 1, 1.414]] : [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.414], [1, -1, 1.414]];
      for (const [dx, dy, w] of nb) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= tw || Y >= th) continue; d = Math.min(d, D[Y * tw + X] + w); } D[i] = d; }
    Object.defineProperty(def, "_df", { value: { D, tw, th }, enumerable: false }); return def._df;
  }
  function depthAt(def, x, y, k) {
    const F = dfield(def), fx = Math.max(0, Math.min(F.tw - 1.001, x / T - 0.5)), fy = Math.max(0, Math.min(F.th - 1.001, y / T - 0.5)), x0 = fx | 0, y0 = fy | 0, u = fx - x0, v = fy - y0, D = F.D, w = F.tw;
    const d = (D[y0 * w + x0] * (1 - u) + D[y0 * w + x0 + 1] * u) * (1 - v) + (D[(y0 + 1) * w + x0] * (1 - u) + D[(y0 + 1) * w + x0 + 1] * u) * v;
    return Math.max(k < 250 ? k : 0, d * T + 16);
  }
  function slopeAt(x, y, k, CL) {
    const dk = Math.max(0, k - CL), off = (K.noise(x / 70, 3.3) - 0.5) * 46 + (K.noise(x / 15, 9.1) - 0.5) * 6, q = Math.max(0, dk + off), n = Math.floor(q / PER), sc = 1 + Math.min(n, 7) * 0.32;
    const FH = Math.round(18 / sc) + 3, s2 = q - n * PER;
    return { n, sc, s: s2, FH, face: s2 >= PER - FH, fs: s2 - (PER - FH), dk };
  }
  // the rivers: one down each ~260px of the slope (not every one), meandering
  function rivX(c, y) { return c * 260 + 130 + (H2(c, 1, 77) - 0.5) * 90 + Math.sin(y / 70 + c * 2.1) * 22 + (K.noise(y / 160, c * 7.3) - 0.5) * 80; }
  function riverD(x, y) { let best = 1e9, cx0 = 0; const c0 = Math.round((x - 130) / 260); for (let c = c0 - 1; c <= c0 + 1; c++) { if (H2(c, 0, 77) < 0.4) continue; const cx = rivX(c, y), d = Math.abs(x - cx); if (d < best) { best = d; cx0 = cx; } } return best; }
  function slope(x, y, k, CL) {
    const S = slopeAt(x, y, k, CL), sc = S.sc, X = x * sc + S.n * 977, Y = y * sc + S.n * 613, rd = riverD(x, y) * sc, W2 = 12;
    let c;
    if (S.face) {
      // the step down: a lit lip, then the rock dropping in joints, darker at its foot; a lava fall where a river goes over
      const fs = S.fs, fy = fs / S.FH;
      if (rd < W2 * 0.75) { const st = K.noise(x * sc / 2, y / 7); c = ramp(LV2, 0.75 - fy * 0.4 + (st - 0.5) * 0.4, x, y); }
      else {
        const col = Math.floor((X + K.noise(X / 20, 1) * 10) / 7);
        let l = fs < 1.5 ? 0.62 : 0.38 - fy * 0.3 + (H2(col, 3, 5) - 0.5) * 0.16; if ((((X + K.noise(X / 20, 1) * 10) / 7) % 1) > 0.86) l -= 0.18;
        c = ramp(BAS, l, x, y);
        if (rd < W2 * 2.6) c = mixc(c, 255, 110, 40, (1 - rd / (W2 * 2.6)) * 0.45);
      }
    } else {
      if (rd < W2 * 0.5) { const core = 1 - rd / (W2 * 0.5); c = ramp(LV2, 0.3 + core * 0.45 + (K.noise(X / 6, Y / 18) - 0.5) * 0.2, x, y); }
      else if (rd < W2) c = ramp(PL, 0.25 + (K.noise(X / 3, Y / 3) - 0.5) * 0.4, x, y);   // its levee of black crust
      else {
        // the shelf: dark obsidian broken into slabs (each its own tone, lit along its top-left edge, shadowed
        // along its bottom-right), grit between; boulders sitting on it, each with its shadow
        const sl = cell(X + (K.noise(X / 12, Y / 12) - 0.5) * 6, Y, 26, 431), sd = sl.f2 - sl.f1;
        let l = 0.32 + (H2(sl.id, 2, 9) - 0.5) * 0.22 + (K.noise(X / 3, Y / 3) - 0.5) * 0.06;
        if (sd < 1.1) l = 0.05; else if (sd < 2.6) l += sl.dx + sl.dy < 0 ? 0.16 : -0.12;
        const bk = cell(X, Y, 40, 433), big = H2(bk.id, 1, 2) > 0.5, br = 4 + H2(bk.id, 4, 2) * 4;
        if (big && bk.f1 < br) l = 0.52 - (bk.dx + bk.dy) / br * 0.28 - bk.f1 / br * 0.1;
        else if (big && bk.dx > 0 && bk.dy > 0 && bk.f1 < br * 1.8 && Math.abs(bk.dx - bk.dy) < br * 0.8) l -= 0.18;
        c = ramp(OBS, l, x, y);
        const cr = K.noise(X / 26, Y / 26), m = K.fbm(X / 70 + 3, Y / 70, 2);
        if (Math.abs(cr - 0.5) < 0.014 && m > 0.5) c = ramp(LV2, Math.abs(cr - 0.5) < 0.006 ? 0.45 : 0.22, x, y);
        if (S.s < 10) c = shade(c, 0.55 + S.s * 0.045);                          // in the shadow of the step above
        if (S.n === 0 && S.dk < 40) c = shade(c, 0.6 + S.dk * 0.01);              // and of the mountain
        if (rd < W2 * 3) c = mixc(c, 255, 96, 36, (1 - rd / (W2 * 3)) * 0.4);   // the heat round a river
      }
    }
    return mixc(shade(c, 0.82), SMOKE[0], SMOKE[1], SMOKE[2], Math.min(0.66, 0.2 + S.n * 0.08 + S.dk / 3000));
  }
  function vistaVoid(R, x, y, k, at) {
    const CL = R.def.cliff || 120;
    // the flanks of a spur or ledge beside the drop
    // the flanks of a spur or ledge beside the drop: its rock wall falling away sideways, lit at its lip, into shadow
    for (let dd = 1; dd <= 12; dd++) if (at(x - dd, y) > 1 || at(x + dd, y) > 1) { if (dd === 1) return pk(8, 7, 10); const jt = (((y + H2(x >> 2, 1, 5) * 9) | 0) % 11) === 0; return mixc(ramp(BAS, (dd === 2 ? 0.55 : 0.34 - dd * 0.022) - (jt ? 0.12 : 0) + (K.noise(x / 2, y / 5) - 0.5) * 0.12, x, y), SMOKE[0], SMOKE[1], SMOKE[2], dd * 0.03); }
    if (k <= CL) {
      // the mountain's cliff under the trail: columns of basalt dropping away, joints, hazing toward the foot
      if (k <= 1) return pk(8, 7, 10);
      const f = k / CL, wv = x + (K.noise(x / 40, (y - k) / 60) - 0.5) * 6, colW = 8 + H2(Math.floor(wv / 8), 3, 71) * 5, col = Math.floor(wv / colW), fx = (wv - col * colW) / colW;
      let l = 0.42 + (0.5 - fx) * 0.3 - f * 0.25 + (H2(col, 5, 72) - 0.5) * 0.12;
      if (fx < 0.08) l += 0.15; else if (fx > 0.9) l = 0.05;
      if (Math.abs((((y) * 0.05 + H2(col, 7, 73) * 3) % 1) - 0.5) < 0.025) l = 0.07;
      if (k < 4) l = 0.66;
      let c = ramp(BAS, l, x, y);
      if (k > CL - 14) c = ramp(BAS, 0.18 + (K.noise(x / 3, y / 3) - 0.5) * 0.4, x, y);   // the talus at its foot
      return mixc(c, HAZE[0], HAZE[1], HAZE[2], Math.min(0.55, f * 0.6));
    }
    return slope(x, y, depthAt(R.def, x, y, k), CL);
  }
  // the lowlands, alive: the rivers' surfaces crawling, smoke rising from them and from the cones and drifting
  // with the wind, the burnt trees standing
  function initLow(L) {
    const O = (L.low = { riv: [], falls: [], snags: [], plumes: [], embers: [] }), r = K.rng(911), W = L.W, Hh = L.H, CL = L.def.cliff || 120;
    const far = (x, y) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= Hh) return null; const i = y * W + x; return L.terr[i] === 0 && L.up[i] > CL + 4 ? slopeAt(x, y, depthAt(L.def, x, y, L.up[i]), CL) : null; };
    for (let y = 0; y < Hh; y += 4) for (let x = 0; x < W; x += 3) { const S = far(x, y); if (!S) continue; const rd = riverD(x, y) * S.sc; if (rd < 4) { if (S.face) O.falls.push({ x, y, h: H2(x, y, 3), sc: S.sc }); else { O.riv.push({ x, y, h: H2(x, y, 3), sc: S.sc }); if (r() < 0.012 && O.plumes.length < 50) O.plumes.push({ x, y, h: r(), sc: S.sc }); } } }
    for (let k = 0; k < 30000 && O.snags.length < 600; k++) { const x = r() * W, y = r() * Hh, S = far(x, y); if (!S || S.face || S.s < 12 || riverD(x, y) * S.sc < 40) continue; if (K.fbm(x / 160 + 11, y / 160, 2) < 0.42) continue; O.snags.push({ x: x | 0, y: y | 0, h: Math.round((20 + r() * 12) / S.sc), s: r(), sc: S.sc }); }
    for (let k = 0; k < 4000 && O.embers.length < 220; k++) { const x = r() * W, y = r() * Hh; if (far(x, y)) O.embers.push({ x, y, h: r() }); }
    for (const p of O.riv) { const dx = rivX(Math.round((p.x - 130) / 260), p.y + 2) - rivX(Math.round((p.x - 130) / 260), p.y - 2), l = Math.hypot(dx, 4); p.tx = dx / l; p.ty = 4 / l; }
    return O;
  }
  function drawLowlands(ctx, L, ox, oy, LW, LH, t) {
    if (!L.terr || !L.up) return; const O = L.low || initLow(L), inV = (x, y, m) => x > ox - m && x < ox + LW + m && y > oy - m && y < oy + LH + m;
    // the surface of the rivers crawling downhill, skins sliding, a seam opening white now and then
    for (const p of O.riv) { if (!inV(p.x, p.y, 8)) continue; const u = (t * 7 / p.sc + p.h * 40) % 10, X = Math.round(p.x - ox + p.tx * u), Y = Math.round(p.y - oy + p.ty * u); ctx.fillStyle = p.h > 0.7 ? "rgba(255,240,180,0.7)" : p.h > 0.35 ? "rgba(255,190,80,0.55)" : "rgba(60,14,8,0.5)"; ctx.fillRect(X, Y, 2, 1); }
    // the falls: bright streaks pouring down each step, spatter where they land
    for (const p of O.falls) { if (!inV(p.x, p.y, 8)) continue; const u = (t * 40 / p.sc + p.h * 30) % 8; ctx.fillStyle = p.h > 0.6 ? "rgba(255,244,200,0.75)" : "rgba(255,170,60,0.6)"; ctx.fillRect(Math.round(p.x - ox), Math.round(p.y - oy + u - 4), 1, 3); }
    // burnt trees: black trunks forked into bare branches, sized for how far down the slope they stand; a shadow
    for (const s2 of O.snags) {
      if (!inV(s2.x, s2.y, 30)) continue; const X = Math.round(s2.x - ox), Y = Math.round(s2.y - oy), h = s2.h, w = s2.sc < 1.4 ? 2 : 1, a = Math.max(0.45, 1 - (s2.sc - 1) * 0.3);
      ctx.globalAlpha = a; ctx.fillStyle = "rgba(4,2,4,0.5)"; ctx.fillRect(X + 1, Y, Math.round(h * 0.8), 1);
      ctx.fillStyle = "#0a0608"; ctx.fillRect(X, Y - h, w, h); ctx.fillStyle = "#7a3a22"; ctx.fillRect(X + w - 1, Y - h + 1, 1, h - 2);   // the trunk, its side lit by the fire below
      const b1 = Math.round(h * 0.45), b2 = Math.round(h * 0.72); ctx.fillStyle = "#0a0608"; ctx.fillRect(X - 2, Y - b2, 2, 1); ctx.fillRect(X - 3, Y - b2 - 1, 1, 1); ctx.fillRect(X - 4, Y - b2 - 3, 1, 2);
      if (s2.s > 0.35) { ctx.fillRect(X + w, Y - b1, 2, 1); ctx.fillRect(X + w + 2, Y - b1 - 1, 1, 1); ctx.fillRect(X + w + 3, Y - b1 - 3, 1, 2); ctx.fillStyle = "#7a3a22"; ctx.fillRect(X + w, Y - b1 + 1, 2, 1); }
      ctx.fillRect(X - 2, Y - b2 + 1, 2, 1); if (s2.s > 0.8) { ctx.fillStyle = "#ff7a2a"; ctx.fillRect(X, Y - Math.round(h * 0.3), 1, 1); }   // an ember still in it
      ctx.globalAlpha = 1;
    }
    // embers rising off the slope, as under the Sanctum
    for (const p of O.embers) { if (!inV(p.x, p.y - 30, 40)) continue; const u = (t * 0.18 + p.h) % 1, X = Math.round(p.x - ox + Math.sin(t * 1.3 + p.h * 20) * 4), Y = Math.round(p.y - oy - u * 40); ctx.fillStyle = `rgba(255,${130 + ((p.h * 90) | 0)},50,${0.75 * Math.sin(u * Math.PI)})`; ctx.fillRect(X, Y, 1, 1); }
    // smoke off the rivers, leaning with the wind; their glow on it
    const wx = (K.W ? K.W.x : 0.4) * 40 + ((L.haz && L.haz.wind) || 0) * Math.cos((L.haz && L.haz.gustA) || 0) * 50;
    for (const p of O.plumes) {
      if (!inV(p.x, p.y - 60, 140)) continue;
      for (let j = 0; j < 5; j++) { const u = (t * 0.07 + j / 5 + p.h) % 1, X = p.x - ox + wx * u * 1.4 + Math.sin(t * 0.6 + j + p.h * 9) * 4, Y = p.y - oy - u * 70 / p.sc; VX.puff(ctx, X, Y, (5 + u * 14) / p.sc, "ash", 0.25 * Math.sin(Math.min(1, u * 4) * Math.PI / 2) * (1 - u), j + p.h * 50); }
      const gl = ctx.createRadialGradient(p.x - ox, p.y - oy, 0, p.x - ox, p.y - oy, 26); gl.addColorStop(0, `rgba(255,120,40,${0.16 + 0.06 * Math.sin(t * 1.3 + p.h * 9)})`); gl.addColorStop(1, "rgba(255,120,40,0)"); ctx.fillStyle = gl; ctx.fillRect(p.x - ox - 26, p.y - oy - 26, 52, 52);
    }
  }
  // ---- the lookouts: stand at the tip of a spur and the camera eases out over the drop, the view named once
  function updateVistas(L, dt, t, P) {
    const vs = L.def.vistas; if (!vs || !P) return; let want = null;
    for (const v of vs) if (Math.hypot(P.x - v.x * T, P.y - v.y * T) < v.r * T) { want = v; if (!v.seen) { v.seen = 1; L.banner = { title: v.name, sub: v.sub, t0: t }; } }
    const c = (L.camOff = L.camOff || { x: 0, y: 0 }), k = Math.min(1, dt * (want ? 0.9 : 2));
    c.x += ((want ? want.dx : 0) - c.x) * k; c.y += ((want ? want.dy : 0) - c.y) * k;
  }
  // the light: the dark of the mountain, warmed red-orange by the fire
  function light(c, L1, T1, x, y, R) { const l = Math.min(1.25, (R && R.def && !R.def.indoor ? 0.78 : 0.5) + L1 * 0.7) + B(x, y) * 0.05; let o = shade(c, l); if (T1 > 0.05) o = mixc(o, 255, 110, 40, Math.min(0.3, T1 * 0.35)); return o; }
  R3.KIND = R3.KIND || {};
  const K5 = (R3.KIND.magma = {
    floor(R, t, x, y, at) { return floorAt(R, t, x, y, at); },
    overlay(R, c, t, x, y, at) { if (Level.T_.isWet(t) && fireField(x, y, at) > 0) return c; const [L1, T1] = R.lightAt ? R.lightAt(x, y) : [1, 0]; return light(c, L1, T1, x, y, R); },
    wall(R, x, y, d, F, at) { return wallAt(R, x, y, d, F, at); },
    void(R, x, y, k, at) { if (R.def && R.def.magma === "ascent") return vistaVoid(R, x, y, k, at); const f = Math.max(0, 1 - k / 40); return pk(60 * f + 6, 14 * f + 4, 8 * f + 6); },
    below(ctx, L, ox, oy, LW, LH, t) { if (L.def.magma === "ascent") drawLowlands(ctx, L, ox, oy, LW, LH, t); },
    lights(add, def, tm, T2) {
      // every patch of fire lights the stone round it (one light to a few tiles of it)
      for (let ty = 0; ty < tm.th; ty += 2) for (let tx = 0; tx < tm.tw; tx += 2) { const v = tm.at(tx, ty); if (v >= 11 && v <= 13) add(tx * T2 + T2, ty * T2 + T2, v === 11 ? 70 : 110, v === 11 ? 0.45 : 0.8, 1); }
      for (const p of def.props) { if (p.k === "mlantern") add(p.x * T2, p.y * T2 - 10, 120, 0.9, 1); if (p.k === "mskylight") add(p.x * T2, p.y * T2, 150, 0.9, 0); if (p.k === "mlavafall") add(p.x * T2, p.y * T2 + 40, 140, 1, 1); }
    },
    ground(ctx, L, ox, oy, LW, LH, t) { drawLive(ctx, L, ox, oy, LW, LH, t); },
    air(ctx, L, ox, oy, t, LW, LH) { drawAir(ctx, L, ox, oy, t, LW, LH); },
    update(L, dt, t, heroes, api) { updateHazards(L, dt, t, heroes, api); },
  });
  const lightHere = (L, x, y) => (L.r3 && L.r3.lightAt ? L.r3.lightAt(x, y)[0] : 1);

  // ================================================================== the fire, alive (each frame, in view)
  function drawLive(ctx, L, ox, oy, LW, LH, t) {
    const tm = L.r3 && L.r3.tm; if (!tm) return;
    const x0 = Math.floor(ox / T), y0 = Math.floor(oy / T), x1 = Math.ceil((ox + LW) / T), y1 = Math.ceil((oy + LH) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const v = tm.at(tx, ty); if (v < 11 || v > 13) continue;
      const bx = tx * T - ox, by = ty * T - oy, h = H2(tx, ty, 7);
      // the slow breathing of the heat: bright seams drifting, a plate of crust sliding
      const ph = (t * (v === 11 ? 0.08 : 0.15) + h) % 1;
      ctx.fillStyle = v === 11 ? "rgba(255,140,40,0.18)" : "rgba(255,200,90,0.28)"; ctx.fillRect(Math.round(bx + ph * T), Math.round(by + h * T), 4, 1);
      // (the plates of crust are in the lava itself now; here only the glints of its seams)
      // a bubble that swells and pops (a ring of spatter)
      const bp = (t * 0.45 + h * 5) % 5; if (bp < 0.6) { const r = bp < 0.4 ? 1 + bp * 6 : 0, cxp = bx + 8 + h * 16, cyp = by + 8 + ((h * 53) % 16); if (r) { ctx.fillStyle = "#ffe08a"; ctx.beginPath(); ctx.arc(Math.round(cxp), Math.round(cyp), r, 0, TAU); ctx.fill(); ctx.fillStyle = "#c8400e"; ctx.fillRect(Math.round(cxp - r), Math.round(cyp + r - 1), Math.round(r * 2), 1); } else { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; ctx.fillStyle = "#ffc04a"; ctx.fillRect(Math.round(cxp + Math.cos(a) * 4), Math.round(cyp + Math.sin(a) * 3 - 2), 1, 1); } } }
    }
    // the crust that has cracked under someone: its cracks, then the fire where it sank, then cooling
    if (L.crust) for (const c of L.crust.values()) drawCrust(ctx, c, ox, oy, t);
    // the fissures
    for (const f of L.fiss || []) drawFissure(ctx, f, ox, oy, t);
  }
  // ================================================================== hazards (host)
  function initHaz(L) {
    const def = L.def, H = (L.haz = { burnT: {}, ashT: 14 + Math.random() * 6, ash: 0, ashOn: 0, ashDir: 1, glassT: 6, rockT: 5, bombT: 5, windT: 8, wind: 0, windDir: 1 });
    L.crust = new Map();
    L.fiss = (def.fissures || []).map((pts, i) => ({ pts: pts.map(([x, y]) => [x * T, y * T]), ph: i * 2.3, period: 7.5 + (i % 3) * 0.8, open: 0, warn: 0, i }));
    L.tempSolids = [];
    return H;
  }
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  function updateHazards(L, dt, t, heroes, api) {
    const H = L.haz || initHaz(L), def = L.def, tm = L.r3 && L.r3.tm;
    if (window.Enemies && Enemies.tickBurns) Enemies.tickBurns(t, dt);
    // lava and slag burn whoever stands in them (not mid-roll)
    for (const q of heroes) {
      if (q.dead || q.rolling) continue;
      const v = Level.waterAt(q.x, q.y), sunk = crustAt(L, q.x, q.y), k = keyOf(q);
      if (!v && !sunk) continue;
      const every = v === 11 ? 1.0 : 0.6;
      if (t - (H.burnT[k] ?? -9) > every) { H.burnT[k] = t; if (q._api ? q._api.hurt(1, q.x, q.y + 6, "flames") : api.hurt(1, q.x, q.y + 6, "flames")) for (let j = 0; j < 6; j++) Combat.addPart({ x: q.x + (Math.random() - 0.5) * 10, y: q.y - 2, vx: (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 40, g: -20, life: 0.5, col: j % 2 ? "#ffc04a" : "#f07a1e", size: 1, kind: "ember", glow: true }); }
    }
    // unstable crust: it starts to crack the moment someone stands on it
    if (tm) for (const q of heroes) {
      if (q.dead) continue; const tx = Math.floor(q.x / T), ty = Math.floor(q.y / T); if (tm.at(tx, ty) !== 15) continue;
      const key = tx + "," + ty; if (!L.crust.has(key)) { L.crust.set(key, { tx, ty, t: 0 }); api.sfx && api.sfx("crustCrack"); }
    }
    for (const [k, c] of L.crust) { c.t += dt; if (c.t > 10) L.crust.delete(k); }
    // fissures cycle (only where they're in a fight, or near someone)
    for (const f of L.fiss) {
      const near = heroes.some((q) => !q.dead && f.pts.some(([x, y]) => Math.hypot(q.x - x, q.y - y) < 260)); if (!near) { f.open = 0; f.warn = 0; continue; }
      f.ph += dt; const u = (f.ph % f.period) / f.period, w0 = 0.55, w1 = 0.72, o1 = 0.95;
      f.warn = u > w0 && u < w1 ? (u - w0) / (w1 - w0) : 0; f.open = u >= w1 && u < o1 ? Math.min(1, (u - w1) / 0.05, (o1 - u) / 0.05) : 0;
      if (f.warn > 0 && !f.warned) { f.warned = 1; api.sfx && api.sfx("fissure"); }
      if (u < w0) f.warned = 0;
      if (f.open > 0.5) for (const q of heroes) { if (q.dead || q.rolling) continue; const d = distPoly(f.pts, q.x, q.y), k = "f" + f.i + keyOf(q); if (d < 20 && t - (H.burnT[k] ?? -9) > 0.7) { H.burnT[k] = t; (q._api || { hurt: api.hurt }).hurt(2, q.x, q.y, "flames"); } }
    }
    const P = heroes[0];
    // the tubes: drafts of ash
    if (def.ash) {
      H.ashT -= dt;
      if (H.ashT <= 0 && !H.ashOn) { H.ashOn = 1; H.ashPh = 0; H.ashDir = Math.random() < 0.5 ? 1 : -1; api.sfx && api.sfx("ashDraft"); }
      if (H.ashOn) { H.ashPh += dt; H.ash = H.ashPh < 1.8 ? 0 : H.ashPh < 3 ? (H.ashPh - 1.8) / 1.2 : H.ashPh < 7 ? 1 : Math.max(0, 1 - (H.ashPh - 7) / 2); if (H.ashPh > 9) { H.ashOn = 0; H.ash = 0; H.ashT = 16 + Math.random() * 8; } }
    }
    // the ash drafts shove you about too
    if (def.ash && H.ash > 0.01) { if (H.gustA === undefined || !H.ashGustSet) { H.gustA = H.ashDir > 0 ? 0 : Math.PI; H.ashGustSet = 1; } H.wind = H.ash * (0.65 + 0.35 * Math.sin(t * 7) * Math.sin(t * 2.9)); H.gustA += Math.sin(t * 1.9) * 0.4 * dt; pushHeroes(H, heroes, 90, dt); } else if (def.ash) { H.ashGustSet = 0; if (def.magma !== "ascent") H.wind = 0; }
    // the tubes: stalactites of glass, now and then over you (and whenever a great beast roars)
    if (def.magma === "tubes" && P) {
      H.glassT -= dt; const roar = L.quakeT && t - L.quakeT < 0.1;
      if (H.glassT <= 0 || roar) { H.glassT = 7 + Math.random() * 6; const n = roar ? 5 : 2; for (let k = 0; k < n; k++) { const a = Math.random() * TAU, r = 20 + Math.random() * 90, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r * 0.7; if (!Level.solidAt(x, y) && !Level.waterAt(x, y)) L.fx.push({ kind: "stalactite", x, y, t: -k * 0.25, dur: 1.4, dmg: 2 }); } }
    }
    for (const s of L.tempSolids) s.life -= dt;
    if (L.tempSolids.some((s) => s.life <= 0)) { const gone = L.tempSolids.filter((s) => s.life <= 0); L.solids = L.solids.filter((b) => !gone.some((s) => s.box === b)); L.tempSolids = L.tempSolids.filter((s) => s.life > 0); }
    // the ascent: boulders tumbling down; near the top, lava bombs and the wind
    if (def.magma === "ascent" && P) {
      updateVistas(L, dt, t, P);
      const high = Math.max(0, Math.min(1, 1 - P.y / (L.H * 0.85)));
      H.rockT -= dt * (0.6 + high);
      if (H.rockT <= 0) { H.rockT = 5 + Math.random() * 4; const x = P.x + (Math.random() - 0.5) * 160, y = P.y - 200; L.fx.push({ kind: "rockfall", x, y, x2: x + (Math.random() - 0.5) * 60, y2: P.y + 120, t: -1.2, dur: 3.2, dmg: 2, R: 9 }); api.sfx && api.sfx("stoneGrind"); }
      if (high > 0.55) { H.bombT -= dt * (0.5 + high * 1.5); if (H.bombT <= 0) { H.bombT = 3 + Math.random() * 2; for (let k = 0; k < 1 + (high > 0.8 ? 1 : 0); k++) { const x = P.x + (Math.random() - 0.5) * 160, y = P.y + (Math.random() - 0.5) * 100; if (!Level.solidAt(x, y)) L.fx.push({ kind: "lavabomb", x, y, t: -1.1 - k * 0.4, dur: 1.8, dmg: 2, R: 16 }); } } }
      H.windT -= dt; if (H.windT <= 0 && high > 0.3) { H.windT = 5 + Math.random() * 4; H.windDir = Math.random() < 0.5 ? 1 : -1; H.gustA = (H.windDir > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.8; H.windOn = 2.8; H.windDur = 2.8; api.sfx && api.sfx("windGust"); }
      if (H.windOn > 0) { H.windOn -= dt; const u = 1 - H.windOn / H.windDur; H.wind = (u < 0.15 ? u / 0.15 : u > 0.85 ? (1 - u) / 0.15 : 0.7 + 0.3 * Math.sin(t * 9) * Math.sin(t * 3.7)) * (0.5 + high * 0.5); H.gustA += Math.sin(t * 2.3) * 0.6 * dt; } else H.wind = 0;
      pushHeroes(H, heroes, 170, dt);
      // the hollow behind the cascade: when the crater's fight is won, its fall cools to stone
      if (!H.hollowOpen && L.arenas.some((a) => a.final && a.state === "done")) { H.hollowOpen = 1; L.solids = L.solids.filter((b) => !b.hollow); api.sfx && api.sfx("stone"); }
    }
  }
  // a gust: everyone not rolling is shoved along it (step by step, never through a wall)
  function pushHeroes(H, heroes, sp, dt) {
    if (!(H.wind > 0.02)) return; const vx = Math.cos(H.gustA) * sp * H.wind * dt, vy = Math.sin(H.gustA) * sp * H.wind * dt * 0.7;
    for (const q of heroes) { if (q.isRemote || q.dead) continue; const k = q.rolling ? 0.3 : 1; const nx = q.x + vx * k, ny = q.y + vy * k; if (!Level.solidAt(nx, q.y) && !Level.solidAt(nx + Math.sign(vx) * 5, q.y)) q.x = nx; if (!Level.solidAt(q.x, ny)) q.y = ny; }
  }
  function crustAt(L, x, y) { if (!L.crust) return false; const c = L.crust.get(Math.floor(x / T) + "," + Math.floor(y / T)); return !!(c && c.t > 0.9 && c.t < 7.5); }
  function distPoly(pts, x, y) { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1; let u = ((x - ax) * dx + (y - ay) * dy) / l; u = Math.max(0, Math.min(1, u)); d = Math.min(d, Math.hypot(ax + dx * u - x, ay + dy * u - y)); } return d; }
  // ---- drawing the hazards
  function drawCrust(ctx, c, ox, oy, t) {
    const X = c.tx * T - ox, Y = c.ty * T - oy;
    if (c.t < 0.9) { // cracks spreading, glowing hotter, flecks jumping up
      const u = c.t / 0.9; for (let k = 0; k < 6; k++) { let x = X + 16, y = Y + 16, a = k / 6 * TAU + H2(c.tx, c.ty, k) ; for (let s = 0; s < 14 * u; s++) { a += (H2(k, s, c.tx) - 0.5) * 0.8; x += Math.cos(a) * 1.2; y += Math.sin(a) * 1.2; ctx.fillStyle = u > 0.6 ? "#ffe08a" : "#f07a1e"; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); } }
      return;
    }
    if (c.t < 7.5) { // sunk: the fire showing through, plates of crust sinking
      const s = Math.min(1, (c.t - 0.9) / 0.4), cool = c.t > 6 ? (c.t - 6) / 1.5 : 0;
      // the hole the crust broke into: a ragged round of the fire below (its plates and seams, creeping), closing
      // over dark as it cools
      const wx0 = c.tx * 32, wy0 = c.ty * 32, X0 = Math.round(X), Y0 = Math.round(Y);
      for (let y = 1; y < 31; y++) for (let x = 1; x < 31; x++) {
        const a = Math.atan2(y - 16, x - 16), rr = Math.hypot(x - 16, y - 16), edge = (6 + s * 9) * (1 + 0.22 * Math.sin(a * 3 + c.tx) + 0.12 * Math.sin(a * 7 + c.ty));
        if (rr > edge) continue;
        let col = rr > edge - 1.2 ? pk(20, 10, 8) : lavaAt(12, 4, wx0 + x, wy0 + y - t * 3);
        if (cool > 0) col = mixc(col, 40, 14, 10, Math.min(1, cool * 1.3));
        ctx.fillStyle = `rgb(${col & 255},${(col >>> 8) & 255},${(col >>> 16) & 255})`; ctx.fillRect(X0 + x, Y0 + y, 1, 1);
      }
      return;
    }
    // cooling: a dark red sheen fading
    const u = (c.t - 7.5) / 2.5; ctx.fillStyle = `rgba(120,30,10,${0.5 * (1 - u)})`; ctx.fillRect(Math.round(X + 2), Math.round(Y + 2), 28, 28);
  }
  function drawFissure(ctx, f, ox, oy, t) {
    // the vein: a thin glowing crack always; flaring white along its length before it opens; then a lane of fire
    const w = f.open > 0 ? 3 + f.open * 9 : 1;
    for (let i = 0; i < f.pts.length - 1; i++) {
      const [ax, ay] = f.pts[i], [bx, by] = f.pts[i + 1], L2 = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L2, ny = (bx - ax) / L2;
      for (let s = 0; s < L2; s += 1.5) {
        const x = ax + (bx - ax) * s / L2, y = ay + (by - ay) * s / L2, jag = (K.noise(x / 9, y / 9) - 0.5) * 4;
        if (f.open > 0) { for (let o = -w; o <= w; o += 1.5) { const g2 = Math.abs(o) / w, v = K.noise((x + o) / 5 + t * 0.8, y / 5); ctx.fillStyle = g2 > 0.85 ? "#3a0806" : v > 0.6 ? "#fff2b0" : v > 0.45 ? "#ffc04a" : "#f07a1e"; ctx.fillRect(Math.round(x + nx * (o + jag) - ox), Math.round(y + ny * (o + jag) - oy), 2, 2); } if (Math.random() < 0.02) Combat.addPart({ x: x + nx * jag, y, vx: (Math.random() - 0.5) * 20, vy: -40 - Math.random() * 50, g: -10, life: 0.7, col: "#ffc04a", size: 1, kind: "ember", glow: true }); }
        else { const fl = f.warn > 0 ? f.warn : 0, hot = fl > 0 && ((s / 6 + t * 30) % 1) < 0.5 + fl * 0.5; ctx.fillStyle = fl > 0.6 ? (hot ? "#ffffff" : "#ffe08a") : fl > 0 ? (hot ? "#ffc04a" : "#f07a1e") : "#7a1a0a"; ctx.fillRect(Math.round(x + nx * jag - ox), Math.round(y + ny * jag - oy), fl > 0.5 ? 2 : 1, 1); }
      }
    }
  }
  // ---- the air: embers rising, the heat; the ash closing in (holes of sight round the glow); the wind's streaks
  let ashCv = null, ashCx = null;
  function drawAir(ctx, L, ox, oy, t, LW, LH) {
    for (let k = 0; k < 14; k++) { const ph = (t * 0.12 + H2(k, 1, 5)) % 1, x = (H2(k, 2, 5) * LW + Math.sin(ph * 6 + k) * 10 + t * 4) % LW, y = LH - ph * LH * 1.2; ctx.fillStyle = ph < 0.6 ? "rgba(255,190,90,0.8)" : "rgba(255,120,50,0.5)"; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
    const H = L.haz; if (!H) return;
    // ---- an ash draft: the warning (embers swirling in on it), then clouds of ash rolling through in layers, the
    // dark closing in round you (but never a flat sheet: you see the clouds themselves, and the glow through them)
    if (H.ashOn && H.ashPh < 1.8) for (let k = 0; k < 30; k++) { const u = (H.ashPh * 0.8 + k / 30) % 1, x = H.ashDir > 0 ? u * LW : LW - u * LW, y = (H2(k, 3, 8) * LH + Math.sin(u * 9 + k) * 12); ctx.fillStyle = k % 3 ? "#ffb050" : "#ff7a2a"; ctx.fillRect(Math.round(x), Math.round(y), 2, 1); }
    if (H.ash > 0.01) {
      if (!ashCv || ashCv.width !== LW || ashCv.height !== LH) [ashCv, ashCx] = K.canvas(LW, LH);
      const c = ashCx; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, LW, LH);
      // a light dimming, darker at the edges of the view
      const vg = c.createRadialGradient(LW / 2, LH / 2, LH * 0.25, LW / 2, LH / 2, LW * 0.7); vg.addColorStop(0, `rgba(30,26,28,${0.25 * H.ash})`); vg.addColorStop(1, `rgba(16,14,16,${0.7 * H.ash})`); c.fillStyle = vg; c.fillRect(0, 0, LW, LH);
      // the clouds: three layers of billowing puffs at different speeds (the near ones bigger and faster)
      for (let layer = 0; layer < 3; layer++) { const sp = (60 + layer * 70) * H.ashDir, n = 10 + layer * 4, sz = 10 + layer * 8; for (let k = 0; k < n; k++) { const bx = ((H2(k, layer, 31) * (LW + 160) + t * sp) % (LW + 160) + LW + 160) % (LW + 160) - 80, by = H2(k, layer + 5, 31) * LH + Math.sin(t * 0.8 + k) * 10; VX.puff(c, bx, by, sz * (0.8 + H2(k, 9, layer) * 0.5), "ash", (0.35 + layer * 0.12) * H.ash, k + layer * 20); } }
      // sight near the glow: the lava, the lanterns, and a little round you
      c.globalCompositeOperation = "destination-out";
      const hole = (x, y, r) => { const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(0,0,0,0.9)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); };
      const P = window.__G && __G.player; if (P) hole(P.x - ox, P.y - oy - 10, 64);
      for (const p of L.def.props) if (p.k === "mlantern") hole(p.x * T - ox, p.y * T - oy, 110);
      const tm = L.r3.tm, x0 = Math.floor(ox / T), y0 = Math.floor(oy / T);
      for (let ty = y0; ty < y0 + LH / T + 2; ty++) for (let tx = x0; tx < x0 + LW / T + 2; tx++) { const v = tm.at(tx, ty); if (v >= 11 && v <= 13 && (tx + ty) % 2 === 0) hole(tx * T + 16 - ox, ty * T + 16 - oy, 60); }
      c.globalCompositeOperation = "source-over";
      ctx.drawImage(ashCv, 0, 0);
    }
    // ---- the wind: streamlines curving along the gust (wavering as it buffets), grit and ash torn along it
    if (H.wind > 0.05) {
      const a = H.gustA || 0, ca = Math.cos(a), sa = Math.sin(a) * 0.7, n = Math.round(18 + H.wind * 30);
      for (let k = 0; k < n; k++) {
        const len = 40 + H2(k, 4, 9) * 60, u = (t * (1.1 + H2(k, 5, 9) * 0.8) + k / n) % 1, sx = H2(k, 6, 9) * (LW + 200) - 100, sy = H2(k, 7, 9) * (LH + 100) - 50, travel = (u - 0.5) * (LW + 200);
        for (let s2 = 0; s2 < len; s2 += 2) { const f = s2 / len, wv = Math.sin(t * 6 + k + s2 * 0.08) * 4 * H.wind, px = sx + ca * (travel + s2) - sa * wv, py = sy + sa * (travel + s2) + ca * wv; ctx.fillStyle = `rgba(214,204,196,${0.78 * H.wind * Math.sin(f * Math.PI) * (0.6 + 0.4 * H2(k, 8, 9))})`; ctx.fillRect(Math.round(px), Math.round(py), k % 3 ? 2 : 3, 1); }
      }
      // in the strong of it, drifts of ash torn along
      if (H.wind > 0.4) for (let k = 0; k < 8; k++) { const u = (t * 0.9 + k / 8) % 1, bx = H2(k, 1, 77) * LW + Math.cos(a) * (u - 0.5) * LW * 1.4, by = H2(k, 2, 77) * LH + sa * (u - 0.5) * LH; VX.puff(ctx, bx, by, 8 + H2(k, 3, 77) * 8, "ash", 0.4 * H.wind * Math.sin(u * Math.PI), k); }
      // grit flying past
      if (Math.random() < H.wind * 0.9) { const P = window.__G && __G.player; if (P) Combat.addPart({ x: P.x - ca * 140 + (Math.random() - 0.5) * 40, y: P.y - 20 + (Math.random() - 0.5) * 120, vx: ca * (260 + Math.random() * 120), vy: sa * 200 + (Math.random() - 0.5) * 40, g: 40, life: 1, col: Math.random() < 0.5 ? "#5a5258" : "#8a8288", size: 1, kind: "dust" }); }
    }
  }
  // ================================================================== the hazards' own effects
  const E = window.Enemies, VX = window.VFX, L0 = () => E.lib;
  // a stalactite of black glass: dust trickling onto its mark, then the glass crashing down and shattering
  // half, the rest standing where it fell for a while
  E.FX.stalactite = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.9 || r.t > 1.05) return; if (Math.hypot(q.x - r.x, q.y - r.y) < 14 && q._api.hurt(r.dmg || 2, r.x, r.y, "rock")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      if (r.t < 0) return; const X = r.x - ox, Y = r.y - oy;
      if (r.t < 0.9) { const u = r.t / 0.9; ctx.fillStyle = `rgba(20,16,20,${0.2 + u * 0.35})`; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), 6 + u * 4, 3 + u * 1.5, 0, 0, TAU); ctx.fill(); for (let k = 0; k < 6; k++) { const yy = ((r.t * 160 + k * 37) % 120); ctx.fillStyle = "#a8a0a0"; ctx.fillRect(Math.round(X + (H2(k, 1, 4) - 0.5) * 10), Math.round(Y - 120 + yy), 1, 2); } return; }
      if (!r.landed) { r.landed = 1; Combat.shake = Math.min(1, Combat.shake + 0.3); for (let k = 0; k < 16; k++) Combat.addPart({ x: r.x, y: r.y - 6, vx: (Math.random() - 0.5) * 160, vy: -40 - Math.random() * 100, g: 320, life: 0.6, col: k % 2 ? "#5a4a78" : "#b8a8d8", size: 1, kind: "spark" }); const L = Level.cur; if (L && L.tempSolids) { const box = [r.x - 6, r.y - 5, r.x + 6, r.y + 1]; L.solids.push(box); L.tempSolids.push({ box, life: 8 }); } window.Ambience && Ambience.sfx && Ambience.sfx("stone"); }
      const fall = r.t < 1 ? (1 - (r.t - 0.9) / 0.1) * 120 : 0, g = (sx, sy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(sx), Math.round(sy), w, h); };
      // the glass: a long faceted spike, violet-black, a pale edge
      for (let k = 0; k < 18; k++) { const w2 = Math.max(1, 5 - k * 0.28); g(X - w2 / 2, Y - 18 - fall + k, w2, 1, k < 2 ? "#e8e0ff" : k % 4 === 0 ? "#5a4a78" : "#2a2236"); g(X - w2 / 2, Y - 18 - fall + k, 1, 1, "#b8a8d8"); }
      if (r.t >= 1) { VX.cracks(ctx, X, Y, 12, Math.min(1, (r.t - 1) * 4), ["#0a0810", "#1e1830", "#2e2850", "#8a7ac8"], 7, 5); }
    },
  };
  // a boulder bouncing down the slope: its dust and shadow come first; it rolls, bounces, breaks on rock
  E.FX.rockfall = {
    hit(r, q, t, key) { if (r.t < 0) return; r.hits = r.hits || {}; if (r.hits[key]) return; const [x, y] = rockPos(r); if (Math.hypot(q.x - x, q.y - 4 - y) < 14 && q._api.hurt(r.dmg || 2, x, y, "rock")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const [x, y, h] = rockPos(r);
      if (r.t < 0) { const u = 1 + r.t / 1.2; for (let k = 0; k < 8; k++) { const yy = r.y + ((t * 80 + k * 23) % 40); ctx.fillStyle = `rgba(180,160,140,${0.6 * u})`; ctx.fillRect(Math.round(r.x - ox + (H2(k, 1, 9) - 0.5) * 16), Math.round(yy - oy), 2, 1); } for (let s = 0; s < 1; s += 0.04) { const px = r.x + (r.x2 - r.x) * s, py = r.y + (r.y2 - r.y) * s; if (((s * 25 + t * 6) | 0) % 2) continue; ctx.fillStyle = `rgba(30,16,12,${0.25 * u})`; ctx.fillRect(Math.round(px - ox), Math.round(py - oy), 2, 2); } return; }
      if (r.broke) return;
      if (Level.solidAt(x, y + 4)) { r.broke = 1; for (let k = 0; k < 14; k++) Combat.addPart({ x, y, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 80, g: 300, life: 0.7, col: k % 2 ? "#5a5058" : "#2a2228", size: 2, kind: "debris" }); return; }
      ctx.fillStyle = "rgba(10,8,8,0.35)"; ctx.beginPath(); ctx.ellipse(Math.round(x - ox), Math.round(y - oy + 2), 9, 3, 0, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(Math.round(x - ox), Math.round(y - oy - 8 - h)); ctx.rotate(r.t * 8);
      ctx.fillStyle = "#1a1418"; ctx.beginPath(); ctx.arc(0, 0, 9, 0, TAU); ctx.fill(); ctx.fillStyle = "#3a3236"; ctx.beginPath(); ctx.arc(-1, -1, 7, 0, TAU); ctx.fill(); ctx.fillStyle = "#5a5058"; ctx.fillRect(-4, -5, 4, 3); ctx.fillStyle = "#c8400e"; ctx.fillRect(2, 2, 2, 1);
      ctx.restore();
      if (Math.random() < 0.3) Combat.addPart({ x, y, vx: (Math.random() - 0.5) * 30, vy: -10, life: 0.6, col: "#6a6060", size: 1, kind: "dust" });
    },
  };
  function rockPos(r) { const u = Math.max(0, r.t) / (r.dur), x = r.x + (r.x2 - r.x) * u, y = r.y + (r.y2 - r.y) * u, h = Math.abs(Math.sin(u * 14)) * 10 * (1 - u * 0.5); return [x, y, h]; }
  // a lava bomb from the crater: its mark tightening, the bomb dropping trailing smoke, a splash of fire, a
  // scorch that cools from gold to red to black
  E.FX.lavabomb = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0 || r.t > 0.15) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(r.dmg || 2, r.x, r.y, "flames")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const X = r.x - ox, Y = r.y - oy;
      if (r.t < 0) { const u = 1 + r.t / 1.1; ctx.strokeStyle = `rgba(255,140,50,${0.3 + u * 0.5})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), r.R * (1.6 - u * 0.6), r.R * 0.62 * (1.6 - u * 0.6), 0, 0, TAU); ctx.stroke(); const by = Y - (1 - u) * 200; for (let k = 0; k < 6; k++) { ctx.fillStyle = `rgba(60,50,50,${0.5 - k * 0.07})`; ctx.fillRect(Math.round(X - 1 + Math.sin(k) * 2), Math.round(by - k * 6), 3, 3); } ctx.fillStyle = "#ffc04a"; ctx.beginPath(); ctx.arc(Math.round(X), Math.round(by), 4, 0, TAU); ctx.fill(); ctx.fillStyle = "#c8400e"; ctx.fillRect(Math.round(X), Math.round(by + 1), 3, 2); return; }
      if (!r.boom) { r.boom = 1; Combat.shake = Math.min(1, Combat.shake + 0.25); VX.spray(r.x, r.y - 4, 12, ["#3a0806", "#c8400e", "#f07a1e", "#ffc04a", "#fff2b0", "#ffffff"], { sp: 110, g: 300, life: 0.7 }); window.Ambience && Ambience.sfx && Ambience.sfx("fire"); }
      const u = r.t / r.dur;
      VX.shock(ctx, X, Y, r.R * 1.4, Math.min(1, u * 3), ["#3a0806", "#c8400e", "#ffc04a", "#fff2b0"], 5, 0.62);
      ctx.fillStyle = u < 0.3 ? "rgba(255,190,80,0.8)" : u < 0.6 ? "rgba(200,60,20,0.6)" : `rgba(30,14,10,${0.6 * (1 - u)})`; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), r.R * 0.7, r.R * 0.4, 0, 0, TAU); ctx.fill();
    },
    glow(g, r, ox, oy) { if (r.t > 0 && r.t < 0.6) L0().glow(g, r.x - ox, r.y - oy, 50, "255,140,50", 0.6 * (1 - r.t / 0.6)); },
  };

  // ================================================================== props
  const PR = Level.PROPS, cache = new Map(), cached = (k, fn) => { let a = cache.get(k); if (!a) { a = fn(); cache.set(k, a); } return a; };
  function piece(n, L1) {
    const q = Math.round(Math.min(1, L1) * 5) / 5;
    return cached(n + ":" + q, () => { const t = art()[n], [cv, cx] = K.canvas(t.w, t.h), im = cx.createImageData(t.w, t.h), o = new Uint32Array(im.data.buffer), l = 0.55 + q * 0.6; for (let i = 0; i < t.d.length; i++) { const v = t.d[i]; if (v) o[i] = mixc(shade(v, l), 255, 120, 50, q * 0.1); } cx.putImageData(im, 0, 0); return cv; });
  }
  const KINDS = { mcolumn: ["p0"], mcluster: ["p1", "p6"], mblock: ["p2"], mrocks: ["p3"], mscree: ["p4"], mbrick: ["p5"], mspire: ["p7"], mboulder: ["p8", "p9"], mhexpillar: ["p1", "p6", "p0"] };
  for (const [k, list] of Object.entries(KINDS)) PR[k] = (p, L, o, x, y) => {
    const n = list[(H2(Math.round(x), Math.round(y), 5) * list.length) | 0], img = piece(n, lightHere(L, x, y - 8)), w = img.width;
    o.draw = (ctx, ox, oy) => ctx.drawImage(img, Math.round(x - w / 2 - ox), Math.round(y - img.height + 3 - oy));
    o.solids = k === "mscree" || k === "mrocks" ? [[x - w * 0.3, y - 4, x + w * 0.3, y + 1]] : [[x - w * 0.42, y - 7, x + w * 0.42, y + 1]];
  };
  // a cairn (an ahu) at a lookout: flat stones of basalt stacked, each lit from the top-left, a bundle of ti leaf
  // tied on top, an offering left for the mountain
  PR.mcairn = (p, L, o, x, y) => {
    const st = [[14, 5], [12, 4], [10, 4], [8, 3], [6, 3]];
    o.draw = (ctx, ox, oy, t) => {
      const X = Math.round(x - ox), Y = Math.round(y - oy); let yy = Y; ctx.fillStyle = "rgba(6,4,6,0.45)"; ctx.fillRect(X - 8, Y, 18, 2);
      st.forEach(([w, h], i) => { const sx = X - (w >> 1) + ((H2(i, 3, Math.round(x)) - 0.5) * 3 | 0); yy -= h; for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) { const e = (c === 0 || c === w - 1) && (r === 0 || r === h - 1); if (e) continue; const l = 0.45 + (r === 0 ? 0.25 : 0) + (c < 2 ? 0.1 : 0) - (r === h - 1 ? 0.25 : 0) - (c > w - 3 ? 0.15 : 0) + (H2(c + i * 9, r, 5) - 0.5) * 0.15; const cc = BAS[Math.max(0, Math.min(6, Math.round(l * 6)))]; ctx.fillStyle = `rgb(${cc[0]},${cc[1]},${cc[2]})`; ctx.fillRect(sx + c, yy + r, 1, 1); } });
      // the ti-leaf bundle, its loose ends stirring
      const sw = Math.sin(t * 2.2 + x) * 1.2 + ((L.haz && L.haz.wind) || 0) * 3; ctx.fillStyle = "#2e6a2a"; ctx.fillRect(X - 2, yy - 3, 4, 3); ctx.fillStyle = "#4e9a3e"; ctx.fillRect(X - 1, yy - 3, 2, 1);
      ctx.fillStyle = "#3e8a34"; ctx.fillRect(Math.round(X + 2 + sw), yy - 5, 3, 1); ctx.fillRect(Math.round(X - 4 + sw * 0.7), yy - 4, 2, 1); ctx.fillStyle = "#8a6a3a"; ctx.fillRect(X - 2, yy - 1, 4, 1);
    };
    o.solids = [[x - 7, y - 6, x + 7, y + 1]];
  };
  // a ribbed arch of the tube: dark basalt arching over the floor (drawn in front as a frame)
  PR.mrib = (p, L, o, x, y) => {
    o.draw = (ctx, ox, oy, t) => { const X = Math.round(x - ox), Y = Math.round(y - oy); for (const s of [-1, 1]) for (let k = 0; k < 26; k++) { const yy = Y - k, xx = X + s * (44 - k * k * 0.02); ctx.fillStyle = k > 22 ? "#0c0a0e" : s < 0 ? "#2a2630" : "#16141a"; ctx.fillRect(Math.round(xx) - 3, yy, 6, 1); } };
    o.solids = [[x - 48, y - 6, x - 38, y + 1], [x + 38, y - 6, x + 48, y + 1]];
  };
  // a skylight: a shaft of dusty light from the broken roof, motes turning in it
  PR.mskylight = (p, L, o, x, y) => { o.ground = true; o.draw = (ctx, ox, oy, t, g) => { const X = x - ox, Y = y - oy; ctx.fillStyle = "rgba(255,240,200,0.07)"; ctx.beginPath(); ctx.moveTo(X - 30, Y - 120); ctx.lineTo(X + 10, Y - 120); ctx.lineTo(X + 34, Y + 14); ctx.lineTo(X - 30, Y + 14); ctx.fill(); for (let k = 0; k < 12; k++) { const u = (t * 0.06 + k / 12) % 1; ctx.fillStyle = "rgba(255,240,210,0.7)"; ctx.fillRect(Math.round(X - 20 + H2(k, 1, 2) * 44 + Math.sin(u * 6 + k) * 4), Math.round(Y - 100 + u * 110), 1, 1); } if (g) Level.glowAt(g, X, Y, 80, "255,236,190", 0.3); }; };
  // a lantern pocket: a lamp of kukui oil in a niche of stone (the ash can't put it out)
  PR.mlantern = (p, L, o, x, y) => { o.draw = (ctx, ox, oy, t, g) => { const X = Math.round(x - ox), Y = Math.round(y - oy); ctx.fillStyle = "#1a1410"; ctx.fillRect(X - 5, Y - 14, 10, 14); ctx.fillStyle = "#3a2a1a"; ctx.fillRect(X - 4, Y - 13, 8, 2); const f = 0.8 + 0.2 * Math.sin(t * 11 + x); ctx.fillStyle = "#ffcf6a"; ctx.fillRect(X - 1, Y - 11 - Math.round(f * 2), 3, 3); ctx.fillStyle = "#fff2c0"; ctx.fillRect(X, Y - 10 - Math.round(f * 2), 1, 1); if (g) Level.glowAt(g, X, Y - 10, 70 * f, "255,200,110", 0.55); }; o.solids = [[x - 5, y - 4, x + 5, y + 1]]; };
  // a stalactite already fallen, standing in the floor
  PR.mglass = (p, L, o, x, y) => { o.draw = (ctx, ox, oy) => { const X = Math.round(x - ox), Y = Math.round(y - oy); for (let k = 0; k < 16; k++) { const w2 = Math.max(1, 5 - k * 0.3); ctx.fillStyle = k > 13 ? "#e8e0ff" : k % 4 === 0 ? "#5a4a78" : "#2a2236"; ctx.fillRect(Math.round(X - w2 / 2), Y - k, Math.ceil(w2), 1); } }; o.solids = [[x - 4, y - 4, x + 4, y + 1]]; };
  // a vent: a crack in the rock breathing heat and a little smoke
  PR.mvent = (p, L, o, x, y) => { o.ground = true; o.draw = (ctx, ox, oy, t, g) => { const X = Math.round(x - ox), Y = Math.round(y - oy); ctx.fillStyle = "#0a0606"; ctx.fillRect(X - 8, Y - 1, 16, 3); ctx.fillStyle = Math.sin(t * 2 + x) > 0 ? "#f07a1e" : "#c8400e"; ctx.fillRect(X - 6, Y, 12, 1); for (let k = 0; k < 4; k++) { const u = (t * 0.3 + k / 4 + x) % 1; ctx.fillStyle = `rgba(80,70,74,${0.4 * (1 - u)})`; ctx.fillRect(Math.round(X - 3 + Math.sin(u * 5 + k) * 4), Math.round(Y - u * 30), 3 + u * 4, 3); } if (g) Level.glowAt(g, X, Y, 26, "255,120,40", 0.35); }; };
  // a lava fall: fire pouring over the lip of the tier above, in sheets, spattering where it lands. The one
  // over the hollow (p.hollow) cools to black stone when the crater's fight is won.
  PR.mlavafall = (p, L, o, x, y) => {
    const h = 64;
    o.draw = (ctx, ox, oy, t, g) => {
      const X = Math.round(x - ox), Y = Math.round(y - oy), cooled = p.hollow && L.haz && L.haz.hollowOpen;
      for (let yy = 0; yy < h; yy++) for (let xx = -6; xx <= 6; xx += 1) {
        const edge = Math.abs(xx) > 4, v = K.noise(xx / 3 + x, (yy - t * 60) / 6);
        ctx.fillStyle = cooled ? (v > 0.55 ? "#3a3036" : "#1a1418") : edge ? "#7a1a0a" : v > 0.65 ? "#fff2b0" : v > 0.45 ? "#ffc04a" : "#f07a1e";
        ctx.fillRect(X + xx, Y - h + yy, 1, 1);
      }
      if (!cooled) { for (let k = 0; k < 3; k++) { const u = (t * 2 + k / 3) % 1; ctx.fillStyle = "#ffc04a"; ctx.fillRect(Math.round(X + (k - 1) * 6 + u * (k - 1) * 4), Math.round(Y - u * 8), 2, 2); } if (g) Level.glowAt(g, X, Y - h / 2, 70, "255,140,50", 0.55); }
    };
    if (p.hollow) { const box = [x - 8, y - 6, x + 8, y + 2]; box.hollow = 1; o.solids = [box]; }
  };
})();
