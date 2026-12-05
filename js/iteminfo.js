// What a thing is and does, for the hover cards in the menus (the prepare screen, the inventory, a companion's
// gear): its element (if it has one), what it does, and every number it changes. Gear.info(kind, id) ->
// { name, col, el, lines: [[text, colour?]] }. kind: "weapon" | "armor" | "item" (heals, talismans, the lei).
(function () {
  const pct = (v) => Math.round(v * 100) + "%";
  const IMMUNE = { flames: "burning ground", steam: "steam", boil: "boiling water", fireball: "fireballs", zap: "shocks", bolt: "lightning" };
  const DIM = "#c8b890", GOOD = "#9ae69a", NOTE = "#a8987c";
  const elOf = (wid) => (wid === "hamaa" ? "plasma" : Gear.WEAPON_EL[wid] || null);
  Gear.weaponEl = elOf;
  Gear.info = function (kind, id) {
    if (kind === "weapon") {
      const w = Combat.weapons[Combat.indexOf(id)]; if (!w) return null;
      const el = elOf(id), E = el && Gear.ELEMENTS[el], up = Gear.upLevel("weapon", id), pow = (Combat.POW[id] || 1) * (1 + 0.12 * up);
      const lines = [[w.cls, DIM], [`Power ${pow.toFixed(2)}${up ? `  (tempered +${up}: +${up * 12}%)` : ""}`]];
      lines.push(w.ult ? [`Special: ${w.ult.name}  (land 3 finishers, then finish again)`] : ["No special"]);
      const A = Gear.worn(); if (el && A && A.el === el) lines.push([`+${pct(A.elMul - 1)} while you wear the ${A.name}`, GOOD]);
      else if (el) lines.push([`Wear ${Gear.ARMOR[E.cloth] ? "the " + Gear.ARMOR[E.cloth].name : "its cloth"} for +20%`, NOTE]);
      if (A && A.dmgAll) lines.push([`+${pct(A.dmgAll)} from the ${A.name}`, GOOD]);
      lines.push([`From: ${w.unlock}`, NOTE]);
      return { name: w.name, col: w.col, el, lines };
    }
    if (kind === "armor") {
      if (!id) return { name: "Island clothes", col: "#e8dcc8", el: null, lines: [["No armour: nothing extra, nothing in the way.", DIM]] };
      const a = Gear.ARMOR[id]; if (!a) return null;
      const up = Gear.upLevel("armor", id), L = [[a.desc, DIM]];
      const hp = (a.hp || 0) + up * 2; if (hp) L.push([`+${hp / 2} heart${hp === 2 ? "" : "s"}${up ? `  (tempered +${up})` : ""}`, GOOD]);
      const bl = (a.block || 0) + (a.el ? 0 : up * 0.03); if (bl) L.push([`${pct(bl)} chance to turn a blow aside`, GOOD]);
      if (a.el) L.push([`${Gear.ELEMENTS[a.el].name} weapons strike +${pct((a.elMul || 1) - 1)}`, GOOD]);
      if (a.dmgAll) L.push([`Every weapon strikes +${pct(a.dmgAll)}`, GOOD]);
      if (a.crit) L.push([`+${pct(a.crit)} critical hits`, GOOD]);
      if (a.speed && a.speed !== 1) L.push([`+${pct(a.speed - 1)} speed`, GOOD]);
      if (a.rollCd && a.rollCd < 1) L.push([`Dodge roll ready ${pct(1 - a.rollCd)} sooner`, GOOD]);
      if (a.kb === 0) L.push(["Nothing knocks you back", GOOD]); else if (a.kb !== undefined && a.kb < 1) L.push([`Knocked back ${pct(1 - a.kb)} less`, GOOD]);
      if (a.momMul && a.momMul !== 1) L.push([`Momentum builds ${pct(a.momMul - 1)} faster`, GOOD]);
      if (a.startMom) L.push([`Start every land with ${a.startMom}% momentum`, GOOD]);
      if (a.regen) L.push([`Mend half a heart every ${a.regen}s`, GOOD]);
      if (a.lifesteal) L.push([`Every ${a.lifesteal} blows you land heal half a heart`, GOOD]);
      if (a.chain) L.push([`${pct(a.chain)} of blows arc lightning to another foe`, GOOD]);
      if (a.waterWalk) L.push(["Wade through water like dry sand", GOOD]);
      if (a.healMul && a.healMul !== 1) L.push([`Heals and berries mend ×${a.healMul}`, GOOD]);
      if (a.hazardHalf) L.push(["Hazards hurt half as much", GOOD]);
      if (a.immune && a.immune.length) L.push([`Can't be hurt by ${[...new Set(a.immune.map((k) => IMMUNE[k] || k))].join(", ")}`, GOOD]);
      if (a.trail) L.push(["You leave a trail of white light", GOOD]);
      L.push([a.el ? "Woven at the forge from three shards" : a.src ? `From: ${a.src}` : "", NOTE]);
      return { name: a.name, col: a.el ? Gear.ELEMENTS[a.el].col : "#f4e6c8", el: a.el || null, lines: L.filter((l) => l[0]) };
    }
    if (kind === "item") {
      if (!id) return { name: "Nothing", col: "#e8dcc8", el: null, lines: [["Hands free.", DIM]] };
      const mul = Gear.stats ? Gear.stats().healMul : 1, twice = mul > 1 ? [`×${mul} with your cloth`, GOOD] : null;
      if (id === "charm") return { name: "Lei of courage", col: "#ffb0c8", el: null, lines: [["A lei for a companion to wear.", DIM], ["+1 heart for them", GOOD], ["Never used up", NOTE]] };
      if (id === "tonic") return { name: "ʻŌhelo tonic", col: "#ff8a8a", el: null, lines: [["Berries pressed in a gourd.", DIM], ["Heals 2 hearts at once", GOOD], twice, ["H to drink it in a fight", NOTE]].filter(Boolean) };
      if (id === "salve") return { name: "Noni salve", col: "#c8a870", el: null, lines: [["Lehua's strongest mending.", DIM], ["Heals you completely", GOOD], ["H to use it in a fight", NOTE]] };
      if (id === "draught") return { name: "Māmaki draught", col: "#7ad860", el: null, lines: [["Lehua's brew: it works slowly.", DIM], ["Mends half a heart every 1.4s for 12s", GOOD], twice, ["H to drink it in a fight", NOTE]].filter(Boolean) };
      const Tm = Gear.TALISMANS[id]; if (!Tm) return null;
      const E = Gear.ELEMENTS[Tm.el], L = [[Tm.desc, DIM]];
      if (Tm.weapon) { const w = Combat.weapons[Combat.indexOf(Tm.weapon)]; if (w && w.ult) L.push([`${w.ult.name}, ${Tm.r > 1 ? `${pct(Tm.r - 1)} wider and ` : ""}harder`, GOOD]); }
      L.push(["Used once: T to unleash it, Y to choose which", NOTE]);
      return { name: Tm.name, col: E ? E.col : "#ffd27a", el: Tm.el, lines: L };
    }
    return null;
  };
})();
