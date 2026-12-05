// The secret levels (js/secret.js, tools/secretgen.py): where the sky fell into the first lands. This file is
// their shared machinery (the timed run, its shells, the reward, how they are found) and the art of the first,
// THE STARFALL WILDS: the highlands' jungle at night.
//   - the ground is the island's own (its grass and soil textures) under a night sky: moonlit blue, warm only
//     where the old trail's tiki torches burn;
//   - the walls are jungle thicket: trunks in the dark, hanging vines, ferns at their feet; from above, the
//     canopy in leaf clusters with moonlight on their tops;
//   - and the deeper in (along the way, toward the meteor's crater) the more the sky gets into everything:
//     veins of violet and blue light in the earth, the ground opening onto a night full of stars, glass
//     growing out of it, the same light in the bark.
(function () {
  const R3 = window.Ruins3, T = 32, TAU = Math.PI * 2, H2 = K.hash2, B = (x, y) => PAL.bayer(x, y);
  const pk = (r, g, b) => (255 << 24) | ((Math.max(0, Math.min(255, b)) | 0) << 16) | ((Math.max(0, Math.min(255, g)) | 0) << 8) | (Math.max(0, Math.min(255, r)) | 0);
  const un = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  const E = window.Enemies;

  // ================================================================== the corruption: how deep in a place is
  // (a walk along the way from the anomaly, measured on the tile grid, 0 at the trail's start, 1 at the crater)
  function corrField(R, def, tm) {
    const tw = tm.tw, th = tm.th, D = new Float32Array(tw * th).fill(1e9), q = [];
    const S = def.secret, ax = Math.floor(S.anomaly[0]), ay = Math.floor(S.anomaly[1]);
    D[ay * tw + ax] = 0; q.push(ax, ay);
    for (let h = 0; h < q.length; h += 2) { const x = q[h], y = q[h + 1], d = D[y * tw + x]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= tw || ny >= th) continue; const v = tm.at(nx, ny); if (v === 1 || v === 0) continue; if (D[ny * tw + nx] > d + 1) { D[ny * tw + nx] = d + 1; q.push(nx, ny); } } }
    const far = D[Math.floor(S.start[1]) * tw + Math.floor(S.start[0])] || 100;
    // walls take the depth of the nearest floor
    for (let pass = 0; pass < 6; pass++) for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const i = y * tw + x; if (D[i] < 1e8) continue; let b = 1e9; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < tw && ny < th) b = Math.min(b, D[ny * tw + nx]); } if (b < 1e8) D[i] = b + 0.5; }
    R.corr = (px, py) => { const fx = px / T - 0.5, fy = py / T - 0.5, x0 = Math.max(0, Math.min(tw - 2, Math.floor(fx))), y0 = Math.max(0, Math.min(th - 2, Math.floor(fy))), u = Math.max(0, Math.min(1, fx - x0)), v = Math.max(0, Math.min(1, fy - y0)); const g = (x, y) => { const d = D[y * tw + x]; return d > 1e8 ? 1 : d; }; const d = g(x0, y0) * (1 - u) * (1 - v) + g(x0 + 1, y0) * u * (1 - v) + g(x0, y0 + 1) * (1 - u) * v + g(x0 + 1, y0 + 1) * u * v; return Math.max(0, Math.min(1, 1 - d / far)); };
  }
  // ================================================================== the light of a night in the jungle
  // L1: the torches (and the glass) near it; T1: the sky's light (cool). Moonlit blue where neither reaches
  function night(c, L1, T1, x, y) {
    let [r, g, b] = un(c);
    // where the torches don't reach, the moon: colour drained toward a cool blue, and dark
    const lum = r * 0.3 + g * 0.59 + b * 0.11, mk = Math.max(0, 0.8 - Math.min(1, L1)) * 0.7;
    r = r * (1 - mk) + lum * 0.5 * mk; g = g * (1 - mk) + lum * 0.72 * mk; b = b * (1 - mk) + lum * 1.4 * mk;
    const l = 0.26 + Math.min(1.1, L1) * 0.95 + B(x, y) * 0.05;
    r *= l; g *= l; b *= l;
    const warm = Math.min(0.3, Math.max(0, L1 - T1) * 0.3); r += (255 - r) * warm * 0.35; g += (150 - g) * warm * 0.2;
    if (T1 > 0.05) { const k = Math.min(0.35, T1 * 0.4); r += (120 - r) * k; g += (90 - g) * k * 0.6; b += (230 - b) * k; }
    return pk(r, g, b);
  }
  const A = () => Level.assets();
  // the island's 32px grass laid in patches, each shifted and sometimes mirrored, so its repeat never shows
  const patch32 = (x, y, salt) => {
    const pcx = Math.floor((x + K.noise(x / 26, y / 26) * 30) / 72), pcy = Math.floor((y + K.noise(x / 26 + 70, y / 26) * 30) / 72);
    let u = (x + ((H2(pcx, pcy, salt) * 32) | 0)) & 31; if (H2(pcx, pcy, salt + 17) > 0.5) u = 31 - u;
    return u | (((y + ((H2(pcx, pcy, salt + 9) * 32) | 0)) & 31) << 5);
  };
  // the ground: the island's grass in the open, worn to its soil along the trail, leaf litter, roots
  const SOIL = [[40, 30, 26], [56, 42, 34], [72, 56, 44], [90, 72, 56]];
  function groundAt(R, t, x, y, at) {
    const grass = A().px.tex_grass.data;
    let c = grass[patch32(x, y, 7)];
    // the worn trail: soil showing through, the grass thinning at its edge
    const tr = R.trail(x, y);
    if (tr > 0.55 || (tr > 0.3 && B(x, y) + 0.5 < (tr - 0.3) * 4)) { const n = K.noise(x / 3, y / 3); const s = SOIL[n > 0.7 ? 3 : n > 0.45 ? 2 : n > 0.25 ? 1 : 0]; c = pk(s[0], s[1], s[2]); }
    // fallen leaves and twigs
    const lf = H2(x >> 1, y >> 1, 41); if (lf > 0.975) c = lf > 0.99 ? pk(96, 70, 40) : pk(60, 76, 34);
    // the thicket's shadow at its foot
    if (at(x, y - 2) === 1 || at(x, y - 5) === 1) { const [r, g, b] = un(c); c = pk(r * 0.5, g * 0.5, b * 0.55); }
    return c;
  }
  // the sky in the ground, by how deep in: veins of light, then the earth opening onto stars (drawn lit by
  // themselves: added after the night has darkened the rest)
  function skyAt(R, x, y) {
    const c0 = R.corr(x, y); if (c0 < 0.2) return 0; const c = (c0 - 0.2) / 0.8, c2 = c * c;
    const v = Math.abs(K.fbm(x / 38 + 3, y / 38 + 11, 3) - 0.5), w = 0.002 + 0.012 * c2;
    if (v < w && B(x, y) + 0.5 < 0.3 + c * 1.2) return K.noise(x / 60, y / 60) > 0.5 ? pk(150, 110, 255) : pk(110, 210, 255);
    const s = K.fbm(x / 70 + 9, y / 70 + 2, 3);
    if (s > 0.86 - 0.2 * c2) {
      const edge = s < 0.875 - 0.2 * c2;
      if (edge) return B(x, y) + 0.5 < 0.5 ? pk(70, 40, 140) : 0;
      if (H2(x, y, 77) > 0.985) return H2(x, y, 78) > 0.5 ? pk(240, 240, 255) : pk(160, 220, 255);
      const neb = K.fbm(x / 22, y / 22, 2);
      return neb > 0.6 ? pk(40, 22, 70) : neb > 0.45 ? pk(22, 14, 44) : pk(10, 8, 24);
    }
    if (H2(x, y, 79) > 0.998 - c2 * 0.004) return pk(200, 220, 255);
    return 0;
  }
  // the thicket: from the floor, a face of trunks in the dark, vines hanging, ferns at their feet; from above,
  // the canopy in clusters, moonlight on their crowns
  const BARK = [[18, 12, 12], [32, 22, 20], [48, 34, 28], [66, 48, 36], [86, 64, 46]];
  const LEAF = [[6, 14, 12], [10, 26, 18], [16, 40, 26], [26, 58, 34], [44, 84, 50], [70, 112, 80]];
  function wallAt(R, x, y, d, F, at) {
    const [L1, T1] = R.lightAt ? R.lightAt(x, y + Math.min(d, F)) : [1, 0], cr = R.corr(x, y + Math.min(d, F));
    if (d <= F && at(x, y + d) !== 0) {
      const top = F - d, wob = K.noise(x / 9, y / 70) * 5, id = Math.floor((x + wob) / 15), lx = (x + wob) - id * 15, tw = 6 + H2(id, 3, 2) * 5, inT = lx < tw;
      let c;
      if (inT && top > 8) {
        // a trunk: bark in vertical runs, lit on its left
        const f = lx / tw, grain = K.noise(x * 0.9, y / 6);
        const i = f < 0.25 ? 3 : f < 0.55 ? 2 : f < 0.85 ? 1 : 0; let k = Math.max(0, Math.min(4, i + (grain > 0.7 ? 1 : grain < 0.25 ? -1 : 0)));
        c = BARK[k];
        if (cr > 0.35 && K.noise(x / 4, y / 12) > 0.78 - cr * 0.1) c = [120, 90, 220];                // the light in the bark
      } else {
        // the dark between them: leaves, deeper toward the floor
        const n = K.fbm(x / 7, y / 7, 2); c = LEAF[n > 0.62 ? 3 : n > 0.45 ? 2 : 1];
        if (top < 10 && n > 0.55) c = LEAF[4];
      }
      // ferns spilling at the foot
      if (d < 12) { const fr = Math.sin(x * 0.9 + K.noise(x / 6, 1) * 6) * 4 + 7; if (d < fr) c = LEAF[d < fr - 3 ? 3 : 4]; }
      // vines hanging down the face
      const vx = (x + 400) % 23; if (vx === 0 && top < 20 + H2(x, 5, 9) * 34) c = LEAF[3];
      if (d <= 1) c = [8, 10, 10];
      let o = night(pk(c[0], c[1], c[2]), L1 * 0.85, T1, x, y);
      if (c[2] === 220) o = pk(140, 110, 240);
      return o;
    }
    // the canopy from above
    const n = K.fbm(x / 14 + 5, y / 14, 3), m = K.fbm(x / 5, y / 5, 2), lit = K.fbm((x - 3) / 14 + 5, (y - 3) / 14, 3) - n;
    let c = LEAF[n > 0.62 ? 2 : n > 0.48 ? 1 : 0];
    if (lit < -0.03 && m > 0.45) c = LEAF[n > 0.55 ? 4 : 3];                                    // the crowns, moonlit
    if (m > 0.78 && lit < 0) c = LEAF[5];
    if (at(x, y + 1) !== 1 || at(x, y + 2) !== 1) c = LEAF[3];
    let o = night(pk(c[0], c[1], c[2]), Math.min(0.5, L1), T1, x, y);
    if (cr > 0.45 && H2(x >> 1, y >> 1, 88) > 0.995 - cr * 0.006) o = pk(180, 150, 255);              // glints of the sky in the leaves
    return o;
  }
  R3.KIND = R3.KIND || {};
  R3.KIND.starfall = {
    prepare(R, def, at, W, H, tm) {
      corrField(R, def, tm);
      // how near the trail a point is (the way most walk: the line from torch to torch)
      const pts = def.props.filter((p) => p.k === "jtorch").map((p) => [p.x * T, p.y * T]);
      R.trail = (x, y) => { let b = 1e9; for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)), d = Math.hypot(ax + dx * u - x, ay + dy * u - y); if (d < b && l < 300 * 300) b = d; } return Math.max(0, 1 - b / (26 + K.noise(x / 30, y / 30) * 12)); };
    },
    floor(R, t, x, y, at) { const [L1, T1] = R.lightAt ? R.lightAt(x, y) : [0.3, 0]; const s = skyAt(R, x, y); return s || night(groundAt(R, t, x, y, at), L1, T1, x, y); },
    overlay(R, c, t, x, y, at) { const [L1, T1] = R.lightAt ? R.lightAt(x, y) : [1, 0]; const s = skyAt(R, x, y); return s || night(groundAt(R, t, x, y, at), L1, T1, x, y); },
    wall(R, x, y, d, F, at) { return wallAt(R, x, y, d, F, at); },
    void(R, x, y, k) { return pk(4, 6, 10); },
    lights(add, def, tm, T2) {
      for (const p of def.props) {
        if (p.k === "jtorch") add(p.x * T2, p.y * T2 - 14, 190, 1.0);
        else if (p.k === "starglass") add(p.x * T2, p.y * T2 - 8, 110, 0.55, 1);
        else if (p.k === "crater") add(p.x * T2, p.y * T2, 330, 0.9, 1);
      }
    },
    ground(ctx, L, ox, oy, LW, LH, t) { fireflies(ctx, L, ox, oy, LW, LH, t); },
    air(ctx, L, ox, oy, t, LW, LH) { skyMotes(ctx, L, ox, oy, t, LW, LH); },
  };
  // fireflies near the trail (fewer deeper in, where the motes of the sky drift instead)
  const FLIES = []; for (let k = 0; k < 40; k++) FLIES.push({ x: Math.random(), y: Math.random(), ph: Math.random() * TAU, sp: 0.3 + Math.random() * 0.5 });
  function fireflies(ctx, L, ox, oy, LW, LH, t) {
    const R = L.r3; if (!R || !R.corr) return;
    for (const f of FLIES) {
      const x = ox + ((f.x * LW + Math.sin(t * f.sp + f.ph) * 30) % LW + LW) % LW, y = oy + ((f.y * LH + Math.cos(t * f.sp * 0.8 + f.ph) * 20) % LH + LH) % LH, c = R.corr(x, y);
      const on = Math.sin(t * 2 + f.ph * 3) > 0.3; if (!on) continue;
      ctx.fillStyle = c > 0.4 ? "#b8a0ff" : "#d8ff9a"; ctx.fillRect(Math.round(x - ox), Math.round(y - oy), 1, 1);
    }
  }
  function skyMotes(ctx, L, ox, oy, t, LW, LH) {
    const R = L.r3; if (!R || !R.corr) return;
    const c = R.corr(ox + LW / 2, oy + LH / 2); if (c < 0.3) return;
    const n = Math.round(c * 30);
    for (let k = 0; k < n; k++) { const ph = (t * 0.08 + k * 0.137) % 1, x = ((H2(k, 1, 3) * LW + Math.sin(t * 0.5 + k) * 10) % LW), y = LH - ph * (LH + 20); ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.8; ctx.fillStyle = k % 3 ? "#a890ff" : "#8ae0ff"; ctx.fillRect(Math.round(x), Math.round(y), 1, k % 5 ? 1 : 2); }
    ctx.globalAlpha = 1;
  }

  // ================================================================== props
  const PR = Level.PROPS, cache = new Map(), cached = (k, fn) => { let a = cache.get(k); if (!a) { a = fn(); cache.set(k, a); } return a; };
  const lightHere = (L, x, y) => (L.r3 && L.r3.lightAt ? L.r3.lightAt(x, y) : [1, 0]);
  const FIRE = window.VFX ? VFX.FIRE : ["#3a0a06", "#8a1e08", "#d2501a", "#f8962e", "#ffd66e", "#fff6d8"];
  // a tiki torch: a pole of koa with a small carved face below the bowl, a cup of fire, smoke curling off it
  PR.jtorch = (p, L, o, x, y) => {
    const seed = (x * 7 + y * 3) % 11, KO = PAL.R.koa;
    const img = cached("jtorch", () => {
      const W = 12, H = 40, [cv, cx] = K.canvas(W, H), P = (c, X, Y, w, h) => { cx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; cx.fillRect(X, Y, w || 1, h || 1); };
      P([20, 12, 8], 4, 8, 4, 32); P(KO[2], 5, 8, 2, 31); P(KO[3], 5, 8, 1, 31);
      for (let k = 0; k < 6; k++) P(KO[1], 4, 12 + k * 5, 4, 1);                                   // the lashings
      // the small face carved below the bowl
      P([20, 12, 8], 3, 9, 6, 8); P(KO[3], 4, 9, 4, 7); P([16, 8, 6], 4, 11, 1, 1); P([16, 8, 6], 7, 11, 1, 1); P([16, 8, 6], 4, 14, 4, 1); P(KO[4], 4, 10, 1, 1);
      // the bowl
      P([20, 12, 8], 1, 4, 10, 5); P(KO[2], 2, 4, 8, 4); P(KO[4], 2, 4, 8, 1); P([40, 20, 10], 2, 3, 8, 1);
      return cv;
    });
    o.draw = (ctx, ox, oy, t, g) => {
      const X = Math.round(x - ox), Y = Math.round(y - oy);
      ctx.fillStyle = "rgba(6,8,12,0.4)"; ctx.fillRect(X - 4, Y - 1, 9, 2);
      ctx.drawImage(img, X - 6, Y - 38);
      VFX.flame(ctx, X, Y - 35, 7, 11 + Math.sin(t * 7 + seed) * 1.5, FIRE, t, seed, 3);
      if (Math.random() < 0.08) VFX.billow(x + (Math.random() - 0.5) * 3, y - 48, 1, "ash", { r: 1, sp: 6, rise: 18, size: 1.5, grow: 4, life: 1.6, a: 0.45 });
      if (Math.random() < 0.05) Combat.addPart({ x: x + (Math.random() - 0.5) * 4, y: y - 46, vx: (Math.random() - 0.5) * 10, vy: -26, g: -6, life: 0.8, col: "#ffc060", size: 1, kind: "ember", glow: true });
      if (g) { L.r3 && Level.glowAt(g, X, Y - 38, 46 + Math.sin(t * 9 + seed) * 4, "255,150,70", 0.55); }
    };
    o.solids = [[x - 4, y - 4, x + 4, y + 2]];
  };
  // a clump of fern, drawn once per light level where it stands (its fronds arching out from the middle)
  PR.jfern = (p, L, o, x, y) => {
    const [L1, T1] = lightHere(L, x, y - 6), v = ((x * 13 + y * 7) | 0) % 3, q = Math.round(Math.min(1.2, L1) * 6) / 6;
    const img = cached("jfern" + v + ":" + q + ":" + Math.round(T1 * 4), () => {
      const W = 40, Hh = 26, [cv, cx] = K.canvas(W, Hh), im = cx.createImageData(W, Hh), d = new Uint32Array(im.data.buffer), FE = PAL.R.fern;
      const put = (X, Y, c) => { X = Math.round(X); Y = Math.round(Y); if (X >= 0 && Y >= 0 && X < W && Y < Hh) d[Y * W + X] = night(pk(c[0], c[1], c[2]), q, T1, X, Y); };
      const n = 7 + v;
      for (let k = 0; k < n; k++) {
        const a = -Math.PI + (k + 0.5) / n * Math.PI + (H2(k, v, 3) - 0.5) * 0.3, len = 12 + H2(k, v, 4) * 7;
        for (let s = 0; s < len; s++) {
          const f = s / len, bx = W / 2 + Math.cos(a) * s, by = Hh - 3 + Math.sin(a) * s * 0.7 + f * f * 7;      // arching up and out, drooping at the tip
          put(bx, by, FE[2]);
          if (s % 2 === 0 && f > 0.15) for (const sd of [-1, 1]) { const la = a + sd * 1.2, ll = 3.5 * (1 - f * 0.7); for (let j = 1; j <= ll; j++) put(bx + Math.cos(la) * j, by + Math.sin(la) * j * 0.7 + j * 0.3, j < 2 ? FE[3] : sd < 0 ? FE[4] : FE[2]); }
        }
      }
      cx.putImageData(im, 0, 0); return cv;
    });
    o.draw = (ctx, ox, oy, t) => { const sw = Math.round(Math.sin(t * 0.8 + x * 0.05) * 0.6); ctx.drawImage(img, Math.round(x - 20 - ox + sw), Math.round(y - 24 - oy)); };
  };
  // glass of the sky, grown out of the ground: shards pointing up, violet and blue, light inside them
  PR.starglass = (p, L, o, x, y) => {
    const v = ((x * 3 + y * 5) | 0) % 4;
    const img = cached("sglass" + v, () => {
      const W = 26, Hh = 30, [cv, cx] = K.canvas(W, Hh), im = cx.createImageData(W, Hh), d = new Uint32Array(im.data.buffer);
      const RAMP = [[20, 10, 40], [50, 30, 110], [96, 70, 200], [140, 130, 240], [190, 210, 255], [240, 250, 255]];
      const n = 4 + (v % 2);
      for (let k = 0; k < n; k++) {
        const bx = W / 2 + (k - (n - 1) / 2) * 4 + (H2(k, v, 1) - 0.5) * 3, h = 10 + H2(k, v, 2) * 16 * (k === Math.floor(n / 2) ? 1.2 : 0.8), lean = (k - (n - 1) / 2) * 0.22, w = 2.4 + H2(k, v, 3) * 1.4;
        for (let j = 0; j < h; j++) { const hw = w * (1 - j / h), cxp = bx + lean * j; for (let o = -Math.ceil(hw) - 1; o <= Math.ceil(hw); o++) { const X = Math.round(cxp + o), Y = Hh - 2 - j; if (X < 0 || X >= W || Y < 0) continue; const f = (o + hw) / (2 * hw + 0.01); const c = o < -hw || o > hw - 0.5 ? RAMP[0] : f < 0.3 ? RAMP[4] : f < 0.6 ? RAMP[3] : RAMP[2]; d[Y * W + X] = pk(c[0], c[1], c[2]); } }
        d[Math.max(0, Hh - 2 - Math.floor(h)) * W + Math.round(bx + lean * h)] = pk(255, 255, 255);
      }
      cx.putImageData(im, 0, 0); return cv;
    });
    o.draw = (ctx, ox, oy, t, g) => {
      const X = Math.round(x - ox), Y = Math.round(y - oy);
      ctx.drawImage(img, X - 13, Y - 28);
      const tw = Math.sin(t * 3 + x) > 0.85; if (tw) { ctx.fillStyle = "#ffffff"; ctx.fillRect(X - 2 + v, Y - 20, 1, 1); }
      if (Math.random() < 0.04) Combat.addPart({ x: x + (Math.random() - 0.5) * 16, y: y - 10, vx: 0, vy: -14, g: -2, life: 1.4, col: Math.random() < 0.5 ? "#b8a0ff" : "#9ee8ff", size: 1, kind: "ember", glow: true });
      if (g) Level.glowAt(g, X, Y - 12, 26, "150,120,255", 0.35 + Math.sin(t * 2 + x) * 0.08);
    };
    o.solids = [[x - 8, y - 6, x + 8, y + 1]];
  };
  // the meteor's crater: a ring of torn-up earth thrown outward, scorched, and in the middle the ground
  // opened onto the night it came from; cracks running out from it, light pulsing along them
  PR.crater = (p, L, o, x, y) => {
    o.ground = true;
    const img = cached("crater", () => {
      const R = 92, W = R * 2 + 8, Hh = Math.round(R * 1.3) + 8, [cv, cx] = K.canvas(W, Hh), im = cx.createImageData(W, Hh), d = new Uint32Array(im.data.buffer), cxp = W / 2, cyp = Hh / 2;
      for (let Y = 0; Y < Hh; Y++) for (let X = 0; X < W; X++) {
        const dx = X - cxp, dy = (Y - cyp) / 0.62, a = Math.atan2(dy, dx), r = Math.hypot(dx, dy) / (R * (1 + 0.06 * Math.sin(a * 5) + 0.04 * Math.sin(a * 11)));
        if (r > 1.12) continue;
        let c;
        if (r > 0.86) { if (B(X, Y) + 0.5 < (1.12 - r) * 3.5) c = (dy < 0 ? [70, 58, 54] : [34, 26, 26]); else continue; }               // the thrown rim
        else if (r > 0.7) c = dy < 0 ? [22, 18, 22] : [48, 40, 42];                                                                 // its inner slope (lit on the far side)
        else if (r > 0.34) { c = [14, 12, 18]; if (H2(X >> 1, Y >> 1, 5) > 0.9) c = [26, 22, 30]; }                                   // scorched floor
        else { const neb = K.fbm(X / 16, Y / 16, 2); c = neb > 0.6 ? [46, 24, 90] : neb > 0.45 ? [24, 14, 52] : [8, 6, 20]; if (H2(X, Y, 9) > 0.975) c = [230, 236, 255]; }   // the night it came from
        d[Y * W + X] = pk(c[0], c[1], c[2]);
      }
      cx.putImageData(im, 0, 0); return { cv, W, Hh };
    });
    o.draw = (ctx, ox, oy, t, g) => {
      const X = Math.round(x - ox), Y = Math.round(y - oy);
      ctx.drawImage(img.cv, X - img.W / 2, Y - img.Hh / 2);
      // cracks out from the rim, light running along them
      for (let k = 0; k < 9; k++) {
        let a = (k / 9) * TAU + 0.3, px = X + Math.cos(a) * 60, py = Y + Math.sin(a) * 37;
        for (let s = 0; s < 22; s++) { a += (H2(k, s, 4) - 0.5) * 0.7; px += Math.cos(a) * 3; py += Math.sin(a) * 1.9; const on = ((s - t * 12 + k * 3) % 22 + 22) % 22 < 4; ctx.fillStyle = on ? "#c8b4ff" : "#2a1c44"; ctx.fillRect(Math.round(px), Math.round(py), on ? 2 : 1, 1); }
      }
      if (g) Level.glowAt(g, X, Y, 90, "130,100,255", 0.3 + Math.sin(t * 1.5) * 0.08);
    };
  };

  // ================================================================== the run
  // Each visit to a secret land is a run against the clock: it runs from the moment you arrive until the
  // anomaly's fight begins (that fight has no clock; an ahu stands before it). Shells lie all over, many out
  // of the way: each one takes seconds off your time, but none of them are yours to keep. Run out of time
  // and the land casts you out. Beat the anomaly and your time (less the shells) is ranked; the first time,
  // two celestial shards are yours.
  const Secret = (window.Secret = {});
  const SHELL_KINDS = () => Object.keys(Gear.SHELLS);
  E.levelTicks = E.levelTicks || [];
  E.levelTicks.push(function (dt, t, L, api, P) {
    const S = L.def.secret; if (!S) return;
    if (!L.run) {
      L.run = { t0: t, shells: 0, stop: 0, done: 0, failed: 0 };
      const ks = SHELL_KINDS();
      for (const [sx, sy] of L.def.runShells || []) L.pickups.push({ x: sx * T, y: sy * T, t0: t, shell: ks[(H2(sx, sy, 3) * ks.length) | 0], run: 1, beach: 1 });
    }
    const R = L.run, A = L.arenas.find((a) => a.secret);
    if (!R.stop && A && A.state === "active") { R.stop = t; L.banner = { title: A.title, sub: "The clock is stilled. Only this remains", t0: t }; }
    if (!R.stop && !R.failed && t - R.t0 > S.time) {
      R.failed = t; L.banner = { title: "THE RIFT CLOSES", sub: "The anomaly casts you out", t0: t }; api.sfx && api.sfx("portal");
    }
    if (R.failed && t - R.failed > 2.6 && !R.left) { R.left = 1; Level.leave && Level.leave("sanctum"); }
    if (A && A.state === "done" && !R.done) {
      R.done = t;
      const el = (R.stop || t) - R.t0, bonus = R.shells * (S.shellSec || 2), fin = Math.max(0, el - bonus), f = fin / S.time;
      const rank = f < 0.42 ? "S" : f < 0.58 ? "A" : f < 0.78 ? "B" : "C";
      const G = Gear.state(); G.secret = G.secret || {}; const rec = G.secret[L.name] || {}, first = !rec.done;
      if (!rec.best || fin < rec.best) { rec.best = fin; rec.rank = rank; }
      rec.done = 1; G.secret[L.name] = rec; Gear.changed && Gear.changed();
      L.banner = { title: "THE ANOMALY IS STILLED", sub: `Time ${clock(el)}  less shells ${clock(bonus)}  =  ${clock(fin)}   Rank ${rank}${first ? "" : "   Best " + clock(rec.best)}`, t0: t + 3 };
      if (first) { const b = L.enemies.find((q) => q.boss) || P, cx = (A.rect[0] + A.rect[2] + 1) * 16, cy = (A.rect[1] + A.rect[3] + 1) * 16; for (let k = 0; k < (A.shards || 2); k++) L.pickups.push({ x: cx + (k - 0.5) * 30, y: cy, t0: t, vy: -80, el: "celestial", beach: 1 }); void b; }
    }
  });
  Level.onRunShell = (b) => { const L = Level.cur; if (L && L.run) L.run.shells++; };
  const clock = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  Secret.clock = clock;
  // the clock and the run's shells, top-middle of the screen, in a small pixel hand of its own
  const DIG = { "0": ["###", "#.#", "#.#", "#.#", "###"], "1": [".#.", "##.", ".#.", ".#.", "###"], "2": ["###", "..#", "###", "#..", "###"], "3": ["###", "..#", ".##", "..#", "###"], "4": ["#.#", "#.#", "###", "..#", "..#"], "5": ["###", "#..", "###", "..#", "###"], "6": ["###", "#..", "###", "#.#", "###"], "7": ["###", "..#", ".#.", ".#.", ".#."], "8": ["###", "#.#", "###", "#.#", "###"], "9": ["###", "#.#", "###", "..#", "###"], ":": [".", "#", ".", "#", "."], "-": ["...", "...", "###", "...", "..."], "s": ["...", ".##", "##.", "..#", "##."] };
  function digits(ctx, str, x, y, sc, col) {
    let cx = x;
    for (const ch of str) { const g = DIG[ch]; if (!g) { cx += 2 * sc; continue; } for (let r = 0; r < 5; r++) for (let q = 0; q < g[r].length; q++) if (g[r][q] === "#") { ctx.fillStyle = "#1a0e24"; ctx.fillRect(cx + q * sc + 1, y + r * sc + 1, sc, sc); } for (let r = 0; r < 5; r++) for (let q = 0; q < g[r].length; q++) if (g[r][q] === "#") { ctx.fillStyle = col; ctx.fillRect(cx + q * sc, y + r * sc, sc, sc); } cx += (g[0].length + 1) * sc; }
    return cx - x;
  }
  const textW = (str, sc) => { let w = 0; for (const ch of str) { const g = DIG[ch]; w += g ? (g[0].length + 1) * sc : 2 * sc; } return w; };
  Secret.hud = (ctx, VW, VH, t, L) => {
    const S = L && L.def.secret, R = L && L.run; if (!S || !R) return;
    const el = (R.stop || t) - R.t0, rem = Math.max(0, S.time - el), low = !R.stop && rem < 30, str = R.stop ? clock(el) : clock(rem);
    const sc = 2, w = textW(str, sc), x = 30, y = 26;
    ctx.fillStyle = "rgba(14,8,24,0.55)"; ctx.fillRect(x - 6, y - 3, w + 12, 16);
    ctx.fillStyle = "rgba(160,130,255,0.6)"; ctx.fillRect(x - 6, y + 13, w + 12, 1);
    digits(ctx, str, x, y, sc, R.stop ? "#c8b8ff" : low && Math.sin(t * 10) > 0 ? "#ff6a5a" : "#f2ecff");
    // the run's shells: a small cowrie and how many, and what they are worth
    const n = String(R.shells), sx = x + w + 10, sy = y + 3;
    ctx.fillStyle = "#3a2a1c"; ctx.fillRect(sx, sy + 1, 7, 4); ctx.fillStyle = "#f4e6c8"; ctx.fillRect(sx + 1, sy, 5, 4); ctx.fillStyle = "#c8a878"; ctx.fillRect(sx + 1, sy + 3, 5, 1); ctx.fillStyle = "#3a2a1c"; ctx.fillRect(sx + 3, sy + 1, 1, 3);
    digits(ctx, n, sx + 10, sy, 1, "#f4e6c8");
  };
  // ================================================================== how they are found
  // Makani the Trader, once he is free and the Glowing Deep is clear, has seen where the first star fell; once
  // that land is done, he has heard of the second (the third is for a later land)
  Secret.reveal = () => {
    for (const [name, zi] of Object.entries(Level.SECRETS || {})) { const z = Level.ZONES[zi]; if (z && Level.unlocked.has(name) && !z.levels.includes(name)) z.levels.push(name); }
  };
  Secret.makani = () => {
    if (!Gear.rescued("vendor")) return null;
    if (Gear.flag("starChant") && Level.DEFS.starfall && !Level.unlocked.has("starfall")) return {
      lines: ["Back from the deep? Then listen. I have been waiting to tell someone.", "When I was carried off through the highlands I saw a star come down into the jungle under the crown. It burned violet. It is burning still.", "There is an old trail in, torches all along it. The geckos that came out of there had skin full of stars.", "I have marked it on Kahu Lā's globe. Go fast: whatever is open there won't stay open long.", "And the shells you see there: take what you can, but they belong to the sky. None of them will come home with you."],
      onEnd: () => { Level.unlock("starfall"); Secret.reveal(); },
    };
    if (Level.cleared.has("starfall") && Level.cleared.has("catacombs") && Level.DEFS.starsea && !Level.unlocked.has("starsea")) return {
      lines: ["You came back out of the jungle. Good.", "A sailor at the reef told me a second star went into the sea past the islands, down where the water is black.", "The sharks out there are wrong now, he says. Something in the deep shines like the night sky.", "It is on the globe, in the Archipelago. The same as before: be quick, and leave the shells to the sea."],
      onEnd: () => { Level.unlock("starsea"); Secret.reveal(); },
    };
    // the third: once the second is done and you've been up the mountain's flank
    if (Level.cleared.has("starsea") && Level.cleared.has("crust") && Level.DEFS.tikihall && !Level.unlocked.has("tikihall")) return {
      lines: ["I've one more for you. The last one.", "The old priests used to say there was a temple under the ruins older than the heiau, full of carved images. A hall of tikis.", "A third star went down through its roof. The diggers who went to look came back without their voices. One of them drew me a picture. Mouths. Just mouths.", "I'll mark it for you. Don't go hungry."],
      onEnd: () => { Level.unlock("tikihall"); Secret.reveal(); },
    };
    return null;
  };
})();
