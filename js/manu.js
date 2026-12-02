// Manu: the clockwork bird Kaʻimi builds for you once she is free (Gear.MANU holds its kits and levels).
// A little bird of koa and brass, shaped like an ʻiʻiwi: a long curved bill, a crest of red feathers, brass
// wings whose shoulders are gears, an eye that glows. It flies at your shoulder wherever you go (bobbing,
// wings ticking), and perches in the workshop when you're home. Its kit sets what it does in the lands:
//   striker  - it darts at the nearest creature (in reach, in sight) and strikes it, then comes back;
//   gatherer - it flies out to what has fallen (shells, berries, shards) and carries it back to you;
//   mender   - when you're hurt, every so often it flies off and comes back with a berry for you.
// Each hero's bird is their own (in co-op, a partner's bird flies with them on their screen).
(function () {
  const F = window.Folk, M = (window.Manu = {}), TAU = Math.PI * 2;
  let bird = null;
  const reset = (p) => { bird = { x: p.x - 14, y: p.y - 30, z: 0, vx: 0, vy: 0, face: 1, state: "follow", t: 0, cd: 1, carry: null, flap: 0, target: null, mendT: 0 }; };
  M.reset = () => { bird = null; };
  function enemiesNear(L, p, r) {
    let best = null, bd = r;
    for (const e of L.enemies || []) { if (e.dead || e.untouchable || e.introT > 0 || e.hp <= 0 || (e.state === "dormant")) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd && Level.sight(p.x, p.y - 10, e.x, e.y - 10)) { bd = d; best = e; } }
    return best;
  }
  M.update = function (dt, t, p, scene) {
    const kit = Gear.manuNow && Gear.manuNow(); if (!kit || p.dead) { if (!kit) bird = null; return; }
    if (!bird || Math.hypot(bird.x - p.x, bird.y - p.y) > 400) reset(p);
    const b = bird; b.t += dt; b.cd -= dt; b.flap += dt * (b.state === "follow" ? 14 : 22);
    const inLand = scene === "level" && window.Level && Level.cur;
    // where it wants to be at rest: just off your shoulder, behind you, bobbing
    const side = p.dir === "left" ? 1 : p.dir === "right" ? -1 : (b.x > p.x ? 1 : -1);
    const homeX = p.x + side * 16, homeY = p.y - 2 + Math.sin(t * 2.4) * 2, homeZ = 26 + Math.sin(t * 3.1) * 2;
    const fly = (tx, ty, sp) => { const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy); if (d > 0.5) { const m = Math.min(d, sp * dt); b.x += (dx / d) * m; b.y += (dy / d) * m; if (Math.abs(dx) > 1) b.face = dx > 0 ? 1 : -1; } return d; };
    if (b.state === "follow") {
      const d = Math.hypot(homeX - b.x, homeY - b.y);
      b.x += (homeX - b.x) * Math.min(1, dt * (d > 30 ? 5 : 3)); b.y += (homeY - b.y) * Math.min(1, dt * (d > 30 ? 5 : 3)); b.z += (homeZ - b.z) * Math.min(1, dt * 4);
      if (Math.abs(homeX - b.x) > 2) b.face = homeX > b.x ? 1 : -1; else b.face = p.dir === "left" ? -1 : p.dir === "right" ? 1 : b.face;
      if (!inLand) return;
      const L = Level.cur;
      if (kit.kit === "striker" && b.cd <= 0) { const e = enemiesNear(L, p, 160); if (e) { b.state = "dart"; b.target = e; b.t = 0; } else b.cd = 0.25; }
      else if (kit.kit === "gatherer" && b.cd <= 0) {
        let best = null, bd = kit.r;
        for (const q of L.pickups || []) { if (q.got || q.reward || q.vy !== undefined || q.carried) continue; const d = Math.hypot(q.x - p.x, q.y - p.y); if (d > 34 && d < bd) { bd = d; best = q; } }
        if (best) { b.state = "fetch"; b.target = best; b.t = 0; } else b.cd = 0.4;
      } else if (kit.kit === "mender") {
        b.mendT += dt;
        if (p.hp < p.maxHp && b.mendT >= kit.every) { b.state = "forage"; b.t = 0; b.mendT = 0; }
      }
    } else if (b.state === "dart") {
      // a dart at the creature, beak first, and a strike
      const e = b.target; if (!e || e.dead || e.untouchable) { b.state = "back"; return; }
      b.z += (12 - b.z) * Math.min(1, dt * 8);
      const d = fly(e.x, e.y - 4, 330);
      if (d < 10 || b.t > 1.2) {
        if (d < 14 && window.Combat && Combat.blast && Combat.local) Combat.blast(Combat.local, e.x, e.y - 10, 10, { dmg: kit.dmg, stop: 0, shake: 0.05 });
        for (let k = 0; k < 6; k++) Combat.addPart({ x: b.x, y: b.y - b.z, vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 60, g: 200, life: 0.3, col: k % 2 ? "#ecd27a" : "#fff6c8", size: 1, kind: "debris" });
        window.Ambience && Ambience.sfx && Ambience.sfx("clack");
        b.state = "back"; b.cd = kit.every;
      }
    } else if (b.state === "fetch") {
      // out to the thing that fell, and back with it in its feet
      const q = b.target; if (!q || q.got) { b.state = "back"; b.carry = null; return; }
      if (!b.carry) { b.z += (8 - b.z) * Math.min(1, dt * 8); const d = fly(q.x, q.y + 2, 260); if (d < 6) { b.carry = q; q.carried = 1; } if (b.t > 2.5) { b.state = "back"; } }
      else { q.x = b.x; q.y = b.y - 2; const d = fly(p.x, p.y - 6, 220); if (d < 14 || b.t > 4) { q.carried = 0; b.carry = null; b.state = "back"; b.cd = 0.2; } }
    } else if (b.state === "forage") {
      // off and away (up out of sight a moment), then back with a berry
      b.z += 60 * dt * (b.t < 1.2 ? 1 : -1.6); fly(p.x + Math.cos(b.t * 2) * 60, p.y - 40, 160);
      if (b.t > 2.1) {
        b.state = "back"; b.berry = 0.8;
        if (window.Combat && Combat.onHeal) Combat.onHeal(kit.heal);
        for (let k = 0; k < 10; k++) Combat.addPart({ x: p.x + (Math.random() - 0.5) * 12, y: p.y - Math.random() * 22, vx: 0, vy: -30, g: -10, life: 0.7, col: k % 2 ? "#ff8a8a" : "#ffffff", size: 1, kind: "ember" });
        window.Ambience && Ambience.sfx && Ambience.sfx("berry");
      }
    } else if (b.state === "back") {
      const d = fly(homeX, homeY, 240); b.z += (homeZ - b.z) * Math.min(1, dt * 4);
      if (d < 6) b.state = "follow";
    }
    if (b.berry) b.berry = Math.max(0, b.berry - dt);
  };
  // ---- drawing
  function paint(B, t, flap, kitId, built) {
    const KO = F.ramp("koa"), BR = F.ramp("brass"), HB = F.ramp("hibiscus"), U = F.ramp("sun"), O = F.ramp("obsidian"), LH = F.ramp("lauhala"), BO = F.ramp("bone");
    const cx = 13, cy = 12, up = Math.sin(flap) > 0;
    // far wing
    F.poly(B, up ? [[cx - 1, cy - 2], [cx - 7, cy - 10], [cx - 3, cy - 9]] : [[cx - 1, cy - 1], [cx - 9, cy + 2], [cx - 4, cy + 3]], BR[2], F.INK);
    // the body: an egg of koa, grained; the tail of three brass feathers
    F.poly(B, [[cx - 5, cy + 1], [cx - 11, cy + 3], [cx - 10, cy + 5], [cx - 4, cy + 3]], (x) => (x & 1 ? BR[3] : BR[4]), F.INK);
    F.ell(B, cx, cy, 5.2, 3.8, KO, 3);
    for (let k = -3; k <= 3; k += 2) F.put(B, cx + k, cy + 1, KO[2]);
    // the head: a red crest, a glowing eye, the long curved bill (bone, black at the tip)
    F.ell(B, cx + 5, cy - 2, 2.8, 2.6, KO, 3);
    for (let k = 0; k < 3; k++) F.put(B, cx + 3 + k, cy - 5 - (k === 1 ? 1 : 0), HB[k === 1 ? 3 : 2]);
    F.put(B, cx + 6, cy - 3, U[5]);
    for (let k = 0; k < 6; k++) F.put(B, cx + 8 + k, cy - 2 + Math.round(k * k * 0.09), k > 3 ? O[1] : BO[4]);
    // near wing: brass, its shoulder a gear
    F.poly(B, up ? [[cx - 1, cy - 1], [cx - 4, cy - 11], [cx + 2, cy - 9], [cx + 3, cy - 2]] : [[cx - 1, cy], [cx - 7, cy + 5], [cx - 1, cy + 6], [cx + 3, cy + 1]], (x, y) => ((x + y) % 3 === 0 ? BR[5] : BR[4]), F.INK);
    F.put(B, cx, cy - 1, BR[6]); F.put(B, cx + 1, cy - 1, BR[2]);
    // feet, and the kit it wears
    F.put(B, cx, cy + 4, U[4]); F.put(B, cx + 2, cy + 4, U[4]);
    if (built) {
      if (kitId === "striker") { F.put(B, cx + 13, cy + 1, PAL.pk([255, 255, 255])); F.put(B, cx + 12, cy, O[5]); }
      else if (kitId === "gatherer") { F.rect(B, cx - 1, cy + 5, 4, 3, LH[2]); F.put(B, cx, cy + 6, LH[0]); F.put(B, cx + 2, cy + 6, LH[0]); }
      else if (kitId === "mender") { F.ell(B, cx + 2, cy + 3, 2, 1.6, LH, 3, { ink: false }); F.put(B, cx + 2, cy + 3, HB[3]); }
    }
  }
  const BUF = F.buf(30, 24);
  M.draw = function (ctx, ox, oy, t, g) {
    const kit = Gear.manuNow && Gear.manuNow(); if (!bird || !kit) return;
    const b = bird, x = b.x - ox, y = b.y - oy;
    ctx.fillStyle = "rgba(10,12,16,0.2)"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), 4, 1.5, 0, 0, TAU); ctx.fill();
    F.clear(BUF); paint(BUF, t, b.flap, kit.kit, true); F.outline(BUF); F.commit(BUF);
    const X = Math.round(x), Y = Math.round(y - b.z);
    if (b.face < 0) { ctx.save(); ctx.translate(X + 14, Y - 14); ctx.scale(-1, 1); ctx.drawImage(BUF.cv, 0, 0); ctx.restore(); } else ctx.drawImage(BUF.cv, X - 13, Y - 14);
    if (b.state === "dart") for (let k = 1; k < 5; k++) { ctx.globalAlpha = 0.4 - k * 0.08; ctx.fillStyle = "#ecd27a"; ctx.fillRect(Math.round(X - b.face * k * 4), Y - 2, 2, 1); }
    ctx.globalAlpha = 1;
    if (b.berry) { ctx.fillStyle = "#f74545"; ctx.fillRect(X + b.face * 6, Y + 2, 2, 2); }
    if (g && window.Level && Level.glowAt) Level.glowAt(g, X + b.face * 6, Y - 3, 8, "255,220,140", 0.35);
  };
  M.drawPerched = function (ctx, x, y, t) {
    const kit = Gear.manuNow && Gear.manuNow();
    F.clear(BUF); paint(BUF, t, Math.sin(t * 0.9) > 0.95 ? 0.4 : -1.4, kit ? kit.kit : "striker", !!kit); F.outline(BUF); F.commit(BUF);
    ctx.drawImage(BUF.cv, Math.round(x - 13), Math.round(y - 17));
  };
  const ICON = {};
  M.icon = function (kitId, built) {
    const key = kitId + (built ? 1 : 0); if (ICON[key]) return ICON[key];
    const B = F.buf(30, 24); paint(B, 0, -1.4, kitId, true); F.outline(B); F.commit(B);
    if (!built) { const c = document.createElement("canvas"); c.width = 30; c.height = 24; const x = c.getContext("2d"); x.globalAlpha = 0.35; x.drawImage(B.cv, 0, 0); return (ICON[key] = c); }
    return (ICON[key] = B.cv);
  };
})();
