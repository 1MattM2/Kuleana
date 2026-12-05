// Section 6's story: down the gorge into the abyss, the people found and lost again, the trickster's games,
// the god at the bottom, and the way home. Scenes play through js/cine.js; flags live in Gear.ext().flags.
//   THE LABYRINTH  the people huddled by a fire at the bottom of the fall: grief, a quarrel, Pono's confession,
//                  the chiefess's story of what Kuleana was built on. Kawika and Kekoa scout ahead (what they
//                  find shows on the fogged map). Something wearing your face runs on ahead. The people are
//                  taken one by one while you're away from the fire; your companion falls behind and is gone.
//                  Māui shows himself in a chamber of the old ones. The Mirror, and the way on.
//   THE ARENA      an old man in the antechamber offers to carry your burdens (walk away and he stops you:
//                  you already knew). He takes only your sky-weapons (Starfall, Koʻi-Lua, the hammer if you have
//                  it) and breaks them into shards: he wants a show, not a slaughter. Your people are in a nook as
//                  his audience; Kekoa, Kawika and Pono come out onto the sand and fight beside you, Lehua throws
//                  you gourds when you're hurt. Pieces of sky drop in the fight: talk to Kamaka and he hammers a
//                  sky-weapon back together for every three. The rift and the Amalgam; it leaves six shards of
//                  night: take them to Kamaka and he finishes every weapon still broken, then the plasma hammer
//                  and the white cloth; the seal that only the hammer breaks.
//   THE GREAT HALL the gulch, a shrine (the checkpoint), Māui in his own skin, the abyssal hall over the chasm,
//                  Kū (the reveal: the ninth shard; Māui fed to the fire), the fight, the ending.
(function () {
  const AS = (window.AbyssStory = {});
  const T = 32, TAU = Math.PI * 2, G = () => window.__G, F = (k) => Gear.flag(k), set = (k, v) => Gear.setFlag(k, v);
  const S = Story.SCENES;
  const PEOPLE = ["chief", "builder", "vendor", "smith", "medic", "explorer", "warrior"];
  const NAMES = { chief: "Aliʻi Nohea", builder: "Pono", vendor: "Makani", smith: "Kamaka", medic: "Lehua", explorer: "Kawika", warrior: "Kekoa" };
  // where they are: by the fire in the labyrinth's Landing until taken, then in the arena's nook
  const LANDING = { chief: [10.6, 6.2], builder: [11.6, 8.6], vendor: [7.6, 9.6], smith: [9.4, 10.2], medic: [12.6, 6.8], explorer: [8.2, 5.0], warrior: [13.0, 9.4] };
  const NOOK = { chief: [9.4, 22.4], builder: [11.8, 24.6], vendor: [7.4, 26.2], smith: [12.2, 28.4], medic: [8.4, 29.2], explorer: [10.6, 31.0], warrior: [13.4, 26.4] };
  const taken = (w) => F("taken_" + w);
  // ---------------------------------------------------------------- the people, drawn in the levels
  AS.drawables = function (scene) {
    if (scene !== "level" || !Level.cur) return [];
    const L = Level.cur, out = [], t = G().time();
    const at = L.name === "labyrinth" ? (w) => (!taken(w) && !(w === "explorer" || w === "warrior") || (w === "explorer" || w === "warrior") && !F("scoutsOut") ? LANDING[w] : null) : L.name === "arena" ? (w) => NOOK[w] : null;
    if (!at) return out;
    for (const w of PEOPLE) {
      if (window.Cine && Cine.actors.has(w)) continue;
      if (L.name === "arena" && window.Companions && Companions.allies && Companions.allies().some((a) => a.who === w && !a.gone)) continue;
      const p = at(w); if (!p) continue;
      const x = p[0] * T, y = p[1] * T, fx = (L.name === "labyrinth" ? 9 : 9) * T, fy = (L.name === "labyrinth" ? 7 : 24) * T, dir = Math.abs(fx - x) > Math.abs(fy - y) ? "side" : fy < y ? "back" : "front";
      out.push({ x, y, draw: (ctx, ox, oy) => { const img = Cine.frame(w, dir, 0); if (!img) return; ctx.save(); ctx.translate(Math.round(x - ox), Math.round(y - oy + Math.sin(t * 1.5 + x) * 0.4)); if (dir === "side" && fx < x) ctx.scale(-1, 1); ctx.drawImage(img, -Math.round(img.width / 2), -img.height + 2); ctx.restore(); } });
    }
    // Kamaka's forge-bits and the pieces on the floor
    for (const b of AS.bits) if (!b.got) out.push({ x: b.x, y: b.y, draw: (ctx, ox, oy) => { const X = Math.round(b.x - ox), Y = Math.round(b.y - oy); ctx.fillStyle = "#3a3448"; ctx.fillRect(X - 4, Y - 4, 8, 4); ctx.fillStyle = "#c8c0d8"; ctx.fillRect(X - 4, Y - 4, 8, 1); ctx.fillStyle = "#e8b04a"; ctx.fillRect(X - 1, Y - 6, 2, 2); if (Math.sin(t * 4 + b.x) > 0.7) { ctx.fillStyle = "#ffffff"; ctx.fillRect(X + 3, Y - 7, 1, 1); } } });
    // the old man in the antechamber (until he shows what he is)
    if (L.name === "arena" && !F("trapSprung")) { const x = 40.5 * T, y = 53.6 * T; out.push({ x, y, draw: (ctx, ox, oy) => AS.drawOldMan(ctx, x - ox, y - oy, t) }); }
    return out;
  };
  // the old man: bent, a kapa cloak, white hair, a staff with a small light in its crook
  AS.drawOldMan = function (ctx, x, y, t) {
    x = Math.round(x); y = Math.round(y);
    ctx.fillStyle = "rgba(6,4,10,0.35)"; ctx.beginPath(); ctx.ellipse(x, y, 8, 3, 0, 0, TAU); ctx.fill();
    for (let yy = 0; yy < 22; yy++) { const w = 4 + yy * 0.22; for (let xx = -w; xx <= w; xx++) { ctx.fillStyle = (Math.floor(xx + yy * 0.5) % 4 + 4) % 4 === 0 ? "#6a4a2a" : yy > 18 ? "#4a3220" : "#8a6440"; ctx.fillRect(Math.round(x + xx), y - yy, 1, 1); } }
    ctx.fillStyle = "#8a6450"; ctx.fillRect(x - 3, y - 28, 6, 6); ctx.fillStyle = "#e8e4dc"; ctx.fillRect(x - 4, y - 30, 8, 3); ctx.fillRect(x - 4, y - 28, 2, 5); ctx.fillRect(x - 2, y - 23, 5, 2);
    ctx.fillStyle = "#1a1010"; ctx.fillRect(x, y - 26, 1, 1); ctx.fillRect(x + 2, y - 26, 1, 1);
    ctx.fillStyle = "#5a3a1e"; ctx.fillRect(x + 7, y - 34, 1, 34); ctx.fillRect(x + 5, y - 36, 3, 2);
    ctx.fillStyle = Math.sin(t * 3) > 0 ? "#9af8ff" : "#5ae8ff"; ctx.fillRect(x + 5, y - 38, 2, 2);
  };
  AS.bits = [];
  // ---------------------------------------------------------------- the gear the trickster takes, and what Kamaka gives back
  const ex = () => Gear.ext();
  // (changed after playtesting) he takes only what's made of the sky: Starfall, Koʻi-Lua, the hammer if you have it,
  // and breaks each into shards in his hand. Your other weapons, your cloth, your talismans and your heals stay
  const SKY = ["starfall", "lua", "hamaa"];
  AS.SKY = SKY;
  function stealGear() {
    const sky = [...Combat.unlocked].filter((w) => SKY.includes(w));
    ex().stolen = { weapons: sky }; ex().bits = 0;
    for (const w of sky) Combat.unlocked.delete(w);
    Combat.loadout = Combat.loadout.filter((w) => !SKY.includes(w)); if (!Combat.loadout.length) { Combat.unlocked.add("spear"); Combat.loadout = ["spear"]; }
    Combat.cur = Combat.indexOf(Combat.loadout[0]); Combat.ensureOpen && Combat.ensureOpen();
    Gear.changed(); G().refreshGear && G().refreshGear();
  }
  const stillBroken = () => ((ex().stolen && ex().stolen.weapons) || []).filter((w) => !Combat.unlocked.has(w));
  function giveOne(w) { Combat.gain(w); if (!Combat.loadout.includes(w) && Combat.loadout.length < (Combat.LOADOUT_MAX || 5)) Combat.loadout.push(w); Gear.changed(); G().refreshGear && G().refreshGear(); }
  // ---------------------------------------------------------------- each frame in the abyss
  const tick0 = Story.levelTick;
  Story.levelTick = function (L, P) {
    if (L && L.def.abyss) { const r = abyssTick(L, P); if (r) return true; }
    return tick0(L, P);
  };
  const say = (L, title, sub) => { L.banner = { title, sub, t0: G().time() }; };
  function abyssTick(L, P) {
    const t = G().time(), cine = window.Cine && Cine.active, busy = cine || G().fadeBusy();
    // checkpoints: a shrine of the old ones before each great fight
    for (const a of L.arenas) if (a.checkpoint && !L["cp_" + a.title] && Math.hypot(P.x - a.checkpoint[0] * T, P.y - a.checkpoint[1] * T) < 90) { L["cp_" + a.title] = 1; L.checkpoint = { wake: { x: a.checkpoint[0] * T, y: a.checkpoint[1] * T + 20 } }; say(L, "A SHRINE OF THE OLD ONES", "If you fall, you'll wake here"); }
    if (busy) return false;
    if (L.name === "labyrinth") return labyrinthTick(L, P, t);
    if (L.name === "arena") return arenaTick(L, P, t);
    if (L.name === "hall") return hallTick(L, P, t);
    return false;
  }
  // ---- the labyrinth
  function labyrinthTick(L, P, t) {
    if (!F("seen_pitArrive")) { Story.play("pitArrive"); return true; }
    // something with your face, running on ahead (early, every time)
    if (!L.doppel && Math.hypot(P.x - 6.5 * T, P.y - 6.5 * T) > 7 * T) { L.doppel = 1; doppel(L, P); }
    // the scouts' reports: each opens a stretch of the map toward the way on
    const WP = [[47.5, 15.5], [77.5, 9.5], [27.5, 49.5], [84.5, 56.5]];
    L.scoutT = (L.scoutT ?? 12) - 1 / 60;
    if (F("scoutsOut") && L.scoutT < 0 && (L.scoutN || 0) < WP.length) {
      const k = L.scoutN = (L.scoutN || 0) + 1, [wx, wy] = WP[k - 1]; L.scoutT = 22;
      reveal(L, wx, wy, 9); for (let s = 0; s < 1; s += 0.05) reveal(L, 6.5 + (wx - 6.5) * s, 6.5 + (wy - 6.5) * s, 2.2);
      const lines = [["KAWIKA, FROM THE DARK", "\"A hall to the east. Something's waiting in it. It's on your map.\""], ["KEKOA, FAR OFF", "\"There's a chamber north-east with a carving in it. I don't like it.\""], ["KAWIKA", "\"Pits to the south-west. Bones. Go careful.\""], ["KEKOA", "\"I found the way out, south-east. There's something in it with... no. Come and see.\""]][k - 1];
      say(L, lines[0], lines[1]);
    }
    // the people taken, one by one, while you're away from the fire
    const doneB = L.arenas[0] && L.arenas[0].state === "done", doneD = L.arenas[1] && L.arenas[1].state === "done";
    if (doneB && !taken("vendor")) { takeAway(L, ["vendor", "smith"], "MAKANI AND KAMAKA ARE GONE", "A scream echoes back down the corridors from the fire"); }
    if (Math.hypot(P.x - 77.5 * T, P.y - 9.5 * T) < 5 * T && !F("seen_mauiChamber")) { Story.play("mauiChamber"); return true; }
    if (F("seen_mauiChamber") && !taken("medic") && t - (L.chamberT || (L.chamberT = t)) > 6) takeAway(L, ["medic", "chief"], "LEHUA AND THE CHIEFESS ARE GONE", "Nothing left by the fire but their footprints");
    if (doneD && !taken("builder")) takeAway(L, ["builder"], "PONO IS GONE", "His adze lies by the fire");
    if (Math.hypot(P.x - 84.5 * T, P.y - 56.5 * T) < 9 * T && !taken("explorer")) takeAway(L, ["explorer", "warrior"], "THE SCOUTS' VOICES STOP", "Kawika's, mid-word. Then Kekoa's");
    return false;
  }
  function reveal(L, cx, cy, r) { if (!L.seen) return; const W2 = L.def.map[0].length, H3 = L.def.map.length; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const x = Math.round(cx + i), y = Math.round(cy + j); if (x >= 0 && y >= 0 && x < W2 && y < H3 && i * i + j * j <= r * r) L.seen[y * W2 + x] = 1; } }
  function takeAway(L, who, title, sub) { for (const w of who) set("taken_" + w); say(L, title, sub); window.Ambience && Ambience.sfx && Ambience.sfx("scream"); Combat.shake = Math.min(1, Combat.shake + 0.2); }
  // the one wearing your face: it stands up ahead, looks back at you, and runs into the dark
  function doppel(L, P) {
    const tm = L.r3 && L.r3.tm; let best = null;
    for (let k = 0; k < 40 && !best; k++) { const a = Math.atan2(68 * T - P.y, 94 * T - P.x) + (Math.random() - 0.5) * 1.2, d = 5 * T + Math.random() * 2 * T, x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d; if (!Level.solidAt(x, y) && Level.walkable(x, y)) best = { x, y, a }; }
    if (!best) return;
    L.fx.push({ kind: "doppel", x: best.x, y: best.y, x2: best.a, t: 0, dur: 3.2 });
    say(L, "", "Someone up ahead... with your face?");
  }
  Enemies.FX.doppel = { draw(ctx, r, ox, oy, t) {
    const u = r.t / r.dur, run = Math.max(0, r.t - 1.2), x = r.x + Math.cos(r.x2) * run * 120, y = r.y + Math.sin(r.x2) * run * 90;
    if (Level.solidAt(x, y)) { r.t = r.dur; return; }
    const view = run > 0 ? (Math.abs(Math.cos(r.x2)) > 0.6 ? "side" : Math.sin(r.x2) < 0 ? "back" : "front") : "front", img = G().heroFrame ? G().heroFrame(view, run > 0 ? (Math.floor(t * 10) % 2) + 1 : 0) : null; if (!img) return;
    ctx.save(); ctx.globalAlpha = u > 0.75 ? (1 - u) / 0.25 : 1; ctx.translate(Math.round(x - ox), Math.round(y - oy)); if (view === "side" && Math.cos(r.x2) < 0) ctx.scale(-1, 1); ctx.filter = "brightness(0.75) saturate(0.6)"; ctx.drawImage(img, -Math.round(img.width / 2), -img.height + 2); ctx.restore();
    if (r.t < 1.2) { ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(r.x - ox) - 2, Math.round(r.y - oy) - 22, 1, 1); ctx.fillRect(Math.round(r.x - ox) + 1, Math.round(r.y - oy) - 22, 1, 1); }
  } };
  S.pitArrive = async (c) => {
    const fx = 9 * T, fy = 7 * T; c.hero(6.5 * T, 6.5 * T, "front"); await c.bars(true); await c.fade(1, 0); await c.pan(fx, fy, 0);
    for (const w of PEOPLE) c.actor(w, { who: w, x: LANDING[w][0] * T, y: LANDING[w][1] * T, dir: "front" });
    await c.fade(0, 2);
    await c.say("narrator", "At the bottom of the fall there is a fire, and around it, alive, everyone.");
    c.emote("medic", "tear", 2); await c.say("medic", "You came down. Of course you came down.");
    await c.say("vendor", "Down here a whole day, and the only one who comes looking is the one who was off fighting the mountain.");
    c.emote("vendor", "anger", 1.6); await c.say("vendor", "Tell them, Pono. Tell them who opened the gate.");
    c.emote("builder", "...", 2); await c.say("builder", "...It was me.");
    await c.say("builder", "A man came to the jungle's edge at night. Hooded. He said he could help me mend what was broken. The gate. The hall. Everything we lost.");
    await c.say("builder", "All he wanted was to be let through the keeper's ward once. One night. I thought... what's one night, against all of it?");
    await c.say("builder", "He had a fishhook at his throat. I should have known it from the stories.");
    await c.say("smith", "We all wanted it mended, Pono. You were just the one he asked.");
    await c.say("vendor", "Don't. Don't make it easy for him.");
    await c.say("chief", "Enough. Both of you. Sit.");
    await c.say("chief", "There is something every chief of Kuleana is told, and never tells. I'll tell it now, because it's ours to carry now.");
    await c.say("chief", "The first people who came to this island found this place already here. A seal of the old ones, deep in the earth, and something bound under it, burning.");
    await c.say("chief", "They built the village on top of it. On purpose. A keeper at the gate, and a people living over the seal, so that someone would always be here to remember what it held.");
    await c.say("chief", "That is what kuleana means. Not a place. A responsibility. We were the lid.");
    await c.say("chief", "And when Kahu Lā gave himself to the fire, the lid broke.");
    c.emote("hero", "!", 1.2); await c.wait(0.8);
    await c.say("warrior", "Then we go and put it back. Kawika, you've got eyes. Come with me. We scout ahead and call back what we find.");
    await c.say("explorer", "My plates are wet and my camera's in pieces. Fine. Let's go.");
    c.do(() => set("scoutsOut"));
    await c.walk("warrior", 16 * T, 10 * T, 70); c.walk("explorer", 16 * T, 8 * T, 70); await c.wait(0.6);
    c.remove("warrior"); c.remove("explorer");
    await c.say("chief", "The rest of us stay by the fire. Go carefully, little one. Watch the dark.");
    for (const w of PEOPLE) c.remove(w);
    await c.release(0.8); await c.bars(false);
  };
  S.mauiChamber = async (c) => {
    const cx = 77.5 * T, cy = 9.5 * T; await c.bars(true);
    // into the round room, and the camera between where he will stand and where you do
    await Promise.all([c.heroWalk(cx, cy + 52), c.pan(cx, cy + 6, 1.2)]); c.hero(cx, cy + 52, "back");
    // the companion who came down with you: gone when you look back
    const f = window.Companions && Companions.field && Companions.field();
    if (f && !f.gone) { await c.say("narrator", "You turn to say something to " + (NAMES[f.who] || "your friend") + ". The corridor behind you is empty."); c.do(() => { f.gone = true; f.dead = true; }); c.emote("hero", "?", 1.4); await c.wait(1); }
    const maui = c.actor("maui", { id: "maui", x: cx + 4, y: cy - 30, h: 64, alpha: 0, draw: (ctx, x, y, t, a) => Gods.drawMaui(ctx, x, y, t, { glow: a.glow, alpha: a.alpha, face: -1 }), glow: 0 });
    for (let k = 0; k <= 20; k++) { maui.alpha = k / 20; await c.wait(0.05); }
    await c.say("maui", "There you are. Do you like my house? It's older than yours.");
    await c.say("maui", "No hood this time. You've earned my face.");
    c.emote("hero", "!", 1.2);
    await c.say("maui", "Yes, the hook gives it away. Pono worked it out too late, poor man. He wanted so badly to fix things.");
    await c.say("maui", "I fished your islands out of the sea. I snared the sun so your grandmothers' kapa could dry. And your people stopped singing my name.");
    await c.say("maui", "Kū remembers names. Kū promised me the old order: gods honoured, mortals afraid. All I had to do was gather him his pieces.");
    await c.say("maui", "And your people? They'll make a fine audience. I've given them the best seats.");
    c.do(() => { maui.glow = 1; }); c.sfx("chant");
    await c.say("maui", "There's a mirror at the end of this maze. Go and meet yourself.");
    for (let k = 0; k <= 20; k++) { maui.alpha = 1 - k / 20; await c.wait(0.04); }
    c.remove("maui"); await c.release(0.6); await c.bars(false);
  };
  // ---- the arena of the gods
  function arenaTick(L, P, t) {
    const ox2 = 40.5 * T, oy2 = 53.6 * T, d = Math.hypot(P.x - ox2, P.y - oy2);
    if (!F("trapSprung")) {
      if (!F("seen_trapOffer") && d < 140) { Story.play("trapOffer"); return true; }
      if (F("seen_trapOffer")) {
        G().setPrompt(ox2, oy2 - 46);
        if (d < 40 && G().pressedE()) { Story.play("trapTake"); return true; }
        // walking away (back down the way you came, or on past him)
        if (d > 170 || P.y < 46 * T) { Story.play("trapStop"); return true; }
      }
      if (P.y < 46 * T) { Story.play("trapStop"); return true; }   // (past him without a word: he stops you all the same)
      return false;
    }
    const a = L.arenas[0];
    if (a && a.godArena && !a.hold) a.hold = (a2) => { if (a2.wave === 3 && !F("seen_rift")) { if (!Cine.active) Story.play("rift"); return true; } return false; };
    // Kekoa, Kawika and Pono out on the sand with you (once the games begin)
    if (F("seen_arena") && !L.alliesIn && a && a.state !== "done" && window.Companions && Companions.join) { L.alliesIn = 1; Companions.join(["warrior", "explorer", "builder"], { boost: 1.8 }); }
    // the pieces of sky that drop in the fight
    for (const e of L.enemies) if (e.dead && !e._bit && a && a.state === "active") { e._bit = 1; if (stillBroken().length && Math.random() < 0.6) AS.bits.push({ x: e.x, y: e.y, got: false }); }
    for (const b of AS.bits) if (!b.got && Math.hypot(P.x - b.x, P.y - b.y) < 20) { b.got = true; ex().bits = (ex().bits || 0) + 1; Combat.nums.push({ x: b.x, y: b.y - 24, v: "+1 piece of sky (" + ex().bits + ")", crit: false, t0: Combat.clock, col: "#c8b4ff" }); window.Ambience && Ambience.sfx && Ambience.sfx("pickup"); if (ex().bits === 3 && !L.bitHint) { L.bitHint = 1; say(L, "THREE PIECES OF SKY", "Take them to Kamaka in the nook"); } }
    // the Amalgam's end: six shards of night spilled on the sand (they don't fade)
    for (const e of L.enemies) if (e.type === "amalgam" && e.dead && !e._six) { e._six = 1; for (let k = 0; k < 6; k++) { const an = k / 6 * TAU; L.pickups.push({ x: e.x + Math.cos(an) * 34, y: e.y + Math.sin(an) * 22 - 10, t0: t, vy: -110, el: "celestial", keep: 1, six: 1 }); } }
    if (a && a.state === "done" && !L.sixSaid && !F("hammerMade")) { L.sixSaid = 1; setTimeout(() => say(L, "SIX SHARDS OF NIGHT", "Gather them and take them to Kamaka"), 4000); }
    // Lehua, from the nook: when you're hurt she throws you a gourd (it lands at your feet as two hearts)
    if (a && a.state === "active" && P.hp <= P.maxHp * 0.5 && t - (L.lehuaT ?? -99) > 20) { L.lehuaT = t; const md = NOOK.medic; L.fx.push({ kind: "gourdtoss", x: md[0] * T, y: md[1] * T - 16, x2: P.x + (Math.random() - 0.5) * 20, y2: P.y + 6, t: 0, dur: 1 }); say(L, "", "Lehua throws you a gourd!"); }
    for (const r of L.fx) if (r.kind === "gourdtoss" && r.t >= r.dur && !r.done) { r.done = 1; Level.dropBerry(r.x2 - 6, r.y2 + 10, t); Level.dropBerry(r.x2 + 6, r.y2 + 10, t); }
    // talking to them in the nook
    let near = null, nd = 46; for (const w of PEOPLE) { if (window.Companions && Companions.allies && Companions.allies().some((q) => q.who === w && !q.gone)) continue; const q = NOOK[w], dd = Math.hypot(P.x - q[0] * T, P.y - q[1] * T); if (dd < nd) { nd = dd; near = w; } }
    if (near && !G().talking()) { const q = NOOK[near]; G().setPrompt(q[0] * T, q[1] * T - 36); if (G().pressedE()) { nookTalk(L, near, a); return true; } }
    // after the fight: the seal, that only the hammer breaks
    if (a && a.state === "done") {
      const sp = L.def.props.find((p) => p.k === "aseal");
      if (sp && !sp.broken && Math.hypot(P.x - sp.x * T, P.y - sp.y * T) < 64) {
        const wid = Combat.weapons[Combat.cur] && Combat.weapons[Combat.cur].id;
        if (wid === "hamaa" && Combat.busy) { sp.broken = true; L.solids = L.solids.filter((b) => !b.seal); Combat.shake = 1; Combat.flash = 0.8; Combat.flashCol = "220,240,255"; for (let k = 0; k < 60; k++) Combat.addPart({ x: sp.x * T + (Math.random() - 0.5) * 50, y: sp.y * T - 28 + (Math.random() - 0.5) * 50, vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 200, g: 300, life: 1, col: k % 2 ? "#e8ecff" : "#8a8aa0", size: 2, kind: "debris" }); window.Ambience && Ambience.sfx && Ambience.sfx("boom"); say(L, "THE SEAL BREAKS", "The way to the great hall is open"); }
        else if (!L.sealHint || t - L.sealHint > 6) { L.sealHint = t; say(L, "THE SEAL OF THE OLD ONES", wid === "hamaa" ? "Strike it" : F("hammerMade") ? "Only the hammer: take Hāmaʻa Lā in hand" : "Nothing you carry will touch it. Kamaka can make what will"); }
      }
    }
    return false;
  }
  // what each of them says in the nook, and what Kamaka makes
  function nookTalk(L, who, a) {
    const done = a && a.state === "done", bits = ex().bits || 0, left = stillBroken(), sixHere = L.pickups.some((b) => b.six && !b.got), six = (Gear.state().shards.celestial || 0) >= 6 || (done && !sixHere);
    const sayG = (lines) => G().say(NAMES[who], lines);
    if (who === "smith") {
      if (F("hammerMade")) return sayG(["She's the best thing I've ever made. Don't you dare lose her down there.", "The seal's north. Hit it like it owes you money."]);
      if (done && six) return Story.play("plasmaForge");
      if (done) return sayG(["The shards it left: six of them, out on the sand. Every one. Then we talk."]);
      if (left.length && bits >= 3) { AS.forging = left[0]; return Story.play("kamakaForge"); }
      if (left.length) return sayG([bits ? "That's " + bits + ". I need three pieces of sky for each weapon. Get back out there." : "Pieces of sky, kid. The things out there carry them. Three, and I'll hammer one of your weapons back together.", left.length + (left.length === 1 ? " weapon" : " weapons") + " still in pieces."]);
      return sayG(["Everything he broke is whole. Now survive long enough to use it."]);
    }
    const lines = {
      chief: done ? ["You did it. In front of all of us, you did it.", "Go north, to the seal. We'll keep the fire. We always have."] : ["He wants us to watch you die. Don't give him the satisfaction.", "The old ones built that seal at the north end. Whatever's past it is what he serves."],
      medic: done ? ["Here. Everything I have left."] : ["When you're hurt, I'll throw you what I've got. Stay where I can see you."],
      vendor: done ? ["I've traded with a lot of people. Never seen anyone do that. Take this; don't argue."] : ["I'd sell my stall for a bow down here. Makani the spectator. I hate it."],
      builder: ["I let him in. Every one of those things out there is on me."], explorer: ["The flash still works. That's something."], warrior: ["Again. Always again."],
    }[who] || ["..."];
    sayG(lines);
    if (done && who === "medic" && !L.supplied) { L.supplied = 1; const s2 = Gear.state(); s2.items.tonic = Math.max(s2.items.tonic || 0, 3); s2.items.salve = Math.max(s2.items.salve || 0, 1); Gear.packTidy && Gear.packTidy(true); Gear.changed(); say(L, "LEHUA FILLS YOUR PACK", "Three tonics and a salve"); }
    if (done && who === "vendor" && !L.gifted) { L.gifted = 1; const ks = Object.keys(Gear.TALISMANS), k = ks[(Math.random() * ks.length) | 0]; Level.onItem && Level.onItem(k, G().player, G().player); }
  }
  // Lehua's gourd, arcing out of the nook to your feet
  Enemies.FX.gourdtoss = { draw(ctx, r, ox, oy) {
    if (r.t >= r.dur) return; const u = r.t / r.dur, x = r.x + (r.x2 - r.x) * u, y = r.y + (r.y2 - r.y) * u - Math.sin(u * Math.PI) * 60;
    ctx.fillStyle = "rgba(8,6,8,0.3)"; ctx.fillRect(Math.round(r.x + (r.x2 - r.x) * u - ox) - 3, Math.round(r.y + (r.y2 - r.y) * u + 16 - oy), 6, 2);
    ctx.fillStyle = "#6a4a22"; ctx.fillRect(Math.round(x - ox) - 3, Math.round(y - oy) - 3, 6, 6); ctx.fillStyle = "#c89a4a"; ctx.fillRect(Math.round(x - ox) - 2, Math.round(y - oy) - 3, 3, 3); ctx.fillStyle = "#3a2a14"; ctx.fillRect(Math.round(x - ox), Math.round(y - oy) - 5, 1, 2);
  } };
  S.trapOffer = async (c) => {
    const ox2 = 40.5 * T, oy2 = 53.6 * T; await c.bars(true); await c.pan(ox2, oy2 - 20, 1);
    await c.say("oldman", "Ah. Another one, walking down into the dark with the whole world on their back.");
    await c.say("oldman", "Look at you. And what's that on your back? Weapons made of the sky itself. Starlight in your hands, down here in the dark.");
    await c.say("oldman", "They're too bright for a place like this, child. They draw things. Let an old man carry them a while. I'll keep them safe. I promise.");
    await c.release(0.6); await c.bars(false);
  };
  S.trapStop = async (c) => {
    const ox2 = 40.5 * T, oy2 = 53.6 * T; await c.bars(true);
    c.sfx("chant"); c.flash("90,232,255", 0.5);
    const P0 = G().player; await c.pan(P0.x, P0.y - 10, 0.5);
    c.emote("hero", "!", 1.2);
    await c.say("oldman", "No, no. Don't walk away from me.", { shout: true });
    c.do(() => { const P = G().player, a = Math.atan2(oy2 - P.y, ox2 - P.x); P.x = ox2 - Math.cos(a) * 40; P.y = oy2 - Math.sin(a) * 30; });
    await c.pan(ox2, oy2 - 20, 0.6);
    await c.say("oldman", "You already knew, didn't you. The moment you saw me. An old man alone at the bottom of the world, smiling.");
    await c.say("oldman", "You knew, and you thought knowing would be enough.");
    await c.say("oldman", "It never is.");
    await S.trapTake(c, true);
  };
  S.trapTake = async (c, chained) => {
    const ox2 = 40.5 * T, oy2 = 53.6 * T;
    if (!chained) { await c.bars(true); await c.pan(ox2, oy2 - 20, 0.6); await c.say("oldman", "Good. Good. There... isn't that lighter?"); }
    // the spell: everything you carry pulled out of your hands and into his
    c.sfx("chant"); c.shake(0.4);
    const pull = c.fx((ctx, ox, oy, t, gl, age) => { const P = G().player; for (let k = 0; k < 8; k++) { const u = Math.min(1, Math.max(0, age * 0.8 - k * 0.08)); if (u <= 0 || u >= 1) continue; const x = P.x + (ox2 - P.x) * u, y = P.y - 14 + (oy2 - 20 - P.y + 14) * u - Math.sin(u * Math.PI) * 30; ctx.fillStyle = ["#c8c0b0", "#f2b45e", "#ff8a3a", "#5ab8ff", "#a8c4ff", "#ff5a6a", "#d8c49a", "#7ad860"][k]; ctx.fillRect(Math.round(x - ox) - 3, Math.round(y - oy) - 1, 7, 2); } });
    await c.wait(1.6); pull(); c.do(() => { stealGear(); set("trapSprung"); });
    // he straightens; the old man's shape runs off him like water, and it's Māui
    c.flash("90,232,255", 0.8); c.shake(0.6);
    const maui = c.actor("maui", { id: "maui", x: ox2, y: oy2, h: 64, alpha: 1, glow: 1, draw: (ctx, x, y, t, a) => Gods.drawMaui(ctx, x, y, t, { glow: a.glow, alpha: a.alpha, face: -1 }) });
    await c.say("maui", "Thank you. Truly. You can't imagine how tiresome it is to take things from someone who's holding on.");
    await c.say("maui", "Oh, keep the rest. Your little spears, your cloth, your charms and berries. I want a show, not a slaughter.");
    if ((ex().stolen && ex().stolen.weapons.length) || true) {
      const star = c.fx((ctx, ox, oy, t, gl, age) => { const X = ox2 - ox + 14, Y = oy2 - oy - 44; if (age < 1.2) { for (let k = 0; k < 20; k++) { ctx.fillStyle = "#a8c4ff"; ctx.fillRect(Math.round(X - 10 + k), Math.round(Y + Math.sin(k + t * 4)), 1, 2); } } else for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + t; ctx.fillStyle = "#e8f0ff"; ctx.fillRect(Math.round(X + Math.cos(a) * 8) - 1, Math.round(Y + Math.sin(a) * 5) - 2, 3, 4); } });
      await c.say("maui", "But these. Made of the sky's own shards. Let's see what's inside them.");
      c.sfx("glassBreak"); c.flash("200,220,255", 0.6); await c.wait(1.4);
      await c.say("maui", "Shards, and pieces of shards. Not the one he's looking for. Still. Let's scatter them about. It'll give you something to play for.");
      star();
    }
    await c.say("maui", "Go on through. Your people are waiting. Everyone is so looking forward to this.");
    for (let k = 0; k <= 20; k++) { maui.alpha = 1 - k / 20; await c.wait(0.04); }
    c.remove("maui"); await c.release(0.6); await c.bars(false);
    c.do(() => G().banner("YOUR SKY-WEAPONS ARE BROKEN", "He left you the rest. He wants a show"));
  };
  S.arena = async (c) => {
    await c.bars(true); await c.pan(40 * T, 27 * T, 1.2);
    const maui = c.actor("maui", { id: "maui", x: 40 * T, y: 9 * T, h: 64, alpha: 1, glow: 0.5, draw: (ctx, x, y, t, a) => Gods.drawMaui(ctx, x, y, t, { glow: a.glow, alpha: a.alpha, face: 1, scale: 1.2 }) });
    await c.pan(10 * T, 26 * T, 1.4);
    c.emote("chief", "!", 1.2); c.emote("medic", "tear", 1.6);
    await c.say("narrator", "In a nook in the arena wall, by a little fire, all of them. Makani, Kamaka, Lehua, Pono, the chiefess. Kawika and Kekoa, bruised. Alive.");
    await c.say("smith", "Kid! He broke your sky-weapons, didn't he. Every piece of sky that falls out there, bring it to me. Three pieces and I'll hammer one back together.");
    c.emote("warrior", "anger", 1.2);
    await c.say("warrior", "And we're not sitting in a hole watching. Kawika. Pono. Up.");
    await c.say("builder", "I let him in. The least I can do is help throw him out.");
    await c.say("explorer", "My camera's in pieces, but the flash still works. That'll do.");
    await c.say("medic", "Go. I'll throw you what I've got from here. Don't make me come out there.");
    await c.pan(40 * T, 12 * T, 1.2);
    await c.say("maui", "Oh, they want to play too! Wonderful. The more on the sand, the better the show.", { shout: true });
    await c.say("maui", "Welcome, welcome, to the Arena of the Gods! Wave after wave of the worst things I could find under this island. Begin!", { shout: true });
    c.do(() => { maui.glow = 1; }); c.sfx("warcry");
    for (let k = 0; k <= 20; k++) { maui.alpha = 1 - k / 20; await c.wait(0.03); }
    c.remove("maui"); await c.release(0.6); await c.bars(false);
    c.do(() => G().banner("KEKOA, KAWIKA AND PONO FIGHT WITH YOU", "If one falls, hold E beside them to lift them"));
  };
  // ---- Kamaka hammers one sky-weapon back together from three pieces
  S.kamakaForge = async (c) => {
    const sx = NOOK.smith[0] * T, sy = NOOK.smith[1] * T, w = AS.forging, W2 = Combat.weapons[Combat.indexOf(w)], name = W2 ? W2.name : w;
    c.hero(sx + 30, sy + 6, "side"); await c.bars(true); await c.pan(sx, sy - 16, 0.6);
    await c.say("smith", ["Three pieces. Let's see what they remember.", "Give them here. Hold the light steady.", "Three more. Good. Watch your fingers."][(ex().forged || 0) % 3]);
    const fx = c.fx((ctx, ox, oy) => { for (let k = 0; k < 10; k++) { const an = Math.random() * TAU; ctx.fillStyle = k % 2 ? "#ffffff" : "#c8b4ff"; ctx.fillRect(Math.round(sx - ox + 6 + Math.cos(an) * 9 * Math.random()), Math.round(sy - oy - 10 + Math.sin(an) * 6 * Math.random()), 1, 1); } });
    for (let k = 0; k < 3; k++) { c.sfx("anvil"); c.flash("220,210,255", 0.25); c.shake(0.15); await c.wait(0.45); }
    fx(); c.do(() => { ex().bits = Math.max(0, (ex().bits || 0) - 3); ex().forged = (ex().forged || 0) + 1; giveOne(w); });
    await c.say("smith", name + ". Whole again. Get back out there.");
    await c.release(0.5); await c.bars(false);
    c.do(() => G().banner("KAMAKA REFORGES " + name.toUpperCase(), stillBroken().length ? stillBroken().length + " still in pieces" : "Everything he broke is whole"));
  };
  S.rift = async (c) => {
    const cx = 40 * T, cy = 24 * T; await c.bars(true); await c.pan(cx, cy - 20, 1);
    await c.say("maui", "Still standing? Then let's raise the stakes. Up there, where your chiefess sang the stars down, three guardians kept the fallen sky.");
    c.sfx("portal"); c.shake(0.6);
    const rift = c.fx((ctx, ox, oy, t, gl, age) => { const X = cx - ox, Y = cy - oy - 40, R = Math.min(1, age / 1.5) * 50; for (let k = 0; k < 200; k++) { const a = k / 200 * TAU, r = R * (0.3 + 0.7 * ((k * 37) % 100) / 100), sw = a + t * 2 + r * 0.05; ctx.fillStyle = k % 5 ? "#3a2a7a" : "#e8dcff"; ctx.fillRect(Math.round(X + Math.cos(sw) * r), Math.round(Y + Math.sin(sw) * r * 0.5), 2, 1); } ctx.fillStyle = "#06040e"; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), R * 0.35, R * 0.18, 0, 0, TAU); ctx.fill(); });
    await c.wait(1.6);
    await c.say("maui", "The Titan of the orrery. The Nebula Nautilus. The thing with many mouths from the hall of tikis. Come down, all of you. Together.");
    c.flash("200,180,255", 1); c.shake(1); await c.wait(1);
    rift(); await c.release(0.6); await c.bars(false);
  };
  // (the hammer is made when you bring Kamaka the six shards and talk to him: nothing plays on its own)
  // the arena's and the hall's endings play right there, a moment after the last blow
  const cleared1 = Story.cleared;
  Story.cleared = function (name) { if (name === "arena" || name === "hall") return; cleared1(name); };
  delete Story.BOSS_DOWN.arena; Story.BOSS_DOWN.hall = "ending";
  S.plasmaForge = async (c) => {
    const sx = NOOK.smith[0] * T, sy = NOOK.smith[1] * T; c.hero(sx + 30, sy + 6, "side"); await c.bars(true); await c.pan(sx, sy - 20, 1);
    const sparks = () => c.fx((ctx, ox, oy) => { for (let k = 0; k < 12; k++) { const a = Math.random() * TAU; ctx.fillStyle = k % 2 ? "#ffffff" : "#c8d4ff"; ctx.fillRect(Math.round(sx - ox + Math.cos(a) * 10 * Math.random()), Math.round(sy - oy - 12 + Math.sin(a) * 8 * Math.random()), 1, 1); } });
    await c.say("smith", "Six shards of night. Put them on the stone. All of them.");
    const left = stillBroken();
    if (left.length) {
      await c.say("smith", "But first, what's yours. A smith finishes the old work before he starts anything new.");
      for (const w of left) { const W2 = Combat.weapons[Combat.indexOf(w)], st = sparks(); for (let k = 0; k < 3; k++) { c.sfx("anvil"); c.flash("220,210,255", 0.25); await c.wait(0.4); } st(); c.do(() => giveOne(w)); await c.say("smith", (W2 ? W2.name : w) + ". Whole again."); }
    }
    await c.say("smith", "Every smith on this island learns one thing their master won't let them make. Mine was a hammer. A plasma hammer. She said it'd break things that should stay whole.");
    await c.say("smith", "Well. Something needs breaking.");
    c.sfx("anvil"); c.shake(0.3);
    const forge = sparks();
    for (let k = 0; k < 5; k++) { c.sfx("anvil"); c.flash("220,230,255", 0.3); await c.wait(0.5); }
    forge();
    c.do(() => { const s2 = Gear.state(); s2.shards.celestial = Math.max(0, (s2.shards.celestial || 0) - 6); for (const b of Level.cur.pickups) if (b.six) b.got = true; giveOne("hamaa"); if (!s2.armors.includes("cloth_plasma")) s2.armors.push("cloth_plasma"); ex().stolen = null; set("hammerMade"); Gear.changed(); G().refreshGear && G().refreshGear(); });
    await c.say("smith", "Hāmaʻa Lā. And Lehua's been weaving the whole time: white cloth, the same light in it. Put it on.");
    await c.say("medic", "We'll stay here and keep the fire. Come and see me before you go; I've saved what I could.");
    await c.say("chief", "The seal at the north end. Only that hammer will open it. Go.");
    await c.release(0.6); await c.bars(false);
    c.do(() => G().banner("HĀMAʻA LĀ AND THE KEA CLOTH", "The seal waits, north. Strike it with the hammer"));
  };
  // ---- the test world (only): straight to any land of Section 6, its story set up for it
  Story.testS6 = function (name) {
    if (!G().test()) return;
    set("fallen"); set("summitDone"); window.Village && Village.reset && Village.reset();
    const LAB = ["seen_pitArrive", "scoutsOut", "seen_mauiChamber"].concat(PEOPLE.map((w) => "taken_" + w));
    const ARE = ["trapSprung", "seen_trapOffer", "seen_trapStop", "seen_trapTake", "seen_arena", "seen_rift", "seen_plasmaForge", "seen_kamakaForge", "hammerMade"];
    const HALL = ["seen_demigod", "seen_mauiFlees", "seen_ku", "seen_ending"];
    for (const k of HALL) set(k, 0);
    if (name === "labyrinth") for (const k of LAB.concat(ARE)) set(k, 0);
    if (name === "arena") { for (const k of LAB) set(k, 1); for (const k of ARE) set(k, 0); ex().stolen = null; ex().bits = 0; ex().forged = 0; for (const w of SKY.slice(0, 2)) Combat.unlocked.add(w); }
    if (name === "hall") { for (const k of LAB.concat(ARE)) set(k, 1); ex().stolen = null; Combat.gain("hamaa"); const s2 = Gear.state(); if (!s2.armors.includes("cloth_plasma")) s2.armors.push("cloth_plasma"); }
    AS.bits = []; Gear.changed(); Level.unlock(name); G().goTo(name);
  };
  // ---- the great hall
  function hallTick(L, P, t) {
    const a2 = L.arenas.find((a) => a.cine === "demigod");
    if (a2 && a2.state === "done" && !F("seen_mauiFlees")) { Story.play("mauiFlees"); return true; }
    if (P.y < 64 * T && P.y > 26 * T && !L.hallSaid) { L.hallSaid = 1; say(L, "THE ABYSSAL HALL", "Nothing under the causeway but the dark, breathing"); }
    return false;
  }
  S.demigod = async (c) => {
    const cx = 32 * T, cy = 76 * T; await c.bars(true); await c.pan(cx, cy - 20, 1.2);
    const maui = c.actor("maui", { id: "maui", x: cx, y: cy - 8, h: 64, alpha: 1, glow: 0.6, draw: (ctx, x, y, t, a) => Gods.drawMaui(ctx, x, y, t, { glow: a.glow, alpha: a.alpha, face: 1, scale: 1.2 }) });
    await c.say("maui", "You broke my seal with a hammer. A hammer! Do you know how long that took to carve?");
    await c.say("maui", "He's just through there, you know. Kū. Waiting for the last of his pieces. I'd hate for you to interrupt.");
    await c.say("maui", "So. No more tricks. Just me, in my own skin.", { shout: true });
    c.sfx("warcry"); c.do(() => { maui.glow = 1; }); await c.wait(0.4);
    c.remove("maui"); await c.release(0.4); await c.bars(false);
  };
  S.mauiFlees = async (c) => {
    const cx = 32 * T, cy = 76 * T; await c.bars(true); await c.pan(cx, cy - 20, 0.8);
    const maui = c.actor("maui", { id: "maui", x: cx, y: cy, h: 64, alpha: 1, glow: 0.3, draw: (ctx, x, y, t, a) => Gods.drawMaui(ctx, x, y, t, { glow: a.glow, alpha: a.alpha, face: 1 }) });
    await c.say("maui", "Ha... haha. Not bad, little mortal. Not bad at all.");
    await c.say("maui", "But a trickster always keeps one way out.");
    c.sfx("portal"); c.flash("90,232,255", 0.8);
    for (let k = 0; k <= 16; k++) { maui.alpha = 1 - k / 16; maui.y -= 2; await c.wait(0.04); }
    c.remove("maui");
    await c.say("narrator", "He's gone. North, over the chasm, the dark is breathing louder.");
    await c.release(0.6); await c.bars(false);
  };
  S.ku = async (c) => {
    const cx = 32 * T, cy = 12 * T; await c.bars(true); await c.pan(cx, cy, 1.6);
    const ku = c.actor("ku", { id: "ku", x: cx, y: cy - 6, h: 150, alpha: 1, form: 0.4, draw: (ctx, x, y, t, a) => Gods.drawKu(ctx, x, y, t, { form: a.form, alpha: a.alpha }) });
    const maui = c.actor("maui", { id: "maui", x: cx + 60, y: cy + 50, h: 64, alpha: 1, glow: 0, draw: (ctx, x, y, t, a) => Gods.drawMaui(ctx, x, y, t, { glow: a.glow, alpha: a.alpha, face: -1 }) });
    await c.say("maui", "Great one! The mortal is here, but look, I brought you the three shards from its weapon, and...");
    await c.say("ku", "Three shards of the sky. I know.");
    await c.say("ku", "Did you think I didn't know where the ninth was, trickster? It never left. The chiefess's chant pulled the star down. The guardians kept its pieces. And you broke them out of the sky for me, and fed them to this one's hammer.");
    c.emote("hero", "!", 1.4);
    await c.say("ku", "Everything I needed, gathered by the two of you. One thinking he was clever. One thinking she was brave.");
    await c.say("maui", "...Then you never needed me at all.");
    await c.say("ku", "I needed you exactly as much as I needed the keeper. Something with old blood, for the fire.");
    c.sfx("fire"); c.shake(0.8); c.flash("255,140,60", 0.8);
    const burn = c.fx((ctx, ox, oy, t, gl, age) => { for (let yy = 0; yy < 60 * Math.min(1, age); yy++) { const w = 16 * (1 - yy / 70); ctx.fillStyle = yy % 3 ? "#ffa040" : "#fff4c8"; ctx.fillRect(Math.round(maui.x - ox - w / 2 + Math.sin(yy * 0.3 + t * 12) * 2), Math.round(maui.y - oy - yy), Math.ceil(w), 1); } });
    await c.say("maui", "No... wait. Wait!", { shout: true });
    for (let k = 0; k <= 20; k++) { maui.alpha = 1 - k / 20; ku.form = 0.4 + k * 0.015; await c.wait(0.06); }
    burn(); c.remove("maui");
    await c.say("ku", "Now. The one who carries. Come and let me finish.");
    c.remove("ku"); await c.release(0.6); await c.bars(false);
  };
  Story.ON_CLEAR.hall = "ending";
  S.ending = async (c) => {
    const cx = 32 * T, cy = 12 * T; await c.bars(true); await c.pan(cx, cy, 1);
    const ku = c.actor("ku", { id: "ku", x: cx, y: cy + 10, h: 150, alpha: 1, form: 1, sc: 1.1, draw: (ctx, x, y, t, a) => Gods.drawKu(ctx, x, y + (1.1 - a.sc) * 60, t, { form: a.form, alpha: a.alpha, scale: a.sc, spearA: 0.9 }) });
    for (let k = 0; k < 20; k++) { ku.sc = 1.1 - k * 0.012; ku.form = 1 - k * 0.03; await c.wait(0.05); }
    await c.say("narrator", "Kū falls to his knees on the glyph stones. The fire goes out of the seams of him one by one.");
    await c.say("ku", "You can't kill war, little one. Only bind it.");
    await c.say("narrator", "Then bind it. You bring the hammer down on the old ones' stone, and the seal remembers its shape.");
    c.sfx("plasmaNova"); c.flash("255,255,255", 1); c.shake(1);
    for (let k = 0; k <= 20; k++) { ku.alpha = 1 - k / 20; ku.form = Math.max(0, ku.form - 0.03); await c.wait(0.06); }
    c.remove("ku"); await c.fade(1, 1.6, "255,255,255");
    await c.card("THE SEAL IS WHOLE", "Kū sleeps again under Kuleana", 3);
    await c.do(() => { set("ending"); set("fallen", 0); });
    await c.goTo("island"); await c.wait(1.4);
    const P0 = G().player; await c.pan(18 * T, 22 * T, 0);
    await c.fade(0, 2.4, "255,255,255");
    await c.say("narrator", "The gorge is gone. Where it was, the earth has closed over, green, a spring running out of it.");
    await c.say("narrator", "And walking up from the spring, as if from a long way off: Kahu Lā, leaning on a new staff. And beside him a young man with a fishhook tattooed at his throat, who will not lift his eyes.");
    c.actor("keeper", { who: "keeper", x: 18 * T, y: 24 * T, dir: "front" });
    await c.say("keeper", "Well. I seem to have been sent back. The fire didn't want an old man after all.");
    await c.say("keeper", "This one walked out of it next to me. No hook. No magic. Just a man.");
    await c.say("narrator", "The young man kneels in front of Pono, and asks his forgiveness, and then in front of everyone, and asks theirs.");
    await c.say("chief", "We'll rebuild. All of it. And this time everyone will know what we're built on, and why.");
    await c.say("chief", "Kuleana. Responsibility. We carry it together.");
    await c.card("KULEANA", "Thank you for playing", 4);
    c.remove("keeper"); await c.release(0.6); await c.bars(false);
  };
  // the arena's games wait for the trap
  const ac0 = Story.arenaCine; Story.arenaCine = (a, L) => (a.cine === "arena" && !F("trapSprung") ? true : ac0(a, L));
  // the cast for the new speakers
  if (window.Cine && Cine.CAST) Object.assign(Cine.CAST, { oldman: Cine.CAST.oldman || { name: "An old man", col: "#d8c8a8" } });
  // no companion can come into the arena or the hall: they're all taken (only the labyrinth, at first)
  const nc0 = Story.noCompanion; Story.noCompanion = (L) => (L && (L.name === "arena" || L.name === "hall")) || (nc0 ? nc0(L) : false);
  // the fogged map of the labyrinth, top-right
  const mm = { cv: null, t: 0 };
  AS.drawMinimap = function (ctx, L, LW, t) {
    if (!L.def.fog || !L.seen || (window.Cine && Cine.active)) return;
    const W2 = L.def.map[0].length, H3 = L.def.map.length;
    if (!mm.cv || mm.L !== L || t - mm.t > 0.4) {
      mm.L = L; mm.t = t; if (!mm.cv) mm.cv = K.canvas(W2, H3); const [cv, c] = mm.cv; const im = c.createImageData(W2, H3), d = im.data;
      for (let y = 0; y < H3; y++) for (let x = 0; x < W2; x++) { const i = y * W2 + x, ch = L.def.map[y][x]; let r = 10, g = 8, b = 16, a = 200; if (L.seen[i]) { if (ch === "#") { r = 40; g = 36; b = 56; } else { r = 120; g = 110; b = 150; } } d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = a; }
      c.putImageData(im, 0, 0);
    }
    const x0 = Math.round(LW - W2 * 0.8 - 8), y0 = 36; ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(x0 - 2, y0 - 2, Math.round(W2 * 0.8) + 4, Math.round(H3 * 0.8) + 4); ctx.drawImage(mm.cv[0], x0, y0, Math.round(W2 * 0.8), Math.round(H3 * 0.8));
    const P = G().player; ctx.fillStyle = Math.sin(t * 6) > 0 ? "#ffffff" : "#ffd870"; ctx.fillRect(Math.round(x0 + P.x / T * 0.8) - 1, Math.round(y0 + P.y / T * 0.8) - 1, 2, 2);
    if (L.arenas.some((a) => a.final && a.state === "done")) { const g = L.def.gates[0]; ctx.fillStyle = "#8af8ee"; ctx.fillRect(Math.round(x0 + g.x * 0.8) - 1, Math.round(y0 + g.y * 0.8) - 1, 3, 3); }
  };
})();
