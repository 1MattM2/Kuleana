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
})();
