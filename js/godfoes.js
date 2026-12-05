// The powers at the bottom of the abyss (Section 6), worked through docs/CREATURE_PROCESS.md.
//   amalgam  - THE AMALGAM: the three celestial guardians (the Orrery Titan, the Nebula Nautilus, the
//              Abomination of the tiki hall) torn out of the sky by the trickster's rift and fused: a vast
//              spiral shell of night with stars in it, rings of brass orbiting it with worlds on them, mouths
//              opening along the whorl. Its worlds are flung out along their rings; tentacles sweep from the
//              shell's mouth; the mouths spit teeth; stars fall. Drops six celestial shards.
//   demigod  - MĀUI, in his own skin (two forms). The trickster: Manaiakalani thrown on a line to hook you and
//              haul you in; snares of rope that whip across the hall (the noose he caught the sun in); he
//              becomes a hawk and dives. At half he grows into the demigod (the tattoos burning, the hook vast):
//              he fishes islands up out of the floor in a line, and snares the sun itself, its beams pinned by
//              ropes, sweeping. Beaten, he does not die: he slips away (the scene after).
//   ku       - KŪ, god of war (three stages, after the user's concept, grander): SMOKE (half there: the ice
//              spear thrust in lightning, a war cry that calls the echoes of warriors out of the dark), RISEN
//              (basalt and fire: a stamp that splits the floor into fissures, his spear thrown and called back,
//              a sweep of the spear), WAR (huge, hovering, the feather cloak become wings of fire: a thousand
//              spears rain, lightning walks the floor in lines, the whole chamber burns but where he stands).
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
  const drag = (q, dx, dy) => { if (!q || q !== me() || q.dead || q.rolling) return; if (!Level.solidAt(q.x + dx, q.y + dy) && Level.walkable(q.x + dx, q.y + dy)) { q.x += dx; q.y += dy; } };
  const near = (q, x, y, r) => Math.hypot(q.x - x, q.y - y) < r;
  const STAR = ["#0a0820", "#1e1448", "#3a2a7a", "#6a4ac0", "#a888ff", "#e8dcff"];

  // ================================================================== THE AMALGAM
  ST.amalgam = { hp: 4200, r: 30, mat: "stone", kb: 0, noStun: true, boss: true, big: 46, name: "THE AMALGAM OF THE SKY", frameTop: 120, colors: ["#a888ff", "#ffd870", "#ff4a6a"] };
  E.SETUP.amalgam = (e) => { e.cd = 2; e.hitSet = {}; e.spin = 0; e.worlds = [0, 1, 2, 3].map((k) => ({ a: k * TAU / 4, r: 64 + (k % 2) * 22, out: 0 })); e.mouths = 0; e.z = 18; e.cx = e.x; e.cy = e.y; e.tent = 0; };
  AI.amalgam = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x), enr = e.hp < e.max * 0.5 ? 1.3 : 1; e.cd -= dt; e.spin += dt * 0.6 * enr;
    for (const w of e.worlds) { w.a += dt * (0.7 + w.r / 200) * enr; if (w.out <= 0) w.r += ((64 + (e.worlds.indexOf(w) % 2) * 22) - w.r) * Math.min(1, dt * 2); }
    // it drifts round the arena's middle
    const gx = e.cx + Math.cos(t * 0.3) * 60, gy = e.cy + Math.sin(t * 0.4) * 30; e.x += (gx - e.x) * Math.min(1, dt * 0.8); e.y += (gy - e.y) * Math.min(1, dt * 0.8);
    // its worlds hurt to touch
    for (const w of e.worlds) { const wx = e.x + Math.cos(w.a) * w.r, wy = e.y + Math.sin(w.a) * w.r * 0.6; for (const q of E.alive || []) { const k = keyOf(q) + "w"; if (near(q, wx, wy + 10, 16) && t - (e.hitSet[k] || -9) > 0.8 && q._api.hurt(1, wx, wy, "world")) e.hitSet[k] = t; } }
    if (st === "idle" || st === "drift") {
      e.state = "drift";
      if (e.cd <= 0) { const r = Math.random(); e.st = 0; e.aim = toP; e.hitSet = {}; if (r < 0.3) { e.state = "fling"; sfx(api, "orrery"); } else if (r < 0.55) { e.state = "tentW"; sfx(api, "inhale"); } else if (r < 0.8) { e.state = "mouths"; sfx(api, "growl"); } else { e.state = "starfall"; sfx(api, "chant"); } }
    } else if (st === "fling") {
      // its worlds flung out along their rings, wide, then drawn back
      for (const w of e.worlds) w.r = 64 + sm(Math.min(1, u / 0.8)) * 150 * (1 - sm(Math.max(0, u - 1.6) / 0.8));
      if (u > 2.4) { e.state = "drift"; e.st = 0; e.cd = rnd(1.5, 2.2) / enr; }
    } else if (st === "tentW") { e.tent = sm(u / 0.6); e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 2); if (u > 0.7) { e.state = "tent"; e.st = 0; e.sw0 = e.aim - 1.6; sfx(api, "whoosh"); } }
    else if (st === "tent") {
      // tentacles from the shell's mouth sweep a wide arc
      e.swA = e.sw0 + 3.2 * sm(u / 0.6); const R = 150;
      for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; const dq = Math.hypot(q.x - e.x, q.y - e.y), a = Math.atan2(q.y - e.y, q.x - e.x); if (dq < R && Math.abs(angDiff(a, e.swA)) < 0.3 && q._api.hurt(2, e.x, e.y, "tentacle")) e.hitSet[k] = 1; }
      if (u > 0.9) { e.tent = Math.max(0, 1 - (u - 0.9) / 0.4); if (u > 1.3) { e.state = "drift"; e.st = 0; e.cd = rnd(1.4, 2) / enr; } }
    } else if (st === "mouths") {
      // the mouths along the whorl open and spit teeth in turning fans
      e.mouths = Math.min(1, u / 0.4);
      if (u > 0.5) { e.mt = (e.mt || 0) - dt; if (e.mt <= 0) { e.mt = 0.22 / enr; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + u * 1.7; L.shots.push({ kind: "tooth", x: e.x + Math.cos(a) * 24, y: e.y - e.z + Math.sin(a) * 16, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150 * 0.8, t: 0, life: 2.4, r: 4, dmg: 1 }); } } }
      if (u > 2.4) { e.mouths = 0; e.state = "drift"; e.st = 0; e.cd = rnd(1.4, 2.2) / enr; }
    } else if (st === "starfall") {
      if (u > 0.5 && !e.fell) { e.fell = 1; for (const q of E.alive || []) for (let k = 0; k < 4; k++) { const x = q.x + rnd(-60, 60), y = q.y + rnd(-40, 40); if (!Level.solidAt(x, y)) L.fx.push({ kind: "phpillar", x, y, t: -0.9 - k * 0.15, dur: 1.4, R: 16, dmg: 2, gap: 2 }); } }
      if (u > 2) { e.fell = 0; e.state = "drift"; e.st = 0; e.cd = rnd(1.2, 1.8) / enr; }
    }
  };
  // the shell: a logarithmic spiral of night, its chambers marked, stars burning inside it; brass rings; worlds
  const shellCache = new Map();
  function shellArt(fr, mouths) {
    const k = fr + ":" + Math.round(mouths * 3); if (shellCache.has(k)) return shellCache.get(k);
    const S = 110, [cv, c] = K.canvas(S, S), cx = S / 2, cy = S / 2;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x - cx, dy = (y - cy) * 1.05, r = Math.hypot(dx, dy); if (r > 52) continue;
      const a = Math.atan2(dy, dx), th = Math.log(Math.max(1, r) / 4) / 0.22, whorl = ((th - a) / TAU % 1 + 1) % 1, sept = Math.abs(((a * 7 / TAU + th * 0.5) % 1 + 1) % 1 - 0.5) < 0.05;
      let col = whorl < 0.06 ? STAR[0] : whorl < 0.5 ? STAR[1 + Math.round((1 - whorl) * 2)] : STAR[2];
      if (sept && whorl > 0.1) col = STAR[1];
      if (r > 49) col = STAR[0];
      if (H2(x, y, 5 + fr) > 0.985 && whorl > 0.1) col = H2(x, y, 6) > 0.5 ? STAR[5] : "#ffd870";
      if (x < cx - 8 && y < cy - 10 && whorl > 0.2 && whorl < 0.35) col = STAR[4];
      c.fillStyle = col; c.fillRect(x, y, 1, 1);
    }
    // the mouths, along the whorl: slits that open into rows of teeth
    if (mouths > 0) for (let m = 0; m < 5; m++) { const a = m * 1.3 + 0.4, r = 18 + m * 6, mx = cx + Math.cos(a) * r, my = cy + Math.sin(a) * r, h = 1 + mouths * 4; c.fillStyle = "#3a0a1a"; c.fillRect(Math.round(mx - 5), Math.round(my - h / 2), 10, Math.round(h)); c.fillStyle = "#f0e8d8"; for (let k = -4; k <= 4; k += 2) { c.fillRect(Math.round(mx + k), Math.round(my - h / 2), 1, 1); c.fillRect(Math.round(mx + k), Math.round(my + h / 2 - 1), 1, 1); } }
    shellCache.set(k, cv); return cv;
  }
  E.DRAW.amalgam = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, Y = y - e.z, fr = Math.floor(t * 2) % 3;
    ctx.fillStyle = "rgba(6,4,16,0.4)"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y + 20), 60, 16, 0, 0, TAU); ctx.fill();
    if (g) { L0.glow(g, x, Y, 140, "150,120,255", 0.45); }
    // the rings behind
    const ring = (rx, ry, front, col) => { for (let a = 0; a < TAU; a += 0.02) { const s = Math.sin(a); if ((s > 0) !== front) continue; ctx.fillStyle = col; ctx.fillRect(Math.round(x + Math.cos(a + e.spin * 0.1) * rx), Math.round(Y + s * ry), 2, 1); } };
    for (const w of e.worlds) ring(w.r, w.r * 0.6, false, "#8a6a2a");
    // tentacles from the shell's mouth
    if (e.tent > 0) { const a0 = e.state === "tent" ? e.swA : e.aim; for (let k = -2; k <= 2; k++) { const a = a0 + k * 0.12; let px = x, py = Y; for (let s = 0; s < 30; s++) { const f = s / 30, w2 = 5 * (1 - f) + 1; px += Math.cos(a + Math.sin(t * 6 + s * 0.3 + k) * 0.3) * 5 * e.tent; py += Math.sin(a + Math.sin(t * 6 + s * 0.3 + k) * 0.3) * 5 * e.tent * 0.7; ctx.fillStyle = s % 4 === 0 ? "#e8dcff" : STAR[3]; ctx.fillRect(Math.round(px - w2 / 2), Math.round(py - w2 / 2), Math.ceil(w2), Math.ceil(w2)); } } }
    const art = shellArt(fr, e.mouths || 0);
    ctx.save(); ctx.translate(Math.round(x), Math.round(Y)); ctx.rotate(Math.sin(t * 0.7) * 0.08); if (fl) ctx.filter = "brightness(3)"; ctx.drawImage(art, -55, -55); ctx.restore();
    // the Titan's face set in the shell's opening: a brass mask, its eyes two suns
    ctx.fillStyle = "#c8a048"; ctx.fillRect(Math.round(x + 14), Math.round(Y - 10), 16, 18); ctx.fillStyle = "#8a6a2a"; ctx.fillRect(Math.round(x + 14), Math.round(Y + 4), 16, 4);
    ctx.fillStyle = "#fff4c8"; ctx.fillRect(Math.round(x + 17), Math.round(Y - 5), 3, 3); ctx.fillRect(Math.round(x + 24), Math.round(Y - 5), 3, 3);
    if (g) { L0.glow(g, x + 18, Y - 4, 12, "255,240,180", 0.8); L0.glow(g, x + 25, Y - 4, 12, "255,240,180", 0.8); }
    // the rings in front, and the worlds on them
    for (const w of e.worlds) ring(w.r, w.r * 0.6, true, "#c8a048");
    for (const [k, w] of e.worlds.entries()) { const wx = x + Math.cos(w.a) * w.r, wy = Y + Math.sin(w.a) * w.r * 0.6, R = 7 + k % 2 * 2; for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) { const rr = Math.hypot(xx, yy); if (rr > R) continue; const lit = (-xx - yy) / R * 0.5 + 0.5; ctx.fillStyle = [["#3a1a0a", "#8a3a1a", "#e87a3a"], ["#0a1a3a", "#1a4a8a", "#6ab8ff"], ["#1a3a1a", "#3a7a3a", "#9ae07a"], ["#2a1a3a", "#6a3a8a", "#d8a8ff"]][k][lit > 0.7 ? 2 : lit > 0.35 ? 1 : 0]; ctx.fillRect(Math.round(wx + xx), Math.round(wy + yy), 1, 1); } if (g) L0.glow(g, wx, wy, 20, "200,180,255", 0.35); }
    if (e.state === "tentW" || e.state === "mouths" && e.st < 0.5 || e.state === "starfall" && e.st < 0.5) telegraph(ctx, x, Y - 70, t);
  };
  E.SHOT_DRAW.tooth = (ctx, s, x, y) => { const a = Math.atan2(s.vy, s.vx); for (let k = 0; k < 5; k++) { ctx.fillStyle = k < 2 ? "#ffffff" : "#e8dcc8"; ctx.fillRect(Math.round(x - Math.cos(a) * k), Math.round(y - Math.sin(a) * k), Math.max(1, 3 - (k >> 1)), Math.max(1, 3 - (k >> 1))); } };
  E.ON_DEATH.amalgam = (e) => {
    const L = Level.cur; Combat.shake = 1; if (!L) return;
    if (!L.def.dojo) for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; L.pickups.push({ el: "celestial", x: e.x + Math.cos(a) * 40, y: e.y + Math.sin(a) * 26, t0: Combat.clock, vy: -90 }); }
    for (let k = 0; k < 120; k++) { const a = Math.random() * TAU, sp = 40 + Math.random() * 240; Combat.addPart({ x: e.x, y: e.y - 20, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7, drag: 1.4, life: 1 + Math.random() * 1.5, col: k % 3 ? "#a888ff" : k % 2 ? "#ffd870" : "#ffffff", size: k % 4 ? 1 : 2, kind: "ember", glow: true }); }
    L.banner = { title: "THE SKY FALLS QUIET", sub: "Six shards of night lie on the stone", t0: Combat.clock };
  };
  E.NET.amalgam = { ser: (q, o) => { o.sp = r2(q.spin); o.ws = q.worlds.map((w) => [r2(w.a), r1(w.r)]); o.mo = r2(q.mouths); o.tn = r2(q.tent); o.sw = r2(q.swA); o.am = r2(q.aim); }, app: (e, o) => { e.spin = o.sp; (o.ws || []).forEach((w, k) => { if (e.worlds[k]) { e.worlds[k].a = w[0]; e.worlds[k].r = w[1]; } }); e.mouths = o.mo; e.tent = o.tn; e.swA = o.sw; e.aim = o.am; } };

  // ================================================================== MĀUI (two forms)
  ST.demigod = { hp: 3600, r: 12, mat: "flesh", kb: 0, noStun: true, boss: true, big: 22, name: "MĀUI, THE TRICKSTER", colors: ["#5ae8ff", "#e8e0c8", "#5a3a2a"] };
  E.SETUP.demigod = (e) => { e.cd = 1.5; e.hitSet = {}; e.form = 1; e.gait = 0; e.glow = 0; e.sc = 1; e.hawk = 0; };
  AI.demigod = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x), f2 = e.form >= 2; e.cd -= dt; e.moving = false;
    e.glow = Math.max(f2 ? 0.6 : 0, e.glow - dt);
    if (e.form === 1 && e.hp < e.max * 0.5 && st !== "grow") { e.state = "grow"; e.st = 0; sfx(api, "plasmaNova"); return; }
    if (st === "grow") { e.sc = 1 + sm(u / 1.6) * 0.7; e.glow = 1; e.untouchable = true; if (u > 1.8) { e.form = 2; e.untouchable = false; e.state = "stride"; e.st = 0; e.cd = 1; L.banner = { title: "MĀUI, THE DEMIGOD", sub: "The hook that fished up the islands", t0: t }; Combat.shake = 1; } return; }
    e.untouchable = e.hawk > 0.5 && st === "soar";
    if (st === "idle" || st === "stride") {
      e.state = "stride"; const a = d > 90 ? toP : toP + Math.PI / 2 * (Math.sin(t * 0.7) > 0 ? 1 : -1); e.moving = tryMove(e, Math.cos(a) * (f2 ? 70 : 90) * dt, Math.sin(a) * (f2 ? 70 : 90) * dt); if (e.moving) e.gait += dt * 8;
      if (e.cd <= 0) { e.st = 0; e.aim = toP; e.hitSet = {}; const r = Math.random(); e.glow = 1;
        if (!f2) { if (r < 0.35) { e.state = "hookW"; sfx(api, "whoosh"); } else if (r < 0.65) { e.state = "snareW"; sfx(api, "chant"); } else { e.state = "toHawk"; sfx(api, "hawkScream"); } }
        else { if (r < 0.3) { e.state = "hookW"; sfx(api, "whoosh"); } else if (r < 0.55) { e.state = "fishW"; sfx(api, "warcry"); } else if (r < 0.8) { e.state = "sunW"; sfx(api, "chant"); } else { e.state = "snareW"; } } }
    } else if (st === "hookW") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 3); if (u > 0.55) { e.state = "hook"; e.st = 0; e.hx = e.x; e.hy = e.y - 20; e.hd = 0; e.caught = null; sfx(api, "throw"); } }
    else if (st === "hook") {
      // Manaiakalani thrown on its line; if it catches you, you're hauled in for a blow
      const R = (f2 ? 260 : 200), out = u < 0.35 ? u / 0.35 : Math.max(0, 1 - (u - 0.35) / 0.4); e.hd = R * sm(out); e.hx = e.x + Math.cos(e.aim) * e.hd; e.hy = e.y - 20 + Math.sin(e.aim) * e.hd * 0.8;
      if (!e.caught && u < 0.4) for (const q of E.alive || []) if (near(q, e.hx, e.hy + 10, f2 ? 22 : 16)) { e.caught = q; q._api.hurt(1, e.hx, e.hy, "hook"); sfx(api, "grab"); break; }
      if (e.caught && u > 0.35) { const q = e.caught, a = Math.atan2(e.y - q.y, e.x - q.x); drag(q, Math.cos(a) * 300 * dt, Math.sin(a) * 300 * dt); }
      if (u > 0.8) { if (e.caught && near(e.caught, e.x, e.y, 40)) { e.caught._api.hurt(2, e.x, e.y, "club"); L.fx.push({ kind: "quake", x: e.x, y: e.y, t: 0, dur: 0.4, R: 40, dmg: 0 }); } e.caught = null; e.state = "stride"; e.st = 0; e.cd = rnd(1, 1.6); }
    } else if (st === "snareW") {
      if (u > 0.6) { e.state = "snare"; e.st = 0; const n = f2 ? 3 : 2; for (let k = 0; k < n; k++) { const a = toP + (k - (n - 1) / 2) * 0.9; L.fx.push({ kind: "snare", x: e.x, y: e.y, x2: a, t: -k * 0.2, dur: 1.4, R: f2 ? 220 : 170, dmg: 2 }); } }
    } else if (st === "snare") { if (u > 1.2) { e.state = "stride"; e.st = 0; e.cd = rnd(1.2, 1.8); } }
    else if (st === "toHawk") { e.hawk = sm(u / 0.5); if (u > 0.5) { e.state = "soar"; e.st = 0; e.z = 0; } }
    else if (st === "soar") { e.z = Math.min(140, (e.z || 0) + dt * 300); e.x += (P.x - e.x) * Math.min(1, dt * 2); e.y += (P.y - e.y) * Math.min(1, dt * 2); if (u > 1.2) { e.state = "dive"; e.st = 0; e.mx = P.x; e.my = P.y; } }
    else if (st === "dive") { e.z = 140 * (1 - sm(u / 0.35)); e.x += (e.mx - e.x) * Math.min(1, dt * 8); e.y += (e.my - e.y) * Math.min(1, dt * 8); if (u > 0.35 && !e.landed) { e.landed = 1; L.fx.push({ kind: "phring", x: e.mx, y: e.my, t: 0, dur: 0.6, R: 70, dmg: 2, gap: 2 }); Combat.shake = 0.6; sfx(api, "stone"); } if (u > 0.6) { e.landed = 0; e.hawk = Math.max(0, 1 - (u - 0.6) / 0.3); if (u > 0.9) { e.hawk = 0; e.z = 0; e.state = "stride"; e.st = 0; e.cd = rnd(1, 1.5); } } }
    else if (st === "fishW") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 2); if (u > 0.9) { e.state = "fish"; e.st = 0; for (let k = 0; k < 9; k++) { const x = e.x + Math.cos(e.aim) * (40 + k * 34), y = e.y + Math.sin(e.aim) * (40 + k * 34) * 0.85; if (Level.solidAt(x, y)) break; L.fx.push({ kind: "island", x, y, t: -k * 0.09, dur: 2, R: 26, dmg: 2 }); } Combat.shake = 0.8; sfx(api, "stone"); } }
    else if (st === "fish") { if (u > 1.2) { e.state = "stride"; e.st = 0; e.cd = rnd(1, 1.6); } }
    else if (st === "sunW") { if (u > 0.8) { e.state = "sun"; e.st = 0; L.fx.push({ kind: "snaredsun", x: e.x, y: e.y - 60, x2: toP - 1.2, t: 0, dur: 3.2, R: 300, dmg: 2 }); Combat.flash = 0.5; Combat.flashCol = "255,230,150"; } }
    else if (st === "sun") { if (u > 3.2) { e.state = "stride"; e.st = 0; e.cd = rnd(1.4, 2); } }
    e.face = Math.cos(e.state === "stride" ? toP : e.aim || toP) >= 0 ? 1 : -1;
  };
  E.DRAW.demigod = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 0;
    ctx.fillStyle = "rgba(6,4,10,0.4)"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), 12 * e.sc, 3 * e.sc, 0, 0, TAU); ctx.fill();
    if (e.hawk > 0.5) {
      // the ʻio, the Hawaiian hawk he turns into: dark brown above, pale below, the barred tail, the hooked beak; seen
      // from above on its feathered skeleton, beating and gliding; its mark on the ground when it means to dive
      const B = RS.buf(e, "_hawk", 120, 120); B.clear(); B.fl = fl;
      if (e._hp0x !== undefined) { const dx = e.x - e._hp0x, dy = e.y - e._hp0y; if (Math.hypot(dx, dy) > 0.2) e.hva = (e.hva || 0) + Math.atan2(Math.sin(Math.atan2(dy, dx) - (e.hva || 0)), Math.cos(Math.atan2(dy, dx) - (e.hva || 0))) * 0.15; } e._hp0x = e.x; e._hp0y = e.y;
      RS.bird(B, { x: B.C, y: B.C, va: e.hva || 0, flap: (t * (e.state === "dive" ? 0 : 1.6)) % 1, fold: e.state === "dive" ? 0.85 : 0, scale: 1.7, beakL: 3, tail: "fan", tailBars: true,
        ramps: { cov: [[60, 40, 28], [92, 62, 40], [126, 88, 58], [160, 120, 80], [196, 160, 112]], sec: [[30, 20, 16], [52, 36, 26], [80, 56, 38], [112, 82, 56]], pri: [[18, 12, 10], [34, 24, 18], [54, 38, 28], [80, 58, 40]], body: [[90, 64, 44], [140, 104, 72], [190, 156, 116], [226, 204, 168]], head: [[60, 40, 28], [96, 66, 44], [134, 98, 66]], beak: [[30, 30, 34], [70, 70, 78]] } });
      const Y = y - z;
      ctx.fillStyle = "rgba(6,4,10,0.3)"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), 22 * (1 - Math.min(0.6, z / 300)), 6, 0, 0, TAU); ctx.fill();
      B.draw(ctx, x, Y);
      if (e.state === "soar" || e.state === "dive") { const X = Math.round(e.mx ? e.mx - ox : x), Yg = Math.round(e.my ? e.my - oy : y); for (let k = 0; k < 30; k++) { if (k % 3 === 2) continue; const a = k / 30 * TAU + t; ctx.fillStyle = "rgba(255,240,200,0.6)"; ctx.fillRect(Math.round(X + Math.cos(a) * 24), Math.round(Yg + Math.sin(a) * 9), 2, 1); } }
      return;
    }
    const pose = e.state === "hookW" ? "windHook" : e.state === "hook" ? "throw" : /snareW|sunW|grow|fishW/.test(e.state) ? "chant" : e.moving ? "walk" : "idle";
    Gods.drawMaui(ctx, x, y - z, t, { glow: e.glow, face: e.face, scale: e.sc, g, alpha: fl ? 0.6 : 1, pose, gp: (e.gait || 0) / (Math.PI * 2), k: e.state === "hookW" ? Math.min(1, e.st / 0.55) : 0 });
    if (e.state === "hook" || e.state === "hookW") { const hx = (e.hx ?? e.x) - ox, hy = (e.hy ?? e.y - 20) - oy; line(ctx, x + e.face * 10, y - 40 * e.sc, hx, hy, 1, "#d8c8a0"); ctx.strokeStyle = "#e8e0c8"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(Math.round(hx), Math.round(hy), 6 * (e.form >= 2 ? 1.6 : 1), 0.3, Math.PI * 1.5); ctx.stroke(); ctx.lineWidth = 1; }
    if (["hookW", "snareW", "fishW", "sunW", "toHawk"].includes(e.state)) telegraph(ctx, x, y - 74 * e.sc, t);
  };
  // a snare: a noose of rope flung out in an arc, whipping across; it burns where it touches
  E.FX.snare = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.3 || r.t > 0.8) return; const R = r.R * sm((r.t - 0.3) / 0.4), a = Math.atan2(q.y - r.y, q.x - r.x), d = Math.hypot(q.x - r.x, q.y - r.y); if (d < R && Math.abs(angDiff(a, r.x2 + (r.t - 0.55) * 2.4)) < 0.16 && q._api.hurt(r.dmg, r.x, r.y, "rope")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) { if (r.t < 0) return; const u = r.t / r.dur, R = r.R * sm(Math.max(0, r.t - 0.1) / 0.6), a = r.x2 + (r.t - 0.55) * 2.4; if (r.t < 0.3) { ctx.strokeStyle = "rgba(255,220,160,0.4)"; ctx.beginPath(); ctx.moveTo(Math.round(r.x - ox), Math.round(r.y - oy)); ctx.lineTo(Math.round(r.x - ox + Math.cos(r.x2) * r.R), Math.round(r.y - oy + Math.sin(r.x2) * r.R)); ctx.stroke(); return; } ctx.globalAlpha = Math.min(1, (1 - u) * 3); for (let s = 0; s < R; s += 2) { const w = Math.sin(s * 0.2 + t * 20) * 2; ctx.fillStyle = (s >> 2) % 2 ? "#c8a878" : "#8a6a3a"; ctx.fillRect(Math.round(r.x - ox + Math.cos(a) * s - Math.sin(a) * w), Math.round(r.y - oy + Math.sin(a) * s + Math.cos(a) * w), 2, 2); } ctx.strokeStyle = "#e8d0a0"; ctx.beginPath(); ctx.arc(Math.round(r.x - ox + Math.cos(a) * R), Math.round(r.y - oy + Math.sin(a) * R), 7, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; },
  };
  // an island fished up through the floor: the stone bulges, cracks, and a crag of black rock bursts up
  E.FX.island = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0 || r.t > 0.25) return; if (near(q, r.x, r.y, r.R) && q._api.hurt(r.dmg, r.x, r.y, "stone")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) { const X = Math.round(r.x - ox), Y = Math.round(r.y - oy); if (r.t < 0) { ctx.strokeStyle = "rgba(90,232,255,0.5)"; ctx.beginPath(); ctx.ellipse(X, Y, r.R, r.R * 0.5, 0, 0, TAU); ctx.stroke(); return; } const u = r.t / r.dur, h = 46 * sm(Math.min(1, r.t / 0.12)) * (1 - sm(Math.max(0, u - 0.7) / 0.3)); VX.cracks(ctx, X, Y, r.R, Math.min(1, u * 4), ["#0a0606", "#1a1424", "#3a3048", "#5ae8ff"], 9, 7, [90, 232, 255]); for (let yy = 0; yy < h; yy++) { const w = r.R * 1.2 * (1 - yy / (h + 10)) * (1 + 0.15 * Math.sin(yy * 0.7)); ctx.fillStyle = yy > h - 4 ? "#3a7a3a" : yy % 6 === 0 ? "#14101c" : "#2a2436"; ctx.fillRect(Math.round(X - w / 2), Y - yy, Math.ceil(w), 1); } },
  };
  // the snared sun: a sun hung over the hall, ropes holding it; its beams sweep the floor as it struggles
  E.FX.snaredsun = {
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (r.t < 0.8 || t - (r.hitT[key] ?? -9) < 0.6) return; for (let k = 0; k < 3; k++) { const a = r.x2 + k * 1.1 + (r.t - 0.8) * 0.9, d = Math.hypot(q.x - r.x, q.y - r.y - 60), qa = Math.atan2(q.y - r.y - 60, q.x - r.x); if (d < r.R && Math.abs(angDiff(qa, a)) < 0.08 && q._api.hurt(r.dmg, q.x, q.y, "flames")) { r.hitT[key] = t; return; } } },
    draw(ctx, r, ox, oy, t) { const X = Math.round(r.x - ox), Y = Math.round(r.y - oy), u = r.t / r.dur; ctx.globalAlpha = Math.min(1, u * 5, (1 - u) * 4); for (let k = 0; k < 3; k++) { const a = r.x2 + k * 1.1 + Math.max(0, r.t - 0.8) * 0.9; if (r.t < 0.8) { ctx.strokeStyle = "rgba(255,230,150,0.35)"; ctx.beginPath(); ctx.moveTo(X, Y + 60); ctx.lineTo(Math.round(X + Math.cos(a) * r.R), Math.round(Y + 60 + Math.sin(a) * r.R)); ctx.stroke(); continue; } for (let s = 10; s < r.R; s += 1) { const w = 3 + s * 0.02; ctx.fillStyle = s % 7 < 2 ? "#ffffff" : "#ffe08a"; ctx.fillRect(Math.round(X + Math.cos(a) * s - w / 2), Math.round(Y + 60 + Math.sin(a) * s - w / 2), Math.ceil(w), Math.ceil(w)); } } for (let yy = -14; yy <= 14; yy++) for (let xx = -14; xx <= 14; xx++) { const d = Math.hypot(xx, yy); if (d > 14) continue; ctx.fillStyle = d < 9 ? "#fffbe0" : d < 12 ? "#ffd86a" : "#f0902a"; ctx.fillRect(X + xx, Y + yy, 1, 1); } for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.6; line(ctx, X + Math.cos(a) * 12, Y + Math.sin(a) * 12, X + Math.cos(a) * 60, Y + Math.sin(a) * 60 + 40, 1, "#a8885a"); } ctx.globalAlpha = 1; },
    glow(g, r, ox, oy) { L0.glow(g, r.x - ox, r.y - oy, 120, "255,230,150", 0.6 * Math.min(1, (1 - r.t / r.dur) * 4)); },
  };
  E.ON_DEATH.demigod = (e) => { const L = Level.cur; if (L) L.banner = { title: "MĀUI FALLS", sub: "But he isn't finished being clever", t0: Combat.clock }; Combat.shake = 0.6; for (let k = 0; k < 40; k++) Combat.addPart({ x: e.x, y: e.y - 30, vx: rnd(-120, 120), vy: rnd(-140, 20), drag: 1.5, life: 1.2, col: k % 2 ? "#5ae8ff" : "#ffffff", size: 1, kind: "ember", glow: true }); };
  E.NET.demigod = { ser: (q, o) => { o.fm = q.form; o.sc = r2(q.sc); o.gl = r2(q.glow); o.hk = r2(q.hawk); o.z = r1(q.z); if (q.hx !== undefined) { o.hx = r1(q.hx); o.hy = r1(q.hy); } }, app: (e, o) => { e.form = o.fm; e.sc = o.sc; e.glow = o.gl; e.hawk = o.hk; e.z = o.z; e.hx = o.hx; e.hy = o.hy; } };

  // ================================================================== KŪ (three stages)
  ST.ku = { hp: 6400, r: 26, mat: "stone", kb: 0, noStun: true, boss: true, big: 44, name: "KŪ, GOD OF WAR", frameTop: 170, colors: ["#ff7a3a", "#9ad8ff", "#14101c"] };
  E.SETUP.ku = (e) => { e.cd = 2; e.hitSet = {}; e.stage = 1; e.form = 0.35; e.sc = 1; e.z = 0; e.spearA = -1.3; e.spear = null; };
  AI.ku = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x), S = e.stage; e.cd -= dt; e.moving = false;
    // the stages: at two thirds he becomes solid, at a third he rises into war
    if (S === 1 && e.hp < e.max * 0.67 && st !== "change") { e.state = "change"; e.st = 0; e.to = 2; sfx(api, "plasmaNova"); }
    if (S === 2 && e.hp < e.max * 0.34 && st !== "change") { e.state = "change"; e.st = 0; e.to = 3; sfx(api, "plasmaNova"); }
    if (e.state === "change") {
      e.untouchable = true; const k = sm(e.st / 2); e.form += ((e.to === 2 ? 0.8 : 1) - e.form) * Math.min(1, dt * 2); e.sc += ((e.to === 3 ? 1.2 : 1.05) - e.sc) * Math.min(1, dt * 2); Combat.shake = Math.max(Combat.shake, 0.3 * k);
      if (e.st > 2.2) { e.stage = e.to; e.untouchable = false; e.state = "idle"; e.st = 0; e.cd = 1; L.banner = e.stage === 2 ? { title: "KŪ RISEN", sub: "Stone and fire", t0: t } : { title: "KŪ OF THE WAR", sub: "Everything burns but where he stands", t0: t }; Combat.flash = 0.7; Combat.flashCol = "255,140,60"; }
      return;
    }
    e.untouchable = false; e.z = S === 3 ? 20 + Math.sin(t * 1.4) * 6 : 0;
    if (st === "idle" || st === "march") {
      e.state = "march"; if (d > 90) { e.moving = tryMove(e, Math.cos(toP) * (S === 3 ? 50 : 34) * dt, Math.sin(toP) * (S === 3 ? 50 : 34) * dt); }
      e.spearA += angDiff(toP - 0.2, e.spearA) * Math.min(1, dt * 1.5);
      if (e.cd <= 0) { e.st = 0; e.aim = toP; e.hitSet = {}; const r = Math.random(); sfx(api, "warcry");
        if (S === 1) e.state = r < 0.5 ? "thrustW" : r < 0.8 ? "boltW" : "cryW";
        else if (S === 2) e.state = r < 0.3 ? "stampW" : r < 0.6 ? "throwW" : r < 0.85 ? "sweepW" : "thrustW";
        else e.state = r < 0.3 ? "rainW" : r < 0.55 ? "lightningW" : r < 0.8 ? "stampW" : "throwW"; }
    } else if (st === "thrustW") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 2.5); e.spearA = e.aim; if (u > 0.7) { e.state = "thrust"; e.st = 0; L.fx.push({ kind: "spearline", x: e.x, y: e.y - 30, x2: e.aim, t: 0, dur: 0.5, R: 200 * e.sc, dmg: 2 }); sfx(api, "thunder"); Combat.shake = 0.5; } }
    else if (st === "thrust") { if (u > 0.7) { e.state = "march"; e.st = 0; e.cd = rnd(1.2, 1.8); } }
    else if (st === "boltW") { if (u > 0.6) { e.state = "bolt"; e.st = 0; for (const q of E.alive || []) L.fx.push({ kind: "bolt", x: q.x, y: q.y, t: -0.7, dur: 0.5, R: 22, dmg: 2 }); sfx(api, "stormCast"); } }
    else if (st === "bolt") { if (u > 1) { e.state = "march"; e.st = 0; e.cd = rnd(1, 1.6); } }
    else if (st === "cryW") { if (u > 0.8) { e.state = "cry"; e.st = 0; L.fx.push({ kind: "phring", x: e.x, y: e.y, t: 0, dur: 0.9, R: 160, dmg: 1 }); sfx(api, "warcry"); if (!Level.netGuest) for (let k = 0; k < 2; k++) { const a = Math.random() * TAU, en = E.spawn("aikanaka", e.x + Math.cos(a) * 90, e.y + Math.sin(a) * 60, 0, L); if (en) { en.alerted = true; en.enter = "rise"; en.introT = 0.8; en.echo = 1; L.enemies.push(en); } } } }
    else if (st === "cry") { if (u > 1.2) { e.state = "march"; e.st = 0; e.cd = rnd(1.4, 2); } }
    else if (st === "stampW") { if (u > 0.8) { e.state = "stamp"; e.st = 0; for (let k = 0; k < (S === 3 ? 8 : 5); k++) { const a = toP + (k - 2) * (S === 3 ? 0.78 : 0.45); L.fx.push({ kind: "fissure", x: e.x, y: e.y, x2: a, t: -0.3, dur: 1.6, R: 230, dmg: 2 }); } L.fx.push({ kind: "quake", x: e.x, y: e.y, t: 0, dur: 0.6, R: 90, dmg: 2 }); Combat.shake = 1; sfx(api, "stone"); } }
    else if (st === "stamp") { if (u > 1.6) { e.state = "march"; e.st = 0; e.cd = rnd(1.2, 1.8); } }
    else if (st === "throwW") { e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 3); e.spearA = e.aim - 0.4; if (u > 0.8) { e.state = "throw"; e.st = 0; e.spear = { x: e.x, y: e.y - 40, a: e.aim, d: 0, back: 0 }; sfx(api, "throw"); } }
    else if (st === "throw") {
      // the spear flies out, stands in the stone in a burst of lightning, then flies back to his hand
      const sp = e.spear; if (sp) { if (u < 0.5) sp.d = 320 * sm(u / 0.5); else if (u < 1.1) { if (!sp.burst) { sp.burst = 1; L.fx.push({ kind: "phring", x: e.x + Math.cos(sp.a) * sp.d, y: e.y + Math.sin(sp.a) * sp.d * 0.8, t: 0, dur: 0.6, R: 70, dmg: 2, gap: 2 }); sfx(api, "thunder"); } } else sp.d = 320 * (1 - sm((u - 1.1) / 0.4)); const sx = e.x + Math.cos(sp.a) * sp.d, sy = e.y + Math.sin(sp.a) * sp.d * 0.8; hitAny(e, sx, sy, 16, 2, e.hitSet, "spear"); if (u > 1.1 && !sp.reset) { sp.reset = 1; e.hitSet = {}; } }
      if (u > 1.5) { e.spear = null; e.state = "march"; e.st = 0; e.cd = rnd(1, 1.6); }
    } else if (st === "sweepW") { e.spearA = e.aim - 1.6; if (u > 0.7) { e.state = "sweep"; e.st = 0; e.sw0 = e.aim - 1.6; L.fx.push({ kind: "voidslash", x: e.x, y: e.y - 30, x2: e.aim, t: 0, dur: 0.4 }); sfx(api, "spearSweep"); } }
    else if (st === "sweep") { e.spearA = e.sw0 + 3.2 * sm(u / 0.35); for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; const a = Math.atan2(q.y - e.y, q.x - e.x); if (near(q, e.x, e.y, 120 * e.sc) && Math.abs(angDiff(a, e.spearA)) < 0.35 && q._api.hurt(2, e.x, e.y, "spear")) e.hitSet[k] = 1; } if (u > 0.8) { e.state = "march"; e.st = 0; e.cd = rnd(1, 1.5); } }
    else if (st === "rainW") { if (u > 0.9) { e.state = "rain"; e.st = 0; } }
    else if (st === "rain") { e.rt = (e.rt || 0) - dt; if (e.rt <= 0) { e.rt = 0.08; for (const q of E.alive || []) { const x = q.x + rnd(-90, 90), y = q.y + rnd(-60, 60); if (!Level.solidAt(x, y)) L.fx.push({ kind: "warspear", x, y, t: -0.1, dur: 0.9, hurt: 1 }); } } if (u > 2.6) { e.state = "march"; e.st = 0; e.cd = rnd(1, 1.5); } }
    else if (st === "lightningW") { if (u > 0.7) { e.state = "lightning"; e.st = 0; for (let k = 0; k < 4; k++) { const a = Math.random() * TAU; L.fx.push({ kind: "walker", x: e.x + Math.cos(a) * 30, y: e.y + Math.sin(a) * 20, x2: a, t: -k * 0.15, dur: 2.2, dmg: 2 }); } sfx(api, "stormCast"); } }
    else if (st === "lightning") { if (u > 2.2) { e.state = "march"; e.st = 0; e.cd = rnd(1, 1.4); } }
    e.face = Math.cos(toP) >= 0 ? 1 : -1;
  };
  E.DRAW.ku = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 0;
    if (e.stage === 3) {
      // the cloak become wings of fire behind him
      for (const s of [-1, 1]) for (let k = 0; k < 40; k++) { const f = k / 40, a = -Math.PI / 2 + s * (0.5 + f * 1.4), R = 70 + f * 50, wx = x + Math.cos(a) * R * s * -1 * -1, wy = y - z - 100 + Math.sin(a) * R * 0.6; for (let j = 0; j < 14; j++) { ctx.fillStyle = j < 3 ? "#fff4c8" : j < 7 ? "#ffa040" : "#c83a14"; ctx.fillRect(Math.round(x + (wx - x) * (1 - j * 0.03) + Math.sin(t * 8 + k + j) * 1.5), Math.round(wy + j * 2), 2, 2); } }
      if (g) L0.glow(g, x, y - z - 100, 180, "255,120,40", 0.5);
    }
    Gods.drawKu(ctx, x, y - z, t, { form: e.form, scale: e.sc * 0.9, spearA: e.spear ? -1.3 : e.spearA, g, alpha: fl ? 0.5 : 1 });
    if (e.spear) { const sp = e.spear, sx = e.x + Math.cos(sp.a) * sp.d - ox, sy = e.y + Math.sin(sp.a) * sp.d * 0.8 - oy - 20; for (let s = -30; s < 30; s++) { ctx.fillStyle = s > 20 ? "#e8f8ff" : s % 7 === 0 ? "#3a2010" : "#7a4a24"; ctx.fillRect(Math.round(sx + Math.cos(sp.a) * s), Math.round(sy + Math.sin(sp.a) * s * 0.8), 2, 2); } if (g) L0.glow(g, sx, sy, 30, "150,210,255", 0.7); }
    if (["thrustW", "boltW", "cryW", "stampW", "throwW", "sweepW", "rainW", "lightningW"].includes(e.state)) telegraph(ctx, x, y - z - 210 * e.sc, t);
  };
  // the ice spear's thrust: a lane of lightning straight out from him
  E.FX.spearline = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t > 0.25) return; const dx = q.x - r.x, dy = q.y - 10 - r.y, along = dx * Math.cos(r.x2) + dy * Math.sin(r.x2), across = -dx * Math.sin(r.x2) + dy * Math.cos(r.x2); if (along > 0 && along < r.R && Math.abs(across) < 16 && q._api.hurt(r.dmg, q.x, q.y, "spear")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) { const u = r.t / r.dur; let px = r.x - ox, py = r.y - oy; ctx.globalAlpha = 1 - u; for (let s = 0; s < r.R; s += 4) { const nx = r.x - ox + Math.cos(r.x2) * s + (H2(s, (t * 30) | 0, 1) - 0.5) * 10, ny = r.y - oy + Math.sin(r.x2) * s + (H2(s, (t * 30) | 0, 2) - 0.5) * 10; line(ctx, px, py, nx, ny, 2, s % 12 ? "#9ad8ff" : "#ffffff"); px = nx; py = ny; } ctx.globalAlpha = 1; },
    glow(g, r, ox, oy) { L0.glow(g, r.x - ox + Math.cos(r.x2) * r.R / 2, r.y - oy + Math.sin(r.x2) * r.R / 2, r.R / 2, "150,210,255", 0.5 * (1 - r.t / r.dur)); },
  };
  // a bolt out of the dark onto where you stand: the mark, then the strike
  E.FX.bolt = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0 || r.t > 0.15) return; if (near(q, r.x, r.y, r.R) && q._api.hurt(r.dmg, r.x, r.y, "lightning")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) { const X = r.x - ox, Y = r.y - oy; if (r.t < 0) { ctx.strokeStyle = `rgba(150,210,255,${0.4 + 0.4 * Math.sin(t * 20)})`; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), r.R, r.R * 0.5, 0, 0, TAU); ctx.stroke(); return; } const u = r.t / r.dur; ctx.globalAlpha = 1 - u; let px = X, py = Y - 200; for (let k = 0; k < 12; k++) { const nx = X + (H2(k, (r.x | 0), 3) - 0.5) * 20 * (1 - k / 12), ny = Y - 200 + (k + 1) * 200 / 12; line(ctx, px, py, nx, ny, 2, "#e8f8ff"); px = nx; py = ny; } VX.shock(ctx, X, Y, r.R * 1.5, u, ["#1a1a4a", "#5a9aff", "#e8f8ff", "#ffffff"], 5, 0.5); ctx.globalAlpha = 1; },
    glow(g, r, ox, oy) { if (r.t > 0) L0.glow(g, r.x - ox, r.y - oy, 60, "180,220,255", 0.7 * (1 - r.t / r.dur)); },
  };
  // a fissure split out from his stamp: a line of fire racing out across the floor
  E.FX.fissure = {
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (r.t < 0 || t - (r.hitT[key] ?? -9) < 0.7) return; const reach = r.R * Math.min(1, r.t / 0.4), dx = q.x - r.x, dy = q.y - r.y, along = dx * Math.cos(r.x2) + dy * Math.sin(r.x2), across = -dx * Math.sin(r.x2) + dy * Math.cos(r.x2); if (along > 0 && along < reach && Math.abs(across) < 10 && q._api.hurt(r.dmg, q.x, q.y, "flames")) { r.hitT[key] = t; E.burn && E.burn(q, 2); } },
    draw(ctx, r, ox, oy, t) { const u = Math.max(0, r.t) / r.dur, reach = r.R * Math.min(1, Math.max(0, r.t) / 0.4); if (r.t < 0) { line(ctx, r.x - ox, r.y - oy, r.x - ox + Math.cos(r.x2) * r.R * 0.3, r.y - oy + Math.sin(r.x2) * r.R * 0.3, 1, "rgba(255,140,60,0.5)"); return; } for (let s = 0; s < reach; s += 2) { const w = 3 + Math.sin(s * 0.3) * 1.5, X = r.x - ox + Math.cos(r.x2) * s + Math.sin(s * 0.17) * 3, Y = r.y - oy + Math.sin(r.x2) * s; ctx.fillStyle = u > 0.7 ? "#3a1a10" : K.noise(s / 5, t * 4) > 0.5 ? "#ffd06a" : "#f07a1e"; ctx.fillRect(Math.round(X - w / 2), Math.round(Y - w / 3), Math.ceil(w), Math.ceil(w * 0.6)); } },
    glow(g, r, ox, oy) { if (r.t > 0 && r.t < r.dur * 0.7) L0.glow(g, r.x - ox + Math.cos(r.x2) * r.R / 2, r.y - oy + Math.sin(r.x2) * r.R / 2, r.R / 2, "255,140,60", 0.35); },
  };
  // lightning that walks: a ball of it rolling across the floor, turning, leaving scorch
  E.FX.walker = {
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (r.t < 0 || t - (r.hitT[key] ?? -9) < 0.6) return; if (near(q, r.px || r.x, r.py || r.y, 16) && q._api.hurt(r.dmg, q.x, q.y, "lightning")) r.hitT[key] = t; },
    draw(ctx, r, ox, oy, t) { if (r.t < 0) return; const s = r.t * 150, a = r.x2 + Math.sin(r.t * 2 + r.x) * 0.8; r.px = r.x + Math.cos(a) * s; r.py = r.y + Math.sin(a) * s * 0.8; const X = r.px - ox, Y = r.py - oy; for (let k = 0; k < 8; k++) { const b = k / 8 * TAU + t * 20; line(ctx, X, Y - 8, X + Math.cos(b) * (6 + H2(k, (t * 30) | 0, 7) * 8), Y - 8 + Math.sin(b) * (6 + H2(k, (t * 30) | 0, 8) * 8), 1, k % 2 ? "#e8f8ff" : "#9ad8ff"); } ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(X) - 2, Math.round(Y) - 10, 4, 4); },
    glow(g, r, ox, oy) { if (r.px) L0.glow(g, r.px - ox, r.py - oy - 8, 40, "180,220,255", 0.7); },
  };
  // Kekoa's spear FX, borrowed for the god's rain (with r.hurt it strikes heroes instead)
  E.NET.ku = { ser: (q, o) => { o.sg = q.stage; o.fm = r2(q.form); o.sc = r2(q.sc); o.sa = r2(q.spearA); o.z = r1(q.z); if (q.spear) o.sp = [r2(q.spear.a), r1(q.spear.d)]; }, app: (e, o) => { e.stage = o.sg; e.form = o.fm; e.sc = o.sc; e.spearA = o.sa; e.z = o.z; e.spear = o.sp ? { a: o.sp[0], d: o.sp[1] } : null; } };
  E.ON_DEATH.ku = (e) => { Combat.shake = 1; Combat.flash = 1; Combat.flashCol = "255,240,200"; for (let k = 0; k < 150; k++) { const a = Math.random() * TAU, sp = 60 + Math.random() * 300; Combat.addPart({ x: e.x, y: e.y - 80, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7, drag: 1.2, life: 1.2 + Math.random() * 2, col: k % 3 ? "#ffa040" : k % 2 ? "#9ad8ff" : "#ffffff", size: k % 4 ? 1 : 2, kind: "ember", glow: true }); } };

  for (const [k, el] of [["amalgam", "celestial"], ["demigod", "tribal"], ["ku", "plasma"]]) Gear.ELEMENT_OF[k] = el;
  Object.assign(Gear.BEASTS, {
    amalgam: ["The Amalgam of the Sky", "celestial", "The three guardians of the fallen stars, torn down by Māui's rift and fused: the Nautilus's shell, the Titan's rings and worlds, the Abomination's mouths. Its worlds are flung out along their rings; tentacles sweep; mouths spit teeth; stars fall."],
    demigod: ["Māui, the trickster", "tribal", "The demigod who fished up the islands and snared the sun. His hook on its line hauls you in; snares whip across the hall; he dives as a hawk. Grown, he fishes islands up out of the floor and snares the sun itself."],
    ku: ["Kū, god of war", "plasma", "Smoke at first, then stone and fire, then war itself. The ice spear's thrust and its lightning, the echoes of warriors, the stamp that splits the floor, the spear thrown and called back; at the last, a rain of spears and lightning walking the floor."],
  });
})();
