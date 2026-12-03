// Friezes: the ruins' great carvings, cut as true relief (a height and a material at every pixel, lit from
// the top-left, shadowed in its recesses, then aged by Sculpt: pits, grime, lichen, cracks, chips).
//   - Moʻolelo panels (the story walls of the Obsidian Pass): a panel dressed flat in the cliff, a border of
//     niho, and a scene raised out of it: the voyaging canoe under the stars; a war procession under a
//     kāhili; the shark and the turtle in the waves; Kū with his arms raised between two standards. Red
//     ochre still lies in the incised lines, the stars and eyes are inlaid shell, roots hang over the top
//     and a corner has broken away.
//   - Niches: an arch cut in the rock and, in its back wall, a seated ancestor carved in relief, a lei of
//     flowers and a lamp at its feet.
//   - Pilasters: stacked Kū faces, each one cut as real relief.
//   - The toppled colossus: a giant head fallen from its statue, lying on its cheek half sunk in the sand,
//     its broken crest scattered round it, a fern grown out of one eye, and a fire of offerings kept
//     burning in its open mouth.
(function () {
  const FR = (window.Friezes = {});
  const TAU = Math.PI * 2, H2 = K.hash2;
  const L = (() => { const l = Math.hypot(-0.55, -0.62, 0.56); return [-0.55 / l, -0.62 / l, 0.56 / l]; })();
  const pk = (c) => (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
  const sstep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // ---- shapes (signed distances: negative inside)
  const seg = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2)); return Math.hypot(px - ax - dx * u, py - ay - dy * u); };
  const cap = (px, py, ax, ay, bx, by, r) => seg(px, py, ax, ay, bx, by) - r;
  const circ = (px, py, cx, cy, r) => Math.hypot(px - cx, py - cy) - r;
  const ell = (px, py, cx, cy, rx, ry) => (Math.hypot((px - cx) / rx, (py - cy) / ry) - 1) * Math.min(rx, ry);
  const tri = (px, py, ax, ay, bx, by, cx, cy) => {
    // inside a triangle: max of the three edge distances
    const e = (x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1; return ((px - x0) * dy - (py - y0) * dx) / l; };
    const s = Math.sign(e(ax, ay, bx, by) + e(bx, by, cx, cy) + e(cx, cy, ax, ay)) || 1;
    return Math.max(-s * e(ax, ay, bx, by), -s * e(bx, by, cx, cy), -s * e(cx, cy, ax, ay));
  };
  FR.sdf = { seg, cap, circ, ell, tri };

  // ---- the relief engine. field(x, y) -> null, or { h, m } (m: 0 stone, 1 ochre, 2 shell, 3 obsidian, 4 moss,
  // 5 sun-gold, 6 dark stone). o: { ramp, k (relief strength), weather: {...Sculpt.realize opts} }
  FR.relief = function (w, h, field, o) {
    o = o || {};
    const N = w * h, Hm = new Float32Array(N), M = new Int8Array(N).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = field(x, y); if (!r) continue; Hm[y * w + x] = r.h; M[y * w + x] = r.m || 0; }
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h || M[y * w + x] < 0 ? -0.3 : Hm[y * w + x]);
    const [cv, cx] = K.canvas(w, h), im = cx.createImageData(w, h), d = new Uint32Array(im.data.buffer);
    const S = o.ramp || PAL.R.ruin, RAMPS = [S, PAL.R.kapa, PAL.R.bone, PAL.R.obsidian, PAL.R.fern, PAL.R.sun, PAL.R.obsidian], BASE = [3, 1, 3, 2, 3, 3, 3];
    const k = o.k || 3.4;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, m = M[i]; if (m < 0) continue;
      const gx = (at(x + 1, y) - at(x - 1, y)) * k, gy = (at(x, y + 1) - at(x, y - 1)) * k, nl = Math.hypot(gx, gy, 1), dot = (-gx * L[0] - gy * L[1] + L[2]) / nl;
      let s = 0, n = 0; for (let dy = -2; dy <= 2; dy += 2) for (let dx = -2; dx <= 2; dx += 2) { s += at(x + dx, y + dy); n++; }
      const cav = Math.max(0, s / n - Hm[i]);
      // a shadow cast down-right by anything standing proud up-left of here
      let cast = 0; for (let s2 = 1; s2 <= 3; s2++) { const hh = at(x - s2, y - s2); if (hh - Hm[i] > s2 * 0.12) cast = Math.max(cast, (hh - Hm[i] - s2 * 0.12) * 2.2); }
      const lit = dot - cav * 3.2 - Math.min(0.5, cast);
      const R = RAMPS[m], b = BASE[m];
      let idx = b + (lit > 0.88 ? 2 : lit > 0.62 ? 1 : lit > 0.25 ? 0 : lit > -0.1 ? -1 : -2);
      if (m === 6) idx -= 2;
      d[i] = pk(R[Math.max(0, Math.min(R.length - 1, idx))]);
    }
    if (window.Sculpt) Sculpt.realizeData(d, w, h, Object.assign({ relief: 0.2, ao: 0.5, pits: 0.035, lichen: 0.3, grime: 0.5, cracks: 2, chips: 0.08, seed: o.seed || 3 }, o.weather || {}));
    cx.putImageData(im, 0, 0);
    return cv;
  };

  // a raised shape's height: flat top, rounded edge (rw px)
  const raise = (d, base, top, rw) => (d > 0 ? null : base + (top - base) * sstep(0, rw || 2.5, -d));

  // ---- the scenes, in panel space (u 0..W, v 0..H of the inner field); return { h, m } over the field
  function voyage(W, H, rnd) {
    // a double-hulled canoe (waʻa kaulua) under two crab-claw sails, on curling waves, the stars over it and
    // the moon; the navigator's star (Hōkūleʻa) with its rays
    const cy = H * 0.62, x0 = W * 0.16, x1 = W * 0.84, stars = [];
    for (let k = 0; k < 14; k++) stars.push([W * (0.06 + rnd() * 0.88), H * (0.06 + rnd() * 0.32)]);
    const moon = [W * 0.86, H * 0.18, Math.min(W, H) * 0.09];
    return (u, v) => {
      // waves: rows of curls along the bottom
      if (v > H * 0.78) {
        const row = Math.floor((v - H * 0.78) / 6), off = row * 7, f = ((u + off) % 14) / 14, vv = (v - H * 0.78) % 6;
        const curl = Math.hypot(f * 14 - 7, vv - 3) ; const spiral = Math.abs(curl - 2.2 - Math.atan2(vv - 3, f * 14 - 7) * 0.3) < 0.7;
        if (spiral) return { h: 0.25, m: 1 };
        return { h: 0.55 + 0.15 * Math.sin(f * TAU), m: 0 };
      }
      // the hulls: long, the bow and stern curling up (manu)
      for (const [dy, s] of [[0, 1], [-7, 0.86]]) {
        const hy = cy + dy, mid = (x0 + x1) / 2, half = (x1 - x0) / 2 * s, du = (u - mid) / half;
        if (Math.abs(du) <= 1.12) {
          const keel = hy + 5 - (du * du) * 4, gun = hy - 2 - Math.pow(Math.max(0, Math.abs(du) - 0.78) / 0.34, 2) * 9;
          if (v > gun && v < keel) { const top = v < gun + 1.6; return { h: 0.95 - (dy ? 0.12 : 0) + (top ? 0.08 : 0), m: top ? 0 : (Math.abs(du) < 0.7 && Math.abs(v - (gun + keel) / 2) < 0.6 ? 1 : 0) }; }
        }
      }
      // the platform and crossbeams
      if (v > cy - 12 && v < cy - 9 && u > x0 + 10 && u < x1 - 10) return { h: 0.9, m: 0 };
      // masts and sails: a crab-claw (an inverted triangle with a hollowed top edge, two curved spars)
      for (const sx of [W * 0.38, W * 0.62]) {
        const mb = cy - 11, mt = cy - H * 0.52, sw = W * 0.12;
        if (Math.abs(u - sx) < 0.8 && v < mb && v > mt) return { h: 1.0, m: 0 };
        const ty = (v - mt) / (mb - mt);
        if (ty > 0 && ty < 1) {
          const halfw = sw * (1 - ty) * 0.95, hollow = mt + Math.pow(Math.abs(u - sx) / sw, 2) * (mb - mt) * 0.32;
          if (Math.abs(u - sx) < halfw && v > hollow) {
            const edge = Math.abs(Math.abs(u - sx) - halfw) < 1.2 || Math.abs(v - hollow) < 1.2;
            const seam = Math.abs(((u - sx) + (v - mt) * 0.3) % 5) < 0.5;
            return { h: edge ? 0.95 : 0.8 + 0.06 * Math.sin((u - sx) * 0.4), m: seam && !edge ? 1 : 0 };
          }
        }
      }
      // the moon: a raised crescent
      const dm = Math.hypot(u - moon[0], v - moon[1]), dm2 = Math.hypot(u - moon[0] - moon[2] * 0.5, v - moon[1] + moon[2] * 0.2);
      if (dm < moon[2] && dm2 > moon[2] * 0.85) return { h: 0.9, m: 0 };
      // Hōkūleʻa: a star of eight rays, and the other stars inlaid in shell
      const hx = W * 0.2, hy = H * 0.16, dh = Math.hypot(u - hx, v - hy), ah = Math.atan2(v - hy, u - hx);
      if (dh < 1.6) return { h: 0.8, m: 2 };
      if (dh < 9 && Math.abs(Math.sin(ah * 4)) < 0.12 * (9 - dh) / 9 + 0.04) return { h: 0.6, m: 1 };
      for (const [sx, sy] of stars) if (Math.abs(u - sx) < 1 && Math.abs(v - sy) < 1) return { h: 0.6, m: 2 };
      return null;
    };
  }
  function procession(W, H, rnd) {
    // warriors marching under a chief's kāhili: crested helmets (mahiole), feather capes, spears
    const n = Math.max(3, Math.round(W / 26)), gap = W / n;
    return (u, v) => {
      const k = Math.floor(u / gap), cx = (k + 0.5) * gap, lu = u - cx, foot = H * 0.92, hh = H * 0.62, top = foot - hh;
      if (k < 0 || k >= n) return null;
      const chief = k === Math.floor(n / 2);
      // the kāhili over the chief: a tall staff, a drum of feathers
      if (chief) {
        if (Math.abs(lu - gap * 0.32) < 0.8 && v > top - 10 && v < foot) return { h: 0.9, m: 0 };
        const dk = ell(u, v, cx + gap * 0.32, top - 14, 4, 7); if (dk < 0) return { h: 0.85 + (((v | 0) % 3) === 0 ? -0.15 : 0), m: ((v | 0) % 3) === 0 ? 1 : 0 };
      }
      const stride = ((k % 2) ? 1 : -1) * 0.18, sc = chief ? 1.08 : 1;
      const head = circ(lu, v, 1, top + 6 * sc, 3.2 * sc), crest = ell(lu, v, -0.5, top + 1.5, 5 * sc, 2.2), body = tri(lu, v, -5 * sc, top + 10, 6 * sc, top + 10, 1, top + hh * 0.62);
      const cape = tri(lu, v, -7 * sc, top + 10, 2, top + 10, -6, top + hh * 0.55);
      const legA = cap(lu, v, 1, top + hh * 0.6, -4 + stride * 20, foot - 1, 1.6), legB = cap(lu, v, 1, top + hh * 0.6, 6 + stride * 20, foot - 1, 1.6);
      const spear = cap(lu, v, 7, top + hh * 0.85, 9, top - 6, 0.7), arm = cap(lu, v, 3, top + 13, 8, top + 18, 1.3);
      let d = Math.min(head, crest, body, legA, legB, spear, arm), m = 0;
      const dc = cape;
      if (dc < 0 && dc < d + 1) { const fe = (Math.floor(v) + Math.floor(lu)) % 3 === 0; return { h: 0.75 + sstep(0, 2, -dc) * 0.15, m: fe ? 1 : 0 }; }
      if (d < 0) { if (Math.abs(crest) < 0.7) m = 1; if (Math.abs(lu - 2.2) < 0.6 && Math.abs(v - (top + 5.5 * sc)) < 0.6) return { h: 0.9, m: 2 }; return { h: raise(d, 0.35, 0.9, 1.8), m }; }
      return null;
    };
  }
  function seaGods(W, H, rnd) {
    // the shark (manō) swimming the length of the panel, the turtle (honu) under it, little fish, waves
    const sx0 = W * 0.08, sx1 = W * 0.9, sy = H * 0.34;
    return (u, v) => {
      const su = (u - sx0) / (sx1 - sx0);
      if (su > 0 && su < 1) {
        const half = (su < 0.2 ? Math.sqrt(su / 0.2) : 1 - Math.pow((su - 0.2) / 0.8, 1.3)) * H * 0.13;
        const dy = v - sy - Math.sin(su * 3) * 2;
        if (Math.abs(dy) < half) {
          const gill = su > 0.2 && su < 0.3 && Math.abs(((su - 0.2) * 60) % 3 - 1.5) < 0.35 && Math.abs(dy) < half * 0.7;
          if (Math.hypot(u - (sx0 + (sx1 - sx0) * 0.1), v - sy + half * 0.2) < 1.4) return { h: 0.9, m: 2 };    // its eye of shell
          if (dy > half * 0.25 && su < 0.16) return { h: 0.5, m: 1 };                                             // the mouth
          return { h: 0.6 + 0.35 * Math.sqrt(1 - Math.pow(dy / half, 2)), m: gill ? 1 : 0 };
        }
        // the dorsal fin and the pectoral
        if (tri(u, v, sx0 + (sx1 - sx0) * 0.36, sy - H * 0.1, sx0 + (sx1 - sx0) * 0.52, sy - H * 0.1, sx0 + (sx1 - sx0) * 0.5, sy - H * 0.28) < 0) return { h: 0.85, m: 0 };
        if (tri(u, v, sx0 + (sx1 - sx0) * 0.26, sy + H * 0.08, sx0 + (sx1 - sx0) * 0.36, sy + H * 0.08, sx0 + (sx1 - sx0) * 0.38, sy + H * 0.24) < 0) return { h: 0.8, m: 0 };
      }
      // the tail
      if (tri(u, v, sx1 - 2, sy, sx1 + W * 0.08, sy - H * 0.2, sx1 + W * 0.06, sy + H * 0.16) < 0) return { h: 0.8, m: 0 };
      // the turtle: a shell of plates, flippers, head
      const tx = W * 0.4, ty = H * 0.74, ds = ell(u, v, tx, ty, W * 0.11, H * 0.12);
      if (ds < 0) { const plate = Math.abs(Math.sin((u - tx) * 0.5) * Math.sin((v - ty) * 0.6)) < 0.12; return { h: 0.6 + sstep(0, 3, -ds) * 0.3, m: plate ? 1 : 0 }; }
      for (const s of [-1, 1]) { if (cap(u, v, tx + s * W * 0.08, ty - H * 0.06, tx + s * W * 0.17, ty - H * 0.16, 2.2) < 0) return { h: 0.75, m: 0 }; if (cap(u, v, tx + s * W * 0.07, ty + H * 0.08, tx + s * W * 0.13, ty + H * 0.16, 1.8) < 0) return { h: 0.7, m: 0 }; }
      if (circ(u, v, tx + W * 0.14, ty, 3.4) < 0) return { h: 0.8, m: 0 };
      // little fish
      for (let k = 0; k < 4; k++) { const fx = W * (0.62 + k * 0.08), fy = H * (0.66 + (k % 2) * 0.12); if (ell(u, v, fx, fy, 4, 1.8) < 0 || tri(u, v, fx - 3, fy, fx - 7, fy - 2.5, fx - 7, fy + 2.5) < 0) return { h: 0.7, m: 0 }; }
      // the waves along the bottom
      if (v > H * 0.9) return { h: 0.5 + 0.2 * Math.sin(u * 0.45 + Math.floor(v) * 1.3), m: 0 };
      return null;
    };
  }
  function kuRaised(W, H, rnd) {
    // Kū with his arms raised, the great head carved as the island's carving (Props.kuFace); a kāhili on either
    // side, a sun disc over each
    const cx = W / 2, hy = H * 0.06, hh = H * 0.42, hw = hh * 0.42;
    return (u, v) => {
      if (v >= hy && v < hy + hh && Math.abs(u - cx) < hw) { const code = Props.kuFace((u - cx) / hw, (v - hy) / hh); const CH = { 0: 0.75, 1: 0.95, 2: 0.45, 3: 0.55, 4: 0.45, 5: 0.8, 6: 0.7, 7: 0.3, 8: 0.72, 9: 0.75 }; return { h: CH[code] ?? 0.75, m: code === 3 ? 2 : code === 4 ? 3 : code === 7 || code === 8 ? 1 : 0 }; }
      const by = hy + hh, body = ell(u, v, cx, by + H * 0.16, hw * 0.85, H * 0.18);
      const armL = Math.min(cap(u, v, cx - hw * 0.7, by + 4, cx - hw * 1.7, by - 2, 2.4), cap(u, v, cx - hw * 1.7, by - 2, cx - hw * 1.9, hy + hh * 0.2, 2.2));
      const armR = Math.min(cap(u, v, cx + hw * 0.7, by + 4, cx + hw * 1.7, by - 2, 2.4), cap(u, v, cx + hw * 1.7, by - 2, cx + hw * 1.9, hy + hh * 0.2, 2.2));
      const legs = Math.min(cap(u, v, cx - 3, by + H * 0.3, cx - 8, H * 0.96, 2.6), cap(u, v, cx + 3, by + H * 0.3, cx + 8, H * 0.96, 2.6));
      const d = Math.min(body, armL, armR, legs);
      if (d < 0) return { h: raise(d, 0.35, 0.88, 2), m: Math.abs(body + 2) < 0.6 ? 1 : 0 };
      // the standards and the suns
      for (const s of [-1, 1]) {
        const kx = cx + s * W * 0.38; if (Math.abs(u - kx) < 0.9 && v > H * 0.22) return { h: 0.85, m: 0 };
        const dk = ell(u, v, kx, H * 0.2, 5, 9); if (dk < 0) return { h: 0.8 + (((v | 0) % 3) === 0 ? -0.2 : 0), m: ((v | 0) % 3) === 0 ? 1 : 0 };
        const sd = Math.hypot(u - (cx + s * W * 0.22), v - H * 0.12), sa = Math.atan2(v - H * 0.12, u - (cx + s * W * 0.22));
        if (sd < 4.5) return { h: 0.85, m: sd < 2 ? 2 : 0 }; if (sd < 8 && Math.abs(Math.sin(sa * 6)) < 0.3) return { h: 0.65, m: 1 };
      }
      return null;
    };
  }
  const SCENES = [voyage, procession, seaGods, kuRaised];

  // ---- a story panel in the cliff: w x h, its foot on the floor; R (the level's ruins) for the rock texture
  FR.panel = function (w, h, seed, ramp) {
    const rnd = K.rng(seed * 31 + 7), scene = SCENES[seed % SCENES.length];
    const px0 = 4, py0 = Math.max(4, h - Math.min(h - 8, Math.round(w * 0.62)) - 10), px1 = w - 5, py1 = h - 8, B = 6;
    const W = px1 - px0 - B * 2, H = py1 - py0 - B * 2, f = scene(W, H, rnd);
    // a corner broken away (which one, how much, by the seed)
    const brk = seed % 2 ? [px1, py0] : [px0, py0], bR = 10 + (seed % 7) * 2;
    const field = (x, y) => {
      if (x < px0 || x > px1 || y < py0 || y > py1) return null;
      const db = Math.hypot(x - brk[0], (y - brk[1]) * 1.3) + K.noise(x * 0.4, y * 0.4) * 6;
      if (db < bR) return null;
      const bx = Math.min(x - px0, px1 - x), by = Math.min(y - py0, py1 - y), bd = Math.min(bx, by);
      // the border: a raised band of niho, teeth pointing in, ochre in the cuts
      if (bd < B) {
        if (bd < 1) return { h: 0.55, m: 0 };
        const along = bx < by ? y : x, f2 = ((along - py0) % 6) / 6, tooth = (bd - 1) < (B - 2) * (1 - Math.abs(f2 - 0.5) * 2);
        return tooth ? { h: 0.95, m: 0 } : { h: 0.62, m: 1 };
      }
      const r = f(x - px0 - B, y - py0 - B);
      if (r) return r;
      return { h: 0.35 + K.noise(x * 0.2, y * 0.2) * 0.04, m: 0 };
    };
    const cv = FR.relief(w, h, field, { ramp, seed: seed + 11, weather: { lichen: ramp ? 0 : 0.25, cracks: 2 + (seed % 2), chips: 0.06 } });
    // roots and vines hanging over the top, a fallen chunk of the broken corner at the foot
    const c = cv.getContext("2d"), FE = PAL.R.fern, KO = PAL.R.koa;
    const r2 = K.rng(seed + 5);
    for (let k = 0; k < 4; k++) {
      let x = px0 + 6 + r2() * (w - 20), y = py0 - 2; const len = 14 + r2() * 34, root = r2() < 0.5;
      for (let s = 0; s < len; s++) {
        c.fillStyle = PAL.css(root ? (s % 4 === 0 ? KO[1] : KO[2]) : FE[s % 3 === 0 ? 4 : 2]); c.fillRect(Math.round(x), Math.round(y), 1, 1);
        if (!root && s % 5 === 2) { c.fillStyle = PAL.css(FE[4]); c.fillRect(Math.round(x) + (s % 10 < 5 ? 1 : -2), Math.round(y), 2, 1); }
        x += Math.sin(s * 0.3 + k) * 0.5; y += 1;
      }
    }
    for (let k = 0; k < 3; k++) { const fx = brk[0] + (seed % 2 ? -8 - k * 7 : 6 + k * 7), fy = h - 3 - (k % 2) * 2, S2 = PAL.R.ruin; c.fillStyle = PAL.css(PAL.INK); c.fillRect(fx - 1, fy - 3, 7, 5); c.fillStyle = PAL.css(S2[3]); c.fillRect(fx, fy - 2, 5, 3); c.fillStyle = PAL.css(S2[5]); c.fillRect(fx, fy - 2, 3, 1); }
    return cv;
  };

  // ---- a niche with a seated ancestor carved in its back wall
  FR.niche = function (w, h, seed, ramp) {
    const nw = 34, nh = 70, x0 = Math.round(w / 2 - nw / 2), y0 = h - nh, cx = w / 2;
    const field = (x, y) => {
      const lx = x - x0, ly = y - y0, ar = ly < nw / 2 ? Math.hypot(lx - nw / 2 + 0.5, ly - nw / 2) : Math.abs(lx - nw / 2 + 0.5) > nw / 2 ? 99 : 0;
      if (ar > nw / 2 + 5 || y < y0 - 5) return null;
      if (ar > nw / 2) return { h: 0.9 - (ar - nw / 2) * 0.05, m: (ar - nw / 2) > 2.5 && (Math.floor(Math.atan2(ly - nw / 2, lx - nw / 2) * 8) & 1) ? 1 : 0 };   // the dressed rim, notched
      // the seated ancestor: head (a Kū face), shoulders, arms on the knees, crossed legs
      const hy = y0 + 12, hr = 7;
      if (Math.abs(x - cx) < hr && y >= hy - hr && y < hy + hr) { const code = Props.kuFace((x - cx) / hr, (y - hy + hr) / (hr * 2)); const CH = { 0: 0.7, 1: 0.85, 2: 0.45, 3: 0.55, 4: 0.4, 5: 0.75, 6: 0.65, 7: 0.3, 8: 0.65, 9: 0.7 }; return { h: CH[code] ?? 0.7, m: code === 3 ? 2 : code === 4 ? 3 : 0 }; }
      const body = ell(x, y, cx, hy + 20, 8, 12), legs = ell(x, y, cx, hy + 36, 13, 6), armL = cap(x, y, cx - 8, hy + 14, cx - 10, hy + 32, 2.2), armR = cap(x, y, cx + 8, hy + 14, cx + 10, hy + 32, 2.2);
      const d = Math.min(body, legs, armL, armR);
      if (d < 0) return { h: raise(d, 0.2, 0.75, 2.4), m: Math.abs(body + 3) < 0.5 && y > hy + 16 ? 1 : 0 };
      // the back wall: deep, darker toward the top of the arch
      return { h: 0.15, m: 6 };
    };
    const cv = FR.relief(w, h, field, { ramp, seed: seed + 23, weather: { lichen: ramp ? 0 : 0.2, cracks: 1, chips: 0.05, grime: 0.7 } });
    const c = cv.getContext("2d");
    // a lei of flowers draped at its feet, a stone lamp with a little flame mark (the glow is the level's)
    for (let k = 0; k < 13; k++) { const a = (k / 12) * Math.PI, lx = cx + Math.cos(a) * 11, ly = h - 6 + Math.sin(a) * 3; c.fillStyle = PAL.css(k % 3 === 0 ? PAL.R.sun[4] : PAL.R.hibiscus[k % 2 ? 2 : 3]); c.fillRect(Math.round(lx), Math.round(ly), 2, 1); }
    // soot above the arch from the lamps
    const im = c.getImageData(0, 0, w, h), d = new Uint32Array(im.data.buffer);
    for (let y = y0 - 20; y < y0 - 5; y++) for (let x = x0 + 4; x < x0 + nw - 4; x++) if (y >= 0 && PAL.bayer(x, y) + 0.5 < (1 - (y0 - 5 - y) / 15) * 0.5 * (1 - Math.abs(x - cx) / (nw / 2))) d[y * w + x] = pk(PAL.R.obsidian[1]);
    c.putImageData(im, 0, 0);
    return cv;
  };

  // ---- a pilaster of Kū faces, each cut as real relief, a carved band between them
  FR.pilaster = function (pw, ph, seed) {
    const fh = Math.round(pw * 1.2), [cv, c] = K.canvas(pw, ph), S = PAL.R.ruin;
    for (let y = 0, k = 0; y < ph; y += fh + 4, k++) {
      if (window.Sculpt) c.drawImage(Sculpt.face(pw, Math.min(fh, ph - y), { seed: seed + k * 13, lichen: 0.3, cracks: k % 2, chips: 0.08 }), 0, y);
      for (let x = 0; x < pw; x++) for (let j = 0; j < 4 && y + fh + j < ph; j++) { c.fillStyle = PAL.css(j === 0 ? S[5] : j === 3 ? S[1] : (x % 4 < 2) === (j === 1) ? S[3] : S[2]); c.fillRect(x, y + fh + j, 1, 1); }
    }
    return cv;
  };

  // ---- the toppled colossus
  FR.colossus = function () {
    const FW = 70, FH = 60, face = Sculpt.face(FW, FH, { seed: 77, lichen: 0.45, cracks: 3, chips: 0.25 });
    // fallen over on its right cheek: the face turned 26 degrees, by RotSprite
    const tilt = 0.46, rf = Enemies.lib.rotFrames(face, 0, 0, FW, FH, FW / 2, FH / 2, 64), k = Math.round((tilt / TAU) * 64) % 64, fimg = rf.frames[k], R = rf.R;
    const w = R * 2 + 24, h = R * 2 - 8, [cv, c] = K.canvas(w, h);
    c.drawImage(fimg, 12, -4);
    const im = c.getImageData(0, 0, w, h), d = new Uint32Array(im.data.buffer), FE = PAL.R.fern, SA = PAL.R.sand, S = PAL.R.ruin;
    // where the features fell to (for the fern in its eye and the fire in its mouth)
    const rot = (fx, fy) => { const dx = fx - FW / 2, dy = fy - FH / 2; return [12 + R + dx * Math.cos(tilt) - dy * Math.sin(tilt), -4 + R + dx * Math.sin(tilt) + dy * Math.cos(tilt)]; };
    let ex = 0, ey = 0, en = 0, mx = 0, my = 0, mn = 0;
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const code = Sculpt.faceField((x + 0.5 - FW / 2) / (FW / 2), y / FH).code; if (code === 4 && x < FW / 2) { ex += x; ey += y; en++; } if (code === 7 || code === 6) { mx += x; my += y; mn++; } }
    const eye = rot(ex / Math.max(1, en), ey / Math.max(1, en)), mouth = rot(mx / Math.max(1, mn), my / Math.max(1, mn));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      // sand drifted up against it, deeper on the side it lies toward
      const sandLine = h - 16 + Math.sin(x * 0.16) * 2 + Math.sin(x * 0.05 + 1) * 3 - (x / w) * 10;
      if (y > sandLine) { d[i] = pk(y < sandLine + 1.5 ? SA[3] : PAL.bayer(x, y) > 0.1 ? SA[2] : SA[1]); continue; }
      // moss on what faces up
      if (d[i] && K.fbm(x / 8, y / 8, 2) > 0.6 && y < h * 0.45) d[i] = pk(FE[2 + ((x * 3 + y) % 3)]);
    }
    // a fern grown out of the eye socket
    for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.4; for (let s = 0; s < 10 - Math.abs(k - 2.5) * 1.5; s++) { const fx = Math.round(eye[0] + Math.cos(a) * s), fy = Math.round(eye[1] + Math.sin(a) * s - s * s * 0.03); if (fx >= 0 && fy >= 0 && fx < w && fy < h) d[fy * w + fx] = pk(FE[s % 3 === 0 ? 5 : 3]); } }
    // its broken crest, in pieces round it
    c.putImageData(im, 0, 0);
    for (const [px, py, pw2, ph2] of [[4, h - 20, 14, 9], [w - 22, h - 14, 16, 8], [w - 40, h - 9, 9, 6]]) {
      c.fillStyle = PAL.css(PAL.INK); c.fillRect(px - 1, py - 1, pw2 + 2, ph2 + 2);
      for (let y = 0; y < ph2; y++) for (let x = 0; x < pw2; x++) { c.fillStyle = PAL.css(y === 0 ? S[5] : x === 0 ? S[4] : (x + y) % 5 === 0 ? S[1] : y < 3 ? S[4] : S[2]); c.fillRect(px + x, py + y, 1, 1); }
      for (let x = 2; x < pw2 - 2; x += 4) { c.fillStyle = PAL.css(S[1]); c.fillRect(px + x, py + 2, 2, 2); }
    }
    if (window.Sculpt) Sculpt.realize(cv, { relief: 0.25, lichen: 0.2, pits: 0.02, grime: 0.3, cracks: 0, chips: 0.04, seed: 41 });
    return { img: cv, mouth, eye };
  };
})();
