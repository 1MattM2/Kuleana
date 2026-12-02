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

  // ================================================================== Kiʻi Pōhaku, the waking statue
  ST.sentinel = { hp: 130, r: 10, mat: "stone", kb: 0, noStun: true, barY: 48, colors: [css(R().ruin[4]), css(R().ruin[2]), css(R().sun[4])] };
  let KII = null;
  function kiiArt() {
    if (KII) return KII;
    // the island's tiki pattern cut in the ruins' stone (as the statues are), without its plinth; and its
    // glow: the shell eyes and a web of cracks that light up from inside when it wakes
    const A = Props.TIKI_ART, S = PAL.R.ruin, O = PAL.R.obsidian, KP = PAL.R.kapa, FE = PAL.R.fern, w = A[0].length, h = A.length - 2;
    const C = { k: S[0], 1: S[1], 2: S[2], 3: S[3], 4: S[4], 5: S[5], r: KP[2], R: KP[1], w: S[6], p: O[0], t: KP[1], m: FE[3] };
    const body = Ruins.raster(w, h, (x, y) => { const c = C[A[y][x]]; if (!c) return 0; return PAL.pk(K.noise(x * 0.4 + 9, y * 0.4) > 0.8 && A[y][x] !== "p" ? FE[3] : c); }, true);
    const plinth = Ruins.raster(w, 6, (x, y) => { const ch = A[A.length - 2 + Math.min(1, y >> 2)] ? A[A.length - 2 + (y > 2 ? 1 : 0)][x] : "."; const c = ch === "m" ? FE[3] : ch === "g" ? PAL.R.stone[2] : ch === "G" ? PAL.R.stone[1] : 0; return c ? PAL.pk(y === 0 ? PAL.R.stone[3] : c) : 0; }, true);
    const eyes = [], cracks = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (A[y][x] === "w") eyes.push([x, y]);
    // cracks: random walks over the carved surface from a few seeds
    const r = K.rng(77);
    for (let k = 0; k < 6; k++) { let x = 3 + r() * (w - 6), y = 8 + r() * (h - 14); for (let s = 0; s < 9; s++) { const ix = Math.round(x), iy = Math.round(y); if (A[iy] && A[iy][ix] && A[iy][ix] !== ".") cracks.push([ix, iy]); x += (r() - 0.5) * 2.4; y += r() < 0.6 ? 1 : -1; } }
    return (KII = { body, plinth, w, h, eyes, cracks });
  }
  E.SETUP.sentinel = (e, L) => {
    e.hitSet = {}; e.cd = rnd(0.8, 1.6); e.z = 0; e.hideBar = false;
    e.state = "dormant"; e.wake = 0; e.untouchable = false;
    // its carved front turns blows (not while it winds up a blow of its own, nor while stuck after a slam)
    e.blocks = function (ang) { return (this.state === "hunt" || this.state === "hop") && Math.cos(ang - (this.face > 0 ? Math.PI : 0)) > 0.25; };
    e.onBlock = function () { this.blockedN = (this.blockedN || 0) + 1; if (this.blockedN >= 2 && this.state === "hunt") { this.blockedN = 0; this.cd = 0; } };
  };
  AI.sentinel = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x);
    e.armor = 1; e.moving = false;
    if (e.enter === "wake" && e.state === "dormant") { e.state = "waking"; e.st = 0; e.enter = null; }
    if (e.state === "dormant") { if ((d < 72 && Level.sight(e.x, e.y - 10, P.x, P.y - 8)) || (e.alerted && d < 140)) { e.state = "waking"; e.st = 0; sfx(api, "stoneWake"); } e.alerted = false; return; }
    if (e.state === "waking") {
      // it shudders, dust and pebbles pour off it, the eyes catch fire
      e.wake = Math.min(1, e.st / 0.9); e.alerted = true;
      if (Math.random() < 0.6) Combat.addPart({ x: e.x + rnd(-8, 8), y: e.y - rnd(6, 36), vx: rnd(-10, 10), vy: rnd(-5, 10), g: 220, life: 0.6, col: css(R().ruin[rnd(0, 1) > 0.5 ? 4 : 2]), size: 1, kind: "debris" });
      if (e.st > 1.0) { e.state = "hunt"; e.st = 0; e.cd = 0.4; e.leftPlinth = { x: e.x, y: e.y }; }
      return;
    }
    e.wake = 1;
    if (e.state === "hunt") {
      e.face = Math.cos(toP) >= 0 ? 1 : -1;
      if (e.st > 0.5 && d > 34) { e.state = "hop"; e.st = 0; e.hopA = toP + rnd(-0.3, 0.3); e.hopD = Math.min(30, d - 26); sfx(api, "stoneHop"); }
      e.cd -= dt;
      if (e.cd <= 0 && d < 170) {
        const r = Math.random();
        if (d < 64 && r < 0.6) { e.state = "windSlam"; e.st = 0; sfx(api, "inhale"); }
        else if (d > 50 || r < 0.85) { e.state = "windSpikes"; e.st = 0; e.aim = toP; sfx(api, "stoneGrind"); }
        else { e.state = "windSlam"; e.st = 0; }
      }
    } else if (e.state === "hop") {
      // a statue can't walk: it hops, heavily, and lands with a grind
      const u = Math.min(1, e.st / 0.32);
      e.z = Math.sin(u * Math.PI) * 9;
      tryMove(e, Math.cos(e.hopA) * (e.hopD / 0.32) * dt, Math.sin(e.hopA) * (e.hopD / 0.32) * dt); e.moving = true;
      if (u >= 1) { e.z = 0; e.state = "hunt"; e.st = 0; Combat.shake = Math.min(1, Combat.shake + 0.08); for (let k = 0; k < 6; k++) Combat.addPart({ x: e.x + rnd(-8, 8), y: e.y, vx: rnd(-30, 30), vy: rnd(-20, -5), g: 60, life: 0.4, col: css(R().sand[1]), size: 1, kind: "smoke" }); }
    } else if (e.state === "windSlam") {
      // it rises, leaning back, then comes down on the ground in front of it
      e.z = Math.min(1, e.st / 0.6) * 16;
      if (e.st > 0.7) { e.state = "slam"; e.st = 0; e.z = 0; L.fx.push({ kind: "quake", x: e.x, y: e.y + 2, t: 0, dur: 0.5, R: 58, dmg: 2 }); e.hitSet = {}; hitAny(e, e.x, e.y - 6, 22, 2, e.hitSet, "slam"); Combat.shake = Math.min(1, Combat.shake + 0.45); sfx(api, "stone"); }
    } else if (e.state === "slam") {
      if (e.st > 0.12) { e.state = "stuck"; e.st = 0; }
    } else if (e.state === "stuck") {
      // sunk into the broken ground, its light dimmed: open from every side, and blows land harder
      e.armor = 1.5; if (e.st > 1.15) { e.state = "hunt"; e.st = 0; e.cd = rnd(1.4, 2.2); }
    } else if (e.state === "windSpikes") {
      // it plants itself and a crack of sun-light runs toward you; then the stone breaks upward along it
      if (e.st < 0.35) e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 4);
      if (e.st > 0.55) {
        const len = 150, x2 = e.x + Math.cos(e.aim) * len, y2 = e.y + Math.sin(e.aim) * len * 0.85;
        L.fx.push({ kind: "spikes", x: e.x + Math.cos(e.aim) * 14, y: e.y + Math.sin(e.aim) * 10, x2, y2, t: 0, dur: 1.4, dmg: 2 });
        e.state = "spiking"; e.st = 0; sfx(api, "spikes");
      }
    } else if (e.state === "spiking") { if (e.st > 1.0) { e.state = "hunt"; e.st = 0; e.cd = rnd(1.6, 2.4); } }
  };
  E.DRAW.sentinel = (e, ctx, ox, oy, t, g, introY, fl) => {
    const A = kiiArt(), x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), z = Math.round(e.z || 0), U = PAL.R.sun;
    // the plinth it stepped down from stays where it was
    if (e.leftPlinth) ctx.drawImage(A.plinth, Math.round(e.leftPlinth.x - A.w / 2 - ox), Math.round(e.leftPlinth.y - 5 - oy));
    ctx.fillStyle = `rgba(10,12,16,${0.34 - z * 0.008})`; ctx.beginPath(); ctx.ellipse(x, y, 10 - z * 0.15, 3, 0, 0, TAU); ctx.fill();
    const shake = e.state === "waking" ? Math.round(Math.sin(t * 60) * (1 - e.wake * 0.5)) : e.state === "windSpikes" ? Math.round(Math.sin(t * 50)) : 0;
    let sx = 1, sy = 1;
    if (e.state === "hop") { const u = Math.min(1, e.st / 0.32); if (u < 0.15 || u > 0.85) { sx = 1.08; sy = 0.92; } }
    else if (e.state === "windSlam") { sy = 1 + Math.min(1, e.st / 0.6) * 0.06; }
    else if (e.state === "slam" || e.state === "stuck") { sx = 1.06; sy = 0.94; }
    const img = fl ? tinted(A.body) : A.body, bw = Math.round(A.w * sx), bh = Math.round(A.h * sy);
    if (!e.leftPlinth) ctx.drawImage(A.plinth, x - Math.floor(A.w / 2), y - 5);
    const X = x - Math.floor(bw / 2) + shake, Y = y - (e.leftPlinth ? 0 : 5) - bh - z + (e.state === "stuck" ? 2 : 0);
    ctx.save(); if (e.face < 0) { ctx.translate(X + bw, Y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, A.w, A.h, 0, 0, bw, bh); } else ctx.drawImage(img, 0, 0, A.w, A.h, X, Y, bw, bh); ctx.restore();
    // its light: eyes and cracks, from nothing to burning as it wakes; dull while stuck; flaring before a blow
    const lit = (e.wake || 0) * (e.state === "stuck" ? 0.35 : 1), flare = e.state === "windSlam" || e.state === "windSpikes";
    if (lit > 0.05) {
      const col = css(flare && Math.sin(t * 30) > 0 ? U[6] : U[5]), col2 = css(U[3]);
      for (const [ex, ey] of A.eyes) { if (H2(ex, ey, 3) > lit + 0.2) continue; ctx.fillStyle = col; ctx.fillRect(X + Math.round((e.face < 0 ? A.w - 1 - ex : ex) * sx), Y + Math.round(ey * sy), 1, 1); }
      for (let k = 0; k < A.cracks.length; k++) { const [cx, cy] = A.cracks[k]; if (k / A.cracks.length > lit) break; ctx.fillStyle = (k + Math.floor(t * 8)) % 7 === 0 ? col : col2; ctx.fillRect(X + Math.round((e.face < 0 ? A.w - 1 - cx : cx) * sx), Y + Math.round(cy * sy), 1, 1); }
      if (g) glow(g, x, Y + 16, 16 + (flare ? 10 : 0), "255,200,110", 0.35 * lit + (flare ? 0.25 : 0));
    }
    if (flare) telegraph(ctx, x, Y - 8, t);
    if (e.state === "stuck") for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; ctx.fillStyle = "#fff4b8"; ctx.fillRect(Math.round(x + Math.cos(a) * 10), Math.round(Y - 4 + Math.sin(a) * 3), 2, 2); }
  };
  E.NET.sentinel = { ser: (q, o) => { o.z = r1(q.z || 0); o.wk = r2(q.wake); if (q.aim !== undefined) o.am2 = r2(q.aim); if (q.leftPlinth) o.lp = [r1(q.leftPlinth.x), r1(q.leftPlinth.y)]; }, app: (e, o) => { e.nz = o.z; e.wake = o.wk; e.aim = o.am2; if (o.lp) e.leftPlinth = { x: o.lp[0], y: o.lp[1] }; }, tick: (e, dt) => { if (e.nz !== undefined) e.z = (e.z || 0) + (e.nz - (e.z || 0)) * Math.min(1, dt * 14); } };

  // ================================================================== the tiki kahuna
  ST.kahuna = { hp: 72, r: 8, mat: "wood", kb: 90, barY: 50, colors: [css(R().kapa[2]), css(R().sun[4]), css(R().koa[3])] };
  E.SETUP.kahuna = (e) => { e.cd = rnd(1, 2); e.wardCd = rnd(1, 3); e.blinkCd = 0; e.S = Surface(64, 72); e.cape = Array.from({ length: 9 }, (_, k) => ({ a: 0, v: 0, ph: k * 1.3 })); e.walkPh = 0; e.staffA = -Math.PI / 2; };
  const tribeOf = (e, live) => live.filter((q) => q !== e && !q.dead && q.tribe && q.tribe === e.tribe && q.type !== "kahuna");
  AI.kahuna = function (e, dt, t, P, L, api, d, live) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x), allies = tribeOf(e, live);
    e.cd -= dt; e.wardCd -= dt; e.blinkCd -= dt; e.moving = false; e.face = Math.cos(toP) >= 0 ? 1 : -1;
    if (e.state === "gone") {
      // a puff of smoke: he is somewhere else, soon
      if (e.st > 0.45) { const [nx, ny] = e.blinkTo; e.x = nx; e.y = ny; e.state = "appear"; e.st = 0; e.untouchable = false; for (let k = 0; k < 16; k++) Combat.addPart({ x: e.x + rnd(-8, 8), y: e.y - rnd(4, 30), vx: rnd(-30, 30), vy: rnd(-40, 0), g: -10, life: 0.7, col: k & 1 ? "#4a3c52" : "#8a7a96", size: 2, kind: "smoke" }); }
      return;
    }
    if (e.state === "appear") { if (e.st > 0.3) { e.state = "keep"; e.st = 0; } return; }
    if (e.state === "idle" || e.state === "keep") {
      e.state = "keep";
      // keeps his distance behind the fighters, side-stepping
      const want = allies.length ? 140 : 110, rad = d > want + 20 ? 1 : d < want - 20 ? -1 : 0, a = toP + (rad === 0 ? Math.PI / 2 * (Math.sin(t * 0.7 + e.seed) > 0 ? 1 : -1) : rad < 0 ? Math.PI : 0);
      e.moving = tryMove(e, Math.cos(a) * 46 * dt, Math.sin(a) * 46 * dt);
      if (e.moving) e.walkPh += dt * 8;
      if (d < 46 && e.blinkCd <= 0) {
        // too close: gone in smoke, to the far side of the fight
        let best = null; for (let k = 0; k < 18; k++) { const aa = toP + Math.PI + rnd(-1.2, 1.2), rr = rnd(120, 170), nx = P.x + Math.cos(aa) * rr, ny = P.y + Math.sin(aa) * rr * 0.8; if (!Level.solidAt(nx, ny) && Level.walkable(nx, ny) && !Level.solidAt(nx - 6, ny) && !Level.solidAt(nx + 6, ny)) { best = [nx, ny]; break; } }
        if (best) { e.state = "gone"; e.st = 0; e.blinkTo = best; e.blinkCd = 3.5; e.untouchable = true; sfx(api, "blink"); for (let k = 0; k < 16; k++) Combat.addPart({ x: e.x + rnd(-8, 8), y: e.y - rnd(4, 30), vx: rnd(-30, 30), vy: rnd(-40, 0), g: -10, life: 0.7, col: k & 1 ? "#4a3c52" : "#8a7a96", size: 2, kind: "smoke" }); return; }
      }
      // the ward: a fighter of his tribe, the one in the thick of it
      const hurt = allies.filter((q) => dist(q, e) < 240 && !(q.ward && q.ward.hits > 0 && t < q.ward.until)).sort((a2, b2) => dist(a2, P) - dist(b2, P))[0];
      if (hurt && e.wardCd <= 0) { e.state = "chant"; e.st = 0; e.wardOn = hurt; sfx(api, "chant"); return; }
      if (e.cd <= 0 && d < 230 && Level.sight(e.x, e.y - 20, P.x, P.y - 10)) { e.state = "windSkulls"; e.st = 0; sfx(api, "skullCast"); }
    } else if (e.state === "chant") {
      e.staffA = -Math.PI / 2 + Math.sin(e.st * 14) * 0.15;
      if (!e.wardOn || e.wardOn.dead) { e.state = "keep"; e.st = 0; e.wardCd = 1; return; }
      if (e.st > 0.8) {
        const q = e.wardOn; q.ward = { hits: 3, until: t + 7, t0: t };
        if (!q._warded) { const orig = q.blocks; q._warded = 1; q.blocks = function (ang) { if (this.ward && this.ward.hits > 0) { if (Combat.clock - (this.ward.lastT || -9) < 0.05) return true; this.ward.hits--; this.ward.lastT = Combat.clock; return true; } return orig ? orig.call(this, ang) : false; }; }
        e.state = "keep"; e.st = 0; e.wardCd = rnd(6, 8); sfx(api, "wardUp");
      }
    } else if (e.state === "windSkulls") {
      e.staffA = -Math.PI / 2 - Math.min(1, e.st / 0.5) * 0.3;
      if (e.st > 0.6) {
        const n = allies.length ? 2 : 3;
        for (let k = 0; k < n; k++) L.shots.push({ kind: "skull", x: e.x, y: e.y - 30, vx: 0, vy: 0, t: 0, life: 4.4, r: 7, dmg: 1, owner: e.id, orbit: 0.5 + k * 0.22, oa: (k / n) * TAU });
        e.state = "keep"; e.st = 0; e.cd = rnd(3.2, 4.4);
      }
    }
    // a ward fades when its time is up
    for (const q of allies) if (q.ward && (q.ward.hits <= 0 || t > q.ward.until)) q.ward = null;
  };
  // he is drawn whole each frame: a tall figure in an ʻahu ʻula (the feather cape of the chiefs: red, its
  // border and diamonds yellow) that falls from his shoulders past his knees and swings as he moves, open at
  // the front over a ti-leaf skirt; a carved mask under a mahiole (the crested feather helmet); one arm raised
  // when he chants, the other on the spirit staff, which is topped with a little carved head and a plume
  E.DRAW.kahuna = (e, ctx, ox, oy, t, g, introY, fl) => {
    const S = e.S, cx = 32, cy = 64, x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY);
    if (e.state === "gone") { if (g) glow(g, x, y - 20, 24, "170,140,200", 0.3); return; }
    const appear = e.state === "appear" ? Math.min(1, e.st / 0.3) : 1;
    ctx.fillStyle = "rgba(10,12,16,0.32)"; ctx.beginPath(); ctx.ellipse(x, y, 9, 2.5, 0, 0, TAU); ctx.fill();
    const reuse = !fl && !!S.p && K.perf.reuse(e);
    const chanting = e.state === "chant" || e.state === "windSkulls";
    paint: { if (reuse) break paint; begin(S);
      const pp = painterOn(S, fl), { put } = pp, KO = P8("koa"), KP = P8("kapa"), U = P8("sun"), FE = P8("fern"), O = P8("obsidian"), SK = P8("skin"), f = e.face || 1;
      const step = e.moving ? Math.sin(e.walkPh) : 0, bob = e.moving ? -Math.abs(step) * 1.2 : Math.sin(t * 2 + e.ph) * 0.5;
      const X = (lx) => cx + lx * f, B0 = cy + bob;
      const sway = e.cape.reduce((a, c) => a + c.a, 0) / e.cape.length;
      // the cape behind him: shoulders at y-34, hem at y-6, wider at the hem, swinging back as he moves
      for (let yy = -34; yy <= -5; yy++) {
        const u = (yy + 34) / 29, half = 5 + u * 7.5, lag = -f * sway * u * u * 9;
        for (let xx = -Math.ceil(half); xx <= half; xx++) {
          const px = X(xx) + lag, edge = Math.abs(xx) > half - 1.2 || yy > -7, dia = Math.abs(((xx + 40) % 6) - 3) + Math.abs(((yy + 40) % 8) - 4) < 2.2;
          const fold = (((xx + 40) % 4) === 0 && u > 0.15) ? -1 : (((xx + 40) % 4) === 1 && u > 0.15) ? 1 : 0;   // the feathers hang in folds: a shadowed crease, a lit ridge
          put(px, B0 + yy, edge ? U[4] : dia && u > 0.25 ? U[4] : fold < 0 ? KP[0] : fold > 0 || xx * f < -half * 0.4 ? KP[2] : KP[1]);
        }
      }
      // legs, the stepping foot lifting
      for (const s of [-1, 1]) { const lift = (s > 0 ? step > 0.3 : step < -0.3) ? 1 : 0; for (let yy = -9; yy <= 0; yy++) { put(X(s * 3 - 1), cy + yy - lift, KO[4]); put(X(s * 3), cy + yy - lift, KO[3]); put(X(s * 3 + 1), cy + yy - lift, KO[2]); } put(X(s * 3 + 2), cy - lift, KO[1]); }
      // the ti-leaf skirt, leaves fluttering
      for (let k = -5; k <= 5; k++) { const flap = Math.round(Math.sin(t * 7 + k) * 0.6); for (let r = 0; r < 8; r++) put(X(k + (r > 5 ? flap : 0)), B0 - 13 + r + ((k & 1) ? 1 : 0), r === 7 ? FE[2] : (k + r) & 1 ? FE[4] : FE[3]); }
      // the torso: koa, kākau bands across the chest, the cape's tie at the throat
      for (let yy = -27; yy <= -13; yy++) for (let xx = -4; xx <= 4; xx++) { const l = -xx * f * 0.25 - (yy + 20) * 0.04; let c = l > 0.5 ? KO[5] : l > 0 ? KO[4] : KO[3]; if (yy === -22 || yy === -19) c = KO[1]; put(X(xx), B0 + yy, c); }
      for (let xx = -3; xx <= 3; xx++) put(X(xx), B0 - 28, U[4]);
      // the mask (the island's Kū face, the tongue kept in), its edges turned
      for (let yy = -15; yy <= 0; yy++) for (let xx = -6; xx <= 6; xx++) {
        const u = xx / 6.5, v = (yy + 15) / 15, code = Props.kuFace(u * f, v);
        let col = code === 1 ? KO[5] : code === 2 ? KO[1] : code === 3 ? (chanting ? FE[6] : U[6]) : code === 4 || code === 7 ? O[0] : code === 5 ? KP[3] : code === 6 ? O[0] : code === 8 ? KP[1] : code === 9 ? O[1] : (xx * f < -3 ? KO[4] : KO[3]);
        if (Math.abs(xx) === 6) col = KO[1];
        put(X(xx), B0 - 30 + yy, col);
      }
      // the mahiole: a helmet of yellow feathers with a crest of red running over it
      for (let yy = -9; yy <= 0; yy++) for (let xx = -7; xx <= 7; xx++) {
        const r = Math.hypot(xx / 7, (yy + 1) / 6); if (r > 1 || yy > -1 + (Math.abs(xx) > 5 ? -1 : 0)) continue;
        put(X(xx), B0 - 45 + yy, Math.abs(xx) < 2 ? (yy & 1 ? KP[2] : KP[1]) : r > 0.85 ? U[2] : xx * f < 0 ? U[5] : U[4]);
      }
      for (let yy = -15; yy <= -9; yy++) for (let xx = -1; xx <= 1; xx++) if (Math.abs(xx) <= (yy + 16) * 0.3 + 0.5) put(X(xx) + (K.W ? Math.round(K.W.x * (yy + 9) * -0.15) : 0), B0 - 45 + yy, xx === 0 ? KP[2] : KP[1]);
      // arms: the staff hand low at his side; the other raised to the sky when he chants
      const sa = e.staffA || -Math.PI / 2, hx = X(7), hy = B0 - 16;
      pp.line(X(4), B0 - 26, hx, hy, SK[2]); put(hx, hy, SK[3]);
      if (chanting) { pp.line(X(-4), B0 - 26, X(-8), B0 - 36, SK[2]); put(X(-8), B0 - 37, SK[3]); put(X(-9), B0 - 38, SK[3]); }
      else pp.line(X(-4), B0 - 26, X(-6), B0 - 16, SK[2]);
      // the spirit staff
      const len = 36, tx = hx + Math.cos(sa) * (len - 10), ty = hy + Math.sin(sa) * (len - 10);
      pp.line(hx - Math.cos(sa) * 10, hy - Math.sin(sa) * 10, tx, ty, KO[3]);
      pp.dome(tx, ty - 2, 3, 3.6, 0, (l) => rampI(KO, 3 + l * 2, 1, 5));
      put(tx - 1, ty - 3, chanting ? FE[6] : U[5]); put(tx + 1, ty - 3, chanting ? FE[6] : U[5]);
      for (let k = -2; k <= 2; k++) for (let r = 0; r < 5; r++) put(tx + k * 0.8 + (K.W ? K.W.x * r * 0.3 : 0), ty - 6 - r, k === 0 ? KP[3] : r > 3 ? U[4] : KP[2]);   // a plume of feathers
    }
    if (reuse ? !!S.p : flush(S, true)) { ctx.globalAlpha = appear; ctx.drawImage(S.c, x - cx, y - cy); ctx.globalAlpha = 1; }
    // calling: the staff's light, a ring of glyphs underfoot, a thread of light to the one being warded
    const sa = e.staffA || -Math.PI / 2, f = e.face || 1, tx = x + f * 7 + Math.cos(sa) * 26, ty = y - 16 + Math.sin(sa) * 26;
    if (chanting) {
      if (g) glow(g, tx, ty, 26, "140,240,160", 0.55);
      for (let k = 0; k < 12; k++) { const a = t * 2 + (k / 12) * TAU; ctx.fillStyle = css(k & 1 ? PAL.R.sun[5] : PAL.R.fern[6]); ctx.fillRect(Math.round(x + Math.cos(a) * 15), Math.round(y + Math.sin(a) * 5), 1, 1); }
      telegraph(ctx, x, y - 62, t);
    }
    if (e.state === "chant" && e.wardOn && !e.wardOn.dead) { const q = e.wardOn, n = 24; for (let k = 0; k <= n; k++) { const u = k / n, px2 = tx + (q.x - ox - tx) * u, py2 = ty + (q.y - oy - 20 - ty) * u - Math.sin(u * Math.PI) * 14; if ((k + Math.floor(t * 20)) % 3) { ctx.fillStyle = css(PAL.R.sun[5]); ctx.fillRect(Math.round(px2), Math.round(py2), 1, 1); } } }
  };
  // the wards: drawn over any warded creature (a ring of light that cracks with each blow it turns)
  const drawWards = (ctx, L, ox, oy, t, g) => {
    for (const q of L.enemies) {
      if (q.dead || !q.ward || q.ward.hits <= 0) continue;
      const x = q.x - ox, y = q.y - oy - 16, r = (q.r || 8) + 10, n = 30, hits = q.ward.hits, U = PAL.R.sun;
      for (let k = 0; k < n; k++) { if (hits < 3 && (k % (hits + 2)) === 0) continue; const a = (k / n) * TAU + t * 1.2, w = Math.sin(a * 3 + t * 5); ctx.fillStyle = css(w > 0.4 ? U[6] : U[4]); ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.8), 1, 1); }
      if (g) glow(g, x, y, r + 8, "255,220,130", 0.22);
    }
  };
  E.drawWards = drawWards;
  E.NET.kahuna = { ser: (q, o) => { o.sa = r2(q.staffA); if (q.wardOn) o.wo = q.wardOn.id; o.ut = q.untouchable ? 1 : 0; }, app: (e, o) => { e.staffA = o.sa; e.untouchable = !!o.ut; e.wardOn = o.wo && Level.cur && Level.cur.proxies ? Level.cur.proxies.get(o.wo) : null; } };

  // ================================================================== Moʻo, the cliff lizard
  ST.moo = { hp: 80, r: 9, mat: "flesh", kb: 70, barY: 22, colors: [css(R().palm[3]), css(R().sun[4]), css(R().palm[1])] };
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
      const pp = painterOn(S, fl), { put } = pp, PA = P8("palm"), FE = P8("fern"), U = P8("sun"), O = P8("obsidian"), HB = P8("hibiscus");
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
          if (Math.abs(across) < 0.22 && u > 0.08 && u < 0.85) c = U[l > 0.2 ? 5 : 4];                   // the gold stripe down its back
          else if (H2(i, Math.round(across * 3), 7) > 0.74 && Math.abs(across) > 0.38 && Math.abs(across) < 0.8) c = O[1];   // dark spots
          else if (u > 0.62 && ((i & 1) === 0) && Math.abs(across) < 0.6) c = U[3];        // the tail ringed in gold
          if (Math.abs(across) > 0.86) c = PA[1];
          put(px + xx, py + yy, c);
        }
      }
      // the head: a blunt wedge with gold eyes; the dewlap fanning out beneath it; the tongue
      const [hx, hy] = L2(0), [nx2, ny2] = L2(1), ha = Math.atan2(hy - ny2, hx - nx2), ca = Math.cos(ha), sa = Math.sin(ha);
      if (e.dew > 0.05) for (let k = -6; k <= 6; k++) { const a = ha + Math.PI / 2 + k * 0.12, len = 4 + e.dew * 6 * (1 - Math.abs(k) / 7); for (let r = 2; r < len; r++) put(hx - ca * 2 + Math.cos(a) * r * 0.6, hy - sa * 2 + Math.sin(a) * r, r > len - 1.5 ? U[4] : k & 1 ? HB[3] : HB[2]); }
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
        for (let r = 6; r < len; r++) put(hx + Math.cos(a) * r, hy + Math.sin(a) * r, HB[2]);
        for (const s of [-1, 1]) put(hx + Math.cos(a) * len + Math.cos(a + s * 0.7) * 2, hy + Math.sin(a) * len + Math.sin(a + s * 0.7) * 2, HB[3]);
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
  ST.mite = { hp: 14, r: 6, mat: "flesh", kb: 160, barY: 14, colors: [css(R().bio_teal[6]), css(R().bio_violet[2]), css(R().sun[4])] };
  E.SETUP.nest = (e) => { e.hatch = rnd(1, 2.5); e.kids = []; e.S = Surface(60, 50); e.sacs = []; const r = K.rng(e.id * 7); for (let k = 0; k < 7; k++) e.sacs.push({ x: -14 + r() * 28, y: -18 + r() * 14, rx: 4 + r() * 4, ry: 4 + r() * 5, ph: r() * 6 }); e.sacs.sort((a, b) => a.y - b.y); };
  E.SETUP.mite = (e) => { e.cd = rnd(0.5, 1.2); e.z = 0; e.va = Math.random() * TAU; e.legPh = 0; e.hitSet = {}; };
  AI.nest = function (e, dt, t, P, L, api, d, live) {
    e.moving = false; e.kids = e.kids.filter((k) => !k.dead);
    if (!e.alerted) return;
    e.hatch -= dt;
    // it breathes; when it's ready and there's room, a sac splits and a mite crawls out
    if (e.hatch <= 0 && e.kids.length < 3 && d < 300) {
      e.state = "hatch"; e.st = 0; e.hatch = rnd(3.2, 4.4);
      const a = rnd(0, TAU), m = E.spawn("mite", e.x + Math.cos(a) * 14, e.y + 4 + Math.sin(a) * 6, e.tribe || 0, L);
      if (m) { m.alerted = true; m.enter = "burst"; m.introT = 0.35; L.enemies.push(m); e.kids.push(m); sfx(api, "squelch"); }
    }
    if (e.state === "hatch" && e.st > 0.5) e.state = "idle";
  };
  AI.mite = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x);
    e.cd -= dt; e.moving = false;
    const run = (a, sp) => { e.va += angDiff(a, e.va) * Math.min(1, dt * 16); e.moving = tryMove(e, Math.cos(e.va) * sp * dt, Math.sin(e.va) * sp * dt); if (e.moving) e.legPh += sp * dt * 0.6; if (!e.moving) e.va += rnd(1, 2); };
    if (!e.alerted) { if (Math.random() < dt) e.va += rnd(-2, 2); run(e.va, 18); return; }
    if (e.state === "idle" || e.state === "skitter") {
      e.state = "skitter";
      // zig, zag, freeze: closing in
      if (!e.zig || e.zig.t <= 0) e.zig = { t: rnd(0.12, 0.28), a: toP + rnd(-1, 1), wait: rnd(0.05, 0.25) };
      if (e.zig.t > 0) { e.zig.t -= dt; run(e.zig.a, d > 44 ? 150 : 90); } else { e.zig.wait -= dt; if (e.zig.wait <= 0) e.zig = null; }
      if (e.cd <= 0 && d < 52) { e.state = "crouch"; e.st = 0; e.aim = toP; sfx(api, "chitter"); }
    } else if (e.state === "crouch") { e.aim = toP; if (e.st > 0.26) { e.state = "pounce"; e.st = 0; e.hitSet = {}; sfx(api, "mitePounce"); } }
    else if (e.state === "pounce") {
      const u = Math.min(1, e.st / 0.3); e.z = Math.sin(u * Math.PI) * 9;
      tryMove(e, Math.cos(e.aim) * 190 * dt, Math.sin(e.aim) * 190 * dt); e.moving = true;
      hitAny(e, e.x, e.y - 4, 10, 1, e.hitSet, "mite");
      if (u >= 1) { e.z = 0; e.state = "skitter"; e.st = 0; e.cd = rnd(0.9, 1.5); e.zig = { t: 0.3, a: e.aim + Math.PI + rnd(-0.6, 0.6), wait: 0.1 }; }
    }
  };
  E.ON_DEATH.nest = (e) => { for (let k = 0; k < 30; k++) { const a = Math.random() * TAU; Combat.addPart({ x: e.x, y: e.y - 10, vx: Math.cos(a) * rnd(30, 110), vy: Math.sin(a) * rnd(20, 80) - 40, g: 240, life: rnd(0.5, 1), col: k % 2 ? css(R().bio_violet[4]) : css(R().bio_teal[6]), size: 2, kind: "debris" }); } for (const k of e.kids || []) if (!k.dead) k.alerted = true; };
  E.ON_DEATH.mite = (e) => { for (let k = 0; k < 8; k++) { const a = Math.random() * TAU; Combat.addPart({ x: e.x, y: e.y - 4, vx: Math.cos(a) * rnd(20, 60), vy: Math.sin(a) * rnd(20, 60) - 20, g: 160, life: 0.5, col: css(R().bio_teal[6]), size: 1, kind: "ember", glow: true }); } };
  E.DRAW.nest = (e, ctx, ox, oy, t, g, introY, fl) => {
    const S = e.S, cx = 30, cy = 44, x = Math.round(e.x - ox), y = Math.round(e.y - oy);
    const reuse = !fl && !!S.p && K.perf.reuse(e);
    const alive = Math.max(1, Math.ceil(e.sacs.length * (e.hp / e.max)));
    paint: { if (reuse) break paint; begin(S);
      const pp = painterOn(S, fl), BV = P8("bio_violet"), BT = P8("bio_teal");
      // tendrils clutching the stone
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, len = 14 + (k % 3) * 4; for (let r = 4; r < len; r++) pp.put(cx + Math.cos(a) * r + Math.sin(r * 0.5 + k) * 1.2, cy - 4 + Math.sin(a) * r * 0.45, r > len - 3 ? BV[2] : BV[3]); }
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
    if (g) glow(g, x, y - 12, 40, "92,226,200", 0.35 + 0.15 * Math.sin(t * 2.2 + e.id));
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
  E.NET.mite = { ser: (q, o) => { o.z = r1(q.z || 0); o.va = r2(q.va); o.lp = r1(q.legPh); }, app: (e, o) => { e.z = o.z; e.va = o.va; e.legPh = o.lp; } };
  E.NET.nest = { ser: () => {}, app: () => {} };
  E.lib4 = { painterOn, lightOf, hitAny, faceFoot, rampI, keyOf, freeNear };
})();
