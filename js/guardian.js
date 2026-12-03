// KIʻI HULI-NUI, the guardian of the Great Heiau: the boss of Zone 3, level 2.
// The clockwork that sleeps in the temple's statues (Kiʻi Huli, js/clockwork.js), grown into the temple's
// own guardian: it stands at the summit as a great carved image, its face the temple's face (the same Kū
// carving as the masks on the stair risers), and when the court is sealed it opens.
//   - The stone of its body swings apart in plates on brass hinges: inside, a cage of brass ribs round a
//     burning core, gears inside gears, all turning at different speeds.
//   - Eight jointed legs unfold from under it, each with three joints, the knees high over the body like a
//     spider's; it stands up tall and walks on them in a wrong, jerking way, legs twitching while it stands.
//   - The head rises on a long ratcheting neck and twists on it, too far, in jerks; its eyes burn.
//   - Its arms are LAZY-TONGS: zigzag scissor-linkages of brass bars that shoot out across the court (wide
//     and short when folded, long and flat when thrown out) with obsidian claws at their ends.
//   - Little jointed feelers hang under it and never stop moving.
// Its fighting:
//   TONG STRIKE: an arm cocks back and shoots out in a zigzag straight at where you are going; two or
//     three in a row, one arm then another (dodge sideways). The line it will take is scored on the ground.
//   TONG SWEEP: an arm thrown out long and swung round through a wide arc, low along the ground.
//   STOMP: it rears up on its legs and drives them down: a ring of breaking stone and lines of spikes
//     running out from it, then it stands open, venting steam, its core bare (hit it then).
//   SAW-GEARS: it opens its chest and spits out spinning gears that roll across the court, ricocheting.
//   SCUTTLE: it runs to another part of the court, too fast, legs everywhere.
// Below half it CONTORTS: the stone falls off it in slabs, its face splits down the middle and opens on a
// brass face of many eyes, more arms ratchet out of it (six), and every tong forks at its end into two
// claws. Faster, and two new attacks:
//   FAN: three tongs at once in a spread, forking as they come.
//   BLOOM: all six arms thrown out at once in a star round it, the star turning: get between the arms.
(function () {
  const E = window.Enemies, F = window.Folk, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2;
  const { rnd, tryMove, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const c = PAL.css;
  ST.hulinui = { hp: 1750, r: 30, mat: "stone", kb: 0, boss: true, noStun: true, big: 44, frameTop: 172, name: "KIʻI HULI-NUI, GUARDIAN OF THE HEART", colors: [c(PAL.R.ruin[4]), c(PAL.R.brass[4]), c(PAL.R.sun[5])] };
  const WAKE = 2.8, CONTORT = 2.4, NECK0 = 14, NECK1 = 30, CORE0 = 26, CORE1 = 36;

  // ---- parts made once: the face (Sculpt's Kū face), in RotSprite frames whole and split; its eyes; the
  // stone plates of the body
  let PARTS = null;
  function parts() {
    if (PARTS) return PARTS;
    const FW = 42, FH = 50, face = Sculpt.face(FW, FH, { seed: 31, lichen: 0.3, cracks: 2 });
    const half = (x0, w) => { const [cv, cx] = K.canvas(w, FH); cx.drawImage(face, -x0, 0); return cv; };
    const L = half(0, FW / 2), Rr = half(FW / 2, FW / 2);
    const rf = (img, w, px, py) => L0.rotFrames(img, 0, 0, w, FH, px, py, 48);
    // the pupils (code 4 of the carving), left and right
    const eyes = [[0, 0, 0], [0, 0, 0]];
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const u = (x + 0.5 - FW / 2) / (FW / 2); if (Sculpt.faceField(u, y / FH).code === 4) { const s = x < FW / 2 ? 0 : 1; eyes[s][0] += x; eyes[s][1] += y; eyes[s][2]++; } }
    const eye = eyes.map(([sx, sy, n]) => (n ? [sx / n - FW / 2, sy / n - (FH - 4)] : [0, -30]));
    // a plate of the body: carved stone (bands of niho, a groove down it), weathered like the temple's
    const plate = (w, h, seed) => {
      const [cv, cx] = K.canvas(w, h), im = cx.createImageData(w, h), d = new Uint32Array(im.data.buffer), S = PAL.R.ruin;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const edge = Math.min(x, w - 1 - x, y, h - 1 - y); if (edge < 0) continue;
        const round = (x < 3 && y < 3 && Math.hypot(3 - x, 3 - y) > 3.2) || (x > w - 4 && y < 3 && Math.hypot(x - (w - 4), 3 - y) > 3.2); if (round) continue;
        let k = 3 + (x < w * 0.35 ? 1 : 0) - (y > h * 0.8 ? 1 : 0);
        const band = Math.floor(y / 11), fy = y % 11, fx = (x % 6);
        if (fy < 5 && fy >= Math.abs(fx - 2.5) - 0.5) k = band % 2 ? 1 : 5;          // niho, alternating cut and raised
        if (fy === 5 || fy === 10) k = 2;
        if (Math.abs(x - w * 0.5) < 0.7) k = 1;
        const col = S[Math.max(0, Math.min(S.length - 1, k))]; d[y * w + x] = (255 << 24) | (col[2] << 16) | (col[1] << 8) | col[0];
      }
      cx.putImageData(im, 0, 0); Sculpt.realize(cv, { relief: 0.9, lichen: 0.35, pits: 0.05, grime: 0.6, cracks: 2, chips: 0.15, seed });
      const dd = new Uint32Array(cx.getImageData(0, 0, w, h).data.buffer.slice(0));
      return { w, h, d: dd };
    };
    return (PARTS = { FW, FH, whole: rf(face, FW, FW / 2, FH - 4), left: rf(L, FW / 2, FW / 2, FH - 4), right: rf(Rr, FW / 2, 0, FH - 4), eye, plates: [plate(30, 66, 3), plate(30, 66, 8), plate(22, 40, 13)] });
  }

  // ---- the arms: lazy-tongs. Arm k's base sits on the body at angle phi round the core; an arm has a ground
  // angle a (from the guardian's feet), a reach len (the distance on the ground to its claw), a fork (0..1)
  const armBase = (k, n) => { const phi = -Math.PI / 2 + ((k + 0.5) / n - 0.5) * 2.6 + (k % 2 ? 0.12 : -0.12); return phi; };
  function setupArms(e, n) {
    while (e.arms.length < n) { const k = e.arms.length; e.arms.push({ a: armBase(k, n) * 0 + (k % 2 ? 0.4 : Math.PI - 0.4) + rnd(-0.3, 0.3), len: 0, fork: 0, tw: rnd(0, 6), on: 0 }); }
  }
  E.SETUP.hulinui = (e) => {
    e.state = "dormant"; e.wake = 0; e.phase = 1; e.split = 0; e.lift = 0; e.cd = 1.4; e.hitSet = {}; e.hitT = {}; e.arms = []; setupArms(e, 3);
    e.headA = 0; e.headT = 0; e.headGoal = 0; e.spin = 0; e.plateOff = 0; e.act = []; e.vent = 0; e.home = { x: e.x, y: e.y };
  };
  // where you will be in k seconds
  const lead = (P, k) => [P.x + (P.vx || 0) * k, P.y + (P.vy || 0) * k];
  // a hero within w of the ground segment from (x0,y0) to (x1,y1)
  const segHit = (q, x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((q.x - x0) * dx + (q.y - y0) * dy) / L2)); return Math.hypot(q.x - (x0 + dx * u), q.y - (y0 + dy * u)) < w; };
  function inCourt(L, x, y, pad) { const R = L.arena && L.arena.rect; if (!R) return true; pad = pad || 40; return x > R[0] * 32 + pad && x < (R[2] + 1) * 32 - pad && y > R[1] * 32 + pad && y < (R[3] + 1) * 32 - pad; }

  AI.hulinui = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x), ph2 = e.phase >= 2, spd = ph2 ? 1.3 : 1;
    e.moving = false; e.armor = 1; e.untouchable = false;
    // the head: jerks to a new twist every so often (too far, in the second phase), snapping there
    e.headT -= dt; if (e.headT <= 0) { e.headGoal = (Math.random() - 0.5) * (ph2 ? 2.6 : 0.7) + (ph2 && Math.random() < 0.12 ? Math.PI : 0); e.headT = rnd(0.25, ph2 ? 0.8 : 1.4); }
    e.headA += angDiff(e.headGoal, e.headA) * Math.min(1, dt * 18);
    // folded arms twitch against the body
    for (const A of e.arms) if (!A.on) { A.len += (14 + Math.sin(t * 3 + A.tw) * 3 - A.len) * Math.min(1, dt * 8); }
    if (e.state === "dormant") {
      e.untouchable = true;
      if (e.enter === "wake" || d < 150) { e.state = "waking"; e.st = 0; e.enter = null; sfx(api, "stoneWake"); }
      return;
    }
    if (e.state === "waking") {
      e.untouchable = true; e.wake = Math.min(1, e.st / WAKE);
      if (Math.random() < 0.6) Combat.addPart({ x: e.x + rnd(-40, 40), y: e.y - rnd(10, 110), vx: rnd(-30, 30), vy: rnd(-10, 20), g: 240, life: 0.7, col: c(PAL.R.ruin[Math.random() > 0.5 ? 4 : 2]), size: Math.random() < 0.3 ? 2 : 1, kind: "debris" });
      if (e.wake > 0.2 && !e.s1) { e.s1 = 1; sfx(api, "stoneGrind"); Combat.shake = Math.min(1, Combat.shake + 0.35); }
      if (e.wake > 0.5 && !e.s2) { e.s2 = 1; sfx(api, "stoneGrind"); Combat.shake = Math.min(1, Combat.shake + 0.3); }
      if (e.wake > 0.8 && !e.s3) { e.s3 = 1; sfx(api, "chitter"); }
      if (e.st > WAKE) { e.state = "stalk"; e.st = 0; e.wake = 1; e.cd = 0.8; }
      return;
    }
    // below half: it contorts
    if (e.phase === 1 && e.hp < e.max * 0.5 && e.state !== "contort") { e.phase = 2; e.state = "contort"; e.st = 0; for (const A of e.arms) A.on = 0; sfx(api, "stoneGrind"); Combat.shake = Math.min(1, Combat.shake + 0.5); return; }
    if (e.state === "contort") {
      e.armor = 0.5; const u = e.st / CONTORT;
      e.split = sm((u - 0.15) / 0.5); e.plateOff = sm(u / 0.45);
      if (Math.random() < 0.8 * (1 - u)) Combat.addPart({ x: e.x + rnd(-36, 36), y: e.y - rnd(30, 120), vx: rnd(-80, 80), vy: rnd(-60, 10), g: 300, life: rnd(0.6, 1.1), col: c(PAL.R.ruin[(Math.random() * 6) | 0]), size: Math.random() < 0.4 ? 3 : 2, kind: "debris" });
      const want = 3 + Math.min(3, Math.floor(u * 4)); if (e.arms.length < want) { setupArms(e, want); sfx(api, "stoneGrind"); Combat.shake = Math.min(1, Combat.shake + 0.15); }
      if (e.st > CONTORT) { setupArms(e, 6); e.split = 1; e.plateOff = 1; e.state = "stalk"; e.st = 0; e.cd = 0.5; sfx(api, "chitter"); }
      return;
    }
    const st = e.state, u = e.st * spd, arms = e.arms;
    const idle = () => { for (const A of arms) A.on = 0; e.state = "stalk"; e.st = 0; };
    const cock = (A, a) => { A.on = 1; A.a += angDiff(a, A.a) * Math.min(1, dt * 10); A.len += (8 - A.len) * Math.min(1, dt * 10); };
    if (st === "stalk" || st === "idle") {
      e.state = "stalk"; e.cd -= dt * spd; e.lift += (0 - e.lift) * Math.min(1, dt * 6);
      // it keeps a middling distance, sidling, in jerks
      const want = 120, step = Math.sin(t * 7 + e.seed) > -0.2;
      if (step) { const a = toP + (d > want + 30 ? 0 : d < want - 30 ? Math.PI : Math.PI / 2 * (Math.sin(t * 0.4 + e.seed) > 0 ? 1 : -1)); const nx = e.x + Math.cos(a) * 40 * spd * dt, ny = e.y + Math.sin(a) * 40 * spd * dt; if (inCourt(L, nx, ny)) e.moving = tryMove(e, nx - e.x, ny - e.y); }
      e.face = Math.cos(toP) >= 0 ? 1 : -1;
      if (e.cd > 0) return;
      const r = Math.random();
      if (d < 85 && r < 0.4) { e.state = "windStomp"; e.st = 0; sfx(api, "inhale"); }
      else if (ph2 && r < 0.22) { e.state = "windBloom"; e.st = 0; sfx(api, "stoneGrind"); }
      else if (d < 150 && r < 0.62) { e.state = "windSweep"; e.st = 0; e.act = [(Math.random() * arms.length) | 0]; e.sw = Math.random() < 0.5 ? 1 : -1; sfx(api, "stoneGrind"); }
      else if (r < 0.8) { e.state = "windTong"; e.st = 0; e.tongs = 0; e.tongN = ph2 ? 3 : 2 + (Math.random() < 0.5 ? 1 : 0); pickTongs(e, ph2); sfx(api, "stoneGrind"); }
      else if (r < 0.92) { e.state = "windGears"; e.st = 0; sfx(api, "inhale"); }
      else { e.state = "scuttle"; e.st = 0; let best = null; for (let k = 0; k < 14 && !best; k++) { const a = rnd(0, TAU), rr = rnd(120, 200), x = e.x + Math.cos(a) * rr, y = e.y + Math.sin(a) * rr; if (inCourt(L, x, y, 60)) best = [x, y]; } e.to = best || [e.home.x, e.home.y]; sfx(api, "chitter"); }
      return;
    }
    if (st === "windTong") {
      // the arms to throw cock back, the claws open; it locks on where you are going
      const [lx, ly] = lead(P, 0.3), a0 = Math.atan2(ly - e.y, lx - e.x), D = Math.min(250, Math.hypot(lx - e.x, ly - e.y) + 24);
      e.act.forEach((k, i) => { const A = arms[k]; cock(A, a0 + (e.act.length > 1 ? (i - (e.act.length - 1) / 2) * 0.42 : 0)); A.goal = D; A.fork = 0; });
      e.face = Math.cos(a0) >= 0 ? 1 : -1;
      if (u > (e.tongs ? 0.34 : 0.55)) { e.state = "tong"; e.st = 0; e.hitSet = {}; sfx(api, "whoosh"); }
      return;
    }
    if (st === "tong") {
      // out like a shot (0.14s), held a moment, then ratcheted back
      const out = u < 0.14 ? sm(u / 0.14) : u < 0.34 ? 1 : 1 - sm((u - 0.34) / 0.26);
      for (const k of e.act) { const A = arms[k]; A.len = 8 + (A.goal - 8) * out; A.fork = ph2 ? sm((u - 0.06) / 0.14) : 0; }
      if (u < 0.36) for (const k of e.act) {
        const A = arms[k], tx = e.x + Math.cos(A.a) * A.len, ty = e.y + Math.sin(A.a) * A.len;
        const tips = A.fork > 0.3 ? [A.a - 0.3 * A.fork, A.a + 0.3 * A.fork].map((a2) => [tx + Math.cos(a2) * 22 * A.fork, ty + Math.sin(a2) * 22 * A.fork]) : [[tx, ty]];
        for (const q of E.alive || []) { const kk = keyOf(q); if (e.hitSet[kk]) continue; for (const [px, py] of tips) if (Math.hypot(q.x - px, q.y - py) < 17 && q._api.hurt(2, px, py, "tongs")) { e.hitSet[kk] = 1; Combat.shake = Math.min(1, Combat.shake + 0.2); break; } }
      }
      if (u > 0.62) {
        e.tongs++;
        if (e.tongs < e.tongN) { pickTongs(e, ph2); e.state = "windTong"; e.st = 0; sfx(api, "stoneGrind"); }
        else { idle(); e.cd = rnd(0.7, 1.2); }
      }
      return;
    }
    if (st === "windSweep") {
      const A = arms[e.act[0]], a0 = toP - e.sw * 1.35; cock(A, a0); A.goal = 175;
      if (u > 0.6) { e.state = "sweep"; e.st = 0; e.hitSet = {}; A.a0 = A.a; sfx(api, "whoosh"); }
      return;
    }
    if (st === "sweep") {
      const A = arms[e.act[0]], out = sm(u / 0.16), turn = sm((u - 0.12) / 0.7);
      A.len = 8 + (A.goal - 8) * (u < 0.95 ? out : 1 - sm((u - 0.95) / 0.3)); A.a = A.a0 + e.sw * 2.7 * turn; A.fork = ph2 ? 1 : 0;
      if (u > 0.1 && u < 0.95) { const tx = e.x + Math.cos(A.a) * A.len, ty = e.y + Math.sin(A.a) * A.len; for (const q of E.alive || []) { const kk = keyOf(q); if (e.hitSet[kk]) continue; if (segHit(q, e.x, e.y, tx, ty, 13) && Math.hypot(q.x - e.x, q.y - e.y) > 26 && q._api.hurt(2, tx, ty, "tongs")) e.hitSet[kk] = 1; } }
      if (u > 1.3) { idle(); e.cd = rnd(0.7, 1.1); }
      return;
    }
    if (st === "windStomp") {
      // it rears up on its legs, the forelegs lifted, the core flaring
      e.lift = sm(u / 0.7) * 22;
      if (u > 0.8) {
        e.state = "stomp"; e.st = 0; e.lift = -4;
        L.fx.push({ kind: "quake", x: e.x, y: e.y + 2, t: 0, dur: 0.6, R: 118, dmg: 2 });
        const n = ph2 ? 8 : 5, a0 = toP;
        for (let k = 0; k < n; k++) { const a = a0 + (k / n) * TAU, len = 190; L.fx.push({ kind: "spikes", x: e.x + Math.cos(a) * 30, y: e.y + Math.sin(a) * 22, x2: e.x + Math.cos(a) * len, y2: e.y + Math.sin(a) * len * 0.9, t: 0, dur: 1.4, dmg: 2 }); }
        Combat.shake = Math.min(1, Combat.shake + 0.6); sfx(api, "stone"); sfx(api, "spikes");
      }
      return;
    }
    if (st === "stomp") { e.lift += (0 - e.lift) * Math.min(1, dt * 8); if (u > 0.4) { e.state = "vent"; e.st = 0; } return; }
    if (st === "vent") {
      // open and venting: its core bare (it takes more from every blow)
      e.armor = 1.6; e.vent = 1;
      if (Math.random() < 0.5) Combat.addPart({ x: e.x + rnd(-30, 30), y: e.y - rnd(40, 100), vx: rnd(-20, 20), vy: rnd(-60, -30), g: -20, life: rnd(0.6, 1.1), col: Math.random() < 0.5 ? "#e8ecf0" : "#b8c0c8", size: 2, kind: "smoke" });
      if (u > (ph2 ? 1.0 : 1.4)) { e.vent = 0; idle(); e.cd = rnd(0.4, 0.8); }
      return;
    }
    if (st === "windGears") {
      e.vent = Math.min(1, u / 0.4);
      if (u > 0.55) {
        const n = ph2 ? 5 : 3;
        for (let k = 0; k < n; k++) { const a = toP + (k - (n - 1) / 2) * 0.32, sp = 150 + k * 6; L.shots.push({ kind: "sawgear", x: e.x + Math.cos(a) * 26, y: e.y + Math.sin(a) * 18, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 3.4, r: 11, dmg: 2, spin: 0 }); }
        e.state = "gearsOut"; e.st = 0; sfx(api, "throw"); Combat.shake = Math.min(1, Combat.shake + 0.2);
      }
      return;
    }
    if (st === "gearsOut") { e.vent = Math.max(0, 1 - u / 0.4); if (u > 0.6) { e.vent = 0; idle(); e.cd = rnd(0.8, 1.3); } return; }
    if (st === "scuttle") {
      // too fast, in a wrong zigzag
      const [tx, ty] = e.to, a = Math.atan2(ty - e.y, tx - e.x) + Math.sin(u * 22) * 0.6;
      e.moving = tryMove(e, Math.cos(a) * 190 * dt, Math.sin(a) * 190 * dt); e.face = Math.cos(a) >= 0 ? 1 : -1;
      if (Math.hypot(tx - e.x, ty - e.y) < 16 || u > 1.3) { idle(); e.cd = rnd(0.3, 0.6); }
      return;
    }
    if (st === "windBloom") {
      // every arm drawn in, the body shuddering, the eyes flaring
      arms.forEach((A, k) => cock(A, e.spin + (k / arms.length) * TAU));
      if (u > 0.85) { e.state = "bloom"; e.st = 0; e.hitT = {}; e.bloomA = e.spin; e.bloomDir = Math.random() < 0.5 ? 1 : -1; sfx(api, "whoosh"); Combat.shake = Math.min(1, Combat.shake + 0.3); }
      return;
    }
    if (st === "bloom") {
      // all of them out at once in a star, and the star turns
      const out = u < 0.2 ? sm(u / 0.2) : u < 2.0 ? 1 : 1 - sm((u - 2.0) / 0.4), turn = e.bloomA + e.bloomDir * 1.5 * sm((u - 0.15) / 1.9);
      arms.forEach((A, k) => { A.on = 1; A.a = turn + (k / arms.length) * TAU; A.len = 8 + 205 * out; A.fork = sm((u - 0.1) / 0.3); });
      if (u > 0.15 && u < 2.1) for (const q of E.alive || []) {
        const kk = keyOf(q); if (t - (e.hitT[kk] ?? -9) < 0.7) continue;
        for (const A of arms) { const tx = e.x + Math.cos(A.a) * A.len, ty = e.y + Math.sin(A.a) * A.len; if (segHit(q, e.x, e.y, tx, ty, 11) && Math.hypot(q.x - e.x, q.y - e.y) > 28 && q._api.hurt(2, tx, ty, "tongs")) { e.hitT[kk] = t; break; } }
      }
      if (u > 2.45) { e.state = "vent"; e.st = 0; for (const A of arms) A.on = 0; }
      return;
    }
  };
  function pickTongs(e, ph2) {
    const n = e.arms.length, k0 = (e.lastArm = ((e.lastArm || 0) + 1 + ((Math.random() * (n - 1)) | 0)) % n);
    e.act = ph2 ? [k0, (k0 + 2) % n, (k0 + 4) % n] : [k0];
    for (const A of e.arms) A.on = 0;
  }

  // ---- saw-gears: spinning brass wheels that roll across the court and ricochet off the walls
  E.SHOT_TICK.sawgear = (s, L, dt) => {
    s.spin += dt * 22;
    if (Level.flyBlocked(s.x + s.vx * dt * 3, s.y)) { s.vx = -s.vx; Combat.shake = Math.min(1, Combat.shake + 0.05); }
    if (Level.flyBlocked(s.x, s.y + s.vy * dt * 3)) { s.vy = -s.vy; Combat.shake = Math.min(1, Combat.shake + 0.05); }
    return false;
  };
  E.SHOT_DRAW.sawgear = (ctx, s, x, y, t) => {
    const BR = PAL.R.brass, OB = PAL.R.obsidian, X = Math.round(x), Y = Math.round(y) - 7, R = 8, a0 = s.spin || 0;
    ctx.fillStyle = "rgba(10,12,16,0.3)"; ctx.fillRect(X - 7, Math.round(y) + 1, 15, 3);
    for (let yy = -R - 2; yy <= R + 2; yy++) for (let xx = -R - 2; xx <= R + 2; xx++) {
      const d = Math.hypot(xx + 0.5, yy + 0.5), th = Math.atan2(yy + 0.5, xx + 0.5) - a0, tooth = Math.cos(th * 10) > 0.15;
      if (d > R + 1.5 || (d > R - 0.3 && !tooth)) continue;
      let col;
      if (d > R + 0.6) col = PAL.INK; else if (d > R - 0.3) col = (xx + yy < 0 ? BR[6] : BR[4]);
      else if (d < 1.6) col = OB[0]; else if (d < 2.8) col = BR[5];
      else if (Math.abs(d - (R - 2)) < 0.7) col = BR[2];
      else col = Math.cos(th * 3) > 0.75 ? BR[1] : (xx + yy < 0 ? BR[5] : BR[3]);
      ctx.fillStyle = c(col); ctx.fillRect(X + xx, Y + yy, 1, 1);
    }
    // sparks off its teeth where it bites the ground
    for (let k = 0; k < 3; k++) { const ph = ((t * 6 + k / 3) % 1); ctx.fillStyle = k % 2 ? "#fff6c8" : c(PAL.R.sun[4]); ctx.fillRect(Math.round(X - Math.sign(s.vx || 1) * ph * 10), Math.round(Y + R - ph * 6 + k), 1, 1); }
  };

  // ---- drawing
  const W = 320, H = 300, FX = 160, FY = 286;
  function blit(B, P, X, Y, sx, flipX) {
    // a plate, squeezed to sx of its width (a hinge swinging it open), its far edge first
    const w2 = Math.max(1, Math.round(P.w * sx));
    for (let y = 0; y < P.h; y++) for (let x = 0; x < w2; x++) { const sx0 = flipX ? P.w - 1 - Math.floor(x / sx) : Math.floor(x / sx); const v = P.d[y * P.w + Math.min(P.w - 1, sx0)]; if (v >>> 24 > 100) F.put(B, X + (flipX ? -x : x), Y + y, sx < 0.7 && x === (flipX ? 0 : w2 - 1) ? F.INK : v); }
  }
  function paint(e, B, t, G) {
    const P = parts(), BR = F.ramp("brass"), OB = F.ramp("obsidian"), U = F.ramp("sun"), KO = F.ramp("koa");
    const w = e.wake || 0, st = e.state, ph2 = e.phase >= 2, lift = e.lift || 0;
    const open = sm((w - 0.15) / 0.35), rise = sm((w - 0.35) / 0.4);
    const shudder = st === "waking" || st === "contort" || st === "windBloom" ? Math.round(Math.sin(t * 50) * 1.2) : 0;
    const coreY = FY - CORE0 - rise * CORE1 - lift, cx = FX + shudder;
    // it walks on two great legs, jointed backward like a bird's (the hock high, the foot long, three brass
    // claws splayed on the ground), the body rocking over them as it strides; and it leans on two crutches, long
    // thin arms it plants ahead of itself like a lame man's canes. Below half, two more legs hang off it,
    // kicking at nothing.
    const legs = [], stride = 14 * G.mv;
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1, p = ((G.ph / Math.PI + i) % 2 + 2) % 2;
      let s2, lf = 0; if (p < 1) s2 = stride * (1 - 2 * p); else { const q = p - 1; s2 = stride * (-1 + 2 * sm(q)); lf = Math.sin(Math.PI * q) * 12 * G.mv; }
      const stomp = st === "windStomp" ? lift * 1.4 : 0;
      const fx = cx + side * (16 + 10 * rise) + s2, fy = FY + side * 6 * rise - lf - (i === 0 ? stomp : 0);
      const hx = cx + side * 12, hy = coreY + 14;
      const kx = hx + side * 4 + 10 * rise, ky = hy + (fy - hy) * 0.32;                   // the knee forward
      const ax = fx - 12 * rise - side * 2, ay = fy - 16 * rise;                          // the hock high and back
      legs.push({ near: i === 1, side, pts: [[hx, hy], [kx, ky], [ax, ay], [fx, fy]] });
    }
    const leg = (Lg) => {
      if (rise < 0.04) return;
      const [h, k, a, f] = Lg.pts, b = Lg.near ? 4 : 3;
      F.limb(B, [h, k], [5.2, 4], BR, b);
      F.limb(B, [k, a], [3.6, 2.6], OB, b);
      F.limb(B, [a, f], [2.4, 1.6], OB, b - 1);
      for (const tx of [-5, 3, 9]) F.limb(B, [f, [f[0] + tx, f[1] + 2]], [1.4, 0.6], BR, 4);          // the claws
      F.ell(B, k[0], k[1], 4.4, 4.4, BR, b + 1); F.put(B, k[0] - 1, k[1] - 2, BR[6]);
      F.ell(B, a[0], a[1], 3, 3, BR, b);
      for (let y2 = h[1] + 2; y2 < k[1] - 3; y2 += 4) F.put(B, h[0] + (k[0] - h[0]) * ((y2 - h[1]) / (k[1] - h[1])), y2, BR[1]);   // pistons' rings
    };
    // the crutches: planted alternately ahead, lifted and swung forward
    const crutch = (side, near) => {
      if (rise < 0.3) return;
      const p = ((G.ph / Math.PI + (side > 0 ? 0.5 : 1.5)) % 2 + 2) % 2, sw = p < 1 ? 1 - 2 * p : -1 + 2 * sm(p - 1), up = p >= 1 ? Math.sin(Math.PI * (p - 1)) * 10 * G.mv : 0;
      const sx = cx + side * 20, sy = coreY - 8, tx2 = cx + side * (34 + 6 * rise) + sw * 10 * G.mv + 12, ty2 = FY - 2 + side * 3 - up;
      const jx = (sx + tx2) / 2 + side * 6, jy = Math.min(sy, ty2) - 18 - (ph2 ? 10 : 0);
      F.limb(B, [[sx, sy], [jx, jy]], [1.8, 1.4], BR, near ? 4 : 3);
      F.limb(B, [[jx, jy], [tx2, ty2]], [1.3, 0.8], OB, near ? 4 : 3);
      F.ell(B, jx, jy, 2.2, 2.2, BR, 5);
      F.put(B, tx2, ty2, OB[6]);
    };
    // the extra legs of the second phase, hanging and kicking
    const dangle = (side) => {
      if (!ph2) return;
      const hx = cx + side * 18, hy = coreY + 6, k1 = Math.sin(t * 9 + side) * 0.6, kx = hx + side * 10, ky = hy + 12 + k1 * 4, fx = kx + side * 6 + Math.sin(t * 13 + side * 2) * 4, fy = ky + 14;
      F.limb(B, [[hx, hy], [kx, ky], [fx, fy]], [2, 1.6, 0.8], OB, 2); F.ell(B, kx, ky, 2, 2, BR, 3);
    };
    crutch(-1, false); dangle(-1);
    for (const Lg of legs) if (!Lg.near) leg(Lg);
    // the feelers under it: thin jointed brass, never still
    const nf = ph2 ? 9 : 5;
    if (rise > 0.3) for (let k = 0; k < nf; k++) {
      const x0 = cx - 18 + (k * 36) / (nf - 1), y0 = coreY + 26, a1 = Math.PI / 2 + Math.sin(t * 3.1 + k * 1.7) * 0.6, l1 = 10 + (k % 3) * 3, x1 = x0 + Math.cos(a1) * l1, y1 = y0 + Math.sin(a1) * l1;
      const a2 = a1 + Math.sin(t * 5.3 + k) * 0.9, x2 = x1 + Math.cos(a2) * l1 * 0.8, y2 = y1 + Math.sin(a2) * l1 * 0.8;
      F.line(B, x0, y0, x1, y1, BR[2]); F.line(B, x1, y1, x2, y2, BR[1]); F.put(B, x1, y1, BR[5]); F.put(B, x2, y2, OB[4]);
    }
    // the body: a cage of brass ribs round gears round a burning core
    const gs = t * (w >= 1 ? 1.6 : 4 * open) * (ph2 ? 1.5 : 1), vent = e.vent || 0;
    if (open > 0.05) {
      for (let k = -3; k <= 3; k++) { const rx = 24 + Math.abs(k) * 0.5; for (let a = -1.3; a <= 1.3; a += 0.05) { const px = cx + Math.sin(a) * rx * (k / 3.4), py = coreY + Math.cos(a + Math.PI) * 30; F.put(B, px, py, Math.abs(a) > 1.1 ? BR[1] : k < 0 ? BR[4] : BR[3]); } }
      gear(B, cx, coreY, 13, 14, gs, BR, 3);
      gear(B, cx - 12, coreY - 14, 7, 9, -gs * 1.9, BR, 4);
      gear(B, cx + 13, coreY - 10, 6, 8, -gs * 2.2, BR, 3);
      gear(B, cx + 9, coreY + 15, 7, 9, gs * 1.6, BR, 3);
      gear(B, cx - 11, coreY + 13, 5, 7, -gs * 2.6, BR, 4);
      if (ph2) { gear(B, cx - 20, coreY - 2, 5, 7, gs * 3, BR, 2); gear(B, cx + 21, coreY + 3, 5, 7, -gs * 3, BR, 2); }
      const pulse = Math.sin(t * (6 + vent * 10)) > 0, cr = 4.5 + vent * 2;
      F.ell(B, cx, coreY, cr, cr, U, pulse ? 5 : 4, { flat: false }); F.put(B, cx - 1, coreY - 1, U[6]); F.put(B, cx, coreY - 1, U[6]);
    }
    // the stone plates, swung open on their hinges (gone in the second phase, fallen)
    const po = e.plateOff || 0;
    if (po < 1) {
      const sw = 1 - open * 0.62, drop = po * 60;
      const [pl, pr, pt] = P.plates;
      blit(B, pl, Math.round(cx - 1 - open * 6), Math.round(coreY - 36 + drop), sw, true);
      blit(B, pr, Math.round(cx + 1 + open * 6), Math.round(coreY - 36 + drop * 1.2), sw, false);
      if (open > 0.1) for (const s of [-1, 1]) { const hx = cx + s * (Math.round(open * 6) + 2), hy = coreY - 30 + drop; F.ell(B, hx, hy, 2, 2, BR, 4); F.ell(B, hx, hy + 52, 2, 2, BR, 4); }
      if (rise < 0.5) blit(B, pt, cx - 11, coreY + 28 + Math.round(rise * 12), 1, false);       // the skirt stone in front, while it still crouches
    }
    for (const Lg of legs) if (Lg.near) leg(Lg);
    dangle(1); crutch(1, true);
  }
  function gear(B, cx0, cy0, r, n, ang, BR, base) {
    const R2 = Math.ceil(r) + 2;
    for (let y = -R2; y <= R2; y++) for (let x = -R2; x <= R2; x++) {
      const d = Math.hypot(x + 0.5, y + 0.5), th = Math.atan2(y + 0.5, x + 0.5) - ang, tooth = Math.cos(th * n) > 0.1;
      if (d > r + 1.3 || (d > r - 0.4 && !tooth)) continue;
      let col;
      if (d > r + 0.4) col = F.INK; else if (d > r - 0.4) col = BR[base + 1]; else if (d < 1.3) col = BR[1];
      else if (Math.abs(d - (r - 1.8)) < 0.6) col = BR[base - 1]; else if (d < r - 2.2 && Math.cos(th * 4) > 0.82) col = BR[base]; else if (d < r - 2.2) col = BR[1];
      else col = F.tone(BR, F.lightOf((x + 0.5) / r, (y + 0.5) / r, 0.6), base);
      F.put(B, cx0 + x, cy0 + y, col);
    }
  }
  // a pixel line on the screen
  function pline(ctx, x0, y0, x1, y1, col, w) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); ctx.fillStyle = col; const o = (w || 1) > 1 ? -1 : 0, s = w || 1;
    for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / n) + o, Math.round(y0 + ((y1 - y0) * i) / n) + o, s, s);
  }
  // a lazy-tong from (x0,y0) to (x1,y1) on the screen: brass bars crossing in a zigzag (wide when short,
  // flat when long), pivots bright, an obsidian claw at its end (opening as it flies, two when it forks)
  function tong(ctx, x0, y0, x1, y1, fork, fl, t, k, depth) {
    const BR = PAL.R.brass, OB = PAL.R.obsidian, L2 = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L2, uy = (y1 - y0) / L2, nx = -uy, ny = ux;
    const n = Math.max(2, Math.round(L2 / 20)), s = L2 / n, bar = 23, hw = Math.sqrt(Math.max(1, (bar / 2) ** 2 - (s / 2) ** 2));
    const cB = fl ? "#ffffff" : c(BR[4]), cD = fl ? "#ffffff" : c(BR[2]), ink = fl ? "#ffffff" : c(PAL.INK), cP = fl ? "#ffffff" : c(BR[6]);
    const forkAt = fork > 0.05 && (depth || 0) === 0 ? n - Math.min(n - 1, 2) : n;
    for (let i = 0; i < forkAt; i++) {
      const ax = x0 + ux * s * i, ay = y0 + uy * s * i, bx = ax + ux * s, by = ay + uy * s;
      const w0 = i === 0 ? hw * 0.4 : hw, w1 = hw;
      pline(ctx, ax + nx * w0, ay + ny * w0, bx - nx * w1, by - ny * w1, ink, 3); pline(ctx, ax - nx * w0, ay - ny * w0, bx + nx * w1, by + ny * w1, ink, 3);
      pline(ctx, ax + nx * w0, ay + ny * w0, bx - nx * w1, by - ny * w1, cB); pline(ctx, ax - nx * w0, ay - ny * w0, bx + nx * w1, by + ny * w1, cD);
      ctx.fillStyle = cP; ctx.fillRect(Math.round((ax + bx) / 2), Math.round((ay + by) / 2), 1, 1); ctx.fillRect(Math.round(bx + nx * w1), Math.round(by + ny * w1), 1, 1); ctx.fillRect(Math.round(bx - nx * w1), Math.round(by - ny * w1), 1, 1);
    }
    if (forkAt < n) {
      // it forks: two smaller tongs diverging from the last joint
      const fx = x0 + ux * s * forkAt, fy = y0 + uy * s * forkAt, rest = L2 - s * forkAt + 20 * fork, a = Math.atan2(uy, ux);
      for (const sgn of [-1, 1]) { const a2 = a + sgn * 0.3 * fork; tong(ctx, fx, fy, fx + Math.cos(a2) * rest, fy + Math.sin(a2) * rest, 0, fl, t, k + sgn, 1); }
      return;
    }
    // the claw: two hooked obsidian blades, open while it flies, snapping shut at the end
    const open = 0.5 + 0.4 * Math.sin(t * 10 + k), a = Math.atan2(uy, ux);
    for (const sgn of [-1, 1]) {
      const b0 = a + sgn * open;
      for (let j = 0; j < 11; j++) {
        const bb = b0 - sgn * j * 0.09, px = x1 + Math.cos(bb) * j, py = y1 + Math.sin(bb) * j, wd = j > 8 ? 0 : 1;
        ctx.fillStyle = ink; ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 3, 3);
        ctx.fillStyle = fl ? "#ffffff" : c(j > 7 ? "#ffffff" : wd ? OB[4] : OB[6]); ctx.fillRect(Math.round(px), Math.round(py), 1 + wd, 1);
      }
    }
    ctx.fillStyle = fl ? "#ffffff" : c(BR[5]); ctx.fillRect(Math.round(x1) - 1, Math.round(y1) - 1, 3, 3);
  }
  E.DRAW.hulinui = (e, ctx, ox, oy, t, g, introY, fl) => {
    const P = parts(), x = e.x - ox, y = e.y - oy, B = e._fb || (e._fb = F.buf(W, H)), dt = F.dtOf(e, t), G = F.gait(e, dt, 14);
    const w = e.wake || 0, rise = sm((w - 0.35) / 0.4), ph2 = e.phase >= 2, lift = e.lift || 0, face = e.face || 1;
    F.shadow(ctx, x, y, 34 + rise * 34, 9 + rise * 4, 0.36);
    // telegraphs on the ground: the lines the tongs will take, scored and flickering
    if (e.state === "windTong" && e.arms) for (const k of e.act || []) { const A = e.arms[k]; if (!A) continue; const L2 = A.goal || 120; for (let s = 30; s < L2; s += 5) if (((s / 5) | 0) % 2 === ((t * 16) | 0) % 2) { ctx.fillStyle = s > L2 - 14 ? "#fff2c0" : "rgba(255,190,110,0.8)"; ctx.fillRect(Math.round(x + Math.cos(A.a) * s), Math.round(y + Math.sin(A.a) * s), 2, 1); } }
    if (e.state === "windSweep" && e.arms) { const A = e.arms[e.act[0]]; for (let k = 0; k < 40; k++) { const a = A.a + e.sw * (k / 40) * 2.7, r = 175; if ((k + ((t * 20) | 0)) % 3) continue; ctx.fillStyle = "rgba(255,190,110,0.8)"; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 1); } }
    if (e.state === "windBloom") { const u = Math.min(1, e.st / 0.85); for (let k = 0; k < 64; k++) { const a = (k / 64) * TAU; if ((k + ((t * 24) | 0)) % 2) continue; ctx.fillStyle = Math.sin(t * 30) > 0 ? "#fff2c0" : "rgba(255,170,90,0.9)"; ctx.fillRect(Math.round(x + Math.cos(a) * 205 * u), Math.round(y + Math.sin(a) * 205 * u), 2, 1); } }
    F.figure(e, ctx, x, y, B, FX, FY, face, fl, (B2) => paint(e, B2, t, G));
    // the arms, in screen space from their sockets on the body (they reach far past the figure)
    const coreY = y - CORE0 - rise * CORE1 - lift;
    if (rise > 0.5 && e.arms) e.arms.forEach((A, k) => {
      const n = e.arms.length, phi = armBase(k, n) * 0.9 + (Math.cos(A.a) < 0 ? Math.PI : 0) * 0, bx = x + Math.cos(A.a) * 18 + Math.sin(k * 2.1) * 6, by = coreY + Math.sin(phi) * 4 + (k % 3) * 8 - 6;
      const tx = x + Math.cos(A.a) * A.len, ty = y + Math.sin(A.a) * A.len - (A.on ? 0 : 40 - k * 3);
      tong(ctx, bx, by, tx, ty, A.fork || 0, fl, t, k, 0);
    });
    // the neck: a ratcheting brass column, bending, and the head twisted on it
    if (w > 0.45) {
      const nu = sm((w - 0.45) / 0.4), NL = (ph2 ? NECK1 : NECK0) * nu, sway = Math.sin(t * 1.3 + e.seed) * 6 + (ph2 ? Math.sin(t * 2.9) * 8 : 0);
      const bx = x, by = coreY - 22, hx = x + sway * face, hy = by - NL;
      for (let i = 0; i <= NL; i += 1) { const v = i / Math.max(1, NL), px = bx + (hx - bx) * v + Math.sin(v * Math.PI) * sway * 0.6 * face, py = by + (hy - by) * v, k = i % 4; ctx.fillStyle = fl ? "#ffffff" : c(PAL.INK); ctx.fillRect(Math.round(px) - 3, Math.round(py), 7, 1); ctx.fillStyle = fl ? "#ffffff" : c(k === 0 ? PAL.R.brass[5] : k === 1 ? PAL.R.brass[3] : PAL.R.brass[1]); ctx.fillRect(Math.round(px) - 2, Math.round(py), 5, 1); }
      drawHead(e, ctx, g, P, hx, hy, t, fl);
    } else {
      // asleep (or still waking): the head rests on the body, the temple's face
      const hy = coreY - 22;
      drawHead(e, ctx, g, P, x, hy, t, fl, true);
    }
    if (w > 0.1 && w < 0.5 && e.state === "waking") { const r = K.rng(5); for (let k = 0; k < 9; k++) { let px = x - 26 + r() * 52, py = y - 60 - r() * 60; for (let s = 0; s < 10; s++) { if (s / 10 < (w - 0.1) * 3) { ctx.fillStyle = (s + k) % 3 ? c(PAL.R.sun[3]) : c(PAL.R.sun[5]); ctx.fillRect(Math.round(px), Math.round(py), 1, 1); } px += (r() - 0.5) * 2.4; py += r() < 0.6 ? 1 : -1; } } }
    if (g && w > 0.15) L0.glow(g, x, coreY, 40 + (e.vent || 0) * 30, "255,190,110", 0.35 * w + (e.vent || 0) * 0.3);
    if (e.state === "windStomp" || e.state === "windGears" || e.state === "windBloom" || (e.state === "windTong" && !e.tongs) || e.state === "windSweep") telegraph(ctx, x, coreY - (ph2 ? NECK1 : NECK0) - 78, t);
  };
  // an ink silhouette of a frame (drawn a pixel out on each side under it, so the head reads against stone)
  const INKS = new Map();
  function inkOf(img) { let v = INKS.get(img); if (v) return v; const [cv, cx] = K.canvas(img.width, img.height); cx.drawImage(img, 0, 0); cx.globalCompositeOperation = "source-in"; cx.fillStyle = "#140a0c"; cx.fillRect(0, 0, img.width, img.height); INKS.set(img, cv); return cv; }
  function inked(ctx, img, x, y) { const k = inkOf(img); ctx.drawImage(k, x - 1, y); ctx.drawImage(k, x + 1, y); ctx.drawImage(k, x, y - 1); ctx.drawImage(k, x, y + 1); ctx.drawImage(img, x, y); }
  function drawHead(e, ctx, g, P, hx, hy, t, fl, asleep) {
    const ph2 = e.phase >= 2, a = asleep ? 0 : e.headA || 0, split = e.split || 0;
    const fr = (S) => { const k = ((Math.round((a / TAU) * S.n) % S.n) + S.n) % S.n; return fl ? L0.tinted(S.frames[k]) : S.frames[k]; };
    const ca = Math.cos(a), sa = Math.sin(a);
    if (split < 0.02) { const S = P.whole, img = fr(S); inked(ctx, img, Math.round(hx - S.R), Math.round(hy - S.R)); }
    else {
      // split down the middle: the halves swung apart, and between them a brass face of many eyes
      const gap = split * 12, Ls = P.left, Rs = P.right;
      const lx = hx - ca * gap, ly = hy - sa * gap, rx = hx + ca * gap, ry = hy + sa * gap;
      // the inner face
      const BR = PAL.R.brass, U = PAL.R.sun;
      const fcx = hx + sa * 26, fcy = hy - ca * 26;
      for (let yy = -16; yy <= 16; yy++) for (let xx = -10; xx <= 10; xx++) { const q = (xx * xx) / 100 + (yy * yy) / 256; if (q > 1) continue; ctx.fillStyle = fl ? "#ffffff" : c(q > 0.8 ? PAL.INK : (xx + yy) < -4 ? BR[4] : q > 0.5 ? BR[2] : BR[3]); ctx.fillRect(Math.round(fcx + xx * ca - yy * sa), Math.round(fcy + xx * sa + yy * ca), 1, 1); }
      const EY = [[-5, -9], [4, -11], [0, -3], [-6, 3], [5, 2], [-2, 9], [4, 10]];
      EY.forEach(([ex, ey], k) => { const blink = Math.sin(t * 1.7 + k * 2.3) > 0.94; const px = fcx + ex * ca - ey * sa, py = fcy + ex * sa + ey * ca; ctx.fillStyle = c(PAL.INK); ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 3, 3); if (!blink) { ctx.fillStyle = c(Math.sin(t * 20 + k) > 0 ? U[6] : U[5]); ctx.fillRect(Math.round(px), Math.round(py), 1, 1); if (g) L0.glow(g, px, py, 6, "255,210,120", 0.35); } });
      inked(ctx, fr(Ls), Math.round(lx - Ls.R), Math.round(ly - Ls.R)); inked(ctx, fr(Rs), Math.round(rx - Rs.R), Math.round(ry - Rs.R));
    }
    // its eyes, burning once it wakes
    const lit = Math.max(0, ((e.wake || 0) - 0.2) / 0.8), flare = e.state === "windStomp" || e.state === "windBloom" || e.state === "windGears";
    if (lit > 0.05 && split < 0.5) for (const [ex, ey] of P.eye) { const px = hx + ex * ca - ey * sa, py = hy + ex * sa + ey * ca; ctx.fillStyle = c(flare && Math.sin(t * 30) > 0 ? "#ffffff" : PAL.R.sun[5]); ctx.globalAlpha = lit; ctx.fillRect(Math.round(px) - 1, Math.round(py), 3, 1); ctx.fillRect(Math.round(px), Math.round(py) - 1, 1, 3); ctx.globalAlpha = 1; if (g) L0.glow(g, px, py, 10, "255,200,110", 0.4 * lit); }
  }
  E.NET.hulinui = {
    ser: (q, o) => { o.wk = r2(q.wake); o.ph = q.phase; o.sp = r2(q.split); o.po = r2(q.plateOff); o.lf = r1(q.lift); o.ha = r2(q.headA); o.vt = r2(q.vent); o.ar = (q.arms || []).map((A) => [r2(A.a), r1(A.len), r2(A.fork), A.on ? 1 : 0, r1(A.goal)]); o.ac = q.act; o.sw = q.sw; o.tg = q.tongs; },
    app: (e, o) => { e.wake = o.wk; e.phase = o.ph; e.split = o.sp; e.plateOff = o.po; e.lift = o.lf; e.headA = o.ha; e.vent = o.vt; e.arms = (o.ar || []).map((a) => ({ a: a[0], len: a[1], fork: a[2], on: a[3], goal: a[4] })); e.act = o.ac || []; e.sw = o.sw; e.tongs = o.tg; },
  };
})();
