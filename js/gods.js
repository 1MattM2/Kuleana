// The gods, as the cutscenes (and later their fights) draw them. After the user's concept (assets/Ku_concept.png),
// grander, and Hawaiian in every detail.
//   KŪ, god of war. A giant three times a man's height: a body of black basalt plates over flesh of fire (the
//     lava shows in every seam), bands of teal glyphs cut into his chest and forearms and burning, a malo of
//     dark kapa, a mahiole (the crested feather helmet of the chiefs) of red and gold feathers, a cloak of the
//     same feathers on his shoulders, white-hot eyes. He carries a war spear of koa headed with a blade of blue
//     ice through which lightning crawls. While he is weak he is mostly smoke: the shape is there, the smoke
//     inside it, the seams of fire and the eyes; as he feeds he grows solid (form 0..1).
//   MĀUI, the demigod, trickster. Tall and broad, his skin dark, covered in kākau whose lines glow teal when he
//     works his magic; his hair long and black, bound up in a topknot; a malo of bark-cloth, a cape of kapa on
//     one shoulder; over the other the great hook Manaiakalani, carved of bone, that fished the islands up.
(function () {
  const Gods = (window.Gods = {});
  const TAU = Math.PI * 2, H2 = K.hash2, B = (x, y) => PAL.bayer(x, y);
  const css = (c, a) => (a === undefined ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
  // a body of shapes: each a polygon filled with a material, lit from the top-left
  function poly(ctx, pts, fill) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [px, py] of pts) { x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); }
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y + 0.5) !== (yj > y + 0.5) && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi || 1e-6) + xi) ins = !ins; }
      if (!ins) continue;
      const lx = (x - x0) / Math.max(1, x1 - x0), ly = (y - y0) / Math.max(1, y1 - y0), c = fill(x, y, lx, ly); if (c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); }
    }
  }
  // ---------------------------------------------------------------- Kū
  // After the user's concept (assets/Ku_concept.png): a warrior of lava flesh (red-orange, cracked) armoured in
  // plates of black basalt edged with glowing seams: spiked pauldrons, bracers and a band across the chest cut
  // with teal glyphs, a kilt of hanging stone plates, greaves; a red face with teal eyes and teal paint, a
  // headdress fanned with tan feathers; a war spear headed at both ends in blue ice with lightning in it; a
  // wall of fire burning behind him. While he is weak he is half smoke (form 0..1).
  const kuCache = new Map();
  const FL = [[70, 16, 10], [120, 30, 14], [178, 52, 22], [222, 86, 36], [248, 134, 58]];   // lava flesh
  const BS = [[14, 10, 14], [28, 22, 28], [44, 36, 42], [64, 54, 60], [88, 76, 80]];         // basalt
  const TEAL = [[30, 150, 160], [90, 232, 236], [220, 255, 252]], SEAM = [255, 120, 40];
  function kuArt(form, fr) {
    const key = Math.round(form * 10) + ":" + fr; if (kuCache.has(key)) return kuCache.get(key);
    const W = 120, Hh = 150, [cv, c] = K.canvas(W, Hh), smoke = 1 - form;
    const id = new Int8Array(W * Hh).fill(-1), mat = new Uint8Array(W * Hh);   // which part (for seams), material
    let part = 0;
    const fillPoly = (pts, m) => {
      part++; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [px, py] of pts) { x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); }
      for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(Hh - 1, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(W - 1, x1); x++) {
        let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y + 0.5) !== (yj > y + 0.5) && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi || 1e-6) + xi) ins = !ins; }
        if (ins) { id[y * W + x] = part % 120; mat[y * W + x] = m; }
      }
    };
    const ell = (cx, cy, rx, ry, m) => { const pts = []; for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } fillPoly(pts, m); };
    const limb = (x0, y0, x1, y1, w0, w1, m) => { const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a); fillPoly([[x0 + nx * w0, y0 + ny * w0], [x1 + nx * w1, y1 + ny * w1], [x1 - nx * w1, y1 - ny * w1], [x0 - nx * w0, y0 - ny * w0]], m); };
    // m: 1 flesh, 2 basalt, 3 kilt, 4 glyph-band basalt, 5 feathers, 6 face
    // legs: flesh thighs, basalt knees and greaves, flesh feet
    limb(52, 98, 46, 124, 8, 7, 1); limb(68, 98, 76, 124, 8, 7, 1);
    ell(46, 120, 7, 6, 2); ell(76, 120, 7, 6, 2);
    limb(46, 124, 43, 142, 7, 6, 2); limb(76, 124, 80, 142, 7, 6, 2);
    fillPoly([[36, 141], [50, 141], [52, 147], [34, 147]], 1); fillPoly([[73, 141], [87, 141], [89, 147], [71, 147]], 1);
    // the torso: broad shoulders tapering to the waist; the arms (left low on the spear, right raised)
    fillPoly([[34, 46], [86, 46], [82, 70], [76, 96], [44, 96], [38, 70]], 1);
    limb(32, 54, 24, 78, 8, 7, 1); limb(24, 78, 34, 98, 7, 7, 4); ell(36, 99, 6, 5, 1);
    limb(88, 54, 98, 74, 8, 7, 1); limb(98, 74, 88, 60, 7, 7, 4); ell(86, 58, 6, 5, 1);
    // basalt plates over the belly (a grid of them, like the concept's rock-plated muscle)
    for (const [px, py] of [[52, 72], [68, 72], [52, 84], [68, 84], [60, 92]]) ell(px, py, 7, 5, 2);
    // the band of glyph-cut basalt across the chest; the pauldrons with their spikes
    fillPoly([[36, 54], [84, 54], [82, 64], [38, 64]], 4);
    ell(30, 50, 13, 10, 2); ell(90, 50, 13, 10, 2);
    for (const [bx, by, a] of [[24, 44, -2.3], [32, 40, -1.9], [96, 44, -0.84], [88, 40, -1.24]]) fillPoly([[bx - 3, by + 2], [bx + 3, by + 2], [bx + Math.cos(a) * 12, by + Math.sin(a) * 12]], 2);
    // the kilt: plates of stone hanging from the waist in a fan
    for (let k = -2; k <= 2; k++) fillPoly([[60 + k * 7 - 4, 96], [60 + k * 7 + 4, 96], [60 + k * 8.5 + 4, 124 - Math.abs(k) * 3], [60 + k * 8.5 - 4, 124 - Math.abs(k) * 3]], 3);
    // the head: neck, a heavy jaw, the face red; the headdress band and its fan of feathers
    limb(60, 46, 60, 38, 6, 6, 1);
    fillPoly([[51, 22], [69, 22], [70, 34], [65, 42], [55, 42], [50, 34]], 6);
    for (let k = 0; k < 11; k++) { const a = -Math.PI + 0.25 + k * (Math.PI - 0.5) / 10; limb(60 + Math.cos(a) * 6, 20 + Math.sin(a) * 4, 60 + Math.cos(a) * 30, 22 + Math.sin(a) * 24, 1.5, 3.2, 5); }
    fillPoly([[49, 18], [71, 18], [71, 23], [49, 23]], 2);
    // paint it: each material its ramp, lit from the top-left; seams of fire round every basalt plate
    const im = c.createImageData(W, Hh), d = im.data, put = (i, col, a) => { d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = a === undefined ? 255 : a; };
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, m = mat[i]; if (!m) continue;
      const lx = x / W, ly = y / Hh, n = K.noise(x / 6 + fr * 2.3, y / 6), l = (1 - lx) * 0.45 + (1 - ly) * 0.2 + n * 0.35 + B(x, y) * 0.12;
      const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const xx = x + dx, yy = y + dy; return xx < 0 || yy < 0 || xx >= W || yy >= Hh || id[yy * W + xx] !== id[i]; });
      let col;
      if (m === 1) { col = FL[Math.max(0, Math.min(4, Math.floor(l * 5)))]; if (Math.abs(K.noise(x / 4, y / 4) - 0.5) < 0.035) col = FL[4]; if (smoke > 0.4 && H2(x, y + fr * 9, 3) < smoke * 0.45) col = [34, 26, 30]; }
      else if (m === 2 || m === 3 || m === 4) { col = BS[Math.max(0, Math.min(4, Math.floor(l * 4.6)))]; if (edge) col = mat[i] && smoke < 0.6 ? SEAM : [70, 30, 20]; if (m === 3 && (x % 7 === 0)) col = BS[0]; }
      else if (m === 5) { const fk = (H2(id[i], 1, 4) * 2) | 0; col = edge ? [90, 60, 30] : l > 0.55 ? [242, 222, 170] : l > 0.35 ? [214, 182, 124] : [160, 120, 70]; if (fk && Math.abs(((x - 60) * 0.3 + y * 0.1) % 3) < 0.4) col = [120, 80, 40]; }
      else if (m === 6) { col = FL[Math.max(1, Math.min(4, Math.floor(l * 5)))]; }
      put(i, col);
    }
    c.putImageData(im, 0, 0);
    // the glyphs: teal marks cut into the chest band and the bracers, burning
    const glyphs = (x0, y0, n, dx, dy) => { for (let k = 0; k < n; k++) { const gx = Math.round(x0 + k * dx), gy = Math.round(y0 + k * dy), s = (k * 7 + 3) % 4; c.fillStyle = css(TEAL[1]); if (s === 0) { c.fillRect(gx, gy, 3, 1); c.fillRect(gx + 1, gy, 1, 4); } else if (s === 1) { c.fillRect(gx, gy, 1, 4); c.fillRect(gx + 2, gy, 1, 4); c.fillRect(gx, gy + 2, 3, 1); } else if (s === 2) { c.fillRect(gx, gy, 3, 1); c.fillRect(gx + 2, gy + 1, 1, 1); c.fillRect(gx + 1, gy + 2, 1, 1); c.fillRect(gx, gy + 3, 3, 1); } else { c.fillRect(gx, gy, 1, 1); c.fillRect(gx + 2, gy, 1, 1); c.fillRect(gx + 1, gy + 1, 1, 2); c.fillRect(gx, gy + 3, 3, 1); } c.fillStyle = css(TEAL[2]); c.fillRect(gx, gy, 1, 1); } };
    glyphs(42, 57, 9, 4.2, 0); glyphs(26, 82, 3, 2.4, 4.4); glyphs(92, 64, 3, 1.6, 3.6);
    // the face: teal eyes, teal paint under them, the brow; a gem on the headdress band
    c.fillStyle = css([40, 8, 6]); c.fillRect(52, 27, 16, 2);
    c.fillStyle = css(TEAL[2]); c.fillRect(54, 30, 3, 2); c.fillRect(63, 30, 3, 2);
    c.fillStyle = css(TEAL[1]); c.fillRect(54, 33, 1, 3); c.fillRect(56, 33, 1, 2); c.fillRect(63, 33, 1, 2); c.fillRect(65, 33, 1, 3);
    c.fillStyle = css([60, 10, 8]); c.fillRect(56, 38, 8, 1);
    c.fillStyle = css(TEAL[1]); c.fillRect(59, 19, 3, 3); c.fillStyle = css(TEAL[2]); c.fillRect(59, 19, 1, 1);
    // smoke rising off him while he is weak
    if (smoke > 0.05) for (let k = 0; k < 50; k++) { const px = 20 + H2(k, fr, 1) * 80, py = 10 + H2(k, fr, 2) * 130; c.fillStyle = css([30, 24, 30], 0.4 * smoke); c.fillRect(Math.round(px), Math.round(py), 3 + (k % 3), 3); }
    kuCache.set(key, cv); if (kuCache.size > 80) kuCache.delete(kuCache.keys().next().value); return cv;
  }
  // Kū at (x, y) (his feet), form 0 (smoke) .. 1 (risen); scale; his spear at angle spearA through his hands
  Gods.drawKu = function (ctx, x, y, t, o) {
    o = o || {}; const form = o.form ?? 0.2, sc = o.scale || 1, fr = Math.floor(t * 6) % 4, art = kuArt(form, fr), al = (o.alpha ?? 1);
    // the wall of fire behind him: tongues rising round his outline, white at the root
    const fire = 0.35 + form * 0.65;
    ctx.globalAlpha = al * fire;
    for (let k = 0; k < 34; k++) {
      const a = Math.PI * 0.72 + k / 33 * Math.PI * 1.56, bx = x + Math.cos(a) * (46 + 8 * Math.sin(k * 2.1)) * sc, by = y - 74 * sc + Math.sin(a) * 70 * sc, h = (26 + 14 * Math.sin(t * 3 + k * 1.7)) * sc * (0.6 + form * 0.4);
      for (let j = 0; j < h; j += 1) { const f = j / h, w = (8 - f * 7) * sc, n = K.noise(k + t * 2, j / 6 - t * 4); ctx.fillStyle = f < 0.2 ? "#ffe8a0" : f < 0.5 ? (n > 0.5 ? "#ffa040" : "#f07a2a") : f < 0.8 ? "#d2401a" : "#7a1a0a"; ctx.fillRect(Math.round(bx - w / 2 + Math.sin(j * 0.25 + t * 6 + k) * 2 * f * sc), Math.round(by - j), Math.max(1, Math.round(w)), 1); }
    }
    ctx.globalAlpha = al;
    if (window.Props) Props.drawShadow(ctx, x, y, 30 * sc, 6 * sc, 0.4);
    ctx.globalAlpha = al * (0.7 + form * 0.3);
    ctx.drawImage(art, Math.round(x - 60 * sc), Math.round(y - 146 * sc), Math.round(120 * sc), Math.round(150 * sc));
    // the spear: a koa haft through his hands, a blade of blue ice at each end with lightning crawling in it
    const a = o.spearA ?? -0.6, cx = x, cy = y - 72 * sc, ca = Math.cos(a), sa = Math.sin(a);
    for (let s = -66; s <= 66; s++) {
      const tip = Math.abs(s) > 50, w = tip ? Math.max(1, (6 - (Math.abs(s) - 50) * 0.35)) * sc : 2 * sc;
      ctx.fillStyle = tip ? (Math.abs(s) > 60 ? "#ffffff" : Math.abs(s) % 3 ? "#9ad8ff" : "#d8f4ff") : Math.abs(s) % 10 === 0 ? "#3a2010" : Math.abs(s) === 48 ? "#c8a060" : "#7a4a24";
      ctx.fillRect(Math.round(cx + ca * s * sc - w / 2), Math.round(cy + sa * s * sc - w / 2), Math.max(1, Math.round(w)), Math.max(1, Math.round(w)));
    }
    for (const end of [1, -1]) if (Math.sin(t * 13 + end) > -0.2) { let px = cx + ca * 56 * end * sc, py = cy + sa * 56 * end * sc; ctx.fillStyle = "#e8f8ff"; for (let k = 0; k < 9; k++) { px += (ca * 2 * end + (H2(k, (t * 20) | 0, 3 + end) - 0.5) * 5) * sc; py += (sa * 2 * end + (H2(k, (t * 20) | 0, 5 + end) - 0.5) * 5) * sc; ctx.fillRect(Math.round(px), Math.round(py), 1, 1); } }
    ctx.globalAlpha = 1;
    if (o.g) { Enemies.lib.glow(o.g, x, y - 80 * sc, 90 * sc, "255,120,40", 0.3 + form * 0.25); Enemies.lib.glow(o.g, x, y - 115 * sc, 12 * sc, "120,240,240", 0.6); for (const end of [1, -1]) Enemies.lib.glow(o.g, cx + ca * 58 * end * sc, cy + sa * 58 * end * sc, 20 * sc, "150,220,255", 0.6); }
  };
  // ---------------------------------------------------------------- Māui
  const mauiCache = new Map();
  function mauiArt(glow, fr) {
    const key = Math.round(glow * 4) + ":" + fr; if (mauiCache.has(key)) return mauiCache.get(key);
    const W = 72, Hh = 64, [cv, c] = K.canvas(W, Hh), cx = 24;
    const SK = [[60, 34, 26], [92, 54, 38], [128, 80, 54], [160, 106, 72]];
    const skin = (x, y, lx, ly) => { const l = (1 - lx) * 0.55 + (1 - ly) * 0.25 + B(x, y) * 0.2; return css(SK[l > 0.7 ? 3 : l > 0.45 ? 2 : l > 0.2 ? 1 : 0]); };
    // legs, malo, torso, arms (one raised to the hook on his shoulder)
    poly(c, [[cx - 8, 40], [cx - 2, 40], [cx - 3, 62], [cx - 9, 62]], skin); poly(c, [[cx + 2, 40], [cx + 8, 40], [cx + 9, 62], [cx + 3, 62]], skin);
    poly(c, [[cx - 9, 38], [cx + 9, 38], [cx + 7, 50], [cx - 7, 50]], (x, y) => css((x + y) % 6 < 2 ? [214, 190, 140] : [176, 150, 100]));
    poly(c, [[cx - 12, 16], [cx + 12, 16], [cx + 9, 40], [cx - 9, 40]], skin);
    poly(c, [[cx - 16, 18], [cx - 11, 17], [cx - 12, 36], [cx - 16, 36]], skin); poly(c, [[cx + 11, 17], [cx + 16, 12], [cx + 18, 16], [cx + 13, 22]], skin);
    // the kākau: bands of lines across chest, arms and legs, glowing teal when he works
    const tat = glow > 0.1 ? css([90, 232, 255], 0.4 + glow * 0.6) : "#1a1014";
    for (let k = 0; k < 10; k++) { c.fillStyle = tat; c.fillRect(cx - 9 + k * 2, 22 + (k % 2), 1, 3); c.fillRect(cx - 15, 22 + k * 1.4, 3, 1); }
    for (let k = 0; k < 6; k++) { c.fillStyle = tat; c.fillRect(cx - 8, 44 + k * 3, 4, 1); c.fillRect(cx + 4, 44 + k * 3, 4, 1); }
    // the kapa cape on one shoulder
    poly(c, [[cx - 13, 15], [cx - 2, 14], [cx - 6, 34], [cx - 17, 30]], (x, y) => css((x - y + 40) % 5 < 2 ? [40, 50, 110] : [70, 30, 28]));
    // the head: strong jaw, eyes, the topknot
    poly(c, [[cx - 6, 4], [cx + 6, 4], [cx + 6, 14], [cx + 2, 17], [cx - 2, 17], [cx - 6, 14]], skin);
    c.fillStyle = "#14100e"; c.fillRect(cx - 6, 3, 12, 4); c.fillRect(cx - 3, 0, 6, 4); c.fillRect(cx - 7, 4, 2, 8);
    c.fillStyle = glow > 0.3 ? "#9af8ff" : "#ffffff"; c.fillRect(cx - 4, 9, 2, 1); c.fillRect(cx + 2, 9, 2, 1);
    c.fillStyle = "#3a1a14"; c.fillRect(cx - 2, 13, 4, 1);
    // Manaiakalani: the great hook of bone over his shoulder, its barb, its lashing
    c.strokeStyle = "#e8e0c8"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx + 14, 14); c.lineTo(cx + 30, -2 + 6); c.stroke();
    c.beginPath(); c.arc(cx + 34, 22, 14, -Math.PI / 2 - 0.3, Math.PI * 0.75); c.stroke();
    c.strokeStyle = "#b8ac90"; c.lineWidth = 1; c.beginPath(); c.arc(cx + 34, 22, 12, -Math.PI / 2 - 0.3, Math.PI * 0.75); c.stroke();
    c.fillStyle = "#e8e0c8"; c.fillRect(cx + 22, 30, 3, 4); c.fillStyle = "#8a6a3a"; for (let k = 0; k < 4; k++) c.fillRect(cx + 27 + k, 2 + k, 2, 1);
    mauiCache.set(key, cv); return cv;
  }
  Gods.drawMaui = function (ctx, x, y, t, o) {
    o = o || {}; const glow = o.glow || 0, art = mauiArt(glow, 0), f = o.face || 1, sc = o.scale || 1;
    if (window.Props) Props.drawShadow(ctx, x, y, 10 * sc, 3 * sc, 0.35);
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(f * sc, sc); ctx.globalAlpha = o.alpha ?? 1;
    ctx.drawImage(art, -24, -62 + Math.round(Math.sin(t * 2) * 0.6)); ctx.restore(); ctx.globalAlpha = 1;
    if (o.g && glow > 0.1) Enemies.lib.glow(o.g, x, y - 30 * sc, 30 * sc, "90,232,255", 0.4 * glow);
  };
})();
