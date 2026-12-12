// Nā Ala Kai: Nalu at the helm. You don't steer the ʻIwa: Nalu does, and you give him orders. The sail is still
// yours (X hoists and lowers it, W/S hauls in and eases the sheet); everything about where she goes is an order.
//
// Orders (window.SRHelm.give(id, arg); the keys and touch controls are listed in js/sr_controls.js):
//   port / stbd     "a little" (15 degrees off the course he's holding) or "hard" (60); a held key or a held wheel
//                   keeps her coming round ("turn") until you let go, then he steadies her on the new heading
//   steady          hold the heading she has now
//   mark            head for a chart mark (SRWorld.marks(): the pier, the pass, the islet ...); again: the next one
//   point           head for a spot you choose (right-click the sea; on a phone ORDERS > "Where I tap")
//   follow          follow the birds over a frenzy, or else the nearest fish showing at the surface
//   hold            hold her over this spot: he heads her up into the wind so she stops, and brings her back if she drifts
//   heave           heave to: head up and let her lie, drifting
//   home            take us home (Nalu's pier); then he holds her there
// He sails like a sailor: a mark upwind is reached by beating (close-hauled, tacking when the mark falls behind the
// beam), he looks ahead for rocks, reef, the pier and water too shallow for her draft and bears off round them, and
// with the sail down he sculls her slowly. Each order gets an answer, on screen over the boat and as a wordless voice
// (SRSound.crew). Writes SR.boat.helm = { steer (-1..1), scull (px/s^2) } each frame; sr_boat steers by it, but the
// angler's own B.cmd (the chase in a fight) comes first.
(function () {
  const SR = window.SR; if (!SR) return;
  const TAU = Math.PI * 2;
  const ang = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const NOGO = 0.95;             // close-hauled: about 54 degrees off the true wind is as high as she points (the apparent wind comes further forward)
  const LITTLE = 0.26, HARD = 1.05, HOLDKEY = 0.32;
  // distances are world px at the island's scale (SC: how much bigger than the first test's); speeds are her model units
  // (12 to the knot, SR.boat.speed)
  const SC = 2.5, ANCHOR_FM = 10;
  const COMPASS = ["east", "east-southeast", "southeast", "south-southeast", "south", "south-southwest", "southwest", "west-southwest", "west", "west-northwest", "northwest", "north-northwest", "north", "north-northeast", "northeast", "east-northeast"];
  const compass = (a) => COMPASS[Math.round((((a % TAU) + TAU) % TAU) / (Math.PI / 8)) % 16];

  // the orders, as the panel (G) and the phone's ORDERS list show them
  const ORDERS = [
    { id: "steady", key: "1", label: "Steady as she goes" },
    { id: "mark", key: "2", label: "Head for a mark" },
    { id: "follow", key: "3", label: "Follow the birds" },
    { id: "hold", key: "4", label: "Hold her here" },
    { id: "heave", key: "5", label: "Heave to" },
    { id: "home", key: "6", label: "Take us home" },
  ];
  const H = {
    order: "steady", want: null, pt: null, markI: -1, hard: false, turnDir: 0, tackSide: 0, tackT: -99, avoidT: -99,
    talk: null, panel: false, pick: false, steer: 0, scull: 0, dist: 0, tgt: null, arrived: false, flashT: -99, held: null, noGoT: -99,
    ORDERS,
  };

  // ---------------------------------------------------------------- talk: you say it, Nalu answers
  function talk(you, nalu, sound, delay) {
    H.talk = { you, nalu, t0: SR.time, d: 3.4 };
    if (window.SRSound) { SRSound.hush(3); setTimeout(() => { if (SR.active && window.SRSound) SRSound.crew(sound || "aye"); }, (delay === undefined ? 0.45 : delay) * 1000); }
  }
  const nalu = (text, sound) => { H.talk = { you: null, nalu: text, t0: SR.time - 0.45, d: 3.4 }; if (window.SRSound) SRSound.crew(sound || "call"); };

  // ---------------------------------------------------------------- marks
  function marks() {
    const W = window.SRWorld; if (!W) return [];
    const raw = typeof W.marks === "function" ? W.marks() : W.marks || [];
    const list = raw.length ? raw : W.spawn ? [{ id: "pier", name: "the pier", x: W.spawn.x, y: W.spawn.y, home: true }] : [];
    return list.map((m) => free(m));
  }
  // a mark always lies in water she can float in (nudged off whatever it was set on)
  function free(m) {
    const W = window.SRWorld, D = window.SRBoat ? SRBoat.DRAFT : 0.3; let x = m.x, y = m.y;
    for (let k = 0; k < 40 && W.blocked(x, y, D + 0.2); k++) { const n = W.normalAt(x, y); x += n.x * 12; y += n.y * 12; }
    return Object.assign({}, m, { x, y });
  }
  const homeMark = () => marks().find((m) => m.home) || marks()[0] || null;

  // what there is to follow: the birds over a frenzy; else the nearest fish showing (rings, ripples) within reach
  // (once he has a school he keeps to it: a new sign near where it was last seen moves the mark; only after 8 s without
  // one does he look for another. Your own lure's rings, and a hooked fish's, are not fish to follow.)
  function signs(F, B) {
    const A = window.SRAngle, L = A && A.state && A.state.lure, hk = A && A.state && A.state.fish;
    const out = [];
    for (const r of (F.ripples || []).concat(F.rings || [])) {
      if (!Number.isFinite(r.x) || (r.r !== undefined && r.r < 2.5)) continue;
      if (L && Math.hypot(r.x - L.x, r.y - L.y) < 120) continue;
      if (hk && Math.hypot(r.x - hk.x, r.y - hk.y) < 120) continue;
      out.push(r);
    }
    return out;
  }
  function followPoint(fresh) {
    const F = window.SRFish, B = SR.boat; if (!F || !B) return null;
    if (F.frenzy) { H.lock = { x: F.frenzy.x, y: F.frenzy.y, t: SR.time, what: "the birds" }; return { x: F.frenzy.x, y: F.frenzy.y, what: "the birds" }; }
    const sg = signs(F, B), lk = H.lock;
    if (lk && !fresh) {
      let best = null, bd = 260;
      for (const r of sg) { const d = Math.hypot(r.x - lk.x, r.y - lk.y); if (d < bd) { bd = d; best = r; } }
      if (best) { lk.x = best.x; lk.y = best.y; lk.t = SR.time; }
      if (best || SR.time - lk.t < 8) return { x: lk.x, y: lk.y, what: lk.what };
    }
    let best = null, bd = 1300;
    for (const r of sg) { const d = Math.hypot(r.x - B.x, r.y - B.y); if (d < bd && d > 100) { bd = d; best = r; } }
    if (!best) { H.lock = null; return null; }
    H.lock = { x: best.x, y: best.y, t: SR.time, what: "that fish" };
    return { x: best.x, y: best.y, what: "that fish" };
  }
  // the beat: is the point upwind of her (inside the no-go)? then say how he'll get there
  function beatPlan(pt) {
    const B = SR.boat, E = SR.env; if (!B || !E || !pt) return "";
    const upw = E.wind.dir + Math.PI, br = Math.atan2(pt.y - B.y, pt.x - B.x), d = Math.hypot(pt.x - B.x, pt.y - B.y);
    if (Math.abs(ang(br - upw)) >= NOGO || B.furlTo === 1) return "";
    const tacks = Math.max(1, Math.round(d / 2600));
    return ` It's to windward: we'll beat up to it${tacks > 1 ? `, ${tacks} or ${tacks + 1} tacks` : ", a tack or two"}.`;
  }

  // ---------------------------------------------------------------- orders
  function give(id, arg) {
    const B = SR.boat; if (!B) return false;
    // a fish on: he's keeping her steady for you (or chasing it when you call for it), not taking new orders
    if (window.SRAngle && SRAngle.mode() === "fight") { nalu(SR.TOUCH ? "Not with a fish on. Hold CHASE if it runs." : "Not with a fish on. Hold R if it runs.", "hmm"); return false; }
    const hb = H.want === null || !["steady", "course"].includes(H.order) ? B.h : H.want;
    H.arrived = false; H.hard = false; H.turnDir = 0; H.flashT = SR.time; H.tackSide = 0; RT = null; JOB = null; H.way = null; H.turnWay = 0; H.anchor = null; H.prog = null; H.vmgBadT = 0; H.buildT = 0; H.poleT = 0; H.pushT = 0; H.stuckN = 0; H.stuckT = 0; H.ironsT = 0; H.confT = 0; H.pinch = 0; H.shoot = false; PEN.clear();
    const furled = B.furlTo === 1;
    switch (id) {
      case "port": case "stbd": {
        const s = id === "port" ? -1 : 1, hard = arg === "hard";
        H.order = "course"; H.want = ang(hb + s * (hard ? HARD : LITTLE)); H.hard = hard; H.pt = null;
        talk(hard ? (s < 0 ? "Hard to port!" : "Hard to starboard!") : s < 0 ? "Bring her to port a little." : "Starboard a little.", hard ? "Hard over, aye." : s < 0 ? "Port a little, aye." : "Starboard a little, aye.", "aye");
        break;
      }
      case "turn": {        // a held key or wheel: keep her coming round
        const s = arg < 0 ? -1 : 1;
        H.order = "turn"; H.turnDir = s; H.pt = null; H.hard = true;
        talk(s < 0 ? "Bring her round to port." : "Bring her round to starboard.", "Coming round.", "ok");
        break;
      }
      case "steady": {
        H.order = "steady"; H.want = B.h; H.pt = null;
        talk(arg === "meet" ? "Meet her... steady." : "Steady as she goes.", `Steady, ${compass(B.h)}.`, "aye");
        break;
      }
      case "mark": {
        const L = marks(); if (!L.length) { nalu("No marks on this chart yet.", "hmm"); return false; }
        let i;
        if (Number.isInteger(arg)) i = clamp(arg, 0, L.length - 1);
        else if (H.order === "mark" && H.markI >= 0) i = (H.markI + 1) % L.length;           // again: the next one
        else { i = 0; let bd = 1e9; L.forEach((m, k) => { const d = Math.hypot(m.x - B.x, m.y - B.y); if (d > 300 && d < bd) { bd = d; i = k; } }); }   // the nearest one we aren't at
        H.markI = i; H.pt = L[i]; H.order = "mark";
        talk(`Take us to ${L[i].name}.`, `${cap(L[i].name)}, aye.${beatPlan(L[i])}`, "aye");
        break;
      }
      case "point": {
        H.order = "point"; H.pt = free({ name: "there", x: arg.x, y: arg.y });
        talk("Take us over there.", "Aye, over there." + beatPlan(H.pt), "aye");
        break;
      }
      case "follow": {
        H.lock = null;
        const p = followPoint(true);
        if (!p) { talk("Find us some fish.", "Nothing showing. Keep your eyes on the water.", "hmm"); H.order = "steady"; H.want = B.h; H.pt = null; return false; }
        H.order = "follow"; H.pt = p;
        talk(p.what === "the birds" ? "Follow the birds!" : "Go after that fish.", p.what === "the birds" ? "I see them. Hold on." : "After it, aye.", "hey");
        break;
      }
      case "hold": {
        H.order = "hold"; H.pt = { x: B.x, y: B.y, name: "here" }; H.drift = false; H.shoot = false; H.anchor = null; H.dropSaid = false;
        const W = window.SRWorld, dep = W ? W.waterDepth(B.x, B.y) : 99;
        talk("Hold her here.", dep < ANCHOR_FM ? "Letting go the anchor." : furled ? "Too deep to anchor. I'll keep her here with the oar." : "Too deep to anchor. I'll spill the wind and keep her here.", "aye");
        break;
      }
      case "heave": {
        H.order = "heave"; H.pt = null; H.side = Math.sign(ang(B.h - (SR.env.wind.dir + Math.PI))) || 1;
        talk("Heave to.", "Heaving to. She'll lie quiet.", "ok");
        break;
      }
      case "home": {
        const m = homeMark(); if (!m) return false;
        H.order = "home"; H.pt = m;
        talk("Take us home.", "Home, aye. Back to the pier." + beatPlan(m), "laugh");
        break;
      }
      default: return false;
    }
    if (furled && !["hold", "heave", "steady"].includes(H.order)) setTimeout(() => { if (SR.active && SR.boat && SR.boat.furlTo === 1) nalu("Sail's down. I'll scull her, but hoist it (X) and she'll go.", "hmm"); }, 1600);
    H.panel = false; H.pick = false;
    return true;
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // ---------------------------------------------------------------- input (desktop)
  const TURN = { KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1 };
  const NUM = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3, Numpad5: 4, Numpad6: 5 };
  function key(code, down, repeat, S) {
    const fight = window.SRAngle && SRAngle.mode() === "fight";
    if (TURN[code] !== undefined) {
      if (fight) { H.held = null; return false; }            // (the rod's side pressure: js/sr_angle.js)
      const s = TURN[code];
      if (down) {
        if (repeat || (H.held && H.held.s === s)) return true;
        if (S.keys.ShiftLeft || S.keys.ShiftRight) { give(s < 0 ? "port" : "stbd", "hard"); H.held = null; return true; }
        H.held = { s, t: S.time, turning: false, code };
      } else if (H.held && H.held.s === s) {
        const h = H.held; H.held = null;
        if (h.turning) give("steady", "meet"); else give(s < 0 ? "port" : "stbd", "little");
      }
      return true;
    }
    if (!down || repeat) return NUM[code] !== undefined || code === "KeyG" || code === "Tab";
    if (NUM[code] !== undefined) {
      const o = ORDERS[NUM[code]];
      if (H.panel && o.id === "mark") { give("mark"); return true; }
      give(o.id); return true;
    }
    if (code === "KeyG" || code === "Tab") { H.panel = !H.panel; return true; }
    if (code === "Escape" && (H.panel || H.pick)) { H.panel = false; H.pick = false; return true; }
    return false;
  }
  // the panel's rows are clickable; a right click on the sea is "take us there"; on a phone, "Where I tap" takes the next tap
  let rows = [];
  function pointer(type, p, e, S) {
    if (type !== "down") return false;
    if (H.panel && p.kind === "mouse") for (const r of rows) if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { if (r.id === "close") H.panel = false; else if (r.id === "mark" && r.i !== undefined) give("mark", r.i); else give(r.id); return true; }
    if (H.pick && !p.edge) { give("point", { x: p.x + S.cam.x, y: p.y + S.cam.y }); return true; }
    if (p.kind === "mouse" && p.button === 2) { give("point", { x: p.x + S.cam.x, y: p.y + S.cam.y }); return true; }
    return false;
  }
  function release() { if (H.held) { const h = H.held; H.held = null; if (h.turning) give("steady", "meet"); } }

  // ---------------------------------------------------------------- the way there: a route round the reef and the rocks
  // A* over the gameplay tiles (32 px, 8 ways) of the whole sea (about 1000 x 770 of them), in slices of a few
  // milliseconds a frame so a long passage never stalls the game: the arrays are made once and reused (a stamp per
  // search instead of clearing them), the tiles are read from js/sr_world.js's regions, the heuristic is weighted a
  // little toward the goal. She needs her beam of clear water: a tile beside a hazard costs more, and one with a hazard
  // on two sides is not used (except near where she starts and ends). Legs where she has been stuck before cost more
  // (PEN). Meanwhile she heads straight for it, the look-ahead bearing her off anything in the way. Planned again every
  // so often (a moving target, the tide) and whenever the order changes; the route is pulled tight as she goes (each
  // waypoint passed once she can see the next clear).
  const MAXN = 220000, SLICE = 3.5;
  let RT = null, JOB = null;          // the route: { to, pts: [{x,y}], t, ok }; JOB: a search under way
  let NT = 0, GV = null, PAR = null, GEN = null, FL = null, gen = 1;
  const PEN = new Map();              // tile -> extra cost (where she got stuck)
  function lineClear(W, ax, ay, bx, by, D) {
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, nx = -dy / l * 22, ny = dx / l * 22;
    for (let s = 0; s <= l; s += 16) { const x = ax + dx * s / l, y = ay + dy * s / l; if (W.blocked(x, y, D) || W.blocked(x + nx, y + ny, D) || W.blocked(x - nx, y - ny, D)) return false; }
    return true;
  }
  // (planned with water to spare: a third of a fathom under her keel more than she needs, so a falling tide doesn't
  // leave her on a flat halfway along; only if there's no such way does he try it with less. Round where she starts,
  // anything she floats in will do: she may be in the shallows already)
  const SPARE = 0.33;
  function startPlan(S, to, tight) {
    const W = window.SRWorld, B = S.boat, D0 = window.SRBoat ? SRBoat.DRAFT : 0.3, D = D0 + 0.08 + (tight ? 0 : SPARE);
    const T = W.T || 32, TW = W.TW, TH = W.TH, N = TW * TH;
    if (!TW || !TH || !W.tileOK) return null;
    if (N !== NT) { NT = N; GV = new Float32Array(N); PAR = new Int32Array(N); GEN = new Uint32Array(N); FL = new Uint8Array(N); }
    gen = (gen + 1) >>> 0 || 1;
    const ti = (x) => clamp((x / T) | 0, 0, TW - 1), tj = (y) => clamp((y / T) | 0, 0, TH - 1);
    const s0 = tj(B.y) * TW + ti(B.x), g0 = tj(to.y) * TW + ti(to.x);
    // (legs to windward cost more: she has to beat, about half as far again through the water, and in a narrow
    // channel she can't tack at all, so a way to windward between hazards costs a great deal: he'd rather go round)
    const upw = S.env ? S.env.wind.dir + Math.PI : 0, cn = Math.cos(NOGO);
    const J = { to, D, T, TW, TH, s0, g0, gx: g0 % TW, gy: (g0 / TW) | 0, sx: s0 % TW, sy: (s0 / TW) | 0, heap: [], hf: [], n: 0, done: false, pts: null, t0: S.time, upx: Math.cos(upw), upy: Math.sin(upw), cn, beatOK: !(S.boat && S.boat.furlTo === 1), tight: !!tight, D0: D0 - 0.04 };
    touch(s0); GV[s0] = 0; push(J, s0, h(J, s0));
    return J;
  }
  function touch(k) { if (GEN[k] !== gen) { GEN[k] = gen; GV[k] = 1e9; PAR[k] = -1; FL[k] = 0; } }
  // FL bits: 1 shut, 2 known, 4 floats, 8 clearance known, 16 has clearance
  function ok(J, k) { touch(k); if (!(FL[k] & 2)) { FL[k] |= 2; if (SRWorld.tileOK(k % J.TW, (k / J.TW) | 0, J.D)) FL[k] |= 4; } return (FL[k] & 4) !== 0; }
  function roomy(J, k) {
    if (FL[k] & 8) return (FL[k] & 16) !== 0;
    const i = k % J.TW, j = (k / J.TW) | 0; let bad = 0, side = 0;
    for (let e = 0; e < 4; e++) { const a = i + [1, -1, 0, 0][e], b = j + [0, 0, 1, -1][e]; if (a < 0 || b < 0 || a >= J.TW || b >= J.TH || !ok(J, b * J.TW + a)) { bad++; side |= e < 2 ? 1 : 2; } }
    FL[k] |= 8; if (!(bad >= 3 || side === 3 && bad >= 2)) FL[k] |= 16;
    return (FL[k] & 16) !== 0;
  }
  const h = (J, k) => { const dx = Math.abs((k % J.TW) - J.gx), dy = Math.abs(((k / J.TW) | 0) - J.gy); return (Math.max(dx, dy) + 0.414 * Math.min(dx, dy)) * 1.3; };
  function push(J, k, f) { const H2 = J.heap, F = J.hf; H2.push(k); F.push(f); let i = H2.length - 1; while (i > 0) { const q = (i - 1) >> 1; if (F[q] <= F[i]) break; [H2[q], H2[i]] = [H2[i], H2[q]]; [F[q], F[i]] = [F[i], F[q]]; i = q; } }
  function pop(J) { const H2 = J.heap, F = J.hf, top = H2[0], lk = H2.pop(), lf = F.pop(); if (H2.length) { H2[0] = lk; F[0] = lf; let i = 0; for (;;) { const a = i * 2 + 1, b = a + 1; let m = i; if (a < H2.length && F[a] < F[m]) m = a; if (b < H2.length && F[b] < F[m]) m = b; if (m === i) break; [H2[m], H2[i]] = [H2[i], H2[m]]; [F[m], F[i]] = [F[i], F[m]]; i = m; } } return top; }
  // a slice of the search; true when it has finished (J.pts the tiles' corners, or null: no way found)
  function stepPlan(J, ms) {
    const t0 = performance.now(), TW = J.TW, TH = J.TH;
    while (J.heap.length && J.n < MAXN) {
      if ((J.n & 255) === 0 && performance.now() - t0 > ms) return false;
      const k = pop(J); if (FL[k] & 1) continue; FL[k] |= 1; J.n++;
      if (k === J.g0) { J.done = true; break; }
      const i = k % TW, j = (k / TW) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= TW || b >= TH) continue;
        const q = b * TW + a; touch(q); if (FL[q] & 1) continue;
        const endish = Math.abs(a - J.gx) + Math.abs(b - J.gy) < 4 || Math.abs(a - J.sx) + Math.abs(b - J.sy) < 4;
        if (q !== J.g0 && !ok(J, q) && !(Math.abs(a - J.sx) + Math.abs(b - J.sy) < 5 && SRWorld.tileOK(a, b, J.D0))) continue;
        if (di && dj && (!ok(J, j * TW + a) || !ok(J, b * TW + i))) continue;            // (no cutting a corner of the reef)
        if (q !== J.g0 && !endish && !roomy(J, q)) continue;                              // (her beam's worth of water)
        let c = di && dj ? 1.414 : 1, edge = false;
        for (let e = 0; e < 8; e++) { const ea = a + [1, -1, 0, 0, 1, 1, -1, -1][e], eb = b + [0, 0, 1, -1, 1, -1, 1, -1][e]; if (ea < 0 || eb < 0 || ea >= TW || eb >= TH || !ok(J, eb * TW + ea)) { c += 1.2; edge = true; break; } }   // keep off the edges
        if (J.beatOK && (di * J.upx + dj * J.upy) / (di && dj ? 1.414 : 1) > J.cn) c *= edge ? 3.2 : 1.5;
        const pen = PEN.get(q); if (pen) c += pen;
        const ng = GV[k] + c; if (ng < GV[q]) { GV[q] = ng; PAR[q] = k; push(J, q, ng + h(J, q)); }
      }
    }
    J.done = true;
    if (!(GEN[J.g0] === gen && (FL[J.g0] & 1))) { J.pts = null; return true; }
    const T = J.T, tiles = [];
    for (let k = J.g0; k !== -1 && k !== J.s0; k = PAR[k]) tiles.push(k);
    tiles.reverse();
    // only the corners (where the way turns), as points
    const out = []; let pd = null;
    for (let q = 0; q < tiles.length; q++) {
      const k = tiles[q], nk = tiles[q + 1];
      if (nk === undefined) break;
      const d = (nk % TW) - (k % TW) + ((((nk / TW) | 0) - ((k / TW) | 0)) * 7);
      if (pd !== null && d !== pd) out.push({ x: ((k % TW) + 0.5) * T, y: (((k / TW) | 0) + 0.5) * T });
      pd = d;
    }
    out.push({ x: J.to.x, y: J.to.y });
    J.pts = out;
    return true;
  }
  // the heading for the next leg toward pt (and the leg's waypoint passed once she's close or can see past it)
  let seeT = 0;
  function route(S, pt) {
    const B = S.boat, W = window.SRWorld, D = (window.SRBoat ? SRBoat.DRAFT : 0.3) + 0.08 + SPARE;
    const moved = RT && RT.to !== pt && Math.hypot(RT.to.x - pt.x, RT.to.y - pt.y) > 100;
    const stale = !RT || moved || S.time - RT.t > (RT.ok ? 20 : 6);
    if (stale && !JOB) {
      const d = Math.hypot(pt.x - B.x, pt.y - B.y);
      if (d < 2400 && lineClear(W, B.x, B.y, pt.x, pt.y, D)) RT = { to: pt, pts: [{ x: pt.x, y: pt.y }], t: S.time, ok: true };
      else { try { JOB = startPlan(S, pt); } catch (e) { JOB = null; } if (!JOB) RT = { to: pt, pts: [{ x: pt.x, y: pt.y }], t: S.time, ok: false }; else if (!RT || moved) RT = { to: pt, pts: [{ x: pt.x, y: pt.y }], t: S.time - 3, ok: false }; }
    }
    if (JOB) {
      let fin = false; try { fin = stepPlan(JOB, K.perf && K.perf.level ? SLICE * 0.7 : SLICE); } catch (e) { fin = true; JOB.pts = null; }
      if (fin && !JOB.pts && !JOB.tight) { const t0 = JOB.t0; try { JOB = startPlan(S, pt, true); JOB.t0 = t0; } catch (e) { JOB = null; } fin = false; if (!JOB) fin = false; }
      if (fin && JOB) { const J = JOB; JOB = null; RT = { to: pt, pts: J.pts || [{ x: pt.x, y: pt.y }], t: S.time, ok: !!J.pts, n: J.n, ms: Math.round((S.time - J.t0) * 1000) }; if (!J.pts && S.time - (H.noRouteT || -99) > 20) { H.noRouteT = S.time; nalu("I can't see a way through there. I'll feel along.", "hmm"); } }
    }
    const P = RT.pts;
    while (P.length > 1 && Math.hypot(P[0].x - B.x, P[0].y - B.y) < 90) P.shift();
    // pulled tight: past the next corner once the one after it is in clear sight (looked at a few times a second)
    if (P.length > 1 && S.time > seeT) { seeT = S.time + 0.3; for (let j = Math.min(P.length - 1, 3); j >= 1; j--) if (lineClear(W, B.x, B.y, P[j].x, P[j].y, D)) { P.splice(0, j); break; } }
    const w = P[0]; H.way = w;
    return Math.atan2(w.y - B.y, w.x - B.x);
  }
  // what's left of the way (px): along the route's points
  function routeLeft(B) {
    if (!RT || !H.pt) return H.dist;
    let d = 0, x = B.x, y = B.y; for (const p of RT.pts) { d += Math.hypot(p.x - x, p.y - y); x = p.x; y = p.y; }
    return d;
  }
  // where she got stuck: the tiles round it cost more for a while (the next plan goes another way)
  function penalize(x, y) {
    const W = window.SRWorld, T = W.T || 32, i0 = (x / T) | 0, j0 = (y / T) | 0;
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const k = (j0 + j) * W.TW + (i0 + i); if (k >= 0) PEN.set(k, (PEN.get(k) || 0) + 6); }
    if (PEN.size > 4000) PEN.clear();
  }

  // ---------------------------------------------------------------- the autopilot
  function say(key, text, sound, every) { const t = SR.time; if (t - (H.said[key] || -99) < (every || 15)) return; H.said[key] = t; nalu(text, sound); }
  function update(dt, S) {
    const B = S.boat, E = S.env, W = window.SRWorld; if (!B || !E || !W) return;
    if (!H.said) H.said = {};
    if (H.want === null) H.want = B.h;
    // a turn key held past a tap: keep her coming round
    if (H.held && !S.keys[H.held.code]) release();          // (let go while something else had the key: the rod in a fight)
    if (H.held && !H.held.turning && S.time - H.held.t > HOLDKEY) { H.held.turning = true; give("turn", H.held.s); }
    const upw = E.wind.dir + Math.PI, furled = B.furl > 0.6, D = window.SRBoat ? SRBoat.DRAFT : 0.3, sp = Math.hypot(B.vx, B.vy) / SC;
    let tgt = null, pt = H.pt, arrive = 0, luffUp = false, spill = false, anchor = null, holdScull = 0, hove = false;
    if (H.order === "follow") { const p = followPoint(); if (p) pt = H.pt = p; else if (pt && S.time - H.flashT > 4) { nalu("Lost them. Steady as she goes.", "hmm"); H.order = "steady"; H.want = B.h; pt = H.pt = null; H.lock = null; } }
    switch (H.order) {
      case "steady": case "course": tgt = H.want; break;
      case "turn": tgt = H.want = ang(B.h + H.turnDir * 0.9); break;
      case "heave": tgt = upw + (H.side || 1) * 0.55; break;            // just inside the no-go: she forereaches slowly, the sail shaking
      case "mark": case "point": case "home": arrive = 160; break;
      case "follow": arrive = 175; break;
      case "hold": arrive = 85; break;
    }
    H.dist = 0;
    if (pt) {
      const dx = pt.x - B.x, dy = pt.y - B.y, d = Math.hypot(dx, dy); H.dist = d;
      if (H.order === "hold") {
        // holding a spot: in less than ten fathoms he lets go the anchor (she lies back on it, head to wind); deeper, he
        // spills the sail (or it is down) and keeps her there head to wind with a stroke of the oar; blown off it, he
        // sails her back (the sail drawing again) and heads up when she's there
        const dep = W.waterDepth(pt.x, pt.y);
        if (dep < ANCHOR_FM) {
          if (!H.anchor) H.anchor = { x: pt.x, y: pt.y, t: S.time };
          anchor = H.anchor; luffUp = true; spill = !furled;
        } else {
          // (on the spot within about a boat length; blown more than two off it, he goes back. Sailing back up to it he
          // shoots her up into the wind short of it and lets her carry her way in and stop, rather than charging past)
          const br = Math.atan2(dy, dx), upSpot = Math.abs(ang(br - upw)) < 1.3;
          if (d > 230) H.drift = true;
          else if (H.drift && (d < 90 || (!furled && H.shoot && sp < 10))) { H.drift = false; H.shoot = false; }
          if (H.drift && !furled && upSpot && d < 210 && (H.shoot || sp > 24)) H.shoot = true;
          if (H.drift && !H.shoot && !B.auto && !furled && B.luff > 0.6 && Math.abs(ang(Math.atan2(dy, dx) - E.wind.dir)) > 1.2) say("holdsheet", S.TOUCH ? "We've drifted off the spot. Haul in the sheet and I'll take her back up, or drop the sail and I'll scull." : "We've drifted off the spot. Haul in (W) and I'll take her back up, or drop the sail (X) and I'll scull.", "call", 20);
          if (H.drift && !H.shoot) { tgt = route(S, pt); if (d < 420 && Math.abs(ang(br - E.wind.dir)) < 1.2) spill = !furled; }   // (downwind to it: slowly, the sail spilled)
          else { luffUp = true; spill = !furled; holdScull = furled ? 4 : 0; hove = !furled && !H.shoot; }
          if (!furled && !H.dropSaid && S.time - H.flashT > 8) { H.dropSaid = true; nalu(S.TOUCH ? "Drop the sail (SAIL) and she'll sit quieter." : "Drop the sail (X) and she'll sit quieter.", "hmm"); }
        }
      } else if (d < arrive || (H.arrived && d < arrive * 1.7)) {
        if (!H.arrived) {
          H.arrived = true;
          if (H.order === "home") nalu(furled ? "We're home." : "We're home. Drop the sail (X).", "laugh");
          else if (H.order === "follow") nalu("We're on them. Get a line in.", "hey");
          else { const dep = W.waterDepth(B.x, B.y); nalu(`We're at ${pt.name}. ${dep < ANCHOR_FM ? "Anchor's down." : "Holding her here."}`, "ok"); H.order = "hold"; H.pt = { x: B.x, y: B.y, name: "here" }; H.drift = false; H.shoot = false; H.anchor = null; H.dropSaid = false; }
        }
        luffUp = true;             // there: head her up so she sits
      } else { H.arrived = false; tgt = route(S, pt); }
    }
    // (head to wind she stops; hove to, the sail let fly and her head held about fifty degrees off the wind, she lies
    // quiet and drifts slowly to leeward, her keel holding her: how he keeps her on a spot too deep to anchor in)
    if (luffUp) tgt = upw + (Math.sign(ang(B.h - upw)) || 1) * (hove ? 0.85 : 0.2);
    // pinching (in irons when she should be sailing): he bears away a little more until she draws again
    H.pinch = clamp((H.pinch || 0) + (B.irons && !luffUp && H.order !== "heave" && !furled ? dt * 0.5 : -dt * 0.15), 0, 0.6);
    // what lies ahead on a heading: rocks, reef, the pier, the shore, water too shallow at this tide
    const reach = (30 + Math.min(110, sp * 1.6)) * SC, near = pt && H.dist < 150;
    const clear = (a, k) => { for (const r of [70, 70 + reach * 0.4 * (k || 1), 70 + reach * (k || 1)]) { const c = W.blocked(B.x + Math.cos(a) * r, B.y + Math.sin(a) * r, D + 0.05); if (c && !(near && c === 4)) return false; } return true; };
    // beating: a heading inside the no-go zone is sailed close-hauled, and toward a point she tacks when it falls past
    // the beam, or before the shoal water if this tack runs her into it and the other one is clear
    let beating = false;
    if (tgt !== null && !luffUp && !furled && H.order !== "heave") {
      const off = ang(tgt - upw);
      if (Math.abs(off) < NOGO) {
        beating = true;
        if (pt) {
          if (!H.tackSide) H.tackSide = Math.sign(ang(B.h - upw)) || Math.sign(off) || 1;
          const here = upw + H.tackSide * (NOGO + H.pinch), there = upw - H.tackSide * (NOGO + H.pinch);
          const locked = S.time < (H.tackLockT || 0);
          const overstood = Math.sign(off) === -H.tackSide && Math.abs(off) > 0.3 && S.time - H.tackT > 14;
          const shoal = !clear(here, 1.6) && clear(there, 1) && S.time - H.tackT > 5;
          if (!locked && (overstood || shoal)) {
            H.tackSide = -H.tackSide; H.tackT = S.time;
            if (S.time - (H.leeT || -99) > 8) { H.leeT = S.time; nalu("Ready about... lee-ho!", "call"); }
          }
          tgt = upw + H.tackSide * (NOGO + H.pinch);
        } else {
          tgt = upw + (Math.sign(off) || 1) * (NOGO + H.pinch);
          if (S.time - H.noGoT > 12 && S.time - H.flashT < 1) { H.noGoT = S.time; setTimeout(() => { if (SR.active) nalu("That's into the wind. Close-hauled is as high as she'll go.", "hmm"); }, 1400); }
        }
      } else if (!pt) H.tackSide = 0;
    }
    // in irons (stopped head to wind when she should be sailing): he bears her off on the side she's lying to, and
    // if she won't come round he paddles her bow off; then she's on that tack
    let escape = false;
    H.ironsT = B.irons && sp < 14 && !luffUp && !furled && H.order !== "heave" && tgt !== null ? (H.ironsT || 0) + dt : 0;     // (not mid-tack: she still has way on)
    if (H.ironsT > 1.2) {
      const side = Math.sign(ang(B.h - upw)) || H.tackSide || 1;
      tgt = upw + side * (NOGO + 0.45); escape = true;
      if (pt) { H.tackSide = side; H.tackT = S.time; }
      if (H.ironsT > 2.5 && !H.ironsSaid) { H.ironsSaid = true; nalu("She's in irons. I'll paddle her bow off.", "grunt"); }
    } else if (!B.irons) H.ironsSaid = false;
    // look ahead: something in the way, bear off to the clearest side
    if (tgt !== null && !luffUp) {
      if (!clear(tgt)) {
        let best = null;
        const offs = pt && RT && RT.ok ? [0.3, -0.3, 0.6, -0.6, 0.9, -0.9] : [0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.9, -1.9, 2.5, -2.5, Math.PI];
        for (const o of offs) {
          const a = tgt + o; if (!furled && Math.abs(ang(a - upw)) < NOGO * 0.9) continue;
          if (clear(a)) { best = a; break; }
        }
        if (best !== null) { tgt = best; if (S.time - H.avoidT > 10) { H.avoidT = S.time; nalu(W.isLand(B.x + Math.cos(H.tgt || B.h) * 200, B.y + Math.sin(H.tgt || B.h) * 200) ? "Land ahead. Bearing off." : "Shoal water ahead. Bearing off.", "call"); } }
      }
    }
    // a narrow channel to windward: no room to tack (the water runs out a boat length or two off either tack). He
    // lets the sail shake and works her up it with the pole (the oar in deeper water) instead
    if (beating && pt && !escape && (H.confT = (!clear(upw + NOGO, 0.7) && !clear(upw - NOGO, 0.7)) ? (H.confT || 0) + dt : 0) > 1.5 && !(H.poleT > 0)) {
      H.poleT = 6; H.confT = 0;
      say("pole", W.waterDepth(B.x, B.y) < 2.6 ? "No room to tack in here. I'll pole her up." : "No room to tack in here. I'll scull her up.", "grunt", 25);
    }
    // getting way on her: slow in open water (after a failed tack, out of irons) he sails her off on a close reach for
    // a few seconds before he tries to point again; no tacking meanwhile
    if (H.buildT > 0 && tgt !== null && !luffUp && !furled) {
      H.buildT -= dt;
      const side = H.buildSide || Math.sign(ang(B.h - upw)) || 1, reachA = upw + side * (NOGO + 0.6);
      if (clear(reachA)) { tgt = reachA; H.tackSide = side; H.tackLockT = Math.max(H.tackLockT || 0, S.time + 1); }
      else H.buildT = 0;
    }
    // the helm: toward the heading; without way on her she can't tack through the eye of the wind, so she bears away round
    let steer = 0;
    if (tgt !== null) {
      let d = ang(tgt - B.h); const u = ang(upw - B.h);
      // (a tack: she has to carry her way through it; in light air he works the oar to help her round, and only with
      // no way on her at all does he gybe her the long way round)
      H.tacking = !furled && !escape && !luffUp && Math.sign(u) === Math.sign(d) && Math.abs(u) < Math.abs(d);
      if (H.tacking && sp < 16 && !H.turnWay && clear(B.h + Math.PI * 0.5 * -Math.sign(d), 0.5)) { d -= Math.sign(d) * TAU; H.tacking = false; }   // (under about 1.3 kt she won't carry through: round the other way, if there's room)
      // a big turn keeps the way round it started (her speed wavering about the tack-or-gybe line mustn't flip it)
      if (Math.abs(d) > 1.2) { if (H.turnWay && Math.sign(d) !== H.turnWay) d -= Math.sign(d) * TAU; else if (!H.turnWay) H.turnWay = Math.sign(d); }
      else if (Math.abs(d) < 0.4) H.turnWay = 0;
      steer = clamp(d * (H.hard || beating ? 2.6 : 1.8), -1, 1);
      if (B.vx * Math.cos(B.h) + B.vy * Math.sin(B.h) < -2) steer = -steer;        // making sternway: the tiller works backwards
      if (H.order === "course" && Math.abs(d) < 0.05) H.hard = false;
    }
    H.tgt = tgt; H.steer = steer; H.luffing = luffUp; H.beating = beating; H.spill = spill; H.anchored = !!anchor;
    // the sail down: he sculls her (slowly) toward where she's going. Helping her round a tack only if the water she's
    // turning into is clear (else the oar would drive her onto the flat)
    const tackOK = H.tacking && clear(B.h, 0.2) && (tgt === null || clear(tgt, 0.5));
    H.scull = furled && pt && !luffUp && (H.dist > arrive || (H.order === "hold" && H.drift)) ? (H.order === "hold" ? 12 : 9) : escape && H.ironsT > 2.5 && sp < 15 ? 12 : tackOK && sp < 40 ? 14 : holdScull;
    // progress: with somewhere to go, every 3 s, has she got any nearer (or moved at all)? If not she's pinned (on a
    // flat, against the reef): he pushes her off astern with the oar, marks the place, and plans another way
    const going = pt && !luffUp && !anchor && H.order !== "hold" && tgt !== null;
    if (going) {
      const left = routeLeft(B);
      if (!H.prog) H.prog = { t: S.time, x: B.x, y: B.y, left };
      else if (S.time - H.prog.t > 3) {
        const movedP = Math.hypot(B.x - H.prog.x, B.y - H.prog.y), gained = H.prog.left - left;
        if (movedP < 15 * SC || (gained < 10 * SC && !beating && movedP < 40 * SC)) {
          H.stuckN = (H.stuckN || 0) + 1;
          // (pinned against something: the hull touching, or the water just ahead too shallow, rock or reef)
          const against = B.aground || !clear(B.h, 0.25) || [0.5, -0.5, Math.PI / 2, -Math.PI / 2].some((o) => W.blocked(B.x + Math.cos(B.h + o) * 70, B.y + Math.sin(B.h + o) * 70, D));
          if (against && H.stuckN >= 2 && W.waterDepth(B.x, B.y) < 2.6) {
            // in the shallows, where she can't be sailed out: he takes the pole and walks her through to deeper water
            H.poleT = 8; H.pushT = 0;
            say("pole", "Too shallow to sail her here. I'll pole her through.", "grunt", 20);
          } else if (against) {
            if (!(H.pushT > 0)) { H.pushT = 1.8; say("push", "She's touching. Pushing her off.", "grunt", 10); }
            penalize(B.x + Math.cos(B.h) * 80, B.y + Math.sin(B.h) * 80);
            RT = null; JOB = null;
            H.tackLockT = S.time + 8; H.tackSide = -(H.tackSide || 1); H.tackT = S.time;
          } else if (!(H.buildT > 0)) {
            // only slow, in open water: bear away and get some way on her
            H.buildT = 5; H.buildSide = Math.sign(ang(B.h - upw)) || H.tackSide || 1;
            if (H.stuckN > 1) say("build", "No way on her. Bearing away to get her moving.", "hmm", 25);
          }
        } else H.stuckN = 0;
        H.prog = { t: S.time, x: B.x, y: B.y, left };
      }
      // beating and making nothing to windward for long: say so and go round another way
      if (beating) {
        const vmg = H.dist > 1 ? (B.vx * (pt.x - B.x) + B.vy * (pt.y - B.y)) / H.dist / SC : 0;
        H.vmgBadT = vmg <= 0.5 ? (H.vmgBadT || 0) + dt : Math.max(0, (H.vmgBadT || 0) - dt * 2);
        if (H.vmgBadT > 15) { H.vmgBadT = 0; say("weather", "Can't weather the flat. Going round.", "hmm", 20); penalize(B.x + Math.cos(tgt) * 160, B.y + Math.sin(tgt) * 160); RT = null; JOB = null; H.tackLockT = S.time + 8; }
      } else H.vmgBadT = 0;
    } else H.prog = null;
    // hard up against the reef, a rock or the pier and going nowhere: he pushes her off astern with the oar, then sails on
    H.stuckT = tgt !== null && !luffUp && sp < 6 && (B.aground || !clear(B.h, 0.2)) ? (H.stuckT || 0) + dt : 0;
    if (H.stuckT > 2.2 && !(H.pushT > 0)) { H.pushT = 1.8; H.stuckT = 0; say("push", "She's touching. Pushing her off.", "grunt", 6); H.tackLockT = S.time + 8; }
    if (H.pushT > 0) { H.pushT -= dt; H.scull = -16; steer = -steer; }
    // poling: toward the next point of the way (or the mark) through water deep enough for her
    let pole = null;
    if (H.poleT > 0 && pt) {
      H.poleT -= dt;
      let w = H.way || pt;
      if (W.waterDepth(B.x, B.y) < 0.75 || !(RT && RT.ok)) {      // (on the flat, or no way known: first off it, toward the deepest water near)
        let bd = -1; for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, x = B.x + Math.cos(a) * 110, y = B.y + Math.sin(a) * 110, dd = W.blocked(x, y, D) && W.isLand(x, y) ? -9 : W.waterDepth(x, y); if (dd > bd) { bd = dd; w = { x, y }; } }
      }
      pole = { x: w.x, y: w.y };
      if (W.waterDepth(B.x, B.y) > 3 || Math.hypot(w.x - B.x, w.y - B.y) < 40) H.poleT = Math.min(H.poleT, 0.5);
      H.scull = 0; H.stuckT = 0; steer = 0;
    }
    // the sheet's yours: when it's plainly wrong for a while he tells you
    if (!B.auto && !furled && !spill && !luffUp && tgt !== null && H.order !== "heave") {
      H.luffT = B.luff > 0.6 && !B.irons ? (H.luffT || 0) + dt : 0;
      H.stallT = B.stall ? (H.stallT || 0) + dt : 0;
      if (H.luffT > 3) say("sheet", S.TOUCH ? "She's luffing. Haul in the sheet (slide it up)." : "She's luffing. Haul in the sheet (W).", "call", 18);
      else if (H.stallT > 4) say("sheet", S.TOUCH ? "Sail's stalled. Ease the sheet (slide it down)." : "Sail's stalled. Ease the sheet (S).", "call", 18);
    } else { H.luffT = 0; H.stallT = 0; }
    B.helm = { steer: clamp(steer, -1, 1), scull: H.scull, spill, anchor, pole };
  }

  // ---------------------------------------------------------------- what Nalu is doing, in a few words
  function status() {
    const B = SR.boat; if (!B) return "";
    // how long till she's there: what's left of the way over her speed made good toward it (beating, only part of her
    // speed through the water), and none while she's barely making ground
    const P = H.pt, dl = P ? Math.hypot(P.x - B.x, P.y - B.y) || 1 : 1, vmg = P ? (B.vx * (P.x - B.x) + B.vy * (P.y - B.y)) / dl : 0;
    const eta = () => { if (vmg < 6 * SC) return ""; const left = routeLeft(B), sec = left / Math.max(vmg, (H.beating ? 0.45 : 0.8) * Math.hypot(B.vx, B.vy)); return ", " + (sec < 50 ? "under a minute" : `${Math.round(sec / 60) || 1} min`); };
    const drift = B.luff > 0.8 && B.furl < 0.5 && !H.spill && H.order !== "heave" ? " (drifting, sail spilled)" : "";
    switch (H.order) {
      case "steady": case "course": return (H.beating ? `Close-hauled, ${compass(B.h)}` : `Steady, ${compass(H.want === null ? B.h : H.want)}`) + drift;
      case "turn": return `Coming round to ${H.turnDir < 0 ? "port" : "starboard"}`;
      case "heave": return "Hove to";
      case "hold": return H.anchored ? "At anchor" : H.shoot ? "Shooting up to the spot" : H.drift ? "Bringing her back" : B.furl > 0.5 ? "Holding here on the oar" : "Hove to, holding here";
      case "mark": case "point": case "home": return `${H.arrived ? "At" : H.beating ? "Beating up to" : "For"} ${H.order === "home" ? "home" : H.pt ? H.pt.name : "the mark"}${H.arrived ? "" : (JOB ? ", working out the way" : eta())}`;
      case "follow": return H.arrived ? `On ${H.pt ? H.pt.what : "them"}` : `Following ${H.pt ? H.pt.what : ""}${eta()}`;
    }
    return "";
  }
  // the HUD's word for how she lies, when it's his doing (not "In irons" when he has her hove to or at anchor)
  const posWord = () => { const B = SR.boat; return H.anchored ? "At anchor" : H.order === "heave" ? "Hove to" : H.order === "hold" && H.luffing ? (B && B.furl > 0.5 ? "On the oar" : "Hove to") : H.poleT > 0 ? "Poling" : null; };

  // ---------------------------------------------------------------- drawing (screen layer)
  const BG = "rgba(8,18,48,0.84)";
  function box(s, u, x, y, w, h, c) { s.fillStyle = c; s.fillRect(Math.round(x * u), Math.round(y * u), Math.round(w * u), Math.round(h * u)); }
  function hud(s, u, S) {
    const B = S.boat; if (!B) return;
    const busy = window.SRAngle && SRAngle.mode() === "fight", t = S.time;
    const bx = B.x - S.cam.x, by = B.y - S.cam.y;
    // the ordered course: a few gold chevrons ahead of her for a moment after an order (and while she comes round)
    if (H.tgt !== null && !busy && (t - H.flashT < 2.6 || H.order === "turn")) {
      const al = H.order === "turn" ? 0.9 : Math.min(1, (2.6 - (t - H.flashT)) / 0.8), a = H.tgt, col = "#fcdd76";
      s.globalAlpha = al;
      for (let k = 0; k < 3; k++) {
        const r = 110 + k * 18 + ((t * 36) % 18), cx = bx + Math.cos(a) * r, cy = by + Math.sin(a) * r;
        for (let w = -2; w <= 2; w++) box(s, u, cx - Math.cos(a) * Math.abs(w) - Math.sin(a) * w, cy - Math.sin(a) * Math.abs(w) + Math.cos(a) * w, 1, 1, col);
      }
      s.globalAlpha = 1;
    }
    // the way he means to take her, dotted, for a few seconds after the order
    if (RT && H.pt && !busy && t - H.flashT < 4 && RT.pts.length) {
      s.globalAlpha = Math.min(1, (4 - (t - H.flashT)) / 1.2) * 0.85;
      let px = bx, py = by, step = 0;
      for (const q of RT.pts) { const qx = q.x - S.cam.x, qy = q.y - S.cam.y, l = Math.hypot(qx - px, qy - py); for (let d = 0; d < l; d += 2) { if ((step++ & 3) === 0) box(s, u, px + (qx - px) * d / l, py + (qy - py) * d / l, 1, 1, "#fcdd76"); } px = qx; py = qy; }
      s.globalAlpha = 1;
    }
    // the mark she's making for: a small buoy-gold cross where it is, or an arrow at the screen's edge toward it
    if (H.pt && !H.arrived && !busy && H.order !== "hold") {
      // (kept above the sail's panel at the bottom: on a phone that panel sits higher, over the thumb margin)
      const x = H.pt.x - S.cam.x, y = H.pt.y - S.cam.y, m = 10, top = (S.topY || 0) + 30, bot = S.VH - (S.TOUCH ? 30 : 8) - (S.textPx(6) + 3) * 3 - 22;
      if (x > m && y > top && x < S.VW - m && y < bot) {
        const pl = 1 + (Math.sin(t * 5) > 0 ? 1 : 0);
        box(s, u, x - 3 - pl, y - 0.5, 7 + pl * 2, 1, "#fcdd76"); box(s, u, x - 0.5, y - 3 - pl, 1, 7 + pl * 2, "#fcdd76");
        S.text(s, H.pt.name, x, y + 5, 5, "#fcdd76", "center");
      } else {
        const cx = S.VW / 2, cy = S.VH / 2, a = Math.atan2(y - cy, x - cx), ex = clamp(x, m, S.VW - m), ey = clamp(y, top, bot);
        for (let k = 0; k < 5; k++) for (let w = -k; w <= k; w++) box(s, u, ex - Math.cos(a) * k - Math.sin(a) * w * 0.8, ey - Math.sin(a) * k + Math.cos(a) * w * 0.8, 1, 1, "#fcdd76");
        // and how far: the world is big (20 px to the metre; a sea mile is 1852 m)
        const nm = Math.hypot(H.pt.x - B.x, H.pt.y - B.y) / 20 / 1852, lab = nm < 0.25 ? `${Math.round(nm * 1852 / 10) * 10} m` : `${nm < 3 ? nm.toFixed(1) : Math.round(nm)} mi`;
        S.text(s, lab, clamp(ex - Math.cos(a) * 14, 20, S.VW - 20), clamp(ey - Math.sin(a) * 14 - 3, top, bot - 6), 5, "#fcdd76", "center");
      }
    }
    // the words: yours, then Nalu's answer, over the boat (under it if she's near the top of the screen)
    const T = H.talk;
    if (T) {
      const a = t - T.t0; if (a > T.d) H.talk = null;
      else {
        const lines = []; if (T.you) lines.push(["You", T.you, "#e2faf6"]); if (T.nalu && a > 0.45) lines.push(["Nalu", T.nalu, "#fcdd76"]);
        const px = 6, lh = S.textPx(px) + 3; s.font = S.font(px);
        let w = 0; for (const [who, txt] of lines) w = Math.max(w, s.measureText(who + "  " + txt).width / u);
        // (with a line out the rod's words and gauge have the middle of the screen: the answer goes beside the boat)
        const rod = window.SRAngle && SRAngle.touch && SRAngle.touch.busy && SRAngle.touch.busy();
        let x, y;
        if (rod) { x = bx + 30 + w + 8 < S.VW ? bx + 30 : bx - 30 - w; y = clamp(by - 10 - lines.length * lh / 2, (S.topY || 0) + 30, S.VH - lines.length * lh - 6); }
        else { y = by - 64 - lines.length * lh; if (y < (S.topY || 0) + 30) y = by + 30; x = bx - w / 2; }
        x = clamp(x, 4, S.VW - w - 4);
        const al = Math.min(1, a * 5, (T.d - a) / 0.6);
        s.globalAlpha = Math.max(0, al);
        box(s, u, x - 4, y - 2, w + 8, lh * lines.length + 3, BG);
        lines.forEach(([who, txt, col], i) => { const ww = S.text(s, who, x, y + i * lh, px, i === 0 && T.you ? "#a4f2e2" : "#feeca0"); S.text(s, txt, x + ww + 5, y + i * lh, px, col); });
        s.globalAlpha = 1;
      }
    }
    if (H.pick) S.hint(s, S.TOUCH ? "Tap the water where you want to go" : "Click the water where you want to go (Esc: never mind)", S.VH / 2 + 50, 7, "#fcdd76");
    if (H.panel && !S.TOUCH) panel(s, u, S);
  }
  // the orders panel (desktop: G or Tab; the phone has its own, js/sr_touch.js)
  function panel(s, u, S) {
    const px = 6, lh = S.textPx(px) + 5, x0 = 8, L = marks();
    const items = ORDERS.map((o) => ({ id: o.id, txt: `${o.key}  ${o.label}${o.id === "mark" && L.length ? ":" : ""}` }));
    const mi = items.findIndex((r) => r.id === "mark");
    const sub = L.map((m, i) => ({ id: "mark", i, txt: `      ${m.name}` }));
    const all = items.slice(0, mi + 1).concat(sub, items.slice(mi + 1), [{ id: "close", txt: "G  Close" }]);
    s.font = S.font(px);
    const w = Math.max(120, ...all.map((r) => s.measureText(r.txt).width / u)) + 12;
    const h = lh * (all.length + 1) + 8, y0 = Math.max((S.topY || 0) + 44, S.VH / 2 - h / 2 - 10);
    box(s, u, x0, y0, w, h, BG); box(s, u, x0, y0, w, 1, PAL.css(PAL.R.koa[5]));
    S.text(s, "ORDERS FOR NALU", x0 + 6, y0 + 4, px, "#fcdd76");
    rows = [];
    all.forEach((r, k) => {
      const y = y0 + 4 + lh * (k + 1), on = (r.id === H.order || (r.id === "mark" && r.i === H.markI && H.order === "mark")) && r.id !== "close";
      const hov = S.angle && S.angle.mouse && S.angle.mouse.x >= x0 && S.angle.mouse.x <= x0 + w && S.angle.mouse.y >= y - 2 && S.angle.mouse.y < y - 2 + lh;
      if (hov) box(s, u, x0 + 2, y - 2, w - 4, lh, "rgba(240,200,120,0.22)");
      S.text(s, r.txt, x0 + 6, y, px, on ? "#fcdd76" : r.i !== undefined ? "#a4f2e2" : "#e2faf6");
      rows.push({ x: x0, y: y - 2, w, h: lh, id: r.id, i: r.i });
    });
  }

  // ---------------------------------------------------------------- module
  function init(S) {
    Object.assign(H, { order: "steady", want: S.boat ? S.boat.h : null, pt: null, markI: -1, hard: false, turnDir: 0, tackSide: 0, tackT: -99, avoidT: -99, talk: null, panel: false, pick: false, held: null, arrived: false, flashT: -99, tgt: null, drift: false });
    if (S.boat) S.boat.helm = { steer: 0, scull: 0 };
    RT = null; JOB = null; PEN.clear(); H.lock = null; H.anchor = null; H.prog = null; H.said = {};
  }
  function exit(S) { H.panel = false; H.pick = false; H.held = null; if (S.boat) S.boat.helm = null; }

  window.SRHelm = {
    state: H, ORDERS, give, marks, status, posWord, followPoint, route: () => (RT ? RT.pts.slice() : null), planning: () => !!JOB, routeInfo: () => (RT ? { n: RT.n, ms: RT.ms, ok: RT.ok, pts: RT.pts.length } : null),
    panel: (v) => { H.panel = v === undefined ? !H.panel : !!v; return H.panel; },
    pick: (v) => { H.pick = v === undefined ? !H.pick : !!v; H.panel = false; return H.pick; },
    // a held touch wheel: start / stop "keep coming round" (stop steadies her)
    turnStart: (s) => give("turn", s), turnStop: () => give("steady", "meet"),
  };
  // the autopilot runs before the boat (40) so she answers the helm this frame; the panel's clicks come before the rod's
  SR.register("helm", { order: 38, init, update, key, release, exit });
  SR.register("helmUI", { order: 97, hud, pointer });
})();
