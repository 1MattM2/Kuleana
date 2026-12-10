---
name: creature-pass
description: Kuleana's quality process for designing or reworking any creature, boss, NPC look or attack effect. Use whenever a creature's appearance, abilities or attack graphics are being made or changed.
---

# Creature pass

Follow `docs/CREATURE_PROCESS.md` step by step for the creature named in the arguments. Do not skip a gate.

1. Read `docs/ART_BIBLE.md` (Parts 0, 9, 10, 11), `docs/CREATURE_PROCESS.md` and `STYLE.md`.
2. Look at the benchmarks it lists (`js/cave.js` swimmers, `E.FX.scald` in `js/enemies3.js`, `js/bloodbat.js`,
   `js/combat.js` weapon effects). Render the current creature with `pw/sheet.js` (in the session scratchpad) and
   look at it before changing anything.
3. Write the truth sheet as the comment at the top of the creature's code: the real thing, the facts that drive
   its look and motion, its one sentence of character.
4. Silhouette, construction, material, motion, fight, VFX: answer the question sheet for each, in that order.
   Build attack effects from the shared layers in `js/vfx.js`.
5. Review: pose sheet at 3x on the level's ground colour, an in-level screenshot at native scale with the hero, a
   side-by-side with a benchmark, a live scripted fight with no console errors. Run the AI-look checklist. Iterate
   until every gate passes.
6. Finish: `E.NET` for co-op, `Gear.BEASTS` and shard class, bestiary, Duel Hall, README; commit and push.
