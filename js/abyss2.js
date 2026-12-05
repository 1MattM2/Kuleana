// The abyss's people remade through docs/CREATURE_PROCESS.md (their bodies, and more to their fights). Loaded after
// js/abyssfoes.js, whose AIs they extend.
//
// THE HOG MAN. TRUTH: a wild boar (Sus scrofa) made into a man, the valley stories' pig-man (Kamapuaʻa's dark
//   cousin): the boar's long wedge of a head with the flat disc of the snout, tusks curving up out of the lower
//   jaw, small deep eyes, pointed ears; a mane of stiff bristles from the crown down the spine that STANDS UP when
//   it's angry; a heavy hunched body in coarse grizzled hair (black with brown tips); arms of a man ending in
//   cloven hooves; a boar's legs (the knee forward, the hock back, walking on the hoof's tips); a frayed malo.
//   It walks upright, leaning forward; it CHARGES on all fours like a boar, head low, tusks first.
//   CHARACTER: a bully of muscle and bristle that only knows forward.
//   FIGHT: PAW and CHARGE (it drops to all fours, gallops, can't turn; hit a wall and it's stunned); ROOT (it
//   tears up the ground and flings clods); SQUEAL (you reel); new: TUSK HOOK up close (two upward rips of the
//   tusks, the second higher). Below half: the mane stands up and every charge turns and comes again.
// THE GREEN LADY. TRUTH: the green lady of Wahiawā gulch, from the stories told to keep children from the water:
//   a tall gaunt woman covered in green, limu and moss hanging off her to the ground, long wet hair down over her
//   face, long thin arms and longer fingers; she smells of the stream; where she stands the ground goes wet; she
//   wails, and her hair parts on a pale face with black eyes. Everything that hangs from her (moss, weed, hair) is
//   simulated: it sways as she drifts, swings when she turns, streams when she rises.
//   CHARACTER: grief in the shape of a drowned woman, reaching.
//   FIGHT: REACH (moss grips under you and drags you to her); WAIL (a ring you must be outside of); SINK and rise
//   elsewhere; new: HAIR LASH (the hair whips out along a line toward you; a hit holds you a moment).
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, VX = window.VFX, TAU = Math.PI * 2;
  const { rnd, telegraph, angDiff, tryMove, glow } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const hitAny = (...a) => E.lib4.hitAny(...a);
  const r2 = (v) => Math.round((v || 0) * 100) / 100;
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const shadow = (ctx, x, y, rx, ry, a) => { ctx.fillStyle = `rgba(6,4,8,${a})`; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); };

  // ================================================================== the hog man
  const BR = [[16, 12, 10], [32, 24, 20], [52, 40, 32], [78, 60, 46], [108, 86, 64], [140, 116, 88]];
  const SNOUT = [[70, 48, 46], [108, 78, 72], [146, 110, 100], [176, 140, 126]];
  const TUSK = [[150, 140, 120], [210, 202, 180], [246, 242, 228]];
  const HOOF = [[14, 12, 12], [34, 30, 30], [58, 52, 50]];
  const MALO = [[60, 44, 30], [104, 80, 54], [150, 120, 82]];
  ST.hogman.hp = 340; ST.hogman.barY = 60;
  const hogAI0 = AI.hogman;
  AI.hogman = function (e, dt, t, P, L, api, d) {
    const hurt = e.hp < e.max * 0.5, st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x);
    e.mane = (e.mane || 0) + ((hurt || st === "paw" || st === "charge" ? 1 : 0) - (e.mane || 0)) * Math.min(1, dt * 4);
    e.fours = (e.fours || 0) + ((st === "paw" || st === "charge" || st === "skid" || st === "root" ? 1 : 0) - (e.fours || 0)) * Math.min(1, dt * 7);
    if (st === "hookW") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 6); e.hook = -sm(u / 0.35); if (u > 0.38) { e.state = "hook"; e.st = 0; e.hitSet = {}; e.hooks = (e.hooks || 0) + 1; sfx(api, "slash"); } return; }
    if (st === "hook") { e.hook = sm(Math.min(1, u / 0.12)); tryMove(e, Math.cos(e.aim) * 120 * (1 - Math.min(1, u / 0.15)) * dt, Math.sin(e.aim) * 120 * (1 - Math.min(1, u / 0.15)) * dt); hitAny(e, e.x + Math.cos(e.aim) * 16, e.y - 10, e.hooks > 1 ? 18 : 15, e.hooks > 1 ? 2 : 1, e.hitSet, "gore"); if (u > 0.3) { if (e.hooks < 2) { e.state = "hookW"; e.st = 0.15; } else { e.hooks = 0; e.hook = 0; e.state = "trot"; e.st = 0; e.cd = rnd(1, 1.6); } } return; }
    if ((st === "idle" || st === "trot") && e.cd <= 0 && d < 40 && Math.random() < 0.6) { e.state = "hookW"; e.st = 0; e.aim = toP; e.hooks = 0; sfx(api, "growl"); return; }
    // enraged: the charge turns at its end and comes again
    if (st === "skid" && hurt && !e.again && !e.stun) { e.again = 1; e.state = "paw"; e.st = 0.45; e.aim = toP; sfx(api, "warcry"); return; }
    if (st === "trot") e.again = 0;
    hogAI0.call(this, e, dt, t, P, L, api, d);
    if (e.moving) e.gp = (e.gp || 0) + dt * (e.state === "charge" ? 3.2 : 1.6);
  };
  E.DRAW.hogman = (e, ctx, ox, oy, t, g, introY, fl) => {
    const B = RS.buf(e, "_hb", 170, 140); B.clear(); B.fl = fl;
    const f = e.face || 1, C = B.C, base = B.H - 10, fours = e.fours || 0, mane = e.mane || 0, gp = e.gp || 0, mv = e.moving ? 1 : 0, breathe = Math.sin(t * 2.4) * 0.6, KS = 1.3;
    const Pt = (lx, ly) => [C + lx * f * KS, base - ly * KS];
    const seg0 = RS.seg; const RSx = { seg: (Bb, a, b, w0, w1, R, lit, o) => seg0(Bb, a, b, w0 * KS, w1 * KS, R, lit, o) };
    // the body's line: hips to shoulders; upright it leans forward; on all fours it's level and low
    const hipH = 22 - fours * 6, shH = 40 - fours * 20 + breathe, hipX = -6 - fours * 6, shX = 4 + fours * 14, hip = Pt(hipX, hipH), sh = Pt(shX, shH);
    // ---- a leg: hip -> knee (forward) -> hock (back) -> hoof on the ground
    const leg = (near, ph) => {
      const [sx, lift] = RS.stepFoot(ph, 6 + fours * 6, 4); const foot = Pt(hipX + sx * mv, lift * mv), hock = [foot[0] - f * 3, foot[1] - 8];
      const knee = RS.ik2(Pt(hipX + (near ? 1 : -1), hipH), hock, 9 * KS, 10 * KS, -f);
      const lit = near ? 0.05 : -0.25;
      RSx.seg(B, Pt(hipX + (near ? 1 : -1), hipH), knee, 4.6, 3.4, BR, lit); RSx.seg(B, knee, hock, 3.2, 2.2, BR, lit); RSx.seg(B, hock, foot, 2.2, 2, HOOF, lit);
      B.put(foot[0] + f * 2, foot[1], HOOF[0]); B.put(foot[0] + f * 1, foot[1], HOOF[2]);
    };
    // ---- an arm (upright), or a foreleg (on all fours)
    const arm = (near, ph) => {
      const root = [sh[0] - f * (near ? 0 : 2) * KS, sh[1] + 3 * KS];
      let hand;
      if (fours > 0.5) { const [sx, lift] = RS.stepFoot(ph + 0.5, 8, 5); hand = Pt(shX + 4 + sx * mv, lift * mv); }
      else { const hk = e.hook || 0, sw = Math.sin(gp * TAU + (near ? 0 : Math.PI)) * 4 * mv; hand = hk ? Pt(shX + 10 + hk * 4, shH - 10 + hk * 18) : Pt(shX + 4 + sw, shH - 18); }
      const el = RS.ik2(root, hand, 10 * KS, 10 * KS, f);
      RSx.seg(B, root, el, 4.4, 3.6, BR, near ? 0.1 : -0.25); RSx.seg(B, el, hand, 3.6, 3, BR, near ? 0.05 : -0.3);
      RS.disc(B, hand, 2.4 * KS, 2 * KS, HOOF, near ? 0.1 : -0.2, true);
    };
    leg(false, gp + 0.5); arm(false, gp + 0.5);
    // ---- the body: a heavy barrel of coarse hair, hunched; the hair drawn as short strokes raked back
    const bodyPts = [Pt(hipX - 8, hipH + 2), Pt(hipX - 6, hipH + 12), Pt(shX - 6, shH + 9), Pt(shX + 6, shH + 6), Pt(shX + 8, shH - 8), Pt(hipX + 2, hipH - 7), Pt(hipX - 6, hipH - 5)];
    RS.poly(B, bodyPts, (x, y) => { const ly = (base - y) / KS, lx = (x - C) * f / KS, top = (hipH + 12) + (shH + 9 - hipH - 12) * Math.max(0, Math.min(1, (lx - hipX) / (shX - hipX))); const l = 0.3 + (ly - top + 14) * 0.025 + PAL.bayer(x, y) * 0.1; return RS.shade(BR, Math.min(0.8, l), x, y); });
    // the coat: coarse hair raked back from the shoulders, the tips grizzled lighter on the top of it
    for (let k = 0; k < 70; k++) { const fx = K.hash2(k, 1, 3), fy = K.hash2(k, 2, 3), lx = hipX - 6 + fx * (shX - hipX + 12), topY = (hipH + 12) + (shH + 9 - hipH - 12) * Math.max(0, Math.min(1, (lx - hipX) / (shX - hipX))), ly = topY - fy * 16; const p0 = Pt(lx, ly), up = ly > topY - 5; RS.line(B, p0, [p0[0] - f * 3 * KS, p0[1] + 1.5], up ? BR[5] : BR[(k % 2) ? 1 : 3]); }
    // the malo at the hips
    RS.poly(B, [Pt(hipX - 7, hipH + 4), Pt(hipX + 5, hipH + 4), Pt(hipX + 4, hipH - 6), Pt(hipX + 1, hipH - 12), Pt(hipX - 6, hipH - 4)], (x, y) => RS.shade(MALO, 0.5 + ((x + y) % 5 === 0 ? 0.2 : 0) - (base - y < hipH - 4 ? 0.2 : 0), x, y));
    // the mane: stiff bristles from the crown down the spine, raking back (standing up when it's angry)
    for (let k = 0; k < 20; k++) { const f2 = k / 19, bx = shX + 8 - f2 * (shX - hipX + 10), by = (shH + 10) + (hipH + 12 - shH - 10) * f2, len = (4 + mane * 6 * (1 - f2 * 0.4) + (k % 3)) * KS, a = Math.PI / 2 + (1 - mane) * 0.9 + 0.2; const p0 = Pt(bx, by), p1 = [p0[0] - Math.cos(a) * len * f, p0[1] - Math.sin(a) * len]; RS.seg(B, p0, p1, 1.2, 0.4, [[10, 8, 8], [24, 18, 14], [44, 34, 26], [70, 56, 42], [150, 128, 96]], -0.1 + (k % 2) * 0.3, { rim: false }); }
    leg(true, gp); arm(true, gp);
    // ---- the head: the boar's long wedge forward and low, the disc of the snout, the tusks up out of the jaw,
    // the small eye, the ears up and back
    const hx = shX + 9 + fours * 4, hy = shH + 2 - fours * 2, snoutL = 10;
    RS.poly(B, [Pt(hx - 6, hy + 8), Pt(hx + 3, hy + 7), Pt(hx + snoutL, hy + 2), Pt(hx + snoutL, hy - 4), Pt(hx + 3, hy - 7), Pt(hx - 6, hy - 3)], (x, y) => { const lx = (x - C) * f - hx, l = 0.45 - (base - y - hy) * -0.03 + lx * 0.005 + PAL.bayer(x, y) * 0.12; return RS.shade(lx > 7 ? SNOUT : BR, Math.min(0.85, l), x, y); });
    RS.disc(B, Pt(hx + snoutL + 0.5, hy - 1), 1.6 * KS, 3 * KS, SNOUT, 0.15, true); B.put(...Pt(hx + snoutL + 1, hy - 2), SNOUT[0]); B.put(...Pt(hx + snoutL + 1, hy), SNOUT[0]);
    { const t0 = Pt(hx + 6, hy - 4), pts = [t0]; let a = 0.2; for (let k = 1; k < 7; k++) { a += 0.32; pts.push([t0[0] + f * Math.cos(-a + 0.6) * k * 1.3 * KS * 0.7, t0[1] - Math.sin(a) * k * 1.1 * KS]); } for (let k = 0; k + 1 < pts.length; k++) RS.seg(B, pts[k], pts[k + 1], 1.4 - k * 0.15, 1.2 - k * 0.15, TUSK, 0.3, { rim: false }); }
    B.put(...Pt(hx + 2, hy + 2), e.state === "charge" || mane > 0.6 ? [255, 60, 40] : [120, 20, 14]);
    RS.poly(B, [Pt(hx - 3, hy + 7), Pt(hx - 9, hy + 16), Pt(hx + 1, hy + 8)], (x, y) => RS.shade(BR, 0.45, x, y)); RS.poly(B, [Pt(hx - 3, hy + 8), Pt(hx - 7, hy + 13), Pt(hx - 1, hy + 8)], (x, y) => [120, 70, 64]);
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY);
    shadow(ctx, x, y, 20, 6, 0.4);
    B.draw(ctx, x, y - B.H / 2 + 10);
    if (e.state === "paw" || e.state === "squealW" || e.state === "hookW" && e.st < 0.2) telegraph(ctx, x, y - 64, t);
  };

  // ================================================================== the green lady
  const MOSS = [[10, 22, 12], [18, 38, 20], [30, 60, 30], [48, 86, 40], [76, 116, 56], [112, 150, 80]];
  const LIMU = [[8, 26, 22], [14, 44, 34], [24, 66, 46], [40, 94, 60]];
  const SKIN = [[60, 84, 70], [108, 134, 112], [160, 184, 160], [206, 222, 200]];
  ST.greenlady.hp = 300; ST.greenlady.barY = 72;
  const glAI0 = AI.greenlady;
  AI.greenlady = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x);
    e.lean = (e.lean || 0) + ((e.moving ? Math.max(-1, Math.min(1, Math.cos(toP) * 0.6)) : 0) - (e.lean || 0)) * Math.min(1, dt * 2);
    if (st === "lashW") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 4); e.lx = P.x; e.ly = P.y; e.lash = -sm(u / 0.55) * 0.3; if (u > 0.6) { e.state = "lash"; e.st = 0; e.hitSet = {}; sfx(api, "whoosh"); } return; }
    if (st === "lash") { const k = u < 0.18 ? sm(u / 0.18) : Math.max(0, 1 - (u - 0.4) / 0.4); e.lash = k; for (let s = 16; s < 16 + k * 120; s += 10) { const hx = e.x + Math.cos(e.aim) * s, hy = e.y - 10 + Math.sin(e.aim) * s * 0.8; for (const q of E.alive || []) { if (e.hitSet[q.isRemote ? "r" + q.slot : "l"]) continue; if (Math.hypot(q.x - hx, q.y - 8 - hy) < 11 && q._api.hurt(1, e.x, e.y, "hair")) { e.hitSet[q.isRemote ? "r" + q.slot : "l"] = 1; if (!q.isRemote) q.stoneT = Math.max(q.stoneT || 0, 0.6); } } } if (u > 0.85) { e.lash = 0; e.state = "drift"; e.st = 0; e.cd = rnd(1.4, 2.2); } return; }
    if ((st === "idle" || st === "drift") && e.cd <= 0 && d > 40 && d < 140 && Math.random() < 0.35) { e.state = "lashW"; e.st = 0; e.aim = toP; sfx(api, "inhale"); return; }
    glAI0.call(this, e, dt, t, P, L, api, d);
    // she leaves the ground wet where she goes
    if (e.sink < 0.5 && Math.random() < dt * 3) L.fx.push({ kind: "glwet", x: e.x + rnd(-6, 6), y: e.y + rnd(-2, 3), t: 0, dur: 4 });
  };
  E.FX.glwet = { draw(ctx, r, ox, oy) { const u = r.t / r.dur; VX.pool(ctx, r.x - ox, r.y - oy, 7, u, ["#0a1410", "#122018", "#1a2e22", "#2a4a36", "#6a9a80"], (r.x | 0) % 7); } };
  E.DRAW.greenlady = (e, ctx, ox, oy, t, g, introY, fl) => {
    const B = RS.buf(e, "_gl", 120, 150); B.clear(); B.fl = fl;
    const C = B.C, base = B.H - 8, sk = e.sink || 0, f = e.face || 1, lean = (e.lean || 0) * 3, H = Math.round(64 * (1 - sk)), sway = Math.sin(t * 1.1) * 1.5;
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY);
    // the moss patch reaching up under you (the reach), as before
    if (e.state === "reachW" || e.state === "drag") { const X = Math.round(e.mx - ox), Y = Math.round(e.my - oy), u = Math.min(1, e.st / 1); for (let k = 0; k < 22; k++) { const a = k / 22 * TAU, r = 18 * (e.state === "drag" ? 1 : u); ctx.fillStyle = k % 2 ? "#2a5a2a" : "#4a8a3a"; for (let j = 0; j < 4 + u * 5; j++) ctx.fillRect(Math.round(X + Math.cos(a) * r * (1 - j * 0.08)), Math.round(Y + Math.sin(a) * r * 0.5 - j), 1, 1); } }
    shadow(ctx, x, y, 12, 4, 0.4);
    if (H <= 3) { for (let k = 0; k < 8; k++) { ctx.fillStyle = k % 2 ? "#2a5a2a" : "#3a6a2a"; ctx.fillRect(x - 10 + k * 3, y - 2 - (k % 3), 2, 2); } return; }
    const top = base - H;
    // ---- the body: gaunt, tall, a long wrapped shape (shoulders narrow, the skirt of moss spreading to the ground)
    const sh = [C + lean + sway * 0.5, top + 12], hipY = top + H * 0.5;
    RS.poly(B, [[sh[0] - 5, sh[1]], [sh[0] + 5, sh[1]], [C + 7 + lean * 0.5, hipY], [C + 11, base], [C - 11, base], [C - 7 + lean * 0.5, hipY]], (px, py) => { const v = (py - top) / H, n = K.noise(px * 0.35, py * 0.12 + t * 0.2); return RS.shade(MOSS, 0.32 + (C - px) * 0.012 + n * 0.25 - v * 0.1, px, py); });
    // the arms: long and thin, the fingers longer, reaching when she reaches or lashes
    const reach = e.state === "reachW" || e.state === "drag" ? 1 : 0, lashK = Math.max(0, e.lash || 0);
    for (const near of [false, true]) {
      const s2 = near ? 1 : -1, root = [sh[0] + s2 * 4, sh[1] + 2], hand = reach ? [root[0] + f * 16, root[1] + 10 - (near ? 2 : 0)] : [root[0] + s2 * 3 + sway, root[1] + 26], el = RS.ik2(root, hand, 13, 14, near ? f : -f);
      RS.seg(B, root, el, 1.6, 1.3, SKIN, near ? 0 : -0.3); RS.seg(B, el, hand, 1.3, 1, SKIN, near ? 0 : -0.3);
      for (let k = 0; k < 4; k++) { const a = (reach ? (f > 0 ? 0 : Math.PI) : Math.PI / 2) + (k - 1.5) * 0.25, L2 = 5 + (k % 2); RS.seg(B, hand, [hand[0] + Math.cos(a) * L2, hand[1] + Math.sin(a) * L2], 0.6, 0.4, SKIN, near ? 0.1 : -0.2, { rim: false }); }
    }
    // ---- the head (small, bowed), then the hair over it: long wet strands of black-green, hanging to her waist,
    // simulated; when she wails it parts on the face
    const head = [C + lean + sway, top + 6];
    RS.disc(B, head, 4, 5, SKIN, 0, true);
    const wailing = e.state === "wail" || e.state === "wailW", part = wailing ? 1 : 0;
    if (wailing) { B.put(head[0] - 1.5, head[1], [8, 10, 8]); B.put(head[0] + 1.5, head[1], [8, 10, 8]); for (let k = 0; k < 3; k++) B.put(head[0], head[1] + 2 + k, [10, 8, 10]); }
    // simulated strands: the hair (from the crown) and the hanging moss and limu (from the shoulders and sides)
    const dt = 1 / 60, roots = [], hroots = [];
    for (let k = 0; k < 12; k++) { const a = (k / 11 - 0.5) * 2; hroots.push([head[0] + a * 4 + (part ? Math.sign(a || 1) * 3 : 0), head[1] - 4 + Math.abs(a) * 2]); }
    for (let k = 0; k < 14; k++) { const a = k / 13, side = k % 2 ? 1 : -1; roots.push([C + side * (4 + a * 7) + lean * (1 - a), top + 12 + a * H * 0.5]); }
    // the lash: the hair streams out along the line toward you
    const wind = (e.moving ? -f * 120 : 0) + Math.sin(t * 0.7) * 60;
    e._hair = RS.strands(e._hair || [], hroots.map((p) => [p[0] + x - C, p[1] + y - base]), 9, 3.2 + lashK * 11, dt, { g: lashK > 0.05 ? 0 : 220, drag: 4, wind });
    e._moss = RS.strands(e._moss || [], roots.map((p) => [p[0] + x - C, p[1] + y - base]), 8, Math.max(2, H / 14), dt, { g: 260, drag: 5, wind: wind * 0.6 });
    const toB = (p) => [p.x - x + C, p.y - y + base];
    for (let k = 0; k < e._moss.length; k++) { const S2 = e._moss[k]; for (let i = 0; i + 1 < S2.length; i++) { const a = toB(S2[i]), b2 = toB(S2[i + 1]); if (b2[1] > base + 1) continue; RS.seg(B, a, b2, 1.3 - i * 0.08, 1.1 - i * 0.08, k % 3 ? MOSS : LIMU, 0.05 - i * 0.03, { rim: false }); } }
    for (let k = 0; k < e._hair.length; k++) {
      const S2 = e._hair[k];
      if (lashK > 0.05) { const tx0 = (e.lx !== undefined ? e.lx : e.x + Math.cos(e.aim) * 100) - ox, ty0 = (e.ly !== undefined ? e.ly - 12 : e.y) - oy + introY, a = Math.atan2(ty0 - S2[0].y, tx0 - S2[0].x) + (k - 5.5) * 0.035, ca = Math.cos(a), sa = Math.sin(a), sl = 3.2 + lashK * 11; for (let i = 1; i < S2.length; i++) { const wv = Math.sin(t * 22 + k * 0.9 + i * 0.8) * (1 + i * 0.5), tx = S2[0].x + ca * i * sl - sa * wv, ty = S2[0].y + sa * i * sl + ca * wv; S2[i].x += (tx - S2[i].x) * 0.35; S2[i].y += (ty - S2[i].y) * 0.35; } }
      for (let i = 0; i + 1 < S2.length; i++) { const a = toB(S2[i]), b2 = toB(S2[i + 1]); RS.seg(B, a, b2, lashK > 0.05 ? 0.55 : 0.9, lashK > 0.05 ? 0.45 : 0.7, [[4, 8, 6], [8, 16, 12], [16, 30, 22], [30, 52, 38]], 0.1 - i * 0.04, { rim: false }); }
    }
    // a wet sheen down her, drips falling from the moss
    for (let k = 0; k < 5; k++) { const sx = C - 6 + k * 3 + lean * 0.5, sy = top + 16 + ((t * 18 + k * 13) % (H - 18)); B.blend(sx, sy, [180, 230, 200], 0.6); }
    B.draw(ctx, x, y - B.H / 2 + 8);
    if (Math.random() < 0.25) Combat.addPart({ x: e.x + rnd(-8, 8), y: e.y - rnd(4, H * 0.6), vx: 0, vy: 20, g: 300, life: 0.4, col: "#6ab08a", size: 1, kind: "spark" });
    if (g) glow(g, x, y - H / 2, 34, "120,210,150", 0.16);
    if (e.state === "wailW" || e.state === "reachW" || e.state === "lashW") telegraph(ctx, x, y - H - 16, t);
    if (e.state === "lashW") { const u = Math.min(1, e.st / 0.6), ca = Math.cos(e.aim), sa = Math.sin(e.aim); for (let s = 16; s < 16 + 120 * u; s += 4) { ctx.fillStyle = `rgba(60,140,90,${0.25 + u * 0.4})`; ctx.fillRect(Math.round(x + ca * s), Math.round(y - 10 + sa * s * 0.8), 2, 1); } }
  };
  const nGL = E.NET.greenlady; E.NET.greenlady = { ser: (q, o) => { nGL.ser(q, o); o.ln = r2(q.lean); o.ls = r2(q.lash); o.am = r2(q.aim); }, app: (e, o) => { nGL.app(e, o); e.lean = o.ln; e.lash = o.ls; e.aim = o.am; } };
  E.NET.hogman = { ser: (q, o) => { o.mn = r2(q.mane); o.fo = r2(q.fours); o.gp = r2(q.gp); o.hk = r2(q.hook); o.am = r2(q.aim); }, app: (e, o) => { e.mane = o.mn; e.fours = o.fo; e.gp = o.gp; e.hook = o.hk; e.aim = o.am; } };

  // ================================================================== the wall spider (a huntsman)
  // TRUTH: a huntsman spider (Heteropoda), the size of a man: flat, so it lives in cracks in the walls; its legs
  //   splay out to the SIDES like a crab's (laterigrade), long and hairy, the front pairs reaching forward, the back
  //   pairs back; it runs in bursts faster than you can follow, then freezes; two alternating sets of four legs.
  //   A cephalothorax with grooves radiating from its centre, a row of eyes at the front, the chelicerae and
  //   their fangs; an oval abdomen striped with chevrons (glowing teal down here in the dark). Seen from above.
  // FIGHT: it drops on its thread when you pass under; the REAR and BITE (forelegs up, fangs out, a lunge); the
  //   WEB spat in three; new: the AMBUSH (a burst sideways round you, faster than a run, then a bite from the
  //   flank). Killed, its brood pours out of the split abdomen.
  const SPI = [[10, 8, 14], [22, 16, 28], [36, 28, 44], [54, 44, 62], [80, 68, 88], [110, 98, 118]];
  const SHIP = [[2, 3], [0, 4], [-2, 4], [-4, 3]], SREST = [[13, 15], [4, 19], [-6, 19], [-15, 14]];
  const wsAI0 = AI.wallspider, msAI0 = AI.minispider;
  function spiderSim(e, dt, sc) {
    // the heading follows where it moves; the legs plant and step in alternating sets
    if (e._px !== undefined) { const dx = e.x - e._px, dy = e.y - e._py; if (Math.hypot(dx, dy) > 0.15) { const a = Math.atan2(dy, dx); e.va = (e.va || 0) + angDiff(a, e.va || 0) * Math.min(1, dt * 10); e.gp2 = (e.gp2 || 0) + Math.hypot(dx, dy) / (11 * sc); } }
    e._px = e.x; e._py = e.y; if (!e.feet2) e.feet2 = [];
    const c = Math.cos(e.va || 0), s2 = Math.sin(e.va || 0), cyc = (e.gp2 || 0) % 1;
    for (let k = 0; k < 4; k++) for (const sd of [1, -1]) {
      const i = k * 2 + (sd > 0 ? 0 : 1), set = (k + (sd > 0 ? 0 : 1)) % 2, R = SREST[k];
      const tx = e.x + (R[0] * c - sd * R[1] * s2) * sc, ty = e.y + (R[0] * s2 + sd * R[1] * c) * sc;
      let F = e.feet2[i]; if (!F) F = e.feet2[i] = { x: tx, y: ty, sw: 0 };
      const far = Math.hypot(tx - F.x, ty - F.y);
      if (F.sw > 0) { F.sw = Math.min(1, F.sw + dt * 12); const k2 = sm(F.sw); F.x = F.sx + (tx - F.sx) * k2; F.y = F.sy + (ty - F.sy) * k2; F.lift = Math.sin(F.sw * Math.PI) * 3 * sc; if (F.sw >= 1) F.sw = 0; }
      else if ((((set === 0) === (cyc < 0.5)) && far > 3 * sc) || far > 12 * sc) { F.sw = 0.001; F.sx = F.x; F.sy = F.y; }
    }
  }
  AI.wallspider = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x);
    if (st === "ambush") {
      // round your flank in a burst
      e.dir = e.dir || 1; e.ang = (e.ang || 0) + e.dir * dt * 4.2; const R = 46, gx = P.x + Math.cos(e.ang) * R, gy = P.y + Math.sin(e.ang) * R * 0.8, dx = gx - e.x, dy = gy - e.y, dd = Math.hypot(dx, dy) || 1;
      e.moving = tryMove(e, dx / dd * Math.min(dd, 330 * dt), dy / dd * Math.min(dd, 330 * dt)); spiderSim(e, dt, 1.5);
      if (u > 0.55) { e.state = "rear"; e.st = 0.25; e.aim = toP; sfx(api, "hiss"); }
      return;
    }
    if (st === "stalk" && e.cd <= 0 && d > 50 && d < 130 && Math.random() < 0.4) { e.state = "ambush"; e.st = 0; e.ang = Math.atan2(e.y - P.y, e.x - P.x); e.dir = Math.random() < 0.5 ? 1 : -1; sfx(api, "skitter"); return; }
    wsAI0.call(this, e, dt, t, P, L, api, d); spiderSim(e, dt, 1.5);
    if (e.state === "rear" || e.state === "spitW") e.va = (e.va || 0) + angDiff(e.aim || toP, e.va || 0) * Math.min(1, dt * 8);
  };
  AI.minispider = function (e, dt, t, P, L, api, d) { msAI0.call(this, e, dt, t, P, L, api, d); spiderSim(e, dt, 0.5); };
  function drawSpider(e, ctx, ox, oy, t, g, introY, fl, sc, key) {
    const S = Math.round(110 * sc + 20), B = RS.buf(e, key, S, S); B.clear(); B.fl = fl;
    const C = B.C, X0 = e.x, Y0 = e.y, z = e.z || 0, va = e.va || 0, c = Math.cos(va), s2 = Math.sin(va), SQ2 = 0.66, rear = e.state === "rear" ? Math.min(1, e.st / 0.35) : e.state === "bite" ? 1 - Math.min(1, e.st / 0.25) : 0;
    const pj = (x, y, h) => [C + (x - X0), C + (y - Y0) * SQ2 - h];
    const bp = (u, v, h) => pj(X0 + (u * c - v * s2) * sc, Y0 + (u * s2 + v * c) * sc, h * sc);
    // the legs: femur up to a high knee, then down and out along the ground, hairy
    const legs = [];
    for (let k = 0; k < 4; k++) for (const sd of [1, -1]) {
      const F = e.feet2 && e.feet2[k * 2 + (sd > 0 ? 0 : 1)]; if (!F) continue;
      const hip = bp(SHIP[k][0], sd * SHIP[k][1], 4), foot = pj(F.x, F.y, (F.lift || 0) + (k === 0 ? rear * 12 * sc : 0)), mid = [(hip[0] + foot[0]) / 2, (hip[1] + foot[1]) / 2 - (7 + k * 0.5) * sc];
      legs.push({ hip, mid, foot, depth: F.y, sd, k });
    }
    legs.sort((a, b) => a.depth - b.depth);
    const drawLeg = (l) => { RS.seg(B, l.hip, l.mid, 1.7 * sc, 1.4 * sc, SPI, 0.1); RS.seg(B, l.mid, l.foot, 1.3 * sc, 0.6 * sc, SPI, 0.15); for (let k2 = 0; k2 < 6; k2++) { const f2 = k2 / 6, px = l.mid[0] + (l.foot[0] - l.mid[0]) * f2, py = l.mid[1] + (l.foot[1] - l.mid[1]) * f2; B.put(px + 1, py - 1, SPI[3]); } B.put(l.mid[0], l.mid[1], [70, 200, 190]); };
    for (const l of legs) if (l.depth <= Y0) drawLeg(l);
    // the abdomen: an oval behind, chevrons glowing teal, hairs on its rim
    const ab = bp(-11, 0, 5), abR = 8.5 * sc, abR2 = 6.5 * sc;
    for (let yy = -abR; yy <= abR; yy += 0.5) for (let xx = -abR; xx <= abR; xx += 0.5) {
      const lu = (xx * c + yy / SQ2 * s2) / abR, lv = (-xx * s2 + yy / SQ2 * c) / abR2; const q = lu * lu + lv * lv; if (q > 1) continue;
      let col = RS.shade(SPI, 0.5 - yy / abR * 0.25 - xx / abR * 0.15 - q * 0.3, ab[0] + xx, ab[1] + yy);
      const chev = Math.abs(Math.abs(lv) * 0.9 - (lu + 1) * 0.5 % 0.34 * 2.2 + 0.1) < 0.09 && lu < 0.6;   // the chevrons
      if (chev) col = Math.sin(t * 3 + lu * 6) > -0.2 ? [90, 230, 220] : [50, 150, 150];
      if (q > 0.85 && K.hash2(Math.round(xx * 2), Math.round(yy * 2), 3) > 0.6) col = SPI[4];
      B.put(ab[0] + xx, ab[1] + yy, col);
    }
    // the cephalothorax: rounder, with grooves radiating from a central pit; the eyes at its front; fangs
    const ce = bp(2, 0, 6), cR = 6.5 * sc;
    for (let yy = -cR; yy <= cR; yy += 0.5) for (let xx = -cR; xx <= cR; xx += 0.5) { const q = (xx * xx + (yy / SQ2) * (yy / SQ2)) / (cR * cR); if (q > 1) continue; const a = Math.atan2(yy / SQ2, xx); let col = RS.shade(SPI, 0.6 - yy / cR * 0.3 - xx / cR * 0.15 - q * 0.25, ce[0] + xx, ce[1] + yy); if (Math.abs(Math.sin(a * 4)) < 0.12 && q > 0.12) col = SPI[1]; if (q < 0.04) col = SPI[0]; B.put(ce[0] + xx, ce[1] + yy, col); }
    for (let k = 0; k < 8; k++) { const ev = (k % 4 - 1.5) * 1.4, eu = 6 + (k < 4 ? 0 : 1.2), p = bp(eu, ev, 7); B.put(p[0], p[1], (Math.sin(t * 2 + k) > 0.6 ? [230, 255, 250] : [140, 230, 220])); }
    for (const sd of [1, -1]) { const p0 = bp(8, sd * 1.6, 6), p1 = bp(10.5 + rear * 2, sd * 1.2, 4 - rear * 2); RS.seg(B, p0, p1, 1.4 * sc, 0.9 * sc, SPI, 0.2); B.put(p1[0], p1[1] + 1, [220, 210, 196]); }
    for (const l of legs) if (l.depth > Y0) drawLeg(l);
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY);
    if (e.hang > 0) { ctx.fillStyle = "rgba(200,220,230,0.5)"; ctx.fillRect(x, Math.round(y - z - 130), 1, 120); }
    shadow(ctx, x, y, 18 * sc * (1 - z / 160), 6 * sc * (1 - z / 160), 0.4);
    B.draw(ctx, x, y - z);
    if (g) glow(g, x - Math.cos(va) * 14 * sc, y - z - 4, 26 * sc, "110,240,230", 0.3);
  }
  E.DRAW.wallspider = (e, ctx, ox, oy, t, g, introY, fl) => { drawSpider(e, ctx, ox, oy, t, g, introY, fl, 1.5, "_sp"); if (e.state === "rear" || e.state === "spitW" || e.state === "ambush" && e.st < 0.15) telegraph(ctx, Math.round(e.x - ox), Math.round(e.y - oy - (e.z || 0) - 34), t); };
  E.DRAW.minispider = (e, ctx, ox, oy, t, g, introY, fl) => drawSpider(e, ctx, ox, oy, t, null, introY, fl, 0.5, "_sp");
  const nWS = E.NET.wallspider; E.NET.wallspider = { ser: (q, o) => { if (nWS) nWS.ser(q, o); o.va = r2(q.va); o.g2 = r2(q.gp2); o.hg = r2(q.hang); o.z = r2(q.z); }, app: (e, o) => { if (nWS) nWS.app(e, o); e.va = o.va; e.gp2 = o.g2; e.hang = o.hg; e.z = o.z; }, tick: (e, dt) => spiderSim(e, dt || 1 / 60, 1.5) };

  // ================================================================== the Void-Wake Stalker (a harvestman)
  // TRUTH: a harvestman (Opiliones, "daddy longlegs"), grown tall as a hut: a small fused body slung between eight
  //   impossibly long, thin legs whose knees stand high above it, each leg three long segments; it walks with the
  //   legs rippling, the body bobbing and swaying on them; on top of the body a turret with two eyes (here a pale
  //   face with no mouth, two dark slots). Down here it is dark violet, and where it has been the world is pulled
  //   sideways (its wake).
  // FIGHT: the wake drags your feet; the IMPALE (a foreleg lifts high and stabs down where you stand); the DASH
  //   through you; the FOLD (it folds into its wake and steps out behind you); new: the CAGE (its legs come down in
  //   a ring round you, then the tips stab inward; get out before the ring closes).
  const VO = [[6, 4, 12], [16, 10, 28], [30, 20, 50], [50, 36, 80], [80, 64, 120], [120, 104, 170]];
  const vsAI0 = AI.voidstalker;
  AI.voidstalker = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x);
    if (st === "cageW") { e.cx = e.cx ?? P.x; e.cy = e.cy ?? P.y; e.cage = sm(u / 0.8); if (u > 0.95) { e.state = "cage"; e.st = 0; e.hitSet = {}; sfx(api, "slash"); Combat.shake = Math.min(1, Combat.shake + 0.25); } return; }
    if (st === "cage") { e.cage = 1 - sm(Math.max(0, u - 0.2) / 0.4); if (u < 0.15) for (const q of E.alive || []) { const k = q.isRemote ? "r" + q.slot : "l"; if (e.hitSet[k]) continue; if (Math.hypot(q.x - e.cx, (q.y - e.cy) / 0.7) < 30 && q._api.hurt(2, e.cx, e.cy, "claw")) e.hitSet[k] = 1; } if (u > 0.7) { e.state = "glide"; e.st = 0; e.cd = rnd(1.4, 2); e.cx = undefined; e.cage = 0; } return; }
    if (st === "glide" && e.cd <= 0 && d < 120 && d > 30 && Math.random() < 0.3) { e.state = "cageW"; e.st = 0; e.cx = P.x; e.cy = P.y; sfx(api, "inhale"); return; }
    vsAI0.call(this, e, dt, t, P, L, api, d);
    e.gp3 = (e.gp3 || 0) + dt * (e.state === "dash" ? 6 : 1.6);
  };
  E.DRAW.voidstalker = (e, ctx, ox, oy, t, g, introY, fl) => {
    // the wake (as before): violet chevrons opening back from where it passed
    for (let i = 1; i < e.wake.length; i++) { const w = e.wake[i], k = 1 - (t - w.t) / 4, s3 = (t - w.t) * 10; if (k <= 0) continue; for (const sd of [-1, 1]) { const a = w.a + Math.PI + sd * 0.55; ctx.fillStyle = `rgba(160,130,255,${0.35 * k})`; ctx.fillRect(Math.round(w.x - ox + Math.cos(a) * s3), Math.round(w.y - oy + Math.sin(a) * s3 * 0.6), 2, 1); } }
    const al = 1 - (e.fade || 0); if (al <= 0.02) return;
    const B = RS.buf(e, "_vs", 200, 170); B.clear(); B.fl = fl;
    const C = B.C, base = B.H - 30, x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), gp = (e.gp3 || 0) * TAU, f = e.face || 1;
    const bob = Math.sin(gp * 2) * 2 + Math.sin(t * 1.3) * 1.5, bodyH = 44 + bob, body = [C + Math.sin(t * 0.9) * 2, base - bodyH];
    // eight legs radiating: hip at the body, the knee high above, the foot far out on the ground (in the cage, the
    // feet ring round you)
    const legs = [];
    for (let k = 0; k < 8; k++) {
      const a0 = (k / 8) * TAU + 0.2, ph = gp + k * 1.7, lift = Math.max(0, Math.sin(ph)) * 6, reach = 44 + (k % 2) * 6;
      let fx = C + Math.cos(a0) * reach + Math.cos(ph) * 4, fy = base + Math.sin(a0) * reach * 0.5 - lift;
      if (e.cage > 0 && e.cx !== undefined) { const cxs = e.cx - e.x + C, cys = (e.cy - e.y) * 1 + base, r = 34 * (1 - e.cage * 0.15) + (1 - e.cage) * 40; fx = fx + (cxs + Math.cos(a0) * r - fx) * e.cage; fy = fy + (cys + Math.sin(a0) * r * 0.55 - fy) * e.cage; }
      if (k === 1 && (e.state === "windSlash" || e.state === "slash")) { const sl = e.state === "slash" ? 1 : 0; fx = C + f * (28 + sl * 6); fy = base - (sl ? 0 : 30); }
      const hip = [body[0] + Math.cos(a0) * 4, body[1] + Math.sin(a0) * 2], knee = [(hip[0] + fx) / 2 + Math.cos(a0) * 4, Math.min(hip[1], fy) - 30 - (k % 3) * 4];
      legs.push({ hip, knee, foot: [fx, fy], back: Math.sin(a0) < 0 });
    }
    const drawLeg = (l) => { RS.seg(B, l.hip, l.knee, 1.2, 0.9, VO, l.back ? -0.2 : 0.1); RS.seg(B, l.knee, l.foot, 0.9, 0.5, VO, l.back ? -0.25 : 0.05); B.put(l.knee[0], l.knee[1], [170, 150, 230]); };
    for (const l of legs) if (l.back) drawLeg(l);
    // the body: a small dark oval, the turret on it with the pale face
    RS.disc(B, body, 7, 5, VO, 0.1, true);
    for (let k = 0; k < 5; k++) B.put(body[0] - 4 + k * 2, body[1] + 1, [90, 70, 150]);
    RS.disc(B, [body[0] + f, body[1] - 6], 3.5, 4.5, [[120, 112, 136], [170, 162, 186], [210, 204, 222], [236, 232, 244]], 0.15, true);
    B.put(body[0] + f - 1, body[1] - 6, [10, 6, 20]); B.put(body[0] + f + 1, body[1] - 6, [10, 6, 20]); B.put(body[0] + f - 1, body[1] - 5, [10, 6, 20]); B.put(body[0] + f + 1, body[1] - 5, [10, 6, 20]);
    for (const l of legs) if (!l.back) drawLeg(l);
    ctx.globalAlpha = al; shadow(ctx, x, y, 22, 7, 0.3); B.draw(ctx, x, y - B.H / 2 + 30); ctx.globalAlpha = 1;
    if (g) glow(g, x, y - bodyH, 40, "140,110,255", 0.25 * al);
    if (e.state === "windSlash" || e.state === "windDash" || e.state === "cageW") telegraph(ctx, x, y - bodyH - 20, t);
    if (e.state === "cageW" && e.cx !== undefined) { const X = e.cx - ox, Y = e.cy - oy, u = e.cage || 0; for (let k = 0; k < 40; k++) { if (k % 2) continue; const a = k / 40 * TAU; ctx.fillStyle = `rgba(170,140,255,${0.25 + u * 0.5})`; ctx.fillRect(Math.round(X + Math.cos(a) * 30), Math.round(Y + Math.sin(a) * 21), 2, 1); } }
  };
  const nVS = E.NET.voidstalker; E.NET.voidstalker = { ser: (q, o) => { nVS.ser(q, o); o.g3 = r2(q.gp3); o.cg = r2(q.cage); if (q.cx !== undefined) { o.cx = Math.round(q.cx); o.cy = Math.round(q.cy); } }, app: (e, o) => { nVS.app(e, o); e.gp3 = o.g3; e.cage = o.cg; e.cx = o.cx; e.cy = o.cy; } };

  // ================================================================== the aikanaka (a man-eater)
  // TRUTH: the ʻaikanaka of the old stories, man-eaters: a man grown huge and wrong (half again your height and
  //   twice as broad), bow-legged under his weight, long-armed, a gut and a barrel chest, grey-brown skin smeared
  //   with ash in the old chevrons of his kind, a necklace of human teeth, wild black hair, a heavy jaw that
  //   hangs open; a war club of koa edged with shark's teeth. He walks heavily, the club dragging.
  // FIGHT: the OVERHEAD (the club raised high, then down: the floor cracks); the LUNGE to seize you (held at his
  //   side; roll free) and now he EATS (the second bite heals him); the THROWN STONE.
  const AK = [[28, 22, 22], [52, 42, 38], [80, 66, 58], [112, 94, 82], [146, 124, 106], [176, 156, 136]];
  const akAI0 = AI.aikanaka;
  AI.aikanaka = function (e, dt, t, P, L, api, d) {
    const prevSt = e.state, q = e.held;
    akAI0.call(this, e, dt, t, P, L, api, d);
    if (prevSt === "hold" && e.state !== "hold" && q && !q.rolling && !q.dead && e.st === 0) { e.hp = Math.min(e.max, e.hp + e.max * 0.1); for (let k = 0; k < 10; k++) Combat.addPart({ x: e.x + rnd(-8, 8), y: e.y - 40, vx: rnd(-20, 20), vy: rnd(-40, -10), g: 60, life: 0.7, col: k % 2 ? "#c83a3a" : "#ff8a7a", size: 1, kind: "spark" }); L.banner = L.banner || null; }
    if (e.moving) e.gp = (e.gp || 0) + dt * 1.2;
  };
  E.DRAW.aikanaka = (e, ctx, ox, oy, t, g, introY, fl) => {
    const B = RS.buf(e, "_ak", 150, 150); B.clear(); B.fl = fl;
    const f = e.face || 1, C = B.C, base = B.H - 10, gp = e.gp || 0, mv = e.moving ? 1 : 0, br = Math.sin(t * 2) * 0.7;
    const crouch = e.state === "crouch" ? 6 : e.state === "lunge" ? 4 : 0, Pt = (lx, ly) => [C + lx * f, base - ly];
    const hipH = 30 - crouch, shH = 60 - crouch + br, hip = Pt(-2, hipH), sh = Pt(3, shH);
    const leg = (near, ph) => { const [sx, lift] = RS.stepFoot(ph, 6, 4); const foot = Pt((near ? 4 : -6) + sx * mv, lift * mv), root = Pt(near ? 3 : -5, hipH), knee = RS.ik2(root, foot, 17, 16, -f); const lit = near ? 0.05 : -0.25; RS.seg(B, root, knee, 6, 4.6, AK, lit); RS.seg(B, knee, foot, 4.6, 3.6, AK, lit); RS.disc(B, [foot[0] + f * 2, foot[1]], 4, 2, AK, lit - 0.1, true); };
    leg(false, gp + 0.5);
    // the far arm
    const armR = (near) => [sh[0] + f * (near ? 6 : -6), sh[1] + 4];
    { const r0 = armR(false), hand = Pt(-10 + Math.sin(gp * TAU) * 3 * mv, shH - 30), el = RS.ik2(r0, hand, 16, 15, -f); RS.seg(B, r0, el, 4.6, 4, AK, -0.3); RS.seg(B, el, hand, 4, 3.4, AK, -0.35); RS.disc(B, hand, 3.6, 3, AK, -0.3, true); }
    leg(true, gp);
    // the body: a barrel and a gut, leaning forward; the ash chevrons; the malo
    RS.poly(B, [Pt(-14, hipH + 4), Pt(-16, hipH + 22), Pt(-10, shH + 6), Pt(12, shH + 8), Pt(18, shH - 6), Pt(16, hipH + 12), Pt(10, hipH - 2), Pt(-10, hipH - 2)], (x, y) => { const lx = (x - C) * f, ly = base - y; const l = 0.42 - lx * 0.008 + (ly - hipH) * 0.006 + PAL.bayer(x, y) * 0.1 + (Math.abs(lx - 4) < 9 && ly > hipH + 2 && ly < hipH + 16 ? 0.08 : 0); let c = RS.shade(AK, l, x, y); for (let k = 0; k < 3; k++) { const cy = shH - 8 - k * 7; if (Math.abs(ly - (cy - Math.abs(lx - 2) * 0.55)) < 0.8 && Math.abs(lx - 2) < 10) c = [200, 192, 176]; } return c; });
    RS.poly(B, [Pt(-14, hipH + 4), Pt(14, hipH + 4), Pt(12, hipH - 6), Pt(4, hipH - 14), Pt(-12, hipH - 6)], (x, y) => RS.shade([[24, 14, 10], [46, 26, 18], [70, 40, 26], [96, 58, 38]], 0.5 + ((x + y) % 4 === 0 ? 0.2 : 0), x, y));
    for (let k = 0; k < 9; k++) { const a = Math.PI * (0.15 + k / 8 * 0.7), p = [sh[0] + f * (2 + Math.cos(a) * 9), sh[1] + 2 + Math.sin(a) * 5]; B.put(p[0], p[1], [240, 232, 214]); B.put(p[0], p[1] + 1, [200, 190, 170]); }
    // the head: sunk between the shoulders, the jaw hanging, the wild hair
    const hd = Pt(8, shH + 9 + (e.state === "lunge" ? -4 : 0)), held = e.state === "hold" || e.state === "lunge";
    RS.disc(B, hd, 7, 7.5, AK, 0.1, true);
    RS.poly(B, [[hd[0] - f * 2, hd[1] + 2], [hd[0] + f * 7, hd[1] + 1], [hd[0] + f * 6, hd[1] + 6 + (held ? 3 : 1)], [hd[0] - f * 1, hd[1] + 6]], (x, y) => RS.shade(AK, 0.35, x, y));
    for (let k = 0; k < 4; k++) B.put(hd[0] + f * (1 + k * 1.5), hd[1] + 2, [236, 228, 210]);
    B.put(hd[0] + f * 3, hd[1] - 2, held ? [255, 70, 50] : [200, 160, 110]); B.put(hd[0] + f * 5, hd[1] - 2, held ? [255, 70, 50] : [200, 160, 110]);
    RS.seg(B, [hd[0] + f * 1, hd[1] - 4], [hd[0] + f * 7, hd[1] - 4], 0.9, 0.7, AK, -0.3, { rim: false });
    for (let k = 0; k < 14; k++) { const a = Math.PI + k / 13 * Math.PI * 1.1 - 0.1, r0 = 6.5, p0 = [hd[0] - f * 1 + Math.cos(a) * r0, hd[1] - 1 + Math.sin(a) * r0], len = 3 + (k % 3) * 2; RS.seg(B, p0, [p0[0] + Math.cos(a) * len - f * 2, p0[1] + Math.sin(a) * len + 1], 1.2, 0.5, [[6, 4, 4], [16, 12, 12], [30, 24, 22], [50, 42, 40]], 0, { rim: false }); }
    // the near arm and the club: koa, edged with shark's teeth, raised and brought down
    const club = Math.max(0, e.club || 0), slam = e.state === "slam", ca = slam ? 0.85 : 0.55 + (-Math.PI / 2 - 0.75 - 0.55) * club, r0 = armR(true), hand = [r0[0] + f * Math.cos(ca) * 13, r0[1] + Math.sin(ca) * 13 + 6];
    const el = RS.ik2(r0, hand, 15, 14, f); RS.seg(B, r0, el, 5, 4.2, AK, 0.15); RS.seg(B, el, hand, 4.2, 3.6, AK, 0.1);
    const tip = [hand[0] + f * Math.cos(ca) * 30, hand[1] + Math.sin(ca) * 30 - (slam ? 0 : 6)]; RS.seg(B, hand, tip, 2.4, 4.6, [[40, 20, 10], [80, 44, 22], [120, 70, 36], [160, 100, 56]], 0.2);
    for (let k = 0; k < 7; k++) { const fr = 0.45 + k * 0.08, px = hand[0] + (tip[0] - hand[0]) * fr, py = hand[1] + (tip[1] - hand[1]) * fr, nx = -(tip[1] - hand[1]), ny = tip[0] - hand[0], nl = Math.hypot(nx, ny) || 1; for (const sd of [-1, 1]) B.put(px + nx / nl * 5 * sd, py + ny / nl * 5 * sd, [244, 238, 222]); }
    RS.disc(B, hand, 3.6, 3, AK, 0.1, true);
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY);
    shadow(ctx, x, y, 22, 7, 0.4); B.draw(ctx, x, y - B.H / 2 + 10);
    if (e.state === "raise" || e.state === "crouch" || e.state === "throwW") telegraph(ctx, x, y - 92, t);
  };
  E.NET.aikanaka = { ser: (q, o) => { o.cl = r2(q.club); o.gp = r2(q.gp); }, app: (e, o) => { e.club = o.cl; e.gp = o.gp; } };

  // ================================================================== THE MIRROR (the golem of black glass)
  // TRUTH: obsidian (volcanic glass), the stone the old ones polished into mirrors: black, glassy, breaking in
  //   curved conchoidal facets with razor edges, a sharp white specular where the light catches it. The golem is
  //   slabs of it held together by nothing: each part (the head, the chest slab, the arms, the legs) hovers a
  //   finger's breadth from the next with light in the gaps, and each settles a moment after the step (secondary
  //   motion). In its chest a pane polished to a mirror: your reflection in it, turning as you turn. Your
  //   strongest weapon in its hand, cut from the same glass.
  // FIGHT: it moves as your reflection across the chamber and swings your weapon back when you swing; new: the
  //   SHARD VOLLEY (it shrugs, and its edges fly off as splinters in a fan; when the mirror is broken they fly
  //   twice). Broken at half, it hunts you, chaining swings.
  const OB2 = [[4, 3, 10], [12, 10, 22], [24, 20, 38], [40, 34, 60], [64, 56, 92], [104, 96, 140], [200, 196, 232]];
  const mgAI0 = AI.mirrorgolem;
  AI.mirrorgolem = function (e, dt, t, P, L, api, d) {
    if (e.state === "shardW") { e.shrug = sm(e.st / 0.5); if (e.st > 0.55) { e.state = "shard"; e.st = 0; sfx(api, "glassBreak"); const n = e.broken ? 2 : 1; for (let r = 0; r < n; r++) for (let k = -3; k <= 3; k++) { const a = Math.atan2(P.y - e.y, P.x - e.x) + k * 0.18 + (r ? 0.09 : 0); L.shots.push({ kind: "glassshard", x: e.x, y: e.y - 30, vx: Math.cos(a) * (190 - r * 40), vy: Math.sin(a) * (190 - r * 40), t: -r * 0.2, life: 0.9, dmg: 1, r: 4, a }); } } return; }
    if (e.state === "shard") { e.shrug = Math.max(0, 1 - e.st / 0.3); if (e.st > 0.45) { e.state = e.broken ? "hunt" : "idle"; e.st = 0; } return; }
    if ((e.state === "idle" || e.state === "hunt") && e.cd <= 0 && d > 70 && Math.random() < 0.012 * 60 * dt) { e.state = "shardW"; e.st = 0; e.cd = rnd(1.6, 2.4); return; }
    mgAI0.call(this, e, dt, t, P, L, api, d);
    for (let k = 0; k < 6; k++) { e.bob = e.bob || [0, 0, 0, 0, 0, 0]; const want = e.moving ? Math.sin((e.gait || 0) + k * 0.9) * 2 : Math.sin(t * 1.5 + k) * 0.8; e.bob[k] += (want - e.bob[k]) * Math.min(1, dt * (4 + k)); }
  };
  E.SHOT_DRAW.glassshard = (ctx, s, x, y) => { if (s.t < 0) return; const ca = Math.cos(s.a), sa = Math.sin(s.a); for (let k = -4; k <= 4; k++) { ctx.fillStyle = k > 2 ? "#e8e4ff" : k > -2 ? "#5a4e8a" : "#1c172c"; ctx.fillRect(Math.round(x + ca * k), Math.round(y + sa * k * 0.8), k > 2 ? 1 : 2, 1); } };
  E.DRAW.mirrorgolem = (e, ctx, ox, oy, t, g, introY, fl) => {
    const B = RS.buf(e, "_mg", 160, 150); B.clear(); B.fl = fl;
    const f = e.face || 1, C = B.C, base = B.H - 10, bob = e.bob || [0, 0, 0, 0, 0, 0], sh = e.shrug || 0, br = e.broken;
    const Pt = (lx, ly) => [C + lx * f, base - ly];
    const sweep = (t * 0.5) % 1.8 - 0.4;               // the light sliding across the glass
    // a slab: a polygon of glass, its conchoidal facets each flat-shaded with a bright edge, and the sweep of light
    const slab = (pts, lit, seed) => {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      RS.poly(B, pts, (x, y) => {
        const fx = Math.floor((x * 0.8 + y * 0.5) / 6), fy = Math.floor((y * 0.9 - x * 0.35) / 7), h = K.hash2(fx + seed, fy, 9);
        const lx = (x - x0) / Math.max(1, x1 - x0), ly = (y - y0) / Math.max(1, y1 - y0);
        let l = 0.32 + lit + h * 0.28 - lx * 0.12 - ly * 0.1;
        const ex = ((x * 0.8 + y * 0.5) / 6) % 1, ey = ((y * 0.9 - x * 0.35) / 7) % 1; if (ex < 0.12 || ey < 0.1) l += 0.22;           // a facet's bright edge
        if (Math.abs((lx + ly) * 0.7 - sweep) < 0.06) l = 0.96;                                                                        // the sliding glint
        return RS.shade(OB2, Math.min(1, l), x, y);
      });
    };
    // the gaps between the slabs glow (orange while whole, teal once broken)
    const gapC = br ? [110, 240, 230] : [255, 150, 70];
    const gp = e.gait || 0, step = Math.sin(gp) * 3 * (e.moving ? 1 : 0);
    // legs: two split columns, each hovering under the hip slab
    slab([Pt(-15 + step, 24 + bob[0]), Pt(-4 + step, 24 + bob[0]), Pt(-5 + step * 1.3, 2), Pt(-16 + step * 1.3, 2)], -0.12, 3);
    slab([Pt(4 - step, 24 + bob[1]), Pt(15 - step, 24 + bob[1]), Pt(16 - step * 1.3, 2), Pt(5 - step * 1.3, 2)], 0, 5);
    for (const lx of [-10, 10]) for (let k = -4; k <= 4; k++) B.put(...Pt(lx + k, 26 + bob[0] * 0.5), gapC);
    // the chest slab: a great wedge; the far shoulder; the near shoulder rising when it shrugs
    const chestY = 28 + bob[2];
    slab([Pt(-21, chestY + 34), Pt(21, chestY + 36), Pt(17, chestY + 12), Pt(12, chestY), Pt(-12, chestY), Pt(-18, chestY + 12)], 0.05, 7);
    slab([Pt(-30, chestY + 36 + sh * 6), Pt(-19, chestY + 42 + sh * 6), Pt(-15, chestY + 30), Pt(-25, chestY + 26)], -0.1, 9);
    slab([Pt(18, chestY + 42 + sh * 6), Pt(30, chestY + 37 + sh * 6), Pt(26, chestY + 26), Pt(15, chestY + 30)], 0.12, 11);
    // the mirror pane in the chest: your reflection (as you stand, turned as you turn), cool and glassy, a glare
    const pane = [Pt(-9, chestY + 28), Pt(9, chestY + 28), Pt(9, chestY + 6), Pt(-9, chestY + 6)];
    RS.poly(B, pane, (x, y) => [10, 10, 20]);
    for (let k = -9; k <= 9; k++) { B.put(...Pt(k, chestY + 29), [180, 176, 210]); B.put(...Pt(k, chestY + 5), [60, 54, 90]); }
    // the head: a smooth faceless dome of glass, a seam of light where a face would be
    const hd = Pt(0, chestY + 50 + bob[3]);
    RS.poly(B, [[hd[0] - 9, hd[1] + 6], [hd[0] + 9, hd[1] + 6], [hd[0] + 10, hd[1] - 4], [hd[0] + 4, hd[1] - 11], [hd[0] - 4, hd[1] - 11], [hd[0] - 10, hd[1] - 4]], (x, y) => { const l = 0.4 - (x - hd[0]) * f * 0.02 - (y - hd[1]) * 0.03 + (Math.abs((x - hd[0]) * 0.1 + (y - hd[1]) * 0.08 - sweep * 2 + 1) < 0.08 ? 0.5 : 0); return RS.shade(OB2, l, x, y); });
    for (let k = -6; k <= 6; k++) B.put(hd[0] + k, hd[1] - 1, gapC);
    for (let k = -8; k <= 8; k++) B.put(hd[0] + k, hd[1] + 8, gapC);
    // the arm and your weapon cut in glass: a slab arm, the weapon a black blade edged in its own colour
    const aa = e.state === "mirror" ? e.aim + (e.st < 0.18 ? -1.2 : 0.8) : Math.PI / 2 + 0.3, ca = Math.cos(aa), sa = Math.sin(aa);
    const so = Pt(24, chestY + 34 + sh * 6), el = [so[0] + ca * 13, so[1] + sa * 10 + bob[4]], tip = [so[0] + ca * 42, so[1] + sa * 32 + bob[4]];
    RS.seg(B, so, el, 5, 4, OB2, 0.15); RS.seg(B, el, tip, 2.2, 1.2, OB2, 0.3);
    const wc = (e.wcol || "#c8c0b0"), wr = [parseInt(wc.slice(1, 3), 16), parseInt(wc.slice(3, 5), 16), parseInt(wc.slice(5, 7), 16)];
    RS.line(B, el, tip, wr);
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY);
    shadow(ctx, x, y, 26, 7, 0.45); B.draw(ctx, x, y - B.H / 2 + 10);
    // the reflection itself (your sprite, mirrored and turned as you are, in the pane)
    const P = window.__G && __G.player, hv = P ? ({ down: "front", up: "back", left: "side", side: "side", right: "side" })[P.dir] || "front" : "front";
    const hf = window.__G && __G.heroFrame ? __G.heroFrame(hv, P && P.moving ? 1 + (Math.floor(t * 8) % 2) : 0) : null;
    if (hf && !fl) { const px = x + 0, py = y - B.H / 2 + 10 + (B.CY - (chestY + 17)) - B.CY + base - 0; ctx.save(); ctx.translate(x, y - chestY - 28 + 10 - 10 + 10); ctx.scale(-(P && P.dir === "left" ? -1 : 1) * 0.62, 0.62); ctx.globalAlpha = 0.85; ctx.filter = br ? "brightness(1.6) hue-rotate(150deg) saturate(0.6)" : "brightness(1.4) saturate(0.5) sepia(0.4)"; ctx.drawImage(hf, -12, 0); ctx.restore(); void px; void py; }
    if (g) L0.glow(g, x, y - chestY - 14, 40, br ? "110,240,230" : "255,150,60", 0.45);
    if (e.state === "shardW") telegraph(ctx, x, y - chestY - 70, t);
    if (e.state === "shatter") { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; ctx.fillStyle = "#8af8ee"; for (let r = 0; r < 24; r++) ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - chestY - 17 + Math.sin(a) * r), 1, 1); } }
  };
})();
