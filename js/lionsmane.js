// LION'S MANE JELLYFISH (lionsmane), the Glowing Deep (Zone 4). Reworked after the user's reference footage
// (a diver's film of Cyanea capillata, youtube 9divVba337M), through docs/CREATURE_PROCESS.md.
//
//   TRUTH. The largest jellyfish: a soft bell of cream and milk-white jelly you can half see through, its margin
//     scalloped into lobes with small lappets, the gonads showing inside as folded curtains of peach and amber.
//     Under it hangs a dense curtain of oral arms, frilled and folded like lace, pale cream to apricot; round
//     them, from the clefts of the bell, hundreds of hair-fine tentacles in a veil many times its height, pale
//     and glassy, their ends curling. It swims by pulsing: the bell clenches fast and narrows (a third of a
//     second), surging it forward, then relaxes slowly, widening, and coasts. Everything under it is passive:
//     the curtain and the veil hang down when it is still and stream behind it when it swims, swinging wide when
//     it turns. A touch of the veil stings; prey that blunders in is held, and wrapped, and drawn up to the arms.
//   LIGHT. The Star Cave pools: dark water lit from below by the glowing water; the jelly catches that light and
//     seems to glow itself (pale, never saturated), the strands lit where they cross the light.
//   CHARACTER. A drifting curtain that hunts by being everywhere you want to go.
//   BUILD. A pulse rhythm drives its speed and the bell's shape (narrow and tall in the clench, wide and flat
//     in the relax). 72 tentacles (eight clusters of nine) are chains of 18 points in three dimensions (depth
//     too) with water's drag and a slow sinking, pinned to the bell's margin; six oral arms are heavier chains
//     under its middle, drawn as frilled ribbons. Everything is rasterised into one buffer with its own
//     transparency (so the veil reads as a soft mass, not a scribble) and drawn onto the water at once.
//   FIGHT. A net, not a charger: the danger is the veil, the bell is where you hit it. Fought in the water.
//     VEIL PASS: it swims past you and turns hard; the whole trailing veil sweeps round through where you were.
//       Counter: get to its side ahead of it, or close to the bell.
//     THE BLOOM: it hangs, and the veil opens round it like a flower in eight locks (gaps between them), the
//       stinging cells along each lock lighting from the bell outward; then they FIRE, a sheet of sparks racing
//       out along every lock. Counter: stand in a gap, or out of reach. After it the bell hangs spent and open.
//     THE LURE: the veil glows warm and sticky. Touch it and you are caught: held (half speed), stung, and drawn
//       slowly in toward the arms. A dodge tears you free.
//     THE CURTAIN: right up under the bell is no refuge: the oral arms lash out all round in a frilled flurry.
//       It shows first: the arms swell and stir.
//     When it has lost half its life it rises (THE MANE RISES): it glows brighter, pulses faster, chains its
//     turns, and tears pieces off its veil that drift on the current, still stinging.
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2, VX = window.VFX;
  const { rnd, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const slotOf = (q) => (q.isRemote ? q.slot : window.Net && Net.active() ? Net.slot || 0 : 0);
  const r2 = (v) => Math.round((v || 0) * 100) / 100;
  const css = PAL.css, H = K.hash2;
  const wetAt = (x, y) => (Level.waterAt ? Level.waterAt(x, y) : 0);
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  ST.lionsmane = { hp: 560, r: 26, mat: "flesh", kb: 0, noStun: true, aquatic: true, big: 16, barY: 54, colors: ["#efe2c8", "#f2b07a", "#c87a5a"] };
  const NC = 8, NS = 9, NN = 18, R0 = 28, SQ = 0.8, DEPTH = 0.6, NA = 6;
  const CLENCH = 0.3;
  const clench = (p) => (p < CLENCH ? sm(p / CLENCH) : 1 - sm((p - CLENCH) / (1 - CLENCH)));
  E.SETUP.lionsmane = (e) => { e.va = rnd(0, TAU); e.spd = 0; e.pp = Math.random(); e.cd = rnd(2, 3); e.hitT = {}; e.arm = 0; e.phase = 1; e.spin = rnd(0, TAU); e.side = Math.random() < 0.5 ? 1 : -1; e.sw = 1; e.glow = 0; e.bloom = 0; e.tg = -1; e.lift = 0; e.tilt = 0; e.rev = 0; e.rot = 0; e.pitch = 0; };

  // ---- the body each moment: the bell narrows and rises in the clench, widens and settles as it relaxes
  const bellR = (e) => R0 * (1 - 0.17 * clench(e.pp || 0));
  const bellH = (e) => R0 * (0.62 + 0.26 * clench(e.pp || 0));
  const bellZ = (e) => 22 + (e.lift || 0) + 3 * clench(e.pp || 0);          // how high the bell hangs (its margin) over its own shadow
  // the bell turns toward where it is going (its crown leads): e.rot leans it on the screen, e.pitch tips it
  // toward or away from you; the veil's roots ride round on the turned margin with it
  function rootOf(e, c, j, out) {
    const a = (e.spin || 0) + ((c + 0.5) / NC) * TAU + (j - (NS - 1) / 2) * 0.055, R = bellR(e) * 0.94, Z = bellZ(e), rot = e.rot || 0;
    const pvy = -Z * DEPTH - 6 - bellH(e) * 0.3, dx = Math.cos(a) * R, dy = Math.sin(a) * R * SQ * (1 - 0.3 * (e.pitch || 0)) - Z * DEPTH - pvy;
    const cr = Math.cos(rot), sr = Math.sin(rot);
    out[0] = e.x + dx * cr - dy * sr; out[1] = e.y + pvy + dx * sr + dy * cr + Z * DEPTH; out[2] = Z; return a;
  }
  // ---- the veil: strands of points in 3D (x, y on the floor of the pool, z height above it)
  function initMane(e) {
    const S = [], back = (e.va || 0) + Math.PI, r = [0, 0, 0];
    for (let c = 0; c < NC; c++) for (let j = 0; j < NS; j++) {
      const seg = 5.4 + H(c, j, 3) * 4.4, P = new Float32Array(NN * 3), Q = new Float32Array(NN * 3);
      rootOf(e, c, j, r);
      for (let i = 0; i < NN; i++) { P[i * 3] = r[0] + Math.cos(back) * i * seg * 0.5; P[i * 3 + 1] = r[1] + Math.sin(back) * i * seg * 0.5; P[i * 3 + 2] = Math.max(1, r[2] - i * seg * 0.6); }
      Q.set(P); S.push({ c, j, seg, P, Q, seed: H(c, j, 9) * 50, curl: (H(c, j, 11) - 0.5) * 2 });
    }
    const A = [];
    for (let k = 0; k < NA; k++) { const n = 12, P = new Float32Array(n * 3), Q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = e.x; P[i * 3 + 1] = e.y; P[i * 3 + 2] = Math.max(1, bellZ(e) - 2 - i * 3); } Q.set(P); A.push({ P, Q, n, seg: 3.6 + H(k, 1, 5) * 1.2, k }); }
    e._mn = { S, A };
  }
  // one step of the water: drag, a slow sink, the pool's slow current, and what the jelly is doing
  function simMane(e, t, dt) {
    if (!e._mn) initMane(e);
    if (dt <= 0) return;
    const M = e._mn, st = e.state, u = e.st || 0, r = [0, 0, 0], inWater = wetAt(e.x, e.y) >= 11;
    const steps = dt > 0.025 ? 2 : 1, h = dt / steps;
    const drag = st === "whip" ? 3 : st === "bloom" || st === "fire" ? 5 : 3.8, damp = Math.exp(-drag * h);
    for (let n = 0; n < steps; n++) {
      for (const s of M.S) {
        const P = s.P, Q = s.Q, ra = rootOf(e, s.c, s.j, r);
        P[0] = r[0]; P[1] = r[1]; P[2] = r[2]; Q[0] = r[0]; Q[1] = r[1]; Q[2] = r[2];
        for (let i = 1; i < NN; i++) {
          const o = i * 3, f = i / (NN - 1);
          let ax = Math.sin(t * 0.37 + P[o + 1] * 0.021 + s.c) * 7, ay = Math.cos(t * 0.31 + P[o] * 0.019 + s.j) * 6, az = -24;
          if (st === "bloom" || st === "fire") {
            // the flower: each lock floats up and out along its own line from the bell, the gaps kept between
            const w = st === "bloom" ? sm(u / 0.9) : 1, dx = Math.cos(ra), dy = Math.sin(ra) * SQ;
            ax += dx * 110 * w; ay += dy * 110 * w; az = 10 * w - 24 * (1 - w);
            const lx = P[o] - e.x, ly = P[o + 1] - e.y, side = -lx * dy + ly * dx, want = (s.j - (NS - 1) / 2) * 1.8 * f;
            ax += dy * (side - want) * 3 * w; ay -= dx * (side - want) * 3 * w;
          } else if (st === "snap") {
            const lx = e.x - P[o], ly = e.y - P[o + 1], l = Math.hypot(lx, ly) || 1, w = u < 0.3 ? 1 : 0.3;
            ax += (lx / l) * 150 * w * f; ay += (ly / l) * 150 * w * f;
          } else if (st === "lure") {
            // the lure: the veil spreads loosely round the bell, slowly breathing, a net hung in the water
            const dx = Math.cos(ra), dy = Math.sin(ra) * SQ, w = sm(u / 0.8) * 0.55;
            ax += dx * 60 * w + Math.sin(t * 1.1 + s.seed) * 10; ay += dy * 60 * w + Math.cos(t * 0.9 + s.seed) * 8; az = -10;
          }
          const vx = (P[o] - Q[o]) * damp, vy = (P[o + 1] - Q[o + 1]) * damp, vz = (P[o + 2] - Q[o + 2]) * damp;
          Q[o] = P[o]; Q[o + 1] = P[o + 1]; Q[o + 2] = P[o + 2];
          let nx = P[o] + vx + ax * h * h, ny = P[o + 1] + vy + ay * h * h, nz = P[o + 2] + vz + az * h * h;
          if (nz < 0.5) nz = 0.5;                                                   // lying on the floor of the pool
          if (inWater && (i & 1) && wetAt(nx, ny) < 11) { nx = Q[o]; ny = Q[o + 1]; }  // the shore holds the strands back
          P[o] = nx; P[o + 1] = ny; P[o + 2] = nz;
        }
        for (let i = 1; i < NN; i++) {
          const o = i * 3, p = o - 3, dx = P[o] - P[p], dy = P[o + 1] - P[p + 1], dz = P[o + 2] - P[p + 2], l = Math.hypot(dx, dy, dz) || 1, k = s.seg / l;
          P[o] = P[p] + dx * k; P[o + 1] = P[p + 1] + dy * k; P[o + 2] = P[p + 2] + dz * k;
        }
      }
      // the oral arms: thick frilled ribbons, heavy in the water. Each hangs from under the middle with real
      // drag (far more than the hair-fine veil), a bend it resists (a ribbon, not a string), a slow wave running
      // down it from root to tip, and the pulse: the clench squeezes them out down and back, the relax lets them
      // swing in again. In the curtain they lash out all round
      const R = bellR(e), cl = clench(e.pp || 0), dA = Math.exp(-5.5 * h), lash = st === "curtain" && u > 0.55 && u < 1.05;
      for (const A of M.A) {
        const P = A.P, Q = A.Q, a = (e.spin || 0) * 0.6 + A.k * (TAU / NA) + 0.3, ox = Math.cos(a), oy = Math.sin(a) * SQ;
        P[0] = e.x + ox * R * 0.28; P[1] = e.y + oy * R * 0.28; P[2] = bellZ(e) - 4; Q[0] = P[0]; Q[1] = P[1]; Q[2] = P[2];
        for (let i = 1; i < A.n; i++) {
          const o = i * 3, f = i / (A.n - 1), vx = (P[o] - Q[o]) * dA, vy = (P[o + 1] - Q[o + 1]) * dA, vz = (P[o + 2] - Q[o + 2]) * dA;
          Q[o] = P[o]; Q[o + 1] = P[o + 1]; Q[o + 2] = P[o + 2];
          const ph = t * 1.5 - i * 0.55 + A.k * 1.3, wave = Math.sin(ph) * 22 * f;
          let ax = -oy / SQ * wave + ox * 7, ay = ox * wave * SQ + oy * 7, az = -15;
          ax -= Math.cos(e.va || 0) * 30 * cl * f; ay -= Math.sin(e.va || 0) * 30 * cl * f; az -= 50 * cl;           // squeezed out in the clench
          if (lash) { const la = a + Math.sin(t * 9 + A.k) * 0.6; ax += Math.cos(la) * 420; ay += Math.sin(la) * 420 * SQ; az = 6; }
          else if (st === "curtain") { ax += Math.sin(t * 13 + A.k * 2 + i) * 40; ay += Math.cos(t * 11 + A.k + i) * 30; }
          P[o] += vx + ax * h * h; P[o + 1] += vy + ay * h * h; P[o + 2] = Math.max(0.5, P[o + 2] + vz + az * h * h);
        }
        // keep each segment its length, and resist bending: each point drawn a little toward the line the last
        // two make (so the arm curves smoothly and carries a wave, instead of folding like thread)
        for (let it = 0; it < 2; it++) for (let i = 1; i < A.n; i++) {
          const o = i * 3, p = o - 3;
          if (i >= 2) { const q = o - 6, tx = P[p] + (P[p] - P[q]), ty = P[p + 1] + (P[p + 1] - P[q + 1]), tz = P[p + 2] + (P[p + 2] - P[q + 2]), k2 = lash ? 0.08 : 0.22; P[o] += (tx - P[o]) * k2; P[o + 1] += (ty - P[o + 1]) * k2; P[o + 2] += (tz - P[o + 2]) * k2; }
          const dx = P[o] - P[p], dy = P[o + 1] - P[p + 1], dz = P[o + 2] - P[p + 2], l = Math.hypot(dx, dy, dz) || 1, k = A.seg / l;
          P[o] = P[p] + dx * k; P[o + 1] = P[p + 1] + dy * k; P[o + 2] = Math.max(0.5, P[p + 2] + dz * k);
        }
      }
    }
  }

  // ---- what it does
  const RATE = { drift: 0.45, idle: 0.45, stalk: 0.78, coil: 0.22, whip: 1.4, bloom: 0.12, fire: 0.1, snap: 2.2, spent: 0.25, shed: 1.2, lure: 0.3, curtain: 1.6 };
  AI.lionsmane = function (e, dt, t, P, L, api, d) {
    e.cd -= dt; e.moving = false;
    if (e.phase === 1 && e.hp < e.max * 0.5) { e.phase = 2; L.banner = { title: "THE MANE RISES", sub: "It burns brighter in the dark water", t0: t }; Combat.shake = Math.min(1, Combat.shake + 0.4); sfx(api, "jellyRelease"); }
    const st = e.state, u = e.st, fast = e.phase >= 2 ? 1.25 : 1;
    // the pulse: a fast clench that surges it forward, a slow relax while it coasts
    const p0 = e.pp; e.pp = (e.pp + dt * (RATE[st] || 0.5) * fast) % 1;
    if (e.pp < p0) { e.ringT = t; if (e.alerted && Math.random() < 0.45) sfx(api, "jellyPulse"); }
    const thrust = st === "whip" ? 0 : st === "stalk" ? 150 : st === "bloom" || st === "fire" || st === "spent" || st === "lure" || st === "curtain" ? 0 : 80;
    if (e.pp < CLENCH) e.spd += thrust * fast * dt;
    e.spd *= Math.exp(-dt * (st === "bloom" || st === "fire" || st === "lure" ? 3 : 1.1));
    e.spin = (e.spin || 0) + dt * 0.05;
    const armed = st === "coil" || st === "whip" || st === "bloom" || st === "fire" || st === "snap" || st === "shed" || st === "lure" || st === "curtain";
    e.arm += ((armed ? 1 : 0) - e.arm) * Math.min(1, dt * (armed ? 3 : 1.5));
    e.glow += ((st === "lure" ? 1 : e.phase >= 2 ? 0.45 : 0.15) - e.glow) * Math.min(1, dt * 2);
    e.bloom = st === "bloom" ? Math.min(1, u / 1.4) : st === "fire" ? 1 : Math.max(0, e.bloom - dt * 2);
    e.lift += ((st === "bloom" || st === "fire" ? 10 : st === "spent" ? -8 : 0) - e.lift) * Math.min(1, dt * 2);
    // steering: slow and smooth (it is a jellyfish), sharp only in the turn
    let want = e.va, turn = 0.5;
    if (!e.alerted) {
      if (!e.goal || Math.hypot(e.goal.x - e.x, e.goal.y - e.y) < 24 || Math.random() < dt * 0.08) for (let k = 0; k < 20; k++) { const a = rnd(0, TAU), r = rnd(50, 150), x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r; if (wetAt(x, y) >= 12) { e.goal = { x, y }; break; } }
      if (e.goal) want = Math.atan2(e.goal.y - e.y, e.goal.x - e.x);
    } else if (st === "stalk" || st === "drift" || st === "idle") {
      const a = Math.atan2(P.y - e.y, P.x - e.x), gx = P.x + Math.cos(a + e.side * Math.PI / 2) * 44 + Math.cos(a) * 70, gy = P.y + Math.sin(a + e.side * Math.PI / 2) * 44 + Math.sin(a) * 70;
      want = Math.atan2(gy - e.y, gx - e.x); turn = 0.85 * fast;
      if (d > 200 && Math.random() < dt * 0.3) e.side = -e.side;
    } else turn = st === "whip" ? 0 : 0.2;
    if (st === "whip") e.va = e.va0 + e.sw * Math.PI * 0.92 * sm(u / 0.55);
    else e.va += Math.max(-turn * dt, Math.min(turn * dt, angDiff(want, e.va)));
    const sp = st === "whip" ? 110 * (1 - sm(u / 0.6)) + e.spd : e.spd;
    const nx = e.x + Math.cos(e.va) * sp * dt, ny = e.y + Math.sin(e.va) * sp * dt;
    if (wetAt(nx, ny) >= 11 && wetAt(nx + Math.cos(e.va) * 26, ny + Math.sin(e.va) * 26) >= 11) { e.x = nx; e.y = ny; e.moving = sp > 4; }
    else { e.va += 1.6 * dt * e.side; e.spd *= Math.exp(-dt * 3); e.goal = null; }
    // the bell leans into its swimming (its top toward where it goes)
    e.tilt += ((e.moving ? Math.min(1, sp / 60) : 0) - e.tilt) * Math.min(1, dt * 2);
    e.face = Math.cos(e.va) >= 0 ? 1 : -1;
    // it turns its body to where it heads: always a little, more as it swims (smoothed, so it visibly turns)
    // (hanging still in a fight, it turns to face you instead)
    const fa = e.alerted && !e.moving && P ? Math.atan2(P.y - e.y, P.x - e.x) : e.va, lean = 0.34 + 0.4 * e.tilt;
    e.rot += (Math.max(-0.7, Math.min(0.7, Math.cos(fa) * lean)) - e.rot) * Math.min(1, dt * 2.4);
    e.pitch += (Math.sin(fa) * lean - e.pitch) * Math.min(1, dt * 2.4);
    // hidden: a dark shape deep in the water until it sees you; then it swims up into the light (and stays)
    if (e.alerted && e.rev < 1) { e.rev = Math.min(1, e.rev + dt / 2.6); if (Math.random() < dt * 14) Combat.addPart({ x: e.x + rnd(-22, 22), y: e.y - 10 + rnd(-10, 10), vx: rnd(-6, 6), vy: rnd(-40, -22), drag: 0.6, g: -10, life: rnd(0.7, 1.3), col: Math.random() < 0.5 ? "#cfe8ff" : "#9ac8e8", size: 1, kind: "spark" }); }
    simMane(e, t, dt);
    if (!e.alerted || e.rev < 0.85) { e.state = "drift"; return; }
    const inW = wetAt(P.x, P.y) >= 11;
    if (st === "idle" || st === "drift") e.state = "stalk";
    else if (st === "stalk") {
      if (e.cd <= 0 && inW) {
        const fx = Math.cos(e.va), fy = Math.sin(e.va), along = fx * (P.x - e.x) + fy * (P.y - e.y), cross = fx * (P.y - e.y) - fy * (P.x - e.x);
        const r = Math.random();
        if (d < 50 && r < 0.8) { e.state = "curtain"; e.st = 0; e.hitT = {}; sfx(api, "squelch"); }
        else if (d < 180 && along < 10 && r < 0.45) { e.state = "coil"; e.st = 0; e.sw = cross > 0 ? 1 : -1; e.chain = e.phase >= 2 ? 1 : 0; sfx(api, "jellyPulse"); }
        else if (d < 150 && r < 0.7) { e.state = "bloom"; e.st = 0; sfx(api, "jellyPulse"); }
        else if (d < 170 && r < 0.9) { e.state = "lure"; e.st = 0; sfx(api, "wispPulse"); }
        else if (e.phase >= 2) { e.state = "shed"; e.st = 0; sfx(api, "squelch"); }
        else e.cd = 0.4;
      }
    } else if (st === "coil") { if (u > (e.chained ? 0.35 : 0.7)) { e.state = "whip"; e.st = 0; e.va0 = e.va; e.hitT = {}; e.chained = 0; sfx(api, "jellyRelease"); sfx(api, "whoosh"); } }
    else if (st === "whip") { if (u > 0.65) { if (e.chain) { e.chain = 0; e.chained = 1; e.state = "coil"; e.st = 0; e.sw = -e.sw; } else { e.state = "stalk"; e.st = 0; e.cd = rnd(1.8, 2.6) / fast; } } }
    else if (st === "bloom") {
      if (u > (e.phase >= 2 ? 1.6 : 2)) {
        // the stinging cells fire: a sheet of sparks out along every lock (each lock a line from the bell)
        e.state = "fire"; e.st = 0; Combat.shake = Math.min(1, Combat.shake + 0.25); sfx(api, "electrocute");
        for (let c = 0; c < NC; c++) { const a = (e.spin || 0) + ((c + 0.5) / NC) * TAU, len = 150; let L2 = len; for (let s2 = 20; s2 <= len; s2 += 8) if (wetAt(e.x + Math.cos(a) * s2, e.y + Math.sin(a) * s2 * SQ) < 11) { L2 = s2; break; } L.fx.push({ kind: "nemato", x: e.x, y: e.y, x2: e.x + Math.cos(a) * L2, y2: e.y + Math.sin(a) * L2 * SQ, t: 0, dur: 0.9, dmg: 2 }); }
      }
    }
    else if (st === "fire") { if (u > 0.5) { e.state = "snap"; e.st = 0; e.hitT = {}; sfx(api, "jellyRelease"); } }
    else if (st === "snap") { if (u > 0.45) { e.state = "spent"; e.st = 0; } }
    else if (st === "spent") { if (u > 1.6) { e.state = "stalk"; e.st = 0; e.cd = rnd(1.4, 2.2) / fast; } }
    else if (st === "lure") { if (u > 4.2) { e.state = "stalk"; e.st = 0; e.cd = rnd(1.2, 1.8) / fast; e.tg = -1; } }
    else if (st === "curtain") { if (u > 1.4) { e.state = "spent"; e.st = 0.6; } }
    else if (st === "shed") {
      if (u > 0.6 && !e.shed) {
        e.shed = 1; const M = e._mn;
        for (let k = 0; k < 9; k++) { const s = M.S[(Math.random() * M.S.length) | 0], i = 6 + ((Math.random() * 10) | 0), o = i * 3; L.fx.push({ kind: "manefrag", x: s.P[o], y: s.P[o + 1] - s.P[o + 2] * DEPTH, a: Math.random() * TAU, seed: Math.random() * 40, t: 0, dur: 7.5, dmg: 1 }); }
        Combat.shake = Math.min(1, Combat.shake + 0.2); sfx(api, "squelch");
      }
      if (u > 1) { e.shed = 0; e.state = "stalk"; e.st = 0; e.cd = rnd(1.2, 2); }
    }
    // the bell is open after the bloom has fired and the curtain has lashed; otherwise jelly turns blows
    e.armor = e.state === "spent" ? 1.4 : 1;
    // ---- caught in the lure: held, stung, drawn in; a dodge tears you free
    if (e.tg >= 0) {
      const q = (E.alive || []).find((p) => slotOf(p) === e.tg);
      if (!q || q.rolling || e.state !== "lure" || t - e.tgT > 2.4) { e.tg = -1; if (q && q.rolling) { for (let k = 0; k < 10; k++) Combat.addPart({ x: q.x + rnd(-8, 8), y: q.y - 8 + rnd(-6, 6), vx: rnd(-60, 60), vy: rnd(-60, 20), life: 0.5, col: k % 2 ? "#f4e4c8" : "#f2a878", size: 1, kind: "spark" }); } }
      else {
        if (!q.isRemote) { const dx = e.x - q.x, dy = e.y - q.y, dd = Math.hypot(dx, dy); if (dd > 24) { const k = 26 * dt, nx2 = q.x + dx / dd * k, ny2 = q.y + dy / dd * k; if (!Level.solidAt(nx2, ny2)) { q.x = nx2; q.y = ny2; } } }
        const k = keyOf(q); if (t - (e.hitT[k] ?? -9) > 0.8 && q._api.hurt(1, q.x, q.y, "sting")) e.hitT[k] = t;
      }
    }
    // ---- stings: the bell, and wherever the veil hangs low enough to touch you (strands held high are out of reach)
    if (e.rev < 0.85) return;
    const M = e._mn, sharp = e.arm > 0.5, dmg = e.state === "snap" ? 2 : 1, every = sharp ? 0.7 : 1.3, R = bellR(e);
    for (const q of E.alive || []) {
      const k = keyOf(q); if (wetAt(q.x, q.y) < 11) continue;
      let hit = false;
      // the curtain: the arms lashing out all round the bell
      if (e.state === "curtain" && e.st > 0.55 && e.st < 1.05 && Math.hypot(q.x - e.x, (q.y - e.y) / SQ) < 62) hit = true;
      if (!hit && M && e.state !== "spent") for (let si = 0; si < M.S.length && !hit; si += 2) { const Pp = M.S[si].P; for (let i = 3; i < NN; i++) { const o = i * 3; if (Pp[o + 2] > 22) continue; if (Math.abs(Pp[o] - q.x) < 5 && Math.abs(Pp[o + 1] - q.y + 2) < 5) { hit = true; break; } } }
      if (!hit) continue;
      if (e.state === "lure" && e.tg < 0 && !q.rolling) { e.tg = slotOf(q); e.tgT = t; sfx(api, "squelch"); continue; }
      if (t - (e.hitT[k] ?? -9) < every) continue;
      if (q._api.hurt(e.state === "curtain" ? 2 : dmg, e.x, e.y, "sting")) e.hitT[k] = t;
    }
    void R;
  };
  // caught: held at half speed (read by the hero's movement through Enemies.latchSlow)
  E.tangled = function () { const me = window.Net && Net.active() ? Net.slot || 0 : 0, L = Level.cur; if (!L) return 0; for (const q of L.enemies) if (!q.dead && q.type === "lionsmane" && q.tg === me) return 0.5; return 0; };
  E.ON_DEATH.lionsmane = (e) => {
    // it comes apart: the bell slumps, the veil drifts loose, motes of its light float up and go out
    for (let k = 0; k < 40; k++) { const a = Math.random() * TAU, r = Math.random() * 40; Combat.addPart({ x: e.x + Math.cos(a) * r, y: e.y - 20 + Math.sin(a) * r * SQ, vx: rnd(-12, 12), vy: rnd(-26, -6), drag: 1.2, g: -6, life: rnd(1.4, 2.6), col: k % 3 ? "#f4e2c4" : "#f2a878", size: 1, kind: "ember", glow: true }); }
    const L = Level.cur; if (L && e._mn) for (let k = 0; k < 6; k++) { const s = e._mn.S[(Math.random() * e._mn.S.length) | 0], o = 9 * 3; L.fx.push({ kind: "manefrag", x: s.P[o], y: s.P[o + 1] - s.P[o + 2] * DEPTH, a: Math.random() * TAU, seed: Math.random() * 40, t: 0, dur: 5, dmg: 0 }); }
  };

  // ---- a lock of the bloom firing: sparks of stinging cells racing out from the bell along it; a hit
  // window as the sheet passes; the line glowing after, the sparks winking out
  E.FX.nemato = {
    hit(r, q, t, key) {
      r.hits = r.hits || {}; if (r.hits[key] || wetAt(q.x, q.y) < 11) return;
      const front = Math.min(1, r.t / 0.35), dx = r.x2 - r.x, dy = r.y2 - r.y, l2 = dx * dx + dy * dy || 1;
      let f = ((q.x - r.x) * dx + (q.y - 4 - r.y) * dy) / l2; if (f < 0.12 || f > front || front - f > 0.4) return;
      const px = r.x + dx * f, py = r.y + dy * f; if (Math.hypot(q.x - px, q.y - 4 - py) < 9 && q._api.hurt(r.dmg || 2, px, py, "sting")) r.hits[key] = 1;
    },
    draw(ctx, r, ox, oy, t) {
      const front = Math.min(1, r.t / 0.35), fade = r.t > 0.5 ? 1 - (r.t - 0.5) / (r.dur - 0.5) : 1, dx = r.x2 - r.x, dy = r.y2 - r.y, L2 = Math.hypot(dx, dy) || 1, nx = -dy / L2, ny = dx / L2;
      for (let s2 = 18; s2 < L2 * front; s2 += 2) {
        const f = s2 / L2, lead = L2 * front - s2, X = r.x - ox + dx * f, Y = r.y - oy + dy * f - 4;
        if (lead < 10) { ctx.globalAlpha = fade; ctx.fillStyle = lead < 3 ? "#ffffff" : "#ffe6b0"; ctx.fillRect(Math.round(X), Math.round(Y) - 1, 2, 2); }
        else { const j = (H(s2, (t * 24) | 0, 7) - 0.5) * 6 * Math.min(1, lead / 30); ctx.globalAlpha = fade * (0.35 + 0.5 * Math.max(0, 1 - lead / 70)); ctx.fillStyle = H(s2, 3, 1) > 0.6 ? "#f6b884" : "#fff0d0"; ctx.fillRect(Math.round(X + nx * j), Math.round(Y + ny * j), 1, 1); }
      }
      ctx.globalAlpha = 1;
    },
    glow(g, r, ox, oy) { const front = Math.min(1, r.t / 0.35); L0.glow(g, r.x - ox + (r.x2 - r.x) * front, r.y - oy + (r.y2 - r.y) * front, 16, "255,220,170", 0.45 * (1 - r.t / r.dur)); },
  };
  // ---- a piece of torn veil, drifting on the current (still stinging, unless it is the dead jelly's)
  const fragPos = (r, t) => { const k = 1 - Math.exp(-t * 0.8); return [r.x + Math.cos(r.a) * 26 * k + Math.sin(t * 0.5 + r.seed) * 8, r.y + Math.sin(r.a) * 18 * k + Math.cos(t * 0.4 + r.seed) * 6]; };
  E.FX.manefrag = {
    hit(r, q, t, key) { if (!r.dmg) return; r.hitT = r.hitT || {}; if (r.t < 0.3 || r.t > r.dur - 0.6 || t - (r.hitT[key] ?? -9) < 1 || wetAt(q.x, q.y) < 11) return; const [x, y] = fragPos(r, r.t); if (Math.hypot(q.x - x, q.y - 3 - y) < 9 && q._api.hurt(r.dmg || 1, x, y, "sting")) r.hitT[key] = t; },
    draw(ctx, r, ox, oy, t) {
      const [x, y] = fragPos(r, r.t), fade = Math.min(1, r.t / 0.3, (r.dur - r.t) / 1.2), rot = r.a + r.t * 0.3, curl = Math.sin(r.t * 1.3 + r.seed);
      for (let j = 0; j < 4; j++) {
        let px = x - ox + (j - 1.5) * 1.5, py = y - oy + (j - 1.5), a = rot + j * 0.35;
        for (let i = 0; i < 16; i++) {
          a += curl * 0.2 + Math.sin(t * 2 + i * 0.6 + r.seed) * 0.12; px += Math.cos(a) * 1.4; py += Math.sin(a) * 1.4 * SQ;
          const glint = ((i + ((t * 10 + r.seed) | 0)) % 9) === 0;
          ctx.globalAlpha = fade * (glint ? 1 : 0.6 - i * 0.025);
          ctx.fillStyle = glint ? "#ffffff" : i < 5 ? "#f2c8a0" : "#f4ece0";
          ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
        }
      }
      ctx.globalAlpha = 1;
    },
    glow(g, r, ox, oy) { const [x, y] = fragPos(r, r.t); L0.glow(g, x - ox, y - oy, 12, "255,220,180", 0.16 * Math.min(1, (r.dur - r.t) / 1.2)); },
  };

  // ================================================================== drawing
  // Everything goes into one RGBA buffer with its own transparency (alpha composited by hand), then onto the
  // water in one draw: the far strands first, the bell, then the near strands and the curtain over it.
  const BW = 420, BH = 420, BX = 210, BY = 260;
  function buf(e) { if (e._lb) return e._lb; const [cv, cx] = K.canvas(BW, BH), img = cx.createImageData(BW, BH); return (e._lb = { cv, cx, img, d: img.data, x0: BW, y0: BH, x1: 0, y1: 0 }); }
  // blend a colour over a buffer pixel (src-over), growing the dirty box
  let DK = 0;    // how deep (dark) it still is: 1 a black shape in the deep water, 0 fully in the light
  function put(B, x, y, r, g, b, a) {
    x |= 0; y |= 0; if (x < 0 || y < 0 || x >= BW || y >= BH || a <= 0.01) return;
    if (DK > 0) { r = r * (1 - DK) + 6 * DK; g = g * (1 - DK) + 12 * DK; b = b * (1 - DK) + 24 * DK; a = Math.min(1, a * (1 + DK * 0.15)); }
    const i = (y * BW + x) * 4, D = B.d, da = D[i + 3] / 255, oa = a + da * (1 - a); if (oa <= 0) return;
    D[i] = (r * a + D[i] * da * (1 - a)) / oa; D[i + 1] = (g * a + D[i + 1] * da * (1 - a)) / oa; D[i + 2] = (b * a + D[i + 2] * da * (1 - a)) / oa; D[i + 3] = oa * 255;
    if (x < B.x0) B.x0 = x; if (y < B.y0) B.y0 = y; if (x > B.x1) B.x1 = x; if (y > B.y1) B.y1 = y;
  }
  // a strand: its points projected (height lifts it up the screen), a hair-line from root to tip, glassy pale,
  // brighter where it catches the light; its last quarter curls in a little spiral
  function strand(B, e, s, ox0, oy0, near, t, lit, fl) {
    const P = s.P; let px = -1, py = -1;
    for (let i = 0; i < NN; i++) {
      const o = i * 3, f = i / (NN - 1);
      let x = P[o] - ox0, y = P[o + 1] - P[o + 2] * DEPTH - oy0;
      if (f > 0.72) { const c = (f - 0.72) / 0.28, ang = t * 0.8 + s.seed + c * 9 * s.curl; x += Math.cos(ang) * c * 3; y += Math.sin(ang) * c * 2; }
      if (i > 0) {
        const dx = x - px, dy = y - py, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
        for (let k = 0; k < n; k++) {
          const X = px + dx * k / n, Y = py + dy * k / n, h = P[o + 2];
          const a = (near ? 0.62 : 0.32) * (1 - f * 0.45) * (0.7 + lit * 0.5);
          const spark = e.bloom > 0.05 && f < e.bloom * 1.1 && f > e.bloom * 1.1 - 0.25;
          if (fl) put(B, X, Y, 255, 255, 255, 0.9);
          else if (spark) put(B, X, Y, 255, 236, 190, 0.95);
          else if (e.glow > 0.5 && H(i + k, s.c * 9 + s.j, 5) > 0.82) put(B, X, Y, 255, 196, 140, a + 0.25);
          else put(B, X, Y, 232 - h * 0.4, 226 - h * 0.6, 222 - h * 0.3, a);
        }
      }
      px = x; py = y;
    }
  }
  // an oral arm: a frilled ribbon, cream to apricot, the frill a ruffle that runs along its edge, folds darker
  function arm(B, A, ox0, oy0, t, fl) {
    const P = A.P;
    for (let i = 0; i < A.n - 1; i++) {
      const o = i * 3, x0 = P[o] - ox0, y0 = P[o + 1] - P[o + 2] * DEPTH - oy0, x1 = P[o + 3] - ox0, y1 = P[o + 4] - P[o + 5] * DEPTH - oy0;
      const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, f = i / (A.n - 1);
      const w = (2.6 - f * 1.5) * (1 + 0.35 * Math.sin(i * 2.1 + A.k * 1.7 + t * 1.4));
      for (let k = 0; k <= Math.ceil(l); k++) {
        const cx = x0 + dx * k / l, cy = y0 + dy * k / l, ruff = Math.sin((i * l + k) * 1.3 + A.k) * 1.2;
        for (let s2 = -w - ruff; s2 <= w + ruff; s2 += 0.8) {
          const g = Math.abs(s2) / (w + Math.abs(ruff)), fold = Math.sin(s2 * 1.6 + (i + k) * 0.7) > 0.55;
          let c = g > 0.85 ? [250, 236, 214] : fold ? [214, 160, 118] : f > 0.5 ? [240, 200, 160] : [244, 222, 190];
          if (fl) c = [255, 255, 255];
          if (!fold && g < 0.85 && ((cx + cy + s2 * 2) | 0) % 3 === 0) continue;   // lace: the frill is mostly holes
          put(B, cx + nx * s2, cy + ny * s2, c[0], c[1], c[2], g > 0.85 ? 0.7 : 0.55);
        }
      }
    }
  }
  E.DRAW.lionsmane = (e, ctx, ox, oy, t, g, introY, fl) => {
    if (!e._mn) initMane(e);
    const B = buf(e), D = B.d, rv = sm(e.rev === undefined ? 1 : e.rev);
    DK = 1 - rv;
    // clear what was drawn last frame
    if (B.x1 >= B.x0) for (let y = B.y0; y <= B.y1; y++) D.fill(0, (y * BW + B.x0) * 4, (y * BW + B.x1 + 1) * 4);
    B.x0 = BW; B.y0 = BH; B.x1 = 0; B.y1 = 0;
    const ox0 = e.x - BX, oy0 = e.y - BY + introY, M = e._mn, R = bellR(e), Hh = bellH(e), Z = bellZ(e), cx0 = BX, cy0 = BY - Z * DEPTH - 6;
    const lit = 0.4 + e.glow * 0.6;
    // the far half of the veil (strands rooted on the bell's back edge)
    for (const s of M.S) { const ra = (e.spin || 0) + ((s.c + 0.5) / NC) * TAU; if (Math.sin(ra) < 0) strand(B, e, s, ox0, oy0, false, t, lit, fl); }
    // the curtain of oral arms hangs from under the bell: behind its front edge
    for (const A of M.A) arm(B, A, ox0, oy0, t, fl);
    // the bell, seen from above and in front: a soft dome (its cap) over a skirt of thinner jelly that
    // ends in the lobed, lappeted margin; milk-white and translucent; ribbed with faint radial canals from the
    // crown; the gonads showing through as four folded peach curtains low in the dome; a sheen at the top-left
    const tilt = (e.tilt || 0) * 0.3, ca = Math.cos(e.va), pit = e.pitch || 0, Mh = R * 0.3 * (1 - 0.35 * pit), spin = e.spin || 0;
    const rot = e.rot || 0, cr = Math.cos(rot), sr = Math.sin(rot), pv = -Hh * 0.3, ext = Math.ceil(R + 6);
    for (let yo = -ext - Math.ceil(Hh); yo <= ext; yo++) for (let xo = -ext; xo <= ext; xo++) {
      // (each pixel of the turned bell is read from the upright bell: turned back about its middle)
      const x = Math.round(xo * cr + (yo - pv) * sr), y = Math.round(-xo * sr + (yo - pv) * cr + pv - pit * Hh * 0.12);
      const mx = x / R; if (Math.abs(mx) > 1.08) continue;
      const lean = mx * tilt * ca * Hh * 0.5, top = -Math.sqrt(Math.max(0, 1 - mx * mx)) * Hh + lean;
      // the margin: the front of an ellipse, lobed (eight lobes) and fringed with small lappets
      const th = Math.acos(Math.max(-1, Math.min(1, mx))), lobe = 0.5 + 0.5 * Math.cos((th + spin) * NC), lap = Math.abs(Math.sin((th + spin) * 32));
      const bot = Math.sqrt(Math.max(0, 1 - mx * mx)) * Mh + lobe * 2.5 + lap * 1.2;
      if (y < top || y > bot) continue;
      const v = (y - top) / Math.max(1, bot - top);                       // 0 at the crown's edge, 1 at the margin
      let c, a;
      if (fl) { c = [255, 255, 255]; a = 0.92; }
      else {
        const nx = mx, ny = -(1 - v) * 0.9, lightV = -nx * 0.55 - ny * 0.6 + 0.35;
        const skirt = v > 0.62, edge = y > bot - 1.2 || y < top + 1.2 || Math.abs(mx) > 0.97;
        c = skirt ? [226, 206, 192] : lightV > 0.85 ? [252, 248, 240] : lightV > 0.55 ? [240, 232, 216] : lightV > 0.25 ? [222, 208, 190] : [192, 178, 166];
        a = skirt ? 0.48 : 0.66;
        // radial canals: faint ribs from the crown down to the margin
        if (!skirt && Math.abs(Math.sin((th + spin) * 8 + 0.3)) < 0.1 && v > 0.15) c = [208, 194, 182];
        // the gonads: four folded peach curtains in the lower dome
        const gx = Math.sin((th + spin) * 2), gv = Math.abs(v - 0.5);
        if (!skirt && v > 0.32 && v < 0.66 && gx > 0.15) { const fold = Math.sin(x * 0.9 + y * 0.4 + spin * 6) > 0.2; c = fold ? [224, 156, 104] : [238, 188, 138]; a = 0.74 - gv * 0.4; }
        if (skirt && lap > 0.85) c = [212, 168, 150];
        if (edge) { c = y > bot - 1.2 ? [200, 150, 136] : [250, 244, 234]; a = 0.86; }
        // the sheen
        if (!skirt && mx < -0.15 && mx > -0.62 && v > 0.08 && v < 0.24) { c = [255, 255, 252]; a = 0.92; }
        if (e.glow > 0.3) { const gq = e.glow * 0.22; c = [c[0] + (255 - c[0]) * gq, c[1] + (214 - c[1]) * gq * 0.6, c[2]]; }
      }
      put(B, cx0 + xo, cy0 + yo, c[0], c[1], c[2], a);
    }
    // the near half of the veil, hanging in front of the bell
    for (const s of M.S) { const ra = (e.spin || 0) + ((s.c + 0.5) / NC) * TAU; if (Math.sin(ra) >= 0) strand(B, e, s, ox0, oy0, true, t, lit, fl); }
    // its shadow on the pool floor, soft and wide (it hangs in the water over it)
    ctx.fillStyle = `rgba(4,10,20,${0.22 * (0.5 + 0.5 * rv)})`; ctx.beginPath(); ctx.ellipse(Math.round(e.x - ox), Math.round(e.y - oy + 2), R * 1.1, R * 0.4, 0, 0, TAU); ctx.fill();
    // swimming up: it grows as it nears the surface (drawn smaller while it is still deep)
    const sc = 0.78 + 0.22 * rv;
    if (B.x1 >= B.x0) {
      B.cx.putImageData(B.img, 0, 0, B.x0, B.y0, B.x1 - B.x0 + 1, B.y1 - B.y0 + 1);
      if (sc > 0.995) ctx.drawImage(B.cv, Math.round(e.x - ox - BX), Math.round(e.y - oy - BY));
      else { const w = B.x1 - B.x0 + 1, h = B.y1 - B.y0 + 1; ctx.drawImage(B.cv, B.x0, B.y0, w, h, Math.round(e.x - ox + (B.x0 - BX) * sc), Math.round(e.y - oy + (B.y0 - BY) * sc), Math.round(w * sc), Math.round(h * sc)); }
    }
    DK = 0;
    // its light in the water: pale and soft under the bell; warm when it lures; the bloom's sparks
    if (g && rv > 0.05) { L0.glow(g, e.x - ox, e.y - oy - Z * DEPTH - 6, 60 + e.glow * 30, e.glow > 0.5 ? "255,200,150" : "230,236,255", (0.16 + e.glow * 0.22) * rv); if (e.bloom > 0.1) L0.glow(g, e.x - ox, e.y - oy, 120 * e.bloom, "255,230,190", 0.2 * e.bloom); }
    if (e.state === "coil" || e.state === "bloom" && e.st < 0.6 || e.state === "lure" && e.st < 0.5 || e.state === "curtain" && e.st < 0.5) telegraph(ctx, e.x - ox, e.y - oy - Z * DEPTH - Hh - 14, t);
    // the curtain's warning: the arms swell and stir; then a frilled ring lashing out round it
    if (e.state === "curtain" && e.st > 0.5 && e.st < 1.1) { const u = (e.st - 0.5) / 0.6; VX.shock(ctx, e.x - ox, e.y - oy, 66, u, ["#6a3a2a", "#d88a5a", "#f4d0a8", "#ffffff"], 13, SQ); }
    if (e.state === "spent") for (let j = 0; j < 3; j++) { const a2 = t * 5 + j * 2.1; ctx.fillStyle = "#fff4d8"; ctx.fillRect(Math.round(e.x - ox + Math.cos(a2) * 12), Math.round(e.y - oy - Z * DEPTH - Hh - 4 + Math.sin(a2) * 3), 2, 2); }
  };
  E.NET.lionsmane = {
    ser: (q, o) => { o.va = r2(q.va); o.pp = r2(q.pp); o.am = r2(q.arm); o.sp = r2(q.spin); o.gl = r2(q.glow); o.bl = r2(q.bloom); o.tg = q.tg; o.lf = r2(q.lift); o.ti = r2(q.tilt); o.rv = r2(q.rev); o.ro = r2(q.rot); o.pi = r2(q.pitch); },
    app: (e, o) => { e.va = o.va; e.pp = o.pp; e.arm = o.am; e.spin = o.sp; e.glow = o.gl; e.bloom = o.bl; e.tg = o.tg; e.lift = o.lf; e.tilt = o.ti; e.rev = o.rv; e.rot = o.ro; e.pitch = o.pi; },
    tick: (e, dt, t) => simMane(e, t || Combat.clock, dt || 1 / 60),
  };
})();
