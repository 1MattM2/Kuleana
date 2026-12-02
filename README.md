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
  people who lived here: temple fronts with stacked Kū-face pillars, statue niches, petroglyph panels (kiʻi
  pōhaku), rock-cut stairs, cliff dwellings. Sand drifting over fitted flagstone courts, pennant ropes overhead, a
  rope bridge over a crevasse. Fights: the Court of Statues, the Cliff Village, and the Gate of Kū (the Koa Blade).
- **Level 2: The Great Heiau.** Up the outside of a stepped temple the size of a mountain: seven tiers, stairs at
  alternate ends, a broken tier crossed on a rope bridge, the windward flank (survive the owls), the drummers' west
  bastion, and the summit court of **Moʻo-Aliʻi**, the guardian lizard (Koa Bark Mail). The pass and the jungle lie
  hazy far below, moving slower than you (real depth).
- **Level 3: The Halls of the Brood.** Inside the temple, dark, lit by braziers and the brood's glow: obsidian glyph
  floors, basins of glowing water painted in moving brush strokes, nests and their growth spreading over floor and
  wall. The Hall of Pillars, the Pool Hall, the barracks, the Nest, the Sunken Passage, the relief gallery, and the
  flooded Hall of the Sun where **Kanapī-Nui**, mother of the brood, keeps Noelani in a cocoon.
- **New creatures:** Kiʻi Pōhaku (a statue that wakes: hops, slams, sends up lines of stone spikes; its front turns
  blows), the tiki kahuna (wards a fighter, calls homing spirit skulls, vanishes in smoke), the moʻo (runs the cliff
  faces out of reach, spits venom, drops on you with tongue and tail), the kanapī (a glowing centipede that tunnels,
  bursts up and coils round you), the lantern jelly (rings of light, stinging tentacles), brood nests that hatch
  mites. The tiki tribe (spearmen, darters, brutes, fire-dancers) fights here too.
- **Bosses:** Moʻo-Aliʻi (freezes and scuttles, cocks its head, does push-ups and flares its dewlap; a spear of a
  tongue, venom volleys, a tail that sweeps the court, a trampling rush; at half health it sheds its tail, which
  fights on, and climbs the temple wall to rain venom; at a quarter it is frantic). Kanapī-Nui (tunnels under the
  floor and the flooded court and bursts up under you; rears and strikes; rings you and closes the ring; lifts and
  slams, the glow pulsing off her; calls her brood; at the end bursts up again and again).
- The maps come from `tools/zone3gen.py`; the stone, carvings, props and air are `js/ruins3.js`.

## Noelani's kākau (the tattoo house)
- Freed in the Halls, Noelani raises her hale kākau on the island east of the forge. Inside: the ink table, the
  tattooing mat, potted ti, and the design sheets on the back wall, which fill in as she learns.
- **Motifs:** every great beast you beat teaches her its motif (she knows her own two from the start): Niho Manō
  (+6% damage), Honu (half knockback), Lau (catch your breath sooner and twice as fast), Ahi (momentum +25%),
  Pāpaʻi (+8% block), Uila (dodge roll back a quarter sooner), Moʻo (+1 heart), Kanapī (every 14 blows mend half a
  heart). Each is inked once for shells and glowing-water shards; then any three can be awake, swapped freely.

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
  Kamaka the smith raises his forge. Zone 3: Noelani raises her tattoo house. More plots wait for later buildings.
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
| `js/ruins3.js` | Zone 3 stone and carvings, props, glowing pools, the far world below the heiau, the air |
| `js/enemies4.js` | Zone 3 creatures (waking statue, kahuna, moʻo, kanapī, lantern jelly, nests and mites) |
| `js/enemies5.js` | Zone 3 bosses: Moʻo-Aliʻi and Kanapī-Nui |
| `js/kakau.js` | Noelani's tattoo house: the island building, its interior, Noelani |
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
