// KŪ, the god of war, redrawn (2026-12-10) to docs/ART_BIBLE.md after the user's concept (assets/Ku_concept.png).
// Replaces Gods.drawKu (js/godrigs.js) for the fight and every cutscene, E.DRAW.ku and his lightning and fire attacks
// (js/godfoes.js). The old one broke the bible's first law: a wall of 2px fire squares round a body you couldn't
// read, white straight lines for lightning.
//
//   TRUTH. A carved war-god come alive, three times a man's height. Under it, a heavy warrior's body: thick neck,
//     a deep chest, hard belly, legs planted wide. His flesh is lava cooled to a crust: orange-red plates parted
//     by dark seams, hottest where the crust is thinnest. He is armoured in black basalt: two great pauldrons of
//     rock with horns, a collar across the chest and bracers carved with glyphs that burn teal, greaves and knee
//     stones, a belt of plates over a dark loincloth. A red, stern face, teal eyes and teal paint; a band of red
//     and gold and a fan of tan feathers. His spear is koa, each end a long blade of blue ice with lightning
//     living in it. Fire streams off his back and shoulders like a mane.
//   LIGHT. His own: the lava glows from inside (the seams), the glyphs and eyes are teal, the ice is lit from within.
//     The room's light is warm from the top-left; the basalt takes it as cold grey highlights on its facets.
//   CHARACTER. Patience that is about to stop. He does not hurry; when he moves it is all at once.
//
//   BUILD. A rig: two legs (IK, the knees out) under hips that drop when he crouches; a torso that leans; a head
//     that tilts back to roar; two arms solved to the two grips on the spear; the spear placed by a centre and an
//     angle per pose. Springs ease every pose (slow wind-ups, strikes in two or three frames); the feathers and
//     the fire lag behind him. The crust's cracks are anchored to the body (texture in each part's own
//     coordinates), so they never slide.
(function () {
  const E = window.Enemies, TAU = Math.PI * 2, L0 = E.lib, H2 = K.hash2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, eo = (v) => 1 - Math.pow(1 - clamp(v, 0, 1), 3);
  const BL = (x, y) => PAL.bayer(x | 0, y | 0);
  // ---- ramps
  const LAVA = [[52, 10, 6], [98, 20, 8], [150, 38, 12], [198, 64, 20], [232, 100, 34], [250, 144, 58], [255, 196, 108]];
  const SEAM = [[24, 6, 6], [46, 12, 8], [74, 18, 8]];
  const BAS = [[10, 8, 12], [20, 17, 23], [32, 28, 36], [46, 41, 50], [64, 58, 68], [88, 82, 92], [116, 110, 118]];
  const TEAL = [[14, 60, 70], [26, 118, 128], [62, 200, 206], [160, 246, 244], [232, 255, 255]];
  const FEA = [[56, 38, 22], [100, 72, 42], [152, 118, 76], [200, 170, 120], [230, 210, 166], [248, 238, 210]];
  const RED = [[70, 10, 8], [126, 22, 14], [182, 40, 22], [218, 70, 36]];
  const GOLD = [[92, 60, 14], [152, 106, 28], [210, 162, 50], [246, 214, 108]];
  const ICE = [[14, 36, 84], [28, 78, 144], [56, 134, 206], [114, 194, 242], [190, 236, 255], [246, 254, 255]];
  const KOA = [[30, 16, 10], [54, 31, 18], [84, 50, 28], [116, 72, 40], [146, 94, 54]];
  const CLOTH = [[20, 14, 12], [36, 26, 20], [54, 40, 30], [76, 58, 42]];
  const FACE = [[64, 14, 8], [112, 28, 14], [160, 48, 24], [200, 74, 38], [228, 106, 58], [246, 142, 88]];
  const FIRE = [[64, 10, 4], [128, 26, 8], [196, 56, 14], [236, 104, 28], [254, 160, 56], [255, 214, 124], [255, 246, 210]];
  const HOT = [255, 214, 130], CRACK = [236, 96, 28];
  const R = (Ramp, l, x, y, sp) => Ramp[clamp(Math.round(l * (Ramp.length - 1) + BL(x, y) * (sp === undefined ? 0.8 : sp)), 0, Ramp.length - 1)];

  // ---- the crust: a Voronoi of plates in a part's own coordinates (module scratch, no allocation)
  let F1 = 0, F2 = 0, CID = 0;
  function cell(x, y, s) {
    const gx = Math.floor(x / s), gy = Math.floor(y / s); F1 = 1e9; F2 = 1e9;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const cx = (gx + i + H2(gx + i, gy + j, 11)) * s, cy = (gy + j + H2(gx + i, gy + j, 12)) * s, d = Math.hypot(x - cx, y - cy);
      if (d < F1) { F2 = F1; F1 = d; CID = (gx + i) * 131 + (gy + j) * 17; } else if (d < F2) F2 = d;
    }
  }
  // lava flesh: plates shaded by l, their rims a little hotter, the seams dark crust (a hot thread in the widest)
  function flesh(tx, ty, l, X, Y, s) {
    // cells stretched a little and jittered so the crust reads as cracked plates, not bricks
    const cs = (s || 5.5) * 1.35; cell(tx + Math.sin(ty * 0.35) * 1.6, ty * 0.85 + Math.sin(tx * 0.3) * 1.6, cs); s = cs; const seam = F2 - F1;
    if (seam < 0.85) return l < 0.25 ? SEAM[0] : SEAM[seam < 0.35 && l > 0.5 ? 2 : 1];
    return R(LAVA, l - 0.1 + 0.14 * (1 - Math.min(1, (seam - 0.85) / 2.2)) - (F1 / s) * 0.18 + (H2(CID, 3, 3) - 0.5) * 0.12, X, Y, 0.7);
  }
  // basalt: faceted plates (each its own tilt toward the light), cold grey edges, a few burning cracks
  function basalt(tx, ty, l, X, Y, crack) {
    cell(tx * 0.8, ty * 0.8, 7); const seam = F2 - F1, tilt = (H2(CID, 5, 5) - 0.5) * 0.3;
    if (crack && seam < 0.5) return seam < 0.25 ? HOT : CRACK;
    if (seam < 0.7) return BAS[clamp(Math.round(l * 6) - 2, 0, 6)];
    return R(BAS, l + tilt - F1 * 0.02 + (seam < 1.5 ? 0.12 : 0), X, Y, 0.6);
  }
  // the carved glyphs (3x5 each): zigzag, chevron, eye, step, double bar
  const GLY = ["101010101", "010101101", "111101111", "100110011", "101101101", "011110011"].map((s) => s.split("").map(Number));
  function glyphs(B, x0, y0, n, ang, glow, seed) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    for (let k = 0; k < n; k++) {
      const G = GLY[(k + seed) % GLY.length], bx = x0 + ca * k * 4.5, by = y0 + sa * k * 4.5;
      for (let j = 0; j < 9; j++) { if (!G[j]) continue; const gx = j % 3, gy = (j / 3) | 0, px = bx + ca * gx - sa * gy * 1.5, py = by + sa * gx + ca * gy * 1.5;
        B.put(px, py + 1, BAS[0]); B.put(px, py, glow > 0.75 ? TEAL[4] : glow > 0.45 ? TEAL[3] : TEAL[2]); if (glow > 0.6 && gy === 1) B.put(px, py + 0.5, TEAL[3]); }
    }
  }
  // a tapered limb with a per-pixel painter: fn(X, Y, u across -1..1, along px, l)
  function segT(B, a, b, w0, w1, fn) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, n = Math.ceil(L * 2), ls = nx * -0.6 + ny * -0.8;
    for (let i = 0; i <= n; i++) { const f = i / n, w = w0 + (w1 - w0) * f, px = a[0] + dx * f, py = a[1] + dy * f;
      for (let q = -w; q <= w; q += 0.5) { const u = q / Math.max(0.5, w), l = 0.52 + u * ls * 0.42 - Math.abs(u) * 0.26 - (Math.abs(u) > 0.84 ? 0.18 : 0), X = px + nx * q, Y = py + ny * q, c = fn(X, Y, u, f * L, q, l); if (c) B.put(X, Y, c); } }
  }
  // IK with a hint: the joint goes to whichever side is nearer the hint point
  function ik(a, b, L1, L2, hint) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d0 = Math.hypot(dx, dy) || 1, d = Math.min(d0, L1 + L2 - 0.01), ux = dx / d0, uy = dy / d0;
    const x = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)), mx = a[0] + ux * x, my = a[1] + uy * x;
    const c1 = [mx - uy * h, my + ux * h], c2 = [mx + uy * h, my - ux * h];
    return Math.hypot(c1[0] - hint[0], c1[1] - hint[1]) < Math.hypot(c2[0] - hint[0], c2[1] - hint[1]) ? c1 : c2;
  }
  // the sel-out: the empty pixels touching the figure take a dark tint of it
  function outline(B) {
    const d = B.d, W = B.S, Hh = B.H, src = B._src && B._src.length === d.length ? B._src : (B._src = new Uint32Array(d.length)); src.set(d);
    for (let y = 1; y < Hh - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; if (src[i] >>> 24) continue;
      const n = src[i - W] >>> 24 ? src[i - W] : src[i + W] >>> 24 ? src[i + W] : src[i - 1] >>> 24 ? src[i - 1] : src[i + 1] >>> 24 ? src[i + 1] : 0; if (!n || (n >>> 24) < 250) continue;
      const k = src[i + W] >>> 24 || src[i + 1] >>> 24 ? 0.36 : 0.24;
      d[i] = 0xff000000 | (Math.round(((n >>> 16) & 255) * k) << 16) | (Math.round(((n >>> 8) & 255) * k) << 8) | Math.round((n & 255) * k);
    }
  }

  // ---- lightning, shared by the spear and every bolt: a jagged path by midpoint displacement, forks off it, each
  // drawn as a dark-blue sheath, a pale body and a white core, re-cut every few frames so it flickers
  const BOLT = ["#0e1c48", "#2c5ab4", "#7ac4ff", "#d8f4ff", "#ffffff"];
  function boltPath(x0, y0, x1, y1, seed, jag, depth) {
    let pts = [[x0, y0], [x1, y1]];
    for (let lv = 0; lv < depth; lv++) { const nx = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), off = (H2(i * 7 + lv * 131, seed, 21) - 0.5) * len * jag; nx.push(a, [(a[0] + b[0]) / 2 - (b[1] - a[1]) / (len || 1) * off, (a[1] + b[1]) / 2 + (b[0] - a[0]) / (len || 1) * off]); } nx.push(pts[pts.length - 1]); pts = nx; }
    return pts;
  }
  function plot(ctx, pts, w, col) { ctx.fillStyle = col; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))) || 1; for (let k = 0; k <= n; k++) ctx.fillRect(Math.round(a[0] + (b[0] - a[0]) * k / n - (w - 1) / 2), Math.round(a[1] + (b[1] - a[1]) * k / n - (w - 1) / 2), w, w); } }
  function bolt(ctx, x0, y0, x1, y1, seed, o) {
    o = o || {}; const w = o.w || 1, pts = boltPath(x0, y0, x1, y1, seed, o.jag || 0.45, o.depth || 5), fk = o.forks === undefined ? 3 : o.forks, a = o.a === undefined ? 1 : o.a;
    ctx.globalAlpha = a * 0.55; plot(ctx, pts, w + 4, BOLT[0]); ctx.globalAlpha = a * 0.8; plot(ctx, pts, w + 2, BOLT[1]);
    const forks = [];
    for (let k = 0; k < fk; k++) { const i = 2 + Math.floor(H2(k, seed, 31) * (pts.length - 4)), p = pts[i], q = pts[Math.min(pts.length - 1, i + 2)], ang = Math.atan2(q[1] - p[1], q[0] - p[0]) + (H2(k, seed, 32) > 0.5 ? 1 : -1) * (0.5 + H2(k, seed, 33) * 0.6), L = Math.hypot(x1 - x0, y1 - y0) * (0.12 + H2(k, seed, 34) * 0.2); forks.push(boltPath(p[0], p[1], p[0] + Math.cos(ang) * L, p[1] + Math.sin(ang) * L, seed + k * 17, 0.5, 3)); }
    for (const fp of forks) plot(ctx, fp, 2, BOLT[1]);
    ctx.globalAlpha = a; plot(ctx, pts, w, BOLT[3]); for (const fp of forks) plot(ctx, fp, 1, BOLT[2]);
    if (w > 1) plot(ctx, pts, Math.max(1, w - 1), BOLT[4]);
    ctx.globalAlpha = 1; return pts;
  }
  E.KU_BOLT = bolt;
  E.RIG = { segT, ik, outline, bolt, plot, cell: (x, y, sz) => { cell(x, y, sz); return [F1, F2, CID]; } };   // shared with the other god rigs

  // ---- poses: targets per state, eased by springs
  const BASE = { cx: 6, cy: 74, th: -0.55, lean: 0, crouch: 0, lift: 0, up: 0, roar: 0, glyph: 0.45, flare: 0, hold: 1, reach: 0 };
  function target(e, t, o) {
    const st = (o && o.pose) || e.state || "", u = (o && o.u !== undefined) ? o.u : e.st || 0, f = e.face || 1, P = Object.assign({}, BASE);
    const loc = (a) => Math.atan2(Math.sin(a) * 0.8, Math.cos(a) * f);
    const aim = e.aim === undefined ? (f > 0 ? 0 : Math.PI) : e.aim;
    if (st === "thrustW") { const k = eo(u / 0.6); P.cx = 6 - 16 * k; P.cy = 80; P.th = -0.55 + (loc(aim) + 0.55) * k; P.lean = -5 * k; P.crouch = 0.35 * k; P.roar = 0.3 * k; P.glyph = 0.45 + 0.55 * k; }
    else if (st === "thrust") { const k = eo(u / 0.09); P.cx = -10 + 36 * k; P.cy = 78; P.th = loc(aim); P.lean = 9 * k; P.crouch = 0.35; P.roar = 1; P.glyph = 1; P.flare = 0.6; }
    else if (st === "boltW" || st === "bolt") { const k = eo(u / 0.45); P.cx = 8 + 14 * k; P.cy = 74 + 34 * k; P.th = -0.55 - 0.97 * k; P.up = 0.7 * k; P.roar = st === "bolt" ? 1 : 0.5 * k; P.glyph = 1; P.flare = 0.4; }
    else if (st === "cryW" || st === "cry") { const k = eo(u / 0.5); P.cx = 0; P.cy = 74 + 54 * k; P.th = -0.55 + 0.5 * k; P.up = k; P.roar = 1; P.glyph = 1; P.flare = 1; }
    else if (st === "stampW") { const k = eo(u / 0.65); P.lift = k; P.cx = 4; P.cy = 82; P.th = -0.95; P.crouch = 0.1; P.glyph = 0.5 + 0.5 * k; P.roar = 0.4 * k; P.lean = -2 * k; }
    else if (st === "stamp") { const k = eo(u / 0.07); P.lift = 1 - k; P.crouch = u < 0.5 ? 0.65 * k : 0.65 * (1 - sm((u - 0.5) / 0.8)); P.cx = 10; P.cy = 70; P.th = -0.75; P.roar = 1; P.glyph = 1; P.flare = 0.7; P.lean = 4 * k; }
    else if (st === "throwW") { const k = eo(u / 0.6); P.cx = 4 - 20 * k; P.cy = 76 + 36 * k; P.th = -0.55 + (loc(aim) - 0.2 + 0.55) * k; P.lean = -6 * k; P.glyph = 1; P.roar = 0.4; }
    else if (st === "throw") { const k = eo(u / 0.12); if (e.spear) { P.hold = 0; P.reach = k; } P.lean = 8 * k * (e.spear ? 1 : 0.3); P.th = loc(aim); P.cx = 18; P.cy = 86; P.roar = 1; P.glyph = 1; }
    else if (st === "sweepW") { const k = eo(u / 0.5); P.cx = 6 - 14 * k; P.cy = 80; P.th = -0.55 + (loc(e.spearA === undefined ? aim : e.spearA) + 0.55) * k; P.lean = -4 * k; P.crouch = 0.3 * k; P.glyph = 1; }
    else if (st === "sweep") { P.cx = 12; P.cy = 78; P.th = loc(e.spearA === undefined ? aim : e.spearA); P.lean = 6; P.crouch = 0.35; P.roar = 1; P.glyph = 1; P.flare = 0.6; }
    else if (st === "rainW" || st === "rain") { const k = eo(u / 0.6); P.cx = 2 + 16 * k; P.cy = 74 + 60 * k; P.th = -0.55 - 1.0 * k; P.up = k; P.roar = 1; P.glyph = 1; P.flare = 1; }
    else if (st === "lightningW" || st === "lightning") { const k = eo(u / 0.4); P.cx = 6 + 12 * k; P.cy = 74 - 22 * k; P.th = -0.55 + 2.0 * k; P.crouch = 0.45 * k; P.lean = 5 * k; P.glyph = 1; P.flare = 0.7; P.roar = 0.6; }
    else if (st === "change") { const k = u < 1.1 ? eo(u / 0.5) : 1 - sm((u - 1.1) / 1.0); P.crouch = 0.9 * k; P.cy = 74 - 20 * k; P.th = -0.55 + 2.0 * k; P.cx = 14 * k + 6 * (1 - k); P.up = u > 1.1 ? 1 : 0; P.roar = u > 1.1 ? 1 : 0.3; P.glyph = 1; P.flare = 1; }
    else if (st === "raise") { P.cx = 2; P.cy = 128; P.th = -0.1; P.up = 0.8; P.roar = 0.8; P.glyph = 1; P.flare = 1; }   // cutscene: the spear raised over his head
    return P;
  }
  function pose(h, e, t, dt, o) {
    const P = target(e, t, o), W = h._kp || (h._kp = Object.assign({}, BASE)), st = (o && o.pose) || e.state || "";
    const fast = /^(thrust|stamp|sweep|throw)$/.test(st), k = 1 - Math.exp(-dt * (fast ? 34 : 6)), kr = 1 - Math.exp(-dt * 3);
    for (const n of ["cx", "cy", "lean", "crouch", "lift", "up", "roar", "reach"]) W[n] += (P[n] - W[n]) * k;
    W.glyph += (P.glyph - W.glyph) * (P.glyph > W.glyph ? k : kr); W.flare += (P.flare - W.flare) * (P.flare > W.flare ? k : kr);
    W.th += Math.atan2(Math.sin(P.th - W.th), Math.cos(P.th - W.th)) * k; W.hold = P.hold;
    return W;
  }

  // ---- the figure, into a buffer (s: geometry scale; one pixel is always one pixel)
  const HOLD = {};
  function paint(B, h, t, dt, W, f, s, form, stage, mv, gp) {
    const C = B.C, base = B.H - 10;
    const X = (lx) => C + lx * f * s, Y = (ly) => base - ly * s, P = (lx, ly) => [X(lx), Y(ly)];
    const br = Math.sin(t * TAU / 3.2) * 0.9, shift = Math.sin(t * TAU / 6) * 1.2;
    const crouch = W.crouch, hipY = 68 - crouch * 14 + br * 0.15, lean = W.lean, chestY = 100 - crouch * 14 + br * 0.5;
    const hipX = lean * 0.3 + shift * 0.4, chX = lean + shift * 0.6, glow = W.glyph * (0.75 + 0.25 * Math.sin(t * 4.2));
    const smoke = clamp((0.62 - form) / 0.4, 0, 1);   // solid from the second stage on
    // ---- the fire streaming off his back: tongues rising from shoulders and spine, bending back away from where he
    // faces, lagging behind his motion; dark red at their tips, white-gold at the roots. More of it as he grows.
    const fan = h._fan || (h._fan = { a: 0, v: 0 }); fan.v += ((-(h._vx || 0) * 0.004 * f - W.up * 0.1 - fan.a) * 30 - fan.v * 5) * dt; fan.a += fan.v * dt;
    const fireAmt = (0.3 + form * 0.55 + (stage === 3 ? 0.15 : 0)) * (1 + W.flare * 0.2);
    const nT = Math.round(6 + fireAmt * 4);
    for (let k = 0; k < nT; k++) {
      const q = k / (nT - 1) - 0.5, rx = q * 70 + Math.sin(k * 2.3) * 3, ry = chestY + 4 - Math.abs(q) * 14 + (k % 3) * 3;
      const len = (72 + 30 * H2(k, 1, 77) + 10 * Math.sin(t * 2.3 + k * 1.9)) * fireAmt * (0.55 + Math.abs(q) * 0.9);
      const bend = -0.55 * f * (0.5 + Math.abs(q)) * Math.sign(q || 1) * f - 0.25 + fan.a * 4, wr = 6 + 4 * Math.abs(q);
      let px = X(rx), py = Y(ry); const n = Math.ceil(len * s);
      for (let j = 0; j < n; j++) {
        const v = j / n, dir = -Math.PI / 2 + q * 1.1 * (0.4 + v) + bend * v * 0.6 + Math.sin(t * 4 + k * 1.7 - j * 0.12) * 0.35 * v;
        px += Math.cos(dir); py += Math.sin(dir); const w = wr * s * Math.pow(1 - v, 0.7) * (0.85 + 0.15 * Math.sin(j * 0.5 + t * 7 + k));
        for (let qq = -w; qq <= w; qq += 0.5) { const uu = Math.abs(qq) / Math.max(0.5, w), heat = (1 - v) * (1 - uu * 0.7), xx = px - Math.sin(dir) * qq, yy = py + Math.cos(dir) * qq;
          if (v > 0.55 && BL(xx, yy) + 0.5 < (v - 0.55) * 2.4 + uu * 0.5) continue;           // the tip breaks up
          B.put(xx, yy, R(FIRE, heat * 0.95 + 0.05, xx, yy, 0.9)); }
      }
      if ((t * 3 + k * 0.37) % 1 < 0.4) { const e2 = ((t * 3 + k * 0.37) % 1) / 0.4; B.put(px + Math.sin(t * 7 + k) * 2, py - e2 * 10, FIRE[e2 < 0.5 ? 4 : 2]); }
    }
    // ---- legs: hips over feet planted wide; thigh of lava; knee stone and greave of basalt; the near one lifts to stamp
    const legs = [];
    for (const sd of [-1, 1]) {
      const near = sd === 1, ph = gp + (near ? 0 : 0.5), [sx, lift0] = RS.stepFoot(ph, 6, 6), lift = near ? W.lift : 0;
      const hip = P(hipX + sd * 11, hipY), foot = P(sd * 21 + (mv ? sx * sd * 0.6 : 0) + lift * 2 * sd, (mv ? lift0 : 0) + lift * 34);
      const knee = ik(hip, foot, 35 * s, 36 * s, P(sd * 32 + lift * sd * 6, hipY * 0.55 + lift * 34));
      legs.push({ sd, hip, knee, foot, lift });
    }
    for (const L of legs) {
      const { sd, hip, knee, foot } = L, lit = sd * f < 0 ? 0.08 : -0.06;
      segT(B, hip, knee, 9.5 * s, 7.5 * s, (x, y, u, a, q, l) => flesh(a * 0.9 + 400 + sd * 90, q * 1.4, l + lit, x, y, 6));
      segT(B, knee, foot, 7 * s, 5.5 * s, (x, y, u, a, q, l) => flesh(a + 600 + sd * 90, q * 1.4, l + lit - 0.05, x, y, 5));
      // the greave: a shell of basalt over the shin, two plates, cracks burning
      const g0 = [knee[0] + (foot[0] - knee[0]) * 0.18, knee[1] + (foot[1] - knee[1]) * 0.18], g1 = [knee[0] + (foot[0] - knee[0]) * 0.8, knee[1] + (foot[1] - knee[1]) * 0.8];
      segT(B, g0, g1, 8 * s, 6.5 * s, (x, y, u, a, q, l) => basalt(a + sd * 50, q * 2, l + lit + (Math.abs(a - 12 * s) < 0.8 ? -0.3 : 0), x, y, true));
      // the knee stone
      RS.disc(B, [knee[0] + sd * f * 1, knee[1] - 1], 6.5 * s, 5.5 * s, BAS, 0.1 + lit, true);
      for (let k = 0; k < 3; k++) B.put(knee[0] + sd * f + (k - 1) * 2, knee[1] - 3 * s + k, BAS[6]);
      // the foot: broad, bare, the toes split by dark seams
      for (let yy = -3; yy <= 2; yy += 0.5) for (let xx = -7; xx <= 7; xx += 0.5) { if ((xx / 7) ** 2 + (yy / 3.2) ** 2 > 1) continue; const xX = foot[0] + xx * s + sd * f * 2 * s, yY = foot[1] + yy * s; const toe = yy > -0.5 && ((Math.round(xx + 7) % 3) === 0); B.put(xX, yY, toe ? SEAM[1] : R(LAVA, 0.55 - xx * sd * f * 0.03 - yy * 0.06, xX, yY)); }
    }
    // ---- the loincloth (dark, woven, swinging behind his motion) and the belt of plates with side tassets of stone
    const sway = h._lc || (h._lc = { x: 0, v: 0 }); sway.v += ((-(h._vx || 0) * 0.03 - sway.x) * 40 - sway.v * 4) * dt; sway.x += sway.v * dt;
    RS.poly(B, [P(hipX - 9, hipY + 2), P(hipX + 9, hipY + 2), P(hipX + 7 + sway.x, hipY - 30), P(hipX - 7 + sway.x, hipY - 30)], (x, y) => {
      const ly = (base - y) / s; if (ly < hipY - 28 && BL(x, y * 2) > 0.1) return CLOTH[0];
      const l = 0.6 - (x - X(hipX)) * f * 0.02 - (hipY - ly) * 0.008; return ((Math.round(ly) % 5) === 0) ? CLOTH[1] : ((Math.round((x - C) / 2) + Math.round(ly / 5)) % 2 ? R(CLOTH, l, x, y) : R(CLOTH, l - 0.12, x, y));
    });
    for (const sd of [-1, 1]) for (const k of [0, 1]) {
      const x0 = hipX + sd * (8 + k * 6), sw2 = sway.x * 0.6 + Math.sin(t * 1.4 + k + sd) * 0.6;
      RS.poly(B, [P(x0 - 3.2, hipY + 2), P(x0 + 3.2, hipY + 2), P(x0 + 3.4 + sw2 + sd * 1.5, hipY - 15 + k * 2), P(x0 - 3 + sw2 + sd * 1.5, hipY - 17 + k * 2)], (x, y) => basalt(x - C + sd * 300 + k * 40, y - base, 0.55 - sd * f * 0.08 + ((y - Y(hipY)) / s) * 0.006, x, y, k === 0));
    }
    RS.poly(B, [P(hipX - 15, hipY + 7), P(hipX + 15, hipY + 7), P(hipX + 14, hipY), P(hipX - 14, hipY)], (x, y) => {
      const lx = (x - X(hipX)) / s * f; if (Math.abs(lx) < 2.6 && Math.abs((base - y) / s - hipY - 3.5) < 2.6) return R(GOLD, 0.7 - lx * 0.08, x, y); return basalt(x - C + 700, y - base, 0.6 - lx * 0.012, x, y, false);
    });
    // ---- the torso: a deep chest over a hard belly, the crust following the muscle (pecs, the line of the belly)
    const tpts = [P(hipX - 13, hipY + 5), P(hipX + 13, hipY + 5), P(chX + 19, chestY - 6), P(chX + 24, chestY + 6), P(chX + 8, chestY + 13), P(chX - 8, chestY + 13), P(chX - 24, chestY + 6), P(chX - 19, chestY - 6)];
    const tx0 = X(chX), ty0 = Y(chestY);
    RS.poly(B, tpts, (x, y) => {
      const lx = (x - tx0) / s * f, ly = (ty0 - y) / s;   // ly: up from the chest line
      let l = 0.6 - lx * f * -0 - ((x - tx0) / s) * 0.012 + ly * 0.006;
      if (ly > -6 && ly < 2 && Math.abs(lx) > 2 && Math.abs(lx) < 19) l += 0.08 - Math.pow((ly + 2) / 4, 2) * 0.1;    // the pecs' fullness
      if (Math.abs(ly + 6 + Math.abs(lx) * 0.12) < 0.7 && Math.abs(lx) > 2 && Math.abs(lx) < 17) return SEAM[1];         // under the pecs
      if (Math.abs(ly + 5 + Math.abs(lx) * 0.12) < 0.7 && Math.abs(lx) > 2 && Math.abs(lx) < 17) l += 0.25;
      if (Math.abs(lx) < 0.7 && ly < 4) return SEAM[1];                                                                 // the line down the belly
      if (ly < -9 && Math.abs(lx) < 9 && Math.abs(((ly + 40) % 6) - 3) > 2.4) return SEAM[1];                           // the belly's rows
      return flesh(lx + 200, ly * 1.1, l, x, y, 5.5);
    });
    // ---- the head and its crown, behind the collar and pauldrons: feathers first, then the face
    const up = W.up, hx = chX + 0.8 + lean * 0.15, hy = chestY + 25 - up * 1.5 - crouch * 1, hd = P(hx, hy), roar = W.roar;
    const fs = h._fs || (h._fs = { a: 0, v: 0 }); fs.v += ((-(h._vx || 0) * 0.002 * f - up * 0.05 - fs.a) * 36 - fs.v * 4.5) * dt; fs.a += fs.v * dt;
    for (let k = 0; k < 13; k++) {
      const q = (k - 6) / 6, a = -Math.PI / 2 + q * 1.25 + fs.a * (1 + Math.abs(q)) * f + Math.sin(t * 2 + k * 0.8) * 0.025 * (1 + W.flare), len = (31 - Math.abs(q) * 9) * s, r0 = [hd[0] + Math.cos(a) * 5 * s, hd[1] - 7 * s + Math.sin(a) * 3 * s];
      const ca = Math.cos(a), sa = Math.sin(a), n = Math.ceil(len * 2), wv = 3.6 * s;
      for (let i = 0; i <= n; i++) { const v = i / n, w = wv * Math.sin(Math.min(1, v * 1.15 + 0.08) * Math.PI * 0.62) * (1 - v * 0.35), px = r0[0] + ca * len * v, py = r0[1] + sa * len * v;
        for (let qq = -w; qq <= w; qq += 0.5) { const uu = qq / Math.max(0.5, w), xx = px - sa * qq, yy = py + ca * qq; let c;
          if (Math.abs(uu) < 0.18) c = v < 0.85 ? FEA[1] : FEA[0];                               // the shaft
          else if (v > 0.82) c = FEA[1];                                                         // the dark tip
          else if (Math.abs(uu) > 0.78) c = FEA[2];
          else c = R(FEA, 0.75 - uu * 0.2 * (ca > 0 ? 1 : -1) - v * 0.25 - (k % 2) * 0.08, xx, yy, 0.6);
          if (v > 0.45 && v < 0.55 && Math.abs(uu) > 0.3) c = RED[2];                            // a red band across each
          B.put(xx, yy, c); } }
    }
    // the neck: thick, lava
    segT(B, P(chX, chestY + 8), P(hx, hy - 4), 7 * s, 6 * s, (x, y, u, a, q, l) => flesh(a + 900, q * 1.4, l, x, y, 5));
    // the face: red, broad, the brow heavy; features drawn in its own coordinates (a touch turned toward his facing)
    const fx0 = hd[0], fy0 = hd[1], frx = 8.2 * s, fry = 10 * s;
    for (let yy = -fry; yy <= fry + 1; yy += 0.5) for (let xx = -frx; xx <= frx; xx += 0.5) {
      const nx = xx / frx, ny = yy / fry, q = nx * nx * (ny > 0.3 ? 1 + (ny - 0.3) * 0.6 : 1) + ny * ny; if (q > 1) continue;
      const lx = nx * 8 * f - 0.8, ly = ny * 10, x = fx0 + xx, y = fy0 + yy;      // lx: face-space, positive toward his facing
      let l = 0.62 - nx * 0.25 - ny * 0.18 - q * 0.22;
      if (ly > -3.8 && ly < -2.2) l += 0.16;                     // the brow ridge catches the light
      if (ly >= -2.2 && ly < 0.2) l -= 0.22;                     // the deep sockets under it
      if (Math.abs(lx) < 1.2 && ly > -1 && ly < 3.5) l += lx < 0 ? 0.18 : -0.05;   // the nose
      if (ly > 3.5 && ly < 4.6 && Math.abs(lx) < 2.4) l -= 0.25; // under the nose
      if (Math.abs(lx) > 4 && ly > 1 && ly < 3) l += 0.08;       // the cheekbones
      B.put(x, y, R(FACE, l, x, y, 0.6));
    }
    const FX = (lx) => fx0 + (lx + 0.8) * f * s, FY = (ly) => fy0 + ly * s;
    // hair: black under the band
    for (let xx = -7; xx <= 7; xx += 0.5) for (let yy = -9.6; yy <= -7.5 + Math.abs(xx) * 0.05; yy += 0.5) if ((xx / 8.2) ** 2 + (yy / 10) ** 2 <= 1) B.put(FX(xx), FY(yy), yy < -9 ? [26, 18, 18] : [12, 8, 10]);
    // stern brows (inner ends low), the eyes burning teal, teal paint under them
    for (const sd of [-1, 1]) {
      for (let k = 0; k <= 4; k++) { B.put(FX(sd * (1.5 + k)), FY(-3.4 + (4 - k) * 0.22 - k * 0.05), SEAM[0]); B.put(FX(sd * (1.5 + k)), FY(-4.2 + (4 - k) * 0.22), FACE[1]); }
      const ex = sd * 3.4; for (let k = -1.5; k <= 1.5; k += 0.5) { B.put(FX(ex + k), FY(-1.2), Math.abs(k) < 0.8 ? TEAL[4] : TEAL[3]); B.put(FX(ex + k), FY(-0.5), TEAL[2]); }
      for (const px of [ex - 1, ex + 1]) for (let yy = 1; yy <= 5 - Math.abs(px - ex); yy += 0.5) B.put(FX(px), FY(yy), yy < 2 ? TEAL[2] : TEAL[1]);
    }
    // the mouth: a hard line, or open in a roar (dark, the teeth showing)
    const mo = roar * 3.6;
    for (let yy = 0; yy <= Math.max(1, mo); yy += 0.5) for (let xx = -2.8; xx <= 2.8; xx += 0.5) { if (mo > 1 && (xx / 2.8) ** 2 + ((yy - mo / 2) / (mo / 2 + 0.4)) ** 2 > 1) continue; B.put(FX(xx), FY(6 + yy), mo > 1 ? (yy < 0.6 ? [236, 224, 200] : yy > mo - 0.6 ? [190, 176, 150] : [40, 6, 6]) : SEAM[0]); }
    // the band: red and gold triangles, a gold boss with a teal stone at the front
    for (let xx = -8.5; xx <= 8.5; xx += 0.5) for (let yy = -8.6; yy <= -5.6; yy += 0.5) { if ((xx / 8.6) ** 2 + (yy / 10.3) ** 2 > 1) continue; const tri = Math.abs(((xx + 20) % 3) - 1.5) * 2 > (yy + 8.6); B.put(FX(xx), FY(yy), yy < -8.1 || yy > -6 ? GOLD[1] : tri ? R(GOLD, 0.7 - xx * 0.03, FX(xx), FY(yy)) : R(RED, 0.6 - xx * 0.03, FX(xx), FY(yy))); }
    RS.disc(B, [FX(0), FY(-7.1)], 2.4 * s, 2.2 * s, GOLD, 0.15, true); B.put(FX(0), FY(-7.1), TEAL[3]); B.put(FX(-0.5), FY(-7.6), TEAL[4]);
    // ---- the collar across the chest: basalt plates, the glyphs burning in them
    const col = (q) => { const lx = q * 22, ly = chestY + 10 - (1 - q * q) * 5; return [lx, ly]; };
    const cpts = []; for (let q = -1; q <= 1.001; q += 0.2) { const [lx, ly] = col(q); cpts.push(P(chX + lx, ly + 2.5)); } for (let q = 1; q >= -1.001; q -= 0.2) { const [lx, ly] = col(q); cpts.push(P(chX + lx * 0.98, ly - 4)); }
    RS.poly(B, cpts, (x, y) => basalt(x - C + 1000, y - base, 0.62 - (x - X(chX)) / s * 0.012, x, y, false));
    { const [lx0, ly0] = col(-0.62); glyphs(B, X(chX + lx0 * f), Y(ly0 - 0.2), 6, Math.atan2(-(col(0.62)[1] - ly0) * 0.1, 1) * 0, glow, 0); }
    // ---- the arms: both hands to the spear's grips; lava upper arms, basalt bracers with glyphs; pauldrons over
    const th = W.th, dir = [Math.cos(th) * f, Math.sin(th)], ctr = P(W.cx + chX * 0.5, W.cy);
    const gA = [ctr[0] + dir[0] * 13 * s, ctr[1] + dir[1] * 13 * s], gB = [ctr[0] - dir[0] * 13 * s, ctr[1] - dir[1] * 13 * s];
    const shN = P(chX + 24, chestY + 6), shF = P(chX - 24, chestY + 6);
    // which grip each hand takes: the near (facing-side) hand the one further toward his facing
    let hN = (gA[0] - gB[0]) * f > 0 ? gA : gB, hF = hN === gA ? gB : gA;
    if (!W.hold) { const ra = W.reach, fw = [Math.cos(th) * f, Math.sin(th)]; hN = [shN[0] + fw[0] * 44 * s * (0.4 + 0.6 * ra), shN[1] + fw[1] * 44 * s * (0.4 + 0.6 * ra) + 6 * s]; hF = P(chX - 16, chestY - 18); }
    const arms = [[shF, hF, -1], [shN, hN, 1]].map(([sh, hand, sd]) => ({ sh, hand, sd, el: ik(sh, hand, 24 * s, 24 * s, [sh[0] + sd * f * 30 * s, sh[1] + 16 * s]) }));
    const armDraw = (A) => {
      const { sh, el, hand, sd } = A, lit = sd * f < 0 ? 0.08 : -0.04;
      segT(B, sh, el, 8.5 * s, 7 * s, (x, y, u, a, q, l) => flesh(a + 1200 + sd * 80, q * 1.4, l + lit, x, y, 5.5));
      segT(B, el, hand, 7 * s, 6 * s, (x, y, u, a, q, l) => flesh(a + 1400 + sd * 80, q * 1.4, l + lit, x, y, 5));
      // the bracer: wider than the arm, its glyph row along it
      const b0 = [el[0] + (hand[0] - el[0]) * 0.2, el[1] + (hand[1] - el[1]) * 0.2], b1 = [el[0] + (hand[0] - el[0]) * 0.82, el[1] + (hand[1] - el[1]) * 0.82];
      segT(B, b0, b1, 8 * s, 7.2 * s, (x, y, u, a, q, l) => basalt(a + sd * 77, q * 2, l + lit + 0.05, x, y, false));
      const ang = Math.atan2(b1[1] - b0[1], b1[0] - b0[0]); glyphs(B, b0[0] + (b1[0] - b0[0]) * 0.15 - Math.sin(ang) * 2, b0[1] + (b1[1] - b0[1]) * 0.15 + Math.cos(ang) * -2, 3, ang, glow, sd > 0 ? 2 : 4);
    };
    for (const A of arms) armDraw(A);
    // the pauldrons: a heap of rock plates on each shoulder, two horns rising
    for (const sd of [-1, 1]) {
      const c0 = P(chX + sd * 26, chestY + 9), lit = sd * f < 0 ? 0.1 : -0.06;
      const pts = []; for (let k = 0; k < 10; k++) { const a = Math.PI + (k / 9) * Math.PI * 1.15 - 0.08, rr = (k % 2 ? 11.5 : 12.5) * s; pts.push([c0[0] + Math.cos(a) * rr * 1.08 * (sd * f), c0[1] + Math.sin(a) * rr * 0.85 + 4 * s]); }
      pts.push([c0[0] + sd * f * 8 * s, c0[1] + 9 * s], [c0[0] - sd * f * 9 * s, c0[1] + 7 * s]);
      RS.poly(B, pts, (x, y) => { const dx = (x - c0[0]) / (12 * s), dy = (y - c0[1]) / (10 * s); return basalt(x - c0[0] + sd * 500, y - c0[1], 0.66 + lit - dx * 0.22 - dy * 0.3 - (dx * dx + dy * dy) * 0.18, x, y, true); });
      for (const [ox, len, lean2] of [[-4, 15, -0.35], [5, 11, 0.25]]) { const r0 = [c0[0] + ox * s * sd * f, c0[1] - 6 * s], a = -Math.PI / 2 + (lean2 + sd * 0.35) * f * sd * 0 + sd * f * (0.35 + lean2 * 0.5), tip = [r0[0] + Math.cos(a) * len * s, r0[1] + Math.sin(a) * len * s]; RS.seg(B, r0, tip, 3.6 * s, 0.6, BAS, 0.06 + lit); RS.line(B, [r0[0] - 1, r0[1]], [tip[0] - 0.5, tip[1] + 1], BAS[5]); }
    }
    // ---- the spear: koa, cord, a crossguard of stone and a long blade of ice at each end
    const spearDraw = (c, d, held) => {
      const half = 42 * s;
      for (let i = -half; i <= half; i += 0.5) { const px = c[0] + d[0] * i, py = c[1] + d[1] * i, bind = Math.abs(Math.abs(i) - 38 * s) < 3 * s;
        for (let q = -1.6; q <= 1.6; q += 0.5) { const xx = px - d[1] * q, yy = py + d[0] * q, lit = 0.55 - q * 0.22 * (d[0] >= 0 ? 1 : -1) - Math.abs(q) * 0.15;
          B.put(xx, yy, bind ? (((Math.round(i * 2) & 3) < 2) ? GOLD[1] : GOLD[3]) : (Math.round(i) % 9 === 0 ? KOA[1] : R(KOA, lit, xx, yy, 0.5))); } }
      for (const e2 of [1, -1]) {
        const r0 = [c[0] + d[0] * half * e2, c[1] + d[1] * half * e2], dd = [d[0] * e2, d[1] * e2], Lb = 20 * s;
        // a stone crossguard
        for (let q = -4 * s; q <= 4 * s; q += 0.5) for (let j = 0; j < 2; j++) B.put(r0[0] - dd[1] * q + dd[0] * j, r0[1] + dd[0] * q + dd[1] * j, BAS[q < 0 ? 4 : 2]);
        // the blade: a long leaf of ice, a bright ridge down its middle, the lit half pale, the far half deep blue
        for (let i = 0; i <= Lb * 2; i++) { const v = i / (Lb * 2), w = 5.2 * s * Math.sin(Math.min(1, v * 1.5 + 0.12) * Math.PI * 0.62) * (1 - v * 0.6), px = r0[0] + dd[0] * (i / 2 + 2), py = r0[1] + dd[1] * (i / 2 + 2);
          for (let q = -w; q <= w; q += 0.5) { const uu = q / Math.max(0.5, w), xx = px - dd[1] * q, yy = py + dd[0] * q, litSide = (-dd[1] * q * -0.6 + dd[0] * q * -0.8) > 0;
            let c2 = Math.abs(uu) < 0.14 ? ICE[5] : Math.abs(uu) > 0.82 ? ICE[litSide ? 2 : 0] : litSide ? R(ICE, 0.72 - Math.abs(uu) * 0.2, xx, yy, 0.5) : R(ICE, 0.36 - Math.abs(uu) * 0.15, xx, yy, 0.5);
            if (((i * 3 + Math.round(q * 2) * 7) % 23) === 0) c2 = ICE[4];          // a frost fleck inside
            B.put(xx, yy, c2); } }
      }
      return half + 22 * s;
    };
    const reachS = W.hold ? spearDraw(ctr, dir, true) : 0;
    // the hands over the shaft: big fists, knuckles cut by seams
    for (const A of arms) { const hd2 = A.hand; RS.disc(B, hd2, 5.6 * s, 5 * s, LAVA, 0.05, true); for (let k = -1; k <= 1; k++) B.put(hd2[0] + k * 2 * s, hd2[1] - 2 * s, SEAM[1]); B.put(hd2[0] - 2 * s, hd2[1] - 3 * s, LAVA[6]); }
    // ---- while weak he is half smoke: the crust thins away into the dark (the seams, eyes and glyphs stay burning)
    if (smoke > 0.05) {
      const d = B.d, Wd = B.S;
      for (let i = 0; i < d.length; i++) { const o2 = d[i]; if (!(o2 >>> 24)) continue; const r0 = o2 & 255, g0 = (o2 >> 8) & 255, b0 = (o2 >> 16) & 255, hot = r0 > 230 || g0 > 190 || b0 > 200; if (hot) continue;
        const x = i % Wd, y = (i / Wd) | 0, n = K.noise(x / 9, y / 9 - t * 0.7) * 0.75 + K.noise(x / 3.5, y / 3.5 + t) * 0.25; if (n < smoke * 0.72) d[i] = 0; else if (n < smoke * 0.72 + 0.06) d[i] = 0xff000000 | (Math.round(b0 * 0.35) << 16) | (Math.round(g0 * 0.3) << 8) | Math.round(r0 * 0.35); }
    }
    outline(B);
    return { ctr, dir, reachS, hd, base };
  }

  // ---- the draw (the fight passes the entity; cutscenes pass only form/alpha/scale)
  const prevDrawKu = Gods.drawKu;
  Gods.drawKu = function (ctx, x, y, t, o) {
    o = o || {}; const e = o.e || HOLD, form = o.form ?? 0.2, s = (o.scale || 1) * 0.95, al = o.alpha ?? 1, f = e.face || o.face || 1;
    const dt = clamp(t - (e._kt === undefined ? t : e._kt), 0, 0.05); e._kt = t;
    if (!o.e) { e.face = f; e.state = o.pose || ""; e.st = o.u || 0; }
    const vx = (x + (o.wx || 0) - (e._kx === undefined ? x : e._kx)) / Math.max(1e-3, dt || 1 / 60); e._kx = x + (o.wx || 0); if (dt > 0) e._vx = (e._vx || 0) + (clamp(vx, -300, 300) - (e._vx || 0)) * Math.min(1, dt * 6);
    const W = pose(e, e, t, dt || 1 / 60, o.e ? null : o);
    const stage = o.stage || (form >= 0.99 ? 3 : form > 0.6 ? 2 : 1);
    const Wd = Math.ceil(230 * s), Hh = Math.ceil(250 * s), B = RS.buf(e, "_kub" + Math.round(s * 20), Wd, Hh); B.clear(); B.fl = !!o.fl;
    // the shadow, and the floor lit by his heat
    ctx.save(); ctx.globalAlpha = al;
    ctx.fillStyle = "rgba(8,4,4,0.45)"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y + (o.z || 0)), 34 * s, 8 * s, 0, 0, TAU); ctx.fill();
    const pts = paint(B, e, t, dt || 1 / 60, W, f, s, form, stage, !!o.moving, o.gp || 0);
    B.draw(ctx, x, y - Hh / 2 + 10);
    ctx.restore();
    const sx = (p) => x + p[0] - B.C, sy = (p) => y - Hh / 2 + 10 + p[1] - B.H / 2;
    // lightning living in the blades: short forked arcs crawling off the tips, re-cut every few frames
    if (W.hold && al > 0.3) {
      const seed = Math.floor(t * 14), n = W.glyph > 0.8 ? 2 : 1;
      for (const e2 of [1, -1]) { const tip = [sx(pts.ctr) + pts.dir[0] * pts.reachS * e2, sy(pts.ctr) + pts.dir[1] * pts.reachS * e2];
        for (let k = 0; k < n; k++) { if (H2(k, seed + (e2 > 0 ? 0 : 99), 41) < 0.5) continue; const back = (H2(k, seed, 42) * 4) * s, bx = tip[0] - pts.dir[0] * back * e2, by = tip[1] - pts.dir[1] * back * e2, a = Math.atan2(pts.dir[1] * e2, pts.dir[0] * e2) + (H2(k, seed, 43) - 0.5) * 2.6, L = (8 + H2(k, seed, 44) * 12) * s; bolt(ctx, bx, by, bx + Math.cos(a) * L, by + Math.sin(a) * L, seed * 7 + k + (e2 > 0 ? 0 : 50), { forks: 1, depth: 3, jag: 0.6, a: al * 0.9 }); } }
    }
    if (o.g) {
      L0.glow(o.g, x, y - 80 * s, 90 * s, "255,110,40", (0.22 + form * 0.18) * al);
      L0.glow(o.g, sx(pts.hd), sy(pts.hd), 16 * s, "110,240,240", 0.5 * al);
      if (W.hold) for (const e2 of [1, -1]) L0.glow(o.g, sx(pts.ctr) + pts.dir[0] * 52 * s * e2, sy(pts.ctr) + pts.dir[1] * 52 * s * e2, 18 * s, "140,200,255", 0.28 * al);
    }
    // smoke drifting off him while he is half smoke: thin wisps, not balls
    if (form < 0.6 && Math.random() < 0.5 && window.Combat) Combat.addPart({ kind: "puff", pal: "smoke", x: x + (o.wx || 0) + (Math.random() - 0.5) * 50 * s, y: y + (o.wy || 0) - 20 * s - Math.random() * 100 * s, vx: (Math.random() - 0.5) * 8, vy: -22, g: -10, drag: 1.5, life: 1.2, size: 1, grow: 2.5, a: 0.4 * (1 - form) });
    return pts;
  };
  Gods.drawKuOld = prevDrawKu;

  // ---- the fight's draw: his pose from his state; the thrown spear in flight
  E.DRAW.ku = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + (introY || 0)), z = e.z || 0;
    if (e._mx !== undefined) { const sp = Math.hypot(e.x - e._mx, e.y - e._my); if (sp > 0.05) e._gpp = ((e._gpp || 0) + sp / 46) % 1; e._mov = sp > 0.05; } e._mx = e.x; e._my = e.y;
    Gods.drawKu(ctx, x, y - z, t, { e, form: e.form, scale: (e.sc || 1) * 0.9, g, alpha: fl ? 0.55 : 1, fl, stage: e.stage, moving: e._mov, gp: e._gpp || 0, wx: e.x - x, wy: e.y - y, z });
    if (e.spear) {
      // the spear in flight: the same spear, turned along its line, lightning crawling the length of it
      const sp = e.spear, cx = e.x + Math.cos(sp.a) * sp.d - ox, cy = e.y + Math.sin(sp.a) * sp.d * 0.8 - oy - 30, B = RS.buf(e, "_kusp", 120, 120); B.clear();
      const d = [Math.cos(sp.a), Math.sin(sp.a) * 0.8], dl = Math.hypot(d[0], d[1]); d[0] /= dl; d[1] /= dl;
      for (let i = -38; i <= 30; i += 0.5) { const px = 60 + d[0] * i, py = 60 + d[1] * i; for (let q = -1.5; q <= 1.5; q += 0.5) B.put(px - d[1] * q, py + d[0] * q, Math.round(i) % 9 === 0 ? KOA[1] : KOA[q < 0 ? 3 : 2]); }
      for (let i = 0; i <= 44; i++) { const v = i / 44, w = 5 * Math.sin(Math.min(1, v * 1.5 + 0.12) * Math.PI * 0.62) * (1 - v * 0.6), px = 60 + d[0] * (32 + i / 2), py = 60 + d[1] * (32 + i / 2); for (let q = -w; q <= w; q += 0.5) B.put(px - d[1] * q, py + d[0] * q, Math.abs(q) < 0.6 ? ICE[5] : q < 0 ? ICE[3] : ICE[1]); }
      outline(B); B.draw(ctx, cx, cy);
      const seed = Math.floor(t * 16); for (let k = 0; k < 3; k++) { const a0 = -30 + H2(k, seed, 51) * 70, bx = cx + d[0] * a0, by = cy + d[1] * a0, a = H2(k, seed, 52) * TAU; bolt(ctx, bx, by, bx + Math.cos(a) * 12, by + Math.sin(a) * 10, seed + k * 13, { forks: 1, depth: 3 }); }
      if (g) L0.glow(g, cx, cy, 40, "150,210,255", 0.7);
    }
    if (["thrustW", "boltW", "cryW", "stampW", "throwW", "sweepW", "rainW", "lightningW"].includes(e.state) && E.lib.telegraph) E.lib.telegraph(ctx, x, y - z - 175 * (e.sc || 1) * 0.9, t);
  };
  // the guests see his aim too (his spear points at the same hero)
  if (E.NET.ku) { const ser0 = E.NET.ku.ser, app0 = E.NET.ku.app; E.NET.ku.ser = (q, o) => { ser0(q, o); if (q.aim !== undefined) o.am = Math.round(q.aim * 100) / 100; }; E.NET.ku.app = (e, o) => { app0(e, o); if (o.am !== undefined) e.aim = o.am; }; }

  // ================================================================== his attacks
  const VX = window.VFX;
  // the bolt from the dark onto where you stand: first the ground goes dark and sparks crawl in a ring, then the
  // strike (a white-hot forked column, two frames of it fat), the scorch and a blue shock ring, sparks thrown
  E.FX.bolt = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0 || r.t > 0.15) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(r.dmg, r.x, r.y, "lightning")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const X = Math.round(r.x - ox), Y = Math.round(r.y - oy), sd = ((r.x * 13 + r.y * 7) | 0) % 97;
      if (r.t < 0) {
        const k = clamp(1 + r.t / 0.7, 0, 1);
        for (let yy = -r.R * 0.55; yy <= r.R * 0.55; yy++) for (let xx = -r.R; xx <= r.R; xx++) { const q = (xx / r.R) ** 2 + (yy / (r.R * 0.55)) ** 2; if (q > k || BL(xx, yy) + 0.5 > 0.55 - q * 0.4) continue; ctx.fillStyle = "rgba(10,16,40,0.55)"; ctx.fillRect(X + xx, Y + yy, 1, 1); }
        const seed = Math.floor(t * 12); for (let j = 0; j < 3; j++) { const a = H2(j, seed, sd) * TAU, a2 = a + 0.7; bolt(ctx, X + Math.cos(a) * r.R * k, Y + Math.sin(a) * r.R * 0.55 * k, X + Math.cos(a2) * r.R * k, Y + Math.sin(a2) * r.R * 0.55 * k, seed + j * 5, { forks: 0, depth: 3, jag: 0.5, a: 0.5 + 0.5 * k }); }
        return;
      }
      const u = r.t / r.dur, seed = Math.floor(t * 20) + sd;
      if (!r.burst) { r.burst = 1; for (let k = 0; k < 14; k++) { const a = Math.random() * TAU, sp = 60 + Math.random() * 140; Combat.addPart({ x: r.x, y: r.y - 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - 80, g: 300, drag: 1, life: 0.3 + Math.random() * 0.3, col: k % 3 ? "#9ad8ff" : "#ffffff", size: 1 }); } if (VX) VX.billow(r.x, r.y - 4, 4, "smoke", { r: 8, sp: 26, rise: 24, size: 1.5, grow: 3, life: 0.8, a: 0.5 }); }
      if (VX) VX.cracks(ctx, X, Y, r.R * 1.1, Math.min(1, r.t / r.dur), ["#08060c", "#141220", "#24203a", "#3c3a5a"], sd, 7, [120, 200, 255]);
      if (u < 0.75) bolt(ctx, X + (H2(1, seed, 3) - 0.5) * 30, Y - 230, X, Y, seed, { w: u < 0.16 ? 3 : 1, forks: 4, depth: 6, jag: 0.38, a: 1 - Math.max(0, u - 0.4) * 2.5 });
      if (VX) VX.shock(ctx, X, Y, r.R * 1.6, u, ["#0e1c48", "#2c5ab4", "#9ad8ff", "#ffffff"], sd, 0.55);
    },
    glow(g, r, ox, oy) { if (r.t > 0) L0.glow(g, r.x - ox, r.y - oy, 70, "160,210,255", 0.8 * (1 - r.t / r.dur)); else L0.glow(g, r.x - ox, r.y - oy, r.R, "120,170,255", 0.2 * (1 + r.t / 0.7)); },
  };
  // the thrust's lance: lightning driven out along the spear's line, nearly straight, its forks clawing outward;
  // a wedge of white at its root that fades first
  E.FX.spearline = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t > 0.25) return; const dx = q.x - r.x, dy = q.y - 10 - r.y, along = dx * Math.cos(r.x2) + dy * Math.sin(r.x2), across = -dx * Math.sin(r.x2) + dy * Math.cos(r.x2); if (along > 0 && along < r.R && Math.abs(across) < 16 && q._api.hurt(r.dmg, q.x, q.y, "spear")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const u = r.t / r.dur, X = r.x - ox, Y = r.y - oy, ca = Math.cos(r.x2), sa = Math.sin(r.x2), reach = r.R * Math.min(1, r.t / 0.06), seed = Math.floor(t * 22);
      bolt(ctx, X + ca * 20, Y + sa * 20, X + ca * reach, Y + sa * reach, seed, { w: u < 0.3 ? 3 : 1, forks: 5, depth: 6, jag: 0.16, a: 1 - u * 0.9 });
      if (u < 0.35) { const k = 1 - u / 0.35; ctx.globalAlpha = k; ctx.fillStyle = "#e8f8ff"; for (let i = 0; i < 26; i++) { const w = (1 - i / 26) * 5 * k; for (let q = -w; q <= w; q++) ctx.fillRect(Math.round(X + ca * (20 + i) - sa * q), Math.round(Y + sa * (20 + i) + ca * q), 1, 1); } ctx.globalAlpha = 1; }
    },
    glow(g, r, ox, oy) { L0.glow(g, r.x - ox + Math.cos(r.x2) * r.R / 2, r.y - oy + Math.sin(r.x2) * r.R / 2, r.R / 2, "150,210,255", 0.55 * (1 - r.t / r.dur)); },
  };
  // the fissure from his stamp: the floor tears open along a ragged line racing outward; inside it molten rock (a
  // white-gold thread in an orange channel between dark lips), flames licking up out of it; then it crusts over
  E.FX.fissure = {
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (r.t < 0 || t - (r.hitT[key] ?? -9) < 0.7) return; const reach = r.R * Math.min(1, r.t / 0.4), dx = q.x - r.x, dy = q.y - r.y, along = dx * Math.cos(r.x2) + dy * Math.sin(r.x2), across = -dx * Math.sin(r.x2) + dy * Math.cos(r.x2); if (along > 0 && along < reach && Math.abs(across) < 10 && q._api.hurt(r.dmg, q.x, q.y, "flames")) { r.hitT[key] = t; E.burn && E.burn(q, 2); } },
    draw(ctx, r, ox, oy, t) {
      const ca = Math.cos(r.x2), sa = Math.sin(r.x2), sd = ((r.x * 3 + r.y + r.x2 * 100) | 0) % 89;
      if (r.t < 0) { const k = 1 + r.t / 0.3; ctx.fillStyle = "rgba(20,8,4,0.6)"; for (let s = 0; s < r.R * 0.35 * k; s += 1) ctx.fillRect(Math.round(r.x - ox + ca * s + (H2(s >> 2, sd, 1) - 0.5) * 3), Math.round(r.y - oy + sa * s), 1, 1); return; }
      const u = r.t / r.dur, reach = r.R * Math.min(1, r.t / 0.4), cool = clamp((u - 0.6) / 0.4, 0, 1);
      for (let s = 0; s < reach; s += 1) {
        const wob = (H2(s >> 3, sd, 2) - 0.5) * 6 + Math.sin(s * 0.15 + sd) * 2, X = r.x - ox + ca * s - sa * wob, Y = r.y - oy + sa * s + ca * wob * 0.6, w = (1.5 + Math.sin(s * 0.21 + sd) * 0.8 + H2(s >> 2, sd, 3)) * (1 - s / r.R * 0.4);
        for (let q = -w - 1; q <= w + 1; q += 1) { const a = Math.abs(q) / (w + 1); const c = a > 0.8 ? "#1a0c08" : cool > 0.5 ? (a < 0.3 && BL(s, q) > 0.2 - cool ? "#5a1a08" : "#2a140c") : a < 0.3 ? (K.noise(s / 6, t * 3) > 0.45 ? "#fff0b0" : "#ffc860") : a < 0.6 ? "#f07a1e" : "#a8300c"; ctx.fillStyle = c; ctx.fillRect(Math.round(X - sa * q), Math.round(Y + ca * q * 0.6), 1, 1); }
        if (VX && cool < 0.4 && s % 14 === 7) VX.flame(ctx, X, Y, 5, (10 + H2(s, sd, 4) * 10) * (1 - cool * 2.5), VX.FIRE, t, sd + s, 2);
      }
    },
    glow(g, r, ox, oy) { if (r.t > 0 && r.t < r.dur * 0.7) L0.glow(g, r.x - ox + Math.cos(r.x2) * r.R / 2, r.y - oy + Math.sin(r.x2) * r.R / 2, r.R / 2, "255,140,60", 0.35); },
  };
  // lightning that walks: a ball of it rolling across the floor (a white core in a blue sheath), arcs stabbing down
  // from it into the floor round it, a trail of scorch behind it
  E.FX.walker = {
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (r.t < 0 || t - (r.hitT[key] ?? -9) < 0.6) return; if (Math.hypot(q.x - (r.px || r.x), q.y - (r.py || r.y)) < 16 && q._api.hurt(r.dmg, q.x, q.y, "lightning")) r.hitT[key] = t; },
    draw(ctx, r, ox, oy, t) {
      if (r.t < 0) return; const s = r.t * 150, a = r.x2 + Math.sin(r.t * 2 + r.x) * 0.8; r.px = r.x + Math.cos(a) * s; r.py = r.y + Math.sin(a) * s * 0.8;
      const tr = r.trail || (r.trail = []); if (!tr.length || Math.hypot(tr[tr.length - 1][0] - r.px, tr[tr.length - 1][1] - r.py) > 5) tr.push([r.px, r.py, r.t]);
      for (const [x, y, t0] of tr) { const age = r.t - t0, k = 1 - age / 1.5; if (k <= 0) continue; ctx.globalAlpha = k * 0.7; ctx.fillStyle = "#0c0a10"; ctx.fillRect(Math.round(x - ox) - 2, Math.round(y - oy) - 1, 4, 2); ctx.fillStyle = "#2c5ab4"; if (age < 0.3) ctx.fillRect(Math.round(x - ox), Math.round(y - oy), 1, 1); }
      ctx.globalAlpha = 1;
      const X = r.px - ox, Y = r.py - oy - 9, seed = Math.floor(t * 18) + ((r.x2 * 100) | 0);
      for (let k = 0; k < 3; k++) { const b = H2(k, seed, 61) * TAU; bolt(ctx, X, Y, X + Math.cos(b) * 14, Y + 9 + Math.abs(Math.sin(b)) * 5, seed + k, { forks: 1, depth: 3, jag: 0.5 }); }
      for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) { const q = (xx * xx + yy * yy) / 16; if (q > 1) continue; ctx.fillStyle = q < 0.2 ? "#ffffff" : q < 0.5 ? "#d8f4ff" : q < 0.8 ? "#7ac4ff" : "#2c5ab4"; ctx.fillRect(Math.round(X + xx), Math.round(Y + yy), 1, 1); }
    },
    glow(g, r, ox, oy) { if (r.px) L0.glow(g, r.px - ox, r.py - oy - 9, 40, "180,220,255", 0.7); },
  };
})();
