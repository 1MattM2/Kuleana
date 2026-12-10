// The storybook panels of the opening, painted (2026-12-10). Each is baked once as a picture: a sky lit from its one
// light, clouds lit on the side that faces it, layered silhouettes with a rim of light where they turn toward it,
// haze between the layers, a grain of brushwork, and a dithered pixel finish. Over the painting only what lives
// moves: the white fire, the flames, the embers, the glints on the water, the mist. The view drifts slowly across
// the picture while the caption reads.
//   1. THE WHITE FIRE   night sea; the Plasma hangs over it like a second sun, the nine colours turning in it;
//                       clouds lit underneath, a road of light on the swell, two canoes on it, small.
//   2. KŪ               a burning sky; the war god risen to the waist behind the mountains, crested, a spear up;
//                       villages burning along the ridge, a lava river, warriors on the near ridge, spears up at him.
//   3. THE BREAKING     the ancestors in a ring on a cliff, arms up; the fire cracks above them and its pieces arc
//                       away over the great island in their colours; one goes straight up into the stars.
//   4. THE WARD         the volcano asleep under the moon, a red seam of an eye in its smoke; across the water
//                       Kuleana under a dome of woven light; a keeper on the rocks, arms raised.
//   5. THE RAID         night and sea mist; the great hall burning; tiki with torches coming through the mist;
//                       ʻAnāʻanā in the foreground, his bone mask lit by the fire, his staff of skulls.
(function () {
  const TAU = Math.PI * 2, N = (x, y) => K.noise(x, y), Hs = (a, b, c) => K.hash2(a, b, c);
  const BY = (x, y) => PAL.bayer(x & 1023, y & 1023);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const fbm = (x, y, o) => { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < (o || 4); i++) { s += a * N(x * f, y * f); n += a; a *= 0.5; f *= 2.03; } return s / n; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const ramp = (st, v) => { v = clamp(v, 0, 1); let i = 0; while (i < st.length - 2 && v > st[i + 1][0]) i++; const [a, ca] = st[i], [b, cb] = st[i + 1]; return mix(ca, cb, clamp((v - a) / (b - a || 1), 0, 1)); };
  const css = (c, a) => (a === undefined ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);

  // ---------------------------------------------------------------- a painting surface (floats, then the pixel finish)
  function Paint(W, H) {
    const F = new Float32Array(W * H * 3), M = new Uint8Array(W * H);
    const p = {
      W, H,
      get: (x, y) => { const i = ((y | 0) * W + (x | 0)) * 3; return [F[i], F[i + 1], F[i + 2]]; },
      set(x, y, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; F[i] = c[0]; F[i + 1] = c[1]; F[i + 2] = c[2]; },
      blend(x, y, c, a) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return; a = Math.min(1, a); const i = (y * W + x) * 3; F[i] += (c[0] - F[i]) * a; F[i + 1] += (c[1] - F[i + 1]) * a; F[i + 2] += (c[2] - F[i + 2]) * a; },
      add(x, y, c, a) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return; const i = (y * W + x) * 3; F[i] += c[0] * a; F[i + 1] += c[1] * a; F[i + 2] += c[2] * a; },
      fill(fn) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = fn(x, y); if (c) p.set(x, y, c); } },
      // a soft light: added, falling off as the square
      glow(cx, cy, r, c, k, sq) { sq = sq || 1; for (let y = Math.max(0, cy - r * sq | 0); y < Math.min(H, cy + r * sq + 1); y++) for (let x = Math.max(0, cx - r | 0); x < Math.min(W, cx + r + 1); x++) { const d = Math.hypot(x - cx, (y - cy) / sq) / r; if (d < 1) p.add(x, y, c, k * (1 - d) * (1 - d)); } },
      // a silhouette: filled by fn(x, y) (a colour), and a rim of light on the side facing (lx, ly)
      shape(inside, x0, y0, x1, y1, fn, rim) {
        if (typeof fn !== "function") { const c0 = fn; fn = () => c0; }
        M.fill(0); x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(W - 1, x1 | 0); y1 = Math.min(H - 1, y1 | 0);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x + 0.5, y + 0.5)) { M[y * W + x] = 1; p.set(x, y, fn(x, y)); }
        if (rim) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (!M[y * W + x]) continue; for (let k = 1; k <= (rim.w || 1); k++) { const nx = x - Math.round(rim.dx * k), ny = y - Math.round(rim.dy * k); if (nx < 0 || ny < 0 || nx >= W || ny >= H || !M[ny * W + nx]) { p.blend(x, y, rim.c, (rim.a || 0.9) * (1 - (k - 1) / (rim.w || 1))); break; } } }
      },
      poly(pts, fn, rim) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } p.shape((x, y) => inPoly(pts, x, y), x0, y0, x1, y1, fn, rim); },
      // the pixel finish: a grain of brushwork along the strokes, then each channel dithered to a step
      bake(stroke) {
        const [cv, c] = K.canvas(W, H), img = c.createImageData(W, H), d = img.data, st = 9;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 3, o = (y * W + x) * 4, g = stroke ? (N(x * 0.13 + y * 0.02, y * 0.5) - 0.5) * stroke : 0, b = BY(x, y) * st;
          for (let k = 0; k < 3; k++) d[o + k] = clamp(Math.round((F[i + k] + g + b) / st) * st, 0, 255);
          d[o + 3] = 255;
        }
        c.putImageData(img, 0, 0); return cv;
      },
    };
    return p;
  }
  function inPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; }
  // clouds: long banks of fbm, lit on the side that faces the light (the density falls away toward it)
  function cloud(x, y, sx, sy, seed, lx, ly) { const d = fbm(x * sx + seed, y * sy, 5), d2 = fbm((x - lx * 4) * sx + seed, (y - ly * 4) * sy, 5); return [d, clamp((d - d2) * 16 + 0.5, 0, 1)]; }
  // a small standing figure (a person at a distance): arms up or down, a spear perhaps
  function person(p, x, y, s, col, rim, o) {
    o = o || {};
    const pts = [[-1.4, 0], [-1.2, -5], [-2, -6], [-1.6, -8.5], [-0.8, -8.8], [-0.9, -10], [0.9, -10], [0.8, -8.8], [1.6, -8.5], [2, -6], [1.2, -5], [1.4, 0], [0.4, 0], [0, -3.4], [-0.4, 0]];
    p.poly(pts.map(([a, b]) => [x + a * s, y + b * s]), col, rim);
    if (o.arms) for (const sd of [-1, 1]) for (let k = 0; k < 5 * s; k++) p.set(x + sd * (1.4 * s + k * 0.45), y - 8.3 * s - k * 0.9, col);
    if (o.spear) for (let k = 0; k < 16 * s; k++) p.set(x + 1.8 * s + k * 0.25 * o.spear, y - 4 * s - k, k > 14 * s ? [200, 180, 150] : col);
  }

  // a fire, per pixel: tongues rising from a base line (its height along x given by hAt), licked by noise that
  // climbs; hottest at the root. Drawn into a small canvas each frame and laid over the painting.
  const fireC = {};
  function fire(c, key, x0, yb, w, hmax, hAt, t, seed) {
    const H2 = Math.ceil(hmax * 1.4) + 2; let F = fireC[key]; if (!F) { const [cv, cx] = K.canvas(w, H2); F = fireC[key] = { cv, cx, img: cx.createImageData(w, H2) }; F.d = new Uint32Array(F.img.data.buffer); }
    const d = F.d; d.fill(0);
    for (let x = 0; x < w; x++) { const hx = hAt(x / w) * hmax; if (hx <= 0) continue; for (let y = 0; y < H2; y++) {
      const up = (H2 - 1 - y), n = N(x * 0.16 + seed, up * 0.1 - t * 2.6) + N(x * 0.35 + seed * 2, up * 0.22 - t * 4.1) * 0.5, v = 1 - up / (hx * (0.75 + n * 0.7)) + (n - 0.75) * 0.3 + PAL.bayer(x, y) * 0.12;
      if (v < 0.12) continue; const col = v > 0.82 ? 0xffd8f8ff : v > 0.6 ? 0xff70d4ff : v > 0.4 ? 0xff309cff : v > 0.24 ? 0xff1858e8 : 0xb00a1ea0; d[y * w + x] = col;
    } }
    F.cx.putImageData(F.img, 0, 0); c.drawImage(F.cv, Math.round(x0), Math.round(yb - H2 + 1));
  }
  // an edge broken into points (feathers, fringe): n points from a to b, every other pushed out by amp
  const jag = (a, b, n, amp, side) => { const out = []; for (let k = 1; k < n; k++) { const f = k / n, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * side, ny = (b[0] - a[0]) / L * side, o = k % 2 ? amp : 0; out.push([x + nx * o, y + ny * o]); } return out; };

  // ---------------------------------------------------------------- 1. the white fire
  function bakePlasma(W, H) {
    const p = Paint(W, H), fx = W * 0.5, fy = H * 0.33, hz = Math.round(H * 0.64);
    p.fill((x, y) => {
      if (y >= hz) {
        // the sea: dark swell, lit in a road under the fire, crests broken into glints
        const dy = y - hz, dep = dy / (H - hz), base = ramp([[0, [40, 30, 62]], [0.25, [18, 16, 40]], [1, [5, 6, 16]]], dep), road = 6 + dy * 1.2, rw = Math.exp(-(((x - fx) / road) ** 2)), sw = N(x * (0.05 / (1 + dy * 0.05)), dy * 0.42 + 3);
        let c = mix(base, [120, 90, 120], (1 - dep) * 0.25 * (sw > 0.55 ? 1 : 0));
        if (sw > 0.52) c = mix(c, [255, 236, 190], rw * (0.4 + sw * 0.9)); else c = mix(c, [90, 70, 80], rw * 0.4);
        return c;
      }
      const v = y / hz, d = Math.hypot(x - fx, (y - fy) * 1.25), g = Math.max(0, 1 - d / 230);
      let c = ramp([[0, [5, 4, 18]], [0.5, [24, 14, 50]], [0.85, [64, 34, 66]], [1, [110, 60, 70]]], v);
      c = mix(c, [255, 216, 160], g * g * 0.7);
      const [den, lit] = cloud(x, y, 0.009, 0.05, 3, (x - fx) / (d || 1), (y - fy) / (d || 1));
      const cl = sm(0.5, 0.66, den) * sm(0, 0.15, v) * (1 - sm(0.92, 1, v) * 0.6);
      if (cl > 0) c = mix(c, mix([26, 16, 38], [255, 196, 150], lit * Math.min(1, 0.25 + g * 1.4)), cl * 0.9);
      return c;
    });
    // stars where the sky is dark
    for (let k = 0; k < 220; k++) { const x = (Hs(k, 1, 31) * W) | 0, y = (Hs(k, 2, 31) * hz * 0.9) | 0, c = p.get(x, y); if (c[0] + c[1] + c[2] < 150) p.set(x, y, Hs(k, 3, 31) > 0.85 ? [255, 255, 255] : [150, 150, 200]); }
    // the fire's light over everything
    p.glow(fx, fy, 150, [255, 220, 170], 0.55, 1); p.glow(fx, fy, 50, [255, 250, 230], 0.8, 1);
    // a far island on the horizon at left, two canoes on the road of light
    p.poly([[0, hz], [0, hz - 9], [20, hz - 12], [46, hz - 18], [62, hz - 15], [84, hz - 8], [110, hz]], (x, y) => mix([14, 10, 26], [60, 40, 70], (y - hz + 18) / 18 * 0.3), { dx: 1, dy: -1, c: [200, 160, 150], a: 0.5 });
    // two voyaging canoes on the road of light: twin hulls, a crab-claw sail on each, lit along its edge
    for (const [cx, cy, s] of [[fx - 30, hz + 22, 1], [fx + 22, hz + 44, 1.45]]) {
      const ink = [8, 6, 14], rim = { dx: (fx - cx) > 0 ? -1 : 1, dy: 1, c: [255, 226, 180], a: 0.85 };
      p.poly([[cx - 14 * s, cy - 1], [cx - 11 * s, cy + 1.5 * s], [cx + 11 * s, cy + 1.5 * s], [cx + 15 * s, cy - 1.5]], ink);
      p.poly([[cx - 12 * s, cy + 2.5 * s], [cx + 12 * s, cy + 2.5 * s], [cx + 12 * s, cy + 3.2 * s], [cx - 12 * s, cy + 3.2 * s]], ink);
      p.poly([[cx - 0.5 * s, cy - 1], [cx - 7 * s, cy - 11 * s], [cx - 8.5 * s, cy - 17 * s], [cx - 5.5 * s, cy - 15.5 * s], [cx - 2 * s, cy - 14.5 * s], [cx + 2 * s, cy - 15.5 * s], [cx + 6 * s, cy - 18 * s], [cx + 8 * s, cy - 21 * s], [cx + 7.5 * s, cy - 13 * s], [cx + 2 * s, cy - 1.5]], ink, rim);
      for (let k = 0; k < 15 * s; k++) p.set(cx - 0.5 * s + k * 0.05, cy - 1 - k, [30, 22, 34]);
      for (const k of [-6, 6]) p.poly([[cx + k * s - 0.8 * s, cy - 1], [cx + k * s - 0.8 * s, cy - 3.2 * s], [cx + k * s + 0.8 * s, cy - 3.6 * s], [cx + k * s + 0.8 * s, cy - 1]], ink, rim);
    }
    return p.bake(10);
  }
  function drawPlasma(c, W, H, t) {
    const fx = W * 0.5, fy = H * 0.33, R = 15 + Math.sin(t * 1.7) * 0.8;
    // the corona: tongues of white flame round a white core
    for (let a = 0; a < TAU; a += 0.045) {
      const len = R + 4 + N(Math.cos(a) * 2 + t * 0.8, Math.sin(a) * 2 + 9) * 16;
      for (let r = R - 2; r < len; r += 1) { const f = (r - R) / (len - R); c.fillStyle = f < 0.3 ? "#ffffff" : f < 0.65 ? "#fff0c8" : "rgba(255,214,150,0.6)"; c.fillRect(Math.round(fx + Math.cos(a) * r), Math.round(fy + Math.sin(a) * r), 1, 1); }
    }
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(fx, fy, R, 0, TAU); c.fill();
    // the nine colours turning in it
    const EL = [[255, 138, 58], [90, 184, 255], [122, 216, 96], [168, 196, 255], [90, 242, 232], [255, 90, 106], [216, 196, 154], [242, 180, 94], [200, 180, 255]];
    for (let k = 0; k < 9; k++) { const a0 = t * 0.5 + (k / 9) * TAU; for (let j = 0; j < 22; j++) { const a = a0 - j * 0.045, rr = R * 1.3 + Math.sin(t * 1.3 + k * 2) * 4 + j * 0.25; c.fillStyle = css(EL[k], 1 - j / 22); c.fillRect(Math.round(fx + Math.cos(a) * rr), Math.round(fy + Math.sin(a) * rr * 0.85), j < 3 ? 2 : 1, 1); } }
    // glints moving on the road
    const hz = H * 0.64;
    for (let k = 0; k < 40; k++) { const dy = Hs(k, 4, 2) * (H - hz), road = 6 + dy * 1.2, x = fx + (Hs(k, 5, 2) - 0.5) * road * 1.6, on = Math.sin(t * 3 + k * 1.7) > 0.4; if (on) { c.fillStyle = dy < 20 ? "#ffffff" : "#fff0c8"; c.fillRect(Math.round(x), Math.round(hz + dy), 1 + (dy > 40 ? 1 : 0), 1); } }
  }

  // ---------------------------------------------------------------- 2. Kū
  function bakeKu(W, H) {
    const p = Paint(W, H), hz = H * 0.74, cx = W * 0.6;
    p.fill((x, y) => {
      const v = y / hz;
      let c = ramp([[0, [26, 4, 8]], [0.45, [96, 18, 12]], [0.8, [200, 76, 24]], [1, [250, 150, 50]]], v);
      // smoke banks lit from below, by the burning land
      const [den, lit] = cloud(x, y, 0.012, 0.03, 11, 0, 1);
      const cl = sm(0.45, 0.62, den); if (cl > 0) c = mix(c, mix([22, 6, 8], [255, 120, 50], lit * (0.3 + v * 0.7)), cl * 0.92);
      return c;
    });
    // the god: risen to the waist behind the mountains, the feather cloak, the crested helmet, a spear held up
    const U = (a, b) => [cx + a, H * b], RIM = { dx: -1, dy: 1, c: [255, 140, 60], a: 0.85, w: 2 };
    // the feather cloak (ʻahuʻula) falls from the shoulders in a broken edge; the helmet's crest rises in a fin
    const body = [U(-96, 0.98), ...jag(U(-96, 0.98), U(-74, 0.5), 9, 3, -1), U(-74, 0.5), U(-58, 0.4), U(-38, 0.35), U(-20, 0.335), U(-13, 0.31), U(-17, 0.27), U(-18, 0.21), U(-16, 0.155), U(-14.5, 0.125), ...(() => { const o = []; for (let k = -6; k <= 6; k++) { const bx = k * 2.3, by = 0.115 + (k / 6) ** 2 * 0.03; o.push(U(bx - 1.1, by), U(k * 3.1, -0.01 + Math.abs(k) * 0.012 - (k % 2 ? 0 : 0.02)), U(bx + 1.1, by)); } return o; })(), U(14.5, 0.125), U(16, 0.155), U(18, 0.21), U(17, 0.27), U(13, 0.31), U(20, 0.335), U(38, 0.35), U(58, 0.4), U(74, 0.5), ...jag(U(74, 0.5), U(96, 0.98), 9, 3, -1), U(96, 0.98)];
    const godCol = (x, y) => { const base = mix([22, 6, 8], [64, 16, 14], sm(0.3, 0.95, y / H) * 0.55), dx2 = x - cx, row = Math.floor(y / 5); return Math.abs(dx2) > 18 && y > H * 0.36 && (y % 5 === 0) && false ? base : base; };
    p.poly(body, godCol, RIM);
    // his right arm out and up, the fist round the spear
    p.poly([U(34, 0.35), U(56, 0.315), U(70, 0.3), U(70, 0.2), U(68, 0.15), U(81, 0.145), U(82, 0.22), U(80, 0.37), U(62, 0.42), U(44, 0.42)], godCol, RIM);
    for (let k = 0; k < Math.round(H * 0.82); k++) { const x = cx + 75, y = H * 0.78 - k; p.set(x, y, [14, 4, 6]); p.set(x + 1, y, [44, 12, 10]); }
    p.poly([U(75.5, -0.06), U(72, 0.02), U(75.5, 0.07), U(79, 0.02)], (x, y) => (x < cx + 75.5 ? [255, 200, 140] : [120, 40, 24]));
    // the brow, heavy over the eye-slits, and the jaw
    for (let x = -14; x <= 14; x++) p.set(cx + x, H * 0.175 + Math.abs(x) * 0.12, [8, 2, 4]);
    // the burning valley: haze in front of the god, a mountain ridge with fires along it, a river of lava
    for (let y = Math.round(H * 0.5); y < H; y++) for (let x = 0; x < W; x++) p.blend(x, y, [200, 70, 30], sm(H * 0.5, H * 0.75, y) * 0.35);
    const ridge = (x) => H * 0.72 + Math.sin(x * 0.02) * 6 + fbm(x * 0.05, 4, 3) * 14;
    p.shape((x, y) => y > ridge(x), 0, H * 0.6, W - 1, H - 1, (x, y) => mix([40, 10, 12], [16, 4, 6], sm(0, 30, y - ridge(x))), { dx: 0, dy: 1, c: [255, 120, 50], a: 0.7 });
    for (let x = 0; x < W; x++) { const y = H * 0.86 + Math.sin(x * 0.035 + 1) * 5 + Math.sin(x * 0.011) * 4; for (let k = -1; k <= 1; k++) p.set(x, y + k, k === 0 ? [255, 220, 120] : [230, 90, 30]); p.glow(x, y, 8, [255, 110, 40], 0.05, 0.6); }
    const VIL = [0.08, 0.2, 0.33, 0.8, 0.93];
    for (const f of VIL) { const x = W * f, y = ridge(x); p.glow(x, y - 4, 26, [255, 140, 50], 0.5, 0.8); }
    // the near ridge, black, and the warriors on it with their spears up at him
    const near = (x) => H * 0.9 + Math.sin(x * 0.012 + 2) * 7 - (x < W * 0.4 ? (W * 0.4 - x) * 0.05 : 0);
    p.shape((x, y) => y > near(x), 0, H * 0.7, W - 1, H - 1, [8, 2, 4], { dx: 0, dy: 1, c: [200, 70, 30], a: 0.6 });
    for (let k = 0; k < 9; k++) { const x = W * 0.08 + k * 15 + Hs(k, 1, 9) * 6, y = near(x) + 1; person(p, x, y, 1.1, [8, 2, 4], { dx: -1, dy: 1, c: [255, 120, 50], a: 0.7 }, { spear: 1 }); }
    return p.bake(8);
  }
  function drawKu(c, W, H, t) {
    const cx = W * 0.6;
    // his eyes, burning under the brow
    const ey = Math.round(H * 0.2), hot = Math.sin(t * 4) > -0.4;
    c.fillStyle = "rgba(255,150,60,0.35)"; c.fillRect(Math.round(cx - 9), ey - 1, 19, 3);
    for (const sd of [-1, 1]) for (let y = -1; y <= 1; y++) for (let x = -3; x <= 3; x++) { if ((x / 3.5) ** 2 + (y / 1.6) ** 2 > 1) continue; c.fillStyle = x === 0 && y === 0 ? "#fffbe0" : hot ? "#ffd27a" : "#ff8a3a"; c.fillRect(Math.round(cx + sd * 7 + x), ey + y - 1, 1, 1); }
    // the mouth of the war god's images: wide, a figure of eight, snarling, and the fire inside it
    const my = Math.round(H * 0.262), br = 0.75 + 0.25 * Math.sin(t * 3.1);
    for (let x = -12; x <= 12; x++) { const lobe = 1.2 + 1.8 * Math.abs(Math.sin((x / 12) * Math.PI)), h = Math.round(lobe * br); for (let y = -h; y <= h; y++) { c.fillStyle = Math.abs(y) === h ? "#3a0a06" : Math.abs(y) < h * 0.4 ? "#ffe08a" : "#ff7a2a"; c.fillRect(Math.round(cx + x), my + y, 1, 1); } }
    c.fillStyle = "#f4e6c8"; for (let x = -11; x <= 11; x += 2) { c.fillRect(Math.round(cx + x), my - 2, 1, 1); c.fillRect(Math.round(cx + x + 1), my + 2, 1, 1); }
    // the villages burning on the ridge, and embers going up
    [0.08, 0.2, 0.33, 0.8, 0.93].forEach((f, i) => { const x = W * f, y = H * 0.72 + Math.sin(x * 0.02) * 6 + fbm(x * 0.05, 4, 3) * 14; fire(c, "kv" + i, x - 9, y + 1, 18, 13, (u) => Math.sin(u * Math.PI) ** 0.7, t, i * 7); });
    for (let k = 0; k < 60; k++) { const u = (t * 0.12 + Hs(k, 3, 5)) % 1, x = Hs(k, 4, 5) * W + Math.sin(u * 8 + k) * 6, y = H * 0.95 - u * H * 1.1; c.fillStyle = u < 0.5 ? "#ffd27a" : "#ff6a2a"; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
  }

  // ---------------------------------------------------------------- 3. the breaking
  function bakeShatter(W, H) {
    const p = Paint(W, H), hz = H * 0.78, fx = W * 0.34, fy = H * 0.22;
    p.fill((x, y) => {
      if (y >= hz) { const dy = (y - hz) / (H - hz); return mix([14, 24, 46], [4, 8, 18], dy); }
      const v = y / hz;
      let c = ramp([[0, [3, 3, 12]], [0.6, [12, 14, 34]], [1, [26, 40, 66]]], v);
      // the river of stars: a band of haze across the sky
      const band = Math.exp(-(((y - (H * 0.1 + x * 0.25)) / 22) ** 2)) * fbm(x * 0.03, y * 0.03, 4);
      c = mix(c, [90, 90, 140], band * 0.55);
      return c;
    });
    for (let k = 0; k < 360; k++) { const x = (Hs(k, 1, 41) * W) | 0, y = (Hs(k, 2, 41) * hz * 0.85) | 0; p.set(x, y, Hs(k, 3, 41) > 0.9 ? [255, 255, 255] : Hs(k, 3, 41) > 0.5 ? [170, 170, 210] : [100, 100, 150]); }
    p.glow(fx, fy, 140, [200, 220, 255], 0.5, 1);
    // the great island: a far range, then the island with its volcano, moonlit along the tops
    const far = (x) => hz - 16 - fbm(x * 0.02, 8, 3) * 16;
    p.shape((x, y) => y > far(x) && y < hz, 0, hz - 40, W - 1, hz, (x, y) => [34, 46, 76], { dx: 0, dy: -1, c: [120, 140, 190], a: 0.4 });
    const isl = (x) => { const pk = W * 0.66, d = Math.abs(x - pk); return hz - Math.max(4, 70 - d * 0.55 - (d < 10 ? 0 : 0)) + fbm(x * 0.06, 3, 3) * 8 - (d < 8 ? -4 : 0); };
    p.shape((x, y) => y > isl(x) && y < hz + 2, W * 0.3, hz - 80, W - 1, hz + 2, (x, y) => mix([14, 22, 30], [8, 14, 20], (y - isl(x)) / 60), { dx: 1, dy: -1, c: [150, 170, 220], a: 0.55 });
    // the cliff in the near dark, and the ancestors in a ring on it, arms up
    const cliff = [[0, H], [0, H * 0.66], [W * 0.1, H * 0.62], [W * 0.22, H * 0.61], [W * 0.3, H * 0.66], [W * 0.36, H * 0.8], [W * 0.42, H]];
    p.poly(cliff, (x, y) => mix([10, 12, 20], [4, 4, 8], (y - H * 0.6) / (H * 0.4)), { dx: 0, dy: 1, c: [210, 220, 255], a: 0.6 });
    for (let k = 0; k < 7; k++) { const x = W * 0.06 + k * 11, y = H * 0.62 + Math.abs(k - 3) * 0.6; person(p, x, y, 1.15, [6, 6, 12], { dx: 1, dy: 1, c: [220, 230, 255], a: 0.75 }, { arms: 1 }); }
    return p.bake(8);
  }
  const SH_T = [[0.78, 0.6], [0.6, 0.66], [0.9, 0.7], [0.5, 0.72], [0.72, 0.56], [0.98, 0.64], [0.42, 0.74], [0.66, 0.64]];
  function drawShatter(c, W, H, t) {
    const fx = W * 0.34, fy = H * 0.22, u = clamp((t - 0.6) / 2.4, 0, 1), EL = [[255, 138, 58], [90, 184, 255], [122, 216, 96], [168, 196, 255], [90, 242, 232], [255, 90, 106], [216, 196, 154], [242, 180, 94], [200, 180, 255]];
    // the fire, cracking: dark seams across it, then it's gone into its pieces
    const R = 13 * (1 - u * 0.7);
    if (R > 2) { c.fillStyle = "#ffffff"; c.beginPath(); c.arc(fx, fy, R, 0, TAU); c.fill(); c.fillStyle = "#3a4a7a"; for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; for (let r = 0; r < R * Math.min(1, t / 0.6); r++) c.fillRect(Math.round(fx + Math.cos(a + r * 0.04) * r), Math.round(fy + Math.sin(a + r * 0.04) * r), 1, 1); } }
    // the nine pieces arcing away to the island; the last straight up
    for (let k = 0; k < 9; k++) {
      const up = k === 8, tx = up ? fx + 6 : W * SH_T[k][0], ty = up ? -10 : H * SH_T[k][1], uu = clamp(u * 1.1 - k * 0.02, 0, 1);
      for (let j = 0; j < 120; j++) { const f = uu - j * 0.0035; if (f <= 0) break; const x = fx + (tx - fx) * f, y = fy + (ty - fy) * f - (up ? 0 : Math.sin(f * Math.PI) * 34), fade = 1 - j / 120; c.fillStyle = css(j < 6 ? [255, 255, 255] : mix(EL[k], [255, 255, 255], 0.2 * fade), fade * 0.9); c.fillRect(Math.round(x), Math.round(y), j < 10 ? 2 : 1, j < 10 ? 2 : 1); if (j % 9 === 4 && fade > 0.4) { c.fillStyle = css(EL[k], fade * 0.5); c.fillRect(Math.round(x + Math.sin(j + k) * 2), Math.round(y + 2), 1, 1); } }
      if (uu >= 1 && !up) { const fl = 0.5 + 0.5 * Math.sin(t * 5 + k); c.fillStyle = css(EL[k], 0.5 + fl * 0.5); c.fillRect(Math.round(tx) - 1, Math.round(ty) - 1, 3, 3); c.fillStyle = "#ffffff"; c.fillRect(Math.round(tx), Math.round(ty), 1, 1); }
    }
  }

  // ---------------------------------------------------------------- 4. the ward
  function bakeWard(W, H) {
    const p = Paint(W, H), hz = H * 0.7, mx = W * 0.86, my = H * 0.16, ix = W * 0.74, iy = H * 0.74;
    p.fill((x, y) => {
      if (y >= hz) { const dy = y - hz, road = 4 + dy * 0.8, rw = Math.exp(-(((x - mx + dy * 0.1) / road) ** 2)), sw = N(x * (0.06 / (1 + dy * 0.05)), dy * 0.45); return mix(mix([20, 30, 54], [6, 10, 22], dy / (H - hz)), [200, 210, 240], rw * (sw > 0.55 ? 0.8 : 0.15)); }
      const v = y / hz, d = Math.hypot(x - mx, y - my);
      let c = ramp([[0, [6, 8, 22]], [0.7, [22, 26, 54]], [1, [44, 44, 74]]], v); c = mix(c, [160, 170, 210], Math.max(0, 1 - d / 120) ** 2 * 0.5);
      const [den, lit] = cloud(x, y, 0.011, 0.05, 21, (x - mx) / (d || 1), (y - my) / (d || 1)), cl = sm(0.52, 0.68, den); if (cl > 0) c = mix(c, mix([18, 20, 40], [190, 200, 230], lit * 0.85), cl * 0.85);
      return c;
    });
    for (let k = 0; k < 160; k++) { const x = (Hs(k, 1, 51) * W) | 0, y = (Hs(k, 2, 51) * hz * 0.7) | 0, c0 = p.get(x, y); if (c0[0] + c0[1] + c0[2] < 160) p.set(x, y, Hs(k, 3, 51) > 0.8 ? [255, 255, 255] : [140, 150, 190]); }
    // the moon
    p.glow(mx, my, 30, [200, 210, 240], 0.5); for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) if (x * x + y * y <= 110) p.set(mx + x, my + y, mix([250, 250, 240], [190, 196, 210], sm(0, 1, (x + y + 9) / 18) * 0.5 + (fbm((x + 30) * 0.3, y * 0.3, 2) > 0.6 ? 0.25 : 0)));
    // the mountain, asleep: a great cone, moonlit on its right; a dull red in its crater
    const cone = (x) => { const pk = W * 0.22, d = Math.abs(x - pk); return d < 14 ? H * 0.28 + 2 : H * 0.28 + (d - 14) * 0.62 + fbm(x * 0.05, 2, 3) * 8; };
    p.shape((x, y) => y > cone(x) && y < hz + 1, 0, H * 0.25, W * 0.62, hz + 1, (x, y) => { const base = mix([24, 20, 30], [10, 8, 14], (y - H * 0.28) / (H * 0.4)), lit = sm(W * 0.15, W * 0.45, x) * 0.25, fl = fbm(x * 0.03, y * 0.08, 3); return mix(base, [70, 72, 100], lit * (fl > 0.55 ? 1.4 : 0.6)); }, { dx: 1, dy: -1, c: [130, 140, 180], a: 0.6, w: 2 });
    p.glow(W * 0.22, H * 0.29, 22, [255, 70, 30], 0.4, 0.5);
    // Kuleana: a low island with palms, lamps in the village, under its dome of woven light
    p.poly([[ix - 52, iy + 2], [ix - 40, iy - 6], [ix - 10, iy - 10], [ix + 24, iy - 8], [ix + 50, iy + 2]], [8, 16, 14], { dx: 1, dy: -1, c: [140, 160, 190], a: 0.5 });
    for (const [px, h, lean] of [[ix - 30, 16, -0.3], [ix - 18, 20, 0.2], [ix + 14, 18, 0.35], [ix + 30, 13, -0.2]]) { for (let k = 0; k < h; k++) p.set(px + lean * k * 0.6, iy - 8 - k, [8, 14, 12]); for (let a = 0; a < 6; a++) { const aa = (a / 6) * TAU; for (let k = 0; k < 6; k++) p.set(px + lean * h * 0.6 + Math.cos(aa) * k, iy - 8 - h + Math.sin(aa) * k * 0.5 + k * k * 0.06, [8, 14, 12]); } }
    for (let k = 0; k < 6; k++) p.glow(ix - 30 + k * 11, iy - 6, 5, [255, 200, 110], 0.8);
    for (let y = -60; y <= 0; y++) for (let x = -76; x <= 76; x++) { const q = Math.hypot(x / 76, y / 60); if (q > 1) continue; const a = Math.atan2(-y, x), lat = (Math.abs(((a * 18 + q * 9) % 2 + 2) % 2 - 1) < 0.12) || (Math.abs(((a * 18 - q * 9) % 2 + 2) % 2 - 1) < 0.12); p.add(ix + x, iy + y, [255, 210, 120], (lat ? 0.22 : 0.03) + sm(0.9, 1, q) * 0.25); }
    // the keeper on the rocks, his back to us, arms up to the ward
    p.poly([[W * 0.36, H], [W * 0.4, H * 0.9], [W * 0.5, H * 0.87], [W * 0.62, H * 0.92], [W * 0.66, H]], [6, 8, 14], { dx: 0, dy: -1, c: [255, 200, 110], a: 0.4 });
    person(p, W * 0.51, H * 0.88, 1.6, [6, 8, 14], { dx: 1, dy: -1, c: [255, 210, 120], a: 0.8 }, { arms: 1 });
    return p.bake(8);
  }
  function drawWard(c, W, H, t) {
    // the smoke from the crater, drifting, and in it a shut eye that almost opens
    const cx = W * 0.22, cy = H * 0.27;
    for (let k = 0; k < 18; k++) { const u = (t * 0.06 + k / 18) % 1, x = cx + u * 60 + Math.sin(u * 5 + k) * 6, y = cy - u * 54, r = 4 + u * 14; c.fillStyle = `rgba(70,62,78,${0.28 * (1 - u)})`; c.beginPath(); c.ellipse(x, y, r * 1.3, r, 0, 0, TAU); c.fill(); }
    const op = Math.max(0, Math.sin(t * 0.8 - 1) - 0.85) * 6.6, ex = cx + 30, ey = cy - 32;
    c.fillStyle = "rgba(255,70,30,0.8)"; for (let x = -12; x <= 12; x++) { const h = Math.round((1 - (x / 12) ** 2) * (0.5 + op * 2.5)); c.fillRect(Math.round(ex + x), Math.round(ey - h), 1, 1); c.fillRect(Math.round(ex + x), Math.round(ey + h), 1, 1); }
    if (op > 0.2) { c.fillStyle = "#ffd27a"; c.fillRect(Math.round(ex - 1), Math.round(ey - 1), 3, 2); }
    // the ward: a slow light running through the weave
    const ix = W * 0.74, iy = H * 0.74; for (let k = 0; k < 40; k++) { const a = ((t * 0.4 + k / 40) % 1) * Math.PI, q = 0.6 + 0.4 * Math.sin(k * 1.7); c.fillStyle = `rgba(255,226,150,${0.6 * Math.sin(a)})`; c.fillRect(Math.round(ix + Math.cos(a) * 76 * q), Math.round(iy - Math.sin(a) * 60 * q), 1, 1); }
  }

  // ---------------------------------------------------------------- 5. the raid
  function bakeRaid(W, H) {
    const p = Paint(W, H), hx = W * 0.64, hy = H * 0.7, gy = H * 0.74;
    p.fill((x, y) => {
      const v = y / H, d = Math.hypot(x - hx, (y - hy) * 1.3), g = Math.max(0, 1 - d / 200);
      let c = ramp([[0, [6, 5, 12]], [0.6, [22, 14, 22]], [1, [30, 18, 20]]], v); c = mix(c, [230, 110, 40], g * g * 0.75);
      // the smoke going up off the hall, lit from under
      const sx = hx + (H * 0.7 - y) * 0.25, sw = 16 + (hy - y) * 0.45, inS = y < hy && Math.abs(x - sx) < sw * (0.7 + fbm(x * 0.04, y * 0.04, 3) * 0.6);
      if (inS) { const lit = sm(0, 1, (y - H * 0.1) / (hy - H * 0.1)); c = mix(c, mix([30, 20, 24], [210, 100, 40], lit * 0.7), 0.85); }
      return c;
    });
    // hills, then the village: houses in a row, the great hall bigger, all black against the fire
    const hill = (x) => H * 0.62 + fbm(x * 0.015, 6, 3) * 22;
    p.shape((x, y) => y > hill(x), 0, H * 0.5, W - 1, H - 1, (x, y) => mix([26, 18, 24], [18, 12, 16], (y - hill(x)) / 40), { dx: 0, dy: -1, c: [180, 90, 50], a: 0.3 });
    for (const [x, s] of [[W * 0.42, 0.8], [W * 0.5, 0.7], [W * 0.82, 0.8], [W * 0.92, 0.7]]) p.poly([[x - 14 * s, gy], [x - 14 * s, gy - 8 * s], [x, gy - 22 * s], [x + 14 * s, gy - 8 * s], [x + 14 * s, gy]], [12, 8, 10], { dx: (hx - x) > 0 ? 1 : -1, dy: 0, c: [255, 140, 60], a: 0.7 });
    // the hall: a high thatched roof on its posts, the thatch in rows, burning through in holes; the doorway a furnace
    p.poly([[hx - 36, gy], [hx - 36, gy - 14], [hx, gy - 50], [hx + 36, gy - 14], [hx + 36, gy]], (x, y) => {
      const row = (y - (gy - 50)) % 3, n = fbm(x * 0.09, y * 0.12, 3), burn = n > 0.6 ? Math.min(1, (n - 0.6) * 6) : 0;
      if (y > gy - 12) return Math.abs(x - hx) < 7 ? (y > gy - 10 ? [255, 210, 120] : [255, 140, 50]) : Math.abs(x - hx) % 14 < 2 ? [16, 6, 6] : [36, 14, 10];
      return burn > 0 ? mix([200, 60, 20], [255, 220, 140], burn) : row === 0 ? [20, 8, 8] : [44, 16, 12];
    }, { dx: 0, dy: -1, c: [255, 180, 90], a: 0.8 });
    p.glow(hx, gy - 20, 70, [255, 150, 60], 0.6, 0.9); p.glow(hx, gy - 20, 24, [255, 240, 180], 0.6);
    // the ground, the mist lying on it
    p.shape((x, y) => y > gy, 0, gy, W - 1, H - 1, (x, y) => mix([40, 20, 18], [10, 6, 8], (y - gy) / (H - gy)));
    // tiki in the mist: carved bodies, big heads, torches
    // tiki in the mist: short legs, a squat body, a head as wide as the shoulders (a gaping mouth), a torch held up
    for (let k = 0; k < 8; k++) { const x = W * (0.3 + k * 0.035) + (k > 3 ? W * 0.32 : 0), y = gy + 6 + (k % 3) * 3, s = 0.95 + (k % 3) * 0.12, rim = { dx: x < hx ? 1 : -1, dy: 0, c: [255, 130, 50], a: 0.75 };
      p.poly([[x - 4 * s, y], [x - 4 * s, y - 3 * s], [x - 5 * s, y - 9 * s], [x - 7 * s, y - 10 * s], [x - 7 * s, y - 19 * s], [x - 5 * s, y - 21 * s], [x + 5 * s, y - 21 * s], [x + 7 * s, y - 19 * s], [x + 7 * s, y - 10 * s], [x + 5 * s, y - 9 * s], [x + 4 * s, y - 3 * s], [x + 4 * s, y], [x + 1 * s, y], [x, y - 2 * s], [x - 1 * s, y]], [10, 6, 8], rim);
      p.poly([[x - 4 * s, y - 13 * s], [x + 4 * s, y - 13 * s], [x + 3 * s, y - 11 * s], [x - 3 * s, y - 11 * s]], [120, 40, 20]);
      for (let j = 0; j < 9 * s; j++) p.set(x + 7 * s + j * 0.2, y - 12 * s - j, [40, 20, 14]);
      p.glow(x + 9 * s, y - 22 * s, 12, [255, 140, 50], 0.55); }
    for (let y = gy - 10; y < H; y++) for (let x = 0; x < W; x++) { const m = fbm(x * 0.02, y * 0.09, 3); p.blend(x, y, [110, 80, 80], sm(0.45, 0.7, m) * 0.5 * sm(gy - 10, gy + 10, y) * (1 - sm(H * 0.9, H, y) * 0.4)); }
    // ʻAnāʻanā in the foreground: hunched under a stamped kapa cloak, a crown of feathers and bone, a carved mask
    // with its jaw dropped open, lit on the side toward the fire; his staff of skulls held out ahead of him
    const ax = W * 0.17, ay = H * 1.03, RIMA = { dx: 1, dy: 0, c: [255, 130, 50], a: 0.85, w: 2 };
    const cloak = [[ax - 40, ay], ...jag([ax - 40, ay], [ax - 34, ay - 70], 8, 2.5, 1), [ax - 34, ay - 70], [ax - 30, ay - 96], [ax - 20, ay - 112], [ax - 8, ay - 118], [ax + 4, ay - 114], [ax + 14, ay - 104], [ax + 24, ay - 92], [ax + 30, ay - 70], [ax + 34, ay - 36], ...jag([ax + 34, ay - 36], [ax + 38, ay], 6, 2.5, -1), [ax + 38, ay]];
    p.poly(cloak, (x, y) => { const base = mix([16, 10, 14], [8, 5, 8], (ay - y) / 130), b = (y - (ay - 60)) % 10; return y > ay - 60 && b > 6 && ((x + (b > 8 ? 2 : 0)) % 6 < 2) ? mix(base, [120, 60, 36], 0.35 * sm(ax - 30, ax + 34, x)) : base; }, RIMA);
    // the head pushed forward off the hump: the mask (long, carved, the jaw hanging open), facing the fire
    const mx = ax + 12, my = ay - 122;
    for (let y = -14; y <= 16; y++) for (let x = -8; x <= 8; x++) {
      const top = y <= 3 && (x / 8) ** 2 + ((y + 4) / 11) ** 2 <= 1, jaw = y > 6 && y <= 16 && Math.abs(x) <= 6.5 - (y - 6) * 0.25;
      if (!top && !jaw) continue; const lit = sm(-8, 8, x), col = mix([66, 56, 52], [244, 200, 150], lit);
      p.set(mx + x, my + y, (y > 0 && y < 3 && Math.abs(x) > 4) ? mix(col, [20, 10, 10], 0.5) : col);
    }
    for (let x = -6; x <= 6; x++) for (let y = 4; y <= 6; y++) p.set(mx + x, my + y, [6, 2, 4]);
    for (let x = -5; x <= 5; x += 2) { p.set(mx + x, my + 3, [236, 220, 190]); p.set(mx + x, my + 7, [200, 180, 150]); }
    for (const sd of [-1, 1]) for (let y = -7; y <= -4; y++) for (let x = 0; x < 3; x++) p.set(mx + sd * 4 - 1 + x, my + y, [4, 2, 4]);
    for (let y = -2; y <= 1; y++) p.set(mx, my + y, [40, 24, 20]);
    // the crown: feathers and bones fanned up behind the mask
    for (let k = 0; k < 11; k++) { const a = -Math.PI / 2 + (k - 5) * 0.22, L = 12 + (k % 2 ? 4 : 0) + Hs(k, 2, 4) * 4; for (let j = 0; j < L; j++) { const col = k % 3 === 1 && j > L - 4 ? [230, 214, 180] : j > L - 3 ? [220, 70, 44] : mix([30, 16, 16], [200, 90, 44], sm(-0.6, 0.9, Math.cos(a)) * 0.8), wv = j < L - 3 ? 1 : 0; for (let q = -wv; q <= wv; q++) p.set(mx - 2 + Math.cos(a) * (6 + j) - Math.sin(a) * q, my - 6 + Math.sin(a) * (6 + j) + Math.cos(a) * q, col); } }
    // the hand out ahead, gripping the staff: a crooked pole, a big skull at its head with two small ones lashed under, feathers hanging
    p.poly([[ax + 22, ay - 92], [ax + 40, ay - 96], [ax + 44, ay - 90], [ax + 42, ay - 84], [ax + 24, ay - 82]], [12, 7, 10], RIMA);
    const sx = ax + 44; for (let k = 0; k < 160; k++) { const xx = sx + Math.sin(k * 0.07) * 1.5 + (k > 140 ? (k - 140) * 0.3 : 0), yy = ay - k; p.set(xx, yy, k % 11 === 0 ? [90, 56, 40] : [30, 18, 16]); p.set(xx + 1, yy, [70, 40, 28]); }
    const skull = (x, y, r) => { for (let yy = -r; yy <= r + 2; yy++) for (let xx = -r; xx <= r; xx++) { const q = (xx / r) ** 2 + (Math.min(yy, 0) / r) ** 2; if (q > 1 || (yy > 0 && Math.abs(xx) > r * 0.6)) continue; p.set(x + xx, y + yy, mix([80, 70, 62], [236, 206, 160], sm(-r, r, xx))); } for (const d of [-1, 1]) { p.set(x + d * Math.ceil(r * 0.4), y, [6, 2, 4]); p.set(x + d * Math.ceil(r * 0.4), y + 1, [6, 2, 4]); } p.set(x, y + 2, [30, 16, 14]); for (let xx = -1; xx <= 1; xx++) p.set(x + xx, y + r + 1, xx % 2 ? [200, 180, 150] : [20, 10, 10]); };
    skull(sx + 6, ay - 166, 5); skull(sx + 1, ay - 152, 3); skull(sx + 8, ay - 150, 3);
    for (let f = 0; f < 3; f++) for (let j = 0; j < 10; j++) p.set(sx - 2 + f * 3 + Math.sin(j * 0.5 + f) * 0.8, ay - 146 + j, j > 7 ? [200, 60, 40] : [20, 12, 12]);
    return p.bake(8);
  }
  function drawRaid(c, W, H, t) {
    const hx = W * 0.64, gy = H * 0.74;
    // the hall's fire: tongues climbing its roof and leaping off the ridge
    fire(c, "hall", hx - 40, gy - 14, 80, 46, (u) => Math.max(0, 1 - Math.abs(u - 0.5) * 2.2) ** 0.6 * (0.7 + 0.3 * Math.sin(u * 9)), t, 3);
    fire(c, "hallL", hx - 34, gy - 6, 20, 16, (u) => Math.sin(u * Math.PI), t, 8); fire(c, "hallR", hx + 16, gy - 8, 18, 14, (u) => Math.sin(u * Math.PI), t, 11);
    // the torches
    for (let k = 0; k < 8; k++) { const s = 0.95 + (k % 3) * 0.12, x = W * (0.3 + k * 0.035) + (k > 3 ? W * 0.32 : 0) + 7 * s + 9 * s * 0.2, y = gy + 6 + (k % 3) * 3 - 12 * s - 9 * s; fire(c, "tk" + k, x - 3, y, 6, 7, (u) => Math.sin(u * Math.PI), t, k * 5); }
    { const ax = W * 0.17, ay = H * 1.03, mx = ax + 12, my = ay - 122, gl = 0.6 + 0.4 * Math.sin(t * 2.3); c.fillStyle = `rgba(120,255,230,${gl})`; c.fillRect(Math.round(mx - 4), Math.round(my - 6), 1, 1); c.fillRect(Math.round(mx + 4), Math.round(my - 6), 1, 1); c.fillStyle = `rgba(120,255,230,${0.2 * gl})`; c.fillRect(Math.round(mx - 5), Math.round(my - 7), 3, 3); c.fillRect(Math.round(mx + 3), Math.round(my - 7), 3, 3); }
    // embers going up off the fire, and the mist drifting across the ground
    for (let k = 0; k < 50; k++) { const u = (t * 0.15 + Hs(k, 3, 7)) % 1, x = hx + (Hs(k, 4, 7) - 0.5) * 60 + u * 40 + Math.sin(u * 9 + k) * 5, y = gy - 30 - u * H * 0.7; c.fillStyle = u < 0.4 ? "#ffe08a" : "#ff6a2a"; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
    for (let k = 0; k < 10; k++) { const x = ((Hs(k, 1, 9) * W + t * (6 + k)) % (W + 80)) - 40, y = gy + 4 + Hs(k, 2, 9) * (H - gy - 10); c.fillStyle = "rgba(150,110,110,0.12)"; c.beginPath(); c.ellipse(x, y, 40, 5, 0, 0, TAU); c.fill(); }
  }

  // ---------------------------------------------------------------- the panels: bake once, drift across, animate on top
  const cache = {};
  function painted(id, bake, live, dir) {
    return function (c, w, h, t) {
      const W = w + 28, H = h + 12, key = id + W + "x" + H; if (!cache[key]) cache[key] = bake(W, H);
      const u = Math.min(1, t / 7), ox = Math.round(dir > 0 ? u * 28 : 28 - u * 28), oy = Math.round(6 - u * 6);
      c.imageSmoothingEnabled = false; c.drawImage(cache[key], -ox, -oy);
      c.save(); c.translate(-ox, -oy); live(c, W, H, t); c.restore();
      // a vignette: the corners darker, as in a lantern-lit picture
      const g = c.createRadialGradient(w / 2, h / 2, h * 0.4, w / 2, h / 2, w * 0.62); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.45)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    };
  }
  Object.assign(Story.PANELS, {
    plasma: painted("plasma", bakePlasma, drawPlasma, 1),
    ku: painted("ku", bakeKu, drawKu, -1),
    shatter: painted("shatter", bakeShatter, drawShatter, 1),
    ward: painted("ward", bakeWard, drawWard, -1),
    raid: painted("raid", bakeRaid, drawRaid, 1),
  });
  // warm the paintings before they're needed (they take a moment each)
  Story.PANELS.prebake = (w, h) => { for (const [id, b] of [["plasma", bakePlasma], ["ku", bakeKu], ["shatter", bakeShatter], ["ward", bakeWard], ["raid", bakeRaid]]) { const W = w + 28, H = h + 12, key = id + W + "x" + H; if (!cache[key]) cache[key] = b(W, H); } };
})();
