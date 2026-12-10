// MĀUI, the trickster demigod, redrawn (2026-12-10) to docs/ART_BIBLE.md. Replaces Gods.drawMaui (js/godrigs.js)
// for the fight, the mirages and the cutscenes, and his effects: the hook on its line, the noose, the island, the
// hawk's landing. The old one was a stiff figure that stood while a white flash and dotted rings happened round it.
//
//   TRUTH. The demigod of the stories: a big man, heavier in the shoulders than any warrior, quick as a bird.
//     Dark brown skin covered in kākau (bands of shark's teeth round the arms and calves, a whole sleeve down the
//     hook arm, a band across the chest) that burns teal when he works his tricks. A mane of black hair, a knot of
//     it on the crown and the rest loose and streaming. A malo of red kapa with a yellow border; a short cape of
//     red and yellow feathers off his shoulders; the niho palaoa on a cord. Manaiakalani, the hook that fished up
//     the islands: a great J of carved bone, a shank as long as his leg, lashed with sennit where the line ties.
//   LIGHT. The room's, warm from the top-left; his own teal from the kākau and the hook's carving when he glows.
//   CHARACTER. Never still, always grinning. He shifts his weight, flips the hook, leans in; he is already moving
//     before you are.
//
//   BUILD. A rig in three-quarter view: the far leg and arm behind, the near ones in front; hips that bob in a
//     ready stance; a torso that twists and leans; a head with a grin. Each state has a pose the springs ease to:
//     the wind-up coils back, the throw snaps forward in two frames and the follow-through carries past.
(function () {
  const E = window.Enemies, TAU = Math.PI * 2, L0 = E.lib, H2 = K.hash2, RG = E.RIG, VX = window.VFX;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, eo = (v) => 1 - Math.pow(1 - clamp(v, 0, 1), 3);
  const BL = (x, y) => PAL.bayer(x | 0, y | 0);
  const R = (Ramp, l, x, y, sp) => Ramp[clamp(Math.round(l * (Ramp.length - 1) + BL(x, y) * (sp === undefined ? 0.8 : sp)), 0, Ramp.length - 1)];
  const SK = [[26, 14, 10], [48, 28, 18], [74, 46, 30], [102, 66, 42], [132, 90, 60], [162, 118, 84]];
  const HAIR = [[6, 4, 4], [16, 11, 10], [30, 22, 20], [48, 38, 36]];
  const BONE = [[60, 52, 42], [104, 94, 78], [152, 140, 116], [200, 190, 164], [232, 224, 202], [250, 246, 232]];
  const KAPA = [[58, 8, 6], [104, 18, 12], [152, 32, 20], [196, 54, 30]], YEL = [[150, 104, 20], [210, 160, 40], [246, 210, 90]];
  const CAPE = [[76, 8, 8], [128, 20, 14], [178, 40, 22], [214, 70, 34]];
  const SEN = [[70, 50, 28], [118, 88, 52], [164, 130, 84]];
  const INK = [16, 12, 14], TEALR = [[30, 120, 130], [80, 214, 230], [170, 248, 255]];

  // ---- poses (local: x toward his facing, y up; hand targets for the hook hand (hh) and the free hand (fh); the
  // hook's angle ha: 0 = shank pointing straight up from the hand, + toward his front)
  const BASE = { hh: [14, 24], ha: 0.12, fh: [-6, 26], lean: 0, crouch: 0.15, twist: 0, grin: 0.5, flare: 0, up: 0 };
  function target(e, t, o) {
    const st = (o && o.pose) || e.state || "", u = (o && o.k !== undefined && o.pose) ? o.k : e.st || 0, P = Object.assign({}, BASE), mv = o && o.moving;
    P.crouch = 0.15 + Math.abs(Math.sin(t * 3.4)) * 0.08;
    if (mv) { P.lean = 3; P.fh = [-2 + Math.sin(t * 9) * 5, 26]; }
    if (st === "hookW" || st === "windHook" || st === "mirageW") { const k = eo(u / 0.5); P.hh = [4 - 12 * k, 30 + 20 * k]; P.ha = -0.35 - 2.2 * k; P.fh = [14, 38]; P.lean = -5 * k; P.crouch = 0.35 * k; P.twist = -1 * k; P.grin = 1; P.flare = 0.3 * k; }
    else if (st === "hook" || st === "throw") { const k = eo(u / 0.08); P.hh = [6 + 16 * k, 46 - 10 * k]; P.ha = 1.3; P.fh = [-10, 30]; P.lean = 7 * k; P.crouch = 0.3; P.twist = k; P.grin = 1; P.flare = 0.6; P.thrown = 1; }
    else if (st === "snareW" || st === "sunW" || st === "grow" || st === "chant") { const k = eo(u / 0.4); P.hh = [8, 30 + 30 * k]; P.ha = -0.1 * k; P.fh = [-12, 30 + 26 * k]; P.up = k; P.crouch = 0.1; P.grin = 0.2; P.flare = 0.6; }
    else if (st === "snare" || st === "sun") { P.hh = [16, 44]; P.ha = 0.9; P.fh = [-14, 48]; P.lean = 4; P.grin = 1; P.flare = 0.5; P.up = 0.5; }
    else if (st === "fishW") { const k = eo(u / 0.6); P.hh = [4, 34 + 30 * k]; P.ha = -0.2 + 0.1 * k; P.fh = [6, 34 + 28 * k]; P.lean = -3 * k; P.up = k; P.grin = 1; P.flare = 0.4; }
    else if (st === "fish") { const k = eo(u / 0.12); P.hh = [12, 64 - 40 * k]; P.ha = -0.1 + 1.4 * k; P.fh = [10, 60 - 34 * k]; P.lean = 8 * k; P.crouch = 0.6 * k; P.grin = 1; P.flare = 1; }
    else if (st === "spinW") { const a = t * 14; P.hh = [Math.cos(a) * 5, 64 + Math.sin(a) * 1.5]; P.ha = a * 1.0; P.fh = [-12, 34]; P.up = 0.6; P.grin = 1; P.flare = 0.6; P.spinA = a; }
    else if (st === "spin") { const a = t * 22; P.hh = [Math.cos(a) * 14, 34]; P.ha = Math.PI / 2 * (Math.cos(a) >= 0 ? 1 : -1); P.fh = [-Math.cos(a) * 10, 30]; P.crouch = 0.4; P.lean = 5; P.grin = 1; P.flare = 1; P.spinA = a; }
    return P;
  }
  function pose(h, e, t, dt, o) {
    const P = target(e, t, o), W = h._mp || (h._mp = JSON.parse(JSON.stringify(BASE))), st = (o && o.pose) || e.state || "";
    const fast = /^(hook|throw|fish|spin|snare)$/.test(st), k = 1 - Math.exp(-dt * (fast ? 36 : 12)), kr = 1 - Math.exp(-dt * 4);
    for (const n of ["lean", "crouch", "twist", "grin", "up"]) W[n] += (P[n] - W[n]) * k;
    W.flare += (P.flare - W.flare) * (P.flare > W.flare ? k : kr);
    const kk = st === "spin" || st === "spinW" ? 1 : k;
    for (const n of ["hh", "fh"]) { W[n][0] += (P[n][0] - W[n][0]) * kk; W[n][1] += (P[n][1] - W[n][1]) * kk; }
    W.ha += Math.atan2(Math.sin(P.ha - W.ha), Math.cos(P.ha - W.ha)) * kk; W.thrown = P.thrown || 0;
    return W;
  }

  // ---- the hook, drawn into a buffer at a grip point along a direction (d: the shank's way, from the grip to the
  // bend), its J turning back toward the front
  function hookInto(B, grip, d, s, side, glow, t) {
    const nx = -d[1] * side, ny = d[0] * side, L = 30 * s, bone = (x, y, l) => R(BONE, l, x, y, 0.6);
    const a = [grip[0] - d[0] * 7 * s, grip[1] - d[1] * 7 * s], b = [grip[0] + d[0] * L, grip[1] + d[1] * L];
    // the shank, thick, with carved notches along it (they glow teal when he works)
    RG.segT(B, a, b, 2.4 * s, 3 * s, (x, y, u, al, q, l) => { const notch = Math.abs(((al / s) % 4.5) - 2.2) < 0.5 && Math.abs(u) < 0.5 && al > 9 * s; return notch ? (glow > 0.25 ? TEALR[glow > 0.7 ? 2 : 1] : BONE[1]) : bone(x, y, l + 0.15); });
    // the sennit lashing at its head, where the line ties
    for (let k = 0; k < 5; k++) { const p = [a[0] + d[0] * k * 1.1 * s, a[1] + d[1] * k * 1.1 * s]; for (let q = -2.6; q <= 2.6; q += 0.5) B.put(p[0] + nx * q * s, p[1] + ny * q * s, SEN[(k + (q > 0 ? 1 : 0)) % 2 ? 2 : 1]); }
    // the bend: a half-circle of bone turning back, tapering to the point, the barb on its inside
    const Rr = 8 * s, c = [b[0] + nx * Rr, b[1] + ny * Rr], a0 = Math.atan2(b[1] - c[1], b[0] - c[0]); let prev = b;
    for (let k = 1; k <= 14; k++) { const v = k / 14, ang = a0 + v * Math.PI * 1.05 * side, p = [c[0] + Math.cos(ang) * Rr, c[1] + Math.sin(ang) * Rr], w = (3 - v * 1.6) * s; RG.segT(B, prev, p, w, w - 0.1, (x, y, u, al, q, l) => bone(x, y, l + 0.1)); prev = p; }
    const back = [-d[0], -d[1]], tip = [prev[0] + back[0] * 6 * s, prev[1] + back[1] * 6 * s];
    RG.segT(B, prev, tip, 1.5 * s, 0.4, (x, y, u, al, q, l) => bone(x, y, l + 0.2));
    const barb = [tip[0] - back[0] * 2 * s - nx * 3 * s, tip[1] - back[1] * 2 * s - ny * 3 * s]; RS.line(B, tip, barb, BONE[4]);
    return { a, b, tip };
  }
  // the line: a two-tone braided cord sagging between two points (world/screen space, drawn straight to ctx)
  function rope(ctx, x0, y0, x1, y1, sag, t) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) { const v = i / n, x = x0 + (x1 - x0) * v, y = y0 + (y1 - y0) * v + Math.sin(v * Math.PI) * sag + Math.sin(v * 20 - t * 30) * 0.6 * (1 - Math.abs(v - 0.5) * 2);
      ctx.fillStyle = "#1a120a"; ctx.fillRect(Math.round(x), Math.round(y) + 1, 1, 1); ctx.fillStyle = (i >> 1) & 1 ? "#a8844c" : "#d8b878"; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
  }
  // the hook alone (in flight / on its line): a small buffer, turned to its direction
  const HK = {};
  function hookAt(ctx, x, y, ang, s, glow, t, key) {
    const B = RS.buf(HK, key || "_h", 80, 80); B.clear(); B.fl = false; const d = [Math.cos(ang), Math.sin(ang)];
    hookInto(B, [40 - d[0] * 10 * s, 40 - d[1] * 10 * s], d, s, d[0] >= 0 ? 1 : -1, glow, t); RG.outline(B); B.draw(ctx, x, y);
  }
  E.MAUI_HOOK = hookAt; E.MAUI_ROPE = rope;

  // ---- the figure
  const HOLD = {};
  Gods.drawMaui = function (ctx, x, y, t, o) {
    o = o || {}; const e = o.e || HOLD, f = o.face || 1, s = (o.scale || 1) * 1.2, al = o.alpha ?? 1, glow = o.glow || 0, spin = o.spin || 0;
    const dt = clamp(t - (e._mt === undefined ? t : e._mt), 0, 0.05) || 1 / 60; e._mt = t;
    const st = o.state || o.pose || "", mv = o.pose === "walk" || o.moving, gp = o.gp || 0;
    const W = pose(e, e, t, dt, { pose: st, k: o.k !== undefined && !o.state ? o.k : undefined, moving: mv });
    const S = Math.ceil(150 * s), Hh = Math.ceil(130 * s), B = RS.buf(e, "_mb" + Math.round(s * 20), S, Hh); B.clear(); B.fl = !!o.fl;
    const C = B.C, base = Hh - 8, X = (lx) => C + lx * f * s, Y = (ly) => base - ly * s, P = (lx, ly) => [X(lx), Y(ly)];
    const crouch = W.crouch, hipY = 25 - crouch * 5, lean = W.lean, shY = 45 - crouch * 5 + Math.sin(t * 2.2) * 0.4, tw = W.twist;
    const hipX = lean * 0.25, shX = lean;
    const tat = (k) => glow > 0.25 ? TEALR[clamp(Math.round(glow * 2 + k), 0, 2)] : INK;
    // kākau on a limb: rows of shark's teeth (triangles) round it at given fractions
    const skinLimb = (a, b, w0, w1, lit, bands, sleeve) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      RG.segT(B, a, b, w0 * s, w1 * s, (px, py, u, al, q, l) => {
        const v = al / L; let c = R(SK, l + lit, px, py, 0.7);
        if (bands) for (const b0 of sleeve ? [0.18, 0.36, 0.54, 0.72, 0.88] : bands) { const dv = (v - b0) * L / s; if (dv > -1.6 && dv < 1.6) { const tooth = ((u + 1) * 3.2 + 10) % 1.6; if (dv < 0.6 - tooth * 1.0 || Math.abs(dv) < 0.5) c = tat(0); } }
        return c;
      });
    };
    // ---- the cape behind: red feathers banded in yellow, its hem on springs trailing his motion
    const vx = e._vx || 0, hem = e._mh || (e._mh = Array.from({ length: 7 }, () => ({ x: 0, v: 0 })));
    hem.forEach((h, i) => { const tx = -vx * 0.05 * f - 3 - W.flare * 6 - (spin > 0 ? 8 : 0) + Math.sin(t * 2 + i) * 1.2; h.v += ((tx - h.x) * 60 - h.v * 6) * dt; h.x += h.v * dt; });
    const cp = [P(shX - 9, shY + 2), P(shX + 5, shY + 3)]; for (let i = 0; i < 7; i++) cp.push(P(shX + 3 - i * 2.6 + hem[i].x, shY - 18 + (i % 2) * 1.5 - i * 0.3 + Math.abs(hem[i].x) * 0.2));
    RS.poly(B, cp, (px, py) => { const v = (Y(shY) - py) / s; if (v > 14.5 || Math.abs(v - 8) < 0.6) return R(YEL, 0.65, px, py); return R(CAPE, 0.45 + Math.sin(px * 0.9 + py * 0.3) * 0.12 - v * 0.012, px, py, 0.6); });
    // ---- legs: a ready stance, the far leg behind; bands of kākau round the calves
    const legs = [false, true].map((near) => {
      const ph = gp + (near ? 0 : 0.5), [sx, lift] = RS.stepFoot(ph, 6, 4), hip = P(hipX + (near ? 3.5 : -3.5), hipY), foot = P((near ? 5 : -5) + (mv ? sx : 0), mv ? lift : 0);
      const knee = RG.ik(hip, foot, 13.5 * s, 13.5 * s, P((near ? 9 : -1) + 4, hipY * 0.55)); return { near, hip, knee, foot };
    });
    const legDraw = (L) => { const lit = L.near ? 0.06 : -0.16; skinLimb(L.hip, L.knee, 4.6, 3.8, lit, null); skinLimb(L.knee, L.foot, 3.6, 2.6, lit, [0.25, 0.5]); for (let xx = -2; xx <= 4; xx += 0.5) for (let yy = -1.4; yy <= 0.8; yy += 0.5) B.put(L.foot[0] + xx * f * s, L.foot[1] + yy * s, R(SK, 0.5 + lit - yy * 0.1, L.foot[0] + xx, L.foot[1] + yy)); };
    legDraw(legs[0]);
    // ---- the far arm (behind the body)
    const shF = P(shX - 9 + tw, shY - 1), shN = P(shX + 9 + tw * 0.5, shY - 1);
    const fh = P(W.fh[0] + shX * 0.5, W.fh[1]), elF = RG.ik(shF, fh, 10.5 * s, 10.5 * s, [shF[0] - f * 4 * s, shF[1] + 10 * s]);
    skinLimb(shF, elF, 3.8, 3.2, -0.18, [0.4]); skinLimb(elF, fh, 3.1, 2.4, -0.18, [0.5]); RS.disc(B, fh, 2.6 * s, 2.3 * s, SK, -0.1, true);
    legDraw(legs[1]);
    // ---- the malo: red kapa, a yellow border, the front flap swinging
    const sw = e._ms || (e._ms = { x: 0, v: 0 }); sw.v += ((-vx * 0.02 * f - sw.x) * 50 - sw.v * 5) * dt; sw.x += sw.v * dt;
    RS.poly(B, [P(hipX - 6.5, hipY + 4), P(hipX + 6.5, hipY + 4), P(hipX + 6, hipY - 1), P(hipX - 6, hipY - 1)], (px, py) => (((py - Y(hipY + 4)) / s) < 1.2 ? R(YEL, 0.6, px, py) : R(KAPA, 0.55 - (px - X(hipX)) * f * 0.02, px, py)));
    RS.poly(B, [P(hipX + 0.5, hipY), P(hipX + 6, hipY), P(hipX + 5.5 + sw.x, hipY - 11), P(hipX + 1 + sw.x, hipY - 12)], (px, py) => { const v = (Y(hipY) - py) / s; return v > 10 ? R(YEL, 0.55, px, py) : ((Math.round(v) % 4 === 0) ? KAPA[1] : R(KAPA, 0.6 - v * 0.02, px, py)); });
    // ---- the torso: a broad V, the chest deep, the belly hard; the band of kākau across the chest
    const tx0 = X(shX), ty0 = Y(shY);
    RS.poly(B, [P(hipX - 6, hipY + 3), P(hipX + 6, hipY + 3), P(shX + 9.5 + tw * 0.5, shY - 4), P(shX + 10.5 + tw * 0.5, shY + 1), P(shX + 4, shY + 3), P(shX - 4, shY + 3), P(shX - 10.5 + tw, shY + 1), P(shX - 9.5 + tw, shY - 4)], (px, py) => {
      const lx = (px - tx0) / s * f, ly = (ty0 - py) / s; let l = 0.55 - (px - tx0) / s * 0.022 - ly * 0.004;
      if (ly > 5 && ly < 8.5 && Math.abs(lx) < 9) l += 0.06;                          // the pecs' fullness
      if (Math.abs(ly - 9 - Math.abs(lx) * 0.1) < 0.6 && Math.abs(lx) < 8.5) l -= 0.3;   // under them
      if (Math.abs(lx - 0.5) < 0.5 && ly > 9) l -= 0.22;                             // the line down the belly
      if (ly > 12 && Math.abs(lx) < 4.5 && ((Math.round(ly) % 3) === 0)) l -= 0.15;
      let c = R(SK, l, px, py, 0.7);
      const band = ly - 2 + lx * 0.35; if (band > -0.2 && band < 2.2 && lx > -6) { const tooth = ((lx + 20) % 2.2); if (band < 2 - tooth || band < 0.6) c = tat(0); }
      return c;
    });
    // ---- the head: a heavy jaw, the broad nose, the grin; the mane
    const hd = P(shX + 1.5 + lean * 0.2, shY + 9.5 - W.up * 0.5);
    const nkL = RG.segT; nkL(B, P(shX + 1, shY), hd, 3.6 * s, 3.2 * s, (px, py, u, a, q, l) => R(SK, l - 0.05, px, py));
    for (let yy = -6.2; yy <= 6.2; yy += 0.5) for (let xx = -5.2; xx <= 5.4; xx += 0.5) {
      const nx = xx / 5.3, ny = yy / 6.2, q = nx * nx * (ny > 0.2 ? 1 - (ny - 0.2) * 0.25 : 1) + ny * ny; if (q > 1) continue;
      const px = hd[0] + xx * f * s, py = hd[1] + yy * s; let l = 0.58 - nx * f * 0.0 - (xx * f) * 0.0 - (px - hd[0]) / s * 0.035 - ny * 0.15 - q * 0.2;
      if (yy > -2.6 && yy < -1.8) l += 0.12; if (yy >= -1.8 && yy < -0.6 && xx > -1) l -= 0.18;   // the brow and its shadow
      B.put(px, py, R(SK, l, px, py, 0.6));
    }
    const FXh = (lx) => hd[0] + lx * f * s, FYh = (ly) => hd[1] + ly * s;
    // the face, turned toward his facing: eyes (teal when he glows), brows, the nose, a grin of white teeth
    const eyeC = glow > 0.3 ? TEALR[2] : [244, 238, 226];
    for (const ex of [1.2, 4]) { B.put(FXh(ex), FYh(-1.1), eyeC); B.put(FXh(ex + 0.6), FYh(-1.1), glow > 0.3 ? TEALR[1] : INK); B.put(FXh(ex - 0.4), FYh(-2.3), INK); B.put(FXh(ex + 0.4), FYh(-2.5), INK); B.put(FXh(ex + 1.1), FYh(-2.2), INK); }
    for (let yy = -0.6; yy <= 2; yy += 0.5) B.put(FXh(5.2 + yy * 0.25), FYh(yy), SK[4]); B.put(FXh(4.6), FYh(2.2), SK[1]); B.put(FXh(5.4), FYh(2.2), SK[1]);
    const gr = W.grin; for (let k = 0; k <= 4; k++) { const gx = 1 + k, gy = 3.6 + (k === 0 || k === 4 ? -0.6 * gr : 0); B.put(FXh(gx), FYh(gy), [62, 18, 14]); if (gr > 0.4 && k > 0 && k < 4) B.put(FXh(gx), FYh(gy - 0.6), [240, 232, 216]); }
    for (let q = 0; q < 4; q++) B.put(FXh(-2.6), FYh(-2 + q * 1.4), tat(0));             // kākau at the temple
    // the mane: a knot on the crown, the hair swept back over the skull, loose locks streaming (simulated in world space)
    for (let yy = -6.6; yy <= -1.5; yy += 0.5) for (let xx = -5.6; xx <= 4.2; xx += 0.5) { const nx = xx / 5.6, ny = yy / 6.4; if (nx * nx + ny * ny > 1.05 || (xx > 1.5 && yy > -4.5)) continue; const px = FXh(xx), py = FYh(yy); B.put(px, py, R(HAIR, 0.5 - ny * 0.1 - (px - hd[0]) / s * 0.06 + (Math.round(xx * 2) % 3 === 0 ? 0.25 : 0), px, py, 0.5)); }
    RS.disc(B, [FXh(-1.8), FYh(-7.4)], 3.2 * s, 2.4 * s, HAIR, 0.25, true); for (let q = -1; q <= 1; q++) B.put(FXh(-1.8 + q), FYh(-6.1), [176, 40, 24]);   // the knot, tied with red
    const ox0 = x - C + (o.wx || 0), oy0 = y - base + (o.wy || 0), roots = [-3.2, -2.2, -1.2, -0.2].map((q, k) => [FXh(-4.6 - k * 0.2) + ox0, FYh(-4 + k * 1.3) + oy0]);
    e._mhair = RS.strands(e._mhair || [], roots, 8, 3 * s, dt, { g: 300, drag: 3.4, wind: -f * 30 - (mv ? f * 90 : 0) - spin * f * 200 - W.flare * f * 40 + Math.sin(t * 1.7) * 20 });
    e._mhair.forEach((S2, k2) => { for (let i = 0; i + 1 < S2.length; i++) RS.seg(B, [S2[i].x - ox0, S2[i].y - oy0], [S2[i + 1].x - ox0, S2[i + 1].y - oy0], Math.max(0.6, 2 - i * 0.2) * s, Math.max(0.5, 1.8 - i * 0.2) * s, HAIR, 0.22 - k2 * 0.05); });
    // the niho palaoa on its cord
    const nk = P(shX + 2, shY + 1.5); for (let q = -4.5; q <= 4.5; q += 0.5) B.put(nk[0] + q * s, nk[1] + Math.abs(q) * 0.3 * s, HAIR[2]);
    RS.poly(B, [[nk[0] - 1.6 * s, nk[1] + 1.8 * s], [nk[0] + 1.8 * s, nk[1] + 1.8 * s], [nk[0] + f * 3 * s, nk[1] + 5.6 * s], [nk[0] - f * 0.4 * s, nk[1] + 4.6 * s]], (px, py) => R(BONE, 0.8 - (py - nk[1]) / s * 0.08, px, py));
    // ---- the near arm (the whole sleeve of kākau) and Manaiakalani
    const hh = P(W.hh[0] + shX * 0.6, W.hh[1]), elN = RG.ik(shN, hh, 10.5 * s, 10.5 * s, [shN[0] + f * 2 * s, shN[1] + 12 * s]);
    const ha = W.ha, hdir = [Math.sin(ha) * f, -Math.cos(ha)];
    const hookBehind = Math.cos(ha) < -0.2 && !W.thrown;
    let hk = null; if (hookBehind && !(o.noHook || W.thrown)) hk = hookInto(B, hh, hdir, s, f, glow, t);
    skinLimb(shN, elN, 4.2, 3.6, 0.08, null, true); skinLimb(elN, hh, 3.5, 2.7, 0.06, null, true);
    RS.disc(B, [shN[0], shN[1] + 1 * s], 4.3 * s, 3.6 * s, SK, 0.1, false);           // the shoulder's cap
    if (!hookBehind && !(o.noHook || W.thrown)) hk = hookInto(B, hh, hdir, s, f, glow, t);
    RS.disc(B, hh, 2.8 * s, 2.5 * s, SK, 0.12, true);
    RG.outline(B);
    ctx.save(); ctx.globalAlpha = al; B.draw(ctx, x, y - Hh / 2 + 8); ctx.restore();
    const sx = (p) => x + p[0] - C, sy = (p) => y - Hh / 2 + 8 + p[1] - Hh / 2;
    if (o.g && glow > 0.1) { L0.glow(o.g, x, y - 30 * s, 44 * s, "90,232,255", 0.35 * glow); if (hk) L0.glow(o.g, sx(hk.b), sy(hk.b), 16 * s, "90,232,255", 0.5 * glow); }
    return { hand: [sx(hh), sy(hh)], hook: hk ? [sx(hk.b), sy(hk.b)] : null };
  };

  // ---- the fight's draw (the hawk keeps its own drawing)
  const dPrev = E.DRAW.demigod;
  E.DRAW.demigod = (e, ctx, ox, oy, t, g, introY, fl) => {
    if (e.hawk > 0.5) return dPrev(e, ctx, ox, oy, t, g, introY, fl);
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + (introY || 0)), z = e.z || 0, sc = e.sc || 1, st = e.state || "";
    if (e._lx !== undefined) { const dx = e.x - e._lx; e._vx = (e._vx || 0) + (dx * 60 - (e._vx || 0)) * 0.2; } e._lx = e.x;
    ctx.fillStyle = "rgba(6,4,10,0.4)"; ctx.beginPath(); ctx.ellipse(x, y, 13 * sc, 3.5 * sc, 0, 0, TAU); ctx.fill();
    // the whirl: crescents of motion round him as the hook goes round (no dotted ring)
    if ((st === "spinW" || st === "spin") && VX && VX.smear) { const R0 = 30 * sc, a = t * (st === "spin" ? 22 : 14); VX.smear(ctx, x, y - 36 * sc * (st === "spinW" ? 1.5 : 0.8), R0 * 0.7, R0, a - 2.2, a, ["#1a3a44", "#3a8a9a", "#8ae8f8", "#e8fcff"], 0.5); }
    const pose = st === "mirageW" ? "hookW" : st;
    Gods.drawMaui(ctx, x, y - z, t, { e, wx: e.x - x, wy: e.y - y, glow: e.glow, face: e.face, scale: sc, g, alpha: fl ? 0.6 : 1, fl, state: pose, moving: e.moving, gp: (e.gait || 0) / TAU, spin: e.spinV || 0, noHook: st === "hook" });
    if (st === "hook" && e.hx !== undefined) {
      // the hook out on its line: the line from his hand, sagging less as it pulls tight; the hook turned along it
      const hx = e.hx - ox, hy = e.hy - oy, hxs = x + e.face * 18 * sc, hys = y - z - 42 * sc, ang = Math.atan2(hy - hys, hx - hxs);
      rope(ctx, hxs, hys, hx, hy, e.caught ? 1 : 6, t); hookAt(ctx, hx + Math.cos(ang) * 8, hy + Math.sin(ang) * 8, ang, sc * 1.1, e.glow || 0.5, t, "_h");
      if (g) L0.glow(g, hx, hy, 18, "90,232,255", 0.4);
    }
    if (["hookW", "snareW", "fishW", "sunW", "toHawk", "spinW", "mirageW"].includes(st)) L0.telegraph(ctx, x, y - z - 74 * sc, t);
  };

  // ---- a false Māui: the same rig, flickering, throwing the hook down its line; then he bursts into feathers
  E.FX.mauimirage.draw = function (ctx, r, ox, oy, t, g) {
    const u = r.t / r.dur, X = r.x - ox, Y = r.y - oy;
    if (u > 0.85) { if (!r.burst) { r.burst = 1; if (E.WD_FEATHERS) { for (let k = 0; k < 16; k++) Combat.addPart({ x: r.x + (Math.random() - 0.5) * 10, y: r.y - 20 - Math.random() * 30, vx: (Math.random() - 0.5) * 160, vy: -40 - Math.random() * 80, g: 70, drag: 3, life: 1 + Math.random(), kind: "feather", size: 2 + (k % 3), spin: (Math.random() - 0.5) * 12, a0: Math.random() * TAU, col: k % 2 ? "#c81a1a" : "#f2c63a" }); } } return; }
    const h = r._h || (r._h = {}), thrown = r.t >= 0.55;
    ctx.save(); ctx.globalAlpha = 0.5 + Math.sin(t * 20) * 0.12;
    Gods.drawMaui(ctx, X, Y, t, { e: h, wx: ox, wy: oy, glow: 1, face: r.face, scale: r.sc || 1, state: thrown ? "hook" : "hookW", alpha: 1, noHook: thrown });
    ctx.restore();
    if (!thrown) { ctx.globalAlpha = 0.2 + r.t * 0.8; for (let s = 24; s < 230; s += 14) { const cx = X + Math.cos(r.aim) * s, cy = Y - 10 + Math.sin(r.aim) * s; for (let k = -2; k <= 2; k++) { ctx.fillStyle = "#5ae8ff"; ctx.fillRect(Math.round(cx - Math.cos(r.aim) * Math.abs(k) * 1.5 - Math.sin(r.aim) * k), Math.round(cy - Math.sin(r.aim) * Math.abs(k) * 1.5 + Math.cos(r.aim) * k), 1, 1); } } ctx.globalAlpha = 1; }
    else { const Rr = 230 * Math.min(1, (r.t - 0.55) / 0.2), hx = X + Math.cos(r.aim) * Rr, hy = Y - 20 + Math.sin(r.aim) * Rr; rope(ctx, X + r.face * 16 * (r.sc || 1), Y - 50 * (r.sc || 1), hx, hy, 4, t); hookAt(ctx, hx, hy, r.aim, (r.sc || 1) * 1.1, 1, t, "_m"); }
  };
  // the noose: a loop of sennit flung out, the rope whipping behind it; it burns where it passes (a teal wake)
  E.FX.snare.draw = function (ctx, r, ox, oy, t) {
    if (r.t < 0) return; const u = r.t / r.dur, Rr = r.R * sm(Math.max(0, r.t - 0.1) / 0.6), a = r.x2 + (r.t - 0.55) * 2.4, X = r.x - ox, Y = r.y - oy - 20;
    if (r.t < 0.3) { ctx.globalAlpha = 0.5 * (r.t / 0.3); for (let s = 20; s < r.R; s += 12) { const cx = X + Math.cos(r.x2) * s, cy = Y + 20 + Math.sin(r.x2) * s; ctx.fillStyle = "#e8d0a0"; ctx.fillRect(Math.round(cx), Math.round(cy), 1, 1); ctx.fillRect(Math.round(cx - Math.cos(r.x2) * 2 - Math.sin(r.x2) * 2), Math.round(cy - Math.sin(r.x2) * 2 + Math.cos(r.x2) * 2), 1, 1); ctx.fillRect(Math.round(cx - Math.cos(r.x2) * 2 + Math.sin(r.x2) * 2), Math.round(cy - Math.sin(r.x2) * 2 - Math.cos(r.x2) * 2), 1, 1); } ctx.globalAlpha = 1; return; }
    ctx.globalAlpha = Math.min(1, (1 - u) * 3);
    const ex = X + Math.cos(a) * Rr, ey = Y + Math.sin(a) * Rr; if (VX && VX.smear) VX.smear(ctx, r.x - ox, r.y - oy - 20, Math.max(4, Rr - 10), Rr + 2, a - 0.5, a, ["#0e2a30", "#2a7a88", "#7ae0f0", "#e8fcff"], 0.7);
    rope(ctx, X, Y, ex, ey, 5 * Math.sin(t * 12), t);
    for (let k = 0; k < 40; k++) { const b = k / 40 * TAU, px = ex + Math.cos(b) * 7, py = ey + Math.sin(b) * 5; ctx.fillStyle = "#1a120a"; ctx.fillRect(Math.round(px), Math.round(py) + 1, 1, 1); ctx.fillStyle = (k >> 1) & 1 ? "#a8844c" : "#d8b878"; ctx.fillRect(Math.round(px), Math.round(py), 1, 1); }
    ctx.globalAlpha = 1;
  };
  // an island fished up through the floor: the floor bulges and cracks (teal light in the cracks), then a crag of
  // black basalt shoulders up out of it, faceted and lit, a cap of green on top, grit thrown; it sinks back
  const ISL = {};
  E.FX.island.draw = function (ctx, r, ox, oy, t) {
    const X = Math.round(r.x - ox), Y = Math.round(r.y - oy), sd = ((r.x * 7 + r.y * 3) | 0) % 53;
    if (r.t < 0) { const k = 1 + r.t / 0.6; if (VX) VX.cracks(ctx, X, Y, r.R * k, Math.min(1, k), ["#0a0606", "#1a1424", "#3a3048", "#5ae8ff"], sd, 6, [90, 232, 255]); return; }
    const u = r.t / r.dur, h = 46 * sm(Math.min(1, r.t / 0.12)) * (1 - sm(Math.max(0, u - 0.7) / 0.3));
    if (VX) VX.cracks(ctx, X, Y, r.R * 1.2, Math.min(1, u * 4), ["#0a0606", "#1a1424", "#3a3048", "#5ae8ff"], sd, 8, [90, 232, 255]);
    if (!r.grit) { r.grit = 1; for (let k = 0; k < 14; k++) { const a = Math.random() * TAU, sp = 50 + Math.random() * 100; Combat.addPart({ kind: "debris", x: r.x, y: r.y - 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - 90, g: 320, life: 0.6 + Math.random() * 0.3, col: k % 3 ? "#2a2436" : "#5a5268", size: 1 + (k % 2) }); } if (VX) VX.billow(r.x, r.y - 4, 6, "dust", { r: r.R * 0.6, sp: 50, rise: 8, size: 2, grow: 4, life: 0.8, a: 0.55 }); }
    if (h < 1) return;
    const Bw = Math.ceil(r.R * 3 + 10), B = RS.buf(ISL, "i" + Bw, Bw, 70); B.clear();
    const cx = Bw / 2, by = 66, w = r.R * 1.2, pts = [];
    for (let k = 0; k <= 8; k++) { const v = k / 8, px = cx - w + 2 * w * v, top = by - h * Math.pow(Math.sin(v * Math.PI), 1.1) * (0.6 + 0.5 * H2(k, sd, 5)) - (k === 4 ? h * 0.15 : 0); pts.push([px, top]); }
    const poly = [[cx - w, by], ...pts, [cx + w, by]];
    RS.poly(B, poly, (px, py) => { const [f1, f2, id] = RG.cell(px * 0.9, py * 1.2, 6), seam = f2 - f1, l = 0.62 - (px - cx) / w * 0.25 - (by - py) / h * -0.1 + (H2(id, 2, 2) - 0.5) * 0.3; if (seam < 0.6) return [14, 10, 20]; const topY = pts[clamp(Math.round((px - (cx - w)) / (2 * w) * 8), 0, 8)][1]; if (py < topY + 3) return R([[30, 60, 30], [58, 110, 50], [96, 150, 70]], l, px, py); return R([[16, 12, 22], [30, 26, 40], [46, 40, 60], [66, 60, 84], [92, 86, 110]], l, px, py, 0.6); });
    RG.outline(B); B.draw(ctx, X, Y - 70 / 2 + 4);
  };
  // the hawk's landing: he comes down out of the sky as a man again; the floor cracks under him, a ring of dust
  // and grit rolls out, feathers of the hawk thrown off him, a shock of teal at the rim
  E.FX.mauidive = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key]) return; const Rr = r.R * Math.min(1, r.t / (r.dur * 0.6)), d = Math.hypot(q.x - r.x, (q.y - r.y) / 0.62); if (Math.abs(d - Rr) < 12 && q._api.hurt(r.dmg || 2, r.x, r.y, "club")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const u = r.t / r.dur, X = r.x - ox, Y = r.y - oy, sd = ((r.x * 5 + r.y) | 0) % 41;
      if (!r.burst) { r.burst = 1; if (VX) for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, sp = 120 + Math.random() * 40; Combat.addPart({ kind: "puff", pal: "dust", x: r.x + Math.cos(a) * 10, y: r.y + Math.sin(a) * 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - 8, g: -6, drag: 3.4, life: 0.7, size: 1.2, grow: 2.6, a: 0.55 }); } for (let k = 0; k < 12; k++) Combat.addPart({ x: r.x, y: r.y - 20, vx: (Math.random() - 0.5) * 180, vy: -60 - Math.random() * 90, g: 70, drag: 3, life: 1 + Math.random() * 0.8, kind: "feather", size: 2 + (k % 3), spin: (Math.random() - 0.5) * 12, a0: Math.random() * TAU, col: "#5a3a24" }); for (let k = 0; k < 16; k++) { const a = Math.random() * TAU, sp = 70 + Math.random() * 110; Combat.addPart({ kind: "debris", x: r.x, y: r.y - 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - 80, g: 320, life: 0.5 + Math.random() * 0.3, col: k % 3 ? "#4a3428" : "#8a6a4e", size: 1 + (k % 2) }); } }
      if (VX) { VX.cracks(ctx, X, Y, 34, Math.min(1, u * 2), ["#0a0606", "#2a1c16", "#4a3428", "#6a5040"], sd, 8); if (u < 0.6) VX.shock(ctx, X, Y, r.R, u / 0.6, ["#2a1c14", "#5a4030", "#9a7a58", "#d8c4a0"], sd, 0.62); }
    },
    glow(g, r, ox, oy) { L0.glow(g, r.x - ox, r.y - oy, 40, "90,232,255", 0.3 * (1 - r.t / r.dur)); },
  };
})();
