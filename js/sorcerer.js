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
  // smoke and black feathers bursting off him (gone, and back)
  // gone, and back: a burst of black feathers off his crown and cloak, and thin dark smoke curling up and thinning
  // (small puffs that rise and spread, never big flat blobs)
  const smoke = (x, y, n) => { if (!window.VFX) return; VFX.billow(x, y - 16, Math.ceil(n * 0.8), "shade", { r: 16, sp: 40, rise: 34, size: 1.5, grow: 3.5, life: 0.8, a: 0.7 }); VFX.billow(x, y - 44, Math.ceil(n / 3), "smoke", { r: 8, sp: 18, rise: 44, size: 1, grow: 2.2, life: 1, a: 0.55 }); if (E.WD_FEATHERS) E.WD_FEATHERS(x, y, Math.ceil(n * 0.9)); };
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

  // ---- his sorcery on the floor. Every effect is built in layers (docs/CREATURE_PROCESS.md, step 7): what the
  // ground does first (the warning), the thing itself, its motion, what it throws off, its light, what it leaves.
  const VX = window.VFX, BL = VX.BLOOD, HX = VX.HEX, SO = VX.SOUL, BN = VX.BONE;
  // a skull off his staff: it flies out, turns, and hunts the nearest hero, violet fire streaming off it
  E.SHOT_TICK.skull = (s, L, dt) => {
    s.spin += dt * 6; if (s.delay > 0) { s.delay -= dt; s.vx *= 0.9; s.vy *= 0.9; return false; }
    const Q = (E.alive || []).reduce((b, q) => (!b || Math.hypot(q.x - s.x, q.y - s.y) < Math.hypot(b.x - s.x, b.y - s.y) ? q : b), null);
    if (Q && s.t > 0.35) { const a = Math.atan2(Q.y - 10 - s.y, Q.x - s.x), cur = Math.atan2(s.vy, s.vx), sp = Math.min(150, Math.hypot(s.vx, s.vy) + dt * 60), na = cur + angDiff(a, cur) * Math.min(1, dt * 2.2); s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp; }
    return false;
  };
  // the fire streaming back off a flying thing: a tapered ribbon of tongues along where it has been
  function trailFire(ctx, X, Y, vx, vy, R, t, seed, len, w) {
    const sp = Math.hypot(vx, vy) || 1, ux = -vx / sp, uy = -vy / sp, nx = -uy, ny = ux;
    for (let k = len; k >= 1; k--) {
      const f = k / len, wob = Math.sin(t * 22 - k * 0.9 + seed) * f * 2.2, cx = X + ux * k * 1.6 + nx * wob, cy = Y + uy * k * 1.6 + ny * wob - f * 2, hw = w * (1 - f * 0.85);
      for (let o = -Math.ceil(hw); o <= Math.ceil(hw); o++) { const g = Math.abs(o) / Math.max(0.6, hw); if (g > 1) continue; ctx.fillStyle = R[g > 0.65 ? (f > 0.6 ? 1 : 2) : f < 0.3 ? 4 : 3]; ctx.fillRect(Math.round(cx + nx * o), Math.round(cy + ny * o), 1, 1); }
    }
  }
  const SKULL = [".####.", "######", "##..##", "#o##o#", "######", ".#..#.", ".####."];
  function skullAt(ctx, X, Y, R, eye, scale) {
    for (let r = 0; r < 7; r++) for (let q = 0; q < 6; q++) {
      const ch = SKULL[r][q]; if (ch === ".") continue;
      const c = ch === "o" ? eye : r === 2 && (q === 2 || q === 3) ? BN[2] : r < 2 && q < 3 ? BN[5] : q > 3 || r > 4 ? BN[2] : BN[4];
      ctx.fillStyle = c; ctx.fillRect(X - 3 + q, Y - 3 + r, 1, 1);
    }
    ctx.fillStyle = BN[0]; ctx.fillRect(X - 4, Y - 2, 1, 4); ctx.fillRect(X + 3, Y - 2, 1, 4); ctx.fillRect(X - 3, Y + 4, 6, 1);
    void scale; void R;
  }
  E.SHOT_DRAW.skull = (ctx, s, x, y, t) => {
    const X = Math.round(x), Y = Math.round(y);
    trailFire(ctx, X, Y, s.vx || 0.01, s.vy || 0.01, HX, t, s.x * 0.1, 12, 3.4);
    skullAt(ctx, X, Y, HX, Math.sin(t * 20 + s.spin) > 0 ? HX[5] : HX[4]);
    if (Math.random() < 0.3) Combat.addPart({ x: x + rnd(-2, 2), y: y + rnd(-2, 2), vx: rnd(-10, 10), vy: rnd(-24, -8), g: -10, life: 0.4, col: HX[4], size: 1, kind: "ember", glow: true });
  };
  // ---- BLOOD RAIN. Warning: a stain spreading on the ground where it will fall, darker as the drop nears, its
  // shadow tightening; the drop comes down out of the dark, stretched by its speed. Then the splash crown, the
  // spray, a pool that spreads and soaks away.
  E.FX.bloodrain = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.55 || r.t > 0.68) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(r.dmg || 1, r.x, r.y, "bloodrain")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      if (r.t < 0) return;
      const X = r.x - ox, Y = r.y - oy, sd = (r.x * 7 + r.y) % 6;
      if (r.t < 0.6) {
        const u = r.t / 0.6, R = r.R * (1.4 - u * 0.5);
        // the shadow of the drop: a soft dark disc that tightens and darkens, its far rim catching the red light
        ctx.fillStyle = `rgba(40,0,8,${0.18 + u * 0.3})`; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), R, R * 0.55, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(20,0,4,${0.2 + u * 0.4})`; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), R * 0.45, R * 0.25, 0, 0, TAU); ctx.fill();
        for (let k = 0; k < 10; k++) { const a = Math.PI + 0.3 + (k / 10) * 1.9; ctx.fillStyle = k % 3 ? BL[3] : BL[4]; ctx.fillRect(Math.round(X + Math.cos(a) * R), Math.round(Y + Math.sin(a) * R * 0.55), 1, 1); }
        const h = (1 - u) * (1 - u) * 140; VX.drop(ctx, X, Y - h - 2, 0, 420, BL); VX.drop(ctx, X, Y - h - 5, 0, 420, BL);
        return;
      }
      const v = (r.t - 0.6) / (r.dur - 0.6);
      if (!r.spl) { r.spl = 1; VX.spray(r.x, r.y - 1, 6, BL, { sp: 70, g: 300, life: 0.45 }); }
      VX.pool(ctx, X, Y, 7, v * 0.9, BL, sd);
      if (v < 0.55) VX.crown(ctx, X, Y, r.R * 0.75, v / 0.55, BL, sd);
    },
    glow(g, r, ox, oy) { if (r.t > 0.5 && r.t < 0.8) E.lib.glow(g, r.x - ox, r.y - oy, 18, "255,40,50", 0.35); },
  };
  // ---- CRIMSON LANCES. Warning: blood gathers out of the air into a spear (drops drawn in on spirals), and a
  // smear of red runs along the ground toward where it will strike. Then it flies (a streak behind it) and
  // bursts where it lands (a crown, a pool).
  E.FX.bloodlance = {
    pos(r) { const u = Math.max(0, Math.min(1, (r.t - 0.7) / 0.22)); return [r.x + (r.x2 - r.x) * u * u, r.y + (r.y2 - r.y) * u * u, u]; },
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.72 || r.t > 0.95) return; const [px, py] = E.FX.bloodlance.pos(r); if (Math.hypot(q.x - px, q.y - 6 - py) < 11 && q._api.hurt(r.dmg || 2, px, py, "bloodlance")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      if (r.t < 0) return;
      const [px, py, u] = E.FX.bloodlance.pos(r), a = Math.atan2(r.y2 - r.y, r.x2 - r.x), ca = Math.cos(a), sa = Math.sin(a), X = px - ox, Y = py - oy, form = Math.min(1, r.t / 0.4), sd = (r.x * 3 + r.y) % 7;
      if (r.t > 0.95) { const v = Math.min(1, (r.t - 0.95) / 0.5); if (!r.spl) { r.spl = 1; VX.spray(r.x2, r.y2 + 6, 7, BL, { sp: 80, a: a + Math.PI, spread: 2, life: 0.5 }); } VX.pool(ctx, r.x2 - ox, r.y2 - oy + 6, 6, v, BL, sd); if (v < 0.6) VX.crown(ctx, r.x2 - ox, r.y2 - oy + 6, 9, v / 0.6, BL, sd); return; }
      // the line it will take, stained on the ground and darkening
      if (r.t < 0.72) { const Lg = Math.hypot(r.x2 - r.x, r.y2 - r.y); for (let s2 = 10; s2 < Lg; s2 += 2) { if (PAL.bayer(s2, (r.x | 0)) + 0.5 > form * 0.8 * (1 - s2 / Lg * 0.5)) continue; ctx.fillStyle = s2 % 6 ? BL[1] : BL[2]; ctx.fillRect(Math.round(r.x - ox + ca * s2), Math.round(r.y - oy + sa * s2 + 6), 1, 1); } }
      // the blood gathering into it
      if (form < 1) for (let k = 0; k < 8; k++) { const sp = 1 - form, aa = k * 0.785 + form * 4, rr = 16 * sp; VX.drop(ctx, X + Math.cos(aa) * rr, Y + Math.sin(aa) * rr * 0.7, -Math.cos(aa) * 60, -Math.sin(aa) * 60, BL); }
      // the spear: a dark sheath, a crimson body, a wet highlight along its upper edge, a bright point
      const L2 = 18 * form, quiver = u === 0 ? Math.sin(t * 40 + r.x) * 0.7 : 0;
      if (u > 0) for (let k = 1; k <= 3; k++) { ctx.globalAlpha = 0.45 - k * 0.12; for (let s2 = -L2; s2 <= 0; s2 += 2) { ctx.fillStyle = BL[2]; ctx.fillRect(Math.round(X - ca * (s2 + k * 7)), Math.round(Y - sa * (s2 + k * 7)), 1, 1); } } ctx.globalAlpha = 1;
      for (let s2 = -L2; s2 <= 5; s2++) {
        const w = s2 > 0 ? (5 - s2) * 0.38 : 1.7 * Math.pow(1 + s2 / Math.max(1, L2), 0.6) + 0.3, bx = X + ca * s2 - sa * quiver, by = Y + sa * s2 + ca * quiver, cw = Math.ceil(w);
        for (let o2 = -cw - 1; o2 <= cw + 1; o2++) { const g2 = Math.abs(o2); let c = g2 > w ? BL[0] : o2 === -cw + 1 || (cw <= 1 && o2 === 0) ? (s2 > -5 ? BL[5] : BL[4]) : o2 < 0 ? BL[3] : BL[2]; if (g2 > w + 1) continue; ctx.fillStyle = c; ctx.fillRect(Math.round(bx - sa * o2), Math.round(by + ca * o2), 1, 1); }
      }
      // drops falling off it while it hangs
      if (u === 0 && r.t > 0.4) { const ph = (t * 2 + r.x * 0.1) % 1; VX.drop(ctx, X - ca * L2 * 0.5, Y + ph * 10, 0, 140, BL); }
    },
    glow(g, r, ox, oy) { if (r.t > 0 && r.t < 0.95) { const [px, py] = E.FX.bloodlance.pos(r); E.lib.glow(g, px - ox, py - oy, 12, "255,40,50", 0.3); } },
  };
  // ---- BLOOD TIDE. A wave of blood rolling across the court: the ground darkens ahead of it, its face is
  // shaded (dark at the foot, crimson, a wet lit lip), a crest of pale foam curls and throws spray forward, it
  // leaves a sheen behind that soaks away. One gap in it, its edges curling.
  E.FX.bloodtide = {
    geo(r) { const ax = r.x2, ay = r.y2, d = Math.max(0, r.t - 0.5) * 150; return { cx: r.x + ax * d, cy: r.y + ay * d, nx: -ay, ny: ax }; },
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.5) return; const G = E.FX.bloodtide.geo(r), dx = q.x - G.cx, dy = q.y - G.cy, along = dx * G.nx + dy * G.ny, across = dx * r.x2 + dy * r.y2; if (Math.abs(across) < 10 && Math.abs(along) < r.R / 2 && Math.abs(along - r.gap * r.R) > 26 && q._api.hurt(r.dmg || 2, G.cx, G.cy, "bloodtide")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const G = E.FX.bloodtide.geo(r), rise = Math.min(1, r.t / 0.5), fall = Math.min(1, (r.dur - r.t) / 0.4), gap = r.gap * r.R;
      const dirx = r.x2, diry = r.y2;
      for (let s2 = -r.R / 2; s2 < r.R / 2; s2 += 1) {
        const dg = Math.abs(s2 - gap); if (dg < 26) continue;
        const edge = Math.min(1, (dg - 26) / 14), bx = G.cx + G.nx * s2 - ox, by = G.cy + G.ny * s2 - oy;
        const H0 = rise * fall * edge * (11 + Math.sin(s2 * 0.18 + t * 9) * 2 + Math.sin(s2 * 0.07 - t * 4) * 2.5);
        // the sheen it leaves behind, soaking away
        for (let k = 14; k < 34; k += 3) { if (((s2 | 0) + k) % 4) continue; ctx.globalAlpha = 0.7 * (1 - (k - 14) / 20) * rise; ctx.fillStyle = BL[1]; ctx.fillRect(Math.round(bx - dirx * k), Math.round(by - diry * k), 1, 1); } ctx.globalAlpha = 1;
        // its body from the back slope to the front face: columns drawn back to front, each lit by where it is
        for (let a = -13; a <= 0; a++) {
          const f = (a + 13) / 13, h = Math.max(1, H0 * (0.25 + 0.75 * Math.pow(f, 1.6))), X = Math.round(bx + dirx * a), Yb = Math.round(by + diry * a * 0.75);
          ctx.fillStyle = a === 0 ? BL[1] : f > 0.8 ? BL[2] : BL[2]; ctx.fillRect(X, Math.round(Yb - h), 1, Math.round(h));
          ctx.fillStyle = f > 0.85 ? BL[4] : f > 0.5 ? BL[3] : BL[2]; ctx.fillRect(X, Math.round(Yb - h), 1, 1);
          if (a === 0) { ctx.fillStyle = BL[0]; ctx.fillRect(X, Yb - 2, 1, 2); }
        }
        // the curling crest of foam, and spray thrown forward
        const cx = Math.round(bx + dirx), cy = Math.round(by + diry * 0.75 - H0), cr = ((s2 | 0) + ((t * 14) | 0)) % 5;
        ctx.fillStyle = cr < 2 ? BL[5] : BL[4]; ctx.fillRect(cx, cy - (cr === 0 ? 1 : 0), 1, 1);
        if (((s2 | 0) % 9) === 0) { const ph = (t * 1.8 + s2 * 0.37) % 1; VX.drop(ctx, bx + dirx * (4 + ph * 14), by - H0 - Math.sin(ph * Math.PI) * 10, dirx * 60, (ph - 0.5) * 140, BL); }
      }
    },
    glow(g, r, ox, oy) { const G = E.FX.bloodtide.geo(r); E.lib.glow(g, G.cx - ox, G.cy - oy, 110, "255,30,40", 0.2); },
  };
  // the blood moon's drops: heavy drops, stretched by their speed
  E.SHOT_DRAW.bloodbolt = (ctx, s, x, y) => {
    const X = Math.round(x), Y = Math.round(y), sp = Math.hypot(s.vx || 0, s.vy || 0) || 1, ux = (s.vx || 0) / sp, uy = (s.vy || 0) / sp;
    for (let k = 1; k <= 7; k++) { ctx.fillStyle = BL[k < 3 ? 2 : 1]; ctx.fillRect(Math.round(X - ux * k * 1.3), Math.round(Y - uy * k * 1.3), k < 4 ? 2 : 1, 1); }
    ctx.fillStyle = BL[0]; ctx.fillRect(X - 2, Y - 2, 4, 4); ctx.fillStyle = BL[2]; ctx.fillRect(X - 1, Y - 2, 3, 3); ctx.fillStyle = BL[3]; ctx.fillRect(X - 1, Y - 1, 2, 2); ctx.fillStyle = BL[5]; ctx.fillRect(X - 1, Y - 2, 1, 1);
  };
  // ---- the staff's slam: the floor splits under it, light in the cracks, a band of force rolling out over the
  // court with dust on its back, a sigil flashing where it struck
  E.FX.hexring = {
    hit(r, q, t, key) { if (r.harmless) return; r.hits = r.hits || {}; const u = r.t / r.dur, rad = r.R * (1 - Math.pow(1 - u, 2.2)); if (!r.hits[key] && r.t > 0.05 && Math.abs(Math.hypot(q.x - r.x, (q.y - 6 - r.y) / 0.62) - rad) < 9 && q._api.hurt(r.dmg || 1, r.x, r.y, "hex")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const u = Math.min(1, r.t / r.dur), X = r.x - ox, Y = r.y - oy, sd = (r.x * 5 + r.y * 3) % 11;
      VX.cracks(ctx, X, Y, Math.min(46, r.R * 0.5), Math.min(1, r.t / (r.dur + 0.8)), ["#120a16", "#2a1e30", "#3e3046", "#6e5c74"], sd, 8, [200, 150, 255]);
      VX.shock(ctx, X, Y, r.R, u, ["#2a1e30", "#5a2a8e", "#a874e6", "#f6eaff"], sd, 0.62);
      if (!r.dust) { r.dust = 1; VX.billow(r.x, r.y, r.harmless ? 5 : 12, "dust", { r: 16, sp: 80, rise: 4, size: 2, grow: 4, life: 0.7, a: 0.6 }); for (let k = 0; k < (r.harmless ? 4 : 12); k++) { const a = Math.random() * TAU, sp = 60 + Math.random() * 90; Combat.addPart({ kind: "debris", x: r.x, y: r.y - 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - 70, g: 320, life: 0.5 + Math.random() * 0.3, col: k % 3 ? "#4a3428" : "#8a6a4e", size: 1 + (k % 2) }); } }
      if (u < 0.35) { const v = u / 0.35; ctx.globalAlpha = 1 - v; ctx.fillStyle = HX[5]; ctx.fillRect(Math.round(X - 6 * (1 - v)), Math.round(Y - 1), Math.round(12 * (1 - v)) + 1, 2); ctx.fillRect(Math.round(X - 1), Math.round(Y - 4 * (1 - v)), 2, Math.round(8 * (1 - v)) + 1); ctx.globalAlpha = 1; }
    },
    glow(g, r, ox, oy) { const u = r.t / r.dur; E.lib.glow(g, r.x - ox, r.y - oy, 40 + u * 40, "170,110,240", 0.35 * (1 - u)); },
  };
  // ---- bone spikes: a crack runs out from the planted staff with light in it; fangs of bone burst up along it,
  // throwing grit, and sink back
  E.FX.bonespikes = {
    hit: (r, q, t, key) => E.FX.spikes.hit(r, q, t, key),
    draw(ctx, r, ox, oy, t) {
      const dx = r.x2 - r.x, dy = r.y2 - r.y, L2 = Math.hypot(dx, dy) || 1, ux = dx / L2, uy = dy / L2, n = Math.floor(L2 / 11);
      // the crack running out ahead of the spikes
      const run = Math.min(1, r.t / 0.45) * L2;
      for (let s2 = 6; s2 < run; s2 += 1) { const j = Math.sin(s2 * 0.31 + r.x) * 0.8 + Math.sin(s2 * 0.11) * 1.4, x = Math.round(r.x + ux * s2 - uy * j - ox), y = Math.round(r.y + uy * s2 + ux * j - oy); ctx.fillStyle = "#140c18"; ctx.fillRect(x, y, 2, 1); if (r.t < 1.1) { ctx.fillStyle = Math.sin(t * 30 + s2 * 0.5) > 0 ? HX[4] : HX[3]; ctx.fillRect(x, y, 1, 1); } }
      for (let k = 0; k <= n; k++) {
        const along = k * 11, born = 0.45 + (along / L2) * 0.5, age = r.t - born;
        if (age < 0) continue;
        const bitK = 1 << (k % 30); if (!((r.dusted || 0) & bitK)) { r.dusted = (r.dusted || 0) | bitK; VX.billow(r.x + ux * along, r.y + uy * along, 3, "dust", { r: 6, sp: 40, rise: 14, size: 3, grow: 6, life: 0.6, a: 0.75 }); for (let j = 0; j < 4; j++) Combat.addPart({ x: r.x + ux * along, y: r.y + uy * along - 4, vx: rnd(-60, 60), vy: rnd(-110, -40), g: 360, life: 0.5, col: j % 2 ? BN[2] : "#3a2c30", size: 1, kind: "debris" }); }
        const life = Math.min(1, age / 0.07) * Math.min(1, (r.dur - r.t) / 0.3), h = Math.round((13 + K.hash2(k, 2, 3) * 10) * life);
        if (h <= 0) continue;
        const X = Math.round(r.x + ux * along - ox + (K.hash2(k, 4, 3) - 0.5) * 5), Y = Math.round(r.y + uy * along - oy), lean = (K.hash2(k, 5, 3) - 0.5) * 0.6, curve = (K.hash2(k, 6, 3) - 0.5) * 0.04;
        // a curved fang of bone: dark edge, warm lit side, cool shadow side, growth rings, a sharp pale point
        for (let j = 0; j < h; j++) {
          const w2 = 2.8 * Math.pow(1 - j / h, 0.8), cx = X + Math.round(lean * j + curve * j * j), wl = Math.round(w2);
          ctx.fillStyle = BN[0]; ctx.fillRect(cx - wl - 1, Y - j, wl * 2 + 3, 1);
          ctx.fillStyle = j % 5 === 2 ? BN[3] : BN[4]; ctx.fillRect(cx - wl, Y - j, wl + 1, 1);
          ctx.fillStyle = BN[2]; ctx.fillRect(cx + 1, Y - j, Math.max(0, wl), 1);
          if (j < 3) { ctx.fillStyle = "#2a1e22"; ctx.fillRect(cx - wl - 1, Y - j, wl * 2 + 3, 1); }
        }
        ctx.fillStyle = BN[5]; ctx.fillRect(X + Math.round(lean * h + curve * h * h), Y - h, 1, 1);
      }
    },
  };
  // ---- the hex circle under you: a sigil burns itself into the floor (its ring drawn round, a star across
  // it, its glyphs lighting one by one, sparks rising off it), then a column of violet fire roars up out of it
  // and leaves a scorched ring
  const GLYPHS = [["#.#", ".#.", "#.#"], [".#.", "###", ".#."], ["##.", ".#.", ".##"], ["#..", "###", "..#"]];
  function sigil(ctx, X, Y, R, u, t, C, dark) {
    const n = Math.max(24, Math.round(R * 3)), drawn = Math.min(1, u * 1.5);
    for (let k = 0; k < n * drawn; k++) { const a = (k / n) * TAU - Math.PI / 2; ctx.fillStyle = dark; ctx.fillRect(Math.round(X + Math.cos(a) * (R + 1)), Math.round(Y + Math.sin(a) * (R + 1) * 0.62), 1, 1); ctx.fillStyle = k % 6 === 0 ? C[5] : C[4]; ctx.fillRect(Math.round(X + Math.cos(a) * R), Math.round(Y + Math.sin(a) * R * 0.62), 1, 1); ctx.fillStyle = C[2]; ctx.fillRect(Math.round(X + Math.cos(a) * (R - 3)), Math.round(Y + Math.sin(a) * (R - 3) * 0.62), 1, 1); }
    if (u > 0.35) { const v = Math.min(1, (u - 0.35) / 0.4); for (let s2 = 0; s2 < 5; s2++) { const a = -Math.PI / 2 + (s2 * 2 * TAU) / 5, b = -Math.PI / 2 + ((s2 + 1) * 2 * TAU) / 5; for (let k = 0; k <= 14 * v; k++) { const w = k / 14, ax = Math.cos(a) * (1 - w) + Math.cos(b) * w, ay = Math.sin(a) * (1 - w) + Math.sin(b) * w; ctx.fillStyle = C[3]; ctx.fillRect(Math.round(X + ax * (R - 4)), Math.round(Y + ay * (R - 4) * 0.62), 1, 1); } } }
    for (let k = 0; k < 6; k++) { if (u < 0.2 + k * 0.1) continue; const a = (k / 6) * TAU + 0.3, gx = Math.round(X + Math.cos(a) * (R + 5)), gy = Math.round(Y + Math.sin(a) * (R + 5) * 0.62), G = GLYPHS[k % 4], on = Math.sin(t * 18 + k) > -0.3; for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 3; xx++) if (G[yy][xx] === "#") { ctx.fillStyle = on ? C[5] : C[3]; ctx.fillRect(gx - 1 + xx, gy - 1 + yy, 1, 1); } }
  }
  E.FX.hex = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < r.dur - 0.22 || r.t > r.dur - 0.05) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(r.dmg || 2, r.x, r.y, "hex")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const X = Math.round(r.x - ox), Y = Math.round(r.y - oy), u = r.t / (r.dur - 0.22), sd = (r.x * 3 + r.y) % 9;
      if (u < 1) {
        // the floor inside darkening as it gathers
        ctx.fillStyle = `rgba(16,4,30,${0.15 + u * 0.4})`; ctx.beginPath(); ctx.ellipse(X, Y, r.R * 0.92, r.R * 0.57, 0, 0, TAU); ctx.fill();
        sigil(ctx, X, Y, r.R * 0.92, u, t, HX, "#0a0410");
        for (let k = 0; k < 3 + u * 6; k++) { const ph = (t * 1.4 + k * 0.29) % 1, a = k * 2.4 + sd, rr = r.R * 0.8 * ((k * 0.37) % 1); ctx.fillStyle = ph < 0.6 ? HX[5] : HX[3]; ctx.fillRect(Math.round(X + Math.cos(a) * rr), Math.round(Y + Math.sin(a) * rr * 0.62 - ph * 16 * u), 1, ph < 0.3 ? 2 : 1); }
        return;
      }
      // the burst: tongues of violet fire roaring up out of the sigil, a ring of force at its foot, smoke
      const v = (r.t - (r.dur - 0.22)) / 0.22;
      if (!r.burst) { r.burst = 1; VX.billow(r.x, r.y - 10, 5, "shade", { r: r.R * 0.5, sp: 36, rise: 46, size: 2, grow: 5, life: 0.8, a: 0.8 }); VX.billow(r.x, r.y - 26, 3, "hex", { r: r.R * 0.3, sp: 20, rise: 60, size: 1, grow: 3, life: 0.6 }); if (E.WD_FEATHERS) E.WD_FEATHERS(r.x, r.y + 10, 3); VX.billow(r.x, r.y, 5, "smoke", { r: r.R * 0.7, sp: 30, rise: 20, size: 4, grow: 6, life: 1.1, a: 0.7 }); }
      // a dark sheath behind, a column of violet tongues with white-hot roots, and a ring of small tongues licking up
      // round the sigil's rim: layered, tapering, never a flat wall
      const SH = ["#08040c", "#160a22", "#2a1440", "#3c1c5a", "#4a2470", "#5a2a8e"], hh = 52 * (1 - v * 0.5);
      VX.flame(ctx, X, Y + 3, r.R * 1.1, hh * 1.08, SH, t, sd + 1, 5);
      VX.flame(ctx, X, Y + 2, r.R * 0.8, hh, HX, t, sd, 4);
      for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + sd, rx = X + Math.cos(a) * r.R * 0.85, ry = Y + Math.sin(a) * r.R * 0.52; VX.flame(ctx, rx, ry + 1, 4, (10 + (k % 3) * 4) * (1 - v), ry < Y ? SH : HX, t, sd + k * 3, 1); }
      VX.shock(ctx, X, Y, r.R * 1.3, v, ["#1a0c26", "#5a2a8e", "#c8a2f2", "#ffffff"], sd, 0.62);
    },
    glow(g, r, ox, oy) { const u = r.t / (r.dur - 0.22); E.lib.glow(g, r.x - ox, r.y - oy - (u > 1 ? 20 : 0), u > 1 ? 50 : 26, "170,110,240", u > 1 ? 0.55 : 0.2 * u); },
  };
  // ---- the death prayer's beams: three beams of curse turning round him, each a dark sheath, a violet body and
  // a white core, flickering; a double sigil turning on the floor under him
  E.FX.cursebeam = {
    angle(r) { const a0 = Math.atan2(r.y2 - r.y, r.x2 - r.x); return a0 + Math.max(0, r.t - 0.8) * 0.85; },
    hit(r, q, t, key) {
      r.hitT = r.hitT || {}; if (r.t < 0.8 || r.t > r.dur - 0.2 || t - (r.hitT[key] ?? -9) < 0.6) return;
      const a0 = E.FX.cursebeam.angle(r), px = q.x - r.x, py = (q.y - 6 - r.y) / 0.75, d = Math.hypot(px, py); if (d < 22 || d > r.R) return;
      for (let k = 0; k < 3; k++) { const a = a0 + (k * TAU) / 3; if (Math.abs(-Math.sin(a) * px + Math.cos(a) * py) < 9 && Math.cos(a) * px + Math.sin(a) * py > 0) { if (q._api.hurt(r.dmg || 2, r.x, r.y, "curse")) r.hitT[key] = t; break; } }
    },
    draw(ctx, r, ox, oy, t) {
      const a0 = E.FX.cursebeam.angle(r), warm = r.t < 0.8, fade = Math.min(1, (r.dur - r.t) / 0.3), X = r.x - ox, Y = r.y - oy;
      sigil(ctx, X, Y, 54, Math.min(1, r.t / 0.6), t, HX, "#0a0410");
      sigil(ctx, X, Y, 34, Math.min(1, r.t / 0.6), -t, HX, "#0a0410");
      for (let k = 0; k < 3; k++) {
        const a = a0 + (k * TAU) / 3;
        if (warm) { for (let s2 = 22; s2 < r.R; s2 += 3) { if ((s2 / 3 + ((t * 20) | 0)) % 2) continue; ctx.fillStyle = HX[3]; ctx.fillRect(Math.round(X + Math.cos(a) * s2), Math.round(Y - 4 + Math.sin(a) * 0.75 * s2), 1, 1); } continue; }
        ctx.globalAlpha = fade; VX.beam(ctx, X + Math.cos(a) * 20, Y - 4 + Math.sin(a) * 15, a, r.R - 20, 3.4, HX, t, k * 3); ctx.globalAlpha = 1;
      }
    },
    glow(g, r, ox, oy) { if (r.t > 0.8) { const a0 = E.FX.cursebeam.angle(r); for (let k = 0; k < 3; k++) { const a = a0 + (k * TAU) / 3; for (let s2 = 40; s2 < r.R; s2 += 60) E.lib.glow(g, r.x - ox + Math.cos(a) * s2, r.y - oy + Math.sin(a) * s2 * 0.75, 34, "170,110,240", 0.3); } } },
  };
  // soul-fire: little skull-flames, cold blue-white, spiralling outward from him on fire trails
  E.SHOT_TICK.soul = (s, L, dt) => { if (s.cx === undefined) return false; s.ang += s.w * dt; s.rad += s.vr * dt; const nx = s.cx + Math.cos(s.ang) * s.rad, ny = s.cy + Math.sin(s.ang) * s.rad * 0.8; s.vx = (nx - s.x) / Math.max(dt, 1e-3); s.vy = (ny - s.y) / Math.max(dt, 1e-3); s.x = nx - s.vx * dt; s.y = ny - s.vy * dt; return false; };
  E.SHOT_DRAW.soul = (ctx, s, x, y, t) => {
    const X = Math.round(x), Y = Math.round(y);
    trailFire(ctx, X, Y, s.vx || 0.01, s.vy || 0.01, SO, t, s.ang * 3, 9, 2.6);
    ctx.fillStyle = SO[1]; ctx.fillRect(X - 3, Y - 3, 6, 6); ctx.fillStyle = SO[4]; ctx.fillRect(X - 2, Y - 3, 4, 4); ctx.fillStyle = SO[5]; ctx.fillRect(X - 2, Y - 3, 2, 2);
    ctx.fillStyle = SO[0]; ctx.fillRect(X - 2, Y - 1, 1, 1); ctx.fillRect(X + 1, Y - 1, 1, 1); ctx.fillRect(X - 1, Y + 1, 2, 1);
  };

  const W = 150, H = 140, FX = 75, FY = 130;
  const KEYS = ["stH", "stA", "rH", "lean", "crouch", "flare", "glow"];
  function pose(e, t, dt, G) {
    const st = e.state, u = e.st || 0, sw = Math.sin(G.ph) * G.mv, a = 1;
    const T = { stH: [21 + sw * 2, -17], stA: -1.3 + sw * 0.08, rH: [-7 - sw * 3, -19], lean: 0.05, crouch: 0, flare: 0.2 + G.mv * 0.5, glow: 0.3, k: 12 };
    if (!G.mv) { const br = Math.sin(t * 1.6 + (e.seed || 0)); T.stH = [22, -17 + br]; T.rH = [-3, -22 + br]; T.lean = 0.08; T.stA = -1.3; }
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
  // ---- how he is drawn (docs/CREATURE_PROCESS.md)
  // TRUTH. A kahuna ʻanāʻanā, a sorcerer of the death prayer: an old man, gaunt and hunched over his staff. He
  //   wears what the old paddlers of the Makahiki wore over their heads: a gourd mask, eye-holes cut in it, a
  //   fringe of kapa below like a beard and a crest of dried ti leaves on top that stream back when he moves.
  //   Over his shoulders a cape of black feathers with a crimson border (a chief's ʻahu, made for the dark);
  //   at his throat the lei niho palaoa (a hook of whale ivory on coils of braided hair). A kapa skirt stamped
  //   in red and black, bone-thin shins with ti anklets. His staff is kauila wood topped with a carved god (a
  //   gaping figure-eight mouth, shell eyes) bound in black kapa, with a tuft of feathers and hair.
  // SILHOUETTE. The pale gourd mask high and forward of a black hump of feathers: the one light shape against
  //   the dark; the cape wide at the shoulders and ragged at the knee; the staff taller than he is.
  // MOTION. A stooped, stepping walk; the cape's hem swings behind his movement; the ti leaves and the kapa
  //   fringe are chains that lag, flutter and settle; the carved god's mouth and eyes kindle when he casts.
  const GOURD = [[52, 36, 22], [104, 72, 40], [156, 118, 70], [196, 160, 104], [226, 198, 142], [246, 228, 186]].map(PAL.pk);
  const FEA = [[4, 3, 8], [12, 9, 18], [24, 19, 32], [40, 33, 52], [64, 54, 82]].map(PAL.pk);
  const SKN = [[30, 18, 20], [62, 38, 32], [96, 60, 44], [128, 86, 60], [154, 108, 76]].map(PAL.pk);
  const TI = [[20, 16, 12], [40, 32, 20], [66, 54, 30], [96, 84, 46], [128, 112, 64]].map(PAL.pk);
  const HAIR = [[6, 5, 7], [20, 16, 18], [36, 30, 32], [58, 50, 52]].map(PAL.pk);
  const KAU = [[22, 12, 10], [44, 24, 18], [70, 40, 26], [100, 62, 38], [130, 86, 52]].map(PAL.pk);
  const TAN = [[70, 52, 40], [132, 104, 78], [184, 156, 120], [218, 196, 160]].map(PAL.pk);
  const RED = [[60, 10, 16], [120, 20, 28], [170, 34, 36], [214, 70, 56]].map(PAL.pk);
  const IVO = F.ramp("bone");
  // streamers: chains of points in the figure's own (facing-right) space, lagging behind the head
  function chains(e, key, roots, n, seg, dt, grav, vb, rest, stiff) {
    let C = e[key];
    if (!C) { C = e[key] = roots.map((r) => { const P = []; for (let i = 0; i < n; i++) P.push([r[0] - i * seg * 0.7, r[1] + i * seg * 0.5, r[0] - i * seg * 0.7, r[1] + i * seg * 0.5]); return P; }); }
    if (dt <= 0) return C;
    const damp = Math.exp(-dt * 3.5);
    roots.forEach((r, k) => {
      const P = C[k]; P[0][0] = r[0]; P[0][1] = r[1]; P[0][2] = r[0]; P[0][3] = r[1];
      for (let i = 1; i < n; i++) { const p = P[i], vx = (p[0] - p[2]) * damp - vb * dt * 0.6, vy = (p[1] - p[3]) * damp; p[2] = p[0]; p[3] = p[1]; p[0] += vx + Math.sin(e._tt * 7 + i + k * 1.7) * 0.05; p[1] += vy + grav * dt * dt; }
      for (let i = 1; i < n; i++) { const p = P[i], q = P[i - 1]; if (stiff) { const ra = rest + (k - (roots.length - 1) / 2) * 0.32 + i * 0.12; p[0] += (q[0] + Math.cos(ra) * seg - p[0]) * stiff; p[1] += (q[1] + Math.sin(ra) * seg - p[1]) * stiff; } const dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1; p[0] = q[0] + (dx / l) * seg; p[1] = q[1] + (dy / l) * seg; }
    });
    return C;
  }
  function paint(e, B, t, P, G, dt) {
    const feet = F.feet(G, 1, 13, 3, 3), bob = -Math.abs(Math.sin(G.ph)) * 1.3 * G.mv, hipY = -23 + bob + P.crouch * 0.8;
    const stoop = 0.42 + P.lean * 0.9;            // the hunch: the body leans out over its hips the higher it goes
    const X = (lx, ly) => FX + lx + (ly < hipY ? stoop * (hipY - ly) * (1 + (hipY - ly) * 0.012) : 0), Y = (ly) => FY + ly;
    const shY = hipY - 15, headY = hipY - 24;
    const sN = [X(3, shY + 1), Y(shY + 1)], sF = [X(-3, shY), Y(shY)];
    const stH = [X(P.stH[0], P.stH[1] - 2), Y(P.stH[1] - 2)], rH = [X(P.rH[0], P.rH[1] - 2), Y(P.rH[1] - 2)];
    const vb = (e._vb || 0);                       // his speed in his own facing (the cape and leaves trail it)
    const fl = Math.min(1.4, P.flare + Math.abs(vb) * 0.012);
    const glow = P.glow, kindle = glow > 0.5 && Math.sin(t * 18) > -0.6;
    // -- the staff: kauila, tapering, bound below the god with black kapa; the god's mouth and eyes kindle
    const staff = () => {
      const ca = Math.cos(P.stA), sa = Math.sin(P.stA), b0 = [stH[0] - ca * 20, stH[1] - sa * 20], b1 = [stH[0] + ca * 27, stH[1] + sa * 27];
      F.cap(B, b0[0], b0[1], b1[0], b1[1], 1.1, 1.7, KAU, 2);
      for (let s = -18; s <= 24; s += 5) F.put(B, stH[0] + ca * s - sa * 0.6, stH[1] + sa * s + ca * 0.6, KAU[4]);       // the grain catching light
      for (let s = 25; s <= 29; s++) F.line(B, stH[0] + ca * s - sa * 2, stH[1] + sa * s + ca * 2, stH[0] + ca * s + sa * 2, stH[1] + sa * s - ca * 2, s % 2 ? FEA[1] : FEA[2]);   // the binding
      const hx = stH[0] + ca * 34, hy = stH[1] + sa * 34;
      // feathers and hair bursting from the top of the god's head
      for (let k = 0; k < 7; k++) { const a = P.stA + (k - 3) * 0.32 + Math.sin(t * 4 + k) * 0.06, l = 6 + (k % 3) * 2; F.line(B, hx + ca * 3, hy + sa * 3, hx + ca * 3 + Math.cos(a) * l, hy + sa * 3 + Math.sin(a) * l, k % 2 ? FEA[2] : HAIR[1]); }
      F.ell(B, hx, hy, 3.6, 4.4, KAU, 2, { rot: P.stA + Math.PI / 2 });
      // the gaping figure-eight mouth across the face (glowing when he casts), the shell eyes
      const fx = Math.cos(P.stA + Math.PI / 2), fy = Math.sin(P.stA + Math.PI / 2), mouth = kindle ? RED[3] : FEA[0];
      for (let k = -2; k <= 2; k++) { F.put(B, hx + ca * k + fx * 1.5, hy + sa * k + fy * 1.5, mouth); }
      F.put(B, hx + ca * -1 + fx * 2.5, hy + sa * -1 + fy * 2.5, mouth); F.put(B, hx + ca * 1 + fx * 2.5, hy + sa * 1 + fy * 2.5, mouth);
      F.put(B, hx - ca * 1.5 - fx * 1, hy - sa * 1.5 - fy * 1, kindle ? IVO[5] : IVO[3]); F.put(B, hx + ca * 1.5 - fx * 1, hy + sa * 1.5 - fy * 1, kindle ? IVO[5] : IVO[3]);
      e._tip = [hx, hy];
    };
    const staffBack = Math.cos(P.stA) < -0.35;
    if (staffBack) staff();
    // -- the cape's back: black feathers hung from the shoulders over the hump, falling to the knee, its hem
    //    swinging behind him; row on row of small feathers, each lit along its top edge
    const hemY = hipY + 14, back = -9 - fl * 9;
    const hem = []; for (let k = 0; k <= 9; k++) { const u = k / 9; hem.push([X(6 + (back - 6) * u, hemY) + Math.sin(t * 4.5 + k * 1.4) * (0.6 + fl) * u, Y(hemY - u * fl * 6 + ((k & 1) ? 2 : 0))]); }
    const capeTop = Y(shY - 3);
    F.poly(B, [[X(7, shY), Y(shY - 1)], [X(2, shY - 5), Y(shY - 5)], [X(-6, shY - 4), Y(shY - 4)], [X(-11 - fl * 3, shY + 4), Y(shY + 4)], [X(-12 - fl * 5, shY + 14), Y(shY + 14)], ...hem.slice().reverse()], (x, y) => {
      const row = Math.floor((y - capeTop) / 3), cx = (x + (row & 1) * 2) % 4, cy = (y - capeTop) % 3;
      if (cy === 0 && cx !== 0) return FEA[3];                          // the lit edge of a feather
      if (cx === 0) return FEA[0];                                      // the dark between feathers
      return ((x * 7 + row * 3) % 11 === 0) ? PAL.pk([58, 40, 92]) : FEA[row < 3 ? 2 : 1];     // a violet sheen, here and there
    }, F.INK);
    // -- the far arm (thin and dark, in the shadow of the cape)
    { const [ex, ey] = F.ik(sF[0], sF[1], rH[0], rH[1], 10, 10, 1); F.limb(B, [sF, [ex, ey], rH], [1.8, 1.5, 1.3], SKN, 1); }
    // -- the legs: bone-thin shins, knobbed knees, ti-leaf anklets
    for (const i of [1, 0]) {
      const ft = feet[i], hx = X(i === 0 ? 2 : -3, hipY), hy = Y(hipY), ax = FX + ft.x, ay = FY + ft.y - ft.lift - 1;
      const [kx, ky] = F.ik(hx, hy, ax, ay, 11, 11, -1);
      F.limb(B, [[hx, hy], [kx, ky], [ax, ay]], [2.4, 1.6, 1.2], SKN, i ? 1 : 2);
      F.put(B, kx + 1, ky, SKN[4]);
      for (let k = -2; k <= 2; k++) F.put(B, ax + k, ay - 2 + Math.abs(k) * 0.4 + Math.sin(t * 6 + k) * 0.3, k % 2 ? TI[2] : TI[3]);
      F.ell(B, ax + 1.5, ay + 0.5, 2.4, 1.1, SKN, i ? 1 : 2);
    }
    // -- the kapa skirt, stamped with a border of red and black triangles, a malo flap in front
    const sk0 = Y(hipY - 1), sk1 = Y(hipY + 8);
    F.poly(B, [[X(-5, hipY), Y(hipY - 1)], [X(5, hipY), Y(hipY - 1)], [X(6, hipY) + 1, Y(hipY + 8)], [X(-6, hipY) - 1, Y(hipY + 8)]], (x, y) => {
      if (y >= sk1 - 2) return ((x + (y & 1)) % 4 < 2) ? RED[1] : FEA[1];
      if (y === sk0 + 1) return RED[2];
      return (x - y) % 5 === 0 ? TAN[1] : x < FX ? TAN[2] : TAN[1];
    }, F.INK);
    F.poly(B, [[X(2, hipY), Y(hipY)], [X(5, hipY), Y(hipY)], [X(4.5, hipY) + Math.sin(t * 3) * 0.5, Y(hipY + 11)], [X(2.5, hipY) + Math.sin(t * 3) * 0.5, Y(hipY + 11)]], (x, y) => (y > Y(hipY + 9) ? TAN[1] : TAN[3]), F.INK);
    // -- the body: gaunt, its ribs showing, ash rubbed on the chest in three streaks
    F.cap(B, X(1, shY + 2), Y(shY + 2), X(0, hipY - 2), Y(hipY - 2), 4.6, 3.8, SKN, 2);
    for (let k = 0; k < 3; k++) { const ry = shY + 6 + k * 2.4; for (let x = 0; x <= 3; x++) F.put(B, X(x + 0.5, ry), Y(ry + x * 0.3), SKN[1]); F.put(B, X(-0.5, ry - 1), Y(ry - 1), IVO[3]); F.put(B, X(0.5, ry - 1), Y(ry - 1), IVO[4]); }
    // -- the cape's front edge over the near shoulder, its crimson border
    F.poly(B, [[X(8, shY), Y(shY)], [X(3, shY - 4), Y(shY - 4)], [X(-2, shY + 2), Y(shY + 2)], [X(-1, shY + 13), Y(shY + 13)] , [X(3, shY + 15) + Math.sin(t * 4) * 0.6, Y(shY + 15)], [X(7, shY + 7), Y(shY + 7)]], (x, y) => {
      const row = Math.floor((y - capeTop) / 3), cx = (x + (row & 1) * 2) % 4;
      if (x <= X(-1.2, y - FY) + 0.6) return RED[1];
      return cx === 0 ? FEA[0] : (y - capeTop) % 3 === 0 ? FEA[4] : FEA[2];
    }, F.INK);
    // -- the lei niho palaoa: coils of braided hair round the throat, the ivory hook on the chest
    const nk = [X(2, shY + 1), Y(shY + 1)];
    for (let c = 0; c < 3; c++) for (let k = -4; k <= 4; k++) { const px = nk[0] + k * 0.8, py = nk[1] + c + Math.abs(k) * -0.35 + 1.5 + (k * k) * 0.08; F.put(B, px, py, (k + c) % 2 ? HAIR[2] : HAIR[1]); if (c === 0 && k % 3 === 0) F.put(B, px, py - 1, HAIR[3]); }
    const HOOK = [".###", "####", "..##", "..#.", ".##."];
    for (let r = 0; r < 5; r++) for (let q = 0; q < 4; q++) if (HOOK[r][q] === "#") F.put(B, nk[0] - 1 + q, nk[1] + 4 + r, r === 0 || q === 0 ? IVO[5] : q === 3 ? IVO[2] : IVO[4]);
    // -- the mask: a gourd worn over the head, pale and blotched, its ribs faint, eye-holes and a mouth cut in
    //    it, burning inside when he casts; a fringe of kapa strips below; ti leaves streaming from its top
    const hx = X(4, headY), hy = Y(headY);
    const beard = chains(e, "_kb", [[hx - 2, hy + 7], [hx, hy + 8.5], [hx + 2, hy + 8.5], [hx + 4, hy + 7.5]], 6, 2.2, dt, 260, vb);
    beard.forEach((C, k) => { for (let i = 0; i < C.length - 1; i++) F.line(B, C[i][0], C[i][1], C[i + 1][0], C[i + 1][1], k % 2 ? TAN[2] : TAN[3]); });
    const hair = chains(e, "_hr", [[hx - 4, hy - 2], [hx - 4.5, hy + 1], [hx - 4, hy + 4], [hx - 2, hy + 6]], 6, 2.4, dt, 300, vb);
    hair.forEach((C) => { for (let i = 0; i < C.length - 1; i++) F.line(B, C[i][0], C[i][1], C[i + 1][0], C[i + 1][1], i % 3 === 1 ? HAIR[2] : HAIR[1], 2); });
    F.ell(B, hx, hy, 5.8, 9, GOURD, 2, { rot: 0.22 });
    for (let j = -6; j <= 7; j++) F.put(B, hx - 2.5 + j * 0.22, hy + j, GOURD[1]);                // the gourd's seam, in shadow
    for (let k = -4; k <= 4; k++) { F.put(B, hx + k + 1, hy - 4 - Math.abs(k) * 0.2, k & 1 ? RED[1] : FEA[1]); }                // a band painted across the brow
    F.put(B, hx - 3, hy - 5, GOURD[5]); F.put(B, hx - 2, hy - 6, GOURD[5]); F.put(B, hx - 4, hy - 3, GOURD[4]);
    const eyeC = kindle ? RED[3] : FEA[0], eyeI = kindle ? PAL.pk([255, 200, 120]) : FEA[1];
    // eye-holes cut slanting down toward the nose, a grimace cut wide below, teeth of shell set in it
    const EYE = ["##.", "###", ".##"];
    for (const ex of [0, 4]) for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) if (EYE[r][ex ? 2 - q : q] === "#") F.put(B, hx + ex + q, hy - 2 + r, FEA[0]);
    F.put(B, hx + 1, hy - 1, eyeC); F.put(B, hx + 5, hy - 1, eyeC); if (kindle) { F.put(B, hx + 1, hy, eyeI); F.put(B, hx + 5, hy, eyeI); }
    F.rect(B, hx + 1, hy + 3, 6, 3, FEA[0]); for (let q = 0; q < 6; q += 2) F.put(B, hx + 1 + q, hy + 3, IVO[4]); for (let q = 1; q < 6; q += 2) F.put(B, hx + 1 + q, hy + 5, IVO[3]);
    if (kindle) F.put(B, hx + 4, hy + 4, RED[3]);
    const leaves = chains(e, "_ti", [[hx - 3, hy - 6], [hx - 1.5, hy - 8], [hx, hy - 9], [hx + 1.5, hy - 8.5]], 8, 2.8, dt, 160, vb + fl * 30, -2.75 - fl * 0.2, 0.16);
    leaves.forEach((C, k) => { for (let i = 0; i < C.length - 1; i++) { const w = i < 2 ? 2 : 1; F.line(B, C[i][0], C[i][1], C[i + 1][0], C[i + 1][1], i === 0 ? TI[1] : (k + i) % 3 ? TI[2] : TI[3], w); if (w > 1) F.put(B, C[i][0], C[i][1] - 1, TI[4]); } });
    // -- the near arm, reaching to the staff; the free hand's fingers spread like claws when he casts
    { const [ex, ey] = F.ik(sN[0], sN[1], stH[0], stH[1], 10, 10, 1); F.limb(B, [sN, [ex, ey], stH], [2, 1.6, 1.5], SKN, 2); }
    if (glow > 0.6) for (let k = 0; k < 4; k++) { const a = -2.2 + k * 0.45 + Math.sin(t * 10 + k) * 0.08; F.line(B, rH[0], rH[1], rH[0] + Math.cos(a) * 4, rH[1] + Math.sin(a) * 4, SKN[1]); F.put(B, rH[0] + Math.cos(a) * 4, rH[1] + Math.sin(a) * 4, IVO[2]); }
    if (!staffBack) staff();
    F.ell(B, stH[0], stH[1], 1.9, 1.9, SKN, 2);
  }
  const drawSorcerer = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 0, f = e.face || 1;
    if (e.state === "gone") { if (g) L0.glow(g, x, y - 20, 24, "170,120,230", 0.3); return; }
    const B = e._fb || (e._fb = F.buf(W, H)), dt = F.dtOf(e, t), G = F.gait(e, dt, 13), P = pose(e, t, dt, G);
    e._tt = t; const vx = (e.x - (e._lx === undefined ? e.x : e._lx)) / Math.max(1e-3, dt); e._lx = e.x; e._vb = (e._vb || 0) + (vx * f - (e._vb || 0)) * Math.min(1, dt * 6);
    F.shadow(ctx, x, y, 11 - z * 0.1, 3, 0.36);
    const fade = e.state === "vanish" ? Math.max(0, 1 - e.st / 0.25) : 1;
    if (e.shade) ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 9 + e.seed);
    if (fade < 1) ctx.globalAlpha *= fade;
    F.figure(e, ctx, x, y - z, B, FX, FY, f, fl, (B2) => paint(e, B2, t, P, G, dt));
    ctx.globalAlpha = 1;
    const tip = e._tip || [FX, FY - 70], tx = x + (tip[0] - FX) * f, ty = y - z + (tip[1] - FY);
    const blood = e.state === "windRain" || e.state === "windLances" || e.state === "windTide" || e.state === "moon";
    // the god on his staff kindles: fire in its mouth, motes drawn into it, the light thrown round him
    if (P.glow > 0.5) {
      const R = blood ? BL : HX;
      VX.flame(ctx, tx, ty - 2, 6, 9 + Math.sin(t * 9) * 2, R, t, e.seed || 1, 3);
      for (let j = 0; j < 6; j++) { const ph = (t * 1.5 + j / 6) % 1, aa = j * 1.05 + t * 2; ctx.fillStyle = R[ph < 0.5 ? 4 : 3]; ctx.fillRect(Math.round(tx + Math.cos(aa) * 16 * (1 - ph)), Math.round(ty + Math.sin(aa) * 10 * (1 - ph)), 1, 1); }
      if (g) { L0.glow(g, tx, ty - 4, 26, blood ? "255,40,50" : "180,120,255", 0.45 * P.glow); L0.glow(g, x, y - z - 30, 50, blood ? "200,20,30" : "120,70,200", 0.15 * P.glow); }
    }
    if (blood) for (let j = 0; j < 4; j++) { const ph = (t * 1.3 + j / 4) % 1; VX.drop(ctx, tx + Math.sin(j * 2.1) * 3, ty + ph * 24, 0, 120, BL); }
    // the staff's swing: a crescent of violet light along the god's arc, fast in, trailing slowly
    if ((e.state === "s1" || e.state === "s2") && e.st < 0.2) {
      const a0 = e.state === "s1" ? -2.5 : 0.7, a1 = e.state === "s1" ? 0.7 : -2.3, k2 = Math.min(1, e.st / 0.12), lead = a0 + (a1 - a0) * k2, tail = a0 + (a1 - a0) * Math.max(0, k2 - 0.75 + Math.max(0, e.st - 0.12) * 4);
      const hxw = x + (stHand(e, P)[0] - FX) * f, hyw = y - z + (stHand(e, P)[1] - FY), mir = (a) => (f > 0 ? a : Math.PI - a);
      if (f > 0) VX.smear(ctx, hxw, hyw, 22, 36, mir(tail), mir(lead), HX, 0.85); else VX.smear(ctx, hxw, hyw, 22, 36, mir(lead), mir(tail), HX, 0.85);
    }
    if (e.state === "c0" || e.state === "c4" || e.state === "strikeWind" || e.state === "windSpikes" || e.state === "twirl" || e.state === "windHex" || e.state === "summon" || e.state === "windSkulls" || blood && e.state !== "moon") telegraph(ctx, x, y - z - 86, t);
    if (e.state === "strikeWind") VX.shock(ctx, x, y, 34, 1 - Math.min(1, e.st / 0.32), ["#1a0c26", "#5a2a8e", "#a874e6", "#f6eaff"], 3, 0.4);
    // the blood moon: a red moon over him, cratered, a dark halo, blood dripping from its underside
    if (e.state === "moon") {
      const mx = x, my = y - z - 104, k = sm(Math.min(1, (e.st || 0) / 0.8)), mr = (13 + Math.sin(t * 5) * 0.8) * k;
      for (let yy = -mr - 3; yy <= mr + 3; yy++) for (let xx = -mr - 3; xx <= mr + 3; xx++) {
        const q = Math.hypot(xx, yy) / Math.max(1, mr);
        if (q > 1) { if (q < 1 + 3 / Math.max(1, mr) && PAL.bayer(Math.round(mx + xx), Math.round(my + yy)) + 0.5 < 0.5) { ctx.fillStyle = BL[0]; ctx.fillRect(Math.round(mx + xx), Math.round(my + yy), 1, 1); } continue; }
        const nz = Math.sqrt(1 - q * q), lit = (-xx * 0.55 - yy * 0.6) / Math.max(1, mr) + nz * 0.55, cr = K.noise((xx + 30) / 4, (yy + 30) / 4) > 0.64;
        ctx.fillStyle = cr ? (lit > 0.5 ? BL[2] : BL[1]) : lit > 0.85 ? BL[5] : lit > 0.55 ? BL[4] : lit > 0.2 ? BL[3] : lit > -0.2 ? BL[2] : BL[1];
        ctx.fillRect(Math.round(mx + xx), Math.round(my + yy), 1, 1);
      }
      for (let j = 0; j < 5; j++) { const ph = (t * 0.9 + j * 0.23) % 1, dx2 = (j - 2) * mr * 0.32; VX.drop(ctx, mx + dx2, my + mr * Math.sqrt(1 - (dx2 / Math.max(1, mr)) ** 2) + ph * ph * 40, 0, 60 + ph * 200, BL); }
      if (g) { L0.glow(g, mx, my, 80, "255,30,40", 0.5 * k); L0.glow(g, mx, my, 26, "255,150,140", 0.4 * k); }
    }
    if (e.state === "spent") for (let j = 0; j < 3; j++) { const aa = t * 6 + j * 2.1; ctx.fillStyle = "#f6e2ff"; ctx.fillRect(Math.round(x + Math.cos(aa) * 10), Math.round(y - 40 + Math.sin(aa) * 3), 2, 2); }
    if (e.drainT && Combat.clock - e.drainT < 0.4 && g) L0.glow(g, x, y - z - 30, 30, "240,90,140", 0.5 * (1 - (Combat.clock - e.drainT) / 0.4));
  };
  // where the staff hand is (figure space) for a pose
  function stHand(e, P) { const hipY = -23 + P.crouch * 0.8, stoop = 0.42 + P.lean * 0.9, ly = P.stH[1] - 2; return [FX + P.stH[0] + (ly < hipY ? stoop * (hipY - ly) * (1 + (hipY - ly) * 0.012) : 0), FY + ly]; }
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  E.DRAW.anaana = drawSorcerer;
  E.DRAW.anaanashade = drawSorcerer;
  const NET = { ser: (q, o) => { o.z = r1(q.z); o.sp = r2(q.spin); o.ut = q.untouchable ? 1 : 0; o.sh = q.shade ? 1 : 0; }, app: (e, o) => { e.nz = o.z; e.spin = o.sp; e.untouchable = !!o.ut; e.shade = o.sh; }, tick: (e, dt) => { if (e.nz !== undefined) e.z = (e.z || 0) + (e.nz - (e.z || 0)) * Math.min(1, dt * 14); } };
  E.NET.anaana = NET; E.NET.anaanashade = NET;
})();
