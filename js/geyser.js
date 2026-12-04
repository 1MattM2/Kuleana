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
    if (o < 34) {
      const f = K.fbm(x / 22 + 3, y / 22 + 7, 3) * 14 + K.noise(x / 6, y / 6) * 5;
      const reach = o - f;
      if (reach < 3) c = MATS[0]; else if (reach < 8) c = MATS[1]; else if (reach < 13) c = MATS[2]; else if (reach < 20 && B(x, y) + 0.5 < (20 - reach) / 8) c = MATS[3];
      if (reach < 20 && edge < 1.2) c = [c[0] * 0.7, c[1] * 0.7, c[2] * 0.7];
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
  // the ground: the dark obsidian of the deep (as in the Starwater Caves above), broken into glassy plates with
  // fine cracks, conchoidal ripples catching the light, glints; sinter crust only in patches and in a pale rim
  // at the springs' edges; the mats of heat-loving life still run out from the water over the dark
  function groundAt(R, x, y) {
    const cs = 30, gx = Math.floor(x / cs), gy = Math.floor(y / cs); let d1 = 1e9, d2 = 1e9, id = 0, sx = 0, sy = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = (gx + i + H2(gx + i, gy + j, 13)) * cs, cy = (gy + j + H2(gx + i, gy + j, 14)) * cs, d = Math.hypot(x - cx, y - cy); if (d < d1) { d2 = d1; d1 = d; id = H2(gx + i, gy + j, 15); sx = cx; sy = cy; } else if (d < d2) d2 = d; }
    const edge = d2 - d1, o = R.gOut(x, y);
    // sinter: a rim at the water and patches across the ground (their edges broken up)
    const patch = K.fbm(x / 110 + 5, y / 110 + 2, 3) + (B(x, y)) * 0.05;
    if (o < 6 || patch > 0.66) return crustAt(R, x, y);
    let c = id < 0.33 ? [30, 28, 42] : id < 0.7 ? [38, 35, 52] : [26, 24, 36];
    const rip = Math.sin(d1 * 0.85 + id * 9);
    if (rip > 0.78) c = [c[0] + 12, c[1] + 12, c[2] + 18];
    if (K.noise(x / 2.3, y / 2.3) > 0.72) c = [c[0] - 4, c[1] - 4, c[2] - 5];
    if (edge < 0.9) c = [7, 6, 11];
    else if (edge < 2 && (x - sx) + (y - sy) < 0) c = [66, 64, 88];                        // the lit lip of a plate
    if (H2(x, y, 33) > 0.993) c = [120, 134, 176];                                          // a glint of glass
    // the patches' edges: sinter grit scattered onto the obsidian
    if (patch > 0.6 && B(x, y) + 0.5 < (patch - 0.6) * 14) { const k = crustAt(R, x, y); return k; }
    // the mats round the springs, over the dark
    if (o < 34) {
      const f = K.fbm(x / 22 + 3, y / 22 + 7, 3) * 14 + K.noise(x / 6, y / 6) * 5, reach = o - f;
      const M = reach < 3 ? MATS[1] : reach < 8 ? MATS[2] : reach < 13 ? MATS[3] : reach < 20 && B(x, y) + 0.5 < (20 - reach) / 8 ? MATS[4] : null;
      if (M) { c = M; if (edge < 1.2) c = [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6]; }
    }
    return pk(c[0], c[1], c[2]);
  }
  function light(c, L1, x, y) { const l = Math.min(1.08, 0.5 + L1 * 0.6) + B(x, y) * 0.04; return shade(c, l); }
  R3.KIND = R3.KIND || {};
  R3.KIND.geyser = {
    prepare(R, def, at, W, H) { fields(R, at, W, H); },
    floor(R, t, x, y, at) { return Level.T_.isWet(t) ? springAt(R, x, y) : groundAt(R, x, y); },
    overlay(R, c, t, x, y, at) { const [L1] = R.lightAt ? R.lightAt(x, y) : [1]; return light(Level.T_.isWet(t) ? springAt(R, x, y) : groundAt(R, x, y), L1, x, y); },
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
  // WHY IT CHANGES. Kanapī-Nui, the brood's mother, moves under the basin. Where she passes, the ground heaves
  // in a line of lifting plates and glowing cracks, the pressure under that field builds (a rumble you feel:
  // the springs boil, the vents sputter, steam thickens, the light turns hot) and it ERUPTS: geysers throw up
  // their columns, the vents jet, her brood answers her and burns red, frenzied, and more of it pours from the
  // vents. When she has moved on, the field settles slowly (steam lingering, the brood cooling back to blue).
  // WHERE. Not on a timer: in sections. Each arena's waves are each fought in one state (def: arena.breath, 0
  // calm, 1 erupting); the next wave holds back until the ground has caught up. Zones of the basin
  // (def.breathZones) erupt once when you walk in (a zone with dur 0 only shows her passing). In her own den
  // the basin erupts when she burns.
  const RUMBLE = 5.5, SUBSIDE = 5;
  function geo(L) { return L.geo || { ph: 0, k: 0, u: 0, fog: 0 }; }
  R3.geo = geo;
  const say = (L, t, title, sub) => { L.banner = { title, sub, t0: t }; };
  // start her passing: a heave travelling across the section through (cx, cy), then the rumble
  function heave(G, t, cx, cy, P) {
    const a = Math.atan2(cy - P.y, cx - P.x) + (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 2 + (Math.random() - 0.5) * 0.6), R = 300;
    G.hv = { x0: cx - Math.cos(a) * R, y0: cy - Math.sin(a) * R * 0.7, x1: cx + Math.cos(a) * R, y1: cy + Math.sin(a) * R * 0.7, t0: t, dur: RUMBLE + 1.5 };
  }
  function rumble(G, t, cx, cy, P, api, then) { if (G.ph === 1) return; G.ph = 1; G.t0 = t; G.then = then; heave(G, t, cx, cy, P); api && api.sfx && api.sfx("stoneGrind"); }
  function subside(G, t, api) { if (G.ph === 0 || G.ph === 3) return; G.ph = 3; G.t0 = t; G.hv = null; api && api.sfx && api.sfx("steam"); }
  E.levelTicks = E.levelTicks || [];
  E.levelTicks.push(function (dt, t, L, api, P) {
    if (!L.def.geyser) return;
    const G = L.geo || (L.geo = { ph: 0, k: 0, u: 0, fog: 0, t0: 0, spawnT: 0, hitT: {}, spawned: [], zones: {} });
    // ---- what the sections ask of the ground
    const A = L.arenas.find((a) => a.state === "active");
    if (A && A.breath) {
      if (!A.hold) A.hold = (a, L2, t2) => { const nx = a.wave + 1; if (nx >= a.waves.length) return false; const want = a.breath[nx] || 0, g = L2.geo; if (!g) return false; if (want && g.ph !== 2) { if (g.ph !== 1) rumble(g, t2, (a.rect[0] + a.rect[2] + 1) * 16, (a.rect[1] + a.rect[3] + 1) * 16, P, api, 2); return true; } if (!want && (g.ph === 2 || g.ph === 1)) { subside(g, t2, api); return true; } if (!want && g.ph === 3) return true; return false; };
    } else if (!A && (G.ph === 2 || G.ph === 1) && G.src === "arena") subside(G, t, api);
    if (A && A.breath) G.src = "arena";
    // her own den: the basin erupts when she burns
    const boss = A && A.final && L.enemies.find((q) => q.type === "kanapinui" && !q.dead);
    if (boss && boss.phase >= 2 && G.ph === 0) { rumble(G, t, boss.x, boss.y, P, api, 2); G.src = "boss"; }
    // the zones of the basin
    if (!A) for (const [i, z] of (L.def.breathZones || []).entries()) {
      if (G.zones[i]) continue; const [x0, y0, x1, y1] = z.rect;
      if (P.x > x0 * T && P.x < (x1 + 1) * T && P.y > y0 * T && P.y < (y1 + 1) * T) {
        G.zones[i] = 1; G.src = "zone"; G.zoneEnd = z.dur ? t + RUMBLE + z.dur : 0;
        rumble(G, t, (x0 + x1 + 1) * 16, (y0 + y1 + 1) * 16, P, api, z.dur ? 2 : 3);
        if (z.title) say(L, t, z.title, z.sub);
      }
    }
    if (G.src === "zone" && G.ph === 2 && G.zoneEnd && t > G.zoneEnd) subside(G, t, api);
    // ---- the ground's own clock
    const age = t - (G.t0 || 0);
    if (G.ph === 1 && age > RUMBLE) {
      if (G.then === 2) { G.ph = 2; G.t0 = t; if (!G.told) { G.told = 1; say(L, t, "THE DEEP ERUPTS", "Her brood burns where she passes"); } api && api.sfx && api.sfx("broodRoar"); api && api.sfx && api.sfx("geyser"); Combat.shake = Math.min(1, Combat.shake + 0.6); }
      else { G.ph = 3; G.t0 = t; }
    }
    if (G.ph === 3 && age > SUBSIDE) { G.ph = 0; G.t0 = t; }
    G.u = G.ph === 1 ? Math.min(1, age / RUMBLE) : G.ph === 3 ? Math.min(1, age / SUBSIDE) : 0;
    const want = G.ph === 2 ? 1 : G.ph === 1 ? 0.15 + 0.35 * G.u : G.ph === 3 ? 0.5 * (1 - G.u) : 0;
    G.k += (want - G.k) * Math.min(1, dt * (G.ph === 2 ? 2.5 : 1.2));
    // the steam: thickens through the rumble, fills the field in the eruption, lingers long after
    const fogWant = G.ph === 2 ? 1 : G.ph === 1 ? G.u * 0.6 : G.ph === 3 ? 0.7 * (1 - G.u) : 0;
    G.fog += (fogWant - G.fog) * Math.min(1, dt * (fogWant > G.fog ? 0.8 : 0.25));
    // the shaking: building through the rumble, strongest as she passes nearest, a steady tremor while it erupts
    if (G.ph === 1) { const hp = heavePos(G, t), near = hp ? Math.max(0, 1 - Math.hypot(hp[0] - P.x, hp[1] - P.y) / 260) : 0; Combat.shake = Math.max(Combat.shake, 0.08 + G.u * 0.22 + near * 0.3); if (Math.random() < dt * 1.2) api && api.sfx && api.sfx(Math.random() < 0.5 ? "stoneGrind" : "stoneHop"); }
    else if (G.ph === 2) { Combat.shake = Math.max(Combat.shake, 0.1); if (Math.random() < dt * 0.4) api && api.sfx && api.sfx("geyser"); }
    // dust shaken down and pebbles hopping as she passes
    if (G.ph === 1) { const hp = heavePos(G, t); if (hp && Math.random() < dt * 14) { const a = Math.random() * TAU, r = Math.random() * 26; VFX.billow(hp[0] + Math.cos(a) * r, hp[1] + Math.sin(a) * r * 0.6, 1, "ash", { r: 4, sp: 26, rise: 10, size: 3, grow: 5, life: 0.9, a: 0.6 }); Combat.addPart({ x: hp[0] + Math.cos(a) * r, y: hp[1] + Math.sin(a) * r * 0.6, vx: (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 70, g: 320, life: 0.7, col: Math.random() < 0.5 ? "#2a2634" : "#8a7a6a", size: 1, kind: "debris" }); } }
    L.netState = Object.assign(L.netState || {}, { gp: G.ph, gk: Math.round(G.k * 100) / 100, gu: Math.round(G.u * 100) / 100, gf: Math.round(G.fog * 100) / 100, hv: G.hv ? [G.hv.x0 | 0, G.hv.y0 | 0, G.hv.x1 | 0, G.hv.y1 | 0, Math.round((t - G.hv.t0) * 100) / 100, G.hv.dur] : 0 });
    // the brood takes fire one by one as it erupts, and cools one by one after
    for (const q of L.enemies) if (BROOD[q.type] && !q.dead) burnTick(q, dt, t, G);
    // erupting: the geysers and vents scald in their jets; more of the brood and the wisps come out of the
    // vents near you (fewer while an arena's own wave is out)
    if (G.ph === 2) {
      for (const p of L.def.props) {
        if (p.k !== "geyser" && p.k !== "fumarole") continue;
        const jet = jetOf(p, t, G); if (jet < 0.5) continue;
        const gx = p.x * T, gy = p.y * T, R = p.k === "geyser" ? 34 : 16, dmg = p.k === "geyser" ? 2 : 1;
        for (const q of E.alive || []) { const key = (q.isRemote ? "r" + q.slot : "l") + p.x + "," + p.y; if (t - (G.hitT[key] ?? -9) < 0.9) continue; if (Math.hypot(q.x - gx, (q.y - gy) / 0.7) < R && q._api.hurt(dmg, gx, gy, "geyser")) G.hitT[key] = t; }
      }
      G.spawnT -= dt; G.spawned = G.spawned.filter((q) => !q.dead);
      const cap = A ? 2 : 4 + (E.alive || []).length;
      if (G.spawnT <= 0 && G.spawned.length < cap) {
        G.spawnT = A ? 4.5 : 3;
        const vents = L.def.props.filter((p) => (p.k === "fumarole" || p.k === "geyser") && Math.hypot(p.x * T - P.x, p.y * T - P.y) < 320 && Math.hypot(p.x * T - P.x, p.y * T - P.y) > 60);
        const v = vents[(Math.random() * vents.length) | 0];
        if (v) { const kind = Math.random() < 0.5 ? "glowwisp" : "mite", n = kind === "mite" ? 2 : 1; for (let k = 0; k < n; k++) { const q = E.spawn(kind, v.x * T + (Math.random() - 0.5) * 30, v.y * T + 14 + Math.random() * 10, 0, L); if (q) { q.alerted = true; q.enter = "burst"; q.introT = 0.5; L.enemies.push(q); G.spawned.push(q); } } }
      }
    }
  });
  // where the heave is now (her head under the ground), or null
  function heavePos(G, t) { const h = G.hv; if (!h) return null; const u = (t - h.t0) / h.dur; if (u < 0 || u > 1) return null; const e2 = u * u * (3 - 2 * u); return [h.x0 + (h.x1 - h.x0) * e2, h.y0 + (h.y1 - h.y0) * e2, u]; }
  R3.heavePos = heavePos;
  // each geyser and vent erupts in bursts while the basin does (staggered, so there is always a way through)
  function jetOf(p, t, G) {
    if (G.ph !== 2) return 0;
    const per = p.k === "geyser" ? 7 : 4.2, on = p.k === "geyser" ? 4 : 2.6, ph = ((t - (G.t0 || 0)) + (p.x * 0.73 + p.y * 0.41) % per) % per;
    return ph < on ? Math.min(1, ph / 0.25, (on - ph) / 0.4) : 0;
  }
  R3.jetOf = jetOf;
  // the guest reads the host's mood
  E.levelApply = E.levelApply || [];
  E.levelApply.push((L, S) => { if (!L.def.geyser || !S) return; const G = L.geo || (L.geo = { ph: 0, k: 0, u: 0, fog: 0 }); if (S.gp !== undefined) { if (S.gp !== G.ph) G.t0 = Combat.clock; G.ph = S.gp; G.k = S.gk; G.u = S.gu; G.fog = S.gf || 0; G.hv = S.hv ? { x0: S.hv[0], y0: S.hv[1], x1: S.hv[2], y1: S.hv[3], t0: Combat.clock - S.hv[4], dur: S.hv[5] } : null; } });

  // ---- the brood burns red in the eruption, and is frenzied (faster in everything). Each one catches when
  // its own moment comes: a flash and a burst of embers and hot steam off it; and cools after with a hiss
  const BROOD = { mite: 1, nest: 1, broodhive: 1, kanapi: 1, glowwisp: 1 };
  function burnTick(q, dt, t, G) {
    const delay = ((q.id || 0) * 0.618) % 1 * 1.6, want = G.ph === 2 && t - G.t0 > delay ? 1 : G.ph === 3 && t - G.t0 > delay * 1.5 ? 0 : G.ph === 0 ? 0 : q._burn > 0.5 ? 1 : 0;
    const was = (q._burn || 0) > 0.5; q._burn = want;
    if (!was && want > 0.5) { VFX.billow(q.x, q.y - 8, 5, "hotsteam", { r: 6, sp: 40, rise: 30, size: 3, grow: 6, life: 0.8 }); for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; Combat.addPart({ x: q.x, y: q.y - 6, vx: Math.cos(a) * 70, vy: Math.sin(a) * 40 - 30, drag: 3, g: -20, life: 0.6, col: k % 2 ? "#ff8a3c" : "#ffd07a", size: 1, kind: "ember", glow: true }); } q._flashT = t; }
    if (was && want < 0.5) VFX.billow(q.x, q.y - 8, 4, "steam", { r: 6, sp: 30, rise: 26, size: 3, grow: 7, life: 1.1, a: 0.7 });
  }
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
  const burning = (e) => { const L = Level.cur; return !!(L && L.def.geyser && e && e._burn > 0.5); };
  for (const type of ["mite", "nest", "broodhive", "kanapi"]) {
    const d0 = E.DRAW[type], a0 = E.AI[type];
    if (d0) E.DRAW[type] = function (e, ctx, ox, oy, t, g, ...rest) {
      // the flash as it catches
      if (e._flashT && t - e._flashT < 0.35 && g) L0.glow(g, e.x - ox, e.y - oy - 6, 30, "255,140,60", 0.7 * (1 - (t - e._flashT) / 0.35));
      if (burning(e)) { if (!e._red) { e._red = 1; e._fbok = 0; if (e.S) e.S.p = null; } let r; withRed(() => { r = d0.call(this, e, ctx, ox, oy, t, g, ...rest); }); return r; }
      if (e._red) { e._red = 0; if (e.S) e.S.p = null; } return d0.call(this, e, ctx, ox, oy, t, g, ...rest);
    };
    if (a0) E.AI[type] = function (e, dt, ...rest) { return a0.call(this, e, burning(e) ? dt * 1.4 : dt, ...rest); };
  }

  // ================================================================== the spirit-wisp of the glowing water
  E.STATS.glowwisp = { hp: 46, r: 7, mat: "flesh", fly: true, colors: [PAL.css(PAL.R.bio_teal[6]), PAL.css(PAL.R.bio_blue[5]), PAL.css(PAL.R.bio_teal[7])] };
  E.SETUP.glowwisp = (e) => { e.S = L0.Surface(190, 190); e.y -= 14; e.hy = e.y; e.va = Math.random() * TAU; e.sc = 1; };
  E.AI.glowwisp = function (e, dt, t, P, L, api, d, live) { const b = burning(e); e.sc += ((b ? 1.6 + Math.sin(t * 11 + e.seed) * 0.08 : 1) - (e.sc || 1)) * Math.min(1, dt * 3); return E.AI.wisp.call(this, e, b ? dt * 1.3 : dt, t, P, L, api, d, live); };
  const GLOW_FIRE = [[6, 20, 40], [30, 110, 150], [70, 200, 210], [160, 240, 236], [236, 255, 252]].map((c) => pk(c[0], c[1], c[2]));
  const GLOW_SUN = [[10, 30, 60], [24, 70, 120], [40, 120, 180], [80, 180, 220], [150, 226, 244], [210, 246, 255], [246, 255, 255]].map((c) => pk(c[0], c[1], c[2]));
  const GLOW_FIRE_R = [[6, 20, 40], [30, 110, 150], [70, 200, 210], [160, 240, 236], [236, 255, 252]];
  E.DRAW.glowwisp = function (e, ctx, ox, oy, t, g, introY, fl) {
    const sp = PAL.packed.fire, ss = PAL.packed.sun, rf = PAL.R.fire, gl = Level.glowAt, angry = burning(e);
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
    // bubbles rising in the springs; rolling boil and white foam as the pressure builds
    const tm = L.r3 && L.r3.tm; if (!tm) return;
    const x0 = Math.floor(ox / T), y0 = Math.floor(oy / T), x1 = Math.ceil((ox + LW) / T), y1 = Math.ceil((oy + LH) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (!Level.T_.isWet(tm.at(tx, ty))) continue;
      const n = 1 + Math.round(boil * 4);
      for (let k = 0; k < n; k++) {
        const ph = (t * (0.6 + boil * 2.2) + H2(tx, ty, k) * 7) % 1, bx = tx * T + H2(tx, ty, k + 3) * T - ox, by = ty * T + H2(tx, ty, k + 5) * T - oy;
        if (ph < 0.65) continue;
        const r = (ph - 0.65) * (4 + boil * 12);
        ctx.fillStyle = boil > 0.6 && k % 2 ? "rgba(255,250,240,0.85)" : "rgba(236,252,255,0.75)"; ctx.fillRect(Math.round(bx - r), Math.round(by), Math.max(1, Math.round(r * 2)), 1); ctx.fillRect(Math.round(bx), Math.round(by - r * 0.6), 1, 1);
        if (boil > 0.5 && ph > 0.92) { ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fillRect(Math.round(bx - 2), Math.round(by - 3), 1, 1); ctx.fillRect(Math.round(bx + 2), Math.round(by - 2), 1, 1); }
      }
    }
    // her passing: the ground lifting in plates over her as she goes, the cracks behind her glowing and closing
    const hp = heavePos(G, t), h = G.hv;
    if (h && hp) {
      const dx = h.x1 - h.x0, dy = h.y1 - h.y0, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux, back = Math.min(1, hp[2]) * l;
      // the scar behind her: a seam of cracks, hot at first, dark as it cools
      for (let s2 = Math.max(0, back - 220); s2 < back - 10; s2 += 2) {
        const age = (back - s2) / 220, w = Math.sin(s2 * 0.13) * 3 + Math.sin(s2 * 0.05) * 5, X = h.x0 + ux * s2 + nx * w - ox, Y = h.y0 + uy * s2 + ny * w - oy;
        if (X < -10 || Y < -10 || X > LW + 10 || Y > LH + 10) continue;
        ctx.fillStyle = "#0c0a10"; ctx.fillRect(Math.round(X), Math.round(Y), 2, 1);
        if (age < 0.6) { ctx.fillStyle = age < 0.25 ? "#ffd27a" : age < 0.45 ? "#ff7a2c" : "#a02a10"; ctx.fillRect(Math.round(X), Math.round(Y), 1, 1); }
        if ((s2 | 0) % 14 === 0) { const ba = (H2(s2 | 0, 1, 3) - 0.5) * 2.4; for (let j = 1; j < 6; j++) { ctx.fillStyle = "#0c0a10"; ctx.fillRect(Math.round(X + Math.cos(ba + Math.atan2(ny, nx)) * j * 1.5), Math.round(Y + Math.sin(ba + Math.atan2(ny, nx)) * j), 1, 1); } }
      }
      // the mound over her: plates of obsidian tilted up, their lit edges, dark gaps between, a hot glow under
      const X = hp[0] - ox, Y = hp[1] - oy;
      if (X > -60 && Y > -60 && X < LW + 60 && Y < LH + 60) {
        ctx.fillStyle = "rgba(255,110,40,0.35)"; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), 22, 11, 0, 0, TAU); ctx.fill();
        for (let k = 0; k < 8; k++) {
          // a slab of the crust tilted up over her: its lit top face (skewed by its tilt), its dark broken side
          const a = (k / 8) * TAU + 0.4 + H2(k, 1, 5) * 0.4, r = 7 + (k % 3) * 4, lift = 2 + Math.abs(Math.sin(t * 8 + k * 1.7)) * 4 * (1 - r / 20), px = Math.round(X + Math.cos(a) * r), py = Math.round(Y + Math.sin(a) * r * 0.55 - lift);
          const w = 5 + (k % 3) * 2, hh = 3 + (k % 2), skew = Math.cos(a) > 0 ? 1 : -1;
          for (let rr = 0; rr < hh; rr++) { const x0 = px - (w >> 1) + Math.round(rr * 0.6 * skew); ctx.fillStyle = "#0a080e"; ctx.fillRect(x0 - 1, py + rr, w + 2, 1); ctx.fillStyle = rr === 0 ? "#56546e" : rr === 1 ? "#33313f" : "#262432"; ctx.fillRect(x0, py + rr, w - (rr === 0 ? 1 : 0), 1); }
          const xs = px - (w >> 1) + Math.round(hh * 0.6 * skew); ctx.fillStyle = "#121018"; ctx.fillRect(xs, py + hh, w, Math.max(1, Math.round(lift))); ctx.fillStyle = "#0a080e"; ctx.fillRect(xs - 1, py + hh + Math.max(1, Math.round(lift)), w + 2, 1);
        }
      }
    }
  }
  // the air: steam from every vent and spring; when the field is up it fills with rolling banks of steam lit
  // orange from below, ash and sparks rising; the light warms with the pressure
  const BANKS = []; for (let k = 0; k < 14; k++) BANKS.push({ x: Math.random(), y: Math.random(), r: 14 + Math.random() * 16, sp: 6 + Math.random() * 10, v: k % 4 });
  function steamAir(ctx, L, ox, oy, t, LW, LH) {
    const G = geo(L), fog = G.fog || 0;
    if (G.k > 0.05) { ctx.fillStyle = `rgba(255,120,50,${0.1 * G.k})`; ctx.fillRect(0, 0, LW, LH); }
    for (const p of L.def.props) {
      if (p.k !== "fumarole" && p.k !== "geyser" && p.k !== "mudpot") continue;
      const X = p.x * T - ox, Y = p.y * T - oy; if (X < -120 || X > LW + 120 || Y < -200 || Y > LH + 100) continue;
      const n = p.k === "mudpot" ? 2 : 3 + Math.round(G.k * 4);
      for (let k = 0; k < n; k++) {
        const ph = (t * (0.16 + G.k * 0.3) + k / n + p.x * 0.31) % 1, rise = ph * (60 + G.k * 80), dx = Math.sin(ph * 5 + k + t * 0.6) * (6 + ph * 18);
        VFX.puff(ctx, X + dx, Y - 10 - rise, 3 + ph * 9, G.k > 0.5 ? "hotsteam" : "steam", (0.25 + G.k * 0.2) * Math.sin(Math.PI * ph), k);
      }
    }
    // banks of steam drifting across the whole view (in screen space, parallax with the camera)
    if (fog > 0.03) for (const b of BANKS) {
      const span = LW + 120, x = (((b.x * span + t * b.sp - ox * 0.35) % span) + span) % span - 60, y = (((b.y * (LH + 80) - oy * 0.35 + Math.sin(t * 0.2 + b.v) * 10) % (LH + 80)) + LH + 80) % (LH + 80) - 40;
      for (let j = 0; j < 3; j++) VFX.puff(ctx, x + (j - 1) * b.r * 0.9, y + (j === 1 ? -b.r * 0.3 : 0), b.r * (j === 1 ? 1.1 : 0.8), G.k > 0.4 ? "hotsteam" : "steam", 0.22 * fog, b.v + j);
    }
    if (G.ph === 2 && Math.random() < 0.5) Combat.addPart({ x: ox + Math.random() * LW, y: oy + LH * (0.4 + Math.random() * 0.6), vx: (Math.random() - 0.5) * 10, vy: -20 - Math.random() * 30, g: -4, life: 2 + Math.random() * 2, col: Math.random() < 0.3 ? "#ffb060" : "#6a6068", size: 1, kind: Math.random() < 0.3 ? "ember" : "debris", glow: Math.random() < 0.3 });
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
      const jet = jetOf(p, t, G);
      if (jet > 0) {
        const up = jet, down = 1, h = 170 * jet * (0.9 + 0.1 * Math.sin(t * 9 + seed));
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
      const soon = (G.ph === 1 && G.u > 0.6) || (G.ph === 2 && jet === 0 && jetOf(p, t + 0.9, G) > 0);
      if (soon) { const yy = Math.round(y - oy); ctx.fillStyle = "rgba(255,120,50,0.16)"; ctx.beginPath(); ctx.ellipse(vx, yy, 34, 24, 0, 0, TAU); ctx.fill(); for (let k = 0; k < 18; k++) { const ph = (t * 2.5 + k * 0.23) % 1, a = k * 2.399 + seed, rr = 30 * ((k * 0.37) % 1); ctx.fillStyle = ph < 0.6 ? "#fff2e0" : "#ffb070"; ctx.fillRect(Math.round(vx + Math.cos(a) * rr), Math.round(yy + Math.sin(a) * rr * 0.7 - ph * 5), ph > 0.7 ? 2 : 1, 1); } }
    };
    o.solids = [[x - 20, y - 10, x + 20, y + 2]];
  };
  // a spouter: a small cone of beaded sinter stained with sulphur, its vent glowing in its throat. Calm, it
  // breathes steam. As the ground rumbles it sputters (gouts of water, puffs). In the eruption it jets in bursts:
  // a white-hot core, a sheath of churning steam rolling off it in shaded billows, scalding water thrown out
  // and falling back in drops, a splash ring at its foot
  function makeSpouter(v) {
    const W = 30, H = 16, P = R3.painter(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (x + 0.5 - W / 2) / (W / 2), dy = (y + 0.5 - (H - 3)) / (H - 4), q = dx * dx + dy * dy * (dy < 0 ? 1 : 5); if (q > 1 || dy > 0.7) continue;
      const lit = -dx * 0.6 - dy * 0.5, layer = Math.floor((y + Math.sin(x * 0.5 + v) * 1.2) / 2);
      let c = SINTER[lit > 0.35 ? 0 : lit > -0.05 ? 1 : lit > -0.45 ? 2 : 3];
      if (layer % 2) c = [c[0] * 0.9, c[1] * 0.88, c[2] * 0.84];
      if ((x * 3 + y * 5) % 7 === 0 && q > 0.25) c = [c[0] * 1.06, c[1] * 1.05, c[2] * 1.02];
      if (q < 0.45 && dy < -0.2) c = mixArr(c, [214, 180, 70], 0.55);                            // sulphur round the vent
      else if (K.noise(x / 4 + v, y / 3) > 0.62) c = mixArr(c, MATS[2], 0.45);
      if (q > 0.88) c = SINTER[4];
      P.set(x, y, pk(c[0], c[1], c[2]));
    }
    for (let y = 2; y < 7; y++) for (let x = W / 2 - 4; x < W / 2 + 4; x++) { const q = ((x + 0.5 - W / 2) / 4) ** 2 + ((y - 4) / 2) ** 2; if (q < 1) P.set(x, y, q > 0.55 ? pk(80, 64, 50) : pk(24, 14, 14)); }
    return P.done(true);
  }
  PR.fumarole = (p, L, o, x, y) => {
    const img = cached("spout" + ((x * 5) % 3 | 0), () => makeSpouter((x * 5) % 3)), seed = (x * 7 + y * 3) % 13;
    const WAT = ["#20324a", "#3a6a8e", "#7ab4d4", "#bfe6f4", "#e8f8ff", "#ffffff"];
    o.draw = (ctx, ox, oy, t, g) => {
      const G = geo(L), X = Math.round(x - ox), Y = Math.round(y - oy), vx = X, vy = Y - 11, jet = jetOf(p, t, G);
      ctx.drawImage(img, X - img.width / 2 + (G.ph === 1 ? Math.round(Math.sin(t * 60 + seed) * G.u) : 0), Y - img.height + 3);
      // the glow in its throat (hotter as the ground builds)
      ctx.fillStyle = G.k > 0.4 ? "#ff9a3c" : "#c86a2a"; ctx.fillRect(vx - 1, vy - 1, 3, 1);
      if (G.ph === 1 || (G.ph === 2 && jet === 0)) {
        // sputtering: a gout now and then, a puff
        const ph = (t * (1.2 + G.k * 2) + seed * 0.1) % 1;
        if (ph < 0.3) { const hh = Math.sin(ph / 0.3 * Math.PI) * (6 + G.k * 10); for (let j = 0; j < hh; j++) { ctx.fillStyle = WAT[j > hh - 2 ? 5 : 3]; ctx.fillRect(vx - (j < 3 ? 1 : 0), vy - j, j < 3 ? 2 : 1, 1); } }
        if (Math.random() < 0.06 + G.k * 0.1) VFX.billow(x, y - 12, 1, "steam", { r: 2, sp: 14, rise: 26, size: 2, grow: 6, life: 0.9, a: 0.7 });
      }
      if (jet > 0) {
        const hh = (42 + Math.sin(t * 11 + seed) * 4) * jet;
        // the sheath of steam, rolling off as it climbs
        for (let k = 0; k < 6; k++) { const ph = (t * 1.8 + k / 6) % 1, sy = vy - ph * hh * 1.2, sxw = Math.sin(ph * 6 + k + t) * (2 + ph * 7) + ph * 6; VFX.puff(ctx, vx + sxw, sy, 2 + ph * 7, "hotsteam", 0.75 * (1 - ph) * jet, k); }
        // the core: white-hot at its heart, churning at its edges
        for (let j = 0; j < hh; j++) { const f = j / hh, w = 1 + f * 2.2 + Math.sin(j * 0.6 - t * 30) * 0.8; ctx.fillStyle = WAT[3]; ctx.fillRect(Math.round(vx - w), vy - j, Math.round(w * 2) + 1, 1); ctx.fillStyle = f < 0.6 ? WAT[5] : WAT[4]; ctx.fillRect(Math.round(vx - w * 0.4), vy - j, Math.max(1, Math.round(w * 0.8)), 1); }
        // water thrown out and falling back
        for (let k = 0; k < 10; k++) { const ph = (t * 1.4 + H2(k, 1, seed)) % 1, a = (H2(k, 2, seed) - 0.5) * 2.6, hgt = hh * 0.9 * (4 * ph * (1 - ph)); VFX.drop(ctx, vx + Math.sin(a) * 26 * ph, vy - hgt + ph * 8, Math.sin(a) * 40, (ph - 0.5) * 200, WAT); }
        // the splash ring at its foot
        for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU, rr = 8 + ((t * 30 + k * 3) % 8); ctx.fillStyle = k % 3 ? "#dff6ff" : "#9fd8f0"; ctx.fillRect(Math.round(vx + Math.cos(a) * rr), Math.round(Y + 2 + Math.sin(a) * rr * 0.45), 1, 1); }
        if (g) { Level.glowAt(g, vx, vy - hh * 0.4, 40, "255,220,190", 0.35 * jet); Level.glowAt(g, vx, vy, 22, "255,150,80", 0.4); }
      } else if (G.ph === 0 && Math.random() < 0.03) VFX.billow(x, y - 12, 1, "steam", { r: 2, sp: 8, rise: 18, size: 2, grow: 5, life: 1.2, a: 0.5 });
      if (g && jet === 0) Level.glowAt(g, vx, vy, 16, G.k > 0.4 ? "255,150,80" : "230,180,110", 0.2 + G.k * 0.2);
    };
    o.solids = [[x - 9, y - 6, x + 9, y + 2]];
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
