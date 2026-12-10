// What the last three rescued do for you (opened through Trades.extra):
//   LEHUA (medic)   brews: tonics and salves cheaper than Makani's, and a draught of māmaki that mends you
//                   slowly over a few breaths; once she has brewed a thing, Makani stocks it on his counter too.
//   KEKOA (warrior) teaches war-chant talismans: one-use attacks no weapon has (spears called down out of the
//                   sky, the war dance, a road of basalt spikes torn up out of the ground).
//   KAWIKA (explorer, once his darkroom is built) goes out on expeditions while you are away in the lands:
//                   EXPLORE (two returns from the lands; he comes back with shells, sometimes a shard) or
//                   HARVEST (one return; koa, obsidian and rope for Pono).
(function () {
  const Cr = (window.Crafts = {});
  const G = () => window.__G, TAU = Math.PI * 2, E = window.Enemies, VX = window.VFX;
  const icon = (kind, k) => (s, x, y, u) => UI.icon(s, kind, k, x, y, u);
  const S = () => Gear.state();
  // ---------------------------------------------------------------- the draught: a heal that mends slowly
  Cr.regen = 0; let regenTick = 0;
  const takeHeal0 = Gear.takeHeal;
  Gear.takeHeal = (hp, max) => {
    const n = takeHeal0(hp, max); if (n) return n;
    if (!(S().items.draught > 0) || (Gear.battle && !S().pack.includes("draught"))) return 0;
    if (!Gear.spend("draught")) return 0; Cr.regen = 12; regenTick = 0; return 1;
  };
  const perish0 = Gear.PERISH; Gear.PERISH = () => ["tonic", "salve", "draught"].concat(perish0().filter((k) => k !== "tonic" && k !== "salve"));
  Cr.update = function (dt, P) {
    if (Cr.regen <= 0 || !P || P.dead) return; Cr.regen -= dt; regenTick += dt;
    if (regenTick > 1.4) { regenTick = 0; if (P.hp < P.maxHp) { P.hp = Math.min(P.maxHp, P.hp + 1); Combat.addPart({ x: P.x + (Math.random() - 0.5) * 10, y: P.y - 20, vx: 0, vy: -26, g: -6, life: 0.7, col: "#9ae07a", size: 1, kind: "ember", glow: true }); } }
  };
  // its look: Makani's gourd, the brew inside green
  const item0 = ItemArt.item, dcache = {};
  ItemArt.item = (id, N) => {
    if (id !== "draught") return item0(id, N);
    if (dcache[N]) return dcache[N];
    const src = item0("tonic", N), [cv, c] = K.canvas(src.width, src.height); c.drawImage(src, 0, 0);
    const im = c.getImageData(0, 0, cv.width, cv.height), d = im.data; for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1]; if (r > g * 1.4 && r > 90) { d[i] = g * 0.6; d[i + 1] = r * 0.9; d[i + 2] = g * 0.5; } } c.putImageData(im, 0, 0);
    return (dcache[N] = cv);
  };
  Gear.SHOP.push({ id: "draught", kind: "heal", name: "Māmaki draught", desc: "Lehua's brew: mends a heart every breath or so, for a while. Carry up to 3.", cap: 3, cost: { auger: 2, miter: 1 } });
  const shopList0 = Gear.shopList; Gear.shopList = () => { const L = shopList0(); return Gear.flag("brewed_draught") ? L.concat(Gear.SHOP.filter((it) => it.id === "draught")) : L; };
  // ---------------------------------------------------------------- Lehua's brewing
  const BREWS = (Cr.BREWS = [
    { id: "tonic", n: 2, name: "ʻŌhelo tonic ×2", desc: "Two tonics for less than Makani asks for one and a half.", cost: { shells: { clam: 2, limpet: 1 } } },
    { id: "salve", n: 2, name: "Noni salve ×2", desc: "Two salves, a life shard steeped in them.", cost: { shells: { cone: 1 }, shards: { life: 1 } } },
    { id: "draught", n: 2, name: "Māmaki draught ×2", desc: "Mends a heart every breath or so, for a while. Once she's brewed it, Makani stocks it.", cost: { shells: { auger: 1 }, shards: { water: 1 } } },
  ]);
  const capOf = (id) => (id === "tonic" ? 5 : 3);
  const fishOk = (b) => !b.fish || (window.Dock && Dock.hasFish(b.fish));
  function canPay(c) { const s = S(); return Object.entries(c.shells || {}).every(([k, n]) => s.shells[k] >= n) && Object.entries(c.shards || {}).every(([k, n]) => s.shards[k] >= n); }
  function pay(c) { const s = S(); for (const [k, n] of Object.entries(c.shells || {})) s.shells[k] -= n; for (const [k, n] of Object.entries(c.shards || {})) s.shards[k] -= n; }
  function medicUI() {
    UI.show({
      title: "LEHUA'S BREWS", sub: "Shells and shards in; something to keep you alive out",
      tabs: [{ name: "Brew", rows: () => BREWS.map((b) => {
        const have = S().items[b.id] || 0, full = have >= capOf(b.id);
        const ok = canPay(b.cost) && fishOk(b), fc = b.fish ? Object.entries(b.fish).map(([k, n]) => ({ kind: "fish", k, n, have: Gear.infinite ? 99 : Dock.state().fish[k] || 0 })) : [];
        return { name: b.name, desc: b.desc, short: `You carry ${have}/${capOf(b.id)}`, icon: (s, x, y, u) => s.drawImage(ItemArt.item(b.id, 16), x, y, u, u), cost: fc.concat(UI.costOf(null, b.cost.shells, b.cost.shards ? Object.keys(b.cost.shards) : null)), status: full ? "FULL" : ok ? "" : "NEED MORE", dim: full || !ok,
          act: () => { if (full) return "You can't carry more."; if (!ok && !Gear.infinite) return "Not enough to brew it."; if (!Gear.infinite) { pay(b.cost); if (b.fish) Dock.payFish(b.fish); } S().items[b.id] = Math.min(capOf(b.id), have + b.n); Gear.setFlag("brewed_" + b.id); Gear.changed(); Ambience.sfx && Ambience.sfx("berry"); return "Brewed."; } };
      }) }],
      note: "Companions she has patched up rest a level or two before they go out again.",
    });
  }
  // ---------------------------------------------------------------- Kekoa's war-chant talismans
  Object.assign(Gear.TALISMANS, {
    t_spears: { name: "Ihe Lele talisman", el: "tribal", fn: "spears", desc: "Kekoa's chant: three volleys of spears called down out of the sky ahead of you." },
    t_haa: { name: "Haʻa Koa talisman", el: "fire", fn: "haa", desc: "The war dance: you whirl, and everything near is cut again and again." },
    t_road: { name: "Ala Pōhaku talisman", el: "earth", fn: "road", desc: "A road of basalt spikes tears up out of the ground ahead, one after another." },
  });
  const WAR = [
    { id: "t_spears", cost: { shells: { cone: 2, triton: 1 } } },
    { id: "t_haa", cost: { shells: { auger: 2, miter: 1 }, shards: { fire: 1 } } },
    { id: "t_road", cost: { shells: { limpet: 2, miter: 1 }, shards: { earth: 1 } } },
  ];
  function warriorUI() {
    UI.show({
      title: "KEKOA'S WAR CHANTS", sub: "Each talisman holds one chant: T to unleash it, Y to choose",
      tabs: [{ name: "Chants", rows: () => WAR.map((w) => {
        const Tm = Gear.TALISMANS[w.id], have = S().items[w.id] || 0, full = have >= 3;
        return { name: Tm.name, desc: Tm.desc, short: `You carry ${have}/3`, icon: (s, x, y, u) => s.drawImage(ItemArt.item(w.id, 16), x, y, u, u), cost: UI.costOf(null, w.cost.shells, w.cost.shards ? Object.keys(w.cost.shards) : null), status: full ? "FULL" : canPay(w.cost) ? "" : "NEED MORE", dim: full || !canPay(w.cost),
          act: () => { if (full) return "You can't carry more."; if (!canPay(w.cost) && !Gear.infinite) return "Not enough."; if (!Gear.infinite) pay(w.cost); S().items[w.id] = have + 1; S().pick = w.id; Gear.changed(); Ambience.sfx && Ambience.sfx("warcry"); return "Learned."; } };
      }) }],
    });
  }
  // the attacks themselves: shown as level FX, struck through Combat.blast on the beat
  const later = (dt, fn) => Combat.events.push({ t: Combat.clock + dt, fn });
  const fx = (o) => { const L = Level.cur; if (L) L.fx.push(Object.assign({ t: 0 }, o)); };
  Cr.WAR = {
    spears(P, a) {
      for (let v = 0; v < 3; v++) for (let k = 0; k < 7; k++) {
        const d = 50 + v * 40 + Math.random() * 30, sp = (Math.random() - 0.5) * 1.3, x = P.x + Math.cos(a + sp) * d, y = P.y + Math.sin(a + sp) * d * 0.85, dl = v * 0.32 + k * 0.04;
        fx({ kind: "warspear", x, y, t: -dl, dur: 0.9 });
        later(dl + 0.35, () => Combat.blast(P, x, y, 24, { dmg: 34, shake: 0.25, stop: 0.03 }, true));
      }
    },
    haa(P) {
      fx({ kind: "warhaa", x: P.x, y: P.y, dur: 1.6, p: P });
      for (let k = 0; k < 7; k++) later(0.1 + k * 0.21, () => Combat.blast(P, P.x, P.y - 6, 74, { dmg: 22, shake: 0.2, stop: 0.02 }, true));
    },
    road(P, a) {
      for (let k = 0; k < 11; k++) { const x = P.x + Math.cos(a) * (30 + k * 24), y = P.y + Math.sin(a) * (30 + k * 24) * 0.85; if (Level.solidAt(x, y)) break; fx({ kind: "warspike", x, y, t: -k * 0.07, dur: 1.4, s: k }); later(k * 0.07 + 0.05, () => Combat.blast(P, x, y, 26, { dmg: 44, shake: 0.35, stop: 0.04 }, true)); }
    },
  };
  // a spear out of the sky: its shadow first, then the shaft driving down, a crack and dust where it lands
  E.FX.warspear = { hit(r, q, t, key) { if (!r.hurt) return; r.hits = r.hits || {}; if (r.hits[key] || r.t < 0.33 || r.t > 0.45) return; if (Math.hypot(q.x - r.x, q.y - r.y) < 16 && q._api.hurt(1, r.x, r.y, "spear")) r.hits[key] = 1; }, draw(ctx, r, ox, oy, t) {
    if (r.t < 0) return; const X = Math.round(r.x - ox), Y = Math.round(r.y - oy), f = Math.min(1, r.t / 0.35);
    ctx.fillStyle = `rgba(10,6,6,${0.2 + f * 0.3})`; ctx.beginPath(); ctx.ellipse(X, Y, 6 - f * 3, 2, 0, 0, TAU); ctx.fill();
    const tipY = Y - (1 - f) * 220, lean = (1 - f) * 30;
    for (let s = 0; s < 34; s++) { ctx.fillStyle = s < 6 ? (s < 2 ? "#e8e0d0" : "#a8a098") : s % 7 === 0 ? "#3a2010" : "#8a5a30"; ctx.fillRect(Math.round(X - lean + s * 0.25 * (lean > 0 ? 1 : 0)), Math.round(tipY - s), 2, 1); }
    if (f >= 1) { const v = (r.t - 0.35) / 0.55; VX.shock(ctx, X, Y, 22, Math.min(1, v * 2), ["#2a1a10", "#6a4a2a", "#c8a878", "#f4e6c8"], 4, 0.55); for (let k = 0; k < 5; k++) { const aa = k * 1.3; ctx.fillStyle = `rgba(200,180,140,${0.6 * (1 - v)})`; ctx.fillRect(Math.round(X + Math.cos(aa) * v * 16), Math.round(Y - v * 6 + Math.sin(aa) * v * 6), 2, 2); } }
  } };
  // the war dance: the hero spins inside a whirl of koa-red cuts, a ring of dust kicked up
  E.FX.warhaa = { draw(ctx, r, ox, oy, t) {
    const P = r.p || r, X = P.x - ox, Y = P.y - oy - 8, u = r.t / r.dur;
    for (let k = 0; k < 3; k++) VX.smear(ctx, X, Y, 30 + k * 16, 46 + k * 18, t * 14 + k * 2.1, t * 14 + k * 2.1 + 2.4, ["#3a0806", "#8a1a0a", "#f8862e", "#ffe0a0", "#ffffff"], 0.7 * (1 - u * 0.5));
    ctx.strokeStyle = `rgba(200,170,130,${0.4 * (1 - u)})`; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y + 8), 74, 40, 0, 0, TAU); ctx.stroke();
  }, glow(g, r, ox, oy) { const P = r.p || r; E.lib.glow(g, P.x - ox, P.y - oy, 80, "255,150,60", 0.4 * (1 - r.t / r.dur)); } };
  // a basalt spike torn up out of the ground: cracks, then the column bursting up, then crumbling
  E.FX.warspike = { draw(ctx, r, ox, oy, t) {
    if (r.t < 0) return; const X = Math.round(r.x - ox), Y = Math.round(r.y - oy), u = r.t / r.dur, h = 34 * Math.min(1, r.t / 0.08) * (1 - Math.max(0, u - 0.6) / 0.4);
    VX.cracks(ctx, X, Y, 18, Math.min(1, u * 3), ["#0a0606", "#2a2024", "#4a4048", "#ff8a3a"], 7 + r.s, 6, [255, 140, 60]);
    for (let y = 0; y < h; y++) { const w = 10 * (1 - y / (h + 6)); ctx.fillStyle = y > h - 3 ? "#8a8290" : (y + r.s) % 7 === 0 ? "#1a161c" : "#3a3440"; ctx.fillRect(Math.round(X - w / 2), Y - y, Math.ceil(w), 1); ctx.fillStyle = "#5a5260"; ctx.fillRect(Math.round(X - w / 2), Y - y, 1, 1); }
  } };
  // ---------------------------------------------------------------- Kawika's expeditions
  const EXPED = (Cr.EXPED = {
    explore: { name: "Explore", left: 2, cost: { clam: 2, limpet: 1 }, desc: "Out past where anyone goes. Back after you've come home from the lands twice, with shells and, sometimes, a shard." },
    harvest: { name: "Harvest", left: 1, cost: { clam: 2 }, desc: "To the old forests and the lava fields. Back after your next return, with koa, obsidian and rope for Pono." },
  });
  Cr.COLLECT = {};
  const ex = () => Gear.ext();
  function explorerUI() {
    const X = ex().exped;
    if (X && X.left <= 0) return collect();
    UI.show({
      title: "KAWIKA'S EXPEDITIONS", sub: X ? `Out ${EXPED[X.kind].name.toLowerCase()}ing: back after ${X.left} more return${X.left > 1 ? "s" : ""}` : "Send him out while you're away",
      tabs: [{ name: "Go out", empty: "He's already out.", rows: () => (ex().exped ? [] : Object.entries(EXPED).filter(([k, e]) => !e.need || e.need()).map(([k, e]) => ({ name: e.name, desc: e.desc, short: e.desc, icon: icon("mat", k === "harvest" ? "koa" : k === "beach" ? "thatch" : "rope"), cost: UI.costOf(null, e.cost), dim: !Object.entries(e.cost).every(([s, n]) => S().shells[s] >= n),
        act: () => { if (!Gear.infinite) { if (!Object.entries(e.cost).every(([s, n]) => S().shells[s] >= n)) return "Not enough for supplies."; for (const [s, n] of Object.entries(e.cost)) S().shells[s] -= n; } ex().exped = { kind: k, left: e.left }; Gear.changed(); UI.close(); G().say("Kawika", ["Right. I'll be back before you miss me. Probably."]); } }))) }],
    });
  }
  function collect() {
    const X = ex().exped, got = []; ex().exped = null;
    if (Cr.COLLECT[X.kind]) Cr.COLLECT[X.kind](got);
    else if (X.kind === "harvest") { const m = { koa: 2, obsidian: 1 + (Math.random() < 0.5 ? 1 : 0), rope: 3 }; for (const [k, n] of Object.entries(m)) { Gear.addMat(k, n); got.push(`${n} ${Village.MATS[k].name}`); } }
    else { for (let i = 0; i < 4; i++) { const k = Gear.randomShell(0); Gear.addShell(k); } for (let i = 0; i < 2; i++) Gear.addShell(Gear.randomShell(1)); got.push("a sack of shells"); if (Math.random() < 0.6) { const els = Object.keys(S().shards).filter((el) => el !== "plasma" && el !== "celestial"); const el = els[(Math.random() * els.length) | 0]; Gear.addShard(el); got.push("a " + Gear.ELEMENTS[el].name.toLowerCase() + " shard"); } }
    Gear.changed(); G().say("Kawika", ["Back! And not empty-handed: " + got.join(", ") + ".", "I took some pictures too. They're drying in the cave."]);
  }
  // every return from a land counts down his expedition
  const payout0 = Gear.payout;
  Gear.payout = (name) => { const r = payout0(name); const X = ex().exped; if (r && X && X.left > 0) { X.left--; Gear.changed(); } return r; };
  const away0 = () => window.Story && Story.away;
  Cr.away = (who) => who === "explorer" && ex().exped && ex().exped.left > 0;
  // ---------------------------------------------------------------- wiring
  Trades.extra.medic = medicUI;
  Trades.extra.warrior = warriorUI;
  Trades.extra.explorer = () => (Village.built("darkroom") ? explorerUI() : G().say("Kawika", ["If Pono could fit me a darkroom in the sea cave, I could go back out. Plates need developing somewhere."]));
  if (window.Story) { const a0 = Story.away; Story.away = (who) => a0(who) || Cr.away(who); }
  void away0;
})();
