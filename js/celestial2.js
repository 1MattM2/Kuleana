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
})();
