// ʻANĀʻANĀ, SORCERER OF THE HEART: the boss of the Heart (Zone 3, level 3).
// A kahuna ʻanāʻanā is a sorcerer of the death prayer. This one keeps the old temple at the heart of the heiau:
// masked in carved wood and black feathers, robed in kapa stamped with the old patterns, a necklace of skulls,
// a staff of skulls with a blue stone (drawn from the user's art: js/templefoes.js). He fights with the staff
// as much as with prayers, and every wound he deals feeds him (the life-drain, below). Three stages:
//   I. THE CURSE (to two-thirds): staff combos (a sweep, a backhand, a thrust and a slam that sends a ring of
//      hex along the floor); gone in black smoke and back behind you, the staff coming down; bone spikes
//      split the floor from his planted staff; the skulls of his staff fly off it and hunt you; he calls up
//      tiki darters of his tribe out of the floor.
//   II. THE SHADOW RITE (to a third): faster; he calls spirits (the aka, with their death sickles) out of the
//      dark to fight beside him; hex circles open under you one after another; soul-fire in spirals.
//   III. THE DEATH PRAYER: he rises over the floor and three beams of curse turn round him while hexes open
//      under you; when it ends he falls, spent, and is open. Then all of it, faster still.
(function () {
  const E = window.Enemies, F = window.Folk, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2;
  const { rnd, tryMove, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const hitAny = (...a) => E.lib4.hitAny(...a);
  const V = () => PAL.R.bio_violet, css = PAL.css;
  const smoke = (x, y, n) => { for (let k = 0; k < n; k++) Combat.addPart({ x: x + rnd(-10, 10), y: y - rnd(2, 40), vx: rnd(-40, 40), vy: rnd(-50, 0), g: -10, life: rnd(0.5, 0.9), col: k % 3 ? "#1a1420" : "#4c2c92", size: 2, kind: "smoke" }); };
  const okSpot = (x, y) => !Level.solidAt(x, y) && Level.walkable(x, y) && !Level.solidAt(x - 8, y) && !Level.solidAt(x + 8, y) && !Level.solidAt(x, y - 8) && !Level.solidAt(x, y + 8);
  ST.anaana = { hp: 1300, r: 9, mat: "flesh", kb: 0, boss: true, big: 18, name: "ʻANĀʻANĀ, SORCERER OF THE HEART", colors: [css(PAL.R.bio_violet[4]), css(PAL.R.bone[4]), css(PAL.R.obsidian[1])] };
  ST.anaanashade = { hp: 40, r: 9, mat: "flesh", kb: 120, barY: 60, colors: [css(PAL.R.bio_violet[4]), css(PAL.R.obsidian[2]), css(PAL.R.bio_violet[6])] };
  E.SETUP.anaana = (e) => { e.cd = 1.2; e.sumCd = 4; e.phase = 1; e.z = 0; e.spin = 0; e.hitSet = {}; e.home = { x: e.x, y: e.y }; e.acts = 0; e.clonesUp = 0; e.prayed = 0; };
  E.SETUP.anaanashade = (e) => { e.cd = rnd(1.4, 2.4); e.z = 0; e.spin = 0; e.hitSet = {}; e.life = 14; e.shade = 1; };
  const summoned = (L) => L.enemies.filter((q) => !q.dead && q.tribe === 971 && q.type === "brute");
  // LIFE-DRAIN: every wound he or his shades deal feeds him. He heals a fixed amount per point of damage
  // (DRAIN hp each). His health is scaled by the number of heroes (x2 with two, x3 with three), and with more
  // heroes there are more of you to hit, about n times as often; a fixed amount per wound keeps the share of
  // his bar he drinks back the same however many of you there are (n times the wounds, each worth 1/n of
  // the bar). Alone, a 2-point hit gives back about 2.7% of his health. He drinks nothing while spent.
  const DRAIN = 20, DRAIN_FROM = { staff: 1, hex: 1, curse: 1, bonespikes: 1, soul: 1, shade: 1, spikes: 1, skull: 1, bloodrain: 1, bloodlance: 1, bloodtide: 1, bloodbolt: 1 };
  E.onHurt = E.onHurt || [];
  E.onHurt.push((q, d, src) => {
    const L = Level.cur; if (!L || !DRAIN_FROM[src]) return;
    const b = L.enemies.find((o) => o.type === "anaana" && !o.dead && o.state !== "spent" && o.introT <= 0); if (!b) return;
    const gain = Math.min(b.max - b.hp, DRAIN * d); if (gain <= 0) return;
    b.hp += gain; b.drainT = Combat.clock;
    L.fx.push({ kind: "drain", x: q.x, y: q.y - 10, to: b.id, t: 0, dur: 0.9, n: 6 + d * 3 });
  });
  E.FX.drain = {
    // the wound's life drawn out of you and across to him: a string of red-violet motes curving through
    // the air, each with a dark core and a bright head, gathering into him
    draw(ctx, r, ox, oy, t) {
      const b = (Level.cur.enemies || []).find((o) => o.id === r.to); if (!b) return;
      const bx = b.x, by = b.y - 40 - (b.z || 0), c = css, HB = PAL.R.hibiscus, BV = PAL.R.bio_violet;
      for (let k = 0; k < r.n; k++) {
        const u = Math.min(1, Math.max(0, (r.t - k * 0.035) / 0.6)); if (u <= 0 || u >= 1) continue;
        const ee = u * u * (3 - 2 * u), bend = Math.sin(k * 2.1) * 40 * Math.sin(Math.PI * u);
        const mx = r.x - ox + (bx - r.x) * ee + bend * 0.6, my = r.y - oy + (by - r.y) * ee - Math.sin(Math.PI * u) * 34 + bend * 0.3;
        ctx.fillStyle = c(PAL.INK); ctx.fillRect(Math.round(mx) - 1, Math.round(my) - 1, 3, 3);
        ctx.fillStyle = c(k % 2 ? HB[3] : BV[5]); ctx.fillRect(Math.round(mx) - 1, Math.round(my), 3, 1); ctx.fillRect(Math.round(mx), Math.round(my) - 1, 1, 3);
        ctx.fillStyle = "#ffe8f4"; ctx.fillRect(Math.round(mx), Math.round(my), 1, 1);
        const px = r.x - ox + (bx - r.x) * Math.max(0, ee - 0.06), py = r.y - oy + (by - r.y) * Math.max(0, ee - 0.06) - Math.sin(Math.PI * Math.max(0, u - 0.06)) * 34;
        ctx.fillStyle = c(HB[1]); ctx.fillRect(Math.round(px + bend * 0.6), Math.round(py + bend * 0.3), 1, 1);
      }
      if (r.t > 0.55 && r.t < 0.85) { const k = (r.t - 0.55) / 0.3; for (let j = 0; j < 10; j++) { const a = j * 0.63 + t * 4, rr = 14 * (1 - k); ctx.fillStyle = c(j % 2 ? HB[4] : BV[6]); ctx.fillRect(Math.round(bx - ox + Math.cos(a) * rr), Math.round(by - oy + Math.sin(a) * rr * 0.8), 1, 1); } }
    },
    glow(g, r, ox, oy) { const b = (Level.cur.enemies || []).find((o) => o.id === r.to); if (b && r.t > 0.5 && r.t < 0.9) L0.glow(g, b.x - ox, b.y - 40 - (b.z || 0) - oy, 30, "240,90,140", 0.4 * (1 - Math.abs(r.t - 0.7) * 5)); },
  };
  function blinkTo(e, P, behind) {
    for (let k = 0; k < 24; k++) {
      const a = behind ? Math.atan2(P.vy || 0.01, P.vx || (P.face || 1)) + Math.PI + rnd(-0.7, 0.7) : rnd(0, TAU), r = behind ? rnd(30, 44) : rnd(100, 170);
      const x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r * 0.8;
      if (okSpot(x, y) && (!Level.cur.arena || !Level.cur.arena.rect || (x > Level.cur.arena.rect[0] * 32 + 20 && x < Level.cur.arena.rect[2] * 32 + 12 && y > Level.cur.arena.rect[1] * 32 + 24 && y < Level.cur.arena.rect[3] * 32 + 12))) return [x, y];
    }
    return null;
  }
  function brain(e, dt, t, P, L, api, d, shade) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x), spd = e.phase >= 2 ? 1.22 : 1;
    e.cd -= dt * spd; e.sumCd -= dt; e.moving = false; e.armor = 1;
    if (e.state !== "s3" && e.state !== "dash") e.face = Math.cos(toP) >= 0 ? 1 : -1;
    const st = e.state, u = e.st * spd;
    if (st === "idle" || st === "stalk") {
      e.state = "stalk"; e.spin *= Math.exp(-dt * 6);
      // he circles you at a little distance, the staff tapping the floor
      const want = 90, rad = d > want + 25 ? 1 : d < want - 25 ? -1 : 0, a = toP + (rad === 0 ? (Math.PI / 2) * (Math.sin(t * 0.5 + e.seed) > 0 ? 1 : -1) : rad < 0 ? Math.PI : 0);
      e.moving = tryMove(e, Math.cos(a) * 58 * dt, Math.sin(a) * 58 * dt);
      if (e.cd > 0) return;
      e.acts++;
      if (!shade && e.phase >= 3 && !e.prayed) { e.prayed = 1; e.state = "vanish"; e.st = 0; e.next = "prayer"; sfx(api, "blink"); smoke(e.x, e.y, 18); return; }
      if (!shade && e.sumCd <= 0 && summoned(L).length < (e.phase >= 2 ? 2 : 1)) { e.state = "summon"; e.st = 0; sfx(api, "chant"); return; }
      if (!shade && e.phase >= 2 && !e.clonesUp && L.enemies.filter((q) => q.type === "aka" && !q.dead && q.tribe === 973).length === 0) { e.state = "split"; e.st = 0; sfx(api, "chant"); return; }
      const r = Math.random();
      if (d < 64 && r < 0.65) { e.state = "c0"; e.st = 0; e.aim = toP; sfx(api, "inhale"); }
      else if (r < 0.3 || d > 220) { e.state = "vanish"; e.st = 0; e.next = "strike"; sfx(api, "blink"); smoke(e.x, e.y, 16); }
      else if (r < 0.42) { e.state = "windRain"; e.st = 0; sfx(api, "chant"); }
      else if (r < 0.54) { e.state = "windLances"; e.st = 0; sfx(api, "inhale"); }
      else if (r < 0.62) { e.state = "windSpikes"; e.st = 0; e.aim = toP; sfx(api, "stoneGrind"); }
      else if (r < 0.72) { e.state = "windSkulls"; e.st = 0; sfx(api, "skullCast"); }
      else if (r < 0.82 && e.phase >= 2) { e.state = "windTide"; e.st = 0; sfx(api, "broodRoar"); }
      else if (r < 0.9 && e.phase >= 3) { e.state = "moon"; e.st = 0; e.moonA = 0; sfx(api, "broodRoar"); }
      else if (e.phase >= 2) { e.state = "twirl"; e.st = 0; sfx(api, "skullCast"); }
      else { e.state = "windHex"; e.st = 0; e.hexN = 0; sfx(api, "chant"); }
    }
    // ---- the staff combo: wind, sweep, backhand, thrust, slam
    else if (st === "c0") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 8); if (u > 0.36) { e.state = "s1"; e.st = 0; e.hitSet = {}; sfx(api, "whoosh"); } }
    else if (st === "s1" || st === "s2" || st === "s3") {
      const k = +st[1], dur = k === 3 ? 0.22 : 0.18;
      if (u < 0.08) { e.aim += angDiff(toP, e.aim) * 0.5; tryMove(e, Math.cos(e.aim) * (k === 3 ? 300 : 200) * dt, Math.sin(e.aim) * (k === 3 ? 300 : 200) * dt); }
      if (u < dt * spd * 3 + 0.02) e.hitSet = {};
      for (const q of E.alive || []) {
        const kk = keyOf(q); if (e.hitSet[kk]) continue;
        const dq = Math.hypot(q.x - e.x, q.y - e.y), da = Math.abs(angDiff(Math.atan2(q.y - e.y, q.x - e.x), e.aim));
        if ((k === 3 ? dq < 56 && da < 0.35 : dq < 44 && da < 1.2) && q._api.hurt(k === 3 ? 2 : 1, e.x, e.y, "staff")) e.hitSet[kk] = 1;
      }
      if (u > dur + 0.1) { if (k < 3) { e.state = "s" + (k + 1); e.st = 0; sfx(api, "whoosh"); } else { e.state = "c4"; e.st = 0; } }
    } else if (st === "c4") {
      // up over his head, and down: the floor rings with a hex
      if (u > 0.3) { e.state = "slam"; e.st = 0; L.fx.push({ kind: "hexring", x: e.x + Math.cos(e.aim) * 12, y: e.y, t: 0, dur: 0.9, R: 120, dmg: 2 }); hitAny(e, e.x + Math.cos(e.aim) * 14, e.y - 4, 22, 2, {}, "staff"); Combat.shake = Math.min(1, Combat.shake + 0.4); sfx(api, "stone"); }
    } else if (st === "slam") { if (u > 0.5) { e.state = "stalk"; e.st = 0; e.cd = rnd(0.9, 1.4); } }
    // ---- gone in smoke, and back
    else if (st === "vanish") { e.untouchable = true; if (u > 0.25) { e.state = "gone"; e.st = 0; } }
    else if (st === "gone") {
      e.untouchable = true;
      if (u > 0.4) {
        let spot = e.next === "prayer" ? [L.def.sun ? L.def.sun.x * 32 : e.home.x, L.def.sun ? L.def.sun.y * 32 : e.home.y] : blinkTo(e, P, e.next === "strike");
        if (!spot) spot = [e.home.x, e.home.y];
        e.x = spot[0]; e.y = spot[1]; smoke(e.x, e.y, 16);
        if (e.next === "prayer") { e.state = "prayer"; e.st = 0; e.untouchable = true; sfx(api, "broodRoar"); L.fx.push({ kind: "cursebeam", x: e.x, y: e.y, x2: e.x + 10, y2: e.y, t: 0, dur: 5.2, R: 260, dmg: 2 }); }
        else { e.state = "strikeWind"; e.st = 0; e.untouchable = false; e.aim = Math.atan2(P.y - e.y, P.x - e.x); }
      }
    } else if (st === "strikeWind") { if (u > 0.32) { e.state = "c4"; e.st = 0.2; } }
    // ---- bone spikes from the planted staff
    else if (st === "windSpikes") {
      if (u < 0.35) e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 5);
      if (u > 0.6) {
        const n = e.phase >= 2 ? 8 : 5, a0 = e.aim;
        for (let k = 0; k < n; k++) { const a = n === 5 ? a0 + (k - 2) * 0.32 : a0 + (k / n) * TAU, len = 180; L.fx.push({ kind: "bonespikes", x: e.x + Math.cos(a) * 14, y: e.y + Math.sin(a) * 10, x2: e.x + Math.cos(a) * len, y2: e.y + Math.sin(a) * len * 0.85, t: 0, dur: 1.4, dmg: 2 }); }
        e.state = "plant"; e.st = 0; sfx(api, "spikes"); Combat.shake = Math.min(1, Combat.shake + 0.2);
      }
    } else if (st === "plant") { if (u > 0.8) { e.state = "stalk"; e.st = 0; e.cd = rnd(1, 1.6); } }
    // ---- the twirl, and the soul-fire let go in spirals
    else if (st === "twirl") {
      e.spin += dt * (6 + u * 26);
      if (u > 0.55) {
        const arms = e.phase >= 2 ? 3 : 2, per = 7, dir = Math.random() < 0.5 ? 1 : -1;
        for (let a = 0; a < arms; a++) for (let k = 0; k < per; k++) L.shots.push({ kind: "soul", x: e.x, y: e.y - 20, vx: 0, vy: 0, t: 0, life: 3.4, r: 6, dmg: 1, cx: e.x, cy: e.y - 16, ang: (a / arms) * TAU + k * 0.12 * dir, rad: 6 + k * 7, w: 1.0 * dir, vr: 62 + k * 2 });
        e.state = "release"; e.st = 0; sfx(api, "jellyRelease");
      }
    } else if (st === "release") { e.spin *= Math.exp(-dt * 4); if (u > 0.5) { e.state = "stalk"; e.st = 0; e.cd = rnd(1.1, 1.7); } }
    // ---- hex circles under you, one after another
    else if (st === "windHex") {
      const n = e.phase >= 2 ? 4 : 3;
      if (u > 0.3 + e.hexN * 0.38 && e.hexN < n) { for (const q of E.alive || []) L.fx.push({ kind: "hex", x: q.x + (q.vx || 0) * 0.3, y: q.y + (q.vy || 0) * 0.3, t: 0, dur: 1.05, R: 30, dmg: 2 }); e.hexN++; sfx(api, "wardUp"); }
      if (u > 0.3 + n * 0.38 + 0.3) { e.state = "stalk"; e.st = 0; e.cd = rnd(1, 1.5); }
    }
    // ---- BLOOD RAIN: he raises the staff and the air over you darkens red; drops of blood come down all round
    // you, each one shown first as a shrinking ring on the ground (keep moving: they fall where you are)
    else if (st === "windRain") {
      if (!e.rained && u > 0.5) {
        e.rained = 1; const n = e.phase >= 2 ? 26 : 18;
        for (const q of E.alive || []) for (let k = 0; k < n; k++) { const lead = 0.2 + k * 0.05, a = rnd(0, TAU), r = k < 3 ? rnd(0, 10) : rnd(10, 90); L.fx.push({ kind: "bloodrain", x: q.x + (q.vx || 0) * lead + Math.cos(a) * r, y: q.y + (q.vy || 0) * lead + Math.sin(a) * r * 0.7, t: -k * 0.07, dur: 0.95, R: 13, dmg: 1 }); }
      }
      if (u > 0.5 + (e.phase >= 2 ? 26 : 18) * 0.07 + 0.3) { e.state = "stalk"; e.st = 0; e.rained = 0; e.cd = rnd(0.7, 1.1); }
    }
    // ---- CRIMSON LANCES: spears of blood form in a ring round you, aim, and all come in at once (get out of the
    // ring through the gap between two, or dodge through them as they meet)
    else if (st === "windLances") {
      if (!e.lanced && u > 0.35) {
        e.lanced = 1; const n = e.phase >= 2 ? 10 : 8;
        for (const q of E.alive || []) { const a0 = rnd(0, TAU); for (let k = 0; k < n; k++) { const a = a0 + (k / n) * TAU, R = 104; L.fx.push({ kind: "bloodlance", x: q.x + Math.cos(a) * R, y: q.y - 6 + Math.sin(a) * R * 0.75, x2: q.x, y2: q.y - 6, t: -k * 0.03, dur: 1.15, dmg: 2 }); } }
      }
      if (u > 1.7) { e.state = "stalk"; e.st = 0; e.lanced = 0; e.cd = rnd(0.8, 1.2); }
    }
    // ---- BLOOD TIDE: a wall of blood rises at the edge of the court and rolls across it; one gap in it
    else if (st === "windTide") {
      if (!e.tided && u > 0.7) {
        e.tided = 1; const R0 = L.arena && L.arena.rect, a = Math.random() < 0.5 ? 0 : Math.PI / 2, dir = Math.random() < 0.5 ? 1 : -1;
        const cx = R0 ? ((R0[0] + R0[2] + 1) / 2) * 32 : P.x, cy = R0 ? ((R0[1] + R0[3] + 1) / 2) * 32 : P.y, half = R0 ? (a === 0 ? (R0[2] - R0[0] + 1) * 16 : (R0[3] - R0[1] + 1) * 16) : 300;
        const sx = cx - Math.cos(a) * half * dir, sy = cy - Math.sin(a) * half * dir;
        L.fx.push({ kind: "bloodtide", x: sx, y: sy, x2: Math.cos(a) * dir, y2: Math.sin(a) * dir, R: half * 2.2, gap: rnd(-0.3, 0.3), t: 0, dur: (half * 2) / 150 + 0.6, dmg: 2 });
      }
      if (u > 1.4) { e.state = "stalk"; e.st = 0; e.tided = 0; e.cd = rnd(0.9, 1.3); }
    }
    // ---- BLOOD MOON (the last stage): a red moon swells over him and pours out blood in turning spirals
    else if (st === "moon") {
      e.z = Math.min(16, e.z + dt * 30); e.untouchable = false; e.moonA = (e.moonA || 0) + dt * 1.7;
      e.emitT = (e.emitT || 0) - dt;
      if (u > 0.8 && u < 3.8 && e.emitT <= 0) { e.emitT = 0.09; for (let k = 0; k < 4; k++) { const a = e.moonA + (k / 4) * TAU; L.shots.push({ kind: "bloodbolt", x: e.x, y: e.y - 60, vx: Math.cos(a) * 118, vy: Math.sin(a) * 118 * 0.8, t: 0, life: 3, r: 6, dmg: 1 }); } }
      if (u > 4.2) { e.state = "stalk"; e.st = 0; e.cd = rnd(0.8, 1.2); }
    }
    // ---- the summoning: a clubsman of his tribe (Makini), pulled up out of the floor in a column of red smoke
    else if (st === "summon") {
      if (u > 0.9 && !e.summoned) {
        e.summoned = 1;
        const n = 1;
        for (let k = 0; k < n; k++) { let spot = null; for (let tries = 0; tries < 20 && !spot; tries++) { const a = rnd(0, TAU), r = rnd(70, 130), x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r * 0.75; if (okSpot(x, y)) spot = [x, y]; } if (!spot) continue; const q = Enemies.spawn("brute", spot[0], spot[1], 971, L); if (q) { q.enter = "burst"; q.introT = 0.9; q.alerted = true; smoke(spot[0], spot[1] + 20, 14); L.fx.push({ kind: "hexring", x: spot[0], y: spot[1], t: 0, dur: 0.5, R: 30, harmless: 1 }); L.enemies.push(q); if (L.arena && L.arena.live) L.arena.live.push(q); for (let j = 0; j < 10; j++) Combat.addPart({ x: spot[0] + rnd(-10, 10), y: spot[1], vx: rnd(-60, 60), vy: rnd(-90, -30), g: 300, life: 0.6, col: k % 2 ? "#a674e6" : "#887e78", size: 2, kind: "debris" }); } }
        Combat.shake = Math.min(1, Combat.shake + 0.3); sfx(api, "stoneWake");
      }
      if (u > 1.3) { e.state = "stalk"; e.st = 0; e.summoned = 0; e.sumCd = e.phase >= 3 ? 10 : 13; e.cd = 0.8; }
    }
    // ---- the skulls of his staff, sent off it to hunt you
    else if (st === "windSkulls") { if (u > 0.6) { const n = e.phase >= 2 ? 5 : 3; for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + (k - (n - 1) / 2) * 0.55; L.shots.push({ kind: "skull", x: e.x + e.face * 10, y: e.y - 40, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, t: 0, life: 3.4, r: 7, dmg: 1, spin: 0, delay: k * 0.12 }); } e.state = "skulls"; e.st = 0; sfx(api, "jellyRelease"); } }
    else if (st === "skulls") { if (u > 0.5) { e.state = "stalk"; e.st = 0; e.cd = rnd(0.9, 1.4); } }
    // ---- the shadow rite: spirits of the dark called to fight beside him
    else if (st === "split" && !shade) {
      if (u > 0.8) {
        e.clonesUp = 1;
        for (let k = 0; k < 2; k++) { const a = (k ? 1 : -1) * 1.3 + Math.atan2(P.y - e.y, P.x - e.x) + Math.PI, x = e.x + Math.cos(a) * 70, y = e.y + Math.sin(a) * 50; if (!okSpot(x, y)) continue; const q = Enemies.spawn("aka", x, y, 973, L); if (q) { q.alerted = true; q.enter = "scurry"; q.introT = 0.9; L.enemies.push(q); if (L.arena && L.arena.live) L.arena.live.push(q); smoke(x, y, 14); } }
        e.state = "stalk"; e.st = 0; e.cd = 0.6; sfx(api, "blink");
      }
    }
    // ---- the shades (no longer called: kept for a stashed fight)
    else if (st === "split") {
      if (u > 0.7) {
        e.clonesUp = 1;
        for (let k = 0; k < 2; k++) { const a = (k ? 1 : -1) * 1.2 + Math.atan2(P.y - e.y, P.x - e.x) + Math.PI, x = e.x + Math.cos(a) * 60, y = e.y + Math.sin(a) * 45; if (!okSpot(x, y)) continue; const q = Enemies.spawn("anaanashade", x, y, 972, L); if (q) { q.alerted = true; q.phase = e.phase; L.enemies.push(q); smoke(x, y, 14); } }
        // and he swaps places with one of them, so you lose track
        const sh = L.enemies.filter((q) => q.type === "anaanashade" && !q.dead)[0]; if (sh) { const tx = sh.x, ty = sh.y; sh.x = e.x; sh.y = e.y; e.x = tx; e.y = ty; }
        e.state = "stalk"; e.st = 0; e.cd = 0.6; sfx(api, "blink");
      }
    }
    // ---- the death prayer
    else if (st === "prayer") {
      e.untouchable = true; e.z = Math.min(18, e.z + dt * 30); e.spin += dt * 3;
      if (Math.floor(u / 1.1) > (e.prHex || 0)) { e.prHex = Math.floor(u / 1.1); for (const q of E.alive || []) L.fx.push({ kind: "hex", x: q.x, y: q.y, t: 0, dur: 1.1, R: 28, dmg: 2 }); sfx(api, "wardUp"); }
      if (u > 5.2) { e.state = "spent"; e.st = 0; e.untouchable = false; Combat.shake = Math.min(1, Combat.shake + 0.5); sfx(api, "stone"); }
    } else if (st === "spent") {
      e.z = Math.max(0, e.z - dt * 60); e.armor = 1.6;
      if (u > 2.2) { e.state = "stalk"; e.st = 0; e.cd = 0.6; e.prayed = e.hp / e.max < 0.12 ? 0 : 1; }
    }
    if (e.state !== "prayer" && e.state !== "spent") e.z = Math.max(0, e.z - dt * 40);
  }
  AI.anaana = function (e, dt, t, P, L, api, d) {
    if (e.enter === "blink" && !e.came) { e.came = 1; smoke(e.x, e.y, 24); sfx(api, "blink"); }
    const ph = e.hp / e.max < 0.33 ? 3 : e.hp / e.max < 0.66 ? 2 : 1;
    if (ph > e.phase) { e.phase = ph; if (ph === 2) e.clonesUp = 0; Combat.shake = Math.min(1, Combat.shake + 0.4); sfx(api, "broodRoar"); }
    if (e.clonesUp && L.enemies.filter((q) => q.type === "aka" && q.tribe === 973 && !q.dead).length === 0) { e.clonesUp = 0; e.sumCd = Math.max(e.sumCd, 6); }
    brain(e, dt, t, P, L, api, d, false);
  };
  AI.anaanashade = function (e, dt, t, P, L, api, d) {
    e.life -= dt; if (e.life <= 0) { e.hp = 0; e.dead = true; smoke(e.x, e.y, 12); E.death(e); return; }
    e.phase = 2; e.sumCd = 99; brain(e, dt, t, P, L, api, d, true);
  };
  E.ON_DEATH.anaana = (e) => { Combat.shake = 1; const L = Level.cur; if (!L) return; for (const q of L.enemies) if (!q.dead && (q.tribe === 971 || q.tribe === 972)) { q.dead = true; E.death(q); } for (const r of L.fx) if (r.kind === "cursebeam" || r.kind === "hex") r.t = r.dur; };
  E.ON_DEATH.anaanashade = (e) => smoke(e.x, e.y, 14);

  // ---- his sorcery on the floor
  // a skull off his staff: it flies out, turns, and hunts the nearest hero, violet fire streaming off it
  E.SHOT_TICK.skull = (s, L, dt) => {
    s.spin += dt * 6; if (s.delay > 0) { s.delay -= dt; s.vx *= 0.9; s.vy *= 0.9; return false; }
    const Q = (E.alive || []).reduce((b, q) => (!b || Math.hypot(q.x - s.x, q.y - s.y) < Math.hypot(b.x - s.x, b.y - s.y) ? q : b), null);
    if (Q && s.t > 0.35) { const a = Math.atan2(Q.y - 10 - s.y, Q.x - s.x), cur = Math.atan2(s.vy, s.vx), sp = Math.min(150, Math.hypot(s.vx, s.vy) + dt * 60), na = cur + angDiff(a, cur) * Math.min(1, dt * 2.2); s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp; }
    return false;
  };
  E.SHOT_DRAW.skull = (ctx, s, x, y, t) => {
    const X = Math.round(x), Y = Math.round(y), BO = PAL.R.bone, Vv = V();
    for (let k = 1; k < 7; k++) { const tx = X - (s.vx || 0) * 0.012 * k, ty = Y - (s.vy || 0) * 0.012 * k - Math.sin(t * 20 + k) * 0.8; ctx.globalAlpha = 0.6 - k * 0.08; ctx.fillStyle = css(k < 3 ? Vv[6] : Vv[4]); ctx.fillRect(Math.round(tx) - 1, Math.round(ty) - 1, k < 4 ? 3 : 2, k < 4 ? 3 : 2); }
    ctx.globalAlpha = 1;
    const M = ["..###..", ".#####.", "#######", "#o##o##", "#######", ".#.#.#.", "..###.."];
    for (let r = 0; r < 7; r++) for (let q = 0; q < 7; q++) { const ch = M[r][q]; if (ch === ".") continue; ctx.fillStyle = css(ch === "o" ? Vv[6] : r < 2 ? BO[5] : q > 4 ? BO[3] : BO[4]); ctx.fillRect(X - 3 + q, Y - 3 + r, 1, 1); }
    ctx.fillStyle = css(PAL.INK); ctx.fillRect(X - 4, Y - 1, 1, 3); ctx.fillRect(X + 4, Y - 1, 1, 3);
  };
  // ---- blood magic. Its colours: black-red, crimson, scarlet, a pink-white wet glint
  const BL = ["#2a0006", "#5e0410", "#9a0c1c", "#d0202e", "#ff5a5a", "#ffd0cc"];
  function splash(ctx, X, Y, R2, u, seed) {
    for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU + seed, r = R2 * (0.3 + u * 0.9) * (0.6 + 0.4 * K.hash2(k, 2, seed * 9)), h = Math.sin(Math.min(1, u * 1.6) * Math.PI) * 6 * K.hash2(k, 4, seed); ctx.fillStyle = k % 3 ? BL[3] : BL[4]; ctx.fillRect(Math.round(X + Math.cos(a) * r), Math.round(Y + Math.sin(a) * r * 0.55 - h), k % 4 ? 1 : 2, k % 4 ? 1 : 2); }
  }
  function pool(ctx, X, Y, R2, f) {
    ctx.globalAlpha = f;
    for (let yy = -R2; yy <= R2; yy++) for (let xx = -R2 * 1.3; xx <= R2 * 1.3; xx++) { const q = (xx / (R2 * 1.3)) ** 2 + (yy / R2) ** 2; if (q > 1 || K.hash2(Math.round(xx), Math.round(yy), 5) > 1.1 - q) continue; ctx.fillStyle = q < 0.3 ? BL[2] : q < 0.7 ? BL[1] : BL[0]; ctx.fillRect(Math.round(X + xx), Math.round(Y + yy * 0.5), 1, 1); }
    ctx.globalAlpha = 1;
  }
  E.FX.bloodrain = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.55 || r.t > 0.68) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(r.dmg || 1, r.x, r.y, "bloodrain")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy) {
      if (r.t < 0) return;
      const X = Math.round(r.x - ox), Y = Math.round(r.y - oy), sd = (r.x * 7 + r.y) % 6;
      if (r.t < 0.6) {
        // the ring tightening where it will fall, and the drop coming down out of the dark
        const u = r.t / 0.6, rad = r.R * (1.6 - u * 0.6);
        for (let k = 0; k < 20; k++) { const a = (k / 20) * TAU + u * 2; ctx.fillStyle = k % 2 ? BL[3] : BL[1]; ctx.fillRect(Math.round(X + Math.cos(a) * rad), Math.round(Y + Math.sin(a) * rad * 0.55), 1, 1); }
        const dy = (1 - u) * 120; ctx.fillStyle = BL[0]; ctx.fillRect(X - 1, Math.round(Y - dy) - 1, 3, 5); ctx.fillStyle = BL[3]; ctx.fillRect(X, Math.round(Y - dy), 1, 3); ctx.fillStyle = BL[5]; ctx.fillRect(X, Math.round(Y - dy), 1, 1);
        return;
      }
      const v = (r.t - 0.6) / (r.dur - 0.6); pool(ctx, X, Y, 6 + v * 3, 1 - v * 0.7); splash(ctx, X, Y, r.R, v, sd);
    },
    glow(g, r, ox, oy) { if (r.t > 0.55 && r.t < 0.75) E.lib.glow(g, r.x - ox, r.y - oy, 22, "255,40,50", 0.4); },
  };
  E.FX.bloodlance = {
    // a spear of blood: forms (hanging, quivering, a dotted line to its target), then flies to it
    pos(r) { const u = Math.max(0, Math.min(1, (r.t - 0.7) / 0.22)); return [r.x + (r.x2 - r.x) * u * u, r.y + (r.y2 - r.y) * u * u, u]; },
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.72 || r.t > 0.95) return; const [px, py] = E.FX.bloodlance.pos(r); if (Math.hypot(q.x - px, q.y - 6 - py) < 11 && q._api.hurt(r.dmg || 2, px, py, "bloodlance")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      if (r.t < 0) return;
      const [px, py, u] = E.FX.bloodlance.pos(r), a = Math.atan2(r.y2 - r.y, r.x2 - r.x), ca = Math.cos(a), sa = Math.sin(a), X = px - ox, Y = py - oy, form = Math.min(1, r.t / 0.35);
      if (r.t < 0.72) for (let s2 = 8; s2 < Math.hypot(r.x2 - r.x, r.y2 - r.y); s2 += 5) if (((s2 / 5) | 0) % 2 === ((t * 14) | 0) % 2) { ctx.fillStyle = "rgba(208,32,46,0.6)"; ctx.fillRect(Math.round(r.x - ox + ca * s2), Math.round(r.y - oy + sa * s2), 1, 1); }
      if (r.t > 0.95) { pool(ctx, Math.round(r.x2 - ox), Math.round(r.y2 - oy + 6), 5, Math.max(0, 1 - (r.t - 0.95) / 0.2)); return; }
      const L2 = 16 * form, quiver = u === 0 ? Math.sin(t * 40 + r.x) * 0.8 : 0;
      for (let s2 = -L2; s2 <= 4; s2++) {
        const w = s2 > 0 ? (4 - s2) * 0.5 : 1.4 * (1 + s2 / L2) + 0.4, bx = X + ca * s2 - sa * quiver, by = Y + sa * s2 + ca * quiver;
        for (let o2 = -Math.ceil(w); o2 <= Math.ceil(w); o2++) { ctx.fillStyle = Math.abs(o2) >= w ? BL[0] : o2 === 0 ? (s2 > -4 ? BL[5] : BL[4]) : BL[3]; ctx.fillRect(Math.round(bx - sa * o2), Math.round(by + ca * o2), 1, 1); }
      }
      if (u > 0) for (let k = 1; k < 5; k++) { ctx.fillStyle = BL[2]; ctx.fillRect(Math.round(X - ca * (L2 + k * 4)), Math.round(Y - sa * (L2 + k * 4)), 1, 1); }
    },
    glow(g, r, ox, oy) { if (r.t > 0 && r.t < 0.95) { const [px, py] = E.FX.bloodlance.pos(r); E.lib.glow(g, px - ox, py - oy, 14, "255,40,50", 0.35); } },
  };
  E.FX.bloodtide = {
    // a wall of blood rolling across the court (x2,y2: the way it rolls; R: its length; gap: where the hole is)
    geo(r) { const ax = r.x2, ay = r.y2, d = Math.max(0, r.t - 0.5) * 150; return { cx: r.x + ax * d, cy: r.y + ay * d, nx: -ay, ny: ax }; },
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.5) return; const G = E.FX.bloodtide.geo(r), dx = q.x - G.cx, dy = q.y - G.cy, along = dx * G.nx + dy * G.ny, across = dx * r.x2 + dy * r.y2; if (Math.abs(across) < 10 && Math.abs(along) < r.R / 2 && Math.abs(along - r.gap * r.R) > 26 && q._api.hurt(r.dmg || 2, G.cx, G.cy, "bloodtide")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const G = E.FX.bloodtide.geo(r), rise = Math.min(1, r.t / 0.5);
      for (let s2 = -r.R / 2; s2 < r.R / 2; s2 += 1) {
        if (Math.abs(s2 - r.gap * r.R) < 26) continue;
        const bx = G.cx + G.nx * s2 - ox, by = G.cy + G.ny * s2 - oy, h = rise * (14 + Math.sin(s2 * 0.2 + t * 10) * 3 + Math.sin(s2 * 0.07 - t * 4) * 4);
        for (let yy = 0; yy < h; yy++) { ctx.fillStyle = yy < 2 ? BL[4] : yy < h * 0.4 ? BL[3] : yy < h * 0.8 ? BL[2] : BL[1]; ctx.fillRect(Math.round(bx), Math.round(by - yy), 1, 1); }
        if ((s2 | 0) % 7 === 0) { ctx.fillStyle = BL[5]; ctx.fillRect(Math.round(bx), Math.round(by - h - 1 - ((t * 20 + s2) % 4)), 1, 1); }
        ctx.fillStyle = BL[0]; ctx.fillRect(Math.round(bx - r.x2 * 4), Math.round(by - r.y2 * 4), 1, 1);
      }
    },
    glow(g, r, ox, oy) { const G = E.FX.bloodtide.geo(r); E.lib.glow(g, G.cx - ox, G.cy - oy, 120, "255,30,40", 0.25); },
  };
  E.SHOT_DRAW.bloodbolt = (ctx, s, x, y) => {
    const X = Math.round(x), Y = Math.round(y), a = Math.atan2(s.vy || 0, s.vx || 1), ca = Math.cos(a), sa = Math.sin(a);
    for (let k = 1; k < 5; k++) { ctx.fillStyle = k < 3 ? BL[2] : BL[1]; ctx.fillRect(Math.round(X - ca * k * 2), Math.round(Y - sa * k * 2), 2, 2); }
    ctx.fillStyle = BL[0]; ctx.fillRect(X - 2, Y - 2, 5, 5); ctx.fillStyle = BL[3]; ctx.fillRect(X - 1, Y - 1, 3, 3); ctx.fillStyle = BL[5]; ctx.fillRect(X - 1, Y - 1, 1, 1);
  };
  E.FX.hexring = {
    hit(r, q, t, key) { if (r.harmless) return; r.hits = r.hits || {}; const rad = (r.t / r.dur) * r.R; if (!r.hits[key] && r.t > 0.05 && Math.abs(Math.hypot(q.x - r.x, (q.y - 6 - r.y) / 0.7) - rad) < 8 && q._api.hurt(r.dmg || 1, r.x, r.y, "hex")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const u = r.t / r.dur, rad = u * r.R, n = Math.max(30, (rad * 1.4) | 0), C = V();
      ctx.globalAlpha = 1 - u * u;
      for (let k = 0; k < n; k++) { const a = (k / n) * TAU; ctx.fillStyle = css(k % 6 === 0 ? C[7] : k % 2 ? C[5] : C[4]); ctx.fillRect(Math.round(r.x - ox + Math.cos(a) * rad), Math.round(r.y - oy + Math.sin(a) * rad * 0.7), 2, 1); }
      // glyphs riding the ring
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + u, gx = Math.round(r.x - ox + Math.cos(a) * (rad - 5)), gy = Math.round(r.y - oy + Math.sin(a) * (rad - 5) * 0.7); ctx.fillStyle = css(C[6]); ctx.fillRect(gx - 1, gy - 2, 1, 4); ctx.fillRect(gx - 2, gy - 1, 3, 1); }
      ctx.globalAlpha = 1;
    },
  };
  E.FX.bonespikes = {
    hit: (r, q, t, key) => E.FX.spikes.hit(r, q, t, key),
    draw(ctx, r, ox, oy, t) {
      const dx = r.x2 - r.x, dy = r.y2 - r.y, L2 = Math.hypot(dx, dy) || 1, ux = dx / L2, uy = dy / L2, n = Math.floor(L2 / 11), BO = PAL.R.bone, C = V();
      for (let k = 0; k <= n; k++) {
        const along = k * 11, x = r.x + ux * along - ox, y = r.y + uy * along - oy, born = 0.45 + (along / L2) * 0.5, age = r.t - born;
        if (age < 0) { if (r.t > (along / L2) * 0.45) { ctx.fillStyle = css(Math.sin(t * 30 + k) > 0 ? C[6] : C[4]); ctx.fillRect(Math.round(x - 2 + K.hash2(k, 1, 3) * 4), Math.round(y), 3, 1); } continue; }
        const life = Math.min(1, age / 0.08) * Math.min(1, (r.dur - r.t) / 0.25), h = Math.round((12 + K.hash2(k, 2, 3) * 9) * life);
        if (h <= 0) continue;
        const X = Math.round(x + (K.hash2(k, 4, 3) - 0.5) * 5), Y = Math.round(y), lean = (K.hash2(k, 5, 3) - 0.5) * 0.5;
        // a curved fang of bone: a dark outline, a pale lit side, ridged
        for (let j = 0; j < h; j++) { const w2 = Math.max(0, Math.round(2.6 * (1 - j / h))), cx = X + Math.round(lean * j); ctx.fillStyle = css(PAL.INK); ctx.fillRect(cx - w2 - 1, Y - j, w2 * 2 + 3, 1); ctx.fillStyle = css(j % 4 === 0 ? BO[3] : BO[4]); ctx.fillRect(cx - w2, Y - j, w2 + 1, 1); ctx.fillStyle = css(BO[2]); ctx.fillRect(cx + 1, Y - j, w2, 1); }
        ctx.fillStyle = css(BO[5]); ctx.fillRect(X + Math.round(lean * h), Y - h, 1, 1);
      }
    },
  };
  E.FX.hex = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < r.dur - 0.22 || r.t > r.dur - 0.05) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(r.dmg || 2, r.x, r.y, "hex")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const X = Math.round(r.x - ox), Y = Math.round(r.y - oy), C = V(), u = r.t / (r.dur - 0.22);
      if (u < 1) {
        // the circle drawing itself: a ring, a star of five points inside, sigils round it
        const drawn = Math.min(1, u * 1.6);
        for (let k = 0; k < 48 * drawn; k++) { const a = (k / 48) * TAU; ctx.fillStyle = css(k % 4 ? C[5] : C[7]); ctx.fillRect(Math.round(X + Math.cos(a) * r.R), Math.round(Y + Math.sin(a) * r.R * 0.62), 1, 1); }
        if (u > 0.4) for (let s2 = 0; s2 < 5; s2++) { const a = -Math.PI / 2 + (s2 * 2 * TAU) / 5, b = -Math.PI / 2 + ((s2 + 1) * 2 * TAU) / 5; for (let k = 0; k <= 12; k++) { const v = k / 12, ax = Math.cos(a) * (1 - v) + Math.cos(b) * v, ay = Math.sin(a) * (1 - v) + Math.sin(b) * v; ctx.fillStyle = css(C[4]); ctx.fillRect(Math.round(X + ax * r.R * 0.92), Math.round(Y + ay * r.R * 0.57), 1, 1); } }
        ctx.globalAlpha = 0.12 + u * 0.3; ctx.fillStyle = css(C[4]); ctx.beginPath(); ctx.ellipse(X, Y, r.R, r.R * 0.62, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        return;
      }
      // the burst: a column of violet fire and flying sparks
      const v = (r.t - (r.dur - 0.22)) / 0.22;
      ctx.globalAlpha = 1 - v; ctx.fillStyle = css(C[5]); ctx.fillRect(X - Math.round(r.R * 0.6), Y - 44, Math.round(r.R * 1.2), 46); ctx.fillStyle = css(C[7]); ctx.fillRect(X - Math.round(r.R * 0.25), Y - 50, Math.round(r.R * 0.5), 52); ctx.globalAlpha = 1;
      for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; ctx.fillStyle = css(C[6]); ctx.fillRect(Math.round(X + Math.cos(a) * r.R * (0.6 + v)), Math.round(Y + Math.sin(a) * r.R * 0.6 * (0.6 + v) - v * 10), 2, 2); }
    },
  };
  E.FX.cursebeam = {
    angle(r) { const a0 = Math.atan2(r.y2 - r.y, r.x2 - r.x); return a0 + Math.max(0, r.t - 0.8) * 0.85; },
    hit(r, q, t, key) {
      r.hitT = r.hitT || {}; if (r.t < 0.8 || r.t > r.dur - 0.2 || t - (r.hitT[key] ?? -9) < 0.6) return;
      const a0 = E.FX.cursebeam.angle(r), px = q.x - r.x, py = (q.y - 6 - r.y) / 0.75, d = Math.hypot(px, py); if (d < 22 || d > r.R) return;
      for (let k = 0; k < 3; k++) { const a = a0 + (k * TAU) / 3; if (Math.abs(-Math.sin(a) * px + Math.cos(a) * py) < 9 && Math.cos(a) * px + Math.sin(a) * py > 0) { if (q._api.hurt(r.dmg || 2, r.x, r.y, "curse")) r.hitT[key] = t; break; } }
    },
    draw(ctx, r, ox, oy, t) {
      const a0 = E.FX.cursebeam.angle(r), C = V(), warm = r.t < 0.8, fade = Math.min(1, (r.dur - r.t) / 0.3);
      // the sigil on the floor under him
      const X = r.x - ox, Y = r.y - oy;
      for (let k = 0; k < 64; k++) { const a = (k / 64) * TAU + t * 0.4; ctx.fillStyle = css(k % 8 === 0 ? C[7] : C[4]); ctx.fillRect(Math.round(X + Math.cos(a) * 60), Math.round(Y + Math.sin(a) * 60 * 0.62), 1, 1); ctx.fillRect(Math.round(X + Math.cos(-a) * 40), Math.round(Y + Math.sin(-a) * 40 * 0.62), 1, 1); }
      for (let k = 0; k < 3; k++) {
        const a = a0 + (k * TAU) / 3, ca = Math.cos(a), sa = Math.sin(a) * 0.75;
        ctx.globalAlpha = (warm ? 0.35 + 0.3 * Math.sin(t * 30) : 0.95) * fade;
        for (let s2 = 22; s2 < r.R; s2 += 1) {
          const x = Math.round(X + ca * s2), y = Math.round(Y - 4 + sa * s2);
          if (warm) { if (s2 % 3 === 0) { ctx.fillStyle = css(C[5]); ctx.fillRect(x, y, 1, 1); } continue; }
          ctx.fillStyle = css(C[3]); ctx.fillRect(x - 1, y - 3, 3, 6); ctx.fillStyle = css(C[5]); ctx.fillRect(x, y - 2, 1, 4); ctx.fillStyle = css(C[7]); ctx.fillRect(x, y - 1, 1, 1);
        }
      }
      ctx.globalAlpha = 1;
    },
  };
  // soul-fire: little violet skulls flaring, spiralling outward from him
  E.SHOT_TICK.soul = (s, L, dt) => { if (s.cx === undefined) return false; s.ang += s.w * dt; s.rad += s.vr * dt; const nx = s.cx + Math.cos(s.ang) * s.rad, ny = s.cy + Math.sin(s.ang) * s.rad * 0.8; s.vx = (nx - s.x) / Math.max(dt, 1e-3); s.vy = (ny - s.y) / Math.max(dt, 1e-3); s.x = nx - s.vx * dt; s.y = ny - s.vy * dt; return false; };
  E.SHOT_DRAW.soul = (ctx, s, x, y, t) => {
    const C = V(), X = Math.round(x), Y = Math.round(y), a = Math.atan2(s.vy || 0, s.vx || 1);
    for (let k = 1; k < 5; k++) { ctx.globalAlpha = 0.5 - k * 0.1; ctx.fillStyle = css(C[5]); ctx.fillRect(Math.round(X - Math.cos(a) * k * 2.5), Math.round(Y - Math.sin(a) * k * 2.5), 2, 2); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = css(PAL.INK); ctx.fillRect(X - 3, Y - 3, 7, 7); ctx.fillStyle = css(C[6]); ctx.fillRect(X - 2, Y - 2, 5, 4); ctx.fillStyle = css(C[7]); ctx.fillRect(X - 2, Y - 2, 2, 2); ctx.fillStyle = css(C[1]); ctx.fillRect(X - 1, Y - 1, 1, 1); ctx.fillRect(X + 1, Y - 1, 1, 1); ctx.fillRect(X, Y + 2, 1, 1);
    if (Math.sin(t * 30 + s.ang * 5) > 0.6) { ctx.fillStyle = css(C[7]); ctx.fillRect(X, Y - 4, 1, 1); }
  };

  // ---- how he is drawn
  const W = 150, H = 140, FX = 75, FY = 130;
  const KEYS = ["stH", "stA", "rH", "lean", "crouch", "flare", "glow"];
  function pose(e, t, dt, G) {
    const st = e.state, u = e.st || 0, sw = Math.sin(G.ph) * G.mv, a = 1;
    const T = { stH: [9 + sw * 2, -20], stA: -1.45 + sw * 0.08, rH: [-7 - sw * 3, -19], lean: 0.05, crouch: 0, flare: 0.2 + G.mv * 0.5, glow: 0.3, k: 12 };
    if (!G.mv) { const br = Math.sin(t * 1.6 + (e.seed || 0)); T.stH = [10, -21 + br]; T.rH = [-5, -26 + br]; T.lean = 0.08; }
    if (st === "c0") { T.stH = [-6, -30]; T.rH = [-10, -26]; T.stA = -2.7; T.lean = -0.1; T.crouch = 2; T.glow = 0.7; T.k = 16; }
    else if (st === "s1") { const w = Math.min(1, u / 0.12); T.stH = [-4 + 22 * w, -28 + 8 * w]; T.rH = [-8 + 14 * w, -22]; T.stA = -2.7 + 3.0 * w; T.lean = 0.18 * w; T.crouch = 2; T.flare = 1; T.glow = 1; T.k = 40; }
    else if (st === "s2") { const w = Math.min(1, u / 0.12); T.stH = [18 - 20 * w, -20 - 6 * w]; T.rH = [6 - 10 * w, -22]; T.stA = 0.3 - 3.1 * w; T.lean = 0.12; T.crouch = 2; T.flare = 1; T.glow = 1; T.k = 40; }
    else if (st === "s3") { const w = Math.min(1, u / 0.1); T.stH = [4 + 20 * w, -22]; T.rH = [-2 + 16 * w, -22]; T.stA = 0; T.lean = 0.3 * w; T.crouch = 3; T.flare = 1; T.glow = 1; T.k = 46; }
    else if (st === "c4" || st === "strikeWind") { const w = Math.min(1, u / 0.25); T.stH = [2, -34 - 12 * w]; T.rH = [-2, -36 - 10 * w]; T.stA = -1.6 - 1.2 * w; T.lean = -0.15 * w; T.flare = 0.8; T.glow = 1; T.k = 18; }
    else if (st === "slam") { T.stH = [18, -12]; T.rH = [12, -14]; T.stA = 0.9; T.lean = 0.35; T.crouch = 6; T.flare = 1; T.glow = 1; T.k = 40; }
    else if (st === "windSpikes") { const w = Math.min(1, u / 0.5); T.stH = [8, -34 - 6 * w]; T.rH = [2, -38]; T.stA = -1.57; T.lean = -0.1; T.glow = w; T.k = 14; }
    else if (st === "plant") { T.stH = [10, -16]; T.rH = [6, -18]; T.stA = -1.45; T.crouch = 5; T.lean = 0.2; T.glow = 1; T.flare = 0.9; T.k = 40; }
    else if (st === "twirl" || st === "release") { T.stH = [6, -34]; T.rH = [-10, -28]; T.stA = e.spin || 0; T.glow = 1; T.flare = 0.6; T.k = 30; }
    else if (st === "windHex" || st === "summon" || st === "split") { const sh = Math.sin(t * 14) * 1.5; T.stH = [6, -44 + sh]; T.rH = [-8, -42 - sh]; T.stA = -1.57; T.lean = -0.18; T.glow = 1; T.flare = 0.7; T.k = 14; }
    else if (st === "prayer") { T.stH = [12, -40]; T.rH = [-12, -40]; T.stA = -1.57; T.lean = -0.25; T.glow = 1; T.flare = 1; T.k = 10; }
    else if (st === "spent") { T.stH = [12, -8]; T.rH = [-6, -10]; T.stA = -0.6; T.lean = 0.5; T.crouch = 9; T.glow = 0.1; T.flare = 0; T.k = 6; }
    const P = e._sp || (e._sp = F.clone(T, KEYS));
    const k = 1 - Math.exp(-T.k * dt);
    if (st === "twirl" || st === "release") P.stA = T.stA; else P.stA += angDiff(T.stA, P.stA) * k;
    F.ease(P, T, k, KEYS.filter((q) => q !== "stA"));
    void a; return P;
  }
  function paint(e, B, t, P, G) {
    const SK = F.ramp("skin"), OB = F.ramp("obsidian"), BO = F.ramp("bone"), KO = F.ramp("koa"), KP = F.ramp("kapa"), VI = F.ramp("bio_violet");
    const feet = F.feet(G, 1, 15, 4, 3), bob = -Math.abs(Math.sin(G.ph)) * 1.2 * G.mv, hipY = -21 + bob + P.crouch;
    const X = (lx, ly) => FX + lx + (ly < hipY ? P.lean * (hipY - ly) : 0), Y = (ly) => FY + ly;
    const shY = hipY - 17, headY = hipY - 29;
    const sN = [X(4, shY), Y(shY)], sF = [X(-4, shY - 1), Y(shY - 1)];
    const stH = [X(P.stH[0], P.stH[1] - 3), Y(P.stH[1] - 3)], rH = [X(P.rH[0], P.rH[1] - 3), Y(P.rH[1] - 3)];
    // the cloak of black feathers: hung from the shoulders, falling past the knees, flaring back when he
    // moves or strikes; row on row of feathers, a sheen of violet, a ragged hem that never sits still
    const fl = P.flare, hemY = hipY + 14, back = -10 - fl * 14;
    const hem = []; for (let k = 0; k <= 8; k++) { const u = k / 8; hem.push([X(3 + (back - 3) * u, hemY) + Math.sin(t * 5 + k * 1.3) * (1 + fl * 2) * u, Y(hemY - u * fl * 8) + ((k & 1) ? 3 : 0)]); }
    F.poly(B, [[X(5, shY - 1), Y(shY - 1)], [X(-5, shY - 2), Y(shY - 2)], [X(-7 - fl * 4, shY + 6), Y(shY + 6)], ...hem.slice().reverse()], (x, y) => {
      const row = Math.floor((y - Y(shY)) / 3), col = Math.floor((x + row * 2) / 3);
      if ((x + y * 2) % 13 === 0) return VI[3];
      return (row + col) % 2 ? OB[1] : (y % 3 === 0 ? OB[0] : OB[2]);
    }, F.INK);
    const staff = () => {
      // twisted kauila: dark wood in a spiral, a carved head at the top in a cage of ribs, violet fire inside
      const ca = Math.cos(P.stA), sa = Math.sin(P.stA), b0 = [stH[0] - ca * 18, stH[1] - sa * 18], b1 = [stH[0] + ca * 26, stH[1] + sa * 26];
      F.cap(B, b0[0], b0[1], b1[0], b1[1], 1.6, 1.6, KO, 1);
      for (let s = -17; s <= 25; s++) if (((s + 40) % 4) === 0) F.put(B, stH[0] + ca * s - sa * 0.8, stH[1] + sa * s + ca * 0.8, KO[3]);
      const hx = stH[0] + ca * 32, hy = stH[1] + sa * 32;
      // the cage of ribs, bowed out round the head
      for (let k = -2; k <= 2; k++) { const off = k * 2.4; for (let r = 0; r <= 12; r++) { const v = r / 12, bow = Math.sin(v * Math.PI) * (3 + Math.abs(k) * 0.6) * Math.sign(k || 1); F.put(B, hx - ca * 6 + ca * r - sa * (off + (k ? bow : 0)), hy - sa * 6 + sa * r + ca * (off + (k ? bow : 0)), r === 12 ? BO[5] : BO[4]); } }
      // the fire inside, and the carved head in it
      const fire = P.glow;
      for (let k = 0; k < 14 + fire * 14; k++) { const ph = (t * 3 + k * 0.37) % 1, fx = hx + Math.sin(t * 13 + k * 2.1) * 3 * (1 - ph), fy = hy - ph * (6 + fire * 6) + Math.cos(t * 9 + k) ; F.put(B, fx, fy, ph < 0.3 ? VI[7] : ph < 0.65 ? VI[6] : VI[5]); }
      F.ell(B, hx, hy + 1, 3.4, 3.8, KO, 3, { rot: P.stA + Math.PI / 2 });
      F.put(B, hx - 1, hy, VI[7]); F.put(B, hx + 1, hy, VI[7]); F.put(B, hx, hy + 2, OB[0]);
      // charms hanging under the cage
      for (let k = 0; k < 3; k++) { const cx = stH[0] + ca * (22 + k * 2), cy = stH[1] + sa * (22 + k * 2); for (let j = 1; j < 5; j++) F.put(B, cx + Math.sin(t * 2 + k) * j * 0.2, cy + j, KO[1]); F.put(B, cx, cy + 5, k === 1 ? BO[5] : KP[3]); }
    };
    const staffBack = Math.cos(P.stA) < -0.35;
    if (staffBack) staff();
    // the far arm
    { const [ex, ey] = F.ik(sF[0], sF[1], rH[0], rH[1], 9, 9, 1); F.limb(B, [sF, [ex, ey], rH], [2.2, 1.9, 1.6], SK, 0); F.ell(B, rH[0], rH[1], 2.2, 2.2, SK, 1); for (let k = -1; k <= 1; k++) F.put(B, ex + k, ey + 3, BO[4]); }
    // legs, long and thin, painted with bone, shells at the ankles
    for (const i of [1, 0]) {
      const ft = feet[i], hx = X(i === 0 ? 3 : -3, hipY), hy = Y(hipY), ax = FX + ft.x, ay = FY + ft.y - ft.lift - 1;
      const [kx, ky] = F.ik(hx, hy, ax, ay, 11, 11, -1);
      F.limb(B, [[hx, hy], [kx, ky], [ax, ay]], [2.6, 2.0, 1.6], SK, i ? 0 : 1);
      F.line(B, kx + 1, ky + 1, ax + 0.5, ay - 2, BO[4]); F.put(B, kx, ky, BO[5]);
      F.put(B, ax - 1, ay - 1, KP[3]); F.put(B, ax + 1, ay - 1, KP[3]);
      F.ell(B, ax + 1.5, ay + 1, 2.6, 1.3, SK, i ? 0 : 1, { hi: 1 });
    }
    // the malo of black kapa with a red border, cords of teeth hanging from it
    F.poly(B, [[X(-5, hipY), Y(hipY - 1)], [X(5, hipY), Y(hipY - 1)], [X(4, hipY), Y(hipY + 8)], [X(-4, hipY), Y(hipY + 8)]], (x, y) => (y > Y(hipY + 6) ? KP[1] : OB[1]), F.INK);
    for (let k = -4; k <= 4; k += 2) { const lx = X(k, hipY); for (let j = 0; j < 4; j++) F.put(B, lx + Math.sin(t * 3 + k) * 0.4, Y(hipY + 1 + j), j === 3 ? BO[5] : KO[1]); }
    // the body: lean and long, its ribs and breastbone painted white
    F.cap(B, X(0, shY + 3), Y(shY + 3), X(0, hipY - 2), Y(hipY - 2), 6, 4.6, SK, 1);
    for (let k = 0; k < 4; k++) { const ry = shY + 4 + k * 2.6; for (let x = -4; x <= 4; x++) { if (Math.abs(x) < 1) continue; F.put(B, X(x, ry), Y(ry + Math.abs(x) * 0.3), BO[k === 0 ? 5 : 4]); } }
    F.line(B, X(0, shY + 3), Y(shY + 3), X(0, shY + 13), Y(shY + 13), BO[5]);
    for (let k = -3; k <= 3; k++) F.put(B, X(k, shY + 1), Y(shY + 1 + Math.abs(k) * 0.4), k % 2 ? BO[5] : BO[3]);         // a necklace of tusks
    // the head: long black hair with bones knotted in it, a face painted as a skull
    const hx = X(1.5, headY), hy = Y(headY);
    for (let k = 0; k < 6; k++) { const len = 12 + k * 2; for (let j = 0; j < len; j++) { const px = hx - 3 - k * 0.6 - j * (0.25 + fl * 0.35), py = hy - 3 + j; F.put(B, px, py, j % 6 === 4 && k % 2 ? BO[5] : OB[k % 2 ? 1 : 2]); F.put(B, px - 1, py, F.INK); } }
    F.ell(B, hx, hy, 6, 6.6, SK, 1);
    F.ell(B, hx + 0.8, hy - 0.5, 4.8, 3.8, BO, 4, { ink: false });
    F.rect(B, hx + 2, hy + 3, 4, 2, BO[3]);
    const gl = P.glow > 0.5 && Math.sin(t * 20) > -0.5;
    F.rect(B, hx + 1, hy - 1, 2, 3, OB[0]); F.rect(B, hx + 4, hy - 1, 2, 3, OB[0]);
    F.put(B, hx + 1, hy, gl ? VI[7] : VI[5]); F.put(B, hx + 4, hy, gl ? VI[7] : VI[5]);
    F.put(B, hx + 3, hy + 2, OB[1]);
    for (let k = 0; k < 5; k++) F.put(B, hx + 1 + k, hy + 4, k % 2 ? BO[5] : OB[0]);
    // the crest: black feathers fanned up and back behind the skull
    for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 - 0.55 - k * 0.2 - fl * 0.25 + Math.sin(t * 3 + k) * 0.03, len = 11 + (k % 2) * 4; F.line(B, hx - 3, hy - 7, hx - 3 + Math.cos(a) * len, hy - 7 + Math.sin(a) * len, F.INK, 3); F.line(B, hx - 3, hy - 7, hx - 3 + Math.cos(a) * len, hy - 7 + Math.sin(a) * len, k === 2 || k === 4 ? VI[3] : OB[2], 1); }
    // the boar's skull worn over his brow: its long snout out over his face, empty sockets, the tusks
    F.cap(B, hx - 4, hy - 8, hx + 10, hy - 6, 4.2, 2.6, BO, 3);
    for (let k = 0; k < 12; k++) { F.put(B, hx - 2 + k, hy - 5 - k * 0.12, BO[1]); if (k % 2 === 0 && k > 3) F.put(B, hx - 2 + k, hy - 4 - k * 0.12, BO[5]); }          // the jaw line and its teeth
    for (let k = 0; k < 9; k++) F.put(B, hx + k, hy - 10 + k * 0.15, BO[5]);                                                     // the lit ridge of the snout
    F.rect(B, hx - 1, hy - 9, 3, 2, OB[0]); F.put(B, hx, hy - 9, VI[4]);
    F.put(B, hx + 9, hy - 7, OB[0]); F.put(B, hx + 10, hy - 6, OB[1]);
    for (let j = 0; j < 8; j++) { const tx = hx + 7 + Math.round(Math.sin(j * 0.4) * 2.5), ty = hy - 3 - j; F.put(B, tx + 2, ty, F.INK); F.put(B, tx - 1, ty, F.INK); F.put(B, tx, ty, BO[5]); F.put(B, tx + 1, ty, BO[3]); }
    F.put(B, hx + 9, hy - 11, F.INK); F.put(B, hx + 10, hy - 11, F.INK);
    // the near arm and the staff
    { const [ex, ey] = F.ik(sN[0], sN[1], stH[0], stH[1], 9, 9, 1); F.limb(B, [sN, [ex, ey], stH], [2.3, 2, 1.8], SK, 1); for (let k = -1; k <= 1; k++) F.put(B, ex + k, ey + 3, BO[4]); }
    if (!staffBack) staff();
    F.ell(B, stH[0], stH[1], 2.3, 2.3, SK, 1);
  }
  const drawSorcerer = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 0;
    if (e.state === "gone") { if (g) L0.glow(g, x, y - 20, 24, "170,120,230", 0.3); return; }
    const B = e._fb || (e._fb = F.buf(W, H)), dt = F.dtOf(e, t), G = F.gait(e, dt, 13), P = pose(e, t, dt, G);
    F.shadow(ctx, x, y, 10 - z * 0.1, 3, 0.34);
    const fade = e.state === "vanish" ? Math.max(0, 1 - e.st / 0.25) : 1;
    if (e.shade) ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 9 + e.seed);
    if (fade < 1) ctx.globalAlpha *= fade;
    F.figure(e, ctx, x, y - z, B, FX, FY, e.face || 1, fl, (B2) => paint(e, B2, t, P, G));
    ctx.globalAlpha = 1;
    if (g && P.glow > 0.4) L0.glow(g, x + (e.face || 1) * 10, y - z - 56, 24, "190,140,255", 0.35 * P.glow);
    // the swing's smear
    if ((e.state === "s1" || e.state === "s2") && e.st < 0.14) { const f = e.face || 1, a0 = e.state === "s1" ? -2.4 : 0.4, a1 = e.state === "s1" ? 0.5 : -2.5, u = Math.min(1, e.st / 0.12); for (let k = 0; k < 16; k++) { const a = a0 + (a1 - a0) * u * (k / 15), r = 34; ctx.fillStyle = k > 11 ? "#f6e2ff" : "rgba(166,116,230,0.6)"; ctx.fillRect(Math.round(x + f * Math.cos(a) * r), Math.round(y - z - 22 + Math.sin(a) * r * 0.75), 2, 2); } }
    if (e.state === "c0" || e.state === "c4" || e.state === "strikeWind" || e.state === "windSpikes" || e.state === "twirl" || e.state === "windHex" || e.state === "summon") telegraph(ctx, x, y - z - 92, t);
    if (e.state === "strikeWind") { ctx.strokeStyle = "rgba(214,170,246,0.9)"; ctx.beginPath(); ctx.ellipse(Math.round(x) + 0.5, Math.round(y) + 0.5, 28 - e.st * 30, 10 - e.st * 10, 0, 0, TAU); ctx.stroke(); }
    if (e.state === "spent") for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; ctx.fillStyle = "#f6e2ff"; ctx.fillRect(Math.round(x + Math.cos(a) * 10), Math.round(y - 30 + Math.sin(a) * 3), 2, 2); }
  };
  E.DRAW.anaana = drawSorcerer;
  E.DRAW.anaanashade = drawSorcerer;
  const NET = { ser: (q, o) => { o.z = r1(q.z); o.sp = r2(q.spin); o.ut = q.untouchable ? 1 : 0; o.sh = q.shade ? 1 : 0; }, app: (e, o) => { e.nz = o.z; e.spin = o.sp; e.untouchable = !!o.ut; e.shade = o.sh; }, tick: (e, dt) => { if (e.nz !== undefined) e.z = (e.z || 0) + (e.nz - (e.z || 0)) * Math.min(1, dt * 14); } };
  E.NET.anaana = NET; E.NET.anaanashade = NET;
})();
