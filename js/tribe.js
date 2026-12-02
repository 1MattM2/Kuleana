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
})();
