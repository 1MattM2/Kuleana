# The Creature Pass

The repeatable process every new or reworked creature, boss and attack goes through before it ships. `STYLE.md`
and `docs/ART_BIBLE.md` (Parts 9-11: creature look, motion, attacks, anti-references) say *what* the game looks like; this says *how to get there* and *how to prove it*. Follow the steps in order.
Each step ends in a gate: a short list of questions. Any "no" sends you back to that step, not forward.

The benchmarks to beat are the pieces that already read as professional:

| Benchmark | File | What it proves |
|---|---|---|
| Whale shark and lemon sharks in the Star Cave | `js/cave.js` | a body that *is* its motion: a spine traced from where it has swum, a silhouette in the water, plankton lit on its edge |
| Thermal shark's scalding geysers | `js/enemies3.js` (`E.FX.scald`) | an attack in phases: warning (boiling ring, glow beneath), burst (white-hot core in a churning sheath), billows rolling off the crown, droplets falling back, spray ring |
| The crab boss and the blood bat | `js/enemies3.js`, `js/bloodbat.js` | weight: planted feet that step on their own, joints from IK, shapes that overlap |
| Weapon effects | `js/combat.js` | ribbons that sweep in fast and trail away slowly, fire tongues licking back off an edge, hit-stop and shake on contact |

---

## Step 1: The truth sheet (before any drawing)

Write a few lines at the top of the creature's file, under its name:

- **What is it really?** The real animal, person, object or myth it comes from. Look up how the real thing is
  built and how it moves (gait, swim stroke, how cloth hangs, how liquid falls). Write down the two or three
  facts that will make it believable: *a jellyfish contracts its bell fast and relaxes it slowly, and coasts; its
  tentacles are passive and stream behind along the path it took.*
- **Where does it live and what light is it in?** The level's ground, the light's colour and direction.
- **One sentence of character.** *A patient drifting net. A gaunt old priest hunched over his staff. A shape that
  lives in the wall.*

**Gate:** Could someone who has seen the real thing check the creature against it? Is there at least one
real-world behaviour driving its motion?

## Step 2: The silhouette

Design the shape as a flat fill at game scale (1x) before any shading.

- **Big, medium, small.** One dominant mass, two or three secondary shapes, then the small accents (a crest, a
  hook, a trailing strand). Never all the same size.
- **Gesture over symmetry.** A spine with a curve, weight on one side, the head leading. Only make it symmetric
  where nature is (a jellyfish's bell seen from above), and even then break it with motion.
- **Unique among the cast.** Put its black silhouette next to the others in its zone. It must not be mistakable.
- **The view is the game's view.** Top-down 3/4 for walkers; straight down into water for swimmers. Never mix
  views in one body (a side-view head on a top-down body).

**Gate:** Can you name it from its black shape alone at 1x? Is the silhouette different from every creature it
shares a level with? Is there a clear line of action?

## Step 3: Construction

Build the body from parts that can move, not from a picture that gets warped.

- **Living structure:** spines traced from position history (sharks), verlet chains with drag for anything that
  trails (tentacles, hair, cloth hems, streamers), two-bone IK for limbs, planted feet that step.
- **Taper everything.** No limb, strand or blade has a constant width. Thick at the root, thin at the tip.
- **Overlap forms.** The near arm crosses the body; the cloak hides a hip; the mane passes under the bell.
- **No row-shifting a sprite** to fake motion, and no sprites sliding without their feet moving.

**Gate:** Does every part that would move in life move here, and lag behind what drives it? Is any shape a
constant-width stick?

## Step 4: Material and light

- **One ramp per material,** from `tools/palette.py`. Three values minimum on every form (light, mid, shadow) and
  an accent. Light from the top-left.
- **Materials read as themselves:** wood has grain, feathers overlap in rows, wet things have a sharp specular,
  translucent things show what is behind them, bone is warm in the light and cool in shadow.
- **Belong to the level.** Under water: a silhouette darkening the water, its rim catching the water's light (as
  the whale shark). In a red-lit crypt: the red is on its lit side.
- **Outlines** are a darker tint of the thing (sel-out) or `PAL.INK`, and only where the form needs separating.
  A floating or translucent thing has no ink outline.

**Gate:** Does each material look like what it is? Is there any pillow shading (dark rim all round, light
middle)? Any noise used as texture? Does it look lit by the level it stands in?

## Step 5: Motion

Write the timing of every state before coding it: anticipation, action, follow-through, settle.

- **Idle is never still:** breathing, a weight shift, the cloak or the strands moving on their own slow cycle.
- **Speed is gentle at rest and sharp in action.** Wind-ups are readable (0.4s or more), strikes are fast
  (0.08–0.2s), recoveries are slow and leave an opening.
- **Ease everything**; nothing starts or stops instantly except an impact.
- **Secondary motion** (hair, feathers, strands, chimes) is simulated, so it overshoots and settles by itself.

**Gate:** Watch each state for five seconds in the pose sheet. Does anything snap, slide or loop visibly? Does
the wind-up read before the hit lands?

## Step 6: The fight

For each attack write one line: **what it tests** (position, timing, reading the field, patience), **its
telegraph** (pose + ground marker + sound), **its action**, and **the opening it leaves**.

- The fight has an identity: it is fought differently from every other boss. A drifting jellyfish is not fought
  like a charging boar.
- Attacks come from what the creature is. A jellyfish stings with its trailing mane; a sorcerer works through
  his staff and the blood he has spilled.
- Phases escalate the same ideas (faster, chained, combined); they do not add unrelated gimmicks.
- Every hazard can be seen before it hurts.

