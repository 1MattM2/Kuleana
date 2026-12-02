// Folk: how the people and creatures drawn since the Ruins are painted. The same rules the hero's sprite
// follows, applied to bigger, posed figures:
//   - a bold silhouette first (every figure is outlined in the hero's ink, so it reads against any ground);
//   - flat clusters of colour, never noise: each form takes three or four tones of one master-palette ramp,
//     banded by the light (top-left, a little toward the viewer), with no dithering and no stray pixels;
//   - details only where the eye should go (a face, a weapon's edge), hand-placed from small grids;
//   - limbs are tapered capsules on a two-bone rig, each wrapped in ink, so overlaps stay legible.
// A figure is painted into a small pixel buffer each frame (or reused while the frame rate is tight), then
// drawn mirrored for facing left.
(function () {
  const F = (window.Folk = {});
  const INK = PAL.pk(PAL.INK), TAU = Math.PI * 2;
  const L0 = (() => { const l = Math.hypot(-0.55, -0.62, 0.56); return [-0.55 / l, -0.62 / l, 0.56 / l]; })();
  F.INK = INK;
  F.lightOf = (nx, ny, nz) => nx * L0[0] + ny * L0[1] + nz * L0[2];
  // a ramp of the master palette as packed colours, cached
  const RC = {};
  F.ramp = (name) => RC[name] || (RC[name] = PAL.R[name].map((c) => PAL.pk(c)));
  F.pk = PAL.pk;

  F.buf = (w, h) => ({ w, h, d: new Uint32Array(w * h), cv: null, img: null, white: null });
  F.clear = (B) => B.d.fill(0);
  const put = (F.put = (B, x, y, c) => { x |= 0; y |= 0; if (c && x >= 0 && y >= 0 && x < B.w && y < B.h) B.d[y * B.w + x] = c; });
  F.get = (B, x, y) => (x >= 0 && y >= 0 && x < B.w && y < B.h ? B.d[(y | 0) * B.w + (x | 0)] : 0);
  F.rect = (B, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(B, x + i, y + j, c); };

  // the tone of a lit surface: the ramp's base index, one or two up in the light, one or two down in shade.
  // The thresholds are set so a dome gets a broad mid, a lit flank, a small highlight and a shaded rim: the
  // clusters a pixel artist would place, not a smooth gradient.
  F.tone = (ramp, l, base, hiCap) => {
    let i = base + (l > 0.78 ? 2 : l > 0.36 ? 1 : l > -0.18 ? 0 : l > -0.6 ? -1 : -2);
    if (hiCap !== undefined) i = Math.min(i, hiCap);
    return ramp[Math.max(0, Math.min(ramp.length - 1, i))];
  };

  // an ellipse, lit as a dome (or flat), wrapped in ink. o: { flat, ink (false to skip), under, hi, rot }
  F.ell = (B, cx, cy, rx, ry, ramp, base, o) => {
    o = o || {};
    const ink = o.ink === false ? 0 : o.ink || INK, R2 = Math.ceil(Math.max(rx, ry)) + 2, ca = Math.cos(o.rot || 0), sa = Math.sin(o.rot || 0);
    for (let pass = ink ? 0 : 1; pass < 2; pass++) {
      const gx = pass ? 0 : 1;
      for (let y = Math.floor(cy - R2); y <= cy + R2; y++) for (let x = Math.floor(cx - R2); x <= cx + R2; x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = (dx * ca + dy * sa) / (rx + gx), v = (-dx * sa + dy * ca) / (ry + gx), q = u * u + v * v;
        if (q > 1) continue;
        if (o.under && B.d[y * B.w + x] && pass) continue;
        if (!pass) { if (!o.under || !F.get(B, x, y)) put(B, x, y, ink); continue; }
        const c = o.flat ? ramp[base] : F.tone(ramp, F.lightOf(u * 0.9, v * 0.9, Math.sqrt(Math.max(0, 1 - q))), base, o.hi);
        put(B, x, y, c);
      }
    }
  };

  // a tapered capsule from (x0,y0, radius r0) to (x1,y1, radius r1), lit as a cylinder, wrapped in ink
  F.cap = (B, x0, y0, x1, y1, r0, r1, ramp, base, o) => {
    o = o || {};
    const ink = o.ink === false ? 0 : o.ink || INK, dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, m = Math.max(r0, r1) + 2;
    const xa = Math.floor(Math.min(x0, x1) - m), xb = Math.ceil(Math.max(x0, x1) + m), ya = Math.floor(Math.min(y0, y1) - m), yb = Math.ceil(Math.max(y0, y1) + m);
    for (let pass = ink ? 0 : 1; pass < 2; pass++) for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const px = x + 0.5, py = y + 0.5, u = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / L2)), qx = x0 + dx * u, qy = y0 + dy * u, r = r0 + (r1 - r0) * u;
      const ex = px - qx, ey = py - qy, d = Math.hypot(ex, ey);
      if (pass === 0) { if (d <= r + 1) put(B, x, y, ink); continue; }
      if (d > r) continue;
      const k = d / Math.max(0.5, r), nz = Math.sqrt(Math.max(0, 1 - k * k)), nx = d ? (ex / d) * k : 0, ny = d ? (ey / d) * k : 0;
      put(B, x, y, o.flat ? ramp[base] : F.tone(ramp, F.lightOf(nx, ny, nz), base, o.hi));
    }
  };

  // a limb of several capsules: all inked first, then all filled, so the joints don't show seams.
  // pts: [[x,y], ...], rad: a radius per point
  F.limb = (B, pts, rad, ramp, base, o) => {
    o = o || {};
    for (let i = 0; i + 1 < pts.length; i++) F.cap(B, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], rad[i] + 1, rad[i + 1] + 1, [o.ink || INK], 0, { ink: false, flat: true });
    for (let i = 0; i + 1 < pts.length; i++) F.cap(B, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], rad[i], rad[i + 1], ramp, base, { ink: false, hi: o.hi });
  };
  // a filled polygon (flat), optionally inked round its edge
  F.poly = (B, pts, c, ink) => {
    let ya = 1e9, yb = -1e9; for (const p of pts) { ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
    const rows = [];
    for (let y = Math.floor(ya); y <= Math.ceil(yb); y++) {
      const yy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
      xs.sort((p, q) => p - q); rows.push([y, xs]);
    }
    if (ink) for (const [y, xs] of rows) for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]) - 1; x <= Math.round(xs[i + 1]); x++) { put(B, x, y - 1, ink); put(B, x, y + 1, ink); put(B, x, y, ink); }
    for (const [y, xs] of rows) for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) put(B, x, y, typeof c === "function" ? c(x, y) : c);
  };
  // a line of width w (1 or more)
  F.line = (B, x0, y0, x1, y1, c, w) => {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) + 1;
    for (let k = 0; k <= n; k++) { const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n; if (!w || w <= 1) put(B, Math.round(x), Math.round(y), c); else F.rect(B, Math.round(x - w / 2), Math.round(y - w / 2), w, w, c); }
  };
  // a hand-made grid: rows of characters, each mapped to a packed colour ('.' or a missing key is clear)
  F.grid = (B, rows, map, x0, y0, flipX) => {
    const w = rows[0].length;
    for (let y = 0; y < rows.length; y++) for (let x = 0; x < w; x++) { const c = map[rows[y][x]]; if (c) put(B, x0 + (flipX ? w - 1 - x : x), y0 + y, c); }
  };
  // the elbow (or knee) of a two-bone limb from s to h with bone lengths a, b; bend +1/-1 picks the side
  F.ik = (sx, sy, hx, hy, a, b, bend) => {
    let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 0.001; const dm = Math.min(d, a + b - 0.01);
    const ca = (a * a + dm * dm - b * b) / (2 * a * dm), ang = Math.atan2(dy, dx) + bend * Math.acos(Math.max(-1, Math.min(1, ca)));
    return [sx + Math.cos(ang) * a, sy + Math.sin(ang) * a, sx + (dx / d) * dm, sy + (dy / d) * dm];
  };
  // the figure's silhouette: one pixel of ink round everything
  F.outline = (B, ink) => {
    const { w, h, d } = B, add = []; ink = ink || INK;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (d[y * w + x]) continue; if ((x > 0 && d[y * w + x - 1]) || (x < w - 1 && d[y * w + x + 1]) || (y > 0 && d[(y - 1) * w + x]) || (y < h - 1 && d[(y + 1) * w + x])) add.push(y * w + x); }
    for (const i of add) d[i] = ink;
  };
  // to a canvas (and a white one for the hit flash)
  F.commit = (B) => {
    if (!B.cv) { B.cv = document.createElement("canvas"); B.cv.width = B.w; B.cv.height = B.h; B.cx = B.cv.getContext("2d"); B.img = B.cx.createImageData(B.w, B.h); }
    new Uint32Array(B.img.data.buffer).set(B.d); B.cx.putImageData(B.img, 0, 0); B.dirtyWhite = true;
    return B.cv;
  };
  F.whiteOf = (B) => {
    if (!B.white) { B.white = document.createElement("canvas"); B.white.width = B.w; B.white.height = B.h; B.wcx = B.white.getContext("2d"); B.wimg = B.wcx.createImageData(B.w, B.h); }
    if (B.dirtyWhite) { const o = new Uint32Array(B.wimg.data.buffer); for (let i = 0; i < B.d.length; i++) o[i] = B.d[i] ? 0xffffffff : 0; B.wcx.putImageData(B.wimg, 0, 0); B.dirtyWhite = false; }
    return B.white;
  };
  // draw a figure: its buffer is painted by paint(B) in "facing right" space with its feet at (fx, fy), and
  // put on screen at (x, y), mirrored when it faces left. Repaints are skipped while the frame rate is tight.
  F.figure = (e, ctx, x, y, B, fx, fy, face, fl, paint, key) => {
    const slot = key || "_fb";
    const reuse = !fl && e[slot + "ok"] && K.perf.reuse(e);
    if (!reuse) { F.clear(B); paint(B); F.outline(B); F.commit(B); e[slot + "ok"] = 1; }
    const img = fl ? F.whiteOf(B) : B.cv, X = Math.round(x), Y = Math.round(y);
    if (face < 0) { ctx.save(); ctx.translate(X + fx + 1, Y - fy); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); ctx.restore(); }
    else ctx.drawImage(img, X - fx, Y - fy);
  };
  F.shadow = (ctx, x, y, rx, ry, a) => { ctx.fillStyle = `rgba(10,12,16,${a === undefined ? 0.34 : a})`; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, TAU); ctx.fill(); };
  // ease a pose toward its target without a frame ever jumping
  F.ease = (P, T, k, keys) => { for (const q of keys) { const a = P[q], b = T[q]; if (Array.isArray(b)) { for (let i = 0; i < b.length; i++) a[i] += (b[i] - a[i]) * k; } else P[q] = a + (b - a) * k; } };
  F.clone = (T, keys) => { const P = {}; for (const q of keys) P[q] = Array.isArray(T[q]) ? T[q].slice() : T[q]; return P; };
  F.dtOf = (e, t, slot) => { slot = slot || "_ft"; const dt = Math.min(0.05, Math.max(0, t - (e[slot] === undefined ? t : e[slot]))); e[slot] = t; return dt; };
  // a gait driven by the ground covered (feet stay planted while the body passes over them)
  F.gait = (e, dt, stride, slot) => {
    slot = slot || "_g"; const G = e[slot] || (e[slot] = { lx: e.x, ly: e.y, ph: 0, mv: 0, dx: 1, dy: 0 });
    const mx = e.x - G.lx, my = e.y - G.ly, d = Math.hypot(mx, my); G.lx = e.x; G.ly = e.y;
    if (d > 0.02 && d < 40) { G.ph += (Math.PI * d) / stride; G.dx = mx / d; G.dy = my / d; G.mv = Math.min(1, G.mv + dt * 9); } else G.mv = Math.max(0, G.mv - dt * 6);
    return G;
  };
  // the two feet of a gait: { x, y, lift } relative to the hips' ground point, in facing-right space
  F.feet = (G, f, stride, spread, liftH) => {
    const A = (stride / 2) * G.mv, out = [];
    for (let i = 0; i < 2; i++) {
      const p = (((G.ph / Math.PI + i) % 2) + 2) % 2; let s2, lift = 0;
      if (p < 1) s2 = A * (1 - 2 * p); else { const q = p - 1, sm = q * q * (3 - 2 * q); s2 = A * (-1 + 2 * sm); lift = Math.sin(Math.PI * q) * liftH * G.mv; }
      const along = G.dx * f * s2;     // forward in the figure's own facing
      out.push({ x: (i === 0 ? spread : -spread) + along, y: G.dy * s2 * 0.5, lift });
    }
    return out;
  };
})();
