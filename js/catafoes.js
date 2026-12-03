// The dead of the Obsidian Catacombs (Zone 4, level 3), blood things for the most part:
//   revenant   - the Skull-Wall Revenant: a towering thing of stone and shade, its lower body packed with the
//                obsidian skulls of the walls, its upper a spectre of dark smoke round a great skull. It sinks
//                into the skull walls and slides sideways through them, unseen but for two hollow eye-glints,
//                to come out somewhere you don't expect; it warns with the glints and a rattle of bone chimes,
//                then sweeps a dark crescent down the passage.
//   scarab     - bone scarabs: small beetles of bone that crawl out of the walls all at once. Left alive they
//                gather into a ball, a writhing mass that rolls at you; strike the ball enough and it breaks up.
//                Some balls are already made when you come.
//   scarabwall - where they come out of the wall (unseen until they do)
//   bloodbat   - ʻŌpeʻapeʻa-koko, the blood bat (boss, js/catafoes.js too)
(function () {
  const E = window.Enemies, F = window.Folk, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2;
  const { rnd, tryMove, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const css = PAL.css, H2 = K.hash2, sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const hitAny = (...a) => E.lib4.hitAny(...a);
  const pk = (r, g, b) => (255 << 24) | ((b | 0) << 16) | ((g | 0) << 8) | (r | 0);

  // ================================================================== the Skull-Wall Revenant
  ST.revenant = { hp: 170, r: 12, mat: "stone", kb: 0, noStun: true, barY: 112, colors: [css([40, 34, 46]), css([200, 190, 170]), css([150, 30, 40])] };
  E.SETUP.revenant = (e) => { e.cd = rnd(1, 2); e.hitSet = {}; e.fade = 1; e.chime = 0; e.wallCd = rnd(3, 5); };
  // the foot of the nearest wall face near a point (where it can step into the skulls), or null
  function wallFoot(x, y, R) {
    let best = null, bd = 1e9;
    for (let a = 0; a < TAU; a += TAU / 16) for (let r = 16; r <= R; r += 16) {
      const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (Level.tileAt(px, py - 10) === 1 && Level.walkable(px, py + 6)) { const d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = { x: px, y: py + 4 }; } break; }
    }
    return best;
  }
  AI.revenant = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x), st = e.state, u = e.st;
    e.cd -= dt; e.wallCd -= dt; e.moving = false; e.untouchable = false; e.chime = Math.max(0, e.chime - dt * 2);
    if (!e.alerted) return;
    if (st === "idle" || st === "stalk") {
      e.state = "stalk"; e.fade = Math.min(1, e.fade + dt * 3);
      if (d > 50) { e.moving = tryMove(e, Math.cos(toP) * 38 * dt, Math.sin(toP) * 38 * dt); }
      e.face = Math.cos(toP) >= 0 ? 1 : -1;
      if (e.cd <= 0) {
        const w = e.wallCd <= 0 ? wallFoot(e.x, e.y, 120) : null;
        if (w && Math.random() < 0.55) { e.state = "merging"; e.st = 0; e.into = w; sfx(api, "stoneGrind"); }
        else if (d < 170) { e.state = "windSweep"; e.st = 0; e.aim = toP; sfx(api, "chitter"); }
        else e.cd = 0.4;
      }
    } else if (st === "merging") {
      // it backs into the skulls of the wall and is gone into them
      const w = e.into, dd = Math.hypot(w.x - e.x, w.y - e.y); if (dd > 3) tryMove(e, ((w.x - e.x) / dd) * 90 * dt, ((w.y - e.y) / dd) * 90 * dt);
      e.fade = Math.max(0, 1 - u / 0.7);
      if (u > 0.7) { e.state = "merged"; e.st = 0; e.x = w.x; e.y = w.y; }
    } else if (st === "merged") {
      // in the wall: it slides along the face toward a point beside you, only its eyes showing
      e.untouchable = true; e.fade = 0;
      const want = wallFoot(P.x + Math.cos(toP + Math.PI / 2) * 60, P.y, 160) || wallFoot(P.x, P.y, 200);
      if (want) { const dd = Math.hypot(want.x - e.x, want.y - e.y); if (dd > 4) { e.x += ((want.x - e.x) / dd) * Math.min(dd, 150 * dt); e.y += ((want.y - e.y) / dd) * Math.min(dd, 150 * dt); } }
      if (u > 1.6 || (u > 0.7 && want && Math.hypot(want.x - e.x, want.y - e.y) < 8)) { e.state = "emerge"; e.st = 0; e.chime = 1; sfx(api, "stoneWake"); }
    } else if (st === "emerge") {
      e.fade = Math.min(1, u / 0.5); e.untouchable = u < 0.3;
      if (Math.random() < 0.5) Combat.addPart({ x: e.x + rnd(-10, 10), y: e.y - rnd(10, 50), vx: rnd(-40, 40), vy: rnd(-30, 20), g: 240, life: 0.6, col: Math.random() < 0.5 ? "#2a2430" : "#c8c0b0", size: 2, kind: "debris" });
      if (u > 0.55) { e.state = "windSweep"; e.st = 0.25; e.aim = Math.atan2(P.y - e.y, P.x - e.x); e.wallCd = rnd(4, 6); }
    } else if (st === "windSweep") {
      // the eyes catch, the bone chimes rattle; the arm with the claws goes back
      e.chime = 1; e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 4); e.face = Math.cos(e.aim) >= 0 ? 1 : -1;
      if (u > 0.85) {
        e.state = "sweep"; e.st = 0; sfx(api, "whoosh");
        L.fx.push({ kind: "crescent", x: e.x + Math.cos(e.aim) * 14, y: e.y - 6 + Math.sin(e.aim) * 10, x2: Math.cos(e.aim), y2: Math.sin(e.aim), t: 0, dur: 1.3, R: 38, dmg: 2 });
      }
    } else if (st === "sweep") { if (u > 0.55) { e.state = "stalk"; e.st = 0; e.cd = rnd(1.0, 1.8); } }
  };
  // the crescent: a dark blade of shade sweeping down the passage (x2,y2 its way; R its half-width)
  E.FX.crescent = {
    pos(r) { const d = r.t * 230; return [r.x + r.x2 * d, r.y + r.y2 * d]; },
    hit(r, q, t, key) {
      r.hits = r.hits || {}; if (r.hits[key] || r.t > r.dur - 0.1) return;
      const [cx, cy] = E.FX.crescent.pos(r), dx = q.x - cx, dy = q.y - 8 - cy, along = dx * r.x2 + dy * r.y2, across = -dx * r.y2 + dy * r.x2, bow = (across / r.R) ** 2 * 12;
      if (Math.abs(across) < r.R && Math.abs(along + bow) < 9 && q._api.hurt(r.dmg || 2, cx, cy, "crescent")) r.hits[key] = 1;
    },
    // a blade of dark: an edge of pale violet light, a body of violet going to black, the tips hooked back;
    // two fainter echoes trail it, and it sheds smoke and bone-dust as it goes
    draw(ctx, r, ox, oy, t) {
      const fade = Math.min(1, (r.dur - r.t) / 0.3, r.t / 0.05), nx = -r.y2, ny = r.x2;
      const blade = (back, al) => {
        const [cx0, cy0] = E.FX.crescent.pos(r), cx = cx0 - r.x2 * back, cy = cy0 - r.y2 * back;
        ctx.globalAlpha = Math.max(0, fade * al);
        for (let s = -r.R; s <= r.R; s += 0.7) {
          const u = Math.abs(s / r.R), bow = u * u * 12 + (u > 0.85 ? (u - 0.85) * 30 : 0), w = 9 * Math.pow(1 - u, 0.7) + 1;
          for (let k = 0; k < w; k++) {
            const px = cx + nx * s - r.x2 * (bow + k), py = cy + ny * s - r.y2 * (bow + k);
            ctx.fillStyle = k < 1 ? "#f4ecff" : k < 2 ? "#b89ae8" : k < 3.5 ? "#6a3ca8" : k < w * 0.75 ? "#2a1446" : "#0c0614";
            ctx.fillRect(Math.round(px - ox), Math.round(py - oy), 1, 1);
          }
        }
      };
      blade(26, 0.18); blade(13, 0.35); blade(0, 1);
      ctx.globalAlpha = 1;
      if (Math.random() < 0.7) { const [cx, cy] = E.FX.crescent.pos(r), s = (Math.random() * 2 - 1) * r.R; Combat.addPart({ x: cx + nx * s - r.x2 * 6, y: cy + ny * s - r.y2 * 6, vx: -r.x2 * 30 + (Math.random() - 0.5) * 20, vy: -r.y2 * 30 - 10, g: -10, life: 0.6, col: Math.random() < 0.3 ? "#d8ccb0" : "#3a2058", size: Math.random() < 0.3 ? 1 : 2, kind: "smoke" }); }
    },
    glow(g, r, ox, oy) { const [cx, cy] = E.FX.crescent.pos(r); L0.glow(g, cx - ox, cy - oy, 46, "150,90,230", 0.32); },
  };
  // drawn: from the waist down a heap of the walls' own skulls, flaring into the floor; above it, a gaunt
  // skeleton of black glass (obsidian: near black, with hard pale glints where the light catches it) in a
  // tattered shroud of shade; a long horned skull deep in a cowl; long bone arms ending in three blade-talons;
  // a cord of finger-bone chimes at its hip that rattle when it is about to strike
  const RW = 110, RH = 130, RFX = 55, RFY = 124;
  const SHD = [[8, 4, 14], [18, 10, 30], [30, 18, 48], [46, 30, 70], [66, 46, 96]].map((c) => pk(c[0], c[1], c[2]));
  const GL = [[6, 4, 12], [16, 12, 26], [30, 26, 44], [52, 46, 70], [90, 80, 120], [176, 164, 220], [236, 230, 255]].map((c) => pk(c[0], c[1], c[2]));
  function paintRevenant(e, B, t) {
    const st = e.state, u = e.st || 0, X = (x) => RFX + x, Y = (y) => RFY + y, put = (x, y, c) => F.put(B, Math.round(X(x)), Math.round(Y(y)), c);
    const skullAt = (x, y) => { const T2 = Ruins3.cataArt && Ruins3.cataArt().w_skulls; if (!T2) return GL[2]; return T2.d[(((y % T2.h) + T2.h) % T2.h) * T2.w + (((x % T2.w) + T2.w) % T2.w)]; };
    const bob = Math.sin(t * 1.6) * 1.2;
    // ---- the heap of skulls it rises from
    for (let y = -46; y <= 0; y++) { const v = (y + 46) / 46, half = 8 + v * v * 14; for (let x = -Math.ceil(half); x <= Math.ceil(half); x++) { if (Math.abs(x) > half - (y === 0 ? 2 : 0)) continue; let c = skullAt(x + 40, y + 60); const f = x < -half * 0.3 ? 1.9 : x > half * 0.5 ? 1.0 : 1.45; c = pk(Math.min(255, (c & 255) * f), Math.min(255, ((c >>> 8) & 255) * f), Math.min(255, ((c >>> 16) & 255) * f + 6)); put(x, y, c); } }
    // ---- the shroud: from the shoulders to the hips, falling in folds, its hem torn into strips that hang
    // over the skulls and stir
    const top = -76 + bob, hem = -40;
    for (let y = Math.round(top); y <= hem + 14; y++) {
      const v = (y - top) / (hem - top), half = 11 + v * 6;
      for (let x = -Math.ceil(half) - 1; x <= Math.ceil(half) + 1; x++) {
        if (Math.abs(x) > half) continue;
        if (y > hem) { const strip = Math.floor((x + 40) / 3), len = 4 + H2(strip, 1, 77) * 14, sw = Math.sin(t * 2.2 + strip) * (y - hem) * 0.12; if (y - hem > len || Math.abs(((x + 40 + sw) % 3) - 1) > 1.1) continue; }
        if (y < top + 18 && Math.abs(x) < 6 - (y - top) * 0.1 && y > top + 4) continue; // the open front, where the ribs show
        const fold = Math.sin((x + Math.sin(y * 0.15 + t) * 1.5) * 0.9), lit = -x / half * 0.6 + fold * 0.35;
        put(x, y, SHD[lit > 0.5 ? 4 : lit > 0.1 ? 3 : lit > -0.35 ? 2 : 1]);
      }
    }
    // ---- the ribs inside the open front: black glass, each with a glint
    for (let k = 0; k < 4; k++) { const ry = top + 6 + k * 3.4; for (const sd of [-1, 1]) for (let j = 0; j <= 6 - k * 0.5; j++) { const xx = sd * (1 + j), yy = ry + j * j * 0.06 + j * 0.2; put(xx, yy, j === 1 && sd < 0 ? GL[5] : j < 3 ? GL[3] : GL[2]); } }
    for (let y = top + 4; y < top + 19; y++) put(0, y, GL[3]);
    // ---- the hip cord and the chimes
    const rattle = (e.chime || 0) > 0 ? Math.sin(t * 40) * 1.5 : 0;
    for (let x = -10; x <= 10; x++) put(x, hem - 2 + Math.abs(x) * 0.08, GL[1]);
    for (let k = 0; k < 4; k++) { const bx = -7 + k * 4.6, sw = Math.sin(t * 2 + k * 1.3) * 0.8 + rattle * (k % 2 ? 1 : -1); for (let j = 0; j < 3; j++) put(bx + sw * j / 3, hem - 1 + j, GL[1]); for (let j = 0; j < 3; j++) put(bx + sw, hem + 2 + j, j === 0 ? BONE[1] : BONE[2]); }
    // ---- the arms: long bone (black glass), the talons pale bone; the striking arm goes back, then across
    const reach = st === "windSweep" ? -Math.min(1, u / 0.4) : st === "sweep" ? Math.min(1, u / 0.12) : 0;
    for (const sd of [-1, 1]) {
      const S = [sd * 12, top + 2], strike = sd > 0 && reach !== 0;
      let W = [sd * 17, top + 38 + Math.sin(t * 1.3 + sd) * 1.5];
      if (strike && reach < 0) W = [6 - 20 * -reach, top - 26 * -reach];
      if (strike && reach > 0) W = [-14 + 54 * (1 - reach) + 0, top + 6 + 22 * reach];
      if (st === "sweep" && sd > 0) W = [20 + 18 * Math.cos(Math.min(1, u / 0.12) * 2.4), top + 14 + 14 * Math.sin(Math.min(1, u / 0.12) * 2.4)];
      const [ex, ey] = F.ik(S[0], S[1], W[0], W[1], 20, 22, sd > 0 ? -1 : 1);
      F.limb(B, [[X(S[0]), Y(S[1])], [X(ex), Y(ey)], [X(W[0]), Y(W[1])]], [2.6, 1.8, 1.6], GL, 2);
      put(ex - 1, ey - 1, GL[5]);
      const fa = Math.atan2(W[1] - ey, W[0] - ex);
      for (let c2 = -1; c2 <= 1; c2++) { const ca = fa + c2 * 0.36, m = [W[0] + Math.cos(ca) * 7, W[1] + Math.sin(ca) * 7], tip = [m[0] + Math.cos(ca + 0.5 * sd) * 7, m[1] + Math.sin(ca + 0.5 * sd) * 7]; F.limb(B, [[X(W[0]), Y(W[1])], [X(m[0]), Y(m[1])], [X(tip[0]), Y(tip[1])]], [1.1, 0.8, 0.3], BONE, 3); }
      // a skull for a shoulder
      F.ell(B, X(S[0]), Y(S[1]) - 1, 4, 3.4, GL, 2, { ink: false }); put(S[0] - 1, S[1] - 1, GL[0]); put(S[0] + 1, S[1] - 1, GL[0]); put(S[0] - 2, S[1] - 3, GL[5]);
    }
    // ---- the cowl, the horns, the skull
    const hy = top - 12, hx = 1;
    for (let y = -14; y <= 12; y++) { const half = 11 - Math.abs(y + 2) * 0.3 + (y > 6 ? (y - 6) * 0.8 : 0); for (let x = -Math.ceil(half); x <= Math.ceil(half); x++) if (Math.abs(x) <= half) put(hx + x, hy + y, x < -half + 3 ? SHD[3] : SHD[1]); }
    // horns: from the temples, out and back up, black glass glinting at the tips
    for (const sd of [-1, 1]) F.limb(B, [[X(hx + sd * 5), Y(hy - 5)], [X(hx + sd * 12), Y(hy - 9)], [X(hx + sd * 15), Y(hy - 17)], [X(hx + sd * 12), Y(hy - 25)]], [2.4, 1.8, 1.2, 0.5], GL, 3);
    for (const sd of [-1, 1]) { put(hx + sd * 11, hy - 10, GL[5]); put(hx + sd * 14, hy - 17, GL[5]); put(hx + sd * 12, hy - 24, GL[6]); }
    // the skull: long, its cranium narrow, the cheekbones hard, a long jaw of teeth; deep sockets slanting
    // down to the nose (the glints are drawn after)
    for (let y = -9; y <= 10; y++) for (let x = -7; x <= 7; x++) {
      const w = y < -3 ? 6.4 - (y + 3) * (y + 3) * 0.08 : y < 2 ? 7 : y < 5 ? 5.5 : 4.6 - (y - 5) * 0.35; if (Math.abs(x) > w) continue;
      const lit = (-x / 7) * 0.55 + (-y / 9) * 0.45; put(hx + x, hy + y, lit > 0.7 ? GL[4] : lit > 0.15 ? GL[3] : lit > -0.35 ? GL[2] : GL[1]);
    }
    for (const sd of [-1, 1]) { for (let y = -3; y <= 1; y++) for (let x = 0; x <= 4; x++) { if (y < -3 + x * 0.5 * 1 - (sd < 0 ? 0 : 0) - 1 && x > 2) continue; if (x + Math.abs(y + 1) > 5) continue; put(hx + sd * (1 + x), hy + y, GL[0]); } }
    put(hx, hy + 3, GL[0]); put(hx - 1, hy + 4, GL[0]); put(hx + 1, hy + 4, GL[0]); put(hx, hy + 4, GL[0]);
    for (let x = -4; x <= 4; x++) { put(hx + x, hy + 6, GL[0]); put(hx + x, hy + 7, x % 2 ? BONE[3] : GL[0]); if (Math.abs(x) % 2) put(hx + x, hy + 8, BONE[2]); put(hx + x, hy + 9, GL[0]); }
    for (const sd of [-1, 1]) put(hx + sd * 6, hy + 2, GL[0]);
    put(hx - 4, hy - 7, GL[6]); put(hx - 3, hy - 8, GL[5]); put(hx - 6, hy - 4, GL[5]); put(hx - 6, hy + 1, GL[4]);
  }
  const BONE = [[40, 32, 34], [84, 72, 70], [132, 118, 108], [180, 168, 150], [222, 212, 190], [246, 240, 224]].map((c) => pk(c[0], c[1], c[2]));
  E.DRAW.revenant = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, fade = e.fade === undefined ? 1 : e.fade, B = e._fb || (e._fb = F.buf(RW, RH)), bob = Math.sin(t * 1.6) * 1.2;
    // its eyes: two hollow glints, always (in the wall too); they flicker when it is about to strike
    const eyes = () => { const hy = y - 89 + bob + (e.state === "merged" ? 30 : 0), hx = x + (e.face || 1) * 1; for (const sd of [-1, 1]) { const on = e.chime > 0 ? Math.sin(t * 30) > -0.3 : true; ctx.fillStyle = on ? "#f4eeff" : "#8a70c0"; ctx.fillRect(Math.round(hx + sd * 3 - (sd < 0 ? 1 : 0)), Math.round(hy), 1, 1); ctx.fillStyle = "rgba(190,160,255,0.55)"; ctx.fillRect(Math.round(hx + sd * 3 - (sd < 0 ? 1 : 0)) + sd, Math.round(hy), 1, 1); } if (g) L0.glow(g, hx, hy, e.chime > 0 ? 9 : 5, "200,180,255", e.chime > 0 ? 0.4 : 0.22); };
    if (fade < 0.02) { eyes(); return; }
    F.shadow(ctx, x, y, 22 * fade, 5);
    ctx.save(); ctx.globalAlpha = Math.max(0.15, fade);
    F.figure(e, ctx, x, y, B, RFX, RFY, e.face || 1, fl, (B2) => paintRevenant(e, B2, t));
    ctx.restore();
    eyes();
    if (e.state === "windSweep") telegraph(ctx, x, y - 112, t);
    // stone grinding off it as it comes out of the wall
    if (e.state === "merging" || e.state === "emerge") for (let k = 0; k < 6; k++) { const a = H2(k, (t * 8) | 0, e.id || 1) * TAU; ctx.fillStyle = k % 2 ? "#2a2430" : "#a89c8a"; ctx.fillRect(Math.round(x + Math.cos(a) * 18), Math.round(y - 30 + Math.sin(a) * 30), 2, 2); }
  };
  E.NET.revenant = { ser: (q, o) => { o.fd = r2(q.fade); o.ch = r2(q.chime); o.ut = q.untouchable ? 1 : 0; }, app: (e, o) => { e.fade = o.fd; e.chime = o.ch; e.untouchable = !!o.ut; } };

  // ================================================================== bone scarabs
  ST.scarab = { hp: 12, r: 4, mat: "stone", kb: 180, barY: 10, colors: [css([226, 216, 190]), css([150, 138, 120]), css([90, 20, 26])] };
  ST.scarabball = { hp: 120, r: 14, mat: "stone", kb: 30, noStun: true, barY: 34, colors: [css([226, 216, 190]), css([150, 138, 120]), css([90, 20, 26])] };
  ST.scarabwall = { hp: 999, r: 4, mat: "stone", kb: 0, noStun: true, barY: 0, colors: [css([40, 30, 36]), css([40, 30, 36]), css([40, 30, 36])] };
  E.SETUP.scarab = (e) => { e.cd = rnd(0.3, 0.8); e.va = Math.random() * TAU; e.legPh = 0; e.hitSet = {}; e.age = 0; };
  E.SETUP.scarabball = (e) => { e.n = e.n || 10; e.cd = 0.5; e.va = 0; e.spin = 0; e.hitN = 0; e.hitT = {}; e.hideBar = false; };
  E.SETUP.scarabwall = (e) => { e.untouchable = true; e.hideBar = true; e.charges = 2; e.cd = 0; };
  AI.scarab = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false; e.age += dt;
    if (!e.alerted) return;
    const run = (a, sp) => { e.va += angDiff(a, e.va) * Math.min(1, dt * 14); e.moving = tryMove(e, Math.cos(e.va) * sp * dt, Math.sin(e.va) * sp * dt); if (e.moving) e.legPh += sp * dt * 0.8; else e.va += rnd(1, 2); };
    if (e.state === "idle" || e.state === "crawl") {
      e.state = "crawl"; run(toP + Math.sin(t * 6 + e.seed) * 0.5, d > 30 ? 120 : 70);
      if (d < 18 && e.cd <= 0) { e.cd = rnd(0.5, 0.8); hitAny(e, e.x, e.y - 2, 10, 1, {}, "scarab"); sfx(api, "chitter"); }
    }
  };
  // left alive, they gather: six or more close together for long enough roll up into a ball (the host decides)
  E.levelTicks = E.levelTicks || [];
  E.levelTicks.push(function (dt, t, L, api) {
    if (L.def.ruins !== "catacomb") return;
    L._swT = (L._swT || 0) - dt; if (L._swT > 0) return; L._swT = 0.5;
    const sc = L.enemies.filter((q) => q.type === "scarab" && !q.dead && q.age > 4);
    for (const s of sc) {
      if (s.dead) continue;
      const near = sc.filter((q) => !q.dead && Math.hypot(q.x - s.x, q.y - s.y) < 70);
      if (near.length < 6) continue;
      const cx = near.reduce((a, q) => a + q.x, 0) / near.length, cy = near.reduce((a, q) => a + q.y, 0) / near.length;
      for (const q of near) { q.dead = true; q.quiet = true; }
      const b = E.spawn("scarabball", cx, cy, 0, L); if (b) { b.n = near.length; b.max = b.hp = Math.round(near.length * 14 * (L.def.hpMul || 1)); b.alerted = true; L.enemies.push(b); if (L.arena && L.arena.live) L.arena.live.push(b); }
      sfx(api, "chitter"); break;
    }
  });
  AI.scarabball = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x); e.moving = false; e.r = 10 + Math.min(10, e.n * 0.6);
    if (!e.alerted) return;
    // it rolls at you, heavy, swinging wide on the turns
    e.va += angDiff(toP, e.va) * Math.min(1, dt * 1.8); const sp = 78;
    e.moving = tryMove(e, Math.cos(e.va) * sp * dt, Math.sin(e.va) * sp * dt); if (!e.moving) e.va += rnd(1, 2);
    e.spin += dt * 6;
    for (const q of E.alive || []) { const k = keyOf(q); if (t - (e.hitT[k] ?? -9) < 0.8) continue; if (Math.hypot(q.x - e.x, q.y - e.y) < e.r + 8 && q._api.hurt(2, e.x, e.y, "scarabs")) e.hitT[k] = t; }
    // struck enough, it breaks up: what is left of it scatters as scarabs
    if (e.hitN >= 4 || e.hp < e.max * 0.35) {
      const n = Math.max(2, Math.ceil(e.n * (e.hp / e.max)));
      for (let k = 0; k < n; k++) { const a = (k / n) * TAU, s = E.spawn("scarab", e.x + Math.cos(a) * 8, e.y + Math.sin(a) * 6, 0, L); if (s) { s.alerted = true; s.age = -2; s.va = a; L.enemies.push(s); if (L.arena && L.arena.live) L.arena.live.push(s); } }
      e.dead = true; e.quiet = true; E.death(e); sfx(api, "chitter");
    }
  };
  E.SETUP.scarabball2 = null;
  AI.scarabwall = function (e, dt, t, P, L, api, d) {
    e.untouchable = true; e.cd -= dt;
    // the wall stirs, and they pour out of it all at once
    if (e.charges > 0 && e.cd <= 0 && d < 130 && Level.sight(e.x, e.y - 6, P.x, P.y - 6)) {
      e.charges--; e.cd = 6; e.state = "pour"; e.st = 0; sfx(api, "chitter");
      const n = 6 + ((Math.random() * 3) | 0);
      for (let k = 0; k < n; k++) { const s = E.spawn("scarab", e.x + rnd(-14, 14), e.y + rnd(2, 8), 0, L); if (s) { s.alerted = true; s.enter = "burst"; s.introT = 0.2 + k * 0.05; s.va = Math.PI / 2 + rnd(-0.8, 0.8); L.enemies.push(s); } }
    }
    if (e.charges <= 0 && e.state !== "pour") { e.dead = true; e.quiet = true; }
    if (e.state === "pour" && e.st > 0.8) e.state = "idle";
  };
  E.DRAW.scarabwall = (e, ctx, ox, oy, t) => { if (e.state !== "pour") return; const x = e.x - ox, y = e.y - oy; for (let k = 0; k < 12; k++) { const a = H2(k, 1, e.id) * TAU, r = (e.st || 0) * 30 * H2(k, 2, e.id); ctx.fillStyle = k % 2 ? "#2a2430" : "#c8c0b0"; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - 8 + Math.sin(a) * r * 0.5), 2, 2); } };
  // a scarab: a beetle of bone (a domed shell with a seam down it, a little skull's face on its head), legs
  // flickering
  function scarabAt(ctx, x, y, a, legPh, moving, fl, dark) {
    const ca = Math.cos(a), sa = Math.sin(a), P = (dx, dy, c) => { ctx.fillStyle = fl ? "#ffffff" : c; ctx.fillRect(Math.round(x + ca * dx - sa * dy), Math.round(y + sa * dx + ca * dy), 1, 1); };
    const L1 = dark ? "#2a2220" : "#4a3e34", SH = dark ? ["#3a322a", "#5a5044", "#766a58"] : ["#6e6250", "#a09078", "#d4c6a6"];
    // a dark ground under the shell first, so each beetle reads apart from the next
    for (let yy = -3; yy <= 3; yy++) for (let xx = -4; xx <= 3; xx++) if (((xx + 0.5) / 4.2) ** 2 + (yy / 3.4) ** 2 <= 1) P(xx, yy, "#120c0c");
    for (let k = -1; k <= 1; k++) for (const s of [-1, 1]) { const sw = Math.sin(legPh + k * 2 + (s > 0 ? 0 : 3)) * (moving ? 1.2 : 0.3); for (let r = 2; r < 5; r++) P(k * 1.6 + sw * (r / 5), s * r, L1); }
    for (let yy = -2; yy <= 2; yy++) for (let xx = -3; xx <= 2; xx++) { const q = ((xx + 0.5) / 3.2) ** 2 + (yy / 2.6) ** 2; if (q > 1) continue; P(xx, yy, yy === 0 ? "#4a4038" : q > 0.7 ? SH[0] : (xx < 0 && yy < 0) ? SH[2] : SH[1]); }
    P(3, 0, SH[1]); P(3, -1, "#2a2020"); P(3, 1, "#2a2020"); P(4, 0, SH[0]);
  }
  E.DRAW.scarab = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY;
    ctx.fillStyle = "rgba(10,8,10,0.3)"; ctx.fillRect(Math.round(x) - 3, Math.round(y) + 1, 7, 2);
    scarabAt(ctx, x, y - 2, e.va || 0, e.legPh || 0, e.moving, fl, false);
  };
  // the ball: scarabs on a turning sphere, those behind darker, legs and heads sticking out, writhing
  E.DRAW.scarabball = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, R = 10 + Math.min(10, (e.n || 10) * 0.6), n = Math.round(14 + (e.n || 10) * 2.2), sp = e.spin || 0;
    ctx.fillStyle = "rgba(10,8,10,0.35)"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y + 1), R, R * 0.35, 0, 0, TAU); ctx.fill();
    const pts = [];
    for (let k = 0; k < n; k++) {
      const yy = 1 - (k + 0.5) * (2 / n), r = Math.sqrt(1 - yy * yy), th = k * 2.39996 + sp, wr = 1 + Math.sin(t * 9 + k) * 0.06;
      pts.push({ x: Math.cos(th) * r * R * wr, y: yy * R * 0.9 * wr, z: Math.sin(th) * r, a: th + Math.PI / 2 + Math.sin(t * 7 + k), k });
    }
    pts.sort((a, b) => a.z - b.z);
    // the mass inside: dark, with the glint of bone between the bodies
    ctx.fillStyle = "#1a1210"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y - R - 2), R * 0.92, R * 0.84, 0, 0, TAU); ctx.fill();
    for (const p of pts) scarabAt(ctx, x + p.x, y - R - 2 + p.y + p.z * 2, p.a, t * 20 + p.k, true, fl, p.z < 0);
    if (g) L0.glow(g, x, y - R, R * 2, "160,40,40", 0.12);
  };
  E.ON_DEATH.scarabball = () => {};
  E.NET.scarab = { ser: (q, o) => { o.va = r2(q.va); o.lp = r1(q.legPh); }, app: (e, o) => { e.va = o.va; e.legPh = o.lp; } };
  E.NET.scarabball = { ser: (q, o) => { o.n = q.n; o.sp = r2(q.spin); }, app: (e, o) => { e.n = o.n; e.spin = o.sp; } };
  E.NET.scarabwall = { ser: () => {}, app: (e) => { e.untouchable = true; e.hideBar = true; } };
  // a struck ball counts the blows (it breaks after four)
  const sb0 = E.SETUP.scarabball;
  E.SETUP.scarabball = (e) => { sb0(e); const base = e.onHit; e.onHit = function (dmg, ang) { base.call(this, dmg, ang); this.hitN = (this.hitN || 0) + 1; }; };
})();
