// ʻAnāʻanā's scenes (the Heart, Section 3 level 3). Before the fight he kneels at his golden altar, praying; you
// walk up and speak to him (the fight waits for it). Break the golden altar and the fight stops: it was a lie,
// the true altar rises at the foot of the hall, he calls his master up out of it, and Kū comes and takes him.
// There is no fight at the true altar: the god is summoned, and the god decides.
(function () {
  const T = 32, TAU = Math.PI * 2, G = () => window.__G, F = (k) => Gear.flag(k), E = window.Enemies;
  const WD = { x: 25 * T, y: 62 * T }, GOLD = { x: 25 * T, y: 58.6 * T }, TRUE = { x: 25 * T, y: 76.4 * T };
  if (Cine.CAST && !Cine.CAST.anaana) Cine.CAST.anaana = { name: "ʻAnāʻanā", col: "#a888ff" };
  const isHeart = (L) => L && L.name === "heart";
  const altarArena = (L) => L && L.arenas.find((q) => q.altar);
  // him, drawn by his own painter (js/witchdoctor.js) as an actor of the scene
  const wdDraw = (ctx, x, y, t, a) => { ctx.save(); ctx.globalAlpha = a.alpha === undefined ? 1 : a.alpha; const w = a._wdE || (a._wdE = {}); Object.assign(w, { x, y, state: a.st || "", st: a.stt || 0, face: a.face || 1, z: a.z || 0 }); E.drawWD(w, ctx, 0, 0, t, null, 0, false); ctx.restore(); };
  // an altar, gold or the true one, as the scene's prop (its fire alive)
  function altarDraw(ctx, x, y, t, real, rise, broken) {
    const cols = real ? ["#1a1014", "#3a2028", "#5a3038", "#8a1a2a"] : ["#5a3a10", "#a8782a", "#e8b04a", "#fff0b0"], R = 20;
    ctx.save(); ctx.beginPath(); ctx.rect(x - 40, y - 80, 80, 81); ctx.clip();
    const yy0 = y + Math.round((1 - rise) * 26);
    ctx.fillStyle = "rgba(6,4,8,0.45)"; ctx.beginPath(); ctx.ellipse(x, y, 24, 7, 0, 0, TAU); ctx.fill();
    if (broken) {
      // the golden one split, its gold peeled back, painted wood showing under it
      for (let k = 0; k < 9; k++) { const bx = x - 22 + k * 5, by = y - (k % 3) * 2; ctx.fillStyle = k % 2 ? "#6a4a2a" : "#8a6a3a"; ctx.fillRect(bx, by - 5, 5, 5); ctx.fillStyle = "#e8b04a"; if (k % 3 === 0) ctx.fillRect(bx + 1, by - 6, 3, 1); }
      ctx.restore(); return;
    }
    for (let s = 0; s < 3; s++) { const w = R - s * 5, h = 7; for (let yy = 0; yy < h; yy++) for (let xx = -w; xx <= w; xx++) { ctx.fillStyle = yy === 0 ? cols[3] : xx < -w + 2 ? cols[2] : xx > w - 3 ? cols[0] : cols[1]; ctx.fillRect(x + xx, yy0 - s * h - yy, 1, 1); } }
    for (let j = 0; j < 16; j++) { const w = 8 - j * 0.45; ctx.fillStyle = real ? (j < 4 ? "#ff6a7a" : j < 9 ? "#a01428" : "#3a0612") : (j < 4 ? "#e8d8ff" : j < 9 ? "#a888ff" : "#5a3aa8"); ctx.fillRect(Math.round(x - w / 2 + Math.sin(t * 8 + j * 0.6) * 1.5), yy0 - 22 - j, Math.max(1, Math.round(w)), 1); }
    ctx.restore();
  }
  // ---- before you speak to him: he kneels at the golden altar, praying, and the violet fire answers
  const d0 = Story.drawables;
  Story.drawables = function (sc) {
    const out = d0 ? d0(sc) : [], L = Level.cur;
    if (sc !== "level" || !isHeart(L) || F("seen_wdMeet") || Cine.actors.has("anaana")) return out;
    const a = altarArena(L); if (!a || a.state !== "idle") return out;
    out.push({ x: GOLD.x, y: GOLD.y, draw: (ctx, ox, oy, t, g) => { altarDraw(ctx, Math.round(GOLD.x - ox), Math.round(GOLD.y - oy), t, false, 1); if (g && Level.glowAt) Level.glowAt(g, GOLD.x - ox, GOLD.y - oy - 28, 70, "160,120,255", 0.5); } });
    out.push({ x: WD.x, y: WD.y, draw: (ctx, ox, oy, t) => wdDraw(ctx, Math.round(WD.x - ox), Math.round(WD.y - oy), t, { st: "pray", face: 1 }) });
    return out;
  };
  // ---- walking up to him: a word with him first (the fight waits for it)
  const tick0 = Story.levelTick;
  Story.levelTick = function (L, P) {
    if (isHeart(L) && !F("seen_wdMeet") && window.Cine && !Cine.active && !G().fadeBusy()) {
      const a = altarArena(L);
      if (a) { a.cine = "wdMeet"; const d = Math.hypot(P.x - WD.x, P.y - WD.y);
        if (d < 64) { G().setPrompt(WD.x, WD.y - 70); if (G().pressedE()) { Story.play("wdMeet"); return true; } } }
    }
    return tick0 ? tick0(L, P) : false;
  };
  // (the fight's scene is set as the land is entered, before anyone can walk into it)
  const load0 = Level.load;
  Level.load = function (name) { const L = load0.apply(this, arguments); if (isHeart(L)) { const a = altarArena(L); if (a) a.cine = "wdMeet"; } return L; };
  const ac0 = Story.arenaCine;
  Story.arenaCine = (a, L) => (a.cine === "wdMeet" ? !F("seen_wdMeet") : ac0(a, L));
  Story.SCENES.wdMeet = async (c) => {
    const P0 = G().player;
    const wd = c.actor("anaana", { x: WD.x, y: WD.y, h: 80, st: "pray", face: 1, draw: wdDraw });
    const gold = c.actor("goldAltar", { x: GOLD.x, y: GOLD.y - 1, h: 40, draw: (ctx, x, y, t) => altarDraw(ctx, x, y, t, false, 1) });
    await c.bars(true);
    await c.pan(WD.x, WD.y - 40, 2.2);
    c.sfx("chant");
    await c.wait(1.4);
    await c.say("narrator", "Under the sun stone, at the heart of the temple, the sorcerer kneels before a golden altar. He is praying. The fire on the altar answers him in violet.");
    await c.wait(0.8);
    await c.heroWalk(WD.x + 30, WD.y + 52, 34);
    c.hero(WD.x + 30, WD.y + 52, "up");
    await c.wait(1);
    c.do(() => { wd.st = ""; });
    await c.wait(1.2);
    c.do(() => { wd.face = 1; });
    await c.say("anaana", "Ah. The one who carries.");
    await c.wait(0.6);
    await c.say("anaana", "You've come such a long way to interrupt an old man at his prayers.");
    await c.pan(WD.x + 10, WD.y - 20, 1.4);
    await c.say("anaana", "The chant-stones. Your people in their cages. The shards your trader carried home in his pockets. Did you never wonder who wanted them? And why?");
    await c.wait(0.6);
    await c.say("anaana", "There is a god under your island. Kū, who was broken into nine pieces and buried by the old ones, so that the war in him would sleep.");
    await c.say("anaana", "I have kept his heart warm in this temple for forty years. Every raid, every death on these islands, is a prayer to him. I only... say them for him.");
    c.do(() => { wd.st = "pray"; }); c.sfx("chant"); c.shake(0.2);
    await c.wait(1);
    await c.pan(GOLD.x, GOLD.y - 34, 1.2);
    await c.say("narrator", "The violet fire leans toward you, like a dog that has caught a scent.");
    await c.pan(WD.x, WD.y - 30, 1);
    await c.say("anaana", "This prayer is for Kuleana. When it is finished, everyone who stands in this hall will fall. And then your island, the way a wave falls.", { whisper: true });
    c.emote("hero", "!", 1.4);
    await c.wait(1.2);
    c.do(() => { wd.st = ""; });
    await c.say("anaana", "Strike me, if you like. I cannot die while the altar burns.");
    await c.wait(0.4);
    c.do(() => { wd.st = "summon"; }); c.shake(0.9); c.flash("160,120,255", 0.6); c.sfx("warcry");
    await c.say("anaana", "Come, then! Show my master what you are!", { shout: true });
    await c.wait(0.4);
    c.remove("anaana"); c.remove("goldAltar");
    await c.release(0.8); await c.bars(false);
  };
  // ---- the golden altar breaks: the lie, the true altar, Kū
  E.WD_LIE = function (altar, L) {
    if (window.Cine && Cine.active) return;
    L.altarEnd = 0;
    setTimeout(() => Story.play("wdLie"), 700);
  };
  Story.SCENES.wdLie = async (c) => {
    const L = Level.cur, wdE = L && L.enemies.find((q) => q.type === "anaana" && !q.dead), P0 = G().player;
    const wx = wdE ? wdE.x : WD.x, wy = wdE ? wdE.y : WD.y;
    c.do(() => { if (wdE) wdE.gone = true; for (const q of L.enemies) if (!q.dead && q.type !== "anaana") { q.dead = true; q.gone = true; } L.altarEnd = 0; });
    const wd = c.actor("anaana", { x: wx, y: wy, h: 80, st: "", face: wx < GOLD.x ? 1 : -1, draw: wdDraw });
    c.actor("goldWreck", { x: GOLD.x, y: GOLD.y, h: 20, draw: (ctx, x, y, t) => altarDraw(ctx, x, y, t, false, 1, true) });
    await c.bars(true);
    await c.pan(GOLD.x, GOLD.y - 20, 1.6);
    await c.wait(1);
    await c.say("narrator", "The golden altar splits down its middle, and the gold sloughs off it like old skin. Underneath it is only painted wood.");
    await c.wait(0.8);
    await c.pan(wx, wy - 30, 1.2);
    c.emote("anaana", "...", 1.6); await c.wait(1.4);
    await c.say("anaana", "Ha. Ha ha. Gold.");
    await c.say("anaana", "You broke gold. Did you think I'd set my master's heart where any fool with a club could reach it?");
    await c.wait(0.6);
    // the floor at the foot of the hall heaves: the true altar
    c.sfx("stone"); c.shake(0.9);
    await c.pan(TRUE.x, TRUE.y - 30, 1.8);
    const tru = c.actor("trueAltar", { x: TRUE.x, y: TRUE.y, h: 40, rise: 0, draw: (ctx, x, y, t, a) => altarDraw(ctx, x, y, t, true, a.rise) });
    for (let k = 0; k <= 30; k++) { tru.rise = k / 30; if (k % 6 === 0) { c.shake(0.3); for (let j = 0; j < 6; j++) Combat.addPart({ x: TRUE.x + (Math.random() - 0.5) * 40, y: TRUE.y, vx: (Math.random() - 0.5) * 80, vy: -40 - Math.random() * 70, g: 260, life: 0.8, col: j % 2 ? "#3a2028" : "#6a5a5a", size: 1, kind: "debris" }); } await c.wait(0.07); }
    c.flash("200,30,50", 0.5);
    await c.wait(0.8);
    await c.say("narrator", "At the foot of the hall the flagstones heave apart, and something black rises through them: an altar, wet and red, burning with a fire the colour of an old wound.");
    await c.wait(0.6);
    await c.pan((wx + TRUE.x) / 2, (wy + TRUE.y) / 2 - 30, 1.2);
    await c.say("anaana", "No more waiting on the prayer. I've waited forty years. I'll call him up myself.");
    c.do(() => { wd.st = ""; });
    await c.walk("anaana", TRUE.x, TRUE.y - 26, 60);
    c.do(() => { wd.face = 1; wd.st = "pray"; }); c.sfx("chant");
    await c.pan(TRUE.x, TRUE.y - 50, 1);
    await c.wait(1.2);
    c.do(() => { wd.st = "summon"; }); c.shake(0.4);
    await c.say("anaana", "Kū! Lord of the red mouth! Your servant has kept your fire!", { shout: true });
    await c.say("anaana", "Come up! Come up and take this island!", { shout: true });
    // the fire stands up
    c.sfx("thunder"); c.shake(1); c.flash("255,80,60", 0.7);
    const pillar = c.fx((ctx, ox, oy, t, gl, age) => { const h = Math.min(170, age * 120), x = TRUE.x - ox, y = TRUE.y - 22 - oy; for (let yy = 0; yy < h; yy++) { const w = 14 * (1 - yy / 200) + Math.sin(yy * 0.3 + t * 10) * 2; ctx.fillStyle = yy % 4 === 0 ? "#ffb08a" : yy % 3 ? "#c01a2a" : "#5a0a14"; ctx.fillRect(Math.round(x - w / 2 + Math.sin(yy * 0.15 + t * 6) * 3), Math.round(y - yy), Math.max(1, Math.round(w)), 1); } if (gl && Level.glowAt) Level.glowAt(gl, x, y - h / 2, 90, "255,60,50", 0.6); });
    await c.wait(1.6);
    const ku = c.actor("ku", { id: "ku", x: TRUE.x, y: TRUE.y - 40, h: 150, alpha: 0, form: 0.15, draw: (ctx, x, y, t, a) => Gods.drawKu(ctx, x, y, t, { form: a.form, alpha: a.alpha }) });
    for (let k = 0; k <= 30; k++) { ku.alpha = k / 30 * 0.9; if (k % 8 === 0) c.shake(0.25); await c.wait(0.06); }
    pillar();
    await c.pan(TRUE.x, TRUE.y - 90, 1.4);
    await c.say("narrator", "The fire stands up. It has shoulders. It has a face.");
    await c.wait(1);
    c.do(() => { wd.st = ""; });
    await c.say("anaana", "Master... master, you came. Forty years, I kept it warm for you...");
    await c.wait(0.8);
    await c.say("ku", "You kept it warm for yourself, little priest. You fed on what should have fed me.");
    await c.say("anaana", "I... I only...");
    await c.wait(1);
    await c.say("ku", "Come here.");
    // he is drawn up into the fire
    c.sfx("fire"); c.flash("120,20,60", 0.8);
    for (let k = 0; k < 24; k++) { wd.y -= 2; wd.alpha = 1 - k / 24; ku.form = 0.15 + k * 0.008; c.shake(0.15); await c.wait(0.07); }
    c.remove("anaana");
    c.do(() => { if (wdE) { if (Enemies.death) Enemies.death(wdE); wdE.dead = true; wdE.gone = true; } const ar = altarArena(L); if (ar) { const [x0, y0, x1, y1] = ar.rect; for (const q of L.enemies) if (!q.dead && q.x > x0 * T && q.x < (x1 + 1) * T && q.y > y0 * T && q.y < (y1 + 1) * T) { q.dead = true; q.gone = true; } } });
    await c.wait(1.2);
    await c.pan(P0.x, P0.y - 50, 1.6);
    c.emote("hero", "!", 1.4); await c.wait(1);
    await c.say("ku", "And you. The one who carries.");
    await c.wait(0.8);
    await c.say("ku", "You will bring me the rest of me. You won't mean to. But you will.");
    await c.say("ku", "Not yet.");
    await c.pan(TRUE.x, TRUE.y - 70, 1.2);
    for (let k = 0; k <= 30; k++) { ku.alpha = 0.9 * (1 - k / 30); tru.rise = 1 - k / 30 * 0.6; await c.wait(0.06); }
    c.remove("ku"); c.remove("trueAltar"); c.remove("goldWreck");
    await c.wait(0.8);
    await c.say("narrator", "The fire goes out. The hall is silent, but for the sun stone overhead, ticking as it cools.");
    await c.release(1.2); await c.bars(false);
  };
})();
