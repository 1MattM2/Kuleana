// Creatures of the Great Heiau's outside (Zone 3, level 2).
//
//   kahuli - Kāhuli, the giant tree snail. The islands' tree snails (Achatinella) are jewels: glossy cones
//            banded in lemon, chocolate, cream and black, each one different. This one is the size of a
//            boar and clings to the temple's faces and the pass's cliffs, low down, just over your head,
//            hanging head-up like a snail on a trunk. It creeps on the rock, and the moment it sees you it
//            starts on you: it spits globs of slime that land as sticky pools (they slow you, and the splash stings),
//            and when it has a line on you it pulls into its shell, lets go, and comes down the stairs as a
//            rolling, ricocheting shell. After a roll it lies upside down, dizzy, its foot waving: hit it
//            then. On the ground it creeps after you trailing slime and rasps with its mouth.
(function () {
  const E = window.Enemies, F = window.Folk, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2;
  const { rnd, tryMove, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const lib4 = () => E.lib4;
  // slime on the ground slows whoever wades through it
  const baseSlow = Level.slowAt;
  Level.slowAt = (x, y) => {
    let s = baseSlow(x, y); const L = Level.cur;
    if (L && L.fx) for (const r of L.fx) if (r.kind === "slime" && r.t < r.dur - 0.3 && Math.hypot(x - r.x, (y - r.y) / 0.7) < r.R) { s = Math.min(s, 0.55); break; }
    return s;
  };
  E.FX.slime = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (!r.splash || r.t > 0.12 || r.hits[key]) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R * 0.7 && q._api.hurt(1, r.x, r.y, "slime")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const life = Math.min(1, r.t / 0.12, (r.dur - r.t) / 0.8), X = r.x - ox, Y = r.y - oy, R = r.R * life, c = PAL.css, ST2 = PAL.R.stone, HZ = PAL.R.haze;
      ctx.globalAlpha = 0.75;
      for (let k = 0; k < 40; k++) { const a = k * 2.39996, rr = R * Math.sqrt((k + 0.5) / 40); ctx.fillStyle = c(k % 7 === 0 ? ST2[5] : k % 3 ? HZ[5] : HZ[4]); ctx.fillRect(Math.round(X + Math.cos(a) * rr), Math.round(Y + Math.sin(a) * rr * 0.6), 2, 1); }
      ctx.globalAlpha = 1;
      // a glint that slides over it
      const g = (t * 0.7 + r.x * 0.01) % 1; ctx.fillStyle = "#fafefc"; ctx.fillRect(Math.round(X - R * 0.5 + g * R), Math.round(Y - R * 0.2), 2, 1);
      if (r.splash && r.t < 0.2) for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, d = r.t * 120; ctx.fillStyle = c(HZ[5]); ctx.fillRect(Math.round(X + Math.cos(a) * d), Math.round(Y + Math.sin(a) * d * 0.6 - d * 0.3), 2, 2); }
    },
  };
  E.SHOT_TICK.slimeGlob = (s, L, dt) => { s.h = (s.h || 0) + (s.vh || 0) * dt; s.vh = (s.vh || 0) - 340 * dt; if (s.h <= 0 && s.t > 0.1) { s.dead = true; L.fx.push({ kind: "slime", x: s.x, y: s.y, t: 0, dur: 5, R: 20, splash: 1 }); return true; } return false; };
  E.SHOT_END.slimeGlob = (s, L) => { L.fx.push({ kind: "slime", x: s.x, y: s.y, t: 0, dur: 5, R: 20, splash: 1 }); };
  E.SHOT_DRAW.slimeGlob = (ctx, s, x, y) => {
    const X = Math.round(x), Y = Math.round(y - (s.h || 0)), HZ = PAL.R.haze, c = PAL.css;
    ctx.fillStyle = "rgba(10,12,16,0.3)"; ctx.fillRect(Math.round(x) - 2, Math.round(y), 5, 2);
    ctx.fillStyle = c(PAL.INK); ctx.fillRect(X - 3, Y - 3, 7, 6); ctx.fillStyle = c(HZ[4]); ctx.fillRect(X - 2, Y - 2, 5, 4); ctx.fillStyle = c(HZ[5]); ctx.fillRect(X - 2, Y - 2, 2, 2); ctx.fillStyle = "#fafefc"; ctx.fillRect(X - 1, Y - 2, 1, 1);
  };

  ST.kahuli = { hp: 85, r: 10, mat: "stone", kb: 40, barY: 34, colors: [PAL.css(PAL.R.sun[4]), PAL.css(PAL.R.koa[2]), PAL.css(PAL.R.kapa[3])] };
  E.SETUP.kahuli = (e, L) => {
    e.cd = rnd(1, 2.2); e.hitSet = {}; e.ext = 1; e.spin = 0; e.spits = 0; e.slimeT = 0; e.v = (e.seed * 7) % 3 | 0; e.z = 0;
    const tl = L && L.terr ? L.terr[(Math.round(e.y) | 0) * L.W + (Math.round(e.x) | 0)] : 0;
    e.onWall = tl === 1; if (e.onWall) { e.fly = true; e.state = "wall"; }
    e.dir = Math.random() < 0.5 ? -1 : 1;
  };
  const WALL_H = 16;     // how high on the face it clings: low, within reach of a spear
  function nearWall(e) {
    const ff = lib4().faceFoot;
    for (let dy = 8; dy < 90; dy += 4) for (const dx of [0, -16, 16, -32, 32]) { const x = e.x + dx, y = e.y - dy; if (Level.tileAt(x, y) === 1) { const f = ff(x, y + 1); if (f !== null) return { x, y: f - WALL_H }; } }
    return null;
  }
  // where you will be by the time it gets there
  const lead = (e, P) => { const d = Math.hypot(P.x - e.x, P.y - e.y), k = Math.min(0.5, d / 200); return Math.atan2(P.y + (P.vy || 0) * k - e.y, P.x + (P.vx || 0) * k - e.x); };
  AI.kahuli = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x), ff = lib4().faceFoot;
    e.cd -= dt; e.moving = false; e.armor = 1;
    if (e.onWall) {
      e.fly = true; e.untouchable = false;
      const foot = ff(e.x, e.y);
      if (foot === null) { e.onWall = false; e.fly = false; e.state = "fall"; e.st = 0; e.fallY = e.y; e.fallTo = e.y + 30; return; }
      // it clings low on the face, on the near side of the rock, where a spear can reach it
      if (!e.wallH) { e.wallH = WALL_H; e.y = foot - WALL_H; }
      // it sees you from the wall (you are below it and in the open), and starts on you at once
      if (!e.alerted && P.y > e.y && Math.abs(P.x - e.x) < 190 && P.y - e.y < 170 && Level.sight(e.x, foot + 4, P.x, P.y - 6)) { e.alerted = true; e.cd = Math.min(e.cd, 0.5); }
      if (e.state === "wall" || e.state === "idle") {
        e.state = "wall"; e.ext = Math.min(1, e.ext + dt * 2);
        // a slow creep along the face, head up, the eye-stalks feeling the stone; it turns toward you
        if (e.alerted && Math.abs(P.x - e.x) > 26) e.dir = P.x > e.x ? 1 : -1;
        const sp = e.alerted ? 12 : 7, nx = e.x + e.dir * sp * dt, nf = ff(nx, e.y);
        if (nf !== null && Math.abs(nf - foot) < 30 && !(e.alerted && Math.abs(P.x - e.x) < 20)) { e.x = nx; e.y = nf - e.wallH; e.moving = true; e.face = e.dir; } else if (!e.alerted) e.dir = -e.dir;
        if (e.alerted && e.cd <= 0 && Math.abs(P.x - e.x) < 190 && P.y > e.y) {
          if (e.spits >= 2 || (Math.abs(P.x - e.x) < 50 && Math.random() < 0.6)) { e.state = "windFall"; e.st = 0; sfx(api, "squelch"); }
          else { e.state = "windSpit"; e.st = 0; sfx(api, "squelch"); }
        }
      } else if (e.state === "windSpit") {
        e.face = P.x > e.x ? 1 : -1;
        if (e.st > 0.6) {
          const tx = P.x + (P.vx || 0) * 0.45, ty = P.y + (P.vy || 0) * 0.45, T2 = 0.85, h0 = foot - e.y + 6;
          L.shots.push({ kind: "slimeGlob", x: e.x, y: foot + 2, vx: (tx - e.x) / T2, vy: (ty - foot - 2) / T2, h: h0, vh: (170 * T2 * T2 - h0) / T2, t: 0, life: 2.5, r: 0.01, dmg: 1 });
          e.spits++; e.state = "wall"; e.st = 0; e.cd = rnd(1.6, 2.4); sfx(api, "spit");
        }
      } else if (e.state === "windFall") {
        // it draws in, shell rocking on the rock, and lets go
        e.ext = Math.max(0, 1 - e.st / 0.4);
        if (e.st > 0.55) { e.onWall = false; e.fly = false; e.state = "fall"; e.st = 0; e.spits = 0; e.fallY = e.y; e.fallTo = foot + 10; e.aim = Math.atan2(P.y - foot, P.x - e.x); sfx(api, "whoosh"); }
      }
      return;
    }
    if (e.state === "fall") {
      // dropping off the face: a tumble to the foot of the rock, then straight into a roll
      const u = Math.min(1, e.st / 0.4); e.y = e.fallY + (e.fallTo - e.fallY) * u * u; e.spin += dt * 14; e.ext = 0; e.untouchable = u < 0.7;
      if (u >= 1) { e.untouchable = false; if (Level.solidAt(e.x, e.y)) { const [nx, ny] = lib4().freeNear(e.x, e.y); e.x = nx; e.y = ny; } Combat.shake = Math.min(1, Combat.shake + 0.1); e.state = "roll"; e.st = 0; e.bounces = 0; e.hitSet = {}; e.lock = false; e.aim = lead(e, P); sfx(api, "stone"); }
      return;
    }
    if (e.state === "roll") {
      // a rolling shell: fast, ricocheting off walls, bending a little toward you
      e.armor = 0.35; e.ext = 0;
      // it homes on where you are going until it is close, then it is committed: a dodge or a sidestep
      // at the last moment beats it, standing still does not
      if (!e.lock) { e.aim += angDiff(lead(e, P), e.aim) * Math.min(1, dt * 5); if (d < 70) e.lock = true; }
      const sp = 200 * Math.min(1, 0.5 + e.st * 2) * (e.bounces >= 3 ? Math.max(0.2, 1 - (e.st - e.bt) * 2) : 1);
      e.spin += dt * sp * 0.12 * (Math.cos(e.aim) >= 0 ? 1 : -1); e.face = Math.cos(e.aim) >= 0 ? 1 : -1;
      const mx = Math.cos(e.aim) * sp * dt, my = Math.sin(e.aim) * sp * dt;
      if (!tryMove(e, mx, my)) {
        // a wall: bounce off the way it came (whichever axis blocked)
        const bx = Level.solidAt(e.x + mx * 2, e.y) || !Level.walkable(e.x + mx * 2, e.y), by = Level.solidAt(e.x, e.y + my * 2) || !Level.walkable(e.x, e.y + my * 2);
        // off the wall and straight back at you
        const ref = Math.atan2(by ? -Math.sin(e.aim) : Math.sin(e.aim), bx ? -Math.cos(e.aim) : Math.cos(e.aim));
        e.aim = Math.cos(angDiff(lead(e, P), ref)) > -0.2 ? lead(e, P) : ref; e.lock = false;
        e.bounces++; e.hitSet = {}; Combat.shake = Math.min(1, Combat.shake + 0.08); sfx(api, "stone"); if (e.bounces === 3) e.bt = e.st;
      } else e.moving = true;
      for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; if (Math.hypot(q.x - e.x, q.y - e.y) < 15 && q._api.hurt(2, e.x, e.y, "shell")) e.hitSet[k] = 1; }
      if (e.st > 3 || (e.bounces >= 3 && e.st - e.bt > 0.45)) { e.state = "dizzy"; e.st = 0; sfx(api, "squelch"); }
      return;
    }
    if (e.state === "dizzy") {
      // upside down, foot waving in the air: open
      e.armor = 1.6; e.ext = 0.6; if (e.st > 1.5) { e.state = "hunt"; e.st = 0; e.cd = rnd(0.6, 1.2); e.acts = 0; }
      return;
    }
    if (!e.alerted) { e.state = "idle"; return; }
    if (e.state === "idle" || e.state === "hunt") {
      e.state = "hunt"; e.ext = Math.min(1, e.ext + dt * 2);
      if (d > 26) { e.moving = tryMove(e, Math.cos(toP) * 30 * dt, Math.sin(toP) * 30 * dt); e.face = Math.cos(toP) >= 0 ? 1 : -1; }
      e.slimeT -= dt; if (e.moving && e.slimeT <= 0) { e.slimeT = 0.55; L.fx.push({ kind: "slime", x: e.x - Math.cos(toP) * 8, y: e.y, t: 0, dur: 3.2, R: 10 }); }
      if (e.cd <= 0) {
        e.acts = (e.acts || 0) + 1;
        if (e.acts > 3) { const w = nearWall(e); if (w) { e.state = "climb"; e.st = 0; e.climbTo = w; return; } }
        if (d < 46) { e.state = "windRasp"; e.st = 0; e.aim = toP; sfx(api, "squelch"); }
        else if (d < 220 && Level.sight(e.x, e.y - 6, P.x, P.y - 6)) { e.state = "windRoll"; e.st = 0; e.aim = toP; sfx(api, "stoneGrind"); }
        else e.cd = 0.4;
      }
    } else if (e.state === "windRasp") {
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 5); e.face = Math.cos(e.aim) >= 0 ? 1 : -1; e.ext = 1 - Math.min(1, e.st / 0.4) * 0.3;
      if (e.st > 0.45) { e.state = "rasp"; e.st = 0; e.hitSet = {}; }
    } else if (e.state === "rasp") {
      // the head shoots forward, the mouth's rasp scraping
      e.ext = 1 + Math.sin(Math.min(1, e.st / 0.3) * Math.PI) * 0.8;
      if (e.st < 0.25) lib4().hitAny(e, e.x + Math.cos(e.aim) * 26, e.y - 4 + Math.sin(e.aim) * 18, 13, 1, e.hitSet, "rasp");
      if (e.st > 0.35) { e.state = "hunt"; e.st = 0; e.cd = rnd(1, 1.6); }
    } else if (e.state === "windRoll") {
      // it pulls in and spins up where it sits, grinding
      e.ext = Math.max(0, 1 - e.st / 0.3); e.spin += dt * (4 + e.st * 30); e.aim += angDiff(lead(e, P), e.aim) * Math.min(1, dt * 6);
      if (e.st > 0.7) { e.state = "roll"; e.st = 0; e.bounces = 0; e.hitSet = {}; e.lock = false; sfx(api, "whoosh"); }
    } else if (e.state === "climb") {
      const w = e.climbTo, a = Math.atan2(w.y - e.y, w.x - e.x); e.moving = tryMove(e, Math.cos(a) * 60 * dt, Math.sin(a) * 60 * dt);
      if (Math.hypot(w.x - e.x, w.y - e.y) < 10 || e.st > 2.4) { e.x = w.x; e.y = w.y; e.onWall = true; e.fly = true; e.state = "wall"; e.st = 0; e.cd = rnd(1.5, 2.5); e.wallH = 0; e.acts = 0; e.ext = 0; }
    }
  };
  // ---- drawing
  // the shell's bands, by variant: [ground light, ground, ground dark, band light, band, band dark, line]
  const VAR = () => {
    const U = F.ramp("sun"), KO = F.ramp("koa"), KP = F.ramp("kapa"), OB = F.ramp("obsidian"), BO = F.ramp("bone"), LH = F.ramp("lauhala");
    return [
      [U[5], U[4], U[3], KO[3], KO[2], KO[1], OB[1]],        // lemon yellow banded chocolate
      [BO[5], BO[4], BO[3], OB[3], OB[2], OB[1], OB[0]],     // white, black whorls
      [KO[5], KO[4], KO[3], KP[3], LH[3], LH[2], KO[1]],     // chestnut with cream bands
    ];
  };
  let VARS = null;
  const W = 64, H = 56, FX = 32, FY = 48;
  function paint(e, B, t) {
    const V = (VARS || (VARS = VAR()))[e.v || 0], ST2 = F.ramp("stone"), OB = F.ramp("obsidian"), HZ = F.ramp("haze");
    const st = e.state, ext = Math.max(0, Math.min(1.8, e.ext === undefined ? 1 : e.ext)), rolling = st === "roll" || st === "fall" || st === "windRoll", dizzy = st === "dizzy";
    const crawl = e.moving ? Math.sin(t * 6) : 0;
    // the foot: a long soft body along the ground, grey and glistening, the head with its stalks
    const drawFoot = (up) => {
      if (ext <= 0.05) return;
      const fy = up ? FY - 20 : FY - 3, back = -10 * Math.min(1, ext), head = 2 + 12 * Math.min(1, ext) + (ext > 1 ? (ext - 1) * 14 : 0);
      F.limb(B, [[FX + back, fy], [FX + (back + head) / 2, fy - 1 + crawl * 0.5], [FX + head, fy - 2]], [2.6, 3.4, 3], ST2, 3);
      for (let x = Math.round(back); x < head; x += 2) F.put(B, FX + x, fy - 2 - (x % 4 === 0 ? 1 : 0), ST2[4]);     // the wet sheen along its back
      // eye-stalks (the long upper pair, each with a dark eye at the tip) and the short lower pair
      const hx = FX + head, hy = fy - 3, wv = Math.sin(t * 3 + e.seed) * 2;
      if (ext > 0.5 && !up) for (const [len, a0, eye] of [[9, -1.25 + wv * 0.05, 1], [8, -0.85 - wv * 0.06, 1], [4, -0.2, 0], [3.5, 0.15, 0]]) {
        const a = a0 + (st === "windRasp" ? 0.3 : 0), ex = hx + Math.cos(a) * len * Math.min(1, ext), ey = hy + Math.sin(a) * len * Math.min(1, ext);
        F.line(B, hx, hy, ex, ey, F.INK, 2); F.line(B, hx, hy, ex, ey, ST2[2]);
        if (eye) { F.put(B, ex, ey, OB[0]); F.put(B, ex + 1, ey, OB[0]); F.put(B, ex, ey - 1, ST2[5]); }
      }
      if (up) for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + Math.sin(t * 9 + k) * 0.6 + (k - 1.5) * 0.4; F.line(B, FX + 2, fy, FX + 2 + Math.cos(a) * 6, fy + Math.sin(a) * 6, ST2[2]); }
      if (st === "rasp") for (let k = 0; k < 3; k++) F.put(B, hx + 3 + k, hy + 2 + (k & 1), ST2[5]);
    };
    if (e.onWall && !rolling) { paintWall(e, B, t, V, ext); return; }
    if (!dizzy) drawFoot(false);
    // the shell: a glossy cone with its apex up and back, banded in whorls that turn as it rolls
    const sx = FX - 4 + (rolling ? 4 : 0), sy = FY - 16 - (rolling ? -3 : 0) - (dizzy ? -3 : 0), rx = 10.5, ry = 15;
    const rot = rolling ? e.spin : dizzy ? Math.PI + Math.sin(t * 9) * 0.25 : -0.55 + crawl * 0.03;
    const ca = Math.cos(rot), sa = Math.sin(rot);
    for (let pass = 0; pass < 2; pass++) for (let y = -18; y <= 18; y++) for (let x = -18; x <= 18; x++) {
      const px = x + 0.5, py = y + 0.5, u = (px * ca + py * sa), v = (-px * sa + py * ca);     // u across, v along the axis (v<0 toward the apex)
      // a cone: narrow at the apex (v = -ry), round at the body whorl
      const along = (v + ry) / (2 * ry); if (along < 0 || along > 1) continue;
      const half = rx * (along < 0.72 ? Math.pow(along / 0.72, 0.8) : Math.sqrt(Math.max(0, 1 - ((along - 0.72) / 0.28) ** 2) * 0.82 + 0.18) * (1 - (along - 0.72) * 0.4));
      const q = Math.abs(u) / Math.max(0.6, half);
      if (pass === 0) { if (q <= 1 + 1 / Math.max(1, half)) F.put(B, sx + x, sy + y, F.INK); continue; }
      if (q > 1) continue;
      const l = F.lightOf(px / 12, py / 12, Math.sqrt(Math.max(0, 1 - q * q)));
      // the whorls: slanted bands climbing the cone; a thin dark line at each suture
      // whorls get smaller toward the apex; each has a dark suture, and a broad band on every third
      const wv = v + ry, wh = Math.log(1 + Math.max(0, wv) * 0.35) * 7.5 + u * 0.06 * (0.4 + along) + u * u * 0.004, k = Math.floor(wh / 2.6), s = wh - k * 2.6;
      const band = k % 3 === 1 || (e.v === 1 && s > 1.7), lineIn = e.v !== 1 && k % 3 === 2 && s > 1.2 && s < 1.6;
      let c = s < 0.45 ? V[6] : lineIn ? V[5] : band ? (l > 0.35 ? V[3] : l > -0.2 ? V[4] : V[5]) : (l > 0.35 ? V[0] : l > -0.2 ? V[1] : V[2]);
      if (along < 0.08) c = l > 0 ? V[3] : V[4];                                                // the dark apex
      if (l > 0.82 && q < 0.6) c = PAL.pk([255, 255, 248]);                                   // the gloss
      // the aperture: a dark mouth at the body whorl (where the foot comes out)
      if (along > 0.86 && u > half * 0.1 && !rolling) c = ext > 0.2 ? ST2[2] : OB[1];
      F.put(B, sx + x, sy + y, c);
    }
    if (dizzy) drawFoot(true);
    if (!rolling) for (let k = 0; k < 3; k++) F.put(B, FX - 8 + k * 6 + (Math.floor(t * 2) % 2), FY - 1, HZ[5]);
  }
  // the shell from behind (the wall pose): its coil seen end-on, a spiral of whorls round the apex, banded
  // by variant, glossy, lit from the top-left; rock is a small swing on its axis
  function coil(e, B, V, cx, cy, swing) {
    const R0 = 12.5, dir = (e.face || 1) > 0 ? 1 : -1;
    for (let pass = 0; pass < 2; pass++) for (let y = -15; y <= 15; y++) for (let x = -15; x <= 15; x++) {
      const px = x + 0.5 - swing * 2, py = y + 0.5, rr = Math.hypot(px / 1.0, py / 0.92);
      if (pass === 0) { if (rr <= R0 + 1) F.put(B, cx + x, cy + y, F.INK); continue; }
      if (rr > R0) continue;
      const z = Math.sqrt(Math.max(0, 1 - (rr / R0) ** 2)), l = F.lightOf(px / R0, py / R0, z);
      // the apex sits a little up and in; the whorls widen outward from it
      const ax = px + 2 * dir, ay = py + 2, ra = Math.hypot(ax, ay), an = Math.atan2(ay, ax) * dir + swing;
      const sp = ra / 4.4 - an / TAU, k = Math.floor(sp), f = sp - k;
      const band = e.v === 1 ? f > 0.55 : (k & 1) === 1 && f > 0.3;
      let c = f < 0.2 ? V[6] : band ? (l > 0.35 ? V[3] : l > -0.15 ? V[4] : V[5]) : (l > 0.35 ? V[0] : l > -0.15 ? V[1] : V[2]);
      if (ra < 2.2) c = l > 0 ? V[4] : V[5];                                            // the apex
      if (l > 0.9 && z > 0.6 && (x + y) % 5) c = PAL.pk([255, 255, 248]);                    // the gloss
      if (rr > R0 - 1.2 && py > 4) c = V[2];                                             // the rim in its own shadow
      F.put(B, cx + x, cy + y, c);
    }
  }
  // on the wall: hanging head-up like a snail on a trunk. The foot is flat to the stone (a pale sole edged
  // with its frill), the head reaching up with its stalks; its coiled shell rides on its back, seen end-on,
  // swinging a little as it creeps; a wet trail glistens on the rock below it.
  function paintWall(e, B, t, V, ext) {
    const ST2 = F.ramp("stone"), OB = F.ramp("obsidian"), HZ = F.ramp("haze"), st = e.state;
    const creep = e.moving ? Math.sin(t * 5 + e.seed) : 0, tilt = (e.moving ? e.dir * (e.face || 1) * 0.12 : 0) + Math.sin(t * 1.3 + e.seed) * 0.04;
    const rock = st === "windFall" ? Math.sin(e.st * 30) * 0.18 * Math.min(1, e.st * 3) : 0;
    const rear = st === "windSpit" ? Math.min(1, e.st / 0.45) : 0;
    // the trail: a glistening streak down the stone under it
    for (let y = FY - 6; y < FY + 6; y++) if ((y + Math.floor(t * 3)) % 3) F.put(B, FX + ((y >> 2) & 1) - 1, y, (y & 1) ? HZ[5] : HZ[4]);
    // the sole, flat to the wall: a long pale tongue of flesh from under the shell up past it
    const len = 10 + 12 * Math.min(1, ext) + creep * 1.5 - rear * 3, hx = FX + Math.sin(tilt) * len, hy = FY - 12 - Math.cos(tilt) * len;
    if (ext > 0.05) {
      F.limb(B, [[FX, FY - 4], [FX + Math.sin(tilt) * len * 0.5, FY - 8 - len * 0.5], [hx, hy]], [4, 4.4, 3.2], ST2, 3);
      for (let k = 0; k < len; k += 2) { const yy = FY - 8 - k, xx = FX + Math.sin(tilt) * k; F.put(B, xx - 3, yy, ST2[4]); F.put(B, xx + 3, yy + 1, ST2[2]); }       // the frill along the sole
      for (let k = 2; k < len; k += 3) F.put(B, FX + Math.sin(tilt) * k, FY - 8 - k, ST2[5]);                                                         // the wet sheen
      F.ell(B, hx, hy + 1, 3.6, 3, ST2, 3);                                                                                                         // the head
      // the stalks: the long pair up and out (dark eyes at the tips), the short pair down by the mouth
      const wv = Math.sin(t * 3 + e.seed) * 0.12;
      if (ext > 0.4) for (const [l2, a0, eye] of [[8, -Math.PI / 2 - 0.45 + wv - rear * 0.3, 1], [8, -Math.PI / 2 + 0.45 - wv + rear * 0.3, 1], [3.5, -Math.PI / 2 - 1.2, 0], [3.5, -Math.PI / 2 + 1.2, 0]]) {
        const a = a0 + tilt, ex = hx + Math.cos(a) * l2 * Math.min(1, ext), ey = hy + Math.sin(a) * l2 * Math.min(1, ext);
        F.line(B, hx, hy, ex, ey, F.INK, 2); F.line(B, hx, hy, ex, ey, ST2[2]);
        if (eye) { F.put(B, ex, ey, OB[0]); F.put(B, ex + 1, ey, OB[0]); F.put(B, ex, ey - 1, ST2[5]); }
      }
      if (rear > 0.6) for (let k = 0; k < 3; k++) F.put(B, hx - 1 + k, hy + 1, HZ[5]);          // the glob welling at its mouth
    }
    // the shell on its back, seen end-on: a coil, swinging a little as it creeps (rocking as it lets go)
    coil(e, B, V, FX + Math.round(Math.sin(tilt) * 2), FY - 13 + Math.round(creep * 0.5), tilt + rock);
  }
  E.DRAW.kahuli = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, B = e._fb || (e._fb = F.buf(W, H));
    if (!e.onWall) F.shadow(ctx, x, y, 12, 3);
    const k = e.state === "fall" ? 0 : 0;
    F.figure(e, ctx, x, y + k, B, FX, FY, e.face || 1, fl, (B2) => paint(e, B2, t));
    if (e.state === "windSpit" || e.state === "windFall" || e.state === "windRoll" || e.state === "windRasp") telegraph(ctx, x, y - 38, t);
    // the line it will roll down: grooves scored in the dust ahead of it, brightening as it spins up
    if (e.state === "windRoll" && e.aim !== undefined) { const u = Math.min(1, e.st / 0.7), ux = Math.cos(e.aim), uy = Math.sin(e.aim); for (let s2 = 14; s2 < 14 + 110 * u; s2 += 5) { const px = Math.round(x + ux * s2), py = Math.round(y + uy * s2); ctx.fillStyle = (((s2 / 5) | 0) + Math.floor(t * 14)) % 3 ? "rgba(40,30,24,0.5)" : "#f4e2b0"; ctx.fillRect(px - 1, py, 3, 1); } }
    if (e.state === "dizzy") for (let k2 = 0; k2 < 3; k2++) { const a = t * 6 + k2 * 2.1; ctx.fillStyle = "#fff4b8"; ctx.fillRect(Math.round(x + Math.cos(a) * 10), Math.round(y - 30 + Math.sin(a) * 3), 2, 2); }
  };
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  E.NET.kahuli = {
    ser: (q, o) => { o.ex = r2(q.ext); o.sp = r2(q.spin); o.ow = q.onWall ? 1 : 0; o.v = q.v; o.am = r2(q.aim); },
    app: (e, o) => { e.ext = o.ex; e.spin = o.sp; e.onWall = !!o.ow; e.v = o.v; e.aim = o.am; },
  };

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
