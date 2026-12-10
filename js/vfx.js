// VFX: the shared pieces attack effects are built from (docs/CREATURE_PROCESS.md, step 7). Each piece is painted
// in pixels with a ramp (dark -> light), lit from the top-left, and animated by a phase u (0..1) so an effect can
// be assembled from layers: ground (cracks, pools, scorches), core, motion (smears, streaks), particles (shaded
// puffs, drops), light (the glow layer) and aftermath.
//   VFX.puff(ctx, x, y, r, pal, a, v)    a shaded ball of smoke/steam/mist (cached sprites, ragged edge)
//   particles: Combat.addPart({ kind: "puff", pal, size, grow, a, ... }) billow, rise, thin out
//              Combat.addPart({ kind: "ldrop", ramp, ... }) a liquid drop with a streak and a glint
//   VFX.flame(ctx, x, y, w, h, ramp, t, seed, n)   a column of fire tongues licking up
//   VFX.drop / VFX.crown / VFX.pool               liquid: a falling drop, its splash crown, the pool it leaves
//   VFX.cracks(ctx, x, y, R, u, ramp, seed, n, glow)  the ground splitting, a light in the cracks
//   VFX.shock(ctx, x, y, R, u, ramp, seed)        a shockwave band rolling out over the ground, ragged
//   VFX.smear(ctx, cx, cy, R0, R1, aTail, aLead, ramp, squash)   the crescent left by a swung edge
(function () {
  const V = (window.VFX = {}), TAU = Math.PI * 2, H = (a, b, c) => K.hash2(a, b, c);
  const css = (c) => (typeof c === "string" ? c : `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`);
  V.css = css;
  // ---- palettes for the puffs: four tones, shadow -> light (cool shadows, warm lights)
  V.PAL = {
    steam: [[118, 128, 140], [168, 176, 186], [214, 218, 222], [246, 246, 242]],
    hotsteam: [[150, 112, 100], [206, 168, 146], [240, 214, 196], [255, 246, 236]],
    smoke: [[14, 10, 18], [30, 22, 38], [52, 40, 64], [84, 70, 96]],
    hex: [[20, 8, 34], [48, 20, 78], [96, 52, 150], [160, 116, 214]],
    blood: [[30, 2, 6], [70, 6, 14], [120, 14, 24], [176, 40, 46]],
    dust: [[70, 56, 48], [112, 94, 80], [156, 138, 118], [196, 182, 160]],
    ash: [[22, 20, 22], [44, 40, 42], [70, 64, 64], [104, 96, 92]],
    shade: [[6, 4, 8], [16, 10, 18], [30, 20, 30], [52, 36, 48]],
  };
  V.BLOOD = ["#1e0004", "#4a0410", "#86101e", "#c01e2c", "#f04a4a", "#ffc4be"];
  V.HEX = ["#12061e", "#30124e", "#5a2a8e", "#8e5ad0", "#c8a2f2", "#f6eaff"];
  V.FIRE = ["#3a0a06", "#8a1e08", "#d2501a", "#f8962e", "#ffd66e", "#fff6d8"];
  V.SOUL = ["#0e0a24", "#2a2468", "#4a58b4", "#7ab0e8", "#c2ecff", "#ffffff"];
  V.BONE = ["#2a221c", "#5e5246", "#9a8a74", "#cbbca0", "#ece2cc", "#fffaf0"];

  // ---- the shaded puff: a ball lit from the top-left, its rim broken up so it never reads as a circle
  const PUFFS = new Map();
  function puffSprite(pal, r, v) {
    r = Math.max(1, Math.min(40, Math.round(r))); v = v % 4;
    const key = pal + ":" + r + ":" + v; let s = PUFFS.get(key); if (s) return s;
    const P = V.PAL[pal] || V.PAL.steam, S = r * 2 + 3, [cv, cx] = K.canvas(S, S), im = cx.createImageData(S, S), d = new Uint32Array(im.data.buffer), c0 = S / 2;
    const pk = (c) => (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x + 0.5 - c0, dy = y + 0.5 - c0, a = Math.atan2(dy, dx);
      // a lumpy rim: three smaller bulges round a ball (cumulus), plus a fine ragged edge
      const lump = 1 + 0.12 * Math.sin(a * 3 + v * 1.7) + 0.07 * Math.sin(a * 5 + v * 2.9) + (H(x, y, 40 + v) - 0.5) * (r > 4 ? 0.16 : 0.05);
      const q = Math.hypot(dx, dy) / (r * lump); if (q > 1) continue;
      const nz = Math.sqrt(1 - q * q), l = (-dx * 0.62 - dy * 0.7) / r * 0.9 + nz * 0.5 + (PAL.bayer(x, y)) * 0.22;
      // a darker core on the shadow side, a bright crown, the rim one step down
      let i = l > 0.72 ? 3 : l > 0.34 ? 2 : l > -0.05 ? 1 : 0;
      if (q > 0.9 && i > 1) i--;
      d[y * S + x] = pk(P[i]);
    }
    cx.putImageData(im, 0, 0); s = cv; PUFFS.set(key, s); return s;
  }
  V.puff = (ctx, x, y, r, pal, a, v) => { if (a <= 0.02 || r < 0.6) return; const s = puffSprite(pal, r, v || 0); ctx.globalAlpha = Math.min(1, a); ctx.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height / 2)); ctx.globalAlpha = 1; };
  // ---- particles drawn by Combat's particle loop (kind: "puff" and "ldrop")
  V.PART = {
    puff(ctx, q, x, y, f) {
      const u = q.age / q.max, r = q.size + (q.grow || 0) * q.age, a = (q.a === undefined ? 0.8 : q.a) * Math.min(1, u / 0.12) * (u > 0.4 ? 1 - (u - 0.4) / 0.6 : 1);
      V.puff(ctx, x, y, r, q.pal || "steam", a, q.v || 0);
    },
    // a black feather drifting down, rocking side to side, catching a violet sheen when it turns
    feather(ctx, q, x, y, f) {
      const r = Math.sin(q.age * 6 + (q.spin || 0)), X = x + Math.round(r * 2), dx = r > 0 ? 1 : -1;
      ctx.globalAlpha = Math.min(1, f * 2.5);
      ctx.fillStyle = "#0c0912"; ctx.fillRect(X - 1, y, 3, 1); ctx.fillRect(X + dx, y - 1, 1, 1); ctx.fillRect(X - dx, y + 1, 1, 1);
      ctx.fillStyle = Math.abs(r) < 0.4 ? "#7a5aae" : "#2c2238"; ctx.fillRect(X, y, 1, 1);
      ctx.globalAlpha = 1;
    },
    ldrop(ctx, q, x, y, f) { V.drop(ctx, x, y, q.vx, q.vy, q.ramp || V.BLOOD); },
  };

  // ---- fire: tongues of flame licking upward, each tapering, swaying, the core bright only near the base
  V.flame = (ctx, x, y, w, h, R, t, seed, n) => {
    n = n || Math.max(2, Math.round(w / 3));
    for (let k = 0; k < n; k++) {
      const sk = seed * 7 + k * 13, hk = h * (0.55 + 0.45 * H(k, 1, seed)) * (0.85 + 0.15 * Math.sin(t * 9 + sk)), bx = x + (k - (n - 1) / 2) * (w / n) * 0.9, bw = (w / n) * (0.9 + 0.5 * H(k, 2, seed));
      for (let yy = 0; yy < hk; yy++) {
        const s = yy / hk, sway = Math.sin(t * 7 + sk - yy * 0.25) * s * 2.2 + Math.sin(t * 13 + sk * 2 - yy * 0.5) * s * 0.8, hw = bw * Math.pow(1 - s, 0.75) * (1 + 0.25 * Math.sin(s * 3.1));
        if (hw < 0.35) { if ((yy + ((t * 20) | 0)) % 3 === 0) { ctx.fillStyle = R[2]; ctx.fillRect(Math.round(bx + sway), Math.round(y - yy), 1, 1); } continue; }
        const x0 = Math.round(bx + sway - hw), x1 = Math.round(bx + sway + hw), core = s < 0.45;
        ctx.fillStyle = R[s > 0.8 ? 1 : 2]; ctx.fillRect(x0, Math.round(y - yy), Math.max(1, x1 - x0), 1);
        if (hw > 1.2) { ctx.fillStyle = R[s > 0.6 ? 2 : 3]; ctx.fillRect(Math.round(bx + sway - hw * 0.6), Math.round(y - yy), Math.max(1, Math.round(hw * 1.2)), 1); }
        if (core && hw > 1.6) { ctx.fillStyle = R[s < 0.2 ? 5 : 4]; ctx.fillRect(Math.round(bx + sway - hw * 0.25), Math.round(y - yy), Math.max(1, Math.round(hw * 0.5)), 1); }
      }
      // a tongue tearing loose at its tip
      const ph = (t * 2.3 + H(k, 3, seed)) % 1; if (ph < 0.5) { ctx.fillStyle = R[ph < 0.25 ? 3 : 2]; ctx.fillRect(Math.round(bx + Math.sin(t * 5 + sk) * 2), Math.round(y - hk - 2 - ph * 10), 1, ph < 0.2 ? 2 : 1); }
    }
  };

  // ---- liquid
  // a drop in flight: a short streak behind it (its speed), a dark body, a lit side and a glint
  V.drop = (ctx, x, y, vx, vy, R) => {
    const sp = Math.hypot(vx || 0, vy || 0), len = Math.min(6, sp * 0.02), ux = sp ? vx / sp : 0, uy = sp ? vy / sp : 1, X = Math.round(x), Y = Math.round(y);
    for (let k = 1; k <= len; k++) { ctx.fillStyle = R[k < len * 0.5 ? 2 : 1]; ctx.fillRect(Math.round(x - ux * k), Math.round(y - uy * k), 1, 1); }
    ctx.fillStyle = R[1]; ctx.fillRect(X - 1, Y - 1, 2, 3); ctx.fillStyle = R[3]; ctx.fillRect(X - 1, Y - 1, 1, 2); ctx.fillStyle = R[5]; ctx.fillRect(X - 1, Y - 1, 1, 1);
  };
  // a splash crown: a ring of spikes thrown up where a drop or a lance lands, a rebound jet in its middle,
  // then everything falls back as droplets. u 0..1
  V.crown = (ctx, x, y, R, u, Rp, seed) => {
    const n = 10, up = Math.sin(Math.min(1, u * 1.6) * Math.PI);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + seed, r = R * (0.45 + 0.75 * u) * (0.8 + 0.3 * H(k, 5, seed)), h = up * R * (0.45 + 0.4 * H(k, 6, seed)), bx = x + Math.cos(a) * r, by = y + Math.sin(a) * r * 0.45;
      if (u < 0.55) { for (let j = 0; j < h; j++) { ctx.fillStyle = Rp[j > h * 0.7 ? 4 : 3]; ctx.fillRect(Math.round(bx + Math.cos(a) * j * 0.25), Math.round(by - j), 1, 1); } ctx.fillStyle = Rp[5]; ctx.fillRect(Math.round(bx + Math.cos(a) * h * 0.25), Math.round(by - h - 1), 1, 1); }
      else { const v = (u - 0.55) / 0.45, fx = bx + Math.cos(a) * (R * 0.4 * v), fy = by - h * (1 - v) * 1.4 + v * v * 6; ctx.fillStyle = Rp[3]; ctx.fillRect(Math.round(fx), Math.round(fy), 1, 2); }
    }
    if (u > 0.15 && u < 0.6) { const v = (u - 0.15) / 0.45, jh = Math.sin(v * Math.PI) * R * 0.9; for (let j = 0; j < jh; j++) { ctx.fillStyle = Rp[j > jh - 2 ? 5 : 3]; ctx.fillRect(Math.round(x), Math.round(y - j), j < jh * 0.5 ? 2 : 1, 1); } }
  };
  // a pool: spreads fast in lobes, shines on its far rim, then soaks in (darker, smaller) and is gone
  V.pool = (ctx, x, y, R, u, Rp, seed) => {
    const grow = 1 - Math.pow(1 - Math.min(1, u * 3), 3), soak = Math.max(0, (u - 0.35) / 0.65), r0 = R * grow * (1 - soak * 0.35);
    if (r0 < 1) return;
    const X = Math.round(x), Y = Math.round(y), rr = Math.ceil(r0 * 1.25);
    for (let yy = -Math.ceil(rr * 0.55); yy <= Math.ceil(rr * 0.55); yy++) for (let xx = -rr; xx <= rr; xx++) {
      const a = Math.atan2(yy / 0.55, xx), lobe = 1 + 0.18 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(a * 7 + seed * 2), q = Math.hypot(xx, yy / 0.55) / (r0 * lobe);
      if (q > 1) continue;
      if (soak > 0 && PAL.bayer(X + xx, Y + yy) + 0.5 < soak * 0.9 * q) continue;
      let c = q > 0.82 ? Rp[0] : q > 0.5 ? Rp[1] : Rp[2];
      if (soak < 0.6 && q > 0.55 && q < 0.78 && a > -2.6 && a < -1.4) c = Rp[4];                     // the shine on its far rim
      ctx.fillStyle = c; ctx.fillRect(X + xx, Y + yy, 1, 1);
    }
  };

  // ---- the ground breaking: jagged cracks out from a point, dark, with a light inside them that fades (glow:
  // [r,g,b] or null). The cracks reach their full length at u 0.3 and close up (thinning) after u 0.7
  V.cracks = (ctx, x, y, R, u, Rp, seed, n, glow) => {
    n = n || 7; const reach = Math.min(1, u / 0.3), close = Math.max(0, (u - 0.7) / 0.3);
    for (let k = 0; k < n; k++) {
      let a = (k / n) * TAU + (H(k, 1, seed) - 0.5) * 0.7, px = x, py = y; const L = R * (0.55 + 0.45 * H(k, 2, seed)) * reach, steps = Math.max(1, Math.round(L / 3));
      for (let s = 0; s < steps; s++) {
        a += (H(k, s + 3, seed) - 0.5) * 0.9; const nx = px + Math.cos(a) * 3, ny = py + Math.sin(a) * 3 * 0.6, frac = s / steps;
        const n2 = Math.ceil(Math.hypot(nx - px, ny - py));
        for (let j = 0; j < n2; j++) {
          const qx = Math.round(px + (nx - px) * (j / n2)), qy = Math.round(py + (ny - py) * (j / n2));
          if (close > frac + 0.3) continue;
          ctx.fillStyle = Rp[0]; ctx.fillRect(qx, qy, frac < 0.5 ? 2 : 1, 1);
          if (glow && frac < 0.8 - close) { ctx.fillStyle = `rgba(${glow[0]},${glow[1]},${glow[2]},${(1 - frac) * (1 - close)})`; ctx.fillRect(qx, qy, 1, 1); }
          ctx.fillStyle = Rp[3]; ctx.fillRect(qx, qy - 1, 1, 1);                // the lit lip of the crack
        }
        // a branch now and then
        if (H(k, s + 40, seed) > 0.8 && frac < 0.7) { const ba = a + (H(k, s, seed + 9) > 0.5 ? 0.9 : -0.9); for (let j = 1; j < 5; j++) { ctx.fillStyle = Rp[0]; ctx.fillRect(Math.round(nx + Math.cos(ba) * j * 1.6), Math.round(ny + Math.sin(ba) * j), 1, 1); } }
        px = nx; py = ny;
      }
    }
  };
  // ---- a shockwave: a ragged band rolling out over the ground, bright at its leading edge, dark and dusty
  // behind, thinning as it goes. Rp: [dark, mid, light, flash]
  V.shock = (ctx, x, y, R, u, Rp, seed, sq) => {
    sq = sq || 0.62; const rad = R * (1 - Math.pow(1 - u, 2.2)), th = 2 + 7 * (1 - u), n = Math.max(24, Math.round(rad * 3.6));   // dense enough that a wide ring never breaks into dots
    if (rad < 2) return;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU, rag = (H(k, 1, seed) - 0.5) * 3 + Math.sin(a * 5 + seed) * 1.5, ca = Math.cos(a), sa = Math.sin(a);
      for (let j = 0; j < th; j += 1.2) {
        const r = rad + rag - j, f = j / th;
        if (f > 0.5 && PAL.bayer(k, Math.round(j)) + 0.5 < (f - 0.5) * 2 + u * 0.6) continue;
        ctx.fillStyle = Rp[f < 0.15 ? 3 : f < 0.4 ? 2 : f < 0.7 ? 1 : 0];
        ctx.fillRect(Math.round(x + ca * r), Math.round(y + sa * r * sq), 2, 1);
      }
    }
  };
  // ---- a smear: the crescent a swung edge leaves, from its tail angle to its leading angle, between radii
  // R0..R1 (thick at the lead, tapering to nothing at the tail), lightest at the lead's outer edge
  V.smear = (ctx, cx, cy, R0, R1, aTail, aLead, Rp, sq) => {
    sq = sq || 0.8; const span = aLead - aTail, n = Math.max(8, Math.ceil(Math.abs(span) * R1));
    for (let k = 0; k <= n; k++) {
      const f = k / n, a = aTail + span * f, w = Math.pow(f, 1.6), r0 = R1 - (R1 - R0) * w, ca = Math.cos(a), sa = Math.sin(a);
      for (let r = r0; r <= R1; r += 1) {
        const g = (r - r0) / Math.max(1, R1 - r0);
        if (f < 0.5 && PAL.bayer(k, Math.round(r)) + 0.5 > f * 2) continue;
        ctx.fillStyle = Rp[f > 0.85 && g > 0.6 ? 5 : g > 0.7 ? 4 : g > 0.35 ? 3 : 2];
        ctx.fillRect(Math.round(cx + ca * r), Math.round(cy + sa * r * sq), 1, 1);
      }
    }
  };
  // ---- a beam of light/curse from (x0,y0) along angle a, length Lb, half-width w: a dark sheath, a body, a white
  // core, flickering, its edge breaking into motes
  V.beam = (ctx, x0, y0, a, Lb, w, Rp, t, seed, sq) => {
    sq = sq || 0.75; const ca = Math.cos(a), sa = Math.sin(a) * sq, nx = -sa, ny = ca;
    for (let s = 0; s < Lb; s += 1) {
      const fl = 1 + 0.25 * Math.sin(t * 40 + s * 0.4 + seed) + 0.15 * Math.sin(t * 23 - s * 0.9), ww = w * fl * Math.min(1, s / 8) * (1 - 0.3 * (s / Lb)), X = x0 + ca * s, Y = y0 + sa * s;
      for (let o = -Math.ceil(ww) - 1; o <= Math.ceil(ww) + 1; o++) {
        const g = Math.abs(o) / Math.max(0.5, ww);
        if (g > 1.15) continue;
        ctx.fillStyle = Rp[g > 1 ? 0 : g > 0.7 ? 1 : g > 0.4 ? 3 : g > 0.15 ? 4 : 5];
        ctx.fillRect(Math.round(X + nx * o), Math.round(Y + ny * o), 1, 1);
      }
      if ((s + ((t * 30) | 0)) % 11 === 0) { ctx.fillStyle = Rp[4]; ctx.fillRect(Math.round(X + nx * (ww + 3) * (H(s, 1, seed) > 0.5 ? 1 : -1)), Math.round(Y + ny * (ww + 3) - 2), 1, 1); }
    }
  };
  // a glow helper (additive layer) that tolerates a missing layer
  V.glow = (g, x, y, r, rgb, a) => { if (g && a > 0.01) E().lib.glow(g, x, y, r, rgb, a); };
  const E = () => window.Enemies;
  // throw a burst of shaded puffs (smoke, steam, mist) from a point
  V.billow = (x, y, n, pal, o) => {
    o = o || {};
    for (let k = 0; k < n; k++) {
      const a = Math.random() * TAU, sp = (o.sp || 30) * (0.4 + Math.random() * 0.8);
      Combat.addPart({ kind: "puff", pal, x: x + Math.cos(a) * (o.r || 6) * Math.random(), y: y + Math.sin(a) * (o.r || 6) * 0.6 * Math.random(), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - (o.rise || 20), g: o.g === undefined ? -8 : o.g, drag: o.drag || 2.2, life: (o.life || 1) * (0.7 + Math.random() * 0.6), size: (o.size || 4) * (0.7 + Math.random() * 0.6), grow: o.grow === undefined ? 6 : o.grow, a: o.a === undefined ? 0.85 : o.a, v: (Math.random() * 4) | 0 });
    }
  };
  // throw liquid drops (they fall under gravity and are drawn as drops with streaks)
  V.spray = (x, y, n, ramp, o) => {
    o = o || {};
    for (let k = 0; k < n; k++) { const a = (o.a === undefined ? -Math.PI / 2 : o.a) + (Math.random() - 0.5) * (o.spread || 2.4), sp = (o.sp || 90) * (0.5 + Math.random() * 0.7); Combat.addPart({ kind: "ldrop", ramp, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: o.g || 320, life: o.life || 0.6, size: 1 }); }
  };
})();
