// Creatures of the Glowing Deep (Zone 4). With the brood (mites, nests, hives, centipedes) and the tiger sharks:
//
// LION'S MANE JELLYFISH (lionsmane). Worked through docs/CREATURE_PROCESS.md.
//   TRUTH. The largest jellyfish there is (Cyanea capillata). Its bell is a soft, thick-centred disc scalloped
//     into eight lobes, crimson at the margin and amber to gold toward the middle; under it a frilled mass of
//     oral arms. From the clefts between the lobes hang eight clusters of hair-fine tentacles, many times the
//     bell's width: the mane. It swims by pulsing: the bell contracts fast (a third of a second), pushing it
//     forward, then relaxes slowly and coasts. The tentacles are passive: they sink, and they stream behind
//     along the path the bell took, swinging wide when it turns. Fragments torn from the mane go on stinging.
//   LOOK. Seen as the Star Cave's whale shark is: from above, through the water. Under it is a translucent
//     shadow darkening the pool, the strokes of the water still showing through, plankton catching the light on
//     its rim and running down its strands. The mane hangs down into the deep (down the screen, fading into the
//     dark) when it is still, and streams out flat behind it when it swims. Only near the surface do its
//     colours show: crimson, amber, gold.
//   BUILD. The bell's pulse is a rhythm (fast clench, slow relax) that drives its speed. Each of 56 strands is a
//     chain of 18 points in three dimensions (depth too) with water's drag and a slow sinking, pinned to the
//     bell's rim; four oral arms are shorter, heavier chains under its middle.
//   FIGHT. A drifting net, not a charger: the danger is always the mane, the bell is where you hit it. It must
//     be fought in the water.
//     PASS AND TURN: it swims past you, slows (the mane lights up along its length), then turns hard: the whole
//       trailing mane swings round through where you were. Counter: get to its side ahead of it, or right up
//       against the bell, where the mane isn't.
//     THE NET: it stops, goes still, and lets the mane spread out over the surface in eight locks round it, gaps
//       between them; then it clenches and draws everything in at once. Counter: stand in a gap or get out;
//       after the snap it hangs spent and open.
//     SHED (when it has risen): it convulses and tears loose pieces of its mane, which drift on the pool's
//       current, still stinging, for several seconds.
//     At half its health it rises to the surface for good (THE MANE RISES): its colours show, it pulses faster,
//     it turns twice in a row, and it sheds.
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2;
  const { rnd, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const r2 = (v) => Math.round((v || 0) * 100) / 100;
  const css = PAL.css, H = K.hash2;
  const wetAt = (x, y) => (Level.waterAt ? Level.waterAt(x, y) : 0);
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  ST.lionsmane = { hp: 540, r: 26, mat: "flesh", kb: 0, noStun: true, aquatic: true, big: 16, barY: 46, colors: [css(PAL.R.hibiscus[2]), css(PAL.R.sun[4]), css(PAL.R.fire[3])] };
  const NC = 8, NS = 7, NN = 18, R0 = 30, SQ = 0.86, DEPTH = 0.55, LOBE = 0.13;
  const CLENCH = 0.28;                                         // the share of a pulse spent contracting
  const clench = (p) => (p < CLENCH ? sm(p / CLENCH) : 1 - sm((p - CLENCH) / (1 - CLENCH)));
  E.SETUP.lionsmane = (e) => { e.va = rnd(0, TAU); e.spd = 0; e.pp = Math.random(); e.cd = rnd(2, 3); e.hitT = {}; e.surf = 0; e.arm = 0; e.phase = 1; e.spin = rnd(0, TAU); e.side = Math.random() < 0.5 ? 1 : -1; e.sw = 1; e.R = R0; };

  // ---- the body's state each moment
  const bellR = (e) => R0 * (1 - 0.2 * clench(e.pp || 0));
  const bellZ = (e) => -5 * (1 - (e.surf || 0));
  function rootOf(e, c, j, out) {
    const a = (e.spin || 0) + ((c + 0.5) / NC) * TAU + (j - (NS - 1) / 2) * 0.06, R = bellR(e) * 0.9;
    out[0] = e.x + Math.cos(a) * R; out[1] = e.y + Math.sin(a) * R * SQ; out[2] = bellZ(e) - 2; return a;
  }
  // ---- the mane: strands of points in 3D (x, y on the water, z depth: 0 at the surface, negative down)
  function initMane(e) {
    const S = [], back = (e.va || 0) + Math.PI, r = [0, 0, 0];
    for (let c = 0; c < NC; c++) for (let j = 0; j < NS; j++) {
      const seg = 6.5 + H(c, j, 3) * 4.5, P = new Float32Array(NN * 3), Q = new Float32Array(NN * 3);
      rootOf(e, c, j, r);
      for (let i = 0; i < NN; i++) { P[i * 3] = r[0] + Math.cos(back) * i * seg * 0.7; P[i * 3 + 1] = r[1] + Math.sin(back) * i * seg * 0.7; P[i * 3 + 2] = r[2] - i * seg * 0.5; }
      Q.set(P); S.push({ c, j, seg, P, Q, seed: H(c, j, 9) * 50 });
    }
    const A = [];
    for (let k = 0; k < 4; k++) { const P = new Float32Array(10 * 3), Q = new Float32Array(10 * 3); for (let i = 0; i < 10; i++) { P[i * 3] = e.x; P[i * 3 + 1] = e.y; P[i * 3 + 2] = -4 - i * 3; } Q.set(P); A.push({ P, Q, seg: 4.2, k }); }
    e._mn = { S, A, t: 0 };
  }
  // one step of the water: drag, a slow sink, the pool's current, and what the jelly is doing to its mane
  function simMane(e, t, dt) {
    if (!e._mn) initMane(e);
    if (dt <= 0) return;
    const M = e._mn, st = e.state, u = e.st || 0, r = [0, 0, 0], inWater = wetAt(e.x, e.y) >= 11;
    const steps = dt > 0.025 ? 2 : 1, h = dt / steps;
    // how the water holds the strands: thick in the drift, looser while it swings them (so they carry round)
    const drag = st === "whip" ? 3.2 : st === "spread" || st === "netWind" ? 4.5 : 4, damp = Math.exp(-drag * h);
    for (let n = 0; n < steps; n++) {
      for (const s of M.S) {
        const P = s.P, Q = s.Q, ra = rootOf(e, s.c, s.j, r);
        P[0] = r[0]; P[1] = r[1]; P[2] = r[2]; Q[0] = r[0]; Q[1] = r[1]; Q[2] = r[2];
        for (let i = 1; i < NN; i++) {
          const o = i * 3, f = i / (NN - 1);
          const calm = st === "spread" || st === "netWind" ? 0.3 : 1;
          let ax = Math.sin(t * 0.37 + P[o + 1] * 0.021 + s.c) * 7 * calm, ay = Math.cos(t * 0.31 + P[o] * 0.019 + s.j) * 6 * calm, az = -26;
          if (st === "spread" || st === "netWind") {
            // the net: each lock floats up and out along its own line from the bell, the gaps between them kept
            const w = st === "netWind" ? sm(u / 0.8) * 0.4 : 1, dx = Math.cos(ra), dy = Math.sin(ra) * SQ;
            ax += dx * 90 * w; ay += dy * 90 * w; az = 30 * w - 15 * (1 - w);
            // pulled back onto its lock's line (so the locks stay apart)
            const lx = P[o] - e.x, ly = P[o + 1] - e.y, side = -lx * dy + ly * dx; const want = (s.j - (NS - 1) / 2) * 2.2 * f; ax += dy * (side - want) * 3 * w; ay -= dx * (side - want) * 3 * w;
          } else if (st === "snap") {
            // the clench: everything drawn in hard toward the bell
            const lx = e.x - P[o], ly = e.y - P[o + 1], l = Math.hypot(lx, ly) || 1, w = u < 0.3 ? 1 : 0.3;
            ax += (lx / l) * 160 * w * f; ay += (ly / l) * 160 * w * f; az = -10;
          }
          const vx = (P[o] - Q[o]) * damp, vy = (P[o + 1] - Q[o + 1]) * damp, vz = (P[o + 2] - Q[o + 2]) * damp;
          Q[o] = P[o]; Q[o + 1] = P[o + 1]; Q[o + 2] = P[o + 2];
          let nx = P[o] + vx + ax * h * h, ny = P[o + 1] + vy + ay * h * h, nz = P[o + 2] + vz + az * h * h;
          if (nz > 0) nz = 0;
          // the shore holds the strands back (it can't drape over dry ground)
          if (inWater && (i & 1) && wetAt(nx, ny - nz * DEPTH) < 11) { nx = Q[o]; ny = Q[o + 1]; nz = Math.min(0, Q[o + 2] + 2); }
          P[o] = nx; P[o + 1] = ny; P[o + 2] = nz;
        }
        // each point keeps its distance from the one before it (followed from the root out)
        for (let i = 1; i < NN; i++) {
          const o = i * 3, p = o - 3, dx = P[o] - P[p], dy = P[o + 1] - P[p + 1], dz = P[o + 2] - P[p + 2], l = Math.hypot(dx, dy, dz) || 1, k = s.seg / l;
          P[o] = P[p] + dx * k; P[o + 1] = P[p + 1] + dy * k; P[o + 2] = P[p + 2] + dz * k;
        }
      }
      // the oral arms: heavier, shorter, hanging from under the middle
      for (const A of M.A) {
        const P = A.P, Q = A.Q, a = (e.spin || 0) * 0.5 + A.k * (TAU / 4) + 0.4;
        P[0] = e.x + Math.cos(a) * 5; P[1] = e.y + Math.sin(a) * 5 * SQ; P[2] = bellZ(e) - 3; Q.set(P.subarray(0, 3));
        const dA = Math.exp(-3.2 * h);
        for (let i = 1; i < 10; i++) {
          const o = i * 3, vx = (P[o] - Q[o]) * dA, vy = (P[o + 1] - Q[o + 1]) * dA, vz = (P[o + 2] - Q[o + 2]) * dA;
          Q[o] = P[o]; Q[o + 1] = P[o + 1]; Q[o + 2] = P[o + 2];
          P[o] += vx + Math.sin(t * 0.8 + i + A.k) * 6 * h * h; P[o + 1] += vy; P[o + 2] = Math.min(0, P[o + 2] + vz - 22 * h * h);
        }
        for (let i = 1; i < 10; i++) { const o = i * 3, p = o - 3, dx = P[o] - P[p], dy = P[o + 1] - P[p + 1], dz = P[o + 2] - P[p + 2], l = Math.hypot(dx, dy, dz) || 1, k = A.seg / l; P[o] = P[p] + dx * k; P[o + 1] = P[p + 1] + dy * k; P[o + 2] = P[p + 2] + dz * k; }
      }
    }
  }

  // ---- what it does
  const RATE = { drift: 0.5, idle: 0.5, stalk: 0.82, coil: 0.22, whip: 1.5, netWind: 0.18, spread: 0.1, snap: 2.4, spent: 0.28, shed: 1.3 };
  AI.lionsmane = function (e, dt, t, P, L, api, d) {
    e.cd -= dt; e.moving = false;
    if (e.phase === 1 && e.hp < e.max * 0.5) { e.phase = 2; L.banner = { title: "THE MANE RISES", sub: "It comes up out of the deep", t0: t }; Combat.shake = Math.min(1, Combat.shake + 0.4); sfx(api, "jellyRelease"); }
    const st = e.state, u = e.st, fast = e.phase >= 2 ? 1.25 : 1;
    // the pulse: a fast clench that drives it forward, a slow relax while it coasts
    const p0 = e.pp; e.pp = (e.pp + dt * (RATE[st] || 0.5) * fast) % 1;
    if (e.pp < p0) { e.ringT = t; if (e.alerted && Math.random() < 0.5) sfx(api, "jellyPulse"); }
    const thrust = st === "whip" ? 0 : st === "stalk" ? 150 : st === "spread" || st === "netWind" || st === "spent" ? 0 : 90;
    if (e.pp < CLENCH) e.spd += thrust * fast * dt;
    e.spd *= Math.exp(-dt * (st === "netWind" || st === "spread" ? 3 : 1.15));
    e.spin = (e.spin || 0) + dt * 0.05;
    // near the surface (its colours) when it strikes, and for good once it has risen
    const surfWant = e.phase >= 2 ? 1 : st === "spread" || st === "snap" || st === "netWind" ? 0.75 : st === "coil" || st === "whip" ? 0.4 : 0;
    e.surf += (surfWant - e.surf) * Math.min(1, dt * 1.3);
    const armed = st === "coil" || st === "whip" || st === "netWind" || st === "spread" || st === "snap" || st === "shed";
    e.arm += ((armed ? 1 : 0) - e.arm) * Math.min(1, dt * (armed ? 3 : 1.5));
    // steering: slow and smooth (it is a jellyfish), sharp only in the turn
    let want = e.va, turn = 0.55;
    if (!e.alerted) {
      if (!e.goal || Math.hypot(e.goal.x - e.x, e.goal.y - e.y) < 24 || Math.random() < dt * 0.08) for (let k = 0; k < 20; k++) { const a = rnd(0, TAU), r = rnd(50, 150), x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r; if (wetAt(x, y) >= 12) { e.goal = { x, y }; break; } }
      if (e.goal) want = Math.atan2(e.goal.y - e.y, e.goal.x - e.x);
    } else if (st === "stalk" || st === "drift" || st === "idle") {
      // it makes passes: it swims for a point beside you and beyond, so its mane comes by after it
      const a = Math.atan2(P.y - e.y, P.x - e.x), gx = P.x + Math.cos(a + e.side * Math.PI / 2) * 44 + Math.cos(a) * 70, gy = P.y + Math.sin(a + e.side * Math.PI / 2) * 44 + Math.sin(a) * 70;
      want = Math.atan2(gy - e.y, gx - e.x); turn = 0.9 * fast;
      if (d > 200 && Math.random() < dt * 0.3) e.side = -e.side;
    } else turn = st === "whip" ? 0 : 0.2;
    if (st === "whip") e.va = e.va0 + e.sw * Math.PI * 0.92 * sm(u / 0.55);
    else e.va += Math.max(-turn * dt, Math.min(turn * dt, angDiff(want, e.va)));
    const sp = st === "whip" ? 110 * (1 - sm(u / 0.6)) + e.spd : e.spd;
    const nx = e.x + Math.cos(e.va) * sp * dt, ny = e.y + Math.sin(e.va) * sp * dt;
    if (wetAt(nx, ny) >= 11 && wetAt(nx + Math.cos(e.va) * 26, ny + Math.sin(e.va) * 26) >= 11) { e.x = nx; e.y = ny; e.moving = sp > 4; }
    else { e.va += 1.6 * dt * e.side; e.spd *= Math.exp(-dt * 3); e.goal = null; }
    e.face = Math.cos(e.va) >= 0 ? 1 : -1;
    simMane(e, t, dt);
    if (!e.alerted) { e.state = "drift"; return; }
    const inW = wetAt(P.x, P.y) >= 11;
    if (st === "idle" || st === "drift") e.state = "stalk";
    else if (st === "stalk") {
      if (e.cd <= 0 && inW) {
        const fx = Math.cos(e.va), fy = Math.sin(e.va), along = fx * (P.x - e.x) + fy * (P.y - e.y), cross = fx * (P.y - e.y) - fy * (P.x - e.x);
        const r = Math.random();
        if (d < 180 && along < 10 && r < 0.75) { e.state = "coil"; e.st = 0; e.sw = cross > 0 ? 1 : -1; e.chain = e.phase >= 2 ? 1 : 0; sfx(api, "jellyPulse"); }
        else if (d < 120 && r < 0.6) { e.state = "netWind"; e.st = 0; sfx(api, "jellyPulse"); }
        else if (e.phase >= 2 && r < 0.4) { e.state = "shed"; e.st = 0; sfx(api, "squelch"); }
        else e.cd = 0.4;
      }
    } else if (st === "coil") { if (u > (e.chained ? 0.35 : 0.7)) { e.state = "whip"; e.st = 0; e.va0 = e.va; e.hitT = {}; e.chained = 0; sfx(api, "jellyRelease"); sfx(api, "whoosh"); } }
    else if (st === "whip") { if (u > 0.65) { if (e.chain) { e.chain = 0; e.chained = 1; e.state = "coil"; e.st = 0; e.sw = -e.sw; } else { e.state = "stalk"; e.st = 0; e.cd = rnd(1.8, 2.6) / fast; } } }
    else if (st === "netWind") { if (u > 0.85) { e.state = "spread"; e.st = 0; } }
    else if (st === "spread") { if (u > (e.phase >= 2 ? 1.8 : 2.3)) { e.state = "snap"; e.st = 0; e.hitT = {}; e.ringBig = t; Combat.shake = Math.min(1, Combat.shake + 0.3); sfx(api, "jellyRelease"); sfx(api, "splash"); } }
    else if (st === "snap") { if (u > 0.45) { e.state = "spent"; e.st = 0; } }
    else if (st === "spent") { if (u > 1.5) { e.state = "stalk"; e.st = 0; e.cd = rnd(1.4, 2.2) / fast; } }
    else if (st === "shed") {
      if (u > 0.6 && !e.shed) {
        e.shed = 1; const M = e._mn;
        for (let k = 0; k < 9; k++) { const s = M.S[(Math.random() * M.S.length) | 0], i = 6 + ((Math.random() * 10) | 0), o = i * 3; L.fx.push({ kind: "manefrag", x: s.P[o], y: s.P[o + 1] - s.P[o + 2] * DEPTH, a: Math.random() * TAU, seed: Math.random() * 40, t: 0, dur: 7.5, dmg: 1 }); }
        Combat.shake = Math.min(1, Combat.shake + 0.2); sfx(api, "squelch");
      }
      if (u > 1) { e.shed = 0; e.state = "stalk"; e.st = 0; e.cd = rnd(1.2, 2); }
    }
    // the armour of the bell: open after the snap, harder to hurt deep under the water
    e.armor = e.state === "spent" ? 0.7 : e.surf > 0.6 ? 1 : 1.35;
    // stings: the bell, and wherever its mane is near the surface (the deep strands are out of reach)
    const M = e._mn, sharp = e.arm > 0.5, dmg = sharp || e.state === "snap" ? 2 : 1, every = sharp ? 0.7 : 1.3, R = bellR(e);
    for (const q of E.alive || []) {
      const k = keyOf(q); if (t - (e.hitT[k] ?? -9) < every || wetAt(q.x, q.y) < 11) continue;
      let hit = Math.hypot(q.x - e.x, (q.y - e.y) / SQ) < R * 0.9;
      const qy = q.y - 3;
      if (!hit && M && e.state !== "spent") for (let si = 0; si < M.S.length && !hit; si++) { const Pp = M.S[si].P; for (let i = 3; i < NN; i++) { const o = i * 3, z = Pp[o + 2]; if (z < -38) continue; if (Math.abs(Pp[o] - q.x) < 5 && Math.abs(Pp[o + 1] - z * DEPTH - qy) < 5) { hit = true; break; } } }
      if (hit && q._api.hurt(dmg, e.x, e.y, "sting")) e.hitT[k] = t;
    }
  };
  E.ON_DEATH.lionsmane = (e) => { for (let k = 0; k < 36; k++) { const a = Math.random() * TAU, r = Math.random() * 40; Combat.addPart({ x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r * SQ, vx: rnd(-12, 12), vy: rnd(-8, 14), drag: 1.2, g: 6, life: rnd(1.2, 2.4), col: k % 3 ? "#e0784a" : "#ffd2a0", size: 1, kind: "ember", glow: true }); } };

  // ---- a piece of torn mane, drifting on the current (still stinging)
  const fragPos = (r, t) => { const k = 1 - Math.exp(-t * 0.8); return [r.x + Math.cos(r.a) * 26 * k + Math.sin(t * 0.5 + r.seed) * 8, r.y + Math.sin(r.a) * 18 * k + Math.cos(t * 0.4 + r.seed) * 6]; };
  E.FX.manefrag = {
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (r.t < 0.3 || r.t > r.dur - 0.6 || t - (r.hitT[key] ?? -9) < 1 || wetAt(q.x, q.y) < 11) return; const [x, y] = fragPos(r, r.t); if (Math.hypot(q.x - x, q.y - 3 - y) < 9 && q._api.hurt(r.dmg || 1, x, y, "sting")) r.hitT[key] = t; },
    draw(ctx, r, ox, oy, t) {
      const [x, y] = fragPos(r, r.t), fade = Math.min(1, r.t / 0.3, (r.dur - r.t) / 1.2), rot = r.a + r.t * 0.3, curl = Math.sin(r.t * 1.3 + r.seed);
      for (let j = 0; j < 3; j++) {
        let px = x - ox + (j - 1) * 1.5, py = y - oy + (j - 1), a = rot + j * 0.4;
        for (let i = 0; i < 14; i++) {
          a += curl * 0.18 + Math.sin(t * 2 + i * 0.6 + r.seed) * 0.12; px += Math.cos(a) * 1.4; py += Math.sin(a) * 1.4 * SQ;
          const glint = ((i + ((t * 10 + r.seed) | 0)) % 9) === 0;
          ctx.globalAlpha = fade * (glint ? 1 : 0.75 - i * 0.03);
          ctx.fillStyle = glint ? "#fff0cc" : i < 4 ? "#a8303a" : i < 9 ? "#d86a46" : "#f2a870";
          ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
        }
      }
      ctx.globalAlpha = 1;
    },
    glow(g, r, ox, oy) { const [x, y] = fragPos(r, r.t); L0.glow(g, x - ox, y - oy, 12, "255,140,90", 0.18 * Math.min(1, (r.dur - r.t) / 1.2)); },
  };

  // ---- how it is drawn: everything into one buffer with its own transparency, then onto the water at once.
  // The pool shows through it: a shadow in the water, coloured only where it is near the surface.
  const BW = 600, BH = 560, BX = 300, BY = 220;
  function buf(e) { if (e._mb) return e._mb; const [cv, cx] = K.canvas(BW, BH), img = cx.createImageData(BW, BH); return (e._mb = { cv, cx, img, d: img.data, box: null }); }
  // colours: [r, g, b] mixed by how near the surface it is; under the water the deep-navy shadow
  const SHADOW = [7, 11, 24];
  const mix3 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  E.DRAW.lionsmane = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy, dt = Math.min(0.05, Math.max(0, t - (e._dt === undefined ? t : e._dt))); e._dt = t;
    if (e.net || !e._mn) simMane(e, t, e._mn ? dt : 0);
    if (e.net) { const p0 = e._npp === undefined ? e.pp : e._npp; e._npp = e.pp; void p0; }
    const M = buf(e), D = M.d, surf = e.surf || 0, arm = e.arm || 0;
    if (M.box) { const [a0, b0, a1, b1] = M.box; for (let yy = b0; yy <= b1; yy++) D.fill(0, (yy * BW + a0) * 4, (yy * BW + a1 + 1) * 4); }
    let bx0 = BW, by0 = BH, bx1 = -1, by1 = -1;
    // blend a pixel over what is in the buffer (premultiplied by hand)
    const put = (px, py, c, a) => {
      px = Math.round(px); py = Math.round(py); if (px < 0 || py < 0 || px >= BW || py >= BH || a <= 0.01) return;
      const i = (py * BW + px) * 4, da = D[i + 3] / 255, oa = a + da * (1 - a);
      if (fl) { D[i] = 255; D[i + 1] = 255; D[i + 2] = 255; }
      else { D[i] = (c[0] * a + D[i] * da * (1 - a)) / oa; D[i + 1] = (c[1] * a + D[i + 1] * da * (1 - a)) / oa; D[i + 2] = (c[2] * a + D[i + 2] * da * (1 - a)) / oa; }
      D[i + 3] = oa * 255;
      if (px < bx0) bx0 = px; if (px > bx1) bx1 = px; if (py < by0) by0 = py; if (py > by1) by1 = py;
    };
    const wx0 = e.x - BX, wy0 = e.y - BY;
    // 1. the mane: hair-fine strands, a shadow in the water; their colour shows near the surface; light runs
    //    down them (more of it, brighter, when it is about to strike)
    const onW = wetAt(e.x, e.y) >= 11, N = e._mn.S, GL = [[120, 220, 236], [255, 226, 170]];
    for (const s of N) {
      const P = s.P;
      for (let i = 0; i < NN - 1; i++) {
        const o = i * 3, z0 = P[o + 2], f = i / (NN - 1);
        const x0 = P[o] - wx0, y0 = P[o + 1] - z0 * DEPTH - wy0, x1 = P[o + 3] - wx0, y1 = P[o + 4] - P[o + 5] * DEPTH - wy0;
        const near = Math.max(0, Math.min(1, (z0 + 30) / 24)), deep = Math.max(0, Math.min(1, 1 + z0 / 110));
        const warm = near * Math.max(surf, arm * 0.7), col = mix3(SHADOW, f < 0.3 ? [120, 30, 38] : f < 0.65 ? [170, 70, 52] : [206, 120, 84], warm);
        const a = (0.95 - f * 0.45) * (0.45 + 0.55 * deep) + warm * 0.1;
        if (onW && wetAt(x0 + wx0, y0 + wy0) < 11) continue;
        const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
        // a living ripple along the strand
        const nxv = -(y1 - y0) / n, nyv = (x1 - x0) / n, wv = Math.sin(t * 2.4 - i * 0.7 + s.seed) * 0.7 * f;
        for (let q = 0; q < n; q++) { if (f > 0.75 && ((q + i + s.j) & 1)) continue; put(x0 + (x1 - x0) * (q / n) + nxv * wv, y0 + (y1 - y0) * (q / n) + nyv * wv, col, a); }
      }
      // the light running down it
      const nG = 2 + Math.round(arm * 3);
      for (let k = 0; k < nG; k++) {
        const ph = (t * (0.3 + arm * 0.5) + k / nG + s.seed * 0.137) % 1, i = Math.min(NN - 2, Math.floor(ph * (NN - 1))), o = i * 3, z = P[o + 2];
        if (z < -70) continue;
        const gx = P[o] - wx0, gy = P[o + 1] - z * DEPTH - wy0; if (onW && wetAt(gx + wx0, gy + wy0) < 11) continue; const c = surf > 0.5 || arm > 0.6 ? GL[1] : GL[0];
        put(gx, gy, c, 0.85 + arm * 0.15); if (arm > 0.6) { put(gx - 1, gy, c, 0.4); put(gx + 1, gy, c, 0.4); }
      }
    }
    // 2. the oral arms: folded curtains under the middle of the bell
    for (const A of e._mn.A) {
      const P = A.P;
      for (let i = 0; i < 9; i++) {
        const o = i * 3, f = i / 9, xA = P[o] - wx0, yA = P[o + 1] - P[o + 2] * DEPTH - wy0, xB = P[o + 3] - wx0, yB = P[o + 4] - P[o + 5] * DEPTH - wy0;
        const l = Math.hypot(xB - xA, yB - yA) || 1, nx = -(yB - yA) / l, ny = (xB - xA) / l, near = Math.max(0, Math.min(1, (P[o + 2] + 26) / 20)), warm = near * surf;
        for (let q = 0; q < l; q++) {
          const ff = f + (q / l) / 9, hw = 4.2 * (1 - ff * 0.55) * (1 + 0.32 * Math.sin(ff * 26 + t * 1.8 + A.k));
          for (let w = -hw; w <= hw; w += 0.7) { const edge = Math.abs(w) > hw - 1; put(xA + (xB - xA) * (q / l) + nx * w, yA + (yB - yA) * (q / l) + ny * w, mix3(SHADOW, edge ? [246, 196, 182] : [196, 74, 86], warm), (edge ? 0.5 : 0.34) + warm * 0.3); }
        }
      }
    }
    // 3. the bell: a soft disc seen from above, eight lobes, thick and warm at the middle, thin at the margin;
    //    its radial canals and the folded mass under it seen through it; a wet shine when it is up; plankton
    //    lit along its rim when it is down. It clenches (and stretches a little along its way) and relaxes.
    const k = clench(e.pp || 0), R = bellR(e), cxB = BX, cyB = BY + 0 - bellZ(e) * DEPTH, ca = Math.cos(e.va || 0), sa = Math.sin(e.va || 0), spin = e.spin || 0;
    const RR = Math.ceil(R * 1.14);
    for (let yy = -RR; yy <= RR; yy++) for (let xx = -RR; xx <= RR; xx++) {
      const ly = yy / SQ, au = (xx * ca + ly * sa) / (1 + 0.07 * k), av = (-xx * sa + ly * ca) / (1 - 0.06 * k), r = Math.hypot(au, av);
      if (r > R * 1.12) continue;
      const th = Math.atan2(ly, xx) - spin, lob = Math.abs(Math.sin(th * 4)), Rm = R * (0.83 + 0.17 * Math.pow(lob, 0.5)) * (1 - 0.05 * k * (1 - lob)) + 0.7 * Math.sin(th * 36 + t * 0.7);
      const q = r / Rm; if (q > 1) continue;
      const hgt = Math.sqrt(1 - q * q), nX = (xx / R) * 0.9, nY = (ly / R) * 0.9, lit = F_light(nX, nY, hgt);
      // full colour (near the surface)
      let full = q > 0.9 ? [122, 30, 40] : q > 0.7 ? [158, 50, 46] : q > 0.46 ? [186, 84, 54] : q > 0.22 ? [206, 122, 72] : [222, 160, 104];
      if (q > 0.2 && q < 0.92 && Math.abs(Math.sin(th * 8)) < 0.07) full = [150, 40, 42];                                    // radial canals
      if (q > 0.74 && lob < 0.1) full = [104, 20, 28];                                                                         // the clefts
      const fold = 0.32 * (1 + 0.14 * Math.sin(th * 4 + 1.2 * Math.sin(t * 0.7)) + 0.1 * Math.sin(th * 7 + 2 + t * 0.4) + 0.06 * Math.sin(th * 13 + t));
      if (q < fold) full = q > fold - 0.04 ? mix3(full, [236, 180, 150], 0.45) : mix3(full, [150, 44, 52], 0.5);                                                // the folded mass under it
      const shade = 0.66 + 0.42 * lit; full = [full[0] * shade, full[1] * shade, full[2] * shade];
      if (lit > 0.9 && hgt > 0.55 && q > 0.3 && q < 0.6) full = [248, 226, 206];                                                         // the wet shine
      // the shadow (under the water): darkest where it is thickest, a hint of its warmth at the heart
      let dark = mix3(SHADOW, [34, 14, 26], (1 - q) * 0.6);
      if (q < fold) dark = q > fold - 0.05 ? [20, 26, 46] : [14, 9, 20];
      else if (q > 0.25 && q < 0.88 && Math.abs(Math.sin(th * 8)) < 0.05) dark = [18, 32, 50];
      const rimLit = q > 0.9 && lit > 0.05 && Math.sin(th * 3 - t * 1.4) + lit * 1.5 > 0.45;
      if (q > 0.78 && lob < 0.14) dark = [20, 36, 56];
      let c = mix3(dark, full, surf), a = (0.72 + 0.22 * hgt) * (1 - surf) + (0.6 + 0.32 * hgt) * surf;
      if (rimLit && surf < 0.7) { c = mix3([70, 170, 196], c, surf); a = Math.max(a, 0.85); }
      put(cxB + xx, cyB + yy, c, a);
    }
    bx0 = Math.max(0, bx0 - 1); by0 = Math.max(0, by0 - 1); bx1 = Math.min(BW - 1, bx1 + 1); by1 = Math.min(BH - 1, by1 + 1);
    const old = M.box, ux0 = old ? Math.min(old[0], bx0) : bx0, uy0 = old ? Math.min(old[1], by0) : by0, ux1 = old ? Math.max(old[2], bx1) : bx1, uy1 = old ? Math.max(old[3], by1) : by1;
    M.box = bx1 >= bx0 ? [bx0, by0, bx1, by1] : null;
    if (ux1 >= ux0) M.cx.putImageData(M.img, 0, 0, ux0, uy0, ux1 - ux0 + 1, uy1 - uy0 + 1);
    ctx.drawImage(M.cv, Math.round(x - BX), Math.round(y - BY));
    // the water it pushes: a ring of stirred plankton going out from its margin at every clench
    const ring = (t0, big) => { const age = t - t0, dur = big ? 1.3 : 0.9; if (age < 0 || age > dur) return; const v = age / dur, rr = R * 0.95 + (big ? 70 : 20) * Math.sqrt(v), n = Math.round(rr * 1.6); for (let j = 0; j < n; j++) { if ((j + ((t * 12) | 0)) % 3) continue; const a = (j / n) * TAU; ctx.globalAlpha = (1 - v) * 0.8; ctx.fillStyle = surf > 0.5 ? "#ffe6c8" : "#9ee6f2"; ctx.fillRect(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr * SQ), 2, 1); } ctx.globalAlpha = 1; };
    if (e.ringT) ring(e.ringT, false); if (e.ringBig) ring(e.ringBig, true);
    if (g) { L0.glow(g, x, y, 40, surf > 0.4 ? "255,150,110" : "70,190,220", 0.04 + arm * 0.06); }
    if (e.state === "coil" || e.state === "netWind") telegraph(ctx, x, y - R - 16, t);
    if (e.state === "spent") for (let j = 0; j < 3; j++) { const a2 = t * 5 + j * 2.1; ctx.fillStyle = "#fff4d8"; ctx.fillRect(Math.round(x + Math.cos(a2) * 12), Math.round(y - R * 0.5 + Math.sin(a2) * 3), 2, 2); }
  };
  // the light on a dome (the hero's light: top-left, a little toward the viewer)
  const LV = (() => { const l = Math.hypot(-0.55, -0.62, 0.56); return [-0.55 / l, -0.62 / l, 0.56 / l]; })();
  function F_light(nx, ny, nz) { return nx * LV[0] + ny * LV[1] + nz * LV[2]; }
  E.NET.lionsmane = {
    ser: (q, o) => { o.va = r2(q.va); o.pp = r2(q.pp); o.sf = r2(q.surf); o.am = r2(q.arm); o.sp = r2(q.spin); o.rt = q.ringT ? r2(q.ringT) : 0; },
    app: (e, o) => { e.va = o.va; e.pp = o.pp; e.surf = o.sf; e.arm = o.am; e.spin = o.sp; if (o.rt) e.ringT = o.rt; },
  };
})();
