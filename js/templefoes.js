// The temple's people and things, drawn from the user's own art (js/templeart.js, cut by tools/templegen.py):
//   - THE KAHUNA, the sun priest: crowned with a sunburst, a staff topped with a gold diamond. He replaces
//     the old kahuna everywhere he appears (his magic is unchanged: js/tribe.js).
//   - AKA, the shadow, now a spirit of dark violet smoke carrying two death sickles. In the dark it can't be
//     touched; in the light (or while it strikes) it can. It reaps in chains, throws a sickle that comes
//     back, melts into the dark and rises behind you, and spins into a whirl of blades.
//   - PUAʻA-HAO, the iron boar (only in the Heart): a boar of black iron and bronze plates with smoke-stacks
//     on its back and coals for eyes. It paws and charges, gores and tosses its head, rears and stamps, and
//     when it is hurt vents scalding steam.
//   - ʻANĀʻANĀ, the witch doctor (his fighting is js/sorcerer.js): masked in carved wood and feathers, robed
//     in kapa stamped with patterns, a necklace of skulls, a staff of skulls with a blue stone. Drawn the way
//     the hero is: a stepping walk, his robe swinging, his staff swung and spun in his hand.
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2;
  const { rnd, tryMove, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const c = PAL.css, sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const lightAt = (x, y) => { const R = Level.cur && Level.cur.r3; return R && R.lightAt ? R.lightAt(x, y)[0] : 1; };
  const hitAny = (...a) => E.lib4.hitAny(...a);

  // ---- the sprites, decoded once
  const ART = {};
  function art(name) {
    if (ART[name]) return ART[name];
    const d = window.TEMPLE_ART[name], A = window.TEMPLE_ART.ALPHA, [cv, cx] = K.canvas(d.w, d.h), im = cx.createImageData(d.w, d.h), o = new Uint32Array(im.data.buffer);
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { const ch = d.rows[y][x]; if (ch === ".") continue; const q = d.pal[A.indexOf(ch)]; o[y * d.w + x] = (255 << 24) | (q[2] << 16) | (q[1] << 8) | q[0]; }
    cx.putImageData(im, 0, 0);
    return (ART[name] = { img: cv, w: d.w, h: d.h, d: o });
  }
  // the brightest pixel in a region of a sprite (where a glowing tip or an eye is)
  function brightest(S, x0, y0, x1, y1, pred) {
    let best = null, bl = -1;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const v = S.d[y * S.w + x]; if (!v) continue; const r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255; if (pred && !pred(r, g, b)) continue; const l = r + g + b; if (l > bl) { bl = l; best = [x, y]; } }
    return best || [(x0 + x1) / 2, (y0 + y1) / 2];
  }
  // draw a sprite as a living thing: feet stepping (the bottom rows, a half at a time), the body squashed and
  // stretched about its feet, the hem (rows from hemY down) swinging, the top (rows above topY) springing
  function body(ctx, S, x, y, o) {
    const img = o.fl ? L0.tinted(S.img) : S.img, W2 = S.w, H2 = S.h, cx = W2 / 2, mir = o.mir || 1;
    const X = Math.round(x), Y = Math.round(y - (o.bob || 0));
    ctx.save(); ctx.translate(X, Y); if (o.rot) ctx.rotate(o.rot); ctx.scale(mir * (o.sx || 1), o.sy || 1);
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    const legs = o.legs || 4, step = o.step || 0, hem = o.hemY || H2 - legs, top = o.topY || 0, sway = o.sway || 0, wave = o.wave || 0;
    if (wave) {
      // a ghost: every row drawn on its own, shifted along a travelling wave
      for (let r = 0; r < H2; r++) { const s = Math.round(Math.sin(r * 0.32 - (o.t || 0) * 5) * wave * (0.3 + r / H2)); ctx.drawImage(img, 0, r, W2, 1, -cx + s, -H2 + r, W2, 1); }
    } else {
      ctx.drawImage(img, 0, H2 - legs, Math.floor(cx), legs, -cx, -legs - (step > 0.3 ? 1 : 0), Math.floor(cx), legs);
      ctx.drawImage(img, Math.floor(cx), H2 - legs, W2 - Math.floor(cx), legs, -cx + Math.floor(cx), -legs - (step < -0.3 ? 1 : 0), W2 - Math.floor(cx), legs);
      for (let r = hem; r < H2 - legs; r++) { const s = Math.round(sway * (r - hem + 1) / Math.max(1, H2 - legs - hem)); ctx.drawImage(img, 0, r, W2, 1, -cx + s, -H2 + r, W2, 1); }
      ctx.drawImage(img, 0, top, W2, hem - top, -cx, -H2 + top, W2, hem - top);
      if (top) ctx.drawImage(img, 0, 0, W2, top, -cx + Math.max(-2, Math.min(2, Math.round((o.spring || 0) * mir))), -H2, W2, top);
    }
    ctx.restore();
    return { X, Y };
  }
  // a point of the sprite (sprite px) in the world, for a body drawn by body()
  const spot = (S, x, y, px, py, o) => [Math.round(x) + (o.mir || 1) * (px - S.w / 2) * (o.sx || 1), Math.round(y - (o.bob || 0)) - (S.h - py) * (o.sy || 1)];
  function motion(e, t) {
    const dt = F2.dtOf(e, t, "_tm"), mv = e.moving ? 1 : 0;
    e._wp = (e._wp || 0) + dt * mv * 10; e._mv = (e._mv || 0) + (mv - (e._mv || 0)) * Math.min(1, dt * 10);
    const vx = (e.x - (e._px === undefined ? e.x : e._px)) / Math.max(1e-3, dt); e._px = e.x;
    e._sp = (e._sp || 0) + ((-vx * 0.02) - (e._sp || 0)) * Math.min(1, dt * 8);
    return { ph: e._wp, mv: e._mv, spring: e._sp, dt };
  }
  const F2 = window.Folk;

  // ================================================================== the sun priest (the kahuna's new look)
  let SP = null;
  function sunPriest() {
    if (SP) return SP;
    const S = art("sunpriest");
    const tip = brightest(S, Math.floor(S.w * 0.55), 0, S.w, Math.floor(S.h * 0.45), (r, g, b) => r > 150 && g > 110 && b < 140);
    const crown = brightest(S, 0, 0, S.w, Math.floor(S.h * 0.25), (r, g, b) => r > 170 && g > 130);
    return (SP = { S, tip, crown });
  }
  E.DRAW.kahuna = function (e, ctx, ox, oy, t, g, introY, fl) {
    const x = e.x - ox, y = e.y - oy + introY, st = e.state, u = e.st || 0, f = e.face || 1, A = sunPriest(), S = A.S, M = motion(e, t);
    if (st === "gone") { if (g) L0.glow(g, x, y - 20, 24, "255,220,140", 0.3); return; }
    let sx = 1, sy = 1, rot = 0, glowK = 0, bob = M.mv ? Math.abs(Math.sin(M.ph)) * 1.5 * M.mv : Math.sin(t * 2 + (e.ph || 0)) * 0.5;
    if (st === "chant") { sy = 1 + Math.abs(Math.sin(t * 6)) * 0.04; glowK = 0.7; }
    else if (st === "windSun") { const w = Math.min(1, u / 0.5); sy = 1 + 0.08 * w; sx = 1 - 0.05 * w; glowK = w; bob -= 2 * w; }
    else if (st === "sunfall") { const beat = Math.abs(Math.sin(u * Math.PI / 0.36)); sy = 1 + beat * 0.06; glowK = 1; bob -= 3 + beat * 2; }
    else if (st === "windStorm" || st === "storm") { rot = Math.sin(t * 14) * 0.06; sy = 1.05; glowK = 1; }
    else if (st === "windLance") { const w = Math.min(1, u / 0.45); sx = 1 + 0.08 * w; sy = 1 - 0.08 * w; rot = 0.1 * w * f; glowK = w; }
    else if (st === "lance") { sx = 1.06; sy = 0.94; rot = 0.12 * f; glowK = 1; }
    F2.shadow(ctx, x, y, 10, 2.5);
    if (st === "appear") ctx.globalAlpha = Math.min(1, u / 0.3);
    const o = { mir: f, sx, sy, rot, bob, step: M.mv ? Math.sin(M.ph) : 0, spring: M.spring, hemY: Math.floor(S.h * 0.62), topY: Math.floor(S.h * 0.22), sway: Math.sin(t * 2.2 + (e.ph || 0)) * 1 + M.mv * Math.sin(M.ph) * 1.5, fl };
    body(ctx, S, x, y, o);
    ctx.globalAlpha = 1;
    // the gold of the staff and the crown burn while he calls on the sun
    if (glowK > 0) {
      const [tx, ty] = spot(S, x, y, A.tip[0], A.tip[1], o), [cxx, cyy] = spot(S, x, y, A.crown[0], A.crown[1], o), U = PAL.R.sun;
      if (g) { L0.glow(g, tx, ty, 16 + glowK * 14, "255,220,140", 0.4 * glowK); L0.glow(g, cxx, cyy, 20, "255,210,120", 0.3 * glowK); }
      for (let k = 0; k < 6; k++) { const ph = (t * 1.8 + k / 6) % 1, aa = k * 1.047 + t * 2; ctx.fillStyle = c(k & 1 ? U[6] : U[4]); ctx.fillRect(Math.round(tx + Math.cos(aa) * 10 * (1 - ph)), Math.round(ty + Math.sin(aa) * 7 * (1 - ph)), 1, 1); }
      // the crown's rays flicker out a little further
      for (let k = 0; k < 9; k++) { const aa = -Math.PI + (k / 8) * Math.PI, rr = 9 + Math.sin(t * 9 + k) * 2 * glowK; ctx.fillStyle = c(k % 2 ? U[6] : U[5]); ctx.fillRect(Math.round(cxx + Math.cos(aa) * rr), Math.round(cyy + Math.sin(aa) * rr * 0.9), 1, 1); }
    }
    if (st === "windSun" || st === "windStorm" || st === "windLance") telegraph(ctx, x, y - S.h - 10, t);
  };

  // ================================================================== AKA, the spirit with the death sickles
  ST.aka = { hp: 92, r: 9, mat: "flesh", kb: 60, barY: 46, colors: [c([78, 36, 122]), c([146, 96, 200]), c([14, 6, 26])] };
  E.SETUP.aka = (e) => { e.cd = rnd(0.8, 1.6); e.solid = 0; e.va = 0; e.hitSet = {}; e.sa = [0, 0]; e.combo = 0; };
  AI.aka = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false;
    const lit = lightAt(e.x, e.y - 8), st = e.state, u = e.st;
    const striking = st !== "stalk" && st !== "idle" && st !== "melt" && st !== "under";
    const want = (striking || lit > 0.55) && st !== "melt" && st !== "under" ? 1 : 0; e.solid += (want - e.solid) * Math.min(1, dt * 7); e.untouchable = e.solid < 0.5;
    if (!e.alerted) return;
    const slide = (a, sp) => { e.va += angDiff(a, e.va) * Math.min(1, dt * 6); e.moving = tryMove(e, Math.cos(e.va) * sp * dt, Math.sin(e.va) * sp * dt); e.face = Math.cos(e.va) >= 0 ? 1 : -1; };
    // the sickles' angles ease toward where each one should be (for drawing)
    const sk = (a0, a1, k) => { e.sa[0] += angDiff(a0, e.sa[0]) * Math.min(1, dt * k); e.sa[1] += angDiff(a1, e.sa[1]) * Math.min(1, dt * k); };
    if (st === "idle" || st === "stalk") {
      e.state = "stalk"; sk(0.9, 2.2, 6);
      // it keeps to the dark: of a few ways toward you, it takes the darkest
      let best = toP, bl = 9; for (const da of [-0.9, -0.45, 0, 0.45, 0.9]) { const a = toP + da, l = lightAt(e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 40); if (l + Math.abs(da) * 0.1 < bl) { bl = l + Math.abs(da) * 0.1; best = a; } }
      if (d > 40) slide(best, lit > 0.55 ? 120 : 82); else slide(toP + Math.PI / 2, 60);
      if (e.cd <= 0) {
        const r = Math.random();
        if (d < 64 && r < 0.5) { e.state = "windReap"; e.st = 0; e.aim = toP; e.combo = 0; sfx(api, "mooHiss"); }
        else if (d < 120 && r < 0.68) { e.state = "windWhirl"; e.st = 0; sfx(api, "inhale"); }
        else if (d > 70 && r < 0.86) { e.state = "windThrow"; e.st = 0; e.aim = toP; sfx(api, "inhale"); }
        else { e.state = "melt"; e.st = 0; sfx(api, "blink"); }
        e.face = Math.cos(toP) >= 0 ? 1 : -1;
      }
    } else if (st === "windReap") {
      // both sickles drawn back over its shoulders
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 7); e.face = Math.cos(e.aim) >= 0 ? 1 : -1; sk(-2.4, -2.0, 14);
      if (u > (e.combo ? 0.2 : 0.42)) { e.state = "reap"; e.st = 0; e.hitSet = {}; e.side = e.combo % 2 ? -1 : 1; sfx(api, "whoosh"); }
    } else if (st === "reap") {
      // a reaping cut: it surges in, the sickle sweeping through, low
      const k = Math.min(1, u / 0.12); tryMove(e, Math.cos(e.aim) * 240 * (1 - k) * dt, Math.sin(e.aim) * 240 * (1 - k) * dt);
      sk(e.side > 0 ? 1.4 : -2.4, e.side > 0 ? -2.0 : 1.6, 20);
      if (u < 0.12) hitAny(e, e.x + Math.cos(e.aim) * 18, e.y - 6 + Math.sin(e.aim) * 10, 20, 2, e.hitSet, "sickle");
      if (u > 0.22) { e.combo++; if (e.combo < 3 && d < 80) { e.state = "windReap"; e.st = 0; } else { e.state = "recover"; e.st = 0; } }
    } else if (st === "windThrow") {
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 6); e.face = Math.cos(e.aim) >= 0 ? 1 : -1; sk(-2.6, 2.2, 12);
      if (u > 0.45) {
        const [lx, ly] = [P.x + (P.vx || 0) * 0.35, P.y + (P.vy || 0) * 0.35], a = Math.atan2(ly - e.y, lx - e.x), D = Math.min(220, Math.hypot(lx - e.x, ly - e.y) + 30);
        L.shots.push({ kind: "sickle", x: e.x + Math.cos(a) * 10, y: e.y - 4, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, t: 0, life: 2.6, r: 8, dmg: 2, owner: e.id, out: D / 230, spin: 0, back: 0 });
        e.state = "throwHold"; e.st = 0; e.thrown = 1; sfx(api, "whoosh");
      }
    } else if (st === "throwHold") {
      sk(-0.6, 2.2, 8); slide(toP + Math.PI / 2 * (Math.sin(e.seed) > 0 ? 1 : -1), 50);
      if (!L.shots.some((s) => s.kind === "sickle" && s.owner === e.id) || u > 2.4) { e.thrown = 0; e.state = "recover"; e.st = 0; }
    } else if (st === "windWhirl") {
      // arms out, the sickles held wide: it begins to turn
      sk(0, Math.PI, 10); e.spin = (e.spin || 0) + dt * (2 + u * 18);
      if (u > 0.55) { e.state = "whirl"; e.st = 0; e.hitT = {}; sfx(api, "whoosh"); }
    } else if (st === "whirl") {
      // a whirl of blades that drifts after you
      e.spin += dt * 22; e.sa[0] = e.spin; e.sa[1] = e.spin + Math.PI; slide(toP, 64);
      for (const q of E.alive || []) { const kk = keyOf(q); e.hitT = e.hitT || {}; if (t - (e.hitT[kk] ?? -9) < 0.45) continue; if (Math.hypot(q.x - e.x, q.y - e.y) < 30 && q._api.hurt(1, e.x, e.y, "sickle")) e.hitT[kk] = t; }
      if (u > 1.5) { e.state = "recover"; e.st = 0; }
    } else if (st === "melt") {
      // it sinks into the dark and is gone (only a shimmer on the floor moves)
      e.untouchable = true; if (u > 0.4) { e.state = "under"; e.st = 0; }
    } else if (st === "under") {
      e.untouchable = true;
      const a = Math.atan2(P.vy || 0.01, P.vx || P.face || 1) + Math.PI, tx = P.x + Math.cos(a) * 34, ty = P.y + Math.sin(a) * 26;
      const dd = Math.hypot(tx - e.x, ty - e.y); if (dd > 4) tryMove(e, ((tx - e.x) / dd) * Math.min(dd, 260 * dt), ((ty - e.y) / dd) * Math.min(dd, 260 * dt));
      if (u > 0.7 || dd < 8) { e.state = "windReap"; e.st = 0.18; e.combo = 1; e.aim = Math.atan2(P.y - e.y, P.x - e.x); sfx(api, "mooHiss"); }
    } else if (st === "recover") { sk(0.9, 2.2, 5); if (u > 0.7) { e.state = "stalk"; e.st = 0; e.cd = rnd(0.7, 1.3); } }
  };
  // the thrown sickle: it spins out, slows, and comes back to its spirit (cutting both ways)
  E.SHOT_TICK.sickle = (s, L, dt) => {
    s.spin += dt * 24;
    const o = L.enemies.find((q) => q.id === s.owner && !q.dead);
    if (s.t > s.out) s.back = 1;
    if (s.back) { if (!o) return true; const dx = o.x - s.x, dy = o.y - 6 - s.y, dd = Math.hypot(dx, dy); if (dd < 12) return true; const sp = 250; s.vx += ((dx / dd) * sp - s.vx) * Math.min(1, dt * 6); s.vy += ((dy / dd) * sp - s.vy) * Math.min(1, dt * 6); s.hitOnce = 0; }
    else { s.vx *= Math.exp(-dt * 1.2); s.vy *= Math.exp(-dt * 1.2); }
    if (Level.flyBlocked(s.x + s.vx * dt * 2, s.y + s.vy * dt * 2)) s.back = 1;
    return false;
  };
  // a sickle: a hooked blade of black glass on a short bone haft, drawn at angle a about its grip
  function sickle(ctx, x, y, a, fl, glow) {
    const OB = PAL.R.obsidian, BO = PAL.R.bone, V = [c([146, 96, 200]), c([196, 160, 236])];
    const ca = Math.cos(a), sa = Math.sin(a), px = (u, v) => [Math.round(x + ca * u - sa * v), Math.round(y + sa * u + ca * v)];
    for (let k = 0; k <= 7; k++) { const [qx, qy] = px(k, 0); ctx.fillStyle = fl ? "#fff" : c(PAL.INK); ctx.fillRect(qx - 1, qy - 1, 3, 3); ctx.fillStyle = fl ? "#fff" : c(BO[k % 3 ? 4 : 2]); ctx.fillRect(qx, qy, 1, 1); }
    // the blade: a crescent hooked back from the head of the haft
    for (let k = 0; k <= 14; k++) {
      const th = (k / 14) * 2.4, r = 7, u2 = 7 + Math.sin(th) * r, v2 = -r + Math.cos(th) * r, w = k < 3 || k > 11 ? 1 : 2;
      const [qx, qy] = px(u2, v2); ctx.fillStyle = fl ? "#fff" : c(PAL.INK); ctx.fillRect(qx - 1, qy - 1, 3, 3);
      ctx.fillStyle = fl ? "#fff" : k > 9 ? (glow ? V[1] : "#ffffff") : c(w > 1 ? OB[4] : OB[6]); ctx.fillRect(qx, qy, 1, 1);
      if (w > 1) { const [ix, iy] = px(7 + Math.sin(th) * (r - 1.5), -r + Math.cos(th) * (r - 1.5)); ctx.fillStyle = fl ? "#fff" : c(OB[2]); ctx.fillRect(ix, iy, 1, 1); }
    }
  }
  E.SHOT_DRAW.sickle = (ctx, s, x, y, t) => {
    sickle(ctx, x - 4, y - 8, s.spin || 0, false, true);
    for (let k = 1; k < 4; k++) { const a = (s.spin || 0) - k * 0.5; ctx.globalAlpha = 0.4 - k * 0.1; ctx.fillStyle = "#c4a0ec"; ctx.fillRect(Math.round(x - 4 + Math.cos(a) * 10), Math.round(y - 8 + Math.sin(a) * 10), 2, 2); }
    ctx.globalAlpha = 1;
  };
  E.DRAW.aka = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, s = e.solid || 0, S = art("spirit"), st = e.state, f = e.face || 1;
    const melt = st === "melt" ? Math.min(1, e.st / 0.4) : st === "under" ? 1 : 0;
    if (melt >= 1) {
      // under the floor: a ripple of dark moving over it, two pale eyes
      ctx.fillStyle = "rgba(20,8,36,0.5)"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), 12, 4, 0, 0, TAU); ctx.fill();
      for (let k = 0; k < 8; k++) { const a = t * 3 + k * 0.8; ctx.fillStyle = "#4e247a"; ctx.fillRect(Math.round(x + Math.cos(a) * 10), Math.round(y + Math.sin(a) * 3), 1, 1); }
      ctx.fillStyle = "#e6d0ff"; ctx.fillRect(Math.round(x) - 3, Math.round(y) - 1, 2, 1); ctx.fillRect(Math.round(x) + 2, Math.round(y) - 1, 2, 1);
      return;
    }
    const hover = 4 + Math.sin(t * 3 + (e.seed || 0)) * 2, rear = st === "windReap" || st === "windThrow" ? 1 : 0;
    ctx.globalAlpha = (0.14 + s * 0.8) * (1 - melt);
    const o = { mir: f, sx: 1 + rear * 0.06, sy: (1 - melt * 0.8) * (1 + rear * 0.06), rot: st === "reap" ? 0.18 * f : st === "whirl" ? Math.sin(t * 20) * 0.08 : 0, bob: hover, wave: 1.6, t, fl };
    body(ctx, S, x, y, o);
    // the two sickles in its hands (at the sides of its shape), or whirling round it
    const sa = e.sa || [0.9, 2.2], hy = y - hover - S.h * 0.5;
    if (!e.thrown) sickle(ctx, x + f * 8, hy, f > 0 ? sa[0] : Math.PI - sa[0], fl, s < 0.5);
    sickle(ctx, x - f * 7, hy + 2, f > 0 ? sa[1] : Math.PI - sa[1], fl, s < 0.5);
    ctx.globalAlpha = 1;
    // its eyes are always there
    const ey = Math.round(y - hover - S.h * 0.78), ex = Math.round(x + f * 2);
    ctx.fillStyle = "#f2e2ff"; ctx.fillRect(ex - 3, ey, 2, 1); ctx.fillRect(ex + 2, ey, 2, 1);
    if (g) L0.glow(g, ex, ey, 12, "170,110,230", 0.3);
    // the reap's smear: a violet crescent cut through the air
    if (st === "reap" && e.st < 0.14) { const k = e.st / 0.14, a0 = (e.aim || 0) - (e.side || 1) * 1.3; for (let j = 0; j < 20; j++) { const ff = j / 19; if (ff > k * 1.2) break; const a = a0 + (e.side || 1) * 2.6 * ff, R = 22; for (let w = 0; w < 3; w++) { ctx.fillStyle = w === 0 ? "#ffffff" : w === 1 ? "#c4a0ec" : "#4e247a"; ctx.fillRect(Math.round(x + Math.cos(a) * (R - w)), Math.round(y - 8 + Math.sin(a) * (R - w) * 0.6), 1, 1); } } if (g) L0.glow(g, x + Math.cos(e.aim || 0) * 16, y - 8, 20, "190,140,255", 0.3); }
    if (st === "whirl") for (let k = 0; k < 24; k++) { const a = (e.spin || 0) - k * 0.12, R = 22 - (k % 3); ctx.globalAlpha = 0.7 - k * 0.025; ctx.fillStyle = k < 3 ? "#ffffff" : "#a674e6"; ctx.fillRect(Math.round(x + Math.cos(a) * R), Math.round(y - 10 + Math.sin(a) * R * 0.55), 1, 1); ctx.globalAlpha = 1; }
    if (st === "windReap" && !e.combo || st === "windThrow" || st === "windWhirl") telegraph(ctx, x, y - S.h - 12, t);
  };
  E.NET.aka = { ser: (q, o) => { o.so = r2(q.solid); o.s0 = r2(q.sa && q.sa[0]); o.s1 = r2(q.sa && q.sa[1]); o.sd = q.side; o.cb = q.combo; o.sn = r2(q.spin); o.th = q.thrown ? 1 : 0; }, app: (e, o) => { e.solid = o.so; e.untouchable = o.so < 0.5; e.sa = [o.s0, o.s1]; e.side = o.sd; e.combo = o.cb; e.spin = o.sn; e.thrown = o.th; } };

  // ================================================================== PUAʻA-HAO, the iron boar
  ST.puaa = { hp: 180, r: 16, mat: "stone", kb: 10, noStun: true, barY: 58, big: 12, colors: [c([60, 58, 62]), c([176, 112, 56]), c([255, 80, 40])] };
  E.SETUP.puaa = (e) => { e.cd = rnd(1, 1.8); e.hitSet = {}; e.steam = 0; };
  AI.puaa = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x), st = e.state, u = e.st; e.cd -= dt; e.moving = false; e.armor = 1;
    if (!e.alerted) return;
    if (st === "idle" || st === "trot") {
      e.state = "trot"; e.face = Math.cos(toP) >= 0 ? 1 : -1;
      if (d > 60) e.moving = tryMove(e, Math.cos(toP) * 46 * dt, Math.sin(toP) * 46 * dt);
      if (e.cd <= 0) {
        const r = Math.random();
        if (e.hp < e.max * 0.5 && r < 0.2) { e.state = "windVent"; e.st = 0; sfx(api, "inhale"); }
        else if (d < 58 && r < 0.55) { e.state = "windGore"; e.st = 0; e.aim = toP; sfx(api, "bruteHeave"); }
        else if (d < 90 && r < 0.8) { e.state = "windStamp"; e.st = 0; sfx(api, "bruteRoar"); }
        else if (Level.sight(e.x, e.y - 10, P.x, P.y - 10)) { e.state = "windCharge"; e.st = 0; e.aim = toP; sfx(api, "bruteRoar"); }
        else e.cd = 0.5;
      }
    } else if (st === "windCharge") {
      // it paws the ground, smoke pouring from its stacks, the coals of its eyes flaring
      if (u < 0.6) e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 5);
      e.face = Math.cos(e.aim) >= 0 ? 1 : -1;
      if (Math.random() < 0.4) Combat.addPart({ x: e.x - Math.cos(e.aim) * 14, y: e.y, vx: -Math.cos(e.aim) * 50, vy: rnd(-30, -10), g: 100, life: 0.5, col: c(PAL.R.soil[4]), size: 2, kind: "smoke" });
      if (u > 0.85) { e.state = "charge"; e.st = 0; e.hitSet = {}; sfx(api, "bruteCharge"); }
    } else if (st === "charge") {
      const sp = 250 * Math.min(1, 0.4 + u * 3);
      e.moving = tryMove(e, Math.cos(e.aim) * sp * dt, Math.sin(e.aim) * sp * dt);
      // it reaches you: the charge ends in a toss of the tusks (gored, and thrown)
      if (hitAny(e, e.x + Math.cos(e.aim) * 18, e.y - 10, 22, 2, e.hitSet, "tusks")) { Combat.shake = Math.min(1, Combat.shake + 0.4); e.state = "gore"; e.st = 0; sfx(api, "bruteHook"); return; }
      if (Math.random() < 0.6) Combat.addPart({ x: e.x + rnd(-10, 10), y: e.y, vx: -Math.cos(e.aim) * 40, vy: rnd(-25, -5), g: 30, life: 0.5, col: c(PAL.R.soil[4]), size: 2, kind: "smoke" });
      if (!e.moving) { e.state = "dazed"; e.st = 0; Combat.shake = Math.min(1, Combat.shake + 0.5); sfx(api, "stone"); L.fx.push({ kind: "quake", x: e.x + Math.cos(e.aim) * 16, y: e.y, t: 0, dur: 0.4, R: 46, dmg: 1 }); }
      else if (u > 1.3) { e.state = "skid"; e.st = 0; }
    } else if (st === "skid") { tryMove(e, Math.cos(e.aim) * 140 * (1 - u / 0.45) * dt, Math.sin(e.aim) * 140 * (1 - u / 0.45) * dt); if (u > 0.45) { e.state = "trot"; e.st = 0; e.cd = rnd(0.8, 1.4); } }
    else if (st === "dazed") { e.armor = 1.6; if (Math.random() < 0.3) Combat.addPart({ x: e.x + rnd(-14, 14), y: e.y - rnd(10, 30), vx: rnd(-40, 40), vy: rnd(-60, -20), g: 200, life: 0.4, col: "#fff2b0", size: 1, kind: "ember", glow: true }); if (u > 1.5) { e.state = "trot"; e.st = 0; e.cd = 0.8; } }
    else if (st === "windGore") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 6); e.face = Math.cos(e.aim) >= 0 ? 1 : -1; if (u > 0.4) { e.state = "gore"; e.st = 0; e.hitSet = {}; sfx(api, "bruteHook"); } }
    else if (st === "gore") {
      // a lunge and a toss of the head, the tusks hooking up
      const k = Math.min(1, u / 0.15); tryMove(e, Math.cos(e.aim) * 200 * (1 - k) * dt, Math.sin(e.aim) * 200 * (1 - k) * dt);
      if (u < 0.2) hitAny(e, e.x + Math.cos(e.aim) * 22, e.y - 8, 20, 2, e.hitSet, "tusks");
      if (u > 0.5) { e.state = "trot"; e.st = 0; e.cd = rnd(0.6, 1.1); }
    } else if (st === "windStamp") { if (u > 0.6) { e.state = "stamp"; e.st = 0; L.fx.push({ kind: "quake", x: e.x + e.face * 12, y: e.y + 2, t: 0, dur: 0.55, R: 80, dmg: 2 }); Combat.shake = Math.min(1, Combat.shake + 0.4); sfx(api, "stone"); } }
    else if (st === "stamp") { if (u > 0.5) { e.state = "trot"; e.st = 0; e.cd = rnd(0.9, 1.4); } }
    else if (st === "windVent") { e.steam = Math.min(1, u / 0.6); if (u > 0.7) { e.state = "vent"; e.st = 0; L.fx.push({ kind: "steamring", x: e.x, y: e.y, t: 0, dur: 0.7, R: 70, dmg: 1 }); sfx(api, "whoosh"); } }
    else if (st === "vent") { e.steam = Math.max(0, 1 - u); if (u > 0.9) { e.state = "trot"; e.st = 0; e.cd = rnd(0.8, 1.2); } }
  };
  E.FX.steamring = {
    hit(r, q, t, key) { r.hits = r.hits || {}; const rad = (r.t / r.dur) * r.R; if (!r.hits[key] && Math.abs(Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) - rad) < 10 && q._api.hurt(r.dmg || 1, r.x, r.y, "steam")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const u = r.t / r.dur, rad = u * r.R;
      for (let k = 0; k < 40; k++) { const a = (k / 40) * TAU + K.hash2(k, 1, 3), rr = rad + (K.hash2(k, 2, 3) - 0.5) * 8, h = 2 + K.hash2(k, 3, 3) * 6 * (1 - u); ctx.globalAlpha = 0.8 * (1 - u); ctx.fillStyle = k % 3 ? "#e8ecf0" : "#ffffff"; ctx.fillRect(Math.round(r.x - ox + Math.cos(a) * rr), Math.round(r.y - oy + Math.sin(a) * rr * 0.65 - h), 2, Math.ceil(h)); }
      ctx.globalAlpha = 1;
    },
  };
  // the boar, painted (not cut from the concept): an iron beast hunched over massive plated shoulders, a spine
  // of jagged blades, two smoke-stacks on its rump, its head low, a furnace burning behind the grille of its
  // jaw, eyes like slots of fire under a heavy brow plate, and long curved tusks of yellowed ivory. It runs on
  // pistons. Rust bleeds down from its rivets.
  const BW = 104, BH = 78, BFX = 52, BFY = 70;
  function paintBoar(e, B, t, G) {
    const OB = F2.ramp("obsidian"), BR = F2.ramp("brass"), BO = F2.ramp("bone"), FI = F2.ramp("fire"), SO = F2.ramp("soil"), KP = F2.ramp("kapa");
    const st = e.state, u = e.st || 0, mv = G.mv;
    // head pitch: low in the charge, tossed up in the gore, raised in the stamp
    let pitch = 0.05, lift = 0, crouch = 0;
    if (st === "windCharge") { pitch = 0.32; crouch = 3; } else if (st === "charge") { pitch = 0.4; crouch = 2; }
    else if (st === "windGore") { pitch = 0.45; crouch = 2; } else if (st === "gore") { pitch = 0.45 - Math.sin(Math.min(1, u / 0.22) * Math.PI) * 1.25; }
    else if (st === "windStamp") { lift = Math.min(1, u / 0.5) * 12; pitch = -0.4; } else if (st === "dazed") { pitch = 0.2 + Math.sin(t * 7) * 0.15; }
    const X = (x) => BFX + x, Y = (y) => BFY + y - crouch;
    // the body tilts back when it rears
    const tilt = lift / 30, rot = (x, y) => [x * Math.cos(tilt) + y * Math.sin(tilt), -x * Math.sin(tilt) + y * Math.cos(tilt)];
    const P = (x, y) => { const [a, b2] = rot(x, y); return [X(a), Y(b2)]; };
    // legs: pistons, a wave gait; the forelegs paw in the wind-up, rise in the stamp
    const legs = [];
    for (let i = 0; i < 4; i++) {
      const front = i < 2, near = i % 2 === 1, hipX = front ? 14 : -18, hip = P(hipX + (near ? 2 : -2), -22);
      const p = ((G.ph / Math.PI + (i === 0 || i === 3 ? 0 : 1)) % 2 + 2) % 2;
      let sx = 0, ly = 0; if (p < 1) sx = 6 * mv * (1 - 2 * p); else { const q = p - 1; sx = 6 * mv * (-1 + 2 * q); ly = Math.sin(Math.PI * q) * 5 * mv; }
      if (st === "windCharge" && front && near) { sx = Math.sin(t * 16) * 5; ly = Math.max(0, Math.sin(t * 16)) * 5; }
      if (lift > 0 && front) { sx = 6; ly = lift + 6; }
      const fx = X(hipX + sx + (near ? 2 : -2)), fy = BFY - ly - (near ? 0 : 2);
      legs.push({ near, hip, knee: [ (hip[0] + fx) / 2 + (front ? 3 : -3), (hip[1] + fy) / 2 + 1], foot: [fx, fy] });
    }
    const leg = (L) => {
      F2.limb(B, [L.hip, L.knee], [5, 3.6], OB, L.near ? 3 : 2);
      F2.limb(B, [L.knee, L.foot], [3, 2.6], OB, L.near ? 3 : 2);
      F2.ell(B, L.knee[0], L.knee[1], 2.6, 2.6, BR, L.near ? 4 : 3);                                       // the knee's bronze joint
      F2.cap(B, L.foot[0] - 3, L.foot[1] - 1, L.foot[0] + 3, L.foot[1] - 1, 2, 2, BO, 1);                 // the hoof, cloven
      F2.put(B, L.foot[0], L.foot[1] - 2, F2.INK);
    };
    for (const L of legs) if (!L.near) leg(L);
    // the stacks on its rump, smoke pouring out of them (the smoke itself is particles)
    for (const [sxp, h] of [[-22, 16], [-14, 20]]) { const [bx, by] = P(sxp, -40); F2.cap(B, bx, by, bx - 2, by - h, 3, 3.2, OB, 2); F2.ell(B, bx - 2, by - h, 4.2, 2, BR, 4); F2.ell(B, bx - 2, by - h, 2.4, 1, OB, 0, { ink: false, flat: true }); }
    // the body: a barrel of iron, the shoulders a great plated hump
    { const [cx, cy] = P(-4, -30); F2.ell(B, cx, cy, 27, 15, OB, 3); }
    { const [cx, cy] = P(12, -36); F2.ell(B, cx, cy, 15, 14, OB, 4); }
    // armour plates: overlapping bands across its back, each edged in bronze and riveted, rust weeping under
    for (let k = 0; k < 6; k++) {
      const px = -24 + k * 8;
      for (let yy = -46; yy < -20; yy++) {
        const [qx, qy] = P(px, yy), edge = Math.abs(yy + 33 - Math.sin(k) * 2) > 12 - Math.abs(px - 6) * 0.15;
        if (edge) continue;
        if (F2.get(B, qx, qy)) { F2.put(B, qx, qy, yy < -40 ? BR[4] : BR[2]); F2.put(B, qx + 1, qy, OB[1]); }
        if ((yy + 3) % 7 === 0) F2.put(B, qx - 1, qy, BR[5]);                                               // rivets
        if ((yy + 3) % 7 === 0 && k % 2) for (let r = 1; r < 5; r++) if (F2.get(B, qx - 1, qy + r)) F2.put(B, qx - 1, qy + r, r < 3 ? SO[3] : KP[1]);   // rust running
      }
    }
    // the spine: a row of jagged blades from the shoulders to the rump
    for (let k = 0; k < 7; k++) {
      const bx = 20 - k * 6.5, h = 10 - Math.abs(k - 1.5) * 1.1 + Math.sin(t * 2 + k) * 0.4, [b0x, b0y] = P(bx - 3, -44 + Math.abs(k - 1.5) * 1.2), [b1x, b1y] = P(bx + 3, -44 + Math.abs(k - 1.5) * 1.2), [tx, ty] = P(bx - 4, -44 - h);
      F2.poly(B, [[b0x, b0y], [tx, ty], [b1x, b1y]], OB[5], F2.INK); F2.line(B, b0x + 1, b0y - 1, tx, ty + 1, OB[6]);
    }
    for (const L of legs) if (L.near) leg(L);
    // the head: low and heavy, a brow plate, the snout's disc, the furnace jaw
    const neck = P(24, -30), ca = Math.cos(pitch), sa = Math.sin(pitch), H = (x, y) => [neck[0] + x * ca - y * sa, neck[1] + x * sa + y * ca];
    { const [hx, hy] = H(8, 2); F2.ell(B, hx, hy, 12, 10, OB, 3); }
    { const [hx, hy] = H(18, 6); F2.ell(B, hx, hy, 6, 6.4, OB, 4); const [nx, ny] = H(23, 6); F2.ell(B, nx, ny, 2.6, 4, BR, 3); F2.put(B, nx, ny - 1, OB[0]); F2.put(B, nx, ny + 2, OB[0]); }
    // the brow: a heavy angled plate over the eyes
    { const a = H(0, -6), b2 = H(16, -4), c2 = H(14, 0), d2 = H(-2, -1); F2.poly(B, [a, b2, c2, d2], BR[3], F2.INK); F2.line(B, a[0], a[1], b2[0], b2[1], BR[5]); }
    // the eye: a slot of fire under the brow (two, the far one dimmer)
    const hot = st === "windCharge" || st === "charge" || st === "windGore" || st === "gore";
    for (const [ex, ey, k] of [[10, 0, 1], [6, -1, 0]]) { const [qx, qy] = H(ex, ey); F2.rect(B, qx - 1, qy, 3, 1, hot && Math.sin(t * 30) > 0 ? FI[4] : FI[k ? 3 : 2]); }
    // the jaw: a grille of iron bars, the furnace glowing between them
    { const a = H(4, 6), b2 = H(16, 9), c2 = H(14, 15), d2 = H(2, 12); F2.poly(B, [a, b2, c2, d2], FI[2], F2.INK); for (let k = 0; k < 4; k++) { const [g0x, g0y] = H(5 + k * 3, 6), [g1x, g1y] = H(4 + k * 3, 13); F2.line(B, g0x, g0y, g1x, g1y, OB[1]); } const [fx, fy] = H(9, 10); F2.put(B, fx, fy, FI[4]); }
    // the ear: a jagged iron flap laid back
    { const a = H(-2, -6), b2 = H(-10, -12), c2 = H(-4, -2); F2.poly(B, [a, b2, c2], OB[4], F2.INK); }
    // the tusks: long, curving up and forward, yellowed ivory going dark at the root; a smaller pair below
    for (const [len, off, w] of [[1, 0, 2.6], [0.6, 3, 1.8]]) {
      const r0 = H(14, 9 + off), r1 = H(22 + 6 * len, 8 + off - 4 * len), r2 = H(26 + 10 * len, 1 + off - 10 * len);
      F2.limb(B, [r0, r1, r2], [w, w * 0.75, 0.6], BO, 4);
      F2.put(B, r2[0], r2[1], BO[5]);
    }
    // chains hanging from its neck
    for (let k = 0; k < 6; k++) { const [cx, cy] = H(-4 + k * 1.2, 10 + k * 2.4 + Math.sin(t * 6 + k) * 0.8); F2.put(B, cx, cy, k % 2 ? BR[4] : OB[4]); F2.put(B, cx + 1, cy, F2.INK); }
    // its back plates catching the light
    const [hx0, hy0] = P(6, -48); F2.put(B, hx0, hy0, OB[6]);
    return { eye: H(10, 0), snout: H(24, 6), stacks: [P(-24, -58), P(-16, -62)] };
  }
  E.DRAW.puaa = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, st = e.state, f = e.face || 1, B = e._fb || (e._fb = F2.buf(BW, BH)), dt = F2.dtOf(e, t), G = F2.gait(e, dt, 16);
    F2.shadow(ctx, x, y, 28, 6);
    let pts = null;
    F2.figure(e, ctx, x, y, B, BFX, BFY, f, fl, (B2) => { pts = paintBoar(e, B2, t, G); });
    if (!pts) pts = e._bp || { eye: [BFX + 34, BFY - 30], snout: [BFX + 48, BFY - 22], stacks: [[BFX - 24, BFY - 58], [BFX - 16, BFY - 62]] };
    e._bp = pts;
    const W = (p) => [x + (f > 0 ? p[0] - BFX : BFX - p[0]), y + p[1] - BFY];
    const [ex, ey] = W(pts.eye), hot = st === "windCharge" || st === "charge" || st === "windGore" || st === "gore";
    if (g) { L0.glow(g, ex, ey, hot ? 18 : 10, "255,80,30", hot ? 0.6 : 0.35); const [jx, jy] = W([pts.eye[0] + 2, pts.eye[1] + 10]); L0.glow(g, jx, jy, 16, "255,120,40", 0.35); }
    // smoke from the stacks, thick when it means to charge; steam snorted from its snout in the wind-up
    for (const sp of pts.stacks) { const [sx2, sy2] = W(sp); if (Math.random() < (hot ? 0.5 : 0.12)) Combat.addPart({ x: sx2 + ox, y: sy2 + oy, vx: rnd(-8, 8) - f * 12, vy: rnd(-40, -20), g: -20, life: rnd(0.6, 1.1), col: Math.random() < 0.5 ? "#2a2428" : "#4a4046", size: 2, kind: "smoke" }); if (hot && Math.random() < 0.2) Combat.addPart({ x: sx2 + ox, y: sy2 + oy, vx: rnd(-20, 20), vy: rnd(-70, -40), g: 120, life: 0.5, col: "#ffb040", size: 1, kind: "ember", glow: true }); }
    if (st === "windCharge" && Math.random() < 0.5) { const [nx, ny] = W(pts.snout); Combat.addPart({ x: nx + ox, y: ny + oy, vx: f * rnd(20, 50), vy: rnd(-10, 10), g: -10, life: 0.4, col: "#e8ecf0", size: 2, kind: "smoke" }); }
    if (st === "charge" && Math.random() < 0.6) Combat.addPart({ x: e.x + rnd(-14, 14), y: e.y, vx: rnd(-30, 30), vy: rnd(-60, -20), g: 200, life: 0.3, col: "#fff2b0", size: 1, kind: "ember", glow: true });
    // the gore's arc: the tusks ripping upward
    if (st === "gore" && e.st < 0.2) { const k = e.st / 0.2; for (let j = 0; j < 16; j++) { const ff = j / 15; if (ff > k) break; const a = -0.2 - ff * 2.2, R = 26; const px = x + f * (24 + Math.cos(a) * R * 0.6), py = y - 24 + Math.sin(a) * R; ctx.fillStyle = k - ff < 0.2 ? "#ffffff" : "#f2e2b8"; ctx.fillRect(Math.round(px), Math.round(py), 2, 2); } }
    if ((e.steam || 0) > 0.1) for (let k = 0; k < 6; k++) { const a = t * 5 + k; ctx.globalAlpha = e.steam * 0.6; ctx.fillStyle = "#eef2f6"; ctx.fillRect(Math.round(x + Math.cos(a) * 22), Math.round(y - 24 + Math.sin(a) * 8 - (t * 30 + k * 7) % 14), 2, 2); ctx.globalAlpha = 1; }
    if (st === "windCharge" || st === "windGore" || st === "windStamp" || st === "windVent") telegraph(ctx, x, y - 64, t);
  };
  E.NET.puaa = { ser: (q, o) => { o.stm = r2(q.steam); }, app: (e, o) => { e.steam = o.stm; } };

  // ================================================================== ʻANĀʻANĀ, drawn from the user's art
  let DOC = null;
  function doctor() {
    if (DOC) return DOC;
    const S = art("doctor"), W = art("skullstaff");
    // the staff's hand-hold: the darkest band a third of the way down it
    const grip = [W.w / 2, Math.round(W.h * 0.52)];
    const frames = L0.rotFrames(W.img, 0, 0, W.w, W.h, grip[0], grip[1], 64);
    return (DOC = { S, W, frames, grip, len: grip[1], hand: [42, 40] });
  }
  // the staff's angle (facing right; -PI/2 = upright) and its lift, for each of his states
  function staffPose(e, t) {
    const st = e.state, u = e.st || 0, sw = Math.sin(t * 1.6 + (e.seed || 0)) * 0.05;
    switch (st) {
      case "c0": return { a: -2.5, lift: 4, sx: 1.06, sy: 0.95 };
      case "s1": { const k = sm(u / 0.12); return { a: -2.5 + 3.2 * k, lift: 2, sx: 0.94, sy: 1.06, smear: [-2.5, 0.7, k] }; }
      case "s2": { const k = sm(u / 0.12); return { a: 0.7 - 3.0 * k, lift: 2, sx: 0.94, sy: 1.06, smear: [0.7, -2.3, k] }; }
      case "s3": { const k = sm(u / 0.1); return { a: 0, out: 4 + 10 * k, lift: -2, sx: 1.1, sy: 0.92 }; }
      case "c4": case "strikeWind": return { a: -Math.PI / 2 - 0.7, lift: 12, sx: 0.95, sy: 1.1 };
      case "slam": { const w = Math.max(0, 1 - u / 0.3); return { a: 1.15, lift: -4, sx: 1 + 0.12 * w, sy: 1 - 0.14 * w }; }
      case "windSpikes": return { a: -Math.PI / 2, lift: 10 + Math.sin(t * 20), sx: 0.97, sy: 1.06, glow: 1 };
      case "plant": return { a: -Math.PI / 2, lift: -10, sx: 1.06, sy: 0.94, glow: 0.6 };
      case "twirl": case "release": return { a: e.spin || 0, lift: 14, sx: 1, sy: 1.04, glow: 1, spin: 1 };
      case "windRain": case "windLances": case "windTide": return { a: -Math.PI / 2 + Math.sin(t * 14) * 0.08, lift: 16, sx: 0.95, sy: 1.1, glow: 1, blood: 1 };
      case "moon": return { a: -Math.PI / 2, lift: 18, glow: 1, blood: 1 };
      case "windHex": case "summon": case "split": case "windSkulls": return { a: -Math.PI / 2 + Math.sin(t * 10) * 0.12, lift: 14, sx: 0.96, sy: 1.08, glow: 1 };
      case "skulls": return { a: -Math.PI / 2 + 0.3, lift: 10, glow: 1 };
      case "prayer": return { a: -Math.PI / 2 + Math.sin(t * 2) * 0.2, lift: 16, glow: 1 };
      case "spent": return { a: 1.35, lift: -6, sx: 1.04, sy: 0.92 };
      default: return { a: -Math.PI / 2 + 0.15 + sw, lift: 0 };
    }
  }
  const drawDoctor = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 0, f = e.face || 1, D = doctor(), S = D.S, M = motion(e, t);
    if (e.state === "gone") { if (g) L0.glow(g, x, y - 20, 24, "170,120,230", 0.3); return; }
    const P = staffPose(e, t);
    F2.shadow(ctx, x, y, 12 - z * 0.15, 3, 0.34);
    const fade = e.state === "vanish" ? Math.max(0, 1 - e.st / 0.25) : 1;
    if (e.shade) ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 9 + e.seed);
    if (fade < 1) ctx.globalAlpha *= fade;
    const bob = (M.mv ? Math.abs(Math.sin(M.ph)) * 1.6 * M.mv : Math.sin(t * 2.2 + (e.seed || 0)) * 0.6) + z;
    const o = { mir: f, sx: P.sx || 1, sy: P.sy || 1, bob, step: M.mv ? Math.sin(M.ph) : 0, legs: 4, hemY: Math.floor(S.h * 0.6), topY: Math.floor(S.h * 0.2), sway: Math.sin(t * 2 + (e.seed || 0)) * 1 + M.mv * Math.sin(M.ph) * 2 - M.spring * 0.5, spring: M.spring, fl };
    // the staff behind him when it is swung back over his shoulder
    const [hx, hy] = spot(S, x, y, D.hand[0], D.hand[1], o), gx = hx, gy = hy - (P.lift || 0);
    const a = f > 0 ? P.a : Math.PI - P.a, th = a + Math.PI / 2, k = ((Math.round((th / TAU) * D.frames.n) % D.frames.n) + D.frames.n) % D.frames.n, img = fl ? L0.tinted(D.frames.frames[k]) : D.frames.frames[k];
    const out = P.out || 0, behind = Math.sin(P.a) < -0.6 && Math.cos(P.a) < 0;
    const drawStaff = () => ctx.drawImage(img, Math.round(gx + Math.cos(a) * out - D.frames.R), Math.round(gy + Math.sin(a) * out - D.frames.R));
    if (behind) drawStaff();
    body(ctx, S, x, y, o);
    if (!behind) drawStaff();
    ctx.globalAlpha = 1;
    // the blue stone at the staff's head burns when he works his magic
    const tipx = gx + Math.cos(a) * (D.len + out), tipy = gy + Math.sin(a) * (D.len + out);
    if (P.glow && g) { L0.glow(g, tipx, tipy, 22 + Math.sin(t * 8) * 4, "120,200,255", 0.4 * P.glow); L0.glow(g, tipx, tipy, 34, "170,120,230", 0.25 * P.glow); }
    if (P.glow) for (let j = 0; j < 6; j++) { const ph = (t * 1.6 + j / 6) % 1, aa = j * 1.05 + t * 3; ctx.fillStyle = j % 2 ? "#bfe8ff" : "#c4a0ec"; ctx.fillRect(Math.round(tipx + Math.cos(aa) * 12 * (1 - ph)), Math.round(tipy + Math.sin(aa) * 9 * (1 - ph)), 1, 1); }
    // the swing's smear: a crescent of violet and bone-white along the staff head's arc
    if (P.smear) {
      const [a0, a1, kk] = P.smear, R = D.len + 2;
      for (let j = 0; j < 22; j++) { const ff = j / 21; if (ff > kk) break; const aa0 = a0 + (a1 - a0) * ff, aw = f > 0 ? aa0 : Math.PI - aa0, fade2 = 1 - (kk - ff) * 2.2; if (fade2 <= 0) continue; ctx.globalAlpha = fade2; for (let w = 0; w < 3; w++) { ctx.fillStyle = w === 0 ? "#ffffff" : w === 1 ? "#c4a0ec" : "#4e247a"; ctx.fillRect(Math.round(gx + Math.cos(aw) * (R - w * 2)), Math.round(gy + Math.sin(aw) * (R - w * 2)), 2, 2); } }
      ctx.globalAlpha = 1;
      if (g) L0.glow(g, tipx, tipy, 24, "190,140,255", 0.35);
    }
    if (e.state === "c0" || e.state === "c4" || e.state === "strikeWind" || e.state === "windSpikes" || e.state === "twirl" || e.state === "windHex" || e.state === "summon" || e.state === "windSkulls" || e.state === "windRain" || e.state === "windLances" || e.state === "windTide") telegraph(ctx, x, y - z - S.h - 12, t);
    // blood magic: the staff's stone turns red, blood beads off it; the moon of the last stage over him
    if (P.blood) { for (let j = 0; j < 5; j++) { const ph = (t * 1.3 + j / 5) % 1; ctx.fillStyle = j % 2 ? "#d0202e" : "#ff5a5a"; ctx.fillRect(Math.round(tipx + Math.sin(j * 2.1) * 4), Math.round(tipy + ph * 26), 1, 2); } if (g) L0.glow(g, tipx, tipy, 30, "255,40,50", 0.5); }
    if (e.state === "moon") {
      const mx = x, my = y - z - S.h - 30, mr = 13 + Math.sin(t * 6) * 1.5, k = Math.min(1, (e.st || 0) / 0.8);
      for (let yy = -mr; yy <= mr; yy++) for (let xx = -mr; xx <= mr; xx++) { const q = Math.hypot(xx, yy) / mr; if (q > k) continue; const lit = (-xx - yy) / mr; ctx.fillStyle = q > 0.9 ? "#5e0410" : lit > 0.6 ? "#ff8a80" : lit > 0.1 ? "#d0202e" : "#9a0c1c"; if (K.hash2(Math.round(xx + 20), Math.round(yy + 20), 4) > 0.86 && q < 0.8) ctx.fillStyle = "#5e0410"; ctx.fillRect(Math.round(mx + xx), Math.round(my + yy), 1, 1); }
      if (g) { L0.glow(g, mx, my, 70, "255,30,40", 0.6 * k); L0.glow(g, mx, my, 28, "255,160,150", 0.4 * k); }
    }
    if (e.state === "strikeWind") { ctx.strokeStyle = "rgba(214,170,246,0.9)"; ctx.beginPath(); ctx.ellipse(Math.round(x) + 0.5, Math.round(y) + 0.5, 28 - e.st * 30, 10 - e.st * 10, 0, 0, TAU); ctx.stroke(); }
    if (e.state === "spent") for (let j = 0; j < 3; j++) { const aa = t * 6 + j * 2.1; ctx.fillStyle = "#f6e2ff"; ctx.fillRect(Math.round(x + Math.cos(aa) * 10), Math.round(y - S.h + 4 + Math.sin(aa) * 3), 2, 2); }
    if (e.drainT && Combat.clock - e.drainT < 0.4 && g) L0.glow(g, x, y - z - 30, 30, "240,90,140", 0.5 * (1 - (Combat.clock - e.drainT) / 0.4));
  };
  void drawDoctor;   // (the old look from the user's sprite; ʻAnāʻanā is painted in js/sorcerer.js now)
  E.lib.templeArt = art;
})();
