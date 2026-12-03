// The Geyser Basin (Zone 4, level 2): a hydrothermal basin under the islands, like Yellowstone's but in the
// dark. Its art and its moods:
//   - hot springs, prismatic: a deep blue at the heart, through azure and turquoise to a pale rim, and the
//     mats of heat-loving life round each one in rings (yellow, orange, rust) running off in fingers;
//   - the ground a crust of sinter, pale and cracked into plates; the walls a canyon's banded rhyolite
//     (cream, ochre, rust, rose), fractured, stained, white mineral bleeding down from the top;
//   - geyser cones of beaded geyserite, steam vents, mud pots plopping;
//   - and two states the whole basin moves between. CALM: steam drifts, the springs simmer. Then it RUMBLES (the
//     ground shakes, the springs boil, the vents roar) and ERUPTS: the geysers throw columns of scalding water
//     up into the dark, steam rolls everywhere, the brood (mites, pods, centipedes) burns red and frenzied,
//     the spirit-wisps swell and come apart at the edges, and more of them come out of the vents.
//   - spirit-wisps (glowwisp): the Highlands' flame-wisp, but of the glowing water: sparkling, misty, cold-lit.
(function () {
  const R3 = window.Ruins3, T = 32, TAU = Math.PI * 2, H2 = K.hash2, B = (x, y) => PAL.bayer(x, y);
  const pk = (r, g, b) => (255 << 24) | ((Math.max(0, Math.min(255, b)) | 0) << 16) | ((Math.max(0, Math.min(255, g)) | 0) << 8) | (Math.max(0, Math.min(255, r)) | 0);
  const mixc = (c, r2, g2, b2, a) => { const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255; return pk(r + (r2 - r) * a, g + (g2 - g) * a, b + (b2 - b) * a); };
  const shade = (v, f) => pk((v & 255) * f, ((v >>> 8) & 255) * f, ((v >>> 16) & 255) * f);
  const E = window.Enemies, L0 = E.lib;

  // ---- distances to the water (on a 4px grid): into a pool from its shore, and out from it over the ground
  function fields(R, at, W, H) {
    const g = 4, gw = Math.ceil(W / g), gh = Math.ceil(H / g), N = gw * gh, din = new Uint16Array(N), dout = new Uint16Array(N);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const wet = Level.T_.isWet(at(x * g + 2, y * g + 2)); din[y * gw + x] = wet ? 60000 : 0; dout[y * gw + x] = wet ? 0 : 60000; }
    const pass = (d) => {
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const i = y * gw + x; let v = d[i]; if (x > 0 && d[i - 1] + 2 < v) v = d[i - 1] + 2; if (y > 0) { if (d[i - gw] + 2 < v) v = d[i - gw] + 2; if (x > 0 && d[i - gw - 1] + 3 < v) v = d[i - gw - 1] + 3; if (x < gw - 1 && d[i - gw + 1] + 3 < v) v = d[i - gw + 1] + 3; } d[i] = v; }
      for (let y = gh - 1; y >= 0; y--) for (let x = gw - 1; x >= 0; x--) { const i = y * gw + x; let v = d[i]; if (x < gw - 1 && d[i + 1] + 2 < v) v = d[i + 1] + 2; if (y < gh - 1) { if (d[i + gw] + 2 < v) v = d[i + gw] + 2; if (x < gw - 1 && d[i + gw + 1] + 3 < v) v = d[i + gw + 1] + 3; if (x > 0 && d[i + gw - 1] + 3 < v) v = d[i + gw - 1] + 3; } d[i] = v; }
    };
    pass(din); pass(dout);
    // (in px: a step of 2 is one cell of 4px)
    R.gIn = (x, y) => { const v = din[Math.min(gh - 1, Math.max(0, y >> 2)) * gw + Math.min(gw - 1, Math.max(0, x >> 2))]; return v * 2; };
    R.gOut = (x, y) => { const v = dout[Math.min(gh - 1, Math.max(0, y >> 2)) * gw + Math.min(gw - 1, Math.max(0, x >> 2))]; return v * 2; };
  }
  // the prismatic water, by its depth from the shore
  const SPRING = [[226, 238, 214], [150, 214, 190], [92, 196, 206], [52, 156, 214], [28, 108, 190], [16, 70, 150], [10, 42, 110]];
  function springAt(R, x, y) {
    const d = R.gIn(x, y) + (K.noise(x / 18, y / 18) - 0.5) * 6 + (B(x, y) - 0) * 3;
    const k = d < 3 ? 0 : d < 7 ? 1 : d < 14 ? 2 : d < 24 ? 3 : d < 36 ? 4 : d < 54 ? 5 : 6;
    let c = SPRING[k];
    // fine concentric banding: the water clearer and darker in rings
    if (k >= 3 && Math.sin(d * 0.6) > 0.82) c = [c[0] * 1.12, c[1] * 1.1, c[2] * 1.06];
    return pk(c[0], c[1], c[2]);
  }
  // the ground: sinter crust in plates, and the mats round the springs
  const SINTER = [[226, 218, 196], [206, 196, 174], [184, 174, 154], [154, 144, 128], [116, 106, 96]];
  const MATS = [[236, 210, 96], [232, 168, 62], [214, 118, 48], [168, 80, 42], [120, 60, 40]];
  function crustAt(R, x, y) {
    // plates: the nearest of a scatter of points, the line between two plates cracked dark
    const cs = 38, gx = Math.floor(x / cs), gy = Math.floor(y / cs); let d1 = 1e9, d2 = 1e9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = (gx + i + H2(gx + i, gy + j, 3)) * cs, cy = (gy + j + H2(gx + i, gy + j, 4)) * cs, d = Math.hypot(x - cx, y - cy); if (d < d1) { d2 = d1; d1 = d; id = H2(gx + i, gy + j, 5); } else if (d < d2) d2 = d; }
    const edge = d2 - d1;
    // a plate's tone varies across it (grain and a soft shading toward its cracks); the cracks are fine lines
    const grain = K.noise(x / 5 + id * 30, y / 5) * 0.5 + K.noise(x / 1.7, y / 1.7) * 0.25 + B(x, y) * 0.3;
    let k = (id < 0.3 ? 1 : id < 0.75 ? 0 : 1) + (grain > 0.62 ? 1 : 0);
    if (edge < 0.8) k = 4; else if (edge < 1.7) k = 3; else if (edge < 3.2 && B(x, y) + 0.5 < 0.5) k = Math.max(k, 2);
    let c = SINTER[Math.min(4, k)];
    // the mats: rings round the water, running off in fingers
    const o = R.gOut(x, y);
    if (o < 90) {
      const f = K.fbm(x / 22 + 3, y / 22 + 7, 3) * 60 + K.noise(x / 6, y / 6) * 10;
      const reach = o - f * 0.9;
      if (reach < 4) c = MATS[0]; else if (reach < 12) c = MATS[1]; else if (reach < 24) c = MATS[2]; else if (reach < 36 && B(x, y) + 0.5 < (36 - reach) / 12) c = MATS[3];
      if (reach < 36 && edge < 1.2) c = [c[0] * 0.7, c[1] * 0.7, c[2] * 0.7];
    }
    return pk(c[0], c[1], c[2]);
  }
  // the walls: banded rhyolite; bands of colour by height, fractured, white mineral bleeding down from the lip
  const STRATA = [[222, 204, 164], [210, 162, 92], [176, 98, 58], [204, 156, 136], [228, 214, 182], [150, 110, 86], [196, 170, 120]];
  function wallAt(R, x, y, d, F, at) {
    if (d <= F && at(x, y + d) !== 0) {
      if (d <= 1) return pk(30, 20, 18);
      const top = F - d, band = Math.floor((y * 0.5 + K.noise(x / 30, y / 60) * 22 + top * 0.4) / 7), c0 = STRATA[((band % STRATA.length) + STRATA.length) % STRATA.length];
      let c = pk(c0[0], c0[1], c0[2]);
      // fractures: near-vertical dark lines, jagged
      const fx = x + Math.round(K.noise(y / 6, x / 40) * 6); if (((fx * 13 + (fx >> 3) * 5) % 23) === 0) c = shade(c, 0.45);
      if (H2(x >> 2, d >> 2, 9) > 0.93) c = shade(c, 0.78);
      // white mineral bleeding down from the lip in streaks
      const run = K.noise(x * 0.35, 2.1), len = run > 0.55 ? (run - 0.55) * 140 : 0; if (top < len && B(x, y) + 0.5 < 0.9 - top / Math.max(1, len) * 0.6) c = mixc(c, 240, 236, 226, 0.8);
      // orange iron stain
      if (K.fbm(x / 14, y / 20, 2) > 0.66) c = mixc(c, 200, 96, 40, 0.45);
      // the foot in shadow, the lip lit
      if (top < 2) c = pk(240, 230, 206); else if (d < 10) c = shade(c, 0.55 + d * 0.04);
      const [L1] = R.lightAt ? R.lightAt(x, y + d) : [1]; return light(c, L1, x, y);
    }
    if (at(x, y + 1) !== 1 || at(x, y + 2) !== 1) return pk(70, 54, 46);
    return H2(x >> 2, y >> 2, 3) > 0.96 ? pk(44, 32, 30) : pk(28, 20, 20);
  }
  function light(c, L1, x, y) { const l = Math.min(1.08, 0.5 + L1 * 0.6) + B(x, y) * 0.04; return shade(c, l); }
  R3.KIND = R3.KIND || {};
  R3.KIND.geyser = {
    prepare(R, def, at, W, H) { fields(R, at, W, H); },
    floor(R, t, x, y, at) { return Level.T_.isWet(t) ? springAt(R, x, y) : crustAt(R, x, y); },
    overlay(R, c, t, x, y, at) { const [L1] = R.lightAt ? R.lightAt(x, y) : [1]; return light(Level.T_.isWet(t) ? springAt(R, x, y) : crustAt(R, x, y), L1, x, y); },
    wall(R, x, y, d, F, at) { return wallAt(R, x, y, d, F, at); },
    void(R, x, y, k, at) { if (k > 40) return pk(6, 4, 6); const f = k / 40; return pk(60 * (1 - f) + 30 * f * (H2(x >> 1, y >> 1, 2) > 0.97 ? 3 : 1), 40 * (1 - f), 36 * (1 - f)); },
    lights(add, def, tm, T2) {
      for (let ty = 0; ty < tm.th; ty += 2) for (let tx = 0; tx < tm.tw; tx += 2) if (Level.T_.isWet(tm.at(tx, ty))) add(tx * T2 + 16, ty * T2 + 16, 110, 0.32, 1);
      for (const p of def.props) { if (p.k === "geyser") add(p.x * T2, p.y * T2 - 10, 160, 0.7, 1); else if (p.k === "fumarole") add(p.x * T2, p.y * T2, 90, 0.45); else if (p.k === "mudpot") add(p.x * T2, p.y * T2, 70, 0.3); }
    },
    ground(ctx, L, ox, oy, LW, LH, t) { springsLive(ctx, L, ox, oy, LW, LH, t); },
    air(ctx, L, ox, oy, t, LW, LH) { steamAir(ctx, L, ox, oy, t, LW, LH); },
  };

  // ================================================================== the basin's moods
  const CALM = 18, RUMBLE = 3, ERUPT = 11, CYCLE = CALM + RUMBLE + ERUPT;
  // the basin's state: 0 calm, 1 rumbling, 2 erupting; k: how hard (0..1)
  function geo(L) { return L.geo || { ph: 0, k: 0, u: 0 }; }
  R3.geo = geo;
  E.levelTicks = E.levelTicks || [];
  E.levelTicks.push(function (dt, t, L, api, P) {
    if (!L.def.geyser) return;
    const G = L.geo || (L.geo = { clock: 6, ph: 0, k: 0, u: 0, spawnT: 0, hitT: {}, spawned: [] });
    G.clock += dt; const c = G.clock % CYCLE;
    const ph = c < CALM ? 0 : c < CALM + RUMBLE ? 1 : 2;
    if (ph === 2 && G.ph !== 2) { if (!G.told) { G.told = 1; L.banner = { title: "THE DEEP ERUPTS", sub: "Get clear of the geysers", t0: t }; } api && api.sfx && api.sfx("broodRoar"); }
    G.ph = ph; G.u = ph === 0 ? c / CALM : ph === 1 ? (c - CALM) / RUMBLE : (c - CALM - RUMBLE) / ERUPT;
    const want = ph === 2 ? 1 : ph === 1 ? 0.35 : 0; G.k += (want - G.k) * Math.min(1, dt * (ph === 2 ? 3 : 0.8));
    if (ph >= 1) Combat.shake = Math.max(Combat.shake, ph === 1 ? 0.12 + G.u * 0.2 : 0.18 * (1 - G.u) + 0.05);
    L.netState = Object.assign(L.netState || {}, { gp: ph, gk: Math.round(G.k * 100) / 100, gu: Math.round(G.u * 100) / 100 });
    // erupting: the geysers scald, the vents roar, more of the brood and the wisps come out of the ground
    if (ph === 2) {
      for (const p of L.def.props) {
        if (p.k !== "geyser" && p.k !== "fumarole") continue;
        const gx = p.x * T, gy = p.y * T, R = p.k === "geyser" ? 34 : 18, dmg = p.k === "geyser" ? 2 : 1;
        for (const q of E.alive || []) { const key = (q.isRemote ? "r" + q.slot : "l") + p.x + "," + p.y; if (t - (G.hitT[key] ?? -9) < 0.9) continue; if (Math.hypot(q.x - gx, (q.y - gy) / 0.7) < R && q._api.hurt(dmg, gx, gy, "geyser")) G.hitT[key] = t; }
      }
      G.spawnT -= dt; G.spawned = G.spawned.filter((q) => !q.dead);
      if (G.spawnT <= 0 && G.spawned.length < 4 + (E.alive || []).length) {
        G.spawnT = 2.4;
        const vents = L.def.props.filter((p) => (p.k === "fumarole" || p.k === "geyser") && Math.hypot(p.x * T - P.x, p.y * T - P.y) < 360);
        const v = vents[(Math.random() * vents.length) | 0];
        if (v) { const kind = Math.random() < 0.5 ? "glowwisp" : "mite", n = kind === "mite" ? 2 : 1; for (let k = 0; k < n; k++) { const q = E.spawn(kind, v.x * T + (Math.random() - 0.5) * 30, v.y * T + 14 + Math.random() * 10, 0, L); if (q) { q.alerted = true; q.enter = "burst"; q.introT = 0.5; L.enemies.push(q); G.spawned.push(q); } } }
      }
    }
  });
  // the guest reads the host's mood
  E.levelApply = E.levelApply || [];
  E.levelApply.push((L, S) => { if (!L.def.geyser || !S) return; const G = L.geo || (L.geo = { ph: 0, k: 0, u: 0 }); if (S.gp !== undefined) { G.ph = S.gp; G.k = S.gk; G.u = S.gu; } });

  // ---- the brood burns red in the eruption, and is frenzied (faster in everything)
  const REDS = {
    bio_teal: [[20, 4, 6], [44, 8, 10], [80, 14, 14], [130, 24, 20], [180, 40, 26], [224, 80, 40], [250, 150, 90], [255, 226, 190]],
    bio_violet: [[16, 4, 8], [40, 8, 14], [74, 12, 20], [120, 20, 28], [166, 34, 36], [210, 70, 50], [240, 130, 90], [255, 210, 180]],
    bio_blue: [[18, 4, 6], [40, 8, 12], [76, 12, 18], [124, 22, 24], [176, 36, 30], [222, 78, 46], [248, 146, 96], [255, 222, 196]],
  };
  const REDP = {}; for (const k in REDS) REDP[k] = REDS[k].map((c) => pk(c[0], c[1], c[2]));
  function withRed(fn) {
    const saveR = {}, saveP = {}, gl = Level.glowAt;
    for (const k in REDS) { saveR[k] = PAL.R[k]; saveP[k] = PAL.packed[k]; PAL.R[k] = REDS[k]; PAL.packed[k] = REDP[k]; }
    Level.glowAt = (g, x, y, r, rgb, a) => gl(g, x, y, r, "255,80,40", a);
    try { fn(); } finally { for (const k in REDS) { PAL.R[k] = saveR[k]; PAL.packed[k] = saveP[k]; } Level.glowAt = gl; }
  }
  R3.withRed = withRed;
  const burning = () => { const L = Level.cur; return !!(L && L.def.geyser && L.geo && L.geo.k > 0.5); };
  for (const type of ["mite", "nest", "broodhive", "kanapi"]) {
    const d0 = E.DRAW[type], a0 = E.AI[type];
    if (d0) E.DRAW[type] = function (e, ...rest) { if (burning()) { if (!e._red) { e._red = 1; e._fbok = 0; if (e.S) e.S.p = null; } let r; withRed(() => { r = d0.call(this, e, ...rest); }); return r; } if (e._red) { e._red = 0; if (e.S) e.S.p = null; } return d0.call(this, e, ...rest); };
    if (a0) E.AI[type] = function (e, dt, ...rest) { return a0.call(this, e, burning() ? dt * 1.4 : dt, ...rest); };
  }

  // ================================================================== the spirit-wisp of the glowing water
  E.STATS.glowwisp = { hp: 46, r: 7, mat: "flesh", fly: true, colors: [PAL.css(PAL.R.bio_teal[6]), PAL.css(PAL.R.bio_blue[5]), PAL.css(PAL.R.bio_teal[7])] };
  E.SETUP.glowwisp = (e) => { e.S = L0.Surface(190, 190); e.y -= 14; e.hy = e.y; e.va = Math.random() * TAU; e.sc = 1; };
  E.AI.glowwisp = function (e, dt, t, P, L, api, d, live) { e.sc = (burning() ? 1.6 + Math.sin(t * 11 + e.seed) * 0.08 : 1); return E.AI.wisp.call(this, e, burning() ? dt * 1.3 : dt, t, P, L, api, d, live); };
  const GLOW_FIRE = [[6, 20, 40], [30, 110, 150], [70, 200, 210], [160, 240, 236], [236, 255, 252]].map((c) => pk(c[0], c[1], c[2]));
  const GLOW_SUN = [[10, 30, 60], [24, 70, 120], [40, 120, 180], [80, 180, 220], [150, 226, 244], [210, 246, 255], [246, 255, 255]].map((c) => pk(c[0], c[1], c[2]));
  const GLOW_FIRE_R = [[6, 20, 40], [30, 110, 150], [70, 200, 210], [160, 240, 236], [236, 255, 252]];
  E.DRAW.glowwisp = function (e, ctx, ox, oy, t, g, introY, fl) {
    const sp = PAL.packed.fire, ss = PAL.packed.sun, rf = PAL.R.fire, gl = Level.glowAt, angry = burning();
    // its fire is the glowing water's light: the palette borrowed for its drawing
    PAL.packed.fire = angry ? GLOW_FIRE.map((c, i) => (i === 1 && Math.sin(t * 17 + e.seed) > 0.3 ? pk(150, 60, 200) : c)) : GLOW_FIRE; PAL.packed.sun = GLOW_SUN; PAL.R.fire = GLOW_FIRE_R;
    Level.glowAt = (gg, x, y, r, rgb, a) => gl(gg, x, y, r * (angry ? 1.4 : 1), angry ? "150,120,255" : "90,230,230", a);
    try { E.lib.drawWisp(e, ctx, ox, oy, t, fl, g, introY); } finally { PAL.packed.fire = sp; PAL.packed.sun = ss; PAL.R.fire = rf; Level.glowAt = gl; }
    // sparkles and mist: a glitter of points round it, wisps of mist peeling off and drifting up
    const x = e.x - ox, y = e.y - oy + introY, sc = e.sc || 1;
    for (let k = 0; k < (angry ? 14 : 8); k++) { const a = k * 2.39 + t * (1 + (k % 3) * 0.4), r = (10 + (k * 7) % 14) * sc + Math.sin(t * 3 + k) * 3, tw = Math.sin(t * 9 + k * 1.7) > 0.4; if (!tw) continue; ctx.fillStyle = k % 3 ? "#e6fffc" : "#9ef0ec"; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.8), 1, 1); }
    if (Math.random() < (angry ? 0.5 : 0.2)) Combat.addPart({ x: e.x + (Math.random() - 0.5) * 14 * sc, y: e.y - 4, vx: (Math.random() - 0.5) * 12, vy: -14 - Math.random() * 16, g: -6, life: 0.8 + Math.random() * 0.6, col: Math.random() < 0.5 ? "#7ad8e0" : "#c8f4f2", size: Math.random() < 0.3 ? 2 : 1, kind: "smoke" });
    if (angry && Math.random() < 0.3) Combat.addPart({ x: e.x + (Math.random() - 0.5) * 30, y: e.y + (Math.random() - 0.5) * 20, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, g: 0, life: 0.3, col: "#b4a0ff", size: 1, kind: "ember", glow: true });
  };
  E.NET.glowwisp = { ser: (q, o) => { o.va = Math.round((q.va || 0) * 100) / 100; o.sc = Math.round((q.sc || 1) * 100) / 100; }, app: (e, o) => { e.va = o.va; e.sc = o.sc; } };

  // ================================================================== live: the springs simmer and boil
  function springsLive(ctx, L, ox, oy, LW, LH, t) {
    const G = geo(L), boil = G.k;
    // bubbles rising in the springs and glints sliding on them (where the view is)
    const tm = L.r3 && L.r3.tm; if (!tm) return;
    const x0 = Math.floor(ox / T), y0 = Math.floor(oy / T), x1 = Math.ceil((ox + LW) / T), y1 = Math.ceil((oy + LH) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (!Level.T_.isWet(tm.at(tx, ty))) continue;
      const n = boil > 0.5 ? 3 : 1;
      for (let k = 0; k < n; k++) {
        const ph = (t * (0.6 + boil * 1.6) + H2(tx, ty, k) * 7) % 1, bx = tx * T + H2(tx, ty, k + 3) * T - ox, by = ty * T + H2(tx, ty, k + 5) * T - oy;
        if (ph < 0.7) continue;
        const r = (ph - 0.7) * (boil > 0.5 ? 10 : 6);
        ctx.fillStyle = "rgba(236,252,255,0.75)"; ctx.fillRect(Math.round(bx - r), Math.round(by), Math.max(1, Math.round(r * 2)), 1); ctx.fillRect(Math.round(bx), Math.round(by - r * 0.6), 1, 1);
      }
    }
  }
  // the steam: puffs from every vent and spring drifting up, thick and orange-lit when it erupts
  function steamAir(ctx, L, ox, oy, t, LW, LH) {
    const G = geo(L);
    if (G.k > 0.05) { ctx.fillStyle = `rgba(255,140,70,${0.08 * G.k})`; ctx.fillRect(0, 0, LW, LH); }
    for (const p of L.def.props) {
      if (p.k !== "fumarole" && p.k !== "geyser" && p.k !== "mudpot") continue;
      const X = p.x * T - ox, Y = p.y * T - oy; if (X < -120 || X > LW + 120 || Y < -200 || Y > LH + 100) continue;
      const n = p.k === "mudpot" ? 2 : 5 + Math.round(G.k * 6);
      for (let k = 0; k < n; k++) {
        const ph = (t * (0.18 + G.k * 0.4) + k / n + p.x * 0.31) % 1, rise = ph * (70 + G.k * 90), dx = Math.sin(ph * 5 + k + t * 0.6) * (6 + ph * 18), r = 4 + ph * 14;
        ctx.globalAlpha = (0.22 + G.k * 0.2) * Math.sin(Math.PI * ph);
        ctx.fillStyle = G.k > 0.5 ? "#f4e6dc" : "#e8f0f2";
        for (let j = 0; j < 3; j++) { const jx = Math.round(X + dx + (j - 1) * r * 0.5), jy = Math.round(Y - 8 - rise + Math.abs(j - 1) * 2); ctx.fillRect(jx - Math.round(r / 2), jy - 2, Math.round(r), 4); }
      }
    }
    ctx.globalAlpha = 1;
  }

  // ================================================================== props
  const PR = Level.PROPS, cache = new Map(), cached = (k, fn) => { let a = cache.get(k); if (!a) { a = fn(); cache.set(k, a); } return a; };
  // a geyser's cone: mounded geyserite, beaded, in pale layers with orange stains, its vent dark at the top
  function makeCone(v) {
    const W = 64, H = 30, P = R3.painter(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (x + 0.5 - W / 2) / (W / 2), dy = (y + 0.5 - (H - 4)) / (H - 6), q = dx * dx + dy * dy * (dy < 0 ? 1.1 : 6); if (q > 1 || dy > 0.6) continue;
      const layer = Math.floor((y + Math.sin(x * 0.3 + v) * 1.5) / 3), lit = -dx * 0.6 - dy * 0.5;
      let c = SINTER[lit > 0.3 ? 0 : lit > -0.1 ? 1 : 2];
      if (layer % 2) c = [c[0] * 0.92, c[1] * 0.9, c[2] * 0.86];
      if ((x + y * 3) % 5 === 0 && q > 0.3) c = [c[0] * 1.05, c[1] * 1.04, c[2] * 1.02];                 // the beading
      if (K.noise(x / 6 + v, y / 4) > 0.66) c = mixArr(c, MATS[1], 0.5);
      if (q > 0.9) c = SINTER[3];
      P.set(x, y, pk(c[0], c[1], c[2]));
    }
    // the vent
    for (let y = 8; y < 14; y++) for (let x = W / 2 - 6; x < W / 2 + 6; x++) { const q = ((x + 0.5 - W / 2) / 6) ** 2 + ((y - 11) / 3) ** 2; if (q < 1) P.set(x, y, q > 0.6 ? pk(90, 80, 72) : pk(20, 30, 40)); }
    return P.done(true);
  }
  const mixArr = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  PR.geyser = (p, L, o, x, y) => {
    const img = cached("cone" + ((x * 7) % 3 | 0), () => makeCone((x * 7) % 3)), seed = (x * 13 + y * 7) % 10;
    o.draw = (ctx, ox, oy, t, g) => {
      const G = geo(L), X = Math.round(x - img.width / 2 - ox), Y = Math.round(y - img.height + 6 - oy), vx = Math.round(x - ox), vy = Math.round(y - oy - 17);
      const sh = G.ph === 1 ? Math.round(Math.sin(t * 50 + seed) * 1) : 0;
      ctx.drawImage(img, X + sh, Y);
      // the water over the vent: welling and spilling when it rumbles
      if (G.ph === 1) for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + t * 3, r = 4 + G.u * 6; ctx.fillStyle = k % 2 ? "#e8fbff" : "#7ac8e8"; ctx.fillRect(Math.round(vx + Math.cos(a) * r), Math.round(vy + Math.sin(a) * r * 0.4), 2, 1); }
      // the column: water and steam thrown up into the dark, white at its heart, a crown of spray falling back
      if (G.ph === 2) {
        const up = Math.min(1, G.u / 0.12), down = G.u > 0.8 ? 1 - (G.u - 0.8) / 0.2 : 1, h = 170 * up * down * (0.9 + 0.1 * Math.sin(t * 9 + seed));
        for (let s = 0; s < h; s++) {
          const yy = vy - s, w = 4 + s * 0.06 + Math.sin(s * 0.3 - t * 30) * 1.4;
          for (let o2 = -Math.ceil(w) - 1; o2 <= Math.ceil(w) + 1; o2++) {
            const a = Math.abs(o2) / w;
            if (a > 1) { if (((o2 + s + ((t * 30) | 0)) & 1) === 0) { ctx.fillStyle = "rgba(220,240,250,0.5)"; ctx.fillRect(vx + o2, yy, 1, 1); } continue; }
            ctx.fillStyle = a < 0.35 ? "#ffffff" : a < 0.7 ? "#d8f2fb" : "#8cc8e4"; ctx.fillRect(vx + o2, yy, 1, 1);
          }
        }
        // the crown and the falling spray
        for (let k = 0; k < 30; k++) { const a = H2(k, 1, seed) * TAU, r = H2(k, 2, seed) * 40, fall = ((t * 1.4 + H2(k, 3, seed)) % 1); ctx.fillStyle = k % 3 ? "#e8f8ff" : "#9fd8f0"; ctx.fillRect(Math.round(vx + Math.cos(a) * r), Math.round(vy - h + fall * h * 0.9 + Math.sin(a) * 6), 1, 2); }
        // the splash ring at its foot
        for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU, r = 18 + ((t * 40 + k * 3) % 16); ctx.fillStyle = "#dff6ff"; ctx.fillRect(Math.round(vx + Math.cos(a) * r), Math.round(vy + 12 + Math.sin(a) * r * 0.45), 2, 1); }
        if (g) { Level.glowAt(g, vx, vy - h * 0.5, 90, "200,240,255", 0.4 * up * down); Level.glowAt(g, vx, vy, 60, "255,180,120", 0.3); }
        if (Math.random() < 0.4) Combat.addPart({ x: x + (Math.random() - 0.5) * 20, y: y - 20 - h * Math.random(), vx: (Math.random() - 0.5) * 60, vy: -20 - Math.random() * 40, g: 200, life: 0.8, col: "#cfeffc", size: 1, kind: "debris" });
      } else if (g) Level.glowAt(g, vx, vy, 36, "120,200,230", 0.22);
      // the ring where it will hit when it erupts (shown as it rumbles)
      if (G.ph === 1 && Math.sin(t * 20) > 0) { ctx.strokeStyle = "rgba(255,210,160,0.8)"; ctx.beginPath(); ctx.ellipse(vx + 0.5, Math.round(y - oy) + 0.5, 34, 24, 0, 0, TAU); ctx.stroke(); }
    };
    o.solids = [[x - 20, y - 10, x + 20, y + 2]];
  };
  // a steam vent: a ring of yellow sulphur crust round a hole, steam always pouring from it
  PR.fumarole = (p, L, o, x, y) => {
    o.ground = true;
    o.draw = (ctx, ox, oy, t, g) => {
      const X = Math.round(x - ox), Y = Math.round(y - oy), G = geo(L);
      for (let k = 0; k < 40; k++) { const a = k * 2.4, r = 4 + (k % 7); ctx.fillStyle = k % 3 ? "#e8d060" : "#c89a40"; ctx.fillRect(Math.round(X + Math.cos(a) * r), Math.round(Y + Math.sin(a) * r * 0.5), 1, 1); }
      ctx.fillStyle = "#1a1416"; ctx.fillRect(X - 3, Y - 1, 7, 3); ctx.fillStyle = "#3a2c28"; ctx.fillRect(X - 2, Y - 2, 5, 1);
      if (G.ph === 2) { for (let s = 0; s < 40; s++) { const w = 1 + s * 0.12; ctx.globalAlpha = 0.6 * (1 - s / 40); ctx.fillStyle = "#f4f4f0"; ctx.fillRect(Math.round(X - w + Math.sin(s * 0.4 - t * 20)), Y - s, Math.ceil(w * 2), 1); } ctx.globalAlpha = 1; }
      if (g) Level.glowAt(g, X, Y, 24, G.ph === 2 ? "255,170,90" : "230,210,120", 0.25);
    };
  };
  // a mud pot: grey mud plopping, rings spreading from each bubble
  PR.mudpot = (p, L, o, x, y) => {
    o.ground = true;
    o.draw = (ctx, ox, oy, t) => {
      const X = Math.round(x - ox), Y = Math.round(y - oy), G = geo(L), rr = 16;
      for (let yy = -rr; yy <= rr; yy++) for (let xx = -rr * 1.5; xx <= rr * 1.5; xx++) { const q = (xx / (rr * 1.5)) ** 2 + (yy / rr) ** 2; if (q > 1) continue; ctx.fillStyle = q > 0.8 ? "#6a5a50" : (Math.sin(xx * 0.4 + yy * 0.2 + t) > 0.6 ? "#9a8c82" : "#827468"); ctx.fillRect(X + xx, Y + Math.round(yy * 0.5), 1, 1); }
      for (let k = 0; k < (G.k > 0.5 ? 4 : 2); k++) { const ph = (t * (0.7 + G.k) + k * 0.37 + x * 0.1) % 1, bx = X + Math.round(Math.sin(k * 2.7 + Math.floor(t * 0.7 + k * 0.37)) * 12), by = Y + Math.round(Math.cos(k * 1.9) * 3); if (ph < 0.5) { const r = ph * 8; ctx.fillStyle = "#b0a296"; ctx.fillRect(bx - Math.round(r), by - Math.round(r * 0.5), Math.round(r * 2) + 1, Math.round(r) + 1); } else { const r = (ph - 0.5) * 20; for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU; ctx.fillStyle = "#5e5048"; ctx.fillRect(Math.round(bx + Math.cos(a) * r), Math.round(by + Math.sin(a) * r * 0.5), 1, 1); } } }
    };
  };
  // a terrace of sinter: stepped pools of pale stone, rimmed, a little water in each
  PR.terrace = (p, L, o, x, y) => {
    const img = cached("terrace", () => {
      const W = 72, H = 34, P = R3.painter(W, H);
      for (let k = 0; k < 3; k++) for (let yy = 0; yy < 10; yy++) for (let xx = 0; xx < W - k * 12; xx++) {
        const X0 = xx + k * 6, Y0 = H - 10 - k * 9 + yy, rim = yy < 2, lip = yy > 7; if (Y0 < 0) continue;
        const wave = Math.sin(xx * 0.4 + k) * 1.5; if (yy < wave) continue;
        P.set(X0, Y0, rim ? pk(236, 230, 214) : lip ? pk(176, 160, 140) : (yy < 5 ? pk(140, 210, 220) : pk(208, 196, 172)));
      }
      return P.done(true);
    });
    o.draw = (ctx, ox, oy) => ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height + 4 - oy));
    o.solids = [[x - 30, y - 10, x + 30, y + 2]];
  };
})();
