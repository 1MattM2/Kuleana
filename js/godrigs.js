// The gods, remade on rigs after the user's note ("the characters look too basic ... make them as cool"), through
// docs/CREATURE_PROCESS.md. Replaces Gods.drawKu and Gods.drawMaui (js/gods.js), so the cutscenes and the fights
// both get them; extends the demigod's and Kū's fights (js/godfoes.js).
//
// KŪ (after the user's own concept, assets/Ku_concept.png). TRUTH: the god of war as a carved image come alive: a
//   warrior three times a man's height, his flesh lava (red-orange, cracked into plates by dark seams like cooling
//   crust), armoured in black basalt: spiked pauldrons, a band across the chest and bracers cut with teal glyphs
//   that burn, greaves and knee-plates, a kilt of hanging stone plates; a red face, stern, teal eyes, teal paint; a
//   fan of tan-and-cream feathers on a band of red and gold; both hands on a koa war spear headed at each end with a
//   blade of blue ice, lightning crawling in it. Fire behind him like a wall. While weak he is half smoke.
//   MOTION: a weight that breathes: the chest rising, the stance shifting from foot to foot, the spear's tips
//   swaying, the feathers stirring in the heat; his glyphs pulse.
// MĀUI. TRUTH: the demigod, the trickster: taller than any man, broad and heavy-shouldered and quick as a bird, his
//   skin dark and covered in kākau (shark's-teeth bands, a whole sleeve down one arm, bands round the legs) that
//   blaze teal when he works; a mane of black hair bound back and spilling loose; the niho palaoa (the whale-tooth
//   pendant) on a cord of braided hair; a malo of red kapa and a short feather cape streaming; and Manaiakalani,
//   the great hook of bone that fished the islands up, nearly as tall as he is, its carving glowing.
//   MOTION: never still. He bounces on his toes, twirls the hook, grins; when you swing he's not there.
//   FIGHT (new): HOOK SPIN (he whirls the hook overhead, a ring showing round him, and comes spinning across the hall
//   along a line); BLINK (when you swing at him close, he slips aside in a puff of feathers); MIRAGES (grown, he
//   splits into three and all three throw the hook; the false ones burst into feathers when it's done).
(function () {
  const TAU = Math.PI * 2, H2 = K.hash2, lerp = (a, b, k) => a + (b - a) * k;
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const E = window.Enemies;

  // ================================================================== KŪ
  const FL = [[50, 10, 6], [96, 22, 10], [150, 40, 16], [204, 74, 28], [240, 122, 50], [255, 180, 96]];
  const BS = [[8, 6, 10], [18, 14, 20], [30, 24, 32], [46, 38, 46], [66, 56, 64], [92, 80, 86]];
  const TEAL = [[20, 110, 120], [60, 200, 210], [150, 250, 250], [230, 255, 255]];
  const FEA = [[70, 52, 34], [130, 102, 66], [186, 156, 108], [226, 204, 160], [248, 236, 206]];
  const RED = [[90, 14, 10], [160, 30, 18], [214, 60, 30]], GOLD = [[130, 90, 20], [200, 150, 40], [250, 210, 90]];
  const ICE = [[40, 90, 160], [90, 160, 230], [170, 220, 255], [235, 250, 255]];
  const KOA = [[40, 22, 12], [80, 48, 26], [120, 76, 42]];
  const kuHold = {};
  Gods.drawKu = function (ctx, x, y, t, o) {
    o = o || {}; const form = o.form ?? 0.2, sc = (o.scale || 1) * 1.05, al = o.alpha ?? 1;
    const W = Math.ceil(240 * sc), Hh = Math.ceil(230 * sc), B = RS.buf(kuHold, "k" + Math.round(sc * 20), W, Hh); B.clear(); B.fl = false;
    const C = B.C, base = Hh - 10, P = (lx, ly) => [C + lx * sc, base - ly * sc], wS = (w) => w * sc;
    const br = Math.sin(t * 1.6) * 1.2, shift = Math.sin(t * 0.7) * 2, glyph = 0.55 + 0.45 * Math.sin(t * 2.4);
    const smoke = 1 - form;
    // ---- the wall of fire behind him
    const fire = 0.35 + form * 0.65;
    ctx.globalAlpha = al * fire;
    // a mass of fire behind him first (dark red to orange), then tongues licking up out of it, dense, overlapping
    for (let yy = -100; yy <= 100; yy += 2) for (let xx = -74; xx <= 74; xx += 2) { const ang = Math.atan2(yy, xx), edge = 1 + (K.noise(ang * 3 + 5, t * 0.8) - 0.5) * 0.35, q = ((xx / 74) ** 2 + (yy / 100) ** 2) / (edge * edge); if (q > 1) continue; const n = K.noise(xx / 14 + 3, yy / 14 + t * 1.5); ctx.fillStyle = q > 0.8 ? (n > 0.45 ? "#f07a2a" : "#d2401a") : q > 0.6 ? (n > 0.5 ? "#9a2a0e" : "#6a1608") : n > 0.6 ? "#3a0c06" : "#220604"; ctx.fillRect(Math.round(x + xx * sc), Math.round(y - 96 * sc + yy * sc), Math.ceil(2 * sc), Math.ceil(2 * sc)); }
    for (let k = 0; k < 70; k++) {
      const a = Math.PI * 0.62 + k / 69 * Math.PI * 1.76, bx = x + Math.cos(a) * (66 + 10 * Math.sin(k * 2.1)) * sc, by = y - 96 * sc + Math.sin(a) * 92 * sc, h = (34 + 18 * Math.sin(t * 3 + k * 1.7)) * sc * (0.6 + form * 0.4);
      for (let j = 0; j < h; j += 1) { const f = j / h, w = (14 - f * 13) * sc, n = K.noise(k + t * 2, j / 6 - t * 4); ctx.fillStyle = f < 0.2 ? "#ffe8a0" : f < 0.5 ? (n > 0.5 ? "#ffa040" : "#f07a2a") : f < 0.8 ? "#d2401a" : "#7a1a0a"; ctx.fillRect(Math.round(bx - w / 2 + Math.sin(j * 0.2 + t * 6 + k) * 2 * f), Math.round(by - j), Math.max(1, Math.round(w)), 1); }
    }
    ctx.globalAlpha = al;
    if (window.Props) Props.drawShadow(ctx, x, y, 40 * sc, 8 * sc, 0.45);
    // flesh: lava cracked into plates (a Voronoi of plates, dark seams, the hottest glow in the deepest cracks)
    const cellAt = (X, Y2) => { const s2 = 7 * sc, gx = Math.floor(X / s2), gy = Math.floor(Y2 / s2); let f1 = 1e9, f2 = 1e9, id = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = (gx + i + H2(gx + i, gy + j, 11)) * s2, cy = (gy + j + H2(gx + i, gy + j, 12)) * s2, d = Math.hypot(X - cx, Y2 - cy); if (d < f1) { f2 = f1; f1 = d; id = (gx + i) * 31 + gy + j; } else if (d < f2) f2 = d; } return [f1, f2, id]; };
    const flesh = (X, Y2, lit) => { const [f1, f2, id] = cellAt(X, Y2), seam = f2 - f1; if (seam < 1.1 * sc) return seam < 0.5 * sc ? FL[5] : BS[1]; return RS.shade(FL, 0.5 + lit - f1 / (7 * sc) * 0.35 + (H2(id, 3, 3) - 0.5) * 0.2, X, Y2); };
    const plate = (pts, lit, glyphs) => { const S2 = pts.map((p) => P(p[0], p[1])); RS.poly(B, S2, (X, Y2) => { let c = RS.shade(BS, 0.5 + lit + (H2(Math.floor(X / 4), Math.floor(Y2 / 4), 7) - 0.5) * 0.25, X, Y2); if (glyphs && ((Math.floor(X / (2 * sc)) * 7 + Math.floor(Y2 / (2 * sc)) * 3) % 11 === 0 || (Math.floor(Y2 / sc) % 6 === 0 && Math.floor(X / (3 * sc)) % 3 !== 0))) c = TEAL[Math.min(3, Math.round(1 + glyph * 2))]; return c; }); for (let i = 0; i < S2.length; i++) RS.line(B, S2[i], S2[(i + 1) % S2.length], [255, 120, 40], 0.5); };
    const limb = (a, b2, w0, w1, lit) => { const n = Math.ceil(Math.hypot(b2[0] - a[0], b2[1] - a[1]) * 1.5), dx = b2[0] - a[0], dy = b2[1] - a[1], L2 = Math.hypot(dx, dy) || 1, nx = -dy / L2, ny = dx / L2; for (let i = 0; i <= n; i++) { const q = i / n, w = lerp(w0, w1, q) * sc; for (let o2 = -w; o2 <= w; o2 += 0.5) { const X = a[0] + dx * q + nx * o2, Y2 = a[1] + dy * q + ny * o2; B.put(X, Y2, flesh(X, Y2, lit - Math.abs(o2 / w) * 0.25 + (o2 / w) * -0.15)); } } };
    // ---- the legs: a wide stance, weight shifting; thighs of lava, greaves and knee-plates of basalt
    const hipY = 66 + br * 0.2, leg = (s2) => { const hip = P(s2 * 13 + shift * 0.3, hipY), knee = P(s2 * 20 + shift * 0.2, 34), foot = P(s2 * 23, 2); limb(hip, knee, 9, 7.5, s2 < 0 ? 0.05 : -0.05); limb(knee, foot, 7, 6, s2 < 0 ? 0 : -0.1); plate([[s2 * 13, 30], [s2 * 27, 30], [s2 * 28, 6], [s2 * 18, 4]], -0.05, false); plate([[s2 * 16, 40], [s2 * 25, 40], [s2 * 22, 30], [s2 * 18, 30]], 0.1, false); RS.disc(B, P(s2 * 23, 3), wS(8), wS(3.5), FL, 0, true); };
    leg(-1); leg(1);
    // ---- the kilt: plates of stone hanging from a belt, swinging a little
    for (let k = 0; k < 7; k++) { const q = (k - 3) * 6.5, sw = Math.sin(t * 1.4 + k) * 1.5; plate([[q - 3.5, 66], [q + 3.5, 66], [q + 3 + sw, 40 - (k % 2) * 4], [q - 3 + sw, 40 - (k % 2) * 4]], (k % 2) * 0.08 - 0.1, false); }
    plate([[-20, 70], [20, 70], [19, 64], [-19, 64]], 0.15, true);
    // ---- the torso: broad chest over a lava belly, the band of basalt across the chest burning with glyphs
    RS.poly(B, [P(-17, 66), P(17, 66), P(28, 112 + br), P(-28, 112 + br)], (X, Y2) => { const lx = (X - C) / sc; return flesh(X, Y2, 0.12 - lx * 0.006 + (Math.abs(lx) < 1 ? -0.2 : 0)); });
    plate([[-27, 108 + br], [27, 108 + br], [24, 96 + br], [-24, 96 + br]], 0.05, true);
    // ---- the head: a red face, the brow heavy, teal eyes, teal paint down the cheeks; the feather fan
    const hy = 130 + br, hd = P(0, hy);
    limb(P(0, 110 + br), hd, 6, 5.5, 0.15);
    for (let yy = -10; yy <= 10; yy += 0.4) for (let xx = -8; xx <= 8; xx += 0.4) { const q = (xx / 8) ** 2 + (yy / 10) ** 2; if (q > 1) continue; const X = hd[0] + xx * sc * 1.3, Y2 = hd[1] + yy * sc * 1.3; let c = RS.shade(FL, 0.62 - xx * 0.02 - yy * 0.012 - q * 0.2, X, Y2); if (Math.abs(yy + 2) < 1.2) c = FL[1]; if ((Math.abs(xx) > 3 && Math.abs(xx) < 4.6 && yy > 1 && yy < 7)) c = TEAL[1]; if (yy > 5 && yy < 6.4 && Math.abs(xx) < 3.5) c = FL[0]; B.put(X, Y2, c); }
    for (const s2 of [-1, 1]) { const ex = hd[0] + s2 * 4.6 * sc, ey = hd[1] + 0.6 * sc; for (let k = -2; k <= 2; k += 0.5) { B.put(ex + k * sc, ey, TEAL[3]); B.put(ex + k * sc, ey - 1, TEAL[2]); } }
    // the headband and the fan of feathers (each its own, stirring)
    RS.poly(B, [P(-11, hy + 9), P(11, hy + 9), P(11, hy + 14), P(-11, hy + 14)], (X, Y2) => ((Math.floor(X / (2 * sc)) % 2) ? RS.shade(RED, 0.6, X, Y2) : RS.shade(GOLD, 0.6, X, Y2)));
    for (let k = 0; k < 11; k++) { const a = Math.PI / 2 + (k - 5) * 0.2 + Math.sin(t * 2 + k * 0.9) * 0.03, L2 = 36 - Math.abs(k - 5) * 1.8, r0 = [0 + Math.cos(a) * 8, hy + 13 + Math.sin(a) * 3], tip = [r0[0] + Math.cos(a) * L2, r0[1] + Math.sin(a) * L2]; const S0 = P(r0[0], r0[1]), S1 = P(tip[0], tip[1]), nx = -(S1[1] - S0[1]), ny = S1[0] - S0[0], nl = Math.hypot(nx, ny) || 1; RS.poly(B, [[S0[0] + nx / nl * 1.5 * sc, S0[1] + ny / nl * 1.5 * sc], [S0[0] + (S1[0] - S0[0]) * 0.55 + nx / nl * 3.2 * sc, S0[1] + (S1[1] - S0[1]) * 0.55 + ny / nl * 3.2 * sc], S1, [S0[0] + (S1[0] - S0[0]) * 0.55 - nx / nl * 3.2 * sc, S0[1] + (S1[1] - S0[1]) * 0.55 - ny / nl * 3.2 * sc], [S0[0] - nx / nl * 1.5 * sc, S0[1] - ny / nl * 1.5 * sc]], (X, Y2) => { const q = Math.hypot(X - S0[0], Y2 - S0[1]) / (L2 * sc); return q > 0.85 ? FEA[0] : RS.shade(FEA, 0.85 - q * 0.4 + (k % 2) * 0.08, X, Y2); }); RS.line(B, S0, [S0[0] + (S1[0] - S0[0]) * 0.85, S0[1] + (S1[1] - S0[1]) * 0.85], FEA[1]); }
    // ---- the arms: both hands on the spear (two-bone limbs to where they grip it), spiked pauldrons, glyph bracers
    const a = o.spearA ?? -0.6, ca = Math.cos(a), sa = Math.sin(a), sc0 = [0, 88 + br * 0.5];
    const grip = (k) => [sc0[0] + ca * k, sc0[1] - sa * k];
    for (const s2 of [-1, 1]) {
      const shp = P(s2 * 27, 104 + br), g2 = grip(s2 * 16 * (ca >= 0 ? 1 : -1)), gp = P(g2[0], g2[1]), el = RS.ik2(shp, gp, 24 * sc, 24 * sc, s2 > 0 ? -1 : 1);
      limb(shp, el, 10, 8.5, s2 < 0 ? 0.2 : 0.08); limb(el, gp, 8.5, 7, 0.15);
      const bm = [lerp(el[0], gp[0], 0.45), lerp(el[1], gp[1], 0.45)], dx = gp[0] - el[0], dy = gp[1] - el[1], dl = Math.hypot(dx, dy) || 1, nx = -dy / dl * 7.5 * sc, ny = dx / dl * 7.5 * sc;
      RS.poly(B, [[el[0] + dx * 0.15 + nx, el[1] + dy * 0.15 + ny], [el[0] + dx * 0.75 + nx, el[1] + dy * 0.75 + ny], [el[0] + dx * 0.75 - nx, el[1] + dy * 0.75 - ny], [el[0] + dx * 0.15 - nx, el[1] + dy * 0.15 - ny]], (X, Y2) => (((Math.floor(X / (2 * sc)) + Math.floor(Y2 / (2 * sc))) % 4 === 0) ? TEAL[Math.min(3, Math.round(1 + glyph * 2))] : RS.shade(BS, 0.45, X, Y2))); void bm;
      RS.disc(B, gp, wS(5.5), wS(4.5), FL, 0.1, true);
      plate([[s2 * 18, 104 + br], [s2 * 38, 106 + br], [s2 * 42, 118 + br], [s2 * 36, 126 + br], [s2 * 30, 116 + br], [s2 * 24, 124 + br], [s2 * 20, 114 + br]], s2 < 0 ? 0.12 : -0.05, false);
      for (const [px, py, L2] of [[30, 118, 9], [38, 120, 7]]) RS.poly(B, [P(s2 * (px - 3), py + br), P(s2 * (px + 3), py + br), P(s2 * (px + 1), py + L2 + br)], (X, Y2) => RS.shade(BS, 0.6, X, Y2));
    }
    // ---- the spear: koa, a blade of blue ice at each end, lightning crawling in it
    for (let s = -78; s <= 78; s += 0.5) { const tip = Math.abs(s) > 58, X = C + (sc0[0] + ca * s) * sc, Y2 = base - (sc0[1] - sa * s) * sc; if (tip) continue; const w = 2.4 * sc; for (let o2 = -w; o2 <= w; o2 += 0.5) B.put(X - sa * o2, Y2 - ca * o2, Math.abs(s) % 12 < 1 ? KOA[0] : Math.abs(s) > 54 ? GOLD[1] : KOA[o2 < 0 ? 2 : 1]); }
    for (const end of [1, -1]) { const r0 = [sc0[0] + ca * 58 * end, sc0[1] - sa * 58 * end], tip = [sc0[0] + ca * 84 * end, sc0[1] - sa * 84 * end], nx = -sa, ny = -ca; const S0 = P(r0[0], r0[1]), S1 = P(tip[0], tip[1]), mid = P(r0[0] + (tip[0] - r0[0]) * 0.35 + nx * 6, r0[1] + (tip[1] - r0[1]) * 0.35 + ny * 6), mid2 = P(r0[0] + (tip[0] - r0[0]) * 0.35 - nx * 6, r0[1] + (tip[1] - r0[1]) * 0.35 - ny * 6); RS.poly(B, [S0, mid, S1, mid2], (X, Y2) => { const q = Math.hypot(X - S0[0], Y2 - S0[1]) / (26 * sc); return RS.shade(ICE, 0.45 + q * 0.4 + (H2(Math.floor(X / 3), Math.floor(Y2 / 3), 5) - 0.5) * 0.3, X, Y2); }); RS.line(B, S0, S1, ICE[3]); if (Math.sin(t * 13 + end) > -0.3) { let px = S0[0], py = S0[1]; for (let k = 0; k < 8; k++) { const nx2 = px + (S1[0] - S0[0]) / 8 + (H2(k, (t * 20) | 0, 3 + end) - 0.5) * 6, ny2 = py + (S1[1] - S0[1]) / 8 + (H2(k, (t * 20) | 0, 9 + end) - 0.5) * 6; RS.line(B, [px, py], [nx2, ny2], [255, 255, 255]); px = nx2; py = ny2; } } }
    // ---- smoke: while weak he is mostly smoke (the body dithered away, the seams and eyes left burning)
    if (smoke > 0.05) { const d = B.d; for (let i = 0; i < d.length; i++) { const o2 = d[i]; if (!(o2 >>> 24)) continue; const X = i % W, Y2 = (i / W) | 0, r0 = o2 & 255, g0 = (o2 >> 8) & 255, hot = r0 > 220 || g0 > 180; if (hot) continue; if (PAL.bayer(X, Y2) + 0.5 < smoke * 0.75 + K.noise(X / 9, Y2 / 9 - t * 0.8) * 0.3 - 0.1) { d[i] = (Math.floor(K.noise(X / 6, Y2 / 6 - t) * 3) > 1) ? RS.pk([40, 34, 40]) : 0; } } }
    ctx.save(); ctx.globalAlpha = al; B.draw(ctx, x, y - Hh / 2 + 10); ctx.restore();
    if (smoke > 0.2 && Math.random() < 0.6) Combat.addPart({ kind: "puff", pal: "smoke", x: x + (Math.random() - 0.5) * 50 * sc + (o.wx || 0), y: y - Math.random() * 120 * sc, vx: 0, vy: -20, g: -10, drag: 1.5, life: 1.4, size: 3, grow: 6, a: 0.35 * smoke });
    if (o.g) { E.lib.glow(o.g, x, y - 90 * sc, 100 * sc, "255,120,40", 0.3 + form * 0.25); E.lib.glow(o.g, x, y - 128 * sc, 14 * sc, "120,240,240", 0.6); for (const end of [1, -1]) E.lib.glow(o.g, x + ca * 72 * end * sc, y - (88 - sa * 72 * end) * sc, 26 * sc, "150,210,255", 0.5); }
  };

  // ================================================================== MĀUI
  const SK = [[30, 16, 10], [56, 32, 20], [86, 52, 32], [118, 76, 48], [150, 104, 70], [180, 136, 98]];
  const HAIR = [[6, 4, 4], [16, 10, 8], [30, 20, 16], [46, 32, 26]];
  const BONE = [[96, 86, 70], [150, 138, 116], [204, 194, 170], [240, 234, 216]];
  const KAPA = [[80, 10, 8], [140, 24, 16], [196, 46, 28]];
  const CAPE = [[90, 10, 10], [150, 26, 16], [210, 60, 30]], YEL = [[200, 150, 30], [246, 206, 70]];
  const INK = [14, 10, 12], MTEAL = [90, 232, 255];
  const mauiHold = {};
  Gods.drawMaui = function (ctx, x, y, t, o) {
    o = o || {}; const glow = o.glow || 0, f = o.face || 1, sc = (o.scale || 1) * 1.25, pose = o.pose || "idle", gp = o.gp || 0, k = o.k || 0, al = o.alpha ?? 1, spin = o.spin || 0;
    const W = Math.ceil(170 * sc), Hh = Math.ceil(150 * sc), B = RS.buf(mauiHold, "m" + Math.round(sc * 20), W, Hh); B.clear(); B.fl = false;
    const C = B.C, base = Hh - 10, mv = pose === "walk" ? 1 : 0, bounce = pose === "idle" ? Math.abs(Math.sin(t * 3.4)) * 1.6 : mv ? Math.abs(Math.sin(gp * TAU)) * 2 : 0, br = Math.sin(t * 2) * 0.6;
    const P = (lx, ly) => [C + lx * f * sc, base - (ly + bounce) * sc], wS = (w) => w * sc;
    const tat = [Math.round(INK[0] + (MTEAL[0] - INK[0]) * glow), Math.round(INK[1] + (MTEAL[1] - INK[1]) * glow), Math.round(INK[2] + (MTEAL[2] - INK[2]) * glow)];
    const hipH = 30, shH = 58 + br, chant = pose === "chant";
    // muscled limb with the kākau in bands (shark's teeth: a row of triangles), lit from the top-left
    const limb = (a, b2, w0, w1, lit, bands, sleeve) => { RS.seg(B, a, b2, wS(w0), wS(w1), SK, lit); if (!bands) return; const dx = b2[0] - a[0], dy = b2[1] - a[1], L2 = Math.hypot(dx, dy) || 1, nx = -dy / L2, ny = dx / L2; for (const q0 of sleeve ? [0.15, 0.3, 0.45, 0.6, 0.75, 0.88] : [0.3, 0.7]) { const w = lerp(w0, w1, q0) * sc * 0.9; for (let o2 = -w; o2 <= w; o2 += 0.5) { const tri = Math.abs(((o2 / sc * 0.8) % 2 + 2) % 2 - 1); for (let h2 = 0; h2 < 2.2 * sc * (1 - tri); h2 += 0.5) B.put(a[0] + dx * q0 + nx * o2 + dx / L2 * h2, a[1] + dy * q0 + ny * o2 + dy / L2 * h2, tat); } } };
    // ---- the legs: planted wide, bouncing on the toes; bands round the calves
    const leg = (near, ph) => { const [sx, lift] = RS.stepFoot(ph, 7, 5); const foot = P((near ? 6 : -6) + sx * mv, lift * mv), root = P(near ? 4 : -5, hipH), knee = RS.ik2(root, foot, 16 * sc, 15 * sc, -f); const lit = near ? 0.08 : -0.22; limb(root, knee, 6.5, 5, lit, true); limb(knee, foot, 5, 3.6, lit, true); RS.disc(B, [foot[0] + f * 2 * sc, foot[1]], wS(4), wS(2), SK, lit, true); };
    leg(false, gp + 0.5);
    // ---- the far arm: raised in the chant, or balancing
    { const r0 = P(-10, shH - 2), hand = chant ? P(-16, shH + 22) : P(-12 + Math.sin(t * 3) * 2, shH - 22), el = RS.ik2(r0, hand, 14 * sc, 14 * sc, chant ? f : -f); limb(r0, el, 5.5, 4.6, -0.25, true); limb(el, hand, 4.6, 3.6, -0.25, true); RS.disc(B, hand, wS(3.4), wS(3), SK, -0.2, true); }
    leg(true, gp);
    // ---- the body: a broad V, the chest and belly modelled (pecs, the line of the abdomen), the kākau across the
    // chest; the malo of red kapa with its patterned edge
    RS.poly(B, [P(-10, hipH + 2), P(-16, shH + 3), P(16, shH + 4), P(10, hipH + 2)], (px, py) => { const lx = (px - C) / sc * f, ly = (base - py) / sc - bounce; let l = 0.55 - lx * 0.02 + (ly - hipH) * 0.004; if (Math.abs(ly - (shH - 9)) < 0.8 && Math.abs(lx) < 12) l -= 0.25; if (Math.abs(lx - 1) < 0.6 && ly < shH - 10 && ly > hipH + 4) l -= 0.18; if ((ly > hipH + 6 && ly < shH - 12) && Math.abs(((ly - hipH) % 5) - 2.5) < 0.4 && Math.abs(lx) < 5) l -= 0.12; let c = RS.shade(SK, l, px, py); if (ly > shH - 7 && ly < shH - 3 && lx < 2 && Math.abs(((lx * 1.3) % 2 + 2) % 2 - 1) * 4 > (ly - (shH - 7))) c = tat; if (lx > 2 && lx < 12 && ly > shH - 16 && ly < shH - 2 && (Math.floor(lx) + Math.floor(ly / 2)) % 4 === 0) c = tat; return c; });
    RS.poly(B, [P(-11, hipH + 5), P(11, hipH + 5), P(9, hipH - 8), P(2, hipH - 18 + Math.sin(t * 3) * 1.5), P(-7, hipH - 9)], (px, py) => { const v = (base - py) / sc - bounce; return v > hipH + 2 ? (Math.floor((px - C) / (2 * sc)) % 2 ? YEL[1] : KAPA[0]) : RS.shade(KAPA, 0.6 - (px - C) * f * 0.01, px, py); });
    // ---- the cape: red feathers with yellow bands, from the shoulders down the back, streaming behind him
    const flow = Math.sin(t * 2.4) * 2.5 + (mv ? -4 : 0) - spin * 6;
    RS.poly(B, [P(-14, shH + 4), P(4, shH + 5), P(-6 + flow * 0.5, shH - 22), P(-22 + flow, shH - 18), P(-18 + flow * 0.7, shH - 6)], (px, py) => { const v = (base - py) / sc - bounce; return ((shH + 3 - v) % 7) < 1.6 ? RS.shade(YEL, 0.7, px, py) : RS.shade(CAPE, 0.55 + Math.sin(px * 0.8) * 0.1, px, py); });
    // ---- the head: square jaw, broad nose, the grin, eyes alight when he works; the mane
    const hd = P(4, shH + 12);
    RS.disc(B, hd, wS(7), wS(8), SK, 0.12, true);
    RS.poly(B, [[hd[0] - f * 3 * sc, hd[1] + 3 * sc], [hd[0] + f * 7 * sc, hd[1] + 2 * sc], [hd[0] + f * 6 * sc, hd[1] + 8 * sc], [hd[0] - f * 2 * sc, hd[1] + 8 * sc]], (px, py) => RS.shade(SK, 0.45, px, py));
    const eyeC = glow > 0.3 ? [180, 250, 255] : [250, 246, 236]; B.put(hd[0] + f * 2.5 * sc, hd[1] - 1 * sc, eyeC); B.put(hd[0] + f * 5 * sc, hd[1] - 1 * sc, eyeC); B.put(hd[0] + f * 2.5 * sc + f, hd[1] - 1 * sc, INK);
    for (let q = 0; q < 5; q++) B.put(hd[0] + f * (1 + q) * sc, hd[1] - 3.2 * sc, INK);                                  // the brow
    for (let q = 0; q < 5; q++) B.put(hd[0] + f * (1.5 + q) * sc, hd[1] + 4 * sc - (q === 0 || q === 4 ? 0.8 : 0) * sc, q % 2 ? [240, 230, 214] : [60, 20, 16]);   // the grin
    for (let q = 0; q < 4; q++) B.put(hd[0] - f * 2 * sc, hd[1] + (q - 1) * 1.6 * sc, tat);                             // kākau at the temple
    // the mane: thick locks from the crown, bound in a knot, the rest spilling loose and streaming (simulated)
    RS.disc(B, [hd[0] - f * 2 * sc, hd[1] - 9 * sc], wS(5), wS(3.6), HAIR, 0.2, true);
    for (let a = 0; a < TAU; a += 0.25) for (let r = 0; r < 7.5; r += 1) { if (Math.sin(a) > 0.05) continue; B.put(hd[0] + Math.cos(a) * r * sc - f * 1.2 * sc, hd[1] - 2.5 * sc + Math.sin(a) * r * sc, HAIR[1]); }
    const ox0 = x - C, oy0 = y - base, roots = [-4, -2, 0, 2].map((q) => [hd[0] - f * (3 + q * 0.6) * sc + ox0, hd[1] + (-6 + q) * sc + oy0]);
    mauiHold.hair = RS.strands(mauiHold.hair || [], roots, 9, 3.4 * sc, 1 / 60, { g: 180, drag: 3.2, wind: -f * 90 - (mv ? f * 200 : 0) - spin * f * 300 + Math.sin(t * 1.7) * 40 });
    mauiHold.hair.forEach((S2, k2) => { for (let i = 0; i + 1 < S2.length; i++) RS.seg(B, [S2[i].x - ox0, S2[i].y - oy0], [S2[i + 1].x - ox0, S2[i + 1].y - oy0], wS(Math.max(0.6, 2.2 - i * 0.18)), wS(Math.max(0.5, 2 - i * 0.18)), HAIR, 0.25 - k2 * 0.05); });
    // the niho palaoa on its cord of braided hair
    const nk = P(4, shH + 1); for (let q = -5; q <= 5; q++) B.put(nk[0] + q * sc, nk[1] + Math.abs(q) * 0.35 * sc, HAIR[2]); RS.poly(B, [[nk[0] - 2 * sc, nk[1] + 2 * sc], [nk[0] + 2 * sc, nk[1] + 2 * sc], [nk[0] + f * 3 * sc, nk[1] + 6 * sc], [nk[0] - f * 0.5 * sc, nk[1] + 5 * sc]], (px, py) => RS.shade(BONE, 0.75, px, py));
    // ---- the near arm (the whole sleeve of kākau) and Manaiakalani
    const r0 = P(12, shH - 1); let hand;
    if (spin > 0) { const a = t * 18; hand = P(10 + Math.cos(a) * 6, shH + 16 + Math.sin(a) * 2); }
    else if (pose === "windHook") hand = P(-8 - k * 8, shH + 16);
    else if (pose === "throw") hand = P(24, shH - 4);
    else if (chant) hand = P(18, shH + 24);
    else hand = P(16, shH - 8 + Math.sin(t * 3.4) * 1.5);
    const el = RS.ik2(r0, hand, 14 * sc, 14 * sc, pose === "windHook" ? -f : f);
    limb(r0, el, 6, 5.2, 0.15, true, true); limb(el, hand, 5.2, 4.2, 0.1, true, true);
    RS.disc(B, hand, wS(3.6), wS(3.2), SK, 0.12, true);
    if (pose !== "throw") {
      // the hook: a long shank of carved bone, the great curve and its barb, lashings of sennit; the carving glows
      const up = spin > 0 ? t * 18 : pose === "windHook" ? -2.6 : chant ? -1.6 : -1.15 + Math.sin(t * 1.7) * 0.15, ca = Math.cos(up) * f, sa = Math.sin(up), L = 34 * sc, top = [hand[0] + ca * L, hand[1] + sa * L];
      RS.seg(B, [hand[0] - ca * 6 * sc, hand[1] - sa * 6 * sc], top, wS(2.6), wS(3.2), BONE, 0.3);
      const nx = -sa * f, ny = ca * f, R = 12 * sc, cx = top[0] + nx * R * f, cy = top[1] + ny * R * f; let prev = null;
      for (let a = 0; a <= Math.PI * 1.2; a += 0.12) { const ang = Math.atan2(top[1] - cy, top[0] - cx) + a * f, px = cx + Math.cos(ang) * R, py = cy + Math.sin(ang) * R, w = wS(3.2 - a * 1.2); if (prev) RS.seg(B, prev, [px, py], Math.max(1, w), Math.max(0.8, w - 0.2), BONE, 0.25); prev = [px, py]; }
      if (prev) { const ang = Math.atan2(prev[1] - cy, prev[0] - cx) + 0.4 * f; RS.seg(B, prev, [prev[0] + Math.cos(ang) * 6 * sc, prev[1] + Math.sin(ang) * 6 * sc], wS(1.2), wS(0.3), BONE, 0.4); }
      for (let q = 0; q < 6; q++) { const p0 = [hand[0] + ca * (8 + q * 1.2) * sc, hand[1] + sa * (8 + q * 1.2) * sc]; B.put(p0[0], p0[1], [150, 110, 60]); }
      for (let q = 0; q < 7; q++) { const p0 = [hand[0] + ca * (14 + q * 2.6) * sc, hand[1] + sa * (14 + q * 2.6) * sc]; B.put(p0[0], p0[1], glow > 0.2 || q % 2 ? [Math.round(60 + 30 * glow), Math.round(140 + 92 * glow), Math.round(160 + 95 * glow)] : BONE[1]); }
      if (glow > 0.2) for (let q = 0; q < 8; q++) B.blend(top[0] + (Math.random() - 0.5) * 14 * sc, top[1] + (Math.random() - 0.5) * 14 * sc, MTEAL, 0.6);
    }
    ctx.save(); ctx.globalAlpha = al; B.draw(ctx, x, y - Hh / 2 + 10); ctx.restore();
    if (o.g && glow > 0.1) E.lib.glow(o.g, x, y - 40 * sc, 50 * sc, "90,232,255", 0.45 * glow);
  };

  // ================================================================== Māui's fight, extended
  const AI = E.AI, L0 = E.lib, VX = window.VFX, { rnd, angDiff, tryMove, telegraph } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k), keyOf = (q) => (q.isRemote ? "r" + q.slot : "l"), me = () => window.__G && __G.player;
  const dm0 = AI.demigod;
  AI.demigod = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x), f2 = e.form >= 2;
    e.spinV = Math.max(0, (e.spinV || 0) - dt * 2);
    // HOOK SPIN: the hook whirled overhead (a ring round him), then he comes spinning across along a line
    if (st === "spinW") { e.spinV = 1; e.glow = 1; e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 3); if (u > 0.6) { e.state = "spin"; e.st = 0; e.hitSet = {}; e.sx0 = e.x; e.sy0 = e.y; sfx(api, "spearSweep"); } return; }
    if (st === "spin") {
      e.spinV = 1; const sp = f2 ? 340 : 280, moved = tryMove(e, Math.cos(e.aim) * sp * dt, Math.sin(e.aim) * sp * dt);
      for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; if (Math.hypot(q.x - e.x, q.y - e.y) < 34 * (e.sc || 1) && q._api.hurt(2, e.x, e.y, "hook")) e.hitSet[k] = 1; }
      if (Math.random() < 0.6) Combat.addPart({ kind: "puff", pal: "dust", x: e.x + rnd(-10, 10), y: e.y, vx: rnd(-20, 20), vy: -8, g: 0, drag: 2, life: 0.5, size: 2, grow: 3, a: 0.4 });
      if (!moved || u > (f2 ? 0.9 : 0.7)) { e.state = "stride"; e.st = 0; e.cd = rnd(0.8, 1.3); e.again = (e.again || 0) + 1; if (f2 && e.again < 2) { e.state = "spinW"; e.st = 0.3; e.aim = toP; } else e.again = 0; }
      return;
    }
    // MIRAGES (grown): two false Māui beside him; all three throw the hook
    if (st === "mirageW") { e.glow = 1; if (u > 0.5) { e.state = "hookW"; e.st = 0.2; e.aim = toP; for (const s2 of [-1, 1]) { const a = toP + Math.PI / 2 * s2, mx = e.x + Math.cos(a) * 80, my = e.y + Math.sin(a) * 60; L.fx.push({ kind: "mauimirage", x: mx, y: my, t: 0, dur: 1.6, aim: Math.atan2(P.y - my, P.x - mx), sc: e.sc, face: Math.cos(toP) >= 0 ? 1 : -1 }); } sfx(api, "chant"); } return; }
    // BLINK: swing at him close and he isn't there
    if ((st === "stride") && Combat.busy && d < 46 && !e.blinkT && P === me()) { e.blinkT = 2.2; const a = toP + Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1); for (let k = 0; k < 10; k++) Combat.addPart({ x: e.x, y: e.y - 30, vx: rnd(-60, 60), vy: rnd(-60, 10), g: 80, life: 0.6, col: k % 2 ? "#c81a1a" : "#f2c63a", size: 1, kind: "debris" }); for (let k = 0; k < 10; k++) tryMove(e, Math.cos(a) * 9, Math.sin(a) * 9); sfx(api, "whoosh"); }
    e.blinkT = Math.max(0, (e.blinkT || 0) - dt); if (e.blinkT <= 0) e.blinkT = 0;
    if (st === "stride" && e.cd <= 0 && Math.random() < 0.45) { e.st = 0; e.hitSet = {}; e.aim = toP; if (f2 && Math.random() < 0.45) { e.state = "mirageW"; } else { e.state = "spinW"; sfx(api, "whoosh"); } e.glow = 1; return; }
    dm0.call(this, e, dt, t, P, L, api, d);
    // the bounce of him: even striding he darts side to side
    if (e.state === "stride") { e.dart = (e.dart || 0) - dt; if (e.dart <= 0) { e.dart = rnd(0.6, 1.2); e.dartA = toP + Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1); e.dartV = 0.18; } if (e.dartV > 0) { e.dartV -= dt; tryMove(e, Math.cos(e.dartA) * 220 * dt, Math.sin(e.dartA) * 220 * dt); e.moving = true; e.gait = (e.gait || 0) + dt * 10; } }
  };
  // a false Māui: there a moment, throws the hook at you along a line, then bursts into feathers
  E.FX.mauimirage = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.55 || r.t > 0.85) return; const R = 230 * Math.min(1, (r.t - 0.55) / 0.2), dx = q.x - r.x, dy = q.y - r.y, along = dx * Math.cos(r.aim) + dy * Math.sin(r.aim), across = -dx * Math.sin(r.aim) + dy * Math.cos(r.aim); if (along > 0 && along < R && Math.abs(across) < 12 && q._api.hurt(1, r.x, r.y, "hook")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t, g) {
      const u = r.t / r.dur, X = r.x - ox, Y = r.y - oy;
      if (u > 0.85) { if (!r.burst) { r.burst = 1; for (let k = 0; k < 20; k++) Combat.addPart({ x: r.x, y: r.y - 30, vx: rnd(-80, 80), vy: rnd(-80, 10), g: 60, life: 0.8, col: k % 2 ? "#c81a1a" : "#f2c63a", size: 1, kind: "debris" }); } return; }
      Gods.drawMaui(ctx, X, Y, t, { glow: 1, face: r.face, scale: r.sc || 1, pose: r.t < 0.55 ? "windHook" : "throw", k: Math.min(1, r.t / 0.55), alpha: 0.55 + Math.sin(t * 20) * 0.1 });
      if (r.t < 0.55) { ctx.globalAlpha = 0.3 + r.t; for (let s = 0; s < 230; s += 6) { ctx.fillStyle = "#5ae8ff"; ctx.fillRect(Math.round(X + Math.cos(r.aim) * s), Math.round(Y - 10 + Math.sin(r.aim) * s), 2, 1); } ctx.globalAlpha = 1; }
      else { const R = 230 * Math.min(1, (r.t - 0.55) / 0.2), hx = X + Math.cos(r.aim) * R, hy = Y - 20 + Math.sin(r.aim) * R; ctx.strokeStyle = "#d8c8a0"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(Math.round(X + r.face * 12), Math.round(Y - 50)); ctx.lineTo(Math.round(hx), Math.round(hy)); ctx.stroke(); ctx.strokeStyle = "#e8e0c8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(Math.round(hx), Math.round(hy), 6, 0, Math.PI * 1.3); ctx.stroke(); }
    },
  };
  const dd0 = E.DRAW.demigod;
  E.DRAW.demigod = (e, ctx, ox, oy, t, g, introY, fl) => {
    if (e.hawk > 0.5) return dd0(e, ctx, ox, oy, t, g, introY, fl);
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 0, spin = e.spinV || 0;
    ctx.fillStyle = "rgba(6,4,10,0.4)"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), 16 * e.sc, 4 * e.sc, 0, 0, TAU); ctx.fill();
    if (e.state === "spinW" || e.state === "spin") { const R = 40 * (e.sc || 1); for (let k = 0; k < 36; k++) { const a = k / 36 * TAU + t * 8; if (k % 3 === 2) continue; ctx.fillStyle = `rgba(90,232,255,${e.state === "spin" ? 0.8 : 0.3 + e.st})`; ctx.fillRect(Math.round(x + Math.cos(a) * R), Math.round(y + Math.sin(a) * R * 0.5), 2, 1); } if (e.state === "spinW") { ctx.globalAlpha = 0.3 + e.st * 0.6; for (let s = 30; s < 220; s += 5) { ctx.fillStyle = "#5ae8ff"; ctx.fillRect(Math.round(x + Math.cos(e.aim) * s), Math.round(y + Math.sin(e.aim) * s), 2, 1); } ctx.globalAlpha = 1; } }
    const pose = e.state === "hookW" || e.state === "mirageW" ? "windHook" : e.state === "hook" ? "throw" : /snareW|sunW|grow|fishW/.test(e.state) ? "chant" : e.moving ? "walk" : "idle";
    Gods.drawMaui(ctx, x, y - z, t, { glow: e.glow, face: e.face, scale: e.sc, g, alpha: fl ? 0.6 : 1, pose, gp: (e.gait || 0) / TAU, k: e.state === "hookW" ? Math.min(1, e.st / 0.55) : 0, spin });
    if (e.state === "hook" && e.hx !== undefined) { const hx = e.hx - ox, hy = e.hy - oy; ctx.strokeStyle = "#d8c8a0"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(Math.round(x + e.face * 14 * e.sc), Math.round(y - 60 * e.sc)); ctx.lineTo(Math.round(hx), Math.round(hy)); ctx.stroke(); ctx.strokeStyle = "#e8e0c8"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(Math.round(hx), Math.round(hy), 8, 0, Math.PI * 1.3); ctx.stroke(); }
    if (["hookW", "snareW", "fishW", "sunW", "toHawk", "spinW", "mirageW"].includes(e.state)) telegraph(ctx, x, y - 110 * e.sc, t);
  };
})();
