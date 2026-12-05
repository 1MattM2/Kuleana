// The creatures of the Drowned Star (js/starsea.js), worked through docs/CREATURE_PROCESS.md:
//   goblinshark, cursedmanta - the reef's shark and ray gone wrong in the deep
//   triton    - a warrior of the deep with a trident
//   oarfish   - the oarfish, mutated by the star
//   nautilus  - THE NEBULA NAUTILUS, the anomaly (the boss)
// (with the island's sharks and rays, and the Eclipse Herald from js/starfoes.js)
(function () {
  const E = window.Enemies, F = window.Folk, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2, VX = window.VFX;
  const { rnd, tryMove, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const H2 = K.hash2, sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const pk = (r, g, b) => (255 << 24) | ((Math.max(0, Math.min(255, b)) | 0) << 16) | ((Math.max(0, Math.min(255, g)) | 0) << 8) | (Math.max(0, Math.min(255, r)) | 0);
  const hitAny = (...a) => E.lib4.hitAny(...a);
  const STAR = ["#0a0618", "#24124a", "#4a2c96", "#8a6ae0", "#c8b8ff", "#ffffff"];
  const WAT = ["#08202e", "#1a5070", "#3a90b0", "#8ad4ec", "#d0f4ff", "#ffffff"];
  const swimOK = (x, y) => !Level.solidAt(x, y) && !Level.solidAt(x + 8, y) && !Level.solidAt(x - 8, y) && !Level.solidAt(x, y + 6) && !Level.solidAt(x, y - 6);
  // a swimmer's steering: heading turns toward a goal at a rate, speed eases, walls turn it away
  function swimTo(e, gx, gy, sp, rate, dt) {
    const want = Math.atan2(gy - e.y, gx - e.x); e.va += Math.max(-rate * dt, Math.min(rate * dt, angDiff(want, e.va)));
    e.spd = (e.spd || 0) + (sp - (e.spd || 0)) * Math.min(1, dt * 3);
    const nx = e.x + Math.cos(e.va) * e.spd * dt, ny = e.y + Math.sin(e.va) * e.spd * dt;
    if (swimOK(nx, ny)) { e.x = nx; e.y = ny; e.moving = true; return true; }
    e.va += 2.5 * dt * (e.turnSide || 1); e.spd *= 0.9; return false;
  }
  // a trail of where the head has been (bodies are drawn along it)
  function trail(e, seg, n) { const T2 = e.tr || (e.tr = []); if (!T2.length) for (let i = 0; i < n; i++) T2.push([e.x - Math.cos(e.va) * i * seg, e.y - Math.sin(e.va) * i * seg]); const [px, py] = T2[0], d = Math.hypot(e.x - px, e.y - py); if (d >= seg) { const k = Math.floor(d / seg); for (let j = 1; j <= k; j++) T2.unshift([px + (e.x - px) * (j * seg / d), py + (e.y - py) * (j * seg / d)]); T2.length = Math.min(T2.length, n); } return T2; }
  // ---- a body along a spine, stamped segment by segment into a buffer; shade(s, v, along, lit) gives a
  // colour (v: -1..1 across, negative toward the upper-left light) or null
  function body(e, key, ctx, ox, oy, pts, widthAt, shade, fl, pad) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    pad = pad || 14; const bx = Math.floor(x0 - pad), by = Math.floor(y0 - pad), W = Math.ceil(x1 - x0 + pad * 2), Hh = Math.ceil(y1 - y0 + pad * 2);
    let B = e[key]; if (!B || B.w < W || B.h < Hh) { const [cv, cx] = K.canvas(Math.max(W, 120), Math.max(Hh, 120)); B = e[key] = { cv, cx, w: cv.width, h: cv.height, img: cx.createImageData(cv.width, cv.height) }; B.d = new Uint32Array(B.img.data.buffer); B.D = new Float32Array(B.w * B.h); B.S = new Float32Array(B.w * B.h); B.V = new Float32Array(B.w * B.h); B.A = new Float32Array(B.w * B.h); }
    const N = B.w * B.h; B.d.fill(0, 0, N); B.D.fill(1e9, 0, N);
    let along = 0;
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, L1 = Math.sqrt(l2), w = Math.max(widthAt(a[2]), widthAt(b[2])) + 1;
      const xa = Math.max(0, Math.floor(Math.min(a[0], b[0]) - w - bx)), xb = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0]) + w - bx)), ya = Math.max(0, Math.floor(Math.min(a[1], b[1]) - w - by)), yb = Math.min(Hh - 1, Math.ceil(Math.max(a[1], b[1]) + w - by));
      for (let Y = ya; Y <= yb; Y++) for (let X = xa; X <= xb; X++) {
        const wx = bx + X + 0.5, wy = by + Y + 0.5; let tt = ((wx - a[0]) * dx + (wy - a[1]) * dy) / l2; tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
        const ex = a[0] + dx * tt - wx, ey = a[1] + dy * tt - wy, dd = ex * ex + ey * ey, i = Y * B.w + X;
        if (dd < B.D[i]) { B.D[i] = dd; B.S[i] = a[2] + (b[2] - a[2]) * tt; B.V[i] = ((wx - a[0]) * -dy + (wy - a[1]) * dx) / L1; B.A[i] = along + tt * L1; }
      }
      along += L1;
    }
    for (let Y = 0; Y < Hh; Y++) for (let X = 0; X < W; X++) {
      const i = Y * B.w + X, dd = B.D[i]; if (dd > 1e8) continue;
      const s = B.S[i], w = widthAt(s), dist = Math.sqrt(dd); if (dist > w) continue;
      const v = Math.sign(B.V[i]) * dist / Math.max(0.5, w), lit = -v * 0.5 + Math.sqrt(Math.max(0, 1 - v * v)) * 0.6;
      const c = shade(s, v, B.A[i], lit, bx + X, by + Y); if (!c) continue;
      B.d[i] = fl ? 0xffffffff : c;
    }
    B.cx.putImageData(B.img, 0, 0, 0, 0, W, Hh);
    ctx.drawImage(B.cv, 0, 0, W, Hh, Math.round(bx - ox), Math.round(by - oy), W, Hh);
  }
  const mixRGB = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];

  // ================================================================== the goblin shark
  // TRUTH. A shark of the deep sea: soft, flabby, pink-grey (its blood shows through translucent skin), a long
  //   flat blade of a snout reaching far out over its mouth, small dead eyes, a long tail with the upper lobe
  //   much longer than the lower. It feeds by throwing its jaws: they shoot out of its head on folded
  //   ligaments, needle teeth bared, snap, and slide back. Here the star has got into it: violet veins under
  //   the pink, eyes lit.
  //   Real goblin sharks hunt by electroreception: the long snout is packed with ampullae that feel the faint
  //   fields of living things in the dark. Then the jaws are slung out of the head on elastic ligaments
  //   faster than the eye can follow (the fastest jaw protrusion of any shark).
  // FIGHT (each attack: what it tests / telegraph / action / opening):
  //   SENSE + SLINGSHOT (reading a line): the ampullae along its snout light up one by one, and wavering lines
  //     of its electric sense reach through the water to you, bowed like a field between two poles; they pull
  //     straight and lock (a ring tightens on the floor where you are going). It hurls itself along the line
  //     with its jaws catapulted out at the end, a long reach, tearing a wake of cavitation bubbles behind
  //     it. Sidestep the locked line. OPENING: its jaws hang out slack and it drifts, dazed (takes ×1.5).
  //   FADE (watching your back): it sinks into the murk until only the faint lights of its snout show,
  //     glides round behind you, senses again (quicker) and slings.
  //   FRENZY (spacing): too close, it twists and snaps three times in a rolling arc, each bite leaving a
  //     crescent of torn water and a pink cloud. Back off, or dodge through.
  ST.goblinshark = { hp: 130, r: 11, mat: "flesh", kb: 0, noStun: true, aquatic: true, barY: 24, colors: ["#c89090", "#ff8aa8", "#6a3a4a"] };
  E.SETUP.goblinshark = (e) => { e.va = rnd(0, TAU); e.spd = 0; e.cd = rnd(1.5, 2.5); e.hitSet = {}; e.jaw = 0; e.orb = Math.random() < 0.5 ? 1 : -1; e.fade = 0; e.amp = 0; e.fades = 0; };
  const GOB_AMP = 0.55;      // how long the field takes to lock
  AI.goblinshark = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false;
    e.armor = st === "hang" ? 1.5 : 1;
    if (st !== "jaws" && st !== "hang" && st !== "frenzy") e.jaw = Math.max(0, e.jaw - dt * 3);
    if (st !== "fade") e.fade = Math.max(0, e.fade - dt * 2.5);
    if (st !== "sense") e.amp = Math.max(0, e.amp - dt * 3);
    if (!e.alerted) { swimTo(e, e.x + Math.cos(e.va + Math.sin(t * 0.3 + e.seed)) * 50, e.y + Math.sin(e.va + Math.sin(t * 0.3 + e.seed)) * 50, 30, 0.8, dt); trail(e, 3, 30); return; }
    const sling = (quick) => { e.state = "sense"; e.st = quick ? 0.25 : 0; e.hitSet = {}; sfx(api, "zap"); };
    if (st === "idle" || st === "circle") {
      e.state = "circle"; const a = toP + Math.PI + e.orb * 1.2, R = 96; swimTo(e, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R * 0.8, 70, 2.4, dt);
      if (e.cd <= 0) {
        if (d < 56) { e.state = "frenzy"; e.st = 0; e.bites = 0; e.hitSet = {}; e.aim = toP; sfx(api, "mooHiss"); }
        else if (d < 190 && (e.fades > 0 || Math.random() < 0.68)) { e.fades = 0; sling(false); }
        else { e.state = "fade"; e.st = 0; e.fades = 1; sfx(api, "water"); }
      }
    } else if (st === "sense") {
      // it hangs in the water, head on to you, the ampullae lighting from the tip back; the field reaches out
      e.spd *= Math.exp(-dt * 6); const lead = 0.28, tx = P.x + (P.vx || 0) * lead, ty = P.y + (P.vy || 0) * lead;
      if (u < GOB_AMP) { e.aim = Math.atan2(ty - e.y, tx - e.x); e.lx = tx; e.ly = ty; }
      e.va += angDiff(e.aim, e.va) * Math.min(1, dt * 8); e.amp = Math.min(1, u / GOB_AMP);
      if (!e.fieldOn) { e.fieldOn = 1; L.fx.push({ kind: "efield", x: e.x + Math.cos(e.aim) * 12, y: e.y + Math.sin(e.aim) * 9, x2: tx, y2: ty, t: 0, dur: GOB_AMP + 0.35 - u, owner: e.id }); }
      if (u > GOB_AMP + 0.32) { e.fieldOn = 0; e.state = "jaws"; e.st = 0; e.sx = e.x; e.sy = e.y; sfx(api, "bite"); }
    } else if (st === "jaws") {
      // flung along the line: the body for a fifth of a second, the jaws thrown out at the end of it
      if (u < 0.2) { const sp = 360 * (1 - u / 0.25), nx = e.x + Math.cos(e.aim) * sp * dt, ny = e.y + Math.sin(e.aim) * sp * dt; e.va = e.aim; if (swimOK(nx, ny)) { e.x = nx; e.y = ny; e.moving = true; } }
      e.jaw = u < 0.12 ? 0 : u < 0.2 ? (u - 0.12) / 0.08 : 1;
      hitAny(e, e.x + Math.cos(e.aim) * (14 + 30 * e.jaw), e.y + Math.sin(e.aim) * (10 + 22 * e.jaw) - 4, 14, 2, e.hitSet, "bite");
      if (u > 0.22) { L.fx.push({ kind: "suckwake", x: e.sx, y: e.sy, x2: e.x + Math.cos(e.aim) * 40, y2: e.y + Math.sin(e.aim) * 30, t: 0, dur: 1.1 }); e.state = "hang"; e.st = 0; Combat.shake = Math.min(1, Combat.shake + 0.15); }
    } else if (st === "hang") {
      // spent: the jaws hang out of its face, it drifts on, rolling a little; then the ligaments haul them in
      e.jaw = u < 0.7 ? 1 - u * 0.15 : Math.max(0, 0.9 * (1 - (u - 0.7) / 0.25)); e.spd = 26 * (1 - u); swimTo(e, e.x + Math.cos(e.va) * 30, e.y + Math.sin(e.va) * 30, e.spd, 0.3, dt);
      if (u > 0.95) { e.state = "circle"; e.st = 0; e.cd = rnd(1.4, 2.2); e.orb = -e.orb; }
    } else if (st === "fade") {
      // down into the murk: it glides round to the far side of you, all but its lights gone
      e.fade = Math.min(1, e.fade + dt * 1.8); const back = Math.atan2(-(P.vy || 0.01), -(P.vx || 0.01)), side = (P.vx || P.vy) ? back : toP + Math.PI;
      const gx = P.x + Math.cos(side) * 84, gy = P.y + Math.sin(side) * 64; swimTo(e, gx, gy, 150, 3.4, dt);
      if ((u > 1 && Math.hypot(gx - e.x, gy - e.y) < 30) || u > 2.2) sling(true);
    } else if (st === "frenzy") {
      // three snaps in a rolling arc, each a short dart and half the jaw
      const per = 0.3, k = Math.floor(u / per), f = (u % per) / per;
      if (k < 3) {
        if (k !== e.bites) { e.bites = k; e.hitSet = {}; sfx(api, "bite"); }
        const a = toP + (k === 1 ? 0.55 : k === 2 ? -0.55 : 0) * e.orb; e.va += angDiff(a, e.va) * Math.min(1, dt * 14);
        e.jaw = f < 0.35 ? f / 0.35 * 0.7 : 0.7 * (1 - (f - 0.35) / 0.65);
        if (f < 0.4) { const nx = e.x + Math.cos(e.va) * 120 * dt, ny = e.y + Math.sin(e.va) * 120 * dt; if (swimOK(nx, ny)) { e.x = nx; e.y = ny; e.moving = true; } }
        if (f > 0.2 && f < 0.45) { const bx = e.x + Math.cos(e.va) * (16 + 18 * e.jaw), by = e.y + Math.sin(e.va) * (12 + 14 * e.jaw) - 4; if (hitAny(e, bx, by, 13, 1, e.hitSet, "bite") || !e["bc" + k]) { if (!e["bc" + k]) { e["bc" + k] = 1; L.fx.push({ kind: "bitecrescent", x: bx, y: by + 4, x2: bx + Math.cos(e.va) * 10, y2: by + 4 + Math.sin(e.va) * 10, t: 0, dur: 0.9 }); } } }
      } else { e.bc0 = e.bc1 = e.bc2 = 0; e.state = "circle"; e.st = 0; e.cd = rnd(1.3, 2); }
    }
    e.face = Math.cos(e.va) >= 0 ? 1 : -1; trail(e, 3, 30);
  };
  // (its tail is the goblin shark's own: a long upper lobe and almost no lower one, so from above it runs on,
  // thin, past where the body ends, with a little keel of fin under the tip)
  const gW = (s) => (s < 0.12 ? 1.4 + s * 16 : s < 0.22 ? 3.3 + (s - 0.12) * 62 : s < 0.45 ? 9.5 - Math.abs(s - 0.33) * 6 : s < 0.78 ? Math.max(1.6, 8.2 - (s - 0.45) * 17) : Math.max(0.7, 2.6 - (s - 0.78) * 7)) + (s > 0.3 && s < 0.42 ? 5 * Math.max(0, 1 - Math.abs(s - 0.34) / 0.05) * (s > 0.34 ? 1 : (s - 0.3) / 0.04) : 0) + (s > 0.6 && s < 0.68 ? 2.5 * (1 - Math.abs(s - 0.64) / 0.04) : 0) + (s > 0.86 && s < 0.97 ? 2.2 * Math.sin((s - 0.86) / 0.11 * Math.PI) : 0);
  const GOB_PINK = ["#3a1424", "#7a2a44", "#b84a6a", "#e47c98", "#ffc2d2", "#fff2f6"];
  E.DRAW.goblinshark = (e, ctx, ox, oy, t, g, introY, fl) => {
    const T2 = e.tr || trail(e, 3, 30), n = Math.min(T2.length, 30), pts = [];
    for (let i = 0; i < n; i++) { const s = i / 29, p = T2[i], q = T2[Math.min(n - 1, i + 1)], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1, w = Math.sin(s * 6 - t * 6) * 2.4 * s * s * (e.moving ? 1 : 0.4); pts.push([p[0] - dy / l * w, p[1] + dx / l * w + introY, s]); }
    // the snout reaches ahead of where it has been
    const ca = Math.cos(e.va), sa = Math.sin(e.va); pts.unshift([e.x + ca * 10, e.y + sa * 10 + introY, -0.12]);
    for (const p of pts) p[2] = (p[2] + 0.12) / 1.12;
    const fade = e.fade || 0, amp = e.amp || 0;
    if (fade < 0.92) {
      const ga = ctx.globalAlpha; ctx.globalAlpha = ga * (1 - fade * 0.9);
      body(e, "_gb", ctx, ox, oy, pts, gW, (s, v, al, lit, x, y) => {
        let c = lit > 0.6 ? [226, 186, 190] : lit > 0.2 ? [190, 146, 156] : lit > -0.2 ? [150, 106, 122] : [104, 70, 90];
        if (s < 0.13) c = mixRGB(c, [210, 170, 176], 0.4);                                                  // the blade of the snout, paler
        const vein = Math.abs(Math.sin(al * 0.35 + v * 3 + Math.sin(al * 0.11) * 2)) < 0.08; if (vein && s > 0.15) c = mixRGB(c, [150, 80, 220], 0.7);   // the star in its veins
        if (s > 0.28 && s < 0.4 && Math.abs(v) > 0.75) c = mixRGB(c, [120, 80, 100], 0.4);                // the pectoral fins
        if (Math.abs(v) > 0.88) c = mixRGB(c, [60, 30, 50], 0.5);
        if (e.state === "hang" && s > 0.1 && s < 0.5) c = mixRGB(c, [255, 230, 240], 0.12 * (1 + Math.sin(t * 12)));   // dazed: blood up under the skin
        return pk(c[0] * 0.92, c[1] * 0.96, c[2] * 1.04);
      }, fl);
      ctx.globalAlpha = ga;
    }
    // the ampullae: pores along the underside of the blade, lighting from the tip back as it senses
    const hx = e.x - ox + ca * 2, hy = e.y - oy + sa * 2 + introY;
    for (let k = 0; k < 6; k++) for (const sd of [-1, 1]) {
      const on = amp * 6 - (5 - k), lv = Math.max(fade * 0.5, Math.min(1, on)); if (lv <= 0.05) continue;
      const px2 = hx + ca * (4 + k * 1.3) - sa * sd * (1 + k * 0.12), py2 = hy + sa * (4 + k * 1.3) + ca * sd * (1 + k * 0.12);
      ctx.fillStyle = lv > 0.75 ? "#ffffff" : lv > 0.4 ? "#e8b8ff" : "#9a6ad8"; ctx.fillRect(Math.round(px2), Math.round(py2), 1, 1);
      if (g && lv > 0.5 && k % 2 === 0) L0.glow(g, px2, py2, 6, "220,170,255", 0.35 * lv);
    }
    // the eyes (lit), and the jaws thrown out of its head
    for (const sd of [-1, 1]) { ctx.fillStyle = fade > 0.5 ? "#ffffff" : "#c8a0ff"; ctx.fillRect(Math.round(hx - sa * sd * 4), Math.round(hy + ca * sd * 4), 1, 1); }
    if (fade < 0.6 && (e.jaw > 0.02 || e.state === "sense")) {
      const j = e.state === "sense" ? -0.15 * sm(e.st / GOB_AMP) : e.jaw, jx = hx + ca * (10 + 30 * j), jy = hy + sa * (8 + 22 * j);
      // the ligaments stretched out to the jaw (pale and taut while it flies, slack after), then the jaw:
      // a ring of red gum, needle teeth in rows, the tongue dark inside
      const slack = e.state === "hang" ? Math.sin(t * 7) * 1.5 : 0;
      for (let k = 0; k < 9; k++) { const f = k / 8, sg = Math.sin(f * Math.PI) * slack; for (const sd of [-1, 1]) { ctx.fillStyle = k % 3 === 0 ? "#c87888" : "#a05868"; ctx.fillRect(Math.round(hx + (jx - hx) * f - sa * (sd * 2.2 + sg)), Math.round(hy + (jy - hy) * f + ca * (sd * 2.2 + sg)), 1, 1); } }
      if (j > 0.05) {
        const op = Math.min(1, j * 1.4);
        for (let k = -5; k <= 5; k++) { const curve = (k * k) / 25 * 3, bx = jx - sa * k * 0.9 - ca * curve, by = jy + ca * k * 0.9 - sa * curve; ctx.fillStyle = Math.abs(k) > 3 ? "#5a1020" : "#8a1e30"; ctx.fillRect(Math.round(bx), Math.round(by), 2, 2); ctx.fillStyle = "#f4ecdc"; ctx.fillRect(Math.round(bx + ca * 2), Math.round(by + sa * 2), 1, 1); if (k % 2 === 0 && op > 0.5) ctx.fillRect(Math.round(bx + ca * 3), Math.round(by + sa * 3), 1, 1); }
        ctx.fillStyle = "#2a0810"; ctx.fillRect(Math.round(jx - ca * 2) - 1, Math.round(jy - sa * 2) - 1, 2, 2);
      }
    }
    if (e.state === "sense") telegraph(ctx, hx, hy - 18, t);
    if (g) L0.glow(g, hx, hy, 14, "170,110,255", 0.2 + amp * 0.3);
  };
  // the electric sense: three lines of force bowed out between its snout and you, pulses running along them;
  // they pull straight as it locks, and a ring tightens on the floor where it means to strike
  E.FX.efield = {
    draw(ctx, r, ox, oy, t) {
      const lock = Math.min(1, r.t / Math.max(0.05, GOB_AMP)), x0 = r.x - ox, y0 = r.y - oy, x1 = r.x2 - ox, y1 = r.y2 - oy, dx = x1 - x0, dy = y1 - y0, Ld = Math.hypot(dx, dy) || 1, nx = -dy / Ld, ny = dx / Ld;
      const fadeOut = r.t > r.dur - 0.15 ? (r.dur - r.t) / 0.15 : 1;
      for (let ln = -1; ln <= 1; ln++) {
        const bow = ln * (1 - lock) * Math.min(40, Ld * 0.3), N = Math.ceil(Ld / 2.2);
        for (let k = 0; k <= N; k++) {
          const f = k / N, wob = Math.sin(f * 12 + t * 14 + ln * 2) * (1 - lock) * 2.5, b = Math.sin(f * Math.PI) * bow + wob, X = x0 + dx * f + nx * b, Y = y0 + dy * f + ny * b;
          const pulse = ((f * 4 - t * 3.5 + ln * 0.3) % 1 + 1) % 1, bright = pulse < 0.12 ? 1 : 0;
          if (!bright && (k + ((t * 30) | 0)) % (lock > 0.95 ? 1 : 3)) continue;
          ctx.globalAlpha = fadeOut * (bright ? 0.95 : 0.35 + lock * 0.45); ctx.fillStyle = bright ? "#ffffff" : lock > 0.95 ? "#f0c8ff" : "#b07ae8"; ctx.fillRect(Math.round(X), Math.round(Y), 1, 1);
        }
      }
      // the floor mark: a ripple ring tightening on the spot, two ticks closing on it
      const R = 18 - lock * 9; ctx.globalAlpha = fadeOut * (0.3 + lock * 0.5);
      for (let k = 0; k < 20; k++) { const a = k / 20 * TAU + t * 1.5; if (k % 5 === 0) continue; ctx.fillStyle = lock > 0.95 ? "#ffd8ff" : "#c890ff"; ctx.fillRect(Math.round(x1 + Math.cos(a) * R), Math.round(y1 + 6 + Math.sin(a) * R * 0.55), 1, 1); }
      ctx.globalAlpha = 1;
    },
    glow(g, r, ox, oy) { const lock = Math.min(1, r.t / GOB_AMP); L0.glow(g, r.x2 - ox, r.y2 - oy + 4, 22, "210,150,255", 0.15 + lock * 0.3); },
  };
  // the wake of the slingshot: the water torn open along its path collapsing in a line of bubbles that
  // wobble upward and pop, streaks of torn water fading, silt kicked up at the start, a pink cloud at the bite
  E.FX.suckwake = {
    draw(ctx, r, ox, oy, t) {
      const u = r.t / r.dur, dx = r.x2 - r.x, dy = r.y2 - r.y, Ld = Math.hypot(dx, dy) || 1, nx = -dy / Ld, ny = dx / Ld;
      // the cavitation core: a white line racing out, gone in a blink
      if (u < 0.18) { const v = u / 0.18; ctx.globalAlpha = 1 - v; for (let k = 0; k < Ld; k += 1.5) { if (k / Ld > v * 1.4) break; ctx.fillStyle = k / Ld > v * 1.4 - 0.2 ? "#ffffff" : "#e8d0ff"; ctx.fillRect(Math.round(r.x - ox + dx * k / Ld), Math.round(r.y - oy + dy * k / Ld - 4), 1, 1); } ctx.globalAlpha = 1; }
      // torn streaks either side, peeling away
      for (let k = 0; k < 10; k++) { const f = (k + 0.5) / 10, sd = k % 2 ? 1 : -1, off = sd * (4 + u * 10 + K.hash2(k, 3, 7) * 4), L2 = 6 * (1 - u); if (L2 < 1) break; ctx.globalAlpha = 0.6 * (1 - u); ctx.fillStyle = "#bfe8ff"; const bx = r.x + dx * f + nx * off - ox, by = r.y + dy * f + ny * off - oy - 4; for (let s2 = 0; s2 < L2; s2++) ctx.fillRect(Math.round(bx - dx / Ld * s2), Math.round(by - dy / Ld * s2), 1, 1); }
      // the bubbles: born along the path, rising and wobbling, growing, popping into a ring
      for (let k = 0; k < 26; k++) {
        const f = K.hash2(k, 11, 3), born = f * 0.2, age = (u - born) * r.dur; if (age < 0) continue;
        const life = 0.45 + K.hash2(k, 12, 3) * 0.5; if (age > life) continue;
        const sz = K.hash2(k, 13, 3) > 0.7 ? 2 : 1, bx = r.x + dx * f + nx * (K.hash2(k, 14, 3) - 0.5) * 10 + Math.sin(age * 14 + k) * 1.5, by = r.y + dy * f + ny * (K.hash2(k, 15, 3) - 0.5) * 8 - 4 - age * 34;
        ctx.globalAlpha = 0.85; if (age > life - 0.06) { ctx.fillStyle = "#e8f8ff"; ctx.fillRect(Math.round(bx - ox) - 1, Math.round(by - oy), 1, 1); ctx.fillRect(Math.round(bx - ox) + sz, Math.round(by - oy), 1, 1); continue; }
        ctx.fillStyle = "#7ac8e8"; ctx.fillRect(Math.round(bx - ox), Math.round(by - oy), sz + 1, sz + 1); ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(bx - ox), Math.round(by - oy), 1, 1);
      }
      ctx.globalAlpha = 1;
      // silt kicked up where it launched; the pink cloud at the end of the bite, spreading and thinning
      VX.puff(ctx, r.x - ox, r.y - oy + 2, 4 + u * 10, ["#141c20", "#24343a", "#3a5058", "#56707a"], 0.5 * (1 - u), 0.2);
      VX.puff(ctx, r.x2 - ox, r.y2 - oy - 2, 3 + u * 12, GOB_PINK, 0.75 * (1 - u) * Math.min(1, u * 8), 0.4);
      VX.puff(ctx, r.x2 - ox + 6, r.y2 - oy - 6 - u * 8, 2 + u * 8, GOB_PINK, 0.5 * (1 - u) * Math.min(1, u * 6), 0.6);
    },
    glow(g, r, ox, oy) { const u = r.t / r.dur; if (u < 0.3) L0.glow(g, r.x2 - ox, r.y2 - oy, 26, "255,160,210", 0.4 * (1 - u / 0.3)); },
  };
  // a snap of the frenzy: a crescent of white water torn where the jaws shut, teeth marks in it, bubbles
  // spilling off its horns, a little pink in the water
  E.FX.bitecrescent = {
    draw(ctx, r, ox, oy, t) {
      const u = r.t / r.dur, a = Math.atan2(r.y2 - r.y, r.x2 - r.x), X = r.x - ox, Y = r.y - oy - 4, R = 9 + u * 6;
      for (let k = -8; k <= 8; k++) { const th = a + k * 0.16, thick = 1 + (1 - Math.abs(k) / 8) * 2 * (1 - u); for (let w = 0; w < thick; w++) { const rr = R - w; ctx.globalAlpha = (1 - u) * (w === 0 ? 0.95 : 0.55); ctx.fillStyle = w === 0 ? "#ffffff" : "#a8e0f8"; ctx.fillRect(Math.round(X + Math.cos(th) * rr), Math.round(Y + Math.sin(th) * rr * 0.8), 1, 1); } }
      if (u < 0.5) for (let k = -3; k <= 3; k++) { const th = a + k * 0.3; ctx.globalAlpha = 1 - u * 2; ctx.fillStyle = "#f4ecdc"; ctx.fillRect(Math.round(X + Math.cos(th) * (R - 3)), Math.round(Y + Math.sin(th) * (R - 3) * 0.8), 1, 2); }
      for (let k = 0; k < 8; k++) { const sd = k % 2 ? 1 : -1, th = a + sd * (1.3 + K.hash2(k, 4, 9) * 0.3), age = u * r.dur, bx = X + Math.cos(th) * R + Math.sin(age * 12 + k) * 1.2, by = Y + Math.sin(th) * R * 0.8 - age * (26 + k * 3); ctx.globalAlpha = 0.8 * (1 - u); ctx.fillStyle = "#cfefff"; ctx.fillRect(Math.round(bx), Math.round(by), 1, 1); }
      ctx.globalAlpha = 1;
      VX.puff(ctx, X + Math.cos(a) * 4, Y + Math.sin(a) * 3, 3 + u * 7, GOB_PINK, 0.55 * (1 - u), 0.5);
    },
  };
  E.NET.goblinshark = { ser: (q, o) => { o.va = r2(q.va); o.jw = r2(q.jaw); o.fd = r2(q.fade); o.am = r2(q.amp); }, app: (e, o) => { e.va = o.va; e.jaw = o.jw; e.fade = o.fd; e.amp = o.am; }, tick: (e) => trail(e, 3, 30) };

  // ================================================================== the cursed manta
  // TRUTH. A giant manta ray: a great diamond of wings, a span many times a man's height, the curled horns of
  //   its cephalic fins in front of its mouth, a thin whip of a tail; it flies through the water with slow
  //   deep beats of its wings and glides between them. This one carries the night on its back: the dark of it
  //   is a field of stars and nebula; its wing edges burn violet.
  // FIGHT. It wheels overhead in wide loops. ECLIPSE PASS: it flies straight over you, its shadow sweeping the
  //   floor, and where its shadow passed, stars come down a moment later. WING SLAM: it rises (its shadow
  //   shrinking), hangs, and dives onto you: a ring of force out from where it lands.
  ST.cursedmanta = { hp: 260, r: 16, mat: "flesh", kb: 0, noStun: true, aquatic: true, big: 20, barY: 40, colors: ["#1a1030", "#c8b8ff", "#4a2c96"] };
  E.SETUP.cursedmanta = (e) => { e.va = rnd(0, TAU); e.spd = 50; e.cd = rnd(2, 3); e.z = 18; e.hitSet = {}; e.flap = 0; e.orb = 1; };
  AI.cursedmanta = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false; e.flap += dt * (st === "pass" ? 2.6 : 1.4);
    const goZ = (z, k) => { e.z += (z - e.z) * Math.min(1, dt * k); };
    if (!e.alerted || st === "idle" || st === "wheel") {
      e.state = e.alerted ? "wheel" : "idle"; goZ(18, 2);
      const a = Math.atan2(e.y - P.y, e.x - P.x) + e.orb * 0.7, R = 140; swimTo(e, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R * 0.8, 72, 1.2, dt);
      if (e.alerted && e.cd <= 0) { if (Math.random() < 0.55) { e.state = "line"; e.st = 0; sfx(api, "wingBeat"); } else { e.state = "rise"; e.st = 0; sfx(api, "wingBeat"); } }
    } else if (st === "line") {
      // it swings round to line up on you
      swimTo(e, P.x, P.y, 60, 3, dt); if (u > 0.9 && Math.abs(angDiff(toP, e.va)) < 0.3) { e.state = "pass"; e.st = 0; e.passL = []; sfx(api, "whoosh"); } else if (u > 2.4) { e.state = "wheel"; e.st = 0; }
    } else if (st === "pass") {
      // straight over you, fast; the stars fall behind it along its path
      e.spd = 190; const nx = e.x + Math.cos(e.va) * e.spd * dt, ny = e.y + Math.sin(e.va) * e.spd * dt; if (swimOK(nx, ny)) { e.x = nx; e.y = ny; e.moving = true; } else e.st = 9;
      if (((u * 10) | 0) !== e.lastDrop) { e.lastDrop = (u * 10) | 0; for (const sd of [-1, 1]) L.fx.push({ kind: "starfall", x: e.x - Math.sin(e.va) * sd * 30 + rnd(-8, 8), y: e.y + Math.cos(e.va) * sd * 24 + rnd(-6, 6), t: -0.15, dur: 1.15, R: 12, dmg: 1 }); }
      if (u > 1.4) { e.state = "wheel"; e.st = 0; e.cd = rnd(2, 3); e.orb = -e.orb; }
    } else if (st === "rise") {
      goZ(70, 3); swimTo(e, P.x, P.y, 90, 2, dt);
      if (u > 1.3) { e.state = "dive"; e.st = 0; e.tx = P.x; e.ty = P.y; }
    } else if (st === "dive") {
      e.x += (e.tx - e.x) * Math.min(1, dt * 6); e.y += (e.ty - e.y) * Math.min(1, dt * 6); goZ(4, 9);
      if (u > 0.35) { e.state = "landed"; e.st = 0; L.fx.push({ kind: "arcring", x: e.x, y: e.y, t: 0, dur: 0.8, R: 100, dmg: 2, star: 1 }); Combat.shake = Math.min(1, Combat.shake + 0.5); sfx(api, "stone"); VX.billow(e.x, e.y, 8, "dust", { r: 20, sp: 60, rise: 6, size: 4, grow: 8, life: 0.9, a: 0.6 }); }
    } else if (st === "landed") { if (u > 0.9) { e.state = "wheel"; e.st = 0; e.cd = rnd(2, 3); } }
    e.face = Math.cos(e.va) >= 0 ? 1 : -1;
  };
  // drawn in its own frame (u along its heading, v across), its wingbeat a slow wave out to the tips
  E.DRAW.cursedmanta = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 18, ca = Math.cos(e.va), sa = Math.sin(e.va), beat = Math.sin(e.flap * TAU / 2), span = 62 * (1 - 0.08 * Math.abs(beat)), Lb = 30;
    let B = e._mb; const S = 150; if (!B) { const [cv, cx] = K.canvas(S, S), img = cx.createImageData(S, S); B = e._mb = { cv, cx, img, d: new Uint32Array(img.data.buffer) }; }
    B.d.fill(0); const C = S / 2, drift = Math.floor(t * 2);
    for (let Y = 0; Y < S; Y++) for (let X = 0; X < S; X++) {
      const dx = X - C, dy = (Y - C) / 0.8, u = dx * ca + dy * sa, v = -dx * sa + dy * ca, av = Math.abs(v) / span;
      if (av > 1) continue;
      // the wing: its leading edge swept back from the head to the tip, its trailing edge back in to the tail
      // the wing: a leading edge bowed forward and swept back to a pointed tip, a trailing edge cut in deep
      // (the falcate wing of a manta), the wingbeat a wave running out to the tip
      const flapBack = Math.sin(e.flap * TAU / 2 - av * 2.2) * av * av * 9, uu = u + flapBack;
      const lead = Lb * 0.55 * (1 - Math.pow(av, 1.6)) - av * av * 14, trail = -Lb * 0.75 * (1 - av) + Math.sin(av * Math.PI) * 9 - av * av * 16;
      if (uu > lead || uu < trail) continue;
      const edge = Math.min(lead - uu, uu - trail) < 2.2, lit = -v / span * 0.4 + (uu / Lb) * 0.3 + (1 - av) * 0.3 + beat * av * 0.3;
      let c;
      if (edge) c = av > 0.4 && Math.sin(av * 20 - t * 4) > -0.2 ? [190, 150, 255] : [80, 60, 140];
      else { const neb = K.fbm((u + 40) / 18, (v + 40) / 18, 2); c = neb > 0.62 ? [50, 30, 90] : neb > 0.48 ? [26, 18, 54] : [10, 8, 26]; if (H2(Math.round(u) + drift, Math.round(v), 41) > 0.975) c = H2(Math.round(u), Math.round(v), 42) > 0.6 ? [255, 255, 255] : [160, 180, 255]; c = mixRGB(c, [70, 60, 110], Math.max(0, lit) * 0.25); }
      if (Math.abs(v) < 5 && uu > lead - 8 && uu < lead - 4 && Math.abs(Math.abs(v) - 3) < 1.2) c = [230, 220, 255];        // its eyes
      B.d[Y * S + X] = fl ? 0xffffffff : pk(c[0], c[1], c[2]);
    }
    B.cx.putImageData(B.img, 0, 0);
    // the tail first (under the body): a whip as long as the body, simulated as a chain hanging off the root
    // of the tail between the pelvic fins; it trails the path the manta flies and lags in its turns
    const rx = e.x - ca * (Lb * 0.75 - 3), ry = e.y - z - sa * (Lb * 0.75 - 3) * 0.8, NT = 22, SEGL = 1.7;
    let ch = e._tail; if (!ch || ch.length !== NT) { ch = e._tail = []; for (let k = 0; k < NT; k++) ch.push([rx - ca * k * SEGL, ry - sa * k * SEGL * 0.8, rx - ca * k * SEGL, ry - sa * k * SEGL * 0.8]); }
    const tdt = Math.min(0.05, Math.max(0.001, t - (e._tailT || t - 0.016))); e._tailT = t;
    ch[0][0] = ch[0][2] = rx; ch[0][1] = ch[0][3] = ry;
    for (let k = 1; k < NT; k++) { const q = ch[k], vx = (q[0] - q[2]) * 0.9, vy = (q[1] - q[3]) * 0.9; q[2] = q[0]; q[3] = q[1]; q[0] += vx + Math.sin(t * 3.2 - k * 0.45) * 0.05 * k * tdt * 30; q[1] += vy; }
    for (let it = 0; it < 3; it++) for (let k = 1; k < NT; k++) { const a = ch[k - 1], b = ch[k], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, f = (l - SEGL) / l; if (k === 1) { b[0] -= dx * f; b[1] -= dy * f; } else { a[0] += dx * f * 0.5; a[1] += dy * f * 0.5; b[0] -= dx * f * 0.5; b[1] -= dy * f * 0.5; } }
    // a gentle pull straight back along the body keeps the root of the whip in line with the spine
    for (let k = 1; k < 5; k++) { ch[k][0] += (rx - ca * k * SEGL - ch[k][0]) * 0.35; ch[k][1] += (ry - sa * k * SEGL * 0.8 - ch[k][1]) * 0.35; }
    for (let k = 0; k < NT - 1; k++) { const a = ch[k], b = ch[k + 1], w = k < 3 ? 2 : k < 9 ? 1.5 : 1; const sx = a[0] - ox, sy = a[1] - oy; ctx.fillStyle = k % 7 === 3 ? "#8a7ac8" : k < 4 ? "#24183e" : "#1a1030"; ctx.fillRect(Math.round(sx - (w > 1.6 ? 1 : 0)), Math.round(sy), Math.round(w), Math.round(w)); const mx = (a[0] + b[0]) / 2 - ox, my = (a[1] + b[1]) / 2 - oy; ctx.fillRect(Math.round(mx), Math.round(my), 1, 1); }
    ctx.fillStyle = "#c8b8ff"; const tp = ch[NT - 1]; ctx.fillRect(Math.round(tp[0] - ox), Math.round(tp[1] - oy), 1, 1);
    // the body: the buffer's centre is the manta's centre (its rows are already squashed by 0.8 for the view)
    ctx.drawImage(B.cv, Math.round(x - C), Math.round(y - z - C));
    // the cephalic horns curled in front
    for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) { const a = e.va + sd * (0.5 - k * 0.12), r = Lb * 0.5 + k; ctx.fillStyle = k > 3 ? "#c8b8ff" : "#2a1e4a"; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - z + Math.sin(a) * r * 0.8), 1, 1); }
    if (g) L0.glow(g, x, y - z, 50, "150,120,255", 0.2);
    if (e.state === "line" || e.state === "rise") telegraph(ctx, x, y - z - 30, t);
    if (e.state === "rise" && e.st > 0.6) { ctx.strokeStyle = "rgba(200,180,255,0.7)"; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.ellipse(Math.round(e.tx === undefined ? x : x), Math.round(y), 40, 26, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  };
  E.NET.cursedmanta = { ser: (q, o) => { o.va = r2(q.va); o.z = r1(q.z); o.fp = r2(q.flap); }, app: (e, o) => { e.va = o.va; e.z = o.z; e.flap = o.fp; } };

  // ================================================================== the triton
  // TRUTH. A warrior of the deep: a man to the waist, a great fish below it (the tail beating slowly to hold
  //   him up in the water, fast when he darts); sea-green skin scaled at the shoulders and flanks; fins for
  //   ears; long hair lifting and drifting in the water; a crown of red coral; plates of shell on his chest; a
  //   trident of old gold. Underwater, nothing hangs: hair, tail fins and the cloth at his waist all float.
  // FIGHT. Up close, SKEWER SLASHES: thrust, slash, thrust, each with a long reach. At range he CHANNELS: the
  //   trident raised, the water turning round it in a vortex, starlight gathering at its tines; then the
  //   BLAST: three torrents along three lines out of the tines (stand between them, or get out of their way).
  ST.triton = { hp: 200, r: 9, mat: "flesh", kb: 40, noStun: true, fly: true, barY: 62, colors: ["#3a9a8a", "#ffd870", "#1a4a5a"] };
  E.SETUP.triton = (e) => { e.cd = rnd(1, 2); e.hitSet = {}; e.aim = 0; e.z = 10; e.combo = 0; };
  AI.triton = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false; e.z = 10 + Math.sin(t * 1.8 + e.seed) * 2;
    if (!e.alerted) return;
    if (st === "idle" || st === "hold") {
      e.state = "hold"; e.face = Math.cos(toP) >= 0 ? 1 : -1;
      const want = d < 120 ? 50 : 140, rad = d > want + 20 ? 1 : d < want - 20 ? -1 : 0, a = toP + (rad === 0 ? Math.PI / 2 * (Math.sin(t * 0.6 + e.seed) > 0 ? 1 : -1) : rad < 0 ? Math.PI : 0);
      e.moving = tryMove(e, Math.cos(a) * 70 * dt, Math.sin(a) * 70 * dt);
      if (e.cd <= 0) { if (d < 70) { e.state = "sk"; e.st = 0; e.combo = 0; e.aim = toP; e.hitSet = {}; sfx(api, "spearLunge"); } else if (d < 220) { e.state = "channel"; e.st = 0; e.aim = toP; sfx(api, "chant"); } else e.cd = 0.4; }
    } else if (st === "sk") {
      // three strikes: thrust, slash, thrust (each a short dart forward)
      const k = e.combo, dur = 0.32;
      if (u < 0.08) { e.aim += angDiff(toP, e.aim) * 0.4; tryMove(e, Math.cos(e.aim) * 240 * dt, Math.sin(e.aim) * 240 * dt); }
      if (u > 0.1 && u < 0.22) { const reach = k === 1 ? 22 : 34, w = k === 1 ? 20 : 12; hitAny(e, e.x + Math.cos(e.aim) * reach, e.y + Math.sin(e.aim) * reach * 0.8 - 12, w, k === 2 ? 2 : 1, e.hitSet, "trident"); }
      if (u > dur) { if (k < 2) { e.combo++; e.st = 0; e.hitSet = {}; sfx(api, k === 0 ? "spearSweep" : "spearLunge"); } else { e.state = "hold"; e.st = 0; e.cd = rnd(1.1, 1.7); } }
    } else if (st === "channel") {
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 2);
      if (u > 1.2) { e.state = "blast"; e.st = 0; for (const da of [-0.32, 0, 0.32]) L.fx.push({ kind: "torrent", x: e.x + Math.cos(e.aim) * 10, y: e.y - 20, a: e.aim + da, t: 0, dur: 0.75, R: 230, dmg: 2 }); Combat.shake = Math.min(1, Combat.shake + 0.3); sfx(api, "water"); sfx(api, "plasmaNova"); }
    } else if (st === "blast") { if (u > 0.8) { e.state = "hold"; e.st = 0; e.cd = rnd(1.4, 2.2); } }
  };
  // a torrent out of a tine: a line of churning water and starlight, a core of white, bubbles and stars
  // thrown off its edges; it bursts at its end
  E.FX.torrent = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.05 || r.t > 0.45) return; const dx = q.x - r.x, dy = q.y - 10 - r.y, ca = Math.cos(r.a), sa = Math.sin(r.a), along = dx * ca + dy * sa, across = -dx * sa + dy * ca; if (along > 0 && along < r.R * Math.min(1, r.t / 0.15) && Math.abs(across) < 8 && q._api.hurt(r.dmg || 2, q.x, q.y, "torrent")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const reach = r.R * Math.min(1, r.t / 0.15), fade = Math.min(1, (r.dur - r.t) / 0.3);
      ctx.globalAlpha = fade; VX.beam(ctx, r.x - ox, r.y - oy, r.a, reach, 3.8 * fade, WAT, t, r.a * 9, 1); ctx.globalAlpha = 1;
      if (Math.random() < 0.8) { const s = Math.random() * reach; Combat.addPart({ x: r.x + Math.cos(r.a) * s, y: r.y + Math.sin(r.a) * s, vx: rnd(-20, 20), vy: rnd(-40, -10), g: -30, life: 0.6, col: Math.random() < 0.5 ? "#d0f4ff" : "#c8b8ff", size: 1, kind: "ember", glow: true }); }
      if (r.t > 0.15 && !r.burst) { r.burst = 1; VX.billow(r.x + Math.cos(r.a) * r.R, r.y + Math.sin(r.a) * r.R, 5, "steam", { r: 8, sp: 40, rise: 10, size: 3, grow: 6, life: 0.7, a: 0.6 }); }
    },
    glow(g, r, ox, oy) { const ca = Math.cos(r.a), sa = Math.sin(r.a); for (let s = 30; s < r.R; s += 60) L0.glow(g, r.x - ox + ca * s, r.y - oy + sa * s, 26, "140,220,255", 0.35 * Math.min(1, (r.dur - r.t) / 0.3)); },
  };
  const TW = 96, TH = 100, TFX = 48, TFY = 92;
  const SKN = [[16, 50, 50], [30, 86, 80], [54, 128, 112], [90, 170, 146], [150, 210, 186]].map((c) => pk(c[0], c[1], c[2]));
  const GLD = F.ramp("brass"), COR = [[90, 20, 26], [170, 40, 44], [230, 90, 80]].map((c) => pk(c[0], c[1], c[2])), HAIRC = [[10, 20, 30], [24, 44, 60], [44, 74, 90]].map((c) => pk(c[0], c[1], c[2])), SHELL = F.ramp("bone");
  function paintTriton(e, B, t) {
    const st = e.state, u = e.st || 0, k = e.combo || 0;
    const hip = [TFX, TFY - 34], ch = [TFX + 2, TFY - 52], sh = [TFX + 3, TFY - 55], hd = [TFX + 5, TFY - 63];
    // the tail below him: a chain beating slowly side to side, the flukes spread at its end
    const beat = Math.sin(t * (e.moving ? 7 : 3) + e.seed), pts = [hip];
    for (let i = 1; i <= 6; i++) { const f = i / 6; pts.push([hip[0] - f * 6 + Math.sin(t * (e.moving ? 7 : 3) - f * 2.4 + e.seed) * f * 6, hip[1] + f * 30]); }
    F.limb(B, pts, [6, 5.5, 5, 4.2, 3.4, 2.6, 2], SKN, 2);
    const end = pts[6]; for (const sd of [-1, 1]) for (let j = 0; j < 9; j++) { const a = Math.PI / 2 + sd * (0.9 - j * 0.04) + beat * 0.2; F.put(B, end[0] + Math.cos(a) * j, end[1] + Math.sin(a) * j * 0.6, j > 6 ? SKN[4] : SKN[2]); F.put(B, end[0] + Math.cos(a) * j, end[1] + Math.sin(a) * j * 0.6 + 1, SKN[1]); }
    for (let i = 1; i < 6; i++) F.put(B, pts[i][0] + 2, pts[i][1], SKN[4]);
    // the floating hair (drawn behind the head)
    for (let j = 0; j < 5; j++) for (let s = 0; s < 14; s++) { const f = s / 14; F.put(B, hd[0] - 3 - s * 0.7 + Math.sin(t * 1.4 + j + s * 0.3) * f * 2, hd[1] - 4 + j * 1.2 - s * 0.4 - f * f * 3, s % 4 === 1 ? HAIRC[2] : HAIRC[1]); }
    // the torso, the shell plates
    F.cap(B, hip[0], hip[1], ch[0], ch[1], 5, 6, SKN, 2);
    for (let r = 0; r < 3; r++) F.ell(B, ch[0] + 1, ch[1] + 1 + r * 3.4, 4.6 - r * 0.8, 2.2, SHELL, 3 - (r === 2 ? 1 : 0), { ink: false });
    F.ell(B, sh[0] - 2, sh[1] + 1, 3.8, 2.6, SHELL, 4, { rot: -0.4 });                                 // a shell on the shoulder
    // the trident and the arm that holds it
    const ang = st === "sk" ? (k === 1 ? -0.9 + sm(u / 0.15) * 1.8 : 0) : st === "channel" ? -Math.PI / 2 : st === "blast" ? -0.1 : -1.2;
    const reachX = st === "sk" ? 12 * sm(Math.min(1, u / 0.12)) : st === "blast" ? 8 : 4;
    const hand = st === "channel" ? [sh[0] + 4, sh[1] - 12] : [sh[0] + 8 + reachX, sh[1] + 8];
    { const [ex, ey] = F.ik(sh[0] + 2, sh[1], hand[0], hand[1], 9, 9, -1); F.limb(B, [[sh[0] + 2, sh[1]], [ex, ey], hand], [2.6, 2.2, 1.8], SKN, 2); }
    const ca = Math.cos(ang), sa = Math.sin(ang);
    for (let s = -18; s <= 26; s++) F.put(B, hand[0] + ca * s, hand[1] + sa * s, s % 6 === 0 ? GLD[5] : GLD[3]);
    const tip = [hand[0] + ca * 26, hand[1] + sa * 26];
    for (const off of [-3, 0, 3]) { for (let s = 0; s < 7; s++) F.put(B, tip[0] + ca * s - sa * off, tip[1] + sa * s + ca * off, s > 4 ? GLD[6] : GLD[4]); F.put(B, tip[0] + ca * 7 - sa * off, tip[1] + sa * 7 + ca * off, GLD[6]); }
    for (let s = -3; s <= 3; s++) F.put(B, tip[0] - sa * s, tip[1] + ca * s, GLD[2]);
    e._tip = [tip[0] + ca * 7, tip[1] + sa * 7];
    // the head: fin-ears, a crown of coral, eyes
    F.ell(B, hd[0], hd[1], 5, 5.6, SKN, 2);
    for (let j = 0; j < 5; j++) F.put(B, hd[0] - 3 - j * 0.6, hd[1] - 1 + j * 0.5 - (j > 2 ? 1 : 0), SKN[j % 2 ? 4 : 3]);
    for (let j = 0; j < 5; j++) { const a = -Math.PI / 2 - 0.8 + j * 0.4; for (let s = 0; s < 4 + (j % 2) * 2; s++) F.put(B, hd[0] + Math.cos(a) * (4 + s), hd[1] - 2 + Math.sin(a) * (4 + s), s > 3 ? COR[2] : COR[1]); }
    F.put(B, hd[0] + 2, hd[1] - 1, pk(255, 240, 180)); F.put(B, hd[0] + 3, hd[1] - 1, pk(20, 40, 40));
    // the near arm free (raised in the channel, out for balance in a strike)
    const fh = st === "channel" ? [sh[0] - 6, sh[1] - 10] : [sh[0] - 7, sh[1] + 12 + Math.sin(t * 2) * 1.5];
    { const [ex, ey] = F.ik(sh[0] - 3, sh[1], fh[0], fh[1], 8, 8, 1); F.limb(B, [[sh[0] - 3, sh[1]], [ex, ey], fh], [2.2, 1.8, 1.6], SKN, 3); }
  }
  E.DRAW.triton = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 10, f = e.face || 1, B = e._fb || (e._fb = F.buf(TW, TH));
    F.shadow(ctx, x, y, 10, 3, 0.3);
    F.figure(e, ctx, x, y - z, B, TFX, TFY, f, fl, (B2) => paintTriton(e, B2, t));
    const tp = e._tip || [TFX + 20, TFY - 60], tx = x + (tp[0] - TFX) * f, ty = y - z + (tp[1] - TFY);
    // the channel: the water turning round the trident's tines in a vortex, starlight drawn into it
    if (e.state === "channel") {
      const k = Math.min(1, e.st / 1.2);
      for (let j = 0; j < 22; j++) { const ph = (t * 1.6 + j / 22) % 1, a = j * 0.9 + t * 7, r = 26 * (1 - ph) * (0.5 + k * 0.5); ctx.fillStyle = j % 3 ? WAT[4] : STAR[4]; ctx.fillRect(Math.round(tx + Math.cos(a) * r), Math.round(ty + Math.sin(a) * r * 0.6), ph > 0.7 ? 2 : 1, 1); }
      for (let j = 0; j < 3; j++) for (let s = 0; s < 40 * k; s += 3) { const a = e.aim + (j - 1) * 0.32; ctx.fillStyle = `rgba(200,240,255,${0.35 * (1 - s / 45)})`; ctx.fillRect(Math.round(x + Math.cos(a) * (14 + s * 4)), Math.round(y - 10 + Math.sin(a) * (14 + s * 4)), 2, 1); }
      telegraph(ctx, x, y - z - 80, t);
      if (g) L0.glow(g, tx, ty, 20 + k * 20, "140,220,255", 0.3 + k * 0.4);
    }
    // the strike's smear along the trident's tines
    if (e.state === "sk" && e.st > 0.08 && e.st < 0.24) { const a = f > 0 ? e.aim : e.aim; VX.smear(ctx, x, y - z - 34, 18, 34, a - (e.combo === 1 ? 1.4 : 0.25), a + (e.combo === 1 ? 0.6 : 0.1), WAT, 0.8); }
    if (e.state === "sk" && e.st < 0.08) telegraph(ctx, x, y - z - 80, t);
  };
  E.NET.triton = { ser: (q, o) => { o.am = r2(q.aim); o.cb = q.combo; o.z = r1(q.z); }, app: (e, o) => { e.aim = o.am; e.combo = o.cb; e.z = o.z; } };

  // ================================================================== the oarfish
  // TRUTH. The oarfish is the longest bony fish: a silver ribbon many times a man's length, flattened. It does
  //   not swim like a snake: it holds its body nearly STRAIGHT and drives itself with waves running down the
  //   long crimson fin on its back (amiiform swimming), the body itself only rippling; it turns in long slow
  //   arcs. A crest of long red rays on its head; big flat eyes. In the deep dark it is something else (the
  //   user's reference, assets/glowing_oarfish_example.png): an indigo body you can half see through, rimmed in
  //   cold light, short luminous dashes scattered down its flanks, a great ringed eye, and the crest's fine
  //   rays beaded with glowing orange.
  // CHARACTER. A king that drifts. Then, in the dark, a blade.
  // FIGHT.
  //   SILVER (in the light): EYE VOLLEY (eyes open down its length, head to tail, each firing a bolt of
  //     starlight: keep moving across the line); MAW (up close the head lunges, its mouth splitting four ways).
  //   It DARKENS (every quarter of its life lost, or after a while): the dark runs down it from the head and
  //     its lights wake in sequence. While dark:
  //   THE BLADE (reading a sweep): its body goes rigid, straightens, and folds in on itself into the shape of
  //     a great dark sword (the crest splays into the crossguard, the luminous dashes become a line of glyphs
  //     down the fuller, the cold rim its edge). It draws back and SLASHES round its head in one huge arc. The
  //     arc it will cut is shown on the floor first. It knows the walls: the blade stops short of the reef
  //     (sparks where it would have struck), never through it. Then it lets go and is a fish again (slowly:
  //     hit it then).
  //   LURE VOLLEY: the photophores along its flanks pulse and fire slow homing motes of cold light.
  ST.oarfish = { hp: 460, r: 12, mat: "flesh", kb: 0, noStun: true, aquatic: true, big: 30, barY: 30, colors: ["#d8dce8", "#c8203a", "#8a6ae0"] };
  const OLEN = 124, OSEG = 4.2, BLADE = 236, ST_K = 0.86;
  E.SETUP.oarfish = (e) => { e.va = rnd(0, TAU); e.spd = 30; e.cd = rnd(2, 3); e.hitSet = {}; e.eyes = 0; e.orb = Math.random() < 0.5 ? 1 : -1; e.dark = 0; e.darkT = rnd(14, 18); e.sw = 0; e.ba = 0; e.hpMark = 1; };
  // the spine: not a rope following the head's path (that is a snake) but a long body held straight, bowed
  // into a gentle arc only while it turns (its curvature eased toward the turn rate, and never more than a
  // slight bend over its whole length); it ripples along that line as it swims
  function oSpine(e) {
    let P = e.sp; const n = OLEN; if (!P || P.length !== n) { P = e.sp = []; for (let k = 0; k < n; k++) P.push([0, 0]); }
    let ang = e.va + Math.PI, x = e.x, y = e.y; const kv = e.curv || 0;
    for (let k = 0; k < n; k++) { P[k][0] = x; P[k][1] = y; ang -= kv * OSEG; x += Math.cos(ang) * OSEG; y += Math.sin(ang) * OSEG; }
    return P;
  }
  // can a blade from the head along angle a reach its full length without touching rock?
  const bladeClear = (x, y, a, len) => { for (let s2 = 16; s2 <= len; s2 += 7) if (Level.solidAt(x + Math.cos(a) * s2, y + Math.sin(a) * s2)) return false; return true; };
  const O_ST = { stiff: 0.55, fold: 0.35, draw: 0.45, hold: 0.14, slash: 0.24, after: 0.4, unfold: 0.6 };
  AI.oarfish = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false;
    const dark = e.darkWant ? 1 : 0; e.dark += (dark - e.dark) * Math.min(1, dt * 1.4); e.darkT -= dt;
    // it darkens each time it loses a quarter of its life, or when it has been in the light a while
    const frac = e.hp / e.max; if (frac < e.hpMark - 0.25 && !e.darkWant && st === "drift") { e.hpMark -= 0.25; e.darkWant = 1; e.darkT = rnd(12, 15); sfx(api, "jellyPulse"); }
    if (e.darkT <= 0 && st === "drift") { e.darkWant = e.darkWant ? 0 : 1; e.darkT = e.darkWant ? rnd(12, 15) : rnd(14, 18); sfx(api, e.darkWant ? "jellyPulse" : "water"); }
    e.armor = st === "unfold" ? 1.4 : 1;
    // how hard it is turning bows the body (eased; a slight bend at most)
    const w = angDiff(e.va, e._pva ?? e.va) / Math.max(0.001, dt); e._pva = e.va;
    const kt = Math.max(-0.0022, Math.min(0.0022, w / Math.max(25, e.spd || 0))); e.curv = (e.curv || 0) + (kt - (e.curv || 0)) * Math.min(1, dt * 1.2);
    const Sp = st === "sword" || st === "unfold" || st === "slash" ? e.sp || oSpine(e) : oSpine(e);
    const turnRate = 0.4;
    if (!e.alerted || st === "idle" || st === "drift") {
      e.state = e.alerted ? "drift" : "idle";
      const a = Math.atan2(e.y - P.y, e.x - P.x) + e.orb * 0.55, R = 170; swimTo(e, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R * 0.8, 48, turnRate, dt);
      if (e.alerted && e.cd <= 0) {
        const r = Math.random();
        if (e.darkWant && e.dark > 0.8 && d < 260 && r < 0.62) { const as = this_blade(e, P); if (as) { e.state = "sword"; e.st = 0; e.a0 = as[0]; e.a1 = as[1]; e.aimA = toP; e.hitSet = {}; e.bladeStart = Math.atan2(Sp[OLEN - 1][1] - e.y, Sp[OLEN - 1][0] - e.x); e.ba = e.bladeStart; sfx(api, "stoneWake"); L.fx.push({ kind: "bladearc", x: e.x, y: e.y, x2: as[0], y2: as[1], t: -O_ST.stiff - O_ST.fold, dur: O_ST.stiff + O_ST.fold + O_ST.draw + O_ST.hold + O_ST.slash + 0.25, R: BLADE }); } }
        else if (e.darkWant && e.dark > 0.8) { e.state = "lure"; e.st = 0; e.shot = 0; sfx(api, "jellyPulse"); }
        else if (d < 90 && r < 0.45) { e.state = "maw"; e.st = 0; e.aim = toP; e.hitSet = {}; sfx(api, "mooShriek"); }
        else { e.state = "eyes"; e.st = 0; e.shot = 0; sfx(api, "skullCast"); }
      }
    } else if (st === "eyes") {
      e.spd *= Math.exp(-dt * 2); swimTo(e, e.x + Math.cos(e.va) * 20, e.y + Math.sin(e.va) * 20, 14, 0.3, dt);
      e.eyes = Math.min(1, u / 0.5);
      const n = 12, per = 0.12, k = Math.floor((u - 0.5) / per);
      if (u > 0.5 && k < n && k >= e.shot) { e.shot = k + 1; const p = Sp[Math.min(OLEN - 1, 4 + k * 9)]; if (p) { const a = Math.atan2(P.y - 8 - p[1], P.x - p[0]); L.shots.push({ kind: "starbolt", x: p[0], y: p[1] - 4, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, t: 0, life: 2, r: 6, dmg: 1 }); } sfx(api, "zap"); }
      if (u > 0.5 + n * per + 0.4) { e.eyes = 0; e.state = "drift"; e.st = 0; e.cd = rnd(1.8, 2.6); }
    } else if (st === "lure") {
      // the dark king's lights: they pulse down its flanks and slow motes of cold light drift out after you
      e.spd *= Math.exp(-dt * 2); swimTo(e, e.x + Math.cos(e.va) * 20, e.y + Math.sin(e.va) * 20, 12, 0.3, dt);
      const k = Math.floor((u - 0.6) / 0.22);
      if (u > 0.6 && k < 6 && k >= e.shot) { e.shot = k + 1; const p = Sp[Math.min(OLEN - 1, 10 + k * 18)]; if (p) { const a = Math.atan2(P.y - 8 - p[1], P.x - p[0]) + rnd(-0.5, 0.5); L.shots.push({ kind: "lurelight", x: p[0], y: p[1] - 4, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, t: 0, life: 4, r: 6, dmg: 1, home: 1 }); } sfx(api, "wispPulse"); }
      if (u > 0.6 + 6 * 0.22 + 0.5) { e.state = "drift"; e.st = 0; e.cd = rnd(1.6, 2.4); }
    } else if (st === "maw") {
      if (u < 0.4) { e.va += angDiff(toP, e.va) * Math.min(1, dt * 4); e.aim = e.va; e.spd *= 0.9; swimTo(e, e.x, e.y, 0, 0, dt); }
      else if (u < 0.6) { const nx = e.x + Math.cos(e.aim) * 280 * dt, ny = e.y + Math.sin(e.aim) * 280 * dt; if (swimOK(nx, ny)) { e.x = nx; e.y = ny; } hitAny(e, e.x + Math.cos(e.aim) * 8, e.y + Math.sin(e.aim) * 6 - 4, 14, 2, e.hitSet, "bite"); }
      if (u > 1) { e.state = "drift"; e.st = 0; e.cd = rnd(1.4, 2); }
    } else if (st === "sword") {
      // stiffen (the body straightens out behind the head), fold into the blade, draw it back to the start of
      // the arc, a held beat, then the slash
      const T1 = O_ST.stiff, T2 = T1 + O_ST.fold, T3 = T2 + O_ST.draw, T4 = T3 + O_ST.hold;
      e.spd = 0; e.sw = u < T1 ? 0 : Math.min(1, (u - T1) / O_ST.fold);
      if (u > T2 && u <= T3) { const f = sm((u - T2) / O_ST.draw); e.ba = e.bladeStart + angDiff(e.a0, e.bladeStart) * f; }
      if (u > T4) { e.state = "slash"; e.st = 0; e.prevBa = e.a0; e.ba = e.a0; sfx(api, "slash"); }
    } else if (st === "slash") {
      // the arc, fast, eased; it stops where the rock would be (it was measured as it was drawn back)
      const f = sm(Math.min(1, u / O_ST.slash)), want = e.a0 + angDiff(e.a1, e.a0) * f;
      if (bladeClear(e.x, e.y, want, BLADE)) { e.prevBa = e.ba; e.ba = want; }
      else if (!e.clang) { e.clang = 1; const tx = e.x + Math.cos(e.ba) * BLADE, ty = e.y + Math.sin(e.ba) * BLADE; for (let k = 0; k < 14; k++) Combat.addPart({ x: tx, y: ty - 4, vx: rnd(-90, 90), vy: rnd(-90, 40), life: 0.4, col: k % 2 ? "#bff4ff" : "#ffffff", size: 1, kind: "spark", glow: true }); Combat.shake = Math.min(1, Combat.shake + 0.3); sfx(api, "guardHit"); }
      // a hero between where the blade was and where it is (within its length) is cut
      for (const q of E.alive || []) { const kq = keyOf(q); if (e.hitSet[kq]) continue; const dq = Math.hypot(q.x - e.x, q.y - 6 - e.y); if (dq < 18 || dq > BLADE + 8) continue; const aq = Math.atan2(q.y - 6 - e.y, q.x - e.x), s0 = angDiff(aq, e.prevBa), s1 = angDiff(aq, e.ba); if ((s0 <= 0.12 && s1 >= -0.12) || (s0 >= -0.12 && s1 <= 0.12) || Math.abs(s1) < 0.08) { if (q._api.hurt(2, e.x + Math.cos(e.ba) * dq, e.y + Math.sin(e.ba) * dq, "blade")) e.hitSet[kq] = 1; } }
      if (u > O_ST.slash) { e.prevBa = e.ba; }
      if (u > O_ST.slash + O_ST.after) { e.state = "unfold"; e.st = 0; e.clang = 0; e.uba = e.ba; const sv = e.va; e.va = e.ba + Math.PI; e.curv = 0; oSpine(e); e.va = sv; }
    } else if (st === "unfold") {
      // it lets go: the blade softens back into the fish, lying along where the blade pointed
      e.sw = 1 - sm(u / O_ST.unfold);
      if (u > O_ST.unfold) { e.sw = 0; e.va = e.uba + Math.PI; e._pva = e.va; e.curv = 0; oSpine(e); e.state = "drift"; e.st = 0; e.cd = rnd(1.6, 2.4); }
    }
    e.face = Math.cos(e.va) >= 0 ? 1 : -1;
    // the body is struck wherever it is nearest you (the blade, while it is one)
    let best = null, bd = 1e9; const B2 = e.sw > 0.5 ? bladePts(e) : Sp; for (let i = 0; i < B2.length; i += 3) { const dd = Math.hypot(B2[i][0] - P.x, B2[i][1] - P.y); if (dd < bd) { bd = dd; best = B2[i]; } }
    e.hx = e.x; e.hy = e.y; if (best) { e._hit = best; }
  };
  // where to cut: an arc of up to 150 degrees round the head, centred on you, from the side it can swing
  // from; both ends pulled in until the whole blade is clear of rock (none if less than 50 degrees is left)
  function this_blade(e, P) {
    const aim = Math.atan2(P.y - 6 - e.y, P.x - e.x), side = e.orb, half = 1.3;
    if (!bladeClear(e.x, e.y, aim, Math.min(BLADE, 60))) return null;
    let a0 = aim, a1 = aim;
    for (let s2 = 0.05; s2 <= half; s2 += 0.05) { if (!bladeClear(e.x, e.y, aim - side * s2, BLADE)) break; a0 = aim - side * s2; }
    for (let s2 = 0.05; s2 <= half; s2 += 0.05) { if (!bladeClear(e.x, e.y, aim + side * s2, BLADE)) break; a1 = aim + side * s2; }
    if (Math.abs(angDiff(a1, a0)) < 0.9) return null;
    return [a0, a1];
  }
  // the blade's points from the hilt (the head) to its point, BLADE long
  function bladePts(e) { const n = OLEN, out = []; for (let k = 0; k < n; k++) { const f = k / (n - 1); out.push([e.x + Math.cos(e.ba) * f * BLADE, e.y + Math.sin(e.ba) * f * BLADE]); } return out; }
  E.SHOT_DRAW.starbolt = (ctx, s, x, y, t) => { const a = Math.atan2(s.vy, s.vx); for (let k = 1; k < 7; k++) { ctx.fillStyle = k < 3 ? STAR[4] : STAR[2]; ctx.fillRect(Math.round(x - Math.cos(a) * k * 1.6), Math.round(y - Math.sin(a) * k * 1.6), 1, 1); } ctx.fillStyle = STAR[1]; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 5); ctx.fillStyle = STAR[4]; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); ctx.fillStyle = STAR[5]; ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 1); };
  // a lure light: a slow bead of cold light, a halo breathing round it, a faint trail; it drifts after you
  E.SHOT_TICK.lurelight = (s, L) => { const q = (E.alive || [])[0]; if (!q) return; const a = Math.atan2(q.y - 8 - s.y, q.x - s.x), sp = Math.hypot(s.vx, s.vy); const cur = Math.atan2(s.vy, s.vx), na = cur + Math.max(-0.03, Math.min(0.03, angDiff(a, cur))); const v2 = Math.min(95, sp + 0.6); s.vx = Math.cos(na) * v2; s.vy = Math.sin(na) * v2; };
  E.SHOT_DRAW.lurelight = (ctx, s, x, y, t) => {
    const pulse = 0.5 + 0.5 * Math.sin(t * 9 + s.x * 0.1);
    for (let k = 1; k < 6; k++) { ctx.globalAlpha = 0.5 - k * 0.08; ctx.fillStyle = "#3ad8ff"; ctx.fillRect(Math.round(x - s.vx * 0.012 * k), Math.round(y - s.vy * 0.012 * k), 1, 1); }
    ctx.globalAlpha = 0.35 + pulse * 0.3; ctx.fillStyle = "#1a6aa8"; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + t * 2; ctx.fillRect(Math.round(x + Math.cos(a) * (4 + pulse)), Math.round(y + Math.sin(a) * (4 + pulse)), 1, 1); }
    ctx.globalAlpha = 1; ctx.fillStyle = "#7ae8ff"; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  };
  // the arc of the cut, shown on the floor: a dark fan that fills from the start of the arc as the blade is
  // drawn back, its rim a line of cold light; at the slash a white crescent tears across it, then fades
  E.FX.bladearc = {
    draw(ctx, r, ox, oy, t) {
      const a0 = r.x2, a1 = r.y2, span = angDiff(a1, a0), X = r.x - ox, Y = r.y - oy, slashAt = r.dur - 0.25 - O_ST.slash;
      if (r.t < 0) return;
      const show = Math.min(1, r.t / 0.5), after = r.t > slashAt ? (r.t - slashAt) / (r.dur - slashAt) : 0;
      const n = Math.ceil(Math.abs(span) * r.R / 3);
      for (let k = 0; k <= n; k++) {
        const f = k / n, a = a0 + span * f, ca = Math.cos(a), sa = Math.sin(a);
        if (f > show) break;
        for (let rr = 26; rr < r.R; rr += 6) { if (PAL.bayer(k, rr >> 1) + 0.5 > 0.35 + after * 0.6) continue; ctx.globalAlpha = 0.22 * (1 - after); ctx.fillStyle = "#04121e"; ctx.fillRect(Math.round(X + ca * rr), Math.round(Y + sa * rr), 2, 2); }
        ctx.globalAlpha = (0.5 + 0.4 * Math.sin(t * 10 + k * 0.3)) * (1 - after); ctx.fillStyle = "#5ad8ff"; ctx.fillRect(Math.round(X + ca * r.R), Math.round(Y + sa * r.R), 1, 1);
      }
      ctx.globalAlpha = 1;
      if (after > 0 && after < 0.6) { const lead = a0 + span * Math.min(1, after / 0.25); VX.smear(ctx, X, Y, 30, r.R, a0, lead, ["#04121e", "#0a2a44", "#14506e", "#2a90b8", "#8ae8ff", "#ffffff"], 1); }
    },
    glow(g, r, ox, oy) { const slashAt = r.dur - 0.25 - O_ST.slash; if (r.t > slashAt) L0.glow(g, r.x - ox + Math.cos(r.y2) * r.R * 0.6, r.y - oy + Math.sin(r.y2) * r.R * 0.6, 80, "120,220,255", 0.4 * (1 - (r.t - slashAt) / 0.5)); },
  };
  // widths: the fish (a ribbon, thickest behind the head) and the blade (a grip, a crossguard, then a broad
  // double edge tapering to the point)
  const oW = (s) => (s < 0.02 ? 4 + s * 180 : s < 0.92 ? 7.6 - s * 2.2 : Math.max(1, 5.6 * (1 - (s - 0.92) / 0.08)));
  const bW = (s) => (s < 0.05 ? 2.6 : s < 0.075 ? 12 : s < 0.1 ? 5 : s < 0.82 ? 8.5 - (s - 0.1) * 2.5 : Math.max(0.6, 6.7 * (1 - (s - 0.82) / 0.18)));
  const DARK = { rim: [120, 226, 255], dash: [150, 240, 255], body: [[10, 12, 34], [20, 22, 58], [34, 36, 88], [56, 58, 128]], bead: ["#ff9a3a", "#ffd27a"] };
  E.DRAW.oarfish = (e, ctx, ox, oy, t, g, introY, fl) => {
    const Sp = e.sp || oSpine(e), n = Sp.length, sw = sm(e.sw || 0), dk = e.dark || 0, moving = e.state === "drift" || e.state === "idle";
    const B2 = sw > 0 ? bladePts(e) : null, pts = [];
    // the ripple: small, fast, running down a body held straight (the fin does the swimming)
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1), p = Sp[i], q = Sp[Math.min(n - 1, i + 1)], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1;
      const w = Math.sin(s * 34 - t * (moving ? 7 : 3)) * 1.3 * Math.min(1, s * 6) * (1 - sw);
      let x = p[0] - dy / l * w, y = p[1] + dx / l * w;
      if (B2) { x += (B2[i][0] - x) * sw; y += (B2[i][1] - y) * sw; }
      pts.push([x, y + introY, s]);
    }
    const wAt = (s) => oW(s) * (1 - sw) + bW(s) * sw;
    // the crimson fin along its back, rippling (it is what drives it); in the dark a faint veil with a lit edge
    if (sw < 0.7) for (let i = 1; i < n - 1; i++) {
      const p = pts[i], q = pts[i - 1], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, side = ny < 0 ? 1 : -1, h = (6 + Math.sin(i * 0.9 - t * 9) * 2.5) * (1 - sw);
      for (let k = 0; k < h; k++) {
        if (dk > 0.5) { if (k < h - 1 && (i + k) % 2) continue; ctx.globalAlpha = k >= h - 1 ? 0.9 : 0.25; ctx.fillStyle = k >= h - 1 ? "#7ad8ff" : "#2a3a7a"; }
        else ctx.fillStyle = k > h - 2 ? "#ff6a7a" : (i + k) % 3 ? "#c8203a" : "#8a1028";
        ctx.fillRect(Math.round(p[0] - ox + nx * side * (5 + k)), Math.round(p[1] - oy + ny * side * (5 + k)), 2, 1);
      }
      ctx.globalAlpha = 1;
    }
    // the body: silver in the light; in the dark, indigo you can half see through, a cold rim, luminous
    // dashes scattered down the flanks (in the blade they gather into a line of glyphs down the fuller)
    const ga = ctx.globalAlpha; if (dk > 0.5 && sw < 0.5) ctx.globalAlpha = ga * (0.92 - (dk - 0.5) * 0.3);
    body(e, "_ob", ctx, ox, oy, pts, wAt, (s, v, al, lit) => {
      const av = Math.abs(v);
      let c = lit > 0.75 ? [240, 244, 255] : lit > 0.35 ? [196, 204, 222] : lit > -0.1 ? [144, 152, 176] : [90, 96, 120];
      if (av < 0.2 && s > 0.04) c = mixRGB(c, [60, 66, 96], 0.4);
      if (Math.abs(Math.sin(al * 0.21 + v * 2)) < 0.05 && s > 0.1) c = [150, 110, 255];
      if (((al / 9) | 0) % 2 && Math.abs(v + 0.4) < 0.2) c = mixRGB(c, [60, 70, 110], 0.6);
      if (dk > 0.02) {
        const B = DARK.body, k = lit > 0.6 ? 3 : lit > 0.2 ? 2 : lit > -0.2 ? 1 : 0; let d = B[k];
        if (av > 0.82) d = mixRGB(DARK.rim, B[2], (1 - av) * 2.5);                                            // the cold rim
        const dash = sw > 0.5 ? (av < 0.14 && s > 0.12 && s < 0.8 && (((al / 5) | 0) % 3 === 0)) : (s > 0.06 && H2(Math.round(al / 3), Math.round(v * 3), 91) > 0.9 && av > 0.25 && av < 0.75);
        if (dash) d = DARK.dash;
        if (sw > 0.5 && s > 0.05 && s < 0.1) d = [64, 40, 30];                                                  // the crossguard: dark gristle
        if (sw > 0.5 && s < 0.05) d = ((al | 0) % 3 === 0) ? [140, 40, 50] : [30, 20, 36];                       // the grip, wrapped in the crimson of the crest
        c = mixRGB(c, d, Math.min(1, dk * 1.15));
      }
      return pk(c[0], c[1], c[2]);
    }, fl);
    ctx.globalAlpha = ga;
    // the eyes along its body: closed seams, opening (white-violet) for the volley
    const open = e.eyes || 0;
    if (sw < 0.3 && dk < 0.6) for (let k = 0; k < 12; k++) { const p = pts[Math.min(n - 1, 4 + k * 9)]; if (!p) continue; const lit = open > 0 && (e.shot || 0) > k ? 0.4 : open; ctx.fillStyle = lit > 0.5 ? "#ffffff" : lit > 0.1 ? "#c8b8ff" : "#4a3a6a"; ctx.fillRect(Math.round(p[0] - ox) - 1, Math.round(p[1] - oy), 3, lit > 0.3 ? 2 : 1); if (g && lit > 0.3) L0.glow(g, p[0] - ox, p[1] - oy, 10, "200,180,255", 0.4); }
    // in the dark: the photophores' glow, pulsing down its length (and racing down the blade)
    if (g && dk > 0.3) for (let k = 0; k < 10; k++) { const p = pts[Math.min(n - 1, 8 + k * 12)]; const pu = 0.5 + 0.5 * Math.sin(t * 3 - k * 0.7 + (e.state === "lure" ? t * 6 : 0)); L0.glow(g, p[0] - ox, p[1] - oy, 14 + sw * 6, "90,210,255", (0.12 + pu * 0.2) * dk); }
    // the head: the crest of long rays (crimson in the light; in the dark fine translucent rays beaded with
    // glowing orange), the great eye; the mouth split four ways in the maw. In the blade the crest is the guard.
    const h0 = pts[0], h1 = pts[3], ha = Math.atan2(h0[1] - h1[1], h0[0] - h1[0]), ca = Math.cos(ha), sa = Math.sin(ha), hx = h0[0] - ox, hy = h0[1] - oy;
    for (let k = 0; k < 7; k++) {
      const spread = sw > 0.3 ? (k - 3) * 0.42 * sw + (1 - sw) * (k - 3) * 0.18 : (k - 3) * 0.18;
      const a = sw > 0.3 ? e.ba + Math.PI / 2 * (k < 3 ? -1 : k > 3 ? 1 : 0) + (k - 3) * 0.1 : ha + Math.PI + spread, L2 = sw > 0.3 ? 8 + Math.abs(k - 3) * 2 : 12 + (k % 3) * 5 + dk * 6;
      for (let s2 = 0; s2 < L2; s2++) {
        const w = Math.sin(t * (dk > 0.5 ? 2.5 : 6) + k + s2 * 0.4) * s2 * 0.06 * (1 - sw), X = hx - sa * 3 * (1 - sw) + Math.cos(a + w) * s2, Y = hy + ca * 3 * (1 - sw) - 2 + Math.sin(a + w) * s2 * 0.7 - s2 * 0.4 * (1 - sw);
        if (dk > 0.5) { const bead = s2 > 2 && (s2 + k) % 4 === 0; ctx.globalAlpha = bead ? 1 : 0.4; ctx.fillStyle = bead ? DARK.bead[s2 > L2 - 4 ? 1 : 0] : "#6a5a8a"; if (bead && g) L0.glow(g, X, Y, 4, "255,150,60", 0.35); }
        else ctx.fillStyle = s2 > L2 - 3 ? (Math.random() < 0.3 ? "#ffffff" : "#ff8a9a") : "#c8203a";
        ctx.fillRect(Math.round(X), Math.round(Y), 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    for (const sd of [-1, 1]) { const ex = Math.round(hx - sa * sd * 3) - 1, ey = Math.round(hy + ca * sd * 3) - 1; ctx.fillStyle = dk > 0.5 ? "#b8c8e8" : "#101018"; ctx.fillRect(ex, ey, 3, 3); ctx.fillStyle = dk > 0.5 ? "#0a0a18" : "#e8e0ff"; ctx.fillRect(ex + 1, ey + (dk > 0.5 ? 1 : 0), 1, 1); if (dk > 0.5 && g) L0.glow(g, ex + 1, ey + 1, 6, "200,230,255", 0.4); }
    if (e.state === "maw") { const op = e.st > 0.3 ? Math.min(1, (e.st - 0.3) / 0.15) : e.st / 0.3 * 0.3; for (let k = 0; k < 4; k++) { const a = ha + (k - 1.5) * 0.7 * op; for (let s2 = 0; s2 < 6; s2++) { ctx.fillStyle = s2 > 3 ? "#e0d8c8" : "#5a1020"; ctx.fillRect(Math.round(hx + ca * 3 + Math.cos(a) * s2), Math.round(hy + sa * 3 + Math.sin(a) * s2), 1, 1); } } for (let k = 0; k < 8; k++) { const a = ha + (k - 3.5) * 0.25; const L2 = 4 + Math.sin(t * 20 + k) * 2; for (let s2 = 0; s2 < L2 * op; s2++) { ctx.fillStyle = "#b84a6a"; ctx.fillRect(Math.round(hx + ca * 4 + Math.cos(a) * s2 * 1.4), Math.round(hy + sa * 4 + Math.sin(a) * s2 * 1.4), 1, 1); } } if (e.st < 0.4) telegraph(ctx, hx, hy - 18, t); }
    // the blade's edge catching the light as it cuts: a white glint running from the guard to the point
    if (e.state === "slash" && e.st < O_ST.slash + 0.1) { const f = Math.min(1, e.st / O_ST.slash); for (let s2 = 0; s2 < 16; s2++) { const d2 = BLADE * (0.15 + f * 0.85) - s2 * 3; if (d2 < 20) break; ctx.fillStyle = s2 < 3 ? "#ffffff" : "#bff4ff"; ctx.globalAlpha = 1 - s2 / 16; ctx.fillRect(Math.round(e.x - ox + Math.cos(e.ba) * d2), Math.round(e.y - oy + Math.sin(e.ba) * d2), 2, 1); } ctx.globalAlpha = 1; }
    if ((e.state === "eyes" || e.state === "lure") && e.st < 0.5) telegraph(ctx, hx, hy - 18, t);
    if (e.state === "sword" && e.st < O_ST.stiff + O_ST.fold) telegraph(ctx, hx, hy - 18, t);
    if (g) L0.glow(g, hx, hy, 20, dk > 0.5 ? "120,200,255" : "255,120,140", 0.25);
  };
  E.NET.oarfish = { ser: (q, o) => { o.va = r2(q.va); o.ey = r2(q.eyes); o.sh = q.shot; o.dk = r2(q.dark); o.sw = r2(q.sw); o.ba = r2(q.ba); o.cv = Math.round((q.curv || 0) * 1e5); }, app: (e, o) => { e.va = o.va; e.eyes = o.ey; e.shot = o.sh; e.dark = o.dk; e.sw = o.sw; e.ba = o.ba; e.curv = (o.cv || 0) / 1e5; }, tick: (e) => { if (!(e.sw > 0)) oSpine(e); } };

  // ================================================================== THE NEBULA NAUTILUS
  // TRUTH. A chambered nautilus: a coiled shell growing in a logarithmic spiral (each turn wider by the same
  //   ratio), striped, its inside divided into chambers by curved walls; the animal in its mouth has a hood,
  //   a ring of many fine tentacles without suckers, a pinhole eye. It swims backward, shell first, by jetting
  //   water out of a funnel, in bursts, bobbing between them. This one is a nebula: its stripes are bands of
  //   violet, teal and gold gas with stars inside, and the walls of its chambers glow.
  // FIGHT. Phase I: it JETS in bursts (and rams shell-first); it squirts clouds of nebula INK that hang and
  //   burn; up close its TENTACLES lash; and it pulls into its shell and SPINS like a top, ricocheting off the
  //   walls of the arena (it is dizzy after, and open). Phase II, THE SHELL OPENS (at half): its chambers burn
  //   with light; it spins longer and leaves rings of stars behind it; it fires pearls of light out along a
  //   GOLDEN SPIRAL; its jets are faster.
  ST.nautilus = { hp: 3400, r: 32, mat: "stone", kb: 0, noStun: true, boss: true, big: 50, aquatic: true, name: "THE NEBULA NAUTILUS", colors: ["#c8b8ff", "#ffd870", "#1a1030"] };
  E.SETUP.nautilus = (e) => { e.va = 0; e.spd = 0; e.cd = 2; e.phase = 1; e.hitSet = {}; e.spin = 0; e.z = 16; e.tent = 0; e.wob = 0; e.ink = 0; };
  AI.nautilus = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x), fast = e.phase >= 2 ? 1.3 : 1; e.cd -= dt * fast; e.moving = false; e.z = 16 + Math.sin(t * 1.3) * 4;
    if (e.phase === 1 && e.hp < e.max * 0.5) { e.phase = 2; L.banner = { title: "THE SHELL OPENS", sub: "Its chambers burn with stars", t0: t }; Combat.shake = 1; sfx(api, "broodRoar"); }
    e.spd *= Math.exp(-dt * 1.6);
    const glide = () => { const nx = e.x + Math.cos(e.va) * e.spd * dt, ny = e.y + Math.sin(e.va) * e.spd * dt; if (swimOK(nx, ny)) { e.x = nx; e.y = ny; e.moving = e.spd > 5; return true; } e.spd *= 0.3; return false; };
    e.armor = st === "dizzy" ? 0.6 : st === "spin" ? 2.5 : 1;
    if (!e.alerted) { e.face = 1; return; }
    if (st === "idle" || st === "hover") {
      e.state = "hover"; e.face = Math.cos(toP) >= 0 ? 1 : -1;
      // it keeps its distance with jets: a burst backward (shell first) whenever you come too near
      e.jetT = (e.jetT || 0) - dt; if (e.jetT <= 0) { e.jetT = rnd(1.4, 2.2); const away = d < 120, a = away ? toP + Math.PI + rnd(-0.6, 0.6) : toP + rnd(-1.2, 1.2); e.va = a; e.spd = (away ? 150 : 90) * fast; jet(e, L); sfx(api, "splash"); }
      glide();
      if (e.cd <= 0) { const r = Math.random(); if (d < 80 && r < 0.4) { e.state = "lash"; e.st = 0; e.hitSet = {}; e.aim = toP; sfx(api, "vineLash"); } else if (r < 0.35) { e.state = "windRam"; e.st = 0; e.aim = toP; sfx(api, "inhale"); } else if (r < 0.6) { e.state = "ink"; e.st = 0; sfx(api, "squelch"); } else if (r < 0.85 || e.phase < 2) { e.state = "withdraw"; e.st = 0; sfx(api, "stoneGrind"); } else { e.state = "spiral"; e.st = 0; sfx(api, "chime"); } }
    } else if (st === "windRam") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 3); e.face = Math.cos(e.aim) >= 0 ? 1 : -1; if (u > 0.7) { e.state = "ram"; e.st = 0; e.va = e.aim; e.spd = 280 * fast; e.hitSet = {}; jet(e, L); sfx(api, "whoosh"); } }
    else if (st === "ram") { glide(); hitAny(e, e.x, e.y - 10, 30, 2, e.hitSet, "ram"); if (u > 0.8) { if (e.phase >= 2 && !e.rammed) { e.rammed = 1; e.state = "windRam"; e.st = 0.35; e.aim = toP; } else { e.rammed = 0; e.state = "hover"; e.st = 0; e.cd = rnd(1.4, 2) / fast; } } }
    else if (st === "lash") { e.tent = Math.sin(Math.min(1, u / 0.4) * Math.PI); if (u > 0.15 && u < 0.35) hitAny(e, e.x + Math.cos(e.aim) * 34, e.y + Math.sin(e.aim) * 26 - 8, 26, 2, e.hitSet, "tentacle"); if (u > 0.6) { e.state = "hover"; e.st = 0; e.cd = rnd(1, 1.6) / fast; } }
    else if (st === "ink") { if (u > 0.4 && !e.inked) { e.inked = 1; for (let k = 0; k < (e.phase >= 2 ? 3 : 2); k++) { const a = toP + (k - 0.5) * 0.7; L.fx.push({ kind: "nebink", x: e.x + Math.cos(a) * 50, y: e.y + Math.sin(a) * 40, vx: Math.cos(a) * 60, vy: Math.sin(a) * 45, t: 0, dur: 5.5, R: 46, dmg: 1 }); } } if (u > 0.9) { e.inked = 0; e.state = "hover"; e.st = 0; e.cd = rnd(1.4, 2) / fast; } }
    else if (st === "withdraw") {
      // a shell skidded across a small room: it goes out at a shallow angle (mostly side to side), so it rattles
      // back and forth across the chamber
      e.tent = -Math.min(1, u / 0.5); e.spin += dt * u * 30;
      if (u > 0.6) { const c0 = Math.cos(toP) >= 0 ? 1 : -1, sy = Math.max(-0.42, Math.min(0.42, Math.sin(toP))); e.state = "spin"; e.st = 0; e.va = Math.atan2(sy, c0 * Math.sqrt(1 - sy * sy)); e.spd = (e.phase >= 2 ? 420 : 340); e.bounces = 0; e.hitSet = {}; sfx(api, "whoosh"); }
    }
    else if (st === "spin") {
      // spinning like a top, ricocheting off the walls of the arena
      e.spin += dt * 26; e.spd = e.phase >= 2 ? 420 : 340; e.tent = -1;
      // its edge (its shell is wide): it bounces where its rim meets the wall, a clean reflection every time
      const R0 = 30, nx = e.x + Math.cos(e.va) * e.spd * dt, ny = e.y + Math.sin(e.va) * e.spd * dt, okAt = (x, y) => swimOK(x + Math.sign(Math.cos(e.va)) * R0, y) && swimOK(x, y + Math.sign(Math.sin(e.va)) * R0 * 0.6) && swimOK(x, y);
      if (okAt(nx, ny)) { e.x = nx; e.y = ny; } else { const bx = !okAt(nx, e.y), by = !okAt(e.x, ny); const vx = Math.cos(e.va) * (bx ? -1 : 1), vy = Math.sin(e.va) * (by ? -1 : 1); e.va = Math.atan2(vy, vx); e.bounces++; e.hitSet = {};
        if (e.phase >= 2) for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + e.spin; L.shots.push({ kind: "pearl", x: e.x, y: e.y - 10, cx: e.x, cy: e.y - 10, a0: a, t: 0, life: 1.3, r: 6, dmg: 1, vx: 0, vy: 0 }); }
        Combat.shake = Math.min(1, Combat.shake + 0.35); sfx(api, "stone"); VX.billow(e.x, e.y, 5, "steam", { r: 10, sp: 50, rise: 6, size: 3, grow: 6, life: 0.6, a: 0.6 }); e.hitSet = {}; }
      for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; if (Math.hypot(q.x - e.x, q.y - e.y) < 42 && q._api.hurt(2, e.x, e.y, "spin")) e.hitSet[k] = 1; }
      if (e.phase >= 2 && ((u * 6) | 0) !== e.ringN) { e.ringN = (u * 6) | 0; L.fx.push({ kind: "arcring", x: e.x, y: e.y, t: 0, dur: 0.7, R: 50, dmg: 1, star: 1 }); }
      if (e.bounces >= (e.phase >= 2 ? 10 : 6) || u > 9) { e.state = "dizzy"; e.st = 0; e.spd = 0; sfx(api, "stoneHop"); }
    } else if (st === "dizzy") { e.spin += dt * Math.max(0, 8 - u * 6); e.tent = Math.min(1, u) - 1; if (u > (e.phase >= 2 ? 1.1 : 1.8)) { e.state = "hover"; e.st = 0; e.cd = rnd(1, 1.5); e.tent = 0; } }
    else if (st === "spiral") {
      // pearls of light thrown out along two arms of a golden spiral, turning
      if (((u * 12) | 0) !== e.pN && u > 0.5 && u < 2.6) { e.pN = (u * 12) | 0; for (const arm of (e.phase >= 2 ? [0, TAU / 3, TAU * 2 / 3] : [0, Math.PI])) L.shots.push({ kind: "pearl", x: e.x, y: e.y - 10, cx: e.x, cy: e.y - 10, a0: arm + u * 1.3, t: 0, life: 3.2, r: 6, dmg: 1, vx: 0, vy: 0 }); }
      if (u > 3) { e.state = "hover"; e.st = 0; e.cd = rnd(1.4, 2); }
    }
    if (e.state !== "spin" && e.state !== "withdraw" && e.state !== "dizzy") e.tent += (0 - e.tent) * Math.min(1, dt * 4);
  };
  // a jet: water and nebula blown out of its funnel the way it is not going
  function jet(e, L) { const a = e.va + Math.PI; VX.billow(e.x + Math.cos(a) * 30, e.y + Math.sin(a) * 22, 6, e.phase >= 2 ? "hex" : "steam", { r: 6, sp: 70, rise: 4, size: 3, grow: 7, life: 0.8, a: 0.55 }); for (let k = 0; k < 8; k++) Combat.addPart({ x: e.x + Math.cos(a) * 30, y: e.y + Math.sin(a) * 22, vx: Math.cos(a + rnd(-0.4, 0.4)) * rnd(40, 110), vy: Math.sin(a + rnd(-0.4, 0.4)) * rnd(30, 80), drag: 2, g: -20, life: 0.8, col: "#cff6ff", size: 1, kind: "ember" }); }
  // a pearl on a golden spiral: r = a * e^(b*theta), b for the golden ratio
  E.SHOT_TICK.pearl = (s, L, dt) => { const th = s.t * 3.2, r = 12 * Math.exp(0.306 * th), a = s.a0 + th; const nx = s.cx + Math.cos(a) * r, ny = s.cy + Math.sin(a) * r * 0.8; s.vx = (nx - s.x) / Math.max(dt, 1e-3); s.vy = (ny - s.y) / Math.max(dt, 1e-3); s.x = nx - s.vx * dt; s.y = ny - s.vy * dt; return r > 340; };
  E.SHOT_DRAW.pearl = (ctx, s, x, y, t) => { const X = Math.round(x), Y = Math.round(y); ctx.fillStyle = "#3a2a10"; ctx.fillRect(X - 3, Y - 2, 7, 5); ctx.fillRect(X - 2, Y - 3, 5, 7); ctx.fillStyle = "#f0e0c0"; ctx.fillRect(X - 2, Y - 2, 5, 4); ctx.fillStyle = "#ffffff"; ctx.fillRect(X - 2, Y - 2, 2, 2); ctx.fillStyle = "#c8a878"; ctx.fillRect(X + 1, Y + 1, 2, 1); if (Math.sin(t * 20 + s.a0) > 0.5) { ctx.fillStyle = "#ffd870"; ctx.fillRect(X - 5, Y, 1, 1); ctx.fillRect(X + 5, Y, 1, 1); } };
  // ink of the nebula: a cloud that drifts and slows, burning whoever is in it; shaded puffs of violet and
  // teal gas with stars inside, thinning as it goes
  E.FX.nebink = {
    pos(r) { const k = 1 - Math.exp(-r.t * 1.2); return [r.x + r.vx * k / 1.2, r.y + r.vy * k / 1.2]; },
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (r.t < 0.4 || r.t > r.dur - 0.8 || t - (r.hitT[key] ?? -9) < 0.9) return; const [x, y] = E.FX.nebink.pos(r); if (Math.hypot(q.x - x, (q.y - y) / 0.7) < r.R * 0.8 && q._api.hurt(r.dmg || 1, x, y, "ink")) r.hitT[key] = t; },
    draw(ctx, r, ox, oy, t) {
      const [x, y] = E.FX.nebink.pos(r), grow = Math.min(1, r.t / 0.5), fade = Math.min(1, (r.dur - r.t) / 1.2);
      for (let k = 0; k < 9; k++) { const a = k * 0.7 + r.t * 0.3, rr = r.R * 0.55 * grow * ((k * 0.37) % 1); VX.puff(ctx, x + Math.cos(a) * rr - ox, y + Math.sin(a) * rr * 0.7 - oy - 6, (8 + (k % 3) * 4) * grow, k % 3 ? "hex" : "smoke", 0.7 * fade, k); }
      for (let k = 0; k < 10; k++) { if (H2(k, (t * 6) | 0, 3) < 0.5) continue; const a = k * 2.4, rr = r.R * 0.6 * ((k * 0.53) % 1); ctx.fillStyle = k % 2 ? "#ffffff" : "#9ee8ff"; ctx.fillRect(Math.round(x + Math.cos(a) * rr - ox), Math.round(y + Math.sin(a) * rr * 0.7 - oy - 6), 1, 1); }
    },
    glow(g, r, ox, oy) { const [x, y] = E.FX.nebink.pos(r); L0.glow(g, x - ox, y - oy, r.R, "150,110,255", 0.2 * Math.min(1, (r.dur - r.t) / 1.2)); },
  };
  // ---- drawn: the shell a logarithmic spiral of nebula bands (its chambers' walls glowing), seen from the
  // side and above; the hood, the eye and the ring of tentacles at its mouth
  const NS = 170, NC = 85;
  E.DRAW.nautilus = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 16, f = e.face || 1, p2 = e.phase >= 2, spinA = e.spin || 0;
    let B = e._nb; if (!B) { const [cv, cx] = K.canvas(NS, NS), img = cx.createImageData(NS, NS); B = e._nb = { cv, cx, img, d: new Uint32Array(img.data.buffer) }; }
    B.d.fill(0);
    const R0 = 52, b = 0.306, drift = Math.floor(t * 2);
    for (let Y = 0; Y < NS; Y++) for (let X = 0; X < NS; X++) {
      const dx = (X - NC) * f, dy = Y - NC, r = Math.hypot(dx, dy); if (r > R0 + 1) continue;
      // the outline is the spiral itself: widest at the mouth (forward and down), narrowing as it coils back
      // round over the top (the nautilus's comma); inside it, the whorls
      const th0 = Math.atan2(dy, dx) - spinA, phi = (((0.5 - th0) % TAU) + TAU) % TAU, edge = R0 * Math.exp(-b * phi * 0.62);
      if (r > edge) continue;
      const k = Math.log(Math.max(1, r) / R0) / b;   // k: angle back along the spiral to here
      const turn = (th0 - k) / TAU, band = ((turn % 1) + 1) % 1, whorl = Math.floor(turn);
      const lit = (-dx * 0.5 - dy * 0.7) / R0 + Math.sqrt(Math.max(0, 1 - (r / R0) ** 2)) * 0.5;
      // nebula bands: each stripe a gas of its own colour, stars inside
      const neb = K.fbm(X / 14 + whorl * 3, Y / 14, 2), hue = (band * 3 + whorl) % 3;
      let c = hue < 1 ? [120, 46, 170] : hue < 2 ? [46, 70, 180] : [210, 80, 160];   // the concept's galaxy: violet, deep blue, rose
      c = mixRGB([12, 10, 26], c, 0.35 + neb * 0.6);
      if (H2(X + drift, Y, 41) > 0.975) c = [255, 255, 255];
      // the walls of its chambers: curved lines across the whorl, glowing (bright in the second phase)
      const sept = Math.abs(Math.sin((th0 * 6 + k * 3))) < 0.06 && r < R0 * 0.85; if (sept) c = p2 ? [255, 230, 160] : [200, 180, 255];
      // the spiral's suture line (where one whorl lies on the next), dark
      if (band < 0.04 || band > 0.96) c = [8, 6, 16];
      c = mixRGB(c, [255, 255, 255], Math.max(0, lit - 0.6) * 0.6);
      if (r > edge - 1.5) c = [20, 14, 34];
      B.d[Y * NS + X] = fl ? 0xffffffff : pk(c[0], c[1], c[2]);
    }
    B.cx.putImageData(B.img, 0, 0);
    // the shadow; the tentacles behind (on the far side of its mouth), the shell, the hood and eye
    F.shadow(ctx, x, y, 34, 8, 0.35);
    const mx = x + f * 36, my = y - z + 18, tent = e.tent || 0;
    const tentacles = (front) => { if (tent <= -0.95) return; const n = 22, reach = 34 + Math.max(0, tent) * 30, a0 = f > 0 ? 0 : Math.PI, aimA = e.state === "lash" ? (e.aim || a0) : a0; for (let k = 0; k < n; k++) { if ((k % 2 === 0) !== front) continue; const spread = (k / (n - 1) - 0.5) * 2.2, L2 = reach * (0.6 + 0.4 * Math.sin(k * 1.7)) * (1 + Math.min(0, tent)); let px = mx, py = my, la = 0; for (let s2 = 0; s2 < L2; s2++) { const a = aimA + spread * (1 - s2 / L2 * 0.3) + Math.sin(t * 3 + k + s2 * 0.25) * 0.22; la = a; px += Math.cos(a); py += Math.sin(a) * 0.7 + 0.18; const w = s2 < L2 * 0.4 ? 2 : 1; ctx.fillStyle = fl ? "#fff" : (k + s2) % 5 ? "#b8aac8" : "#6a5a80"; ctx.fillRect(Math.round(px), Math.round(py), w, w); if (s2 % 5 === 2 && s2 < L2 - 4) { ctx.fillStyle = "#e8f0ff"; ctx.fillRect(Math.round(px - Math.sin(a) * 2), Math.round(py + Math.cos(a) * 2), 1, 1); } } ctx.fillStyle = "#e8e0f0"; ctx.fillRect(Math.round(px + Math.cos(la) * 2), Math.round(py + Math.sin(la) * 2), 1, 2); ctx.fillRect(Math.round(px + Math.cos(la) * 3 - Math.sin(la) * 2), Math.round(py + 1), 1, 1); ctx.fillStyle = "#ff3a5a"; ctx.fillRect(Math.round(px), Math.round(py), 1, 1); } };
    tentacles(false);
    ctx.drawImage(B.cv, Math.round(x - NC), Math.round(y - z - NC));
    if (tent > -0.95) {
      const hx = mx - f * 4, hy = my - 10, put2 = (px, py, c) => { ctx.fillStyle = fl ? "#fff" : c; ctx.fillRect(Math.round(hx + px * f), Math.round(hy + py), 1, 1); };
      for (let py = -12; py <= 10; py++) for (let px = -10; px <= 12; px++) { const inBeak = px > -8 + Math.abs(py) * 0.2 && px < 12 - Math.abs(py) * 0.9 && Math.abs(py) < 11 - Math.max(0, px - 4) * 0.8; if (!inBeak) continue; const plate = Math.floor((px + 10) / 5 + (py + 12) / 7) % 2, lit = (-px - py) / 22; put2(px, py, lit > 0.25 ? "#d8d4e0" : plate ? "#9a96a8" : "#6a6678"); }
      for (let px = 2; px <= 11; px++) { const o = Math.max(0, 4 - Math.abs(px - 6)) * (0.6 + Math.max(0, tent) * 0.4); for (let py = 3; py <= 3 + o; py++) put2(px, py, py === 3 || py === Math.floor(3 + o) ? "#f0e8e0" : "#2a0612"); }
      for (let py = -7; py <= -1; py++) for (let px = 1; px <= 7; px++) { const r = Math.hypot(px - 4, py + 4); if (r > 3.4) continue; put2(px, py, r < 1.2 ? "#14040a" : r < 2.4 ? "#ff3a6a" : "#8a1a3a"); }
      put2(3, -5, "#ffffff");
      if (g) L0.glow(g, hx + 4 * f, hy - 4, 16, "255,60,110", 0.6);
    }
    tentacles(true);
    if (g) { L0.glow(g, x, y - z, 60, p2 ? "255,210,140" : "150,120,255", p2 ? 0.45 : 0.25); }
    if (e.state === "windRam" || e.state === "withdraw" || e.state === "spiral") telegraph(ctx, x, y - z - 52, t);
    if (e.state === "windRam") for (let s = 40; s < 200 * Math.min(1, e.st / 0.7); s += 6) { ctx.fillStyle = `rgba(200,220,255,${0.5 * (1 - s / 210)})`; ctx.fillRect(Math.round(x + Math.cos(e.aim) * s), Math.round(y + Math.sin(e.aim) * s * 0.8), 3, 1); }
    if (e.state === "spin") for (let k = 0; k < 6; k++) { const a = e.spin + k * 1.05; ctx.fillStyle = p2 ? "#ffd870" : "#c8b8ff"; ctx.fillRect(Math.round(x + Math.cos(a) * 44), Math.round(y - z + Math.sin(a) * 30), 2, 1); }
    if (e.state === "dizzy") for (let k = 0; k < 4; k++) { const a = t * 5 + k * 1.57; ctx.fillStyle = "#fff4d8"; ctx.fillRect(Math.round(x + Math.cos(a) * 16), Math.round(y - z - 46 + Math.sin(a) * 4), 2, 2); }
  };
  E.NET.nautilus = { ser: (q, o) => { o.sp = r2(q.spin); o.tn = r2(q.tent); o.ph = q.phase; o.am = r2(q.aim); o.z = r1(q.z); }, app: (e, o) => { e.spin = o.sp; e.tent = o.tn; e.phase = o.ph; e.aim = o.am; e.z = o.z; } };
})();
