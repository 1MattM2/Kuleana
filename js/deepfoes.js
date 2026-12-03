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
  const NR = 8, RL = 104, RN = 26;     // ribbons, their length, samples along each
  E.SETUP.lionsmane = (e) => { e.va = rnd(0, TAU); e.pulse = 0; e.cd = rnd(1.5, 2.5); e.hitT = {}; e.R = 26; e.speed = 0; };
  // a ribbon's centre line: from its root on the bell's rim, trailing behind (or flung as the state says),
  // rippling on one wave shared by all of them (each a little behind the last)
  function ribbon(e, k, t, out) {
    const st = e.state, u = e.st || 0, back = (e.va || 0) + Math.PI, spread = (k - (NR - 1) / 2) / NR, aim = e.aim || 0, sw = e.sw || 1;
    let base = back + spread * 1.9, len = RL, amp = 7;
    if (st === "windSweep") { const w = sm(u / 0.8); base = base + angDiff(aim - sw * 1.3, base) * w * 0.85 + spread * 0.5 * w; len = RL * (1 - 0.15 * w); }
    else if (st === "sweep") { const w = sm(u / 0.55), a = aim - sw * 1.3 + sw * 2.6 * w; base = a + spread * 0.55; len = RL * 1.15; amp = 4; }
    else if (st === "windBloom") { const w = sm(u / 0.8); len = RL * (1 - 0.65 * w); amp = 3; base = back + spread * 1.9 * (1 + w); }
    else if (st === "bloom") { const w = sm(u / 0.25); base = (k / NR) * TAU + (e.va || 0); len = RL * (0.35 + 0.9 * w); amp = 3 + 6 * w; }
    else if (st === "spent") { base = (k / NR) * TAU + (e.va || 0); len = RL * 0.9; amp = 9; }
    else if (st === "surge") { len = RL * 1.2; amp = 4; }
    const ca = Math.cos(base), sa = Math.sin(base), R = e.R || 26, r0x = e.x + ca * R * 0.8, r0y = e.y - 14 + sa * R * 0.45;
    for (let i = 0; i < RN; i++) {
      const s = i / (RN - 1), along = s * len, wv = Math.sin(t * 2.6 - s * 5.5 + k * 0.7) * amp * s + Math.sin(t * 1.3 + k) * 3 * s * s;
      out[i * 2] = r0x + ca * along - sa * wv; out[i * 2 + 1] = r0y + 14 * s + sa * along * 0.62 + ca * wv * 0.62;
    }
    return out;
  }
  const RB = new Float32Array(RN * 2);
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
      if (!hit && e.state !== "windBloom") for (let rk = 0; rk < NR && !hit; rk++) { ribbon(e, rk, t, RB); for (let i = 4; i < RN && !hit; i += 2) if (Math.abs(RB[i * 2] - q.x) < 7 && Math.abs(RB[i * 2 + 1] - (q.y - 4)) < 7) hit = true; }
      if (hit && q._api.hurt(dmg, e.x, e.y, "sting")) e.hitT[k] = t;
    }
  };
  E.ON_DEATH.lionsmane = (e) => { for (let k = 0; k < 40; k++) { const a = Math.random() * TAU, r = Math.random() * 60; Combat.addPart({ x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r * 0.6, vx: rnd(-20, 20), vy: rnd(-40, -10), g: -10, life: rnd(0.8, 1.6), col: k % 3 ? css(PAL.R.fire[3]) : css(PAL.R.sun[5]), size: 1, kind: "ember", glow: true }); } };

  // ---- drawing: everything of it is painted into one pixel buffer a frame, then put on the screen at once
  const pk = (c) => (255 << 24) | ((c[2] | 0) << 16) | ((c[1] | 0) << 8) | (c[0] | 0), WHITE = pk([255, 255, 255]);
  const RIB = [[70, 14, 24], [128, 24, 30], [184, 50, 34], [226, 96, 48], [246, 160, 84], [255, 220, 150]].map(pk);
  const ARM = [pk([168, 52, 64]), pk([255, 214, 196]), pk([226, 132, 126])];
  const BW = 300, BH0 = 270, BX = 150, BY = 150;            // the buffer, and where the jelly's feet are in it
  function buf(e) { if (e._mb) return e._mb; const [cv, cx] = K.canvas(BW, BH0), img = cx.createImageData(BW, BH0); return (e._mb = { cv, cx, img, d: new Uint32Array(img.data.buffer) }); }
  function drawRibbon(put, pts, x0w, y0w, k, glowing, fl) {
    // a bundle of tentacles: a tapering band, dark crimson at its edges, orange, a pale gold core, the fine
    // strands showing along it
    for (let i = 0; i < RN - 1; i++) {
      const x0 = pts[i * 2] - x0w, y0 = pts[i * 2 + 1] - y0w, x1 = pts[i * 2 + 2] - x0w, y1 = pts[i * 2 + 3] - y0w, s = i / (RN - 1);
      const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, n = Math.ceil(l);
      for (let j = 0; j < n; j++) {
        const f = j / n, cx = x0 + dx * f, cy = y0 + dy * f, sj = s + f / (RN - 1);
        // wide at the root and frilled along its edges, the frill rippling
        const w = 6.4 * (1 - sj * 0.8) + 0.6 + Math.sin(sj * 40 + k) * 0.7, cw = Math.ceil(w);
        for (let o = -cw; o <= cw; o++) {
          const a = Math.abs(o) / w; if (a > 1) continue;
          if (a > 0.78 && ((i * 7 + j + (o > 0 ? 3 : 0) + k) % 4 === 0)) continue;
          let ci = a > 0.8 ? 0 : a > 0.55 ? 1 : a > 0.3 ? 2 : 3;
          if (((o + 9 + k) % 3 === 0) && a < 0.8 && ci > 1) ci -= 1;
          if (glowing) ci = Math.min(5, ci + 1);
          put(cx + nx * o, cy + ny * o, fl ? WHITE : RIB[ci]);
        }
      }
    }
    // fine filaments trailing off its end
    const ex = pts[(RN - 1) * 2] - x0w, ey = pts[(RN - 1) * 2 + 1] - y0w, px = pts[(RN - 2) * 2] - x0w, py = pts[(RN - 2) * 2 + 1] - y0w, ux = ex - px, uy = ey - py, ul = Math.hypot(ux, uy) || 1;
    for (let f = -1; f <= 1; f++) for (let s2 = 0; s2 < 20; s2++) put(ex + (ux / ul) * s2 + f * 2 + Math.sin(s2 * 0.5 + k + f) * 1.5, ey + (uy / ul) * s2 + f, fl ? WHITE : RIB[s2 < 10 ? 2 : 1]);
  }
  const PTS = Array.from({ length: NR }, () => new Float32Array(RN * 2));
  E.DRAW.lionsmane = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy, st = e.state, u = e.st || 0;
    const clench = st === "windBloom" ? sm(u / 0.8) : st === "bloom" ? 1 - sm(u / 0.3) : Math.max(0, Math.sin(e.pulse || 0)) * 0.35;
    const glowing = st === "windSweep" || st === "windBloom" || st === "surge";
    if (g) { L0.glow(g, x, y - 10, 90, "255,150,80", 0.32 + clench * 0.2); L0.glow(g, x, y - 16, 40, "255,220,150", 0.35); }
    ctx.fillStyle = "rgba(30,10,20,0.35)"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y + 4), 30, 9, 0, 0, TAU); ctx.fill();
    // the telegraph on the water: the arc of a sweep; the ring of a bloom
    if (st === "windSweep") { const a0 = (e.aim || 0) - (e.sw || 1) * 1.3; for (let k = 0; k < 40; k++) { if ((k + ((t * 20) | 0)) % 3) continue; const a = a0 + (e.sw || 1) * 2.6 * (k / 39); ctx.fillStyle = "#ffd28a"; ctx.fillRect(Math.round(x + Math.cos(a) * RL), Math.round(y + Math.sin(a) * RL * 0.62), 2, 1); } }
    if (st === "windBloom") { const R = RL * 1.1 * sm(u / 0.8); for (let k = 0; k < 64; k++) { if ((k + ((t * 24) | 0)) % 2) continue; const a = (k / 64) * TAU; ctx.fillStyle = "#ffd28a"; ctx.fillRect(Math.round(x + Math.cos(a) * R), Math.round(y - 6 + Math.sin(a) * R * 0.7), 2, 1); } }
    const M = buf(e), D = M.d;
    // under a tight frame budget the last frame's painting is shown again (the governor's beat)
    if (!fl && M.ok && K.perf.reuse(e)) { ctx.drawImage(M.cv, Math.round(x - BX), Math.round(y - BY)); drawAfter(e, ctx, x, y, ox, oy, t, g, st, BHh0(clench)); return; }
    M.ok = 1;
    // clear what was painted last time (its box), and keep a box of what is painted now
    if (M.box) { const [a0, b0, a1, b1] = M.box; for (let yy = b0; yy <= b1; yy++) D.fill(0, yy * BW + a0, yy * BW + a1 + 1); }
    let bx0 = BW, by0 = BH0, bx1 = -1, by1 = -1;
    const put = (px, py, c) => { px = Math.round(px); py = Math.round(py); if (px >= 0 && py >= 0 && px < BW && py < BH0) { D[py * BW + px] = c; if (px < bx0) bx0 = px; if (px > bx1) bx1 = px; if (py < by0) by0 = py; if (py > by1) by1 = py; } };
    const x0w = e.x - BX, y0w = e.y - BY;           // world to buffer
    const front = [], back = [];
    for (let k = 0; k < NR; k++) { ribbon(e, k, t, PTS[k]); (PTS[k][RN * 2 - 1] > e.y - 8 ? front : back).push(k); }
    for (const k of back) drawRibbon(put, PTS[k], x0w, y0w, k, glowing, fl);
    // the oral arms: four frilled curtains under the bell, cream and rose
    for (let a = 0; a < 5; a++) {
      const ax = BX - 16 + a * 8, top = BY - 16;
      for (let s2 = 0; s2 < 26; s2++) { const wv = Math.sin(t * 3 - s2 * 0.3 + a * 1.3) * (1 + s2 * 0.1), w = 4 - s2 * 0.11 + Math.sin(s2 * 1.4 + a) * 0.9, cw = Math.ceil(w); for (let o = -cw; o <= cw; o++) { const edge = Math.abs(o) >= cw - 0.5; if (edge && (s2 + a) % 3 === 0) continue; put(ax + wv + o, top + s2 * 0.75, fl ? WHITE : edge ? ARM[0] : (s2 * 2 + o + a) % 5 === 0 ? ARM[1] : ARM[2]); } }
    }
    // the bell: eight scalloped lobes, crimson at the margin through orange to gold at the crown, radial
    // canals, the folds at its heart, a rim of light
    const BR = 30 * (1 - clench * 0.18), BHh = 22 * (1 + clench * 0.12), cy = BY - 24 - (st === "surge" ? 3 : 0);
    for (let yy = Math.floor(-BHh); yy <= BHh * 0.5; yy++) for (let xx = Math.floor(-BR - 2); xx <= BR + 2; xx++) {
      const a = Math.atan2(yy / 0.6, xx), lobe = 1 + 0.07 * Math.cos(a * 8 + Math.sin(t * 2) * 0.2), q = Math.hypot(xx / (BR * lobe), yy / (BHh * lobe * 0.95));
      if (q > 1.02 || (yy > BHh * 0.36 && q > 0.82)) continue;
      const rim = q > 0.9, nz = Math.sqrt(Math.max(0, 1 - q * q)), lit = (-xx / BR) * 0.35 + (-yy / BHh) * 0.45 + nz * 0.5;
      let col = rim ? [255, 214, 150] : q > 0.72 ? [176, 38, 40] : q > 0.5 ? [214, 78, 46] : q > 0.28 ? [238, 128, 58] : [252, 186, 96];
      if (!rim && Math.abs(Math.sin(a * 8)) < 0.12 && q > 0.25) col = [150, 30, 36];
      if (!rim && q < 0.34 && Math.abs(Math.sin(a * 4 + q * 9)) < 0.3) col = [255, 236, 190];
      if (lit > 0.7 && !rim) col = [255, 238, 200];
      if (lit < 0 && !rim) col = [col[0] * 0.78, col[1] * 0.78, col[2] * 0.78];
      put(BX + xx, cy + yy, fl ? WHITE : pk(col));
    }
    for (const k of front) drawRibbon(put, PTS[k], x0w, y0w, k, glowing, fl);
    // a dark edge round the whole of it, so it reads against the bright water
    bx0 = Math.max(1, bx0 - 1); by0 = Math.max(1, by0 - 1); bx1 = Math.min(BW - 2, bx1 + 1); by1 = Math.min(BH0 - 2, by1 + 1);
    const add = []; for (let py = by0; py <= by1; py++) for (let px = bx0; px <= bx1; px++) { const i = py * BW + px; if (D[i]) continue; if (D[i - 1] || D[i + 1] || D[i - BW] || D[i + BW]) add.push(i); }
    const EDGE = pk([40, 6, 16]); for (const i of add) D[i] = EDGE;
    const old = M.box, ux0 = old ? Math.min(old[0], bx0) : bx0, uy0 = old ? Math.min(old[1], by0) : by0, ux1 = old ? Math.max(old[2], bx1) : bx1, uy1 = old ? Math.max(old[3], by1) : by1;
    M.box = [bx0, by0, bx1, by1];
    if (ux1 >= ux0) M.cx.putImageData(M.img, 0, 0, ux0, uy0, ux1 - ux0 + 1, uy1 - uy0 + 1);
    ctx.drawImage(M.cv, Math.round(x - BX), Math.round(y - BY));
    drawAfter(e, ctx, x, y, ox, oy, t, g, st, BHh);
  };
  const BHh0 = (clench) => 22 * (1 + clench * 0.12);
  // drawn over the buffer each frame: the pulses of light, the glows, the marks of its state
  function drawAfter(e, ctx, x, y, ox, oy, t, g, st, BHh) {
    // the pulses of light running down the ribbons
    for (let k = 0; k < NR; k++) ribbon(e, k, t, PTS[k]);
    for (let k = 0; k < NR; k++) for (let p = 0; p < 2; p++) { const s2 = ((t * 0.55 + p * 0.5 + k * 0.13) % 1), i = Math.min(RN - 2, Math.floor(s2 * (RN - 1))), px = PTS[k][i * 2] - ox, py = PTS[k][i * 2 + 1] - oy; ctx.fillStyle = "#fff6dc"; ctx.fillRect(Math.round(px) - 1, Math.round(py), 3, 1); ctx.fillRect(Math.round(px), Math.round(py) - 1, 1, 3); }
    if (g) for (let k = 0; k < NR; k += 2) L0.glow(g, PTS[k][RN] - ox, PTS[k][RN + 1] - oy, 30, "255,140,70", 0.22);
    const cyw = y - 24 - (st === "surge" ? 3 : 0);
    if (st === "spent") for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; ctx.fillStyle = "#fff4d8"; ctx.fillRect(Math.round(x + Math.cos(a) * 14), Math.round(cyw - BHh - 4 + Math.sin(a) * 3), 2, 2); }
    if (st === "windSweep" || st === "windBloom") telegraph(ctx, x, cyw - BHh - 12, t);
  }
  E.NET.lionsmane = {
    ser: (q, o) => { o.va = r2(q.va); o.pu = r2(q.pulse); o.am = r2(q.aim); o.sw = q.sw; },
    app: (e, o) => { e.va = o.va; e.pulse = o.pu; e.aim = o.am; e.sw = o.sw; if (!e.R) e.R = 26; },
  };
})();
