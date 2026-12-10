# Kuleana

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
  people who lived here, cut as true relief (`js/friezes.js`, `js/sculpt.js`): temple fronts with pilasters of Kū
  faces and roots hanging over them, niches where a seated ancestor is carved in the back wall, story panels (the
  voyaging canoe under the stars, a war procession, the shark and the turtle, Kū with his arms raised) in niho
  borders with ochre in the cuts, rock-cut stairs, cliff dwellings, and a colossal head toppled on its cheek with a
  fire of offerings burning in its mouth. Pennant ropes overhead, slow in the lulls, streaming in the gusts. Fights:
  the Court of Statues, the Cliff Village, and the Gate of Kū (the Koa Blade).
- **Level 2: The Great Heiau.** Up the outside of a stepped temple the size of a mountain: seven tiers, stairs at
  alternate ends, a broken tier crossed on a rope bridge, the windward flank, the drummers' west bastion, and the
  summit court where **Kiʻi Huli-nui**, the temple's guardian, wakes (Koa Bark Mail). The temple drops away to a
  jungle floor in the map itself, as in the Highlands. Kāhuli snails cling low on the walls, head-up, and start on
  you the moment they see you.
- **Level 3: The Heart of the Heiau.** The ancient inner temple, built from the user's own tile sheet
  (`tools/templegen.py`, `js/temple.js`): black stone and the old orange stone of the inner rooms side by side,
  carved friezes and glaring faces in the walls, great torches on carved posts and torches on the walls (their light
  flickers; the dark between is deep), ʻanuʻu oracle towers and lele offering stands, kiʻi totems, pillars, a
  golden altar. The Hall of Kiʻi, the Dark Between (the spirits' place), the Pens of Puaʻa-hao, the Court of the
  ʻAnuʻu, and the throne of ʻAnāʻanā, where Kaʻimi hangs in a cage. (The old gear version is kept as `gearheart`.)
- **Creatures:** the tiki warriors; Makini the champion and the kahuna repainted as carved tiki like the spearman
  and darter (`tools/tikigen.py`), the kahuna now crowned with a sunburst (from the user's concept); Kiʻi Huli (a
  stone statue that splits open on brass gears and scuttles at you: chains of blade swipes up close, backs off to
  send its spikes); the Kāhuli; Aka, the spirit (dark violet smoke with two death sickles: untouchable in the dark,
  reaps in chains, throws a returning sickle, sinks and rises behind you, whirls); Puaʻa-hao, the iron boar (charge,
  gore, stamp, steam).
- **Bosses:** Kiʻi Huli-nui, the temple's guardian (the clockwork of the statues grown giant: the temple's face on a
  ratcheting neck, eight legs, arms of lazy-tongs that shoot out in zigzags, sweeps, a stomp of spike lines, rolling
  saw-gears; below half it sheds its stone, its face splits on a brass face of many eyes, and six forking arms bloom
  in a turning star). ʻAnāʻanā, the witch doctor (in kapa with a staff of skulls; every wound he deals feeds him:
  the curse, the shadow rite with spirits beside him, the death prayer).
- Set aside for later zones (code kept, not used): ʻIo-nui the hawk (`js/stash/ionui.js`); the moʻo and Moʻo-Aliʻi,
  restyled as Gila monsters (Zone 5); Kanapī-Nui and the Halls of the Brood map (`D.halls`); the lantern jelly; the
  ʻiole, the huila and Kiʻi Lewa; Noelani (`js/stash`).
- Maps: `tools/zone3gen.py`. Art: `js/ruins3.js`, `js/heart.js`, `js/sculpt.js`.

## Zone 4: the Glowing Deep
- **Level 1: The Starwater Caves.** Obsidian caves under the island chain, painted like the Star Cave: tall
  blue-black walls catching the pools' glow (bare rock, no moss), wet basalt floors. Pools of glowing water all
  along the way, painted live like the Star Cave's (strokes laid along a turning current, light running down them).
  Every pool can be waded, and in the water you can be reached. The Drip Chamber, THE WADING GALLERY (tiger sharks
  in the channel), THE STAR POOL, the Brood Hollows (an infested place round a great hive), THE MOTHER POOL.
