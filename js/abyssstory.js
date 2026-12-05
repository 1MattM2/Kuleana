// Section 6's story: down the gorge into the abyss, the people found and lost again, the trickster's games,
// the god at the bottom, and the way home. Scenes play through js/cine.js; flags live in Gear.ext().flags.
//   THE LABYRINTH  the people huddled by a fire at the bottom of the fall: grief, a quarrel, Pono's confession,
//                  the chiefess's story of what Kuleana was built on. Kawika and Kekoa scout ahead (what they
//                  find shows on the fogged map). Something wearing your face runs on ahead. The people are
//                  taken one by one while you're away from the fire; your companion falls behind and is gone.
//                  Māui shows himself in a chamber of the old ones. The Mirror, and the way on.
//   THE ARENA      an old man in the antechamber offers to carry your burdens (walk away and he stops you:
//                  you already knew). Your gear taken, the celestial weapon broken into three shards in his hand.
//                  The people shelter in a nook as audience; the waves; Kamaka reforges what drops (three pieces
//                  buy back a weapon); the rift and the Amalgam; six shards; the plasma hammer and the white
//                  cloth; the seal that only the hammer breaks. The people stay behind with supplies.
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
  function stealGear() {
    const st = { weapons: [...Combat.unlocked], loadout: [...Combat.loadout], armors: [...Gear.state().armors], worn: Gear.state().worn };
    ex().stolen = st; Combat.unlocked = new Set(["spear"]); Combat.loadout = ["spear"]; Combat.cur = Combat.indexOf("spear"); Gear.state().worn = null;
    // the celestial weapon, broken into three shards in his hand (he keeps them)
    if (st.weapons.includes("starfall")) { st.weapons = st.weapons.filter((w) => w !== "starfall"); ex().brokeStar = 1; }
    Gear.changed(); G().refreshGear && G().refreshGear();
  }
  function giveBack(n) {
    const st = ex().stolen; if (!st) return [];
    const back = st.weapons.filter((w) => !Combat.unlocked.has(w)).slice(0, n || 99);
    for (const w of back) Combat.gain(w);
    if (!n || back.length === 0) { st.weapons = []; for (const a of st.armors) if (!Gear.state().armors.includes(a)) Gear.state().armors.push(a); Gear.state().worn = st.worn; ex().stolen = null; }
    Gear.changed(); G().refreshGear && G().refreshGear(); return back;
  }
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
    if (busy || G().test()) return false;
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
    // the pieces that drop in the fight, and Kamaka buying back your weapons with them
    for (const e of L.enemies) if (e.dead && !e._bit && a && a.state === "active") { e._bit = 1; if (Math.random() < 0.6) AS.bits.push({ x: e.x, y: e.y, got: false }); }
    for (const b of AS.bits) if (!b.got && Math.hypot(P.x - b.x, P.y - b.y) < 20) { b.got = true; ex().bits = (ex().bits || 0) + 1; Combat.nums.push({ x: b.x, y: b.y - 24, v: "+1 piece (" + ex().bits + ")", crit: false, t0: Combat.clock, col: "#e8b04a" }); window.Ambience && Ambience.sfx && Ambience.sfx("pickup"); }
    const sm2 = NOOK.smith; if (ex().stolen && (ex().bits || 0) >= 3 && Math.hypot(P.x - sm2[0] * T, P.y - sm2[1] * T) < 60) {
      ex().bits -= 3; const back = giveBack(1);
      if (back.length) { const w = Combat.weapons[Combat.indexOf(back[0])]; say(L, "KAMAKA REFORGES " + w.name.toUpperCase(), "\"Three pieces of junk and a hot fire. Get back out there.\""); window.Ambience && Ambience.sfx && Ambience.sfx("anvil"); }
    }
    // after the fight: the people stay, and Lehua keeps you supplied
    if (a && a.state === "done") {
      const md = NOOK.medic; if (!L.supplied && Math.hypot(P.x - md[0] * T, P.y - md[1] * T) < 60) { L.supplied = 1; const s = Gear.state(); s.items.tonic = Math.max(s.items.tonic || 0, 3); s.items.salve = Math.max(s.items.salve || 0, 1); Gear.packTidy && Gear.packTidy(true); Gear.changed(); say(L, "LEHUA FILLS YOUR PACK", "Three tonics and a salve. \"Come back to us.\""); }
      // the seal: only the hammer breaks it
      const seal = L.props.find((p) => p.k === "aseal" || (p.def && p.def.k === "aseal"));
      const sp = L.def.props.find((p) => p.k === "aseal");
      if (sp && !sp.broken && Math.hypot(P.x - sp.x * T, P.y - sp.y * T) < 64) {
        const wid = Combat.weapons[Combat.cur] && Combat.weapons[Combat.cur].id;
        if (wid === "hamaa" && Combat.busy) { sp.broken = true; L.solids = L.solids.filter((b) => !b.seal); Combat.shake = 1; Combat.flash = 0.8; Combat.flashCol = "220,240,255"; for (let k = 0; k < 60; k++) Combat.addPart({ x: sp.x * T + (Math.random() - 0.5) * 50, y: sp.y * T - 28 + (Math.random() - 0.5) * 50, vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 200, g: 300, life: 1, col: k % 2 ? "#8af8ee" : "#363048", size: 1 + (k % 2), kind: "debris" }); say(L, "THE SEAL BREAKS", "The way down to the great hall"); window.Ambience && Ambience.sfx && Ambience.sfx("glassBreak"); Level.unlock && Level.unlock("hall"); }
        else if (!L.sealHint || t - L.sealHint > 6) { L.sealHint = t; say(L, "THE SEAL OF THE OLD ONES", wid === "hamaa" ? "Strike it" : "Nothing you carry will touch it. Only the hammer"); }
      }
      void seal;
    }
    return false;
  }
  S.trapOffer = async (c) => {
    const ox2 = 40.5 * T, oy2 = 53.6 * T; await c.bars(true); await c.pan(ox2, oy2 - 20, 1);
    await c.say("oldman", "Ah. Another one, walking down into the dark with the whole world on their back.");
    await c.say("oldman", "Look at you. Weapons, armour, shards rattling in your pack. So heavy, child. Too heavy for a place like this.");
    await c.say("oldman", "Let an old man carry them a while. Rest your arms. I'll keep them safe. I promise.");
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
    if (ex().brokeStar || true) {
      const star = c.fx((ctx, ox, oy, t, gl, age) => { const X = ox2 - ox + 14, Y = oy2 - oy - 44; if (age < 1.2) { for (let k = 0; k < 20; k++) { ctx.fillStyle = "#a8c4ff"; ctx.fillRect(Math.round(X - 10 + k), Math.round(Y + Math.sin(k + t * 4)), 1, 2); } } else for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + t; ctx.fillStyle = "#e8f0ff"; ctx.fillRect(Math.round(X + Math.cos(a) * 8) - 1, Math.round(Y + Math.sin(a) * 5) - 2, 3, 4); } });
      await c.say("maui", "And this. Hōkū's weapon, made of the sky's own shards. Let's see what's inside it.");
      c.sfx("glassBreak"); c.flash("200,220,255", 0.6); await c.wait(1.4);
      await c.say("maui", "Three shards. Only three. Not the one he's looking for, then. Still. He'll want them.");
      star();
    }
    await c.say("maui", "Go on through. Your people are waiting. Everyone is so looking forward to this.");
    for (let k = 0; k <= 20; k++) { maui.alpha = 1 - k / 20; await c.wait(0.04); }
    c.remove("maui"); await c.release(0.6); await c.bars(false);
    c.do(() => G().banner("EVERYTHING YOU CARRIED IS GONE", "A plain spear in your hand. That's all"));
  };
  S.arena = async (c) => {
    const P0 = G().player; await c.bars(true); await c.pan(40 * T, 27 * T, 1.2);
    const maui = c.actor("maui", { id: "maui", x: 40 * T, y: 9 * T, h: 64, alpha: 1, glow: 0.5, draw: (ctx, x, y, t, a) => Gods.drawMaui(ctx, x, y, t, { glow: a.glow, alpha: a.alpha, face: 1, scale: 1.2 }) });
    await c.pan(10 * T, 26 * T, 1.4);
    c.emote("chief", "!", 1.2); c.emote("medic", "tear", 1.6);
    await c.say("narrator", "In a nook in the arena wall, by a little fire, all of them. Makani, Kamaka, Lehua, Pono, the chiefess. Kawika and Kekoa, bruised. Alive.");
    await c.say("smith", "Kid! Whatever falls in that arena, bring it to me. I've got a fire and a stone and two good hands.");
    await c.pan(40 * T, 12 * T, 1.2);
    await c.say("maui", "The audience is seated! Welcome, welcome, to the Arena of the Gods!", { shout: true });
    await c.say("maui", "One mortal. No weapons to speak of. Wave after wave of the worst things I could find under this island. Let's see how long kuleana lasts.");
    c.do(() => { maui.glow = 1; }); c.sfx("warcry");
    for (let k = 0; k <= 20; k++) { maui.alpha = 1 - k / 20; await c.wait(0.03); }
    c.remove("maui"); await c.release(0.6); await c.bars(false);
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
  Story.ON_CLEAR.arena = "plasmaForge";
  // the arena's and the hall's endings play right there, a moment after the last blow
  const cleared1 = Story.cleared;
  Story.cleared = function (name) { if ((name === "arena" || name === "hall") && !G().test() && G().scene() === "level") { setTimeout(() => Story.play(name === "arena" ? "plasmaForge" : "ending"), 2600); return; } cleared1(name); };
  S.plasmaForge = async (c) => {
    const sx = NOOK.smith[0] * T, sy = NOOK.smith[1] * T; c.hero(sx + 30, sy + 6, "side"); await c.bars(true); await c.pan(sx, sy - 20, 1);
    await c.say("smith", "Six shards of night. Bring them here. All of them.");
    await c.say("smith", "Every smith on this island learns one thing their master won't let them make. Mine was a hammer. A plasma hammer. She said it'd break things that should stay whole.");
    await c.say("smith", "Well. Something needs breaking.");
    c.sfx("anvil"); c.shake(0.3);
    const forge = c.fx((ctx, ox, oy, t, gl, age) => { for (let k = 0; k < 12; k++) { const a = Math.random() * TAU; ctx.fillStyle = k % 2 ? "#ffffff" : "#c8d4ff"; ctx.fillRect(Math.round(sx - ox + Math.cos(a) * 10 * Math.random()), Math.round(sy - oy - 12 + Math.sin(a) * 8 * Math.random()), 1, 1); } });
    for (let k = 0; k < 5; k++) { c.sfx("anvil"); c.flash("220,230,255", 0.3); await c.wait(0.5); }
    forge();
    c.do(() => { const s = Gear.state(); s.shards.celestial = Math.max(0, (s.shards.celestial || 0) - 6); Combat.gain("hamaa"); if (!s.armors.includes("cloth_plasma")) s.armors.push("cloth_plasma"); giveBack(0); Gear.changed(); G().refreshGear && G().refreshGear(); });
    await c.say("smith", "Hāmaʻa Lā. And Lehua's been weaving the whole time: white cloth, the same light in it. Put it on.");
    await c.say("medic", "Everything he took is back in your pack. Kamaka went through the scraps for every last piece.");
    await c.say("chief", "The seal at the north end. Only that hammer will open it. We'll stay here and keep the fire, and keep you supplied. Go.");
    await c.release(0.6); await c.bars(false);
    c.do(() => G().banner("HĀMAʻA LĀ AND THE KEA CLOTH", "Your gear is returned. The seal waits, north"));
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
