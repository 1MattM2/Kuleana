// Noelani's hale kākau, the tattoo house: the second building of the village, raised on the plot east of the
// forge once she is freed from the brood's cocoon in the Halls. Inside, the craft of the uhi (the tattoo comb):
// a floor of koa planks under woven lauhala mats, walls of plaited lauhala between koa posts, a low table where
// she grinds kukui-nut soot into ink and steeps it in the glow she brought out of the Halls, the tattooing mat
// with its headrest and her combs and mallet laid on kapa, potted ti and ferns in the light from the window,
// and along the back wall the design sheets: a kapa sheet for each motif she knows (drawn in soot), blank for
// the ones she has yet to learn, glowing where you wear one awake.
//
// Talk to her to have a motif inked (shells and glowing-water shards, once), and to choose which three are
// awake (free, any time). See Gear.MOTIFS.
(function () {
  const T = K.TILE;
  const MW = 15, MH = 10, W = MW * T, H = MH * T;
  const N = (window.Kakau = { W, H });
  N.DOOR = { x0: 6.6 * T, x1: 8.4 * T };
  N.ENTRY = { x: 7.5 * T, y: H - 1.3 * T };
  N.FLOOR_TOP = 3.1 * T;
  N.TABLE = { x: 3 * T, y: 5.2 * T };          // the ink table
  N.MAT = { x: 10.6 * T, y: 6.6 * T };         // the tattooing mat
  N.WALL = { x0: 1.4 * T, y: 1.1 * T };         // the design sheets
  N.PLANTS = [{ x: 13.8 * T, y: 4.4 * T }, { x: 1.2 * T, y: 8.2 * T }, { x: 13.9 * T, y: 8.4 * T }];
  N.SPOT = { x: N.MAT.x - 22, y: N.MAT.y + 4 };  // where she sits to work
  const P = () => PAL.R, pkc = (c) => PAL.pk(c), css = (c) => PAL.css(c), B = (x, y) => PAL.bayer(x, y), H2 = K.hash2;

  // ---------------------------------------------------------------- the room
  function bakeRoom() {
    const [cv, c] = K.canvas(W, H), im = c.createImageData(W, H), d = new Uint32Array(im.data.buffer), R = P();
    const KO = R.koa.map(pkc), LH = R.lauhala.map(pkc), KP = R.kapa.map(pkc), O = R.obsidian.map(pkc);
    const wallH = Math.round(N.FLOOR_TOP), doorY = H - 0.6 * T;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let col;
      if (y < wallH) {
        // plaited lauhala between koa posts, a beam across the top, a red kapa band at shoulder height
        const post = (x % 96) < 7, wd = ((x + y) >> 2) & 1, we = ((x - y + 400) >> 2) & 1;
        col = post ? ((x % 96) < 2 ? KO[0] : (x % 96) < 4 ? KO[4] : KO[3]) : wd ^ we ? LH[3] : LH[2];
        if (!post && (((x + y) & 3) === 0 || ((x - y + 400) & 3) === 0)) col = LH[1];
        if (y < 8) col = y === 0 || y === 7 ? KO[0] : y < 3 ? KO[4] : KO[3];
        else if (y > 40 && y < 45 && !post) col = y === 41 || y === 44 ? KP[0] : (x >> 2) % 3 === 0 ? KP[3] : KP[2];
        if (y > wallH - 4) col = y === wallH - 1 ? KO[0] : KO[1];
      } else if (x < 10 || x >= W - 10) {
        col = x === 9 || x === W - 10 ? KO[0] : (H2(x >> 2, y >> 3, 4) > 0.5 ? LH[2] : LH[1]);
      } else if (y >= doorY) {
        col = x > N.DOOR.x0 && x < N.DOOR.x1 ? (y === Math.ceil(doorY) ? KO[4] : KO[3]) : y === Math.ceil(doorY) ? KO[0] : LH[1];
      } else {
        // koa planks, staggered, a lit edge and a dark seam
        const row = Math.floor(y / 9), ly = y - row * 9, off = (row * 37) % 60, px = x + off, seg = Math.floor(px / 58), lx = px - seg * 58;
        col = KO[2 + ((H2(seg, row, 5) * 2.9) | 0)];
        if (ly === 8 || lx === 57) col = KO[0]; else if (ly === 0) col = KO[5]; else if (H2(px >> 3, row * 3 + (ly >> 1), 9) > 0.86) col = KO[1];
        // the great woven mat in the middle of the floor, its border in a darker plait
        const mx = x - 3.4 * T, my = y - 4.6 * T, mw = 8.4 * T, mh = 3.6 * T;
        if (mx >= 0 && my >= 0 && mx < mw && my < mh) {
          const cell = ((mx >> 2) + (my >> 2)) & 1, s2 = cell ? mx & 3 : my & 3, edge = mx < 4 || my < 4 || mx > mw - 5 || my > mh - 5;
          col = mx < 1 || my < 1 || mx > mw - 2 || my > mh - 2 ? LH[0] : edge ? (s2 === 0 ? LH[0] : LH[1]) : s2 === 0 ? LH[1] : cell ? LH[3] : LH[2];
          if (!edge && Math.abs(Math.abs(mx - mw / 2) / (mw / 2) + Math.abs(my - mh / 2) / (mh / 2) - 0.55) < 0.025) col = LH[1];   // a plaited diamond
        }
      }
      d[y * W + x] = col;
    }
    c.putImageData(im, 0, 0);
    // daylight through the door and the window on the right
    const g = c.createLinearGradient(0, H, 0, H - 3 * T); g.addColorStop(0, "rgba(255,240,200,0.26)"); g.addColorStop(1, "rgba(255,240,200,0)");
    c.fillStyle = g; c.beginPath(); c.moveTo(N.DOOR.x0, H); c.lineTo(N.DOOR.x1, H); c.lineTo(N.DOOR.x1 + 26, H - 3 * T); c.lineTo(N.DOOR.x0 - 26, H - 3 * T); c.fill();
    // the window: a square of sky in the plaited wall, a koa frame and a rolled blind
    const wx = 12 * T, wy = 18;
    c.fillStyle = css(R.koa[0]); c.fillRect(wx - 2, wy - 2, 40, 30); c.fillStyle = "#8ed2e8"; c.fillRect(wx, wy, 36, 26); c.fillStyle = "#c6ecf2"; c.fillRect(wx, wy, 36, 8);
    c.fillStyle = css(R.palm[3]); for (let k = 0; k < 9; k++) c.fillRect(wx + 2 + k * 4, wy + 16 + (k % 3), 3, 10 - (k % 3));   // a palm beyond
    c.fillStyle = css(R.lauhala[3]); c.fillRect(wx - 2, wy - 4, 40, 4); c.fillStyle = css(R.lauhala[1]); c.fillRect(wx - 2, wy - 1, 40, 1);
    const sg = c.createLinearGradient(wx, wy + 26, wx - 40, wy + 140); sg.addColorStop(0, "rgba(255,244,210,0.22)"); sg.addColorStop(1, "rgba(255,244,210,0)");
    c.fillStyle = sg; c.beginPath(); c.moveTo(wx, wy + 26); c.lineTo(wx + 36, wy + 26); c.lineTo(wx - 10, wy + 160); c.lineTo(wx - 70, wy + 160); c.fill();
    return cv;
  }
  // a motif drawn in soot on its kapa sheet (also used, small, in the panel): the shapes are traced from the
  // same marks the comb makes, rows of triangles, bands, chevrons
  const MOTIF_ART = {
    niho: (x, y) => { const f = (x % 6) - 2.5; return (y > 4 && y < 10 && y - 4 < 5 - Math.abs(f) * 2) || (y > 14 && y < 20 && y - 14 < 5 - Math.abs(((x + 3) % 6) - 2.5) * 2) || y === 12; },
    honu: (x, y) => { const dx = x - 10, dy = y - 12, q = (dx / 6) ** 2 + (dy / 5) ** 2; return (q < 1 && q > 0.55) || (q < 0.55 && (Math.abs(dx) < 0.6 || Math.abs(dy) < 0.6)) || Math.hypot(dx, dy + 7) < 1.6 || (Math.abs(Math.abs(dx) - 6) < 1 && Math.abs(Math.abs(dy) - 4) < 1.2); },
    lau: (x, y) => { const dx = x - 10, dy = y - 12, u = (dy + 9) / 18; if (u < 0 || u > 1) return false; const w = Math.sin(u * Math.PI) * 6; return Math.abs(Math.abs(dx) - w) < 0.8 || Math.abs(dx) < 0.5 || (Math.abs(dx) < w - 1 && (((y - Math.abs(dx) * 0.7) % 4) + 4) % 4 < 0.8); },
    ahi: (x, y) => { const dx = x - 10, dy = 20 - y; return dy > 0 && dy < 17 && Math.abs(Math.abs(dx) - (8 - dy * 0.45) * (0.6 + 0.4 * Math.sin(dy * 0.5))) < 0.9; },
    papai: (x, y) => { const dx = x - 10, dy = y - 12, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); return (Math.abs(r - 7) < 0.9 && Math.abs(a + Math.PI / 2) > 0.5) || (y > 17 && Math.abs(dx) < 0.6); },
    uila: (x, y) => { const z = [[10, 2], [6, 9], [12, 11], [7, 20]]; for (let k = 0; k < 3; k++) { const [ax, ay] = z[k], [bx, by] = z[k + 1], t2 = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); if (Math.hypot(ax + (bx - ax) * t2 - x, ay + (by - ay) * t2 - y) < 1) return true; } return false; },
    moo: (x, y) => { const s = Math.sin(y * 0.45) * 3, dx = x - 10 - s; return (Math.abs(dx) < 1.4 && y > 3 && y < 21) || (Math.abs(dx) < 3 && y > 2 && y < 6) || (y % 6 === 0 && Math.abs(dx) < 4 && y > 4 && y < 18); },
    kanapi: (x, y) => { const dx = x - 10; return (y > 2 && y < 21 && Math.abs(dx) < 1.6 && y % 3 !== 0) || (y > 3 && y < 20 && y % 3 === 1 && Math.abs(Math.abs(dx) - 3.5) < 1.6); },
  };
  N.MOTIF_ART = MOTIF_ART;
  const sheetCache = new Map();
  function sheet(id, state) {
    // state 0 unknown (blank kapa), 1 known, 2 inked, 3 awake
    const key = id + state; if (sheetCache.has(key)) return sheetCache.get(key);
    const w = 22, h = 26, R = P();
    const img = Ruins.raster(w, h, (x, y) => {
      if (y < 2) return pkc(R.koa[x === 0 || x === w - 1 ? 0 : 3]);                          // the rod it hangs from
      const lx = x - 1, ly = y - 3, edge = x === 0 || x === w - 1 || y === h - 1;
      if (edge) return pkc(R.kapa[0]);
      let c = R.kapa[3];
      if ((x + y) % 7 === 0) c = [222, 204, 170];                                              // the beaten texture
      if (state > 0 && MOTIF_ART[id] && MOTIF_ART[id](lx, ly)) c = state >= 2 ? R.bio_teal[state === 3 ? 6 : 4] : R.obsidian[1];
      return pkc(c);
    }, false);
    sheetCache.set(key, img); return img;
  }
  N.sheet = sheet;

  // ---------------------------------------------------------------- Noelani
  // A chibi in the characters' style (24x32, the shared ink outline): long black hair falling past her waist
  // with a plumeria behind her ear, the kauwae (the chin tattoo) under her lip, bands of kākau round her
  // arms, a kapa band at her chest and a pāʻū (a wrapped skirt) of red ochre kapa stamped with cream
  // triangles. Front, back, a profile with a walk, and seated at the ink table, grinding.
  const NF = {};
  function noeFrame(kind, leg, arm) {
    const key = kind + leg + ":" + arm; if (NF[key]) return NF[key];
    const R = P(), SK = R.skin, HR = [[18, 14, 24], [30, 24, 38], [52, 44, 64]], KP = R.kapa, w = 24, h = 32, cx = 11.5;
    const side = kind === "side", back = kind === "back", sit = kind === "sit";
    const img = Ruins.raster(w, h, (x, y) => {
      const px = x + 0.5 - cx, hx = side ? px - 1.5 : px;
      // head and hair
      const hr = Math.hypot(hx / 6.6, (y - 8.5) / 6.2);
      const flower = Math.hypot(x - (side ? 15 : 17.5), y - 5) < 2.2;
      if (flower && !back) return pkc(Math.hypot(x - (side ? 15 : 17.5), y - 5) < 0.9 ? R.sun[4] : [250, 246, 236]);
      if (hr < 1) {
        const face = !back && (side ? hx > -1.5 && y > 6 : Math.hypot(hx / 5.4, (y - 10) / 4.6) < 1 && y > 6.5);
        if (!face) return pkc(y < 5 && hx < 0 ? HR[2] : (x + y) % 5 === 0 ? HR[2] : HR[1]);
        let c = hx < -2 ? SK[2] : SK[3];
        const ex = side ? 2.5 : 2.6;
        if (Math.abs(Math.abs(hx) - ex) < 0.6 && y >= 9 && y <= 10 && (!side || hx > 0)) c = y === 9 ? [20, 14, 24] : [40, 28, 40];
        if (!side && y === 12 && Math.abs(hx) < 1.2) c = SK[1];
        if (y === 13 && Math.abs(hx - (side ? 3 : 0)) < 1.6 && ((x & 1) === 0)) c = R.obsidian[1];   // the kauwae
        return pkc(c);
      }
      // the long hair down her back (and over her shoulders from the front)
      const hairDown = back ? Math.abs(px) < 6.2 && y < 23 : side ? px < -1 && px > -6 && y < 22 : Math.abs(Math.abs(px) - 5.2) < 1.3 && y < 21;
      if (hairDown && y >= 8) return pkc((y + x) % 6 === 0 ? HR[2] : HR[1]);
      // neck, the chest band, arms with their bands
      if (y >= 14 && y < 16 && Math.abs(hx) < 1.6) return pkc(SK[2]);
      const armL = !side && Math.abs(px + 5) < 1.3 && y >= 16 && y < 24, armR = !side && Math.abs(px - 5) < 1.3 && y >= 16 && y < 24 - (arm ? 3 : 0);
      if (sit && arm && Math.abs(px - 5 + (arm > 1 ? 2 : 0)) < 1.3 && y >= 16 && y < 22) return pkc(y === 18 ? R.obsidian[1] : SK[3]);
      if (armL || armR || (side && Math.abs(px - (leg === 1 ? 2 : leg === 2 ? -2 : 0)) < 1.2 && y >= 16 && y < 23)) return pkc(y === 18 || y === 19 ? R.obsidian[1] : px < 0 ? SK[3] : SK[2]);
      if (y >= 16 && y < 19 && Math.abs(hx) < 3.6) return pkc(y === 16 ? KP[1] : ((x + y) % 3 === 0 ? KP[3] : KP[2]));
      if (y >= 19 && y < 21 && Math.abs(hx) < 3.3) return pkc(hx < 0 ? SK[3] : SK[2]);
      // the pāʻū: wider toward its hem, a band of stamped triangles
      const skW = 3.6 + (y - 21) * 0.32;
      if (y >= 21 && y < (sit ? 26 : 28) && Math.abs(hx) < skW) { const tri = y >= 24 && y < 27 && (y - 24) < 2.5 - Math.abs(((x + 30) % 4) - 1.5); return pkc(y === 21 ? KP[0] : tri ? KP[3] : hx < -skW * 0.5 ? KP[2] : KP[1]); }
      // legs and bare feet
      if (!sit) {
        const lo = side ? [leg === 1 ? 2.5 : leg === 2 ? -2.5 : 0.5, leg === 1 ? -2.5 : leg === 2 ? 2.5 : -0.5] : [-1.8, 1.8], lift = [leg === 1 ? 1 : 0, leg === 2 ? 1 : 0];
        for (let k = 0; k < 2; k++) if (y >= 28 - lift[k] && y < 32 - lift[k] && Math.abs(px - lo[k]) < 1.1 + (y === 31 - lift[k] ? 0.6 : 0)) return pkc(SK[2]);
      } else if (y >= 26 && y < 29 && Math.abs(px) < 6) return pkc(y === 26 ? SK[3] : SK[2]);   // knees folded under her
      return 0;
    }, true);
    if (side || kind === "back") {}
    NF[key] = img; return img;
  }
  N.portrait = () => noeFrame("front", 0, 0);
  N.duelArt = () => noeFrame("front", 0, 0);
  // her day: grinding ink at the table, going to the design wall to study a sheet, tending the plants, sitting at
  // the mat laying out her combs; she turns to you when you come up, and hurries to the mat when you ask for ink
  function noe() {
    if (!N.noe) N.noe = { x: N.TABLE.x + 26, y: N.TABLE.y + 8, state: "grind", t: 0, next: 5 + Math.random() * 5, face: -1, look: "sit", walkPh: 0 };
    return N.noe;
  }
  const freeAt = (x, y) => { N.ignoreNoe = true; const s2 = N.solidAt(x, y) || N.solidAt(x - 5, y) || N.solidAt(x + 5, y); N.ignoreNoe = false; return !s2; };
  function go(k, x, y, then) { k.state = "walk"; k.tx = x; k.ty = y; k.then = then; k.t = 0; k.stuck = 0; }
  const SPOTS = { grind: { x: N.TABLE.x + 26, y: N.TABLE.y + 8 }, study: [{ x: 3 * T, y: N.FLOOR_TOP + 14 }, { x: 6 * T, y: N.FLOOR_TOP + 14 }, { x: 8.6 * T, y: N.FLOOR_TOP + 14 }], tend: [{ x: 12.6 * T, y: 4.9 * T }, { x: 2.2 * T, y: 8 * T }, { x: 12.8 * T, y: 8.3 * T }], mat: N.SPOT };
  function pick(k) {
    const r = Math.random();
    if (r < 0.35) go(k, SPOTS.grind.x, SPOTS.grind.y, "grind");
    else if (r < 0.6) { const s2 = SPOTS.study[(Math.random() * 3) | 0]; go(k, s2.x, s2.y, "study"); }
    else if (r < 0.8) { const s2 = SPOTS.tend[(Math.random() * 3) | 0]; go(k, s2.x, s2.y, "tend"); }
    else go(k, SPOTS.mat.x, SPOTS.mat.y, "mat");
  }
  function noeUpdate(dt, t, px, py) {
    const k = noe(); k.t += dt;
    const near = Math.hypot(px - k.x, py - k.y) < 46;
    if (N.work > 0 && !(k.state === "mat" || (k.state === "walk" && k.then === "mat"))) go(k, SPOTS.mat.x, SPOTS.mat.y, "mat");
    if (k.state === "walk") {
      const dx = k.tx - k.x, dy = k.ty - k.y, d = Math.hypot(dx, dy), sp = (N.work > 0 ? 100 : 56) * dt;
      if (d < 2) { k.state = k.then; k.t = 0; k.next = 4 + Math.random() * 6; k.moving = false; }
      else {
        const mx = (dx / d) * Math.min(sp, d), my = (dy / d) * Math.min(sp, d); let moved = false;
        if (freeAt(k.x + mx, k.y)) { k.x += mx; moved = true; } if (freeAt(k.x, k.y + my)) { k.y += my; moved = true; }
        if (!moved) { k.stuck += dt; if (k.stuck > 0.8) { k.x = k.tx; k.y = k.ty; } }
        k.moving = moved; k.walkPh += dt * 10; k.face = Math.abs(dx) > 2 ? (dx > 0 ? 1 : -1) : k.face; k.look = Math.abs(dx) > Math.abs(dy) * 0.8 ? "side" : dy < 0 ? "back" : "front";
      }
    } else {
      k.moving = false;
      k.look = k.state === "grind" || k.state === "mat" ? "sit" : k.state === "study" ? "back" : k.state === "tend" ? "back" : "front";
      if (k.t > k.next && N.work <= 0 && !near) pick(k);
      if (near && !(k.state === "mat" && N.work > 0)) { if (k.look !== "sit") k.look = "front"; k.face = px >= k.x ? 1 : -1; }
    }
    N.NPC = { x: k.x, y: k.y };
    return k;
  }

  N.build = function () { N.ground = bakeRoom(); N.work = 0; N.sparks = []; };
  // Noelani sets to work: a motif inked (or woken): she taps quickly for a while and the ink glows
  N.inkWork = function () { N.work = 2.2; };
  N.solidAt = function (x, y) {
    if (y > H - 0.6 * T) return !(x > N.DOOR.x0 + 4 && x < N.DOOR.x1 - 4) || y > H + 30;
    if (x < 0.4 * T || x > W - 0.4 * T || y < N.FLOOR_TOP + 4) return true;
    if (Math.abs(x - N.TABLE.x) < 30 && Math.abs(y - N.TABLE.y + 2) < 8) return true;      // the ink table
    if (Math.abs(x - N.MAT.x) < 26 && Math.abs(y - N.MAT.y) < 7) return true;              // the mat's headrest and tools
    for (const p of N.PLANTS) if (Math.abs(x - p.x) < 9 && Math.abs(y - p.y) < 5) return true;
    if (!N.ignoreNoe && N.NPC && Math.abs(x - N.NPC.x) < 7 && Math.abs(y - N.NPC.y) < 5) return true;
    return false;
  };
  N.near = function (x, y) {
    if (N.NPC && Math.hypot(x - N.NPC.x, y - N.NPC.y) < 32) return "noe";
    if (y < N.FLOOR_TOP + 26 && x > N.WALL.x0 - 10 && x < N.WALL.x0 + 8 * 30) return "wall";
    return null;
  };

  // ---------------------------------------------------------------- drawing
  N.render = function (actx, bctx, g, ox, oy, LW, LH, t, py, px) {
    const R = P(), dt = 1 / 60;
    actx.fillStyle = "#120c0a"; actx.fillRect(0, 0, LW, LH);
    actx.drawImage(N.ground, ox, oy, LW, LH, 0, 0, LW, LH);
    if (N.work > 0) N.work -= dt;
    // the design sheets along the back wall
    Gear.MOTIF_ORDER.forEach((id, i) => {
      const st = Gear.motifAwake(id) ? 3 : Gear.motifInked(id) ? 2 : Gear.motifKnown(id) ? 1 : 0, img = sheet(id, st), sw = Math.sin(t * 1.2 + i) * 0.6;
      const X = Math.round(N.WALL.x0 + i * 30 - ox + sw), Y = Math.round(N.WALL.y - oy + 4);
      actx.fillStyle = css(R.koa[1]); actx.fillRect(X + 9, Y - 3, 4, 3);
      actx.drawImage(img, X, Y);
      if (g && st >= 2) Level.glowAt(g, X + 11, Y + 14, st === 3 ? 22 : 14, "92,226,200", st === 3 ? 0.3 + 0.08 * Math.sin(t * 2 + i) : 0.14);
    });
    const draws = [];
    // the ink table: a low koa board on short legs; coconut-shell bowls of soot ink and of glowing ink, a stone
    // mortar with kukui nuts, a kukui-nut lamp flickering
    draws.push({ y: N.TABLE.y, f: (c) => {
      const tx = Math.round(N.TABLE.x - ox), ty = Math.round(N.TABLE.y - oy), KO = R.koa;
      c.fillStyle = "rgba(10,8,6,0.35)"; c.fillRect(tx - 30, ty - 1, 62, 4);
      for (const lx of [-26, 24]) { c.fillStyle = css(KO[0]); c.fillRect(tx + lx, ty - 7, 4, 7); c.fillStyle = css(KO[2]); c.fillRect(tx + lx + 1, ty - 7, 2, 6); }
      c.fillStyle = css(KO[0]); c.fillRect(tx - 31, ty - 13, 64, 7); c.fillStyle = css(KO[3]); c.fillRect(tx - 30, ty - 12, 62, 4); c.fillStyle = css(KO[5]); c.fillRect(tx - 30, ty - 12, 62, 1);
      const bowl = (bx, col, glowing) => { c.fillStyle = css(KO[1]); c.fillRect(bx - 5, ty - 17, 11, 5); c.fillStyle = css(KO[3]); c.fillRect(bx - 4, ty - 17, 9, 1); c.fillStyle = col; c.fillRect(bx - 3, ty - 17, 7, 2); if (glowing && Math.sin(t * 3 + bx) > 0.3) { c.fillStyle = css(R.bio_teal[7]); c.fillRect(bx, ty - 17, 1, 1); } };
      bowl(tx - 20, css(R.obsidian[0]), false); bowl(tx - 6, css(R.bio_teal[5]), true); bowl(tx + 8, css(R.bio_teal[4]), true);
      c.fillStyle = css(R.stone[1]); c.fillRect(tx + 16, ty - 19, 12, 7); c.fillStyle = css(R.stone[3]); c.fillRect(tx + 17, ty - 19, 10, 2);
      for (let k = 0; k < 3; k++) { c.fillStyle = css(R.glyph[k & 1 ? 2 : 3]); c.fillRect(tx + 18 + k * 3, ty - 21, 2, 2); }   // kukui nuts
      // the lamp
      c.fillStyle = css(R.stone[2]); c.fillRect(tx - 29, ty - 18, 5, 5); const fl = Math.sin(t * 13) > 0 ? 1 : 0; c.fillStyle = css(R.fire[3]); c.fillRect(tx - 28, ty - 22 - fl, 3, 4); c.fillStyle = css(R.fire[4]); c.fillRect(tx - 27, ty - 21 - fl, 1, 2);
      if (g) { Level.glowAt(g, tx - 26, ty - 22, 46, "255,190,110", 0.4 + 0.05 * Math.sin(t * 11)); Level.glowAt(g, tx - 2, ty - 17, 18, "92,226,200", 0.35); }
    } });
    // the mat: a lauhala mat with a koa headrest; her combs (bone teeth on koa hafts) and mallet on a kapa cloth
    draws.push({ y: N.MAT.y, f: (c) => {
      const mx = Math.round(N.MAT.x - ox), my = Math.round(N.MAT.y - oy), LHr = R.lauhala;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 40; x++) { c.fillStyle = css(x === 0 || y === 0 || x === 39 || y === 15 ? LHr[0] : ((x >> 2) + (y >> 2)) & 1 ? LHr[3] : LHr[2]); c.fillRect(mx - 20 + x, my - 14 + y, 1, 1); }
      c.fillStyle = css(R.koa[0]); c.fillRect(mx + 12, my - 18, 9, 6); c.fillStyle = css(R.koa[4]); c.fillRect(mx + 13, my - 17, 7, 2);
      c.fillStyle = css(R.kapa[3]); c.fillRect(mx - 18, my - 4, 14, 7); c.fillStyle = css(R.kapa[2]); c.fillRect(mx - 18, my - 4, 14, 1);
      for (let k = 0; k < 3; k++) { c.fillStyle = css(R.koa[3]); c.fillRect(mx - 16 + k * 4, my - 2, 1, 4); c.fillStyle = "#ece4d0"; c.fillRect(mx - 17 + k * 4, my - 3, 3, 1); }
      c.fillStyle = css(R.koa[2]); c.fillRect(mx - 6, my - 2, 2, 5);
    } });
    for (const p of N.PLANTS) draws.push({ y: p.y, f: (c) => {
      // potted ti: a koa pot, a fan of long leaves that lean in the draught from the door
      const X = Math.round(p.x - ox), Y = Math.round(p.y - oy), lean = Math.sin(t * 0.8 + p.x) * 0.06;
      c.fillStyle = css(R.koa[1]); c.fillRect(X - 6, Y - 9, 13, 9); c.fillStyle = css(R.koa[3]); c.fillRect(X - 5, Y - 9, 11, 2);
      for (let k = -3; k <= 3; k++) { const a = -Math.PI / 2 + k * 0.28 + lean, len = 16 - Math.abs(k) * 1.5; for (let r = 0; r < len; r++) { c.fillStyle = css(r > len - 3 ? R.hibiscus[1] : (k & 1) ? R.palm[3] : R.palm[4]); c.fillRect(Math.round(X + Math.cos(a) * r), Math.round(Y - 9 + Math.sin(a) * r + r * r * 0.012), 2, 1); } }
    } });
    // Noelani
    const k = noeUpdate(dt, t, px || 0, py);
    draws.push({ y: k.y, f: (c) => {
      const X = Math.round(k.x - ox), Y = Math.round(k.y - oy);
      c.fillStyle = "rgba(10,12,16,0.3)"; c.beginPath(); c.ellipse(X, Y, 7, 2.5, 0, 0, Math.PI * 2); c.fill();
      const leg = k.moving ? 1 + (Math.floor(k.walkPh / Math.PI) % 2) : 0, working = k.look === "sit" && (k.state === "grind" || k.state === "mat");
      const rate = N.work > 0 ? 9 : 3, arm = working ? (Math.sin(t * rate) > 0 ? 1 : 2) : 0;
      const img = noeFrame(k.look === "sit" ? "sit" : k.look === "side" ? "side" : k.look === "back" ? "back" : "front", leg, arm);
      const bob = k.state === "tend" && Math.sin(t * 2) > 0.6 ? 1 : 0;
      c.save(); c.translate(X, Y + bob + (k.look === "sit" ? 3 : 0)); c.scale(k.face < 0 ? -1 : 1, 1); c.drawImage(img, -12, -31); c.restore();
      // tapping the comb: little flecks of glowing ink when she works for you
      if (N.work > 0 && k.state === "mat" && Math.random() < 0.5) N.sparks.push({ x: k.x + 10 * (k.face || 1), y: k.y - 14, vx: (Math.random() - 0.5) * 50, vy: -20 - Math.random() * 40, life: 0.5 });
    } });
    for (const d of draws.sort((a, b) => a.y - b.y)) d.f(d.y < py ? actx : bctx);
    for (const s of N.sparks) { s.vy += 120 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; bctx.fillStyle = css(s.life > 0.25 ? R.bio_teal[7] : R.bio_teal[5]); bctx.fillRect(Math.round(s.x - ox), Math.round(s.y - oy), 1, 1); if (g) Level.glowAt(g, s.x - ox, s.y - oy, 5, "92,226,200", 0.5); }
    N.sparks = N.sparks.filter((s) => s.life > 0);
    const gr = actx.createRadialGradient(W / 2 - ox, H / 2 - oy, 60, W / 2 - ox, H / 2 - oy, W * 0.7);
    gr.addColorStop(0, "rgba(255,200,140,0.03)"); gr.addColorStop(1, "rgba(14,8,6,0.45)");
    bctx.fillStyle = gr; bctx.fillRect(0, 0, LW, LH);
  };

  // ---------------------------------------------------------------- on the island
  // The house: a hale of pili-grass thatch, steep-roofed, on a platform of fitted stones; plaited lauhala walls
  // between koa posts; the door hung with a kapa curtain; two bowls of glowing ink on the step and a sign
  // carved with niho; ti plants either side.
  let ext = null;
  function bakeExterior() {
    const w = 112, h = 100, R = P(), [cv, c] = K.canvas(w, h);
    const img = Ruins.raster(w, h, (x, y) => {
      // the stone platform
      if (y >= h - 10) { if (x < 4 || x > w - 5) return 0; const row = y > h - 5 ? 1 : 0, bx = Math.floor((x + row * 6) / 12), lx = (x + row * 6) % 12; return pkc(y === h - 10 ? R.stone[4] : lx === 0 || y === h - 5 ? R.stone[1] : H2(bx, row, 3) > 0.5 ? R.stone[3] : R.stone[2]); }
      // walls of plaited lauhala between koa posts
      const wallTop = 50;
      if (y >= wallTop && y < h - 10 && x >= 12 && x < w - 12) {
        const post = (x - 12) % 22 < 3;
        if (post) return pkc((x - 12) % 22 === 0 ? R.koa[0] : R.koa[3]);
        const dx = x - w / 2; if (Math.abs(dx) < 11 && y > wallTop + 8) return pkc(Math.abs(dx) > 9 ? R.koa[1] : (y + (x >> 1)) % 5 === 0 ? R.kapa[3] : y < wallTop + 12 ? R.kapa[1] : R.kapa[2]);   // the curtained door
        const wd = ((x + y) >> 1) & 1, we = ((x - y + 200) >> 1) & 1;
        return pkc(wd ^ we ? R.lauhala[3] : R.lauhala[2]);
      }
      // the thatch: a steep roof of pili grass, layered in courses, eaves overhanging the walls
      const half = (y - 2) * 0.98 + 4;
      if (y >= 2 && y < wallTop + 4 && Math.abs(x - w / 2 + 0.5) < half && Math.abs(x - w / 2) < w / 2 - 2) {
        const course = Math.floor(y / 6), strand = H2(x, course, 9) * 3 | 0, sh = x > w / 2 ? 1 : 0;
        let col = [R.glyph[3], R.glyph[2], R.glyph[1]][Math.min(2, strand + sh)];
        if (y % 6 === 5) col = R.glyph[1]; if (y > wallTop) col = y === wallTop + 3 ? R.glyph[0] : R.glyph[1];
        if (Math.abs(Math.abs(x - w / 2 + 0.5) - half) < 1) col = R.glyph[0];
        if (y < 5) col = R.koa[2];                                                                 // the ridge pole
        return pkc(col);
      }
      return 0;
    }, true);
    c.drawImage(img, 0, 0);
    // a sign by the door: a koa board carved with niho
    const sx = w / 2 + 18, sy = 62; c.fillStyle = css(R.koa[0]); c.fillRect(sx, sy, 16, 10); c.fillStyle = css(R.koa[3]); c.fillRect(sx + 1, sy + 1, 14, 8);
    for (let k = 0; k < 4; k++) { c.fillStyle = css(R.obsidian[1]); for (let r = 0; r < 4; r++) c.fillRect(sx + 2 + k * 3 + (r > 1 ? 1 : 0), sy + 2 + r, r < 2 ? 3 - r : 1, 1); }
    return { img: cv, w, h };
  }
  N.islandObject = function (p) {
    const E2 = ext || (ext = bakeExterior()), x = p.x, y = p.y, R = P();
    return [{ x, y, kind: "kakau", draw(ctx, ox, oy, t, g) {
      ctx.drawImage(E2.img, Math.round(x - E2.w / 2 - ox), Math.round(y - E2.h - oy + 1));
      // two coconut bowls of glowing ink on the step, and ti by the door
      for (const sx of [-16, 16]) { const X = Math.round(x + sx - ox), Y = Math.round(y - 4 - oy); ctx.fillStyle = css(R.koa[1]); ctx.fillRect(X - 4, Y - 3, 9, 4); ctx.fillStyle = css(R.bio_teal[Math.sin(t * 2 + sx) > 0 ? 6 : 5]); ctx.fillRect(X - 3, Y - 3, 7, 1); if (g) Level.glowAt(g, X, Y - 3, 14, "92,226,200", 0.35); }
      for (const sx of [-48, 48]) for (let k = -2; k <= 2; k++) { const a = -Math.PI / 2 + k * 0.3 + (K.W ? K.W.x * 0.1 : 0) + Math.sin(t + k) * 0.04, len = 14 - Math.abs(k) * 2; for (let r = 0; r < len; r++) { ctx.fillStyle = css(r > len - 3 ? R.hibiscus[1] : (k & 1) ? R.palm[3] : R.palm[4]); ctx.fillRect(Math.round(x + sx + Math.cos(a) * r - ox), Math.round(y - 6 + Math.sin(a) * r - oy), 2, 1); } }
    } },
    { x: x - 34, y: y - 2, box: [x - 54, y - 44, x - 12, y], draw() {} }, { x: x + 34, y: y - 2, box: [x + 12, y - 44, x + 54, y], draw() {} }, { x, y: y - 30, box: [x - 12, y - 50, x + 12, y - 28], draw() {} }];
  };
  N.door = () => { const p = Gear.PLOTS.find((q) => q.id === "kakau"); return p && Gear.built("kakau") ? { x: p.x, y: p.y } : null; };
})();