- **Creatures:** the lion's mane jellyfish, seen from above through the water as the Star Cave's whale shark is:
  a translucent shadow with plankton lit on its rim, a bell that clenches fast and coasts, and 56 hair-fine strands
  simulated in depth with the water's drag (streaming behind along its path, hanging into the deep when it is
  still). It swims past you and turns hard so the mane swings through you, spreads the mane over the water as a
  net and snaps it in (then hangs spent), and at half health rises (its colours show) and tears off pieces of mane
  that drift and sting. Strike the bell from the water. Tiger sharks, and the brood: mites (a bite that lands latches on and rides you: a dodge or two hits throw
  it off), their nests and hives (mites trickle out while they live, and two more spill from the wreck), the kanapī
  centipedes.
- The Starwater Caves have a second ground (drifts of black obsidian sand), and the **Infested Throat**: a passage
  walled with brood sacs you have to break to get through.
- **Level 2: The Geyser Basin.** A Yellowstone under the earth on the deep's dark obsidian (sinter only in patches
  and at the springs' rims): prismatic springs in rings of colour, banded canyon walls, geysers, spouters (small
  sinter cones that sputter and jet), mud pots and terraces. Kanapī-Nui moves under the basin, and that is why it
  erupts: where she passes the ground heaves in a travelling line of lifting slabs and glowing cracks, a long
  rumble builds (shaking, springs boiling, vents sputtering, steam thickening, the light warming), then THE DEEP
  ERUPTS (geysers and vents in staggered bursts, rolling steam, the brood catching fire one by one, red and
  frenzied, more pouring from the vents) and slowly settles. It happens by section, not on a timer: each arena
  wave is fought in one state (the next wave waits for the ground), the Terraces show her passing, the Mud
  Hollows erupt once you are among the pods, and her den erupts when she burns. THE BOILING FIELD, THE PRISMATIC
  SPRING (three waves each); the boss is **Kanapī-Nui**, mother of the brood
  (she tunnels under heaving plates of ground, bursts up out of craters, and at half health burns red and frenzied).
- **Level 3: The Obsidian Catacombs.** The islands' oldest dead: walls built course on course of obsidian skulls
  (and stretches of black brick), black cobbles and rough old stone, pools of blood, braziers of red fire, pillars,
  arches and ruins cut from the user's sheet (`assets/catacombs_tiles.png`, `tools/catagen.py`). The Ossuary Stair,
  THE HALL OF SKULLS, the Blood Gallery, THE NARROWS, the Blood Nest. Its creatures are blood things: the
  **skull-wall revenant** (the catacombs' warden: a tall hooded shroud lit only by a rim of brazier red, one long
  arm of black glass; it sinks into the skull walls and moves through them as a darkness with two eye-glints, its
  finger-bone chimes rattle, then a blade of shadow edged in red sweeps down the passage), **bone scarabs** (pour out of the walls all at once; left alive they roll up into
  **balls**, some already made; hit a ball enough and it bursts), and Aka the spirit.
- **Boss: ʻŌpeʻapeʻa-koko, the blood bat.** A vampire bat the size of a canoe, walking on its wrists with its elbows
  high, every point planted and stepping on its own as the spider crab's do. Wing slashes, charges, short flights
  and glides, hops back to scream. BLOOD FRENZY at half health: faster, two glides at a time, a bite that drinks
  (and heals it), and its sonar: rings of sound that bounce off the walls, weaker each bounce. Kaʻimi is in a cage
  in its nest.
- Opened by beating the sorcerer. Maps: `tools/zone4gen.py`. Art: `js/glowcave.js`, `js/geyser.js`,
  `js/catacomb.js`; creatures: `js/deepfoes.js`, `js/catafoes.js`, `js/bloodbat.js`.

## The secret levels (where the sky fell)
A star fell into each of the first lands, and where it lies the land goes wrong: the further in, the more the
creatures are warped toward the sky, until at the anomaly something celestial waits. They are found late and are as
hard as the lands you find them from. Each is a **timed run**: the clock (top left) runs until the anomaly's fight
begins (an ahu stands before it; the fight itself has no clock); run out and the rift casts you out. **Shells** lie
everywhere, many out of the way: each takes two seconds off your time, and none come home with you. Your time is
ranked (S to C) and your best is kept; the first win gives **two celestial shards** (six over the three).
- **The Starfall Wilds** (Section 1; Makani the Trader tells you of it once he is free and the Glowing Deep is
  clear). The highlands' jungle at night: the island's grass under the moon, warm only round the old trail's tiki
  torches, jungle thicket for walls; deeper in, veins of light in the earth, the ground opening onto stars, glass
  growing out of it, a meteor's crater. Its gecko and vine turn toward the sky (the gecko blinks in a streak of
  stars, the vine flings seeds that burst into motes); **Naheka-nui, the great python** (circles, strikes from an
  S, coils round you and squeezes, whips its tail); the **star-stalker** (backward-kneed, its skin the night sky,
  a crystal spear crawling with lightning); the **Eclipse Herald** (a split sun-and-moon mask: golden rays in one
  stance, crescents that hang and snap back in the other); the boss, **the Orrery Titan** (a star in turning brass
  rings with five worlds: syzygy beams after which the rings open; then its core collapses into a dark star that
  drags you in). `js/starfall.js`, `js/starfoes.js`.
