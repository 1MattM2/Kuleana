// The world map in Kahu Lā's keeping (it replaces the old globe): Kuleana, the people's island, small and
// alone in the south-west; across the water the great island, every land the Sun Gate opens on.
//   Section 1, the Volcanic Highlands: the jungle of the west coast and the high grassland above it
//   Section 2, the Archipelago: the south coast's beaches and sea cliffs, coral atolls in the shallows offshore
//   Section 3, the Ancient Ruins: somewhere in the jungle of the interior (it looks like more jungle)
//   Section 4, the Glowing Deep: the rocky mountains of the north-east, caves under them
//   Section 5, the volcano: the great cone in the north, black slopes, lava running down, pools of fire
// Painted once from a heightmap (hillshade from the north-west, beaches, cliffs, canopy, lava), with the sea
// glinting, the lava breathing and the volcano smoking live. Every land is under cloud until it is revealed,
// all of it alike: nothing on the map gives away where a hidden land lies.
(function () {
  const WM = (window.WorldMap = { open: false });
  const MW = 400, MH = 232, TAU = Math.PI * 2;
  const H2 = K.hash2, N = (x, y) => K.noise(x, y), FB = (x, y, o) => K.fbm(x, y, o || 3);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  // the lands: where each lies on the map, and its levels' pins
  WM.REGIONS = [
    { zone: 0, name: "VOLCANIC HIGHLANDS", cx: 162, cy: 118, r: 50, pins: { highlands: [146, 146], canopy: [166, 118], crown: [186, 96] } },
    { zone: 1, name: "THE ARCHIPELAGO", cx: 304, cy: 200, r: 54, pins: { isles: [266, 204], reef: [340, 214], vents: [352, 178] } },
    { zone: 2, name: "THE ANCIENT RUINS", cx: 218, cy: 156, r: 32, pins: { pass: [204, 168], heiau: [220, 148], heart: [236, 162] } },
    { zone: 3, name: "THE GLOWING DEEP", cx: 324, cy: 92, r: 48, pins: { grotto: [302, 106], basin: [332, 84], catacombs: [350, 110] } },
    { zone: 4, name: "THE VOLCANO", cx: 240, cy: 70, r: 44, pins: { crust: [212, 92], tubes: [262, 96], ascent: [240, 58] } },
  ];
  WM.SECRET_PINS = { starfall: [132, 136, 0], starsea: [298, 226, 1], tikihall: [212, 136, 2] };
  WM.HOME = [56, 192];
  // ---------------------------------------------------------------- the land
  const land = new Float32Array(MW * MH), elev = new Float32Array(MW * MH), kind = new Uint8Array(MW * MH);
  // kinds: 0 sea, 1 beach, 2 grass, 3 jungle, 4 highland, 5 rock/mountain, 6 basalt (volcano), 7 lava, 8 cliff, 9 reef
  let base = null;
  function islandField(x, y) {
    // the great island: a big body, a south-west lobe, the north-east mountains, a bay on the south coast
    const e1 = 1 - Math.hypot((x - 250) / 134, (y - 118) / 92), e2 = 1 - Math.hypot((x - 168) / 64, (y - 148) / 56), e3 = 1 - Math.hypot((x - 336) / 56, (y - 92) / 60);
    const bay = 1 - Math.hypot((x - 300) / 36, (y - 214) / 20);
    let v = Math.max(e1, e2, e3) - Math.max(0, bay) * 1.4;
    v += (FB(x / 28, y / 28, 4) - 0.5) * 0.36 + (N(x / 8, y / 8) - 0.5) * 0.08;
    // Kuleana
    const h = 1 - Math.hypot((x - 56) / 30, (y - 192) / 19) + (FB(x / 12 + 9, y / 12, 3) - 0.5) * 0.3;
    return Math.max(v, h);
  }
  function build() {
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const i = y * MW + x, f = islandField(x, y); land[i] = f;
      if (f <= 0) { // the atolls: rings of coral in the shallows
        let reef = 0; for (const [ax, ay, r] of [[350, 216, 11], [378, 190, 8], [326, 230, 6], [100, 210, 5]]) { const d = Math.abs(Math.hypot(x - ax, (y - ay) * 1.2) - r); if (d < 1.8 + N(x / 3, y / 3)) reef = 1; }
        kind[i] = reef ? 9 : 0; elev[i] = f; continue;
      }
      // height: rises inland; the volcano's cone; the north-east ridges; the highland plateau
      let h = Math.min(1, f * 1.6) * 0.35;
      const dv = Math.hypot(x - 240, (y - 66) * 1.15); h += Math.pow(Math.max(0, 1 - dv / 74), 1.6) * 0.95;
      const ridge = 1 - Math.abs(N(x / 18 + 3, y / 18) * 2 - 1); h += Math.max(0, 1 - Math.hypot(x - 330, y - 88) / 66) * ridge * 0.55;
      const pl = Math.max(0, 1 - Math.hypot(x - 168, y - 104) / 44); h += sm(pl * 2.2) * 0.25;
      elev[i] = h;
      const home = Math.hypot((x - 56) / 30, (y - 192) / 19) < 1.3;
      let k;
      if (f < 0.06) k = 1;
      else if (dv < 7) k = 7;                                                          // the crater's lake of fire
      else if (dv < 46 && !home) k = 6;
      else if (Math.hypot(x - 330, y - 88) < 58 && h > 0.42 && !home) k = 5;
      else if (pl > 0.18 && !home) k = 4;
      else if (!home && (Math.hypot(x - 218, y - 156) < 52 || Math.hypot(x - 150, y - 150) < 40)) k = 3;
      else k = 2;
      // cliffs where high ground meets the sea (the south-east coast, the north)
      if (f < 0.12 && h > 0.3) k = 8;
      // lava running down from the crater in channels, and pools of it on the lower slopes
      if (!home && dv < 60 && dv > 6) { const ang = Math.atan2(y - 66, x - 240), ch = Math.abs(Math.sin(ang * 3 + N(x / 14, y / 14) * 2.5)); if (ch < 0.07 + (1 - dv / 60) * 0.05 && y > 60) k = 7; }
      for (const [lx, ly, lr] of [[214, 88, 4], [262, 92, 3.5], [228, 96, 2.5]]) if (Math.hypot(x - lx, y - ly) < lr + N(x / 2, y / 2) * 1.5) k = 7;
      kind[i] = k;
    }
    // paint
    const [cv, cx] = K.canvas(MW, MH), img = cx.createImageData(MW, MH), d = img.data;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const i = y * MW + x, k = kind[i], e = elev[i], b = PAL.bayer(x, y);
      const sx = (elev[Math.min(MW * MH - 1, i + 1)] - elev[Math.max(0, i - 1)]), sy = (elev[Math.min(MW * MH - 1, i + MW)] - elev[Math.max(0, i - MW)]);
      const shade = clamp(0.5 - (sx + sy) * 6 + b * 0.08, 0, 1);              // lit from the north-west
      let c;
      if (k === 0) { const deep = clamp(-land[i] * 2.2, 0, 1); c = deep < 0.12 + b * 0.04 ? [70, 170, 184] : deep < 0.3 ? [34, 116, 160] : deep < 0.6 ? [22, 80, 132] : [14, 56, 104]; }
      else if (k === 9) c = (x + y) % 3 ? [232, 150, 160] : [250, 210, 200];
      else if (k === 1) c = shade > 0.55 ? [246, 226, 168] : [222, 196, 138];
      else if (k === 2) { const g = shade + (N(x / 4, y / 4) - 0.5) * 0.4; c = g > 0.62 ? [140, 196, 84] : g > 0.42 ? [96, 164, 64] : [62, 122, 50]; }
      else if (k === 3) { const tree = N(x / 2.2, y / 2.2), lit = tree + (shade - 0.5) * 0.6; c = lit > 0.62 ? [76, 150, 64] : lit > 0.42 ? [38, 104, 46] : [20, 66, 34]; }
      else if (k === 4) { const pt = N(x / 5, y / 5) * 0.5 + N(x / 13 + 4, y / 13) * 0.5 + (shade - 0.5) * 0.8 + b * 0.1; c = pt > 0.66 ? [204, 200, 120] : pt > 0.52 ? [168, 172, 92] : pt > 0.4 ? [130, 146, 76] : [96, 116, 60]; const rim = Math.hypot(x - 168, y - 104); if (rim > 40 && rim < 44 && (x + y) % 2) c = [86, 80, 70]; }
      else if (k === 5) c = shade > 0.62 ? [150, 146, 156] : shade > 0.45 ? [104, 100, 112] : shade > 0.3 ? [70, 66, 78] : [44, 42, 52];
      else if (k === 6) c = shade > 0.62 ? [92, 82, 84] : shade > 0.45 ? [58, 50, 54] : [32, 26, 30];
      else if (k === 7) c = [236, 96, 30];
      else if (k === 8) c = shade > 0.5 ? [122, 104, 92] : [70, 58, 54];
      // the shore line: a light edge of surf where land meets sea
      if (k === 0 && (kind[i - 1] && kind[i - 1] !== 9 || kind[i + 1] && kind[i + 1] !== 9 || kind[i - MW] && kind[i - MW] !== 9 || kind[i + MW] && kind[i + MW] !== 9)) c = [220, 244, 240];
      d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    // details: palms on Kuleana's shore, the village, little peaks on the mountains, a river from the highlands
    const px = (x, y, col) => { cx.fillStyle = col; cx.fillRect(x, y, 1, 1); };
    for (let k = 0; k < 40; k++) { const x = (140 + H2(k, 1, 5) * 90) | 0, y = (96 + H2(k, 2, 5) * 30) | 0; if (kind[y * MW + x] === 4) { px(x, y, "#e8e4a0"); } }
    let rx = 176, ry = 112; for (let s = 0; s < 70; s++) { rx += (N(s / 9, 3) - 0.5) * 1.6 + 0.1; ry += 0.8; const i = (ry | 0) * MW + (rx | 0); if (!kind[i]) break; px(rx | 0, ry | 0, "#5aa8d8"); }
    for (let k = 0; k < 7; k++) { const x = 56 - 14 + k * 4, y = 192 + (k % 2) * 3; px(x, y, "#e8d8b0"); px(x, y - 1, "#7a4a20"); }
    base = cv;
  }
  // ---------------------------------------------------------------- the cloud (fog over what isn't known)
  let cloud = null, maskCv = null, maskKey = "";
  function makeCloud() {
    const w = MW * 2, h = MH * 2, [cv, cx] = K.canvas(w, h), img = cx.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = FB(x / 46, y / 30, 4) * 0.75 + N(x / 9, y / 7) * 0.25, b = PAL.bayer(x, y) * 0.08, i = (y * w + x) * 4;
      const c = v + b > 0.6 ? [248, 246, 240] : v + b > 0.5 ? [220, 222, 228] : v + b > 0.4 ? [188, 192, 206] : [158, 164, 184];
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    cx.putImageData(img, 0, 0); return cv;
  }
  // which lands are revealed (and how far their cloud has parted: 0..1, eased when first seen)
  const revealT = {};
  function revealed() {
    const out = [];
    WM.REGIONS.forEach((R) => { const z = Level.ZONES[R.zone]; if (z && z.levels.some((n) => Level.unlocked.has(n))) out.push(R); });
    return out;
  }
  function mask(t) {
    const R = revealed(), key = R.map((r) => r.zone + ":" + Math.round((revealT[r.zone] ?? 1) * 20)).join(",");
    if (maskCv && key === maskKey) return maskCv;
    maskKey = key;
    if (!maskCv) maskCv = K.canvas(MW, MH)[0];
    const c = maskCv.getContext("2d"), img = c.createImageData(MW, MH), d = img.data;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      let a = 1;
      const hd = Math.hypot((x - WM.HOME[0]) / 42, (y - WM.HOME[1]) / 30); a = Math.min(a, sm((hd - 0.7) * 2));
      for (const r of R) { const k = revealT[r.zone] ?? 1, dd = Math.hypot(x - r.cx, y - r.cy) / (r.r * k + 0.01) + (N(x / 10, y / 10) - 0.5) * 0.35; a = Math.min(a, sm((dd - 0.75) * 2.5)); }
      const i = (y * MW + x) * 4; d[i + 3] = Math.round(a * 235);
    }
    c.putImageData(img, 0, 0); return maskCv;
  }
  // ---------------------------------------------------------------- pins and choosing
  WM.pins = function () {
    const out = [];
    for (const R of WM.REGIONS) { const z = Level.ZONES[R.zone]; if (!z) continue; for (const n of z.levels) { const p = R.pins[n] || (WM.SECRET_PINS[n] && WM.SECRET_PINS[n]); if (!p || !Level.unlocked.has(n)) continue; out.push({ name: n, x: p[0], y: p[1], zone: R.zone, secret: !!WM.SECRET_PINS[n] }); } }
    return out;
  };
  let sel = 0, t0 = 0, mapCv = null, mapCx = null, hits = [];
  WM.show = function (t) {
    if (!base) build(); if (!cloud) cloud = makeCloud();
    WM.open = true; t0 = t;
    const P = WM.pins(), seen = Gear.ext().seen;
    // a land seen for the first time: its cloud parts
    for (const R of revealed()) if (!seen["map" + R.zone]) { revealT[R.zone] = 0; seen["map" + R.zone] = 1; }
    // choose the newest land
    let best = 0; P.forEach((p, i) => { if (!Level.cleared.has(p.name)) best = i; }); sel = Math.max(0, Math.min(P.length - 1, best));
    window.Ambience && Ambience.sfx && Ambience.sfx("portal");
  };
  WM.close = () => { WM.open = false; };
  WM.selected = () => WM.pins()[sel];
  WM.key = function (code) {
    const P = WM.pins(); if (!P.length) { if (code === "Escape") WM.close(); return null; }
    const cur = P[sel];
    const move = (dx, dy) => { let bi = sel, bd = 1e9; P.forEach((p, i) => { if (i === sel) return; const vx = p.x - cur.x, vy = p.y - cur.y, along = vx * dx + vy * dy; if (along <= 2) return; const d = along + Math.abs(vx * dy - vy * dx) * 2; if (d < bd) { bd = d; bi = i; } }); sel = bi; };
    if (code === "Escape" || code === "KeyQ") { WM.close(); return null; }
    if (code === "ArrowLeft" || code === "KeyA") move(-1, 0); else if (code === "ArrowRight" || code === "KeyD") move(1, 0);
    else if (code === "ArrowUp" || code === "KeyW") move(0, -1); else if (code === "ArrowDown" || code === "KeyS") move(0, 1);
    else if (code === "Tab") sel = (sel + 1) % P.length;
    else if (code === "KeyE" || code === "Enter" || code === "KeyJ" || code === "Space") return { travel: P[sel].name };
    return null;
  };
  WM.tap = function (gx, gy) {
    for (const h of hits) if (gx > h.x - 6 && gx < h.x + 6 && gy > h.y - 8 && gy < h.y + 4) { if (h.close) { WM.close(); return null; } if (h.i === sel) return { travel: WM.pins()[sel].name }; sel = h.i; return null; }
    return null;
  };
  // ---------------------------------------------------------------- drawing
  WM.draw = function (s, VW, VH, u, t) {
    if (!base) build(); if (!cloud) cloud = makeCloud();
    for (const k in revealT) { revealT[k] = Math.min(1, revealT[k] + 0.012); }
    const fw = MW + 12, fh = MH + 40, x0 = Math.round((VW - fw) / 2), y0 = Math.max(2, Math.round((VH - fh) / 2)), mx = x0 + 6, my = y0 + 6;
    if (!mapCv) [mapCv, mapCx] = K.canvas(MW, MH);
    const c = mapCx; c.clearRect(0, 0, MW, MH); c.drawImage(base, 0, 0);
    // the live sea: glints that come and go; the lava breathing; smoke from the crater
    for (let k = 0; k < 90; k++) { const x = (H2(k, 1, 3) * MW) | 0, y = (H2(k, 2, 3) * MH) | 0; if (kind[y * MW + x] !== 0) continue; if (Math.sin(t * 1.6 + k * 1.7) > 0.88) { c.fillStyle = "#e8f8ff"; c.fillRect(x, y, 2, 1); } }
    const lv = 0.5 + 0.5 * Math.sin(t * 1.8);
    c.globalAlpha = 0.35 + lv * 0.35; c.fillStyle = "#ffd060"; c.beginPath(); c.arc(240, 66, 5, 0, TAU); c.fill(); c.globalAlpha = 1;
    for (let k = 0; k < 10; k++) { const ph = (t * 0.06 + k / 10) % 1; c.fillStyle = `rgba(90,84,90,${0.5 * (1 - ph)})`; c.beginPath(); c.arc(240 + Math.sin(ph * 5 + k) * 4 + ph * 26, 60 - ph * 60, 2 + ph * 8, 0, TAU); c.fill(); }
    // the cloud over what isn't known, drifting
    const M = mask(t), [fogC, fogX] = fogLayer();
    fogX.globalCompositeOperation = "source-over"; fogX.clearRect(0, 0, MW, MH);
    const dx = (t * 2.2) % MW, dy = Math.sin(t * 0.05) * 8 - 10;
    fogX.drawImage(cloud, -dx, dy); fogX.drawImage(cloud, MW * 2 - dx, dy);
    fogX.globalCompositeOperation = "destination-in"; fogX.drawImage(M, 0, 0); fogX.globalCompositeOperation = "source-over";
    c.drawImage(fogC, 0, 0);
    // the canoe road from Kuleana to the chosen land
    const P = WM.pins(), cur = P[sel];
    if (cur) { const n = Math.hypot(cur.x - WM.HOME[0], cur.y - WM.HOME[1]) / 4; for (let k = 0; k < n; k++) { const f = k / n, bend = Math.sin(f * Math.PI) * 18, x = WM.HOME[0] + (cur.x - WM.HOME[0]) * f, y = WM.HOME[1] + (cur.y - WM.HOME[1]) * f + bend; if ((k + Math.floor(t * 6)) % 3 === 0) continue; c.fillStyle = "#3a2214"; c.fillRect(Math.round(x), Math.round(y), 1, 1); } }
    // the village on Kuleana, smoking (or not)
    c.fillStyle = "#2a1a10"; c.fillRect(WM.HOME[0] - 3, WM.HOME[1] - 3, 7, 4); c.fillStyle = "#e8c070"; c.fillRect(WM.HOME[0] - 2, WM.HOME[1] - 4, 5, 1);
    // pins: a carved stake with a flag; gold when cleared, a star for the anomalies; the chosen one bobs
    hits = [];
    P.forEach((p, i) => {
      const on = i === sel, bob = on ? Math.round(Math.sin(t * 6) * 1.5) : 0, x = p.x, y = p.y + bob, done = Level.cleared.has(p.name);
      c.fillStyle = "#1a0e08"; c.fillRect(x - 1, y - 7, 3, 8); c.fillStyle = "#8a5a30"; c.fillRect(x, y - 7, 1, 8);
      if (p.secret) { c.fillStyle = "#1a0e24"; c.fillRect(x - 3, y - 11, 7, 5); c.fillStyle = on && Math.sin(t * 8) > 0 ? "#ffffff" : "#c8b8ff"; c.fillRect(x - 2, y - 9, 5, 1); c.fillRect(x, y - 11, 1, 5); }
      else { c.fillStyle = "#1a0e08"; c.fillRect(x + 1, y - 8, 7, 5); c.fillStyle = done ? "#f2c040" : on ? "#ffffff" : "#e8503c"; c.fillRect(x + 2, y - 7, 5, 3); }
      if (on) { c.strokeStyle = `rgba(255,240,180,${0.5 + 0.4 * Math.sin(t * 5)})`; c.beginPath(); c.ellipse(x, y + 1, 7, 3, 0, 0, TAU); c.stroke(); }
      hits.push({ x: mx + x, y: my + y - 3, i });
    });
    // the frame: koa, a band of kapa triangles, the map inside
    s.fillStyle = "rgba(4,3,8,0.7)"; s.fillRect(0, 0, VW * u, VH * u);
    s.fillStyle = "#1a0e08"; s.fillRect((x0 - 2) * u, (y0 - 2) * u, (fw + 4) * u, (fh + 4) * u);
    s.fillStyle = "#6a4024"; s.fillRect(x0 * u, y0 * u, fw * u, fh * u);
    for (let k = 0; k < fw; k += 6) { s.fillStyle = "#e8d2a0"; s.fillRect((x0 + k) * u, (y0 + 1) * u, 3 * u, u); s.fillRect((x0 + k + 1) * u, (y0 + 2) * u, u, u); s.fillRect((x0 + k) * u, (y0 + fh - 2) * u, 3 * u, u); s.fillRect((x0 + k + 1) * u, (y0 + fh - 3) * u, u, u); }
    s.imageSmoothingEnabled = false; s.drawImage(mapCv, mx * u, my * u, MW * u, MH * u);
    // region names over the lands you know, a compass rose
    s.textAlign = "center"; s.textBaseline = "middle"; s.font = `${6 * u}px 'Marcellus SC', 'Pixelify Sans', serif`;
    for (const R of revealed()) { const a = Math.min(1, (revealT[R.zone] ?? 1) * 1.5); s.globalAlpha = a; s.fillStyle = "#120a06"; s.fillText(R.name, (mx + R.cx + 1) * u, (my + R.cy - R.r * 0.55 + 1) * u); s.fillStyle = "#fff2c8"; s.fillText(R.name, (mx + R.cx) * u, (my + R.cy - R.r * 0.55) * u); s.globalAlpha = 1; }
    s.fillStyle = "#120a06"; s.fillText("KULEANA", (mx + WM.HOME[0] + 1) * u, (my + WM.HOME[1] + 16) * u); s.fillStyle = "#fff2c8"; s.fillText("KULEANA", (mx + WM.HOME[0]) * u, (my + WM.HOME[1] + 15) * u);
    compass(s, mx + 22, my + 24, u, t);
    // the chosen land: its name, what it is, whether you've cleared it
    const by = my + MH + 4;
    s.textAlign = "left"; s.textBaseline = "top";
    if (cur) {
      const D = Level.DEFS[cur.name] || {}, done = Level.cleared.has(cur.name), best = Gear.state().secret && Gear.state().secret[cur.name];
      s.font = `${9 * u}px 'Marcellus SC', 'Pixelify Sans', serif`; s.fillStyle = "#ffe08a"; s.fillText(D.title || cur.name, (mx + 2) * u, by * u);
      s.font = `${6 * u}px 'Pixelify Sans', monospace`; s.fillStyle = "#e8d2a0"; s.fillText((D.sub || "") + (cur.secret ? "  ·  an anomaly" : ""), (mx + 2) * u, (by + 12) * u);
      s.textAlign = "right"; s.fillStyle = done ? "#9ae07a" : "#ffb08a"; s.fillText(done ? (best ? "cleared · best " + Math.floor(best / 60) + ":" + String(Math.floor(best % 60)).padStart(2, "0") : "cleared") : "not yet cleared", (mx + MW - 2) * u, by * u);
      s.fillStyle = "#c8b494"; s.fillText(window.TouchPad && TouchPad.enabled ? "Tap a pin; tap again to go" : "Arrows choose   E go   Esc close", (mx + MW - 2) * u, (by + 12) * u);
    }
    s.textAlign = "left";
    // close box
    s.fillStyle = "#c08a3e"; s.fillRect((x0 + fw - 13) * u, (y0 + 3) * u, 10 * u, 10 * u); s.fillStyle = "#1a1220"; s.font = `${8 * u}px 'Pixelify Sans', monospace`; s.textAlign = "center"; s.fillText("x", (x0 + fw - 8) * u, (y0 + 4) * u); s.textAlign = "left";
    hits.push({ x: x0 + fw - 8, y: y0 + 10, close: 1 });
  };
  let fogC = null, fogX = null;
  function fogLayer() { if (!fogC) [fogC, fogX] = K.canvas(MW, MH); return [fogC, fogX]; }
  function compass(s, x, y, u, t) {
    s.fillStyle = "rgba(20,12,8,0.6)"; s.beginPath(); s.arc(x * u, y * u, 11 * u, 0, TAU); s.fill();
    s.fillStyle = "#e8d2a0"; s.beginPath(); s.moveTo(x * u, (y - 10) * u); s.lineTo((x + 3) * u, y * u); s.lineTo(x * u, (y + 10) * u); s.lineTo((x - 3) * u, y * u); s.fill();
    s.fillStyle = "#c8503a"; s.beginPath(); s.moveTo(x * u, (y - 10) * u); s.lineTo((x + 3) * u, y * u); s.lineTo((x - 3) * u, y * u); s.fill();
    s.font = `${5 * u}px 'Pixelify Sans', monospace`; s.textAlign = "center"; s.fillStyle = "#fff2c8"; s.fillText("ʻĀ", x * u, (y - 15) * u); s.textAlign = "left";
  }
  WM._u = 1;
})();
