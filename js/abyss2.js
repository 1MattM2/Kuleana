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
})();
