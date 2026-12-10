// THE ORRERY TITAN, redrawn (2026-12-10) to docs/ART_BIBLE.md, after the user's concept
// (assets/Orrery_Titan_Concept.png). The user likes his shape, so the skeleton and the stance stay (the stalking
// digitigrade walk, the claws hanging low, the crested helm); what was wrong was how he was drawn: limbs of single
// width, a flat ribbon of a torso, worlds as flat circles, purple fog, dotted rings and dotted lines.
// Replaces E.DRAW.orrery and his ground effects (js/starfoes.js); his AI is unchanged.
//
//   TRUTH. An armoured insectoid giant fallen with the sky. Built like an arthropod in plate: every part a hard
//     shell (chitin) over muscle, the plates overlapping at the joints. The shell is blue-slate, weathered with
//     rust-orange mottling, scored with seams in which veins of cyan and magenta glow and pulse toward the star
//     in his chest. Massive forearms armoured like greaves, each ending in three great curved claws; domed shoulder
//     plates; a narrow segmented waist; heavy thighs over backward-bent shins; a domed helm with a diamond of cyan
//     light for a face and mandibles under it. The worlds he works are real little planets: lit spheres with a
//     terminator, an atmosphere's rim, rings and bands.
//   LIGHT. His own: the star (magenta-white) in the chest under-lights his jaw and arms; the cyan face and veins.
//     The night above (cool, from the top-left) puts a pale rim on the tops of his plates.
//   CHARACTER. A machine of the sky that hunts like an animal: slow, stooped, then all claws at once.
(function () {
  const E = window.Enemies, TAU = Math.PI * 2, L0 = E.lib, H2 = K.hash2, RG = E.RIG, VX = window.VFX, F = window.Folk;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  const BL = (x, y) => PAL.bayer(x | 0, y | 0);
  const R = (Ramp, l, x, y, sp) => Ramp[clamp(Math.round(l * (Ramp.length - 1) + BL(x, y) * (sp === undefined ? 0.8 : sp)), 0, Ramp.length - 1)];
  const TI = [[8, 10, 20], [20, 24, 40], [36, 42, 66], [56, 64, 94], [82, 92, 124], [114, 124, 154], [156, 166, 194]];
  const RU = [[60, 34, 22], [104, 62, 36], [150, 96, 56], [190, 134, 82], [222, 172, 116]];
  const CLAW = [[30, 24, 46], [62, 50, 92], [104, 88, 140], [150, 134, 188], [200, 190, 230], [240, 236, 255]];
  const CY = [[20, 90, 130], [50, 190, 230], [140, 240, 255], [230, 255, 255]], MG = [[110, 20, 110], [200, 50, 190], [250, 130, 240], [255, 220, 255]];
  const STAR = ["#0a0618", "#24124a", "#4a2c96", "#8a6ae0", "#c8b8ff", "#ffffff"];

  // the shell: blue-slate plates (Voronoi in the part's own coordinates), rust mottling, dark seams with a glowing
  // vein running in some of them (cyan or magenta, pulsing)
  function shell(tx, ty, l, X, Y, t, veinCol) {
    const [f1, f2, id] = RG.cell(tx * 0.85, ty, 11), seam = f2 - f1;
    if (seam < 0.75) { const v = H2(id, 9, 9); if (veinCol !== false && v < 0.16) { const p = 0.5 + 0.5 * Math.sin(t * 3 - (tx + ty) * 0.08), C2 = v < 0.25 ? CY : MG; return C2[clamp(Math.round(1 + p * 1.6 - (seam > 0.5 ? 1 : 0)), 0, 3)]; } return TI[l > 0.6 ? 1 : 0]; }
    const tilt = (H2(id, 4, 4) - 0.5) * 0.3, rim = seam < 1.5 ? 0.14 : 0, ll = (l - 0.5) * 1.35 + 0.56 + tilt + rim - f1 * 0.03;
    const rust = K.noise(tx * 0.07 + 31, ty * 0.07 + 7) + (H2(id, 6, 6) - 0.5) * 0.3;
    if (rust > 0.72) return R(RU, ll - 0.05 + (rust - 0.66) * 0.8, X, Y, 0.7);
    return R(TI, ll, X, Y, 0.7);
  }
  // a planet: a sphere lit from the top-left, the terminator dithered, a bright atmosphere rim on the lit edge,
  // its own surface (bands, land, rings)
  function planet(ctx, cx, cy, r, C, t, o) {
    o = o || {}; const put = (x, y, c) => { ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
    const ring = (front) => { if (!o.ringed) return; for (let a = 0; a < TAU; a += 0.03) { const s = Math.sin(a); if ((s > 0) !== front) continue; for (const k of [1.55, 1.75, 1.95]) { const x = cx + Math.cos(a) * r * k, y = cy + s * r * k * 0.32; put(x, y, k === 1.75 ? C[3] : C[2]); } } };
    ring(false);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const q = (x * x + y * y) / (r * r); if (q > 1) continue;
      const nz = Math.sqrt(1 - q), l = (-x * 0.62 - y * 0.62) / r * 0.75 + nz * 0.45;
      let i = clamp(Math.round(l * 2.2 + 1.1 + BL(x + cx, y + cy) * 0.7), 0, 3);
      if (o.bands && Math.sin((y + Math.sin(x * 0.5 + t * 0.6) * 0.8) * 1.4) > 0.55 && i > 0) i--;
      if (o.land && K.noise((x + o.seed + t * 2) / 3, y / 3) > 0.6) { put(cx + x, cy + y, i >= 2 ? [70, 150, 70] : [36, 90, 44]); continue; }
      if (q > 0.78 && l > 0.1) { put(cx + x, cy + y, C[3]); continue; }          // the atmosphere's rim on the lit side
      put(cx + x, cy + y, C[i]);
    }
    ring(true);
  }
  E.ORR_PLANET = planet;

  // ---- the figure, into a buffer (local: x toward his facing, y up)
  function body(B, e, t, dt) {
    const f = e.face || 1, C = B.C, base = B.H - 14, st = e.state || "", mv = e.moving ? 1 : 0, gp = e.gp || 0, p2 = e.phase >= 2;
    const X = (lx) => C + lx * f, Y = (ly) => base - ly, P = (lx, ly) => [X(lx), Y(ly)];
    const br = Math.sin(t * 1.6), up = /align|beam|starfall|nova/.test(st) ? 1 : (e.up || 0), arm = e.arm || 0, crouch = e.crouch || 0;
    // springs on the hands so every pose eases (strikes fast)
    const hipH = 48 - crouch * 14 + Math.abs(Math.sin(gp * TAU)) * 2 * mv, shH = 94 - crouch * 16 + br, lean = st === "claw" ? 6 : st === "slam" ? 8 : up > 0.5 ? -3 : 3;
    const shX = lean, hipX = lean * 0.3;
    const handT = (near) => {
      if (st === "claw" || st === "clawW") return near ? [34 + arm * 18, shH - 28 + arm * 8] : [-12, shH - 46];
      if (st === "slamW" || st === "slam" || st === "leap") return [(near ? 16 : 4) + (st === "slam" ? 22 : 0), st === "slam" ? 8 : shH + 30 * (e.up || 1)];
      if (up > 0.5) return [near ? 32 : -26, shH + 22 + Math.sin(t * 2 + (near ? 1 : -1)) * 4];
      return [(near ? 30 : -26) + Math.sin(gp * TAU + (near ? 0 : Math.PI)) * 6 * mv, shH - 50 + Math.sin(t * 1.6 + (near ? 0 : 1)) * 1.5];
    };
    const HS = e._oh || (e._oh = { n: handT(true), f: handT(false) }), fast = st === "claw" || st === "slam", k = 1 - Math.exp(-dt * (fast ? 30 : 8));
    for (const [key, near] of [["n", true], ["f", false]]) { const tg = handT(near); HS[key][0] += (tg[0] - HS[key][0]) * k; HS[key][1] += (tg[1] - HS[key][1]) * k; }
    // ---- a leg: hip -> knee (forward) -> ankle (high, back) -> a clawed foot; thick plates, the knee capped
    const leg = (near, ph) => {
      const [sx, lift] = RS.stepFoot(ph, 9, 6), lit = near ? 0.08 : -0.2;
      const foot = P((near ? 8 : -8) + sx * mv, lift * mv), ankle = [foot[0] - f * 6, foot[1] - 15], hip = P(hipX + (near ? 7 : -7), hipH);
      const knee = RG.ik(hip, ankle, 24, 21, [hip[0] + f * 16, hip[1] + 10]);
      RG.segT(B, hip, knee, 9.5, 7.5, (x, y, u, a, q, l) => shell(a + (near ? 300 : 0), q * 1.6, l + lit, x, y, t));
      RG.segT(B, knee, ankle, 7, 4.8, (x, y, u, a, q, l) => shell(a + 500 + (near ? 300 : 0), q * 1.6, l + lit - 0.04, x, y, t));
      RS.disc(B, [knee[0] + f * 2, knee[1]], 6, 5, TI, 0.12 + lit, true);
      for (const s2 of [0, 1]) { const sp = [knee[0] + f * (3 + s2 * 2), knee[1] - 3 - s2 * 4]; RS.seg(B, sp, [sp[0] + f * 6, sp[1] - 6 + s2 * 3], 1.8, 0.3, TI, 0.2 + lit, { rim: false }); }
      RG.segT(B, ankle, foot, 4.2, 3.4, (x, y, u, a, q, l) => shell(a + 800, q * 2, l + lit, x, y, t, false));
      for (let c = -1; c <= 1; c++) { const a0 = (f > 0 ? 0 : Math.PI) + c * 0.45; let px = foot[0], py = foot[1], a = a0; const pts = [[px, py]]; for (let j = 0; j < 4; j++) { a += 0.2 * f; px += Math.cos(a) * 2.6; py += Math.sin(a) * 0.9 + 0.3; pts.push([px, py]); } for (let j = 0; j + 1 < pts.length; j++) RS.seg(B, pts[j], pts[j + 1], 1.8 - j * 0.35, 1.5 - j * 0.35, CLAW, 0.15 + lit, { rim: false }); }
    };
    // ---- an arm: a shoulder, a heavy upper arm, the huge armoured forearm with spines, three great curved claws
    const armDraw = (near) => {
      const lit = near ? 0.1 : -0.22, root = P(shX + (near ? 19 : -16), shH - 3), hand = P(HS[near ? "n" : "f"][0] + shX * 0.5, HS[near ? "n" : "f"][1]);
      const el = RG.ik(root, hand, 27, 27, [root[0] + f * (near ? 8 : -10), root[1] + 20]);
      RG.segT(B, root, el, 7.5, 6.5, (x, y, u, a, q, l) => shell(a + (near ? 1100 : 1300), q * 1.6, l + lit, x, y, t));
      RG.segT(B, el, hand, 9.5, 7, (x, y, u, a, q, l) => shell(a + (near ? 1500 : 1700), q * 1.5, l + lit + 0.04, x, y, t));
      const dx = hand[0] - el[0], dy = hand[1] - el[1], dl = Math.hypot(dx, dy) || 1, nx = -dy / dl, ny = dx / dl, out = (nx * f < 0 ? 1 : -1);
      for (let s2 = 0; s2 < 3; s2++) { const fr = 0.2 + s2 * 0.26, px = el[0] + dx * fr + nx * 8 * out, py = el[1] + dy * fr + ny * 8 * out; RS.seg(B, [px, py], [px + nx * 7 * out - dx / dl * 4, py + ny * 7 * out - dy / dl * 4], 2.2, 0.3, TI, 0.18 + lit, { rim: false }); }
      // the claws: three long blades curling forward from the knuckles, lit edges
      const da = Math.atan2(dy, dx);
      for (let c = -1; c <= 1; c++) { let px = hand[0] + nx * c * 3, py = hand[1] + ny * c * 3, a = da + c * 0.32; const pts = [[px, py]]; for (let j = 0; j < 8; j++) { a += 0.15 * f * (near ? 1 : -1) * (c === 0 ? 1.1 : 0.85); px += Math.cos(a) * 2.6; py += Math.sin(a) * 2.6; pts.push([px, py]); }
        for (let j = 0; j + 1 < pts.length; j++) RS.seg(B, pts[j], pts[j + 1], Math.max(0.4, 2.6 - j * 0.3), Math.max(0.3, 2.4 - j * 0.3), CLAW, 0.12 + lit + (c === -1 ? 0.1 : 0), { rim: j < 5 }); }
      RS.disc(B, hand, 5.2, 4.6, TI, 0.08 + lit, true);
    };
    leg(false, gp + 0.5); armDraw(false);
    // ---- the pelvis, the segmented waist, the chest
    RS.poly(B, [P(hipX - 12, hipH + 6), P(hipX + 13, hipH + 6), P(hipX + 10, hipH - 7), P(hipX + 2, hipH - 11), P(hipX - 9, hipH - 7)], (x, y) => shell(x - C + 2000, y - base, 0.5 - (x - X(hipX)) * f * 0.012, x, y, t));
    for (let s2 = 0; s2 < 5; s2++) { const ly = hipH + 7 + s2 * 5, lx = hipX + (shX - hipX) * (s2 / 5), w = 7 + s2 * 0.8; RG.segT(B, P(lx - w, ly), P(lx + w, ly + 0.6), 3, 3, (x, y, u, a, q, l) => shell(a + s2 * 40 + 2400, q * 2, 0.45 + (u < 0 ? 0.08 : -0.08) - Math.abs(a - w) * 0.012, x, y, t, false)); B.put(X(lx), Y(ly), MG[clamp(Math.round(1 + Math.sin(t * 3 - s2) * 1.2), 0, 3)]); }
    const cx0 = X(shX), cy0 = Y(shH - 12);
    RS.poly(B, [P(shX - 18, shH + 4), P(shX - 6, shH + 9), P(shX + 8, shH + 9), P(shX + 21, shH + 5), P(shX + 17, shH - 14), P(shX + 9, shH - 30), P(shX - 7, shH - 30), P(shX - 15, shH - 14)], (x, y) => {
      const lx = (x - cx0) * f, ly = cy0 - y; let l = 0.55 - (x - cx0) * 0.014 + ly * 0.012;
      if (Math.abs(lx - 1) < 1 && ly < 12) return TI[1];                                              // the cleft between the plates
      if (Math.abs(ly - 4 + Math.abs(lx) * 0.25) < 0.7 && Math.abs(lx) > 2 && Math.abs(lx) < 16) l -= 0.3;   // under the pec plates
      return shell(lx + 2800, ly, l, x, y, t);
    });
    // the star in his chest: the plates part round it; in the collapse it is dark with a burning rim
    const core = P(shX + 1, shH - 8), open = e.open || 0, SR = 5 + Math.sin(t * 4) * 0.6 + open * 3;
    if (open > 0.1) for (const s3 of [-1, 1]) RG.segT(B, [core[0] + s3 * (4 + open * 7), core[1] - 10], [core[0] + s3 * (4 + open * 9), core[1] + 10], 2.6, 2.6, (x, y, u, a, q, l) => R(TI, l + 0.1, x, y));
    for (let py = -SR - 2; py <= SR + 2; py += 0.5) for (let px = -SR - 2; px <= SR + 2; px += 0.5) {
      const q = Math.hypot(px, py) / SR; if (q > 1.35) continue; const x = core[0] + px, y = core[1] + py;
      if (q > 1) { if (BL(x, y) + 0.5 < (1.35 - q) * 2.4) B.put(x, y, p2 ? [80, 30, 110] : MG[1]); continue; }
      B.put(x, y, !p2 ? (q < 0.35 ? MG[3] : q < 0.7 ? MG[2] : MG[1]) : q > 0.78 ? (Math.sin(t * 9 + px) > 0 ? MG[2] : MG[1]) : [4, 2, 10]);
    }
    RG.segT(B, P(shX + 2, shH + 6), P(shX + 4, shH + 16), 5, 4.5, (x, y, u, a, q, l) => R(TI, l - 0.1, x, y));
    // ---- the head: a domed helm with a crest, a diamond of light for a face, mandibles working; antennae
    const hd = P(shX + 4, shH + 20 + br * 0.5), mw = Math.sin(t * 5) * 1.2 + (st === "clawW" || st === "slamW" ? 2 : 0);
    for (let yy = -15; yy <= 4; yy += 0.5) for (let xx = -9.5; xx <= 9.5; xx += 0.5) {
      const nx = xx / 9.5, ny = (yy + 5) / 10; if (nx * nx + ny * ny * (yy > 0 ? 2.2 : 1) > 1) continue; const x = hd[0] + xx * f, y = hd[1] + yy;
      B.put(x, y, shell(xx + 3200, yy, 0.46 - (x - hd[0]) * 0.03 + (-yy) * 0.012 - (nx * nx + ny * ny) * 0.15, x, y, t, false));
    }
    RG.segT(B, [hd[0] - f * 1, hd[1] - 13], [hd[0] - f * 12, hd[1] - 22], 3.4, 0.6, (x, y, u, a, q, l) => R(TI, l + 0.15, x, y));   // the crest, swept back
    const fc = p2 ? [[90, 60, 150], [150, 110, 220], [210, 180, 255], [240, 230, 255]] : CY;
    for (let py = -6; py <= 6; py += 0.5) for (let px = -4.5; px <= 4.5; px += 0.5) { const q = Math.abs(px) / 4.5 + Math.abs(py) / 6; if (q > 1) continue; B.put(hd[0] + (px + 1.5) * f, hd[1] - 5 + py, q < 0.35 ? fc[3] : q < 0.6 ? fc[2] : q < 0.85 ? fc[1] : fc[0]); }
    for (const s3 of [-1, 1]) for (const pair of [0, 1]) { let px = hd[0] + s3 * (2 + pair * 2.5) + f * 1.5, py = hd[1] + 2, a = Math.PI / 2 + s3 * (0.3 + mw * 0.12 + pair * 0.3); const pts = [[px, py]]; for (let j = 0; j < 6; j++) { a -= s3 * 0.22; px += Math.cos(a) * 1.5; py += Math.sin(a) * 1.5; pts.push([px, py]); } for (let j = 0; j + 1 < pts.length; j++) RS.seg(B, pts[j], pts[j + 1], 1.2 - j * 0.12, 1 - j * 0.12, CLAW, 0.25, { rim: false }); }
    const roots = [[hd[0] - 3 * f, hd[1] - 13], [hd[0] + 2 * f, hd[1] - 14]];
    e._ant2 = RS.strands(e._ant2 || [], roots, 8, 4.2, dt, { g: -40, drag: 3, wind: -f * 160 + Math.sin(t * 1.3) * 60 });
    for (const S2 of e._ant2) for (let i = 0; i + 1 < S2.length; i++) RS.seg(B, [S2[i].x, S2[i].y], [S2[i + 1].x, S2[i + 1].y], Math.max(0.5, 1.2 - i * 0.1), Math.max(0.5, 1.1 - i * 0.1), TI, 0.35, { rim: false });
    // ---- the shoulders: domed plates over the arms' roots, rusted, spined
    for (const near of [false, true]) {
      const lit = near ? 0.08 : -0.18, sp = P(shX + (near ? 20 : -17), shH);
      const sd = near ? 1 : -1; for (let yy = -10; yy <= 9; yy += 0.5) for (let xx = -11; xx <= 11; xx += 0.5) { const yr = yy - xx * sd * 0.3, nx = xx / 10.5, ny = yr / 8; if (nx * nx + ny * ny > 1) continue; const x = sp[0] + xx * f, y = sp[1] + yy; B.put(x, y, shell(xx + (near ? 3600 : 3900), yy, 0.66 + lit - (x - sp[0]) * 0.025 - yy * 0.03 - (nx * nx + ny * ny) * 0.2, x, y, t)); }
      for (let s2 = 0; s2 < 3; s2++) { const r0 = [sp[0] + f * (-5 + s2 * 5), sp[1] - 7 + Math.abs(s2 - 1)]; let px = r0[0], py = r0[1], a = -Math.PI / 2 - f * (0.5 - s2 * 0.25); const pts = [[px, py]]; for (let j = 0; j < 4; j++) { a -= f * 0.15; px += Math.cos(a) * 2.6; py += Math.sin(a) * 2.6; pts.push([px, py]); } for (let j = 0; j + 1 < pts.length; j++) RS.seg(B, pts[j], pts[j + 1], 2 - j * 0.45, 1.6 - j * 0.4, TI, 0.25 + lit, { rim: false }); }
      if (near) { leg(true, gp); armDraw(true); }
    }
    RG.outline(B);
    return { core, hd };
  }

  // ---- worlds on their orbit (phase I): planets circling his chest, behind him or before him; no orbit lines
  const WORLDS = [{ r: 5, c: [[60, 14, 10], [150, 50, 30], [210, 110, 70], [250, 180, 140]] }, { r: 6, c: [[8, 24, 60], [20, 70, 140], [60, 150, 200], [180, 230, 255]], land: 1 }, { r: 8, c: [[50, 34, 20], [130, 96, 60], [200, 160, 110], [240, 220, 180]], bands: 1 }, { r: 6, c: [[40, 40, 30], [110, 100, 70], [180, 170, 130], [230, 226, 200]], ringed: 1 }, { r: 4, c: [[60, 60, 70], [130, 130, 140], [190, 190, 200], [240, 240, 250]] }];
  const lowWorld = (e, i) => { const a = e.wph[i] * 1.3, Rr = 70 + i * 36; return [e.x + Math.cos(a) * Rr, e.y + Math.sin(a) * Rr * 0.72]; };
  const prev = E.DRAW.orrery;
  E.DRAW.orrery = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + (introY || 0)), p2 = e.phase >= 2, z = e.z || 0;
    const dt = clamp(t - (e._ot2 === undefined ? t : e._ot2), 0, 0.05) || 1 / 60; e._ot2 = t;
    if (F && F.shadow) F.shadow(ctx, x, y, 34, 9, 0.45);
    const B = RS.buf(e, "_otb", 240, 230); B.clear(); B.fl = fl;
    const pts = body(B, e, t, dt);
    const worlds = [];
    if (!p2 && e.wph) for (let i = 0; i < WORLDS.length; i++) {
      if (e.state === "fling" && e.fw === i) continue;
      let a = e.wph[i] * 0.8 + i * 1.25, Rr = 48 + i * 7;
      if (e.state === "align" || e.state === "beam") { const k = sm(Math.min(1, (e.st || 0) / 1)), sd = i % 2 ? 1 : -1; a = a + (e.al + (sd > 0 ? 0 : Math.PI) - a) * k; Rr = Rr * (1 - k) + (30 + i * 12) * k; }
      worlds.push({ i, x: x + Math.cos(a) * Rr, y: y - 72 - z + Math.sin(a) * Rr * 0.35, back: Math.sin(a) < 0 });
    }
    const drawW = (w) => { const W2 = WORLDS[w.i]; planet(ctx, w.x, w.y, W2.r, W2.c, t, { bands: W2.bands, ringed: W2.ringed, land: W2.land, seed: w.i * 9 }); };
    for (const w of worlds) if (w.back) drawW(w);
    B.draw(ctx, x, y - z - B.H / 2 + 14);
    for (const w of worlds) if (!w.back) drawW(w);
    const sx = (p) => x + p[0] - B.C, sy = (p) => y - z - B.H / 2 + 14 + p[1] - B.H / 2;
    if (g) { L0.glow(g, sx(pts.core), sy(pts.core), p2 ? 24 : 30, p2 ? "170,110,255" : "240,110,230", p2 ? 0.3 : 0.38); L0.glow(g, sx(pts.hd), sy(pts.hd) - 5, 16, p2 ? "180,150,255" : "90,220,255", 0.45); }
    if (p2 && e.wph) for (let i = 0; i < 3; i++) { const [wx, wy] = lowWorld(e, i), W2 = WORLDS[i * 2 % 5]; if (F && F.shadow) F.shadow(ctx, wx - ox, wy - oy + 4, W2.r, 2, 0.4); planet(ctx, wx - ox, wy - oy - 6, W2.r, W2.c, t, { bands: W2.bands, ringed: W2.ringed, land: W2.land, seed: i }); }
    if (e.state === "fling" && e.fx !== undefined && e.fx !== null) { const W2 = WORLDS[e.fw]; if (F && F.shadow) F.shadow(ctx, e.fx - ox, e.fy - oy + 4, W2.r + 1, 2, 0.4); planet(ctx, e.fx - ox, e.fy - oy - 8, W2.r + 2, W2.c, t, { bands: W2.bands, ringed: W2.ringed, land: W2.land, seed: 3 }); }
    // the alignment burning a groove into the ground along its line: a dark scorch, an ember core that runs out
    if (e.state === "align") { const k = Math.min(1, e.st / 1.3), ca = Math.cos(e.al), sa = Math.sin(e.al) * 0.75; for (let s2 = -320 * k; s2 < 320 * k; s2 += 1) { const px = Math.round(x + ca * s2), py = Math.round(y + sa * s2), n = K.noise(s2 / 8, t * 3); ctx.fillStyle = "rgba(20,8,4,0.55)"; ctx.fillRect(px - 1, py, 3, 1); ctx.fillStyle = n > 0.55 ? "#fff2c0" : n > 0.4 ? "#ffd870" : "#c86a18"; ctx.fillRect(px, py, 1, 1); } }
    if (e.state === "beam" && e.st < 0.6) { const BM = ["#3a1a04", "#a85010", "#f0a030", "#ffd870", "#fff2c0", "#ffffff"]; VX.beam(ctx, x, y - 4, e.al, 340, 6 * (1 - e.st / 0.6) + 2, BM, t, 1, 1); VX.beam(ctx, x, y - 4, e.al + Math.PI, 340, 6 * (1 - e.st / 0.6) + 2, BM, t, 2, 1); }
    if (e.state === "nova" && e.st < 0.8) VX.shock(ctx, sx(pts.core), sy(pts.core), 28, 1 - e.st / 0.8, [STAR[1], STAR[3], STAR[4], STAR[5]], 2, 1);
    if (e.state === "clawW" && e.cl === 0 || e.state === "slamW" || e.state === "leapW" || e.state === "align" && e.st < 0.4) L0.telegraph(ctx, x, y - z - 150, t);
    if (e.state === "claw" && e.st < 0.2) VX.smear(ctx, x + e.face * 10, y - 40, 18, 44, e.aim - e.face * 1.4, e.aim + e.face * 0.4, ["#1a1030", "#4a2a70", "#9a6ad8", "#e0c0ff", "#ffffff", "#ffffff"], 0.7);
  };
  E.DRAW.orreryOld = prev;

  // ---- the slam: the ground breaking under the claws; grit and star-dust thrown, a shock ring rolling out
  E.FX.titanslam.draw = function (ctx, r, ox, oy) {
    const u = r.t / r.dur, X = r.x - ox, Y = r.y - oy;
    if (!r.b) { r.b = 1; VX.billow(r.x, r.y, 10, "dust", { r: 12, sp: 90, rise: 6, size: 1.5, grow: 3, life: 0.7, a: 0.5 }); for (let k = 0; k < 18; k++) { const a = Math.random() * TAU, sp = 60 + Math.random() * 110; Combat.addPart({ x: r.x, y: r.y - 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - 90, g: 300, life: 0.7, col: k % 3 ? "#3a3450" : "#c8a8ff", size: 1 + (k % 2), kind: "debris" }); } }
    VX.cracks(ctx, X, Y, 34, u, ["#0a0818", "#1e1838", "#2e2850", "#6a5aa8"], 7, 8, [200, 140, 255]);
    if (u < 0.5) VX.shock(ctx, X, Y, 52, u * 2, [STAR[1], STAR[2], STAR[4], STAR[5]], 4, 0.6);
  };
  // ---- where he will land: his shadow on the ground growing and darkening, the floor starting to crack under it,
  // four claws of light closing in from the rim when it sets (no dotted ring)
  E.FX.titanmark.draw = function (ctx, r, ox, oy, t) {
    const e = r.src; if (!e || (e.state !== "leapW" && e.state !== "leap")) { r.t = r.dur; return; }
    const X = Math.round(e.tx - ox), Y = Math.round(e.ty - oy), set = e.state === "leap" || e.st > 0.5, k = e.state === "leap" ? 1 : Math.min(1, e.st / 0.6);
    for (let yy = -16; yy <= 16; yy++) for (let xx = -36; xx <= 36; xx++) { const q = (xx / 36) ** 2 + (yy / 16) ** 2; if (q > 1 || BL(X + xx, Y + yy) + 0.5 > (1 - q) * 1.2 * k) continue; ctx.fillStyle = "rgba(6,4,14,0.45)"; ctx.fillRect(X + xx, Y + yy, 1, 1); }
    VX.cracks(ctx, X, Y, 30, k * 0.6, ["#0a0818", "#1e1838", "#2e2850", "#6a5aa8"], 11, 6, set ? [200, 160, 255] : null);
    for (let c = 0; c < 4; c++) { const a = c * Math.PI / 2 + Math.PI / 4, rr = 44 - k * 10; for (let j = 0; j < 6; j++) { const px = X + Math.cos(a) * (rr - j), py = Y + Math.sin(a) * (rr - j) * 0.45; ctx.fillStyle = set ? (j < 2 ? "#ffffff" : "#c8b8ff") : "#6a5ab0"; ctx.fillRect(Math.round(px), Math.round(py), 1, 1); ctx.fillRect(Math.round(px - Math.sin(a) * (6 - j) * 0.4), Math.round(py + Math.cos(a) * (6 - j) * 0.2), 1, 1); ctx.fillRect(Math.round(px + Math.sin(a) * (6 - j) * 0.4), Math.round(py - Math.cos(a) * (6 - j) * 0.2), 1, 1); } }
  };
  // ---- a star falling where you stand: its shadow tightening on the ground, the star itself coming down out of the
  // sky (a white-hot head, a tapering tail of violet fire), then the strike
  const sf0 = E.FX.starfall.draw;
  E.FX.starfall.draw = function (ctx, r, ox, oy, t) {
    if (r.t < 0) return; const X = r.x - ox, Y = r.y - oy;
    if (r.t >= 0.65) {
      // the strike: no smoke balls; a burst of sparks, the shock ring and the cracks with starlight in them
      const v = (r.t - 0.65) / (r.dur - 0.65);
      if (!r.boom) { r.boom = 1; for (let k = 0; k < 12; k++) { const a = Math.random() * TAU, sp = 50 + Math.random() * 100; Combat.addPart({ x: r.x, y: r.y - 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - 70, g: 240, life: 0.5, col: k % 2 ? STAR[4] : STAR[5], size: 1, kind: "ember", glow: true }); } for (let k = 0; k < 6; k++) { const a = Math.random() * TAU; Combat.addPart({ x: r.x, y: r.y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 30 - 40, g: 300, life: 0.5, col: "#2a2440", size: 1, kind: "debris" }); } }
      VX.cracks(ctx, X, Y, 16, Math.min(1, v * 2), ["#0a0818", "#1e1838", "#2e2850", "#6a5aa8"], 6, 5, [180, 160, 255]);
      VX.shock(ctx, X, Y, r.R * 1.5, v, [STAR[1], STAR[2], STAR[4], STAR[5]], 6, 0.62);
      if (v < 0.25) { ctx.fillStyle = STAR[5]; const w = Math.round(6 * (1 - v * 4)); ctx.fillRect(Math.round(X) - w, Math.round(Y), w * 2 + 1, 1); ctx.fillRect(Math.round(X), Math.round(Y) - w, 1, w + 1); }
      return;
    }
    const u = r.t / 0.65, Rr = r.R * (1.5 - u * 0.5);
    for (let yy = -Rr * 0.6; yy <= Rr * 0.6; yy++) for (let xx = -Rr; xx <= Rr; xx++) { const q = (xx / Rr) ** 2 + (yy / (Rr * 0.6)) ** 2; if (q > 1 || BL(X + xx, Y + yy) + 0.5 > 0.3 + u * 0.5 - q * 0.3) continue; ctx.fillStyle = q > 0.75 ? STAR[3] : "rgba(14,8,40,0.6)"; ctx.fillRect(Math.round(X + xx), Math.round(Y + yy), 1, 1); }
    const h = (1 - u) * (1 - u) * 170, hx = X + h * 0.3, hy = Y - h;
    for (let k = 0; k < 26; k++) { const tx = hx + k * 0.3 * 1.2, ty = hy - k * 1.2, w = Math.max(0, 2.4 - k * 0.1); for (let q = -w; q <= w; q += 1) { ctx.fillStyle = k < 3 ? STAR[5] : k < 8 ? STAR[4] : k < 16 ? STAR[3] : STAR[2]; if (k > 14 && BL(tx + q, ty) > 0.2) continue; ctx.fillRect(Math.round(tx + q), Math.round(ty), 1, 1); } }
    ctx.fillStyle = STAR[5]; ctx.fillRect(Math.round(hx) - 1, Math.round(hy) - 1, 3, 3); ctx.fillRect(Math.round(hx) - 2, Math.round(hy), 5, 1); ctx.fillRect(Math.round(hx), Math.round(hy) - 2, 1, 5);
  };
})();
