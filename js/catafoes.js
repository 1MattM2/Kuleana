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
  ST.revenant = { hp: 170, r: 12, mat: "stone", kb: 0, noStun: true, barY: 82, colors: [css([40, 34, 46]), css([200, 190, 170]), css([150, 30, 40])] };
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
    // a blade of shadow: its leading edge a thin line of brazier-red light, a body of black going to nothing,
    // the tips hooked back; two fainter echoes behind it; a dark scorch left on the floor along its path;
    // shade tearing off its back edge as smoke
    draw(ctx, r, ox, oy, t) {
      const fade = Math.min(1, (r.dur - r.t) / 0.3, r.t / 0.05), nx = -r.y2, ny = r.x2, [cx0, cy0] = E.FX.crescent.pos(r);
      // the scorch: where it has passed, the floor darkened, fading from the start
      const run = r.t * 230;
      for (let d = 0; d < run; d += 2) { const a = Math.max(0, 1 - (run - d) / 160) * 0.5 * fade; if (a < 0.03) continue; const bx = r.x + r.x2 * d, by = r.y + r.y2 * d + 8; ctx.globalAlpha = a; ctx.fillStyle = "#0a0408"; for (let s = -r.R * 0.7; s <= r.R * 0.7; s += 3) ctx.fillRect(Math.round(bx + nx * s * 0.8 - ox), Math.round(by + ny * s * 0.4 - oy), 2, 1); }
      const blade = (back, al) => {
        const cx = cx0 - r.x2 * back, cy = cy0 - r.y2 * back;
        ctx.globalAlpha = Math.max(0, fade * al);
        for (let s = -r.R; s <= r.R; s += 0.7) {
          const u = Math.abs(s / r.R), bow = u * u * 12 + (u > 0.85 ? (u - 0.85) * 30 : 0), w = 10 * Math.pow(1 - u, 0.7) + 1, wob = Math.sin(t * 30 + s * 0.4) * 0.6;
          for (let k = 0; k < w; k++) {
            const f = k / w; if (f > 0.6 && PAL.bayer(Math.round(s * 2), k) + 0.5 < (f - 0.6) * 2.4) continue;
            const px = cx + nx * s - r.x2 * (bow + k + wob), py = cy + ny * s - r.y2 * (bow + k + wob);
            ctx.fillStyle = k < 1 ? "#ffb4a0" : k < 2 ? "#e0423a" : k < 3 ? "#7a1420" : f < 0.6 ? "#1a0610" : "#060206";
            ctx.fillRect(Math.round(px - ox), Math.round(py - oy), 1, 1);
          }
        }
      };
      blade(30, 0.16); blade(15, 0.32); blade(0, 1);
      ctx.globalAlpha = 1;
      if (Math.random() < 0.6 && window.VFX) { const s2 = (Math.random() * 2 - 1) * r.R; VFX.billow(cx0 + nx * s2 - r.x2 * 10, cy0 + ny * s2 - r.y2 * 10, 1, "shade", { r: 2, sp: 14, rise: 8, size: 3, grow: 7, life: 0.7, a: 0.75 }); }
    },
    glow(g, r, ox, oy) { const [cx, cy] = E.FX.crescent.pos(r); L0.glow(g, cx - ox, cy - oy, 40, "255,60,50", 0.26); },
  };
  // ---- how it is drawn (docs/CREATURE_PROCESS.md)
  // TRUTH. The warden of an ossuary: what keeps the bones. It does not walk, it glides; it is cloth over almost
  //   nothing. A shroud is heavy black cloth: it hangs in long vertical folds from the shoulders, drags and
  //   pools at the floor, and its torn hem trails behind when it moves. In the catacombs the only light is the
  //   red of the braziers, so it is lit as a rim of red along one edge, its body almost black.
  // SILHOUETTE. One tall shape: a pointed hood leaning forward, narrow hunched shoulders, a robe flaring to a
  //   torn hem that pools on the floor. One long arm of black glass comes out of a sleeve: the only thing that
  //   moves fast. Two eye-glints in the hood's dark; a cord of finger-bone chimes at the waist.
  // MOTION. A slow hovering bob; folds that lean with its glide; hem strips simulated as chains that drag and
  //   settle; the arm rises back over the hood (the chimes rattle) and sweeps across.
  const RW = 110, RH = 100, RFX = 55, RFY = 92;
  const SHD = [[3, 2, 6], [9, 6, 13], [17, 12, 22], [28, 21, 34], [44, 34, 50]].map((c) => pk(c[0], c[1], c[2]));
  const RIM = [[70, 14, 22], [130, 26, 34], [196, 54, 50]].map((c) => pk(c[0], c[1], c[2]));
  const GL = [[6, 4, 12], [16, 12, 26], [30, 26, 44], [52, 46, 70], [90, 80, 120], [176, 164, 220], [236, 230, 255]].map((c) => pk(c[0], c[1], c[2]));
  const BONE = [[40, 32, 34], [84, 72, 70], [132, 118, 108], [180, 168, 150], [222, 212, 190], [246, 240, 224]].map((c) => pk(c[0], c[1], c[2]));
  // the shroud's half-width at a height y (figure space, the floor at 0)
  const robeHalf = (y) => (y < -52 ? Math.max(0, (y + 66) * 0.5) : y < -46 ? 7 + (y + 52) * 0.3 : 8.8 + (y + 46) * 0.17);
  function hemChains(e, dt, lean) {
    let C = e._hm; const n = 6, seg = 2.4;
    if (!C) { C = e._hm = []; for (let k = 0; k < n; k++) { const P = []; const len = 2 + ((k * 7 + 3) % 4); for (let i = 0; i < len; i++) P.push([0, 0, 0, 0]); C.push(P); } C.init = 0; }
    const half = robeHalf(-6), vb = e._vb || 0;
    for (let k = 0; k < n; k++) {
      const P = C[k], rx = -half + ((k + 0.5) / n) * half * 2 + Math.sin(k * 2.7) * 1.5 + lean * 6, ry = -6;
      if (!C.init) for (let i = 0; i < P.length; i++) { P[i][0] = P[i][2] = rx; P[i][1] = P[i][3] = ry + i * seg; }
      P[0][0] = rx; P[0][1] = ry; P[0][2] = rx; P[0][3] = ry;
      if (dt > 0) for (let i = 1; i < P.length; i++) { const p = P[i], damp = Math.exp(-dt * 4), vx = (p[0] - p[2]) * damp - vb * dt * 0.5, vy = (p[1] - p[3]) * damp; p[2] = p[0]; p[3] = p[1]; p[0] += vx; p[1] += vy + 220 * dt * dt; }
      for (let i = 1; i < P.length; i++) { const p = P[i], q = P[i - 1], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1; p[0] = q[0] + (dx / l) * seg; p[1] = Math.min(1, q[1] + (dy / l) * seg); }
    }
    C.init = 1; return C;
  }
  function paintRevenant(e, B, t, dt) {
    const st = e.state, u = e.st || 0, put = (x, y, c) => F.put(B, Math.round(RFX + x), Math.round(RFY + y), c);
    const hov = -2 - Math.sin(t * 1.4 + (e.seed || 0)) * 1.2, vb = e._vb || 0;
    const lean = 0.1 + (st === "windSweep" ? -0.06 * sm(u / 0.5) : st === "sweep" ? 0.18 : 0) + Math.max(-0.1, Math.min(0.12, vb * 0.003));
    const xOf = (y) => -y * lean - Math.max(0, (y + 44)) * 0 + (y > -40 ? -Math.max(-40, Math.min(40, vb)) * 0.012 * ((y + 40) / 36) ** 2 : 0);
    // the torn hem: strips that trail and drag on the floor (drawn first, behind the robe's foot)
    const HC = hemChains(e, dt, lean);
    for (const P of HC) for (let i = 0; i < P.length - 1; i++) { const w = i < P.length - 2 ? 3 : 2; F.line(B, RFX + P[i][0] + xOf(-6), RFY + P[i][1] + hov, RFX + P[i + 1][0] + xOf(-6), RFY + P[i + 1][1] + hov, i % 2 ? SHD[1] : SHD[2], w); }
    // the robe: folds running from the shoulders to the hem, leaning with its glide; red light along its far
    // edge, its near edge a little cooler and lit; the hood pointed, its opening a hole of dark
    for (let y = -66; y <= -4; y++) {
      const half = robeHalf(y), cx = xOf(y), yy = y + hov;
      for (let x = -Math.ceil(half); x <= Math.ceil(half); x++) {
        if (Math.abs(x) > half) continue;
        const fold = Math.sin((x - cx * 0.4) * 0.8 + y * 0.04 + Math.sin(t * 0.9 + y * 0.05) * 0.4), edge = half - Math.abs(x);
        const lit = (-x / Math.max(1, half)) * 0.45 + fold * 0.42 + (y < -52 ? 0.25 : 0);
        let c = SHD[lit > 0.55 ? 4 : lit > 0.18 ? 3 : lit > -0.25 ? 2 : 1];
        if (x > 0 && edge < 1.2) c = y < -46 ? RIM[1] : RIM[y % 7 === 0 ? 2 : 1];
        else if (x > 0 && edge < 2.4 && fold > 0) c = RIM[0];
        put(cx + x, yy, c);
      }
    }
    // the hood's opening: a hole of dark; a jaw of yellowed teeth just showing in it
    const hx = xOf(-56) + 3, hy = -56 + hov;
    for (let y = -4; y <= 5; y++) for (let x = -3; x <= 3; x++) { if ((x / 3.2) ** 2 + (y / 5) ** 2 > 1) continue; put(hx + x, hy + y, y > 3 ? SHD[1] : SHD[0]); }
    for (let x = -1; x <= 2; x++) { put(hx + x, hy + 3, x % 2 ? BONE[2] : BONE[3]); put(hx + x, hy + 4, SHD[0]); }
    // the hood's lip, a fold over the opening
    for (let x = -3; x <= 4; x++) put(hx + x, hy - 5 + Math.abs(x) * 0.2, x > 2 ? RIM[1] : SHD[4]);
    // the cord of finger-bone chimes at the waist
    const rattle = (e.chime || 0) > 0 ? Math.sin(t * 40) * 1.2 : 0, wy = -34 + hov;
    for (let x = -7; x <= 8; x++) put(xOf(-34) + x, wy + (1 - ((x - 0.5) / 7.5) ** 2) * 2, SHD[0]);
    for (const [k, bx, len] of [[0, -3, 6], [1, 1.5, 8], [2, 5, 5]]) { const sw = Math.sin(t * 2 + k * 1.3) * 0.6 + rattle * (k % 2 ? 1 : -1), top = wy + (1 - ((bx - 0.5) / 7.5) ** 2) * 2; for (let j = 1; j <= len; j++) put(xOf(-34) + bx + sw * j / len, top + j, j === len ? BONE[5] : j === 1 ? BONE[2] : BONE[4]); put(xOf(-34) + bx + sw + 1, top + len - 1, BONE[2]); }
    // the arm: a sleeve of the shroud to the elbow; past it, black glass bone and four long fingers. It rises
    // back over the hood as it gathers, and sweeps across
    const S = [xOf(-48) + 6, -48 + hov];
    let W = [S[0] + 6, -24 + hov + Math.sin(t * 1.3) * 1];
    if (st === "windSweep") { const k = sm(u / 0.45); W = [S[0] + 6 - 18 * k, -24 + hov - 44 * k]; }
    else if (st === "sweep") { const k = sm(u / 0.14), a = -2.2 + k * 2.6; W = [S[0] + Math.cos(a) * 24, S[1] + Math.sin(a) * 24]; }
    else if (st === "merging" || st === "emerge") W = [S[0] + 12, -36 + hov];
    const [ex, ey] = F.ik(S[0], S[1], W[0], W[1], 13, 14, -1);
    F.limb(B, [[RFX + S[0], RFY + S[1]], [RFX + ex, RFY + ey]], [3.6, 3], SHD, 2);
    put(ex + 1, ey - 2, RIM[1]);
    F.limb(B, [[RFX + ex, RFY + ey], [RFX + W[0], RFY + W[1]]], [1.5, 1.1], GL, 2);
    put((ex + W[0]) / 2, (ey + W[1]) / 2 - 1, GL[5]);
    const fa = Math.atan2(W[1] - ey, W[0] - ex);
    for (let c2 = 0; c2 < 4; c2++) { const ca = fa + (c2 - 1.5) * 0.26, m = [W[0] + Math.cos(ca) * 4, W[1] + Math.sin(ca) * 4], tip = [m[0] + Math.cos(ca + 0.45) * 4, m[1] + Math.sin(ca + 0.45) * 4]; F.line(B, RFX + W[0], RFY + W[1], RFX + m[0], RFY + m[1], GL[3]); F.line(B, RFX + m[0], RFY + m[1], RFX + tip[0], RFY + tip[1], GL[4]); put(tip[0], tip[1], BONE[5]); }
    e._eye = [hx, hy - 1];
  }
  E.DRAW.revenant = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, fade = e.fade === undefined ? 1 : e.fade, B = e._fb || (e._fb = F.buf(RW, RH)), f = e.face || 1;
    const dt = F.dtOf(e, t), vx = (e.x - (e._lx === undefined ? e.x : e._lx)) / Math.max(1e-3, dt); e._lx = e.x; e._vb = (e._vb || 0) + (vx * f - (e._vb || 0)) * Math.min(1, dt * 5);
    // its eyes: two hollow glints, always (in the wall too); they flicker when it is about to strike
    const eyes = () => {
      const E2 = e._eye || [3, -57], merged = e.state === "merged", ex = x + f * E2[0], ey = y + E2[1] + (merged ? 22 : 0);
      for (const sd of [-1, 1]) { const on = e.chime > 0 ? Math.sin(t * 30) > -0.3 : Math.sin(t * 0.7 + sd) > -0.95; if (!on) continue; const X = Math.round(ex + sd * 1.6 + (sd > 0 ? 0 : -1)), Y = Math.round(ey); ctx.fillStyle = "#ff5a48"; ctx.fillRect(X, Y, 1, 1); if (e.chime > 0 || merged) { ctx.fillStyle = "rgba(255,90,70,0.5)"; ctx.fillRect(X - 1, Y, 3, 1); } }
      if (g) L0.glow(g, ex, ey, merged ? 14 : 10, "255,70,50", merged ? 0.5 : 0.3);
    };
    if (fade < 0.02) {
      // in the wall: a shape moving behind the skulls (a darkness in the stone), and its eyes
      if (e.state === "merged") { ctx.save(); ctx.globalAlpha = 0.22 + 0.06 * Math.sin(t * 3); ctx.globalCompositeOperation = "multiply"; F.figure(e, ctx, x, y + 22, B, RFX, RFY, f, false, (B2) => paintRevenant(e, B2, t, dt)); ctx.restore(); }
      eyes(); return;
    }
    F.shadow(ctx, x, y, 15 * fade, 4, 0.4);
    ctx.save(); ctx.globalAlpha = Math.max(0.15, fade);
    F.figure(e, ctx, x, y, B, RFX, RFY, f, fl, (B2) => paintRevenant(e, B2, t, dt));
    ctx.restore();
    eyes();
    if (e.state === "windSweep") telegraph(ctx, x, y - 80, t);
    // stone and bone grinding off it as it goes into the wall or comes out
    if ((e.state === "merging" || e.state === "emerge") && Math.random() < 0.5) { VFX.billow(e.x + rnd(-8, 8), e.y - rnd(10, 50), 1, "shade", { r: 4, sp: 20, rise: 10, size: 4, grow: 6, life: 0.8, a: 0.8 }); Combat.addPart({ x: e.x + rnd(-10, 10), y: e.y - rnd(10, 50), vx: rnd(-40, 40), vy: rnd(-30, 10), g: 260, life: 0.6, col: Math.random() < 0.5 ? "#2a2430" : "#a89c8a", size: 1, kind: "debris" }); }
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