**Gate:** Could a player describe how to beat it after one try? Does each attack have a counter? Is anything
unavoidable or invisible?

## Step 7: Attack effects (VFX)

Every effect is built in layers, and moves through phases. Use `js/vfx.js` for the shared pieces.

**The six layers** (an effect without at least five of them is a placeholder):
1. **Ground:** the telegraph decal, then the scorch, crack, stain or pool it leaves.
2. **Core:** the shape itself, shaded with its ramp (not a flat rectangle, a stroked ellipse or a ring of dots).
3. **Motion:** smear, trail, echo or streak showing where it came from and where it is going.
4. **Particles with physics:** drops that fall under gravity and splash, smoke that rises and spreads and
   thins, sparks that decelerate.
5. **Light:** its glow in the additive layer, the same hue as its emissive core, pulsing with its intensity.
6. **Aftermath:** what remains for a moment (a ring of steam, a splash crown, a pool soaking in, embers).

**The phases** (from the thermal shark's geyser): *warning* (the ground reacts: boils, cracks, darkens; it
builds), *burst* (fast, bright, the hit window), *billow* (the mass rolls on and breaks up), *fall-out* (bits
coming back down), *fade* (slowly).

**Never ship:** evenly spaced rings of dots, a stroked ellipse as the final look, rectangles as beams, uniform
particle sizes, everything in one colour, a glow covering a poor drawing, an effect that pops off instead of
fading out.

**Gate:** Freeze-frame the effect at five moments. Is every frame a good picture? Is the hit window obvious?
Does it leave a trace?

## Step 8: Review (the proof)

1. **Pose sheet:** `node pw/sheet.js` at 3x, every state at a few moments, on its level's ground colour.
2. **In the level:** a screenshot at native scale in its real level, with the hero next to it.
3. **Side by side:** put it next to a benchmark from the table above. Is it at the same standard?
4. **Live run:** a scripted fight; no console errors; frame time inside the budget (`pw/lag.js`).
5. **The AI-look check.** None of these may be present:
   - stiff frontal symmetry; everything centred; perfect circles and straight sticks;
   - constant-width limbs, uniform outlines on everything, clip-art cylinder shading;
   - pillow shading; random speckle as texture; muddy mid-tones with no clear light;
   - parts floating unattached; mixed views; scale that doesn't match the hero;
   - details too small to read at 1x; glow hiding the drawing;
   - motion: sliding, row-warping, linear tweens, one timing for everything, nothing trailing.

**Gate:** Would this sit in a commercial pixel-art game without comment? If unsure, iterate once more.

## Step 9: Finish

- Performance: buffers reused, regions cached, nothing allocated per pixel; co-op `E.NET` serialises what a guest
  needs to draw it.
- `Gear.BEASTS` entry and shard class, bestiary environment, Duel Hall list, README.
- Commit with a message that says what changed and why it looks the way it does.

---

## Question sheet (copy into the work notes for each creature)

```
TRUTH      What real thing is it? Which 2-3 real facts drive its look and motion?
SILHOUETTE Name it from the black shape at 1x?  Big/medium/small?  Line of action?  Unique in its level?
BUILD      What is simulated (spine, chains, IK, feet)?  Anything constant-width?  Any warped sprite?
MATERIAL   Ramps used?  3+ values per form?  Reads as its material?  Lit by its level?
MOTION     Timings per state written?  Idle alive?  Anticipation readable?  Follow-through settles?
FIGHT      What each attack tests / telegraph / action / opening?  Identity vs other bosses?
VFX        Layers per effect (ground, core, motion, particles, light, aftermath)?  Phases?
REVIEW     Pose sheet ok?  In-level ok?  Next to benchmark ok?  AI-look checklist clear?  No errors?
```

## What the player loved, and what they disliked (2026-12-05)

**Loved** (the standard): the lion's mane jellyfish, the crab boss, the Gila monster, every shark, the spectral
manta, the gecko, the clockwork tiki. **Disliked** (never again): the scorpion-man, the magma pelican, the
sun-and-moon Eclipse Herald, the Orrery Titan as it was.

What the loved ones share:
- **A real animal underneath, built from its anatomy.** Spines traced from swimming, IK legs that plant, a bell
  that pulses, wings that undulate. The motion is the animal's own (a jelly's fast clench and slow relax; a
  ray's wave along the wing; a gecko's diagonal gait), and it is unmistakable.
- **Rich material, many values.** The Gila's beaded black-and-salmon hide, the jelly's translucent layers, the
  manta's star-filled membrane: each surface has its own ramp *and* its own structure (beads, feathers, lace).
- **Parts that move on their own.** Tentacles, tails, legs and fins are simulated and lag behind the body.
- **Readable at game scale.** A strong silhouette against its ground; sized against the hero honestly.
- **The user's own art** where it exists (the tiki sprites): extended, never replaced.

What the disliked ones did:
- **Abstract maths shapes standing in for anatomy**: a pelican that was a grey band with a bill, a herald that
  was a column of stars, a titan that was rings and glow. No bones, no joints, nothing to believe.
- **One flat ramp** (grey on grey basalt, brown on brown), so the creature vanished into its level.
- **Small, stiff, symmetrical**, with motion that is a sine on the whole body instead of parts moving.
- **Glow and clutter covering a weak drawing** (the titan's rings and sparks).
- **Hybrids without a real reference**: the scorpion-man should have been a scorpion's walk (eight legs in
  alternating sets, tail arched over, pincers forward) with a man's torso on it.

Rule: before drawing, find the real animal (or the closest real one for a myth) and write its anatomy and its
gait into the truth sheet; build the body from those parts; give every surface a structure of its own; and give
every significant creature several attacks that come from what it is.
