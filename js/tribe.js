// The tribe's champion, redrawn: MAKINI, the gourd-masked guard.
// The makini was a mask cut from a whole gourd, with eye holes and strips of kapa hanging behind; the name
// is tied to the warrior band that guarded a chief. Here he is a towering man under that mask, a crown of
// ti leaves on top and kapa streamers flying behind, the tribe's kākau (bands of shark-tooth triangles)
// across his chest, a red malo, and a lāʻau: a koa war club edged with shark teeth.
// Painted with Folk (js/folk.js): flat clusters of a few master-palette tones, inked, posed on a rig whose
// feet stay planted as he walks. His fighting (AI.brute, in enemies3.js) is unchanged: guard, hook, the
// overhead slam, the heaved slab, the charge.
(function () {
  const E = window.Enemies, F = window.Folk, TAU = Math.PI * 2;
  const W = 104, H = 104, FX = 52, FY = 96;
  const KEYS = ["lead", "rear", "club", "lean", "crouch", "up", "nod", "slab", "angry", "spread"];
  E.STATS.brute.barY = 80;
  function pose(e, t, dt, G) {
    const st = e.state, u = e.st || 0, mv = G.mv, sw = Math.sin(G.ph) * mv, charge = st === "charge";
    const T = { lead: [15 + sw * 5, -20], rear: [-13 - sw * 5, -21], club: 1.45 + sw * 0.15, lean: 0, crouch: 0, up: 0, nod: 0, slab: 0, angry: 0, spread: 0, k: 12 };
    if (!mv) { const br = Math.sin(t * 1.7 + (e.ph || 0)); T.lead = [15, -20 + br * 0.6]; T.rear = [-13, -21 + br * 0.6]; T.up = br * 0.5; T.club = 1.5; }
    if (st === "guard") { T.lead = [11, -36]; T.rear = [8, -29]; T.club = -1.15; T.crouch = 2; T.k = 22; T.angry = 0.5; }
    else if (st === "windHook") { const w = Math.min(1, u / 0.5); T.lead = [-10 * w + 12 * (1 - w), -38 * w - 22 * (1 - w)]; T.rear = [12, -27]; T.club = -1.5 - 1.2 * w; T.lean = -0.08 * w; T.angry = 1; T.k = 12; }
    else if (st === "hook") { const w = Math.min(1, u / 0.13); T.lead = [-10 + 34 * w, -38 + 16 * w]; T.rear = [2, -26]; T.club = -2.7 + 3.2 * w; T.lean = 0.14 * w; T.angry = 1; T.k = 34; }
    else if (st === "windSlam") { const w = Math.min(1, u / 0.6); T.lead = [3, -42 - 20 * w]; T.rear = [-1, -40 - 20 * w]; T.club = -1.5 - 1.4 * w; T.up = 3 * w; T.lean = -0.1 * w; T.angry = 1; T.k = 14; }
    else if (st === "slam") { const hit = Math.max(0, 1 - u / 0.2); T.lead = [20, -13]; T.rear = [15, -14]; T.club = 0.95; T.crouch = 7 * (0.4 + 0.6 * hit); T.lean = 0.34; T.spread = 3; T.angry = 1; T.k = hit > 0.5 ? 34 : 9; }
    else if (st === "windToss") { const w = Math.min(1, u / 0.4); T.lead = [13, -36]; T.rear = [-3, -36 - 26 * w]; T.club = -1.35; T.slab = w; T.up = 3 * w; T.lean = -0.12 * w; T.angry = 1; T.k = 11; }
    else if (st === "toss") { const w = Math.max(0, 1 - u / 0.25); T.lead = [14, -30]; T.rear = [24, -36 + 8 * (1 - w)]; T.club = -1.0; T.slab = 0; T.lean = 0.2 * w; T.angry = 1; T.k = 30; }
    else if (st === "windCharge") { const w = Math.min(1, u / 0.5); T.lead = [18, -28]; T.rear = [7, -27]; T.club = 0.06; T.lean = 0.24 * w; T.crouch = 3 * w; T.nod = 2 * w; T.angry = 1; T.k = 12; }
    else if (charge) { T.lead = [20 + sw * 2, -28]; T.rear = [9 + sw * 2, -27]; T.club = 0.02; T.lean = 0.32; T.crouch = 2; T.nod = 2; T.angry = 1; T.k = 20; }
    else if (st === "skid") { T.lean = -0.16; T.crouch = 2.5; T.lead = [16, -26]; T.rear = [-2, -24]; T.club = 0.5; T.angry = 0.6; }
    else if (st === "stagger") { const w = Math.sin(t * 7); T.lean = -0.12 + w * 0.06; T.lead = [14 + w * 3, -17]; T.rear = [-12 + w * 3, -18]; T.club = 1.9; T.nod = -1 + w; T.k = 8; }
    const P = e._bp || (e._bp = F.clone(T, KEYS));
    F.ease(P, T, 1 - Math.exp(-T.k * dt), KEYS);
    return P;
  }
  function paint(e, B, t, P, G, f) {
    const SK = F.ramp("skin"), GL = F.ramp("glyph"), KP = F.ramp("kapa"), KO = F.ramp("koa"), FE = F.ramp("fern"), OB = F.ramp("obsidian"), U = F.ramp("sun"), RU = F.ramp("ruin"), LH = F.ramp("lauhala");
    const feet = F.feet(G, 1, e.state === "charge" ? 24 : 15, 6 + P.spread, e.state === "charge" ? 5 : 3.2);
    if (e.state === "windCharge") { feet[0].x += 2 + Math.sin(t * 16) * 3; feet[0].lift = Math.max(0, Math.sin(t * 16)) * 2.5; }
    const bob = -Math.abs(Math.sin(G.ph)) * 1.6 * G.mv, hipY = -17 + bob + P.crouch - P.up * 0.3;
    // facing-right space: X(lx, ly) shears the upper body by the lean
    const X = (lx, ly) => FX + lx + (ly < hipY ? P.lean * (hipY - ly) : 0), Y = (ly) => FY + ly;
    const chestY = hipY - 15 - P.up, shY = hipY - 21 - P.up, headY = hipY - 33 - P.up + P.nod;
    const sL = [X(11, shY), Y(shY)], sR = [X(-10, shY - 1), Y(shY - 1)];
    const hand = (h) => [X(h[0], h[1] + bob * 0.5) , Y(h[1] + bob * 0.5)];
    const hL = hand(P.lead), hR = hand(P.rear);
    // --- behind: the kapa streamers from the back of the mask, flying back as he moves
    const speed = Math.min(1, G.mv * (e.state === "charge" ? 1.6 : 0.8)), hx = X(0, headY), hy = Y(headY);
    for (let k = 0; k < 5; k++) {
      const len = 17 + (k % 3) * 4, c = k % 2 ? KP[3] : KP[2], cd = k % 2 ? LH[2] : KP[1];
      let px = hx - 7 + k * 0.6, py = hy - 5 + k * 2.2;
      for (let j = 0; j < len; j++) {
        const a = Math.PI / 2 + 0.35 + speed * 0.9 + Math.sin(t * 5 + k * 1.7 - j * 0.35) * (0.12 + speed * 0.18);
        px -= Math.cos(a) > 0 ? Math.cos(a) * 0.4 : -Math.cos(a); py += Math.sin(a);
        F.put(B, px, py, F.INK); F.put(B, px - 1, py, F.INK); F.put(B, px, py + 1, F.INK);
      }
      px = hx - 7 + k * 0.6; py = hy - 5 + k * 2.2;
      for (let j = 0; j < len; j++) {
        const a = Math.PI / 2 + 0.35 + speed * 0.9 + Math.sin(t * 5 + k * 1.7 - j * 0.35) * (0.12 + speed * 0.18);
        px -= Math.cos(a) > 0 ? Math.cos(a) * 0.4 : -Math.cos(a); py += Math.sin(a);
        F.put(B, px, py, j % 6 === 5 ? cd : c);
      }
    }
    const clubBehind = Math.cos(P.club) < -0.25 || (Math.sin(P.club) < -0.85 && e.state !== "guard");
    // --- the rear arm (behind the body)
    const arm = (s, h, near) => {
      const [ex, ey, hx2, hy2] = F.ik(s[0], s[1], h[0], h[1], 10, 10, 1);
      F.limb(B, [[s[0], s[1]], [ex, ey], [hx2, hy2]], [5.2, 4.3, 3.6], SK, near ? 2 : 1);
      // a band of cord round the upper arm, and the kākau ring on the forearm
      const mx = s[0] + (ex - s[0]) * 0.55, my = s[1] + (ey - s[1]) * 0.55, ax = ey - s[1], ay = -(ex - s[0]), al = Math.hypot(ax, ay) || 1;
      for (let i = -5; i <= 5; i++) { F.put(B, mx + (ax / al) * i * 0.9, my + (ay / al) * i * 0.9, F.get(B, mx + (ax / al) * i * 0.9, my + (ay / al) * i * 0.9) === F.INK ? F.INK : KO[1]); }
      const fx2 = ex + (hx2 - ex) * 0.4, fy2 = ey + (hy2 - ey) * 0.4, bx = hy2 - ey, by = -(hx2 - ex), bl = Math.hypot(bx, by) || 1;
      for (let i = -3; i <= 3; i++) if (i % 2 === 0) F.put(B, fx2 + (bx / bl) * i, fy2 + (by / bl) * i, OB[1]);
      return [hx2, hy2];
    };
    const club = (h) => {
      // the lāʻau: a koa shaft wrapped at the grip, widening to a paddle edged with shark teeth
      const ca = Math.cos(P.club), sa = Math.sin(P.club), x0 = h[0] - ca * 5, y0 = h[1] - sa * 5, x1 = h[0] + ca * 30, y1 = h[1] + sa * 30;
      F.cap(B, x0, y0, h[0] + ca * 12, h[1] + sa * 12, 1.6, 1.8, KO, 3);
      F.cap(B, h[0] + ca * 11, h[1] + sa * 11, x1, y1, 2.0, 3.8, KO, 3);
      for (let k = 0; k < 4; k++) F.put(B, h[0] + ca * (k * 2 - 3), h[1] + sa * (k * 2 - 3), LH[1]);
      for (let s = 15; s <= 30; s += 3) {
        const r = 2 + (s - 11) * 0.095, cx = h[0] + ca * s, cy = h[1] + sa * s;
        for (const sd of [-1, 1]) { const tx = cx - sa * sd * (r + 1.6), ty = cy + ca * sd * (r + 1.6); F.put(B, tx, ty, KP[3]); F.put(B, cx - sa * sd * (r + 0.6), cy + ca * sd * (r + 0.6), KP[3]); F.put(B, tx - sa * sd, ty + ca * sd, F.INK); }
      }
      F.put(B, x1, y1, KO[5]);
    };
    if (clubBehind) club(hL);
    const rh = arm(sR, hR, false);
    F.ell(B, rh[0], rh[1], 3.8, 3.6, SK, 1);
    // the slab he has torn up, held over his head
    if (P.slab > 0.05) { const sx = rh[0], sy = rh[1] - 5 * P.slab; F.poly(B, [[sx - 10, sy - 6], [sx + 9, sy - 8], [sx + 11, sy + 1], [sx - 9, sy + 3]], (x, y) => (y < sy - 4 ? RU[5] : x > sx + 6 ? RU[2] : RU[3]), F.INK); F.line(B, sx - 6, sy - 2, sx + 2, sy - 3, RU[1]); }
    // --- legs (rear, then front): thigh, shin, a broad bare foot
    for (const i of [1, 0]) {
      const ft = feet[i], hx2 = X(i === 0 ? 5 : -5, hipY), hy2 = Y(hipY), ax2 = FX + ft.x, ay2 = FY + ft.y - ft.lift - 2;
      const [kx, ky] = F.ik(hx2, hy2, ax2, ay2, 9, 9, -1);
      F.limb(B, [[hx2, hy2], [kx, ky], [ax2, ay2]], [5.6, 4.6, 3.4], SK, i ? 1 : 2);
      F.ell(B, ax2 + 2, ay2 + 1.5, 4.4, 2.2, SK, i ? 1 : 2, { hi: 2 });
    }
    // --- the body: a deep barrel of a chest over a heavy belly, shoulders like boulders
    F.ell(B, X(0.5, chestY + 4), Y(chestY + 4), 15, 15, SK, 2);
    F.ell(B, sR[0] + 2, sR[1] + 2, 5.5, 5, SK, 1, { ink: false });
    // the line under the chest and the near pectoral's shade
    for (let x = -8; x <= 12; x++) { const yy = chestY + 6 + Math.round(Math.abs(x - 2) * 0.12); F.put(B, X(x, yy), Y(yy), SK[1]); }
    // kākau: a band of shark-tooth triangles from the near shoulder across the chest, and a row over the belly
    const cx0 = X(0, chestY), cy0 = Y(chestY);
    for (let y = -10; y <= 10; y++) for (let x = -14; x <= 14; x++) {
      const px = cx0 + x, py = cy0 + y, c = F.get(B, px, py); if (!c || c === F.INK) continue;
      const band = x * 0.62 + y + 3; if (band < -3 || band > 1) continue;
      const along = Math.round(x * 0.85 - y * 0.5), row = Math.round(band + 3);
      if (((along % 4) + 4) % 4 < row) F.put(B, px, py, OB[1]);
    }
    for (let x = -9; x <= 10; x++) { const px = X(x, hipY - 4), py = Y(hipY - 4); if (F.get(B, px, py) && F.get(B, px, py) !== F.INK && ((x + 20) % 3) !== 2) F.put(B, px, py - ((x + 20) % 3 === 1 ? 1 : 0), OB[1]); }
    // the malo: a cord belt and a red loin cloth, its flap swinging with his stride
    for (let x = -12; x <= 12; x++) { F.put(B, X(x, hipY), Y(hipY) - 1, KO[1]); F.put(B, X(x, hipY), Y(hipY), x % 3 ? KO[2] : KO[1]); }
    const fl0 = Math.sin(G.ph) * G.mv * 2;
    F.poly(B, [[X(-11, hipY), Y(hipY + 1)], [X(12, hipY), Y(hipY + 1)], [X(10, hipY), Y(hipY + 5)], [X(-10, hipY), Y(hipY + 5)]], KP[1], F.INK);
    F.poly(B, [[X(2, hipY), Y(hipY + 2)], [X(9, hipY), Y(hipY + 2)], [X(8 + fl0, hipY), Y(hipY + 12)], [X(3 + fl0, hipY), Y(hipY + 12)]], (x, y) => (y > Y(hipY + 10) ? KP[3] : x < X(5, hipY) + fl0 * ((y - Y(hipY)) / 12) ? KP[2] : KP[1]), F.INK);
    // --- the mask: a whole gourd over his head and shoulders, ribbed, cut with eye holes and a grim mouth
    F.ell(B, sL[0] - 2, sL[1] + 2, 6, 5.5, SK, 2, { ink: false });
    const gx = X(1, headY), gy = Y(headY);
    // an old, smoke-dark gourd: broad at the jaw, narrowing to the stem
    F.ell(B, gx, gy + 2, 11.5, 10.5, GL, 2);
    F.ell(B, gx - 0.5, gy - 5, 8.5, 8, GL, 2, { ink: false });
    for (const rx of [-6, 0, 6]) for (let y = -11; y <= 11; y++) { const w = y < -3 ? 0.75 : 1, xx = gx + rx * w * Math.sqrt(Math.max(0, 1 - ((y - 1) / 12.5) ** 2)) * 1.1, c = F.get(B, xx, gy + y); if (c && c !== F.INK) F.put(B, xx, gy + y, rx > 0 ? GL[1] : GL[0]); }
    // a fringe of kapa strips round the rim of the mask, over the shoulders
    for (let x = -11; x <= 11; x += 2) { const yy = gy + 12 - Math.round(Math.abs(x) * 0.25); F.line(B, gx + x, yy - 1, gx + x + Math.sin(t * 4 + x) * 0.6, yy + 3, x % 4 ? KP[3] : LH[2]); }
    // the stem, then a crown of ti leaves sprung from it
    F.cap(B, gx - 1, gy - 12, gx - 2, gy - 15, 1.6, 1.2, KO, 2);
    // a crest of red ti leaves swept back from the stem, a black frigate-bird plume standing in the middle
    const HB = F.ramp("hibiscus");
    for (let k = 0; k < 4; k++) {
      const a = -Math.PI / 2 - 1.15 + k * 0.3 + Math.sin(t * 2.2 + k) * 0.05 - speed * 0.35, len = 13 + (k === 1 ? 4 : k === 2 ? 2 : 0), bx = gx - 2, by = gy - 14;
      F.poly(B, [[bx, by], [bx + Math.cos(a - 0.2) * len * 0.5, by + Math.sin(a - 0.2) * len * 0.5], [bx + Math.cos(a) * len, by + Math.sin(a) * len], [bx + Math.cos(a + 0.2) * len * 0.5, by + Math.sin(a + 0.2) * len * 0.5]], (x, y) => (Math.abs((x - bx) * Math.sin(a) - (y - by) * Math.cos(a)) < 0.6 ? HB[1] : k % 2 ? HB[3] : HB[2]), F.INK);
    }
    { const a = -Math.PI / 2 - 0.25 - speed * 0.4 + Math.sin(t * 3) * 0.06; F.limb(B, [[gx - 2, gy - 14], [gx - 2 + Math.cos(a) * 8, gy - 14 + Math.sin(a) * 8], [gx - 2 + Math.cos(a - 0.3) * 13, gy - 14 + Math.sin(a - 0.3) * 13]], [1.2, 1.6, 0.6], OB, 3); }
    // eye holes cut toward his facing (dark, and lit from inside when he means to strike), and the mouth
    const glow = P.angry > 0.5 && (Math.sin(t * 14) > -0.6), eyeC = glow ? U[4] : OB[0], eyeC2 = glow ? U[5] : OB[0];
    for (const ex of [1, 6]) { F.rect(B, gx + ex - 1, gy - 3, 4, 3, F.INK); F.rect(B, gx + ex, gy - 2, 2, 1, eyeC); F.put(B, gx + ex + (glow ? 1 : 0), gy - 2, eyeC2); }
    F.rect(B, gx + 1, gy + 4, 8, 3, F.INK); F.rect(B, gx + 2, gy + 5, 6, 1, OB[1]);
    for (let k = 0; k < 3; k++) F.put(B, gx + 3 + k * 2, gy + 4, KP[3]);
    F.line(B, gx + 4, gy - 4, gx + 4, gy + 2, GL[1]);
    // --- the near arm, and the club in his hand
    const lh = arm(sL, hL, true);
    if (!clubBehind) club(hL);
    F.ell(B, lh[0], lh[1], 4, 3.8, SK, 2);
    F.line(B, lh[0] - 2, lh[1] - 1, lh[0] + 2, lh[1] - 1, SK[1]);
  }
  E.DRAW.brute = function (e, ctx, ox, oy, t, g, introY, fl) {
    const B = e._fb || (e._fb = F.buf(W, H)), dt = F.dtOf(e, t), G = F.gait(e, dt, e.state === "charge" ? 24 : 15);
    const P = pose(e, t, dt, G), x = e.x - ox, y = e.y - oy + introY, f = e.face || 1;
    F.shadow(ctx, x, y, 20, 5);
    F.figure(e, ctx, x, y, B, FX, FY, f, fl, (B2) => paint(e, B2, t, P, G, f));
    // the swing: a smear of light along the club's arc for a frame or two
    if (e.state === "hook" && e.st < 0.16) {
      const a0 = -2.4, a1 = -2.4 + (e.st / 0.13) * 3.1;
      for (let k = 0; k < 18; k++) { const a = a0 + ((a1 - a0) * k) / 17, r = 40; ctx.fillStyle = k > 12 ? "#fff6c8" : "rgba(255,240,200,0.55)"; ctx.fillRect(Math.round(x + f * (Math.cos(a) * r + 10)), Math.round(y - 26 + Math.sin(a) * r * 0.7), 2, 2); }
    }
    if (e.state === "windCharge" || e.state === "windSlam" || e.state === "windToss" || e.state === "windHook") E.lib.telegraph(ctx, x, y - 84, t);
  };

  // ================================================================== the KAHUNA, redrawn and rearmed
  // The tribe's priest: an old man in white kapa (the priests' colour), a kīhei knotted over one shoulder and
  // a hem stamped with red triangles, a lei niho palaoa (the hooked whale-tooth pendant on braided cords) on
  // his chest, white clay on his face and a white topknot. He carries a kāhili, the feathered standard of
  // rank: a banded staff crowned with a drum of yellow and red feathers. His magic is the sun's:
  //   - the ward: a ring of light round a fighter of his tribe that turns three blows;
  //   - SUNFALL: he raises the kāhili and calls down pillars of light where you stand, one after another;
  //   - FEATHER STORM: the kāhili spins over his head and lets go two spiral arms of burning feathers;
  //   - SUN-LANCE: he levels the kāhili and a beam sweeps across the ground in an arc;
  //   - get close and he is gone in a whirl of feathers, throwing a fan of them as he comes back.
  const ST = E.STATS, AI = E.AI, L0 = E.lib, { rnd, dist, angDiff, tryMove, telegraph } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  ST.kahuna = { hp: 96, r: 8, mat: "flesh", kb: 90, barY: 60, colors: [PAL.css(PAL.R.kapa[3]), PAL.css(PAL.R.sun[4]), PAL.css(PAL.R.hibiscus[2])] };
  E.SETUP.kahuna = (e) => { e.cd = rnd(1.2, 2); e.wardCd = rnd(1, 3); e.blinkCd = 0; e.spin = 0; };
  const tribeOf = (e, live) => live.filter((q) => q !== e && !q.dead && q.tribe && q.tribe === e.tribe && q.type !== "kahuna");
  const feathers = (e, n, col) => { for (let k = 0; k < n; k++) Combat.addPart({ x: e.x + rnd(-9, 9), y: e.y - rnd(4, 40), vx: rnd(-50, 50), vy: rnd(-60, -10), g: 40, life: rnd(0.5, 0.9), col: col || (k % 3 ? "#fcd460" : "#f74545"), size: k % 4 ? 1 : 2, kind: "debris" }); };
  const okSpot = (x, y) => !Level.solidAt(x, y) && Level.walkable(x, y) && !Level.solidAt(x - 7, y) && !Level.solidAt(x + 7, y);
  AI.kahuna = function (e, dt, t, P, L, api, d, live) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x), allies = tribeOf(e, live || []);
    e.cd -= dt; e.wardCd -= dt; e.blinkCd -= dt; e.moving = false;
    if (e.state !== "lance") e.face = Math.cos(toP) >= 0 ? 1 : -1;
    for (const q of allies) if (q.ward && (q.ward.hits <= 0 || t > q.ward.until)) q.ward = null;
    if (e.state === "gone") {
      if (e.st > 0.5) {
        e.x = e.blinkTo[0]; e.y = e.blinkTo[1]; e.state = "appear"; e.st = 0; e.untouchable = false; feathers(e, 18);
        // he comes back throwing: a fan of three feathers
        const a0 = Math.atan2(P.y - 10 - (e.y - 26), P.x - e.x);
        for (let k = -1; k <= 1; k++) L.shots.push({ kind: "kfeather", x: e.x, y: e.y - 26, vx: Math.cos(a0 + k * 0.22) * 150, vy: Math.sin(a0 + k * 0.22) * 150, t: 0, life: 2, r: 6, dmg: 1 });
        sfx(api, "skullCast");
      }
      return;
    }
    if (e.state === "appear") { if (e.st > 0.35) { e.state = "keep"; e.st = 0; } return; }
    if (e.state === "idle" || e.state === "keep") {
      e.state = "keep";
      const want = allies.length ? 150 : 120, rad = d > want + 20 ? 1 : d < want - 20 ? -1 : 0, a = toP + (rad === 0 ? (Math.PI / 2) * (Math.sin(t * 0.6 + e.seed) > 0 ? 1 : -1) : rad < 0 ? Math.PI : 0);
      e.moving = tryMove(e, Math.cos(a) * 50 * dt, Math.sin(a) * 50 * dt);
      if (d < 54 && e.blinkCd <= 0) {
        let best = null; for (let k = 0; k < 20; k++) { const aa = toP + Math.PI + rnd(-1.3, 1.3), rr = rnd(120, 175), nx = P.x + Math.cos(aa) * rr, ny = P.y + Math.sin(aa) * rr * 0.8; if (okSpot(nx, ny)) { best = [nx, ny]; break; } }
        if (best) { e.state = "gone"; e.st = 0; e.blinkTo = best; e.blinkCd = 3.2; e.untouchable = true; sfx(api, "blink"); feathers(e, 22); return; }
      }
      const hurt = allies.filter((q) => dist(q, e) < 240 && !(q.ward && q.ward.hits > 0 && t < q.ward.until)).sort((a2, b2) => dist(a2, P) - dist(b2, P))[0];
      if (hurt && e.wardCd <= 0) { e.state = "chant"; e.st = 0; e.wardOn = hurt; sfx(api, "chant"); return; }
      if (e.cd <= 0 && d < 260 && Level.sight(e.x, e.y - 20, P.x, P.y - 10)) {
        const r = Math.random();
        if (r < 0.4 || d > 190) { e.state = "windSun"; e.st = 0; sfx(api, "chant"); }
        else if (r < 0.72) { e.state = "windStorm"; e.st = 0; sfx(api, "skullCast"); }
        else { e.state = "windLance"; e.st = 0; e.aim = toP; e.sweep = Math.random() < 0.5 ? 1 : -1; sfx(api, "inhale"); }
      }
    } else if (e.state === "chant") {
      if (!e.wardOn || e.wardOn.dead) { e.state = "keep"; e.st = 0; e.wardCd = 1; return; }
      if (e.st > 0.75) {
        const q = e.wardOn; q.ward = { hits: 3, until: t + 7, t0: t };
        if (!q._warded) { const orig = q.blocks; q._warded = 1; q.blocks = function (ang) { if (this.ward && this.ward.hits > 0) { if (Combat.clock - (this.ward.lastT || -9) < 0.05) return true; this.ward.hits--; this.ward.lastT = Combat.clock; return true; } return orig ? orig.call(this, ang) : false; }; }
        e.state = "keep"; e.st = 0; e.wardCd = rnd(6, 8); sfx(api, "wardUp");
      }
    } else if (e.state === "windSun") {
      if (e.st > 0.7) { e.state = "sunfall"; e.st = 0; e.calls = 0; e.callN = allies.length ? 3 : 5; }
    } else if (e.state === "sunfall") {
      // a pillar where you are now (and a little ahead of where you're going), every 0.36s
      if (e.st > e.calls * 0.36) {
        const lead = 0.3 + e.calls * 0.05;
        L.fx.push({ kind: "sunpillar", x: P.x + (P.vx || 0) * lead, y: P.y + (P.vy || 0) * lead, t: 0, dur: 1.05, R: 17, dmg: 2 });
        e.calls++; sfx(api, "wardUp");
      }
      if (e.calls >= e.callN && e.st > e.callN * 0.36 + 0.3) { e.state = "keep"; e.st = 0; e.cd = rnd(3, 4); }
    } else if (e.state === "windStorm") {
      e.spin += dt * (4 + e.st * 14);
      if (e.st > 0.75) { e.state = "storm"; e.st = 0; e.emit = 0; }
    } else if (e.state === "storm") {
      e.spin += dt * 16;
      e.emit -= dt;
      if (e.emit <= 0) {
        e.emit = 0.075;
        for (let arm = 0; arm < 2; arm++) { const a = e.spin * 0.35 + arm * Math.PI; L.shots.push({ kind: "kfeather", x: e.x + Math.cos(a) * 10, y: e.y - 30 + Math.sin(a) * 6, vx: Math.cos(a) * 82, vy: Math.sin(a) * 82 * 0.85, t: 0, life: 2.8, r: 6, dmg: 1 }); }
      }
      if (e.st > 1.35) { e.state = "keep"; e.st = 0; e.cd = rnd(3.2, 4.2); }
    } else if (e.state === "windLance") {
      if (e.st < 0.45) e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 5);
      e.face = Math.cos(e.aim) >= 0 ? 1 : -1;
      if (e.st > 0.65) {
        const a0 = e.aim - e.sweep * 0.75;
        L.fx.push({ kind: "sunlance", x: e.x + e.face * 14, y: e.y - 2, x2: e.x + e.face * 14 + Math.cos(a0) * 10, y2: e.y - 2 + Math.sin(a0) * 10, t: 0, dur: 1.0, R: 190 * e.sweep, dmg: 2 });
        e.state = "lance"; e.st = 0; sfx(api, "spikes");
      }
    } else if (e.state === "lance") { if (e.st > 1.1) { e.state = "keep"; e.st = 0; e.cd = rnd(2.6, 3.6); } }
  };
  // ---- his magic on the ground
  E.FX.sunpillar = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.68 || r.t > 0.86) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(r.dmg || 2, r.x, r.y, "sunfall")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const X = Math.round(r.x - ox), Y = Math.round(r.y - oy), U = PAL.R.sun, c = PAL.css;
      if (r.t < 0.7) {
        // the mark: a ring of light closing on the spot, a kapu sign turning inside it
        const u = r.t / 0.7, rad = r.R * (1.9 - 0.9 * u);
        for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2 + t * 2; ctx.fillStyle = c(k % 3 ? U[4] : U[6]); ctx.globalAlpha = 0.4 + 0.6 * u; ctx.fillRect(Math.round(X + Math.cos(a) * rad), Math.round(Y + Math.sin(a) * rad * 0.62), 1, 1); }
        for (let k = 0; k < 4; k++) { const a = k * 1.5708 - t * 3; for (let s = 2; s < rad * 0.8; s += 1.5) { ctx.fillStyle = c(U[3]); ctx.fillRect(Math.round(X + Math.cos(a) * s), Math.round(Y + Math.sin(a) * s * 0.62), 1, 1); } }
        ctx.globalAlpha = 0.18 + u * 0.25; ctx.fillStyle = c(U[5]); ctx.beginPath(); ctx.ellipse(X, Y, rad * 0.8, rad * 0.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        // a thread of light already falling
        if (u > 0.6) { ctx.fillStyle = c(U[6]); ctx.fillRect(X, Y - 220, 1, 220); }
        return;
      }
      // the pillar: a column of sunlight from the sky, white at its heart, thinning as it fades
      const v = (r.t - 0.7) / (r.dur - 0.7), w = Math.max(1, Math.round(r.R * 0.9 * (1 - v * 0.8)));
      ctx.globalAlpha = 1 - v * 0.7;
      ctx.fillStyle = c(U[3]); ctx.fillRect(X - w - 2, Y - 260, w * 2 + 5, 260);
      ctx.fillStyle = c(U[5]); ctx.fillRect(X - w, Y - 260, w * 2 + 1, 260);
      ctx.fillStyle = c(U[6]); ctx.fillRect(X - Math.round(w / 2), Y - 260, w + 1, 260);
      ctx.globalAlpha = 1;
      // where it strikes: a burst and a ring of scorched light
      for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2, rr = r.R * (0.8 + v * 1.4); ctx.fillStyle = c(k % 2 ? U[6] : U[4]); ctx.fillRect(Math.round(X + Math.cos(a) * rr), Math.round(Y + Math.sin(a) * rr * 0.6), 2, 1); }
      if (r.t < 0.78 && !r.shook) { r.shook = 1; Combat.shake = Math.min(1, Combat.shake + 0.12); }
    },
  };
  E.FX.sunlance = {
    // a beam from the kāhili sweeping across the ground: from angle a0 (toward x2,y2) through R/|R| * 1.5 rad
    geo(r) { const a0 = Math.atan2(r.y2 - r.y, r.x2 - r.x), sw = Math.sign(r.R) || 1, len = Math.abs(r.R), u = Math.max(0, Math.min(1, (r.t - 0.12) / (r.dur - 0.3))); return { a: a0 + sw * 1.5 * (u * u * (3 - 2 * u)), len, u }; },
    hit(r, q, t, key) {
      r.hitT = r.hitT || {}; if (r.t < 0.12 || r.t > r.dur - 0.15 || t - (r.hitT[key] ?? -9) < 0.5) return;
      const G = E.FX.sunlance.geo(r), dx = Math.cos(G.a), dy = Math.sin(G.a) * 0.8, px = q.x - r.x, py = q.y - 6 - r.y, along = px * dx + py * dy;
      if (along < 0 || along > G.len) return;
      if (Math.abs(px * -dy + py * dx) < 9 && q._api.hurt(r.dmg || 2, r.x, r.y, "sun-lance")) r.hitT[key] = t;
    },
    draw(ctx, r, ox, oy, t) {
      const G = E.FX.sunlance.geo(r), U = PAL.R.sun, c = PAL.css, X = r.x - ox, Y = r.y - oy - 4, dx = Math.cos(G.a), dy = Math.sin(G.a) * 0.8;
      const fade = Math.min(1, r.t / 0.12, (r.dur - r.t) / 0.2), len = G.len * Math.min(1, r.t / 0.15);
      ctx.globalAlpha = Math.max(0, fade);
      for (let s = 0; s < len; s += 1) {
        const x = Math.round(X + dx * s), y = Math.round(Y + dy * s), wob = Math.sin(s * 0.3 - t * 30) > 0.6 ? 1 : 0;
        ctx.fillStyle = c(U[3]); ctx.fillRect(x - 1, y - 2 - wob, 3, 5 + wob * 2);
        ctx.fillStyle = c(U[5]); ctx.fillRect(x, y - 1, 1, 3);
        ctx.fillStyle = c(U[6]); ctx.fillRect(x, y, 1, 1);
      }
      // the end of the beam scorches the ground and throws sparks
      const ex = Math.round(X + dx * len), ey = Math.round(Y + dy * len);
      for (let k = 0; k < 6; k++) { ctx.fillStyle = c(k % 2 ? U[6] : U[4]); ctx.fillRect(ex + Math.round(Math.sin(t * 40 + k * 2) * 4), ey + Math.round(Math.cos(t * 33 + k) * 3), 2, 2); }
      ctx.globalAlpha = 1;
    },
  };
  // a burning feather: a quill of light with a gold vane, pointing the way it flies
  E.SHOT_DRAW.kfeather = (ctx, s, x, y) => {
    const a = Math.atan2(s.vy || 0, s.vx || 1), ca = Math.cos(a), sa = Math.sin(a), U = PAL.R.sun, HB = PAL.R.hibiscus, c = PAL.css;
    for (let k = 1; k < 5; k++) { ctx.globalAlpha = 0.5 - k * 0.1; ctx.fillStyle = c(U[4]); ctx.fillRect(Math.round(x - ca * k * 3), Math.round(y - sa * k * 3), 1, 1); }
    ctx.globalAlpha = 1;
    for (let k = -4; k <= 4; k++) {
      const px = Math.round(x + ca * k), py = Math.round(y + sa * k), w = k > 2 ? 0 : k < -2 ? 1 : 2;
      ctx.fillStyle = c(PAL.INK); ctx.fillRect(px - Math.round(sa * (w + 1)), py + Math.round(ca * (w + 1)), 1, 1); ctx.fillRect(px + Math.round(sa * (w + 1)), py - Math.round(ca * (w + 1)), 1, 1);
      for (let j = -w; j <= w; j++) { ctx.fillStyle = c(j === 0 ? U[6] : k < -1 ? HB[3] : U[4]); ctx.fillRect(px - Math.round(sa * j), py + Math.round(ca * j), 1, 1); }
    }
  };
  // ---- how he is drawn
  const KW = 124, KH = 112, KFX = 62, KFY = 104;
  const KKEYS = ["stH", "stA", "rH", "lean", "crouch", "glow", "lift"];
  function kPose(e, t, dt, G) {
    const st = e.state, u = e.st || 0, sw = Math.sin(G.ph) * G.mv;
    const T = { stH: [12 + sw * 2, -27], stA: -1.42, rH: [-9 - sw * 3, -24], lean: 0, crouch: 0, glow: 0, lift: 0, k: 10 };
    if (!G.mv) { const br = Math.sin(t * 1.5 + (e.seed || 0)); T.stH = [12, -27 + br * 0.5]; T.rH = [-9, -24 + br * 0.5]; }
    if (st === "chant") { T.rH = [8, -50 + Math.sin(t * 12) * 1.5]; T.stA = -1.5 + Math.sin(t * 10) * 0.08; T.glow = 1; T.k = 14; }
    else if (st === "windSun") { const w = Math.min(1, u / 0.5); T.stH = [8, -30 - 26 * w]; T.rH = [3, -34 - 22 * w]; T.stA = -1.57; T.lean = -0.12 * w; T.glow = w; T.lift = 2 * w; T.k = 12; }
    else if (st === "sunfall") { const pump = Math.max(0, 1 - ((u % 0.36) / 0.36) * 3); T.stH = [12, -50 + pump * 12]; T.rH = [2, -55 + pump * 10]; T.stA = -1.57 + pump * 0.3; T.glow = 1; T.lean = -0.08 + pump * 0.1; T.k = 26; }
    else if (st === "windStorm" || st === "storm") { T.stH = [4, -54]; T.rH = [-2, -50]; T.stA = e.spin || 0; T.glow = 1; T.lift = st === "storm" ? 3 : 1; T.k = 30; }
    else if (st === "windLance") { const w = Math.min(1, u / 0.5); T.stH = [8 - 10 * w, -32]; T.rH = [-4 - 10 * w, -30]; T.stA = -1.4 - 1.3 * w; T.lean = -0.1 * w; T.crouch = 2 * w; T.glow = w; T.k = 12; }
    else if (st === "lance") { T.stH = [22, -24]; T.rH = [12, -24]; T.stA = 0; T.lean = 0.14; T.crouch = 2; T.glow = 1; T.k = 28; }
    else if (st === "appear") { T.stH = [10, -40]; T.rH = [-10, -40]; T.stA = -1.9; T.lift = 2; T.k = 20; }
    const P = e._kp || (e._kp = F.clone(T, KKEYS));
    // the staff angle wraps while it spins: ease along the short way round
    if (st === "storm" || st === "windStorm") P.stA = T.stA; else P.stA += angDiff(T.stA, P.stA) * (1 - Math.exp(-T.k * dt));
    F.ease(P, T, 1 - Math.exp(-T.k * dt), KKEYS.filter((q) => q !== "stA"));
    return P;
  }
  function kPaint(e, B, t, P, G) {
    const SK = F.ramp("skin"), KP = F.ramp("kapa"), KO = F.ramp("koa"), U = F.ramp("sun"), HB = F.ramp("hibiscus"), OB = F.ramp("obsidian"), STN = F.ramp("stone"), LH = F.ramp("lauhala");
    const CR = [PAL.pk([150, 128, 110]), PAL.pk([186, 168, 146]), PAL.pk([214, 200, 176]), KP[3], PAL.pk([246, 240, 224])];   // white kapa: shade to light
    const feet = F.feet(G, 1, 12, 3.5, 2.5), bob = -Math.abs(Math.sin(G.ph)) * 1 * G.mv, hipY = -15 + bob + P.crouch - P.lift;
    const X = (lx, ly) => KFX + lx + (ly < hipY ? P.lean * (hipY - ly) : 0), Y = (ly) => KFY + ly;
    const shY = hipY - 17, headY = hipY - 27;
    const sN = [X(5, shY), Y(shY)], sF = [X(-5, shY), Y(shY)];
    const stH = [X(P.stH[0], P.stH[1]), Y(P.stH[1] + bob * 0.4)], rH = [X(P.rH[0], P.rH[1]), Y(P.rH[1] + bob * 0.4)];
    // the kāhili: a staff banded in turtle-shell and whale-ivory discs, crowned with a drum of feathers.
    // Drawn behind him when it points back, in front otherwise
    const staff = () => {
      const ca = Math.cos(P.stA), sa = Math.sin(P.stA), b0 = [stH[0] - ca * 12, stH[1] - sa * 12], b1 = [stH[0] + ca * 22, stH[1] + sa * 22];
      F.cap(B, b0[0], b0[1], b1[0], b1[1], 1.3, 1.3, KO, 2);
      for (let s = -11; s <= 21; s += 2) F.put(B, stH[0] + ca * s, stH[1] + sa * s, (s / 2) % 3 === 0 ? CR[3] : (s / 2) % 3 === 1 ? KO[1] : KO[3]);
      const fx = stH[0] + ca * 29, fy = stH[1] + sa * 29;
      // the feather drum: a tall cylinder of yellow ʻōʻō feathers banded with red ʻiʻiwi, each feather a stroke
      F.ell(B, fx, fy, 6, 6, U, 4, { rot: P.stA });
      F.cap(B, stH[0] + ca * 23, stH[1] + sa * 23, stH[0] + ca * 35, stH[1] + sa * 35, 5.5, 4.5, U, 4);
      for (let s = 23; s <= 35; s++) for (let j = -5; j <= 5; j++) {
        const px = stH[0] + ca * s - sa * j, py = stH[1] + sa * s + ca * j, c = F.get(B, px, py); if (!c || c === F.INK) continue;
        if (s >= 28 && s <= 30) F.put(B, px, py, j < -1 ? HB[3] : HB[2]);
        else if ((j + s * 3 + Math.round(t * 6)) % 4 === 0) F.put(B, px, py, j < 0 ? U[5] : U[3]);
      }
      if (P.glow > 0.3) { const tx = stH[0] + ca * 37, ty = stH[1] + sa * 37; F.put(B, tx, ty, U[6]); F.put(B, tx + ca, ty + sa, U[5]); }
    };
    const back = Math.cos(P.stA) < -0.3;
    if (back) staff();
    // the far arm
    { const [ex, ey] = F.ik(sF[0], sF[1], rH[0], rH[1], 8, 8, 1); F.limb(B, [sF, [ex, ey], rH], [2.6, 2.2, 2], SK, 1); F.ell(B, rH[0], rH[1], 2.3, 2.3, SK, P.glow > 0.5 ? 3 : 1); }
    // legs under the robe (only the ankles and feet show)
    for (const i of [1, 0]) { const ft = feet[i], ax = KFX + ft.x, ay = KFY + ft.y - ft.lift - 1; F.limb(B, [[X(i ? -3 : 3, hipY + 6), Y(hipY + 6)], [ax, ay]], [2.6, 2.2], SK, i ? 1 : 2); F.ell(B, ax + 1.5, ay + 1, 3, 1.6, SK, i ? 1 : 2); }
    // the robe: white kapa from the waist to the shins, flaring, its hem stamped with red triangles
    const sway = Math.sin(G.ph) * G.mv * 1.5 + Math.sin(t * 2) * 0.3;
    F.poly(B, [[X(-7, hipY - 2), Y(hipY - 2)], [X(8, hipY - 2), Y(hipY - 2)], [X(10 + sway, hipY), Y(hipY + 12)], [X(-9 + sway, hipY), Y(hipY + 12)]], (x, y) => { const lx = x - KFX, yy = y - Y(hipY + 12); if (yy > -3) return ((lx + (yy & 1) * 2) & 3) < 2 ? KP[1] : KP[2]; if (yy === -3) return KP[1]; return lx < -3 ? CR[1] : lx > 6 ? CR[1] : (lx % 5 === 0 ? CR[1] : CR[2]); }, F.INK);
    // the body: lean, old; the kīhei knotted on the near shoulder, falling across the chest
    F.ell(B, X(0, shY + 7), Y(shY + 7), 7.5, 9.5, SK, 2);
    F.poly(B, [[X(-7, shY + 1), Y(shY + 1)], [X(4, shY - 1), Y(shY - 1)], [X(8, shY + 12), Y(shY + 12)], [X(-6, shY + 15), Y(shY + 15)]], (x, y) => (x < X(-2, shY) ? CR[1] : (x + y) % 7 === 0 ? CR[1] : CR[3]), F.INK);
    F.ell(B, sN[0], sN[1] + 1, 2.6, 2.2, CR, 3);
    // the lei niho palaoa: braided cords and the hooked tooth
    for (let k = -4; k <= 4; k++) F.put(B, X(k * 0.9 + 1, shY + 3 - Math.abs(k) * -0.4), Y(shY + 3 + (4 - Math.abs(k)) * 0.5), OB[1]);
    F.grid(B, [".ii.", "iiI.", ".iI.", "..Ii", "..ii"], { i: CR[4], I: CR[2] }, X(0, shY + 5) | 0, Y(shY + 5) | 0);
    // the head: an old face, white clay on brow and cheek, a white beard and a topknot bound in kapa
    const hx = X(1.5, headY), hy = Y(headY);
    F.ell(B, hx, hy, 6.5, 7, SK, 2);
    F.ell(B, hx + 1.5, hy + 5.5, 4, 2.4, STN, 4, { ink: false });
    F.cap(B, hx - 2, hy - 6, hx - 3, hy - 12, 3, 2.4, STN, 4);
    F.rect(B, hx - 5, hy - 10, 5, 1, KP[3]);
    F.ell(B, hx - 3, hy - 13, 2.6, 2.2, STN, 4);
    const eyeC = P.glow > 0.4 ? U[5] : OB[0];
    F.put(B, hx + 3, hy - 1, eyeC); F.put(B, hx + 4, hy - 1, P.glow > 0.4 ? U[6] : SK[0]);
    F.rect(B, hx + 1, hy - 3, 5, 1, CR[4]);                           // the clay line on the brow
    for (let k = 0; k < 3; k++) F.put(B, hx + 1 + k, hy + 1, CR[4]);  // and across the cheek
    F.put(B, hx + 5, hy + 1, SK[1]);                                  // the nose
    // the near arm and the kāhili in his hand
    { const [ex, ey] = F.ik(sN[0], sN[1], stH[0], stH[1], 8, 8, 1); F.limb(B, [sN, [ex, ey], stH], [2.8, 2.3, 2.1], SK, 2); }
    if (!back) staff();
    F.ell(B, stH[0], stH[1], 2.4, 2.4, SK, 2);
    // the open hand glowing as he chants
    if (P.glow > 0.5 && (e.state === "chant" || e.state === "windSun" || e.state === "sunfall")) { F.put(B, rH[0], rH[1] - 3, U[6]); F.put(B, rH[0] - 2, rH[1] - 2, U[5]); F.put(B, rH[0] + 2, rH[1] - 2, U[5]); }
  }
  E.DRAW.kahuna = function (e, ctx, ox, oy, t, g, introY, fl) {
    const x = e.x - ox, y = e.y - oy + introY;
    if (e.state === "gone") { if (g) L0.glow(g, x, y - 20, 24, "255,220,140", 0.3); return; }
    const B = e._fb || (e._fb = F.buf(KW, KH)), dt = F.dtOf(e, t), G = F.gait(e, dt, 12), P = kPose(e, t, dt, G);
    F.shadow(ctx, x, y, 9, 2.5);
    const a = e.state === "appear" ? Math.min(1, e.st / 0.3) : 1;
    if (a < 1) ctx.globalAlpha = a;
    F.figure(e, ctx, x, y, B, KFX, KFY, e.face || 1, fl, (B2) => kPaint(e, B2, t, P, G));
    ctx.globalAlpha = 1;
    if (P.glow > 0.3 && g) L0.glow(g, x, y - 40, 26, "255,220,140", 0.25 * P.glow);
    if (e.state === "windSun" || e.state === "windStorm" || e.state === "windLance") telegraph(ctx, x, y - 72, t);
    // gathering light: motes drawn in to the feathers
    if (e.state === "windSun" || e.state === "windStorm") for (let k = 0; k < 8; k++) { const ph = ((t * 1.6 + k / 8) % 1), a2 = k * 0.785 + t, rr = 26 * (1 - ph); ctx.fillStyle = k & 1 ? "#fff6c8" : "#fcd460"; ctx.fillRect(Math.round(x + Math.cos(a2) * rr), Math.round(y - 62 + Math.sin(a2) * rr * 0.7), 1, 1); }
  };
  const r2 = (v) => Math.round((v || 0) * 100) / 100;
  E.NET.kahuna = {
    ser: (q, o) => { o.sp = r2(q.spin); if (q.wardOn) o.wo = q.wardOn.id; o.ut = q.untouchable ? 1 : 0; },
    app: (e, o) => { e.spin = o.sp; e.untouchable = !!o.ut; e.wardOn = o.wo && Level.cur && Level.cur.proxies ? Level.cur.proxies.get(o.wo) : null; },
  };
})();
