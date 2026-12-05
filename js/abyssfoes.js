// The creatures of the abyss (Section 6), worked through docs/CREATURE_PROCESS.md.
//   wallspider  - a spider the span of a canoe's outrigger, clinging to the corridor walls in the dark. It drops
//                 on a thread, bites, spits a web that holds your feet; killed, its swollen abdomen splits and
//                 its brood pours out (minispider: small, fast, a nip)
//   voidstalker - the Void-Wake Stalker: a tall shape of folded dark with a pale face, gliding. It leaves a wake
//                 behind it like a boat's, a ribbon where the world is pulled sideways: inside it your feet are
//                 dragged off your line. It slashes, dashes through you trailing wake, folds into its own wake
//                 and steps out of it behind you
//   aikanaka    - the man-eaters of the old stories: huge, grey, tattooed, a necklace of teeth, a club set with
//                 shark's teeth. An overhead blow that cracks the floor, a lunge to seize and bite, a stone thrown
//   mimic       - it wears the shape of one of your people, standing in a dead end, asking for help. Come close
//                 and the face splits top to bottom, the body stretches, and it reaches for you
//   mirrorgolem - THE MIRROR: a golem of black glass with your shape burning in its chest. It moves as your
//                 reflection across the chamber (as you close on it, it closes on you), and when you swing, it
//                 swings your strongest weapon back. Hurt it to half and the mirror breaks: it hunts you. One to
//                 a hero in co-op, each fighting only its own
//   hogman      - the pig-man of the windward valleys: a hunched man with a boar's head and tusks, bristled
//                 back. Gores in a charge, roots up the ground and flings clods, squeals (you reel)
//   greenlady   - the green lady of the gulch: tall, wrapped in wet moss, hair of limu, a face you don't want
//                 to see. Drifts; sinks into the moss and rises elsewhere; moss reaches up under you and drags
//                 you toward her; she wails
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, VX = window.VFX, TAU = Math.PI * 2;
  const { rnd, telegraph, angDiff, tryMove } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const hitAny = (...a) => E.lib4.hitAny(...a);
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const H2 = K.hash2, sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const me = () => window.__G && __G.player;
  const shadow = (ctx, x, y, rx, ry, a) => { ctx.fillStyle = `rgba(4,2,8,${a || 0.4})`; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, TAU); ctx.fill(); };
  const line = (ctx, x0, y0, x1, y1, w, col) => { const L = Math.max(1, Math.hypot(x1 - x0, y1 - y0)); ctx.fillStyle = col; for (let s = 0; s <= L; s += 1) ctx.fillRect(Math.round(x0 + (x1 - x0) * s / L - w / 2), Math.round(y0 + (y1 - y0) * s / L - w / 2), w, w); };
  // drag the local hero (the wake, the moss): only where they could stand
  const drag = (dx, dy) => { const P = me(); if (!P || P.dead || P.rolling) return; if (!Level.solidAt(P.x + dx, P.y + dy) && Level.walkable(P.x + dx, P.y + dy)) { P.x += dx; P.y += dy; } };

  // ================================================================== the wall spider
  ST.wallspider = { hp: 220, r: 12, mat: "flesh", kb: 30, noStun: true, barY: 30, colors: ["#2a1e34", "#6ef0e4", "#120c18"] };
  ST.minispider = { hp: 22, r: 5, mat: "flesh", kb: 90, colors: ["#2a1e34", "#6ef0e4", "#120c18"] };
  E.SETUP.wallspider = (e) => { e.z = 70; e.hang = 1; e.cd = rnd(1, 2); e.hitSet = {}; e.gait = 0; e.hy0 = e.y; };
  E.SETUP.minispider = (e) => { e.cd = rnd(0.3, 0.8); e.gait = 0; e.hitSet = {}; };
  AI.wallspider = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false;
    e.untouchable = e.hang > 0.5;
    if (e.hang > 0) {
      // up in the dark on its thread; it comes down when you pass under
      if (d < 120 || e.alerted) { e.hang -= dt * 1.3; e.z = 70 * sm(e.hang); if (e.hang <= 0) { e.hang = 0; e.z = 0; e.alerted = true; sfx(api, "skitter"); Combat.shake = Math.min(1, Combat.shake + 0.15); } }
      return;
    }
    if (st === "idle" || st === "stalk") {
      e.state = "stalk"; const a = d > 50 ? toP + Math.sin(t * 2 + e.seed) * 0.6 : toP + Math.PI / 2; e.moving = tryMove(e, Math.cos(a) * 70 * dt, Math.sin(a) * 70 * dt); if (e.moving) e.gait += dt * 10;
      if (e.cd <= 0) { if (d < 60) { e.state = "rear"; e.st = 0; e.aim = toP; sfx(api, "hiss"); } else if (d < 200) { e.state = "spitW"; e.st = 0; e.aim = toP; sfx(api, "inhale"); } }
    } else if (st === "rear") { if (u > 0.45) { e.state = "bite"; e.st = 0; e.hitSet = {}; sfx(api, "bite"); } }
    else if (st === "bite") { tryMove(e, Math.cos(e.aim) * 260 * (1 - u / 0.22) * dt, Math.sin(e.aim) * 260 * (1 - u / 0.22) * dt); hitAny(e, e.x + Math.cos(e.aim) * 14, e.y + Math.sin(e.aim) * 10 - 6, 14, 2, e.hitSet, "bite"); if (u > 0.5) { e.state = "stalk"; e.st = 0; e.cd = rnd(1, 1.8); } }
    else if (st === "spitW") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 4); if (u > 0.55) { e.state = "spit"; e.st = 0; for (let k = -1; k <= 1; k++) { const a = e.aim + k * 0.2; L.shots.push({ kind: "web", x: e.x, y: e.y - 10, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, t: 0, life: 1.6, r: 6, dmg: 1 }); } sfx(api, "spit"); } }
    else if (st === "spit") { if (u > 0.5) { e.state = "stalk"; e.st = 0; e.cd = rnd(1.4, 2.2); } }
    e.face = Math.cos(e.state === "bite" ? e.aim : toP) >= 0 ? 1 : -1;
  };
  AI.minispider = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.alerted = true;
    const a = toP + Math.sin(t * 9 + e.seed * 3) * 0.9; e.moving = tryMove(e, Math.cos(a) * 120 * dt, Math.sin(a) * 120 * dt); e.gait += dt * 18;
    if (d < 14 && e.cd <= 0) { e.hitSet = {}; hitAny(e, P.x, P.y, 10, 1, e.hitSet, "bite"); e.cd = 1; }
    e.face = Math.cos(toP) >= 0 ? 1 : -1;
  };
  // the body: a small cephalothorax, a swollen abdomen with teal chevrons glowing, eight jointed legs, each
  // drawn as two segments that lift and plant in two alternating sets of four
  function spiderBody(ctx, x, y, s, f, gait, fl, glowK, rearing) {
    const legC = fl ? "#fff" : "#1a1222", jointC = fl ? "#fff" : "#3a2a48";
    for (let k = 0; k < 8; k++) {
      const side = k < 4 ? -1 : 1, i = k % 4, set = (i + (side > 0 ? 1 : 0)) % 2, ph = Math.sin(gait + set * Math.PI), lift = Math.max(0, ph) * 3 * s;
      const ax = x + side * 3 * s + i * 1.2 * s * f - 2 * s * f, ay = y - 6 * s, spread = (-0.9 + i * 0.6) + (rearing && i === 0 ? -0.6 : 0);
      const kx = ax + side * Math.cos(spread) * 9 * s, ky = ay - 7 * s - lift + Math.sin(spread) * 3 * s, fx = kx + side * Math.cos(spread) * 6 * s + ph * 2 * s * f, fy = y + Math.sin(spread) * 5 * s - lift * 0.4;
      line(ctx, ax, ay, kx, ky, Math.max(1, Math.round(1.4 * s)), legC); line(ctx, kx, ky, fx, fy, 1, legC); ctx.fillStyle = jointC; ctx.fillRect(Math.round(kx), Math.round(ky), 1, 1);
    }
    // abdomen behind, thorax ahead
    const bx = x - f * 7 * s, by = y - 8 * s;
    for (let yy = -6 * s; yy <= 6 * s; yy++) for (let xx = -8 * s; xx <= 8 * s; xx++) { const r = Math.hypot(xx / (8 * s), yy / (6 * s)); if (r > 1) continue; const l = -xx * f / (8 * s) * 0.3 - yy / (6 * s) * 0.5 + (1 - r) * 0.4; let c = l > 0.45 ? "#4a3a5a" : l > 0.1 ? "#2e2238" : "#1a1222"; const chev = Math.abs(Math.abs(xx * f + 2 * s) * 0.6 - ((yy + 8 * s) % (4 * s))) < 0.8 && Math.abs(yy) < 4 * s && xx * f < 4 * s; if (chev) c = glowK > 0.5 ? "#8af8ee" : "#3ab8b0"; ctx.fillStyle = fl ? "#fff" : c; ctx.fillRect(Math.round(bx + xx), Math.round(by + yy), 1, 1); }
    const tx = x + f * 4 * s, ty = y - 8 * s;
    for (let yy = -4 * s; yy <= 4 * s; yy++) for (let xx = -4 * s; xx <= 4 * s; xx++) { if (Math.hypot(xx, yy) > 4 * s) continue; ctx.fillStyle = fl ? "#fff" : yy < -s ? "#3a2a48" : "#1e1628"; ctx.fillRect(Math.round(tx + xx), Math.round(ty + yy), 1, 1); }
    // eyes: a cluster of eight, catching the light; fangs
    ctx.fillStyle = "#c8fff8"; for (const [ex, ey] of [[2, -2], [3, -1], [1, -1], [3, -3], [2, 0]]) ctx.fillRect(Math.round(tx + f * ex * s), Math.round(ty + ey * s), 1, 1);
    ctx.fillStyle = "#d8d0c0"; ctx.fillRect(Math.round(tx + f * 4 * s), Math.round(ty + 2 * s), 1, Math.round(2 * s + (rearing ? 2 : 0))); ctx.fillRect(Math.round(tx + f * 3 * s), Math.round(ty + 2 * s), 1, Math.round(2 * s));
  }
  E.DRAW.wallspider = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 0;
    if (e.hang > 0) { ctx.fillStyle = "rgba(200,220,230,0.5)"; ctx.fillRect(Math.round(x), Math.round(y - z - 120), 1, 110); }
    shadow(ctx, x, y, 16 * (1 - z / 140), 4 * (1 - z / 140), 0.4);
    spiderBody(ctx, x, y - z, 1.6, e.face || 1, e.gait || 0, fl, 0.5 + 0.5 * Math.sin(t * 3), e.state === "rear");
    if (g) L0.glow(g, x - (e.face || 1) * 11, y - z - 12, 26, "110,240,230", 0.35);
    if (e.state === "rear" || e.state === "spitW") telegraph(ctx, x, y - z - 30, t);
  };
  E.DRAW.minispider = (e, ctx, ox, oy, t, g, introY, fl) => { const x = e.x - ox, y = e.y - oy + introY; shadow(ctx, x, y, 6, 2, 0.35); spiderBody(ctx, x, y, 0.55, e.face || 1, e.gait || 0, fl, 1, false); };
  E.ON_DEATH.wallspider = (e) => {
    const L = Level.cur; if (!L || Level.netGuest) return;
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, m = E.spawn("minispider", e.x + Math.cos(a) * 8, e.y + Math.sin(a) * 6, 0, L); if (m) { m.alerted = true; m.kx = Math.cos(a) * 140; m.ky = Math.sin(a) * 110; L.enemies.push(m); } }
    for (let k = 0; k < 24; k++) Combat.addPart({ x: e.x, y: e.y - 10, vx: rnd(-80, 80), vy: rnd(-90, -20), g: 300, life: 0.6, col: k % 3 ? "#3ab8b0" : "#2a1e34", size: 1, kind: "spark" });
  };
  E.SHOT_DRAW.web = (ctx, s, x, y, t) => { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + s.t * 6; line(ctx, x, y, x + Math.cos(a) * 5, y + Math.sin(a) * 5, 1, "rgba(220,235,240,0.8)"); } ctx.strokeStyle = "rgba(220,235,240,0.6)"; ctx.beginPath(); ctx.arc(Math.round(x), Math.round(y), 3, 0, TAU); ctx.stroke(); };
  E.SHOT_END = E.SHOT_END || {};
  // a web that hits holds your feet a while (read through Enemies.tangled, like the lion's mane's lure)
  E.SHOT_TICK = E.SHOT_TICK || {};
  E.SHOT_TICK.web = (s) => { const P = me(); if (P && !P.dead && Math.hypot(P.x - s.x, P.y - 8 - s.y) < 12) P.webT = 2.2; return false; };
  const tang0 = E.tangled; E.tangled = () => { const P = me(); return (tang0 ? tang0() : 0) || (P && P.webT > 0 ? 0.45 : 0); };

  // ================================================================== the Void-Wake Stalker
  ST.voidstalker = { hp: 240, r: 10, mat: "flesh", kb: 40, noStun: true, barY: 46, colors: ["#120c1e", "#c8b8ff", "#2a1e44"] };
  E.SETUP.voidstalker = (e) => { e.wake = []; e.cd = rnd(1, 2); e.hitSet = {}; e.va = 0; e.fade = 0; };
  AI.voidstalker = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = true;
    // the wake: points dropped behind it as it moves, each living a few seconds
    const last = e.wake[e.wake.length - 1]; if (!last || Math.hypot(last.x - e.x, last.y - e.y) > 8) e.wake.push({ x: e.x, y: e.y, t, a: e.va });
    while (e.wake.length && t - e.wake[0].t > 4) e.wake.shift();
    // inside the wake your feet are pulled sideways, across the line it was moving
    const Pm = me(); if (Pm && !Pm.dead) for (const w of e.wake) if (Math.hypot(Pm.x - w.x, Pm.y - w.y) < 16) { const k = 1 - (t - w.t) / 4; drag(Math.cos(w.a + Math.PI / 2) * 70 * k * dt, Math.sin(w.a + Math.PI / 2) * 70 * k * dt); Pm.wakeT = 0.2; break; }
    e.untouchable = st === "fold";
    if (st === "idle" || st === "glide") {
      e.state = "glide"; const a = toP + Math.sin(t * 0.9 + e.seed) * 1.1; e.va += angDiff(a, e.va) * Math.min(1, dt * 2); tryMove(e, Math.cos(e.va) * 62 * dt, Math.sin(e.va) * 62 * dt);
      if (e.cd <= 0) { const r = Math.random(); e.aim = toP; e.st = 0; e.hitSet = {}; if (d < 54 && r < 0.5) { e.state = "windSlash"; sfx(api, "whoosh"); } else if (r < 0.75) { e.state = "windDash"; sfx(api, "inhale"); } else if (e.wake.length > 6) { e.state = "fold"; sfx(api, "portal"); } else { e.state = "windDash"; } }
    } else if (st === "windSlash") { if (u > 0.4) { e.state = "slash"; e.st = 0; L.fx.push({ kind: "voidslash", x: e.x, y: e.y - 16, x2: e.aim, t: 0, dur: 0.35 }); } }
    else if (st === "slash") { hitAny(e, e.x + Math.cos(e.aim) * 18, e.y + Math.sin(e.aim) * 12 - 10, 20, 2, e.hitSet, "claw"); if (u > 0.4) { e.state = "glide"; e.st = 0; e.cd = rnd(1, 1.6); } }
    else if (st === "windDash") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 3); if (u > 0.6) { e.state = "dash"; e.st = 0; e.va = e.aim; sfx(api, "whoosh"); } }
    else if (st === "dash") { tryMove(e, Math.cos(e.aim) * 330 * dt, Math.sin(e.aim) * 330 * dt); hitAny(e, e.x, e.y - 10, 14, 2, e.hitSet, "claw"); if (u > 0.5) { e.state = "glide"; e.st = 0; e.cd = rnd(1.2, 2); } }
    else if (st === "fold") {
      // it folds into its own wake and steps out of it behind you
      e.fade = Math.min(1, u / 0.4);
      if (u > 0.6 && !e.folded) { e.folded = 1; const back = Math.atan2(e.y - P.y, e.x - P.x) + Math.PI; let best = null, bs = -1; for (const w of e.wake) { const s2 = Math.cos(Math.atan2(w.y - P.y, w.x - P.x) - back) - Math.abs(Math.hypot(w.x - P.x, w.y - P.y) - 40) / 80; if (s2 > bs) { bs = s2; best = w; } } const tx = best ? best.x : P.x - Math.cos(toP) * 40, ty = best ? best.y : P.y - Math.sin(toP) * 40; if (!Level.solidAt(tx, ty)) { e.x = tx; e.y = ty; } }
      if (u > 0.9) { e.fade = Math.max(0, 1 - (u - 0.9) / 0.3); if (u > 1.2) { e.folded = 0; e.state = "windSlash"; e.st = 0; e.aim = Math.atan2(P.y - e.y, P.x - e.x); e.hitSet = {}; } }
    }
    e.face = Math.cos(e.state === "dash" || e.state === "slash" ? e.aim : toP) >= 0 ? 1 : -1;
  };
  E.DRAW.voidstalker = (e, ctx, ox, oy, t, g, introY, fl) => {
    // the wake: a ribbon of ripples, chevrons opening back from where it passed (like a boat's), violet
    for (let i = 1; i < e.wake.length; i++) { const w = e.wake[i], k = 1 - (t - w.t) / 4, s = (t - w.t) * 10; if (k <= 0) continue; for (const sd of [-1, 1]) { const a = w.a + Math.PI + sd * 0.55; ctx.fillStyle = `rgba(160,130,255,${0.45 * k})`; ctx.fillRect(Math.round(w.x - ox + Math.cos(a) * s), Math.round(w.y - oy + Math.sin(a) * s * 0.6), 2, 1); } ctx.fillStyle = `rgba(30,16,60,${0.35 * k})`; ctx.fillRect(Math.round(w.x - ox) - 3, Math.round(w.y - oy) - 1, 6, 2); }
    const x = e.x - ox, y = e.y - oy + introY, f = e.face || 1, al = 1 - (e.fade || 0);
    if (al <= 0.02) return; ctx.globalAlpha = al;
    shadow(ctx, x, y, 9, 3, 0.4);
    // the body: a tall narrow shape of folded dark, its hem fraying into the wake; long arms ending in fingers
    for (let yy = 0; yy < 44; yy++) { const w = (yy < 10 ? 3 + yy * 0.3 : 6 - (yy - 10) * 0.08) + Math.sin(yy * 0.5 + t * 4) * 0.8 * (yy > 30 ? 1 : 0); for (let xx = -w; xx <= w; xx++) { const fold = Math.sin(xx * 1.3 + yy * 0.4) > 0.6; ctx.fillStyle = fl ? "#fff" : fold ? "#2a1e44" : "#120c1e"; ctx.fillRect(Math.round(x + xx), Math.round(y - yy), 1, 1); } }
    const slash = e.state === "slash" || e.state === "windSlash", arm = slash ? (e.state === "slash" ? -0.6 : 1.4) : 0.3 + Math.sin(t * 2) * 0.1;
    for (const sd of [-1, 1]) { const a = Math.PI / 2 - sd * (0.3 + arm * (sd === f ? 1 : 0.3)), x1 = x + sd * 5 + Math.cos(a) * 18 * sd, y1 = y - 34 + Math.sin(a) * 18; line(ctx, x + sd * 4, y - 34, x1, y1, 1, fl ? "#fff" : "#1e1430"); for (let k = -1; k <= 1; k++) line(ctx, x1, y1, x1 + Math.cos(a + k * 0.3) * 6 * sd, y1 + Math.sin(a + k * 0.3) * 6, 1, "#3a2a5a"); }
    // the face: a pale oval with no mouth, two dark slots
    ctx.fillStyle = fl ? "#fff" : "#d8d0e8"; ctx.beginPath(); ctx.ellipse(Math.round(x + f), Math.round(y - 42), 3, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#120c1e"; ctx.fillRect(Math.round(x + f - 2), y - 43, 1, 2); ctx.fillRect(Math.round(x + f + 1), y - 43, 1, 2);
    ctx.globalAlpha = 1;
    if (e.state === "windSlash" || e.state === "windDash") telegraph(ctx, x, y - 54, t);
    if (g) L0.glow(g, x, y - 20, 40, "140,110,255", 0.25 * al);
  };
  E.FX.voidslash = { draw(ctx, r, ox, oy) { VX.smear(ctx, r.x - ox, r.y - oy, 10, 28, r.x2 - 1.4, r.x2 + 1.4, ["#120c1e", "#3a2a6a", "#8a6aff", "#d8c8ff", "#ffffff"], 1 - r.t / r.dur); } };
  E.NET.voidstalker = { ser: (q, o) => { o.fd = r2(q.fade); o.wk = q.wake.slice(-24).map((w) => [Math.round(w.x), Math.round(w.y), r2(w.a), r1(w.t)]); }, app: (e, o) => { e.fade = o.fd; e.wake = (o.wk || []).map((w) => ({ x: w[0], y: w[1], a: w[2], t: w[3] })); } };

  // ================================================================== the aikanaka (man-eaters)
  ST.aikanaka = { hp: 270, r: 12, mat: "flesh", kb: 25, noStun: true, barY: 46, colors: ["#6a6a70", "#c84a3a", "#2a2a30"] };
  E.SETUP.aikanaka = (e) => { e.cd = rnd(1, 2); e.hitSet = {}; e.gait = 0; e.club = 0; };
  AI.aikanaka = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false;
    if (st === "idle" || st === "stalk") {
      e.state = "stalk"; if (d > 36) { e.moving = tryMove(e, Math.cos(toP) * 52 * dt, Math.sin(toP) * 52 * dt); if (e.moving) e.gait += dt * 6; }
      if (e.cd <= 0) { e.st = 0; e.aim = toP; e.hitSet = {}; const r = Math.random(); if (d < 64 && r < 0.55) { e.state = "raise"; sfx(api, "growl"); } else if (d < 110 && r < 0.85) { e.state = "crouch"; sfx(api, "growl"); } else if (d >= 90) { e.state = "throwW"; } }
    } else if (st === "raise") { e.club = sm(u / 0.7); e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 2); if (u > 0.75) { e.state = "slam"; e.st = 0; const x = e.x + Math.cos(e.aim) * 30, y = e.y + Math.sin(e.aim) * 22; L.fx.push({ kind: "quake", x, y, t: 0, dur: 0.5, R: 56, dmg: 2 }); hitAny(e, x, y - 6, 24, 3, e.hitSet, "club"); Combat.shake = Math.min(1, Combat.shake + 0.45); sfx(api, "stone"); } }
    else if (st === "slam") { e.club = Math.max(0, 1 - u * 1.5) * -0.6; if (u > 0.9) { e.state = "stalk"; e.st = 0; e.cd = rnd(1.4, 2); e.club = 0; } }
    else if (st === "crouch") { if (u > 0.5) { e.state = "lunge"; e.st = 0; } }
    else if (st === "lunge") {
      tryMove(e, Math.cos(e.aim) * 280 * (1 - u / 0.35) * dt, Math.sin(e.aim) * 280 * (1 - u / 0.35) * dt);
      for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; if (Math.hypot(q.x - e.x, q.y - e.y) < 20 && q._api.hurt(2, e.x, e.y, "bite")) { e.hitSet[k] = 1; e.held = q; e.state = "hold"; e.st = 0; sfx(api, "bite"); } }
      if (e.state === "lunge" && u > 0.6) { e.state = "stalk"; e.st = 0; e.cd = rnd(1, 1.6); }
    } else if (st === "hold") {
      // it has you: you're held at its side until a second bite or you roll free
      const q = e.held; if (q && q === me() && !q.dead && !q.rolling) { q.x += (e.x + e.face * 12 - q.x) * Math.min(1, dt * 10); q.y += (e.y + 2 - q.y) * Math.min(1, dt * 10); }
      if (u > 0.9 || !q || q.rolling || q.dead) { if (u > 0.9 && q && !q.dead && !q.rolling) q._api.hurt(2, e.x, e.y, "bite"); e.held = null; e.state = "stalk"; e.st = 0; e.cd = rnd(1.4, 2); }
    } else if (st === "throwW") { if (u > 0.6) { e.state = "throw"; e.st = 0; const a = Math.atan2(P.y - e.y, P.x - e.x); L.shots.push({ kind: "rock", x: e.x, y: e.y - 28, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, t: 0, life: 1.8, r: 6, dmg: 2 }); sfx(api, "throw"); } }
    else if (st === "throw") { if (u > 0.5) { e.state = "stalk"; e.st = 0; e.cd = rnd(1.4, 2.2); } }
    e.face = Math.cos(e.state === "stalk" ? toP : e.aim) >= 0 ? 1 : -1;
  };
  // per-pixel polygons, lit from the top-left (the gods' and the gargoyle's way of drawing)
  function polyPut(ctx, pts, pal, ox, oy, f, fl, tex) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [px, py] of pts) { x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); }
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y + 0.5) !== (yj > y + 0.5) && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi || 1e-6) + xi) ins = !ins; }
      if (!ins) continue;
      const lx = (x - x0) / Math.max(1, x1 - x0), ly = (y - y0) / Math.max(1, y1 - y0); let l = (1 - lx) * 0.55 + (1 - ly) * 0.35 + PAL.bayer(x, y) * 0.2; if (tex) l += tex(x, y, lx, ly);
      ctx.fillStyle = fl ? "#fff" : pal[Math.max(0, Math.min(pal.length - 1, Math.floor(l * pal.length)))]; ctx.fillRect(ox + (f > 0 ? x : -x - 1), oy + y, 1, 1);
    }
  }
  const SKIN = ["#1e140e", "#3a281e", "#56402e", "#74583e", "#906e4e"];
  E.DRAW.aikanaka = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), f = e.face || 1, step = Math.round(Math.sin(e.gait || 0) * 1.5), c = e.state === "crouch" ? 4 : e.state === "lunge" ? 3 : 0;
    shadow(ctx, x, y, 15, 4, 0.4);
    const P2 = (pts, pal, tex) => polyPut(ctx, pts, pal, x, y, f, fl, tex);
    // legs (thick, bowed), a malo, the barrel of the body leaning forward, the head sunk between the shoulders
    P2([[-9, -16 + c], [-3, -16 + c], [-4 + step, 0], [-10 + step, 0]], SKIN); P2([[2, -16 + c], [8, -16 + c], [9 - step, 0], [3 - step, 0]], SKIN);
    P2([[-10, -20 + c], [10, -20 + c], [8, -12 + c], [-9, -12 + c]], ["#1a0c08", "#3a1a12", "#5a2a1a"]);
    P2([[-12, -40 + c], [11, -42 + c], [14, -32 + c], [10, -19 + c], [-10, -19 + c], [-13, -30 + c]], SKIN, (px, py, lx, ly) => (Math.abs(((px * 3 + py * 2) % 9 + 9) % 9 - 4) < 0.6 && ly > 0.2 && ly < 0.7 ? -9 : 0));
    // white-ash chevrons painted across the chest (not cut: the old marks of their kind), the necklace of teeth
    for (let k = 0; k < 3; k++) for (let i = -5; i <= 5; i++) { ctx.fillStyle = fl ? "#fff" : "#c8bca8"; ctx.fillRect(x + f * (i + 1), y - 34 + c + k * 4 + Math.abs(i) * 0.5 | 0, 1, 1); }
    for (let k = 0; k < 7; k++) { ctx.fillStyle = "#f0e8d8"; ctx.fillRect(x + f * (-5 + k * 2), y - 38 + c + Math.abs(k - 3), 1, 2); }
    const hx = 4, hy = -50 + c + (e.state === "lunge" ? 4 : 0);
    P2([[hx - 6, hy], [hx + 5, hy - 1], [hx + 7, hy + 6], [hx + 5, hy + 10], [hx - 5, hy + 10], [hx - 7, hy + 4]], SKIN);
    for (let k = 0; k < 7; k++) { ctx.fillStyle = "#0e0a08"; ctx.fillRect(x + f * (hx - 7 + k * 2), y + hy - 2 - (k % 2) * 2, 2, 3); }   // wild black hair
    ctx.fillStyle = "#1e140e"; ctx.fillRect(x + f * (hx - 3), y + hy + 3, 8 * f, 1);                                              // the brow
    ctx.fillStyle = e.state === "hold" || e.state === "lunge" ? "#ff4a3a" : "#c8a070"; ctx.fillRect(x + f * (hx + 2), y + hy + 4, 1, 1); ctx.fillRect(x + f * (hx - 1), y + hy + 4, 1, 1);
    ctx.fillStyle = "#3a0a08"; ctx.fillRect(Math.min(x + f * (hx - 2), x + f * (hx + 4)), y + hy + 7, 6, 2); ctx.fillStyle = "#f0e8d8"; for (let k = 0; k < 3; k++) ctx.fillRect(x + f * (hx - 1 + k * 2), y + hy + 7, 1, 1);
    // the club: koa, its head set with shark's teeth, raised over and brought down
    const ca = -Math.PI / 2 - 0.4 + (e.club || 0) * -1.4 + (e.state === "slam" ? 2.2 : 0), sx = x + f * 11, sy = y - 36 + c;
    const cx2 = sx + f * Math.cos(ca) * 28, cy2 = sy + Math.sin(ca) * 28;
    line(ctx, sx, sy, cx2, cy2, 2, fl ? "#fff" : "#6a3a1a"); line(ctx, sx + (cx2 - sx) * 0.55, sy + (cy2 - sy) * 0.55, cx2, cy2, 4, fl ? "#fff" : "#7a4a22");
    for (let k = 0; k < 6; k++) { const s2 = 0.58 + k * 0.08, tx = sx + (cx2 - sx) * s2, ty = sy + (cy2 - sy) * s2; ctx.fillStyle = "#f0e8d8"; ctx.fillRect(Math.round(tx - Math.sin(ca) * 3 * f), Math.round(ty + Math.cos(ca) * 3), 1, 1); ctx.fillRect(Math.round(tx + Math.sin(ca) * 3 * f), Math.round(ty - Math.cos(ca) * 3), 1, 1); }
    P2([[9, -40 + c], [14, -38 + c], [13, -30 + c], [9, -30 + c]], SKIN);
    if (e.state === "raise" || e.state === "crouch" || e.state === "throwW") telegraph(ctx, x, y - 64, t);
  };
  E.SHOT_DRAW.rock = E.SHOT_DRAW.rock || ((ctx, s, x, y) => { ctx.fillStyle = "#5a5660"; ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6); ctx.fillStyle = "#8a8690"; ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 4, 2); });

  // ================================================================== the mimic
  ST.mimic = { hp: 190, r: 9, mat: "flesh", kb: 40, noStun: true, barY: 40, colors: ["#3a2a30", "#ff4a5a", "#1a1014"] };
  const MIM = { 71: "vendor", 72: "smith", 73: "medic", 74: "builder", 75: "chief", 76: "warrior" };
  E.SETUP.mimic = (e) => { e.as = MIM[e.tribe] || "vendor"; e.tribe = 0; e.open = 0; e.cd = 1; e.hitSet = {}; e.gait = 0; e.armor = 0.3; };
  AI.mimic = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false;
    if (e.open < 1 && st !== "reveal") {
      // waiting: it looks like one of yours, and calls to you
      e.armor = 0.3; if (d < 150 && !e.called) { e.called = 1; L.fx.push({ kind: "mimicsay", x: e.x, y: e.y - 40, t: 0, dur: 2.4, s: ["Help me... please...", "Over here! Quickly!", "It's me. Don't you know me?"][((e.seed * 3) | 0) % 3] }); }
      if (d < 50 || e.alerted) { e.state = "reveal"; e.st = 0; sfx(api, "hiss"); } return;
    }
    if (st === "reveal") { e.open = sm(u / 0.8); if (u > 0.9) { e.state = "lurch"; e.st = 0; e.armor = 1; Combat.shake = Math.min(1, Combat.shake + 0.2); } return; }
    if (st === "idle" || st === "lurch") {
      e.state = "lurch"; const a = toP + Math.sin(t * 5 + e.seed) * 0.5; e.moving = tryMove(e, Math.cos(a) * 80 * dt, Math.sin(a) * 80 * dt); e.gait += dt * 9;
      if (e.cd <= 0 && d < 70) { e.state = "reach"; e.st = 0; e.aim = toP; e.hitSet = {}; sfx(api, "growl"); }
    } else if (st === "reach") { if (u > 0.35) { tryMove(e, Math.cos(e.aim) * 200 * dt, Math.sin(e.aim) * 200 * dt); hitAny(e, e.x + Math.cos(e.aim) * 18, e.y + Math.sin(e.aim) * 12 - 12, 16, 2, e.hitSet, "claw"); } if (u > 0.7) { e.state = "lurch"; e.st = 0; e.cd = rnd(0.8, 1.4); } }
    e.face = Math.cos(e.state === "reach" ? e.aim : toP) >= 0 ? 1 : -1;
  };
  // drawn from your friend's own sprite, then pulled wrong: stretched tall, darkened, the face split top to
  // bottom into a red maw lined with teeth, arms grown long
  const mimCache = new Map();
  function mimicArt(as, open, f) {
    const k = as + ":" + Math.round(open * 6) + ":" + f; if (mimCache.has(k)) return mimCache.get(k);
    const src = Cine.frame(as, "front", 0); if (!src) return null;
    const sh = 1 + open * 0.6, W2 = src.width + 16, H3 = Math.ceil(src.height * sh) + 4, [cv, c] = K.canvas(W2, H3);
    c.imageSmoothingEnabled = false; c.drawImage(src, 8, H3 - Math.ceil(src.height * sh), src.width, Math.ceil(src.height * sh));
    if (open > 0) {
      const im = c.getImageData(0, 0, W2, H3), d = im.data; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; d[i] *= 1 - open * 0.55; d[i + 1] *= 1 - open * 0.7; d[i + 2] *= 1 - open * 0.5; } c.putImageData(im, 0, 0);
      const mx = 8 + src.width / 2, my = H3 - src.height * sh * 0.86, mh = src.height * sh * 0.45 * open;
      for (let y = 0; y < mh; y++) { const w = Math.sin(y / mh * Math.PI) * 4 * open; c.fillStyle = "#5a0a14"; c.fillRect(Math.round(mx - w), Math.round(my + y), Math.round(w * 2) || 1, 1); c.fillStyle = "#f0e8d8"; if (y % 3 === 0) { c.fillRect(Math.round(mx - w), Math.round(my + y), 1, 1); c.fillRect(Math.round(mx + w - 1), Math.round(my + y), 1, 1); } }
      c.fillStyle = "#ff3a4a"; c.fillRect(Math.round(mx - 5), Math.round(my - 2), 1, 1); c.fillRect(Math.round(mx + 4), Math.round(my - 2), 1, 1);
      for (const s of [-1, 1]) for (let k = 0; k < 14 * open; k++) { c.fillStyle = "#2a1a20"; c.fillRect(Math.round(mx + s * (6 + k * 0.4)), Math.round(my + 8 + k), 1, 1); }
    }
    mimCache.set(k, cv); return cv;
  }
  E.DRAW.mimic = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), img = mimicArt(e.as, e.open || 0, 1);
    shadow(ctx, x, y, 8, 3, 0.35); if (!img) return;
    const jit = e.open > 0.5 ? Math.round(Math.sin(t * 30) * 1) : 0;
    ctx.save(); ctx.translate(x + jit, y); if ((e.face || 1) < 0) ctx.scale(-1, 1); if (fl) ctx.filter = "brightness(3)"; ctx.drawImage(img, -Math.round(img.width / 2), -img.height + 2); ctx.restore();
    if (e.state === "reach") telegraph(ctx, x, y - img.height - 6, t);
  };
  E.FX.mimicsay = { draw(ctx, r, ox, oy) { const a = r.t < 0.3 ? r.t / 0.3 : r.t > r.dur - 0.4 ? (r.dur - r.t) / 0.4 : 1; ctx.globalAlpha = a; ctx.font = "8px 'Pixelify Sans', monospace"; const w = ctx.measureText(r.s).width + 8; ctx.fillStyle = "rgba(10,8,14,0.8)"; ctx.fillRect(Math.round(r.x - ox - w / 2), Math.round(r.y - oy - 10), Math.round(w), 12); ctx.fillStyle = "#e8e0f0"; ctx.fillText(r.s, Math.round(r.x - ox - w / 2 + 4), Math.round(r.y - oy - 1)); ctx.globalAlpha = 1; } };
  E.NET.mimic = { ser: (q, o) => { o.as = q.as; o.op = r2(q.open); }, app: (e, o) => { e.as = o.as; e.open = o.op; } };

  // ================================================================== the hog man
  ST.hogman = { hp: 300, r: 12, mat: "flesh", kb: 25, noStun: true, barY: 44, colors: ["#5a3a2a", "#e8d8b0", "#2a1a14"] };
  E.SETUP.hogman = (e) => { e.cd = rnd(1, 2); e.hitSet = {}; e.gait = 0; };
  AI.hogman = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false;
    if (st === "idle" || st === "trot") {
      e.state = "trot"; if (d > 40) { e.moving = tryMove(e, Math.cos(toP) * 64 * dt, Math.sin(toP) * 64 * dt); if (e.moving) e.gait += dt * 8; }
      if (e.cd <= 0) { e.st = 0; e.aim = toP; e.hitSet = {}; const r = Math.random(); if (d > 70 && r < 0.5) { e.state = "paw"; sfx(api, "growl"); } else if (d < 90 && r < 0.75) { e.state = "squealW"; sfx(api, "inhale"); } else { e.state = "root"; } }
    } else if (st === "paw") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 3); if (u > 0.8) { e.state = "charge"; e.st = 0; sfx(api, "warcry"); } }
    else if (st === "charge") {
      const moved = tryMove(e, Math.cos(e.aim) * 300 * dt, Math.sin(e.aim) * 300 * dt); e.gait += dt * 20; hitAny(e, e.x + Math.cos(e.aim) * 12, e.y - 8, 16, 2, e.hitSet, "gore");
      if (u > 0.4 && Math.random() < 0.5) Combat.addPart({ x: e.x, y: e.y, vx: rnd(-30, 30), vy: -20, g: 100, life: 0.4, col: "#5a4a3a", size: 1, kind: "spark" });
      if (!moved || u > 0.8) { e.state = "skid"; e.st = 0; if (!moved) { e.stun = 0.8; Combat.shake = Math.min(1, Combat.shake + 0.3); sfx(api, "stone"); } }
    } else if (st === "skid") { if (u > 0.7) { e.state = "trot"; e.st = 0; e.cd = rnd(1.2, 2); } }
    else if (st === "root") { if (u > 0.6 && !e.rooted) { e.rooted = 1; for (let k = -2; k <= 2; k++) { const a = toP + k * 0.3; L.shots.push({ kind: "clod", x: e.x + Math.cos(a) * 10, y: e.y - 4, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, t: 0, life: 1.2, r: 5, dmg: 1 }); } sfx(api, "dig"); } if (u > 1) { e.rooted = 0; e.state = "trot"; e.st = 0; e.cd = rnd(1, 1.8); } }
    else if (st === "squealW") { if (u > 0.5) { e.state = "squeal"; e.st = 0; L.fx.push({ kind: "squeal", x: e.x, y: e.y - 20, x2: e.aim, t: 0, dur: 0.6 }); for (const q of E.alive || []) { const a = Math.atan2(q.y - e.y, q.x - e.x); if (Math.hypot(q.x - e.x, q.y - e.y) < 110 && Math.abs(angDiff(a, e.aim)) < 0.7 && q === me()) q.stoneT = Math.max(q.stoneT || 0, 1.2); } sfx(api, "squeal"); } }
    else if (st === "squeal") { if (u > 0.6) { e.state = "trot"; e.st = 0; e.cd = rnd(1, 1.6); } }
    e.face = Math.cos(e.state === "trot" ? toP : e.aim) >= 0 ? 1 : -1;
  };
  E.DRAW.hogman = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), f = e.face || 1, step = Math.sin(e.gait || 0), lean = e.state === "charge" || e.state === "paw" ? 5 : 1;
    shadow(ctx, x, y, 13, 4, 0.4);
    const px = (xx, yy, w, h, c) => { ctx.fillStyle = fl ? "#fff" : c; ctx.fillRect(x + (f > 0 ? xx : -xx - w), y + yy, w, h); };
    px(-6, -12, 4, 12 + Math.round(step), "#3a2a20"); px(2, -12, 4, 12 - Math.round(step), "#4a3428"); px(-7, -2 + Math.round(step), 5, 2, "#1a1210"); px(2, -2 - Math.round(step), 5, 2, "#1a1210");
    px(-8, -16, 16, 5, "#5a4a30");                                                                                  // malo
    for (let yy = 0; yy < 18; yy++) { const w = 9 - Math.abs(yy - 8) * 0.2; px(-Math.round(w) + Math.round(lean * (1 - yy / 18)), -34 + yy, Math.round(w * 2), 1, yy < 3 ? "#7a5a44" : "#5a3a2a"); }
    for (let k = 0; k < 9; k++) px(-6 + k * 1.5 + lean, -36 - (k % 2), 1, 3, "#2a1a14");                              // bristles down the back
    // the boar's head, low and forward: snout, tusks, small red eye, an ear
    const hx = 8 + lean, hy = -34 + lean * 0.6;
    px(hx - 4, hy, 10, 8, "#6a4a38"); px(hx + 5, hy + 3, 4, 4, "#8a6a58"); px(hx + 8, hy + 4, 1, 2, "#2a1a14");
    px(hx + 6, hy + 6, 1, 3, "#f0e8d8"); px(hx + 7, hy + 5, 1, 1, "#f0e8d8"); px(hx + 3, hy + 2, 2, 1, e.state === "charge" ? "#ff3a2a" : "#c82a1a"); px(hx - 3, hy - 3, 3, 4, "#5a3a2a");
    px(9 - lean, -28, 3, 10, "#5a3a2a");
    if (e.state === "paw" || e.state === "squealW") telegraph(ctx, x, y - 52, t);
  };
  E.SHOT_DRAW.clod = (ctx, s, x, y) => { ctx.fillStyle = "#4a3a2a"; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4); ctx.fillStyle = "#6a8a3a"; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 2, 1); };
  E.FX.squeal = { draw(ctx, r, ox, oy) { const u = r.t / r.dur; for (let k = 0; k < 3; k++) { const R = (u + k * 0.25) * 90; if (R > 110) continue; ctx.strokeStyle = `rgba(255,220,200,${0.5 * (1 - R / 110)})`; ctx.beginPath(); ctx.arc(Math.round(r.x - ox), Math.round(r.y - oy), R, r.x2 - 0.7, r.x2 + 0.7); ctx.stroke(); } } };

  // ================================================================== the green lady of the gulch
  ST.greenlady = { hp: 260, r: 10, mat: "flesh", kb: 30, noStun: true, barY: 50, colors: ["#2a4a2a", "#9ae07a", "#14200e"] };
  E.SETUP.greenlady = (e) => { e.cd = rnd(1.5, 2.5); e.hitSet = {}; e.sink = 0; };
  AI.greenlady = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = true;
    e.untouchable = e.sink > 0.6;
    if (st === "idle" || st === "drift") {
      e.state = "drift"; const a = toP + Math.PI / 2 * Math.sin(t * 0.5 + e.seed); if (d > 60) tryMove(e, Math.cos(a) * 34 * dt, Math.sin(a) * 34 * dt);
      if (e.cd <= 0) { e.st = 0; e.hitSet = {}; const r = Math.random(); if (r < 0.4 && d < 180) { e.state = "reachW"; e.mx = P.x; e.my = P.y; sfx(api, "chant"); } else if (r < 0.7) { e.state = "wailW"; sfx(api, "inhale"); } else { e.state = "sink"; sfx(api, "splash"); } }
    } else if (st === "reachW") {
      // moss reaching up under you: the patch shows, then it grips and drags you to her
      if (u < 0.7) { e.mx += (P.x - e.mx) * Math.min(1, dt * 3); e.my += (P.y - e.my) * Math.min(1, dt * 3); }
      if (u > 1) { e.state = "drag"; e.st = 0; e.grip = Math.hypot(P.x - e.mx, P.y - e.my) < 22 ? P : null; if (e.grip) sfx(api, "grab"); }
    } else if (st === "drag") {
      const q = e.grip; if (q && q === me() && !q.dead && !q.rolling) { const a = Math.atan2(e.y - q.y, e.x - q.x); drag(Math.cos(a) * 110 * dt, Math.sin(a) * 110 * dt); if (Math.hypot(q.x - e.x, q.y - e.y) < 22 && !e.hitSet.l) { e.hitSet.l = 1; q._api.hurt(2, e.x, e.y, "claw"); } }
      if (u > 1.2 || (q && q.rolling)) { e.grip = null; e.state = "drift"; e.st = 0; e.cd = rnd(1.4, 2.2); }
    } else if (st === "wailW") { if (u > 0.7) { e.state = "wail"; e.st = 0; L.fx.push({ kind: "wail", x: e.x, y: e.y - 30, t: 0, dur: 1.1 }); sfx(api, "scream"); } }
    else if (st === "wail") { const R = 140 * Math.min(1, u / 0.9); for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; if (Math.abs(Math.hypot(q.x - e.x, (q.y - e.y) / 0.7) - R) < 12 && q._api.hurt(1, e.x, e.y, "wail")) e.hitSet[k] = 1; } if (u > 1.1) { e.state = "drift"; e.st = 0; e.cd = rnd(1.4, 2.2); } }
    else if (st === "sink") { e.sink = sm(u / 0.6); if (u > 0.9 && !e.moved) { e.moved = 1; for (let k = 0; k < 20; k++) { const a = Math.random() * TAU, r = 60 + Math.random() * 60, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (!Level.solidAt(x, y) && Level.walkable(x, y)) { e.x = x; e.y = y; break; } } } if (u > 1.1) { e.sink = Math.max(0, 1 - (u - 1.1) / 0.5); if (u > 1.6) { e.moved = 0; e.sink = 0; e.state = "drift"; e.st = 0; e.cd = rnd(0.6, 1.2); } } }
    e.face = Math.cos(toP) >= 0 ? 1 : -1;
  };
  E.DRAW.greenlady = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), f = e.face || 1, sk = e.sink || 0, h = Math.round(50 * (1 - sk));
    if (e.state === "reachW" || e.state === "drag") { const X = Math.round(e.mx - ox), Y = Math.round(e.my - oy), u = Math.min(1, e.st / 1); for (let k = 0; k < 18; k++) { const a = k / 18 * TAU, r = 18 * (e.state === "drag" ? 0.6 : 1.2 - u * 0.4); ctx.fillStyle = k % 2 ? "#4a7a3a" : "#2a4a22"; ctx.fillRect(Math.round(X + Math.cos(a) * r), Math.round(Y + Math.sin(a) * r * 0.5), 2, 2); } if (e.state === "drag") for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + t; line(ctx, X + Math.cos(a) * 10, Y + Math.sin(a) * 5, X + Math.cos(a) * 4, Y - 12 - k, 1, "#5a8a3a"); } }
    shadow(ctx, x, y, 10, 3, 0.35);
    if (h <= 2) { for (let k = 0; k < 6; k++) { ctx.fillStyle = "#3a6a2a"; ctx.fillRect(x - 8 + k * 3, y - 2 - (k % 2), 2, 2); } return; }
    // a tall wrapped shape, moss hanging off her in strands that sway; the hair long limu; the face pale green
    for (let yy = 0; yy < h; yy++) { const w = (yy < h - 12 ? 6 + (h - 12 - yy) * 0.06 : 4) * (1 + 0.05 * Math.sin(yy + t * 3)); for (let xx = -w; xx <= w; xx++) { const n = K.noise(xx / 2 + 7, yy / 3 + t * 0.3); ctx.fillStyle = fl ? "#fff" : n > 0.62 ? "#6a9a4a" : n > 0.42 ? "#2e5a2a" : "#1a2e16"; ctx.fillRect(Math.round(x + xx), y - yy, 1, 1); } }
    for (let k = 0; k < 8; k++) { const sx = x - 6 + k * 1.7, len = 10 + (k * 7) % 9; for (let s = 0; s < len; s++) { ctx.fillStyle = "#1e3a1a"; ctx.fillRect(Math.round(sx + Math.sin(t * 2 + k + s * 0.3) * (s / 8)), y - h + 8 + s, 1, 1); } }
    ctx.fillStyle = fl ? "#fff" : "#a8c8a0"; ctx.fillRect(x - 2 + f, y - h + 4, 4, 5); ctx.fillStyle = "#0a140a"; ctx.fillRect(x - 1 + f, y - h + 5, 1, 2); ctx.fillRect(x + 1 + f, y - h + 5, 1, 2); ctx.fillRect(x + f - 1, y - h + 8, 3, 1);
    if (g) L0.glow(g, x, y - h / 2, 30, "140,220,120", 0.18);
    if (e.state === "wailW" || e.state === "reachW") telegraph(ctx, x, y - h - 10, t);
  };
  E.FX.wail = { draw(ctx, r, ox, oy) { const u = r.t / r.dur, R = 140 * Math.min(1, u / 0.9); ctx.strokeStyle = `rgba(170,230,150,${0.6 * (1 - u)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(Math.round(r.x - ox), Math.round(r.y - oy + 30), R, R * 0.7, 0, 0, TAU); ctx.stroke(); ctx.lineWidth = 1; } };
  E.NET.greenlady = { ser: (q, o) => { o.sk = r2(q.sink); if (q.mx) { o.mx = r1(q.mx); o.my = r1(q.my); } }, app: (e, o) => { e.sink = o.sk; if (o.mx) { e.mx = o.mx; e.my = o.my; } } };

  // ================================================================== THE MIRROR (the labyrinth's last fight)
  ST.mirrorgolem = { hp: 1500, r: 16, mat: "stone", kb: 0, noStun: true, boss: true, big: 22, name: "THE MIRROR", colors: ["#1a1626", "#ff8a3a", "#6ef0e4"] };
  E.SETUP.mirrorgolem = (e, L) => {
    e.cd = 1.5; e.hitSet = {}; e.gait = 0; e.broken = 0; e.lastAtk = 0; e.glowSight = 110;
    const a = L && L.arenas.find((q) => q.mirror); e.cx = a ? (a.rect[0] + a.rect[2] + 1) / 2 * 32 : e.x; e.cy = a ? (a.rect[1] + a.rect[3] + 1) / 2 * 32 : e.y;
    // your strongest weapon, in stone
    const ws = Combat.weapons || []; let best = null, bp = -1;
    for (const w of ws) if (Combat.unlocked && Combat.unlocked.has(w.id)) { const p = (Combat.POW && Combat.POW[w.id]) || 1; if (p > bp) { bp = p; best = w; } }
    e.wpn = best ? best.id : "spear"; e.wcol = best ? best.col : "#c8c0b0";
  };
  AI.mirrorgolem = function (e, dt, t, P0, L, api, d0) {
    // its own hero, in co-op (one golem to each)
    // in co-op, each hero gets a mirror of their own (the first one brings its siblings)
    if (!e.sibs && !Level.netGuest) { e.sibs = 1; e.mirrorOf = 0; const heroes = E.alive || []; const a = L.arenas.find((q) => q.mirror); for (const q of heroes) { const slot = q.isRemote ? q.slot : 0; if (slot === 0) continue; const s2 = E.spawn("mirrorgolem", e.x + 40, e.y, 0, L); if (!s2) continue; s2.sibs = 1; s2.mirrorOf = slot; s2.alerted = true; s2.enter = "rise"; s2.introT = 0.8; L.enemies.push(s2); if (a && a.live) a.live.push(s2); } }
    const P = (e.mirrorOf !== undefined && (E.alive || []).find((q) => (q.isRemote ? q.slot : 0) === e.mirrorOf)) || P0, d = Math.hypot(P.x - e.x, P.y - e.y);
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false;
    if (!e.broken && e.hp < e.max * 0.5) { e.broken = 1; e.state = "shatter"; e.st = 0; L.banner = { title: "THE MIRROR BREAKS", sub: "Now it only wants you", t0: t }; sfx(api, "glassBreak"); Combat.shake = 1; for (let k = 0; k < 40; k++) Combat.addPart({ x: e.x, y: e.y - 24, vx: rnd(-160, 160), vy: rnd(-160, 40), g: 300, life: 0.9, col: k % 2 ? "#6ef0e4" : "#2a2238", size: 1, kind: "spark" }); return; }
    if (st === "shatter") { if (u > 1.2) { e.state = "hunt"; e.st = 0; e.cd = 0.6; } return; }
    if (!e.broken) {
      // the reflection: it stands where you would be across the chamber's centre, and turns as you turn
      const tx = 2 * e.cx - P.x, ty = 2 * e.cy - P.y, dx = tx - e.x, dy = ty - e.y, dd = Math.hypot(dx, dy);
      if (dd > 2) { e.moving = tryMove(e, dx / dd * Math.min(dd * 6, 160) * dt, dy / dd * Math.min(dd * 6, 160) * dt); if (e.moving) e.gait += dt * 8; }
      // when you swing, it swings your weapon back (if you're in its reach)
      if (Combat.busy && Combat.moveT < 0.05 && t - e.lastAtk > 0.5 && P === me()) { e.lastAtk = t; e.state = "mirror"; e.st = 0; e.aim = toP; e.hitSet = {}; }
      if (e.cd <= 0 && d < 160 && st !== "mirror") { e.state = "mirror"; e.st = 0; e.aim = toP; e.hitSet = {}; e.cd = rnd(2, 3); }
    } else if (st === "idle" || st === "hunt") {
      e.state = "hunt"; if (d > 34) { e.moving = tryMove(e, Math.cos(toP) * 110 * dt, Math.sin(toP) * 110 * dt); if (e.moving) e.gait += dt * 10; }
      if (e.cd <= 0 && d < 70) { e.state = "mirror"; e.st = 0; e.aim = toP; e.hitSet = {}; e.combo = (e.combo || 0) + 1; }
    }
    if (e.state === "mirror") {
      // the swing: a stone copy of your weapon's arc, in the weapon's own colour
      if (e.st === 0 || (u > 0.18 && !e.swung)) { if (u > 0.18) { e.swung = 1; L.fx.push({ kind: "mirrorarc", x: e.x, y: e.y - 18, x2: e.aim, t: 0, dur: 0.3, col: e.wcol }); hitAny(e, e.x + Math.cos(e.aim) * 26, e.y + Math.sin(e.aim) * 18 - 10, 30, 2, e.hitSet, "weapon"); sfx(api, "swing"); } }
      if (u > 0.55) { e.swung = 0; if (e.broken && e.combo < 3 && d < 70) { e.st = 0; e.aim = toP; e.hitSet = {}; e.combo++; } else { e.combo = 0; e.state = e.broken ? "hunt" : "idle"; e.st = 0; e.cd = e.broken ? rnd(0.6, 1) : e.cd; } }
    }
    e.face = Math.cos(e.state === "mirror" ? e.aim : toP) >= 0 ? 1 : -1;
  };
  // a golem of black glass and basalt, broad, its head a smooth faceless dome; in its chest, your own shape
  // burning (the hero's sprite drawn in fire-light); in its hand, your weapon carved of the same glass
  const OBS = ["#07060c", "#110e1c", "#1c172c", "#2a2240", "#3c3258", "#5a4e7a"];
  E.DRAW.mirrorgolem = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), f = e.face || 1, step = Math.round(Math.sin(e.gait || 0) * 2);
    shadow(ctx, x, y, 22, 6, 0.45);
    const facet = (px, py) => (H2(Math.floor((px + py * 0.6) / 5), Math.floor((py - px * 0.4) / 6), 9) - 0.5) * 0.5;   // broken planes of glass
    const P2 = (pts, pal) => polyPut(ctx, pts, pal || OBS, x, y, f, fl, facet);
    // legs like split columns, a massive wedge of a torso, shoulders of jagged shards, a smooth faceless head
    P2([[-14, -24], [-4, -24], [-5 + step, 0], [-15 + step, 0]]); P2([[4, -24], [14, -24], [15 - step, 0], [5 - step, 0]]);
    P2([[-20, -58], [20, -60], [16, -36], [11, -22], [-11, -22], [-17, -38]]);
    P2([[-26, -60], [-16, -66], [-12, -56], [-22, -50]]); P2([[16, -66], [27, -61], [22, -50], [12, -56]]);
    P2([[-8, -76], [7, -77], [10, -66], [7, -59], [-7, -59], [-10, -67]]);
    ctx.fillStyle = e.broken ? "#8af8ee" : "#ff9a4a"; ctx.fillRect(x - 5, y - 69, 10, 1);                             // a seam of light where a face would be
    // the chest: a window of glass and your shape burning in it
    const hf = window.__G && __G.heroFrame ? __G.heroFrame("front", 0) : null;
    ctx.fillStyle = "#050408"; ctx.fillRect(x - 8, y - 52, 16, 20);
    if (hf && !fl) { ctx.save(); ctx.globalAlpha = 0.9; ctx.filter = e.broken ? "brightness(2.2) hue-rotate(160deg)" : "brightness(1.7) sepia(1) saturate(5) hue-rotate(-25deg)"; ctx.drawImage(hf, x - 7, y - 51, 14, 18); ctx.restore(); }
    if (g) L0.glow(g, x, y - 42, 36, e.broken ? "110,240,230" : "255,150,60", 0.6);
    // glints on the glass
    for (let k = 0; k < 5; k++) { const gx = -16 + (H2(k, 1, 7) * 32 | 0), gy = -60 + (H2(k, 2, 7) * 34 | 0); if (Math.abs(gx) < 9 && gy > -53 && gy < -31) continue; ctx.fillStyle = "#9a90c8"; ctx.fillRect(x + f * gx, y + gy, 2, 1); }
    // the arm and your weapon in black glass, edged in its own colour
    const aa = e.state === "mirror" ? e.aim + (e.st < 0.18 ? -1.2 : 0.8) : Math.PI / 2 + 0.3;
    const sx = x + f * 20, sy = y - 54, mx = sx + Math.cos(aa) * 13, my = sy + Math.sin(aa) * 11, ex2 = sx + Math.cos(aa) * 40, ey2 = sy + Math.sin(aa) * 30;
    line(ctx, sx, sy, mx, my, 6, fl ? "#fff" : OBS[2]); line(ctx, mx, my, ex2, ey2, 3, fl ? "#fff" : OBS[3]); line(ctx, mx, my, ex2, ey2, 1, fl ? "#fff" : e.wcol);
    polyPut(ctx, [[-27, -56], [-21, -56], [-20, -32], [-26, -34]], OBS, x, y, f, fl, facet);
    if (e.state === "shatter") { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; line(ctx, x, y - 42, x + Math.cos(a) * 24, y - 42 + Math.sin(a) * 24, 1, "#8af8ee"); } }
  };
  E.FX.mirrorarc = { draw(ctx, r, ox, oy) { const c = r.col || "#c8c0b0"; VX.smear(ctx, r.x - ox, r.y - oy, 14, 36, r.x2 - 1.2, r.x2 + 1.2, ["#0e0c16", "#2a2438", c, "#e8e0ff", "#ffffff"], 1 - r.t / r.dur); } };
  E.NET.mirrorgolem = { ser: (q, o) => { o.bk = q.broken; o.wc = q.wcol; o.am = r2(q.aim); }, app: (e, o) => { e.broken = o.bk; e.wcol = o.wc; e.aim = o.am; } };
  // in co-op each hero gets their own mirror: when one rises, it brings its siblings
  E.ON_SPAWN = E.ON_SPAWN || {};

  for (const [k, el] of [["wallspider", "earth"], ["minispider", "earth"], ["voidstalker", "celestial"], ["aikanaka", "blood"], ["mimic", "blood"], ["hogman", "earth"], ["greenlady", "life"], ["mirrorgolem", "plasma"]]) Gear.ELEMENT_OF[k] = el;
  Object.assign(Gear.BEASTS, {
    wallspider: ["Wall spider", "earth", "It waits up on its thread in the dark and comes down when you pass. A bite, a web that holds your feet; kill it and its brood pours out of it."],
    voidstalker: ["The Void-Wake Stalker", "celestial", "A tall shape of folded dark. It leaves a wake like a boat's, and inside the wake your feet are dragged sideways. It folds into its own wake and steps out behind you."],
    aikanaka: ["Aikanaka", "blood", "The man-eaters of the old stories. An overhead blow that cracks the stone; a lunge to seize you and bite. Roll free."],
    mimic: ["Mimic", "blood", "It wears the face of one of your people and asks for help. Up close, the face splits."],
    hogman: ["The hog man", "earth", "A man with a boar's head. He paws the ground before he charges (and stuns himself on the walls); his squeal makes you reel."],
    greenlady: ["The green lady", "life", "She walks in the gulch, wrapped in wet moss. The moss under you grips and drags you to her; she sinks and rises elsewhere; her wail rolls out in a ring."],
    mirrorgolem: ["The Mirror", "plasma", "A golem of black glass with your shape burning in it. It stands as your reflection across the chamber and swings your own strongest weapon back at you. At half, the mirror breaks and it hunts you."],
  });
  E.tickWeb = (dt) => { const P = me(); if (P && P.webT > 0) P.webT -= dt; };
})();
