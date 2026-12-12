# Nā Ala Kai — The Sea Roads

Design bible and build prompt for Kuleana's second game mode. Approved 2026-12-11. Where this document and the code disagree, this document wins; STYLE.md and docs/ART_BIBLE.md still govern all art and sound.

## Context
This is a second game mode, set after Kū is sealed. It is a fishing and sea-charting sim on a wooden boat in the base game's Archipelago, Dredge-like in feel. The user approved the proposal in general and asked for the additions folded in below; two critic reviews have also been applied.

Decisions so far:
- **A story hidden inside a profit sim.** On the surface it is a fishing-for-profit game, and nothing says otherwise. A chaptered story runs underneath. It is never announced, so players find it by looking in the right places.
- **Premise:** Kūʻula's silence and ʻAiʻai's koʻa are the main thread. The politics of the sea roads and the Drowned Star in the fog are layers under it.
- **Danger:** real-sea danger only.
- **Size:** 5 regions, about 50 fish.
- **Fishing system:** brand new. `fishing.js`, `fishart.js` and the dock minigame are not used.
- **Multiplayer:** online co-op that is fun to play together.
- **Mobile:** playable on phones.
- **Git:** push to GitHub.

**Deliverables**
1. `docs/SEA_ROADS.md`: the full design bible and Claude Code prompt, covering every section below.
2. M0, built and pushed.

**What the design builds on**
- **Lore hooks:**
  - the sea-road stone and the Archipelago (`story.js:345`, `:405`);
  - Kahiki-loa (`story.js:406`);
  - the ward is down (`story.js:694`);
  - Nalu (`dock.js:309`);
  - the Drowned Star (`secret.js:5`).
- **Existing code to reuse:**
  - `Net` (PeerJS co-op: a host plus 2 guests);
  - `touch.js`;
  - the `Water` worker;
  - `K.perf`;
  - `Ambience`;
  - `tools/palette.py`;
  - STYLE.md and ART_BIBLE.md;
  - the creature-pass skill;
  - from the base game: the crabs, the giant crab boss and the giant ray (find their code in `js/` and reuse the look; adapt the behaviour).

## Design (goes into docs/SEA_ROADS.md)

### Pillars
1. **Fishing is the game.** It is fun by hand, and every species fights like itself.
2. **The sea is visibly alive and changes over time.**
3. **You make the chart, and the chart changes the world.**
4. **Kuleana means stewardship.**
5. **The story hides in plain sight.** Players who ignore it lose colour, not income.
6. **DESIGN.md rules still apply:** never a grind, and nothing important depends on luck.
7. **No content makes you wait more than about one real hour.**

### Places
- **Towns:**
  - **Kuleana:** the starting town. It reuses the village and its villagers.
  - **Hōkū Lae:** a village on the outer isles that keeps kapu.
  - **Awa Nui:** the big port. It has the trading house, the chartmaker, the shipyard and the **Public Aquarium**.
- **Regions:**
  1. Kuleana Waters
  2. Reef Isles: reefs and atolls, with passes gated by the tide
  3. Awa Nui Coast: deep water close to shore, pelagics and bottomfish
  4. Ke Ahi: volcanic waters
  5. The Teeth and the Fog: jagged rocks, wrecks and fog
- **Open water:** deep blue channels link the regions. **Rays live mostly in deep water**; some live on the reefs.
- **Era:** technology is "modern enough, done by hand". Wooden boats, bamboo or greenheart rods, wooden click-drag reels, linen line, a hand-cranked winch, a lead line, a compass and lanterns. No engines, sonar or automation.

### Time (shortened, with day longer than night)
- **The day:** a full day is about 14 real minutes, with about 9 minutes of daylight (dawn to dusk) and about 5 of night.
- **The moon:** the Kaulana mahina keeps its 30 named nights, grouped into 8 phase bands, and each day moves the moon on one band. A full moon cycle is about 8 days, roughly 2 hours.
- **Seasons:** Kau and Hoʻoilo last 2 moon cycles each, about 4 hours. The whole year is about 8 hours, so a playthrough sees both seasons several times.
- **Planning:** the logbook's moon page shows the next good night for each target species.
- **Resting:** at the dock or at anchor you can skip to the next dawn, dusk or night. In co-op everyone has to vote yes.
- **Passages:** fast passages along charted roads skip time and show it ("you arrive at dusk").
- **When the clock stops:**

  | Situation | Clock |
  |---|---|
  | Solo, in a menu | stops |
  | Solo, inside a building | stops |
  | Solo, during a landing QTE | stops |
  | Co-op, everyone docked | stops |
  | Co-op, host's page hidden | stops (`srPause`); guests see "Host is away" |

