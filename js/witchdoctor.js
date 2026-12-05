// ʻANĀʻANĀ reworked (the boss of the Heart, Section 3 level 3), after the user's concept (top-left of
// assets/Temple_enemies.png): a hulking sorcerer under a heavy cloak of cream kapa stamped in grey zigzags, a
// carved mask of bone ringed in orange-brown with its mouth open, a crown of bone spikes and black feathers,
// a necklace of skulls, grey hands, a staff of wood and bone ending in a blue crystal. Animated: he breathes,
// the cloak's hem swings, the staff moves with what he does, his arms rise when he prays.
// THE FIGHT, now: he cannot be killed. His power comes from an altar, and the fight is the altar: it has its
// own life, and a time limit (when the death prayer completes, everyone in the hall falls). He fights as he
// always did (all his attacks), growing fiercer as the altar breaks (his stages follow the altar's health, not
// his own). The golden altar is a lie: break it and the true one rises out of the floor at the hall's foot.
// When the true altar breaks, Kū comes for him (the scene): the god takes his servant and leaves you standing.
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2;
  const T = 32, TIME = 170;
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const H2 = K.hash2;
  // ---------------------------------------------------------------- the altars
  ST.wdaltar = { hp: 700, r: 16, mat: "stone", kb: 0, noStun: true, boss: true, big: 18, name: "THE GOLDEN ALTAR", colors: ["#e8b04a", "#7a1a2a", "#2a1a10"] };
  E.SETUP.wdaltar = (e) => { e.alerted = true; e.pulse = 0; e.real = 0; };
  AI.wdaltar = function (e, dt, t, P, L) { e.pulse += dt; e.moving = false; e.face = 1; };
  E.DRAW.wdaltar = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY), real = e.real, k = 1 - e.hp / e.max, R = 20;
    ctx.fillStyle = "rgba(6,4,8,0.45)"; ctx.beginPath(); ctx.ellipse(x, y, 24, 7, 0, 0, TAU); ctx.fill();
    // a stepped altar: gold (the false) or black stone wet with something red (the true), a fire on it
    const cols = real ? ["#1a1014", "#3a2028", "#5a3038", "#8a1a2a"] : ["#5a3a10", "#a8782a", "#e8b04a", "#fff0b0"];
    for (let s = 0; s < 3; s++) { const w = R - s * 5, h = 7; for (let yy = 0; yy < h; yy++) for (let xx = -w; xx <= w; xx++) { ctx.fillStyle = fl ? "#fff" : yy === 0 ? cols[3] : xx < -w + 2 ? cols[2] : xx > w - 3 ? cols[0] : cols[1]; ctx.fillRect(x + xx, y - s * h - yy, 1, 1); } }
    // cracks as it breaks
    ctx.strokeStyle = real ? "#ff3a4a" : "#3a2008"; ctx.lineWidth = 1; for (let c = 0; c < Math.floor(k * 6); c++) { ctx.beginPath(); ctx.moveTo(x - 14 + c * 5, y - 2); ctx.lineTo(x - 12 + c * 5 + (c % 2 ? 3 : -3), y - 12); ctx.lineTo(x - 13 + c * 5, y - 20); ctx.stroke(); }
    // the fire of the prayer on top: violet for the false, red-black for the true
    for (let j = 0; j < 16; j++) { const w = 8 - j * 0.45; ctx.fillStyle = real ? (j < 4 ? "#ff6a7a" : j < 9 ? "#a01428" : "#3a0612") : (j < 4 ? "#e8d8ff" : j < 9 ? "#a888ff" : "#5a3aa8"); ctx.fillRect(Math.round(x - w / 2 + Math.sin(t * 8 + j * 0.6) * 1.5), y - 22 - j, Math.max(1, Math.round(w)), 1); }
    if (g) L0.glow(g, x, y - 28, 70, real ? "200,30,50" : "160,120,255", 0.55);
    // the time left, burning over it
    const L = Level.cur; if (L && L.altarEnd) { const left = Math.max(0, L.altarEnd - t), s2 = Math.floor(left / 60) + ":" + String(Math.floor(left % 60)).padStart(2, "0"); ctx.font = "8px 'Pixelify Sans', monospace"; ctx.textAlign = "center"; ctx.fillStyle = left < 30 && Math.sin(t * 8) > 0 ? "#ff5a5a" : "#f0e0c0"; ctx.fillText(s2, x, y - 50); ctx.textAlign = "left"; }
  };
  E.ON_DEATH.wdaltar = (e) => {
    const L = Level.cur; if (!L) return; Combat.shake = 1;
    for (let k = 0; k < 50; k++) Combat.addPart({ x: e.x + (Math.random() - 0.5) * 30, y: e.y - 10, vx: (Math.random() - 0.5) * 200, vy: -Math.random() * 180, g: 300, life: 1, col: e.real ? (k % 2 ? "#3a2028" : "#ff3a4a") : (k % 2 ? "#e8b04a" : "#fff0b0"), size: 1 + (k % 2), kind: "debris" });
    if (!e.real) {
      // a lie: the scene (js/wdstory.js): the true altar rises, he calls his master up out of it, and Kū takes him
      if (E.WD_LIE && !Level.netGuest) { E.WD_LIE(e, L); return; }
      L.banner = { title: "THE GOLDEN ALTAR WAS A LIE", sub: "Something rises at the foot of the hall", t0: Combat.clock };
      if (Level.netGuest) return;
      const a = E.spawn("wdaltar", 25 * T, 76.4 * T, 0, L); if (!a) return; a.real = 1; a.name = "THE TRUE ALTAR"; a.hp = a.max = Math.round(a.max * 1.3); a.enter = "burst"; a.introT = 1.2; L.enemies.push(a);
      const ar = L.arenas.find((q) => q.altar); if (ar && ar.live) ar.live.push(a);
      L.altarEnd = Math.max(L.altarEnd || 0, Combat.clock + 70);
    } else {
      L.banner = { title: "THE TRUE ALTAR BREAKS", sub: "", t0: Combat.clock };
      const wd = L.enemies.find((q) => q.type === "anaana" && !q.dead);
      if (wd) { wd.state = "doomed"; wd.st = 0; wd.doomed = 1; }
      if (window.Story && Story.play) { Story.SCENES.kuConsumes = E.WD_SCENE; setTimeout(() => Story.play("kuConsumes"), 900); } else if (wd) wd.dead = true;
    }
  };
  // ---------------------------------------------------------------- the sorcerer, bound to his altar
  const ai0 = AI.anaana;
  AI.anaana = function (e, dt, t, P, L, api, d) {
    const ar = L.arenas.find((q) => q.altar);
    if (!ar) return ai0.call(this, e, dt, t, P, L, api, d);
    if (e.doomed) { e.moving = false; e.untouchable = true; return; }
    // the first moment: his altar wakes with him, and the death prayer begins
    if (!e.altarUp && !Level.netGuest) { e.altarUp = 1; e.boss = false; e.noBar = 1; const a = E.spawn("wdaltar", 25 * T, 58.6 * T, 0, L); if (a) { L.enemies.push(a); if (ar.live) ar.live.push(a); } L.altarEnd = Combat.clock + TIME; L.banner = { title: "HE CANNOT DIE", sub: "Break his altar before the death prayer is done", t0: t }; }
    // immortal: his strength is the altar's; his stages follow how broken it is
    const al = L.enemies.find((q) => q.type === "wdaltar" && !q.dead), frac = !al ? 0.05 : al.real ? 0.05 + 0.6 * (al.hp / al.max) : 0.67 + 0.33 * (al.hp / al.max);
    e.hp = Math.max(1, Math.round(e.max * frac)); e.armor = 0.0001;
    // the time runs out: the prayer completes
    if (L.altarEnd && Combat.clock > L.altarEnd && !L.prayerDone) { L.prayerDone = 1; L.banner = { title: "THE DEATH PRAYER IS COMPLETE", sub: "", t0: t }; Combat.flash = 1; Combat.flashCol = "120,20,60"; for (const q of E.alive || []) q._api.hurt(99, e.x, e.y, "curse"); }
    return ai0.call(this, e, dt, t, P, L, api, d);
  };
  // the fight put back (after a fall): the altar and its clock go too
  const reset0 = Level.resetFights;
  Level.resetFights = function (L) { if (L) { L.altarEnd = 0; L.prayerDone = 0; L.enemies.forEach((q) => { if (q.type === "wdaltar") { q.dead = true; q.gone = true; } }); } return reset0.apply(this, arguments); };

  // ---------------------------------------------------------------- his look, after the concept
  const CL = ["#6a5a44", "#a89878", "#d0c2a2", "#ece0c4"], ZZ = ["#4a4a4e", "#7a7a80"];
  function cloakPx(x, y, lx, ly) {
    // the kapa: bands of grey zigzag and chevron stamped on cream
    const band = Math.floor(y / 6) % 3, z = Math.abs(((x + (band === 1 ? y : -y) * 0.9) % 6 + 6) % 6 - 3);
    const l = (1 - lx) * 0.6 + (1 - ly) * 0.15 + PAL.bayer(x, y) * 0.15;
    if (band !== 2 && z < 0.8) return ZZ[l > 0.5 ? 1 : 0];
    return CL[Math.max(0, Math.min(3, Math.floor(l * 4)))];
  }
  function drawWD(e, ctx, ox, oy, t, g, introY, fl) {
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY - (e.z || 0)), f = e.face || 1, st = e.state || "";
    const pray = /pray|summon|rain|moon|tide|hex|lance|split|release/i.test(st), strike = /slam|strike|twirl|plant|spikes|skulls/i.test(st);
    const breath = Math.sin(t * 2) * 0.8, sway = Math.sin(t * 1.6) * 1.5;
    if (e.gone || st === "gone") return;
    ctx.fillStyle = "rgba(6,4,8,0.4)"; ctx.beginPath(); ctx.ellipse(x, Math.round(e.y - oy + introY), 16, 5, 0, 0, TAU); ctx.fill();
    const put = (px, py, c) => { ctx.fillStyle = fl ? "#ffffff" : c; ctx.fillRect(x + (f > 0 ? px : -px), y + py, 1, 1); };
    // the staff, behind the far hand: wood, bone at the head (a skull), the blue crystal at its foot
    const sa = strike ? -0.9 + Math.min(1, e.st * 3) * 1.6 : pray ? -0.25 : 0.08, sx = 16, sy = -40;
    for (let s = -14; s < 44; s++) { const px = Math.round(sx + Math.sin(sa) * s), py = Math.round(sy + Math.cos(sa) * s); put(px, py, s < -6 ? "#e8dcc0" : s % 9 === 0 ? "#3a2010" : "#7a4a24"); put(px + 1, py, s < -6 ? "#c8bca0" : "#5a3418"); }
    { const px = Math.round(sx + Math.sin(sa) * -16), py = Math.round(sy + Math.cos(sa) * -16); for (let yy = -4; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) if (xx * xx / 9 + yy * yy / 16 < 1) put(px + xx, py + yy, (xx === -1 || xx === 1) && yy === -1 ? "#1a1010" : "#e8dcc0"); }
    { const px = Math.round(sx + Math.sin(sa) * 46), py = Math.round(sy + Math.cos(sa) * 46); for (let k = 0; k < 5; k++) { put(px, py + k, k < 2 ? "#e8fbff" : "#5ac8ff"); put(px + 1, py + k, "#2a8acc"); } if (g) L0.glow(g, x + (f > 0 ? px : -px), y + py + 2, 14, "90,200,255", 0.7); }
    // the cloak: a heavy bell from the shoulders to the floor, its hem swinging
    for (let yy = -38; yy <= 0; yy++) {
      const k = (yy + 38) / 38, w = 9 + k * 9 + (yy > -4 ? sway * (yy + 4) / 4 * 0.5 : 0);
      for (let xx = -w; xx <= w; xx++) { if (yy > -3 && H2(Math.round(xx), 0, 9) > 0.75 && yy > -1) continue; put(Math.round(xx + sway * k * 0.4), yy, cloakPx(Math.round(xx) + 40, yy + 60, (xx + w) / (2 * w), k)); }
    }
    // the front opening: the dark robe beneath, grey feet
    for (let yy = -26; yy <= -1; yy++) for (let xx = -2; xx <= 2; xx++) put(xx, yy, xx === -2 ? "#2a302a" : "#3a4038");
    put(-4, 0, "#8a8478"); put(-3, 0, "#8a8478"); put(3, 0, "#8a8478"); put(4, 0, "#8a8478");
    // the arms: grey hands with bracelets, raised in prayer or resting
    for (const s of [-1, 1]) { const hx = s * (pray ? 14 : 11), hy = pray ? -46 : -20; for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 4; xx++) put(hx + xx * s - (s > 0 ? 0 : 0), hy + yy, yy === 0 ? "#d0c2a2" : "#8a8478"); put(hx, hy + 5, "#6a6458"); }
    // the shoulders hunched under it; the skull necklace
    for (let xx = -10; xx <= 10; xx++) put(xx, -38 + Math.round(Math.abs(xx) * 0.15) + Math.round(breath), CL[2]);
    for (let k = 0; k < 5; k++) { const nx = -8 + k * 4, ny = -36 + Math.abs(k - 2) * 2; for (let yy = 0; yy < 3; yy++) for (let xx = 0; xx < 3; xx++) put(nx + xx, ny + yy, yy === 1 && xx !== 1 ? "#1a1010" : "#e8dcc0"); put(nx + 1, ny - 1, "#b8622a"); }
    // the mask: an oval of bone ringed in orange-brown, dark eyes, the mouth open; the crown of bone spikes and
    // black feathers fanned behind it
    const mx = 0, my = -46 + Math.round(breath);
    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.28, len = 12 + (k % 2) * 4; for (let s = 0; s < len; s++) put(Math.round(mx + Math.cos(a) * (6 + s)), Math.round(my - 4 + Math.sin(a) * (6 + s)), k % 2 ? "#3a3a40" : (s > len - 3 ? "#ffffff" : "#e8dcc0")); }
    for (let yy = -8; yy <= 8; yy++) for (let xx = -6; xx <= 6; xx++) { const r = xx * xx / 36 + yy * yy / 64; if (r > 1) continue; put(mx + xx, my + yy, r > 0.72 ? "#b8622a" : r > 0.6 ? "#7a3a14" : "#e8dcc0"); }
    put(mx - 3, my - 2, "#1a1010"); put(mx - 2, my - 2, "#1a1010"); put(mx + 2, my - 2, "#1a1010"); put(mx + 3, my - 2, "#1a1010");
    for (let yy = 2; yy <= 5; yy++) for (let xx = -2; xx <= 2; xx++) put(mx + xx, my + yy, yy === 2 || Math.abs(xx) === 2 ? "#5a2a10" : "#14080a");
    if (pray && Math.sin(t * 10) > 0) { put(mx - 2, my - 2, "#c8a8ff"); put(mx + 2, my - 2, "#c8a8ff"); }
    if (g) L0.glow(g, x, y - 40, 40, "150,110,255", pray ? 0.5 : 0.2);
  }
  E.DRAW.anaana = drawWD; E.drawWD = drawWD;
  // the scene: Kū comes for his servant
  {
    const WD_SCENE = async (c) => {
      if (Cine.CAST && !Cine.CAST.anaana) Cine.CAST.anaana = { name: "ʻAnāʻanā", col: "#a888ff" };
      const L = Level.cur, wd = L && L.enemies.find((q) => q.type === "anaana" && !q.dead); const wx = wd ? wd.x : 25 * T, wy = wd ? wd.y : 66 * T;
      await c.bars(true); await c.pan(wx, wy - 30, 1);
      await c.say("anaana", "No... no, the altar... I can make another. Give me time. Master, I kept your heart burning all these years!", { shout: true });
      c.sfx("thunder"); c.shake(0.6);
      const ku = c.actor("ku", { id: "ku", x: wx, y: wy - 20, h: 150, alpha: 0, form: 0.1, draw: (ctx, x, y, t, a) => Gods.drawKu(ctx, x, y, t, { form: a.form, alpha: a.alpha }) });
      for (let k = 0; k <= 20; k++) { ku.alpha = k / 20 * 0.85; await c.wait(0.05); }
      await c.say("ku", "You kept it burning for yourself, little priest. You fed on what should have fed me.");
      await c.say("anaana", "I... I only...");
      await c.say("ku", "Come here.");
      c.sfx("fire"); c.flash("120,20,60", 0.7);
      c.do(() => { if (wd) { wd.gone = true; } });
      for (let k = 0; k < 12; k++) { ku.form = 0.1 + k * 0.012; c.shake(0.15); await c.wait(0.08); }
      c.do(() => { if (wd) { if (Enemies.death) Enemies.death(wd); wd.dead = true; wd.gone = true; } const ar = L && L.arenas.find((q) => q.altar); if (ar) { const [x0, y0, x1, y1] = ar.rect; for (const q of L.enemies) if (!q.dead && q.x > x0 * T && q.x < (x1 + 1) * T && q.y > y0 * T && q.y < (y1 + 1) * T) { q.dead = true; q.gone = true; } } });
      await c.pan(G0().player.x, G0().player.y - 40, 1);
      c.emote("hero", "!", 1.2);
      await c.say("ku", "And you. The one who carries. Not yet.");
      for (let k = 0; k <= 20; k++) { ku.alpha = 0.85 * (1 - k / 20); await c.wait(0.05); }
      c.remove("ku"); await c.release(0.6); await c.bars(false);
    };
    E.WD_SCENE = WD_SCENE;
  }
  const G0 = () => window.__G;
  if (window.Cine && Cine.CAST && !Cine.CAST.anaana) Cine.CAST.anaana = { name: "ʻAnāʻanā", col: "#a888ff" };
})();
