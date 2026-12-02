# Kuleana: Stage 1 (the island outside)

Open `index.html` in a browser (Chrome, Edge, Safari or Firefox). No server or install is needed.

**Surge:** Stormcaller, Glowtide and Starfall have ultimates (Tempest, Glowing Maelstrom, The Heavens). Land 3 full combos
with the weapon to fill its Surge diamonds; the next combo finisher becomes the ultimate.

**Controls:** WASD/arrows move, Shift run, J or left-click attack (keep pressing to combo), Space/K or right-click dodge-roll, Q/R/wheel/1-5 switch weapon, E talk/use, M mute.

**Title and saves:** the game opens on a title screen (Continue, New Game, Load Game, Settings) with three save slots. It autosaves when you arrive somewhere and every minute; Settings > Menu has Save game and Quit to title.

**Weapons:** every weapon you pick up (the dojo rack, Pele's shrine) is yours to keep. You carry up to **five**; the toolbar shows just those. If you own more than five, Kahu Lā asks you to choose your five before he sends you through the Sun Gate.

## What's here
- A walkable island built from the art in `docs/`, rendered as 32px-grid pixel art.
  - Ocean, beach, grass, lava rock and the carved glyph road use the textures cut from `hawaiian_outside_tileset`.
  - Palms, palm groves, taro, ferns and monstera come from `Trees_outside_decor` and `flora_outside_decor`; the
    hibiscus and plumeria bushes come from the tileset. Palms, taro and the flowering bushes get a hand-pixelled
    finish (rim light, shading, tinted outlines) and pre-rendered wind frames in `tools/build_assets.py`.
  - The bridge and the sun court are drawn in code using the colours and designs of the bridge tiles and `Solar_tileset`.
- Animation: waves roll in with white crests, foam washes up and back on the sand, the river flows,
  the water sparkles, plants and palms sway in wind gusts, leaves and petals blow past, and cloud shadows drift over.
- Two merchants at market stalls, crabs that scuttle away from you, butterflies, and a sealed temple gate
  (the dungeon entrance for a later stage).
- **Hale Koa, the training hut** (south of the market): the rack holds the weapons you've earned (all 19 in the
  test world), armour stands hold every suit and cloth (E to wear one you own), and straw dummies stand on the
  mat. The hut grows in phases: the **Duel Hall** (west) for partner duels and duels with the islanders you've
  freed, and the **Arena Wing** (east) with a Creature Hall and a Boss Hall where you can call anything you've
  met. Their carved tiki fountains flood a hall for sea creatures and drain it for land ones. Nobody dies in
  Hale Koa: brought down, you yield. See `DESIGN.md`.
- Weapons: Koa Blade, the Hawaiian ʻIhe, Pololū, Pāhoa, Newa, Leiomano and the Koʻi stone axe, Mako Fangs
  (slasher), the Ola Maul (life: roots split from the ground), Ember Heel (painterly fire kicks), Stormcaller
  (clouds and lightning), Tidecutter and Glowtide (water and its bioluminescent variant), Starfall (celestial),
  Pele's Grip (stone), Kākau Bands (tribal), Makau Kaula (chain-sickle), and Koʻi-Lua, the two-headed plasma
  battle axe (every element at once; the end-game weapon).
- **Ana ʻŌlino, the glowing sea cave**: walk into the opening in the south-east lava rock. The pool is a
  bioluminescent brush-stroke painting in the spirit of *The Starry Night* (strokes traced along swirling
  currents, light flowing along them). A whale shark and lemon sharks glide beneath as silhouettes, and the hero is
  a backlit silhouette too. Walk back up the tunnel to leave.

## The Sun Gate and the Volcanic Highlands
- The temple gate on the island leads into **the Sun Gate sanctum**, inside a dormant volcano. It has a sun plaza set
  in carved sandstone, stairs up both walls, a rope bridge over the volcano's dark throat, glowing crystals, braziers,
  sunlight shafts, and the great Sun Gate at the top. Talk to **Kahu Lā**, the keeper, to wake it. The sanctum is the
  hub; every area's sun gate brings you back here.
- **Volcanic Highlands** (the first expedition): ledges high above a jungle. Tall obsidian cliffs drop to real ground
  far below: a forest of the island's own palms, ferns, taro and hibiscus, hazed by the distance. Birds glide below
  you with their shadows on the canopy, mist drifts low, and gnats, butterflies and dragonflies fill the air. The route runs through an arrival court,
  a ledge, the **Sun Court** arena, a rope bridge to a crystal overlook, a ridge path, and **the Hollow of Kū**
  arena, ending at Pele's shrine (the Ember Heel) and a sun gate home.
