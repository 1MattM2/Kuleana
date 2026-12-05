// Creatures of the Ancient Ruins (Zone 3). The tiki tribe carries on (spearmen, darters, brutes, fire-dancers);
// new here:
//
//   sentinel - Kiʻi Pōhaku, the waking statue: stands among the temple's statues, and is one until you come
//              close. Then its eyes burn, dust falls off it and it hops at you, grinding. It slams the ground
//              (a ring of breaking stone), or plants itself and sends a line of stone spikes bursting up toward
//              you. Its carved front turns blows; after a slam it is stuck a moment, open from every side
//   kahuna   - Tiki kahuna, the tribe's priest, in a feather cape with a spirit staff. He keeps back and wards
//              the tribe: a ring of light round a fighter that turns three blows. He calls spirit skulls that
//              circle him and then hunt you, and when you get close he is gone in a puff of smoke
//   moo      - Moʻo, the cliff lizard: it lives on the cliff faces and the temple walls, out of reach. It runs
//              along the rock in bursts, bobs its head and flares its dewlap, spits venom that pools where it
//              lands, then drops onto you: a tongue that strikes from far off, a whipping tail, a bite; and it
//              scrambles back up the wall
//   kanapi   - Kanapī, the glowing centipede of the brood: under the floor it is a crack of light running toward
//              you; it bursts up, winds in curves, bites, coils round you (its body burns to touch) and dives back
//   lantern  - Lamakū, the lantern jelly: a bell of light drifting through the dark halls, trailing stinging
//              tentacles. It gathers its glow and lets it go in a ring
//   nest     - a brood sac clinging to the stone, breathing. While it lives it hatches mites
//   mite     - a brood mite: small, quick, glowing; it scuttles in, crouches and pounces
(function () {
  const E = window.Enemies, L0 = E.lib, AI = E.AI, ST = E.STATS;
  const { Surface, begin, mark, flush, tryMove, telegraph, tinted, glow, rnd, dist, angDiff, TAU, css, R, P8, WHITE } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const H2 = K.hash2, B = (x, y) => PAL.bayer(x, y);
  function hitAny(e, x, y, reach, dmg, set, src) {
    let any = false;
    for (const q of E.alive || []) { const k = keyOf(q); if (set && set[k]) continue; if (Math.hypot(q.x - x, q.y - 9 - y) < reach && q._api.hurt(dmg, e.x, e.y, src || e.type)) { if (set) set[k] = 1; any = true; } }
    return any;
  }
  const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  // light from the top-left, a little toward the viewer (as everywhere else)
  const BL = (() => { const l = Math.hypot(-0.55, -0.62, 0.56); return [-0.55 / l, -0.62 / l, 0.56 / l]; })();
  const lightOf = (nx, ny, nz) => nx * BL[0] + ny * BL[1] + nz * BL[2];
  // ---- a per-pixel painter on a creature's surface, centred at (cx, cy)
  function painterOn(S, fl) {
    const W = S.w, H = S.h, D = S.d;
    const put = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H && c) { D[y * W + x] = fl ? WHITE : c; mark(S, x, y); } };
    const putUnder = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H && c && !D[y * W + x]) { D[y * W + x] = fl ? WHITE : c; mark(S, x, y); } };
    // an ellipse lit as a dome; shade(l, nx, ny, x, y) -> colour
    const dome = (cx, cy, rx, ry, ang, shade, under) => {
      const ca = Math.cos(ang), sa = Math.sin(ang), R2 = Math.ceil(Math.max(rx, ry)) + 1;
      for (let y = Math.floor(cy - R2); y <= cy + R2; y++) for (let x = Math.floor(cx - R2); x <= cx + R2; x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = (dx * ca + dy * sa) / rx, v = (-dx * sa + dy * ca) / ry, q = u * u + v * v; if (q > 1) continue;
        const nz = Math.sqrt(1 - q), nx = dx / Math.max(rx, ry), ny = dy / Math.max(rx, ry);
        (under ? putUnder : put)(x, y, shade(lightOf(nx, ny, nz), u, v, x, y));
      }
    };
    const line = (x0, y0, x1, y1, c, w) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5) + 1; for (let k = 0; k <= n; k++) { const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n; put(x, y, c); if (w > 1) put(x + 1, y, c); } };
    return { put, putUnder, dome, line, W, H, D };
  }
  const rampI = (ramp, l, lo, hi) => ramp[Math.max(lo || 0, Math.min(hi === undefined ? ramp.length - 1 : hi, Math.round(l)))];

  // ================================================================== effects
  // a line of stone spikes bursting from the ground one after another toward a point (x,y -> x2,y2)
  E.FX.spikes = {
    hit(r, q, t, key) {
      r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.45) return;
      const dx = r.x2 - r.x, dy = r.y2 - r.y, L2 = Math.hypot(dx, dy) || 1, front = Math.min(1, (r.t - 0.45) / 0.5) * L2;
      const u = ((q.x - r.x) * dx + (q.y - r.y) * dy) / L2; if (u < 0 || u > front || u < front - 26) return;
      const px = r.x + (dx / L2) * u, py = r.y + (dy / L2) * u;
      if (Math.hypot(q.x - px, (q.y - py) / 0.75) < 12 && q._api.hurt(r.dmg || 2, px, py + 4, "spikes")) r.hits[key] = 1;
    },
    draw(ctx, r, ox, oy, t) {
      const dx = r.x2 - r.x, dy = r.y2 - r.y, L2 = Math.hypot(dx, dy) || 1, ux = dx / L2, uy = dy / L2, n = Math.floor(L2 / 11), S = PAL.R.ruin, U = PAL.R.sun;
      for (let k = 0; k <= n; k++) {
        const along = k * 11, x = r.x + ux * along - ox, y = r.y + uy * along - oy, born = 0.45 + (along / L2) * 0.5, age = r.t - born;
        if (age < 0) {
          // before it breaks: a glowing crack running along the ground
          if (r.t > (along / L2) * 0.45) { ctx.fillStyle = css(Math.sin(t * 30 + k) > 0 ? U[5] : U[3]); ctx.fillRect(Math.round(x - 2 + H2(k, 1, 3) * 4), Math.round(y), 3, 1); }
          continue;
        }
        const life = Math.min(1, age / 0.08) * Math.min(1, (r.dur - r.t) / 0.25), h = Math.round((10 + H2(k, 2, 3) * 8) * life), w = 5 + ((k * 3) % 3);
        if (h <= 0) continue;
        const X = Math.round(x + (H2(k, 4, 3) - 0.5) * 5), Y = Math.round(y);
        for (let j = 0; j < h; j++) { const hw = Math.max(0, Math.round((w / 2) * (1 - j / h))); ctx.fillStyle = css(S[0]); ctx.fillRect(X - hw - 1, Y - j, hw * 2 + 3, 1); ctx.fillStyle = css(j > h - 3 ? S[6] : S[4]); ctx.fillRect(X - hw, Y - j, hw + 1, 1); ctx.fillStyle = css(S[2]); ctx.fillRect(X + 1, Y - j, hw, 1); }
        if (age < 0.12) for (let p = 0; p < 3; p++) { ctx.fillStyle = css(S[5]); ctx.fillRect(X + Math.round((H2(k, p, 7) - 0.5) * 16), Y - Math.round(age * 120 * H2(p, k, 8)), 1, 1); }
      }
    },
  };
  // a ring of light let go by a lantern jelly
  E.FX.lightring = {
    hit(r, q, t, key) { r.hits = r.hits || {}; const rad = (r.t / r.dur) * r.R; if (!r.hits[key] && r.t > 0.05 && Math.abs(Math.hypot(q.x - r.x, (q.y - 6 - r.y) / 0.7) - rad) < 7 && q._api.hurt(r.dmg || 1, r.x, r.y, "pulse")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const u = r.t / r.dur, rad = u * r.R, n = Math.max(28, (rad * 1.3) | 0), BT = PAL.R.bio_teal, BV = PAL.R.bio_violet;
      for (let k = 0; k < n; k++) { const a = (k / n) * TAU, w = Math.sin(a * 6 + t * 8) * 1.5; ctx.fillStyle = css(k % 4 === 0 ? BV[6] : u < 0.5 ? BT[7] : BT[5]); ctx.globalAlpha = 1 - u * u; ctx.fillRect(Math.round(r.x - ox + Math.cos(a) * (rad + w)), Math.round(r.y - oy + Math.sin(a) * (rad + w) * 0.7), 1, 1); }
      ctx.globalAlpha = 1;
    },
  };
  // venom spat by a moʻo, pooled where it fell: it burns for a while, bubbling
  E.FX.venom = {
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (r.t > 0.1 && Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && t - (r.hitT[key] ?? -9) > 0.85 && q._api.hurt(1, r.x, r.y, "venom")) r.hitT[key] = t; },
    draw(ctx, r, ox, oy, t) {
      const life = Math.min(1, r.t / 0.15, (r.dur - r.t) / 0.6), X = r.x - ox, Y = r.y - oy, F = PAL.R.fern, U = PAL.R.sun;
      for (let k = 0; k < 34; k++) { const a = k * 2.39996, rr = r.R * Math.sqrt((k + 0.5) / 34) * life; ctx.fillStyle = css(k % 5 === 0 ? U[4] : k % 2 ? F[5] : F[4]); ctx.fillRect(Math.round(X + Math.cos(a) * rr), Math.round(Y + Math.sin(a) * rr * 0.6), 2, 1); }
      for (let k = 0; k < 4; k++) { const ph = (t * 1.4 + k * 0.27) % 1; if (ph < 0.6) { ctx.fillStyle = css(F[6]); ctx.fillRect(Math.round(X + Math.sin(k * 2.1) * r.R * 0.6), Math.round(Y + Math.cos(k * 1.7) * r.R * 0.3 - ph * 3), 1, 1); } }
    },
  };
  // the ground cracking open where a centipede bursts up
  E.FX.eruption = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.t < r.dur - 0.25 || r.hits[key]) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(r.dmg || 1, r.x, r.y, "burst")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const u = Math.min(1, r.t / (r.dur - 0.25)), X = Math.round(r.x - ox), Y = Math.round(r.y - oy), BT = PAL.R.bio_teal, O = PAL.R.obsidian;
      for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + H2(k, 1, 2), len = r.R * u * (0.5 + H2(k, 2, 2) * 0.6); for (let s = 2; s < len; s++) { ctx.fillStyle = css(s > len - 2 ? BT[6] : O[0]); ctx.fillRect(Math.round(X + Math.cos(a) * s), Math.round(Y + Math.sin(a) * s * 0.6), 1, 1); } }
      if (r.t > r.dur - 0.25) for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, d = (r.t - (r.dur - 0.25)) * 160; ctx.fillStyle = css(k & 1 ? PAL.R.ruin[4] : BT[6]); ctx.fillRect(Math.round(X + Math.cos(a) * d), Math.round(Y + Math.sin(a) * d * 0.6 - d * 0.4), 2, 2); }
    },
  };
  // a ward of light round a tiki (drawn by the ward's owner, nothing to hit)
  // ---- shots: spirit skulls (circle their caller, then hunt), and the moʻo's venom glob (arcs, then pools)
  E.SHOT_TICK.skull = (s, L, dt) => {
    s.t2 = (s.t2 || 0) + dt;
    if (s.orbit && s.t2 < s.orbit) {
      const owner = L.enemies.find((q) => q.id === s.owner); const cx = owner ? owner.x : s.x, cy = owner ? owner.y - 22 : s.y;
      s.oa = (s.oa || 0) + dt * 5; s.x = cx + Math.cos(s.oa) * 18; s.y = cy + Math.sin(s.oa) * 9; s.vx = 0; s.vy = 0; return false;
    }
    const tgt = (E.alive || []).reduce((b, q) => (!b || Math.hypot(q.x - s.x, q.y - s.y) < Math.hypot(b.x - s.x, b.y - s.y) ? q : b), null);
    s.a = s.a === undefined ? Math.atan2(s.vy || 1, s.vx || 0) : s.a;
    if (tgt) s.a += angDiff(Math.atan2(tgt.y - 12 - s.y, tgt.x - s.x), s.a) * Math.min(1, dt * 1.6);
    s.vx = Math.cos(s.a) * 92; s.vy = Math.sin(s.a) * 92;
    return false;
  };
  E.SHOT_DRAW.skull = (ctx, s, x, y, t) => {
    // a little glowing Kū face with a wisp of a tail
    const X = Math.round(x), Y = Math.round(y), U = PAL.R.sun, F = PAL.R.fern, O = PAL.R.obsidian;
    for (let k = 1; k < 6; k++) { ctx.fillStyle = css(k < 3 ? F[6] : F[4]); ctx.globalAlpha = 1 - k / 6; ctx.fillRect(Math.round(X - (s.vx || 0) * 0.012 * k * 2), Math.round(Y - (s.vy || 0) * 0.012 * k * 2), 2, 2); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = css(O[0]); ctx.fillRect(X - 3, Y - 3, 7, 7); ctx.fillStyle = css(F[6]); ctx.fillRect(X - 2, Y - 2, 5, 5); ctx.fillStyle = css(U[6]); ctx.fillRect(X - 2, Y - 2, 2, 2);
    ctx.fillStyle = css(O[0]); ctx.fillRect(X - 2, Y - 1, 1, 1); ctx.fillRect(X + 1, Y - 1, 1, 1); ctx.fillRect(X - 1, Y + 1, 3, 1);
  };
  E.SHOT_END.venomGlob = (s, L) => { L.fx.push({ kind: "venom", x: s.x, y: s.y, t: 0, dur: 3.2, R: 15 }); };
  E.SHOT_TICK.venomGlob = (s, L, dt) => { s.h = (s.h || 0) + (s.vh || 0) * dt; s.vh = (s.vh || 0) - 340 * dt; if (s.h <= 0 && s.t > 0.1) { s.dead = true; L.fx.push({ kind: "venom", x: s.x, y: s.y, t: 0, dur: 3.2, R: 15 }); return true; } return false; };
  E.SHOT_DRAW.venomGlob = (ctx, s, x, y) => {
    const X = Math.round(x), Y = Math.round(y - (s.h || 0)), F = PAL.R.fern;
    ctx.fillStyle = "rgba(10,12,16,0.3)"; ctx.fillRect(Math.round(x) - 2, Math.round(y), 5, 2);
    ctx.fillStyle = css(F[2]); ctx.fillRect(X - 2, Y - 2, 5, 5); ctx.fillStyle = css(F[5]); ctx.fillRect(X - 1, Y - 2, 3, 3); ctx.fillStyle = css(PAL.R.sun[5]); ctx.fillRect(X - 1, Y - 2, 1, 1);
  };


  const drawWards = (ctx, L, ox, oy, t, g) => {
    for (const q of L.enemies) {
      if (q.dead || !q.ward || q.ward.hits <= 0) continue;
      const x = q.x - ox, y = q.y - oy - 16, r = (q.r || 8) + 10, n = 30, hits = q.ward.hits, U = PAL.R.sun;
      for (let k = 0; k < n; k++) { if (hits < 3 && (k % (hits + 2)) === 0) continue; const a = (k / n) * TAU + t * 1.2, w = Math.sin(a * 3 + t * 5); ctx.fillStyle = css(w > 0.4 ? U[6] : U[4]); ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.8), 1, 1); }
      if (g) glow(g, x, y, r + 8, "255,220,130", 0.22);
    }
  };
  E.drawWards = drawWards;

  // ================================================================== Moʻo, the cliff lizard
  ST.moo = { hp: 80, r: 9, mat: "flesh", kb: 70, barY: 22, colors: [css(R().obsidian[2]), css(R().hibiscus[4]), css(R().sun[3])] };
  const MOO_N = 18, MOO_SP = 2.9;
  // where the foot of the rock face is below a point on it (or null if it isn't a face over walkable ground)
  function faceFoot(x, y) {
    const L = Level.cur, FACE = L.def.wallFace || 64;
    if (Level.tileAt(x, y) !== 1) return null;
    for (let d = 1; d <= FACE + 4; d++) { const v = Level.tileAt(x, y + d); if (v !== 1) return v === 0 ? null : y + d; }
    return null;
  }
  E.SETUP.moo = (e, L) => {
    e.body = []; for (let k = 0; k < MOO_N; k++) e.body.push({ x: e.x - k * MOO_SP, y: e.y });
    e.S = Surface(130, 130); e.va = Math.random() < 0.5 ? 0 : Math.PI; e.cd = rnd(1, 2); e.hitSet = {}; e.legPh = 0; e.spits = 0; e.tongue = 0; e.dew = 0; e.z = 0;
    // on a wall to start with if it was set there (or if it stands on rock)
    const tl = L && L.terr ? L.terr[(Math.round(e.y) | 0) * L.W + (Math.round(e.x) | 0)] : 0;
    e.onWall = tl === 1; if (e.onWall) { e.fly = true; e.state = "wall"; }
  };
  function mooFollow(e) {
    const b = e.body; b[0].x = e.x; b[0].y = e.y - (e.z || 0);
    for (let k = 1; k < b.length; k++) { const p = b[k - 1], q = b[k], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1; if (l > MOO_SP) { q.x = p.x + (dx / l) * MOO_SP; q.y = p.y + (dy / l) * MOO_SP; } }
  }
  AI.moo = function (e, dt, t, P, L, api, d, live) {
    const toP = Math.atan2(P.y - 8 - e.y, P.x - e.x);
    e.cd -= dt; e.moving = false; e.tongue = Math.max(0, e.tongue - dt * 3); e.dew = Math.max(0, e.dew - dt * 1.5);
    const run = (a, sp) => { e.va += angDiff(a, e.va) * Math.min(1, dt * 12); const m = tryMove(e, Math.cos(e.va) * sp * dt, Math.sin(e.va) * sp * dt); e.moving = m; if (m) e.legPh += sp * dt * 0.28; return m; };
    if (e.onWall) {
      e.untouchable = false; e.fly = true;
      const foot = faceFoot(e.x, e.y);
      if (foot === null) { e.onWall = false; e.fly = false; e.state = "drop"; e.st = 0; e.dropY = e.y; e.dropTo = { x: e.x, y: e.y + 30 }; return; }
      if (!e.wallH) e.wallH = Math.max(14, Math.min((L.def.wallFace || 64) - 12, foot - e.y));
      if (e.state === "wall" || e.state === "idle") {
        e.state = "wall";
        // along the rock in bursts: a dash, a freeze, a bob of the head
        if (!e.dash || e.dash.t <= 0) { if (e.alerted && Math.abs(P.x - e.x) > 30) e.dir = P.x > e.x ? 1 : -1; else if (!e.dir || Math.random() < 0.3) e.dir = Math.random() < 0.5 ? -1 : 1; e.dash = { t: rnd(0.2, 0.5), pause: rnd(0.3, 0.9) }; }
        if (e.dash.t > 0) {
          e.dash.t -= dt; const nx = e.x + e.dir * 90 * dt, nf = faceFoot(nx, e.y);
          if (nf !== null && Math.abs(nf - foot) < 40) { e.x = nx; e.y = nf - e.wallH; e.moving = true; e.legPh += 90 * dt * 0.28; e.va = e.dir > 0 ? 0 : Math.PI; } else { e.dir = -e.dir; e.dash.t = 0; }
        } else { e.dash.pause -= dt; if (e.dash.pause <= 0) e.dash = null; }
        if (e.alerted && e.cd <= 0 && Math.abs(P.x - e.x) < 170 && P.y > e.y) {
          if (e.spits >= 2 || (Math.abs(P.x - e.x) < 60 && Math.random() < 0.6)) { e.state = "windDrop"; e.st = 0; sfx(api, "mooHiss"); }
          else { e.state = "display"; e.st = 0; sfx(api, "mooHiss"); }
        }
      } else if (e.state === "display") {
        // push-ups and the dewlap flaring orange: then it spits
        e.dew = 1; e.va = P.x > e.x ? 0.4 : Math.PI - 0.4;
        if (e.st > 0.65) {
          const lead = 0.5, tx = P.x + (P.vx || 0) * lead, ty = P.y + (P.vy || 0) * lead, T2 = 0.8;
          const h0 = foot - e.y + 4;
          L.shots.push({ kind: "venomGlob", x: e.x, y: foot + 2, vx: (tx - e.x) / T2, vy: (ty - foot - 2) / T2, h: h0, vh: (170 * T2 * T2 - h0) / T2, t: 0, life: 2.5, r: 0.01, dmg: 1 });
          e.spits++; e.state = "wall"; e.st = 0; e.cd = rnd(1.4, 2.2); sfx(api, "spit");
        }
      } else if (e.state === "windDrop") {
        // it turns its head down the rock, and lets go
        e.va = Math.PI / 2 + (P.x > e.x ? -0.3 : 0.3);
        if (e.st > 0.4) { e.state = "drop"; e.st = 0; e.dropY = e.y; e.onWall = false; e.fly = false; e.spits = 0; const a = Math.atan2(P.y - foot, P.x - e.x), dd = Math.min(60, Math.hypot(P.x - e.x, P.y - foot)); e.dropTo = { x: e.x + Math.cos(a) * dd * 0.7, y: foot + 12 + Math.max(0, Math.sin(a)) * dd * 0.5 }; sfx(api, "whoosh"); }
      }
      return;
    }
    if (e.state === "drop") {
      // the leap down: an arc from the rock to the ground near you
      const u = Math.min(1, e.st / 0.45), sx = e.x, sy = e.y;
      e.x += (e.dropTo.x - e.x) * Math.min(1, dt * 9); e.y = e.dropY + (e.dropTo.y - e.dropY) * u; e.z = Math.sin(u * Math.PI) * 14;
      e.untouchable = u < 0.6;
      if (u >= 1) { e.z = 0; e.untouchable = false; if (Level.solidAt(e.x, e.y)) { const [nx, ny] = freeNear(e.x, e.y); e.x = nx; e.y = ny; } e.state = "hunt"; e.st = 0; e.cd = 0.5; e.acts = 0; Combat.shake = Math.min(1, Combat.shake + 0.1); for (let k = 0; k < 8; k++) Combat.addPart({ x: e.x + rnd(-8, 8), y: e.y, vx: rnd(-30, 30), vy: rnd(-24, -6), g: 80, life: 0.4, col: css(R().sand[1]), size: 1, kind: "smoke" }); }
      void sx; void sy; return;
    }
    if (!e.alerted) { e.state = "idle"; if (Math.random() < dt * 0.5) e.va += rnd(-1.5, 1.5); run(e.va, 20); return; }
    if (e.state === "idle" || e.state === "hunt") {
      e.state = "hunt";
      // fast skitters in S-curves, freezes, head up
      if (!e.dash || e.dash.t <= 0) { e.dash = { t: rnd(0.25, 0.45), a: toP + rnd(-0.8, 0.8) + (d < 50 ? Math.PI * 0.6 * (Math.random() < 0.5 ? 1 : -1) : 0), pause: rnd(0.12, 0.4) }; }
      if (e.dash.t > 0) { e.dash.t -= dt; run(e.dash.a + Math.sin(t * 14) * 0.5, 150); } else { e.dash.pause -= dt; e.va += angDiff(toP, e.va) * Math.min(1, dt * 8); if (e.dash.pause <= 0) e.dash = null; }
      if (e.cd <= 0) {
        e.acts = (e.acts || 0) + 1;
        // back up the wall after a few rounds, if there's rock close by
        if (e.acts > 3) { const w = nearWall(e); if (w) { e.state = "climb"; e.st = 0; e.climbTo = w; return; } }
        if (d < 30 && Math.random() < 0.5) { e.state = "windTail"; e.st = 0; sfx(api, "mooHiss"); }
        else if (d < 95) { e.state = "windTongue"; e.st = 0; e.aim = toP; e.dew = 1; sfx(api, "mooHiss"); }
        else e.cd = 0.3;
      }
    } else if (e.state === "windTongue") {
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 6); e.va += angDiff(e.aim, e.va) * Math.min(1, dt * 10);
      if (e.st > 0.38) { e.state = "tongue"; e.st = 0; e.hitSet = {}; sfx(api, "tongue"); }
    } else if (e.state === "tongue") {
      // the tongue shoots out a long way, sticky and quick, and snaps back
      const u = e.st / 0.28; e.tongue = u < 0.4 ? u / 0.4 : Math.max(0, 1 - (u - 0.4) / 0.6);
      const reach = 18 + e.tongue * 62; hitAny(e, e.x + Math.cos(e.aim) * reach, e.y - 4 + Math.sin(e.aim) * reach, 10, 1, e.hitSet, "tongue");
      if (e.st > 0.28) { e.state = "hunt"; e.st = 0; e.cd = rnd(0.9, 1.5); }
    } else if (e.state === "windTail") {
      if (e.st > 0.3) { e.state = "tail"; e.st = 0; e.hitSet = {}; e.spin0 = e.va; sfx(api, "tailWhip"); }
    } else if (e.state === "tail") {
      // it whips round in a full turn, the tail scything the ground
      e.va = e.spin0 + (e.st / 0.42) * TAU;
      const tip = e.body[e.body.length - 1]; hitAny(e, tip.x, tip.y, 14, 1, e.hitSet, "tail"); hitAny(e, e.x + Math.cos(e.va + Math.PI) * 26, e.y + Math.sin(e.va + Math.PI) * 18, 14, 1, e.hitSet, "tail");
      if (e.st > 0.42) { e.state = "hunt"; e.st = 0; e.cd = rnd(0.8, 1.3); }
    } else if (e.state === "climb") {
      // a dash to the rock and straight up it
      const w = e.climbTo, a = Math.atan2(w.y - e.y, w.x - e.x); run(a, 160); e.untouchable = false;
      if (Math.hypot(w.x - e.x, w.y - e.y) < 10 || e.st > 1.6) { e.x = w.x; e.y = w.y; e.onWall = true; e.fly = true; e.state = "wall"; e.st = 0; e.cd = rnd(1.5, 2.5); e.wallH = 0; e.acts = 0; }
    }
    mooFollow(e);
  };
  function freeNear(x, y) { for (let r = 0; r < 200; r += 6) for (let a = 0; a < TAU; a += 0.5) { const nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r; if (!Level.solidAt(nx, ny) && Level.walkable(nx, ny)) return [nx, ny]; } return [x, y]; }
  // the nearest place on a rock face (north of it) it could scramble up to
  function nearWall(e) {
    for (let dy = 8; dy < 90; dy += 4) for (const dx of [0, -16, 16, -32, 32]) { const x = e.x + dx, y = e.y - dy; if (Level.tileAt(x, y) === 1) { const f = faceFoot(x, y + 1); if (f !== null) return { x, y: Math.max(y - 16, f - 40) }; } }
    return null;
  }
  // drawn whole each frame from its spine: a dark green-black back with a gold stripe down it and gold
  // spots, olive flanks, splayed legs that step in the lizard's diagonal gait (front-left with back-right),
  // the head with its gold eyes, the dewlap (an orange-red fan under the chin) and the forked red tongue
  E.DRAW.moo = (e, ctx, ox, oy, t, g, introY, fl) => {
    const S = e.S, W = S.w, cx = W / 2, cy = W / 2;
    if (!e.body) return;
    if (e.net && e.nb) for (let i = 0; i < e.body.length; i++) { e.body[i].x = e.nb[i * 2]; e.body[i].y = e.nb[i * 2 + 1]; }
    const x0 = e.x, y0 = e.y - (e.z || 0);
    if (!e.onWall) { ctx.fillStyle = "rgba(10,12,16,0.3)"; ctx.beginPath(); ctx.ellipse(Math.round(e.x - ox), Math.round(e.y - oy), 11, 3, 0, 0, TAU); ctx.fill(); }
    const reuse = !fl && !!S.p && K.perf.reuse(e);
    paint: { if (reuse) break paint; begin(S);
      const pp = painterOn(S, fl), { put } = pp, PA = P8("obsidian"), FE = P8("fern"), U = P8("sun"), O = P8("obsidian"), HB = P8("hibiscus"), GS = [U[2], U[3], HB[4]];   // a Gila monster: black, beaded, banded in salmon and orange
      const b = e.body, n = b.length, L2 = (i) => [b[i].x - x0 + cx, b[i].y - y0 + cy + introY * 0];
      // legs first (under the body): front pair at segment 3, back pair at segment 9; the diagonal gait
      const legs = [[3, 1, 0], [3, -1, Math.PI], [9, 1, Math.PI], [9, -1, 0]];
      for (const [si, side, ph0] of legs) {
        const [sx, sy] = L2(si), [px, py] = L2(si + 1), a = Math.atan2(sy - py, sx - px), nx = -Math.sin(a) * side, ny = Math.cos(a) * side, sw = Math.sin(e.legPh + ph0) * (e.moving ? 4 : 0.6);
        const kx = sx + nx * 6 + Math.cos(a) * sw * 0.5, ky = sy + ny * 6 + Math.sin(a) * sw * 0.5, fx = kx + nx * 3 + Math.cos(a) * (sw + (si < 6 ? 3 : -2)), fy = ky + ny * 3 + Math.sin(a) * (sw + (si < 6 ? 3 : -2));
        pp.line(sx, sy, kx, ky, PA[2], 2); pp.line(kx, ky, fx, fy, PA[2]);
        for (let k = -1; k <= 1; k++) put(fx + Math.cos(a + k * 0.6) * 2, fy + Math.sin(a + k * 0.6) * 2, PA[1]);   // splayed toes
      }
      // the body: discs along the spine, widest at the shoulders and hips, tapering to the tail
      for (let i = n - 1; i >= 0; i--) {
        const [px, py] = L2(i), u = i / (n - 1), w = u < 0.12 ? 3.2 + u * 12 : u < 0.62 ? 4.6 - Math.abs(u - 0.38) * 2.2 : Math.max(0.8, 4.2 * (1 - (u - 0.62) / 0.4));
        const [qx, qy] = L2(Math.max(0, i - 1)), a = Math.atan2(py - qy, px - qx) || e.va;
        const ca = Math.cos(a), sa = Math.sin(a);
        for (let yy = -Math.ceil(w); yy <= w; yy++) for (let xx = -Math.ceil(w); xx <= w; xx++) {
          const rr = Math.hypot(xx, yy); if (rr > w) continue;
          const across = (-xx * sa + yy * ca) / w, l = lightOf(xx / w, yy / w, Math.sqrt(Math.max(0, 1 - (rr / w) ** 2)));
          let c = l > 0.55 ? PA[5] : l > 0.2 ? PA[4] : l > -0.2 ? PA[3] : PA[2];
          if (u > 0.06 && u < 0.62 && K.noise(i * 0.55 + 3, across * 2.2 + 7) > 0.52 && Math.abs(across) < 0.8) c = GS[l > 0.4 ? 2 : l > 0 ? 1 : 0];   // salmon blotches over the back
          else if (H2(i, Math.round(across * 3), 7) > 0.74 && Math.abs(across) > 0.38 && Math.abs(across) < 0.8) c = O[1];   // dark spots
          else if (u > 0.62 && (i % 3) !== 0 && Math.abs(across) < 0.85) c = GS[l > 0.3 ? 2 : 1];        // the fat tail ringed in salmon
          if ((xx + yy + i) % 2 === 0 && c === PA[3]) c = PA[4];                                        // the beads of its skin
          if (Math.abs(across) > 0.86) c = PA[1];
          put(px + xx, py + yy, c);
        }
      }
      // the head: a blunt wedge with gold eyes; the dewlap fanning out beneath it; the tongue
      const [hx, hy] = L2(0), [nx2, ny2] = L2(1), ha = Math.atan2(hy - ny2, hx - nx2), ca = Math.cos(ha), sa = Math.sin(ha);
      if (false && e.dew > 0.05) for (let k = -6; k <= 6; k++) { const a = ha + Math.PI / 2 + k * 0.12, len = 4 + e.dew * 6 * (1 - Math.abs(k) / 7); for (let r = 2; r < len; r++) put(hx - ca * 2 + Math.cos(a) * r * 0.6, hy - sa * 2 + Math.sin(a) * r, r > len - 1.5 ? U[4] : k & 1 ? HB[3] : HB[2]); }
      for (let yy = -6; yy <= 6; yy++) for (let xx = -6; xx <= 9; xx++) {
        const u = xx, v = yy, along = (u + 2) / 11, hw = along < 0 ? 4.6 : 4.6 * (1 - along * 0.55); if (along > 1 || Math.abs(v) > hw) continue;
        const px = hx + ca * u - sa * v, py = hy + sa * u + ca * v, l = lightOf(-sa * v / 5 + ca * 0.2, ca * v / 5 + sa * 0.2, 0.6);
        let c = l > 0.45 ? PA[4] : l > 0.1 ? PA[3] : PA[2];
        if (Math.abs(Math.abs(v) - 2.6) < 0.8 && Math.abs(u - 1.5) < 1.2) c = (e.state === "windTongue" || e.state === "display" || e.state === "windDrop") && Math.sin(t * 30) > 0 ? U[6] : U[5];
        if (Math.abs(Math.abs(v) - 2.6) < 0.5 && Math.abs(u - 1.5) < 0.5) c = O[0];
        if (Math.abs(v) > hw - 0.8) c = PA[1];
        put(px, py, c);
      }
      if (e.tongue > 0.02 || (e.state === "wall" && Math.sin(t * 3 + e.seed) > 0.95)) {
        const len = e.tongue > 0.02 ? 6 + e.tongue * 62 : 5, a = e.state === "tongue" || e.state === "windTongue" ? (e.aim ?? ha) : ha;
        for (let r = 6; r < len; r++) put(hx + Math.cos(a) * r, hy + Math.sin(a) * r, O[3]);
        for (const s of [-1, 1]) put(hx + Math.cos(a) * len + Math.cos(a + s * 0.7) * 2, hy + Math.sin(a) * len + Math.sin(a + s * 0.7) * 2, O[4]);
      }
    }
    if (reuse ? !!S.p : flush(S, true)) ctx.drawImage(S.c, Math.round(x0 - cx - ox), Math.round(y0 - cy - oy + introY));
    if (e.state === "windTongue" || e.state === "windTail" || e.state === "display" || e.state === "windDrop") telegraph(ctx, e.x - ox, y0 - oy - 16, t);
  };
  E.NET.moo = {
    ser: (q, o) => { o.b = q.body.flatMap((p) => [r1(p.x), r1(p.y)]); o.va = r2(q.va); o.z = r1(q.z || 0); o.tg = r2(q.tongue); o.dw = r2(q.dew); o.ow = q.onWall ? 1 : 0; if (q.aim !== undefined) o.am2 = r2(q.aim); o.lp = r1(q.legPh); },
    app: (e, o) => { e.nb = o.b; e.va = o.va; e.z = o.z; e.tongue = o.tg; e.dew = o.dw; e.onWall = !!o.ow; e.aim = o.am2; e.legPh = o.lp; },
  };

  // ================================================================== Kanapī, the glowing centipede
  ST.kanapi = { hp: 70, r: 9, mat: "flesh", kb: 40, barY: 20, colors: [css(R().bio_violet[3]), css(R().bio_teal[5]), css(R().sun[3])] };
  const KAN_N = 17, KAN_SP = 5.2;
  E.SETUP.kanapi = (e) => {
    e.body = []; for (let k = 0; k < KAN_N; k++) e.body.push({ x: e.x - k * KAN_SP, y: e.y });
    e.S = Surface(170, 170); e.va = Math.random() * TAU; e.cd = rnd(0.8, 1.6); e.hitSet = {}; e.walkPh = 0; e.out = KAN_N; e.trail = [];
    if (e.enter === "burst") { e.out = 0; }
  };
  function kanFollow(e) {
    const b = e.body; b[0].x = e.x; b[0].y = e.y;
    for (let k = 1; k < b.length; k++) { const p = b[k - 1], q = b[k], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1; if (l > KAN_SP) { q.x = p.x + (dx / l) * KAN_SP; q.y = p.y + (dy / l) * KAN_SP; } }
  }
  AI.kanapi = function (e, dt, t, P, L, api, d) {
    if (!e.started) { e.started = 1; if (e.enter === "burst") { e.out = 0; for (const b of e.body) { b.x = e.x; b.y = e.y; } } }
    const toP = Math.atan2(P.y - 8 - e.y, P.x - e.x);
    e.cd -= dt; e.moving = false;
    const move = (a, sp, turn) => { e.va += angDiff(a, e.va) * Math.min(1, dt * (turn || 6)); const m = tryMove(e, Math.cos(e.va) * sp * dt, Math.sin(e.va) * sp * dt); if (!m) e.va += rnd(1, 2.5); e.moving = m; e.walkPh += sp * dt * 0.35; return m; };
    if (!e.alerted && e.state !== "under") { e.state = "idle"; move(e.va + Math.sin(t + e.seed) * 0.5, 30, 2); kanFollow(e); return; }
    // emerging: the body comes up out of the hole a segment at a time
    if (e.out < KAN_N) e.out = Math.min(KAN_N, e.out + dt * 30);
    if (e.state === "idle" || e.state === "hunt") {
      e.state = "hunt"; e.untouchable = false;
      move(toP + Math.sin(t * 5 + e.seed) * 0.7, d > 60 ? 128 : 96, 5);
      if (e.cd <= 0) {
        e.acts = (e.acts || 0) + 1;
        if (e.acts > 3) { e.state = "dive"; e.st = 0; sfx(api, "burrow"); return; }
        if (d < 80 && Math.random() < 0.55) { e.state = "windBite"; e.st = 0; e.aim = toP; sfx(api, "chitter"); }
        else if (d < 150) { e.state = "coil"; e.st = 0; e.coilA = Math.atan2(e.y - P.y, e.x - P.x); e.coilDir = Math.random() < 0.5 ? 1 : -1; e.hitSet = {}; e.coilOn = P; sfx(api, "chitter"); }
        else e.cd = 0.4;
      }
    } else if (e.state === "windBite") {
      // it rears, forcipules spread, and lunges
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 5); e.va += angDiff(e.aim, e.va) * Math.min(1, dt * 12);
      if (e.st > 0.34) { e.state = "bite"; e.st = 0; e.hitSet = {}; sfx(api, "bite"); }
    } else if (e.state === "bite") {
      const sp = 380 * (1 - e.st / 0.24); tryMove(e, Math.cos(e.aim) * sp * dt, Math.sin(e.aim) * sp * dt); e.moving = true; e.walkPh += sp * dt * 0.35;
      hitAny(e, e.x + Math.cos(e.aim) * 6, e.y - 4, 13, 1, e.hitSet, "bite");
      if (e.st > 0.24) { e.state = "hunt"; e.st = 0; e.cd = rnd(0.9, 1.4); }
    } else if (e.state === "coil") {
      // it runs a ring round you, tightening; its glowing body burns to touch. Then it strikes inward.
      const Q = e.coilOn || P, rr = 54 - Math.min(1, e.st / 1.5) * 16;
      e.coilA += e.coilDir * dt * 3.4;
      const tx = Q.x + Math.cos(e.coilA) * rr, ty = Q.y - 6 + Math.sin(e.coilA) * rr * 0.8;
      move(Math.atan2(ty - e.y, tx - e.x), 210, 14);
      for (let i = 2; i < e.body.length; i += 2) hitAny(e, e.body[i].x, e.body[i].y, 8, 1, e.hitSet, "kanapi");
      if (e.st > 1.6) { e.state = "windBite"; e.st = 0.12; e.aim = Math.atan2(Q.y - 8 - e.y, Q.x - e.x); }
    } else if (e.state === "dive") {
      // into the floor, head first; the body follows it down
      e.out = Math.max(0, KAN_N * (1 - e.st / 0.5)); e.untouchable = e.st > 0.25;
      if (e.st > 0.5) { e.state = "under"; e.st = 0; e.untouchable = true; e.acts = 0; }
    } else if (e.state === "under") {
      // a crack of light running under the floor toward you
      e.untouchable = true; move(toP, 115, 4);
      e.trail.unshift([e.x, e.y]); if (e.trail.length > 26) e.trail.length = 26;
      if ((d < 28 && e.st > 0.8) || e.st > 3.5) { e.state = "windBurst"; e.st = 0; L.fx.push({ kind: "eruption", x: e.x, y: e.y, t: 0, dur: 0.7, R: 24, dmg: 1 }); sfx(api, "chitter"); }
    } else if (e.state === "windBurst") {
      e.untouchable = true;
      if (e.st > 0.5) { e.state = "hunt"; e.st = 0; e.out = 0; e.untouchable = false; e.trail = []; e.cd = 0.6; for (const b of e.body) { b.x = e.x; b.y = e.y; } sfx(api, "burst"); Combat.shake = Math.min(1, Combat.shake + 0.2); }
    }
    if (e.state !== "under" && e.state !== "windBurst") kanFollow(e);
  };
  // each segment a curved plate of violet-black chitin rimmed in the brood's teal, a pair of glowing spots on
  // it, and a pair of amber legs that ripple down the body in a wave; a head with spread forcipules and long
  // antennae that twitch; the last segment's legs trail long behind like a second pair of antennae
  E.DRAW.kanapi = (e, ctx, ox, oy, t, g, introY, fl) => {
    const S = e.S, W = S.w, cx = W / 2, cy = W / 2, BV = P8("bio_violet"), BT = P8("bio_teal"), U = P8("sun"), O = P8("obsidian");
    if (e.net && e.nb) for (let i = 0; i < e.body.length; i++) { e.body[i].x = e.nb[i * 2]; e.body[i].y = e.nb[i * 2 + 1]; }
    if (e.state === "under" || e.state === "windBurst") {
      // underground: the floor cracks and glows along its path
      const tr = e.net ? (e.trail = [[e.x, e.y]].concat(e.trail || []).slice(0, 26)) : e.trail;
      for (let i = 0; i < tr.length; i++) { const [px2, py2] = tr[i], a = 1 - i / tr.length; ctx.fillStyle = css(i < 4 ? BT[6] : BT[4]); ctx.globalAlpha = a; ctx.fillRect(Math.round(px2 - ox + Math.sin(i * 1.7) * 2), Math.round(py2 - oy), 2, 1); ctx.fillStyle = css(O[0]); ctx.fillRect(Math.round(px2 - ox + Math.sin(i * 1.7) * 2) - 1, Math.round(py2 - oy) + 1, 4, 1); }
      ctx.globalAlpha = 1;
      if (g) glow(g, e.x - ox, e.y - oy, e.state === "windBurst" ? 34 : 18, "92,226,200", e.state === "windBurst" ? 0.7 : 0.35);
      if (e.state === "windBurst") telegraph(ctx, e.x - ox, e.y - oy - 16, t);
      return;
    }
    const reuse = !fl && !!S.p && K.perf.reuse(e);
    const out = Math.round(e.out ?? KAN_N);
    paint: { if (reuse) break paint; begin(S);
      const pp = painterOn(S, fl), { put } = pp, b = e.body, n = b.length, x0 = e.x, y0 = e.y;
      const at = (i) => [b[i].x - x0 + cx, b[i].y - y0 + cy];
      for (let i = Math.min(n, out) - 1; i >= 0; i--) {
        const [px, py] = at(i), [qx, qy] = at(Math.max(0, i - 1)), [rx, ry] = at(Math.min(n - 1, i + 1)), a = i === 0 ? Math.atan2(py - ry, px - rx) : Math.atan2(qy - py, qx - px);
        const ca = Math.cos(a), sa = Math.sin(a), u = i / (n - 1), w = i === 0 ? 4.6 : 4.4 - u * 1.6;
        // legs: a wave runs down the body
        const ph = e.walkPh - i * 0.9;
        for (const s of [-1, 1]) {
          const sw = Math.sin(ph + (s > 0 ? 0 : Math.PI)) * (e.moving ? 3 : 0.8), lx = px - sa * s * w, ly = py + ca * s * w, kx = lx - sa * s * 4 + ca * sw, ky = ly + ca * s * 4 + sa * sw, fx = kx - sa * s * 3 + ca * (sw - 2), fy = ky + ca * s * 3 + sa * (sw - 2);
          pp.line(lx, ly, kx, ky, U[1]); pp.line(kx, ky, fx, fy, U[2]);
          if (i === n - 1) pp.line(px, py, px - ca * 14 - sa * s * 4, py - sa * 14 + ca * s * 4, U[2]);   // the trailing caudal legs
        }
        // the plate
        for (let yy = -6; yy <= 6; yy++) for (let xx = -6; xx <= 6; xx++) {
          const along = xx * ca + yy * sa, across = -xx * sa + yy * ca, q = (along / 3.2) ** 2 + (across / w) ** 2; if (q > 1) continue;
          const l = lightOf(xx / 6, yy / 6, Math.sqrt(1 - q));
          let c = l > 0.62 ? BV[3] : l > 0.2 ? BV[2] : BV[1];
          if (q > 0.7) c = along > 0 ? BT[4] : O[0];                                         // a glowing rim at its front edge, shadow behind
          if (Math.abs(Math.abs(across) - w * 0.45) < 0.8 && Math.abs(along) < 1.2) c = (i + Math.floor(t * 6)) % 5 === 0 ? BT[7] : BT[6];   // glowing spots
          put(px + xx, py + yy, c);
        }
      }
      if (out >= 1) {
        // the head: forcipules (open wide winding up), antennae, small dark eyes
        const [hx, hy] = at(0), [nx2, ny2] = at(1), ha = Math.atan2(hy - ny2, hx - nx2), ca = Math.cos(ha), sa = Math.sin(ha), open = e.state === "windBite" ? 0.9 : e.state === "bite" ? 0.2 : 0.4;
        for (const s of [-1, 1]) {
          const a0 = ha + s * open, bx = hx + ca * 3 - sa * s * 2, by = hy + sa * 3 + ca * s * 2;
          for (let r = 0; r < 8; r++) { const a = a0 - s * r * 0.16; put(bx + Math.cos(a) * r, by + Math.sin(a) * r, r > 5 ? U[5] : U[3]); }
          const tw = Math.sin(t * 9 + s * 2 + e.seed) * 0.25;
          for (let r = 0; r < 18; r++) { const a = ha + s * (0.45 + r * 0.035) + tw * r / 18; put(hx + Math.cos(a) * (3 + r), hy + Math.sin(a) * (3 + r), r % 4 === 0 ? BT[6] : U[1]); }
        }
        put(hx + ca * 2 - sa * 2, hy + sa * 2 + ca * 2, O[0]); put(hx + ca * 2 + sa * 2, hy + sa * 2 - ca * 2, O[0]);
      }
    }
    if (reuse ? !!S.p : flush(S, true)) ctx.drawImage(S.c, Math.round(e.x - cx - ox), Math.round(e.y - cy - oy + introY));
    if (g) for (let i = 0; i < Math.min(e.body.length, out); i += 3) glow(g, e.body[i].x - ox, e.body[i].y - oy, 12, "92,226,200", 0.22);
    if (e.state === "windBite" || (e.state === "coil" && e.st > 1.4)) telegraph(ctx, e.x - ox, e.y - oy - 16, t);
  };
  E.NET.kanapi = {
    ser: (q, o) => { o.b = q.body.flatMap((p) => [r1(p.x), r1(p.y)]); o.va = r2(q.va); o.ou = r1(q.out); o.wp = r1(q.walkPh); o.ut = q.untouchable ? 1 : 0; },
    app: (e, o) => { e.nb = o.b; e.va = o.va; e.out = o.ou; e.walkPh = o.wp; e.untouchable = !!o.ut; },
  };

  // ================================================================== Lamakū, the lantern jelly
  ST.lantern = { hp: 50, r: 9, mat: "flesh", kb: 140, fly: true, barY: 40, colors: [css(R().bio_teal[6]), css(R().bio_violet[5]), css(R().sun[5])] };
  E.SETUP.lantern = (e) => {
    e.S = Surface(80, 96); e.z = 22; e.cd = rnd(1.5, 3); e.pulse = 0; e.va = Math.random() * TAU;
    e.tent = Array.from({ length: 6 }, (_, k) => Array.from({ length: 9 }, (_, j) => ({ x: e.x + (k - 2.5) * 3, y: e.y - 22 + j * 3, px: e.x + (k - 2.5) * 3, py: e.y - 22 + j * 3 })));
  };
  function jellyTentacles(e, dt) {
    // verlet strands hanging from the bell's rim, dragged by its motion and swaying
    const bx = e.x, by = e.y - (e.z || 22) + 4;
    e.tent.forEach((strand, k) => {
      const ax = bx + (k - 2.5) * 3.2, ay = by;
      strand[0].x = ax; strand[0].y = ay;
      for (let j = 1; j < strand.length; j++) { const p = strand[j], vx = (p.x - p.px) * 0.9, vy = (p.y - p.py) * 0.9; p.px = p.x; p.py = p.y; p.x += vx + Math.sin((Level.time || 0) * 1.7 + k + j * 0.6) * 0.04; p.y += vy + 18 * dt * dt * 60; }
      for (let it = 0; it < 2; it++) for (let j = 1; j < strand.length; j++) { const a = strand[j - 1], b = strand[j], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, seg = e.sting > 0 ? 4.4 : 3.2; const m = (l - seg) / l; if (j > 1) { a.x += dx * m * 0.5; a.y += dy * m * 0.5; b.x -= dx * m * 0.5; b.y -= dy * m * 0.5; } else { b.x -= dx * m; b.y -= dy * m; } }
    });
  }
  AI.lantern = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x);
    e.cd -= dt; e.sting = Math.max(0, (e.sting || 0) - dt);
    // it rows through the air with its bell: a contraction, a glide
    const beat = (Math.sin(t * 2.6 + e.seed) + 1) / 2;
    e.z = 22 + Math.sin(t * 1.3 + e.seed) * 3;
    if (e.state === "idle" || e.state === "drift") {
      e.state = "drift";
      const want = d > 40 ? toP : toP + Math.PI / 2;
      e.va += angDiff(want, e.va) * Math.min(1, dt * 1.2);
      const sp = (14 + beat * 38) * (e.alerted ? 1 : 0.4);
      tryMove(e, Math.cos(e.va) * sp * dt, Math.sin(e.va) * sp * dt); e.moving = true;
      if (e.alerted && d < 26 && e.cd < 1.2) { e.state = "sting"; e.st = 0; e.sting = 0.6; e.hitSet = {}; sfx(api, "sting"); }
      else if (e.alerted && e.cd <= 0 && d < 160) { e.state = "gather"; e.st = 0; sfx(api, "jellyPulse"); }
    } else if (e.state === "gather") {
      // the bell draws in tight, glowing brighter and brighter...
      e.pulse = Math.min(1, e.st / 0.8);
      if (e.st > 0.85) { L.fx.push({ kind: "lightring", x: e.x, y: e.y, t: 0, dur: 0.9, R: 84, dmg: 1 }); e.state = "release"; e.st = 0; sfx(api, "jellyRelease"); }
    } else if (e.state === "release") { e.pulse = Math.max(0, 1 - e.st / 0.3); if (e.st > 0.5) { e.state = "drift"; e.st = 0; e.cd = rnd(2.4, 3.4); } }
    else if (e.state === "sting") {
      hitAny(e, e.x, e.y - 4, 18, 1, e.hitSet, "sting");
      if (e.st > 0.6) { e.state = "drift"; e.st = 0; e.cd = Math.max(e.cd, 1); }
    }
    jellyTentacles(e, dt);
  };
  E.ON_DEATH.lantern = (e) => { for (let k = 0; k < 26; k++) { const a = Math.random() * TAU; Combat.addPart({ x: e.x, y: e.y - (e.z || 22), vx: Math.cos(a) * rnd(20, 70), vy: Math.sin(a) * rnd(20, 70) - 10, g: 30, drag: 1.5, life: rnd(0.8, 1.6), col: k % 3 ? css(R().bio_teal[6]) : css(R().bio_violet[6]), size: k % 4 ? 1 : 2, kind: "ember", glow: true }); } };
  // a translucent bell, ribbed, its frilled rim darker; inside a lantern of warm light that brightens as it
  // gathers; frilly oral arms and long tentacles trailing beneath
  E.DRAW.lantern = (e, ctx, ox, oy, t, g, introY, fl) => {
    if (!e.tent) return;
    if (e.net) jellyTentacles(e, 1 / 60);
    const S = e.S, W = S.w, cx = 40, cy = 34, z = e.z || 22, BT = P8("bio_teal"), BV = P8("bio_violet"), U = P8("sun");
    const x = e.x - ox, y = e.y - oy + introY - z;
    ctx.fillStyle = "rgba(10,12,16,0.2)"; ctx.beginPath(); ctx.ellipse(Math.round(e.x - ox), Math.round(e.y - oy), 8, 2.5, 0, 0, TAU); ctx.fill();
    const reuse = !fl && !!S.p && K.perf.reuse(e);
    const beat = (Math.sin(t * 2.6 + e.seed) + 1) / 2, squeeze = Math.max(beat * 0.25, e.pulse || 0) * 0.35;
    paint: { if (reuse) break paint; begin(S);
      const pp = painterOn(S, fl), { put } = pp;
      // tentacles (under everything)
      e.tent.forEach((strand, k) => { for (let j = 1; j < strand.length; j++) { const a = strand[j - 1], b = strand[j], ax = a.x - e.x + cx, ay = a.y - (e.y - z) + cy, bx = b.x - e.x + cx, by = b.y - (e.y - z) + cy; pp.line(ax, ay, bx, by, j % 3 === 0 ? BT[6] : j > 6 ? BV[3] : BT[4]); } });
      // oral arms: frilled ribbons
      for (let k = -1; k <= 1; k += 2) for (let j = 0; j < 12; j++) { const sx = cx + k * 3 + Math.sin(t * 2 + j * 0.6 + k) * 1.5, sy = cy + 5 + j; put(sx, sy, j % 2 ? BV[4] : BV[5]); put(sx + k, sy, BV[3]); }
      // the bell
      const rx = 13 * (1 - squeeze * 0.5), ry = 11 * (1 + squeeze * 0.3);
      for (let yy = -Math.ceil(ry); yy <= 4; yy++) for (let xx = -Math.ceil(rx) - 1; xx <= rx + 1; xx++) {
        const u = xx / rx, v = yy / ry, q = u * u + (v < 0 ? v * v : (v * 2.6) ** 2); if (q > 1) continue;
        const rib = Math.abs(((Math.atan2(v, u) / TAU) * 16 + 16) % 1 - 0.5) < 0.08, l = lightOf(u, v, Math.sqrt(1 - Math.min(1, q)));
        let c = q > 0.8 ? BT[3] : l > 0.6 ? BT[7] : l > 0.3 ? BT[6] : BT[5];
        if (rib && q < 0.8) c = BT[4];
        if (yy > 1) c = (xx + Math.floor(t * 6)) % 3 ? BV[4] : BV[5];                       // the frilled rim
        put(cx + xx, cy + yy, c);
      }
      // the lantern inside
      const core = 3 + (e.pulse || 0) * 2.5;
      for (let yy = -5; yy <= 5; yy++) for (let xx = -5; xx <= 5; xx++) { const r = Math.hypot(xx, yy * 1.2); if (r < core) put(cx + xx, cy - 3 + yy, r < core * 0.45 ? U[6] : r < core * 0.75 ? U[5] : U[4]); }
    }
    if (reuse ? !!S.p : flush(S, false)) { ctx.globalAlpha = 0.92; ctx.drawImage(S.c, Math.round(x - cx), Math.round(y - cy)); ctx.globalAlpha = 1; }
    if (g) { glow(g, x, y - 3, 30 + (e.pulse || 0) * 40, "120,230,210", 0.4 + (e.pulse || 0) * 0.5); glow(g, x, y - 3, 12, "255,220,140", 0.5); }
    if (e.state === "gather") telegraph(ctx, x, y - 20, t);
  };
  E.NET.lantern = { ser: (q, o) => { o.z = r1(q.z); o.pu = r2(q.pulse); o.sg = r2(q.sting); }, app: (e, o) => { e.z = o.z; e.pulse = o.pu; e.sting = o.sg; } };

  // ================================================================== the brood's nests and mites
  ST.nest = { hp: 90, r: 14, mat: "plant", kb: 0, noStun: true, barY: 34, colors: [css(R().bio_violet[3]), css(R().bio_teal[6]), css(R().bio_violet[5])] };
  // a hive: where the brood has built nest on nest into one great swelling mass (an infested place)
  ST.broodhive = { hp: 320, r: 24, mat: "plant", kb: 0, noStun: true, big: 14, barY: 58, colors: [css(R().bio_violet[3]), css(R().bio_teal[6]), css(R().bio_violet[5])] };
  ST.mite = { hp: 26, r: 6, mat: "flesh", kb: 140, barY: 14, colors: [css(R().bio_teal[6]), css(R().bio_violet[2]), css(R().sun[4])] };
  E.SETUP.nest = (e) => { e.hatch = rnd(1, 2.5); e.kids = []; e.S = Surface(60, 50); e.sacs = []; const r = K.rng(e.id * 7); for (let k = 0; k < 7; k++) e.sacs.push({ x: -14 + r() * 28, y: -18 + r() * 14, rx: 4 + r() * 4, ry: 4 + r() * 5, ph: r() * 6 }); e.sacs.sort((a, b) => a.y - b.y); };
  E.SETUP.broodhive = (e) => { e.hatch = rnd(0.6, 1.4); e.kids = []; e.S = Surface(120, 96); e.sacs = []; const r = K.rng(e.id * 11); for (let k = 0; k < 18; k++) { const a = r() * TAU, d = Math.sqrt(r()); e.sacs.push({ x: Math.cos(a) * d * 34, y: -20 + Math.sin(a) * d * 22 - (1 - d) * 18, rx: 5 + r() * 6, ry: 5 + r() * 7, ph: r() * 6 }); } e.sacs.sort((a, b) => a.y - b.y); };
  E.SETUP.mite = (e) => {
    e.cd = rnd(0.3, 0.8); e.z = 0; e.va = Math.random() * TAU; e.legPh = 0; e.hitSet = {};
    // struck while it is latched on: twice and it is knocked off
    const base = e.onHit; e.onHit = function (dmg, ang) { base.call(this, dmg, ang); if (this.state === "latched") { this.latchHits = (this.latchHits || 0) + 1; if (this.latchHits >= 2) unlatch(this, ang); } };
  };
  // a mite latched onto a hero: it rides on them, biting; every one on you slows your feet and your blows
  // by a tenth (three at most). A dodge throws them all off; two hits knock one off
  function unlatch(e, ang) { e.state = "flung"; e.st = 0; e.host = null; e.lt = -1; e.latchHits = 0; e.fa = ang === undefined ? Math.random() * TAU : ang; e.cd = rnd(0.6, 1.0); }
  E.latchSlow = function () {
    const me = window.Net && Net.active() ? Net.slot || 0 : 0, L = Level.cur; if (!L) return 0;
    let n = 0; for (const q of L.enemies) if (!q.dead && q.type === "mite" && q.state === "latched" && q.lt === me) n++;
    return Math.min(0.3, n * 0.1) + (E.tangled ? E.tangled() : 0) + (E.stoneSlow ? E.stoneSlow() : 0);   // (and a lion's mane's lure holding you: half speed)
  };
  AI.nest = function (e, dt, t, P, L, api, d, live) {
    e.moving = false; e.kids = e.kids.filter((k) => !k.dead);
    if (!e.alerted) return;
    const hive = e.type === "broodhive";
    // a pod walling a passage: softer (half its health), and only now and then does a mite crawl out of it
    if (e.blocker && !e.halved) { e.halved = 1; e.max = Math.round(e.max * 0.5); e.hp = Math.min(e.hp, e.max); }
    if (e.blocker) { e.hatch -= dt; if (e.hatch <= 0 && e.kids.length < 1 && d < 220) { e.hatch = rnd(6, 9); const a = rnd(0, TAU), m = E.spawn("mite", e.x + Math.cos(a) * 18, e.y + 10, e.tribe || 0, L); if (m) { m.alerted = true; m.enter = "burst"; m.introT = 0.35; L.enemies.push(m); e.kids.push(m); } } return; }
    e.hatch -= dt;
    // it breathes; mites keep trickling out of it while there's room (a hive, faster and more of them)
    if (e.hatch <= 0 && e.kids.length < (hive ? 6 : 4) && d < (hive ? 380 : 320)) {
      e.state = "hatch"; e.st = 0; e.hatch = hive ? rnd(1.2, 1.9) : rnd(2.0, 2.9);
      const a = rnd(0, TAU), m = E.spawn("mite", e.x + Math.cos(a) * 14, e.y + 4 + Math.sin(a) * 6, e.tribe || 0, L);
      if (m) { m.alerted = true; m.enter = "burst"; m.introT = 0.35; L.enemies.push(m); e.kids.push(m); sfx(api, "squelch"); }
    }
    if (e.state === "hatch" && e.st > 0.5) e.state = "idle";
  };
  AI.broodhive = AI.nest;
  AI.mite = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x);
    e.cd -= dt; e.moving = false;
    if (e.state === "latched") {
      const q = e.host;
      if (!q || q.dead || q.rolling || e.st > 7) { unlatch(e); return; }
      // riding on its host: where it took hold, a little round the body; it bites, quick and small
      e.x = q.x + Math.cos(e.la) * 7; e.y = q.y + 1 + Math.sin(e.la) * 2; e.z = 8 + Math.sin(e.la) * 3; e.va = e.la + Math.PI;
      e.biteT -= dt; if (e.biteT <= 0) { e.biteT = rnd(0.8, 1.1); if (q._api.hurt(1, e.x, e.y, "mite")) sfx(api, "chitter"); }
      return;
    }
    if (e.state === "flung") { const u = Math.min(1, e.st / 0.35); e.z = Math.sin(u * Math.PI) * 10; tryMove(e, Math.cos(e.fa) * 160 * (1 - u) * dt, Math.sin(e.fa) * 160 * (1 - u) * dt); if (u >= 1) { e.z = 0; e.state = "skitter"; e.st = 0; } return; }
    const run = (a, sp) => { e.va += angDiff(a, e.va) * Math.min(1, dt * 16); e.moving = tryMove(e, Math.cos(e.va) * sp * dt, Math.sin(e.va) * sp * dt); if (e.moving) e.legPh += sp * dt * 0.6; if (!e.moving) e.va += rnd(1, 2); };
    if (!e.alerted) { if (Math.random() < dt) e.va += rnd(-2, 2); run(e.va, 18); return; }
    if (e.state === "idle" || e.state === "skitter") {
      e.state = "skitter";
      // zig, zag, freeze: closing in
      if (!e.zig || e.zig.t <= 0) e.zig = { t: rnd(0.12, 0.28), a: toP + rnd(-1, 1), wait: rnd(0.05, 0.25) };
      if (e.zig.t > 0) { e.zig.t -= dt; run(e.zig.a, d > 44 ? 175 : 110); } else { e.zig.wait -= dt; if (e.zig.wait <= 0) e.zig = null; }
      if (e.cd <= 0 && d < 64) { e.state = "crouch"; e.st = 0; e.aim = toP; sfx(api, "chitter"); }
    } else if (e.state === "crouch") { e.aim = toP; if (e.st > 0.2) { e.state = "pounce"; e.st = 0; e.hitSet = {}; sfx(api, "mitePounce"); } }
    else if (e.state === "pounce") {
      const u = Math.min(1, e.st / 0.3); e.z = Math.sin(u * Math.PI) * 9;
      tryMove(e, Math.cos(e.aim) * 210 * dt, Math.sin(e.aim) * 210 * dt); e.moving = true;
      // a bite that lands: it latches on (if there's room on them: three at most)
      for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; if (Math.hypot(q.x - e.x, q.y - 9 - (e.y - 4)) < 11) { e.hitSet[k] = 1; if (q._api.hurt(1, e.x, e.y, "mite")) { const on = (Level.cur ? Level.cur.enemies : []).filter((m) => !m.dead && m.state === "latched" && m.host === q).length; if (on < 3) { e.state = "latched"; e.st = 0; e.host = q; e.lt = q.isRemote ? q.slot : 0; e.la = Math.atan2(e.y - q.y, e.x - q.x) + rnd(-0.5, 0.5); e.biteT = 0.7; e.latchHits = 0; sfx(api, "squelch"); return; } } } }
      if (u >= 1) { e.z = 0; e.state = "skitter"; e.st = 0; e.cd = rnd(0.5, 0.9); e.zig = { t: 0.3, a: e.aim + Math.PI + rnd(-0.6, 0.6), wait: 0.1 }; }
    }
  };
  E.ON_DEATH.broodhive = (e) => { E.ON_DEATH.nest(e); E.ON_DEATH.nest(Object.assign({}, e, { x: e.x + 12 })); };
  E.ON_DEATH.nest = (e) => {
    // it bursts, and two mites come out of the wreck (on the host: a guest is told by the host)
    const L = Level.cur;
    if (L && !(window.Net && Net.active() && !Net.isHost())) for (let k = 0; k < (e.blocker ? 1 : 2); k++) { const a = rnd(0, TAU), m = E.spawn("mite", e.x + Math.cos(a) * 10, e.y + 4 + Math.sin(a) * 6, e.tribe || 0, L); if (m) { m.alerted = true; m.enter = "burst"; m.introT = 0.3; L.enemies.push(m); if (L.arena && L.arena.live && L.arena.live.indexOf(e) >= 0) L.arena.live.push(m); } } for (let k = 0; k < 30; k++) { const a = Math.random() * TAU; Combat.addPart({ x: e.x, y: e.y - 10, vx: Math.cos(a) * rnd(30, 110), vy: Math.sin(a) * rnd(20, 80) - 40, g: 240, life: rnd(0.5, 1), col: k % 2 ? css(R().bio_violet[4]) : css(R().bio_teal[6]), size: 2, kind: "debris" }); } for (const k of e.kids || []) if (!k.dead) k.alerted = true; };
  E.ON_DEATH.mite = (e) => { for (let k = 0; k < 8; k++) { const a = Math.random() * TAU; Combat.addPart({ x: e.x, y: e.y - 4, vx: Math.cos(a) * rnd(20, 60), vy: Math.sin(a) * rnd(20, 60) - 20, g: 160, life: 0.5, col: css(R().bio_teal[6]), size: 1, kind: "ember", glow: true }); } };
  E.DRAW.broodhive = (...a) => E.DRAW.nest(...a);
  E.DRAW.nest = (e, ctx, ox, oy, t, g, introY, fl) => {
    const S = e.S, hive = e.type === "broodhive", cx = S.w / 2, cy = S.h - 6, x = Math.round(e.x - ox), y = Math.round(e.y - oy);
    const reuse = !fl && !!S.p && K.perf.reuse(e);
    const alive = Math.max(1, Math.ceil(e.sacs.length * (e.hp / e.max)));
    paint: { if (reuse) break paint; begin(S);
      const pp = painterOn(S, fl), BV = P8("bio_violet"), BT = P8("bio_teal");
      // tendrils clutching the stone
      const nt = hive ? 16 : 8, tl = hive ? 30 : 14; for (let k = 0; k < nt; k++) { const a = (k / nt) * TAU, len = tl + (k % 3) * 4; for (let r = 4; r < len; r++) pp.put(cx + Math.cos(a) * r + Math.sin(r * 0.5 + k) * 1.2, cy - 4 + Math.sin(a) * r * 0.45, r > len - 3 ? BV[2] : BV[3]); }
      // the sacs, breathing; burst ones shown as torn husks
      e.sacs.forEach((q, i) => {
        const burst = i >= alive, br = burst ? 0.6 : 1 + Math.sin(t * 2.2 + q.ph) * 0.08 + (e.state === "hatch" ? 0.1 : 0);
        pp.dome(cx + q.x, cy - 6 + q.y, q.rx * br, q.ry * br, 0, (l, u, v) => {
          if (burst) return Math.abs(u) < 0.5 && v < 0.2 ? BV[0] : BV[2];
          let c = l > 0.62 ? BT[7] : l > 0.35 ? BT[6] : l > 0.05 ? BT[5] : BT[4];
          if (u * u + v * v > 0.7) c = BV[3];
          if (Math.abs(u) < 0.18 && v > -0.1 && v < 0.55) c = BV[4];                          // something curled inside
          return c;
        });
      });
    }
    if (reuse ? !!S.p : flush(S, true)) ctx.drawImage(S.c, x - cx, y - cy);
    if (g) glow(g, x, y - (hive ? 22 : 12), hive ? 80 : 40, "92,226,200", 0.35 + 0.15 * Math.sin(t * 2.2 + e.id));
  };
  E.DRAW.mite = (e, ctx, ox, oy, t, g, introY, fl) => {
    // a glowing tick: a round abdomen that lights from within, a small head, six legs flickering
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY - (e.z || 0)), a = e.va || 0, ca = Math.cos(a), sa = Math.sin(a), BT = PAL.R.bio_teal, BV = PAL.R.bio_violet, U = PAL.R.sun;
    ctx.fillStyle = "rgba(10,12,16,0.3)"; ctx.fillRect(Math.round(e.x - ox) - 4, Math.round(e.y - oy), 9, 2);
    const P = (dx, dy, c) => { ctx.fillStyle = fl ? "#ffffff" : css(c); ctx.fillRect(Math.round(x + ca * dx - sa * dy), Math.round(y - 4 + sa * dx + ca * dy), 1, 1); };
    for (let k = -1; k <= 1; k++) for (const s of [-1, 1]) { const sw = Math.sin((e.legPh || 0) + k * 2 + (s > 0 ? 0 : 3)) * (e.moving ? 1.5 : 0.3); for (let r = 2; r < 6; r++) P(k * 2.2 + sw * (r / 6), s * r, BV[2]); }
    const crouch = e.state === "crouch";
    for (let yy = -3; yy <= 3; yy++) for (let xx = -5; xx <= 2; xx++) { const q = ((xx + 1.5) / 3.6) ** 2 + (yy / 3.2) ** 2; if (q > 1) continue; P(xx, yy, q > 0.7 ? BV[3] : (xx < -2 && yy < 0) ? BT[7] : crouch && Math.sin(t * 30) > 0 ? U[5] : BT[6]); }
    for (let yy = -2; yy <= 2; yy++) for (let xx = 3; xx <= 5; xx++) { if (Math.abs(yy) > 2 - (xx - 3) * 0.6) continue; P(xx, yy, BV[4]); }
    P(5, -1, U[5]); P(5, 1, U[5]);
    if (g) glow(g, x, y - 4, 10, "92,226,200", 0.4);
    if (crouch) telegraph(ctx, x, y - 14, t);
  };
  E.NET.mite = { ser: (q, o) => { o.z = r1(q.z || 0); o.va = r2(q.va); o.lp = r1(q.legPh); o.lt = q.state === "latched" ? q.lt : -1; }, app: (e, o) => { e.z = o.z; e.va = o.va; e.legPh = o.lp; e.lt = o.lt; e.latched = o.lt >= 0; } };
  E.NET.nest = { ser: (q, o) => { if (q.blocker) o.bk = 1; }, app: (e, o) => { e.blocker = !!o.bk; } };
  E.NET.broodhive = E.NET.nest;
  E.lib4 = { painterOn, lightOf, hitAny, faceFoot, rampI, keyOf, freeNear };
})();
