// Trades: what each villager does for you once you've talked (js/story.js decides what they say first).
//   Pono      - the builder's projects (js/village.js V.PROJECTS): houses, the great hall, Hale Koa's wings, the gate
//   Makani    - his market (main.js)
//   Kamaka    - the forge (main.js)
//   Aliʻi Nohea - her council, once her hall is raised: her blessing, and the story so far
//   Kawika, Lehua, Kekoa - their own panels (expeditions, healing and brewing, the war-chant talismans)
(function () {
  const Trades = (window.Trades = {});
  const G = () => window.__G;
  const icon = (kind, k) => (s, x, y, u) => UI.icon(s, kind, k, x, y, u);
  Trades.open = function (who) {
    if (who === "vendor") return G().openShop();
    if (who === "smith") return G().openForge();
    if (who === "builder") return builderUI();
    if (who === "chief") return Gear.ext().built.includes("hq") ? chiefUI() : null;
    if (Trades.extra && Trades.extra[who]) return Trades.extra[who]();
  };
  Trades.extra = {};
  // ---------------------------------------------------------------- Pono's projects
  function builderUI() {
    const V = window.Village;
    UI.show({
      title: "PONO'S PROJECTS", sub: () => "Materials: " + V.MAT_ORDER.map((k) => `${V.MATS[k].name.split(" ")[0]} ${Gear.mats()[k] || 0}`).join(" · "),
      tabs: [
        { name: "Build", empty: "Nothing more to build for now. Free more of our people, and they'll need homes.", rows: () => V.PROJECTS.filter((p) => V.projectOpen(p)).map((p) => {
          const cost = UI.costOf(V.cost(p), p.shells, p.shards && p.shards.length <= 3 ? p.shards : null), can = V.canBuild(p);
          return { name: p.name, desc: p.desc, short: p.desc, icon: icon("mat", Object.keys(p.mats)[0]), cost: cost.slice(0, 6), status: p.shards && p.shards.length > 3 ? (p.shards.every((el) => Gear.infinite || Gear.state().shards[el] > 0) ? "8 shards ready" : "needs a shard of each land") : can ? "Build" : "", statusCol: can ? "#2a6a2a" : "#a8302a", dim: !can,
            act: () => { if (!V.build(p)) return "Not enough materials yet."; UI.close(); if (window.Story && Story.built) Story.built(p.id); else G().banner(p.name.toUpperCase(), "Pono gets to work"); return ""; } };
        }) },
        { name: "Built", empty: "Nothing yet. Start with Pono's own workshop: it makes the rest cheaper.", rows: () => V.PROJECTS.filter((p) => V.built(p.id) || (p.id === "portal" && Gear.flag("portalFixed")) || (p.id.startsWith("dojo") && Gear.flag(p.id))).map((p) => ({ name: p.name, desc: p.desc, status: "raised", icon: icon("mat", Object.keys(p.mats)[0]) })) },
        { name: "Materials", rows: () => V.MAT_ORDER.map((k) => ({ name: `${V.MATS[k].name}: ${Gear.mats()[k] || 0}`, desc: V.MATS[k].desc + (k === "koa" || k === "obsidian" ? " Kawika's expeditions find more." : " Found in the lands, in caches and on the beasts' ground."), icon: icon("mat", k) })) },
      ],
    });
  }
  Trades.builderUI = builderUI;
  // ---------------------------------------------------------------- the chiefess's council
  function chiefUI() {
    const B = Gear.ext().flags;
    UI.show({
      title: "HALE ALIʻI", sub: "The great hall, raised again",
      tabs: [
        { name: "Council", rows: () => [
          { name: "Her blessing", desc: B.blessed ? "You carry her blessing into the next land (an extra heart until you come home)." : "Kneel, and she blesses you for the next land: an extra heart until you come home.", status: B.blessed ? "blessed" : "receive", act: () => { if (B.blessed) return "Her blessing is already on you."; Gear.setFlag("blessed"); window.Ambience && Ambience.sfx && Ambience.sfx("berry"); return "\"Go with the strength of all of us.\""; } },
          { name: "The story so far", desc: "She tells it again: what has happened, and what you are carrying.", status: "listen", act: () => { UI.close(); G().say("Aliʻi Nohea", Trades.recap()); return ""; } },
        ] },
        { name: "Remembered", rows: () => Trades.archive().map((a) => ({ name: a.name, desc: "See it again.", status: "watch", act: () => { UI.close(); window.Story && Story.replay(a.id); return ""; } })), empty: "Nothing remembered yet." },
      ],
    });
  }
  Trades.recap = function () {
    const c = (n) => Level.cleared.has(n), L = [];
    L.push("ʻAnāʻanā burned this hall and stole the chant-stones that remember where the shards of the old fire lie. He carried off our people.");
    if (c("crown")) L.push("You brought Makani home out of the ember giant of the highlands, and found the tiki's way-stones pointing over the sea to the reef islands.");
    if (c("vents")) L.push("Kamaka came home from the Archipelago. The sorcerer's men spoke of his temple in the ruined interior, and of a gate-key carved for it.");
    if (c("heart")) L.push("You broke the false altar and found the true one. ʻAnāʻanā called up Kū, and Kū devoured him. And then he let you go. Why?");
    if (c("catacombs")) L.push("The deep places gave up their blood and glowing water, and Lehua came home. But Kahu Lā is gone, and the Sun Gate lies broken.");
    if (c("ascent")) L.push("At the summit Kū threw the shards into the fire. Kahu Lā... and the ward is gone.");
    L.push("It is yours to carry. That is what our name means.");
    return L;
  };
  Trades.archive = () => (window.Story && Story.ARCHIVE ? Story.ARCHIVE.filter((a) => Gear.flag("seen_" + a.id)) : []);
})();
