# Kuleana: progression and balance

How the journey is paced: what you earn where, how strong it is, what it costs, and how the world keeps up.
The numbers live in code (`js/gear.js`, `js/combat.js`, level defs); this is the plan they follow.

## Difficulty: medium, never a grind
The target is a game that makes you think and rewards clean play, but doesn't demand it. The rules that hold
that line (2026-12-01, after friends found it too hard and grindy):

- **You start with six hearts.** Ordinary blows take half a heart, heavy telegraphed ones a whole heart; no
  ordinary creature hits harder than that in Zones 1 to 2.
- **Catching your breath:** out of a fight (unhurt for six seconds, nothing hunting you nearby, no arena sealed)
  you mend half a heart every 1.5s. Fights are won or lost on their own; damage doesn't follow you between
  them, so you never need to farm tonics.
- **Falling never undoes a land.** You wake at the last lit ahu (one stands before every land's last fight and
  every boss), or where you came in; the creatures you beat stay beaten and only the fight under way resets.
- **Berries** drop from 40% of creatures, always from bosses, and a cleared arena scatters a few.
- **Nothing important waits on luck:** shards drop 10% of the time and a land's first clear always gives one
  of its element. Repeat clears pay 60%.
- **Toughness tracks your weapons** (below): fights in later zones take about as long as in Zone 1, because
  creature health rises with weapon damage instead of ahead of it.

## The journey
Six zones of three levels each, then the final boss (its own level, not counted below).

| Zone | Lands | Elements met there | Weapon (1st land) | Armour (2nd land) | Rescue (3rd land) |
|---|---|---|---|---|---|
| 1 Volcanic Highlands | highlands, canopy, crown | tribal, fire, life | Newa (Shrine of Kū) | Kapa Wrap | Makani the trader (his stall) |
| 2 The Archipelago | isles, reef, vents | water, storm | Leiomano | Lauhala Vest | Kamaka the smith (the forge) |
| 3 The Ancient Ruins | pass, heiau, heart | tribal, storm, blood, life, earth | Koa Blade | Koa Bark Mail | Kaʻimi the gearwright (Manu, the clockwork bird) |
| 4 (to come) | | blood | Makau Kaula | Niho Mano Coat | |
| 5 (to come) | | celestial | Pololū | ʻAhu ʻUla | |
| 6 (to come) | | stone | Koʻi | Obsidian Guard | |
| The end | | plasma (all) | Koʻi-Lua | Kea Cloth (plasma) | |

You start with the ʻIhe and the Pāhoa.

## Elemental weapons and cloth
Each element has a weapon and a cloth set, forged at Kamaka's from three of its shards. Shards drop (6%) from
creatures of that element, and the market starts selling each one around when it turns up in the world. So an
elemental weapon usually arrives about half a zone after you first meet its element:

| Element | Creatures | Weapon | Usually forged |
|---|---|---|---|
| Tribal | tiki spearmen, darters, Makini, the clockwork statues | Kākau Bands | late Zone 1 |
| Fire | fire-dancers, fire geckos, wisps, the hive (and the magma of Zone 5) | Ember Heel | late Zone 1 |
| Life | vine-lashers, bush snakes, the hydra, the kāhuli | Ola Maul | Zone 1 to 2 |
| Water | crabs, sharks (thermal sharks too), the spider crab, the moʻo | Tidecutter | Zone 2 |
| Storm | stingrays, the Storm Ray, the pueo, the sun kahuna | Stormcaller | late Zone 2 to 3 |
| Glowing water | kanapī, brood nests and mites, the lion's mane jellyfish, the deep wisps, Kanapī-Nui | Glowtide | Zone 4 |
| Blood | Aka, ʻAnāʻanā, the revenants, bone scarabs and their balls, the blood bat | Mako Fangs | Zone 3 to 4 |
| Celestial | (none yet) | Starfall | later |
| Stone | stampede geckos, the iron boar, the guardian, the huila | Pele's Grip | Zone 3 |
| Plasma | none: every element at once | Koʻi-Lua | just before the end |

(The Ember Heel, a fire weapon, is a gift of Pele still waiting for its land.)

## Weapon power
Every weapon's damage is scaled (`POW` in `js/combat.js`) so its single-target damage per second fits when
you get it. The scale was set by measuring every weapon against a dummy (no crits, no momentum) and comes in
step with the creatures' health (`hpMul`), which follows weapon damage rather than outrunning it: Zone 1 1.0,
Zone 2 1.15 / 1.25 / 1.35, Zone 3 1.5 to 1.7, Zone 4 1.85 to 2.05, Zone 5 2.2 to 2.4, Zone 6 2.5 to 2.7. (The
best weapon of each zone is about that many times the starting 48 damage/s, and tempering covers the rest.)