- **Arenas:** stepping into one raises sun seals across its exits and the tribe leaps in, in waves. Clear them to
  open the way and get a few healing ʻōhelo berries (fallen enemies sometimes drop them too).
- **Enemies:** every attack has a pose, a gold spark and a sound before it lands.
  - The gecko and both tikis are the user's own sprites. The tikis' spear and blowpipe are cut from their sprites
    and rotated with RotSprite, so they can aim and thrust.
  - **Vine-Lasher:** hides as an ordinary island fern. It rises as a fern-green vine with a sun-crested head, then
    lashes, sweeps the ledge or spits thorn seeds. Hit it and it flinches and strikes back, or retreats underground
    and resurfaces somewhere else.
  - **Sun-Wisp:** a flame spirit with a comet tail. Its swoops get a short warning and can chain, it bursts in
    rings of fire, and its sparks home in. In pairs, wisps flank you, link a beam of light and sweep it across the
    ground to drive you into it.
  - **Tiki Spearman:** flanks with its tribe after a war cry. It lunges, jabs in threes and sweeps when you get
    behind it, and it **guards** blows from the front.
  - **Tiki Darter:** keeps its distance and shows its line of fire before it shoots. It volleys with other darters
    and lobs spore gourds; left alone, it fights up close.
- **Combat:** a dodge roll with invulnerability frames, *perfect dodge* slow-motion, and **Momentum**. Chain hits
  without getting hurt to fill it; tiers I–III make hits heavier and swings faster, and getting hit knocks it down.
  You start with the ʻIhe, Pāhoa and Newa; the dojo still lets you try everything.
- **Sound:** every sound is synthesised. The highlands has a jungle soundscape (cicadas, crickets, coquí frogs,
  birds, distant war drums). The sanctum breathes like a volcano: rumble, lava bubbling, steam, groaning stone, drips.
  - Elemental weapons carry their element through every swing: the Ember Heel ignites and roars, the Ola Maul rustles and creaks, the
    Tidecutter and Glowtide gush and bubble, and Starfall plays a plucked harp (Karplus-Strong strings).
  - Hits land with a distorted crunch and a sub-bass thud, and every enemy sounds like what it's made of.

## Co-op (up to 3 heroes)
- Press **Esc** for Settings (or **C** to jump to its Co-op tab). One player picks **Host a game** and shares the
  5-letter code; up to two others type it and press **Join**. Everyone needs to be online.
- Connection: browser to browser over WebRTC, as a star. Each guest talks only to the host, and the host passes on
  what each guest needs to know about the other. The free PeerJS broker (0.peerjs.com) only introduces players.
- The host runs the world (creatures, arenas, berries). Each hero moves and swings for themselves, and partners'
  swings play out on your screen. Doors, gates and exits take the whole party.
- Heroes are told apart by colour: the host wears red, the second hero gold and the third teal.
- **Scaling:** two heroes face 1.75× the creatures of a solo hero and three face 2.5×, spawned spread out instead
  of in clumps. Creatures get +25% health with two heroes and +40% with three. Bosses and
  mini-bosses (`boss: true`) get ×2 or ×3 health instead.
- **Checkpoints:** an ahu (stone cairn) stands outside every boss arena, and outside the last fight of a land with no
  boss (the one that opens the next land), on the way in. It lights as you pass it (or
  when the fight springs). Fall after that and you wake beside it with full hearts and the boss fight reset; everything
  else you did in the land stays done. In co-op it is used once every hero is down.
- **Knocked down:** in co-op, falling knocks you down. A partner revives you by standing over you and holding
  **E** (**USE** on a phone) for 3 seconds, and you get up with half your hearts. If everyone falls, the area
  starts over.

## Phones and tablets
- On a touch screen the game shows touch controls (`js/touch.js`): a floating thumbstick on the left half (push it
  far to run) plus **ATK**, **ROLL**, **USE** (hold to revive) and **WPN** buttons, with **MENU** and **CO-OP** at
  the top right. Play in landscape.

## Zone 1: Kahu Lā's globe and three levels
- Talk to **Kahu Lā** in the sanctum to open his **globe**. Each zone is an island on it, and its levels are pins.
  Pick a level (W/S or tap), press E (or tap again) and he sends the whole party there. Finishing a level's last
  arena reveals the next one on the globe. Progress is remembered in the browser, and in co-op the host's
  progress counts.
