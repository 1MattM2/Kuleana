// Creatures of the Great Heiau's outside (Zone 3, level 2). (Its boss, Kiʻi Huli-nui, is in js/guardian.js; the old hawk boss is in js/stash/ionui.js.)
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

})();
