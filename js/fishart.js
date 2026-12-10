// Fish and sea creatures for Nalu's dock (2026-12-10), drawn to docs/ART_BIBLE.md.
//
//   TRUTH. Every species is drawn from its real body: its profile (the depth of the body along its length, the
//     forehead, the beak, the bill), its fins where they really sit (the tuna's sickle second dorsal and finlets,
//     the mahimahi's dorsal running from its blunt head to its tail, the swordfish's tall crescent, the sunfish's
//     great dorsal and anal blades and its clipped clavus), its real colours (countershaded: dark back, pale
//     belly), its real marks (the idol's bars, the convict tang's stripes, the parrotfish's scale crescents, the
//     wrasse's maze of lines). Light from the top-left; a sel-out outline.
//   TWO VIEWS. side(id, len, variant) -> a canvas, for the catch, the creel and the icons. top(B, ...) -> a
//     swimming body seen from above, rasterised along a spine that bends as it swims (the tail beats; an eel or
//     an oarfish waves its whole length), for the water.
(function () {
  const FA = (window.FishArt = {});
  const TAU = Math.PI * 2, H2 = K.hash2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const BL = (x, y) => PAL.bayer(x | 0, y | 0);
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  // a smooth curve through [s, y] points (Catmull-Rom), sampled at s
  function curve(P) {
    return (s) => {
      if (s <= P[0][0]) return P[0][1]; if (s >= P[P.length - 1][0]) return P[P.length - 1][1];
      let i = 0; while (i < P.length - 2 && s > P[i + 1][0]) i++;
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], u = (s - p1[0]) / (p2[0] - p1[0] || 1);
      const m1 = (p2[1] - p0[1]) / 2, m2 = (p3[1] - p1[1]) / 2, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * p1[1] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[1] + (u3 - u2) * m2;
    };
  }
  // a colour ramp by stops [[v, rgb], ...]
  const ramp = (S) => (v) => { v = clamp(v, 0, 1); let i = 0; while (i < S.length - 2 && v > S[i + 1][0]) i++; const a = S[i], b = S[i + 1]; return mix(a[1], b[1], clamp((v - a[0]) / (b[0] - a[0] || 1), 0, 1)); };

  // ================================================================ the species
  // side: top/bot contours ([s, y] in body lengths; s 0 the snout, 1 the tail's root), col (back -> belly by v),
  // pat(s, v, X, Y, c) -> a colour or null, fins [{ p: [[s, y]...], c, rays }], tail { kind, span, len, c }, eye
  // top: w (half-width in body lengths along s), back colour, its pattern, the tail as seen from above
  const Y = { gold: [236, 196, 52], yel: [250, 222, 70], white: [244, 244, 236], black: [22, 20, 26] };
  const S = {};
  S.ahi = {
    name: "ʻAhi", en: "Yellowfin tuna", len: 56,
    top: [[0, -0.02], [0.05, -0.075], [0.16, -0.135], [0.36, -0.162], [0.56, -0.146], [0.76, -0.088], [0.92, -0.034], [1, -0.022]],
    bot: [[0, 0.03], [0.08, 0.07], [0.2, 0.118], [0.4, 0.138], [0.6, 0.118], [0.8, 0.068], [0.95, 0.03], [1, 0.022]],
    col: ramp([[0, [14, 22, 54]], [0.22, [30, 54, 116]], [0.36, [60, 92, 160]], [0.42, [214, 184, 70]], [0.47, [150, 160, 176]], [0.7, [196, 204, 216]], [1, [236, 238, 242]]]),
    pat: (s, v) => (v > 0.55 && s > 0.3 && s < 0.85 && (Math.round(s * 46) % 3 === 0) && Math.round(v * 30) % 2 === 0 ? [236, 240, 248] : null),
    fins: [
      { p: [[0.3, -0.15], [0.36, -0.23], [0.44, -0.16]], c: [40, 50, 80] },
      { p: [[0.52, -0.14], [0.66, -0.42], [0.66, -0.36], [0.62, -0.12]], c: [240, 200, 60], rays: 1 },
      { p: [[0.54, 0.12], [0.68, 0.4], [0.68, 0.34], [0.64, 0.1]], c: [240, 200, 60], rays: 1 },
      { p: [[0.21, 0.02], [0.5, 0.07], [0.48, 0.1], [0.22, 0.05]], c: [26, 34, 70], front: 1 },
    ],
    finlets: { from: 0.72, to: 0.97, n: 7, c: [250, 214, 70] },
    tail: { kind: "lunate", span: 0.3, len: 0.2, c: [22, 30, 66] }, eye: [0.075, -0.02, 0.022],
    tw: [[0, 0.02], [0.08, 0.06], [0.3, 0.1], [0.6, 0.085], [0.85, 0.035], [1, 0.016]], back: [[14, 22, 54], [28, 50, 108], [48, 80, 150]], tailTop: "lunate", pec: [0.24, 0.16],
  };
  S.mahi = {
    name: "Mahimahi", en: "Dolphinfish", len: 54,
    top: [[0, 0], [0.02, -0.11], [0.06, -0.2], [0.12, -0.215], [0.4, -0.175], [0.7, -0.115], [0.9, -0.058], [1, -0.03]],
    bot: [[0, 0.03], [0.1, 0.1], [0.3, 0.12], [0.6, 0.09], [0.85, 0.05], [1, 0.026]],
    col: ramp([[0, [22, 92, 120]], [0.25, [44, 150, 150]], [0.45, [120, 186, 70]], [0.65, [226, 210, 62]], [1, [246, 232, 128]]]),
    pat: (s, v, X, Y2) => (v < 0.62 && s > 0.12 && s < 0.9 && H2(Math.round(s * 40), Math.round(v * 14), 5) > 0.8 ? [60, 150, 230] : null),
    fins: [
      { p: [[0.06, -0.2], [0.14, -0.29], [0.5, -0.25], [0.88, -0.1], [0.9, -0.055], [0.4, -0.17], [0.12, -0.21]], c: [24, 66, 150], rays: 1 },
      { p: [[0.46, 0.1], [0.6, 0.16], [0.88, 0.09], [0.9, 0.048], [0.6, 0.085]], c: [210, 190, 60], rays: 1 },
      { p: [[0.16, 0.04], [0.3, 0.08], [0.28, 0.1], [0.17, 0.07]], c: [200, 200, 90], front: 1 },
    ],
    tail: { kind: "fork", span: 0.3, len: 0.24, c: [226, 200, 60] }, eye: [0.06, 0.0, 0.02],
    tw: [[0, 0.03], [0.06, 0.07], [0.2, 0.075], [0.6, 0.06], [0.9, 0.03], [1, 0.016]], back: [[20, 80, 110], [34, 130, 150], [70, 180, 170]], tailTop: "fork", pec: [0.18, 0.1],
  };
  S.au = {
    name: "Aʻu", en: "Swordfish", len: 64, bill: 0.42,
    top: [[0, -0.03], [0.08, -0.1], [0.25, -0.13], [0.5, -0.112], [0.8, -0.05], [1, -0.022]],
    bot: [[0, 0.03], [0.1, 0.08], [0.3, 0.1], [0.6, 0.07], [0.85, 0.032], [1, 0.02]],
    col: ramp([[0, [34, 26, 50]], [0.3, [70, 58, 92]], [0.5, [120, 112, 140]], [0.75, [178, 178, 192]], [1, [214, 214, 222]]]),
    fins: [
      { p: [[0.12, -0.12], [0.16, -0.36], [0.2, -0.38], [0.24, -0.2], [0.29, -0.13]], c: [42, 34, 60], rays: 1 },
      { p: [[0.14, 0.04], [0.22, 0.06], [0.36, 0.2], [0.34, 0.22], [0.15, 0.08]], c: [44, 36, 62], front: 1 },
      { p: [[0.58, 0.07], [0.64, 0.17], [0.7, 0.05]], c: [60, 50, 80] },
    ],
    tail: { kind: "lunate", span: 0.36, len: 0.22, c: [36, 28, 54] }, eye: [0.06, -0.02, 0.03],
    tw: [[0, 0.025], [0.08, 0.06], [0.3, 0.075], [0.6, 0.06], [0.9, 0.025], [1, 0.014]], back: [[30, 24, 46], [56, 46, 78], [92, 82, 118]], tailTop: "lunate", pec: [0.16, 0.2],
  };
  S.makua = {
    name: "Makua", en: "Ocean sunfish", len: 48,
    top: [[0, -0.05], [0.1, -0.27], [0.3, -0.37], [0.6, -0.35], [0.85, -0.28], [1, -0.21]],
    bot: [[0, 0.06], [0.1, 0.25], [0.3, 0.35], [0.6, 0.33], [0.85, 0.27], [1, 0.21]],
    col: ramp([[0, [84, 92, 104]], [0.3, [130, 140, 150]], [0.7, [178, 186, 192]], [1, [206, 210, 214]]]),
    pat: (s, v, X, Y2, c) => { const n = K.noise(X * 0.16 + 4, Y2 * 0.16) - 0.5; return [c[0] + n * 34, c[1] + n * 34, c[2] + n * 30]; },
    fins: [
      { p: [[0.6, -0.33], [0.68, -0.86], [0.78, -0.82], [0.86, -0.27]], c: [96, 104, 116] },
      { p: [[0.6, 0.31], [0.68, 0.84], [0.78, 0.8], [0.86, 0.26]], c: [110, 118, 128] },
      { p: [[0.3, -0.02], [0.38, -0.08], [0.4, 0.04], [0.32, 0.06]], c: [120, 128, 138], front: 1 },
    ],
    tail: { kind: "clavus", span: 0.22, len: 0.08, c: [120, 128, 140] }, eye: [0.13, -0.08, 0.03], mouth: "o",
    tw: [[0, 0.02], [0.1, 0.05], [0.5, 0.06], [0.9, 0.05], [1, 0.04]], back: [[76, 84, 96], [118, 126, 138], [160, 168, 176]], tailTop: "clavus", pec: [0.3, 0.06], blades: 1,
  };
  S.hapuu = {
    name: "Hāpuʻupuʻu", en: "Hawaiian grouper", len: 46,
    top: [[0, -0.02], [0.06, -0.1], [0.2, -0.17], [0.45, -0.18], [0.7, -0.13], [0.9, -0.085], [1, -0.07]],
    bot: [[0, 0.07], [0.12, 0.13], [0.35, 0.17], [0.6, 0.15], [0.85, 0.085], [1, 0.07]],
    col: ramp([[0, [32, 28, 30]], [0.4, [62, 56, 56]], [0.75, [92, 84, 80]], [1, [128, 118, 108]]]),
    pat: (s, v, X, Y2, c) => { if (H2(X, Y2, 7) > 0.93 && v < 0.8 && s > 0.08) return [176, 170, 158]; const n = K.noise(X * 0.14, Y2 * 0.14 + 3) - 0.5; return [c[0] + n * 30, c[1] + n * 26, c[2] + n * 24]; },
    fins: [
      { p: [[0.2, -0.17], [0.24, -0.26], [0.32, -0.25], [0.4, -0.27], [0.48, -0.25], [0.52, -0.18]], c: [40, 36, 40], rays: 1 },
      { p: [[0.5, -0.18], [0.6, -0.27], [0.76, -0.24], [0.86, -0.1]], c: [46, 40, 44] },
      { p: [[0.56, 0.15], [0.66, 0.24], [0.78, 0.2], [0.82, 0.1]], c: [50, 44, 46] },
      { p: [[0.2, 0.03], [0.34, 0.1], [0.3, 0.14], [0.2, 0.08]], c: [70, 62, 62], front: 1 },
    ],
    tail: { kind: "round", span: 0.17, len: 0.18, c: [42, 38, 42] }, eye: [0.11, -0.06, 0.022], mouth: "big",
    tw: [[0, 0.05], [0.1, 0.09], [0.35, 0.11], [0.7, 0.08], [1, 0.03]], back: [[30, 26, 28], [56, 50, 50], [86, 78, 74]], tailTop: "round", pec: [0.2, 0.12],
  };
  S.uhu = {
    name: "Uhu", en: "Parrotfish", len: 40,
    top: [[0, -0.04], [0.08, -0.14], [0.25, -0.2], [0.5, -0.2], [0.75, -0.14], [0.92, -0.085], [1, -0.075]],
    bot: [[0, 0.03], [0.1, 0.12], [0.35, 0.17], [0.65, 0.15], [0.88, 0.085], [1, 0.075]],
    col: ramp([[0, [16, 80, 92]], [0.35, [34, 150, 140]], [0.7, [80, 196, 166]], [1, [146, 214, 190]]]),
    // its great scales, each edged in salmon pink
    pat: (s, v, X, Y2) => { const r = Math.round(Y2 / 3), sx = (X + (r & 1) * 2) % 4; return s > 0.2 && s < 0.97 && sx === 0 && v > 0.08 && v < 0.92 ? [236, 130, 120] : null; },
    fins: [
      { p: [[0.24, -0.2], [0.3, -0.26], [0.86, -0.17], [0.88, -0.09], [0.5, -0.2]], c: [40, 150, 170], rays: 1, edge: [240, 120, 120] },
      { p: [[0.6, 0.15], [0.66, 0.22], [0.86, 0.15], [0.88, 0.09]], c: [40, 150, 170], edge: [240, 120, 120] },
      { p: [[0.18, 0.02], [0.3, 0.07], [0.27, 0.1], [0.19, 0.06]], c: [240, 140, 130], front: 1 },
    ],
    tail: { kind: "lunate", span: 0.22, len: 0.16, c: [36, 140, 160], edge: [240, 120, 120] }, eye: [0.11, -0.06, 0.02], beak: 1,
    tw: [[0, 0.04], [0.1, 0.08], [0.4, 0.09], [0.8, 0.055], [1, 0.03]], back: [[14, 70, 82], [30, 130, 128], [70, 180, 160]], tailTop: "lunate", pec: [0.18, 0.1],
  };
  const c0 = (v) => ramp([[0, [24, 70, 92]], [0.35, [44, 120, 130]], [0.7, [74, 154, 150]], [1, [130, 180, 168]]])(v);
  S.wrasse = {
    name: "Hīnālea nui", en: "Giant wrasse", len: 62,
    top: [[0, -0.05], [0.05, -0.14], [0.12, -0.29], [0.24, -0.3], [0.5, -0.27], [0.8, -0.17], [1, -0.12]],
    bot: [[0, 0.06], [0.1, 0.16], [0.35, 0.24], [0.65, 0.2], [0.9, 0.12], [1, 0.1]],
    col: ramp([[0, [24, 70, 92]], [0.35, [44, 120, 130]], [0.7, [74, 154, 150]], [1, [130, 180, 168]]]),
    // a maze of fine lines behind the eye; elsewhere the scales' dark crescents
    pat: (s, v, X, Y2) => { if (s < 0.3 && Math.abs(Math.sin(X * 0.9 + Math.sin(Y2 * 0.7) * 2)) < 0.22) return [196, 220, 150]; const r = Math.round(Y2 / 3), sx = (X + (r & 1) * 2) % 4; return s > 0.3 && sx === 0 && (Y2 % 3) !== 1 ? FA.mix(c0(v), [10, 40, 50], 0.35) : null; },
    fins: [
      { p: [[0.3, -0.29], [0.36, -0.36], [0.82, -0.25], [0.86, -0.15]], c: [30, 100, 110], rays: 1 },
      { p: [[0.56, 0.2], [0.62, 0.28], [0.84, 0.2], [0.88, 0.12]], c: [30, 100, 110] },
      { p: [[0.2, 0.04], [0.34, 0.1], [0.3, 0.14], [0.2, 0.08]], c: [60, 140, 140], front: 1 },
    ],
    tail: { kind: "round", span: 0.2, len: 0.18, c: [30, 100, 112] }, eye: [0.1, -0.1, 0.02], lips: 1,
    tw: [[0, 0.05], [0.1, 0.11], [0.35, 0.13], [0.7, 0.1], [1, 0.04]], back: [[20, 60, 80], [40, 110, 120], [70, 150, 146]], tailTop: "round", pec: [0.22, 0.12],
  };
  // ---- the tropical fish: many kinds on the reef, kept as one in the creel
  S.tang = {
    name: "Lauʻīpala", en: "Yellow tang", len: 24,
    top: [[0, -0.03], [0.06, -0.16], [0.2, -0.3], [0.45, -0.33], [0.7, -0.25], [0.9, -0.12], [1, -0.09]],
    bot: [[0, 0.02], [0.1, 0.15], [0.3, 0.3], [0.55, 0.3], [0.8, 0.18], [1, 0.09]],
    col: ramp([[0, [220, 176, 20]], [0.5, [250, 220, 40]], [1, [255, 236, 110]]]),
    pat: (s, v) => (s > 0.86 && s < 0.92 && Math.abs(v - 0.5) < 0.1 ? Y.white : null),
    fins: [{ p: [[0.2, -0.3], [0.4, -0.42], [0.8, -0.3], [0.9, -0.12]], c: [240, 200, 30] }, { p: [[0.35, 0.3], [0.55, 0.4], [0.82, 0.24], [0.9, 0.12]], c: [240, 200, 30] }],
    tail: { kind: "truncate", span: 0.18, len: 0.14, c: [240, 200, 30] }, eye: [0.17, -0.1, 0.05],
    tw: [[0, 0.02], [0.2, 0.06], [0.6, 0.05], [1, 0.02]], back: [[200, 160, 20], [240, 206, 40], [255, 232, 100]], tailTop: "truncate", pec: [0.2, 0.08],
  };
  S.idol = {
    name: "Kihikihi", en: "Moorish idol", len: 24,
    top: [[0, -0.02], [0.15, -0.24], [0.35, -0.4], [0.6, -0.34], [0.85, -0.15], [1, -0.08]],
    bot: [[0, 0.02], [0.15, 0.2], [0.4, 0.33], [0.7, 0.24], [1, 0.08]],
    col: () => [240, 240, 232],
    pat: (s, v) => (s < 0.1 && v < 0.5 ? [240, 150, 60] : s > 0.2 && s < 0.36 ? Y.black : s > 0.5 && s < 0.68 ? [250, 214, 50] : s > 0.72 && s < 0.86 ? Y.black : null),
    fins: [{ p: [[0.3, -0.38], [0.55, -0.9], [1.15, -1.05], [0.62, -0.8], [0.5, -0.34]], c: [244, 244, 236] }, { p: [[0.4, 0.32], [0.55, 0.5], [0.72, 0.26]], c: [30, 28, 34] }],
    tail: { kind: "truncate", span: 0.14, len: 0.14, c: [26, 24, 30] }, eye: [0.24, -0.08, 0.05],
    tw: [[0, 0.02], [0.3, 0.05], [0.7, 0.04], [1, 0.015]], back: [[200, 200, 196], [236, 236, 230], [250, 250, 246]], tailTop: "truncate", pec: [0.22, 0.06], bars: 1,
  };
  S.humu = {
    name: "Humuhumunukunukuāpuaʻa", en: "Reef triggerfish", len: 26,
    top: [[0, -0.05], [0.15, -0.2], [0.4, -0.27], [0.7, -0.2], [1, -0.08]],
    bot: [[0, 0.03], [0.2, 0.18], [0.45, 0.25], [0.75, 0.18], [1, 0.08]],
    col: ramp([[0, [130, 112, 70]], [0.45, [190, 170, 124]], [0.55, [236, 230, 214]], [1, [244, 240, 228]]]),
    pat: (s, v) => {
      const d = s - (0.3 + (v - 0.5) * 0.5);
      if (s < 0.05 && v > 0.3 && v < 0.7) return [250, 210, 70];                   // the yellow lips
      if (s > 0.1 && s < 0.32 && v < 0.55 && Math.abs(((s * 30 + v * 10) % 3) - 1.5) < 0.5) return [70, 150, 220];   // the blue lines over the face
      if (Math.abs(d) < 0.05 && v > 0.35) return Y.black;                          // the black band down from the eye
      if (s > 0.75 && s < 0.95 && Math.abs(v - 0.5) < 0.14 - (s - 0.75) * 0.4) return Y.black;   // the black wedge at the tail
      return null;
    },
    fins: [{ p: [[0.5, -0.24], [0.6, -0.33], [0.82, -0.2]], c: [160, 140, 100] }, { p: [[0.5, 0.24], [0.6, 0.33], [0.82, 0.2]], c: [180, 160, 120] }],
    tail: { kind: "truncate", span: 0.14, len: 0.13, c: [150, 130, 90] }, eye: [0.22, -0.12, 0.05],
    tw: [[0, 0.03], [0.3, 0.08], [0.7, 0.06], [1, 0.02]], back: [[110, 94, 60], [160, 140, 100], [200, 182, 140]], tailTop: "truncate", pec: [0.24, 0.07],
  };
  S.manini = {
    name: "Manini", en: "Convict tang", len: 22,
    top: [[0, -0.04], [0.1, -0.18], [0.35, -0.27], [0.7, -0.22], [1, -0.08]],
    bot: [[0, 0.03], [0.15, 0.17], [0.45, 0.25], [0.8, 0.16], [1, 0.08]],
    col: ramp([[0, [190, 200, 180]], [0.6, [228, 232, 218]], [1, [246, 246, 236]]]),
    pat: (s) => ([0.14, 0.32, 0.5, 0.68, 0.86].some((b) => Math.abs(s - b) < 0.028) ? [30, 30, 36] : null),
    fins: [{ p: [[0.2, -0.26], [0.4, -0.34], [0.85, -0.2], [0.95, -0.09]], c: [200, 206, 190] }, { p: [[0.4, 0.24], [0.6, 0.32], [0.88, 0.16], [0.95, 0.09]], c: [200, 206, 190] }],
    tail: { kind: "truncate", span: 0.15, len: 0.13, c: [210, 214, 200] }, eye: [0.17, -0.08, 0.05],
    tw: [[0, 0.03], [0.3, 0.06], [0.7, 0.05], [1, 0.02]], back: [[170, 180, 162], [214, 220, 204], [240, 242, 232]], tailTop: "truncate", pec: [0.22, 0.07], bars: 1,
  };
  S.kikakapu = {
    name: "Kīkākapu", en: "Threadfin butterflyfish", len: 22,
    top: [[0, -0.03], [0.08, -0.14], [0.3, -0.33], [0.65, -0.3], [1, -0.1]],
    bot: [[0, 0.03], [0.12, 0.15], [0.4, 0.3], [0.75, 0.22], [1, 0.1]],
    col: ramp([[0, [236, 236, 228]], [1, [250, 250, 244]]]),
    pat: (s, v) => {
      if (Math.abs(s - 0.16) < 0.035 && v < 0.75) return Y.black;                                   // the band through the eye
      if (s > 0.62) return v < 0.35 || v > 0.7 ? [250, 200, 40] : s > 0.9 ? [250, 200, 40] : null;    // the yellow rear
      if (s > 0.3 && ((Math.round((s * 40 + v * 14)) % 4) === 0)) return [96, 96, 110];             // the fine diagonal lines
      return null;
    },
    fins: [{ p: [[0.3, -0.32], [0.55, -0.42], [0.9, -0.3], [1.05, -0.36], [0.95, -0.12]], c: [250, 200, 40] }, { p: [[0.45, 0.28], [0.65, 0.4], [0.95, 0.14]], c: [250, 200, 40] }],
    tail: { kind: "truncate", span: 0.15, len: 0.12, c: [250, 214, 70] }, eye: [0.16, -0.08, 0.04], spot: [0.84, -0.27],
    tw: [[0, 0.02], [0.3, 0.05], [0.7, 0.045], [1, 0.02]], back: [[210, 210, 200], [240, 240, 232], [252, 252, 246]], tailTop: "truncate", pec: [0.22, 0.06], bars: 1,
  };
  FA.TROPICAL = ["tang", "idol", "humu", "manini", "kikakapu"];
  FA.S = S;

  // ================================================================ side view
  const cache = new Map();
  FA.side = function (id, len, opt) {
    opt = opt || {}; const key = id + ":" + len + ":" + (opt.flash || 0); if (cache.has(key)) return cache.get(key);
    const D = S[id]; if (!D) return null;
    if (id === "muhee") { const c = squidSide(len); cache.set(key, c); return c; }
    const top = curve(D.top), bot = curve(D.bot), L = len;
    let ymin = 0, ymax = 0; const all = D.top.concat(D.bot); for (const f of D.fins) for (const p of f.p) all.push(p);
    for (const p of all) { ymin = Math.min(ymin, p[1]); ymax = Math.max(ymax, p[1]); }
    if (D.tail) { ymin = Math.min(ymin, -D.tail.span); ymax = Math.max(ymax, D.tail.span); }
    const bill = (D.bill || 0) * L, padX = 3, padY = 3, W = Math.ceil(bill + L * (1 + (D.tail ? D.tail.len : 0) + 0.25)) + padX * 2, Hh = Math.ceil((ymax - ymin) * L) + padY * 2;
    const [cv, c] = K.canvas(W, Hh), img = c.createImageData(W, Hh), d = new Uint32Array(img.data.buffer);
    const X0 = padX + bill, Y0 = padY - ymin * L;
    const put = (x, y, col, a) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= Hh || !col) return; d[y * W + x] = RS.pk(opt.flash ? [255, 255, 255] : col); };
    const finPx = (f, behind) => {
      // a fin: a polygon filled translucent-looking (its colour, a lighter leading edge, rays as darker lines)
      const pts = f.p.map(([s, y]) => [X0 + s * L, Y0 + y * L]);
      let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
        const xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= y + 0.5) !== (b[1] <= y + 0.5)) xs.push(a[0] + (y + 0.5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
        xs.sort((p, q) => p - q);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) {
          const edge = x - Math.ceil(xs[k] - 0.5) < 1 || Math.floor(xs[k + 1] - 0.5) - x < 1;
          let col = f.c; if (f.rays && (x + Math.round(y * 0.6)) % 3 === 0) col = mix(f.c, [0, 0, 0], 0.3);
          if (edge && f.edge) col = f.edge; else if (edge) col = mix(f.c, [255, 255, 255], 0.18);
          const lit = 1 + (y0 + (y1 - y0) * 0.3 - y) * 0.006; put(x, y, [col[0] * lit, col[1] * lit, col[2] * lit]);
        }
      }
    };
    for (const f of D.fins) if (!f.front) finPx(f);
    // the tail fin, behind
    if (D.tail) {
      const T = D.tail, tx = X0 + L, ty = Y0 + ((top(1) + bot(1)) / 2) * L, sp = T.span * L, tl = T.len * L;
      for (let y = -sp; y <= sp; y++) for (let x = 0; x <= tl; x++) {
        const v = y / sp, u = x / tl; let inside;
        const av = Math.abs(v);
        // each shape as the band between its leading edge u0(v) and its trailing edge u1(v)
        if (T.kind === "lunate") inside = u >= 0.8 * Math.pow(av, 1.6) && u <= 0.4 + 0.6 * Math.pow(av, 1.1) && av <= 1;
        else if (T.kind === "fork") inside = u >= 0.55 * Math.pow(av, 1.3) && u <= 0.32 + 0.68 * av && av <= 1;
        else if (T.kind === "round") inside = u <= 0.5 + 0.5 * Math.sqrt(Math.max(0, 1 - av * av)) && av <= 0.4 + 0.6 * Math.min(1, u / 0.45);
        else if (T.kind === "truncate") inside = u <= 0.86 + 0.12 * av && av <= 0.42 + 0.58 * Math.min(1, u / 0.5);
        else inside = u < 0.9 && Math.abs(v) < 0.92 && (Math.abs(v) < 0.85 || u < 0.5) && !(u > 0.6 && Math.sin(v * 9) > 0.5);   // the sunfish's clavus, scalloped
        if (!inside) continue;
        let col = T.c; if ((x + Math.abs(y)) % 3 === 0) col = mix(T.c, [0, 0, 0], 0.22); if (T.edge && u > 0.7 && Math.abs(v) > 0.6) col = T.edge;
        put(tx + x, ty + y, col);
      }
    }
    // the body: countershaded by v (0 the back, 1 the belly), lit from above, a soft highlight along the back
    for (let x = 0; x <= L; x++) {
      const s = x / L, yt = top(s) * L, yb = bot(s) * L;
      for (let y = Math.floor(yt); y <= Math.ceil(yb); y++) {
        if (y < yt - 0.4 || y > yb + 0.4) continue;
        const v = (y - yt) / Math.max(1, yb - yt), X = X0 + x, Yp = Y0 + y;
        let col = D.col(v + (BL(X, Yp) - 0.5) * 0.08);
        const p = D.pat && D.pat(s, v, X, Yp, col); if (p) col = p;
        const hl = Math.exp(-((v - 0.2) ** 2) / 0.012) * 0.22, rim = v > 0.9 ? -0.18 : 0, sh = 1 + hl + rim - Math.max(0, s - 0.85) * 0.3;
        put(X, Yp, [col[0] * sh, col[1] * sh, col[2] * sh]);
      }
    }
    // the gill cover's line, the mouth, the eye
    const gs = D.eye[0] + D.eye[2] * 3.5 + 0.03;
    if (!D.bars) for (let y = Math.ceil(top(gs) * L * 0.6); y <= Math.floor(bot(gs) * L * 0.7); y++) { const x = X0 + gs * L + Math.abs(y) * 0.15; put(x, Y0 + y, mix(D.col(0.6), [0, 0, 0], 0.4)); }
    if (D.mouth === "big") { for (let x = 0; x < 0.12 * L; x++) put(X0 + x, Y0 + bot(0) * L * 0.4 + x * 0.12, [24, 18, 20]); }
    else if (D.mouth === "o") { put(X0, Y0, [40, 40, 50]); put(X0 + 1, Y0, [40, 40, 50]); }
    else put(X0 + 1, Y0 + (top(0.02) + bot(0.02)) * L * 0.35, [30, 24, 28]);
    if (D.beak) { for (let y = -1; y <= 1; y++) put(X0 - 1, Y0 + y, [220, 236, 230]); put(X0, Y0, [240, 250, 246]); }
    if (D.lips) for (let y = -2; y <= 2; y++) put(X0 - 1, Y0 + y + 1, mix(D.col(0.7), [255, 255, 255], 0.2));
    if (D.bill) for (let x = 0; x < bill; x++) { const f = x / bill, w = 1 + f * 1.2; for (let y = -w; y <= w * 0.4; y += 0.5) put(X0 - bill + x, Y0 - L * 0.012 + y, y < -w * 0.3 ? [120, 112, 140] : [70, 62, 88]); }
    const er = Math.max(1, D.eye[2] * L), ex = X0 + D.eye[0] * L, ey = Y0 + D.eye[1] * L;
    for (let y = -er; y <= er; y++) for (let x = -er; x <= er; x++) { const q = (x * x + y * y) / (er * er); if (q > 1.05) continue; put(ex + x, ey + y, q > 0.55 ? [210, 190, 120] : [10, 10, 16]); }
    put(ex - er * 0.35, ey - er * 0.35, [255, 255, 255]);
    if (D.spot) { const sx = X0 + D.spot[0] * L, sy = Y0 + D.spot[1] * L; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) put(sx + x, sy + y, Y.black); }
    for (const f of D.fins) if (f.front) finPx(f);
    if (D.finlets) { const F = D.finlets; for (let k = 0; k < F.n; k++) { const s = F.from + (F.to - F.from) * k / (F.n - 1), x = X0 + s * L; put(x, Y0 + top(s) * L - 1, F.c); put(x + 1, Y0 + top(s) * L - 1, F.c); put(x + 1, Y0 + top(s) * L - 2, F.c); put(x, Y0 + bot(s) * L + 1, F.c); put(x + 1, Y0 + bot(s) * L + 1, F.c); put(x + 1, Y0 + bot(s) * L + 2, F.c); } }
    // the sel-out outline
    const src = new Uint32Array(d);
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (src[i] >>> 24) continue;
      const n = (y > 0 && src[i - W] >>> 24 && src[i - W]) || (y < Hh - 1 && src[i + W] >>> 24 && src[i + W]) || (x > 0 && src[i - 1] >>> 24 && src[i - 1]) || (x < W - 1 && src[i + 1] >>> 24 && src[i + 1]); if (!n) continue;
      const k = 0.3; d[i] = 0xff000000 | (Math.round(((n >>> 16) & 255) * k) << 16) | (Math.round(((n >>> 8) & 255) * k) << 8) | Math.round((n & 255) * k);
    }
    c.putImageData(img, 0, 0); cv.ox = X0; cv.oy = Y0; cv.L = L;
    cache.set(key, cv); return cv;
  };
  // the giant squid, side on: the mantle (a long tapering tube, the fins a diamond at its tip), the head with its
  // great eye, eight arms and the two long tentacles with their clubs; red-brown, freckled with chromatophores
  S.muhee = { name: "Mūheʻe nui", en: "Giant squid", len: 70, back: [[90, 20, 16], [150, 46, 30], [200, 96, 64]] };
  function squidSide(L) {
    const W = Math.ceil(L * 1.9) + 8, Hh = Math.ceil(L * 0.5) + 8, [cv, c] = K.canvas(W, Hh), img = c.createImageData(W, Hh), d = new Uint32Array(img.data.buffer);
    const put = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= Hh) return; d[y * W + x] = RS.pk(col); };
    const R = [[70, 14, 14], [120, 30, 24], [168, 60, 40], [210, 110, 76], [236, 170, 130]];
    const cy = Hh / 2, mx0 = 4, mL = L * 0.95;
    // the mantle: tip at the left, the fins there
    for (let x = 0; x < mL; x++) { const s = x / mL, h = L * 0.11 * Math.sin(Math.min(1, s * 1.15) * Math.PI * 0.5) * (s < 0.1 ? s / 0.1 * 0.6 + 0.4 : 1); for (let y = -h; y <= h; y++) { const v = (y + h) / (2 * h || 1), dots = H2(Math.round(mx0 + x), Math.round(cy + y), 3) > 0.86; put(mx0 + x, cy + y, dots ? R[0] : R[clamp(Math.round(4 - v * 3.6 + BL(x, y) * 0.8 - (v > 0.85 ? 1 : 0)), 0, 4)]); } }
    for (let x = 0; x < L * 0.28; x++) { const s = x / (L * 0.28), h = L * 0.26 * Math.sin(s * Math.PI) * (1 - s * 0.3); for (let y = -h; y <= h; y++) if (Math.abs(y) > L * 0.06) put(mx0 + x, cy + y, R[y < 0 ? 2 : 1]); }
    // the head and its eye
    const hx = mx0 + mL; for (let x = 0; x < L * 0.16; x++) { const h = L * 0.085; for (let y = -h; y <= h; y++) put(hx + x, cy + y, R[clamp(Math.round(3 - (y + h) / (2 * h) * 2.4 + BL(x, y) * 0.8), 0, 4)]); }
    const ex = hx + L * 0.07, er = L * 0.055; for (let y = -er; y <= er; y++) for (let x = -er; x <= er; x++) { const q = (x * x + y * y) / (er * er); if (q > 1) continue; put(ex + x, cy - L * 0.01 + y, q > 0.6 ? [150, 190, 210] : q > 0.3 ? [30, 40, 60] : [6, 8, 14]); } put(ex - er * 0.4, cy - L * 0.01 - er * 0.4, [255, 255, 255]);
    // eight arms, and the two long tentacles with clubs
    const ax = hx + L * 0.16;
    for (let k = 0; k < 8; k++) { const a0 = (k - 3.5) * 0.08; let x = ax, y = cy + (k - 3.5) * 1.4, a = a0; for (let j = 0; j < L * 0.35; j++) { a += Math.sin(j * 0.18 + k) * 0.03; x += Math.cos(a); y += Math.sin(a); const w = Math.max(0.5, 2.2 - j * 0.07); for (let q = -w; q <= w; q += 0.5) put(x, y + q, R[q < 0 ? 3 : 1]); } }
    for (const sd of [-1, 1]) { let x = ax, y = cy + sd * 2, a = sd * 0.06; for (let j = 0; j < L * 0.8; j++) { a += Math.sin(j * 0.07 + sd) * 0.02; x += Math.cos(a); y += Math.sin(a); const club = j > L * 0.62, w = club ? 1.8 : 0.6; for (let q = -w; q <= w; q += 0.5) put(x, y + q, club && (j % 3 === 0) ? R[4] : R[2]); } }
    const src = new Uint32Array(d);
    for (let y = 1; y < Hh - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (src[i] >>> 24) continue; const n = src[i - W] >>> 24 ? src[i - W] : src[i + W] >>> 24 ? src[i + W] : src[i - 1] >>> 24 ? src[i - 1] : src[i + 1] >>> 24 ? src[i + 1] : 0; if (!n) continue; d[i] = 0xff000000 | (Math.round(((n >>> 16) & 255) * 0.3) << 16) | (Math.round(((n >>> 8) & 255) * 0.3) << 8) | Math.round((n & 255) * 0.3); }
    c.putImageData(img, 0, 0); cv.ox = W - 4; cv.oy = cy; cv.L = L; return cv;
  }
  // an icon: the side view fitted into a square
  const icons = new Map();
  FA.icon = function (id, size) {
    const key = id + ":" + size; if (icons.has(key)) return icons.get(key);
    const D = S[id] || S.tang, small = FA.side(id, Math.round(size * (id === "muhee" ? 0.5 : id === "au" ? 0.62 : id === "idol" || id === "makua" ? 0.66 : 0.84)));
    const [cv, c] = K.canvas(size, size); c.imageSmoothingEnabled = false;
    const k = Math.min(1, size / small.width, size / small.height); c.drawImage(small, Math.round((size - small.width * k) / 2), Math.round((size - small.height * k) / 2), Math.round(small.width * k), Math.round(small.height * k));
    icons.set(key, cv); void D; return cv;
  };

  // ================================================================ top-down: a body along a bending spine
  // pts: [[x, y], ...] from the snout to the tail's root (screen space, in the buffer); D: the species; o: { fin
  // (0..1 the pectorals' beat), depth, flash }. Each pixel finds its nearest point on the spine (s along, signed
  // distance across), and is inside if within the body's half-width there, or a fin's.
  FA.topBody = function (B, pts, D, o) {
    o = o || {}; const n = pts.length - 1; let Lsum = 0; const cum = [0];
    for (let k = 0; k < n; k++) { Lsum += Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]); cum.push(Lsum); }
    const w = curve(D.tw), back = D.back, finBeat = o.fin || 0, L = Lsum;
    const pec = D.pec || [0.2, 0.1], tk = D.tailTop || "fork", bill = D.bill ? D.bill * L : 0;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const pad = L * 0.45 + 4 + bill; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    const hx = pts[0][0], hy = pts[0][1], hd = [pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]], hl = Math.hypot(hd[0], hd[1]) || 1;
    const tdx = pts[n][0] - pts[n - 1][0], tdy = pts[n][1] - pts[n - 1][1], tl0 = Math.hypot(tdx, tdy) || 1;
    for (let Y2 = Math.floor(y0); Y2 <= y1; Y2++) for (let X = Math.floor(x0); X <= x1; X++) {
      const px = X + 0.5, py = Y2 + 0.5; let best = 1e9, bs = 0, side = 0, beyond = 0;
      for (let k = 0; k < n; k++) {
        const ax = pts[k][0], ay = pts[k][1], dx = pts[k + 1][0] - ax, dy = pts[k + 1][1] - ay, ll = dx * dx + dy * dy || 1, raw = ((px - ax) * dx + (py - ay) * dy) / ll, tt = clamp(raw, 0, 1);
        const qx = ax + dx * tt - px, qy = ay + dy * tt - py, dd = Math.hypot(qx, qy);
        if (dd < best) { best = dd; bs = (cum[k] + tt * Math.sqrt(ll)) / L; side = (dx * (py - ay) - dy * (px - ax)) > 0 ? 1 : -1; beyond = k === 0 && raw < 0 ? -1 : k === n - 1 && raw > 1 ? 1 : 0; }
      }
      let col = null, a = 1;
      // the tail fin past the root, seen from above: a thin blade (it is edge-on), forked or rounded by species
      if (beyond === 1) {
        const ux = (px - pts[n][0]) * tdx / tl0 + (py - pts[n][1]) * tdy / tl0, vx = Math.abs(-(px - pts[n][0]) * tdy / tl0 + (py - pts[n][1]) * tdx / tl0), tl = L * (tk === "clavus" ? 0.06 : 0.2), span = L * (tk === "lunate" || tk === "fork" ? 0.2 : tk === "clavus" ? 0.05 : 0.11);
        const u = ux / tl; if (u > 0 && u < 1 && vx < span * (0.25 + u * 0.75) && !((tk === "lunate" || tk === "fork") && u > 0.55 && vx < span * 0.35)) { col = back[1]; a = 0.85; }
      } else if (beyond === -1 && bill) {
        const ux = -((px - hx) * hd[0] + (py - hy) * hd[1]) / hl, vx = Math.abs(-(px - hx) * hd[1] + (py - hy) * hd[0]) / hl;
        if (ux < 0 && -ux < bill && vx < 1.1 - (-ux / bill) * 0.6) col = back[2];
      }
      if (!col) {
        const hw = w(bs) * L, cap = beyond === -1 ? w(0) * L : beyond === 1 ? 0.5 : 1e9;
        if (best < Math.min(cap, hw)) {
          const u = best / Math.max(0.6, hw), v = side * u;
          // shaded across the back: the ridge lit (light from the top-left: the side facing it brighter)
          const lt = 0.62 - u * u * 0.5 + v * -0.12;
          col = back[clamp(Math.round(lt * 2 + BL(X, Y2) * 0.6), 0, 2)];
          // the flanks show at the edges as the body rounds away (the mahi's gold, the tuna's stripe and silver)
          if (u > 0.6 && D.col && !D.topPat) { const fc = D.col(0.3 + (u - 0.6) * 1.1), k2 = 0.85 - (u > 0.9 ? 0.25 : 0) + (v < 0 ? 0.08 : -0.04); col = [fc[0] * k2, fc[1] * k2, fc[2] * k2]; }
          if (u < 0.14 && bs > 0.12 && bs < 0.8) col = FA.mix(col, [255, 255, 255], 0.12);   // the ridge of the back, catching the light
          if (D.bars) { const sp = D.side && D.side.pat; void sp; }
          if (D.topPat) { const p = D.topPat(bs, v, X, Y2); if (p) col = p; }
          else if (D.pat && D.bars) { const p = D.pat(bs, 0.5 + v * 0.3, X, Y2); if (p) col = p; }
          if (bs < 0.14 && Math.abs(v) > 0.55 && Math.abs(v) < 0.9 && Math.abs(bs - (D.eye ? D.eye[0] : 0.08)) < 0.03) col = [12, 12, 18];   // the eyes, at the edges of the head
        } else {
          // the pectoral fins, each side, beating; the sunfish's blades; the dorsal seen as a ridge is in the body
          // a pectoral seen from above: a thin triangle swept back from its root (the leading edge out to the tip,
          // the trailing edge back to the body), beating
          const pf = pec[0], pl = pec[1], span = L * (D.blades ? 0.05 : 0.11) * (0.75 + 0.25 * finBeat * side), ext = best - hw;
          if (bs > pf && bs < pf + pl && ext > 0) { const lead = span * (bs - pf) / pl, trail = span * (bs - pf - pl * 0.35) / (pl * 0.65); if (ext < lead && ext > trail) { col = back[2]; a = 0.75; } }
        }
      }
      if (!col) continue;
      if (o.flash) col = [255, 255, 255];
      if (a < 1) B.blend(X, Y2, col, a); else B.put(X, Y2, col);
    }
  };
  // a sel-out outline round whatever is in a buffer (a dark tint of the neighbouring colour)
  FA.outline = function (B, k) {
    k = k || 0.32; const d = B.d, W = B.S, Hh = B.H, src = B._src && B._src.length === d.length ? B._src : (B._src = new Uint32Array(d.length)); src.set(d);
    for (let y = 1; y < Hh - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; if (src[i] >>> 24) continue;
      const n = src[i - W] >>> 24 > 200 ? src[i - W] : src[i + W] >>> 24 > 200 ? src[i + W] : src[i - 1] >>> 24 > 200 ? src[i - 1] : src[i + 1] >>> 24 > 200 ? src[i + 1] : 0; if (!n) continue;
      d[i] = 0xff000000 | (Math.round(((n >>> 16) & 255) * k) << 16) | (Math.round(((n >>> 8) & 255) * k) << 8) | Math.round((n & 255) * k);
    }
  };
  // the spine of a swimming fish: snout at (x, y) heading a, length L, the tail beating (ph) with amplitude amp;
  // stiff-bodied swimmers (tuna) beat only the rear third; eels and oarfish wave their whole length (wave > 0)
  FA.spine = function (x, y, a, L, ph, amp, o) {
    o = o || {}; const n = o.n || 10, pts = [], ca = Math.cos(a), sa = Math.sin(a), stiff = o.stiff === undefined ? 0.5 : o.stiff, waves = o.waves || 1;
    for (let k = 0; k <= n; k++) {
      const s = k / n, env = Math.max(0, (s - stiff * 0.6) / (1 - stiff * 0.6)), lat = Math.sin(ph - s * Math.PI * waves) * amp * L * env * env + (o.bend || 0) * s * s * L;
      const bx = x - ca * s * L, by = y - sa * s * L; pts.push([bx - sa * lat, by + ca * lat]);
    }
    return pts;
  };
  // the water between you and a fish: deeper is bluer and dimmer (pixels pulled toward the sea's colour)
  FA.sink = function (B, depth, sea) {
    if (depth <= 0) return; const d = B.d, k = clamp(depth, 0, 1) * 0.75, sr = sea[0], sg = sea[1], sb = sea[2];
    for (let i = 0; i < d.length; i++) { const v = d[i]; if (!(v >>> 24)) continue; const r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255, al = v >>> 24;
      d[i] = (Math.round(al * (1 - k * 0.4)) << 24) | (Math.round(b + (sb - b) * k) << 16) | (Math.round(g + (sg - g) * k) << 8) | Math.round(r + (sr - r) * k); }
  };
  FA.mix = mix; FA.curve = curve;
})();
