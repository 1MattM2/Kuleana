// The Obsidian Catacombs (Zone 4, level 3): the islands' oldest dead, laid in the rock under the Glowing Deep.
// The user's own sheet (assets/catacombs_tiles.png, cut by tools/catagen.py) makes it:
//   - floors of black cobble, and here and there the rough grey stone of older floors;
//   - the walls built of obsidian skulls, course on course; stretches of fitted black brick between;
//   - pools of blood, dark, with a wet sheen; candles and braziers of red fire, the only light;
//   - the sheet's pieces: rubble, rock spires, a vase, cracked slabs, arches, pillars (one broken), ruined walls,
//     a doorway into the rock, and cracks, holes and bones set into the floor.
(function () {
  const R3 = window.Ruins3, T = 32, H2 = K.hash2, B = (x, y) => PAL.bayer(x, y);
  const pk = (r, g, b) => (255 << 24) | ((Math.max(0, Math.min(255, b)) | 0) << 16) | ((Math.max(0, Math.min(255, g)) | 0) << 8) | (Math.max(0, Math.min(255, r)) | 0);
  const shade = (v, f) => pk((v & 255) * f, ((v >>> 8) & 255) * f, ((v >>> 16) & 255) * f);
  const mixc = (c, r2, g2, b2, a) => { const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255; return pk(r + (r2 - r) * a, g + (g2 - g) * a, b + (b2 - b) * a); };
  let TX = null;
  function art() {
    if (TX) return TX;
    const A = window.CATA_ART, AL = A.ALPHA; TX = {};
    for (const n in A) { if (n === "ALPHA") continue; const d = A[n], o = new Uint32Array(d.w * d.h); for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { const ch = d.rows[y][x]; if (ch === ".") continue; const q = d.pal[AL.indexOf(ch)]; o[y * d.w + x] = pk(q[0], q[1], q[2]); } TX[n] = { w: d.w, h: d.h, d: o }; }
    return TX;
  }
  R3.cataArt = art;
  const tex = (t, x, y, fx, fy) => { const xx = ((x % t.w) + t.w) % t.w, yy = ((y % t.h) + t.h) % t.h; return t.d[(fy ? t.h - 1 - yy : yy) * t.w + (fx ? t.w - 1 - xx : xx)]; };
  // the blood in the pools: dark at the heart, a wet sheen that slides on it, a rim of clotted dark at the edge
  // the pools: their shores are not the tiles' edges but a ragged line through them (a noisy distance field):
  // pool tiles fray at their rims into the stone, and the stone next to them takes a little of the blood
  const W_ = (at, x, y) => Level.T_.isWet(at(x, y));
  function poolField(x, y, at) {
    const wet = W_(at, x, y); let d = 14;
    for (let r = 2; r <= 14; r += 2) if (W_(at, x + r, y) !== wet || W_(at, x - r, y) !== wet || W_(at, x, y + r) !== wet || W_(at, x, y - r) !== wet || W_(at, x + r * 0.7, y + r * 0.7) !== wet || W_(at, x - r * 0.7, y - r * 0.7) !== wet) { d = r; break; }
    const n = (K.noise(x / 11 + 7, y / 11) - 0.5) * 22 + (K.noise(x / 4, y / 4 + 3) - 0.5) * 5;
    return (wet ? d : -d) + n;
  }
  function bloodAt(f, x, y) {
    // dark and still; a deeper dark at the rim (clotted), a slow sheen of the red fire on it
    let c = f < 3 ? pk(20, 3, 6) : f < 7 ? pk(34, 4, 9) : pk(44, 6, 11);
    const sheen = K.noise(x / 30 + 4, y / 8);
    if (f > 5 && sheen > 0.72) c = pk(74, 12, 18);
    if (f > 8 && sheen > 0.82) c = pk(124, 44, 48);
    if (f > 4 && Math.sin(x * 0.18 + y * 0.55 + K.noise(x / 20, y / 20) * 3) > 0.95) c = pk(60, 9, 15);
    return c;
  }
  function floorAt(R, t, x, y, at) {
    const X = art(), cx = Math.floor(x / T), cy = Math.floor(y / T), h = H2(cx, cy, 51), fx = H2(cx, cy, 52) > 0.5, fy = H2(cx, cy, 53) > 0.5;
    const pf = poolField(x, y, at);
    if (pf > 0) return bloodAt(pf, x, y);
    // the rough old stone in patches (the map's 'g'), the cobbles elsewhere
    let c = t === 18 ? tex(X[h < 0.5 ? "f_rough0" : "f_rough1"], x, y, fx, fy) : tex(X["f_cobble" + ((h * 4) | 0)], x, y, fx, fy);
    if (!c) c = pk(20, 18, 24);
    // blood soaked into the stone round the pools, and a dark ring where it dried
    if (pf > -5) c = mixc(c, 40, 6, 10, pf > -2 ? 0.7 : 0.4);
    else if (pf > -9 && B(x, y) + 0.5 < 0.35) c = mixc(c, 50, 10, 14, 0.4);
    if (at(x, y - 1) === 1 || at(x, y - 3) === 1) c = shade(c, 0.55);
    return c;
  }
  function wallAt(R, x, y, d, F, at) {
    if (d <= F && at(x, y + d) !== 0) {
      if (d <= 1) return pk(8, 6, 10);
      const X = art(), top = F - d, run = Math.floor(x / 64), brick = H2(run, Math.floor(y / 300), 61) > 0.72;
      const W2 = brick ? X.w_brick : X.w_skulls;
      let c = tex(W2, x, Math.round(top * (W2.h / F)), H2(run, 3, 62) > 0.5, false) || pk(16, 14, 20);
      if (d < 8) c = shade(c, 0.6 + d * 0.05);
      const [L1, T1] = R.lightAt ? R.lightAt(x, y + d) : [1, 0]; return light(c, L1, T1, x, y);
    }
    if (at(x, y + 1) !== 1 || at(x, y + 2) !== 1) return pk(46, 40, 50);
    return H2(x >> 2, y >> 2, 3) > 0.97 ? pk(18, 14, 20) : pk(8, 6, 10);
  }
  // the light: deep dark, and where the red fires are, a red warmth
  function light(c, L1, T1, x, y) { const l = Math.min(1.15, 0.42 + L1 * 0.85) + B(x, y) * 0.05; let o = shade(c, l); if (T1 > 0.1) o = mixc(o, 200, 50, 50, Math.min(0.18, (T1 - 0.1) * 0.25)); return o; }
  R3.KIND = R3.KIND || {};
  R3.KIND.catacomb = {
    floor(R, t, x, y, at) { return floorAt(R, t, x, y, at); },
    overlay(R, c, t, x, y, at) { const [L1, T1] = R.lightAt ? R.lightAt(x, y) : [1, 0]; return light(floorAt(R, t, x, y, at), L1, T1, x, y); },
    wall(R, x, y, d, F, at) { return wallAt(R, x, y, d, F, at); },
    void(R, x, y, k) { return k > 30 ? pk(4, 2, 6) : pk(30 * (1 - k / 30), 22 * (1 - k / 30), 30 * (1 - k / 30)); },
    lights(add, def, tm, T2) {
      for (const p of def.props) { if (p.k === "bloodbrazier") add(p.x * T2, p.y * T2 - 12, 240, 1.05, 1); else if (p.k === "candles") add(p.x * T2, p.y * T2 - 4, 110, 0.8, 1); }
      
    },
    ground(ctx, L, ox, oy, LW, LH, t) {
      // the blood's sheen sliding, a drip falling into it now and then
      const tm = L.r3 && L.r3.tm; if (!tm) return;
      const x0 = Math.floor(ox / T), y0 = Math.floor(oy / T), x1 = Math.ceil((ox + LW) / T), y1 = Math.ceil((oy + LH) / T);
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        if (!Level.T_.isWet(tm.at(tx, ty))) continue;
        const ph = (t * 0.25 + H2(tx, ty, 7)) % 1, gx = tx * T + ph * T - ox, gy = ty * T + H2(tx, ty, 8) * T - oy;
        ctx.fillStyle = "rgba(255,140,140,0.35)"; ctx.fillRect(Math.round(gx), Math.round(gy), 3, 1);
        const dp = (t * 0.5 + H2(tx, ty, 9) * 5) % 5; if (dp < 0.4) { const r = dp * 12; for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; ctx.fillStyle = "rgba(200,60,60,0.5)"; ctx.fillRect(Math.round(tx * T + 16 - ox + Math.cos(a) * r), Math.round(ty * T + 16 - oy + Math.sin(a) * r * 0.5), 1, 1); } }
      }
    },
  };

  // ================================================================== props
  const PR = Level.PROPS, cache = new Map(), cached = (k, fn) => { let a = cache.get(k); if (!a) { a = fn(); cache.set(k, a); } return a; };
  // a sheet piece as a canvas, darkened to the light where it stands
  function piece(n, L1) {
    const q = Math.round(Math.min(1, L1) * 5) / 5;
    return cached(n + ":" + q, () => {
      const t = art()[n], [cv, cx] = K.canvas(t.w, t.h), im = cx.createImageData(t.w, t.h), o = new Uint32Array(im.data.buffer), l = 0.4 + q * 0.75;
      for (let i = 0; i < t.d.length; i++) { const v = t.d[i]; if (v) o[i] = mixc(shade(v, l), 200, 40, 40, q * 0.08); }
      cx.putImageData(im, 0, 0); return cv;
    });
  }
  const lightHere = (L, x, y) => (L.r3 && L.r3.lightAt ? L.r3.lightAt(x, y)[0] : 1);
  // which sheet pieces each prop is (one is chosen by where it stands)
  const KINDS = { crubble: ["p4", "p6", "p28", "p33"], cbricks: ["p0", "p2", "p9", "p10"], cspire: ["p7", "p11"], cvase: ["p12"], cslabs: ["p13"], carch: ["p15"], cpillar: ["p18"], cbrokenpillar: ["p17"], cruin: ["p19", "p21"], cdoor: ["p22"] };
  const FLOOR = { ccrack: ["p23", "p31"], chole: ["p25"], cbones: ["p27"] };
  for (const [k, list] of Object.entries(KINDS)) PR[k] = (p, L, o, x, y) => {
    const n = list[(H2(Math.round(x), Math.round(y), 5) * list.length) | 0], img = piece(n, lightHere(L, x, y - 8)), w = img.width;
    o.draw = (ctx, ox, oy) => ctx.drawImage(img, Math.round(x - w / 2 - ox), Math.round(y - img.height + 3 - oy));
    o.solids = k === "carch" || k === "cdoor" ? [[x - w / 2, y - 5, x - w / 2 + 6, y + 1], [x + w / 2 - 6, y - 5, x + w / 2, y + 1]] : [[x - w * 0.4, y - 6, x + w * 0.4, y + 1]];
  };
  for (const [k, list] of Object.entries(FLOOR)) PR[k] = (p, L, o, x, y) => {
    const n = list[(H2(Math.round(x), Math.round(y), 6) * list.length) | 0], img = piece(n, lightHere(L, x, y));
    o.ground = true; o.draw = (ctx, ox, oy) => ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height / 2 - oy));
  };
  // a brazier of red fire: a bowl of black iron on three legs, the fire in it dark red to scarlet, smoke rising
  PR.bloodbrazier = (p, L, o, x, y) => {
    const seed = (x * 3 + y) % 7;
    o.draw = (ctx, ox, oy, t, g) => {
      const X = Math.round(x - ox), Y = Math.round(y - oy);
      ctx.fillStyle = "#0c080c"; ctx.fillRect(X - 7, Y - 4, 2, 5); ctx.fillRect(X + 5, Y - 4, 2, 5); ctx.fillRect(X - 1, Y - 4, 2, 5);
      ctx.fillStyle = "#0c080c"; ctx.fillRect(X - 9, Y - 12, 19, 8); ctx.fillStyle = "#2a2430"; ctx.fillRect(X - 8, Y - 11, 17, 2); ctx.fillStyle = "#3e3644"; ctx.fillRect(X - 8, Y - 11, 7, 1);
      for (let k = 0; k < 9; k++) { const fx = X - 7 + k * 1.8, h = 6 + ((t * 9 + k * 1.7 + seed) % 6) * (1 - Math.abs(k - 4) / 6); ctx.fillStyle = "#5e0410"; ctx.fillRect(Math.round(fx), Math.round(Y - 12 - h), 2, Math.ceil(h)); ctx.fillStyle = "#c0182a"; ctx.fillRect(Math.round(fx), Math.round(Y - 12 - h * 0.7), 1, Math.ceil(h * 0.6)); if (h > 8) { ctx.fillStyle = "#ff7060"; ctx.fillRect(Math.round(fx), Math.round(Y - 12 - h), 1, 1); } }
      if (Math.random() < 0.08) Combat.addPart({ x: x + (Math.random() - 0.5) * 10, y: y - 22, vx: (Math.random() - 0.5) * 8, vy: -20 - Math.random() * 20, g: -5, life: 0.8, col: "#ff6050", size: 1, kind: "ember", glow: true });
      if (g) { const fl = 0.85 + 0.1 * Math.sin(t * 10 + seed) + 0.05 * Math.sin(t * 23); Level.glowAt(g, X, Y - 18, 90 * fl, "220,40,40", 0.45 * fl); }
    };
    o.solids = [[x - 9, y - 5, x + 9, y + 1]];
  };
})();
