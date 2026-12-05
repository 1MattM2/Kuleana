// The sky's creatures remade through docs/CREATURE_PROCESS.md (bodies; their fights extended where noted). Loaded
// after js/starfoes.js and js/tikifoes.js.
//
// THE ECLIPSE HERALD (umbra). TRUTH: a moth, the night's own creature, drawn to light: built on two real ones at once.
//   Its left pair of wings is a sun-moth's (like the emperor moths: tawny gold, a dark band near the edge, and on the
//   forewing a great eye-spot, rings of black and gold round a white pupil, the sun staring); its right pair is a
//   luna moth's (pale green-silver, a crescent eye-spot like the moon, and the hindwing drawn out into a long
//   twisting tail). A thick furred body, feathered antennae. It flies as a moth flies: wings a blur of quick beats,
//   the body jinking, never in a straight line, dust of its scales sifting down and glinting.
//   Its stances follow its wings: in the SUN it holds the gold pair high and glaring (the rays come from the sun
//   eye); in the MOON the luna pair (the crescents come from it). Turning between them it spins.
//   CHARACTER: a moth that has flown into the eclipse and come back with both halves of it on its wings.
(function () {
  const E = window.Enemies, L0 = E.lib, TAU = Math.PI * 2;
  const SUNW = [[60, 26, 8], [120, 58, 14], [178, 104, 30], [222, 152, 56], [248, 198, 104], [255, 236, 170]];
  const MOONW = [[40, 56, 60], [72, 102, 100], [112, 150, 140], [156, 196, 180], [204, 230, 214], [236, 250, 242]];
  const FUR = [[70, 64, 70], [120, 114, 118], [176, 170, 170], [220, 216, 212]];
  const H2 = K.hash2;
  // a wing as a polygon from the body, patterned per pixel (veins, eye-spot, edge band, a tail for the luna's hind)
  function wing(B, pts, R, lit, pat) { RS.poly(B, pts, (x, y) => pat(x, y, lit)); }
  E.DRAW.umbra = (e, ctx, ox, oy, t, g, introY, fl) => {
    const B = RS.buf(e, "_moth", 170, 150); B.clear(); B.fl = fl;
    const C = B.C, CY = B.CY, sun = e.stance === "sun", spin = e.spin || 0;
    // moth flight: the body jinks, the wings beat fast in a small arc (a blur), the heading turns toward you
    const jx = Math.sin(t * 7.3 + e.seed) * 2 + Math.sin(t * 13.1) * 1, jy = Math.cos(t * 6.1 + e.seed) * 1.5;
    const P = window.__G && __G.player, toP = P ? Math.atan2(P.y - e.y, P.x - e.x) : 0;
    e.mva = (e.mva || 0) + Math.atan2(Math.sin(toP - (e.mva || 0)), Math.cos(toP - (e.mva || 0))) * 0.05 + spin * 0.6;
    const va = e.mva, ca = Math.cos(va), sa = Math.sin(va), beat = Math.sin(t * 38) * 0.5 + 0.5;
    const KS = 1.35, pj = (u, v) => [C + jx + (u * ca - v * sa) * KS, CY + jy + (u * sa + v * ca) * 0.8 * KS];
    // a smooth outline through control points (Catmull-Rom), for the wings' rounded edges
    const curve = (pts, n) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const tt = k / n, t2 = tt * tt, t3 = t2 * tt; out.push([0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * tt + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * tt + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } } out.push(pts[pts.length - 1]); return out; };
    // each side's wings: forewing (a triangle swept forward), hindwing (rounded, the luna's with its tail)
    for (const side of [1, -1]) {
      const isSun = side > 0, R = isSun ? SUNW : MOONW, active = isSun === sun, k = 0.75 + beat * 0.25, lit = active ? 0.15 : -0.1;
      // forewing
      const f1 = pj(4, side * 4), f2 = pj(9, side * 30 * k), f3 = pj(-8, side * 36 * k), f4 = pj(-6, side * 6);
      const eye = pj(0, side * 21 * k);
      const fw = curve([pj(5, side * 3), pj(10, side * 16 * k), pj(9, side * 30 * k), pj(4, side * 36 * k), pj(-4, side * 37 * k), pj(-9, side * 30 * k), pj(-8, side * 16 * k), pj(-6, side * 4)], 4);
      wing(B, fw, R, lit, (x, y, l0) => {
        const de = Math.hypot(x - eye[0], (y - eye[1]) * 1.25); let l = 0.5 + l0 + (Math.sin((x + y * 0.6) * 0.9) > 0.92 ? -0.25 : 0);
        const dEdge = Math.min(Math.hypot(x - f2[0], y - f2[1]), Math.hypot(x - f3[0], y - f3[1]));
        if (isSun) { if (de < 7) return de < 2 ? [255, 255, 240] : de < 3.4 ? [20, 12, 8] : de < 5 ? [255, 210, 80] : [40, 20, 10]; if (dEdge < 6) l -= 0.3; }
        else { if (de < 6 && de > 3.2 && (x - eye[0]) * side > -2) return [236, 246, 255]; if (de < 3.2) return [180, 210, 230]; if (dEdge < 4) l += 0.15; }
        if (H2(x, y, 3) > 0.94) l += 0.25;                                   // the scales catching light
        return RS.shade(R, Math.max(0.05, Math.min(1, l)), x, y);
      });
      // hindwing (the luna's drawn out into a long twisting tail)
      const h1 = pj(-6, side * 5), h2 = pj(-8, side * 26 * k), h3 = pj(-20, side * 20 * k), h4 = pj(-14, side * 5);
      const tailPts = isSun ? [] : (() => { const out = []; for (let i = 1; i <= 8; i++) { const w = Math.sin(t * 4 + i * 0.6) * i * 0.6; out.push(pj(-22 - i * 3.5, side * (18 - i * 1.1) * k + w)); } for (let i = 8; i >= 1; i--) { const w = Math.sin(t * 4 + i * 0.6) * i * 0.6; out.push(pj(-22 - i * 3.5, side * (14 - i * 1.1 + Math.max(0, 3 - i) * 0.5) * k + w)); } return out; })();
      const hw = curve([pj(-6, side * 5), pj(-6, side * 18 * k), pj(-12, side * 26 * k), pj(-20, side * 22 * k), ...(isSun ? [pj(-22, side * 12 * k)] : []), ], 4);
      wing(B, [...hw, ...tailPts, h4], R, lit - 0.08, (x, y, l0) => { let l = 0.45 + l0 + (Math.sin((x - y) * 0.8) > 0.93 ? -0.22 : 0); if (isSun && Math.hypot(x - h3[0], y - h3[1]) < 9) l -= 0.25; if (H2(x, y, 7) > 0.95) l += 0.25; return RS.shade(R, Math.max(0.05, Math.min(1, l)), x, y); });
    }
    // the body: thick and furred, banded; the head with feathered antennae
    for (let u = -16; u <= 8; u += 0.5) { const f = (u + 16) / 24, w = 4.5 * Math.sin(Math.min(1, f * 1.1) * Math.PI * 0.95 + 0.15); for (let v = -w; v <= w; v += 0.5) { const [X, Y] = pj(u, v); const band = Math.floor((u + 16) / 3) % 2 === 0 && u < 0; B.put(X, Y, RS.shade(FUR, 0.6 - v / w * 0.25 - (band ? 0.2 : 0), X, Y)); } }
    for (const side of [1, -1]) { let p0 = pj(9, side * 1.5); for (let i = 0; i < 9; i++) { const p1 = pj(9 + i * 1.6, side * (1.5 + i * 1.2)); RS.line(B, p0, p1, FUR[2]); for (const sd of [-1, 1]) B.put(p1[0] + sd, p1[1] + 1, FUR[1]); p0 = p1; } }
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), z = e.z || 22;
    ctx.fillStyle = "rgba(8,6,14,0.3)"; ctx.beginPath(); ctx.ellipse(x, y, 26, 6, 0, 0, TAU); ctx.fill();
    B.draw(ctx, x, y - z - 30);
    // the dust of its scales, sifting down and glinting
    if (Math.random() < 0.6) Combat.addPart({ x: e.x + (Math.random() - 0.5) * 50, y: e.y - z - 30 + (Math.random() - 0.5) * 20, vx: (Math.random() - 0.5) * 8, vy: 14, g: 10, life: 1.2, col: Math.random() < 0.5 ? (sun ? "#ffd870" : "#d8f0e8") : "#ffffff", size: 1, kind: "spark" });
    if (g) L0.glow(g, x, y - z - 30, 44, sun ? "255,200,90" : "190,230,220", 0.35);
    if (e.state === "aim" || e.state === "windWave") L0.telegraph(ctx, x, y - z - 70, t);
  };

  // THE ABOMINATION (the Hall of Tikis' anomaly). TRUTH: where the third star's light pooled, the temple's things
  //   melted together: black tar-flesh that flows like a slug's foot at its base and rises into a shape too tall to
  //   be a person, glossy and wet (sharp violet highlights where the star-light catches it, drips falling); fused
  //   into it, the hall's own things half-sunk: carved kiʻi faces staring, the spiral shells of kāhuli, the gears of
  //   the clockwork; its mouths (red lips, teeth, dark throats) opening on their own; arms of too many joints
  //   hanging to the floor (simulated), one stretching out to seize you; its head a melted kiʻi mask with the
  //   biggest mouth. Violet light seeps from cracks in it.
  //   CHARACTER: everything in the temple, screaming at once.
  const TAR = [[4, 2, 8], [12, 6, 18], [22, 12, 32], [40, 24, 56], [80, 56, 120], [170, 140, 230]];
  const LIP = [[70, 6, 16], [150, 20, 40], [210, 50, 70]], WOOD = [[40, 22, 14], [80, 46, 26], [120, 74, 42], [160, 104, 60]];
  const SHELL = [[60, 40, 30], [130, 90, 60], [200, 160, 110], [240, 220, 180]], BRASS2 = [[60, 44, 14], [130, 100, 40], [200, 166, 80], [246, 220, 140]];
  const MOUTHS2 = [[0, -84, 1.4, 1], [-4, -62, 1, 0], [5, -54, 1, 0], [-2, -44, 1.2, 0], [-13, -60, 0.8, 0], [13, -58, 0.8, 0], [-15, -44, 0.7, 0], [15, -42, 0.7, 0], [-5, -22, 0.8, 0], [5, -16, 0.8, 0]];
  E.DRAW.abomination = (e, ctx, ox, oy, t, g, introY, fl) => {
    const B = RS.buf(e, "_abo", 220, 230); B.clear(); B.fl = fl;
    const C = B.C, base = B.H - 24, f = e.face || 1, sk = e.sink || 0, sw = Math.sin(t * 0.9) * 2 + Math.sin(e.gait || 0) * 2, drop = Math.round(sk * 110);
    const spineX = (h) => C + Math.sin(h * 0.05 + t * 1.1) * 3 * (h / 90) + sw * (h / 90);
    // the pool at its base: a glossy black spread, rippling outward like a slug's foot
    for (let yy = -10; yy <= 10; yy += 0.5) for (let xx = -40; xx <= 40; xx += 0.5) { const a = Math.atan2(yy / 0.32, xx), rad = 36 + Math.sin(a * 5 + t * 2.2) * 3 + Math.sin(a * 3 - t * 1.4) * 2, q = Math.hypot(xx, yy / 0.32) / rad; if (q > 1) continue; const ring = Math.abs(((q * 4 - t * 0.8) % 1 + 1) % 1 - 0.5) < 0.06; let c = RS.shade(TAR, 0.3 - q * 0.15 + (ring ? 0.25 : 0), xx * 2, yy * 2); if (yy < -6 && q > 0.82 && q < 0.92) c = TAR[4]; B.put(C + xx, base + yy, c); }
    // everything above the pool rises out of it (and sinks into it)
    const body = (h) => base - h + drop;
    const clipY = base - 2;
    const put = (x, y, c) => { if (y > clipY) return; B.put(x, y, c); };
    // the body: a tall column, gaunt at the chest, the hips melting into the pool; glossy with streaks of light
    for (let h = 0; h < 92; h += 0.5) {
      const w = h < 12 ? 13 - h * 0.25 : h < 40 ? 10 - (h - 12) * 0.05 : h < 74 ? 9 + Math.sin((h - 40) / 34 * Math.PI) * 4 : 6, cx = spineX(h), y = body(h);
      for (let xx = -w; xx <= w; xx += 0.5) { const q = xx / w, lit = -q * f * 0.25 + 0.3; let c = RS.shade(TAR, lit, cx + xx, y); const streak = Math.abs(((cx + xx) * 0.6 + h * 0.1 - t * 0.6) % 6) < 0.4 && q * f < -0.2; if (streak) c = TAR[4]; if (Math.abs(K.noise((cx + xx) * 0.18, h * 0.12) - 0.5) < 0.025) c = Math.sin(t * 4 + h) > 0 ? [190, 150, 255] : [130, 90, 220]; put(cx + xx, y, c); }
    }
    // the things fused into it: kiʻi faces staring, kāhuli shells, a clockwork gear
    const fused = [["kii", -7, 34], ["shell", 8, 26], ["gear", -6, 58], ["kii", 9, 66], ["shell", -9, 76], ["shell", 6, 46]];
    for (const [kind, dx, h] of fused) {
      const cx = spineX(h) + dx * f, cy = body(h);
      if (kind === "kii") { for (let yy = -5; yy <= 5; yy++) for (let xx = -4; xx <= 4; xx++) { if (Math.abs(xx) > 4 - (yy > 3 ? 1 : 0)) continue; let c = RS.shade(WOOD, 0.55 - xx * f * 0.06 - yy * 0.02, cx + xx, cy + yy); if (yy === -2 && Math.abs(Math.abs(xx) - 2) < 1) c = [10, 6, 6]; if (yy >= 1 && yy <= 3 && Math.abs(xx) < 3) c = yy === 2 ? [10, 4, 6] : [220, 210, 190]; put(cx + xx, cy + yy, c); } }
      else if (kind === "shell") { for (let a = 0; a < 18; a += 0.12) { const r = 1 + a * 0.28, px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r * 0.8; put(px, py, SHELL[(Math.floor(a * 1.3)) % 4]); put(px + 0.5, py, SHELL[Math.max(0, (Math.floor(a * 1.3)) % 4 - 1)]); } }
      else { const rot = t * 0.8; for (let a = 0; a < Math.PI * 2; a += 0.05) { const tooth = Math.sin(a * 8 + rot * 8) > 0.4, r = tooth ? 6 : 5; for (let rr = 2; rr <= r; rr += 0.5) put(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, BRASS2[rr > 5 ? 3 : rr > 3.5 ? 2 : 1]); } }
    }
    // the mouths, opening on their own
    for (const [k, m] of MOUTHS2.entries()) {
      if (m[3]) continue; const o = Math.min(1, (e.open && e.open[k]) || 0), h = -m[1], cx = spineX(h) + m[0] * f, cy = body(h), w = 5 * m[2], hh = (1 + o * 5) * m[2];
      for (let yy = -hh / 2 - 1; yy <= hh / 2 + 1; yy += 0.5) for (let xx = -w; xx <= w; xx += 0.5) { const q = (xx / w) ** 2 + (yy / (hh / 2 + 1)) ** 2; if (q > 1) continue; const inner = (xx / (w - 1)) ** 2 + (yy / Math.max(0.5, hh / 2)) ** 2 < 1; let c = inner ? [16, 2, 6] : RS.shade(LIP, 0.6 - yy * 0.1, cx + xx, cy + yy); if (inner && o > 0.2 && (Math.abs(yy + hh / 2) < 1 || Math.abs(yy - hh / 2) < 1) && Math.round(xx) % 2 === 0) c = [236, 228, 210]; put(cx + xx, cy + yy, c); }
    }
    // the head: a melted kiʻi mask, its mouth the biggest
    { const h = 84, cx = spineX(h + 4), cy = body(h + 2), o = Math.min(1, (e.open && e.open[0]) || 0); for (let yy = -10; yy <= 10; yy++) for (let xx = -7; xx <= 7; xx++) { const q = (xx / 7) ** 2 + (yy / 10) ** 2; if (q > 1) continue; let c = RS.shade(WOOD, 0.5 - xx * f * 0.05 - yy * 0.02 - (yy > 6 ? 0.2 : 0), cx + xx, cy + yy); if (yy === -4 && Math.abs(Math.abs(xx) - 3) < 1.2) c = [255, 230, 120]; const my = 3, mh = 1 + o * 6; if (Math.abs(yy - my) < mh && Math.abs(xx) < 5 - Math.abs(yy - my) * 0.2) c = Math.abs(yy - my) > mh - 1 && Math.round(xx) % 2 === 0 ? [236, 228, 210] : [16, 2, 6]; if (K.noise(xx * 0.4, yy * 0.4 + 7) > 0.7) c = RS.shade(TAR, 0.35, xx, yy); put(cx + xx, cy + yy, c); } }
    // the arms: chains of too many joints hanging to the floor (simulated); one stretched out to seize you
    const roots = [[spineX(72) - 12, body(72)], [spineX(72) + 12, body(72)]], x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), offX = x - C, offY = y - (base - 0);
    e._arms = RS.strands(e._arms || [], roots.map((p) => [p[0] + offX, p[1] + offY]), 12, 6.5, 1 / 60, { g: 240, drag: 3, wind: Math.sin(t) * 40 });
    e._arms.forEach((S2, k) => {
      const s2 = k ? 1 : -1;
      if (e.state === "reach" && s2 === f && e.armR > 0) { const hx = Math.cos(e.aim) * e.armR, hy = -50 + Math.sin(e.aim) * e.armR * 0.8; for (let i = 1; i < S2.length; i++) { const fr = i / (S2.length - 1); S2[i].x += (S2[0].x + hx * fr + Math.sin(t * 20 + i) * 2 - S2[i].x) * 0.5; S2[i].y += (S2[0].y + (hy + 50) * fr - 20 * Math.sin(fr * Math.PI) - S2[i].y) * 0.5; } }
      for (let i = 0; i + 1 < S2.length; i++) { const a = [S2[i].x - offX, S2[i].y - offY], b2 = [S2[i + 1].x - offX, S2[i + 1].y - offY]; RS.seg(B, a, b2, 2.4 - i * 0.12, 2.2 - i * 0.12, TAR, 0.2, { rim: false }); if (i % 3 === 2) B.put(b2[0], b2[1], TAR[4]); }
      const tip = S2[S2.length - 1]; for (let c3 = -1; c3 <= 1; c3++) RS.seg(B, [tip.x - offX, tip.y - offY], [tip.x - offX + c3 * 3, tip.y - offY + 5], 1, 0.3, TAR, 0.3, { rim: false });
    });
    ctx.fillStyle = "rgba(6,2,10,0.5)"; ctx.beginPath(); ctx.ellipse(x, y, 40, 11, 0, 0, TAU); ctx.fill();
    B.draw(ctx, x, y - B.H / 2 + 24);
    if (Math.random() < 0.5) Combat.addPart({ x: e.x + (Math.random() - 0.5) * 30, y: e.y - 20 - Math.random() * 60 + drop, vx: 0, vy: 30, g: 260, life: 0.5, col: "#1a0c28", size: 1, kind: "spark" });
    if (g) L0.glow(g, x, y - 50 + drop, 70, "150,90,255", 0.28);
    if (["chorusW", "reachW", "floorW"].includes(e.state)) L0.telegraph(ctx, x, y - 120, t);
  };

  // THE AMALGAM (the arena of the gods): the three sky guardians forced into one. The Nebula Nautilus's shell is its
  //   body (a spiral of night, nebula banded violet, blue and rose, stars burning in it, mouths opening along the
  //   whorl); out of the shell's opening rises the Orrery Titan's upper body (blue-grey plates, cyan and magenta
  //   veins, the crested helm with its diamond of light and the mandibles working, long arms with hooked claws
  //   reaching); on its back the Eclipse Herald's wings beat, the sun pair and the luna pair. Its worlds circle it.
  const NEB = [[8, 6, 24], [30, 20, 70], [70, 40, 130], [130, 70, 180], [200, 120, 210], [240, 190, 240]], TI2 = [[12, 14, 24], [26, 30, 48], [44, 50, 74], [66, 74, 102], [94, 102, 134], [130, 138, 166]];
  E.DRAW.amalgam = (e, ctx, ox, oy, t, g, introY, fl) => {
    const B = RS.buf(e, "_am", 260, 240); B.clear(); B.fl = fl;
    const C = B.C, CY = 140, f = (window.__G && __G.player && __G.player.x < e.x) ? -1 : 1, x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), z = e.z || 18;
    const beat = Math.sin(t * 9) * 0.5 + 0.5;
    // the wings behind: the moth's two pairs, on the shell's back
    for (const side of [-1, 1]) {
      const isSun = side < 0, R = isSun ? SUNW : MOONW, k = 0.7 + beat * 0.3, base0 = [C - f * 6, CY - 40], tip = [C - f * 6 + side * 70 * k, CY - 90 + beat * 14], back2 = [C - f * 30 + side * 50 * k, CY - 30];
      RS.poly(B, [base0, [base0[0] + side * 30 * k, CY - 92 + beat * 10], tip, [tip[0] - side * 10, tip[1] + 30], back2], (px, py) => { const eye = [base0[0] + side * 40 * k, CY - 70 + beat * 6], de = Math.hypot(px - eye[0], py - eye[1]); if (isSun && de < 8) return de < 2.4 ? [255, 255, 240] : de < 4 ? [20, 12, 8] : de < 6 ? [255, 210, 80] : [40, 20, 10]; if (!isSun && de < 7 && de > 4 && (px - eye[0]) * side > -2) return [236, 246, 255]; return RS.shade(R, 0.5 + (Math.sin((px + py * 0.6) * 0.8) > 0.92 ? -0.2 : 0) - (py - (CY - 90)) * 0.004, px, py); });
      if (!isSun) for (let i = 0; i < 10; i++) RS.seg(B, [back2[0] + side * i * 2, back2[1] + i * 3], [back2[0] + side * (i + 1) * 2 + Math.sin(t * 3 + i) * 2, back2[1] + (i + 1) * 3], 2 - i * 0.15, 1.8 - i * 0.15, MOONW, 0.2, { rim: false });
    }
    // the shell: a logarithmic spiral of night, its septa marked, stars in it, mouths along the whorl
    const SR = 48, rot = Math.sin(t * 0.6) * 0.1;
    for (let yy = -SR; yy <= SR; yy += 1) for (let xx = -SR; xx <= SR; xx += 1) {
      const dx = xx, dy = yy * 1.08, r = Math.hypot(dx, dy); if (r > SR) continue;
      const a = Math.atan2(dy, dx) - rot, th = Math.log(Math.max(1, r) / 4) / 0.22, whorl = ((th - a * f) / TAU % 1 + 1) % 1;
      let c = RS.shade(NEB, 0.25 + (1 - whorl) * 0.5 - (dx * f) / SR * 0.1 + Math.sin(a * 3 + th) * 0.08, xx, yy);
      if (whorl < 0.05) c = NEB[0]; if (Math.abs(((a * 7 / TAU + th * 0.5) % 1 + 1) % 1 - 0.5) < 0.04 && whorl > 0.1) c = NEB[1];
      if (K.hash2(xx + 60, yy + 60, 5) > 0.985 && whorl > 0.1) c = K.hash2(xx, yy, 6) > 0.5 ? [255, 255, 255] : [255, 216, 112];
      if (r > SR - 2) c = NEB[0];
      B.put(C + xx, CY + yy, c);
    }
    if ((e.mouths || 0) > 0) for (let m = 0; m < 5; m++) { const a = m * 1.3 + 0.4, r = 18 + m * 6, mx = C + Math.cos(a) * r, my = CY + Math.sin(a) * r, h = 1 + e.mouths * 4; for (let yy = -h; yy <= h; yy++) for (let xx = -6; xx <= 6; xx++) { if (xx * xx / 36 + yy * yy / (h * h) > 1) continue; B.put(mx + xx, my + yy, Math.abs(yy) > h - 1 && xx % 2 === 0 ? [236, 228, 210] : Math.abs(yy) > h - 1.5 ? [160, 30, 50] : [20, 4, 10]); } }
    // the Titan rising out of the shell's opening (toward you)
    const ap = [C + f * 30, CY - 6], chest = [ap[0] + f * 6, ap[1] - 26], br = Math.sin(t * 1.6);
    RS.poly(B, [[ap[0] - 12, ap[1] + 6], [ap[0] + 12, ap[1] + 6], [chest[0] + 14, chest[1] + 2], [chest[0] + 8, chest[1] - 14 + br], [chest[0] - 8, chest[1] - 14 + br], [chest[0] - 14, chest[1] + 2]], (px, py) => { let c = RS.shade(TI2, 0.5 - (px - chest[0]) * f * 0.012 - (py - chest[1]) * 0.01, px, py); if (Math.abs(K.noise(px * 0.17 + 9, py * 0.17) - 0.5) < 0.03) c = (px + py) % 2 ? [90, 230, 255] : [230, 80, 230]; return c; });
    for (let py = -4; py <= 4; py += 0.5) for (let px = -4; px <= 4; px += 0.5) { const q = Math.hypot(px, py) / 4; if (q <= 1) B.put(chest[0] + px, chest[1] - 2 + py, q < 0.4 ? [255, 240, 255] : q < 0.75 ? [240, 110, 230] : [160, 40, 170]); }
    const hd = [chest[0] + f * 2, chest[1] - 22 + br];
    RS.poly(B, [[hd[0] - 7, hd[1] + 3], [hd[0] + 7, hd[1] + 3], [hd[0] + 8, hd[1] - 5], [hd[0] + 3, hd[1] - 14], [hd[0] - 3, hd[1] - 14], [hd[0] - 8, hd[1] - 5]], (px, py) => RS.shade(TI2, 0.55 - (px - hd[0]) * f * 0.02, px, py));
    for (let py = -5; py <= 5; py++) for (let px = -3; px <= 3; px++) if (Math.abs(px) / 3 + Math.abs(py) / 5 <= 1) B.put(hd[0] + px + f, hd[1] - 5 + py, Math.abs(px) < 2 && Math.abs(py) < 3 ? [230, 255, 255] : [80, 220, 255]);
    for (const s3 of [-1, 1]) { let px = hd[0] + s3 * 2, py = hd[1] + 3, a = Math.PI / 2 + s3 * (0.3 + Math.sin(t * 5) * 0.15); for (let k = 0; k < 6; k++) { a -= s3 * 0.2; px += Math.cos(a) * 1.4; py += Math.sin(a) * 1.4; B.put(px, py, [200, 190, 230]); } }
    // its arms: long, the claws hooked; they sweep in the tentacle attack
    for (const near of [false, true]) {
      const root = [chest[0] + (near ? f * 12 : -f * 10), chest[1] - 8], sweep = e.state === "tent" ? Math.sin(Math.min(1, e.st / 0.6) * Math.PI) : 0, reach = e.tent || 0;
      const hand = [root[0] + f * (20 + reach * 30) * (near ? 1 : 0.7), root[1] + 30 - reach * 20 - sweep * 10 * (near ? 1 : -1)], el = RS.ik2(root, hand, 24, 24, near ? f : -f), lit = near ? 0.15 : -0.25;
      RS.seg(B, root, el, 5, 4, TI2, lit); RS.seg(B, el, hand, 4, 3, TI2, lit);
      const da = Math.atan2(hand[1] - el[1], hand[0] - el[0]); for (let c3 = -1; c3 <= 1; c3++) { let px = hand[0], py = hand[1], a = da + c3 * 0.4; for (let k = 0; k < 6; k++) { a += 0.16 * f; const nx = px + Math.cos(a) * 2.6, ny = py + Math.sin(a) * 2.6; RS.seg(B, [px, py], [nx, ny], 1.6 - k * 0.22, 1.4 - k * 0.22, [[90, 70, 130], [150, 120, 190], [200, 180, 240], [240, 230, 255]], lit + 0.2, { rim: false }); px = nx; py = ny; } }
    }
    // shadow; the buffer; its worlds circling it (small shaded spheres)
    ctx.fillStyle = "rgba(6,4,16,0.4)"; ctx.beginPath(); ctx.ellipse(x, y + 20, 60, 16, 0, 0, TAU); ctx.fill();
    const worlds = (e.worlds || []).map((w, k) => ({ k, wx: x + Math.cos(w.a) * w.r, wy: y - z + Math.sin(w.a) * w.r * 0.6, back: Math.sin(w.a) < 0 }));
    const sph = (wx, wy, k) => { const R = 7 + (k % 2) * 2, cols = [[[60, 14, 10], [150, 50, 30], [210, 110, 70], [250, 180, 140]], [[8, 24, 60], [20, 70, 140], [60, 150, 200], [180, 230, 255]], [[50, 34, 20], [130, 96, 60], [200, 160, 110], [240, 220, 180]], [[60, 50, 70], [130, 120, 150], [200, 196, 220], [240, 240, 250]]][k % 4]; for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) { const q = (xx * xx + yy * yy) / (R * R); if (q > 1) continue; const l = (-xx * 0.6 - yy * 0.7) / R + Math.sqrt(1 - q) * 0.6; ctx.fillStyle = fl ? "#fff" : `rgb(${cols[l > 0.85 ? 3 : l > 0.35 ? 2 : l > -0.15 ? 1 : 0].join(",")})`; ctx.fillRect(Math.round(wx + xx), Math.round(wy + yy), 1, 1); } };
    for (const w of worlds) if (w.back) sph(w.wx, w.wy, w.k);
    B.draw(ctx, x, y - z - (CY - B.H / 2));
    for (const w of worlds) if (!w.back) sph(w.wx, w.wy, w.k);
    if (g) { L0.glow(g, x, y - z, 120, "150,120,255", 0.35); L0.glow(g, x + f * 36, y - z - 30, 16, "240,110,230", 0.6); }
    if (e.state === "tentW" || e.state === "mouths" && e.st < 0.5 || e.state === "starfall" && e.st < 0.5) L0.telegraph(ctx, x, y - z - 110, t);
  };
})();
