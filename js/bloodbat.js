// ʻŌPEʻAPEʻA-KOKO, the blood bat: the boss of the Obsidian Catacombs (Zone 4, level 3).
// A vampire bat the size of a war canoe. Like the real ones it goes on the ground more than in the air: it
// crawls on its wrists and feet, the wings folded along its forearms, its thumbs' claws planted, and it can run
// that way, fast. Its fur is dark red-brown, combed back and lit along the top; its ears are tall and pink
// inside; its nose is a leaf of red skin; its fangs are long; its eyes are coals. Its wings, when they open, are
// skin stretched between the long bones of its fingers, veined, dark red where the light comes through.
//   It slashes with a wing, one then the other; it charges on its wrists; it goes up for a moment (great beats
//   of the wings) and glides down across the floor at you; it hops back out of reach and screams.
//   At half its health: BLOOD FRENZY. Faster; it goes up more and glides twice; it bites and drinks from you
//   (and heals); and its SONAR: a scream you can see, rings of it going out that bounce off the walls,
//   weaker with every bounce and with time, strong when they leave it.
(function () {
  const E = window.Enemies, F = window.Folk, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2;
  const { rnd, tryMove, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const css = PAL.css, sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const hitAny = (...a) => E.lib4.hitAny(...a);
  const pk = (c) => (255 << 24) | ((Math.max(0, Math.min(255, c[2])) | 0) << 16) | ((Math.max(0, Math.min(255, c[1])) | 0) << 8) | (Math.max(0, Math.min(255, c[0])) | 0);
  ST.bloodbat = { hp: 1900, r: 22, mat: "flesh", kb: 0, boss: true, noStun: true, big: 40, frameTop: 150, name: "ʻŌPEʻAPEʻA-KOKO, THE BLOOD BAT", colors: [css([86, 30, 32]), css([200, 60, 60]), css([255, 180, 170])] };
  E.SETUP.bloodbat = (e) => { e.cd = 1.5; e.z = 0; e.wing = [0, 0]; e.phase = 1; e.hitSet = {}; e.hitT = {}; e.side = 1; e.flap = 0; e.glides = 0; };
  AI.bloodbat = function (e, dt, t, P, L, api, d) {
    if (e.phase === 1 && e.hp < e.max * 0.5) { e.phase = 2; e.state = "frenzy"; e.st = 0; L.banner = { title: "BLOOD FRENZY", sub: "It hunts by sound now", t0: t }; sfx(api, "hawkScream"); Combat.shake = 1; }
    const fz = e.phase >= 2, sp = fz ? 1.25 : 1; dt *= sp;
    const toP = Math.atan2(P.y - e.y, P.x - e.x), st = e.state, u = e.st * sp;
    e.cd -= dt; e.moving = false; e.untouchable = false;
    const R0 = L.arena && L.arena.rect;
    const inCourt = (x, y) => !R0 || (x > R0[0] * 32 + 40 && x < (R0[2] + 1) * 32 - 40 && y > R0[1] * 32 + 40 && y < (R0[3] + 1) * 32 - 40);
    const wings = (a, b) => { e.wing[0] += (a - e.wing[0]) * Math.min(1, dt * 10); e.wing[1] += (b - e.wing[1]) * Math.min(1, dt * 10); };
    if (st !== "takeoff" && st !== "hover" && st !== "windGlide" && st !== "glide") e.z = Math.max(0, e.z - dt * 80);
    if (st === "idle" || st === "crawl") {
      e.state = "crawl"; wings(0, 0); e.face = Math.cos(toP) >= 0 ? 1 : -1;
      if (d > 56) e.moving = tryMove(e, Math.cos(toP) * 62 * dt, Math.sin(toP) * 62 * dt);
      if (e.cd <= 0) {
        const r = Math.random();
        if (fz && d < 60 && r < 0.3) { e.state = "windBite"; e.st = 0; e.aim = toP; sfx(api, "inhale"); }
        else if (d < 74 && r < 0.6) { e.state = "windSlash"; e.st = 0; e.aim = toP; e.slashes = 0; sfx(api, "inhale"); }
        else if (fz && r < 0.42) { e.state = "windSonar"; e.st = 0; sfx(api, "hawkCry"); }
        else if (d > 80 && r < 0.68) { e.state = "windCharge"; e.st = 0; e.aim = toP; sfx(api, "hawkCry"); }
        else if (r < 0.86) { e.state = "takeoff"; e.st = 0; e.glides = fz ? 2 : 1; sfx(api, "wingBeat"); }
        else { e.state = "retreat"; e.st = 0; e.aim = toP + Math.PI; }
      }
    } else if (st === "windSlash") {
      // a wing comes up and back, the claw at its thumb raised
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 6); e.face = Math.cos(e.aim) >= 0 ? 1 : -1; e.side = e.slashes % 2 ? -1 : 1;
      wings(e.side > 0 ? 0.6 : 0, e.side < 0 ? 0.6 : 0);
      if (u > (e.slashes ? 0.25 : 0.45)) { e.state = "slash"; e.st = 0; e.hitSet = {}; sfx(api, "whoosh"); }
    } else if (st === "slash") {
      // it sweeps across in front of it, the membrane open, the claw raking
      wings(e.side > 0 ? 1 : 0.2, e.side < 0 ? 1 : 0.2);
      tryMove(e, Math.cos(e.aim) * 90 * dt, Math.sin(e.aim) * 90 * dt);
      if (u < 0.2) for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; const dq = Math.hypot(q.x - e.x, q.y - e.y); if (dq < 66 && Math.cos(Math.atan2(q.y - e.y, q.x - e.x) - e.aim) > -0.1 && q._api.hurt(2, e.x, e.y, "wing")) e.hitSet[k] = 1; }
      if (u > 0.32) { e.slashes++; if (e.slashes < (fz ? 3 : 2) && d < 90) { e.state = "windSlash"; e.st = 0; } else { e.state = "crawl"; e.st = 0; e.cd = rnd(0.7, 1.1); } }
    } else if (st === "windCharge") {
      // down on its wrists, rocking, the eyes flaring
      if (u < 0.5) e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 5); e.face = Math.cos(e.aim) >= 0 ? 1 : -1;
      if (u > 0.65) { e.state = "charge"; e.st = 0; e.hitSet = {}; sfx(api, "bruteCharge"); }
    } else if (st === "charge") {
      // it runs on its wrists, terribly fast
      const v = 280 * Math.min(1, 0.4 + u * 3); e.moving = tryMove(e, Math.cos(e.aim) * v * dt, Math.sin(e.aim) * v * dt);
      if (hitAny(e, e.x + Math.cos(e.aim) * 14, e.y - 10, 22, 2, e.hitSet, "bat")) Combat.shake = Math.min(1, Combat.shake + 0.3);
      if (!e.moving || u > 0.75) { e.state = "crawl"; e.st = 0; e.cd = rnd(0.6, 1); if (!e.moving) { Combat.shake = Math.min(1, Combat.shake + 0.4); sfx(api, "stone"); } }
    } else if (st === "takeoff") {
      // great beats of the wings, and it rises
      e.flap += dt * 14; wings(1, 1); e.z = Math.min(46, e.z + dt * 70);
      if (u > 0.7) { e.state = "hover"; e.st = 0; }
    } else if (st === "hover") {
      e.flap += dt * 10; wings(1, 1); e.z = 46 + Math.sin(t * 6) * 3;
      const a = toP + Math.PI / 2; tryMove(e, Math.cos(a) * 40 * dt, Math.sin(a) * 40 * dt);
      if (u > 0.6) { e.state = "windGlide"; e.st = 0; e.aim = toP; e.lock = { x: P.x, y: P.y }; sfx(api, "hawkScream"); }
    } else if (st === "windGlide") {
      // the wings go out flat and still; it tips toward you
      e.flap = 0; wings(1, 1); e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 3); e.face = Math.cos(e.aim) >= 0 ? 1 : -1;
      if (u > 0.4) { e.state = "glide"; e.st = 0; e.hitSet = {}; }
    } else if (st === "glide") {
      // down across the floor, low and fast, through where you were
      e.z = Math.max(8, 46 - u * 90); const v = 330; e.moving = tryMove(e, Math.cos(e.aim) * v * dt, Math.sin(e.aim) * v * dt);
      if (hitAny(e, e.x, e.y - 8, 26, 2, e.hitSet, "bat")) Combat.shake = Math.min(1, Combat.shake + 0.3);
      if (!e.moving || u > 0.6 || !inCourt(e.x, e.y)) {
        e.glides--; if (e.glides > 0) { e.state = "takeoff"; e.st = 0.35; } else { e.state = "land"; e.st = 0; }
      }
    } else if (st === "land") { wings(0.3, 0.3); e.z = Math.max(0, e.z - dt * 120); if (u > 0.45) { e.state = "crawl"; e.st = 0; e.cd = rnd(0.5, 0.9); } }
    else if (st === "retreat") {
      // two hops back out of reach, then a scream
      const hop = (u % 0.4) / 0.4; e.z = Math.sin(hop * Math.PI) * 14; e.moving = tryMove(e, Math.cos(e.aim) * 150 * dt, Math.sin(e.aim) * 150 * dt); wings(0.4, 0.4);
      if (u > 0.8) { e.state = "screech"; e.st = 0; sfx(api, "hawkScream"); }
    } else if (st === "screech") { wings(0.7, 0.7); if (u > 0.6) { e.state = "crawl"; e.st = 0; e.cd = rnd(0.4, 0.8); } }
    else if (st === "frenzy") { wings(1, 1); e.flap += dt * 20; if (u > 1.2) { e.state = "crawl"; e.st = 0; e.cd = 0.4; } }
    else if (st === "windBite") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 8); if (u > 0.35) { e.state = "bite"; e.st = 0; e.hitSet = {}; sfx(api, "bite"); } }
    else if (st === "bite") {
      const k = Math.min(1, u / 0.15); tryMove(e, Math.cos(e.aim) * 220 * (1 - k) * dt, Math.sin(e.aim) * 220 * (1 - k) * dt);
      if (u < 0.2) for (const q of E.alive || []) { const kk = keyOf(q); if (e.hitSet[kk]) continue; if (Math.hypot(q.x - e.x - Math.cos(e.aim) * 18, q.y - e.y - Math.sin(e.aim) * 12) < 20 && q._api.hurt(2, e.x, e.y, "bat")) { e.hitSet[kk] = 1; e.hp = Math.min(e.max, e.hp + 70); L.fx.push({ kind: "drain", x: q.x, y: q.y - 10, to: e.id, t: 0, dur: 0.9, n: 12 }); } }
      if (u > 0.5) { e.state = "crawl"; e.st = 0; e.cd = rnd(0.5, 0.9); }
    } else if (st === "windSonar") {
      // the head up, the mouth wide: the air in front of it shivers
      wings(0.5, 0.5);
      if (u > 0.7) {
        e.state = "sonar"; e.st = 0; Combat.shake = Math.min(1, Combat.shake + 0.2);
        for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU + rnd(-0.05, 0.05); L.shots.push({ kind: "sonar", x: e.x + Math.cos(a) * 20, y: e.y - 16 + Math.sin(a) * 14, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170 * 0.85, t: 0, life: 6, r: 12, dmg: 2, s: 1, b: 0 }); }
      }
    } else if (st === "sonar") { if (u > 0.5) { e.state = "crawl"; e.st = 0; e.cd = rnd(0.6, 1.0); } }
  };
  // the sonar: a ring segment going out; off a wall it comes back weaker; it fades as it goes
  E.SHOT_TICK.sonar = (s, L, dt) => {
    s.s -= dt * 0.16;
    const nx = s.x + s.vx * dt * 2, ny = s.y + s.vy * dt * 2;
    if (Level.flyBlocked(nx, s.y)) { s.vx = -s.vx; s.s *= 0.72; s.b++; }
    if (Level.flyBlocked(s.x, ny)) { s.vy = -s.vy; s.s *= 0.72; s.b++; }
    s.dmg = s.s > 0.6 ? 2 : 1; s.r = 6 + s.s * 8;
    return s.s < 0.22 || s.b > 4;
  };
  E.SHOT_DRAW.sonar = (ctx, s, x, y, t) => {
    const a = Math.atan2(s.vy || 0, s.vx || 1), nx = -Math.sin(a), ny = Math.cos(a), st = s.s || 1, W = 6 + st * 10;
    for (let ring = 0; ring < 3; ring++) {
      const back = ring * 5, al = st * (1 - ring * 0.3);
      ctx.globalAlpha = Math.max(0, al);
      for (let k = -W; k <= W; k++) { const bow = (k / W) ** 2 * 5, px = x - Math.cos(a) * (back + bow) + nx * k, py = y - Math.sin(a) * (back + bow) + ny * k * 0.85; ctx.fillStyle = ring === 0 ? "#ffe0e8" : ring === 1 ? "#e07090" : "#802040"; ctx.fillRect(Math.round(px), Math.round(py), 1, 1); }
    }
    ctx.globalAlpha = 1;
  };

  // ---- drawing. Seen from above and in front, as the spider crab is: its four points on the ground (the two
  // thumbs at its wrists, the two hind feet) are planted and each steps on its own, the body passing over
  // them; the elbows ride high above its back, as a vampire bat's do when it walks. Painted into a buffer
  // each frame: fur in combed strokes lit from the upper left; the wings skin between finger bones,
  // translucent and veined, scalloped between the fingertips.
  const BW = 340, BH = 250, FX = 170, FY = 226;
  const FUR = [[18, 6, 10], [36, 12, 16], [58, 20, 24], [84, 30, 32], [114, 46, 42], [146, 70, 58]].map(pk);
  const FURR = [[30, 4, 10], [62, 10, 18], [96, 18, 26], [132, 28, 34], [170, 46, 44], [206, 80, 64]].map(pk);
  const MEM = [[22, 6, 12], [44, 10, 18], [70, 16, 26], [104, 28, 36], [146, 52, 58], [190, 98, 98]].map(pk);
  const ARM = [[16, 6, 8], [36, 14, 18], [60, 26, 28], [88, 42, 40], [120, 66, 58], [156, 100, 86]].map(pk);
  const SKIN = [[120, 40, 52], [170, 76, 86], [214, 122, 126], [240, 176, 170]].map(pk);
  const BONEW = pk([236, 228, 210]), BONED = pk([170, 156, 136]), MAW = pk([40, 4, 10]), TONGUE = pk([170, 30, 44]);
  // the four points on the ground, relative to the body: wrists out wide and forward, hind feet behind
  const HOME = [[38, 8], [-38, 8], [20, -16], [-20, -16]];
  function batFeet(e, dt) {
    const air = (e.z || 0) > 4, fast = e.state === "charge" || e.state === "bite";
    if (!e.feet) e.feet = HOME.map((h) => ({ x: e.x + h[0], y: e.y + h[1], fx: 0, fy: 0, tx: 0, ty: 0, u: 1, lift: 0 }));
    let stepping = e.feet.filter((f) => f.u < 1).length;
    e.feet.forEach((f, i) => {
      const hx = e.x + HOME[i][0], hy = e.y + HOME[i][1];
      if (air) { f.x += (hx - f.x) * Math.min(1, dt * 12); f.y += (hy - f.y) * Math.min(1, dt * 12); f.u = 1; f.lift = 0; return; }
      if (f.u < 1) {
        f.tx += (hx + (hx - f.fx) * 0.3 - f.tx) * Math.min(1, dt * 10); f.ty += (hy + (hy - f.fy) * 0.3 - f.ty) * Math.min(1, dt * 10);
        f.u = Math.min(1, f.u + dt / f.dur); const k = sm(f.u);
        f.x = f.fx + (f.tx - f.fx) * k; f.y = f.fy + (f.ty - f.fy) * k; f.lift = f.u < 1 ? Math.sin(f.u * Math.PI) * (i < 2 ? 12 : 6) : 0;
        if (f.u >= 1 && i < 2) e.thud = 0.15;
        return;
      }
      // the diagonal pairs go together (a wrist and the opposite foot), as a walking bat's do
      const lag = Math.hypot(hx - f.x, hy - f.y), pair = i === 0 || i === 3 ? 0 : 1, turn = ((e._fT || 0) * (fast ? 7 : 3.5)) % 2 | 0;
      if (lag > (fast ? 14 : 20) && (stepping < 2 || lag > 44) && (pair === turn || lag > 34)) { f.fx = f.x; f.fy = f.y; f.tx = hx; f.ty = hy; f.u = 0; f.dur = fast ? 0.09 : lag > 34 ? 0.12 : 0.2; stepping++; }
    });
    e._fT = (e._fT || 0) + dt;
  }
  // a triangle of wing skin. a: the wrist (or the shoulder); the edge b-c is free and scalloped when cut
  function skin(B, a, b, c, cut, red) {
    const minx = Math.floor(Math.min(a[0], b[0], c[0])), maxx = Math.ceil(Math.max(a[0], b[0], c[0])), miny = Math.floor(Math.min(a[1], b[1], c[1])), maxy = Math.ceil(Math.max(a[1], b[1], c[1]));
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(area) < 2) return;
    for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
      const w0 = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / area, w1 = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / area, w2 = 1 - w0 - w1;
      if (w0 < -0.01 || w1 < -0.01 || w2 < -0.01) continue;
      const s = w2 / Math.max(0.001, w1 + w2), sc = cut ? Math.sin(s * Math.PI) * 0.2 : 0;
      if (w0 < sc) continue;
      // thick and dark by the bones, thin toward the free edge (the light comes through it, redder); a vein
      // runs out from the wrist through the middle of each panel and branches
      const edge = w0 - sc, nearBone = Math.min(w1, w2) * (1 - w0);
      let k = edge < 0.04 ? 3 : edge < 0.16 ? 2 : 1;
      if (nearBone < 0.03) k = 0;
      if (Math.abs(s - 0.5 - Math.sin(w0 * 9) * 0.03) < 0.02 * (1 + w0) || (w0 < 0.4 && Math.abs(s - 0.3 - w0 * 0.2) < 0.014) || (w0 < 0.4 && Math.abs(s - 0.7 + w0 * 0.2) < 0.014)) k = Math.max(0, k - 1);
      const prev = F.get(B, x, y); if (prev && MEM.indexOf(prev) < 0) continue;
      put(B, x, y, red && k >= 2 ? MEM[k + 1] : MEM[k]);
    }
  }
  const put = (B, x, y, c) => F.put(B, Math.round(x), Math.round(y), c);
  function paint(e, B, t) {
    const st = e.state, z = Math.round(e.z || 0), fz = e.phase >= 2, FU = fz ? FURR : FUR;
    const crouch = st === "windCharge" ? 5 : st === "charge" ? 3 : st === "windSonar" || st === "screech" ? -5 : 0;
    const breathe = Math.sin(t * 2.4) * 1.2, by = FY - 34 - z + crouch + breathe, bx = FX;
    const feet = (e.feet || []).map((f) => [FX + (f.x - e.x), FY + (f.y - e.y) - f.lift]);
    const lean = Math.max(-6, Math.min(6, Math.cos(e.aim || 0) * (st === "slash" || st === "charge" ? 6 : 2)));
    // ---- the hind legs (thin, knees out and up), the feet's claws gripping the stone
    for (const i of [2, 3]) {
      const sd = i === 2 ? 1 : -1, hip = [bx + sd * 10, by - 12], ft = feet[i] || [bx + sd * 20, FY - 16 - z];
      const [kx, ky] = F.ik(hip[0], hip[1], ft[0], ft[1], 18, 20, sd > 0 ? -1 : 1);
      F.limb(B, [hip, [kx, ky], ft], [3.4, 2.2, 1.4], ARM, 2);
      for (let c2 = -1; c2 <= 1; c2++) { put(B, ft[0] + c2 * 2, ft[1] + 1, BONED); put(B, ft[0] + c2 * 2.5, ft[1] + 2, BONEW); }
    }
    // ---- the wings: shoulder, elbow (by the bones' lengths), wrist on the ground or out in the air; the
    // fingers fanned out with the skin between, or folded back along the forearm
    const arms = [];
    for (const sd of [1, -1]) {
      const open = Math.max(e.wing ? e.wing[sd > 0 ? 0 : 1] : 0, z > 4 ? 1 : 0), fl2 = Math.sin(e.flap || 0) * (z > 4 || st === "frenzy" ? 1 : 0);
      const S = [bx + sd * 12, by - 10], foot = feet[sd > 0 ? 0 : 1] || [bx + sd * 38, FY + 8];
      const airW = [S[0] + sd * 66, S[1] - 22 - fl2 * 26], W0 = [foot[0], foot[1] - 3];
      const W = [W0[0] + (airW[0] - W0[0]) * open, W0[1] + (airW[1] - W0[1]) * open];
      let [ex, ey] = F.ik(S[0], S[1], W[0], W[1], 38, 46, sd > 0 ? 1 : -1);
      { const [ex2, ey2] = F.ik(S[0], S[1], W[0], W[1], 38, 46, sd > 0 ? -1 : 1); if (ey2 < ey) { ex = ex2; ey = ey2; } }
      const E2 = [ex, ey];
      // the fingers: out and fanned when open; folded, they lie back along the forearm toward the elbow
      const back = Math.atan2(E2[1] - W[1], E2[0] - W[0]), out = sd > 0 ? 0 : Math.PI;
      const fan = [[-0.55, 74], [0.05, 66], [0.62, 54], [1.15, 40]];
      const tips = fan.map(([a, len], k) => {
        const aOpen = out + sd * a - sd * fl2 * 0.35, aShut = back + sd * (0.12 + k * 0.08);
        const da = Math.atan2(Math.sin(aOpen - aShut), Math.cos(aOpen - aShut)), ang = aShut + da * open, L = len * (0.45 + 0.55 * open);
        return [W[0] + Math.cos(ang) * L, W[1] + Math.sin(ang) * L * (open > 0.3 ? 1 : 0.8)];
      });
      const ankle = feet[sd > 0 ? 2 : 3] || [bx + sd * 20, FY - 16], hip = [bx + sd * 9, by - 14];
      arms.push({ sd, S, E2, W, tips, open });
      // the skin, from the leading fingers back to the ankle and the flank
      const red = fz || open > 0.5;
      skin(B, W, tips[0], tips[1], true, red); skin(B, W, tips[1], tips[2], true, red); skin(B, W, tips[2], tips[3], true, red);
      skin(B, W, tips[3], ankle, true, red); skin(B, W, ankle, hip, false, red); skin(B, S, E2, W, false, red); skin(B, W, hip, S, false, red);
    }
    // ---- the body: a heavy furred barrel, the fur combed back from the head, lit along the top
    const fur = (cx, cy, rx, ry, bristle) => {
      for (let y = -ry - 3; y <= ry + 3; y++) for (let x = -rx - 3; x <= rx + 3; x++) {
        const q = (x / rx) ** 2 + (y / ry) ** 2, tuft = K.noise((x + cx) * 0.5 + e.seed, (y + cy) * 0.22) * (bristle ? 0.5 : 0.25);
        if (q > 1 + tuft) continue;
        const nz = Math.sqrt(Math.max(0, 1 - Math.min(1, q))), stroke = Math.sin((x + cx) * 1.3 + (y + cy) * 0.45 + K.noise((x + cx) * 0.2, (y + cy) * 0.2) * 5);
        const l = F.lightOf((x / rx) * 0.9, (y / ry) * 0.9, nz) + stroke * 0.13;
        put(B, cx + x, cy + y, F.tone(FU, l, 2, 5));
      }
    };
    fur(bx, by - 8, 19, 16, fz); fur(bx + lean * 0.3, by + 6, 15, 11, fz);
    // ---- the arms' bones over the skin: upper arm, forearm (with its veins of fur), the fingers thin
    for (const A of arms) {
      F.limb(B, [A.S, A.E2, A.W], [4.4, 3.2, 2.2], ARM, 2); F.ell(B, A.E2[0], A.E2[1], 3.6, 3.2, ARM, 3, { ink: false });
      for (const tp of A.tips) F.limb(B, [A.W, [A.W[0] + (tp[0] - A.W[0]) * 0.5, A.W[1] + (tp[1] - A.W[1]) * 0.5 - A.open * 2], tp], [1.8, 1.3, 0.8], ARM, 2);
      // the thumb's hooked claw at the wrist
      const cx2 = A.W[0] + A.sd * 1, cy2 = A.W[1] + 2;
      put(B, cx2, cy2, BONED); put(B, cx2 + A.sd, cy2 + 1, BONEW); put(B, cx2 + A.sd * 2, cy2 + 2, BONEW); put(B, cx2 + A.sd * 2, cy2 + 3, BONED); put(B, cx2 + A.sd * 3, cy2 + 3, BONEW);
    }
    // ---- the head: low and forward, a pug face; ears tall, ribbed, pink inside; a leaf of a nose; fangs
    const hx = bx + lean, hy = by + 18 + (st === "windSonar" || st === "screech" ? -3 : 0);
    for (const sd of [-1, 1]) {
      const bxE = hx + sd * 6, byE = hy - 6, tipx = bxE + sd * 10, tipy = byE - 22 - (st === "windSonar" || st === "screech" ? 4 : 0);
      for (let k = 0; k <= 22; k++) {
        const u = k / 22, cx2 = bxE + (tipx - bxE) * u, cy2 = byE + (tipy - byE) * u, w = 6.5 * (1 - u) * (u < 0.15 ? 0.7 + u * 2 : 1);
        for (let o = -w; o <= w; o += 0.5) {
          const px = cx2 + o * 0.92, py = cy2 + o * sd * 0.35, inner = o * sd < w - 2 && o * sd > -w + 1.6 && u < 0.85;
          put(B, px, py, inner ? (Math.sin(u * 22) > 0.55 ? SKIN[0] : u < 0.4 ? SKIN[2] : SKIN[1]) : F.tone(FU, -o * sd * 0.1 + 0.2, 2, 4));
        }
      }
    }
    F.ell(B, hx, hy, 11, 9, FU, 2, { ink: false });
    // the brow ridges (furrowed), the eyes deep under them (their glow is drawn over, on the screen)
    for (const sd of [-1, 1]) { for (let k = 0; k < 5; k++) put(B, hx + sd * (2 + k), hy - 4 + (k < 2 ? 0 : 1), FU[0]); put(B, hx + sd * 4, hy - 2, MAW); put(B, hx + sd * 5, hy - 2, MAW); }
    // the nose leaf: a flap of bare skin above the snout, with the two nostrils
    for (let y = -2; y <= 3; y++) { const w = y < 0 ? 1 + (y + 2) : 3 - (y > 1 ? y - 1 : 0); for (let x = -w; x <= w; x++) put(B, hx + x, hy + y, y === 1 && Math.abs(x) === 1 ? MAW : x < 0 ? SKIN[2] : SKIN[1]); }
    put(B, hx, hy - 3, SKIN[1]); put(B, hx, hy - 4, SKIN[0]);
    // the mouth: shut, the fangs over the lip; open (to scream, to bite), a red maw, fangs above and below
    const op = st === "windSonar" || st === "sonar" || st === "screech" || st === "bite" || st === "windBite" || st === "frenzy" ? 1 : 0;
    if (op) {
      for (let y = 0; y <= 6; y++) { const w = 5 - Math.abs(y - 3) * 0.7; for (let x = -w; x <= w; x++) put(B, hx + x, hy + 5 + y, y > 3 && Math.abs(x) < 2 ? TONGUE : MAW); }
      for (const sd of [-1, 1]) { for (let y = 0; y < 4; y++) put(B, hx + sd * 3, hy + 5 + y, y < 3 ? BONEW : BONED); for (let y = 0; y < 3; y++) put(B, hx + sd * 2, hy + 11 - y, BONEW); }
    } else {
      for (let x = -4; x <= 4; x++) put(B, hx + x, hy + 5 + (Math.abs(x) > 2 ? -1 : 0), MAW);
      for (const sd of [-1, 1]) { put(B, hx + sd * 2, hy + 6, BONEW); put(B, hx + sd * 2, hy + 7, BONEW); put(B, hx + sd * 2, hy + 8, BONED); }
    }
    return { eyes: [[hx - 5, hy - 2], [hx + 4, hy - 2]] };
  }
  E.DRAW.bloodbat = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, B = e._fb || (e._fb = F.buf(BW, BH)), dt = F.dtOf(e, t);
    batFeet(e, dt);
    // its shadow on the floor (wide when its wings are open, and paler the higher it is)
    const spread = Math.max(e.wing ? e.wing[0] : 0, e.wing ? e.wing[1] : 0, (e.z || 0) > 4 ? 1 : 0), zz = e.z || 0;
    F.shadow(ctx, x, y - 4, 34 + spread * 70, 10 + spread * 6, Math.max(0.12, 0.38 - zz * 0.004));
    let P2 = null;
    F.figure(e, ctx, x, y, B, FX, FY, 1, fl, (B2) => { P2 = paint(e, B2, t); });
    P2 = P2 || e._ep || { eyes: [[FX - 5, FY - 18], [FX + 4, FY - 18]] }; e._ep = P2;
    const hot = e.phase >= 2 || e.state === "windCharge" || e.state === "windGlide" || e.state === "windBite" || e.state === "windSonar";
    for (const ep of P2.eyes) {
      const ex = x + ep[0] - FX, ey = y + ep[1] - FY;
      ctx.fillStyle = hot && Math.sin(t * 24) > 0.3 ? "#fff0e0" : "#ff3a2a"; ctx.fillRect(Math.round(ex), Math.round(ey), 2, 1);
      ctx.fillStyle = "rgba(255,60,40,0.5)"; ctx.fillRect(Math.round(ex) - 1, Math.round(ey), 1, 1); ctx.fillRect(Math.round(ex) + 2, Math.round(ey), 1, 1);
      if (g) L0.glow(g, ex + 1, ey, hot ? 7 : 5, "255,50,40", hot ? 0.4 : 0.25);
    }
    // dust kicked up where a wrist comes down; the air shivering in front of its mouth before the sonar
    if (e.thud > 0) { e.thud -= dt; if (Math.random() < 0.5 && e.feet) { const f = e.feet[(Math.random() * 2) | 0]; Combat.addPart({ x: f.x + rnd(-4, 4), y: f.y, vx: rnd(-20, 20), vy: rnd(-14, -4), g: 30, life: 0.5, col: "#3a3036", size: 2, kind: "debris" }); } }
    const mx = x + (P2.eyes[0][0] + P2.eyes[1][0]) / 2 - FX, my = y + P2.eyes[0][1] - FY + 9;
    if (e.state === "windSonar") for (let k = 0; k < 4; k++) { const r = (t * 50 + k * 8) % 32; ctx.globalAlpha = 1 - r / 32; for (let a = 0.3; a < Math.PI - 0.3; a += 0.08) { ctx.fillStyle = k % 2 ? "#ffd0dc" : "#e07090"; ctx.fillRect(Math.round(mx + Math.cos(a) * r), Math.round(my + Math.sin(a) * r * 0.7), 1, 1); } ctx.globalAlpha = 1; }
    if (e.state === "windSlash" || e.state === "windCharge" || e.state === "windGlide" || e.state === "windSonar" || e.state === "windBite") telegraph(ctx, x, y - 100 - zz, t);
    // the slash: a wide arc of torn air in front of it, white at the claw's leading edge, dark blood behind
    if (e.state === "slash" && e.st < 0.22) {
      const k = e.st / 0.22, a0 = (e.aim || 0) - 1.3 * (e.side || 1), a1 = (e.aim || 0) + 1.3 * (e.side || 1);
      for (let j = 0; j < 40; j++) { const ff = j / 39; if (ff > k) break; const a = a0 + (a1 - a0) * ff, fresh = k - ff;
        for (let r = 0; r < 4; r++) { const R = 44 + r * 6; ctx.fillStyle = fresh < 0.12 ? (r < 2 ? "#ffffff" : "#ffc0c0") : fresh < 0.35 ? (r < 2 ? "#e0405a" : "#801828") : "rgba(80,10,20,0.5)"; ctx.fillRect(Math.round(x + Math.cos(a) * R), Math.round(y - 16 + Math.sin(a) * R * 0.62), 2, 2); } }
    }
  };
  E.NET.bloodbat = {
    ser: (q, o) => { o.z = r1(q.z); o.w0 = r2(q.wing && q.wing[0]); o.w1 = r2(q.wing && q.wing[1]); o.fp = r2(q.flap); o.ph = q.phase; },
    app: (e, o) => { e.nz = o.z; e.wing = [o.w0, o.w1]; e.flap = o.fp; e.phase = o.ph; },
    tick: (e, dt) => { if (e.nz !== undefined) e.z = (e.z || 0) + (e.nz - (e.z || 0)) * Math.min(1, dt * 14); },
  };
})();