- **The Drowned Star** (Section 2, Section 5's difficulty; Makani hears of it once the Wilds are done). Under the
  sea past the Archipelago: sand and reef in water light that darkens with depth, caustics, shafts of light, marine
  snow, kelp, sea fans, glowing anemones; then the sky's light in the water. Sharks and rays as they are; the
  **goblin shark** (jaws that shoot out of its head); the **cursed manta** (its back the night sky: an eclipse pass
  that drops stars, a dive); the **triton** (skewer combos, a channelled triple torrent); the changed **oarfish**
  (eyes opening all along it, a mouth split four ways); the Eclipse Herald; the boss, **the Nebula Nautilus** (jets
  and rams, burning ink, a spin that ricochets off the walls; then pearls along a golden spiral). `js/starsea.js`,
  `js/seafoes.js`.
- **The Hall of Tikis** (Section 3, hidden in the ruins; Makani tells of it once the Drowned Star and the Cooling
  Crust are done). A temple older than the heiau, where the third star came through the roof: the Hall of Turning
  Images (the clockwork kiʻi and the giant snails), the Star-Wound (the same creatures changed by the sky's light:
  violet, glittering, faster), the Eclipse, the Long Gallery (**the masked one**: a tiki mask grinning far too
  wide; it only moves when no one is looking at it), and the boss, **the Abomination** (a black human shape opening
  into mouths: screams in rings, bile, an arm that stretches to seize you, sinking and rising under you; past half,
  mouths open in the floor). `tools/tikihallgen.py` -> `js/tikihall.js`, `js/tikifoes.js`.
- The guardians are drawn after the user's concepts: the Orrery Titan is a carapaced alien with the star burning in
  its chest and its rings and worlds turning round it; the Nebula Nautilus a galaxy-filled shell with a plated beak,
  one huge red eye and many hooked tentacles. The Eclipse Herald is an alien of the sky's turning (a split
  sun-and-moon head, an eclipse in its chest).
- Maps: `tools/secretgen.py` -> `js/secret.js` (the first two).

## The story
Every section is threaded on one story, told in cinematic cutscenes (letterboxed, the camera moving, storybook
panels; hold Esc to skip). `js/cine.js` is the engine, `js/story.js` the scenes, `js/abyssstory.js` Section 6's.
- You come home by canoe to find Kuleana burned. The chiefess sends you after the people the raiders carried off,
  and after the witch doctor (ʻAnāʻanā) behind it. Each section's rescue leads to the next: Makani from the ember
  giant's ash (a way-stone charting the sea roads), Kamaka dug out of the sand (the Eye of Kū, which tunes the Sun
  Gate to the ruins), Kawika broken out of stone at home. The carving in the sea cave tells of the Plasma, the eight
  shards, the ninth chipped away; the chiefess's chant brings the stars down. Kahu Lā enchants you before the
  catacombs and is gone when you come back; Pono mends the shattered gate with a shard of every land.
- The witch doctor cannot be killed: you break his altar (a golden one that is a lie, then the true one, against
  the clock of his death prayer), and Kū comes out of the dark and takes him. `js/witchdoctor.js`.
- At the volcano's summit Kū feeds the shards to the fire, finds the ninth missing, and has Māui call up the fire
  bird; after her, Kahu Lā gives himself to the fire and the ward over Kuleana breaks. Home is a gorge.
- The gods are drawn in `js/gods.js`: Kū after the user's concept (lava flesh in basalt plates, glyph bands, a
  feather headdress, the double ice spear, a wall of fire), Māui with Manaiakalani on his shoulder.

