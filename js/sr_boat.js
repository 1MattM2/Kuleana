// Nā Ala Kai: the boat. ʻIwa, a small wooden sailboat (Nalu's, rented to you): sailing physics, the wake, the sail,
// Nalu at the helm and you at the rod, and the camera that follows her. Design: docs/SEA_ROADS.md ("The living sea
// and the boat"); greybox M0, built host-authoritative but sailed solo.
//
// Sailing: the wind comes from SRTime.wind (srClock, never K.windStrength). The apparent wind (true wind minus the
// boat's own motion) meets the sail at an angle of attack set by the sheet: too loose and the sail luffs (shakes, no
// drive), about right and it draws (lift, mostly forward on a reach), too tight and it stalls (drag, heel, little
// drive). Points of sail fall out of that: in irons inside ~40 degrees of the wind, fastest on a beam reach, a run is
// pushed by drag. The keel resists sideways slip (some leeway remains), the sideways force heels the boat, rudder
// authority grows with speed, hard turns bleed speed and lean her out, and the swell rocks, heaves and slows her.
// Rocks, reef, shore, the pier and water too shallow for her draft at the present tide stop her with a bump.
//
// Drawing: every frame the hull, deck, mast, sail and crew are rasterised per pixel from smooth maths (STYLE §3) into
// a small buffer, so she can face any heading and roll and pitch continuously: the hull's side shows where it faces
// the camera, the deck tilts with the heel, the mast leans, the sail's belly fills with the wind and ripples when it
// luffs, a pennant at the masthead streams with the apparent wind. Under her: a shadow (sail included) by day, the
// bow wave, and a lasting V-wake whose arms keep spreading and fading, with foam bubbles drifting off it.
//
// Keys: A/D or Left/Right steer, W/S or Up/Down haul in / ease out the sheet, T Nalu trims for you, X hoist or furl
// the sail. Touch (layout "sr_sail", js/sr_touch.js): push the stick toward where you want to go; Nalu trims; SAIL, TRIM,
// and a SHEET slider while you trim yourself.
//
// window.SRBoat: see the API at the bottom. SR.boat is the state object (x, y, h, speed, ...).
(function () {
  const L = 46, BEAM = 16, HF = 4, MAST_U = 7, MH = 36, BOOM = 22, BOOM_Z = 4;
  // (one knot is 12 px/s for the boat and for the wind alike: SR's HUD shows the wind as speed x 20 kt, so 240 px/s per unit)
  const PX_PER_KT = 12, WIND_PX = 20 * PX_PER_KT, DRAFT = 0.3, K_SAIL = 0.0022, K_WIND = 0.3 * K_SAIL, WAKE_LIFE = 8, HULL_V = 66;
  const BW = 132, BH = 132, BOX = 66, BOY = 84;              // the boat's paint buffer and where her waterline centre sits in it
  const TAU = Math.PI * 2;
  const ang = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const halfW = (u) => { const q = u / (L / 2); return (BEAM / 2) * (q < 0 ? 1 - 0.28 * q * q : Math.pow(Math.max(0, 1 - Math.pow(q, 2.2)), 0.6)); };
  const POS = ["In irons", "Close-hauled", "Close reach", "Beam reach", "Broad reach", "Running"];
  const pointOfSail = (a) => (a < 0.68 ? 0 : a < 0.95 ? 1 : a < 1.35 ? 2 : a < 1.85 ? 3 : a < 2.6 ? 4 : 5);

  const B = {
    x: 0, y: 0, h: Math.PI / 2, vx: 0, vy: 0, w: 0, rud: 0, sheet: 0.55, auto: false, furl: 0, furlTo: 0,
    roll: 0, rollV: 0, pitch: 0, pitchV: 0, heave: 0, boom: 0.6, luff: 0, fill: 0, aoa: 0, alpha: 0, lee: 1,
    vf: 0, vl: 0, speed: 0, kt: 0, pos: 0, aground: false, rodSide: 1, shake: 0, aw: { x: 0, y: 0, s: 0, to: 0 },
    depth: 0, stall: false, irons: false,
  };
  const hist = [], bubbles = [], spray = [];
  let lastEmit = null, creakT = 0, rollPeak = 0, lastRollV = 0, slapT = 0, lastPhi = 0, fillT = 0, luffHi = false, bumpT = 0, hintT = 0, camV = { x: 0, y: 0 };

  // (the touch layout, "sr_sail", is js/sr_touch.js's: the stick sets the heading you want, read below)

  // ---------------------------------------------------------------- init / save
  function init(S, saved) {
    const W = window.SRWorld; W && W.build();
    const sp = W ? W.spawn : { x: 400, y: 400, h: Math.PI / 2 };
    const ok = saved && Number.isFinite(saved.x) && Number.isFinite(saved.y) && W && !W.blocked(saved.x, saved.y);
    B.x = ok ? saved.x : sp.x; B.y = ok ? saved.y : sp.y; B.h = ok && Number.isFinite(saved.h) ? saved.h : sp.h;
    B.vx = B.vy = B.w = B.rud = 0; B.roll = B.rollV = B.pitch = B.pitchV = 0;
    B.sheet = saved && Number.isFinite(saved.sheet) ? saved.sheet : 0.55;
    B.auto = saved && saved.auto !== undefined ? !!saved.auto : true;      // Nalu trims until you take the sheet (W/S)
    B.furl = B.furlTo = saved && saved.furl ? 1 : 0;
    B.boom = 0.6; B.rodSide = 1;
    hist.length = 0; bubbles.length = 0; spray.length = 0; lastEmit = null; hintT = 14;
    S.boat = B;
    camTo(S, true);
  }
  const save = () => ({ x: Math.round(B.x), y: Math.round(B.y), h: Math.round(B.h * 1000) / 1000, sheet: Math.round(B.sheet * 100) / 100, auto: B.auto, furl: B.furlTo });

  // ---------------------------------------------------------------- input
  const STEER = { KeyA: 1, KeyD: 1, ArrowLeft: 1, ArrowRight: 1, KeyW: 1, KeyS: 1, ArrowUp: 1, ArrowDown: 1 };
  function key(code, down, repeat, S) {
    if (STEER[code]) { if (down && !B.cmd && (code === "KeyW" || code === "KeyS" || code === "ArrowUp" || code === "ArrowDown") && B.auto && !S.TOUCH) { B.auto = false; S.toast("", "You take the sheet", 1.6); } return true; }
    if (code === "KeyT") { if (down && !repeat) { B.auto = !B.auto; S.toast("", B.auto ? "Nalu trims the sail" : "You take the sheet", 2); } return true; }
    if (code === "KeyX") { if (down && !repeat) { B.furlTo = B.furlTo ? 0 : 1; S.toast("", B.furlTo ? "Sail down" : "Sail up", 1.6); } return true; }
    return false;
  }

  // ---------------------------------------------------------------- physics
  function update(dt, S) {
    const E = S.env, Wd = window.SRWorld; if (!E || !Wd) return;
    const keys = S.keys;
    // the helm (while you fish, the angler module may hold it: B.cmd = { steer, trim: "spill"|"auto", scull } )
    const cmd = B.cmd;
    let steer = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const st = window.TouchPad && TouchPad.axes && TouchPad.axes.stick;
    if (st && st.active && st.mag > 0.35 && !(cmd && cmd.noStick)) {
      // the stick points where you want to go; a heading inside the no-go zone is held close-hauled on its side, and
      // without way on her she can't tack through the eye of the wind, so then she bears away the long way round
      const upw = E.wind.dir + Math.PI; let tgt = Math.atan2(st.y, st.x);
      const off = ang(tgt - upw); if (Math.abs(off) < 0.78) tgt = upw + (off >= 0 ? 0.78 : -0.78);
      let d = ang(tgt - B.h); const u = ang(upw - B.h);
      if (Math.hypot(B.vx, B.vy) < 40 && Math.sign(u) === Math.sign(d) && Math.abs(u) < Math.abs(d)) d -= Math.sign(d) * TAU;
      steer = clamp(d * 1.8, -1, 1);
    }
    if (cmd && cmd.steer !== undefined && cmd.steer !== null) steer = cmd.steer;
    B.rud += (steer - B.rud) * Math.min(1, dt * 6);
    const trim = cmd && cmd.trim ? 0 : (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    if (trim) B.sheet = clamp(B.sheet + trim * 0.55 * dt, 0, 1);
    if (cmd && cmd.trim === "spill") B.sheet += (1 - B.sheet) * Math.min(1, dt * 2);      // Nalu lets the sail fly: she drifts
    B.furl += (B.furlTo - B.furl) * Math.min(1, dt * 2.2);
    const up = 1 - B.furl;
    // the wind over the deck
    const wv = E.wind, twx = wv.x * WIND_PX, twy = wv.y * WIND_PX;
    const awx = twx - B.vx, awy = twy - B.vy, aws = Math.hypot(awx, awy), awTo = Math.atan2(awy, awx);
    B.aw.x = awx; B.aw.y = awy; B.aw.s = aws; B.aw.to = awTo;
    const rel = ang(awTo + Math.PI - B.h), alpha = Math.abs(rel), lee = rel > 0 ? -1 : 1;
    B.alpha = alpha; B.lee = lee; B.pos = pointOfSail(alpha);
    if ((B.auto && !(cmd && cmd.trim)) || (cmd && cmd.trim === "auto")) { const want = clamp(alpha - 0.32, 0.1, 1.48); B.sheet += ((want - 0.1) / 1.38 - B.sheet) * Math.min(1, dt * 2.5); }
    // the boom: let out to the sheet's length, or as far as the wind blows it; it swings across when you tack or gybe
    const free = Math.min(alpha, 1.48), lim = 0.1 + B.sheet * 1.38, dT = Math.min(lim, free);
    const gustFlut = Math.sin(S.time * 9) * 0.02 * wv.gust;
    B.boom += (lee * dT + gustFlut - B.boom) * Math.min(1, dt * (Math.sign(B.boom) !== lee ? 3.2 : 6));
    const delta = Math.abs(B.boom), right = Math.sign(B.boom) === lee || delta < 0.04;
    const aoa = right ? alpha - delta : 0;
    B.aoa = aoa;
    let CL = aoa <= 0 ? 0 : aoa < 0.42 ? 1.5 * Math.sin((aoa / 0.42) * Math.PI / 2) : Math.max(0.1, 1.5 - (aoa - 0.42) * 1.1);
    const CD = 0.1 + 1.3 * Math.sin(Math.min(Math.max(aoa, 0), Math.PI / 2)) ** 2;
    const luff = up > 0.3 ? (aoa < 0.13 ? 1 - Math.max(0, aoa) / 0.13 : 0) : 0;
    CL *= 1 - luff * 0.85;
    B.luff += (luff - B.luff) * Math.min(1, dt * 8);
    B.fill += ((up * clamp(CL / 1.4, 0, 1) * (0.7 + 0.3 * Math.min(1, aws / 120))) - B.fill) * Math.min(1, dt * 5);
    B.stall = up > 0.5 && aoa > 0.75 && alpha < 2.2; B.irons = up > 0.5 && alpha < 0.68;
    const q = K_SAIL * aws * aws * up;
    let drive = q * (CL * Math.sin(alpha) - CD * Math.cos(alpha)), latF = q * (CL * Math.cos(alpha) + CD * Math.sin(alpha));
    if (B.aground) drive *= 0.3;
    // body frame
    const fx = Math.cos(B.h), fy = Math.sin(B.h), rx = -fy, ry = fx;
    const vf = B.vx * fx + B.vy * fy, vl = B.vx * rx + B.vy * ry;
    // the swell: rocks her on the beam, pitches her head to sea, heaves her, and slows a small boat in rough water
    const sw = SRTime.swell(S.clock.t, S.seed), relS = ang(sw.dir - B.h), kk = TAU / 150;
    const phi = kk * (B.x * Math.cos(sw.dir) + B.y * Math.sin(sw.dir)) - (TAU * S.time) / sw.period;
    const phi2 = (TAU / 90) * (B.x * Math.cos(sw.dir + 0.7) + B.y * Math.sin(sw.dir + 0.7)) - (TAU * S.time) / (sw.period * 0.63);
    const rollSw = sw.h * (0.2 * Math.sin(phi) + 0.07 * Math.sin(phi2)) * (0.25 + 0.75 * Math.abs(Math.sin(relS)));
    const pitchSw = sw.h * (0.13 * Math.cos(phi) + 0.04 * Math.cos(phi2)) * (0.3 + 0.7 * Math.abs(Math.cos(relS)));
    B.heave = sw.h * (1.6 * Math.sin(phi + 0.6) + 0.5 * Math.sin(phi2));
    const rough = sw.h * 0.6 * (0.5 + 0.5 * Math.max(0, -Math.cos(relS)));
    // forces (mass 1): the sail along her axes, the windage along the apparent wind, the hull's drag, the keel
    // (past her hull speed, about 5.5 kt, she climbs her own bow wave: the drag rises steeply)
    const fdrag = (0.2 * vf + 0.003 * vf * Math.abs(vf) + 0.08 * Math.max(0, vf - HULL_V) ** 2) * (1 + rough) + Math.abs(B.w) * vf * 0.35;
    const keel = (2.5 + Math.abs(vf) * 0.08) * vl + 0.01 * vl * Math.abs(vl);
    const wind = K_WIND * aws * (1 + 0.6 * up);
    const af = drive - fdrag + (awx * fx + awy * fy) * wind + (cmd && cmd.scull ? cmd.scull * Math.max(0, 1 - Math.max(0, vf) / 40) : 0);
    const al = lee * latF * 0.35 - keel + (awx * rx + awy * ry) * wind;
    B.vx += (fx * af + rx * al) * dt; B.vy += (fy * af + ry * al) * dt;
    // the helm: rudder authority grows with way on her; stopped, the wind on her bow pushes it off downwind
    const auth = 0.2 + Math.min(1.2, Math.abs(vf) / 45), slow = 1 - Math.min(1, Math.abs(vf) / 30);
    B.w += (B.rud * 2.4 * auth * (vf < -2 ? -1 : 1) - B.w * 2.6 - Math.sin(rel) * 0.5 * slow * Math.min(1, aws / 80)) * dt;
    // heel: the sail's sideways push leans her away from the wind; a hard turn leans her out; then the swell
    const heel = lee * clamp(latF * 0.0045, 0, 0.42) + clamp(-B.w * vf * 0.004, -0.2, 0.2);
    B.rollV += (10 * (heel + rollSw - B.roll) - 2.6 * B.rollV) * dt; B.roll += B.rollV * dt;
    const accF = af; B.pitchV += (16 * (pitchSw - accF * 0.0016 - B.pitch) - 4 * B.pitchV) * dt; B.pitch += B.pitchV * dt;
    // move, then check her hull against the world
    const ox = B.x, oy = B.y, oh = B.h;
    B.h += B.w * dt; B.x += B.vx * dt; B.y += B.vy * dt;
    collide(S, Wd, ox, oy, oh);
    // what the rest of the game reads
    const f2x = Math.cos(B.h), f2y = Math.sin(B.h);
    B.vf = B.vx * f2x + B.vy * f2y; B.vl = B.vx * -f2y + B.vy * f2x;
    B.speed = Math.hypot(B.vx, B.vy); B.kt = B.speed / PX_PER_KT;
    B.depth = Wd.waterDepth(B.x, B.y); B.aground = B.depth < DRAFT;
    B.rodSide += ((B.rig && B.rig.side ? B.rig.side : lee) - B.rodSide) * Math.min(1, dt * (B.rig ? 4 : 1.2));
    if (B.shake > 0) B.shake = Math.max(0, B.shake - dt * 6);
    if (hintT > 0) hintT -= dt;
    wake(S, dt);
    sounds(S, dt, phi, relS, sw);
    camTo(S, false, dt);
    S.listener.x = B.x; S.listener.y = B.y;
    S.mix.wind = Math.min(1.3, aws / WIND_PX * 0.95); S.mix.windHz = clamp(0.25 + wv.gust * 1.4 + aws / WIND_PX * 0.3, 0, 1.2);
    S.mix.wash = Math.min(1, Math.abs(B.vf) / 70); S.mix.lap = 0.35 + 0.45 * sw.h; S.mix.surf = Wd.surfAt(B.x, B.y); S.mix.deep = 0;
    lastPhi = phi;
  }
  // the hull's sample points (local u along her, v to starboard)
  const HULL_PTS = [[L / 2 - 1, 0], [L / 4, 1], [L / 4, -1], [0, 1], [0, -1], [-L / 2 + 2, 0.9], [-L / 2 + 2, -0.9]].map(([u, k]) => [u, k * halfW(u)]);
  function collide(S, Wd, ox, oy, oh) {
    const at = (x, y, h, u, v) => [x + Math.cos(h) * u - Math.sin(h) * v, y + Math.sin(h) * u + Math.cos(h) * v];
    let hit = null;
    for (const [u, v] of HULL_PTS) {
      const [px, py] = at(B.x, B.y, B.h, u, v); let code = Wd.blocked(px, py, DRAFT);
      if (code === 3) { const [qx, qy] = at(ox, oy, oh, u, v); if (Wd.waterDepth(px, py) >= Wd.waterDepth(qx, qy) - 0.002) code = 0; }   // already in the shallows: she may always move toward deeper water
      if (code) { hit = { x: px, y: py, code, u, v }; break; }
    }
    if (!hit) return;
    B.x = ox; B.y = oy; B.h = oh;
    const n = Wd.normalAt(hit.x, hit.y), vn = B.vx * n.x + B.vy * n.y;
    if (vn < 0) { B.vx -= 1.25 * vn * n.x; B.vy -= 1.25 * vn * n.y; }
    B.vx *= 0.35; B.vy *= 0.35; B.w *= -0.3;
    B.x += n.x * 0.6; B.y += n.y * 0.6;
    const imp = Math.abs(vn);
    if (imp > 5 && S.time > bumpT) {
      bumpT = S.time + 0.45;
      B.shake = Math.min(3, imp / 14); B.rollV += Math.sign(hit.v || 1) * Math.min(1.2, imp * 0.025);
      window.Ambience && Ambience.sfx && Ambience.sfx(hit.code === 3 ? "sr_scrape" : "sr_bump");
      for (let k = 0; k < 10; k++) spray.push({ x: hit.x, y: hit.y, z: 1, vx: n.x * (10 + Math.random() * 30) + (Math.random() - 0.5) * 30, vy: n.y * (10 + Math.random() * 30) + (Math.random() - 0.5) * 30, vz: 30 + Math.random() * 40, life: 0.5 + Math.random() * 0.4, t: 0 });
      if (hit.code === 3 && S.time > (B.groundMsgT || 0)) { B.groundMsgT = S.time + 8; S.toast("", "Too shallow for her here: wait for the tide or find deeper water", 3); }
    }
  }

  // ---------------------------------------------------------------- the wake
  function wake(S, dt) {
    const t = S.time, fx = Math.cos(B.h), fy = Math.sin(B.h), rx = -fy, ry = fx, vf = Math.abs(B.vf);
    const bx = B.x + fx * (L / 2 - 6), by = B.y + fy * (L / 2 - 6);
    if (!lastEmit || Math.hypot(bx - lastEmit.x, by - lastEmit.y) > 2.2) {
      lastEmit = { x: bx, y: by };
      if (vf > 3) hist.push({ x: bx, y: by, sx: B.x - fx * (L / 2 - 1), sy: B.y - fy * (L / 2 - 1), nx: rx, ny: ry, v: vf, t0: t, j: Math.random() });
    }
    while (hist.length && (t - hist[0].t0 > WAKE_LIFE || hist.length > 320)) hist.shift();
    // foam bubbles: off the transom and along the young arms, drifting with the wind and slowing, then popping
    const wv = S.env.wind;
    let n = vf * dt * 0.5; while (n > 0 && bubbles.length < 280) { if (Math.random() < n) { const s = (Math.random() - 0.5) * 2; bubbles.push({ x: B.x - fx * (L / 2) + rx * s * 5, y: B.y - fy * (L / 2) + ry * s * 5, vx: -fx * vf * 0.12 + rx * s * 6, vy: -fy * vf * 0.12 + ry * s * 6, t: 0, life: 1.5 + Math.random() * 3, big: Math.random() < 0.2 }); } n -= 1; }
    n = vf * dt * 0.3;
    while (n > 0 && bubbles.length < 280 && hist.length > 4) {
      if (Math.random() < n) { const h = hist[Math.max(0, hist.length - 1 - ((Math.random() * Math.min(hist.length, 60)) | 0))], age = t - h.t0, sp = 2 + age * h.v * 0.36, side = Math.random() < 0.5 ? -1 : 1; bubbles.push({ x: h.x + h.nx * sp * side, y: h.y + h.ny * sp * side, vx: h.nx * side * 4, vy: h.ny * side * 4, t: 0, life: 1 + Math.random() * 2.5, big: false }); }
      n -= 1;
    }
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const p = bubbles[i]; p.t += dt; if (p.t > p.life) { bubbles.splice(i, 1); continue; }
      const k = Math.exp(-dt * 1.6); p.vx = p.vx * k + wv.x * 3 * dt; p.vy = p.vy * k + wv.y * 3 * dt;
      p.x += p.vx * dt + (Math.random() - 0.5) * 0.3; p.y += p.vy * dt + (Math.random() - 0.5) * 0.3;
    }
    for (let i = spray.length - 1; i >= 0; i--) { const p = spray[i]; p.t += dt; p.vz -= 160 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.t > p.life || p.z < 0) spray.splice(i, 1); }
  }
  // the arms of the V, in three tones by age; foam bubbles; the churned water off the transom
  const PIX = [[], [], [], [], []];
  function drawWake(g, S) {
    const ox = S.cam.ix, oy = S.cam.iy, t = S.time, VW = S.VW + 1, VH = S.VH + 1;
    for (const a of PIX) a.length = 0;
    const plot = (x, y, f, k) => {
      const px = Math.round(x), py = Math.round(y), sx = px - ox, sy = py - oy;
      if (sx < 0 || sy < 0 || sx >= VW || sy >= VH) return;
      if (PAL.bayer(px, py) + 0.5 > k) return;
      PIX[f < 0.06 ? 0 : f < 0.25 ? 1 : f < 0.55 ? 2 : 3].push(sx, sy);
    };
    for (let i = 0; i < hist.length - 1; i++) {
      const a = hist[i], b = hist[i + 1], ageA = t - a.t0, ageB = t - b.t0, f = ageA / WAKE_LIFE;
      const strength = clamp(a.v / 45, 0.3, 1), keep = Math.pow(1 - f, 1.1) * (0.6 + 0.6 * strength);
      if (keep <= 0.02) continue;
      const spA = 2 + ageA * a.v * 0.36, spB = 2 + ageB * b.v * 0.36;
      for (const side of [-1, 1]) {
        // the arms are broken crests, not lines: each runs in short pieces that come and go along it
        if (K.noise(i * 0.42 + a.j * 0.5, side * 7.3) < 0.36) continue;
        const x0 = a.x + a.nx * spA * side, y0 = a.y + a.ny * spA * side, x1 = b.x + b.nx * spB * side, y1 = b.y + b.ny * spB * side;
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
        for (let s = 0; s < n; s++) {
          const x = x0 + ((x1 - x0) * s) / n, y = y0 + ((y1 - y0) * s) / n;
          plot(x, y, f, keep);
          if (f < 0.45) plot(x + a.nx * side * 1.1, y + a.ny * side * 1.1, f + 0.12, keep * 0.9);       // young crests are two pixels thick
        }
        // the feathering: short divergent crests trailing off each arm
        if (i % 3 === 0 && f < 0.55) { const dx = a.nx * side * 0.8 - (b.x - a.x) * 0.25, dy = a.ny * side * 0.8 - (b.y - a.y) * 0.25, dl = Math.hypot(dx, dy) || 1; for (let s = 1; s <= 3; s++) plot(x0 + (dx / dl) * s, y0 + (dy / dl) * s, f + 0.15, keep * 0.85); }
      }
      // the churn behind the transom: a narrow trail of broken water that closes up
      if (ageA < 3) { const w = 1.5 + ageA * 1.5, jj = Math.sin(a.j * 40 + t * 3); plot(a.sx + a.nx * w * jj, a.sy + a.ny * w * jj, ageA / 3 * 0.5, 1 - ageA / 3); plot(a.sx - a.nx * w * jj * 0.6, a.sy - a.ny * w * jj * 0.6, 0.35, (1 - ageA / 3) * 0.7); }
    }
    for (const p of bubbles) {
      const u = p.t / p.life, sx = Math.round(p.x) - ox, sy = Math.round(p.y) - oy;
      if (sx < 0 || sy < 0 || sx >= VW || sy >= VH) continue;
      PIX[u < 0.5 ? 0 : 1].push(sx, sy);
      if (p.big && u < 0.6) PIX[1].push(sx + 1, sy);
    }
    const FO = PAL.R.foam, WS = PAL.R.water_shallow;
    const COLS = [FO[4], FO[2], FO[0], WS[2]];
    for (let c = 0; c < 4; c++) { const a = PIX[c]; if (!a.length) continue; g.fillStyle = PAL.css(COLS[c]); for (let i = 0; i < a.length; i += 2) g.fillRect(a[i], a[i + 1], 1, 1); }
  }

  // ---------------------------------------------------------------- the boat, painted
  let BC = null, bctx = null, bimg = null, buf = null;
  const KO = () => PAL.packed.koa, BO = () => PAL.packed.bone;
  // pose for this frame: a local point (u forward, v to starboard, z up from the waterline) -> buffer pixel
  const pose = { fx: 1, fy: 0, rx: 0, ry: 1, cr: 1, sr: 0, sp: 0, ox: BOX, oy: BOY };
  function P(u, v, z) {
    const v2 = v * pose.cr + z * pose.sr, z2 = z * pose.cr - v * pose.sr + u * pose.sp;
    return [pose.ox + pose.fx * u + pose.rx * v2, pose.oy + pose.fy * u + pose.ry * v2 - z2];
  }
  function put(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < BW && y < BH) buf[y * BW + x] = c; }
  function line(x0, y0, x1, y1, c, every) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let s = 0; s <= n; s++) if (!every || s % every === 0) put(x0 + ((x1 - x0) * s) / n, y0 + ((y1 - y0) * s) / n, c); }
  // tiny crew, drawn upright (feet at the base point)
  const C = () => ({
    o: PAL.pk(PAL.INK), h: PAL.pk([36, 30, 38]), r: PAL.packed.hibiscus[2], R: PAL.packed.hibiscus[1], s: PAL.packed.skin[2], S: PAL.packed.skin[1], k: PAL.packed.skin[3],
    v: PAL.packed.feather[1], V: PAL.packed.feather[0], p: PAL.packed.obsidian[2], w: PAL.packed.bone[5], W: PAL.packed.bone[3],
    L: PAL.packed.lauhala[4], l: PAL.packed.lauhala[3], d: PAL.packed.lauhala[1], b: PAL.packed.kapa[1], q: PAL.packed.kapa[3],
  });
  const HERO = [
    "..hhh..",
    ".hhhhh.",
    "Rrrrrr.",
    ".hsksh.",
    "..sss..",
    ".vssvV.",
    "svvvvVs",
    ".vvvvV.",
    ".ppppp.",
    ".p...p.",
  ];
  const NALU = [
    "...lLl...",
    "..lLLLl..",
    "dllllllld",
    "..wkkkw..",
    "..wsksw..",
    "...www...",
    ".sbqbqbs.",
    "..bbqbb..",
    "..ppppp..",
    "..p...p..",
  ];
  let COL = null;
  function sprite(rows, bx, by, flip) {
    const h = rows.length, w = rows[0].length;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ch = rows[y][flip ? w - 1 - x : x]; if (ch === ".") continue; put(bx - (w >> 1) + x, by - h + y, COL[ch]); }
  }
  function paintBoat(S) {
    if (!BC) { [BC, bctx] = K.canvas(BW, BH); bimg = bctx.createImageData(BW, BH); buf = new Uint32Array(bimg.data.buffer); }
    if (!COL) COL = C();
    buf.fill(0);
    const k = KO(), bo = BO(), t = S.time;
    pose.fx = Math.cos(B.h); pose.fy = Math.sin(B.h); pose.rx = -pose.fy; pose.ry = pose.fx;
    pose.cr = Math.cos(B.roll); pose.sr = Math.sin(B.roll); pose.sp = Math.sin(B.pitch);
    pose.ox = BOX + (B.x - Math.round(B.x)); pose.oy = BOY + (B.y + B.heave - Math.round(B.y + B.heave));
    const lit = (side) => (pose.rx * side + pose.ry * side * 0.8) < -0.15;     // does this side of her face the light (top-left)?
    // the hull's side, wherever it faces the camera: dark at the waterline, a white painted sheer at the top
    for (const side of [-1, 1]) {
      const L1 = lit(side);
      for (let u = -L / 2; u <= L / 2; u += 0.4) { const v = side * halfW(u); for (let z = 0; z <= HF; z += 0.55) { const [x, y] = P(u, v, z); put(x, y, z < 0.9 ? k[1] : z > HF - 1.5 ? (L1 ? bo[5] : bo[3]) : (L1 ? k[3] : k[2])); } }
    }
    for (let v = -halfW(-L / 2); v <= halfW(-L / 2); v += 0.4) for (let z = 0; z <= HF; z += 0.55) { const [x, y] = P(-L / 2, v, z); put(x, y, z < 0.9 ? k[1] : z > HF - 1.5 ? bo[4] : k[2]); }
    // the deck: a fore deck with planks fore and aft, an open well with floorboards, a thwart, and the gunwale's lit rim
    for (let u = -L / 2; u <= L / 2; u += 0.42) {
      const hw = halfW(u);
      for (let v = -hw; v <= hw; v += 0.42) {
        const edge = hw - Math.abs(v), sd = v < 0 ? -1 : 1;
        let c;
        if (edge < 1.05) c = lit(sd) ? k[5] : k[2];
        else if (u < -L / 2 + 1) c = k[2];
        else if (u > L / 2 - 11 || edge < 2.4) c = ((v + 30) % 2.6 < 0.5) ? k[3] : k[4];
        else { const inner = edge - 2.4; c = inner < 1.1 && lit(sd) ? k[2] : ((u + 40) % 2.8 < 0.5 ? k[2] : k[3]); if ((u > -2.5 && u < -0.5) || (u > 11.5 && u < 13.5)) c = u > -1.2 && u < -0.5 || u > 12.8 ? k[2] : k[5]; }
        const [x, y] = P(u, v, HF); put(x, y, c);
      }
    }
    // stem post at the bow
    { const [x, y] = P(L / 2 - 0.5, 0, HF + 1); put(x, y, k[5]); const [x2, y2] = P(L / 2 - 0.5, 0, HF); put(x2, y2, k[3]); }
    // the crew and gear, back to front
    const items = [];
    const base = (u, v, z) => P(u, v, z === undefined ? HF : z);
    // a coil of rope on the fore deck, and an empty creel
    { const [x, y] = base(L / 2 - 9, -2.5); items.push({ y, draw: () => { for (let a = 0; a < 12; a++) { const aa = (a / 12) * TAU; put(x + Math.cos(aa) * 2.4, y + Math.sin(aa) * 1.4, PAL.packed.lauhala[a % 2 ? 3 : 1]); } put(x, y, PAL.packed.lauhala[0]); } }); }
    { const [x, y] = base(-6, -3.5); items.push({ y, draw: () => {
      const LH = PAL.packed.lauhala;
      // tails of the day's catch standing up out of it (B.creel: the last few fish, newest last)
      const cr = B.creel || [];
      cr.slice(-3).forEach((c, i) => { const xx = x - 1 + i, sw = Math.round(Math.sin(t * 2 + i * 2) * 0.4); put(xx + sw, y - 5, c.fin); put(xx - 1 + sw, y - 6, c.fin); put(xx + 1 + sw, y - 6, c.fin); put(xx, y - 4, c.body); });
      for (let yy = -4; yy <= 0; yy++) for (let xx = -2; xx <= 2; xx++) put(x + xx, y + yy, yy === -4 ? LH[4] : (xx + yy) & 1 ? LH[2] : LH[3]); put(x - 2, y - 4, LH[1]); put(x + 2, y, LH[1]);
      if (cr.length) put(x, y - 4, cr[cr.length - 1].body);
    } }); }
    // the stern lantern on its post
    const [lpx, lpy] = base(-L / 2 + 2, 0);
    items.push({ y: lpy, draw: () => { const BR = PAL.packed.brass; for (let z = 0; z < 8; z++) put(lpx, lpy - z, k[2]); put(lpx - 1, lpy - 11, BR[3]); put(lpx, lpy - 11, BR[3]); put(lpx + 1, lpy - 11, BR[3]); put(lpx - 1, lpy - 10, BR[5]); put(lpx + 1, lpy - 10, BR[5]); put(lpx - 1, lpy - 9, BR[4]); put(lpx + 1, lpy - 9, BR[4]); put(lpx - 1, lpy - 8, BR[2]); put(lpx, lpy - 8, BR[2]); put(lpx + 1, lpy - 8, BR[2]); } });
    B.flame = { bx: lpx, by: lpy - 10 };
    // Nalu at the helm, his hand on the tiller
    const [nx, ny] = base(-L / 2 + 7, 0);
    items.push({ y: ny, draw: () => {
      const [t0x, t0y] = P(-L / 2 + 0.5, 0, HF + 2), [t1x, t1y] = P(-L / 2 + 8, -B.rud * 4, HF + 2);
      line(t0x, t0y, t1x, t1y, k[4]);
      sprite(NALU, nx + Math.round(B.roll * 3), ny, pose.fx > 0.3);
    } });
    // you, at the rod on the lee side
    const side = B.rodSide, [hx, hy] = base(0.5, side * 3);
    items.push({ y: hy, draw: () => {
      const sx = Math.round(hx + B.roll * 3), sy = hy;
      sprite(HERO, sx, sy, (pose.ry * side) < 0);
      // headband tails streaming with the apparent wind
      const ax = Math.cos(B.aw.to), ay = Math.sin(B.aw.to), fl = Math.sin(t * 18) * 0.6;
      for (let q = 1; q <= 3; q++) put(sx - 3 + ax * q, sy - 8 + ay * q * 0.5 + (q === 3 ? fl : 0), COL.R);
      // the rod: from your hands out over the side, bent a little; the line down to the water. When the angler module
      // has a line out (B.rig = { aim (world radians), lift 0..1, bend 0..1, side, out }), the rod points where the line
      // goes, lifts with your hands and bends with the tension; the line itself is drawn by the angler.
      const hand = [sx + (pose.ry * side >= 0 ? 3 : -3), sy - 5];
      const rig = B.rig;
      let tx, ty, wx, wy, cx, cy;
      if (rig) {
        const a = rig.aim - B.h, ca = Math.cos(a), sa = Math.sin(a), el = 0.3 + rig.lift * 0.85, Lr = 19;
        const bend = clamp(rig.bend || 0, 0, 1.2), el2 = el - bend * 0.55;
        const hu = 0.5 + ca * 3, hv = side * 3 + sa * 3;
        [tx, ty] = P(hu + ca * Lr * Math.cos(el2), hv + sa * Lr * Math.cos(el2), HF + 6 + Lr * Math.sin(el2));
        const [mx, my] = P(hu + ca * Lr * 0.5 * Math.cos(el), hv + sa * Lr * 0.5 * Math.cos(el), HF + 6 + Lr * 0.5 * Math.sin(el) + 1.5);
        cx = mx; cy = my;
        const [gx, gy] = P(hu + ca * Lr * Math.cos(el2), hv + sa * Lr * Math.cos(el2), 0);
        B.tipBuf = { x: tx, y: ty, gx, gy };
      } else {
        [tx, ty] = P(4, side * (halfW(4) + 15), HF + 19); [wx, wy] = P(9, side * (halfW(9) + 25), 0);
        cx = (hand[0] + tx) / 2; cy = (hand[1] + ty) / 2 - 3;
        const [gx, gy] = P(4, side * (halfW(4) + 15), 0);
        B.tipBuf = { x: tx, y: ty, gx, gy };
      }
      for (let s = 0; s <= 24; s++) { const q = s / 24, x = (1 - q) * (1 - q) * hand[0] + 2 * (1 - q) * q * cx + q * q * tx, y = (1 - q) * (1 - q) * hand[1] + 2 * (1 - q) * q * cy + q * q * ty; put(x, y, s % 6 === 5 ? PAL.packed.lauhala[1] : q > 0.85 ? PAL.packed.lauhala[4] : PAL.packed.lauhala[3]); }
      if (!rig) { for (let s = 0; s <= 30; s++) { const q = s / 30, x = tx + (wx - tx) * q, y = ty + (wy - ty) * q + Math.sin(q * Math.PI) * 4; if (s % 2 === 0) put(x, y, bo[4]); } B.lineIn = { bx: wx, by: wy }; }
      else B.lineIn = null;
    } });
    // mast, sail, boom and pennant, as one item at the mast's foot
    const [mx, my] = base(MAST_U, 0);
    items.push({ y: my, draw: () => paintRig(S, k, bo) });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();
    bctx.putImageData(bimg, 0, 0);
  }
  function paintRig(S, k, bo) {
    const t = S.time, up = 1 - B.furl;
    const head = [MAST_U, 0, HF + MH], tack = [MAST_U - 1, 0, HF + BOOM_Z];
    const d = Math.abs(B.boom), sb = Math.sign(B.boom) || B.lee;
    const clew = [MAST_U - BOOM * Math.cos(d), sb * BOOM * Math.sin(d), HF + BOOM_Z];
    // the sail's own normal (horizontal), toward the side its belly bulges
    let cu = clew[0] - tack[0], cv = clew[1] - tack[1]; const cl = Math.hypot(cu, cv) || 1; cu /= cl; cv /= cl;
    let nu = -cv, nv = cu; if (nv * sb < 0) { nu = -nu; nv = -nv; }
    const nwx = pose.fx * nu + pose.rx * nv, nwy = pose.fy * nu + pose.ry * nv;
    const vis = nwy >= 0 ? 1 : -1, litv = -(0.62 * nwx + 0.5 * nwy) * vis;       // the face we see, and how it meets the light
    const toneBase = litv > 0.12 ? 5 : litv > -0.4 ? 4 : 3;
    const mastBehind = nwy < 0;    // the sail bellies away from us: the mast stands in front of it
    const mast = () => { for (let z = HF; z <= HF + MH + 1; z += 0.5) { const [x, y] = P(MAST_U, 0, z); put(x, y, k[2]); if (z < HF + MH * 0.6) put(x - 1, y, k[4]); } };
    if (!mastBehind) mast();
    if (up > 0.04) {
      const topZ = HF + BOOM_Z + (MH - BOOM_Z) * up, hd = [head[0], head[1], topZ];
      const nS = Math.ceil((topZ - tack[2]) * 1.4) + 2, nR = Math.ceil(BOOM * 1.5) + 2;
      for (let i = 0; i <= nS; i++) {
        const sl = i / nS;
        const lu = [tack[0] + (hd[0] - tack[0]) * sl, 0, tack[2] + (hd[2] - tack[2]) * sl];
        const le = [clew[0] + (hd[0] - clew[0]) * sl, clew[1] + (hd[1] - clew[1]) * sl, clew[2] + (hd[2] - clew[2]) * sl];
        const furlBunch = B.furl > 0.05 ? B.furl : 0;
        for (let j = 0; j <= nR; j++) {
          const r = (j / nR) * (1 - furlBunch * 0.85);
          let bel = B.fill * 0.17 * BOOM * (1 - sl * 0.7) * Math.sin(Math.PI * r);
          if (B.luff > 0.05) bel += B.luff * 2.4 * Math.sin(Math.PI * r) * Math.sin(r * 9 - t * 26 + sl * 5);
          const u = lu[0] + (le[0] - lu[0]) * r + nu * bel, v = lu[1] + (le[1] - lu[1]) * r + nv * bel, z = lu[2] + (le[2] - lu[2]) * r;
          let tone = toneBase;
          if (r > 0.62 && B.fill > 0.35) tone--;
          if (B.luff > 0.25 && Math.sin(r * 9 - t * 26 + sl * 5) > 0.3) tone += Math.sin(r * 9 - t * 26 + sl * 5 + 1) > 0 ? 1 : -1;
          if (((sl * (topZ - tack[2])) / 6) % 1 < 0.12) tone--;          // the seams between its panels
          if (S.env.wind.gust > 0.22 && r < 0.4) tone++;
          if (j === nR || i === 0) tone = 2;                              // the leech and foot: the sail's own darker edge
          const [x, y] = P(u, v, z); put(x, y, bo[clamp(tone, 1, 5)]);
        }
      }
    }
    if (mastBehind) mast();
    // the boom
    { const [x0, y0] = P(tack[0], tack[1], tack[2]), [x1, y1] = P(clew[0], clew[1], clew[2]); line(x0, y0, x1, y1, k[3]); put(x1, y1, k[1]); }
    // the pennant at the masthead: it streams with the wind you feel on deck, and snaps in the gusts
    const [px, py] = P(MAST_U, 0, HF + MH + 1), ax = Math.cos(B.aw.to), ay = Math.sin(B.aw.to), HI = PAL.packed.hibiscus;
    const flap = 0.5 + 0.8 * S.env.wind.gust;
    for (let q = 1; q <= 6; q++) put(px + ax * q - ay * Math.sin(q * 1.3 - t * 22) * flap * (q / 6) * 1.6, py + ay * q * 0.6 + ax * Math.sin(q * 1.3 - t * 22) * flap * (q / 6) * 1.6, q < 4 ? HI[2] : HI[3]);
  }
  // her shadow on the water (by day), the bow wave, then the boat, then spray
  function draw(g, S) {
    if (!S.boat) return;
    paintBoat(S);
    const ox = S.cam.ix, oy = S.cam.iy, t = S.time, L0 = S.env ? S.env.light : 1;
    const bxw = Math.round(B.x) - BOX, byw = Math.round(B.y + B.heave) - BOY;
    // shadow: the hull and the sail laid down on the water away from the sun, as a dither of the deep's colour
    if (L0 > 0.35) {
      g.fillStyle = PAL.css(PAL.R.water[0]);
      const sh = (u, v, z) => { const x = B.x + pose.fx * u + pose.rx * v + z * 0.45 + 2, y = B.y + pose.fy * u + pose.ry * v + z * 0.3 + 1.5, px = Math.round(x), py = Math.round(y); if ((px + py) & 1) g.fillRect(px - ox, py - oy, 1, 1); };
      for (let u = -L / 2; u <= L / 2; u += 0.8) { const hw = halfW(u); for (let v = -hw; v <= hw; v += 0.8) sh(u, v, 0); }
      if (B.furl < 0.6) {
        const d = Math.abs(B.boom), sb = Math.sign(B.boom) || B.lee, cu = MAST_U - BOOM * Math.cos(d), cv = sb * BOOM * Math.sin(d);
        for (let i = 0; i <= 24; i++) { const sl = i / 24, z = HF + BOOM_Z + (MH - BOOM_Z) * sl * (1 - B.furl); for (let j = 0; j <= 14; j++) { const r = (j / 14) * (1 - sl); sh(MAST_U + (cu - MAST_U) * r, cv * r, z); } }
      }
    }
    // the bow wave: a cushion of foam round her stem that grows with her speed
    const vf = Math.max(0, B.vf), sk = Math.min(1, vf / 60);
    if (sk > 0.05) {
      const FO = PAL.R.foam;
      for (let u = L / 2 - 18; u <= L / 2 + 1; u += 0.7) for (const side of [-1, 1]) {
        const reach = (u - (L / 2 - 18)) / 19, off = halfW(Math.min(u, L / 2)) + 1 + reach * 1.5 * sk;
        const x = B.x + pose.fx * u + pose.rx * off * side, y = B.y + pose.fy * u + pose.ry * off * side, px = Math.round(x), py = Math.round(y);
        if (K.hash2(px, py, (t * 10) | 0) > sk * (0.4 + reach * 0.6)) continue;
        g.fillStyle = PAL.css(reach > 0.6 ? FO[4] : FO[2]); g.fillRect(px - ox, Math.round(y + B.heave) - oy, 1, 1);
      }
    }
    g.drawImage(BC, bxw - ox, byw - oy);
    if (B.tipBuf) B.tip = { x: bxw + B.tipBuf.x, y: byw + B.tipBuf.y, gx: bxw + B.tipBuf.gx, gy: byw + B.tipBuf.gy };
    // the line's entry: a small ring on the water
    if (B.lineIn) { const wx = bxw + B.lineIn.bx, wy = byw + B.lineIn.by, r = 1 + ((t * 1.5) % 1) * 3; g.fillStyle = PAL.css(PAL.R.foam[3]); g.fillRect(Math.round(wx - r) - ox, Math.round(wy) - oy, 1, 1); g.fillRect(Math.round(wx + r) - ox, Math.round(wy) - oy, 1, 1); g.fillRect(Math.round(wx) - ox, Math.round(wy - r * 0.5) - oy, 1, 1); }
    g.fillStyle = PAL.css(PAL.R.foam[4]);
    for (const p of spray) g.fillRect(Math.round(p.x) - ox, Math.round(p.y - p.z) - oy, 1, 1);
    // her lantern: a pool of warm light at night (the light pass draws it, and the flame)
    if (B.flame && window.SRWorld) { const fx = bxw + B.flame.bx, fy = byw + B.flame.by; SRWorld.light({ x: fx, y: fy + 12, r: 84, k: 1, flame: { x: fx, y: fy } }); }
  }

  // ---------------------------------------------------------------- the camera: ahead of her, eased, inside the map
  function camTo(S, snap, dt) {
    const Wd = window.SRWorld, VW = S.VW, VH = S.VH;
    let tx = B.x + B.vx * 0.9 - VW / 2, ty = B.y + B.vy * 0.9 - VH / 2 - 12;
    // something to watch (the lure, a hooked fish): frame it with the boat, the boat kept well on screen
    const f = S.camFocus;
    if (f) { tx += clamp((f.x - B.x) * f.k, -VW * 0.3, VW * 0.3) - B.vx * 0.9 * f.k; ty += clamp((f.y - B.y) * f.k, -VH * 0.28, VH * 0.28) - B.vy * 0.9 * f.k; }
    if (Wd) { tx = clamp(tx, 0, Wd.W - VW - 1); ty = clamp(ty, 0, Wd.H - VH - 1); }
    if (snap) { S.cam.x = tx; S.cam.y = ty; camV.x = camV.y = 0; return; }
    // a critically damped spring: no lag-snap, no overshoot
    const w = 2.6;
    for (const a of ["x", "y"]) { const d = S.cam[a] - (a === "x" ? tx : ty); camV[a] += (-w * w * d - 2 * w * camV[a]) * dt; S.cam[a] += camV[a] * dt; }
    if (B.shake > 0) { S.cam.x += (Math.random() - 0.5) * B.shake; S.cam.y += (Math.random() - 0.5) * B.shake; }
    if (Wd) { S.cam.x = clamp(S.cam.x, 0, Wd.W - VW - 1); S.cam.y = clamp(S.cam.y, 0, Wd.H - VH - 1); }
  }

  // ---------------------------------------------------------------- sound
  function sounds(S, dt, phi, relS, sw) {
    const A = window.Ambience; if (!A || !A.sfx) return;
    // creaks at the ends of a big roll, and in hard turns
    if (Math.sign(B.rollV) !== Math.sign(lastRollV) && lastRollV !== 0) {
      if (Math.abs(B.roll - rollPeak) > 0.07 && S.time > creakT) { A.sfx("sr_creak"); creakT = S.time + 1.4 + Math.random() * 2.5; }
      rollPeak = B.roll;
    }
    lastRollV = B.rollV;
    if (Math.abs(B.w) > 0.55 && S.time > creakT) { A.sfx("sr_creak"); creakT = S.time + 2 + Math.random() * 2; }
    // the sail filling with a whump after luffing
    if (B.luff > 0.6) luffHi = true;
    else if (luffHi && B.luff < 0.15 && B.furl < 0.3) { luffHi = false; if (S.time > fillT) { A.sfx("sr_luff"); fillT = S.time + 1.2; } }
    // a wave slapping her bow as she climbs into a head sea; spray off the stem
    const crossing = Math.sin(lastPhi) < 0 && Math.sin(phi) >= 0;
    if (crossing && Math.cos(relS) < -0.2 && B.vf > 18 && S.time > slapT) {
      slapT = S.time + 0.6; A.sfx("sr_slap");
      const fx = Math.cos(B.h), fy = Math.sin(B.h), bx = B.x + fx * (L / 2), by = B.y + fy * (L / 2), n = 4 + Math.round(sw.h * 10 * Math.min(1, B.vf / 60));
      for (let k = 0; k < n; k++) { const s = Math.random() < 0.5 ? -1 : 1; spray.push({ x: bx, y: by, z: 2, vx: fx * B.vf * 0.3 - fy * s * (15 + Math.random() * 25), vy: fy * B.vf * 0.3 + fx * s * (15 + Math.random() * 25), vz: 25 + Math.random() * 35, life: 0.6, t: 0 }); }
    }
  }
  // the sail's flutter: a long loop (never auto-freed), its level following how hard the sail is luffing
  let flut = null;
  function audio(t, H, S) {
    if (!flut) flut = H.keepBuild((ac, master) => {
      const n = ac.sampleRate * 2, nb = ac.createBuffer(1, n, ac.sampleRate), d = nb.getChannelData(0);
      let b0 = 0, b1 = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b0 = 0.99 * b0 + w * 0.05; b1 = 0.9 * b1 + w * 0.1; d[i] = (b0 + b1) * 1.4; }
      const s = ac.createBufferSource(); s.buffer = nb; s.loop = true;
      const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 620; bp.Q.value = 0.7;
      const am = ac.createGain(); am.gain.value = 0.5;
      const lfo = ac.createOscillator(); lfo.type = "square"; lfo.frequency.value = 9; const lg = ac.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
      const out = ac.createGain(); out.gain.value = 0;
      s.connect(bp); bp.connect(am); am.connect(out); out.connect(master);
      s.start(); lfo.start();
      return { out, lfo, bp };
    });
    if (!flut) return;
    const on = S.paused ? 0 : B.luff * (1 - B.furl) * Math.min(1, B.aw.s / 90);
    H.set(flut.out.gain, on * 0.09, 0.12);
    H.set(flut.lfo.frequency, 6 + B.aw.s / 18, 0.3);
    H.set(flut.bp.frequency, 520 + B.aw.s * 2, 0.3);
  }
  function exit() {
    const ac = window.Ambience && Ambience._ac && Ambience._ac();
    if (ac && flut) flut.out.gain.setTargetAtTime(0, ac.currentTime, 0.08);
  }

  // ---------------------------------------------------------------- HUD: point of sail, speed, depth, the sheet
  function hud(s, u, S) {
    if (!S.boat) return;
    if (S.angle && S.angle.busy && S.angle.busy()) return;       // (the angler's HUD has the bottom of the screen)
    const VW = S.VW, VH = S.VH, px = 6, th = S.textPx(px) + 3, bw = 96, cx = VW / 2, y0 = VH - (S.TOUCH ? 30 : 8) - th * 2 - 8;
    s.fillStyle = "rgba(8,18,48,0.62)"; s.fillRect((cx - bw / 2 - 4) * u, (y0 - 3) * u, (bw + 8) * u, (th * 2 + 10) * u);
    const depth = B.depth, dTxt = depth < 1 ? Math.round(depth * 6) + " ft" : depth.toFixed(depth < 10 ? 1 : 0) + " fm";
    S.text(s, `${B.furl > 0.5 ? "Sail down" : POS[B.pos]}  ${B.kt.toFixed(1)} kt  ${dTxt}`, cx, y0, px, "#fcdd76", "center");
    // the sheet: where the boom is, and the band where the sail draws best
    const by = y0 + th + 2, bx0 = cx - bw / 2, ok0 = clamp((B.alpha - 0.45 - 0.1) / 1.38, 0, 1), ok1 = clamp((B.alpha - 0.18 - 0.1) / 1.38, 0, 1);
    s.fillStyle = PAL.css(PAL.R.bio_blue[2]); s.fillRect(bx0 * u, by * u, bw * u, 4 * u);
    if (!B.irons && B.furl < 0.5) { s.fillStyle = PAL.css(PAL.R.fern[4]); s.fillRect((bx0 + ok0 * bw) * u, by * u, Math.max(1, (ok1 - ok0) * bw) * u, 4 * u); }
    s.fillStyle = "#fcdd76"; s.fillRect((bx0 + B.sheet * bw - 1) * u, (by - 1) * u, 2 * u, 6 * u);
    const word = B.furl > 0.5 ? (S.TOUCH ? "SAIL to hoist" : "X to hoist") : B.aground ? "Aground" : B.irons ? "In irons: bear away" : B.luff > 0.4 ? (B.auto ? "Luffing" : S.TOUCH ? "Luffing: haul in (SHEET up)" : "Luffing: haul in (W)") : B.stall ? (B.auto ? "Stalled" : S.TOUCH ? "Stalled: ease out (SHEET down)" : "Stalled: ease out (S)") : "Drawing";
    S.text(s, (B.auto ? "Nalu trims: " : "") + (B.auto ? word.toLowerCase() : word), cx, by + 6, 5, B.luff > 0.4 || B.stall || B.irons || B.aground ? "#feeca0" : "#a4f2e2", "center");
    if (hintT > 0) {
      S.hint(s, S.TOUCH ? "Stick: point where to sail.  SAIL: up/down.  TRIM: Nalu or you.  Hold CAST (slide to aim)." : "A/D steer   W/S haul in / ease out   T Nalu trims   X sail up/down   Hold the mouse to cast", y0 - th - 6, 6, "#e2faf6", Math.min(1, hintT / 2));
    }
  }

  // ---------------------------------------------------------------- API
  window.SRBoat = {
    state: B, L, BEAM, DRAFT, WIND_PX, PX_PER_KT, POS,
    // where things are on her, in world px
    bow: () => ({ x: B.x + Math.cos(B.h) * L / 2, y: B.y + Math.sin(B.h) * L / 2 }),
    stern: () => ({ x: B.x - Math.cos(B.h) * L / 2, y: B.y - Math.sin(B.h) * L / 2 }),
    lineIn: () => (B.lineIn ? { x: Math.round(B.x) - BOX + B.lineIn.bx, y: Math.round(B.y + B.heave) - BOY + B.lineIn.by } : null),
    toLocal: (x, y) => { const dx = x - B.x, dy = y - B.y, c = Math.cos(B.h), s = Math.sin(B.h); return { u: dx * c + dy * s, v: -dx * s + dy * c }; },
    tip: () => B.tip || null,        // the rod tip, world px: { x, y (where it is drawn, up in the air), gx, gy (the water under it) }
    place: (x, y, h) => { B.x = x; B.y = y; if (h !== undefined) B.h = h; B.vx = B.vy = B.w = 0; hist.length = 0; lastEmit = null; if (window.SR) camTo(SR, true); },
  };
  if (window.SR) {
    SR.register("wake", { order: 20, draw: drawWake });
    SR.register("boat", { order: 40, init, update, draw, hud, key, save, audio, exit, resize: (vw, vh, S) => camTo(S, true) });
  }
})();
