// Set aside (not loaded): Noelani's motifs, from js/gear.js, kept for later. See js/stash/kakau.js for her house.
(function () {
  const Gear = window.Gear, S = {};
  // ---------------------------------------------------------------- Noelani's kākau (the tattoo house)
  // Each great beast you beat is a story Noelani can carve into your skin: she learns its motif when it falls.
  // Inking a motif costs shells and glowing-water shards (her ink is ground kukui soot steeped in the glow of the
  // brood's pools, which is how the motifs wake), once. Then any three inked motifs may be awake at a time,
  // swapped freely at her mat: a loadout of small, permanent gifts. Her own two (shark's teeth and the turtle)
  // she knows from the start.
  Gear.MOTIFS = {
    niho:   { name: "Niho Manō", what: "shark's teeth", from: null, desc: "Your blows bite deeper: +6% damage.", cost: { shells: { clam: 3, limpet: 2 }, glow: 1 }, fx: { dmgAll: 0.06 } },
    honu:   { name: "Honu", what: "the turtle", from: null, desc: "A shell on your back: knocked back half as far.", cost: { shells: { auger: 3, cone: 1 }, glow: 1 }, fx: { kbMul: 0.5 } },
    lau:    { name: "Lau", what: "the leaf (Lau-Poʻo)", from: "hydra", desc: "You catch your breath sooner, and it mends you twice as fast.", cost: { shells: { clam: 2, cone: 1 }, glow: 2 }, fx: { breath: 1 } },
    ahi:    { name: "Ahi", what: "the flame (Kahu-Ahi)", from: "hive", desc: "Momentum builds a quarter faster.", cost: { shells: { limpet: 2, cone: 1 }, glow: 2 }, fx: { momMul: 1.25 } },
    papai:  { name: "Pāpaʻi", what: "the claw (Pāpaʻi-Loa)", from: "spidercrab", desc: "+8% chance to turn a blow aside.", cost: { shells: { auger: 2, miter: 1 }, glow: 2 }, fx: { block: 0.08 } },
    uila:   { name: "Uila", what: "the lightning (Kai-Uila)", from: "giantray", desc: "Your dodge roll comes back a quarter sooner.", cost: { shells: { limpet: 3, miter: 1 }, glow: 2 }, fx: { rollCdMul: 0.75 } },
    moo:    { name: "Moʻo", what: "the lizard (Moʻo-Aliʻi)", from: "mooalii", desc: "One more heart.", cost: { shells: { clam: 3, triton: 1 }, glow: 3 }, fx: { hp: 2 } },
    kanapi: { name: "Kanapī", what: "the centipede (Kanapī-Nui)", from: "kanapinui", desc: "Every fourteen blows you land mend half a heart.", cost: { shells: { auger: 3, triton: 1 }, glow: 3 }, fx: { lifesteal: 14 } },
  };
  Gear.MOTIF_ORDER = ["niho", "honu", "lau", "ahi", "papai", "uila", "moo", "kanapi"];
  Gear.AWAKE_MAX = 3;
  Gear.motifKnown = (id) => { const M = Gear.MOTIFS[id]; return Gear.infinite || !M.from || (S.kills[M.from] || 0) > 0; };
  Gear.motifInked = (id) => S.ink.includes(id);
  Gear.motifAwake = (id) => S.awake.includes(id);
  Gear.canInk = (id) => { const M = Gear.MOTIFS[id]; if (!M || !Gear.motifKnown(id) || S.ink.includes(id)) return false; if (Gear.infinite) return true; return (S.shards.glow || 0) >= M.cost.glow && Object.entries(M.cost.shells).every(([k, n]) => S.shells[k] >= n); };
  Gear.ink = (id) => {
    if (!Gear.canInk(id)) return false; const M = Gear.MOTIFS[id];
    if (!Gear.infinite) { S.shards.glow -= M.cost.glow; for (const [k, n] of Object.entries(M.cost.shells)) S.shells[k] -= n; }
    S.ink.push(id); if (S.awake.length < Gear.AWAKE_MAX) S.awake.push(id);
    Gear.changed(); return true;
  };
  // wake an inked motif (or let it sleep); a fourth wakes in place of the one woken longest ago
  Gear.toggleAwake = (id) => {
    if (!S.ink.includes(id)) return false;
    const i = S.awake.indexOf(id); if (i >= 0) S.awake.splice(i, 1); else { if (S.awake.length >= Gear.AWAKE_MAX) S.awake.shift(); S.awake.push(id); }
    Gear.changed(); return true;
  };
  Gear.motifFx = () => { const o = { dmgAll: 0, kbMul: 1, breath: 0, momMul: 1, block: 0, rollCdMul: 1, hp: 0, lifesteal: 0 }; for (const id of S.awake) { const f = Gear.MOTIFS[id] && Gear.MOTIFS[id].fx; if (!f) continue; for (const k in f) { if (k === "kbMul" || k === "momMul" || k === "rollCdMul") o[k] *= f[k]; else if (k === "lifesteal") o.lifesteal = o.lifesteal ? Math.min(o.lifesteal, f[k]) : f[k]; else o[k] += f[k]; } } return o; };
})();