- **Level 1: Volcanic Highlands** (as before).
- **Level 2: Canopy Passes.** Dense forest on the volcanic mountain tops, linked by wide rope-bridge passes.
  - **Bush snakes:** long, slithering and quick. They coil, then strike for two hearts.
  - **The Pass of Winds** arena.
  - **The Thundering Ridge:** survive a gecko **stampede**. Herds charge across from every side while swarms
    press in, against a countdown.
  - **The Garden of Many Heads:** the mini-boss **Lau-Poʻo**, a mound of leaves with three vine heads that lash
    and spit on their own. Wound it to half and it grows a fourth head.
- **Level 3: The Scorched Crown.** Ash-burnt sand, lava cracks far below, crystals everywhere.
  - **Fire-dancer tikis:** twirl a staff burning at both ends. They spin into you, sweep, and throw rings of
    fire.
  - **Fire geckos:** curl into fireballs, roll at you, and leave burning trails.
  - **Sun-wisps** in numbers.
  - **The boss, Kahu-Ahi, the Bonfire Hive:** a burning honeycomb nest that wisps pour out of, with flare
    volleys and heat bursts. At half health it calls every wisp home and rises as one giant fire spirit.
- Bosses and mini-bosses get a health bar across the top of the screen, and ×2 or ×3 health with 2 or 3 heroes.

## Zone 2: the Archipelago
- **Level 1: The Outer Isles.** A wide map for exploring, creatures in pockets you can take on or slip past:
  a lone crab on the landing beach, a crab pack in the pebble cove, the tiki camp, sharks in the channels, rays in
  the east shallows. Two fights shut the doors: **the Feeding Frenzy** out on the Blue Road (a great school of
  fish arrives and the sharks and tiger sharks follow it in: survive 45 seconds) and **the Headland**.
- **Level 2: The Coral Atolls.** Rings of pink coral round lagoons, reef flats and coral gardens under the
  shallows, and a boxed-in fight in each atoll. The boss, **Pāpaʻi-Loa**, a giant Japanese spider crab, holds
  the island in the great atoll: stilt legs that stab, a sweeping claw, a trampling scuttle, foam, and crabs.
- **Level 3: The Thermal Cliffs.** East along basalt cliffs: the steaming shallows and their thermal sharks,
  up the stairs to the pueo roost (a flock that bombs and swoops together), down past a tiki camp, the Boiling
  Bay, and the boss **Kai-Uila, the Storm Ray**, made of many ray silhouettes, in a lagoon with no land at all.
- **Sea creatures** (sharks, rays, the Storm Ray) can only be struck from the water. Sharks line up and lunge,
  leap sandbars and beach themselves after you; a stranded shark can be struck by anyone. Rays arc current at
  anyone on the shore.
- Art from the concept sheets (`assets/sea_*`, cut by `tools/build_sea_assets.py`): pebbled sand, pink coral rock,
  basalt flagstones and columnar cliffs, reef flora, the crab, the brute and the pueo. Fish schools drift by
  under the surface. Each land has its own soundscape (gulls and whale song; snapping shrimp; steam, cliff wind
  and owls).
- The maps come from `tools/zone2gen.py` (run it after editing).

## Zone 3: the Ancient Ruins
- **Level 1: The Obsidian Pass.** The old road east through a gorge of black cliffs carved with the works of the
  people who lived here: temple fronts with stacked Kū-face pillars, statue niches, petroglyph panels, rock-cut
  stairs, cliff dwellings, a colossal head sunk in the sand. Every carving is weathered stone (`js/sculpt.js`: relit
  as relief, pitted, grimed, cracked, lichened). Pennant ropes overhead, slow in the lulls, streaming in the gusts.
  Fights: the Court of Statues, the Cliff Village, and the Gate of Kū (the Koa Blade).
- **Level 2: The Great Heiau.** Up the outside of a stepped temple the size of a mountain: seven tiers, stairs at
  alternate ends, a broken tier crossed on a rope bridge, the windward flank, the drummers' west bastion, and the
  summit court of **ʻIo-nui**, the great hawk (Koa Bark Mail). The temple drops away to a jungle floor in the map
  itself, as in the Highlands.
