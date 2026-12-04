// THE DROWNED STAR (the second secret level, js/secret.js): the sea past the Archipelago, deep down, where a
// second star went into the water. Everything here is under the sea:
//   - the floor is the island's sand and reef rock seen through water: the reds gone first, everything shifted
//     toward blue-green and darker the deeper you go; caustics of sunlight wavering over it near the top,
//     shafts of light coming down, marine snow falling through it all;
//   - kelp forests swaying in the current, sea fans, anemones that glow;
//   - and deeper, the light of the sky in the water instead of the sun's: veins of violet in the sand, the
//     floor opening onto stars, glass growing out of the reef.
// The sea's creatures swim anywhere here (every open place is water), and are seen whole, not as shadows.
(function () {
  const R3 = window.Ruins3, T = 32, TAU = Math.PI * 2, H2 = K.hash2, B = (x, y) => PAL.bayer(x, y);
  const pk = (r, g, b) => (255 << 24) | ((Math.max(0, Math.min(255, b)) | 0) << 16) | ((Math.max(0, Math.min(255, g)) | 0) << 8) | (Math.max(0, Math.min(255, r)) | 0);
  const un = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  const A = () => Level.assets();
  const under = () => !!(Level.cur && Level.cur.def.underwater);
  // ---- the sea everywhere: every open place is water to the creatures that swim
  const w0 = Level.waterAt;
  Level.waterAt = (x, y) => (under() ? (Level.solidAt(x, y) ? 0 : 12) : w0(x, y));
  // ---- the water's light: reds absorbed first, blue-green, darker with depth (c 0..1); L1 the light of the
  // glowing things near; T1 the sky's light
  function sea(c, L1, T1, d, x, y) {
    let [r, g, b] = un(c);
    const lum = r * 0.3 + g * 0.59 + b * 0.11, k = 0.45 + d * 0.3;
    r = r * (1 - k) + lum * 0.28 * k; g = g * (1 - k) + lum * 0.86 * k; b = b * (1 - k) + lum * 1.25 * k;
    const l = 0.64 - d * 0.42 + Math.min(1, L1) * 0.7 + B(x, y) * 0.05;
    r *= l; g *= l; b *= l;
    if (T1 > 0.05) { const m = Math.min(0.4, T1 * 0.45); r += (110 - r) * m; g += (90 - g) * m * 0.6; b += (230 - b) * m; }
    return pk(r + 4, g + 10, b + 18);
  }
  const patch32 = (x, y, salt) => {
    const pcx = Math.floor((x + K.noise(x / 26, y / 26) * 30) / 72), pcy = Math.floor((y + K.noise(x / 26 + 70, y / 26) * 30) / 72);
    let u = (x + ((H2(pcx, pcy, salt) * 32) | 0)) & 31; if (H2(pcx, pcy, salt + 17) > 0.5) u = 31 - u;
    return u | (((y + ((H2(pcx, pcy, salt + 9) * 32) | 0)) & 31) << 5);
  };
  // the sea floor: sand in ripples laid by the current, patches of reef rubble, dead coral, sea grass
  function floorAt(R, x, y, at) {
    const sand = A().px.tex_sand.data, rock = A().px.tex_rock.data;
    let c = sand[patch32(x, y, 5)];
    const rip = Math.sin(x * 0.22 + y * 0.09 + K.noise(x / 50, y / 50) * 5);
    if (rip > 0.75) { const [r, g, b] = un(c); c = pk(r * 1.08, g * 1.08, b * 1.06); } else if (rip < -0.8) { const [r, g, b] = un(c); c = pk(r * 0.86, g * 0.86, b * 0.88); }
    const rub = K.fbm(x / 60 + 7, y / 60 + 3, 3);
    if (rub > 0.7) { c = rock[(x & 31) | ((y & 31) << 5)]; { const [r, g, b] = un(c); c = pk(r * 1.3 + 20, g * 1.3 + 20, b * 1.25 + 20); } if (H2(x >> 1, y >> 1, 9) > 0.93) c = H2(x, y, 2) > 0.5 ? pk(200, 120, 110) : pk(220, 180, 140); }
    else if (rub > 0.66 && B(x, y) + 0.5 < (rub - 0.66) * 20) { const [r, g, b] = un(rock[(x & 31) | ((y & 31) << 5)]); c = pk(r * 1.3 + 20, g * 1.3 + 20, b * 1.25 + 20); }
    const grass = K.fbm(x / 40 + 19, y / 40, 2); if (grass > 0.66 && rub < 0.55 && H2(x, y >> 1, 4) > 0.55) c = pk(70, 110, 60);
    if (at(x, y - 2) === 1 || at(x, y - 5) === 1) { const [r, g, b] = un(c); c = pk(r * 0.55, g * 0.55, b * 0.6); }
    return c;
  }
  // the sky in the water (the same as the jungle's, colder)
  function skyAt(R, x, y) {
    const c0 = R.corr(x, y); if (c0 < 0.25) return 0; const c = (c0 - 0.25) / 0.75, c2 = c * c;
    const v = Math.abs(K.fbm(x / 40 + 3, y / 40 + 11, 3) - 0.5), w = 0.002 + 0.011 * c2;
    if (v < w && B(x, y) + 0.5 < 0.3 + c * 1.2) return K.noise(x / 60, y / 60) > 0.5 ? pk(140, 110, 255) : pk(90, 220, 255);
    const s = K.fbm(x / 70 + 9, y / 70 + 2, 3);
    if (s > 0.86 - 0.2 * c2) { if (s < 0.875 - 0.2 * c2) return B(x, y) + 0.5 < 0.5 ? pk(50, 40, 130) : 0; if (H2(x, y, 77) > 0.985) return H2(x, y, 78) > 0.5 ? pk(240, 240, 255) : pk(160, 230, 255); const neb = K.fbm(x / 22, y / 22, 2); return neb > 0.6 ? pk(30, 30, 80) : neb > 0.45 ? pk(14, 18, 50) : pk(6, 8, 26); }
    if (H2(x, y, 79) > 0.998 - c2 * 0.004) return pk(200, 230, 255);
    return 0;
  }
  // the reef: walls of rock grown over with coral and sponge, kelp holdfasts at the foot; from above, the
  // rock's top, sea grass and coral heads on it
  function wallAt(R, x, y, d, F, at) {
    const rock = A().px.tex_rock.data, [L1, T1] = R.lightAt ? R.lightAt(x, y + Math.min(d, F)) : [0, 0], dep = R.corr(x, y + Math.min(d, F));
    if (d <= F && at(x, y + d) !== 0) {
      const top = F - d; let c = rock[(x & 31) | (((y + d * 2) & 31) << 5)];
      const strata = Math.sin(y * 0.35 + K.noise(x / 20, y / 40) * 4); if (strata > 0.8) { const [r, g, b] = un(c); c = pk(r * 0.75, g * 0.75, b * 0.8); }
      // coral and sponge grown on it: rounded heads near the top, encrusting colour lower down
      const cor = K.fbm(x / 9 + 3, y / 9, 2); if (top < 16 && cor > 0.6) c = H2(x >> 2, y >> 2, 3) > 0.5 ? pk(210, 110, 120) : pk(230, 160, 90);
      else if (cor > 0.7 && B(x, y) + 0.5 < 0.6) c = pk(150, 90, 140);
      if (d < 10 && Math.sin(x * 0.6) > 0.5 - d * 0.08) c = pk(70, 96, 40);                                // kelp holdfasts and weed at the foot
      if (d <= 1) c = pk(6, 10, 16);
      if (top < 2) c = pk(150, 170, 160);
      return sea(c, L1 * 0.8, T1, Math.min(1, dep + 0.15), x, y);
    }
    let c = rock[(x & 31) | ((y & 31) << 5)];
    const g = K.fbm(x / 12 + 5, y / 12, 2); if (g > 0.58) c = pk(60, 100, 56); if (g > 0.7 && H2(x >> 1, y >> 1, 4) > 0.7) c = pk(200, 120, 120);
    if (at(x, y + 1) !== 1 || at(x, y + 2) !== 1) c = pk(140, 160, 150);
    return sea(c, Math.min(0.4, L1), T1, Math.min(1, dep + 0.25), x, y);
  }
  R3.KIND = R3.KIND || {};
  const SF = () => R3.KIND.starfall;
  R3.KIND.starsea = {
    prepare(R, def, at, W, H, tm) { SF().prepare(R, def, at, W, H, tm); },
    floor(R, t, x, y, at) { const [L1, T1] = R.lightAt ? R.lightAt(x, y) : [0, 0]; const s = skyAt(R, x, y); return s || sea(floorAt(R, x, y, at), L1, T1, R.corr(x, y), x, y); },
    overlay(R, c, t, x, y, at) { return R3.KIND.starsea.floor(R, t, x, y, at); },
    wall(R, x, y, d, F, at) { return wallAt(R, x, y, d, F, at); },
    void(R, x, y, k) { return pk(4, 10, 18); },
    lights(add, def, tm, T2) {
      for (const p of def.props) {
        if (p.k === "anemone") add(p.x * T2, p.y * T2 - 6, 100, 0.6, 1);
        else if (p.k === "starglass") add(p.x * T2, p.y * T2 - 8, 110, 0.55, 1);
        else if (p.k === "crater") add(p.x * T2, p.y * T2, 330, 0.9, 1);
      }
    },
    ground(ctx, L, ox, oy, LW, LH, t) { caustics(ctx, L, ox, oy, LW, LH, t); },
    air(ctx, L, ox, oy, t, LW, LH) { waterAir(ctx, L, ox, oy, t, LW, LH); },
  };
  // ---- caustics: the sun's light through the waves, a wavering net laid over the floor; two copies of it
  // drifting past each other (so it never repeats visibly), fading out as the sea gets deeper
  let CAU = null;
  function causticTex() {
    if (CAU) return CAU;
    const S = 128, [cv, cx] = K.canvas(S, S), im = cx.createImageData(S, S), d = im.data, pts = [];
    for (let k = 0; k < 22; k++) pts.push([Math.random() * S, Math.random() * S]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let d1 = 1e9, d2 = 1e9; for (const [px, py] of pts) for (let ox = -S; ox <= S; ox += S) for (let oy = -S; oy <= S; oy += S) { const dd = Math.hypot(x - px - ox, y - py - oy); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
      const e = d2 - d1, a = e < 1.2 ? 1 : e < 2.6 ? 0.45 : 0; const i = (y * S + x) * 4; d[i] = 180; d[i + 1] = 240; d[i + 2] = 255; d[i + 3] = a * 255;
    }
    cx.putImageData(im, 0, 0); return (CAU = cv);
  }
  function caustics(ctx, L, ox, oy, LW, LH, t) {
    const R = L.r3; if (!R || !R.corr) return;
    const dep = R.corr(ox + LW / 2, oy + LH / 2), a = 0.1 * (1 - dep); if (a < 0.02) return;
    const tex = causticTex(), S = tex.width;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const [sx, sy, al] of [[t * 6, t * 3, a], [-t * 4, t * 5, a * 0.7]]) {
      ctx.globalAlpha = al;
      const x0 = -((ox + sx) % S + S) % S, y0 = -((oy + sy) % S + S) % S;
      for (let y = y0; y < LH; y += S) for (let x = x0; x < LW; x += S) ctx.drawImage(tex, Math.round(x), Math.round(y));
    }
    ctx.restore();
  }
  // ---- the water itself: shafts of light from above (fewer and fainter deeper), marine snow falling, a few
  // bubbles rising
  const SNOW = []; for (let k = 0; k < 70; k++) SNOW.push({ x: Math.random(), y: Math.random(), sp: 4 + Math.random() * 8, ph: Math.random() * 6 });
  function waterAir(ctx, L, ox, oy, t, LW, LH) {
    const R = L.r3; if (!R || !R.corr) return;
    const dep = R.corr(ox + LW / 2, oy + LH / 2);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (let k = 0; k < 4; k++) {
      const a = (0.05 + 0.02 * Math.sin(t * 0.4 + k * 1.7)) * (1 - dep), x = ((k * 140 - ox * 0.25 + Math.sin(t * 0.1 + k) * 30) % (LW + 200) + LW + 200) % (LW + 200) - 100;
      if (a < 0.005) continue;
      ctx.fillStyle = `rgba(150,220,255,${a})`; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 40, 0); ctx.lineTo(x + 40 - LH * 0.4, LH); ctx.lineTo(x - LH * 0.4 - 30, LH); ctx.fill();
    }
    ctx.restore();
    for (const s of SNOW) { const x = ((s.x * LW + Math.sin(t * 0.3 + s.ph) * 8 - ox * 0.5) % LW + LW) % LW, y = ((s.y * LH + t * s.sp - oy * 0.5) % LH + LH) % LH; ctx.fillStyle = dep > 0.5 && s.ph > 4 ? "rgba(190,180,255,0.6)" : "rgba(220,240,240,0.45)"; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
  }

  // ================================================================== props
  const PR = Level.PROPS, cache = new Map(), cached = (k, fn) => { let a = cache.get(k); if (!a) { a = fn(); cache.set(k, a); } return a; };
  const depthAt = (L, x, y) => (L.r3 && L.r3.corr ? L.r3.corr(x, y) : 0);
  const tone = (L, x, y, c) => { const d = depthAt(L, x, y), l = 0.85 - d * 0.45; return `rgb(${(c[0] * l * 0.7) | 0},${(c[1] * l) | 0},${Math.min(255, c[2] * l * 1.15 + 14) | 0})`; };
  // kelp: a long stipe swaying in the current (the sway grows toward the top, and lags), blades along it
  PR.kelp = (p, L, o, x, y) => {
    const h = 60 + H2(Math.round(x), Math.round(y), 3) * 50, seed = (x * 7 + y * 3) % 13;
    const C = [tone(L, x, y, [60, 70, 26]), tone(L, x, y, [96, 104, 40]), tone(L, x, y, [140, 140, 60]), tone(L, x, y, [30, 36, 14])];
    o.draw = (ctx, ox, oy, t) => {
      const X = x - ox, Y = y - oy; let px = X, py = Y;
      ctx.fillStyle = "rgba(4,10,16,0.35)"; ctx.fillRect(Math.round(X) - 4, Math.round(Y) - 1, 9, 2);
      for (let s = 0; s < h; s += 2) {
        const f = s / h, sw = Math.sin(t * 0.9 - f * 2.4 + seed) * 9 * f * f + Math.sin(t * 2.1 - f * 5 + seed) * 1.5 * f, nx = X + sw, ny = Y - s;
        ctx.fillStyle = C[3]; ctx.fillRect(Math.round(nx) - 1, Math.round(ny), 3, 2); ctx.fillStyle = C[1]; ctx.fillRect(Math.round(nx), Math.round(ny), 1, 2);
        if (s % 8 === 4) { const sd = (s / 8) & 1 ? 1 : -1, L2 = 7 + (1 - f) * 4; for (let j = 1; j < L2; j++) { const bx = nx + sd * j * 0.9 + Math.sin(t * 1.5 + s + j * 0.4) * j * 0.15, by = ny - j * 0.35 + j * j * 0.03; ctx.fillStyle = j < 2 ? C[1] : j > L2 - 2 ? C[0] : C[2]; ctx.fillRect(Math.round(bx), Math.round(by), 1, 2); } }
        px = nx; py = ny;
      }
      // the float at the top of a blade
      ctx.fillStyle = C[2]; ctx.fillRect(Math.round(px) - 1, Math.round(py) - 2, 3, 3);
    };
  };
  // a sea fan: a flat lattice of branches, red-violet, rocking slowly
  PR.seafan = (p, L, o, x, y) => {
    const v = ((x * 5 + y) | 0) % 3;
    const img = cached("fan" + v, () => { const W = 30, Hh = 30, [cv, cx] = K.canvas(W, Hh); const br = (x0, y0, a, len, w) => { if (len < 3) return; let px = x0, py = y0; for (let s = 0; s < len; s++) { px += Math.cos(a); py += Math.sin(a); cx.fillStyle = w > 1 ? "#8a2a4a" : "#c04868"; cx.fillRect(Math.round(px), Math.round(py), w > 1 ? 2 : 1, 1); if (s === Math.floor(len * 0.5)) { br(px, py, a - 0.5, len * 0.62, 1); br(px, py, a + 0.5, len * 0.62, 1); } } }; br(W / 2, Hh - 1, -Math.PI / 2, 12, 2); br(W / 2, Hh - 4, -Math.PI / 2 - 0.7, 11, 1); br(W / 2, Hh - 4, -Math.PI / 2 + 0.7, 11, 1); return cv; });
    o.draw = (ctx, ox, oy, t) => { const X = Math.round(x - ox), Y = Math.round(y - oy), d = depthAt(L, x, y); ctx.globalAlpha = 1 - d * 0.4; ctx.save(); ctx.translate(X, Y); ctx.transform(1, 0, Math.sin(t * 0.7 + x) * 0.12, 1, 0, 0); ctx.drawImage(img, -15, -29); ctx.restore(); ctx.globalAlpha = 1; };
  };
  // an anemone: a crown of tentacles waving in the current, their tips glowing
  PR.anemone = (p, L, o, x, y) => {
    const seed = (x * 3 + y * 11) % 17, hue = seed % 2 ? ["#3a1a4a", "#8a4ab8", "#d8a8ff"] : ["#0e3a40", "#3aa8a8", "#b8fff0"];
    o.draw = (ctx, ox, oy, t, g) => {
      const X = x - ox, Y = y - oy;
      ctx.fillStyle = "rgba(4,10,16,0.4)"; ctx.fillRect(Math.round(X) - 5, Math.round(Y) - 1, 11, 2);
      ctx.fillStyle = hue[0]; ctx.fillRect(Math.round(X) - 4, Math.round(Y) - 4, 9, 4);
      for (let k = 0; k < 12; k++) { const a = -Math.PI + (k + 0.5) / 12 * Math.PI, L2 = 6 + (k % 3); let px = X + Math.cos(a) * 3, py = Y - 4; for (let j = 0; j < L2; j++) { const w = Math.sin(t * 2 + k + j * 0.4) * 0.35; px += Math.cos(a + w) * 0.9; py += Math.sin(a + w) * 0.9 - 0.3; ctx.fillStyle = j > L2 - 2 ? hue[2] : hue[1]; ctx.fillRect(Math.round(px), Math.round(py), 1, 1); } }
      if (g) Level.glowAt(g, X, Y - 6, 18, seed % 2 ? "190,140,255" : "120,240,230", 0.35 + Math.sin(t * 2 + seed) * 0.08);
    };
  };
  // a vent of bubbles: streams of them wobbling up out of a crack in the floor
  PR.bubbles = (p, L, o, x, y) => {
    o.ground = true;
    o.draw = (ctx, ox, oy, t) => {
      const X = Math.round(x - ox), Y = Math.round(y - oy);
      ctx.fillStyle = "#0a1620"; ctx.fillRect(X - 3, Y - 1, 7, 2);
      for (let k = 0; k < 8; k++) { const ph = (t * 0.6 + k / 8) % 1, bx = X + Math.sin(ph * 12 + k) * 3 + (k % 3 - 1) * 3, by = Y - ph * 90, r = 1 + (k % 3 === 0 ? 1 : 0); ctx.globalAlpha = 1 - ph; ctx.fillStyle = "#cff6ff"; ctx.fillRect(Math.round(bx) - r + 1, Math.round(by) - r, r * 2 - 1, 1); ctx.fillRect(Math.round(bx) - r, Math.round(by) - r + 1, 1, r * 2 - 1); ctx.fillRect(Math.round(bx) + r - 1, Math.round(by) - r + 1, 1, r * 2 - 1); ctx.fillRect(Math.round(bx) - r + 1, Math.round(by) + r - 1, r * 2 - 1, 1); }
      ctx.globalAlpha = 1;
    };
  };
})();