### The living sea and the boat
These are the user's additions, and all of them are required.
- **Hull and sail physics:**
  - the boat rolls and pitches on the swell and on hard turns;
  - a lasting V-shaped wake with drifting foam;
  - the sail (or outrigger) responds to wind direction and gusts;
  - rough seas slow small boats and rock them.
- **Upgrades show on the boat:** lanterns along the gunwales, coiled rope, and creels on deck that fill with the actual catch. Crew are visible at work: tending lines, steering, standing lookout.
- **What you can see in the water:**
  - ripples over a school;
  - dark shapes, and eyes glowing in deep or foggy water;
  - flying fish skimming ahead of the bow;
  - seabirds wheeling over a frenzy.
- **Lights at night and in fog:**
  - warm cones from the lanterns through the mist;
  - distant port beacons and volcano glow that point to landmarks before the chart has them.
- **Tides you can see:**
  - sandbars move;
  - tide pools appear;
  - channels narrow, so shortcuts open, and careless boats can be stranded until the tide returns.
- **Weather you can see:**
  - the horizon light changes;
  - wind throws spray;
  - rain streaks hit the water and leave rings;
  - the swell grows.
- **Ambient life:** **crabs from the base game** sometimes walk the shore and the atolls.
- **The sea visibly recovers:** as places are restored and invasive species are cleared, the fish there change on screen. There are more of them, new species show up, schools return, and coral and limu come back. Progress shows in the world itself, not only in the odds and stats.
- **How it is drawn:**
  - tide and day/night are cheap overlays on top of a static `Water` map: a gameplay tide mask plus one low-res multiply pass for light, rain and fog;
  - open ocean is drawn inside the worker map (deep band), not with `renderDeep`.

### Fishing (Lawaiʻa)
**Before the bite:**
- Fish are live agents with sight, smell, hunger and wariness.
- You read the water to find them.
- While you wait, you work the lure.

**The fight is layered:**
- **The same for every fish:** pump and reel, and keep the tension in the working band.
- **Drag:** set it before the cast, plus one "bump" button.
- **One signature move per species, at most:**
  - jumpers: bow to the jump;
  - rock-diggers: side pressure to keep them off the rocks;
  - runners: the helm chases.
- **Fair warning:** the fish's animation telegraphs each move about 0.4 s ahead.
- **Sharks:** in long fights a shark can take your fish.

**Landing:** swing it in, net it, gaff it, or lash it alongside the boat.

**Methods, each with one signature skill:**

| Method | Signature skill |
|---|---|
| Rod | reading the water and working the lure |
| Handline / winch | judging depth by counting knots, feeling for the bite, a rhythmic haul |
| Trolling | choosing the lure spread and boat speed while sailing toward the birds; a strike hands over to the rod fight |
| Throw net | leading the school, timed to the tide |
| Traps | the placement puzzle: bottom type, bait, soak time |
| Lantern at night | escalation: bait, then squid, then predators |

**Hold:**
- a grid where each fish takes space by size;
- freshness drops over time;
- a live well keeps fish alive;
- every catch is sorted by use: sell, feast order, koʻa offering, aquarium, or release.

### Fish (~50, real Hawaiian species)
- **Main roster:**
  - **Shallows and flats:** moi (the aliʻi fish, kapu in season), ʻōʻio (bonefish), āholehole, awa, ʻamaʻama, pāpio, weke, oama.
  - **Reef:** uhu, kala, manini, lauʻīpala, humuhumunukunukuāpuaʻa, kikākapu, kihikihi, nenue, palani, kūmū, ʻūʻū/menpachi, hīnālea, puhi.
  - **Inshore predators:** ulua (giant trevally, the iconic fish), ʻōmilu, kākū, kāhala.
  - **Deep Seven bottomfish:** ʻōpakapaka, onaga, ehu, kalekale, gindai, lehi, hāpuʻupuʻu, plus uku.
  - **Pelagic:** aku, ʻahi, ono, mahimahi, aʻu (blue marlin), shutome, opah, monchong.
  - **Bait schools:** ʻōpelu, akule.
  - **Night:** mūheʻe, ʻāweoweo.
  - **Traps:** ula, ula pāpapa, Kona crab, heʻe, ʻōpae.
  - **Each species entry gives:** habitat and depth; when it is active (time, tide, moon, weather); bait or lure; bite type and signature move; size range and price; art notes.
