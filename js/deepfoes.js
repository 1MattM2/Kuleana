// Creatures of the Glowing Deep (Zone 4). With the brood (mites, nests, hives, centipedes) and the tiger sharks:
//
//   lionsmane - the lion's mane jellyfish: the largest jelly there is. Its bell is a dome of crimson and gold
//               scalloped into eight lobes, rimmed with light; frilled oral arms hang under it like curtains;
//               and its mane is eight great ribbons of tentacles, each a bundle moving as one, rippling on
//               the same slow wave, light running down them in pulses. It glows: you can see it across the
//               pool. It drifts, clenching and gliding. When it means you harm:
//                 SWEEP: the ribbons gather to one side, glowing (the arc they will cover shows on the water),
//                        and sweep round in front of it;
//                 BLOOM: the bell clenches, the ribbons draw up under it, and it flings them out all round in
//                        a ring of light; then it hangs open, spent (strike it then);
//                 SURGE: a hard pulse of the bell and it glides at you, the mane streaming.
//               Its ribbons sting what they touch. It can only be struck from the water (wade in).
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2;
  const { rnd, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const r2 = (v) => Math.round((v || 0) * 100) / 100;
  const css = PAL.css;
  const wetAt = (x, y) => (Level.waterAt ? Level.waterAt(x, y) : 0);
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  ST.lionsmane = { hp: 360, r: 26, mat: "flesh", kb: 0, noStun: true, aquatic: true, big: 16, barY: 60, colors: [css(PAL.R.hibiscus[2]), css(PAL.R.sun[4]), css(PAL.R.fire[3])] };
  const NR = 7, RL = 112, RN = 24;     // ribbons, their length, samples along each
  E.SETUP.lionsmane = (e) => { e.va = rnd(0, TAU); e.pulse = 0; e.cd = rnd(1.5, 2.5); e.hitT = {}; e.R = 26; e.speed = 0; };
  // a ribbon's centre line: from its root on the bell's rim, trailing behind (or flung as the state says),
  // rippling on one wave shared by all of them (each a little behind the last)
  function ribbon(e, k, t, out) {
    // a lock of the mane: it hangs from the bell's margin and trails behind as the bell moves (a jellyfish's
    // tentacles fall and stream; they do not reach out). Flung out round it only in the bloom, swept as one
    // mass in the sweep
    const st = e.state, u = e.st || 0, back = (e.va || 0) + Math.PI, f = (k - (NR - 1) / 2) / ((NR - 1) / 2), aim = e.aim || 0, sw = e.sw || 1, R = e.R || 26;
    let dx = Math.cos(back) * 0.55, dy = Math.sin(back) * 0.34 + 0.85, len = RL, amp = 5, spreadOut = 0.3;
    if (st === "windSweep") { const w = sm(u / 0.8), a = aim - sw * 1.3; dx += (Math.cos(a) * 0.9 - dx) * w * 0.7; dy += (Math.sin(a) * 0.55 + 0.4 - dy) * w * 0.7; len = RL * (1 - 0.2 * w); }
    else if (st === "sweep") { const w = sm(u / 0.55), a = aim - sw * 1.3 + sw * 2.6 * w + f * 0.25; dx = Math.cos(a) * 0.95; dy = Math.sin(a) * 0.58 + 0.3; len = RL * 1.15; amp = 3; }
    else if (st === "windBloom") { const w = sm(u / 0.8); len = RL * (1 - 0.6 * w); amp = 2; spreadOut = 0.12 + 0.2 * w; }
    else if (st === "bloom" || st === "spent") { const w = st === "bloom" ? sm(u / 0.25) : 1, a = (k / NR) * TAU + (e.va || 0); dx = Math.cos(a) * w + dx * (1 - w); dy = Math.sin(a) * 0.62 * w + dy * (1 - w); len = RL * (0.4 + 0.75 * w); amp = st === "spent" ? 7 : 3; }
    else if (st === "surge") { len = RL * 1.25; amp = 3; dx = Math.cos(back) * 0.9; dy = Math.sin(back) * 0.5 + 0.45; }
    const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    // its root on the bell's margin (the lock hangs from under the rim, all the way round)
    const [r0x, r0y] = rootOf(e, k, t);
    for (let i = 0; i < RN; i++) {
      const s = i / (RN - 1), along = s * len, wv = Math.sin(t * 2.2 - s * 4.8 + k * 0.5) * amp * s + Math.sin(t * 1.1 + k * 0.9) * 2.5 * s * s;
      // the locks fan apart a little as they fall
      const fan = f * spreadOut * along;
      out[i * 2] = r0x + dx * along - dy * wv + fan; out[i * 2 + 1] = r0y + dy * along + dx * wv * 0.62;
    }
    return out;
  }
  const RB = new Float32Array(RN * 2);
  // the bell: its pulse (clenched 0..1), the centre of its dome, its margin's radius
  function bellOf(e, t) {
    const c = Math.max(0, Math.sin(e.pulse || 0)) ** 2 * (e.state === "windBloom" ? 1.3 : 1), BRc = 32 * (1 - 0.18 * Math.min(1, c)), cy = e.y - 30 - c * 3;
    return { c, BRc, cx: e.x, cy };
  }
  function rootOf(e, k, t) { const B = bellOf(e, t), a = ((k + 0.5) / NR) * TAU + (e.va || 0) * 0.3; return [B.cx + Math.cos(a) * B.BRc * 0.86, B.cy + 6 + Math.sin(a) * B.BRc * 0.36]; }
  AI.lionsmane = function (e, dt, t, P, L, api, d) {
    e.cd -= dt; e.moving = false; e.armor = 1;
    const st = e.state, u = e.st;
    e.pulse += dt * (st === "windBloom" ? 9 : st === "surge" ? 6 : 2.4);
    const thrust = Math.max(0, Math.sin(e.pulse)) ** 2;
    const free = st === "drift" || st === "idle" || st === "surge";
    if (free) {
      let want = e.va;
      const chase = e.alerted && d < 300;
      if (!chase && (!e.goal || Math.hypot(e.goal.x - e.x, e.goal.y - e.y) < 20 || Math.random() < dt * 0.1)) { for (let k = 0; k < 20; k++) { const a = rnd(0, TAU), r = rnd(40, 140), x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r; if (wetAt(x, y) >= 11) { e.goal = { x, y }; break; } } }
      if (chase) want = Math.atan2(P.y - e.y, P.x - e.x); else if (e.goal) want = Math.atan2(e.goal.y - e.y, e.goal.x - e.x);
      e.va += angDiff(want, e.va) * Math.min(1, dt * (st === "surge" ? 3 : 1));
      e.speed = st === "surge" ? 150 * Math.max(0, 1 - u / 0.7) : 8 + thrust * 32;
      const nx = e.x + Math.cos(e.va) * e.speed * dt, ny = e.y + Math.sin(e.va) * e.speed * dt;
      if (wetAt(nx, ny) >= 11 && wetAt(nx + Math.cos(e.va) * 18, ny + Math.sin(e.va) * 18) >= 11) { e.x = nx; e.y = ny; e.moving = true; } else { e.va += 1.4 * dt * 3; e.goal = null; }
    }
    e.face = Math.cos(e.va) >= 0 ? 1 : -1;
    if (!e.alerted) { e.state = "idle"; return; }
    if (st === "idle" || st === "drift") {
      e.state = "drift";
      if (e.cd <= 0) {
        const r = Math.random();
        if (d < 120 && r < 0.45) { e.state = "windSweep"; e.st = 0; e.aim = Math.atan2(P.y - e.y, P.x - e.x); e.sw = Math.random() < 0.5 ? 1 : -1; sfx(api, "jellyPulse"); }
        else if (d < 150 && r < 0.8) { e.state = "windBloom"; e.st = 0; sfx(api, "jellyPulse"); }
        else if (d < 260) { e.state = "surge"; e.st = 0; e.va = Math.atan2(P.y - e.y, P.x - e.x); e.hitT = {}; sfx(api, "jellyRelease"); }
        else e.cd = 0.5;
      }
    } else if (st === "windSweep") { if (u > 0.85) { e.state = "sweep"; e.st = 0; e.hitT = {}; sfx(api, "jellyRelease"); } }
    else if (st === "sweep") { if (u > 0.7) { e.state = "drift"; e.st = 0; e.cd = rnd(1.6, 2.4); } }
    else if (st === "windBloom") { if (u > 0.85) { e.state = "bloom"; e.st = 0; e.hitT = {}; L.fx.push({ kind: "lightring", x: e.x, y: e.y - 6, t: 0, dur: 0.9, R: RL * 1.1, dmg: 2 }); Combat.shake = Math.min(1, Combat.shake + 0.25); sfx(api, "jellyRelease"); } }
    else if (st === "bloom") { if (u > 0.5) { e.state = "spent"; e.st = 0; } }
    else if (st === "spent") { e.armor = 1.5; if (u > 1.3) { e.state = "drift"; e.st = 0; e.cd = rnd(1.8, 2.6); } }
    else if (st === "surge") { if (u > 0.7) { e.state = "drift"; e.st = 0; e.cd = rnd(1.4, 2.2); } }
    // the ribbons sting what they touch (hard in the sweep, the bell itself in a surge)
    const sweeping = e.state === "sweep" && e.st < 0.6, dmg = sweeping || e.state === "surge" ? 2 : 1, every = sweeping ? 0.6 : 1.2;
    for (const q of E.alive || []) {
      const k = keyOf(q); if (t - (e.hitT[k] ?? -9) < every || wetAt(q.x, q.y) < 11) continue;
      let hit = Math.hypot(q.x - e.x, (q.y - e.y) / 0.7) < e.R * 0.9;
      if (!hit && e.state !== "windBloom") for (let rk = 0; rk < NR && !hit; rk++) { const C = e._ch && e._ch[rk] ? e._ch[rk].p : ribbon(e, rk, t, RB); for (let i = 4; i < RN && !hit; i += 2) if (Math.abs(C[i * 2] - q.x) < 7 && Math.abs(C[i * 2 + 1] - (q.y - 4)) < 7) hit = true; }
      if (hit && q._api.hurt(dmg, e.x, e.y, "sting")) e.hitT[k] = t;
    }
  };
  E.ON_DEATH.lionsmane = (e) => { for (let k = 0; k < 40; k++) { const a = Math.random() * TAU, r = Math.random() * 60; Combat.addPart({ x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r * 0.6, vx: rnd(-20, 20), vy: rnd(-40, -10), g: -10, life: rnd(0.8, 1.6), col: k % 3 ? css(PAL.R.fire[3]) : css(PAL.R.sun[5]), size: 1, kind: "ember", glow: true }); } };

  // ---- drawing: everything of it is painted into one pixel buffer a frame, then put on the screen at once.
  // Under the water it is a silhouette: a great dark shape, the rim of its bell and its strands catching a little
  // of the pool's light. When it attacks, its mane comes up out of the water and shows its colours.
  const pk = (c) => (255 << 24) | ((c[2] | 0) << 16) | ((c[1] | 0) << 8) | (c[0] | 0), WHITE = pk([255, 255, 255]);
  const BW = 320, BH0 = 300, BX = 160, BY = 170;
  function buf(e) { if (e._mb) return e._mb; const [cv, cx] = K.canvas(BW, BH0), img = cx.createImageData(BW, BH0); return (e._mb = { cv, cx, img, d: new Uint32Array(img.data.buffer), sm: new Uint8Array(BW * BH0) }); }
  // the mane in the water: each lock a chain of nodes with weight and drag, following the pose the jelly gives
  // it (hanging, trailing behind as it moves, flung out in the bloom, swept round in the sweep) the way a
  // real tentacle follows: late, swinging, the current pushing at it
  function simMane(e, t, dt) {
    const N = RN, rest = (RL * 1.02) / (N - 1);
    if (!e._ch) { e._ch = []; for (let k = 0; k < NR; k++) { const p = Float32Array.from(ribbon(e, k, t, new Float32Array(N * 2))), v = new Float32Array(N * 2); e._ch.push({ p, v }); } }
    const st = e.state, att = st === "sweep" ? 11 : st === "bloom" ? 9 : st === "windSweep" || st === "windBloom" ? 5 : 1.6;
    const drag = Math.exp(-dt * (st === "sweep" || st === "bloom" ? 2.2 : 3.4));
    for (let k = 0; k < NR; k++) {
      const C = e._ch[k], P = C.p, V = C.v, T = ribbon(e, k, t, RB);
      P[0] = T[0]; P[1] = T[1]; V[0] = 0; V[1] = 0;
      for (let i = 1; i < N; i++) {
        const w = Math.pow(i / (N - 1), 1.2), j = i * 2;
        V[j] += (T[j] - P[j]) * att * w * dt * 8; V[j + 1] += (T[j + 1] - P[j + 1]) * att * w * dt * 8;
        // the current and the sinking: a slow push of the water, strands settling downward
        V[j] += Math.sin(t * 0.7 + P[j + 1] * 0.02 + k) * 10 * dt; V[j + 1] += (Math.cos(t * 0.6 + P[j] * 0.02 + k * 0.7) * 6 + 14) * dt;
        V[j] *= drag; V[j + 1] *= drag;
        P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt;
      }
      // the strands keep their length (from the root down)
      for (let it = 0; it < 2; it++) for (let i = 1; i < N; i++) {
        const j = i * 2, dx = P[j] - P[j - 2], dy = P[j + 1] - P[j - 1], l = Math.hypot(dx, dy) || 1, want = Math.min(Math.max(l, rest * 0.75), rest * 1.12);
        if (l !== want) { const f = want / l; P[j] = P[j - 2] + dx * f; P[j + 1] = P[j - 1] + dy * f; }
      }
    }
  }
  const STR = [[120, 20, 30], [176, 46, 36], [222, 92, 50], [244, 150, 90], [252, 206, 164], [255, 236, 214]].map(pk);
  const SIL = [[4, 6, 16], [6, 10, 22], [8, 14, 28], [12, 20, 36], [70, 150, 180], [120, 210, 226]].map(pk);
  function drawLock(put, pts, x0w, y0w, k, surf, fl, glowing) {
    const M = 6;
    for (let j = 0; j < M; j++) {
      const jo = j - (M - 1) / 2, seed = k * 13 + j * 7, len = 0.72 + ((seed * 37) % 29) / 100;
      for (let i = 0; i < RN - 1; i++) {
        const s = i / (RN - 1); if (s > len) break;
        const x0 = pts[i * 2] - x0w, y0 = pts[i * 2 + 1] - y0w, x1 = pts[i * 2 + 2] - x0w, y1 = pts[i * 2 + 3] - y0w;
        const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, n = Math.ceil(l);
        for (let q = 0; q < n; q++) {
          const ff = q / n, sj = s + ff / (RN - 1), off = jo * (0.7 + sj * 2.6) + Math.sin(sj * 9 + seed) * 1.1 * sj, tip = sj / len;
          if ((tip > 0.5 && ((q + j + i) % 3 === 0)) || (tip > 0.8 && ((q + j) % 2 === 0))) continue;
          let ci = tip < 0.15 ? 0 : tip < 0.38 ? 1 : tip < 0.62 ? 2 : tip < 0.85 ? 3 : 4;
          if (Math.abs(jo) > M * 0.35 && ci > 0) ci -= 1;
          if (glowing) ci = Math.min(5, ci + 1);
          const px = x0 + dx * ff + nx * off, py = y0 + dy * ff + ny * off;
          // under the water a dark shape; where it has come up, its colours (dithered across the line)
          const up = PAL.bayer(Math.round(px), Math.round(py)) + 0.5 < surf;
          put(px, py, fl ? WHITE : up ? STR[ci] : SIL[(i * 3 + j + k) % 11 === 0 ? 4 : Math.min(2, ci)]);
        }
      }
    }
  }
  const PTS = Array.from({ length: NR }, () => new Float32Array(RN * 2));
  E.DRAW.lionsmane = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy, st = e.state, u = e.st || 0, dt = Math.min(0.05, Math.max(0, t - (e._dt === undefined ? t : e._dt))); e._dt = t;
    const glowing = st === "windSweep" || st === "windBloom" || st === "surge";
    // it surfaces to strike: its mane comes up out of the water, colour and all; then sinks back to a shadow
    const want = st === "windSweep" || st === "sweep" || st === "bloom" || st === "surge" || st === "windBloom" ? 1 : 0;
    e._surf = (e._surf || 0) + (want - (e._surf || 0)) * Math.min(1, dt * (want ? 7 : 3.5)); if (Math.abs(e._surf - want) < 0.04) e._surf = want;
    const surf = e._surf, Bl = bellOf(e, t);
    simMane(e, t, dt || 1 / 60);
    if (g) { L0.glow(g, x, y - 30, 80, surf > 0.3 ? "255,150,80" : "90,190,230", 0.18 + surf * 0.3); }
    // the telegraph on the water: the arc of a sweep; the ring of a bloom
    if (st === "windSweep") { const a0 = (e.aim || 0) - (e.sw || 1) * 1.3; for (let k = 0; k < 40; k++) { if ((k + ((t * 20) | 0)) % 3) continue; const a = a0 + (e.sw || 1) * 2.6 * (k / 39); ctx.fillStyle = "#ffd28a"; ctx.fillRect(Math.round(x + Math.cos(a) * RL), Math.round(y + Math.sin(a) * RL * 0.62), 2, 1); } }
    if (st === "windBloom") { const R = RL * 1.1 * sm(u / 0.8); for (let k = 0; k < 64; k++) { if ((k + ((t * 24) | 0)) % 2) continue; const a = (k / 64) * TAU; ctx.fillStyle = "#ffd28a"; ctx.fillRect(Math.round(x + Math.cos(a) * R), Math.round(y - 6 + Math.sin(a) * R * 0.7), 2, 1); } }
    const M = buf(e), D = M.d;
    if (M.box) { const [a0, b0, a1, b1] = M.box; for (let yy = b0; yy <= b1; yy++) D.fill(0, yy * BW + a0, yy * BW + a1 + 1); }
    let bx0 = BW, by0 = BH0, bx1 = -1, by1 = -1;
    const put = (px, py, c) => { px = Math.round(px); py = Math.round(py); if (px >= 0 && py >= 0 && px < BW && py < BH0) { D[py * BW + px] = c; if (px < bx0) bx0 = px; if (px > bx1) bx1 = px; if (py < by0) by0 = py; if (py > by1) by1 = py; } };
    const x0w = e.x - BX, y0w = e.y - BY;
    const back = [], front = [];
    for (let k = 0; k < NR; k++) { const a = ((k + 0.5) / NR) * TAU + (e.va || 0) * 0.3; (Math.sin(a) < 0 ? back : front).push(k); }
    for (const k of back) drawLock(put, e._ch[k].p, x0w, y0w, k, surf, fl, glowing);
    // the bell. A giant jelly's bell is a soft dome, wider than tall, thick and clear at the crown, thin at the
    // margin, which is scalloped into eight lobes; under it the oral arms hang in folded curtains. It pulses:
    // the margin pulls in and the dome rises (a push of water), then it relaxes slowly back out.
    const cx = BX, cy = BY - 30 - Bl.c * 3, BRc = Bl.BRc, RY = BRc * 0.62, dome = 14 + Bl.c * 6;
    const col = (full, dark) => (fl ? WHITE : PAL.bayer(cx, cy) + 0.5 < surf * 0.6 ? pk(full) : pk(dark));
    // the oral arms (behind the front of the rim): folded curtains, rose and cream, swaying
    for (let a = 0; a < 5; a++) {
      const ax = cx - 14 + a * 7, top = cy + 4;
      for (let s2 = 0; s2 < 30; s2++) { const wv = Math.sin(t * 2.2 - s2 * 0.25 + a * 1.3) * (1 + s2 * 0.12), w = 3.6 - s2 * 0.09 + Math.sin(s2 * 1.4 + a) * 0.8, cw = Math.ceil(w); for (let o = -cw; o <= cw; o++) { const edge = Math.abs(o) >= cw - 0.5; if (edge && (s2 + a) % 3 === 0) continue; put(ax + wv + o, top + s2 * 0.8, fl ? WHITE : surf > 0.5 ? pk(edge ? [168, 52, 64] : (s2 + o + a) % 5 === 0 ? [255, 214, 196] : [226, 132, 126]) : (edge ? SIL[1] : SIL[2])); } }
    }
    // the dome: seen from above and in front, its top a broad ellipse, its near side falling to the rim
    for (let yy = Math.floor(-RY - dome); yy <= RY + 3; yy++) for (let xx = Math.floor(-BRc - 2); xx <= BRc + 2; xx++) {
      const a = Math.atan2(yy / 0.62, xx), lobe = 1 + 0.06 * Math.cos(a * 8 + t * 0.6) - (Math.abs(Math.sin(a * 4)) < 0.06 ? 0.05 : 0);
      const rr = Math.hypot(xx / (BRc * lobe), (yy + dome * 0.4) / (RY * lobe));
      if (rr > 1) continue;
      const h = Math.sqrt(Math.max(0, 1 - rr * rr)), py = yy - h * dome * 0.6;          // the dome rises toward its crown
      const rim = rr > 0.88, lit = (-xx / BRc) * 0.4 + (-yy / RY) * 0.4 + h * 0.5;
      let full = rim ? [214, 70, 52] : rr > 0.7 ? [196, 58, 44] : rr > 0.48 ? [228, 110, 56] : rr > 0.25 ? [244, 160, 80] : [252, 206, 130];
      if (!rim && Math.abs(Math.sin(a * 8)) < 0.1 && rr > 0.3) full = [160, 38, 36];                 // the radial canals
      if (!rim && rr < 0.3 && Math.abs(Math.sin(a * 4 + rr * 10)) < 0.25) full = [255, 236, 196];       // the folds at its heart
      if (lit > 0.78 && !rim) full = [255, 244, 222];                                                 // the wet shine
      if (rim && Math.abs(Math.sin(a * 4)) < 0.12) full = [110, 20, 26];                              // where the lobes part, a dark notch
      let dark = rr > 0.92 ? [70, 130, 160] : lit > 0.6 ? [26, 44, 70] : rr > 0.6 ? [12, 22, 40] : [18, 32, 54];   // the silhouette, its rim catching light
      if (rim && Math.sin(a * 2 + t * 1.2) > 0.6) dark = [110, 190, 210];
      put(cx + xx, cy + py, fl ? WHITE : PAL.bayer(cx + xx, Math.round(cy + py)) + 0.5 < surf ? pk(full) : pk(dark));
      // fill the dome's side down to the rim, so it is solid from the crown to the margin
      if (yy > 0) for (let k2 = 1; k2 <= h * dome * 0.6 + 1; k2++) put(cx + xx, cy + py + k2, fl ? WHITE : PAL.bayer(cx + xx, Math.round(cy + py + k2)) + 0.5 < surf ? pk(rim ? [176, 40, 40] : [214, 84, 50]) : pk([10, 18, 34]));
    }
    void col;
    for (const k of front) drawLock(put, e._ch[k].p, x0w, y0w, k, surf, fl, glowing);
    bx0 = Math.max(1, bx0 - 1); by0 = Math.max(1, by0 - 1); bx1 = Math.min(BW - 2, bx1 + 1); by1 = Math.min(BH0 - 2, by1 + 1);
    const old = M.box, ux0 = old ? Math.min(old[0], bx0) : bx0, uy0 = old ? Math.min(old[1], by0) : by0, ux1 = old ? Math.max(old[2], bx1) : bx1, uy1 = old ? Math.max(old[3], by1) : by1;
    M.box = [bx0, by0, bx1, by1];
    if (ux1 >= ux0) M.cx.putImageData(M.img, 0, 0, ux0, uy0, ux1 - ux0 + 1, uy1 - uy0 + 1);
    // under the water it is a shade in the water (the pool shows through it a little); up, it is solid
    ctx.globalAlpha = 0.9 + surf * 0.1; ctx.drawImage(M.cv, Math.round(x - BX), Math.round(y - BY)); ctx.globalAlpha = 1;
    // pulses of light running down the strands (faint under the water)
    for (let k = 0; k < NR; k++) { const P2 = e._ch[k].p; for (let p = 0; p < 2; p++) { const s2 = ((t * 0.45 + p * 0.5 + k * 0.13) % 1), i = Math.min(RN - 2, Math.floor(s2 * (RN - 1))); ctx.globalAlpha = 0.35 + surf * 0.65; ctx.fillStyle = surf > 0.5 ? "#fff6dc" : "#a8e8f4"; ctx.fillRect(Math.round(P2[i * 2] - ox), Math.round(P2[i * 2 + 1] - oy), 1, 1); } }
    ctx.globalAlpha = 1;
    if (st === "spent") for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; ctx.fillStyle = "#fff4d8"; ctx.fillRect(Math.round(x + Math.cos(a) * 14), Math.round(cy - BY + y - dome - 8 + Math.sin(a) * 3), 2, 2); }
    if (st === "windSweep" || st === "windBloom") telegraph(ctx, x, y - 30 - dome - RY - 14, t);
  };
  E.NET.lionsmane = {
    ser: (q, o) => { o.va = r2(q.va); o.pu = r2(q.pulse); o.am = r2(q.aim); o.sw = q.sw; },
    app: (e, o) => { e.va = o.va; e.pulse = o.pu; e.aim = o.am; e.sw = o.sw; if (!e.R) e.R = 26; },
  };
})();
