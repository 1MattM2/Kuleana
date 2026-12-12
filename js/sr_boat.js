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
// Nalu steers: you give him orders (js/sr_helm.js writes B.helm = { steer, scull } every frame). The sail is yours:
// W/S or Up/Down haul in / ease out the sheet, X hoists or lowers the sail, T lets Nalu trim for you (or takes the
// sheet back). Touch (layout "sr_sail", js/sr_touch.js): the HELM wheel and ORDERS; SAIL, TRIM and the SHEET slider.
// Every control is listed in js/sr_controls.js.
//
// window.SRBoat: see the API at the bottom. SR.boat is the state object (x, y, h, speed, ...).
(function () {
  // She is drawn at the island's own scale (a person 32 px tall, 20 px to the metre): about 5.7 m long, 2 m in the beam.
  // Her sailing is worked out in the first test's units ("model" px, 12 to the knot) and moved SC times as far in the
  // world, so the tuning carried over: B.vx, B.vy are world px/s; B.vf, B.vl, B.speed, B.aw are model units.
  const SC = 2.5;
  const L = 115, BEAM = 40, HF = 10, MAST_U = 17, MH = 92, BOOM = 56, BOOM_Z = 10;
  // (one knot is 12 model px/s for the boat and for the wind alike: SR's HUD shows the wind as speed x 20 kt, so 240 per unit)
  const MPX_PER_KT = 12, PX_PER_KT = MPX_PER_KT * SC, WIND_PX = 20 * MPX_PER_KT, DRAFT = 0.3, K_SAIL = 0.0022, K_WIND = 0.1 * K_SAIL, WAKE_LIFE = 8, HULL_V = 66;
  const BW = 330, BH = 300, BOX = 165, BOY = 200;            // the boat's paint buffer and where her waterline centre sits in it
  const TAU = Math.PI * 2;
  const ang = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sm = (e0, e1, x) => { const q = clamp((x - e0) / (e1 - e0), 0, 1); return q * q * (3 - 2 * q); };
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
    B.auto = saved && saved.auto !== undefined ? !!saved.auto : false;     // the sheet is yours (T lets Nalu trim)
    B.furl = B.furlTo = saved && saved.furl ? 1 : 0;
    B.boom = 0.6; B.rodSide = 1;
    hist.length = 0; bubbles.length = 0; spray.length = 0; lastEmit = null; hintT = 20;
    S.boat = B;
    camTo(S, true);
  }
  const save = () => ({ x: Math.round(B.x), y: Math.round(B.y), h: Math.round(B.h * 1000) / 1000, sheet: Math.round(B.sheet * 100) / 100, auto: B.auto, furl: B.furlTo });

  // ---------------------------------------------------------------- input
  const STEER = { KeyW: 1, KeyS: 1, ArrowUp: 1, ArrowDown: 1 };          // (A/D and the arrows sideways are orders: js/sr_helm.js)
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
    // Nalu at the helm, steering to your orders (js/sr_helm.js)
    const hm = B.helm;
    let steer = hm ? hm.steer : 0;
    if (cmd && cmd.steer !== undefined && cmd.steer !== null) steer = cmd.steer;
    B.rud += (steer - B.rud) * Math.min(1, dt * 6);
    // the sheet: W/S (or the arrows); while the angler has those for the rod (a line out), Shift + W/S
    const rodKeys = S.angle && S.angle.busy && S.angle.busy() && !(keys.ShiftLeft || keys.ShiftRight);
    const trim = cmd && cmd.trim || rodKeys ? 0 : (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
    if (trim) B.sheet = clamp(B.sheet + trim * 0.55 * dt, 0, 1);
    if ((cmd && cmd.trim === "spill") || (!(cmd && cmd.trim) && hm && hm.spill)) B.sheet += (1 - B.sheet) * Math.min(1, dt * 2);      // Nalu lets the sail fly: she drifts
    B.furl += (B.furlTo - B.furl) * Math.min(1, dt * 2.2);
    const up = 1 - B.furl;
    // the wind over the deck
    B.vx /= SC; B.vy /= SC;                    // (model units until she moves)
    const wv = E.wind, twx = wv.x * WIND_PX, twy = wv.y * WIND_PX;
    const awx = twx - B.vx, awy = twy - B.vy, aws = Math.hypot(awx, awy), awTo = Math.atan2(awy, awx);
    B.aw.x = awx; B.aw.y = awy; B.aw.s = aws; B.aw.to = awTo;
    const rel = ang(awTo + Math.PI - B.h), alpha = Math.abs(rel), lee = rel > 0 ? -1 : 1;
    B.alpha = alpha; B.lee = lee; B.pos = pointOfSail(alpha);
    if ((B.auto && !(cmd && cmd.trim) && !(hm && hm.spill)) || (cmd && cmd.trim === "auto")) { const want = clamp(alpha - 0.32, 0.1, 1.48); B.sheet += ((want - 0.1) / 1.38 - B.sheet) * Math.min(1, dt * 2.5); }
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
    const sw = SRTime.swell(S.clock.t, S.seed), relS = ang(sw.dir - B.h), kk = TAU / (150 * SC);
    const phi = kk * (B.x * Math.cos(sw.dir) + B.y * Math.sin(sw.dir)) - (TAU * S.time) / sw.period;
    const phi2 = (TAU / (90 * SC)) * (B.x * Math.cos(sw.dir + 0.7) + B.y * Math.sin(sw.dir + 0.7)) - (TAU * S.time) / (sw.period * 0.63);
    const rollSw = sw.h * (0.2 * Math.sin(phi) + 0.07 * Math.sin(phi2)) * (0.25 + 0.75 * Math.abs(Math.sin(relS)));
    const pitchSw = sw.h * (0.13 * Math.cos(phi) + 0.04 * Math.cos(phi2)) * (0.3 + 0.7 * Math.abs(Math.cos(relS)));
    B.heave = sw.h * (1.6 * Math.sin(phi + 0.6) + 0.5 * Math.sin(phi2));
    const rough = sw.h * 0.6 * (0.5 + 0.5 * Math.max(0, -Math.cos(relS)));
    // forces (mass 1): the sail along her axes, the windage along the apparent wind, the hull's drag, the keel
    // (past her hull speed, about 5.5 kt, she climbs her own bow wave: the drag rises steeply)
    // (going astern the transom and the rudder blade drag far harder than her fine bow does)
    const fdrag = (0.2 * vf + 0.003 * vf * Math.abs(vf) + 0.08 * Math.max(0, vf - HULL_V) ** 2) * (1 + rough) * (vf < 0 ? 3 : 1) + Math.abs(B.w) * vf * 0.35;
    const keel = (2.5 + Math.abs(vf) * 0.08) * vl + 0.01 * vl * Math.abs(vl);
    const wind = K_WIND * aws * (1 + 0.4 * up);
    const af = drive - fdrag + (awx * fx + awy * fy) * wind + (cmd && cmd.scull ? cmd.scull * Math.max(0, 1 - Math.max(0, vf) / 40) : !(cmd && cmd.scull !== undefined) && hm && hm.scull ? hm.scull * (hm.scull > 0 ? Math.max(0, 1 - Math.max(0, vf) / 20) : Math.max(0, 1 + Math.min(0, vf) / 14)) : 0);
    const al = lee * latF * 0.35 - keel + (awx * rx + awy * ry) * wind;
    B.vx += (fx * af + rx * al) * dt; B.vy += (fy * af + ry * al) * dt;
    // at anchor: the rode (about 6 m of scope, 120 px) holds her; she swings to it head to wind
    if (hm && hm.anchor) {
      const ax = (hm.anchor.x - B.x) / SC, ay = (hm.anchor.y - B.y) / SC, ad = Math.hypot(ax, ay), rode = 48;
      if (ad > rode) { const k = (ad - rode) * 0.9; B.vx += (ax / ad) * k * dt; B.vy += (ay / ad) * k * dt; }
      B.vx *= Math.exp(-dt * 0.8); B.vy *= Math.exp(-dt * 0.8);
    }
    // poled (js/sr_helm.js, in the shallows): Nalu walks her toward a point at about a knot, her head brought round to it
    if (hm && hm.pole) {
      const dx = hm.pole.x - B.x, dy = hm.pole.y - B.y, l = Math.hypot(dx, dy) || 1, k = Math.min(1, dt * 1.6), v0 = MPX_PER_KT * 1.1;
      B.vx += ((dx / l) * v0 - B.vx) * k; B.vy += ((dy / l) * v0 - B.vy) * k;
      B.w += (clamp(ang(Math.atan2(dy, dx) - B.h) * 0.8, -0.5, 0.5) - B.w) * k;
    }
    // the helm: rudder authority grows with way on her; stopped, the wind on her bow pushes it off downwind
    const auth = 0.2 + Math.min(1.2, Math.abs(vf) / 45), slow = 1 - Math.min(1, Math.abs(vf) / 30);
    B.w += (B.rud * 2.4 * auth * (vf < -2 ? -1 : 1) - B.w * 2.6 - Math.sin(rel) * 0.5 * slow * Math.min(1, aws / 80)) * dt;
    // heel: the sail's sideways push leans her away from the wind; a hard turn leans her out; then the swell
    const heel = lee * clamp(latF * 0.0045, 0, 0.42) + clamp(-B.w * vf * 0.004, -0.2, 0.2);
    B.rollV += (10 * (heel + rollSw - B.roll) - 2.6 * B.rollV) * dt; B.roll += B.rollV * dt;
    const accF = af; B.pitchV += (16 * (pitchSw - accF * 0.0016 - B.pitch) - 4 * B.pitchV) * dt; B.pitch += B.pitchV * dt;
    // move, then check her hull against the world
    const ox = B.x, oy = B.y, oh = B.h;
    B.vx *= SC; B.vy *= SC;
    B.h += B.w * dt; B.x += B.vx * dt; B.y += B.vy * dt;
    collide(S, Wd, ox, oy, oh);
    // what the rest of the game reads
    const f2x = Math.cos(B.h), f2y = Math.sin(B.h);
    B.vf = (B.vx * f2x + B.vy * f2y) / SC; B.vl = (B.vx * -f2y + B.vy * f2x) / SC;
    B.speed = Math.hypot(B.vx, B.vy) / SC; B.kt = B.speed / MPX_PER_KT;
    B.depth = Wd.waterDepth(B.x, B.y); B.aground = B.depth < DRAFT;
    B.rodSide += ((B.rig && B.rig.side ? B.rig.side : -lee) - B.rodSide) * Math.min(1, dt * (B.rig ? 4 : 1.2));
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
    B.x += n.x * 1.5; B.y += n.y * 1.5;
    const imp = Math.abs(vn) / SC;
    if (imp > 5 && S.time > bumpT) {
      bumpT = S.time + (hit.code === 3 ? 1.4 : 0.7);      // (pressed along a shoal she grinds, not a drumroll of knocks)
      B.shake = Math.min(3, imp / 14); B.rollV += Math.sign(hit.v || 1) * Math.min(1.2, imp * 0.025);
      window.Ambience && Ambience.sfx && Ambience.sfx(hit.code === 3 ? "sr_scrape" : "sr_bump");
      for (let k = 0; k < 10; k++) spray.push({ x: hit.x, y: hit.y, z: 2, vx: n.x * (25 + Math.random() * 75) + (Math.random() - 0.5) * 75, vy: n.y * (25 + Math.random() * 75) + (Math.random() - 0.5) * 75, vz: 60 + Math.random() * 80, life: 0.5 + Math.random() * 0.4, t: 0 });
      if (hit.code === 3 && S.time > (B.groundMsgT || 0)) { B.groundMsgT = S.time + 8; S.toast("", "Too shallow for her here: wait for the tide or find deeper water", 3); }
    }
  }

  // ---------------------------------------------------------------- the wake
  function wake(S, dt) {
    const t = S.time, fx = Math.cos(B.h), fy = Math.sin(B.h), rx = -fy, ry = fx, vf = Math.abs(B.vf);
    const bx = B.x + fx * (L / 2 - 15), by = B.y + fy * (L / 2 - 15);
    if (!lastEmit || Math.hypot(bx - lastEmit.x, by - lastEmit.y) > 4.5) {
      lastEmit = { x: bx, y: by };
      if (vf > 3) hist.push({ x: bx, y: by, sx: B.x - fx * (L / 2 - 1), sy: B.y - fy * (L / 2 - 1), nx: rx, ny: ry, v: vf, t0: t, j: Math.random() });
    }
    while (hist.length && (t - hist[0].t0 > WAKE_LIFE || hist.length > 420)) hist.shift();
    // foam bubbles: off the transom and along the young arms, drifting with the wind and slowing, then popping
    const wv = S.env.wind;
    let n = vf * dt * 0.5; while (n > 0 && bubbles.length < 280) { if (Math.random() < n) { const s = (Math.random() - 0.5) * 2; bubbles.push({ x: B.x - fx * (L / 2) + rx * s * 12, y: B.y - fy * (L / 2) + ry * s * 12, vx: -fx * vf * 0.3 + rx * s * 15, vy: -fy * vf * 0.3 + ry * s * 15, t: 0, life: 1.5 + Math.random() * 3, big: Math.random() < 0.2 }); } n -= 1; }
    n = vf * dt * 0.3;
    while (n > 0 && bubbles.length < 280 && hist.length > 4) {
      if (Math.random() < n) { const h = hist[Math.max(0, hist.length - 1 - ((Math.random() * Math.min(hist.length, 60)) | 0))], age = t - h.t0, sp = 5 + age * h.v * 0.9, side = Math.random() < 0.5 ? -1 : 1; bubbles.push({ x: h.x + h.nx * sp * side, y: h.y + h.ny * sp * side, vx: h.nx * side * 10, vy: h.ny * side * 10, t: 0, life: 1 + Math.random() * 2.5, big: false }); }
      n -= 1;
    }
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const p = bubbles[i]; p.t += dt; if (p.t > p.life) { bubbles.splice(i, 1); continue; }
      const k = Math.exp(-dt * 1.6); p.vx = p.vx * k + wv.x * 3 * dt; p.vy = p.vy * k + wv.y * 3 * dt;
      p.x += p.vx * dt + (Math.random() - 0.5) * 0.3; p.y += p.vy * dt + (Math.random() - 0.5) * 0.3;
    }
    for (let i = spray.length - 1; i >= 0; i--) { const p = spray[i]; p.t += dt; p.vz -= 400 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.t > p.life || p.z < 0) spray.splice(i, 1); }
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
      const spA = 5 + ageA * a.v * 0.9, spB = 5 + ageB * b.v * 0.9;
      for (const side of [-1, 1]) {
        // the arms are broken crests, not lines: each runs in short pieces that come and go along it
        if (K.noise(i * 0.42 + a.j * 0.5, side * 7.3) < 0.36) continue;
        const x0 = a.x + a.nx * spA * side, y0 = a.y + a.ny * spA * side, x1 = b.x + b.nx * spB * side, y1 = b.y + b.ny * spB * side;
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
        for (let s = 0; s < n; s++) {
          const x = x0 + ((x1 - x0) * s) / n, y = y0 + ((y1 - y0) * s) / n;
          plot(x, y, f, keep);
          if (f < 0.45) plot(x + a.nx * side * 1.1, y + a.ny * side * 1.1, f + 0.12, keep * 0.9);       // young crests are thick
          if (f < 0.25) plot(x + a.nx * side * 2.2, y + a.ny * side * 2.2, f + 0.2, keep * 0.7);
        }
        // the feathering: short divergent crests trailing off each arm
        if (i % 3 === 0 && f < 0.55) { const dx = a.nx * side * 0.8 - (b.x - a.x) * 0.25, dy = a.ny * side * 0.8 - (b.y - a.y) * 0.25, dl = Math.hypot(dx, dy) || 1; for (let s = 1; s <= 7; s++) plot(x0 + (dx / dl) * s, y0 + (dy / dl) * s, f + 0.15, keep * 0.85); }
      }
      // the churn behind the transom: a narrow trail of broken water that closes up
      if (ageA < 3) { const w = 4 + ageA * 3.5, jj = Math.sin(a.j * 40 + t * 3); plot(a.sx + a.nx * w * jj, a.sy + a.ny * w * jj, ageA / 3 * 0.5, 1 - ageA / 3); plot(a.sx - a.nx * w * jj * 0.6, a.sy - a.ny * w * jj * 0.6, 0.35, (1 - ageA / 3) * 0.7); }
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
  // the crew: the same sprites as on the island (the hero, js/main.js's frames; Nalu, js/npcart.js), 24 x 32, copied
  // into her paint buffer so they sit in her y-sorted deck order. Their pixels are read once per frame canvas.
  const PXC = new WeakMap();
  function pixelsOf(cv) {
    let d = PXC.get(cv); if (d) return d;
    const c2 = cv.getContext ? cv.getContext("2d") : null; if (!c2) return null;
    d = new Uint32Array(c2.getImageData(0, 0, cv.width, cv.height).data.buffer.slice(0)); PXC.set(cv, d); return d;
  }
  function blit(cv, bx, by, flip) {
    const d = cv && pixelsOf(cv); if (!d) return false;
    const w = cv.width, h = cv.height, x0 = Math.round(bx - w / 2), y0 = Math.round(by - h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = d[y * w + (flip ? w - 1 - x : x)]; if ((c >>> 24) > 127) put(x0 + x, y0 + y, c | 0xff000000); }
    return true;
  }
  // which of a sprite's views shows when it faces a world direction (dx, dy): its back when it faces up the screen
  const viewOf = (dx, dy) => (dy < -0.55 ? ["back", false] : dy > 0.55 ? ["front", false] : ["side", dx < 0]);
  function heroImg(view, leg) { const G = window.__G; try { return G && G.heroFrame ? G.heroFrame(view, leg) : null; } catch (e) { return null; } }
  function naluImg(view) { try { return window.NPCART && NPCART.frame ? NPCART.frame("nalu", view, 0) : null; } catch (e) { return null; } }
  // grain in the planks: a little noise along each board, so the wood is not flat
  const grain = (u, v, salt) => K.hash2(Math.floor(u / 3), Math.floor(v * 1.7), salt) > 0.8;
  function paintBoat(S) {
    if (!BC) { [BC, bctx] = K.canvas(BW, BH); bimg = bctx.createImageData(BW, BH); buf = new Uint32Array(bimg.data.buffer); }
    buf.fill(0);
    const k = KO(), bo = BO(), t = S.time;
    pose.fx = Math.cos(B.h); pose.fy = Math.sin(B.h); pose.rx = -pose.fy; pose.ry = pose.fx;
    pose.cr = Math.cos(B.roll); pose.sr = Math.sin(B.roll); pose.sp = Math.sin(B.pitch);
    pose.ox = BOX + (B.x - Math.round(B.x)); pose.oy = BOY + (B.y + B.heave - Math.round(B.y + B.heave));
    const lit = (side) => (pose.rx * side + pose.ry * side * 0.8) < -0.15;     // does this side of her face the light (top-left)?
    // the hull's side, wherever it faces the camera: dark at the waterline with a band of bottom paint, the strakes'
    // lapped edges, a white painted sheer strake at the top
    for (const side of [-1, 1]) {
      const L1 = lit(side);
      for (let u = -L / 2; u <= L / 2; u += 0.45) { const v = side * halfW(u); for (let z = 0; z <= HF; z += 0.5) {
        const [x, y] = P(u, v, z);
        let c = z < 1.6 ? k[0] : z < 3 ? PAL.packed.hibiscus[0] : z > HF - 2.6 ? (L1 ? bo[5] : bo[3]) : (L1 ? k[3] : k[2]);
        if (z >= 3 && z <= HF - 2.6 && Math.abs(((z - 3) % 2.5) - 2.3) < 0.26) c = k[1];          // the lap of each strake
        put(x, y, c);
      } }
    }
    for (let v = -halfW(-L / 2); v <= halfW(-L / 2); v += 0.45) for (let z = 0; z <= HF; z += 0.5) { const [x, y] = P(-L / 2, v, z); put(x, y, z < 1.6 ? k[0] : z > HF - 2.6 ? bo[4] : (Math.abs(v) < 1 ? k[1] : k[2])); }
    // the deck: a fore deck with planks fore and aft, an open well with floorboards, two thwarts, a stern sheet, and the
    // gunwale's lit rim; the inside of the far side's planking shows as a dark band below its rim
    for (let u = -L / 2; u <= L / 2; u += 0.42) {
      const hw = halfW(u);
      for (let v = -hw; v <= hw; v += 0.42) {
        const edge = hw - Math.abs(v), sd = v < 0 ? -1 : 1;
        let c;
        if (edge < 2.2) c = lit(sd) ? (edge < 1 ? k[5] : k[4]) : (edge < 1 ? k[3] : k[2]);
        else if (u < -L / 2 + 2.4) c = k[2];
        else if (u > L / 2 - 27 || u < -L / 2 + 13) { c = ((v + 60) % 6.2 < 0.9) ? k[2] : grain(u, v, 5) ? k[3] : k[4]; if (u > L / 2 - 27 && u < L / 2 - 25.6) c = k[1]; if (u < -L / 2 + 13 && u > -L / 2 + 11.6) c = k[1]; }
        else if (edge < 5.2) c = edge < 3.4 && lit(sd) ? k[1] : k[2];
        else {
          c = ((u + 80) % 6.5 < 0.9) ? k[1] : grain(v * 2, u * 0.3, 9) ? k[2] : k[3];
          if ((u > -6.5 && u < -1) || (u > 28 && u < 33.5)) c = (u > -2.4 && u < -1) || u > 32.1 ? k[1] : u < -5 || (u > 28 && u < 29.4) ? k[5] : k[4];
        }
        const [x, y] = P(u, v, HF); put(x, y, c);
      }
    }
    // stem post at the bow, and the mast's step on the fore deck
    for (let z = HF; z <= HF + 3; z += 0.5) { const [x, y] = P(L / 2 - 1, 0, z); put(x, y, z > HF + 2 ? k[5] : k[3]); put(x + 1, y, k[2]); }
    // the crew and gear, back to front
    const items = [];
    const base = (u, v, z) => P(u, v, z === undefined ? HF : z);
    // a coil of rope on the fore deck, and the creel
    { const [x, y] = base(L / 2 - 20, -7); items.push({ y, draw: () => { const LH = PAL.packed.lauhala; for (let r = 2; r <= 6.5; r += 1.5) for (let a = 0; a < 40; a++) { const aa = (a / 40) * TAU; put(x + Math.cos(aa) * r, y + Math.sin(aa) * r * 0.6, (a + r * 3) % 7 < 1 ? LH[1] : aa > Math.PI * 1.1 && aa < Math.PI * 1.8 ? LH[4] : LH[3]); } put(x, y, LH[0]); } }); }
    { const [x, y] = base(-15, -10); items.push({ y, draw: () => {
      const LH = PAL.packed.lauhala;
      // a woven basket, lit on its left; tails of the day's catch standing up out of it (B.creel: the newest last)
      const cr = B.creel || [];
      cr.slice(-3).forEach((c, i) => { const xx = x - 3 + i * 3, sw = Math.round(Math.sin(t * 2 + i * 2) * 0.6); for (let q = 0; q < 3; q++) put(xx + sw, y - 11 - q, c.body); put(xx - 1 + sw, y - 14, c.fin); put(xx - 2 + sw, y - 15, c.fin); put(xx + 1 + sw, y - 14, c.fin); put(xx + 2 + sw, y - 15, c.fin); });
      for (let yy = -11; yy <= 0; yy++) { const hw = 6 - (yy > -2 ? 1 : 0); for (let xx = -hw; xx <= hw; xx++) put(x + xx, y + yy, yy <= -10 ? (yy === -11 ? LH[4] : LH[2]) : xx === -hw ? LH[4] : xx === hw ? LH[1] : ((xx + (yy >> 1)) & 1) ? LH[2] : LH[3]); }
      if (cr.length) { put(x - 1, y - 10, cr[cr.length - 1].body); put(x, y - 10, cr[cr.length - 1].body); }
    } }); }
    // the stern lantern on its post
    const [lpx, lpy] = base(-L / 2 + 5, 6);
    items.push({ y: lpy, draw: () => {
      const BR = PAL.packed.brass;
      for (let z = 0; z < 20; z++) { put(lpx, lpy - z, k[2]); put(lpx + 1, lpy - z, k[1]); }
      for (let yy = 0; yy < 10; yy++) for (let xx = -3; xx <= 3; xx++) put(lpx + xx, lpy - 29 + yy, yy === 0 || yy === 9 ? BR[3] : Math.abs(xx) === 3 ? (xx < 0 ? BR[4] : BR[2]) : yy > 1 && yy < 8 && Math.abs(xx) < 2 ? PAL.packed.fire[3] : BR[5]);
      put(lpx, lpy - 30, BR[2]);
    } });
    B.flame = { bx: lpx, by: lpy - 25 };
    // Nalu at the helm, his hand on the tiller, facing forward
    const [nx, ny] = base(-L / 2 + 16, 0);
    items.push({ y: ny, draw: () => {
      const [t0x, t0y] = P(-L / 2 + 1, 0, HF + 4), [t1x, t1y] = P(-L / 2 + 21, -B.rud * 12, HF + 8);
      line(t0x, t0y, t1x, t1y, k[4]); line(t0x, t0y + 1, t1x, t1y + 1, k[2]);
      const [vw, fl] = viewOf(pose.fx, pose.fy);
      if (!blit(naluImg(vw), nx + Math.round(B.roll * 6), ny + 2, fl)) for (let q = 0; q < 24; q++) put(nx, ny - q, k[1]);
    } });
    // you, at the rod on the lee side, facing out over it
    const side = B.rodSide, [hx, hy] = base(2, side * 8);
    items.push({ y: hy, draw: () => {
      const sx = Math.round(hx + B.roll * 6), sy = hy + 2;
      const dx = pose.rx * side, dy = pose.ry * side, [vw, fl] = viewOf(dx, dy);
      // the rod: from your hands out over the side, bent a little; the line down to the water. When the angler module
      // has a line out (B.rig = { aim (world radians), lift 0..1, bend 0..1, side, out }), the rod points where the line
      // goes, lifts with your hands and bends with the tension; the line itself is drawn by the angler.
      const hand = [sx + (vw === "side" ? (fl ? -6 : 6) : 0), sy - 15];
      const rig = B.rig;
      let tx, ty, wx, wy, cx, cy;
      if (rig) {
        const a = rig.aim - B.h, ca = Math.cos(a), sa = Math.sin(a), el = 0.3 + rig.lift * 0.85, Lr = 48;
        const bend = clamp(rig.bend || 0, 0, 1.2), el2 = el - bend * 0.55;
        const hu = 2 + ca * 7, hv = side * 8 + sa * 7;
        [tx, ty] = P(hu + ca * Lr * Math.cos(el2), hv + sa * Lr * Math.cos(el2), HF + 15 + Lr * Math.sin(el2));
        const [mx, my] = P(hu + ca * Lr * 0.5 * Math.cos(el), hv + sa * Lr * 0.5 * Math.cos(el), HF + 15 + Lr * 0.5 * Math.sin(el) + 3.5);
        cx = mx; cy = my;
        const [gx, gy] = P(hu + ca * Lr * Math.cos(el2), hv + sa * Lr * Math.cos(el2), 0);
        B.tipBuf = { x: tx, y: ty, gx, gy };
      } else {
        [tx, ty] = P(10, side * (halfW(10) + 36), HF + 46); [wx, wy] = P(22, side * (halfW(22) + 60), 0);
        cx = (hand[0] + tx) / 2; cy = (hand[1] + ty) / 2 - 7;
        const [gx, gy] = P(10, side * (halfW(10) + 36), 0);
        B.tipBuf = { x: tx, y: ty, gx, gy };
      }
      const rod = () => { const LH = PAL.packed.lauhala; for (let s = 0; s <= 60; s++) { const q = s / 60, x = (1 - q) * (1 - q) * hand[0] + 2 * (1 - q) * q * cx + q * q * tx, y = (1 - q) * (1 - q) * hand[1] + 2 * (1 - q) * q * cy + q * q * ty; put(x, y, s % 12 === 11 ? LH[1] : q > 0.85 ? LH[4] : LH[3]); if (q < 0.4) put(x, y + 1, q < 0.12 ? PAL.packed.obsidian[2] : LH[1]); } };
      const back = vw === "back";
      if (back) rod();                        // (seen from behind, the rod goes out in front of you: drawn first)
      if (!blit(heroImg(vw, 0), sx, sy, fl)) for (let q = 0; q < 28; q++) put(sx, sy - q, PAL.packed.feather[1]);
      if (!back) rod();
      if (!rig) { for (let s = 0; s <= 60; s++) { const q = s / 60, x = tx + (wx - tx) * q, y = ty + (wy - ty) * q + Math.sin(q * Math.PI) * 10; if (s % 2 === 0) put(x, y, bo[4]); } B.lineIn = { bx: wx, by: wy }; }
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
    const head = [MAST_U, 0, HF + MH], tack = [MAST_U - 2, 0, HF + BOOM_Z];
    const d = Math.abs(B.boom), sb = Math.sign(B.boom) || B.lee;
    const clew = [MAST_U - BOOM * Math.cos(d), sb * BOOM * Math.sin(d), HF + BOOM_Z];
    // the sail's own normal (horizontal), toward the side its belly bulges
    let cu = clew[0] - tack[0], cv = clew[1] - tack[1]; const cl = Math.hypot(cu, cv) || 1; cu /= cl; cv /= cl;
    let nu = -cv, nv = cu; if (nv * sb < 0) { nu = -nu; nv = -nv; }
    const nwx = pose.fx * nu + pose.rx * nv, nwy = pose.fy * nu + pose.ry * nv;
    const vis = nwy >= 0 ? 1 : -1, litv = -(0.62 * nwx + 0.5 * nwy) * vis;       // the face we see, and how it meets the light
    const toneBase = litv > 0.12 ? 5 : litv > -0.4 ? 4 : 3;
    const mastBehind = nwy < 0;    // the sail bellies away from us: the mast stands in front of it
    // the mast: a round spar, lit on its left, darker toward the top; the halyard down its side
    const mast = () => { for (let z = HF; z <= HF + MH + 2; z += 0.5) { const [x, y] = P(MAST_U, 0, z), top = z > HF + MH * 0.7; put(x - 1, y, top ? k[3] : k[4]); put(x, y, k[2]); put(x + 1, y, k[1]); if (z < HF + MH * 0.5) put(x - 2, y, k[3]); if (((z * 2) | 0) % 9 === 0) put(x + 2, y, bo[2]); } };
    if (!mastBehind) mast();
    if (up > 0.04) {
      const topZ = HF + BOOM_Z + (MH - BOOM_Z) * up, hd = [head[0], head[1], topZ];
      const nS = Math.ceil((topZ - tack[2]) * 1.3) + 2, nR = Math.ceil(BOOM * 1.4) + 2;
      const furlBunch = B.furl > 0.05 ? B.furl : 0;
      for (let i = 0; i <= nS; i++) {
        const sl = i / nS;
        const lu = [tack[0] + (hd[0] - tack[0]) * sl, 0, tack[2] + (hd[2] - tack[2]) * sl];
        const le = [clew[0] + (hd[0] - clew[0]) * sl, clew[1] + (hd[1] - clew[1]) * sl, clew[2] + (hd[2] - clew[2]) * sl];
        for (let j = 0; j <= nR; j++) {
          const r = (j / nR) * (1 - furlBunch * 0.85);
          let bel = B.fill * 0.17 * BOOM * (1 - sl * 0.7) * Math.sin(Math.PI * r);
          const wave = Math.sin(r * 9 - t * 26 + sl * 5);
          if (B.luff > 0.05) bel += B.luff * 6 * Math.sin(Math.PI * r) * wave;
          const u = lu[0] + (le[0] - lu[0]) * r + nu * bel, v = lu[1] + (le[1] - lu[1]) * r + nv * bel, z = lu[2] + (le[2] - lu[2]) * r;
          let tone = toneBase;
          // the belly's shading: the curve turns away from the light toward the leech
          if (r > 0.62 && B.fill > 0.35) tone--;
          if (r > 0.3 && r < 0.5 && B.fill > 0.5 && litv > -0.4) tone = Math.min(5, tone + (PAL.bayer(j, i) > 0 ? 1 : 0));
          if (B.luff > 0.25 && wave > 0.3) tone += Math.sin(r * 9 - t * 26 + sl * 5 + 1) > 0 ? 1 : -1;
          if (((sl * (topZ - tack[2])) / 15) % 1 < 0.06) tone--;          // the seams between its panels
          if (r > 0.86 && ((sl * (topZ - tack[2])) / 15) % 1 > 0.4 && ((sl * (topZ - tack[2])) / 15) % 1 < 0.48) tone = 2;    // a batten pocket
          if (S.env.wind.gust > 0.22 && r < 0.4) tone++;
          if (j >= nR - 1 || i === 0) tone = 2;                           // the leech and foot: the sail's own hemmed edge
          const [x, y] = P(u, v, z); put(x, y, bo[clamp(tone, 1, 5)]);
        }
      }
    }
    if (mastBehind) mast();
    // the boom: a spar with its lit top edge, the sheet running from its end down to the stern quarter
    { const [x0, y0] = P(tack[0], tack[1], tack[2]), [x1, y1] = P(clew[0], clew[1], clew[2]); line(x0, y0, x1, y1, k[3]); line(x0, y0 + 1, x1, y1 + 1, k[1]); line(x0, y0 - 1, x1, y1 - 1, k[4]); put(x1, y1, k[1]);
      const [sx, sy] = P(-L / 2 + 12, sb * halfW(-L / 2 + 12) * 0.8, HF + 1); line(x1, y1 + 1, sx, sy, bo[3], 2); }
    // the pennant at the masthead: it streams with the wind you feel on deck, and snaps in the gusts
    const [px, py] = P(MAST_U, 0, HF + MH + 2), ax = Math.cos(B.aw.to), ay = Math.sin(B.aw.to), HI = PAL.packed.hibiscus;
    const flap = 0.5 + 0.8 * S.env.wind.gust;
    for (let q = 1; q <= 14; q += 0.5) { const w = Math.sin(q * 0.55 - t * 22) * flap * (q / 14) * 4, x = px + ax * q - ay * w, y = py + ay * q * 0.6 + ax * w; put(x, y, q < 9 ? HI[2] : HI[3]); if (q < 6) put(x, y + 1, HI[1]); }
  }
  // her shadow on the water (by day), the bow wave, then the boat, then spray
  function draw(g, S) {
    if (!S.boat) return;
    paintBoat(S);
    const ox = S.cam.ix, oy = S.cam.iy, t = S.time, L0 = S.env ? S.env.light : 1;
    const bxw = Math.round(B.x) - BOX, byw = Math.round(B.y + B.heave) - BOY;
    // her shadow, away from the sun (down and to the right): in deep water a soft dark on the surface; in the shallows it
    // falls on the floor through the water, further off her the deeper it is, and fades out past about 4 fathoms; under a
    // cloud there is no sun to cast it. Two dithered levels: the core (hull, sail's foot) and the thinner sail.
    const Wd = window.SRWorld, cloudK = Wd && Wd.shadeAt ? Wd.shadeAt(B.x, B.y) : 0;
    const sunK = sm(0.35, 0.6, L0) * (1 - cloudK * 1.4);
    if (sunK > 0.08) {
      const dep = Wd ? Math.max(0, Wd.waterDepth(B.x, B.y)) : 10, onFloor = dep < 4.5, fade = onFloor ? 1 - sm(2.5, 4.5, dep) : 1;
      const off = onFloor ? 4 + dep * 9 : 5, dx0 = off * 0.85, dy0 = off * 0.6;
      const k1 = sunK * fade * (onFloor ? 0.9 : 0.55), k2 = k1 * 0.55;
      if (k1 > 0.06) {
        const C1 = PAL.css(onFloor ? PAL.R.water[1] : PAL.R.water[0]);
        g.fillStyle = C1;
        const sh = (u, v, z, kk) => { const x = B.x + pose.fx * u + pose.rx * v + z * 0.55 + dx0, y = B.y + pose.fy * u + pose.ry * v + z * 0.36 + dy0, px = Math.round(x), py = Math.round(y); if (PAL.bayer(px, py) + 0.5 < kk) g.fillRect(px - ox, py - oy, 1, 1); };
        for (let u = -L / 2; u <= L / 2; u += 0.9) { const hw = halfW(u); for (let v = -hw; v <= hw; v += 0.9) sh(u, v, 0, k1); }
        if (B.furl < 0.6) {
          const d = Math.abs(B.boom), sb = Math.sign(B.boom) || B.lee, cu = MAST_U - BOOM * Math.cos(d), cv = sb * BOOM * Math.sin(d);
          for (let i = 0; i <= 60; i++) { const sl = i / 60, z = HF + BOOM_Z + (MH - BOOM_Z) * sl * (1 - B.furl); for (let j = 0; j <= 36; j++) { const r = (j / 36) * (1 - sl); sh(MAST_U + (cu - MAST_U) * r, cv * r, z, j < 3 ? k1 : k2); } }
        }
      }
    }
    // the bow wave: a cushion of foam round her stem that grows with her speed
    const vf = Math.max(0, B.vf), sk = Math.min(1, vf / 60);
    if (sk > 0.05) {
      const FO = PAL.R.foam;
      for (let u = L / 2 - 44; u <= L / 2 + 2; u += 0.6) for (const side of [-1, 1]) {
        const reach = (u - (L / 2 - 44)) / 46, off = halfW(Math.min(u, L / 2)) + 1.5 + reach * 4 * sk;
        for (const o2 of [0, 1.2]) {
          const x = B.x + pose.fx * u + pose.rx * (off + o2) * side, y = B.y + pose.fy * u + pose.ry * (off + o2) * side, px = Math.round(x), py = Math.round(y);
          if (K.hash2(px, py, (t * 10) | 0) > sk * (0.4 + reach * 0.6) * (o2 ? 0.6 : 1)) continue;
          g.fillStyle = PAL.css(reach > 0.6 && !o2 ? FO[4] : FO[2]); g.fillRect(px - ox, Math.round(y + B.heave) - oy, 1, 1);
        }
      }
    }
    g.drawImage(BC, bxw - ox, byw - oy);
    if (B.tipBuf) B.tip = { x: bxw + B.tipBuf.x, y: byw + B.tipBuf.y, gx: bxw + B.tipBuf.gx, gy: byw + B.tipBuf.gy };
    // the line's entry: a small ring on the water
    if (B.lineIn) { const wx = bxw + B.lineIn.bx, wy = byw + B.lineIn.by, r = 2 + ((t * 1.5) % 1) * 6; g.fillStyle = PAL.css(PAL.R.foam[3]); g.fillRect(Math.round(wx - r) - ox, Math.round(wy) - oy, 1, 1); g.fillRect(Math.round(wx + r) - ox, Math.round(wy) - oy, 1, 1); g.fillRect(Math.round(wx) - ox, Math.round(wy - r * 0.5) - oy, 1, 1); }
    g.fillStyle = PAL.css(PAL.R.foam[4]);
    for (const p of spray) g.fillRect(Math.round(p.x) - ox, Math.round(p.y - p.z) - oy, 1, 1);
    // her lantern: a pool of warm light at night (the light pass draws it, and the flame)
    if (B.flame && window.SRWorld) { const fx = bxw + B.flame.bx, fy = byw + B.flame.by; SRWorld.light({ x: fx, y: fy + 30, r: 190, k: 1, flame: { x: fx, y: fy } }); }
  }

  // ---------------------------------------------------------------- the camera: ahead of her, eased, inside the map
  function camTo(S, snap, dt) {
    const Wd = window.SRWorld, VW = S.VW, VH = S.VH;
    const lx = clamp(B.vx * 0.7, -VW * 0.22, VW * 0.22), ly = clamp(B.vy * 0.7, -VH * 0.2, VH * 0.2);
    let tx = B.x + lx - VW / 2, ty = B.y + ly - VH / 2 - 30;
    // something to watch (the lure, a hooked fish): frame it with the boat, the boat kept well on screen
    const f = S.camFocus;
    if (f) { tx += clamp((f.x - B.x) * f.k, -VW * 0.3, VW * 0.3) - lx * f.k; ty += clamp((f.y - B.y) * f.k, -VH * 0.28, VH * 0.28) - ly * f.k; }
    if (Wd) { tx = clamp(tx, 0, Wd.W - VW - 1); ty = clamp(ty, 0, Wd.H - VH - 1); }
    if (snap) { S.cam.x = tx; S.cam.y = ty; camV.x = camV.y = 0; return; }
    // a critically damped spring: no lag-snap, no overshoot
    const w = 2.6;
    for (const a of ["x", "y"]) { const d = S.cam[a] - (a === "x" ? tx : ty); camV[a] += (-w * w * d - 2 * w * camV[a]) * dt; S.cam[a] += camV[a] * dt; }
    if (B.shake > 0) { S.cam.x += (Math.random() - 0.5) * B.shake * 2; S.cam.y += (Math.random() - 0.5) * B.shake * 2; }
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
      for (let k = 0; k < n; k++) { const s = Math.random() < 0.5 ? -1 : 1; spray.push({ x: bx, y: by, z: 2, vx: fx * B.vf * 0.75 - fy * s * (35 + Math.random() * 60), vy: fy * B.vf * 0.75 + fx * s * (35 + Math.random() * 60), vz: 50 + Math.random() * 70, life: 0.6, t: 0 }); }
    }
  }
  // (the sail's flutter, the hull's water and the rig are beds in js/audio.js, mixed by js/sr_sound.js from this state)

  // ---------------------------------------------------------------- HUD: point of sail, speed, depth, the sheet
  function hud(s, u, S) {
    if (!S.boat) return;
    if (S.angle && S.angle.busy && S.angle.busy()) return;       // (the angler's HUD has the bottom of the screen)
    const VW = S.VW, VH = S.VH, px = 6, th = S.textPx(px) + 3, bw = 96, cx = VW / 2, y0 = VH - (S.TOUCH ? 30 : 8) - th * 2 - 8;
    // what Nalu is doing with her (your last order), over the sail's own panel
    const st = window.SRHelm ? "Nalu: " + SRHelm.status() : "";
    const hw = window.SRHelm && SRHelm.posWord ? SRHelm.posWord() : null;
    const word = hw && B.furl <= 0.5 && (B.irons || B.luff > 0.4) ? hw : B.furl > 0.5 ? (S.TOUCH ? "SAIL to hoist" : "X to hoist") : B.aground ? "Aground" : B.irons ? "In irons" : B.luff > 0.4 ? (B.auto ? "Luffing" : S.TOUCH ? "Luffing: haul in (SHEET up)" : "Luffing: haul in (W)") : B.stall ? (B.auto ? "Stalled" : S.TOUCH ? "Stalled: ease out (SHEET down)" : "Stalled: ease out (S)") : "Drawing";
    const wl = (B.auto ? "Nalu trims: " : "") + (B.auto ? word.toLowerCase() : word);
    s.font = S.font(px); const pw = Math.max(bw + 8, st ? s.measureText(st).width / u + 10 : 0, (() => { s.font = S.font(5); return s.measureText(wl).width / u + 10; })());
    s.fillStyle = "rgba(8,18,48,0.8)"; s.fillRect((cx - pw / 2) * u, (y0 - 3 - (st ? th : 0)) * u, pw * u, (th * 2 + 10 + (st ? th : 0)) * u);
    if (st) S.text(s, st, cx, y0 - th, px, "#e2faf6", "center");
    const depth = B.depth, dTxt = depth < 1 ? Math.round(depth * 6) + " ft" : depth.toFixed(depth < 10 ? 1 : 0) + " fm";
    S.text(s, `${B.furl > 0.5 ? "Sail down" : POS[B.pos]}  ${B.kt.toFixed(1)} kt  ${dTxt}`, cx, y0, px, "#fcdd76", "center");
    // the sheet: where the boom is, and the band where the sail draws best
    const by = y0 + th + 2, bx0 = cx - bw / 2, ok0 = clamp((B.alpha - 0.45 - 0.1) / 1.38, 0, 1), ok1 = clamp((B.alpha - 0.18 - 0.1) / 1.38, 0, 1);
    s.fillStyle = PAL.css(PAL.R.bio_blue[2]); s.fillRect(bx0 * u, by * u, bw * u, 4 * u);
    if (!B.irons && B.furl < 0.5) { s.fillStyle = PAL.css(PAL.R.fern[4]); s.fillRect((bx0 + ok0 * bw) * u, by * u, Math.max(1, (ok1 - ok0) * bw) * u, 4 * u); }
    s.fillStyle = "#fcdd76"; s.fillRect((bx0 + B.sheet * bw - 1) * u, (by - 1) * u, 2 * u, 6 * u);
    S.text(s, wl, cx, by + 6, 5, B.luff > 0.4 || B.stall || B.irons || B.aground ? "#feeca0" : "#a4f2e2", "center");
    // the first moments: how to work her (unless the controls strip at the top already says it)
    if (hintT > 0 && !(window.SRControls && SRControls.stripOn())) {
      S.hint(s, S.TOUCH ? "Nalu steers: give him orders on the HELM wheel (or ORDERS).  The sail is yours: SAIL, SHEET.  Hold CAST." : "Nalu steers: A/D port or starboard (hold to keep turning)   1-6 orders (G lists them)   X sail   W/S sheet   Hold the mouse to cast", y0 - th * 2 - 8, 6, "#e2faf6", Math.min(1, hintT / 2));
    }
  }

  // ---------------------------------------------------------------- API
  window.SRBoat = {
    state: B, L, BEAM, DRAFT, WIND_PX, PX_PER_KT, MPX_PER_KT, SC, POS,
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
    SR.register("boat", { order: 40, init, update, draw, hud, key, save, resize: (vw, vh, S) => camTo(S, true) });
  }
})();
