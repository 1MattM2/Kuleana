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
  // drawn into a cached buffer per form step (every 0.1 of form, and a few flicker frames), then placed
  const kuCache = new Map();
  const BAS = [[8, 6, 10], [18, 15, 20], [30, 26, 32], [46, 40, 48], [70, 62, 70]], LAVA = [[110, 20, 8], [200, 60, 14], [255, 130, 40], [255, 210, 110]], TEAL = [[30, 160, 170], [90, 232, 236], [210, 255, 252]];
  function kuArt(form, fr) {
    const key = Math.round(form * 10) + ":" + fr; if (kuCache.has(key)) return kuCache.get(key);
    const W = 120, Hh = 150, [cv, c] = K.canvas(W, Hh), cx = 60, smoke = 1 - form;
    // the stone over fire: a plate's colour, its seams burning (seams wider and hotter where smoke is)
    const plate = (x, y, lx, ly) => {
      const n = K.noise(x / 5 + fr * 3, y / 5), seam = Math.abs(K.noise(x / 9, y / 9) - 0.5) < 0.022 + smoke * 0.018;
      if (seam) return css(LAVA[n > 0.5 ? 2 : 1]);
      if (smoke > 0.5 && H2(x, y + fr * 7, 3) < smoke * 0.3) return css([24, 20, 26]);            // smoke: the shape half made of it
      const l = (1 - lx) * 0.5 + (1 - ly) * 0.3 + B(x, y) * 0.15 + (n - 0.5) * 0.3;
      return css(BAS[l > 0.75 ? 4 : l > 0.55 ? 3 : l > 0.35 ? 2 : l > 0.15 ? 1 : 0]);
    };
    // the feather cloak behind the shoulders
    poly(c, [[cx - 34, 46], [cx + 34, 46], [cx + 40, 96], [cx + 26, 112], [cx - 26, 112], [cx - 40, 96]], (x, y, lx, ly) => (smoke > 0.6 && H2(x, y, 5) < smoke * 0.5 ? null : css(((x + Math.floor(y / 3)) % 7 < 2 ? [240, 190, 50] : ly > 0.85 ? [120, 20, 16] : [200, 40, 30]))));
    // legs, a malo, the torso broad at the shoulders, the arms
    poly(c, [[cx - 20, 98], [cx - 6, 98], [cx - 8, 144], [cx - 24, 144]], plate); poly(c, [[cx + 6, 98], [cx + 20, 98], [cx + 24, 144], [cx + 8, 144]], plate);
    poly(c, [[cx - 22, 94], [cx + 22, 94], [cx + 16, 122], [cx - 16, 122]], (x, y, lx, ly) => css((x + y) % 9 < 2 ? [90, 30, 24] : ly > 0.8 ? [40, 14, 12] : [64, 22, 18]));
    poly(c, [[cx - 30, 44], [cx + 30, 44], [cx + 24, 96], [cx - 24, 96]], plate);
    poly(c, [[cx - 40, 48], [cx - 28, 46], [cx - 26, 90], [cx - 38, 92]], plate); poly(c, [[cx + 28, 46], [cx + 40, 48], [cx + 38, 92], [cx + 26, 90]], plate);
    // the glyphs: bands of teal cut into the chest and forearms
    for (let k = 0; k < 14; k++) { const gx = cx - 18 + k * 2.8, gy = 58 + (k % 2) * 3; c.fillStyle = css(TEAL[k % 3 === 0 ? 2 : 1]); c.fillRect(Math.round(gx), gy, 2, 2); c.fillRect(Math.round(gx), gy + 6, 1, 3); }
    for (const sx of [-34, 30]) for (let k = 0; k < 5; k++) { c.fillStyle = css(TEAL[1]); c.fillRect(cx + sx, 72 + k * 3, 4, 1); }
    // the head: a heavy jaw, the brow, the eyes white-hot; the mahiole's crest of red and gold feathers
    poly(c, [[cx - 11, 22], [cx + 11, 22], [cx + 12, 38], [cx + 6, 46], [cx - 6, 46], [cx - 12, 38]], plate);
    poly(c, [[cx - 13, 24], [cx + 13, 24], [cx + 12, 12], [cx + 4, 2], [cx - 4, 2], [cx - 12, 12]], (x, y) => css((y + Math.floor(x / 3)) % 5 < 2 ? [244, 196, 60] : [210, 44, 32]));
    for (let k = 0; k < 9; k++) { c.fillStyle = css([244, 196, 60]); c.fillRect(cx - 2 + Math.round(Math.sin(k * 0.6) * 1), 2 + k * 2, 4, 2); }
    c.fillStyle = "#ffffff"; c.fillRect(cx - 7, 31, 4, 2); c.fillRect(cx + 3, 31, 4, 2); c.fillStyle = css(LAVA[3]); c.fillRect(cx - 8, 30, 6, 1); c.fillRect(cx + 2, 30, 6, 1);
    // smoke rising off him while he is weak
    if (smoke > 0.05) for (let k = 0; k < 40; k++) { const px = cx - 40 + H2(k, fr, 1) * 80, py = 10 + H2(k, fr, 2) * 130; c.fillStyle = css([40, 34, 40], 0.35 * smoke); c.fillRect(Math.round(px), Math.round(py), 3 + (k % 3), 3); }
    kuCache.set(key, cv); if (kuCache.size > 80) kuCache.delete(kuCache.keys().next().value); return cv;
  }
  // Kū at (x, y) (his feet), form 0 (smoke) .. 1 (risen); scale; holding his spear (aimed by a)
  Gods.drawKu = function (ctx, x, y, t, o) {
    o = o || {}; const form = o.form ?? 0.2, sc = (o.scale || 1) * 1.35, fr = Math.floor(t * 6) % 4, art = kuArt(form, fr);
    // a pall of dark smoke behind him, so he stands out against the fire
    ctx.globalAlpha = (o.alpha ?? 1) * 0.55; ctx.fillStyle = "#0a0608"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y - 74 * sc), 54 * sc, 80 * sc, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = (o.alpha ?? 1) * (0.7 + form * 0.3);
    if (window.Props) Props.drawShadow(ctx, x, y, 30 * sc, 6 * sc, 0.4);
    ctx.drawImage(art, Math.round(x - 60 * sc), Math.round(y - 146 * sc), Math.round(120 * sc), Math.round(150 * sc));
    // the spear: a koa haft, a blade of blue ice with lightning crawling in it
    const a = o.spearA ?? -1.25, hx = x + 34 * sc, hy = y - 80 * sc, ca = Math.cos(a), sa = Math.sin(a);
    for (let s = -60; s < 80; s++) { ctx.fillStyle = s > 54 ? (s > 70 ? "#ffffff" : "#9ad8ff") : s % 9 === 0 ? "#3a2010" : "#7a4a24"; const w = s > 54 ? Math.max(1, 5 - (s - 54) * 0.18) : 2; ctx.fillRect(Math.round(hx + ca * s * sc - w / 2), Math.round(hy + sa * s * sc), Math.round(w), Math.round(w)); }
    if (Math.sin(t * 13) > 0.2) { let px = hx + ca * 56 * sc, py = hy + sa * 56 * sc; ctx.fillStyle = "#e8f8ff"; for (let k = 0; k < 10; k++) { px += ca * 2 * sc + (H2(k, (t * 20) | 0, 3) - 0.5) * 4; py += sa * 2 * sc + (H2(k, (t * 20) | 0, 4) - 0.5) * 4; ctx.fillRect(Math.round(px), Math.round(py), 1, 1); } }
    ctx.globalAlpha = 1;
    if (o.g) { o.g.globalCompositeOperation = "lighter"; Enemies.lib.glow(o.g, x, y - 100 * sc, 60 * sc, "255,120,40", 0.35 + form * 0.2); Enemies.lib.glow(o.g, x, y - 116 * sc, 14 * sc, "255,255,230", 0.6); }
  };
  // ---------------------------------------------------------------- Māui
  const mauiCache = new Map();
  function mauiArt(glow, fr) {
    const key = Math.round(glow * 4) + ":" + fr; if (mauiCache.has(key)) return mauiCache.get(key);
    const W = 56, Hh = 64, [cv, c] = K.canvas(W, Hh), cx = 24;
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