| When | Weapons | Damage/s (target) |
|---|---|---|
| Start | ʻIhe, Pāhoa | 48 |
| Zone 1 | Newa 54; Kākau 64; Ola Maul, Ember Heel 67 | |
| Zone 2 | Leiomano 64; Tidecutter, Stormcaller 74 | |
| Zone 3 | Koa Blade 77; Glowtide 86 | |
| Zone 4 | Makau Kaula 90; Mako Fangs 99 | |
| Zone 5 | Pololū 102; Starfall 115 | |
| Zone 6 | Koʻi 115; Pele's Grip 128 | |
| The end | Koʻi-Lua 118 (cut by 30% from 168; its super, the Twin Suns, about 550 to one target) | |

The chain sickle and Stormcaller are set a little under the line: their strength is reach and crowds, which
one dummy undersells.

Supers charge from the damage you deal (dummies count): three diamonds fill as you hit, and a full charge turns
the next combo finisher into the super. Each weapon sets the damage a full charge takes (about two to three
combos on one foe; faster in a crowd).

## The smith's tempering (Kamaka's forge, Temper tab)
For keeping a favourite weapon or suit with you. Ordinary weapons gain the most, so an early club can stay
useful late in the game.

- **Weapons:** +12% damage a level. Ordinary weapons take 5 levels (+60%), elemental weapons 2 (+24%). A
  +5 Newa (about 86 damage/s) keeps up with Zone 3 to 4 gear.
- **Battle suits:** +1 heart and +3% block a level, 3 levels. **Cloth:** +1 heart, 1 level.
- **Costs** climb through the journey's shards, so the top levels arrive with time:

| Level | Shells | Shards (ordinary weapon) |
|---|---|---|
| 1 | 2 clam, 1 limpet | 1 tribal |
| 2 | 2 auger, 1 cone | 2 tribal |
| 3 | 3 limpet, 1 triton | 2 storm |
| 4 | 3 clam, 1 miter, 1 helmet | 2 blood |
| 5 | 4 auger, 1 cone, 1 trumpet | 2 stone |

  Elemental weapons pay their own shards (2 a level). Suit levels cost 2 tribal, then 2 water, then 2 stone
  shards with shells; a cloth level, 2 of its element's shards plus a cone and a miter.

## Shells and the market
Shells are the only currency. Common is worth about 1, uncommon about 4, rare about 15.

**Earned per level** (first clear; repeat clears pay about half, and a quarter of the rare chance):

| | Level 1 | Level 2 | Level 3 |
|---|---|---|---|
| Zone 1 | 3 / 0 / 0 | 4 / 1 / 0 | 5 / 2 / 0 |
| Zone 2 | 5 / 2 / 0 | 6 / 2 / 40% | 7 / 3 / 1 |
| Zone 3 | 7 / 3 / 40% | 8 / 3 / 60% | 9 / 4 / 1 |
| Zone 4 | 9 / 4 / 60% | 10 / 4 / 80% | 11 / 5 / 1 + 30% |
| Zone 5 | 11 / 5 / 80% | 12 / 5 / 1 | 13 / 6 / 1 + 50% |
| Zone 6 | 13 / 6 / 1 | 14 / 6 / 1 + 30% | 15 / 7 / 2 |

(common / uncommon / rare.) Beaches add a few: the island's after each expedition, and three in each Archipelago land.

**Makani's market.** Always on the counter: the ʻŌhelo tonic (2 clams), the Noni salve (2 limpets, 1 cone) and
the bestiary (1 trumpet, 3 tritons). Everything else rotates each time you come home, drawn from a pool that
grows as you clear levels. There are 2 shards and 1 talisman to begin with, then 2 and 2 after 3 levels, then
3 and 2 after 9:

| Enters the pool at (levels cleared) | Shard | Talisman |
|---|---|---|
| 0 | tribal (3 clam, 2 auger) | |
| 1 | fire (3 limpet, 1 cone) | |
| 2 | life (3 auger, 1 triton) | Kū, tribal (3 clam, 1 cone) |
| 3 | water (3 clam, 1 miter) | Ahi, fire (2 auger, 1 cone) |
| 4 | storm (2 limpet, 1 cone, 1 miter) | Ola, life (2 auger, 1 triton) |
| 5 | | Kai, water (2 clam, 1 miter) |
| 6 | glowing water (3 auger, 1 triton, 1 miter) | Uila, storm (2 limpet, 1 miter) |
| 8 | | ʻŌlino, glowing water (3 limpet, 1 miter, 1 cone) |
| 9 | blood (4 clam, 2 cone, 1 triton) | |
| 11 | | Mako, blood (3 clam, 2 triton) |
| 12 | celestial (4 limpet, 2 miter, 1 helmet) | |
| 13 | | Hōkū, celestial (1 helmet, 1 cone) |
| 15 | stone (4 auger, 2 triton, 1 trumpet) | |
| 16 | | Pōhaku, stone (1 helmet, 2 triton) |
| 17 | | Lā, plasma: the Twin Suns (2 helmet, 1 trumpet) |

