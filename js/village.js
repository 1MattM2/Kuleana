// The village of Kuleana: its people walking the island, its buildings (from the ruins the raid left to what
// Pono raises again), the builder's projects and the materials they take.
//
// Who is here: the chiefess (Aliʻi Nohea) and Pono the builder from the start; Kahu Lā keeps the Sun Gate (in
// the sanctum, not on the shore); Makani, Kamaka, Kawika, Lehua and Kekoa as they are freed. Nobody has a
// home until Pono builds it: until then they camp by the fire and keep their trade where they can (Makani
// on a mat of goods, Kamaka at a field anvil).
// They live: each keeps a routine (work at their place, warm themselves at the fire, stand and talk with one
// another, go and look at the sea, wander), walking the island by paths found on a grid of where feet can go.
(function () {
  const T = 32, TAU = Math.PI * 2, H2 = K.hash2;
  const V = (window.Village = {});
  const G = () => window.__G;

  // ---------------------------------------------------------------- plots and projects
  // The plots (tile coordinates are the middle of each building's front): Gear.PLOTS is what props.js keeps
  // clear of palms and bushes.
  Gear.PLOTS = [
    { id: "hq", name: "Hale Aliʻi", x: 18 * T, y: 14.6 * T, who: "chief", w: 150, h: 120 },
    { id: "yard", name: "Pono's yard", x: 13.6 * T, y: 29.6 * T, who: "builder", w: 112, h: 100 },
    { id: "forge", name: "The Forge", x: 44.5 * T, y: 23.2 * T, who: "smith" },
    { id: "stall", name: "Makani's stall", x: 0, y: 0, who: "vendor", hidden: true },
    { id: "clinic", name: "Hale Lapaʻau", x: 21.6 * T, y: 31.2 * T, who: "medic", w: 112, h: 100 },
    { id: "warrior", name: "Kekoa's hale", x: 36 * T, y: 30.2 * T, who: "warrior", w: 112, h: 100 },
    { id: "camp", name: "The fire", x: 17.4 * T, y: 24.6 * T, who: null, w: 70, h: 60, hidden: true },
  ];
  V.CAMP = { x: 17.4 * T, y: 24.6 * T };
  // after the summit: the gorge where the village stood (js/story.js "fallen")
  V.GORGE = { x: 18 * T, y: 21 * T, rx: 6.2 * T, ry: 4 * T, steps: { x: 23.6 * T, y: 23.6 * T } };
  const fallen = () => Gear.flag("fallen") && !Gear.flag("ending");
  V.fallen = fallen;
  V.burnt = (x, y) => fallen() && Math.hypot((x - V.GORGE.x) / V.GORGE.rx, (y - V.GORGE.y) / V.GORGE.ry) < 1.25;
  V.inGorge = (x, y) => fallen() && Math.hypot((x - V.GORGE.x) / V.GORGE.rx, (y - V.GORGE.y) / V.GORGE.ry) + (K.noise(x / 40, y / 40) - 0.5) * 0.18 < 1;
  // (after the user's note that the fall left too much standing) the fire took the whole village: a wide scorch round
  // the gorge and round every building, ragged at its edges; everything that grew in it burnt to snags, every
  // building in it a collapsed, charred shell, smoking
  const scorchCentres = () => { const out = [[V.GORGE.x, V.GORGE.y, 3.3, 1]]; for (const p of Gear.PLOTS) if (p.x && p.id !== "camp") out.push([p.x, p.y - 30, 1.15, 0]); if (window.World) { if (World.stall) out.push([World.stall.x, World.stall.y - 20, 1.1, 0]); if (World.hutDoor) out.push([World.hutDoor.x, World.hutDoor.y - 30, 1.2, 0]); } return out; };
  let SC = null;
  function scorchD(x, y) {
    const C = SC ? SC.c : scorchCentres(); let d = 1e9;
    for (const [cx, cy, r, g] of C) { const v = g ? Math.hypot((x - cx) / V.GORGE.rx, (y - cy) / V.GORGE.ry) / r : Math.hypot((x - cx) / 150, (y - cy) / 110) / r; if (v < d) d = v; }
    return d + (K.fbm(x / 110 + 7, y / 110, 2) - 0.5) * 0.7 + (K.noise(x / 26, y / 26) - 0.5) * 0.16;
  }
  V.scorched = (x, y) => fallen() && scorchD(x, y) < 1;
  // the scorch painted once (2px at a time) into a canvas over its bounds; the gorge itself stays live
  function scorchCanvas() {
    if (SC) return SC;
    const c = scorchCentres(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [cx, cy, r, g] of c) { const rx = (g ? V.GORGE.rx : 150) * r * 1.5, ry = (g ? V.GORGE.ry : 110) * r * 1.5; x0 = Math.min(x0, cx - rx); y0 = Math.min(y0, cy - ry); x1 = Math.max(x1, cx + rx); y1 = Math.max(y1, cy + ry); }
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(window.World ? World.W : x1, Math.ceil(x1)); y1 = Math.min(window.World ? World.H : y1, Math.ceil(y1));
    SC = { c, x0, y0 }; const [cv, cx2] = K.canvas(x1 - x0, y1 - y0); SC.cv = cv;
    const P2 = [[12, 9, 10], [24, 18, 17], [34, 26, 23], [48, 40, 36], [72, 66, 63], [94, 88, 84]];
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
      const d = scorchD(x, y); if (d >= 1.12) continue;
      if (window.World && World.terrAt && World.terrAt(x, y) === World.WATER) continue;
      if (d < 1.0 && Math.hypot((x - V.GORGE.x) / V.GORGE.rx, (y - V.GORGE.y) / V.GORGE.ry) + (K.noise(x / 40, y / 40) - 0.5) * 0.18 < 1) continue;   // (the gorge is drawn live)
      if (d > 0.84 && K.noise(x / 7 + 5, y / 7) < (d - 0.84) / 0.28) continue;   // the ragged edge, burnt into the grass
      // burnt earth with a fine grain; drifts of pale ash (soft-edged, blown with the wind); streaks of charcoal
      const g2 = K.noise(x / 3, y / 3), ash = K.fbm(x / 52 + 20, y / 40, 3), ch = K.noise(x / 11 + 9, y / 11);
      let col;
      if (ch < 0.2) col = P2[g2 > 0.6 ? 1 : 0];
      else if (ash > 0.58) col = P2[ash > 0.63 ? (g2 > 0.5 ? 5 : 4) : (g2 > 0.55 ? 4 : 3)];
      else col = P2[g2 < 0.35 ? 1 : g2 < 0.7 ? 2 : 3];
      if (K.hash2(x >> 1, y >> 1, 61) > 0.996) col = [180, 70, 26];          // an ember in the ash
      cx2.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`; cx2.fillRect(x - x0, y - y0, 2, 2);
    }
    return SC;
  }
  V.resetScorch = () => { SC = null; };
  // a building the fire took: only the stumps of its walls standing (a ragged break across it), charred, its fallen
  // beams across the ash, embers in them, smoke still rising
  V.ruin = function (ctx, x, y, w, h, ox, oy, t, draw, seed) {
    const X = Math.round(x - ox), Y = Math.round(y - oy), keep = 0.4;
    ctx.save(); ctx.beginPath(); ctx.moveTo(X - w - 4, Y + 30);
    for (let k = 0; k <= 18; k++) ctx.lineTo(X - w - 4 + k * (2 * w + 8) / 18, Y - h * keep + H2(k, seed, 7) * h * 0.24 - (k % 4 === 1 ? h * 0.14 : 0));
    ctx.lineTo(X + w + 4, Y + 30); ctx.closePath(); ctx.clip();
    ctx.filter = "brightness(0.32) sepia(0.4) saturate(0.6)"; draw(ctx); ctx.restore();
    ctx.fillStyle = "rgba(44,40,42,0.85)"; ctx.beginPath(); ctx.ellipse(X, Y - 2, w * 0.9, 7, 0, 0, TAU); ctx.fill();
    for (let k = 0; k < 5; k++) { ctx.save(); ctx.translate(X - w * 0.7 + H2(k, seed, 3) * w * 1.4, Y - 3 - H2(k, seed, 4) * 12); ctx.rotate((H2(k, seed, 5) - 0.5) * 1.4); const L2 = 16 + H2(k, seed, 8) * 22; ctx.fillStyle = "#120c0a"; ctx.fillRect(-L2 / 2, -2, L2, 4); ctx.fillStyle = "#3a2a22"; ctx.fillRect(-L2 / 2, -2, L2, 1); if (Math.sin(t * 3 + k * 2 + seed) > 0.2) { ctx.fillStyle = k % 2 ? "#ff7a2a" : "#ffb04a"; ctx.fillRect(Math.round(L2 * 0.2), 0, 2, 1); } ctx.restore(); }
    for (let k = 0; k < 7; k++) { const u = (t * 0.14 + k / 7 + H2(seed, k, 1)) % 1, r = 3 + u * 13, sx = X - w * 0.5 + H2(seed, k, 2) * w + Math.sin(u * 5 + k) * 6 + u * 24 * (K.W ? K.W.x : 0.4), sy = Y - h * 0.3 - u * 80; ctx.fillStyle = `rgba(58,54,60,${0.45 * (1 - u) * Math.min(1, u * 5)})`; ctx.beginPath(); ctx.arc(Math.round(sx), Math.round(sy), r, 0, TAU); ctx.fill(); }
  };
  // what grew in it: palms burnt to bare black trunks (their fronds snapped off, a stub or two hanging), bushes and
  // ferns to a few charred twigs over a mound of ash
  V.burntPlant = function (ctx, o, ox, oy, t) {
    const X = Math.round(o.x - ox), Y = Math.round(o.y - oy), s = H2(o.x | 0, o.y | 0, 9);
    if (o.palm) {
      const h = Math.round(Math.min(64, (o.th || 44) * (0.6 + s * 0.3))), L2 = o.lean || 0;
      ctx.fillStyle = "rgba(10,8,8,0.35)"; ctx.fillRect(X - 3, Y, 9, 2);
      for (let k = 0; k < h; k++) { const u = k / h, px = X + Math.round(L2 * Math.pow(u, 1.8)); ctx.fillStyle = k % 5 === 0 ? "#241816" : "#100a0a"; ctx.fillRect(px - 1, Y - k, 3, 1); if (k % 3 === 0) { ctx.fillStyle = "#3e2a22"; ctx.fillRect(px - 1, Y - k, 1, 1); } }
      const tx = X + L2, ty = Y - h; ctx.fillStyle = "#100a0a";
      for (let k = 0; k < 3; k++) { const dir = k - 1; for (let j = 0; j < 6 + k * 2; j++) ctx.fillRect(tx + dir * j, ty + Math.round(j * j * 0.12) + 1, 1, 1); }
      if (s > 0.6 && Math.sin(t * 2.4 + s * 20) > 0) { ctx.fillStyle = "#ff7a2a"; ctx.fillRect(tx, ty + 2, 1, 1); }
      return;
    }
    const h = 5 + Math.round(s * 7); ctx.fillStyle = "rgba(64,58,58,0.8)"; ctx.beginPath(); ctx.ellipse(X, Y - 1, 9, 3, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#120c0c"; for (let k = 0; k < 5; k++) { const bx = X + (k - 2) * 3, tx = X + (k - 2) * 5 + Math.round((H2(k, s * 99, 3) - 0.5) * 4), hh = Math.round(h * (0.6 + H2(k, s * 99, 4) * 0.4)); for (let j = 0; j < hh; j++) ctx.fillRect(Math.round(bx + (tx - bx) * j / hh), Y - 2 - j, 1, 1); }
  };
  // the island's objects in the scorch drawn as the fire left them (returns false for things it didn't change)
  V.drawFallen = function (ctx, o, ox, oy, t) {
    if (o.kind === "temple") return false;
    if (o.kind === "stall") { V.ruin(ctx, o.x, o.y, (o.w || 80) / 2, o.h || 70, ox, oy, t, (c) => o.draw(c, ox, oy, t), 3); return true; }
    if (o.kind === "hut") { V.ruin(ctx, o.x, o.y, 58, 110, ox, oy, t, (c) => o.draw(c, ox, oy, t), 5); return true; }
    if (o.kind === "forge") { V.ruin(ctx, o.x, o.y, 62, 110, ox, oy, t, (c) => o.draw(c, ox, oy, t), 7); return true; }
    if (o.kind === "workshop") { V.ruin(ctx, o.x, o.y, 70, 120, ox, oy, t, (c) => o.draw(c, ox, oy, t), 9); return true; }
    if (o.plant) { V.burntPlant(ctx, o, ox, oy, t); return true; }
    return false;
  };
  // the gorge, and the scorched ground round it: drawn over the island's ground before anything stands on it
  V.drawGround = function (ctx, ox, oy, LW, LH, t) {
    if (!fallen()) return;
    { const S2 = scorchCanvas(); ctx.drawImage(S2.cv, Math.round(S2.x0 - ox), Math.round(S2.y0 - oy)); }
    // embers glowing on and off in the ash
    for (let k = 0; k < 80; k++) { const ex = Math.floor(ox / 40) * 40 + (k % 14) * 40 + H2(k, Math.floor(ox / 40), 3) * 40, ey = Math.floor(oy / 40) * 40 + Math.floor(k / 14) * 50 + H2(k, Math.floor(oy / 40), 4) * 40; if (Math.sin(t * 2 + k * 1.7) < 0.5 || !V.scorched(ex, ey)) continue; ctx.fillStyle = k % 3 ? "#ff6a1a" : "#ffb04a"; ctx.fillRect(Math.round(ex - ox), Math.round(ey - oy), 1, 1); }
    const G2 = V.GORGE, x0 = Math.max(0, Math.floor(ox)), y0 = Math.max(0, Math.floor(oy));
    if (G2.x + G2.rx * 1.8 < ox || G2.x - G2.rx * 1.8 > ox + LW || G2.y + G2.ry * 2.2 < oy || G2.y - G2.ry * 2.2 > oy + LH) return;
    for (let y = Math.max(y0, G2.y - G2.ry * 1.2); y < Math.min(oy + LH, G2.y + G2.ry * 1.2); y += 2) for (let x = Math.max(x0, G2.x - G2.rx * 1.2); x < Math.min(ox + LW, G2.x + G2.rx * 1.2); x += 2) {
      const d = Math.hypot((x - G2.x) / G2.rx, (y - G2.y) / G2.ry) + (K.noise(x / 40, y / 40) - 0.5) * 0.18;
      if (d < 1) {
        // the gorge: the lip lit, the walls falling away into dark, far down a breathing violet glow and motes
        const depth = 1 - d, n = K.noise(x / 9, y / 9 + t * 0.05);
        let c = depth < 0.06 ? "#5a4a40" : depth < 0.14 ? "#2a2028" : depth < 0.3 ? "#120c16" : "#06040a";
        if (depth > 0.45 && n > 0.62 + 0.08 * Math.sin(t * 0.8)) c = "#2a1a44";
        if (depth > 0.6 && n > 0.74) c = "#4a2a70";
        ctx.fillStyle = c; ctx.fillRect(Math.round(x - ox), Math.round(y - oy), 2, 2);
      } else if (false) {
        // scorched earth: ash and charcoal fading out from the lip, embers still in it
        const k = (d - 1) / 1.2, n = K.noise(x / 16 + 3, y / 16); if (n * 0.5 + (1 - k) * 0.9 > 0.45) { ctx.fillStyle = k < 0.4 ? (K.noise(x / 5, y / 5) > 0.7 ? "#3a3030" : "#1e1818") : `rgba(34,28,26,${0.75 * (1 - k)})`; ctx.fillRect(Math.round(x - ox), Math.round(y - oy), 2, 2); if (k < 0.5 && H2(x >> 1, y >> 1, 9) > 0.995 && Math.sin(t * 3 + x) > 0) { ctx.fillStyle = "#ff7a3a"; ctx.fillRect(Math.round(x - ox), Math.round(y - oy), 1, 1); } }
      }
    }
    // the steps cut down into it
    const sx = G2.steps.x - ox, sy = G2.steps.y - oy; for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? "#4a3a34" : "#6a564c"; ctx.fillRect(Math.round(sx - 10 - k * 3), Math.round(sy - 4 - k * 4), 14, 3); }
    // motes rising out of the dark
    for (let k = 0; k < 14; k++) { const u = (t * 0.07 + k / 14) % 1, x = G2.x + (H2(k, 1, 3) - 0.5) * G2.rx * 1.4, y = G2.y + (H2(k, 2, 3) - 0.5) * G2.ry - u * 50; ctx.fillStyle = `rgba(170,130,255,${0.7 * (1 - u)})`; ctx.fillRect(Math.round(x - ox), Math.round(y - oy), 1, 1); }
  };
  // what Pono can build: the materials (and shells) each takes; `need` = a flag or rescue that must come first
  V.MATS = {
    wood: { name: "Wood", desc: "Driftwood and fallen ʻōhiʻa, cut and dried." },
    stone: { name: "Stone", desc: "Dressed basalt, for footings and walls." },
    rope: { name: "Olonā rope", desc: "Cord twisted from olonā bark: the strongest there is." },
    thatch: { name: "Pili thatch", desc: "Bundles of pili grass, for roofs." },
    koa: { name: "Koa heartwood", desc: "Rare: the red heart of an old koa." },
    obsidian: { name: "Obsidian", desc: "Rare: volcanic glass from the deep places." },
  };
  V.MAT_ORDER = ["wood", "stone", "rope", "thatch", "koa", "obsidian"];
  V.PROJECTS = [
    { id: "yard", name: "Pono's workshop", who: "builder", desc: "A real roof over Pono's yard: he works faster, and the next projects cost less wood.", mats: { wood: 6, rope: 3, thatch: 4 }, shells: { clam: 2 } },
    { id: "stall", name: "Makani's stall", who: "vendor", need: "rescue:vendor", desc: "A stall with an awning: Makani keeps one more trade on the counter.", mats: { wood: 4, rope: 2, thatch: 3 }, shells: { clam: 2, auger: 1 } },
    { id: "forge", name: "The forge", who: "smith", need: "rescue:smith", desc: "Kamaka's forge, stone and fire: he can temper weapons and suits here.", mats: { stone: 8, wood: 4, rope: 2 }, shells: { limpet: 2, cone: 1 } },
    { id: "hq", name: "Hale Aliʻi", who: "chief", desc: "The chiefess's great hall, raised from its ashes: the heart of the village. Her blessing, the story kept on its walls, and a council where every voice is heard.", mats: { wood: 12, stone: 8, rope: 6, thatch: 10, koa: 2 }, shells: { cone: 2, triton: 1 } },
    { id: "darkroom", name: "Kawika's darkroom", who: "explorer", need: "flag:explorerFree", desc: "Red cloth and a drying line in the sea cave: Kawika can go out on expeditions.", mats: { wood: 3, rope: 4 }, shells: { clam: 3 } },
    { id: "clinic", name: "Hale Lapaʻau", who: "medic", need: "rescue:medic", desc: "Lehua's house of healing: the hurt mend a level sooner, and she brews tonics for Makani's counter.", mats: { wood: 6, thatch: 5, rope: 3, stone: 2 }, shells: { limpet: 3, miter: 1 } },
    { id: "warrior", name: "Kekoa's hale", who: "warrior", need: "rescue:warrior", desc: "A hale for Kekoa, with a rack for his weapons: he sells the talismans of the old war-chants.", mats: { wood: 8, stone: 4, koa: 2, thatch: 4 }, shells: { cone: 1, helmet: 1 } },
    { id: "dojo2", name: "Hale Koa: the training yard", who: null, need: "rescue:smith", desc: "The left wing of Hale Koa: a yard to train the villagers who will fight beside you.", mats: { wood: 8, rope: 4, stone: 4 }, shells: { auger: 2, cone: 1 } },
    { id: "dojo3", name: "Hale Koa: the creature hall", who: null, need: "flag:dojo2", desc: "The right wing's first hall: call up any creature you have met.", mats: { stone: 10, wood: 6, obsidian: 2 }, shells: { miter: 1, triton: 1 } },
    { id: "dojo4", name: "Hale Koa: the boss hall", who: null, need: "flag:dojo3", desc: "The right wing's great hall: call up any great beast you have beaten.", mats: { stone: 12, koa: 4, obsidian: 4 }, shells: { helmet: 1, trumpet: 1 } },
    { id: "portal", name: "Mend the Sun Gate", who: null, need: "flag:portalBroken", desc: "The Sun Gate lies shattered. Pono can set it again, but the disc needs one shard of every land to wake: tribal, fire, life, water, storm, glowing water, blood and stone.", mats: { stone: 6, obsidian: 3, rope: 2 }, shards: ["tribal", "fire", "life", "water", "storm", "glow", "blood", "earth"] },
  ];
  V.built = (id) => Gear.ext().built.includes(id) || !!(Gear.coopWorld && window.Net && Net.isGuest() && Gear.coopWorld.built.includes(id)) || (id === "forge" || id === "stall" ? Gear.built(id) : false);
  V.projectOpen = (p) => {
    if (V.built(p.id)) return false;
    if (p.need) { const [k, v] = p.need.split(":"); if (k === "rescue" && !Gear.rescued(v)) return false; if (k === "flag" && !Gear.flag(v)) return false; }
    if (p.id === "portal" && Gear.flag("portalFixed")) return false;
    return true;
  };
  const discount = (k, n) => (V.built("yard") && k === "wood" ? Math.max(1, Math.round(n * 0.75)) : n);
  V.cost = (p) => { const m = {}; for (const [k, n] of Object.entries(p.mats || {})) m[k] = discount(k, n); return m; };
  V.canBuild = (p) => {
    if (Gear.infinite) return true;
    const M = Gear.mats(), S = Gear.state();
    for (const [k, n] of Object.entries(V.cost(p))) if ((M[k] || 0) < n) return false;
    for (const [k, n] of Object.entries(p.shells || {})) if ((S.shells[k] || 0) < n) return false;
    for (const el of p.shards || []) if ((S.shards[el] || 0) < 1) return false;
    return true;
  };
  V.build = function (p) {
    if (!V.canBuild(p)) return false;
    const M = Gear.mats(), S = Gear.state();
    if (!Gear.infinite) { for (const [k, n] of Object.entries(V.cost(p))) M[k] -= n; for (const [k, n] of Object.entries(p.shells || {})) S.shells[k] -= n; for (const el of p.shards || []) S.shards[el] -= 1; }
    if (p.id === "portal") { Gear.setFlag("portalFixed"); }
    else if (p.id === "dojo2" || p.id === "dojo3" || p.id === "dojo4") { Gear.ext().built.push(p.id); Gear.setFlag(p.id); S.dojo = Math.max(S.dojo || 1, +p.id.slice(4)); }
    else { Gear.ext().built.push(p.id); if (p.id === "forge" || p.id === "stall") Gear.build(p.id); }
    // the building goes up over the next little while (scaffolding, then the finished hale)
    V.raising[p.id] = 0;
    Gear.changed(); if (G()) G().save();
    return true;
  };
  V.raising = {};          // id -> 0..1, a building going up

  // ---------------------------------------------------------------- building art
  // A hale in the island's way: a paepae (a stone platform) under it, walls of woven lauhala or of planks
  // between koa posts, a steep A-frame of pili thatch laid in rows, a door with a kapa curtain. Painted once
  // per look into a canvas; ruin (0..1) chars it, breaks the roof down to its rafters and the walls to stumps.
  const css = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  const STRAW = [[90, 60, 20], [162, 116, 46], [200, 154, 70], [226, 188, 102], [244, 216, 136]];
  const KOA = [[46, 26, 16], [100, 58, 32], [150, 92, 52], [184, 124, 74]];
  const BASALT = [[30, 28, 34], [58, 54, 62], [86, 80, 90], [118, 110, 120]];
  function bakeHale(o) {
    const w = o.w, h = o.h, wallTop = o.wallTop, ruin = o.ruin || 0, seed = o.seed || 1;
    const [cv, c] = K.canvas(w, h);
    const px = (x, y, col) => { c.fillStyle = css(col); c.fillRect(x, y, 1, 1); };
    const charred = (col, x, y, k) => { const n = H2(x >> 2, y >> 2, seed) * 0.5 + H2(x, y, seed + 1) * 0.5, f = Math.min(1, k * (0.6 + n * 0.8)); return [col[0] * (1 - f) + 18 * f, col[1] * (1 - f) + 14 * f, col[2] * (1 - f) + 14 * f]; };
    const base = h - 8;
    // the paepae: fitted basalt stones
    for (let y = base; y < h; y++) for (let x = 2; x < w - 2; x++) { const row = (y - base) >> 2, v = H2(Math.floor((x + row * 5) / 7), row, seed + 3); let col = y === base ? BASALT[3] : y === h - 1 ? BASALT[0] : (x + row * 5) % 7 === 0 ? BASALT[0] : v > 0.6 ? BASALT[2] : BASALT[1]; if (ruin) col = charred(col, x, y, ruin * 0.4); px(x, y, col); }
    // the walls
    const wx0 = o.wallInset || 10, wx1 = w - wx0, wallBot = base, broken = (x) => wallTop + (ruin ? Math.floor(ruin * (8 + H2(x >> 3, 1, seed) * 16)) : 0);
    for (let y = wallTop; y < wallBot; y++) for (let x = wx0; x < wx1; x++) {
      if (y < broken(x)) continue;
      let col;
      if (o.wall === "plank") { const pl = Math.floor((x - wx0) / 5); col = (x - wx0) % 5 === 0 ? KOA[0] : H2(pl, y >> 3, seed) > 0.7 ? KOA[3] : KOA[2]; if (((y + pl * 7) % 19) === 0) col = KOA[1]; }
      else { const d = ((x + y) >> 2) & 1, e = ((x - y + 300) >> 2) & 1; col = d ^ e ? [184, 144, 80] : [160, 122, 68]; if (((x + y) & 3) === 0 || ((x - y + 300) & 3) === 0) col = [110, 80, 48]; }
      if (ruin) col = charred(col, x, y, ruin * (0.4 + (wallBot - y) / (wallBot - wallTop) * 0.2));
      px(x, y, col);
    }
    // the posts at the corners and between
    for (const x of o.posts || [wx0, wx1 - 5]) for (let y = wallTop - 3 + (ruin ? Math.floor(ruin * 10 * H2(x, 2, seed)) : 0); y < wallBot; y++) for (let k = 0; k < 5; k++) px(x + k, y, ruin ? charred(KOA[k === 0 || k === 4 ? 0 : k === 1 ? 3 : 2], x + k, y, ruin * 0.7) : KOA[k === 0 || k === 4 ? 0 : k === 1 ? 3 : 2]);
    // the door
    const dw = o.doorW || 18, dh = o.doorH || 26, dx0 = Math.round(w / 2 - dw / 2);
    if (!ruin || ruin < 0.7) {
      for (let y = wallBot - dh; y < wallBot; y++) for (let x = dx0 - 1; x < dx0 + dw + 1; x++) px(x, y, x < dx0 || x >= dx0 + dw || y === wallBot - dh ? KOA[0] : [18, 10, 8]);
      if (!ruin) for (let y = 0; y < dh - 1; y++) { const cw = Math.max(1, Math.round(5 - y * 0.12)); for (let k = 0; k < cw; k++) { px(dx0 + k, wallBot - dh + 1 + y, o.curtain || [140, 40, 28]); px(dx0 + dw - 1 - k, wallBot - dh + 1 + y, o.curtain || [140, 40, 28]); } if (y % 5 === 0) { px(dx0 + 1, wallBot - dh + 1 + y, [232, 216, 184]); px(dx0 + dw - 2, wallBot - dh + 1 + y, [232, 216, 184]); } }
    }
    // the roof: an A-frame of thatch in rows, darker at the eaves, a ridge cap; in the ruin only black rafters
    // and a few hanging hanks of burnt thatch are left
    const rTop = o.roofTop || 0, rBot = wallTop + 6, ridge = w / 2;
    for (let y = rTop; y < rBot; y++) {
      const half = Math.round(5 + ((y - rTop) / (rBot - rTop)) * (w / 2 - 2));
      for (let x = Math.round(ridge - half); x < Math.round(ridge + half); x++) {
        if (ruin) {
          const rafter = (Math.abs(x - ridge) % 14) < 2 && H2(Math.floor(Math.abs(x - ridge) / 14), 3, seed) > ruin * 0.5;
          const keep = H2(x >> 3, (y - rTop) >> 2, seed + 7) > 0.35 + ruin * 0.6 && y > rTop + (rBot - rTop) * 0.4;
          if (rafter) { px(x, y, [26, 18, 16]); continue; }
          if (!keep) continue;
          px(x, y, charred(STRAW[2], x, y, 0.6 + ruin * 0.3)); continue;
        }
        const strand = (H2(x, Math.floor(y / 3), seed + 11) * 3) | 0, shade = x > ridge ? 1 : 0;
        let col = STRAW[Math.max(0, 2 + (strand === 2 ? 1 : 0) - shade)];
        if ((x + Math.floor(y / 2)) % 5 === 0) col = STRAW[1];
        if ((y - rTop) % 7 === 6) col = STRAW[1];
        if (x === Math.round(ridge - half) || x === Math.round(ridge + half) - 1) col = STRAW[0];
        if (o.roofTint) col = [col[0] * o.roofTint[0], col[1] * o.roofTint[1], col[2] * o.roofTint[2]];
        px(x, y, col);
      }
    }
    if (!ruin) {
      // the eaves' ragged fringe, the ridge cap with its crossed poles
      for (let x = 2; x < w - 2; x++) { const len = 1 + ((H2(x, 5, seed) * 4) | 0); for (let y = rBot; y < rBot + len; y++) px(x, y, y === rBot + len - 1 ? STRAW[0] : STRAW[x % 3 ? 2 : 1]); }
      for (let k = 0; k < 6; k++) { px(ridge - 3 - k, rTop - k + 2, KOA[1]); px(ridge + 2 + k, rTop - k + 2, KOA[1]); }
    }
    return cv;
  }
  // Pono's scaffolding of palm trunks: poles lashed with rope in a lattice, a tarp of kapa stretched over a
  // corner of it, a ladder; bundles of thatch and stacked wood under it
  function bakeScaffold(w, h, seed) {
    const [cv, c] = K.canvas(w, h);
    const px = (x, y, col) => { c.fillStyle = css(col); c.fillRect(Math.round(x), Math.round(y), 1, 1); };
    const PALM = [[60, 46, 30], [112, 88, 58], [150, 120, 80], [180, 150, 104]];
    const pole = (x0, y0, x1, y1, wd) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let k = 0; k < wd; k++) px(x + k, y, PALM[k === 0 ? 0 : k === wd - 1 ? 1 : (i % 6 === 0 ? 1 : 2 + (k === 1 ? 1 : 0))]); } };
    const base = h - 4;
    for (const x of [8, 34, w - 38, w - 12]) pole(x, 8, x, base, 4);
    for (const y of [12, 40]) pole(4, y, w - 4, y + 2, 3);
    pole(10, base - 6, w / 2, 14, 3); pole(w - 10, base - 6, w / 2, 14, 3);
    // the lashings
    for (const x of [8, 34, w - 38, w - 12]) for (const y of [12, 41]) for (let k = 0; k < 5; k++) { px(x - 1 + k, y + 1, [214, 190, 132]); px(x + k, y + 3, [168, 140, 90]); }
    // the tarp of kapa over the left bay, sagging, with its pattern
    for (let x = 6; x < 40; x++) { const sag = Math.sin((x - 6) / 34 * Math.PI) * 4; for (let y = 10 + sag; y < 24 + sag; y++) { const pat = ((x + Math.floor(y)) % 6 < 2) ? [150, 60, 40] : ((x - Math.floor(y) + 60) % 8 === 0 ? [60, 30, 20] : [214, 190, 150]); px(x, y, pat); } }
    // a ladder against the right pole
    for (let y = 16; y < base; y++) { px(w - 26, y, PALM[1]); px(w - 20, y + 2, PALM[1]); if (y % 6 === 0) for (let x = w - 26; x <= w - 20; x++) px(x, y + 1, PALM[2]); }
    // stacked wood and bundled thatch on the ground
    for (let k = 0; k < 4; k++) for (let x = 12; x < 40; x++) { const y = base - 3 - k * 3; px(x, y, KOA[k % 2 ? 2 : 1]); px(x, y + 1, KOA[0]); if ((x - 12) % 9 === 0) { px(x, y, [232, 200, 150]); } }
    for (let b = 0; b < 3; b++) for (let y = 0; y < 9; y++) for (let x = 0; x < 7; x++) { const X = w - 70 + b * 9 + x, Y = base - 9 + y; if (Math.abs(x - 3) > 3 - (y < 2 ? 2 : 0)) continue; px(X, Y, y === 4 ? [120, 80, 40] : STRAW[(x + y) % 3 + 1]); }
    return cv;
  }
  const ART = {};
  function art(key, make) { return ART[key] || (ART[key] = make()); }
  // the chiefess's great hall: tall, wide, carved posts, a kapa banner either side of the door; its ruin
  const hallArt = (ruin) => art("hq" + ruin, () => bakeHale({ w: 148, h: 118, wallTop: 60, roofTop: 0, ruin, seed: 41, wall: "plank", posts: [10, 40, 102, 133], doorW: 22, doorH: 32, curtain: [40, 50, 110], roofTint: [1, 0.96, 0.9] }));
  const smallHale = (key, o) => art(key, () => bakeHale(Object.assign({ w: 104, h: 92, wallTop: 46, roofTop: 0, seed: 7 }, o)));

  // ---------------------------------------------------------------- the island's things (y-sorted)
  // buildings, the camp, the ruins' smoke; each with its collision boxes
  let objCache = null;
  function buildingObjects() { return objCache || (objCache = makeBuildingObjects()); }
  function makeBuildingObjects() {
    const out = [];
    // the houses, each in its own style (js/hale.js): burnt in the raid (the great hall, before it's raised
    // again) or in the mountain's fall; a lit doorway when someone's at home
    const homeIn = (id) => { for (const w in HOME) if (HOME[w] === id && V.inside(w)) return true; return false; };
    for (const id of ["hq", "yard", "clinic", "warrior"]) {
      const p = Gear.PLOTS.find((q) => q.id === id); if (!p || !window.Hale) continue;
      const x = p.x, y = p.y, built = V.built(id), raising = V.raising[id] !== undefined;
      if (id === "yard" && (!built || raising) && !fallen()) {
        const img = art("scaffold", () => bakeScaffold(110, 70, 3));
        out.push({ x, y, kind: "yard", draw(ctx, ox, oy, t) {
          if (raising) { const im2 = Hale.exterior("yard"); scaffoldOver(ctx, x, y, im2.width, im2.height, ox, oy, t, im2, V.raising.yard); return; }
          ctx.drawImage(img, Math.round(x - img.width / 2 - ox), Math.round(y - img.height - oy + 1));
          ctx.fillStyle = "#6a4426"; ctx.fillRect(Math.round(x + 30 - ox), Math.round(y + 2 - oy), 22, 3); ctx.fillStyle = "#3a2214"; ctx.fillRect(Math.round(x + 32 - ox), Math.round(y + 5 - oy), 2, 4); ctx.fillRect(Math.round(x + 48 - ox), Math.round(y + 5 - oy), 2, 4);
        } });
        out.push({ x, y: y - 2, box: raising ? [x - 58, y - 40, x + 58, y] : [x - 52, y - 20, x - 8, y], draw() {} });
        continue;
      }
      if (!built && id !== "hq") continue;
      const ruin = fallen() || (id === "hq" && !built);
      out.push({ x, y, kind: id, draw(ctx, ox, oy, t) {
        if (raising && !ruin) { const img = Hale.exterior(id); scaffoldOver(ctx, x, y, img.width, img.height, ox, oy, t, img, V.raising[id]); return; }
        if (fallen()) { const im = Hale.exterior(id); V.ruin(ctx, x, y, im.width / 2, im.height, ox, oy, t, (c) => Hale.drawOutside(id, c, x, y, ox, oy, t, false, true), id.length * 7); }
        else Hale.drawOutside(id, ctx, x, y, ox, oy, t, homeIn(id), ruin);
        if (id === "hq" && !built) {
              // smoke still rising from the ruin (fainter as time passes on), embers in the char
              const strong = Gear.flag("introDone") ? 0.35 : 1;
              for (let k = 0; k < 8; k++) { const u = (t * 0.18 + k / 8) % 1, r = 3 + u * 14, sx = x - 30 + (k % 3) * 28 + Math.sin(u * 5 + k) * 6 + u * 22, sy = y - 40 - u * 90; ctx.fillStyle = `rgba(60,56,62,${0.5 * (1 - u) * strong})`; ctx.beginPath(); ctx.arc(Math.round(sx - ox), Math.round(sy - oy), r, 0, TAU); ctx.fill(); }
              for (let k = 0; k < 10; k++) if (Math.sin(t * 3 + k * 7) > 0.3) { ctx.fillStyle = k % 2 ? "#ff8a3a" : "#ffcf6a"; ctx.fillRect(Math.round(x - 60 + H2(k, 1, 3) * 120 - ox), Math.round(y - 8 - H2(k, 2, 3) * 30 - oy), 1, 1); }
              // fallen beams across the paepae
              ctx.fillStyle = "#1e1612"; ctx.save(); ctx.translate(Math.round(x - 30 - ox), Math.round(y - 6 - oy)); ctx.rotate(0.25); ctx.fillRect(0, 0, 46, 4); ctx.restore(); ctx.save(); ctx.translate(Math.round(x + 20 - ox), Math.round(y - 3 - oy)); ctx.rotate(-0.4); ctx.fillRect(0, 0, 38, 3); ctx.restore();
        }
      }, glow: ruin ? null : (g, ox, oy, t) => { if (!V.raising[id]) Hale.glowOutside(id, g, x, y, ox, oy, t, homeIn(id)); } });
      for (const b of Hale.boxes(id, x, y)) out.push({ x: (b[0] + b[2]) / 2, y: b[3] - 2, box: b, draw() {} });
    }
    // the fire everyone gathers at: a ring of stones, logs, flames, sparks rising, a glow on the ground
    const C = V.CAMP;
    if (fallen()) { // the gorge's lip can't be walked into (a ring of boxes round it, open at the steps)
      const G2 = V.GORGE; for (let k = 0; k < 28; k++) { const a = k / 28 * TAU, x = G2.x + Math.cos(a) * G2.rx * 0.82, y = G2.y + Math.sin(a) * G2.ry * 0.82; if (Math.hypot(x - G2.steps.x, y - G2.steps.y) < 40) continue; out.push({ x, y, box: [x - G2.rx * 0.22, y - G2.ry * 0.22, x + G2.rx * 0.22, y + G2.ry * 0.22], draw() {} }); }
      out.push({ x: G2.x, y: G2.y, box: [G2.x - G2.rx * 0.7, G2.y - G2.ry * 0.7, G2.x + G2.rx * 0.7, G2.y + G2.ry * 0.7], draw() {} });
      return out;
    }
    out.push({ x: C.x, y: C.y, kind: "camp", draw(ctx, ox, oy, t) {
      const X = Math.round(C.x - ox), Y = Math.round(C.y - oy);
      ctx.fillStyle = "rgba(255,170,80,0.10)"; ctx.beginPath(); ctx.ellipse(X, Y, 34, 14, 0, 0, TAU); ctx.fill();
      for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; ctx.fillStyle = k % 2 ? "#5a5660" : "#787480"; ctx.fillRect(Math.round(X + Math.cos(a) * 9) - 1, Math.round(Y + Math.sin(a) * 4) - 1, 3, 2); }
      ctx.fillStyle = "#3a2214"; ctx.fillRect(X - 6, Y - 2, 12, 2); ctx.fillRect(X - 2, Y - 4, 4, 5);
      flame(ctx, X, Y - 2, t, 0, 1.6);
      for (let k = 0; k < 4; k++) { const u = (t * 0.7 + k / 4) % 1; ctx.fillStyle = u < 0.5 ? "#ffd27a" : "#ff8a3a"; ctx.fillRect(Math.round(X + Math.sin(u * 6 + k) * 4), Math.round(Y - 10 - u * 26), 1, 1); }
      // logs to sit on
      for (const [lx, ly] of [[-22, 4], [20, 6], [-4, 14]]) { ctx.fillStyle = "#5a3a20"; ctx.fillRect(X + lx - 7, Y + ly - 2, 14, 4); ctx.fillStyle = "#8a5a30"; ctx.fillRect(X + lx - 7, Y + ly - 2, 14, 1); ctx.fillStyle = "#c89a6a"; ctx.fillRect(X + lx - 7, Y + ly - 2, 2, 4); }
    }, glow: (g, ox, oy, t) => { const f = 0.8 + 0.2 * Math.sin(t * 9) * Math.sin(t * 5.3); window.Enemies && Enemies.lib.glow(g, C.x - ox, C.y - oy - 6, 46, "255,170,80", 0.45 * f); } });
    return out;
  }
  // a little fire (torch or camp): three flickering frames, sized
  function flame(ctx, x, y, t, ph, sc) {
    sc = sc || 1; const f = ((Math.floor(t * 8 + ph) % 3) + 3) % 3;
    const F = [["..y..", ".yoy.", "yoooy", ".oro.", "..r.."], [".y...", ".yoy.", ".ooo.", "yoroy", "..r.."], ["...y.", ".yoy.", "yooo.", ".oro.", "..r.."]][f];
    const P = { y: [255, 240, 150], o: [250, 150, 40], r: [210, 70, 30] };
    for (let j = 0; j < F.length; j++) for (let i = 0; i < 5; i++) { const ch = F[j][i]; if (ch === ".") continue; ctx.fillStyle = css(P[ch]); ctx.fillRect(Math.round(x - 2 * sc + i * sc), Math.round(y - 5 * sc + j * sc), Math.ceil(sc), Math.ceil(sc)); }
  }
  // a building going up: the finished art revealed from the ground up behind a lattice of poles
  function scaffoldOver(ctx, x, y, w, h, ox, oy, t, img, up) {
    up = up === undefined ? V.raising.hq : up;
    if (img) { const sh = Math.round(h * up); ctx.drawImage(img, 0, h - sh, w, sh, Math.round(x - w / 2 - ox), Math.round(y - sh - oy + 1), w, sh); }
    for (let k = 0; k <= 6; k++) { ctx.fillStyle = "#8a6a40"; ctx.fillRect(Math.round(x - w / 2 + k * w / 6 - ox), Math.round(y - h - oy), 2, h); }
    for (let k = 0; k < 4; k++) { ctx.fillStyle = "#a08050"; ctx.fillRect(Math.round(x - w / 2 - ox), Math.round(y - h + k * h / 4 - oy), w, 2); }
  }

  // ---------------------------------------------------------------- the people
  // where each one lives (a building, once it is built), where they work, and how they spend their day
  const HOME = { chief: "hq", builder: "yard", vendor: "stall", smith: "forge", explorer: "darkroom", medic: "clinic", warrior: "warrior", fisher: "dock" };
  V.present = function (who) {
    if (window.Story && Story.away && Story.away(who)) return false;
    if (who === "chief" || who === "builder") return true;
    if (who === "vendor") return Gear.rescued("vendor");
    if (who === "smith") return Gear.rescued("smith");
    if (who === "explorer") return Gear.flag("explorerFree");
    if (who === "medic") return Gear.rescued("medic");
    if (who === "warrior") return Gear.rescued("warrior");
    if (who === "fisher") return Gear.flag("fisherFree") && !!(window.Dock && Dock.built());
    return false;
  };
  // ---- at home: everyone with a house of their own goes in for a while when you come back from a land
  // (so you know where to find them: their doorway is lit), and now and then through the day
  const inT = {};
  const homeReady = (who) => {
    const id = HOME[who]; if (!id) return false;
    if (id === "forge") return Gear.built("forge");
    if (id === "darkroom") return Gear.ext().built.includes("darkroom");
    if (id === "stall" || id === "dock") return false;                   // Makani's is an open stall, Nalu lives on his pier
    return !!(window.Hale && Hale.has(id)) && V.built(id) && V.raising[id] === undefined && !fallen();
  };
  V.homeReady = homeReady;
  V.inside = (who) => (inT[who] || 0) > 0 && V.present(who) && homeReady(who);
  V.sendHome = (who, sec) => { if (homeReady(who)) inT[who] = sec; };
  // where the door is (where they go in and come out)
  V.doorOf = function (who) {
    const id = HOME[who];
    if (id === "forge") return Forge.door();
    if (id === "darkroom") { const M = World.caveMouth; return M ? { x: M.x, y: M.y + 6 } : null; }
    const p = Gear.PLOTS.find((q) => q.id === id); if (!p || !window.Hale) return null;
    return { x: p.x, y: p.y + 10 };
  };
  V.HOME = HOME;
  // the places each one works (a spot and the way they face): at home if it is built, otherwise near the fire
  function workSpot(who) {
    const P = (id) => Gear.PLOTS.find((p) => p.id === id), C = V.CAMP;
    if (who === "chief") return V.built("hq") ? { x: P("hq").x - 20, y: P("hq").y + 14, dir: "down" } : { x: P("hq").x + 6, y: P("hq").y + 18, dir: "up" };
    if (who === "builder") { const y = P("yard"); return { x: y.x + 26, y: y.y + 12, dir: "up", act: "hammer" }; }
    if (who === "vendor") return V.built("stall") && World.stall ? { x: World.stall.x - 46, y: World.stall.y + 4, dir: "down" } : { x: C.x + 50, y: C.y - 30, dir: "down", act: "mat" };
    if (who === "smith") return V.built("forge") ? { x: P("forge").x + 2, y: P("forge").y + 16, dir: "down" } : { x: C.x - 46, y: C.y - 24, dir: "right", act: "anvil" };
    if (who === "explorer") return { x: C.x + 30, y: C.y + 30, dir: "down", act: "camera" };
    if (who === "medic") return V.built("clinic") ? { x: P("clinic").x + 24, y: P("clinic").y + 12, dir: "down", act: "herbs" } : { x: C.x - 24, y: C.y + 26, dir: "up", act: "herbs" };
    if (who === "warrior") return V.built("warrior") ? { x: P("warrior").x - 30, y: P("warrior").y + 16, dir: "down", act: "drill" } : { x: C.x + 60, y: C.y + 10, dir: "left", act: "drill" };
    if (who === "fisher" && window.Dock) return { x: Dock.PIER.x - 6, y: Dock.PIER.y0 + 22, dir: "down", act: "net" };
    return { x: C.x, y: C.y + 20, dir: "up" };
  }
  // where a shopkeeper stands while trading (the vendor's mat, the smith's anvil)
  V.workSpot = workSpot;
  const SEA_SPOTS = [[11.5, 14], [11, 30], [14, 39.5], [30, 40.5], [42, 41]];
  const people = new Map();
  function person(who) {
    let p = people.get(who);
    if (!p) {
      const w = workSpot(who); p = { who, x: w.x, y: w.y, dir: w.dir, act: "work", actT: 2 + Math.random() * 6, path: null, walkPh: 0, moving: false, bubble: null, bubbleT: 0, talkTo: null, wait: 0, phase: Math.random() * 6 };
      people.set(who, p);
    }
    return p;
  }
  V.person = (who) => people.get(who);
  V.people = () => [...people.values()];
  // ---- a grid of where feet can go on the island (16px cells), and paths across it (A*)
  const CS = 16; let grid = null, GW = 0, GH = 0;
  function buildGrid() {
    GW = Math.ceil(World.W / CS); GH = Math.ceil(World.H / CS); grid = new Uint8Array(GW * GH);
    const boxes = (Props.colliders || []).concat(Forge.islandColliders ? Forge.islandColliders() : []).concat(V.colliders());
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const x = gx * CS + CS / 2, y = gy * CS + CS / 2; let ok = !World.solidAt(x, y) && !World.solidAt(x - 5, y) && !World.solidAt(x + 5, y);
      if (ok) for (const b of boxes) if (x + 6 > b[0] && x - 6 < b[2] && y + 2 > b[1] && y - 4 < b[3]) { ok = false; break; }
      grid[gy * GW + gx] = ok ? 1 : 0;
    }
    V.gridAt = gridT;
  }
  V.rebuildGrid = () => { grid = null; };
  function gridT() { return grid; }
  function findPath(x0, y0, x1, y1) {
    if (!grid) buildGrid();
    const sx = Math.floor(x0 / CS), sy = Math.floor(y0 / CS), tx = Math.floor(x1 / CS), ty = Math.floor(y1 / CS);
    if (sx === tx && sy === ty) return [[x1, y1]];
    const N = GW * GH, came = new Int32Array(N).fill(-1), gs = new Float32Array(N).fill(1e9), open = [], start = sy * GW + sx, goal = ty * GW + tx;
    gs[start] = 0; open.push([Math.hypot(tx - sx, ty - sy), start]);
    let iter = 0;
    while (open.length && iter++ < 6000) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [, cur] = open.splice(bi, 1)[0]; if (cur === goal) break;
      const cx = cur % GW, cy = (cur / GW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const ni = ny * GW + nx; if (!grid[ni] && ni !== goal) continue; if (dx && dy && (!grid[cy * GW + nx] || !grid[ny * GW + cx])) continue;
        const ng = gs[cur] + (dx && dy ? 1.414 : 1); if (ng < gs[ni]) { gs[ni] = ng; came[ni] = cur; open.push([ng + Math.hypot(tx - nx, ty - ny), ni]); }
      }
    }
    if (came[goal] < 0) return null;
    const out = [[x1, y1]]; let c = came[goal]; while (c >= 0 && c !== start) { out.unshift([(c % GW) * CS + CS / 2, ((c / GW) | 0) * CS + CS / 2]); c = came[c]; }
    // smooth: drop points that can be seen past
    const sm = [out[0]]; for (let i = 1; i < out.length; i++) sm.push(out[i]);
    return sm;
  }
  // ---- routines: what to do next
  function choose(p, t) {
    const r = Math.random(), C = V.CAMP, others = [...people.values()].filter((q) => q !== p && !q.talkTo && V.present(q.who));
    let to = null, act = "work", dur = 8 + Math.random() * 10;
    if (r < 0.12 && homeReady(p.who) && V.doorOf(p.who)) { const d = V.doorOf(p.who); to = { x: d.x, y: d.y, dir: "up" }; act = "enter"; dur = 25 + Math.random() * 30; }
    else if (r < 0.45) { const w = workSpot(p.who); to = { x: w.x, y: w.y, dir: w.dir }; act = w.act || "work"; dur = 10 + Math.random() * 14; }
    else if (r < 0.62) { const a = Math.random() * TAU; to = { x: C.x + Math.cos(a) * 26, y: C.y + Math.sin(a) * 14 + 6, dir: "fire" }; act = "fire"; }
    else if (r < 0.8 && others.length) { const q = others[(Math.random() * others.length) | 0]; to = { x: q.x + (Math.random() < 0.5 ? -18 : 18), y: q.y + 2, dir: "face" }; act = "chat"; p.talkTo = q.who; q.wait = 6; q.talkWith = p.who; dur = 6 + Math.random() * 5; }
    else if (r < 0.9) { const s = SEA_SPOTS[(Math.random() * SEA_SPOTS.length) | 0]; to = { x: s[0] * T, y: s[1] * T, dir: "down" }; act = "sea"; }
    else { const a = Math.random() * TAU, d = 40 + Math.random() * 80; to = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d * 0.7, dir: "down" }; act = "wander"; dur = 3; }
    p.goal = to; p.next = act; p.dur = dur; p.path = findPath(p.x, p.y, to.x, to.y) || null; p.act = "walk";
    if (!p.path) { if (act === "enter") { inT[p.who] = dur; p.act = "work"; p.actT = 1; return; } p.act = act; p.actT = dur; p.path = null; }
  }
  const SPEED = 30;
  function stepPerson(p, dt, t) {
    if (p.bubbleT > 0) p.bubbleT -= dt;
    if (p.frozen) { p.moving = false; return; }
    if (p.wait > 0) { p.wait -= dt; p.moving = false; const q = people.get(p.talkWith); if (q) faceTo(p, q); return; }
    if (p.act === "walk" && p.path) {
      const [tx, ty] = p.path[0], dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
      if (d < 2) { p.path.shift(); if (!p.path.length && p.next === "enter") { p.path = null; inT[p.who] = p.dur; p.act = "work"; p.actT = 1; p.moving = false; return; }
        if (!p.path.length) { p.path = null; p.act = p.next; p.actT = p.dur; if (p.goal.dir === "fire") faceTo(p, V.CAMP); else if (p.goal.dir === "face") { const q = people.get(p.talkTo); if (q) { faceTo(p, q); faceTo(q, p); q.wait = p.dur; q.talkWith = p.who; } } else p.dir = p.goal.dir; } }
      else { const sp = SPEED * dt; p.x += (dx / d) * Math.min(sp, d); p.y += (dy / d) * Math.min(sp, d); p.moving = true; p.walkPh += dt * 6; p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up"; }
      return;
    }
    p.moving = false;
    p.actT -= dt;
    if (p.act === "chat") { if (Math.random() < dt * 0.4 && window.Story) { p.bubble = ["...", "note", "?", "!", "heart"][(Math.random() * 5) | 0]; p.bubbleT = 1.4; } }
    if (p.actT <= 0) { if (p.act === "chat") p.talkTo = null; choose(p, t); }
  }
  function faceTo(p, q) { const dx = q.x - p.x, dy = q.y - p.y; p.dir = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up"; }

  // ---------------------------------------------------------------- each frame
  let lastScene = "";
  V.update = function (dt, t, scene) {
    objCache = null;
    for (const k in V.raising) { V.raising[k] += dt / 6; if (V.raising[k] >= 1) { delete V.raising[k]; V.rebuildGrid(); } }
    // the time at home runs out while you're not in the room with them; then they come out of their door
    for (const who in inT) {
      if (inT[who] <= 0) continue;
      const id = HOME[who], with_ = scene === "hale:" + id || (id === "forge" && scene === "forge") || (id === "darkroom" && scene === "cave");
      if (!with_ && !(window.Cine && Cine.active)) inT[who] -= dt;
      if (inT[who] <= 0 || !homeReady(who)) { inT[who] = 0; const p = people.get(who), d = V.doorOf(who); if (p && d) { p.x = d.x; p.y = d.y + 4; p.dir = "down"; p.path = null; p.act = "work"; p.actT = 1.5; p.moving = false; } }
    }
    if (scene !== "island") { if (scene === "level" && window.Level && Level.cur && Level.cur.name !== "sanctum" && !Level.cur.def.dojo) V.away = true; lastScene = scene; return; }
    if (V.away || !lastScene) {
      // home from a land (or the game just opened): everyone with a house is in it for the first while
      V.away = false; let any = false, k = 0;
      for (const who of Object.keys(HOME)) if (V.present(who) && homeReady(who)) { inT[who] = 55 + k * 9 + Math.random() * 25; k++; any = true; }
      if (any && !fallen() && !Gear.flag("homeHint") && G() && G().banner && Gear.flag("introDone")) { Gear.setFlag("homeHint"); setTimeout(() => G().scene() === "island" && G().banner("HOME AGAIN", "Your people are indoors for now: look for the lit doorways"), 2600); }
    }
    if (lastScene !== "island") { // home again: everyone where they belong (no one walking in from nowhere)
      for (const who of Object.keys(HOME)) { if (!V.present(who)) { people.delete(who); continue; } const p = person(who); if (!p.placed) { const w = workSpot(who); p.x = w.x; p.y = w.y; p.dir = w.dir; p.placed = 1; p.act = w.act || "work"; p.actT = 3 + Math.random() * 6; } }
      lastScene = "island";
    }
    for (const who of Object.keys(HOME)) if (V.present(who) && !people.has(who)) { const p = person(who); p.placed = 1; }
    for (const [who, p] of people) { if (!V.present(who)) { people.delete(who); continue; } if (!V.inside(who)) stepPerson(p, dt, t); }
  };
  // ---------------------------------------------------------------- drawing
  const DIRV = { down: "front", up: "back", left: "side", right: "side" };
  const flipC = new Map();
  const flip = (cv) => { let f = flipC.get(cv); if (!f) { f = K.flipped(cv); flipC.set(cv, f); } return f; };
  function drawPerson(ctx, p, ox, oy, t) {
    const view = DIRV[p.dir] || "front", leg = p.moving ? 1 + (Math.floor(p.walkPh) % 2) : 0;
    let f = window.Cine ? Cine.frame(p.who, view, leg) : null; if (!f) return;
    if (p.dir === "left") f = flip(f);
    const X = Math.round(p.x - ox), Y = Math.round(p.y - oy);
    Props.drawShadow(ctx, X, Y, 7, 2, 0.3);
    // a breath at rest; a hammer's rise and fall at work
    const busy = !p.moving && (p.act === "hammer" || p.act === "anvil") ? (Math.sin(t * 6 + p.phase) > 0.7 ? 1 : 0) : 0, breath = !p.moving && Math.sin(t * 2 + p.phase) > 0.6 ? 1 : 0;
    ctx.drawImage(f, 0, 0, 24, 22, X - 12, Y - 31 + breath - busy, 24, 22); ctx.drawImage(f, 0, 22, 24, 10, X - 12, Y - 9, 24, 10);
    // what they work with
    if (!p.moving && p.act === "mat" && p.who === "vendor") { ctx.fillStyle = "#8a2a1a"; ctx.fillRect(X - 20, Y + 6, 40, 12); ctx.fillStyle = "#e8d2a0"; for (let k = 0; k < 10; k++) ctx.fillRect(X - 19 + k * 4, Y + 7, 2, 1); for (let k = 0; k < 5; k++) { const S2 = Gear.SHELLS && Object.keys(Gear.SHELLS)[k]; if (S2) ctx.drawImage(Gear.shellArt(S2), X - 20 + k * 8, Y + 4, 10, 10); } }
    if (!p.moving && p.act === "anvil" && p.who === "smith") { ctx.fillStyle = "#3a3a44"; ctx.fillRect(X + 10, Y - 6, 12, 4); ctx.fillRect(X + 13, Y - 2, 6, 6); ctx.fillStyle = "#6a6a7a"; ctx.fillRect(X + 10, Y - 6, 12, 1); if (busy) { for (let k = 0; k < 3; k++) { ctx.fillStyle = "#ffcf6a"; ctx.fillRect(X + 14 + k * 2, Y - 9 - k, 1, 1); } } }
    // Nalu mending a net across his knees: the mesh draped in front of him, the needle going in and out
    if (!p.moving && p.act === "net" && p.who === "fisher") { for (let yy = 0; yy < 9; yy++) for (let xx = -11; xx <= 11; xx++) { if ((xx + yy) % 3 && (xx - yy + 99) % 3) continue; ctx.fillStyle = yy < 1 ? "#d8c890" : "rgba(214,200,150,0.85)"; ctx.fillRect(X + xx, Y - 14 + yy + Math.round(Math.abs(xx) * 0.15), 1, 1); } const nk = Math.sin(t * 3 + p.phase); ctx.fillStyle = "#e8dcc0"; ctx.fillRect(X + Math.round(nk * 5), Y - 13 - (nk > 0.6 ? 2 : 0), 1, 3); for (const fx of [-9, 0, 9]) { ctx.fillStyle = "#c86a3a"; ctx.fillRect(X + fx, Y - 15, 2, 1); } }
    if (p.bubbleT > 0 && window.Cine) Cine.drawEmoteAt(ctx, X, Y - 38, { emote: p.bubble, emoteT: p.bubbleT }, t);
    if (p.want && Math.sin(t * 4) > -0.3) { ctx.fillStyle = "#1a0e24"; ctx.fillRect(X - 3, Y - 47, 7, 7); ctx.fillStyle = "#ffd27a"; ctx.fillRect(X - 1, Y - 46, 3, 3); ctx.fillRect(X, Y - 42, 1, 1); }
  }
  V.drawPerson = drawPerson;
  V.drawables = function (scene) {
    if (scene !== "island") return [];
    const out = buildingObjects();
    for (const p of people.values()) if (V.present(p.who) && !V.inside(p.who) && !(window.Cine && Cine.actors.has(p.who))) out.push({ x: p.x, y: p.y, draw: (ctx, ox, oy, t) => drawPerson(ctx, p, ox, oy, t) });
    return out;
  };
  V.glows = function (g, ox, oy, t) { for (const o of buildingObjects()) if (o.glow) o.glow(g, ox, oy, t); };
  V.colliders = () => buildingObjects().filter((o) => o.box).map((o) => o.box);
  // ---------------------------------------------------------------- talking
  // the nearest villager in reach (for the E prompt)
  V.nearest = function (x, y, r) { let best = null, bd = r || 30; for (const p of people.values()) { if (!V.present(p.who) || V.inside(p.who)) continue; const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } } return best; };
  // stop and turn to you while you talk (and for a moment after)
  V.hold = function (p, x, y) { p.frozen = true; faceTo(p, { x, y }); p.path = null; p.act = "work"; p.actT = 4; };
  V.release = function (p) { p.frozen = false; };
  V.reset = () => { people.clear(); grid = null; SC = null; for (const k in inT) delete inT[k]; };
})();
