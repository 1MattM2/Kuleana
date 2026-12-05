// The creatures of the volcano (Section 5), worked through docs/CREATURE_PROCESS.md.
//   magmagecko - the island's fire gecko, grown in the mountain's heat: faster, it rolls longer, its trail burns
//   gila       - the Gila monster (the moʻo's body, beaded black and salmon), venom that burns
//   gilanui    - THE GIANT GILA MONSTER (Moʻo-Ahi), boss of the lava tubes: the old Moʻo-Aliʻi's fight, grown;
//                its shed tail drawn whole (a raw wound at the cut, the tail beaded and tapering)
//   flametiki  - a tiki of charred koa with a kukui torch: it breathes across the torch into a sweeping cone
//   pelican    - the magma pelican: scoops lava in its pouch and pours it on you from above
//   gargoyle   - a grotesque of basalt asleep on the tubes' arches: a bite like a trap, wings of stone that scythe
//   moai       - a stone head of the summit (not a tiki): sinks and surfaces under you, sweeps a petrifying
//                gaze, launches its red topknot rolling at you, heaves its buried body up and slams
//   aqrab      - the aqrabuamelu, a scorpion-man of the mountain's gate: a bronze dagger, a sting that poisons
// Burning: the flame breath and the poured lava stick to you, a heart more over a few breaths (E.burn).
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, VX = window.VFX, TAU = Math.PI * 2;
  const { rnd, telegraph, angDiff, tryMove, glow } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const hitAny = (...a) => E.lib4.hitAny(...a);
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const H2 = K.hash2, B = (x, y) => PAL.bayer(x, y), sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const FIRE = ["#3a0a06", "#8a1e08", "#d2501a", "#f8962e", "#ffd66e", "#fff6d8"];
  const css = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;

  // ================================================================== burning (a heart more over a few breaths)
  const burns = new Map();
  E.burn = function (q, n) { const k = keyOf(q), b = burns.get(k) || { q, left: 0, next: 0 }; b.q = q; b.left = Math.max(b.left, n || 2); burns.set(k, b); };
  E.tickBurns = function (t) {
    for (const [k, b] of burns) {
      const q = b.q; if (!q || q.dead || b.left <= 0) { burns.delete(k); continue; }
      if (Math.random() < 0.4) Combat.addPart({ x: q.x + rnd(-6, 6), y: q.y - rnd(4, 22), vx: rnd(-10, 10), vy: -30 - Math.random() * 30, g: -10, life: 0.5, col: Math.random() < 0.5 ? "#ffc04a" : "#f07a1e", size: 1, kind: "ember", glow: true });
      if (t >= b.next) { b.next = t + 1.4; if (b.next0) { b.left--; q._api && q._api.hurt(1, q.x, q.y, "flames"); } b.next0 = 1; }
    }
  };
  E.burning = (q) => burns.has(keyOf(q));
  // the moai's gaze: stone creeping over you, your feet slow (read through Enemies.latchSlow)
  E.stoneSlow = () => { const P = window.__G && __G.player; if (!P || !(P.stoneT > 0)) return 0; return 0.45; };
  const tick0 = E.tickBurns; E.tickBurns = function (t, dt) { tick0(t); const P = window.__G && __G.player; if (P && P.stoneT > 0) { P.stoneT -= dt || 0.016; if (Math.random() < 0.4) Combat.addPart({ x: P.x + rnd(-6, 6), y: P.y - rnd(2, 20), vx: 0, vy: 6, life: 0.5, col: Math.random() < 0.5 ? "#b8b0a0" : "#8a8078", size: 1, kind: "dust" }); } };

  // ================================================================== aliases (the old bodies, made new)
  E.ALIAS = E.ALIAS || {};
  E.ALIAS.magmagecko = { base: "firegecko", astra: false, hp: 2.1, setup: (e) => { e.magma = 1; e.spdMul = 1.3; } };
  E.ALIAS.gila = { base: "moo", astra: false, hp: 2.2, setup: (e) => { e.gila = 1; } };
  E.ALIAS.gilanui = { base: "mooalii", astra: false, hp: 1.72, setup: (e) => { e.gila = 1; e.name = "MOʻO-AHI, THE GIANT GILA MONSTER"; } };
  // ---- the Gila monsters, more dangerous: quicker in everything; their venom burns in (a heart more over a few
  // breaths, from the tongue, the bite and the spat venom); and the small one has the real Gila's bite: it lunges,
  // clamps on and will not let go, chewing the venom in, until you tear free with a roll
  const mooAI0 = AI.moo, maAI0 = AI.mooalii;
  const venomous = (q) => { if (!q || !q._api || q._api._gilaW) return; const h0 = q._api.hurt; q._api.hurt = function (dmg, x, y, src) { const r = h0.apply(this, arguments); if (r && /venom|tongue|bite|spit/.test(String(src)) && Level.cur && Level.cur.enemies.some((e) => e.gila && !e.dead && Math.hypot(e.x - x, e.y - y) < 260)) E.burn(q, 2); return r; }; q._api._gilaW = 1; };
  AI.moo = function (e, dt, t, P, L, api, d, live) {
    if (!e.gila) return mooAI0.call(this, e, dt, t, P, L, api, d, live);
    for (const q of E.alive || []) venomous(q);
    const st = e.state, u = e.st;
    if (st === "windLatch") { e.va += angDiff(Math.atan2(P.y - e.y, P.x - e.x), e.va) * Math.min(1, dt * 10); e.dew = 1; if (u > 0.32) { e.state = "lunge"; e.st = 0; e.hitSet = {}; sfx(api, "bite"); } e.body && (e.body[0].x = e.x, e.body[0].y = e.y); return; }
    if (st === "lunge") {
      const k = 1 - Math.min(1, u / 0.2); tryMove(e, Math.cos(e.va) * 260 * k * dt, Math.sin(e.va) * 260 * k * dt);
      if (e.held < 0 || e.held === undefined) for (const q of E.alive || []) if (!q.rolling && Math.hypot(q.x - (e.x + Math.cos(e.va) * 8), q.y - 6 - (e.y + Math.sin(e.va) * 6)) < 14) { e.held = q.isRemote ? q.slot : window.Net && Net.active() ? Net.slot || 0 : 0; e.heldQ = q; e.chewT = 0; q._api.hurt(2, e.x, e.y, "bite"); Combat.shake = Math.min(1, Combat.shake + 0.2); break; }
      if (e.held >= 0) { e.state = "latched"; e.st = 0; } else if (u > 0.4) { e.state = "hunt"; e.st = 0; e.cd = rnd(0.7, 1.1); }
      return mooAI0.call(this, e, 0.0001, t, P, L, api, d, live);
    }
    if (st === "latched") {
      const q = e.heldQ; e.moving = false;
      if (!q || q.dead || q.rolling || u > 1.8) { if (q && q.rolling) for (let k = 0; k < 8; k++) Combat.addPart({ x: q.x + rnd(-6, 6), y: q.y - 10, vx: rnd(-60, 60), vy: rnd(-60, 10), life: 0.45, col: k % 2 ? "#e86a4a" : "#3a1a1a", size: 1, kind: "spark" }); e.held = -1; e.heldQ = null; e.state = "hunt"; e.st = 0; e.cd = rnd(0.9, 1.4); return; }
      // it holds on: dragged with you, shaking its head, chewing
      if (!q.isRemote) { const hx = e.x + Math.cos(e.va) * 10, hy = e.y + Math.sin(e.va) * 8 + 6; q.x += (hx - q.x) * Math.min(1, dt * 8); q.y += (hy - q.y) * Math.min(1, dt * 8); }
      e.va += Math.sin(t * 18) * 0.06; e.chewT -= dt;
      if (e.chewT <= 0) { e.chewT = 0.45; q._api.hurt(1, e.x, e.y, "bite"); E.burn(q, 2); sfx(api, "bite"); for (let k = 0; k < 4; k++) Combat.addPart({ x: q.x + rnd(-4, 4), y: q.y - 8, vx: rnd(-30, 30), vy: rnd(-40, -10), g: 200, life: 0.5, col: k % 2 ? "#e8a040" : "#ff6a4a", size: 1, kind: "spark" }); }
      return mooAI0.call(this, e, 0.0001, t, P, L, api, d, live);
    }
    if (st === "hunt" && !e.onWall && e.cd <= 0 && d < 54 && Math.random() < 0.5) { e.state = "windLatch"; e.st = 0; e.held = -1; sfx(api, "mooHiss"); return; }
    return mooAI0.call(this, e, dt * 1.3, t, P, L, api, d, live);
  };
  AI.mooalii = function (e, dt, t, P, L, api, d, live) {
    if (!e.gila) return maAI0.call(this, e, dt, t, P, L, api, d, live);
    for (const q of E.alive || []) venomous(q);
    if (e.state === "windTongue" && !e._tb) { e._tb = 1; e.tongues = (e.tongues || 1) + 1; } else if (e.state !== "windTongue" && e.state !== "tongue") e._tb = 0;
    return maAI0.call(this, e, dt * 1.2, t, P, L, api, d, live);
  };
  // (held by a Gila's bite: you hardly move)
  { const ls1 = E.latchSlow; E.latchSlow = function () { const me = window.Net && Net.active() ? Net.slot || 0 : 0, L = Level.cur; let h = 0; if (L) for (const q of L.enemies) if (!q.dead && q.gila && q.state === "latched" && q.held === me) h = 0.9; return Math.min(0.97, (ls1 ? ls1() : 0) + h); }; }
  // the magma gecko leaves its rolling trail burning longer, and it rolls faster (its AI, a little faster)
  const geckoAI = AI.firegecko;
  if (geckoAI) AI.firegecko = function (e, dt, ...rest) { return geckoAI.call(this, e, dt * (e.spdMul || 1), ...rest); };

  // ================================================================== the flame-breathing tiki
  // TRUTH. A tiki of the mountain: koa wood charred black in the heat, glowing at its cracks; its mask's mouth is
  //   a furnace. It carries a lamakū, the old kukui-nut torch: a pole with a bundle of nuts and ti leaves at its
  //   head, burning. It draws breath (its chest heaves, the mouth glows, embers are pulled in), then breathes
  //   across the torch: the flame catches the breath and roars out in a long cone that it sweeps after you.
  // FIGHT. Spacing and the edge of a sweep: the INHALE shows the cone on the ground; the BREATH sweeps toward
  //   you, slowly, so you can run round its edge or roll through its tip; then it is SPENT, coughing smoke (open).
  //   Caught in the fire, you burn.
  ST.flametiki = { hp: 96, r: 8, mat: "wood", kb: 50, barY: 44, colors: ["#3a2018", "#f8962e", "#ffd66e"] };
  let flameArt = null;
  function flameTikiArt() {
    if (flameArt) return flameArt;
    const T0 = L0.tiki().spear, [c, x] = K.canvas(T0.body.width, T0.body.height);
    x.drawImage(T0.body, 0, 0); x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(20,10,8,0.55)"; x.fillRect(0, 0, c.width, c.height);
    // the cracks of the char glowing
    x.globalCompositeOperation = "source-atop"; for (let k = 0; k < 26; k++) { const px = (H2(k, 1, 3) * c.width) | 0, py = (H2(k, 2, 3) * c.height) | 0; x.fillStyle = k % 3 ? "#c8400e" : "#ffc04a"; x.fillRect(px, py, 1, 2 + (k % 3)); }
    const [blank] = K.canvas(1, 1);
    flameArt = Object.assign({}, T0, { body: c, weapon: { frames: [blank], R: 0, n: 1 } });
    L0.tiki().flametiki = flameArt; return flameArt;
  }
  E.SETUP.flametiki = (e) => { flameTikiArt(); e.cape = Array.from({ length: 7 }, (_, k) => ({ a: 0, v: 0, ph: k * 1.7 })); e.walkPh = Math.random() * 6; e.aimA = 0; e.puff = 0; e.cd = rnd(1.2, 2.4); e.aim = 0; e.hitT = {}; e.swell = 0; };
  const BREATH = { len: 96, half: 0.36, inhale: 0.8, breath: 1.7, spent: 0.9 };
  AI.flametiki = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - 10 - (e.y - 18), P.x - e.x), st = e.state, u = e.st; e.cd -= dt; e.moving = false;
    if (st !== "breath" && st !== "inhale") e.face = Math.cos(toP) >= 0 ? 1 : -1;
    e.swell = st === "inhale" ? sm(u / BREATH.inhale) : st === "breath" ? 1 - u / BREATH.breath * 0.6 : Math.max(0, e.swell - dt * 2);
    if (!e.alerted || st === "idle" || st === "walk") {
      e.state = e.alerted ? "walk" : "idle"; if (!e.alerted) return;
      // keep a breath's reach away: close in, or back off, sidestepping
      const want = d > 92 ? toP : d < 60 ? toP + Math.PI : toP + Math.PI / 2 * (Math.sin(t * 0.8 + e.seed) > 0 ? 1 : -1);
      e.moving = tryMove(e, Math.cos(want) * 46 * dt, Math.sin(want) * 46 * dt); e.walkPh += dt * 8;
      if (e.cd <= 0) { const r = Math.random();
        if (d < 52 && r < 0.55) { e.state = "windSlam"; e.st = 0; sfx(api, "warcry"); }
        else if (d > 80 && d < 210 && r < 0.6) { e.state = "windToss"; e.st = 0; e.aim = toP; sfx(api, "fire"); }
        else if (d < 130) { e.state = "inhale"; e.st = 0; e.aim = toP; sfx(api, "inhale"); } }
    } else if (st === "inhale") {
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 3);
      // embers pulled in toward the mouth
      if (Math.random() < 0.6) { const a = Math.random() * TAU, r = 30 + Math.random() * 20; Combat.addPart({ x: e.x + Math.cos(a) * r, y: e.y - 24 + Math.sin(a) * r * 0.6, vx: -Math.cos(a) * r * 2, vy: -Math.sin(a) * r * 1.2, life: 0.45, col: "#ffc04a", size: 1, kind: "ember", glow: true }); }
      if (u > BREATH.inhale) { e.state = "breath"; e.st = 0; e.hitT = {}; e.scT = 0; sfx(api, "fire"); }
    } else if (st === "breath") {
      // the sweep: it turns after you, but slowly
      e.aim += Math.max(-0.85 * dt, Math.min(0.85 * dt, angDiff(toP, e.aim)));
      const ox2 = e.x + e.face * 8, oy2 = e.y - 18;
      for (const q of E.alive || []) {
        const dx = q.x - ox2, dy = (q.y - 10 - oy2), dd = Math.hypot(dx, dy), k = keyOf(q); if (dd > BREATH.len + 6 || dd < 6) continue;
        if (Math.abs(angDiff(Math.atan2(dy, dx), e.aim)) < BREATH.half * (0.5 + dd / BREATH.len) && t - (e.hitT[k] ?? -9) > 0.55) { if (q._api.hurt(1, ox2, oy2, "flames")) { e.hitT[k] = t; E.burn(q, 2); } }
      }
      e.scT -= dt; if (e.scT <= 0) { e.scT = 0.22; const dd = BREATH.len * (0.6 + Math.random() * 0.35), sx = ox2 + Math.cos(e.aim) * dd, sy = oy2 + 10 + Math.sin(e.aim) * dd; if (!Level.solidAt(sx, sy)) L.fx.push({ kind: "scorch", x: sx, y: sy, t: 0, dur: 3.2, R: 9 }); }
      if (u > BREATH.breath) { e.state = "spent"; e.st = 0; sfx(api, "skullCast"); }
    } else if (st === "windToss") {
      // the torch swung back over its shoulder, the bundle flaring: three nuts will fly
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 4); e.tossUp = sm(u / 0.5);
      if (u > 0.55) { e.state = "toss"; e.st = 0; sfx(api, "throw"); for (let k = 0; k < 3; k++) { const a = e.aim + (k - 1) * 0.28, dd = Math.min(190, Math.max(60, d)) * (0.85 + k * 0.12); L.fx.push({ kind: "kukuinut", x0: e.x + e.face * 8, y0: e.y - 2, x: e.x + Math.cos(a) * dd, y: e.y + Math.sin(a) * dd, t: -k * 0.09, dur: 0.75 + k * 0.05, dmg: 1 }); } }
    } else if (st === "toss") { e.tossUp = Math.max(0, 1 - u / 0.2); if (u > 0.5) { e.state = "walk"; e.st = 0; e.cd = rnd(1.6, 2.4); } }
    else if (st === "windSlam") { e.slamUp = sm(u / 0.45); if (u > 0.5) { e.state = "slam"; e.st = 0; e.slamUp = 0; Combat.shake = Math.min(1, Combat.shake + 0.35); sfx(api, "fire"); sfx(api, "stone"); L.fx.push({ kind: "firering", x: e.x + e.face * 6, y: e.y, t: 0, dur: 0.9, R: 66, dmg: 1 }); } }
    else if (st === "slam") { if (u > 0.7) { e.state = "spent"; e.st = 0.3; } }
    else if (st === "spent") {
      if (Math.random() < 0.3) Combat.addPart({ x: e.x + e.face * 4, y: e.y - 26, vx: rnd(-10, 10), vy: -20, g: -6, life: 1, col: "#4a4044", size: 2, kind: "dust" });
      if (u > BREATH.spent) { e.state = "walk"; e.st = 0; e.cd = rnd(1.8, 2.8); }
    }
    e.armor = st === "spent" ? 1.4 : 1;
  };
  E.DRAW.flametiki = function (e, ctx, ox, oy, t, g, introY, fl) {
    const x = e.x - ox, y = e.y - oy + introY;
    ctx.fillStyle = "rgba(10,12,16,0.32)"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(e.y - oy), 11, 3, 0, 0, TAU); ctx.fill();
    // the swell of the inhale: drawn a pixel taller and wider through the chest
    L0.drawTiki(e, ctx, x, y - Math.round(e.swell || 0), t, fl, g);
    // the mouth: a furnace that brightens as it draws breath
    const sw = e.swell || 0, mx = Math.round(x + e.face * 1), my = Math.round(y - 30);
    ctx.fillStyle = sw > 0.6 ? "#fff2b0" : sw > 0.25 ? "#ffc04a" : "#c8400e"; ctx.fillRect(mx - 2, my, 5, 2); if (g) glow(g, mx, my, 10 + sw * 14, "255,150,60", 0.3 + sw * 0.4);
    // the lamakū: a pole of koa, the bundle of kukui nuts and ti at its head, burning
    const tx = x + e.face * 9, ty = y - 14, tl = 16;
    let ta = e.state === "breath" || e.state === "inhale" ? e.aim - Math.PI / 2 * 0.2 : -Math.PI / 2 + e.face * 0.25;
    if (e.state === "windToss" || e.state === "toss") ta = -Math.PI / 2 - e.face * (0.2 + (e.tossUp || 0) * 1.3);
    if (e.state === "windSlam") ta = -Math.PI / 2 - e.face * 0.1 * (e.slamUp || 0); if (e.state === "slam") ta = Math.PI / 2 * 0.9 + e.face * 0.2;
    for (let s = 0; s < tl; s++) { ctx.fillStyle = s > tl - 3 ? "#5a3a1a" : s % 5 === 0 ? "#3a2214" : "#7a4a24"; ctx.fillRect(Math.round(tx + Math.cos(ta) * s), Math.round(ty + Math.sin(ta) * s), 1, 2); }
    const hx = tx + Math.cos(ta) * tl, hy = ty + Math.sin(ta) * tl;
    ctx.fillStyle = "#4a3418"; ctx.fillRect(Math.round(hx) - 2, Math.round(hy) - 2, 5, 4); ctx.fillStyle = "#6a8a2a"; ctx.fillRect(Math.round(hx) - 3, Math.round(hy) + 1, 2, 3); ctx.fillRect(Math.round(hx) + 2, Math.round(hy) + 1, 2, 3);
    for (let yy = -7; yy <= 1; yy++) for (let xx = -3; xx <= 3; xx++) { const v = K.noise(xx * 0.6 + t * 7, yy * 0.5 + t * 10) + (yy + 3) * 0.07 - Math.abs(xx) * 0.13; if (v > 0.55) { ctx.fillStyle = FIRE[v > 0.82 ? 4 : v > 0.68 ? 3 : 2]; ctx.fillRect(Math.round(hx + xx), Math.round(hy - 2 + yy), 1, 1); } }
    if (g) glow(g, hx, hy - 4, 20, "255,150,60", 0.5);
    // the breath: a roaring cone of fire out of the torch
    if (e.state === "breath") drawBreath(ctx, hx, hy - 2, e.aim, Math.min(1, e.st / 0.15) * (e.st > BREATH.breath - 0.2 ? (BREATH.breath - e.st) / 0.2 : 1), t, g);
    if (e.state === "windSlam") telegraph(ctx, x, y - 50, t);
    if (e.state === "inhale") { // the cone it will breathe, shown on the ground, faint and filling
      const u = e.st / BREATH.inhale; for (let k = 0; k < 18; k++) { const a = e.aim + (k / 17 - 0.5) * 2 * BREATH.half, r = BREATH.len * u; ctx.fillStyle = `rgba(255,140,40,${0.15 + u * 0.3})`; ctx.fillRect(Math.round(hx + Math.cos(a) * r), Math.round(hy + 12 + Math.sin(a) * r * 0.8), 2, 1); }
      telegraph(ctx, x, y - 50, t);
    }
  };
  // the cone: tongues of fire peeling off a white-hot core, red at the edges, black smoke rolling at the far end
  function drawBreath(ctx, x, y, a, k, t, g) {
    const L2 = BREATH.len * k, ca = Math.cos(a), sa = Math.sin(a);
    for (let s = 2; s < L2; s += 1.5) {
      const f = s / BREATH.len, w = 2 + f * BREATH.len * Math.tan(BREATH.half) * 0.9, flick = (K.noise(s / 9 - t * 9, t * 3) - 0.5) * 8 * f;
      for (let o = -w; o <= w; o += 1.2) {
        const g2 = Math.abs(o) / w, n = K.noise((s - t * 140) / 8, (o + flick) / 5) + (1 - g2) * 0.45 - f * 0.25;
        if (n < 0.45) continue;
        const col = f > 0.85 && g2 > 0.4 ? "#4a3a3a" : n > 0.95 ? FIRE[5] : n > 0.82 ? FIRE[4] : n > 0.68 ? FIRE[3] : g2 > 0.7 ? FIRE[1] : FIRE[2];
        ctx.fillStyle = col; ctx.fillRect(Math.round(x + ca * s - sa * (o + flick)), Math.round(y + sa * s * 0.8 + ca * (o + flick) * 0.8), 2, 2);
      }
    }
    if (g) for (let s = 10; s < L2; s += 24) glow(g, x + ca * s, y + sa * s * 0.8, 26 + s * 0.2, "255,140,50", 0.4 * k);
    if (Math.random() < 0.5) Combat.addPart({ x: x + ca * L2 * 0.9, y: y + sa * L2 * 0.7, vx: ca * 40 + rnd(-20, 20), vy: -30 + sa * 20, g: -10, life: 0.6, col: "#ffc04a", size: 1, kind: "ember", glow: true });
  }
  // a burning kukui nut lobbed in an arc: its mark on the ground first, then it lands and bursts into fire
  E.FX.kukuinut = {
    hit(r, q, t, key) { if (r.t < r.dur || r.hit || r.t > r.dur + 0.3) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < 13) { r.hit = 1; if (q._api.hurt(r.dmg || 1, r.x, r.y, "flames")) E.burn(q, 2); } },
    draw(ctx, r, ox, oy, t) {
      if (r.t < 0) return; const u = Math.min(1, r.t / r.dur), X = r.x0 + (r.x - r.x0) * u - ox, Y = r.y0 + (r.y - r.y0) * u - oy - Math.sin(u * Math.PI) * 46;
      if (u < 1) {
        ctx.globalAlpha = 0.25 + u * 0.45; ctx.fillStyle = "#1a0806"; ctx.beginPath(); ctx.ellipse(Math.round(r.x - ox), Math.round(r.y - oy), 8, 3, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + t * 2; ctx.fillStyle = "#ff8a3a"; ctx.fillRect(Math.round(r.x - ox + Math.cos(a) * 10), Math.round(r.y - oy + Math.sin(a) * 4), 1, 1); }
        ctx.fillStyle = "#3a2214"; ctx.fillRect(Math.round(X) - 2, Math.round(Y) - 2, 4, 4); ctx.fillStyle = FIRE[3]; ctx.fillRect(Math.round(X) - 1, Math.round(Y) - 4, 2, 2); ctx.fillStyle = FIRE[4]; ctx.fillRect(Math.round(X), Math.round(Y) - 5, 1, 1);
        if (Math.random() < 0.5) Combat.addPart({ x: X + ox, y: Y + oy, vx: rnd(-10, 10), vy: -10, g: -10, life: 0.35, col: "#ffc04a", size: 1, kind: "ember", glow: true });
      } else {
        if (!r.boom) { r.boom = 1; VX.spray(r.x, r.y - 2, 10, ["#3a0806", "#c8400e", "#f07a1e", "#ffc04a", "#fff2b0", "#ffffff"], { sp: 70, g: 260, life: 0.5 }); window.Ambience && Ambience.sfx && Ambience.sfx("fire"); r.dur2 = r.dur + 1.6; }
        const v = (r.t - r.dur) / 1.6; if (v > 1) { r.t = 99; return; }
        for (let k = 0; k < 3; k++) VX.flame(ctx, r.x - ox + (k - 1) * 4, r.y - oy, 5, 10 * (1 - v), FIRE, t, k * 3 + (r.x | 0), 1);
        VX.pool(ctx, r.x - ox, r.y - oy + 1, 10, Math.min(1, v * 1.2), ["#1a0a06", "#3a1408", "#6a2a10", "#c8400e", "#ffc04a"], 2);
      }
    },
    glow(g, r, ox, oy) { if (r.t >= r.dur) L0.glow(g, r.x - ox, r.y - oy - 4, 18, "255,140,50", 0.5 * Math.max(0, 1 - (r.t - r.dur) / 1.6)); },
  };
  // the torch planted: a ring of fire rolling out across the ground (one hit as it passes), scorching
  E.FX.firering = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key]) return; const R2 = r.R * Math.min(1, r.t / 0.5), dq = Math.hypot(q.x - r.x, (q.y - r.y) / 0.62); if (Math.abs(dq - R2) < 9 && q._api.hurt(r.dmg || 1, r.x, r.y, "flames")) { r.hits[key] = 1; E.burn(q, 2); } },
    draw(ctx, r, ox, oy, t) { const u = Math.min(1, r.t / 0.5), X = r.x - ox, Y = r.y - oy; VX.shock(ctx, X, Y, r.R, u, ["#3a0a06", "#c8400e", "#ffb040", "#fff2b0"], 9, 0.62); if (u < 1) for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, R2 = r.R * (1 - Math.pow(1 - u, 2.2)); VX.flame(ctx, X + Math.cos(a) * R2, Y + Math.sin(a) * R2 * 0.62, 3, 9 * (1 - u * 0.6), FIRE, t, k, 1); } VX.cracks(ctx, X, Y, 20, r.t / r.dur, ["#120806", "#2a140c", "#4a2a18", "#8a5a3a"], 4, 6, [255, 120, 40]); },
    glow(g, r, ox, oy) { const u = Math.min(1, r.t / 0.5); L0.glow(g, r.x - ox, r.y - oy, r.R * u + 10, "255,130,50", 0.45 * (1 - r.t / r.dur)); },
  };
  // a scorch where the fire touched: gold, then red, then black, smoking
  E.FX.scorch = {
    draw(ctx, r, ox, oy, t) { const u = r.t / r.dur, X = r.x - ox, Y = r.y - oy; ctx.fillStyle = u < 0.2 ? "rgba(255,190,80,0.55)" : u < 0.5 ? "rgba(200,60,20,0.45)" : `rgba(24,12,10,${0.5 * (1 - u)})`; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), r.R * (0.6 + u * 0.3), r.R * 0.4, 0, 0, TAU); ctx.fill(); if (u < 0.6 && Math.random() < 0.1) Combat.addPart({ x: r.x + rnd(-4, 4), y: r.y, vx: 0, vy: -16, g: -4, life: 0.8, col: "#5a5056", size: 2, kind: "dust" }); },
  };
  E.NET.flametiki = { ser: (q, o) => { o.am = r2(q.aim); o.sw = r2(q.swell); }, app: (e, o) => { e.aim = o.am; e.swell = o.sw; } };

  // ================================================================== the magma pelican (remade)
  // TRUTH. The brown pelican (Pelecanus occidentalis), after flight footage (youtube o41PBZK3tic):
  //   - wings two metres across, long and broad, with a sharp bend at the wrist; the hand (ten primaries) long and
  //     fingered at the tip; secondaries along the forearm; rows of scalloped coverts over the arm;
  //   - it flies in a few slow, deep beats (the downstroke strong, the upstroke with the wrist flexed so the hand
  //     sweeps back and the span shortens), then a long glide on flat wings; it banks into its turns, one wing low;
  //   - the neck folded back in an S, the head resting on the shoulders, the bill laid forward along the breast;
  //     the feet tucked under a short square tail;
  //   - it hunts by the plunge: climbs, turns over, folds its wings back and drops bill-first, twisting.
  //   This one lives on the mountain: plumage of ash and charcoal, its primaries edged in ember, the head white
  //   with a yellow wash, the hindneck chestnut; a long grey bill with a red hook; a pouch of bare dark skin it
  //   scoops lava with, the fire glowing through it.
  // LIGHT. The crater's orange from below, the sky's grey from above: lit tops, ember-warm undersides at the edges.
  // CHARACTER. A heavy glider that patrols the fire in slow beats, then drops out of the sky like a thrown spear.
  // FIGHT. It can be struck in the air (the blow lands where its shadow is). Three ways it hunts:
  //   PECKING SWOOP: it banks round to line up; a line of embers marks the ground; it swoops low along it, bill
  //     stabbing, lands where it ends and pecks at you in hops (two or three), then labours to take off (open).
  //   LAVA POUR: it scoops lava in its pouch, carries it over you (drips mark where), hovers and pours a falling
  //     stream that spreads into a burning pool. Move out from under it.
  //   PLUNGE: it climbs high (its shadow shrinks), a ring narrows on the ground over you and locks; it folds its
  //     wings and drops bill-first; the ground bursts; it sits dazed a moment (open).
  //   Below half: shorter rests, and a swoop runs straight on into a plunge.
  ST.pelican = { hp: 150, r: 12, mat: "flesh", kb: 30, noStun: true, fly: true, barY: 56, colors: ["#4a4448", "#f07a1e", "#ffd66e"] };
  E.SETUP.pelican = (e) => { e.z = 34; e.va = rnd(0, TAU); e.spd = 60; e.load = 0; e.cd = rnd(1.4, 2.4); e.flap = 0; e.beats = 0; e.glideT = 1; e.bank = 0; e.fold = 0; e.legs = 0; e.hitSet = {}; e.orb = Math.random() < 0.5 ? 1 : -1; e.peck = 0; e.head = 0; };
  function nearestLava(e, L) {
    const tm = L.r3 && L.r3.tm; if (!tm) return null; let best = null, bd = 380;
    for (let k = 0; k < 60; k++) { const a = k / 60 * TAU * 3, r = 20 + k * 6, x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r; const v = Level.waterAt(x, y); if (v >= 12 && r < bd) { bd = r; best = { x, y }; } }
    return best;
  }
  // a glob of lava flung from the pouch: it arcs to where you'll be (ahead of you, spread by k) and lands as a pool
  function lob(e, P, L, api, lead, k) {
    const tx = P.x + (P.vx || 0) * lead + (k ? Math.cos(Math.atan2(P.y - e.y, P.x - e.x) + Math.PI / 2) * k * 40 : rnd(-10, 10)), ty = P.y + (P.vy || 0) * lead + (k ? Math.sin(Math.atan2(P.y - e.y, P.x - e.x) + Math.PI / 2) * k * 40 : rnd(-8, 8));
    const T2 = 0.55, x0 = e.x + Math.cos(e.va) * 14, y0 = e.y + 2;
    L.shots.push({ kind: "lavaglob", x: x0, y: y0, vx: (tx - x0) / T2, vy: (ty - y0) / T2, t: 0, life: T2 + 0.2, h: e.z, vh: (0.5 * 600 * T2 * T2 - e.z) / T2, r: 0.01, dmg: 0 });
  }
  E.SHOT_TICK.lavaglob = (s, L, dt) => { s.h += s.vh * dt; s.vh -= 600 * dt; if (s.h <= 0 && s.t > 0.1) { s.dead = true; L.fx.push({ kind: "lavapour", x: s.x, y: s.y, t: 0.3, dur: 2.4, R: 12, z: 0.01, dmg: 1 }); return true; } if (Math.random() < 0.5) Combat.addPart({ x: s.x, y: s.y - s.h, vx: rnd(-10, 10), vy: rnd(-10, 10), g: 120, life: 0.3, col: Math.random() < 0.5 ? "#ffc04a" : "#f07a1e", size: 1, kind: "spark", glow: true }); return false; };
  E.SHOT_END.lavaglob = (s, L) => { L.fx.push({ kind: "lavapour", x: s.x, y: s.y, t: 0.3, dur: 2.4, R: 12, z: 0.01, dmg: 1 }); };
  E.SHOT_DRAW.lavaglob = (ctx, s, x, y) => {
    const X = Math.round(x), Y = Math.round(y - (s.h || 0)); ctx.globalAlpha = 0.35; ctx.fillStyle = "#1a0806"; ctx.fillRect(Math.round(x) - 2, Math.round(y), 5, 2); ctx.globalAlpha = 1;
    ctx.fillStyle = "#7a1a0a"; ctx.fillRect(X - 2, Y - 2, 5, 5); ctx.fillStyle = "#f07a1e"; ctx.fillRect(X - 2, Y - 1, 4, 3); ctx.fillStyle = "#ffc04a"; ctx.fillRect(X - 1, Y - 2, 2, 2); ctx.fillStyle = "#fff2b0"; ctx.fillRect(X - 1, Y - 2, 1, 1);
  };
  AI.pelican = function (e, dt, t, P, L, api, d) {
    const hurt = e.hp < e.max * 0.5, st = e.state, u = e.st; e.cd -= dt * (hurt ? 1.35 : 1); e.moving = true; e.untouchable = false;
    const goZ = (z, k) => { e.z += (z - e.z) * Math.min(1, dt * k); };
    const turnTo = (want, rate) => { const dA = angDiff(want, e.va), step = Math.max(-rate * dt, Math.min(rate * dt, dA)); e.va += step; e.bank += ((Math.max(-1, Math.min(1, dA * 1.4))) - e.bank) * Math.min(1, dt * 3); };
    const fly = (gx, gy, sp, rate) => { turnTo(Math.atan2(gy - e.y, gx - e.x), rate); e.spd += (sp - e.spd) * Math.min(1, dt * 2); const nx = e.x + Math.cos(e.va) * e.spd * dt, ny = e.y + Math.sin(e.va) * e.spd * dt; if (!Level.solidAt(nx, ny) || e.z > 24) { e.x = nx; e.y = ny; } else e.va += 2 * dt; };
    // the wings: a few slow deep beats, then a long glide on flat wings (beats when climbing, gliding when it can)
    const wingWork = (need) => { if (e.glideT > 0 && !need) { e.glideT -= dt; e.flap = Math.round(e.flap) + Math.min(0.25, (e.flap % 1)); } else { e.flap += dt * (need ? 1.6 : 1.1); if (Math.floor(e.flap) !== Math.floor(e.flap - dt * 1.1)) { e.beats++; if (e.beats > 2 + (Math.random() * 3 | 0)) { e.beats = 0; e.glideT = rnd(1.6, 3); } if (e.alerted && Math.random() < 0.3) sfx(api, "wingBeat"); } } };
    e.fold += ((st === "plunge" ? 1 : st === "land" || st === "peck" || st === "dazed" ? 0.85 : st === "swoop" ? 0.35 : 0) - e.fold) * Math.min(1, dt * (st === "plunge" ? 9 : 4));
    e.legs += ((st === "land" || st === "peck" || st === "dazed" || st === "takeoff" && u < 0.6 ? 1 : 0) - e.legs) * Math.min(1, dt * 5);
    e.bank *= Math.exp(-dt * 1.5);
    if (!e.alerted || st === "idle" || st === "soar") {
      e.state = e.alerted ? "soar" : "idle"; goZ(34, 1.5); wingWork(e.z < 28);
      const a = Math.atan2(e.y - P.y, e.x - P.x) + e.orb * 0.55; fly(P.x + Math.cos(a) * 120, P.y + Math.sin(a) * 90, 64, 1.2);
      if (e.alerted && e.cd <= 0) {
        const r = Math.random();
        if (e.load > 0.5) { e.state = "carry"; e.st = 0; }
        else if (r < 0.42) { e.state = "bank"; e.st = 0; e.chain = hurt; }
        else if (r < 0.62) { e.state = "climb"; e.st = 0; e.tx = P.x; e.ty = P.y; sfx(api, "wingBeat"); }
        else { const lv = nearestLava(e, L); if (lv) { e.state = "scoop"; e.st = 0; e.lv = lv; sfx(api, "wingBeat"); } else { e.state = "bank"; e.st = 0; } }
      }
    } else if (st === "bank") {
      // lining up: it banks round, away and back; the line of its swoop marks the ground through where you stand
      goZ(26, 2); wingWork(true);
      const a0 = Math.atan2(P.y - e.y, P.x - e.x); turnTo(a0, 2.6); e.spd += (40 - e.spd) * Math.min(1, dt * 3); e.x += Math.cos(e.va) * e.spd * dt; e.y += Math.sin(e.va) * e.spd * dt;
      if (u > 0.2 && !e.line) { e.line = 1; e.aim = a0; L.fx.push({ kind: "swoopline", x: e.x, y: e.y, a: e.aim, len: 210, t: 0, dur: 1.4 }); sfx(api, "screech"); }
      if (e.line) e.aim += Math.max(-dt * 0.4, Math.min(dt * 0.4, angDiff(a0, e.aim)));
      if (u > 0.95) { e.line = 0; e.state = "swoop"; e.st = 0; e.hitSet = {}; e.va = e.aim; e.sx = e.x; e.sy = e.y; e.spd = 230; sfx(api, "whoosh"); }
    } else if (st === "swoop") {
      // low and fast along the line, the bill thrust out: a blow anywhere along it
      goZ(7, 7); e.x += Math.cos(e.va) * e.spd * dt; e.y += Math.sin(e.va) * e.spd * dt; e.spd *= Math.exp(-dt * 0.9);
      if (u > 0.08) hitAny(e, e.x + Math.cos(e.va) * 16, e.y + Math.sin(e.va) * 12, 14, 1, e.hitSet, "bite");
      if (Math.random() < 0.5) Combat.addPart({ x: e.x + rnd(-8, 8), y: e.y + rnd(-3, 3), vx: -Math.cos(e.va) * 30, vy: -Math.sin(e.va) * 20 - 10, g: -6, life: 0.6, kind: "puff", pal: "ash", size: 2 + Math.random() * 2, a: 0.5 });
      if (u > 0.85 || Level.solidAt(e.x + Math.cos(e.va) * 12, e.y + Math.sin(e.va) * 12)) {
        if (e.chain) { e.chain = 0; e.state = "climb"; e.st = 0; e.tx = P.x; e.ty = P.y; } else { e.state = "land"; e.st = 0; e.pecks = 2 + (hurt ? 1 : 0); sfx(api, "boom"); VX.billow(e.x, e.y, 5, "dust", { sp: 26, rise: 5, size: 2.2, grow: 3 }); }
      }
    } else if (st === "land") { e.spd *= Math.exp(-dt * 8); e.x += Math.cos(e.va) * e.spd * dt; e.y += Math.sin(e.va) * e.spd * dt; goZ(0, 9); if (u > 0.35) { e.state = "peck"; e.st = 0; e.hitSet = {}; } }
    else if (st === "peck") {
      // on the ground: hops toward you and stabs, two or three times (each: a cock of the head, a stab, recover)
      goZ(0, 10); e.moving = false; const a = Math.atan2(P.y - e.y, P.x - e.x); turnTo(a, 5);
      const k = u / 0.55, ph = k % 1; e.peck = ph < 0.45 ? -sm(ph / 0.45) * 0.6 : ph < 0.6 ? 1 : 1 - sm((ph - 0.6) / 0.4);
      if (ph < 0.3) { const nx = e.x + Math.cos(a) * 34 * dt, ny = e.y + Math.sin(a) * 34 * dt; if (!Level.solidAt(nx, ny)) { e.x = nx; e.y = ny; } }
      if (ph > 0.45 && ph < 0.62) { if (!e.stab) { e.stab = 1; sfx(api, "bite"); e.hitSet = {}; } hitAny(e, e.x + Math.cos(e.va) * 22, e.y + Math.sin(e.va) * 16, 11, 1, e.hitSet, "bite"); } else e.stab = 0;
      if (k >= e.pecks) { e.state = "takeoff"; e.st = 0; e.spd = 0; e.peck = 0; }
    } else if (st === "takeoff") {
      // a heavy run-up, great beats, slowly into the air (the opening)
      e.flap += dt * 2.6; e.glideT = 0; e.spd += (70 - e.spd) * Math.min(1, dt * 1.2); e.x += Math.cos(e.va) * e.spd * dt * (u > 0.4 ? 1 : 0.4); e.y += Math.sin(e.va) * e.spd * dt * (u > 0.4 ? 1 : 0.4);
      goZ(u > 0.5 ? 30 : 0, 1.6); if (Math.random() < 0.3 && u < 0.7) VX.billow(e.x, e.y, 1, "dust", { sp: 18, rise: 4, size: 2, grow: 3 });
      if (u > 1.5) { e.state = "soar"; e.st = 0; e.cd = rnd(1.8, 2.8); e.orb = -e.orb; }
    } else if (st === "climb") {
      // up and up over you, beating hard; the ring on the ground follows you, then locks
      goZ(96, 1.3); wingWork(true); fly(P.x, P.y, 80, 2);
      if (u < 1.3) { e.tx += (P.x - e.tx) * Math.min(1, dt * 4); e.ty += (P.y - e.ty) * Math.min(1, dt * 4); }
      if (!e.ring) { e.ring = 1; L.fx.push({ kind: "plungering", x: e.tx, y: e.ty, t: 0, dur: 2.2, src: e }); }
      if (u > 1.9 && e.z > 70) { e.ring = 0; e.state = "plunge"; e.st = 0; e.px0 = e.x; e.py0 = e.y; e.z0 = e.z; e.hitSet = {}; sfx(api, "whoosh"); sfx(api, "screech"); }
    } else if (st === "plunge") {
      // folded, bill-first, twisting: straight down onto the mark
      const k = sm(Math.min(1, u / 0.42)); e.x = e.px0 + (e.tx - e.px0) * k; e.y = e.py0 + (e.ty - e.py0) * k; e.z = e.z0 * (1 - k * k); e.twist = u * 14;
      if (u >= 0.42) {
        e.z = 0; e.state = "dazed"; e.st = 0; Combat.shake = Math.min(1, Combat.shake + 0.6); sfx(api, "stone"); sfx(api, "boom");
        L.fx.push({ kind: "plungehit", x: e.x, y: e.y, t: 0, dur: 1.6, R: 30 });
        hitAny(e, e.x, e.y, 26, 2, e.hitSet, "bite");
      }
    } else if (st === "dazed") { e.moving = false; e.head = Math.sin(u * 18) * (1 - u / 1.5); if (u > 1.5) { e.state = "takeoff"; e.st = 0; e.head = 0; } }
    else if (st === "scoop") {
      const dl = Math.hypot(e.lv.x - e.x, e.lv.y - e.y); fly(e.lv.x, e.lv.y, 175, 3.4); goZ(dl < 70 ? 4 : 30, 4); wingWork(false);
      if (dl < 16 || u > 3) { e.load = 1; e.state = "rise"; e.st = 0; VX.spray(e.x, e.y, 12, ["#3a0806", "#c8400e", "#f07a1e", "#ffc04a", "#fff2b0", "#ffffff"], { sp: 80, g: 260, life: 0.6 }); sfx(api, "splash"); }
    } else if (st === "rise") { goZ(40, 3); wingWork(true); fly(P.x, P.y, 120, 2.6); if (u > 0.5) { e.state = "carry"; e.st = 0; } }
    else if (st === "carry") {
      goZ(40, 2); wingWork(false); fly(P.x + (P.vx || 0) * 0.6, P.y + (P.vy || 0) * 0.6, 165, 3.4);
      if (Math.random() < 0.3) L.fx.push({ kind: "drip", x: e.x + Math.cos(e.va) * 14, y: e.y + Math.sin(e.va) * 10, t: 0, dur: 0.6, z: e.z });
      if (u > 0.5 && Math.random() < dt * 2.2) lob(e, P, L, api, 0.3);   // a glob flicked from the pouch as it comes
      if ((d < 40 && u > 0.35) || u > 2.4) { e.state = "hover"; e.st = 0; e.px = P.x; e.py = P.y; sfx(api, "wingBeat"); }
    } else if (st === "hover") {
      e.flap += dt * 2.8; e.glideT = 0; e.spd *= Math.exp(-dt * 5); e.x += Math.cos(e.va) * e.spd * dt; e.y += Math.sin(e.va) * e.spd * dt; goZ(40, 2);
      if (u > 0.3) { e.state = "pour"; e.st = 0; e.pourT = 0; sfx(api, "fire"); }
    } else if (st === "pour") {
      // (harder) it pours on the move: chasing you, the stream laying a trail of burning pools behind it; when the
      // pouch is empty it flings what's left in a fan of globs at where you're running to
      e.flap += dt * 2.8; e.glideT = 0; const pd = hurt ? 1.5 : 1.15; e.load = Math.max(0, 1 - u / pd);
      fly(P.x + (P.vx || 0) * 0.35, P.y + (P.vy || 0) * 0.35, hurt ? 120 : 95, 3); goZ(40, 2);
      e.pourT -= dt; if (e.pourT <= 0 && u < pd) { e.pourT = 0.2; L.fx.push({ kind: "lavapour", x: e.x + Math.cos(e.va) * 14, y: e.y + 2, t: 0, dur: 3, R: 17, z: e.z, dmg: 1 }); }
      if (u >= pd) { e.load = 0; const n = hurt ? 5 : 3; for (let k = 0; k < n; k++) lob(e, P, L, api, 0.55, (k - (n - 1) / 2) * 0.45); sfx(api, "fire"); e.state = "soar"; e.st = 0; e.cd = rnd(1.4, 2.4); e.orb = -e.orb; }
    }
    e.face = Math.cos(e.va) >= 0 ? 1 : -1;
  };
  // ---- the swoop's line on the ground: chevrons of ember light running along the path it will take
  E.FX.swoopline = { draw(ctx, r, ox, oy, t) {
    const u = r.t / r.dur, a = r.a, ca = Math.cos(a), sa = Math.sin(a), fade = u < 0.15 ? u / 0.15 : u > 0.75 ? (1 - u) / 0.25 : 1;
    for (let s = 20; s < r.len; s += 2) { const run = ((s / 18 - t * 3) % 1 + 1) % 1, X = r.x - ox + ca * s, Y = r.y - oy + sa * s * 0.85; ctx.globalAlpha = fade * (0.25 + 0.5 * (1 - s / r.len)); ctx.fillStyle = "#1a0e0a"; ctx.fillRect(Math.round(X - sa * 5), Math.round(Y + ca * 5), 1, 1); ctx.fillRect(Math.round(X + sa * 5), Math.round(Y - ca * 5), 1, 1); if (run < 0.18) { ctx.globalAlpha = fade * 0.9; ctx.fillStyle = run < 0.06 ? "#ffe6a0" : "#f07a1e"; for (let k = -4; k <= 4; k++) ctx.fillRect(Math.round(X - Math.abs(k) * ca * 0.8 - sa * k), Math.round(Y - Math.abs(k) * sa * 0.7 + ca * k), 1, 1); } }
    ctx.globalAlpha = 1;
  } };
  // ---- the plunge's mark: a ring that tightens over you and locks (its shadow growing into it), then the impact
  E.FX.plungering = { draw(ctx, r, ox, oy, t) {
    const e = r.src; if (e) { r.x = e.tx; r.y = e.ty; } const u = r.t / r.dur, R = 34 * (1 - u * 0.55), X = r.x - ox, Y = r.y - oy, locked = e && e.state === "climb" && e.st > 1.3 || u > 0.6;
    for (let k = 0; k < 48; k++) { const a = k / 48 * TAU + t * (locked ? 0 : 1.5); if ((k & 3) === 3) continue; ctx.fillStyle = locked ? (k % 2 ? "#ff9a3a" : "#ffe0a0") : "#c86a3a"; ctx.globalAlpha = 0.45 + u * 0.5; ctx.fillRect(Math.round(X + Math.cos(a) * R), Math.round(Y + Math.sin(a) * R * 0.5), 2, 1); }
    ctx.globalAlpha = 0.18 + u * 0.25; ctx.fillStyle = "#1a0a06"; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), R * 0.55, R * 0.27, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    if (e && e.state !== "climb") r.t = r.dur;
  } };
  E.FX.plungehit = { draw(ctx, r, ox, oy, t) {
    const u = r.t / r.dur, X = r.x - ox, Y = r.y - oy;
    if (!r.burst) { r.burst = 1; VX.spray(r.x, r.y - 2, 18, ["#1a1410", "#3a3028", "#6a5a4a", "#9a8a74", "#c8b8a0", "#ffffff"], { sp: 150, g: 360, life: 0.8 }); VX.billow(r.x, r.y, 12, "dust", { sp: 46, rise: 12, r: 10, size: 3, grow: 5 }); for (let k = 0; k < 16; k++) Combat.addPart({ x: r.x, y: r.y - 4, vx: rnd(-120, 120), vy: rnd(-160, -40), g: 300, life: 0.7, col: k % 2 ? "#ffb040" : "#ff6a1a", size: 1, kind: "spark", glow: true }); }
    VX.cracks(ctx, X, Y, r.R * 1.3, u, ["#120a08", "#2a1a12", "#4a3428", "#8a6a50"], 7, 7, [255, 120, 40]);
    if (u < 0.5) VX.shock(ctx, X, Y, r.R * 1.8, u * 2, ["#2a2018", "#6a5a48", "#b8a088", "#fff0d0"], 3);
  }, glow(g, r, ox, oy) { const u = r.t / r.dur; L0.glow(g, r.x - ox, r.y - oy, 50, "255,140,60", 0.6 * (1 - u)); } };

  // ---- the body, drawn from above into its own buffer: two wings of real feathers on a skeleton (shoulder,
  // elbow, wrist; the hand flexing back on the upstroke and folding in the plunge), coverts in scalloped rows,
  // the secondaries along the forearm, ten primaries fanned and fingered at the hand; the body, the short tail,
  // the S of the neck with the white head on it and the long bill laid forward, the pouch beneath it
  const PL = { cov: [[86, 76, 70], [116, 104, 96], [146, 134, 122], [176, 164, 150], [204, 194, 178], [230, 222, 206]], sec: [[58, 50, 48], [86, 76, 70], [114, 102, 94], [144, 132, 120], [172, 160, 146]], pri: [[30, 26, 26], [50, 44, 42], [74, 64, 60], [102, 90, 84], [132, 120, 110]],
    body: [[52, 48, 50], [84, 78, 78], [118, 112, 108], [156, 150, 142], [196, 190, 178]], head: [[150, 140, 126], [206, 198, 182], [238, 232, 218], [252, 248, 238]], crown: [236, 206, 110], neck: [[56, 28, 20], [92, 48, 30], [130, 74, 46]],
    bill: [[88, 78, 76], [132, 118, 110], [178, 162, 148], [214, 200, 184]], hook: [196, 70, 50], pouch: [[40, 36, 30], [62, 56, 44], [84, 76, 58]], ember: [[150, 50, 18], [232, 120, 40], [255, 196, 96]], foot: [[60, 64, 70], [96, 100, 106]] };
  const pkc = (c, fl) => (fl ? 0xffffffff : (255 << 24) | ((c[2] | 0) << 16) | ((c[1] | 0) << 8) | (c[0] | 0));
  function pelicanBuf(e) { const S = 128; if (!e._pb || e._pb.S !== S) { const [cv, cx] = K.canvas(S, S), img = cx.createImageData(S, S), [sc, sx] = K.canvas(S, S); e._pb = { S, cv, cx, img, d: new Uint32Array(img.data.buffer), sc, sx }; } return e._pb; }
  E.DRAW.pelican = (e, ctx, ox, oy, t, g, introY, fl) => {
    const Bf = pelicanBuf(e), S = Bf.S, C = S / 2, d = Bf.d; d.fill(0);
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 0, va = e.va + (e.state === "plunge" ? Math.sin(e.twist || 0) * 0.5 : 0), ca = Math.cos(va), sa = Math.sin(va);
    const bank = (e.bank || 0) * 0.55, fold = e.fold || 0, ph = (e.flap || 0) % 1, beat = Math.sin(ph * TAU);
    // the beat: down fast (0..0.4), up slow with the wrist flexed (0.4..1); gliding: flat, full span
    const down = ph < 0.4, ext = Math.max(0, (down ? 1 : 0.3 + 0.7 * Math.abs(Math.cos((ph - 0.4) / 0.6 * Math.PI))) * (1 - fold) + fold * 0.18), lift = down ? Math.cos(ph / 0.4 * Math.PI) : -Math.cos((ph - 0.4) / 0.6 * Math.PI);
    // project a point of the bird (u forward, v to its left, h up) into the buffer
    const proj = (u, v, h) => { const hh = h + v * Math.sin(bank) * 0.6, vv = v * Math.cos(bank * 0.6); return [C + u * ca - vv * sa, C + (u * sa + vv * ca) * 0.86 - hh]; };
    const put = (X, Y, c) => { X |= 0; Y |= 0; if (X < 0 || Y < 0 || X >= S || Y >= S) return; d[Y * S + X] = pkc(c, fl); };
    // a tapered feather from (u0,v0) along direction (du,dv), length l, width w; shaded across its vane
    const feather = (u0, v0, h0, du, dv, l, w, ramp, lit, ember) => {
      const nu = -dv, nv = du, n = Math.ceil(l * 2);
      for (let i = 0; i <= n; i++) {
        const f = i / n, ww = w * Math.pow(Math.sin(Math.min(1, f * 1.15) * Math.PI * 0.5 + 0.0001), 0.5) * (1 - f * 0.45), uu = u0 + du * l * f, v1 = v0 + dv * l * f;
        for (let o = -ww; o <= ww; o += 0.5) {
          const q = o / Math.max(0.5, ww), sideLit = (q < 0 ? 0.2 : -0.1) + lit;
          let k = Math.round(1 + sideLit * 2 - Math.abs(q) * 0.8 + PAL.bayer(i, o * 2) * 0.6); k = Math.max(0, Math.min(ramp.length - 1, k));
          let c = ramp[k]; if (Math.abs(q) < 0.12 && f < 0.85) c = ramp[Math.min(ramp.length - 1, k + 1)];      // the shaft
          if (q < -0.78) c = ramp[Math.min(ramp.length - 1, k + 2)]; else if (q > 0.85) c = ramp[Math.max(0, k - 1)];   // its lit margin, its shadowed one
          if (ember && f > 0.86 && q < -0.4) c = PL.ember[f > 0.95 ? 1 : 0];
          const [X, Y] = proj(uu + nu * o, v1 + nv * o, 0); put(X, Y, c);
        }
      }
    };
    // ---- the wings (the far one first: the one away from the light)
    for (const s of [1, -1]) {
      const lit = s > 0 ? 0.15 : -0.05;
      // the bones: shoulder, elbow, wrist, tip (angles from straight out, + = swept back)
      const hum = 0.1 + fold * 0.9, fore = 0.25 + (1 - ext) * 0.9 + fold * 1.3, hand = -0.05 + (1 - ext) * 1.5 + fold * 1.4, span = Math.cos(lift * 0.55);   // (a raised or lowered wing is foreshortened, seen from above)
      const dir = (a) => [-Math.sin(a), s * Math.cos(a)], L1 = 10 * span, L2 = 15 * span, L3 = 17 * span * (0.75 + ext * 0.25);
      const Sh = [2, s * 4], d1 = dir(hum), El = [Sh[0] + d1[0] * L1, Sh[1] + d1[1] * L1], d2 = dir(fore), Wr = [El[0] + d2[0] * L2, El[1] + d2[1] * L2], d3 = dir(hand), Tp = [Wr[0] + d3[0] * L3, Wr[1] + d3[1] * L3];
      // (folding, every feather comes to lie back along the body)
      const lay = (v2) => { const k = Math.min(1, fold * 1.15), x2 = v2[0] * (1 - k) - k, y2 = v2[1] * (1 - k), l = Math.hypot(x2, y2) || 1; return [x2 / l, y2 / l]; };
      const back = (a) => lay(dir(a + Math.PI / 2 * 0.98));
      // primaries: ten, fanned from the wrist along the hand, the outer five fingered; tipped in ember
      for (let i = 0; i <= 9; i++) { const f = i / 9, ru = Wr[0] + d3[0] * L3 * f * 0.55, rv = Wr[1] + d3[1] * L3 * f * 0.55, a = hand + 0.06 + (1 - f) * (0.55 + ext * 0.4), [du, dv] = lay(dir(a)), len = (13 + f * 9) * (0.8 + ext * 0.2); feather(ru, rv, 0, du, dv, len, 2.6 - f * 0.5, PL.pri, lit + lift * 0.15, i >= 6); }
      // secondaries along the forearm, trailing back
      for (let i = 0; i < 12; i++) { const f = i / 11, ru = El[0] + (Wr[0] - El[0]) * f, rv = El[1] + (Wr[1] - El[1]) * f, [du, dv] = back(fore - 0.15), len = 12 - f * 2; feather(ru, rv, 0, du, dv, len, 2.3, PL.sec, lit + lift * 0.2, false); }
      // tertials and the arm's own feathers by the body
      for (let i = 0; i < 6; i++) { const f = i / 5, ru = Sh[0] + (El[0] - Sh[0]) * f, rv = Sh[1] + (El[1] - Sh[1]) * f, [du, dv] = back(hum + 0.2), len = 11 - f; feather(ru, rv, 0, du, dv, len, 2.3, PL.sec, lit, false); }
      // coverts over the arm and forearm: shorter, paler, scalloped rows
      for (let row = 0; row < 2; row++) for (let i = 0; i < 16; i++) { const f = i / 15, A = f < 0.4 ? [Sh, El, f / 0.4] : [El, Wr, (f - 0.4) / 0.6], ru = A[0][0] + (A[1][0] - A[0][0]) * A[2], rv = A[0][1] + (A[1][1] - A[0][1]) * A[2], ang = (f < 0.4 ? hum : fore) + 0.2, [du, dv] = back(ang), [lu, lv] = dir(ang); feather(ru - du * row * 1.6 + lu * 0, rv - dv * row * 1.6, 0, du, dv, 6 - row * 1, 2, PL.cov, lit + 0.45 + lift * 0.2 - row * 0.1, false); }
      // the leading edge, lit
      for (const [A, Bp] of [[Sh, El], [El, Wr]]) for (let k = 0; k <= 20; k++) { const f = k / 20, [X, Y] = proj(A[0] + (Bp[0] - A[0]) * f, A[1] + (Bp[1] - A[1]) * f, 0); put(X, Y, s > 0 ? PL.cov[5] : PL.cov[4]); }
    }
    // ---- the tail: short and square
    for (let i = -3; i <= 3; i++) feather(-12, i * 1.2, 0, -1, i * 0.05, 7, 1.6, PL.sec, 0.2 - Math.abs(i) * 0.05, false);
    // the feet, tucked under it in flight; down and spread when it stands
    const lg = e.legs || 0;
    if (lg > 0.3) for (const s of [1, -1]) for (let k = 0; k < 5; k++) { const [X, Y] = proj(-4 + k * 0.6 * lg, s * (3 + k * 0.5), -k * 0.2); put(X, Y, PL.foot[k % 2]); put(X + 1, Y, PL.foot[0]); }
    // ---- the body: a long plump oval, lit on its upper left
    for (let u = -14; u <= 8; u += 0.5) { const f = (u + 14) / 22, w = 6.2 * Math.sin(Math.min(1, f * 1.1) * Math.PI * 0.95 + 0.15); for (let v = -w; v <= w; v += 0.5) { const q = v / w, l = 0.55 + q * 0.3 - (1 - f) * 0.2 + PAL.bayer(u * 2, v * 2) * 0.25; const [X, Y] = proj(u, v, 1); put(X, Y, PL.body[Math.max(0, Math.min(4, Math.round(l * 4)))]); } }
    // the neck's S folded on the shoulders: a chestnut ridge (the hindneck), the white throat either side
    const pk = e.peck || 0, hd = e.head || 0, neckOut = Math.max(0, pk) * 10 - Math.min(0, pk) * -3 + (e.state === "plunge" ? 4 : 0);
    for (let u = 4; u <= 9 + neckOut; u += 0.5) for (let v = -3.2; v <= 3.2; v += 0.5) { const q = v / 3.2, c = Math.abs(q) < 0.35 ? PL.neck[Math.abs(q) < 0.15 ? 2 : 1] : PL.head[Math.max(0, Math.min(3, Math.round(1.8 + q * 1.2)))]; const [X, Y] = proj(u, v + hd * 2, 2); put(X, Y, c); }
    // the head: white, the yellow wash on the crown, the eye pale with a dark centre
    const hu = 10 + neckOut, hv = hd * 2.4;
    for (let a = 0; a < 48; a++) for (let r = 0; r < 3.6; r += 0.5) { const an = a / 48 * TAU, uu = hu + Math.cos(an) * r * 1.15, vv = hv + Math.sin(an) * r, q = Math.sin(an), lit2 = 0.7 - q * 0.25 - r / 3.6 * 0.4; let c = PL.head[Math.max(0, Math.min(3, Math.round(lit2 * 3)))]; if (r < 2 && Math.cos(an) < 0.3) c = PL.crown; const [X, Y] = proj(uu, vv, 3); put(X, Y, c); }
    for (const s of [1, -1]) { const [X, Y] = proj(hu + 1, hv + s * 2.2, 3); put(X, Y, [236, 220, 180]); put(X + (s > 0 ? 0 : 1), Y, [30, 24, 20]); }
    // the bill, long and flat, a red hook at its tip; the pouch under it (dark skin, glowing when full of lava)
    const bl = 20 + Math.max(0, pk) * 4, load = e.load || 0;
    for (let u = 0; u <= bl; u += 0.5) { const f = u / bl, w = 1.6 - f * 0.5, uu = hu + 2 + u; for (let v = -w; v <= w; v += 0.5) { const q = v / w; let c = PL.bill[Math.max(0, Math.min(3, Math.round(2 - q * 1 - f * 0.6)))]; if (f > 0.93) c = PL.hook; const [X, Y] = proj(uu, hv + v, 3.5); put(X, Y, c); }
      if (f > 0.08 && f < 0.85) { const pw = 1.2 + Math.sin((f - 0.08) / 0.77 * Math.PI) * (1.2 + load * 2.6); for (const s of [1, -1]) for (let v = 1.4; v < 1.4 + pw; v += 0.5) { let c = PL.pouch[v > pw ? 0 : 1]; if (load > 0.25) { const n = K.noise(u / 3 + t * 1.6, v + e.x * 0.01); c = n > 0.6 ? FIRE_RGB[4] : n > 0.4 ? FIRE_RGB[3] : FIRE_RGB[2]; if (v > 1.4 + pw - 0.6) c = [90, 30, 12]; } const [X, Y] = proj(uu, hv + s * v, 3.2); put(X, Y, c); } } }
    Bf.cx.putImageData(Bf.img, 0, 0);
    // ---- its shadow on the ground: the same silhouette, smaller and softer the higher it is
    const hz = Math.min(1, z / 110), ssc = 1 - hz * 0.45; Bf.sx.clearRect(0, 0, S, S); Bf.sx.globalCompositeOperation = "source-over"; Bf.sx.drawImage(Bf.cv, 0, 0); Bf.sx.globalCompositeOperation = "source-in"; Bf.sx.fillStyle = "#0a0606"; Bf.sx.fillRect(0, 0, S, S); Bf.sx.globalCompositeOperation = "source-over";
    ctx.save(); ctx.globalAlpha = 0.36 * (1 - hz * 0.5); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(ssc, ssc * 0.8); ctx.drawImage(Bf.sc, -C, -C); ctx.restore();
    ctx.drawImage(Bf.cv, Math.round(x - C), Math.round(y - z - C));
    if (g && load > 0.3) glow(g, x + ca * 26, y - z + sa * 22, 24, "255,130,40", 0.5);
    if (g) glow(g, x, y - z, 30, "255,120,50", 0.08);       // the crater's light on its underside
    if (e.state === "hover" || e.state === "bank" && e.st < 0.5 || e.state === "climb" && e.st < 0.4) telegraph(ctx, x, y - z - 30, t);
  };
  const FIRE_RGB = [[58, 10, 6], [138, 30, 8], [210, 80, 26], [248, 150, 46], [255, 214, 110], [255, 246, 216]];
  // a drip of lava from its pouch, falling to the ground with a hiss
  E.FX.drip = { draw(ctx, r, ox, oy) { const u = r.t / r.dur, h = (r.z || 40) * (1 - u * u); ctx.fillStyle = "#ffc04a"; ctx.fillRect(Math.round(r.x - ox), Math.round(r.y - oy - h), 1, 2); if (u > 0.95) { ctx.fillStyle = "#c8400e"; ctx.fillRect(Math.round(r.x - ox) - 1, Math.round(r.y - oy), 3, 1); } } };
  // the pour: a stream falling from the pouch, splashing, a pool of fire spreading where it lands, cooling
  E.FX.lavapour = {
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (r.t < 0.25 || t - (r.hitT[key] ?? -9) < 0.7) return; const R2 = r.R * Math.min(1, (r.t - 0.2) / 0.25) * (r.t > r.dur - 0.8 ? (r.dur - r.t) / 0.8 : 1); if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < R2 && q._api.hurt(r.dmg || 1, r.x, r.y, "flames")) { r.hitT[key] = t; E.burn(q, 2); } },
    draw(ctx, r, ox, oy, t) {
      const X = r.x - ox, Y = r.y - oy, z = r.z || 40;
      if (r.t < 0.7 && r.z > 1) { const u = Math.min(1, r.t / 0.22); for (let s = 0; s < z * u; s++) { const w = 2 + Math.sin(s * 0.7 + t * 30) * 0.8; ctx.fillStyle = s % 4 === 0 ? "#fff2b0" : s % 2 ? "#ffc04a" : "#f07a1e"; ctx.fillRect(Math.round(X - w / 2 + Math.sin(s * 0.3) * 1.5), Math.round(Y - z + s), Math.ceil(w), 1); } }
      if (r.t > 0.2) {
        if (!r.splash) { r.splash = 1; VX.spray(r.x, r.y - 2, 16, ["#3a0806", "#c8400e", "#f07a1e", "#ffc04a", "#fff2b0", "#ffffff"], { sp: 90, g: 300, life: 0.6 }); Combat.shake = Math.min(1, Combat.shake + 0.2); }
        const grow = Math.min(1, (r.t - 0.2) / 0.25), cool = r.t > r.dur - 1.2 ? (r.t - (r.dur - 1.2)) / 1.2 : 0, R2 = r.R * grow;
        for (let yy = -R2 * 0.7; yy <= R2 * 0.7; yy += 1) for (let xx = -R2; xx <= R2; xx += 1) { const d2 = Math.hypot(xx / R2, yy / (R2 * 0.7)) + (K.noise((xx + r.x) / 5, (yy + r.y) / 5) - 0.5) * 0.4; if (d2 > 1) continue; const v = K.noise((xx + r.x) / 6 + t * 0.4, (yy + r.y) / 6); ctx.fillStyle = cool > 0.6 ? "#2a1210" : cool > 0.2 ? (v > 0.6 ? "#8a2a10" : "#4a1a10") : d2 > 0.85 ? "#7a1a0a" : v > 0.7 ? "#fff2b0" : v > 0.5 ? "#ffc04a" : "#f07a1e"; ctx.fillRect(Math.round(X + xx), Math.round(Y + yy), 1, 1); }
      }
    },
    glow(g, r, ox, oy) { if (r.t > 0.3) L0.glow(g, r.x - ox, r.y - oy, 40, "255,130,40", 0.5 * (1 - r.t / r.dur)); },
  };
  E.NET.pelican = { ser: (q, o) => { o.va = r2(q.va); o.z = r1(q.z); o.ld = r2(q.load); o.fp = r2(q.flap); o.bk = r2(q.bank); o.fo = r2(q.fold); o.lg = r2(q.legs); o.pk = r2(q.peck); o.hd = r2(q.head); o.tw = r1(q.twist); o.tx = r1(q.tx); o.ty = r1(q.ty); }, app: (e, o) => { e.va = o.va; e.z = o.z; e.load = o.ld; e.flap = o.fp; e.bank = o.bk; e.fold = o.fo; e.legs = o.lg; e.peck = o.pk; e.head = o.hd; e.twist = o.tw; e.tx = o.tx; e.ty = o.ty; } };

  // (the gargoyle: js/gargoyle.js)

  // ================================================================== the moai
  // TRUTH. A moai of Rapa Nui: a monolithic head and torso carved from volcanic tuff, the head a third of the
  //   whole: a heavy brow over deep sockets, a long straight nose, a thin pursed mouth, a jutting chin, long
  //   ears; on its head a pukao, a cylinder of red scoria worn like a topknot; its eyes, on the great days, were
  //   set with white coral and obsidian. Most stand buried to the chest. On this mountain one wakes: it slides
  //   under the ash like a swimmer and rises where it means to.
  // FIGHT. Its own ways, not a tiki's: it SINKS (the ash closes over it) and RISES under you (a ring of cracks
  //   first); its eyes open and it GAZES, a beam that sweeps an arc across the ground (caught in it you are
  //   slowed and stung, the stone creeping over you); it LAUNCHES its pukao, which rolls and bounces off the
  //   rock; when you're close it HEAVES its whole buried body up and SLAMS down.
  ST.moai = { hp: 230, r: 12, mat: "stone", kb: 0, noStun: true, barY: 52, colors: ["#8a7a6a", "#c8402a", "#f4f0e8"] };
  E.SETUP.moai = (e) => { e.cd = rnd(1.2, 2.2); e.hitSet = {}; e.sink = 0; e.eyes = 0; e.pukao = 1; e.rise = 0; e.gazeA = 0; };
  AI.moai = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false;
    e.untouchable = e.sink > 0.85; e.armor = st === "slammed" ? 1.5 : st === "gaze" ? 1.2 : 0.8;
    if (e.pukao < 1 && st !== "launch") e.pukao = Math.min(1, e.pukao + dt * 0.2);
    if (!e.alerted || st === "idle" || st === "watch") {
      e.state = e.alerted ? "watch" : "idle"; e.sink += (0 - e.sink) * Math.min(1, dt * 2); e.rise += (0 - e.rise) * Math.min(1, dt * 3);
      if (e.alerted && e.cd <= 0) { const r = Math.random(); if (d < 60 && r < 0.6) { e.state = "heave"; e.st = 0; sfx(api, "stoneWake"); } else if (d > 150 || r < 0.25) { e.state = "sink"; e.st = 0; sfx(api, "stoneGrind"); } else if (e.pukao >= 1 && r < 0.6) { e.state = "launch"; e.st = 0; e.aim = toP; sfx(api, "stoneGrind"); } else { e.state = "windGaze"; e.st = 0; e.gazeA = toP - 1.1 * (Math.random() < 0.5 ? 1 : -1); e.gaze0 = e.gazeA; sfx(api, "chant"); } }
    } else if (st === "sink") { e.sink = sm(u / 0.7); if (u > 0.8) { e.state = "under"; e.st = 0; e.tx = P.x + (P.vx || 0) * 0.5; e.ty = P.y + (P.vy || 0) * 0.5; } }
    else if (st === "under") {
      // a ripple through the ash runs toward you; the cracks open where it will rise
      const dx = e.tx - e.x, dy = e.ty - e.y, dd = Math.hypot(dx, dy); if (dd > 4) { const nx = e.x + dx / dd * Math.min(dd, 130 * dt), ny = e.y + dy / dd * Math.min(dd, 130 * dt); if (!Level.solidAt(nx, ny) && !Level.waterAt(nx, ny)) { e.x = nx; e.y = ny; } else e.tx = e.x, e.ty = e.y; }
      if (dd <= 4 || u > 2) { e.state = "risecrack"; e.st = 0; L.fx.push({ kind: "risecrack", x: e.x, y: e.y, t: 0, dur: 0.75, R: 26 }); sfx(api, "stoneWake"); }
    } else if (st === "risecrack") { if (u > 0.75) { e.state = "burst"; e.st = 0; e.hitSet = {}; Combat.shake = Math.min(1, Combat.shake + 0.4); sfx(api, "stone"); for (let k = 0; k < 20; k++) Combat.addPart({ x: e.x + rnd(-14, 14), y: e.y - rnd(0, 10), vx: rnd(-120, 120), vy: rnd(-160, -40), g: 320, life: 0.8, col: k % 2 ? "#6a5a50" : "#3a302a", size: 2, kind: "debris" }); } }
    else if (st === "burst") { e.sink = Math.max(0, 1 - u / 0.2); e.rise = u < 0.3 ? sm(u / 0.15) : Math.max(0, 1 - (u - 0.3) / 0.4); if (u < 0.25) hitAny(e, e.x, e.y - 6, 26, 2, e.hitSet, "rock"); if (u > 0.8) { e.state = "watch"; e.st = 0; e.cd = rnd(1.4, 2.2); } }
    else if (st === "windGaze") { e.eyes = sm(u / 0.7); if (u > 0.75) { e.state = "gaze"; e.st = 0; e.hitT = {}; sfx(api, "wispBeam"); } }
    else if (st === "gaze") {
      // the beam sweeps from one side of you to the other
      e.gazeA = e.gaze0 + (2.2 * Math.sign(angDiff(toP, e.gaze0) || 1)) * sm(u / 1.3);
      const ex = e.x, ey = e.y - 30, ca = Math.cos(e.gazeA), sa = Math.sin(e.gazeA);
      let len = 180; for (let s = 8; s < 180; s += 6) if (Level.solidAt(ex + ca * s, ey + 30 + sa * s)) { len = s; break; } e.gazeLen = len;
      for (const q of E.alive || []) { const k = keyOf(q), px = q.x - ex, py = q.y - 10 - ey, along = px * ca + py * sa, perp = Math.abs(-px * sa + py * ca); if (along > 4 && along < len && perp < 9 && t - (e.hitT[k] ?? -9) > 0.6) { if (q._api.hurt(1, q.x, q.y, "gaze")) { e.hitT[k] = t; q.stoneT = 1.6; } } }
      if (u > 1.35) { e.state = "watch"; e.st = 0; e.eyes = 0; e.cd = rnd(1.6, 2.4); }
    } else if (st === "launch") {
      e.pukao = Math.max(0, 1 - u / 0.45);
      if (u > 0.45 && !e.fired) { e.fired = 1; L.shots.push({ kind: "pukao", x: e.x, y: e.y - 6, vx: Math.cos(e.aim) * 150, vy: Math.sin(e.aim) * 150, t: 0, life: 3.4, r: 9, dmg: 2, bounces: 2, rot: 0 }); sfx(api, "throw"); }
      if (u > 0.8) { e.fired = 0; e.state = "watch"; e.st = 0; e.cd = rnd(1.4, 2); }
    } else if (st === "heave") { e.rise = sm(u / 0.6); if (u > 0.6) { e.state = "slam"; e.st = 0; L.fx.push({ kind: "quake", x: e.x, y: e.y, t: 0, dur: 0.55, R: 80, dmg: 2 }); Combat.shake = Math.min(1, Combat.shake + 0.5); sfx(api, "stone"); } }
    else if (st === "slam") { e.rise = Math.max(0, 1 - u / 0.15); if (u > 0.2) { e.state = "slammed"; e.st = 0; } }
    else if (st === "slammed") { if (u > 0.9) { e.state = "watch"; e.st = 0; e.cd = rnd(1.2, 2); } }
    e.face = Math.cos(toP) >= 0 ? 1 : -1;
    // the head grinds round to follow you (slowly; stone)
    const wantYaw = Math.max(-1.1, Math.min(1.1, Math.atan2(P.x - e.x, (P.y - e.y) + 60) * 0.9));
    const oy0 = e.yaw || 0; e.yaw = oy0 + Math.max(-dt * 0.8, Math.min(dt * 0.8, wantYaw - oy0)); if (Math.abs(e.yaw - oy0) > dt * 0.4 && Math.random() < dt * 3) Combat.addPart({ x: e.x + rnd(-8, 8), y: e.y - 40, vx: rnd(-6, 6), vy: 10, g: 60, life: 0.6, col: "#8a7a68", size: 1, kind: "dust" });
  };
  // the topple: wounded, it throws itself flat along a line like a felled moai, crushing what's under it, and grinds up again
  const moaiAI0 = AI.moai;
  AI.moai = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st;
    if (st === "windTopple") { e.aim += angDiff(Math.atan2(P.y - e.y, P.x - e.x), e.aim) * Math.min(1, dt * 2); if (u > 0.9) { e.state = "topple"; e.st = 0; e.hitSet = {}; sfx(api, "stoneGrind"); } return; }
    if (st === "topple") { if (u > 0.3 && !e.fell) { e.fell = 1; Combat.shake = Math.min(1, Combat.shake + 0.7); sfx(api, "stone"); for (let s2 = 20; s2 <= 104; s2 += 14) { const x2 = e.x + Math.cos(e.aim) * s2, y2 = e.y + Math.sin(e.aim) * s2; hitAny(e, x2, y2, 16, 2, e.hitSet, "rock"); VX.billow(x2, y2, 2, "dust", { sp: 30, rise: 8, size: 2.5, grow: 4 }); } } if (u > 0.4) { e.state = "toppled"; e.st = 0; e.fell = 0; } return; }
    if (st === "toppled") { e.armor = 1.6; if (u > 1.5) { e.state = "watch"; e.st = 0; e.cd = rnd(1.2, 2); } return; }
    if ((st === "watch") && e.alerted && e.cd <= 0 && e.hp < e.max * 0.5 && d < 110 && Math.random() < 0.35) { e.state = "windTopple"; e.st = 0; e.aim = Math.atan2(P.y - e.y, P.x - e.x); sfx(api, "stoneWake"); return; }
    return moaiAI0.call(this, e, dt, t, P, L, api, d);
  };
  // the pukao, rolling: a cylinder of red scoria tumbling end over end, bouncing off the rock
  E.SHOT_TICK.pukao = (s, L, dt) => {
    s.rot += dt * 10; const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt;
    if (Level.solidAt(nx, s.y + 6)) { if (s.bounces-- <= 0) return true; s.vx = -s.vx; Combat.shake = Math.min(1, Combat.shake + 0.15); window.Ambience && Ambience.sfx && Ambience.sfx("stone"); }
    if (Level.solidAt(s.x, ny + 6)) { if (s.bounces-- <= 0) return true; s.vy = -s.vy; Combat.shake = Math.min(1, Combat.shake + 0.15); window.Ambience && Ambience.sfx && Ambience.sfx("stone"); }
    if (Math.random() < 0.4) Combat.addPart({ x: s.x, y: s.y + 6, vx: rnd(-20, 20), vy: -10, life: 0.5, col: "#8a6a5a", size: 1, kind: "dust" });
  };
  E.SHOT_DRAW.pukao = (ctx, s, x, y, t) => {
    ctx.fillStyle = "rgba(10,6,6,0.35)"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y + 7), 9, 3, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(Math.round(x), Math.round(y - 2)); ctx.rotate(s.rot);
    const R = [["#4a1a12"], ["#8a2a1a"], ["#b83a22"], ["#d8583a"]];
    for (let yy = -6; yy <= 6; yy++) for (let xx = -8; xx <= 8; xx++) { if (Math.abs(yy) > 6 - (Math.abs(xx) > 7 ? 2 : 0)) continue; const l = -yy * 0.12 + (xx < -6 ? -0.4 : 0); ctx.fillStyle = (K.hash2(xx + 20, yy + 20, 4) > 0.85 ? "#3a1410" : R[l > 0.4 ? 3 : l > 0 ? 2 : l > -0.4 ? 1 : 0][0]); ctx.fillRect(xx, yy, 1, 1); }
    ctx.restore();
  };
  // the cracks where it will rise: a ring that opens and glows
  E.FX.risecrack = { draw(ctx, r, ox, oy, t) { const u = r.t / r.dur; VX.cracks(ctx, r.x - ox, r.y - oy, r.R, u, ["#0a0806", "#2a1a12", "#5a3a2a", "#ff8a3a"], 9, 7, [255, 140, 60]); ctx.strokeStyle = `rgba(255,150,70,${0.3 + u * 0.5})`; ctx.beginPath(); ctx.ellipse(Math.round(r.x - ox), Math.round(r.y - oy), r.R * (1.4 - u * 0.4), r.R * 0.55 * (1.4 - u * 0.4), 0, 0, TAU); ctx.stroke(); } };
  // the moai, as a carved thing in the round: the head a block of tuff with rounded edges that TURNS to follow you
  // (the face and its features moving across the turning block, an ear coming into view on the side), the brow a
  // shelf over deep sockets, the nose long with flared nostrils, the upper lip pouting, the chin jutting; below it
  // (as it heaves) the neck and the narrow torso, the long hands carved flat on the belly. Rano Raraku tuff, grey-
  // gold: rain streaks running down it, pits, lichen in orange and grey-green. The pukao of red scoria on top.
  // Below half its life, cracks of fire open across it.
  const TFR = [[40, 34, 30], [66, 58, 50], [96, 86, 72], [130, 118, 98], [164, 150, 124], [194, 180, 150], [220, 208, 178]];
  const SCO = [[56, 18, 12], [100, 34, 22], [146, 56, 34], [186, 86, 52], [214, 124, 82]];
  // the cross-section of a block with rounded edges (a superellipse), turned by yaw: for each screen column the
  // nearest surface point, its normal, and where it is on the block (X across, Z front to back)
  function section(a, b, yaw, out) {
    const N = 96, cy = Math.cos(yaw), sy = Math.sin(yaw); out.length = 0;
    for (let i = 0; i < N; i++) { const p = i / N * TAU, c = Math.cos(p), s = Math.sin(p), X = a * Math.sign(c) * Math.sqrt(Math.abs(c)), Z = b * Math.sign(s) * Math.sqrt(Math.abs(s)), sx = X * cy + Z * sy, depth = -X * sy + Z * cy; let nx = Math.sign(X) * X * X * X / (a * a * a * a), nz = Math.sign(Z) * Z * Z * Z / (b * b * b * b); nx = X * X * X / Math.pow(a, 4); nz = Z * Z * Z / Math.pow(b, 4); const l = Math.hypot(nx, nz) || 1; out.push({ sx, depth, X, Z, nx: (nx / l) * cy + (nz / l) * sy }); }
    return out;
  }
  const secA = [], secB = [];
  function columns(a, b, yaw, cols, sec) {
    section(a, b, yaw, sec); const W = Math.ceil(Math.max(a, b) * 1.5); cols.length = 0;
    for (let x = -W; x <= W; x++) { let best = null; for (let k = 0; k < sec.length; k++) { const q = sec[k], n = sec[(k + 1) % sec.length]; if ((q.sx - x - 0.5) * (n.sx - x - 0.5) <= 0) { const f = Math.abs(n.sx - q.sx) > 1e-4 ? (x + 0.5 - q.sx) / (n.sx - q.sx) : 0, d = q.depth + (n.depth - q.depth) * f; if (!best || d > best.depth) best = { x, depth: d, X: q.X + (n.X - q.X) * f, Z: q.Z + (n.Z - q.Z) * f, nx: q.nx + (n.nx - q.nx) * f }; } } if (best) cols.push(best); }
    return cols;
  }
  const colsH = [], colsT = [];
  function drawMoaiInto(B, e, t, show) {
    const yaw = e.yaw || 0, cr = e.hp < e.max * 0.5, ey = e.eyes || 0, base = B.H - 8;
    const put = (x, y, c) => B.put(B.C + x, y, c);
    // ---- the torso (narrow, the hands on the belly), only when it heaves up
    const torsoH = Math.max(0, show - 64);
    if (torsoH > 0) {
      columns(15, 10, yaw, colsT, secB);
      for (const c of colsT) for (let yy = 0; yy < torsoH; yy++) {
        const y = base - yy, f = yy / 46, front = c.Z > 4;
        let l = 0.5 - c.nx * 0.35 + (K.noise(c.X * 0.6, 0.3) - 0.5) * 0.25 - f * 0.1;
        // the long hands carved flat on the belly, fingers almost meeting
        if (front && yy > 8 && yy < 18 && Math.abs(Math.abs(c.X) - (7 - (yy - 8) * 0.4)) < 1.2) l -= 0.28;
        if (front && yy > 8 && yy < 18 && Math.abs(Math.abs(c.X) - (8.5 - (yy - 8) * 0.4)) < 0.6) l += 0.2;
        if (front && yy > 3 && yy < 6 && Math.abs(c.X) < 9) l -= 0.15;                // the hami, the loincloth's band
        put(c.x, y, RS.shade(TFR, l, c.x, y));
      }
    }
    // ---- the head
    const top = base - show, hh = Math.min(64, show);
    columns(13, 11, yaw, colsH, secA);
    for (const c of colsH) for (let yy = 0; yy < hh; yy++) {
      const y = base - torsoH - yy, hy = 64 - yy;                      // hy: 0 at the crown .. 64 at the chin's foot
      if (hy < 0) continue;
      const front = c.Z > 6, side = Math.abs(c.X) > 10, X = c.X;
      // the jaw narrows a touch at the bottom; the crown rounds off
      if (hy > 58 && Math.abs(X) > 11) continue; if (hy < 3 && Math.abs(X) > 9 + hy) continue;
      let l = 0.44 - c.nx * 0.42 - (hy < 6 ? -0.12 : 0) + (K.noise(X * 0.55 + 7, hy * 0.06) - 0.5) * 0.16;
      if (front) {
        const ax = Math.abs(X);
        if (hy > 13 && hy < 17) l += 0.32;                                                    // the brow's lit shelf
        if (hy >= 17 && hy < 27 && ax > 2.5 && ax < 10.5) l -= hy < 21 ? 0.75 : 0.5;          // the sockets, deep under it
        if (hy >= 17 && hy < 42 && ax < 3.4) l += X < 0 ? 0.38 : -0.3;                        // the long nose, lit on one side
        if (hy >= 38 && hy < 42 && ax > 2 && ax < 5.5) l -= 0.45;                             // its flared nostrils
        if (hy >= 43 && hy < 46) l += 0.25;                                                   // the upper lip, pouting
        if (hy >= 46 && hy < 48 && ax < 7.5) l -= 0.8;                                        // the thin mouth
        if (hy > 49 && hy < 58 && ax < 8) l += 0.2 - (hy - 49) * 0.03;                         // the jutting chin
        if (hy > 57) l -= 0.3;                                                                // the shadow under it
        // the eyes: white coral and obsidian, lit when it gazes
        if (hy >= 20 && hy < 24 && ax > 4 && ax < 9 && ey > 0.05) { const pupil = Math.abs(ax - 6.5) < 1.2; put(c.x, y, pupil ? (ey > 0.4 ? [255, 246, 176] : [20, 16, 20]) : [236, 230, 214]); continue; }
      }
      if (side && hy > 16 && hy < 44) { const ex = 15 - Math.abs(X); if (ex < 3.5) l += hy < 20 || hy > 40 ? -0.1 : (Math.abs(hy - 30) < 6 ? -0.3 : 0.12); }   // the long ear and its lobe
      // rain streaks down it, pits, lichen
      l -= Math.max(0, K.noise(X * 1.3 + 30, 0.5) - 0.62) * 0.9 * Math.min(1, hy / 20);
      let col = RS.shade(TFR, l, c.x, y);
      if (K.hash2(Math.round(X * 2) + 99, hy, 7) > 0.965) col = TFR[1];
      const lich = K.noise(X * 0.5 + 11, hy * 0.2 + 3); if (lich > 0.83 && hy > 6 && hy < 14 || lich > 0.88 && (hy > 50 || Math.abs(X) > 11)) col = lich > 0.9 ? [150, 112, 60] : [98, 106, 76];
      if (c === colsH[0] || c === colsH[colsH.length - 1]) col = TFR[0];
      // cracks of fire, once it's wounded
      if (cr && Math.abs(K.noise(X * 0.25 + 50, hy * 0.08) - 0.5) < 0.018 && hy > 8) col = Math.sin(t * 6 + hy) > 0 ? [255, 190, 90] : [230, 100, 40];
      put(c.x, y, col);
    }
    // the pukao: a cylinder of red scoria on the crown, pitted, its top lit
    const pk2 = e.pukao || 0; if (pk2 > 0.05 && show > 56) { const h = Math.round(13 * pk2), y0 = base - torsoH - 64; for (let yy = 0; yy < h; yy++) for (let xx = -12; xx <= 12; xx++) { const r = yy === h - 1 ? Math.abs(xx) / 12 : 0, top2 = yy >= h - 3; if (Math.abs(xx) > 12 - (top2 ? (yy - (h - 3)) : 0)) continue; const l = top2 ? 0.85 - Math.abs(xx) * 0.02 : 0.6 - xx / 12 * 0.4; let col = RS.shade(SCO, l, xx, yy); if (K.hash2(xx + 40, yy + (e.id || 0), 5) > 0.88) col = SCO[0]; void r; put(xx, y0 - yy, col); } }
  }
  E.DRAW.moai = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), sink = e.sink || 0, rise = e.rise || 0;
    const show = Math.round((1 - sink) * (64 + rise * 46));            // how much stands above the ground
    if (e.state === "topple" || e.state === "toppled") { drawTopple(e, ctx, x, y, t, fl); return; }
    if (show > 2) {
      ctx.fillStyle = "rgba(10,6,6,0.38)"; ctx.beginPath(); ctx.ellipse(x + 3, y, 20, 6, 0, 0, TAU); ctx.fill();
      const B = RS.buf(e, "_mb", 72, 140); B.clear(); B.fl = fl; drawMoaiInto(B, e, t, show); B.draw(ctx, x, y - B.H / 2 + 8);
    }
    // the ash heaped round where it stands, and the ripple when it travels under
    for (let k = 0; k < 22; k++) { const a = Math.PI + k / 21 * Math.PI, r = 19 + K.hash2(k, 3, 2) * 3; ctx.fillStyle = k % 3 ? "#3a3236" : "#5a4e50"; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.3), 3, 2); }
    if (e.state === "under") for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + t * 3; ctx.fillStyle = k % 2 ? "#6a6064" : "#8a7e78"; ctx.fillRect(Math.round(x + Math.cos(a) * 12), Math.round(y + Math.sin(a) * 4), 2, 1); }
    // the gaze: a beam of pale fire from the eyes across the ground
    if (e.state === "gaze") { const len = e.gazeLen || 180; VX.beam(ctx, x, y - show + 22, e.gazeA, len, 3, ["#5a4a2a", "#a88a4a", "#e8d08a", "#fff2b0", "#fffbe8", "#ffffff"], t, 3, 0.8); if (g) for (let s = 0; s < len; s += 30) glow(g, x + Math.cos(e.gazeA) * s, y - show + 22 + Math.sin(e.gazeA) * s * 0.8, 20, "255,236,170", 0.35); }
    if (e.state === "windGaze" && g) for (const side of [-1, 1]) glow(g, x + side * 6, y - show + 22, 10, "255,236,170", 0.5 * (e.eyes || 0));
    if (e.hp < e.max * 0.5 && g && show > 10) glow(g, x, y - show * 0.5, 30, "255,120,50", 0.18);
    if (e.state === "windGaze" || e.state === "heave" || e.state === "windTopple" || e.state === "launch" && e.st < 0.4) telegraph(ctx, x, y - show - 22, t);
    if (e.state === "windTopple") { // the strip it will fall across, darkening on the ground
      const u = Math.min(1, e.st / 0.9), ca = Math.cos(e.aim), sa = Math.sin(e.aim); for (let s2 = 10; s2 < 110 * u; s2 += 3) for (let o = -12; o <= 12; o += 3) { ctx.fillStyle = `rgba(20,8,6,${0.18 + u * 0.3})`; ctx.fillRect(Math.round(x + ca * s2 - sa * o), Math.round(y + sa * s2 * 0.8 + ca * o * 0.6), 3, 2); }
    }
  };
  // fallen on its face: the whole carving lying across the ground the way it fell, then grinding back upright
  function drawTopple(e, ctx, x, y, t, fl) {
    const u = e.state === "topple" ? Math.min(1, e.st / 0.35) : 1 - Math.max(0, (e.st - 0.9) / 0.6), ang = e.aim, ca = Math.cos(ang), sa = Math.sin(ang), L2 = 104 * sm(u);
    ctx.fillStyle = "rgba(10,6,6,0.4)"; for (let s2 = 0; s2 < L2; s2 += 2) { ctx.fillRect(Math.round(x + ca * s2 - 10), Math.round(y + sa * s2 * 0.8 - 3), 20, 6); }
    for (let s2 = 0; s2 < L2; s2 += 1) for (let o = -11; o <= 11; o++) { const f = s2 / 104, l = 0.55 - o / 11 * 0.3 + (K.noise(s2 * 0.2, o * 0.3) - 0.5) * 0.3 - (f > 0.62 ? 0 : 0.1); ctx.fillStyle = fl ? "#fff" : css(RS.shade(f > 0.92 ? SCO : TFR, l, s2, o)); ctx.fillRect(Math.round(x + ca * s2 - sa * o * 0.6), Math.round(y - 8 + sa * s2 * 0.8 + ca * o * 0.5 - (1 - u) * 30 * (1 - f)), 1, 1); }
  }
  E.NET.moai = { ser: (q, o) => { o.yw = r2(q.yaw); o.am = r2(q.aim); o.sk = r2(q.sink); o.ey = r2(q.eyes); o.pk = r2(q.pukao); o.rs = r2(q.rise); o.ga = r2(q.gazeA); o.gl = r1(q.gazeLen); }, app: (e, o) => { e.yaw = o.yw; e.aim = o.am; e.sink = o.sk; e.eyes = o.ey; e.pukao = o.pk; e.rise = o.rs; e.gazeA = o.ga; e.gazeLen = o.gl; } };

  // ================================================================== the aqrabuamelu: its venom (the creature itself is js/aqrab.js)
  E.SHOT_DRAW.venomglob = (ctx, s, x, y) => { ctx.fillStyle = "#3a5a10"; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 5); ctx.fillStyle = "#9ad040"; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 2, 3, 3); ctx.fillStyle = "#e8ffb0"; ctx.fillRect(Math.round(x), Math.round(y) - 2, 1, 1); };
  E.SHOT_END.venomglob = (s, L) => { L.fx.push({ kind: "venompool", x: s.x, y: s.y + 30, t: 0, dur: 4, R: 12, dmg: 1 }); };
  E.FX.venompool = {
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (t - (r.hitT[key] ?? -9) < 1 || r.t > r.dur - 0.5) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(1, r.x, r.y, "venom")) r.hitT[key] = t; },
    draw(ctx, r, ox, oy, t) { const u = r.t / r.dur, R2 = r.R * Math.min(1, r.t / 0.3); for (let yy = -R2 * 0.6; yy <= R2 * 0.6; yy++) for (let xx = -R2; xx <= R2; xx++) { const d2 = Math.hypot(xx / R2, yy / (R2 * 0.6)) + (K.noise((xx + r.x) / 4, (yy + r.y) / 4) - 0.5) * 0.4; if (d2 > 1) continue; ctx.fillStyle = d2 > 0.8 ? `rgba(40,60,10,${0.7 * (1 - u)})` : (K.noise((xx + r.x) / 3 + t, yy / 3) > 0.6 ? `rgba(200,255,120,${0.8 * (1 - u)})` : `rgba(110,170,40,${0.75 * (1 - u)})`); ctx.fillRect(Math.round(r.x - ox + xx), Math.round(r.y - oy + yy), 1, 1); } },
  };

  // ================================================================== the book, the shards
  Object.assign(Gear.ELEMENT_OF, { magmagecko: "fire", gila: "fire", gilanui: "fire", flametiki: "fire", pelican: "fire", gargoyle: "earth", moai: "earth", aqrab: "earth", mootail: "fire" });
  Object.assign(Gear.BEASTS, {
    magmagecko: ["Magma gecko", "fire", "The fire gecko, grown in the mountain's heat: faster, rolling longer, its trail burning."],
    gila: ["The Gila monster", "fire", "Beaded black and salmon, slow until it isn't. Its venom burns. It climbs the rock and spits from above."],
    gilanui: ["Moʻo-Ahi, the giant Gila monster", "fire", "The Gila grown to the size of a canoe. A tongue like a spear, venom in volleys, a sweeping tail it sheds to fight on by itself while it climbs the walls. Boss of the lava tubes."],
    flametiki: ["The flame-breathing tiki", "fire", "Charred koa with a kukui torch. It draws breath (the cone shows on the ground) and breathes across the torch, sweeping the fire after you. Then it coughs smoke: strike it then."],
    pelican: ["The magma pelican", "fire", "It scoops lava in its pouch from the fire, flings globs ahead of you as it comes, then pours on the move, chasing you with a trail of burning pools, and flings the last of it in a fan. Low and empty, it stabs with its bill."],
    gargoyle: ["The gargoyle", "earth", "Asleep as stone on the arches of the tubes. Awake: a knuckle-walking brute of basalt, magma in its cracks. It pounces (three times over when hurt), rears and scythes with its stone wings, throws its head back and sweeps a stream of molten rock across you, and beats up out of reach to stoop on you from the sky. Strike it too often and it hardens to stone, then bursts it in shards."],
    moai: ["The moai of the summit", "earth", "A head of tuff with a red topknot, its body buried. It travels under the ash and rises beneath you, sweeps a gaze that turns flesh slow as stone, launches its topknot rolling, and heaves itself up to slam."],
    aqrab: ["The aqrabuamelu", "earth", "A scorpion-man of the mountain's gate: a man's upper body rising from a scorpion's. It scuttles in bursts and freezes. The man cuts three times with a bronze khopesh; the claws gape and seize whoever stands in front, and the tail stings what they hold; the sting drives down where its ring locks; it flicks venom in a fan. Go to its side, and keep moving."],
  });
})();