## The village, its people and companions
- The village starts in ruins. **Pono** the builder is there from the start (palm scaffolding); he raises homes as
  you free people and bring him materials from the lands (wood, thatch, rope, stone, koa, obsidian: caches lie in
  every land, `js/caches.js`), and the chiefess's great hall, the dojo's wings and the gate. `js/village.js`.
  Every house has a room inside (`js/hale.js`). Coming home from a land, everyone with a house is indoors for the first while (look for the lit doorways); through the day they go in and out. Kawika's darkroom is on the ledge in Ana ʻŌlino once Pono puts it up.
- The people: **Aliʻi Nohea** the chiefess (her council and blessing once her hall stands), **Kahu Lā** at the gate,
  **Makani** (the market), **Kamaka** (the forge), **Kawika** (expeditions from his darkroom: explore for shells and
  shards, harvest koa, obsidian and rope), **Lehua** (brews tonics, salves and a māmaki draught that mends slowly;
  Makani stocks what she brews), **Kekoa** (war-chant talismans: spears from the sky, the war dance, a road of
  basalt spikes). They keep routines round the village. `js/trades.js`, `js/crafts.js`, `js/villageart.js`.
- **Companions** (`js/companions.js`): one villager comes with you to a land, trained in the dojo's left wing, with
  two weapons, armour and an item; each fights in their own way (Makani's bow, Lehua heals, Kamaka supports, Kawika
  goes for the strongest, Pono for the support creatures, the chiefess dodges, Kekoa is the best fighter). Revive
  them in time or they're sent home; Lehua's care gets them back out sooner.
- The Sun Gate stays dark until Kahu Lā wakes it; each section's portal is a kapa of its own colours
  (`js/portal.js`). The level select is a painted map of the islands, every land fogged until found
  (`js/worldmap.js`).

## Section 5: the Volcano
The ground is cut from the user's sheets (`tools/magmagen.py` -> `js/magmaart.js`) and painted by `js/magma.js`:
lava with drifting crust plates, crust that cracks and sinks under you, fissures that flare then open, ash drafts
that close in except near the glow, stalactites of black glass, rockfalls, lava bombs and wind at the summit.
`tools/zone5gen.py` -> `js/zone5.js`.
- **The Cooling Crust** (a maze of causeways over the fire; Pololū), **the Ash-Choked Lava Tubes** (the gargoyles
  asleep on the arches; **Moʻo-Ahi, the giant Gila monster**; Koʻi), **the Volcanic Ascent** (the moai heads, the
  aqrabuamelu; **ʻAlae-ahi, the fire bird**, in two lives: the ember crescent, burning feathers, the comet's dive;
  reborn white-hot from an egg of embers, the thousand blades, the sun dance, pillars of fire; Kekoa freed behind
  the cooled lava fall). Creatures: the magma gecko, the Gila monster, the flame-breathing tiki, the magma pelican
  (burns stick to you). `js/magmafoes.js`, `js/phoenix.js`.

## Section 6: the Abyss
Down the gorge where the village stood (`js/abyss.js`: flagstones of the old ones cut with glowing glyphs, bone
and moss, chasms with motes rising out of the dark). `tools/zone6gen.py` -> `js/zone6.js`.
- **The Labyrinth Below**: one of three mazes each time; the people by a fire at the bottom of the fall; scouts
  fill in the fogged map; something with your face runs on ahead; the people are taken one by one; Māui shows
  himself; **the Mirror** (a golem with your shape burning in it that moves as your reflection and swings your
  strongest weapon; one to a hero in co-op).
- **The Arena of the Gods**: an old man offers to carry your burdens (walk away and he stops you: you already knew);
  everything is taken and the celestial weapon broken into three. The people watch from a nook; Kamaka reforges your
  weapons from the pieces that drop; the rift brings **the Amalgam** of the three sky guardians (six celestial
  shards); **Hāmaʻa Lā**, the plasma hammer, and the white cloth; the seal only the hammer breaks.
- **The Great Hall**: the gulch (the hog man, the green lady), a shrine, **Māui** in two forms (the hook on its
  line, snares, the hawk; islands fished up out of the floor, the snared sun), the abyssal hall, and **Kū** in three
  stages. The ending.
- Creatures: wall spiders and their brood, the Void-Wake Stalker (its wake drags your feet sideways), the aikanaka,
  mimics. `js/abyssfoes.js`, `js/godfoes.js`.

