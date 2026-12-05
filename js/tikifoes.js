// The creatures of the Hall of Tikis (the third secret level), worked through docs/CREATURE_PROCESS.md.
//   astrasentinel, astrakahuli - the clockwork kiʻi and the giant tree snails after the star's light touched
//                them: their colours drained into the night (violet, void), stars glittering on them, faster
//   masked     - THE MASKED ONE: a tall thin shape in a ragged black cloak, wearing a carved wooden tiki mask with
//                a grin too wide for it. It only moves when no one is looking at it: face it and it stands still
//                (the mask's eyes burn); turn away and it is suddenly much closer. Up close it cuts, and is gone
//                into the dark again
//   abomination - THE ABOMINATION, the anomaly at the heart of the hall: a tall black human shape, too long in
//                the limb, its whole body opening into mouths (chest, arms, thighs, a vertical mouth where a face
//                should be). The mouths scream in rings, spit black bile, its arms stretch to seize you; it sinks
//                into the floor and rises under you; past half, mouths open in the floor itself
//   umbra      - the Eclipse Herald, redrawn: an alien of the sky's turning, a slender floating body, its head a
//                disc split down the middle (the sun's face, gold and rayed; the moon's, a silver crescent), an
//                eclipse burning in its chest, its legs trailing away as ribbons of light
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, VX = window.VFX, TAU = Math.PI * 2;
  const { rnd, telegraph, angDiff, tryMove } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const hitAny = (...a) => E.lib4.hitAny(...a);
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const H2 = K.hash2, sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const me = () => window.__G && __G.player;
  const line = (ctx, x0, y0, x1, y1, w, col) => { const L = Math.max(1, Math.hypot(x1 - x0, y1 - y0)); ctx.fillStyle = col; for (let s = 0; s <= L; s += 1) ctx.fillRect(Math.round(x0 + (x1 - x0) * s / L - w / 2), Math.round(y0 + (y1 - y0) * s / L - w / 2), w, w); };
  const shadow = (ctx, x, y, rx, ry, a) => { ctx.fillStyle = `rgba(4,2,8,${a || 0.4})`; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, TAU); ctx.fill(); };

  // ================================================================== the mutated clockwork and snails
  E.ALIAS.astrasentinel = { base: "sentinel", hp: 1.8, setup: (e) => { e.mutant = 1; e.spdMul = 1.3; } };
  E.ALIAS.astrakahuli = { base: "kahuli", hp: 1.8, setup: (e) => { e.mutant = 1; e.spdMul = 1.3; } };
  for (const base of ["sentinel", "kahuli"]) {
    const ai0 = AI[base]; if (ai0) AI[base] = function (e, dt, ...rest) { return ai0.call(this, e, dt * (e.spdMul || 1), ...rest); };
    // drawn as themselves into a buffer, then the night poured over them: violet, and stars that glitter
    const d0 = E.DRAW[base]; if (!d0) continue;
    const S2 = 220, [buf, bx] = K.canvas(S2, S2);
    E.DRAW[base] = function (e, ctx, ox, oy, t, g, introY, fl) {
      if (!e.mutant) return d0.call(this, e, ctx, ox, oy, t, g, introY, fl);
      bx.globalCompositeOperation = "source-over"; bx.clearRect(0, 0, S2, S2);
      const cx = e.x - ox, cy = e.y - oy; d0.call(this, e, bx, e.x - S2 / 2, e.y - S2 * 0.75, t, null, introY, fl);
      if (!fl) {
        bx.globalCompositeOperation = "source-atop"; bx.fillStyle = "rgba(60,30,150,0.62)"; bx.fillRect(0, 0, S2, S2);
        for (let k = 0; k < 26; k++) { const sx = H2(k, e.id, 3) * S2, sy = H2(k, e.id, 4) * S2, tw = Math.sin(t * 5 + k * 1.7); if (tw > 0.2) { bx.fillStyle = tw > 0.8 ? "#ffffff" : "#c8b8ff"; bx.fillRect(Math.round(sx), Math.round(sy), 1, 1); } }
        bx.globalCompositeOperation = "source-over";
      }
      ctx.drawImage(buf, Math.round(cx - S2 / 2), Math.round(cy - S2 * 0.75));
      if (g) L0.glow(g, cx, cy - 20, 50, "150,120,255", 0.4);
    };
  }

  // ================================================================== THE MASKED ONE
  ST.masked = { hp: 230, r: 9, mat: "flesh", kb: 20, noStun: true, barY: 62, colors: ["#e8e0d0", "#1a1014", "#ff5a3a"] };
  E.SETUP.masked = (e) => { e.cd = 1; e.hitSet = {}; e.watched = 0; e.tilt = 0; e.hop = 0; e.glowSight = 40; };
  // is anyone looking at it? (facing toward it, and near enough to see it)
  const facing = (q) => (q.dir === "left" ? [-1, 0] : q.dir === "up" ? [0, -1] : q.dir === "down" ? [0, 1] : [1, 0]);
  function watched(e) { for (const q of E.alive || []) { if (q.dead) continue; const dx = e.x - q.x, dy = e.y - q.y, d = Math.hypot(dx, dy); if (d > 300) continue; const [fx, fy] = facing(q); if ((dx * fx + dy * fy) / (d || 1) > 0.35) return true; } return false; }
  AI.masked = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = false; e.alerted = true;
    const w = watched(e); e.watched = w ? Math.min(1, e.watched + dt * 6) : Math.max(0, e.watched - dt * 6);
    if (st === "cut") { if (u > 0.25 && !e.cutDone) { e.cutDone = 1; hitAny(e, e.x + Math.cos(e.aim) * 16, e.y + Math.sin(e.aim) * 12 - 16, 18, 2, e.hitSet, "claw"); L.fx.push({ kind: "voidslash", x: e.x, y: e.y - 20, x2: e.aim, t: 0, dur: 0.3 }); sfx(api, "slash"); } if (u > 0.5) { e.cutDone = 0; e.state = "gone"; e.st = 0; } return; }
    if (st === "gone") {
      // back into the dark: somewhere behind you, out of sight
      if (u > 0.3 && !e.moved) { e.moved = 1; for (let k = 0; k < 24; k++) { const a = Math.random() * TAU, r = 170 + Math.random() * 90, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (!Level.solidAt(x, y) && Level.walkable(x, y)) { e.x = x; e.y = y; break; } } }
      if (u > 0.9) { e.moved = 0; e.state = "stalk"; e.st = 0; e.cd = 1.2; } return;
    }
    if (w) { e.state = "still"; e.tilt += (Math.sin(t * 0.7 + e.seed) * 0.35 - e.tilt) * Math.min(1, dt * 2); return; }   // looked at: it stands like a carving
    e.state = "stalk"; e.tilt *= 0.9;
    // unwatched: it closes in, in sudden hops
    e.hop -= dt; if (e.hop <= 0) { e.hop = 0.12; const step = Math.min(d - 18, 34); if (step > 0) { tryMove(e, Math.cos(toP) * step, Math.sin(toP) * step); sfx(api, "skitter"); } }
    if (d < 30 && e.cd <= 0) { e.state = "cut"; e.st = 0; e.aim = toP; e.hitSet = {}; }
    e.face = Math.cos(toP) >= 0 ? 1 : -1;
  };
  E.DRAW.masked = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), f = e.face || 1, tl = e.tilt || 0;
    if (e.state === "gone" && e.st > 0.25 && e.st < 0.85) return;
    shadow(ctx, x, y, 8, 3, 0.4);
    // the cloak: long, ragged at the hem, the body inside it too thin; arms hanging past the knees
    for (let yy = 0; yy < 46; yy++) { const w = yy < 12 ? 4 + yy * 0.2 : 6.4 - (yy - 12) * 0.05, rag = yy < 4 ? Math.round(Math.sin(e.x * 0.3 + yy * 3) * 2) : 0; for (let xx = -w; xx <= w; xx++) { if (yy < 4 && H2(xx + 9, yy, 7) > 0.6) continue; ctx.fillStyle = fl ? "#fff" : xx < -w + 2 ? "#2a2028" : (xx + yy) % 5 === 0 ? "#120c10" : "#1a1216"; ctx.fillRect(Math.round(x + xx + rag), y - yy, 1, 1); } }
    for (const s of [-1, 1]) { line(ctx, x + s * 6, y - 38, x + s * 8 + (e.state === "cut" && s === f ? f * 12 : 0), y - (e.state === "cut" && s === f ? 26 : 12), 1, fl ? "#fff" : "#d8d0c0"); for (let k = 0; k < 3; k++) line(ctx, x + s * 8 + (e.state === "cut" && s === f ? f * 12 : 0), y - (e.state === "cut" && s === f ? 26 : 12), x + s * (8 + k) + (e.state === "cut" && s === f ? f * 16 : 0), y - (e.state === "cut" && s === f ? 22 : 6) + k, 1, "#c8c0b0"); }
    // the head, tilted; the mask: pale carved wood, brows heavy, the grin far too wide, eyes burning when watched
    ctx.save(); ctx.translate(x, y - 54); ctx.rotate(tl);
    ctx.fillStyle = fl ? "#fff" : "#d8c8a8"; ctx.fillRect(-6, -8, 12, 16); ctx.fillStyle = "#b8a888"; ctx.fillRect(-6, -8, 2, 16); ctx.fillStyle = "#8a7a5a"; ctx.fillRect(-6, -9, 12, 2);
    ctx.fillStyle = "#3a2a1a"; ctx.fillRect(-5, -4, 4, 1); ctx.fillRect(1, -4, 4, 1);
    const eye = e.watched > 0.5 ? (Math.sin(t * 20) > 0 ? "#ff5a3a" : "#ffb04a") : "#0a0606"; ctx.fillStyle = eye; ctx.fillRect(-4, -2, 2, 2); ctx.fillRect(2, -2, 2, 2);
    ctx.fillStyle = "#1a0a0a"; ctx.fillRect(-6, 3, 12, 3); ctx.fillStyle = "#f0e8d8"; for (let k = -6; k < 6; k += 2) { ctx.fillRect(k, 3, 1, 1); ctx.fillRect(k + 1, 5, 1, 1); }
    ctx.restore();
    if (g && e.watched > 0.5) L0.glow(g, x, y - 56, 14, "255,90,58", 0.6);
  };
  E.NET.masked = { ser: (q, o) => { o.wt = r2(q.watched); o.tl = r2(q.tilt); }, app: (e, o) => { e.watched = o.wt; e.tilt = o.tl; } };

  // ================================================================== THE ABOMINATION
  ST.abomination = { hp: 3200, r: 16, mat: "flesh", kb: 0, noStun: true, boss: true, big: 30, name: "THE ABOMINATION", frameTop: 120, colors: ["#1a0a14", "#ff3a4a", "#f0e8d8"] };
  const MOUTHS = [[0, -84, 1.4, 1], [-4, -62, 1, 0], [5, -54, 1, 0], [-2, -44, 1.2, 0], [-13, -60, 0.8, 0], [13, -58, 0.8, 0], [-15, -44, 0.7, 0], [15, -42, 0.7, 0], [-5, -22, 0.8, 0], [5, -16, 0.8, 0]];
  E.SETUP.abomination = (e) => { e.cd = 2; e.hitSet = {}; e.open = MOUTHS.map(() => 0); e.gait = 0; e.sink = 0; e.phase = 1; e.armR = 0; };
  AI.abomination = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x), p2 = e.phase >= 2; e.cd -= dt; e.moving = false;
    for (let k = 0; k < e.open.length; k++) e.open[k] = Math.max(0, e.open[k] - dt * 1.5) + (Math.random() < dt * 0.6 ? 0.4 : 0);
    if (e.phase === 1 && e.hp < e.max * 0.5) { e.phase = 2; e.state = "chorusW"; e.st = 0; L.banner = { title: "THE MOUTHS OPEN IN THE FLOOR", sub: "Nowhere is safe to stand long", t0: t }; }
    e.untouchable = e.sink > 0.6;
    if (st === "idle" || st === "lurch") {
      e.state = "lurch"; if (d > 60) { e.moving = tryMove(e, Math.cos(toP) * 46 * dt, Math.sin(toP) * 46 * dt); if (e.moving) e.gait += dt * 5; }
      if (e.cd <= 0) { e.st = 0; e.aim = toP; e.hitSet = {}; const r = Math.random(); if (r < 0.25) { e.state = "chorusW"; sfx(api, "inhale"); } else if (r < 0.5) { e.state = "spit"; } else if (r < 0.7) { e.state = "reachW"; sfx(api, "growl"); } else if (r < 0.85 || !p2) { e.state = "sink"; sfx(api, "splash"); } else { e.state = "floorW"; sfx(api, "chant"); } }
    } else if (st === "chorusW") { for (let k = 0; k < e.open.length; k++) e.open[k] = Math.min(1, e.open[k] + dt * 2); if (u > 0.8) { e.state = "chorus"; e.st = 0; e.n = 0; } }
    else if (st === "chorus") {
      // every mouth screams: three rings of it rolling out
      for (let k = 0; k < e.open.length; k++) e.open[k] = 1;
      if (u > e.n * 0.45 && e.n < 3) { e.n++; L.fx.push({ kind: "scream", x: e.x, y: e.y - 40, t: 0, dur: 1, R: 170, dmg: 1 }); sfx(api, "scream"); Combat.shake = Math.min(1, Combat.shake + 0.25); }
      if (u > 1.6) { e.state = "lurch"; e.st = 0; e.cd = rnd(1.4, 2); }
    } else if (st === "spit") {
      e.sp = (e.sp || 0) - dt; if (e.sp <= 0 && u < 1.6) { e.sp = 0.16; const k = (Math.random() * MOUTHS.length) | 0, m = MOUTHS[k]; e.open[k] = 1; const mx = e.x + m[0] * (e.face || 1), my = e.y + m[1], a = Math.atan2(P.y - 8 - my, P.x - mx) + rnd(-0.25, 0.25); L.shots.push({ kind: "bile", x: mx, y: my, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, t: 0, life: 2, r: 5, dmg: 1 }); }
      if (u > 1.8) { e.state = "lurch"; e.st = 0; e.cd = rnd(1.2, 1.8); }
    } else if (st === "reachW") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 3); if (u > 0.6) { e.state = "reach"; e.st = 0; e.held = null; } }
    else if (st === "reach") {
      // its arm stretches out, impossibly long, and closes on whatever it finds
      const out = u < 0.3 ? u / 0.3 : Math.max(0, 1 - (u - 0.6) / 0.4); e.armR = 220 * sm(out);
      const hx = e.x + Math.cos(e.aim) * e.armR, hy = e.y - 50 + Math.sin(e.aim) * e.armR * 0.8;
      if (!e.held && u < 0.45) for (const q of E.alive || []) if (Math.hypot(q.x - hx, q.y - 10 - hy) < 18) { e.held = q; q._api.hurt(1, hx, hy, "claw"); sfx(api, "grab"); break; }
      if (e.held && e.held === me() && !e.held.rolling) { e.held.x += (hx - e.held.x) * Math.min(1, dt * 12); e.held.y += (hy + 10 - e.held.y) * Math.min(1, dt * 12); }
      if (u > 1) { if (e.held && Math.hypot(e.held.x - e.x, e.held.y - e.y) < 50) { e.held._api.hurt(2, e.x, e.y, "bite"); e.open[0] = 1; sfx(api, "bite"); } e.held = null; e.armR = 0; e.state = "lurch"; e.st = 0; e.cd = rnd(1.2, 1.8); }
    } else if (st === "sink") {
      e.sink = sm(u / 0.6);
      if (u > 0.8 && !e.moved) { e.moved = 1; e.mx = P.x; e.my = P.y; }
      if (e.moved && u < 1.6) { e.x += (e.mx - e.x) * Math.min(1, dt * 5); e.y += (e.my - e.y) * Math.min(1, dt * 5); }
      if (u > 1.6) { e.sink = Math.max(0, 1 - (u - 1.6) / 0.3); if (!e.rose) { e.rose = 1; L.fx.push({ kind: "phring", x: e.x, y: e.y, t: 0, dur: 0.6, R: 70, dmg: 2, gap: 0 }); Combat.shake = 0.6; sfx(api, "stone"); } }
      if (u > 2) { e.moved = 0; e.rose = 0; e.sink = 0; e.state = "lurch"; e.st = 0; e.cd = rnd(1, 1.6); }
    } else if (st === "floorW") { if (u > 0.4 && !e.fl) { e.fl = 1; for (const q of E.alive || []) for (let k = 0; k < 3; k++) { const x = q.x + rnd(-50, 50) * (k ? 1 : 0), y = q.y + rnd(-30, 30) * (k ? 1 : 0); if (!Level.solidAt(x, y)) L.fx.push({ kind: "floormouth", x, y, t: -0.9 - k * 0.3, dur: 0.9, R: 22, dmg: 2 }); } } if (u > 2) { e.fl = 0; e.state = "lurch"; e.st = 0; e.cd = rnd(1, 1.5); } }
    e.face = Math.cos(toP) >= 0 ? 1 : -1;
  };
  E.DRAW.abomination = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, f = e.face || 1, sk = e.sink || 0, sway = Math.sin(e.gait || 0) * 2;
    shadow(ctx, x, y, 20, 5, 0.55);
    ctx.save(); ctx.beginPath(); ctx.rect(x - 80, y - 200, 160, 200 + 1); ctx.clip(); ctx.translate(0, Math.round(sk * 100));
    // the body: black, too long, a faint violet rim where light catches it
    const col = fl ? "#fff" : "#08040a", rim = fl ? "#fff" : "#3a1a3a";
    const limb = (x0, y0, x1, y1, w) => { line(ctx, x0, y0, x1, y1, w, col); line(ctx, x0 - 1, y0, x1 - 1, y1, 1, rim); };
    limb(x - 6, y - 30, x - 9 + sway, y, 5); limb(x + 6, y - 30, x + 9 - sway, y, 5);
    for (let yy = 30; yy < 76; yy++) { const w = yy < 40 ? 7 + (yy - 30) * 0.2 : 9 + Math.sin((yy - 40) / 36 * Math.PI) * 4; ctx.fillStyle = col; ctx.fillRect(Math.round(x - w), Math.round(y - yy), Math.round(w * 2), 1); ctx.fillStyle = rim; ctx.fillRect(Math.round(x - w), Math.round(y - yy), 1, 1); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y - 84), 7, 10, 0, 0, TAU); ctx.fill();
    // the arms: long, hanging to the knees, or one stretched out reaching
    const sh = [[x - 12, y - 68], [x + 12, y - 68]];
    for (const [k, [sx, sy]] of sh.entries()) { const s = k ? 1 : -1; if (e.state === "reach" && s === f && e.armR > 0) { const hx = e.x - ox + Math.cos(e.aim) * e.armR, hy = e.y - oy - 50 + Math.sin(e.aim) * e.armR * 0.8; limb(sx, sy, hx, hy, 3); for (let j = 0; j < 5; j++) line(ctx, hx, hy, hx + Math.cos(e.aim + (j - 2) * 0.35) * 8, hy + Math.sin(e.aim + (j - 2) * 0.35) * 8, 1, col); } else limb(sx, sy, sx + s * 6, sy + 46 + sway * s, 3); }
    // the mouths: red lips, teeth, a dark throat; they open and close on their own
    for (const [k, m] of MOUTHS.entries()) {
      const o = Math.min(1, e.open[k] || 0), mx = x + m[0] * f, my = y + m[1], w = 5 * m[2] * (m[3] ? 0.7 : 1), h = (1 + o * 5) * m[2];
      if (m[3]) { ctx.fillStyle = "#8a0a1a"; ctx.fillRect(Math.round(mx - 2), Math.round(my - h * 1.4), 4, Math.round(h * 2.8)); ctx.fillStyle = "#1a0006"; ctx.fillRect(Math.round(mx - 1), Math.round(my - h * 1.2), 2, Math.round(h * 2.4)); ctx.fillStyle = "#f0e8d8"; for (let j = -h; j < h; j += 2) { ctx.fillRect(Math.round(mx - 2), Math.round(my + j), 1, 1); ctx.fillRect(Math.round(mx + 1), Math.round(my + j + 1), 1, 1); } continue; }
      ctx.fillStyle = "#a01428"; ctx.fillRect(Math.round(mx - w), Math.round(my - h / 2 - 1), Math.round(w * 2), Math.round(h + 2));
      ctx.fillStyle = "#1a0006"; ctx.fillRect(Math.round(mx - w + 1), Math.round(my - h / 2), Math.round(w * 2 - 2), Math.round(h));
      if (o > 0.2) { ctx.fillStyle = "#f0e8d8"; for (let j = -w + 1; j < w - 1; j += 2) { ctx.fillRect(Math.round(mx + j), Math.round(my - h / 2), 1, 1); ctx.fillRect(Math.round(mx + j + 1), Math.round(my + h / 2 - 1), 1, 1); } }
    }
    ctx.restore();
    if (sk > 0.1) { ctx.fillStyle = "#06020a"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), 22, 7, 0, 0, TAU); ctx.fill(); }
    if (g) L0.glow(g, x, y - 50, 70, "180,30,60", 0.25);
    if (["chorusW", "reachW", "floorW"].includes(e.state)) telegraph(ctx, x, y - 104, t);
  };
  E.SHOT_DRAW.bile = (ctx, s, x, y, t) => { ctx.fillStyle = "#0a0408"; ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6); ctx.fillStyle = "#5a1a3a"; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 3, 2, 1); for (let k = 1; k < 4; k++) { ctx.fillStyle = `rgba(20,4,12,${0.6 - k * 0.15})`; ctx.fillRect(Math.round(x - s.vx * k * 0.012) - 1, Math.round(y - s.vy * k * 0.012) - 1, 3, 3); } };
  // a ring of scream, dark red, distorting as it goes
  E.FX.scream = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key]) return; const R = r.R * (r.t / r.dur), d = Math.hypot(q.x - r.x, (q.y - 10 - r.y) / 0.7); if (Math.abs(d - R) < 12 && q._api.hurt(r.dmg, r.x, r.y, "wail")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy) { const u = r.t / r.dur, R = r.R * u; for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(${k ? 120 : 220},20,40,${0.6 * (1 - u)})`; ctx.lineWidth = 2 - k * 0.5; ctx.beginPath(); ctx.ellipse(Math.round(r.x - ox), Math.round(r.y - oy + 30), Math.max(1, R - k * 6), Math.max(1, (R - k * 6) * 0.7), 0, 0, TAU); ctx.stroke(); } ctx.lineWidth = 1; },
  };
  // a mouth in the floor: the stone softens and parts, then it snaps shut
  E.FX.floormouth = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.3 || r.t > 0.5) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.6) < r.R && q._api.hurt(r.dmg, r.x, r.y, "bite")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      const X = Math.round(r.x - ox), Y = Math.round(r.y - oy);
      if (r.t < 0) { const u = 1 + r.t / 0.9; ctx.fillStyle = `rgba(20,4,12,${0.2 + u * 0.4})`; ctx.beginPath(); ctx.ellipse(X, Y, r.R * u, r.R * 0.5 * u, 0, 0, TAU); ctx.fill(); return; }
      const open = r.t < 0.3 ? r.t / 0.3 : r.t < 0.45 ? 1 - (r.t - 0.3) / 0.15 : 0, h = r.R * 0.6 * open;
      ctx.fillStyle = "#a01428"; ctx.beginPath(); ctx.ellipse(X, Y, r.R, Math.max(1, h) + 2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#1a0006"; ctx.beginPath(); ctx.ellipse(X, Y, r.R - 2, Math.max(1, h), 0, 0, TAU); ctx.fill();
      ctx.fillStyle = "#f0e8d8"; for (let k = -r.R + 3; k < r.R - 3; k += 3) { ctx.fillRect(X + k, Math.round(Y - h), 1, 2); ctx.fillRect(X + k + 1, Math.round(Y + h - 2), 1, 2); }
    },
  };
  E.NET.abomination = { ser: (q, o) => { o.op = q.open.map(r2); o.sk = r2(q.sink); o.ar = r1(q.armR); o.am = r2(q.aim); o.ph = q.phase; }, app: (e, o) => { e.open = o.op; e.sink = o.sk; e.armR = o.ar; e.aim = o.am; e.phase = o.ph; } };
  E.ON_DEATH.abomination = (e) => { Combat.shake = 1; for (let k = 0; k < 80; k++) { const a = Math.random() * TAU, sp = 40 + Math.random() * 200; Combat.addPart({ x: e.x, y: e.y - 50, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7, drag: 1.2, life: 1.2, col: k % 3 ? "#1a0a14" : "#a888ff", size: 1 + (k % 2), kind: "ember", glow: k % 3 === 0 }); } };

  // ================================================================== the Eclipse Herald, redrawn
  E.DRAW.umbra = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 22, Y = y - z, sun = e.stance === "sun", spin = e.spin || 0;
    shadow(ctx, x, y, 10, 3, 0.35);
    // the legs: ribbons of light trailing down and away
    for (const s of [-1, 1]) for (let k = 0; k < 26; k++) { const f = k / 26, px = x + s * 3 + Math.sin(t * 3 + k * 0.3 + s) * f * 5, py = Y - 8 + k * 1.2; ctx.fillStyle = fl ? "#fff" : (s < 0 ? (f < 0.5 ? "#ffd27a" : "#c88a2a") : (f < 0.5 ? "#c8d4ff" : "#6a6ab0")); ctx.globalAlpha = 1 - f * 0.7; ctx.fillRect(Math.round(px), Math.round(py), 2 - (f > 0.6 ? 1 : 0), 1); }
    ctx.globalAlpha = 1;
    // the body: slender, a narrow chest; one side warm gold, the other cold silver; long thin arms with
    // too many joints, fingers splayed
    for (let yy = 0; yy < 26; yy++) { const w = yy < 6 ? 2 + yy * 0.4 : 4.4 - (yy - 6) * 0.08; for (let xx = -w; xx <= w; xx++) { ctx.fillStyle = fl ? "#fff" : xx < 0 ? (xx < -w + 1 ? "#ffe8a8" : "#b8802a") : (xx > w - 1 ? "#e8f0ff" : "#3a3a6a"); ctx.fillRect(Math.round(x + xx), Math.round(Y - 8 - yy), 1, 1); } }
    const arm = (s, a0, a1) => { const sx = x + s * 4, sy = Y - 30, ex2 = sx + Math.cos(a0) * 10, ey2 = sy + Math.sin(a0) * 10, hx = ex2 + Math.cos(a1) * 12, hy = ey2 + Math.sin(a1) * 12; line(ctx, sx, sy, ex2, ey2, 1, s < 0 ? "#d8a040" : "#a8b0e0"); line(ctx, ex2, ey2, hx, hy, 1, s < 0 ? "#d8a040" : "#a8b0e0"); for (let k = -1; k <= 1; k++) line(ctx, hx, hy, hx + Math.cos(a1 + k * 0.4) * 4, hy + Math.sin(a1 + k * 0.4) * 4, 1, s < 0 ? "#ffe8a8" : "#e8f0ff"); };
    const cast = e.state && e.state !== "drift" && e.state !== "idle";
    arm(-1, Math.PI * 0.6 + (cast ? -1.2 : 0), Math.PI * 0.55 + (cast ? -0.8 : 0) + Math.sin(t * 2) * 0.1); arm(1, Math.PI * 0.4 + (cast ? 1.2 : 0), Math.PI * 0.45 + (cast ? 0.8 : 0) - Math.sin(t * 2) * 0.1);
    // the eclipse in its chest: a black disc, its corona burning round it
    const cx = x, cy = Y - 22; for (let k = 0; k < 24; k++) { const a = k / 24 * TAU + t * 2; ctx.fillStyle = k % 2 ? "#ffd27a" : "#fff4c8"; ctx.fillRect(Math.round(cx + Math.cos(a) * 4), Math.round(cy + Math.sin(a) * 4), 1, 1); } ctx.fillStyle = "#06040e"; ctx.fillRect(Math.round(cx - 2), Math.round(cy - 2), 4, 4);
    // the head: a disc on a long neck, split down the middle, turning (spin): the sun's face and the moon's
    const hx = x, hy = Y - 46, R = 9, turn = Math.cos(spin);
    line(ctx, x, Y - 34, hx, hy + R - 1, 1, "#8a8aa8");
    for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) { const d = Math.hypot(xx, yy); if (d > R) continue; const side = xx * turn < 0; let c = side ? (d > R - 2 ? "#f8b040" : "#ffd27a") : (d > R - 2 ? "#8a8ab8" : "#d8e0ff"); if (!side && Math.hypot(xx * turn - R * 0.45, yy) < R * 0.75) c = "#1a1a3a"; ctx.fillStyle = fl ? "#fff" : c; ctx.fillRect(Math.round(hx + xx), Math.round(hy + yy), 1, 1); }
    for (let k = 0; k < 8; k++) { const a = Math.PI / 2 + k / 7 * Math.PI, rr = R + 3 + (k % 2) * 2; ctx.fillStyle = "#ffd27a"; ctx.fillRect(Math.round(hx + Math.cos(a) * rr * (turn >= 0 ? -1 : 1)), Math.round(hy + Math.sin(a) * rr), 1, 2); }
    ctx.fillStyle = "#3a1a0a"; ctx.fillRect(Math.round(hx - 4 * Math.sign(turn || 1)), Math.round(hy - 1), 2, 1); ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(hx + 4 * Math.sign(turn || 1)), Math.round(hy - 2), 1, 1);
    // the corona behind: whole in the sun's stance, eclipsed in the moon's
    const ringA = sun ? 1 : 0.35; for (let k = 0; k < 40; k++) { const a = k / 40 * TAU + t * 0.6; if (!sun && Math.cos(a - 0.6) > 0.3) continue; ctx.fillStyle = `rgba(255,${sun ? 220 : 200},${sun ? 140 : 255},${ringA})`; ctx.fillRect(Math.round(hx + Math.cos(a) * (R + 9)), Math.round(hy + Math.sin(a) * (R + 9)), 1, 1); }
    if (g) { L0.glow(g, hx, hy, 40, sun ? "255,210,120" : "180,190,255", 0.5); L0.glow(g, cx, cy, 18, "255,220,140", 0.6); }
    if (e.state === "turn" || e.state === "aimRays" || e.state === "windCres") telegraph(ctx, x, Y - 66, t);
  };

  for (const [k, el] of [["masked", "tribal"], ["abomination", "celestial"]]) Gear.ELEMENT_OF[k] = el;
  Object.assign(Gear.BEASTS, {
    masked: ["The masked one", "tribal", "A thin shape in a ragged cloak with a tiki mask grinning far too wide. It only moves when no one is looking at it. Keep it in front of you."],
    abomination: ["The Abomination", "celestial", "The anomaly of the hall of tikis: a black human shape opening into mouths. They scream in rings, spit bile; its arm stretches to seize you; it sinks and rises under you; at the last, mouths open in the floor."],
  });
})();
