// THE AQRABUAMELU, the scorpion-man of the mountain's gate (Section 5). Remade through docs/CREATURE_PROCESS.md.
// TRUTH. A scorpion (after footage of one walking, youtube shorts 49Q3V0MvfvQ) with a man where its head should be:
//   - a scorpion's body: the carapace in front, then seven overlapping plates down the back (the mesosoma), then
//     the tail (five segments and the bulb of the sting, the aculeus hooked at its end) carried arched up over
//     the back, the sting forward, swaying, ready;
//   - eight legs, splayed out and back, each a femur rising to a high knee and a tibia down to the foot; it walks
//     in two alternating sets of four (left 1 and 3 with right 2 and 4, then the others), the body low and level,
//     gliding while the legs ripple; it moves in bursts: a quick scuttle, then dead still;
//   - two great pincers held forward, raised, opening and closing as it tastes the air;
//   - from the front of the carapace, where the scorpion's head would be, the upper body of a man rises: broad,
//     ash-dark, bearded, a horned helm of black glass, bronze at his wrists and belt, a bronze khopesh (the sickle
//     sword of the old gate-guards) in his hand. The man turns to face you while the scorpion body goes its own way.
//   Chitin of the mountain: amber and burnt bronze, glassy where it catches the light, the joints' soft skin glowing
//   faintly ember from the heat inside it.
// LIGHT. The basalt slopes under a smoky sky: lit from the top-left, warm bounce from the lava on its undersides.
// CHARACTER. A gatekeeper that does three things at once: the man fights you with the sword, the claws wait for you
//   to come close, and the tail waits for you to stand still.
// FIGHT.
//   SCUTTLE: it circles you in bursts, freezes, circles again; struck hard it skitters backward out of reach.
//   KHOPESH: the man coils and cuts three times as the body lunges; the third is a heavy overhead. (Back off.)
//   STING: the tail draws back high, a ring tightens on the ground where you stand and locks; the sting drives down
//     into it. It sticks a moment (open). (Keep moving.)
//   GRAB: up close in front, the claws gape and glint; then snap. Caught, you're held and drawn in, and the tail
//     comes down on you. Roll and you tear free. (Never stand in front of it; go to its side.)
//   VENOM: the tail lowers and flicks a fan of venom that pools and burns.
//   Below half its life: faster, and every missed grab runs straight on into the sting.
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, VX = window.VFX, TAU = Math.PI * 2;
  const { rnd, telegraph, angDiff, tryMove, glow } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const slotOf = (q) => (q.isRemote ? q.slot : window.Net && Net.active() ? Net.slot || 0 : 0);
  const hitAny = (...a) => E.lib4.hitAny(...a);
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const SQ = 0.6;           // the ground seen at the game's slant

  ST.aqrab = { hp: 320, r: 14, mat: "flesh", kb: 10, noStun: true, barY: 70, colors: ["#b07a3a", "#9ad040", "#3a2a1a"] };
  // where each leg joins the body (u forward, v to the left) and where its foot rests (front legs reach forward,
  // the back ones back)
  const HIP = [[4, 6], [0, 7], [-5, 7], [-10, 6]], REST = [[16, 16], [5, 21], [-7, 21], [-19, 16]];
  E.SETUP.aqrab = (e) => { e.cd = rnd(1, 2); e.hitSet = {}; e.va = rnd(0, TAU); e.tor = e.va; e.gp = 0; e.feet = null; e.tail = null; e.tailUp = 0; e.tailFwd = 0; e.claw = 0.2; e.clawOut = 0; e.arm = 0; e.combo = 0; e.side = Math.random() < 0.5 ? 1 : -1; e.burst = 0; e.hitsT = []; e.held = -1; };
  const fwd = (e) => [Math.cos(e.va), Math.sin(e.va)];
  // a body point (u, v, h) to the world (x, y on the ground; h up)
  const bodyPt = (e, u, v) => { const c = Math.cos(e.va), s = Math.sin(e.va); return [e.x + u * c - v * s, e.y + u * s + v * c]; };

  AI.aqrab = function (e, dt, t, P, L, api, d) {
    const hurt = e.hp < e.max * 0.5, fast = hurt ? 1.2 : 1; dt *= fast;
    const st = e.state, u = e.st * fast, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false;
    // the man always turns to you (a little behind); the claws breathe open and shut; the tail sways
    e.tor += Math.max(-4 * dt, Math.min(4 * dt, angDiff(toP, e.tor)));
    if (!/grab|sting/.test(st)) { e.claw += ((0.25 + 0.2 * Math.sin(t * 2.3)) - e.claw) * Math.min(1, dt * 4); e.clawOut += (0 - e.clawOut) * Math.min(1, dt * 4); }
    if (!/sting|spray|grab/.test(st)) { e.tailUp += (0.55 - e.tailUp) * Math.min(1, dt * 3); e.tailFwd += (0 - e.tailFwd) * Math.min(1, dt * 4); }
    if (!/cut/.test(st)) e.arm += (0 - e.arm) * Math.min(1, dt * 5);
    const walk = (a, sp, turn) => { e.va += Math.max(-turn * dt, Math.min(turn * dt, angDiff(a, e.va))); const mx = Math.cos(e.va) * sp * dt, my = Math.sin(e.va) * sp * dt; e.moving = tryMove(e, mx, my); if (e.moving) e.gp += sp * dt / 13; };
    const strafe = (a, sp) => { const mx = Math.cos(a) * sp * dt, my = Math.sin(a) * sp * dt; e.moving = tryMove(e, mx, my); if (e.moving) e.gp += sp * dt / 13; };
    // struck three times quickly: it skitters back out of reach
    if (e._hp0 !== undefined && e.hp < e._hp0) { e.hitsT.push(t); e.hitsT = e.hitsT.filter((q) => t - q < 1.4); if (e.hitsT.length >= 3 && /stalk|idle/.test(st)) { e.state = "retreat"; e.st = 0; e.hitsT = []; sfx(api, "skitter"); } }
    e._hp0 = e.hp;
    if (!e.alerted || st === "idle") { e.state = e.alerted ? "stalk" : "idle"; if (!e.alerted && Math.random() < dt * 0.4) e.va += rnd(-1, 1); simLimbs(e, dt, t); return; }
    if (st === "stalk") {
      // bursts: a quick scuttle round you at its distance, then dead still
      e.burst -= dt;
      if (e.burst > 0) { const want = d > 95 ? toP : d < 55 ? toP + Math.PI : toP + Math.PI / 2 * e.side; walk(e.va + angDiff(want, e.va) * 0.6, 120, 7); }
      else { e.va += Math.max(-2 * dt, Math.min(2 * dt, angDiff(toP, e.va))); if (e.burst < -rnd(0.35, 0.7)) { e.burst = rnd(0.35, 0.75); if (Math.random() < 0.4) e.side = -e.side; } }
      if (e.cd <= 0 && e.burst <= 0) {
        const front = Math.abs(angDiff(toP, e.va)) < 0.6, r = Math.random();
        if (d < 46 && front && r < 0.55) { e.state = "grabWind"; e.st = 0; sfx(api, "skitter"); }
        else if (d < 58 && r < 0.75) { e.state = "cutWind"; e.st = 0; e.combo = 0; e.aim = toP; sfx(api, "warcry"); }
        else if (d < 170 && r < 0.88) { e.state = "stingWind"; e.st = 0; e.mx = P.x; e.my = P.y; L.fx.push({ kind: "aqmark", x: P.x, y: P.y, t: 0, dur: 1.15, src: e }); sfx(api, "skitter"); }
        else if (d < 170) { e.state = "sprayWind"; e.st = 0; e.aim = toP; }
        else e.cd = 0.3;
      }
    } else if (st === "retreat") { strafe(e.va + Math.PI, 170 * (1 - u / 0.45)); if (u > 0.45) { e.state = "stalk"; e.st = 0; e.burst = 0; e.cd = Math.min(e.cd, 0.4); } }
    else if (st === "cutWind") {
      // the man coils, the sword back over his shoulder (the third, an overhead, takes longer)
      const wind = e.combo === 2 ? 0.5 : 0.32; e.arm = -sm(u / wind); e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 6); e.va += Math.max(-3 * dt, Math.min(3 * dt, angDiff(e.aim, e.va)));
      if (u > wind) { e.state = "cut"; e.st = 0; e.hitSet = {}; sfx(api, "slash"); }
    } else if (st === "cut") {
      e.arm = Math.min(1, u / 0.09); strafe(e.aim, 150 * (1 - Math.min(1, u / 0.15)));
      const [fx, fy] = bodyPt(e, 20, 0); hitAny(e, fx, fy - 4, e.combo === 2 ? 20 : 16, e.combo === 2 ? 2 : 1, e.hitSet, "slash");
      if (u > (e.combo === 2 ? 0.3 : 0.16)) { e.combo++; if (e.combo < 3) { e.state = "cutWind"; e.st = 0.12; } else { e.state = "recover"; e.st = 0; } }
    } else if (st === "recover") { if (u > 0.65) { e.state = "stalk"; e.st = 0; e.cd = rnd(1, 1.7); e.burst = 0; } }
    else if (st === "stingWind") {
      // the tail draws back and high; the ring follows you, then locks
      e.tailUp = 0.55 + sm(u / 0.7) * 0.45; e.tailFwd = -sm(u / 0.7) * 0.6; e.va += Math.max(-2 * dt, Math.min(2 * dt, angDiff(Math.atan2(e.my - e.y, e.mx - e.x), e.va)));
      if (u < 0.65) { e.mx += (P.x - e.mx) * Math.min(1, dt * 5); e.my += (P.y - e.my) * Math.min(1, dt * 5); }
      if (u > 1.05) { e.state = "sting"; e.st = 0; e.hitSet = {}; sfx(api, "bite"); }
    } else if (st === "sting") {
      // the sting drives down into the mark (and sticks there a moment)
      e.tailFwd = sm(Math.min(1, u / 0.1)) * 1.4; e.tailUp = 1 - sm(Math.min(1, u / 0.1)) * 0.5;
      if (u > 0.08 && !e.struck) { e.struck = 1; Combat.shake = Math.min(1, Combat.shake + 0.25); L.fx.push({ kind: "aqstrike", x: e.mx, y: e.my, t: 0, dur: 0.9 }); for (const q of E.alive || []) if (Math.hypot(q.x - e.mx, (q.y - e.my) / 0.7) < 15 && q._api.hurt(2, e.mx, e.my, "sting")) { if (E.burn) E.burn(q, 2); } }
      if (u > 0.75) { e.struck = 0; e.state = "stalk"; e.st = 0; e.cd = rnd(1.3, 2); e.burst = 0; }
    } else if (st === "grabWind") {
      // the claws gape wide and rise, and glint: then they snap
      e.claw = 0.3 + sm(u / 0.45) * 0.7; e.clawOut = -sm(u / 0.45) * 0.3; e.va += Math.max(-2.5 * dt, Math.min(2.5 * dt, angDiff(toP, e.va)));
      if (u > 0.5) { e.state = "grab"; e.st = 0; e.hitSet = {}; sfx(api, "bite"); }
    } else if (st === "grab") {
      e.clawOut = sm(Math.min(1, u / 0.1)); e.claw = u < 0.1 ? 1 - u / 0.1 : 0;
      if (u < 0.16 && e.held < 0) { const [cx, cy] = bodyPt(e, 30, 0); for (const q of E.alive || []) if (!q.rolling && Math.hypot(q.x - cx, q.y - cy) < 16) { e.held = slotOf(q); e.heldT = t; q._api.hurt(1, e.x, e.y, "claw"); sfx(api, "crunch"); break; } }
      if (e.held >= 0) { e.state = "hold"; e.st = 0; }
      else if (u > 0.6) { if (hurt) { e.state = "stingWind"; e.st = 0.35; e.mx = P.x; e.my = P.y; L.fx.push({ kind: "aqmark", x: P.x, y: P.y, t: 0.35, dur: 1.15, src: e }); } else { e.state = "stalk"; e.st = 0; e.cd = rnd(1, 1.6); } }
    } else if (st === "hold") {
      // held: drawn in to the man, the tail coming down
      const q = (E.alive || []).find((p) => slotOf(p) === e.held);
      e.clawOut = 0.6; e.claw = 0; e.tailUp = 1; e.tailFwd = u > 0.75 ? 1.5 : -sm(u / 0.75) * 0.5;
      if (!q || q.rolling || q.dead || u > 1.3) { if (q && q.rolling) { for (let k = 0; k < 10; k++) Combat.addPart({ x: q.x + rnd(-6, 6), y: q.y - 10, vx: rnd(-70, 70), vy: rnd(-70, 10), life: 0.5, col: k % 2 ? "#d8a050" : "#6a4020", size: 1, kind: "spark" }); } e.held = -1; e.state = "stalk"; e.st = 0; e.cd = rnd(1.2, 1.8); }
      else {
        const [hx, hy] = bodyPt(e, 24, 0); if (!q.isRemote) { q.x += (hx - q.x) * Math.min(1, dt * 6); q.y += (hy - q.y) * Math.min(1, dt * 6); }
        if (u > 0.78 && !e.struck) { e.struck = 1; q._api.hurt(2, e.x, e.y, "sting"); if (E.burn) E.burn(q, 2); Combat.shake = Math.min(1, Combat.shake + 0.3); sfx(api, "bite"); }
        if (u > 1.1) { e.struck = 0; e.held = -1; e.state = "stalk"; e.st = 0; e.cd = rnd(1.4, 2); }
      }
    } else if (st === "sprayWind") { e.tailUp = 0.75; e.tailFwd = 0.6 * sm(u / 0.5); e.va += Math.max(-3 * dt, Math.min(3 * dt, angDiff(e.aim, e.va))); if (u > 0.55) { e.state = "spray"; e.st = 0; } }
    else if (st === "spray") {
      e.tailFwd = 0.9;
      if (!e.sprayed) { e.sprayed = 1; sfx(api, "squelch"); const n = hurt ? 5 : 3; for (let k = 0; k < n; k++) { const a = e.aim + (k - (n - 1) / 2) * 0.3; const tp = tailTip(e); L.shots.push({ kind: "venomglob", x: tp[0], y: tp[1] - 30, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, t: 0, life: 0.5 + k * 0.03, dmg: 1, r: 4 }); } }
      if (u > 0.6) { e.sprayed = 0; e.state = "stalk"; e.st = 0; e.cd = rnd(1.2, 2); }
    }
    e.face = Math.cos(e.tor) >= 0 ? 1 : -1;
    simLimbs(e, dt, t);
  };
  // the grab holds you (read by the hero's movement)
  const ls0 = E.latchSlow; E.latchSlow = function () { const me = window.Net && Net.active() ? Net.slot || 0 : 0, L = Level.cur; let held = 0; if (L) for (const q of L.enemies) if (!q.dead && q.type === "aqrab" && q.held === me) held = 0.95; return Math.min(0.97, (ls0 ? ls0() : 0) + held); };

  // ---- the legs and the tail, simulated
  function tailTip(e) { const T = e.tail; if (!T) return [e.x, e.y - 30]; const p = T[T.length - 1]; return [p.x, p.y]; }
  function simLimbs(e, dt, t) {
    // the legs: two alternating sets of four; a leg lifts and swings to where it should be when its set's turn
    // comes and it has fallen too far behind (so they ripple as it walks, and settle when it stops)
    if (!e.feet) e.feet = []; const c = Math.cos(e.va), s = Math.sin(e.va), cycle = e.gp % 1;
    for (let k = 0; k < 4; k++) for (const sd of [1, -1]) {
      const i = k * 2 + (sd > 0 ? 0 : 1), set = (k + (sd > 0 ? 0 : 1)) % 2, R = REST[k], lead = e.moving ? 5 : 0;
      const tx = e.x + (R[0] + lead) * c - sd * R[1] * s, ty = e.y + (R[0] + lead) * s + sd * R[1] * c;
      let F = e.feet[i]; if (!F) F = e.feet[i] = { x: tx, y: ty, sx: tx, sy: ty, sw: 0 };
      const myTurn = (set === 0) === (cycle < 0.5), far = Math.hypot(tx - F.x, ty - F.y);
      if (F.sw > 0) { F.sw = Math.min(1, F.sw + dt * 9); const k2 = sm(F.sw); F.x = F.sx + (tx - F.sx) * k2; F.y = F.sy + (ty - F.sy) * k2; F.lift = Math.sin(F.sw * Math.PI) * 4; if (F.sw >= 1) { F.sw = 0; F.lift = 0; } }
      else if ((myTurn && far > 4) || far > 14) { F.sw = 0.001; F.sx = F.x; F.sy = F.y; }
    }
    if (!e.moving) e.gp += dt * 0.6;                   // (idle: a slow restless shuffle)
    // the tail: a chain from the back of the body, each joint easing toward the arch it should hold (so it lags
    // and sways), the sting forward over the back, high when it threatens, drawn back before it strikes
    const n = 7; if (!e.tail) e.tail = Array.from({ length: n }, () => ({ x: e.x, y: e.y, h: 8 }));
    const up = e.tailUp, fw = e.tailFwd, sway = Math.sin(t * 1.7 + e.id) * 0.12;
    for (let k = 0; k < n; k++) {
      const f = k / (n - 1), ang = Math.PI * (0.1 + f * (0.85 + up * 0.3)) - fw * f * 0.9, R = 12 + up * 12 + Math.max(0, fw) * 10;
      // in the vertical plane along the body: back from the hip, up and over
      let bu = -16 - Math.sin(ang) * R * 0.55 * (1 - f * 0.2) + Math.max(0, fw) * f * f * 30, bh = 7 + (1 - Math.cos(ang)) * R * 0.95;
      if (e.state === "sting" && e.mx !== undefined && k === n - 1 && fw > 1) { const lu = (e.mx - e.x) * c + (e.my - e.y) * s, lv = -(e.mx - e.x) * s + (e.my - e.y) * c; bu = lu; bh = 2; const p = e.tail[k]; const tx = e.x + bu * c - lv * s, ty = e.y + bu * s + lv * c; p.x += (tx - p.x) * Math.min(1, dt * 30); p.y += (ty - p.y) * Math.min(1, dt * 30); p.h += (bh - p.h) * Math.min(1, dt * 30); continue; }
      const bv = Math.sin(t * 1.3 + k * 0.5) * f * 1.5 + sway * f * 12, tx = e.x + bu * c - bv * s, ty = e.y + bu * s + bv * c, p = e.tail[k], k2 = Math.min(1, dt * (14 - k * 1.4));
      p.x += (tx - p.x) * k2; p.y += (ty - p.y) * k2; p.h += (bh - p.h) * k2;
    }
  }

  // ---- drawing: everything into one buffer around the body, back to front, then onto the ground
  const CH = [[26, 14, 10], [58, 32, 16], [100, 58, 28], [150, 94, 44], [198, 140, 68], [234, 192, 118], [252, 232, 180]];
  const MEM = [[70, 22, 10], [150, 54, 20], [224, 110, 40]];
  const SK = [[30, 20, 18], [58, 40, 34], [92, 66, 54], [130, 98, 80], [164, 130, 106]];
  const BZ = [[56, 34, 14], [112, 72, 28], [176, 120, 52], [226, 180, 104], [255, 236, 180]];
  const OB = [[12, 8, 18], [30, 24, 40], [56, 48, 72], [98, 88, 122], [160, 150, 190]];
  const BEARD = [[14, 10, 10], [32, 24, 22], [54, 42, 38]];
  const S = 176, C = S / 2;
  function buf(e) { if (!e._ab) { const [cv, cx] = K.canvas(S, S), img = cx.createImageData(S, S); e._ab = { cv, cx, img, d: new Uint32Array(img.data.buffer) }; } return e._ab; }
  const pk = (c) => (255 << 24) | ((c[2] | 0) << 16) | ((c[1] | 0) << 8) | (c[0] | 0);
  E.DRAW.aqrab = (e, ctx, ox, oy, t, g, introY, fl) => {
    const B = buf(e), D = B.d; D.fill(0);
    const X0 = e.x, Y0 = e.y, c = Math.cos(e.va), s = Math.sin(e.va);
    // world (x, y, h) -> buffer
    const pj = (x, y, h) => [C + (x - X0), C + (y - Y0) * SQ - h + 30];
    const put = (X, Y, col) => { X = Math.round(X); Y = Math.round(Y); if (X < 0 || Y < 0 || X >= S || Y >= S) return; D[Y * S + X] = fl ? 0xffffffff : pk(col); };
    const BL = PAL.bayer;
    // a tapered, shaded limb segment from a to b (screen points), widths w0..w1; lit on its upper-left side
    const seg = (a, b, w0, w1, R, lit) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, n = Math.ceil(L * 2);
      for (let i = 0; i <= n; i++) { const f = i / n, w = w0 + (w1 - w0) * f, px = a[0] + dx * f, py = a[1] + dy * f;
        for (let o = -w; o <= w; o += 0.5) { const q = o / Math.max(0.5, w), side = (nx * -0.6 + ny * -0.8) * q, k = Math.round(2 + lit + side * 1.6 - Math.abs(q) * 0.9 + BL(i, o * 2) * 0.5); put(px + nx * o, py + ny * o, R[Math.max(0, Math.min(R.length - 1, k))]); } }
    };
    const disc = (p, rx, ry, R, lit, rim) => { for (let yy = -ry; yy <= ry; yy += 0.5) for (let xx = -rx; xx <= rx; xx += 0.5) { const q = (xx / rx) ** 2 + (yy / ry) ** 2; if (q > 1) continue; const l = -xx / rx * 0.5 - yy / ry * 0.7, k = Math.round(2 + lit + l * 1.6 - q * 0.8 + BL(xx * 2, yy * 2) * 0.5); put(p[0] + xx, p[1] + yy, rim && q > 0.82 ? R[Math.max(0, k - 2)] : R[Math.max(0, Math.min(R.length - 1, k))]); } };
    const bp = (u, v, h) => { const [x, y] = bodyPt(e, u, v); return pj(x, y, h); };
    // the legs (the far side first)
    const farSide = s >= 0 ? 1 : -1;
    const legs = [];
    for (let k = 0; k < 4; k++) for (const sd of [1, -1]) {
      const F = e.feet && e.feet[k * 2 + (sd > 0 ? 0 : 1)]; if (!F) continue;
      const [hx, hy] = bodyPt(e, HIP[k][0], sd * HIP[k][1]), hip = pj(hx, hy, 7), foot = pj(F.x, F.y, F.lift || 0);
      const kx = hx + (F.x - hx) * 0.42, ky = hy + (F.y - hy) * 0.42, knee = pj(kx, ky, 14 + Math.hypot(F.x - hx, F.y - hy) * 0.15 + (F.lift || 0) * 0.6);
      legs.push({ sd, k, hip, knee, foot, depth: hy });
    }
    legs.sort((a, b) => a.depth - b.depth);
    const drawLeg = (l) => { seg(l.hip, l.knee, 2.2, 1.6, CH, l.sd === farSide ? -0.6 : 0.3); put(l.knee[0], l.knee[1], MEM[1]); seg(l.knee, l.foot, 1.6, 0.6, CH, l.sd === farSide ? -0.4 : 0.6); put(l.foot[0], l.foot[1] + 1, CH[0]); };
    for (const l of legs) if (l.depth <= Y0) drawLeg(l);
    // the tail when it's behind the body (the sting held back)
    const T = e.tail || [], tailPts = T.map((p) => pj(p.x, p.y, p.h));
    const drawTail = () => {
      if (T.length < 2) return;                                        // (not grown yet: drawn before its first step)
      for (let k = T.length - 2; k >= 0; k--) { const w = 3.4 - k * 0.15; seg(tailPts[k], tailPts[k + 1], w, w - 0.2, CH, 0.4); disc(tailPts[k], w, w * 0.8, CH, 0.6, true); put(tailPts[k][0], tailPts[k][1] + w * 0.6, MEM[2]); }
      // the base of the tail joins the last plate
      const base = bp(-14, 0, 6); seg(base, tailPts[0], 3.6, 3.4, CH, 0.3);
      // the bulb of the sting, and the hooked aculeus
      const tp = tailPts[T.length - 1], pr = tailPts[T.length - 2] || tp, dx = tp[0] - pr[0], dy = tp[1] - pr[1], L = Math.hypot(dx, dy) || 1;
      disc(tp, 4, 3.4, [[60, 18, 10], [120, 40, 16], [176, 70, 28], [222, 120, 52], [250, 184, 110]], 0.4, true);
      for (let j = 1; j < 7; j++) { const a = Math.atan2(dy, dx) + j * 0.22, px = tp[0] + Math.cos(a) * (3 + j * 0.9), py = tp[1] + Math.sin(a) * (3 + j * 0.9); put(px, py, j > 5 ? [255, 230, 170] : [24, 12, 10]); }
    };
    const tailBack = T.length && T[T.length - 1].h < 26 && ((T[T.length - 1].x - X0) * c + (T[T.length - 1].y - Y0) * s) < -4;
    if (tailBack || s < -0.2) drawTail();
    // the plates of the back: seven, overlapping, each lit at its front edge, a keel down the middle, granules
    for (let i = 6; i >= 0; i--) {
      const uu = 2 - i * 2.6, w = 7.6 - Math.abs(i - 2) * 0.5 - (i > 4 ? (i - 4) * 0.8 : 0), p = bp(uu, 0, 7);
      for (let yy = -6; yy <= 6; yy += 0.5) for (let xx = -11; xx <= 11; xx += 0.5) {
        // a plate in body space: across = xx..., along = yy (squashed)
        const al = yy / 2.2, ac = xx / w; if (al * al + ac * ac * ac * ac > 1) continue;
        const wx = xx, wy = yy; const gx = uu * c - (wx) * s + (wy) * c * 0.35, gy = uu * s + (wx) * c + (wy) * s * 0.35;
        const [px, py] = pj(X0 + gx, Y0 + gy, 7 - Math.abs(ac) * 2.5);
        let k = Math.round(3 - al * 1.3 - ac * 0.5 + BL(xx * 2, yy * 2) * 0.6 - Math.abs(ac) * 0.7);
        if (Math.abs(ac) < 0.1) k += 1;                                   // the keel
        if (al > 0.75) k -= 2;                                            // the plate's back edge, under the next
        if (al < -0.8) k += 1;                                            // its front edge, lit
        if (K.hash2(Math.round(xx * 2), Math.round(yy * 2), i) > 0.93) k += 1;      // granules
        put(px, py, CH[Math.max(0, Math.min(CH.length - 1, k))]);
      }
    }
    // the pincers: each from the front of the body, femur and patella, then the hand and its two fingers
    const drawClaw = (sd) => {
      const reach = 1 + (e.clawOut || 0) * 0.9, open = Math.max(0, e.claw || 0);
      const sh = bp(7, sd * 6, 9), el = bp(12 * reach, sd * 15, 12), wr = bp(20 * reach + 4, sd * 9, 10 - (e.clawOut || 0) * 3), tip = bp(29 * reach + 6, sd * 6, 9);
      seg(sh, el, 2.4, 2.2, CH, 0.3); disc(el, 2, 1.8, MEM, 0); seg(el, wr, 2.2, 3, CH, 0.4);
      disc(wr, 5, 4, CH, 0.8, true);
      // the fixed finger and the movable one, opening
      const fdx = tip[0] - wr[0], fdy = tip[1] - wr[1], a0 = Math.atan2(fdy, fdx), L = Math.hypot(fdx, fdy);
      for (const [off, w] of [[-sd * 0.15, 2], [sd * (0.25 + open * 0.75), 1.8]]) { const a = a0 + off, e2 = [wr[0] + Math.cos(a) * L, wr[1] + Math.sin(a) * L]; seg(wr, e2, w, 0.4, CH, 0.6); put(e2[0], e2[1], [255, 230, 170]); }
    };
    const clawFirst = s < 0;           // facing away: the claws are behind the man
    if (clawFirst) { drawClaw(1); drawClaw(-1); }
    // the man: rising from the front of the carapace, turned toward you (the scorpion body may face elsewhere)
    const mp = bp(6, 0, 8), tc = Math.cos(e.tor), ts = Math.sin(e.tor), face = tc >= 0 ? 1 : -1, back = ts < -0.35;
    const M = (dx, dy) => [mp[0] + dx * face, mp[1] + dy];
    // the belt where man and scorpion meet: bronze plates
    for (let xx = -9; xx <= 9; xx++) for (let yy = -3; yy <= 1; yy++) put(mp[0] + xx, mp[1] + yy, BZ[Math.max(0, Math.min(4, 2 + (yy < 0 ? 1 : -1) - (xx * face > 4 ? 1 : 0) + ((xx + 20) % 4 === 0 ? -1 : 0)))]);
    // the torso: a broad V, lit from the upper left, the chest muscles' shadow
    for (let yy = -28; yy <= -2; yy++) { const f = (yy + 28) / 26, w = 5.5 + (1 - f) * 5.5; for (let xx = -w; xx <= w; xx += 0.5) { const q = xx / w, k = Math.round(2.2 - q * face * 0.9 + (back ? -0.4 : 0) - (yy > -6 ? 0.6 : 0) + BL(xx * 2, yy) * 0.5 + (Math.abs(q) > 0.85 ? -1 : 0)); let col = SK[Math.max(0, Math.min(4, k))]; if (!back && yy > -23 && yy < -16 && Math.abs(xx) < 1) col = SK[0]; if (!back && yy === -18 && Math.abs(xx) > 1 && Math.abs(xx) < 6) col = SK[1]; if (!back && yy > -12 && yy < -4 && (yy % 3 === 0) && Math.abs(xx) < 3) col = SK[1]; put(mp[0] + xx, mp[1] + yy, col); } }
    // bronze bands at the upper arms; the arms: the sword arm on the side he faces
    const armA = e.arm || 0, sw = (-0.9 + (armA + 1) / 2 * 2.6);           // -1 coiled back over the shoulder .. +1 cut through
    const shoulder = M(9, -25), elbow = [shoulder[0] + Math.cos(sw * face - Math.PI / 2 + (face > 0 ? 0 : Math.PI)) * 0, shoulder[1]];
    const ang = face > 0 ? -Math.PI / 2 + sw * 1.4 : -Math.PI / 2 - sw * 1.4, el2 = [shoulder[0] + Math.cos(ang) * 9, shoulder[1] + Math.sin(ang) * 9 + 3], hand = [el2[0] + Math.cos(ang + face * 0.5) * 9, el2[1] + Math.sin(ang + face * 0.5) * 9];
    void elbow;
    const offShoulder = M(-9, -25), offHand = [offShoulder[0] - face * 3, offShoulder[1] + 15];
    const drawOffArm = () => { seg(offShoulder, [offShoulder[0] - face * 2, offShoulder[1] + 8], 2.6, 2.2, SK, -0.3); seg([offShoulder[0] - face * 2, offShoulder[1] + 8], offHand, 2.2, 1.9, SK, -0.2); for (let k = 0; k < 3; k++) put(offHand[0] + k - 1, offHand[1] - 2, BZ[3]); };
    // the khopesh: a hooked bronze blade, its edge bright
    const drawSword = () => {
      const ba = ang + face * 0.6, len = 20; let px = hand[0], py = hand[1];
      for (let k = 0; k < 4; k++) { put(px + Math.cos(ba) * k, py + Math.sin(ba) * k, [40, 24, 14]); }
      for (let k = 0; k <= len; k++) { const f = k / len, a = ba + face * f * f * 1.4, x2 = hand[0] + Math.cos(ba) * 4 + Math.cos(a) * k * 0.95, y2 = hand[1] + Math.sin(ba) * 4 + Math.sin(a) * k * 0.95, w = 1.6 - f * 0.4; for (let o = -w; o <= w; o += 0.5) { const nx = -Math.sin(a), ny = Math.cos(a); put(x2 + nx * o, y2 + ny * o, o < -w * 0.4 ? BZ[4] : o < 0.3 ? BZ[3] : BZ[1]); } }
    };
    if (back) { drawSword(); }
    drawOffArm();
    seg(shoulder, el2, 3, 2.4, SK, 0.4); seg(el2, hand, 2.4, 2, SK, 0.5); for (let k = -1; k <= 1; k++) { put(el2[0] + k, el2[1], BZ[3]); put(hand[0] + k, hand[1] - 1, BZ[3]); }
    if (!back) drawSword();
    // the head: the beard long and braided, the horned helm of black glass, eyes under the brow
    const hp = M(0, -33);
    for (let yy = -6; yy <= 6; yy++) for (let xx = -5; xx <= 5; xx++) { const q = (xx / 5) ** 2 + (yy / 6) ** 2; if (q > 1) continue; put(hp[0] + xx, hp[1] + yy, SK[Math.max(0, Math.min(4, Math.round(2.4 - xx * face * 0.25 - yy * 0.1)))]); }
    if (!back) { for (let yy = 1; yy <= 12; yy++) for (let xx = -4 + Math.floor(yy / 4); xx <= 4 - Math.floor(yy / 4); xx++) put(hp[0] + xx + face, hp[1] + yy, BEARD[(xx + yy) % 3 === 0 ? 2 : (yy % 3 === 0 ? 0 : 1)]); put(hp[0] + face * 2, hp[1] - 1, [255, 140, 60]); put(hp[0] + face * -1, hp[1] - 1, [255, 140, 60]); }
    for (let yy = -11; yy <= -2; yy++) for (let xx = -6; xx <= 6; xx++) { if (Math.abs(xx) > 6 - Math.max(0, -yy - 7) * 1.5) continue; put(hp[0] + xx, hp[1] + yy, OB[Math.max(0, Math.min(4, Math.round(2.2 - xx * face * 0.3 - (yy + 9) * 0.2 + (yy === -2 ? -1 : 0))))]); }
    for (const sd of [-1, 1]) for (let k = 0; k < 8; k++) { const a = -Math.PI / 2 + sd * (0.9 - k * 0.11), x2 = hp[0] + sd * 5 + Math.cos(a) * k * 1.1 * sd * sd, y2 = hp[1] - 8 - k * 1.2 + (k > 5 ? (k - 5) * 0.6 : 0); put(x2 + sd * k * 0.6, y2, k > 6 ? OB[4] : OB[2]); put(x2 + sd * k * 0.6 + sd, y2, OB[1]); }
    if (!clawFirst) { drawClaw(1); drawClaw(-1); }
    for (const l of legs) if (l.depth > Y0) drawLeg(l);
    if (!(tailBack || s < -0.2)) drawTail();
    // onto the ground: a soft shadow under it, then the buffer
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY);
    ctx.fillStyle = "rgba(8,4,4,0.35)"; ctx.beginPath(); ctx.ellipse(x, y, 26, 9, 0, 0, TAU); ctx.fill();
    B.cx.putImageData(B.img, 0, 0); ctx.drawImage(B.cv, x - C, y - C - 30);
    if (g) { glow(g, x, y - 6, 26, "255,110,40", 0.12); if (e.state === "sting" && e.st < 0.3) glow(g, e.mx - ox, e.my - oy, 24, "160,230,80", 0.5); }
    if (e.state === "grabWind" || e.state === "cutWind" && e.combo === 0 && e.st < 0.2 || e.state === "stingWind" && e.st < 0.4) telegraph(ctx, x, y - 70, t);
    // the claws' glint before they snap
    if (e.state === "grabWind" && e.st > 0.25) { for (const sd of [-1, 1]) { const [wx, wy] = bodyPt(e, 34, sd * 7); ctx.fillStyle = Math.sin(t * 30) > 0 ? "#ffffff" : "#ffe0a0"; ctx.fillRect(Math.round(wx - ox), Math.round(wy * 1 - oy - 9), 2, 2); } }
    // the sword's cut: a bronze smear
    if (e.state === "cut" && e.st < 0.14) { const hx = x + (hand[0] - C), hy = y - C - 30 + hand[1]; VX.smear(ctx, x, y - 22, 12, 26, e.tor - face * 1.6, e.tor + face * 0.4, ["#3a2210", "#7a4a1c", "#b07a34", "#e0b060", "#fff0c0", "#ffffff"], 0.7); void hx; void hy; }
  };
  // ---- the sting's mark: a ring tightening on you, then locking (bright); the strike: a puncture and venom
  E.FX.aqmark = { draw(ctx, r, ox, oy, t) {
    const e = r.src; if (e && e.state === "stingWind") { r.x = e.mx; r.y = e.my; } const u = Math.min(1, r.t / r.dur), locked = e && e.state === "stingWind" && e.st > 0.65, R = 18 * (1 - u * 0.45), X = r.x - ox, Y = r.y - oy;
    for (let k = 0; k < 36; k++) { if (k % 3 === 2) continue; const a = k / 36 * TAU - t * (locked ? 0 : 2); ctx.globalAlpha = 0.4 + u * 0.5; ctx.fillStyle = locked ? (k % 2 ? "#e8ffb0" : "#9ad040") : "#5a8a20"; ctx.fillRect(Math.round(X + Math.cos(a) * R), Math.round(Y + Math.sin(a) * R * 0.6), 2, 1); }
    ctx.globalAlpha = 1; if (e && e.state !== "stingWind") r.t = r.dur;
  } };
  E.FX.aqstrike = { draw(ctx, r, ox, oy) {
    const u = r.t / r.dur, X = r.x - ox, Y = r.y - oy;
    if (!r.sp) { r.sp = 1; VX.spray(r.x, r.y - 3, 14, ["#1a2a08", "#3a5a10", "#6aa020", "#9ad040", "#e8ffb0", "#ffffff"], { sp: 90, g: 280, life: 0.6 }); VX.billow(r.x, r.y, 4, "dust", { sp: 24, rise: 6, size: 2, grow: 3 }); }
    VX.cracks(ctx, X, Y, 16, u, ["#0e0a06", "#2a2010", "#4a3a20", "#8a7a50"], 3, 5, [154, 208, 64]);
    if (u < 0.4) VX.shock(ctx, X, Y, 22, u / 0.4, ["#1a2a08", "#4a7a18", "#9ad040", "#e8ffb0"], 4, 0.6);
    VX.pool(ctx, X, Y + 1, 9, u, ["#1a2a08", "#3a5a10", "#6aa020", "#9ad040", "#e8ffb0"], 3);
  } };
  E.NET.aqrab = {
    ser: (q, o) => { o.va = r2(q.va); o.to = r2(q.tor); o.tu = r2(q.tailUp); o.tf = r2(q.tailFwd); o.cl = r2(q.claw); o.co = r2(q.clawOut); o.am = r2(q.arm); o.gp = r2(q.gp); o.hd = q.held; if (q.mx !== undefined) { o.mx = r1(q.mx); o.my = r1(q.my); } o.cb = q.combo; },
    app: (e, o) => { e.va = o.va; e.tor = o.to; e.tailUp = o.tu; e.tailFwd = o.tf; e.claw = o.cl; e.clawOut = o.co; e.arm = o.am; e.gp = o.gp; e.held = o.hd; if (o.mx !== undefined) { e.mx = o.mx; e.my = o.my; } e.combo = o.cb; },
    tick: (e, dt, t) => simLimbs(e, dt || 1 / 60, t || Combat.clock),
  };
})();
