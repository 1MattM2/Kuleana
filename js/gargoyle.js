// THE GARGOYLE of the lava tubes (Section 5), remade through docs/CREATURE_PROCESS.md.
// TRUTH. A grotesque carved from the mountain, built on two real animals:
//   - a gorilla's frame: it walks on its knuckles, the long arms planted and the short hind legs crouched, the body
//     sloping down from massive shoulders to small hips; a diagonal gait (near hand with far foot);
//   - a fruit bat's wings: skin stretched between the long bones of the fingers, a claw at the thumb; walking, it
//     folds them along its forearms like a cloak, the way a bat goes on its wrists;
//   - a snarling muzzle under a heavy brow, goat's horns curling back.
//   It is basalt: grey-black, cut in planes, pitted, and in its seams the mountain's heat glows orange. Asleep it is
//   a statue on the tube's arches; it wakes with dust sifting off it and the seams lighting up.
// LIGHT. The tubes' red bounce from below; lit from the top-left like everything; its seams emissive.
// CHARACTER. A guard dog made of rock: it hunches and waits, then comes at you all at once.
// FIGHT.
//   POUNCE: it crouches (the haunches drop, a mark on the ground under you), leaps in an arc with its wings half
//     open, lands jaws first. (Roll as it lands.) Below half: it pounces twice.
//   WING SCYTHE: it rears up on its hind legs, both wings opening wide (the reach shown round it), then swings
//     round, the stone wings cutting the whole circle. (Get out of reach, or roll through.)
//   STONE SKIN: struck three times quickly, it hunkers and turns to stone (blows glance), then SHRUGS it off in a
//     burst of shards flung all round. (Back off when it hardens.)
//   LEAP BACK: crowded, it springs back with a beat of its wings, out of your reach.
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, VX = window.VFX, TAU = Math.PI * 2;
  const { rnd, telegraph, angDiff, tryMove, glow } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const hitAny = (...a) => E.lib4.hitAny(...a);
  const r2 = (v) => Math.round((v || 0) * 100) / 100;
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  ST.gargoyle = { hp: 260, r: 13, mat: "stone", kb: 15, noStun: true, barY: 58, colors: ["#5a5660", "#ff7a3a", "#2a262e"] };
  E.SETUP.gargoyle = (e) => { e.cd = rnd(1, 2); e.hitSet = {}; e.sleep = 1; e.wing = 0; e.rear = 0; e.crouch = 0; e.jaw = 0; e.gp = Math.random(); e.z = 0; e.stone = 0; e.hits = 0; e.hitW = 0; e.face = 1;
    const oh = e.onHit; e.onHit = function (dmg, ang, crit) { if (oh) oh.call(this, dmg, ang, crit); this.hits++; this.hitW = 1.2; }; };
  AI.gargoyle = function (e, dt, t, P, L, api, d) {
    const hurt = e.hp < e.max * 0.5, st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false; e.hitW -= dt; if (e.hitW <= 0) e.hits = 0;
    e.armor = e.sleep > 0.5 || st === "hunker" ? 0.12 : 1;
    const ease = (k, v, r) => { e[k] += (v - e[k]) * Math.min(1, dt * r); };
    if (!/rear|scythe/.test(st)) { ease("rear", 0, 4); ease("wing", st === "leap" || st === "hop" ? 0.55 : 0, 5); }
    if (!/crouch/.test(st)) ease("crouch", 0, 5);
    if (st !== "bite" && st !== "leap") ease("jaw", 0, 6);
    if (st !== "hunker") ease("stone", 0, 2);
    if (e.sleep > 0) { if (e.alerted || d < 110) { e.sleep -= dt * 1.2; if (Math.random() < 0.5) Combat.addPart({ x: e.x + rnd(-12, 12), y: e.y - rnd(10, 40), vx: rnd(-8, 8), vy: 20, g: 120, life: 0.6, col: "#8a8288", size: 1, kind: "dust" }); if (e.sleep <= 0) { e.alerted = true; e.state = "prowl"; sfx(api, "stoneWake"); Combat.shake = Math.min(1, Combat.shake + 0.15); } } return; }
    if (e.hits >= 3 && !/hunker|shrug|leap|scythe/.test(st)) { e.state = "hunker"; e.st = 0; e.hits = 0; sfx(api, "stoneGrind"); return; }
    if (st === "idle" || st === "prowl") {
      e.state = "prowl"; const want = d > 50 ? toP : toP + Math.PI / 2;
      e.moving = tryMove(e, Math.cos(want) * 62 * dt, Math.sin(want) * 62 * dt); if (e.moving) e.gp += dt * 1.6;
      e.face = Math.cos(toP) >= 0 ? 1 : -1;
      if (d < 26 && e.cd < 0.6 && Math.random() < dt * 2) { e.state = "hop"; e.st = 0; e.aim = toP + Math.PI; sfx(api, "wingBeat"); }
      else if (e.cd <= 0) {
        const r = Math.random();
        if (d < 64 && r < 0.45) { e.state = "rear"; e.st = 0; e.hitSet = {}; sfx(api, "growl"); }
        else if (d < 170) { e.state = "crouch"; e.st = 0; e.tx = P.x; e.ty = P.y; e.chain = hurt ? 1 : 0; L.fx.push({ kind: "garmark", x: P.x, y: P.y, t: 0, dur: 0.95, src: e }); sfx(api, "growl"); }
      }
    } else if (st === "crouch") {
      // the haunches drop, the head low; the mark follows you a moment, then sets
      e.crouch = sm(u / 0.45); if (u < 0.45) { e.tx += (P.x - e.tx) * Math.min(1, dt * 5); e.ty += (P.y - e.ty) * Math.min(1, dt * 5); } e.face = Math.cos(Math.atan2(e.ty - e.y, e.tx - e.x)) >= 0 ? 1 : -1;
      if (u > 0.6) { e.state = "leap"; e.st = 0; e.x0 = e.x; e.y0 = e.y; e.hitSet = {}; sfx(api, "wingBeat"); sfx(api, "whoosh"); }
    } else if (st === "leap") {
      const k = Math.min(1, u / 0.45); e.x = e.x0 + (e.tx - e.x0) * sm(k); e.y = e.y0 + (e.ty - e.y0) * sm(k); e.z = Math.sin(k * Math.PI) * 34; e.jaw = k > 0.6 ? 1 : 0;
      if (Level.solidAt(e.x, e.y)) { e.x = e.x0 + (e.tx - e.x0) * sm(k * 0.9); e.y = e.y0 + (e.ty - e.y0) * sm(k * 0.9); }
      if (k >= 1) { e.z = 0; e.state = "bite"; e.st = 0; Combat.shake = Math.min(1, Combat.shake + 0.35); sfx(api, "stone"); sfx(api, "bite"); VX.billow(e.x, e.y, 6, "dust", { sp: 34, rise: 6, size: 2.2, grow: 3 }); L.fx.push({ kind: "quake", x: e.x, y: e.y, t: 0, dur: 0.35, R: 34, dmg: 0 }); hitAny(e, e.x + e.face * 12, e.y, 20, 2, e.hitSet, "bite"); }
    } else if (st === "bite") { e.jaw = Math.max(0, 1 - u / 0.3); if (u > 0.55) { if (e.chain) { e.chain = 0; e.state = "crouch"; e.st = 0.25; e.tx = P.x; e.ty = P.y; L.fx.push({ kind: "garmark", x: P.x, y: P.y, t: 0.25, dur: 0.95, src: e }); } else { e.state = "prowl"; e.st = 0; e.cd = rnd(1.2, 2); } } }
    else if (st === "rear") {
      // up on its hind legs, the wings opening wide: the reach of the swing shown round it
      e.rear = sm(u / 0.55); e.wing = sm(u / 0.55);
      if (u > 0.65) { e.state = "scythe"; e.st = 0; e.hitSet = {}; e.sw0 = toP - Math.PI * 0.9 * e.face; sfx(api, "spearSweep"); }
    } else if (st === "scythe") {
      const f = Math.min(1, u / 0.32); e.swA = e.sw0 + TAU * e.face * (1 - Math.pow(1 - f, 3)); e.spin = f;
      for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; const dq = Math.hypot(q.x - e.x, q.y - e.y); if (dq < 54 && dq > 8 && f > 0.05 && q._api.hurt(2, e.x, e.y, "wing")) e.hitSet[k] = 1; }
      if (u > 0.33 && !e.smear) { e.smear = 1; L.fx.push({ kind: "garscythe", x: e.x, y: e.y - 14, t: 0, dur: 0.5, a0: e.sw0, f: e.face }); }
      if (u > 0.7) { e.smear = 0; e.spin = 0; e.rear = Math.max(0, 1 - (u - 0.7) / 0.3); e.wing = e.rear; if (u > 1) { e.state = "prowl"; e.st = 0; e.cd = rnd(1.2, 2); } }
    } else if (st === "hunker") {
      // hardening: the seams go dark, the colour drains to grey stone
      e.stone = sm(u / 0.4);
      if (u > 1.2) {
        e.state = "shrug"; e.st = 0; sfx(api, "stone"); Combat.shake = Math.min(1, Combat.shake + 0.4); L.fx.push({ kind: "quake", x: e.x, y: e.y, t: 0, dur: 0.45, R: 46, dmg: 1 });
        const n = hurt ? 12 : 9; for (let k = 0; k < n; k++) { const a = k / n * TAU + Math.random() * 0.3; L.shots.push({ kind: "garshard", x: e.x + Math.cos(a) * 10, y: e.y - 14, vx: Math.cos(a) * 170, vy: Math.sin(a) * 140, t: 0, life: 0.65, dmg: 1, r: 4, rot: Math.random() * 6 }); }
        for (let k = 0; k < 18; k++) Combat.addPart({ x: e.x + rnd(-10, 10), y: e.y - rnd(4, 30), vx: rnd(-120, 120), vy: rnd(-140, -30), g: 300, life: 0.7, col: k % 2 ? "#4a4650" : "#8a8692", size: 1 + (k % 2), kind: "debris" });
      }
    } else if (st === "shrug") { e.stone = Math.max(0, 1 - u / 0.3); if (u > 0.5) { e.state = "prowl"; e.st = 0; e.cd = rnd(0.6, 1.2); } }
    else if (st === "hop") { const k = Math.min(1, u / 0.35); tryMove(e, Math.cos(e.aim) * 200 * (1 - k) * dt, Math.sin(e.aim) * 200 * (1 - k) * dt); e.z = Math.sin(k * Math.PI) * 14; if (k >= 1) { e.z = 0; e.state = "prowl"; e.st = 0; e.cd = Math.max(e.cd, 0.4); } }
  };
  E.SHOT_DRAW.garshard = (ctx, s, x, y) => { s.rot = (s.rot || 0) + 0.3; const ca = Math.cos(s.rot), sa = Math.sin(s.rot); ctx.fillStyle = "#2a2630"; for (let k = -3; k <= 3; k++) ctx.fillRect(Math.round(x + ca * k), Math.round(y + sa * k * 0.6), 2, 2); ctx.fillStyle = "#9a96a0"; ctx.fillRect(Math.round(x + ca * -2), Math.round(y + sa * -2 * 0.6), 1, 1); ctx.fillStyle = "#ff8a3a"; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
  // ---- the pounce's mark, and the scythe's stone-grey smear round the whole circle
  E.FX.garmark = { draw(ctx, r, ox, oy, t) { const e = r.src; if (e && e.state === "crouch") { r.x = e.tx; r.y = e.ty; } const u = Math.min(1, r.t / r.dur), X = r.x - ox, Y = r.y - oy, set = e && e.state === "crouch" && e.st > 0.45; ctx.globalAlpha = 0.2 + u * 0.35; ctx.fillStyle = "#120808"; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), 16 * (1.4 - u * 0.4), 6 * (1.4 - u * 0.4), 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; for (let k = 0; k < 24; k++) { if (k % 3 === 2) continue; const a = k / 24 * TAU; ctx.fillStyle = set ? "#ff9a4a" : "#8a4a2a"; ctx.fillRect(Math.round(X + Math.cos(a) * 18), Math.round(Y + Math.sin(a) * 7), 2, 1); } if (e && e.state !== "crouch") r.t = r.dur; } };
  E.FX.garscythe = { draw(ctx, r, ox, oy) { const u = r.t / r.dur, X = r.x - ox, Y = r.y - oy, lead = r.a0 + TAU * r.f * Math.min(1, u * 2.4); VX.smear(ctx, X, Y, 26, 52, lead - r.f * 2.6, lead, ["#1a181e", "#3a3640", "#5a5662", "#8a8692", "#c8c4cc", "#ffffff"], 0.62); if (u < 0.6) VX.shock(ctx, X, Y + 12, 52, u / 0.6, ["#2a2018", "#5a4a40", "#9a8a80", "#e8e0d8"], 5); } };

  // ---- drawing (3/4, facing left or right), into a buffer: the far wing, the far limbs, the body, the near limbs,
  // the head, the near wing
  const BS = [[16, 14, 18], [30, 28, 34], [48, 46, 54], [70, 68, 76], [96, 94, 102], [128, 126, 132], [160, 158, 162]];
  const MEMB = [[18, 16, 22], [30, 28, 36], [46, 42, 52], [64, 60, 70], [86, 82, 92]];
  E.DRAW.gargoyle = (e, ctx, ox, oy, t, g, introY, fl) => {
    const B = RS.buf(e, "_gq", 176, 140); B.clear(); B.fl = fl;
    const f = e.face || 1, sleep = Math.max(0, e.sleep || 0), wake = 1 - sleep, rear = e.rear || 0, crouch = e.crouch || 0, wing = e.wing || 0, z = e.z || 0, stone = Math.max(e.stone || 0, sleep * 0.9);
    const C = B.C, base = B.H - 14, breathe = Math.sin(t * 2.2) * 0.6 * wake;
    // local (x forward, y up) -> buffer
    const P = (lx, ly) => [C + lx * f, base - ly];
    const R = BS, seam = (v) => (stone > 0.5 ? null : v);
    // the walk: knuckles and feet planted in a diagonal sequence; the body bobbing
    const gp = (e.gp || 0) * TAU, step = (ph) => { const s2 = Math.sin(gp + ph); return { fwd: Math.cos(gp + ph) * 4, lift: Math.max(0, s2) * 3 }; };
    const shoulderH = 30 + rear * 20 - crouch * 8 + breathe, hipH = 18 - crouch * 6 + rear * 2, shX = 9 - rear * 6, hipX = -13;
    const shoulder = P(shX, shoulderH), hip = P(hipX, hipH);
    // ---- the wings: folded along the arms as a cloak, or open (arm bones and three fingers, skin between)
    const drawWing = (near) => {
      const sd = near ? 1 : -1, open = wing, root = P(shX - 4, shoulderH + 2 + (near ? 0 : 2));
      const spread = open * (near ? 1 : 0.8), sw = e.spin ? Math.sin(e.spin * TAU) * 0.4 : 0;
      const elbow = P(shX - 10 + spread * 4, shoulderH + 10 + spread * 16), wrist = P(shX - 18 - spread * 6 + sd * spread * 6, shoulderH + 4 + spread * 30 + sw * 10);
      const fingers = [0.0, 0.5, 1.0].map((k) => { const a = (-0.2 - k * (0.7 + spread * 0.6)) * 1 + spread * 0.9, L = 18 + spread * 18 - k * 4; return [wrist[0] - Math.cos(a) * L * f * (0.7 + spread * 0.3), wrist[1] - Math.sin(a) * L]; });
      // the skin between: from the body's flank to each finger to the next, shaded, veined, the seams of the stone
      // the trailing edge scalloped between the fingers (the skin pulled in toward the wrist between each)
      const hipPt = P(hipX + 2, hipH + 6), scal = (a, b2, k) => [a[0] + (b2[0] - a[0]) * 0.5 + (wrist[0] - (a[0] + b2[0]) / 2) * k, a[1] + (b2[1] - a[1]) * 0.5 + (wrist[1] - (a[1] + b2[1]) / 2) * k];
      const skin = [root, elbow, wrist, fingers[0], scal(fingers[0], fingers[1], 0.3), fingers[1], scal(fingers[1], fingers[2], 0.3), fingers[2], scal(fingers[2], hipPt, 0.25), hipPt];
      RS.poly(B, skin, (x, y) => { const dw = Math.hypot(x - wrist[0], y - wrist[1]), l = 0.5 + (near ? 0.12 : -0.12) - dw * 0.008 + Math.sin(Math.atan2(y - wrist[1], x - wrist[0]) * 9) * 0.06; return RS.shade(MEMB, l, x, y); });
      for (const fp of fingers) { RS.seg(B, wrist, fp, 1.6, 0.6, R, near ? 0.1 : -0.15); const vn = Math.abs(K.noise(fp[0] * 0.3, fp[1] * 0.3)); if (wake > 0.3 && vn > 0.4) RS.line(B, wrist, [(wrist[0] + fp[0]) / 2, (wrist[1] + fp[1]) / 2], seam([255, 120, 50]) || MEMB[0], 0.6); }
      RS.seg(B, root, elbow, 3, 2.4, R, near ? 0.15 : -0.1); RS.seg(B, elbow, wrist, 2.4, 1.8, R, near ? 0.1 : -0.15);
      B.put(wrist[0] + f, wrist[1] - 2, [210, 200, 190]);                               // the thumb's claw
    };
    if (wing > 0.08) drawWing(false);
    // ---- the far limbs (arm, leg)
    const limb = (top, footX, footH, w, near, ph) => { const s2 = step(ph), foot = P(footX + s2.fwd * (1 - rear), footH + s2.lift * (1 - rear) * wake), kn = [(top[0] + foot[0]) / 2 - f * (near ? 3 : 2), (top[1] + foot[1]) / 2 - 2]; RS.seg(B, top, kn, w, w * 0.8, R, near ? 0.15 : -0.25); RS.seg(B, kn, foot, w * 0.8, w * 0.6, R, near ? 0.1 : -0.3); RS.disc(B, foot, w * 0.8, w * 0.5, R, near ? 0 : -0.25, true); return foot; };
    limb(P(shX - 2, shoulderH - 4), shX + 10 - rear * 6, rear * 22, 3.4, false, Math.PI);
    limb(P(hipX + 1, hipH), hipX - 2, 0, 3.2, false, 0);
    // ---- the body: a mass sloping down from the shoulders to the hips, plates of stone, its seams glowing
    const sh = shoulder, hp = hip;
    const bodyPts = [P(hipX - 8, hipH - 2), P(hipX - 6, hipH + 8), P(shX - 6, shoulderH + 10), P(shX + 6, shoulderH + 6), P(shX + 8, shoulderH - 8), P(hipX + 4, hipH - 8)];
    RS.poly(B, bodyPts, (x, y) => { const lx = (x - C) * f, ly = base - y, top = shoulderH + 10 - (shX - lx) * (shoulderH - hipH) / (shX - hipX + 6); const l = 0.42 + (ly - (top - 12)) * 0.03 - lx * 0.004 + PAL.bayer(x, y) * 0.1; let c = RS.shade(R, Math.min(0.85, l), x, y); const sm2 = Math.abs(K.noise(lx * 0.22 + 3, ly * 0.22)); if (sm2 < 0.03 && wake > 0.3 && stone < 0.5) c = (Math.sin(t * 3 + lx) > 0 ? [255, 140, 60] : [210, 80, 30]); if (K.hash2(x, y, 3) > 0.97) c = R[1]; return c; });
    // the near limbs
    limb(P(hipX - 2, hipH - 2), hipX + 2, 0, 3.4, true, Math.PI);
    if (rear < 0.5) limb(P(shX + 2, shoulderH - 6), shX + 13, 0, 3.8, true, 0);
    else { const hand = P(shX + 8 - rear * 4, shoulderH + 4); RS.seg(B, P(shX + 2, shoulderH - 4), hand, 3.6, 2.8, R, 0.2); RS.disc(B, hand, 2.6, 2.2, R, 0, true); }
    // ---- the head: low and forward on the shoulders, the brow heavy, the muzzle snarling, the jaw dropping, the
    // goat's horns curling back; the eyes ember
    const hx = shX + 12 - rear * 4, hy = shoulderH - 2 - crouch * 4 + rear * 4, jaw = e.jaw || 0;
    RS.disc(B, P(hx, hy), 7, 6, R, 0.1, true);
    RS.poly(B, [P(hx + 3, hy + 3), P(hx + 13, hy + 1), P(hx + 14, hy - 2), P(hx + 4, hy - 2)], (x, y) => RS.shade(R, 0.55 - (base - y - hy) * -0.02, x, y));      // the muzzle
    RS.poly(B, [P(hx + 3, hy - 2), P(hx + 13, hy - 3 - jaw * 5), P(hx + 12, hy - 6 - jaw * 5), P(hx + 3, hy - 5)], (x, y) => RS.shade(R, 0.3, x, y));                 // the jaw
    for (let k = 0; k < 4; k++) { B.put(...P(hx + 6 + k * 2, hy - 2), [220, 210, 200]); if (jaw > 0.3) B.put(...P(hx + 6 + k * 2, hy - 3 - jaw * 4), [220, 210, 200]); }   // teeth
    if (jaw > 0.3) RS.poly(B, [P(hx + 5, hy - 2), P(hx + 12, hy - 2), P(hx + 12, hy - 3 - jaw * 4), P(hx + 5, hy - 3)], () => [60, 14, 10]);
    RS.seg(B, P(hx - 2, hy + 4), P(hx + 7, hy + 5), 1.8, 1.4, R, 0.35);                    // the heavy brow
    const eyeC = stone > 0.5 ? R[1] : wake > 0.2 ? [255, 160, 60] : R[1]; B.put(...P(hx + 6, hy + 3), eyeC); B.put(...P(hx + 7, hy + 3), eyeC);
    for (const sd of [0, 1]) { let px = hx - 1 - sd * 2, py = hy + 6, a = 1.9; const pts = []; for (let k = 0; k < 9; k++) { pts.push(P(px, py)); a -= 0.32; px += Math.cos(a) * 2.2 * -1; py += Math.sin(a) * 2.2; } for (let k = 0; k + 1 < pts.length; k++) RS.seg(B, pts[k], pts[k + 1], 1.8 - k * 0.17, 1.6 - k * 0.17, [[40, 34, 30], [76, 66, 56], [120, 106, 90], [164, 150, 128], [200, 188, 166]], sd ? -0.2 : 0.2, { rim: false }); }
    if (wing > 0.08) drawWing(true);
    else {
      // folded: the near wing wrapped down the side like a cloak, over the arm
      RS.poly(B, [P(shX - 2, shoulderH + 6), P(shX - 10, shoulderH + 12), P(hipX - 4, hipH + 8), P(hipX - 2, hipH - 2), P(shX - 2, shoulderH - 10)], (x, y) => { const lx = (x - C) * f, l = 0.4 + (base - y - hipH) * 0.014 + Math.sin(lx * 0.55) * 0.08; return RS.shade(MEMB, l, x, y); });
      for (let k = 0; k < 3; k++) RS.seg(B, P(shX - 4 - k * 2, shoulderH + 8 - k * 2), P(hipX - 1 + k * 3, hipH + 2 - k * 2), 0.8, 0.6, MEMB, 0.4, { rim: false });    // the folded fingers under the skin
      RS.seg(B, P(shX - 2, shoulderH + 6), P(hipX - 2, hipH + 8), 1.4, 1, R, 0.25);
    }
    // stone skin: drained to grey (drawn over by a grey wash in the hunker)
    if (stone > 0.05) for (let i = 0; i < B.d.length; i++) { const o = B.d[i]; if (!(o >>> 24)) continue; const r0 = o & 255, g0 = (o >> 8) & 255, b0 = (o >> 16) & 255, gy = (r0 + g0 + b0) / 3 * 0.9 + 14; B.d[i] = RS.pk([r0 + (gy - r0) * stone, g0 + (gy - g0) * stone, b0 + (gy + 6 - b0) * stone]); }
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY);
    const sh2 = 1 - Math.min(0.5, z / 80); ctx.fillStyle = `rgba(8,6,8,${0.38 * sh2})`; ctx.beginPath(); ctx.ellipse(x, y, 22 * sh2, 6 * sh2, 0, 0, TAU); ctx.fill();
    B.draw(ctx, x, y - z - B.H / 2 + 14);
    if (g && wake > 0.3 && stone < 0.5) glow(g, x, y - z - 20, 24, "255,110,40", 0.14 + (e.hp < e.max * 0.5 ? 0.12 : 0));
    if (e.state === "crouch" || e.state === "rear" && e.st < 0.4 || e.state === "hunker" && e.st > 0.8) telegraph(ctx, x, y - z - 70, t);
    if (e.state === "rear") { const u = Math.min(1, e.st / 0.6); for (let k = 0; k < 40; k++) { if (k % 2) continue; const a = k / 40 * TAU; ctx.fillStyle = `rgba(255,150,80,${0.2 + u * 0.45})`; ctx.fillRect(Math.round(x + Math.cos(a) * 54), Math.round(y + Math.sin(a) * 54 * 0.62), 2, 1); } }
  };
  E.NET.gargoyle = { ser: (q, o) => { o.sl = r2(q.sleep); o.wg = r2(q.wing); o.re = r2(q.rear); o.cr = r2(q.crouch); o.jw = r2(q.jaw); o.z = r2(q.z); o.so = r2(q.stone); o.gp = r2(q.gp); o.sp = r2(q.spin); if (q.tx !== undefined) { o.tx = Math.round(q.tx); o.ty = Math.round(q.ty); } },
    app: (e, o) => { e.sleep = o.sl; e.wing = o.wg; e.rear = o.re; e.crouch = o.cr; e.jaw = o.jw; e.z = o.z; e.stone = o.so; e.gp = o.gp; e.spin = o.sp; if (o.tx !== undefined) { e.tx = o.tx; e.ty = o.ty; } } };
})();
