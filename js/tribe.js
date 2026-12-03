// The tribe's champion and its priest, as carved tiki: the same kind of walking image as the tiki spearman
// and darter (the user's own sprites), painted the same way (tools/tikigen.py -> js/tikiart.js): hand-
// painted koa, the mask most of the body, a feather crest, a skirt of ti leaves, stubby legs. They move as
// the spearman does: a waddling bob, the feet stepping in turn, squash and stretch into every blow, the
// crest springing; and the weapon is its own sprite, turned to any angle (RotSprite) and swung in the hand.
//   MAKINI, the champion: a giant tiki, its face the war god's grimace, a crest of black feathers tipped red
//     with a white one in the middle; a lāʻau (a koa club edged with shark teeth). His fighting (AI.brute in
//     enemies3.js): the guard, the hook, the overhead slam, the heaved slab, the charge.
//   The KAHUNA: a long-faced priest-image with white clay on its brow and cheeks, eyes half shut in the
//     chant, a fan of yellow feathers behind its head like the sun's rays, a white kapa cloak hemmed with red
//     triangles, a lei niho palaoa on its chest; it carries the kāhili.
(function () {
  const E = window.Enemies, F = window.Folk, TAU = Math.PI * 2;
  E.STATS.brute.barY = 72;
  // ---- the sprites, decoded once
  let ART = null;
  function decode(d) {
    const A = window.TIKI_ART.ALPHA, [cv, cx] = K.canvas(d.w, d.h), im = cx.createImageData(d.w, d.h), o = new Uint32Array(im.data.buffer);
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { const ch = d.rows[y][x]; if (ch === ".") continue; const c = d.pal[A.indexOf(ch)]; o[y * d.w + x] = (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]; }
    cx.putImageData(im, 0, 0); return cv;
  }
  function art() {
    if (ART) return ART;
    const T = window.TIKI_ART, mk = (body, wep) => {
      const b = decode(T[body]), w = decode(T[wep]);
      return { body: b, w: b.width, h: b.height, legs: T[body].legs, top: T[body].top, grip: { x: T[body].grip[0], y: T[body].grip[1] }, faceSprite: T[body].faceSprite, weapon: E.lib.rotFrames(w, 0, 0, w.width, w.height, T[wep].grip[0], T[wep].grip[1], 64), wlen: T[wep].grip[1], base: -Math.PI / 2 };
    };
    return (ART = { brute: mk("brute", "club"), kahuna: mk("kahuna", "kahili") });
  }
  // ---- drawing an idol: body (feet, trunk, crest) squashed and stretched about its feet, then the weapon at
  // angle a (world) in its hand. o: { sx, sy, rot, lift (the hand raised), out (weapon pushed along its axis),
  // spring (crest lean), alpha }
  function drawIdol(e, ctx, x, y, t, fl, D, a, o) {
    const f = e.face || 1, mir = f === D.faceSprite ? 1 : -1, sx = o.sx || 1, sy = o.sy || 1;
    const body = fl ? E.lib.tinted(D.body) : D.body, W2 = D.w, H2 = D.h, cx = W2 / 2;
    const bob = o.bob || 0, X = Math.round(x), Y = Math.round(y - bob);
    ctx.save(); ctx.translate(X, Y); if (o.rot) ctx.rotate(o.rot); ctx.scale(mir * sx, sy);
    const L = D.legs, top = D.top, step = o.step || 0;
    ctx.drawImage(body, 0, H2 - L, Math.floor(cx), L, -cx, -L - (step > 0.3 ? 1 : 0), Math.floor(cx), L);
    ctx.drawImage(body, Math.floor(cx), H2 - L, W2 - Math.floor(cx), L, -cx + Math.floor(cx), -L - (step < -0.3 ? 1 : 0), W2 - Math.floor(cx), L);
    ctx.drawImage(body, 0, top, W2, H2 - L - top, -cx, -H2 + top, W2, H2 - L - top);
    ctx.drawImage(body, 0, 0, W2, top, -cx + Math.max(-2, Math.min(2, Math.round((o.spring || 0) * mir))), -H2, W2, top);
    ctx.restore();
    const gx = X + mir * (D.grip.x - cx) * sx, gy = Y - (H2 - D.grip.y) * sy - (o.lift || 0);
    const W3 = D.weapon, th = a - D.base, k = ((Math.round((th / TAU) * W3.n) % W3.n) + W3.n) % W3.n, img = fl ? E.lib.tinted(W3.frames[k]) : W3.frames[k];
    const out = o.out || 0;
    ctx.drawImage(img, Math.round(gx + Math.cos(a) * out - W3.R), Math.round(gy + Math.sin(a) * out - W3.R));
    return { gx, gy, tip: [gx + Math.cos(a) * (D.wlen + out), gy + Math.sin(a) * (D.wlen + out)] };
  }
  // facing-right angle th to the world, for a figure facing f
  const toWorld = (th, f) => (f > 0 ? th : Math.PI - th);
  const ease = (u) => 1 - (1 - u) * (1 - u);
  // the walk: a phase that runs while it moves, a crest that lags behind its motion
  function motion(e, t) {
    const dt = F.dtOf(e, t, "_it"), mv = e.moving ? 1 : 0;
    e._wp = (e._wp || 0) + dt * mv * 9; e._mv = (e._mv || 0) + (mv - (e._mv || 0)) * Math.min(1, dt * 10);
    const vx = (e.x - (e._px === undefined ? e.x : e._px)) / Math.max(1e-3, dt); e._px = e.x;
    e._sp = (e._sp || 0) + ((-vx * 0.02) - (e._sp || 0)) * Math.min(1, dt * 8);
    return { ph: e._wp, mv: e._mv, spring: e._sp, dt };
  }
  E.DRAW.brute = function (e, ctx, ox, oy, t, g, introY, fl) {
    const D = art().brute, x = e.x - ox, y = e.y - oy + introY, f = e.face || 1, st = e.state, u = e.st || 0, M = motion(e, t);
    const big = e.state === "charge";
    let th = -2.05 + Math.sin(M.ph) * 0.12 * M.mv + Math.sin(t * 1.7 + (e.ph || 0)) * 0.03, sx = 1, sy = 1, lift = 0, out = 0, rot = 0;
    let bob = M.mv ? Math.abs(Math.sin(M.ph)) * 2 * M.mv : Math.sin(t * 2.2 + (e.ph || 0)) * 0.6;
    if (st === "guard") { th = -1.15; sx = 1.04; sy = 0.96; lift = 4; }
    else if (st === "windHook") { const w = Math.min(1, u / 0.5); th = -2.05 - 0.95 * w; sx = 1 + 0.1 * w; sy = 1 - 0.1 * w; lift = 3 * w; }
    else if (st === "hook") { const w = ease(Math.min(1, u / 0.12)); th = -3.0 + 3.75 * w; sx = 0.9 + 0.1 * (1 - w) ; sy = 1.1 - 0.1 * (1 - w); out = 3 * w; }
    else if (st === "windSlam") { const w = Math.min(1, u / 0.6); th = -2.05 - 0.75 * w; sy = 1 + 0.12 * w; sx = 1 - 0.06 * w; lift = 12 * w; bob = 0; }
    else if (st === "slam") { const w = Math.max(0, 1 - u / 0.35); th = 1.05; sx = 1 + 0.18 * w; sy = 1 - 0.2 * w; lift = -2; bob = 0; }
    else if (st === "windToss") { const w = Math.min(1, u / 0.4); th = -2.5; sy = 1 + 0.08 * w; lift = 2; }
    else if (st === "toss") { th = -0.9 + Math.min(1, u / 0.15) * 0.4; sx = 0.94; sy = 1.06; }
    else if (st === "windCharge") { const w = Math.min(1, u / 0.5); th = -0.2 + 0.25 * w; sx = 1 + 0.12 * w; sy = 1 - 0.12 * w; rot = 0.1 * w * f; bob = Math.abs(Math.sin(t * 16)) * 1.5; }
    else if (big) { th = 0.05; sx = 1.12; sy = 0.9; rot = 0.14 * f; bob = Math.abs(Math.sin(M.ph * 1.6)) * 3; }
    else if (st === "skid") { th = 0.6; sx = 1.08; sy = 0.92; rot = -0.12 * f; }
    else if (st === "stagger") { const w = Math.sin(t * 7); th = 1.55 + w * 0.2; rot = w * 0.08; sy = 0.95; }
    F.shadow(ctx, x, y, 17 * sx, 4.5);
    // the slab torn out of the ground, lifted over the head
    const slab = st === "windToss" ? Math.min(1, u / 0.4) : 0;
    const R = drawIdol(e, ctx, x, y, t, fl, D, toWorld(th, f), { sx, sy, rot, lift, out, bob, step: M.mv ? Math.sin(M.ph) : 0, spring: M.spring + (st === "hook" ? -f * 2 : 0) });
    // the burning eyes (they glow; brighter as he winds up a blow)
    if (g) { const mir = f === D.faceSprite ? 1 : -1, X0 = Math.round(x), Y0 = Math.round(y - bob), hot = st.startsWith("wind") || st === "charge"; for (const ex of [13.5, 26.5]) { const px = X0 + mir * (ex - D.w / 2) * sx, py = Y0 - (D.h - 24.8) * sy; E.lib.glow(g, px, py, hot ? 12 : 8, "255,90,40", hot ? 0.7 : 0.45); } }
    if (slab > 0) {
      const SX = Math.round(x - 13), SY = Math.round(y - D.h * sy - 6 - slab * 10), SO = PAL.R.soil, RU = PAL.R.ruin, c = PAL.css;
      ctx.fillStyle = c(PAL.INK); ctx.fillRect(SX - 1, SY - 1, 28, 12);
      ctx.fillStyle = c(RU[2]); ctx.fillRect(SX, SY, 26, 10); ctx.fillStyle = c(RU[4]); ctx.fillRect(SX, SY, 26, 3); ctx.fillStyle = c(RU[1]); ctx.fillRect(SX, SY + 7, 26, 3);
      ctx.fillStyle = c(SO[3]); for (let k = 0; k < 7; k++) ctx.fillRect(SX + 2 + k * 3 + ((k * 7) % 3), SY + 9 + (k % 2), 2, 2 + (k % 3));
      for (let k = 0; k < 4; k++) { const pk = (t * 3 + k * 0.25) % 1; ctx.fillStyle = c(SO[2]); ctx.fillRect(SX + 3 + k * 6, SY + 10 + Math.round(pk * 14), 1, 2); }
    }
    // the swing: the club's arc torn through the air, a crescent of light and splinters
    if (st === "hook" && u < 0.2) {
      const k1 = Math.min(1, u / 0.12);
      for (let k = 0; k <= 26; k++) {
        const ff = k / 26; if (ff > k1) break;
        const aa = toWorld(-3.0 + 3.75 * ff, f), r = D.wlen + 6, fade = 1 - (k1 - ff) * 2.5 - u * 3;
        if (fade <= 0) continue;
        const px = Math.round(R.gx + Math.cos(aa) * r), py = Math.round(R.gy + Math.sin(aa) * r);
        ctx.globalAlpha = Math.min(1, fade); ctx.fillStyle = k1 - ff < 0.12 ? "#fffbe8" : PAL.css(PAL.R.sun[4]); ctx.fillRect(px - 1, py - 1, 3, 3);
        ctx.fillStyle = PAL.css(PAL.R.koa[4]); ctx.fillRect(px - Math.round(Math.cos(aa) * 4), py - Math.round(Math.sin(aa) * 4), 2, 2);
      }
      ctx.globalAlpha = 1;
      if (g) E.lib.glow(g, R.gx, R.gy, 40, "255,236,190", 0.25 * (1 - u * 5));
    }
    if (st === "slam" && u < 0.1 && g) E.lib.glow(g, x, y, 50, "255,220,170", 0.4);
    if (st === "windCharge" || st === "windSlam" || st === "windToss" || st === "windHook") E.lib.telegraph(ctx, x, y - D.h - 12, t);
  };
  E.lib.tikiArt = art; E.lib.drawIdol = drawIdol;

  // ================================================================== the KAHUNA, redrawn and rearmed
  // The tribe's priest: an old man in white kapa (the priests' colour), a kīhei knotted over one shoulder and
  // a hem stamped with red triangles, a lei niho palaoa (the hooked whale-tooth pendant on braided cords) on
  // his chest, white clay on his face and a white topknot. He carries a kāhili, the feathered standard of
  // rank: a banded staff crowned with a drum of yellow and red feathers. His magic is the sun's:
  //   - the ward: a ring of light round a fighter of his tribe that turns three blows;
  //   - SUNFALL: he raises the kāhili and calls down pillars of light where you stand, one after another;
  //   - FEATHER STORM: the kāhili spins over his head and lets go two spiral arms of burning feathers;
    //   - get close and he is gone in a whirl of feathers, throwing a fan of them as he comes back.
  const ST = E.STATS, AI = E.AI, L0 = E.lib, { rnd, dist, angDiff, tryMove, telegraph } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  ST.kahuna = { hp: 96, r: 8, mat: "flesh", kb: 90, barY: 60, colors: [PAL.css(PAL.R.kapa[3]), PAL.css(PAL.R.sun[4]), PAL.css(PAL.R.hibiscus[2])] };
  E.SETUP.kahuna = (e) => { e.cd = rnd(1.2, 2); e.wardCd = rnd(1, 3); e.blinkCd = 0; e.spin = 0; };
  const tribeOf = (e, live) => live.filter((q) => q !== e && !q.dead && q.tribe && q.tribe === e.tribe && q.type !== "kahuna");
  const feathers = (e, n, col) => { for (let k = 0; k < n; k++) Combat.addPart({ x: e.x + rnd(-9, 9), y: e.y - rnd(4, 40), vx: rnd(-50, 50), vy: rnd(-60, -10), g: 40, life: rnd(0.5, 0.9), col: col || (k % 3 ? "#fcd460" : "#f74545"), size: k % 4 ? 1 : 2, kind: "debris" }); };
  const okSpot = (x, y) => !Level.solidAt(x, y) && Level.walkable(x, y) && !Level.solidAt(x - 7, y) && !Level.solidAt(x + 7, y);
  AI.kahuna = function (e, dt, t, P, L, api, d, live) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x), allies = tribeOf(e, live || []);
    e.cd -= dt; e.wardCd -= dt; e.blinkCd -= dt; e.moving = false;
    if (e.state !== "lance") e.face = Math.cos(toP) >= 0 ? 1 : -1;
    for (const q of allies) if (q.ward && (q.ward.hits <= 0 || t > q.ward.until)) q.ward = null;
    if (e.state === "gone") {
      if (e.st > 0.5) {
        e.x = e.blinkTo[0]; e.y = e.blinkTo[1]; e.state = "appear"; e.st = 0; e.untouchable = false; feathers(e, 18);
        // he comes back throwing: a fan of three feathers
        const a0 = Math.atan2(P.y - 10 - (e.y - 26), P.x - e.x);
        for (let k = -1; k <= 1; k++) L.shots.push({ kind: "kfeather", x: e.x, y: e.y - 26, vx: Math.cos(a0 + k * 0.22) * 150, vy: Math.sin(a0 + k * 0.22) * 150, t: 0, life: 2, r: 6, dmg: 1 });
        sfx(api, "skullCast");
      }
      return;
    }
    if (e.state === "appear") { if (e.st > 0.35) { e.state = "keep"; e.st = 0; } return; }
    if (e.state === "idle" || e.state === "keep") {
      e.state = "keep";
      const want = allies.length ? 150 : 120, rad = d > want + 20 ? 1 : d < want - 20 ? -1 : 0, a = toP + (rad === 0 ? (Math.PI / 2) * (Math.sin(t * 0.6 + e.seed) > 0 ? 1 : -1) : rad < 0 ? Math.PI : 0);
      e.moving = tryMove(e, Math.cos(a) * 50 * dt, Math.sin(a) * 50 * dt);
      if (d < 54 && e.blinkCd <= 0) {
        let best = null; for (let k = 0; k < 20; k++) { const aa = toP + Math.PI + rnd(-1.3, 1.3), rr = rnd(120, 175), nx = P.x + Math.cos(aa) * rr, ny = P.y + Math.sin(aa) * rr * 0.8; if (okSpot(nx, ny)) { best = [nx, ny]; break; } }
        if (best) { e.state = "gone"; e.st = 0; e.blinkTo = best; e.blinkCd = 3.2; e.untouchable = true; sfx(api, "blink"); feathers(e, 22); return; }
      }
      const hurt = allies.filter((q) => dist(q, e) < 240 && !(q.ward && q.ward.hits > 0 && t < q.ward.until)).sort((a2, b2) => dist(a2, P) - dist(b2, P))[0];
      if (hurt && e.wardCd <= 0) { e.state = "chant"; e.st = 0; e.wardOn = hurt; sfx(api, "chant"); return; }
      if (e.cd <= 0 && d < 260 && Level.sight(e.x, e.y - 20, P.x, P.y - 10)) {
        const r = Math.random();
        if (r < 0.4 || d > 190) { e.state = "windSun"; e.st = 0; sfx(api, "chant"); }
        else if (r < 0.72) { e.state = "windStorm"; e.st = 0; sfx(api, "skullCast"); }
        else { e.state = "windSun"; e.st = 0; sfx(api, "chant"); }
      }
    } else if (e.state === "chant") {
      if (!e.wardOn || e.wardOn.dead) { e.state = "keep"; e.st = 0; e.wardCd = 1; return; }
      if (e.st > 0.75) {
        const q = e.wardOn; q.ward = { hits: 3, until: t + 7, t0: t };
        if (!q._warded) { const orig = q.blocks; q._warded = 1; q.blocks = function (ang) { if (this.ward && this.ward.hits > 0) { if (Combat.clock - (this.ward.lastT || -9) < 0.05) return true; this.ward.hits--; this.ward.lastT = Combat.clock; return true; } return orig ? orig.call(this, ang) : false; }; }
        e.state = "keep"; e.st = 0; e.wardCd = rnd(6, 8); sfx(api, "wardUp");
      }
    } else if (e.state === "windSun") {
      if (e.st > 0.7) { e.state = "sunfall"; e.st = 0; e.calls = 0; e.callN = allies.length ? 3 : 5; }
    } else if (e.state === "sunfall") {
      // a pillar where you are now (and a little ahead of where you're going), every 0.36s
      if (e.st > e.calls * 0.36) {
        const lead = 0.3 + e.calls * 0.05;
        L.fx.push({ kind: "sunpillar", x: P.x + (P.vx || 0) * lead, y: P.y + (P.vy || 0) * lead, t: 0, dur: 1.75, R: 17, dmg: 2, seed: Math.random() * 99 });
        e.calls++; sfx(api, "wardUp");
      }
      if (e.calls >= e.callN && e.st > e.callN * 0.36 + 0.3) { e.state = "keep"; e.st = 0; e.cd = rnd(3, 4); }
    } else if (e.state === "windStorm") {
      e.spin += dt * (4 + e.st * 14);
      if (e.st > 0.75) { e.state = "storm"; e.st = 0; e.emit = 0; }
    } else if (e.state === "storm") {
      e.spin += dt * 16;
      e.emit -= dt;
      if (e.emit <= 0) {
        e.emit = 0.075;
        for (let arm = 0; arm < 2; arm++) { const a = e.spin * 0.35 + arm * Math.PI; L.shots.push({ kind: "kfeather", x: e.x + Math.cos(a) * 10, y: e.y - 30 + Math.sin(a) * 6, vx: Math.cos(a) * 82, vy: Math.sin(a) * 82 * 0.85, t: 0, life: 2.8, r: 6, dmg: 1 }); }
      }
      if (e.st > 1.35) { e.state = "keep"; e.st = 0; e.cd = rnd(3.2, 4.2); }
    } else if (e.state === "windLance") {
      if (e.st < 0.45) e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 5);
      e.face = Math.cos(e.aim) >= 0 ? 1 : -1;
      if (e.st > 0.65) {
        const a0 = e.aim - e.sweep * 0.75;
        L.fx.push({ kind: "sunlance", owner: e.id, x: e.x + e.face * 14, y: e.y - 2, x2: e.x + e.face * 14 + Math.cos(a0) * 10, y2: e.y - 2 + Math.sin(a0) * 10, t: 0, dur: 2.2, bd: 1.0, R: 190 * e.sweep, dmg: 2 });
        e.state = "lance"; e.st = 0; sfx(api, "spikes");
      }
    } else if (e.state === "lance") { if (e.st > 1.1) { e.state = "keep"; e.st = 0; e.cd = rnd(2.6, 3.6); } }
  };
  // ---- his magic on the ground
  E.FX.sunpillar = {
    // SUNFALL. The mark (0 to 0.7s): the sun's sign drawn on the ground where you stand: a ring of niho
    // (shark-tooth triangles, the tribe's pattern) pointing in, turning and tightening; inside it the light
    // thickening from a scatter to a solid pool; motes falling in from above down a thin thread of light.
    // The strike (0.7 to 1.05s): a column of sun from the sky, white at the heart, its gold body streaming
    // downward, flaring at the foot; the ground there jumps: a ring of light runs out flat, eight rays crack
    // along the ground, sparks fly. Then the sign is left scorched into the ground, red going dark.
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.68 || r.t > 0.86) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(r.dmg || 2, r.x, r.y, "sunfall")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const X = Math.round(r.x - ox), Y = Math.round(r.y - oy), U = PAL.R.sun, FI = PAL.R.fire, c = PAL.css, RR = r.R, sd = r.seed || 0;
      const px = (x, y, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
      // the ring of niho: n triangles round an ellipse, pointing inward; scale s, turn a0, colours
      const niho = (s, a0, cA, cB, n) => {
        for (let k = 0; k < n; k++) {
          const a = a0 + (k / n) * TAU, ca = Math.cos(a), sa = Math.sin(a);
          for (let j = 0; j < 5; j++) for (let w = -(4 - j) / 2; w <= (4 - j) / 2; w += 1) { const rr = s - j, tx = -sa * w; px(X + ca * rr + tx, Y + (sa * rr + ca * w) * 0.6, j === 0 ? cA : cB); }
        }
      };
      if (r.t < 0.7) {
        const u = r.t / 0.7, s = RR * (2.1 - 1.0 * u * u), a0 = t * (1.2 + u * 3) + sd;
        // the pool of light thickening inside the ring
        const dens = u * u;
        for (let y = -RR; y <= RR; y++) for (let x = -RR; x <= RR; x++) {
          const q = (x * x + (y / 0.6) * (y / 0.6) * 0.36) / (RR * RR); if (x * x / (RR * RR) + (y * y) / (RR * RR * 0.36) > 1) continue;
          if (K.hash2(x + 50, y + 50, (sd * 7) | 0) > dens * (1.1 - q * 0.5)) continue;
          px(X + x, Y + y, c(q < 0.25 && u > 0.7 ? U[6] : U[q < 0.6 ? 4 : 3]));
        }
        ctx.globalAlpha = 0.45 + 0.55 * u; niho(s, a0, c(U[6]), c(u > 0.6 && Math.sin(t * 40) > 0 ? U[6] : U[4]), 12); ctx.globalAlpha = 1;
        // the inner ring of dots turning the other way
        for (let k = 0; k < 18; k++) { const a = -a0 * 1.4 + (k / 18) * TAU; px(X + Math.cos(a) * s * 0.55, Y + Math.sin(a) * s * 0.55 * 0.6, c(k % 3 ? U[4] : U[6])); }
        // motes falling in, and the thread of light already reaching down
        for (let k = 0; k < 10; k++) { const ph = ((t * 1.5 + k / 10 + sd) % 1), my = Y - 120 * (1 - ph) * (1 - ph), mx = X + Math.sin(k * 2.3 + sd) * RR * (1 - ph); px(mx, my, c(k & 1 ? U[6] : U[5])); }
        if (u > 0.45) { ctx.globalAlpha = (u - 0.45) * 1.8; for (let y = 0; y < 220; y += 1) if ((y + ((t * 60) | 0)) % 4) px(X, Y - y, c(U[6])); ctx.globalAlpha = 1; }
        return;
      }
      if (r.t < 1.05) {
        // the column: tapering up into the sky, streaming down, flaring at the foot
        const v = (r.t - 0.7) / 0.35, w0 = RR * 0.95 * (1 - v * 0.75) + 1, top = Y - 280;
        for (let y = top; y <= Y; y++) {
          const k = (Y - y) / 280, flare = Math.max(0, 1 - (Y - y) / 22), w = w0 * (0.7 + 0.3 * (1 - k)) + flare * flare * RR * 0.9 * (1 - v);
          const band = ((y - t * 520) % 14 + 14) % 14 < 5;
          for (let x = -Math.ceil(w) - 2; x <= Math.ceil(w) + 2; x++) {
            const ax = Math.abs(x);
            if (ax > w) { if (((x + y) & 1) === 0 && ax <= w + 2) px(X + x, y, c(U[3])); continue; }
            px(X + x, y, c(ax < w * 0.28 ? "#ffffff" : ax < w * 0.6 ? (band ? U[6] : U[5]) : ax < w - 1 ? (band ? U[5] : U[4]) : FI[3]));
          }
        }
        // the ground jumps: a flat ring running out, rays cracking along the ground
        const ring = RR * (0.8 + v * 2.6);
        for (let k = 0; k < 48; k++) { const a = (k / 48) * TAU; px(X + Math.cos(a) * ring, Y + Math.sin(a) * ring * 0.55, c(k % 2 ? U[6] : U[4])); px(X + Math.cos(a) * (ring - 2), Y + Math.sin(a) * (ring - 2) * 0.55, c(FI[3])); }
        for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + sd, L2 = RR * (0.6 + v * 1.8) * (k & 1 ? 0.7 : 1); for (let s2 = RR * 0.3; s2 < L2; s2 += 1) px(X + Math.cos(a) * s2 + Math.sin(s2 * 0.9 + k) * 0.8, Y + Math.sin(a) * s2 * 0.55, c(s2 > L2 - 3 ? U[6] : U[4])); }
        if (!r.shook) { r.shook = 1; Combat.shake = Math.min(1, Combat.shake + 0.16); for (let k = 0; k < 16; k++) { const a = Math.random() * TAU; Combat.addPart({ x: r.x + Math.cos(a) * 6, y: r.y, vx: Math.cos(a) * (60 + Math.random() * 90), vy: -60 - Math.random() * 110, g: 260, life: 0.4 + Math.random() * 0.4, col: c(Math.random() < 0.5 ? U[6] : FI[3]), size: Math.random() < 0.3 ? 2 : 1, kind: "ember", glow: true }); } }
        return;
      }
      // the sign scorched into the ground, cooling from gold to red to dark
      const k = (r.t - 1.05) / (r.dur - 1.05), col = k < 0.25 ? U[4] : k < 0.55 ? FI[2] : k < 0.8 ? FI[1] : PAL.R.soil[1];
      ctx.globalAlpha = Math.min(1, (1 - k) * 2.5); niho(RR * 1.1, sd, c(col), c(k < 0.4 ? FI[3] : col), 12); ctx.globalAlpha = 1;
      if (k < 0.5) for (let n = 0; n < 6; n++) { const a = n * 1.05 + sd, h = Math.round((1 - k * 2) * (2 + ((t * 12 + n) % 3))); ctx.fillStyle = c(FI[3]); ctx.fillRect(Math.round(X + Math.cos(a) * RR), Math.round(Y + Math.sin(a) * RR * 0.6) - h, 1, h); }
    },
    glow(g, r, ox, oy) {
      const X = r.x - ox, Y = r.y - oy;
      if (r.t < 0.7) { E.lib.glow(g, X, Y, r.R * 2, "255,220,140", 0.25 * (r.t / 0.7)); return; }
      if (r.t < 1.05) { const v = (r.t - 0.7) / 0.35; g.fillStyle = `rgba(255,226,150,${0.4 * (1 - v)})`; g.fillRect(X - r.R * 1.4, Y - 280, r.R * 2.8, 280); E.lib.glow(g, X, Y, 70, "255,236,180", 0.75 * (1 - v)); return; }
      E.lib.glow(g, X, Y, r.R * 1.6, "255,120,60", 0.3 * (1 - (r.t - 1.05) / (r.dur - 1.05)));
    },
  };
  E.FX.sunlance = {
    // SUN-LANCE: the kāhili levelled, the sun let down it in a beam that sweeps the ground through an arc
    // (from angle a0, toward x2,y2, through R/|R| * 1.5 rad over bd seconds); then the ground it crossed
    // smoulders for a while.
    //   ignition: a white star bursts at the feathers, rays flicking out, and the beam shoots to its length;
    //   the beam: a dithered halo, a gold body, an orange rim, a white-hot core that pulses; knots of light
    //     race out along it; flecks of heat peel off its sides;
    //   where it touches the ground: a pool of white light, the dust boiling up in sparks, and behind it a
    //     scar of glowing ground (white, then gold, then red, then dark) with tongues of flame along it.
    geo(r) { const bd = r.bd || r.dur, a0 = Math.atan2(r.y2 - r.y, r.x2 - r.x), sw = Math.sign(r.R) || 1, len = Math.abs(r.R), u = Math.max(0, Math.min(1, (r.t - 0.12) / (bd - 0.3))); return { a: a0 + sw * 1.5 * (u * u * (3 - 2 * u)), len, u, on: r.t < bd }; },
    hit(r, q, t, key) {
      const bd = r.bd || r.dur; r.hitT = r.hitT || {}; if (r.t < 0.12 || r.t > bd - 0.15 || t - (r.hitT[key] ?? -9) < 0.5) return;
      const G = E.FX.sunlance.geo(r), dx = Math.cos(G.a), dy = Math.sin(G.a) * 0.8, px = q.x - r.x, py = q.y - 6 - r.y, along = px * dx + py * dy;
      if (along < 0 || along > G.len) return;
      if (Math.abs(px * -dy + py * dx) < 9 && q._api.hurt(r.dmg || 2, r.x, r.y, "sun-lance")) r.hitT[key] = t;
    },
    draw(ctx, r, ox, oy, t) {
      const G = E.FX.sunlance.geo(r), U = PAL.R.sun, FI = PAL.R.fire, c = PAL.css, X = r.x - ox, Y = r.y - oy - 4, bd = r.bd || r.dur;
      // the scar it leaves: sampled as the beam's end moves, then aging
      r.scar = r.scar || [];
      const dx = Math.cos(G.a), dy = Math.sin(G.a) * 0.8, grow = Math.min(1, r.t / 0.15), len = G.len * grow;
      if (G.on && r.t > 0.15) { const last = r.scar[r.scar.length - 1], ex = r.x + dx * len, ey = r.y - 4 + dy * len; if (!last || Math.hypot(ex - last.x, ey - last.y) > 2) r.scar.push({ x: ex, y: ey, t: r.t }); }
      for (const p of r.scar) {
        const age = r.t - p.t, k = age / 1.3; if (k > 1) continue;
        const px = Math.round(p.x - ox), py = Math.round(p.y - oy), h = K.hash2(Math.round(p.x), Math.round(p.y), 3);
        ctx.fillStyle = c(k < 0.12 ? U[6] : k < 0.3 ? U[4] : k < 0.55 ? FI[3] : k < 0.8 ? FI[1] : PAL.R.soil[1]);
        ctx.fillRect(px - 1, py, 3, 2);
        if (k < 0.7 && h > 0.55) { const fh = Math.round((1 - k) * (2 + ((t * 14 + h * 9) % 4))); ctx.fillStyle = c(FI[k < 0.35 ? 4 : 2]); ctx.fillRect(px, py - fh, 1, fh); }
      }
      if (!G.on) return;
      const fade = Math.max(0, Math.min(1, r.t / 0.08, (bd - r.t) / 0.2)), puls = 0.5 + 0.5 * Math.sin(t * 40);
      const nx = -dy, ny = dx, ex = X + dx * len, ey = Y + dy * len;
      ctx.globalAlpha = fade;
      // the halo: dithered, wide
      for (let s2 = 0; s2 < len; s2 += 1) {
        const bx = X + dx * s2, by = Y + dy * s2, wv = 4 + Math.sin(s2 * 0.25 - t * 24) * 1.2 + puls;
        for (let j = -Math.ceil(wv) - 2; j <= Math.ceil(wv) + 2; j++) {
          const qx = Math.round(bx + nx * j), qy = Math.round(by + ny * j), aj = Math.abs(j);
          if (aj > wv) { if (((qx + qy) & 1) === 0 && aj <= wv + 2) { ctx.fillStyle = c(U[3]); ctx.fillRect(qx, qy, 1, 1); } continue; }
          ctx.fillStyle = c(aj > wv - 1 ? FI[3] : aj > wv * 0.55 ? U[4] : aj > 1 ? U[5] : U[6]); ctx.fillRect(qx, qy, 1, 1);
        }
      }
      // knots of light racing outward along it
      for (let k = 0; k < 7; k++) { const s2 = ((t * 320 + k * len / 7) % len), kx = Math.round(X + dx * s2), ky = Math.round(Y + dy * s2); ctx.fillStyle = "#ffffff"; ctx.fillRect(kx - 2, ky, 5, 1); ctx.fillRect(kx, ky - 2, 1, 5); ctx.fillRect(kx - 1, ky - 1, 3, 3); }
      // heat flecks peeling off its sides
      for (let k = 0; k < 16; k++) { const s2 = K.hash2(k, (t * 9) | 0, 7) * len, off = (6 + ((t * 30 + k * 5) % 9)) * (k & 1 ? 1 : -1); ctx.fillStyle = c(k % 3 ? U[5] : FI[3]); ctx.fillRect(Math.round(X + dx * s2 + nx * off), Math.round(Y + dy * s2 + ny * off), 1, 1); }
      // ignition at the feathers: a white star with flicking rays
      const ig = Math.max(0, 1 - r.t / 0.35), sr = 6 + ig * 12 + puls * 2;
      for (let k = 0; k < 8; k++) { const aa = k * Math.PI / 4 + t * 3, rl = (k & 1 ? 0.5 : 1) * sr; for (let s2 = 0; s2 < rl; s2++) { ctx.fillStyle = c(s2 < rl * 0.4 ? U[6] : U[5]); ctx.fillRect(Math.round(X + Math.cos(aa) * s2), Math.round(Y + Math.sin(aa) * s2 * 0.8), 1, 1); } }
      ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(X) - 2, Math.round(Y) - 2, 5, 5);
      // where it meets the ground: a pool of white light, a ring, sparks boiling up
      const PR = 7 + puls * 2;
      for (let k = 0; k < 28; k++) { const aa = (k / 28) * TAU, rr = PR * (0.6 + 0.4 * K.hash2(k, (t * 20) | 0, 2)); ctx.fillStyle = c(k % 4 ? U[5] : U[6]); ctx.fillRect(Math.round(ex + Math.cos(aa) * rr), Math.round(ey + 4 + Math.sin(aa) * rr * 0.5), 1, 1); }
      ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(ex) - 3, Math.round(ey) + 3, 7, 2);
      ctx.globalAlpha = 1;
      if (Math.random() < 0.7) Combat.addPart({ x: r.x + dx * len + (Math.random() - 0.5) * 8, y: r.y - 4 + dy * len + 4, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 70, g: 120, life: 0.4 + Math.random() * 0.4, col: c(Math.random() < 0.5 ? U[6] : FI[3]), size: 1, kind: "ember", glow: true });
      if (r.t < 0.1 && !r.shook) { r.shook = 1; Combat.shake = Math.min(1, Combat.shake + 0.15); }
    },
    glow(g, r, ox, oy) {
      const G = E.FX.sunlance.geo(r); if (!G.on) return;
      const X = r.x - ox, Y = r.y - oy - 4, dx = Math.cos(G.a), dy = Math.sin(G.a) * 0.8, len = G.len * Math.min(1, r.t / 0.15);
      g.strokeStyle = "rgba(255,214,130,0.45)"; g.lineWidth = 18; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + dx * len, Y + dy * len); g.stroke();
      E.lib.glow(g, X + dx * len, Y + dy * len, 40, "255,230,170", 0.6); E.lib.glow(g, X, Y, 34, "255,240,200", 0.5);
    },
  };
  // a burning feather: a quill of light with a gold vane, pointing the way it flies
  E.SHOT_DRAW.kfeather = (ctx, s, x, y) => {
    const a = Math.atan2(s.vy || 0, s.vx || 1), ca = Math.cos(a), sa = Math.sin(a), U = PAL.R.sun, HB = PAL.R.hibiscus, c = PAL.css;
    for (let k = 1; k < 5; k++) { ctx.globalAlpha = 0.5 - k * 0.1; ctx.fillStyle = c(U[4]); ctx.fillRect(Math.round(x - ca * k * 3), Math.round(y - sa * k * 3), 1, 1); }
    ctx.globalAlpha = 1;
    for (let k = -4; k <= 4; k++) {
      const px = Math.round(x + ca * k), py = Math.round(y + sa * k), w = k > 2 ? 0 : k < -2 ? 1 : 2;
      ctx.fillStyle = c(PAL.INK); ctx.fillRect(px - Math.round(sa * (w + 1)), py + Math.round(ca * (w + 1)), 1, 1); ctx.fillRect(px + Math.round(sa * (w + 1)), py - Math.round(ca * (w + 1)), 1, 1);
      for (let j = -w; j <= w; j++) { ctx.fillStyle = c(j === 0 ? U[6] : k < -1 ? HB[3] : U[4]); ctx.fillRect(px - Math.round(sa * j), py + Math.round(ca * j), 1, 1); }
    }
  };
  // ---- how he is drawn: the priest-image (see the top of the file), the kāhili in his hand
  E.DRAW.kahuna = function (e, ctx, ox, oy, t, g, introY, fl) {
    const x = e.x - ox, y = e.y - oy + introY, st = e.state, u = e.st || 0, f = e.face || 1;
    if (st === "gone") { if (g) L0.glow(g, x, y - 20, 24, "255,220,140", 0.3); return; }
    const D = art().kahuna, M = motion(e, t);
    let a = toWorld(-Math.PI / 2 + 0.14 + Math.sin(t * 1.4 + (e.ph || 0)) * 0.04, f), sx = 1, sy = 1, lift = 0, out = 0, glowK = 0;
    let bob = M.mv ? Math.abs(Math.sin(M.ph)) * 1.5 * M.mv : Math.sin(t * 2 + (e.ph || 0)) * 0.5;
    if (st === "chant") { a = toWorld(-Math.PI / 2 + 0.45 + Math.sin(t * 6) * 0.1, f); sy = 1 + Math.abs(Math.sin(t * 6)) * 0.04; glowK = 0.7; }
    else if (st === "windSun") { const w = Math.min(1, u / 0.5); a = toWorld(-Math.PI / 2 + 0.14 * (1 - w), f); lift = 9 * w; sy = 1 + 0.07 * w; sx = 1 - 0.04 * w; glowK = w; }
    else if (st === "sunfall") { const beat = Math.abs(Math.sin(u * Math.PI / 0.36)); a = toWorld(-Math.PI / 2, f); lift = 6 + beat * 4; sy = 1 + beat * 0.05; glowK = 1; }
    else if (st === "windStorm" || st === "storm") { a = e.spin || 0; lift = 12; out = -D.wlen * 0.55; sy = 1.05; glowK = 1; bob = 0; }
    else if (st === "windLance") { const w = Math.min(1, u / 0.45); a = toWorld(-Math.PI / 2, f) + (((e.aim || 0) - toWorld(-Math.PI / 2, f) + Math.PI * 3) % TAU - Math.PI) * ease(w); sx = 1 + 0.08 * w; sy = 1 - 0.08 * w; glowK = w; }
    else if (st === "lance") { const r = (Level.cur && Level.cur.fx || []).find((q) => q.kind === "sunlance" && q.owner === e.id); a = r ? E.FX.sunlance.geo(r).a : e.aim || 0; sx = 1.06; sy = 0.94; out = 2; glowK = 1; }
    F.shadow(ctx, x, y, 10, 2.5);
    if (st === "appear") ctx.globalAlpha = Math.min(1, u / 0.3);
    const R = drawIdol(e, ctx, x, y, t, fl, D, a, { sx, sy, lift, out, bob, step: M.mv ? Math.sin(M.ph) : 0, spring: M.spring });
    ctx.globalAlpha = 1;
    // the kāhili's feathers burn while he calls on the sun
    if (glowK > 0) {
      const [tx, ty] = R.tip, U = PAL.R.sun, c = PAL.css;
      if (g) L0.glow(g, tx, ty, 18 + glowK * 14, "255,220,140", 0.35 * glowK);
      for (let k = 0; k < 6; k++) { const ph = (t * 1.8 + k / 6) % 1, aa = k * 1.047 + t * 2; ctx.fillStyle = c(k & 1 ? U[6] : U[4]); ctx.fillRect(Math.round(tx + Math.cos(aa) * 10 * (1 - ph)), Math.round(ty + Math.sin(aa) * 7 * (1 - ph)), 1, 1); }
    }
    if (st === "windSun" || st === "windStorm" || st === "windLance") telegraph(ctx, x, y - D.h - 14, t);
  };
  const r2 = (v) => Math.round((v || 0) * 100) / 100;
  E.NET.kahuna = {
    ser: (q, o) => { o.sp = r2(q.spin); if (q.wardOn) o.wo = q.wardOn.id; o.ut = q.untouchable ? 1 : 0; },
    app: (e, o) => { e.spin = o.sp; e.untouchable = !!o.ut; e.wardOn = o.wo && Level.cur && Level.cur.proxies ? Level.cur.proxies.get(o.wo) : null; },
  };
})();