## Kawika the photographer
- Freed from stone in the Heart of the Heiau (Kahu Lā's sun chant and Kamaka's hammer break him out at home). He makes a camp on the ledge over the Star
  Cave's pool: a red kapa cloth hung along the back (no lamps: the pool's light is the only light) with his chart of
  the islands and his best prints pinned to it, prints drying on a cord between two poles (new ones come up as they
  develop), a crate of developing trays, a big camera on a tripod aimed at the pool, his bedroll and satchel. He
  rocks the trays, pegs prints, photographs the pool, studies the chart, sits at the edge. Once Pono builds his
  darkroom he goes out on expeditions (`js/crafts.js`). `js/darkroom.js`.

## Nalu's landing: the dock, the ponds, fishing
- Once Kawika is home, Pono can rebuild **the canoe landing** on the south beach (before that it's a line of rotten
  stumps and an old hull turned over on the sand): a koa pier on pilings out past the break with a T at its end, lanterns,
  an outrigger on the sand, and four **loko iʻa** fishponds walled in dry-stacked basalt with wooden grates. The next
  time you come home from a land, **Nalu** the old fisherman has moved in (`tools/npcgen.py` draws him). He gives you
  a rod and runs the landing (talk to him): your creel, the ponds, eggs, and talismans carved from big fish.