- **Additions:**
  - **ʻapahu (ocean sunfish)**, a pelagic;
  - **Giant Sunfish**: rare, can appear in any region, very hard to catch, and pays very well;
  - **Rays**: eagle ray, manta, stingray. Most live in deep water, some on reefs.
  - **The Giant Crab (base-game boss):**
    - in a trap, it can turn up as a **claw or leg piece** (a rare trophy);
    - it is also a **rare giant you fight on a heavy line**.
- **Ray migration event:** a ray migration gathers into **the giant ray of the base game**. It is a swarm of many individual rays, not one fish:
  - rays join and leave the shape all the time;
  - a hooked ray peels off, and the shape re-forms with a gap;
  - catching from it lands single rays.
  - Each ray is drawn individually, flocking toward the shape.
- **Restoration targets:** hāpuʻupuʻu, moi, uhu, ʻoʻopu ʻalamoʻo.
- **Invasive species:** roi, toʻau, taʻape, and invasive limu.
- **Size:** large specimens are a size roll on any species. There is no separate trophy-giant tier.
- **Mythical encounters:** at most 5, one per region, plus the Fish of Kūʻula at the finale.
  - **No hook:** you follow, witness and make an offering, and the logbook records it. Only invented oddities that are not ʻaumakua may be hooked, and they are always released.
  - **When they appear:** only after the matching story flag. Before that they exist as rumours at the fire, and the rumours are clues.
- **Art:** every fish goes through the creature-pass skill.

### Public Aquarium (Awa Nui)
A public building the town is proud of:
- **Record:** a living collection that documents every species you've caught.
- **Customise:** arrange tanks, choose habitats and decorations, and decide which tanks hold what.
- **Rehabilitate:** rare, giant and endangered fish recover here, then you release them to restore their waters (the release feeds the visible recovery above).
- **Rewards:** visitors and the town's reputation grow with it, and it pays a small income.

### Charting
- **Sketching:** the chart draws itself as you see things; visibility changes with light and weather.
- **Soundings:** casts and handline drops log soundings automatically, so surveying happens alongside fishing. The lead line reads the bottom type.
- **Bearings:** needed only at named landmark stations.
- **Chart sheets:** you sell them.
- **Sea roads:** a charted safe route links two towns, starting trade and opening fast passages.
- **Hazards:** they stay hidden until you chart them.
- **Discoveries:** koʻa, wrecks, caves and the like.

