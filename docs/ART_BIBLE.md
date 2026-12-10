# Kuleana Art Bible

How to make anything new in Kuleana look as if it came from the same hand as the best of what is already here.
Every section is built from the pieces the player named as their favourites, and only from those. When this
document and an older note disagree, this document wins. `STYLE.md` holds the palette and the general rules;
`docs/CREATURE_PROCESS.md` holds the review gates for creatures. This file says **what each kind of thing looks
like, how big it is, how it is built, step by step, and what to avoid.**

Read **Part 0** before anything. Then read the section for the thing you are making, and run the **Part 12**
checklist before calling it done.

---

## Part 0. The look in one page

Kuleana is **crisp, warm, top-down 3/4 pixel art at one art pixel per game pixel on a 32px tile**, seen at 2x on
screen. It looks hand-made because it is built from *real things*: real planks with grain and nails, real
animals with real anatomy, real water that drifts and foams. Nothing is a symbol standing in for a thing.

The seven laws (break one and the piece will look "AI"):

1. **One pixel scale.** Every pixel of every sprite, tile, effect and boss is the same size as the hero's
   pixels. A boss is *more* pixels, never *bigger* pixels. (Kū broke this: his body was drawn in 3-4px blocks.)
2. **Every surface has a structure of its own**: grain, weave, beads, scales, strata, cobbles, lace, brush
   strokes. Never noise, never a flat fill, never a smooth gradient.
3. **Ramps, not colours.** Every material is a 4-6 step, hue-shifted ramp (cool deep shadows, warm lights)
   from `tools/palette.py`. Gradients are made only with the 4x4 Bayer dither (`PAL.bayer`).
4. **Light from the top-left.** Top and left edges are a step lighter, bottom and right a step darker, cast
   shadows fall down-right. The outline is a dark tint of the thing (sel-out), never pure black.
5. **A real thing underneath.** Every creature is a real animal (or the nearest real one to a myth) built from
   its anatomy and moving with its real gait or stroke. Every building is a real Hawaiian building type built
   from real materials. Every effect behaves like a real element (water splashes and drains, fire licks and
   smokes, stone cracks and dusts).
6. **Motion is simulated, eased and layered.** Springs, verlet chains, spines traced from position history,
   planted feet with IK. Idle is slow, action is sharp, everything trails and settles. Nothing loops visibly.
7. **Detail is earned at 1x.** If a detail cannot be read at native scale next to the hero, it is clutter.
   Fewer, bigger, clearer shapes; then texture inside them.

The hero is the ruler for everything: **24x32 px**, chibi (head about 40% of the height). A 32px tile is a
little wider than the hero. Every size below is given against those two.

---

## Part 1. Characters and NPCs

**Love:** the hero (`js/charart.js`), Kekoa the warrior, Lehua the healer (`js/villageart.js`, made by
`tools/villagegen.py`), Kamaka the smith (`js/forge.js`, `kFrame`).

### What they look like
- **Frame:** exactly 24x32. The body fills rows 0-27, the legs rows 28-31, feet on the bottom row. Front, back and
  side views; three leg frames (still, step A, step B). The arms are separate on the hero so they can swing.
- **Proportions:** chibi. Head about 13-14px tall and 12-14px wide; the torso about 9px; short legs (4 rows).
  Shoulders barely wider than the head.
- **Face:** two dark eyes of 1-2px with **one white shine pixel** each, a 1-2px mouth in a dark warm red
  (`[120,62,52]`), cheeks given by a single skin-light pixel. Soft and friendly, never realistic, never creepy.
- **Outline:** a 1px warm near-black `[36,24,30]` round the whole figure, broken only where light hits hair.
- **Skin:** 3 tones (shade, base, light), warm brown, e.g. `S [138,84,56]` / `s [178,114,74]` / `k [206,142,98]`.
- **Hair:** near-black with one cool mid and a 1-2px shine band.
- **One signature colour and one signature silhouette piece** per character, readable from across the screen:
  - the hero: red headband with two **flapping tails**, teal vest, shark-tooth necklace;
  - Kekoa: the **red-and-yellow feathered war helmet** (mahiola crest), bare chest, red malo;
  - Lehua: **long black hair to the hem** with a red hibiscus, white dress with one green leaf motif;
  - Kamaka: **topknot tied with red kapa**, thick black beard, kākau bands on the arms, leather apron.
