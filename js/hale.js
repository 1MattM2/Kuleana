// The village's houses, outside and in. Each one is built in its own way, for who lives in it:
//   HALE ALIʻI (the chiefess)    a great hall on a stepped paepae of dressed basalt, a hipped roof of old dark
//                                pili with a lei of red and yellow feathers along its ridge, carved posts, a
//                                band of kapa triangles, blue curtains, kāhili (feather standards) either side.
//                                Inside: a long koa-floored hall, a great mat, kukui lamps, the chiefess's seat
//                                on a dais under a feather cloak, and the story of these days painted on kapa
//                                panels along the wall (a panel for each land you've won back).
//   PONO'S WORKSHOP (the builder) an open-fronted shed of posts under a roof of split boards held down with
//                                stones, a hoist with a log swinging from it, a plank deck. Inside: the tool
//                                wall, his plans pinned up (the houses he's raised inked in), a canoe hull on
//                                trestles that he's always working at, and the materials you've brought him
//                                piled where you can see them.
//   HALE LAPAʻAU (the healer)     a round house with a dome of green ti leaves laid like scales, walls of pale
//                                woven lauhala, a ring of river stones, an arched door with a white curtain.
//                                Inside: herbs drying from the rafter, gourds on shelves, two sleeping mats,
//                                a hearth with a steaming calabash, her poi board where she pounds medicine,
//                                a stone basin of water, plants in calabashes.
//   KEKOA'S HALE (the warrior)    walls of black logs, a steep roof of smoke-dark thatch with its rafters
//                                crossed above the peak like spears, a band of shark teeth, a carved war mask
//                                over a red curtain, crossed spears planted by the door, a pahu drum.
//                                Inside: a training ring of sand, a dummy he beats, weapon racks along the
//                                wall, the war banner, torches, the drum, a bench and whetstone.
// The forge and Hale Koa keep their own (js/forge.js, js/dojo.js). When someone is at home their doorway is
// lit (see js/village.js for when people go in and come out).
(function () {
  const T = K.TILE, TAU = Math.PI * 2, H2 = K.hash2, B = PAL.bayer, R = () => PAL.R;
  const Hl = (window.Hale = {});
  const G = () => window.__G;
  const css = (c, a) => (a === undefined ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // a ramp picked with the ordered dither (the only way gradients are made in this game)
  const rp = (r, v, x, y, s) => r[clamp(Math.round(v * (r.length - 1) + B(x, y) * (s === undefined ? 1 : s)), 0, r.length - 1)];
  const mix = (a, b, m) => [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, a[2] + (b[2] - a[2]) * m];
  function paint(w, h, fn) {
    const [cv, c] = K.canvas(w, h), im = c.createImageData(w, h), d = im.data;
    const put = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (!col || x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; };
    const get = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h) return null; const i = (y * w + x) * 4; return d[i + 3] ? [d[i], d[i + 1], d[i + 2]] : null; };
    fn(put, get, w, h); c.putImageData(im, 0, 0); return cv;
  }
  // extra ramps for the houses (built from the master palette's hues)
  const OLDTHATCH = [[40, 26, 16], [78, 52, 28], [118, 84, 44], [156, 116, 62], [188, 148, 84]];
  const WEATHER = [[40, 36, 38], [70, 62, 60], [102, 92, 84], [134, 122, 106], [166, 154, 132], [194, 184, 160]];
  const SOOT = [[14, 10, 12], [28, 20, 20], [44, 32, 28], [64, 46, 36], [88, 64, 46]];
  const LEAF = [[14, 44, 28], [22, 74, 40], [34, 106, 50], [56, 138, 60], [92, 170, 74], [140, 206, 104]];
  const WEAVE = [[96, 74, 48], [146, 116, 74], [186, 154, 104], [214, 188, 136], [234, 216, 170]];
  const RIVER = [[44, 50, 50], [72, 80, 78], [104, 112, 106], [138, 146, 136], [176, 182, 168]];

  // ================================================================== OUTSIDE
  // each: w, h (the art), doorY (how far up from the base the threshold is), gap (half the doorway's width),
  // depth (how deep the footprint goes), bake() and live(ctx, X, Y, t, home) drawn over it, glow()
  const EXT = {};
  EXT.hq = { w: 150, h: 128, doorY: 28, gap: 15, depth: 62, bake() {
    const KO = R().koa, ST = R().stone, KP = R().kapa, SUN = R().sun, HB = R().hibiscus;
    return paint(150, 128, (put) => {
      // the paepae: three courses of fitted basalt stepping out, dressed steps up the middle
      for (const [y0, y1, x0, x1] of [[100, 108, 8, 142], [108, 117, 4, 146], [117, 128, 0, 150]]) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const row = y - y0, off = (y0 >> 2) * 5, bi = Math.floor((x + off) / 9), v = H2(bi, y0, 41), dep = row / (y1 - y0);
        let c = y === y0 ? ST[4] : y === y1 - 1 ? ST[0] : (x + off) % 9 === 0 ? ST[0] : rp(ST, 0.36 + v * 0.3 - dep * 0.25, x, y);
        if (Math.abs(x - 75) < 17) c = y === y0 ? ST[5] : row < 2 ? ST[4] : Math.abs(x - 75) === 16 ? ST[1] : rp(ST, 0.6 - dep * 0.3, x, y);
        if (H2(x, y, 5) > 0.985 && Math.abs(x - 75) > 17) c = [70, 96, 60];     // a little moss in the joints
        put(x, y, c);
      }
      // walls of koa planks
      for (let y = 62; y < 100; y++) for (let x = 12; x < 138; x++) { const pl = Math.floor((x - 12) / 6), e = (x - 12) % 6; put(x, y, e === 0 ? KO[1] : rp(KO, 0.45 + H2(pl, 3, 7) * 0.18 + (e === 1 ? 0.12 : 0) - (y - 62) / 38 * 0.18, x, y)); }
      // the band of kapa triangles under the eaves
      for (let y = 66; y < 74; y++) for (let x = 12; x < 138; x++) { const u = (x - 12) % 8, tri = y - 66 >= Math.abs(u - 4); put(x, y, y === 66 || y === 73 ? KP[0] : tri ? ((Math.floor((x - 12) / 8) % 2) ? KP[1] : KP[0]) : KP[3]); }
      // carved posts, each a stack of faces (pāpālua eyes inlaid with shell)
      for (const px0 of [10, 38, 106, 134]) for (let y = 58; y < 100; y++) for (let k = 0; k < 6; k++) { const ph = (y - 58) % 14; let c = k === 0 || k === 5 ? KO[0] : k === 1 ? KO[5] : KO[3]; if (ph < 3 && k > 0 && k < 5) c = KO[1]; if (ph === 6 && (k === 1 || k === 4)) c = R().bone[5]; if (ph === 10 && k > 1 && k < 4) c = KO[0]; put(px0 + k, y, c); }
      // the doorway, and its blue curtains drawn back
      for (let y = 68; y < 100; y++) for (let x = 60; x < 90; x++) put(x, y, x === 60 || x === 89 || y === 68 ? KO[0] : [16, 12, 14]);
      for (let y = 69; y < 100; y++) { const cw = Math.max(2, Math.round(9 - (y - 69) * 0.2)); for (let k = 0; k < cw; k++) for (const xx of [61 + k, 88 - k]) put(xx, y, k === cw - 1 ? SUN[4] : (xx + y) % 6 < 2 ? [56, 68, 146] : [34, 42, 104]); }
      // the hipped roof: a front plane and two darker hip ends, laid in courses of old pili
      for (let y = 4; y < 64; y++) { const u = (y - 4) / 58, half = Math.round(30 + u * 45), hipIn = Math.round(half - (12 + u * 8));
        for (let x = 75 - half; x < 75 + half; x++) { const dx = x - 75, side = Math.abs(dx) > hipIn, course = (y - 4) % 5, strand = H2(x, (y - 4) / 5 | 0, 11);
          let v = 0.66 - u * 0.12 + (strand - 0.5) * 0.28 - (course === 4 ? 0.22 : 0); if (side) v -= 0.24 + (dx > 0 ? 0.1 : 0); if (Math.abs(Math.abs(dx) - hipIn) < 1) v = 0.05;
          put(x, y, rp(OLDTHATCH, v, x, y)); } }
      for (let x = 0; x < 150; x++) { const len = 1 + ((H2(x, 9, 3) * 4) | 0); for (let y = 62; y < 62 + len; y++) put(x, y, y === 61 + len ? OLDTHATCH[0] : OLDTHATCH[x % 3 ? 2 : 1]); }
      // the lei of feathers along the ridge, carved finials at its ends
      for (let x = 44; x < 106; x++) { put(x, 2, KO[0]); put(x, 3, (x >> 1) % 2 ? HB[2] : SUN[4]); put(x, 4, (x >> 1) % 2 ? SUN[5] : HB[3]); put(x, 5, (x >> 1) % 2 ? HB[1] : SUN[3]); put(x, 6, KO[1]); }
      for (const fx of [42, 106]) for (let y = 0; y < 8; y++) { put(fx, y, KO[0]); put(fx + 1, y, KO[4]); put(fx + 2, y, KO[2]); }
    });
  }, live(ctx, X, Y, t, home) {
    // kāhili either side of the steps: tall koa poles, a column of feathers on top stirring in the wind
    for (const s of [-1, 1]) { const px = X + s * 60, top = Y - 112, sw = Math.sin(t * 1.4 + s) * 1.2;
      for (let y = top + 22; y < Y - 26; y++) { ctx.fillStyle = (y - top) % 7 === 0 ? "#f2c040" : "#3a2214"; ctx.fillRect(px - 1, y, 3, 1); }
      for (let y = 0; y < 24; y++) { const bulge = Math.round(5 + Math.sin(y / 24 * Math.PI) * 2), off = Math.round(sw * (1 - y / 24)); for (let x = -bulge; x <= bulge; x++) { const band = Math.floor(y / 4) % 3; ctx.fillStyle = band === 1 ? (Math.abs(x) === bulge ? "#7a1418" : "#c8282c") : (Math.abs(x) === bulge ? "#a07018" : x < 0 ? "#f8d050" : "#e0b030"); if (H2(x + 9, y, 4) > 0.82) ctx.fillStyle = "#fff0a0"; ctx.fillRect(px + x + off, top + y, 1, 1); } } }
    // torches on the paepae
    for (const s of [-1, 1]) { const tx = X + s * 44, ty = Y - 30; ctx.fillStyle = "#3a2214"; ctx.fillRect(tx, ty - 12, 2, 12); torch(ctx, tx + 1, ty - 13, t, s); }
    if (home) doorLight(ctx, X, Y - 28, 26, 30, t, [255, 200, 120]);
  }, glow(g, X, Y, t, home) { for (const s of [-1, 1]) glowAt(g, X + s * 44, Y - 46, 30, "255,170,80", 0.4); if (home) glowAt(g, X, Y - 44, 34, "255,190,110", 0.35); } };

  EXT.yard = { w: 124, h: 96, doorY: 12, gap: 18, depth: 54, bake() {
    const KO = R().koa, ST = R().stone;
    return paint(124, 96, (put) => {
      // the deck of planks
      for (let y = 84; y < 96; y++) for (let x = 2; x < 122; x++) { const row = (y - 84) >> 2, j = (x + row * 13) % 22 === 0; put(x, y, y === 84 ? KO[5] : (y - 84) % 4 === 3 || j ? KO[1] : rp(KO, 0.55 + H2((x + row * 13) / 22 | 0, row, 3) * 0.2 - (y - 84) / 12 * 0.2, x, y)); }
      // the open front: the shadowed inside, the tool wall at its back, the bench
      for (let y = 36; y < 84; y++) for (let x = 6; x < 118; x++) { const u = (y - 36) / 48; let c = rp(SOOT, 0.25 + u * 0.55, x, y); if (y > 72) c = rp(R().koa, 0.35 + H2(x >> 1, y, 9) * 0.25, x, y); put(x, y, c); }
      for (let x = 6; x < 118; x++) if (H2(x, 1, 2) > 0.6) put(x, 73 + ((H2(x, 2, 2) * 9) | 0), KO[6]);            // shavings on the floor
      for (let k = 0; k < 6; k++) { const ax = 14 + k * 8; for (let y = 42; y < 58; y++) put(ax, y, KO[3]); for (let y = 42; y < 47; y++) for (let x = 1; x < 4; x++) put(ax + x, y, ST[2 + (y % 2)]); put(ax + 1, 46, R().bone[3]); }   // adzes hung on the wall
      for (let y = 46; y < 58; y++) for (let x = 84; x < 108; x++) if (Math.hypot(x - 96, y - 52) < 6 && Math.hypot(x - 96, y - 52) > 3) put(x, y, (x + y) % 3 ? [200, 176, 120] : [150, 126, 80]);   // a coil of rope
      for (let x = 60; x < 116; x++) { put(x, 64, KO[5]); put(x, 65, KO[3]); put(x, 66, KO[1]); } for (const lx of [62, 112]) for (let y = 66; y < 76; y++) put(lx, y, KO[1]);   // the bench
      // posts
      for (const px0 of [4, 38, 80, 114]) for (let y = 32; y < 86; y++) for (let k = 0; k < 6; k++) put(px0 + k, y, k === 0 || k === 5 ? KO[0] : k === 1 ? KO[5] : rp(KO, 0.55 - (k - 2) * 0.08, px0 + k, y));
      // the roof of split boards, laid down the slope, battens across, stones to hold it in the wind
      for (let y = 2; y < 38; y++) { const half = Math.round(56 + (y - 2) / 36 * 6); for (let x = 62 - half; x < 62 + half; x++) { const bd = Math.floor((x + 200) / 5), e = (x + 200) % 5; let v = 0.5 + (H2(bd, 1, 23) - 0.5) * 0.5 - (y - 2) / 36 * 0.12 + (e === 1 ? 0.15 : 0); if (e === 0) v = 0.08; if (y === 14 || y === 26) v = 0.02; if (y === 15 || y === 27) v = 0.7; put(x, y, rp(WEATHER, v, x, y)); } }
      for (const [sx, sy] of [[16, 12], [46, 24], [70, 12], [98, 24], [30, 24], [86, 12]]) for (let y = -2; y <= 1; y++) for (let x = -3; x <= 3; x++) if (x * x / 9 + y * y / 4 <= 1) put(sx + x, sy + y, y < 0 ? ST[4] : ST[2]);
      // the eave board, with Pono's sign: an adze carved and inked
      for (let y = 36; y < 41; y++) for (let x = 2; x < 122; x++) put(x, y, y === 36 ? KO[5] : y === 40 ? KO[0] : KO[2]);
      for (let y = 34; y < 44; y++) for (let x = 52; x < 72; x++) put(x, y, x === 52 || x === 71 || y === 34 || y === 43 ? KO[0] : KO[4]);
      for (let k = 0; k < 8; k++) put(56 + k, 41 - k, KO[0]); for (let y = 36; y < 40; y++) for (let x = 63; x < 68; x++) put(x, y, ST[1]);
    });
  }, live(ctx, X, Y, t, home) {
    // the hoist beside it: two poles leaning together, a rope through a block, a log turning slowly on it
    const hx = X - 70, top = Y - 84;
    ctx.fillStyle = "#4a3420"; for (let y = 0; y < 82; y++) { ctx.fillRect(Math.round(hx - 12 + y * 0.12), top + y, 2, 1); ctx.fillRect(Math.round(hx + 12 - y * 0.12) - 1, top + y, 2, 1); }
    ctx.fillStyle = "#c8b080"; ctx.fillRect(hx - 3, top + 1, 6, 3); ctx.fillStyle = "#2a1a10"; ctx.fillRect(hx - 2, top + 4, 4, 3);
    const sw = Math.sin(t * 0.9) * 3, ly = top + 40, lx = hx + sw; ctx.fillStyle = "#d8c490"; for (let y = top + 7; y < ly; y++) ctx.fillRect(Math.round(hx + sw * (y - top) / 40), y, 1, 1);
    ctx.save(); ctx.translate(Math.round(lx), ly + 3); ctx.rotate(Math.sin(t * 0.7) * 0.08); ctx.fillStyle = "#5a3a20"; ctx.fillRect(-16, -3, 32, 6); ctx.fillStyle = "#8a5a30"; ctx.fillRect(-16, -3, 32, 2); ctx.fillStyle = "#d8b080"; ctx.fillRect(-17, -3, 2, 6); ctx.fillRect(15, -3, 2, 6); ctx.fillStyle = "#c8a060"; ctx.fillRect(-1, -4, 2, 8); ctx.restore();
    // the stack of logs on the other side
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - r; k++) { const cx = X + 72 + k * 9 + r * 4.5, cy = Y - 4 - r * 7; ctx.fillStyle = "#4a2a16"; ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, TAU); ctx.fill(); ctx.fillStyle = "#d8b07a"; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, TAU); ctx.fill(); ctx.fillStyle = "#a87a48"; ctx.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 1, 1); }
    // a lamp hung in the bay when he's home, and dust turning in its light
    if (home) { ctx.fillStyle = "#3a2214"; ctx.fillRect(X - 1, Y - 58, 1, 8); ctx.fillStyle = "#8a6a40"; ctx.fillRect(X - 3, Y - 50, 5, 4); ctx.fillStyle = Math.sin(t * 9) > -0.3 ? "#ffd27a" : "#ffb050"; ctx.fillRect(X - 2, Y - 49, 3, 2);
      for (let k = 0; k < 7; k++) { const u = (t * 0.12 + k / 7) % 1; ctx.fillStyle = `rgba(255,230,170,${0.6 * Math.sin(u * Math.PI)})`; ctx.fillRect(Math.round(X - 14 + H2(k, 1, 4) * 28 + Math.sin(t + k) * 3), Math.round(Y - 22 - u * 26), 1, 1); } }
  }, glow(g, X, Y, t, home) { if (home) glowAt(g, X, Y - 40, 44, "255,200,120", 0.4 + 0.05 * Math.sin(t * 7)); } };

  EXT.clinic = { w: 112, h: 100, doorY: 12, gap: 13, depth: 52, bake() {
    const KO = R().koa;
    return paint(112, 100, (put) => {
      // the ring of river stones
      for (let k = 0; k < 26; k++) { const sx = 4 + k * 4.2, sy = 92 + (k % 2) * 3; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x / 10 + y * y / 7 <= 1) put(sx + x, sy + y, rp(RIVER, 0.55 - y * 0.12 - x * 0.04 + H2(k, 1, 3) * 0.2, sx + x, sy + y)); }
      // the round wall of woven lauhala: shaded off at the sides so it reads round
      for (let y = 50; y < 90; y++) for (let x = 8; x < 104; x++) { const u = (x - 56) / 48, round = 1 - u * u, d = ((x + y) >> 2) & 1, e = ((x - y + 300) >> 2) & 1; let v = 0.35 + round * 0.55 - (y - 50) / 40 * 0.12; if (((x + y) & 3) === 0 || ((x - y + 300) & 3) === 0) v -= 0.25; else if (d ^ e) v += 0.08; put(x, y, rp(WEAVE, v, x, y)); }
      // round windows either side, herbs hung inside them
      for (const wx of [26, 86]) for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const r = Math.hypot(x, y); if (r <= 6) put(wx + x, 66 + y, r > 5 ? KO[1] : y < -1 && Math.abs(x) < 4 && (x & 1) ? LEAF[3] : [26, 22, 18]); }
      // the arched door and its white curtain, ferns tucked at its sides
      for (let y = 64; y < 90; y++) for (let x = 43; x < 69; x++) { const ar = y < 74 ? Math.hypot(x - 56, (y - 74) * 1.3) <= 13 : true; if (!ar) continue; const edge = y < 74 ? Math.hypot(x - 56, (y - 74) * 1.3) > 11.6 : x < 45 || x > 66; put(x, y, edge ? KO[1] : [20, 16, 14]); }
      for (let y = 66; y < 90; y++) { const cw = Math.max(2, Math.round(8 - (y - 66) * 0.22)); for (let k = 0; k < cw; k++) for (const xx of [45 + k, 66 - k]) { const inArch = y >= 74 || Math.hypot(xx - 56, (y - 74) * 1.3) <= 11.5; if (inArch) put(xx, y, k === cw - 1 ? [190, 186, 170] : (y + k) % 5 === 0 ? [214, 208, 190] : [240, 236, 222]); } }
      for (const fx of [41, 70]) for (let k = 0; k < 9; k++) { put(fx + (fx < 56 ? -k * 0.3 : k * 0.3), 68 + k * 2, LEAF[3]); put(fx + (fx < 56 ? -1 - k * 0.3 : 1 + k * 0.3), 69 + k * 2, LEAF[4]); }
      // the dome of ti leaves, laid like scales, each leaf with a lighter tip and a vein
      for (let y = 2; y < 56; y++) for (let x = 0; x < 112; x++) {
        const nx = (x - 56) / 56, ny = (y - 54) / 52; if (nx * nx + ny * ny > 1) continue;
        const row = Math.floor(y / 6), off = (row % 2) * 5, lx = (x + off) % 10, ly = y % 6, inLeaf = Math.abs(lx - 5) <= 5 - ly * 0.5;
        const light = 0.62 - nx * 0.3 - (y / 56) * 0.18 + (ny < -0.7 ? 0.12 : 0);
        let v = inLeaf ? light + (ly > 3 ? 0.16 : 0) - (lx === 5 && ly < 4 ? 0.2 : 0) : light - 0.3;
        if (nx * nx + ny * ny > 0.9) v -= 0.15;
        put(x, y, rp(LEAF, v, x, y));
      }
      for (let x = 2; x < 110; x++) { const len = 2 + ((H2(x, 4, 7) * 3) | 0); for (let y = 54; y < 54 + len; y++) put(x, y, y === 53 + len ? LEAF[0] : LEAF[x % 4 ? 2 : 3]); }
      // the topknot: the leaves gathered and tied with cord
      for (let y = 0; y < 8; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x) <= 1 + y * 0.3) put(56 + x, y, y === 5 ? [200, 170, 110] : LEAF[x < 0 ? 4 : 2]);
    });
  }, live(ctx, X, Y, t, home) {
    // the herb beds out front (left): ʻōhelo and māmaki and a flowering noni, stirring
    for (let k = 0; k < 7; k++) { const px = X - 50 + k * 5, py = Y - 4 + (k % 2) * 2, sw = Math.sin(t * 1.6 + k) * 0.8; ctx.fillStyle = "#2a5a2a"; ctx.fillRect(px, py - 6, 1, 6); ctx.fillStyle = k % 3 ? "#5aa040" : "#7ac860"; ctx.fillRect(Math.round(px - 2 + sw), py - 8, 5, 3); if (k % 3 === 1) { ctx.fillStyle = "#e84a4a"; ctx.fillRect(Math.round(px + sw), py - 9, 1, 1); } }
    // the calabash steaming on its stones (right), and gourds hung from the eave
    const cx = X + 42, cy = Y - 6; ctx.fillStyle = "#4a4a50"; ctx.fillRect(cx - 7, cy + 1, 4, 3); ctx.fillRect(cx + 3, cy + 1, 4, 3); ctx.fillStyle = "#8a5a2a"; ctx.beginPath(); ctx.ellipse(cx, cy - 2, 7, 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#c08a4a"; ctx.fillRect(cx - 5, cy - 5, 10, 1); ctx.fillStyle = "#3a6a5a"; ctx.fillRect(cx - 4, cy - 6, 8, 1);
    for (let k = 0; k < 4; k++) { const u = (t * 0.35 + k / 4) % 1; ctx.fillStyle = `rgba(236,240,236,${(home ? 0.55 : 0.25) * (1 - u)})`; ctx.fillRect(Math.round(cx - 2 + Math.sin(u * 6 + k) * 3), Math.round(cy - 8 - u * 22), 2 + (u * 3 | 0), 2); }
    for (const gx of [-40, -30, 32]) { const sw = Math.sin(t * 1.2 + gx) * 0.6; ctx.fillStyle = "#6a4a2a"; ctx.fillRect(X + gx, Y - 46, 1, 6); ctx.fillStyle = "#c89a4a"; ctx.beginPath(); ctx.arc(Math.round(X + gx + sw), Y - 37, 3, 0, TAU); ctx.fill(); ctx.fillStyle = "#e0b870"; ctx.fillRect(Math.round(X + gx + sw) - 1, Y - 39, 1, 1); }
    if (home) doorLight(ctx, X, Y - 12, 22, 24, t, [255, 226, 160]);
  }, glow(g, X, Y, t, home) { if (home) glowAt(g, X, Y - 24, 30, "255,220,150", 0.3); } };

  EXT.warrior = { w: 116, h: 112, doorY: 8, gap: 13, depth: 52, bake() {
    const KO = R().koa, KP = R().kapa, BO = R().bone;
    return paint(116, 112, (put) => {
      // packed dark earth at the foot
      for (let y = 102; y < 112; y++) for (let x = 6; x < 110; x++) if (Math.abs(x - 58) < 52 - (y - 102) * 1.5) put(x, y, rp(R().soil, 0.45 - (y - 102) / 10 * 0.3, x, y));
      // walls of black logs, each one rounded
      for (let y = 56; y < 104; y++) for (let x = 10; x < 106; x++) { const lg = Math.floor((x - 10) / 7), e = (x - 10) % 7, round = [0.05, 0.4, 0.62, 0.7, 0.58, 0.38, 0.12][e]; let v = round * 0.9 + (H2(lg, (y >> 3), 13) - 0.5) * 0.18; if (H2(lg, y, 17) > 0.97) v -= 0.3; put(x, y, rp(SOOT, v, x, y)); }
      // the band of shark teeth
      for (let y = 62; y < 70; y++) for (let x = 10; x < 106; x++) { const u = (x - 10) % 6, tooth = y - 62 <= 6 - Math.abs(u - 3) * 2; put(x, y, y === 62 ? [40, 10, 10] : tooth ? (y - 62 < 2 ? BO[5] : BO[4]) : KP[1]); }
      // the doorway and the red curtain with black triangles
      for (let y = 72; y < 104; y++) for (let x = 45; x < 71; x++) put(x, y, x === 45 || x === 70 ? SOOT[0] : [12, 8, 8]);
      for (let y = 73; y < 104; y++) { const cw = Math.max(2, Math.round(8 - (y - 73) * 0.18)); for (let k = 0; k < cw; k++) for (const xx of [46 + k, 69 - k]) put(xx, y, (y % 8) >= Math.abs(k - cw / 2) * 2 ? [20, 10, 10] : KP[2]); }
      // the carved war mask over the door: a koa face with a wide figure-eight mouth, red in its eyes
      for (let y = 66; y < 76; y++) for (let x = 48; x < 68; x++) { const mouth = y >= 71 && y <= 73 && Math.abs(x - 58) < 7 && !(y === 72 && Math.abs(x - 58) < 5); const eye = y === 68 && (Math.abs(x - 53) < 2 || Math.abs(x - 63) < 2); put(x, y, x === 48 || x === 67 || y === 66 || y === 75 ? KO[0] : eye ? [220, 40, 30] : mouth ? KO[0] : rp(KO, 0.6, x, y)); }
      // the steep roof of smoke-dark thatch
      for (let y = 6; y < 60; y++) { const half = Math.round(4 + (y - 6) / 54 * 56); for (let x = 58 - half; x < 58 + half; x++) { const strand = H2(x, (y / 3) | 0, 29), course = (y - 6) % 6; let v = 0.55 + (strand - 0.5) * 0.35 - (course === 5 ? 0.25 : 0) - (x > 58 ? 0.15 : 0); if (x === 58 - half || x === 57 + half) v = 0; put(x, y, rp(SOOT, v, x, y)); } }
      for (let x = 2; x < 114; x++) { const len = 2 + ((H2(x, 5, 9) * 4) | 0); for (let y = 58; y < 58 + len; y++) put(x, y, y === 57 + len ? SOOT[0] : SOOT[x % 3 ? 3 : 2]); }
      // the gable rafters crossed above the peak like spears, their points painted red
      for (let k = 0; k < 18; k++) { for (const s of [-1, 1]) { const x = 58 + s * (k * 0.75 - 6), y = 16 - k; put(x, y, k > 14 ? [210, 40, 30] : KO[2]); put(x + s, y, k > 14 ? [150, 20, 20] : KO[0]); } }
      for (let x = 52; x < 65; x++) { put(x, 12, [200, 176, 120]); put(x, 13, [150, 126, 80]); }
    });
  }, live(ctx, X, Y, t, home) {
    // crossed spears planted by the door
    for (const s of [-1, 1]) { const bx = X + s * 22; for (const a of [-0.22, 0.22]) { ctx.save(); ctx.translate(bx, Y - 2); ctx.rotate(a); ctx.fillStyle = "#5a3a20"; ctx.fillRect(-1, -46, 2, 46); ctx.fillStyle = "#d8dce8"; ctx.fillRect(-1, -52, 2, 6); ctx.fillStyle = "#ffffff"; ctx.fillRect(-1, -52, 1, 2); ctx.restore(); } }
    // the pahu drum on its carved foot (left)
    const dx = X - 46, dy = Y - 2; ctx.fillStyle = "#2a1a10"; ctx.fillRect(dx - 5, dy - 10, 10, 10); for (let k = 0; k < 4; k++) { ctx.fillStyle = "#6a4426"; ctx.fillRect(dx - 5 + k * 3, dy - 10, 1, 10); } ctx.fillStyle = "#5a3a20"; ctx.fillRect(dx - 6, dy - 22, 12, 12); ctx.fillStyle = "#8a5a30"; ctx.fillRect(dx - 6, dy - 22, 3, 12);
    const beat = home && (t * 1.4) % 1 < 0.12; ctx.fillStyle = beat ? "#f0e8d8" : "#d8ccb0"; ctx.fillRect(dx - 6, dy - 24, 12, 3); ctx.fillStyle = "#c8b080"; for (let k = 0; k < 6; k++) ctx.fillRect(dx - 6 + k * 2, dy - 21, 1, 9);
    if (beat) { ctx.strokeStyle = "rgba(240,230,210,0.5)"; ctx.beginPath(); ctx.ellipse(dx, dy - 23, 10, 3, 0, 0, TAU); ctx.stroke(); }
    // torches with a red-gold flame
    for (const s of [-1, 1]) { const tx = X + s * 50, ty = Y - 14; ctx.fillStyle = "#2a1a10"; ctx.fillRect(tx, ty - 16, 2, 16); torch(ctx, tx + 1, ty - 17, t, s * 3); }
    if (home) doorLight(ctx, X, Y - 8, 22, 30, t, [255, 150, 90]);
  }, glow(g, X, Y, t, home) { for (const s of [-1, 1]) glowAt(g, X + s * 50, Y - 34, 26, "255,140,70", 0.38); if (home) glowAt(g, X, Y - 24, 28, "255,150,90", 0.3); } };

  function glowAt(g, x, y, r, c, a) { if (g && window.Level && Level.glowAt) Level.glowAt(g, x, y, r, c, a); }
  function torch(ctx, x, y, t, ph) { const f = (Math.floor(t * 9 + ph) % 3 + 3) % 3; ctx.fillStyle = "#c86a20"; ctx.fillRect(x - 2, y, 4, 2); ctx.fillStyle = "#ff8a2a"; ctx.fillRect(x - 2 + (f === 1 ? 1 : 0), y - 3, 3, 3); ctx.fillStyle = "#ffd27a"; ctx.fillRect(x - 1 + (f === 2 ? 1 : 0), y - 5, 2, 3); ctx.fillStyle = "#fff4c0"; ctx.fillRect(x, y - 3, 1, 1); }
  // a warm light in a doorway: someone's home
  function doorLight(ctx, X, Y, w, h, t, col) { const a = 0.32 + 0.06 * Math.sin(t * 3.1) * Math.sin(t * 5.3); ctx.fillStyle = css(col, a); ctx.fillRect(Math.round(X - w / 2 + 4), Math.round(Y - h + 2), w - 8, h - 2); ctx.fillStyle = css(col, a * 0.5); ctx.fillRect(Math.round(X - w / 2 + 2), Math.round(Y), w - 4, 5); }
  // the fire: a house burnt in the raid, or in the mountain's fall (charred, its roof eaten through)
  function burn(src, seed, roofTo) {
    const w = src.width, h = src.height, [cv, c] = K.canvas(w, h); c.drawImage(src, 0, 0);
    const im = c.getImageData(0, 0, w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (!d[i + 3]) continue;
      if (y < roofTo && K.noise(x / 9 + seed, y / 7) + (roofTo - y) / roofTo * 0.5 > 0.78) { let top = true; for (let yy = y - 1; yy >= 0; yy--) if (d[((yy * w + x) * 4) + 3]) { top = false; break; } if (top || y < roofTo * 0.3) { d[i + 3] = 0; continue; } d[i] = 12; d[i + 1] = 8; d[i + 2] = 10; continue; }   // (holes inside the roof show the dark under it)
      const n = H2(x >> 2, y >> 2, seed) * 0.5 + H2(x, y, seed + 1) * 0.5, f = Math.min(1, 0.55 + n * 0.4);
      d[i] = d[i] * (1 - f) + 22 * f; d[i + 1] = d[i + 1] * (1 - f) + 16 * f; d[i + 2] = d[i + 2] * (1 - f) + 16 * f;
    }
    c.putImageData(im, 0, 0); return cv;
  }
  const extCache = {};
  Hl.exterior = (id, ruin) => { const k = id + (ruin ? "r" : ""); if (!extCache[k]) { const E = EXT[id], img = ruin ? burn(Hl.exterior(id, false), id.length * 7, E.h * 0.55) : E.bake(); extCache[k] = img; } return extCache[k]; };
  Hl.EXT = EXT;
  Hl.has = (id) => !!EXT[id];
  // draw a house on the island, its living bits over it (and its door lit if someone's in)
  Hl.drawOutside = function (id, ctx, x, y, ox, oy, t, home, ruin) {
    const E = EXT[id], img = Hl.exterior(id, ruin);
    ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height - oy + 1));
    if (!ruin) E.live(ctx, Math.round(x - ox), Math.round(y - oy), t, home);
  };
  Hl.glowOutside = (id, g, x, y, ox, oy, t, home) => EXT[id].glow(g, x - ox, y - oy, t, home);
  // the footprint: two walls either side of the doorway, and the back of the house behind it
  Hl.boxes = function (id, x, y) { const E = EXT[id], hw = E.w / 2 - 4; return [[x - hw, y - E.depth, x - E.gap, y], [x + E.gap, y - E.depth, x + hw, y], [x - E.gap, y - E.depth - 12, x + E.gap, y - E.doorY - 2]]; };
  // is the hero walking in at this door (x, y the house's base)
  Hl.atDoor = (id, x, y, px, py) => { const E = EXT[id]; return Math.abs(px - x) < E.gap - 5 && py < y - E.doorY + 4 && py > y - E.doorY - 14; };
  Hl.doorPoint = (id, x, y) => ({ x, y: y - EXT[id].doorY });

  // ================================================================== INSIDE
  // each room: MW x MH tiles, the back wall to FLOOR_TOP, a doorway at the foot (DOOR half-width 18),
  // solids [x0,y0,x1,y1] (by the feet), spots where whoever lives here stands and what they do there
  const ROOMS = {};
  const room = (id, o) => { o.id = id; o.W = o.MW * T; o.H = o.MH * T; o.ENTRY = { x: o.W / 2, y: o.H - 1.3 * T }; ROOMS[id] = o; };
  // the walls every room shares: the front wall's top seen from inside (dark), the doorway bright with the
  // day outside, and the side walls
  function frame(put, W, H, wallCol) {
    for (let y = H - 14; y < H; y++) for (let x = 0; x < W; x++) { const door = Math.abs(x - W / 2) < 18; put(x, y, door ? (y < H - 10 ? [24, 18, 14] : rp(R().grass, 0.55 + (y - H + 10) * 0.05, x, y)) : y === H - 14 ? wallCol[3] : rp(wallCol, 0.2, x, y)); }
    for (let y = 0; y < H; y++) for (let x = 0; x < 12; x++) { put(x, y, x === 11 ? wallCol[3] : rp(wallCol, 0.15 + x / 12 * 0.1, x, y)); put(W - 1 - x, y, x === 11 ? wallCol[2] : rp(wallCol, 0.1 + x / 12 * 0.1, W - 1 - x, y)); }
  }
  // ---------------------------------------------------------------- Hale Aliʻi
  room("hq", { MW: 20, MH: 12, FLOOR_TOP: 116, title: "HALE ALIʻI", sub: "The great hall of Kuleana", who: "chief",
    spots: [{ x: 320, y: 178, dir: "down", t: 14 }, { x: 214, y: 262, dir: "right", t: 9 }, { x: 452, y: 150, dir: "up", t: 8 }, { x: 140, y: 150, dir: "up", t: 8 }],
    solids: [[244, 0, 396, 166], [228, 140, 240, 158], [400, 140, 412, 158], [30, 0, 60, 158], [580, 0, 612, 158], [144, 196, 158, 206], [484, 196, 498, 206], [144, 322, 158, 332], [484, 322, 498, 332], [276, 344, 288, 354], [352, 344, 364, 354]],
    bake() { const KO = R().koa, ST = R().stone, KP = R().kapa, SUN = R().sun, HB = R().hibiscus; const W = 640, H = 384, FT = 116;
      return paint(W, H, (put) => {
        // the floor: long koa planks, oiled and dark at the edges
        for (let y = FT; y < H; y++) for (let x = 0; x < W; x++) { const row = Math.floor((y - FT) / 9), off = (row * 37) % 80, j = (x + off) % 80 === 0, e = (y - FT) % 9; const edge = Math.min(1, Math.min(x, W - x) / 120); put(x, y, e === 0 ? KO[1] : j ? KO[1] : rp(KO, 0.3 + edge * 0.18 + H2((x + off) / 80 | 0, row, 3) * 0.14 + (e === 1 ? 0.1 : 0), x, y)); }
        // the great mat: lauhala in a fine weave, a border of red and black triangles
        for (let y = 200; y < 330; y++) for (let x = 170; x < 470; x++) { const b = Math.min(x - 170, 469 - x, y - 200, 329 - y); let c; if (b < 2) c = R().lauhala[0]; else if (b < 10) { const u = (x + y) % 8; c = (b - 2) >= Math.abs(u - 4) ? ((Math.floor((x + y) / 8) % 2) ? KP[1] : KP[0]) : R().lauhala[3]; } else { const d = ((x + y) >> 1) & 1, e = ((x - y + 400) >> 1) & 1; c = d ^ e ? R().lauhala[3] : R().lauhala[2]; if (((x - y + 400) & 7) === 0) c = R().lauhala[1]; } put(x, y, c); }
        // the back wall: a beam, lauhala walls between carved posts
        for (let y = 0; y < FT; y++) for (let x = 0; x < W; x++) { let c; if (y < 12) c = y === 11 ? KO[0] : rp(OLDTHATCH, 0.4 + (H2(x, y >> 2, 9) - 0.5) * 0.3, x, y); else if (y < 17) c = y === 12 ? KO[4] : KO[2]; else { const d = ((x + y) >> 2) & 1, e = ((x - y + 600) >> 2) & 1; c = rp(R().lauhala, 0.45 + (d ^ e ? 0.12 : 0) - (y < 30 ? 0.15 : 0), x, y); if (((x + y) & 3) === 0) c = R().lauhala[1]; } if (y === FT - 1) c = KO[0]; put(x, y, c); }
        for (const px0 of [20, 96, 226, 410, 540, 614]) for (let y = 12; y < FT; y++) for (let k = 0; k < 8; k++) { const ph = (y - 12) % 18; let c = k === 0 || k === 7 ? KO[0] : k === 1 ? KO[5] : KO[3]; if (ph < 3 && k > 0 && k < 7) c = KO[1]; if (ph === 8 && (k === 2 || k === 5)) c = R().bone[5]; if (ph === 13 && k > 1 && k < 6) c = KO[0]; put(px0 + k, y, c); }
        // the feather cloak on the wall behind the seat: red, a yellow crescent across it
        for (let y = 20; y < 104; y++) for (let x = 254; x < 386; x++) { const u = (x - 320) / 66, v = (y - 20) / 84, shape = Math.abs(u) < 0.55 + v * 0.45 && v < 1; if (!shape) continue; const cres = Math.abs(Math.hypot(u * 1.2, v - 1.15) - 0.78) < 0.1, top = v < 0.18 && Math.abs(u) < 0.3; let c = cres || top ? rp(SUN, 0.8 + (H2(x, y, 2) - 0.5) * 0.3, x, y) : rp(HB, 0.45 + (H2(x >> 1, y >> 1, 4) - 0.5) * 0.35, x, y); if (Math.abs(Math.abs(u) - (0.55 + v * 0.45)) < 0.03) c = HB[0]; put(x, y, c); }
        // the dais: two steps of dressed stone, a mat on it
        for (let y = FT; y < 168; y++) for (let x = 244; x < 396; x++) { const st = y < 150 ? 0 : 1, x0 = st ? 244 : 254, x1 = st ? 396 : 386; if (x < x0 || x >= x1) continue; const top = st ? y === 150 : y === FT; put(x, y, top ? ST[5] : y === 149 || y === 167 ? ST[1] : rp(ST, 0.55 - (st ? (y - 150) / 18 : (y - FT) / 34) * 0.3 + H2(x >> 3, y >> 3, 6) * 0.15, x, y)); }
        for (let y = 122; y < 146; y++) for (let x = 276; x < 364; x++) put(x, y, (x + y) % 6 < 3 ? R().lauhala[3] : R().lauhala[2]);
        // her seat: a carved koa stool with a high back
        for (let y = 98; y < 140; y++) for (let x = 304; x < 336; x++) { const back = y < 124 && (x < 308 || x > 331 || y < 104); const seat = y >= 124 && y < 130; const leg = y >= 130 && (x < 310 || x > 329); if (!(back || seat || leg)) continue; put(x, y, (x === 304 || x === 335 || y === 98) ? KO[0] : seat && y === 124 ? KO[5] : rp(KO, 0.55, x, y)); }
        for (let x = 312; x < 328; x++) for (let y = 104; y < 120; y++) put(x, y, (x + y) % 4 === 0 ? KO[1] : KO[3]);
        // stone kukui lamps (drawn as bowls; the flames are live)
        for (const [lx, ly] of [[151, 200], [491, 200], [151, 326], [491, 326]]) for (let y = -5; y <= 3; y++) for (let x = -7; x <= 7; x++) if (x * x / 49 + (y + 1) * (y + 1) / 16 <= 1) put(lx + x, ly + y, y < -2 ? ST[1] : rp(ST, 0.6 - y * 0.08 - x * 0.02, lx + x, ly + y));
        frame(put, W, H, KO);
      }); },
    live(ctx, ox, oy, t, things) {
      // the story on the walls: a panel of painted kapa for each part of it you've lived through
      const zMax = progress();
      const panels = [[40, 1], [110, 2], [168, 3], [418, 4], [478, 5], [552, 6]];
      for (const [px, k] of panels) panel(ctx, Math.round(px - ox), Math.round(26 - oy), k, k <= zMax, t);
      // the kāhili beside the seat, and the lamps' flames
      for (const kx of [234, 406]) kahili(ctx, Math.round(kx - ox), Math.round(156 - oy), t, kx);
      for (const [lx, ly] of [[151, 200], [491, 200], [151, 326], [491, 326]]) flameAt(ctx, Math.round(lx - ox), Math.round(ly - 5 - oy), t, lx);
      // the carved kiʻi at the left wall, the drum and conch at the right; the kapu sticks at the door
      things.push({ y: 158, f: (c) => kii(c, Math.round(45 - ox), Math.round(158 - oy)) });
      things.push({ y: 158, f: (c) => { const X = Math.round(596 - ox), Y = Math.round(158 - oy); c.fillStyle = "#3a2214"; c.fillRect(X - 9, Y - 16, 18, 16); c.fillStyle = "#6a4426"; for (let k = 0; k < 5; k++) c.fillRect(X - 9 + k * 4, Y - 16, 2, 16); c.fillStyle = "#5a3a20"; c.fillRect(X - 10, Y - 34, 20, 18); c.fillStyle = "#8a5a30"; c.fillRect(X - 10, Y - 34, 4, 18); c.fillStyle = "#e8dcc0"; c.fillRect(X - 10, Y - 37, 20, 3); c.fillStyle = "#f0d8c8"; c.beginPath(); c.ellipse(X + 1, Y - 42, 7, 4, -0.3, 0, TAU); c.fill(); c.fillStyle = "#d8a080"; c.fillRect(X - 4, Y - 43, 8, 1); } });
      for (const sx of [282, 358]) things.push({ y: 352, f: (c) => { const X = Math.round(sx - ox), Y = Math.round(352 - oy); c.fillStyle = "#3a2214"; c.fillRect(X - 1, Y - 30, 3, 30); c.fillStyle = "#f2ede0"; c.beginPath(); c.arc(X, Y - 33, 5, 0, TAU); c.fill(); c.fillStyle = "#c8c0b0"; c.fillRect(X - 2, Y - 30, 5, 1); } });
    },
    lights(g, ox, oy, t) { for (const [lx, ly] of [[151, 200], [491, 200], [151, 326], [491, 326]]) glowAt(g, lx - ox, ly - 10 - oy, 60, "255,190,110", 0.34 + 0.05 * Math.sin(t * 6 + lx)); glowAt(g, 320 - ox, 70 - oy, 90, "255,120,80", 0.12); },
  });
  // ---------------------------------------------------------------- Pono's workshop
  room("yard", { MW: 17, MH: 10, FLOOR_TOP: 96, title: "PONO'S WORKSHOP", sub: "Every house on the island began here", who: "builder",
    spots: [{ x: 330, y: 230, dir: "up", act: "hammer", t: 14 }, { x: 112, y: 160, dir: "up", act: "hammer", t: 9 }, { x: 282, y: 112, dir: "up", t: 6 }],
    solids: [[36, 0, 196, 150], [226, 180, 476, 216], [30, 250, 210, 300], [334, 250, 514, 300]],
    bake() { const KO = R().koa, ST = R().stone; const W = 544, H = 320, FT = 96;
      return paint(W, H, (put) => {
        // packed earth, sawdust and curls of shaving everywhere
        for (let y = FT; y < H; y++) for (let x = 0; x < W; x++) { let c = rp(R().soil, 0.5 + (K.noise(x / 30, y / 30) - 0.5) * 0.4 + 0.15, x, y); const h = H2(x, y, 31), near = Math.max(0, 1 - Math.hypot((x - 352) / 170, (y - 200) / 70)); if (h > 0.985 - near * 0.05) c = KO[5]; else if (h > 0.975 - near * 0.06) c = KO[3]; put(x, y, c); }
        for (let k = 0; k < 60; k++) { const cx = 230 + H2(k, 1, 8) * 250, cy = 214 + H2(k, 2, 8) * 30; for (let a = 0; a < 5; a++) put(cx + Math.cos(a) * 2, cy + Math.sin(a) * 1.4, KO[6]); }
        // the back wall: rough boards with light between them
        for (let y = 0; y < FT; y++) for (let x = 0; x < W; x++) { const bd = Math.floor(x / 14), e = x % 14; let c = e === 0 ? (y > 8 && H2(bd, 4, 5) > 0.55 ? [250, 236, 190] : SOOT[0]) : rp(WEATHER, 0.35 + H2(bd, 1, 7) * 0.25 + (e === 1 ? 0.12 : 0) - (y < 10 ? 0.2 : 0), x, y); if (y === FT - 1) c = SOOT[1]; put(x, y, c); }
        for (let y = 0; y < 9; y++) for (let x = 0; x < W; x++) put(x, y, y === 8 ? KO[0] : KO[2]);
        // the tool wall: a rail of adzes from the great to the small, chisels, a bow drill, a coil of olonā
        for (let x = 36; x < 200; x++) { put(x, 32, KO[0]); put(x, 33, KO[4]); }
        for (let k = 0; k < 8; k++) { const ax = 44 + k * 19, len = 30 - k * 2; for (let y = 34; y < 34 + len; y++) { put(ax, y, KO[3]); put(ax + 1, y, KO[2]); } for (let y = 34; y < 40 + (k < 3 ? 2 : 0); y++) for (let x = 2; x < 7 - (k > 4 ? 2 : 0); x++) put(ax + x, y, rp(ST, 0.5 - (y - 34) * 0.05, ax + x, y)); for (let x = -1; x < 3; x++) put(ax + x, 38, [214, 190, 132]); }
        for (let y = 26; y < 52; y++) for (let x = 350; x < 400; x++) { const r = Math.hypot(x - 375, y - 39); if (r < 12 && r > 6) put(x, y, (Math.atan2(y - 39, x - 375) * 8 | 0) % 2 ? [214, 190, 132] : [168, 140, 90]); }
        // the bench, with an unfinished bowl, a mallet and a pile of pegs on it
        for (let y = 118; y < 150; y++) for (let x = 36; x < 196; x++) { const top = y < 126; if (!top && !(x < 44 || x > 186)) continue; put(x, y, top ? (y === 118 ? KO[5] : y === 125 ? KO[0] : rp(KO, 0.62, x, y)) : KO[1]); }
        for (let y = 106; y < 118; y++) for (let x = 60; x < 84; x++) if (Math.hypot((x - 72) / 12, (y - 118) / 12) <= 1) put(x, y, Math.hypot((x - 72) / 10, (y - 117) / 9) < 1 && y > 110 ? KO[1] : KO[4]);
        for (let y = 110; y < 118; y++) for (let x = 120; x < 132; x++) put(x, y, KO[3]); for (let x = 132; x < 150; x++) { put(x, 114, KO[2]); put(x, 115, KO[1]); }
        // the canoe on its trestles: a koa log half hollowed, the adze marks still on it
        for (const tx of [250, 452]) for (let y = 190; y < 216; y++) { put(tx, y, KO[1]); put(tx + 1, y, KO[2]); put(tx + 10, y, KO[1]); put(tx + 11, y, KO[2]); if (y === 196) for (let x = 0; x < 12; x++) put(tx + x, y, KO[0]); }
        for (let y = 174; y < 200; y++) for (let x = 226; x < 478; x++) { const u = (x - 352) / 126, wHalf = 13 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 3))); const dy = y - 187; if (Math.abs(dy) > wHalf) continue; const hollow = Math.abs(dy) < wHalf - 3 && Math.abs(u) < 0.8 && x < 420; let c = hollow ? rp(KO, 0.2 + (dy + wHalf) / (2 * wHalf) * 0.3, x, y) : rp(KO, 0.62 - dy / 13 * 0.25, x, y); if (!hollow && (x * 7 + y * 3) % 23 === 0) c = KO[3]; if (Math.abs(Math.abs(dy) - wHalf) < 1) c = KO[0]; put(x, y, c); }
        frame(put, W, H, WEATHER);
      }); },
    live(ctx, ox, oy, t, things, n) {
      // the plans pinned up: each house he's raised inked in, the rest only sketched
      const PX = Math.round(230 - ox), PY = Math.round(16 - oy); ctx.fillStyle = "#3a2a1a"; ctx.fillRect(PX - 1, PY - 1, 102, 66); ctx.fillStyle = "#e8dcc0"; ctx.fillRect(PX, PY, 100, 64); ctx.fillStyle = "#d8c8a0"; for (let k = 0; k < 6; k++) ctx.fillRect(PX, PY + 10 * k + 4, 100, 1);
      const P = window.Village ? Village.PROJECTS.filter((p) => !p.id.startsWith("dojo") && p.id !== "portal") : [];
      P.forEach((p, i) => { const bx = PX + 6 + (i % 4) * 24, by = PY + 10 + Math.floor(i / 4) * 30, done = Village.built(p.id); ctx.fillStyle = done ? "#2a1a10" : "rgba(60,40,30,0.35)"; ctx.fillRect(bx, by + 10, 16, 1); ctx.fillRect(bx + 2, by + 5, 1, 6); ctx.fillRect(bx + 13, by + 5, 1, 6); for (let k = 0; k < 8; k++) { ctx.fillRect(bx + 8 - k, by + k * 0.6, 1, 1); ctx.fillRect(bx + 8 + k, by + k * 0.6, 1, 1); } if (done) { ctx.fillStyle = "#8a2a1a"; ctx.fillRect(bx + 7, by + 7, 3, 4); } });
      ctx.fillStyle = "#c8282c"; ctx.fillRect(PX + 1, PY + 1, 2, 2); ctx.fillRect(PX + 97, PY + 1, 2, 2);
      // the light through the boards
      // the materials you've brought him, piled (a pile for each, its size what you hold)
      const M = window.Gear ? Gear.mats() : {};
      const piles = [["wood", 70, 286], ["stone", 128, 290], ["rope", 182, 288], ["thatch", 366, 288], ["koa", 428, 286], ["obsidian", 486, 290]];
      for (const [k, px, py] of piles) things.push({ y: py, f: (c) => pile(c, k, Math.min(9, Gear.infinite ? 9 : M[k] || 0), Math.round(px - ox), Math.round(py - oy), t) });
      // shavings flying off the canoe while he works it
      if (n && n.act === "hammer" && !n.moving && n.spot === 0 && Math.sin(t * 6 + n.phase) > 0.7) for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2; shav.push({ x: n.x + (Math.random() - 0.5) * 8, y: n.y - 30, vx: Math.cos(a) * 30, vy: Math.sin(a) * 40, t: 0 }); }
      for (let i = shav.length - 1; i >= 0; i--) { const s = shav[i]; s.t += 1 / 60; s.x += s.vx / 60; s.y += s.vy / 60; s.vy += 160 / 60; if (s.t > 0.6) { shav.splice(i, 1); continue; } ctx.fillStyle = "#e8c890"; ctx.fillRect(Math.round(s.x - ox), Math.round(s.y - oy), 2, 1); }
    },
    lights(g, ox, oy, t) { for (let k = 0; k < 39; k++) if (H2(k, 4, 5) > 0.55) { const x = k * 14; glowAt(g, x - ox, 60 - oy, 22, "255,240,200", 0.18); } glowAt(g, 352 - ox, 196 - oy, 120, "255,220,170", 0.12); },
  });
  const shav = [];
  // ---------------------------------------------------------------- Hale Lapaʻau
  room("clinic", { MW: 16, MH: 10, FLOOR_TOP: 100, title: "HALE LAPAʻAU", sub: "Lehua's house of healing", who: "medic",
    spots: [{ x: 262, y: 166, dir: "down", act: "grind", t: 14 }, { x: 398, y: 186, dir: "up", t: 8 }, { x: 160, y: 196, dir: "left", t: 7 }, { x: 452, y: 256, dir: "right", t: 6 }],
    solids: [[36, 136, 146, 182], [36, 210, 146, 256], [228, 172, 296, 190], [374, 140, 428, 168], [450, 226, 496, 250], [36, 0, 214, 112], [182, 268, 206, 284], [306, 268, 330, 284]],
    bake() { const KO = R().koa; const W = 512, H = 320, FT = 100;
      return paint(W, H, (put) => {
        // the floor: cool flat stones, moss in the joints, mats laid over
        for (let y = FT; y < H; y++) for (let x = 0; x < W; x++) { const cx = Math.floor(x / 26 + (Math.floor(y / 20) % 2) * 0.5), cy = Math.floor(y / 20), jx = (x + (cy % 2) * 13) % 26, jy = y % 20; let c = jx === 0 || jy === 0 ? (H2(x, y, 3) > 0.6 ? LEAF[1] : RIVER[0]) : rp(RIVER, 0.5 + (H2(cx, cy, 7) - 0.5) * 0.35 - jy / 20 * 0.15, x, y); put(x, y, c); }
        // the back wall: pale lauhala, a rafter with the herbs hung from it
        for (let y = 0; y < FT; y++) for (let x = 0; x < W; x++) { const d = ((x + y) >> 2) & 1, e = ((x - y + 600) >> 2) & 1; let c = rp(WEAVE, 0.5 + (d ^ e ? 0.12 : 0) - (y < 20 ? 0.25 : 0), x, y); if (((x + y) & 3) === 0) c = WEAVE[1]; if (y === FT - 1) c = KO[1]; put(x, y, c); }
        for (let x = 0; x < W; x++) for (let y = 8; y < 13; y++) put(x, y, y === 8 ? KO[4] : y === 12 ? KO[0] : KO[2]);
        // shelves of gourds and calabashes
        for (const sy of [44, 78]) for (let x = 36; x < 214; x++) { put(x, sy, KO[4]); put(x, sy + 1, KO[2]); put(x, sy + 2, KO[0]); }
        for (let k = 0; k < 9; k++) for (const sy of [44, 78]) { const gx = 46 + k * 19 + (sy === 78 ? 8 : 0), r = 5 + ((H2(k, sy, 3) * 3) | 0), tall = H2(k, sy, 9) > 0.5; for (let y = -r * (tall ? 2 : 1); y < 0; y++) for (let x = -r; x <= r; x++) { const yy = tall ? y / 2 : y; if (x * x + (yy + r * 0.5) * (yy + r * 0.5) > r * r * (tall && y < -r ? 0.4 : 1)) continue; put(gx + x, sy + y, rp(R().glyph, 0.6 - x / r * 0.3 + yy / r * 0.2, gx + x, sy + y)); } put(gx, sy - r * (tall ? 2 : 1) - 1, KO[1]); }
        // the window, the green outside
        for (let y = 26; y < 70; y++) for (let x = 246; x < 300; x++) { const r = Math.hypot((x - 273) / 27, (y - 48) / 22); if (r > 1) continue; put(x, y, r > 0.88 ? KO[1] : rp(LEAF, 0.6 - (y - 26) / 44 * 0.4 + (K.noise(x / 6, y / 6) - 0.5) * 0.5, x, y)); }
        // the sleeping mats: piled lauhala, folded kapa, a wooden headrest
        for (const my of [140, 214]) for (let y = my; y < my + 40; y++) for (let x = 38; x < 144; x++) { let c = (y - my) < 3 ? R().lauhala[4] : ((x + y) >> 1) % 3 ? R().lauhala[3] : R().lauhala[2]; if (y > my + 36) c = R().lauhala[0]; if (x > 104 && x < 136 && y > my + 6 && y < my + 30) c = (y + x) % 10 < 5 ? [228, 220, 200] : [196, 70, 52]; if (x < 52 && y > my + 10 && y < my + 26) c = KO[x < 44 ? 1 : 3]; put(x, y, c); }
        // the poi board and the stone pounder
        for (let y = 172; y < 190; y++) for (let x = 228; x < 296; x++) put(x, y, y === 172 ? KO[5] : y > 186 ? KO[0] : rp(KO, 0.5, x, y));
        for (let y = 176; y < 184; y++) for (let x = 250; x < 276; x++) if (Math.hypot((x - 263) / 13, (y - 180) / 4) < 1) put(x, y, [120, 150, 90]);
        // the hearth: a ring of stones
        for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, sx = 401 + Math.cos(a) * 22, sy = 158 + Math.sin(a) * 8; for (let y = -3; y <= 2; y++) for (let x = -4; x <= 4; x++) if (x * x / 16 + y * y / 9 <= 1) put(sx + x, sy + y, rp(RIVER, 0.5 - y * 0.12, sx + x, sy + y)); }
        // the basin of water, cut from one stone
        for (let y = 226; y < 252; y++) for (let x = 446; x < 500; x++) { const r = Math.hypot((x - 473) / 27, (y - 238) / 12); if (r > 1) continue; put(x, y, r > 0.75 ? rp(RIVER, 0.7 - (y - 226) / 26 * 0.4, x, y) : R().water[1]); }
        frame(put, W, H, WEAVE);
      }); },
    live(ctx, ox, oy, t, things, n) {
      // the herbs hung from the rafter: ti leaves, noni, ʻawa root, sprays of flowers, turning a little
      for (let k = 0; k < 22; k++) { const hx = 24 + k * 22 + (k % 3) * 3, len = 12 + ((H2(k, 1, 2) * 14) | 0), sw = Math.sin(t * 0.9 + k * 1.7) * 1.2, X = Math.round(hx - ox), Y = Math.round(12 - oy), kind = k % 4;
        ctx.fillStyle = "#8a6a40"; ctx.fillRect(X, Y, 1, len - 6);
        for (let j = 0; j < 7; j++) { const yy = Y + len - 7 + j, xx = Math.round(X + sw * j / 7); ctx.fillStyle = kind === 0 ? (j % 2 ? "#3a8a40" : "#5aa850") : kind === 1 ? (j > 2 ? "#e8e0a0" : "#5a8a40") : kind === 2 ? "#a07a50" : (j % 2 ? "#e85a8a" : "#f8c0d0"); ctx.fillRect(xx - (kind === 2 ? 1 : 2), yy, kind === 2 ? 3 : 5 - (j > 4 ? 2 : 0), 1); } }
      // the hearth's fire, the calabash steaming over it
      const HX = Math.round(401 - ox), HY = Math.round(158 - oy); flameAt(ctx, HX - 8, HY + 2, t, 1); flameAt(ctx, HX + 7, HY + 2, t, 2);
      ctx.fillStyle = "#7a4a22"; ctx.beginPath(); ctx.ellipse(HX, HY - 6, 12, 8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#a86a32"; ctx.fillRect(HX - 10, HY - 10, 20, 2); ctx.fillStyle = "#4a7a5a"; ctx.fillRect(HX - 8, HY - 12, 16, 2);
      for (let k = 0; k < 5; k++) { const u = (t * 0.3 + k / 5) % 1; ctx.fillStyle = `rgba(240,244,240,${0.5 * (1 - u)})`; ctx.fillRect(Math.round(HX - 4 + Math.sin(u * 5 + k) * 5), Math.round(HY - 16 - u * 40), 3 + (u * 4 | 0), 2); }
      // the water in the basin, light moving on it
      for (let k = 0; k < 6; k++) { const ph = Math.sin(t * 1.6 + k * 1.3); ctx.fillStyle = `rgba(160,230,240,${0.3 + 0.25 * ph})`; ctx.fillRect(Math.round(462 + k * 4 - ox), Math.round(236 + (k % 2) * 3 - oy), 3, 1); }
      // the pounder in her hands when she works the board
      const grinding = n && n.act === "grind" && !n.moving && !n.frozen, up = grinding && Math.sin(t * 5) > 0;
      things.push({ y: 186, f: (c) => { const X = Math.round(263 - ox), Y = Math.round(178 - oy - (up ? 8 : 0)); c.fillStyle = "#5a5a60"; c.fillRect(X - 4, Y - 2, 8, 4); c.fillStyle = "#8a8a90"; c.fillRect(X - 2, Y - 8, 4, 6); c.fillStyle = "#b0b0b8"; c.fillRect(X - 1, Y - 8, 1, 6); if (grinding && !up && Math.sin(t * 5) > -0.2) { c.fillStyle = "#c8e0a0"; c.fillRect(X - 6, Y + 1, 1, 1); c.fillRect(X + 5, Y, 1, 1); } } });
      // plants in calabashes by the door, and a lei hung on a peg
      for (const [px, py] of [[194, 282], [318, 282]]) things.push({ y: py, f: (c) => { const X = Math.round(px - ox), Y = Math.round(py - oy); c.fillStyle = "#8a5a2a"; c.beginPath(); c.ellipse(X, Y - 5, 9, 7, 0, 0, TAU); c.fill(); c.fillStyle = "#b07a40"; c.fillRect(X - 8, Y - 10, 16, 2); for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.35 + Math.sin(t * 1.3 + k) * 0.05; c.fillStyle = k % 2 ? "#3a8a40" : "#5ab050"; for (let j = 0; j < 12; j++) c.fillRect(Math.round(X + Math.cos(a) * j), Math.round(Y - 10 + Math.sin(a) * j), 2, 1); } if (px > 300) { c.fillStyle = "#e84a4a"; c.fillRect(X - 3, Y - 20, 2, 2); c.fillRect(X + 4, Y - 18, 2, 2); } } });
    },
    lights(g, ox, oy, t) { glowAt(g, 401 - ox, 150 - oy, 70, "255,180,100", 0.36 + 0.06 * Math.sin(t * 7)); glowAt(g, 273 - ox, 48 - oy, 80, "200,255,200", 0.16); },
  });
  // ---------------------------------------------------------------- Kekoa's hale
  room("warrior", { MW: 17, MH: 10, FLOOR_TOP: 96, title: "KEKOA'S HALE", sub: "Again. Always again.", who: "warrior",
    spots: [{ x: 302, y: 206, dir: "right", act: "drill", t: 14 }, { x: 94, y: 172, dir: "left", act: "drum", t: 8 }, { x: 460, y: 182, dir: "up", act: "hone", t: 8 }],
    solids: [[322, 192, 342, 206], [52, 148, 82, 172], [430, 150, 492, 172], [460, 262, 512, 282]],
    bake() { const KO = R().koa, BO = R().bone, KP = R().kapa; const W = 544, H = 320, FT = 96;
      return paint(W, H, (put) => {
        // dark packed earth; the training ring of sand, edged with stones
        for (let y = FT; y < H; y++) for (let x = 0; x < W; x++) { const r = Math.hypot((x - 272) / 104, (y - 208) / 48); let c = rp(R().soil, 0.3 + (K.noise(x / 24, y / 24) - 0.5) * 0.3, x, y); if (r < 1) c = rp(R().sand, 0.25 + (1 - r) * 0.3 + (H2(x, y, 4) - 0.5) * 0.3, x, y); put(x, y, c); }
        for (let k = 0; k < 30; k++) { const a = k / 30 * TAU, sx = 272 + Math.cos(a) * 106, sy = 208 + Math.sin(a) * 50; for (let y = -3; y <= 2; y++) for (let x = -4; x <= 4; x++) if (x * x / 16 + y * y / 9 <= 1) put(sx + x, sy + y, rp(R().stone, 0.5 - y * 0.12, sx + x, sy + y)); }
        // the back wall: black logs, a beam
        for (let y = 0; y < FT; y++) for (let x = 0; x < W; x++) { const lg = Math.floor(x / 9), e = x % 9, round = [0.05, 0.35, 0.55, 0.65, 0.7, 0.62, 0.5, 0.3, 0.1][e]; let c = rp(SOOT, round * 0.95 + (H2(lg, y >> 3, 3) - 0.5) * 0.15, x, y); if (y < 8) c = y === 7 ? KO[0] : KO[1]; if (y === FT - 1) c = SOOT[0]; put(x, y, c); }
        // the band of shark teeth along the beam
        for (let y = 8; y < 15; y++) for (let x = 0; x < W; x++) { const u = x % 6, tooth = y - 8 <= 5 - Math.abs(u - 3) * 2; put(x, y, tooth ? BO[y - 8 < 2 ? 5 : 4] : KP[1]); }
        // the war banner: red kapa, black triangles, a carved mask on it
        for (let y = 20; y < 90; y++) for (let x = 236; x < 308; x++) { const sag = Math.sin((x - 236) / 72 * Math.PI) * 2; if (y < 20 + sag) continue; const u = (x - 236) % 12, tri = ((y - 20) % 12) >= Math.abs(u - 6) * 2; let c = (y - 20) % 24 < 12 && tri ? [24, 12, 12] : KP[2]; if (x === 236 || x === 307 || y > 87) c = [70, 14, 14]; put(x, y, c); }
        for (let y = 36; y < 70; y++) for (let x = 254; x < 290; x++) { const fx = (x - 272) / 18, fy = (y - 53) / 17; if (fx * fx + fy * fy > 1) continue; const eye = Math.hypot(Math.abs(x - 272) - 7, y - 47) < 3, mouth = Math.abs(y - 60) < 3 && Math.abs(x - 272) < 11 && !(y === 60 && Math.abs(x - 272) < 8); put(x, y, eye ? [230, 60, 40] : mouth ? [20, 10, 8] : rp(KO, 0.6 - fx * 0.25, x, y)); }
        // the racks along the wall: spears on the left, the shark-tooth clubs and daggers on the right
        for (const [x0, x1] of [[28, 210], [336, 516]]) for (let x = x0; x < x1; x++) for (const ry of [30, 74]) { put(x, ry, KO[4]); put(x, ry + 1, KO[1]); }
        for (let k = 0; k < 9; k++) { const sx = 38 + k * 20; for (let y = 22; y < 86; y++) { put(sx, y, KO[3]); put(sx + 1, y, KO[2]); } for (let y = 16; y < 24; y++) for (let x = 0; x < 2 + (y < 20 ? 0 : 1); x++) put(sx + x - (y >= 20 ? 0 : 0), y, R().stone[4 - (x & 1)]); }
        for (let k = 0; k < 6; k++) { const cx = 352 + k * 28, club = k % 2 === 0; if (club) { for (let y = 34; y < 84; y++) { put(cx, y, KO[2]); put(cx + 1, y, KO[1]); } for (let y = 26; y < 50; y++) { const w2 = Math.round(Math.sin((y - 26) / 24 * Math.PI) * 6); for (let x = -w2; x <= w2; x++) put(cx + x, y, Math.abs(x) === w2 ? BO[5] : rp(KO, 0.55, cx + x, y)); for (const s of [-1, 1]) if (y % 3 === 0) put(cx + s * (w2 + 1), y, BO[5]); } } else { for (let y = 40; y < 74; y++) { put(cx, y, KO[3]); put(cx + 1, y, KO[1]); } for (let y = 30; y < 42; y++) put(cx + (y < 36 ? 0 : 0), y, BO[4]); for (let y = 30; y < 38; y++) put(cx + 1, y, BO[5]); } }
        // a shark's jaw hung by the banner
        for (let a = 0; a < 40; a++) { const u = a / 39, x = 206 + Math.cos(u * Math.PI) * 14 + 14, y = 30 + Math.sin(u * Math.PI) * 14; put(x, y, BO[4]); put(x, y + 1, BO[2]); if (a % 4 === 0) put(x, y + 2, BO[5]); }
        frame(put, W, H, SOOT);
      }); },
    live(ctx, ox, oy, t, things, n) {
      // torches either side of the banner
      for (const tx of [222, 322]) { const X = Math.round(tx - ox), Y = Math.round(58 - oy); ctx.fillStyle = "#2a1a10"; ctx.fillRect(X - 1, Y, 3, 16); torch(ctx, X, Y - 1, t, tx); }
      const hit = n && n.act === "drill" && !n.moving && !n.frozen && (t * 1.7) % 1 < 0.15;
      // the training dummy: a post wrapped in cord, a crossbar for arms, a gourd for a head; it jolts when hit
      things.push({ y: 206, f: (c) => { const X = Math.round(332 - ox + (hit ? 2 : 0)), Y = Math.round(206 - oy); c.fillStyle = "#3a2214"; c.fillRect(X - 2, Y - 44, 5, 44); for (let y = Y - 38; y < Y - 6; y += 3) { c.fillStyle = "#c8b080"; c.fillRect(X - 3, y, 7, 2); } c.fillStyle = "#5a3a20"; c.fillRect(X - 14, Y - 34, 28, 3); c.fillStyle = "#c8a060"; c.beginPath(); c.arc(X, Y - 49, 6, 0, TAU); c.fill(); c.fillStyle = "#3a2214"; c.fillRect(X - 3, Y - 50, 2, 1); c.fillRect(X + 2, Y - 50, 2, 1); if (hit) { c.fillStyle = "#fff0c0"; c.fillRect(X - 8, Y - 30, 3, 1); c.fillRect(X - 9, Y - 26, 2, 1); } } });
      // the pahu drum (left) and the bench with its whetstone (right)
      const beat = n && n.act === "drum" && !n.moving && !n.frozen && (t * 2) % 1 < 0.15;
      things.push({ y: 170, f: (c) => { const X = Math.round(66 - ox), Y = Math.round(170 - oy); c.fillStyle = "#2a1a10"; c.fillRect(X - 9, Y - 14, 18, 14); c.fillStyle = "#6a4426"; for (let k = 0; k < 6; k++) c.fillRect(X - 9 + k * 3, Y - 14, 1, 14); c.fillStyle = "#5a3a20"; c.fillRect(X - 11, Y - 40, 22, 26); c.fillStyle = "#8a5a30"; c.fillRect(X - 11, Y - 40, 5, 26); c.fillStyle = beat ? "#f8f0e0" : "#d8ccb0"; c.fillRect(X - 11, Y - 43, 22, 4); c.fillStyle = "#c8b080"; for (let k = 0; k < 8; k++) c.fillRect(X - 10 + k * 3, Y - 39, 1, 14); if (beat) { c.strokeStyle = "rgba(255,240,220,0.5)"; c.beginPath(); c.ellipse(X, Y - 41, 16, 5, 0, 0, TAU); c.stroke(); } } });
      things.push({ y: 170, f: (c) => { const X = Math.round(461 - ox), Y = Math.round(170 - oy); c.fillStyle = "#3a2214"; c.fillRect(X - 30, Y - 14, 60, 5); c.fillStyle = "#6a4426"; c.fillRect(X - 30, Y - 14, 60, 1); c.fillStyle = "#2a1a10"; c.fillRect(X - 26, Y - 9, 3, 9); c.fillRect(X + 23, Y - 9, 3, 9); c.fillStyle = "#6a6a74"; c.fillRect(X - 6, Y - 18, 14, 4); c.fillStyle = "#9a9aa4"; c.fillRect(X - 6, Y - 18, 14, 1); if (n && n.act === "hone" && !n.moving && Math.sin(t * 8) > 0.6) { c.fillStyle = "#fff0c0"; c.fillRect(X + 9, Y - 20, 1, 1); } c.fillStyle = "#d8dce8"; c.fillRect(X - 20, Y - 17, 10, 1); c.fillStyle = "#8a5a30"; c.fillRect(X - 26, Y - 17, 6, 2); } });
      // a stand of practice spears by the door
      things.push({ y: 280, f: (c) => { const X = Math.round(486 - ox), Y = Math.round(280 - oy); c.fillStyle = "#3a2214"; c.fillRect(X - 24, Y - 4, 48, 4); for (let k = 0; k < 7; k++) { c.fillStyle = k % 2 ? "#a07a48" : "#8a6a3a"; c.fillRect(X - 20 + k * 6, Y - 46 + (k % 3) * 2, 2, 44); } c.fillStyle = "#5a3a20"; c.fillRect(X - 24, Y - 30, 48, 3); } });
    },
    lights(g, ox, oy, t) { for (const tx of [222, 322]) glowAt(g, tx - ox, 54 - oy, 90, "255,130,60", 0.4 + 0.06 * Math.sin(t * 8 + tx)); },
  });
  // the chapters of the story so far: 1 the tiki raids (section 1 won back), 2 the sea, 3 the heiau and the
  // witch doctor, 4 the stars, 5 the mountain, 6 the end of it (the land healed)
  function progress() {
    let z = 0; if (window.Level && Level.cleared) for (const n of Level.cleared) { const d = Level.DEFS[n]; if (d && d.zone && !d.dojo && d.zone <= 5) z = Math.max(z, d.zone); }
    if (window.Gear && Gear.flag && Gear.flag("ending")) z = 6;
    return z;
  }
  // a kapa panel on the hall's wall, painted with its chapter (or still bare)
  function panel(ctx, X, Y, k, shown, t) {
    const w = 52, h = 64, ink = "#2a1612", red = "#a83020";
    ctx.fillStyle = "#3a2214"; ctx.fillRect(X - 2, Y - 3, w + 4, 3); ctx.fillStyle = "#e8dcc0"; ctx.fillRect(X, Y, w, h); ctx.fillStyle = "#d8c8a4"; for (let y = 0; y < h; y += 5) ctx.fillRect(X, Y + y, w, 1);
    for (let x = 0; x < w; x += 6) { ctx.fillStyle = ink; ctx.fillRect(X + x, Y + 2, 3, 2); ctx.fillRect(X + x + 3, Y + h - 4, 3, 2); }
    if (!shown) return;
    const cx = X + w / 2, cy = Y + h / 2 + 2; ctx.fillStyle = ink;
    if (k === 1) { ctx.fillRect(cx - 10, cy - 16, 20, 30); ctx.fillStyle = "#e8dcc0"; ctx.fillRect(cx - 7, cy - 10, 5, 4); ctx.fillRect(cx + 2, cy - 10, 5, 4); ctx.fillStyle = red; ctx.fillRect(cx - 8, cy + 2, 16, 6); ctx.fillStyle = "#e8dcc0"; for (let i = 0; i < 4; i++) ctx.fillRect(cx - 7 + i * 4, cy + 3, 2, 2); ctx.fillStyle = ink; ctx.fillRect(cx - 14, cy - 20, 28, 3); }
    else if (k === 2) { for (let r = 0; r < 3; r++) for (let x = -20; x < 20; x++) ctx.fillRect(cx + x, Math.round(cy + 8 + r * 5 + Math.sin(x / 4 + r) * 2), 1, 1); ctx.fillRect(cx - 12, cy + 2, 24, 3); ctx.fillRect(cx - 1, cy - 18, 2, 20); ctx.fillStyle = red; for (let y = 0; y < 16; y++) ctx.fillRect(cx + 2, cy - 17 + y, Math.round(y * 0.7), 1); }
    else if (k === 3) { for (let s = 0; s < 4; s++) ctx.fillRect(cx - 20 + s * 4, cy + 12 - s * 6, 40 - s * 8, 5); ctx.fillStyle = red; ctx.fillRect(cx - 2, cy - 18, 4, 6); ctx.fillRect(cx - 5, cy - 20, 10, 2); }
    else if (k === 4) { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, sx = cx + Math.cos(a) * 15, sy = cy + Math.sin(a) * 15; ctx.fillStyle = i % 2 ? red : ink; ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 3, 3, 6); ctx.fillRect(Math.round(sx) - 2, Math.round(sy) - 1, 5, 2); } ctx.fillStyle = ink; ctx.fillRect(cx - 2, cy - 2, 4, 4); }
    else if (k === 5) { for (let y = 0; y < 22; y++) ctx.fillRect(cx - y, cy + y - 6, y * 2, 1); ctx.fillStyle = red; ctx.fillRect(cx - 3, cy - 8, 6, 3); for (let i = 0; i < 9; i++) { ctx.fillRect(cx - 12 + i, cy - 22 + Math.abs(i - 4), 1, 2); ctx.fillRect(cx + 4 + i, cy - 22 + Math.abs(i - 4), 1, 2); } }
    else { ctx.fillStyle = "#c88a20"; ctx.beginPath(); ctx.arc(cx, cy - 6, 9, 0, TAU); ctx.fill(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.fillRect(Math.round(cx + Math.cos(a) * 13), Math.round(cy - 6 + Math.sin(a) * 13), 2, 2); } ctx.fillStyle = "#3a7a3a"; for (let x = -18; x < 18; x++) ctx.fillRect(cx + x, Math.round(cy + 14 - Math.max(0, 6 - Math.abs(x) / 2)), 1, 3); }
  }
  function kahili(ctx, X, Y, t, ph) {
    for (let y = -56; y < 0; y++) { ctx.fillStyle = (y + 56) % 7 === 0 ? "#f2c040" : "#3a2214"; ctx.fillRect(X - 1, Y + y, 3, 1); }
    const sw = Math.sin(t * 0.8 + ph) * 0.8;
    for (let y = 0; y < 26; y++) { const bulge = Math.round(6 + Math.sin(y / 26 * Math.PI) * 2), off = Math.round(sw * (1 - y / 26)); for (let x = -bulge; x <= bulge; x++) { const band = Math.floor(y / 5) % 3; ctx.fillStyle = band === 1 ? (Math.abs(x) === bulge ? "#7a1418" : "#c8282c") : Math.abs(x) === bulge ? "#a07018" : x < 0 ? "#f8d050" : "#e0b030"; if (H2(x + 9, y, ph) > 0.84) ctx.fillStyle = "#fff0a0"; ctx.fillRect(X + x + off, Y - 80 + y, 1, 1); } }
  }
  function kii(ctx, X, Y) {
    ctx.fillStyle = "#2a1610"; ctx.fillRect(X - 10, Y - 4, 20, 4);
    ctx.fillStyle = "#6a4426"; ctx.fillRect(X - 8, Y - 70, 16, 66); ctx.fillStyle = "#8a5a30"; ctx.fillRect(X - 8, Y - 70, 4, 66);
    ctx.fillStyle = "#3a2214"; ctx.fillRect(X - 10, Y - 74, 20, 6); for (let k = 0; k < 4; k++) ctx.fillRect(X - 9 + k * 6, Y - 80, 3, 6);
    ctx.fillStyle = "#1a0e08"; ctx.fillRect(X - 6, Y - 62, 4, 3); ctx.fillRect(X + 2, Y - 62, 4, 3); ctx.fillRect(X - 6, Y - 52, 12, 5); ctx.fillStyle = "#e8dcc0"; ctx.fillRect(X - 5, Y - 61, 2, 1); ctx.fillRect(X + 3, Y - 61, 2, 1); for (let k = 0; k < 5; k++) ctx.fillRect(X - 5 + k * 2, Y - 51, 1, 2);
    ctx.fillStyle = "#3a2214"; ctx.fillRect(X - 8, Y - 40, 16, 2); ctx.fillRect(X - 3, Y - 30, 6, 12);
  }
  function flameAt(ctx, x, y, t, ph) { const f = (Math.floor(t * 8 + ph) % 3 + 3) % 3; ctx.fillStyle = "#ff8a2a"; ctx.fillRect(x - 1 - (f === 1 ? 1 : 0), y - 3, 3, 3); ctx.fillStyle = "#ffd27a"; ctx.fillRect(x - (f === 2 ? 1 : 0), y - 5, 2, 3); ctx.fillStyle = "#fff4c0"; ctx.fillRect(x, y - 3, 1, 1); }
  // a pile of one of Pono's materials, as big as what you've given him
  function pile(c, k, n, X, Y, t) {
    if (!n) { c.fillStyle = "rgba(20,12,8,0.25)"; c.fillRect(X - 16, Y - 2, 32, 3); return; }
    const S = R().stone;
    for (let i = 0; i < n; i++) {
      const row = i < 4 ? 0 : i < 7 ? 1 : 2, col = i < 4 ? i : i < 7 ? i - 4 : i - 7, x = X - 18 + col * 10 + row * 5, y = Y - 4 - row * 7;
      if (k === "wood" || k === "koa") { c.fillStyle = k === "koa" ? "#5a1a10" : "#4a2a16"; c.beginPath(); c.arc(x, y, 4.5, 0, TAU); c.fill(); c.fillStyle = k === "koa" ? "#c0503a" : "#d8b07a"; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); c.fillStyle = k === "koa" ? "#7a2818" : "#a87a48"; c.fillRect(Math.round(x) - 1, Math.round(y) - 1, 1, 1); }
      else if (k === "stone") { c.fillStyle = css(S[1]); c.fillRect(x - 5, y - 3, 10, 7); c.fillStyle = css(S[3]); c.fillRect(x - 5, y - 3, 10, 2); c.fillStyle = css(S[0]); c.fillRect(x - 5, y + 3, 10, 1); }
      else if (k === "rope") { c.strokeStyle = i % 2 ? "#c8b080" : "#a89060"; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 5, 3, 0, 0, TAU); c.stroke(); }
      else if (k === "thatch") { c.fillStyle = "#c89a46"; c.fillRect(x - 3, y - 6, 7, 10); c.fillStyle = "#e2bc66"; c.fillRect(x - 2, y - 6, 2, 10); c.fillStyle = "#7a5020"; c.fillRect(x - 3, y - 1, 7, 1); }
      else { c.fillStyle = "#14101c"; c.beginPath(); c.moveTo(x - 4, y + 3); c.lineTo(x - 1, y - 5); c.lineTo(x + 4, y + 2); c.closePath(); c.fill(); c.fillStyle = "#6a5a8a"; c.fillRect(x - 1, y - 3, 1, 3); if (Math.sin(t * 2 + i) > 0.7) { c.fillStyle = "#c8b8ff"; c.fillRect(x, y - 4, 1, 1); } }
    }
  }

  // ---------------------------------------------------------------- the room you're in
  let cur = null;
  const bakes = {}, npcs = {};
  Hl.ROOMS = ROOMS;
  Hl.enter = (id) => { cur = ROOMS[id]; if (!bakes[id]) bakes[id] = cur.bake(); const n = npcFor(id); if (n) { const s = cur.spots[0]; n.x = s.x; n.y = s.y; n.dir = s.dir; n.act = s.act || "work"; n.spot = 0; n.t = 0; n.moving = false; n.frozen = false; } return cur; };
  Object.defineProperty(Hl, "W", { get: () => (cur ? cur.W : 512) });
  Object.defineProperty(Hl, "H", { get: () => (cur ? cur.H : 320) });
  Object.defineProperty(Hl, "ENTRY", { get: () => (cur ? cur.ENTRY : { x: 0, y: 0 }) });
  Object.defineProperty(Hl, "cur", { get: () => cur });
  function npcFor(id) { const r = ROOMS[id]; return npcs[id] || (npcs[id] = { who: r.who, x: 0, y: 0, dir: "down", act: "work", spot: 0, t: 0, phase: Math.random() * 6, walkPh: 0, moving: false, bubbleT: 0 }); }
  // whoever lives here, if they're in
  Hl.npc = () => (cur && window.Village && Village.inside && Village.inside(cur.who) ? npcFor(cur.id) : null);
  Hl.solidAt = function (x, y) {
    if (!cur) return false; const W = cur.W, H = cur.H;
    if (y > H - 12) return !(Math.abs(x - W / 2) < 14) || y > H + 30;
    if (x < 14 || x > W - 14 || y < cur.FLOOR_TOP + 4) return true;
    for (const b of cur.solids) if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) return true;
    const n = Hl.npc(); if (n && !Hl.ignoreNpc && Math.abs(x - n.x) < 7 && Math.abs(y - n.y) < 4) return true;
    return false;
  };
  Hl.near = (x, y) => { const n = Hl.npc(); return n && Math.hypot(x - n.x, y - n.y) < 34 ? n : null; };
  Hl.leaving = (y) => cur && y > cur.H - 8;
  // the one who lives here keeps to their work: a few places in the room, a while at each
  function stepNpc(n, dt, t, px, py) {
    if (n.frozen) { n.moving = false; return; }
    const near = Math.hypot(px - n.x, py - n.y) < 44;
    if (n.goal) {
      const dx = n.goal.x - n.x, dy = n.goal.y - n.y, d = Math.hypot(dx, dy), sp = 34 * dt;
      if (d < 1.5) { n.x = n.goal.x; n.y = n.goal.y; n.dir = n.goal.dir; n.act = n.goal.act || "work"; n.goal = null; n.moving = false; n.t = 0; return; }
      n.x += (dx / d) * Math.min(sp, d); n.y += (dy / d) * Math.min(sp, d); n.moving = true; n.walkPh += dt * 6; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up"; return;
    }
    n.t += dt;
    if (near) { const dx = px - n.x, dy = py - n.y; n.dir = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up"; n.looking = true; return; }
    if (n.looking) { n.looking = false; const s = cur.spots[n.spot]; n.dir = s.dir; }
    const s = cur.spots[n.spot]; if (n.t > (s.t || 8) + n.phase) { let k = (Math.random() * cur.spots.length) | 0; if (k === n.spot) k = (k + 1) % cur.spots.length; n.spot = k; const g = cur.spots[k]; n.goal = { x: g.x, y: g.y, dir: g.dir, act: g.act }; n.act = "walk"; }
  };
  Hl.render = function (actx, bctx, g, ox, oy, LW, LH, t, py, px) {
    if (!cur) return;
    actx.fillStyle = "#0c0808"; actx.fillRect(0, 0, LW, LH);
    actx.drawImage(bakes[cur.id], ox, oy, LW, LH, 0, 0, LW, LH);
    const n = Hl.npc(); if (n) stepNpc(n, 1 / 60, t, px || 0, py || 0);
    const things = [];
    cur.live(actx, ox, oy, t, things, n);
    if (n) things.push({ y: n.y, f: (c) => drawNpc(c, n, ox, oy, t) });
    for (const d of things.sort((a, b) => a.y - b.y)) d.f(d.y < py ? actx : bctx);
    if (g) cur.lights(g, ox, oy, t);
  };
  const flipC = new Map();
  function drawNpc(ctx, n, ox, oy, t) {
    if (window.Village && Village.drawPerson) { const busy = n.act === "drill" || n.act === "drum" ? "hammer" : n.act; const p = Object.assign({}, n, { act: busy === "grind" ? "work" : busy }); Village.drawPerson(ctx, p, ox, oy, t); return; }
  }
})();
