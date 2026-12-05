// Kawika's darkroom: the photographer and explorer freed from the Turning Heart has made a camp on the ledge
// that runs out over the Star Cave's pool (Ana ʻŌlino). No lamps: the pool's own glow is all the light there is,
// and a great red kapa cloth hung along the back of the ledge keeps the rest of the cave's light off his work,
// so the corner is a red room in the dark.
//   On the ledge: the red cloth on a driftwood rail, a chart of the islands pinned to it with his routes marked;
//   a cord strung between two poles, prints hanging from it to dry (they sway); a crate for a table with three
//   enamel trays of developing baths, a jug and his tongs; a big camera on a koa tripod, its lens on the pool,
//   a red focusing cloth over its back; his bedroll and satchel.
//   His day: rocking the trays, pegging prints on the cord and looking them over, taking pictures of the pool,
//   studying the chart, sitting at the edge watching the water. He turns to you when you come up.
// Later (see ROADMAP): he can be sent out on expeditions and comes back with the way into a hidden level in
// each of sections 1-3. For now he only talks.
(function () {
  const T = K.TILE, D = (window.Darkroom = {});
  const DIM = 0.55;
  // his things are on the ledge once Pono has put up the darkroom for him; he's there himself when he's at home
  // (js/village.js: in for a while when you come back from a land, and now and then through the day)
  const here = () => !!(window.Gear && Gear.ext && Gear.ext().built.includes("darkroom"));
  const home = () => here() && !!(window.Village && Village.inside && Village.inside("explorer"));
  // where things stand (pixels): the ledge runs east from the path at about x 10.5..17 tiles, y 12.4..14.6
  const CLOTH = { x: 13.7 * T, y: 12.42 * T }, POLE_A = { x: 11.4 * T, y: 13.05 * T }, POLE_B = { x: 15.6 * T, y: 13.05 * T };
  const CRATE = { x: 12.3 * T, y: 14.15 * T }, TRIPOD = { x: 16.5 * T, y: 13.95 * T }, BED = { x: 14.7 * T, y: 14.55 * T };
  const SPOTS = {
    trays: { x: CRATE.x, y: CRATE.y - 15, look: "front" },
    line: { x: 13.0 * T, y: 13.4 * T, look: "back" },
    line2: { x: 14.6 * T, y: 13.4 * T, look: "back" },
    camera: { x: TRIPOD.x - 16, y: TRIPOD.y + 1, look: "shoot", face: 1 },
    chart: { x: 14.6 * T, y: 12.75 * T, look: "back" },
    edge: { x: 16.3 * T, y: 14.55 * T, look: "side", face: 1 },
  };

  // ---------------------------------------------------------------- painting (dimmed to the pool's light)
  const dimc = (c) => [Math.round(c[0] * (1 - DIM * (c[0] > c[1] * 1.6 && c[0] > 110 ? 0.3 : 0.62)) + 4 * DIM), Math.round(c[1] * (1 - DIM * 0.66) + 8 * DIM), Math.round(c[2] * (1 - DIM * 0.55) + 22 * DIM)];
  function paint(w, h, fn) {
    const [cv, c] = K.canvas(w, h), im = c.createImageData(w, h), d = im.data;
    const put = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= w || y >= h || !col) return; const q = dimc(col), i = (y * w + x) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; };
    fn(put); c.putImageData(im, 0, 0); return cv;
  }
  const INK = [36, 24, 30], R = () => PAL.R;
  const KAPA = [[52, 8, 14], [92, 14, 22], [134, 22, 30], [170, 38, 40], [204, 70, 60]];
  // the red cloth: hung from a driftwood rail in deep folds, sagging between its ties, its hem frayed on the
  // stone; a chart of the islands pinned to it, and the best prints
  let IMG = null;
  function bake() {
    const KO = R().koa, ST = R().stone;
    const cloth = paint(196, 66, (put) => {
      const W2 = 196, top = 8;
      // the rail and its two posts
      for (let x = 2; x < W2 - 2; x++) { const y = top - 2 + Math.round(Math.sin(x * 0.05) * 0.6); put(x, y - 1, INK); put(x, y, KO[3]); put(x, y + 1, KO[1]); put(x, y + 2, INK); if (x % 23 === 0) put(x, y, KO[5]); }
      for (const px of [4, W2 - 6]) for (let y = top - 6; y < 66; y++) { put(px - 1, y, INK); put(px, y, KO[2]); put(px + 1, y, KO[1]); put(px + 2, y, INK); }
      // the cloth: ties every 32px, sagging between; folds hanging straight down from each tie
      for (let x = 7; x < W2 - 7; x++) {
        const u = ((x - 7) % 32) / 32, sag = Math.sin(u * Math.PI) * 4, y0 = top + 1 + sag, hem = 62 + Math.round(Math.sin(x * 0.7) * 1.2 + (K.hash2(x, 3, 9) > 0.8 ? 1 : 0));
        for (let y = Math.floor(y0); y <= hem; y++) {
          const fold = Math.sin((x - 7) / 32 * Math.PI * 2 * 2 + (y - y0) * 0.02), deep = Math.sin((x - 7) / 32 * Math.PI * 2 + 1.3) * 0.5;
          const l = fold * 0.55 + deep * 0.35 - (y - y0) / 120 + (x < 40 ? 0.1 : 0);
          let k = l > 0.55 ? 4 : l > 0.15 ? 3 : l > -0.3 ? 2 : l > -0.7 ? 1 : 0;
          if (y === Math.floor(y0)) k = 0;
          if (y >= hem - 1) k = Math.max(0, k - 1);
          put(x, y, KAPA[k]);
        }
        // the ties over the rail
        if ((x - 7) % 32 === 0) for (let j = -2; j <= 2; j++) { put(x, top - 2 + j, R().lauhala[2]); put(x + 1, top - 2 + j, R().lauhala[1]); }
      }
      // a stamped kapa band along the cloth (darker triangles), as a dyer would
      for (let x = 10; x < W2 - 10; x += 6) for (let j = 0; j < 3; j++) for (let i = -j; i <= j; i++) put(x + i, 50 + j, KAPA[0]);
      // the chart: old paper, the islands' coasts in faded blue, his routes in red dots, a compass star
      const mx = 58, my = 18, mw = 46, mh = 28;
      for (let y = my - 1; y <= my + mh; y++) for (let x = mx - 1; x <= mx + mw; x++) put(x, y, x === mx - 1 || y === my - 1 || x === mx + mw || y === my + mh ? INK : (K.noise(x / 6, y / 6) > 0.62 ? [206, 188, 150] : [228, 214, 178]));
      const isl = [[mx + 10, my + 9, 6, 4], [mx + 22, my + 16, 4, 3], [mx + 33, my + 8, 7, 5], [mx + 38, my + 20, 3, 2], [mx + 8, my + 21, 3, 2]];
      for (const [cx, cy, rx, ry] of isl) for (let a = 0; a < 6.28; a += 0.12) { const rr = 1 + Math.sin(a * 3 + cx) * 0.18; put(cx + Math.cos(a) * rx * rr, cy + Math.sin(a) * ry * rr, [70, 110, 150]); put(cx + Math.cos(a) * (rx - 1) * rr, cy + Math.sin(a) * (ry - 1) * rr, [150, 170, 150]); }
      const route = [[mx + 10, my + 9], [mx + 22, my + 16], [mx + 33, my + 8], [mx + 38, my + 20]];
      for (let i = 0; i + 1 < route.length; i++) { const [a, b] = [route[i], route[i + 1]]; for (let k = 0; k < 10; k += 2) put(a[0] + (b[0] - a[0]) * k / 10, a[1] + (b[1] - a[1]) * k / 10, [180, 40, 36]); }
      put(mx + 38, my + 20, [220, 40, 30]); put(mx + 39, my + 19, [220, 40, 30]); put(mx + 37, my + 19, [220, 40, 30]); put(mx + 38, my + 21, [220, 40, 30]);
      for (const [dx, dy] of [[0, -3], [0, -2], [0, 2], [0, 3], [-3, 0], [-2, 0], [2, 0], [3, 0], [0, 0]]) put(mx + mw - 6 + dx, my + 6 + dy, [60, 50, 50]);
      for (const [px, py] of [[mx, my], [mx + mw - 1, my], [mx, my + mh - 1], [mx + mw - 1, my + mh - 1]]) put(px, py, [200, 170, 80]);
      // the best prints, pinned in a row beside it (white borders, a dark picture with a little of its subject)
      const subj = [[[40, 90, 120], [120, 200, 220]], [[30, 60, 40], [90, 150, 80]], [[60, 40, 70], [200, 120, 160]], [[40, 40, 50], [200, 180, 120]], [[20, 40, 70], [240, 240, 200]]];
      [[16, 20], [30, 16], [118, 18], [132, 23], [150, 17], [166, 22]].forEach(([px, py], i) => {
        const S2 = subj[i % subj.length];
        for (let y = -1; y <= 11; y++) for (let x = -1; x <= 9; x++) put(px + x, py + y, x === -1 || y === -1 || x === 9 || y === 11 ? INK : [238, 234, 222]);
        for (let y = 1; y <= 7; y++) for (let x = 1; x <= 7; x++) put(px + x, py + y, (K.hash2(x + i * 9, y, 4) > 0.75 && y > 3) || (i === 2 && Math.hypot(x - 4, y - 4) < 2) || (i === 4 && y === 3 + (x % 3 === 0 ? 1 : 0)) ? S2[1] : S2[0]);
        put(px + 4, py - 1, [200, 170, 80]);
      });
    });
    // the crate table and the trays on it
    const crate = paint(40, 30, (put) => {
      const KO = R().koa;
      for (let y = 12; y < 30; y++) for (let x = 2; x < 38; x++) { const edge = x === 2 || x === 37 || y === 12 || y === 29; put(x, y, edge ? INK : (y - 12) % 6 === 0 ? KO[1] : x < 6 || x > 33 ? KO[2] : (y < 15 ? KO[4] : KO[3])); }
      for (const xx of [8, 20, 31]) for (let y = 13; y < 29; y++) if ((y + xx) % 3 === 0) put(xx, y, KO[1]);
      put(19, 20, [40, 30, 30]); put(20, 20, [40, 30, 30]);
      // three trays: amber, clear, dark (the baths), white enamel with a dark rim
      [[4, 6], [15, 6], [26, 6]].forEach(([tx, ty], i) => { for (let y = 0; y < 7; y++) for (let x = 0; x < 10; x++) { const rim = x === 0 || x === 9 || y === 0 || y === 6; put(tx + x, ty + y, rim ? (y === 6 ? INK : [210, 206, 196]) : i === 0 ? [176, 120, 50] : i === 1 ? [150, 170, 168] : [60, 50, 44]); } });
      // the jug and the tongs
      for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) put(34 + x - (y < 2 ? 0 : 0), y + 2, x === 0 || x === 4 || y === 7 ? INK : y < 2 ? [120, 80, 50] : [170, 120, 70]);
      for (let k = 0; k < 7; k++) { put(12 + k, 4 - (k > 4 ? 1 : 0), [160, 160, 170]); }
    });
    // the tripod and the camera: three koa legs, a box camera with leather bellows to its brass-ringed lens
    // (on the pool), the red focusing cloth over its back
    const tripod = paint(34, 52, (put) => {
      const KO = R().koa;
      for (const [x0, x1] of [[15, 5], [17, 28], [16, 17]]) for (let y = 24; y < 52; y++) { const x = x0 + (x1 - x0) * (y - 24) / 27; put(x - 1, y, INK); put(x, y, KO[3]); put(x + 1, y, INK); }
      for (let y = 10; y < 25; y++) for (let x = 6; x < 22; x++) { const edge = x === 6 || x === 21 || y === 10 || y === 24; put(x, y, edge ? INK : y < 13 ? [64, 50, 40] : [40, 32, 28]); }
      for (let y = 12; y < 23; y++) for (let x = 22; x < 28; x++) { const edge = y === 12 + (x - 22) * 0 || y === 22; put(x, y, edge ? INK : (x + y) % 2 ? [90, 60, 40] : [70, 46, 32]); }
      for (let y = 13; y < 22; y++) for (let x = 28; x < 32; x++) put(x, y, x === 31 ? INK : y === 13 || y === 21 ? [200, 160, 70] : [120, 170, 190]);
      put(29, 15, [220, 240, 250]);
      // the cloth over the back, hanging in two folds
      for (let y = 6; y < 30; y++) { const w = y < 10 ? 6 + (y - 6) : 10; for (let x = 0; x < w; x++) { const xx = 2 + x, k = (x + (y > 12 ? 1 : 0)) % 4 < 2 ? 3 : 2; put(xx, y, x === 0 || y === 6 ? KAPA[0] : y === 29 ? KAPA[0] : KAPA[k]); } }
    });
    // the bedroll (lauhala mat rolled round a blanket) and his satchel
    const bed = paint(34, 14, (put) => {
      const LH = R().lauhala;
      for (let y = 2; y < 12; y++) for (let x = 2; x < 26; x++) { const edge = y === 2 || y === 11 || x === 2 || x === 25; put(x, y, edge ? INK : (x + y) % 4 === 0 ? LH[1] : (y < 6 ? LH[3] : LH[2])); }
      for (let y = 3; y < 11; y++) { put(6, y, KAPA[2]); put(20, y, KAPA[2]); }
      for (let y = 4; y < 13; y++) for (let x = 24; x < 33; x++) { const edge = y === 4 || y === 12 || x === 24 || x === 32; put(x, y, edge ? INK : y < 7 ? [120, 74, 40] : [150, 96, 52]); }
      put(28, 8, [210, 170, 80]);
    });
    return { cloth, crate, tripod, bed };
  }

  // ---------------------------------------------------------------- Kawika
  const k = { x: SPOTS.trays.x, y: SPOTS.trays.y, state: "trays", t: 0, next: 5, face: 1, look: "front", walkPh: 0, moving: false };
  D.NPC = k;
  const blockedBy = (x, y, me) => {
    if (y < 12.55 * T) return true;
    for (const p of [POLE_A, POLE_B]) if (Math.abs(x - p.x) < 4 && Math.abs(y - p.y) < 3) return true;
    if (Math.abs(x - CRATE.x) < 18 && y > CRATE.y - 6 && y < CRATE.y + 2) return true;
    if (Math.abs(x - TRIPOD.x) < 10 && Math.abs(y - TRIPOD.y) < 4) return true;
    if (Math.abs(x - BED.x - 2) < 16 && Math.abs(y - BED.y) < 4) return true;
    if (!me && home() && Math.abs(x - k.x) < 7 && Math.abs(y - k.y) < 5) return true;
    return false;
  };
  // the player can't walk through his things (only once he lives here)
  D.solidAt = (x, y) => !!here() && x > 10.6 * T && x < 17.2 * T && y >= 12.55 * T && y < 15 * T && blockedBy(x, y, false);
  const base = Cave.solidAt;
  Cave.solidAt = (x, y) => base(x, y) || D.solidAt(x, y);
  const freeAt = (x, y) => !blockedBy(x, y, true) && !base(x, y) && !base(x - 4, y) && !base(x + 4, y);
  function go(to) { const s2 = SPOTS[to]; k.state = "walk"; k.then = to; k.tx = s2.x; k.ty = s2.y; k.stuck = 0; }
  function pick() {
    const r = Math.random(), opts = ["trays", "trays", "line", "line2", "camera", "camera", "chart", "edge"].filter((s2) => s2 !== k.state);
    go(opts[(r * opts.length) | 0]);
  }
  D.update = function (dt, t, px, py) {
    if (!home()) return;
    k.t += dt;
    const near = Math.hypot(px - k.x, py - k.y) < 46;
    if (k.state === "walk") {
      const dx = k.tx - k.x, dy = k.ty - k.y, d = Math.hypot(dx, dy), sp = 46 * dt;
      if (d < 2) { k.state = k.then; k.t = 0; k.next = 5 + Math.random() * 7; k.moving = false; }
      else {
        const mx = (dx / d) * Math.min(sp, d), my = (dy / d) * Math.min(sp, d); let moved = false;
        if (freeAt(k.x + mx, k.y)) { k.x += mx; moved = true; } if (freeAt(k.x, k.y + my)) { k.y += my; moved = true; }
        if (!moved) { k.stuck += dt; if (k.stuck > 1) { k.x = k.tx; k.y = k.ty; } }
        k.moving = moved; k.walkPh += dt * 10; if (Math.abs(dx) > 2) k.face = dx > 0 ? 1 : -1; k.look = Math.abs(dx) > Math.abs(dy) * 0.8 ? "side" : dy < 0 ? "back" : "front";
      }
    } else {
      k.moving = false; const s2 = SPOTS[k.state] || SPOTS.trays; k.look = s2.look; if (s2.face) k.face = s2.face;
      // at the cord he pegs a new print now and then; at the trays he rocks them
      if ((k.state === "line" || k.state === "line2") && k.t > 1.2 && !k.pegged) { k.pegged = true; addPrint(k.x + (Math.random() - 0.5) * 10); }
      if (k.t > k.next && !near) { k.pegged = false; pick(); }
      if (near && k.state !== "walk") { k.look = "front"; k.face = px >= k.x ? 1 : -1; }
    }
  };
  // ---------------------------------------------------------------- the prints on the cord
  const prints = [];
  for (let i = 0; i < 7; i++) prints.push({ u: 0.08 + i * 0.13 + Math.random() * 0.03, ph: Math.random() * 6, age: 9, kind: i % 5 });
  function addPrint(x) { const u = Math.max(0.05, Math.min(0.95, (x - POLE_A.x) / (POLE_B.x - POLE_A.x))); for (const p of prints) if (Math.abs(p.u - u) < 0.06) { p.age = 0; return; } if (prints.length < 10) prints.push({ u, ph: Math.random() * 6, age: 0, kind: (Math.random() * 5) | 0 }); }
  const SUBJ = [[[40, 90, 120], [120, 200, 220]], [[30, 60, 40], [90, 150, 80]], [[60, 40, 70], [200, 120, 160]], [[40, 40, 50], [200, 180, 120]], [[20, 40, 70], [240, 240, 200]]];
  const css = (c) => { const q = dimc(c); return `rgb(${q[0]},${q[1]},${q[2]})`; };
  function drawLine(ctx, ox, oy, t) {
    const KO = R().koa, H0 = 27;
    for (const p of [POLE_A, POLE_B]) { const X = Math.round(p.x - ox), Y = Math.round(p.y - oy); ctx.fillStyle = css(INK); ctx.fillRect(X - 2, Y - H0 - 3, 4, H0 + 3); ctx.fillStyle = css(KO[2]); ctx.fillRect(X - 1, Y - H0 - 2, 2, H0 + 2); ctx.fillStyle = css(KO[4]); ctx.fillRect(X - 1, Y - H0 - 2, 1, H0); ctx.fillStyle = "rgba(4,8,16,0.35)"; ctx.fillRect(X - 3, Y, 7, 2); }
    const x0 = POLE_A.x - ox, x1 = POLE_B.x - ox, y0 = POLE_A.y - oy - H0 + 1, cy = (u) => y0 + Math.sin(u * Math.PI) * 5;
    ctx.fillStyle = css([150, 130, 100]); for (let x = 0; x <= x1 - x0; x++) ctx.fillRect(Math.round(x0 + x), Math.round(cy(x / (x1 - x0))), 1, 1);
    for (const p of prints) {
      p.age += 1 / 60; const sw = Math.sin(t * 1.3 + p.ph) * 0.9, X = Math.round(x0 + (x1 - x0) * p.u), Y = Math.round(cy(p.u)), S2 = SUBJ[p.kind], dev = Math.min(1, p.age / 8);
      ctx.fillStyle = css([200, 170, 80]); ctx.fillRect(X, Y - 1, 1, 3);
      const bx = Math.round(X - 4 + sw), by = Y + 2;
      ctx.fillStyle = css(INK); ctx.fillRect(bx - 1, by - 1, 10, 12); ctx.fillStyle = css([236, 232, 220]); ctx.fillRect(bx, by, 8, 10);
      // the picture comes up as it develops (pale at first, its subject darkening in)
      const mix = (a, b, m) => a.map((v, i) => v + (b[i] - v) * m), bg = mix([214, 206, 196], S2[0], dev), fg = mix([224, 216, 206], S2[1], dev);
      ctx.fillStyle = css(bg); ctx.fillRect(bx + 1, by + 1, 6, 6);
      ctx.fillStyle = css(fg); if (p.kind === 2) ctx.fillRect(bx + 3, by + 3, 2, 2); else if (p.kind === 4) ctx.fillRect(bx + 1, by + 3, 6, 1); else { ctx.fillRect(bx + 2, by + 5, 3, 2); ctx.fillRect(bx + 5, by + 4, 1, 3); }
    }
  }
  function drawKawika(ctx, ox, oy, t) {
    const X = Math.round(k.x - ox), Y = Math.round(k.y - oy);
    const leg = k.moving ? 1 + (Math.floor(k.walkPh / Math.PI) % 2) : 0;
    const view = k.look === "shoot" && k.state === "camera" ? "shoot" : k.look === "shoot" ? "side" : k.look;
    // rocking the trays (a slow bob), reaching up at the cord, a breath when still
    const bob = k.state === "trays" && k.look === "front" && !k.moving ? (Math.sin(t * 3) > 0 ? 1 : 0) : (k.state === "line" || k.state === "line2") && k.look === "back" ? (Math.sin(t * 2.2) > 0.6 ? -1 : 0) : 0;
    ctx.fillStyle = "rgba(4,8,16,0.4)"; ctx.beginPath(); ctx.ellipse(X, Y, 7, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(X, Y + bob); ctx.scale(k.face < 0 ? -1 : 1, 1); ctx.drawImage(NPCART.frame("kawika", view, leg, DIM), -12, -31); ctx.restore();
  }
  D.render = function (actx, bctx, ox, oy, t, py, px) {
    if (!here()) return;
    if (!IMG) IMG = bake();
    D.update(1 / 60, t, px, py);
    const draws = [];
    draws.push({ y: CLOTH.y, f: (c) => c.drawImage(IMG.cloth, Math.round(CLOTH.x - 98 - ox), Math.round(CLOTH.y - 64 - oy)) });
    draws.push({ y: POLE_A.y, f: (c) => drawLine(c, ox, oy, t) });
    draws.push({ y: CRATE.y, f: (c) => {
      const X = Math.round(CRATE.x - 20 - ox), Y = Math.round(CRATE.y - 29 - oy); c.fillStyle = "rgba(4,8,16,0.4)"; c.fillRect(X + 2, Y + 28, 36, 3); c.drawImage(IMG.crate, X, Y);
      // the bath he's rocking slops a little from end to end
      if (k.state === "trays" && !k.moving) { const s = Math.sin(t * 3); c.fillStyle = css([220, 170, 90]); c.fillRect(X + 5 + (s > 0 ? 5 : 1), Y + 7, 3, 1); c.fillStyle = css([200, 220, 216]); c.fillRect(X + 16 + (s > 0 ? 1 : 5), Y + 8, 3, 1); }
    } });
    draws.push({ y: TRIPOD.y, f: (c) => { c.fillStyle = "rgba(4,8,16,0.4)"; c.fillRect(Math.round(TRIPOD.x - 14 - ox), Math.round(TRIPOD.y - 1 - oy), 28, 3); c.drawImage(IMG.tripod, Math.round(TRIPOD.x - 17 - ox), Math.round(TRIPOD.y - 50 - oy)); } });
    draws.push({ y: BED.y, f: (c) => c.drawImage(IMG.bed, Math.round(BED.x - 17 - ox), Math.round(BED.y - 12 - oy)) });
    if (home()) draws.push({ y: k.y, f: (c) => drawKawika(c, ox, oy, t) });
    for (const d of draws.sort((a, b) => a.y - b.y)) d.f(d.y < py ? actx : bctx);
  };
  D.near = (x, y) => home() && Math.hypot(x - k.x, y - k.y) < 30;
  // what he says, for now (the expeditions come later; avoid the letters f-i together: the pixel font joins them)
  D.HELLO = [
    "Oh! A visitor. Mind the trays, the baths stain everything they touch.",
    "I'm Kawika. I take pictures. Thank you for breaking that cage open, I thought I'd be a statue in there.",
    "The pool here gives the only light I need. The red cloth keeps the rest of it off my prints.",
    "I've been out to every reef and ridge I could reach. Look close at the corners of my pictures: there are places out there no chart shows.",
    "One day I'll go out again, on expeditions, and bring you back the way in. Not yet. My plates are still drying.",
  ];
  D.CHAT = [
    ["The prints on the cord are still coming up. Give them time."],
    ["Every picture here is somewhere you've been. Something hides in the corners of a few of them."],
    ["Expeditions? Soon. I need more plates, and a stronger canoe."],
    ["The pool moves even when the air is still. It makes long exposures very strange."],
  ];
  // the captive in a cage (the Turning Heart's holds Kawika; the Blood Nest's holds Kaʻimi): sitting, slumped,
  // looking up now and then
  if (window.Ruins3) Ruins3.drawPrisoner = (ctx, x, y, t, who) => {
    const w = who === "tinker" ? "kaimi" : "kawika", up = Math.sin(t * 0.8) > 0.7;
    ctx.save(); ctx.beginPath(); ctx.rect(x - 14, y - 34, 28, 31); ctx.clip();
    ctx.drawImage(NPCART.frame(w, up ? "front" : "back", 0, 0), Math.round(x - 12), Math.round(y - 30 + 3)); ctx.restore();
  };
})();
