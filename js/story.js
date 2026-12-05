// The story of Kuleana: the lore, the cutscenes and when they play, and what the villagers say as it unfolds.
//
// THE LORE (as the chiefess and Kahu Lā tell it, a piece at a time):
//   Before the islands had names there was one fire, the Plasma: white as noon, every element burning in it at
//   once. Kū, god of war, wanted it; where he walked the land burned, and every death fed him. The ancestors
//   broke the fire apart. Its pieces became the shards of the elements, scattered over the great island (fire
//   to the highlands, water to the reefs, stone to the mountains, the glow and the blood to the deep places),
//   and one, the celestial, was flung up into the sky so the fire could never be whole again. Starved, Kū sank
//   into sleep beneath the mountain. The line of the Sun Gate's keepers wove a ward over Kuleana, the island of
//   the people: no god and no god's servant may set foot on it. (It keeps out gods, not men.)
//   The prophecy, carved in the sea cave: when the shards are thrown together into the fire of the mountain,
//   the white fire burns again, and whoever holds it holds the war. The chiefs of Kuleana have always guarded
//   the chant-stones that remember where every shard was laid, and the chiefess's own grandmother chipped the
//   celestial shard out of the carving, so no one would ever know there were more than eight.
//   Now ʻAnāʻanā, the kahuna who prays men to death, has raided Kuleana with his tiki: he burned the hall,
//   stole the chant-stones and carried off the villagers. He means to wake Kū and be raised up by him.
//   Kū wakes weak, and feeds: he grows stronger with every death. He does not know of the celestial shard; his
//   servant, the demigod Māui, the trickster, does his work in the world where Kū cannot yet walk.
(function () {
  const Story = (window.Story = {});
  const T = 32, TAU = Math.PI * 2;
  const G = () => window.__G;
  const F = (k) => Gear.flag(k), set = (k, v) => Gear.setFlag(k, v);
  const queue = () => (Gear.ext().flags.queue || (Gear.ext().flags.queue = []));
  Story.queue = (id) => { const q = queue(); if (!q.includes(id) && !F("seen_" + id)) q.push(id); Gear.changed(); };
  Story.away = (who) => (who === "keeper" && F("keeperTaken") && !F("ending")) || (F("fallen") && !F("ending") && who !== "keeper");

  // ---------------------------------------------------------------- the storybook (painted panels)
  const PB = window.PAL ? PAL.bayer : (x, y) => ((x * 7 + y * 13) % 16) / 16 - 0.5;
  const rgb = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  function vgrad(c, w, h, stops) {   // dithered vertical gradient through stops [[f, [r,g,b]]...]
    for (let y = 0; y < h; y++) {
      const f = y / h; let i = 0; while (i < stops.length - 2 && f > stops[i + 1][0]) i++;
      const [f0, a] = stops[i], [f1, b] = stops[i + 1], u = Math.max(0, Math.min(1, (f - f0) / (f1 - f0 || 1)));
      for (let x = 0; x < w; x++) { const v = u + (PB(x, y) + 0.5 - 0.5) * 0.22; const cc = v < 0.5 ? a : b; c.fillStyle = rgb(cc); c.fillRect(x, y, 1, 1); }
    }
  }
  function stars(c, w, h, n, seed, t) { for (let k = 0; k < n; k++) { const x = (K.hash2(k, 1, seed) * w) | 0, y = (K.hash2(k, 2, seed) * h) | 0, tw = Math.sin(t * 2 + k) > 0.5; c.fillStyle = tw ? "#ffffff" : "#8a8ab0"; c.fillRect(x, y, 1, 1); } }
  const ELCOL = [[255, 138, 58], [90, 184, 255], [122, 216, 96], [168, 196, 255], [90, 242, 232], [255, 90, 106], [216, 196, 154], [242, 180, 94], [200, 180, 255]];
  // 1. the Plasma: a white sun with every element's colour circling in it, over a dark sea
  function pPlasma(c, w, h, t) {
    vgrad(c, w, h, [[0, [6, 4, 18]], [0.55, [22, 14, 46]], [0.7, [10, 12, 30]], [1, [4, 6, 14]]]);
    stars(c, w, h * 0.6, 60, 3, t);
    const cx = w / 2, cy = h * 0.42, R = 34 + Math.sin(t * 1.5) * 1.5;
    for (let y = -70; y <= 70; y++) for (let x = -90; x <= 90; x++) { const d = Math.hypot(x, y * 1.1); if (d > R * 2.2) continue; const v = 1 - d / (R * 2.2) + (PB(x, y) + 0.5) * 0.12; if (v < 0.15) continue; c.fillStyle = d < R * 0.55 ? "#ffffff" : d < R * 0.85 ? "#fff6dc" : d < R ? "#ffe8a8" : v > 0.45 ? "rgba(255,236,190,0.5)" : "rgba(200,190,255,0.25)"; c.fillRect(cx + x, cy + y, 1, 1); }
    for (let k = 0; k < 9; k++) { const a = t * 0.6 + k / 9 * TAU, rr = R * 1.25 + Math.sin(t * 2 + k) * 3; for (let j = 0; j < 14; j++) { const aa = a - j * 0.05, x = cx + Math.cos(aa) * rr, y = cy + Math.sin(aa) * rr * 0.9; c.fillStyle = rgb(ELCOL[k].map((v) => v * (1 - j / 18) + 255 * (j < 2 ? 0.4 : 0))); c.fillRect(Math.round(x), Math.round(y), j < 3 ? 2 : 1, j < 3 ? 2 : 1); } }
    // the sea, the sun's road on it
    for (let y = Math.round(h * 0.7); y < h; y++) for (let x = 0; x < w; x++) { const d = Math.abs(x - cx) / (10 + (y - h * 0.7) * 1.4); if (d < 1 && Math.sin(y * 1.7 + x * 0.3 + t * 3) > 0.2 && PB(x, y) > -0.2) { c.fillStyle = d < 0.4 ? "#fff6dc" : "#c8b890"; c.fillRect(x, y, 1, 1); } }
  }
  // 2. Kū: a red sky, a giant of war with a crested helmet and a spear, burning villages, warriors falling
  function pKu(c, w, h, t) {
    vgrad(c, w, h, [[0, [40, 4, 8]], [0.45, [150, 30, 14]], [0.7, [230, 110, 30]], [1, [60, 14, 10]]]);
    const gx = w / 2 + 20, base = h * 0.92, sil = "#0e0406";
    c.fillStyle = sil;
    // the giant: legs apart, a feathered cloak, the crested mahiole, a long spear held high
    const body = [[-26, 0], [-18, -60], [-30, -64], [-34, -100], [-24, -118], [-10, -122], [-8, -134], [-14, -150], [-4, -164], [8, -164], [16, -150], [12, -134], [14, -122], [28, -118], [36, -100], [30, -64], [18, -60], [26, 0], [10, 0], [4, -50], [-4, -50], [-10, 0]];
    c.beginPath(); body.forEach(([x, y], i) => (i ? c.lineTo(gx + x, base + y * 0.95) : c.moveTo(gx + x, base + y * 0.95))); c.fill();
    for (let k = -6; k <= 6; k++) { c.fillRect(gx + k * 1.6 - 1, base - 158 * 0.95 - Math.abs(Math.cos(k * 0.3)) * 10, 2, 8); }
    c.save(); c.translate(gx + 30, base - 110); c.rotate(-0.5); c.fillRect(-2, -80, 3, 150); c.beginPath(); c.moveTo(-6, -80); c.lineTo(1, -98); c.lineTo(7, -80); c.fill(); c.restore();
    // its eyes, burning
    c.fillStyle = Math.sin(t * 3) > -0.5 ? "#ffd27a" : "#ff8a3a"; c.fillRect(gx - 5, base - 140, 3, 1); c.fillRect(gx + 4, base - 140, 3, 1);
    // the villages burning, small warriors, embers
    for (let k = 0; k < 6; k++) { const x = 20 + k * 22 + (k > 2 ? 160 : 0), y = base - 4; c.fillStyle = sil; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x, y - 12); c.lineTo(x + 8, y); c.fill(); for (let j = 0; j < 4; j++) { c.fillStyle = j % 2 ? "#ffcf6a" : "#ff6a2a"; c.fillRect(x - 3 + j * 2, y - 14 - ((t * 20 + j * 7 + k * 3) % 10), 1, 2); } }
    for (let k = 0; k < 10; k++) { const x = 30 + k * 13 + (k > 4 ? 140 : 0), y = base - 1; c.fillStyle = sil; c.fillRect(x, y - 7, 2, 7); c.fillRect(x - 1, y - 9, 4, 3); c.fillRect(x + 2, y - 8 - (k % 2) * 2, 5, 1); }
    for (let k = 0; k < 30; k++) { const u = (t * 0.25 + K.hash2(k, 3, 3)) % 1; c.fillStyle = u < 0.6 ? "#ffcf6a" : "#ff6a2a"; c.fillRect((K.hash2(k, 4, 3) * w + Math.sin(u * 6 + k) * 8) | 0, (base - u * h) | 0, 1, 1); }
  }
  // 3. the breaking: the white fire cracks; shards fly out over the great island; one goes up into the stars
  function pShatter(c, w, h, t) {
    vgrad(c, w, h, [[0, [4, 4, 14]], [0.5, [16, 20, 44]], [0.66, [20, 50, 70]], [1, [8, 22, 34]]]);
    stars(c, w, h * 0.5, 70, 7, t);
    // the great island below: a long silhouette with a volcano
    c.fillStyle = "#06100c"; c.beginPath(); c.moveTo(0, h); c.lineTo(10, h * 0.8); c.lineTo(60, h * 0.76); c.lineTo(120, h * 0.7); c.lineTo(170, h * 0.52); c.lineTo(186, h * 0.5); c.lineTo(205, h * 0.68); c.lineTo(270, h * 0.74); c.lineTo(w, h * 0.8); c.lineTo(w, h); c.fill();
    const cx = w / 2, cy = h * 0.26, u = Math.min(1, t / 2.5);
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(cx, cy, 16 * (1 - u * 0.6), 0, TAU); c.fill();
    for (let k = 0; k < 9; k++) {
      const up = k === 8, a = -Math.PI / 2 + (k - 4) * 0.33, dist = u * (up ? 120 : 60 + k * 9), ex = cx + Math.cos(up ? -Math.PI / 2 : a + Math.PI) * dist * (up ? 0.2 : 1.6), ey = cy + (up ? -dist * 0.8 : Math.abs(Math.sin(a)) * dist * 0.4 + dist * 0.8);
      for (let j = 0; j < 20; j++) { const f = j / 20, x = cx + (ex - cx) * (1 - f * 0.4), y = cy + (ey - cy) * (1 - f * 0.4) - (up ? 0 : Math.sin((1 - f) * Math.PI) * 10 * u); c.fillStyle = rgb(ELCOL[k]); c.globalAlpha = 1 - f; c.fillRect(Math.round(x), Math.round(y), j < 2 ? 2 : 1, j < 2 ? 2 : 1); }
      c.globalAlpha = 1;
    }
  }
  // 4. sleep and the ward: the mountain smoking, an eye shut in the smoke; the small island under its dome of light
  function pWard(c, w, h, t) {
    vgrad(c, w, h, [[0, [10, 8, 22]], [0.6, [40, 26, 46]], [0.75, [16, 30, 48]], [1, [8, 16, 30]]]);
    stars(c, w, h * 0.5, 40, 11, t);
    c.fillStyle = "#0a0608"; c.beginPath(); c.moveTo(0, h * 0.78); c.lineTo(70, h * 0.4); c.lineTo(96, h * 0.38); c.lineTo(170, h * 0.78); c.fill();
    for (let k = 0; k < 14; k++) { const u = (t * 0.08 + k / 14) % 1; c.fillStyle = `rgba(80,70,80,${0.45 * (1 - u)})`; c.beginPath(); c.arc(83 + Math.sin(u * 4 + k) * 10 + u * 20, h * 0.36 - u * 60, 6 + u * 12, 0, TAU); c.fill(); }
    // the eye in the smoke, shut, a red seam
    const ey = h * 0.22, op = Math.max(0, Math.sin(t * 0.7) - 0.92) * 10;
    c.strokeStyle = "rgba(255,60,30,0.6)"; c.lineWidth = 1; c.beginPath(); c.ellipse(96, ey, 14, 1 + op * 3, 0, 0, TAU); c.stroke();
    // Kuleana and its ward
    const ix = w * 0.72, iy = h * 0.78;
    c.fillStyle = "#08140c"; c.beginPath(); c.ellipse(ix, iy, 46, 7, 0, 0, TAU); c.fill();
    for (let a = 0; a < Math.PI; a += 0.02) { const x = ix + Math.cos(a) * 60, y = iy - Math.sin(a) * 44; c.fillStyle = (Math.floor(a * 40 + t * 4) % 6) < 2 ? "rgba(255,220,120,0.9)" : "rgba(255,200,90,0.35)"; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI + 0.3; c.strokeStyle = "rgba(255,210,110,0.18)"; c.beginPath(); c.moveTo(ix, iy - 44); c.lineTo(ix + Math.cos(a) * 60, iy - Math.sin(a) * 44 * 0.2); c.stroke(); }
    for (let y = Math.round(h * 0.8); y < h; y += 2) for (let x = 0; x < w; x += 3) if (Math.sin(x * 0.2 + y + t) > 0.85) { c.fillStyle = "#2a4a6a"; c.fillRect(x, y, 2, 1); }
  }
  // 5. three nights ago: the village at night, tiki in the mist with torches, the great hall burning
  function pRaid(c, w, h, t) {
    vgrad(c, w, h, [[0, [8, 6, 14]], [0.6, [30, 16, 22]], [0.8, [60, 24, 18]], [1, [20, 10, 10]]]);
    const base = h * 0.8;
    c.fillStyle = "#0a0606"; c.fillRect(0, base, w, h - base);
    // the hall, burning
    const hx = w * 0.55; c.fillStyle = "#120808"; c.beginPath(); c.moveTo(hx - 50, base); c.lineTo(hx - 50, base - 30); c.lineTo(hx, base - 70); c.lineTo(hx + 50, base - 30); c.lineTo(hx + 50, base); c.fill();
    for (let k = 0; k < 60; k++) { const u = (t * 0.5 + K.hash2(k, 1, 5)) % 1, x = hx - 40 + K.hash2(k, 2, 5) * 80 + Math.sin(u * 7 + k) * 5, y = base - 30 - u * 70 + Math.abs(x - hx) * 0.3; c.fillStyle = u < 0.3 ? "#fff0a0" : u < 0.6 ? "#ff9a3a" : "#c83a1a"; c.fillRect(Math.round(x), Math.round(y), 2, 2); }
    // the tiki in the mist: carved mask-bodies with stubby legs, torches
    for (let k = 0; k < 6; k++) { const x = 30 + k * 20 + (k > 2 ? 180 : 0), y = base; c.fillStyle = "#1a0e08"; c.fillRect(x - 5, y - 18, 10, 14); c.fillRect(x - 4, y - 4, 3, 4); c.fillRect(x + 1, y - 4, 3, 4); c.fillStyle = "#ff6a2a"; c.fillRect(x - 3, y - 14, 2, 1); c.fillRect(x + 1, y - 14, 2, 1); c.fillStyle = "#3a2214"; c.fillRect(x + 6, y - 22, 1, 12); c.fillStyle = Math.sin(t * 9 + k) > 0 ? "#ffcf6a" : "#ff8a3a"; c.fillRect(x + 5, y - 25, 3, 3); }
    // a tall masked figure behind them, a staff of skulls: ʻAnāʻanā
    const sx = w * 0.2; c.fillStyle = "#06030a"; c.beginPath(); c.moveTo(sx - 12, base); c.lineTo(sx - 8, base - 40); c.lineTo(sx - 12, base - 52); c.lineTo(sx, base - 66); c.lineTo(sx + 12, base - 52); c.lineTo(sx + 8, base - 40); c.lineTo(sx + 12, base); c.fill(); c.fillRect(sx + 14, base - 62, 2, 62); c.fillStyle = "#5ad8ff"; c.fillRect(sx + 13, base - 66, 4, 4); c.fillStyle = "#c86aff"; c.fillRect(sx - 3, base - 56, 2, 1); c.fillRect(sx + 2, base - 56, 2, 1);
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (K.noise(x / 40 + t * 0.1, y / 20) > 0.62) { c.fillStyle = "rgba(160,150,170,0.12)"; c.fillRect(x, y, 2, 2); }
  }
  Story.PANELS = { plasma: pPlasma, ku: pKu, shatter: pShatter, ward: pWard, raid: pRaid };

  // ---------------------------------------------------------------- the scenes
  const C = () => window.Cine;
  const at = (tx, ty) => ({ x: tx * T, y: ty * T });
  Story.SCENES = {};
  // the opening: the old story in pictures, then you come home across the water to a village in ashes
  Story.SCENES.intro = async (c) => {
    await c.fade(1, 0.01);
    await c.bars(true, 0.01);
    c.panel(pPlasma); await c.caption("Before the islands had names, there was one fire.\nThe Plasma: white as noon, every element burning in it at once.", 6.5); await c.endPanel();
    c.panel(pKu); await c.caption("Kū, god of war, wanted it for his own.\nWhere he walked the land burned, and every death made him stronger.", 6.5); await c.endPanel();
    c.panel(pShatter); await c.caption("So our ancestors broke the fire apart. Its pieces became the shards of the elements,\nscattered over the great island. And one was thrown up among the stars.", 7); await c.endPanel();
    c.panel(pWard); await c.caption("Starved, Kū sank into sleep beneath the mountain.\nThe keepers of the Sun Gate wove a ward over Kuleana, the island of the people.", 7); await c.endPanel();
    c.panel(pRaid); await c.caption("For a hundred generations, the story was only a chant.\nThen, three nights ago, something came out of the mist.", 6.5); await c.endPanel();
    await c.card("KULEANA", "responsibility", 3.6);
    // the island at dawn: the camera over the burned hall, then down to the shore where a canoe comes in
    const hq = Gear.PLOTS.find((p) => p.id === "hq"), camp = Village.CAMP;
    c.actor("chief", { who: "chief", x: camp.x - 22, y: camp.y + 4, dir: "right" });
    c.actor("builder", { who: "builder", x: camp.x + 22, y: camp.y + 2, dir: "left" });
    c.actor("keeper", { who: "keeper", x: camp.x, y: camp.y - 18, dir: "down" });
    const canoe = c.actor("canoe", { x: 3.5 * T, y: 21.2 * T, draw: drawCanoe, h: 20 });
    await c.pan(hq.x, hq.y - 40, 0); c.hero(-500, -500);
    await c.fade(0, 2.2);
    c.sfx("wind");
    await c.pan(hq.x - 40, hq.y + 30, 3.5);
    await c.pan(9 * T, 20.6 * T, 3);
    await c.walk("canoe", 8.4 * T, 21.2 * T, 26);
    c.actor("hero", { who: "hero", x: 9.2 * T, y: 20.6 * T, dir: "right" });
    c.sfx("splash");
    await c.wait(0.4);
    await c.walk("hero", 11.5 * T, 20.4 * T, 40);
    c.emote("hero", "!", 1.4); await c.wait(1.2);
    await c.say("narrator", "The smoke. The hall of the chiefs, black against the dawn.");
    c.follow("hero");
    await c.walk("hero", camp.x - 50, camp.y - 4, 46);
    c.face("chief", "left"); c.face("builder", "left"); c.face("keeper", "left");
    c.emote("builder", "!", 1.2);
    await c.pan(camp.x - 20, camp.y - 10, 1);
    await c.say("chief", "You came back. Mahalo ke Akua, you came back.");
    await c.say("chief", "Look at it. Three nights, and still it smokes.");
    await c.say("builder", "They came out of the sea mist with fire. Carved men. Tiki, walking like men, with torches in their wooden hands.", {});
    await c.say("builder", "I've raised every roof on this island. I watched every one of them burn.");
    await c.say("chief", "They were led. A tall man in a carved mask, with a staff of skulls. ʻAnāʻanā.");
    c.emote("hero", "?", 1.4);
    await c.say("keeper", "The kahuna ʻanāʻanā: the sorcerer who prays men to death. Banished from every island, long ago.");
    await c.say("chief", "He didn't come for our canoes or our food. He came for the hall. For what my family has kept beneath its floor since before memory.");
    await c.say("chief", "The chant-stones. They remember where the shards of the old fire were laid. He took them.");
    await c.say("chief", "And he took our people. Makani the trader. Kamaka the smith. Lehua, who heals us. The young one with his picture-box, Kawika.");
    await c.say("builder", "Kekoa went after them that same night. Alone, with a spear. He hasn't come back either.");
    await c.say("keeper", "They left through the Sun Gate. The ward over Kuleana keeps out the gods, not men: a sorcerer can walk through it, if he knows the old words.");
    await c.say("keeper", "The gate opens on the great island. Its highlands first: the fire country, under the old volcano.");
    await c.say("chief", "I am too old to follow them, and Pono must give us roofs again.");
    c.face("chief", "left");
    await c.say("chief", "So it falls to you. That is what our name means: Kuleana. The thing that is yours to carry.");
    await c.say("chief", "Go through the Sun Gate. Bring our people home. And find out where ʻAnāʻanā has gone, and what he wants with the old fire.");
    await c.say("keeper", "Come to the sanctum, behind the temple doors at the head of the road. I will wake the gate for you.");
    await c.say("builder", "And bring back anything I can build with. Wood, stone, rope, thatch. A village doesn't raise itself.");
    c.do(() => { const a = Cine.actors.get("hero"); if (a) c.hero(a.x, a.y, "side"); c.remove("hero"); c.remove("canoe"); });
    await c.release(1);
    await c.bars(false);
    c.do(() => { set("introDone"); G().banner("KULEANA", "The temple doors, at the head of the road"); });
  };
  function drawCanoe(ctx, x, y, t) {
    // a single-hulled outrigger: a koa hull, its outrigger float, the lashings; water lapping round it
    const bob = Math.sin(t * 2) * 1;
    ctx.fillStyle = "rgba(230,250,255,0.6)"; for (let k = 0; k < 6; k++) ctx.fillRect(x - 24 + k * 9, y + 3 + ((k + Math.floor(t * 4)) % 2), 5, 1);
    ctx.fillStyle = "#3a2214"; ctx.fillRect(x - 22, y - 3 + bob, 44, 6); ctx.fillStyle = "#8a4a24"; ctx.fillRect(x - 21, y - 3 + bob, 42, 3); ctx.fillStyle = "#c8804a"; ctx.fillRect(x - 21, y - 3 + bob, 42, 1);
    ctx.fillStyle = "#3a2214"; ctx.fillRect(x - 24, y - 2 + bob, 2, 3); ctx.fillRect(x + 22, y - 3 + bob, 3, 3);
    ctx.fillStyle = "#5a3a20"; ctx.fillRect(x - 10, y - 12 + bob, 1, 10); ctx.fillRect(x + 8, y - 12 + bob, 1, 10); ctx.fillStyle = "#3a2214"; ctx.fillRect(x - 14, y - 14 + bob, 26, 2);
    ctx.fillStyle = "#6a4024"; ctx.fillRect(x - 16, y - 16 + bob, 30, 3);
  }
  Story.drawCanoe = drawCanoe;

  // ---------------------------------------------------------------- the island each frame
  // a cutscene waiting to happen here (the intro on a new voyage; scenes queued by what happened away)
  let lastTry = -9;
  // saves from before the story: what had already happened is taken as having happened
  function migrate() {
    if (F("migrated")) return; Gear.ext().flags.migrated = 1;
    if (Level.cleared.size && !F("introDone")) Gear.ext().flags.introDone = 1;
    if (Gear.rescued("photog")) { Gear.ext().flags.explorerFree = 1; }
    if (Level.cleared.has("crown")) Gear.ext().flags.wayStone = Gear.ext().flags.seen_keeperStone = 1;
    if (Level.cleared.has("vents")) Gear.ext().flags.eyeOfKu = Gear.ext().flags.seen_keeperEye = 1;
    if (Level.cleared.has("heart")) Gear.ext().flags.starChant = 1;
    if (Gear.built("forge") && !Gear.ext().built.includes("forge")) Gear.ext().built.push("forge");
  }
  Story.migrate = migrate;
  Story.islandTick = function (P) {
    migrate();
    if (!window.Cine || Cine.active || (G() && G().fadeBusy())) return false;
    if (G().test()) {
      // the test world plays no story, but for the fall of Kuleana asked of the keeper: its homecoming
      if (Story._tf === 3) { Story._tf = 0; const q = queue(), i = q.indexOf("homeFallen"); if (i >= 0) q.splice(i, 1); Story.play("homeFallen"); return true; }
      return false;
    }
    const now = G().time(); if (now - lastTry < 0.5) return false; lastTry = now;
    if (!F("introDone")) { Story.play("intro"); return true; }
    const q = queue(); if (q.length) { const id = q.shift(); Gear.changed(); if (Story.SCENES[id]) { Story.play(id); return true; } }
    return false;
  };
  Story.play = function (id, opts) { set("seen_" + id); return Cine.play(Story.SCENES[id], Object.assign({ id }, opts || {})); };
  // places on the island you can use (a statue, a carving): { x, y, use() }
  Story.spots = [{ get x() { return Village.GORGE.steps.x; }, get y() { return Village.GORGE.steps.y; }, r: 34, when: () => window.Village && Village.fallen(), use: () => { if (Level.DEFS.labyrinth) { Level.unlock("labyrinth"); G().goTo("labyrinth"); } else G().say("The gorge", ["The steps go down into a dark with no bottom. Something below is breathing."]); } }];
  Story.spotAt = function (x, y) { for (const s of Story.spots) if ((!s.when || s.when()) && Math.hypot(s.x - x, s.y - y) < (s.r || 26)) return s; return null; };

  // ---------------------------------------------------------------- talking to the villagers
  const pick = (a) => a[(Math.random() * a.length) | 0];
  // what each one says now (the story so far decides), then what they do for you
  Story.lines = function (who) {
    const cleared = (n) => Level.cleared.has(n);
    if (who === "chief") {
      if (!cleared("crown")) return pick([["The Sun Gate is at the head of the road, behind the temple doors. Kahu Lā will wake it.", "Bring our people home."], ["Makani was taken first. He fought them with a stall pole, the fool. A brave fool."], ["Bring Pono what you find. Wood, stone, rope. A roof is a kind of courage."]]);
      if (!cleared("vents")) return pick([["Makani is home. The first light back in the village.", "He says the tiki carry their captives across the water, to the islands of the reef."], ["The chant-stones, the people, and now the shards themselves. What does ʻAnāʻanā want with all of it?"]]);
      if (!cleared("heart")) return pick([["The ruins in the interior. My grandmother called that country Kahiki-loa, the far place. No one goes there.", "That is where he is. I am sure of it now."], ["If ʻAnāʻanā means to wake what I think he means to wake... no. Go. Stop him."]]);
      return pick([["Kū is awake. And hungry. Every death in the world feeds him now.", "Find the shards before his servants do."], ["I chipped a shard out of a carving once, when I was a girl. My grandmother made me. I never understood why, until now."]]);
    }
    if (who === "builder") return pick([["Wood, stone, rope, thatch. Bring me those and I'll bring you roofs.", "What shall we raise?"], ["Every house on this island, I built. I'll build them all again.", "What shall we raise?"], ["The scaffold's palm trunks are lashed with olonā. Strongest rope there is.", "What do you need built?"]]);
    if (who === "vendor") return pick([["Shells are good here. What'll it be?"], ["Ah! My best customer. My only customer. What'll it be?"]]);
    if (who === "smith") return pick([["Shards, and fire. Let's see what we can make."], ["The anvil remembers every blow. So do I. What'll it be?"]]);
    if (who === "explorer") return pick([["I've seen places on that island nobody's ever photographed. Want me to go back out?"], ["The light in the deep caves... I need more film. And more courage."]]);
    if (who === "medic") return pick([["Let me see you. Hmm. You'll live.", "Who needs mending?"], ["Noni, ʻōhelo, kukui. The island gives us everything we need to heal."]]);
    if (who === "warrior") return pick([["Again. Always again. That's how a warrior is made."], ["The old war-chants are still in my bones. I'll teach you to carry them."]]);
    return ["..."];
  };
  Story.talk = function (who, p) {
    if (window.Village && p) Village.hold(p, G().player.x, G().player.y);
    // Makani with news of a star come down (the anomalies): his news first
    if (who === "vendor" && window.Secret && Secret.makani()) { const M = Secret.makani(); G().say("Makani", M.lines, () => { if (p) Village.release(p); M.onEnd && M.onEnd(); }); return; }
    const end = () => { if (p) Village.release(p); if (window.Trades && Trades.open) Trades.open(who); };
    G().say((Cine.CAST[who] || {}).name || who, Story.lines(who), end);
  };
  // ---------------------------------------------------------------- progress hooks
  // a land cleared: what it starts (called by main.js when the reward is given and the hero comes home)
  Story.cleared = function (name) {
    const Q = Story.ON_CLEAR[name]; if (Q) for (const id of [].concat(Q)) Story.queue(id);
  };
  Story.ON_CLEAR = {};

  // ================================================================== the rescues
  // how each captive looks where the land's last fight ended, waiting to be freed
  const stoneCache = {};
  function stoneOf(who) {
    if (stoneCache[who]) return stoneCache[who];
    const f = Cine.frame(who, "side", 0); if (!f) return null;
    const [cv, x] = K.canvas(24, 32); x.drawImage(f, 0, 0); const img = x.getImageData(0, 0, 24, 32), d = img.data;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const l = (d[i] * 0.3 + d[i + 1] * 0.5 + d[i + 2] * 0.2) / 255, v = l > 0.6 ? 168 : l > 0.42 ? 128 : l > 0.26 ? 92 : 58; d[i] = v; d[i + 1] = v - 4; d[i + 2] = v + 6; }
    x.putImageData(img, 0, 0); return (stoneCache[who] = cv);
  }
  Story.stoneOf = stoneOf;
  // Kekoa as the trickster left him in the hollow behind the lava fall: hung against the rock in ropes of lava
  // cooled to black glass (glossy where the light catches, glowing where they're still hot, cracking as they're
  // struck: crack 0..1), his head down, his breath moving his chest; drips of glass beneath
  function drawBound(ctx, X, Y, t, crack, gone) {
    ctx.fillStyle = "rgba(8,6,8,0.45)"; ctx.beginPath(); ctx.ellipse(X, Y + 1, 14, 4, 0, 0, TAU); ctx.fill();
    // the rock he's bound to: a dark slab behind him
    ctx.fillStyle = "#16121a"; ctx.fillRect(X - 13, Y - 40, 26, 41); ctx.fillStyle = "#26202a"; ctx.fillRect(X - 13, Y - 40, 26, 2); ctx.fillRect(X - 13, Y - 40, 2, 41); ctx.fillStyle = "#0a080c"; ctx.fillRect(X + 11, Y - 40, 2, 41);
    if (gone) return;
    const f = Cine.frame("warrior", "front", 0), br = Math.sin(t * 1.6) > 0 ? 1 : 0; if (f) ctx.drawImage(f, X - 12, Y - 33 + br * 0);
    if (Math.sin(t * 1.6) > 0.6) { ctx.fillStyle = "rgba(10,8,10,0.25)"; ctx.fillRect(X - 5, Y - 20, 10, 1); }
    // the ropes of glass: across the chest, the waist, the knees, pinned into the rock either side
    for (const [yy, w] of [[-22, 15], [-14, 14], [-6, 12]]) {
      for (let x = -w; x <= w; x++) { const sag = Math.round(Math.abs(x) < w - 3 ? 1 : 0), hot = Math.sin(x * 0.7 + yy + t * 2) > 0.7 && crack < 0.9;
        ctx.fillStyle = "#0c0a10"; ctx.fillRect(X + x, Y + yy + sag, 1, 3); ctx.fillStyle = hot ? "#c8501a" : x % 5 === 0 ? "#6a6a84" : "#24202e"; ctx.fillRect(X + x, Y + yy + sag, 1, 1); }
      if (crack > 0) for (let k = 0; k < Math.round(crack * 5); k++) { const cx = X - w + 3 + ((K.hash2(k, yy, 4) * (w * 2 - 6)) | 0); ctx.fillStyle = crack > 0.6 ? "#ffd080" : "#ff8a3a"; ctx.fillRect(cx, Y + yy, 1, 3); ctx.fillRect(cx + 1, Y + yy + 1, 1, 1); }
    }
    // drips of glass hung from the lowest rope, one still glowing
    for (let k = 0; k < 4; k++) { const dx = -9 + k * 6, L2 = 2 + ((K.hash2(k, 3, 5) * 3) | 0); ctx.fillStyle = k === 2 ? "#ff7a2a" : "#1a1620"; ctx.fillRect(X + dx, Y - 3, 1, L2); }
  }
  Story.drawBound = drawBound;
  Story.drawRescue = function (ctx, b, X, Y, t) {
    const r = b.reward; if (!r.startsWith("rescue:")) return false;
    const who = r.slice(7);
    if (who === "vendor") {
      // Makani, curled in the ash of the ember giant: a ring of cooling cinders, cracks still glowing, smoke
      ctx.fillStyle = "#1e1612"; ctx.beginPath(); ctx.ellipse(X, Y - 2, 22, 8, 0, 0, TAU); ctx.fill();
      for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, r2 = 14 + K.hash2(k, 1, 4) * 7; if (Math.sin(t * 2 + k) > 0) { ctx.fillStyle = k % 3 ? "#ff6a2a" : "#ffcf6a"; ctx.fillRect(Math.round(X + Math.cos(a) * r2), Math.round(Y - 2 + Math.sin(a) * r2 * 0.36), 2, 1); } }
      const f = Cine.frame("vendor", "side", 0); if (f) { ctx.save(); ctx.translate(X, Y - 4); ctx.rotate(-Math.PI / 2); ctx.globalAlpha = 0.95; ctx.drawImage(f, -16, -12); ctx.restore(); ctx.globalAlpha = 1; }
      for (let k = 0; k < 4; k++) { const u = (t * 0.4 + k / 4) % 1; ctx.fillStyle = `rgba(90,84,90,${0.45 * (1 - u)})`; ctx.fillRect(Math.round(X - 8 + k * 5 + Math.sin(u * 5) * 3), Math.round(Y - 10 - u * 26), 3, 3); }
      return true;
    }
    if (who === "smith") {
      // Kamaka, buried to the chin on the sandbar: a mound of wet sand, his head, his beard, his eyes rolling
      ctx.fillStyle = "#c8a870"; ctx.beginPath(); ctx.ellipse(X, Y - 1, 16, 6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#e2c890"; ctx.beginPath(); ctx.ellipse(X - 3, Y - 3, 11, 3, 0, 0, TAU); ctx.fill();
      const f = Cine.frame("smith", "front", 0); if (f) ctx.drawImage(f, 0, 0, 24, 18, X - 12, Y - 19, 24, 18);
      if (Math.sin(t * 1.3) > 0.85) { ctx.fillStyle = "#e8e0d0"; ctx.fillRect(X - 5, Y - 9, 2, 1); ctx.fillRect(X + 3, Y - 9, 2, 1); }
      for (let k = 0; k < 3; k++) { const u = (t * 0.5 + k / 3) % 1; ctx.fillStyle = `rgba(230,250,255,${0.6 * (1 - u)})`; ctx.fillRect(Math.round(X - 18 - u * 6 + k * 18), Math.round(Y + 4), 6, 1); }
      return true;
    }
    if (who === "photog") {
      // Kawika, turned to stone mid-shout, his camera raised; a faint glow in the cracks of the curse
      const f = stoneOf("explorer"); if (f) ctx.drawImage(f, X - 12, Y - 31);
      ctx.fillStyle = "rgba(10,12,16,0.3)"; ctx.fillRect(X - 9, Y + 1, 18, 3);
      for (let k = 0; k < 5; k++) if (Math.sin(t * 2.4 + k * 1.3) > 0.5) { ctx.fillStyle = "#c86aff"; ctx.fillRect(Math.round(X - 5 + K.hash2(k, 1, 8) * 10), Math.round(Y - 28 + K.hash2(k, 2, 8) * 24), 1, 2); }
      return true;
    }
    if (who === "medic") {
      // Lehua in a pod of the brood: a translucent sac on a stalk of resin, veins pulsing, her shape inside
      const pulse = 0.5 + 0.5 * Math.sin(t * 3);
      ctx.fillStyle = "#3a2a18"; ctx.fillRect(X - 2, Y - 4, 4, 6);
      ctx.fillStyle = `rgba(160,120,70,${0.75})`; ctx.beginPath(); ctx.ellipse(X, Y - 20, 12, 18, 0, 0, TAU); ctx.fill();
      const f = Cine.frame("medic", "front", 0); if (f) { ctx.globalAlpha = 0.55; ctx.drawImage(f, X - 12, Y - 36); ctx.globalAlpha = 1; }
      ctx.fillStyle = `rgba(236,210,150,${0.35 + pulse * 0.2})`; ctx.beginPath(); ctx.ellipse(X - 4, Y - 26, 4, 7, -0.3, 0, TAU); ctx.fill();
      ctx.strokeStyle = `rgba(110,60,40,${0.6 + pulse * 0.3})`; ctx.lineWidth = 1; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(X - 10 + k * 6, Y - 6); ctx.quadraticCurveTo(X - 12 + k * 7, Y - 22, X - 6 + k * 4, Y - 36); ctx.stroke(); }
      return true;
    }
    if (who === "warrior") { drawBound(ctx, X, Y, t, 0); return true; }
    return false;
  };
  // a captive taken up: the scene where they're freed (in the land), and their homecoming queued
  Story.rescued = function (who) {
    const L = Level.cur, b = L && L.pickups.find((q) => q.reward === "rescue:" + who), pos = b ? { x: b.x, y: b.y } : { x: G().player.x + 30, y: G().player.y };
    const S = { vendor: "freeVendor", smith: "freeSmith", photog: "findKawika", medic: "freeMedic", warrior: "freeWarrior" }[who];
    // (in the test world too: the scenes are worth seeing; the test world just doesn't keep anything)
    if (!S || !Story.SCENES[S]) return false;
    Story.pos = pos; Story.play(S);
    return true;
  };

  // ---- Section 1: Makani, out of the ember giant
  Story.SCENES.freeVendor = async (c) => {
    const p = Story.pos; c.hero(p.x - 34, p.y + 6, "side"); await c.bars(true);
    await c.pan(p.x, p.y - 10, 1);
    c.actor("vendor", { who: "vendor", x: p.x, y: p.y, dir: "down", alpha: 1 }); c.sfx("hurt");
    c.emote("vendor", "sweat", 1.6); await c.wait(0.8);
    await c.say("vendor", "*cough* Is it out? Is the fire out?");
    await c.say("vendor", "That thing... Kahu-Ahi. The tiki fed me to it like a log to a fire. It wore me like a heart.");
    await c.say("vendor", "You came for me? All this way, for a trader?");
    c.emote("hero", "heart", 1.4);
    await c.say("vendor", "Listen. The others aren't here. The tiki took them over the water: I heard the war canoes, paddles in the dark.");
    await c.say("vendor", "And this. I pulled it off a dead tiki before they threw me in.");
    c.flash("255,236,180", 0.5); c.sfx("pickup");
    await c.say("narrator", "A flat stone, carved with lines and knots: a chart of the sea roads. It points from the highlands' shore to a scatter of islands on the reef... and past them, inland, to a carved eye.");
    await c.say("vendor", "A way-stone. Take it to Kahu Lā: the old man reads stones better than anyone alive.");
    await c.say("vendor", "I'll find my own way home. I know these hills. Go on!");
    c.do(() => { set("wayStone"); Story.queue("homeVendor"); });
    await c.walk("vendor", p.x - 90, p.y + 30, 60); c.remove("vendor");
    await c.release(0.8); await c.bars(false);
  };
  Story.SCENES.homeVendor = async (c) => {
    const C2 = Village.CAMP; await c.bars(true);
    c.actor("vendor", { who: "vendor", x: C2.x + 30, y: C2.y + 4, dir: "left" }); c.actor("chief", { who: "chief", x: C2.x - 22, y: C2.y + 4, dir: "right" }); c.actor("builder", { who: "builder", x: C2.x, y: C2.y - 18, dir: "down" });
    await c.pan(C2.x, C2.y - 6, 1.2);
    await c.say("chief", "Makani! Oh, Makani.");
    await c.say("vendor", "Aliʻi. They burned my stall.");
    await c.say("builder", "Then I'll build you a better one. Bring me wood and thatch.");
    await c.say("vendor", "Hear that? Bring Pono what he needs, and I'll trade you anything I have. Even the good shells.");
    await c.say("chief", "Show Kahu Lā the stone. If ʻAnāʻanā's road goes over the sea, that is where we go next.");
    await c.release(0.8); await c.bars(false);
  };
  // ---- Section 2: Kamaka, dug out of the sand; the Eye of Kū
  Story.SCENES.freeSmith = async (c) => {
    const p = Story.pos; c.hero(p.x - 34, p.y + 6, "side"); await c.bars(true);
    await c.pan(p.x, p.y - 10, 1);
    c.actor("smith", { who: "smith", x: p.x, y: p.y, dir: "down", hidden: true });
    c.fx((ctx, ox, oy, t) => { if (!Cine.actors.get("smith") || !Cine.actors.get("smith").hidden) return; const f = Cine.frame("smith", "front", 0); ctx.fillStyle = "#c8a870"; ctx.beginPath(); ctx.ellipse(p.x - ox, p.y - oy - 1, 16, 6, 0, 0, TAU); ctx.fill(); if (f) ctx.drawImage(f, 0, 0, 24, 18, Math.round(p.x - ox - 12), Math.round(p.y - oy - 19), 24, 18); });
    await c.say("smith", "Ahh! A face! Get me OUT of here!");
    for (let k = 0; k < 3; k++) { c.sfx("hop"); c.shake(0.15); for (let j = 0; j < 8; j++) Combat.addPart({ x: p.x + (Math.random() - 0.5) * 20, y: p.y - 4, vx: (Math.random() - 0.5) * 80, vy: -60 - Math.random() * 60, g: 260, life: 0.6, col: "#d8c090", size: 1, kind: "debris" }); await c.wait(0.45); }
    c.do(() => { Cine.actors.get("smith").hidden = false; }); c.sfx("splash");
    await c.say("smith", "Four tides. They buried me to the chin and sat on the rocks to watch the sea come in. Four tides, and it never came high enough. Ha!");
    await c.say("smith", "The sorcerer's men. They're taking every shard they can find, and every one goes the same way: to his temple, in the ruins of the interior.");
    await c.say("smith", "No road goes there. Not on foot. Their own sun gate stands in the ruins, and it only answers to a key. This.");
    c.flash("200,120,80", 0.5); c.sfx("pickup");
    await c.say("narrator", "A disc of black obsidian, warm to the touch, carved with a staring eye at its centre. The Eye of Kū.");
    await c.say("smith", "I took it off their kahuna when he bent down to laugh at me. Cost me a beating. Worth it.");
    await c.say("smith", "Kahu Lā can tune our gate to theirs with that. Then you can go and knock on the sorcerer's door.");
    c.do(() => { set("eyeOfKu"); Story.queue("homeSmith"); });
    await c.walk("smith", p.x - 80, p.y + 30, 50); c.remove("smith");
    await c.release(0.8); await c.bars(false);
  };
  Story.SCENES.homeSmith = async (c) => {
    const C2 = Village.CAMP; await c.bars(true);
    c.actor("smith", { who: "smith", x: C2.x + 30, y: C2.y + 6, dir: "left" }); c.actor("builder", { who: "builder", x: C2.x + 4, y: C2.y - 16, dir: "right" }); c.actor("chief", { who: "chief", x: C2.x - 24, y: C2.y + 4, dir: "right" });
    await c.pan(C2.x, C2.y - 6, 1.2);
    await c.say("builder", "Kamaka! You stink of the sea.");
    await c.say("smith", "And you of sawdust. Where's my forge?");
    await c.say("builder", "Under a heap of ash. Bring me stone, and I'll build you a forge that'll outlast us both.");
    await c.say("smith", "Until then I'll work in the open. The anvil doesn't care about a roof.");
    await c.say("chief", "Take the Eye to Kahu Lā. Whatever ʻAnāʻanā is doing in that temple, I want it stopped before it's finished.");
    await c.release(0.8); await c.bars(false);
  };
  // ---- the keeper: reading the way-stone; tuning the gate with the Eye; the enchantment; his warning
  Story.keeperTalk = function () {
    if (F("wayStone") && !F("seen_keeperStone")) { Story.play("keeperStone"); return true; }
    if (F("eyeOfKu") && !F("seen_keeperEye")) { Story.play("keeperEye"); return true; }
    if (Level.cleared.has("basin") && !F("gateEnchanted")) { Story.play("keeperEnchant"); return true; }
    return false;
  };
  const keeperPos = () => { const n = Level.cur.npcs.find((q) => q.who === "keeper"); return n ? { x: n.x, y: n.y } : { x: 17.4 * T, y: 8.6 * T }; };
  Story.SCENES.keeperStone = async (c) => {
    const k = keeperPos(); await c.bars(true); await c.pan(k.x - 30, k.y - 10, 0.8);
    await c.say("keeper", "A way-stone. Tiki work, but old: older than ʻAnāʻanā, older than me.");
    await c.say("keeper", "These lines are the sea roads. Here, the reef islands south of the great island: the Archipelago. The canoes went there.");
    await c.say("keeper", "And here, inland, past the edge of the carving: the eye. Kahiki-loa. A temple nobody living has seen.");
    await c.say("keeper", "There's no road marked to it. Whoever carved this never came back to finish the way.");
    await c.say("keeper", "Go to the Archipelago. Our people are there, and someone there may know the rest.");
    await c.release(0.6); await c.bars(false); G().openGlobe();
  };
  Story.SCENES.keeperEye = async (c) => {
    const k = keeperPos(), gx = 14 * T, gy = 7.2 * T - 50; await c.bars(true); await c.pan(k.x - 30, k.y - 10, 0.8);
    await c.say("keeper", "The Eye of Kū. So it's true: he has a gate of his own.");
    await c.say("keeper", "Stand back. The old gates were all one gate, once. Ours still remembers the others' songs.");
    await c.pan(gx, gy + 30, 1);
    c.sfx("chant"); c.shake(0.3);
    const stop = c.fx((ctx, ox, oy, t, gl, age) => { const R = 30 + age * 20; for (let k2 = 0; k2 < 40; k2++) { const a = k2 / 40 * TAU + age * 2; ctx.fillStyle = k2 % 2 ? "#f0a050" : "#5a2a14"; ctx.fillRect(Math.round(gx - ox + Math.cos(a) * R * 0.6), Math.round(gy - oy + 20 + Math.sin(a) * R * 0.4), 2, 2); } });
    c.do(() => { Level.portalStyle = "tribal"; Level.cur.portalOpen = true; }); c.flash("240,160,80", 0.6);
    await c.wait(1.6); stop(); c.do(() => { Level.cur.portalOpen = false; });
    await c.say("keeper", "There. The ruins' gate answered. Orange and brown: the colours of the old tribal kapa. ʻAnāʻanā's people.");
    await c.say("keeper", "The gate will take you to the pass below his temple. Go carefully. A sorcerer in his own temple is a sorcerer at his strongest.");
    c.do(() => { Level.unlock("pass"); });
    await c.release(0.6); await c.bars(false);
  };
  Story.SCENES.keeperEnchant = async (c) => {
    const k = keeperPos(); await c.bars(true); await c.pan(k.x - 20, k.y - 10, 0.8);
    await c.say("keeper", "Before you go down to the catacombs. Come here. Kneel.");
    c.emote("hero", "?", 1.2);
    await c.say("keeper", "Hold still. This is the oldest chant my family keeps.");
    c.sfx("chant");
    const stop = c.fx((ctx, ox, oy, t, gl, age) => { const P = G().player; for (let k2 = 0; k2 < 24; k2++) { const a = k2 / 24 * TAU + age * 3, r = 20 - age * 5; ctx.fillStyle = k2 % 2 ? "#ffe08a" : "#ff8a5a"; ctx.fillRect(Math.round(P.x - ox + Math.cos(a) * r), Math.round(P.y - oy - 14 + Math.sin(a) * r * 0.6), 1, 2); } });
    await c.wait(2.2); c.flash("255,230,150", 0.7); stop();
    await c.say("keeper", "There. The gate will answer to you now, as it answers to me. Speak to the disc, and it will listen.");
    await c.say("hero", "Why? You're the keeper.");
    await c.say("keeper", "I've watched the smoke of the braziers every night since the raid. It shows me the same thing, over and over.");
    await c.say("keeper", "Something is coming for the keeper of the gate. I don't know when. I don't know what.");
    await c.say("keeper", "Don't ask me more. Some things are fated, and the knowing doesn't change them. It only makes the waiting worse.");
    c.do(() => set("gateEnchanted"));
    await c.release(0.6); await c.bars(false);
  };
  // ---- Section 3: Kawika, found turned to stone
  Story.SCENES.findKawika = async (c) => {
    const p = Story.pos; c.hero(p.x - 34, p.y + 6, "side"); await c.bars(true); await c.pan(p.x, p.y - 12, 1);
    c.actor("stone", { x: p.x, y: p.y, draw: (ctx, x, y) => { const f = stoneOf("explorer"); if (f) ctx.drawImage(f, x - 12, y - 31); } });
    c.emote("hero", "!", 1.4); await c.wait(1);
    await c.say("narrator", "Kawika. Or what ʻAnāʻanā left of him: stone from head to foot, his camera raised to his eye, his mouth open on a shout that never ended.");
    await c.say("narrator", "Still, in the cracks of the curse, something flickers. He isn't gone. Not all the way.");
    await c.say("narrator", "You lift him onto your back. He is very heavy, and very cold.");
    c.do(() => { c.remove("stone"); Story.queue("kawikaStone"); });
    await c.release(0.8); await c.bars(false);
  };
  Story.SCENES.kawikaStone = async (c) => {
    const C2 = Village.CAMP, sx = C2.x + 4, sy = C2.y + 30; await c.bars(true);
    c.actor("stone", { x: sx, y: sy, draw: (ctx, x, y, t, a) => { const f = a.free ? Cine.frame("explorer", "side", 0) : stoneOf("explorer"); if (f) ctx.drawImage(f, x - 12, y - 31); } });
    c.actor("keeper", { who: "keeper", x: sx - 30, y: sy - 4, dir: "right" }); c.actor("smith", { who: "smith", x: sx + 28, y: sy - 2, dir: "left" }); c.actor("chief", { who: "chief", x: sx - 6, y: sy - 34, dir: "down" });
    await c.pan(sx, sy - 14, 1.4);
    await c.say("chief", "Kahu Lā came down from the sanctum himself. He's never left the gate in my lifetime.");
    await c.say("keeper", "This is pōhaku curse, the sorcerer's prayer turned to stone. Stone holds whatever the sun gives it.");
    await c.say("keeper", "I'll warm it with the sun's chant until it's ready to give. Kamaka: when it rings, strike. Not before.");
    await c.say("smith", "I've struck a thousand stones. Never one with a man in it.");
    c.sfx("chant");
    const stop = c.fx((ctx, ox, oy, t, gl, age) => { for (let k2 = 0; k2 < 30; k2++) { const a = k2 / 30 * TAU + age, r = 26 - Math.min(20, age * 6); ctx.fillStyle = k2 % 3 ? "#ffe08a" : "#ff9a4a"; ctx.fillRect(Math.round(sx - ox + Math.cos(a) * r), Math.round(sy - oy - 16 + Math.sin(a) * r * 0.5), 1, 2); } });
    await c.wait(2.6); c.sfx("chime"); await c.say("keeper", "Now!", { shout: true });
    stop(); c.sfx("stone"); c.shake(0.6); c.flash("255,255,240", 0.9);
    for (let j = 0; j < 30; j++) Combat.addPart({ x: sx + (Math.random() - 0.5) * 16, y: sy - 16 + (Math.random() - 0.5) * 20, vx: (Math.random() - 0.5) * 160, vy: -40 - Math.random() * 120, g: 300, life: 0.9, col: Math.random() < 0.5 ? "#9a948a" : "#6a6660", size: 2, kind: "debris" });
    c.do(() => { Cine.actors.get("stone").free = true; });
    await c.wait(0.8);
    await c.say("explorer", "...the light! Did you see it? Did anyone see it?!", { shout: true });
    await c.say("explorer", "It came up out of the altar. Smoke, and fire inside the smoke, and a face... a face like a carved god's, but alive.");
    await c.say("explorer", "And ʻAnāʻanā went down on his knees to it. And it... ate him. It drank him like water.");
    await c.say("explorer", "Then it looked at me. That's the last thing I remember.");
    await c.say("chief", "Kū.");
    c.emote("keeper", "...", 2);
    await c.say("explorer", "My camera! It's... it's all right. If I can develop what's on these plates, you'll see it too.");
    await c.say("explorer", "I'll need a darkroom. Somewhere dark and cool. The sea cave, maybe.");
    c.do(() => { set("explorerFree"); set("muralDue"); Gear.rescue("photog"); });
    await c.say("chief", "When you're ready, come to the sea cave. Both of you. There's something there I should have shown you a long time ago.");
    await c.release(0.8); await c.bars(false);
  };
  // ---- Section 4: Lehua out of the brood's pod; the keeper taken; the gate broken
  Story.SCENES.freeMedic = async (c) => {
    const p = Story.pos; c.hero(p.x - 34, p.y + 6, "side"); await c.bars(true); await c.pan(p.x, p.y - 14, 1);
    const pod = c.actor("pod", { x: p.x, y: p.y, draw: (ctx, x, y, t, a) => { if (a.burst) return; const fake = { reward: "rescue:medic" }; Story.drawRescue(ctx, fake, x, y, t); } });
    await c.say("narrator", "Inside the pod, a shape. A woman, curled up asleep in the resin, a lei of maile still round her neck.");
    for (let k = 0; k < 3; k++) { c.sfx("squelch"); c.shake(0.12); await c.wait(0.5); }
    c.do(() => { pod.burst = true; for (let j = 0; j < 24; j++) Combat.addPart({ x: p.x + (Math.random() - 0.5) * 18, y: p.y - 20 + (Math.random() - 0.5) * 24, vx: (Math.random() - 0.5) * 120, vy: -30 - Math.random() * 90, g: 260, life: 0.8, col: Math.random() < 0.5 ? "#c8a060" : "#e8d2a0", size: 2, kind: "debris" }); });
    c.actor("medic", { who: "medic", x: p.x, y: p.y, dir: "down" }); c.sfx("splash");
    await c.wait(0.6); c.emote("medic", "sweat", 1.4);
    await c.say("medic", "...where... Lehua. My name is Lehua. I'm Lehua.");
    await c.say("medic", "They kept me alive. The bat's brood. They keep their food alive so it stays fresh. I listened to it feed for days.");
    await c.say("medic", "You're from Kuleana. I can tell by the tattoo. Is everyone... is anyone...?");
    c.emote("hero", "heart", 1.4);
    await c.say("medic", "Then take me home. I've been gone too long. Someone will have cut themselves on something by now.");
    c.do(() => { set("keeperDue"); });
    await c.walk("medic", p.x - 60, p.y + 26, 40); c.remove("medic"); c.remove("pod");
    await c.release(0.8); await c.bars(false);
  };
  // arriving at the sanctum after the catacombs: the gate shatters behind you; Kahu Lā is gone
  Story.levelTick = function (L, P) {
    if (!window.Cine || Cine.active || G().fadeBusy()) return false;
    // the test world's "fall of Kuleana": arrived at the mountain, play the summit and what follows, then home
    if (Story._tf === 1 && L.name === "ascent") {
      Story._tf = 2; const sh = L.def.shift || 0; P.x = (22 + sh) * T; P.y = 33 * T; P.dir = "up";
      for (const e of L.enemies) if (e.y < 40 * T) { e.dead = true; e.gone = true; }
      Story.play("summit").then(() => Story.play("phoenixFall")).then(() => { Story._tf = 3; G().goTo("island"); });
      return true;
    }
    if (L.name === "sanctum" && F("keeperDue") && !F("keeperTaken")) { Story.play("keeperGone"); return true; }
    return false;
  };
  Story.SCENES.keeperGone = async (c) => {
    const gx = 14 * T, gy = 7.2 * T, k = keeperPos();
    await c.bars(true); await c.pan(gx, gy - 20, 0.6);
    c.sfx("stone"); c.shake(0.8); c.flash("255,200,140", 0.8);
    c.do(() => { set("portalBroken"); set("keeperTaken"); set("keeperDue", 0); });
    for (let j = 0; j < 40; j++) Combat.addPart({ x: gx + (Math.random() - 0.5) * 50, y: gy - 50 + (Math.random() - 0.5) * 40, vx: (Math.random() - 0.5) * 200, vy: -50 - Math.random() * 120, g: 320, life: 1.1, col: Math.random() < 0.5 ? "#9a8a7a" : "#d8b070", size: 2, kind: "debris" });
    await c.wait(1.2);
    await c.say("narrator", "Behind you the Sun Gate cracks across its face with a sound like a canoe's hull splitting, and goes cold.");
    await c.pan(k.x, k.y, 1.4);
    const stop = c.fx((ctx, ox, oy, t) => {
      // where he stood: his sun staff snapped in two, scorched prints far too big for a man, and a hook-shaped
      // burn still glowing teal in the stone
      ctx.fillStyle = "#3a2214"; ctx.save(); ctx.translate(k.x - ox - 6, k.y - oy + 4); ctx.rotate(0.4); ctx.fillRect(0, 0, 14, 2); ctx.restore(); ctx.save(); ctx.translate(k.x - ox + 8, k.y - oy + 2); ctx.rotate(-0.9); ctx.fillRect(0, 0, 10, 2); ctx.restore();
      ctx.fillStyle = "#f2c040"; ctx.fillRect(Math.round(k.x - ox + 14), Math.round(k.y - oy - 4), 3, 3);
      for (let j = 0; j < 5; j++) { const fx = k.x - ox + 10 + j * 22, fy = k.y - oy + 26 + (j % 2) * 8; ctx.fillStyle = "rgba(20,10,8,0.55)"; ctx.beginPath(); ctx.ellipse(fx, fy, 7, 4, 0.3, 0, TAU); ctx.fill(); }
      const hx = k.x - ox - 30, hy = k.y - oy + 10; ctx.strokeStyle = `rgba(90,232,255,${0.5 + 0.3 * Math.sin(t * 4)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy, 8, 0.2, Math.PI * 1.3); ctx.lineTo(hx - 6, hy - 14); ctx.stroke();
    });
    await c.wait(1);
    c.emote("hero", "!", 1.4);
    await c.say("narrator", "Kahu Lā is gone. His staff lies snapped on the stones. Prints are burned into the floor, far too large for any man's foot, and beside them a mark like a great fishhook, still glowing.");
    await c.say("narrator", "Something is coming for the keeper of the gate, he said. I don't know when.");
    c.do(() => { Story.queue("homeMedic"); }); stop();
    await c.release(1); await c.bars(false);
  };
  Story.SCENES.homeMedic = async (c) => {
    const C2 = Village.CAMP; await c.bars(true);
    const cast = [["chief", -24, 4, "right"], ["medic", 26, 6, "left"], ["builder", 4, -18, "down"], ["smith", -6, 22, "up"], ["vendor", 40, -10, "left"], ["explorer", -40, -8, "right"]];
    for (const [w, dx, dy, d] of cast) if (w === "medic" || Village.present(w)) c.actor(w, { who: w, x: C2.x + dx, y: C2.y + dy, dir: d });
    await c.pan(C2.x, C2.y - 4, 1.2);
    await c.say("chief", "Lehua! Thank the gods.");
    await c.say("medic", "Thank this one. And sit down, all of you, I want to look at your hands. Pono, what did you do to that thumb?");
    await c.say("hero", "Kahu Lā is gone. The gate is broken.");
    c.emote("chief", "...", 2);
    await c.say("chief", "He knew. He told you, didn't he? Something would come for the keeper.");
    await c.say("explorer", "Prints in the stone, you said. And a hook. A great fishhook, glowing.");
    await c.say("chief", "The ward over Kuleana was Kahu Lā's. His line wove it, and he held it. If he's taken...");
    await c.say("builder", "The gate I can mend. I've seen it built in the chants. But the disc won't wake for wood and stone. It needs a shard of every land: tribal, fire, life, water, storm, the glow, blood, stone.");
    await c.say("smith", "You'll have most of those already. The rest are out there.");
    await c.say("medic", "And when it's mended, you won't go alone again.");
    await c.say("medic", "I've patched these people up my whole life. Pono, Kamaka, Makani, the aliʻi herself. They're braver than they know. They were only waiting for someone to stand behind them.");
    await c.say("medic", "Take one of them with you, each time. Train them in Hale Koa's yard. If they fall, I'll put them back together.");
    await c.say("chief", "Kū is at the mountain. I can feel him in the ground, like a drum under the floor. Every death on that island feeds him.");
    await c.say("chief", "We go while he's still weak. Before he's finished what ʻAnāʻanā began.");
    await c.release(1); await c.bars(false);
    c.do(() => G().banner("COMPANIONS", "Choose one to fight beside you when you set out. Train them in Hale Koa"));
  };
  // Pono mends the gate: it wakes in the volcano's colours
  Story.built = function (id) {
    if (id === "portal") { Story.queue("gateMended"); return; }
    const P2 = window.Village && Village.PROJECTS.find((q) => q.id === id);
    G().banner((P2 ? P2.name : id).toUpperCase(), "Pono gets to work");
  };
  Story.SCENES.gateMended = async (c) => {
    const C2 = Village.CAMP; await c.bars(true);
    c.actor("builder", { who: "builder", x: C2.x + 20, y: C2.y, dir: "left" }); c.actor("chief", { who: "chief", x: C2.x - 22, y: C2.y + 4, dir: "right" });
    await c.pan(C2.x, C2.y - 4, 1);
    await c.say("builder", "It's done. The disc's set and lashed, and every shard you brought is pressed into its face.");
    await c.say("builder", "But listen. When it woke, it didn't burn gold. It burned red. Red and black, like the mountain.");
    await c.say("chief", "Then that's where it wants to take you. To the volcano. To him.");
    await c.say("chief", "Kahu Lā made you able to speak to the gate. Speak to it now. The mountain's crust first: a maze of cooling rock and fire under it.");
    await c.say("builder", "Be careful up there. The mountain is... hungry.");
    c.do(() => { Level.unlock("crust"); set("volcanoOpen"); });
    await c.release(0.8); await c.bars(false);
  };
  // after the crust: Pono, at night, at the edge of the jungle, talking to someone who isn't there
  Story.SCENES.builderPact = async (c) => {
    const bx = 40 * T, by = 7.2 * T; await c.bars(true);
    c.actor("builder", { who: "builder", x: bx - 18, y: by + 10, dir: "right" });
    const fig = c.actor("figure", { x: bx + 20, y: by + 4, h: 40, alpha: 0, draw: drawStranger });
    await c.fade(1, 0.6); await c.pan(bx, by - 6, 0); await c.fade(0.35, 1.2, "4,6,20");
    await c.say("narrator", "That night, past the last houses, where the jungle begins.");
    c.do(() => { fig.alpha = 1; }); c.sfx("blink");
    await c.say("builder", "...one of each. Like you asked. Tribal, fire, life, water, storm, glow, blood, stone. Pressed into the gate, all of them.");
    await c.say("stranger", "So the gate is open, and the mountain is waiting. Good. You have done well, Pono.", { whisper: true });
    await c.say("builder", "And the rest? You said that when the shards came to the mountain, you'd...");
    await c.say("stranger", "A bargain with a god is a bargain kept. When the fire is lit on the mountain, the dead can be called back from Pō. Your Malia will come home.", { whisper: true });
    c.emote("builder", "tear", 2);
    await c.say("builder", "She was in the hall when it burned. I couldn't get to her. I heard her and I couldn't...");
    await c.say("stranger", "Hush. Say nothing to the chiefess. Say nothing to the one with the spear. They wouldn't understand what it is to lose a wife.", { whisper: true });
    c.sfx("blink"); c.flash("90,232,255", 0.5); c.do(() => { fig.alpha = 0; });
    await c.wait(1);
    await c.say("narrator", "Where the stranger stood, a mark glows in the sand for a moment, the shape of a great fishhook. Then it's gone.");
    await c.fade(1, 0.8); c.do(() => { c.remove("figure"); c.remove("builder"); });
    await c.release(0); await c.fade(0, 0.8); await c.bars(false);
  };
  // the stranger: a tall figure in a hooded cloak of dark kapa, a fishhook of bone at the throat, eyes of teal
  function drawStranger(ctx, x, y, t, a) {
    if (a.alpha <= 0) return;
    ctx.globalAlpha = a.alpha;
    const sw = Math.sin(t * 1.2) * 1.2;
    ctx.fillStyle = "#0c0a14"; ctx.beginPath(); ctx.moveTo(x - 9 + sw, y); ctx.lineTo(x - 7, y - 26); ctx.lineTo(x - 5, y - 36); ctx.quadraticCurveTo(x, y - 42, x + 5, y - 36); ctx.lineTo(x + 7, y - 26); ctx.lineTo(x + 10 + sw, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#1e1a2e"; ctx.fillRect(x - 6, y - 24, 2, 22); ctx.fillStyle = "#2a2440"; ctx.fillRect(x - 2, y - 20, 1, 18);
    ctx.fillStyle = Math.sin(t * 3) > -0.7 ? "#5ae8ff" : "#2a8aa0"; ctx.fillRect(x - 3, y - 33, 2, 1); ctx.fillRect(x + 1, y - 33, 2, 1);
    ctx.strokeStyle = "#e8e0c8"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y - 22, 2, 0, Math.PI * 1.4); ctx.stroke();
    ctx.globalAlpha = 1;
    if (window.Props) Props.drawShadow(ctx, x, y, 8, 2, 0.3 * a.alpha);
  }
  Story.drawStranger = drawStranger;
  Story.ON_CLEAR.crust = "builderPact";

  // ================================================================== Section 5: the summit
  // the fight at the crater waits for this: Kū at the fire with his shards, Māui, Kahu Lā bound
  Story.arenaCine = function (a, L) {
    if (F("seen_" + a.cine)) return false;
    if (!window.Cine || Cine.active) return true;
    Story.arena = a; Story.play(a.cine); return true;
  };
  const godActor = (id, x, y, draw, o) => Object.assign({ id, x, y, draw, h: 90 }, o || {});
  Story.SCENES.summit = async (c) => {
    const cx = (40 + ((Level.cur && Level.cur.def.shift) || 0)) * T, cy = 14 * T, P0 = G().player; await c.bars(true);
    const ku = c.actor("ku", godActor("ku", cx, cy + 10, (ctx, x, y, t, a) => Gods.drawKu(ctx, x, y, t, { form: a.form, alpha: a.alpha, spearA: -1.3 }), { form: 0.25, alpha: 1, h: 150 }));
    const maui = c.actor("maui", godActor("maui", cx + 60, cy + 70, (ctx, x, y, t, a) => Gods.drawMaui(ctx, x, y, t, { glow: a.glow, alpha: a.alpha, face: -1 }), { glow: 0, alpha: 1, h: 64 }));
    c.actor("keeper", { who: "keeper", x: cx + 92, y: cy + 76, dir: "left" });
    const binds = c.fx((ctx, ox, oy, t) => { const k = Cine.actors.get("keeper"); if (!k) return; ctx.strokeStyle = "#5ae8ff"; ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(Math.round(k.x - ox), Math.round(k.y - oy - 14 + i * 5), 8, 2, 0, 0, TAU); ctx.stroke(); } });
    await c.pan(cx, cy - 70, 2.4);
    await c.wait(1);
    await c.say("narrator", "At the crater's lip, over the lake of fire, a shape made of smoke and seams of burning stone, three times a man's height. Kū.");
    // the shards into the fire, one by one: each a flare of its colour out of the lava, and he grows
    const cols = ["242,180,94", "255,138,58", "122,216,96", "90,184,255", "168,196,255", "90,242,232", "255,90,106", "216,196,154"];
    for (let k = 0; k < 8; k++) {
      const col = cols[k], t0 = c.time();
      const stop = c.fx((ctx, ox, oy, t, gl, age) => { if (age > 1.2) return; const u = Math.min(1, age / 0.5), x = cx + 30 - u * 20 - ox, y = cy - 40 + Math.sin(u * Math.PI) * -40 + u * 40 - oy; ctx.fillStyle = `rgb(${col})`; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4); if (age > 0.5) { const v = (age - 0.5) / 0.7; for (let yy = 0; yy < 60 * (1 - v); yy++) { ctx.fillStyle = `rgba(${col},${0.8 * (1 - v)})`; ctx.fillRect(Math.round(cx - ox - 6 + Math.sin(yy * 0.4 + t * 12) * 2), Math.round(cy - oy + 10 - yy), 12, 1); } } });
      c.sfx("fire"); await c.wait(0.75); ku.form += 0.025; if (k === 3) await c.say("ku", "Fire. Stone. Water. Life. Every piece of it they broke from me."); stop();
    }
    c.shake(0.6); c.flash("255,200,120", 0.5);
    await c.say("ku", "Eight. The fire remembers itself.");
    c.shake(0.3);
    await c.say("ku", "...Eight. Only eight. The fire is not whole.", { shout: true });
    await c.say("ku", "Where is the ninth?!", { shout: true });
    await c.say("maui", "Perhaps the old ones lied to you, great one. Perhaps there were only ever eight.");
    await c.say("ku", "There were nine. I remember the shape of the hole it left in me.");
    c.do(() => { ku.spear = 1; });
    await c.pan(P0.x, P0.y - 30, 1.2);
    c.emote("hero", "!", 1.4);
    await c.say("ku", "The one who carries. You climbed my mountain. Brave. Or fated.");
    await c.pan(cx + 30, cy + 30, 1);
    await c.say("ku", "Hold them, trickster. The fire needs feeding, and I need time.");
    await c.say("maui", "As you say.");
    c.do(() => { maui.glow = 1; }); c.sfx("chant");
    await c.wait(0.6);
    await c.say("maui", "ʻAlae. Old mudhen. Remember me? I'm the one who wrung the fire's secret out of you.", { whisper: true });
    await c.say("maui", "Come up. Take it out on them.");
    c.shake(1); c.flash("255,180,80", 0.9); c.sfx("plasmaNova");
    const rise = c.fx((ctx, ox, oy, t, gl, age) => { for (let yy = 0; yy < 140 * Math.min(1, age); yy++) { const w = 20 * (1 - yy / 160); ctx.fillStyle = yy % 3 ? "#ffc84a" : "#fff4c8"; ctx.fillRect(Math.round(cx - ox - w / 2 + Math.sin(yy * 0.2 + t * 12) * 3), Math.round(cy - oy + 8 - yy), Math.ceil(w), 1); } });
    await c.wait(1.2);
    for (let k = 0; k < 20; k++) { ku.alpha = Math.max(0, 1 - k / 20); maui.alpha = ku.alpha; const kp = Cine.actors.get("keeper"); if (kp) kp.alpha = ku.alpha; await c.wait(0.05); }
    rise(); binds(); c.remove("ku"); c.remove("maui"); c.remove("keeper");
    await c.release(0.6); await c.bars(false);
  };
  // she falls; Kū returns for what the fire still lacks
  Story.ON_CLEAR.ascent = "phoenixFall";
  const cleared0 = Story.cleared;
  Story.cleared = function (name) { if (name === "ascent") return; cleared0(name); };
  // a boss down (every time, not only the first clear, so the test world sees it too): the scene that follows it,
  // once; it waits for whatever else is playing and for the dust to settle
  Story.BOSS_DOWN = { ascent: "phoenixFall" };
  Story.bossDown = function (name) {
    const id = Story.BOSS_DOWN[name]; if (!id || F("seen_" + id) || !Story.SCENES[id]) return;
    const go = (n) => { if (F("seen_" + id) || G().scene() !== "level") return; if ((window.Cine && Cine.active) || G().fadeBusy()) { if (n < 40) setTimeout(() => go(n + 1), 500); return; } Story.play(id); };
    setTimeout(() => go(0), 3000);
  };
  Story.SCENES.phoenixFall = async (c) => {
    const cx = (40 + ((Level.cur && Level.cur.def.shift) || 0)) * T, cy = 14 * T, P0 = G().player; await c.bars(true);
    const ku = c.actor("ku", godActor("ku", cx, cy + 10, (ctx, x, y, t, a) => Gods.drawKu(ctx, x, y, t, { form: a.form, alpha: a.alpha, scale: a.sc }), { form: 0.45, alpha: 0, sc: 1, h: 150 }));
    const maui = c.actor("maui", godActor("maui", cx + 60, cy + 70, (ctx, x, y, t, a) => Gods.drawMaui(ctx, x, y, t, { glow: a.glow, alpha: a.alpha, face: -1 }), { glow: 0, alpha: 0, h: 64 }));
    const kp = c.actor("keeper", { who: "keeper", x: cx + 80, y: cy + 74, dir: "left", alpha: 0 });
    await c.wait(1.2);
    await c.pan(cx, cy - 60, 2.2);
    for (let k = 0; k <= 30; k++) { ku.alpha = maui.alpha = kp.alpha = k / 30; await c.wait(0.06); }
    await c.wait(0.8);
    await c.say("ku", "She bought me the time I needed. The fire is lit. But it is not whole.");
    await c.say("ku", "So it will take something else instead. Something with the old ward in its blood.");
    c.emote("keeper", "...", 2);
    await c.pan(cx + 50, cy + 60, 1);
    await c.say("keeper", "Kuleana. Look at me, not at him.");
    await c.say("keeper", "I told you something would come for the keeper of the gate. I didn't tell you I'd made my peace with it.");
    await c.say("keeper", "The ward was mine to hold. It ends with me. But the people... they're yours to carry now. Not because you're strong. Because you came back.");
    await c.say("keeper", "Don't let them teach you to hate. That's how he wins, every time.");
    await c.say("maui", "Touching. Come on, old man. The fire's waiting.");
    c.do(() => { maui.glow = 1; });
    await c.walk("keeper", cx + 10, cy + 20, 40);
    c.sfx("fire"); c.flash("255,236,180", 1); c.shake(1); kp.alpha = 0;
    await c.wait(0.8);
    // the ward breaks: far off over Kuleana, a dome of gold cracks and falls away
    const ward = c.fx((ctx, ox, oy, t, gl, age) => { const R = age * 400; ctx.strokeStyle = `rgba(255,220,120,${Math.max(0, 0.8 - age * 0.3)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(Math.round(cx - ox), Math.round(cy - oy), R, R * 0.55, 0, 0, TAU); ctx.stroke(); });
    c.sfx("thunder"); c.shake(0.8);
    await c.say("narrator", "Far to the south-west, over Kuleana, something like a dome of gold cracks across the sky and falls away in pieces.");
    ward();
    for (let k = 0; k < 12; k++) { ku.form = Math.min(0.75, ku.form + 0.025); ku.sc = 1 + k * 0.02; c.shake(0.1); await c.wait(0.08); }
    await c.say("ku", "Ahh. There. The ward is gone. Every island is open to me now.");
    await c.pan(P0.x, P0.y - 40, 1.2);
    await c.say("ku", "And you. The one who carries.");
    c.emote("hero", "!", 1.4); await c.wait(1);
    await c.say("ku", "Not yet.");
    await c.say("maui", "Run home, little one. See what's left of it.");
    for (let k = 0; k <= 20; k++) { ku.alpha = maui.alpha = 1 - k / 20; await c.wait(0.04); }
    c.remove("ku"); c.remove("maui"); c.remove("keeper");
    await c.say("narrator", "He could have ended you with a breath. Why didn't he?");
    await c.pan((70 + ((Level.cur && Level.cur.def.shift) || 0)) * T, 31 * T, 1.4);
    await c.say("narrator", "Behind the cooling lava fall, in a hollow of the rock, someone is moving.");
    c.do(() => { set("summitDone"); set("fallen"); Story.queue("homeFallen"); });
    await c.release(0.8); await c.bars(false);
  };
  // ---- the test world (only): the keeper can turn the story to the fall of Kuleana (Section 6 opens: the village
  // burnt, the gorge and its steps down) and back again; with its scenes (the summit, the keeper taken and the ward
  // broken, the homecoming), or at once
  const FALL = ["fallen", "summitDone", "seen_summit", "seen_phoenixFall", "seen_homeFallen"];
  Story.testFall = function (instant) {
    if (!G().test()) return;
    for (const k of FALL.slice(2)) set(k, 0);
    if (instant) { set("summitDone"); set("fallen"); if (window.Village) Village.reset(); G().banner("THE GORGE", "Kuleana has fallen: the steps go down"); return; }
    Story._tf = 1; G().goTo("ascent");
  };
  Story.testUnfall = function () {
    if (!G().test()) return;
    for (const k of FALL) set(k, 0); const q = queue(), i = q.indexOf("homeFallen"); if (i >= 0) q.splice(i, 1);
    Story._tf = 0; if (window.Village) Village.reset(); G().banner("KULEANA STANDS", "The fall is undone");
  };
  // ---- Kekoa, behind the cooled lava fall: the glass ropes struck through, one by one; he comes down out of them
  Story.SCENES.freeWarrior = async (c) => {
    const p = Story.pos; c.hero(p.x - 46, p.y + 12, "side"); await c.bars(true); await c.pan(p.x - 10, p.y - 18, 1.4);
    const bound = c.actor("bound", { x: p.x, y: p.y, draw: (ctx, x, y, t, a) => drawBound(ctx, x, y, t, a.crack || 0, a.gone) });
    await c.wait(0.6);
    await c.say("narrator", "Behind the fall, where the lava has cooled into a curtain of black glass, a man hangs against the rock in ropes of the same glass. His head is down. His chest still moves.");
    c.emote("hero", "!", 1.2); await c.wait(0.6);
    await c.heroWalk(p.x - 20, p.y + 8, 46);
    await c.say("warrior", "...don't. Leave it. The trickster said the glass would hold till the god was hungry.", { whisper: true });
    c.emote("hero", "anger", 1.2); await c.wait(0.5);
    // three blows, the ropes cracking and glowing, then shattering
    for (let k = 0; k < 3; k++) {
      c.sfx("stone"); c.shake(0.2 + k * 0.12); c.do(() => { bound.crack = (k + 1) / 3; });
      for (let j = 0; j < 10 + k * 6; j++) Combat.addPart({ x: p.x + (Math.random() - 0.5) * 24, y: p.y - 6 - Math.random() * 18, vx: (Math.random() - 0.5) * 140, vy: -40 - Math.random() * 110, g: 320, life: 0.8, col: Math.random() < 0.6 ? "#1a1620" : j % 2 ? "#6a6a84" : "#ff8a3a", size: Math.random() < 0.4 ? 2 : 1, kind: "debris" });
      await c.wait(0.55);
    }
    c.flash("255,200,140", 0.6); c.sfx("boom"); c.do(() => { bound.gone = 1; });
    c.actor("warrior", { who: "warrior", x: p.x, y: p.y + 2, dir: "down" });
    await c.wait(0.4); c.emote("warrior", "sweat", 1.4); await c.wait(1);
    await c.say("warrior", "...you. From Kuleana. I know the tattoo.");
    await c.say("warrior", "Kekoa. I went after the raiders the night they burned the hall. Followed them up the mountain alone, like a fool.");
    await c.say("warrior", "They hung me in here behind the fire to watch. The trickster said I'd make a fine meal for the god, once the god was strong enough to want one.");
    c.shake(0.2); c.sfx("rumble");
    await c.say("warrior", "I watched them throw the keeper in. I couldn't move. I'll remember that for the rest of my life.");
    c.emote("warrior", "anger", 1.2); await c.wait(0.8);
    await c.say("warrior", "I'm done hiding. Take me home. Then take me with you, wherever this goes.");
    c.emote("hero", "heart", 1.2); await c.wait(0.8);
    await c.release(0.6); await c.bars(false);
  };
  // home, after the summit: the village burned, a gorge where it stood
  Story.SCENES.homeFallen = async (c) => {
    const gx = Village.GORGE.x, gy = Village.GORGE.y; await c.bars(true);
    await c.pan(gx, gy - 140, 0); await c.fade(0, 1.6);
    await c.say("narrator", "You come home through the smoke.");
    await c.pan(gx, gy, 3);
    await c.say("narrator", "There is no village. The houses Pono raised are ash. Where the fire burned, where the hall stood, where everyone gathered, the ground has opened into a gorge with no bottom.");
    await c.say("narrator", "No voices. No one by the fire. Only, from far down in the dark, a sound like a great breath being drawn.");
    c.emote("hero", "tear", 2); await c.wait(1.6);
    await c.say("narrator", "Whatever is down there, they are down there too. Steps have been cut into the gorge's lip, going down.");
    await c.release(1); await c.bars(false);
    c.do(() => G().banner("THE GORGE", "Go down, when you are ready"));
  };
  // ---- the carving in the sea cave: the chiefess tells it all, and sings the star-calling chant
  Story.caveTick = function (P) {
    if (!window.Cine || Cine.active || G().fadeBusy() || G().test()) return false;
    if (F("muralDue") && !F("seen_mural") && window.Mural && Math.hypot(P.x - Mural.X, P.y - Mural.Y) < 200) { Story.play("mural"); return true; }
    return false;
  };
  Story.SCENES.mural = async (c) => {
    const mx = Mural.X, my = Mural.Y; await c.bars(true);
    c.actor("chief", { who: "chief", x: mx - 26, y: my + 22, dir: "up", scene: "cave" });
    c.actor("explorer", { who: "explorer", x: mx + 30, y: my + 30, dir: "left", scene: "cave" });
    await c.heroWalk(mx, my + 34, 50);
    await c.pan(mx, my - 4, 1.2);
    await c.say("chief", "My grandmother brought me here when I was seven years old. She made me swear never to bring anyone. Tonight I'm breaking that oath.");
    await c.pan(mx, my - 30, 1.2);
    await c.say("chief", "The old fire. The Plasma, white as noon. And around it the shards it was broken into, one for every element.");
    await c.say("chief", "Tribal. Fire. Life. Water. Storm. The glowing water. Blood. Stone. Count them.");
    c.emote("hero", "...", 1.6); await c.wait(1);
    await c.say("chief", "Eight. And a ninth place, chiselled out. She put the chisel in my hand and made me do it myself.");
    await c.say("chief", "The ninth shard was thrown up among the stars. The celestial shard. No one was ever to know it existed, so no one would ever go looking for it.");
    await c.say("chief", "Because of what's carved beneath it.");
    await c.pan(mx, my - 8, 0.8);
    await c.say("narrator", "When the shards are thrown together into the fire of the mountain, the white fire burns again; and whoever holds it holds the war.");
    await c.pan(mx, my - 4, 0.8);
    await c.say("chief", "ʻAnāʻanā was gathering the shards for Kū. Now Kū is awake to gather them himself.");
    await c.say("explorer", "He was weak. I saw him. Like smoke that hadn't decided what shape to be.");
    await c.say("chief", "He wakes hungry. Every death in the world is food to him: every warrior who falls, every creature killed. The longer we wait, the stronger he grows.");
    await c.say("chief", "The shards he still lacks lie in the deep places under the mountains: the blood shards of the old dead, the glowing water of the caves. If his servants find them first...");
    await c.say("chief", "And our own people are down there. Lehua was carried toward the deep caves. We have to go.");
    await c.say("chief", "There is one more thing. Last night, under the stars, I sang the star-calling chant. The one my grandmother forbade me ever to sing.");
    await c.say("chief", "If the celestial shard is up there, perhaps it can be called down. With it, Kamaka could forge a weapon that can stand against a god.");
    c.sfx("thunder"); c.shake(0.4); c.flash("200,180,255", 0.5);
    c.emote("explorer", "!", 1.4);
    await c.say("explorer", "Did you feel that? That came from above. From the sky.", { shout: true });
    await c.say("chief", "Then it answered.");
    c.do(() => { set("starChant"); set("muralDue", 0); });
    await c.release(1); await c.bars(false);
    c.do(() => G().banner("THE SKY HAS ANSWERED", "Makani will hear where the stars came down"));
  };
})();
