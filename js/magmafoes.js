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
      if (e.cd <= 0 && d < 130) { e.state = "inhale"; e.st = 0; e.aim = toP; sfx(api, "inhale"); }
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
    } else if (st === "spent") {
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
    const tx = x + e.face * 9, ty = y - 14, ta = e.state === "breath" || e.state === "inhale" ? e.aim - Math.PI / 2 * 0.2 : -Math.PI / 2 + e.face * 0.25, tl = 16;
    for (let s = 0; s < tl; s++) { ctx.fillStyle = s > tl - 3 ? "#5a3a1a" : s % 5 === 0 ? "#3a2214" : "#7a4a24"; ctx.fillRect(Math.round(tx + Math.cos(ta) * s), Math.round(ty + Math.sin(ta) * s), 1, 2); }
    const hx = tx + Math.cos(ta) * tl, hy = ty + Math.sin(ta) * tl;
    ctx.fillStyle = "#4a3418"; ctx.fillRect(Math.round(hx) - 2, Math.round(hy) - 2, 5, 4); ctx.fillStyle = "#6a8a2a"; ctx.fillRect(Math.round(hx) - 3, Math.round(hy) + 1, 2, 3); ctx.fillRect(Math.round(hx) + 2, Math.round(hy) + 1, 2, 3);
    for (let yy = -7; yy <= 1; yy++) for (let xx = -3; xx <= 3; xx++) { const v = K.noise(xx * 0.6 + t * 7, yy * 0.5 + t * 10) + (yy + 3) * 0.07 - Math.abs(xx) * 0.13; if (v > 0.55) { ctx.fillStyle = FIRE[v > 0.82 ? 4 : v > 0.68 ? 3 : 2]; ctx.fillRect(Math.round(hx + xx), Math.round(hy - 2 + yy), 1, 1); } }
    if (g) glow(g, hx, hy - 4, 20, "255,150,60", 0.5);
    // the breath: a roaring cone of fire out of the torch
    if (e.state === "breath") drawBreath(ctx, hx, hy - 2, e.aim, Math.min(1, e.st / 0.15) * (e.st > BREATH.breath - 0.2 ? (BREATH.breath - e.st) / 0.2 : 1), t, g);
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
        else if (r < 0.72) { e.state = "climb"; e.st = 0; e.tx = P.x; e.ty = P.y; sfx(api, "wingBeat"); }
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
      const dl = Math.hypot(e.lv.x - e.x, e.lv.y - e.y); fly(e.lv.x, e.lv.y, 110, 2.4); goZ(dl < 60 ? 4 : 30, 2.5); wingWork(false);
      if (dl < 14 || u > 4) { e.load = 1; e.state = "rise"; e.st = 0; VX.spray(e.x, e.y, 12, ["#3a0806", "#c8400e", "#f07a1e", "#ffc04a", "#fff2b0", "#ffffff"], { sp: 80, g: 260, life: 0.6 }); sfx(api, "splash"); }
    } else if (st === "rise") { goZ(40, 2); wingWork(true); fly(P.x, P.y, 60, 1.5); if (u > 1.2) { e.state = "carry"; e.st = 0; } }
    else if (st === "carry") {
      goZ(40, 2); wingWork(false); fly(P.x + (P.vx || 0) * 0.4, P.y + (P.vy || 0) * 0.4, 90, 2.2);
      if (Math.random() < 0.3) L.fx.push({ kind: "drip", x: e.x + Math.cos(e.va) * 14, y: e.y + Math.sin(e.va) * 10, t: 0, dur: 0.6, z: e.z });
      if ((d < 30 && u > 0.8) || u > 3.5) { e.state = "hover"; e.st = 0; e.px = P.x; e.py = P.y; sfx(api, "wingBeat"); }
    } else if (st === "hover") {
      e.flap += dt * 2.8; e.glideT = 0; e.spd *= Math.exp(-dt * 5); e.x += Math.cos(e.va) * e.spd * dt; e.y += Math.sin(e.va) * e.spd * dt; goZ(40, 2);
      if (u > 0.85) { e.state = "pour"; e.st = 0; L.fx.push({ kind: "lavapour", x: e.x + Math.cos(e.va) * 14, y: e.y + 2, t: 0, dur: 3, R: 18, z: e.z, dmg: 1 }); sfx(api, "fire"); }
    } else if (st === "pour") { e.flap += dt * 2.8; e.load = Math.max(0, 1 - u / 0.7); if (u > 0.9) { e.load = 0; e.state = "soar"; e.st = 0; e.cd = rnd(2, 3.2); e.orb = -e.orb; } }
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
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (r.t < 0.35 || t - (r.hitT[key] ?? -9) < 0.7) return; const R2 = r.R * Math.min(1, (r.t - 0.3) / 0.4) * (r.t > r.dur - 0.8 ? (r.dur - r.t) / 0.8 : 1); if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < R2 && q._api.hurt(r.dmg || 1, r.x, r.y, "flames")) { r.hitT[key] = t; E.burn(q, 2); } },
    draw(ctx, r, ox, oy, t) {
      const X = r.x - ox, Y = r.y - oy, z = r.z || 40;
      if (r.t < 0.7) { const u = Math.min(1, r.t / 0.35); for (let s = 0; s < z * u; s++) { const w = 2 + Math.sin(s * 0.7 + t * 30) * 0.8; ctx.fillStyle = s % 4 === 0 ? "#fff2b0" : s % 2 ? "#ffc04a" : "#f07a1e"; ctx.fillRect(Math.round(X - w / 2 + Math.sin(s * 0.3) * 1.5), Math.round(Y - z + s), Math.ceil(w), 1); } }
      if (r.t > 0.3) {
        if (!r.splash) { r.splash = 1; VX.spray(r.x, r.y - 2, 16, ["#3a0806", "#c8400e", "#f07a1e", "#ffc04a", "#fff2b0", "#ffffff"], { sp: 90, g: 300, life: 0.6 }); Combat.shake = Math.min(1, Combat.shake + 0.2); }
        const grow = Math.min(1, (r.t - 0.3) / 0.4), cool = r.t > r.dur - 1.2 ? (r.t - (r.dur - 1.2)) / 1.2 : 0, R2 = r.R * grow;
        for (let yy = -R2 * 0.7; yy <= R2 * 0.7; yy += 1) for (let xx = -R2; xx <= R2; xx += 1) { const d2 = Math.hypot(xx / R2, yy / (R2 * 0.7)) + (K.noise((xx + r.x) / 5, (yy + r.y) / 5) - 0.5) * 0.4; if (d2 > 1) continue; const v = K.noise((xx + r.x) / 6 + t * 0.4, (yy + r.y) / 6); ctx.fillStyle = cool > 0.6 ? "#2a1210" : cool > 0.2 ? (v > 0.6 ? "#8a2a10" : "#4a1a10") : d2 > 0.85 ? "#7a1a0a" : v > 0.7 ? "#fff2b0" : v > 0.5 ? "#ffc04a" : "#f07a1e"; ctx.fillRect(Math.round(X + xx), Math.round(Y + yy), 1, 1); }
      }
    },
    glow(g, r, ox, oy) { if (r.t > 0.3) L0.glow(g, r.x - ox, r.y - oy, 40, "255,130,40", 0.5 * (1 - r.t / r.dur)); },
  };
  E.NET.pelican = { ser: (q, o) => { o.va = r2(q.va); o.z = r1(q.z); o.ld = r2(q.load); o.fp = r2(q.flap); o.bk = r2(q.bank); o.fo = r2(q.fold); o.lg = r2(q.legs); o.pk = r2(q.peck); o.hd = r2(q.head); o.tw = r1(q.twist); o.tx = r1(q.tx); o.ty = r1(q.ty); }, app: (e, o) => { e.va = o.va; e.z = o.z; e.load = o.ld; e.flap = o.fp; e.bank = o.bk; e.fold = o.fo; e.legs = o.lg; e.peck = o.pk; e.head = o.hd; e.twist = o.tw; e.tx = o.tx; e.ty = o.ty; } };

  // ================================================================== the gargoyle
  // TRUTH. A grotesque of the lava tubes: a hunched beast of grey basalt, the size of a man crouching, with heavy
  //   shoulders, a muzzle of black-glass teeth, curled horns, and wings of stone too heavy to fly with, folded
  //   like a cloak. It sleeps on the tubes' ribbed arches as still as the rock, and wakes with cracks of light
  //   running through it and dust sifting off. It moves on all fours, knuckles and hind feet.
  // FIGHT. Patience: asleep it is stone (blows glance off). Awake: a lunging BITE (the head drops, the jaws gape,
  //   a short leap); the WING SCYTHE (both wings rise, then sweep round it in a wide arc: get out of its reach or
  //   roll through); struck too often, it HUNKERS into stone (blows glance) and SHRUGS a ring of shattered rock.
  ST.gargoyle = { hp: 170, r: 10, mat: "stone", kb: 20, noStun: true, barY: 34, colors: ["#5a5660", "#ff7a3a", "#2a262e"] };
  E.SETUP.gargoyle = (e) => { e.cd = rnd(1, 2); e.hitSet = {}; e.sleep = 1; e.wing = 0; e.jaw = 0; e.gait = 0; e.hits = 0; e.hitW = 0; const oh = e.onHit; e.onHit = function (dmg, ang, crit) { oh.call(this, dmg, ang, crit); this.hits++; this.hitW = 1.2; }; };
  AI.gargoyle = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false; e.hitW -= dt; if (e.hitW <= 0) e.hits = 0;
    e.armor = e.sleep > 0.5 || st === "hunker" ? 0.15 : 1;
    if (e.sleep > 0) { if (e.alerted || d < 110) { e.sleep -= dt * 1.4; if (e.sleep <= 0) { e.alerted = true; e.state = "prowl"; sfx(api, "stoneWake"); Combat.shake = Math.min(1, Combat.shake + 0.15); } } return; }
    if (e.hits >= 3 && st !== "hunker" && st !== "shrug") { e.state = "hunker"; e.st = 0; e.hits = 0; sfx(api, "stoneGrind"); return; }
    if (st === "idle" || st === "prowl") {
      e.state = "prowl"; const want = d > 40 ? toP : toP + Math.PI / 2; e.moving = tryMove(e, Math.cos(want) * 58 * dt, Math.sin(want) * 58 * dt); if (e.moving) e.gait += dt * 7;
      if (e.cd <= 0 && d < 62) { e.state = Math.random() < 0.5 ? "windBite" : "windWing"; e.st = 0; e.aim = toP; e.hitSet = {}; sfx(api, e.state === "windBite" ? "growl" : "wingBeat"); }
    } else if (st === "windBite") { e.jaw = sm(u / 0.5); e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 5); if (u > 0.5) { e.state = "bite"; e.st = 0; sfx(api, "bite"); } }
    else if (st === "bite") { tryMove(e, Math.cos(e.aim) * 240 * (1 - u / 0.25) * dt, Math.sin(e.aim) * 240 * (1 - u / 0.25) * dt); hitAny(e, e.x + Math.cos(e.aim) * 14, e.y + Math.sin(e.aim) * 10 - 8, 13, 2, e.hitSet, "bite"); e.jaw = u < 0.15 ? 1 : Math.max(0, 1 - (u - 0.15) / 0.2); if (u > 0.55) { e.state = "prowl"; e.st = 0; e.cd = rnd(1, 1.8); } }
    else if (st === "windWing") { e.wing = sm(u / 0.6); if (u > 0.6) { e.state = "wing"; e.st = 0; e.hitSet = {}; e.sw0 = e.aim - 1.9; sfx(api, "spearSweep"); } }
    else if (st === "wing") {
      const f = Math.min(1, u / 0.3); e.swA = e.sw0 + 3.8 * (1 - Math.pow(1 - f, 3));
      for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; const dq = Math.hypot(q.x - e.x, q.y - e.y); if (dq < 50 && Math.abs(angDiff(Math.atan2(q.y - e.y, q.x - e.x), e.swA)) < 0.5 && q._api.hurt(2, e.x, e.y, "wing")) e.hitSet[k] = 1; }
      if (u > 0.3 && !e.smear) { e.smear = 1; L.fx.push({ kind: "stonesmear", x: e.x, y: e.y - 10, x2: e.sw0, y2: e.sw0 + 3.8, t: 0, dur: 0.5 }); }
      if (u > 0.7) { e.smear = 0; e.wing = Math.max(0, 1 - (u - 0.7) / 0.3); if (u > 1) { e.state = "prowl"; e.st = 0; e.cd = rnd(1.2, 2); } }
    } else if (st === "hunker") { if (u > 1.1) { e.state = "shrug"; e.st = 0; L.fx.push({ kind: "quake", x: e.x, y: e.y, t: 0, dur: 0.5, R: 70, dmg: 2 }); sfx(api, "stone"); Combat.shake = Math.min(1, Combat.shake + 0.35); for (let k = 0; k < 16; k++) Combat.addPart({ x: e.x + rnd(-10, 10), y: e.y - rnd(0, 20), vx: rnd(-120, 120), vy: rnd(-120, -20), g: 300, life: 0.7, col: k % 2 ? "#5a5660" : "#2a262e", size: 2, kind: "debris" }); } }
    else if (st === "shrug") { if (u > 0.5) { e.state = "prowl"; e.st = 0; e.cd = rnd(0.8, 1.4); } }
    e.face = Math.cos(e.state === "wing" || e.state === "bite" || e.state === "windBite" ? e.aim : toP) >= 0 ? 1 : -1;
  };
  // painted per pixel in a small buffer: haunches, hunched shoulders, the head low with its horns and muzzle,
  // wings folded as a cloak (spread and swept in the scythe), all lit from the top-left; the cracks of its
  // waking light glow red
  const GR = [[26, 24, 30], [46, 44, 52], [70, 68, 78], [98, 96, 106], [132, 130, 140], [170, 168, 176]];
  // a polygon filled into a buffer, shaded by a light from the top-left across its bounds
  function polyFill(put, pts, base, f) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [px, py] of pts) { x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); }
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y + 0.5) !== (yj > y + 0.5) && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi || 1e-6) + xi) ins = !ins; }
      if (!ins) continue;
      const lx = (x - x0) / Math.max(1, x1 - x0), ly = (y - y0) / Math.max(1, y1 - y0), l = (f > 0 ? 1 - lx : lx) * 0.5 + (1 - ly) * 0.5 + B(x, y) * 0.2;
      put(x, y, base + (l > 0.72 ? 2 : l > 0.48 ? 1 : l > 0.24 ? 0 : -1));
    }
  }
  E.DRAW.gargoyle = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), f = e.face || 1, sleep = Math.max(0, e.sleep || 0), wake = 1 - sleep;
    ctx.fillStyle = "rgba(10,8,10,0.35)"; ctx.beginPath(); ctx.ellipse(x, y, 14, 4, 0, 0, TAU); ctx.fill();
    const put = (px, py, k) => { ctx.fillStyle = fl ? "#ffffff" : css(GR[Math.max(0, Math.min(5, k))]); ctx.fillRect(x + Math.round(px) * f, y + Math.round(py), 1, 1); };
    const hk = e.state === "hunker" ? 3 : 0, wl = e.wing || 0, jaw = e.jaw || 0, gp = e.gait || 0;
    if (e.state === "wing") {
      // the scythe: both wings swept out flat round it, ribbed, their edges pale
      for (const off of [0, -0.55]) { const a = e.swA + off; for (let r = 6; r < 48; r++) for (let w = -4; w <= 4; w++) { if (Math.abs(w) > 4 - r * 0.06) continue; const px = Math.cos(a) * r - Math.sin(a) * w, py = Math.sin(a) * r * 0.7 + Math.cos(a) * w - 16; ctx.fillStyle = fl ? "#fff" : css(GR[r > 44 ? 5 : (r % 9 === 0) ? 0 : w < 0 ? 3 : 2]); ctx.fillRect(Math.round(x + px), Math.round(y + py), 1, 1); } }
    } else {
      // the folded wings: two tall sails of stone rising from the shoulders, ribbed, their points above the head
      const up = wl * 10;
      polyFill(put, [[-2, -10 + hk], [-14, -28 - up + hk], [-9, -33 - up + hk], [-4, -26 - up * 0.5 + hk], [3, -12 + hk]], 1, f);
      polyFill(put, [[1, -11 + hk], [-6, -31 - up + hk], [-1, -36 - up + hk], [4, -27 - up * 0.5 + hk], [7, -13 + hk]], 2, f);
      for (let k = 0; k < 3; k++) for (let s2 = 0; s2 < 14; s2++) put(-2 - k * 3 - s2 * 0.25, -13 - s2 - up * (s2 / 14) + hk, 0);
    }
    // haunches and claws in step; the hunched body with its spine ridge
    for (const [lx, ph] of [[-8, 0], [7, Math.PI]]) { const lift = Math.max(0, Math.sin(gp + ph)) * 2; polyFill(put, [[lx - 3, -10 - lift], [lx + 3, -10 - lift], [lx + 4, -1 - lift], [lx - 4, -1 - lift]], 1, f); for (let k = -3; k <= 3; k += 2) { put(lx + k, -lift, 0); put(lx + k, 1 - lift, 4); } }
    polyFill(put, [[-11, -6 + hk], [-9, -15 + hk], [-2, -20 + hk], [7, -18 + hk], [12, -12 + hk], [11, -5], [-8, -3]], 2, f);
    for (let k = 0; k < 5; k++) { put(-8 + k * 4, -17 - (k === 2 ? 3 : 1) + hk, 4); put(-8 + k * 4, -16 + hk, 1); }
    // the head: low and forward, horns curling back over the skull, the brow, the maw
    const hx = 12, hy = -14 + hk + jaw * 2;
    polyFill(put, [[hx - 4, hy - 5], [hx + 3, hy - 6], [hx + 8, hy - 2], [hx + 9, hy + 2], [hx + 4, hy + 5], [hx - 3, hy + 4]], 2, f);
    for (let k = 0; k < 9; k++) { put(hx - 2 - k * 0.7, hy - 6 - Math.sin(k * 0.45) * 5, k > 6 ? 5 : 1); put(hx - 1 - k * 0.7, hy - 6 - Math.sin(k * 0.45) * 5, 3); }
    for (let k = 0; k < 6; k++) put(hx + 3 + k, hy + 3 + jaw * 2, 0);
    if (jaw > 0.15) for (let k = 0; k < 6; k++) { ctx.fillStyle = "#e8e0ff"; ctx.fillRect(x + (hx + 3 + k) * f, y + hy + 2 + Math.round(jaw * 2), 1, 1); ctx.fillStyle = "#3a1010"; ctx.fillRect(x + (hx + 3 + k) * f, y + hy + 3, 1, Math.max(1, Math.round(jaw * 2))); }
    const eye = wake > 0.2 ? (Math.sin(t * 3) > -0.6 ? "#ff7a3a" : "#c8400e") : "#1a181e"; ctx.fillStyle = eye; ctx.fillRect(x + (hx + 3) * f, y + hy - 2, 2, 1); if (g && wake > 0.2) glow(g, x + (hx + 3) * f, y + hy - 2, 8, "255,110,50", 0.5 * wake);
    if (sleep > 0 && sleep < 1) { for (let k = 0; k < 10; k++) { const px = (H2(k, 1, 3) - 0.5) * 20, py = -6 - H2(k, 2, 3) * 26; if (H2(k, 3, 3) < wake) { ctx.fillStyle = "#ff7a3a"; ctx.fillRect(Math.round(x + px), Math.round(y + py), 1, 3); } } if (Math.random() < 0.3) Combat.addPart({ x: e.x + rnd(-10, 10), y: e.y - 24, vx: 0, vy: 20, g: 80, life: 0.5, col: "#8a8690", size: 1, kind: "dust" }); }
    if (e.state === "windBite" || e.state === "windWing" || (e.state === "hunker" && e.st > 0.6)) telegraph(ctx, x, y - 44, t);
  };
  // the scythe's trail: a crescent of stone dust where the wings swept
  E.FX.stonesmear = { draw(ctx, r, ox, oy) { const u = r.t / r.dur; if (u > 1) return; VX.smear(ctx, r.x - ox, r.y - oy, 14, 48, r.x2, r.x2 + (r.y2 - r.x2) * Math.min(1, u * 3), ["#1a181e", "#2a262e", "#5a5660", "#8a8690", "#b8b4c0", "#e8e4f0"], 0.7); } };
  E.NET.gargoyle = { ser: (q, o) => { o.sl = r2(q.sleep); o.wg = r2(q.wing); o.jw = r2(q.jaw); o.sw = r2(q.swA); o.am = r2(q.aim); o.ga = r1(q.gait); }, app: (e, o) => { e.sleep = o.sl; e.wing = o.wg; e.jaw = o.jw; e.swA = o.sw; e.aim = o.am; e.gait = o.ga; } };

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
  // the moai: the head (and as it heaves, the torso with its long hands carved flat on the belly) of grey-brown
  // tuff, pitted, lichened, lit from the top-left; the pukao red on top; the eyes white coral round black
  const TF = [[46, 40, 38], [74, 64, 58], [104, 92, 82], [138, 124, 110], [172, 158, 140]];
  function paintMoai(e) {
    const key = "_mo"; let B2 = e[key]; if (!B2) { const [cv, cx] = K.canvas(48, 96); B2 = e[key] = { cv, cx }; }
    const c = B2.cx; c.clearRect(0, 0, 48, 96);
    const put = (x, y, k) => { c.fillStyle = css(TF[Math.max(0, Math.min(4, k))]); c.fillRect(x, y, 1, 1); };
    // torso (below the head, revealed as it rises)
    for (let y = 56; y < 96; y++) for (let x = 8; x < 40; x++) { const lx = (x - 24) / 16; if (Math.abs(lx) > 1) continue; const l = -lx * 0.5 + (y < 60 ? 0.3 : 0) + (K.hash2(x, y, 3) - 0.5) * 0.2; put(x, y, l > 0.45 ? 3 : l > 0 ? 2 : 1); }
    for (const side of [-1, 1]) for (let k = 0; k < 18; k++) { put(24 + side * (14 - k * 0.5), 68 + k * 0.6, 0); put(24 + side * (13 - k * 0.5), 68 + k * 0.6, 3); }   // the long hands carved on the belly
    // the head: tall, the brow overhanging, the nose long, the chin jutting, the ears long
    for (let y = 10; y < 58; y++) for (let x = 8; x < 40; x++) {
      const lx = (x - 24) / 15, ly = (y - 34) / 24; if (Math.abs(lx) > 1 - Math.max(0, ly - 0.6) * 0.5 || Math.abs(ly) > 1) continue;
      let l = -lx * 0.55 - ly * 0.2 + 0.1 + (K.noise(x / 3, y / 3) - 0.5) * 0.3;
      if (y > 22 && y < 26) l -= 0.6;                                            // the shadow under the brow
      if (y > 25 && y < 44 && Math.abs(x - 24) < 3) l += x < 24 ? 0.5 : -0.3;     // the nose
      if (y > 47 && y < 49 && Math.abs(x - 24) < 6) l -= 0.7;                    // the thin mouth
      put(x, y, l > 0.55 ? 4 : l > 0.2 ? 3 : l > -0.2 ? 2 : l > -0.55 ? 1 : 0);
      if (K.hash2(x, y, 7) > 0.96) put(x, y, 0); if (K.hash2(x >> 1, y >> 1, 9) > 0.93 && l > 0) { c.fillStyle = "#7a8a5a"; c.fillRect(x, y, 1, 1); }   // pits and lichen
    }
    for (const side of [-1, 1]) for (let k = 0; k < 16; k++) put(24 + side * 16, 22 + k, side < 0 ? 3 : 1);   // the ears
    // the pukao
    const pk2 = e.pukao || 0; if (pk2 > 0.05) { const h = Math.round(8 * pk2); for (let y = 10 - h; y < 11; y++) for (let x = 12; x < 36; x++) { const l = -(x - 24) / 12; c.fillStyle = l > 0.3 ? "#d8583a" : l > -0.2 ? "#b83a22" : "#8a2a1a"; c.fillRect(x, y, 1, 1); } }
    // the eyes: white coral, the obsidian pupils, lighting as it gazes
    const ey = e.eyes || 0; for (const side of [-1, 1]) { const ex = 24 + side * 6; c.fillStyle = "#f4f0e8"; c.fillRect(ex - 2, 23, 5, 3); c.fillStyle = ey > 0.3 ? "#fff6b0" : "#1a1418"; c.fillRect(ex - 1, 23, 3, 2); }
    return B2.cv;
  }
  E.DRAW.moai = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), sink = e.sink || 0, rise = e.rise || 0;
    const show = Math.round((1 - sink) * (52 + rise * 30)), cv = paintMoai(e);           // how much stands above the ground
    if (show > 2) { ctx.fillStyle = "rgba(10,6,6,0.35)"; ctx.beginPath(); ctx.ellipse(x, y, 16, 5, 0, 0, TAU); ctx.fill(); ctx.drawImage(fl ? Combat.whiteOf(cv) : cv, 0, 10, 48, show, x - 24, y - show, 48, show); }
    // the ash heaped round where it stands, and the ripple when it travels under
    ctx.fillStyle = "#4a4044"; ctx.beginPath(); ctx.ellipse(x, y, 18, 4, 0, Math.PI, TAU); ctx.fill();
    if (e.state === "under") for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + t * 3; ctx.fillStyle = "#6a6064"; ctx.fillRect(Math.round(x + Math.cos(a) * 10), Math.round(y + Math.sin(a) * 3), 2, 1); }
    // the gaze: a beam of pale fire from the eyes across the ground, the stone it touches scorched white
    if (e.state === "gaze") { const ca = Math.cos(e.gazeA), sa = Math.sin(e.gazeA), len = e.gazeLen || 180; VX.beam(ctx, x, y - show + 23, e.gazeA, len, 3, ["#5a4a2a", "#a88a4a", "#e8d08a", "#fff2b0", "#fffbe8", "#ffffff"], t, 3, 0.8); if (g) for (let s = 0; s < len; s += 30) glow(g, x + ca * s, y - show + 23 + sa * s * 0.8, 20, "255,236,170", 0.4); }
    if (e.state === "windGaze" && g) for (const side of [-1, 1]) glow(g, x + side * 6, y - show + 24, 10, "255,236,170", 0.5 * (e.eyes || 0));
    if (e.state === "windGaze" || e.state === "heave" || e.state === "launch" && e.st < 0.4) telegraph(ctx, x, y - show - 10, t);
  };
  E.NET.moai = { ser: (q, o) => { o.sk = r2(q.sink); o.ey = r2(q.eyes); o.pk = r2(q.pukao); o.rs = r2(q.rise); o.ga = r2(q.gazeA); o.gl = r1(q.gazeLen); }, app: (e, o) => { e.sink = o.sk; e.eyes = o.ey; e.pukao = o.pk; e.rise = o.rs; e.gazeA = o.ga; e.gazeLen = o.gl; } };

  // ================================================================== the aqrabuamelu
  // TRUTH. The scorpion-men of the old songs of Mesopotamia, who keep the gates of the mountain where the sun goes
  //   in: a man above (bronze skin, a curled beard, a conical helmet of bronze with a tassel), a scorpion below
  //   (an armoured body on eight jointed legs, and a long segmented tail arching over the back to a hooked sting
  //   wet with venom). This one keeps the mountain's road. It carries a curved bronze dagger. It moves like a
  //   scorpion: still, then a fast sideways skitter; the tail never stops twitching.
  // FIGHT. The DAGGER (three quick cuts, up close); the STING (the tail rises high over its head, the sting
  //   glistening green; it marks where you are, then strikes down there: get out of the mark; poisoned, you
  //   burn); the SPRAY (it flicks venom from the sting in a fan of three, the drops pooling). It SKITTERS
  //   sideways out of your reach.
  ST.aqrab = { hp: 190, r: 10, mat: "flesh", kb: 30, noStun: true, barY: 46, colors: ["#b07a3a", "#9ad040", "#3a2a1a"] };
  E.SETUP.aqrab = (e) => { e.cd = rnd(1, 2); e.hitSet = {}; e.gait = 0; e.tailUp = 0; e.cut = 0; e.feet = null; e.tail = null; e.combo = 0; e.side = Math.random() < 0.5 ? 1 : -1; };
  AI.aqrab = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false;
    if (st !== "sting" && st !== "windSting") e.tailUp += (0 - e.tailUp) * Math.min(1, dt * 3);
    if (!e.alerted || st === "idle" || st === "stalk") {
      e.state = e.alerted ? "stalk" : "idle"; if (!e.alerted) return;
      const want = d > 48 ? toP : toP + Math.PI / 2 * e.side; e.moving = tryMove(e, Math.cos(want) * 64 * dt, Math.sin(want) * 64 * dt); if (e.moving) e.gait += dt * 12;
      if (Math.random() < dt * 0.6) e.side = -e.side;
      if (e.cd <= 0) { const r = Math.random(); if (d < 46 && r < 0.6) { e.state = "windCut"; e.st = 0; e.combo = 0; e.aim = toP; sfx(api, "warcry"); } else if (d < 140 && r < 0.75) { e.state = "windSting"; e.st = 0; e.mx = P.x + (P.vx || 0) * 0.3; e.my = P.y + (P.vy || 0) * 0.3; L.fx.push({ kind: "stingmark", x: e.mx, y: e.my, t: 0, dur: 1, R: 16 }); sfx(api, "chitter"); } else if (d < 170) { e.state = "spray"; e.st = 0; e.aim = toP; sfx(api, "spit"); } else e.cd = 0.5; }
      if (d < 36 && Math.random() < dt * 2) { e.state = "skitter"; e.st = 0; e.aim = toP + Math.PI / 2 * e.side + Math.PI * 0.25; }
    } else if (st === "skitter") { e.moving = tryMove(e, Math.cos(e.aim) * 200 * (1 - u / 0.35) * dt, Math.sin(e.aim) * 200 * (1 - u / 0.35) * dt); e.gait += dt * 30; if (u > 0.35) { e.state = "stalk"; e.st = 0; } }
    else if (st === "windCut") { e.cut = -sm(u / 0.32); e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 6); if (u > 0.32) { e.state = "cut"; e.st = 0; e.hitSet = {}; sfx(api, "slash"); } }
    else if (st === "cut") {
      e.cut = Math.min(1, u / 0.1); tryMove(e, Math.cos(e.aim) * 120 * (1 - u / 0.15) * dt, Math.sin(e.aim) * 120 * (1 - u / 0.15) * dt);
      hitAny(e, e.x + Math.cos(e.aim) * 16, e.y + Math.sin(e.aim) * 12 - 16, 14, 1, e.hitSet, "dagger");
      if (u > 0.18) { e.combo++; if (e.combo < 3) { e.state = "windCut"; e.st = 0.18; } else { e.state = "stalk"; e.st = 0; e.cd = rnd(1, 1.8); e.cut = 0; } }
    } else if (st === "windSting") { e.tailUp = sm(u / 0.9); if (u > 1) { e.state = "sting"; e.st = 0; e.hitSet = {}; sfx(api, "bite"); } }
    else if (st === "sting") {
      if (u < 0.12 && !e.struck) { e.struck = 1; L.fx.push({ kind: "stingstrike", x: e.mx, y: e.my, t: 0, dur: 0.8 }); for (const q of E.alive || []) if (Math.hypot(q.x - e.mx, (q.y - e.my) / 0.7) < 16 && q._api.hurt(2, e.mx, e.my, "sting")) E.burn(q, 2); Combat.shake = Math.min(1, Combat.shake + 0.25); }
      e.tailUp = 1 - u / 0.5; if (u > 0.6) { e.struck = 0; e.state = "stalk"; e.st = 0; e.cd = rnd(1.3, 2.1); }
    } else if (st === "spray") {
      e.tailUp = 0.6; if (u > 0.4 && !e.sprayed) { e.sprayed = 1; for (const da of [-0.35, 0, 0.35]) { const a = e.aim + da; L.shots.push({ kind: "venomglob", x: e.x, y: e.y - 34, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, t: 0, life: 0.9, r: 5, dmg: 1 }); } }
      if (u > 0.8) { e.sprayed = 0; e.state = "stalk"; e.st = 0; e.cd = rnd(1.2, 2); }
    }
    e.face = Math.cos(st === "cut" || st === "windCut" ? e.aim : toP) >= 0 ? 1 : -1;
    // the tail as a chain: it follows a target arched over the back, twitching; up high for the sting
    const T2 = e.tail || (e.tail = Array.from({ length: 9 }, (_, k) => ({ x: e.x - e.face * k * 3, y: e.y - k * 2 }))), up = e.tailUp;
    for (let k = 0; k < T2.length; k++) { const f = k / (T2.length - 1), a = -Math.PI / 2 - e.face * (1.6 - f * 2.6) * (1 - up * 0.6), r = 6 + f * (18 + up * 16), tx = e.x - e.face * 6 + Math.cos(a) * r * 0.9 + Math.sin(t * 7 + k) * 0.6, ty = e.y - 10 + Math.sin(a) * r - up * f * 18; T2[k].x += (tx - T2[k].x) * Math.min(1, dt * (10 - k * 0.6)); T2[k].y += (ty - T2[k].y) * Math.min(1, dt * (10 - k * 0.6)); }
    if (st === "sting" && u < 0.12) { const last = T2[T2.length - 1]; last.x = e.mx; last.y = e.my - 6; }
  };
  E.SHOT_DRAW.venomglob = (ctx, s, x, y) => { ctx.fillStyle = "#3a5a10"; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 5); ctx.fillStyle = "#9ad040"; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 2, 3, 3); ctx.fillStyle = "#e8ffb0"; ctx.fillRect(Math.round(x), Math.round(y) - 2, 1, 1); };
  E.SHOT_END.venomglob = (s, L) => { L.fx.push({ kind: "venompool", x: s.x, y: s.y + 30, t: 0, dur: 4, R: 12, dmg: 1 }); };
  E.FX.venompool = {
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (t - (r.hitT[key] ?? -9) < 1 || r.t > r.dur - 0.5) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(1, r.x, r.y, "venom")) r.hitT[key] = t; },
    draw(ctx, r, ox, oy, t) { const u = r.t / r.dur, R2 = r.R * Math.min(1, r.t / 0.3); for (let yy = -R2 * 0.6; yy <= R2 * 0.6; yy++) for (let xx = -R2; xx <= R2; xx++) { const d2 = Math.hypot(xx / R2, yy / (R2 * 0.6)) + (K.noise((xx + r.x) / 4, (yy + r.y) / 4) - 0.5) * 0.4; if (d2 > 1) continue; ctx.fillStyle = d2 > 0.8 ? `rgba(40,60,10,${0.7 * (1 - u)})` : (K.noise((xx + r.x) / 3 + t, yy / 3) > 0.6 ? `rgba(200,255,120,${0.8 * (1 - u)})` : `rgba(110,170,40,${0.75 * (1 - u)})`); ctx.fillRect(Math.round(r.x - ox + xx), Math.round(r.y - oy + yy), 1, 1); } },
  };
  // the sting's mark: a ring that tightens on where it will strike; then the strike: a puncture, venom splash
  E.FX.stingmark = { draw(ctx, r, ox, oy, t) { const u = r.t / r.dur; ctx.strokeStyle = `rgba(160,220,80,${0.3 + u * 0.6})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(Math.round(r.x - ox), Math.round(r.y - oy), r.R * (1.5 - u * 0.5), r.R * 0.6 * (1.5 - u * 0.5), 0, 0, TAU); ctx.stroke(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + u * 3; ctx.fillStyle = "#c8ff80"; ctx.fillRect(Math.round(r.x - ox + Math.cos(a) * r.R * (1.5 - u)), Math.round(r.y - oy + Math.sin(a) * r.R * 0.6 * (1.5 - u)), 2, 1); } } };
  E.FX.stingstrike = { draw(ctx, r, ox, oy) { const u = r.t / r.dur; VX.shock(ctx, r.x - ox, r.y - oy, 22, Math.min(1, u * 2.5), ["#1a2a08", "#4a7a18", "#9ad040", "#e8ffb0"], 4, 0.6); if (!r.sp) { r.sp = 1; VX.spray(r.x, r.y - 4, 10, ["#1a2a08", "#3a5a10", "#6a9a20", "#9ad040", "#c8ff80", "#ffffff"], { sp: 80, g: 280, life: 0.5 }); } } };
  // drawn as it stands: the scorpion body low on eight legs that step in a wave, the man's torso rising from
  // its front, the helmet and beard, the dagger in the near hand; the tail arching over, the sting at its tip
  E.DRAW.aqrab = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), f = e.face || 1, gp = e.gait || 0;
    const C = (c) => (fl ? "#ffffff" : c);
    ctx.fillStyle = "rgba(10,6,6,0.35)"; ctx.beginPath(); ctx.ellipse(x, y, 16, 5, 0, 0, TAU); ctx.fill();
    // legs: four a side, each two segments, stepping in a travelling wave
    for (let k = 0; k < 4; k++) for (const sd of [-1, 1]) {
      const ph = gp + k * 1.3 + (sd > 0 ? Math.PI : 0), lift = Math.max(0, Math.sin(ph)) * 2, bx = x - f * (k * 4 - 6), by = y - 6, kx = bx + sd * 8 * (sd > 0 ? 0.9 : 1) + Math.cos(ph) * 1.5, ky = by - 4 - lift, fx = bx + sd * 12 + Math.cos(ph) * 2, fy = y + (sd > 0 ? 2 : -1) - lift * 0.5;
      ctx.strokeStyle = C(sd > 0 ? "#7a5228" : "#b07a3e"); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
    }
    // the scorpion body: armoured plates, lit from the top-left
    for (let yy = -12; yy <= -1; yy++) for (let xx = -17; xx <= 7; xx++) { const r = Math.hypot((xx + 4) / 12, (yy + 6) / 6); if (r > 1) continue; const l = -xx * 0.04 - (yy + 6) * 0.1; ctx.fillStyle = C(((xx + 20) % 5 === 0) ? "#2a1a10" : l > 0.3 ? "#c89a5a" : l > 0 ? "#9a6a34" : "#5a3a1e"); ctx.fillRect(x + xx * f, y + yy, 1, 1); }
    // the tail: segments thickening to the bulb, the sting hooked and wet
    const T2 = e.tail; if (T2) { for (let k = 0; k < T2.length; k++) { const p = T2[k], w = k === T2.length - 1 ? 4 : 3 + (k < 3 ? 1 : 0); ctx.fillStyle = C(k % 2 ? "#8a5e2e" : "#c8904a"); ctx.fillRect(Math.round(p.x - ox) - 1, Math.round(p.y - oy) - 1, w, w); } const s = T2[T2.length - 1]; ctx.fillStyle = C("#e8e0c8"); ctx.fillRect(Math.round(s.x - ox) + f * 2, Math.round(s.y - oy) + 1, 2, 1); ctx.fillStyle = C(e.tailUp > 0.5 ? "#c8ff80" : "#9ad040"); ctx.fillRect(Math.round(s.x - ox) + f * 3, Math.round(s.y - oy) + 2, 1, 1); if (g && e.tailUp > 0.4) glow(g, s.x - ox, s.y - oy, 10, "160,230,80", 0.5 * e.tailUp); }
    // the man: a bronze torso, the arm with the dagger, the beard and the conical helmet
    // the man rises from the front of the scorpion, leaning forward: a short broad torso, a bronze collar
    const tx = x + f * 7, ty = y - 10;
    for (let yy = -11; yy <= 0; yy++) for (let xx = -4; xx <= 4; xx++) { const lean = Math.round(-yy * 0.15) * f; if (Math.abs(xx) > 4 - (yy < -9 ? 1 : 0)) continue; const l = -xx * 0.12 + 0.1 - yy * 0.02; ctx.fillStyle = C(yy === -9 ? "#e8c070" : l > 0.35 ? "#d89a62" : l > 0 ? "#b07a3a" : "#7a4a24"); ctx.fillRect(tx + xx + lean, ty + yy, 1, 1); }
    const hx2 = tx + f * 2;
    for (let yy = -17; yy <= -11; yy++) for (let xx = -3; xx <= 3; xx++) { ctx.fillStyle = C(yy > -14 ? (xx % 2 ? "#2a1a14" : "#3a2418") : xx * f > 0 ? "#d89a62" : "#a8703a"); ctx.fillRect(hx2 + xx, ty + yy, 1, 1); }   // the face, the curled beard
    for (let k = 0; k < 6; k++) { const w = Math.max(0, 3.6 - k * 0.6); ctx.fillStyle = C(k < 2 ? "#e8c070" : "#b08030"); ctx.fillRect(Math.round(hx2 - w), ty - 18 - k, Math.ceil(w * 2), 1); }   // the helmet
    ctx.fillStyle = C("#c8302a"); ctx.fillRect(hx2, ty - 25, 1, 2);
    ctx.fillStyle = C("#1a1010"); ctx.fillRect(hx2 + f * 1, ty - 15, 1, 1);
    // the far arm, resting on the scorpion's back
    for (let k = 0; k < 6; k++) { ctx.fillStyle = C("#8a5a2c"); ctx.fillRect(tx - f * (3 + k * 0.5), ty - 7 + k, 2, 1); }
    // the dagger: drawn back, then cut through
    const da = e.state === "cut" || e.state === "windCut" ? e.aim + (e.cut || 0) * 1.4 * f : -0.6 * f + (f < 0 ? Math.PI : 0), hx = tx + f * 5, hy = ty - 6;
    for (let s2 = 0; s2 < 12; s2++) { const curve = s2 > 5 ? (s2 - 5) * 0.12 : 0; ctx.fillStyle = C(s2 < 3 ? "#5a3a1a" : s2 > 9 ? "#fff2c8" : "#d8a858"); ctx.fillRect(Math.round(hx + Math.cos(da + curve) * s2), Math.round(hy + Math.sin(da + curve) * s2), 1, 1); }
    if (e.state === "cut") VX.smear(ctx, tx, ty - 10, 6, 16, e.aim - 1.2 * f, e.aim + 0.3 * f, ["#3a2a10", "#7a5a2a", "#b08030", "#e8c070", "#fff2c8", "#ffffff"], 0.8);
    if (e.state === "windSting" || e.state === "windCut" && e.combo === 0 || e.state === "spray" && e.st < 0.4) telegraph(ctx, x, y - 40, t);
  };
  E.NET.aqrab = { ser: (q, o) => { o.tu = r2(q.tailUp); o.ct = r2(q.cut); o.am = r2(q.aim); o.gt = r1(q.gait); if (q.mx) { o.mx = r1(q.mx); o.my = r1(q.my); } }, app: (e, o) => { e.tailUp = o.tu; e.cut = o.ct; e.aim = o.am; e.gait = o.gt; if (o.mx) { e.mx = o.mx; e.my = o.my; } }, tick: (e, dt, t) => { const T2 = e.tail || (e.tail = Array.from({ length: 9 }, () => ({ x: e.x, y: e.y }))); for (let k = 0; k < T2.length; k++) { const f = k / 8, a = -Math.PI / 2 - (e.face || 1) * (1.6 - f * 2.6) * (1 - e.tailUp * 0.6), r = 6 + f * (18 + e.tailUp * 16); T2[k].x += (e.x - (e.face || 1) * 6 + Math.cos(a) * r * 0.9 - T2[k].x) * Math.min(1, dt * 10); T2[k].y += (e.y - 10 + Math.sin(a) * r - e.tailUp * f * 18 - T2[k].y) * Math.min(1, dt * 10); } } };

  // ================================================================== the book, the shards
  Object.assign(Gear.ELEMENT_OF, { magmagecko: "fire", gila: "fire", gilanui: "fire", flametiki: "fire", pelican: "fire", gargoyle: "earth", moai: "earth", aqrab: "earth", mootail: "fire" });
  Object.assign(Gear.BEASTS, {
    magmagecko: ["Magma gecko", "fire", "The fire gecko, grown in the mountain's heat: faster, rolling longer, its trail burning."],
    gila: ["The Gila monster", "fire", "Beaded black and salmon, slow until it isn't. Its venom burns. It climbs the rock and spits from above."],
    gilanui: ["Moʻo-Ahi, the giant Gila monster", "fire", "The Gila grown to the size of a canoe. A tongue like a spear, venom in volleys, a sweeping tail it sheds to fight on by itself while it climbs the walls. Boss of the lava tubes."],
    flametiki: ["The flame-breathing tiki", "fire", "Charred koa with a kukui torch. It draws breath (the cone shows on the ground) and breathes across the torch, sweeping the fire after you. Then it coughs smoke: strike it then."],
    pelican: ["The magma pelican", "fire", "It scoops lava in its pouch from the fire, hovers over you dripping, and pours. Low and empty, it stabs with its bill."],
    gargoyle: ["The gargoyle", "earth", "Asleep as stone on the arches of the tubes. Awake: a lunging bite, wings of stone that scythe round it. Strike it too often and it hunkers into stone and shrugs a ring of rock."],
    moai: ["The moai of the summit", "earth", "A head of tuff with a red topknot, its body buried. It travels under the ash and rises beneath you, sweeps a gaze that turns flesh slow as stone, launches its topknot rolling, and heaves itself up to slam."],
    aqrab: ["The aqrabuamelu", "earth", "A scorpion-man of the mountain's gate: a bronze dagger in three quick cuts, a sting that rises high and strikes where it marked, venom flicked in a fan. It skitters sideways out of reach."],
  });
})();
