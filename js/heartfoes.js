// Creatures of the Turning Heart (Zone 3, level 3), all of them the sorcerer's or living off his halls:
//
//   iole  - ʻIole, the rats in the walls: they come in packs, fast, along the walls; they dart in, bite and
//           run, and scatter when one of them dies
//   huila - the huila: a stone wheel of the old machine, rimmed in brass and toothed with obsidian, that the
//           sorcerer has set loose. It rocks on its edge, spins up throwing sparks and rolls, ricocheting off
//           the walls; after a few bounces it wobbles and falls flat, open, and grinds itself upright again
//   lewa  - Kiʻi Lewa, a hanging image: a carved puppet worked on strings from the dark of the ceiling. It is
//           dragged about in jerks, limbs dangling; it whirls its obsidian blade-arms; it is yanked up out
//           of sight and dropped on you. Cut it low and its strings go: it falls, and comes crawling
//   aka   - Aka, a shadow: in the dark it can't be touched (you see only its eyes). It slides toward you
//           through the dark places, rears up and lunges, and for that moment (or whenever it stands in the
//           light of a brazier or a shaft) it is solid. Keep to the light
(function () {
  const E = window.Enemies, F = window.Folk, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2;
  const { rnd, tryMove, telegraph, angDiff, dist } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const hitAny = (...a) => E.lib4.hitAny(...a);
  const lightAt = (x, y) => { const R = Level.cur && Level.cur.r3; return R && R.lightAt ? R.lightAt(x, y)[0] : 1; };

  // ================================================================== ʻiole
  ST.iole = { hp: 14, r: 5, mat: "flesh", kb: 160, barY: 14, colors: [PAL.css(PAL.R.soil[4]), PAL.css(PAL.R.hibiscus[4]), PAL.css(PAL.R.soil[2])] };
  E.SETUP.iole = (e) => { e.cd = rnd(0.3, 1); e.flee = 0; e.va = rnd(0, TAU); e.tail = rnd(0, 6); };
  AI.iole = function (e, dt, t, P, L, api, d, live) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.flee -= dt; e.moving = false;
    // packs: they keep a little apart, and run when one of them falls
    let sx = 0, sy = 0; for (const o of live || []) if (o !== e && o.type === "iole" && !o.dead) { const dd = Math.hypot(o.x - e.x, o.y - e.y); if (dd < 16) { sx += (e.x - o.x) / (dd + 1); sy += (e.y - o.y) / (dd + 1); } }
    const run = (a, sp) => { e.va += angDiff(a, e.va) * Math.min(1, dt * 10); e.moving = tryMove(e, Math.cos(e.va) * sp * dt + sx * 20 * dt, Math.sin(e.va) * sp * dt + sy * 20 * dt); if (!e.moving) e.va += rnd(-2, 2); e.face = Math.cos(e.va) >= 0 ? 1 : -1; };
    if (!e.alerted) { if (Math.random() < dt * 0.8) e.va += rnd(-2, 2); run(e.va, 18); return; }
    if (e.flee > 0) { run(toP + Math.PI + Math.sin(t * 9 + e.seed) * 0.6, 150); return; }
    if (e.state === "bite") { if (e.st > 0.18) { e.state = "hunt"; e.flee = rnd(0.5, 0.9); e.cd = rnd(1.0, 1.6); } return; }
    e.state = "hunt";
    // a zig-zag dash in, not a straight line
    const wig = Math.sin(t * 7 + e.seed * 3) * (d > 40 ? 0.9 : 0.3);
    if (d > 14) run(toP + wig, d > 60 ? 140 : 110);
    if (d < 18 && e.cd <= 0) { e.state = "bite"; e.st = 0; e.hitSet = {}; hitAny(e, P.x, P.y - 4, 14, 1, e.hitSet, "teeth"); sfx(api, "chitter"); }
  };
  E.ON_DEATH = E.ON_DEATH || {};
  E.ON_DEATH.iole = (e) => { const L = Level.cur; if (!L) return; for (const o of L.enemies) if (o.type === "iole" && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 120) o.flee = rnd(0.7, 1.2); };
  E.DRAW.iole = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, B = e._fb || (e._fb = F.buf(28, 18));
    F.shadow(ctx, x, y, 6, 2, 0.3);
    F.figure(e, ctx, x, y, B, 14, 15, e.face || 1, fl, (B2) => {
      const SO = F.ramp("soil"), HB = F.ramp("hibiscus"), OB = F.ramp("obsidian"), run = e.moving ? Math.sin(t * 30) : 0, bob = Math.abs(run) * 0.8;
      // the tail, a long pink whip, then the body low to the ground, the head and its big ears
      for (let k = 0; k < 10; k++) F.put(B2, 14 - 6 - k, 15 - 3 + Math.sin(t * 8 + e.tail + k * 0.5) * (k / 4), k < 3 ? HB[3] : HB[4]);
      F.ell(B2, 13, 15 - 4 - bob, 6, 3.4, SO, 4);
      F.ell(B2, 19, 15 - 5 - bob, 3.2, 2.6, SO, 4);
      F.put(B2, 18, 15 - 9 - bob, SO[3]); F.put(B2, 17, 15 - 9 - bob, HB[4]); F.put(B2, 17, 15 - 8 - bob, HB[3]);
      F.put(B2, 20, 15 - 6 - bob, OB[0]); F.put(B2, 21, 15 - 6 - bob, HB[2]); F.put(B2, 23, 15 - 5 - bob, HB[4]);
      for (const lx of [9, 16]) F.put(B2, lx + Math.round(run), 15 - 1, SO[2]);
      if (e.state === "bite") { F.put(B2, 23, 15 - 4, PAL.pk([250, 250, 240])); }
    });
  };
  E.NET.iole = { ser: (q, o) => { o.va = r2(q.va); }, app: (e, o) => { e.va = o.va; } };

  // ================================================================== the huila
  ST.huila = { hp: 110, r: 11, mat: "stone", kb: 0, noStun: true, barY: 34, colors: [PAL.css(PAL.R.brass[4]), PAL.css(PAL.R.ruin[3]), PAL.css(PAL.R.fire[3])] };
  E.SETUP.huila = (e) => { e.cd = rnd(0.8, 1.6); e.spin = 0; e.aim = 0; e.flat = 0; e.hitSet = {}; e.bounces = 0; };
  AI.huila = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false; e.armor = 1;
    if (!e.alerted) return;
    if (e.state === "idle" || e.state === "hunt") {
      e.state = "hunt"; e.flat = Math.max(0, e.flat - dt * 3); e.spin += dt * 0.6; e.aim = toP;
      if (d > 40) e.moving = tryMove(e, Math.cos(toP) * 26 * dt, Math.sin(toP) * 26 * dt);
      if (e.cd <= 0 && Level.sight(e.x, e.y - 10, P.x, P.y - 8)) { e.state = "windRoll"; e.st = 0; sfx(api, "stoneGrind"); }
    } else if (e.state === "windRoll") {
      // rocking back on its edge, spinning up where it stands, sparks off its teeth
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 5); e.spin += dt * (2 + e.st * 26); e.armor = 0.6;
      if (Math.random() < 0.5) Combat.addPart({ x: e.x + rnd(-6, 6), y: e.y, vx: -Math.cos(e.aim) * rnd(40, 90) + rnd(-20, 20), vy: rnd(-60, -20), g: 300, life: 0.4, col: Math.random() < 0.5 ? "#ffb63c" : "#fff4b8", size: 1, kind: "debris" });
      if (e.st > 0.75) { e.state = "roll"; e.st = 0; e.bounces = 0; e.hitSet = {}; sfx(api, "whoosh"); }
    } else if (e.state === "roll") {
      e.armor = 0.3;
      const sp = 200 * (e.bounces >= 3 ? Math.max(0.15, 1 - (e.st - e.bt) * 1.8) : 1);
      e.spin += dt * sp * 0.09;
      const mx = Math.cos(e.aim) * sp * dt, my = Math.sin(e.aim) * sp * dt;
      if (!tryMove(e, mx, my)) {
        const bx = Level.solidAt(e.x + mx * 2, e.y) || !Level.walkable(e.x + mx * 2, e.y), by = Level.solidAt(e.x, e.y + my * 2) || !Level.walkable(e.x, e.y + my * 2);
        // a bounce aims a little back toward you
        e.aim = Math.atan2(by ? -Math.sin(e.aim) : Math.sin(e.aim), bx ? -Math.cos(e.aim) : Math.cos(e.aim));
        e.aim += angDiff(toP, e.aim) * 0.35;
        e.bounces++; e.hitSet = {}; Combat.shake = Math.min(1, Combat.shake + 0.12); sfx(api, "stone"); if (e.bounces === 3) e.bt = e.st;
        for (let k = 0; k < 6; k++) Combat.addPart({ x: e.x, y: e.y - 6, vx: rnd(-80, 80), vy: rnd(-80, -10), g: 300, life: 0.4, col: "#ffb63c", size: 1, kind: "debris" });
      } else e.moving = true;
      for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; if (Math.hypot(q.x - e.x, q.y - e.y) < 18 && q._api.hurt(2, e.x, e.y, "wheel")) e.hitSet[k] = 1; }
      if (e.st > 4 || (e.bounces >= 3 && e.st - e.bt > 0.55)) { e.state = "topple"; e.st = 0; sfx(api, "stoneGrind"); }
    } else if (e.state === "topple") {
      // a wobble round and round, slower, and down flat with a clang
      e.flat = Math.min(1, e.st / 0.5); e.spin += dt * 4 * (1 - e.flat);
      if (e.st > 0.5) { e.state = "fallen"; e.st = 0; Combat.shake = Math.min(1, Combat.shake + 0.15); sfx(api, "stone"); }
    } else if (e.state === "fallen") {
      e.armor = 1.7; e.flat = 1;
      if (e.st > 1.7) { e.state = "rise"; e.st = 0; sfx(api, "stoneGrind"); }
    } else if (e.state === "rise") { e.flat = 1 - Math.min(1, e.st / 0.5); if (e.st > 0.5) { e.state = "hunt"; e.st = 0; e.cd = rnd(0.9, 1.6); } }
  };
  E.DRAW.huila = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), R = 13, flat = e.flat || 0;
    F.shadow(ctx, x, y, 13, 4, 0.32);
    // the wheel stands on its edge facing the way it rolls: full-faced when it rolls across, edge-on when it
    // rolls toward or away from you; lying down it is a squat disc
    const across = Math.abs(Math.cos(e.aim || 0)), sx = Math.max(0.3, across) * (1 - flat) + flat, sy = 1 - flat * 0.62;
    const c = e._wc || (e._wc = document.createElement("canvas")); c.width = c.height = 2 * R + 10; const cx = c.getContext("2d"); cx.clearRect(0, 0, c.width, c.height);
    Ruins3.drawGear(cx, c.width / 2, c.height / 2, R, 11, 5, e.spin || 0, 1, false);
    // obsidian set into its teeth, glinting
    const ga = e.spin || 0; for (let k = 0; k < 11; k++) { const a = ga * 1 + (k / 11) * TAU; cx.fillStyle = k % 2 ? "#3e3548" : "#766888"; cx.fillRect(Math.round(c.width / 2 + Math.cos(a) * (R + 1.5)), Math.round(c.height / 2 + Math.sin(a) * (R + 1.5)), 2, 2); }
    const w = Math.round(c.width * sx), h = Math.round(c.height * sy);
    ctx.save(); if (fl) ctx.filter = "brightness(3)";
    ctx.drawImage(c, x - w / 2, y - h - (flat > 0.5 ? -4 : 0) + 4, w, h);
    ctx.restore();
    if (e.state === "windRoll") telegraph(ctx, x, y - 38, t);
    if (e.state === "fallen") for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; ctx.fillStyle = "#fff4b8"; ctx.fillRect(Math.round(x + Math.cos(a) * 12), Math.round(y - 14 + Math.sin(a) * 3), 2, 2); }
  };
  E.NET.huila = { ser: (q, o) => { o.sp = r2(q.spin); o.am2 = r2(q.aim); o.fl = r2(q.flat); }, app: (e, o) => { e.spin = o.sp; e.aim = o.am2; e.flat = o.fl; } };

  // ================================================================== Kiʻi Lewa, the hanging image
  ST.lewa = { hp: 76, r: 8, mat: "wood", kb: 60, barY: 50, colors: [PAL.css(PAL.R.koa[4]), PAL.css(PAL.R.bio_violet[5]), PAL.css(PAL.R.koa[2])] };
  E.SETUP.lewa = (e) => { e.cd = rnd(0.8, 1.6); e.z = 8; e.jerk = 0; e.limbs = [0, 0, 0, 0]; e.cut = false; e.hitSet = {}; e.spinA = 0; };
  AI.lewa = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false;
    if (!e.cut && e.hp < e.max * 0.4) { e.cut = true; e.state = "fall"; e.st = 0; sfx(api, "stone"); }
    for (let i = 0; i < 4; i++) e.limbs[i] += (Math.sin(t * (3 + i) + e.seed + i) * 0.5 - e.limbs[i]) * Math.min(1, dt * 3);
    if (e.state === "fall") { e.z = Math.max(0, e.z - dt * 120); if (e.st > 0.7) { e.state = "crawl"; e.st = 0; e.fly = false; } return; }
    if (e.cut) {
      // broken: on the floor, it comes at you on its hands, too fast, twitching
      e.z = 0;
      if (e.state === "crawl" || e.state === "idle" || e.state === "hunt") {
        e.state = "crawl"; const burst = (t * 1.7 + e.seed) % 1 < 0.6;
        if (burst && d > 16) { e.moving = tryMove(e, Math.cos(toP) * 110 * dt, Math.sin(toP) * 110 * dt); e.face = Math.cos(toP) >= 0 ? 1 : -1; }
        if (d < 22 && e.cd <= 0) { e.state = "claw"; e.st = 0; e.hitSet = {}; hitAny(e, P.x, P.y - 4, 18, 1, e.hitSet, "claws"); sfx(api, "chitter"); }
      } else if (e.state === "claw") { if (e.st > 0.35) { e.state = "crawl"; e.cd = rnd(0.6, 1.0); } }
      return;
    }
    e.fly = true;
    if (e.state === "idle" || e.state === "hunt") {
      e.state = "hunt"; e.z += (8 + Math.sin(t * 2 + e.seed) * 2 - e.z) * Math.min(1, dt * 4);
      // dragged about in jerks, as if a hand above twitched the cross
      e.jerk -= dt;
      if (e.jerk <= 0) { e.jerk = rnd(0.35, 0.8); e.pull = { a: toP + rnd(-1, 1) + (d < 60 ? Math.PI * 0.5 * (Math.random() < 0.5 ? 1 : -1) : 0), sp: rnd(90, 150), t: 0.18 }; }
      if (e.pull && e.pull.t > 0) { e.pull.t -= dt; e.moving = tryMove(e, Math.cos(e.pull.a) * e.pull.sp * dt, Math.sin(e.pull.a) * e.pull.sp * dt); }
      e.face = Math.cos(toP) >= 0 ? 1 : -1;
      if (e.cd <= 0) {
        if (d < 70 && Math.random() < 0.6) { e.state = "windSpin"; e.st = 0; sfx(api, "stoneGrind"); }
        else if (d < 200) { e.state = "windDrop"; e.st = 0; e.lock = { x: P.x, y: P.y }; sfx(api, "whoosh"); }
      }
    } else if (e.state === "windSpin") {
      e.spinA += dt * (2 + e.st * 20); if (e.st > 0.5) { e.state = "spin"; e.st = 0; e.hitT = {}; }
    } else if (e.state === "spin") {
      // a whirl of blades dragged across the floor toward you
      e.spinA += dt * 26; e.moving = tryMove(e, Math.cos(toP) * 70 * dt, Math.sin(toP) * 70 * dt);
      for (const q of E.alive || []) { const k = keyOf(q); if (t - (e.hitT[k] ?? -9) < 0.4) continue; if (Math.hypot(q.x - e.x, q.y - e.y) < 26 && q._api.hurt(1, e.x, e.y, "blades")) e.hitT[k] = t; }
      if (e.st > 1.0) { e.state = "hunt"; e.st = 0; e.cd = rnd(1.2, 1.9); }
    } else if (e.state === "windDrop") {
      // yanked up out of sight; its shadow slides over to where you are
      e.z = Math.min(140, e.z + dt * 400); e.untouchable = e.z > 40;
      e.lock.x += (P.x - e.lock.x) * Math.min(1, dt * 4); e.lock.y += (P.y - e.lock.y) * Math.min(1, dt * 4);
      if (e.st > 0.5) { e.x += (e.lock.x - e.x) * Math.min(1, dt * 10); e.y += (e.lock.y - e.y) * Math.min(1, dt * 10); }
      if (e.st > 1.05) { e.state = "drop"; e.st = 0; }
    } else if (e.state === "drop") {
      e.z = Math.max(0, e.z - dt * 900);
      if (e.z <= 0) { e.untouchable = false; e.hitSet = {}; hitAny(e, e.x, e.y - 4, 24, 2, e.hitSet, "drop"); L.fx.push({ kind: "quake", x: e.x, y: e.y + 2, t: 0, dur: 0.4, R: 34, dmg: 1 }); Combat.shake = Math.min(1, Combat.shake + 0.25); sfx(api, "stone"); e.state = "dangle"; e.st = 0; }
    } else if (e.state === "dangle") { e.z = Math.min(8, e.z + dt * 20); if (e.st > 0.8) { e.state = "hunt"; e.st = 0; e.cd = rnd(1.2, 1.8); } }
  };
  E.DRAW.lewa = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 0, B = e._fb || (e._fb = F.buf(48, 56));
    F.shadow(ctx, x, y, e.state === "windDrop" ? 10 + Math.min(10, e.st * 14) : 9, 3, 0.3);
    if (e.state === "windDrop" && e.lock) { ctx.strokeStyle = "rgba(200,150,255,0.8)"; ctx.beginPath(); ctx.ellipse(Math.round(e.lock.x - ox) + 0.5, Math.round(e.lock.y - oy) + 0.5, 22 - e.st * 8, 8 - e.st * 3, 0, 0, TAU); ctx.stroke(); }
    const sp = e.state === "spin" || e.state === "windSpin", broken = e.cut;
    // the strings, up into the dark (before the figure, so its limbs hang in front of them)
    if (!broken || e.state === "fall") {
      ctx.fillStyle = "rgba(230,220,200,0.55)";
      const top = y - z - 300, anchors = [[-7, -30], [7, -30], [0, -40], [-3, -14], [3, -14]];
      for (const [ax, ay] of anchors) { const X0 = x + ax, Y0 = y - z + ay, sw = Math.sin(t * 1.3 + ax) * 3; for (let yy = Y0; yy > top; yy -= 2) ctx.fillRect(Math.round(X0 + sw * (Y0 - yy) / 300 + (sp ? Math.sin(e.spinA + ax) * (Y0 - yy) * 0.01 : 0)), Math.round(yy), 1, 1); }
    }
    F.figure(e, ctx, x, y - z, B, 24, 52, e.face || 1, fl, (B2) => {
      const KO = F.ramp("koa"), OB = F.ramp("obsidian"), V = F.ramp("bio_violet"), KP = F.ramp("kapa"), Lm = e.limbs || [0, 0, 0, 0];
      const cx = 24, base = 52;
      if (broken) {
        // on all fours, head low, legs splayed behind
        F.limb(B2, [[cx - 8, base - 4], [cx - 14, base - 2]], [1.6, 1.2], KO, 2); F.limb(B2, [[cx - 6, base - 5], [cx - 10, base]], [1.6, 1.2], KO, 2);
        F.ell(B2, cx - 3, base - 7, 6, 3.6, KO, 3);
        const reach = e.state === "claw" ? 6 : Math.sin(t * 16) * 2;
        F.limb(B2, [[cx + 1, base - 8], [cx + 6 + reach, base - 4], [cx + 9 + reach, base]], [1.6, 1.3, 1], KO, 3);
        F.ell(B2, cx + 6, base - 12, 5, 5.5, KO, 3);
        F.put(B2, cx + 7, base - 13, V[6]); F.put(B2, cx + 9, base - 13, V[6]); F.rect(B2, cx + 6, base - 9, 5, 1, OB[0]);
        return;
      }
      // a carved doll: a big head, a short body, jointed limbs on pins, hanging loose and twitching
      const hy = base - 34, by = base - 22;
      const armA = sp ? e.spinA : 1.35 + Lm[0] * 0.5, armB = sp ? e.spinA + Math.PI : 1.8 + Lm[1] * 0.5;
      for (const [a, s2] of [[armB, -1], [armA, 1]]) {
        const sx = cx + s2 * 5, sy = by - 4, ex = sx + Math.cos(a) * 7, ey = sy + Math.sin(a) * 7, hx = ex + Math.cos(a + 0.3 * s2) * 6, hy2 = ey + Math.sin(a + 0.3 * s2) * 6;
        F.limb(B2, [[sx, sy], [ex, ey], [hx, hy2]], [1.7, 1.5, 1.3], KO, s2 > 0 ? 3 : 2);
        // the blade lashed to the forearm: obsidian, long
        const bx2 = hx + Math.cos(a + 0.3 * s2) * 9, by2 = hy2 + Math.sin(a + 0.3 * s2) * 9;
        F.line(B2, hx, hy2, bx2, by2, F.INK, 3); F.line(B2, hx, hy2, bx2, by2, OB[5]); F.put(B2, bx2, by2, PAL.pk([255, 255, 255]));
      }
      for (const [s2, k] of [[-1, 2], [1, 3]]) { const a = 1.57 + Lm[k] * 0.6, kx = cx + s2 * 3 + Math.cos(a) * 6, ky = by + 6 + Math.sin(a) * 6; F.limb(B2, [[cx + s2 * 3, by + 5], [kx, ky], [kx + Math.cos(a - 0.4 * s2) * 6, ky + Math.sin(a - 0.4 * s2) * 6]], [1.8, 1.6, 1.4], KO, s2 > 0 ? 3 : 2); }
      F.cap(B2, cx, by - 4, cx, by + 6, 4.6, 4, KO, 3);
      F.rect(B2, cx - 3, by + 1, 7, 1, KP[1]);
      // the head: a Kū face of dark koa, mouth gaping, eyes of shell lit violet from inside
      F.ell(B2, cx, hy, 7.5, 8.5, KO, 3);
      F.rect(B2, cx - 6, hy - 6, 13, 2, KO[1]);
      F.rect(B2, cx - 5, hy - 2, 4, 3, OB[0]); F.rect(B2, cx + 2, hy - 2, 4, 3, OB[0]);
      F.put(B2, cx - 3, hy - 1, V[6]); F.put(B2, cx + 4, hy - 1, V[6]);
      F.rect(B2, cx - 4, hy + 3, 9, 4, OB[0]); for (let k = 0; k < 4; k++) { F.put(B2, cx - 3 + k * 2, hy + 3, KP[3]); F.put(B2, cx - 3 + k * 2 + 1, hy + 6, KP[3]); }
      F.put(B2, cx, hy - 9, KO[5]); F.put(B2, cx - 1, hy - 9, KO[5]);
    });
    if (e.state === "windSpin" || e.state === "windDrop") telegraph(ctx, x, y - z - 62, t);
    if (g) L0.glow(g, x, y - z - 34, 12, "190,140,255", 0.25);
  };
  E.NET.lewa = { ser: (q, o) => { o.z = r1(q.z); o.sa = r2(q.spinA); o.ct = q.cut ? 1 : 0; if (q.lock) o.lk = [r1(q.lock.x), r1(q.lock.y)]; }, app: (e, o) => { e.nz = o.z; e.spinA = o.sa; e.cut = !!o.ct; e.lock = o.lk ? { x: o.lk[0], y: o.lk[1] } : null; if (!e.limbs) e.limbs = [0, 0, 0, 0]; }, tick: (e, dt) => { if (e.nz !== undefined) e.z = (e.z || 0) + (e.nz - (e.z || 0)) * Math.min(1, dt * 14); if (e.limbs) for (let i = 0; i < 4; i++) e.limbs[i] = Math.sin(Combat.clock * (3 + i) + i) * 0.5; } };

  // ================================================================== Aka, the shadow
  ST.aka = { hp: 64, r: 9, mat: "flesh", kb: 80, barY: 44, colors: [PAL.css(PAL.R.obsidian[2]), PAL.css(PAL.R.bio_violet[6]), PAL.css(PAL.R.obsidian[0])] };
  E.SETUP.aka = (e) => { e.cd = rnd(1, 2); e.solid = 0; e.va = 0; e.hitSet = {}; };
  AI.aka = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false;
    const lit = lightAt(e.x, e.y - 8), attacking = e.state === "windLunge" || e.state === "lunge" || e.state === "recover";
    // in the light, or while it strikes, it is solid; in the dark it can't be touched
    const want = attacking || lit > 0.55 ? 1 : 0; e.solid += (want - e.solid) * Math.min(1, dt * 6); e.untouchable = e.solid < 0.5;
    if (!e.alerted) return;
    const slide = (a, sp) => { e.va += angDiff(a, e.va) * Math.min(1, dt * 5); e.moving = tryMove(e, Math.cos(e.va) * sp * dt, Math.sin(e.va) * sp * dt); e.face = Math.cos(e.va) >= 0 ? 1 : -1; };
    if (e.state === "idle" || e.state === "stalk") {
      e.state = "stalk";
      // it keeps to the dark: of a few ways toward you, it takes the darkest
      let best = toP, bl = 9; for (const da of [-0.9, -0.45, 0, 0.45, 0.9]) { const a = toP + da, l = lightAt(e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 40); if (l + Math.abs(da) * 0.1 < bl) { bl = l + Math.abs(da) * 0.1; best = a; } }
      if (d > 46) slide(best, lit > 0.55 ? 120 : 70); else slide(toP + Math.PI / 2, 50);
      if (d < 70 && e.cd <= 0) { e.state = "windLunge"; e.st = 0; e.aim = toP; sfx(api, "mooHiss"); }
    } else if (e.state === "windLunge") {
      // it rears up, long arms out
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 6); e.face = Math.cos(e.aim) >= 0 ? 1 : -1;
      if (e.st > 0.5) { e.state = "lunge"; e.st = 0; e.hitSet = {}; sfx(api, "whoosh"); }
    } else if (e.state === "lunge") {
      const u = Math.min(1, e.st / 0.25); tryMove(e, Math.cos(e.aim) * 260 * (1 - u) * dt, Math.sin(e.aim) * 260 * (1 - u) * dt);
      hitAny(e, e.x + Math.cos(e.aim) * 10, e.y - 8, 18, 2, e.hitSet, "shadow");
      if (e.st > 0.3) { e.state = "recover"; e.st = 0; }
    } else if (e.state === "recover") { if (e.st > 0.9) { e.state = "stalk"; e.st = 0; e.cd = rnd(1.4, 2.2); } }
  };
  E.DRAW.aka = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, s = e.solid || 0, B = e._fb || (e._fb = F.buf(64, 64));
    const rear = e.state === "windLunge" ? Math.min(1, e.st / 0.4) : e.state === "lunge" ? 1 : 0;
    // its eyes are always there
    const eyeY = y - 26 - rear * 8;
    if (s < 0.98) {
      ctx.globalAlpha = 0.12 + s * 0.6;
    }
    F.figure(e, ctx, x, y, B, 32, 60, e.face || 1, fl, (B2) => {
      const OB = F.ramp("obsidian"), V = F.ramp("bio_violet");
      // a hunched shape of smoke and dark: ragged at the edges (the edges move), long arms with hooked fingers
      for (let yy = -40; yy <= 0; yy++) {
        const u = (yy + 40) / 40, w = (4 + Math.sin(u * Math.PI) * 9 + rear * 3 * u) * (0.9 + 0.1 * Math.sin(t * 6 + yy * 0.5));
        for (let xx = -Math.round(w); xx <= Math.round(w); xx++) {
          const edge = Math.abs(xx) > w - 2 && K.noise((xx + 32) * 0.3 + t * 2, (yy + 60) * 0.3) > 0.5;
          if (edge) continue;
          F.put(B2, 32 + xx + Math.round(Math.sin(t * 2 + yy * 0.2) * 1.5 * u), 60 + yy - Math.round(rear * 8 * (1 - u)), xx < -w * 0.4 ? OB[2] : OB[1]);
        }
      }
      // the wisps trailing off its foot
      for (let k = 0; k < 5; k++) { const ph = (t * 0.8 + k * 0.2) % 1; F.put(B2, 32 - 6 + k * 3 - Math.round(ph * 6 * (e.face || 1)), 58 - Math.round(ph * 5), OB[2]); }
      // arms: long, reaching forward when it lunges
      for (const s2 of [-1, 1]) {
        const reach = rear, sx = 32 + s2 * 6, sy = 60 - 28 - rear * 8, ex = sx + 8 + reach * 10, ey = sy + 10 - reach * 6, hx = ex + 6 + reach * 6, hy = ey + 6 - reach * 6;
        F.limb(B2, [[sx, sy], [ex, ey], [hx, hy]], [2.2, 1.8, 1.2], OB, s2 > 0 ? 2 : 1);
        for (let k = -1; k <= 1; k++) F.line(B2, hx, hy, hx + 3, hy + k * 2 + 2, OB[3]);
      }
    });
    ctx.globalAlpha = 1;
    // the eyes: two coals of violet, burning even in the dark
    const fx = e.face || 1, ex = Math.round(x + fx * 4), ey = Math.round(eyeY);
    ctx.fillStyle = "#f6e2ff"; ctx.fillRect(ex - 2, ey, 2, 1); ctx.fillRect(ex + 2, ey, 2, 1); ctx.fillStyle = "#a674e6"; ctx.fillRect(ex - 2, ey + 1, 2, 1); ctx.fillRect(ex + 2, ey + 1, 2, 1);
    if (g) L0.glow(g, ex, ey, 10, "190,140,255", 0.3);
    if (e.state === "windLunge") telegraph(ctx, x, y - 54, t);
  };
  E.NET.aka = { ser: (q, o) => { o.so = r2(q.solid); }, app: (e, o) => { e.solid = o.so; e.untouchable = o.so < 0.5; } };
  void dist;
})();
