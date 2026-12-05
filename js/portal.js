// The Sun Gate's disc, woven like kapa. Each land's gate opens in its own colours and its own pattern, laid in
// bands round the disc the way kapa is printed (ʻohe kāpala, the bamboo stamps: triangles, zigzags, waves,
// dots, crescents), the bands drawn slowly outward from the centre while the whole turns into a vortex.
//   sun      Section 1: the old gold of the sun (gold, cream, umber)
//   wave     Section 2: aquamarine, nalu (wave) scallops and fish-scale rows
//   tribal   Section 3: orange-brown and black, niho (shark-tooth) triangles and zigzags
//   wash     Section 4: deep blues bleeding into each other like watercolour, fine kapa lines over them
//   fire     Section 5: red and black and ember, flame tongues and chevrons
//   star     the anomalies: violet and night, stars and crescent moons
//   broken   the shattered gate: cold stone, cracks
(function () {
  const Portal = (window.Portal = {});
  const TAU = Math.PI * 2;
  const pk = (c) => (255 << 24) | ((c[2] | 0) << 16) | ((c[1] | 0) << 8) | (c[0] | 0);
  const RAMP = {
    sun: [[70, 36, 16], [140, 76, 30], [214, 140, 52], [246, 196, 92], [255, 232, 160], [255, 250, 226]],
    wave: [[8, 40, 52], [16, 90, 100], [40, 160, 160], [110, 220, 206], [196, 246, 232], [244, 255, 250]],
    tribal: [[34, 16, 10], [96, 46, 20], [170, 92, 40], [214, 144, 72], [240, 200, 140], [252, 236, 206]],
    wash: [[6, 10, 34], [16, 30, 80], [34, 62, 130], [70, 110, 180], [140, 176, 226], [220, 236, 255]],
    fire: [[30, 4, 4], [96, 14, 10], [176, 36, 18], [236, 96, 30], [255, 176, 70], [255, 240, 190]],
    star: [[10, 4, 26], [36, 16, 74], [80, 40, 140], [140, 96, 214], [206, 180, 255], [255, 250, 255]],
    broken: [[18, 16, 20], [40, 36, 44], [62, 58, 68], [88, 82, 94], [118, 112, 124], [150, 144, 156]],
  };
  Portal.RAMP = RAMP;
  Portal.GLOW = { sun: "255,210,120", wave: "110,230,210", tribal: "240,160,80", wash: "110,150,255", fire: "255,110,50", star: "190,150,255", broken: "0,0,0" };
  // which pattern a land opens in
  Portal.styleFor = function (name) {
    const D = window.Level && Level.DEFS[name]; if (!D) return "sun";
    if (D.secret || D.level === 4) return "star";
    return ["sun", "wave", "tribal", "wash", "fire", "fire"][Math.max(0, (D.zone || 1) - 1)] || "sun";
  };
  // the motif of one band at a point along it (s: 0..1 around one repeat, v: 0..1 across the band) -> 0..5
  const MOTIF = {
    sun: (s, v, b) => (b % 3 === 0 ? (Math.abs(s - 0.5) < 0.5 - v * 0.5 ? 4 : 2) : b % 3 === 1 ? ((s * 6 | 0) % 2 ? 3 : 1) : v > 0.3 && v < 0.7 ? 5 : 2),
    wave: (s, v, b) => { if (b % 2 === 0) { const cr = Math.abs(Math.sin(s * Math.PI)) * 0.8; return v < cr ? (v > cr - 0.2 ? 5 : 3) : 1; } const sc = Math.hypot(s - 0.5, v - 1) < 0.5; return sc ? (Math.hypot(s - 0.5, v - 1) > 0.38 ? 4 : 2) : 0; },
    tribal: (s, v, b) => { if (b % 3 === 0) return v < 1 - Math.abs(s - 0.5) * 2 ? 0 : 3; if (b % 3 === 1) { const z = Math.abs(((s * 2) % 1) - 0.5) * 2; return Math.abs(v - z) < 0.2 ? 0 : 4; } return ((s * 8 | 0) + (v > 0.5 ? 1 : 0)) % 2 ? 2 : 4; },
    wash: (s, v, b) => (Math.abs(v - 0.5) < 0.06 ? 5 : b % 2 ? 2 + (Math.sin(s * TAU * 2) > 0.6 ? 1 : 0) : 1 + (v > 0.6 ? 1 : 0)),
    fire: (s, v, b) => { if (b % 2 === 0) { const tongue = 1 - Math.abs(s - 0.5) * 2, w = Math.pow(tongue, 0.6); return v < w ? (v < w * 0.5 ? 5 : v < w * 0.8 ? 4 : 3) : 0; } return Math.abs(v - (Math.abs(s - 0.5) * 2)) < 0.22 ? 2 : 1; },
    star: (s, v, b) => { if (b % 2 === 0) { const dx = s - 0.5, dy = v - 0.5, st = Math.abs(dx) * Math.abs(dy) < 0.004 && Math.hypot(dx, dy) < 0.4; return st ? 5 : 1; } const cr = Math.hypot(s - 0.42, v - 0.5) < 0.32 && Math.hypot(s - 0.55, v - 0.45) > 0.28; return cr ? 4 : 2; },
  };
  const cache = {};
  // the disc as a canvas of radius Rr for style at time t (the caller draws it in the gate)
  Portal.disc = function (style, Rr, t) {
    const key = style + Rr; let D = cache[key];
    if (!D) { const n = Rr * 2 + 2, [cv, cx] = K.canvas(n, n), img = cx.createImageData(n, n); D = cache[key] = { cv, cx, img, d: new Uint32Array(img.data.buffer), n, R: [] }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = x + 0.5 - n / 2, dy = y + 0.5 - n / 2, r = Math.hypot(dx, dy); D.R.push(r < Rr ? [r / Rr, Math.atan2(dy, dx)] : null); } }
    const P = RAMP[style] || RAMP.sun, M = MOTIF[style], d = D.d, BANDS = 5;
    const flow = (t * 0.07) % 1, spin = t * 0.25;
    for (let i = 0; i < D.R.length; i++) {
      const q = D.R[i]; if (!q) { d[i] = 0; continue; }
      const [r, a] = q;
      if (style === "broken") { const crack = Math.abs(Math.sin(a * 3 + r * 6)) < 0.05 || Math.abs(Math.sin(a * 5 - r * 9 + 1)) < 0.04; d[i] = pk(crack ? P[0] : P[2 + (((a * 3 + r * 4) * 7 | 0) % 2)]); continue; }
      // the vortex: the pattern turns faster toward the centre; the bands drift outward
      const sw = a + spin + (1 - r) * (1 - r) * 3.2, rb = r * BANDS - flow * BANDS, b = Math.floor(rb + 100) % 1000, v = rb - Math.floor(rb);
      const reps = 6 + Math.floor(r * BANDS) * 3, s = ((sw / TAU) * reps % 1 + 1) % 1;
      let k = M(s, v, b);
      // the eye of it: white-hot at the heart, the rim darkening into the stone
      if (r < 0.16) k = r < 0.08 ? 5 : Math.max(k, 4);
      if (style === "wash") { const bleed = K.noise(Math.cos(sw) * r * 3 + t * 0.2, Math.sin(sw) * r * 3); k = Math.max(0, Math.min(5, k + (bleed > 0.6 ? 1 : bleed < 0.35 ? -1 : 0))); }
      if (r > 0.9) k = Math.max(0, k - 2); else if (r > 0.82) k = Math.max(0, k - 1);
      d[i] = pk(P[k]);
    }
    D.cx.putImageData(D.img, 0, 0);
    return D.cv;
  };
})();