- **Clothes** are 2-3 tone blocks with one small motif (a triangle band, a leaf, a buckle pixel), never patterned
  all over.

### Steps
1. Write the person in one line: who, job, one signature piece, one signature colour.
2. Block the silhouette in black at 24x32. The head and the signature piece must read as one shape.
3. Lay the 3-tone skin and the clothing ramps (2-3 tones each). Light from the top-left: left cheek and left
   shoulder get the light tone.
4. Eyes with shine pixels, mouth, then the outline.
5. Make all three views and three leg frames in the generator (`tools/villagegen.py`), never by hand-editing the
   JS output.
6. Check it at 1x next to the hero and the other villagers: same head size, same outline weight, same saturation.

### Animation
- Walk: 3 leg frames plus a 1px body bob. Moving parts (headband tails, hair, cloth hems) are springs driven by
  speed and the shared wind (`K.W`), so they flap harder when running and in gusts.
- Idle: a breath (1px rise every 1.5-2.5 s, never in sync between characters).
- Work loops (the smith's hammer, the builder's saw) are a 3-4 key pose cycle with an impact frame and a
  particle (spark, chip, dust) on the impact.

### Avoid
- Realistic proportions or long legs; small heads; faces with more than a few pixels.
- Pure black outlines or a coloured outline round everything.
- More than one accent colour competing; patterns that fill the clothes.
- Tall "boss-scale" NPCs: villagers are the hero's size.

---

## Part 2. Buildings, outside

**Love:** Hale Koa the dojo, Pono the builder's workshop, Kekoa's hale (`js/hale.js`, `js/dojo.js`, `js/world.js`).

### What they look like
- **Size:** a house is 3-5 tiles wide (96-160px) and 2.5-4 tiles tall including the roof. The door is about 1.2x
  the hero's height and a little wider than the hero.
- **View:** the same top-down 3/4 as everything: the roof seen from above and in front, the front wall facing the
  camera, no visible side wall (or a sliver). Never a pure side elevation, never isometric.
- **Real Hawaiian building types with real materials:**
  - the dojo: a thatched hale with **woven lauhala walls** (a visible over-under weave), heavy dark posts at the
    corners, a **red curtain** in the doorway, a thick pili-grass roof with a ragged hem;
  - the builder's shed: open-fronted **posts under split boards weighted with stones**, a plank deck, a hoist with
    a hanging log, timber stacked beside it (the stacked log pile);
  - Kekoa's hale: **walls of black logs**, a steep **smoke-dark thatch** with its rafters crossed above the peak
    like spears, a **band of shark teeth** under the eave, a carved war mask over a red curtain, crossed spears by
    the door.
- **Roofs:** thatch is drawn as overlapping rows of grass bundles, each row 3-5px tall, light on its top edge and
  in shadow under the row above; the ridge has a cap or a lei of feathers. Boards are 4-6px wide planks with a lit
  left edge and a dark joint.
- **One accent colour** per house (the red curtain, the red-and-black teeth band), the rest in natural material
  ramps (`koa`, `lauhala`, `bark`, `obsidian`, thatch browns).
- **Ground contact:** a soft dark shadow down-right (dithered, not a flat ellipse), a stone kerb, a step or a
  paepae platform, plants and stones growing up against the walls.
- **Life:** the doorway lights warm when someone is home; smoke from a fire; cloth that moves in the wind;
  a tool, a drum, a canoe or a log beside it. Every house tells you who lives in it.

### Steps
1. Choose the real building type and the 2-3 real materials. Write who lives there and the one object outside
   that says so.
2. Block the silhouette (roof mass, wall, door) at 1x on the grass. The roof is the biggest mass.
3. Paint each material with its structure: thatch rows, weave, plank grain with nail pixels, log ends with rings.
4. Light from the top-left; eave shadow on the wall (2-4px band); door interior a deep warm dark.
5. Add the accent and the identity props; ground it with the shadow, kerb and plants.
6. Look at it on the island beside Hale Koa. If it is the only thing without texture, or the brightest thing on
   screen, fix it.

