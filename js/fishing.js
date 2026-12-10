// Fishing off the end of Nalu's pier (2026-12-10). About a third Stardew (a gauge to keep in its green), the rest
// a real rod and reel:
//   CAST    hold to load the rod (the power swings up and back: let go at the top), A/D to aim along the water.
//   WAIT    the float rides the swell. A shadow comes. Nibbles dip the float: strike on one and you spook it. The bite
//           pulls the float under: strike then (J, Space or E). A twitch (A/D) draws a fish sooner. Reel in to try
//           another spot.
//   FIGHT   the line has a tension. Reel (hold) when the fish rests or turns; let it run when it runs (the drag
//           pays out line, and reeling against a run snaps you). Hold the rod to the side against the way it swims
//           (A/D): the side-pressure tires it faster. Keep the needle in the green and the fish tires; let the line
//           go slack too long and the hook falls out. Bring it to the pier, tired, and it's yours.
//   Each fish fights its own way: the reef fish dart; the uhu nibbles the bait half away before it bites and turns
//   and turns; the grouper dives for the rocks at once (pull hard, or it cuts you off); the ʻahi runs and runs; the
//   mahimahi zigzags; the swordfish leaps (S: drop the rod to it, and don't reel while it's in the air); the sunfish
//   is a dead weight (reel gently, in taps); the giant wrasse holes up in the reef (pull it out sideways); the giant
//   squid inks (you lose the gauge), jets, and grabs the line with its arms.
(function () {
  const F = (window.Fishing = { active: false });
  const TAU = Math.PI * 2, FA = window.FishArt, VX = window.VFX;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const G = () => window.__G, sfx = (k) => window.Ambience && Ambience.sfx && Ambience.sfx(k);
  const D = () => window.Dock;

  // ---------------------------------------------------------------- the fish: how each one fights
  // str: how hard it pulls; spd: how fast it swims; sta: how long before it tires (seconds of good pressure);
  // nib: nibbles before the bite; win: the strike's window; kg: its weight range
  const SP = {
    tropical: { str: 0.22, spd: 46, sta: 3, nib: [0, 2], win: 0.6, turn: 1.2 },
    uhu: { str: 0.4, spd: 58, sta: 6, nib: [3, 6], win: 0.3, turn: 0.6 },
    hapuu: { str: 0.72, spd: 40, sta: 10, nib: [0, 1], win: 0.55, dive: 1 },
    ahi: { str: 0.95, spd: 120, sta: 16, nib: [0, 1], win: 0.5, runs: 1 },
    mahi: { str: 0.6, spd: 92, sta: 10, nib: [0, 2], win: 0.45, zig: 1, hop: 1 },
    au: { str: 0.88, spd: 104, sta: 15, nib: [0, 1], win: 0.45, leap: 1 },
    makua: { str: 0.5, spd: 18, sta: 14, nib: [1, 2], win: 0.7, dead: 1 },
    wrasse: { str: 0.95, spd: 52, sta: 20, nib: [1, 3], win: 0.5, dive: 1, hole: 1 },
    muhee: { str: 1.05, spd: 92, sta: 22, nib: [0, 1], win: 0.6, ink: 1, jet: 1, grab: 1 },
  };
  F.SP = SP;
  // what comes to which bait, and further out the bigger ones
  function chooseFish(bait, far) {
    const shard = bait.kind === "shard", tier = shard ? 2 : (Gear.SHELLS[bait.k] || {}).tier || 0;
    const w = tier === 0 ? { tropical: 46, uhu: 24, hapuu: 15, ahi: 9, mahi: 6 } : tier === 1 ? { tropical: 14, uhu: 16, hapuu: 15, ahi: 20, mahi: 16, au: 10, makua: 9 } : { ahi: 10, mahi: 8, au: 16, makua: 14, wrasse: 26, muhee: 26 };
    for (const k in w) if (["ahi", "au", "makua", "muhee", "mahi"].includes(k)) w[k] *= 0.5 + far;
    let r = Math.random() * Object.values(w).reduce((a, b) => a + b, 0); for (const [k, n] of Object.entries(w)) { r -= n; if (r <= 0) return k; } return "tropical";
  }

  // ---------------------------------------------------------------- state
  let st = "off", P = null, bait = null, lastBait = null, t0 = 0, clock = 0;
  const inp = { reel: false, L: false, R: false, bow: false, pressT: -9 };
  let aimA = 0.2, power = 0, powDir = 1, lure = null, fish = null, card = null, msg = null, ink = [], drops = [], rings = [];
  F.begin = function (player) {
    P = player; if (!D() || !D().state().rod) return;
    // the bait: the last kind if you still have it, else choose
    const have = (b) => (b.kind === "shard" ? Gear.state().shards[b.k] > 0 : Gear.state().shells[b.k] > 0) || Gear.infinite;
    if (lastBait && have(lastBait)) return start(lastBait);
    chooseBait();
  };
  function chooseBait() {
    const S = Gear.state(), rows = [];
    for (const [k, sh] of Object.entries(Gear.SHELLS)) if (S.shells[k] > 0 || Gear.infinite) rows.push({ name: `${sh.name} ×${S.shells[k]}`, desc: sh.tier === 0 ? "Reef fish, uhu, a grouper now and then; a tuna if you cast far." : sh.tier === 1 ? "The open water: ʻahi, mahimahi, a swordfish or a sunfish." : "Wasted on fish, Nalu says. But they'll bite.", icon: (s, x, y, u) => UI.icon(s, "shell", k, x, y, u), act: () => { UI.close(); start({ kind: "shell", k }); return ""; } });
    for (const el of Gear.ORDER) if (S.shards[el] > 0 || Gear.infinite) rows.push({ name: `${Gear.ELEMENTS[el].name} shard ×${S.shards[el]}`, desc: "On the hook, a shard draws the legends up out of the deep: the giant wrasse, the giant squid. And the swordfish.", icon: (s, x, y, u) => UI.icon(s, "shard", el, x, y, u), act: () => { UI.close(); start({ kind: "shard", k: el }); return ""; } });
    UI.show({ title: "BAIT", sub: "What goes on the hook", tabs: [{ name: "Bait", rows: () => rows, empty: "Nothing to bait with. Shells, or a shard." }] });
  }
  function start(b) {
    bait = b; lastBait = b; F.active = true; st = "aim"; power = 0; powDir = 1; fish = null; lure = null; card = null; msg = null; ink = [];
    const Sp = D().SPOT; P.x = clamp(P.x, D().HEAD.x0 + 10, D().HEAD.x1 - 10); P.y = Sp.y; P.dir = "down"; P.moving = false;
    t0 = clock;
  }
  const dw0 = Combat.drawWeapon; Combat.drawWeapon = function (ctx, ox, oy, q, sil) { if (F.active && q === P) return; return dw0.apply(this, arguments); };
  F.debug = () => ({ st, lure, fish, power, card, msg });
  F.stop = function () { F.active = false; st = "off"; fish = null; lure = null; card = null; if (P) { P.frame = 0; } };
  const spend = () => { if (Gear.infinite) return true; const S = Gear.state(); if (bait.kind === "shard") { if (!(S.shards[bait.k] > 0)) return false; S.shards[bait.k]--; } else { if (!(S.shells[bait.k] > 0)) return false; S.shells[bait.k]--; } Gear.changed(); return true; };
  const refund = () => { if (Gear.infinite) return; const S = Gear.state(); if (bait.kind === "shard") S.shards[bait.k]++; else S.shells[bait.k]++; Gear.changed(); };
  const say = (t, sub) => { msg = { t, sub, t0: clock }; };

  // ---------------------------------------------------------------- input
  const ACT = ["Space", "KeyJ", "KeyE", "Enter"];
  F.key = function (code, down, rep) {
    if (code === "Escape" || code === "KeyQ") { if (down && st !== "fight") F.stop(); else if (down) say("You can't walk away with a fish on.", ""); return; }
    if (code === "KeyB" && down && st === "aim") { F.stop(); chooseBait(); return; }
    if (ACT.includes(code)) { if (down && !rep) press(); inp.reel = down; if (!down) release(); }
    if (code === "KeyA" || code === "ArrowLeft") { inp.L = down; if (down && !rep) twitch(-1); }
    if (code === "KeyD" || code === "ArrowRight") { inp.R = down; if (down && !rep) twitch(1); }
    if (code === "KeyS" || code === "ArrowDown") inp.bow = down;
  };
  function press() {
    inp.pressT = clock;
    if (st === "card") { card = null; if (!F.continue()) F.stop(); return; }
    if (st === "aim") { if (!spend()) { say("No more of that bait.", "Choose another"); F.stop(); setTimeout(() => chooseBait(), 50); return; } st = "load"; power = 0; powDir = 1; return; }
    if (st === "wait" && lure) {
      if (lure.bite > 0) { hook(); return; }
      if (lure.nibT > 0) { lure.spook = 1; lure.fishIn = null; lure.nibT = 0; say("Too soon.", "It's gone off the bait"); lure.next = clock + rnd(2, 4); return; }
    }
  }
  function release() { if (st === "load") cast(); }
  function twitch(sd) { if (st === "wait" && lure && !lure.fishIn) { lure.x += Math.cos(lure.a + Math.PI) * 3; lure.y += Math.sin(lure.a + Math.PI) * 3; lure.next = Math.min(lure.next, clock + rnd(0.6, 1.6)); rings.push({ x: lure.x, y: lure.y, t0: clock, r: 5 }); } void sd; }
  F.continue = function () { const have = (bait.kind === "shard" ? Gear.state().shards[bait.k] > 0 : Gear.state().shells[bait.k] > 0) || Gear.infinite; if (!have) { say("That was the last of the bait.", ""); return false; } st = "aim"; power = 0; return true; };

  // ---------------------------------------------------------------- the rod and where things are
  const tipOf = () => { const a = st === "aim" || st === "load" ? aimA : lure || fish ? Math.atan2((fish || lure).y - P.y, (fish || lure).x - P.x) : aimA, bend = fish ? fish.T * 0.5 : 0;
    const len = 36, up = st === "load" ? -power * 0.9 : 0; return { x: P.x + Math.cos(a) * len * (0.7 - bend * 0.2) + Math.cos(a + 1.57) * 0, y: P.y - 20 + Math.sin(a) * len * 0.45 - len * 0.55 * (1 - bend) + up * 10, a }; };
  const isWater = (x, y) => { if (!World.terrAt || World.terrAt(x, y) !== World.WATER || D().onPier(x, y)) return false; for (const p of D().PONDS) if (((x - p.x) / (p.rx + 8)) ** 2 + ((y - p.y) / (p.ry + 8)) ** 2 < 1) return false; return x > 8 && y > 0 && x < World.W - 8 && y < World.H - 56; };
  function landing() { let d = 40 + power * 200; const a = aimA; let x, y; for (; d > 30; d -= 6) { x = P.x + Math.cos(a) * d; y = P.y + Math.sin(a) * d * 0.8; if (isWater(x, y)) return { x, y, d }; } return null; }
  function cast() {
    const L = landing(); if (!L) { say("Nothing to cast at that way.", "Aim out over the open water"); refund(); st = "aim"; return; }
    const tip = tipOf(); st = "fly"; sfx("whoosh");
    lure = { x0: tip.x, y0: tip.y, x: tip.x, y: tip.y, tx: L.x, ty: L.y, u: 0, dur: 0.35 + power * 0.5, far: clamp(L.d / 240, 0, 1), a: aimA, next: 0, nib: 0, nibT: 0, bite: 0, fishIn: null };
  }
  function hook() {
    const sp = lure.fishIn.sp, S0 = SP[sp];
    fish = { sp, x: lure.x, y: lure.y + 4, vx: 0, vy: 0, a: lure.a, T: 0.4, Ln: Math.hypot(lure.x - P.x, lure.y - P.y), sta: 1, state: "run", sT: clock + rnd(1, 2), lat: Math.random() < 0.5 ? -1 : 1, depth: 0.3, over: 0, slack: 0, ph: 0, air: 0, hole: 0, holeFree: 0, sz: rnd(0, 1), ink: 0, grabT: 0, v: sp === "tropical" ? FA.TROPICAL[(Math.random() * FA.TROPICAL.length) | 0] : sp };
    lure = null; st = "fight"; sfx("splash"); Combat.shake = Math.min(1, (Combat.shake || 0) + 0.2);
    for (let k = 0; k < 10; k++) drops.push({ x: fish.x, y: fish.y, z: 0, vx: rnd(-40, 40), vy: rnd(-20, 20), vz: rnd(40, 90), t0: clock });
    if (S0.dive) fish.state = "dive";
    void S0;
  }

  // ---------------------------------------------------------------- each frame
  F.update = function (dt, t, player, scene) {
    clock = t; P = player; if (scene !== "island") { F.stop(); return; }
    if (window.UI && UI.open) return;
    const TP = window.TouchPad && TouchPad.enabled && TouchPad.mag > 0.3 ? TouchPad.x : 0;
    const side = (inp.L || TP < -0.3 ? -1 : 0) + (inp.R || TP > 0.3 ? 1 : 0);
    P.frame = 0; P.moving = false;
    P.dir = Math.abs(Math.cos(aimA)) > 0.6 ? (Math.cos(aimA) > 0 ? "side" : "left") : "down";
    // the float, the splashes
    for (const d of drops) { d.vz -= 260 * dt; d.z += d.vz * dt; d.x += d.vx * dt; d.y += d.vy * dt * 0.6; } drops = drops.filter((d) => d.z > -1);
    rings = rings.filter((r) => clock - r.t0 < 1.4); ink = ink.filter((c) => clock - c.t0 < 4);
    if (st === "aim") { aimA = clamp(aimA + side * dt * 1.4, -0.35, 2.2); return; }
    if (st === "load") { aimA = clamp(aimA + side * dt * 1.0, -0.35, 2.2); power += powDir * dt / 0.9; if (power >= 1) { power = 1; powDir = -1; } if (power <= 0) { power = 0; powDir = 1; } return; }
    if (st === "fly") {
      lure.u += dt / lure.dur; const u = Math.min(1, lure.u);
      lure.x = lure.x0 + (lure.tx - lure.x0) * u; lure.y = lure.y0 + (lure.ty - lure.y0) * u; lure.z = Math.sin(u * Math.PI) * (20 + power * 40) + (1 - u) * 14;
      if (u >= 1) { lure.z = 0; st = "wait"; sfx("water"); rings.push({ x: lure.x, y: lure.y, t0: clock, r: 8 }); for (let k = 0; k < 6; k++) drops.push({ x: lure.x, y: lure.y, z: 0, vx: rnd(-30, 30), vy: rnd(-10, 10), vz: rnd(30, 60), t0: clock }); lure.next = clock + rnd(1.5, 4.5) - lure.far; }
      return;
    }
    if (st === "wait") return waitStep(dt, side);
    if (st === "fight") return fightStep(dt, side);
    if (st === "land") { fish.lift += dt / 0.8; if (fish.lift >= 1) { st = "card"; } return; }
  };
  function waitStep(dt, side) {
    const L = lure; L.bob = Math.sin(clock * 2.2) * 0.8;
    // reeling in an untouched line: back to try again (the bait's still on)
    if (inp.reel && !L.fishIn && clock - inp.pressT > 0.25) { const dx = P.x - L.x, dy = P.y - L.y, d = Math.hypot(dx, dy); L.x += dx / d * 70 * dt; L.y += dy / d * 70 * dt; if (Math.random() < dt * 6) rings.push({ x: L.x, y: L.y, t0: clock, r: 3 }); if (d < 30 || !isWater(L.x, L.y)) { refund(); st = "aim"; lure = null; } return; }
    // a fish comes: a shadow circling in, nibbling, then the bite
    if (!L.fishIn && clock > L.next) { const sp = chooseFish(bait, L.far), S0 = SP[sp]; L.fishIn = { sp, ang: rnd(0, TAU), r: 46, nib: Math.round(rnd(S0.nib[0], S0.nib[1] + 0.99)) }; L.nextNib = clock + rnd(0.8, 1.6); }
    if (L.fishIn) {
      const fi = L.fishIn; fi.r = Math.max(4, fi.r - dt * 18); fi.ang += dt * 1.2;
      if (L.bite > 0) { L.bite -= dt; if (L.bite <= 0) { say("It took the bait.", "Strike when the float goes under"); L.fishIn = null; L.next = 1e9; setTimeout(() => { if (st === "wait") { st = "aim"; lure = null; } }, 900); } return; }
      if (L.nibT > 0) { L.nibT -= dt; return; }
      if (fi.r < 10 && clock > L.nextNib) {
        if (fi.nib > 0) { fi.nib--; L.nibT = 0.22; L.nextNib = clock + rnd(0.5, 1.4); rings.push({ x: L.x, y: L.y, t0: clock, r: 3 }); sfx("pop"); }
        else { L.bite = SP[fi.sp].win; rings.push({ x: L.x, y: L.y, t0: clock, r: 10 }); sfx("splash"); for (let k = 0; k < 5; k++) drops.push({ x: L.x, y: L.y, z: 0, vx: rnd(-30, 30), vy: rnd(-10, 10), vz: rnd(40, 70), t0: clock }); }
      }
    }
    void side;
  }
  // ---- the fight
  function fightStep(dt, side) {
    const f = fish, S0 = SP[f.sp], tip = tipOf(), dx = f.x - tip.x, dy = f.y - tip.y, dist = Math.hypot(dx, dy) || 1, ux = dx / dist, uy = dy / dist;
    f.ph += dt * (6 + f.T * 10);
    // ---- what it wants to do
    if (clock > f.sT) nextState(f, S0);
    let want = 0, wx = 0, wy = 0, pull = S0.str * (0.4 + 0.6 * f.sta);
    const lat = [-uy * f.lat, ux * f.lat];
    if (f.state === "run") { wx = ux * 0.8 + lat[0] * 0.5; wy = uy * 0.8 + lat[1] * 0.5; want = S0.spd * (S0.runs ? 1.15 : 1); pull *= S0.runs ? 1.15 : 1; }
    else if (f.state === "rest") { wx = lat[0]; wy = lat[1]; want = S0.spd * 0.25; pull *= 0.35; }
    else if (f.state === "turn") { wx = lat[0] * 0.8 - ux * 0.3; wy = lat[1] * 0.8 - uy * 0.3; want = S0.spd * 0.6; pull *= 0.6; }
    else if (f.state === "dive") { wx = ux * 0.3; wy = uy * 0.3; want = S0.spd * 0.4; pull *= 1.1; f.depth += dt * (f.T > 0.6 ? -0.14 : 0.16); if (f.depth >= 1) return lose("It found the rocks. The line's cut.", "Pull hard the moment a grouper's hooked"); if (f.depth < 0.3) { f.state = "run"; f.sT = clock + rnd(1, 2); } }
    else if (f.state === "jet") { wx = ux; wy = uy; want = S0.spd * 1.6; pull *= 1.35; }
    else if (f.state === "hole") { want = 0; pull = 0.25; f.sta = Math.min(1, f.sta + dt * 0.04); const against = side !== 0 && side === -f.holeSide; f.holeFree += against && f.T > 0.45 ? dt : -dt * 0.5; f.holeFree = Math.max(0, f.holeFree); if (f.holeFree > 1.4) { f.state = "turn"; f.sT = clock + 1.5; say("It's out of the reef!", ""); } }
    else if (f.state === "leapW") { wx = ux * 0.4; wy = uy * 0.4; want = S0.spd * 0.9; f.depth = Math.max(0, f.depth - dt * 0.8); }
    else if (f.state === "air") { f.air += dt / 1.0; want = S0.spd * 0.5; wx = ux; wy = uy; if (f.air >= 1) { f.air = 0; f.state = "run"; f.sT = clock + rnd(1, 2); f.depth = 0.3; splash(f.x, f.y, 14); sfx("splash"); Combat.shake = Math.min(1, (Combat.shake || 0) + 0.25); } }
    if (S0.zig && (f.state === "run" || f.state === "turn") && clock > (f.zT || 0)) { f.zT = clock + rnd(0.45, 0.9); f.lat = -f.lat; }
    const wl = Math.hypot(wx, wy) || 1; f.vx += ((wx / wl) * want - f.vx) * Math.min(1, dt * 3); f.vy += ((wy / wl) * want - f.vy) * Math.min(1, dt * 3);
    // ---- the line: how much is out, and the tension on it
    let nx = f.x + f.vx * dt, ny = f.y + f.vy * dt * 0.8;
    if (!isWater(nx, ny)) { nx = f.x; ny = f.y; f.vx *= -0.5; f.vy *= -0.5; f.lat = -f.lat; }
    const nd = Math.hypot(nx - tip.x, ny - tip.y), reeling = inp.reel && f.state !== "air";
    let T;
    if (reeling) f.Ln = Math.max(12, f.Ln - (S0.dead ? 22 : 40) * dt * (1 - pull * 0.45));
    if (nd > f.Ln) {
      // taut: it pulls against the line. Strong enough, and the drag gives it line (the reel singing)
      const outward = (f.vx * ux + f.vy * uy) / Math.max(1, S0.spd);
      if (!reeling && pull > 0.5 && outward > 0.1) { f.Ln = nd; T = 0.6 + (pull - 0.5) * 0.3 + Math.sin(clock * 40) * 0.03; if (Math.random() < dt * 2) sfx("whoosh"); }
      else {
        // held: it can only swing round on the line, and the reel draws it in
        const k = f.Ln / nd; nx = tip.x + (nx - tip.x) * k; ny = tip.y + (ny - tip.y) * k;
        T = 0.28 + pull * 0.45 + (reeling ? 0.22 + Math.max(0, outward) * 0.55 + (S0.dead ? 0.3 : 0) : 0);
      }
    } else { T = Math.max(0, 0.22 - (f.Ln - nd) * 0.03); }
    f.x = nx; f.y = ny;
    // the swordfish in the air: drop the rod to it (S) and don't reel, or the line takes the whole weight
    if (f.state === "air") T = inp.bow && !inp.reel ? 0.25 : 1.25;
    if (f.state === "hole" && reeling) T = Math.max(T, 0.92);
    // the squid's arms on the line
    if (S0.grab && clock > (f.grabN || 0)) { f.grabN = clock + rnd(3, 6); f.grabT = 0.45; sfx("tongue"); }
    if (f.grabT > 0) { f.grabT -= dt; T += 0.35; }
    // side-pressure: the rod held against the way it's swimming turns it and tires it
    const latv = (f.vx * -uy + f.vy * ux) / Math.max(1, S0.spd), sideK = side === 0 ? 1 : Math.sign(latv) === -side ? 1.8 : Math.sign(latv) === side ? 0.6 : 1.1;
    if (side !== 0 && Math.sign(latv) === -side && Math.random() < dt * 0.8 && f.state !== "hole") f.lat = side;
    f.T += (clamp(T, 0, 1.4) - f.T) * Math.min(1, dt * 10);
    // ---- tiring: only while the needle is in the green
    const green = f.T > 0.34 && f.T < 0.82;
    if (green) f.sta = Math.max(0, f.sta - dt * sideK / S0.sta); else if (f.T < 0.15) f.sta = Math.min(1, f.sta + dt * 0.03);
    // ---- breaking, or losing it
    if (f.T > 1) { f.over += dt; if (f.over > (f.state === "air" ? 0.18 : 0.35)) return lose(f.state === "air" ? "It threw the hook in the air." : "SNAP. The line's gone.", f.state === "air" ? "When it leaps, press S and stop reeling" : "Let it run when it runs"); } else f.over = Math.max(0, f.over - dt);
    if (f.T < 0.08) { f.slack += dt; if (f.slack > 1.9) return lose("The hook pulled free.", "Keep a little tension on it"); } else f.slack = 0;
    // ---- brought in
    const dpier = Math.hypot(f.x - P.x, (f.y - P.y) / 0.8);
    if (dpier < 40 || Math.hypot(f.x - tip.x, f.y - tip.y) < 30 || (f.Ln <= 14 && nd < 44)) { if (f.sta < 0.3) return landFish(); if (f.state !== "run" && f.state !== "jet") { f.state = "run"; f.sT = clock + rnd(1.2, 2.2); say("It's not done yet.", ""); } }
    if (S0.ink && clock > (f.inkN || 0) && f.state !== "hole") { f.inkN = clock + rnd(7, 11); f.ink = clock + 2.4; ink.push({ x: f.x, y: f.y, t0: clock }); sfx("squelch"); f.state = "jet"; f.sT = clock + 1.1; }
    // reeling: a click now and then
    if (reeling && clock - (f.clickT || 0) > 0.14) { f.clickT = clock; sfx("clack"); }
    if (f.depth < 0.35 && f.T > 0.6 && Math.random() < dt * 8) splash(f.x, f.y, 3);
  }
  function nextState(f, S0) {
    const r = Math.random();
    if (S0.leap && f.state !== "leapW" && f.state !== "air" && r < 0.32) { f.state = "leapW"; f.sT = clock + 0.8; return; }
    if (f.state === "leapW") { f.state = "air"; f.air = 0; f.sT = clock + 1.1; splash(f.x, f.y, 12); sfx("splash"); return; }
    if (S0.hole && f.state === "run" && r < 0.4) { f.state = "hole"; f.holeSide = Math.random() < 0.5 ? -1 : 1; f.holeFree = 0; f.sT = clock + 5; say("It's holed up in the reef.", f.holeSide < 0 ? "Hold the rod right (D) and pull" : "Hold the rod left (A) and pull"); return; }
    if (f.state === "hole") { f.state = "rest"; f.sT = clock + 1.5; return; }
    if (S0.dive && f.state !== "dive" && r < 0.15 && f.sta > 0.4) { f.state = "dive"; f.sT = clock + 6; say("It's diving!", "Pull hard"); return; }
    if (S0.runs && r < 0.5 && f.sta > 0.2) { f.state = "run"; f.sT = clock + rnd(2.5, 4); f.lat = Math.random() < 0.5 ? -1 : 1; return; }
    f.state = r < 0.45 ? "rest" : r < 0.75 ? "turn" : "run"; f.sT = clock + (f.state === "rest" ? rnd(1, 2.4) : rnd(0.8, 2));
    if (Math.random() < 0.4) f.lat = -f.lat;
    if (S0.hop && f.state === "run" && Math.random() < 0.3) splash(f.x, f.y, 8);
  }
  function splash(x, y, n) { rings.push({ x, y, t0: clock, r: 4 + n * 0.6 }); for (let k = 0; k < n; k++) drops.push({ x, y, z: 0, vx: rnd(-50, 50), vy: rnd(-20, 20), vz: rnd(40, 100), t0: clock }); }
  function lose(t, sub) { say(t, sub); sfx("pop"); fish = null; st = "lost"; setTimeout(() => { if (st === "lost") { st = "aim"; if (!F.continue()) F.stop(); } }, 1600); }
  function landFish() {
    const f = fish, Fd = D().FISH[f.sp], cm = Math.round(Fd.cm[0] + (Fd.cm[1] - Fd.cm[0]) * Math.pow(f.sz, 1.6)), X = D().state();
    const L = X.log[f.sp] || (X.log[f.sp] = { n: 0, best: 0 }), first = !L.n, best = cm > L.best && L.n > 0; L.n++; L.best = Math.max(L.best, cm);
    D().addFish(f.sp); if (f.sp === "tropical" && !X.trop.includes(f.v)) X.trop.push(f.v);
    f.lift = 0; f.cm = cm; st = "land"; card = { sp: f.sp, v: f.v, cm, first, best, t0: clock + 0.8 }; sfx("splash"); setTimeout(() => sfx("pickup"), 700);
    splash(f.x, f.y, 14); G() && G().save && G().save();
  }

  // ---------------------------------------------------------------- drawing (in the world)
  const SEA = [30, 110, 140];
  F.camera = () => { if (!F.active || !P) return null; const o = fish || lure; if (!o) { const a = aimA; return { x: P.x + Math.cos(a) * 60, y: P.y - 12 + Math.sin(a) * 40 }; } return { x: (P.x + o.x) / 2, y: (P.y - 12 + o.y) / 2 }; };
  F.drawables = function () {
    if (!P) return [];
    return [{ x: P.x, y: P.y + 2, draw: drawRodLine }, { x: P.x, y: (fish || lure || P).y - 60, draw: drawWater }];
  };
  function drawWater(ctx, ox, oy, t) {
    // rings on the water
    for (const r of rings) { const u = (clock - r.t0) / 1.4, R = r.r + u * 14; ctx.fillStyle = `rgba(230,250,255,${0.5 * (1 - u)})`; for (let a = 0; a < TAU; a += 1 / Math.max(4, R)) ctx.fillRect(Math.round(r.x + Math.cos(a) * R - ox), Math.round(r.y + Math.sin(a) * R * 0.5 - oy), 1, 1); }
    for (const c of ink) { const u = (clock - c.t0) / 4; for (let k = 0; k < 40; k++) { const a = k * 2.4, rr = (6 + u * 30) * Math.sqrt((k + 1) / 40); ctx.fillStyle = `rgba(10,6,16,${0.55 * (1 - u)})`; ctx.fillRect(Math.round(c.x + Math.cos(a) * rr - ox - 2), Math.round(c.y + Math.sin(a) * rr * 0.6 - oy - 1), 4, 3); } }
    // the shadow coming to the bait
    if (lure && lure.fishIn && st === "wait") { const fi = lure.fishIn, x = lure.x + Math.cos(fi.ang) * fi.r, y = lure.y + Math.sin(fi.ang) * fi.r * 0.6; shadowFish(ctx, fi.sp, x - ox, y - oy, fi.ang + Math.PI / 2, t, 0.85); }
    if (fish && st !== "land" && st !== "card" && fish.state !== "air") {
      const a = Math.atan2(fish.vy, fish.vx) || fish.a; fish.a = a;
      drawFish(ctx, fish, fish.x - ox, fish.y - oy, a, t);
      // the wake where the line cuts the water
      if (fish.T > 0.5 && fish.depth < 0.6) { ctx.fillStyle = "rgba(230,250,255,0.55)"; for (let k = 1; k < 6; k++) { const bx = fish.x - Math.cos(a) * k * 3 - ox, by = fish.y - Math.sin(a) * k * 3 - oy; ctx.fillRect(Math.round(bx - Math.sin(a) * k), Math.round(by + Math.cos(a) * k * 0.5), 1, 1); ctx.fillRect(Math.round(bx + Math.sin(a) * k), Math.round(by - Math.cos(a) * k * 0.5), 1, 1); } }
    }
  }
  // the hooked fish under the water: its body from above, sunk by its depth; a swordfish in the air is drawn on its side
  const holder = {};
  function drawFish(ctx, f, X, Y, a, t) {
    const Dd = FA.S[f.sp === "tropical" ? f.v : f.sp] || FA.S.tang, Lb = f.sp === "tropical" ? 14 : f.sp === "muhee" ? 46 : Math.min(60, (Dd.len || 40) * 0.9);
    if (f.sp === "muhee") return squidTop(ctx, f, X, Y, a, t);
    const S2 = Math.ceil(Lb * 2.6 + 10), B = RS.buf(holder, "f" + f.sp, S2, S2); B.clear();
    const pts = FA.spine(S2 / 2 + Math.cos(a) * Lb / 2, S2 / 2 + Math.sin(a) * Lb / 2, a, Lb, f.ph, 0.1 + f.T * 0.06, { stiff: f.sp === "ahi" ? 0.7 : 0.45 });
    FA.topBody(B, pts, f.sp === "tropical" ? Object.assign({}, Dd, { tw: [[0, 0.04], [0.2, 0.13], [0.6, 0.12], [1, 0.03]] }) : Dd, { fin: Math.sin(f.ph) });
    FA.outline(B, 0.4); FA.sink(B, 0.2 + f.depth * 0.7, SEA); B.draw(ctx, X, Y);
  }
  function shadowFish(ctx, sp, X, Y, a, t, depth) {
    const Lb = sp === "tropical" ? 12 : sp === "muhee" ? 40 : 34, S2 = Math.ceil(Lb * 2.6 + 10), B = RS.buf(holder, "s" + sp, S2, S2); B.clear();
    const Dd = FA.S[sp === "tropical" ? "tang" : sp] || FA.S.tang;
    if (sp === "muhee") { for (let k = 0; k < Lb; k++) for (let q = -3; q <= 3; q++) B.put(S2 / 2 + Math.cos(a) * (k - Lb / 2) - Math.sin(a) * q, S2 / 2 + Math.sin(a) * (k - Lb / 2) + Math.cos(a) * q, [20, 30, 40]); }
    else FA.topBody(B, FA.spine(S2 / 2 + Math.cos(a) * Lb / 2, S2 / 2 + Math.sin(a) * Lb / 2, a, Lb, t * 6, 0.1), Dd, {});
    FA.sink(B, depth, SEA); ctx.globalAlpha = 0.7; B.draw(ctx, X, Y); ctx.globalAlpha = 1;
  }
  // the squid from above: a long red mantle, fins at its tip, the arms trailing in a bunch and its two tentacles
  function squidTop(ctx, f, X, Y, a, t) {
    const Lb = 40, S2 = 140, B = RS.buf(holder, "sq", S2, S2); B.clear(); const ca = Math.cos(a), sa = Math.sin(a), C0 = S2 / 2;
    const R = [[70, 14, 14], [120, 30, 24], [168, 60, 40], [210, 110, 76]];
    // it swims mantle first: the mantle's tip leads
    for (let k = 0; k < Lb; k++) { const s = k / Lb, w = 2 + 5 * Math.sin(Math.min(1, s * 1.3) * Math.PI * 0.5), cx = C0 + ca * (Lb / 2 - k), cy = C0 + sa * (Lb / 2 - k); for (let q = -w; q <= w; q += 0.5) B.put(cx - sa * q, cy + ca * q, R[clamp(Math.round(2.4 - Math.abs(q) / w * 1.6 + PAL.bayer((cx + q) | 0, cy | 0) * 0.6), 0, 3)]); if (k < 9) for (let q = -w - (9 - k) * 0.9; q <= w + (9 - k) * 0.9; q += 0.5) if (Math.abs(q) > w) B.put(cx - sa * q, cy + ca * q, R[1]); }
    for (let arm = 0; arm < 10; arm++) { let px = C0 - ca * Lb / 2, py = C0 - sa * Lb / 2, aa = a + Math.PI + (arm - 4.5) * 0.05; const len = arm < 8 ? 16 : 34; for (let k = 0; k < len; k++) { aa += Math.sin(t * 3 + k * 0.3 + arm) * 0.04; px += Math.cos(aa); py += Math.sin(aa); B.put(px, py, arm < 8 ? R[2] : k > len - 6 ? R[3] : R[1]); } }
    FA.outline(B, 0.4); FA.sink(B, 0.25 + f.depth * 0.6, SEA); B.draw(ctx, X, Y);
  }
  // the rod and the line
  function drawRodLine(ctx, ox, oy, t) {
    if (!P) return;
    const tip = tipOf(), hx = P.x + Math.cos(tip.a) * 4, hy = P.y - 14;
    // the rod: koa butt and a cork grip, the blank tapering, bending toward the line under tension
    const bend = fish ? clamp(fish.T, 0, 1.2) : st === "load" ? -power * 0.3 : 0, N = 12;
    let px = hx, py = hy; const seg = [];
    for (let k = 0; k <= N; k++) { const u = k / N, x = hx + (tip.x - hx) * u, y = hy + (tip.y - hy) * u + Math.sin(u * Math.PI * 0.5) * u * bend * 10; seg.push([x, y]); }
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < N; k++) { const [x0, y0] = seg[k], [x1, y1] = seg[k + 1]; const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) || 1; for (let j = 0; j <= n; j++) { const x = Math.round(x0 + (x1 - x0) * j / n - ox), y = Math.round(y0 + (y1 - y0) * j / n - oy), w = k < 5 ? 2 : 1;
      if (pass === 0) { ctx.fillStyle = "#140a06"; ctx.fillRect(x - 1, y - 1, w + 2, 3); continue; }
      ctx.fillStyle = k < 2 ? "#d8b080" : k < 3 ? "#2a1810" : k % 4 === 0 ? "#e8d8a0" : "#7a4a26"; ctx.fillRect(x, y, w, 1); if (k >= 3) { ctx.fillStyle = "#d8a868"; ctx.fillRect(x, y - 1 + (w > 1 ? 0 : 1), 1, 1); } } }
    // the reel: a little spool, its handle turning while you wind
    const rx = seg[2][0], ry = seg[2][1] + 3, spin = inp.reel ? clock * 14 : 0; ctx.fillStyle = "#2a2a30"; ctx.fillRect(Math.round(rx - 2 - ox), Math.round(ry - 2 - oy), 4, 4); ctx.fillStyle = "#c8c8d0"; ctx.fillRect(Math.round(rx - 1 - ox), Math.round(ry - 1 - oy), 2, 2); ctx.fillStyle = "#e8e0d0"; ctx.fillRect(Math.round(rx + Math.cos(spin) * 3 - ox), Math.round(ry + Math.sin(spin) * 2 - oy), 1, 1);
    const tp = seg[N];
    // the line: a sag when slack, a straight bright thread when taut, trembling near breaking
    const end = st === "fly" || st === "wait" ? lure : fish && st === "fight" ? fish : fish && st === "land" ? null : null;
    if (end) {
      const ex = end.x, ey = end.y - (end.z || 0) - (st === "wait" && lure ? lure.bob || 0 : 0), T = fish && st === "fight" ? fish.T : st === "fly" ? 0.2 : 0.15, sag = Math.max(0, (0.5 - T)) * 40 * (fish ? 1 : 0.6);
      const n = Math.ceil(Math.hypot(ex - tp[0], ey - tp[1]) / 1.5);
      for (let k = 0; k <= n; k++) { const u = k / n, x = tp[0] + (ex - tp[0]) * u, y = tp[1] + (ey - tp[1]) * u + Math.sin(u * Math.PI) * sag + (T > 0.85 && k % 2 ? Math.sin(clock * 90) : 0); ctx.fillStyle = T > 0.82 ? "rgba(255,240,220,0.95)" : "rgba(232,244,244,0.75)"; ctx.fillRect(Math.round(x - ox), Math.round(y - oy), 1, 1); }
    }
    // the float: red over white, riding; nibbles dip it, the bite pulls it under
    if (lure && st !== "fight") {
      const dip = lure.bite > 0 ? 3 : lure.nibT > 0 ? 1 : 0, X = Math.round(lure.x - ox), Y = Math.round(lure.y - (lure.z || 0) + (lure.bob || 0) + dip - oy);
      if (dip < 3) { ctx.fillStyle = "#f4f0e8"; ctx.fillRect(X - 1, Y - 1, 3, 2); ctx.fillStyle = "#d83a2a"; ctx.fillRect(X - 1, Y - 3, 3, 2); ctx.fillStyle = "#ffffff"; ctx.fillRect(X - 1, Y - 3, 1, 1); }
      if (lure.bite > 0) { ctx.fillStyle = "#ffe08a"; ctx.fillRect(X - 1, Y - 18, 3, 7); ctx.fillRect(X - 1, Y - 9, 3, 2); }
    }
    // a fish in the air (the swordfish's leap, a mahi's hop): on its side, arcing, flinging water
    if (fish && fish.state === "air") {
      const u = fish.air, h = Math.sin(u * Math.PI) * 46, im = FA.side(fish.sp, Math.round((FA.S[fish.sp].len || 40) * 0.8)), fl = Math.cos(fish.a) < 0;
      ctx.save(); ctx.translate(Math.round(fish.x - ox), Math.round(fish.y - h - oy)); ctx.rotate((u - 0.5) * 1.6 * (fl ? -1 : 1)); if (fl) ctx.scale(-1, 1); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, -im.ox - im.L / 2, -im.oy); ctx.restore();
      if (Math.random() < 0.6) drops.push({ x: fish.x, y: fish.y, z: h, vx: rnd(-20, 20), vy: 0, vz: rnd(-20, 20), t0: clock });
    }
    // landed: lifted out on the line, flapping
    if (fish && (st === "land" || st === "card")) {
      const u = clamp(fish.lift, 0, 1), x = fish.x + (P.x + 14 - fish.x) * u, y = fish.y + (P.y - 30 - fish.y) * u - Math.sin(u * Math.PI) * 20, im = FA.side(fish.sp === "tropical" ? fish.v : fish.sp, fish.sp === "tropical" ? 14 : Math.min(44, Math.round((FA.S[fish.sp].len || 40) * 0.6)));
      ctx.save(); ctx.translate(Math.round(x - ox), Math.round(y - oy)); ctx.rotate(Math.PI / 2 + Math.sin(clock * 16) * 0.25); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, -im.ox, -im.oy); ctx.restore();
      for (let k = 0; k <= 10; k++) { ctx.fillStyle = "rgba(232,244,244,0.75)"; ctx.fillRect(Math.round(tp[0] + (x - tp[0]) * k / 10 - ox), Math.round(tp[1] + (y - tp[1]) * k / 10 - oy), 1, 1); }
    }
    for (const d of drops) { ctx.fillStyle = clock - d.t0 < 0.3 ? "#ffffff" : "rgba(220,244,255,0.8)"; ctx.fillRect(Math.round(d.x - ox), Math.round(d.y - d.z - oy), 1, 1); }
  }
  F.glow = (g, ox, oy) => { if (lure && lure.bite > 0) window.Enemies.lib.glow(g, lure.x - ox, lure.y - oy, 18, "255,230,150", 0.5); };

  // ---------------------------------------------------------------- the HUD: aim and power, the tension gauge, the catch
  F.hud = function (s, VW, VH, u, t, cam) {
    if (!P) return;
    const R = (c, x, y, w, h) => { s.fillStyle = c; s.fillRect(Math.round(x * u), Math.round(y * u), Math.ceil(w * u), Math.ceil(h * u)); };
    const T2 = (txt, x, y, size, col, al) => { s.font = `${size * u}px 'Pixelify Sans', monospace`; s.textAlign = al || "center"; s.textBaseline = "top"; s.fillStyle = "#120a06"; s.fillText(txt, (x + 0.5) * u, (y + 0.5) * u); s.fillStyle = col; s.fillText(txt, x * u, y * u); };
    const hx = P.x - cam.x, hy = P.y - cam.y;
    if (st === "aim" || st === "load") {
      // where it will land: a soft glint on the water; the power: an arc of koa filling over the hero
      const L = landing(); if (L) { const x = L.x - cam.x, y = L.y - cam.y, pul = 2 + Math.sin(t * 6); R("rgba(255,240,200,0.8)", x - pul, y, pul * 2 + 1, 1); R("rgba(255,240,200,0.8)", x, y - pul * 0.6, 1, pul * 1.2 + 1); }
      const bx = hx - 18, by = hy - 52; R("#1a0e08", bx - 1, by - 1, 38, 6); R("#3a2618", bx, by, 36, 4); R(power > 0.85 ? "#ffe08a" : "#c8a050", bx, by, 36 * power, 4); R("#fff6dc", bx + 36 * 0.88, by - 1, 1, 6);
      T2(st === "aim" ? "Hold J to load the rod · A/D aim · B bait · Esc stop" : "Let go at the top", VW / 2, 16, 6, "#fff6dc");
      T2(`Bait: ${bait.kind === "shard" ? Gear.ELEMENTS[bait.k].name + " shard" : Gear.SHELLS[bait.k].name}`, VW / 2, 26, 5, "#c8b494");
    }
    if (st === "wait") T2(lure.bite > 0 ? "NOW!" : lure.fishIn ? "Something's there... wait for it to go under" : "Wait · A/D twitch the bait · hold J to reel in", VW / 2, 16, lure.bite > 0 ? 10 : 6, lure.bite > 0 ? "#ffe08a" : "#fff6dc");
    if (st === "fight" && fish) {
      // the gauge: a koa frame, the green band, the needle (hidden under ink)
      const gx = Math.min(VW - 26, hx + 30), gy = Math.max(20, hy - 90), gh = 70, f = fish;
      R("#1a0e08", gx - 2, gy - 2, 12, gh + 4); R("#6a4024", gx - 1, gy - 1, 10, gh + 2); R("#2a1a12", gx, gy, 8, gh);
      R("#3a7a3a", gx, gy + gh * (1 - 0.82), 8, gh * (0.82 - 0.34)); R("#7a2a22", gx, gy, 8, gh * (1 - 1)); R("#8a3a2a", gx, gy, 8, gh * 0.12);
      const inked = f.ink && clock < f.ink;
      if (inked) { for (let k = 0; k < 14; k++) R("#0a0610", gx - 3 + ((k * 7) % 12), gy + ((k * 13) % gh), 6, 5); T2("?", gx + 4, gy + gh / 2 - 4, 8, "#c8b8ff"); }
      else { const ny = gy + gh * (1 - clamp(f.T, 0, 1.05)); R(f.T > 1 ? "#ff6a4a" : "#fff6dc", gx - 3, ny - 1, 14, 2); }
      // its strength: a fish icon and a bar emptying as it tires
      const bx = gx - 4, by = gy + gh + 6; R("#1a0e08", bx - 1, by - 1, 18, 5); R("#3a2618", bx, by, 16, 3); R("#6ac8e8", bx, by, 16 * f.sta, 3);
      T2(`${Math.round(f.Ln / 8)} m`, gx + 4, gy - 12, 5, "#c8b494");
      const tip = f.state === "air" ? "IT LEAPS! S: drop the rod · stop reeling" : f.state === "hole" ? "Holed up: rod to the side, steady pull" : f.state === "dive" ? "It's diving: pull hard!" : f.state === "run" || f.state === "jet" ? "It's running: let it" : "Reel! · A/D rod against it";
      T2(tip, VW / 2, 16, 6, f.state === "air" ? "#ffe08a" : "#fff6dc");
    }
    if (msg && clock - msg.t0 < 2.6) { T2(msg.t, VW / 2, 40, 8, "#ffe08a"); if (msg.sub) T2(msg.sub, VW / 2, 52, 5, "#c8b494"); }
    if (st === "card" && card) drawCard(s, VW, VH, u, t, R, T2);
  };
  function drawCard(s, VW, VH, u, t, R, T2) {
    const Fd = D().FISH[card.sp], im = FA.side(card.sp === "tropical" ? card.v : card.sp, card.sp === "muhee" ? 80 : card.sp === "tropical" ? 30 : Math.min(84, (FA.S[card.sp].len || 40) * 1.4));
    const pw = Math.max(200, Math.min(VW - 20, im.width + 40)), ph = im.height + 70, x0 = Math.round((VW - pw) / 2), y0 = Math.round((VH - ph) / 2) - 10;
    R("rgba(6,4,10,0.55)", 0, 0, VW, VH);
    R("#1a0e08", x0 - 3, y0 - 3, pw + 6, ph + 6); R("#6a4024", x0 - 2, y0 - 2, pw + 4, ph + 4);
    for (let k = 0; k < pw; k += 4) { R((k / 4) % 2 ? "#b88a4a" : "#8a6234", x0 + k, y0, 4, 3); R((k / 4) % 2 ? "#b88a4a" : "#8a6234", x0 + k, y0 + ph - 3, 4, 3); }
    R("#1c3a4a", x0, y0 + 3, pw, ph - 6);
    // the water behind it: soft bands of light
    for (let y = 0; y < ph - 6; y += 2) R(`rgba(120,200,230,${0.04 + 0.03 * Math.sin(y * 0.3 + t * 2)})`, x0, y0 + 3 + y, pw, 1);
    const bob = Math.round(Math.sin(t * 2) * 1.5);
    s.imageSmoothingEnabled = false; s.drawImage(im, Math.round((VW / 2 - im.width / 2) * u), Math.round((y0 + 14 + bob) * u), im.width * u, im.height * u);
    T2(Fd.name.toUpperCase(), VW / 2, y0 + im.height + 20, 9, "#ffe08a");
    T2(`${Fd.en || (card.sp === "tropical" ? FA.S[card.v].name + " (" + FA.S[card.v].en + ")" : "")} · ${card.cm} cm${card.first ? " · first one!" : card.best ? " · biggest yet!" : ""}`, VW / 2, y0 + im.height + 33, 5, card.first || card.best ? "#9ae8a0" : "#c8b494");
    T2("J: fish again · Esc: put the rod away", VW / 2, y0 + ph - 14, 5, "#a89478");
  }
})();
