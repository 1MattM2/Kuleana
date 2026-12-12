// Per-pixel animated water for the visible screen area.
// Depth = distance from shore (baked in World). Colours come from the source water tile,
// recoloured into turquoise bands near the shore like the shoreline tile in docs/.
// Motion is deliberately slow: two copies of the water pattern drift past each other
// (an evolving shimmer, not a sliding texture), swells roll in every few seconds, and the
// tide rushes up the sand and slowly drains back.
(function () {
  const pk = K.rgb;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);

  const RAMPS = {
    mid: [pk(10, 126, 152), pk(14, 142, 166), pk(24, 162, 180), pk(70, 196, 206)],
    shallow: [pk(18, 172, 182), pk(24, 190, 190), pk(46, 208, 198), pk(112, 230, 214)],
    vshallow: [pk(40, 202, 194), pk(66, 218, 200), pk(104, 232, 210), pk(164, 242, 226)],
    river: [pk(26, 176, 190), pk(32, 192, 198), pk(58, 210, 206), pk(128, 236, 222)],
    riverDeep: [pk(16, 144, 170), pk(22, 160, 182), pk(38, 180, 194), pk(92, 214, 214)],
    deep: null,
  };
  const FOAM = pk(250, 254, 252), FOAM2 = pk(204, 244, 238), CREST = pk(226, 250, 246), SPARK = pk(236, 252, 255);
  const SWASH = pk(96, 224, 208), SWASH2 = pk(150, 238, 222);

  let level, canvas, ctx, img, out, vwC = 0, vhC = 0, TS = 32, TM = 31;

  const Water = (window.Water = {});
  Water.init = function (A) {
    const tx = A.px.tex_water;
    TS = tx.w; TM = TS - 1;
    const tex = tx.data;
    const lum = Array.from(tex, (c) => (c & 255) * 0.3 + ((c >>> 8) & 255) * 0.59 + ((c >>> 16) & 255) * 0.11);
    const sorted = lum.slice().sort((a, b) => a - b);
    const q = [sorted[(sorted.length * 0.62) | 0], sorted[(sorted.length * 0.86) | 0], sorted[(sorted.length * 0.965) | 0]];
    level = new Uint8Array(tex.length);
    const sums = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    for (let i = 0; i < tex.length; i++) {
      const l = lum[i] < q[0] ? 0 : lum[i] < q[1] ? 1 : lum[i] < q[2] ? 2 : 3;
      level[i] = l;
      const c = tex[i];
      sums[l][0] += c & 255; sums[l][1] += (c >>> 8) & 255; sums[l][2] += (c >>> 16) & 255; sums[l][3]++;
    }
    // deep-water tones are the source tile's own colours, averaged per brightness level
    RAMPS.deep = sums.map((s) => (s[3] ? pk((s[0] / s[3]) | 0, (s[1] / s[3]) | 0, (s[2] / s[3]) | 0) : pk(20, 110, 140)));
  };

  function ensure(vw, vh) {
    if (vw === vwC && vh === vhC) return;
    vwC = vw; vhC = vh;
    [canvas, ctx] = K.canvas(vw, vh);
    img = ctx.createImageData(vw, vh);
    out = new Uint32Array(img.data.buffer);
  }

  // Open ocean far from any shore (the title screen): the same water texture and shimmer as the
  // island's sea, in its deep tones, with slow trenches and shoals, long swells that sometimes break
  // into whitecaps, sparkles, and the shadows of sea life passing underneath.
  let patch = null, pw = 0, ph2 = 0;
  Water.renderDeep = function (dst, camX, camY, vw, vh, t) {
    ensure(vw, vh);
    const deep = RAMPS.deep, mid = RAMPS.mid, G = 4, gw = Math.ceil(vw / G) + 2, gh = Math.ceil(vh / G) + 2;
    if (!patch || pw !== gw || ph2 !== gh) { patch = new Float32Array(gw * gh); pw = gw; ph2 = gh; }
    const ox = Math.floor(camX / G), oy = Math.floor(camY / G);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) patch[gy * gw + gx] = K.fbm((ox + gx) * G / 260 + t * 0.012, (oy + gy) * G / 260, 3);
    const aX = t * 1.3, aY = t * 0.55, bX = -t * 0.9 + 13, bY = t * 0.75 + 7, sparkFrame = Math.floor(t * 2);
    Water._swim.tick(camX, camY, vw, vh, t); const swim = Water._swim.raster(camX, camY, vw, vh, t), SM = Water._swim.mask;
    for (let y = 0; y < vh; y++) {
      const wy = camY + y, row = y * vw, gy = ((wy >> 2) - oy) * gw;
      for (let x = 0; x < vw; x++) {
        const wx = camX + x;
        const la = level[(((wx + aX) | 0) & TM) + ((((wy + aY) | 0) & TM) * TS)];
        const lb = level[(TM - (((wx + bX) | 0) & TM)) + ((((wy + bY) | 0) & TM) * TS)];
        const lv = la > lb ? la : lb, dith = BAYER[(wx & 3) | ((wy & 3) << 2)];
        const pv = patch[gy + (wx >> 2) - ox] + dith * 0.08;
        let c = pv > 0.64 ? mid[lv] : pv < 0.36 ? deep[lv > 0 ? lv - 1 : 0] : deep[lv];
        // long swells rolling across, now and then cresting white
        const ph = (wx * 0.55 + wy) * 0.016 - t * 0.32 + K.noise(wx * 0.008, wy * 0.008) * 0.9;
        const f = ph - Math.floor(ph);
        if (f < 0.07) {
          const brk = K.noise(wx * 0.025 + t * 0.04, wy * 0.025);
          if (brk > 0.71) c = f < 0.03 ? CREST : RAMPS.vshallow[2];
          else if (brk > 0.5) c = mid[lv < 3 ? lv + 1 : 3];
        }
        if (lv >= 2 && K.hash2(wx >> 1, wy >> 1, sparkFrame) > 0.9975) c = SPARK;
        if (swim) { const m = SM[row + x]; if (m === 1) c = Water._swim.shadowOf(c, 0.52); else if (m === 2) c = Water._swim.shadowOf(c, 0.8); }
        out[row + x] = c;
      }
    }
    ctx.putImageData(img, 0, 0);
    dst.drawImage(canvas, 0, 0);
  };

  // Passing under the title's open sea now and then: a few small sharks together, as dark silhouettes. Each swims along its own trail, its body bending in a wave that runs to
  // the tail (the same shapes and motion as the cave's), and the water over it is darkened pixel by pixel.
  const swimmers = []; let nextSwim = 2, lastT = null, smask = null;
  const SHAPES = {
    whale: { len: 104, speed: 16, wave: 4, freq: 2.2, body: (q) => (q < 0.07 ? 8.5 + q * 30 : q < 0.32 ? 10.6 - (q - 0.07) * 5 : Math.max(1.4, 9.4 * Math.pow(1 - (q - 0.32) / 0.66, 1.25))), P0: 0.2, PL: 0.15, PS: 12, pel: 6, tail: 11 },
    lemon: { len: 44, speed: 32, wave: 3, freq: 4.5, body: (q) => (q < 0.1 ? 1.6 + q * 26 : q < 0.36 ? 4.2 : Math.max(0.8, 4.2 * Math.pow(1 - (q - 0.36) / 0.6, 1.3))), P0: 0.24, PL: 0.13, PS: 7, pel: 3, tail: 5.5 },
  };
  function swimTick(camX, camY, vw, vh, t) {
    const dt = lastT === null ? 0 : Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
    nextSwim -= dt;
    if (nextSwim <= 0 && swimmers.length < 4) {
      const whale = false, dir = Math.random() < 0.5 ? 1 : -1;   // (small sharks only: no whale shark on the title)
      const y0 = camY + vh * (0.2 + Math.random() * 0.6), x0 = dir > 0 ? camX - 140 : camX + vw + 140, a = dir > 0 ? (Math.random() - 0.5) * 0.4 : Math.PI + (Math.random() - 0.5) * 0.4;
      const n = whale ? 1 : 2 + ((Math.random() * 2) | 0);
      for (let k = 0; k < n; k++) swimmers.push({ kind: whale ? "whale" : "lemon", x: x0 - Math.cos(a) * k * 40 + (Math.random() - 0.5) * 20, y: y0 + (k - (n - 1) / 2) * 26 + (Math.random() - 0.5) * 10, a, a0: a, trail: [], ph: Math.random() * 6, life: 0 });
      nextSwim = whale ? 14 + Math.random() * 10 : 9 + Math.random() * 9;
    }
    for (const c of swimmers) {
      const S = SHAPES[c.kind]; c.life += dt;
      c.a = c.a0 + Math.sin(t * 0.25 + c.ph) * 0.35;
      const sp = S.speed * (0.85 + 0.15 * Math.sin(t * 0.7 + c.ph));
      c.x += Math.cos(c.a) * sp * dt; c.y += Math.sin(c.a) * sp * dt;
      const last = c.trail[0]; if (!last || Math.hypot(last[0] - c.x, last[1] - c.y) > 2) { c.trail.unshift([c.x, c.y]); if (c.trail.length > S.len) c.trail.length = S.len; }
    }
    for (let k = swimmers.length - 1; k >= 0; k--) { const c = swimmers[k]; if (c.life > 8 && (c.x < camX - 400 || c.x > camX + vw + 400)) swimmers.splice(k, 1); }
  }
  function swimRaster(camX, camY, vw, vh, t) {
    if (!smask || smask.length !== vw * vh) smask = new Uint8Array(vw * vh); else smask.fill(0);
    let any = false;
    for (const c of swimmers) {
      const S = SHAPES[c.kind], tr = c.trail; if (tr.length < 6) continue;
      const n = 14, pts = [];
      for (let k = 0; k <= n; k++) {
        const q = k / n, idx = Math.min(tr.length - 1, Math.round(q * (S.len / 2))), p = tr[idx], p2 = tr[Math.max(0, idx - 1)];
        let nx = -(p2[1] - p[1]), ny = p2[0] - p[0]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        const w = Math.sin(q * 5 - t * S.freq + c.ph) * q * q * S.wave; pts.push([p[0] + nx * w, p[1] + ny * w, q]);
      }
      const fins = (q) => { let f = 0; if (q > S.P0 && q < S.P0 + S.PL) f = Math.max(f, S.PS * (1 - (q - S.P0) / S.PL) * Math.min(1, (q - S.P0) / 0.035)); if (q > 0.58 && q < 0.66) f = Math.max(f, S.pel * (1 - (q - 0.58) / 0.08)); if (q > 0.9) f = Math.max(f, S.tail * Math.pow((q - 0.9) / 0.1, 0.8)); return f; };
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
      const pad = c.kind === "whale" ? 30 : 14, bx0 = Math.max(0, Math.floor(x0 - pad - camX)), by0 = Math.max(0, Math.floor(y0 - pad - camY)), bx1 = Math.min(vw - 1, Math.ceil(x1 + pad - camX)), by1 = Math.min(vh - 1, Math.ceil(y1 + pad - camY));
      for (let sy = by0; sy <= by1; sy++) for (let sx = bx0; sx <= bx1; sx++) {
        const wx = sx + camX + 0.5, wy = sy + camY + 0.5; let best = 1e9, bs = 0, along = 0;
        for (let k = 0; k < pts.length - 1; k++) { const ax = pts[k][0], ay = pts[k][1], dx = pts[k + 1][0] - ax, dy = pts[k + 1][1] - ay, ll = dx * dx + dy * dy || 1, raw = ((wx - ax) * dx + (wy - ay) * dy) / ll, tt = Math.max(0, Math.min(1, raw)), d = Math.hypot(ax + dx * tt - wx, ay + dy * tt - wy); if (d < best) { best = d; bs = pts[k][2] + (pts[k + 1][2] - pts[k][2]) * tt; along = k === 0 && raw < 0 ? raw : k === pts.length - 2 && raw > 1 ? raw - 1 : 0; } }
        const capR = along < 0 ? S.body(0) : along > 0 ? 0.6 : 1e9, w = Math.min(capR, S.body(bs) + fins(bs)), i = sy * vw + sx;
        if (best < w) { smask[i] = 1; any = true; } else if (best < w + 1.5 && smask[i] === 0) smask[i] = 2;
      }
    }
    return any;
  }
  const shadowOf = (c, k) => { const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255; return (255 << 24) | (((b * k) | 0) << 16) | (((g * k) | 0) << 8) | ((r * k) | 0); };
  Water._swim = { tick: swimTick, raster: swimRaster, shadowOf, get mask() { return smask; } };
  // ---------------------------------------------------------------- the shore and sea, painted off the main thread
  // `Wd` is the water map to draw: the island (World) by default, or a sea level's own (js/sea.js).
  // Every visible pixel of water is computed each time it is painted, which on the sea levels (shoreline
  // everywhere) was most of a frame. So the painting runs in a Web Worker on another core: the game always
  // draws the newest finished water, shifted by however far the camera has moved since it was asked for
  // (it is painted with a margin, so a shift never shows an edge), and asks for the next one. The water's
  // motion is slow, so a frame or two of age is invisible. Without workers it runs here, every other frame.
  //
  // makeKernel() is self-contained (its own copy of K.noise / K.hash2, same seed and maths) so the very
  // same code can be shipped to the worker as text.
  function makeKernel() {
    const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    const NS = 256, NM = 255, lat = new Float32Array(NS * NS); { const r = rng(1337); for (let i = 0; i < lat.length; i++) lat[i] = r(); }
    const noise = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      const x0 = xi & NM, y0 = yi & NM, x1 = (x0 + 1) & NM, y1 = (y0 + 1) & NM, a = lat[y0 * NS + x0], b = lat[y0 * NS + x1], c = lat[y1 * NS + x0], d = lat[y1 * NS + x1];
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    };
    const hash2 = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((s | 0) + 1, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);
    let level = null, TS = 32, TM = 31, R = null;
    // the large slow noise the tide and swells follow, on an 8px grid; the tide itself on a 4px grid
    let NZ = null, nzW = 0, nzX = 0, nzY = 0, TR = null, TU = null, tgW = 0, tgX = 0, tgY = 0;
    const nzAt = (wx, wy) => { const fx = wx / 8 - nzX, fy = wy / 8 - nzY, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, o = j * nzW + i; return (NZ[o] * (1 - u) + NZ[o + 1] * u) * (1 - v) + (NZ[o + nzW] * (1 - u) + NZ[o + nzW + 1] * u) * v; };
    // asymmetric wave cycle: a quick rush up the beach, a slow drain back (reach 0..1)
    function tideGrid(camX, camY, vw, vh, t) {
      const gx0 = Math.floor(camX / 4) - 1, gy0 = Math.floor(camY / 4) - 1, gw = Math.ceil(vw / 4) + 3, gh = Math.ceil(vh / 4) + 3;
      if (!TR || TR.length < gw * gh) { TR = new Float32Array(gw * gh); TU = new Uint8Array(gw * gh); }
      tgW = gw; tgX = gx0; tgY = gy0;
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
        const wx = (gx0 + i) * 4, wy = (gy0 + j) * 4;
        let ph = t * 0.12 + wx * 0.0032 + wy * 0.0024 + nzAt(wx, wy) * 0.35; ph -= Math.floor(ph);
        const rush = ph < 0.33, o = j * gw + i;
        TU[o] = rush ? 1 : 0; TR[o] = rush ? Math.sin((ph / 0.33) * Math.PI * 0.5) : Math.cos(((ph - 0.33) / 0.67) * Math.PI * 0.5);
      }
    }
    let rushing = false;
    const tideAt = (wx, wy) => { const fx = wx / 4 - tgX, fy = wy / 4 - tgY, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, o = j * tgW + i; rushing = TU[(j + (v > 0.5 ? 1 : 0)) * tgW + i + (u > 0.5 ? 1 : 0)] === 1; return (TR[o] * (1 - u) + TR[o + 1] * u) * (1 - v) + (TR[o + tgW] * (1 - u) + TR[o + tgW + 1] * u) * v; };
    function init(o) { level = o.level; TS = o.TS; TM = TS - 1; R = o.R; }
    // M: { W, H, flags (1 land, 2 open ocean, 4 beach near the ocean), dist (to shore: depth in water, distance
    // to the water on land), sea }
    // (a Sea Roads map: M.x0/M.y0 place a window of the world, M.see makes the water see-through over the floor drawn
    //  under it, deep water opaque; o.cloud (the light pass's cloud field) keeps the sun's glints out of the shade)
    function paint(out, M, camX, camY, vw, vh, t, o) {
      {
        const gx0 = Math.floor(camX / 8) - 1, gy0 = Math.floor(camY / 8) - 1, gw = Math.ceil(vw / 8) + 3, gh = Math.ceil(vh / 8) + 3;
        if (!NZ || NZ.length < gw * gh) NZ = new Float32Array(gw * gh);
        nzW = gw; nzX = gx0; nzY = gy0;
        for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) NZ[j * gw + i] = noise((gx0 + i) * 8 * 0.012, (gy0 + j) * 8 * 0.012);
      }
      tideGrid(camX, camY, vw, vh, t);
      const W = M.W, H = M.H, F = M.flags, D = M.dist, sea = M.sea, X0 = M.x0 | 0, Y0 = M.y0 | 0, SEE = !!M.see;
      const CL = o && o.cloud && o.cloud.k > 0.02 ? o.cloud : null;
      const shaded = (wx, wy) => { const X = wx * 0.8 - wy * 0.6, Y = wx * 0.6 + wy * 0.8; return noise((X + CL.ax) / CL.s1, (Y + CL.ay) / CL.s1) * 0.65 + noise((X + CL.bx) / CL.s2 + 31.7, (Y + CL.by) / CL.s2) * 0.35 > CL.thr; };
      const deep = R.deep, mid = R.mid, shallow = R.shallow, vshallow = R.vshallow, river = R.river, riverDeep = R.riverDeep;
      const FOAM = R.FOAM, FOAM2 = R.FOAM2, CREST = R.CREST, SPARK = R.SPARK, SWASH = R.SWASH, SWASH2 = R.SWASH2;
      const aX = t * 1.3, aY = t * 0.55, bX = -t * 0.9 + 13, bY = t * 0.75 + 7, flow = t * 5, sparkFrame = Math.floor(t * 2), lace3 = (t * 3) | 0;
      for (let y = 0; y < vh; y++) {
        const wy = camY + y, row = y * vw, riverWob = (Math.sin(wy * 0.05 + t * 0.6) * 0.8) | 0;
        if (wy - Y0 < 0 || wy - Y0 >= H) { out.fill(deep[0], row, row + vw); continue; }
        const rowW = (wy - Y0) * W - X0;
        for (let x = 0; x < vw; x++) {
          const wx = camX + x;
          if (wx - X0 < 0 || wx - X0 >= W) { out[row + x] = deep[0]; continue; }
          const i = rowW + wx, f = F[i];
          if (f & 1) {
            // waves washing up the beach
            if (f & 4) {
              const l = D[i];
              if (l < 8) {
                const reach = tideAt(wx, wy) * 6.5;
                if (l < reach) { const front = reach - l; out[row + x] = front < 1.4 ? FOAM : front < 2.4 && ((wx + wy) & 1) ? FOAM2 : ((wx ^ wy) & 1) ? SWASH : SWASH2; continue; }
                if (!rushing && l < reach + 3 && hash2(wx, wy, lace3) > 0.82) { out[row + x] = FOAM2; continue; }   // foam lace left as it drains
              }
            }
            out[row + x] = 0; continue;
          }
          const d = D[i], dith = BAYER[(wx & 3) | ((wy & 3) << 2)];
          // two drifting copies of the water pattern: a slow, evolving shimmer
          const la = level[(((wx + aX) | 0) & TM) + ((((wy + aY) | 0) & TM) * TS)], lb = level[(TM - (((wx + bX) | 0) & TM)) + ((((wy + bY) | 0) & TM) * TS)], lv = la > lb ? la : lb;
          if (f & 2) {
            let de = d, lace = false;
            if (d < 16) { de = d + tideAt(wx, wy) * 6.5; lace = !rushing; }
            let c, ab = 255;
            if (de < 2.5) c = FOAM;
            else if (de < 4.5 && hash2(wx >> 1, wy, sparkFrame) > 0.45) c = FOAM2;
            else if (lace && de < 9 && hash2(wx, wy, sparkFrame) > 0.86) c = FOAM2;
            else {
              const band = de + dith * 7;
              c = band > 54 ? deep[lv] : band > 32 ? mid[lv] : band > 16 ? shallow[lv] : vshallow[lv];
              // see-through: the floor shows under shallow water, fading out by the deep band (a few dithered steps)
              if (SEE) ab = band < 12 ? 84 : band < 20 ? 112 : band < 30 ? 146 : band < 40 ? 184 : band < 52 ? 222 : 255;
              // swells: crest lines rolling slowly toward the shore (out among the atolls, long thin lines across)
              if (d > 8 && d < 84) {
                const nz = nzAt(wx, wy), ph = sea ? (wx * 0.45 + wy) * 0.021 + d * 0.012 + t * 0.1 + nz * 0.8 : d * 0.034 + t * 0.1 + nz * 0.7, fr = ph - Math.floor(ph);
                if (fr < (sea ? 0.08 : 0.15)) {
                  const brk = sea ? noise(wx * 0.07 + t * 0.05, wy * 0.07) : noise(wx * 0.02 + t * 0.03, wy * 0.02), need = sea ? 0.62 + d * 0.002 : 0.46 + d * 0.004;
                  if (brk > need) {
                    if (SEE) ab = ab < 200 ? ab + 56 : 255;
                    if (sea) c = fr < 0.035 && brk > need + 0.06 ? vshallow[3] : shallow[lv < 3 ? lv + 1 : 3];
                    else if (fr < 0.06) c = CREST;
                    else if (fr < 0.11) c = vshallow[3];
                    else if (brk > need + 0.08) c = shallow[lv < 3 ? lv + 1 : 3];
                  }
                }
              }
              if (band > 26 && lv >= 2 && hash2(wx >> 1, wy >> 1, sparkFrame) > 0.997 && !(CL && shaded(wx, wy))) { c = SPARK; ab = 255; }
            }
            out[row + x] = ab === 255 ? c : (c & 0x00ffffff) | (ab << 24);
          } else {
            // river / lagoon: the water flows gently south
            const lr = level[((wx + riverWob) & TM) + ((((wy - flow) | 0) & TM) * TS)], lv2 = lr > lb ? lr : lb;
            let c;
            if (d <= 1) c = FOAM2;
            else if (d <= 2 && hash2(wx, wy >> 1, sparkFrame) > 0.5) c = SWASH2;
            else c = d + dith * 4 > 26 ? riverDeep[lv2] : river[lv2];
            const ph = wy * 0.045 - t * 0.4 + noise(wx * 0.08, wy * 0.02) * 2.2, fr = ph - Math.floor(ph);
            if (d > 3 && fr < 0.04 && noise(wx * 0.15, wy * 0.05 - t * 0.3) > 0.56) c = vshallow[3];
            if (lv2 >= 2 && hash2(wx >> 1, wy >> 1, sparkFrame + 3) > 0.995) c = SPARK;
            out[row + x] = c;
          }
        }
      }
    }
    return { init, paint };
  }
  // the worker's side: keep the maps, paint frames into the buffers handed over, hand them back
  function workerMain() {
    const K = makeKernel(), maps = {};
    onmessage = (e) => {
      const m = e.data;
      if (m.k === "init") K.init(m);
      else if (m.k === "map") maps[m.id] = m;
      else if (m.k === "drop") delete maps[m.id];
      else if (m.k === "paint") { const M = maps[m.id]; if (M) K.paint(new Uint32Array(m.buf), M, m.x, m.y, m.w, m.h, m.t, m.o); postMessage(m, [m.buf]); }
    };
  }
  // flags + distance: the five per-pixel arrays of a water map packed into two
  function pack(Wd) {
    if (Wd.flags && Wd.dist) return Wd;        // (already packed: a Sea Roads window, with its own x0, y0 and see)
    const N = Wd.W * Wd.H, flags = new Uint8Array(N), dist = new Uint8Array(N), terr = Wd.terr, wd = Wd.waterDist, ld = Wd.landDist, oc = Wd.oceanMask, no = Wd.nearOcean;
    for (let i = 0; i < N; i++) { if (terr[i] !== 0) { flags[i] = 1 | (no[i] ? 4 : 0); dist[i] = ld[i]; } else { flags[i] = oc[i] ? 2 : 0; dist[i] = wd[i]; } }
    return { W: Wd.W, H: Wd.H, flags, dist, sea: !!Wd.sea };
  }
  const MARGIN = 14;
  let kernel = null, worker = null, sent = null, mapSeq = 0, curMap = null, wCanvas = null, wCtx = null, have = null, pending = false, spare = [], useWorker = true;
  const localMaps = new Map(), sentMaps = [];
  function kernelInit() {
    return { k: "init", level, TS, R: { deep: RAMPS.deep, mid: RAMPS.mid, shallow: RAMPS.shallow, vshallow: RAMPS.vshallow, river: RAMPS.river, riverDeep: RAMPS.riverDeep, FOAM, FOAM2, CREST, SPARK, SWASH, SWASH2 } };
  }
  function startWorker() {
    if (worker || !useWorker) return worker;
    try {
      const src = makeKernel.toString() + "\n(" + workerMain.toString() + ")();";
      worker = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
      worker.onmessage = (e) => { const m = e.data; pending = false; if (m.id !== (curMap && curMap.id)) { spare.push(m.buf); return; } if (have) spare.push(have.buf); have = m; have.fresh = true; };
      worker.onerror = () => { useWorker = false; worker = null; };
      worker.postMessage(kernelInit());
    } catch (e) { useWorker = false; worker = null; }
    return worker;
  }
  Water.render = function (dst, camX, camY, vw, vh, t, Wd) {
    Wd = Wd || World;
    if (startWorker()) {
      // a new map (a level loaded): hand it over once; the worker keeps it
      if (!curMap || curMap.wd !== Wd) {
        // the worker keeps the last two maps (the island and the land you're in), so going back and forth is free
        let m = sentMaps.find((q) => q.wd === Wd);
        if (!m) {
          const P = pack(Wd); m = { wd: Wd, id: ++mapSeq };
          worker.postMessage({ k: "map", id: m.id, W: P.W, H: P.H, flags: P.flags, dist: P.dist, sea: P.sea, x0: P.x0 | 0, y0: P.y0 | 0, see: !!P.see }, [P.flags.buffer, P.dist.buffer]);
          sentMaps.unshift(m); while (sentMaps.length > 2) worker.postMessage({ k: "drop", id: sentMaps.pop().id });
        }
        curMap = m;
        // (a window moved on over the same world, Wd.cont: the last water stays up, shifted, until the new one lands)
        if (have && !Wd.cont) { spare.push(have.buf); have = null; }
      }
      const w = vw + MARGIN * 2, h = vh + MARGIN * 2;
      if (!wCanvas || wCanvas.width !== w || wCanvas.height !== h) { [wCanvas, wCtx] = K.canvas(w, h); spare = []; if (have) have = null; }
      if (have && have.fresh && have.w === w && have.h === h) { wCtx.putImageData(new ImageData(new Uint8ClampedArray(have.buf), w, h), 0, 0); have.fresh = false; }
      // ask for the next frame as soon as the worker is free (one in flight at a time)
      if (!pending) {
        let buf = spare.pop(); if (!buf || buf.byteLength !== w * h * 4) buf = new ArrayBuffer(w * h * 4);
        pending = true; worker.postMessage({ k: "paint", id: curMap.id, x: camX - MARGIN, y: camY - MARGIN, w, h, t: t + 0.016, buf, o: Wd.paintOpt || null }, [buf]);
      }
      if (have && have.w === w && have.h === h) {
        const dx = have.x - camX, dy = have.y - camY;
        if (dx <= 0 && dy <= 0 && dx >= -MARGIN * 2 && dy >= -MARGIN * 2) { dst.drawImage(wCanvas, dx, dy); return; }
        dst.drawImage(wCanvas, dx, dy);        // the camera jumped: the stale water for a frame, until the new one lands
      }
      return;
    }
    // no worker: paint here, every other frame (in between, last frame's water shifted with the camera)
    if (!kernel) { kernel = makeKernel(); kernel.init(kernelInit()); }
    ensure(vw, vh);
    if (sent && (sent.wd === Wd || Wd.cont) && sent.vw === vw && sent.vh === vh && !sent.skipped && Math.abs(camX - sent.x) < 6 && Math.abs(camY - sent.y) < 6) { sent.skipped = true; dst.drawImage(canvas, sent.x - camX, sent.y - camY); return; }
    sent = { wd: Wd, vw, vh, x: camX, y: camY, skipped: false };
    let P = localMaps.get(Wd); if (!P) { P = pack(Wd); localMaps.clear(); localMaps.set(Wd, P); }
    kernel.paint(out, P, camX, camY, vw, vh, t, Wd.paintOpt || null);
    ctx.putImageData(img, 0, 0);
    dst.drawImage(canvas, 0, 0);
  };
  Water._workerOff = () => { useWorker = false; if (worker) worker.terminate(); worker = null; };   // (tests)
})();
