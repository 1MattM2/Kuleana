// The Heart (Zone 3, level 3): the inner temple of the heiau, ancient and primal. Its art is the user's own
// tile sheet (assets/Temple_inside_variation.png, cut by tools/templegen.py):
//   - two stones, intermingled: the old orange stone of the inner rooms and shrines (floor tiles of fitted
//     cobbles, plain slabs, carved spirals and zigzags, cracked and broken ones, vines; a sun tile at the
//     heart of the throne), and black stone everywhere else (the same carvings, cut in obsidian-dark rock);
//   - walls of the sheet's courses: a frieze band of zigzags and lozenges, carved faces glaring out of the
//     wall, broken crenels with vines hanging off them, over a course of plain dressed blocks; the walls
//     of black rooms the same, in black stone; story panels and ancestor niches cut into them;
//   - fire is the only light: great torches on carved posts, torches on the walls, braziers, kukui lamps.
//     Their light flickers; between them the dark is deep (the spirits keep to it);
//   - shrines in the old way: an ʻanuʻu (the oracle tower, a frame wrapped in white kapa), a lele (the
//     offering stand on its four poles, offerings laid on it), rows of carved images; and the sheet's own
//     pieces: carved pillars (one broken), a column grown over with vines, a pedestal, a tiki pillar, a
//     broken wall with fallen carvings, a golden altar.
(function () {
  const R3 = window.Ruins3, T = 32, H2 = K.hash2, B = (x, y) => PAL.bayer(x, y);
  const pk = (r, g, b) => (255 << 24) | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0);
  const lum = (v) => (v & 255) * 0.3 + ((v >>> 8) & 255) * 0.59 + ((v >>> 16) & 255) * 0.11;
  const shade = (v, f) => pk(Math.min(255, (v & 255) * f), Math.min(255, ((v >>> 8) & 255) * f), Math.min(255, ((v >>> 16) & 255) * f));
  const mix = (a, b, f) => pk((a & 255) + ((b & 255) - (a & 255)) * f, ((a >>> 8) & 255) + (((b >>> 8) & 255) - ((a >>> 8) & 255)) * f, ((a >>> 16) & 255) + (((b >>> 16) & 255) - ((a >>> 16) & 255)) * f);
  // ---- the tiles: decoded to packed pixel arrays, and a black-stone twin of each
  let TX = null;
  const BLACK = [pk(8, 6, 10), pk(16, 13, 18), pk(26, 22, 28), pk(38, 33, 40), pk(52, 46, 54), pk(70, 62, 70), pk(94, 84, 92)];
  function tiles() {
    if (TX) return TX;
    const A = window.TEMPLE_ART, AL = A.ALPHA, dec = (n) => { const d = A[n], o = new Uint32Array(d.w * d.h); for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { const ch = d.rows[y][x]; if (ch === ".") continue; const q = d.pal[AL.indexOf(ch)]; o[y * d.w + x] = pk(q[0], q[1], q[2]); } return { w: d.w, h: d.h, d: o }; };
    // black stone: the same carving, its tones by brightness onto a ramp of near-black stone
    const blk = (t) => { const o = new Uint32Array(t.d.length); let lo = 255, hi = 0; for (const v of t.d) if (v) { const l = lum(v); if (l < lo) lo = l; if (l > hi) hi = l; } for (let i = 0; i < o.length; i++) { const v = t.d[i]; if (!v) continue; const k = Math.max(0, Math.min(6, Math.floor(((lum(v) - lo) / Math.max(1, hi - lo)) * 6.99))); o[i] = BLACK[k]; const g = (v >>> 8) & 255, r = v & 255; if (g > r + 10) o[i] = mix(BLACK[k], pk(40, 70, 36), 0.5); } return { w: t.w, h: t.h, d: o }; };
    const names = ["f_cobble", "f_carved", "f_vines", "f_sun", "f_broken", "f_slab", "w_face", "w_frieze", "w_plain", "w_crenel", "stairs"];
    TX = {}; for (const n of names) { TX[n] = dec(n); TX[n + "_b"] = blk(TX[n]); }
    // the orange stone's own ramp (for carvings cut into the orange walls)
    const all = []; for (const v of TX.w_plain.d) if (v) all.push(v); all.sort((a, b) => lum(a) - lum(b));
    TX.ORANGE = [0, 0.12, 0.28, 0.45, 0.62, 0.8, 0.95].map((q) => { const v = all[Math.floor(q * (all.length - 1))]; return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255]; });
    return TX;
  }
  R3.templeTiles = tiles;
  const tex = (t, x, y) => t.d[(((y % t.h) + t.h) % t.h) * t.w + (((x % t.w) + t.w) % t.w)];
  // which floor tile a cell gets: mostly cobbles and slabs, some carved, some broken, vines near the walls
  function floorTile(def, cx, cy, black, nearWall) {
    const h = H2(cx, cy, 77);
    for (const s of def.sunTiles || []) if (s[0] === cx && s[1] === cy) return black ? "f_sun_b" : "f_sun";
    let n = h < 0.42 ? "f_cobble" : h < 0.68 ? "f_slab" : h < 0.8 ? "f_carved" : h < 0.9 ? "f_broken" : nearWall ? "f_vines" : "f_cobble";
    return black ? n + "_b" : n;
  }
  R3.templeFloor = (def, t, x, y, at) => {
    const X = tiles(), cx = Math.floor(x / T), cy = Math.floor(y / T), black = t !== 18;
    const nearWall = at(x, y - 40) === 1 || at(x - 40, y) === 1 || at(x + 40, y) === 1;
    const n = floorTile(def, cx, cy, black, nearWall);
    let c = tex(X[n], x & 31, y & 31);
    if (!c) c = black ? BLACK[1] : pk(60, 30, 20);
    // where the two stones meet, a lip of dark mortar
    const tn = (dx, dy) => at(x + dx, y + dy);
    if ((t === 18) !== (tn(-2, 0) === 18) || (t === 18) !== (tn(2, 0) === 18) || (t === 18) !== (tn(0, -2) === 18) || (t === 18) !== (tn(0, 2) === 18)) c = shade(c, 0.6);
    // the foot of a wall: in its shadow
    if (at(x, y - 1) === 1 || at(x, y - 3) === 1) c = shade(c, 0.6);
    return c;
  };
  // the wall faces: a carved course over a course of plain blocks (orange stone over orange floor, black
  // over black); top: frieze, faces or broken crenels with vines, by stretches
  R3.templeWall = (x, y, d, F, at, foot) => {
    const X = tiles(), black = foot !== 18, sfx = black ? "_b" : "";
    if (d <= 1) return BLACK[0];
    const top = F - d;
    if (top < 0) return BLACK[0];
    let c;
    if (top >= F - 32) c = tex(X["w_plain" + sfx], x, top - (F - 32));
    else {
      const run = Math.floor(x / T), h = H2(run, Math.floor(y / 200), 13);
      const n = h < 0.55 ? "w_frieze" : h < 0.75 ? "w_face" : "w_crenel";
      c = tex(X[n + sfx], x, top);
      if (!c) c = BLACK[1];
    }
    if (top < 2) c = top === 0 ? BLACK[1] : shade(c, 1.15);
    return c;
  };
  R3.templeTop = (x, y, at) => {
    // the dark over the walls: black rock, a lit edge where it meets the top of a face
    if (at(x, y + 1) !== 1 || at(x, y + 2) !== 1) return BLACK[3];
    return H2(x >> 2, y >> 2, 3) > 0.97 ? BLACK[1] : BLACK[0];
  };
  R3.templeLight = (c, L1, T1, x, y) => {
    // firelight: the dark is deep; near the fires the stone warms toward orange, flickering is drawn live
    const l = Math.min(1.12, 0.27 + L1 * 0.9), q = B(x, y) * 0.06;
    let out = shade(c, l + q);
    if (L1 > 0.15) out = mix(out, pk(255, 150, 60), Math.min(0.22, (L1 - 0.15) * 0.3));
    return out;
  };

  // ================================================================== props
  const PR = Level.PROPS, artCache = new Map();
  const cached = (k, fn) => { let a = artCache.get(k); if (!a) { a = fn(); artCache.set(k, a); } return a; };
  const css = PAL.css;
  // a sheet prop, darkened to the light where it stands (and warmed)
  function litSprite(name, L1) {
    const S = Enemies.lib.templeArt(name), q = Math.round(Math.min(1, L1) * 6) / 6;
    return cached(name + ":" + q, () => {
      const [cv, cx] = K.canvas(S.w, S.h), im = cx.createImageData(S.w, S.h), o = new Uint32Array(im.data.buffer), l = 0.3 + q * 0.8;
      for (let i = 0; i < S.d.length; i++) { const v = S.d[i]; if (v) o[i] = mix(shade(v, l), pk(255, 150, 60), q * 0.12); }
      cx.putImageData(im, 0, 0); return cv;
    });
  }
  const lightHere = (L, x, y) => (L.r3 && L.r3.lightAt ? L.r3.lightAt(x, y)[0] : 1);
  for (const [k, name, sw] of [["tpillar", "p_brokenpillar", 9], ["tcolumn", "p_column", 8], ["tpedestal", "p_pedestal", 7], ["ttotem", "p_totem", 8], ["truin", "p_ruinwall", 13], ["taltar", "p_altar", 10]]) {
    PR[k] = (p, L, o, x, y) => {
      const img = litSprite(name, lightHere(L, x, y - 10));
      o.draw = (ctx, ox, oy, t, g) => {
        ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height + 3 - oy));
        if (k === "taltar" && g) Level.glowAt(g, x - ox, y - 16 - oy, 30, "255,200,90", 0.3 + 0.08 * Math.sin(t * 2));
      };
      o.solids = [[x - sw, y - 6, x + sw, y + 1]];
    };
  }
  // ---- fire: flames drawn in layers (dark red outside, orange, gold, a white heart), each tongue rising and
  // narrowing on its own beat; embers lifting off it
  function flame(ctx, X, Y, w, h, t, seed) {
    const F = PAL.R.fire, n = Math.max(3, Math.round(w / 2));
    for (let layer = 0; layer < 4; layer++) {
      const col = layer === 0 ? F[1] : layer === 1 ? F[2] : layer === 2 ? F[3] : F[4], k = 1 - layer * 0.24;
      for (let i = 0; i < n; i++) {
        const fx = X - w / 2 + (i + 0.5) * (w / n), ph = t * (7 + (i % 3)) + seed + i * 1.9, hh = h * k * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(ph)) * (1 - Math.abs(i - (n - 1) / 2) / n));
        const lean = Math.sin(t * 2.3 + seed + i) * 1.5;
        for (let s = 0; s < hh; s++) { const wd = Math.max(1, Math.round((w / n) * k * (1 - s / hh) * 1.4)); ctx.fillStyle = css(col); ctx.fillRect(Math.round(fx - wd / 2 + lean * (s / hh)), Math.round(Y - s), wd, 1); }
      }
    }
  }
  function ember(x, y) { Combat.addPart({ x: x + (Math.random() - 0.5) * 8, y, vx: (Math.random() - 0.5) * 16, vy: -30 - Math.random() * 40, g: -8, life: 0.6 + Math.random() * 0.8, col: css(PAL.R.fire[Math.random() < 0.5 ? 3 : 4]), size: 1, kind: "ember", glow: true }); }
  // the great torch: a carved koa post as tall as two men, a wide bowl of fire at its top
  function makeTorchPost() {
    const P = R3.painter(16, 64), KO = PAL.packed.koa, S = PAL.packed.ruin;
    for (let y = 10; y < 64; y++) for (let x = 4; x < 12; x++) { const face = Math.floor((y - 14) / 13), fy = (y - 14) % 13; let c = x < 6 ? KO[4] : x > 9 ? KO[1] : KO[3]; if (y >= 14 && (fy === 3 || fy === 4) && (x === 6 || x === 9)) c = KO[0]; if (y >= 14 && fy >= 7 && fy <= 9 && x > 5 && x < 10) c = fy === 8 ? PAL.packed.kapa[1] : KO[0]; if (y >= 14 && fy === 12) c = KO[1]; P.set(x, y, c); void face; }
    for (let y = 4; y < 11; y++) for (let x = 0; x < 16; x++) { const w = 8 - (y - 4) * 0.6; if (Math.abs(x + 0.5 - 8) > w) continue; P.set(x, y, y === 4 ? S[5] : y < 7 ? S[3] : S[2]); }
    for (let y = 58; y < 64; y++) for (let x = 2; x < 14; x++) P.set(x, y, y === 58 ? S[5] : S[2]);
    return P.done(true);
  }
  PR.bigtorch = (p, L, o, x, y) => {
    const img = cached("torchpost", makeTorchPost), seed = (x * 7 + y * 3) % 10;
    o.draw = (ctx, ox, oy, t, g) => {
      const X = Math.round(x - 8 - ox), Y = Math.round(y - 63 - oy);
      ctx.drawImage(img, X, Y);
      flame(ctx, X + 8, Y + 4, 14, 20 + Math.sin(t * 5 + seed) * 2, t, seed);
      if (Math.random() < 0.25) ember(x, y - 70);
      if (g) { const fl = 0.85 + 0.1 * Math.sin(t * 9 + seed) + 0.06 * Math.sin(t * 23 + seed * 3); Level.glowAt(g, x - ox, y - 70 - oy, 120 * fl, "255,150,60", 0.5 * fl); Level.glowAt(g, x - ox, y - 72 - oy, 40, "255,220,150", 0.6 * fl); }
    };
    o.solids = [[x - 6, y - 5, x + 6, y + 1]];
  };
  // a torch set into the wall: an iron-black bracket, a bundle of kukui nut torch burning, soot above it
  PR.walltorch = (p, L, o, x, y) => {
    const seed = (x * 5 + y) % 10;
    o.draw = (ctx, ox, oy, t, g) => {
      const X = Math.round(x - ox), Y = Math.round(y - 34 - oy), KO = PAL.R.koa, OB = PAL.R.obsidian;
      ctx.fillStyle = "rgba(10,6,8,0.45)"; ctx.fillRect(X - 3, Y - 30, 7, 14); ctx.fillRect(X - 2, Y - 36, 5, 6);
      ctx.fillStyle = css(OB[0]); ctx.fillRect(X - 4, Y + 6, 9, 3); ctx.fillRect(X - 1, Y + 2, 3, 6);
      ctx.fillStyle = css(KO[2]); ctx.fillRect(X - 2, Y - 4, 5, 7); ctx.fillStyle = css(KO[4]); ctx.fillRect(X - 2, Y - 4, 2, 7); ctx.fillStyle = css(PAL.R.kapa[2]); ctx.fillRect(X - 2, Y - 1, 5, 1);
      flame(ctx, X + 0.5, Y - 4, 8, 13 + Math.sin(t * 6 + seed) * 2, t, seed);
      if (Math.random() < 0.12) ember(x, y - 48);
      if (g) { const fl = 0.85 + 0.12 * Math.sin(t * 11 + seed) + 0.05 * Math.sin(t * 27 + seed); Level.glowAt(g, x - ox, y - 42 - oy, 80 * fl, "255,150,60", 0.42 * fl); }
    };
  };
  // ---- the ʻanuʻu: a tall frame of poles wrapped in white kapa, where the priest spoke with the gods
  function makeAnuu() {
    const W = 28, H = 76, P = R3.painter(W, H), KO = PAL.packed.koa, KP = PAL.packed.kapa;
    for (let y = 6; y < H - 2; y++) { const w = 9 - (y < 16 ? (16 - y) * 0.5 : 0); for (let x = 0; x < W; x++) { const dx = x + 0.5 - W / 2; if (Math.abs(dx) > w) continue; const fold = Math.sin(dx * 1.4 + y * 0.12) * 0.5 + (dx < 0 ? 0.3 : -0.2); let c = KP[fold > 0.3 ? 5 : fold > -0.1 ? 4 : 3]; if (y % 14 === 0) c = KP[1]; if ((y % 14 === 6) && Math.abs(dx) < w - 1) c = KP[2]; P.set(x, y, c); } }
    for (const px of [3, W - 4]) for (let y = 0; y < H; y++) { P.set(px, y, KO[y < 3 ? 4 : 2]); P.set(px + 1, y, KO[1]); }
    for (let y = 0; y < 6; y++) for (let x = 5; x < W - 5; x++) if ((x + y) % 4 === 0) P.set(x, y, KO[3]);
    for (let x = 0; x < W; x++) { P.set(x, H - 2, KO[2]); P.set(x, H - 1, KO[1]); }
    return P.done(true);
  }
  PR.anuu = (p, L, o, x, y) => { const img = cached("anuu", makeAnuu), lit = lightHere(L, x, y - 10); o.draw = (ctx, ox, oy) => { ctx.globalAlpha = 1; ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height + 2 - oy)); if (lit < 0.6) { ctx.globalAlpha = (0.6 - lit) * 0.9; ctx.drawImage(darkOf(img), Math.round(x - img.width / 2 - ox), Math.round(y - img.height + 2 - oy)); ctx.globalAlpha = 1; } }; o.solids = [[x - 12, y - 6, x + 12, y + 1]]; };
  const darks = new Map();
  function darkOf(img) { let v = darks.get(img); if (v) return v; const [cv, cx] = K.canvas(img.width, img.height); cx.drawImage(img, 0, 0); cx.globalCompositeOperation = "source-in"; cx.fillStyle = "#07050a"; cx.fillRect(0, 0, img.width, img.height); darks.set(img, cv); return cv; }
  // ---- the lele: an offering stand on four poles, its platform of lashed sticks, offerings on it (a pig, a
  // bunch of bananas, coconuts, a lei)
  function makeLele() {
    const W = 36, H = 44, P = R3.painter(W, H), KO = PAL.packed.koa, SO = PAL.packed.soil, U = PAL.packed.sun, HB = PAL.packed.hibiscus, FE = PAL.packed.fern;
    for (const px of [3, 9, W - 10, W - 4]) for (let y = 14; y < H; y++) { P.set(px, y, KO[3]); P.set(px + 1, y, KO[1]); }
    for (let y = 16; y < 20; y++) for (let x = 1; x < W - 1; x++) P.set(x, y, y === 16 ? KO[5] : (x % 3 === 0 ? KO[1] : KO[3]));
    // offerings: a roast pig, bananas, coconuts, a lei
    for (let y = 8; y < 16; y++) for (let x = 6; x < 20; x++) { const q = ((x - 13) / 7) ** 2 + ((y - 12.5) / 3.6) ** 2; if (q < 1) P.set(x, y, q > 0.7 ? SO[1] : y < 11 ? SO[4] : SO[3]); }
    P.set(6, 11, SO[2]); P.set(7, 10, SO[1]);
    for (let k = 0; k < 4; k++) for (let y = 7; y < 15; y++) P.set(23 + k, y - (k % 2), y < 9 ? FE[3] : U[y < 12 ? 4 : 3]);
    for (const cx of [29, 32]) for (let y = 11; y < 16; y++) for (let x = cx - 2; x <= cx + 2; x++) if ((x - cx) ** 2 + (y - 13.5) ** 2 < 6) P.set(x, y, x < cx ? SO[3] : SO[1]);
    for (let k = 0; k < 14; k++) P.set(4 + k * 2, 20 + (k % 2), HB[k % 3 === 0 ? 4 : 2]);
    return P.done(true);
  }
  PR.lele = (p, L, o, x, y) => { const img = cached("lele", makeLele); o.draw = (ctx, ox, oy) => ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height + 2 - oy)); o.solids = [[x - 16, y - 6, x + 16, y + 1]]; };

  // ---- the haze of smoke that hangs under the ceiling, lit from below by the fires (drawn live)
  R3.templeAir = (ctx, L, ox, oy, LW, LH, t) => {
    for (const p of L.def.props) {
      if (p.k !== "bigtorch") continue;
      const X = p.x * T - ox, Y = p.y * T - 80 - oy; if (X < -80 || X > LW + 80 || Y < -80 || Y > LH + 80) continue;
      for (let k = 0; k < 7; k++) { const ph = (t * 0.08 + k / 7 + p.x * 0.13) % 1, px = X + Math.sin(ph * 6 + k) * 18, py = Y - ph * 60; ctx.globalAlpha = 0.12 * Math.sin(Math.PI * ph); ctx.fillStyle = "#3a2a2a"; ctx.fillRect(Math.round(px) - 6, Math.round(py) - 2, 12, 4); }
    }
    ctx.globalAlpha = 1;
  };
})();