## The world keeps up
- **Creature health** rises by zone (`hpMul`), bosses get one health bar per hero.
- **Creature damage** rises gently from Zone 3: ×1.15, ×1.3, ×1.45, ×1.6, ×1.75 for the end (`Gear.ZONE_DMG`),
  which the extra hearts from later suits and tempering more than cover.
- **Co-op:** two heroes face 1.75× the creatures and three face 2.5×, spread out, with +15% health (two
  heroes) or +25% (three); bosses get +85% health per extra hero (co-op boss fights run a little shorter than
  solo ones). Tested with
  three connected heroes on the new levels (the frenzy and the Storm Ray stay in step on every screen).

## Bosses and challengers
Health per hero, at one hero:

| Boss | Health | Notes |
|---|---|---|
| Lau-Poʻo, the hydra (Zone 1) | 640 | Its heads flinch back when struck; one strikes at a time (two once enraged) |
| Kahu-Ahi, the hive (Zone 1) | 900 | |
| Pāpaʻi-Loa, the spider crab (Zone 2, L2) | 1450 | Stab volleys, a returning claw sweep when enraged, foam bubbles that burst 3 then 2 |
| Kiʻi Huli-nui, guardian of the Heiau (Zone 3, L2) | 1400 | Untouchable while it wakes; open after a stomp, venting (×1.6); below 50% it contorts: six forking arms, fans of three, the bloom |
| ʻAnāʻanā, sorcerer of the Heart (Zone 3, L3) | 1500 | Life-drain: 20 health back per point of damage he (or his spells) deal, a fixed amount so it is fair at any number of heroes; darters called from the floor; below 66% spirits beside him; below 33% the death prayer, then spent (×1.6) |
| Kai-Uila, the Storm Ray (Zone 2, L3) | 2400 | Rings, called bolts, chain lightning, a dive and eruption, sweeps; it splits into a school that shares its health exactly (each ray carries an even share) |

- **Arenas:** a wave's creatures always come in inside the sealed arena, on ground that suits them, drawn in
  toward the heroes; any that end up outside are brought back in (`Level.arenaSpot`).
- **Duel Hall challengers:** Makani 560, Kamaka 900, Kahu Lā 720 health; poise (three quick hits stagger them),
  counters after a dodge or a guard, a lunge, and a second wind at half health.
- **Koʻi-Lua** was cut by 30% (`POW.lua` 1.4).

## Zone 3 creatures (health before the zone's 1.5 / 1.6 / 1.7)
Makini 250 (guards from the front; hooks in chains of up to four, a double quake, a split slab), Kiʻi Huli 140 (its stone halves turn blows from the front; open after a slam,
×1.6), the kahuna 96 (take him first: his ward turns three blows; his sunfall calls 3 pillars with his tribe near,
5 alone), the Kāhuli 85 (×0.35 while rolling, ×1.6 dizzy after), Aka the spirit 92 (untouchable in the dark, solid in the
light or while it strikes), Puaʻa-hao 170 (×1.6 dazed after charging into a wall). Ordinary blows take half a heart; slams, spikes, the sunfall, the
sun-lance, the rolling shell and wheel, the dive and the sorcerer's heavy blows a whole heart.

## Zone 4 creatures (health before the zone's 1.85)
The lion's mane jellyfish 360 (aquatic: struck only from the water; its ribbons sting half a heart, the sweep and
surge a whole heart; ×1.5 spent after a bloom), tiger sharks 120, kanapī 70, nests 90, hives 320, mites 26 (a mite
latched on slows your feet and blows by 10% each, 30% at most; a dodge or two hits throw it off).
The Geyser Basin (×1.95): deep wisps; Kanapī-Nui. The Obsidian Catacombs (×2.05): revenants 170, bone scarabs 12
(a ball is 14 a scarab, and bursts after four blows or at a third of its health), the blood bat 1900 (a bite in its
frenzy heals it 70).

## Kaʻimi's Manu (the clockwork bird)
One kit worn at a time, each tuned three times: Striker (5/7/10 damage every 1.8/1.45/1.15s, about 3 to 9 damage a
second: a little help, never the fight), Gatherer (fetches from 100/150/210px), Mender (half a heart every 32/24s,
then a heart every 18s, only when hurt). The striker comes with the bird; the others cost shells and a shard of their
element to build (earth, life), then 2 and 3 shards of it to tune. (Noelani's motifs are set aside in `js/stash`.)

## Hale Koa (the dojo)
The hut grows in phases. The materials that pay for each phase are still to be designed.
1. The hall: the weapon rack (the weapons you've earned), armour stands for every suit and cloth, training dummies.
2. The Duel Hall: partner duels (the only player-versus-player anywhere) and challengers among the freed islanders.
3. The Arena Wing's Creature Hall: call any creature you've met.
4. The Boss Hall: call any boss. Both halls flood (statue fountains) for sea creatures.

The test world (main menu) has all four phases and everything else.
