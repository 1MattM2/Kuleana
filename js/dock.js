// Nalu's dock (2026-12-10): the old canoe landing on the south beach, rebuilt by Pono; the fishponds beside it;
// Nalu the fisherman, who moves in once it stands; the eggs the creatures drop; the fish and what they're for.
//
//   THE LANDING. Before the project: rotten piling stumps in a line out into the shallows, an old hull turned over
//     on the sand. After: a pier of koa planks on ʻōhiʻa pilings out past the break, a T at its end to fish from,
//     lanterns at its corners, an outrigger canoe drawn up beside it and a net drying on a rack.
//   THE PONDS. Loko iʻa: walls of dry-stacked basalt (kuapā) enclosing the shallows, a wooden grate (mākāhā) on
//     the seaward side to let the tide through. Three small ponds and a great one; anything hatched from an egg is
//     kept in them and lives there (rays flying, sharks cruising, an oarfish waving its ribbon, moon jellies
//     pulsing, a whale shark circling the great pond, a school of reef fish darting together).
//   EGGS. Once Nalu has come, the creatures you beat sometimes drop an egg (a cluster of roe, a shark's leathery
//     purse, a ray's horned case, a jelly's polyp, an oarfish's glowing pearl); Kawika finds whale shark eggs on
//     his beachcombing. An egg in a pond hatches after you come home from a land, and grows up after the next.
//   FISH. Caught off the T (js/fishing.js). Eaten (a meal for the next land), brewed by Lehua into the best heals,
//     carved by Nalu into talismans.
(function () {
  const T = 32, TAU = Math.PI * 2, H2 = K.hash2, E = window.Enemies, VX = window.VFX, FA = window.FishArt;
  const D = (window.Dock = {});
  const G = () => window.__G, S = () => Gear.state();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), BL = (x, y) => PAL.bayer(x | 0, y | 0);
  const css = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;

  // ---------------------------------------------------------------- the place
  D.PIER = { x: 41 * T, y0: 43.1 * T, y1: 49.7 * T, hw: 17 };
  D.HEAD = { x0: 39.5 * T, x1: 42.5 * T, y0: 48.3 * T, y1: 49.7 * T };
  D.SPOT = { x: 41 * T, y: 49.25 * T };                         // where you stand to fish
  D.PONDS = [
    { x: 37.9 * T, y: 46.3 * T, rx: 50, ry: 28 },
    { x: 34.4 * T, y: 45.8 * T, rx: 50, ry: 28 },
    { x: 30.9 * T, y: 46.2 * T, rx: 50, ry: 28 },
    { x: 36.4 * T, y: 49.6 * T, rx: 98, ry: 42, great: 1 },
  ];
  D.CANOE = { x: 43.6 * T, y: 42.6 * T };
  D.RACK = { x: 38.4 * T, y: 42.9 * T };
  Gear.PLOTS.push({ id: "dock", name: "The landing", x: 41 * T, y: 43.4 * T, w: 210, h: 70, who: "fisher" });

  const ext = () => { const X = Gear.ext(); if (!X.dock) X.dock = { rod: 0, fish: {}, eggs: {}, ponds: [null, null, null, null], log: {}, meal: null, grown: {}, trop: [] }; return X.dock; };
  D.state = ext;
  D.built = () => window.Village && Village.built("dock") && Village.raising.dock === undefined;
  D.here = () => Gear.flag("fisherFree");

  // the project, in Pono's list once Kawika is home
  Village.PROJECTS.push({ id: "dock", name: "The canoe landing", who: "fisher", need: "flag:explorerFree", desc: "The old landing on the south beach is rotten stumps. Rebuild it as a pier with fishponds walled in the shallows beside it. Kawika says an old fisherman would come for a dock like that.", mats: { wood: 10, rope: 5, stone: 8 }, shells: { clam: 2, limpet: 2 } });

  // the pier is walkable over the water
  D.onPier = (x, y) => D.built() && ((Math.abs(x - D.PIER.x) < D.PIER.hw && y > D.PIER.y0 - 8 && y < D.PIER.y1) || (x > D.HEAD.x0 && x < D.HEAD.x1 && y > D.HEAD.y0 && y < D.HEAD.y1));
  const solid0 = World.solidAt;
  World.solidAt = (x, y) => (D.onPier(x, y) ? false : solid0(x, y));

  // ---------------------------------------------------------------- the species: what each is, where it lives
  D.FISH = {
    tropical: { name: "Reef fish", hw: "iʻa", desc: "Lauʻīpala, kihikihi, humuhumu, manini, kīkākapu: the reef's little fish, all kept together.", eat: null, cm: [12, 22] },
    uhu: { name: "Uhu", en: "Parrotfish", desc: "It crunches coral with its beak. It nibbles bait off a hook before it ever takes it.", eat: { hp: 2 }, cm: [30, 60] },
    hapuu: { name: "Hāpuʻupuʻu", en: "Grouper", desc: "Heavy, and it lives in the rocks. Hooked, it dives for them: don't let it.", eat: { hp: 2, kb: 0.6 }, cm: [50, 110] },
    ahi: { name: "ʻAhi", en: "Yellowfin tuna", desc: "Built to run. It will take line from you again and again; let it, then reel.", eat: { hp: 4 }, cm: [80, 180] },
    mahi: { name: "Mahimahi", en: "Dolphinfish", desc: "Gold and blue and fast. It zigzags: keep your rod against it.", eat: { speed: 0.1 }, cm: [60, 140] },
    au: { name: "Aʻu", en: "Swordfish", desc: "It leaps. When it does, ease off and drop the rod toward it, or it breaks you.", eat: { crit: 0.08 }, cm: [150, 300] },
    makua: { name: "Makua", en: "Ocean sunfish", desc: "A weight, not a fighter. Reel it slowly or the line won't take it.", eat: { hp: 4, block: 0.08 }, cm: [120, 250] },
    wrasse: { name: "Hīnālea nui", en: "Giant wrasse", desc: "Legendary. Wise and heavy: it holes up in the reef and has to be coaxed out sideways.", eat: { hp: 6, block: 0.1 }, cm: [140, 220], legend: 1 },
    muhee: { name: "Mūheʻe nui", en: "Giant squid", desc: "Legendary. Out of the deep: it inks, it jets, its arms take the line.", eat: { hp: 4, crit: 0.1, regen: 12 }, cm: [400, 900], legend: 1 },
  };
  D.ORDER = ["tropical", "uhu", "hapuu", "ahi", "mahi", "au", "makua", "wrasse", "muhee"];
  D.EGGS = {
    tropical: { name: "Reef fish roe", desc: "A cluster of clear beads. A school of reef fish, given a pond." },
    ray: { name: "Hīhīmanu egg case", desc: "A ray's horned case. A spotted eagle ray, in time." },
    shark: { name: "Manō purse", desc: "A shark's leathery 'mermaid's purse', its tendrils curled. A reef shark." },
    jelly: { name: "Pololia polyp", desc: "A jelly's polyp on a pebble. It buds moon jellies." },
    oarfish: { name: "Oarfish pearl", desc: "A pale pearl that glows. Something long and silver is inside." },
    whaleshark: { name: "Whale shark egg case", desc: "Amber and as long as your arm. It needs the great pond." },
  };
  D.EGG_ORDER = ["tropical", "jelly", "ray", "shark", "oarfish", "whaleshark"];

  // ---------------------------------------------------------------- eggs: drops, pickups, the pond's year
  const DROP = 0.05;
  const pickEgg = (type) => {
    const el = Gear.ELEMENT_OF[type], w = { tropical: 46, jelly: 18, ray: 14, shark: 12, oarfish: 5 };
    if (el === "water") { w.shark += 12; w.ray += 6; } if (el === "glow") { w.jelly += 14; w.oarfish += 8; } if (el === "storm") w.ray += 12;
    let r = Math.random() * Object.values(w).reduce((a, b) => a + b, 0); for (const [k, n] of Object.entries(w)) { r -= n; if (r <= 0) return k; } return "tropical";
  };
  let killHooked = null;
  function hookKills() {
    if (!window.Combat || Combat.onKill === killHooked) return;
    const k0 = Combat.onKill; killHooked = Combat.onKill = (d) => {
      if (k0) k0(d);
      if (!D.here() || !window.Level || !Level.cur || Level.cur.def.dojo || !Level.cur.pickups) return;
      if (Math.random() < (d.boss ? 0.5 : DROP)) Level.cur.pickups.push({ x: d.x - 6, y: d.y - 10, t0: G() ? G().time() : 0, vy: -90, egg: pickEgg(d.type) });
    };
  }
  Level.onEgg = (k, q, b) => {
    const X = ext(); X.eggs[k] = (X.eggs[k] || 0) + 1; Gear.changed();
    Combat.nums.push({ x: b.x, y: b.y - 20, v: "+" + D.EGGS[k].name, crit: false, t0: Combat.clock, col: "#9ae8f0" });
  };
  Level.drawEgg = (ctx, b, x, y, t) => { const im = eggArt(b.egg); ctx.drawImage(im, Math.round(x - 8), Math.round(y - 13)); if (Math.sin(t * 3 + b.x) > 0.85) { ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(x + 2), Math.round(y - 11), 1, 1); } };
  // each return from a land: eggs hatch, the young grow, a school breeds; a meal is digested
  const payout0 = Gear.payout;
  Gear.payout = (name) => {
    const r = payout0(name); if (!r) return r;
    const X = ext(); X.meal = null;
    X.ponds.forEach((p, i) => {
      if (!p) return; if (p.stage < 2) { p.stage++; if (p.stage === 2 && !X.grown[p.sp]) { X.grown[p.sp] = 1; X.newGrown = (X.newGrown || []).concat(p.sp); } }
      else if (p.sp === "tropical" && p.n < 14) p.n = Math.min(14, p.n + 1 + (Math.random() < 0.6 ? 1 : 0));
      void i;
    });
    Gear.changed(); return r;
  };
  D.stock = (k) => {
    const X = ext(); if (!(X.eggs[k] > 0) && !Gear.infinite) return "You have no " + D.EGGS[k].name.toLowerCase() + ".";
    let i = -1; if (k === "whaleshark") { if (!X.ponds[3]) i = 3; } else { i = X.ponds.findIndex((p, j) => !p && j < 3); if (i < 0 && !X.ponds[3]) i = 3; }
    if (i < 0) return k === "whaleshark" ? "The great pond is taken. Only it is big enough." : "Every pond is full.";
    if (!Gear.infinite) X.eggs[k]--;
    X.ponds[i] = { sp: k, stage: 0, n: k === "tropical" ? 5 : 1, seed: (Math.random() * 1e6) | 0 }; Gear.changed();
    return "Set in the " + (i === 3 ? "great pond" : "pond") + ". It hatches when you're next home from a land.";
  };
  D.release = (i) => { const X = ext(); X.ponds[i] = null; Gear.changed(); };
  D.harvest = (i) => {
    const X = ext(), p = X.ponds[i]; if (!p || p.sp !== "tropical" || p.stage < 2 || p.n <= 3) return "Leave them be: they're too few.";
    const n = p.n - 3; p.n = 3; X.fish.tropical = (X.fish.tropical || 0) + n; Gear.changed(); return `${n} reef fish into the creel. Three left to breed.`;
  };
  D.addFish = (k, n) => { const X = ext(); X.fish[k] = (X.fish[k] || 0) + (n || 1); Gear.changed(); };
  D.hasFish = (cost) => Gear.infinite || Object.entries(cost).every(([k, n]) => (ext().fish[k] || 0) >= n);
  D.payFish = (cost) => { if (Gear.infinite) return; for (const [k, n] of Object.entries(cost)) ext().fish[k] -= n; };

  // ---------------------------------------------------------------- meals: a fish cooked at the fire, for the next land
  const stats0 = Gear.stats;
  Gear.stats = () => {
    const st = stats0(), m = window.Gear && Gear.ext() && Gear.ext().dock && Gear.ext().dock.meal, F = m && D.FISH[m] && D.FISH[m].eat; if (!F) return st;
    return Object.assign({}, st, { hp: st.hp + (F.hp || 0), speed: st.speed * (1 + (F.speed || 0)), crit: (st.crit || 0) + (F.crit || 0), block: (st.block || 0) + (F.block || 0), kb: F.kb !== undefined ? (st.kb === 0 ? 0 : (st.kb === undefined ? 1 : st.kb) * F.kb) : st.kb, regen: F.regen ? (st.regen ? Math.min(st.regen, F.regen) : F.regen) : st.regen });
  };
  const mealText = (F) => [F.hp ? `+${F.hp / 2} heart${F.hp > 2 ? "s" : ""}` : "", F.speed ? `+${Math.round(F.speed * 100)}% speed` : "", F.crit ? `+${Math.round(F.crit * 100)}% critical` : "", F.block ? `+${Math.round(F.block * 100)}% block` : "", F.kb ? "harder to knock back" : "", F.regen ? "mends as you go" : ""].filter(Boolean).join(", ");
  D.mealText = mealText;

  // ---------------------------------------------------------------- the heals: Lehua's fish brews
  Gear.HEALS.push("broth", "kai");
  Gear.ITEM_NAMES.broth = "Iʻa broth"; Gear.ITEM_NAMES.kai = "Lāʻau kai";
  const perish0 = Gear.PERISH; Gear.PERISH = () => { const L = perish0(); return L.slice(0, 3).concat(["broth", "kai"].filter((k) => !L.includes(k)), L.slice(3)); };
  const take0 = Gear.takeHeal;
  Gear.takeHeal = (hp, max) => {
    const st = S(), use = (k) => st.items[k] > 0 && (!Gear.battle || st.pack.includes(k));
    const big = max - hp >= 6 || !Gear.hasHeal();
    for (const k of ["kai", "broth"]) if (big && use(k) && Gear.spend(k)) { if (window.Crafts) { Crafts.regen = k === "kai" ? 22 : 10; } return max; }
    return take0(hp, max);
  };
  const item0 = ItemArt.item, icache = {};
  ItemArt.item = (id, N) => {
    if (id !== "broth" && id !== "kai" && !(Gear.TALISMANS[id] && Gear.TALISMANS[id].fish)) return item0(id, N);
    const key = id + N; if (icache[key]) return icache[key];
    const [cv, c] = K.canvas(N, N); c.imageSmoothingEnabled = false;
    if (id === "broth" || id === "kai") {
      // a coconut-shell bowl, the broth steaming in it (amber; the sea-tonic blue-green with a fin showing)
      const s = N / 16, P = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x * s), Math.round(y * s), Math.ceil(w * s), Math.ceil(h * s)); };
      P(2, 8, 12, 1, "#2a160c"); P(1, 9, 14, 3, "#6a4020"); P(2, 12, 12, 2, "#4a2a14"); P(4, 14, 8, 1, "#2a160c"); P(2, 9, 12, 1, "#8a5a30"); P(3, 10, 3, 1, "#a87a48");
      P(3, 8, 10, 1, id === "kai" ? "#3ab8b0" : "#e0a040"); P(4, 8, 4, 1, id === "kai" ? "#8af0e0" : "#ffd27a");
      for (let k = 0; k < 3; k++) P(5 + k * 3, 3 + (k % 2), 1, 3, "rgba(240,240,240,0.55)");
      if (id === "kai") { P(9, 6, 1, 2, "#3a5a70"); P(10, 7, 1, 1, "#3a5a70"); }
    } else {
      // a fish talisman: a bone hook carved as the fish, bound to a cord, its element's colour in the lashing
      const sp = Gear.TALISMANS[id].fish, im = FA.icon(sp, N); c.drawImage(im, 0, 0);
      c.fillStyle = "#e8dcc0"; c.fillRect(Math.round(N * 0.5), 0, 1, Math.round(N * 0.3)); c.fillStyle = Gear.ELEMENTS[Gear.TALISMANS[id].el].col; c.fillRect(Math.round(N * 0.45), Math.round(N * 0.25), 3, 1);
    }
    return (icache[key] = cv);
  };
  if (window.Crafts && Crafts.BREWS) Crafts.BREWS.push(
    { id: "broth", n: 2, name: "Iʻa broth ×2", desc: "Reef fish and uhu boiled down: heals you fully, then mends you a while.", cost: {}, fish: { tropical: 3, uhu: 1 } },
    { id: "kai", n: 2, name: "Lāʻau kai ×2", desc: "ʻAhi and mahimahi with a life shard: heals you fully, then mends you a long while.", cost: { shards: { life: 1 } }, fish: { ahi: 1, mahi: 1 } },
  );

  // ---------------------------------------------------------------- talismans carved from the great fish
  Object.assign(Gear.TALISMANS, {
    t_ahi: { name: "ʻAhi talisman", el: "water", fn: "ahi", fish: "ahi", sub: "Nalu's carving", desc: "A school of tuna of light tears across the ground ahead, three times." },
    t_au: { name: "Aʻu talisman", el: "storm", fn: "au", fish: "au", sub: "Nalu's carving", desc: "A swordfish of light leaps out of the ground and spears through a line of creatures." },
    t_muhee: { name: "Mūheʻe talisman", el: "glow", fn: "muhee", fish: "muhee", sub: "Nalu's carving", desc: "The giant squid's arms burst up round you and crush everything they hold." },
  });
  D.CARVE = [
    { id: "t_ahi", cap: 3, fish: { ahi: 1, tropical: 2 }, cost: { shards: { water: 1 } } },
    { id: "t_au", cap: 3, fish: { au: 1 }, cost: { shells: { cone: 1 }, shards: { storm: 1 } } },
    { id: "t_muhee", cap: 2, fish: { muhee: 1 }, cost: { shells: { helmet: 1 }, shards: { glow: 1 } } },
  ];
  const canPay = (c) => Gear.infinite || (Object.entries(c.shells || {}).every(([k, n]) => S().shells[k] >= n) && Object.entries(c.shards || {}).every(([k, n]) => S().shards[k] >= n));
  const pay = (c) => { if (Gear.infinite) return; for (const [k, n] of Object.entries(c.shells || {})) S().shells[k] -= n; for (const [k, n] of Object.entries(c.shards || {})) S().shards[k] -= n; };

  // ---- the attacks: the fish come back as light and water. Each is built in layers (docs/CREATURE_PROCESS.md 7):
  //   ground (wet sheen, cracks), the body (the real fish's shape from fishart.js, recoloured in a spectral sea ramp,
  //   lit along its back), motion (a wake of foam, streaks), particles (spray drops), light (the glow layer).
  const SEA_R = ["#04162a", "#0c3a5e", "#1a74a0", "#3ab8d8", "#9ae8f4", "#ffffff"], SEA_RGB = SEA_R.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const INK_R = ["#06040a", "#140c1e", "#2a1a3a", "#4a2e62", "#c8a2f2", "#f6eaff"];
  // recolour a buffer by its lightness into the sea ramp, so a fish reads as water shaped like a fish
  function spectral(B, R, boost) {
    const d = B.d; for (let k = 0; k < d.length; k++) { const c = d[k]; if (!(c >>> 24)) continue; const l = (((c & 255) * 0.3 + ((c >>> 8) & 255) * 0.5 + ((c >>> 16) & 255) * 0.2) / 255) * 0.9 + (boost || 0.15), i = clamp(Math.round(l * 5), 1, 5), q = R[i]; d[k] = 0xff000000 | (q[2] << 16) | (q[1] << 8) | q[0]; }
  }
  const later = (dt, fn) => Combat.events.push({ t: Combat.clock + dt, fn });
  const fx = (o) => { const L = Level.cur; if (L) L.fx.push(Object.assign({ t: 0 }, o)); };
  if (window.Crafts && Crafts.WAR) Object.assign(Crafts.WAR, {
    // ʻahi: three waves of a school tearing along a lane ahead, each fish a blast where it passes
    ahi(P, a) {
      for (let w = 0; w < 3; w++) for (let k = 0; k < 6; k++) {
        const off = (Math.random() - 0.5) * 46, dl = w * 0.45 + k * 0.05 + Math.random() * 0.06;
        fx({ kind: "fishahi", x0: P.x - Math.cos(a) * 20, y0: P.y - 6 - Math.sin(a) * 20, a, off, t: -dl, dur: 0.85, sd: w * 7 + k, L: 30 + Math.random() * 8 });
        for (let s = 1; s <= 4; s++) { const d = s * 52; later(dl + (d / 300) * 0.85, () => Combat.blast(P, P.x + Math.cos(a) * d - Math.sin(a) * off, P.y + Math.sin(a) * d * 0.85 + Math.cos(a) * off * 0.6, 20, { dmg: 9, shake: 0.08, stop: 0.01 }, true)); }
      }
      later(0, () => VX.spray(P.x, P.y - 4, 18, SEA_R, { a: a, spread: 1.2, sp: 140 }));
    },
    // aʻu: it bursts up from the ground at your feet, arcs ahead and drives its bill down the line, end to end
    au(P, a) {
      const x0 = P.x + Math.cos(a) * 26, y0 = P.y + Math.sin(a) * 22, x1 = P.x + Math.cos(a) * 250, y1 = P.y + Math.sin(a) * 210;
      fx({ kind: "fishau", x0, y0, x1, y1, a, dur: 1.3 });
      later(0.05, () => { VX.spray(x0, y0, 24, SEA_R, { sp: 160 }); Combat.blast(P, x0, y0, 34, { dmg: 18, shake: 0.3 }, true); });
      for (let k = 0; k <= 8; k++) { const u = k / 8; later(0.55 + u * 0.3, () => Combat.blast(P, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 26, { dmg: 30, shake: 0.18, stop: 0.03 }, true)); }
      later(0.88, () => { VX.spray(x1, y1, 30, SEA_R, { sp: 180 }); Combat.blast(P, x1, y1, 48, { dmg: 40, shake: 0.6, stop: 0.06 }, true); Ambience.sfx && Ambience.sfx("splash"); });
    },
    // mūheʻe: eight arms come up out of a pool of ink round you, rear, and crush in; then again
    muhee(P) {
      fx({ kind: "fishmuhee", x: P.x, y: P.y, dur: 2.2, sd: (Math.random() * 99) | 0 });
      for (let k = 0; k < 2; k++) { later(0.55 + k * 0.85, () => { Combat.blast(P, P.x, P.y - 4, 92, { dmg: 34, shake: 0.5, stop: 0.05 }, true); Ambience.sfx && Ambience.sfx("squelch"); }); later(0.25 + k * 0.85, () => VX.billow && VX.billow(P.x, P.y, 10, "shade", { r: 60, sp: 20, rise: 4 })); }
    },
  });
  const fxHold = {};
  E.FX.fishahi = { draw(ctx, r, ox, oy, t) {
    if (r.t < 0) return; const u = r.t / r.dur, d = -20 + u * 320, ca = Math.cos(r.a), sa = Math.sin(r.a);
    const x = r.x0 + ca * d - sa * r.off, y = r.y0 + sa * d * 0.85 + ca * r.off * 0.6, X = x - ox, Y = y - oy, fade = u > 0.8 ? (1 - u) / 0.2 : Math.min(1, u * 6);
    // the wake: a V of foam spreading behind it on the ground's wet sheen
    for (let k = 2; k < 22; k++) { const bx = X - ca * k * 2, by = Y - sa * k * 1.7, sp = k * 0.45; if (H2(k, r.sd, (t * 20) | 0) > 0.6 * fade + 0.2) continue; ctx.fillStyle = k < 8 ? "#ffffff" : k < 14 ? "#9ae8f4" : "#3ab8d8"; ctx.fillRect(Math.round(bx - sa * sp), Math.round(by + ca * sp * 0.6) + 6, 1, 1); ctx.fillRect(Math.round(bx + sa * sp), Math.round(by - ca * sp * 0.6) + 6, 1, 1); }
    ctx.fillStyle = `rgba(20,90,130,${0.35 * fade})`; ctx.beginPath(); ctx.ellipse(Math.round(X - ca * 6), Math.round(Y + 7), 12, 4, r.a, 0, TAU); ctx.fill();
    // the tuna: its own shape, beating its tail, in water-light
    const Lb = r.L, S2 = Math.ceil(Lb * 2.4), B = RS.buf(fxHold, "ahi" + (r.sd % 6), S2, S2); B.clear();
    FA.topBody(B, FA.spine(S2 / 2 + ca * Lb / 2, S2 / 2 + sa * Lb / 2, r.a, Lb, t * 22 + r.sd, 0.1, { stiff: 0.7 }), FA.S.ahi, { fin: Math.sin(t * 9) });
    spectral(B, SEA_RGB, 0.25); FA.outline(B, 0.25);
    ctx.globalAlpha = 0.85 * fade; B.draw(ctx, X, Y); ctx.globalAlpha = 1;
    if (Math.random() < 0.3 * fade) Combat.addPart({ kind: "ldrop", ramp: SEA_R, x, y, vx: (Math.random() - 0.5) * 40, vy: -40 - Math.random() * 40, g: 320, life: 0.5, size: 1 });
  }, glow(g, r, ox, oy) { if (r.t < 0) return; const u = r.t / r.dur, d = -20 + u * 320; E.lib.glow(g, r.x0 + Math.cos(r.a) * d - ox, r.y0 + Math.sin(r.a) * d * 0.85 - oy, 26, "120,220,255", 0.35 * (1 - u)); } };
  E.FX.fishau = { draw(ctx, r, ox, oy, t) {
    const u = r.t / r.dur, X0 = r.x0 - ox, Y0 = r.y0 - oy, X1 = r.x1 - ox, Y1 = r.y1 - oy, ca = Math.cos(r.a);
    // the ground where it breaks out: cracks and a crown of water
    VX.cracks(ctx, X0, Y0, 24, Math.min(1, u * 4), ["#04121e", "#0c2a40", "#1a5a80", "#3ab8d8"], 13, 7, [120, 220, 255]);
    if (u < 0.5) VX.crown(ctx, X0, Y0, 22, u / 0.5, SEA_R, 2);
    // the flight: up out of the ground (0..0.45), the arc's top, then the dive along the line to its end (0.45..0.68)
    let x, y, h, rot;
    if (u < 0.45) { const v = u / 0.45; x = X0 + (X1 - X0) * v * 0.35; y = Y0 + (Y1 - Y0) * v * 0.35; h = Math.sin(v * Math.PI * 0.5) * 70; rot = -1.1 + v * 0.9; }
    else { const v = Math.min(1, (u - 0.45) / 0.23); x = X0 + (X1 - X0) * (0.35 + 0.65 * v); y = Y0 + (Y1 - Y0) * (0.35 + 0.65 * v); h = 70 * (1 - v * v); rot = -0.2 + v * 0.75; }
    // the furrow it cuts: a scorched groove of foam behind the dive
    if (u > 0.45) { const v = Math.min(1, (u - 0.45) / 0.23), fade = u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1, n = Math.round(60 * v); for (let k = 0; k < n; k++) { const q = (k / 60) * 0.65 + 0.35, gx = X0 + (X1 - X0) * q, gy = Y0 + (Y1 - Y0) * q, w = 2 + Math.sin(k * 0.7) * 0.8; ctx.fillStyle = `rgba(6,24,40,${0.5 * fade})`; ctx.fillRect(Math.round(gx - w), Math.round(gy), Math.round(w * 2), 2); if (H2(k, 5, (t * 12) | 0) > 0.5) { ctx.fillStyle = H2(k, 6, 1) > 0.5 ? "#ffffff" : "#9ae8f4"; ctx.fillRect(Math.round(gx + (H2(k, 7, 1) - 0.5) * 8), Math.round(gy - 1), 1, 1); } } }
    if (u < 0.7) {
      // its body, side-on, in water-light: lit along the back, the bill a white line; a smear of its passage
      const im = FA.side("au", 60), fl = ca < 0;
      VX.smear(ctx, x, y - h, 14, 30, (fl ? Math.PI : 0) + rot * (fl ? -1 : 1) + Math.PI - 0.4, (fl ? Math.PI : 0) + rot * (fl ? -1 : 1) + Math.PI + 0.4, SEA_R, 0.4);
      const tint = spectralImg(im);
      ctx.save(); ctx.translate(Math.round(x), Math.round(y - h)); if (fl) ctx.scale(-1, 1); ctx.rotate(rot); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 0.92; ctx.drawImage(tint, -tint.ox - tint.L / 2, -tint.oy); ctx.restore(); ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(4,20,34,0.35)`; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y + 4), 16 - h * 0.12, 3, 0, 0, TAU); ctx.fill();
    }
    // the end of the line: the impact
    if (u > 0.68) { const v = (u - 0.68) / 0.32; VX.shock(ctx, X1, Y1, 56, v, ["#04121e", "#1a5a80", "#9ae8f4", "#ffffff"], 5, 0.55); VX.cracks(ctx, X1, Y1, 34, Math.min(1, v * 3), ["#04121e", "#0c2a40", "#1a5a80", "#3ab8d8"], 17, 9, [120, 220, 255]); if (v < 0.6) VX.crown(ctx, X1, Y1, 30, v / 0.6, SEA_R, 4); }
  }, glow(g, r, ox, oy) { const u = r.t / r.dur; E.lib.glow(g, (u < 0.6 ? r.x0 + (r.x1 - r.x0) * u : r.x1) - ox, (u < 0.6 ? r.y0 + (r.y1 - r.y0) * u : r.y1) - oy - 20, 50, "140,230,255", 0.5 * (1 - u * 0.6)); } };
  const specC = new Map();
  function spectralImg(im) {
    let c = specC.get(im); if (c) return c;
    const [cv, x] = K.canvas(im.width, im.height); x.drawImage(im, 0, 0); const id = x.getImageData(0, 0, im.width, im.height), d = new Uint32Array(id.data.buffer);
    spectral({ d }, SEA_RGB, 0.12); x.putImageData(id, 0, 0); cv.ox = im.ox; cv.oy = im.oy; cv.L = im.L; specC.set(im, cv); return cv;
  }
  // the squid's arms: eight tapered, curling, sucker-lined arms rising round you out of an ink pool, rearing back,
  // then slamming in; the ink spreads and thins
  E.FX.fishmuhee = { draw(ctx, r, ox, oy, t) {
    const u = r.t / r.dur, X = r.x - ox, Y = r.y - oy;
    // the ink pool, under everything: dithered, spreading in lobes, thinning
    const R0 = 30 + Math.min(1, u * 3) * 60, fade = u > 0.75 ? (1 - u) / 0.25 : 1;
    for (let yy = -R0 * 0.5; yy <= R0 * 0.5; yy += 2) for (let xx = -R0; xx <= R0; xx += 2) { const q = Math.hypot(xx / R0, yy / (R0 * 0.5)) + K.noise((xx + r.sd) / 14, yy / 10) * 0.3; if (q > 1) continue; if (PAL.bayer((xx + 99) | 0, (yy + 99) | 0) > fade * (1.1 - q * 0.5)) continue; ctx.fillStyle = q > 0.85 ? INK_R[2] : q > 0.6 ? INK_R[1] : INK_R[0]; ctx.fillRect(Math.round(X + xx), Math.round(Y + yy), 2, 2); }
    VX.cracks(ctx, X, Y, 70, Math.min(1, u * 2), INK_R.slice(0, 4), r.sd, 10, [200, 140, 255]);
    // the arms: each a chain of points from its root, rising (0..0.25), rearing (..0.4), slamming in (0.4..0.5), again
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * TAU + r.sd, rx = X + Math.cos(ang) * 58, ry = Y + Math.sin(ang) * 30, cyc = (u * 2.2 + k * 0.03) % 1.1, rise = Math.min(1, cyc / 0.25), rear = cyc < 0.4 ? Math.min(1, (cyc - 0.25) / 0.15) : 0, slam = cyc >= 0.4 && cyc < 0.55 ? (cyc - 0.4) / 0.15 : cyc >= 0.55 ? 1 : 0;
      const len = 46 * rise * fade, n = 16; if (len < 2) continue;
      let px = rx, py = ry, dir = -Math.PI / 2 + Math.cos(ang) * 0.3 * (1 + rear) - Math.cos(ang) * slam * 1.8;
      for (let j = 0; j < n; j++) {
        const w = 5 * (1 - j / n) + 1, seg = len / n; dir += Math.sin(t * 4 + k + j * 0.4) * 0.05 + Math.cos(ang) * 0.02 * (1 + rear) - Math.cos(ang) * slam * 0.14 * (j / n);
        const nx = px + Math.cos(dir) * seg, ny = py + Math.sin(dir) * seg, sub = Math.max(1, Math.ceil(seg));
        // filled solid along its length: the lit edge toward the top-left, the shadow side dark, a rim of outline
        for (let s2 = 0; s2 < sub; s2++) { const cx2 = px + (nx - px) * s2 / sub, cy2 = py + (ny - py) * s2 / sub; for (let q = -w - 1; q <= w + 1; q++) { const sx = cx2 - Math.sin(dir) * q, sy = cy2 + Math.cos(dir) * q * 0.9, lit = q / w; ctx.fillStyle = Math.abs(q) > w ? "#1a0406" : lit < -0.5 ? "#e88a6a" : lit < 0.1 ? "#b8382a" : lit < 0.6 ? "#7a1a18" : "#3a0808"; ctx.fillRect(Math.round(sx), Math.round(sy), 1, 1); } }
        if (j % 2 === 0 && j < n - 2) { ctx.fillStyle = "#f4d0c0"; ctx.fillRect(Math.round(nx + Math.sin(dir) * (w - 1)), Math.round(ny - Math.cos(dir) * (w - 1) * 0.9), 1, 1); }
        px = nx; py = ny;
      }
      // where it slams: a ring and spray of ink
      if (slam > 0 && slam < 1) { VX.shock(ctx, px, py, 18, slam, INK_R.slice(0, 4), k, 0.5); }
    }
  }, glow(g, r, ox, oy) { E.lib.glow(g, r.x - ox, r.y - oy, 90, "170,110,230", 0.35 * (1 - r.t / r.dur)); } };

  // ---------------------------------------------------------------- Nalu: arriving, talking, his panel
  // he comes the first time you're home after the landing is finished
  D.update = function (dt, t, scene) {
    hookKills();
    if (D.built() && !Gear.flag("fisherFree") && Gear.flag("dockSeen") && scene === "island" && window.Village && !Village.away) { Gear.setFlag("fisherFree"); Village.rebuildGrid && Village.rebuildGrid(); G() && G().banner && G().banner("A CANOE AT THE LANDING", "Someone has come to fish from the new pier"); }
    if (scene !== "island") { if (D.built() && !Gear.flag("dockSeen")) Gear.setFlag("dockSeen"); return; }
    if (D.built() && !Gear.flag("dockBuilt")) { Gear.setFlag("dockBuilt"); Village.rebuildGrid && Village.rebuildGrid(); }
    for (let i = 0; i < 4; i++) stepPond(i, dt, t);
    const X = ext(); if (X.newGrown && X.newGrown.length && D.here() && G() && G().banner) { const sp = X.newGrown.shift(); G().banner("THE PONDS", `Your ${sp === "tropical" ? "reef fish are" : (POND_NAME[sp] || sp) + " is"} grown`); Gear.addShell(Gear.randomShell(sp === "whaleshark" || sp === "oarfish" ? 2 : 1)); }
  };
  const POND_NAME = { tropical: "school of reef fish", ray: "eagle ray", shark: "reef shark", jelly: "moon jellies", oarfish: "oarfish", whaleshark: "whale shark" };
  D.POND_NAME = POND_NAME;
  // what he says: the first time, who he is and the rod; after, a word or two
  const lines0 = Story.lines;
  Story.lines = function (who) {
    if (who !== "fisher") return lines0(who);
    if (!Gear.flag("fisherMet")) { ext().rod = 1; Gear.setFlag("fisherMet"); D._justMet = 1; return INTRO; }
    const L = [["Tide's coming in. They'll bite."], ["You want the T. Fish don't come up the beach for you."], ["Mm. Sit a while, or fish. Either."], ["My father fished off a landing like this one. Same beach. Better knees."], ["Clam for uhu. A shard for trouble."]];
    return L[(Math.random() * L.length) | 0];
  };
  const INTRO = [
      "Kawika said there was a landing here again. He didn't say it was any good.",
      "...It's good. Pono sets a straight piling.",
      "I'm Nalu. I fished off this beach before any of it burned.",
      "Here. The short rod. Mine's the long one, don't touch it.",
      "Shells will do for bait. A clam for the reef fish. If you want something that pulls back, put a shard on the hook.",
      "And whatever falls out of those creatures out there, eggs, roe, bring it here. The ponds are empty.",
  ];
  const iconFish = (k) => (s, x, y, u) => { s.imageSmoothingEnabled = false; s.drawImage(FA.icon(k === "tropical" ? "tang" : k, 16), x * u, y * u, 14 * u, 14 * u); };
  const iconEgg = (k) => (s, x, y, u) => { s.imageSmoothingEnabled = false; s.drawImage(eggArt(k), x * u, y * u, 14 * u, 14 * u); };
  const fishCost = (f) => Object.entries(f).map(([k, n]) => ({ kind: "fish", k, n, have: Gear.infinite ? 99 : ext().fish[k] || 0 }));
  D.ui = function () {
    if (D._justMet) { D._justMet = 0; return; }
    const X = ext();
    UI.show({
      title: "NALU'S LANDING", sub: () => (X.meal ? `Eaten: ${D.FISH[X.meal].name} (${mealText(D.FISH[X.meal].eat)}) for the next land` : "Fish off the end of the pier: stand on the T and press E"),
      tabs: [
        { name: "Creel", empty: "Nothing caught yet. Go and stand at the end of the pier.", rows: () => D.ORDER.filter((k) => X.fish[k] > 0).map((k) => {
          const F = D.FISH[k], L = X.log[k];
          return { name: `${F.name}${F.en ? " (" + F.en + ")" : ""} ×${X.fish[k]}`, desc: (F.eat ? `Cook it and eat: ${mealText(F.eat)} for the next land. ` : "Too small to eat alone: for Lehua's broth and Nalu's carving. ") + (L && L.best ? `Biggest: ${L.best} cm.` : ""), short: F.desc, icon: iconFish(k), status: F.eat ? "eat" : "",
            act: () => { if (!F.eat) return "Lehua boils these into broth."; if (X.meal) return "You've eaten. Come home from a land first."; X.fish[k]--; X.meal = k; Gear.changed(); Ambience.sfx && Ambience.sfx("berry"); return `Grilled over the fire. ${mealText(F.eat)} for the next land.`; } };
        }) },
        { name: "Ponds", rows: () => X.ponds.map((p, i) => {
          const nm = i === 3 ? "The great pond" : "Pond " + (i + 1);
          if (!p) return { name: nm + ": empty", desc: i === 3 ? "Big enough for a whale shark, or anything else." : "Set an egg in it from the Eggs tab.", icon: iconEgg("tropical"), dim: true };
          const what = POND_NAME[p.sp], st = p.stage === 0 ? "an egg, waiting to hatch" : p.stage === 1 ? "young, still growing" : p.sp === "tropical" ? `a school of ${p.n}` : "grown";
          return { name: `${nm}: ${what}`, desc: `${st}.` + (p.sp === "tropical" && p.stage === 2 ? " E: take all but three for the creel." : " Hold on, it's yours to keep."), icon: iconEgg(p.sp), status: p.sp === "tropical" && p.stage === 2 && p.n > 3 ? "take" : "",
            act: () => (p.sp === "tropical" && p.stage === 2 ? D.harvest(i) : "It's happy where it is.") };
        }) },
        { name: "Eggs", empty: "No eggs. The creatures out in the lands drop them now and then.", rows: () => D.EGG_ORDER.filter((k) => X.eggs[k] > 0 || (Gear.infinite && k)).map((k) => ({ name: `${D.EGGS[k].name} ×${X.eggs[k] || 0}`, desc: D.EGGS[k].desc, icon: iconEgg(k), status: "set", act: () => D.stock(k) })) },
        { name: "Carve", rows: () => D.CARVE.map((w) => {
          const Tm = Gear.TALISMANS[w.id], have = S().items[w.id] || 0, full = have >= w.cap, ok = D.hasFish(w.fish) && canPay(w.cost);
          return { name: Tm.name, desc: Tm.desc + " One use (T).", short: `You carry ${have}/${w.cap}`, icon: (s, x, y, u) => s.drawImage(ItemArt.item(w.id, 16), x * u, y * u, 14 * u, 14 * u), cost: fishCost(w.fish).concat(UI.costOf(null, w.cost.shells, w.cost.shards ? Object.keys(w.cost.shards) : null)), status: full ? "FULL" : ok ? "" : "NEED MORE", dim: full || !ok,
            act: () => { if (full) return "You can't carry more."; if (!ok) return "Not enough."; D.payFish(w.fish); pay(w.cost); S().items[w.id] = have + 1; S().pick = w.id; Gear.changed(); Ambience.sfx && Ambience.sfx("stone"); return "Carved."; } };
        }) },
      ],
      note: () => (X.rod ? "Bait: shells for the reef and the open water; a shard for the legends" : ""),
    });
  };
  // fish and eggs in the panels' cost lists and icons
  const uicon0 = UI.icon;
  UI.icon = function (s, kind, k, x, y, u) { if (kind === "fish") { s.imageSmoothingEnabled = false; s.drawImage(FA.icon(k === "tropical" ? "tang" : k, 16), x * u, y * u, 12 * u, 12 * u); return; } if (kind === "egg") { s.imageSmoothingEnabled = false; s.drawImage(eggArt(k), x * u, y * u, 12 * u, 12 * u); return; } return uicon0(s, kind, k, x, y, u); };
  Trades.extra.fisher = () => D.ui();

  // ---------------------------------------------------------------- Kawika's beachcombing (the whale shark's egg)
  if (window.Crafts && Crafts.EXPED) {
    Crafts.EXPED.beach = { name: "Beachcomb", left: 1, cost: { clam: 2, auger: 1 }, need: () => D.built(), desc: "The far beaches, where the current piles things up: driftwood, rope and thatch for Pono, and whatever else the tide left." };
    Crafts.COLLECT.beach = (got) => {
      for (const [k, n] of Object.entries({ wood: 4, rope: 2, thatch: 3 })) { Gear.addMat(k, n); got.push(`${n} ${Village.MATS[k].name}`); }
      const X = ext(); if (!X.beachEgg || Math.random() < 0.35) { X.beachEgg = 1; X.eggs.whaleshark = (X.eggs.whaleshark || 0) + 1; got.push("and an egg case as long as my arm. Nalu will know"); }
    };
  }

  // ---------------------------------------------------------------- the inventory: the creel and the eggs
  D.drawInv = function (s, x, y, w, u, T2) {
    const X = ext(), fish = D.ORDER.filter((k) => X.fish[k] > 0), eggs = D.EGG_ORDER.filter((k) => X.eggs[k] > 0); if (!fish.length && !eggs.length) return;
    T2("CREEL", x, y, 6, "#a89880"); let ix = x + 30;
    for (const k of fish) { if (ix > x + w - 26) break; s.imageSmoothingEnabled = false; s.drawImage(FA.icon(k === "tropical" ? "tang" : k, 16), ix * u, (y - 3) * u, 14 * u, 14 * u); T2(String(X.fish[k]), ix + 14, y + 2, 5, "#fff6dc"); ix += 24; }
    for (const k of eggs) { if (ix > x + w - 26) break; s.drawImage(eggArt(k), ix * u, (y - 3) * u, 13 * u, 13 * u); T2(String(X.eggs[k]), ix + 13, y + 2, 5, "#9ae8f0"); ix += 22; }
  };

  // ================================================================ the art
  // ---- eggs (16x16): roe, a shark's purse, a ray's case, a polyp, a pearl, a whale shark's case
  const eggC = {};
  function eggArt(k) {
    if (eggC[k]) return eggC[k];
    const [cv, c] = K.canvas(16, 16), img = c.createImageData(16, 16), d = new Uint32Array(img.data.buffer), put = (x, y, col) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < 16 && y < 16) d[y * 16 + x] = RS.pk(col); };
    if (k === "tropical") {
      const pts = [[5, 9], [8, 8], [11, 9], [6, 12], [9, 11], [12, 12], [7, 14], [10, 14], [4, 12]];
      for (const [x, y] of pts) { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i * i + j * j < 2) put(x + i, y + j, [230, 200, 150]); put(x, y, [250, 160, 70]); put(x - 1, y - 1, [255, 250, 230]); }
    } else if (k === "shark" || k === "ray" || k === "whaleshark") {
      const big = k === "whaleshark", W2 = big ? 5 : 4, top = big ? 3 : 4, bot = big ? 13 : 12, col = k === "ray" ? [[20, 18, 16], [50, 42, 32], [80, 68, 50]] : big ? [[90, 54, 20], [160, 110, 40], [220, 170, 80]] : [[40, 30, 18], [90, 66, 34], [130, 100, 56]];
      for (let y = top; y <= bot; y++) { const w = W2 * Math.sin(((y - top) / (bot - top)) * Math.PI * 0.9 + 0.15); for (let x = -w; x <= w; x++) put(8 + x, y, col[x < -w * 0.3 ? 2 : x > w * 0.5 ? 0 : 1]); }
      if (big) { put(8, 8, [60, 30, 10]); put(9, 9, [60, 30, 10]); put(7, 7, [240, 200, 120]); }
      // the horns or tendrils at its corners
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { let x = 8 + sx * (W2 - 1), y = sy < 0 ? top : bot; for (let i = 0; i < 4; i++) { x += sx * (k === "shark" ? 0.6 : 0.8); y += sy * (k === "shark" ? 0.6 + (i > 1 ? -0.9 : 0) : 0.9); put(x, y, col[1]); } }
    } else if (k === "jelly") {
      for (let y = 11; y <= 14; y++) for (let x = 4; x <= 12; x++) if (((x - 8) / 4.5) ** 2 + ((y - 13) / 2) ** 2 < 1) put(x, y, y < 12 ? [150, 146, 140] : [104, 100, 96]);
      for (let y = 5; y <= 11; y++) { const w = 1 + (11 - y) * 0.45; for (let x = -w; x <= w; x++) put(8 + x, y, Math.abs(x) > w - 1 ? [200, 170, 230] : [236, 220, 250]); }
      put(7, 6, [255, 255, 255]); for (const x of [5, 8, 11]) put(x, 4 + (x % 2), [210, 150, 230]);
    } else if (k === "oarfish") {
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const q = (x * x + y * y) / 25; if (q > 1) continue; put(8 + x, 9 + y, q < 0.2 ? [255, 250, 220] : q < 0.5 ? [250, 200, 180] : q < 0.8 ? [220, 150, 160] : [150, 90, 120]); }
      put(6, 7, [255, 255, 255]); put(7, 6, [255, 255, 255]); put(9, 10, [240, 60, 60]); put(10, 10, [240, 60, 60]);
    }
    // a dark tint round it
    const src = new Uint32Array(d); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const i = y * 16 + x; if (src[i] >>> 24) continue; const n = (y > 0 && src[i - 16]) || (y < 15 && src[i + 16]) || (x > 0 && src[i - 1]) || (x < 15 && src[i + 1]); if (n) d[i] = 0xff000000 | (Math.round(((n >>> 16) & 255) * 0.3) << 16) | (Math.round(((n >>> 8) & 255) * 0.3) << 8) | Math.round((n & 255) * 0.3); }
    c.putImageData(img, 0, 0); return (eggC[k] = cv);
  }
  D.eggArt = eggArt;

  // ---- the pier
  const KOA = [[40, 24, 16], [72, 44, 28], [104, 68, 42], [140, 98, 62], [176, 134, 90]];
  const BAS = [[20, 20, 24], [48, 46, 52], [74, 70, 76], [104, 98, 102], [140, 132, 128]];
  let pierC = null;
  function bakePier() {
    if (pierC) return pierC;
    const x0 = D.HEAD.x0 - 6, y0 = D.PIER.y0 - 10, W = Math.ceil(D.HEAD.x1 - D.HEAD.x0 + 12), Hh = Math.ceil(D.PIER.y1 - y0 + 14);
    const [cv, c] = K.canvas(W, Hh), img = c.createImageData(W, Hh), d = new Uint32Array(img.data.buffer);
    const put = (x, y, col, a) => { x = Math.round(x - x0); y = Math.round(y - y0); if (x < 0 || y < 0 || x >= W || y >= Hh) return; d[y * W + x] = a === undefined ? RS.pk(col) : (Math.round(a * 255) << 24) | (RS.pk(col) & 0xffffff); };
    const deck = (X, Y) => {
      // planks across the walk, 4px each, a dark gap between, grain, nail heads near the edges, wear in the middle
      const row = Math.floor((Y - y0) / 4), r = (Y - y0) % 4, var0 = H2(row, 3, 9);
      if (r === 3) return [24, 40, 46];                                                   // the gap: water's dark beneath
      let l = 0.55 + (var0 - 0.5) * 0.3 + (r === 0 ? 0.18 : 0) - (r === 2 ? 0.08 : 0);
      if (H2(X >> 3, row, 5) > 0.86) l -= 0.15;                                            // a darker board end
      if (K.noise(X / 9, row * 3.1) > 0.7) l += 0.08;                                     // worn pale where feet go
      return KOA[clamp(Math.round(l * 4 + BL(X, Y) * 0.6), 0, 4)];
    };
    const inWalk = (X, Y) => Math.abs(X - D.PIER.x) < D.PIER.hw && Y >= D.PIER.y0 && Y < D.PIER.y1, inHead = (X, Y) => X >= D.HEAD.x0 && X < D.HEAD.x1 && Y >= D.HEAD.y0 && Y < D.HEAD.y1;
    for (let Y = y0; Y < y0 + Hh; Y++) for (let X = x0; X < x0 + W; X++) {
      if (inWalk(X, Y) || inHead(X, Y)) {
        let col = deck(X, Y);
        const edge = (inHead(X, Y) ? Math.min(X - D.HEAD.x0, D.HEAD.x1 - 1 - X) : D.PIER.hw - 1 - Math.abs(X - D.PIER.x));
        if (edge < 2 && !(inWalk(X, Y) && inHead(X, Y))) col = edge < 1 ? KOA[1] : KOA[3];          // the stringers along the edges
        if (edge === 3 && (Y - y0) % 4 === 1) col = [30, 24, 22];                                      // a nail head
        put(X, Y, col);
      } else if ((inWalk(X, Y - 5) && !inWalk(X, Y) && !inHead(X, Y) && Y >= D.PIER.y1) || (inHead(X, Y - 5) && !inHead(X, Y))) {
        // the deck's front face where it ends over the water, and its shadow under
        const dy = inHead(X, Y - 5) ? Y - D.HEAD.y1 : Y - D.PIER.y1; put(X, Y, dy < 2 ? KOA[2] : dy < 4 ? KOA[1] : [10, 30, 40], dy < 4 ? undefined : 0.4);
      } else if ((inWalk(X - 3, Y - 3) || inHead(X - 3, Y - 3)) && Y > D.PIER.y0 + 30) put(X, Y, [6, 26, 40], 0.32);   // its shadow on the water
    }
    // pilings: pairs along the walk, at the T's corners; each a round post, its top cut, rope lashing
    const piles = []; for (let Y = D.PIER.y0 + 26; Y < D.HEAD.y0; Y += 40) piles.push([D.PIER.x - D.PIER.hw - 1, Y], [D.PIER.x + D.PIER.hw, Y]);
    piles.push([D.HEAD.x0 - 1, D.HEAD.y0 + 4], [D.HEAD.x1, D.HEAD.y0 + 4], [D.HEAD.x0 - 1, D.HEAD.y1 - 2], [D.HEAD.x1, D.HEAD.y1 - 2]);
    for (const [px, py] of piles) for (let yy = -6; yy <= 4; yy++) for (let xx = -3; xx <= 3; xx++) { if (xx * xx + (yy > -5 ? 0 : (yy + 5) * (yy + 5) * 4) > 10) continue; const top = yy < -3; put(px + xx, py + yy, top ? (xx < 0 ? [190, 160, 120] : [150, 120, 84]) : yy === 0 || yy === 1 ? [214, 196, 150] : KOA[clamp(2 - (xx > 0 ? 1 : 0) + (xx < -1 ? 1 : 0), 0, 4)]); }
    c.putImageData(img, 0, 0); pierC = { cv, x0, y0, piles }; return pierC;
  }
  // a building going up: planks appear from the shore outward
  // drawn in bands across, each sorted by its own top, so whoever stands on the deck is drawn over it
  const BAND = 24;
  function drawPier(ctx, ox, oy, t, sy) {
    const P = bakePier(), up = Village.raising.dock, lim = up !== undefined ? Math.round(P.cv.height * up) : P.cv.height, h = Math.min(BAND, lim - sy);
    if (h <= 0) return;
    ctx.drawImage(P.cv, 0, sy, P.cv.width, h, Math.round(P.x0 - ox), Math.round(P.y0 + sy - oy), P.cv.width, h);
    // the water rings round each piling
    for (const [px, py] of P.piles) { if (py - P.y0 < sy || py - P.y0 >= sy + BAND || py - P.y0 > lim) continue; const u = (t * 0.5 + H2(px, py, 1)) % 1; ctx.fillStyle = `rgba(220,250,255,${0.35 * (1 - u)})`; const r = 4 + u * 5; ctx.fillRect(Math.round(px - r - ox), Math.round(py + 5 - oy), Math.round(r * 2), 1); }
  }
  // the old landing, before the project: stumps in a line, a hull turned over
  function drawRuin(ctx, ox, oy, t) {
    for (let k = 0; k < 6; k++) { const x = D.PIER.x + (k % 2 ? 14 : -15) + Math.round(H2(k, 2, 3) * 3), y = D.PIER.y0 + 30 + k * 28, h = 3 + Math.round(H2(k, 5, 3) * 5); for (let yy = -h; yy <= 0; yy++) for (let xx = -2; xx <= 2; xx++) { ctx.fillStyle = yy === -h ? "#6a5a40" : xx < 0 ? "#4a3a28" : "#2e2418"; ctx.fillRect(Math.round(x + xx - ox), Math.round(y + yy - oy), 1, 1); } const u = (t * 0.5 + k * 0.3) % 1; ctx.fillStyle = `rgba(220,250,255,${0.3 * (1 - u)})`; ctx.fillRect(Math.round(x - 3 - u * 4 - ox), Math.round(y + 1 - oy), Math.round(6 + u * 8), 1); }
  }
  // ---- the outrigger canoe on the sand, and the net drying on its rack
  let canoeC = null;
  function bakeCanoe(over) {
    const W = 70, Hh = 34, [cv, c] = K.canvas(W, Hh), img = c.createImageData(W, Hh), d = new Uint32Array(img.data.buffer), put = (x, y, col) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < Hh) d[y * W + x] = RS.pk(col); };
    const HULL = over ? [[30, 24, 20], [54, 42, 34], [74, 60, 48], [92, 78, 64]] : [[50, 18, 12], [100, 40, 24], [150, 70, 40], [190, 110, 66]];
    // the hull: long, pointed both ends, seen from above at a slant; gunwales lit; the inside dark (turned over: the keel)
    for (let x = 4; x < 62; x++) { const s = (x - 4) / 58, w = 6 * Math.sin(Math.PI * s) ** 0.7; for (let y = -w; y <= w; y++) { const v = y / (w || 1), cy = 20 - (x - 33) * 0.08; let col; if (!over && Math.abs(v) < 0.6 && s > 0.08 && s < 0.92) col = Math.abs(v) < 0.3 ? [30, 14, 10] : HULL[0]; else col = HULL[clamp(Math.round(2.2 - v * 1.2 + BL(x, y) * 0.6), 0, 3)]; if (over && Math.abs(v) < 0.15) col = HULL[3]; put(x, cy + y, col); } }
    if (!over) {
      // the ʻiako booms out to the ama float, lashed
      for (const bx of [22, 42]) { for (let y = 8; y < 20; y++) put(bx + (20 - y) * 0.3, y, y % 4 === 0 ? [214, 196, 150] : [130, 96, 60]); }
      for (let x = 14; x < 52; x++) { const w = 2 * Math.sin(Math.PI * (x - 14) / 38) ** 0.6, cy = 6 - (x - 33) * 0.04; for (let y = -w; y <= w; y++) put(x, cy + y, y < 0 ? [176, 140, 96] : [120, 90, 56]); }
      for (let k = 0; k < 2; k++) put(30 + k * 6, 20, [200, 190, 150]);
    }
    c.putImageData(img, 0, 0); return cv;
  }
  function drawRack(ctx, ox, oy, t) {
    const x = D.RACK.x - ox, y = D.RACK.y - oy, w = K.W ? K.W.x : 0.3;
    for (const px of [-20, 20]) { ctx.fillStyle = "#3a2214"; ctx.fillRect(Math.round(x + px - 1), Math.round(y - 22), 3, 23); ctx.fillStyle = "#8a5a30"; ctx.fillRect(Math.round(x + px), Math.round(y - 22), 1, 23); }
    ctx.fillStyle = "#6a4422"; ctx.fillRect(Math.round(x - 21), Math.round(y - 22), 43, 2);
    // the net: a mesh hanging in a sag, swaying in the wind, a few floats along its top
    for (let yy = 0; yy < 16; yy++) for (let xx = -19; xx <= 19; xx++) {
      const sag = Math.sin((xx + 19) / 38 * Math.PI) * 3, sway = Math.sin(t * 1.6 + xx * 0.1) * w * yy * 0.12, px = x + xx + sway, py = y - 20 + yy + sag * (yy / 16);
      if (((xx + yy) % 3 === 0 || (xx - yy + 99) % 3 === 0) && yy < 14 - Math.abs(xx) * 0.08) { ctx.fillStyle = yy < 2 ? "#d8c890" : "rgba(200,186,140,0.8)"; ctx.fillRect(Math.round(px), Math.round(py), 1, 1); }
    }
    for (let k = -2; k <= 2; k++) { ctx.fillStyle = "#c86a3a"; ctx.fillRect(Math.round(x + k * 8 - 1), Math.round(y - 20), 3, 2); }
    // baskets (hīnaʻi) by the rack
    for (const [bx, by] of [[30, 2], [36, -2]]) { for (let yy = -6; yy <= 0; yy++) { const ww = 4 - Math.abs(yy + 3) * 0.3; ctx.fillStyle = (yy + bx) % 2 ? "#c8a060" : "#9a7440"; ctx.fillRect(Math.round(x + bx - ww), Math.round(y + by + yy), Math.round(ww * 2), 1); } }
  }
  // ---- the ponds: a ring of basalt, the floor showing pale through the shallows, the grate
  const pondC = {};
  function bakePond(i) {
    if (pondC[i]) return pondC[i];
    const P = D.PONDS[i], W = Math.ceil(P.rx * 2 + 20), Hh = Math.ceil(P.ry * 2 + 24), cx = W / 2, cy = P.ry + 10;
    const [cv, c] = K.canvas(W, Hh), img = c.createImageData(W, Hh), d = new Uint32Array(img.data.buffer);
    const put = (x, y, col, a) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= Hh) return; d[y * W + x] = ((a === undefined ? 255 : Math.round(a * 255)) << 24) | (RS.pk(col) & 0xffffff); };
    const th = 5;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const dx = (x - cx) / P.rx, dy = (y - cy) / P.ry, q = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), gate = Math.abs(ang - Math.PI / 2) < (P.great ? 0.12 : 0.18);
      const rIn = 1 - th / Math.min(P.rx, P.ry) * 0.9;
      if (q < rIn) {
        // the floor: pale sand and a few dark stones, seen through the water (translucent)
        const n = K.noise(x / 7 + i * 5, y / 7), st = H2(x >> 2, y >> 2, 31 + i) > 0.93;
        put(x, y, st ? [60, 70, 70] : n > 0.6 ? [200, 196, 160] : [170, 176, 150], st ? 0.35 : 0.16 + (1 - q) * 0.06);
      } else if (q < 1 && !gate) {
        // the wall's top: stones fitted together, each lit from the top-left
        // stones of a few sizes, fitted; a dark joint between them; each one rounded (lit at its top-left)
        const a2 = ang * (P.rx + P.ry) / 2, row = (q - rIn) / (1 - rIn) < 0.5 ? 0 : 1, sz = 4 + Math.floor(H2(Math.floor(a2 / 5), row, i) * 3), off = row * 2.5, cell = Math.floor((a2 + off) / sz), v = H2(cell, i + row * 13, 7), fr = (((a2 + off) % sz) + sz) % sz / sz, edge = fr < 0.18;
        const across = ((q - rIn) / (1 - rIn) * 2) % 1, l = 0.62 + (v - 0.5) * 0.45 - (fr - 0.5) * 0.3 - (across - 0.5) * 0.35 - dy * 0.1;
        put(x, y, edge || (across > 0.88 && row === 0) ? BAS[0] : BAS[clamp(Math.round(l * 4 + BL(x, y) * 0.6 - 0.2), 1, 4)]);
      } else if (q < 1 && gate) {
        // the mākāhā: a grate of lashed sticks across the gap
        put(x, y, (x % 3 === 0) ? [110, 76, 44] : (y % 4 === 0) ? [150, 110, 64] : [20, 50, 60], (x % 3 === 0) || (y % 4 === 0) ? 1 : 0.3);
      }
      // the wall's outer face below its south half (it stands out of the water there)
      if (q >= 1 && dy > 0) { const q2 = Math.hypot(dx, (y - 4 - cy) / P.ry); if (q2 < 1 && !gate) put(x, y, H2(Math.floor(ang * 20), (y >> 2), 4) > 0.5 ? BAS[1] : BAS[0]); else if (Math.hypot(dx, (y - 6 - cy) / P.ry) < 1 && !gate) put(x, y, [230, 250, 255], 0.35); }
    }
    c.putImageData(img, 0, 0); return (pondC[i] = { cv, ox: cx, oy: cy });
  }

  // ---- the pond creatures: each species animated after the real animal
  const crs = [[], [], [], []], keys = ["", "", "", ""];
  function pondCreatures(i) {
    const X = ext(), p = X.ponds[i], key = p ? p.sp + p.stage + ":" + p.n : ""; if (keys[i] === key) return crs[i];
    keys[i] = key; const P = D.PONDS[i], list = [];
    if (p && p.stage > 0) {
      const sc = p.stage === 1 ? 0.55 : 1, n = p.sp === "tropical" ? p.n : p.sp === "jelly" ? 4 : 1, rnd = K.rng(p.seed || 1);
      for (let k = 0; k < n; k++) {
        const L = { tropical: 11, ray: 26, shark: 46, jelly: 9, oarfish: 78, whaleshark: 120 }[p.sp] * sc * (p.sp === "tropical" ? 0.8 + rnd() * 0.4 : 1);
        list.push({ seedA: rnd() * TAU, sp: p.sp, x: (rnd() - 0.5) * P.rx, y: (rnd() - 0.5) * P.ry, a: rnd() * TAU, L, ph: rnd() * TAU, tx: 0, ty: 0, v: p.sp === "tropical" ? FA.TROPICAL[(rnd() * 5) | 0] : null, spd: { tropical: 26, ray: 14, shark: 20, jelly: 3, oarfish: 9, whaleshark: 8 }[p.sp] * (p.stage === 1 ? 0.8 : 1), hold: {} });
      }
    }
    crs[i] = list; return list;
  }
  function stepPond(i, dt, t) {
    const P = D.PONDS[i], L = pondCreatures(i), sch = L.length && L[0].sp === "tropical";
    // a school keeps together: each heads for a shared point that wanders, with a little of its own
    if (sch) { P.sx = P.sx || 0; P.sy = P.sy || 0; if (!P.st || t > P.st) { P.st = t + 2 + Math.random() * 3; P.gx = (Math.random() - 0.5) * P.rx * 1.2; P.gy = (Math.random() - 0.5) * P.ry * 1.1; } P.sx += ((P.gx || 0) - P.sx) * dt * 0.8; P.sy += ((P.gy || 0) - P.sy) * dt * 0.8; }
    for (const c of L) {
      if (sch) { c.tx = P.sx + Math.cos(c.seedA + t * 0.5) * 20; c.ty = P.sy + Math.sin(c.seedA * 1.3 + t * 0.6) * 11; }
      else if (Math.hypot(c.tx - c.x, c.ty - c.y) < 8 || !c.tset) { c.tset = 1; const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 0.7; c.tx = Math.cos(a) * P.rx * r; c.ty = Math.sin(a) * P.ry * r; }
      if (c.sp === "jelly") { c.x += (c.tx - c.x) * dt * 0.06 + Math.sin(t * 0.3 + c.ph) * dt * 2; c.y += (c.ty - c.y) * dt * 0.06; c.ph += dt * 1.8; continue; }
      // big bodies turn wide: the whale shark and the oarfish only slowly
      const want = Math.atan2(c.ty - c.y, c.tx - c.x), turn = (c.sp === "whaleshark" || c.sp === "oarfish" ? 0.5 : c.sp === "tropical" ? 4 : 1.4) * dt;
      let da = Math.atan2(Math.sin(want - c.a), Math.cos(want - c.a)); c.a += clamp(da, -turn, turn);
      // keep inside the wall: steer back in when the head nears it
      const hx = c.x + Math.cos(c.a) * 10, hy = c.y + Math.sin(c.a) * 10; if ((hx / (P.rx - 8)) ** 2 + (hy / (P.ry - 6)) ** 2 > 0.8) c.a += Math.sign(Math.sin(Math.atan2(-c.y, -c.x) - c.a) || 1) * turn * 1.5;
      const burst = c.sp === "tropical" ? 0.7 + 0.6 * Math.max(0, Math.sin(t * 3 + c.ph * 5)) : 1, sp = c.spd * burst;
      c.x += Math.cos(c.a) * sp * dt; c.y += Math.sin(c.a) * sp * dt * 0.9; c.ph += dt * (c.sp === "ray" ? 2.4 : c.sp === "whaleshark" ? 1.6 : c.sp === "oarfish" ? 2.6 : c.sp === "shark" ? 4 : 10 * burst);
      const q = (c.x / (P.rx - 4)) ** 2 + (c.y / (P.ry - 4)) ** 2; if (q > 1) { const k = 1 / Math.sqrt(q); c.x *= k; c.y *= k; }
    }
  }
  // the species' top-down bodies that aren't in fishart.js
  const SHARK = { tw: [[0, 0.02], [0.06, 0.05], [0.25, 0.075], [0.5, 0.06], [0.8, 0.03], [1, 0.014]], back: [[70, 72, 70], [104, 104, 98], [140, 138, 130]], col: (v) => FA.mix([90, 90, 86], [220, 220, 214], clamp(v, 0, 1)), pec: [0.22, 0.17], tailTop: "fork", tip: [20, 20, 22], eye: [0.06] };
  const WHALE = { tw: [[0, 0.075], [0.05, 0.1], [0.2, 0.115], [0.45, 0.095], [0.75, 0.05], [1, 0.018]], back: [[36, 50, 74], [58, 78, 106], [84, 108, 138]], col: (v) => FA.mix([60, 80, 110], [210, 214, 220], clamp(v, 0, 1)), pec: [0.2, 0.16], tailTop: "lunate", eye: [0.04],
    topPat: (s, v, X, Y2) => { const gx = s * 60, gy = v * 7; if (Math.abs(v) < 0.08 || Math.abs(Math.abs(v) - 0.45) < 0.06) return [96, 120, 152]; if (Math.abs(gx - Math.round(gx)) < 0.18 && Math.abs(gy - Math.round(gy)) < 0.22 && s > 0.06) return [214, 222, 232]; if (s < 0.2 && Math.abs(gx * 1.6 - Math.round(gx * 1.6)) < 0.14 && Math.abs(gy * 1.4 - Math.round(gy * 1.4)) < 0.2) return [190, 200, 214]; return null; } };
  const OAR = { tw: [[0, 0.03], [0.04, 0.05], [0.25, 0.045], [0.8, 0.03], [1, 0.008]], back: [[120, 140, 176], [176, 194, 224], [226, 236, 250]], col: (v) => FA.mix([150, 170, 206], [236, 242, 252], clamp(v, 0, 1)), pec: [0.03, 0.02], tailTop: "none", eye: [0.02],
    topPat: (s, v) => { if (Math.abs(v) < 0.14) return s < 0.05 ? [240, 70, 60] : [196, 36, 44]; if (Math.abs(v) > 0.4 && Math.abs(v) < 0.8 && (Math.floor(s * 70) % 4 === 0)) return [214, 250, 255]; if (Math.abs(v) > 0.4 && Math.abs(v) < 0.8 && (Math.floor(s * 70) % 4 === 1)) return [120, 200, 240]; return null; } };
  D.SP = { shark: SHARK, whaleshark: WHALE, oarfish: OAR };
  const SEA = [40, 130, 150];
  function drawCreature(ctx, c, X, Y, t, i) {
    if (c.sp === "tropical") {
      // a reef fish seen from the pond's edge: its own side sprite, turned to the way it swims, its body flexing
      const im = FA.side(c.v, Math.round(c.L)), fl = Math.cos(c.a) < 0, sq = 0.75 + 0.25 * Math.abs(Math.cos(c.a)), wig = Math.sin(c.ph) * 0.08;
      ctx.save(); ctx.translate(Math.round(X), Math.round(Y)); ctx.scale((fl ? -1 : 1) * sq, 1); ctx.rotate(Math.sin(c.a) * 0.35 * (fl ? -1 : 1) + wig); ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.25; ctx.fillStyle = "#0a2a30"; ctx.fillRect(-Math.round(im.L / 2), 6, Math.round(im.L), 2); ctx.globalAlpha = 0.92;
      ctx.drawImage(im, -im.ox - Math.round(im.L / 2), -im.oy); ctx.restore(); ctx.globalAlpha = 1; return;
    }
    if (c.sp === "jelly") return drawJelly(ctx, c, X, Y, t);
    if (c.sp === "ray") return drawRay(ctx, c, X, Y, t);
    const Lb = c.L, pad = Math.ceil(Lb * 0.6 + 8), S2 = Math.ceil(Lb * 2.4 + pad), B = RS.buf(c.hold, "b", S2, S2); B.clear();
    const Dd = c.sp === "tropical" ? Object.assign({}, FA.S[c.v], { tw: [[0, 0.04], [0.2, 0.13], [0.6, 0.12], [1, 0.03]] }) : D.SP[c.sp];
    const pts = FA.spine(S2 / 2 + Math.cos(c.a) * Lb / 2, S2 / 2 + Math.sin(c.a) * Lb / 2, c.a, Lb, c.ph, c.sp === "oarfish" ? 0.13 : c.sp === "whaleshark" ? 0.05 : 0.1, { stiff: c.sp === "oarfish" ? 0 : c.sp === "shark" ? 0.4 : 0.5, waves: c.sp === "oarfish" ? 1.8 : 1, n: c.sp === "oarfish" ? 24 : c.sp === "whaleshark" ? 14 : 8 });
    FA.topBody(B, pts, Dd, { fin: Math.sin(c.ph * 0.5) });
    if (c.sp === "shark") { const d0 = pts[3], d1 = pts[4]; B.put((d0[0] + d1[0]) / 2, (d0[1] + d1[1]) / 2, [20, 20, 24]); B.put((d0[0] + d1[0]) / 2 + 1, (d0[1] + d1[1]) / 2, [20, 20, 24]); }
    if (c.sp === "oarfish") {
      // the crest: long red rays streaming back off its head, their tips glowing orange
      const hd = pts[0], roots = [0, 1, 2, 3, 4].map((k) => [hd[0] - Math.cos(c.a) * (2 + k * 1.5), hd[1] - Math.sin(c.a) * (2 + k * 1.5)]);
      c.crest = RS.strands(c.crest || [], roots, 6, 2.6, 1 / 60, { g: 0, drag: 4, wind: 0 });
      for (const sd of c.crest) for (let k = 0; k + 1 < sd.length; k++) RS.line(B, [sd[k].x, sd[k].y], [sd[k + 1].x, sd[k + 1].y], k === sd.length - 2 ? [255, 170, 80] : [200, 50, 50]);
    }
    if (c.sp === "whaleshark") {
      // two remoras riding under its flanks
      for (const sd of [-1, 1]) { const p = pts[6], q = pts[7], nx = -(q[1] - p[1]), ny = q[0] - p[0], nl = Math.hypot(nx, ny) || 1, rx = p[0] + nx / nl * sd * Lb * 0.1, ry = p[1] + ny / nl * sd * Lb * 0.1; for (let k = 0; k < 6; k++) B.put(rx - Math.cos(c.a) * k, ry - Math.sin(c.a) * k, k < 1 ? [30, 34, 40] : [70, 76, 84]); }
    }
    FA.outline(B, 0.4); FA.sink(B, c.sp === "whaleshark" ? 0.35 : c.sp === "oarfish" ? 0.15 : 0.28, SEA);
    // its shadow on the floor first (down and to the right)
    const sh = shadowOf(c.hold, B); ctx.globalAlpha = 0.22; ctx.drawImage(sh, Math.round(X - S2 / 2 + 3), Math.round(Y - S2 / 2 + 4)); ctx.globalAlpha = 1;
    B.draw(ctx, X, Y);
  }
  function shadowOf(hold, B) {
    let s = hold.sh; if (!s || s.width !== B.S) { const [cv, cx] = K.canvas(B.S, B.H); s = hold.sh = cv; s.cx = cx; s.img = cx.createImageData(B.S, B.H); s.d = new Uint32Array(s.img.data.buffer); }
    const d = B.d, o = s.d; for (let k = 0; k < d.length; k++) o[k] = d[k] >>> 24 ? 0xff1a1008 : 0; s.cx.putImageData(s.img, 0, 0); return s;
  }
  // the spotted eagle ray from above: a duck-bill snout, wings sweeping back to points and beating (a wing on the
  // downstroke is foreshortened and darker), white spots on a navy back, a whip of a tail
  function drawRay(ctx, c, X, Y, t) {
    const L = c.L, S2 = Math.ceil(L * 4), B = RS.buf(c.hold, "b", S2, S2); B.clear();
    const ca = Math.cos(c.a), sa = Math.sin(c.a), fl = Math.sin(c.ph), span = L * 0.95 * (0.84 + 0.16 * Math.cos(c.ph)), C0 = S2 / 2;
    for (let y = 0; y < S2; y++) for (let x = 0; x < S2; x++) {
      const dx = x - C0, dy = y - C0, a = dx * ca + dy * sa, cc = -dx * sa + dy * ca, ac = Math.abs(cc); let inside = false, wing = 0;
      if (((a - L * 0.1) / (L * 0.16)) ** 2 + (cc / (L * 0.12)) ** 2 < 1) inside = true;                               // the head
      else if (a > L * 0.18 && a < L * 0.3 && ac < L * 0.06 * (1 - (a - L * 0.18) / (L * 0.12)) + 0.5) inside = true;   // the bill
      else if (a <= L * 0.12 && a >= -L * 0.55) {
        const tipA = -L * 0.12 - fl * L * 0.05, lead = a >= tipA ? L * 0.1 + (span - L * 0.1) * (L * 0.12 - a) / (L * 0.12 - tipA) : 0, trail = a < tipA ? L * 0.05 + (span - L * 0.05) * Math.pow((a + L * 0.55) / (tipA + L * 0.55), 1.7) : 0;
        if (ac <= (a >= tipA ? lead : trail)) { inside = true; wing = ac / span; }
      }
      if (!inside) continue;
      let l = 0.55 - wing * 0.25 * (1 + fl * 0.8) + (cc * -0.004) + (a > 0 ? 0.05 : 0);
      let col = [[16, 22, 40], [26, 36, 62], [40, 54, 86], [58, 76, 112]][clamp(Math.round(l * 3 + BL(x, y) * 0.6), 0, 3)];
      if (H2(Math.round((a + 999) / 3.2), Math.round((cc + 999) / 3.2), 17) > 0.8 && wing > 0.05 && wing < 0.92) col = [214, 224, 236];
      B.put(x, y, col);
    }
    // the tail: a long thin whip, waving
    let px = C0 - ca * L * 0.55, py = C0 - sa * L * 0.55; for (let k = 0; k < L * 1.9; k++) { const w = Math.sin(c.ph * 0.7 - k * 0.12) * Math.min(1, k / 20) * 0.5, aa = c.a + Math.PI + w * 0.2; px += Math.cos(aa); py += Math.sin(aa); B.put(px, py, k < 4 ? [30, 40, 60] : [50, 60, 80]); }
    FA.outline(B, 0.4); FA.sink(B, 0.3, SEA);
    const sh = shadowOf(c.hold, B); ctx.globalAlpha = 0.22; ctx.drawImage(sh, Math.round(X - S2 / 2 + 3), Math.round(Y - S2 / 2 + 5)); ctx.globalAlpha = 1;
    B.draw(ctx, X, Y);
  }
  // a moon jelly from above: a clear bell that pulses (squeezes and opens), the four violet horseshoes of its gonads,
  // a fringe of fine tentacles at the rim; translucent, so the floor shows through
  function drawJelly(ctx, c, X, Y, t) {
    const L = c.L, pulse = Math.pow(Math.max(0, Math.sin(c.ph)), 2), r = L * (1 - pulse * 0.16), S2 = Math.ceil(L * 2.8 + 6), B = RS.buf(c.hold, "b", S2, S2); B.clear(); const C0 = S2 / 2, rot = c.ph * 0.05 + c.a;
    for (let y = -r - 3; y <= r + 3; y++) for (let x = -r - 3; x <= r + 3; x++) {
      const q = Math.hypot(x, y) / r, an = Math.atan2(y, x) - rot;
      if (q <= 1) {
        const g = Math.abs(Math.hypot(Math.cos(an * 2) * 0.1 + x / r * 0 + Math.cos(an) * 0.42 - x / r * 0 , 0)) ; void g;
        // the four horseshoes: rings round four points at 0.4 of the radius
        let gon = false; for (let k = 0; k < 4; k++) { const ga = rot + k * Math.PI / 2 + Math.PI / 4, gx = Math.cos(ga) * r * 0.36, gy = Math.sin(ga) * r * 0.36, dd = Math.hypot(x - gx, y - gy); if (Math.abs(dd - r * 0.16) < 0.9 && ((x - gx) * gx + (y - gy) * gy) < r * 0.1) gon = true; }
        if (gon) B.blend(C0 + x, C0 + y, [200, 150, 220], 0.85);
        else B.blend(C0 + x, C0 + y, q > 0.86 ? [236, 246, 255] : [190, 214, 236], q > 0.86 ? 0.62 : 0.2 + q * 0.12);
      } else if (q < 1 + 2.5 / r && (Math.round(an * 14) % 2 === 0)) B.blend(C0 + x, C0 + y, [230, 236, 250], 0.4);
    }
    B.draw(ctx, X, Y);
  }
  function drawEggInPond(ctx, sp, X, Y, t) { const im = eggArt(sp); ctx.drawImage(im, Math.round(X - 8), Math.round(Y - 8)); const u = (t * 0.6) % 1; ctx.fillStyle = `rgba(230,250,255,${0.6 * (1 - u)})`; ctx.fillRect(Math.round(X + 3), Math.round(Y - 8 - u * 14), 1, 1); }
  function drawPond(ctx, i, ox, oy, t) {
    const P = D.PONDS[i], B = bakePond(i), X0 = P.x - ox, Y0 = P.y - oy;
    const p = ext().ponds[i];
    // the creatures under the water, clipped to the inside of the wall
    ctx.save(); ctx.beginPath(); ctx.ellipse(Math.round(X0), Math.round(Y0), P.rx - 6, P.ry - 5, 0, 0, TAU); ctx.clip();
    ctx.drawImage(B.cv, Math.round(X0 - B.ox), Math.round(Y0 - B.oy));
    if (p && p.stage === 0) drawEggInPond(ctx, p.sp, X0 + 4, Y0 + 2, t);
    const L = pondCreatures(i); for (const c of L) drawCreature(ctx, c, X0 + c.x, Y0 + c.y, t, i);
    ctx.restore();
    // the wall on top
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 4000, 4000); ctx.ellipse(Math.round(X0), Math.round(Y0), P.rx - 6, P.ry - 5, 0, 0, TAU); ctx.clip("evenodd"); ctx.drawImage(B.cv, Math.round(X0 - B.ox), Math.round(Y0 - B.oy)); ctx.restore();
  }
  function pondGlow(g, i, ox, oy, t) {
    for (const c of pondCreatures(i)) if (c.sp === "oarfish") for (let k = 0; k < 6; k++) E.lib.glow(g, D.PONDS[i].x + c.x - Math.cos(c.a) * k * c.L / 6 - ox, D.PONDS[i].y + c.y - Math.sin(c.a) * k * c.L / 6 - oy, 18, "150,220,255", 0.22);
      else if (c.sp === "jelly") E.lib.glow(g, D.PONDS[i].x + c.x - ox, D.PONDS[i].y + c.y - oy, 14, "200,180,255", 0.12);
  }

  // ---------------------------------------------------------------- into the island
  const draw0 = Village.drawables;
  Village.drawables = function (scene) {
    const out = draw0(scene); if (scene !== "island") return out;
    const built = window.Village && Village.built("dock");
    if (built) { const P = bakePier(); for (let sy = 0; sy < P.cv.height; sy += BAND) out.push({ x: D.PIER.x, y: P.y0 + sy - 18, draw: (ctx, ox, oy, t) => drawPier(ctx, ox, oy, t, sy) }); }
    else out.push({ x: D.PIER.x, y: D.PIER.y0 - 40, draw: drawRuin });
    if (built) for (let i = 0; i < 4; i++) { const P = D.PONDS[i]; out.push({ x: P.x, y: P.y, draw: (ctx, ox, oy, t) => drawPond(ctx, i, ox, oy, t) }); }
    const cv = canoeC || (canoeC = { up: bakeCanoe(false), over: bakeCanoe(true) });
    out.push({ x: D.CANOE.x, y: D.CANOE.y + 6, draw: (ctx, ox, oy) => ctx.drawImage(built ? cv.up : cv.over, Math.round(D.CANOE.x - 35 - ox), Math.round(D.CANOE.y - 18 - oy)) });
    if (built && D.here()) out.push({ x: D.RACK.x, y: D.RACK.y, draw: drawRack });
    // the lanterns on the T's corner posts
    if (D.built()) for (const lx of [D.HEAD.x0 - 1, D.HEAD.x1]) out.push({ x: lx, y: D.HEAD.y1 - 2, draw: (ctx, ox, oy, t) => { const X = Math.round(lx - ox), Y = Math.round(D.HEAD.y1 - 2 - oy); ctx.fillStyle = "#3a2214"; ctx.fillRect(X - 1, Y - 20, 2, 16); ctx.fillStyle = "#2a1a10"; ctx.fillRect(X - 3, Y - 24, 6, 5); ctx.fillStyle = Math.sin(t * 7 + lx) > -0.6 ? "#ffd27a" : "#e8a040"; ctx.fillRect(X - 2, Y - 23, 4, 3); ctx.fillStyle = "#fff2c0"; ctx.fillRect(X - 1, Y - 22, 1, 1); } });
    if (window.Fishing && Fishing.active) for (const o of Fishing.drawables()) out.push(o);
    return out;
  };
  const glows0 = Village.glows;
  Village.glows = function (g, ox, oy, t) {
    glows0(g, ox, oy, t); if (!D.built()) return;
    for (const lx of [D.HEAD.x0 - 1, D.HEAD.x1]) E.lib.glow(g, lx - ox, D.HEAD.y1 - 24 - oy, 40, "255,200,120", 0.5);
    for (let i = 0; i < 4; i++) pondGlow(g, i, ox, oy, t);
    if (window.Fishing && Fishing.active && Fishing.glow) Fishing.glow(g, ox, oy, t);
  };
  // the E prompt at the T's end: fish
  D.interact = function (P, pressed) {
    if (!D.built() || !ext().rod) return null;
    const near = Math.hypot(P.x - D.SPOT.x, (P.y - D.SPOT.y) * 1.4) < 46 && P.y > D.HEAD.y0;
    if (!near) return null;
    if (pressed && window.Fishing) { Fishing.begin(P); return true; }
    return { x: D.SPOT.x, y: D.SPOT.y - 40 };
  };
  const up0 = Village.update;
  Village.update = function (dt, t, scene) { up0(dt, t, scene); D.update(dt, t, scene); };
})();
