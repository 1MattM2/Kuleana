// Section 6, the abyss under Kuleana (R3.KIND.abyss): the ground the village fell into. Old, older than the
// village: flagstones of black stone laid by no one anyone remembers, carved with glyphs that still glow teal
// (they breathe, slowly); bone-ash drifted in corners; moss where water seeps (the green lady's gulch); and
// everywhere the chasms, falling away into a dark with motes of violet light rising out of it.
//   the dark   the labyrinth is lit only by the glyphs, the lamps and what you carry: a ring of sight round
//              each hero (wider near a lamp); the minimap is fogged until a scout or your own feet reveal it
//   the breath once in a while the abyss draws a breath: the motes rush down into the chasms, the glyphs dim,
//              and every lamp gutters (its light shrinks) for a moment
(function () {
  const R3 = window.Ruins3, T = 32, H2 = K.hash2, B = (x, y) => PAL.bayer(x, y), TAU = Math.PI * 2;
  const pk = (r, g, b) => (255 << 24) | ((Math.max(0, Math.min(255, b)) | 0) << 16) | ((Math.max(0, Math.min(255, g)) | 0) << 8) | (Math.max(0, Math.min(255, r)) | 0);
  const shade = (v, f) => pk((v & 255) * f, ((v >>> 8) & 255) * f, ((v >>> 16) & 255) * f);
  const mixc = (c, r2, g2, b2, a) => { const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255; return pk(r + (r2 - r) * a, g + (g2 - g) * a, b + (b2 - b) * a); };
  const ST = [[14, 12, 20], [22, 20, 30], [32, 28, 42], [44, 40, 56], [60, 54, 74], [82, 76, 98]];
  function worley(x, y, s) {
    const gx = Math.floor(x / s), gy = Math.floor(y / s); let f1 = 1e9, f2 = 1e9, id = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = (gx + i + H2(gx + i, gy + j, 61)) * s, cy = (gy + j + H2(gx + i, gy + j, 62)) * s, d = Math.hypot(x - cx, y - cy); if (d < f1) { f2 = f1; f1 = d; id = (gx + i) * 7919 + (gy + j); } else if (d < f2) f2 = d; }
    return [f1, f2, id];
  }
  // a glyph carved in a flagstone: the old marks (zigzags of the shark's teeth, nested triangles, a spiral),
  // one to a 32px stone, cut and glowing teal
  function glyph(x, y) {
    const cx = Math.floor(x / T), cy = Math.floor(y / T), u = (x - cx * T) / T - 0.5, v = (y - cy * T) / T - 0.5, k = (H2(cx, cy, 63) * 4) | 0;
    if (Math.abs(u) > 0.38 || Math.abs(v) > 0.38) return 0;
    if (k === 0) { const z = Math.abs(((u + 0.4) * 5) % 1 - 0.5) * 0.4 - 0.1; return Math.abs(v - z) < 0.035 || Math.abs(v - z - 0.22) < 0.035 ? 1 : 0; }
    if (k === 1) { const m = Math.max(Math.abs(u) * 1.15 + v * 0.6, -v); return (m > 0.12 && m < 0.16) || (m > 0.27 && m < 0.31) ? 1 : 0; }
    if (k === 2) { const r = Math.hypot(u, v), a = Math.atan2(v, u); return Math.abs(((r * 30 - a) % TAU + TAU) % TAU - Math.PI) < 0.45 && r < 0.34 ? 1 : 0; }
    return (Math.abs(u) < 0.03 && Math.abs(v) < 0.32) || (Math.abs(v + 0.1) < 0.03 && Math.abs(u) < 0.22) || (Math.abs(Math.abs(u) - Math.abs(v + 0.2) * 0.8) < 0.03 && v > 0.05) ? 1 : 0;
  }
  function floorAt(R, t, x, y, at) {
    const wx = x + (K.noise(x / 19, y / 19) - 0.5) * 6, wy = y + (K.noise(x / 19 + 4, y / 19) - 0.5) * 6, [f1, f2, id] = worley(wx, wy, 15), seam = f2 - f1;
    let c;
    if (seam < 1.3) c = pk(8, 6, 12);                                                                          // the joints between stones
    else { const lit = (f1 < 3 ? 0 : 1) + H2(id, 7, 9) * 1.4 + B(x, y) * 0.5 + (K.noise(x / 6, y / 6) - 0.5) * 0.8, q = ST[Math.max(1, Math.min(4, Math.round(lit + 0.6)))]; c = pk(q[0], q[1], q[2]); if (seam < 2.4) c = shade(c, 0.75); }
    if (t === 14 && seam >= 1.3 && H2(Math.floor(x / T), Math.floor(y / T), 69) > 0.45 && glyph(x, y)) c = pk(56, 170, 168);                                       // glyph stones
    else if (t === 14 && seam >= 1.3) c = mixc(c, 40, 90, 96, 0.18);
    if (t === 15) { const n = K.noise(x / 5, y / 5) + B(x, y) * 0.3; if (n > 0.7) c = pk(196, 186, 168); else if (n > 0.6) c = pk(120, 112, 104); else c = mixc(c, 70, 64, 60, 0.35); }   // drifted bone and ash
    if (t === 18) { const n = K.fbm(x / 12, y / 12, 3) + B(x, y) * 0.15; c = mixc(c, 40, 74, 44, n > 0.55 ? 0.7 : n > 0.45 ? 0.45 : 0.15); if (n > 0.62 && H2(x >> 1, y >> 1, 3) > 0.7) c = pk(96, 140, 70); }   // moss
    // the lip of a chasm: worn, paler, then the stones crumble away
    if (at(x, y + 3) === 0 || at(x, y + 6) === 0) c = mixc(c, 90, 80, 110, 0.25);
    if (at(x, y - 1) === 1 || at(x, y - 3) === 1) c = shade(c, 0.55);
    return c;
  }
  function wallAt(R, x, y, d, F, at) {
    if (d <= F && at(x, y + d) !== 0) {
      if (d <= 1) return pk(6, 4, 10);
      const top = F - d, strata = Math.sin(top * 0.42 + K.noise(x / 30, 1) * 4) + (K.noise(x / 9, top / 5) - 0.5) * 1.2;
      let q = strata > 0.75 ? ST[3] : strata > 0.1 ? ST[2] : strata > -0.6 ? ST[1] : ST[0];
      let c = pk(q[0], q[1], q[2]);
      if (H2(x >> 3, top >> 3, 64) > 0.93 && (x & 7) > 1 && (x & 7) < 6 && (top & 7) > 1 && (top & 7) < 6) c = pk(52, 150, 150);   // a mark cut in the rock
      if (top < 3) c = pk(96, 88, 116);
      if (d < 8) c = shade(c, 0.6 + d * 0.05);
      const [L1, T1] = R.lightAt ? R.lightAt(x, y + d) : [1, 0]; return light(c, L1, T1, x, y);
    }
    if (at(x, y + 1) !== 1 || at(x, y + 2) !== 1) return pk(40, 36, 52);
    const a = K.noise(x / 7, y / 7) + B(x, y) * 0.3; return a > 0.72 ? pk(30, 26, 38) : a > 0.45 ? pk(20, 18, 28) : pk(12, 10, 18);
  }
  // the light here: very dark, cool, the glyphs' teal where it is near
  function light(c, L1, T1, x, y) { const l = Math.min(1.2, 0.36 + L1 * 0.85) + B(x, y) * 0.04; let o = shade(c, l); if (T1 > 0.05) o = mixc(o, 60, 220, 210, Math.min(0.22, T1 * 0.3)); return o; }
  R3.KIND = R3.KIND || {};
  R3.KIND.abyss = {
    floor(R, t, x, y, at) { return floorAt(R, t, x, y, at); },
    overlay(R, c, t, x, y, at) { const [L1, T1] = R.lightAt ? R.lightAt(x, y) : [1, 0]; const f = floorAt(R, t, x, y, at); if (t === 14 && H2(Math.floor(x / T), Math.floor(y / T), 69) > 0.45 && glyph(x, y)) return f; return light(f, L1, T1, x, y); },
    wall(R, x, y, d, F, at) { return wallAt(R, x, y, d, F, at); },
    // the chasm: the lip's broken edge, then a fall into the dark (motes drawn live)
    void(R, x, y, k) { if (k < 2) return pk(50, 44, 64); if (k < 5) return pk(18, 14, 26); const f = Math.max(0, 1 - k / 60); return pk(10 * f + 3, 6 * f + 2, 22 * f + 6); },
    lights(add, def, tm, T2) {
      for (let ty = 0; ty < tm.th; ty += 2) for (let tx = 0; tx < tm.tw; tx += 2) if (tm.at(tx, ty) === 14) add(tx * T2 + T2, ty * T2 + T2, 60, 0.4, 1);
      for (const p of def.props) { if (p.k === "alamp") add(p.x * T2, p.y * T2 - 12, 130, 0.95, 1); if (p.k === "abrazier") add(p.x * T2, p.y * T2 - 12, 150, 1, 0); if (p.k === "aseal" || p.k === "aidol") add(p.x * T2, p.y * T2 - 20, 160, 0.9, 1); }
    },
    ground(ctx, L, ox, oy, LW, LH, t) { drawLive(ctx, L, ox, oy, LW, LH, t); },
    air(ctx, L, ox, oy, t, LW, LH) { drawAir(ctx, L, ox, oy, t, LW, LH); },
    update(L, dt, t, heroes) {
      if (Enemies.tickWeb) Enemies.tickWeb(dt); if (Enemies.tickBurns) Enemies.tickBurns(t, dt);
      // the breath
      L.breathT = (L.breathT ?? 14) - dt; if (L.breathT < 0) { L.breath = 2.4; L.breathT = 16 + Math.random() * 12; window.Ambience && Ambience.sfx && Ambience.sfx("inhale"); }
      if (L.breath > 0) L.breath -= dt;
      // what you've seen of the labyrinth (the minimap's fog)
      if (L.def.fog) { L.seen = L.seen || new Uint8Array(L.def.map[0].length * L.def.map.length); const W2 = L.def.map[0].length; for (const q of heroes) { if (q.dead) continue; const cx = Math.floor(q.x / T), cy = Math.floor(q.y / T); for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const xx = cx + i, yy = cy + j; if (xx >= 0 && yy >= 0 && xx < W2 && yy < L.def.map.length && i * i + j * j < 30) L.seen[yy * W2 + xx] = 1; } } }
    },
  };
  // ---------------------------------------------------------------- live: glyphs breathing, motes out of the chasms
  function drawLive(ctx, L, ox, oy, LW, LH, t) {
    const tm = L.r3 && L.r3.tm; if (!tm) return;
    const x0 = Math.max(0, Math.floor(ox / T)), y0 = Math.max(0, Math.floor(oy / T)), x1 = Math.min(tm.tw - 1, Math.ceil((ox + LW) / T)), y1 = Math.min(tm.th - 1, Math.ceil((oy + LH) / T)), br = L.breath > 0 ? Math.sin(Math.min(1, L.breath / 2.4) * Math.PI) : 0;
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const v = tm.at(tx, ty);
      if (v === 14 && H2(tx, ty, 69) > 0.45) { const a = (0.05 + 0.06 * Math.sin(t * 0.9 + tx * 0.7 + ty * 0.4)) * (1 - br); ctx.fillStyle = `rgba(110,255,240,${a})`; ctx.fillRect(Math.round(tx * T - ox + 6), Math.round(ty * T - oy + 6), T - 12, T - 12); }
      else if (v === 0 && H2(tx, ty, 65) > 0.55) {
        // motes rising out of the dark (or, in the breath, falling back into it)
        for (let k = 0; k < 2; k++) { const s = H2(tx, ty, 66 + k), u = ((t * (0.12 + s * 0.1) + s) % 1), dir = br > 0.1 ? 1 : -1, px = tx * T + H2(tx, ty, 68 + k) * T + Math.sin(t + s * 9) * 3, py = ty * T + T / 2 + dir * (u - 0.5) * T * 1.4; ctx.fillStyle = `rgba(170,130,255,${0.7 * Math.sin(u * Math.PI)})`; ctx.fillRect(Math.round(px - ox), Math.round(py - oy), 1, 1); }
      }
    }
  }
  // ---------------------------------------------------------------- the dark: a ring of sight round each hero and lamp
  let dark = null;
  function drawAir(ctx, L, ox, oy, t, LW, LH) {
    if (!L.def.dark) return;
    if (!dark || dark.width !== Math.ceil(LW) || dark.height !== Math.ceil(LH)) dark = K.canvas(Math.ceil(LW), Math.ceil(LH));
    const [cv, c] = dark, br = L.breath > 0 ? Math.sin(Math.min(1, L.breath / 2.4) * Math.PI) : 0;
    c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, cv.width, cv.height); const inCine = window.Cine && Cine.active; c.fillStyle = inCine ? "rgba(4,2,10,0.72)" : "rgba(4,2,10,0.93)"; c.fillRect(0, 0, cv.width, cv.height);
    c.globalCompositeOperation = "destination-out";
    const hole = (x, y, r) => { const gr = c.createRadialGradient(x, y, r * 0.25, x, y, r); gr.addColorStop(0, "rgba(0,0,0,1)"); gr.addColorStop(0.6, "rgba(0,0,0,0.75)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); };
    const hs = (Enemies.alive && Enemies.alive.length ? Enemies.alive : [window.__G && __G.player]).filter(Boolean);
    for (const q of hs) if (!q.dead) hole(q.x - ox, q.y - oy - 10, (150 + Math.sin(t * 3) * 3) * (1 - br * 0.35));
    for (const p of L.def.props) if (p.k === "alamp" || p.k === "abrazier" || p.k === "aseal") { const x = p.x * T - ox, y = p.y * T - oy; if (x > -150 && y > -150 && x < LW + 150 && y < LH + 150) hole(x, y - 10, (p.k === "alamp" ? 110 : 140) * (1 - br * 0.5)); }
    if (L.lit) for (const p of L.lit) hole(p.x - ox, p.y - oy, p.r);
    if (inCine) for (const a of Cine.actors.values()) hole(a.x - ox, a.y - oy - 20, 110);
    for (const e of L.enemies) if (!e.dead && e.glowSight) hole(e.x - ox, e.y - oy - 10, e.glowSight);
    c.globalCompositeOperation = "source-over";
    ctx.drawImage(cv, 0, 0);
    if (window.AbyssStory) AbyssStory.drawMinimap(ctx, L, LW, t);
  }

  // ---------------------------------------------------------------- props
  const PR = Level.PROPS, glowAt = (g, x, y, r, c, a) => g && Level.glowAt(g, x, y, r, c, a);
  // a lamp of the old ones: a stone post, a bowl of teal fire that breathes
  PR.alamp = (p, L, o, x, y) => { o.draw = (ctx, ox, oy, t, g) => { const X = Math.round(x - ox), Y = Math.round(y - oy), br = L.breath > 0 ? 0.4 : 1; ctx.fillStyle = "#1a1626"; ctx.fillRect(X - 3, Y - 18, 6, 18); ctx.fillStyle = "#3a344a"; ctx.fillRect(X - 3, Y - 18, 2, 18); ctx.fillStyle = "#4a445c"; ctx.fillRect(X - 6, Y - 22, 12, 4); for (let k = 0; k < 10 * br; k++) { const w = 6 - k * 0.5; ctx.fillStyle = k < 3 ? "#e8fffa" : k < 6 ? "#6ef0e4" : "#2a9a9a"; ctx.fillRect(Math.round(X - w / 2 + Math.sin(t * 4 + k) * 0.6), Y - 23 - k, Math.max(1, Math.round(w)), 1); } glowAt(g, X, Y - 26, 60, "110,240,230", 0.55 * br); }; o.solids = [[x - 5, y - 6, x + 5, y + 1]]; };
  // a broken pillar of the old hall
  PR.apillar = (p, L, o, x, y) => { const h = 30 + (H2(x | 0, y | 0, 3) * 26 | 0); o.draw = (ctx, ox, oy) => { const X = Math.round(x - ox), Y = Math.round(y - oy); for (let yy = 0; yy < h; yy++) { const w = 16 - (yy > h - 6 ? (yy - h + 6) : 0); for (let xx = 0; xx < w; xx++) { const lx = xx / w; ctx.fillStyle = (yy + 3) % 11 === 0 ? "#14101e" : lx < 0.25 ? "#54506a" : lx < 0.7 ? "#34304a" : "#1e1a2a"; ctx.fillRect(X - 8 + xx, Y - yy, 1, 1); } } ctx.fillStyle = "#6a6484"; ctx.fillRect(X - 8, Y - h, 13, 2); }; o.solids = [[x - 9, y - 8, x + 9, y + 1]]; };
  // bones: the abyss has been eating for a long time
  PR.abones = (p, L, o, x, y) => { o.ground = true; o.draw = (ctx, ox, oy) => { const X = Math.round(x - ox), Y = Math.round(y - oy); ctx.fillStyle = "#c8beac"; ctx.fillRect(X - 7, Y - 3, 10, 2); ctx.fillRect(X - 8, Y - 4, 2, 4); ctx.fillRect(X + 2, Y - 4, 2, 4); ctx.fillRect(X + 2, Y - 8, 6, 5); ctx.fillStyle = "#1a1418"; ctx.fillRect(X + 3, Y - 7, 1, 1); ctx.fillRect(X + 6, Y - 7, 1, 1); ctx.fillStyle = "#a89e8c"; ctx.fillRect(X - 4, Y, 9, 1); }; };
  // a brazier of ordinary fire (the village's people lit it: warm, orange)
  PR.abrazier = (p, L, o, x, y) => { o.draw = (ctx, ox, oy, t, g) => { const X = Math.round(x - ox), Y = Math.round(y - oy); ctx.fillStyle = "#2a2020"; ctx.fillRect(X - 7, Y - 10, 14, 10); ctx.fillStyle = "#5a4436"; ctx.fillRect(X - 8, Y - 12, 16, 3); for (let k = 0; k < 12; k++) { const w = 10 - k * 0.8; ctx.fillStyle = k < 3 ? "#fff0b0" : k < 7 ? "#ffa040" : "#c83a14"; ctx.fillRect(Math.round(X - w / 2 + Math.sin(t * 7 + k) * 1.2), Y - 13 - k, Math.max(1, Math.round(w)), 1); } glowAt(g, X, Y - 16, 80, "255,160,70", 0.6); }; o.solids = [[x - 7, y - 6, x + 7, y + 1]]; };
  // a seal: a disc of carved stone in a frame, bound in teal light (only the plasma hammer breaks it)
  PR.aseal = (p, L, o, x, y) => { o.draw = (ctx, ox, oy, t, g) => { if (p.broken) return; const X = Math.round(x - ox), Y = Math.round(y - oy); for (let yy = 0; yy < 56; yy += 1) for (let xx = -28; xx <= 28; xx++) { const r = Math.hypot(xx, yy - 28); if (r > 28) continue; const ring = Math.abs(r - 20) < 1.4 || Math.abs(r - 10) < 1.2; ctx.fillStyle = ring ? (Math.sin(t * 2 + r) > 0 ? "#8af8ee" : "#4ad8d0") : r > 26 ? "#4a4460" : (xx + yy) % 9 === 0 ? "#2a2638" : "#363048"; ctx.fillRect(X + xx, Y - 56 + yy, 1, 1); } glowAt(g, X, Y - 28, 90, "110,240,230", 0.45); }; const box = [x - 30, y - 10, x + 30, y + 4]; box.seal = 1; o.solids = [box]; };
  // a carved post of the old ones, a face of no god anyone names
  PR.aidol = (p, L, o, x, y) => { o.draw = (ctx, ox, oy, t, g) => { const X = Math.round(x - ox), Y = Math.round(y - oy); for (let yy = 0; yy < 44; yy++) { const w = 14 - Math.abs(Math.sin(yy * 0.2)) * 2; ctx.fillStyle = yy % 14 < 2 ? "#14101e" : "#2a2638"; ctx.fillRect(Math.round(X - w / 2), Y - yy, Math.round(w), 1); } ctx.fillStyle = Math.sin(t * 1.5) > 0 ? "#8af8ee" : "#4ad8d0"; ctx.fillRect(X - 4, Y - 34, 2, 2); ctx.fillRect(X + 2, Y - 34, 2, 2); ctx.fillRect(X - 3, Y - 26, 6, 1); glowAt(g, X, Y - 32, 30, "110,240,230", 0.4); }; o.solids = [[x - 8, y - 6, x + 8, y + 1]]; };
  R3.abyssGlyph = glyph;
  // the labyrinth is laid out differently each time you go down (its chambers stay put): one of three mazes,
  // the same for everyone in a co-op game (chosen by the clock, in ten-minute turns)
  const load0 = Level.load;
  Level.load = function (name) {
    const def = Level.DEFS[name];
    if (def && def.layouts) { const k = Math.floor(Date.now() / 600000) % def.layouts.length, key = name + "#" + k; if (def.map !== def.layouts[k]) { def.map = def.layouts[k]; Level.baked[name] = Level.baked[key]; } const L = load0(name); Level.baked[key] = Level.baked[name]; L.layout = k; return L; }
    return load0(name);
  };
})();
