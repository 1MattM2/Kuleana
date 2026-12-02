// Sculpt: making the ruins' carvings read as carved stone, not coloured shapes.
// Two tools:
//   - realize(canvas): a weathering pass over any carving already painted. Its light and dark are read as
//     relief (a height), which is smoothed and lit again from the top-left, so every carved edge catches
//     the light on one side and falls into shadow on the other; recesses gather a soft shadow (occlusion);
//     then the stone ages: pitted basalt (vesicles), chipped edges, rain-streaks of grime down from the
//     top, a crack or two, and lichen (pale grey-green and ochre crusts) on the faces that look up. Every
//     colour is snapped back to the master palette, so it still belongs to the game.
//   - face(w, h, opts): a Kū face (the island's carving language, props.kuFace) cut as a true relief: a
//     height map from the carving's codes on a rounded block, lit, occluded and weathered, eyes of shell
//     inlay set deep in their sockets (not staring), the mouth a real hollow.
(function () {
  const S = (window.Sculpt = {});
  const H2 = K.hash2;
  // the master palette, for snapping
  let LIST = null; const CACHE = new Map();
  function list() { if (LIST) return LIST; LIST = []; for (const k in PAL.R) for (const c of PAL.R[k]) LIST.push(c); return LIST; }
  S.snap = (r, g, b) => {
    const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2); let v = CACHE.get(key); if (v !== undefined) return v;
    let best = 0, bd = 1e9; for (const c of list()) { const dr = c[0] - r, dg = c[1] - g, db = c[2] - b, d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11; if (d < bd) { bd = d; best = c; } }
    v = (255 << 24) | (best[2] << 16) | (best[1] << 8) | best[0]; CACHE.set(key, v); return v;
  };
  const L = (() => { const l = Math.hypot(-0.55, -0.62, 0.56); return [-0.55 / l, -0.62 / l, 0.56 / l]; })();
  const lum = (v) => (v & 255) * 0.3 + ((v >>> 8) & 255) * 0.59 + ((v >>> 16) & 255) * 0.11;
  const isMoss = (v) => { const r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255; return g > r + 18 && g > b + 8; };
  const isPaint = (v) => { const r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255; return r > g + 50 || (b > r + 30 && b > 90) || (r > 200 && g > 160 && b < 90); };
  // o: { relief (how much the tones read as height), ao, pits, lichen, grime, cracks, chips, seed }
  S.realizeData = function (d, w, h, o) {
    o = o || {};
    const N = w * h, Hm = new Float32Array(N), Hs = new Float32Array(N), M = new Uint8Array(N), seed = o.seed || 1, relief = o.relief === undefined ? 1 : o.relief;
    for (let i = 0; i < N; i++) { const v = d[i]; if (v >>> 24 < 128) continue; M[i] = isPaint(v) ? 2 : isMoss(v) ? 3 : 1; Hm[i] = lum(v) / 255; }
    // smooth the height (and let the silhouette fall away: edges are lower)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!M[i]) continue;
      let s = 0, n = 0, edge = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h || !M[yy * w + xx]) { edge++; continue; } s += Hm[yy * w + xx]; n++; }
      Hs[i] = (s / n) - edge * 0.05;
    }
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h || !M[y * w + x] ? -0.2 : Hs[y * w + x]);
    const out = new Uint32Array(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!M[i]) continue;
      const v = d[i]; let r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255;
      // the light on the relief
      const gx = (at(x + 1, y) - at(x - 1, y)) * 2.2 * relief, gy = (at(x, y + 1) - at(x, y - 1)) * 2.2 * relief, nl = Math.hypot(gx, gy, 1);
      const dot = (-gx * L[0] - gy * L[1] + L[2]) / nl;
      let f = 0.72 + 0.48 * dot;
      // occlusion: how far below its neighbourhood it lies
      if (o.ao !== 0) { let s = 0, n = 0; for (let dy = -3; dy <= 3; dy += 2) for (let dx = -3; dx <= 3; dx += 2) { s += at(x + dx, y + dy); n++; } const cav = s / n - Hs[i]; if (cav > 0) f -= cav * (o.ao || 1.6); }
      // the base of a thing in its own shadow, a little
      if (o.foot) f -= Math.max(0, (y - h * 0.82) / (h * 0.18)) * 0.12;
      // rain grime: streaks run down from the tops of things
      if (o.grime !== 0) { const st = K.noise(x * 0.55 + seed, 3.7) * K.noise(x * 0.13, y * 0.03 + seed); if (st > 0.42) f -= (st - 0.42) * (o.grime || 0.5); }
      r *= f; g *= f; b *= f;
      if (M[i] === 1) {
        // vesicles: little pits in the basalt (a dark pixel with a lit lip below-right)
        if (o.pits !== 0 && H2(x, y, seed + 11) > 1 - (o.pits || 0.035)) { r *= 0.55; g *= 0.55; b *= 0.55; }
        // lichen: crusts on the faces that look up and out
        if (o.lichen && gy < 0.05 && K.fbm(x / 6 + seed, y / 6, 2) > 1 - o.lichen * 0.55) { const k = H2(x >> 1, y >> 1, seed) > 0.5; r = k ? 156 : 176; g = k ? 166 : 168; b = k ? 128 : 104; }
      }
      out[i] = S.snap(Math.max(0, Math.min(255, r)) | 0, Math.max(0, Math.min(255, g)) | 0, Math.max(0, Math.min(255, b)) | 0);
    }
    // cracks: a random walk down the stone, dark with a lit edge
    const rnd = K.rng(seed * 7 + 3);
    for (let k = 0; k < (o.cracks === undefined ? 1 : o.cracks); k++) {
      let x = w * (0.2 + rnd() * 0.6), y = h * (0.1 + rnd() * 0.3); const len = h * (0.25 + rnd() * 0.4);
      for (let s = 0; s < len; s++) { const ix = Math.round(x), iy = Math.round(y), i = iy * w + ix; if (ix < 1 || iy < 0 || ix >= w - 1 || iy >= h || M[i] !== 1) break; out[i] = S.snap(18, 14, 22); if (M[i + 1] === 1) { const v = out[i + 1]; out[i + 1] = S.snap(Math.min(255, (v & 255) * 1.25) | 0, Math.min(255, ((v >>> 8) & 255) * 1.25) | 0, Math.min(255, ((v >>> 16) & 255) * 1.25) | 0); } x += (rnd() - 0.5) * 1.6; y += 0.8 + rnd() * 0.5; }
    }
    // chips: bites out of the top edges
    if (o.chips !== 0) for (let x = 0; x < w; x++) { let top = -1; for (let y = 0; y < h; y++) if (M[y * w + x]) { top = y; break; } if (top < 0) continue; const nchip = H2(x >> 1, seed, 5) > 1 - (o.chips || 0.18) ? 1 + ((H2(x, seed, 6) * 2) | 0) : 0; for (let k = 0; k < nchip; k++) out[(top + k) * w + x] = 0; }
    for (let i = 0; i < N; i++) d[i] = M[i] ? out[i] : d[i];
  };
  S.realize = function (cv, o) {
    const c = cv.getContext("2d"), im = c.getImageData(0, 0, cv.width, cv.height), d = new Uint32Array(im.data.buffer);
    S.realizeData(d, cv.width, cv.height, o);
    c.putImageData(im, 0, 0); return cv;
  };
  // ---- a Kū face as true relief. o: { ramp (packed), u0..u1 }; returns height and material per pixel
  const CODE_H = { 0: 0.62, 1: 0.86, 2: 0.18, 3: 0.4, 4: 0.3, 5: 0.66, 6: 0.55, 7: 0.02, 8: 0.6, 9: 0.62 };
  S.faceField = (u, v) => { const code = Props.kuFace(u, v); const dome = Math.sqrt(Math.max(0, 1 - u * u * 0.9)) * 0.35; let hh = CODE_H[code] * 0.7 + dome; if (code === 6) hh += (1 - Math.min(1, Math.abs(u) / 0.28)) * 0.18 - Math.max(0, v - 0.85) * 0.6; if (code === 5) hh += 0.08 * Math.cos(u * 22); return { h: hh, code }; };
  // draw a face into a painter-like target: set(x, y, packed) for x0..x1, y0..y1 (u -1..1 across, v 0..1 down)
  S.face = function (w, h, o) {
    o = o || {};
    const ramp = o.ramp || PAL.R.ruin, Hm = new Float32Array(w * h), C = new Int8Array(w * h).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = (x + 0.5 - w / 2) / (w / 2), v = y / h; if (Math.abs(u) > 1) continue;
      const f = S.faceField(u, v); Hm[y * w + x] = f.h; C[y * w + x] = f.code;
    }
    const [cv, cx] = K.canvas(w, h), im = cx.createImageData(w, h), d = new Uint32Array(im.data.buffer);
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h || C[y * w + x] < 0 ? 0 : Hm[y * w + x]);
    const KP = PAL.R.kapa, BO = PAL.R.bone, OB = PAL.R.obsidian;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (C[i] < 0) continue;
      const gx = (at(x + 1, y) - at(x - 1, y)) * 3.8, gy = (at(x, y + 1) - at(x, y - 1)) * 3.8, nl = Math.hypot(gx, gy, 1), dot = (-gx * L[0] - gy * L[1] + L[2]) / nl;
      let s = 0, n = 0; for (let dy = -2; dy <= 2; dy += 2) for (let dx = -2; dx <= 2; dx += 2) { s += at(x + dx, y + dy); n++; } const cav = Math.max(0, s / n - Hm[i]);
      const lit = dot - cav * 3.4;
      const code = C[i];
      let base = ramp, k = 3;
      if (code === 3) { base = BO; k = 2; }                       // shell inlay, dulled with age
      else if (code === 4) { base = OB; k = 2; }                  // the pupil, a disc of obsidian
      else if (code === 6) { base = PAL.R.hibiscus; k = 1; }                 // the tongue, red ochre, rounded
      else if (code === 5) { base = BO; k = 3; }                             // teeth
      else if (code === 8 || code === 9) { base = KP; k = 1; }    // red ochre in the grooves
      else if (code === 7) { base = OB; k = 1; }
      let idx = k + (lit > 0.85 ? 2 : lit > 0.55 ? 1 : lit > 0.2 ? 0 : lit > -0.2 ? -1 : -2);
      idx = Math.max(0, Math.min(base.length - 1, idx));
      const c = base[idx]; d[i] = (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
    }
    S.realizeData(d, w, h, { relief: 0.25, ao: 0.6, pits: 0.03, lichen: o.lichen === undefined ? 0.35 : o.lichen, grime: 0.4, cracks: o.cracks === undefined ? 1 : o.cracks, chips: o.chips === undefined ? 0.1 : o.chips, seed: o.seed || 5 });
    cx.putImageData(im, 0, 0); return cv;
  };
})();