- **Level 3: The Turning Heart.** Inside the heiau, built round an old machine (a sun-clock of stone and brass)
  that the sorcerer ʻAnāʻanā has taken: warm torchlight in deep shadow, sun shafts through the roof, gears as tall
  as houses turning in the pits under the walkways, a sun-dial floor ringed with the thirty nights of the moon, his
  shrines, idol and cords of bone charms. The Gear Pit, the tribe's quarters, the Hall of Strings, the Gallery of
  Shadows, and his throne room, where Kaʻimi hangs in a cage.
- **New creatures:** Makini, the gourd-masked champion (the tribe's brute, redrawn: shark-tooth war club, guard,
  hook, slam, heaved slabs, the charge); the kahuna (white kapa and a kāhili: wards a fighter, calls down pillars of
  sun, spins up storms of burning feathers, sweeps a sun-lance, blinks away throwing feathers); Kiʻi Huli (a stone
  statue until you come close: then it splits open on brass gears, unfolds four legs, raises its head on a neck,
  scuttles, scythes, slams and sends spikes); the Kāhuli (a giant tree snail on the cliffs and temple faces: slime
  that slows, a rolling ricocheting shell, dizzy and open after); ʻiole rats in packs; the huila (a rolling gear
  wheel that ricochets and topples); Kiʻi Lewa (the sorcerer's marionettes on strings: blade whirls, dropped from
  above, crawling once cut low); Aka (shadows that can't be touched in the dark: keep to the light).
- **Bosses:** ʻIo-nui (hops, cocks its head, pecks and beats the wind at you; in the air out of reach, watch its
  shadow: dives, feather volleys, dropped stones; whirlwinds below half, chained dives below a quarter).
  ʻAnāʻanā, the sorcerer (a man not much taller than you: staff combos with a hex-ring slam, blink strikes, bone
  spikes, spiralling soul-fire, hex circles, clockwork kiʻi raised from the floor, shades of himself below 60%, the
  death prayer below 30%, after which he falls spent).
- Set aside for later zones (code kept, not used): the moʻo and Moʻo-Aliʻi, restyled as Gila monsters (Zone 5);
  Kanapī-Nui and the Halls of the Brood map (`D.halls`); the lantern jelly; Noelani (`js/stash`).
- Maps: `tools/zone3gen.py`. Art: `js/ruins3.js`, `js/heart.js`, `js/sculpt.js`.

## Zone 4: the Glowing Deep
- **Level 1: The Starwater Caves.** Obsidian caves under the island chain, painted like the Star Cave: blue-black
  rock catching the pools' glow, wet basalt floors, the old obsidian tiles with their glowing inlay. Pools of
  glowing water all along the way, painted live like the Star Cave's (strokes laid along a turning current, light
  running down them). The way crosses the water: you wade, and in the water you can be reached. The Drip Chamber,
  THE WADING GALLERY (tiger sharks in the channel), THE STAR POOL (a drowned causeway between the jellies), the Brood
  Hollows, THE MOTHER POOL.
- **Creatures:** the lion's mane jellyfish (vast: a scalloped crimson and gold bell, frilled oral arms and a mane of
  fifty tentacles trailing its length many times; it drifts in the deep pools as a silhouette under the light, its
  mane stings in the water, it lashes the mane at you and lets go rings of light; strike it from the water), tiger
  sharks, and the brood: mites, their nests, the kanapī centipedes.
- Opened by beating the sorcerer. Maps: `tools/zone4gen.py`. Art: `js/glowcave.js`; creatures: `js/deepfoes.js`.

## Kaʻimi's workshop and Manu
- Kaʻimi kept the heiau's machine until the sorcerer caged her. Freed, she raises a workshop on the island east of
  the forge: bamboo walls under an upturned canoe hull, a windmill of lauhala sails beside it. Inside: a flywheel
  belting a lathe, her bench with a half-built automaton, shelves of parts, a slate of chalked plans.
