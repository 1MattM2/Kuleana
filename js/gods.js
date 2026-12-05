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
  // MĀUI, drawn on a rig (remade): a demigod a head taller than a man, broad, heavy-shouldered; the kākau in bands
  // of niho manō (shark's-tooth triangles) across chest, arms and legs, glowing teal when he works his magic; a
  // malo of red kapa; the ʻahu ʻula, a short cape of red and yellow feathers, streaming; his hair in a topknot with a
  // long tail swinging behind; Manaiakalani, the great hook of bone with its lashing and barb, over his shoulder or
  // in his hand. Poses: idle (breathing), walk, windHook (drawn back), throw (the arm through, hook gone), chant
  // (arms raised, tattoos blazing). He grows (o.scale) by being drawn bigger, never stretched.
  const MS = [[48, 26, 18], [80, 46, 30], [114, 70, 46], [148, 98, 66], [178, 128, 90]];
  const INK = [16, 12, 14], MTEAL = [90, 232, 255];
  const mauiHold = {};
  Gods.drawMaui = function (ctx, x, y, t, o) {
    o = o || {}; const glow = o.glow || 0, f = o.face || 1, sc = o.scale || 1, pose = o.pose || "idle", gp = o.gp || 0, k = o.k || 0, al = o.alpha ?? 1;
    const W = Math.ceil(130 * sc), Hh = Math.ceil(130 * sc), B = RS.buf(mauiHold, "b" + Math.round(sc * 10), W, Hh); B.clear(); B.fl = false;
    const C = B.C, base = Hh - 8, mv = pose === "walk" ? 1 : 0, br = Math.sin(t * 2) * 0.6;
    const Pt = (lx, ly) => [C + lx * f * sc, base - ly * sc], wS = (w) => w * sc;
    const tat = glow > 0.1 ? [Math.round(INK[0] + (MTEAL[0] - INK[0]) * glow), Math.round(INK[1] + (MTEAL[1] - INK[1]) * glow), Math.round(INK[2] + (MTEAL[2] - INK[2]) * glow)] : INK;
    const hipH = 28, shH = 52 + br, sh = Pt(2, shH);
    // ---- the legs: tattooed in bands
    const leg = (near, ph) => { const [sx, lift] = RS.stepFoot(ph, 6, 4); const foot = Pt((near ? 3 : -4) + sx * mv, lift * mv), root = Pt(near ? 3 : -4, hipH), knee = RS.ik2(root, foot, 15 * sc, 14 * sc, -f); const lit = near ? 0.05 : -0.25; RS.seg(B, root, knee, wS(4.4), wS(3.4), MS, lit); RS.seg(B, knee, foot, wS(3.4), wS(2.6), MS, lit); for (let b = 0; b < 4; b++) { const fr = 0.25 + b * 0.18, p0 = [root[0] + (knee[0] - root[0]) * fr, root[1] + (knee[1] - root[1]) * fr]; for (let q = -3; q <= 3; q++) B.put(p0[0] + q * sc, p0[1] + (Math.abs(q) % 2) * sc, tat); } RS.disc(B, [foot[0] + f * 2 * sc, foot[1]], wS(3.4), wS(1.6), MS, lit - 0.1, true); };
    leg(false, gp + 0.5);
    // ---- the far arm (raised in the chant)
    const chant = pose === "chant" ? 1 : 0;
    { const r0 = Pt(-6, shH - 2), hand = chant ? Pt(-12, shH + 18) : Pt(-6 + Math.sin(gp * Math.PI * 2) * 3 * mv, shH - 24), el = RS.ik2(r0, hand, 12 * sc, 12 * sc, chant ? f : -f); RS.seg(B, r0, el, wS(3.6), wS(3), MS, -0.3); RS.seg(B, el, hand, wS(3), wS(2.6), MS, -0.35); RS.disc(B, hand, wS(2.6), wS(2.2), MS, -0.3, true); }
    leg(true, gp);
    // ---- the body: a broad V, the chest and belly modelled, the kākau across the chest; the malo
    RS.poly(B, [Pt(-9, hipH + 2), Pt(-12, shH + 2), Pt(12, shH + 3), Pt(9, hipH + 2)], (px, py) => { const lx = (px - C) / sc * f, ly = (base - py) / sc; let l = 0.5 - lx * 0.022 + (ly - hipH) * 0.004; if (Math.abs(ly - (shH - 8)) < 1 && Math.abs(lx) > 1.5) l -= 0.18; if (Math.abs(lx) < 0.7 && ly < shH - 9) l -= 0.15; if (ly < shH - 12 && ly > hipH + 4 && Math.abs(ly - shH + 16) % 4 < 0.7 && Math.abs(lx) < 4) l -= 0.1; let c = RS.shade(MS, l, px, py); const band = Math.abs(ly - (shH - 4)) < 2.2 && ((Math.floor(lx * 1.2) + Math.floor(ly)) % 2 === 0); if (band) c = tat; return c; });
    RS.poly(B, [Pt(-10, hipH + 4), Pt(10, hipH + 4), Pt(8, hipH - 8), Pt(2, hipH - 16), Pt(-6, hipH - 9)], (px, py) => { const v = (base - py) / sc, tri = ((Math.floor((px - C) / sc) + Math.floor(v / 3)) % 3 === 0); return tri ? [232, 196, 80] : RS.shade([[70, 14, 12], [130, 28, 20], [176, 46, 30], [210, 80, 50]], 0.55 - v * 0.005, px, py); });
    // ---- the cape of feathers: red with yellow bands, from the shoulders down the back, streaming
    const flow = Math.sin(t * 2.4) * 2 + (mv ? -3 : 0);
    RS.poly(B, [Pt(-11, shH + 3), Pt(4, shH + 4), Pt(-6 + flow * 0.5, shH - 18), Pt(-18 + flow, shH - 14)], (px, py) => { const v = (base - py) / sc, yb = ((shH + 3 - v) % 7) < 1.6; return yb ? [244, 200, 70] : RS.shade([[90, 10, 10], [150, 20, 18], [200, 40, 28], [236, 80, 50]], 0.5 - ((px - C) / sc * f) * 0.02 + (Math.floor(px + py) % 3 === 0 ? 0.12 : 0), px, py); });
    // ---- the head: square jaw, broad nose, the eyes (lit when he works), the topknot and its long tail of hair
    const hd = Pt(4, shH + 10);
    RS.disc(B, hd, wS(6), wS(7), MS, 0.1, true);
    RS.poly(B, [[hd[0] - f * 3 * sc, hd[1] + 3 * sc], [hd[0] + f * 6 * sc, hd[1] + 2 * sc], [hd[0] + f * 5 * sc, hd[1] + 7 * sc], [hd[0] - f * 2 * sc, hd[1] + 7 * sc]], (px, py) => RS.shade(MS, 0.45, px, py));
    B.put(hd[0] + f * 6 * sc, hd[1] + 1 * sc, MS[1]); B.put(hd[0] + f * 2 * sc, hd[1] - 1 * sc, glow > 0.3 ? [180, 250, 255] : [250, 246, 236]); B.put(hd[0] + f * 4.5 * sc, hd[1] - 1 * sc, glow > 0.3 ? [180, 250, 255] : [250, 246, 236]);
    for (let q = 0; q < 4; q++) B.put(hd[0] + f * (1 + q) * sc, hd[1] - 3 * sc, INK);
    for (let a = 0; a < Math.PI * 2; a += 0.3) for (let r = 0; r < 6.5; r += 1) { if (Math.sin(a) > 0.1) continue; B.put(hd[0] + Math.cos(a) * r * sc - f * 1 * sc, hd[1] - 2 * sc + Math.sin(a) * r * sc, [20, 14, 12]); }
    RS.disc(B, [hd[0] - f * 1 * sc, hd[1] - 8 * sc], wS(3), wS(2.6), [[10, 8, 8], [22, 16, 14], [38, 28, 24]], 0.2, true);
    const roots = [[hd[0] - f * 2 * sc, hd[1] - 8 * sc]], ox0 = x - C, oy0 = y - base;
    mauiHold.hair = RS.strands(mauiHold.hair || [], roots.map((p) => [p[0] + ox0, p[1] + oy0]), 8, 3 * sc, 1 / 60, { g: 160, drag: 3.5, wind: -f * 80 - (mv ? f * 160 : 0) });
    const S2 = mauiHold.hair[0]; for (let i = 0; i + 1 < S2.length; i++) RS.seg(B, [S2[i].x - ox0, S2[i].y - oy0], [S2[i + 1].x - ox0, S2[i + 1].y - oy0], wS(1.6 - i * 0.12), wS(1.4 - i * 0.12), [[8, 6, 6], [20, 14, 12], [36, 26, 22], [56, 42, 36]], 0.1, { rim: false });
    // ---- the near arm and Manaiakalani
    const r0 = Pt(9, shH - 1); let hand;
    if (pose === "windHook") hand = Pt(-6 - k * 6, shH + 14);
    else if (pose === "throw") hand = Pt(18, shH - 4);
    else if (chant) hand = Pt(14, shH + 20);
    else hand = Pt(13, shH - 6 + Math.sin(gp * Math.PI * 2) * 2 * mv);
    const el = RS.ik2(r0, hand, 12 * sc, 12 * sc, pose === "windHook" ? -f : f);
    RS.seg(B, r0, el, wS(4), wS(3.4), MS, 0.15); RS.seg(B, el, hand, wS(3.4), wS(2.8), MS, 0.1);
    for (let b = 0; b < 3; b++) { const fr = 0.3 + b * 0.2, p0 = [r0[0] + (el[0] - r0[0]) * fr, r0[1] + (el[1] - r0[1]) * fr]; for (let q = -3; q <= 3; q++) B.put(p0[0] + q * 0.6 * sc, p0[1] + q * 0.5 * sc + (Math.abs(q) % 2) * sc, tat); }
    RS.disc(B, hand, wS(2.8), wS(2.4), MS, 0.1, true);
    if (pose !== "throw") {
      // the hook: the shank from the hand, then the great curve of bone and its barb; the lashing at the top
      const up = pose === "windHook" ? -2.6 : chant ? -1.7 : -1.1, ca = Math.cos(up) * f, sa = Math.sin(up), L = 22 * sc, top = [hand[0] + ca * L, hand[1] + sa * L];
      RS.seg(B, hand, top, wS(2.2), wS(2.6), Gods.BONE, 0.3);
      const cx2 = top[0] + f * 7 * sc * Math.cos(up + 1.57) * f, cy2 = top[1] + 7 * sc * Math.sin(up + 1.57); let prev = null;
      for (let a = 0; a <= Math.PI * 1.25; a += 0.18) { const ang = up + Math.PI + a * f * (f > 0 ? 1 : 1), px = cx2 + Math.cos(up - Math.PI / 2 * f + a * f) * 8 * sc, py = cy2 + Math.sin(up - Math.PI / 2 * f + a * f) * 8 * sc; void ang; if (prev) RS.seg(B, prev, [px, py], wS(2.4 - a * 0.5), wS(2.2 - a * 0.5), Gods.BONE, 0.35); prev = [px, py]; }
      for (let q = 0; q < 4; q++) B.put(top[0] - ca * q * 1.2, top[1] - sa * q * 1.2, [140, 100, 50]);
      if (glow > 0.2) for (let q = 0; q < 6; q++) B.blend(top[0] + (Math.random() - 0.5) * 10 * sc, top[1] + (Math.random() - 0.5) * 10 * sc, MTEAL, 0.6);
    }
    ctx.save(); ctx.globalAlpha = al; B.draw(ctx, x, y - Hh / 2 + 8); ctx.restore();
    if (o.g && glow > 0.1) Enemies.lib.glow(o.g, x, y - 34 * sc, 40 * sc, "90,232,255", 0.4 * glow);
  };
  Gods.BONE = [[110, 100, 84], [168, 156, 134], [214, 204, 182], [242, 236, 220]];
})();
