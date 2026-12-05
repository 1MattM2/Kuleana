// THE GARGOYLE of the lava tubes (Section 5), remade a second time through docs/CREATURE_PROCESS.md (the user found
// the first one weak and easy: it read as a grey horse in a cape).
// TRUTH. The grotesque of the cathedrals, carved here from the mountain's own basalt and woken by its fire. Built on
//   real animals so it moves like one:
//   - a silverback gorilla's frame and gait: it knuckle-walks, the long thick arms planted and the short hind legs
//     tucked under, the back sloping down from a massive hump of shoulder to small hips; diagonal pairs move together
//     (near hand with far foot); the head carried low and forward of the shoulders;
//   - a fruit bat's wings: skin between the long bones of three fingers, a hooked claw at the thumb. On the ground a
//     bat folds them up along its forearms, and the wrists stand up above the shoulders: the two peaks behind the
//     head that make a gargoyle's silhouette;
//   - a big cat's crouch before a pounce (haunches drop and tremble), a raptor's stoop from height;
//   - a lizard's tail, heavy at the root, lashing when it's roused (simulated: it trails and swings on its own).
//   Its stone is the mountain's: dark basalt cut in planes, and through its fissures the magma inside glows and
//   pulses like breathing. It breathes the fire, too: the chest fissure goes white before it does.
// LIGHT. The tubes' lava from below (a warm rim along every underside), the top-left key on its planes, its
//   fissures emissive.
// CHARACTER. A guard dog made of rock: crouched, patient, watching; then on you all at once, again and again.
// FIGHT (each attack: what it tests / telegraph / action / opening).
//   POUNCE (timing): haunches drop and tremble, a mark under you tracks you then sets / it leaps jaws first, the
//     ground cracks / a bite. Hurt: three pounces chained. Opening: after the last bite it pants.
//   WING SCYTHE (position): rears, wings flung wide, the reach shown round it / one stone-winged spin (two when
//     hurt) / it stands winded.
//   MAGMA BREATH (reading the field): head thrown back, the chest fissure brightening white, a cone glows on the
//     ground / it sweeps a stream of molten rock across the cone, leaving pools that burn / head low, steaming.
//   SKY DIVE (patience): beats up out of reach, its shadow circling, a ring narrowing on you / it stoops, wings
//     folded, and smashes into the ground, a ring of rubble flung out / it is stuck a moment, shaking its head.
//   STONE SKIN (don't greed): struck three times quickly it hunkers into stone (blows glance) / then bursts it in a
//     ring of shards. Back off when it greys.
//   LEAP BACK: crowded, it springs away with a beat of its wings.
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, VX = window.VFX, TAU = Math.PI * 2;
  const { rnd, telegraph, angDiff, tryMove, glow } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const hitAny = (...a) => E.lib4.hitAny(...a);
  const r2 = (v) => Math.round((v || 0) * 100) / 100;
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const lerp = (a, b, k) => a + (b - a) * k;
  ST.gargoyle = { hp: 340, r: 14, mat: "stone", kb: 12, noStun: true, barY: 74, colors: ["#4a4856", "#ff7a3a", "#1e1c24"] };
  E.SETUP.gargoyle = (e) => { e.cd = rnd(0.8, 1.6); e.hitSet = {}; e.sleep = 1; e.wing = 0; e.rear = 0; e.crouch = 0; e.jaw = 0; e.gp = Math.random(); e.z = 0; e.stone = 0; e.hits = 0; e.hitW = 0; e.face = 1; e.heat = 0; e.flap = 0; e.fly = 0; e.lash = 0; e.head = 0;
    const oh = e.onHit; e.onHit = function (dmg, ang, crit) { if (oh) oh.call(this, dmg, ang, crit); this.hits++; this.hitW = 1.2; }; };
  const MOUTH = (e) => [e.x + (e.face || 1) * 30, e.y - (e.z || 0) - 30];
  AI.gargoyle = function (e, dt, t, P, L, api, d) {
    const hurt = e.hp < e.max * 0.5, st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt * (hurt ? 1.3 : 1); e.moving = false; e.hitW -= dt; if (e.hitW <= 0) e.hits = 0;
    e.armor = e.sleep > 0.5 || st === "hunker" ? 0.12 : 1; e.untouchable = e.z > 30;
    const ease = (k, v, r) => { e[k] += (v - e[k]) * Math.min(1, dt * r); };
    if (!/rear|scythe/.test(st)) ease("rear", 0, 4);
    if (!/rear|scythe|leap|hop|rise|circle|dive/.test(st)) ease("wing", 0, 5);
    if (!/crouch/.test(st)) ease("crouch", 0, 5);
    if (!/bite|leap|breath|charge/.test(st)) ease("jaw", 0, 6);
    if (st !== "hunker") ease("stone", 0, 2);
    if (!/charge|breath/.test(st)) ease("heat", 0, 2);
    if (!/charge|breath|stuck|spent/.test(st)) ease("head", 0, 4);
    if (!/rise|circle|dive/.test(st)) ease("fly", 0, 4);
    e.lash = Math.max(0, e.lash - dt * 0.5);
    if (e.fly > 0.05 || /leap|hop/.test(st)) e.flap += dt * (st === "rise" ? 3.4 : 2.4);
    if (e.sleep > 0) { if (e.alerted || d < 110) { e.sleep -= dt * 1.2; if (Math.random() < 0.5) Combat.addPart({ x: e.x + rnd(-14, 14), y: e.y - rnd(10, 50), vx: rnd(-8, 8), vy: 20, g: 120, life: 0.6, col: "#8a8288", size: 1, kind: "dust" }); if (e.sleep <= 0) { e.alerted = true; e.state = "prowl"; e.lash = 1; sfx(api, "stoneWake"); Combat.shake = Math.min(1, Combat.shake + 0.15); } } return; }
    if (e.hits >= 3 && !/hunker|shrug|leap|scythe|rise|circle|dive|breath/.test(st)) { e.state = "hunker"; e.st = 0; e.hits = 0; sfx(api, "stoneGrind"); return; }
    const go = (s) => {
      e.state = s; e.st = 0; e.hitSet = {};
      if (s === "rear") sfx(api, "growl");
      if (s === "crouch") { e.tx = P.x; e.ty = P.y; e.chain = hurt ? 2 : 0; L.fx.push({ kind: "garmark", x: P.x, y: P.y, t: 0, dur: 0.85, src: e }); sfx(api, "growl"); }
      if (s === "charge") { e.aim = toP; L.fx.push({ kind: "garcone", x: e.x, y: e.y, t: 0, dur: 1.75, src: e }); sfx(api, "growl"); }
      if (s === "rise") { sfx(api, "wingBeat"); e.lash = 1; }
    };
    const pick = () => {
      const r = Math.random(); e.lash = 1;
      if (d < 64) { if (r < 0.4) return go("rear"); if (r < 0.7) return go("charge"); return go("crouch"); }
      if (d < 170) { if (r < 0.45) return go("crouch"); if (r < 0.8) return go("charge"); return go("rise"); }
      if (r < 0.6) return go("rise"); e.cd = 0.4;
    };
    if (st === "idle" || st === "prowl") {
      e.state = "prowl"; const want = d > 56 ? toP : toP + Math.PI / 2 * (Math.sin(t * 0.7) > 0 ? 1 : -1);
      e.moving = tryMove(e, Math.cos(want) * 88 * dt, Math.sin(want) * 88 * dt); if (e.moving) e.gp += dt * 2.1;
      e.face = Math.cos(toP) >= 0 ? 1 : -1;
      if (d < 26 && e.cd < 0.6 && Math.random() < dt * 2.5) { e.state = "hop"; e.st = 0; e.aim = toP + Math.PI; sfx(api, "wingBeat"); }
      else if (e.cd <= 0) pick();
    } else if (st === "crouch") {
      // the haunches drop and tremble, the head low; the mark follows you a moment, then sets
      e.crouch = sm(u / 0.4); if (u < 0.4) { e.tx += (P.x - e.tx) * Math.min(1, dt * 6); e.ty += (P.y - e.ty) * Math.min(1, dt * 6); } e.face = Math.cos(Math.atan2(e.ty - e.y, e.tx - e.x)) >= 0 ? 1 : -1;
      if (u > (e.chained ? 0.38 : 0.52)) { e.state = "leap"; e.st = 0; e.x0 = e.x; e.y0 = e.y; e.hitSet = {}; e.chained = 0; sfx(api, "wingBeat"); sfx(api, "whoosh"); }
    } else if (st === "leap") {
      const k = Math.min(1, u / 0.4); e.wing = 0.6 * Math.sin(k * Math.PI); e.x = e.x0 + (e.tx - e.x0) * sm(k); e.y = e.y0 + (e.ty - e.y0) * sm(k); e.z = Math.sin(k * Math.PI) * 38; e.jaw = k > 0.55 ? 1 : 0;
      if (Level.solidAt(e.x, e.y)) { e.x = e.x0 + (e.tx - e.x0) * sm(k * 0.9); e.y = e.y0 + (e.ty - e.y0) * sm(k * 0.9); }
      if (k >= 1) { e.z = 0; e.state = "bite"; e.st = 0; Combat.shake = Math.min(1, Combat.shake + 0.35); sfx(api, "stone"); sfx(api, "bite"); VX.billow(e.x, e.y, 7, "dust", { sp: 36, rise: 6, size: 2.2, grow: 3 }); L.fx.push({ kind: "quake", x: e.x, y: e.y, t: 0, dur: 0.35, R: 36, dmg: 1 }); hitAny(e, e.x + e.face * 14, e.y, 22, 2, e.hitSet, "bite"); }
    } else if (st === "bite") {
      e.jaw = Math.max(0, 1 - u / 0.25);
      if (u > (e.chain ? 0.3 : 0.75)) { if (e.chain) { e.chain--; e.state = "crouch"; e.st = 0; e.chained = 1; e.tx = P.x; e.ty = P.y; L.fx.push({ kind: "garmark", x: P.x, y: P.y, t: 0, dur: 0.7, src: e }); } else { e.state = "prowl"; e.st = 0; e.cd = rnd(0.7, 1.3); } }
    } else if (st === "rear") {
      // up on its hind legs, the wings flung wide: the reach of the swing shown round it
      e.rear = sm(u / 0.5); e.wing = sm(u / 0.5);
      if (u > 0.6) { e.state = "scythe"; e.st = 0; e.hitSet = {}; e.spins = hurt ? 2 : 1; e.sw0 = toP - Math.PI * 0.9 * e.face; sfx(api, "spearSweep"); }
    } else if (st === "scythe") {
      const f = Math.min(1, u / 0.3); e.spin = f;
      for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; const dq = Math.hypot(q.x - e.x, q.y - e.y); if (dq < 58 && dq > 8 && f > 0.05 && q._api.hurt(2, e.x, e.y, "wing")) e.hitSet[k] = 1; }
      if (u > 0.05 && !e.smear) { e.smear = 1; L.fx.push({ kind: "garscythe", x: e.x, y: e.y - 18, t: 0, dur: 0.45, a0: e.sw0, f: e.face }); for (let k = 0; k < 10; k++) { const a = Math.random() * TAU; Combat.addPart({ x: e.x + Math.cos(a) * 40, y: e.y - 14 + Math.sin(a) * 24, vx: Math.cos(a) * 90, vy: Math.sin(a) * 60 - 30, g: 200, life: 0.5, col: k % 2 ? "#ffb040" : "#ff6a1a", size: 1, kind: "spark", glow: true }); } }
      if (u > 0.36 && e.spins > 1) { e.spins--; e.st = 0; e.smear = 0; e.hitSet = {}; e.sw0 = toP - Math.PI * 0.9 * e.face; sfx(api, "spearSweep"); }
      else if (u > 0.36) { e.smear = 0; e.spin = 0; e.state = "winded"; e.st = 0; }
    } else if (st === "winded") { e.rear = Math.max(0, 1 - u / 0.3); e.wing = e.rear; if (u > 0.9) { e.state = "prowl"; e.st = 0; e.cd = rnd(0.6, 1.1); } }
    else if (st === "charge") {
      // the head thrown back, the chest fissure brightening to white: the cone it will sweep glows on the ground
      e.heat = sm(u / 0.75); e.head = -sm(u / 0.5); e.jaw = sm(u / 0.75) * 0.5; e.aim += Math.max(-dt * 1.2, Math.min(dt * 1.2, angDiff(toP, e.aim))); e.face = Math.cos(e.aim) >= 0 ? 1 : -1;
      if (Math.random() < 0.4) Combat.addPart({ x: e.x + e.face * 14 + rnd(-4, 4), y: e.y - 30, vx: rnd(-6, 6), vy: -24, g: -10, life: 0.6, col: Math.random() < 0.5 ? "#ffb040" : "#ff6a1a", size: 1, kind: "spark", glow: true });
      if (u > 0.8) { e.state = "breath"; e.st = 0; e.hitSet = {}; e.poolT = 0; sfx(api, "fire"); sfx(api, "broodRoar"); Combat.shake = Math.min(1, Combat.shake + 0.2); }
    } else if (st === "breath") {
      // a stream of molten rock swept across the cone: it burns where it lands
      const dur = hurt ? 0.95 : 0.75, sweep = hurt ? 1.3 : 1.0, k = Math.min(1, u / dur); e.heat = 1 - k * 0.6; e.head = 0.6; e.jaw = 1;
      e.bAng = e.aim - sweep / 2 + sweep * k; e.bLen = 92;
      const [mx, my] = MOUTH(e), ex = e.x + Math.cos(e.bAng) * e.bLen, ey = e.y + Math.sin(e.bAng) * e.bLen * 0.8;
      for (const q of E.alive || []) { const kk = keyOf(q); if (e.hitSet[kk]) continue; for (let s = 0.15; s <= 1; s += 0.12) { const px = lerp(e.x + e.face * 20, ex, s), py = lerp(e.y, ey, s); if (Math.hypot(q.x - px, q.y - py) < 12) { if (q._api.hurt(2, mx, my, "flames")) { e.hitSet[kk] = 1; if (E.burn) E.burn(q, 2); } break; } } }
      e.poolT -= dt; if (e.poolT <= 0) { e.poolT = 0.11; const s = rnd(0.55, 1); L.fx.push({ kind: "lavapour", x: lerp(e.x + e.face * 20, ex, s), y: lerp(e.y, ey, s), t: 0.3, dur: 2.4, R: 11, z: 0.01, dmg: 1 }); }
      for (let j = 0; j < 3; j++) Combat.addPart({ x: ex + rnd(-6, 6), y: ey + rnd(-4, 4), vx: rnd(-50, 50), vy: rnd(-90, -30), g: 300, life: 0.5, col: j ? "#ffb040" : "#fff2b0", size: 1, kind: "spark", glow: true });
      if (Math.random() < 0.4) VX.billow(ex, ey, 1, "smoke", { sp: 14, rise: 18, size: 2.5, grow: 5 });
      if (u > dur) { e.state = "spent"; e.st = 0; e.bAng = null; }
    } else if (st === "spent") { e.head = 0.5 - u * 0.5; if (Math.random() < 0.3) VX.billow(e.x + e.face * 26, e.y - 26, 1, "steam", { sp: 8, rise: 16, size: 2, grow: 4 }); if (u > 1) { e.state = "prowl"; e.st = 0; e.cd = rnd(0.6, 1.2); } }
    else if (st === "rise") {
      // great beats, up out of reach, drifting over you
      e.wing = 1; e.fly = 1; e.z += (66 - e.z) * Math.min(1, dt * 2.6); const a = Math.atan2(P.y - e.y, P.x - e.x), dd = Math.hypot(P.x - e.x, P.y - e.y);
      if (dd > 10) { e.x += Math.cos(a) * Math.min(dd, 140 * dt); e.y += Math.sin(a) * Math.min(dd, 140 * dt); } e.face = Math.cos(a) >= 0 ? 1 : -1;
      if (Math.random() < 0.5 && u < 0.4) VX.billow(e.x, e.y, 1, "dust", { sp: 30, rise: 4, size: 2, grow: 3 });
      if (u > 0.75) { e.state = "circle"; e.st = 0; e.tx = P.x; e.ty = P.y; L.fx.push({ kind: "gardive", x: P.x, y: P.y, t: 0, dur: 1.2, src: e }); sfx(api, "screech"); }
    } else if (st === "circle") {
      // its shadow circling, the ring narrowing on you, then set
      e.wing = 1; e.fly = 1; e.z = 66 + Math.sin(u * 6) * 3; const lock = u > (hurt ? 0.5 : 0.65);
      if (!lock) { e.tx += (P.x - e.tx) * Math.min(1, dt * 5); e.ty += (P.y - e.ty) * Math.min(1, dt * 5); }
      const a = u * 5; e.x += ((e.tx + Math.cos(a) * 30) - e.x) * Math.min(1, dt * 4); e.y += ((e.ty + Math.sin(a) * 16 - 20) - e.y) * Math.min(1, dt * 4); e.face = Math.cos(a + Math.PI / 2) >= 0 ? 1 : -1;
      if (u > (hurt ? 0.75 : 0.95)) { e.state = "dive"; e.st = 0; e.x0 = e.x; e.y0 = e.y; e.z0 = e.z; e.hitSet = {}; sfx(api, "whoosh"); sfx(api, "screech"); }
    } else if (st === "dive") {
      const k = Math.min(1, u / 0.26); e.wing = 0.25; e.fly = 1; e.x = lerp(e.x0, e.tx, k * k); e.y = lerp(e.y0, e.ty, k * k); e.z = e.z0 * (1 - k * k); e.face = e.tx >= e.x0 ? 1 : -1;
      if (k >= 1) {
        e.z = 0; e.fly = 0; e.state = "stuck"; e.st = 0; Combat.shake = Math.min(1, Combat.shake + 0.7); sfx(api, "boom"); sfx(api, "stone");
        L.fx.push({ kind: "quake", x: e.x, y: e.y, t: 0, dur: 0.5, R: 56, dmg: 1 }); L.fx.push({ kind: "garcrater", x: e.x, y: e.y, t: 0, dur: 2.4, R: 26 });
        hitAny(e, e.x, e.y, 28, 2, e.hitSet, "dive");
        const n = hurt ? 10 : 7; for (let j = 0; j < n; j++) { const a = j / n * TAU + rnd(-0.2, 0.2); L.shots.push({ kind: "garshard", x: e.x + Math.cos(a) * 10, y: e.y - 6, vx: Math.cos(a) * 160, vy: Math.sin(a) * 120, t: 0, life: 0.55, dmg: 1, r: 4, rot: Math.random() * 6 }); }
        VX.billow(e.x, e.y, 12, "dust", { sp: 56, rise: 10, r: 12, size: 3, grow: 5 });
      }
    } else if (st === "stuck") { e.head = Math.sin(u * 16) * 0.4 * (1 - u); e.crouch = 0.5 * (1 - u); if (u > (hurt ? 0.7 : 1)) { e.state = "prowl"; e.st = 0; e.cd = rnd(0.5, 1); if (hurt) { go("crouch"); e.chain = 0; } } }
    else if (st === "hunker") {
      // hardening: the fissures go dark, the colour drains to grey stone; then it bursts it
      e.stone = sm(u / 0.35);
      if (u > 1.05) {
        e.state = "shrug"; e.st = 0; sfx(api, "stone"); Combat.shake = Math.min(1, Combat.shake + 0.45); L.fx.push({ kind: "quake", x: e.x, y: e.y, t: 0, dur: 0.45, R: 50, dmg: 1 });
        const n = hurt ? 16 : 12; for (let k = 0; k < n; k++) { const a = k / n * TAU + Math.random() * 0.25; L.shots.push({ kind: "garshard", x: e.x + Math.cos(a) * 10, y: e.y - 16, vx: Math.cos(a) * 200, vy: Math.sin(a) * 160, t: 0, life: 0.7, dmg: 1, r: 4, rot: Math.random() * 6 }); }
        for (let k = 0; k < 22; k++) Combat.addPart({ x: e.x + rnd(-12, 12), y: e.y - rnd(4, 40), vx: rnd(-130, 130), vy: rnd(-150, -30), g: 300, life: 0.7, col: k % 3 ? "#4a4650" : "#ff8a3a", size: 1 + (k % 2), kind: "debris" });
      }
    } else if (st === "shrug") { e.stone = Math.max(0, 1 - u / 0.3); e.lash = 1; if (u > 0.45) { e.state = "prowl"; e.st = 0; e.cd = rnd(0.3, 0.8); } }
    else if (st === "hop") { const k = Math.min(1, u / 0.35); e.wing = 0.5 * Math.sin(k * Math.PI); tryMove(e, Math.cos(e.aim) * 220 * (1 - k) * dt, Math.sin(e.aim) * 220 * (1 - k) * dt); e.z = Math.sin(k * Math.PI) * 16; if (k >= 1) { e.z = 0; e.state = "prowl"; e.st = 0; e.cd = Math.min(e.cd, 0.3); } }
  };
  E.SHOT_DRAW.garshard = (ctx, s, x, y) => { s.rot = (s.rot || 0) + 0.3; const ca = Math.cos(s.rot), sa = Math.sin(s.rot); ctx.fillStyle = "#1e1c24"; for (let k = -3; k <= 3; k++) ctx.fillRect(Math.round(x + ca * k), Math.round(y + sa * k * 0.6), 2, 2); ctx.fillStyle = "#8a8692"; ctx.fillRect(Math.round(x + ca * -2), Math.round(y + sa * -2 * 0.6), 1, 1); ctx.fillStyle = "#ff8a3a"; ctx.fillRect(Math.round(x + ca), Math.round(y + sa * 0.6), 1, 1); };
  // ---- the pounce's mark: a dark patch tightening on you, its rim of cracks lighting as it sets
  E.FX.garmark = { draw(ctx, r, ox, oy, t) {
    const e = r.src; if (e && e.state === "crouch") { r.x = e.tx; r.y = e.ty; } const u = Math.min(1, r.t / r.dur), X = r.x - ox, Y = r.y - oy, set = e && e.state === "crouch" && e.st > 0.38, R = 17 * (1.3 - u * 0.3);
    ctx.globalAlpha = 0.18 + u * 0.3; ctx.fillStyle = "#120808"; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), R, R * 0.42, 0, 0, TAU); ctx.fill();
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + K.hash2(k, 1, 7), l = R * (0.55 + 0.45 * K.hash2(k, 2, 7)); ctx.globalAlpha = set ? 0.9 : 0.35 + u * 0.3; ctx.fillStyle = set ? (k % 2 ? "#ffb040" : "#ff6a1a") : "#6a3a2a"; for (let s = 0.4; s < 1; s += 0.1) ctx.fillRect(Math.round(X + Math.cos(a + s * 0.3) * l * s), Math.round(Y + Math.sin(a + s * 0.3) * l * s * 0.42), 1, 1); }
    ctx.globalAlpha = 1;
  }, glow(g, r, ox, oy) { const e = r.src; if (e && e.state === "crouch" && e.st > 0.38) L0.glow(g, r.x - ox, r.y - oy, 22, "255,120,40", 0.35); } };
  // ---- the scythe: a stone-grey smear round the whole circle, sparks flung off its edge, a shock in the dust
  E.FX.garscythe = { draw(ctx, r, ox, oy) { const u = r.t / r.dur, X = r.x - ox, Y = r.y - oy, lead = r.a0 + TAU * r.f * Math.min(1, u * 2.4); VX.smear(ctx, X, Y, 28, 56, lead - r.f * 2.8, lead, ["#1a181e", "#3a3640", "#5a5662", "#8a8692", "#ffb070", "#fff0d0"], 0.62); if (u < 0.6) VX.shock(ctx, X, Y + 14, 56, u / 0.6, ["#2a2018", "#5a4a40", "#9a8a80", "#e8e0d8"], 5); } };
  // ---- the breath's cone on the ground: dull, then glowing, its edges brightest
  E.FX.garcone = { draw(ctx, r, ox, oy, t) {
    const e = r.src; if (!e || !/charge|breath/.test(e.state)) { r.t = r.dur; return; } const a0 = e.aim, sw = (e.hp < e.max * 0.5 ? 1.3 : 1.0) / 2, u = e.state === "charge" ? Math.min(1, e.st / 0.8) : 1, X = e.x - ox, Y = e.y - oy;
    for (let s = 20; s < 96; s += 3) for (let k = -6; k <= 6; k++) { const a = a0 + sw * k / 6, px = X + Math.cos(a) * s, py = Y + Math.sin(a) * s * 0.8, fl = Math.sin(t * 9 + s * 0.3 + k) * 0.5 + 0.5, rim = Math.abs(k) === 6; ctx.globalAlpha = Math.min(1, (0.1 + u * 0.25) * (1 - s / 120) * (rim ? 2.4 : 1)); ctx.fillStyle = rim ? (u > 0.7 ? "#ffb040" : "#a0482a") : fl > 0.7 ? "#ff8a3a" : "#5a1e10"; ctx.fillRect(Math.round(px), Math.round(py), rim ? 2 : 1, 1); }
    ctx.globalAlpha = 1;
  }, glow(g, r, ox, oy) { const e = r.src; if (e && e.state === "charge") L0.glow(g, e.x - ox + Math.cos(e.aim) * 50, e.y - oy + Math.sin(e.aim) * 40, 50, "255,110,40", 0.25 * Math.min(1, e.st / 0.8)); } };
  // ---- the dive's ring: a shadow growing and a ring narrowing on you; it locks (bright) before the stoop
  E.FX.gardive = { draw(ctx, r, ox, oy, t) {
    const e = r.src; if (e && e.state === "circle") { r.x = e.tx; r.y = e.ty; } if (e && !/circle|dive/.test(e.state)) { r.t = r.dur; return; }
    const u = Math.min(1, r.t / r.dur), R = 40 * (1 - u * 0.5), X = r.x - ox, Y = r.y - oy, lock = e && (e.state === "dive" || e.st > (e.hp < e.max * 0.5 ? 0.5 : 0.65));
    ctx.globalAlpha = 0.15 + u * 0.3; ctx.fillStyle = "#0a0608"; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), R * 0.6, R * 0.25, 0, 0, TAU); ctx.fill();
    for (let k = 0; k < 36; k++) { if (k % 3 === 2) continue; const a = k / 36 * TAU + (lock ? 0 : t * 2); ctx.globalAlpha = 0.5 + u * 0.4; ctx.fillStyle = lock ? (k % 2 ? "#ffd080" : "#ff8a3a") : "#8a5a4a"; ctx.fillRect(Math.round(X + Math.cos(a) * R), Math.round(Y + Math.sin(a) * R * 0.45), 2, 1); }
    ctx.globalAlpha = 1;
  } };
  // ---- where it struck from the sky: a crater of cracked ground, the cracks glowing, then cooling
  E.FX.garcrater = { draw(ctx, r, ox, oy) { const u = r.t / r.dur; VX.cracks(ctx, r.x - ox, r.y - oy, r.R * 1.3, Math.min(1, u * 3), ["#0a0808", "#1e1a1c", "#3a3436", "#6a6266"], 9, 8, u < 0.6 ? [255, 120, 40] : null); },
    glow(g, r, ox, oy) { const u = r.t / r.dur; L0.glow(g, r.x - ox, r.y - oy, 36, "255,120,40", 0.4 * (1 - u)); } };

  // ================================================================== drawing
  // 3/4 side view, facing left or right, into one buffer: the far wing, the tail, the far limbs, the body (hip,
  // ribcage, the hump of shoulder, the spines down the back), the near limbs, the head (horns, brow, snout, the jaw on
  // its hinge with the fire inside), the near wing; then the lava's rim light along every underside, and the grey of
  // stone over all of it when it hardens or sleeps.
  const BS = [[12, 11, 16], [24, 22, 30], [38, 36, 46], [56, 54, 66], [78, 76, 88], [104, 102, 114], [136, 134, 144]];
  const MEMB = [[16, 8, 10], [30, 14, 16], [48, 22, 22], [70, 32, 28], [98, 46, 34], [130, 64, 42]];
  const HORN = [[26, 22, 22], [48, 42, 40], [80, 70, 62], [120, 108, 94], [166, 152, 132], [206, 194, 172]];
  const EMB = [[60, 14, 6], [140, 40, 12], [220, 96, 30], [255, 170, 70], [255, 232, 170], [255, 252, 236]];
  const CLAW = [222, 212, 196];
  E.DRAW.gargoyle = (e, ctx, ox, oy, t, g, introY, fl) => {
    const B = RS.buf(e, "_gq", 220, 190); B.clear(); B.fl = fl;
    const f = e.face || 1, sleep = Math.max(0, e.sleep || 0), wake = 1 - sleep, rear = e.rear || 0, crouch = e.crouch || 0, wing = e.wing || 0, z = e.z || 0, stone = Math.max(e.stone || 0, sleep * 0.92), heat = e.heat || 0, flying = e.fly || 0;
    const C = B.C, base = B.H - 26, breathe = Math.sin(t * 2.2) * 0.7 * wake * (1 - flying);
    const P = (lx, ly) => [C + lx * f, base - ly];
    const dt = Math.min(0.05, Math.max(0, t - (e._tt || t))); e._tt = t;
    // ---- the gait: diagonal pairs (near hand with far foot); the body bobbing twice a cycle; legs tucked when flying
    const ph = (e.gp || 0), mv = e.state === "prowl" && e.moving !== false ? 1 : 0, bob = mv * Math.abs(Math.sin(ph * TAU)) * 1.2 - crouch * (0.4 + 0.4 * Math.sin(t * 40) * crouch);
    const tuck = Math.max(flying, Math.min(1, z / 20));
    const sh = [8 - rear * 7, 33 + rear * 17 - crouch * 8 + bob + breathe], hp = [-14, 19 - crouch * 6 + rear * 2 + bob * 0.5], ch = [lerp(2, -3, rear), lerp(30, 40, rear) - crouch * 7 + bob + breathe * 0.6];
    const I = wake * (1 - stone), pulse = 0.55 + 0.25 * Math.sin(t * 3) + heat * 0.6;
    const crack = (pts, k) => { const v = I * (pulse + (k || 0)); for (let i = 0; i + 1 < pts.length; i++) { const a = P(...pts[i]), b = P(...pts[i + 1]); if (v < 0.12) { RS.line(B, a, b, BS[0]); continue; } RS.line(B, [a[0], a[1] + 1], [b[0], b[1] + 1], EMB[1]); RS.line(B, a, b, EMB[Math.min(5, 1 + Math.round(v * 3))]); } };
    // ---- the wings: folded (the wrists standing up behind the head, the fingers laid down the back) or spread
    // (the hand flung up and back, three fingers fanned, the skin scalloped between); beating when it flies
    const FOLD = { el: [-1, 50], wr: [-7, 63], fi: [[-19, 34], [-25, 24], [-17, 17]], at: [-15, 26] };
    const OPEN = { el: [-6, 58], wr: [-14, 78], fi: [[-50, 84], [-60, 60], [-46, 36]], at: [-14, 28] };
    const beat = flying > 0.05 || /leap|hop/.test(e.state) ? Math.sin((e.flap || 0) * TAU) : 0;
    const drawWing = (near) => {
      const off = near ? [0, 0] : [5, 3], d0 = [sh[0] - 8, sh[1] - 33], root = [2 + d0[0] + off[0], 40 + d0[1] + off[1]];
      const rot = (p) => { const th = beat * 0.6 * wing, dx = p[0] - 2, dy = p[1] - 40, c = Math.cos(th), s = Math.sin(th); return [2 + dx * c - dy * s, 40 + dx * s + dy * c]; };
      const pt = (a, b) => { const o = rot(b); return [lerp(a[0], o[0], wing) + d0[0] + off[0], lerp(a[1], o[1], wing) + d0[1] + off[1] + Math.sin(t * 1.3) * 0.6 * (1 - wing)]; };
      const el = pt(FOLD.el, OPEN.el), wr = pt(FOLD.wr, OPEN.wr), fi = FOLD.fi.map((a, k) => pt(a, OPEN.fi[k])), at = pt(FOLD.at, OPEN.at);
      const S = (p) => P(p[0], p[1]), wrS = S(wr);
      const sc = (a, b, k) => [lerp(a[0], b[0], 0.5) + (wr[0] - lerp(a[0], b[0], 0.5)) * k, lerp(a[1], b[1], 0.5) + (wr[1] - lerp(a[1], b[1], 0.5)) * k];
      const skin = [root, el, wr, fi[0], sc(fi[0], fi[1], 0.3), fi[1], sc(fi[1], fi[2], 0.3), fi[2], sc(fi[2], at, 0.22), at].map(S);
      const lit0 = near ? 0.08 : -0.16;
      RS.poly(B, skin, (x, y) => { const dw = Math.hypot(x - wrS[0], y - wrS[1]), an = Math.atan2(y - wrS[1], x - wrS[0]), pleat = Math.sin(an * 8) * (0.1 - wing * 0.05), edge = Math.max(0, dw - 22) * 0.012 * wing; return RS.shade(MEMB, 0.44 + lit0 + pleat - dw * 0.006 + edge, x, y); });
      // the bones: the arm, then each finger to its tip; a glowing seam along the arm when awake
      RS.seg(B, S(root), S(el), 3.4, 2.8, BS, lit0 + 0.12); RS.seg(B, S(el), wrS, 2.8, 2.2, BS, lit0 + 0.12);
      for (const p of fi) RS.seg(B, wrS, S(p), 1.7, 0.5, BS, lit0);
      if (near) crack([[root[0] - 1, root[1] + 1], [el[0] - 0.5, el[1] + 1], [wr[0], wr[1] - 1]], -0.15);
      // the thumb's hooked claw on the wrist, standing up
      const hk = P(wr[0] + 1, wr[1] + 3), hk2 = P(wr[0] + 3, wr[1] + 5); RS.seg(B, wrS, hk, 1.4, 0.9, HORN, 0.2); B.put(hk2[0], hk2[1], CLAW); B.put(lerp(hk[0], hk2[0], 0.5), lerp(hk[1], hk2[1], 0.5), HORN[4]);
    };
    drawWing(false);
    // ---- the tail: a chain simulated in the world (it trails, swings, lashes when roused), heavy at the root, a barb
    const W = (lx, ly) => [e.x + lx * f, e.y - z - ly], Bf = (p) => [C + (p.x - e.x), base + (p.y - (e.y - z))];
    const TN = 11, TS = 4.2, root = W(hp[0] - 7, hp[1] + 2);
    if (!e._tl) e._tl = Array.from({ length: TN }, (_, i) => ({ x: root[0] - f * i * TS, y: root[1] + i, px: root[0] - f * i * TS, py: root[1] + i }));
    const T2 = e._tl, lash = Math.max(e.lash || 0, /crouch|charge|circle/.test(e.state) ? 0.7 : 0.15) * wake;
    T2[0].x = root[0]; T2[0].y = root[1]; T2[0].px = root[0]; T2[0].py = root[1];
    for (let i = 1; i < TN; i++) {
      const p = T2[i], q = T2[i - 1], a = Math.PI - 0.55 + i * 0.12 + Math.sin(t * (2 + lash * 5) - i * 0.55) * (0.08 + lash * 0.22) - tuck * 0.2, tx = q.x + Math.cos(a) * TS * f, ty = q.y - Math.sin(a) * TS;
      const vx = (p.x - p.px) * 0.86, vy = (p.y - p.py) * 0.86; p.px = p.x; p.py = p.y; p.x += vx + (tx - p.x) * 0.22; p.y += vy + (ty - p.y) * 0.22 + 30 * dt * dt;
      const dx = p.x - q.x, dy = p.y - q.y, l = Math.hypot(dx, dy) || 1; p.x = q.x + dx / l * TS; p.y = q.y + dy / l * TS;
    }
    for (let i = 0; i + 1 < TN; i++) RS.seg(B, Bf(T2[i]), Bf(T2[i + 1]), 3.6 - i * 0.28, 3.3 - (i + 1) * 0.28, BS, 0.02 - i * 0.01);
    { const a = T2[TN - 2], b = T2[TN - 1], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, tip = Bf({ x: b.x + ux * 7, y: b.y + uy * 7 }), bb = Bf(b), s1 = [bb[0] - uy * 3.4 - ux * 1, bb[1] + ux * 3.4 - uy * 1], s2 = [bb[0] + uy * 3.4 - ux * 1, bb[1] - ux * 3.4 - uy * 1];
      RS.poly(B, [s1, tip, s2, [bb[0] + ux * 1.5, bb[1] + uy * 1.5]], (x, y) => RS.shade(BS, 0.5 - (y - tip[1]) * 0.03, x, y)); B.put(tip[0], tip[1], HORN[4]); }
    if (I > 0.1) for (let i = 1; i < 5; i++) { const a = Bf(T2[i]), b = Bf(T2[i + 1]); RS.line(B, [a[0], a[1] - 1], [b[0], b[1] - 1], EMB[Math.min(5, 1 + Math.round(I * pulse * 2.4))]); }
    // ---- limbs: the arms (shoulder, elbow bent back, the knuckles planted, three claws), the hind legs (hip, knee
    // forward, hock back, the long foot and its talons), each foot stepping on the gait, tucked up in the air
    const arm = (near) => {
      const s2 = RS.stepFoot(ph + (near ? 0 : 0.5), 5 * mv, 3 * mv), j = P(sh[0] + (near ? 1 : -1), sh[1] - 2 + (near ? 0 : 1));
      let hand; if (rear > 0.3) hand = P(sh[0] + 9 - rear * 2 + (near ? 2 : -3), sh[1] - 6 + rear * 6 + (e.spin ? Math.sin(e.spin * TAU) * 6 : 0));
      else hand = P(sh[0] + 9 + (near ? 2 : -3) + s2[0] - tuck * 6, s2[1] + crouch * 2 + tuck * 18);
      const el = RS.ik2(j, hand, 15, 15, f > 0 ? 1 : -1), lit = near ? 0.12 : -0.28;
      RS.seg(B, j, el, 5.2, 4, BS, lit); RS.seg(B, el, hand, 4.2, 3, BS, lit);
      RS.disc(B, hand, 3.6, 2.4, BS, lit - 0.05, true);
      for (let k = 0; k < 3; k++) { const cx = hand[0] + f * (2 + k * 1.2), cy = hand[1] + 1 - k * 0.6; B.put(cx, cy, CLAW); B.put(cx + f, cy + 1, HORN[3]); }
      if (near) { const m = [(j[0] + el[0]) / 2, (j[1] + el[1]) / 2]; crack([[(j[0] - C) * f, base - j[1]], [(m[0] - C) * f + 1, base - m[1]], [(el[0] - C) * f, base - el[1] + 1]], -0.1); }
    };
    const leg = (near) => {
      const s2 = RS.stepFoot(ph + (near ? 0.5 : 0), 4 * mv, 2.5 * mv), j = P(hp[0] + (near ? 0 : 2), hp[1] - 2), lit = near ? 0.1 : -0.3;
      const foot = P(hp[0] + 3 + (near ? 0 : 3) + s2[0] + tuck * 4, s2[1] + tuck * 10), ank = [foot[0] - f * 5, foot[1] - 5];
      const kn = RS.ik2(j, ank, 10, 9, f > 0 ? -1 : 1);
      RS.seg(B, j, kn, 6, 4.4, BS, lit); RS.seg(B, kn, ank, 3.6, 2.4, BS, lit); RS.seg(B, ank, foot, 2.4, 2, BS, lit - 0.05);
      for (let k = 0; k < 3; k++) B.put(foot[0] + f * (2 + k), foot[1] + (k === 1 ? 0 : 1), CLAW);
    };
    arm(false); leg(false);
    // ---- the body: hip, the barrel of the ribs, the hump of the shoulders, a belly between; spines down the back
    RS.disc(B, P(hp[0], hp[1] + 1), 9.5, 8.5, BS, -0.06, true);
    RS.poly(B, [P(hp[0] - 2, hp[1] - 7), P(hp[0] + 4, hp[1] + 8), P(ch[0], ch[1] + 12), P(ch[0] + 8, ch[1] - 10), P(hp[0] + 6, hp[1] - 8)], (x, y) => RS.shade(BS, 0.4 - (y - (base - hp[1])) * 0.02, x, y));
    RS.disc(B, P(...ch), 16, 13, BS, 0.04, true);
    RS.disc(B, P(sh[0] - 1, sh[1] + 7), 11, 8.5, BS, 0.14, true);
    for (let k = 0; k < 5; k++) { const s = k / 4, bx = lerp(sh[0] - 4, hp[0] - 4, s), by = lerp(sh[1] + 15, hp[1] + 9, s), L2 = 5.5 - k * 0.6; RS.poly(B, [P(bx + 2, by - 1), P(bx - 2.5, by + L2), P(bx - 2, by - 1.5)], (x, y) => RS.shade(BS, 0.62 - k * 0.04, x, y)); }
    // the fissures: the heart crack down the chest (white before it breathes), the shoulder, the flank, the hip
    crack([[ch[0] + 11, ch[1] + 5], [ch[0] + 13, ch[1] - 1], [ch[0] + 11, ch[1] - 6], [ch[0] + 13, ch[1] - 10]], heat * 0.8 + 0.1);
    crack([[sh[0] - 6, sh[1] + 12], [sh[0] - 2, sh[1] + 8], [sh[0] - 3, sh[1] + 3], [sh[0] + 2, sh[1] - 1]]);
    crack([[ch[0] - 9, ch[1] + 7], [ch[0] - 5, ch[1] + 2], [ch[0] - 8, ch[1] - 3], [ch[0] - 4, ch[1] - 8]], -0.1);
    crack([[hp[0] + 3, hp[1] + 6], [hp[0] - 1, hp[1] + 1], [hp[0] + 1, hp[1] - 4]], -0.2);
    leg(true); arm(true);
    // ---- the head: low and forward of the shoulders; thrown back to breathe, thrust out as it does
    const hd = e.head || 0, hx = sh[0] + 13 - rear * 3 + hd * 2 + (hd < 0 ? hd * 4 : 0), hy = sh[1] - 1 - crouch * 4 + rear * 5 + (hd < 0 ? -hd * 7 : -hd * 2), jaw = e.jaw || 0;
    RS.seg(B, P(sh[0] + 3, sh[1] + 4), P(hx - 1, hy), 6.5, 5.2, BS, 0.08);                                         // the neck
    const horn = (dx, dy, lit, rs) => { let px = hx + dx, py = hy + dy, a = 2.05; const pts = []; for (let k = 0; k < 10; k++) { pts.push(P(px, py)); a += 0.1 + k * 0.012; px += Math.cos(a) * 2.3; py += Math.sin(a) * 2.3 * (k < 6 ? 1 : 0.6); } for (let k = 0; k + 1 < pts.length; k++) RS.seg(B, pts[k], pts[k + 1], (2.6 - k * 0.24) * rs, (2.4 - (k + 1) * 0.24) * rs, HORN, lit, { band: k % 2 ? 0 : 3 }); };
    horn(1, 6, -0.25, 0.9);
    RS.disc(B, P(hx, hy + 1), 7.2, 6.4, BS, 0.12, true);                                                              // the skull
    RS.poly(B, [P(hx + 3, hy + 3), P(hx + 13, hy + 1.5), P(hx + 14.5, hy - 1.5), P(hx + 4, hy - 2.5)], (x, y) => RS.shade(BS, 0.6 - (y - (base - hy - 3)) * 0.06, x, y));      // the snout
    const hg = [hx + 3, hy - 2.5], ja = jaw * 0.62, jt = [hx + 12.5, hy - 2.5], jr = (p) => { const dx = p[0] - hg[0], dy = p[1] - hg[1], c = Math.cos(-ja), s = Math.sin(-ja); return [hg[0] + dx * c - dy * s, hg[1] + dx * s + dy * c]; };
    const jt1 = jr(jt), jb = jr([hx + 11, hy - 5.5]), jh = jr([hx + 2, hy - 5]);
    if (jaw > 0.15) RS.poly(B, [P(...hg), P(hx + 13, hy - 1.5), P(...jt1)], (x, y) => RS.shade(EMB, 0.35 + I * (0.3 + heat * 0.4), x, y));   // the fire in its mouth
    RS.poly(B, [P(...hg), P(...jt1), P(...jb), P(...jh)], (x, y) => RS.shade(BS, 0.34, x, y));                         // the jaw
    for (let k = 0; k < 3; k++) { const ux = hx + 7 + k * 2.4; B.put(...P(ux, hy - 2.5), CLAW); const lp = jr([ux - 0.5, hy - 2.5]); B.put(...P(lp[0], lp[1] + 1), CLAW); }
    B.put(...P(hx + 11, hy - 3.5), CLAW); B.put(...P(hx + 11, hy - 4.5), CLAW);                                    // the long fang
    RS.seg(B, P(hx - 2, hy + 4.5), P(hx + 9, hy + 3.5), 2.4, 1.6, BS, 0.4);                                           // the heavy brow
    RS.poly(B, [P(hx - 4, hy + 4), P(hx - 10, hy + 8), P(hx - 3, hy + 1)], (x, y) => RS.shade(BS, 0.45, x, y));       // the ear, laid back
    horn(-1, 5, 0.1, 1);
    const eyeOn = I > 0.2, eyeC = eyeOn ? [255, 190 + heat * 50, 80 + heat * 120] : BS[1];
    B.put(...P(hx + 6, hy + 2), eyeC); B.put(...P(hx + 7, hy + 2), eyeOn ? [255, 244, 200] : BS[1]); B.put(...P(hx + 5, hy + 2), eyeOn ? EMB[2] : BS[0]);
    if (eyeOn) B.put(...P(hx + 13.5, hy + 0.5), EMB[2]);                                                              // the nostril's glow
    crack([[hx - 4, hy - 2], [hx - 1, hy + 1], [hx - 3, hy + 3]], -0.15);
    drawWing(true);
    // ---- the lava's light from below on every underside (a warm rim), and the grey of stone when it hardens
    const d = B.d, Wd = B.S;
    if (!fl) for (let y = B.H - 2; y >= 1; y--) for (let x = 0; x < Wd; x++) { const i = y * Wd + x, o = d[i]; if (!(o >>> 24) || (d[i + Wd] >>> 24)) continue; const r0 = o & 255, g0 = (o >> 8) & 255, b0 = (o >> 16) & 255; if (r0 > 200) continue; d[i] = RS.pk([r0 + (170 - r0) * 0.45, g0 + (70 - g0) * 0.4, b0 + (40 - b0) * 0.4]); }
    if (stone > 0.05 && !fl) for (let i = 0; i < d.length; i++) { const o = d[i]; if (!(o >>> 24)) continue; const r0 = o & 255, g0 = (o >> 8) & 255, b0 = (o >> 16) & 255, gy = (r0 + g0 + b0) / 3 * 0.85 + 16; d[i] = RS.pk([r0 + (gy - r0) * stone, g0 + (gy - g0) * stone, b0 + (gy + 8 - b0) * stone]); }
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY);
    const sh2 = 1 - Math.min(0.6, z / 110); ctx.fillStyle = `rgba(8,6,8,${0.4 * sh2})`; ctx.beginPath(); ctx.ellipse(x, y, 24 * sh2, 7 * sh2, 0, 0, TAU); ctx.fill();
    B.draw(ctx, x, y - z - B.H / 2 + 26);
    // the breath: a stream of molten rock from the jaws, arcing as it falls, sweeping; fire where it lands
    if (e.state === "breath" && e.bAng != null) {
      const mx = x + f * 30, my = y - z - 30, ex = x + Math.cos(e.bAng) * e.bLen, ey = y + Math.sin(e.bAng) * e.bLen * 0.8;
      for (let s = 0; s <= 1.001; s += 0.04) { const px = lerp(mx, ex, s), py = lerp(my, ey, s) - Math.sin(s * Math.PI) * 10, w = 3.4 - s * 1.2 + Math.sin(t * 30 + s * 20) * 0.6; ctx.fillStyle = "#7a1a0a"; ctx.fillRect(Math.round(px - w), Math.round(py - w * 0.7), Math.ceil(w * 2), Math.ceil(w * 1.4)); ctx.fillStyle = s < 0.3 ? "#fff6d8" : "#ffc04a"; ctx.fillRect(Math.round(px - w * 0.5), Math.round(py - w * 0.4), Math.ceil(w), Math.ceil(w * 0.7)); if (((s * 25) | 0) % 3 === 0) { ctx.fillStyle = "#f07a1e"; ctx.fillRect(Math.round(px + Math.sin(t * 20 + s * 9) * 4), Math.round(py + 3), 1, 2); } }
      VX.flame(ctx, ex, ey + 2, 14, 14, VX.FIRE, t, 3, 4);
    }
    if (g && wake > 0.3 && stone < 0.5) { glow(g, x + f * 12, y - z - 28, 30 + heat * 20, "255,110,40", 0.16 + heat * 0.35 + (e.hp < e.max * 0.5 ? 0.1 : 0)); if (e.state === "breath" && e.bAng != null) glow(g, x + Math.cos(e.bAng) * 70, y + Math.sin(e.bAng) * 56, 50, "255,140,50", 0.5); }
    if (e.state === "crouch" || e.state === "rear" && e.st < 0.4 || e.state === "charge" && e.st < 0.5 || e.state === "hunker" && e.st > 0.7) telegraph(ctx, x, y - z - 86, t);
    if (e.state === "rear") { const u = Math.min(1, e.st / 0.6); for (let k = 0; k < 44; k++) { if (k % 2) continue; const a = k / 44 * TAU + t; ctx.fillStyle = `rgba(255,150,80,${0.2 + u * 0.5})`; ctx.fillRect(Math.round(x + Math.cos(a) * 58), Math.round(y + Math.sin(a) * 58 * 0.62), 2, 1); } }
  };
  E.NET.gargoyle = { ser: (q, o) => { o.sl = r2(q.sleep); o.wg = r2(q.wing); o.re = r2(q.rear); o.cr = r2(q.crouch); o.jw = r2(q.jaw); o.z = r2(q.z); o.so = r2(q.stone); o.gp = r2(q.gp); o.sp = r2(q.spin); o.ht = r2(q.heat); o.hd = r2(q.head); o.fy = r2(q.fly); o.fp = r2(q.flap); o.ls = r2(q.lash); o.ba = q.bAng == null ? null : r2(q.bAng); o.bl = r2(q.bLen); o.am = r2(q.aim); if (q.tx !== undefined) { o.tx = Math.round(q.tx); o.ty = Math.round(q.ty); } },
    app: (e, o) => { e.sleep = o.sl; e.wing = o.wg; e.rear = o.re; e.crouch = o.cr; e.jaw = o.jw; e.z = o.z; e.stone = o.so; e.gp = o.gp; e.spin = o.sp; e.heat = o.ht; e.head = o.hd; e.fly = o.fy; e.flap = o.fp; e.lash = o.ls; e.bAng = o.ba; e.bLen = o.bl; e.aim = o.am; if (o.tx !== undefined) { e.tx = o.tx; e.ty = o.ty; } } };
})();
