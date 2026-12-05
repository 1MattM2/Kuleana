// The bosses of the Ancient Ruins (Zone 3).
//
//   mooalii   - Moʻo-Aliʻi, guardian of the summit (the Great Heiau). A lizard the length of a canoe, scaled in
//               jade and black with a crest of gold-edged plates down its spine. It has a lizard's ways: it
//               freezes stone-still, then scuttles; it cocks its head to watch you; it tastes the air with its
//               tongue; it blinks slow; it bobs on its forelegs and flares its golden dewlap before it strikes.
//               A tongue that strikes like a spear across the court, venom spat in volleys that pools where it
//               lands, a tail that sweeps the court, a trampling rush. Wounded, it sheds its tail: the tail
//               fights on by itself, thrashing, while the moʻo climbs the temple wall and rains venom down,
//               then drops back onto the court. At the end it is frantic, leaving venom where it runs.
//   mootail   - the shed tail: it writhes, whips and leaps at you on its own
//   kanapinui - Kanapī-Nui, mother of the brood (the Halls). A centipede the length of the Hall of the Sun,
//               her plates violet-black, rimmed and spotted with the brood's light, which runs down her body in
//               waves; forty pairs of legs rippling. Her antennae never stop tasting the air. She tunnels under
//               the floor and the flooded court (a crack of light, a wake in the glowing water) and bursts up
//               under you; rears her front high, forelegs groping, and strikes; runs a ring round you and closes
//               it; lifts and slams down. Hurt, she calls her brood out of the walls and the glow pulses off her
//               in rings. At half her health she BURNS: red, faster in everything, frenzied, her brood
//               answering her. Under the ground you see where she goes: the crust heaves up over her in broken
//               plates, cracks running off it, dust; where she comes up the ground bursts and leaves a crater.
(function () {
  const E = window.Enemies, L0 = E.lib, AI = E.AI, ST = E.STATS, L4 = E.lib4;
  const { Surface, begin, mark, flush, tryMove, telegraph, glow, rnd, dist, angDiff, TAU, css, R, P8, WHITE } = L0;
  const { painterOn, lightOf, hitAny, faceFoot, keyOf, freeNear } = L4;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const H2 = K.hash2, B = (x, y) => PAL.bayer(x, y);
  const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const free = (x, y, r) => !Level.solidAt(x, y) && !Level.solidAt(x - r, y) && !Level.solidAt(x + r, y) && !Level.solidAt(x, y - r * 0.6) && !Level.solidAt(x, y + r * 0.6);
  // a chain of nodes that follows its first node at fixed spacing (a spine)
  // (maxBend: how far each joint may turn from the one before it, so a stiff back can't coil like a snake)
  function follow(b, sp, from, maxBend) {
    for (let k = (from || 1); k < b.length; k++) {
      const p = b[k - 1], q = b[k], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1;
      if (maxBend && k >= 2) {
        const pd = Math.atan2(p.y - b[k - 2].y, p.x - b[k - 2].x), qd = Math.atan2(dy, dx), d = angDiff(qd, pd);
        if (Math.abs(d) > maxBend) { const a = pd + Math.sign(d) * maxBend; q.x = p.x + Math.cos(a) * sp; q.y = p.y + Math.sin(a) * sp; continue; }
      }
      if (l > sp) { q.x = p.x + (dx / l) * sp; q.y = p.y + (dy / l) * sp; }
    }
  }

  // ================================================================== Moʻo-Aliʻi
  ST.mooalii = { hp: 1250, r: 22, mat: "flesh", kb: 0, boss: true, big: 28, name: "MOʻO-ALIʻI, GUARDIAN OF THE SUMMIT", colors: [css(R().obsidian[2]), css(R().hibiscus[4]), css(R().sun[3])] };
  ST.mootail = { hp: 210, r: 10, mat: "flesh", kb: 30, noStun: true, barY: 20, colors: [css(R().palm[3]), css(R().sun[4]), css(R().obsidian[1])] };
  const MA_N = 36, MA_SP = 4.3, MA_CUT = 19, MA_MID = 9;
  // the body's half-width along the spine (node index -> pixels)
  const maWidth = (i, n) => { const u = i / (n - 1); if (i < 3) return 9 + i * 1.2; if (i < 6) return 11 - (i - 3) * 0.8; if (i < 17) return 12 + Math.sin(((i - 6) / 11) * Math.PI) * 4; return Math.max(1, 12 * (1 - (i - 17) / Math.max(1, n - 17)) ** 0.9); };
  E.SETUP.mooalii = (e) => {
    e.hideBar = true; e.cd = 2.2; e.va = Math.PI / 2; e.headX = e.x; e.headY = e.y - 40;
    e.body = []; for (let k = 0; k < MA_N; k++) e.body.push({ x: e.headX, y: e.headY - k * MA_SP * 0 + k * MA_SP });
    e.n = MA_N; e.S = Surface(260, 220); e.look = 0; e.lookTo = 0; e.lookT = 0; e.blink = 0; e.tongue = 0; e.dew = 0; e.push = 0; e.feet = null; e.phase = 1; e.hitSet = {}; e.calm = 0;
  };
  // the four feet: planted in the world, each steps when it falls behind where it belongs (diagonal pairs step
  // together, as a lizard walks); a foot in the air follows its target so it never lands behind
  const MA_LEGS = [[5, 1, 0], [5, -1, 1], [15, 1, 1], [15, -1, 0]];   // [node, side, pair]
  function maFeet(e, dt) {
    const b = e.body, home = (L2) => { const [ni, side] = L2, p = b[ni], q = b[ni + 1], a = Math.atan2(p.y - q.y, p.x - q.x), w = maWidth(ni, e.n) + 10; return { x: p.x - Math.sin(a) * side * w + Math.cos(a) * (ni < 10 ? 7 : -3), y: p.y + Math.cos(a) * side * w * 0.8 + Math.sin(a) * (ni < 10 ? 7 : -3) }; };
    if (!e.feet) e.feet = MA_LEGS.map((L2) => { const h = home(L2); return { x: h.x, y: h.y, u: 1, lift: 0 }; });
    const stepping = e.feet.filter((f) => f.u < 1).length, pairNow = ((e.t * 3.2) | 0) % 2;
    e.feet.forEach((f, i) => {
      const h = home(MA_LEGS[i]), lag = Math.hypot(h.x - f.x, h.y - f.y);
      if (f.u < 1) { f.tx += (h.x + (h.x - f.fx) * 0.35 - f.tx) * Math.min(1, dt * 12); f.ty += (h.y + (h.y - f.fy) * 0.35 - f.ty) * Math.min(1, dt * 12); f.u = Math.min(1, f.u + dt / f.dur); const s = f.u * f.u * (3 - 2 * f.u); f.x = f.fx + (f.tx - f.fx) * s; f.y = f.fy + (f.ty - f.fy) * s; f.lift = Math.sin(f.u * Math.PI) * 6; if (f.u >= 1) f.lift = 0; }
      else if (lag > 16 && (MA_LEGS[i][2] === pairNow || lag > 30) && stepping < 3) { f.fx = f.x; f.fy = f.y; f.tx = h.x; f.ty = h.y; f.u = 0; f.dur = lag > 30 ? 0.09 : 0.14; }
    });
  }
  function maMove(e, a, sp, dt, turn) {
    e.va += angDiff(a, e.va) * Math.min(1, dt * (turn || 5));
    const nx = e.headX + Math.cos(e.va) * sp * dt, ny = e.headY + Math.sin(e.va) * sp * dt;
    let moved = false;
    if (free(nx, e.headY, 10)) { e.headX = nx; moved = true; }
    if (free(e.headX, ny, 10)) { e.headY = ny; moved = true; }
    if (!moved) e.va += Math.PI * 0.4;
    return moved;
  }
  const maSync = (e) => { e.body[0].x = e.headX; e.body[0].y = e.headY; follow(e.body, MA_SP, 1, 0.2); const m = e.body[Math.min(MA_MID, e.body.length - 1)]; e.x = m.x; e.y = m.y; };
  AI.mooalii = function (e, dt, t, P, L, api, d, live) {
    const heroes = E.alive || [], hd = Math.hypot(P.x - e.headX, P.y - 10 - e.headY), toP = Math.atan2(P.y - 10 - e.headY, P.x - e.headX);
    if (!e.announced && e.alerted) { e.announced = true; L.banner = { title: e.name, sub: e.type === "gilanui" ? "The heart of the tubes wakes" : "The guardian of the summit wakes", t0: t }; sfx(api, "mooRoar"); }
    e.cd -= dt; e.armor = 1; e.moving = false;
    e.tongue = Math.max(0, e.tongue - dt * 3); e.dew = Math.max(0, e.dew - dt * 1.2); e.push = Math.max(0, e.push - dt * 2);
    // its ways: the head cocks to a new angle and holds; a slow blink; the tongue tastes the air
    e.lookT -= dt; if (e.lookT <= 0) { e.lookTo = rnd(-0.5, 0.5); e.lookT = rnd(0.5, 1.6); } e.look += (e.lookTo - e.look) * Math.min(1, dt * 18);
    e.blink = Math.max(0, e.blink - dt); if (Math.random() < dt * 0.3) e.blink = 0.18;
    if (e.state !== "tongue" && e.state !== "windTongue" && Math.random() < dt * 0.6) e.tongue = 0.35;
    const frantic = e.phase >= 3, sp = frantic ? 150 : 110;
    // ---- wounded: the tail goes (at 55%), and the frenzy (at 25%)
    if (e.phase === 1 && e.hp < e.max * 0.55 && (e.state === "stalk" || e.state === "freeze")) { e.state = "autotomy"; e.st = 0; sfx(api, "mooShriek"); L.banner = { title: "THE MOʻO SHEDS ITS TAIL", t0: t }; return; }
    if (e.phase === 2 && e.hp < e.max * 0.25 && (e.state === "stalk" || e.state === "freeze")) { e.phase = 3; e.state = "display"; e.st = 0; e.next = "volley"; sfx(api, "mooShriek"); L.banner = { title: "THE MOʻO IS FRANTIC", t0: t }; }
    if (e.state === "idle" || e.state === "freeze") {
      // still as stone, watching you, then off again
      e.state = "freeze"; if (e.st > (frantic ? 0.15 : 0.45)) { e.state = "stalk"; e.st = 0; e.dash = rnd(0.3, 0.7); e.dashA = toP + (hd < 90 ? Math.PI * 0.6 * (Math.random() < 0.5 ? 1 : -1) : rnd(-0.6, 0.6)); }
    } else if (e.state === "stalk") {
      // a scuttle: weaving, as a lizard runs
      e.moving = maMove(e, e.dashA + Math.sin(t * 9) * 0.45, sp, dt, 6);
      if (frantic && Math.random() < dt * 3) L.fx.push({ kind: "venom", x: e.body[12].x, y: e.body[12].y, t: 0, dur: 2.2, R: 11 });
      if (e.st > e.dash) {
        e.state = "freeze"; e.st = 0;
        if (e.cd <= 0) {
          const r = Math.random(), behind = Math.abs(angDiff(Math.atan2(P.y - e.y, P.x - e.x), e.va)) > 2.2;
          if (e.n > MA_CUT + 2 && (behind || (hd < 70 && r < 0.3))) { e.state = "windTail"; e.st = 0; sfx(api, "mooHiss"); }
          else if (hd < 190 && r < 0.42) { e.state = "windTongue"; e.st = 0; e.aim = toP; e.tongues = frantic ? 3 : e.phase === 2 ? 2 : 1; sfx(api, "mooHiss"); }
          else if (r < 0.72) { e.state = "display"; e.st = 0; e.next = "volley"; }
          else { e.state = "display"; e.st = 0; e.next = "rush"; }
        }
      }
    } else if (e.state === "display") {
      // push-ups on its forelegs, the dewlap flaring gold and red: something is coming
      e.push = 1; e.dew = 1; e.va += angDiff(toP, e.va) * Math.min(1, dt * 4);
      if (e.st > (frantic ? 0.45 : 0.75)) {
        if (e.next === "volley") { e.state = "volley"; e.st = 0; e.n2 = 0; sfx(api, "mooHiss"); }
        else { e.state = "windRush"; e.st = 0; e.aim = toP; sfx(api, "mooRoar"); }
      }
    } else if (e.state === "volley") {
      // venom, spat in a spread at each hero, landing where they're going; it pools and burns
      const N = frantic ? 4 : 3, gap = 0.26;
      if (e.st > e.n2 * gap && e.n2 < N) {
        for (const q of heroes) { const lead = 0.55 + e.n2 * 0.1, tx = q.x + (q.vx || 0) * lead + rnd(-18, 18), ty = q.y + (q.vy || 0) * lead + rnd(-12, 12), T2 = 0.75; L.shots.push({ kind: "venomGlob", x: e.headX, y: e.headY + 6, vx: (tx - e.headX) / T2, vy: (ty - e.headY - 6) / T2, h: 18, vh: (170 * T2 * T2 - 18) / T2, t: 0, life: 2.5, r: 0.01, dmg: 1 }); }
        e.n2++; e.tongue = 0.3; sfx(api, "spit");
      }
      if (e.st > N * gap + 0.4) { e.state = "freeze"; e.st = 0; e.cd = rnd(1.2, 1.8); }
    } else if (e.state === "windTongue") {
      // the head pulls back, the throat glows, the eyes narrow
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 5); e.va += angDiff(e.aim, e.va) * Math.min(1, dt * 8); e.dew = 0.6;
      if (e.st > (frantic ? 0.35 : 0.52)) { e.state = "tongue"; e.st = 0; e.hitSet = {}; sfx(api, "tongue"); }
    } else if (e.state === "tongue") {
      // the tongue strikes like a thrown spear, the length of the court, and snaps back
      const u = e.st / 0.36; e.tongue = u < 0.35 ? u / 0.35 : Math.max(0, 1 - (u - 0.35) / 0.65);
      const reach = 16 + e.tongue * 150;
      for (let s = 20; s < reach; s += 12) hitAny(e, e.headX + Math.cos(e.aim) * s, e.headY + Math.sin(e.aim) * s, 11, 2, e.hitSet, "tongue");
      if (e.st > 0.36) { if (--e.tongues > 0) { e.state = "windTongue"; e.st = 0.18; e.hitSet = {}; } else { e.state = "freeze"; e.st = 0; e.cd = rnd(1.1, 1.6); } }
    } else if (e.state === "windTail") {
      // the tail curls up, rattling
      if (e.st > 0.5) { e.state = "tail"; e.st = 0; e.hitSet = {}; e.spinDir = Math.random() < 0.5 ? 1 : -1; sfx(api, "tailWhip"); }
    } else if (e.state === "tail") {
      // it pivots on its forelegs and the tail sweeps the court
      e.va += e.spinDir * dt * 12; e.headX += Math.cos(e.va) * 30 * dt; e.headY += Math.sin(e.va) * 30 * dt;
      for (let i = MA_CUT; i < e.n; i += 3) hitAny(e, e.body[i].x, e.body[i].y, 13, 2, e.hitSet, "tail");
      if (e.st > 0.55) { e.state = "freeze"; e.st = 0; e.cd = rnd(1, 1.5); Combat.shake = Math.min(1, Combat.shake + 0.3); }
    } else if (e.state === "windRush") {
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * (e.st < 0.4 ? 5 : 0.5)); e.va += angDiff(e.aim, e.va) * Math.min(1, dt * 10);
      if (Math.random() < 0.4) Combat.addPart({ x: e.body[16].x + rnd(-8, 8), y: e.body[16].y, vx: rnd(-20, 20), vy: rnd(-20, -5), g: 60, life: 0.4, col: css(R().ruin[4]), size: 2, kind: "smoke" });
      if (e.st > 0.6) { e.state = "rush"; e.st = 0; e.hitSet = {}; sfx(api, "bruteCharge"); }
    } else if (e.state === "rush") {
      // a flat-out rush across the court, trampling
      e.va = e.aim; const moved = maMove(e, e.aim, 260 * Math.min(1, 0.35 + e.st * 3), dt, 1); e.moving = moved;
      for (let i = 0; i < 14; i += 3) hitAny(e, e.body[i].x, e.body[i].y, 15, 2, e.hitSet, "trample");
      if (!moved || e.st > 1.1) { e.state = "skid"; e.st = 0; if (!moved) { Combat.shake = Math.min(1, Combat.shake + 0.4); sfx(api, "stone"); } }
    } else if (e.state === "skid") { e.armor = 1.3; if (e.st > 0.7) { e.state = "freeze"; e.st = 0; e.cd = rnd(1, 1.6); } }
    else if (e.state === "autotomy") {
      // it convulses, the tail tears free at the joint and falls, still thrashing; the moʻo bolts for the wall
      e.armor = 0.5;
      if (e.st > 0.7 && !e.shed) {
        e.shed = 1;
        const tail = E.spawn("mootail", e.body[MA_CUT].x, e.body[MA_CUT].y, e.tribe || 0, L);
        if (tail) { tail.body = e.body.slice(MA_CUT).map((p) => ({ x: p.x, y: p.y })); tail.alerted = true; L.enemies.push(tail); e.tailId = tail.id; }
        e.body.length = MA_CUT + 3; e.n = e.body.length; e.phase = 2; Combat.shake = 1; sfx(api, "squelch");
        for (let k = 0; k < 24; k++) { const a = Math.random() * TAU; Combat.addPart({ x: e.body[MA_CUT].x, y: e.body[MA_CUT].y - 4, vx: Math.cos(a) * rnd(30, 100), vy: Math.sin(a) * rnd(20, 70) - 30, g: 200, life: rnd(0.4, 0.8), col: k % 2 ? css(R().fern[5]) : css(R().palm[2]), size: 2, kind: "debris" }); }
      }
      if (e.st > 1.2) { e.state = "toWall"; e.st = 0; e.wallSpot = summitWall(e, L); }
    } else if (e.state === "toWall") {
      // a rush to the temple's back wall, and up it
      const w = e.wallSpot; if (!w) { e.state = "freeze"; e.st = 0; return; }
      const a = Math.atan2(w.foot - 8 - e.headY, w.x - e.headX); e.moving = maMove(e, a, 190, dt, 8);
      if (Math.hypot(w.x - e.headX, w.foot - 8 - e.headY) < 14 || e.st > 2.5) { e.state = "climb"; e.st = 0; e.untouchable = true; e.climbFrom = { x: e.headX, y: e.headY }; }
    } else if (e.state === "climb") {
      const w = e.wallSpot, u = Math.min(1, e.st / 0.7);
      e.headX += (w.x - e.headX) * Math.min(1, dt * 6); e.headY = e.climbFrom.y + (w.top - e.climbFrom.y) * u; e.va = -Math.PI / 2;
      if (u >= 1) { e.state = "onWall"; e.st = 0; e.wallDir = Math.random() < 0.5 ? 1 : -1; e.vol = 0; }
      maSync(e); for (const b of e.body) if (b.y > w.foot - 4) b.y = w.foot - 4; return;
    } else if (e.state === "onWall") {
      // along the wall high above the court, raining venom down in fans; it can't be reached up there
      const w = e.wallSpot; e.untouchable = true; e.dew = 0.8;
      const nx = e.headX + e.wallDir * 70 * dt; if (nx < w.x0 + 30 || nx > w.x1 - 30) e.wallDir = -e.wallDir; else e.headX = nx;
      e.headY = w.top; e.va = e.wallDir > 0 ? 0 : Math.PI;
      if (e.st > 0.9 + e.vol * 1.1 && e.vol < 4) {
        for (const q of heroes) for (let k = -2; k <= 2; k++) { const tx = q.x + k * 34 + rnd(-6, 6), ty = q.y + rnd(-14, 14) + (q.vy || 0) * 0.3, T2 = 0.85, h0 = w.foot - e.headY; L.shots.push({ kind: "venomGlob", x: e.headX, y: w.foot, vx: (tx - e.headX) / T2, vy: (ty - w.foot) / T2, h: h0, vh: (170 * T2 * T2 - h0) / T2, t: 0, life: 2.5, r: 0.01, dmg: 1 }); }
        e.vol++; sfx(api, "spit"); e.tongue = 0.3;
      }
      if (e.vol >= 4 && e.st > 5.6) { e.state = "dropDown"; e.st = 0; e.dropTo = { x: K.clamp(P.x, w.x0 + 40, w.x1 - 40), y: Math.min(P.y, w.foot + 90) }; sfx(api, "whoosh"); }
      maSync(e); for (const b of e.body) { b.y = w.top + (b.y - w.top) * 0.2; } return;
    } else if (e.state === "dropDown") {
      // it lets go and comes down on the court, hard
      const u = Math.min(1, e.st / 0.5);
      e.headX += (e.dropTo.x - e.headX) * Math.min(1, dt * 10); e.headY += (e.dropTo.y - e.headY) * Math.min(1, dt * 8);
      if (u >= 1) { e.untouchable = false; e.state = "slammed"; e.st = 0; L.fx.push({ kind: "quake", x: e.x, y: e.y, t: 0, dur: 0.55, R: 84, dmg: 2 }); Combat.shake = 1; sfx(api, "stone"); }
    } else if (e.state === "slammed") { e.armor = 1.4; if (e.st > 1.1) { e.state = "freeze"; e.st = 0; e.cd = rnd(0.8, 1.2); } }
    maSync(e); maFeet(e, dt);
  };
  // where on the summit's back wall it climbs: the face over the court's north edge
  function summitWall(e, L) {
    const T = 32, a = L.arenas.find((q) => q.waves.some((w) => w.some((s) => s.e === "mooalii"))); if (!a) return null;
    const [x0, y0, x1] = a.rect, foot = y0 * T;
    const top = foot - Math.min((L.def.wallFace || 64) - 18, 40);
    return { x: (x0 + x1 + 1) / 2 * T, foot, top, x0: x0 * T + 20, x1: (x1 + 1) * T - 20 };
  }
  // ---- the shed tail
  E.SETUP.mootail = (e) => { e.S = Surface(160, 160); e.cd = 0.5; e.hitSet = {}; e.va = Math.random() * TAU; e.life = 22; e.hideBar = false; };
  AI.mootail = function (e, dt, t, P, L, api, d) {
    if (!e.body) return;
    e.life -= dt;
    if (e.life <= 0) { e.hp = 0; e.dead = true; E.death(e); return; }
    const toP = Math.atan2(P.y - e.y, P.x - e.x);
    // it writhes: the cut end whips about, and now and then the whole tail flings itself at you
    e.cd -= dt;
    if (e.state === "leap") {
      const u = Math.min(1, e.st / 0.4); e.z = Math.sin(u * Math.PI) * 10;
      tryMove(e, Math.cos(e.aim) * 170 * dt, Math.sin(e.aim) * 170 * dt);
      for (let i = 0; i < e.body.length; i += 3) hitAny(e, e.body[i].x, e.body[i].y, 11, 1, e.hitSet, "tail");
      if (u >= 1) { e.state = "writhe"; e.st = 0; e.z = 0; e.cd = rnd(1, 1.6); }
    } else {
      e.state = "writhe";
      e.va += Math.sin(t * 9 + e.seed) * dt * 14 + angDiff(toP, e.va) * dt * 1.5;
      tryMove(e, Math.cos(e.va) * 70 * dt, Math.sin(e.va) * 70 * dt);
      if (e.cd <= 0 && d < 140) { e.state = "leap"; e.st = 0; e.aim = toP; e.hitSet = {}; sfx(api, "tailWhip"); }
      if (Math.random() < dt * 2) { e.hitSet = {}; } for (let i = 0; i < e.body.length; i += 4) hitAny(e, e.body[i].x, e.body[i].y, 9, 1, e.hitSet, "tail");
    }
    e.body[0].x = e.x; e.body[0].y = e.y; follow(e.body, MA_SP);
  };
  // ---- drawing the moʻo: from its spine, discs of scales lit from the top-left; a crest of gold-edged plates
  // down its back; jade flanks with dark bands; the head broad with a heavy brow and gold eyes; the dewlap
  // fanning below the jaw; four legs with planted feet
  function paintMoo(e, pp, ox2, oy2, t, opts) {
    const { put } = pp, b = e.body, n = b.length, PA = P8("obsidian").slice(1), FE = P8("fern"), U = P8("sun"), O = P8("obsidian"), HB = P8("hibiscus"), KP = P8("kapa"), GS = [U[2], U[3], HB[4], P8("kapa")[3]];   // the Gila king: black and beaded, banded salmon and orange
    const lift = (i) => (opts.push && i < 12 ? (1 - i / 12) * opts.push : 0);
    const at = (i) => [b[i].x - ox2, b[i].y - oy2 - lift(i)];
    // legs and feet (under the body)
    if (opts.feet) opts.feet.forEach((f, li) => {
      const [ni, side] = MA_LEGS[li]; if (ni >= n - 1) return;
      const [sx, sy] = at(ni), [fx, fy] = [f.x - ox2, f.y - oy2 - f.lift], mx = (sx + fx) / 2 + (side * 4) * Math.cos(Math.atan2(fy - sy, fx - sx) + Math.PI / 2), my = (sy + fy) / 2 - 5;
      for (const [ax, ay, bx2, by2, w] of [[sx, sy, mx, my, 3.4], [mx, my, fx, fy, 2.6]]) {
        const L2 = Math.ceil(Math.hypot(bx2 - ax, by2 - ay));
        for (let k = 0; k <= L2; k++) { const u = k / Math.max(1, L2), X = ax + (bx2 - ax) * u, Y = ay + (by2 - ay) * u; for (let yy = -w; yy <= w; yy++) for (let xx = -w; xx <= w; xx++) { if (xx * xx + yy * yy > w * w) continue; const l = -xx * 0.35 - yy * 0.45; put(X + xx, Y + yy, l > 0.8 ? PA[4] : l > -0.5 ? PA[3] : PA[2]); } }
      }
      for (let k = -2; k <= 2; k++) { const a = Math.atan2(fy - my, fx - mx) + k * 0.45; for (let r = 2; r < 7; r++) put(fx + Math.cos(a) * r, fy + Math.sin(a) * r * 0.7, r > 5 ? O[1] : PA[2]); }   // splayed toes, dark claws
    });
    // the body, tail first so the shoulders lie over it
    for (let i = n - 1; i >= 0; i--) {
      const [px, py] = at(i), [qx, qy] = at(Math.max(0, i - 1)), [rx, ry] = at(Math.min(n - 1, i + 1));
      const a = i === 0 ? Math.atan2(py - ry, px - rx) : Math.atan2(qy - py, qx - px), ca = Math.cos(a), sa = Math.sin(a), w = opts.stub && i >= n - 3 ? Math.max(3, maWidth(i, MA_N) * (n - i) / 4) : maWidth(i, MA_N);
      const R2 = Math.ceil(w) + 1;
      for (let yy = -R2; yy <= R2; yy++) for (let xx = -R2; xx <= R2; xx++) {
        const across = (-xx * sa + yy * ca) / w, along = (xx * ca + yy * sa); if (Math.abs(across) > 1 || Math.abs(along) > MA_SP * 0.8 + 0.5) continue;
        const nz = Math.sqrt(Math.max(0, 1 - across * across)), l = lightOf(-sa * across, ca * across, nz);
        let c = l > 0.66 ? PA[4] : l > 0.36 ? PA[3] : l > 0.04 ? PA[2] : PA[1];
        // scales: a fine net of darker lines
        if (((Math.round(along + i * 2.3) + Math.round(across * 6)) & 3) === 0 && Math.abs(across) < 0.85) c = l > 0.36 ? PA[2] : PA[1];
        // dark saddles across the back and tail, broken at the flanks
        if (false) c = O[1];
        // gold flecks along the flanks
        if (Math.abs(across) < 0.84 && K.noise(i * 0.42 + along * 0.12 + 2, across * 2.4 + 5) > (i > MA_N * 0.6 ? 0.42 : 0.55) && !(i > MA_N * 0.6 && i % 4 === 0)) c = GS[l > 0.5 ? 2 : l > 0.1 ? 1 : 0];
        else if (((Math.round(along) + Math.round(across * 7)) & 1) === 0 && l > 0.2 && Math.abs(across) < 0.8) c = PA[Math.min(4, (l > 0.66 ? 4 : 3))];   // beads
        if (Math.abs(across) > 0.9) c = PA[0];
        put(px + xx, py + yy, c);
      }
      // the crest: a plate standing up from the spine on every other node, edged in gold
      if (false) { const h = (i < 18 ? 5 : 4 - (i - 18) * 0.25) * (opts.crestUp || 1); for (let k = 0; k < h; k++) { put(px - sa * 0, py - k - 1, k > h - 2 ? U[5] : U[3]); put(px + 1, py - k - 1, k > h - 2 ? U[4] : O[2]); } }
    }
    // the head
    const [hx, hy] = at(0), [nx2, ny2] = at(Math.min(2, n - 1)), ha = Math.atan2(hy - ny2, hx - nx2) + (opts.look || 0), ca = Math.cos(ha), sa = Math.sin(ha);
    if (false && opts.dew > 0.05) {
      // the dewlap: a fan of gold skin with red ochre veins, unfolding below the jaw
      for (let k = -9; k <= 9; k++) { const a = Math.PI / 2 + k * 0.1, len = (6 + opts.dew * 12) * (1 - (k / 10) ** 2); for (let r = 2; r < len; r++) put(hx - ca * 4 + Math.cos(a) * r * 0.9, hy - sa * 2 + 4 + Math.sin(a) * r, r > len - 1.5 ? HB[2] : (k & 1) && r > 4 ? HB[3] : U[4]); }
    }
    for (let yy = -11; yy <= 11; yy++) for (let xx = -9; xx <= 16; xx++) {
      const along = (xx + 4) / 20, hw = along < 0 ? 9.5 : 9.5 * (1 - along * 0.42) * (along > 0.85 ? (1 - (along - 0.85) * 2.4) : 1); if (along > 1 || Math.abs(yy) > hw) continue;
      const px = hx + ca * xx - sa * yy, py = hy + sa * xx + ca * yy, across = yy / hw, l = lightOf(-sa * across * 0.8 + ca * 0.2, ca * across * 0.8 + sa * 0.2, Math.sqrt(Math.max(0, 1 - across * across)));
      let c = l > 0.6 ? PA[4] : l > 0.3 ? PA[3] : l > 0 ? PA[2] : PA[1];
      if (Math.abs(across) > 0.86) c = PA[0];
      if (Math.abs(Math.abs(yy) - 5.6) < 1.1 && Math.abs(xx - 2) < 4) c = O[2];                                  // the heavy brow ridge
      const ex = xx - 4.5, ey = Math.abs(yy) - 4.4;
      if (ex * ex / 6 + ey * ey / 3.2 < 1) { c = opts.blink ? PA[3] : opts.angry ? (Math.sin(t * 30) > 0 ? U[6] : U[5]) : U[5]; if (!opts.blink && Math.abs(ex) < 0.6 && Math.abs(ey) < 1.6) c = O[0]; if (!opts.blink && ex < -1.2 && ey < -0.4) c = U[6]; }   // gold eyes, slit pupils
      if (Math.abs(yy) < 0.6 && xx > 10) c = O[1];                                                             // the line of the mouth
      if (xx > 13 && Math.abs(Math.abs(yy) - 1.6) < 0.5) c = O[0];                                              // nostrils
      put(px, py, c);
    }
    if (opts.tongue > 0.02) {
      const len = opts.tongueLen || (8 + opts.tongue * 10), a = opts.tongueA ?? ha;
      for (let r = 14; r < 14 + len; r++) { put(hx + Math.cos(a) * r, hy + Math.sin(a) * r, O[4]); if (len > 30) put(hx + Math.cos(a) * r - Math.sin(a), hy + Math.sin(a) * r + Math.cos(a), O[2]); }
      for (const s of [-1, 1]) for (let r = 0; r < 4; r++) put(hx + Math.cos(a) * (14 + len) + Math.cos(a + s * 0.6) * r, hy + Math.sin(a) * (14 + len) + Math.sin(a + s * 0.6) * r, O[5]);
    }
    void FE; void KP;
  }
  E.DRAW.mooalii = (e, ctx, ox, oy, t, g, introY, fl) => {
    if (!e.body) return;
    if (e.net && e.nb) { e.body.length = e.nb.length / 2; for (let i = 0; i < e.body.length; i++) { if (!e.body[i]) e.body[i] = { x: 0, y: 0 }; e.body[i].x = e.nb[i * 2]; e.body[i].y = e.nb[i * 2 + 1]; } }
    const S = e.S, W = S.w, H = S.h, cxw = e.body[Math.min(MA_MID, e.body.length - 1)].x, cyw = e.body[Math.min(MA_MID, e.body.length - 1)].y;
    const ox2 = cxw - W / 2, oy2 = cyw - H / 2;
    const onWall = e.state === "onWall" || e.state === "climb";
    if (!onWall) { ctx.fillStyle = "rgba(10,12,16,0.32)"; for (let i = 0; i < e.body.length; i += 3) { const b = e.body[i]; ctx.beginPath(); ctx.ellipse(Math.round(b.x - ox), Math.round(b.y - oy + 4), maWidth(i, MA_N) + 1, 3, 0, 0, TAU); ctx.fill(); } }
    const reuse = !fl && !!S.p && K.perf.reuse(e);
    const angry = e.state === "windTongue" || e.state === "tongue" || e.state === "display" || e.state === "windRush" || e.state === "rush" || e.phase >= 3;
    paint: { if (reuse) break paint; begin(S);
      const pp = painterOn(S, fl);
      const pushB = e.push > 0 ? Math.abs(Math.sin(t * 13)) * 6 * e.push : 0;
      paintMoo(e, pp, ox2, oy2, t, { feet: onWall ? null : e.feet, push: pushB, look: e.look, blink: e.blink > 0, angry, dew: e.dew, tongue: e.tongue, tongueLen: e.state === "tongue" ? 16 + e.tongue * 150 : null, tongueA: e.state === "tongue" || e.state === "windTongue" ? e.aim : null, stub: e.n < MA_N, crestUp: angry ? 1.4 : 1 });
    }
    if (reuse ? !!S.p : flush(S, true)) ctx.drawImage(S.c, Math.round(ox2 - ox), Math.round(oy2 - oy + introY));
    if (g && angry) glow(g, e.headX - ox, e.headY - oy, 30, "255,210,110", 0.25);
    if (e.state === "windTongue" || e.state === "windTail" || e.state === "display" || e.state === "windRush") telegraph(ctx, e.headX - ox, e.headY - oy - 22, t);
    if (e.state === "windTongue") { const a = e.aim; for (let s = 24; s < 166; s += 6) if (((s >> 2) + Math.floor(t * 20)) & 1) { ctx.fillStyle = css(PAL.R.hibiscus[3]); ctx.fillRect(Math.round(e.headX - ox + Math.cos(a) * s), Math.round(e.headY - oy + Math.sin(a) * s), 1, 1); } }
    if (e.state === "skid" || e.state === "slammed") for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; ctx.fillStyle = "#fff4b8"; ctx.fillRect(Math.round(e.headX - ox + Math.cos(a) * 12), Math.round(e.headY - oy - 14 + Math.sin(a) * 3), 2, 2); }
  };
  // the shed tail: the Gila's own skin (beaded black, bands of salmon and gold), thick at the cut and tapering
  // to the tip, lit from the top-left; the cut end a raw wound (a rim of dark blood, the flesh, the white of the
  // vertebra in its middle), still bleeding as it thrashes
  E.DRAW.mootail = (e, ctx, ox, oy, t, g, introY, fl) => {
    if (!e.body) return;
    if (e.net && e.nb) { e.body.length = e.nb.length / 2; for (let i = 0; i < e.body.length; i++) { if (!e.body[i]) e.body[i] = { x: 0, y: 0 }; e.body[i].x = e.nb[i * 2]; e.body[i].y = e.nb[i * 2 + 1]; } }
    const S = e.S, W = S.w, cxw = e.x, cyw = e.y, ox2 = cxw - W / 2, oy2 = cyw - W / 2;
    begin(S);
    const pp = painterOn(S, fl), { put } = pp, b = e.body, n = b.length, PA = P8("obsidian").slice(1), U = P8("sun"), HB = P8("hibiscus"), GS = [U[2], U[3], HB[4]], fade = Math.min(1, (e.life ?? 10) / 2);
    for (let i = n - 1; i >= 0; i--) {
      const px = b[i].x - ox2, py = b[i].y - oy2 - (e.z || 0), q = b[Math.max(0, i - 1)], r2b = b[Math.min(n - 1, i + 1)], a = Math.atan2(q.y - r2b.y, q.x - r2b.x), ca = Math.cos(a), sa = Math.sin(a);
      const w = maWidth(i + MA_CUT, MA_N), R2 = Math.ceil(w) + 1;
      for (let yy = -R2; yy <= R2; yy++) for (let xx = -R2; xx <= R2; xx++) {
        const across = (-xx * sa + yy * ca) / w, along = xx * ca + yy * sa; if (Math.abs(across) > 1 || Math.abs(along) > MA_SP * 0.8 + 0.5) continue;
        const nz = Math.sqrt(Math.max(0, 1 - across * across)), l = lightOf(-sa * across, ca * across, nz);
        let c = l > 0.66 ? PA[4] : l > 0.36 ? PA[3] : l > 0.04 ? PA[2] : PA[1];
        // the Gila's bands: salmon and gold beads in rings round the tail, black between
        const band = Math.sin((i + MA_CUT) * 0.9) > 0.15;
        if (band && Math.abs(across) < 0.86) c = GS[l > 0.5 ? 2 : l > 0.1 ? 1 : 0];
        if (((Math.round(along) + Math.round(across * 7)) & 1) === 0 && Math.abs(across) < 0.8 && l > 0.2) c = band ? GS[2] : PA[Math.min(4, 3)];
        if (Math.abs(across) > 0.9) c = PA[0];
        put(px + xx, py + yy, c);
      }
      if (i === 0) {
        // the wound at the cut: an oval of flesh facing back along the tail
        const R3 = w * 0.95;
        for (let yy = -R3; yy <= R3; yy++) for (let xx = -R3; xx <= R3; xx++) {
          const u2 = (xx * ca + yy * sa), v2 = (-xx * sa + yy * ca) / R3; if (u2 < -1 || u2 > 2.2 || Math.abs(v2) > 1) continue;
          const rr = Math.hypot(v2, (u2 - 0.6) / 1.6);
          put(px + xx + ca * 2, py + yy + sa * 2, rr < 0.22 ? [244, 236, 220] : rr < 0.34 ? [190, 170, 150] : rr < 0.7 ? HB[3] : rr < 0.9 ? HB[2] : [70, 12, 16]);
        }
      }
    }
    if (flush(S, true)) { ctx.globalAlpha = fade; ctx.drawImage(S.c, Math.round(ox2 - ox), Math.round(oy2 - oy)); ctx.globalAlpha = 1; }
    if (Math.random() < 0.25 && fade > 0.5) Combat.addPart({ x: b[0].x + rnd(-2, 2), y: b[0].y - 2, vx: rnd(-20, 20), vy: rnd(-30, 0), g: 260, life: 0.5, col: Math.random() < 0.5 ? "#8a1020" : "#c8303a", size: 1, kind: "debris" });
  };
  E.ON_DEATH.mooalii = (e) => { Combat.shake = 1; for (const q of Level.cur.enemies) if (q.type === "mootail" && !q.dead) { q.dead = true; E.death(q); } };
  E.NET.mooalii = {
    ser: (q, o) => { o.b = q.body.flatMap((p) => [r1(p.x), r1(p.y)]); o.va = r2(q.va); o.hx = r1(q.headX); o.hy = r1(q.headY); o.tg = r2(q.tongue); o.dw = r2(q.dew); o.pu = r2(q.push); o.lk = r2(q.look); o.bl = q.blink > 0 ? 1 : 0; o.ph = q.phase; o.nn = q.n; if (q.aim !== undefined) o.am2 = r2(q.aim); o.ut = q.untouchable ? 1 : 0; o.ft = q.feet ? q.feet.flatMap((f) => [r1(f.x), r1(f.y), r1(f.lift)]) : null; },
    app: (e, o) => { e.nb = o.b; e.va = o.va; e.headX = o.hx; e.headY = o.hy; e.tongue = o.tg; e.dew = o.dw; e.push = o.pu; e.look = o.lk; e.blink = o.bl ? 0.1 : 0; e.phase = o.ph; e.n = o.nn; e.aim = o.am2; e.untouchable = !!o.ut; if (o.ft) { e.feet = []; for (let i = 0; i < o.ft.length; i += 3) e.feet.push({ x: o.ft[i], y: o.ft[i + 1], lift: o.ft[i + 2] }); } },
  };
  E.NET.mootail = { ser: (q, o) => { o.b = q.body ? q.body.flatMap((p) => [r1(p.x), r1(p.y)]) : []; o.z = r1(q.z || 0); o.lf = r1(q.life); }, app: (e, o) => { e.nb = o.b; e.z = o.z; e.life = o.lf; if (!e.body) e.body = []; } };

  // ================================================================== Kanapī-Nui, mother of the brood
  ST.kanapinui = { hp: 2000, r: 26, mat: "flesh", kb: 0, boss: true, big: 30, name: "KANAPĪ-NUI, MOTHER OF THE BROOD", colors: [css(R().bio_violet[3]), css(R().bio_teal[6]), css(R().sun[3])] };
  const KN_N = 42, KN_SP = 6.6, KN_MID = 7;
  const knWidth = (i) => (i === 0 ? 12 : i < 4 ? 13 + i * 0.3 : Math.max(5, 14 - Math.max(0, i - 22) * 0.4));
  E.SETUP.kanapinui = (e) => {
    e.hideBar = true; e.cd = 2; e.va = -Math.PI / 2; e.headX = e.x; e.headY = e.y; e.out = KN_N; e.walkPh = 0; e.rear = 0; e.under = false; e.phase = 1; e.calls = 0; e.hitSet = {}; e.trail = [];
    e.body = []; for (let k = 0; k < KN_N; k++) e.body.push({ x: e.x + Math.sin(k * 0.3) * 30, y: e.y + k * KN_SP * 0.6 });
    e.S = Surface(420, 380);
    if (e.enter === "burst") { e.out = 0; e.state = "under"; e.under = true; e.untouchable = true; }
  };
  const knSync = (e) => { const b = e.body; b[0].x = e.headX; b[0].y = e.headY; follow(b, KN_SP); const m = b[KN_MID]; e.x = m.x; e.y = m.y; };
  function knMove(e, a, sp, dt, turn, ignoreWalls) {
    e.va += angDiff(a, e.va) * Math.min(1, dt * (turn || 4));
    const nx = e.headX + Math.cos(e.va) * sp * dt, ny = e.headY + Math.sin(e.va) * sp * dt, ok = (x, y) => (ignoreWalls ? Level.walkable(x, y) || Level.waterAt(x, y) : free(x, y, 8));
    let moved = false; if (ok(nx, e.headY)) { e.headX = nx; moved = true; } if (ok(e.headX, ny)) { e.headY = ny; moved = true; }
    if (!moved) e.va += rnd(0.8, 1.8);
    e.walkPh += sp * dt * 0.3; return moved;
  }
  AI.kanapinui = function (e, dt, t, P, L, api, d, live) {
    if (!e.started) { e.started = 1; if (e.enter === "burst") { e.out = 0; e.state = "under"; e.under = true; e.untouchable = true; e.trail = []; } }
    const heroes = E.alive || [], toP = Math.atan2(P.y - 8 - e.headY, P.x - e.headX), hd = Math.hypot(P.x - e.headX, P.y - 8 - e.headY);
    if (!e.announced && e.alerted) { e.announced = true; L.banner = { title: e.name, sub: "The brood's mother rises", t0: t }; sfx(api, "broodRoar"); }
    e.cd -= dt; e.armor = 1; e.moving = false; e.rear = Math.max(0, e.rear - dt * 1.5);
    const frantic = false;
    if (e.phase === 1 && e.hp < e.max * 0.5) { e.phase = 2; e.calls = 0; L.banner = { title: "THE MOTHER BURNS", sub: "Her brood answers", t0: t }; e.callNow = 1; Combat.shake = 1; sfx(api, "broodRoar"); }
    // burning: everything she does, faster
    if (e.phase >= 2) dt *= 1.35;
    if (e.callNow && (e.state === "hunt" || e.state === "under")) {
      e.callNow = 0; sfx(api, "broodRoar");
      // her brood comes out of the walls: mites, and a young kanapī or two
      const nm = 3 + heroes.length, nk = e.phase >= 3 ? 2 : 1;
      for (let k = 0; k < nm + nk; k++) { const a = (k / (nm + nk)) * TAU, kind = k < nk ? "kanapi" : "mite"; let x = P.x + Math.cos(a) * 140, y = P.y + Math.sin(a) * 100; [x, y] = freeNear(x, y); const c = E.spawn(kind, x, y, 970, L); if (c) { c.alerted = true; c.enter = kind === "kanapi" ? "burst" : "scurry"; c.introT = 0.9; if (kind === "kanapi") { c.state = "under"; c.untouchable = true; } L.enemies.push(c); } }
    }
    if (e.out < KN_N && !e.under) e.out = Math.min(KN_N, e.out + dt * 40);
    if (e.state === "idle" || e.state === "hunt") {
      e.state = "hunt"; e.untouchable = false; e.under = false;
      e.moving = knMove(e, toP + Math.sin(t * 2.4) * 0.6, hd > 120 ? 120 : 80, dt, 3);
      if (e.cd <= 0) {
        const r = Math.random(); e.acts = (e.acts || 0) + 1;
        if (e.acts > 2 && r < 0.5) { e.state = "dive"; e.st = 0; e.acts = 0; sfx(api, "burrow"); L.fx.push({ kind: "crater", x: e.headX, y: e.headY, t: 0, dur: 6, R: 22 }); }
        else if (hd < 150 && r < 0.4) { e.state = "rearUp"; e.st = 0; e.aim = toP; sfx(api, "chitter"); }
        else if (r < 0.65) { e.state = "ring"; e.st = 0; e.ringA = Math.atan2(e.headY - P.y, e.headX - P.x); e.ringDir = Math.random() < 0.5 ? 1 : -1; e.ringOn = P; e.hitSet = {}; sfx(api, "chitter"); }
        else if (e.phase >= 2) { e.state = "lift"; e.st = 0; sfx(api, "broodRoar"); }
        else { e.state = "rearUp"; e.st = 0; e.aim = toP; }
      }
    } else if (e.state === "rearUp") {
      // the front of her lifts high, forelegs groping at the air, the head swaying to aim...
      e.rear = Math.min(1, e.st / 0.7); e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 3); e.va += angDiff(e.aim, e.va) * Math.min(1, dt * 6);
      if (e.st > (frantic ? 0.6 : 0.85)) { e.state = "strike"; e.st = 0; e.hitSet = {}; sfx(api, "bite"); e.strikes = (e.strikes || 0) + 1; }
    } else if (e.state === "strike") {
      // ...and comes down in a long strike
      const sp = 520 * Math.max(0, 1 - e.st / 0.3); knMove(e, e.aim, sp, dt, 20); e.rear = Math.max(0, 1 - e.st / 0.15);
      hitAny(e, e.headX + Math.cos(e.aim) * 10, e.headY + Math.sin(e.aim) * 6, 22, 2, e.hitSet, "kanapi");
      if (e.st > 0.38) { if (e.phase >= 2 && e.strikes < 2) { e.state = "rearUp"; e.st = 0.35; } else { e.strikes = 0; e.state = "hunt"; e.st = 0; e.cd = rnd(1.2, 1.8); } }
    } else if (e.state === "ring") {
      // she runs a ring round you, closing it; her body burns where it touches. Roll through her to get out.
      const Q = e.ringOn || P, rr = 120 - Math.min(1, e.st / 2.2) * 50;
      e.ringA += e.ringDir * dt * (frantic ? 2.6 : 2.1);
      const tx = Q.x + Math.cos(e.ringA) * rr, ty = Q.y + Math.sin(e.ringA) * rr * 0.75;
      knMove(e, Math.atan2(ty - e.headY, tx - e.headX), 300, dt, 12, true); e.moving = true;
      if (Math.random() < dt * 3) e.hitSet = {};
      for (let i = 2; i < e.body.length; i += 3) hitAny(e, e.body[i].x, e.body[i].y, 12, 1, e.hitSet, "kanapi");
      if (e.st > 2.4) { e.state = "rearUp"; e.st = 0.3; e.aim = Math.atan2(Q.y - 8 - e.headY, Q.x - e.headX); }
    } else if (e.state === "lift") {
      // she lifts a great length of herself... and slams it down; the glow bursts off her in rings
      e.rear = Math.min(1, e.st / 0.8) * 1.3;
      if (e.st > 0.95) { e.state = "slam"; e.st = 0; for (let i = 0; i < 18; i += 6) L.fx.push({ kind: "lightring", x: e.body[i].x, y: e.body[i].y, t: -i * 0.03, dur: 1, R: 110, dmg: 1 }); L.fx.push({ kind: "quake", x: e.headX, y: e.headY, t: 0, dur: 0.5, R: 70, dmg: 2 }); Combat.shake = 1; sfx(api, "stone"); sfx(api, "jellyRelease"); }
    } else if (e.state === "slam") { e.rear = Math.max(0, 1 - e.st / 0.2); e.armor = 1.3; if (e.st > 0.9) { e.state = "hunt"; e.st = 0; e.cd = rnd(1.2, 1.7); } }
    else if (e.state === "dive") {
      // head first into the floor, the body pouring after it
      e.out = Math.max(0, KN_N * (1 - e.st / 0.8)); e.untouchable = e.st > 0.4;
      if (Math.random() < 0.5) Combat.addPart({ x: e.headX + rnd(-12, 12), y: e.headY, vx: rnd(-70, 70), vy: rnd(-90, -30), g: 260, life: rnd(0.5, 0.9), col: Math.random() < 0.5 ? "#8a7a6a" : "#c4b498", size: Math.random() < 0.3 ? 3 : 2, kind: "debris" });
      if (e.st > 0.8) { e.state = "under"; e.st = 0; e.under = true; e.untouchable = true; e.bursts = 1; }
    } else if (e.state === "under") {
      // a crack of light (a wake, in the water) running at you under the floor
      e.untouchable = true; e.under = true; knMove(e, toP, frantic ? 190 : 150, dt, 5, true);
      e.trail.unshift([e.headX, e.headY]); if (e.trail.length > 40) e.trail.length = 40;
      if (Math.random() < dt * 8) Combat.addPart({ x: e.headX + rnd(-8, 8), y: e.headY, vx: rnd(-30, 30), vy: rnd(-50, -20), g: 220, life: 0.5, col: "#a89a88", size: 1, kind: "debris" });
      if ((hd < 30 && e.st > 0.6) || e.st > 3.2) { e.state = "windBurst"; e.st = 0; L.fx.push({ kind: "eruption", x: e.headX, y: e.headY, t: 0, dur: 0.95, R: 34, dmg: 2 }); sfx(api, "chitter"); }
    } else if (e.state === "windBurst") {
      if (e.st > (frantic ? 0.5 : 0.65)) {
        e.under = false; e.untouchable = false; e.out = 0; e.trail = []; for (const b of e.body) { b.x = e.headX; b.y = e.headY; }
        Combat.shake = 1; sfx(api, "burst"); e.rear = 1;
        // the ground bursts: slabs and stones flung out, a crater left
        L.fx.push({ kind: "crater", x: e.headX, y: e.headY, t: 0, dur: 7, R: 30 });
        for (let k = 0; k < 26; k++) { const a = Math.random() * TAU, sp = rnd(60, 180); Combat.addPart({ x: e.headX, y: e.headY - 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6 - rnd(60, 140), g: 340, life: rnd(0.6, 1.1), col: k % 3 ? "#9a8a78" : "#d4c6aa", size: k % 4 ? 2 : 3, kind: "debris" }); }
        e.state = "hunt"; e.st = 0; e.cd = rnd(1.0, 1.4);
      }
    } else if (e.state === "reburrow") {
      // frantic: up, and straight back down to come up again under you
      knMove(e, toP, 160, dt, 6); e.out = Math.min(KN_N * 0.5, e.out + dt * 40);
      if (e.st > 0.7) { e.state = "dive"; e.st = 0.4; }
    }
    if (!e.under) knSync(e); else { e.x = e.headX; e.y = e.headY; }
  };
  // she is too long to paint whole in one buffer at the size of a hall: her plates are stamped from a small set
  // pre-painted at every angle (lit from the top-left as she turns), and her legs, antennae and the light on
  // her drawn over them. Raised parts (rearing) are lifted on screen and their shadows stay on the ground.
  const KN_PLATES = new Map(); let KN_RED = false;
  function plate(w, ai, fl) {
    const key = w + ":" + ai + (fl ? "f" : "") + (KN_RED ? "r" : ""); let c = KN_PLATES.get(key); if (c) return c;
    const a = (ai / 32) * TAU, ca = Math.cos(a), sa = Math.sin(a), S2 = Math.ceil(w) * 2 + 4, [cv, cx] = K.canvas(S2, S2), im = cx.createImageData(S2, S2), d = new Uint32Array(im.data.buffer), BV = P8("bio_violet"), BT = P8("bio_teal"), O = P8("obsidian");
    for (let y = 0; y < S2; y++) for (let x = 0; x < S2; x++) {
      const dx = x + 0.5 - S2 / 2, dy = y + 0.5 - S2 / 2, along = dx * ca + dy * sa, across = -dx * sa + dy * ca, q = (along / (KN_SP * 0.78)) ** 2 + (across / w) ** 2; if (q > 1) continue;
      const nz = Math.sqrt(1 - q), l = lightOf(dx / w, dy / w, nz);
      let c = l > 0.62 ? BV[3] : l > 0.25 ? BV[2] : BV[1];
      if (q > 0.72) c = along > 0 ? BT[4] : O[0];
      if (Math.abs(Math.abs(across) - w * 0.42) < 1.3 && Math.abs(along) < 1.8) c = BT[6];
      if (Math.abs(across) < 1 && q < 0.5) c = BV[4];                                       // a ridge down the middle
      d[y * S2 + x] = fl ? WHITE : c;
    }
    cx.putImageData(im, 0, 0); c = { cv, S2 }; KN_PLATES.set(key, c); return c;
  }
  const knDraw = (e, ctx, ox, oy, t, g, introY, fl) => {
    if (!e.body) return;
    if (e.net && e.nb) for (let i = 0; i < e.body.length; i++) { e.body[i].x = e.nb[i * 2]; e.body[i].y = e.nb[i * 2 + 1]; }
    const BT = PAL.R.bio_teal, BV = PAL.R.bio_violet, U = PAL.R.sun, O = PAL.R.obsidian;
    if (e.under || e.state === "windBurst") {
      // under the ground: the crust heaves up over her in broken plates along her way, cracks running off the
      // ridge, the freshest plates highest; at her head a mound splitting open
      const tr = e.net ? (e.trail = [[e.headX ?? e.x, e.headY ?? e.y]].concat(e.trail || []).slice(0, 40)) : e.trail;
      const TOP = [184, 170, 150], SIDE = [120, 106, 94], DARK = [58, 48, 46], CRACK = "#161012", red = e.phase >= 2;
      for (let i = tr.length - 1; i >= 0; i--) {
        const [px2, py2] = tr[i], s2 = i / Math.max(1, tr.length), hgt = (1 - s2) * 5 + 1, X = Math.round(px2 - ox), Y = Math.round(py2 - oy);
        const nx = i + 1 < tr.length ? tr[i + 1][0] - px2 : 1, ny = i + 1 < tr.length ? tr[i + 1][1] - py2 : 0, l = Math.hypot(nx, ny) || 1, ux = nx / l, uy = ny / l;
        for (const sd of [-1, 1]) {
          // a plate tipped up on either side of the ridge
          const hx = Math.round(X - uy * sd * 5), hy = Math.round(Y + ux * sd * 3), w = 4 + ((K.hash2(Math.round(px2), Math.round(py2), sd + 2) * 4) | 0), tilt = sd * 0.5;
          ctx.fillStyle = "rgba(10,8,10,0.35)"; ctx.fillRect(hx - w / 2 + 2, hy + 1, w, 2);
          for (let yy = 0; yy < hgt; yy++) { ctx.fillStyle = PAL.css(yy === 0 ? TOP : yy < hgt - 1 ? SIDE : DARK); ctx.fillRect(Math.round(hx - w / 2 + yy * tilt), hy - Math.round(hgt) + yy, w, 1); }
          ctx.fillStyle = PAL.css([214, 202, 184]); ctx.fillRect(Math.round(hx - w / 2), hy - Math.round(hgt), 2, 1);
          // a crack running off it
          if (i % 3 === 0) { let cx2 = hx, cy2 = hy; ctx.fillStyle = CRACK; for (let k = 0; k < 7; k++) { cx2 += Math.round(-uy * sd + (K.hash2(i, k, sd) - 0.5) * 2); cy2 += Math.round(ux * sd * 0.6 + (K.hash2(k, i, sd) - 0.5)); ctx.fillRect(cx2, cy2, 1, 1); } }
        }
        ctx.fillStyle = CRACK; ctx.fillRect(X - 1, Y - Math.round(hgt), 2, 1);
      }
      // the mound over her head: earth bulging and splitting, stones rolling off it
      const hx = Math.round((e.headX ?? e.x) - ox), hy = Math.round((e.headY ?? e.y) - oy), burst = e.state === "windBurst" ? Math.min(1, e.st / 0.6) : 0, mr = 10 + burst * 8, sh = burst > 0 ? Math.round(Math.sin(t * 60) * burst * 1.5) : 0;
      for (let yy = -mr; yy <= 2; yy++) for (let xx = -mr * 1.4; xx <= mr * 1.4; xx++) {
        const q = (xx / (mr * 1.4)) ** 2 + ((yy + 2) / mr) ** 2; if (q > 1) continue;
        const lit = -xx / (mr * 1.4) * 0.5 - yy / mr * 0.6, c = q > 0.85 ? DARK : lit > 0.3 ? TOP : lit > -0.1 ? SIDE : DARK;
        ctx.fillStyle = PAL.css(c); ctx.fillRect(hx + Math.round(xx) + sh, hy + Math.round(yy * 0.6), 1, 1);
      }
      // the cracks splitting the mound open (wider as she is about to burst), her light under them
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.3, len = 4 + burst * 14; for (let r = 2; r < len; r++) { ctx.fillStyle = burst > 0.4 && r < len * 0.6 ? (red ? "#ff6a3a" : "#9ef0e0") : CRACK; ctx.fillRect(Math.round(hx + Math.cos(a) * r + Math.sin(r + k) * 0.8) + sh, Math.round(hy - 3 + Math.sin(a) * r * 0.5), 1, 1); } }
      if (g) glow(g, hx, hy, e.state === "windBurst" ? 54 : 26, red ? "255,90,40" : "92,226,200", e.state === "windBurst" ? 0.6 * burst + 0.2 : 0.18);
      if (e.state === "windBurst") telegraph(ctx, hx, hy - 24, t);
      return;
    }
    const b = e.body, n = Math.min(b.length, Math.round(e.out ?? KN_N)), rear = e.rear || 0;
    const lift = (i) => (rear > 0 && i < 12 ? (1 - i / 12) ** 1.3 * 40 * Math.min(1.3, rear) : 0);
    // shadows of the raised front on the ground
    ctx.fillStyle = "rgba(10,12,16,0.3)";
    for (let i = 0; i < n; i += 2) ctx.fillRect(Math.round(b[i].x - ox - knWidth(i)), Math.round(b[i].y - oy + 2), Math.round(knWidth(i) * 2), 3);
    // legs: forty pairs, a wave rippling down her; the forelegs of a rearing mother grope at the air
    for (let i = 1; i < n; i++) {
      const p = b[i], q = b[i - 1], a = Math.atan2(q.y - p.y, q.x - p.x), ca = Math.cos(a), sa = Math.sin(a), w = knWidth(i), ly = lift(i), ph = (e.walkPh || 0) * 1.2 - i * 0.7;
      for (const s of [-1, 1]) {
        const sw = Math.sin(ph + (s > 0 ? 0 : Math.PI)) * (e.moving || e.state === "ring" ? 5 : 1.2) + (ly > 4 ? Math.sin(t * 8 + i) * 4 : 0);
        const lx = p.x - sa * s * w, lyy = p.y + ca * s * w - ly, kx = lx - sa * s * 8 + ca * sw, ky = lyy + ca * s * 6 + sa * sw - 3, fx = kx - sa * s * 6 + ca * (sw - 3), fy = ky + ca * s * 5 + sa * (sw - 3) + 5 + (ly > 4 ? -ly * 0.3 : 0);
        for (const [ax, ay, bx2, by2, c] of [[lx, lyy, kx, ky, U[1]], [kx, ky, fx, fy, U[2]]]) { const m = Math.ceil(Math.max(Math.abs(bx2 - ax), Math.abs(by2 - ay))); for (let k = 0; k <= m; k++) { ctx.fillStyle = css(c); ctx.fillRect(Math.round(ax + (bx2 - ax) * k / m - ox), Math.round(ay + (by2 - ay) * k / m - oy), 1, 1); } }
      }
    }
    // the plates, tail first; the light runs down her in a slow wave
    for (let i = n - 1; i >= 0; i--) {
      const p = b[i], q = b[Math.max(0, i - 1)], r = b[Math.min(n - 1, i + 1)], a = i === 0 ? Math.atan2(p.y - r.y, p.x - r.x) : Math.atan2(q.y - p.y, q.x - p.x), ai = ((Math.round((a / TAU) * 32) % 32) + 32) % 32;
      const P2 = plate(knWidth(i), ai, fl && e.flash > 0);
      ctx.drawImage(P2.cv, Math.round(p.x - P2.S2 / 2 - ox), Math.round(p.y - P2.S2 / 2 - oy - lift(i)));
      const wave = Math.sin(t * 3 - i * 0.45);
      if (wave > 0.75) { ctx.fillStyle = css(BT[7]); const w = knWidth(i) * 0.42; ctx.fillRect(Math.round(p.x - ox - Math.sin(a) * w), Math.round(p.y - oy + Math.cos(a) * w - lift(i)), 1, 1); ctx.fillRect(Math.round(p.x - ox + Math.sin(a) * w), Math.round(p.y - oy - Math.cos(a) * w - lift(i)), 1, 1); }
      if (g && i % 4 === 0) glow(g, p.x - ox, p.y - oy - lift(i), 22, "92,226,200", 0.16 + (wave > 0.5 ? 0.12 : 0));
    }
    // the tail's long caudal legs trailing
    if (n === b.length) { const p = b[n - 1], q = b[n - 2], a = Math.atan2(p.y - q.y, p.x - q.x); for (const s of [-1, 1]) for (let k = 0; k < 26; k++) { const aa = a + s * 0.25 + Math.sin(t * 3 + k * 0.2) * 0.05; ctx.fillStyle = css(k % 5 === 0 ? BT[6] : U[1]); ctx.fillRect(Math.round(p.x + Math.cos(aa) * k - ox), Math.round(p.y + Math.sin(aa) * k - oy), 1, 1); } }
    if (n >= 1) {
      // the head: a crown of eyes, great curved forcipules, antennae that never stop
      const p = b[0], q = b[1], ha = Math.atan2(p.y - q.y, p.x - q.x), ca = Math.cos(ha), sa = Math.sin(ha), hy = p.y - lift(0), open = e.state === "rearUp" ? 1 : e.state === "strike" ? 0.2 : 0.45 + Math.sin(t * 5) * 0.08;
      for (const s of [-1, 1]) {
        const a0 = ha + s * open * 0.9, bx = p.x + ca * 8 - sa * s * 6, by = hy + sa * 8 + ca * s * 6;
        for (let r = 0; r < 18; r++) { const a = a0 - s * r * 0.11, w = r < 12 ? 2 : 1; ctx.fillStyle = css(r > 13 ? U[5] : r % 4 === 0 ? O[0] : U[3]); ctx.fillRect(Math.round(bx + Math.cos(a) * r - ox), Math.round(by + Math.sin(a) * r - oy), w, w); }
        const tw = Math.sin(t * 6 + s * 1.7) * 0.35 + Math.sin(t * 13 + s) * 0.08;
        for (let r = 0; r < 44; r++) { const a = ha + s * (0.35 + r * 0.02) + tw * (r / 44); ctx.fillStyle = css(r % 6 === 0 ? BT[7] : U[1]); ctx.fillRect(Math.round(p.x + Math.cos(a) * (8 + r) - ox), Math.round(hy + Math.sin(a) * (8 + r) - oy), 1, 1); }
      }
      for (const [ex, ey] of [[4, -5], [4, 5], [6, -3], [6, 3], [2, -7], [2, 7]]) { ctx.fillStyle = css(e.state === "rearUp" || e.state === "windBurst" ? (Math.sin(t * 30) > 0 ? BT[7] : U[6]) : BT[6]); ctx.fillRect(Math.round(p.x + ca * ex - sa * ey - ox), Math.round(hy + sa * ex + ca * ey - oy), 2, 2); }
      if (g) glow(g, p.x - ox, hy - oy, 34, "120,240,220", 0.35);
    }
    if (e.state === "rearUp" || e.state === "lift") telegraph(ctx, b[0].x - ox, b[0].y - oy - 30 - lift(0), t);
    if (e.state === "rearUp") { const a = e.aim; for (let s = 20; s < 150; s += 6) if (((s >> 2) + Math.floor(t * 20)) & 1) { ctx.fillStyle = css(BT[6]); ctx.fillRect(Math.round(e.headX - ox + Math.cos(a) * s), Math.round(e.headY - oy + Math.sin(a) * s), 1, 1); } }
    if (e.state === "slam") for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; ctx.fillStyle = "#e8fff8"; ctx.fillRect(Math.round(e.headX - ox + Math.cos(a) * 14), Math.round(e.headY - oy - 18 + Math.sin(a) * 3), 2, 2); }
    void BV;
  };
  E.DRAW.kanapinui = (e, ...a) => { if (e.phase >= 2 && window.Ruins3 && Ruins3.withRed && !e.under && e.state !== "windBurst") { KN_RED = true; try { Ruins3.withRed(() => knDraw(e, ...a)); } finally { KN_RED = false; } } else knDraw(e, ...a); };
  // a crater where she went down or came up: a dark hole, its rim of broken crust, fading
  E.FX.crater = {
    draw(ctx, r, ox, oy, t) {
      const X = Math.round(r.x - ox), Y = Math.round(r.y - oy), f = Math.max(0, Math.min(1, (r.dur - r.t) / 1.5)), R2 = r.R;
      ctx.globalAlpha = f;
      for (let yy = -R2; yy <= R2; yy++) for (let xx = -R2; xx <= R2; xx++) {
        const a = Math.atan2(yy, xx), q = Math.hypot(xx, yy) / (R2 * (0.85 + 0.15 * K.hash2(Math.round(a * 6), 3, 7))); if (q > 1) continue;
        ctx.fillStyle = q < 0.55 ? "#0c080a" : q < 0.7 ? "#2a2220" : q < 0.85 ? (yy < 0 ? "#6a5c52" : "#3a302c") : (yy < 0 ? "#b4a48e" : "#7a6c5e");
        ctx.fillRect(X + xx, Y + Math.round(yy * 0.55), 1, 1);
      }
      ctx.globalAlpha = 1;
    },
  };
  E.ON_DEATH.kanapinui = (e) => { Combat.shake = 1; for (const q of Level.cur.enemies) if (!q.dead && q.tribe === 970) { q.dead = true; E.death(q); } for (let k = 0; k < 60; k++) { const b = e.body[(Math.random() * e.body.length) | 0], a = Math.random() * TAU; Combat.addPart({ x: b.x, y: b.y - 6, vx: Math.cos(a) * rnd(30, 120), vy: Math.sin(a) * rnd(20, 90) - 40, g: 160, life: rnd(0.6, 1.4), col: k % 3 ? css(R().bio_teal[6]) : css(R().bio_violet[5]), size: k % 4 ? 1 : 2, kind: "ember", glow: true }); } };
  E.NET.kanapinui = {
    ser: (q, o) => { o.b = q.body.flatMap((p) => [r1(p.x), r1(p.y)]); o.hx = r1(q.headX); o.hy = r1(q.headY); o.va = r2(q.va); o.ou = r1(q.out); o.wp = r1(q.walkPh); o.rr = r2(q.rear); o.un = q.under ? 1 : 0; o.ut = q.untouchable ? 1 : 0; if (q.aim !== undefined) o.am2 = r2(q.aim); },
    app: (e, o) => { e.nb = o.b; e.headX = o.hx; e.headY = o.hy; e.va = o.va; e.out = o.ou; e.walkPh = o.wp; e.rear = o.rr; e.under = !!o.un; e.untouchable = !!o.ut; e.aim = o.am2; },
  };
})();
