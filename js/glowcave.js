// The Glowing Deep (Zone 4): the caves' art, and the lion's mane jellyfish.
//   - walls of obsidian cave rock, painted as the Star Cave's are (dark, blue-black, the faces catching the
//     pools' glow), bare rock (no moss, no growth);
//   - floors of wet basalt (broad tones, wet glints, glowing algae near the water); the old obsidian tiles
//     with their glowing inlay where someone built down here long ago;
//   - the pools painted live like the Star Cave's water: brush strokes laid along a turning current (a
//     vortex or two in each pool, the shore steering the flow), three families of colour (night blue, teal,
//     violet), light running along each stroke, the edges brightest; the water stirs where a hero wades.
//   - Lion's mane jellyfish (lionsmane): see below.
(function () {
  const R3 = window.Ruins3, T = 32, TAU = Math.PI * 2, H2 = K.hash2;
  const pk = K.rgb, B = (x, y) => PAL.bayer(x, y);
  const mixc = (c, r2, g2, b2, a) => { const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255; return pk((r + (r2 - r) * a) | 0, (g + (g2 - g) * a) | 0, (b + (b2 - b) * a) | 0); };
  const shade = (v, f) => (255 << 24) | (Math.min(255, ((v >>> 16) & 255) * f) << 16) | (Math.min(255, ((v >>> 8) & 255) * f) << 8) | Math.min(255, (v & 255) * f);
  const lightIt = (c, L1, T1, x, y) => { const l = Math.min(1.05, 0.42 + L1 * 0.7) + B(x, y) * 0.05; let o = shade(c, l); if (T1 > 0.1) o = mixc(o, 40, 150, 170, Math.min(0.3, T1 * 0.35)); return o; };

  // ---- the rock
  // the rock texture has moss in it (the island's caves are damp and green); down here there is none: any
  // green pixel is taken back to bare rock of the same brightness
  const unmoss = (v) => { const r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255; if (g <= r + 6 || g <= b) return v; const l = r * 0.3 + g * 0.59 + b * 0.11; return pk(l * 0.86 | 0, l * 0.84 | 0, Math.min(255, l * 1.12) | 0); };
  R3.caveWall = (x, y, d, FACE, at, L1, T1, rock) => {
    const rc = unmoss(rock[(x & 31) | ((y & 31) << 5)]);
    if (d <= FACE && at(x, y + d) !== 0) {
      // a face: the island's cave rock, deep blue-black, cracked, a lit lip at the top and dark at the foot
      if (d <= 1) return pk(6, 5, 14);
      let c = mixc(rc, 18, 16, 40, 0.62);
      if ((x * 13 + (x >> 2) * 7) % 6 === 0) c = mixc(c, 6, 6, 16, 0.5);
      const top = FACE - d;
      if (top < 2) c = pk(46, 46, 84); else if (top < 4) c = pk(34, 34, 66);
      // a vein of the glow in the rock here and there
      if (Math.abs(K.noise(x / 9 + 3, y / 14) - 0.5) < 0.012 && top > 6) c = pk(60, 170, 190);
      return lightIt(c, L1 + 0.15, T1 + 0.2, x, y);
    }
    if (at(x, y + 1) !== 1 || at(x, y + 2) !== 1) return pk(34, 34, 66);
    return mixc(rc, 12, 9, 26, 0.72);
  };
  R3.caveFloor = (c, t, x, y, L1, T1, rock, brood, at) => {
    if (t !== 18) {
      // wet basalt: broad tones dithered together, a little of the rock for grain, wet glints
      const rc = unmoss(rock[(x & 31) | ((y & 31) << 5)]), n = K.fbm(x / 26 + 3, y / 26, 3) + ((x ^ y) & 1 ? 0.03 : -0.03);
      c = n > 0.6 ? pk(44, 44, 72) : n > 0.47 ? pk(32, 33, 58) : n > 0.36 ? pk(24, 25, 46) : pk(17, 18, 36);
      c = mixc(c, rc & 255, (rc >>> 8) & 255, (rc >>> 16) & 255, 0.12);
      if (K.noise(x * 0.3 + 7, y * 0.3) > 0.82) c = pk(58, 58, 88);
      // the second ground: drifts of black sand, ground from the obsidian walls: fine, dark, rippled by the
      // seep of water across it, glints of glass in it; its edge broken up against the basalt
      const sandF = K.fbm(x / 150 + 11, y / 150 + 3, 3) + (B(x, y) * 0.06);
      if (sandF > 0.56) {
        const rip = Math.sin(x * 0.12 + y * 0.31 + K.noise(x / 40, y / 40) * 4) > 0.55;
        c = rip ? pk(30, 28, 40) : H2(x, y, 31) > 0.5 ? pk(20, 19, 30) : pk(24, 23, 35);
        if (H2(x, y, 33) > 0.992) c = pk(150, 190, 220);                                   // a glint of glass
        else if (H2(x >> 1, y >> 1, 34) > 0.985) c = pk(70, 80, 110);
        if (sandF < 0.6 && B(x, y) + 0.5 < (0.6 - sandF) * 25) c = mixc(c, 44, 44, 72, 0.5);   // the drift's edge
      }
      // the water's edge: darker, wet, and glowing algae in the cracks
      let wet = 9; for (let r = 1; r <= 6 && wet === 9; r += 1) if (Level.T_.isWet(at(x + r, y)) || Level.T_.isWet(at(x - r, y)) || Level.T_.isWet(at(x, y + r)) || Level.T_.isWet(at(x, y - r))) wet = r;
      if (wet < 9) { c = mixc(c, 40, 130, 168, 0.32 * (1 - wet / 9)); if (H2(x >> 1, y >> 1, 5) > 0.985) c = pk(70, 200, 210); }
      if (at(x, y - 1) === 1) c = mixc(c, 8, 8, 18, 0.6);
    }
    const bv = brood && brood(x, y); if (bv) c = bv;
    return lightIt(c, L1, T1, x, y);
  };

  // ---- the pools: the Star Cave's water
  const CPAL = [
    pk(4, 8, 22), pk(8, 18, 48), pk(14, 34, 86), pk(22, 58, 136), pk(36, 96, 186), pk(70, 150, 222), pk(140, 206, 244), pk(222, 246, 255),
    pk(4, 12, 20), pk(8, 28, 44), pk(14, 52, 72), pk(22, 90, 108), pk(38, 136, 140), pk(78, 186, 172), pk(150, 226, 206), pk(226, 250, 236),
    pk(10, 6, 24), pk(24, 14, 54), pk(46, 26, 96), pk(76, 44, 146), pk(116, 72, 196), pk(166, 116, 230), pk(214, 170, 246), pk(246, 226, 255),
  ];
  function chamfer(W, H, isSource) {
    const N = W * H, d = new Uint16Array(N);
    for (let i = 0; i < N; i++) d[i] = isSource(i) ? 0 : 60000;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; let v = d[i]; if (x > 0 && d[i - 1] + 2 < v) v = d[i - 1] + 2; if (y > 0) { if (d[i - W] + 2 < v) v = d[i - W] + 2; if (x > 0 && d[i - W - 1] + 3 < v) v = d[i - W - 1] + 3; if (x < W - 1 && d[i - W + 1] + 3 < v) v = d[i - W + 1] + 3; } d[i] = v; }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; let v = d[i]; if (x < W - 1 && d[i + 1] + 2 < v) v = d[i + 1] + 2; if (y < H - 1) { if (d[i + W] + 2 < v) v = d[i + W] + 2; if (x < W - 1 && d[i + W + 1] + 3 < v) v = d[i + W + 1] + 3; if (x > 0 && d[i + W - 1] + 3 < v) v = d[i + W - 1] + 3; } d[i] = v; }
    const out = new Uint8Array(N); for (let i = 0; i < N; i++) out[i] = Math.min(255, d[i] >> 1); return out;
  }
  function buildPools(L) {
    const tm = L.tm, seen = new Uint8Array(tm.tw * tm.th), pools = [], wet = (v) => Level.T_.isWet(v);
    for (let ty = 0; ty < tm.th; ty++) for (let tx = 0; tx < tm.tw; tx++) {
      if (seen[ty * tm.tw + tx] || !wet(tm.at(tx, ty))) continue;
      let x0 = tx, y0 = ty, x1 = tx, y1 = ty; const q = [[tx, ty]]; seen[ty * tm.tw + tx] = 1;
      while (q.length) { const [cx, cy] = q.pop(); x0 = Math.min(x0, cx); y0 = Math.min(y0, cy); x1 = Math.max(x1, cx); y1 = Math.max(y1, cy); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= tm.tw || ny >= tm.th || seen[ny * tm.tw + nx] || !wet(tm.at(nx, ny))) continue; seen[ny * tm.tw + nx] = 1; q.push([nx, ny]); } }
      const X0 = x0 * T - 8, Y0 = y0 * T - 8, PW = (x1 - x0 + 1) * T + 16, PH = (y1 - y0 + 1) * T + 16, N = PW * PH;
      const isW = new Uint8Array(N); for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const wx = X0 + x, wy = Y0 + y; if (wx >= 0 && wy >= 0 && wx < L.W && wy < L.H && wet(L.terr[wy * L.W + wx])) isW[y * PW + x] = 1; }
      const wd = chamfer(PW, PH, (i) => !isW[i]), ld = chamfer(PW, PH, (i) => isW[i]);
      const rnd = K.rng(x0 * 131 + y0 * 7), whirls = [];
      const nW = Math.max(1, Math.round((PW * PH) / (180 * 180)));
      for (let k = 0; k < nW * 3 && whirls.length < nW; k++) { const x = rnd() * PW, y = rnd() * PH, i = (y | 0) * PW + (x | 0); if (isW[i] && wd[i] > 14) whirls.push([x, y, (whirls.length % 2 ? -1 : 1) * (1.6 + rnd() * 1.4) * 32, -0.15 * 32]); }
      if (!whirls.length) whirls.push([PW / 2, PH / 2, 60, 0]);
      const inW = (x, y) => x >= 0 && y >= 0 && x < PW && y < PH && isW[(y | 0) * PW + (x | 0)] === 1;
      const vel = (x, y) => {
        let vx = 0.05, vy = 0;
        for (const [cx, cy, G, m] of whirls) { const dx = (x - cx) / 32, dy = (y - cy) / 32, r2 = dx * dx + dy * dy + 0.06; vx += ((m / 32) * dx - (G / 32) * dy) / (TAU * r2); vy += ((m / 32) * dy + (G / 32) * dx) / (TAU * r2); }
        const xi = x | 0, yi = y | 0;
        if (xi > 1 && yi > 1 && xi < PW - 2 && yi < PH - 2) {
          const d = wd[yi * PW + xi];
          if (d < 22) { const gx = wd[yi * PW + xi + 2] - wd[yi * PW + xi - 2], gy = wd[(yi + 2) * PW + xi] - wd[(yi - 2) * PW + xi], gl = Math.hypot(gx, gy); if (gl > 0) { let tx = -gy / gl, ty = gx / gl; if (tx * vx + ty * vy < 0) { tx = -tx; ty = -ty; } const sp = Math.max(0.25, Math.hypot(vx, vy)), kk = 1 - d / 22; vx = vx * (1 - kk) + tx * sp * kk; vy = vy * (1 - kk) + ty * sp * kk; } }
        }
        return [vx, vy];
      };
      const col = new Uint8Array(N), pha = new Uint8Array(N);
      for (let i = 0; i < N; i++) if (isW[i]) { const x = i % PW, y = (i / PW) | 0, n = K.fbm((X0 + x) / 30 + 9, (Y0 + y) / 30, 2); col[i] = n > 0.58 ? 2 : n > 0.4 ? 1 : 0; pha[i] = (rnd() * 255) | 0; }
      const strokeColor = (x, y, speed) => {
        const i = (y | 0) * PW + (x | 0); let lv = 2 + Math.min(3, speed * 2) + (K.noise((X0 + x) / 18 + 5, (Y0 + y) / 18) - 0.5) * 2.4 + (rnd() - 0.5) * 0.9;
        if (wd[i] < 7) lv += 2.2; else if (wd[i] < 14) lv += 1; if (wd[i] > 70 && speed < 0.35) lv -= 1;
        const n = K.fbm((X0 + x) / 70 + 40, (Y0 + y) / 70, 2), v = K.fbm((X0 + x) / 90 + 140, (Y0 + y) / 90 + 33, 2);
        let fam = 0; if (n > 0.52 && rnd() < 0.9) fam = 1; else if (v > 0.56 && rnd() < 0.85) fam = 2;
        return fam * 8 + Math.max(1, Math.min(7, Math.round(lv)));
      };
      const seeds = []; for (let y = 0; y < PH; y += 4) for (let x = 0; x < PW; x += 4) { const sx = x + rnd() * 4, sy = y + rnd() * 4; if (inW(sx, sy)) seeds.push([sx, sy]); }
      for (let k = seeds.length - 1; k > 0; k--) { const j = (rnd() * (k + 1)) | 0; const tmp = seeds[k]; seeds[k] = seeds[j]; seeds[j] = tmp; }
      for (const [sx, sy] of seeds) {
        const [v0x, v0y] = vel(sx, sy), sp = Math.hypot(v0x, v0y), Ln = (sp > 1.2 ? 9 : 12) + rnd() * 10, c = strokeColor(sx, sy, sp), thick = rnd() < 0.5 ? 3 : 2, off = (rnd() * 255) | 0, pts = [];
        for (const dir of [-1, 1]) { let x = sx, y = sy; for (let s2 = 0; s2 < Ln / 2; s2 += 0.8) { if (dir === 1 || s2 > 0) pts[dir === 1 ? "push" : "unshift"]([x, y]); let [vx, vy] = vel(x, y); let l = Math.hypot(vx, vy) || 1; const mx = x + (vx / l) * 0.4 * dir, my = y + (vy / l) * 0.4 * dir; [vx, vy] = vel(mx, my); l = Math.hypot(vx, vy) || 1; x += (vx / l) * 0.8 * dir; y += (vy / l) * 0.8 * dir; if (!inW(x, y)) break; } }
        for (let k = 0; k < pts.length; k++) { const [x, y] = pts[k], [vx, vy] = vel(x, y), l = Math.hypot(vx, vy) || 1, nx = -vy / l, ny = vx / l, tp = k === 0 || k === pts.length - 1 ? 1 : thick; for (let w = 0; w < tp; w++) { const px = (x + nx * (w - (tp - 1) / 2)) | 0, py = (y + ny * (w - (tp - 1) / 2)) | 0; if (!inW(px, py)) continue; const i = py * PW + px; col[i] = c; pha[i] = (off + k * 9) & 255; } }
      }
      for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) { const i = y * PW + x; if (!isW[i] || !isW[i + PW]) continue; const a = col[i] & 7, b2 = col[i + PW] & 7; if (a - b2 >= 3 && rnd() < 0.6) col[i + PW] = (col[i + PW] & 24) + Math.max(0, b2 - 1); }
      pools.push({ X0, Y0, PW, PH, isW, wd, ld, col, pha });
    }
    return (L.gpools = pools);
  }
  // each pool keeps its own canvas; the light on it is repainted where it is seen (and, while the frame rate
  // is tight, only every other or third frame: the strokes' flow is slow, a frame old doesn't show)
  R3.glowPools = (ctx, L, ox, oy, LW, LH, t) => {
    const pools = L.gpools || buildPools(L);
    const flow = (t * 34) & 255, flow2 = (t * 13 + 128) & 255, breathe = Math.sin(t * 0.5), heroes = Level.heroes || [];
    const lazy = K.perf.level > 0 && (K.perf.frame % (K.perf.level + 1)) !== 0;
    for (const P of pools) {
      const x0 = Math.max(P.X0, ox), y0 = Math.max(P.Y0, oy), x1 = Math.min(P.X0 + P.PW, ox + LW), y1 = Math.min(P.Y0 + P.PH, oy + LH);
      if (x1 <= x0 || y1 <= y0) continue;
      const w = x1 - x0, h = y1 - y0, lx0 = x0 - P.X0, ly0 = y0 - P.Y0;
      if (!P.cv) { [P.cv, P.cx] = K.canvas(P.PW, P.PH); P.im = P.cx.createImageData(P.PW, P.PH); P.out = new Uint32Array(P.im.data.buffer); P.upd = null; }
      const U = P.upd, covered = U && lx0 >= U[0] && ly0 >= U[1] && lx0 + w <= U[2] && ly0 + h <= U[3];
      if (!(lazy && covered)) {
        const out = P.out, PW = P.PW;
        for (let y = 0; y < h; y++) {
          const ly = ly0 + y, wy = y0 + y;
          for (let x = 0; x < w; x++) {
            const lx = lx0 + x, i = ly * PW + lx, wx = x0 + x;
            if (!P.isW[i]) { const l = P.ld[i]; if (l <= 2 && l > 0) { const f = Math.sin(t * 1.6 + wx * 0.15 + wy * 0.11) * 0.5 + 0.5; out[i] = f > 0.6 ? CPAL[5] : f > 0.3 ? CPAL[4] : 0; } else out[i] = 0; continue; }
            const c0 = P.col[i], fam = c0 & 24; let lv = c0 & 7;
            const ph = (P.pha[i] - flow) & 255; if (ph < 22) lv += 2; else if (ph < 60) lv += 1;
            if (((P.pha[i] - flow2) & 255) < 10) lv += 1;
            if (breathe > 0.6 && lv >= 5) lv += 1;
            for (let k = 0; k < heroes.length; k++) { const q = heroes[k], dx = wx - q.x, dy = wy - q.y; if (dx * dx + dy * dy < 1400) { lv += 1; break; } }
            let c = CPAL[fam + (lv > 7 ? 7 : lv)];
            if (H2(wx >> 1, wy >> 1, (t * 3) | 0) > 0.9978) c = CPAL[7];
            out[i] = c;
          }
        }
        P.cx.putImageData(P.im, 0, 0, lx0, ly0, w, h); P.upd = [lx0, ly0, lx0 + w, ly0 + h];
      }
      ctx.drawImage(P.cv, lx0, ly0, w, h, x0 - ox, y0 - oy, w, h);
    }
  };
})();
