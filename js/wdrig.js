// ʻANĀʻANĀ, the witch doctor, redrawn (2026-12-10) to docs/ART_BIBLE.md after the user's concept (top-left of
// assets/Temple_enemies.png). Replaces the flat fillRect figure in js/witchdoctor.js (drawWD).
//
//   TRUTH. A kahuna ʻanāʻanā: an old sorcerer of the death prayer. Under it, an old man's body: stooped, the
//     shoulders up round the ears, the head carried low and forward, the weight on a staff. Over it a heavy
//     cloak of kapa (beaten bark cloth: stiff, it hangs in broad folds and swings late behind the body, its
//     hem ragged), stamped in bands of grey zigzag, chevron and triangle; a mantle of the same over the
//     shoulders. A mask of carved bone with a roaring mouth, ringed in red-brown wood; a crown of bone spikes
//     with black feathers fanned behind it; a necklace of small skulls; ash-grey hands with bone bracelets; a
//     staff of dark wood bound with cord, three skulls lashed at its head and a blue stone at its foot.
//   LIGHT. The Heart's torches: warm, from above and the side; his own violet hex-fire (or the red of the blood
//     rites) when he casts, lighting the mask's eyes and the skulls of the staff.
//   CHARACTER. A hunched old predator leaning on his staff, who straightens into something much bigger to strike.
//
//   BUILD. A rig, not a picture: hips over two feet that step (the toes show under the hem), a stooped spine
//     whose hunch and lean change with what he does, the head hung forward, two arms (the near one holds the
//     staff at a grip point, the far one is free: hanging, clawing, raised). The cloak is a bell from the
//     mantle to the floor whose hem is eleven springs: it trails behind his movement, flares out when he casts
//     and settles slowly. The crown's feathers and the necklace swing on springs too.
//   MOTION. Idle: a slow breath (2.4 s), the hem drifting. Every attack: wind-up (0.3-0.6 s, the body coils, the
//     staff goes back, the jaw opens), strike (0.08-0.16 s, the body straightens and lunges, the staff whips),
//     follow-through and a slow settle (the cloak catches up last).
(function () {
  const E = window.Enemies, TAU = Math.PI * 2, L0 = E.lib;
  const S = 136, FX = 68, FY = 120;     // the buffer, and where his feet stand in it
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const eo = (v) => 1 - Math.pow(1 - Math.max(0, Math.min(1, v)), 3);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const BL = (x, y) => PAL.bayer(x | 0, y | 0);
  // ---- ramps (dark -> light, cool shadows, warm lights)
  const CLOAK = [[54, 40, 36], [94, 76, 62], [138, 118, 94], [178, 158, 126], [212, 196, 160], [234, 222, 188], [248, 240, 212]];
  const INK = [[34, 26, 26], [56, 46, 44], [80, 68, 62], [104, 90, 80], [128, 112, 98]];
  const ROBE = [[14, 14, 18], [26, 26, 30], [40, 40, 44], [58, 56, 58]];
  const SKIN = [[30, 28, 34], [56, 52, 56], [86, 80, 80], [118, 110, 104], [150, 140, 128]];
  const BONE = [[48, 38, 34], [88, 74, 62], [138, 122, 100], [182, 168, 140], [214, 202, 174], [236, 228, 204]];
  const RIM = [[28, 12, 8], [54, 24, 14], [86, 40, 22], [120, 62, 32], [154, 90, 48], [184, 122, 70]];
  const FEA = [[6, 6, 10], [14, 14, 22], [26, 28, 40], [42, 46, 64], [66, 74, 100], [100, 116, 150]];
  const WOOD = [[28, 16, 12], [52, 32, 20], [82, 52, 30], [114, 76, 42], [146, 104, 60]];
  const CORD = [[66, 46, 28], [112, 84, 52], [160, 128, 84]];
  const GEM = [[10, 34, 72], [24, 80, 150], [60, 150, 226], [140, 214, 255], [226, 248, 255]];
  const MOUTH = [[10, 4, 6], [34, 8, 12], [62, 14, 20]];
  const pick = (R, l, x, y, sp) => R[clamp(Math.round(l * (R.length - 1) + BL(x, y) * (sp === undefined ? 0.9 : sp)), 0, R.length - 1)];

  // ---- the pose for each of his states: targets the rig eases toward (x in "forward" units: multiplied by face)
  // sh: staff hand, sa: staff angle (0 = upright, + toward his front), fh: free hand, hunch 0..1, crouch 0..1,
  // lean (forward shift of the upper body), jaw 0..1, kindle 0..1, flare (cloak), up (arms raised), kneel
  const BASE = { sh: [15, -36], sa: 0.12, fh: [-13, -22], hunch: 0.75, crouch: 0.1, lean: 0, jaw: 0.08, kindle: 0.15, flare: 0, up: 0, kneel: 0 };
  function target(e, t) {
    const st = e.state || "", u = e.st || 0, P = Object.assign({}, BASE);
    const blood = /windRain|windLances|windTide|moon|rain|lance|tide/.test(st);
    if (st === "c0" || st === "strikeWind") {                       // the coil: staff back over the shoulder, body wound
      const k = eo(u / 0.32); P.sh = [6 - 4 * k, -50 - 6 * k]; P.sa = -0.2 - 0.85 * k; P.hunch = 0.4; P.lean = -5 * k; P.crouch = 0.35 * k; P.jaw = 0.4 * k; P.kindle = 0.5; P.fh = [-15, -34];
    } else if (st === "s1" || st === "s2" || st === "s3") {
      const k = eo(u / 0.13);                                       // the strike: fast in, then held through
      if (st === "s1") { P.sa = -1.05 + 3.0 * k; P.sh = [8 + 14 * k, -50 + 22 * k]; P.lean = -4 + 11 * k; }
      else if (st === "s2") { P.sa = 1.95 - 2.6 * k; P.sh = [22 - 10 * k, -28 - 18 * k]; P.lean = 7 - 5 * k; }
      else { P.sa = 1.57; P.sh = [10 + 18 * k, -34]; P.lean = 2 + 9 * k; }
      P.hunch = 0.25; P.crouch = 0.25; P.jaw = 0.75; P.kindle = 0.7; P.flare = 0.5; P.fh = [-18, -30];
    } else if (st === "c4") {                                       // both hands up: the staff over his head
      const k = eo(u / 0.3); P.sh = [10, -64 * k - 36 * (1 - k)]; P.sa = -0.15 - 0.4 * k; P.fh = [-12, -62 * k - 22 * (1 - k)]; P.hunch = 0.1; P.lean = -3 * k; P.jaw = 0.9 * k; P.kindle = 0.9; P.up = k;
    } else if (st === "slam") {                                     // down: the skulls into the floor ahead
      const k = eo(u / 0.09); P.sh = [20 * k + 6, -64 + 48 * k]; P.sa = -0.5 + 2.75 * k; P.fh = [10 * k - 4, -56 + 34 * k]; P.hunch = 0.6; P.crouch = 0.9 * k; P.lean = 10 * k; P.jaw = 1; P.kindle = 1; P.flare = 1;
    } else if (st === "windSpikes" || st === "plant") {             // the staff lifted and driven straight down
      const k = st === "plant" ? 1 : eo(u / 0.5); P.sh = st === "plant" ? [16, -24] : [14, -36 - 16 * k]; P.sa = 0.02; P.hunch = st === "plant" ? 0.9 : 0.3; P.crouch = st === "plant" ? 0.8 : 0.1; P.jaw = 0.6; P.kindle = 0.8; P.fh = [-16, st === "plant" ? -30 : -44]; P.flare = st === "plant" ? 0.8 : 0.2;
    } else if (st === "windSkulls" || st === "skulls") {            // the staff held high, crosswise: its skulls fly
      P.sh = [18, -58]; P.sa = st === "skulls" ? 1.2 : 0.9; P.fh = [-20, -56]; P.hunch = 0.15; P.jaw = 1; P.kindle = 1; P.up = 0.7; P.flare = 0.4;
    } else if (blood) {                                             // the blood rites: both arms up, head thrown back
      P.sh = [22, -58]; P.sa = -0.25; P.fh = [-23, -58]; P.hunch = 0.05; P.lean = -2; P.jaw = 1; P.kindle = 1; P.up = 1; P.flare = 0.7;
    } else if (st === "windHex" || st === "hex") {                  // the free hand thrust out, palm down, the staff's head forward
      P.sh = [16, -40]; P.sa = 0.7; P.fh = [22, -34]; P.hunch = 0.35; P.lean = 5; P.jaw = 0.7; P.kindle = 1; P.flare = 0.3;
    } else if (st === "summon" || st === "split") {                 // arms wide and low, palms up: calling things out of the floor
      P.sh = [20, -32]; P.sa = 0.35; P.fh = [-24, -30]; P.hunch = 0.3; P.crouch = 0.3; P.jaw = 0.9; P.kindle = 1; P.flare = 0.9;
    } else if (st === "twirl" || st === "release") {                // the staff spun over his head
      P.sh = [4, -60]; P.sa = (e.spin || 0) + t * 9; P.fh = [-10, -48]; P.hunch = 0.2; P.jaw = 0.8; P.kindle = 1; P.up = 0.6; P.flare = 1;
    } else if (st === "prayer" || st === "pray") {                  // the death prayer: kneeling (or risen), arms high
      P.sh = [21, -58]; P.sa = -0.2; P.fh = [-21, -58]; P.hunch = 0.15; P.jaw = st === "pray" ? 0.35 + 0.3 * Math.max(0, Math.sin(t * 3)) : 1; P.kindle = 1; P.up = 1; P.kneel = st === "pray" ? 1 : 0; P.flare = st === "pray" ? 0.2 : 0.8;
    } else if (st === "spent" || st === "doomed") {                 // spent: down on one knee, over his staff
      P.sh = [13, -32]; P.sa = 0.12; P.fh = [-8, -10]; P.hunch = 1; P.crouch = 1; P.kneel = 1; P.jaw = st === "doomed" ? 0.9 : 0.5; P.kindle = 0; P.lean = 4;
    } else if (st === "vanish") { P.crouch = 0.6; P.flare = 1; P.jaw = 0.6; P.kindle = 0.8; P.sh = [14, -44]; P.fh = [-16, -44]; }
    return { P, blood };
  }
  // ease the live pose toward the target (fast in strikes, slower settling)
  function pose(e, t, dt) {
    const { P, blood } = target(e, t), W = e._wp || (e._wp = JSON.parse(JSON.stringify(BASE))), st = e.state || "";
    const fast = /^s[123]$|slam|strikeWind/.test(st), rate = fast ? 30 : st === "c0" || st === "c4" ? 14 : 7, k = 1 - Math.exp(-dt * rate), k2 = 1 - Math.exp(-dt * 3.5);
    for (const n of ["hunch", "crouch", "lean", "jaw", "up", "kneel"]) W[n] += (P[n] - W[n]) * k;
    W.kindle += (P.kindle - W.kindle) * (P.kindle > W.kindle ? k : k2);
    W.flare += (P.flare - W.flare) * (P.flare > W.flare ? k : k2);
    for (const n of ["sh", "fh"]) { W[n][0] += (P[n][0] - W[n][0]) * k; W[n][1] += (P[n][1] - W[n][1]) * k; }
    let da = P.sa - W.sa; if (st === "twirl" || st === "release") da = Math.atan2(Math.sin(da), Math.cos(da));
    W.sa += da * (st === "twirl" || st === "release" ? 1 : k);
    W.blood = blood; return W;
  }

  // ---- small pieces
  // a skull, w ~5 (s=1) or ~7 (s=2): domed bone, its sockets and teeth dark; eyes lit when kindled
  function skull(B, cx, cy, s, glow, gcol) {
    const rx = s > 1 ? 3.4 : 2.4, ry = s > 1 ? 3.2 : 2.2;
    for (let y = -ry; y <= ry + (s > 1 ? 2 : 1.5); y += 0.5) for (let x = -rx; x <= rx; x += 0.5) {
      const jaw = y > ry * 0.55; if (jaw && Math.abs(x) > rx * 0.62) continue;
      const q = (x / rx) ** 2 + (Math.min(y, ry) / ry) ** 2; if (!jaw && q > 1) continue;
      let l = 0.62 - x / rx * 0.22 - y / ry * 0.18 - q * 0.2; if (jaw) l -= 0.18;
      B.put(cx + x, cy + y, jaw && ((Math.round(cx + x) & 1) === 0) ? BONE[1] : pick(BONE, l, cx + x, cy + y, 0.6));
    }
    const ey = cy + (s > 1 ? 0 : 0), ex = s > 1 ? 1.6 : 1.1;
    for (const sx of [-1, 1]) { B.put(cx + sx * ex, ey, glow ? gcol : BONE[0]); if (s > 1) B.put(cx + sx * ex, ey + 1, glow ? gcol : BONE[0]); }
    B.put(cx, cy + (s > 1 ? 2 : 1.2), BONE[1]);
  }
  // a feather: a tapered vane along a direction with its shaft light down the middle
  function feather(B, r, dir, len, w) {
    const ca = Math.cos(dir), sa = Math.sin(dir), n = Math.ceil(len * 2);
    for (let i = 0; i <= n; i++) {
      const f = i / n, ww = w * Math.sin(Math.min(1, f * 1.3 + 0.1) * Math.PI * 0.55) * (1 - f * 0.55), px = r[0] + ca * len * f, py = r[1] + sa * len * f;
      for (let q = -ww; q <= ww; q += 0.5) { const qq = q / Math.max(0.5, ww), l = 0.42 - qq * 0.25 * (ca > 0 ? 1 : -1) - f * 0.1 + (Math.abs(qq) < 0.2 ? 0.25 : 0); B.put(px - sa * q, py + ca * q, pick(FEA, l, px - sa * q, py + ca * q, 0.7)); }
    }
  }
  // the sel-out edge: every empty pixel touching the figure takes a dark tint of it (lighter above-left)
  function outline(B) {
    const d = B.d, W = B.S, H = B.H, src = B._src || (B._src = new Uint32Array(d.length)); src.set(d);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; if (src[i] >>> 24) continue;
      const n = src[i - W] >>> 24 ? src[i - W] : src[i + W] >>> 24 ? src[i + W] : src[i - 1] >>> 24 ? src[i - 1] : src[i + 1] >>> 24 ? src[i + 1] : 0; if (!n) continue;
      const f = src[i + W] >>> 24 || src[i + 1] >>> 24 ? 0.42 : 0.3;     // the edge facing the light is less heavy
      d[i] = 0xff000000 | (Math.round(((n >>> 16) & 255) * f) << 16) | (Math.round(((n >>> 8) & 255) * f) << 8) | Math.round((n & 255) * f);
    }
  }

  // ---- the figure
  function paint(e, B, t, dt, W, f) {
    const X = (dx) => FX + dx * f, st = e.state || "";
    const breath = Math.sin(t * TAU / 2.4) * 0.8, kneel = W.kneel, crouch = Math.max(W.crouch, kneel * 0.8);
    const lean = W.lean, hunch = W.hunch;
    const shY = -46 + crouch * 9 + hunch * 3 + breath * 0.6 - W.up * 2;           // the shoulder line
    const headX = 3 + hunch * 3 + lean * 0.9, headY = shY + 2 + hunch * 6 - W.up * 3;  // the head: low and forward
    const body = lean * 0.55;                                                       // the upper body's shift
    const gl = W.kindle, gcol = W.blood ? [255, 90, 90] : [214, 170, 255], gcore = W.blood ? [255, 220, 210] : [246, 232, 255];
    // -- cloak hem springs (they trail his motion, flare when he casts)
    const vx = e._vx || 0, hem = e._hem || (e._hem = Array.from({ length: 11 }, () => ({ x: 0, v: 0, y: 0, w: 0 })));
    hem.forEach((h, i) => {
      const u = i / 10 - 0.5, tx = -vx * 0.05 + u * W.flare * 14 + Math.sin(t * 1.3 + i * 0.7) * 0.6, ty = -W.flare * 3 * Math.abs(u) * 2 + (kneel ? -2 : 0);
      h.v += ((tx - h.x) * 70 - h.v * 7) * dt; h.x += h.v * dt; h.w += ((ty - h.y) * 70 - h.w * 7) * dt; h.y += h.w * dt;
    });
    // -- the feet, stepping (only the toes show under the hem)
    const ph = e._gp || 0;
    for (const s of [-1, 1]) {
      const st2 = Math.sin(ph * TAU + (s > 0 ? 0 : Math.PI)), lift = Math.max(0, st2) * 1.5, fx = X(s * 6 + st2 * 2.2 * (e._mv ? 1 : 0)), fy = FY + 2 - lift;
      for (let x = -2.5; x <= 2.5; x += 0.5) for (let y = -1.5; y <= 1; y += 0.5) if ((x / 2.5) ** 2 + (y / 1.6) ** 2 <= 1) B.put(fx + x + f, fy + y, pick(SKIN, 0.55 - y * 0.15 - x * 0.08, fx + x, fy + y));
      B.put(fx + 2 * f, fy - 0.5, SKIN[4]);
    }
    // -- the far arm (behind the cloak's edge): a kapa sleeve to the elbow, the grey forearm, the bracelet, the hand
    const shF = [X(-12 + body), FY + shY + 3], fh = [X(W.fh[0] + body * 0.5), FY + W.fh[1]];
    const elF = RS.ik2(shF, fh, 11, 12, f > 0 ? 1 : -1);
    const arm = (sh, el, hd, near) => {
      RS.seg(B, sh, el, 4.4, 3.8, CLOAK, near ? -0.12 : -0.32, { band: 2.2 });
      RS.seg(B, el, hd, 2.4, 1.8, SKIN, near ? 0.1 : -0.05);
      const bx = el[0] + (hd[0] - el[0]) * 0.7, by = el[1] + (hd[1] - el[1]) * 0.7; RS.disc(B, [bx, by], 2.6, 1.7, RIM, 0.25, true); B.put(bx - 1, by - 1, RIM[5]);
    };
    const claw = (hd, spread, cast) => {
      RS.disc(B, hd, 2.4, 2.2, SKIN, 0.05, true);
      for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + (k - 1.5) * (0.35 + spread * 0.25) + (cast ? Math.sin(t * 14 + k) * 0.08 : 0), L = 3 + spread * 1.5; RS.line(B, hd, [hd[0] + Math.cos(a) * L * (cast ? 1 : 0.6), hd[1] + Math.sin(a) * L * (cast ? 1 : 0.6) + (cast ? 0 : 2)], SKIN[1]); B.put(hd[0] + Math.cos(a) * L, hd[1] + Math.sin(a) * L + (cast ? 0 : 2), cast && gl > 0.5 ? gcore : SKIN[4]); }
    };
    // -- the cloak: a bell from under the mantle to the floor
    const mantleFoot = FY + shY + 15 + hunch * 2;
    const top = FY + shY + 6, bot = FY - 1, tw = 17 + hunch * 2, bw = 25 + crouch * 4 + kneel * 3;
    const hemPt = (i) => { const u = i / 10, h = hem[i]; return [FX + (u - 0.5) * 2 * bw + h.x * f + body * 0.15 * f, bot + h.y + (i % 2 ? 1 : 0)]; };
    // the sides bow out a little (a heavy cloth bell, not a cone)
    const side = (sg, v) => [FX + sg * (tw + (bw - tw) * Math.pow(v, 0.8) + Math.sin(v * Math.PI) * 2.5) + body * f * (1 - v), top + (bot - top) * v];
    const pts = [[FX - tw + body * f, top], [FX + tw + body * f, top], side(1, 0.3), side(1, 0.6), side(1, 0.85)];
    for (let i = 10; i >= 0; i--) pts.push(hemPt(i));
    pts.push(side(-1, 0.85), side(-1, 0.6), side(-1, 0.3));
    const fold = (hem[3].x + hem[7].x) * 0.12;
    RS.poly(B, pts, (x, y) => {
      const v = (y - top) / Math.max(1, bot - top), wv = tw + (bw - tw) * v, cx = FX + body * f * (1 - v), u = (x - cx) / (2 * wv) + 0.5;
      // light from the top-left across a rounded bell; broad folds running down from the mantle
      let l = 0.86 - u * 0.78 - v * 0.08 + Math.sin(u * 17 + fold + v * 1.5) * 0.1 * v - Math.pow(Math.abs(u - 0.5) * 2, 4) * 0.25;
      if (y < mantleFoot + 4) l -= 0.32 * (1 - (y - mantleFoot + 2) / 6);   // the mantle's shadow
      // the front opening: a dark robe either side of a stamped panel
      const fu = (x - (cx + 2 * f)) * f;
      if (fu > -6 && fu < 6 && y > top + 2) { if (fu < -4.6 || fu > 4.6) return pick(ROBE, 0.45 - v * 0.2, x, y); l -= 0.06; const py = y - top; if (Math.abs(((py + Math.abs(fu) * 1.2) % 7) - 3.5) < 0.9) return pick(INK, l * 0.95, x, y); return pick(CLOAK, l + 0.04, x, y); }
      // the stamped bands, wrapping round the bell (curved down at the front)
      const by = y - top - (1 - (2 * u - 1) ** 2) * 4, band = Math.floor(by / 7), w = ((by % 7) + 7) % 7;
      const zz = Math.abs(((x + Math.abs(w - 3) * 1.6) % 7 + 7) % 7 - 3.5);
      const ink = (band % 3 === 0 && w >= 1 && w <= 5 && zz > 2.6) ||                                                  // a bold zigzag
        (band % 3 === 2 && w >= 1 && w <= 5 && Math.abs(((x % 8) + 8) % 8 - 4) <= (5 - w) * 0.9) ||               // a row of triangles
        ((w === 0 || w === 6) && band % 3 !== 1 && BL(x, y) > -0.3);                                                // the rules between bands
      if (ink) return pick(INK, l, x, y);
      if (v > 0.93 && BL(x, y * 3) > 0.25) return pick(CLOAK, l - 0.25, x, y);                                       // the frayed hem
      return pick(CLOAK, l, x, y);
    });
    // the hem's tatters: strips of different length
    for (let i = 0; i < 10; i++) { const [hx, hy] = hemPt(i), [hx2] = hemPt(i + 1), len = 1 + ((i * 7) % 3); for (let k = 0; k < len; k++) { B.put(hx + (hx2 - hx) * 0.5, hy + 1 + k, pick(CLOAK, 0.3 - k * 0.1, hx, hy + k)); } }
    // -- the near arm (the staff arm) and the staff
    const shN = [X(12 + body), FY + shY + 3], hand = [X(W.sh[0] + body * 0.6), FY + W.sh[1]];
    const sa = W.sa, dir = [Math.sin(sa) * f, -Math.cos(sa)], L = 66, gr = 0.6;
    const foot = [hand[0] - dir[0] * L * gr, hand[1] - dir[1] * L * gr], head = [hand[0] + dir[0] * L * (1 - gr), hand[1] + dir[1] * L * (1 - gr)];
    const staffBehind = sa < -0.55;      // swung back over his shoulder: behind him
    const staff = () => {
      // dark wood with its grain, cord lashings above the grip, the blue stone at its foot
      const n = Math.ceil(L * 1.5);
      for (let i = 0; i <= n; i++) { const q = i / n, px = foot[0] + (head[0] - foot[0]) * q, py = foot[1] + (head[1] - foot[1]) * q, w = 1.4 - q * 0.2; for (let s = -w; s <= w; s += 0.5) { const nx = -dir[1] * s, ny = dir[0] * s, lit = 0.55 - s / w * 0.3 * (f > 0 ? -1 : 1) * 0.6 - Math.abs(s / w) * 0.2; const lash = q > 0.7 && q < 0.82 && ((i >> 1) & 1); B.put(px + nx, py + ny, lash ? pick(CORD, lit, px, py) : (i % 11 === 0 ? WOOD[1] : pick(WOOD, lit, px + nx, py + ny, 0.5))); } }
      // the stone: a cut blue crystal, bright facet up-left
      for (let k = 0; k < 6; k++) { const q = k / 6, px = foot[0] - dir[0] * (k + 1), py = foot[1] - dir[1] * (k + 1), w = 1.8 * Math.sin((1 - q) * Math.PI * 0.6 + 0.2); for (let s = -w; s <= w; s += 0.5) B.put(px - dir[1] * s, py + dir[0] * s, GEM[clamp(Math.round(2.4 - s * 0.6 - q * 0.8 + (k === 1 && s < 0 ? 1.5 : 0)), 0, 4)]); }
      // the head: three skulls lashed together, bone charms hanging from cords
      const hx = head[0], hy = head[1];
      skull(B, hx - 3.5, hy + 3.5, 1, gl > 0.4, gcol); skull(B, hx + 3.5, hy + 3.5, 1, gl > 0.4, gcol);
      skull(B, hx, hy - 1, 2, gl > 0.25, gl > 0.7 ? gcore : gcol);
      const ch = RS.strands(e._chm || (e._chm = []), [[hx - 5, hy + 6], [hx + 5, hy + 6]], 5, 1.6, dt, { g: 300, drag: 4 });
      ch.forEach((C, k) => { for (let i = 0; i < C.length - 1; i++) RS.line(B, [C[i].x, C[i].y], [C[i + 1].x, C[i + 1].y], CORD[1]); const p = C[C.length - 1]; B.put(p.x, p.y, BONE[4]); B.put(p.x, p.y + 1, BONE[3]); B.put(p.x + (k ? 1 : -1), p.y + 1, BONE[2]); });
    };
    if (staffBehind) staff();
    // -- the mantle over the shoulders: the same kapa, a heavy rolled collar, rounded at its foot
    const mt = FY + shY - 3 - hunch * 2, mb = FY + shY + 15 + hunch * 2, mw = 20 + hunch * 1.5;
    RS.poly(B, [[FX - mw * 0.65 + body * f, mt + 2], [FX - 4 + body * f, mt - 1], [FX + 4 + body * f, mt - 1], [FX + mw * 0.65 + body * f, mt + 2], [FX + mw + body * f, mt + 7], [FX + mw - 2 + body * f, mb - 2], [FX + body * f + 6, mb + 1], [FX + body * f - 6, mb + 1], [FX - mw + 2 + body * f, mb - 2], [FX - mw + body * f, mt + 7]], (x, y) => {
      const u = (x - (FX + body * f - mw)) / (2 * mw), v = (y - mt) / (mb - mt);
      const l = 0.95 - u * 0.75 - v * 0.2 - Math.pow(Math.abs(u - 0.5) * 2, 3) * 0.3 + (v < 0.2 ? 0.12 : 0) - (v > 0.85 ? 0.2 : 0);
      const ry = y - mt;
      if (ry >= 6 && ry <= 8 && Math.abs(((x + ry * 1.3) % 6 + 6) % 6 - 3) < 0.8) return pick(INK, l, x, y);   // its zigzag border
      if (v > 0.9 && (x & 1)) return pick(CLOAK, l - 0.3, x, y);
      return pick(CLOAK, l, x, y);
    });
    const raised = W.fh[1] < -52;
    if (!raised) { arm(shF, elF, fh, false); claw(fh, W.up + gl * 0.5, gl > 0.5); }
    // -- the crown: black feathers fanned behind the head, bone spikes over them, both swaying on springs
    const hx = X(headX), hy = FY + headY, jaw = W.jaw;
    const cs = e._crown || (e._crown = { a: 0, v: 0 }); cs.v += ((-vx * 0.004 - (e._hvy || 0) * 0.002 - cs.a) * 40 - cs.v * 5) * dt; cs.a += cs.v * dt;
    const tilt = -W.up * 0.25 * f;  // the head thrown back when he calls up a rite
    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.27 + cs.a * (1 + Math.abs(k - 4) * 0.2) + Math.sin(t * 2.1 + k) * 0.035 + tilt, len = 17 + ((k * 5) % 3) * 2.5 - Math.abs(k - 4) * 1.2; feather(B, [hx + Math.cos(a) * 5, hy - 4 + Math.sin(a) * 4], a, len, 2.9); }
    // five bone spikes, thick at the root, curving out, mostly upward, and only the middle three long
    for (const [k, ln] of [[-2, 7], [-1, 11], [0, 13], [1, 11], [2, 7]]) { const a = -Math.PI / 2 + k * 0.38 + cs.a * 0.5 + tilt, r0 = [hx + Math.cos(a) * 6.5, hy - 5 + Math.sin(a) * 6], bend = k * 0.12; const mid = [r0[0] + Math.cos(a) * ln * 0.5, r0[1] + Math.sin(a) * ln * 0.5], tip = [mid[0] + Math.cos(a + bend) * ln * 0.5, mid[1] + Math.sin(a + bend) * ln * 0.5]; RS.seg(B, r0, mid, 2.4, 1.6, BONE, -0.05); RS.seg(B, mid, tip, 1.6, 0.4, BONE, 0.05); }
    // -- the mask: carved bone in a ring of red-brown wood, a roaring mouth; the jaw drops when he calls
    const mrx = 9, mry = 11.5 + jaw * 2.5, mcx = hx + f * 0.5, mcy = hy + jaw * 1.2;
    for (let y = -mry - 1; y <= mry + 1; y += 0.5) for (let x = -mrx - 1; x <= mrx + 1; x += 0.5) {
      const nx = x / mrx, ny = y / mry, q = nx * nx + ny * ny; if (q > 1) continue;
      const px = mcx + x, py = mcy + y, ang = Math.atan2(ny, nx);
      if (q > 0.74) {   // the wooden ring: notched carving every few degrees, lit top-left
        const l = 0.62 - nx * 0.28 - ny * 0.3 - (q > 0.9 ? 0.18 : 0) + (q < 0.68 ? 0.12 : 0), notch = Math.abs(((ang * 7 / Math.PI) % 1 + 1) % 1 - 0.5) < 0.09;
        B.put(px, py, notch ? RIM[0] : pick(RIM, l, px, py, 0.6)); continue;
      }
      // the bone face, domed, with a brow over deep sockets
      let l = 0.7 - nx * 0.3 - ny * 0.22 - q * 0.3;
      const fx = x - f * 1.2;   // features turned a touch toward where he faces
      if (ny > -0.48 && ny < -0.34) l += 0.2;        // the brow catches the light
      if (ny >= -0.34 && ny < -0.22) l -= 0.3;       // its shadow
      if (ny > 0.0 && ny < 0.16 && Math.abs(fx / mrx) > 0.35) l += 0.16 - fx / mrx * 0.1;   // the cheekbones
      if (ny >= 0.16 && ny < 0.26 && Math.abs(fx / mrx) > 0.35) l -= 0.2;
      B.put(px, py, pick(BONE, l, px, py, 0.7));
      // a few carved grooves fanning from the eyes
      if (Math.abs(ny + 0.05 - Math.abs(fx) * 0.05) < 0.03 && Math.abs(fx) > 3.5) B.put(px, py, BONE[1]);
    }
    // eyes: slanted sockets, with a coal in them when he casts
    for (const s of [-1, 1]) {
      const ex = mcx + s * 3.9 + f * 0.8, ey = mcy - 2.2;
      for (let y = -2; y <= 2; y += 0.5) for (let x = -2.2; x <= 2.2; x += 0.5) { if ((x / 2.2) ** 2 + (y / 1.9) ** 2 > 1 || y < -x * s * 0.35 - 1.2) continue; B.put(ex + x, ey + y, (y > 1 || x * s > 2) ? BONE[1] : MOUTH[0]); }
      if (gl > 0.15) { B.put(ex + s * 0.2, ey, gl > 0.6 ? gcore : gcol); if (gl > 0.6) B.put(ex + s * 0.2 + 1, ey, gcol); }
    }
    // the nose ridge
    for (let y = -1; y <= 2; y++) { B.put(mcx + f * 0.8 - 0.5, mcy + y, BONE[4]); B.put(mcx + f * 0.8 + 0.5, mcy + y, BONE[2]); }
    // the mouth: open, dark inside, teeth of bone above and below; the lower jaw drops
    const my0 = mcy + 3.5, mh = 2 + jaw * 4.5, mw2 = 4.2 + jaw * 0.6;
    for (let y = 0; y <= mh; y += 0.5) for (let x = -mw2; x <= mw2; x += 0.5) { const nx = x / mw2, ny = (y - mh / 2) / (mh / 2 + 0.5); if (nx * nx + ny * ny > 1.05) continue; B.put(mcx + f * 0.6 + x, my0 + y, MOUTH[clamp(Math.round(1 - ny * 0.8 + BL(x * 2, y * 2) * 0.5), 0, 2)]); }
    for (let x = -mw2 + 1; x <= mw2 - 1; x += 1.5) { B.put(mcx + f * 0.6 + x, my0, BONE[5]); B.put(mcx + f * 0.6 + x, my0 + mh, BONE[3]); }
    // -- the necklace: a cord under the mask, small skulls and orange beads, swinging late
    const nk = e._nk || (e._nk = { x: 0, v: 0 }); nk.v += ((-vx * 0.03 - nk.x) * 50 - nk.v * 6) * dt; nk.x += nk.v * dt;
    const n0 = [X(-11 + body * 0.8), FY + shY + 5], n1 = [X(11 + body * 0.8), FY + shY + 5], sag = 9 - hunch * 1.5;
    const npt = (q) => [n0[0] + (n1[0] - n0[0]) * q + nk.x * Math.sin(q * Math.PI), n0[1] + (n1[1] - n0[1]) * q + Math.sin(q * Math.PI) * sag];
    for (let q = 0; q <= 1; q += 0.03) { const [x, y] = npt(q); B.put(x, y, CORD[0]); }
    for (let k = 0; k < 6; k++) { const q = 0.12 + k * 0.152; const [x, y] = npt(q); if (k < 5) { const [bx, by] = npt(q + 0.076); RS.disc(B, [bx, by + 1], 1.2, 1.2, RIM, 0.25, false); } skull(B, x, y + 2.5, 1, false); }
    if (raised) { arm(shF, elF, fh, false); claw(fh, W.up + gl * 0.5, gl > 0.5); }   // raised: in front of the crown
    // -- the near arm over everything, its hand on the staff
    if (!staffBehind) staff();
    const elN = RS.ik2(shN, hand, 11, 12, f > 0 ? -1 : 1);
    arm(shN, elN, hand, true);
    RS.disc(B, hand, 2.5, 2.3, SKIN, 0.1, true); B.put(hand[0] - f, hand[1] - 1, SKIN[4]);
    outline(B);
    return { head, hand, hx, hy, fh };
  }

  // ---- the draw
  function drawWD(e, ctx, ox, oy, t, g, introY, fl) {
    const st = e.state || "";
    if (e.gone || st === "gone") { if (g) L0.glow(g, e.x - ox, e.y - oy - 30, 26, "150,110,230", 0.25); return; }
    const f = e.face || 1, x = Math.round(e.x - ox), y = Math.round(e.y - oy + (introY || 0)), z = e.z || 0;
    const dt = Math.min(0.05, Math.max(0, t - (e._wt === undefined ? t : e._wt))); e._wt = t;
    // how fast he is moving (for the cloak and the necklace), and his gait
    const vx = (e.x - (e._lx === undefined ? e.x : e._lx)) / Math.max(1e-3, dt || 1 / 60), vy = (e.y - (e._ly === undefined ? e.y : e._ly)) / Math.max(1e-3, dt || 1 / 60);
    e._lx = e.x; e._ly = e.y; if (dt > 0) { e._vx = (e._vx || 0) + (clamp(vx, -400, 400) * f - (e._vx || 0)) * Math.min(1, dt * 8); e._hvy = (e._hvy || 0) + (clamp(vy, -400, 400) - (e._hvy || 0)) * Math.min(1, dt * 8); }
    const sp = Math.hypot(vx, vy); e._mv = sp > 8 && dt > 0; if (e._mv) e._gp = ((e._gp || 0) + sp * dt / 26) % 1;
    const W = pose(e, t, dt || 1 / 60);
    const B = RS.buf(e, "_wdb", S); B.clear(); B.fl = !!fl;
    // the shadow on the floor, under the cloak's spread
    ctx.fillStyle = "rgba(10,4,6,0.42)"; ctx.beginPath(); ctx.ellipse(x, y + 1, 22 + W.flare * 4, 6, 0, 0, TAU); ctx.fill();
    const fade = st === "vanish" ? Math.max(0, 1 - (e.st || 0) / 0.25) : 1;
    const pts = paint(e, B, t, dt || 1 / 60, W, f);
    ctx.save(); if (fade < 1) ctx.globalAlpha = fade; if (e.shade) ctx.globalAlpha *= 0.6 + 0.2 * Math.sin(t * 9 + (e.seed || 0));
    B.draw(ctx, x + (S / 2 - FX), y - z + (S / 2 - FY));
    ctx.restore();
    // the light he throws when he casts: the skulls' eyes, the mask, the claw
    const sx = (p) => x + p[0] - FX, sy = (p) => y - z + p[1] - FY;
    if (g) {
      const k = W.kindle, col = W.blood ? "255,50,60" : "170,120,255";
      if (k > 0.2) { L0.glow(g, sx(pts.head), sy(pts.head), 22, col, 0.5 * k); L0.glow(g, sx([pts.hx, pts.hy]), sy([pts.hx, pts.hy]) - 2, 14, col, 0.35 * k); L0.glow(g, sx([pts.fh[0], pts.fh[1]]), sy([pts.fh[0], pts.fh[1]]), 12, col, 0.4 * k); }
      L0.glow(g, x, y - z - 40, 46, col, 0.08 + 0.12 * k);
    }
    // hex-fire round the staff's head and in the free hand while he casts: small tongues and motes drawn in
    if (W.kindle > 0.55 && window.VFX && st !== "spent") {
      const R = W.blood ? VFX.BLOOD : VFX.HEX, hx = sx(pts.head), hy = sy(pts.head);
      VFX.flame(ctx, hx, hy - 4, 5, 7 + Math.sin(t * 9) * 2, R, t, (e.seed || 1) + 3, 3);
      for (let j = 0; j < 7; j++) { const ph = (t * 1.4 + j / 7) % 1, a = j * 0.9 + t * 1.7, r = 18 * (1 - ph); ctx.fillStyle = R[ph < 0.4 ? 3 : ph < 0.8 ? 4 : 5]; ctx.fillRect(Math.round(hx + Math.cos(a) * r), Math.round(hy - 2 + Math.sin(a) * r * 0.6), 1, 1); }
      if (W.up > 0.5 || /hex|summon|split/.test(st)) { const cx = sx(pts.fh), cy = sy(pts.fh); VFX.flame(ctx, cx, cy - 3, 4, 6 + Math.sin(t * 11) * 1.5, R, t, (e.seed || 1) + 9, 2); }
    }
  }
  E.DRAW.anaana = drawWD; E.DRAW.anaanashade = drawWD; E.drawWD = drawWD;

  // ---- his smoke when he goes and comes back: black feathers bursting off him and thin smoke curling up,
  // not purple blobs. (A feather particle for VFX.PART: a small dark vane that tumbles and sways as it falls.)
  if (window.VFX) {
    VFX.PART = VFX.PART || {};
    VFX.PART.feather = (ctx, q, x, y, f) => {
      const a = q.age * (q.spin || 6) + (q.a0 || 0), sway = Math.sin(q.age * 5 + (q.a0 || 0)) * 2, L = q.size || 3, ca = Math.cos(a), sa = Math.sin(a);
      for (let i = -L; i <= L; i++) { const w = i === 0 ? 1 : 0; const px = Math.round(x + sway + ca * i * 0.8), py = Math.round(y + sa * i * 0.5); ctx.fillStyle = i === 0 ? "#4a5470" : Math.abs(i) === L ? "#0c0c14" : "#1c1e2c"; ctx.fillRect(px, py, 1, 1); if (w) ctx.fillRect(px, py + 1, 1, 1); }
      if (f < 0.3) return;
    };
  }
  E.WD_FEATHERS = (x, y, n) => {
    for (let k = 0; k < n; k++) { const a = Math.random() * TAU, s = 40 + Math.random() * 110; Combat.addPart({ x: x + Math.cos(a) * 6, y: y - 20 - Math.random() * 24, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6 - 60, g: 70, drag: 3.2, life: 1.2 + Math.random() * 0.9, kind: "feather", size: 2 + (k % 3), spin: (Math.random() - 0.5) * 12, a0: Math.random() * TAU, col: "#1c1e2c" }); }
  };
})();
