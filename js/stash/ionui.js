// STASHED (not loaded): ʻIo-nui, the great hawk, once the boss of the Great Heiau (Zone 3, level 2), replaced
// by Kiʻi Huli-nui (js/guardian.js). Kept whole for a later zone. To use it, load this after js/heiau.js and folk.js.
(function () {
  const E = window.Enemies, F = window.Folk, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2;
  const { rnd, tryMove, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const lib4 = () => E.lib4;
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  // ================================================================== ʻIO-NUI, the great hawk of the summit
  // The ʻio is the islands' own hawk, the sign of the aliʻi. This one is the size of a canoe house and
  // keeps the summit of the heiau. It is proud and quick: it stalks the court with its head cocked, hops,
  // mantles its wings over the ground it claims, preens when it thinks you aren't worth it, and screams
  // with its head thrown back.
  //   On the ground: a lunging bite; a wing-buffet (a cone of wind and sand that throws you back).
  //   It takes off with great beats of its wings, and in the air it is out of reach (watch its shadow): it
  //   circles; it folds its wings and DIVES, talons first, at where you stand (the shadow tightens first),
  //   and lands hard, open for a moment; it throws volleys of feathers; it carries up a stone and drops it.
  //   Below half: it screams up whirlwinds that roam the court, and drops stones more often.
  //   Below a quarter: it chains dives, three at a time.
  ST.ionui = { hp: 1200, r: 18, mat: "flesh", kb: 0, boss: true, big: 30, name: "ʻIO-NUI, HAWK OF THE SUMMIT", colors: [PAL.css(PAL.R.koa[2]), PAL.css(PAL.R.kapa[3]), PAL.css(PAL.R.sun[4])] };
  E.SETUP.ionui = (e) => {
    e.z = 0; e.flap = 0; e.flapPh = 0; e.wings = 0; e.tilt = 0; e.tiltT = 1; e.cd = 1.5; e.hitSet = {}; e.phase = 1; e.acts = 0; e.carry = 0;
    e.state = "stalk"; e.home = { x: e.x, y: e.y };
  };
  const airZ = 74;
  AI.ionui = function (e, dt, t, P, L, api, d, live) {
    if (e.enter === "swoop" && !e.swoopInit) { e.swoopInit = 1; e.z = 230; e.state = "arrive"; e.st = 0; }
    const toP = Math.atan2(P.y - e.y, P.x - e.x), R0 = L.arena && L.arena.rect;
    const ph = e.hp / e.max < 0.25 ? 3 : e.hp / e.max < 0.55 ? 2 : 1;
    if (ph > e.phase) { e.phase = ph; if (e.z < 10) { e.state = "screech"; e.st = 0; e.windCall = ph >= 2; sfx(api, "hawkScream"); } else e.windCall = true; }
    e.cd -= dt; e.moving = false; e.armor = 1;
    e.untouchable = e.z > 24;
    // the head, cocked this way and that in quick jerks (a bird looking at you with one eye, then the other)
    e.tiltT -= dt; if (e.tiltT <= 0) { e.tilt = [-1, 0, 1, 1, -1][(Math.random() * 5) | 0]; e.tiltT = rnd(0.4, 1.4); }
    const air = (zt, k) => { e.z += (zt - e.z) * Math.min(1, dt * (k || 3)); };
    const flapping = (rate) => { e.flapPh += dt * rate; e.flap = Math.sin(e.flapPh); };
    const inCourt = (x, y) => !R0 || (x > R0[0] * 32 + 30 && x < R0[2] * 32 + 2 && y > R0[1] * 32 + 30 && y < R0[3] * 32 + 2);
    const st = e.state;
    if (st === "arrive") {
      // down out of the sky onto the altar, wings wide
      e.wings = 1; flapping(6); air(0, 2.2);
      if (e.z < 2) { e.z = 0; e.state = "screech"; e.st = 0; Combat.shake = Math.min(1, Combat.shake + 0.4); sfx(api, "hawkScream"); for (let k = 0; k < 16; k++) Combat.addPart({ x: e.x + rnd(-30, 30), y: e.y + rnd(-6, 6), vx: rnd(-70, 70), vy: rnd(-30, 5), g: 40, life: 0.8, col: PAL.css(PAL.R.sand[2]), size: 2, kind: "smoke" }); }
      return;
    }
    if (st === "screech") {
      // head thrown back, beak wide, wings half open: and (below half) the wind answers
      e.wings = 0.55; e.face = Math.cos(toP) >= 0 ? 1 : -1;
      if (e.windCall && e.st > 0.5) {
        e.windCall = false;
        const n = e.phase >= 3 ? 3 : 2;
        for (let k = 0; k < n; k++) { const a = rnd(0, TAU), r = rnd(80, 150), x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r * 0.6; const a2 = a + rnd(1.5, 3), x2 = e.x + Math.cos(a2) * r, y2 = e.y + Math.sin(a2) * r * 0.6; L.fx.push({ kind: "twister", x: inCourt(x, y) ? x : e.x, y: inCourt(x, y) ? y : e.y + 40, x2: inCourt(x2, y2) ? x2 : P.x, y2: inCourt(x2, y2) ? y2 : P.y, t: 0, dur: 9, R: 15, dmg: 1 }); }
        sfx(api, "whoosh");
      }
      if (e.st > 1.1) { e.state = "stalk"; e.st = 0; e.cd = 0.6; }
      return;
    }
    if (st === "stalk") {
      // hops after you (birds on the ground hop), stops, cocks its head; preens if you keep away
      e.wings = Math.max(0, e.wings - dt * 2); e.flap = 0; e.face = Math.cos(toP) >= 0 ? 1 : -1;
      const hopU = (e.st % 0.55) / 0.55;
      if (d > 50 && hopU < 0.35) { e.moving = tryMove(e, Math.cos(toP) * 120 * dt, Math.sin(toP) * 120 * dt); e.z = Math.sin((hopU / 0.35) * Math.PI) * 5; } else e.z = 0;
      if (e.cd <= 0) {
        e.acts++;
        const r = Math.random();
        if (e.acts > 2 + (e.phase === 1 ? 1 : 0) && r < 0.7) { e.state = "takeoff"; e.st = 0; e.acts = 0; sfx(api, "wingBeat"); }
        else if (d < 56) { e.state = "windPeck"; e.st = 0; e.aim = toP; sfx(api, "hawkCry"); }
        else if (d < 150) { e.state = "windBuffet"; e.st = 0; e.aim = toP; sfx(api, "hawkCry"); }
        else { e.state = "takeoff"; e.st = 0; e.acts = 0; sfx(api, "wingBeat"); }
      }
    } else if (st === "windPeck") {
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 6); e.face = Math.cos(e.aim) >= 0 ? 1 : -1;
      if (e.st > 0.42) { e.state = "peck"; e.st = 0; e.hitSet = {}; tryMove(e, Math.cos(e.aim) * 18, Math.sin(e.aim) * 18); sfx(api, "whoosh"); }
    } else if (st === "peck") {
      if (e.st < 0.15) lib4().hitAny(e, e.x + Math.cos(e.aim) * 30, e.y - 14 + Math.sin(e.aim) * 18, 18, 2, e.hitSet, "beak");
      if (e.st > 0.4) { e.state = Math.random() < 0.35 && e.phase >= 2 ? "windPeck" : "stalk"; e.st = 0; e.aim = toP; e.cd = rnd(0.7, 1.2); }
    } else if (st === "windBuffet") {
      // wings up and wide, the body rearing back
      e.wings = Math.min(1, e.st / 0.4); e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 4); e.face = Math.cos(e.aim) >= 0 ? 1 : -1;
      if (e.st > 0.6) { e.state = "buffet"; e.st = 0; e.hitSet = {}; e.beats = 0; L.fx.push({ kind: "gust", x: e.x, y: e.y - 4, x2: e.x + Math.cos(e.aim) * 10, y2: e.y + Math.sin(e.aim) * 10, t: 0, dur: 1.0, R: 150, dmg: 1 }); sfx(api, "wingBeat"); }
    } else if (st === "buffet") {
      flapping(14); e.wings = 1;
      if (e.st > 1.0) { e.state = "stalk"; e.st = 0; e.cd = rnd(0.8, 1.3); e.wings = 0.6; }
    } else if (st === "takeoff") {
      // three great beats and it's up
      e.wings = 1; flapping(11); air(airZ, 2.6);
      if (e.st > 0.9) { e.state = "circle"; e.st = 0; e.cA = Math.atan2(e.y - P.y, e.x - P.x); e.cd = rnd(1.0, 1.8); e.dives = 0; }
    } else if (st === "circle") {
      // high over the court, wheeling round you; the shadow sweeps the stones
      e.wings = 1; flapping(4); air(airZ, 2);
      e.cA += dt * 1.1; const tx = P.x + Math.cos(e.cA) * 110, ty = P.y + Math.sin(e.cA) * 70;
      const nx = e.x + (tx - e.x) * Math.min(1, dt * 1.8), ny = e.y + (ty - e.y) * Math.min(1, dt * 1.8);
      if (inCourt(nx, ny)) { e.face = nx > e.x ? 1 : -1; e.x = nx; e.y = ny; }
      if (e.cd <= 0) {
        const r = Math.random();
        if (e.windCall) { e.state = "landing"; e.st = 0; }
        else if (r < 0.48 || e.dives > 0) { e.state = "windDive"; e.st = 0; e.lock = { x: P.x, y: P.y }; sfx(api, "hawkScream"); }
        else if (r < 0.75) { e.state = "volley"; e.st = 0; e.vol = 0; }
        else if (e.phase >= 2 || r < 0.85) { e.state = "boulder"; e.st = 0; e.carry = 1; sfx(api, "wingBeat"); }
        else { e.state = "landing"; e.st = 0; }
      }
    } else if (st === "windDive") {
      // it hangs, wings folding, and the shadow tightens on where you stand
      e.wings = 1 - Math.min(1, e.st / 0.6) * 0.8; flapping(8); air(airZ + 14, 3);
      const trackT = e.phase >= 3 ? 0.35 : 0.55;
      if (e.st < trackT) { e.lock.x += (P.x - e.lock.x) * Math.min(1, dt * 6); e.lock.y += (P.y - e.lock.y) * Math.min(1, dt * 6); }
      if (e.st > (e.phase >= 3 ? 0.62 : 0.85)) { e.state = "dive"; e.st = 0; e.hitSet = {}; e.from = { x: e.x, y: e.y, z: e.z }; sfx(api, "whoosh"); }
    } else if (st === "dive") {
      const u = Math.min(1, e.st / 0.34), k = u * u;
      e.wings = 0; e.x = e.from.x + (e.lock.x - e.from.x) * k; e.y = e.from.y + (e.lock.y - e.from.y) * k; e.z = e.from.z * (1 - k); e.face = e.lock.x >= e.from.x ? 1 : -1;
      if (u >= 1) {
        e.z = 0; lib4().hitAny(e, e.x, e.y - 8, 26, 2, e.hitSet, "talons");
        L.fx.push({ kind: "quake", x: e.x, y: e.y + 2, t: 0, dur: 0.45, R: 46, dmg: 1 }); Combat.shake = Math.min(1, Combat.shake + 0.4); sfx(api, "stone");
        e.dives++;
        if (e.phase >= 3 && e.dives < 3) { e.state = "redive"; e.st = 0; }
        else { e.state = "mantle"; e.st = 0; }
      }
    } else if (st === "redive") {
      // straight back up for the next one
      e.wings = 1; flapping(14); air(airZ, 5);
      if (e.st > 0.5) { e.state = "windDive"; e.st = 0.2; e.lock = { x: P.x, y: P.y }; sfx(api, "hawkCry"); }
    } else if (st === "mantle") {
      // landed hard on its kill: wings spread over the ground, head down. Open to blows
      e.armor = 1.4; e.wings = 0.75; e.z = 0;
      if (e.st > 1.15) { e.state = "stalk"; e.st = 0; e.cd = rnd(0.4, 0.9); e.dives = 0; }
    } else if (st === "volley") {
      // from the air: fans of flight feathers, edged like knives
      e.wings = 1; flapping(7); air(airZ, 2);
      if (e.st > 0.35 + e.vol * 0.45 && e.vol < (e.phase >= 2 ? 3 : 2)) {
        const a0 = Math.atan2(P.y - 10 - (e.y - e.z), P.x - e.x), n = e.phase >= 2 ? 7 : 5;
        for (let k = 0; k < n; k++) { const a = a0 + (k - (n - 1) / 2) * 0.17; L.shots.push({ kind: "iofeather", x: e.x, y: e.y - e.z * 0.6, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, t: 0, life: 2.2, r: 6, dmg: 1 }); }
        e.vol++; sfx(api, "wingBeat");
      }
      if (e.st > 1.6) { e.state = "circle"; e.st = 0; e.cd = rnd(0.8, 1.4); }
    } else if (st === "boulder") {
      // up with a stone in its talons, over you, and let go
      e.wings = 1; flapping(9); air(airZ + 10, 2);
      const tx = P.x, ty = P.y - 10; e.x += (tx - e.x) * Math.min(1, dt * 2.5); e.y += (ty - e.y) * Math.min(1, dt * 2.5);
      if (e.st > 1.0 && e.carry) { e.carry = 0; L.fx.push({ kind: "rock", x: P.x + (P.vx || 0) * 0.3, y: P.y + (P.vy || 0) * 0.3, t: 0, dur: 0.95, R: 22, dmg: 2 }); sfx(api, "throw"); }
      if (e.st > 1.6) { e.state = "circle"; e.st = 0; e.cd = rnd(0.6, 1.2); }
    } else if (st === "landing") {
      // down to a clear spot on the court, a little way from you
      e.wings = 1; flapping(6);
      if (!e.landAt) { for (let k = 0; k < 16; k++) { const a = rnd(0, TAU), r = rnd(90, 140), x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r * 0.7; if (inCourt(x, y) && Level.walkable(x, y) && !Level.solidAt(x, y)) { e.landAt = { x, y }; break; } } if (!e.landAt) e.landAt = { x: e.home.x, y: e.home.y }; }
      e.x += (e.landAt.x - e.x) * Math.min(1, dt * 3); e.y += (e.landAt.y - e.y) * Math.min(1, dt * 3); air(0, 2.5);
      if (e.z < 2) { e.z = 0; e.landAt = null; e.state = e.windCall ? "screech" : "stalk"; e.st = 0; e.cd = 0.5; Combat.shake = Math.min(1, Combat.shake + 0.15); if (e.windCall) sfx(api, "hawkScream"); }
    }
  };
  // ---- the wind it throws, the whirlwinds it calls, its feathers
  E.FX.gust = {
    hit(r, q, t, key) {
      r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.1 || r.t > 0.7) return;
      const a = Math.atan2(r.y2 - r.y, r.x2 - r.x), dx = q.x - r.x, dy = (q.y - r.y) / 0.8, dd = Math.hypot(dx, dy), front = (r.t - 0.1) / 0.6 * r.R;
      if (dd < front && dd > front - 40 && Math.cos(Math.atan2(dy, dx) - a) > 0.72 && q._api.hurt(r.dmg || 1, r.x, r.y, "wind")) r.hits[key] = 1;
    },
    draw(ctx, r, ox, oy, t) {
      const a = Math.atan2(r.y2 - r.y, r.x2 - r.x), u = r.t / r.dur, front = Math.min(1, r.t / 0.7) * r.R, c = PAL.css, SA = PAL.R.sand;
      for (let k = 0; k < 46; k++) {
        const aa = a + (K.hash2(k, 1, 9) - 0.5) * 1.4, dd = front * (0.3 + K.hash2(k, 2, 9) * 0.7), len = 6 + K.hash2(k, 3, 9) * 10;
        const x = r.x + Math.cos(aa) * dd - ox, y = r.y + Math.sin(aa) * dd * 0.8 - oy - 6;
        ctx.globalAlpha = (1 - u) * 0.8; ctx.fillStyle = k % 3 ? "#fafefc" : c(SA[3]);
        for (let s2 = 0; s2 < len; s2 += 2) ctx.fillRect(Math.round(x - Math.cos(aa) * s2), Math.round(y - Math.sin(aa) * s2 * 0.8), 1, 1);
      }
      ctx.globalAlpha = 1;
    },
  };
  E.FX.twister = {
    pos(r, t) { const u = (r.t / r.dur), w = Math.sin(r.t * 1.3 + r.x * 0.01) * 30; const ang = Math.atan2(r.y2 - r.y, r.x2 - r.x); const k = 0.5 - 0.5 * Math.cos(u * Math.PI * 2); return { x: r.x + (r.x2 - r.x) * k - Math.sin(ang) * w, y: r.y + (r.y2 - r.y) * k + Math.cos(ang) * w * 0.6 }; },
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (r.t < 0.6 || r.t > r.dur - 0.6 || t - (r.hitT[key] ?? -9) < 1.0) return; const p = E.FX.twister.pos(r, t); if (Math.hypot(q.x - p.x, (q.y - p.y) / 0.7) < r.R && q._api.hurt(r.dmg || 1, p.x + 6, p.y, "whirlwind")) r.hitT[key] = t; },
    draw(ctx, r, ox, oy, t) {
      const p = E.FX.twister.pos(r, t), grow = Math.min(1, r.t / 0.6, (r.dur - r.t) / 0.6), X = p.x - ox, Y = p.y - oy, c = PAL.css, SA = PAL.R.sand, KO = PAL.R.koa;
      ctx.fillStyle = "rgba(10,12,16,0.25)"; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), 14 * grow, 4 * grow, 0, 0, TAU); ctx.fill();
      for (let k = 0; k < 70; k++) {
        const h = (k / 70) * 64 * grow, rad = (4 + h * 0.28) * grow, a = t * 9 + k * 0.9 - h * 0.08, x = X + Math.cos(a) * rad + Math.sin(h * 0.08 + t * 2) * 3, y = Y - h + Math.sin(a) * rad * 0.3;
        ctx.fillStyle = k % 9 === 0 ? c(KO[3]) : Math.sin(a) > 0 ? c(SA[3]) : c(SA[1]); ctx.globalAlpha = 0.85 * grow; ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
      }
      ctx.globalAlpha = 1;
    },
  };
  E.SHOT_DRAW.iofeather = (ctx, s, x, y) => {
    const a = Math.atan2(s.vy || 0, s.vx || 1), ca = Math.cos(a), sa = Math.sin(a), KO = PAL.R.koa, KP = PAL.R.kapa, c = PAL.css;
    for (let k = -5; k <= 5; k++) {
      const px = Math.round(x + ca * k), py = Math.round(y + sa * k), w = k > 3 ? 0 : k < -3 ? 1 : 2;
      ctx.fillStyle = c(PAL.INK); ctx.fillRect(px - Math.round(sa * (w + 1)), py + Math.round(ca * (w + 1)), 1, 1); ctx.fillRect(px + Math.round(sa * (w + 1)), py - Math.round(ca * (w + 1)), 1, 1);
      for (let j = -w; j <= w; j++) { ctx.fillStyle = c(j === 0 ? KP[3] : (k + 10) % 3 === 0 ? KO[1] : j < 0 ? KO[4] : KO[2]); ctx.fillRect(px - Math.round(sa * j), py + Math.round(ca * j), 1, 1); }
    }
  };
  // ---- how it is drawn: on the ground side-on (folded, mantling, or rearing with its wings up); in the air
  // seen from below and in front, wings spread and beating, or folded back into a dive
  const IW = 260, IH = 236, IFX = 130, IFY = 226, SC = 1.8;
  const Pp = (x, y) => [IFX + x * SC, IFY + y * SC];
  // one wing, spread from the shoulder: an arm of coverts in scalloped rows, a hand of long splayed
  // primaries barred pale. side -1/1; spread 0..1; flap -1..1 (up..down); (all in the hawk's own units)
  function wing(B, side, spread, flap, sh, KO, KP) {
    const [sx, sy] = Pp(side * 5, sh), span = (14 + spread * 38) * SC, lift = -flap * 15 * spread * SC;
    const wx = sx + side * span * 0.52, wy = sy - 7 * spread * SC + lift * 0.55, tx = sx + side * span, ty = sy - 1 * SC + lift + 5 * (1 - spread) * SC;
    F.poly(B, [[sx, sy - 4 * SC], [wx, wy - 3 * SC], [tx, ty], [tx - side * 5 * SC, ty + 6 * SC], [wx, wy + (12 + spread * 3) * SC], [sx + side * 3 * SC, sy + 12 * SC]],
      (x, y) => { const al = Math.abs(x - sx) / Math.max(1, span), dy = y - (sy + (wy - sy) * Math.min(1, al / 0.52)); return al > 0.6 ? KO[1] : dy < -1 * SC ? KO[4] : dy < 4 * SC ? KO[3] : KO[2]; }, F.INK);
    for (let k = 0; k < 6; k++) {
      const a = Math.atan2(ty - wy, tx - wx) + (k - 2) * 0.15 * side + 0.25 * side, len = (11 + spread * 11 - Math.abs(k - 2) * 1.6) * SC, bx = wx + (tx - wx) * 0.45 + side * k * 1.2 * SC, by = wy + (3 + k * 2.4) * SC;
      F.cap(B, bx, by, bx + Math.cos(a) * len, by + Math.sin(a) * len, 1.9 * SC * 0.8, 0.7, KO, 1);
      for (let q = 4; q < len - 2; q += 4) F.put(B, bx + Math.cos(a) * q, by + Math.sin(a) * q, KO[4]);
    }
    for (let row = 0; row < 3; row++) for (let k = 1; k < 7; k++) { const u = k / 7, x = sx + (wx - sx) * u, y = sy + (wy - sy) * u + (1 + row * 3.6) * SC; F.rect(B, x, y, 2, 1, row === 0 ? KP[3] : KO[4]); F.put(B, x + side * 2, y + 1, KO[1]); }
  }
  function paintHawk(e, B, t) {
    const KO = F.ramp("koa"), KP = F.ramp("kapa"), OB = F.ramp("obsidian"), U = F.ramp("sun"), BO = F.ramp("bone"), HB = F.ramp("hibiscus");
    const st = e.state, z = e.z || 0, air = z > 8 || st === "arrive" || st === "takeoff" || st === "circle" || st === "windDive" || st === "volley" || st === "boulder" || st === "landing" || st === "redive";
    const spread = e.wings || 0, flap = e.flap || 0, scream = st === "screech" || (st === "windDive" && e.st < 0.3);
    const ell = (x, y, rx, ry, ramp, b, o) => { const [X, Y] = Pp(x, y); F.ell(B, X, Y, rx * SC, ry * SC, ramp, b, o); };
    const poly = (pts, c) => F.poly(B, pts.map(([x, y]) => Pp(x, y)), c, F.INK);
    const limb = (pts, rads, ramp, b) => F.limb(B, pts.map(([x, y]) => Pp(x, y)), rads.map((r) => r * SC), ramp, b);
    const talons = (x, y, open) => { const [X, Y] = Pp(x, y); for (let k = -1; k <= 1; k++) { F.line(B, X, Y, X + k * (open ? 4 : 2.5), Y + (open ? 5 : 4), OB[0], 2); } F.line(B, X, Y, X - 1, Y - 3, OB[0], 2); };
    if (air && st !== "dive") {
      // from below and in front: barred pale breast, wings wide and beating, the tail fanned, feet tucked or open
      wing(B, -1, spread, flap, -28, KO, KP); wing(B, 1, spread, flap, -28, KO, KP);
      poly([[-4, -14], [4, -14], [10, -1], [0, 1], [-10, -1]], (x, y) => ((((y - IFY) / SC) | 0) % 3 === 0 ? KO[1] : (x & 3) === 0 ? KO[2] : KO[3]));
      ell(0, -22, 8, 11, BO, 3);
      for (let y = -30; y <= -14; y += 3) for (let x = -5; x <= 5; x += 2.5) { const [X, Y] = Pp(x + ((y / 3) & 1), y); if (F.get(B, X, Y) !== F.INK) F.rect(B, X, Y, 2, 1, KO[3]); }
      ell(0, -36, 6, 5.5, KO, 3);
      ell(0, -34, 3.6, 2.6, BO, 4, { ink: false });
      { const [X, Y] = Pp(0, -37); F.rect(B, X - 6, Y, 3, 2, U[4]); F.rect(B, X + 4, Y, 3, 2, U[4]); F.put(B, X - 5, Y, OB[0]); F.put(B, X + 5, Y, OB[0]); F.rect(B, X - 7, Y - 1, 5, 1, KO[0]); F.rect(B, X + 3, Y - 1, 5, 1, KO[0]); }
      { const [X, Y] = Pp(0, -34); F.cap(B, X, Y, X, Y + 6, 2.6, 1, OB, 3); F.put(B, X, Y - 1, U[4]); }
      const open = st === "landing" || st === "arrive" || st === "boulder";
      for (const s2 of [-1, 1]) { limb([[s2 * 3, -15], [s2 * 4, open ? -7 : -11]], [2, 1.2], U, 4); talons(s2 * 4, open ? -7 : -11, open); }
      if (e.carry) ell(0, -4, 6, 4.5, F.ramp("ruin"), 3);
      return;
    }
    if (st === "dive") {
      // folded into a dart: wings swept back up in a V, head down, talons thrown forward
      for (const s2 of [-1, 1]) poly([[s2 * 4, -26], [s2 * 15, -52], [s2 * 9, -54], [s2 * 2, -34]], (x, y) => (y < Pp(0, -44)[1] ? KO[1] : KO[2]));
      ell(0, -22, 7.5, 10, BO, 3);
      ell(0, -10, 5, 5, KO, 3);
      { const [X, Y] = Pp(0, -10); F.rect(B, X - 5, Y - 2, 3, 2, U[5]); F.rect(B, X + 3, Y - 2, 3, 2, U[5]); F.cap(B, X, Y + 2, X, Y + 8, 2.4, 1, OB, 3); }
      for (const s2 of [-1, 1]) { limb([[s2 * 4, -14], [s2 * 7, -3]], [2, 1.3], U, 4); talons(s2 * 7, -3, true); }
      return;
    }
    // ---- on the ground, side-on (facing right)
    const bob = st === "stalk" && e.moving ? -Math.abs(Math.sin(t * 12)) * 1.5 : 0, rear = st === "windBuffet" || st === "buffet" ? 1 : st === "screech" ? 0.6 : 0;
    const lean = st === "windPeck" ? -0.25 : st === "peck" ? 0.55 : st === "mantle" ? 0.45 : -0.15 * rear;
    const by = bob / SC, hop = (e.z || 0) / SC;
    // the wings when they're open: raised and spread (rearing, beating), or draped over the ground (mantling)
    if (spread > 0.15) {
      const low = st === "mantle" ? 8 : -4, fl2 = st === "buffet" ? Math.sin(e.flapPh) : st === "mantle" ? 0.9 : -0.4;
      wing(B, -1, spread, fl2, -30 + low + by, KO, KP); wing(B, 1, spread * 0.8, fl2, -30 + low + by, KO, KP);
    }
    // the tail: a broad fan, barred dark and pale, angled down behind
    poly([[-7, -19 + by], [-3, -13 + by], [-20, 0], [-29, -7]], (x, y) => { const d = Math.hypot(x - Pp(-5, -16)[0], y - Pp(-5, -16)[1]) / SC; return ((d / 3.4) | 0) % 2 ? KO[2] : KO[4]; });
    { const a = Pp(-5, -16 + by), b = Pp(-24, -3); F.line(B, a[0], a[1], b[0], b[1], KO[1]); }
    // the legs: feathered trousers, then yellow scaled shanks, black talons gripping the stone
    for (const s2 of [0, 1]) { ell(1 + s2 * 3, -12 + by, 4, 5, KO, s2 ? 3 : 2); limb([[1.5 + s2 * 3, -8 + by], [2 + s2 * 3, -1 - hop]], [1.5, 1.3], U, s2 ? 4 : 3); talons(2 + s2 * 3, -1 - hop, false); }
    // the body: deep chest upright, pale and streaked in front, dark brown behind
    ell(0, -21 + by, 11, 13, KO, 2, { rot: lean * 0.5 });
    ell(4 + lean * 5, -20 + by, 7, 10.5, BO, 3, { rot: lean * 0.5, ink: false });
    for (let y = -28; y <= -12; y += 2.5) for (let x = 1; x <= 9; x += 2.5) { const [X, Y] = Pp(x + lean * 5 + ((y * 0.4) | 0) % 2, y + by); const c = F.get(B, X, Y); if (c && c !== F.INK && c !== KO[2] && c !== KO[3] && c !== KO[1]) F.rect(B, X, Y, 1, 2, KO[3]); }
    // the folded wing over the flank: scalloped rows of coverts, the long primaries crossing above the tail
    if (spread < 0.4) {
      ell(-3, -21 + by, 8, 11, KO, 2, { rot: -0.35 + lean * 0.4 });
      for (let row = 0; row < 5; row++) for (let k = -2; k <= 1; k++) { const [X, Y] = Pp(-4 + k * 2.6 + row * 0.6, -28 + row * 3.4 + Math.abs(k) * 0.8 + by); if (F.get(B, X, Y) !== F.INK) { F.rect(B, X, Y, 3, 1, row < 2 ? KO[4] : KO[3]); F.put(B, X + 1, Y + 1, KO[1]); } }
      limb([[-7, -12 + by], [-21, -5]], [2.6, 1], KO, 1);
    }
    // the head and neck: dark crown, pale cheek, a yellow eye under a hard brow, the hooked black beak
    const tilt = e.tilt || 0, hx = 6 + lean * 13 + tilt * 0.5, hy = -36 + lean * 7 + (scream ? -3 : 0) + by;
    limb([[2, -30 + by], [hx - 1, hy + 3]], [5, 4.4], KO, 2);
    ell(hx, hy, 6.5, 6, KO, 2, { rot: scream ? -0.5 : tilt * 0.22 });
    ell(hx + 1.6, hy + 2, 3.8, 3, BO, 3, { ink: false });
    const [ex, ey] = Pp(hx + 2.3, hy - 1 + tilt * 0.4);
    F.rect(B, ex - 1, ey - 1, 5, 4, U[4]); F.rect(B, ex, ey, 3, 2, OB[0]); F.put(B, ex, ey, PAL.pk([255, 255, 255])); F.rect(B, ex - 2, ey - 2, 7, 1, KO[0]); F.rect(B, ex - 1, ey - 3, 5, 1, KO[1]);
    // the beak: yellow cere, then a heavy black hook (open, a red throat, to scream)
    const ba = scream ? -0.65 : st === "peck" ? 0.25 : 0.12, [bx0, by0] = Pp(hx + 5.6, hy + 0.6);
    F.rect(B, bx0 - 2, by0 - 2, 3, 3, U[4]);
    F.cap(B, bx0 + 1, by0, bx0 + 1 + Math.cos(ba) * 9, by0 + Math.sin(ba) * 9 + 3, 3.2, 1, OB, 3);
    F.put(B, bx0 + 2, by0 - 1, OB[5]);
    if (scream) { F.cap(B, bx0, by0 + 4, bx0 + 8, by0 + 8, 1.8, 0.8, OB, 2); F.line(B, bx0, by0 + 2, bx0 + 7, by0 + 5, HB[2], 2); }
  }
  E.DRAW.ionui = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy, z = e.enter === "swoop" && !e.swoopInit && !e.net ? 230 : e.z || 0, B = e._fb || (e._fb = F.buf(IW, IH));
    // the shadow on the court: wide while it is high, tightening and darkening before a dive
    const diving = e.state === "windDive" || e.state === "dive";
    const sx = diving && e.lock ? e.lock.x - ox : x, sy = diving && e.lock ? e.lock.y - oy : y;
    const spread = 0.4 + (e.wings || 0) * 0.6, high = Math.min(1, z / 90);
    F.shadow(ctx, diving ? sx : x, diving ? sy : y, (diving ? 30 : 26 + spread * 50 * high), diving ? 9 : 7 + high * 5, diving ? 0.25 + Math.min(0.35, e.st) : 0.3 - high * 0.12);
    if (e.state === "windDive" && e.lock) { const u = Math.min(1, e.st / 0.8); ctx.strokeStyle = `rgba(255,${150 + 100 * Math.sin(t * 30) | 0},90,0.85)`; ctx.beginPath(); ctx.ellipse(Math.round(sx) + 0.5, Math.round(sy) + 0.5, 30 - u * 12, 11 - u * 4, 0, 0, TAU); ctx.stroke(); }
    F.figure(e, ctx, x, y - z, B, IFX, IFY, e.face || 1, fl, (B2) => paintHawk(e, B2, t));
    if (e.state === "windPeck" || e.state === "windBuffet") telegraph(ctx, x, y - 118, t);
  };
  E.NET.ionui = {
    ser: (q, o) => { o.z = r1(q.z); o.wg = r2(q.wings); o.fp = r2(q.flapPh); o.tl = q.tilt; o.cr = q.carry; if (q.lock) o.lk = [r1(q.lock.x), r1(q.lock.y)]; },
    app: (e, o) => { e.nz = o.z; e.wings = o.wg; e.flapPh = o.fp; e.flap = Math.sin(o.fp || 0); e.tilt = o.tl; e.carry = o.cr; e.lock = o.lk ? { x: o.lk[0], y: o.lk[1] } : null; },
    tick: (e, dt) => { if (e.nz !== undefined) e.z = (e.z || 0) + (e.nz - (e.z || 0)) * Math.min(1, dt * 14); },
  };
})();
