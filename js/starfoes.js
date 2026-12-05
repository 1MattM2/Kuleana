// The creatures of the Starfall Wilds (js/starfall.js), worked through docs/CREATURE_PROCESS.md.
//   astragecko / astravine - the jungle's own gecko and vine-lasher, gone wrong toward the sky the deeper in
//                you find them (an alias of the island creature with the sky in it: E.ALIAS)
//   python     - NAHEKA-NUI, the great python
//   stalker    - the star-stalker, a celestial thing with an electrifying spear
//   umbra      - the Eclipse Herald ("Umbra Mask")
//   orrery     - THE ORRERY TITAN, the anomaly (the boss)
(function () {
  const E = window.Enemies, F = window.Folk, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2, VX = window.VFX;
  const { rnd, tryMove, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const H2 = K.hash2, sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const pk = (r, g, b) => (255 << 24) | ((Math.max(0, Math.min(255, b)) | 0) << 16) | ((Math.max(0, Math.min(255, g)) | 0) << 8) | (Math.max(0, Math.min(255, r)) | 0);
  const hitAny = (...a) => E.lib4.hitAny(...a);
  const STAR = ["#0a0618", "#24124a", "#4a2c96", "#8a6ae0", "#c8b8ff", "#ffffff"];
  const SKYB = ["#06101e", "#10284a", "#2a5a96", "#5aa0e0", "#a8dcff", "#ffffff"];

  // ================================================================== the anomaly versions (E.ALIAS)
  // TRUTH. A gecko and a vine-lasher of the island, the sky gotten into them: their colour drained to the
  //   night's (void and violet), their markings become stars, their eyes white-hot. They behave as they did,
  //   harder, and with something of the sky in it: the gecko blinks across the ground in a streak of stars;
  //   the vine flings seeds of starlight that burst into orbiting motes.
  E.ALIAS = E.ALIAS || {};
  const spawn0 = E.spawn;
  E.spawn = function (type, x, y, tribe, L) {
    const A = E.ALIAS[type];
    if (A) { const e = spawn0.call(this, A.base, x, y, tribe, L); if (e) { e.alias = type; e.astra = A.astra === false ? 0 : 1; e.hp = e.max = Math.round(e.max * A.hp); A.setup && A.setup(e); } return e; }
    return spawn0.call(this, type, x, y, tribe, L);
  };
  // the gecko's own sprite, its colours taken into the night: dark void where it was dark, violet where it
  // was mid, its pale markings become a scatter of stars, its eye burning white
  let ASTRA_GECKO = null;
  function astraGeckoImg() {
    if (ASTRA_GECKO) return ASTRA_GECKO;
    const src = Level.assets().img.e_gecko, w = src.width, h = src.height, [cv, cx] = K.canvas(w, h);
    cx.drawImage(src, 0, 0); const im = cx.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue;
      const l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, px = (i / 4) % w, py = Math.floor(i / 4 / w);
      let c = l < 0.18 ? [8, 4, 18] : l < 0.36 ? [30, 18, 62] : l < 0.55 ? [64, 44, 130] : l < 0.75 ? [112, 92, 200] : [210, 220, 255];
      if (l > 0.45 && H2(px, py, 5) > 0.82) c = [236, 240, 255];
      if (d[i] > 200 && d[i + 1] < 120) c = [255, 255, 255];                       // anything red (an eye, a mouth) burns white
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
    }
    cx.putImageData(im, 0, 0); return (ASTRA_GECKO = cv);
  }
  E.ALIAS.astragecko = { base: "gecko", hp: 2.4, setup: (e) => { e.img = astraGeckoImg(); e.blinkCd = rnd(1.5, 3); } };
  E.ALIAS.astravine = { base: "vine", hp: 2, setup: (e) => { e.seedCd = rnd(2, 3.5); } };
  const g0 = AI.gecko, v0 = AI.vine, draw0 = E.draw;
  AI.gecko = function (e, dt, t, P, L, api, d, live) {
    if (!e.astra) return g0.call(this, e, dt, t, P, L, api, d, live);
    // the blink: gone into a streak of stars and out of it beside you, then straight into the bite
    e.blinkCd -= dt;
    if (e.alerted && e.blinkCd <= 0 && d < 170 && d > 40 && (e.state === "circle" || e.state === "idle")) {
      const a = Math.atan2(P.y - e.y, P.x - e.x) + (Math.random() < 0.5 ? 1 : -1) * 1.9;
      const nx = P.x + Math.cos(a) * 34, ny = P.y + Math.sin(a) * 26;
      if (!Level.solidAt(nx, ny) && Level.walkable(nx, ny)) {
        L.fx.push({ kind: "starstreak", x: e.x, y: e.y - 6, x2: nx, y2: ny - 6, t: 0, dur: 0.5 });
        e.x = nx; e.y = ny; e.state = "wind"; e.st = 0.15; e.aimA = Math.atan2(P.y - ny, P.x - nx); e.wind = 0.3; e.dash = null; sfx(api, "blink");
      }
      e.blinkCd = rnd(2.6, 4);
    }
    return g0.call(this, e, dt * 1.3, t, P, L, api, d, live);
  };
  AI.vine = function (e, dt, t, P, L, api, d, live) {
    if (!e.astra) return v0.call(this, e, dt, t, P, L, api, d, live);
    // seeds of starlight: flung up in a short arc, bursting where they land into motes that circle and dart
    e.seedCd -= dt;
    if (e.alerted && e.seedCd <= 0 && (e.rise || 0) > 0.8 && d < 220) {
      e.seedCd = rnd(3, 4.5);
      for (let k = 0; k < 3; k++) { const a = Math.atan2(P.y - e.ry, P.x - e.rx) + (k - 1) * 0.5, r = Math.min(160, d) * (0.7 + k * 0.15); L.fx.push({ kind: "starseed", x: e.rx, y: e.ry - 50, x2: e.rx + Math.cos(a) * r, y2: e.ry + Math.sin(a) * r, t: -k * 0.15, dur: 2.4, dmg: 1 }); }
      sfx(api, "vineSpit");
    }
    return v0.call(this, e, dt * 1.15, t, P, L, api, d, live);
  };
  // the vine drawn with the sky's colours in place of the jungle's (its own ramps swapped while it is drawn)
  const ASTRAL = {
    palm: [[8, 4, 18], [22, 12, 46], [40, 24, 86], [66, 44, 136], [100, 76, 190], [150, 130, 236], [220, 220, 255]],
    fern: [[6, 4, 14], [16, 10, 34], [30, 20, 64], [50, 34, 104], [76, 56, 150], [110, 90, 200], [170, 160, 240]],
    sun: [[40, 60, 120], [70, 110, 190], [110, 170, 240], [160, 210, 255], [210, 236, 255], [236, 248, 255], [255, 255, 255]],
    hibiscus: [[30, 10, 60], [70, 30, 140], [120, 70, 220], [180, 150, 255], [230, 220, 255]],
  };
  const ASTRAP = {}; for (const k in ASTRAL) ASTRAP[k] = ASTRAL[k].map((c) => pk(c[0], c[1], c[2]));
  function withAstral(fn) {
    const sR = {}, sP = {}; for (const k in ASTRAL) { sR[k] = PAL.R[k]; sP[k] = PAL.packed[k]; PAL.R[k] = ASTRAL[k]; PAL.packed[k] = ASTRAP[k]; }
    try { fn(); } finally { for (const k in ASTRAL) { PAL.R[k] = sR[k]; PAL.packed[k] = sP[k]; } }
  }
  E.draw = function (e, ctx, ox, oy, t, g) {
    if (e.astra && e.type === "vine") { let r; withAstral(() => { r = draw0.call(this, e, ctx, ox, oy, t, g); }); if (g && (e.rise || 0) > 0.5) L0.glow(g, e.rx - ox, e.ry - oy - 50, 26, "150,120,255", 0.35); return r; }
    const r = draw0.call(this, e, ctx, ox, oy, t, g);
    if (e.astra && e.type === "gecko") {
      // stars drifting off its back, a cold light round it
      if (Math.random() < 0.15) Combat.addPart({ x: e.x + rnd(-6, 6), y: e.y - rnd(4, 12), vx: rnd(-6, 6), vy: rnd(-20, -8), g: -4, life: 0.8, col: Math.random() < 0.5 ? "#c8b8ff" : "#9ee8ff", size: 1, kind: "ember", glow: true });
      if (g) L0.glow(g, e.x - ox, e.y - oy - 8, 16, "150,120,255", 0.25);
    }
    return r;
  };
  // the blink's streak: a line of stars from where it was to where it is, thinning from the far end
  E.FX.starstreak = {
    draw(ctx, r, ox, oy, t) {
      const u = r.t / r.dur, n = Math.ceil(Math.hypot(r.x2 - r.x, r.y2 - r.y) / 3);
      for (let k = 0; k <= n; k++) { const f = k / n; if (f < u * 1.4 - 0.2) continue; const x = r.x + (r.x2 - r.x) * f + Math.sin(k * 2.1) * 2, y = r.y + (r.y2 - r.y) * f + Math.cos(k * 1.7) * 2; ctx.fillStyle = STAR[(k + ((t * 20) | 0)) % 3 === 0 ? 5 : 4]; ctx.fillRect(Math.round(x - ox), Math.round(y - oy), k % 3 ? 1 : 2, 1); }
    },
    glow(g, r, ox, oy) { L0.glow(g, r.x2 - ox, r.y2 - oy, 22, "170,150,255", 0.4 * (1 - r.t / r.dur)); },
  };
  // a seed of starlight: arcs to where it lands (its shadow shown), bursts into motes that circle, then dart
  // outward and fade
  const seedPos = (r) => { const u = Math.max(0, Math.min(1, r.t / 0.7)); return [r.x + (r.x2 - r.x) * u, r.y + (r.y2 - r.y) * u - Math.sin(u * Math.PI) * 50, u]; };
  E.FX.starseed = {
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (r.t < 0.7 || t - (r.hitT[key] ?? -9) < 0.8) return; const v = (r.t - 0.7) / (r.dur - 0.7); for (let k = 0; k < 5; k++) { const a = k * 1.256 + v * 7, rr = 6 + v * 40; if (Math.hypot(q.x - (r.x2 + Math.cos(a) * rr), q.y - 6 - (r.y2 + Math.sin(a) * rr * 0.7)) < 7 && q._api.hurt(r.dmg || 1, r.x2, r.y2, "starseed")) { r.hitT[key] = t; return; } } },
    draw(ctx, r, ox, oy, t) {
      if (r.t < 0) return;
      if (r.t < 0.7) { const [x, y] = seedPos(r); ctx.fillStyle = "rgba(10,6,24,0.4)"; ctx.fillRect(Math.round(r.x + (r.x2 - r.x) * (r.t / 0.7) - ox) - 2, Math.round(r.y + (r.y2 - r.y) * (r.t / 0.7) - oy), 5, 2); ctx.fillStyle = STAR[1]; ctx.fillRect(Math.round(x - ox) - 2, Math.round(y - oy) - 2, 5, 5); ctx.fillStyle = STAR[4]; ctx.fillRect(Math.round(x - ox) - 1, Math.round(y - oy) - 1, 3, 3); ctx.fillStyle = STAR[5]; ctx.fillRect(Math.round(x - ox) - 1, Math.round(y - oy) - 1, 1, 1); return; }
      const v = (r.t - 0.7) / (r.dur - 0.7), fade = Math.min(1, (1 - v) * 3);
      if (v < 0.15) VX.shock(ctx, r.x2 - ox, r.y2 - oy, 22, v / 0.15, [STAR[1], STAR[2], STAR[4], STAR[5]], 3, 0.62);
      ctx.globalAlpha = fade;
      for (let k = 0; k < 5; k++) { const a = k * 1.256 + v * 7, rr = 6 + v * 40, x = r.x2 + Math.cos(a) * rr - ox, y = r.y2 + Math.sin(a) * rr * 0.7 - oy; for (let j = 1; j < 5; j++) { const aj = a - j * 0.12, rj = rr - j * 0.6; ctx.fillStyle = STAR[j < 2 ? 4 : 3]; ctx.fillRect(Math.round(r.x2 + Math.cos(aj) * rj - ox), Math.round(r.y2 + Math.sin(aj) * rj * 0.7 - oy), 1, 1); } ctx.fillStyle = STAR[5]; ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); }
      ctx.globalAlpha = 1;
    },
    glow(g, r, ox, oy) { if (r.t > 0.7) L0.glow(g, r.x2 - ox, r.y2 - oy, 40, "150,120,255", 0.3 * (1 - (r.t - 0.7) / (r.dur - 0.7))); },
  };

  // ================================================================== NAHEKA-NUI, the great python
  // TRUTH. A reticulated python, the longest snake there is: a body as thick as a man's thigh and many times
  //   his length, heavy and slow until it isn't. Its pattern is a net: black lines enclosing saddles of olive
  //   gold down its back, pale eye-spots along its flanks; a black stripe from the eye back along the jaw; heat
  //   pits along the lips; amber eyes with slit pupils; a forked black tongue flicking. It moves by
  //   undulation (the body follows the head's path in a travelling S); it strikes from an S drawn back into
  //   its neck, explosively; it kills by coiling round its prey and squeezing. The sky has touched it too: here
  //   and there the pale spots of its pattern glimmer like stars.
  // SILHOUETTE. A long thick rope following where it has been: the body is its motion. The head a broad wedge.
  // FIGHT. Patience and reading the body: it circles you at a distance (a wall of snake round you), gathers
  //   into an S and STRIKES a long way along a line; it COILS round you at speed, leaving a gap that closes as
  //   the head chases the tail, and SQUEEZES whoever is still inside; it WHIPS its tail at anyone behind it.
  //   After a strike its head lies on the ground (hit it then: the head takes double).
  ST.python = { hp: 300, r: 14, mat: "flesh", kb: 0, noStun: true, big: 30, barY: 30, colors: ["#5a5a2a", "#c8b060", "#20180c"] };
  const PLEN = 270, PSEG = 3;
  E.SETUP.python = (e) => { e.hx = e.x; e.hy = e.y; e.va = rnd(0, TAU); e.trail = []; for (let i = 0; i <= PLEN / PSEG; i++) e.trail.push([e.x - Math.cos(e.va) * i * PSEG, e.y - Math.sin(e.va) * i * PSEG]); e.cd = rnd(1.5, 2.5); e.hitSet = {}; e.tongue = 0; e.orb = 1; };
  // the trail: the head's path, kept at even spacing (the body lies along it)
  function pushTrail(e) {
    const T2 = e.trail; let [px, py] = T2[0]; const d = Math.hypot(e.hx - px, e.hy - py);
    if (d >= PSEG) { const n = Math.floor(d / PSEG); for (let k = 1; k <= n; k++) T2.unshift([px + (e.hx - px) * (k * PSEG / d), py + (e.hy - py) * (k * PSEG / d)]); T2.length = Math.min(T2.length, PLEN / PSEG + 1); }
  }
  // the body's centre line, head to tail, with its travelling wave (and the S of the gathered neck)
  function spine(e, t) {
    const T2 = e.trail, n = T2.length, out = [];
    const wave = e.moving ? 1 : 0.25, st = e.state, coil = st === "coil" ? sm((e.st || 0) / 0.5) : 0;
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1), p = T2[i], q = T2[Math.min(n - 1, i + 1)], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      let w = Math.sin(s * 14 - t * 5) * 3.2 * wave * Math.min(1, s * 6) * (1 - s * 0.4);
      // the S: the neck drawn back on itself, the head held off the ground
      if (coil && s < 0.16) w += Math.sin(s / 0.16 * Math.PI * 2) * 12 * coil * (1 - s / 0.16);
      out.push([p[0] + nx * w, p[1] + ny * w, s]);
    }
    if (e.state === "whip") { const k = Math.sin(sm(Math.min(1, (e.st || 0) / 0.35)) * Math.PI); for (const p of out) if (p[2] > 0.6) { const f = (p[2] - 0.6) / 0.4; p[0] += Math.cos(e.whipA) * 46 * f * f * k; p[1] += Math.sin(e.whipA) * 34 * f * f * k; } }
    return out;
  }
  const bodyW = (s) => (s < 0.012 ? 3.6 + s * 270 : s < 0.035 ? 6.9 + Math.sin((s - 0.012) / 0.023 * Math.PI) * 0.6 : s < 0.06 ? 6.9 - (s - 0.035) * 56 : s < 0.1 ? 5.5 + (s - 0.06) * 78 : s < 0.7 ? 8.6 + Math.sin((s - 0.1) / 0.6 * Math.PI) * 1.2 : Math.max(1, 8.6 * Math.pow(1 - (s - 0.7) / 0.3, 0.9)));
  AI.python = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st; e.cd -= dt; e.moving = false; e.armor = 1; e.tongue = Math.max(0, e.tongue - dt);
    if (Math.random() < dt * 0.6) e.tongue = 0.45;
    const dh = Math.hypot(P.x - e.hx, P.y - e.hy), toP = Math.atan2(P.y - e.hy, P.x - e.hx);
    const steer = (want, rate, sp) => { e.va += Math.max(-rate * dt, Math.min(rate * dt, angDiff(want, e.va))); const nx = e.hx + Math.cos(e.va) * sp * dt, ny = e.hy + Math.sin(e.va) * sp * dt; if (!Level.solidAt(nx, ny) && !Level.solidAt(nx + Math.cos(e.va) * 10, ny + Math.sin(e.va) * 10)) { e.hx = nx; e.hy = ny; e.moving = true; return true; } e.va += 2 * dt * e.orb; return false; };
    if (!e.alerted) { steer(e.va + Math.sin(t * 0.4) * 0.6, 0.8, 26); }
    else if (st === "idle" || st === "prowl") {
      e.state = "prowl";
      // it circles at a distance, its body a wall round you, closing slowly
      const want = 110, a = toP + Math.PI + e.orb * (dh > want ? 0.9 : 1.6), gx = P.x + Math.cos(a) * want, gy = P.y + Math.sin(a) * want * 0.8;
      steer(Math.atan2(gy - e.hy, gx - e.hx), 1.6, 58);
      if (e.cd <= 0) {
        // the tail end near the hero, behind the head? a whip
        const tp = e.trail[Math.floor(e.trail.length * 0.85)], dt2 = Math.hypot(P.x - tp[0], P.y - tp[1]);
        const r = Math.random();
        if (dt2 < 60 && dh > 80) { e.state = "whip"; e.st = 0; e.whipA = Math.atan2(P.y - tp[1], P.x - tp[0]); e.hitSet = {}; sfx(api, "tailWhip"); }
        else if (dh < 170 && r < 0.55) { e.state = "coil"; e.st = 0; e.aim = toP; sfx(api, "mooHiss"); }
        else if (dh < 130) { e.state = "wrap"; e.st = 0; e.wc = { x: P.x, y: P.y }; e.wa = Math.atan2(e.hy - P.y, e.hx - P.x); e.hitSet = {}; sfx(api, "mooHiss"); }
        else e.cd = 0.5;
      }
      if (Math.random() < dt * 0.2) e.orb = -e.orb;
    } else if (st === "coil") {
      // drawn back into an S, the head held up, tracking you; then the strike
      e.va += angDiff(toP, e.va) * Math.min(1, dt * 6); e.aim = e.va;
      if (u > 0.62) { e.state = "strike"; e.st = 0; e.hitSet = {}; sfx(api, "bite"); sfx(api, "whoosh"); }
    } else if (st === "strike") {
      const sp = 520 * (1 - sm(u / 0.22));
      steer(e.aim, 0, sp);
      hitAny({ x: e.hx, y: e.hy }, e.hx + Math.cos(e.aim) * 8, e.hy + Math.sin(e.aim) * 6 - 4, 15, 2, e.hitSet, "bite");
      if (u > 0.26) { e.state = "down"; e.st = 0; Combat.shake = Math.min(1, Combat.shake + 0.25); VX.billow(e.hx, e.hy, 4, "dust", { r: 8, sp: 40, rise: 8, size: 3, grow: 6, life: 0.7, a: 0.6 }); }
    } else if (st === "down") {
      // its head on the ground: open
      e.armor = 0.6;
      if (u > 0.9) { e.state = "prowl"; e.st = 0; e.cd = rnd(1.4, 2.2); }
    } else if (st === "wrap") {
      if (!e.wc) { e.wc = { x: P.x, y: P.y }; e.wa = Math.atan2(e.hy - P.y, e.hx - P.x); }
      // round you at speed, the body laying a ring; the gap between head and tail closes
      e.wa += dt * 3.4 * e.orb; const R = 58, gx = e.wc.x + Math.cos(e.wa) * R, gy = e.wc.y + Math.sin(e.wa) * R * 0.8;
      e.va = Math.atan2(gy - e.hy, gx - e.hx); const dd = Math.hypot(gx - e.hx, gy - e.hy), nx = e.hx + (gx - e.hx) * Math.min(1, dt * 12), ny = e.hy + (gy - e.hy) * Math.min(1, dt * 12); if (!Level.solidAt(nx, ny)) { e.hx = nx; e.hy = ny; } e.moving = dd > 0.5;
      if (u > 1.9) { e.state = "squeeze"; e.st = 0; e.hitSet = {}; sfx(api, "squelch"); }
    } else if (st === "squeeze") {
      if (!e.wc) e.wc = { x: P.x, y: P.y };
      // the ring tightens: whoever is still inside is crushed
      if (u > 0.25 && u < 0.4) for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; if (Math.hypot(q.x - e.wc.x, (q.y - e.wc.y) / 0.8) < 44 && q._api.hurt(2, e.wc.x, e.wc.y, "squeeze")) { e.hitSet[k] = 1; Combat.shake = Math.min(1, Combat.shake + 0.4); } }
      if (u > 0.7) { e.state = "prowl"; e.st = 0; e.cd = rnd(1.6, 2.6); }
    } else if (st === "whip") {
      if (u > 0.12 && u < 0.32) { const S2 = spine(e, t); for (let i = Math.floor(S2.length * 0.75); i < S2.length; i += 3) hitAny({ x: S2[i][0], y: S2[i][1] }, S2[i][0], S2[i][1] - 4, 12, 1, e.hitSet, "tail"); }
      if (u > 0.5) { e.state = "prowl"; e.st = 0; e.cd = rnd(1.2, 2); }
    }
    pushTrail(e);
    // where it can be struck: whichever part of it is nearest you (the body is all of it); the head, down,
    // takes more
    const S2 = e._sp = spine(e, t); let best = null, bd = 1e9;
    for (let i = 0; i < S2.length; i += 2) { const dd = Math.hypot(S2[i][0] - P.x, S2[i][1] - P.y); if (dd < bd) { bd = dd; best = S2[i]; } }
    if (best) { e.x = best[0]; e.y = best[1] + 2; e.nearHead = best[2] < 0.08; }
    if (e.state === "down" && e.nearHead) e.armor = 0.5;
    e.face = Math.cos(e.va) >= 0 ? 1 : -1;
    // the body hurts only while it wraps (pinned in the ring as it passes)
    if (e.state === "wrap") for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; for (let i = 0; i < S2.length; i += 4) if (Math.hypot(S2[i][0] - q.x, S2[i][1] - q.y + 3) < bodyW(S2[i][2]) + 4) { if (q._api.hurt(1, S2[i][0], S2[i][1], "coil")) e.hitSet[k] = 1; break; } }
  };
  // ---- drawn per pixel along its spine (into a buffer the size of its reach), shaded as a cylinder lit from
  // the top-left, its net pattern laid along its length
  const PB = { W: 0, H: 0 };
  const NET = [14, 10, 6], SADDLE = [[96, 86, 40], [134, 120, 58], [176, 158, 84]], SPOT = [[200, 190, 150], [236, 228, 196]], STRIPE = [10, 8, 4];
  E.DRAW.python = (e, ctx, ox, oy, t, g, introY, fl) => {
    const S2 = e._sp || spine(e, t); if (!S2.length) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of S2) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const pad = 14, bx = Math.floor(x0 - pad), by = Math.floor(y0 - pad - (e.state === "coil" ? 10 : 0)), W = Math.ceil(x1 - x0 + pad * 2), Hh = Math.ceil(y1 - y0 + pad * 2 + 10);
    let B = e._pb; if (!B || B.w < W || B.h < Hh) { const [cv, cx] = K.canvas(Math.max(W, 200), Math.max(Hh, 200)); B = e._pb = { cv, cx, w: cv.width, h: cv.height, img: cx.createImageData(cv.width, cv.height) }; B.d = new Uint32Array(B.img.data.buffer); }
    B.d.fill(0);
    const n = S2.length, segs = [];
    for (let i = 0; i < n - 1; i++) { const a = S2[i], b = S2[i + 1], dx = b[0] - a[0], dy = b[1] - a[1]; segs.push([a[0], a[1], dx, dy, 1 / (dx * dx + dy * dy || 1), a[2], b[2]]); }
    // the shadow under it first
    for (let i = 0; i < n; i += 2) { const p = S2[i], w = bodyW(p[2]); for (let k = -w; k <= w; k++) { const X = Math.round(p[0] + 2 - bx + k * 0.3), Y = Math.round(p[1] + 3 - by + k * 0.1); if (X >= 0 && Y >= 0 && X < B.w && Y < B.h) B.d[Y * B.w + X] = pk(10, 8, 12) & 0x66ffffff; } }
    // lift of the head while it is coiled to strike (the near part of the body raised off the ground)
    const lift = e.state === "coil" ? 8 * sm((e.st || 0) / 0.5) : 0;
    // nearest point of the spine for every pixel near it, stamped segment by segment
    const NN = W * Hh; if (!B.dist || B.dist.length < NN) { B.dist = new Float32Array(NN); B.sv = new Float32Array(NN); B.side = new Float32Array(NN); B.al = new Float32Array(NN); }
    const DI = B.dist, SV = B.sv, SD = B.side, AL = B.al; DI.fill(1e9, 0, NN);
    for (let k = 0; k < segs.length; k++) {
      const sg = segs[k], w = bodyW(sg[5]) + 1, xa = Math.max(0, Math.floor(Math.min(sg[0], sg[0] + sg[2]) - w - bx)), xb = Math.min(W - 1, Math.ceil(Math.max(sg[0], sg[0] + sg[2]) + w - bx)), ya = Math.max(0, Math.floor(Math.min(sg[1], sg[1] + sg[3]) - w - by)), yb = Math.min(Hh - 1, Math.ceil(Math.max(sg[1], sg[1] + sg[3]) + w - by));
      for (let Y = ya; Y <= yb; Y++) for (let X = xa; X <= xb; X++) {
        const wx = bx + X + 0.5, wy = by + Y + 0.5; let tt = ((wx - sg[0]) * sg[2] + (wy - sg[1]) * sg[3]) * sg[4]; tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
        const ex = sg[0] + sg[2] * tt - wx, ey = sg[1] + sg[3] * tt - wy, dd = ex * ex + ey * ey, i = Y * W + X;
        if (dd < DI[i]) { DI[i] = dd; SV[i] = sg[5] + (sg[6] - sg[5]) * tt; SD[i] = (wx - sg[0]) * -sg[3] + (wy - sg[1]) * sg[2]; AL[i] = (k + tt) * PSEG; }
      }
    }
    for (let Y = 0; Y < Hh; Y++) for (let X = 0; X < W; X++) {
      const i0 = Y * W + X; if (DI[i0] > 400) continue;
      const best = DI[i0], bs = SV[i0], side = SD[i0], along = AL[i0];
      const w = bodyW(bs), dist = Math.sqrt(best); if (dist > w) continue;
      const v = (side < 0 ? -1 : 1) * dist / w;                                   // -1..1 across the back
      // the light on a cylinder (lit from the upper left of the screen)
      const lit = -v * 0.55 + Math.sqrt(1 - v * v) * 0.6;
      let c;
      // the pattern: saddles down the back, eye-spots on the flanks, the net of black between
      const uu = ((along % 15) + 15) % 15, sad = Math.abs(uu - 7.5) / 7.5 + Math.abs(v) / 0.55, spotU = (((along + 7.5) % 15) + 15) % 15, spot = Math.hypot((spotU - 7.5) / 3.2, (Math.abs(v) - 0.72) / 0.18);
      if (bs < 0.06) {
        // the head: olive-gold plates, the dark stripe from the eye back, the lips paler
        c = Math.abs(v) > 0.72 ? SADDLE[2] : SADDLE[1];
        if (Math.abs(Math.abs(v) - 0.55) < 0.12 && bs > 0.012) c = [STRIPE[0], STRIPE[1], STRIPE[2]];
        if (Math.abs(v) < 0.18 && bs > 0.02) c = SADDLE[0];
      } else if (sad < 1) c = sad > 0.82 ? NET : SADDLE[sad < 0.4 ? 2 : 1];
      else if (spot < 1) c = spot > 0.6 ? NET : (H2(Math.floor(along / 15), side < 0 ? 1 : 2, 7) > 0.8 ? [190, 170, 255] : SPOT[spot < 0.3 ? 1 : 0]);
      else c = Math.abs(v) > 0.9 ? NET : [42, 36, 18];
      let k2 = 0.55 + lit * 0.6; if (Math.abs(v) > 0.88) k2 *= 0.6;
      let r = c[0] * k2, gg = c[1] * k2, b = c[2] * k2;
      // the sheen of its scales along the lit flank
      if (v < -0.3 && v > -0.55 && lit > 0.6) { r += 40; gg += 40; b += 46; }
      if (bs > 0.06 && ((Math.floor(along * 1.1) + Math.floor(v * 7)) & 1) && lit < 0.6) { r *= 0.9; gg *= 0.9; b *= 0.9; }      // scale rows
      const Ly = bs < 0.18 ? Math.round(lift * (1 - bs / 0.18)) : 0, idx = (Y - Ly) * B.w + X;
      if (Y - Ly >= 0) B.d[idx] = fl ? 0xffffffff : pk(r, gg, b);
    }
    // the head's details: eyes, pits, the tongue
    const hp = S2[0], hq = S2[Math.min(n - 1, 4)], ha = Math.atan2(hp[1] - hq[1], hp[0] - hq[0]), ca = Math.cos(ha), sa = Math.sin(ha), Ly = Math.round(lift);
    const P2 = (fx, fy, c) => { const X = Math.round(hp[0] + ca * fx - sa * fy - bx), Y = Math.round(hp[1] + sa * fx + ca * fy - by) - Ly; if (X >= 0 && Y >= 0 && X < B.w && Y < B.h) B.d[Y * B.w + X] = c; };
    if (!fl) {
      for (const sd of [-1, 1]) { P2(-2, sd * 5, pk(10, 6, 2)); P2(-1, sd * 5, pk(255, 170, 40)); P2(-2, sd * 4, pk(255, 200, 80)); P2(-1, sd * 4, pk(20, 10, 0)); }
      for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) P2(2 - k * 2, sd * 6.5, pk(30, 24, 10));
      P2(5, -1, pk(20, 14, 6)); P2(5, 1, pk(20, 14, 6));
      if (e.tongue > 0 || e.state === "coil") { const L2 = 6 + Math.sin(t * 40) * 2; for (let k = 1; k < L2; k++) P2(6 + k, 0, pk(160, 20, 30)); P2(6 + L2, -1, pk(20, 0, 4)); P2(6 + L2, 1, pk(20, 0, 4)); }
    }
    B.cx.putImageData(B.img, 0, 0, 0, 0, W, Hh);
    ctx.drawImage(B.cv, 0, 0, W, Hh, Math.round(bx - ox), Math.round(by - oy + introY), W, Hh);
    // the strike's line on the ground while it gathers; the coil's ring
    if (e.state === "coil") { const k = sm((e.st || 0) / 0.62); for (let s = 14; s < 130 * k; s += 4) { ctx.fillStyle = `rgba(255,220,150,${0.5 * (1 - s / 140)})`; ctx.fillRect(Math.round(e.hx + Math.cos(e.aim) * s - ox), Math.round(e.hy + Math.sin(e.aim) * s * 0.85 - oy), 2, 1); } telegraph(ctx, e.hx - ox, e.hy - oy - 26, t); }
    if (e.state === "wrap" || e.state === "squeeze") { if (e.state === "squeeze" && e.st < 0.3) VX.shock(ctx, e.wc.x - ox, e.wc.y - oy, 46, 1 - e.st / 0.3, ["#2a1e10", "#6a5a2a", "#c8b060", "#fff4c8"], 4, 0.8); }
    if (e.state === "strike" && e.st < 0.2) for (let k = 1; k < 5; k++) { ctx.globalAlpha = 0.35 - k * 0.07; ctx.fillStyle = "#e8dca0"; ctx.fillRect(Math.round(e.hx - Math.cos(e.aim) * k * 9 - ox) - 2, Math.round(e.hy - Math.sin(e.aim) * k * 7 - oy) - 1, 5, 3); } ctx.globalAlpha = 1;
  };
  E.NET.python = {
    ser: (q, o) => { o.hx = r1(q.hx); o.hy = r1(q.hy); o.va = r2(q.va); o.am = r2(q.aim); o.wa = r2(q.whipA); },
    app: (e, o) => { e.hx = o.hx; e.hy = o.hy; e.va = o.va; e.aim = o.am; e.whipA = o.wa; },
    tick: (e, dt) => { if (e.hx !== undefined) pushTrail(e); e._sp = null; },
  };

  // ================================================================== the star-stalker
  // TRUTH. Something that came down with the star: tall, thin, walking on long backward-jointed legs like a
  //   heron's; a long smooth skull swept back, four slit eyes of cold blue light, no mouth; its skin is not
  //   skin but a window onto the night sky (stars drift across it as it moves); a mantle of shell-like plates
  //   on its shoulders, iridescent. It carries a spear of pale crystal, forked at the head, with lightning
  //   crawling along it all the time.
  // FIGHT. Reach and lightning: it keeps to the edge of your reach and THRUSTS a long way; it THROWS the spear,
  //   which leaves a seam of lightning on the ground where it flew (the spear comes back to its hand in a
  //   flash); it PLANTS the spear and the ground answers with a ring of lightning and bolts where you stand.
  //   Hit it twice quickly and it blinks aside.
  ST.stalker = { hp: 160, r: 9, mat: "flesh", kb: 60, noStun: true, barY: 64, colors: ["#4a2c96", "#9ee8ff", "#0a0618"] };
  E.SETUP.stalker = (e) => { e.cd = rnd(1, 2); e.hitSet = {}; e.aim = 0; e.spear = 1; e.hits = []; const oh = e.onHit; e.onHit = function (dmg, ang, crit) { oh.call(this, dmg, ang, crit); this.hits.push(Combat.clock); }; };
  AI.stalker = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x), st = e.state, u = e.st; e.cd -= dt; e.moving = false;
    e.hits = e.hits.filter((h) => Combat.clock - h < 0.8);
    if (!e.alerted) return;
    if (e.hits.length >= 2 && st !== "blink") { e.hits = []; const a = toP + (Math.random() < 0.5 ? 1 : -1) * 1.8, nx = e.x + Math.cos(a) * 70, ny = e.y + Math.sin(a) * 55; if (!Level.solidAt(nx, ny) && Level.walkable(nx, ny)) { L.fx.push({ kind: "starstreak", x: e.x, y: e.y - 20, x2: nx, y2: ny - 20, t: 0, dur: 0.45 }); e.x = nx; e.y = ny; e.state = "stalk"; e.st = 0; e.cd = Math.min(e.cd, 0.4); sfx(api, "blink"); return; } }
    if (st === "idle" || st === "stalk") {
      e.state = "stalk"; e.face = Math.cos(toP) >= 0 ? 1 : -1;
      const want = 96, rad = d > want + 20 ? 1 : d < want - 20 ? -1 : 0, a = toP + (rad === 0 ? Math.PI / 2 * (Math.sin(t * 0.7 + e.seed) > 0 ? 1 : -1) : rad < 0 ? Math.PI : 0);
      e.moving = tryMove(e, Math.cos(a) * 62 * dt, Math.sin(a) * 62 * dt);
      if (e.cd <= 0 && e.spear) {
        const r = Math.random();
        if (d < 120 && r < 0.5) { e.state = "windThrust"; e.st = 0; e.aim = toP; sfx(api, "charge"); }
        else if (d > 80 && r < 0.75) { e.state = "windThrow"; e.st = 0; e.aim = toP; sfx(api, "stormCast"); }
        else { e.state = "windPlant"; e.st = 0; sfx(api, "stormCast"); }
      }
    } else if (st === "windThrust") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 5); e.face = Math.cos(e.aim) >= 0 ? 1 : -1; if (u > 0.5) { e.state = "thrust"; e.st = 0; e.hitSet = {}; sfx(api, "spearLunge"); } }
    else if (st === "thrust") {
      if (u < 0.2) tryMove(e, Math.cos(e.aim) * 300 * dt, Math.sin(e.aim) * 300 * dt);
      hitAny(e, e.x + Math.cos(e.aim) * 34, e.y + Math.sin(e.aim) * 26 - 16, 14, 2, e.hitSet, "spear");
      if (u > 0.45) { e.state = "stalk"; e.st = 0; e.cd = rnd(1, 1.6); }
    } else if (st === "windThrow") {
      e.aim += angDiff(Math.atan2(P.y + (P.vy || 0) * 0.3 - e.y, P.x + (P.vx || 0) * 0.3 - e.x), e.aim) * Math.min(1, dt * 4); e.face = Math.cos(e.aim) >= 0 ? 1 : -1;
      if (u > 0.65) { e.state = "throw"; e.st = 0; e.spear = 0; L.shots.push({ kind: "astralspear", x: e.x + Math.cos(e.aim) * 10, y: e.y - 26, vx: Math.cos(e.aim) * 360, vy: Math.sin(e.aim) * 300, t: 0, life: 0.9, r: 9, dmg: 2, owner: e.id, x0: e.x, y0: e.y }); sfx(api, "zap"); }
    } else if (st === "throw") { if (u > 1.3) { e.spear = 1; e.state = "stalk"; e.st = 0; e.cd = rnd(1.2, 1.8); L.fx.push({ kind: "starstreak", x: e.x + 10, y: e.y - 40, x2: e.x + 4, y2: e.y - 30, t: 0, dur: 0.3 }); sfx(api, "zap"); } }
    else if (st === "windPlant") {
      if (u > 0.7 && !e.planted) {
        e.planted = 1; L.fx.push({ kind: "arcring", x: e.x + e.face * 8, y: e.y, t: 0, dur: 0.8, R: 110, dmg: 2 });
        for (const q of E.alive || []) for (let k = 0; k < 3; k++) L.fx.push({ kind: "arcbolt", x: q.x + (q.vx || 0) * (0.3 + k * 0.25) + rnd(-10, 10), y: q.y + (q.vy || 0) * (0.3 + k * 0.25) + rnd(-8, 8), t: -0.2 - k * 0.3, dur: 0.95, R: 14, dmg: 2 });
        Combat.shake = Math.min(1, Combat.shake + 0.3); sfx(api, "thunder");
      }
      if (u > 1.4) { e.planted = 0; e.state = "stalk"; e.st = 0; e.cd = rnd(1.3, 2); }
    }
  };
  // the thrown spear: a streak of crystal with lightning wrapped round it; the ground it crossed left burning
  // with a seam of lightning
  E.SHOT_TICK.astralspear = (s, L) => { if ((s.t * 30 | 0) !== s.seamN) { s.seamN = s.t * 30 | 0; if (s.seamN % 2 === 0) L.fx.push({ kind: "arcseam", x: s.x, y: s.y + 20, t: 0, dur: 1.3, dmg: 1, seed: s.seamN }); } return false; };
  E.SHOT_DRAW.astralspear = (ctx, s, x, y, t) => {
    const a = Math.atan2(s.vy, s.vx), ca = Math.cos(a), sa = Math.sin(a);
    for (let k = -18; k <= 6; k++) { const X = Math.round(x + ca * k), Y = Math.round(y + sa * k); ctx.fillStyle = k > 2 ? SKYB[5] : k > -2 ? SKYB[4] : SKYB[3]; ctx.fillRect(X, Y, 1, 1); if (k < -2) { ctx.fillStyle = SKYB[2]; ctx.fillRect(X - Math.round(sa), Y + Math.round(ca), 1, 1); } }
    arcLine(ctx, x - ca * 18, y - sa * 18, x + ca * 6, y + sa * 6, t, 3, SKYB);
  };
  // a jagged line of lightning between two points (n kinks), white core, blue edge
  function arcLine(ctx, x0, y0, x1, y1, t, amp, R, seed) {
    const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 6)), nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny) || 1; let px = x0, py = y0;
    for (let k = 1; k <= n; k++) {
      const f = k / n, j = k === n ? 0 : (H2(k, ((t * 24) | 0) + (seed || 0), 7) - 0.5) * 2 * amp, qx = x0 + (x1 - x0) * f + (nx / l) * j, qy = y0 + (y1 - y0) * f + (ny / l) * j;
      const m = Math.ceil(Math.hypot(qx - px, qy - py));
      for (let s = 0; s <= m; s++) { const X = Math.round(px + (qx - px) * (s / m)), Y = Math.round(py + (qy - py) * (s / m)); ctx.fillStyle = R[3]; ctx.fillRect(X - 1, Y, 3, 1); ctx.fillStyle = R[5]; ctx.fillRect(X, Y, 1, 1); }
      px = qx; py = qy;
    }
  }
  E.FX.arcseam = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.15 || r.t > r.dur - 0.2) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < 10 && q._api.hurt(r.dmg || 1, r.x, r.y, "arc")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) { const f = Math.min(1, (r.dur - r.t) / 0.4); ctx.globalAlpha = f; ctx.fillStyle = "rgba(40,80,160,0.5)"; ctx.fillRect(Math.round(r.x - ox) - 4, Math.round(r.y - oy), 9, 2); if (H2(r.seed, (t * 12) | 0, 3) > 0.4) arcLine(ctx, r.x - ox - 6, r.y - oy, r.x - ox + 6, r.y - oy - 2, t, 2, SKYB, r.seed); if (Math.random() < 0.1) Combat.addPart({ x: r.x + rnd(-4, 4), y: r.y, vx: rnd(-20, 20), vy: rnd(-50, -20), g: 200, life: 0.3, col: SKYB[4], size: 1, kind: "ember", glow: true }); ctx.globalAlpha = 1; },
    glow(g, r, ox, oy) { L0.glow(g, r.x - ox, r.y - oy, 14, "120,190,255", 0.3 * Math.min(1, (r.dur - r.t) / 0.4)); },
  };
  E.FX.arcring = {
    hit(r, q, t, key) { r.hits = r.hits || {}; const u = r.t / r.dur, rad = r.R * (1 - Math.pow(1 - u, 2.2)); if (!r.hits[key] && Math.abs(Math.hypot(q.x - r.x, (q.y - 6 - r.y) / 0.62) - rad) < 9 && q._api.hurt(r.dmg || 2, r.x, r.y, "arc")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const u = Math.min(1, r.t / r.dur), X = r.x - ox, Y = r.y - oy;
      VX.cracks(ctx, X, Y, 40, Math.min(1, r.t / 1.4), ["#0a1020", "#1a2a44", "#2a4060", "#6a90c0"], 5, 7, [160, 220, 255]);
      VX.shock(ctx, X, Y, r.R, u, [SKYB[1], SKYB[2], SKYB[4], SKYB[5]], 5, 0.62);
      const rad = r.R * (1 - Math.pow(1 - u, 2.2)); for (let k = 0; k < 6; k++) { const a = k * 1.047 + t * 3; if ((k + ((t * 15) | 0)) % 2) arcLine(ctx, X + Math.cos(a) * rad, Y + Math.sin(a) * rad * 0.62, X + Math.cos(a + 0.3) * rad, Y + Math.sin(a + 0.3) * rad * 0.62 - 3, t, 3, SKYB, k); }
    },
    glow(g, r, ox, oy) { L0.glow(g, r.x - ox, r.y - oy, 60, "120,190,255", 0.4 * (1 - r.t / r.dur)); },
  };
  // a bolt out of the sky: its mark on the ground (a circle that tightens, sparks crawling in it), then the
  // bolt itself, jagged, the ground blown out under it
  E.FX.arcbolt = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.7 || r.t > 0.82) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(r.dmg || 2, r.x, r.y, "bolt")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      if (r.t < 0) return; const X = r.x - ox, Y = r.y - oy;
      if (r.t < 0.7) { const u = r.t / 0.7, R = r.R * (1.5 - u * 0.5); ctx.fillStyle = `rgba(60,120,220,${0.15 + u * 0.25})`; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), R, R * 0.6, 0, 0, TAU); ctx.fill(); for (let k = 0; k < 16; k++) { if ((k + ((t * 20) | 0)) % 3 === 0) continue; const a = (k / 16) * TAU; ctx.fillStyle = SKYB[4]; ctx.fillRect(Math.round(X + Math.cos(a) * R), Math.round(Y + Math.sin(a) * R * 0.6), 1, 1); } return; }
      const v = (r.t - 0.7) / (r.dur - 0.7);
      if (!r.boom) { r.boom = 1; VX.billow(r.x, r.y, 5, "dust", { r: 6, sp: 50, rise: 14, size: 3, grow: 6, life: 0.6, a: 0.6 }); for (let k = 0; k < 8; k++) Combat.addPart({ x: r.x, y: r.y - 2, vx: rnd(-90, 90), vy: rnd(-120, -40), g: 300, life: 0.5, col: k % 2 ? SKYB[4] : SKYB[5], size: 1, kind: "ember", glow: true }); }
      if (v < 0.35) { arcLine(ctx, X + 6, Y - 140, X, Y, t, 8, SKYB, 2); arcLine(ctx, X - 4, Y - 90, X - 12, Y - 60, t, 4, SKYB, 5); }
      VX.shock(ctx, X, Y, r.R * 1.6, v, [SKYB[0], SKYB[2], SKYB[4], SKYB[5]], 9, 0.62);
      VX.cracks(ctx, X, Y, 20, Math.min(1, v * 2), ["#0a0c14", "#1a2030", "#2a3448", "#5a7090"], 9, 5, [160, 220, 255]);
    },
    glow(g, r, ox, oy) { if (r.t > 0.7) L0.glow(g, r.x - ox, r.y - oy - 30, 50, "150,210,255", 0.6 * (1 - (r.t - 0.7) / (r.dur - 0.7))); else if (r.t > 0) L0.glow(g, r.x - ox, r.y - oy, 18, "80,140,255", 0.2); },
  };
  // ---- drawn (Folk figure). Its skin is painted in a reserved tone and then filled with the night sky: a
  // dark void, a few stars drifting across it, brighter where it is lit
  const SW = 90, SH = 104, SFX = 45, SFY = 96;
  const VOID = [[6, 4, 14], [14, 10, 30], [26, 20, 52], [44, 36, 84], [70, 60, 120]].map((c) => pk(c[0], c[1], c[2]));
  const NACRE = [[30, 40, 60], [60, 90, 120], [110, 150, 170], [170, 200, 210], [226, 240, 240]].map((c) => pk(c[0], c[1], c[2]));
  const CRYS = [[60, 90, 140], [120, 170, 220], [190, 226, 255], [240, 250, 255]].map((c) => pk(c[0], c[1], c[2]));
  function paintStalker(e, B, t, G) {
    const st = e.state, u = e.st || 0, feet = F.feet(G, 1, 16, 3, 4), bob = -Math.abs(Math.sin(G.ph)) * 1.5 * G.mv;
    const lean = st === "thrust" ? 0.35 : st === "windThrust" ? -0.12 : st === "windThrow" ? -0.2 : 0.08;
    const hip = [SFX - 1, SFY - 36 + bob + (st === "windPlant" ? 3 : 0)], X = (x, y) => SFX + x + (y < hip[1] ? lean * (hip[1] - y) : 0);
    const ch = [X(1, hip[1] - 22), hip[1] - 22], sh = [X(2, hip[1] - 24), hip[1] - 24], neck = [X(5, hip[1] - 30), hip[1] - 30];
    // legs: thigh forward to the knee, shin back down to the ankle, a long foot forward to the toes
    for (const i of [1, 0]) {
      const ft = feet[i], toe = [SFX + ft.x + 5, SFY + ft.y - ft.lift], ank = [toe[0] - 7, toe[1] - 7 - ft.lift * 0.3], hx = hip[0] + (i ? -2 : 2);
      const [kx, ky] = F.ik(hx, hip[1], ank[0], ank[1], 14, 15, 1);
      F.limb(B, [[hx, hip[1]], [kx, ky], ank, toe], [3, 2, 1.4, 1], VOID, i ? 1 : 2);
      F.put(B, kx + 1, ky, NACRE[2]);
    }
    // the far arm (behind)
    const reach = st === "windThrust" ? [-10, -2] : st === "thrust" ? [24, -6] : st === "windThrow" ? [-14, -14] : st === "throw" ? [20, -4] : st === "windPlant" ? [10, 4] : [6, 8];
    const hand = [ch[0] + reach[0], ch[1] + 10 + reach[1]];
    { const s0 = [sh[0] - 3, sh[1]], fh = [ch[0] - 4, ch[1] + 16 + Math.sin(t * 2) * 1]; const [ex, ey] = F.ik(s0[0], s0[1], fh[0], fh[1], 10, 11, 1); F.limb(B, [s0, [ex, ey], fh], [1.8, 1.4, 1.2], VOID, 1); }
    // the body: narrow, tall, the mantle of plates on its shoulders
    F.cap(B, hip[0], hip[1], ch[0], ch[1], 3.6, 4.6, VOID, 2);
    for (let k = 0; k < 4; k++) F.ell(B, sh[0] - 3 + k * 2.2, sh[1] + 1 + k * 0.6, 3.6, 2.6, NACRE, 2 + (k % 2), { rot: -0.4 + k * 0.2 });
    // the neck and the long swept-back skull, four slit eyes
    F.cap(B, ch[0] + 1, ch[1] - 2, neck[0], neck[1], 1.8, 1.4, VOID, 2);
    const hd = [neck[0] + 3, neck[1] - 5];
    F.cap(B, hd[0] + 3, hd[1] + 1, hd[0] - 7, hd[1] - 6, 3.6, 2.4, VOID, 2);
    for (let k = 0; k < 5; k++) F.put(B, hd[0] - 4 - k, hd[1] - 8 - k * 0.6, NACRE[3 - (k > 2 ? 1 : 0)]);          // the crest along its skull
    const glowE = st.startsWith("wind") ? CRYS[3] : CRYS[2];
    F.put(B, hd[0] + 3, hd[1], glowE); F.put(B, hd[0] + 4, hd[1], glowE); F.put(B, hd[0] + 2, hd[1] - 2, glowE); F.put(B, hd[0] + 3, hd[1] - 2, CRYS[1]);
    // the near arm, and the spear in its hand (when it has it)
    { const s0 = [sh[0] + 2, sh[1] + 1]; const [ex, ey] = F.ik(s0[0], s0[1], hand[0], hand[1], 10, 11, -1); F.limb(B, [s0, [ex, ey], hand], [2, 1.5, 1.3], VOID, 2); }
    if (e.spear || st !== "throw") {
      const a = st === "windThrust" || st === "thrust" ? 0.05 : st === "windThrow" ? -0.25 : st === "windPlant" ? 1.45 : -1.25, ca = Math.cos(a), sa = Math.sin(a), L1 = 30, L2 = 26;
      for (let k = -L2; k <= L1; k++) { const x = hand[0] + ca * k, y = hand[1] + sa * k; F.put(B, x, y, k > L1 - 6 ? CRYS[3] : k % 5 === 0 ? CRYS[2] : CRYS[1]); if (k < L1 - 6) F.put(B, x - sa, y + ca, CRYS[0]); }
      for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) F.put(B, hand[0] + ca * (L1 - 4 + k) - sa * sd * (2 + k * 0.3), hand[1] + sa * (L1 - 4 + k) + ca * sd * (2 + k * 0.3), CRYS[k > 3 ? 3 : 2]);
      e._sp = [hand[0], hand[1], a, L1, L2];
    } else e._sp = null;
    // the skin becomes the sky: stars drifting through the dark
    const drift = Math.floor(t * 3);
    for (let y = 0; y < B.h; y++) for (let x = 0; x < B.w; x++) { const v = B.d[y * B.w + x]; if (v !== VOID[1] && v !== VOID[2] && v !== VOID[3]) continue; const h = H2(x + drift, y, 41); if (h > 0.965) B.d[y * B.w + x] = h > 0.99 ? pk(255, 255, 255) : v === VOID[3] ? pk(200, 210, 255) : pk(140, 150, 230); else if (H2((x >> 2) + drift, y >> 2, 42) > 0.8 && v !== VOID[1]) B.d[y * B.w + x] = pk(40, 26, 80); }
  }
  E.DRAW.stalker = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, f = e.face || 1, B = e._fb || (e._fb = F.buf(SW, SH)), dt = F.dtOf(e, t), G = F.gait(e, dt, 16);
    F.shadow(ctx, x, y, 10, 3, 0.36);
    F.figure(e, ctx, x, y, B, SFX, SFY, f, fl, (B2) => paintStalker(e, B2, t, G));
    // lightning crawling along the spear; more of it as it gathers
    if (e._sp && !fl) {
      const [hx, hy, a, L1, L2] = e._sp, wx = (px) => x + (px - SFX) * f, wy = (py) => y + (py - SFY), ax = Math.cos(a) * f, ay = Math.sin(a);
      const n = e.state.startsWith("wind") ? 3 : 1;
      for (let k = 0; k < n; k++) { if (H2(k, (t * 9) | 0, 5) < 0.4) continue; const s0 = -L2 + H2(k, (t * 9) | 0, 6) * (L1 + L2 - 10); arcLine(ctx, wx(hx) + ax * s0, wy(hy) + ay * s0, wx(hx) + ax * (s0 + 10), wy(hy) + ay * (s0 + 10), t, 3, SKYB, k); }
      if (g) L0.glow(g, wx(hx) + ax * L1, wy(hy) + ay * L1, e.state.startsWith("wind") ? 24 : 12, "150,210,255", 0.4);
      if (e.state === "windPlant" && e.st > 0.3) arcLine(ctx, wx(hx) + ax * L1, wy(hy) + ay * L1, x + f * 8, y, t, 4, SKYB, 9);
    }
    if (e.state === "windThrust" || e.state === "windThrow" || e.state === "windPlant") telegraph(ctx, x, y - 72, t);
    if (e.state === "windThrust") for (let s = 20; s < 80; s += 4) { ctx.fillStyle = `rgba(160,220,255,${0.45 * (1 - s / 90)})`; ctx.fillRect(Math.round(x + Math.cos(e.aim) * s), Math.round(y - 4 + Math.sin(e.aim) * s * 0.8), 2, 1); }
    if (g) L0.glow(g, x + f * 4, y - 66, 10, "150,210,255", 0.3);
  };
  E.NET.stalker = { ser: (q, o) => { o.am = r2(q.aim); o.sp = q.spear; }, app: (e, o) => { e.aim = o.am; e.spear = o.sp; } };

  // ================================================================== the Eclipse Herald ("Umbra Mask")
  // TRUTH. A herald of the sky's turning: it floats, tall, never touching the ground; its mask is split down
  //   the middle, the sun's face on one half (gold, rayed) and the moon's on the other (pale, a crescent and a
  //   star); its cloak is the same: one half warm solar gold that burns at the hem, the other the starry void.
  //   Behind its head a corona: a ring of light that is whole in the sun's stance and eclipsed in the moon's.
  //   It turns between them, the mask spinning.
  // FIGHT. Two stances. SOLAR CORONA: fast narrow golden rays, aimed where you are going, one after another
  //   (each shown first as a thin line). LUNAR UMBRA: crescents of shadow thrown out in a fan; they slow at
  //   the end of their reach, hang, and snap back to it (they hit going and coming).
  ST.umbra = { hp: 380, r: 10, mat: "flesh", kb: 30, noStun: true, fly: true, barY: 80, colors: ["#ffd27a", "#1a1030", "#c8b8ff"] };
  E.SETUP.umbra = (e) => { e.cd = rnd(1, 1.6); e.stance = Math.random() < 0.5 ? "sun" : "moon"; e.stT = 0; e.hitSet = {}; e.z = 22; e.rays = 0; e.spin = 0; };
  AI.umbra = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x), st = e.state, u = e.st; e.cd -= dt; e.stT += dt; e.moving = false;
    e.z = 22 + Math.sin(t * 1.6 + e.seed) * 3; e.face = Math.cos(toP) >= 0 ? 1 : -1;
    if (!e.alerted) return;
    if ((st === "idle" || st === "drift")) {
      e.state = "drift";
      const want = 120, rad = d > want + 30 ? 1 : d < want - 30 ? -1 : 0, a = toP + (rad === 0 ? Math.PI / 2 : rad < 0 ? Math.PI : 0);
      e.moving = tryMove(e, Math.cos(a) * 40 * dt, Math.sin(a) * 40 * dt);
      if (e.stT > 7) { e.state = "turn"; e.st = 0; e.stT = 0; sfx(api, "chime"); }
      else if (e.cd <= 0) {
        if (e.stance === "sun") { e.state = "aim"; e.st = 0; e.rays = 3; e.aim = aimRay(e, P); sfx(api, "wispBeam"); }
        else { e.state = "windWave"; e.st = 0; e.aim = toP; sfx(api, "inhale"); }
      }
    } else if (st === "turn") { e.spin = u / 0.7; if (u > 0.7) { e.stance = e.stance === "sun" ? "moon" : "sun"; e.spin = 0; e.state = "drift"; e.st = 0; e.cd = 0.6; Combat.addPart({ x: e.x, y: e.y - e.z - 40, vx: 0, vy: 0, g: 0, life: 0.3, col: "#ffffff", size: 3, kind: "star4" }); } }
    else if (st === "aim") {
      if (!(e.aim === e.aim) || e.aim === undefined) e.aim = aimRay(e, P);
      // the thin line first; then the ray, fast and narrow; then the next
      if (u < 0.3) e.aim += angDiff(aimRay(e, P), e.aim) * Math.min(1, dt * 6);
      if (u > 0.38) { L.fx.push({ kind: "solarray", x: e.x, y: e.y - e.z - 34, a: e.aim, t: 0, dur: 0.32, R: 320, dmg: 2 }); sfx(api, "strike"); e.rays--; if (e.rays > 0) { e.st = 0.05; e.aim = aimRay(e, P); } else { e.state = "drift"; e.st = 0; e.cd = rnd(1.3, 2); } }
    } else if (st === "windWave") {
      if (!(e.aim === e.aim) || e.aim === undefined) e.aim = toP;
      if (u > 0.7) { for (let k = -1; k <= 1; k++) L.fx.push({ kind: "lunacrescent", x: e.x, y: e.y - 8, a: e.aim + k * 0.42, owner: e.id, t: 0, dur: 2.4, R: 150, dmg: 2 }); e.state = "drift"; e.st = 0; e.cd = rnd(1.8, 2.4); sfx(api, "whoosh"); }
    }
  };
  // the ray's angle: from its raised hand to your chest, where you will be
  const aimRay = (e, P) => Math.atan2(P.y - 10 + (P.vy || 0) * 0.35 - (e.y - (e.z || 22) - 34), P.x + (P.vx || 0) * 0.35 - e.x);
  // a ray of the sun: a hair-thin line where it will go, then the ray (white core, gold, an orange edge),
  // gone almost at once, leaving a glowing scar on the ground that cools
  E.FX.solarray = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.16 || r.t > 0.26) return; const dx = q.x - r.x, dy = q.y - 10 - r.y, ca = Math.cos(r.a), sa = Math.sin(r.a), along = dx * ca + dy * sa, across = -dx * sa + dy * ca; if (along > 0 && along < r.R && Math.abs(across) < 7 && q._api.hurt(r.dmg || 2, q.x, q.y, "ray")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const ca = Math.cos(r.a), sa = Math.sin(r.a), X = r.x - ox, Y = r.y - oy, SUN = ["#3a1a04", "#a85010", "#f0a030", "#ffd870", "#fff2c0", "#ffffff"];
      if (r.t < 0.16) { for (let s = 6; s < r.R; s += 2) { if ((s / 2 + ((t * 30) | 0)) % 3 === 0) continue; ctx.fillStyle = "rgba(255,220,120,0.7)"; ctx.fillRect(Math.round(X + ca * s), Math.round(Y + sa * s + s * 0.11), 1, 1); } return; }
      const v = (r.t - 0.16) / (r.dur - 0.16);
      if (v < 0.4) VX.beam(ctx, X, Y, r.a, r.R, 2.6 * (1 - v), SUN, t, 3, 1);
      // sparks thrown where it passes nearest the ground
      if (!r.sp) { r.sp = 1; for (let k = 0; k < 10; k++) { const s = 60 + Math.random() * (r.R - 60); Combat.addPart({ x: r.x + ca * s, y: r.y + sa * s, vx: rnd(-40, 40), vy: rnd(-60, -10), g: 200, life: 0.5, col: k % 2 ? "#ffd870" : "#fff2c0", size: 1, kind: "ember", glow: true }); } }
    },
    glow(g, r, ox, oy) { if (r.t > 0.16) { const ca = Math.cos(r.a), sa = Math.sin(r.a); for (let s = 20; s < r.R; s += 50) L0.glow(g, r.x - ox + ca * s, r.y - oy + sa * s, 26, "255,200,90", 0.45 * (1 - (r.t - 0.16) / (r.dur - 0.16))); } },
  };
  // a crescent of shadow: out to the end of its reach, slowing; it hangs there; then snaps back to its owner
  const lunaPos = (r) => {
    const out = 0.9, hang = 0.5, back = r.dur - out - hang, b = (Level.cur.enemies || []).find((q) => q.id === r.owner), hx = b ? b.x : r.x, hy = b ? b.y - 8 : r.y;
    let d; if (r.t < out) { const u = r.t / out; d = r.R * (1 - Math.pow(1 - u, 3)); } else if (r.t < out + hang) d = r.R; else { const u = Math.min(1, (r.t - out - hang) / back); d = r.R * (1 - u * u * u); }
    const sx = r.t < out + hang ? r.x : hx, sy = r.t < out + hang ? r.y : hy;
    return [sx + Math.cos(r.a) * d, sy + Math.sin(r.a) * d * 0.8, r.t < out + hang ? 0 : 1];
  };
  E.FX.lunacrescent = {
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (t - (r.hitT[key] ?? -9) < 0.6) return; const [x, y] = lunaPos(r); if (Math.hypot(q.x - x, q.y - 8 - y) < 18 && q._api.hurt(r.dmg || 2, x, y, "crescent")) r.hitT[key] = t; },
    draw(ctx, r, ox, oy, t) {
      const [x, y, back] = lunaPos(r), a = r.a + (back ? Math.PI : 0), ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca, hang = r.t > 0.9 && r.t < 1.4;
      // a crescent: bowed forward, its horns trailing, a black body edged in pale moonlight, motes shed behind
      // a crescent of the moon's light round a core of shadow: a bright edge, a pale body darkening to violet,
      // a dark rim behind (so it reads on any ground), the horns trailing
      for (let s = -18; s <= 18; s += 0.6) {
        const f = Math.abs(s) / 18, bow = f * f * 11, w = 6.5 * Math.pow(1 - f, 0.6) + 0.8;
        for (let k = -1; k < w + 1; k++) { const px = x + nx * s - ca * (bow + k), py = y + ny * s * 0.8 - sa * (bow + k); ctx.fillStyle = k < 0 || k >= w ? "#0a0618" : k < 1 ? (hang && Math.sin(t * 30) > 0 ? "#ffffff" : "#f0f4ff") : k < 2.5 ? "#b8c0ff" : k < w * 0.65 ? "#6a62c8" : "#2c2468"; ctx.fillRect(Math.round(px - ox), Math.round(py - oy), 1, 1); }
      }
      if (Math.random() < 0.4) Combat.addPart({ x: x - ca * 8 + (Math.random() - 0.5) * 20 * Math.abs(nx), y: y - sa * 8, vx: -ca * 20, vy: -sa * 20 - 6, g: 0, life: 0.5, col: Math.random() < 0.5 ? "#c8d4ff" : "#6a5ab8", size: 1, kind: "ember", glow: true });
    },
    glow(g, r, ox, oy) { const [x, y] = lunaPos(r); L0.glow(g, x - ox, y - oy, 30, "170,180,255", 0.5); },
  };
  // drawn per pixel: the cloak a long bell tapering to tendrils (gold on its sun side, the starry void on its
  // moon side), thin hands, the split mask, the corona behind it
  const UW = 90, UH = 110, UCX = 45, UBY = 100;
  const GOLD = [[90, 40, 10], [160, 84, 20], [214, 140, 40], [246, 196, 90], [255, 236, 170]];
  function umbraBuf(e) { if (e._ub) return e._ub; const [cv, cx] = K.canvas(UW, UH), img = cx.createImageData(UW, UH); return (e._ub = { cv, cx, img, d: new Uint32Array(img.data.buffer) }); }
  E.DRAW.umbra = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 22, sun = e.stance === "sun", spin = e.spin || 0, U = umbraBuf(e), D = U.d;
    D.fill(0);
    const put = (px, py, c) => { px = Math.round(px); py = Math.round(py); if (px >= 0 && py >= 0 && px < UW && py < UH) D[py * UW + px] = fl ? 0xffffffff : c; };
    // which side is the sun's (the mask and cloak turn with it as it spins between stances)
    const flip = Math.cos(spin * Math.PI) * (e.face || 1);
    const top = UBY - 76, hem = UBY - 6;
    for (let py = top; py <= hem + 12; py++) {
      const v = (py - top) / (hem - top), half = py <= hem ? 5 + Math.pow(v, 0.8) * 15 : 0;
      if (py > hem) { // the tendrils of the hem
        for (let k = 0; k < 7; k++) { const tx = UCX - 18 + k * 6 + Math.sin(t * 2 + k + py * 0.2) * 2, len = 6 + (k * 5) % 9; if (py - hem < len) { const sideSun = (tx - UCX) * flip < 0; put(tx, py, sideSun ? pk(...GOLD[py - hem < len / 2 ? 2 : 1]) : pk(24, 16, 44)); } }
        continue;
      }
      for (let px = Math.floor(UCX - half - 1); px <= UCX + half + 1; px++) {
        const fx = (px - UCX) / Math.max(1, half); if (Math.abs(fx) > 1) continue;
        const fold = Math.sin(fx * 5 + Math.sin(t * 1.2 + py * 0.08) * 0.6 + py * 0.05), lit = -fx * 0.4 + fold * 0.35 + (1 - v) * 0.3, sideSun = fx * flip < 0;
        let c;
        if (sideSun) { const G2 = GOLD[lit > 0.45 ? 3 : lit > 0.05 ? 2 : lit > -0.35 ? 1 : 0]; c = pk(G2[0], G2[1], G2[2]); if (v > 0.85 && H2(px, py, (t * 8) | 0) > 0.7) c = pk(255, 200, 90); }
        else { c = lit > 0.4 ? pk(40, 30, 76) : lit > 0 ? pk(24, 18, 50) : pk(12, 8, 28); if (H2(px + Math.floor(t * 2), py, 51) > 0.96) c = H2(px, py, 52) > 0.5 ? pk(240, 240, 255) : pk(160, 170, 255); }
        if (Math.abs(fx) > 0.92) c = sideSun ? pk(60, 28, 8) : pk(6, 4, 14);
        if (Math.abs(px - UCX) < 0.6 && v > 0.1) c = pk(4, 2, 8);                                     // the seam between the halves
        put(px, py, c);
      }
    }
    // hands, thin and long-fingered, held out from the cloak (raised as it casts)
    const cast = e.state === "aim" || e.state === "windWave";
    for (const sd of [-1, 1]) { const hx = UCX + sd * (14 + (cast ? 6 : 0)), hy = top + 26 - (cast ? 8 : 0) + Math.sin(t * 2 + sd) * 1.5; for (let k = 0; k < 4; k++) for (let j = 0; j < 5; j++) put(hx + sd * j * 0.5 + (k - 1.5) * 0.9, hy + j, (sd * flip < 0) ? pk(...GOLD[3]) : pk(170, 180, 230)); }
    // the mask: an oval split down the middle; the sun's half gold, rayed, an eye; the moon's pale, a crescent
    const mx = UCX, my = top - 2, mw = 7 * Math.abs(Math.cos(spin * Math.PI)) + 1;
    for (let py = -10; py <= 10; py++) for (let px = -8; px <= 8; px++) {
      if ((px / mw) ** 2 + (py / 10) ** 2 > 1) continue;
      const sideSun = px * flip < 0, lit = (-px / 8) * 0.3 + (-py / 10) * 0.4;
      let c = sideSun ? pk(...GOLD[lit > 0.2 ? 4 : lit > -0.2 ? 3 : 2]) : (lit > 0.1 ? pk(220, 226, 240) : lit > -0.25 ? pk(170, 176, 200) : pk(110, 114, 150));
      if (px === 0) c = pk(20, 12, 24);
      if (py === -2 && Math.abs(px) >= 2 && Math.abs(px) <= 4) c = sideSun ? pk(60, 20, 0) : pk(20, 24, 60);                    // the eyes
      if (!sideSun && Math.hypot(px * flip - 3, py - 4) < 2.2 && Math.hypot(px * flip - 4, py - 3.4) > 1.6) c = pk(90, 96, 140); // the crescent
      if (sideSun && (py + 10) % 4 === 0 && Math.abs(px) > 3) c = pk(...GOLD[1]);                                              // the rays carved in it
      put(mx + px, my + py, c);
    }
    U.cx.putImageData(U.img, 0, 0);
    // the corona behind its head: whole and burning in the sun's stance; eclipsed (a black disc, a thin bright
    // rim, a diamond of light at one edge) in the moon's
    const cxs = x, cys = y - z - (UBY - my);
    const R = 15 + Math.sin(t * 3) * 0.8;
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * TAU + t * 0.4, ring = sun ? R + Math.sin(a * 7 + t * 5) * 2 : R;
      ctx.fillStyle = sun ? (k % 4 === 0 ? "#fff2c0" : "#f0a030") : (k % 8 === 0 ? "#ffffff" : "#8a8ac8");
      ctx.fillRect(Math.round(cxs + Math.cos(a) * ring), Math.round(cys + Math.sin(a) * ring), sun ? 2 : 1, 1);
      if (sun && k % 4 === 0) { ctx.fillStyle = "rgba(255,200,90,0.6)"; ctx.fillRect(Math.round(cxs + Math.cos(a) * (ring + 3)), Math.round(cys + Math.sin(a) * (ring + 3)), 1, 1); }
    }
    if (!sun) { ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(cxs + R * 0.7), Math.round(cys - R * 0.7), 2, 2); }
    F.shadow(ctx, x, y, 12, 3, 0.3);
    ctx.drawImage(U.cv, Math.round(x - UCX), Math.round(y - z - UBY));
    if (g) L0.glow(g, cxs, cys, 34, sun ? "255,190,80" : "150,150,255", sun ? 0.45 : 0.25);
    if (Math.random() < 0.2) Combat.addPart({ x: e.x + rnd(-14, 14), y: e.y - z + rnd(-10, 4), vx: rnd(-6, 6), vy: rnd(-16, -6), g: -2, life: 1, col: sun ? "#ffd870" : "#c8c8ff", size: 1, kind: "ember", glow: true });
    if (e.state === "aim" || e.state === "windWave") telegraph(ctx, x, y - z - 100, t);
  };
  E.NET.umbra = { ser: (q, o) => { o.sn = q.stance === "sun" ? 1 : 0; o.sp = r2(q.spin); o.z = r1(q.z); }, app: (e, o) => { e.stance = o.sn ? "sun" : "moon"; e.spin = o.sp; e.z = o.z; } };


  // ================================================================== THE ORRERY TITAN
  // TRUTH. An orrery is a machine of the heavens: a sun at the centre, rings of brass on which the planets ride
  //   round it, each at its own speed, the whole turning. This one is the anomaly itself: a star the size of a
  //   hut, caged in three tilted rings of old engraved brass that turn on their own axes, five worlds riding
  //   them (a red one, an ocean, a banded giant, a ringed one, a pale moon). It hangs over its crater.
  // FIGHT. Phase I, THE GREAT WHEEL: the star is shielded by its turning rings; you get your chance when they
  //   open. SYZYGY: the worlds slide into a line through the star (the line shows on the ground), and a beam
  //   fires the length of it both ways; after it the rings swing open and the star can be hurt. A world FLUNG
  //   from its ring sweeps round the crater close to the ground. STARFALL: stars drop where you stand.
  //   Phase II, COLLAPSE (at half): the rings break; the star goes dark (an eclipse with a burning rim), and
  //   its pull drags you in; the broken worlds circle it backward, low, fast; it lets out SUPERNOVA rings with
  //   gaps to slip through; touching the dark star burns.
  ST.orrery = { hp: 2800, r: 20, mat: "stone", kb: 0, noStun: true, boss: true, big: 40, name: "THE ORRERY TITAN", colors: ["#ffd870", "#8a6ae0", "#2a1a10"] };
  const OZ = 58;                // how high the star hangs over its crater
  const RINGS = [{ R: 30, tilt: 1.1, sp: 0.6 }, { R: 42, tilt: 0.55, sp: -0.4 }, { R: 54, tilt: 1.35, sp: 0.28 }];
  const WORLDS = [{ ring: 0, r: 5, c: [[60, 14, 10], [150, 50, 30], [210, 110, 70], [250, 180, 140]] }, { ring: 1, r: 6, c: [[8, 24, 60], [20, 70, 140], [60, 150, 200], [180, 230, 255]] }, { ring: 2, r: 8, c: [[50, 34, 20], [130, 96, 60], [200, 160, 110], [240, 220, 180]], bands: 1 }, { ring: 2, r: 6, c: [[40, 40, 30], [110, 100, 70], [180, 170, 130], [230, 226, 200]], ringed: 1 }, { ring: 1, r: 4, c: [[60, 60, 70], [130, 130, 140], [190, 190, 200], [240, 240, 250]] }];
  E.SETUP.orrery = (e) => { e.phase = 1; e.cd = 2.5; e.spin = 0; e.open = 0; e.hitSet = {}; e.wph = WORLDS.map((w, i) => i * 1.3); e.cx = e.x; e.cy = e.y; e.pull = 0; };
  // a point on ring k at angle th (relative to the star, z up), the ring turning on its own axis by time
  function ringPt(k, th, spin, open) { const Rg = RINGS[k], a = Rg.tilt + open * 0.9 * (k % 2 ? 1 : -1), b = spin * Rg.sp + k * 2.1, x = Math.cos(th) * Rg.R * (1 + open * 0.25), y0 = Math.sin(th) * Rg.R * (1 + open * 0.25); const y = y0 * Math.cos(a), z = y0 * Math.sin(a); return [x * Math.cos(b) - y * Math.sin(b), x * Math.sin(b) + y * Math.cos(b), z]; }
  AI.orrery = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st; e.cd -= dt; e.spin += dt * (e.phase >= 2 ? 1.7 : 1); e.moving = false;
    if (e.phase === 1 && e.hp < e.max * 0.5) { e.phase = 2; e.state = "collapse"; e.st = 0; L.banner = { title: "THE CORE COLLAPSES", sub: "Its heart has gone dark", t0: t }; Combat.shake = 1; sfx(api, "broodRoar"); sfx(api, "thunder"); for (let k = 0; k < 24; k++) Combat.addPart({ x: e.x + rnd(-50, 50), y: e.y - OZ + rnd(-30, 30), vx: rnd(-80, 80), vy: rnd(-60, 40), g: 260, life: 1.2, col: k % 2 ? "#c8a050" : "#6a4a20", size: 2, kind: "debris" }); }
    for (let i = 0; i < e.wph.length; i++) e.wph[i] += dt * (e.phase >= 2 ? -1.6 - i * 0.2 : 0.5 + i * 0.12);
    // (remade) it walks: a stalking stride toward you, keeping a claw's reach; the claw combo, the overhead slam,
    // the leap, as well as its work with the heavens
    const toP = Math.atan2(P.y - e.y, P.x - e.x), fast2 = e.phase >= 2 ? 1.3 : 1;
    e.face = Math.cos(toP) >= 0 ? 1 : -1;
    if ((st === "turn" || st === "dark" || st === "idle") && d > 60) { const nx = e.x + Math.cos(toP) * 42 * fast2 * dt, ny = e.y + Math.sin(toP) * 42 * fast2 * dt; if (!Level.solidAt(nx, ny) && !Level.solidAt(nx + Math.cos(toP) * 20, ny)) { e.x = nx; e.y = ny; e.moving = true; e.gp = (e.gp || 0) + dt * 0.9 * fast2; } }
    if (st === "clawW") { e.arm = -sm(u / 0.42); if (u > 0.45 / fast2) { e.state = "claw"; e.st = 0; e.hitSet = {}; e.cl = (e.cl || 0) + 1; e.aim = toP; sfx(api, "slash"); } return; }
    if (st === "claw") { e.arm = sm(Math.min(1, u / 0.12)); const hx = e.x + Math.cos(e.aim) * 34, hy = e.y + Math.sin(e.aim) * 22; for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; if (Math.hypot(q.x - hx, q.y - hy) < 32 && q._api.hurt(2, hx, hy, "claw")) e.hitSet[k] = 1; } if (u > 0.3) { if (e.cl < 2) { e.state = "clawW"; e.st = 0.15; } else { e.cl = 0; e.state = "slamW"; e.st = 0; sfx(api, "warcry"); } } return; }
    if (st === "slamW") { e.arm = 0; e.up = sm(u / 0.5); if (u > 0.55 / fast2) { e.state = "slam"; e.st = 0; e.hitSet = {}; e.up = 0; const sx = e.x + e.face * 30, sy = e.y + 6; L.fx.push({ kind: "titanslam", x: sx, y: sy, t: 0, dur: 1.2 }); Combat.shake = Math.min(1, Combat.shake + 0.7); sfx(api, "stone"); for (const q of E.alive || []) if (Math.hypot(q.x - sx, (q.y - sy) / 0.7) < 46) q._api.hurt(2, sx, sy, "claw"); } return; }
    if (st === "slam") { if (u > 0.2) { e.state = "recover"; e.st = 0; e.open = 1; } return; }
    if (st === "recover") { e.open = 1; if (u > 1.2) { e.state = e.phase >= 2 ? "dark" : "turn"; e.st = 0; e.cd = rnd(1, 1.6); } return; }
    if (st === "leapW") { e.crouch = sm(u / 0.55); if (u < 0.5) { e.tx += (P.x - e.tx) * Math.min(1, dt * 4); e.ty += (P.y - e.ty) * Math.min(1, dt * 4); } if (u > 0.6 / fast2) { e.state = "leap"; e.st = 0; e.x0 = e.x; e.y0 = e.y; e.crouch = 0; sfx(api, "whoosh"); } return; }
    if (st === "leap") { const k = Math.min(1, u / 0.55); e.x = e.x0 + (e.tx - e.x0) * sm(k); e.y = e.y0 + (e.ty - e.y0) * sm(k); e.z = Math.sin(k * Math.PI) * 60; if (k >= 1) { e.z = 0; e.state = "slam"; e.st = 0.1; L.fx.push({ kind: "titanslam", x: e.x, y: e.y, t: 0, dur: 1.2 }); Combat.shake = 1; sfx(api, "stone"); for (const q of E.alive || []) if (Math.hypot(q.x - e.x, (q.y - e.y) / 0.7) < 44) q._api.hurt(2, e.x, e.y, "stone"); } return; }
    e.armor = e.phase === 1 ? (e.open > 0.5 ? 0.6 : 2.4) : 1;
    e.open = Math.max(0, e.open - dt * (st === "opened" ? 0 : 0.8));
    if (!e.alerted) return;
    if (e.phase === 1) {
      if (st === "idle" || st === "turn") {
        e.state = "turn";
        if (e.cd <= 0 && d < 74 && Math.random() < 0.55) { e.state = "clawW"; e.st = 0; e.cl = 0; sfx(api, "growl"); }
        else if (e.cd <= 0 && d > 120 && Math.random() < 0.3) { e.state = "leapW"; e.st = 0; e.tx = P.x; e.ty = P.y; L.fx.push({ kind: "titanmark", src: e, t: 0, dur: 1.2 }); sfx(api, "growl"); }
        else if (e.cd <= 0) { const r = Math.random(); if (r < 0.45) { e.state = "align"; e.st = 0; e.al = Math.atan2(P.y - e.y, P.x - e.x) + rnd(-0.3, 0.3); sfx(api, "chime"); } else if (r < 0.75) { e.state = "fling"; e.st = 0; e.fw = (Math.random() * 5) | 0; e.fa = Math.atan2(P.y - e.y, P.x - e.x) + Math.PI; e.hitSet = {}; sfx(api, "whoosh"); } else { e.state = "starfall"; e.st = 0; sfx(api, "stormCast"); } }
      } else if (st === "align") {
        if (!(e.al === e.al) || e.al === undefined) e.al = Math.atan2(P.y - e.y, P.x - e.x);
        // the worlds slide into a line; the line burns into the ground; then the beam
        if (u > 1.3) { e.state = "beam"; e.st = 0; e.hitSet = {}; Combat.shake = Math.min(1, Combat.shake + 0.5); sfx(api, "plasmaNova"); }
      } else if (st === "beam") {
        if (u < 0.6) for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; const dx = q.x - e.x, dy = q.y - e.y, across = -dx * Math.sin(e.al) + dy * Math.cos(e.al); if (Math.abs(across) < 11 && q._api.hurt(2, q.x - Math.sin(e.al) * 10, q.y, "beam")) e.hitSet[k] = 1; }
        if (u > 0.7) { e.state = "opened"; e.st = 0; e.open = 1; sfx(api, "stoneWake"); }
      } else if (st === "opened") { if (u > 3) { e.state = "turn"; e.st = 0; e.cd = rnd(1.2, 2); } }
      else if (st === "fling") {
        if (e.fw === undefined) { e.fw = 0; e.fa = Math.atan2(P.y - e.y, P.x - e.x) + Math.PI; e.hitSet = {}; }
        // one world leaves its ring and sweeps round the crater, low, then goes back
        const ang = e.fa + sm(u / 3.6) * TAU * 1.1, R = 40 + 120 * Math.sin(Math.min(1, u / 3.6) * Math.PI);
        e.fx = e.x + Math.cos(ang) * R; e.fy = e.y + Math.sin(ang) * R * 0.75;
        for (const q of E.alive || []) { const k = keyOf(q); if (t - (e.hitSet[k] || -9) < 0.8) continue; if (Math.hypot(q.x - e.fx, (q.y - e.fy) / 0.8) < WORLDS[e.fw].r + 9 && q._api.hurt(2, e.fx, e.fy, "world")) e.hitSet[k] = t; }
        if (u > 3.6) { e.state = "turn"; e.st = 0; e.cd = rnd(1, 1.6); e.fx = null; }
      } else if (st === "starfall") {
        if (!e.fell && u > 0.5) { e.fell = 1; for (const q of E.alive || []) for (let k = 0; k < 10; k++) { const a = rnd(0, TAU), r = k < 2 ? rnd(0, 8) : rnd(16, 90); L.fx.push({ kind: "starfall", x: q.x + (q.vx || 0) * 0.3 + Math.cos(a) * r, y: q.y + (q.vy || 0) * 0.3 + Math.sin(a) * r * 0.7, t: -k * 0.1, dur: 1.2, R: 13, dmg: 2 }); } }
        if (u > 2) { e.fell = 0; e.state = "turn"; e.st = 0; e.cd = rnd(1, 1.6); }
      }
    } else {
      // the dark star's pull: you are dragged toward it (step by step, never through a wall)
      if (st !== "collapse") { const dx = e.x - P.x, dy = e.y - P.y, dd = Math.hypot(dx, dy); if (dd > 30 && dd < 380) { const k = 34 * dt * (1 - dd / 420); const nx = P.x + (dx / dd) * k, ny = P.y + (dy / dd) * k; if (!Level.solidAt(nx, ny)) { P.x = nx; P.y = ny; } } }
      if (st === "collapse") { if (u > 1.6) { e.state = "dark"; e.st = 0; e.cd = 1; } }
      else if (st === "dark" || st === "idle" || st === "turn") {
        e.state = "dark";
        if (e.cd <= 0 && d < 74 && Math.random() < 0.5) { e.state = "clawW"; e.st = 0; e.cl = 0; sfx(api, "growl"); }
        else if (e.cd <= 0 && d > 120 && Math.random() < 0.3) { e.state = "leapW"; e.st = 0; e.tx = P.x; e.ty = P.y; L.fx.push({ kind: "titanmark", src: e, t: 0, dur: 1.2 }); sfx(api, "growl"); }
        else if (e.cd <= 0) { if (Math.random() < 0.55) { e.state = "nova"; e.st = 0; sfx(api, "inhale"); } else { e.state = "starfall"; e.st = 0; sfx(api, "stormCast"); } }
      } else if (st === "nova") { if (u > 0.8 && !e.novaD) { e.novaD = 1; const g0 = rnd(0, TAU); L.fx.push({ kind: "nova", x: e.x, y: e.y, t: 0, dur: 1.8, R: 300, gaps: [g0, g0 + Math.PI * (0.7 + Math.random() * 0.6)], dmg: 2 }); Combat.shake = Math.min(1, Combat.shake + 0.4); sfx(api, "plasmaNova"); } if (u > 1.6) { e.novaD = 0; e.state = "dark"; e.st = 0; e.cd = rnd(1.4, 2.2); } }
      else if (st === "starfall") { if (!e.fell && u > 0.4) { e.fell = 1; for (const q of E.alive || []) for (let k = 0; k < 12; k++) { const a = rnd(0, TAU), r = k < 2 ? rnd(0, 8) : rnd(16, 100); L.fx.push({ kind: "starfall", x: q.x + (q.vx || 0) * 0.3 + Math.cos(a) * r, y: q.y + (q.vy || 0) * 0.3 + Math.sin(a) * r * 0.7, t: -k * 0.08, dur: 1.1, R: 13, dmg: 2 }); } } if (u > 1.8) { e.fell = 0; e.state = "dark"; e.st = 0; e.cd = rnd(1.2, 1.8); } }
      // the broken worlds circling it backward, low; and the dark star burns whoever touches it
      for (const q of E.alive || []) {
        const k = keyOf(q); if (t - (e.hitSet[k] || -9) < 0.9) continue;
        if (Math.hypot(q.x - e.x, (q.y - e.y) / 0.75) < 30) { if (q._api.hurt(2, e.x, e.y, "star")) e.hitSet[k] = t; continue; }
        for (let i = 0; i < 3; i++) { const [wx, wy] = lowWorld(e, i); if (Math.hypot(q.x - wx, q.y - wy) < WORLDS[i * 2 % 5].r + 8 && q._api.hurt(2, wx, wy, "world")) { e.hitSet[k] = t; break; } }
      }
    }
  };
  // in the collapse three worlds circle low round the dark star, each at its own radius
  const lowWorld = (e, i) => { const a = e.wph[i] * 1.3, R = 70 + i * 36; return [e.x + Math.cos(a) * R, e.y + Math.sin(a) * R * 0.72]; };
  E.ON_DEATH.orrery = (e) => { Combat.shake = 1; for (let k = 0; k < 60; k++) { const a = Math.random() * TAU, sp = 40 + Math.random() * 160; Combat.addPart({ x: e.x, y: e.y - OZ, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7, drag: 1.5, g: 30, life: 1 + Math.random(), col: k % 3 ? "#c8b8ff" : "#ffffff", size: 1, kind: "ember", glow: true }); } };
  // a star falling where you stand: its mark tightening on the ground, the star streaking down, a burst
  E.FX.starfall = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.62 || r.t > 0.74) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(r.dmg || 2, r.x, r.y, "star")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      if (r.t < 0) return; const X = r.x - ox, Y = r.y - oy;
      if (r.t < 0.65) { const u = r.t / 0.65, R = r.R * (1.5 - u * 0.5); ctx.fillStyle = `rgba(90,70,200,${0.12 + u * 0.25})`; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), R, R * 0.6, 0, 0, TAU); ctx.fill(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + u * 2; ctx.fillStyle = STAR[4]; ctx.fillRect(Math.round(X + Math.cos(a) * R), Math.round(Y + Math.sin(a) * R * 0.6), 2, 1); } const h = (1 - u) * (1 - u) * 160; for (let k = 0; k < 12; k++) { ctx.fillStyle = k < 2 ? STAR[5] : k < 5 ? STAR[4] : STAR[3]; ctx.fillRect(Math.round(X + h * 0.3 + k * 0.4), Math.round(Y - h - k * 1.6), k < 3 ? 2 : 1, 1); } return; }
      const v = (r.t - 0.65) / (r.dur - 0.65);
      if (!r.boom) { r.boom = 1; VX.billow(r.x, r.y - 4, 4, "hex", { r: 5, sp: 40, rise: 20, size: 3, grow: 6, life: 0.7, a: 0.7 }); for (let k = 0; k < 8; k++) Combat.addPart({ x: r.x, y: r.y - 2, vx: rnd(-80, 80), vy: rnd(-100, -30), g: 240, life: 0.5, col: k % 2 ? STAR[4] : STAR[5], size: 1, kind: "ember", glow: true }); }
      VX.shock(ctx, X, Y, r.R * 1.5, v, [STAR[1], STAR[2], STAR[4], STAR[5]], 6, 0.62);
      VX.cracks(ctx, X, Y, 16, Math.min(1, v * 2), ["#0a0818", "#1e1838", "#2e2850", "#6a5aa8"], 6, 5, [180, 160, 255]);
    },
    glow(g, r, ox, oy) { if (r.t > 0.62) L0.glow(g, r.x - ox, r.y - oy, 40, "170,150,255", 0.6 * (1 - (r.t - 0.62) / (r.dur - 0.62))); },
  };
  // a supernova ring: a band of white-violet fire rolling out over the crater, two gaps in it
  E.FX.nova = {
    rad(r) { return r.R * (1 - Math.pow(1 - Math.min(1, r.t / r.dur), 1.8)); },
    gap(r, a) { for (const g of r.gaps) { const da = Math.atan2(Math.sin(a - g), Math.cos(a - g)); if (Math.abs(da) < 0.32) return true; } return false; },
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key]) return; const rad = E.FX.nova.rad(r), dx = q.x - r.x, dy = (q.y - 6 - r.y) / 0.7, d = Math.hypot(dx, dy); if (Math.abs(d - rad) < 9 && !E.FX.nova.gap(r, Math.atan2(dy, dx)) && q._api.hurt(r.dmg || 2, r.x, r.y, "nova")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const rad = E.FX.nova.rad(r), X = r.x - ox, Y = r.y - oy, n = Math.round(rad * 2.4), fade = 1 - Math.max(0, (r.t / r.dur - 0.75) * 4);
      ctx.globalAlpha = fade;
      for (let k = 0; k < n; k++) { const a = (k / n) * TAU; if (E.FX.nova.gap(r, a)) continue; const ca = Math.cos(a), sa = Math.sin(a); for (let j = 0; j < 8; j++) { const rr = rad - j + Math.sin(a * 9 + t * 20) * 1.2; ctx.fillStyle = j < 1 ? STAR[5] : j < 3 ? STAR[4] : j < 5 ? STAR[3] : STAR[2]; ctx.fillRect(Math.round(X + ca * rr), Math.round(Y + sa * rr * 0.7), 1, 1); } }
      // the gaps' edges flare so you can see where to go
      for (const g of r.gaps) for (const sd of [-1, 1]) { const a = g + sd * 0.32; ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(X + Math.cos(a) * rad) - 1, Math.round(Y + Math.sin(a) * rad * 0.7) - 1, 3, 3); }
      ctx.globalAlpha = 1;
    },
    glow(g, r, ox, oy) { const rad = E.FX.nova.rad(r); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; if (E.FX.nova.gap(r, a)) continue; L0.glow(g, r.x - ox + Math.cos(a) * rad, r.y - oy + Math.sin(a) * rad * 0.7, 40, "190,170,255", 0.35 * (1 - r.t / r.dur)); } },
  };
  // ---- drawn: a buffer round the star; rings drawn as bands of engraved brass, back halves first, then the
  // star, then their front halves and the worlds, each world a shaded sphere of its own
  function sphere(put, cx, cy, R, C, t, o) {
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const q = (x * x + y * y) / (R * R); if (q > 1) continue;
      const nz = Math.sqrt(1 - q), l = (-x * 0.6 - y * 0.7) / R + nz * 0.6;
      let i = l > 0.85 ? 3 : l > 0.35 ? 2 : l > -0.15 ? 1 : 0;
      if (o.bands && Math.sin((y + Math.sin(x * 0.4 + t) * 0.6) * 1.6) > 0.5 && i > 0) i--;
      if (o.land && K.noise((x + o.seed) / 3, y / 3) > 0.62 && i > 0) i = Math.min(3, i) === 3 ? 2 : i;
      put(cx + x, cy + y, C[i], q > 0.85 ? 1 : 0);
    }
    if (o.ringed) for (let a = 0; a < TAU; a += 0.08) { const x = Math.cos(a) * R * 1.8, y = Math.sin(a) * R * 0.5; if (y < 0 && x * x / (R * R) + (y * y) / (R * R) < 1) continue; put(cx + x, cy + y, C[3], 0); }
  }
  // ---- THE TITAN (remade after the user's concept, on a rig): a tall insectoid alien standing on the crater floor.
  // A carapace of blue-grey plates, mottled with rust, scored with seams in which veins of cyan and magenta glow and
  // pulse; a narrow ribbed waist; a broad chest with the star burning magenta in it (in the collapse, dark with a
  // burning rim); great spined shoulder plates; long arms with spiked forearms and three hooked claws at each hand,
  // hanging low as it stalks, raised when it works the heavens; digitigrade legs (the knee forward, the ankle high)
  // on clawed feet; a crested helm with a diamond of cyan light for a face, two pairs of curved mandibles that work,
  // and antennae that sway.
  const TI = [[12, 14, 24], [26, 30, 48], [44, 50, 74], [66, 74, 102], [94, 102, 134], [130, 138, 166]];
  const RUST2 = [[86, 50, 30], [130, 84, 50], [170, 120, 74], [206, 160, 104]];
  function drawTitan(B, e, t, p2) {
    const f = e.face || 1, C = B.C, base = B.H - 14, st = e.state || "", gp = e.gp || 0, mv = e.moving ? 1 : 0, br = Math.sin(t * 1.6) * 1;
    const up = /align|beam|starfall|nova/.test(st) ? 1 : (e.up || 0), arm = e.arm || 0, crouch = e.crouch || 0;
    const Pt = (lx, ly) => [C + lx * f, base - ly];
    const pulse = (k) => 0.5 + 0.5 * Math.sin(t * 3 - k * 0.15);
    // a plate: shaded chitin with rust patches and a glowing vein down its seam
    const plate = (a, b, w0, w1, lit, vein) => {
      RS.seg(B, a, b, w0, w1, TI, lit);
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      for (let i = 0; i <= L; i += 1) { const fr = i / L, w = w0 + (w1 - w0) * fr; for (let q = -w * 0.7; q <= w * 0.7; q += 1) { const px = a[0] + dx * fr + nx * q, py = a[1] + dy * fr + ny * q; if (K.noise(px * 0.22 + 7, py * 0.22) > 0.68) B.put(px, py, RS.shade(RUST2, 0.4 + lit * 0.5 + (q < 0 ? 0.15 : 0), px, py)); } if (vein && (i % 1 === 0)) { const v = pulse(i), c = vein > 0 ? [Math.round(60 + 40 * v), Math.round(200 + 50 * v), 255] : [Math.round(200 + 50 * v), 60, Math.round(200 + 40 * v)]; B.put(a[0] + dx * fr + nx * w * 0.15 * Math.sin(i * 0.4), a[1] + dy * fr + ny * w * 0.15 * Math.sin(i * 0.4), c); } }
    };
    const hipH = 44 - crouch * 14 + Math.abs(Math.sin(gp * Math.PI * 2)) * 2 * mv, shH = 92 - crouch * 16 + br, sh = Pt(2, shH);
    // ---- legs: hip -> knee (forward) -> ankle (high, back) -> clawed foot
    const leg = (near, ph) => {
      const [sx, lift] = RS.stepFoot(ph, 9, 6); const foot = Pt((near ? 6 : -8) + sx * mv, lift * mv), ankle = [foot[0] - f * 5, foot[1] - 14], hip = Pt(near ? 5 : -6, hipH);
      const knee = RS.ik2(hip, ankle, 22, 20, -f), lit = near ? 0.1 : -0.25;
      plate(hip, knee, 7, 5.5, lit, near ? 1 : -1); plate(knee, ankle, 5, 3.4, lit, near ? -1 : 1); RS.seg(B, ankle, foot, 3.4, 2.6, TI, lit);
      for (let k = -1; k <= 1; k++) { const a = (f > 0 ? 0 : Math.PI) + k * 0.5; RS.seg(B, foot, [foot[0] + Math.cos(a) * 7, foot[1] + Math.sin(a) * 2 + 1], 1.4, 0.4, [[150, 150, 190], [190, 190, 220], [230, 230, 250]], 0.2, { rim: false }); }
    };
    // ---- an arm: shoulder -> elbow -> wrist, the forearm spiked, three hooked claws
    const armDraw = (near) => {
      const s2 = near ? 1 : -1, root = Pt(near ? 16 : -14, shH - 4);
      let hand;
      if (st === "claw" || st === "clawW") hand = near ? Pt(30 + arm * 18, shH - 26 + arm * 6) : Pt(-10, shH - 44);
      else if (st === "slamW" || st === "slam" || st === "leap") hand = Pt((near ? 14 : 4) + (st === "slam" ? 22 : 0), st === "slam" ? 10 : shH + 34 * (e.up || 1));
      else if (up > 0.5) hand = Pt(near ? 30 : -24, shH + 26 + Math.sin(t * 2 + s2) * 4);
      else hand = Pt((near ? 18 : -12) + Math.sin(gp * Math.PI * 2 + (near ? 0 : Math.PI)) * 6 * mv, shH - 56);
      const el = RS.ik2(root, hand, 28, 28, near ? f : -f), lit = near ? 0.15 : -0.25;
      plate(root, el, 6, 5, lit, near ? 1 : -1); plate(el, hand, 5, 4, lit, near ? -1 : 1);
      for (let k = 0; k < 3; k++) { const fr = 0.25 + k * 0.25, px = el[0] + (hand[0] - el[0]) * fr, py = el[1] + (hand[1] - el[1]) * fr; RS.seg(B, [px, py], [px - f * 5, py - 4], 1.4, 0.3, TI, lit + 0.2, { rim: false }); }
      // the claws: three long hooks curling forward
      const da = Math.atan2(hand[1] - el[1], hand[0] - el[0]);
      for (let c = -1; c <= 1; c++) { let px = hand[0], py = hand[1], a = da + c * 0.4; const pts = [[px, py]]; for (let k = 0; k < 7; k++) { a += 0.16 * f * (c === 0 ? 1 : 0.8); px += Math.cos(a) * 2.6; py += Math.sin(a) * 2.6; pts.push([px, py]); } for (let k = 0; k + 1 < pts.length; k++) RS.seg(B, pts[k], pts[k + 1], 1.8 - k * 0.22, 1.6 - k * 0.22, [[90, 70, 130], [150, 120, 190], [200, 180, 240], [240, 230, 255]], lit + 0.2, { rim: false }); }
    };
    leg(false, gp + 0.5); armDraw(false);
    // ---- the body: pelvis plate, the ribbed waist, the broad chest
    RS.poly(B, [Pt(-10, hipH + 6), Pt(12, hipH + 6), Pt(9, hipH - 6), Pt(-8, hipH - 6)], (x, y) => RS.shade(TI, 0.45 - (x - C) * f * 0.01, x, y));
    for (let k = 0; k < 6; k++) { const ly = hipH + 8 + k * 5.5, w = 6 + k * 0.4; RS.seg(B, Pt(-w, ly), Pt(w, ly + 1), 2.6, 2.6, TI, 0.1 - k * 0.02); B.put(...Pt(0, ly), [200 + 40 * pulse(k * 6), 60, 220]); }
    RS.poly(B, [Pt(-17, shH + 4), Pt(19, shH + 6), Pt(15, shH - 14), Pt(7, shH - 28), Pt(-6, shH - 28), Pt(-14, shH - 14)], (x, y) => { const lx = (x - C) * f, ly = base - y; let c = RS.shade(TI, 0.5 - lx * 0.012 + (ly - shH) * 0.012 + (Math.abs(lx - 1) < 1 ? -0.2 : 0), x, y); if (K.noise(x * 0.2 + 3, y * 0.2) > 0.7) c = RS.shade(RUST2, 0.5, x, y); if (Math.abs(K.noise(x * 0.17 + 9, y * 0.17) - 0.5) < 0.03) c = (x + y) % 2 ? [90, 230, 255] : [230, 80, 230]; return c; });
    // the star in its chest (the chest plates parting when it's open)
    const core = Pt(1, shH - 10), open = e.open || 0, SR = 5 + Math.sin(t * 4) * 0.6 + open * 3;
    if (open > 0.1) for (const s3 of [-1, 1]) RS.seg(B, [core[0] + s3 * (4 + open * 6), core[1] - 9], [core[0] + s3 * (4 + open * 8), core[1] + 9], 2, 2, TI, 0.3);
    for (let py = -SR; py <= SR; py += 0.5) for (let px = -SR; px <= SR; px += 0.5) { const q = Math.hypot(px, py) / SR; if (q > 1) continue; const c = !p2 ? (q < 0.35 ? [255, 240, 255] : q < 0.7 ? [240, 110, 230] : [160, 40, 170]) : q > 0.78 ? (Math.sin(t * 9 + px) > 0 ? [255, 170, 255] : [200, 90, 220]) : [4, 2, 10]; B.put(core[0] + px, core[1] + py, c); }
    // the shoulders: great plates with spines
    for (const near of [false, true]) { const s2 = near ? 1 : -1, sp = Pt(near ? 18 : -15, shH + 2); RS.poly(B, [[sp[0] - 9, sp[1] + 4], [sp[0] + 9 * f * s2 * 0 + 9, sp[1] + 2], [sp[0] + 7, sp[1] - 8], [sp[0] - 7, sp[1] - 8]], (x, y) => { let c = RS.shade(TI, 0.62 + (near ? 0.08 : -0.18) - (y - sp[1]) * 0.02, x, y); if (K.noise(x * 0.25, y * 0.25 + 5) > 0.66) c = RS.shade(RUST2, 0.6, x, y); return c; }); for (let k = 0; k < 3; k++) RS.seg(B, [sp[0] - 6 + k * 5, sp[1] - 7], [sp[0] - 8 + k * 5 - f * 2, sp[1] - 16 - (k % 2) * 4], 1.6, 0.3, TI, 0.3, { rim: false }); }
    leg(true, gp); armDraw(true);
    // ---- the head: the crested helm, the diamond of light for a face, the mandibles working, antennae
    const hd = Pt(4, shH + 16 + br * 0.5), mw = Math.sin(t * 5) * 1.2 + (st === "clawW" || st === "slamW" ? 2 : 0);
    RS.poly(B, [[hd[0] - 8, hd[1] + 3], [hd[0] + 8, hd[1] + 3], [hd[0] + 9, hd[1] - 6], [hd[0] + 3, hd[1] - 16], [hd[0] - 3, hd[1] - 16], [hd[0] - 9, hd[1] - 6]], (x, y) => RS.shade(TI, 0.55 - (x - hd[0]) * f * 0.02 + (hd[1] - y) * 0.012, x, y));
    RS.poly(B, [[hd[0] - 4, hd[1] - 16], [hd[0] + 4, hd[1] - 16], [hd[0] + f * 10, hd[1] - 26], [hd[0] + f * 6, hd[1] - 14]], (x, y) => RS.shade(TI, 0.5, x, y));
    for (let py = -6; py <= 6; py++) for (let px = -4; px <= 4; px++) if (Math.abs(px) / 4 + Math.abs(py) / 6 <= 1) B.put(hd[0] + px + f, hd[1] - 6 + py, p2 ? [200, 160, 255] : (Math.abs(px) < 2 && Math.abs(py) < 3 ? [230, 255, 255] : [80, 220, 255]));
    for (const s3 of [-1, 1]) for (const pair of [0, 1]) { let px = hd[0] + s3 * (2 + pair * 2), py = hd[1] + 2, a = Math.PI / 2 + s3 * (0.3 + mw * 0.12 + pair * 0.3); for (let k = 0; k < 6; k++) { a -= s3 * 0.2; px += Math.cos(a) * 1.4; py += Math.sin(a) * 1.4; B.put(px, py, k > 4 ? [230, 220, 250] : [150, 140, 180]); } }
    // the antennae: long, curved back, swaying (simulated)
    const holder = e; const roots = [[hd[0] - 3, hd[1] - 14], [hd[0] + 3, hd[1] - 14]];
    holder._ant = RS.strands(holder._ant || [], roots, 8, 4, 1 / 60, { g: -40, drag: 3, wind: -f * 160 + Math.sin(t * 1.3) * 60 });
    for (const S2 of holder._ant) for (let i = 0; i + 1 < S2.length; i++) RS.seg(B, [S2[i].x, S2[i].y], [S2[i + 1].x, S2[i + 1].y], 0.9 - i * 0.08, 0.8 - i * 0.08, TI, 0.3, { rim: false });
  }
  E.DRAW.orrery = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, p2 = e.phase >= 2, z = e.z || 0;
    F.shadow(ctx, x, y, 34, 9, 0.4);
    const B = RS.buf(e, "_ot", 240, 230); B.clear(); B.fl = fl;
    drawTitan(B, e, t, p2);
    // the worlds it works (phase I): five small spheres circling its chest on a tilted orbit, behind it or before it
    const worlds = [];
    if (!p2) for (let i = 0; i < WORLDS.length; i++) {
      if (e.state === "fling" && e.fw === i) continue;
      let a = e.wph[i] * 0.8 + i * 1.25, R = 46 + i * 6;
      if (e.state === "align" || e.state === "beam") { const k = sm(Math.min(1, (e.st || 0) / 1)), sd = i % 2 ? 1 : -1; a = a + (e.al + (sd > 0 ? 0 : Math.PI) - a) * k; R = R * (1 - k) + (30 + i * 12) * k; }
      worlds.push({ i, x: x + Math.cos(a) * R, y: y - 70 - z + Math.sin(a) * R * 0.35, back: Math.sin(a) < 0 });
    }
    const drawWorld = (w) => { const W2 = WORLDS[w.i]; sphere((a, b, c) => { ctx.fillStyle = fl ? "#fff" : `rgb(${c[0]},${c[1]},${c[2]})`; ctx.fillRect(Math.round(a), Math.round(b), 1, 1); }, w.x, w.y, Math.max(3, W2.r - 1), W2.c, t, { bands: W2.bands, ringed: W2.ringed, land: w.i === 1, seed: w.i * 9 }); };
    for (const w of worlds) if (w.back) drawWorld(w);
    B.draw(ctx, x, y - z - B.H / 2 + 14);
    for (const w of worlds) if (!w.back) drawWorld(w);
    if (g) { L0.glow(g, x, y - z - 78, p2 ? 40 : 60, p2 ? "190,120,255" : "240,120,230", p2 ? 0.4 : 0.5); L0.glow(g, x, y, 80, p2 ? "120,90,255" : "200,140,255", 0.14); }
    // the worlds of the collapse, low and circling backward
    if (p2) for (let i = 0; i < 3; i++) { const [wx, wy] = lowWorld(e, i), W2 = WORLDS[i * 2 % 5]; F.shadow(ctx, wx - ox, wy - oy + 4, W2.r, 2, 0.4); sphere((a, b, c) => { ctx.fillStyle = fl ? "#fff" : `rgb(${c[0]},${c[1]},${c[2]})`; ctx.fillRect(Math.round(a), Math.round(b), 1, 1); }, wx - ox, wy - oy - 6, W2.r, W2.c, t, { bands: W2.bands, ringed: W2.ringed, seed: i }); }
    // a flung world, sweeping low with a trail
    if (e.state === "fling" && e.fx !== undefined && e.fx !== null) { const W2 = WORLDS[e.fw]; F.shadow(ctx, e.fx - ox, e.fy - oy + 4, W2.r + 1, 2, 0.4); sphere((a, b, c) => { ctx.fillStyle = fl ? "#fff" : `rgb(${c[0]},${c[1]},${c[2]})`; ctx.fillRect(Math.round(a), Math.round(b), 1, 1); }, e.fx - ox, e.fy - oy - 8, W2.r + 2, W2.c, t, { bands: W2.bands, ringed: W2.ringed, seed: 3 }); }
    // the alignment's line burning into the ground, then the beam both ways (from the star in its chest down)
    if (e.state === "align") { const k = Math.min(1, e.st / 1.3), ca = Math.cos(e.al), sa = Math.sin(e.al); for (let s2 = -320; s2 < 320; s2 += 3) { if ((Math.abs(s2) / 3 + ((t * 20) | 0)) % 4 === 0 || Math.abs(s2) > 320 * k) continue; ctx.fillStyle = `rgba(255,200,120,${0.25 + k * 0.45})`; ctx.fillRect(Math.round(x + ca * s2), Math.round(y + sa * s2 * 0.75), 2, 1); } }
    if (e.state === "beam" && e.st < 0.6) { const BM = ["#3a1a04", "#a85010", "#f0a030", "#ffd870", "#fff2c0", "#ffffff"]; VX.beam(ctx, x, y - 4, e.al, 340, 6 * (1 - e.st / 0.6) + 2, BM, t, 1, 1); VX.beam(ctx, x, y - 4, e.al + Math.PI, 340, 6 * (1 - e.st / 0.6) + 2, BM, t, 2, 1); for (let s2 = 0; s2 < 70; s2 += 2) { ctx.fillStyle = s2 % 4 ? "#ffd870" : "#ffffff"; ctx.fillRect(Math.round(x) - 1, Math.round(y - 78 + s2), 3, 2); } }
    if (e.state === "nova" && e.st < 0.8) VX.shock(ctx, x, y - 78, 28, 1 - e.st / 0.8, [STAR[1], STAR[3], STAR[4], STAR[5]], 2, 1);
    if (e.state === "clawW" && e.cl === 0 || e.state === "slamW" || e.state === "leapW" || e.state === "align" && e.st < 0.4) L0.telegraph(ctx, x, y - z - 150, t);
    if (e.state === "claw" && e.st < 0.2) VX.smear(ctx, x + e.face * 10, y - 40, 18, 44, e.aim - e.face * 1.4, e.aim + e.face * 0.4, ["#1a1030", "#4a2a70", "#9a6ad8", "#e0c0ff", "#ffffff", "#ffffff"], 0.7);
  };
  // the slam: the ground breaking under the claws, a ring of star-dust rolling out
  E.FX.titanslam = { draw(ctx, r, ox, oy) { const u = r.t / r.dur, X = r.x - ox, Y = r.y - oy; if (!r.b) { r.b = 1; VX.billow(r.x, r.y, 10, "hex", { r: 8, sp: 50, rise: 10, size: 3, grow: 5, life: 0.8, a: 0.6 }); for (let k = 0; k < 16; k++) Combat.addPart({ x: r.x, y: r.y - 2, vx: rnd(-120, 120), vy: rnd(-150, -30), g: 300, life: 0.7, col: k % 2 ? "#4a4060" : "#c8a8ff", size: 1 + (k % 2), kind: "debris" }); } VX.cracks(ctx, X, Y, 34, u, ["#0a0818", "#1e1838", "#2e2850", "#6a5aa8"], 7, 8, [200, 140, 255]); if (u < 0.5) VX.shock(ctx, X, Y, 52, u * 2, [STAR[1], STAR[2], STAR[4], STAR[5]], 4, 0.62); }, glow(g, r, ox, oy) { L0.glow(g, r.x - ox, r.y - oy, 50, "190,140,255", 0.5 * (1 - r.t / r.dur)); } };
  // where it will land: a ring that follows you, then sets
  E.FX.titanmark = { draw(ctx, r, ox, oy, t) { const e = r.src; if (!e || (e.state !== "leapW" && e.state !== "leap")) { r.t = r.dur; return; } const X = e.tx - ox, Y = e.ty - oy, set = e.state === "leap" || e.st > 0.5; for (let k = 0; k < 40; k++) { if (k % 3 === 2) continue; const a = k / 40 * TAU; ctx.fillStyle = set ? "#e8c8ff" : "#7a5ab8"; ctx.fillRect(Math.round(X + Math.cos(a) * 40), Math.round(Y + Math.sin(a) * 28), 2, 1); } ctx.globalAlpha = 0.25; ctx.fillStyle = "#0a0614"; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), 30, 12, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; } };
  E.NET.orrery = { ser: (q, o) => { o.gp = r2(q.gp); o.ar = r2(q.arm); o.up = r2(q.up); o.cr = r2(q.crouch); o.z = r2(q.z); o.fc = q.face; o.cl = q.cl; if (q.tx !== undefined) { o.tx = Math.round(q.tx); o.ty = Math.round(q.ty); } o.sp = r2(q.spin); o.op = r2(q.open); o.ph = q.phase; o.al = r2(q.al); o.w = q.wph.map(r2); o.fx = q.fx ? [r1(q.fx), r1(q.fy), q.fw] : 0; }, app: (e, o) => { e.gp = o.gp; e.arm = o.ar; e.up = o.up; e.crouch = o.cr; e.z = o.z; e.face = o.fc; e.cl = o.cl; if (o.tx !== undefined) { e.tx = o.tx; e.ty = o.ty; } e.spin = o.sp; e.open = o.op; e.phase = o.ph; e.al = o.al; e.wph = o.w; if (o.fx) { e.fx = o.fx[0]; e.fy = o.fx[1]; e.fw = o.fx[2]; } else e.fx = null; } };

})();
