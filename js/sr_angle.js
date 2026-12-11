// Nā Ala Kai: lawaiʻa, the rod. M0 greybox (docs/SEA_ROADS.md, "Fishing").
//
// Two layers in one file:
//   1. SRAngle.core: the PURE fight. State in, state out (step() returns a new state and never touches the one it was
//      given), every random choice from a seeded generator kept inside the state, so the host can run it and send
//      the result, and node tests can prove it (scratchpad test_fight.js). Units: metres, seconds, and tension as a
//      fraction of the line's breaking strength (1 = it breaks).
//   2. The interactive layer (browser only): the cast (aim + power), working the lure while you wait, the bite and the
//      strike, the fight on screen (the line from the rod tip, the HUD), the landing and the catch card.
//
// The fight, the same for every fish (the core):
//   - The line is a spring: stretch = (distance from the rod tip to the fish + what the raised rod takes up) - line
//     out. A long line stretches more than a short one; a raised rod cushions more than a rod pointed at the fish.
//   - The fish pulls (its power, falling as it tires, shaking its head); where its pull beats the tension it takes
//     line away from you, where the tension beats it, it comes in.
//   - The drag: past it the spool slips and pays out line (the reel screams). It is set before the cast; in the
//     fight there is one bump (E, or BUMP on touch): a thumb on the spool, a notch more for about 1.5 s, then it eases
//     back. Cranking adds your hand to the drag (up to TACKLE.handMax, below breaking): crank into a running fish and
//     the line still breaks. The tension gauge shows where the drag is, and where it moves to as you crank.
//   - Reeling gains line, but a reel under load all but stalls, and gains nothing while the spool slips: lift the rod
//     (it hauls the fish in without the reel, and hauling it backwards tires it fastest), then drop it and wind the
//     slack. That is pump and reel.
//   - Inside the working band the fish tires. Below it, it rests and gets its strength back; slack for too long and
//     the hook falls out. Above the band you risk the line (over 1 for a moment: it breaks).
//   - At most one signature move per species, each telegraphed about 0.4 s ahead by the fish itself:
//       jump: it rises fast and leaves the water; in the air a tight line throws the hook: bow (rod down) to it.
//       dig: it turns its head for the rocks; side pressure the other way (A/D) with the line tight turns it; if it
//            gets in, the line rubs on the reef and parts.
//       run: it turns away and goes; the line pours off the spool; the helm chases (R: Nalu runs after it).
//   - Beaten, it comes up and rolls; close to the boat: the landing, by its size: swing it in, net it, gaff it. Time
//     the press as it comes to you; miss, and it bolts.
(function () {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ang = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  // ---------------------------------------------------------------- core constants
  const BAND = [0.3, 0.8];            // the working band (tension, line-strength units)
  const TACKLE = { strength: 1, spool: 135, rodLen: 2.4, lift: 5, armT: 0.75, armW: 0.4, reelMax: 3.6, stallT: 0.3, stallK: 0.96,
    crankLoad: 0.55, slip: 30, handMax: 0.88, holdK: 0.25, haulK: 2.5, haulV: 0.6 };
  //  lift: metres the raised rod takes up (the pump); armT/armW: how the tension slows the rod coming up; stallT/stallK:
  //  the reel under load (at stallT it winds at 1 - stallK of its speed); handMax: the most the hand on the crank can add
  //  the drag up to; holdK/haulK/haulV: tiring, holding it where it is vs hauling it backwards at haulV m/s
  const BUMP = 0.1, BUMP_T = 1.5, BUMP_EASE = 0.5;   // the bump: a thumb on the spool, one notch for about 1.5 s, then it eases back
  const TELE = 0.4;                   // every signature is telegraphed this long before it happens
  const SLACK_MAX = 2.4, OVER_MAX = 0.1, MAX_T = 300, H = 1 / 120;
  const LAND_W = { swing: 0.36, net: 0.6, gaff: 0.76 };     // how far into its approach the fish must be to land it
  const landMethod = (kg) => (kg < 4 ? "swing" : kg < 16 ? "net" : "gaff");

  // a seeded generator whose whole state is one integer in the fight state
  function rnd(S) {
    const a = (S.rs = (S.rs + 0x6d2b79f5) | 0);
    let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const range = (S, r) => r[0] + (r[1] - r[0]) * rnd(S);

  // ---------------------------------------------------------------- a new fight
  // fp: the species' fight numbers; o: { seed, kg, avgKg, drag, line (m), dir (radians, rod tip -> fish), depth (m),
  //   bottom (m: how deep it is here), rockSide (+1/-1/0: where the rocks are, in the lateral frame), hookQ (0..1) }
  function create(fp, o) {
    o = o || {};
    const k = o.avgKg ? (o.kg || o.avgKg) / o.avgKg : 1;
    const S = {
      v: 1, rs: (o.seed | 0) || 1, t: 0,
      fp: Object.assign({}, fp, { power: fp.power * clamp(Math.pow(k, 0.3), 0.9, 1.2), stam: fp.stam * clamp(Math.pow(k, 0.6), 0.6, 1.7) }),
      kg: o.kg || 1, method: landMethod(o.kg || 1), hookQ: clamp(o.hookQ === undefined ? 0.8 : o.hookQ, 0, 1),
      tk: Object.assign({}, TACKLE, o.tackle || {}),
      drag: clamp(o.drag === undefined ? 0.55 : o.drag, 0.1, 1.2), drag0: 0, bumpT: 0, D: 0, bolt: false,
      phase: "fight", why: "",
      line: Math.max(3, o.line || 20), fx: 0, fy: 0, fz: Math.max(0, o.depth || 1), vx: 0, vy: 0, vz: 0,
      head: 0, T: 0, Tv: 0, slip: 0, reelV: 0, rod: 0.45, latSign: 1,
      stam: 1, mode: "surge", modeT: 0, sig: fp.sig || null, sigT: 0, sigDir: 1, runDir: 0, teleFor: null,
      wph: 0, wsp: 0.6, ph: 0, dig: 0, scuff: 0, inRocks: false, air: 0, airT: 0, hop: 0, thr: 0,
      slackT: 0, overT: 0, press: 0, chargeOK: 4, bottom: o.bottom || 40, rockSide: o.rockSide || 0,
      land: { on: false, t: 0, c: 0, win: false, ph: 0, wait: 0 },
      stats: { maxT: 0, maxLine: 0, runs: 0, jumps: 0, digs: 0, charges: 0, misses: 0, inBand: 0 },
      ev: [],
    };
    S.drag0 = S.drag;
    const dir = o.dir === undefined ? 0 : o.dir, hd = Math.sqrt(Math.max(1, S.line * S.line - S.fz * S.fz));
    S.fx = Math.cos(dir) * hd; S.fy = Math.sin(dir) * hd;
    S.head = dir + (rnd(S) - 0.5) * 0.8;
    S.modeT = 1.2 + rnd(S) * 0.6;                       // the hook-set surge: every fish bolts when it feels the hook
    S.sigT = fp.sigEvery ? fp.sigEvery[0] * 0.45 + rnd(S) * 2 + 1.5 : 0;
    S.wph = rnd(S) * TAU; S.ph = rnd(S) * TAU;
    S.ev.push({ k: "surge" });
    return S;
  }
  // a copy deep enough for step() to own (fp and tk are never written after create)
  function clone(F) {
    const S = Object.assign({}, F);
    S.land = Object.assign({}, F.land); S.stats = Object.assign({}, F.stats); S.ev = [];
    return S;
  }
  // the lateral axis (for side pressure and the dig): across the line, kept pointing to screen-right-ish
  function lateral(S) {
    const hd = Math.hypot(S.fx, S.fy) || 1e-6, ax = S.fx / hd, ay = S.fy / hd;
    let lx = -ay * S.latSign, ly = ax * S.latSign;
    if (lx < -0.35) { S.latSign = -S.latSign; lx = -lx; ly = -ly; S.sigDir = -S.sigDir; S.rockSide = -S.rockSide; }
    return [lx, ly, ax, ay];
  }
  const lost = (S, why) => { if (S.phase === "lost" || S.phase === "landed") return; S.phase = "lost"; S.why = why; S.ev.push({ k: "lost", why }); };
  function setMode(S, m, T) { S.mode = m; S.modeT = T; }

  // ---------------------------------------------------------------- one step
  // I: { reel 0..1 (crank speed), rod 0..1 (where you want the rod: 0 pointed at the fish, 1 high), side -1..1 (side
  //      pressure, + = the lateral axis), bump (truthy: a thumb on the spool this step: one notch up for BUMP_T s, then
  //      it eases back to the drag set before the cast), act (strike/net/gaff this step),
  //      boat: { vx, vy } (m/s, the boat's motion: chasing closes on the fish) }
  function step(F, I, dt) {
    const S = clone(F);
    if (S.phase === "lost" || S.phase === "landed") return S;
    I = I || {};
    if (I.bump && I.bump > 0) { S.bumpT = BUMP_T; S.drag = clamp(S.drag0 + BUMP, 0.1, 1.2); S.ev.push({ k: "bump", drag: S.drag }); }
    let n = Math.max(1, Math.ceil((dt || 0) / H)); const h = (dt || 0) / n;
    let act = !!I.act;
    while (n-- > 0 && S.phase !== "lost" && S.phase !== "landed") { sub(S, I, h, act); act = false; }
    return S;
  }
  function sub(S, I, h, act) {
    const fp = S.fp, tk = S.tk;
    S.t += h;
    if (S.bumpT > 0) { S.bumpT = Math.max(0, S.bumpT - h); S.drag = clamp(S.drag0 + BUMP * Math.min(1, S.bumpT / BUMP_EASE), 0.1, 1.2); }
    const reel = clamp(I.reel || 0, 0, 1), side = clamp(I.side || 0, -1, 1), bvx = (I.boat && I.boat.vx) || 0, bvy = (I.boat && I.boat.vy) || 0;
    // the rod follows your hands (a rate limit: you can't whip it up instantly)
    const rt = clamp(I.rod === undefined ? 0.45 : I.rod, 0, 1);
    //  (and a loaded rod comes up only as fast as your back can lift the fish: slower the harder it pulls)
    const up = 3 * clamp((tk.armT - S.T) / tk.armW, 0.05, 1);
    S.rod += clamp(rt - S.rod, -3 * h, up * h);
    // where it is
    const dist = Math.max(0.3, Math.hypot(S.fx, S.fy, S.fz)), rx = S.fx / dist, ry = S.fy / dist, rz = S.fz / dist;
    const [lx, ly, ax, ay] = lateral(S);
    const away = Math.atan2(ay, ax);
    // the line: a spring (a long line and a raised rod give more), tension from its stretch
    const comp = 0.1 * S.line + 0.8 * (0.3 + 0.7 * S.rod);
    const stretch = dist + tk.lift * S.rod - S.line;          // (lifting the rod takes up tk.lift m: the pump)
    let T = stretch > 0 ? stretch / comp : 0;
    S.T = T; S.Tv += (T - S.Tv) * Math.min(1, h * 14);
    S.press = T > 0.78 ? S.press + h : Math.max(0, S.press - 0.5 * h);
    if (T > S.stats.maxT) S.stats.maxT = T;
    // ---- what the fish is doing
    S.modeT -= h;
    let mul = 1, vmax = fp.cruise, zT = (fp.depth[0] + fp.depth[1]) / 2, turn = 1.6, want = away;
    S.wph += h * S.wsp; if (rnd(S) < h * 0.3) S.wsp = 0.3 + rnd(S) * 0.9;
    if (S.mode !== "beaten" && S.mode !== "jump" && S.stam < 0.12) { setMode(S, "beaten", 0); S.ev.push({ k: "beaten" }); }
    if (S.mode !== "tele" && S.mode !== "jump" && S.mode !== "dig" && S.mode !== "run" && S.mode !== "beaten") S.sigT -= h;   // (horsed or not, it does its move on time)
    switch (S.mode) {
      case "surge":
        mul = 1.55; vmax = fp.burst * 0.85; want = away + Math.sin(S.wph) * 0.4; turn = 2.4;
        if (S.modeT <= 0) { setMode(S, "pull", 0); S.bolt = false; }
        break;
      case "pull":
        want = away + Math.sin(S.wph) * 1.1 + Math.sin(S.wph * 2.3 + 1) * 0.35;
        if (S.sig && S.stam > 0.15) {
          if (S.sigT <= 0) {
            setMode(S, "tele", TELE); S.teleFor = S.sig; S.ev.push({ k: "tele", sig: S.sig });
            if (S.sig === "run") S.runDir = away + (rnd(S) - 0.5) * 1.2;
            if (S.sig === "dig") S.sigDir = S.rockSide || (rnd(S) < 0.5 ? -1 : 1);
            break;
          }
        }
        if (fp.charge && S.stam > 0.3 && S.line > 9 && S.t > S.chargeOK && rnd(S) < h * fp.charge) { setMode(S, "charge", 1.6 + rnd(S) * 1.2); S.stats.charges++; S.ev.push({ k: "charge" }); }
        // horsed (held far over the band) it panics and bolts
        if (S.press > 0.5 && S.stam > 0.25) { setMode(S, "surge", 1.0 + rnd(S) * 0.5); S.press = 0; S.bolt = true; S.ev.push({ k: "bolt" }); }
        break;
      case "tele":           // the fair warning: its body shows what is coming
        mul = 0.8;
        if (S.teleFor === "jump") { zT = -0.2; mul = 1.15; vmax = fp.burst * 0.7; }
        else if (S.teleFor === "run") { want = S.runDir; turn = 6; }
        else if (S.teleFor === "dig") { want = Math.atan2(ly * S.sigDir, lx * S.sigDir); turn = 5; zT = S.bottom; }
        if (S.modeT <= 0) {
          if (S.teleFor === "jump") { setMode(S, "jump", 0); S.airT = range(S, fp.air || [0.8, 1]); S.air = 0; S.hop = range(S, fp.hop || [1.5, 2]); S.thr = 0; S.fz = 0; S.stats.jumps++; S.ev.push({ k: "jump" }); }
          else if (S.teleFor === "run") { setMode(S, "run", range(S, fp.runLen || [4, 6])); S.stats.runs++; S.ev.push({ k: "run" }); }
          else { setMode(S, "dig", range(S, fp.digLen || [2.5, 3.5])); S.dig = 0; S.stats.digs++; S.ev.push({ k: "dig", dir: S.sigDir }); }
        }
        break;
      case "run":
        mul = 1.8; vmax = fp.burst * (0.6 + 0.4 * S.stam); want = S.runDir + Math.sin(S.wph * 1.7) * 0.15; turn = 3; zT = fp.depth[0] + 1;
        if (S.modeT <= 0) endSig(S);
        break;
      case "dig": {
        want = Math.atan2(ly * S.sigDir, lx * S.sigDir) + 0.3 * S.sigDir; turn = 4; zT = S.bottom; mul = S.inRocks ? 0.6 : 1.1; vmax = S.inRocks ? 0.6 : fp.burst * 0.6;
        const opp = Math.max(0, -side * S.sigDir), same = Math.max(0, side * S.sigDir), grip = clamp(T / 0.5, 0, 1.2);
        if (!S.inRocks) {
          S.dig += h / 2.2 * (1 + 0.8 * same - 2.4 * opp * grip);
          if (S.dig >= 1) { S.inRocks = true; S.dig = 1; S.ev.push({ k: "rocks" }); }
          if (S.dig < 0) S.dig = 0;
          if (S.modeT <= 0 || (S.dig <= 0 && S.modeT < 1.6)) { S.ev.push({ k: "free" }); endSig(S); }
        } else {
          S.scuff += h * (0.34 + 0.25 * T);
          S.dig -= h / 2.2 * 1.6 * opp * grip;
          if (S.dig < 0.7) { S.inRocks = false; S.dig = 0; S.ev.push({ k: "free" }); endSig(S); }
          if (S.scuff >= 1) lost(S, "reef");
        }
        break;
      }
      case "jump": {        // in the air: no swimming, a tight line throws the hook; bow to it (rod down, stop winding)
        S.air += h;
        const tau = S.air / S.airT;
        S.fz = -S.hop * Math.sin(Math.PI * Math.min(1, tau));
        const shock = T * (0.4 + 1.2 * S.rod) + reel * 0.25;
        if (shock > 0.32) S.thr += (shock - 0.32) * h * 8;
        if (S.thr > 0.2) { lost(S, "thrown"); return; }
        if (tau >= 1) { S.fz = 0.2; S.stam = Math.max(0, S.stam - 0.05); S.ev.push({ k: "splash" });
          if (rnd(S) < 0.35 && S.stam > 0.25) { setMode(S, "tele", TELE * 0.8); S.teleFor = "jump"; S.ev.push({ k: "tele", sig: "jump" }); } else endSig(S); }
        break;
      }
      case "charge":        // it turns and swims at the boat: wind the slack, fast
        want = away + Math.PI + Math.sin(S.wph) * 0.3; mul = 0.8; vmax = Math.min(fp.cruise, 2.6); turn = 3;
        if (S.modeT <= 0) { setMode(S, "pull", 0); S.chargeOK = S.t + 6; }
        break;
      case "beaten":
        mul = 0.15; vmax = 1.2; zT = 0; want = away + Math.sin(S.wph * 0.5) * 1.5; turn = 0.8;
        if (S.stam > 0.28) { setMode(S, "pull", 0); S.ev.push({ k: "recover" }); }
        break;
    }
    if (S.phase === "lost") return;
    // turn toward where it wants to go (side pressure turns its head too)
    S.head += clamp(ang(want - S.head), -turn * h, turn * h);
    if (side && T > 0.1 && S.mode !== "jump") { const lat = Math.atan2(ly * Math.sign(side), lx * Math.sign(side)); S.head += clamp(ang(lat - S.head), -1, 1) * Math.abs(side) * T * 0.9 * h; }
    // ---- its motion: an overdamped swimmer (velocity follows the net force), the line pulling it to the rod tip
    const MOB = S.mode === "run" ? 20 : 8;        // (running, it overpowers the drag at its full speed)
    if (S.mode !== "jump") {
      // head shakes, worse when it is horsed (held far over the band)
      const shake = 1 + fp.shake * (1 + 3.5 * Math.max(0, T - 0.6)) * Math.sin(S.t * TAU * 2.7 + S.ph) * (0.6 + 0.4 * Math.sin(S.t * TAU * 0.37));
      const F = fp.power * (S.mode === "run" ? 0.55 + 0.45 * S.stam : 0.25 + 0.75 * S.stam) * mul * shake;     // (a run comes from its reserves)
      let dz = clamp((zT - S.fz) / 2.5, -1, 1) * 0.7; const dx = Math.cos(S.head), dy = Math.sin(S.head), dn = Math.hypot(1, dz);
      const wgt = S.mode === "beaten" ? fp.weight : fp.weight * 0.2;
      let vx = MOB * ((F * dx) / dn - T * rx + side * T * 0.6 * lx), vy = MOB * ((F * dy) / dn - T * ry + side * T * 0.6 * ly), vz = MOB * ((F * dz) / dn - T * rz + wgt);
      const sp = Math.hypot(vx, vy, vz), cap = S.mode === "charge" ? vmax : Math.max(vmax, 4.5);
      if (sp > cap) { vx *= cap / sp; vy *= cap / sp; vz *= cap / sp; }
      const k = Math.min(1, h * 12);
      S.vx += (vx - S.vx) * k; S.vy += (vy - S.vy) * k; S.vz += (vz - S.vz) * k;
    } else { const sp = fp.burst * 0.35; S.vx = Math.cos(S.head) * sp - T * rx * 2; S.vy = Math.sin(S.head) * sp - T * ry * 2; S.vz = 0; }
    S.fx += (S.vx - bvx) * h; S.fy += (S.vy - bvy) * h;
    if (S.mode !== "jump") { S.fz = clamp(S.fz + S.vz * h, 0, S.bottom); }
    // ---- the spool: past the drag it slips and pays out (cranking adds your hand to the drag, but a hand on the
    //      handle can't hold the spool past handMax: the reel's frame gives first)
    S.D = Math.max(S.drag, Math.min(tk.handMax * tk.strength, S.drag + tk.crankLoad * reel));
    S.slip = T > S.D ? (T - S.D) * tk.slip : 0;
    S.line += S.slip * h;
    if (S.line > S.stats.maxLine) S.stats.maxLine = S.line;
    if (S.line > tk.spool) { S.line = tk.spool; lost(S, "spooled"); return; }
    // ---- the reel: under load it all but stalls (lift the rod to gain line, wind on the way down), and while the
    //      spool slips the handle only turns the slipping spool
    S.reelV = tk.reelMax * reel * (1 - tk.stallK * Math.min(1, T / tk.stallT)) * (T > S.D * 0.95 ? 0.1 : 1);
    S.line = Math.max(1.2, S.line - S.reelV * h);
    // ---- the line's limits
    const strength = tk.strength * (1 - 0.5 * S.scuff);
    if (T > strength) { S.overT += h; if (S.overT > OVER_MAX) { lost(S, S.scuff > 0.3 ? "reef" : "break"); return; } } else S.overT = Math.max(0, S.overT - 2 * h);
    if (T < 0.03) S.slackT += h * (S.land.on ? 0.3 : S.mode === "jump" ? 0.5 : 1); else S.slackT = Math.max(0, S.slackT - 1.2 * h);
    if (S.slackT > SLACK_MAX * (0.6 + 0.4 * S.hookQ)) { lost(S, "slack"); return; }
    // ---- tiring: work in the band wears it down; below it, it rests
    if (T >= BAND[0] && T <= BAND[1]) S.stats.inBand += h;
    if (S.mode !== "jump") {
      // (dragged far over the band it isn't working harder; being hauled backwards through the water under load, the
      //  pump's gain, wears it down far faster than holding it where it is: tk.haulK)
      const inV = T > BAND[0] ? Math.max(0, -(S.vx * rx + S.vy * ry + S.vz * rz)) : 0;
      const work = (T < BAND[0] ? T * 0.3 : Math.min(T, BAND[1])) * (tk.holdK + tk.haulK * Math.min(1, inV / tk.haulV));
      const lateralWork = Math.abs(side) > 0.3 && T > 0.2 ? 1.25 : 1;
      const modeK = S.mode === "run" ? 0.6 : S.mode === "dig" ? 1.2 : S.mode === "surge" ? (S.bolt ? 0.7 : 1.3) : 1;     // (a bolt from being horsed tires it less than steady work)
      S.stam -= (work / (fp.stam * 0.5)) * h * modeK * lateralWork;
      if (T < 0.15) S.stam += fp.recov * h * (1 - S.stam);
      S.stam = clamp(S.stam, 0, 1);
    }
    if (S.t > MAX_T) { lost(S, "worn"); return; }
    // ---- the landing: beaten and close to the boat
    const hd = Math.hypot(S.fx, S.fy);
    if (!S.land.on && S.mode === "beaten" && hd < tk.rodLen + 3 && S.fz < 1.4) { S.land.on = true; S.land.t = 0; S.land.wait = 0; S.land.ph = rnd(S) * TAU; S.ev.push({ k: "land", method: S.method }); }
    if (S.land.on) {
      const L = S.land; L.t += h; L.wait += h;
      // it swims in and out along the hull: closest (c = 1) is the moment to strike with the net or the gaff
      L.c = 0.5 + 0.5 * Math.sin(L.t * (S.method === "gaff" ? 2.6 : 2.1) + L.ph);
      L.win = L.c > 1 - LAND_W[S.method] && (S.method !== "swing" || S.rod > 0.35);
      S.fz = Math.max(0, S.fz - h * 1.5);
      if (act) {
        if (L.win) { S.phase = "landed"; S.ev.push({ k: "landed", method: S.method }); return; }
        S.stats.misses++; S.ev.push({ k: "miss", method: S.method });
        L.on = false; S.stam = Math.min(1, S.stam + 0.22); setMode(S, "surge", 1.1); S.bolt = false;
      } else if (S.mode !== "beaten" || hd > tk.rodLen + 6) { L.on = false; S.ev.push({ k: "away" }); }
    }
  }
  function endSig(S) { setMode(S, "pull", 0); S.sigT = S.fp.sigEvery ? S.fp.sigEvery[0] + (S.fp.sigEvery[1] - S.fp.sigEvery[0]) * rnd(S) : 0; S.teleFor = null; S.inRocks = false; }

  // ---------------------------------------------------------------- the bite (also pure)
  // A plan for how this fish takes the bait: taps (nibbles: strike now and it spits it), the window to strike, and
  // whether it hooks itself if you don't.
  //   tap:  a few quick taps, then the pull: strike on the pull
  //   slam: hits at once, hard: strike at once
  //   take: picks it up and moves off; wait for the line to come tight, then strike (too early pulls it from its mouth)
  //   run:  takes it and runs: strike while the line pours off
  function bitePlan(kind, seed) {
    const S = { rs: (seed | 0) || 7 }, taps = [];
    let open, close, self = 0;
    if (kind === "tap") { let t = 0.25 + rnd(S) * 0.35; const n = 2 + ((rnd(S) * 3) | 0); for (let i = 0; i < n; i++) { taps.push(t); t += 0.32 + rnd(S) * 0.5; } open = t + 0.1; close = open + 0.62; }
    else if (kind === "slam") { open = 0; close = 0.7; self = 0.3; }
    else if (kind === "take") { taps.push(0); open = 1.3 + rnd(S) * 0.9; close = open + 1.0; }
    else { open = 0.05; close = 1.35; self = 0.45; }
    return { kind, taps, open, close, self, end: close + 0.25, roll: rnd(S) };
  }
  // strike at time t into a plan: hook (with a quality 0.4..1 by how well timed), early (spooked), late (dropped)
  function strike(plan, t) {
    if (t < plan.open) return { res: "early", q: 0 };
    if (t > plan.close) return { res: "late", q: 0 };
    const mid = (plan.open + plan.close) / 2, hw = (plan.close - plan.open) / 2;
    return { res: "hook", q: clamp(1 - (Math.abs(t - mid) / hw) * 0.6, 0.4, 1) };
  }
  // no strike at all: some fish hook themselves (poorly)
  const selfHook = (plan) => plan.roll < plan.self;

  const core = { BAND, TACKLE, BUMP, BUMP_T, TELE, SLACK_MAX, LAND_W, H, landMethod, create, step, clone, lateral, bitePlan, strike, selfHook };
  if (typeof module !== "undefined" && module.exports) module.exports = core;
  if (typeof window === "undefined") return;

  // ================================================================ the browser: the rod in your hands
  // Desktop: aim with the mouse and hold the left button (or Space) to cast: the marker runs out along your aim and
  // back; let go when it is on the water you want. With a line out: hold the button or Space (or roll the wheel) to
  // reel, W/S lift and drop the rod (pump; W alone twitches a lure), A/D side pressure, Q/E the drag before the cast
  // (in the fight E is the bump), F strike / net / gaff, hold R and Nalu chases. The reel is ignored for the first
  // 0.6 s of a fight and until you let go of it after the strike. Touch ("sr_fight"): the stick is the rod (up lifts,
  // sideways is side pressure, a flick up twitches), the crank wheel reels, the drag slider before the fight and BUMP
  // in it, STRIKE, then NET / GAFF / SWING and CHASE when they apply. Casting on touch: hold the water.
  const PX_M = 8, MIN_CAST = 6, MAX_CAST = 30, M_PER_FM = 1.83, RETRIEVE = 1.25;
  const FS = () => window.SRFish, BT = () => window.SRBoat;
  const A = {
    mode: "idle",          // idle | charge | cast | wait | bite | fight | card
    drag: 0.55, hints: 0, log: [], seen: {},
    aim: { x: 0, y: 0 }, charge: null, lure: null, lineOut: 0, bite: null, F: null, fish: null, fightT: 0, card: null,
    in: { reel: 0, rod: 0.45, side: 0, chase: false }, act: false, bump: 0, mouse: null, mouseReel: false, wheel: 0, crankF: 0,
    rigSide: 1, nod: 0, msg: null, said: {}, reelHeld: false, tele: null,
  };
  const busy = () => A.mode !== "idle" && A.mode !== "charge";
  A.busy = () => A.mode !== "idle";      // (for the boat's HUD: anything but idle hands)
  const say = (text, sub, d) => { A.msg = { text, sub: sub || "", t0: SR.time, d: d || 2.6 }; };
  const hint = (key, text, n) => { const c = A.said[key] || 0; if (c >= (n || 2)) return; A.said[key] = c + 1; say(text, "", 3.2); };
  const sfx = (k) => window.Ambience && Ambience.sfx && Ambience.sfx(k);
  const vib = (ms) => { if (window.SRTouch) SRTouch.buzz(ms); };

  // ---------------------------------------------------------------- touch
  // The layouts themselves ("sr_sail", "sr_fight") are js/sr_touch.js's; it reads the angler through SRAngle.touch
  // and writes the crank into TouchPad.axes.crank = { turn (signed radians since the last frame), vel, active }.
  const landWith = () => (A.mode === "fight" && A.F && A.F.land.on ? A.F.method : null);
  function setDrag(v) {            // (before the fight only: in it, the bump)
    if (A.mode === "fight") return false;
    A.drag = clamp(Math.round(v * 100) / 100, 0.1, 1.0); return true;
  }
  const bump = () => { if (A.mode === "fight" && A.F) { A.bump = 1; return true; } return false; };
  const dragNow = () => (A.mode === "fight" && A.F ? A.F.drag : A.drag);

  // ---------------------------------------------------------------- where the rod tip is
  function tipG(S) {
    const B = S.boat, t = B && B.tip;
    if (t) return { x: t.gx, y: t.gy, ax: t.x, ay: t.y };
    return { x: B.x, y: B.y, ax: B.x, ay: B.y - 20 };
  }
  const markerF = (t) => 0.5 - 0.5 * Math.cos((Math.PI * t) / 1.05);      // the power marker: out and back, slow at each end

  // ---------------------------------------------------------------- input
  function gather(S, dt) {
    const k = S.keys, P = window.TouchPad;
    let reel = k.Space || A.mouseReel ? 1 : 0;
    A.wheel *= Math.exp(-dt * 5); reel = Math.max(reel, Math.min(1, A.wheel));
    const cr = P && P.axes && P.axes.crank;
    if (cr) { const rate = cr.turn / Math.max(1e-3, dt); cr.turn = 0; A.crankF += (rate - A.crankF) * Math.min(1, dt * 9); if (!cr.active) A.crankF *= Math.exp(-dt * 10); reel = Math.max(reel, clamp(A.crankF / (Math.PI * 2 * 1.4), 0, 1)); }      // (winding backwards gives nothing back: the reel's anti-reverse)
    let rod = k.KeyW || k.ArrowUp ? 1 : k.KeyS || k.ArrowDown ? 0 : 0.45;
    let side = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    const st = P && P.axes && P.axes.stick;
    if (st && st.active && P.cur === "sr_fight") {
      const y = st.y * st.mag, x = st.x * st.mag;
      if (st.mag > 0.15) rod = clamp(0.45 - y * 0.62, 0, 1);
      side = Math.abs(x) > 0.28 ? clamp(x * 1.3, -1, 1) : 0;
      if (A.mode === "wait" && y < -0.6 && !A.flick) { A.flick = true; twitch(S); } else if (y > -0.3) A.flick = false;
    }
    // the strike: whatever was reeling the lure in is still down; it does nothing until it's let go (and never in the
    // first 0.6 s), so the hook-set surge doesn't meet a locked spool
    if (A.mode === "fight") { if (reel < 0.05) A.reelHeld = false; if (A.fightT < 0.6 || A.reelHeld) reel = 0; }
    A.in.reel = reel; A.in.rod = rod; A.in.side = side; A.in.chase = !!k.KeyR;
  }
  function key(code, down, repeat, S) {
    const m = A.mode;
    if (m === "card") { if (down && !repeat && (code === "KeyF" || code === "Space" || code === "Enter" || code === "KeyE") && S.time - A.card.t0 > 0.6) closeCard(S); return code !== "Escape" && code !== "KeyM"; }
    if (code === "KeyQ" || code === "KeyE") { if (down && !repeat) { if (m === "fight") { if (code === "KeyE") bump(); } else { setDrag(A.drag + (code === "KeyE" ? 0.05 : -0.05)); say(`Drag ${Math.round(A.drag * 100)}%`, "", 1.2); } } return true; }
    if (code === "Space") {
      if (down && !repeat && m === "idle") startCharge(S, A.mouse ? A.mouse.x + S.cam.x : null, A.mouse ? A.mouse.y + S.cam.y : null, "space");
      if (!down && m === "charge" && A.charge.pid === "space") releaseCast(S);
      return true;
    }
    if (m === "idle" || m === "charge") return false;        // (the boat keeps her keys)
    if (code === "KeyF") { if (down && !repeat) A.act = true; return true; }
    if (code === "KeyW" || code === "ArrowUp") { if (down && !repeat && m === "wait") twitch(S); return true; }
    if (code === "KeyS" || code === "ArrowDown") return true;
    if (code === "KeyR") return true;
    if (m === "fight" && (code === "KeyA" || code === "KeyD" || code === "ArrowLeft" || code === "ArrowRight")) return true;
    return false;
  }
  function pointer(type, p, e, S) {
    if (p.kind === "mouse") A.mouse = { x: p.x, y: p.y, t: S.time };
    if (type === "down") {
      if (A.mode === "card") { if (S.time - A.card.t0 > 0.6) closeCard(S); return true; }
      if (p.stick || p.edge) return false;
      if (p.kind === "mouse" && p.button !== 0) return false;
      if (A.mode === "idle") { startCharge(S, p.x + S.cam.x, p.y + S.cam.y, p.id); return true; }
      if (p.kind === "mouse") { A.mouseReel = true; return true; }
      return false;
    }
    if (type === "move") { if (A.mode === "charge" && A.charge.pid === p.id) { A.aim.x = p.x + S.cam.x; A.aim.y = p.y + S.cam.y; } return false; }
    if (type === "up" || type === "cancel") {
      if (p.kind === "mouse") A.mouseReel = false;
      if (A.mode === "charge" && A.charge.pid === p.id) { if (type === "cancel") cancelCharge(); else releaseCast(S); return true; }
    }
    return false;
  }
  // every key and button let go (the menu opened, the window lost focus): a cast being charged is put down, the reel stops
  function cancelCharge() { if (A.mode === "charge") { A.mode = "idle"; A.charge = null; } }
  function release() { cancelCharge(); A.mouseReel = false; A.wheel = 0; A.crankF = 0; }
  function wheel(e, S) { if (busy()) { A.wheel = Math.min(1.4, A.wheel + Math.min(0.5, Math.abs(e.deltaY) / 160)); return true; } return false; }

  // ---------------------------------------------------------------- the cast
  function startCharge(S, wx, wy, pid) {
    const B = S.boat, tip = tipG(S);
    if (wx === null || wx === undefined) { const a = B.h + (B.rodSide >= 0 ? 1 : -1) * Math.PI / 2; wx = tip.x + Math.cos(a) * 160; wy = tip.y + Math.sin(a) * 160; }
    A.aim.x = wx; A.aim.y = wy; A.mode = "charge"; A.charge = { t: 0, pid };
    hint("cast", S.TOUCH ? "Let go when the marker reaches the water you want" : "Let go when the marker is where you want the lure", 2);
  }
  function releaseCast(S) {
    const tip = tipG(S), W = window.SRWorld, f = markerF(A.charge.t);
    const dir = Math.atan2(A.aim.y - tip.y, A.aim.x - tip.x);
    let dist = MIN_CAST + f * (MAX_CAST - MIN_CAST);
    const sc = (f > 0.93 ? 0.1 : 0.04) * dist * (Math.random() - 0.5) * 2, nx = -Math.sin(dir), ny = Math.cos(dir);
    let lx, ly;
    for (let k = 0; k < 12; k++) {     // (a cast onto rock or sand drops short, into the water)
      lx = tip.x + Math.cos(dir) * dist * PX_M + nx * sc * PX_M; ly = tip.y + Math.sin(dir) * dist * PX_M + ny * sc * PX_M;
      if (!W || (!W.blocked(lx, ly, 0.05))) break;
      dist *= 0.85;
    }
    A.lure = { sx: tip.ax, sy: tip.ay, x: lx, y: ly, ex: lx, ey: ly, t: 0, T: 0.28 + dist * 0.017, z: 0, hz: 10 + dist * 0.9, vx: 0, vy: 0, px: lx, py: ly, speed: 0, twitch: 0, twitchT: 9, still: 0, pause: 9, moved: false, dart: 0, ring: 0 };
    A.mode = "cast"; A.castT = 0; A.charge = null;
    sfx("sr_cast");
  }
  function twitch(S) {
    const L = A.lure; if (!L || A.mode !== "wait") return;
    L.dart = 0.16; L.twitch = 1; L.twitchT = 0; A.nod = 0.6;
    FS() && FS().ring(L.x, L.y, 2, 0.4);
  }
  function reelIn(S, quiet) {
    A.mode = "idle"; A.lure = null; A.bite = null; A.lineOut = 0;
    if (!quiet) say("Reeled in", "", 1.2);
  }

  // ---------------------------------------------------------------- waiting, working the lure
  function updCast(S, dt) {
    const L = A.lure; L.t += dt;
    const u = Math.min(1, L.t / L.T);
    const tip = tipG(S);
    L.x = L.sx + (L.ex - L.sx) * u; L.y = L.sy + (L.ey - L.sy) * u + (tip.y - tip.ay) * u; L.h = Math.sin(Math.PI * u) * L.hz + (1 - u) * (tip.y - tip.ay);
    if (u >= 1) {
      L.x = L.ex; L.y = L.ey; L.h = 0; L.px = L.x; L.py = L.y;
      A.mode = "wait"; A.lineOut = Math.hypot(L.x - tip.x, L.y - tip.y) / PX_M + 1;
      sfx("sr_plop");
      const F = FS(); if (F) { F.splash(L.x, L.y, 0.25); F.lureSplashAt = { x: L.x, y: L.y }; }
      A.splashPending = { x: L.x, y: L.y };
      hint("wait", S.TOUCH ? "Crank to swim the lure, flick the stick up to twitch it" : "Hold to reel the lure in; W twitches it. Watch for a follower", 2);
    }
  }
  function updWait(S, dt) {
    const L = A.lure, tip = tipG(S), W = window.SRWorld;
    const bottom = Math.max(0.3, W.waterDepth(L.x, L.y) * M_PER_FM);
    L.maxZ = Math.max(0.2, Math.min(4.5, bottom - 0.3));
    if (L.z < L.maxZ) L.z = Math.min(L.maxZ, L.z + 0.5 * dt); else L.z = Math.max(L.maxZ, L.z - dt);
    const r = A.in.reel * RETRIEVE + (L.dart > 0 ? 6 : 0);      // (a steady retrieve swims it at about a metre a second: what the sight feeders like)
    if (L.dart > 0) L.dart -= dt;
    A.lineOut = Math.max(0, A.lineOut - r * dt);
    let dx = tip.x - L.x, dy = tip.y - L.y; const d = Math.hypot(dx, dy) / PX_M;
    if (d > A.lineOut && d > 0.01) { const k = (d - A.lineOut) * PX_M; L.x += (dx / (d * PX_M)) * k; L.y += (dy / (d * PX_M)) * k; L.z = Math.max(0, L.z - (d - A.lineOut) * 0.35); }
    if (W.isLand(L.x, L.y)) { L.x = L.px; L.y = L.py; }
    L.vx = (L.x - L.px) / Math.max(1e-3, dt); L.vy = (L.y - L.py) / Math.max(1e-3, dt); L.px = L.x; L.py = L.y;
    const spd = Math.hypot(L.vx, L.vy) / PX_M; L.speed += (spd - L.speed) * Math.min(1, dt * 8);
    if (L.speed < 0.12) { L.still += dt; if (L.moved) L.pause += dt; } else { L.still = 0; L.pause = 0; L.moved = true; }
    L.twitch = Math.max(0, L.twitch - dt * 1.6); L.twitchT += dt;
    L.ring -= dt; if (L.ring <= 0 && L.z < 0.6) { L.ring = 1.6; FS() && FS().ring(L.x, L.y, 1.5, 0.6); }
    if (A.act) twitch(S);         // (a strike with nothing on is a sharp twitch)
    if (A.lineOut < 2.2) reelIn(S, true);
  }
  // ---------------------------------------------------------------- the bite
  function bite(f) {
    if (A.mode !== "wait" || !A.lure) return false;
    A.mode = "bite"; A.bite = { fish: f, plan: core.bitePlan(f.sp.bite, (Math.random() * 2e9) | 0), t: 0, ti: 0, load: 0 };
    return true;
  }
  function updBite(S, dt) {
    const b = A.bite, L = A.lure, P = b.plan, tip = tipG(S); b.t += dt;
    while (b.ti < P.taps.length && b.t >= P.taps[b.ti]) { b.ti++; A.nod = 1; sfx("sr_tick"); vib(12); FS() && FS().ring(L.x, L.y, 1.5, 0.35); }
    if (b.t >= P.open) {
      if (b.load === 0) { sfx(P.kind === "run" || P.kind === "slam" ? "sr_jump" : "sr_tick"); vib(30); if (P.kind === "slam" || P.kind === "run") FS() && FS().splash(L.x, L.y, 0.5); hint("strike", S.TOUCH ? "STRIKE!" : "Strike! (F)", 3); }
      b.load = Math.min(1, b.load + dt / 0.25);
      // the line moves off: it has the bait and goes
      const away = Math.atan2(L.y - tip.y, L.x - tip.x) + Math.sin(b.t * 1.7) * 0.4, sp = P.kind === "run" ? 3.5 : P.kind === "slam" ? 2 : P.kind === "take" ? 0.7 : 1.1;
      L.x += Math.cos(away) * sp * PX_M * dt; L.y += Math.sin(away) * sp * PX_M * dt; A.lineOut += sp * dt;
    } else if (P.kind === "take" && b.t > 0.2) { const away = Math.atan2(L.y - tip.y, L.x - tip.x) + 0.8; L.x += Math.cos(away) * 0.35 * PX_M * dt; L.y += Math.sin(away) * 0.35 * PX_M * dt; }
    if (A.act) {
      const r = core.strike(P, b.t);
      sfx("sr_strike"); A.nod = 1.2; vib(r.res === "hook" ? 45 : 15);
      if (r.res === "hook") return startFight(S, r.q);
      FS() && FS().release(b.fish, "spook");
      A.bite = null; A.mode = "wait"; say(r.res === "early" ? "Too soon: it spat it out" : "Too late", "", 2);
      return;
    }
    if (b.t > P.close) {
      if (core.selfHook(P)) { say("It hooked itself!", "", 2); return startFight(S, 0.45); }
      FS() && FS().release(b.fish, "drop"); A.bite = null; A.mode = "wait"; say("It let go", "", 1.8);
    }
  }
  // ---------------------------------------------------------------- the fight
  function startFight(S, q) {
    const f = A.bite.fish, sp = f.sp, tip = tipG(S), W = window.SRWorld, Fm = FS();
    const rx = (f.x - tip.x) / PX_M, ry = (f.y - tip.y) / PX_M, hd = Math.hypot(rx, ry), z = Math.max(0.2, f.z);
    const bottom = Math.max(1.5, W.waterDepth(f.x, f.y) * M_PER_FM);
    // where the rocks are (the digger goes for them): the nearest rock, or the reef crest
    let rockSide = 0;
    if (sp.fight.sig === "dig") {
      const tmp = { fx: rx || 0.01, fy: ry, latSign: 1, sigDir: 1, rockSide: 0 }, [lx, ly] = core.lateral(tmp);
      let best = null, bd = 260;
      for (const R of W.rocks) { const d = Math.hypot(R.x - f.x, R.y - f.y); if (d < bd) { bd = d; best = R; } }
      const tx = best ? best.x - f.x : 0, ty = best ? best.y - f.y : W.reefY(f.x) - f.y;
      rockSide = (tx * lx + ty * ly) >= 0 ? 1 : -1;
    }
    A.F = core.create(sp.fight, { seed: (Math.random() * 2e9) | 0, kg: f.kg, avgKg: Fm.avgKg(sp), drag: A.drag, line: Math.max(4, Math.hypot(hd, z) + 0.5), dir: Math.atan2(ry, rx), depth: z, bottom, rockSide, hookQ: q });
    Fm.hook(f); A.fish = f; A.bite = null; A.mode = "fight"; A.fightT = 0; A.reelHeld = true; A.tele = null; A.seenNow = !!A.seen[sp.id];
    say("Fish on!", "", 1.6); vib(60);
    hint("fight", S.TOUCH ? "Crank while the needle is low, ease off in the red. Stick up lifts: pump and wind" : "Reel while the needle is low, ease off in the red. W lifts: pump and wind", 3);
  }
  const LOST = { break: "The line broke", spooled: "It took all your line", slack: "Slack line: the hook fell out", thrown: "It threw the hook in the air", reef: "The line parted on the reef", worn: "The hook wore free" };
  function updFight(S, dt) {
    const B = S.boat, f = A.fish;
    A.fightT += dt;
    const I = { reel: A.in.reel, rod: A.in.rod, side: A.in.side, bump: A.bump, act: A.act, boat: { vx: B.vx / PX_M, vy: B.vy / PX_M } };
    A.F = core.step(A.F, I, dt);
    const F = A.F, tip = tipG(S), Fm = FS();
    const fx = tip.x + F.fx * PX_M, fy = tip.y + F.fy * PX_M;
    // what its body shows: where it's turning (the curl of a run or a dig telegraph)
    let teleDir = 0;
    if (F.mode === "tele") {
      const tmp = { fx: F.fx, fy: F.fy, latSign: F.latSign, sigDir: F.sigDir, rockSide: F.rockSide }, [lx, ly] = core.lateral(tmp);
      const want = F.teleFor === "run" ? F.runDir : F.teleFor === "dig" ? Math.atan2(ly * tmp.sigDir, lx * tmp.sigDir) : F.head;
      teleDir = Math.sign(ang(want - F.head)) || 1;
    }
    f.fight = { x: fx, y: fy, z: Math.max(0, F.fz), zAir: F.fz, airborne: F.mode === "jump" && F.fz < -0.05, head: F.head, mode: F.mode, tele: F.mode === "tele" ? F.teleFor : null, teleDir, beaten: F.mode === "beaten" || F.land.on, T: F.Tv };
    if (!A.seen[f.sp.id] && (F.fz < 1.1 || F.mode === "jump")) A.seen[f.sp.id] = true;
    if (F.fz < 1.1 || F.mode === "jump") A.seenNow = true;
    for (const e of F.ev) event(S, e, fx, fy, f);
    SR.pause.qte = !!F.land.on;
    if (F.phase === "landed") return landed(S);
    if (F.phase === "lost") return lostIt(S, F.why);
    // the helm: Nalu holds her steady, or chases the fish when you call for it
    const bearing = Math.atan2(fy - B.y, fx - B.x), chase = A.in.chase && !F.land.on;
    B.cmd = { steer: chase ? clamp(ang(bearing - B.h) * 1.8, -1, 1) : 0, trim: chase ? "auto" : "spill", scull: chase ? 16 : 0, noStick: true };
  }
  function event(S, e, x, y, f) {
    const Fm = FS();
    switch (e.k) {
      case "tele": {
        // a warning that doesn't need the fish in sight: its own sound, a mark on the gauge (with the way to pull for a
        // dig), a buzz, and the line's entry into the water swinging toward the move
        sfx("sr_tele_" + e.sig); vib(e.sig === "run" ? [30, 30, 30, 30, 60] : e.sig === "dig" ? [70, 40, 25] : [20, 20, 45]);
        A.tele = { sig: e.sig, t0: S.time, dir: e.sig === "dig" ? -A.F.sigDir : 0 };
        if (e.sig === "jump") { Fm.ring(x, y, 4, 0.5); hint("bow", S.TOUCH ? "It's coming up! Drop the rod (stick down) as it jumps" : "It's coming up! Drop the rod (S) as it jumps", 2); }
        if (e.sig === "dig") hint("dig", S.TOUCH ? "It's turning for the rocks: push the stick the other way" : "It's turning for the rocks: pressure the other way (A/D)", 2);
        if (e.sig === "run") hint("run", S.TOUCH ? "It's turning to run: let it go, hold CHASE" : "It's turning to run: stop winding, hold R to chase", 2);
        break;
      }
      case "jump": sfx("sr_jump"); Fm.splash(x, y, 0.7); vib(25); break;
      case "splash": sfx("sr_reenter"); Fm.splash(x, y, 1.0); break;
      case "rocks": sfx("sr_scrape"); say("It's in the rocks!", "", 1.6); vib(40); break;
      case "free": break;
      case "charge": hint("charge", "It's swimming at you: wind!", 2); break;
      case "beaten": say("It's tiring", "", 1.6); break;
      case "land": say(e.method === "swing" ? "Swing it in!" : e.method === "net" ? "Net it!" : "Gaff it!", S.TOUCH ? "As it comes close" : "F as it comes close", 2.4); break;
      case "miss": sfx("sr_miss"); Fm.splash(x, y, 0.8); say("Missed! It's off again", "", 1.8); break;
      case "bump": sfx("sr_tick"); say(`Drag ${Math.round(e.drag * 100)}%`, "", 1); break;
      case "recover": say("It found its strength again", "", 1.6); break;
    }
  }
  function landed(S) {
    const F = A.F, f = A.fish, sp = f.sp, B = S.boat;
    sfx(F.method === "net" ? "sr_net" : F.method === "gaff" ? "sr_gaff" : "sr_land"); if (F.method !== "swing") setTimeout(() => sfx("sr_land"), 380);
    FS().splash(f.x, f.y, 0.6); vib(80);
    const cm = Math.round(Math.cbrt((f.kg * 1000) / (sp.lw || 0.015)));          // (weight-length: W = a L^3, g and cm)
    const first = !A.log.some((c) => c.sp === sp.id), best = A.log.filter((c) => c.sp === sp.id).reduce((m, c) => Math.max(m, c.kg), 0);
    A.card = { sp, kg: f.kg, cm, method: F.method, secs: A.fightT, t0: S.time, first, best: f.kg > best && !first };
    A.log.push({ sp: sp.id, kg: Math.round(f.kg * 10) / 10, t: Math.round(S.clock.t) }); if (A.log.length > 60) A.log.shift();
    B.creel = (B.creel || []).concat([{ fin: sp.art.F, body: sp.art.T[2] }]).slice(-6);
    FS().release(f, "landed");
    A.F = null; A.fish = null; A.lure = null; A.mode = "card"; A.msg = null; SR.pause.qte = false; B.cmd = null;
  }
  function lostIt(S, why) {
    const f = A.fish, B = S.boat;
    sfx(why === "break" || why === "reef" || why === "spooled" ? "sr_snap" : why === "thrown" ? "sr_reenter" : "sr_tick");
    vib(why === "break" || why === "reef" || why === "spooled" ? [50, 40, 90] : 20);
    FS().release(f, "spook");
    say(LOST[why] || "It got away", "", 2.6);
    A.F = null; A.fish = null; A.lure = null; A.mode = "idle"; SR.pause.qte = false; B.cmd = null;
  }
  function closeCard(S) { A.card = null; A.mode = "idle"; }

  // ---------------------------------------------------------------- per frame
  function update(dt, S) {
    const B = S.boat; if (!B || !window.SRWorld || !SRWorld.built) return;
    gather(S, dt);
    switch (A.mode) {
      case "charge": A.charge.t += dt; break;
      case "cast": updCast(S, dt); break;
      case "wait": updWait(S, dt); break;
      case "bite": updBite(S, dt); break;
      case "fight": updFight(S, dt); break;
    }
    A.nod = Math.max(0, A.nod - dt * 4);
    // the rod, for the boat's painter
    const tip = tipG(S);
    let rig = null;
    if (A.mode === "charge") rig = { aim: Math.atan2(A.aim.y - tip.y, A.aim.x - tip.x), lift: 0.95, bend: 0, out: false };
    else if (A.mode === "cast") { const u = Math.min(1, A.lure.t / 0.18); rig = { aim: Math.atan2(A.lure.ey - tip.y, A.lure.ex - tip.x), lift: 0.95 - u * 0.65, bend: (1 - u) * 0.2, out: true }; }
    else if (A.mode === "wait" || A.mode === "bite") { const L = A.lure, ld = A.bite ? A.bite.load : 0; rig = { aim: Math.atan2(L.y - tip.y, L.x - tip.x), lift: 0.3 + A.in.rod * 0.5 + (L.dart > 0 ? 0.3 : 0), bend: 0.06 + A.nod * 0.35 + ld * 0.55, out: true }; }
    else if (A.mode === "fight" && A.F) rig = { aim: Math.atan2(A.F.fy, A.F.fx), lift: A.F.rod, bend: Math.min(1.1, A.F.Tv * 1.05), out: true };
    if (rig) {
      const v = Math.sin(rig.aim - B.h); if (v > 0.2) A.rigSide = 1; else if (v < -0.2) A.rigSide = -1;
      rig.side = A.rigSide;
    }
    B.rig = rig;
    if (A.mode !== "fight") B.cmd = A.mode === "wait" || A.mode === "bite" || A.mode === "cast" ? { trim: "spill", noStick: true } : null;
    // the camera watches what you're watching
    const L = A.lure;
    S.camFocus = A.mode === "fight" && A.fish ? { x: A.fish.x, y: A.fish.y, k: 0.5 } : (A.mode === "wait" || A.mode === "bite") && L ? { x: L.x, y: L.y, k: 0.4 } : null;
    // the lure, for the fish to see and smell
    const Fm = FS();
    if (Fm) {
      if ((A.mode === "wait" || A.mode === "bite") && L) Fm.lure = { x: L.x, y: L.y, z: L.z, vx: L.vx, vy: L.vy, speed: L.speed, twitch: L.twitch, twitchT: L.twitchT, still: L.still, pause: L.pause, biteOK: A.mode === "wait", splash: A.splashPending || null };
      else Fm.lure = null;
      A.splashPending = null;
    }
    A.act = false; A.bump = 0;
  }

  // ---------------------------------------------------------------- drawing: the line, the lure, the aim
  const BO = () => PAL.R.bone;
  function plot(g, x, y, ox, oy) { g.fillRect(Math.round(x) - ox, Math.round(y) - oy, 1, 1); }
  function curve(g, x0, y0, x1, y1, sag, ox, oy, col, every) {
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    g.fillStyle = col;
    for (let i = 0; i <= n; i++) { if (every && i % every) continue; const q = i / n; plot(g, x0 + (x1 - x0) * q, y0 + (y1 - y0) * q + Math.sin(Math.PI * q) * sag, ox, oy); }
  }
  function draw(g, S) {
    const B = S.boat; if (!B || !B.tip) return;
    const ox = S.cam.ix, oy = S.cam.iy, t = S.time, tip = B.tip, FO = PAL.R.foam, WS = PAL.R.water_shallow, BR = PAL.R.brass, ST = PAL.R.steel;
    // the aim and the power marker
    if (A.mode === "charge" || (A.mode === "idle" && A.mouse && t - A.mouse.t < 2.5 && !S.TOUCH)) {
      const ax = A.mode === "charge" ? A.aim.x : A.mouse.x + S.cam.x, ay = A.mode === "charge" ? A.aim.y : A.mouse.y + S.cam.y;
      // the aim: a small cross of foam; while charging, the reach of the cast as dashes running out along it (the
      // ones the marker has passed lit gold) and the marker itself, a ring on the water where the lure will land
      g.fillStyle = PAL.css(FO[4]);
      for (const [dx, dy] of [[-4, 0], [-3, 0], [3, 0], [4, 0], [0, -3], [0, -2], [0, 2], [0, 3]]) plot(g, ax + dx, ay + dy * 0.7, ox, oy);
      if (A.mode === "charge") {
        const dir = Math.atan2(ay - tip.gy, ax - tip.gx), f = markerF(A.charge.t), d = (MIN_CAST + f * (MAX_CAST - MIN_CAST)) * PX_M;
        const cx = Math.cos(dir), sy = Math.sin(dir);
        for (let s = MIN_CAST * PX_M; s <= MAX_CAST * PX_M; s += 7) {
          g.fillStyle = PAL.css(s <= d ? PAL.R.sun[4] : FO[3]);
          plot(g, tip.gx + cx * s, tip.gy + sy * s, ox, oy); plot(g, tip.gx + cx * (s + 1), tip.gy + sy * (s + 1), ox, oy);
        }
        const mx = tip.gx + cx * d, my = tip.gy + sy * d, r = 4.5 + Math.sin(t * 10) * 0.5;
        g.fillStyle = PAL.css(PAL.R.sun[f > 0.93 ? 6 : 5]);
        for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; plot(g, mx + Math.cos(a) * r, my + Math.sin(a) * r * 0.6, ox, oy); }
        g.fillStyle = PAL.css(PAL.R.sun[3]);
        for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + t; plot(g, mx + Math.cos(a) * (r - 1.5), my + Math.sin(a) * (r - 1.5) * 0.6 + 0.5, ox, oy); }
        g.fillStyle = PAL.css(FO[4]); plot(g, mx, my, ox, oy);
      }
    }
    const L = A.lure;
    // the cast in flight: the lure arcing out, the line streaming after it
    if (A.mode === "cast" && L) {
      const lx = L.x, ly = L.y - L.h;
      curve(g, tip.x, tip.y, lx, ly, 3, ox, oy, PAL.css(BO()[4]), 1);
      g.fillStyle = PAL.css(BR[5]); plot(g, lx, ly, ox, oy); g.fillStyle = PAL.css(ST[3]); plot(g, lx + 1, ly, ox, oy);
    }
    // waiting: the line to the lure, sagging with the slack; the lure seen through the water
    if ((A.mode === "wait" || A.mode === "bite") && L) {
      const dpx = Math.hypot(L.x - tip.gx, L.y - tip.gy), slack = Math.max(0, A.lineOut * PX_M - dpx);
      const sag = Math.min(10, 1.5 + slack * 0.25 + (A.bite ? -A.bite.load * 1.5 : 0));
      curve(g, tip.x, tip.y, L.x, L.y, Math.max(0, sag), ox, oy, PAL.css(BO()[A.bite && A.bite.load > 0.5 ? 5 : 4]), 1);
      const vis = 1 - Math.min(1, L.z / 4);
      if (PAL.bayer(Math.round(L.x), Math.round(L.y)) + 0.5 < vis + 0.2) { g.fillStyle = PAL.css(L.z < 0.8 ? BR[5] : WS[3]); plot(g, L.x, L.y, ox, oy); if (L.twitch > 0.3) { g.fillStyle = PAL.css(ST[3]); plot(g, L.x - 1, L.y, ox, oy); } }
    }
    // the fight: the line from the tip to where it cuts the water, then down to the fish, fainter with depth
    if (A.mode === "fight" && A.F && A.fish) {
      const F = A.F, f = A.fish, fz = Math.max(0, F.fz), air = F.mode === "jump" && F.fz < 0;
      const fxw = f.x, fyw = f.y - (air ? -F.fz * PX_M : 0);
      const e = air ? 1 : clamp(0.35 + 0.6 * (1 - fz / 6), 0.3, 0.95);
      let ex = tip.gx + (f.x - tip.gx) * e, ey = tip.gy + (f.y - tip.gy) * e;
      // a warning: where the line cuts the water swings toward the move (the way it's turning; down for a jump's rise)
      if (F.mode === "tele" && f.fight) {
        const k = Math.min(1, (core.TELE - F.modeT) / 0.15), ll = Math.hypot(f.x - tip.gx, f.y - tip.gy) || 1, px = -(f.y - tip.gy) / ll, py = (f.x - tip.gx) / ll;
        const sw = F.teleFor === "jump" ? 0 : (f.fight.teleDir || 1) * 5 * k, jig = Math.sin(t * 40) * 0.8;
        ex += px * (sw + jig); ey += py * (sw + jig) + (F.teleFor === "jump" ? -2 * k : 0);
      }
      const taut = Math.min(1, F.Tv / 0.25), sag = (1 - taut) * Math.min(14, 3 + F.line * 0.3);
      curve(g, tip.x, tip.y, air ? fxw : ex, air ? fyw : ey, sag, ox, oy, PAL.css(BO()[taut > 0.8 ? 5 : 4]), 1);
      if (!air) {
        // under the water: dashes of pale line (foam-light near the top, bone deeper: never the water's own colours),
        // dithered thinner toward the fish and with its depth, but always reaching it
        const n = Math.ceil(Math.hypot(f.x - ex, f.y - ey)), C1 = PAL.css(FO[3]), C2 = PAL.css(BO()[3]);
        for (let i = 0; i <= n; i++) { const q = i / n; if ((i & 3) === 3 || PAL.bayer(i, (t * 4) | 0) + 0.5 > 1.0 - q * 0.35 - Math.min(0.25, fz / 16)) continue; g.fillStyle = q < 0.5 && fz < 3 ? C1 : C2; plot(g, ex + (f.x - ex) * q, ey + (f.y - ey) * q, ox, oy); }
        // where it cuts the water: a little V of foam when it slices sideways
        const vs = Math.hypot(F.vx, F.vy);
        g.fillStyle = PAL.css(FO[vs > 2.5 ? 4 : 2]);
        plot(g, ex, ey, ox, oy); if (vs > 1.5) { const a = Math.atan2(F.vy, F.vx); for (let k = 1; k <= 3; k++) { plot(g, ex - Math.cos(a - 0.5) * k, ey - Math.sin(a - 0.5) * k, ox, oy); plot(g, ex - Math.cos(a + 0.5) * k, ey - Math.sin(a + 0.5) * k, ox, oy); } }
      }
      // the landing: its approach, a ring closing on it; gold when it's yours
      if (F.land.on) {
        const r = 3 + (1 - F.land.c) * 13, win = F.land.win;
        g.fillStyle = PAL.css(win ? PAL.R.sun[5] : FO[2]);
        const nR = Math.round(r * 5);
        for (let k = 0; k < nR; k++) { if (!win && k % 2) continue; const a = (k / nR) * Math.PI * 2; plot(g, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.6, ox, oy); }
      }
    }
  }

  // ---------------------------------------------------------------- the HUD
  function box(s, u, x, y, w, h, col) { s.fillStyle = col; s.fillRect(Math.round(x * u), Math.round(y * u), Math.round(w * u), Math.round(h * u)); }
  const STAM = ["Spent", "Tiring", "Strong", "Fresh"];
  function hud(s, u, S) {
    const VW = S.VW, VH = S.VH, cx = VW / 2, px = 6, th = S.textPx(px) + 3;
    const panelY = VH - (S.TOUCH ? 34 : 10) - 30, bw = 120;
    const BG = "rgba(8,18,48,0.66)";
    if (A.mode === "fight" && A.F) {
      const F = A.F, x0 = cx - bw / 2, y0 = panelY + th + 2;
      box(s, u, x0 - 30, panelY - 3, bw + 60, 34, BG);
      // the fish: unknown until you've seen it; its strength as four pips
      const name = A.seenNow ? A.fish.sp.name : "?";
      S.text(s, name, x0 - 26, panelY, px, "#fcdd76");
      const pip = F.stam > 0.7 ? 3 : F.stam > 0.4 ? 2 : F.stam > 0.15 ? 1 : 0;
      for (let k = 0; k < 4; k++) box(s, u, x0 - 26 + k * 5, panelY + th + 3, 3, 3, k <= pip ? PAL.css(PAL.R.sun[4]) : PAL.css(PAL.R.bio_blue[2]));
      S.text(s, STAM[pip], x0 - 26, panelY + th + 8, 5, "#a4f2e2");
      // the tension gauge: slack, the working band, the red; where the drag slips (and where your crank puts it)
      const gw = bw, gy = y0 + 2;
      box(s, u, x0, gy, gw, 6, PAL.css(PAL.R.bio_blue[2]));
      box(s, u, x0 + gw * core.BAND[0], gy, gw * (core.BAND[1] - core.BAND[0]), 6, PAL.css(PAL.R.fern[4]));
      box(s, u, x0 + gw * core.BAND[1], gy, gw * (1 - core.BAND[1]), 6, PAL.css(F.Tv > 0.85 && Math.sin(S.time * 20) > 0 ? PAL.R.hibiscus[3] : PAL.R.hibiscus[1]));
      // the drag: a brass post through the gauge (and a red one where your crank puts it)
      box(s, u, x0 + gw * Math.min(1, F.drag) - 1, gy - 4, 2, 5, PAL.css(F.bumpT > 0 ? PAL.R.sun[6] : PAL.R.brass[5]));
      if (F.D > F.drag + 0.05) box(s, u, x0 + gw * Math.min(1, F.D) - 1, gy - 4, 2, 5, PAL.css(PAL.R.hibiscus[3]));
      const nx = x0 + gw * Math.min(1.02, F.Tv);
      box(s, u, nx - 1, gy - 1, 2, 8, F.slackT > 0.5 && Math.sin(S.time * 16) > 0 ? PAL.css(PAL.R.hibiscus[3]) : PAL.css(PAL.R.sun[6]));
      S.text(s, F.slackT > 0.5 ? "SLACK" : F.slip > 0.5 ? "drag slipping" : `drag ${Math.round(F.drag * 100)}%${F.bumpT > 0 ? " (bump)" : ""}`, x0, panelY, 5, F.slackT > 0.5 ? "#feeca0" : "#a4f2e2");
      teleMark(s, u, S, F, x0, gy, gw);
      // the line out, and the spool emptying
      const used = F.line / F.tk.spool;
      S.text(s, `${Math.round(F.line)} m`, x0 + gw + 4, panelY, px, used > 0.75 ? "#feeca0" : "#e2faf6");
      const sx = x0 + gw + 12, sy = y0 + 5, R = 4;
      for (let k = 0; k < 20; k++) { const a = -Math.PI / 2 + (k / 20) * Math.PI * 2; box(s, u, sx + Math.cos(a) * R - 0.5, sy + Math.sin(a) * R - 0.5, 1, 1, k / 20 < 1 - used ? PAL.css(PAL.R.bone[4]) : PAL.css(PAL.R.bio_blue[3])); }
      if (F.land.on) S.text(s, (S.TOUCH ? "" : "F: ") + (F.method === "net" ? "NET" : F.method === "gaff" ? "GAFF" : "SWING"), cx, panelY - th - 4, 8, F.land.win ? "#fcdd76" : "#a4f2e2", "center");
      // off the screen: an arrow at the edge toward it (bigger and pulsing while it warns of a move)
      offscreen(s, u, S, A.fish.x, A.fish.y, F.mode === "tele" ? 1 : 0);
    } else if (A.mode === "wait" || A.mode === "bite" || A.mode === "cast") {
      box(s, u, cx - 60, panelY + 6, 120, th + 5, BG);
      S.text(s, `Drag ${Math.round(A.drag * 100)}%   Line ${Math.round(A.lineOut)} m`, cx, panelY + 8, px, "#e2faf6", "center");
      if (A.lure) offscreen(s, u, S, A.lure.x, A.lure.y);
    } else if (A.mode === "charge") {
      box(s, u, cx - 50, panelY + 6, 100, th + 5, BG);
      S.text(s, `Drag ${Math.round(A.drag * 100)}%`, cx, panelY + 8, px, "#e2faf6", "center");
    }
    if (A.mode === "card" && A.card) card(s, u, S);
    // a word from the rod
    const M = A.msg;
    if (M) {
      const a = S.time - M.t0; if (a > M.d) A.msg = null;
      else if (S.TOUCH) {      // (on a phone: up top, wrapped, clear of the thumbs' buttons)
        const al = Math.max(0, Math.min(1, a * 4, (M.d - a) / 0.6));
        S.hint(s, M.text, 0, 7, "#fcdd76", al); if (M.sub) S.hint(s, M.sub, 0, 5, "#e2faf6", al);
      } else {
        // (above the gauge; above the landing word too while that shows, so the two never overlap)
        const my = panelY - (A.mode === "fight" ? 22 + (A.F && A.F.land.on ? S.textPx(8) + 2 : 0) : 14) - th;
        s.globalAlpha = Math.max(0, Math.min(1, a * 4, (M.d - a) / 0.6)); S.text(s, M.text, cx, my, 7, "#fcdd76", "center"); if (M.sub) S.text(s, M.sub, cx, my + S.textPx(7) + 2, 5, "#e2faf6", "center"); s.globalAlpha = 1;
      }
    }
  }
  function offscreen(s, u, S, wx, wy, warn) {
    const x = wx - S.cam.x, y = wy - S.cam.y, m = 8; if (x > m && y > m && x < S.VW - m && y < S.VH - m) return;
    const cx = S.VW / 2, cy = S.VH / 2, a = Math.atan2(y - cy, x - cx), ex = clamp(x, m, S.VW - m), ey = clamp(y, m + 10, S.VH - m - 30);
    const pulse = warn ? 0.5 + 0.5 * Math.sin(S.time * 24) : 0, n = warn ? 6 + Math.round(pulse * 2) : 4;
    const col = PAL.css(warn ? (pulse > 0.5 ? PAL.R.hibiscus[3] : PAL.R.sun[6]) : PAL.R.sun[5]);
    for (let k = 0; k < n; k++) for (let w = -k; w <= k; w++) box(s, u, ex - Math.cos(a) * k - Math.sin(a) * w * 0.8, ey - Math.sin(a) * k + Math.cos(a) * w * 0.8, 1, 1, col);
  }
  // the move it's about to make, on the gauge: flashing for the 0.4 s warning, steady while it happens.
  // jump: a down-arrow (bow: drop the rod); dig: an arrow the way to pull (A/D, or the stick); run: racing chevrons.
  function teleMark(s, u, S, F, x0, gy, gw) {
    const T = A.tele; if (!T) return;
    if (!(F.mode === "tele" || F.mode === T.sig)) { A.tele = null; return; }
    const warn = F.mode === "tele";
    if (warn && Math.sin(S.time * 30) < -0.3) return;
    const col = PAL.css(warn ? PAL.R.hibiscus[3] : PAL.R.sun[5]);
    const mx = Math.round(x0 + gw / 2), my = Math.round(gy - 13);
    box(s, u, mx - 12, my - 5, 24, 10, PAL.css(PAL.R.bio_blue[1]));
    if (T.sig === "jump") { for (let k = 0; k < 4; k++) box(s, u, mx - 4 + k, my - 3 + k * 2, 8 - k * 2, 2, col); }
    else if (T.sig === "dig") {
      const d = -F.sigDir || T.dir || 1;          // (the way to pull: against the dig)
      box(s, u, mx - 6, my - 1, 9, 2, col);
      for (let k = 0; k < 4; k++) box(s, u, mx + d * (6 - k) - 0.5, my - k - 0.5, 1, 2 * k + 1, col);
    } else { const o = Math.floor((S.time * 14) % 4); for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) { const xx = mx - 9 + c * 5 + o; box(s, u, xx + k, my - 3 + k, 1, 1, col); box(s, u, xx + k, my + 3 - k, 1, 1, col); } }
    const word = T.sig === "jump" ? "BOW" : T.sig === "dig" ? (S.TOUCH ? "PULL" : -F.sigDir > 0 ? "D" : "A") : "CHASE";
    S.text(s, word, mx + 14, my - 3, 5, warn ? "#ff9682" : "#fcdd76");
  }
  // the catch card
  function card(s, u, S) {
    const C = A.card, sp = C.sp, VW = S.VW, VH = S.VH;
    // wide enough for its words (on a phone the small text is drawn larger: S.minText)
    const how = `${C.method === "net" ? "Netted" : C.method === "gaff" ? "Gaffed" : "Swung aboard"}, ${Math.round(C.secs)} s`, lb = C.kg * 2.2046, kgT = `${C.kg.toFixed(1)} kg  (${lb.toFixed(lb < 10 ? 1 : 0)} lb)`;
    const mw = (str, px) => { s.font = S.font(px); return s.measureText(str).width / u; };
    const w = Math.round(clamp(Math.max(196, mw(sp.line, 5) + 20, (Math.max(mw(kgT, 7), mw(how, 6)) + 10) / 0.42), 196, VW - 8));
    const h = 116 + Math.max(0, S.textPx(5) - 5) * 2, x0 = Math.round(VW / 2 - w / 2), y0 = Math.round(VH / 2 - h / 2 - 8);
    const a = Math.min(1, (S.time - C.t0) * 4);
    s.globalAlpha = a;
    box(s, u, x0 - 1, y0 - 1, w + 2, h + 2, PAL.css(PAL.R.koa[2]));
    box(s, u, x0, y0, w, h, PAL.css(PAL.R.bio_blue[1]));
    box(s, u, x0, y0, w, 1, PAL.css(PAL.R.koa[5]));
    box(s, u, x0 + 6, y0 + 40, w - 12, 1, PAL.css(PAL.R.bio_blue[3]));
    S.text(s, sp.name, x0 + 10, y0 + 8, 12, "#fcdd76");
    S.text(s, sp.en, x0 + 10, y0 + 8 + S.textPx(12) + 3, 6, "#a4f2e2");
    if (C.first) S.text(s, "NEW", x0 + w - 10, y0 + 9, 6, "#feeca0", "right"); else if (C.best) S.text(s, "BIGGEST", x0 + w - 10, y0 + 9, 6, "#feeca0", "right");
    // the portrait, at the game's own pixel scale, swimming a little
    const PC = A._pc || (A._pc = K.canvas(VW, VH)); PC[1].clearRect(0, 0, VW, VH);
    window.SRFish.drawSide(PC[1], sp, x0 + w * 0.3, y0 + 68, 46 + (C.kg - sp.kg[0]) / (sp.kg[1] - sp.kg[0]) * 18, S.time);
    s.imageSmoothingEnabled = false; s.drawImage(PC[0], 0, 0, VW * u, VH * u);
    const tx = x0 + w * 0.58, ty = y0 + 48, lh = S.textPx(6) + 4, l5 = S.textPx(5) + 3;
    S.text(s, kgT, tx, ty, 7, "#e2faf6");
    S.text(s, `${C.cm} cm`, tx, ty + lh + 3, 6, "#e2faf6");
    S.text(s, how, tx, ty + lh * 2 + 3, 6, "#a4f2e2");
    S.text(s, sp.line, VW / 2, y0 + h - 4 - l5 * 2, 5, "#e2faf6", "center");
    if (S.time - C.t0 > 0.6) S.text(s, S.TOUCH ? "OK to keep fishing" : "F to keep fishing", VW / 2, y0 + h - 4 - l5, 5, "#feeca0", "center");
    s.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- sound: the reel's ratchet and the drag's scream (long loops)
  let loops = null;
  function audio(t, H, S) {
    if (!loops) loops = H.keepBuild((ac, master) => {
      const n = ac.sampleRate * 2, nb = ac.createBuffer(1, n, ac.sampleRate), d = nb.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const mk = (f, q, lfoType) => {
        const s = ac.createBufferSource(); s.buffer = nb; s.loop = true;
        const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = q;
        const am = ac.createGain(); am.gain.value = 0.5;
        const lfo = ac.createOscillator(); lfo.type = lfoType; lfo.frequency.value = 20; const lg = ac.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
        const out = ac.createGain(); out.gain.value = 0;
        s.connect(bp); bp.connect(am); am.connect(out); out.connect(master); s.start(); lfo.start();
        return { out, lfo, bp };
      };
      return { scream: mk(3400, 3, "square"), crank: mk(1100, 2, "square") };
    });
    if (!loops) return;
    const live = !S.paused && A.mode === "fight" && A.F;
    const slip = live ? A.F.slip : A.mode === "bite" && A.bite && A.bite.load > 0 ? 1.2 : 0;
    H.set(loops.scream.out.gain, Math.min(0.09, slip * 0.03), 0.04);
    H.set(loops.scream.lfo.frequency, 26 + Math.min(60, slip * 9), 0.05);
    H.set(loops.scream.bp.frequency, 3000 + Math.min(1400, slip * 160), 0.08);
    const rv = live ? A.F.reelV : (A.mode === "wait" && !S.paused ? A.in.reel * RETRIEVE * 2 : 0);
    H.set(loops.crank.out.gain, Math.min(0.05, rv * 0.016), 0.05);
    H.set(loops.crank.lfo.frequency, 6 + rv * 6, 0.05);
  }

  // ---------------------------------------------------------------- module
  function init(S, saved) {
    A.mode = "idle"; A.lure = null; A.bite = null; A.F = null; A.fish = null; A.card = null; A.msg = null; A.charge = null;
    A.drag = saved && Number.isFinite(saved.drag) ? clamp(saved.drag, 0.1, 1) : 0.55;
    A.log = saved && Array.isArray(saved.log) ? saved.log.slice(-60) : [];
    A.said = saved && saved.said && typeof saved.said === "object" ? Object.assign({}, saved.said) : {};
    A.seen = {}; for (const c of A.log) A.seen[c.sp] = true;
    S.angle = A; S.camFocus = null;
    const B = S.boat, Fm = FS();
    if (B && Fm) B.creel = A.log.slice(-3).map((c) => { const sp = Fm.SPECIES[c.sp]; return sp ? { fin: sp.art.F, body: sp.art.T[2] } : null; }).filter(Boolean);
  }
  const save = () => ({ drag: A.drag, log: A.log.slice(-60), said: A.said });
  function exit(S) {
    const ac = window.Ambience && Ambience._ac && Ambience._ac();
    if (ac && loops) { loops.scream.out.gain.setTargetAtTime(0, ac.currentTime, 0.05); loops.crank.out.gain.setTargetAtTime(0, ac.currentTime, 0.05); }
    if (S.boat) { S.boat.rig = null; S.boat.cmd = null; }
    S.camFocus = null; S.pause.qte = false; A.mode = "idle";
  }

  window.SRAngle = {
    core, PX_M, MIN_CAST, MAX_CAST, state: A, bite,
    // for the touch layouts (js/sr_touch.js): a cast from the CAST button (pid: whatever the button calls its finger;
    // aim: a world point, or null for abeam on the rod's side), the drag, what the landing is, whether hands are busy
    touch: {
      cast: (pid, wx, wy) => { if (A.mode !== "idle" || !SR.boat) return false; startCharge(SR, wx, wy, pid); return true; },
      aim: (wx, wy) => { if (A.mode === "charge") { A.aim.x = wx; A.aim.y = wy; } },
      release: (pid) => { if (A.mode === "charge" && A.charge.pid === pid) { releaseCast(SR); return true; } return false; },
      setDrag, bump, dragNow, landWith, busy, tip: () => tipG(SR),
    },
    // (for tests and the next stages) what the rod is doing
    mode: () => A.mode, fight: () => A.F,
  };
  if (window.SR) SR.register("angle", { order: 50, init, update, hud, key, pointer, wheel, save, audio, exit, release });
  // the line and the lure go over the rocks in front and under the light pass
  if (window.SR) SR.register("angleLine", { order: 75, draw });
})();