- **Eggs.** From then on, creatures in the lands sometimes drop an egg (reef-fish roe, a jelly polyp, a ray's case, a
  shark's purse, an oarfish pearl; bosses half the time). Kawika's new *Beachcomb* expedition brings driftwood and
  rope, and a whale shark's egg case the first time (sometimes after). Set an egg in a pond: it hatches when you're next
  home from a land, and grows up after the one after. The ponds hold eagle rays (flapping, spotted), reef sharks, moon
  jellies (pulsing, translucent), an oarfish (a silver ribbon with its red crest, glowing at night), a whale shark
  (only in the great pond, with its remoras) and schools of reef fish that breed and can be thinned for the creel.
- **Fishing** (`js/fishing.js`): stand on the T and press E. Choose bait (B changes it): common shells draw the reef fish,
  uncommon shells the open-water fish, a shard the legends. Hold J to load the rod, let go at the top, A/D to aim.
  Nibbles dip the float; strike (J) when it goes under. Then a tension gauge: keep it in the green and the fish tires;
  reel when it rests or turns, let it run when it runs (the drag gives it line; reel against a run and the line
  snaps), hold the rod against the way it swims (A/D) to tire it faster, and keep some tension or the hook falls out.
  Every fish fights its own way: reef fish (iʻa) dart; uhu nibble the bait away before they bite; hāpuʻupuʻu dive for the
  rocks; ʻahi run and run; mahimahi zigzag; aʻu leap (S: drop the rod, stop reeling); makua are a dead weight; the
  legendary hīnālea nui holes up in the reef (side pressure pulls it out) and the mūheʻe nui inks the gauge, jets and
  grabs the line. Each catch gets a card with its size and your best.
- **Fish are for:** eating (one meal at a time, for the next land: hearts, speed, critical, block or mending, by fish),
  Lehua's best heals (*Iʻa broth*, *Lāʻau kai*: a full heal and then mending), and Nalu's talismans (`js/dock.js`): the ʻAhi
  (a school of tuna of light tears down a lane three times), the Aʻu (a swordfish of light bursts from the ground and
  spears down a line) and the Mūheʻe (the giant squid's arms rise out of an ink pool round you and crush in twice).
- Art: `js/fishart.js` draws every fish from its real shape (side views for the cards and leaps, top-down swimming
  bodies for the water and the ponds).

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
| `js/dock.js` | Nalu's landing: the pier, the fishponds and their creatures, eggs, meals, fish brews and talismans |
| `js/fishing.js` | The fishing minigame: casting, bites, the tension fight, each fish's behaviour, the catch card |
| `js/fishart.js` | Every fish drawn from its real shape: side views and swimming top-down bodies |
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
| `js/heart.js` | The old gear Heart's art (kept for `gearheart`): props shared with the new Heart (lamps, the cage) |
| `js/temple.js` | The Heart of the Heiau: the user's temple tiles, black and orange stone, torches, shrines, props |
| `js/templefoes.js` / `js/templeart.js` | The sun kahuna, Aka the spirit, Puaʻa-hao, ʻAnāʻanā, drawn from the user's art (`tools/templegen.py`) |
| `js/friezes.js` | Carvings as true relief: story panels, ancestor niches, pilasters, the toppled colossus |
| `js/guardian.js` | Kiʻi Huli-nui, the Heiau's guardian |
| `js/tikiart.js` | Makini and the kahuna as carved tiki (`tools/tikigen.py`) |
| `js/glowcave.js` | The Glowing Deep's caves and Star-Cave pools |
| `js/folk.js` | The figure painter for the new people and creatures: flat clusters, ink, a limb rig |
| `js/tribe.js` | Makini (the brute) and the kahuna |
| `js/clockwork.js` | Kiʻi Huli, the clockwork statue |
| `js/heiau.js` | The Kāhuli |
| `js/heartfoes.js` | ʻIole, the huila, Kiʻi Lewa (set aside); Aka's first form (redrawn in `js/templefoes.js`) |
| `js/sorcerer.js` | ʻAnāʻanā, the sorcerer (a gaunt kahuna in a gourd mask; all his blood and hex magic) |
| `js/vfx.js` | Shared layered attack-effect pieces (shaded puffs, flames, drops, splashes, pools, cracks, shockwaves, smears, beams) |
| `docs/CREATURE_PROCESS.md` | The process every creature, boss and attack goes through (also the `creature-pass` skill) |
| `js/starfall.js`, `js/starfoes.js` | The secret levels' run, and the Starfall Wilds and its creatures |
| `js/starsea.js`, `js/seafoes.js` | The Drowned Star and its creatures |
| `js/enemies4.js` | The brood (kanapī, nests, hives, mites that latch on); the moʻo (set aside) |
| `js/enemies5.js` | Set aside for later zones: Moʻo-Aliʻi (the Gila) and Kanapī-Nui |
| `js/darkroom.js` | Kawika's darkroom in the Star Cave |
| `tools/npcgen.py` / `js/npcart.js` | Kawika and Kaʻimi, hand-pixelled (generated) |
| `js/geyser.js` | The Geyser Basin: springs, crust, walls, its moods and eruptions, the deep wisp |
| `js/catacomb.js` / `js/cataart.js` | The Obsidian Catacombs, from the user's sheet (`tools/catagen.py`) |
| `js/catafoes.js` | The skull-wall revenant, bone scarabs and their balls |
| `js/bloodbat.js` | ʻŌpeʻapeʻa-koko, the blood bat |
| `tools/zone4gen.py` / `js/zone4.js` | Zone 4 maps (generated) |
| `js/lionsmane.js` | The lion's mane jellyfish |
| `js/cine.js` / `js/story.js` | The cutscene engine; the story's scenes |
| `js/ui.js` / `js/trades.js` / `js/crafts.js` | Menu panels; what each villager does for you |
| `js/village.js` / `tools/villagegen.py` / `js/villageart.js` | The village: plots, projects, routines; the villagers' sprites |
| `js/iteminfo.js` | What each weapon, suit, heal and talisman is and does (its element, its numbers), for the hover cards in the menus |
| `js/hale.js` | The houses, each built in its own style, and a room inside each (the great hall's story panels, Pono's plans and materials, Lehua's herbs and hearth, Kekoa's training ring); who's at home and when |
| `js/companions.js` | Companions in the lands |
| `js/caches.js` | Material caches in the lands |
| `js/portal.js` / `js/worldmap.js` / `js/mural.js` | Kapa portals; the painted map; the carving in the sea cave |
| `tools/magmagen.py` / `js/magmaart.js` / `js/magma.js` | Section 5's ground and hazards |
| `tools/zone5gen.py` / `js/zone5.js` | Section 5 maps (generated) |
| `js/magmafoes.js` / `js/phoenix.js` | Section 5's creatures; the fire bird |
| `js/gods.js` | Kū and Māui as the cutscenes and fights draw them |
| `js/abyss.js` / `tools/zone6gen.py` / `js/zone6.js` | Section 6's ground; its maps (generated) |
| `js/abyssfoes.js` / `js/godfoes.js` / `js/abyssstory.js` | Section 6's creatures; the Amalgam, Māui, Kū; its story |
| `tools/tikihallgen.py` / `js/tikihall.js` / `js/tikifoes.js` | The Hall of Tikis and its creatures |
| `js/witchdoctor.js` | ʻAnāʻanā redrawn after the concept, and his altar fight |
| `js/stash/` | Set aside, not loaded: Noelani's house and motifs, ʻIo-nui the hawk |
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