### Avoid
- Smooth flat walls, gradient roofs, perfectly symmetric facades with no props.
- Saturated primary colours on whole walls (the forge's flat black block and orange slab door is the weak one).
- Buildings floating on the grass without shadow, kerb or growth.

---

## Part 3. Interiors

**Love most:** **Kamaka's forge** (`js/forge.js`, the best room in the game). Then Hale Koa's dojo
(`js/dojo.js`) and the **great mat in the chiefess's hall** (`js/hale.js`, "the great mat").

### What makes the forge the best
- **A floor of irregular basalt flagstones** (Voronoi cells, 20-40px across), each stone with its own tone from
  the obsidian ramp, a lit top-left edge and a dark mortar gap, so the floor is a pattern of *objects*, not a
  texture.
- **A single strong light source** (the furnace mouth of living magma) that **warms everything near it**: the
  stones go orange toward it, a cone of light falls on the floor, embers drift out of it. Away from it the room
  falls into cool dark. The doorway casts its own soft cone of daylight in from the bottom.
- **The room is full of things that belong there, each one a small object with its own shading:** the anvil with
  sparks, a quenching trough of blue water with steam, a coal heap, a workbench with tools, a barrel, a grindstone,
  stacked logs, a weapon wall, an armour stand, a row of shard pots. Props sit on the floor with shadows; none of
  them float.
- **Things move:** fire breathes, embers rise and fade, steam curls off the trough, the smith works.

### The dojo and the great mat
- **Koa plank floor:** planks run left-right, 8px tall rows, staggered joints, 4 tones (`#5a3220 #6c3c24 #7a4628
  #86502e`), grain lines and a few knots and nail pixels.
- **Woven lauhala mats:** a fine diagonal over-under weave in straw tones with a **border** (the great mat: a
  repeating band of **red, black and gold triangles**, 6-8px deep, outlined in a dark line).
- **Walls:** the back wall is shown face-on, about 2.5-3 tiles tall, with heavy posts, a top beam and the room's
  banners on it. Side walls are a narrow strip (bamboo or posts).

### Steps
1. Decide the one light source and where it is. Decide the floor material and its structure.
2. Paint the floor first as structure (stones, planks, weave), then lay the light over it (warm near the source,
   cool and dark away), dithered.
3. Back wall face-on with its material and 1-2 hung things (banners, tools, weapons). Doorway light cone at the
   bottom.
4. Furnish with 6-12 objects that the person who lives there would really have, each shaded and grounded.
5. Add the living layer: fire, embers, steam, dust in the light, the resident's work loop.

### Avoid
- An empty floor with a texture and a person in it. A room with no light source. Even, shadowless lighting.
- Repeating one prop. Props at a different pixel scale from the floor.

---

## Part 4. Tiles and ground

**Love:** the dojo's wood and carpet, the island's **orange sun tiles** and **tan tiki-glyph tiles**, the
**volcanic rock**, **sand**, **shell/rocky sand**, the **coral** ground, the **orange and black temple tiles** of
Section 3, the **white sinter** of the geyser basin, **grass**, the **obsidian cobble** of the catacombs, and the
**grey cobbles** of the heiau ascent (Section 3, level 2).

### What they share
- **32px tiles that never show their repeat.** Textures are looked up with per-patch offsets (`patchIdx`) or
  painted per pixel from world coordinates, so the same 32x32 never sits next to itself.
- **A unit you can count.** Sun tiles: octagons with small diamond keys. Glyph tiles: carved panels with
  hieroglyph-like reliefs. Cobbles: irregular polygon stones 16-40px across. Temple tiles: fitted square slabs with
  spiral and zigzag carvings, some cracked. Sinter: big pale plates broken by dark cracks.
  Every one has a *unit* (a stone, a slab, a plate, a shell, a blade of grass) that reads at 1x.
- **Each unit is lit as an object:** lit top-left rim, dark bottom-right rim, its own tone within the ramp, and
  a dark gap (mortar, crack, shadow) between units.
- **Edges are treated:** where two grounds meet, one eats into the other with a noise-perturbed, *pixel-stepped*
  edge; grass overruns stone; sand has a darker wet band at the sea; the carved path has a kerb.
- **Life on top:** moss and vines creeping over slabs (the green flecks on the glyph tiles), shells and pebbles in
  sand, tufts and tiny flowers in grass, a few cracks and broken pieces.
- **Natural grounds** (grass, sand, rock) use the user's own source textures (`assets/tex_*.png`) on their native
  pixel grid; grass blades and sand ripples are the structure.

### Steps
1. Find the real material and its unit. Decide the unit size (cobbles 16-40px, slabs 32px, plates 40-80px).
2. Lay the units (a grid for carved things, Voronoi cells or the source texture for natural ones).
3. Give every unit its own tone (hash per cell), its lit and dark rims, and the gap between units.
4. Carve or mark a few units (glyphs, spirals, cracks), never all of them: 1 in 4 to 1 in 8.
5. Treat the edges with the neighbouring grounds; scatter life (moss, shells, pebbles, tufts).
6. Walk across it in the game at 1x. If you can see a 32px repeat, or it reads as noise, go back to step 2.

### Avoid
- Noise as texture. Flat fills with a speckle. Perfect straight-line edges on natural ground.
- Large plain areas with no unit (the "smooth sheet" look). Seams at tile borders.
- Saturation spikes: ground is mid-value and calmer than the creatures that walk on it.

---

## Part 5. Water

**Love:** all the water, and **the bioluminescent water above everything** (the Star Cave pool, `js/cave.js`,
and the Starwater Caves' pools, `js/glowcave.js`). Ocean and river: `js/water.js`.

### Ocean and river
- **Depth bands from the shore:** deep blue-teal, mid, shallow turquoise, a very shallow band, then the swash.
  Each band is a 4-tone ramp.
- **Two copies of the water pattern drift past each other** for a shimmer that evolves, never a sliding scroll.
- **Swells** roll in as pale crest lines every few seconds; **the tide** rushes up the sand fast, drains slowly
  and leaves a lace of foam. Sparse sparkles. Rivers flow downstream with faint flow lines and bank foam.
- **Slow.** Water at rest is the slowest thing on screen.

### Bioluminescent water (the benchmark)
- Painted as **thousands of short brush strokes laid along a swirling flow field** (point vortices with a little
  sink, the shore steering the flow), like The Starry Night but in pixels.
- **Three colour families** (night blue, teal, violet), each a 5-6 step ramp. Light **runs along each stroke in the
  direction of the current** (palette colour-cycling), breathes slowly, and **flares into rings** where something
  touches the water (drips, footsteps, fins). The edges of a pool are the brightest.
- Creatures in it are **silhouettes** darkening the water, their rims catching its glow.

### Steps (for any new water or liquid)
1. Decide its depth bands or its flow field. 2. Build two layers of motion at different rates.
3. Add the events (swells, ripples, flares) that respond to things. 4. Keep it slow and in its ramps.

### Avoid
- A scrolling texture. Uniform flat blue. Fast water. Glow everywhere at once (keep it to strokes and edges).

---

## Part 6. Walls and cliffs

**Love:** the forge's walls, the dojo's walls, the **skull walls** of the catacombs, the **cliff walls of Section 4
level 1 with blue hints** (the Starwater Caves), the **banded multi-coloured walls of Section 4 level 2** (the
Geyser Basin's rhyolite), and the **walls climbing the temple in Section 3 level 2** (the heiau).

### What they share
- **A wall is a face you see, 2-3 tiles tall (64-96px), above the floor line**, with a lit top lip (the rock's
  top seen from above) and a dark line where it meets the floor. Height reads as real depth.
- **Courses and units, like tiles:** skull walls are rows of obsidian skulls (each skull shaded as an object:
  dome lit top-left, eye sockets dark); the heiau walls are dressed stone courses with friezes and moss hanging in
  **single strands**; the forge walls are obsidian blocks; the dojo walls are posts and woven panels.
- **Natural walls are strata:** the basin's rhyolite is **banded** (cream, ochre, rust, rose) with white mineral
  bleeding down from the top and fracture lines across the bands; the Starwater cliffs are blue-black rock whose
  faces **catch the pools' glow in thin cyan veins**: dark mass, a few bright hints. The hints are the point:
  1-2px lines of colour where light catches, never a fill.
- **Overgrowth and wear:** ivy as single strands with alternating leaves, never solid bands; chips, cracks,
  stains, a broken course.
- **Walls line up with the floor grid** and with each other at corners; no gaps, no overlaps.

### Steps
1. Choose the unit (skull, block, course, stratum) and the wall height. 2. Paint the courses with per-unit tone.
3. Light: lit lip on top, shadow under each course, darker toward the foot (or toward the glow, if lit from below).
4. Add the accent light (cyan veins, mineral bleed, torch glow) as thin lines and small areas.
5. Wear and growth. 6. Check every corner and the joins with the floor.

### Avoid
- Flat dark rectangles. Walls that don't meet the floor. Solid moss bands. Uniform glow fills.

---

## Part 7. Backgrounds and scenery below

**Love:** **the forest canopy far below** the ledges of Section 1 level 1 (the Volcanic Highlands), and the
**volcanic backdrop of the main hub** (the Sun Gate sanctum: obsidian falling away into the dark with lava veins).

### What they look like
- **Height reads as real depth:** a cliff face hangs below every ledge (striated rock, ivy strands), and dithers
  into the air below.
- **The land below is made of the game's own pieces:** the canopy is the island's own palm crowns, packed, in
  layers, **pushed toward the `haze` ramp the further down they are** (paler, bluer, less contrast), moving with
  parallax (further = slower and smaller). Mist bands drift between layers; glowing motes float over the forest.
- **The volcanic backdrop** is dark obsidian with **thin glowing lava cracks** (orange to red, 1-2px, branching)
  and embers rising: dark mass, a few hot lines.

### Avoid
- A painted flat backdrop that doesn't move or doesn't belong to the level's materials ("a fake background").
- Far layers as sharp and saturated as the near ones.

---

## Part 8. Decorations and props

**Love:** the **ahu cairn** (the checkpoint rock pile), **palm trees**, the **kapa banners** of the dojo and the
great hall, **all the flora and flowers** of the island, the **tiki statues**, the **portal**, the **geysers** of the
Geyser Basin, the **coral**, the **brood pods** of the Starwater Caves.

### What they share
- **From the user's own art first:** palms, hibiscus, taro, fern, monstera come from the source sheets on their
  native grid (`tools/build_assets.py`). Tiki statues are the user's hand-painted koa tiki. New props are drawn to
  sit beside these without standing out.
- **Sizes:** a palm is 3-4 tiles tall with a 2-3 tile crown; a hibiscus bush about 1.5 tiles; a tiki statue
  about 1 tile wide and 1.5-2 tiles tall; the ahu cairn about the hero's height; the portal about 3 tiles wide.
- **Every plant moves with the one wind** (`K.W`): pre-rendered lean levels with leaves flashing lighter as they
  flip. Crowns tilt as one piece; bushes bend from the base.
- **The cairn:** stacked rounded stones, each shaded as a stone (lit top-left), the pile tapering, a lei or a
  flame when lit. **Banners:** cream kapa with rows of red and black triangles, a fringe, hanging from a pole and
  moving a little. **The portal:** carved grey stone posts and lintel overgrown with moss, a swirling disc of light
  inside (its colour per section), light spilling onto the floor.
- **Geysers:** cones of beaded geyserite (pale, knobbly), steam drifting, and on eruption the full phased effect
  (warning boil, burst column, billows, falling droplets, spray ring).
- **Coral:** branching and brain coral from the user's sea sheets, each with 4-5 tone ramps; fish and bubbles
  nearby. **Pods:** organic sacs with a glossy highlight, veins, a soft pulse, a membrane that bulges when
  something stirs inside.

### Avoid
- Props from a different art style or pixel grid than the user's plants. Static plants. Over-symmetry
  (a perfectly round bush, a perfectly even cairn).

---

## Part 9. Creatures: look

**Love most:** the **lion's mane jellyfish** (`js/lionsmane.js`) and the **crab boss** (Pāpaʻi-Loa, the giant
spider crab, `js/enemies3.js`). Also: the **snake**, the **Gila monster**, the **gecko**, the **sun wisp** of
Section 1 level 1, the **sharks**, the **centipede** (kanapī), the **brood pod**, the **goblin shark**, the
**cursed manta**, the **clockwork statue** (the sentinel), the **tree snails** (kāhuli).

### What they share
- **A real animal, built from its anatomy, at honest scale.** The spider crab has stilt legs in two jointed
  segments with spines, a round knobbly carapace, a long sweeping claw. The centipede has a chain of plated
  segments with a pair of legs each, antennae and forcipules. The snail is a glossy banded cone on a soft foot.
- **Rich material with structure:** the crab's carapace speckled with pale tubercles; the Gila's beaded black and
  salmon hide; the jelly's translucent layered bell and cream lace; the manta's star-filled membrane; the snail's
  lemon-chocolate-cream bands with a glossy highlight; the centipede's blue-black plates with orange legs.
- **Translucency where it is real:** jellies and deep fish show what is behind them (`RS.blend`), with no outline.
- **Silhouettes in water:** swimmers under the water are dark shapes with rims lit by the water's light; out of it
  (leaping, stranded) they are fully drawn.
- **Big, medium, small:** one dominant mass (bell, carapace, coil), 2-3 secondary shapes, small accents.
  Asymmetric in pose even when the animal is symmetric.
- **Scale:** small foes 16-32px long (gecko, crab), mid 40-80px (snake, centipede, Gila, sharks), bosses 120-220px
  (spider crab with legs, lion's mane with veil). Always at the hero's pixel scale.
- **Hidden until noticed:** the best creatures are silhouetted, dim or still until they see you, then reveal.

### How to build one (the method behind the loved ones)
1. **Truth sheet** at the top of the file (real animal, 2-3 anatomical and motion facts, the level's light,
   one sentence of character), per `docs/CREATURE_PROCESS.md`.
2. **Construction in parts:** spine (a chain of points traced from where it has moved), limbs (two-bone IK with
   planted feet), trailing parts (verlet chains with drag and bend stiffness), a body that turns toward its
   heading.
3. **Rasterise per pixel into its own buffer** (`RS.buf` in `js/raster.js`): `RS.seg` for tapered limbs lit
   across their width, `RS.disc` for domes, `RS.poly` for shaped plates; every pixel picked from a ramp with the
   Bayer dither. Draw back to front so near parts overlap far ones.
4. **Material pass:** the surface structure (beads, plates, bands, speckles, lace) painted onto the shaded form,
   following the form (bands wrap round the shell, plates follow the spine).
5. **Rim and accent:** sel-out edge on solid creatures; a light rim from the level's light (water glow, torch);
   one accent colour (an eye, a glowing gland, a stripe).

### Avoid (see Part 11)
- Stick limbs of one width; circles for bodies; flat fills; glow over a weak drawing; a column or ring of shapes
  instead of an animal.

---

## Part 10. Creatures: animation and attacks

**Animation love:** the **lion's mane** and **crab boss** first; then the **giant spider** (the huntsman of the
Labyrinth), the **Gila monster**, the **snake**, the **sun-crested gecko**, the **vine-lasher**, the **clockwork
tiki**, the **centipede**, and (not enemies) **the whale shark and sharks swimming in the island's Star Cave**.

**Attack visuals love:** the **thermal shark** (`E.FX.scald`) first; also the **tiki kahuna** (`sunlance`,
`sunpillar` in `js/tribe.js`) and, a little, the **gargoyle**. Also the **weapon effects** (Part 10c).

### 10a. How the loved ones move
- **Lion's mane:** a pulse rhythm (bell clenches fast in a third of a second, relaxes slowly, coasts). The bell
  narrows and lengthens in the clench, widens in the relax. 72 tentacles are 3D verlet chains with water drag
  pinned to the margin; they hang when still and stream behind when it swims, swinging wide on turns.
- **Crab boss:** planted feet that step on their own when they stretch too far, in alternating sets; the body
  rides on the legs (bobbing when a foot lifts); the claw winds up slowly and sweeps fast; a sideways trampling
  scuttle.
- **Huntsman spider:** flat body low to the wall, eight IK legs with a fast, scuttling gait, sudden stops,
  legs splayed.
- **Snake and centipede:** the body follows the head exactly along its path (spine from position history); a
  travelling S-wave for the snake, rippling leg pairs (a metachronal wave) for the centipede.
- **Gecko and Gila:** the diagonal lizard gait (front-left with back-right), the spine bending side to side with
  each step, the tail lagging; quick dashes and freezes for the gecko, a heavy low sway for the Gila.
- **Vine-lasher:** a verlet vine that coils back (anticipation) and whips (fast), leaves trailing.
- **Clockwork tiki:** stone stillness, then a mechanical wake (gears turning, a jolt as each part engages), stiff
  turns on the spot: a machine's motion, deliberate and jerky in a designed way.
- **Whale shark and sharks:** slow smooth steering; each body follows its trail; a wave travels toward the tail;
  plankton lights along the silhouette's edge.

**Rules that fall out:** every state is written as anticipation, action, follow-through, settle. Wind-ups of 0.4s+;
strikes 0.08-0.2s; recoveries slow, leaving an opening. Trailing parts are simulated so they overshoot and
settle on their own. Different parts run on different timings.

### 10b. Attack effects
Built in **six layers** (ground, core, motion, particles with physics, light, aftermath) and **five phases**
(warning, burst, billow, fall-out, fade). The thermal shark's scald geyser is the model:
- *warning:* the water boils in a tightening ring, glowing orange beneath;
- *burst:* a white-hot core in a churning sheath of steam (the hit window);
- *billow:* shaded steam puffs (`VFX.puff`) roll off the crown and drift downwind;
- *fall-out:* scalding droplets (`ldrop`) rain back down and splash;
- *fade:* a ring of steam and stirred water that settles slowly.

The kahuna's sun-lance: an ignition flare, a dithered halo, a body, a rim and a pulsing white-hot core, knots racing
along it, and a scorched sign on the ground that cools gold, red, dark. Shared pieces live in `js/vfx.js`
(`puff`, `flame`, `drop`, `crown`, `pool`, `cracks`, `shock`, `smear`).

### 10c. Weapon attacks (also the reference for creature melee)
**Love:** the plasma axe and hammer (Koʻi-Lua, Hāmaʻa Lā), the **Ola Maul**, the **ʻIhe**, the **Tidecutter**, the
**Mako Fangs**, the **Makau Kaula** and the **Kākau Bands** (`js/combat.js`).
- **Ribbons that sweep in fast (ease-out) and trail away slower (ease-in)**, thick at the leading edge and tapering
  to nothing at the tail, shaded in the weapon's ramp with a bright core line.
- **The element rides on the edge:** the Tidecutter's ribbon curls into **water scrolls** at its ends and its
  finisher is a spiral wave; the Ola Maul's green slash throws leaves and roots; the plasma blades are white-hot
  with a rainbow fringe and sparks; the Kākau Bands raise glowing niho patterns and totem pillars; the Mako Fangs
  leave thin red cuts and a darkened frenzy.
- **Each weapon has a gesture:** the ʻIhe thrusts (a straight golden lance with a flare at its tip), then spins a
  full golden ring kicking up dust; the Makau Kaula's sickle flies out on its chain along a curve and snaps back.
- **Contact has weight:** hit-stop (capped), shake, a flash, sparks or splashes in the element, a sound.
- **Ultimates are rare and huge:** the screen darkens in the element's tint, a name card, then the effect fills a
  wide area in layers (Riptide's double spiral, the Awakening's niho pillars, Nā Lā Māhoe's twin suns).

### Avoid
- Evenly spaced rings of dots; stroked ellipses as the final look; rectangles or single straight lines as beams
  or bolts; a uniform particle size; an effect in one colour; a big white flash covering the drawing; effects that
  pop off instead of fading.

---

## Part 11. Anti-references (never again)

The **current Trickster (Māui)**, **witch doctor (ʻAnāʻanā)**, **Orrery Titan** and **Kū** are what this game must
not look like. Their faults, so they can be recognised in new work:

| Fault | Where it showed | The rule it breaks |
|---|---|---|
| **Chunky pixels:** the body drawn in 3-4px blocks, a jagged border of big orange squares | Kū | One pixel scale (Part 0, law 1) |
| **A flat rectangle as a body:** a huge block with a pattern on it, no anatomy, no depth | Kū | A real thing underneath |
| **Stick-line limbs:** arms and legs of single-width lines, joints as dots | Orrery Titan | Tapered, shaded limbs |
| **Plain filled circles as planets** and **dotted lines as beams** | Orrery Titan | Never ship dotted rings or line beams |
| **Clutter and crystals covering a weak figure;** purple everywhere | Orrery Titan | Glow and clutter never hide the drawing |
| **A white-out flash blob with a dotted ellipse round it** | Māui | Effects built in layers, not a flash |
| **A stiff upright figure that just stands while effects happen round it** | Māui, witch doctor | Bodies act: anticipation, strike, recovery |
| **A tiny pale figure at a different scale from his monster form,** spiky white "rays" round the head | Witch doctor | Honest scale; no symbolic rays |
| **A flat mask pasted on as the transformation** | Witch doctor | Construction from parts, rasterised and lit |
| **Purple blobs as "magic clouds"** with no light, edge or motion structure | Witch doctor | Smoke is shaded puffs that billow, rise and thin |
| **A plain white straight line as lightning** | Kū | Bolts fork, flicker, have a core, a halo and a ground strike |

What to do instead for anything godly, magical or celestial: **ground it in a real thing first** (a person's real
body and clothes, a real bird, a real storm, a real stone carving) and make the magic *act on* that real thing
(light falling on it, cloth lifting, stone cracking), built with the same layers as the thermal shark's geyser.

---

## Part 12. The checklist (run it on every new or revised piece)

Scale and pixels
- [ ] One art pixel = one game pixel; same pixel size as the hero. No scaled sprites.
- [ ] Sized honestly against the 24x32 hero and the 32px tile (see the sizes in each Part).

Colour and light
- [ ] Every colour from a ramp in `tools/palette.py`; gradients only by Bayer dither.
- [ ] Light from the top-left; sel-out outline (or none, for translucent things); a cast shadow on the ground.
- [ ] Lit by its level (torch, water glow, lava) on the side that faces the light.

Form and texture
- [ ] A real thing underneath, built from its real parts and materials.
- [ ] Every surface has a structure (grain, weave, plates, bands, cobbles), not noise and not a flat fill.
- [ ] Big, medium, small shapes; asymmetric gesture; readable silhouette at 1x.

Motion
- [ ] Idle alive and slow; actions sharp; everything eased; trailing parts simulated; no visible loop.
- [ ] Attacks: telegraph (pose + ground marker + sound) before the hit; an opening after.

Effects
- [ ] At least five of the six layers; the five phases; leaves a trace that fades.

Review
- [ ] Screenshot at 1x in its real level next to the hero, and next to the benchmark for its category
      (forge for rooms, lion's mane and crab boss for creatures, thermal shark for attacks, bioluminescent pool
      for water, the dojo and Kekoa's hale for buildings, the hero and Kekoa for people).
- [ ] None of the Part 11 faults present.
- [ ] No console errors; frame time inside the budget (`pw/lag.js`).

---

## Appendix: where the references live

| Category | Reference | File |
|---|---|---|
| People | hero, Kekoa, Lehua, Kamaka | `js/charart.js`, `tools/villagegen.py` → `js/villageart.js`, `js/forge.js` |
| Buildings | Hale Koa, Pono's workshop, Kekoa's hale | `js/world.js`, `js/hale.js` |
| Rooms | the forge (best), the dojo, the great mat | `js/forge.js`, `js/dojo.js`, `js/hale.js` |
| Ground | sun/glyph/rock/sand/grass (island), coral, temple, sinter, obsidian cobble, heiau cobble | `js/world.js`, `js/levels.js`, `js/sea.js`, `js/temple.js`, `js/geyser.js`, `js/catacomb.js`, `js/ruins3.js` |
| Water | ocean, river, bioluminescent pools | `js/water.js`, `js/cave.js`, `js/glowcave.js` |
| Walls | forge, dojo, skulls, Starwater cliffs, rhyolite, heiau | `js/forge.js`, `js/dojo.js`, `js/catacomb.js`, `js/glowcave.js`, `js/geyser.js`, `js/ruins3.js` |
| Below | forest canopy, volcanic sanctum | `js/levels.js` (bg "valley", sanctum) |
| Props | cairn, palms, banners, flora, tiki, portal, geysers, coral, pods | `js/ruins.js`, `tools/build_assets.py`, `js/props.js`, `js/portal.js`, `js/geyser.js`, `js/sea.js`, `js/glowcave.js` |
| Creatures | lion's mane, crab boss, snake, Gila, gecko, wisp, sharks, centipede, pod, goblin shark, cursed manta, sentinel, kāhuli | `js/lionsmane.js`, `js/enemies3.js`, `js/enemies2.js`, `js/magmafoes.js`, `js/enemies.js`, `js/enemies4.js`, `js/seafoes.js`, `js/clockwork.js`, `js/heiau.js` |
| Attacks | thermal shark scald, kahuna sun-lance, gargoyle | `js/enemies3.js`, `js/tribe.js`, `js/gargoyle.js` |
| Weapons | plasma, Ola Maul, ʻIhe, Tidecutter, Mako Fangs, Makau Kaula, Kākau | `js/combat.js` |
| Shared tools | rasteriser, VFX layers, palette | `js/raster.js`, `js/vfx.js`, `tools/palette.py` → `js/palette.js` |