### Money, boat and crew
- **Currency:** shells.
- **Early costs:** only boat rent (Nalu's ʻIwa) and bait. Licences and wages arrive with Awa Nui.
- **Goals:**
  1. Buy the ʻIwa.
  2. Upgrade it in visible stages.
  3. Later, build one double-hull.
- **Crew:** Nalu and a navigator. Lehua and Kawika cover meals. Cut: the cook, and relay charting.
- **Kapu waters:** never sold. Access comes only through reputation and the kapu calendar.

### Politics: one "Whose Sea" ledger
- **One ledger** takes in chart sales, job forks, kapu breaches and restoration.
- **Each town** has its own arc of 3–4 jobs that fork.
- **Three endings:**
  1. the port dominates;
  2. the isles close off;
  3. a shared kapu calendar.
- **The ending shapes** the finale and the economy afterwards, and never locks out any content.

### Hidden story
- **How it stays hidden:**
  - no chapter UI and no quest markers;
  - **Clues are on the profit path,** at least one per chapter:
    - the bone hook is in an ulua;
    - the demand board posts "no uhu this moon" orders that can't be filled;
    - chart sheets sold to Awa Nui come back with koʻa marked as "rich grounds";
  - each clue appears in 2–3 places;
  - the logbook's back pages appear only after the first clue.
- **Safety net:** when you buy the ʻIwa, Nalu brings up his father's stones if you haven't found them yet.
- **The signature habit:** the first koʻa offering happens in the first 30 minutes, unexplained: "Nalu always does this".
- **What koʻa change:** restored koʻa (stones restored, first catch offered) add variety: rare species, frenzies and a visible return of fish. They are not a raw yield multiplier.
- **Chapters:**
  - 0 A Living
  - 1 The Stones
  - 2 Whose Sea
  - 3 The Silence. Kupuna Moana says "some say Kūʻula is a face of Kū…" as tradition, never as narrator fact.
  - 4 The Fog Roads
  - 5 Kūʻula: the great return across the archipelago, then an epilogue line toward Kahiki-loa.
- **Cultural review:** all Hawaiian cultural content is listed in one appendix for review by a cultural practitioner.

### Multiplayer (1–3 players)
- **Shared deck, three roles,** each a whole game:
  - **Skipper:** helm and trim, holding over a mark, the chase, the trolling spread.
  - **Angler:** rod, winch and net.
  - **Navigator:** lookout, lead line, bearings and sketching. Call-pings give a bonus if acted on within a few seconds.
  - Change roles from a radial menu or by walking the deck.
  - The deep winch takes two people: one cranks, one calls the knots.
  - **Hold and earnings:** the hold is pooled and the split is even, so nobody competes for a hook.
  - **Solo:** Nalu, the navigator and AI crew fill the roles.
- **Flotilla:** two-boat surround net, towing, and sightings shared between boats.
- **Protocol** (every message type starts with `sr`):
  - **Joining:** `srHello{mode,proto}` on join. A guest in the wrong mode is told the modes don't match and leaves.
  - **Dispatch:** in `main.js`, `Net.on*` hands messages to `SR` when the mode is active.
  - **Hooking a fish:**
    1. The host decides a fish is interested.
    2. The angler takes it locally and sends `srClaim{fid,seq}`.
    3. The host grants the first claim. Any other angler on the same fish gets `srSpit`.
    4. The owner streams the fish at 10 Hz.
    5. A fight that goes 3 s without updates goes back to the host, and the fish escapes.
    6. `srLand` is checked by the host and written to the host's hold.
  - **During a fight:** the fish and the boat's position both run on the angler's client. The helm is sent as input, and the skipper sees a smoothed bearing to the fish.
  - **Boat ownership:** whoever holds the helm owns the boat. Stations are claimed through the host. Avatars are sent in boat-local coordinates.
- **Populations are deterministic** from seed, region and `srClock`:
  - only changes are sent, over the reliable channel;
  - each guest gets a culled snapshot of nearby fish of at most 4 KB through `Net.sendTo`;
  - clock and weather go out at 1–2 Hz;
  - wind (direction and strength) comes only from `srClock`;
  - the detailed simulation covers the union of all players' views.
- **Saves:**
  - separate slots, `kuleana.sea.1..3`, through `Title.storeFor(prefix)`;
  - a guest picks or creates a sea slot to join;
  - `srGift{id,kind,data}` is idempotent, merges as a union, includes the context pages the gift needs, and saves immediately;
  - SR never calls base-game `grant()`.

### Mobile
- **Layouts:** a refactored `TouchPad.layout('base'|'sr_sail'|'sr_fight'|'sr_deck')` plus `TouchPad.axes`.
- **The sailing layout:**
  - left = the HELM wheel, orders to Nalu: slide left or right a little for port or starboard a little, all the way over for hard over (held there, he keeps her coming round until you let go), up for "steady as she goes", down for "hold her here";
  - top right = ORDERS, the whole list (also there while the lure is out);
  - right side = CAST, SAIL, TRIM and the SHEET slider.
- **The fight layout:**
  - left stick = rod angle (pump, side pressure);
  - right side = crank wheel (angular velocity) and a drag slider;
  - STRIKE is a flick, or a 56 px button;
  - NET and GAFF appear only when they apply.
- **Screen edges:** a 24 px dead margin on the left and bottom for iOS system gestures.
- **Text:** minimum game px = ceil(11·dpr/SCALE).
- **Portrait:** blocked by an overlay that can't be dismissed, and the solo clock pauses.
- **Vibration:** on Android where supported; iOS has none.
- **iOS:** fullscreen only via Add to Home Screen.
- **HUD placement:** the fight's gauge goes up under the clock whenever the boat is low on the screen, so it never covers her (iPhone SE and 14 in landscape).

### Controls: you command, Nalu steers
- **The helm is Nalu's** (`sr_helm`). You give orders; he steers by them and answers each one, on screen over the boat and in a wordless voice.
  - **Orders:**
    - port or starboard a little (15°) or hard over (60°);
    - keep her coming round, then steady;
    - steady as she goes;
    - head for a chart mark;
    - take us over there (right-click the water, or on a phone ORDERS > Where I tap);
    - follow the birds, or a fish showing;
    - hold her here;
    - heave to;
    - take us home.
  - **How he sails:**
    - he beats to windward, tacking (working the oar in light air) or gybing when she has no way on;
    - he routes round the reef and the rocks (A* on the tile grid, pulled tight) and looks ahead for shoal water;
    - he bears her off when she's in irons and pushes her off when she touches;
    - with the sail down, he sculls her;
    - he plans with a third of a fathom to spare under the keel (tighter only if there's no other way), and a leg to windward costs more, much more between hazards;
    - with no room to tack, or in water too shallow to sail, he poles her (or sculls her in deeper water), off a flat first toward the deepest water near;
    - with no way on in open water he bears away onto a close reach for a few seconds to build speed;
    - holding a spot: at anchor under 10 fm; deeper, hove to about 50° off the wind with the sail spilled (on the oar with it down), drifting back and shooting up to the spot when she's blown off. The player's sheet still counts: hauled hard in, she won't sit still, and he says so.
- **The sail is yours:** X hoists and lowers it, W/S hauls in and eases out the sheet (it's yours from the start), T lets Nalu trim.
- **Every control in one place** (`sr_controls`):
  - the settings menu's Controls tab lists every control for keyboard and touch while the Sea Roads is up, and the island's tabs are hidden;
  - a compact, context-sensitive strip at the top of the screen can be switched on or off (Settings > Controls, or H) and is remembered (`localStorage "kuleana.seaprefs"`), along with the clock (F3).
- **Memory:** cap each region's water map at about the island's pixel count, built from tile-resolution fields without Float32 temporaries. Keep the heap under 300 MB on iPhone.

### Architecture
- **Files:** `js/sr_*.js`, each an IIFE with one global, lazy-loaded from the Title entry:

  | Module | Job |
  |---|---|
  | `sr_main` | the mode's frame loop and input gates |
  | `sr_world` | map, regions, gameplay grid |
  | `sr_boat` | boat physics, wake, sail |
  | `sr_time` | clock, tide, moon, weather |
  | `sr_fish` | species, AI, populations, ray swarm |
  | `sr_fishdraw` | drawing fish |
  | `sr_angle` | fishing methods and the fight |
  | `sr_hold` | the hold |
  | `sr_chart` | charting |
  | `sr_econ` | economy |
  | `sr_towns` | towns |
  | `sr_aquarium` | the aquarium |
  | `sr_politics` | the ledger |
  | `sr_story` | the hidden story |
  | `sr_net` | co-op |
  | `sr_touch` | touch layouts |
  | `sr_helm` | Nalu at the helm: your orders, his steering (routes, tacking, holding a spot) |
  | `sr_controls` | every control in one list: the settings menu's Controls tab and the strip at the top of the screen |
  | `sr_sound` | listens to the mode and mixes its sound (the sounds themselves live in `audio.js`) |
- **Changes to `main.js`:**
  - in `frame()`, after the Title check, `if (SR.active) { SR.frame(); K.perf.tick(); rAF; return; }`;
  - gate keydown, keyup, pointerdown and wheel while SR is active;
  - `Game.save` does nothing while SR is active;
  - enter with `SR.enter(slot)` and exit with `SR.exit()`, never through `goTo`.
- **Performance:** set agent and draw caps for each `K.perf.level`.
- **Audio:**
  - scene names start with `sr_`, through an early branch in `Amb.update`;
  - `Amb.bed()` (wrapped in keep) holds long loops such as the drag scream, rigging and creaks;
  - new one-shot sounds are pre-rendered;
  - the beds (sea, surf, wind, hull, sail, reel, drag, line, boil, rain) are built once in `audio.js` and mixed from
    `Amb.srMix`, which `sr_sound` fills each frame from the boat, the rod, the fish and the weather;
  - a sound from a place: `Amb.sfxAt(kind, x, y, vol)` (louder near the boat, panned, dulled with distance);
    the crew speaks wordlessly through `SRSound.crew(kind)` (the words go on screen).
- **Pure modules:** `sr_angle`, `sr_time` and `sr_econ` are pure (seeded) so they can be tested.

### Milestones (each pushed)
- **M0, fun gate:**
  - the mode plumbing: title entry, saves, frame and input gates;
  - a greybox sea with boat physics (roll, pitch, wake, sail);
  - the layered rod fight with placeholder fish;
  - read-the-water cues;
  - the fight's touch layout;
  - built host-authoritative but played solo.
  - **The user plays it on desktop and phone and approves the feel before any art.**
- **M1:**
  - Kuleana Waters;
  - clock, tide and trade winds;
  - 4 species through the creature-pass;
  - hold and market;
  - the first koʻa offering and the bone-hook clue;
  - crabs on the shore;
  - visible tide.
- **M1b:**
  - co-op roles and the protocol;
  - the full mobile layouts;
  - sketch charting and the lead line.
- **M2:**
  - the archipelago and the Reef Isles;
  - Hōkū Lae;
  - squalls, weather visuals and hull damage;
  - sea roads.
- **M3:**
  - Awa Nui and the aquarium;
  - economy, crew and upgrades shown on the boat;
  - all fishing methods;
  - sunfish and the giant sunfish.
- **M4:**
  - moon and seasons;
  - migrations, frenzies and the ray swarm;
  - restoration (visibly), invasives, kapu;
  - giant crab traps and fights.
- **M5:**
  - politics and story chapters 1–5;
  - Ke Ahi, the Teeth and the Fog;
  - mythical encounters;
  - the finale.
- **M6:** the flotilla, the double-hull, balance and polish.

## Next steps
1. Write `docs/SEA_ROADS.md`, the full bible, from this plan.
2. Build M0 with a workflow:
   - agents for the plumbing (the `main.js` gates, Title, saves);
   - then boat and sea;
   - then the fight (pure module plus rendering);
   - then the touch layout;
   - then adversarial review.
3. Commit and push. Then stop for the user's fun-gate playtest.

## Verification
- **Unit checks:** node scripts in the scratchpad test the pure modules:
  - the fight converges or breaks for each bite type;
  - time maths: a 14-minute day, 9 minutes of daylight, an 8-day moon.
- **Playtests:** serve with `python3 -m http.server` and drive with Playwright:
  - desktop Chromium and WebKit;
  - iPhone SE and iPhone 14 in landscape, plus a Pixel;
  - CDP touch input and 4× CPU throttle;
  - targets: at least 55 fps at `K.perf.level` ≤ 1, and heap under 300 MB;
  - text sizes meet the minimum;
  - a test that the story doesn't leak in chapter 0;
  - a long WebKit audio run.
- **Co-op (from M1b):** latency injection and same-tick claim races.
- **Art:** palette audit and the ART_BIBLE checklist.
- **Git:**
  - stage only the mode's files and the docs;
  - never stage `Github Code/` or the untracked concept images;
  - a prose commit message ending in the Co-Authored-By line;
  - `git push origin main`.
- **Memory:** save a project memory for this mode.

## Appendix: Hawaiian cultural content to review
Every use below is listed for review by a Hawaiian cultural practitioner before release. Each line gives the use and how the game frames it.
- **Kūʻula and ʻAiʻai:** spoken only as tradition, through Kupuna Moana ("some say…"), never stated as fact.
- **Koʻa:** fishing shrines. You restore the stones and offer the first catch. Fire is not part of it.
- **Kapu:** never sold. You earn access through respect and the kapu calendar.
- **ʻAumakua:** never hooked. You follow and witness them, and make an offering.
- **Kaulana mahina:** the moon calendar. Its night names are used for fishing guidance.
- **Moi:** the aliʻi fish, with a kapu season.
