// Kaʻimi's workshop: the house of the one rescued from the Turning Heart.
// Kaʻimi kept the heiau's machine (the sun-clock under the temple) until the sorcerer caged her and made her
// build him clockwork kiʻi. Freed, she has come to your island and set up a workshop on the plot east of the
// forge, and she builds you Manu, a clockwork bird (see js/manu.js, and Gear.MANU).
//   Outside: a house of ʻohe (bamboo) poles lashed with cord on a stone footing, roofed with an old canoe hull
//   turned upside down, a windmill of lauhala sails turning on its own post beside it (its shaft goes into
//   the wall), a brass gear hung by the door for a sign, shells strung across the doorway.
//   Inside: bamboo walls, a packed red-earth floor in sawdust and shavings; a great flywheel on the back wall,
//   driven by the windmill, belting a lathe; her bench with a half-built automaton on it; a slate of chalk
//   plans (where you choose Manu's kit); shelves of parts; Manu's perch.
//   Kaʻimi: an old woman, quick and cheerful, white hair in a bun skewered with two koa pins, a pearl-shell
//   lens over one eye, brass bangles, a kapa apron with pockets full of tools. She works at the bench
//   (tapping, sparks), turns things on the lathe, chalks plans on the slate, oils the flywheel.
(function () {
  const T = K.TILE;
  const MW = 15, MH = 10, W = MW * T, H = MH * T;
  const N = (window.Workshop = { W, H });
  N.DOOR = { x0: 6.6 * T, x1: 8.4 * T };
  N.ENTRY = { x: 7.5 * T, y: H - 1.3 * T };
  N.FLOOR_TOP = 3.1 * T;
  N.BENCH = { x: 3.2 * T, y: 5.4 * T };          // her workbench
  N.LATHE = { x: 11.6 * T, y: 4.6 * T };         // the lathe, belted to the flywheel
  N.WHEEL = { x: 11.6 * T, y: 1.5 * T };         // the flywheel on the back wall
  N.SLATE = { x: 5.4 * T, y: 1.3 * T };          // the slate of plans: Manu's kits
  N.PERCH = { x: 13.2 * T, y: 7.6 * T };
  N.SHELF = { x: 0.9 * T, y: 7.8 * T };
  const P = () => PAL.R, pkc = (c) => PAL.pk(c), css = (c) => PAL.css(c), B = (x, y) => PAL.bayer(x, y), H2 = K.hash2;

  // ---------------------------------------------------------------- the room
  function bakeRoom() {
    const [cv, c] = K.canvas(W, H), im = c.createImageData(W, H), d = new Uint32Array(im.data.buffer), R = P();
    const GL = R.glyph.map(pkc), KO = R.koa.map(pkc), SO = R.soil.map(pkc), KP = R.kapa.map(pkc), O = R.obsidian.map(pkc), LH = R.lauhala.map(pkc), TA = R.taro.map(pkc);
    const wallH = Math.round(N.FLOOR_TOP), doorY = H - 0.6 * T;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let col;
      if (y < wallH) {
        // ʻohe: upright bamboo poles, each round (lit on its left), with a node ring every so often; two rails
        // of cord-lashed bamboo across them
        const pw = 7, pole = Math.floor(x / pw), lx = x - pole * pw, node = ((y + ((H2(pole, 1, 3) * 20) | 0)) % 23) === 0;
        col = lx === 0 ? O[1] : lx === 1 ? GL[4] : lx < 4 ? GL[3] : lx < 6 ? GL[2] : GL[1];
        if (H2(pole, 2, 3) > 0.7 && lx > 1 && lx < 6) col = lx < 4 ? TA[3] : TA[2];                  // a greener pole here and there
        if (node) col = lx < 4 ? GL[2] : GL[1];
        for (const ry of [18, 58]) if (y >= ry && y < ry + 5) { col = y === ry ? GL[4] : y === ry + 4 ? O[1] : GL[3]; if ((x % 28) < 3 && y > ry) col = (y & 1) ? KO[1] : LH[2]; }
        if (y < 6) col = y === 5 ? O[0] : y < 2 ? KO[4] : KO[2];
        if (y > wallH - 4) col = y === wallH - 1 ? O[0] : KO[1];
      } else if (x < 10 || x >= W - 10) {
        col = x === 9 || x === W - 10 ? O[0] : (x % 10) < 2 ? KO[1] : KO[2];
      } else if (y >= doorY) {
        const inDoor = x > N.DOOR.x0 && x < N.DOOR.x1;
        col = inDoor ? (y > doorY + 4 ? pkc([60, 40, 26]) : KO[2]) : y === Math.ceil(doorY) ? O[0] : KO[2];
      } else {
        // the floor: packed red earth, swept smooth (broad soft patches of tone, edges dithered); drifts of
        // sawdust and curled shavings under the bench and the lathe; a dropped gear or two
        // fine grain: small clods of tone (three of the soil ramp), a few pebbles, faint drag marks of a broom
        const n = K.noise(x / 7, y / 7) * 0.7 + K.noise(x / 31 + 5, y / 31) * 0.3, q = B(x, y) * 0.12;
        col = n + q > 0.66 ? SO[4] : n + q > 0.36 ? SO[3] : SO[2];
        if (H2(x >> 1, y >> 1, 17) > 0.992) col = (x & 1) ? SO[5] : SO[1];
        if ((y + Math.round(K.noise(x / 40, 3) * 6)) % 11 === 0 && K.noise(x / 18, y / 60) > 0.6) col = SO[2];
        const dust = Math.max(Math.max(0, 1 - Math.hypot(x - N.BENCH.x, (y - N.BENCH.y - 6) * 1.8) / 46), Math.max(0, 1 - Math.hypot(x - N.LATHE.x, (y - N.LATHE.y - 4) * 1.8) / 32));
        if (dust > 0) {
          const cl = K.noise(x / 3 + 3, y / 3) * 0.6 + dust;
          if (cl > 0.95) col = (x + y) % 5 === 0 ? GL[3] : GL[4];
          else if (cl > 0.82 && B(x, y) > 0.1) col = GL[2];
          const sx = Math.floor(x / 7), sy = Math.floor(y / 7);
          if (dust > 0.3 && H2(sx, sy, 31) > 0.93) { const cx2 = sx * 7 + 3, cy2 = sy * 7 + 3, r = Math.hypot(x - cx2, y - cy2), a2 = Math.atan2(y - cy2, x - cx2); if (r > 1.2 && r < 2.2 && a2 > -1.5 && a2 < 2.2) col = GL[5]; }
        }
        if (H2(x >> 3, y >> 3, 12) > 0.995 && Math.hypot((x & 7) - 3.5, (y & 7) - 3.5) < 2.2) col = (x + y) & 1 ? PAL.pk(PAL.R.brass[4]) : PAL.pk(PAL.R.brass[2]);
        const mx = x - N.ENTRY.x, my = y - (H - 2.1 * T);
        if (Math.abs(mx) < 26 && Math.abs(my) < 9) { const edge = Math.abs(mx) > 24 || Math.abs(my) > 7; col = edge ? LH[0] : ((((x >> 2) + (y >> 2)) & 1) ? LH[3] : LH[2]); }
        if (y < wallH + 6) col = (y - wallH) < 2 ? O[0] : SO[1];
      }
      d[y * W + x] = col;
    }
    c.putImageData(im, 0, 0);
    // the slate of plans: a dark board in a koa frame, chalked with gears, a bird, arrows, sums
    const sx = Math.round(N.SLATE.x - 40), sy = Math.round(N.SLATE.y - 22);
    c.fillStyle = css(R.koa[1]); c.fillRect(sx - 2, sy - 2, 84, 48); c.fillStyle = css(R.koa[4]); c.fillRect(sx - 2, sy - 2, 84, 1);
    c.fillStyle = "#26282c"; c.fillRect(sx, sy, 80, 44);
    c.fillStyle = "#c8c8c0";
    const chalk = (x, y) => c.fillRect(sx + Math.round(x), sy + Math.round(y), 1, 1);
    for (let a = 0; a < 6.28; a += 0.12) { chalk(16 + Math.cos(a) * 9, 16 + Math.sin(a) * 9); if (Math.cos(a * 8) > 0.6) chalk(16 + Math.cos(a) * 11, 16 + Math.sin(a) * 11); }
    for (let a = 0; a < 6.28; a += 0.2) chalk(31 + Math.cos(a) * 5, 9 + Math.sin(a) * 5);
    // the bird: a body, a wing, a beak; and its parts beside it
    for (let a = 0; a < 6.28; a += 0.15) chalk(56 + Math.cos(a) * 9, 22 + Math.sin(a) * 5);
    for (let k = 0; k < 10; k++) { chalk(52 + k, 18 - k * 0.8); chalk(66 + k * 0.6, 21 - k * 0.2); }
    chalk(62, 20); chalk(67, 22); chalk(68, 22);
    for (let k = 0; k < 12; k++) { chalk(8 + k * 5, 36); if (k % 3 === 0) chalk(8 + k * 5, 37); }
    for (let k = 0; k < 14; k++) chalk(36 + k, 30 + Math.sin(k) * 2);
    c.fillStyle = css(R.kapa[3]); c.fillRect(sx + 74, sy + 40, 4, 2);                                   // a stub of chalk on the ledge
    // shelves on the left wall: parts in coconut bowls, coils of cord, a stack of gears, a jar of oil
    return cv;
  }

  // ---------------------------------------------------------------- Kaʻimi
  const KF = {};
  function kFrame(kind, leg, arm) {
    const key = kind + leg + ":" + arm; if (KF[key]) return KF[key];
    const R = P(), SK = R.skin, HR = [[184, 178, 170], [214, 208, 198], [240, 236, 228]], KP = R.kapa, BR = R.brass, w = 24, h = 32, cx = 11.5;
    const side = kind === "side", back = kind === "back", sit = kind === "sit";
    const img = Ruins.raster(w, h, (x, y) => {
      const px = x + 0.5 - cx, hx = side ? px - 1.5 : px;
      // the bun, skewered with two koa pins
      if (Math.hypot(hx + (side ? -2 : 0), (y - 2.6) * 1.15) < 3.4) return pkc((x + y) % 4 === 0 ? HR[0] : y < 2 ? HR[2] : HR[1]);
      if ((Math.abs(x - (side ? 10 : 8) - (y - 1) * 0.9) < 0.6 || Math.abs(x - (side ? 16 : 15) + (y - 1) * 0.9) < 0.6) && y < 5) return pkc(R.koa[2]);
      // the head: white hair framing a brown face; a pearl-shell lens over one eye
      const hr = Math.hypot(hx / 6.4, (y - 9) / 6);
      if (hr < 1) {
        const face = !back && (side ? hx > -1.2 && y > 6.5 : Math.hypot(hx / 5.2, (y - 10.2) / 4.6) < 1 && y > 6.6);
        if (!face) return pkc(y < 6 && hx < 0 ? HR[2] : (x * 3 + y) % 5 === 0 ? HR[0] : HR[1]);
        let c = hx < -2 ? SK[2] : SK[3];
        // the lens: a ring of brass round a disc of pearl shell, a glint in it
        const lx = side ? 3.2 : 2.6, lens = Math.hypot(hx - lx, y - 9.5);
        if (lens < 2.2 && (!side || hx > 0)) c = lens > 1.5 ? BR[4] : (x + y) % 3 === 0 ? [250, 250, 240] : [196, 220, 222];
        else if (!side && Math.abs(hx + 2.6) < 0.6 && y >= 9 && y <= 10) c = y === 9 ? [20, 14, 24] : [40, 28, 40];
        if (y === 12 && Math.abs(hx - (side ? 3 : 0)) < (side ? 1 : 2) ) c = R.hibiscus[1];               // a wide smile
        if (y === 8 && !side && Math.abs(hx + 2.6) < 1.2) c = HR[0];                                     // a white brow
        return pkc(c);
      }
      // neck; the dress (a dark kapa) under a cream apron with pockets of tools; brass bangles on the arms
      if (y >= 14 && y < 16 && Math.abs(hx) < 1.6) return pkc(SK[2]);
      const armL = !side && Math.abs(px + 5) < 1.3 && y >= 16 && y < 24, armR = !side && Math.abs(px - 5) < 1.3 && y >= 16 && y < 24 - (arm ? 3 : 0);
      if (sit && arm && Math.abs(px - 5 + (arm > 1 ? 2 : 0)) < 1.3 && y >= 16 && y < 22) return pkc(y === 19 ? BR[5] : SK[3]);
      if (armL || armR || (side && Math.abs(px - (leg === 1 ? 2 : leg === 2 ? -2 : 0)) < 1.2 && y >= 16 && y < 23)) return pkc(y === 20 ? BR[5] : y === 21 ? BR[3] : px < 0 ? SK[3] : SK[2]);
      if (y >= 16 && y < 27 && Math.abs(hx) < 3.6 + (y > 21 ? (y - 21) * 0.35 : 0)) {
        if (back) return pkc(y === 18 ? KP[3] : (x + y) % 4 === 0 ? R.obsidian[3] : R.obsidian[2]);
        const apron = y >= 17 && Math.abs(hx) < 2.8 + (y > 21 ? (y - 21) * 0.3 : 0);
        if (apron) {
          if (y >= 21 && y <= 23 && (Math.abs(hx + 1.4) < 1 || Math.abs(hx - 1.6) < 1)) return pkc(y === 21 ? R.lauhala[1] : R.lauhala[2]);   // pockets
          if (y === 20 && Math.abs(hx - 1.6) < 0.6) return pkc(R.koa[1]);                                     // a tool's handle sticking up
          return pkc(y === 17 ? R.lauhala[2] : hx < -1.5 ? R.lauhala[3] : KP[3]);
        }
        return pkc(y === 16 ? R.obsidian[1] : hx < 0 ? R.obsidian[3] : R.obsidian[2]);
      }
      if (!sit) {
        const lo = side ? [leg === 1 ? 2.5 : leg === 2 ? -2.5 : 0.5, leg === 1 ? -2.5 : leg === 2 ? 2.5 : -0.5] : [-1.8, 1.8], lift = [leg === 1 ? 1 : 0, leg === 2 ? 1 : 0];
        for (let k = 0; k < 2; k++) if (y >= 27 - lift[k] && y < 32 - lift[k] && Math.abs(px - lo[k]) < 1.1 + (y === 31 - lift[k] ? 0.6 : 0)) return pkc(SK[2]);
      } else if (y >= 26 && y < 29 && Math.abs(px) < 6) return pkc(y === 26 ? SK[3] : SK[2]);
      return 0;
    }, true);
    KF[key] = img; return img;
  }
  N.portrait = () => kFrame("front", 0, 0);
  N.duelArt = () => kFrame("front", 0, 0);
  // her day: at the bench (tapping), at the lathe (turning), at the slate (chalking), oiling the flywheel
  function kaimi() {
    if (!N.kai) N.kai = { x: N.BENCH.x + 30, y: N.BENCH.y + 8, state: "bench", t: 0, next: 5 + Math.random() * 5, face: -1, look: "sit", walkPh: 0 };
    return N.kai;
  }
  const freeAt = (x, y) => { N.ignoreK = true; const s2 = N.solidAt(x, y) || N.solidAt(x - 5, y) || N.solidAt(x + 5, y); N.ignoreK = false; return !s2; };
  function go(k, x, y, then) { k.state = "walk"; k.tx = x; k.ty = y; k.then = then; k.t = 0; k.stuck = 0; }
  const SPOTS = { bench: { x: N.BENCH.x + 30, y: N.BENCH.y + 8 }, lathe: { x: N.LATHE.x - 30, y: N.LATHE.y + 8 }, slate: { x: N.SLATE.x, y: N.FLOOR_TOP + 14 }, oil: { x: N.WHEEL.x - 12, y: N.FLOOR_TOP + 14 } };
  function pick(k) {
    const r = Math.random();
    if (r < 0.4) go(k, SPOTS.bench.x, SPOTS.bench.y, "bench");
    else if (r < 0.65) go(k, SPOTS.lathe.x, SPOTS.lathe.y, "lathe");
    else if (r < 0.85) go(k, SPOTS.slate.x, SPOTS.slate.y, "slate");
    else go(k, SPOTS.oil.x, SPOTS.oil.y, "oil");
  }
  function kUpdate(dt, t, px, py) {
    const k = kaimi(); k.t += dt;
    const near = Math.hypot(px - k.x, py - k.y) < 46;
    if (N.work > 0 && !(k.state === "bench" || (k.state === "walk" && k.then === "bench"))) go(k, SPOTS.bench.x, SPOTS.bench.y, "bench");
    if (k.state === "walk") {
      const dx = k.tx - k.x, dy = k.ty - k.y, d = Math.hypot(dx, dy), sp = (N.work > 0 ? 100 : 60) * dt;
      if (d < 2) { k.state = k.then; k.t = 0; k.next = 4 + Math.random() * 6; k.moving = false; }
      else {
        const mx = (dx / d) * Math.min(sp, d), my = (dy / d) * Math.min(sp, d); let moved = false;
        if (freeAt(k.x + mx, k.y)) { k.x += mx; moved = true; } if (freeAt(k.x, k.y + my)) { k.y += my; moved = true; }
        if (!moved) { k.stuck += dt; if (k.stuck > 0.8) { k.x = k.tx; k.y = k.ty; } }
        k.moving = moved; k.walkPh += dt * 11; k.face = Math.abs(dx) > 2 ? (dx > 0 ? 1 : -1) : k.face; k.look = Math.abs(dx) > Math.abs(dy) * 0.8 ? "side" : dy < 0 ? "back" : "front";
      }
    } else {
      k.moving = false;
      k.look = k.state === "bench" ? "sit" : k.state === "slate" || k.state === "oil" ? "back" : k.state === "lathe" ? "side" : "front";
      if (k.state === "lathe") k.face = 1;
      if (k.t > k.next && N.work <= 0 && !near) pick(k);
      if (near && !(k.state === "bench" && N.work > 0)) { if (k.look !== "sit") k.look = "front"; k.face = px >= k.x ? 1 : -1; }
    }
    N.NPC = { x: k.x, y: k.y };
    return k;
  }

  N.build = function () { N.ground = bakeRoom(); N.work = 0; N.sparks = []; };
  // she sets to work: a kit built or tuned; she bends over the bench, tapping fast, sparks flying
  N.work = 0;
  N.tinker = function () { N.work = 2.4; };
  N.inkWork = N.tinker;
  N.solidAt = function (x, y) {
    if (y > H - 0.6 * T) return !(x > N.DOOR.x0 + 4 && x < N.DOOR.x1 - 4) || y > H + 30;
    if (x < 0.4 * T || x > W - 0.4 * T || y < N.FLOOR_TOP + 4) return true;
    if (Math.abs(x - N.BENCH.x) < 34 && Math.abs(y - N.BENCH.y + 2) < 9) return true;
    if (Math.abs(x - N.LATHE.x) < 22 && Math.abs(y - N.LATHE.y) < 8) return true;
    if (Math.abs(x - N.PERCH.x) < 6 && Math.abs(y - N.PERCH.y) < 4) return true;
    if (Math.abs(x - N.SHELF.x) < 20 && Math.abs(y - N.SHELF.y) < 10) return true;
    if (!N.ignoreK && N.NPC && Math.abs(x - N.NPC.x) < 7 && Math.abs(y - N.NPC.y) < 5) return true;
    return false;
  };
  N.near = function (x, y) {
    if (N.NPC && Math.hypot(x - N.NPC.x, y - N.NPC.y) < 32) return "npc";
    if (y < N.FLOOR_TOP + 26 && Math.abs(x - N.SLATE.x) < 50) return "slate";
    return null;
  };

  // ---------------------------------------------------------------- drawing
  N.render = function (actx, bctx, g, ox, oy, LW, LH, t, py, px) {
    const R = P(), dt = 1 / 60;
    actx.fillStyle = "#120c0a"; actx.fillRect(0, 0, LW, LH);
    actx.drawImage(N.ground, ox, oy, LW, LH, 0, 0, LW, LH);
    if (N.work > 0) N.work -= dt;
    // the flywheel on the back wall, turning (faster while she works), and its belt down to the lathe
    const spd = N.work > 0 ? 2.2 : 0.7, wx = N.WHEEL.x - ox, wy = N.WHEEL.y + 6 - oy;
    if (window.Ruins3 && Ruins3.drawGear) { Ruins3.drawGear(actx, wx, wy, 30, 16, 6, t, spd, false); Ruins3.drawGear(actx, wx - 40, wy + 16, 13, 8, 4, t, -spd * 2.3, true); }
    const lx = N.LATHE.x - ox, ly = N.LATHE.y - 18 - oy;
    for (const s2 of [-1, 1]) { const x0 = wx + s2 * 6, x1 = lx + s2 * 3; for (let k = 0; k < 40; k++) { const u = k / 40, X = Math.round(x0 + (x1 - x0) * u), Y = Math.round(wy + (ly - wy) * u); actx.fillStyle = ((k + Math.floor(t * spd * 20 * s2)) & 3) === 0 ? css(R.koa[4]) : css(R.koa[1]); actx.fillRect(X, Y, 2, 1); } }
    // the slate's glow when it can be used
    const draws = [];
    // her bench: a long koa plank on trestles; a vise; a half-built automaton (a little kiʻi with its gears
    // open); an adze, a bow-drill, a shark-tooth saw; a shell lamp
    draws.push({ y: N.BENCH.y, f: (c) => {
      const tx = Math.round(N.BENCH.x - ox), ty = Math.round(N.BENCH.y - oy), KO = R.koa, BR = R.brass;
      c.fillStyle = "rgba(10,8,6,0.35)"; c.fillRect(tx - 34, ty - 1, 70, 4);
      for (const lx2 of [-30, 28]) { c.fillStyle = css(KO[0]); c.fillRect(tx + lx2, ty - 9, 4, 9); c.fillStyle = css(KO[2]); c.fillRect(tx + lx2 + 1, ty - 9, 2, 8); }
      c.fillStyle = css(KO[0]); c.fillRect(tx - 35, ty - 15, 72, 7); c.fillStyle = css(KO[3]); c.fillRect(tx - 34, ty - 14, 70, 4); c.fillStyle = css(KO[5]); c.fillRect(tx - 34, ty - 14, 70, 1);
      // the automaton: a carved head on a frame of brass, its chest open on a gear
      c.fillStyle = css(PAL.INK); c.fillRect(tx - 6, ty - 31, 13, 17); c.fillStyle = css(KO[3]); c.fillRect(tx - 5, ty - 30, 11, 7); c.fillStyle = css(KO[4]); c.fillRect(tx - 5, ty - 30, 11, 1);
      c.fillStyle = css(R.obsidian[0]); c.fillRect(tx - 3, ty - 28, 2, 2); c.fillRect(tx + 2, ty - 28, 2, 2); c.fillRect(tx - 2, ty - 25, 5, 1);
      c.fillStyle = css(BR[2]); c.fillRect(tx - 5, ty - 22, 11, 7); if (Ruins3.drawGear) Ruins3.drawGear(c, tx, ty - 19, 3, 6, 3, t, N.work > 0 ? 3 : 0.3, false);
      // tools: an adze, a bow drill, a saw of shark's teeth
      c.fillStyle = css(KO[1]); c.fillRect(tx - 28, ty - 17, 10, 2); c.fillStyle = css(R.stone[3]); c.fillRect(tx - 19, ty - 19, 3, 5);
      c.fillStyle = css(KO[4]); c.fillRect(tx + 14, ty - 18, 12, 1); c.fillStyle = css(R.lauhala[3]); c.fillRect(tx + 14, ty - 20, 12, 1);
      for (let k = 0; k < 4; k++) { c.fillStyle = "#ece4d0"; c.fillRect(tx + 16 + k * 3, ty - 16, 1, 2); }
      // the shell lamp
      c.fillStyle = css(R.stone[2]); c.fillRect(tx + 28, ty - 19, 6, 5); const fl = Math.sin(t * 13) > 0 ? 1 : 0; c.fillStyle = css(R.fire[3]); c.fillRect(tx + 30, ty - 23 - fl, 2, 4); c.fillStyle = css(R.fire[4]); c.fillRect(tx + 30, ty - 22 - fl, 1, 2);
      if (g) Level.glowAt(g, tx + 31, ty - 22, 52, "255,190,110", 0.45 + 0.05 * Math.sin(t * 11));
    } });
    // the lathe: a frame of koa, a turning spindle with a part on it (shavings curl off while it runs)
    draws.push({ y: N.LATHE.y, f: (c) => {
      const X = Math.round(N.LATHE.x - ox), Y = Math.round(N.LATHE.y - oy), KO = R.koa, BR = R.brass;
      c.fillStyle = "rgba(10,8,6,0.3)"; c.fillRect(X - 22, Y - 1, 44, 4);
      for (const lx2 of [-20, 17]) { c.fillStyle = css(KO[0]); c.fillRect(lx2 + X, Y - 18, 4, 18); c.fillStyle = css(KO[3]); c.fillRect(lx2 + X + 1, Y - 18, 2, 17); }
      c.fillStyle = css(KO[1]); c.fillRect(X - 17, Y - 14, 34, 3);
      const spin = Math.floor(t * (N.work > 0 ? 30 : 10)) % 3;
      c.fillStyle = css(BR[1]); c.fillRect(X - 16, Y - 18, 32, 3); for (let k = 0; k < 8; k++) { c.fillStyle = css((k + spin) % 3 === 0 ? BR[5] : BR[3]); c.fillRect(X - 12 + k * 3, Y - 18, 2, 3); }
      c.fillStyle = css(BR[4]); c.fillRect(X + 14, Y - 21, 6, 8);
    } });
    // shelves on the left: coconut bowls of parts, coils of cord, a stack of brass gears, a gourd of oil
    draws.push({ y: N.SHELF.y, f: (c) => {
      const X = Math.round(N.SHELF.x - ox), Y = Math.round(N.SHELF.y - oy), KO = R.koa, BR = R.brass;
      for (const sy of [-30, -16]) { c.fillStyle = css(KO[0]); c.fillRect(X - 18, Y + sy, 36, 3); c.fillStyle = css(KO[4]); c.fillRect(X - 18, Y + sy, 36, 1); }
      for (const lx2 of [-18, 15]) { c.fillStyle = css(KO[1]); c.fillRect(X + lx2, Y - 34, 3, 34); }
      c.fillStyle = css(KO[2]); c.fillRect(X - 14, Y - 36, 9, 5); c.fillStyle = css(BR[4]); c.fillRect(X - 12, Y - 37, 5, 2);
      for (let k = 0; k < 3; k++) { c.fillStyle = css(BR[k & 1 ? 3 : 5]); c.fillRect(X + 2, Y - 34 + k * 2, 8, 2); }
      c.fillStyle = css(R.lauhala[3]); c.fillRect(X - 13, Y - 22, 8, 6); c.fillStyle = css(R.lauhala[1]); c.fillRect(X - 11, Y - 20, 4, 2);
      c.fillStyle = css(R.glyph[2]); c.fillRect(X + 4, Y - 24, 7, 8); c.fillStyle = css(R.glyph[4]); c.fillRect(X + 5, Y - 24, 2, 6);
    } });
    // Manu's perch: a T of koa; Manu sits on it when you're home (and flies to her bench when she works)
    draws.push({ y: N.PERCH.y, f: (c) => {
      const X = Math.round(N.PERCH.x - ox), Y = Math.round(N.PERCH.y - oy), KO = R.koa;
      c.fillStyle = css(KO[0]); c.fillRect(X - 1, Y - 26, 3, 26); c.fillStyle = css(KO[3]); c.fillRect(X, Y - 26, 1, 25);
      c.fillStyle = css(KO[0]); c.fillRect(X - 9, Y - 27, 19, 3); c.fillStyle = css(KO[4]); c.fillRect(X - 9, Y - 27, 19, 1);
      if (window.Manu && Manu.drawPerched && Gear.manu()) Manu.drawPerched(c, X + 2, Y - 27, t);
    } });
    const k = kUpdate(dt, t, px || 0, py);
    draws.push({ y: k.y, f: (c) => {
      const X = Math.round(k.x - ox), Y = Math.round(k.y - oy);
      c.fillStyle = "rgba(10,12,16,0.3)"; c.beginPath(); c.ellipse(X, Y, 7, 2.5, 0, 0, Math.PI * 2); c.fill();
      const leg = k.moving ? 1 + (Math.floor(k.walkPh / Math.PI) % 2) : 0, working = (k.look === "sit" && k.state === "bench") || k.state === "lathe" || k.state === "slate" || k.state === "oil";
      const rate = N.work > 0 ? 11 : 4, arm = working ? (Math.sin(t * rate) > 0 ? 1 : 2) : 0;
      const img = kFrame(k.look === "sit" ? "sit" : k.look === "side" ? "side" : k.look === "back" ? "back" : "front", leg, arm);
      c.save(); c.translate(X, Y + (k.look === "sit" ? 3 : 0)); c.scale(k.face < 0 ? -1 : 1, 1); c.drawImage(img, -12, -31); c.restore();
      if ((N.work > 0 && k.state === "bench") || (k.state === "bench" && Math.random() < 0.03)) if (Math.random() < 0.5) N.sparks.push({ x: N.BENCH.x + (Math.random() - 0.5) * 10, y: N.BENCH.y - 20, vx: (Math.random() - 0.5) * 70, vy: -30 - Math.random() * 50, life: 0.45 });
    } });
    for (const d of draws.sort((a, b) => a.y - b.y)) d.f(d.y < py ? actx : bctx);
    for (const s of N.sparks) { s.vy += 160 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; bctx.fillStyle = css(s.life > 0.25 ? R.fire[4] : R.fire[3]); bctx.fillRect(Math.round(s.x - ox), Math.round(s.y - oy), 1, 1); }
    N.sparks = N.sparks.filter((s) => s.life > 0);
    if (g) Level.glowAt(g, N.SLATE.x - ox, N.SLATE.y - oy, 40, "220,220,200", 0.08);
    const gr = actx.createRadialGradient(W / 2 - ox, H / 2 - oy, 60, W / 2 - ox, H / 2 - oy, W * 0.7);
    gr.addColorStop(0, "rgba(255,210,150,0.03)"); gr.addColorStop(1, "rgba(14,8,6,0.45)");
    bctx.fillStyle = gr; bctx.fillRect(0, 0, LW, LH);
  };

  // ---------------------------------------------------------------- on the island
  let ext = null;
  function bakeExterior() {
    const w = 120, h = 104, R = P(), [cv, c] = K.canvas(w, h);
    const GL = R.glyph, KO = R.koa, ST = R.stone, KP = R.kapa;
    const img = Ruins.raster(w, h, (x, y) => {
      // a footing of fitted stones
      if (y >= h - 9) { if (x < 8 || x > w - 9) return 0; const row = y > h - 5 ? 1 : 0, lx = (x + row * 6) % 12; return pkc(y === h - 9 ? ST[4] : lx === 0 || y === h - 5 ? ST[1] : H2(Math.floor((x + row * 6) / 12), row, 5) > 0.5 ? ST[3] : ST[2]); }
      // walls of upright bamboo, lashed across twice with cord
      const wallTop = 44;
      if (y >= wallTop && y < h - 9 && x >= 14 && x < w - 14) {
        const dx = x - w / 2;
        if (Math.abs(dx) < 10 && y > wallTop + 10) return pkc(Math.abs(dx) > 8 ? KO[1] : y < wallTop + 14 ? [40, 28, 22] : [56, 38, 28]);   // the open door, dark inside
        const pole = Math.floor((x - 14) / 6), lx = (x - 14) % 6;
        let col = lx === 0 ? R.obsidian[1] : lx === 1 ? GL[4] : lx < 4 ? GL[3] : GL[2];
        if ((y + ((H2(pole, 1, 3) * 20) | 0)) % 17 === 0) col = GL[1];
        if (y === wallTop + 9 || y === wallTop + 33) col = lx < 2 ? KO[1] : R.lauhala[2];
        return pkc(col);
      }
      // the roof: an old canoe hull turned over, its keel along the ridge, the gunwales painted with a red band,
      // its ends curling up (the manu at bow and stern)
      const rx = x - w / 2, keelY = 10, hullW = 56;
      if (Math.abs(rx) < hullW + 6 && y >= 4 && y < wallTop + 3) {
        const u = Math.abs(rx) / hullW, sweep = u > 0.82 ? (u - 0.82) * 60 : 0;
        const top = keelY + u * u * 10 - sweep, bot = wallTop + 2 - u * 6 - sweep * 1.3;
        if (y < top || y > bot || u > 1.08) return 0;
        if (y > bot - 3) return pkc(y > bot - 1 ? R.obsidian[1] : KP[2]);                               // the gunwale, red-ochred
        if (y < top + 2) return pkc(KO[1]);                                                                 // the keel
        const plank = Math.floor((y - top) / 6), lit = rx < 0;
        let col = (y - top) % 6 === 0 ? KO[1] : lit ? (plank === 0 ? KO[5] : KO[4]) : plank === 0 ? KO[3] : KO[2];
        if (H2(x >> 2, plank, 4) > 0.9) col = KO[1];
        return pkc(col);
      }
      return 0;
    }, true);
    c.drawImage(img, 0, 0);
    // shells strung across the doorway
    for (let k = 0; k < 6; k++) { const sx = w / 2 - 8 + k * 3; for (let j = 0; j < 8 + (k % 3) * 2; j++) { c.fillStyle = j % 3 === 2 ? css(KP[3]) : css(KO[1]); c.fillRect(sx, 56 + j, 1, 1); } }
    return { img: cv, w, h };
  }
  N.islandObject = function (p) {
    const E2 = ext || (ext = bakeExterior()), x = p.x, y = p.y, R = P();
    return [{ x, y, kind: "workshop", draw(ctx, ox, oy, t, g) {
      const X0 = Math.round(x - E2.w / 2 - ox), Y0 = Math.round(y - E2.h - oy + 1);
      ctx.drawImage(E2.img, X0, Y0);
      // the brass gear hung by the door for a sign, turning a little in the breeze
      if (window.Ruins3 && Ruins3.drawGear) Ruins3.drawGear(ctx, X0 + E2.w / 2 + 20, Y0 + 60, 6, 8, 4, t, 0.3 * Math.sin(t * 0.7), false);
      // the windmill: a post beside the house, four lauhala sails on a hub, its shaft into the wall
      const mx = X0 + E2.w - 6, my = Y0 + 30, a0 = t * (0.8 + (K.W ? K.W.x : 0.4) * 1.2);
      ctx.fillStyle = css(R.koa[0]); ctx.fillRect(mx - 2, my, 4, E2.h - 38); ctx.fillStyle = css(R.koa[3]); ctx.fillRect(mx - 1, my, 1, E2.h - 39);
      ctx.fillStyle = css(R.brass[2]); ctx.fillRect(mx - 18, my - 1, 16, 2);
      for (let k = 0; k < 4; k++) {
        const a = a0 + (k * Math.PI) / 2, ca = Math.cos(a), sa = Math.sin(a);
        for (let r = 3; r < 22; r++) { const px = mx + ca * r, py = my + sa * r; ctx.fillStyle = css(R.koa[1]); ctx.fillRect(Math.round(px), Math.round(py), 1, 1); if (r > 6) for (let s2 = 1; s2 < 6; s2++) { ctx.fillStyle = css((r + s2) % 4 === 0 ? R.lauhala[1] : s2 > 3 ? R.lauhala[2] : R.lauhala[3]); ctx.fillRect(Math.round(px - sa * s2), Math.round(py + ca * s2), 1, 1); } }
      }
      ctx.fillStyle = css(R.brass[4]); ctx.fillRect(mx - 2, my - 2, 4, 4);
      // a sawhorse with a plank on it by the step, and two paddles leaning on the wall
      const bx = X0 + 18, by = Y0 + E2.h - 6;
      ctx.fillStyle = css(R.koa[1]); ctx.fillRect(bx - 1, by - 8, 2, 8); ctx.fillRect(bx + 12, by - 8, 2, 8); ctx.fillStyle = css(R.koa[4]); ctx.fillRect(bx - 4, by - 10, 22, 2);
      for (const px of [X0 + E2.w - 26, X0 + E2.w - 22]) { ctx.fillStyle = css(R.koa[2]); ctx.fillRect(px, Y0 + 56, 1, 34); ctx.fillStyle = css(R.koa[4]); ctx.fillRect(px - 2, Y0 + 82, 4, 10); }
      // smoke from the forge-pot inside, and her light in the door at dusk
      if (g) Level.glowAt(g, x - ox, y - oy - 28, 30, "255,190,110", 0.22);
    } },
    { x: x - 36, y: y - 2, box: [x - 58, y - 44, x - 12, y], draw() {} }, { x: x + 36, y: y - 2, box: [x + 12, y - 44, x + 60, y], draw() {} }, { x, y: y - 30, box: [x - 12, y - 50, x + 12, y - 28], draw() {} }];
  };
  N.door = () => { const p = Gear.PLOTS.find((q) => q.id === "workshop"); return p && Gear.built("workshop") ? { x: p.x, y: p.y } : null; };
  // the captive in the cage in the Turning Heart (drawn by the cage prop until she is freed)
  if (window.Ruins3) Ruins3.drawPrisoner = (ctx, x, y, t) => { const img = kFrame("sit", 0, Math.sin(t * 0.8) > 0.7 ? 1 : 0); ctx.drawImage(img, Math.round(x - 12), Math.round(y - 30)); };
})();
