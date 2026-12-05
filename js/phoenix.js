// ʻALAE-AHI, THE FIRE BIRD (phoenix): boss of the Volcanic Ascent (Section 5, level 3). Worked through
// docs/CREATURE_PROCESS.md.
//   TRUTH. In the old story the ʻalae, the mudhen, kept the secret of fire, and Māui wrung it out of her. On
//     this mountain the bird that first knew fire has become fire: Kū's servant calls her up out of the caldera
//     to hold the crater while his master works. A bird the size of a canoe made of living flame: a body with a
//     core of molten gold, wings of feathers that are tongues of fire (white at the root, gold, orange, red at
//     the tips that tear away as sparks), a crest that streams back, long tail-plumes that trail and ripple like
//     ribbons in a wind, eyes white-hot. A great bird's flight: slow deep beats, long glides, a stall to strike.
//     AWAKENED (below half her life) she dies into an egg of embers in the lava and is born again white-hot:
//     her fire burns white and blue, her plumes multiply, a halo of fire turns behind her.
//   THE BODY (remade): she is drawn from the real bird of the story, the ʻalae ʻula (the Hawaiian gallinule):
//     short rounded wings, a plump body with a white stripe along the flank, a small head with a red frontal
//     shield up the forehead and a red bill tipped yellow, a short cocked tail that flicks to flash the white
//     beneath, and long legs with enormous toes that trail behind her when she flies. Grown huge and burning:
//     ember-brown feathers each edged in fire, the stripe white-hot, the shield molten. (Awakened: slate-blue
//     and white fire.)
//   CHARACTER. A dancer made of fire, terrible and beautiful.
//   FIGHT (each attack: what it tests / telegraph / action / opening):
//     EMBER CRESCENT  reading a sweep / she rears, wings back, a line of fire showing the arc / a vast crescent
//                     of flame sweeps out across the rim, scrolls of fire curling along it / roll through its
//                     front or get behind her; after it she glides low (open)
//     FEATHER RAIN    moving / she shakes out a fan of burning feathers / they stick in the stone and burst one
//                     after another / keep moving through the gaps
//     COMET           watching above / she climbs out of sight, her mark on the ground follows you, then fixes
//                     / she dives along a line, a lane of fire burning behind her, a ring at the impact / the
//                     mark stops before she comes: step off it. She lies stunned on the rim after (open).
//     (awakened) THOUSAND FEATHERS  spacing / her halo flares / blades of light spiral out in turning arms
//                     with gaps / weave through the gaps
//     (awakened) SUN DANCE  timing / she draws herself up, burning white / four dashes across the rim, each
//                     leaving a wheel of fire / dodge each as it comes; after the fourth she is spent (open)
//     (awakened) PILLARS  reading the ground / her wings spread wide, rings glowing on the stone / pillars of
//                     fire burst up through them in waves / stand where the last wave burst
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, VX = window.VFX, TAU = Math.PI * 2;
  const { rnd, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const H2 = K.hash2;
  const RED = ["#3a0806", "#8a1a0a", "#d2401a", "#f8862e", "#ffc84a", "#fff4c8"];
  const WHITE = ["#1a1a4a", "#3a4ab0", "#5a9aff", "#9ad8ff", "#e8f8ff", "#ffffff"];
  const pal = (e) => (e.phase >= 2 ? WHITE : RED);
  ST.phoenix = { hp: 2700, r: 20, mat: "fire", kb: 0, noStun: true, boss: true, big: 40, fly: true, name: "ʻALAE-AHI, THE FIRE BIRD", frameTop: 140, colors: ["#f8862e", "#ffc84a", "#fff4c8"] };
  E.SETUP.phoenix = (e) => {
    e.z = 40; e.va = Math.PI / 2; e.flap = 0; e.cd = 2; e.phase = 1; e.hitSet = {}; e.cx = e.x; e.cy = e.y; e.orb = 1; e.hover = 0;
    e.plumes = Array.from({ length: 9 }, (_, k) => ({ pts: Array.from({ length: 14 }, (_, i) => ({ x: e.x, y: e.y + i * 4, px: e.x, py: e.y + i * 4 })), k }));
    e.wingBack = 0; e.glowK = 1;
  };
  AI.phoenix = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x); e.cd -= dt; e.moving = true;
    e.flap += dt * (st === "hover" || st === "rear" ? 2.6 : 1.1);
    const goZ = (z, k) => { e.z += (z - e.z) * Math.min(1, dt * k); };
    const glide = (gx, gy, sp) => { const dx = gx - e.x, dy = gy - e.y, dd = Math.hypot(dx, dy); if (dd > 2) { const s = Math.min(dd, sp * dt); e.x += dx / dd * s; e.y += dy / dd * s; e.va += angDiff(Math.atan2(dy, dx), e.va) * Math.min(1, dt * 2); } };
    e.untouchable = e.z > 60 || st === "egg" || st === "climb";
    e.armor = st === "perch" || st === "spent" ? 1.5 : st === "egg" ? 0 : 1;
    // rebirth at half her life
    if (e.phase === 1 && e.hp < e.max * 0.5 && st !== "dying" && st !== "egg" && st !== "hatch") { e.state = "dying"; e.st = 0; sfx(api, "plasmaNova"); return; }
    if (st === "idle" || st === "circle") {
      e.state = "circle"; goZ(36, 1.5);
      const a = Math.atan2(e.y - e.cy, e.x - e.cx) + dt * 0.5 * e.orb, R = 150; glide(e.cx + Math.cos(a) * R, e.cy + Math.sin(a) * R * 0.55, 120);
      if (e.cd <= 0) {
        const r = Math.random(), aw = e.phase >= 2;
        if (aw && r < 0.3) { e.state = "dance0"; e.st = 0; e.n = 0; sfx(api, "warcry"); }
        else if (aw && r < 0.55) { e.state = "halo"; e.st = 0; sfx(api, "chant"); }
        else if (aw && r < 0.75) { e.state = "spread"; e.st = 0; e.wave = 0; sfx(api, "inhale"); }
        else if (r < (aw ? 0.85 : 0.4)) { e.state = "rear"; e.st = 0; e.aim = toP; sfx(api, "inhale"); }
        else if (r < (aw ? 0.93 : 0.7)) { e.state = "shake"; e.st = 0; e.aim = toP; sfx(api, "wingBeat"); }
        else { e.state = "climb"; e.st = 0; sfx(api, "hawkScream"); }
      }
    } else if (st === "rear") {
      // the crescent: she rears, wings drawn back, then sweeps them through
      goZ(24, 3); e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 2); e.wingBack = sm(u / 0.75);
      if (u > 0.8) { e.state = "sweep"; e.st = 0; L.fx.push({ kind: "crescent", x: e.x, y: e.y, x2: e.aim, t: 0, dur: 1.1, R: 340, gap: e.phase }); Combat.shake = Math.min(1, Combat.shake + 0.4); sfx(api, "fire"); sfx(api, "whoosh"); }
    } else if (st === "sweep") { e.wingBack = Math.max(0, 1 - u / 0.2); goZ(14, 2); if (u > 1.1) { e.state = "circle"; e.st = 0; e.cd = rnd(1.4, 2.2) * (e.phase >= 2 ? 0.75 : 1); } }
    else if (st === "shake") {
      if (u > 0.55 && !e.shook) { e.shook = 1; const n = e.phase >= 2 ? 11 : 7; for (let k = 0; k < n; k++) { const a = e.aim + (k / (n - 1) - 0.5) * 1.8, r = 60 + Math.random() * 120, tx = e.x + Math.cos(a) * r, ty = e.y + Math.sin(a) * r * 0.75; if (!Level.solidAt(tx, ty)) L.fx.push({ kind: "phfeather", x: tx, y: ty, x2: e.x, y2: e.y - e.z, t: -k * 0.05, dur: 2.2 + k * 0.12, R: 18 }); } sfx(api, "wingBeat"); }
      if (u > 1) { e.shook = 0; e.state = "circle"; e.st = 0; e.cd = rnd(1.4, 2.2); }
    } else if (st === "climb") {
      goZ(260, 2.2); if (u > 1) { e.state = "mark"; e.st = 0; e.mx = P.x; e.my = P.y; }
    } else if (st === "mark") {
      // the mark follows you, then fixes
      if (u < 1.1) { e.mx += (P.x - e.mx) * Math.min(1, dt * 4); e.my += (P.y - e.my) * Math.min(1, dt * 4); }
      e.x += (e.mx - e.x) * Math.min(1, dt * 3); e.y += (e.my - 140 - e.y) * Math.min(1, dt * 3);
      if (u > 1.5) { e.state = "dive"; e.st = 0; e.dx0 = e.x; e.dy0 = e.y; sfx(api, "hawkScream"); }
    } else if (st === "dive") {
      const f = sm(u / 0.35); e.x = e.dx0 + (e.mx - e.dx0) * f; e.y = e.dy0 + (e.my - e.dy0) * f; e.z = 260 * (1 - f);
      if (u > 0.35 && !e.hitDown) { e.hitDown = 1; L.fx.push({ kind: "cometlane", x: e.dx0, y: e.dy0 + 140, x2: e.mx, y2: e.my, t: 0, dur: 2.2, dmg: 1 }); L.fx.push({ kind: "phring", x: e.mx, y: e.my, t: 0, dur: 0.8, R: 110, dmg: 2 }); Combat.shake = 1; sfx(api, "stone"); sfx(api, "fire"); }
      if (u > 0.4) { e.hitDown = 0; e.state = "perch"; e.st = 0; e.z = 0; }
    } else if (st === "perch") { goZ(0, 4); if (u > 1.6) { e.state = "circle"; e.st = 0; e.cd = rnd(1, 1.8); } }
    else if (st === "halo") {
      // the thousand feathers: arms of blades of light turning out of her halo
      goZ(40, 2); glide(e.cx, e.cy - 20, 80);
      if (u > 0.7) { e.spiT = (e.spiT || 0) - dt; if (e.spiT <= 0) { e.spiT = 0.09; const arms = 5, base = u * 2.2; for (let k = 0; k < arms; k++) { const a = base + k / arms * TAU; L.shots.push({ kind: "phblade", x: e.x, y: e.y - 10, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130 * 0.8, t: 0, life: 3, r: 5, dmg: 1, a }); } } }
      if (u > 3.2) { e.state = "circle"; e.st = 0; e.cd = rnd(1.4, 2); }
    } else if (st === "dance0") { goZ(10, 4); if (u > 0.6) { e.state = "dance"; e.st = 0; e.hitSet = {}; e.dfx = e.x; e.dfy = e.y; e.dtx = P.x + (P.x - e.x) * 0.4; e.dty = P.y + (P.y - e.y) * 0.4; sfx(api, "slash"); } }
    else if (st === "dance") {
      // four dashes across the rim, each leaving a wheel of fire
      const f = sm(Math.min(1, u / 0.22)), nx = e.dfx + (e.dtx - e.dfx) * f, ny = e.dfy + (e.dty - e.dfy) * f;
      if (!Level.solidAt(nx, ny + 6)) { e.x = nx; e.y = ny; }
      for (const q of E.alive || []) { const k = keyOf(q); if (e.hitSet[k]) continue; if (Math.hypot(q.x - e.x, q.y - e.y) < 30 && q._api.hurt(2, e.x, e.y, "flames")) { e.hitSet[k] = 1; E.burn && E.burn(q, 2); } }
      if (u > 0.3) {
        L.fx.push({ kind: "firewheel", x: e.x, y: e.y, x2: Math.atan2(e.dty - e.dfy, e.dtx - e.dfx), t: 0, dur: 1.2, R: 44, dmg: 1, gap: e.n });
        e.n++; if (e.n < 4) { e.st = 0; e.hitSet = {}; e.dfx = e.x; e.dfy = e.y; const a = Math.atan2(P.y - e.y, P.x - e.x) + rnd(-0.4, 0.4); e.dtx = P.x + Math.cos(a) * 70; e.dty = P.y + Math.sin(a) * 50; sfx(api, "slash"); }
        else { e.state = "spent"; e.st = 0; }
      }
    } else if (st === "spent") { goZ(0, 4); if (u > 1.6) { e.state = "circle"; e.st = 0; e.cd = rnd(1, 1.6); } }
    else if (st === "spread") {
      // pillars: waves of rings on the stone, fire bursting up through them
      goZ(50, 2); glide(e.cx, e.cy - 30, 80);
      const wv = Math.floor(u / 0.9); if (wv > e.wave - 1 && wv < 3 && u > 0.3) { e.wave = wv + 1; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + wv * 0.35, r = 60 + wv * 50 + Math.random() * 20, x = e.cx + Math.cos(a) * r, y = e.cy + Math.sin(a) * r * 0.6; if (!Level.solidAt(x, y) && !Level.waterAt(x, y)) L.fx.push({ kind: "phpillar", x, y, t: -0.8, dur: 1.6, R: 16, dmg: 2, gap: e.phase }); } const pq = P; L.fx.push({ kind: "phpillar", x: pq.x, y: pq.y, t: -0.8, dur: 1.6, R: 16, dmg: 2, gap: e.phase }); }
      if (u > 3) { e.state = "circle"; e.st = 0; e.cd = rnd(1.2, 1.8); }
    } else if (st === "dying") {
      // she falls into the fire, folding, and the fire takes her into an egg of embers
      goZ(0, 2); glide(e.cx, e.cy, 120); e.glowK = Math.max(0.2, 1 - u / 1.2);
      if (u > 1.4) { e.state = "egg"; e.st = 0; e.x = e.cx; e.y = e.cy; Combat.shake = 0.6; L.banner = { title: "SHE BURNS DOWN TO AN EGG", sub: "Something is being born in the fire", t0: t }; }
    } else if (st === "egg") {
      e.glowK = 0.4 + Math.sin(u * 8) * 0.2 + u * 0.3;
      if (u > 3.2) { e.state = "hatch"; e.st = 0; e.phase = 2; e.hp = Math.max(e.hp, e.max * 0.5); Combat.shake = 1; L.fx.push({ kind: "phring", x: e.x, y: e.y, t: 0, dur: 1.2, R: 220, dmg: 2, gap: 2 }); L.banner = { title: "ʻALAE-AHI AWAKENED", sub: "Born again, white-hot", t0: t }; sfx(api, "plasmaNova"); }
    } else if (st === "hatch") { e.glowK = 1.3; goZ(40, 2); if (u > 1.4) { e.state = "circle"; e.st = 0; e.cd = 1; } }
    e.face = Math.cos(e.va) >= 0 ? 1 : -1;
    simPlumes(e, dt, t);
  };
  // the tail-plumes: ribbons (verlet chains) hanging from the base of her tail, trailing where she flies
  function simPlumes(e, dt, t) {
    const n = e.phase >= 2 ? 9 : 6, bx = e.x - Math.cos(e.va) * 18, by = e.y - e.z - Math.sin(e.va) * 18 * 0.8;
    for (let k = 0; k < n; k++) {
      const P = e.plumes[k].pts, sp = (k - (n - 1) / 2) * 0.12;
      P[0].x = bx; P[0].y = by;
      for (let i = 1; i < P.length; i++) { const q = P[i], vx = (q.x - q.px) * 0.92, vy = (q.y - q.py) * 0.92; q.px = q.x; q.py = q.y; q.x += vx + Math.sin(t * 3 + i * 0.5 + k) * 0.2; q.y += vy + 0.15; }
      for (let it = 0; it < 2; it++) for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, seg = 5 + Math.abs(sp) * 4, f = (l - seg) / l; b.x -= dx * f; b.y -= dy * f; }
      for (let i = 1; i < 4; i++) { const back = e.va + Math.PI + sp * 2; P[i].x += (bx + Math.cos(back) * i * 5 - P[i].x) * 0.3; P[i].y += (by + Math.sin(back) * i * 4 - P[i].y) * 0.3; }
    }
  }
  const PB = {
    1: { plume: [[34, 14, 12], [62, 26, 18], [96, 42, 26], [134, 64, 34], [176, 96, 48]], shield: [[120, 14, 10], [200, 30, 18], [255, 80, 40], [255, 170, 110]], leg: [[110, 70, 10], [200, 140, 30], [255, 210, 90]] },
    2: { plume: [[22, 26, 54], [40, 52, 96], [66, 86, 140], [104, 130, 186], [150, 180, 226]], shield: [[40, 80, 200], [90, 160, 255], [190, 230, 255], [255, 255, 255]], leg: [[90, 140, 220], [170, 210, 255], [240, 250, 255]] },
  };
  function birdBuf(e) { const S = 260; if (!e._phb) { const [cv, cx] = K.canvas(S, S), img = cx.createImageData(S, S); e._phb = { S, cv, cx, img, d: new Uint32Array(img.data.buffer) }; } return e._phb; }
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  function drawBird(e, ctx, x, Y, t, P, heat, fl, g) {
    const Bf = birdBuf(e), S = Bf.S, C = S / 2, d = Bf.d; d.fill(0);
    const pb = PB[e.phase >= 2 ? 2 : 1], FIRE = P.map(hex);
    const pkc = (c) => (fl ? 0xffffffff : (255 << 24) | ((Math.min(255, c[2]) | 0) << 16) | ((Math.min(255, c[1]) | 0) << 8) | (Math.min(255, c[0]) | 0));
    const va = e.va, ca = Math.cos(va), sa = Math.sin(va), ph = (e.flap / 2) % 1, back = (e.wingBack || 0), fold = e.state === "dying" ? Math.min(1, e.st) : e.state === "spread" ? -0.15 : 0;
    const down = ph < 0.42, ext = Math.max(0.15, (down ? 1 : 0.35 + 0.65 * Math.abs(Math.cos((ph - 0.42) / 0.58 * Math.PI))) * (1 - Math.max(0, fold)) - back * 0.35 + Math.max(0, -fold));
    const lift = down ? Math.cos(ph / 0.42 * Math.PI) : -Math.cos((ph - 0.42) / 0.58 * Math.PI);
    const proj = (u, v) => [C + u * ca - v * sa, C + (u * sa + v * ca) * 0.84];
    const put = (X, Y2, c) => { X |= 0; Y2 |= 0; if (X < 0 || Y2 < 0 || X >= S || Y2 >= S) return; d[Y2 * S + X] = pkc(c); };
    // a feather: charcoal, its edge burning (the fire flickers along the margin, brightest at the tip)
    const feather = (u0, v0, du, dv, l, w, lit, seed) => {
      const nu = -dv, nv = du, n = Math.ceil(l * 2);
      for (let i = 0; i <= n; i++) {
        const f = i / n, ww = w * Math.pow(Math.sin(Math.min(1, f * 1.15) * Math.PI * 0.5 + 0.0001), 0.5) * (1 - f * 0.35), uu = u0 + du * l * f, v1 = v0 + dv * l * f;
        for (let o = -ww; o <= ww; o += 0.5) {
          const q = o / Math.max(0.5, ww), fl2 = Math.sin(t * 11 + seed + i * 0.7) * 0.5 + 0.5;
          let c;
          if (q < -0.8 || f > 0.9 || (q > 0.85 && f > 0.6)) { const hk = (f > 0.9 ? 1.2 : 0) + fl2 * 0.9; c = FIRE[Math.max(1, Math.min(5, Math.round(1.4 + hk)))]; }   // the burning edge and tip
          else { let k = Math.round(1.6 + lit * 2 + (q < 0 ? 0.5 : -0.2) - Math.abs(q) * 0.6 + PAL.bayer(i, o * 2) * 0.6); k = Math.max(0, Math.min(4, k)); c = pb.plume[k]; if (Math.abs(q) < 0.1 && f < 0.8) c = pb.plume[Math.min(4, k + 1)]; }
          const [X, Y2] = proj(uu + nu * o, v1 + nv * o); put(X, Y2, c);
        }
      }
    };
    const sc = e.phase >= 2 ? 1.12 : 1;
    // ---- the legs, trailing: long, gold, the toes enormous and spread (drawn first: under the tail)
    for (const s2 of [1, -1]) {
      const sw = Math.sin(t * 2.4 + s2) * 2, hip = [-8, s2 * 6], knee = [-24, s2 * (8 + sw * 0.3)], foot = [-44, s2 * (10 + sw)];
      for (const [a, b2, w] of [[hip, knee, 2.4], [knee, foot, 1.8]]) { const n = 20; for (let i = 0; i <= n; i++) { const f = i / n, uu = (a[0] + (b2[0] - a[0]) * f) * sc, vv = (a[1] + (b2[1] - a[1]) * f) * sc; for (let o = -w; o <= w; o += 0.5) { const [X, Y2] = proj(uu, vv + o); put(X, Y2, pb.leg[o < -w * 0.3 ? 2 : o > w * 0.4 ? 0 : 1]); } } }
      // four long toes, splayed
      for (let k = 0; k < 4; k++) { const a = Math.PI + (k - 1.5) * 0.42 + s2 * 0.15, L2 = k === 0 ? 8 : 15; for (let i = 0; i < L2; i++) { const [X, Y2] = proj((foot[0] + Math.cos(a) * i) * sc, (foot[1] + Math.sin(a) * i) * sc); put(X, Y2, pb.leg[i < L2 - 2 ? 1 : 2]); } }
    }
    // ---- the tail: short and cocked, flicking up to flash the white-hot feathers beneath
    const flick = Math.max(0, Math.sin(t * 3.1)) ** 6;
    for (let i = -3; i <= 3; i++) feather(-20 * sc, i * 2 * sc, -1, i * 0.08, 14 * sc * (1 - flick * 0.4), 2.4 * sc, 0.1 - Math.abs(i) * 0.05, i * 9 + 3);
    if (flick > 0.2) for (let i = -2; i <= 2; i++) { const L2 = 10 * flick * sc; for (let s3 = 0; s3 < L2; s3 += 0.5) for (let o = -1.5; o <= 1.5; o += 0.5) { const [X, Y2] = proj(-22 * sc - s3, i * 2.5 * sc + o); put(X, Y2, FIRE[s3 < L2 * 0.6 ? 5 : 4]); } }
    // ---- the wings: rounded (a gallinule's), on a skeleton; the far one first
    const near = Math.sin(va) >= 0 ? 1 : -1;
    for (const side of [-near, near]) {
      const s2 = side, lit = s2 === near ? 0.18 : -0.08, span = Math.cos(lift * 0.5) * sc * (e.phase >= 2 ? 1.08 : 1);
      const dir = (a) => [-Math.sin(a), s2 * Math.cos(a)];
      const hum = 0.05 + back * 0.7 + Math.max(0, fold) * 0.8, fore = 0.2 + (1 - ext) * 0.9 + back * 0.6, hand = 0.1 + (1 - ext) * 1.3 + back * 0.8;
      const L1 = 16 * span, L2 = 24 * span, L3 = 20 * span * (0.75 + ext * 0.25);
      const Sh = [6 * sc, s2 * 8 * sc], d1 = dir(hum), El = [Sh[0] + d1[0] * L1, Sh[1] + d1[1] * L1], d2 = dir(fore), Wr = [El[0] + d2[0] * L2, El[1] + d2[1] * L2], d3 = dir(hand);
      const backDir = (a) => dir(a + Math.PI / 2 * 0.98);
      // primaries: twelve, short and broad, fanned into a rounded tip
      for (let i = 0; i <= 11; i++) { const f = i / 11, ru = Wr[0] + d3[0] * L3 * f * 0.6, rv = Wr[1] + d3[1] * L3 * f * 0.6, a = hand + 0.1 + (1 - f) * (0.85 + ext * 0.3), [du, dv] = dir(a), len = (16 + Math.sin(Math.min(1, f * 1.3) * Math.PI * 0.9) * 14 - f * 6) * sc * (0.85 + ext * 0.15); feather(ru, rv, du, dv, len, (3.8 - f * 1.2) * sc, lit + lift * 0.15, i * 5 + s2); }
      for (let i = 0; i < 12; i++) { const f = i / 11, ru = El[0] + (Wr[0] - El[0]) * f, rv = El[1] + (Wr[1] - El[1]) * f, [du, dv] = backDir(fore - 0.1); feather(ru, rv, du, dv, (25 - f * 6) * sc, 3.6 * sc, lit + lift * 0.2, i * 7 + 40 + s2); }
      for (let i = 0; i < 6; i++) { const f = i / 5, ru = Sh[0] + (El[0] - Sh[0]) * f, rv = Sh[1] + (El[1] - Sh[1]) * f, [du, dv] = backDir(hum + 0.2); feather(ru, rv, du, dv, (22 + f * 3) * sc, 3.6 * sc, lit, i * 3 + 80); }
      for (let row = 0; row < 2; row++) for (let i = 0; i < 14; i++) { const f = i / 13, A = f < 0.4 ? [Sh, El, f / 0.4] : [El, Wr, (f - 0.4) / 0.6], ru = A[0][0] + (A[1][0] - A[0][0]) * A[2], rv = A[0][1] + (A[1][1] - A[0][1]) * A[2], [du, dv] = backDir((f < 0.4 ? hum : fore) + 0.2); feather(ru - du * row * 3, rv - dv * row * 3, du, dv, (9 - row * 2) * sc, 3 * sc, lit + 0.4 - row * 0.15, i + row * 20 + 120); }
      // the leading edge, white-hot
      for (const [A, B2] of [[Sh, El], [El, Wr]]) for (let k = 0; k <= 24; k++) { const f = k / 24, [X, Y2] = proj(A[0] + (B2[0] - A[0]) * f, A[1] + (B2[1] - A[1]) * f); put(X, Y2, FIRE[k % 5 === 0 ? 5 : 4]); }
    }
    // ---- the body: plump, charcoal, the flank stripe burning white
    for (let u = -22; u <= 16; u += 0.5) { const f = (u + 22) / 38, w = 13 * sc * Math.sin(Math.min(1, f * 1.08) * Math.PI * 0.94 + 0.12); for (let v = -w; v <= w; v += 0.5) { const q = v / w, l = 0.45 + q * 0.25 * -near - (1 - f) * 0.15 + PAL.bayer(u * 2, v * 2) * 0.2; let c = pb.plume[Math.max(0, Math.min(4, Math.round(l * 4)))]; if (Math.abs(Math.abs(q) - 0.78) < 0.08 && f > 0.25 && f < 0.75) c = FIRE[Math.sin(t * 8 + u) > 0 ? 5 : 4]; const [X, Y2] = proj(u * sc, v); put(X, Y2, c); } }
    // ---- the head: small and round on a short neck, the frontal shield molten red up the forehead, the bill red
    // with a gold tip, the eye white
    const hu = 22 * sc;
    for (let r = 0; r < 7 * sc; r += 0.5) for (let a = 0; a < TAU; a += 0.12) { const uu = hu + Math.cos(a) * r, vv = Math.sin(a) * r, l = 0.5 - Math.sin(a) * near * 0.2 - r / 7 * 0.3; const [X, Y2] = proj(uu, vv); put(X, Y2, pb.plume[Math.max(0, Math.min(4, Math.round(l * 4 + 0.5)))]); }
    for (let uu = hu - 2; uu <= hu + 8; uu += 0.5) for (let vv = -2.6; vv <= 2.6; vv += 0.5) { const f = (uu - hu + 2) / 10, w = 2.6 - f * 0.6; if (Math.abs(vv) > w) continue; const fl2 = Math.sin(t * 6 + uu) * 0.5 + 0.5; const [X, Y2] = proj(uu * 1, vv); put(X, Y2, pb.shield[Math.min(3, Math.round(1 + fl2 + (vv * -near > 0 ? 0.6 : 0)))]); }
    for (let uu = hu + 8; uu <= hu + 16 * sc; uu += 0.5) { const f = (uu - hu - 8) / (8 * sc), w = 2 * (1 - f * 0.8); for (let vv = -w; vv <= w; vv += 0.5) { const [X, Y2] = proj(uu, vv); put(X, Y2, f > 0.72 ? pb.leg[2] : pb.shield[vv * -near > 0 ? 2 : 1]); } }
    for (const s2 of [1, -1]) { const [X, Y2] = proj(hu + 3, s2 * 4.5); put(X, Y2, [255, 255, 240]); put(X + 1, Y2, [255, 255, 240]); }
    Bf.cx.putImageData(Bf.img, 0, 0);
    ctx.drawImage(Bf.cv, Math.round(x - C), Math.round(Y - C));
    if (g) { L0.glow(g, x + Math.cos(va) * 26, Y + Math.sin(va) * 22, 26, e.phase >= 2 ? "150,200,255" : "255,90,40", 0.5); }
    // sparks tearing off the wingtips
    if (Math.random() < 0.6) Combat.addPart({ x: e.x + rnd(-60, 60), y: e.y - (e.z || 0) + rnd(-30, 20), vx: rnd(-20, 20), vy: rnd(-50, -10), g: -10, life: 0.7, col: P[Math.random() < 0.5 ? 4 : 3], size: 1, kind: "ember", glow: true });
  }
  E.DRAW.phoenix = (e, ctx, ox, oy, t, g, introY, fl) => {
    const x = e.x - ox, y = e.y - oy + introY, z = e.z || 0, P = fl ? ["#fff", "#fff", "#fff", "#fff", "#fff", "#fff"] : pal(e), heat = (e.glowK ?? 1);
    // her light on the ground, and a heat-shadow under her
    if (g) { L0.glow(g, x, y, 160 * Math.min(1.3, heat), e.phase >= 2 ? "160,210,255" : "255,150,60", 0.4 * Math.min(1, heat)); L0.glow(g, x, y - z, 90, e.phase >= 2 ? "230,245,255" : "255,220,140", 0.22 * Math.min(1, heat)); }
    ctx.fillStyle = "rgba(20,6,4,0.35)"; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), 50 * (1 - Math.min(0.7, z / 300)), 14 * (1 - Math.min(0.7, z / 300)), 0, 0, TAU); ctx.fill();
    if (e.state === "egg") { drawEgg(ctx, x, y, t, e, g); return; }
    const Y = y - z;
    // the halo, awakened: a ring of fire turning behind her
    if (e.phase >= 2) { const R = 56 + Math.sin(t * 2) * 3, spin = t * 1.2; for (let k = 0; k < 60; k++) { const a = k / 60 * TAU + spin; if (k % 6 === 0) continue; ctx.fillStyle = k % 3 ? WHITE[3] : WHITE[5]; ctx.fillRect(Math.round(x + Math.cos(a) * R), Math.round(Y - 20 + Math.sin(a) * R * 0.6), 2, 2); } }
    // the tail-plumes: ribbons of fire, thick at the root, each ending in a flame like an eye
    const n = e.phase >= 2 ? 9 : 6;
    for (let k = 0; k < n; k++) { const Pp = e.plumes[k].pts; for (let i = 0; i < Pp.length - 1; i++) { const p = Pp[i], f = i / (Pp.length - 1), w = 4 - f * 2.5, col = P[Math.max(1, Math.round(4 - f * 3))]; ctx.fillStyle = col; ctx.fillRect(Math.round(p.x - ox - w / 2), Math.round(p.y - oy + introY - w / 2), Math.ceil(w), Math.ceil(w)); } const tp = Pp[Pp.length - 1]; ctx.fillStyle = P[5]; ctx.fillRect(Math.round(tp.x - ox) - 2, Math.round(tp.y - oy + introY) - 2, 4, 4); ctx.fillStyle = P[2]; ctx.fillRect(Math.round(tp.x - ox) - 1, Math.round(tp.y - oy + introY) - 1, 2, 2); }
    // ---- the bird herself: an ʻalae ʻula (the Hawaiian gallinule, the mudhen of the fire story) grown huge and
    // burning. Drawn from above into her own buffer on a skeleton, like the pelican: short rounded wings of
    // charcoal feathers each edged in fire; a plump body with the gallinule's white flank stripe burning white-
    // hot; the small head with its red frontal shield and red bill tipped gold; the short cocked tail flicking up
    // to show the white beneath; the long legs and enormous toes trailing behind her, as a gallinule's do in flight
    drawBird(e, ctx, x, Y, t, P, heat, fl, g);
    const ca = Math.cos(e.va), sa = Math.sin(e.va), hx = x + ca * 34, hy = Y + sa * 28 - 4;
    if (e.state === "rear" || e.state === "dance0" || e.state === "halo" && e.st < 0.7 || e.state === "spread" && e.st < 0.4 || e.state === "shake" && e.st < 0.5) telegraph(ctx, hx, hy - 30, t);
    // the mark of the comet on the ground
    if (e.state === "mark") { const u = Math.min(1, e.st / 1.1), X = e.mx - ox, Yg = e.my - oy; ctx.strokeStyle = `rgba(255,${e.phase >= 2 ? 240 : 170},80,${0.4 + u * 0.5})`; ctx.lineWidth = 1; for (const r of [22, 34]) { ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Yg), r * (1.5 - u * 0.5), r * 0.55 * (1.5 - u * 0.5), 0, 0, TAU); ctx.stroke(); } for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + u * 2; ctx.fillStyle = P[4]; ctx.fillRect(Math.round(X + Math.cos(a) * 30 * (1.5 - u)), Math.round(Yg + Math.sin(a) * 16 * (1.5 - u)), 3, 2); } }
  };
  function drawEgg(ctx, x, y, t, e, g) {
    const u = Math.min(1, e.st / 3.2), R = 18 + u * 6 + Math.sin(t * 8) * u * 2;
    for (let yy = -R * 1.3; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) { const d = Math.hypot(xx / R, yy / (R * 1.3)); if (d > 1) continue; const n = K.noise(xx / 4 + t * 2, yy / 4); const crack = Math.abs(Math.sin(xx * 0.5 + yy * 0.3 + n * 3)) < 0.12 * (0.4 + u); ctx.fillStyle = crack ? (u > 0.6 ? "#ffffff" : "#ffc84a") : d > 0.85 ? "#2a0806" : n > 0.6 ? "#8a1a0a" : "#4a0e08"; ctx.fillRect(Math.round(x + xx), Math.round(y - R + yy), 1, 1); }
    if (g) L0.glow(g, x, y - R, 60 + u * 60, "255,200,120", 0.4 + u * 0.4);
    if (Math.random() < 0.6) Combat.addPart({ x: e.x + rnd(-R, R), y: e.y - R + rnd(-R, R), vx: rnd(-20, 20), vy: -60, g: -20, life: 0.7, col: "#ffc84a", size: 1, kind: "ember", glow: true });
  }
  E.ON_DEATH.phoenix = (e) => {
    Combat.shake = 1;
    for (let k = 0; k < 90; k++) { const a = Math.random() * TAU, sp = 40 + Math.random() * 220; Combat.addPart({ x: e.x, y: e.y - (e.z || 0), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 - 40, drag: 1.4, g: -12, life: 1 + Math.random() * 1.6, col: k % 3 ? "#ffc84a" : k % 2 ? "#ffffff" : "#5a9aff", size: k % 5 ? 1 : 2, kind: "ember", glow: true }); }
    // one ember floats up out of the ash, and goes on rising
    const L = Level.cur; if (L) L.fx.push({ kind: "lastember", x: e.x, y: e.y, t: 0, dur: 6 });
  };
  E.NET.phoenix = {
    ser: (q, o) => { o.z = r1(q.z); o.va = r2(q.va); o.fp = r2(q.flap); o.ph = q.phase; o.wb = r2(q.wingBack); o.gk = r2(q.glowK); if (q.mx) { o.mx = r1(q.mx); o.my = r1(q.my); } },
    app: (e, o) => { e.z = o.z; e.va = o.va; e.flap = o.fp; e.phase = o.ph; e.wingBack = o.wb; e.glowK = o.gk; if (o.mx) { e.mx = o.mx; e.my = o.my; } },
    tick: (e, dt, t) => simPlumes(e, dt || 0.016, t || 0),
  };

  // ================================================================== her attacks
  // THE EMBER CRESCENT: a crescent of flame rolling out across the rim from where she swept, broad and bright
  // at its front, scrolls of fire curling along it (painted like the old woodblock flames: thick, spiralled,
  // edged in white), a scorch behind it that cools; it hits as its front passes
  const crescR = (r) => r.R * (1 - Math.pow(1 - Math.min(1, r.t / 0.7), 2));
  E.FX.crescent = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t > 0.75) return; const R = crescR(r), d = Math.hypot(q.x - r.x, (q.y - r.y) / 0.6), a = Math.atan2((q.y - r.y) / 0.6, q.x - r.x); if (Math.abs(d - R) < 18 && Math.abs(angDiff(a, r.x2)) < 1.1 && q._api.hurt(2, r.x, r.y, "flames")) { r.hits[key] = 1; E.burn && E.burn(q, 2); } },
    draw(ctx, r, ox, oy, t) {
      const R = crescR(r), u = r.t / r.dur, X = r.x - ox, Y = r.y - oy, P = r.gap >= 2 ? WHITE : RED, a0 = r.x2 - 1.1, a1 = r.x2 + 1.1;
      // the scorched band left behind (cooling)
      for (let a = a0; a < a1; a += 0.02) for (let rr = 20; rr < R - 10; rr += 6) { if (H2(Math.round(a * 50), rr, 4) > 0.3) continue; ctx.fillStyle = u < 0.5 ? "rgba(255,120,40,0.25)" : `rgba(30,10,8,${0.3 * (1 - u)})`; ctx.fillRect(Math.round(X + Math.cos(a) * rr), Math.round(Y + Math.sin(a) * rr * 0.6), 2, 1); }
      if (r.t > 0.85) return;
      // the front: a thick band of fire, its leading edge white
      for (let a = a0; a < a1; a += 0.008) {
        const edgeF = Math.min(1, (a - a0) / 0.25, (a1 - a) / 0.25), th = (6 + 10 * edgeF) * (1 - u * 0.6);
        for (let k = 0; k < th; k += 1) { const rr = R - k, n = K.noise(a * 12 - t * 8, k / 4); const c = k < 2 ? P[5] : k < th * 0.3 ? P[4] : n > 0.5 ? P[3] : P[2]; ctx.fillStyle = c; ctx.fillRect(Math.round(X + Math.cos(a) * rr), Math.round(Y + Math.sin(a) * rr * 0.6), 2, 1); }
      }
      // the scrolls: fire curling in spirals riding the front
      for (let k = 0; k < 9; k++) {
        const a = a0 + (k + 0.5) / 9 * (a1 - a0), cx2 = X + Math.cos(a) * (R - 10), cy2 = Y + Math.sin(a) * (R - 10) * 0.6, s0 = t * 6 + k;
        for (let s = 0; s < 20; s++) { const sa2 = s0 + s * 0.42, rr = 9 - s * 0.4; if (rr < 1) break; ctx.fillStyle = s < 4 ? P[5] : s < 10 ? P[4] : P[3]; ctx.fillRect(Math.round(cx2 + Math.cos(sa2) * rr), Math.round(cy2 + Math.sin(sa2) * rr * 0.7), 2, 2); }
      }
    },
    glow(g, r, ox, oy) { const R = crescR(r); if (r.t < 0.85) L0.glow(g, r.x - ox + Math.cos(r.x2) * R, r.y - oy + Math.sin(r.x2) * R * 0.6, 90, r.gap >= 2 ? "180,220,255" : "255,150,60", 0.55 * (1 - r.t / 0.85)); },
  };
  // a burning feather: flung out, stuck quivering in the stone, then bursting into a pillar of flame
  E.FX.phfeather = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < r.dur - 0.5 || r.t > r.dur - 0.3) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(2, r.x, r.y, "flames")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      if (r.t < 0) return; const X = r.x - ox, Y = r.y - oy, fly = Math.min(1, r.t / 0.35);
      if (fly < 1) { const fx = r.x2 + (r.x - r.x2) * fly - ox, fy = r.y2 + (r.y - r.y2) * fly - oy - Math.sin(fly * Math.PI) * 30; tongueFlat(ctx, fx, fy, Math.atan2(r.y - r.y2, r.x - r.x2), t); return; }
      const burst = r.t > r.dur - 0.5;
      if (!burst) { const quiver = Math.sin(t * 30) * 0.15; tongueFlat(ctx, X, Y - 10, -Math.PI / 2 + quiver, t); ctx.strokeStyle = `rgba(255,170,80,${0.3 + 0.4 * Math.sin(t * 12)})`; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), r.R, r.R * 0.55, 0, 0, TAU); ctx.stroke(); return; }
      const v = (r.t - (r.dur - 0.5)) / 0.5;
      for (let yy = 0; yy < 50 * (1 - v * 0.5); yy++) { const w = 6 * (1 - yy / 60), n = K.noise(yy / 5 - t * 8, 3); ctx.fillStyle = yy < 8 ? RED[5] : n > 0.5 ? RED[4] : RED[3]; ctx.fillRect(Math.round(X - w / 2 + Math.sin(yy * 0.3 + t * 10) * 2), Math.round(Y - yy), Math.ceil(w), 1); }
      VX.shock(ctx, X, Y, r.R * 1.4, v, ["#3a0806", "#d2401a", "#ffc84a", "#fff4c8"], 5, 0.6);
    },
    glow(g, r, ox, oy) { if (r.t > r.dur - 0.5) L0.glow(g, r.x - ox, r.y - oy - 20, 50, "255,150,60", 0.6); },
  };
  function tongueFlat(ctx, x, y, a, t) { for (let s = 0; s < 14; s++) { const f = s / 14, w = 4 * (1 - f) + 1; ctx.fillStyle = f < 0.2 ? RED[5] : f < 0.5 ? RED[4] : RED[3]; ctx.fillRect(Math.round(x + Math.cos(a) * s - w / 2), Math.round(y + Math.sin(a) * s - w / 2), Math.ceil(w), Math.ceil(w)); } }
  // the comet's lane: a line of fire burning where she dove, guttering out
  E.FX.cometlane = {
    hit(r, q, t, key) { r.hitT = r.hitT || {}; if (r.t > r.dur - 0.4 || t - (r.hitT[key] ?? -9) < 0.6) return; const dx = r.x2 - r.x, dy = r.y2 - r.y, l2 = dx * dx + dy * dy || 1, f = Math.max(0, Math.min(1, ((q.x - r.x) * dx + (q.y - r.y) * dy) / l2)), px = r.x + dx * f, py = r.y + dy * f; if (Math.hypot(q.x - px, q.y - py) < 12 && q._api.hurt(r.dmg || 1, px, py, "flames")) r.hitT[key] = t; },
    draw(ctx, r, ox, oy, t) { const dx = r.x2 - r.x, dy = r.y2 - r.y, L2 = Math.hypot(dx, dy), u = r.t / r.dur; for (let s = 0; s < L2; s += 2) { const f = s / L2, n = K.noise(s / 6, t * 3), h = (6 + n * 8) * (1 - u); ctx.fillStyle = n > 0.6 ? "#ffc84a" : "#f8862e"; ctx.fillRect(Math.round(r.x + dx * f - ox), Math.round(r.y + dy * f - oy - h), 2, Math.ceil(h)); ctx.fillStyle = "rgba(40,10,6,0.5)"; ctx.fillRect(Math.round(r.x + dx * f - ox), Math.round(r.y + dy * f - oy), 3, 2); } },
  };
  // a ring of fire rolling out from an impact (or from her rebirth)
  E.FX.phring = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key]) return; const R = r.R * (r.t / r.dur), d = Math.hypot(q.x - r.x, (q.y - r.y) / 0.62); if (Math.abs(d - R) < 12 && q._api.hurt(r.dmg || 2, r.x, r.y, "flames")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy) { const u = r.t / r.dur; VX.shock(ctx, r.x - ox, r.y - oy, r.R, u, r.gap >= 2 ? ["#1a1a4a", "#5a9aff", "#e8f8ff", "#ffffff"] : ["#3a0806", "#d2401a", "#ffc84a", "#fff4c8"], 7, 0.62); VX.cracks(ctx, r.x - ox, r.y - oy, 30, Math.min(1, u * 2), ["#0a0606", "#3a1010", "#6a2010", "#ff8a3a"], 11, 8, [255, 140, 60]); },
    glow(g, r, ox, oy) { L0.glow(g, r.x - ox, r.y - oy, r.R * (r.t / r.dur) + 30, r.gap >= 2 ? "180,220,255" : "255,150,60", 0.5 * (1 - r.t / r.dur)); },
  };
  // the Sun Dance's wheel: a circle of white fire turning where she passed, sparks flung off its rim
  E.FX.firewheel = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t > 0.5) return; if (Math.abs(Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) - r.R * Math.min(1, r.t / 0.2)) < 10 && q._api.hurt(r.dmg || 1, r.x, r.y, "flames")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) { const u = r.t / r.dur, R = r.R * Math.min(1, r.t / 0.2), X = r.x - ox, Y = r.y - oy; VX.smear(ctx, X, Y - 8, R * 0.5, R, r.x2 - Math.PI * 1.6 * Math.min(1, u * 2.5), r.x2, WHITE, 0.7); for (let k = 0; k < 24; k++) { const a = k / 24 * TAU + t * 6; if (k % 3) continue; ctx.fillStyle = WHITE[5]; ctx.fillRect(Math.round(X + Math.cos(a) * R), Math.round(Y - 8 + Math.sin(a) * R * 0.7), 2, 2); } if (u > 0.5) { ctx.globalAlpha = 1 - u; ctx.fillStyle = "rgba(30,30,60,0.4)"; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), R, R * 0.6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; } },
    glow(g, r, ox, oy) { L0.glow(g, r.x - ox, r.y - oy, 70, "200,230,255", 0.6 * (1 - r.t / r.dur)); },
  };
  // a pillar of fire through a ring on the stone: the ring brightens, then the pillar, then a scorch
  E.FX.phpillar = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0 || r.t > 0.4) return; if (Math.hypot(q.x - r.x, (q.y - r.y) / 0.7) < r.R && q._api.hurt(r.dmg || 2, r.x, r.y, "flames")) { r.hits[key] = 1; E.burn && E.burn(q, 2); } },
    draw(ctx, r, ox, oy, t) {
      const X = r.x - ox, Y = r.y - oy, P = r.gap >= 2 ? WHITE : RED;
      if (r.t < 0) { const u = 1 + r.t / 0.8; ctx.strokeStyle = P[3]; ctx.globalAlpha = 0.3 + u * 0.6; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), r.R, r.R * 0.55, 0, 0, TAU); ctx.stroke(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + t * 2; ctx.fillStyle = P[4]; ctx.fillRect(Math.round(X + Math.cos(a) * r.R), Math.round(Y + Math.sin(a) * r.R * 0.55), 1, 2); } ctx.globalAlpha = 1; return; }
      const u = r.t / r.dur, h = 110 * Math.min(1, r.t / 0.1) * (1 - Math.max(0, u - 0.4) / 0.6);
      for (let yy = 0; yy < h; yy++) { const w = r.R * 0.9 * (1 - yy / (h * 1.4)) * (1 + 0.2 * Math.sin(yy * 0.3 - t * 20)), n = K.noise(yy / 7 - t * 10, 1); ctx.fillStyle = yy < 6 ? P[5] : n > 0.55 ? P[4] : n > 0.35 ? P[3] : P[2]; ctx.fillRect(Math.round(X - w / 2), Math.round(Y - yy), Math.ceil(w), 1); ctx.fillStyle = P[5]; ctx.fillRect(Math.round(X - w * 0.12), Math.round(Y - yy), Math.max(1, Math.round(w * 0.24)), 1); }
      if (u > 0.3) { ctx.fillStyle = `rgba(30,10,8,${0.5 * (1 - u)})`; ctx.beginPath(); ctx.ellipse(Math.round(X), Math.round(Y), r.R, r.R * 0.5, 0, 0, TAU); ctx.fill(); }
    },
    glow(g, r, ox, oy) { if (r.t > 0) L0.glow(g, r.x - ox, r.y - oy - 40, 60, r.gap >= 2 ? "200,230,255" : "255,150,60", 0.6 * (1 - r.t / r.dur)); },
  };
  // a blade of light from the halo: a sliver of white fire turning as it flies
  E.SHOT_DRAW.phblade = (ctx, s, x, y, t) => { const a = Math.atan2(s.vy, s.vx); for (let k = -5; k <= 5; k++) { const w = 2 - Math.abs(k) * 0.3; ctx.fillStyle = Math.abs(k) < 2 ? WHITE[5] : WHITE[3]; ctx.fillRect(Math.round(x + Math.cos(a + Math.PI / 2) * k - w / 2), Math.round(y + Math.sin(a + Math.PI / 2) * k - w / 2), Math.max(1, Math.round(w)), Math.max(1, Math.round(w))); } for (let k = 1; k < 6; k++) { ctx.fillStyle = `rgba(150,210,255,${0.5 - k * 0.08})`; ctx.fillRect(Math.round(x - Math.cos(a) * k * 2), Math.round(y - Math.sin(a) * k * 2), 2, 1); } };
  // her last ember, drifting up out of the ash
  E.FX.lastember = { draw(ctx, r, ox, oy, t) { const u = r.t / r.dur, X = r.x - ox + Math.sin(r.t * 2) * 6, Y = r.y - oy - u * 160; ctx.globalAlpha = u > 0.8 ? (1 - u) / 0.2 : 1; ctx.fillStyle = "#ffc84a"; ctx.fillRect(Math.round(X) - 1, Math.round(Y) - 1, 3, 3); ctx.fillStyle = "#ffffff"; ctx.fillRect(Math.round(X), Math.round(Y), 1, 1); ctx.globalAlpha = 1; }, glow(g, r, ox, oy) { L0.glow(g, r.x - ox, r.y - oy - (r.t / r.dur) * 160, 20, "255,200,120", 0.6); } };

  Gear.ELEMENT_OF.phoenix = "fire";
  Gear.BEASTS.phoenix = ["ʻAlae-ahi, the fire bird", "fire", "The bird that first knew fire, called up out of the crater by Kū's servant to hold it. The ember crescent, burning feathers, the comet's dive. Brought down to half, she burns into an egg and is born again white-hot: blades spiralling from her halo, the sun dance, pillars of fire. Boss of the Volcanic Ascent."];
})();