- **Manu**, the clockwork bird she builds you, flies at your shoulder in every land. Its kit, chosen and tuned at the
  slate (shells, and shards of the kit's element; three levels each): **Striker** (darts at the nearest creature and
  strikes), **Gatherer** (fetches shells, berries and shards from further off), **Mender** (brings you a berry now
  and then when you're hurt). `js/workshop.js`, `js/manu.js`, `Gear.MANU`.

## Performance
- Area ground is painted in 128px chunks on demand: what's on screen at once, the rest in spare frame time. Entering
  the Highlands went from about 1.1s to about 0.15s.
- Glows are cached sprites, and the canvas pixel ratio is capped at 2×.

## Sound
- Footsteps differ by surface: grass, dirt, sand, wood, tile/stone, and shallow water (ready for later areas).

## Progression, gear and the village
- **Weapons:** you start with the ʻIhe and Pāhoa. The first land of each zone gives a weapon (Zone 1: Newa from
  the Shrine of Kū; Zone 2: Leiomano; Zone 3: the Koa Blade). Planned: Makau Kaula (4), Pololū (5), Koʻi (6). Each
  weapon's power fits when it's earned (`DESIGN.md`).
- **Specials:** elemental weapons charge their special from the damage you deal (dummies count), then the next
  combo finisher unleashes it: Kākau (The Awakening), Stormcaller (Tempest), Glowtide (Glowing Maelstrom),
  Starfall (The Heavens), Ember Heel (Pele's Stride), Ola Maul (Wildwood), Tidecutter
  (Riptide), Mako Fangs (Blood Frenzy), Pele's Grip (Earthshaker), Koʻi-Lua (Nā Lā Māhoe, the Twin Suns).
- **Shards:** creatures sometimes drop a shard of their element (tribal: tikis; fire: fire-dancers, fire geckos,
  wisps, thermal sharks; life: vines, snakes, the hydra; water: crabs, sharks; storm: rays). Three make that
  element's weapon or cloth set at Kamaka's forge. The forge's Temper tab upgrades weapons and suits.
- **Armour:** one worn at a time. Six battle suits (one from each zone's second land), nine elemental cloth sets
  (from shards). Each changes your stats and the colour of your vest.
- **Shells (the currency):** common (clam, lance auger, Hawaiian limpet), uncommon (leopard cone, Nicobar triton,
  episcopal miter), rare (horned helmet, triton's trumpet). Creatures don't drop them: you earn a handful by
  finishing a level, more and rarer the harder the land (Zone 1 level 1: 3 common ... Zone 2 level 3: 7 common,
  3 uncommon and a rare). Repeat clears pay about half. A few wash up on beaches: the island's beach brings a new
  lot only after an expedition (at least halfway through a level): bare 35% of the time, otherwise 1-5 shells
  (70% common, 25% uncommon, 5% rare); each Archipelago land has 3 to find.
- **The village:** each zone's third land rescues someone. Zone 1: Makani the trader reopens his stall. Zone 2:
  Kamaka the smith raises his forge. Zone 3: Kaʻimi raises her workshop. More plots wait for later buildings.
- **Makani's trades:** heals and the bestiary always; shards and talismans that change each time you come home,
  from a pool that grows with every level you clear (the full table is in `DESIGN.md`). A common shell is worth
  about 1, an uncommon about 4, a rare about 15.
- **Battle prep:** before Kahu Lā sends you, choose up to five weapons, the armour to wear, and two items to
  pack (each heal or talisman takes a slot). In battle, only packed items can be used: H heals, T unleashes a
  talisman (its element's special, grander), Y picks which.
- **Inventory (I):** weapons in hand and owned, armour, shells, shards and items. The HUD shows your shells
  under your hearts. Settings has Gear and Bestiary tabs.

## The test world
- **Test World** on the main menu opens a sandbox: every weapon, suit, cloth and creature; heals and talismans
  that never run out; a free market; everyone rescued and every building up; the whole of Hale Koa; and 15 shells
  on the beach, at least one of every kind. Nothing in it is saved.

## Settings and controls
- **Esc** opens Settings (it pauses solo play). Tabs: Co-op, Controls (every gameplay control), Sound (volume and
  mute) and Menu (how to work the menu: Tab or ← → to switch tabs, Esc to close).
- Dialogue: pressing E while a line is still being written shows the whole line; the next press moves on.

## Project layout
| Path | Purpose |
|---|---|
| `tools/build_assets.py` | Slices `docs/` art into game sprites/textures → `assets/*.png` + `js/assets_data.js` |
| `js/world.js` | Island layout (coast, river, cliffs, road) and per-pixel ground baking, collision, minimap |
| `js/water.js` | Animated water shader (depth bands, swells, foam, swash, river flow) |
| `js/props.js` | Placement of trees/plants/rocks, procedural stalls/temple/tikis, wind sway |
| `js/cave.js` | The sea cave: layout, stroke-painted bioluminescent pool, sharks, ripples |
| `js/combat.js` | Every melee weapon, combo strings, hit detection, slash effects, hit-stop, shake |
| `js/dojo.js` | Hale Koa's hall: the weapon rack, armour stands, training dummies, the side doorways |
| `js/palette.js` | The master palette (generated by `tools/palette.py`; see `STYLE.md`) |
| `js/ruins.js` | Sun Gate ruin art: gates with flow-field sun discs, crystals, braziers, columns, shrine, Kahu Lā, sun seals |
| `js/levels.js` | Sanctum + Highlands: per-pixel terrain (island materials), cliffs, valley parallax, props, arenas, berries |
| `js/gear.js` | Shards, armour and cloth, shells (the currency), the shop's trades, items and the battle pack, the village |
| `js/forge.js` | Kamaka's forge: the island building, its interior, the smith |
| `js/sea.js` | Zone 2 water terrain, shore art, reef flora, fish schools and the frenzy, thermal vents |
| `js/dojowing.js` | Hale Koa's wings: the Duel Hall and the Arena Wing (fountains and floods, lecterns, duelists) |
| `js/assets_sea.js` | Zone 2 art cut from the concept sheets (generated by `tools/build_sea_assets.py`) |
| `tools/zone2gen.py` | Generates the Zone 2 maps → `js/zone2.js` |
| `js/enemies3.js` | Zone 2 creatures and bosses |
| `js/zone2.js` | Zone 2 level definitions (generated) |
| `tools/zone3gen.py` | Generates the Zone 3 maps → `js/zone3.js` |
| `js/zone3.js` | Zone 3 level definitions (generated) |
| `js/ruins3.js` | Zone 3 stone and carvings, props, pools, the air; the ruins painter for Zones 3 and 4 |
| `js/sculpt.js` | Weathered stone: carvings relit as relief, aged; Kū faces cut as true relief |
| `js/heart.js` | The Turning Heart's art: walls, gears in the pits and bays, the dial floor, shrines, props |
| `js/glowcave.js` | The Glowing Deep's caves and Star-Cave pools |
| `js/folk.js` | The figure painter for the new people and creatures: flat clusters, ink, a limb rig |
| `js/tribe.js` | Makini (the brute) and the kahuna |
| `js/clockwork.js` | Kiʻi Huli, the clockwork statue |
| `js/heiau.js` | The Kāhuli and ʻIo-nui |
| `js/heartfoes.js` | ʻIole, the huila, Kiʻi Lewa, Aka |
| `js/sorcerer.js` | ʻAnāʻanā, the sorcerer |
| `js/deepfoes.js` | The lion's mane jellyfish |
| `js/enemies4.js` | The brood (kanapī, nests, mites); the moʻo (set aside) |
| `js/enemies5.js` | Set aside for later zones: Moʻo-Aliʻi (the Gila) and Kanapī-Nui |
| `js/workshop.js` | Kaʻimi's workshop: the island building, its interior, Kaʻimi |
| `js/manu.js` | Manu, the clockwork bird |
| `tools/zone4gen.py` / `js/zone4.js` | Zone 4 maps (generated) |
| `js/stash/` | Set aside, not loaded: Noelani's house and motifs |
| `js/title.js` | Title screen and save slots |
| `js/enemies2.js` | Zone 1 levels 2–3 creatures: bush snake, stampede runner, fire gecko, fire-dancer, the hydra and the Bonfire Hive |
| `js/enemies.js` | Highlands creatures: AI, per-pixel bodies (verlet vine, flame wisp, carved tiki masks), projectiles |
| `js/audio.js` | Synthesised ambience and all sound effects (elemental weapon layers, harp, enemy voices) |
| `js/charart.js` | Hand-made hero (island warrior) + merchant pixel art |
| `js/net.js` | Co-op networking: host/join codes, up to 3 heroes (PeerJS over WebRTC, host relays) |
| `js/touch.js` | Touch controls for phones/tablets: thumbstick and action buttons |
| `js/menu.js` | Settings menu: co-op, controls, sound, menu keys |
| `js/main.js` | Game loop, player, camera, HUD, dialogue, co-op sync |

Colour and style rules are in `STYLE.md`; edit ramps in `tools/palette.py` and run it to regenerate `js/palette.js`.

After changing anything in `docs/`, rebuild the assets with `python3 tools/build_assets.py`. This needs Pillow and numpy.

Planned next stages (zones, the Sun Gate map, new levels and bosses, spot loading) are in `ROADMAP.md`.
