// The abyss's horrors, remade a third time through docs/CREATURE_PROCESS.md after the user's note: "the characters
// look too basic ... make them seem relentless and move scarily" (the hog man, the green lady), and the Mirror and
// the Abomination as cool as the best bosses. Loaded after js/abyss2.js, js/abyssfoes.js and js/tikifoes.js, whose
// AIs these extend and whose drawings these replace.
//
// THE HOG MAN. TRUTH: a wild boar made into a man (the valley stories' pig-man): the boar's long wedge of a head
//   and flat snout-disc, tusks curving up out of the lower jaw, small eyes red in the dark, ears laid back; a mane
//   of bristles from the crown down the spine that stands when it's roused; a massive hunched body in coarse
//   grizzled hair over a barrel chest, arms of a man ending in cloven hooves that hang to its knees; a boar's legs
//   (knee forward, hock back, on the tips of the hooves). A boar's breath: snorting, steam in the cold, slaver.
//   CHARACTER: a bully of muscle and bristle that only knows forward. It does not stop. It does not tire.
//   MOTION: a heavy rolling lope, head swinging low, never still; every few steps a sudden lunge; on all fours it
//   gallops, and at the end of a charge it skids, wheels and comes again.
//   FIGHT: GORE CHARGE (paws, steam, then a gallop that turns and comes again: twice, three times hurt);
//   TUSK RIPS up close; ROOT (clods flung); SQUEAL (you reel); new LEAP (it rears and comes down on you, the
//   ground cracking: step off the mark).
// THE GREEN LADY. TRUTH: the green lady of Wahiawā gulch: tall, gaunt, covered in green, limu and moss hanging off
//   her to the ground, long wet hair down over her face, long thin arms and longer fingers; where she stands the
//   ground goes wet; when she wails the hair parts on a pale face with black eyes.
//   CHARACTER: grief in the shape of a drowned woman, reaching, and she will not stop reaching.
//   MOTION (the scary part): she does not walk. She stands, twitching, her head ticking to one side, and then she
//   is suddenly much closer (a lurch, a smear of green where she was). When she hunts she drops to all fours and
//   SCUTTLES at you, too fast, limbs wrong. Everything that hangs from her is simulated and streams after her.
//   FIGHT: REACH (moss drags you to her), WAIL (a ring), HAIR LASH, SINK and rise; new CRAWL (she drops and
//   scuttles at you and seizes you: roll aside).
// THE MIRROR. TRUTH: obsidian, the old ones' mirror-stone: black glass breaking in curved facets with razor edges
//   and a white specular where light catches it. A knight of it twice a man's height, its slabs held together by
//   nothing, violet light in the gaps, every part floating and settling a moment after the next; a crown of shards
//   turning over its head; in its chest a pane polished to a mirror with YOU in it, moving as you move; in its hand
//   your strongest weapon, cut huge from the same glass. When it moves fast it leaves reflections of itself behind.
//   Broken (at half), the pane cracks, red light pours from the gaps, and it hunts.
// THE ABOMINATION. TRUTH: where the third star's light pooled in the Hall of Tikis, the temple's carvings melted
//   together and woke: a totem of fused kiʻi rising out of a pool of black, and out of it, on long necks of root and
//   tar, five carved heads, each with its mouth open on a red throat. The necks are alive (simulated chains that
//   sway, coil and lunge on their own); the heads snap at you, spit and scream. A crown of the fallen star's light
//   turns over it. CHARACTER: a hydra made of every god the temple ever carved, all of them screaming.
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, VX = window.VFX, TAU = Math.PI * 2;
  const { rnd, telegraph, angDiff, tryMove } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const hitAny = (...a) => E.lib4.hitAny(...a);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const r2 = (v) => Math.round((v || 0) * 100) / 100;
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  const lerp = (a, b, k) => a + (b - a) * k, H2 = K.hash2;
  const shadow = (ctx, x, y, rx, ry, a) => { ctx.fillStyle = `rgba(6,4,8,${a})`; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); };
  const me = () => window.__G && __G.player;

  // ================================================================== THE HOG MAN
  const HAIR = [[10, 8, 8], [24, 18, 16], [40, 30, 24], [60, 44, 32], [84, 62, 44], [112, 86, 60]];
  const TIP = [[96, 70, 46], [134, 102, 68], [168, 134, 92]];
  const SNT = [[70, 44, 44], [112, 74, 70], [150, 106, 98], [184, 140, 128]];
  const TSK = [[140, 128, 104], [204, 194, 170], [244, 238, 220]];
  const HOOF = [[10, 8, 8], [28, 24, 24], [52, 46, 44]];
  const MALO = [[44, 30, 20], [80, 58, 38], [120, 92, 60]];
  const hog0 = AI.hogman;
  AI.hogman = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x), hurt = e.hp < e.max * 0.5;
    e.breath = (e.breath || 0) - dt;
    if (e.breath <= 0) { e.breath = rnd(0.7, 1.4); const f = e.face || 1; for (let k = 0; k < 3; k++) Combat.addPart({ kind: "puff", pal: "steam", x: e.x + f * 26, y: e.y - 30 + rnd(-2, 2), vx: f * rnd(20, 40), vy: rnd(-12, -4), g: -10, drag: 2, life: 0.8, size: 1.6, grow: 3, a: 0.45 }); }
    // the leap: it rears, a crack marks where it will land (following you, then set), and it comes down on you
    if (st === "leapW") { e.rear = sm(u / 0.45); if (u < 0.35) { e.tx += (P.x - e.tx) * Math.min(1, dt * 8); e.ty += (P.y - e.ty) * Math.min(1, dt * 8); } e.face = e.tx >= e.x ? 1 : -1; if (u > 0.5) { e.state = "leap"; e.st = 0; e.x0 = e.x; e.y0 = e.y; e.hitSet = {}; sfx(api, "warcry"); } return; }
    if (st === "leap") { const k = Math.min(1, u / 0.42); e.x = lerp(e.x0, e.tx, sm(k)); e.y = lerp(e.y0, e.ty, sm(k)); e.z = Math.sin(k * Math.PI) * 44; e.rear = 1 - k; if (Level.solidAt(e.x, e.y)) { e.x = e.x0 + (e.tx - e.x0) * sm(k * 0.85); e.y = e.y0 + (e.ty - e.y0) * sm(k * 0.85); } if (k >= 1) { e.z = 0; e.state = "skid"; e.st = 0.3; Combat.shake = Math.min(1, Combat.shake + 0.5); sfx(api, "boom"); L.fx.push({ kind: "quake", x: e.x, y: e.y, t: 0, dur: 0.45, R: 54, dmg: 1 }); VX.billow(e.x, e.y, 10, "dust", { sp: 50, rise: 8, r: 10, size: 2.6, grow: 4 }); hitAny(e, e.x, e.y, 30, 2, e.hitSet, "stomp"); } return; }
    // relentless: it never rests long, lunges as it comes, and every charge turns and comes again
    if ((st === "trot" || st === "idle") && e.cd > 0.7) e.cd = 0.7;
    if (st === "paw" && u > 0.5) { e.state = "charge"; e.st = 0; e.hitSet = {}; sfx(api, "warcry"); }
    if (st === "skid" && u > 0.32 && !e.stun && (e.again || 0) < (hurt ? 2 : 1)) { e.again = (e.again || 0) + 1; e.state = "paw"; e.st = 0.35; e.aim = toP; sfx(api, "growl"); return; }
    if ((st === "trot" || st === "idle") && e.cd <= 0 && d > 70 && d < 170 && Math.random() < 0.3) { e.state = "leapW"; e.st = 0; e.tx = P.x; e.ty = P.y; e.cd = 0.6; L.fx.push({ kind: "hogmark", x: P.x, y: P.y, t: 0, dur: 0.95, src: e }); sfx(api, "growl"); return; }
    hog0.call(this, e, dt, t, P, L, api, d);
    if (e.state === "trot") {
      e.again = 0; e.rear = Math.max(0, (e.rear || 0) - dt * 4);
      if (d > 34) { const sp = 46 + (e.lunge > 0 ? 220 : 0); if (tryMove(e, Math.cos(toP) * sp * dt, Math.sin(toP) * sp * dt)) { e.moving = true; e.gp = (e.gp || 0) + dt * (e.lunge > 0 ? 3.4 : 1.2); } }
      e.lunge = (e.lunge || 0) - dt; e.lungeT = (e.lungeT ?? rnd(1, 2.4)) - dt;
      if (e.lungeT <= 0 && d < 150 && d > 40) { e.lungeT = rnd(1.2, 2.6); e.lunge = 0.22; sfx(api, "growl"); Combat.addPart({ kind: "puff", pal: "dust", x: e.x, y: e.y, vx: 0, vy: -6, g: 0, drag: 2, life: 0.5, size: 2, grow: 3, a: 0.4 }); }
    } else e.rear = Math.max(0, (e.rear || 0) - dt * 3);
  };
  E.FX.hogmark = { draw(ctx, r, ox, oy, t) { const e = r.src; if (e && e.state === "leapW") { r.x = e.tx; r.y = e.ty; } if (e && !/leapW|leap/.test(e.state)) { r.t = r.dur; return; } const u = Math.min(1, r.t / r.dur), X = Math.round(r.x - ox), Y = Math.round(r.y - oy), set = e && (e.state === "leap" || e.st > 0.35); ctx.globalAlpha = 0.2 + u * 0.3; ctx.fillStyle = "#0a0604"; ctx.beginPath(); ctx.ellipse(X, Y, 26, 9, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; VX.cracks(ctx, X, Y, 30, u, ["#0a0604", "#2a1a10", "#5a3a20", "#8a6a40"], 6, 5, set ? [255, 120, 60] : null); } };
  E.DRAW.hogman = (e, ctx, ox, oy, t, g, introY, fl) => {
    const B = RS.buf(e, "_hog2", 170, 150); B.clear(); B.fl = fl;
    const f = e.face || 1, C = B.C, base = B.H - 22, fours = e.fours || 0, mane = e.mane || 0, rear = e.rear || 0, ph = ((e.gp || 0) % 1 + 1) % 1, mv = e.moving || e.state === "charge" ? 1 : 0, z = e.z || 0;
    const breathe = Math.sin(t * 3.2) * 0.8, bob = mv * Math.abs(Math.sin(ph * TAU)) * (1 + fours * 1.5);
    const P = (lx, ly) => [C + lx * f, base - ly];
    // the skeleton, upright (lope) or down on all fours (charge), or reared to leap
    const hip = [lerp(-6, -16, fours), lerp(30, 24, fours) + bob * 0.4 + rear * 4], sh = [lerp(6, 12, fours) - rear * 6, lerp(52, 28, fours) + breathe + bob + rear * 16], hd = [sh[0] + lerp(10, 15, fours) - rear * 2, sh[1] + lerp(-2, -6, fours) + rear * 6 + Math.sin(t * 2.1) * 0.6];
    const hook = e.hook || 0;
    // ---- the far legs and arm
    const leg = (near, phase) => {
      const s2 = RS.stepFoot(ph + phase, mv * (4 + fours * 4), mv * (3 + fours * 2)), j = P(hip[0] + (near ? 1 : -2), hip[1] - 2), lit = near ? 0.1 : -0.3;
      const foot = P(hip[0] + 2 + s2[0] + (near ? 0 : 3), s2[1] + (rear ? 2 : 0)), ank = [foot[0] - f * 6, foot[1] - 6], kn = RS.ik2(j, ank, 13, 11, f > 0 ? -1 : 1);
      RS.seg(B, j, kn, 7, 5, HAIR, lit); RS.seg(B, kn, ank, 4, 3, HAIR, lit); RS.seg(B, ank, foot, 3, 2.4, HAIR, lit - 0.05);
      RS.disc(B, [foot[0] + f * 2, foot[1]], 3.4, 2, HOOF, 0, true); B.put(foot[0] + f * 2, foot[1] + 1, HOOF[0]);
    };
    const arm = (near, phase) => {
      const j = P(sh[0] + (near ? 2 : -2), sh[1] - 4), lit = near ? 0.14 : -0.3;
      let hand;
      if (fours > 0.5) { const s2 = RS.stepFoot(ph + phase, mv * 8, mv * 5); hand = P(sh[0] + 6 + s2[0], s2[1]); }
      else if (rear > 0.3) hand = P(sh[0] + 10, sh[1] + 10 + (near ? 0 : 4));
      else if (hook) hand = P(sh[0] + 14 + hook * 4, sh[1] - 18 + hook * 22);
      else hand = P(sh[0] + 6 + Math.sin((ph + phase) * TAU) * 6 * mv, 10 + Math.abs(Math.sin(t * 1.4)) * 2);
      const el = RS.ik2(j, hand, 16, 16, f > 0 ? 1 : -1);
      RS.seg(B, j, el, 7, 6, HAIR, lit); RS.seg(B, el, hand, 6, 4.6, HAIR, lit);
      RS.disc(B, hand, 4, 3, HOOF, lit, true); B.put(hand[0] + f * 2, hand[1] + 2, HOOF[0]); B.put(hand[0] + f * 2, hand[1] + 1, HOOF[0]);
    };
    leg(false, 0.5); arm(false, 0);
    // ---- the body: the barrel of the chest and the hump of the shoulders over small hips, coarse grizzled hair
    // laid back along the body (short strokes, lit on top), the brown tips catching the light
    const hair = (X, Y2, l) => { const k = H2((X / 2) | 0, (Y2 + ((X * 0.5) | 0)) | 0, 7); return k > 0.85 ? RS.shade(TIP, l, X, Y2) : RS.shade(HAIR, l + (k - 0.5) * 0.2, X, Y2); };
    const blob = (c, rx, ry, l0) => { const p = P(c[0], c[1]); for (let yy = -ry; yy <= ry; yy += 0.5) for (let xx = -rx; xx <= rx; xx += 0.5) { const q = (xx / rx) ** 2 + (yy / ry) ** 2; if (q > 1) continue; B.put(p[0] + xx, p[1] + yy, hair(p[0] + xx, p[1] + yy, l0 - yy / ry * 0.22 - xx * f / rx * 0.08 - q * 0.22)); } };
    blob(hip, 11, 10, 0.46); blob([lerp(hip[0], sh[0], 0.5), lerp(hip[1], sh[1], 0.5) - 2], 13, 12, 0.5); blob(sh, 15, 13, 0.6);
    for (let k = 0; k < 10; k++) { const p = P(sh[0] + 6 + Math.sin(k) * 2, sh[1] - 6 - k * 1.2); B.put(p[0], p[1], TIP[k % 3]); }   // the paler hair of the chest
    // the malo, frayed strips swinging
    for (let k = 0; k < 6; k++) { const a = P(hip[0] - 8 + k * 3.2, hip[1] - 4), sw = Math.sin(t * 3 + k + (e.gp || 0) * 6) * 2 * (1 + mv); RS.seg(B, a, [a[0] + sw * f, a[1] + 9 + (k % 2) * 3], 1.8, 1, MALO, 0.1, { rim: false }); }
    RS.seg(B, P(hip[0] - 10, hip[1] - 3), P(hip[0] + 8, hip[1] - 2), 2.4, 2.4, MALO, 0.2);
    // ---- the mane: stiff bristles from the crown down the spine, standing when it's roused, quivering
    for (let k = 0; k < 16; k++) { const q = k / 15, bx = lerp(hd[0] - 4, hip[0] - 6, q), by = lerp(hd[1] + 6, hip[1] + 8, q) + Math.sin(q * Math.PI) * 6, L2 = 3 + mane * 6 * Math.sin(q * Math.PI * 0.9 + 0.3) + 1, a = lerp(1.9, 2.5, q) - mane * 0.5 + Math.sin(t * 30 + k) * 0.08 * mane; const r0 = P(bx, by), tip = P(bx + Math.cos(a) * L2, by + Math.sin(a) * L2); RS.seg(B, r0, tip, 1.4, 0.4, HAIR, 0.2, { rim: false }); B.put(tip[0], tip[1], TIP[1]); }
    leg(true, 0); arm(true, 0.5);
    // ---- the head: the long wedge of a boar's skull low and forward, the snout-disc, the lower jaw with the tusks
    // curving up out of it (ripping upward in the hook), small red eyes, ears laid back; slaver at the mouth
    const sk = P(hd[0], hd[1]); RS.disc(B, sk, 8, 7.5, HAIR, 0.15, true);
    RS.poly(B, [P(hd[0] + 3, hd[1] + 5), P(hd[0] + 17, hd[1] + 1), P(hd[0] + 18, hd[1] - 4), P(hd[0] + 3, hd[1] - 5)], (X, Y2) => hair(X, Y2, 0.55 - (Y2 - sk[1]) * 0.03));
    RS.disc(B, P(hd[0] + 18, hd[1] - 1), 2.4, 3.6, SNT, 0.2, true); B.put(...P(hd[0] + 19, hd[1]), SNT[0]); B.put(...P(hd[0] + 19, hd[1] - 2), SNT[0]);
    const jaw = e.state === "squeal" || e.state === "squealW" ? 0.5 : e.state === "charge" ? 0.25 : Math.max(0, Math.sin(t * 1.7)) * 0.1;
    RS.poly(B, [P(hd[0] + 3, hd[1] - 5), P(hd[0] + 15, hd[1] - 5 - jaw * 5), P(hd[0] + 14, hd[1] - 8 - jaw * 6), P(hd[0] + 4, hd[1] - 8)], (X, Y2) => hair(X, Y2, 0.3));
    for (const sd of [0, 1]) { let px = hd[0] + 12 - sd * 2, py = hd[1] - 5 - jaw * 4; const pts = []; for (let k = 0; k < 8; k++) { pts.push(P(px, py)); px += 1.3 + hook * 0.4 - k * 0.12; py += 2 - k * 0.1 + hook * 0.6; } for (let k = 0; k + 1 < pts.length; k++) RS.seg(B, pts[k], pts[k + 1], 2 - k * 0.22, 1.8 - k * 0.22, TSK, sd ? -0.2 : 0.25, { rim: false }); }
    const angry = e.state === "charge" || e.state === "paw" || e.state === "leapW" || e.lunge > 0 || mane > 0.5;
    B.put(...P(hd[0] + 6, hd[1] + 2), angry ? [255, 70, 40] : [200, 40, 30]); B.put(...P(hd[0] + 7, hd[1] + 2), angry ? [255, 200, 120] : [150, 30, 24]);
    RS.poly(B, [P(hd[0] - 2, hd[1] + 5), P(hd[0] - 9, hd[1] + 9 + Math.sin(t * 4) * 0.6), P(hd[0] - 3, hd[1] + 1)], (X, Y2) => hair(X, Y2, 0.45));
    if (Math.sin(t * 2.3) > 0.7) { const dr = P(hd[0] + 13, hd[1] - 9 - ((t * 20) % 5)); B.put(dr[0], dr[1], [200, 210, 210]); }
    // scars across the hide
    for (let k = 0; k < 6; k++) B.put(...P(sh[0] - 6 + k, sh[1] + 4 - k * 0.8), TIP[2]);
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY);
    shadow(ctx, x, y, 22 * (1 - Math.min(0.5, z / 100)), 6, 0.45);
    B.draw(ctx, x, y - z - B.H / 2 + 22);
    if (g && angry) L0.glow(g, x + f * 30, y - z - 46, 10, "255,60,30", 0.5);
    if (e.state === "paw" || e.state === "squealW" || e.state === "leapW" || e.state === "hookW") telegraph(ctx, x, y - z - 86, t);
  };
  E.NET.hogman = { ser: (q, o) => { o.mn = r2(q.mane); o.fo = r2(q.fours); o.gp = r2(q.gp); o.hk = r2(q.hook); o.re = r2(q.rear); o.z = r2(q.z); o.lu = r2(q.lunge); }, app: (e, o) => { e.mane = o.mn; e.fours = o.fo; e.gp = o.gp; e.hook = o.hk; e.rear = o.re; e.z = o.z; e.lunge = o.lu; } };

  // ================================================================== THE GREEN LADY
  const MOSS = [[8, 18, 10], [14, 32, 16], [24, 50, 24], [38, 72, 34], [60, 100, 48], [92, 136, 72]];
  const WEED = [[6, 22, 18], [12, 38, 30], [20, 58, 42], [34, 84, 56]];
  const PALE = [[70, 92, 80], [118, 142, 122], [170, 192, 170], [214, 228, 210]];
  const HAIRW = [[4, 8, 6], [10, 16, 12], [18, 28, 22], [30, 44, 34], [52, 70, 56]];
  const gl0 = AI.greenlady;
  AI.greenlady = function (e, dt, t, P, L, api, d) {
    const st = e.state, u = e.st, toP = Math.atan2(P.y - e.y, P.x - e.x);
    // the head ticks: snapping to a new angle now and then, holding it
    e.twT = (e.twT || 0) - dt; if (e.twT <= 0) { e.twT = rnd(0.25, 1.1); e.tw = rnd(-0.6, 0.6) * (Math.random() < 0.3 ? 1.6 : 1); }
    e.twA = (e.twA || 0) + ((e.tw || 0) - (e.twA || 0)) * Math.min(1, dt * 30);
    // CRAWL: she drops onto all fours and scuttles at you, too fast, limbs wrong; at the end she seizes you
    if (st === "crawlW") { e.crawl = sm(u / 0.3); e.aim = toP; e.face = Math.cos(toP) >= 0 ? 1 : -1; if (u > 0.4) { e.state = "crawl"; e.st = 0; e.hitSet = {}; sfx(api, "scream"); } return; }
    if (st === "crawl") {
      e.crawl = 1; e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 5); e.face = Math.cos(e.aim) >= 0 ? 1 : -1; e.gp = (e.gp || 0) + dt * 6;
      const moved = tryMove(e, Math.cos(e.aim) * 240 * dt, Math.sin(e.aim) * 240 * dt);
      if (Math.random() < 0.5) L.fx.push({ kind: "glwet", x: e.x + rnd(-6, 6), y: e.y + rnd(-2, 3), t: 0, dur: 3 });
      if (d < 22 || u > 1 || !moved) {
        for (const q of E.alive || []) if (Math.hypot(q.x - e.x, q.y - e.y) < 26 && !q.rolling && q._api.hurt(2, e.x, e.y, "claw")) { if (q === me()) q.webT = 0.9; sfx(api, "grab"); }
        e.state = "rise"; e.st = 0; e.cd = rnd(0.6, 1.1);
      }
      return;
    }
    if (st === "rise") { e.crawl = Math.max(0, 1 - u / 0.4); if (u > 0.5) { e.state = "drift"; e.st = 0; } return; }
    e.crawl = Math.max(0, (e.crawl || 0) - dt * 3);
    if ((st === "idle" || st === "drift") && e.cd <= 0 && d > 50 && d < 200 && Math.random() < 0.4) { e.state = "crawlW"; e.st = 0; e.cd = rnd(1, 1.6); sfx(api, "inhale"); return; }
    const x0 = e.x, y0 = e.y;
    gl0.call(this, e, dt, t, P, L, api, d);
    // she doesn't drift: she stands, twitching, and then she's suddenly closer (a lurch, a smear where she was)
    if (e.state === "drift") {
      e.x = x0; e.y = y0; e.lurchT = (e.lurchT ?? rnd(0.5, 1.2)) - dt;
      if (e.lurchT <= 0 && d > 40) {
        e.lurchT = rnd(0.45, 1.1); const a = toP + rnd(-0.5, 0.5), dist = Math.min(d - 30, rnd(50, 90)); let k = 0;
        e.smear = { x: e.x, y: e.y, t: 0 }; for (; k < 12; k++) { if (!tryMove(e, Math.cos(a) * dist / 12, Math.sin(a) * dist / 12)) break; }
        sfx(api, "whoosh"); L.fx.push({ kind: "glsmear", x: e.smear.x, y: e.smear.y, x2: e.x, y2: e.y, t: 0, dur: 0.35, f: e.face || 1 });
      }
      e.face = Math.cos(toP) >= 0 ? 1 : -1;
    }
  };
  E.FX.glsmear = { draw(ctx, r, ox, oy) { const u = r.t / r.dur; for (let k = 0; k < 6; k++) { const q = k / 6, X = Math.round(r.x + (r.x2 - r.x) * q - ox), Y = Math.round(r.y + (r.y2 - r.y) * q - oy); ctx.globalAlpha = (1 - u) * 0.18 * (0.4 + q); ctx.fillStyle = "#1e3a24"; ctx.fillRect(X - 6, Y - 70, 12, 70); ctx.fillStyle = "#4a7a4a"; ctx.fillRect(X - 3, Y - 66, 2, 60); } ctx.globalAlpha = 1; } };
  E.DRAW.greenlady = (e, ctx, ox, oy, t, g, introY, fl) => {
    const B = RS.buf(e, "_gl2", 190, 230), S = 1.35; B.clear(); B.fl = fl;
    const f = e.face || 1, C = B.C, base = B.H - 18, sink = e.sink || 0, crawl = e.crawl || 0, tw = e.twA || 0;
    const wail = e.state === "wail" || e.state === "wailW", lash = e.lash || 0, reach = e.state === "reach" || e.state === "reachW";
    const drop = Math.round(sink * 120), P = (lx, ly) => [C + lx * f * S, base - ly * S + drop];
    const dt = Math.min(0.05, Math.max(0, t - (e._tt || t))); e._tt = t;
    // the skeleton: tall and upright, or down on all fours (crawl), the back arched, the head low and forward
    const hip = [lerp(-2, -14, crawl), lerp(40, 14, crawl)], sh = [lerp(2, 10, crawl), lerp(70, 22, crawl)], hd = [sh[0] + lerp(3, 14, crawl) + tw * 2, sh[1] + lerp(9, -2, crawl) - Math.abs(tw) * 2];
    const W = (p) => [e.x + (p[0] - C), e.y - (base - p[1]) + 0];
    // ---- the long thin arms: hanging past her knees, the fingers longer still; reaching, flung up when she wails
    const arm = (near) => {
      const j = P(sh[0] + (near ? 2 : -3), sh[1] - 2), lit = near ? 0.1 : -0.3;
      let hand;
      if (crawl > 0.5) { const s2 = RS.stepFoot(((e.gp || 0) + (near ? 0 : 0.5)) % 1, 10, 6); hand = P(sh[0] + 12 + s2[0], s2[1]); }
      else if (wail) hand = P(sh[0] + (near ? 10 : -10), sh[1] + 22 + Math.sin(t * 20) * 1.5);
      else if (reach || lash > 0.2) hand = P(sh[0] + 30, sh[1] - 6 + Math.sin(t * 6) * 2);
      else hand = P(sh[0] + 4 + Math.sin(t * 0.8 + (near ? 0 : 2)) * 2, sh[1] - 46);
      const el = RS.ik2(j, hand, 20 * S, 22 * S, f > 0 ? (wail ? -1 : 1) : (wail ? 1 : -1));
      RS.seg(B, j, el, 2.8, 2.3, PALE, lit); RS.seg(B, el, hand, 2.3, 1.6, PALE, lit);
      for (let k = 0; k < 4; k++) { const a = Math.atan2(hand[1] - el[1], hand[0] - el[0]) + (k - 1.5) * 0.25, L2 = (8 + (k === 1 || k === 2 ? 3 : 0)) * S; RS.seg(B, hand, [hand[0] + Math.cos(a) * L2, hand[1] + Math.sin(a) * L2], 0.8, 0.4, PALE, lit + 0.1, { rim: false }); }
    };
    arm(false);
    // ---- the body: gaunt, the ribs under green skin, mostly hidden under moss and limu hanging to the ground
    RS.poly(B, [P(sh[0] - 7, sh[1]), P(sh[0] + 7, sh[1] + 1), P(hip[0] + 6, hip[1]), P(hip[0] - 6, hip[1])], (X, Y2) => { const v = Y2 % 3 === 0 ? -0.15 : 0; return RS.shade(PALE, 0.45 + v - (X - C) * f * 0.02, X, Y2); });
    // the moss robe: strands hung from the shoulders and hips, simulated in the world (they stream as she lurches)
    const roots = []; for (let k = 0; k < 11; k++) { const q = k / 10, p = P(lerp(sh[0] - 8, sh[0] + 8, q) + (crawl ? -q * 18 : 0), lerp(sh[1], sh[1] - 4, q) - (crawl ? 2 : 0)); roots.push(W(p)); }
    for (let k = 0; k < 7; k++) { const q = k / 6, p = P(lerp(hip[0] - 8, hip[0] + 8, q), hip[1] + 2); roots.push(W(p)); }
    e._moss = RS.strands(e._moss || [], roots, crawl > 0.5 ? 7 : 11, (crawl > 0.5 ? 3.2 : 4.4) * S, dt || 1 / 60, { g: 220, drag: 2.5, wind: Math.sin(t * 0.9) * 30 });
    const toB = (q) => [q.x - e.x + C, q.y - e.y + base];
    e._moss.forEach((S2, k) => { for (let i = 0; i + 1 < S2.length; i++) { const a = toB(S2[i]), b = toB(S2[i + 1]); if (b[1] > base + 2 + drop) continue; RS.seg(B, [a[0], a[1] + drop], [b[0], b[1] + drop], 2.4 - i * 0.12, 2.2 - i * 0.12, k % 3 ? MOSS : WEED, 0.1 - i * 0.03 + (k % 2) * 0.1, { rim: false }); } });
    arm(true);
    // ---- the head: a pale face with black hollows for eyes and a mouth that opens too far; the hair: wet strands
    // from the crown, simulated, hanging down over the face (parting when she wails or lunges)
    const hp = P(hd[0], hd[1]); RS.disc(B, hp, 5 * S, 6 * S, PALE, 0.1, true);
    const open = wail || e.state === "crawlW" || e.state === "crawl";
    if (open) { for (const s2 of [-1.6, 1.6]) { B.put(hp[0] + s2 + f, hp[1] - 1, [0, 0, 0]); B.put(hp[0] + s2 + f, hp[1], [0, 0, 0]); } for (let k = 0; k < 6; k++) B.put(hp[0] + f, hp[1] + 2 + k * 0.8, [4, 0, 2]); B.put(hp[0], hp[1] + 3, [4, 0, 2]); B.put(hp[0] + 2 * f, hp[1] + 3, [4, 0, 2]); }
    // the hair: wet strands hanging straight from the crown, heavy, swaying a little, trailing behind when she moves
    // (it lags her by her speed), parting off the face when she wails or lunges
    const vx = e._px === undefined ? 0 : (e.x - e._px) / Math.max(dt, 0.001); e._px = e.x; e._lag = (e._lag || 0) + ((Math.max(-1, Math.min(1, -vx / 200))) - (e._lag || 0)) * 0.15;
    for (let k = 0; k < 15; k++) {
      const q0 = k / 14 - 0.5, rx = hp[0] + q0 * 13, ry = hp[1] - 5 * S + Math.abs(q0) * 6, L2 = (crawl > 0.5 ? 26 : 44 + Math.sin(k * 2.3) * 8) * S * 0.75, side = q0 < 0 ? -1 : 1, part = open ? (Math.abs(q0) > 0.15 ? 1 : 0) : 0;
      let px = rx, py = ry;
      for (let i = 1; i <= 12; i++) { const q = i / 12, nx = rx + Math.sin(t * 1.2 + k * 0.7 + q * 2) * 1.3 * q + e._lag * 22 * q * q * f * -1 * -1 + part * side * Math.min(1, q * 3) * 7 + (crawl > 0.5 ? -f * q * 10 : 0), ny = ry + L2 * q; const c = i === 1 ? HAIRW[3] : (k + i) % 5 === 0 ? HAIRW[4] : HAIRW[(k % 3) + 0]; RS.line(B, [px, py], [nx, ny], c); if (k % 2 === 0) RS.line(B, [px + 1, py], [nx + 1, ny], HAIRW[1]); px = nx; py = ny; }
      if (k % 3 === 0) B.put(px, py + 1, HAIRW[3]);
    }
    if (open && g) L0.glow(g, Math.round(e.x - ox) + (hp[0] - C), Math.round(e.y - oy) - (base - hp[1]), 14, "200,255,220", 0.25);
    // where she stands the ground is wet; she sinks into it
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY);
    ctx.fillStyle = "rgba(10,30,20,0.4)"; ctx.beginPath(); ctx.ellipse(x, y, 20, 6, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.rect(x - 100, y - 240, 200, 240 + 4); ctx.clip(); B.draw(ctx, x, y - B.H / 2 + 18); ctx.restore();
    if (Math.random() < 0.3) Combat.addPart({ x: e.x + rnd(-10, 10), y: e.y - rnd(10, 60), vx: 0, vy: 20, g: 300, life: 0.4, col: "#6a9a80", size: 1, kind: "spark" });
    if (e.state === "reachW" || e.state === "wailW" || e.state === "lashW" || e.state === "crawlW") telegraph(ctx, x, y - 140, t);
  };
  E.NET.greenlady = { ser: (q, o) => { o.cr = r2(q.crawl); o.tw = r2(q.twA); o.sk = r2(q.sink); o.ls = r2(q.lash); o.gp = r2(q.gp); }, app: (e, o) => { e.crawl = o.cr; e.twA = o.tw; e.sink = o.sk; e.lash = o.ls; e.gp = o.gp; } };

  // ================================================================== THE MIRROR
  const GL = [[4, 3, 10], [10, 8, 20], [18, 15, 32], [30, 25, 50], [48, 40, 76], [80, 70, 118], [150, 140, 200], [236, 232, 255]];
  const mg0 = AI.mirrorgolem;
  AI.mirrorgolem = function (e, dt, t, P, L, api, d) {
    const x0 = e.x, y0 = e.y;
    // ECHOES (new): it splits off two reflections of itself that dash across you from either side
    if (e.state === "echoW") { e.shrug = sm(e.st / 0.6); if (e.st > 0.7) { e.state = e.broken ? "hunt" : "idle"; e.st = 0; sfx(api, "glassBreak"); for (const s of [-1, 1]) { const a = Math.atan2(P.y - e.y, P.x - e.x) + s * 1.2, sx = P.x - Math.cos(a) * 130, sy = P.y - Math.sin(a) * 90; L.fx.push({ kind: "mecho", x: sx, y: sy, x2: P.x + Math.cos(a) * 130, y2: P.y + Math.sin(a) * 90, t: -0.55, dur: 0.4, f: Math.cos(a) >= 0 ? 1 : -1, src: e }); } } return; }
    e.echoCd = (e.echoCd ?? 4) - dt;
    if ((e.state === "idle" || e.state === "hunt") && e.echoCd <= 0 && d < 220) { e.echoCd = e.broken ? rnd(3, 4.5) : rnd(5, 7); e.state = "echoW"; e.st = 0; return; }
    mg0.call(this, e, dt, t, P, L, api, d);
    // its afterimages when it moves fast
    const sp = Math.hypot(e.x - x0, e.y - y0) / Math.max(dt, 0.001); e._h = e._h || []; e._hT = (e._hT || 0) - dt;
    if (sp > 90 && e._hT <= 0) { e._hT = 0.07; e._h.push({ x: e.x, y: e.y, t: t, f: e.face }); if (e._h.length > 4) e._h.shift(); }
    e._h = e._h.filter((h) => t - h.t < 0.35);
  };
  // a reflection dashing across: its line shows first, then it comes
  E.FX.mecho = {
    hit(r, q, t, key) { r.hits = r.hits || {}; if (r.hits[key] || r.t < 0 || r.t > r.dur) return; const k = r.t / r.dur, x = r.x + (r.x2 - r.x) * k, y = r.y + (r.y2 - r.y) * k; if (Math.hypot(q.x - x, q.y - y) < 20 && q._api.hurt(2, x, y, "glass")) r.hits[key] = 1; },
    draw(ctx, r, ox, oy, t) {
      if (r.t < 0) { const u = 1 + r.t / 0.55; ctx.globalAlpha = 0.2 + u * 0.5; for (let s = 0; s <= 1; s += 0.02) { ctx.fillStyle = (s * 50 | 0) % 2 ? "#b8a8ff" : "#5a4a9a"; ctx.fillRect(Math.round(r.x + (r.x2 - r.x) * s - ox), Math.round(r.y + (r.y2 - r.y) * s - oy), 2, 1); } ctx.globalAlpha = 1; return; }
      const k = Math.min(1, r.t / r.dur), e = r.src; if (!e || !e._mgB) return;
      for (let j = 0; j < 4; j++) { const kk = Math.max(0, k - j * 0.08), x = r.x + (r.x2 - r.x) * kk - ox, y = r.y + (r.y2 - r.y) * kk - oy; ctx.globalAlpha = (j ? 0.2 : 0.65) * (1 - k * 0.4); ctx.save(); ctx.translate(Math.round(x), 0); if (r.f !== (e.face || 1)) ctx.scale(-1, 1); ctx.drawImage(e._mgB.cv, -Math.round(e._mgB.S / 2), Math.round(y - e._mgB.H + 24)); ctx.restore(); }
      ctx.globalAlpha = 1;
    },
  };
  E.DRAW.mirrorgolem = (e, ctx, ox, oy, t, g, introY, fl) => {
    const B = RS.buf(e, "_mgB", 210, 220); B.clear(); B.fl = fl;
    const f = e.face || 1, C = B.C, base = B.H - 24, broken = e.broken, bob = e.bob || [0, 0, 0, 0, 0, 0], ph = (e.gait || 0) / TAU, mv = e.moving ? 1 : 0, shrug = e.shrug || 0;
    const P = (lx, ly) => [C + lx * f, base - ly];
    const LIT = broken ? [255, 70, 110] : [150, 120, 255];
    // a slab of glass: a polygon in broken facets (each its own plane, lit by its own angle), razor-white edges where
    // the light catches, violet light glowing in the gap round it
    const slab = (pts, seed, lit) => {
      const S2 = pts.map((p) => P(p[0], p[1]));
      for (let i = 0; i < S2.length; i++) { const a = S2[i], b = S2[(i + 1) % S2.length]; if (Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) && (a[1] + b[1]) / 2 > (S2.reduce((m, q) => m + q[1], 0) / S2.length)) { RS.line(B, [a[0], a[1] + 1], [b[0], b[1] + 1], LIT, 0.55); RS.line(B, [a[0], a[1] + 2], [b[0], b[1] + 2], LIT, 0.25); } }   // light in the gap under each slab
      RS.poly(B, S2, (X, Y2) => { const fx = Math.floor((X * 0.8 + Y2 * 0.5) / 6), fy = Math.floor((Y2 - X * 0.35) / 7), k = H2(fx + seed, fy, 9), l = 0.3 + lit + (k - 0.5) * 0.5 + ((X + Y2) % 9 === 0 ? 0.08 : 0); return GL[Math.max(0, Math.min(6, Math.round(l * 6)))]; });
      const cy0 = S2.reduce((m, q) => m + q[1], 0) / S2.length;
      for (let i = 0; i < S2.length; i++) { const a = S2[i], b = S2[(i + 1) % S2.length]; if ((a[1] + b[1]) / 2 > cy0 - 2) continue; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let k = 0; k <= n; k++) { const X = a[0] + (b[0] - a[0]) * k / n, Y2 = a[1] + (b[1] - a[1]) * k / n; if (H2(Math.round(X / 3), Math.round(Y2 / 3), seed) > 0.45) B.put(X, Y2 + 1, H2(Math.round(X), Math.round(Y2), 5) > 0.7 ? GL[7] : GL[6]); } }   // glints along its top edges
    };
    const leg = (near, phase) => { const s2 = RS.stepFoot(ph + phase, mv * 6, mv * 4), x = (near ? 5 : -7) + s2[0], b = bob[near ? 0 : 1], l = near ? 0.06 : -0.2;
      slab([[x - 5, s2[1] + 1], [x + 9, s2[1] + 1], [x + 4, s2[1] + 5], [x + 4, 26 + b], [x - 2, 30 + b], [x - 5, 24 + b]], near ? 3 : 7, l);           // the shin, a pointed foot
      slab([[x - 4, 30 + b], [x + 1, 35 + b], [x - 2, 40 + b], [x - 7, 35 + b]], near ? 5 : 9, l + 0.2);                                        // the knee shard
      slab([[x - 9, 38 + b], [x + 8, 40 + b], [x + 12, 58 + b], [x - 11, 60 + b]], near ? 11 : 13, l); };
    leg(false, 0.5);
    // the far arm and its fist
    const armPose = (near) => { const sw = e.state === "mirror" ? Math.min(1, e.st / 0.18) : 0, a = (e.aim ?? 0); const up = shrug * 10; return near ? (e.state === "mirror" ? [26 * Math.cos(lerp(-1.2, 1.1, sw)), 70 + 26 * Math.sin(lerp(1.2, -0.9, sw))] : [16 + Math.sin(t * 1.2) * 2, 44 + up + bob[4]]) : [-14, 46 + up + bob[5]]; void a; };
    { const h = armPose(false); slab([[-18, 84 + bob[3]], [-10, 86 + bob[3]], [h[0] + 3, h[1] + 8], [h[0] - 4, h[1] + 6]], 21, -0.25); slab([[h[0] - 5, h[1] + 4], [h[0] + 5, h[1] + 4], [h[0] + 4, h[1] - 6], [h[0] - 5, h[1] - 5]], 23, -0.2); }
    leg(true, 0);
    // the torso: a great wedge, wide at the shoulders; the pelvis below, floating
    slab([[-12, 62 + bob[2]], [12, 62 + bob[2]], [5, 66 + bob[2]], [0, 56 + bob[2]], [-5, 66 + bob[2]]], 31, -0.05);                          // the pelvis, a downward point
    slab([[-13, 66 + bob[2]], [13, 66 + bob[2]], [22, 80 + bob[3]], [30, 96 + bob[3]], [14, 102 + bob[3]], [0, 99 + bob[3]], [-14, 102 + bob[3]], [-31, 95 + bob[3]], [-22, 80 + bob[3]]], 37, 0.05);   // the torso, a great V
    slab([[-6, 70 + bob[2]], [6, 70 + bob[2]], [2, 64 + bob[2]], [-2, 64 + bob[2]]], 33, 0.15);
    // the pane in its chest, polished to a mirror: you in it (your own frame, turned as you turn), the specular
    // streak across the glass; broken, a star of cracks across it
    const pc = P(0, 80 + bob[2]), pw = 11, phh = 11;
    for (let yy = -phh; yy <= phh; yy++) for (let xx = -pw; xx <= pw; xx++) if (Math.abs(xx) + Math.abs(yy) * 0.6 < pw + 1) B.put(pc[0] + xx, pc[1] + yy, broken ? [30, 6, 20] : [14, 12, 34]);
    if (window.__G && __G.heroFrame) { const hf = __G.heroFrame("front", 0); if (hf) { const c2 = hf.getContext ? hf.getContext("2d") : null; if (c2) { const id = c2.getImageData(0, 0, hf.width, hf.height).data; for (let yy = 0; yy < hf.height; yy += 1) for (let xx = 0; xx < hf.width; xx += 1) { const i = (yy * hf.width + xx) * 4; if (id[i + 3] < 128) continue; const X = pc[0] - Math.round(hf.width / 2 * 0.7) + Math.round(xx * 0.7), Y2 = pc[1] - Math.round(hf.height * 0.7 / 2) + Math.round(yy * 0.7); if (Math.abs(X - pc[0]) + Math.abs(Y2 - pc[1]) * 0.6 > pw) continue; B.put(X, Y2, [id[i] * 0.55 + 60, id[i + 1] * 0.5 + 40, id[i + 2] * 0.6 + 90]); } } } }
    for (let k = -8; k <= 8; k++) B.put(pc[0] + k, pc[1] - k * 0.8 - 3, [230, 226, 255]);
    if (broken) for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3; for (let s = 0; s < 10; s += 0.7) B.put(pc[0] + Math.cos(a) * s + Math.sin(s * 2 + k) * 0.8, pc[1] + Math.sin(a) * s * 0.8, [255, 120, 150]); }
    // the shoulders: jagged shards floating over the torso
    for (const sd of [-1, 1]) { const sx = sd * 24, b = bob[3] + shrug * 4; slab([[sx - sd * 10, 94 + b], [sx + sd * 10, 90 + b], [sx + sd * 16, 98 + b], [sx + sd * 9, 116 + b], [sx + sd * 3, 104 + b], [sx - sd * 2, 112 + b], [sx - sd * 6, 102 + b]], 41 + sd, sd * f > 0 ? 0.12 : -0.12); }   // spiked pauldrons
    // the head: a faceless dome of glass, a slit of light where eyes would be; a crown of shards turning over it
    const hy = 116 + bob[4] + shrug * 2;
    slab([[-7, hy - 2], [7, hy - 2], [12, hy + 6], [9, hy + 12], [4, hy + 22], [0, hy + 14], [-4, hy + 20], [-9, hy + 11], [-11, hy + 5]], 51, 0.12);   // the helm, a crest of shards
    for (let k = -6; k <= 7; k++) B.put(...P(k, hy + 6 - Math.abs(k) * 0.15), broken ? [255, 80, 110] : [200, 184, 255]);
    for (let k = 0; k < 6; k++) { const a = t * 1.4 + k / 6 * TAU, cx = Math.cos(a) * 15, cy = hy + 22 + Math.sin(a) * 4, front = Math.sin(a) > 0; if (!front) slab([[cx - 1.5, cy], [cx + 1.5, cy], [cx, cy + 6]], 60 + k, 0.2); }
    // the near arm and in its hand your weapon, cut huge from glass, swung in the arc of your own swing
    const h = armPose(true);
    const elb = [lerp(22, h[0], 0.5) + 4, lerp(86, h[1], 0.5) + 2];
    slab([[16, 88 + bob[3]], [26, 86 + bob[3]], [elb[0] + 4, elb[1]], [elb[0] - 3, elb[1] - 2]], 71, 0.15);
    slab([[elb[0] - 4, elb[1] + 1], [elb[0] + 5, elb[1] + 2], [h[0] + 4, h[1] + 3], [h[0] - 4, h[1] + 2]], 72, 0.12);
    slab([[h[0] - 5, h[1] + 4], [h[0] + 5, h[1] + 4], [h[0] + 7, h[1] - 2], [h[0] + 2, h[1] - 7], [h[0] - 5, h[1] - 4]], 73, 0.2);
    const wa = e.state === "mirror" ? lerp(1.9, -0.9, Math.min(1, e.st / 0.2)) : 1.45 + Math.sin(t * 1.2) * 0.05, wl = 62, wc = e.wcol || "#c8c0b0", wr = [parseInt(wc.slice(1, 3), 16), parseInt(wc.slice(3, 5), 16), parseInt(wc.slice(5, 7), 16)];
    { const hx = h[0], hy2 = h[1], tx = hx + Math.cos(wa) * wl, ty = hy2 + Math.sin(wa) * wl; RS.seg(B, P(hx - Math.cos(wa) * 8, hy2 - Math.sin(wa) * 8), P(hx, hy2), 1.6, 1.6, GL, 0.1); const nrm = [-Math.sin(wa), Math.cos(wa)]; RS.poly(B, [P(hx + nrm[0] * 3, hy2 + nrm[1] * 3), P(tx, ty), P(hx - nrm[0] * 3, hy2 - nrm[1] * 3)].concat([P(hx + Math.cos(wa) * wl * 0.6 - nrm[0] * 5, hy2 + Math.sin(wa) * wl * 0.6 - nrm[1] * 5)]).slice(0, 3), (X, Y2) => { const k = H2(Math.floor(X / 4), Math.floor(Y2 / 5), 3); return [GL[2][0] * 0.4 + wr[0] * (0.35 + k * 0.4), GL[2][1] * 0.4 + wr[1] * (0.35 + k * 0.4), GL[3][2] * 0.4 + wr[2] * (0.35 + k * 0.4)]; }); RS.line(B, P(hx + nrm[0] * 3, hy2 + nrm[1] * 3), P(tx, ty), [255, 255, 255]); }
    for (let k = 0; k < 6; k++) { const a = t * 1.4 + k / 6 * TAU, cx = Math.cos(a) * 15, cy = hy + 22 + Math.sin(a) * 4; if (Math.sin(a) > 0) slab([[cx - 1.5, cy], [cx + 1.5, cy], [cx, cy + 6]], 60 + k, 0.3); }
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY);
    // its afterimages
    for (const hh of e._h || []) { const age = (t - hh.t) / 0.35; ctx.globalAlpha = 0.25 * (1 - age); ctx.save(); ctx.translate(Math.round(hh.x - ox), 0); if (hh.f !== f) ctx.scale(-1, 1); ctx.drawImage(B.cv, -B.S / 2, Math.round(hh.y - oy - B.H + 24)); ctx.restore(); }
    ctx.globalAlpha = 1;
    shadow(ctx, x, y, 26, 7, 0.45);
    B.draw(ctx, x, y - B.H / 2 + 24);
    if (g) { L0.glow(g, x, y - 80, 60, broken ? "255,70,110" : "150,120,255", 0.3); L0.glow(g, x, y - 140, 26, broken ? "255,90,120" : "200,190,255", 0.35); }
    if (e.state === "shardW" || e.state === "echoW") telegraph(ctx, x, y - 158, t);
  };

  // ================================================================== THE ABOMINATION
  const WOOD = [[24, 12, 8], [46, 26, 14], [76, 46, 26], [110, 72, 42], [148, 104, 62], [184, 140, 90]];
  const TAR = [[4, 2, 8], [12, 6, 18], [24, 12, 34], [44, 24, 60], [86, 56, 124], [170, 140, 232]];
  const THROAT = [[20, 2, 8], [90, 10, 30], [190, 30, 70], [255, 110, 150]];
  const ab0 = AI.abomination;
  AI.abomination = function (e, dt, t, P, L, api, d) {
    ab0.call(this, e, dt, t, P, L, api, d);
    // the heads strike: one of them lunges at you when you come close (each on its own clock)
    e.strikeT = (e.strikeT ?? 2) - dt;
    if (e.strikeT <= 0 && d < 150 && e.state === "lurch") { e.strikeT = e.phase >= 2 ? rnd(0.8, 1.4) : rnd(1.4, 2.2); const k = 1 + ((Math.random() * 4) | 0); e.bite = { k, t: 0, a: Math.atan2(P.y - e.y, P.x - e.x), hit: 0 }; sfx(api, "growl"); }
    if (e.bite) {
      const b = e.bite; b.t += dt; const out = b.t < 0.45 ? 0 : b.t < 0.62 ? sm((b.t - 0.45) / 0.17) : Math.max(0, 1 - (b.t - 0.75) / 0.3); b.out = out;
      if (out > 0.8 && !b.hit) { const hx = e.x + Math.cos(b.a) * 80, hy = e.y + Math.sin(b.a) * 56; for (const q of E.alive || []) if (Math.hypot(q.x - hx, q.y - hy) < 26 && q._api.hurt(2, hx, hy, "bite")) { b.hit = 1; sfx(api, "bite"); } }
      if (b.t > 1.1) e.bite = null;
    }
  };
  E.DRAW.abomination = (e, ctx, ox, oy, t, g, introY, fl) => {
    const B = RS.buf(e, "_abo3", 300, 280); B.clear(); B.fl = fl;
    const f = e.face || 1, C = B.C, base = B.H - 30, sk = e.sink || 0, drop = Math.round(sk * 160), sway = Math.sin(t * 0.9) * 3;
    const P = (lx, ly) => [C + lx * f, base - ly + drop];
    const dt = Math.min(0.05, Math.max(0, t - (e._tt || t))); e._tt = t;
    const put = (X, Y2, c) => { if (Y2 > base) return; B.put(X, Y2, c); };
    // the pool of black it rises from
    for (let yy = -12; yy <= 12; yy += 0.5) for (let xx = -56; xx <= 56; xx += 0.5) { const a = Math.atan2(yy / 0.3, xx), rad = 50 + Math.sin(a * 5 + t * 2) * 3 + Math.sin(a * 3 - t * 1.3) * 3, q = Math.hypot(xx, yy / 0.3) / rad; if (q > 1) continue; const ring = Math.abs(((q * 4 - t * 0.7) % 1 + 1) % 1 - 0.5) < 0.05; B.put(C + xx, base + yy, ring ? TAR[4] : RS.shade(TAR, 0.35 - q * 0.3, C + xx, base + yy)); }
    // the totem: carved kiʻi fused one on another, tar running down it, violet light in its cracks
    const tw = (h) => 16 - h * 0.04 + Math.sin(h * 0.15) * 2;
    for (let h = 0; h < 110; h += 0.5) { const w = tw(h), cx = C + Math.sin(h * 0.03 + t * 0.6) * 2 * (h / 110) + sway * (h / 110), Y2 = base - h + drop; for (let xx = -w; xx <= w; xx += 0.5) { const q = xx / w, band = Math.floor(h / 22), carve = Math.abs(((h % 22) - 11)) < 1 || (Math.abs(q) > 0.55 && (h % 22) < 4); let c = RS.shade(WOOD, 0.5 - q * f * 0.3 - (carve ? 0.3 : 0), cx + xx, Y2); const tar = K.noise((cx + xx) / 7, h / 18 - t * 0.15) > 0.55 + band * 0.02; if (tar) c = RS.shade(TAR, 0.3 - q * f * 0.25 + (Math.abs(((cx + xx) * 0.7 + h * 0.2 - t) % 7) < 0.5 ? 0.4 : 0), cx + xx, Y2); if (Math.abs(K.noise((cx + xx) * 0.2, h * 0.14) - 0.5) < 0.02) c = [200, 150, 255]; put(cx + xx, Y2, c); } }
    // the carved faces down the totem: eyes of shell, mouths (the trunk's mouths, opening on their own)
    for (let k = 0; k < 4; k++) { const h = 14 + k * 24, cx = C + sway * (h / 110), Y2 = base - h + drop, o = Math.min(1, (e.open && e.open[5 + k]) || 0); for (const s2 of [-1, 1]) { RS.disc(B, [cx + s2 * 6, Y2 - 6], 2.6, 2, [[200, 190, 170], [240, 234, 220], [255, 255, 255]], 0.2, false); B.put(cx + s2 * 6, Y2 - 6, o > 0.5 ? [255, 60, 90] : [10, 4, 8]); } for (let yy = 0; yy <= 2 + o * 5; yy++) for (let xx = -6; xx <= 6; xx++) put(cx + xx, Y2 + 2 + yy, yy === 0 || yy >= 1 + o * 5 ? WOOD[0] : RS.shade(THROAT, 0.3 + o * 0.6 - Math.abs(xx) * 0.06, cx + xx, Y2 + yy)); for (let xx = -5; xx <= 5; xx += 2) put(cx + xx, Y2 + 3, [236, 228, 210]); }
    // the necks: five chains of root and tar from the totem's crown, simulated in the world (each sways on its own,
    // coils, and the striking one lunges out), each carrying a carved head
    const crown = P(0, 108), ox2 = e.x - C, oy2 = e.y - base;
    e._necks = e._necks || []; const NN = 5, SEG = 8, SL = 7;
    for (let k = 0; k < NN; k++) {
      if (!e._necks[k]) e._necks[k] = Array.from({ length: SEG }, (_, i) => ({ x: crown[0] + ox2, y: crown[1] + oy2 - i * SL, px: crown[0] + ox2, py: crown[1] + oy2 - i * SL }));
      const N2 = e._necks[k], spread = (k - (NN - 1) / 2) * 0.42, bite = e.bite && e.bite.k === k ? e.bite : null, rx = crown[0] + ox2 + Math.cos(-Math.PI / 2 + spread) * 6, ry = crown[1] + oy2;
      N2[0].x = rx; N2[0].y = ry; N2[0].px = rx; N2[0].py = ry;
      for (let i = 1; i < SEG; i++) {
        const p = N2[i], q = N2[i - 1], wav = Math.sin(t * (1.3 + k * 0.21) - i * 0.6 + k * 1.7) * 0.35;
        let a = -Math.PI / 2 + spread * (1 + i * 0.18) + wav * (i / SEG) + (k === 0 ? 0 : 0);
        if (bite) { const reach = bite.out || 0, pull = bite.t < 0.45 ? sm(bite.t / 0.45) : 0; a = lerp(a, bite.a + (pull ? Math.PI * 0.25 * pull * (bite.a > -Math.PI / 2 ? -1 : 1) : 0), Math.min(1, reach + pull * 0.4)); }
        const len = SL * (bite ? 1 + (bite.out || 0) * 1.4 : 1), tx = q.x + Math.cos(a) * len, ty = q.y + Math.sin(a) * len * (bite && bite.out > 0 ? 0.75 : 1);
        const vx = (p.x - p.px) * 0.8, vy = (p.y - p.py) * 0.8; p.px = p.x; p.py = p.y; p.x += vx + (tx - p.x) * 0.3; p.y += vy + (ty - p.y) * 0.3;
        const dx = p.x - q.x, dy = p.y - q.y, l = Math.hypot(dx, dy) || 1; p.x = q.x + dx / l * len; p.y = q.y + dy / l * len;
      }
      void dt;
    }
    const toB = (p) => [p.x - ox2, p.y - oy2 + drop];
    // draw the necks back to front (by depth: the outer ones behind), then the heads
    const order = [0, 4, 1, 3, 2];
    for (const k of order) {
      const N2 = e._necks[k];
      for (let i = 0; i + 1 < SEG; i++) { const a = toB(N2[i]), b = toB(N2[i + 1]); RS.seg(B, a, b, 6.5 - i * 0.3, 6.2 - (i + 1) * 0.3, TAR, 0.15, {}); for (let q = 0.2; q < 1; q += 0.4) { const fx = a[0] + (b[0] - a[0]) * q, fy = a[1] + (b[1] - a[1]) * q; put(fx + Math.sin(i + k + q * 6) * 2, fy, WOOD[2 + ((i + k) % 2)]); } if ((i + k) % 3 === 0) put(a[0] - 1, a[1] - 1, TAR[5]); }   // tar, glossy, bound with root-fibre
      // the head: a carved kiʻi, wide brow, eyes of shell, the great figure-eight mouth open on a red throat, teeth
      const hpos = toB(N2[SEG - 1]), prev = toB(N2[SEG - 2]), ha = Math.atan2(hpos[1] - prev[1], hpos[0] - prev[0]), o = Math.min(1, Math.max((e.open && e.open[k]) || 0, e.bite && e.bite.k === k ? (e.bite.out || 0) + (e.bite.t < 0.45 ? 0.5 : 0) : 0)), sc2 = k === 2 ? 1.25 : 1;
      // the head: a carved kiʻi, squared and heavy: a crest of three carved points, a deep brow, great eyes of shell
      // with burning pupils, a broad nose, and the figure-eight mouth across the whole face, teeth top and bottom,
      // the red throat behind
      const W2 = 10 * sc2, Hh = 12 * sc2, mo = (2 + o * 8) * sc2;
      for (let c3 = -1; c3 <= 1; c3++) RS.poly(B, [[hpos[0] + c3 * 6 * sc2 - 3 * sc2, hpos[1] - Hh + 2], [hpos[0] + c3 * 6 * sc2 + 3 * sc2, hpos[1] - Hh + 2], [hpos[0] + c3 * 7 * sc2, hpos[1] - Hh - (c3 ? 6 : 9) * sc2]], (X, Y2) => RS.shade(WOOD, 0.5 - c3 * f * 0.1, X, Y2));
      for (let yy = -Hh; yy <= Hh; yy += 0.5) for (let xx = -W2; xx <= W2; xx += 0.5) {
        const q = Math.abs(xx / W2) ** 3 + Math.abs(yy / Hh) ** 3; if (q > 1) continue; const X = hpos[0] + xx, Y2 = hpos[1] + yy;
        let c = RS.shade(WOOD, 0.58 - xx * f / W2 * 0.3 - yy / Hh * 0.12, X, Y2);
        if (Math.abs(yy + 7 * sc2) < 1.1) c = WOOD[0];                                                                          // under the brow
        if (Math.abs(xx) < 2.2 * sc2 && yy > -6 * sc2 && yy < -1 * sc2) c = RS.shade(WOOD, 0.4 - xx * f * 0.08, X, Y2);              // the nose
        const my = yy - 1 * sc2, lobe = Math.min(Math.hypot((xx - 4 * sc2) / (5 * sc2), my / (mo / 2 + 0.5)), Math.hypot((xx + 4 * sc2) / (5 * sc2), my / (mo / 2 + 0.5)));
        if (my > -0.5 && lobe < 1 && my < mo) { const edge = lobe > 0.8; c = edge ? ((Math.round(xx * 2) % 3 === 0) ? [236, 228, 210] : WOOD[0]) : RS.shade(THROAT, 0.25 + o * 0.6 - lobe * 0.3, X, Y2); }
        put(X, Y2, c);
      }
      for (const s2 of [-1, 1]) { const ex = hpos[0] + s2 * 4.5 * sc2, ey = hpos[1] - 4.5 * sc2; for (let yy = -2.2 * sc2; yy <= 2.2 * sc2; yy += 0.5) for (let xx = -3 * sc2; xx <= 3 * sc2; xx += 0.5) { const q = (xx / (3 * sc2)) ** 2 + (yy / (2.2 * sc2)) ** 2; if (q > 1) continue; put(ex + xx, ey + yy, q > 0.55 ? [236, 228, 210] : o > 0.3 || e.phase >= 2 ? [255, 70, 100] : [150, 120, 255]); } put(ex, ey, [255, 255, 255]); }
      void ha;
    }
    // the root-arms (the reach): chains from the totem's shoulders, hanging, one stretching out to seize you
    const roots = [P(-15, 74), P(15, 74)].map((p) => [p[0] + ox2, p[1] + oy2 - drop]);
    e._arms3 = RS.strands(e._arms3 || [], roots, 12, 6.5, dt || 1 / 60, { g: 240, drag: 3, wind: Math.sin(t) * 40 });
    e._arms3.forEach((S2, k) => { const s2 = k ? 1 : -1; if (e.state === "reach" && s2 === f && e.armR > 0) { const hx = Math.cos(e.aim) * e.armR, hy = Math.sin(e.aim) * e.armR * 0.8 + 20; for (let i = 1; i < S2.length; i++) { const fr = i / (S2.length - 1); S2[i].x += (S2[0].x + hx * fr + Math.sin(t * 20 + i) * 2 - S2[i].x) * 0.5; S2[i].y += (S2[0].y + hy * fr - S2[i].y) * 0.5; } } for (let i = 0; i + 1 < S2.length; i++) RS.seg(B, toB(S2[i]), toB(S2[i + 1]), 3 - i * 0.15, 2.8 - i * 0.15, i % 2 ? WOOD : TAR, 0.2, { rim: false }); const tp = toB(S2[S2.length - 1]); for (let c3 = -1; c3 <= 1; c3++) RS.seg(B, tp, [tp[0] + c3 * 4, tp[1] + 6], 1.2, 0.3, WOOD, 0.3, { rim: false }); });
    // the crown of the fallen star's light, turning over it
    for (let k = 0; k < 14; k++) { const a = t * 0.7 + k / 14 * TAU, cx = C + Math.cos(a) * 34, cy = base - 150 + drop + Math.sin(a) * 8, tw2 = Math.sin(t * 6 + k) > 0; put(cx, cy, tw2 ? [255, 240, 255] : [180, 140, 255]); if (tw2) { put(cx + 1, cy, [180, 140, 255]); put(cx - 1, cy, [180, 140, 255]); put(cx, cy + 1, [180, 140, 255]); put(cx, cy - 1, [180, 140, 255]); } }
    const x = Math.round(e.x - ox), y = Math.round(e.y - oy + introY);
    ctx.fillStyle = "rgba(6,2,10,0.5)"; ctx.beginPath(); ctx.ellipse(x, y, 54, 14, 0, 0, TAU); ctx.fill();
    B.draw(ctx, x, y - B.H / 2 + 30);
    if (Math.random() < 0.5) Combat.addPart({ x: e.x + rnd(-20, 20), y: e.y - 30 - Math.random() * 80 + drop, vx: 0, vy: 30, g: 260, life: 0.5, col: "#1a0c28", size: 1, kind: "spark" });
    if (g) { L0.glow(g, x, y - 80 + drop, 90, "150,90,255", 0.3); for (let k = 0; k < 5; k++) { const N2 = e._necks[k]; if (!N2) continue; const h = N2[SEG - 1], o = (e.open && e.open[k]) || 0; if (o > 0.3) L0.glow(g, h.x - ox, h.y - oy, 16, "255,60,110", 0.4 * o); } }
    if (["chorusW", "reachW", "floorW"].includes(e.state) || (e.bite && e.bite.t < 0.45)) telegraph(ctx, x, y - 190, t);
  };
  E.NET.abomination = { ser: (q, o) => { o.op = (q.open || []).map(r2); o.sk = r2(q.sink); o.ar = r2(q.armR); o.am = r2(q.aim); o.ph = q.phase; if (q.bite) o.bt = [q.bite.k, r2(q.bite.t), r2(q.bite.a), r2(q.bite.out)]; else o.bt = null; }, app: (e, o) => { e.open = o.op; e.sink = o.sk; e.armR = o.ar; e.aim = o.am; e.phase = o.ph; e.bite = o.bt ? { k: o.bt[0], t: o.bt[1], a: o.bt[2], out: o.bt[3] } : null; } };
})();
