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
  Story.away = (who) => (who === "keeper" && F("keeperTaken") && !F("ending"));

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
  Story.islandTick = function (P) {
    if (!window.Cine || Cine.active || (G() && G().fadeBusy())) return false;
    if (G().test()) return false;
    const now = G().time(); if (now - lastTry < 0.5) return false; lastTry = now;
    if (!F("introDone")) { Story.play("intro"); return true; }
    const q = queue(); if (q.length) { const id = q.shift(); Gear.changed(); if (Story.SCENES[id]) { Story.play(id); return true; } }
    return false;
  };
  Story.play = function (id, opts) { set("seen_" + id); return Cine.play(Story.SCENES[id], Object.assign({ id }, opts || {})); };
  // places on the island you can use (a statue, a carving): { x, y, use() }
  Story.spots = [];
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
    const end = () => { if (p) Village.release(p); if (window.Trades && Trades.open) Trades.open(who); };
    G().say((Cine.CAST[who] || {}).name || who, Story.lines(who), end);
  };
  // ---------------------------------------------------------------- progress hooks
  // a land cleared: what it starts (called by main.js when the reward is given and the hero comes home)
  Story.cleared = function (name) {
    const Q = Story.ON_CLEAR[name]; if (Q) for (const id of [].concat(Q)) Story.queue(id);
  };
  Story.ON_CLEAR = {};
})();
