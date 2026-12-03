// KIʻI HULI, the turning image: the clockwork that sleeps inside the temple's statues.
// Asleep it is one of the stone kiʻi on their plinths, exactly (the same carving, the same moss). Come close
// and it wakes, and the stone was only ever a shell:
//   - it shudders, cracks light up from inside, dust pours off it;
//   - the stone splits down the middle and the halves swing apart on hinges: inside, brass gears turning
//     round a burning core;
//   - four jointed legs unfold from beneath and lift it off its plinth, high, like a spider standing up;
//   - the head rises away from the body on a ratcheting brass neck, its jaw drops open, the eyes catch;
//   - and it scuttles at you in jerks and stops, the head twitching, the jaw chattering.
// Up close it never stops: its two obsidian scythes rake at you in chains of three or four swipes, one
// blade then the other, stepping in with each, finishing with both at once (a scissor cut) before it
// rocks back for a breath. It slams the ground with its forelegs (a ring of breaking stone, then it is
// stuck, its core open). To send its line of stone spikes it scuttles backward away from you first,
// drives its legs in, and lets them go.
// Its stone halves turn blows from the front while it hunts. The sorcerer of the sanctum calls these up.
(function () {
  const E = window.Enemies, F = window.Folk, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2;
  const { rnd, tryMove, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const sm = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  ST.sentinel = { hp: 140, r: 10, mat: "stone", kb: 0, noStun: true, barY: 84, colors: [PAL.css(PAL.R.ruin[4]), PAL.css(PAL.R.brass[4]), PAL.css(PAL.R.sun[5])] };
  const WAKE = 1.7;
  // the statue's carving, as packed colours (the same mapping and moss as the stone kiʻi in the levels)
  let ART = null;
  function art() {
    if (ART) return ART;
    const A = Props.TIKI_ART, S = PAL.R.ruin, O = PAL.R.obsidian, KP = PAL.R.kapa, FE = PAL.R.fern, w = A[0].length, h = A.length - 2;
    const C = { k: S[0], 1: S[1], 2: S[2], 3: S[3], 4: S[4], 5: S[5], r: KP[2], R: KP[1], w: S[6], p: O[0], t: KP[1], m: FE[3] };
    const px = [], eyes = [];
    for (let y = 0; y < h; y++) { px.push([]); for (let x = 0; x < w; x++) { const ch = A[y][x], c = C[ch]; px[y].push(c ? PAL.pk(K.noise(x * 0.4 + 9, y * 0.4) > 0.8 && ch !== "p" ? FE[3] : c) : 0); if (ch === "w" && y >= 14 && y <= 18) eyes.push([x, y]); } }
    // weathered exactly as the statues around it are (Ruins3.weathered), so asleep it is one of them
    if (window.Sculpt) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h + 2; const cx = cv.getContext("2d"), im = cx.createImageData(w, h + 2), dd = new Uint32Array(im.data.buffer); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) dd[y * w + x] = px[y][x]; cx.putImageData(im, 0, 0); Sculpt.realize(cv, { relief: 0.6, lichen: 0.32, pits: 0.04, grime: 0.5, cracks: 1, chips: 0.1, seed: 9, foot: true }); const d2 = new Uint32Array(cx.getImageData(0, 0, w, h + 2).data.buffer); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y][x] = d2[y * w + x]; }
    const plinth = document.createElement("canvas"); plinth.width = w; plinth.height = 6; const pc = plinth.getContext("2d");
    for (let y = 0; y < 6; y++) for (let x = 0; x < w; x++) { const ch = A[h + (y > 2 ? 1 : 0)][x]; const c = ch === "m" ? FE[3] : ch === "g" ? PAL.R.stone[2] : ch === "G" ? PAL.R.stone[1] : null; if (c) { pc.fillStyle = PAL.css(y === 0 ? PAL.R.stone[3] : c); pc.fillRect(x, y, 1, 1); } }
    return (ART = { px, w, h, eyes, plinth });
  }
  // a block of the carving (rows y0..y1, columns x0..x1) put at (X, Y)
  const blit = (B, A, y0, y1, x0, x1, X, Y) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = A.px[y][x]; if (c) F.put(B, X + x - x0, Y + y - y0, c); } };
  // a brass gear: teeth round a rim, a darker inner ring, spokes, a hub
  function gear(B, cx, cy, r, n, ang, BR, base) {
    const R2 = Math.ceil(r) + 2;
    for (let y = -R2; y <= R2; y++) for (let x = -R2; x <= R2; x++) {
      const d = Math.hypot(x + 0.5, y + 0.5), th = Math.atan2(y + 0.5, x + 0.5) - ang, tooth = Math.cos(th * n) > 0.1;
      if (d > r + 1.3 || (d > r - 0.4 && !tooth)) continue;
      let c;
      if (d > r + 0.4) c = F.INK;
      else if (d > r - 0.4) c = BR[base + 1];
      else if (d < 1.3) c = BR[1];
      else if (Math.abs(d - (r - 1.8)) < 0.6) c = BR[base - 1];
      else if (d < r - 2.2 && Math.cos((th) * 4) > 0.82) c = BR[base];
      else if (d < r - 2.2) c = BR[1];
      else c = F.tone(BR, F.lightOf((x + 0.5) / r, (y + 0.5) / r, 0.6), base);
      F.put(B, cx + x, cy + y, c);
    }
  }
  E.SETUP.sentinel = (e) => {
    e.hitSet = {}; e.cd = rnd(0.5, 1); e.side = 1; e.combo = 0; e.comboN = 3; e.z = 0; e.state = "dormant"; e.wake = 0; e.mvT = 0;
    e.blocks = function (ang) { return this.state === "hunt" && this.wake >= 1 && Math.cos(ang - (this.face > 0 ? Math.PI : 0)) > 0.25; };
    e.onBlock = function () { this.blockedN = (this.blockedN || 0) + 1; if (this.blockedN >= 2 && this.state === "hunt") { this.blockedN = 0; this.cd = 0; } };
  };
  AI.sentinel = function (e, dt, t, P, L, api, d) {
    const toP = Math.atan2(P.y - e.y, P.x - e.x);
    e.armor = 1; e.moving = false;
    if (e.enter === "wake" && e.state === "dormant") { e.state = "waking"; e.st = 0; e.enter = null; sfx(api, "stoneWake"); }
    if (e.state === "dormant") { if ((d < 76 && Level.sight(e.x, e.y - 10, P.x, P.y - 8)) || (e.alerted && d < 140)) { e.state = "waking"; e.st = 0; sfx(api, "stoneWake"); } e.alerted = false; return; }
    if (e.state === "waking") {
      e.wake = Math.min(1, e.st / WAKE); e.alerted = true;
      if (Math.random() < (e.wake < 0.4 ? 0.7 : 0.3)) Combat.addPart({ x: e.x + rnd(-9, 9), y: e.y - rnd(6, 40), vx: rnd(-14, 14), vy: rnd(-5, 10), g: 220, life: 0.6, col: PAL.css(PAL.R.ruin[Math.random() > 0.5 ? 4 : 2]), size: 1, kind: "debris" });
      if (e.wake > 0.25 && !e.splitSfx) { e.splitSfx = 1; sfx(api, "stoneGrind"); Combat.shake = Math.min(1, Combat.shake + 0.15); }
      if (e.wake > 0.72 && !e.shriek) { e.shriek = 1; sfx(api, "chitter"); }
      if (e.st > WAKE) { e.state = "hunt"; e.st = 0; e.cd = 0.5; e.wake = 1; e.leftPlinth = { x: e.x, y: e.y }; }
      return;
    }
    e.wake = 1;
    if (e.state === "hunt") {
      e.face = Math.cos(toP) >= 0 ? 1 : -1;
      // it scuttles in bursts and freezes, twitching
      e.mvT += dt;
      // in bursts and freezes, twitching; but once it means to strike it closes in without stopping
      const burst = e.mvT % 0.62 < 0.4 || (e.cd < 0.5 && d < 110);
      if (burst && d > 30) { const a = toP + Math.sin(t * 2 + e.seed) * (d < 90 ? 0.1 : 0.35); e.moving = tryMove(e, Math.cos(a) * (d < 90 ? 104 : 84) * dt, Math.sin(a) * (d < 90 ? 104 : 84) * dt); }
      e.cd -= dt;
      if (e.cd <= 0 && d < 200) {
        const r = Math.random();
        if (d < 56) { if (r < 0.78) startCombo(e, toP, api); else { e.state = "windSlam"; e.st = 0; sfx(api, "inhale"); } }
        else if (d < 96) { if (r < 0.4) { e.cd = 0.25; } else if (r < 0.72) { e.state = "windSlam"; e.st = 0; sfx(api, "inhale"); } else spikes(e, toP, api); }
        else spikes(e, toP, api);
      }
    } else if (e.state === "windSlash") {
      // the blade cocks back (the first of a chain is slower to read; the rest come quick)
      e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 7); e.face = Math.cos(e.aim) >= 0 ? 1 : -1;
      if (e.st > (e.combo === 0 ? 0.32 : 0.13)) {
        e.state = "slash"; e.st = 0; e.hitSet = {}; e.combo++;
        if (d > 20) tryMove(e, Math.cos(e.aim) * 9, Math.sin(e.aim) * 9);
        sfx(api, "whoosh");
      }
    } else if (e.state === "slash") {
      const both = e.side === 0, reach = both ? 52 : 44;
      if (e.st < 0.1) for (const q of E.alive || []) { const k = q.isRemote ? "r" + q.slot : "l"; if (e.hitSet[k]) continue; const dq = Math.hypot(q.x - e.x, q.y - e.y); if (dq < reach && Math.cos(Math.atan2(q.y - e.y, q.x - e.x) - e.aim) > (both ? -0.1 : 0.1) && q._api.hurt(both ? 3 : 2, e.x, e.y, "blades")) e.hitSet[k] = 1; }
      if (e.st > (both ? 0.3 : 0.2)) {
        // the chain goes on while you are in reach: one blade, the other, ... and both to finish
        if (!both && e.combo < e.comboN && d < 70) { e.state = "windSlash"; e.st = 0; e.side = e.combo === e.comboN - 1 ? 0 : -e.side; }
        else if (both) { e.state = "recoil"; e.st = 0; }
        else { e.state = "hunt"; e.st = 0; e.cd = rnd(0.35, 0.7); }
      }
    } else if (e.state === "recoil") { e.armor = 1.3; if (e.st > 0.55) { e.state = "hunt"; e.st = 0; e.cd = rnd(0.3, 0.6); } } else if (e.state === "windSlam") {
      e.z = sm(e.st / 0.6) * 14;
      if (e.st > 0.7) { e.state = "slam"; e.st = 0; e.z = 0; L.fx.push({ kind: "quake", x: e.x + e.face * 10, y: e.y + 2, t: 0, dur: 0.5, R: 60, dmg: 2 }); e.hitSet = {}; Combat.shake = Math.min(1, Combat.shake + 0.45); sfx(api, "stone"); }
    } else if (e.state === "slam") { if (e.st > 0.12) { e.state = "stuck"; e.st = 0; } }
    else if (e.state === "stuck") { e.armor = 1.6; if (e.st > 1.1) { e.state = "hunt"; e.st = 0; e.cd = rnd(0.5, 0.9); } }
    else if (e.state === "windSpikes") {
      // it scuttles backward, away from you, facing you, then plants its legs
      e.face = Math.cos(toP) >= 0 ? 1 : -1;
      if (e.st < e.backT) { const a = toP + Math.PI + Math.sin(t * 3 + e.seed) * 0.3; e.moving = tryMove(e, Math.cos(a) * 92 * dt, Math.sin(a) * 92 * dt); e.aim = toP; }
      else e.aim += angDiff(toP, e.aim) * Math.min(1, dt * 4);
      if (e.st > e.backT + 0.45) {
        const len = 160, x2 = e.x + Math.cos(e.aim) * len, y2 = e.y + Math.sin(e.aim) * len * 0.85;
        L.fx.push({ kind: "spikes", x: e.x + Math.cos(e.aim) * 14, y: e.y + Math.sin(e.aim) * 10, x2, y2, t: 0, dur: 1.4, dmg: 2 });
        e.state = "spiking"; e.st = 0; sfx(api, "spikes");
      }
    } else if (e.state === "spiking") { if (e.st > 0.75) { e.state = "hunt"; e.st = 0; e.cd = rnd(0.6, 1.1); } }
  };
  function startCombo(e, toP, api) { e.state = "windSlash"; e.st = 0; e.aim = toP; e.combo = 0; e.comboN = Math.random() < 0.5 ? 3 : 4; e.side = Math.random() < 0.5 ? 1 : -1; sfx(api, "stoneGrind"); }
  function spikes(e, toP, api) { e.state = "windSpikes"; e.st = 0; e.aim = toP; e.backT = 0.45 + Math.random() * 0.25; sfx(api, "stoneGrind"); }
  // ---- drawing
  const W = 100, H = 112, FX = 50, FY = 104;
  const L2u = (t, i, mv) => Math.sin(t * 14 + i * 1.7) * 1.2 * mv;
  function paint(e, B, t, G) {
    const A = art(), BR = F.ramp("brass"), OB = F.ramp("obsidian"), U = F.ramp("sun"), KO = F.ramp("koa");
    const w = e.wake || 0, wakingNow = e.state === "waking";
    const split = sm((w - 0.18) / 0.3), rise = sm((w - 0.4) / 0.35), neck = sm((w - 0.68) / 0.3);
    const st = e.state, u = e.st || 0, z = Math.round(e.z || 0);
    const shudder = wakingNow ? Math.round(Math.sin(t * 60) * (w < 0.3 ? 1 : 0.5)) : 0;
    // twitching while it hunts: the head jerks, the jaw chatters in bursts
    const twitch = st === "hunt" && Math.sin(t * 7.3 + e.seed) > 0.85 ? (Math.sin(t * 50) > 0 ? 1 : -1) : 0;
    const chatter = w >= 1 ? (Math.sin(t * 3.1 + e.seed) > 0.4 ? Math.round(Math.abs(Math.sin(t * 38)) * 2) : 0) : 0;
    const gape = neck * 3 + chatter + (st === "windSlash" || st === "windSlam" ? 3 : 0);
    const lift = rise * 12 + z, base = -5 - lift;              // the bottom of the body above the ground
    const half = split * 6 + (st === "stuck" ? 2 : 0);          // how far each stone half has swung out
    const headUp = neck * 17 + (st === "windSlam" ? 3 : 0) + (st === "windSlash" ? 4 : 0) + (w >= 1 ? Math.sin(t * 2.3 + e.seed) * 1.5 : 0);
    const ax = Math.round(FX - A.w / 2) + shudder;
    // legs: folded under the body while asleep; unfolding to stand; scuttling in a tetrapod gait
    const legs = [];
    const gp = G.ph, mv = G.mv;
    for (let i = 0; i < 4; i++) {
      const near = i >= 2, front = i % 2 === 0;
      const reach = (front ? 25 : -21) + (near ? 3 : -3);
      const p = (((gp / Math.PI + (i === 0 || i === 3 ? 0 : 1)) % 2) + 2) % 2; let s2 = 0, lf = 0;
      if (p < 1) s2 = 5 * mv * (1 - 2 * p); else { const q = p - 1; s2 = 5 * mv * (-1 + 2 * sm(q)); lf = Math.sin(Math.PI * q) * 4 * mv; }
      let fx = reach * rise + (front ? 6 : -6) * (1 - rise) + s2, fy = (near ? 1 : -2) * rise - lf - (1 - rise) * 4;
      if (st === "windSlam" && front) { fy -= z * 1.6; fx += 3; }
      if (st === "spiking" || st === "windSpikes") fy += Math.abs(Math.sin(t * 30)) * (front ? -1 : 0);
      const hx = FX + (front ? 4 : -4), hy = FY + base - 9;
      // a spider's knee: high over the body, out past the hip toward the foot
      const kx = hx + (FX + fx - hx) * 0.62, ky = hy - (2 + 9 * rise) + (st === "stuck" ? 4 : 0) - L2u(t, i, mv) + (near ? 1 : -1);
      legs.push({ near, hx, hy, kx, ky, fx: FX + fx, fy: FY + fy });
    }
    const leg = (L2) => {
      if (rise < 0.02) return;
      const b = L2.near ? 3 : 2;
      F.limb(B, [[L2.hx, L2.hy], [L2.kx, L2.ky]], [1.6, 1.3], BR, b);
      F.limb(B, [[L2.kx, L2.ky], [L2.fx, L2.fy - 3]], [1.2, 0.7], L2.near ? KO : OB, L2.near ? 3 : 3);
      F.cap(B, L2.fx, L2.fy - 3, L2.fx + (L2.fx > FX ? 1 : -1), L2.fy, 1.1, 0.5, OB, 4);   // the obsidian claw
      F.ell(B, L2.kx, L2.ky, 2.2, 2.2, BR, L2.near ? 4 : 3);                         // the knee's brass joint
      F.put(B, L2.kx - 1, L2.ky - 1, BR[6]);
    };
    for (const L2 of legs) if (!L2.near) leg(L2);
    // blades: two obsidian scythes on brass arms, folded against the body until it fights
    // each blade: raised and cocked, swung through, or folded; side 1 swings the near one, -1 the far, 0 both
    const bladeAng = (far) => {
      const mine = e.side === 0 || (e.side === 1) !== far;
      if (st === "windSlash") return mine ? -2.4 + Math.sin(t * 30) * 0.05 : -1.5;
      if (st === "slash") return mine ? -2.4 + Math.min(1, u / 0.07) * 3.3 : -1.5;
      if (st === "recoil") return 0.9 - Math.max(0, 0.3 - u) * 2;
      if (st === "windSlam") return -2.0;
      if (st === "windSpikes" || st === "spiking") return -0.6;
      return 0.95 + Math.sin(t * 2 + e.seed) * 0.05;
    };
    const blade = (far) => {
      if (rise < 0.3) return;
      const sx = FX + (far ? -2 : 5), sy = FY + base - 18, a = bladeAng(far) + (far ? 0.25 : 0), r = rise;
      const ex = sx + Math.cos(a) * 12 * r, ey = sy + Math.sin(a) * 12 * r, b2 = a + 0.9;
      F.limb(B, [[sx, sy], [ex, ey]], [1.4, 1.2], BR, far ? 2 : 3);
      for (let k = 0; k < 19; k++) { const bb = b2 + k * 0.05, px = ex + Math.cos(bb) * k * r, py = ey + Math.sin(bb) * k * r, wd = k > 15 ? 0 : k > 11 ? 1 : 2; for (let j = 0; j <= wd; j++) F.put(B, px - Math.sin(bb) * j, py + Math.cos(bb) * j, j === 0 ? (k % 6 === 3 ? PAL.pk([255, 255, 255]) : OB[6]) : j === 1 ? OB[4] : OB[2]); F.put(B, px - Math.sin(bb) * (wd + 1), py + Math.cos(bb) * (wd + 1), F.INK); }
    };
    blade(true);
    // the inside: gears round a burning core, seen between the stone halves as they part
    if (split > 0.05) {
      const cy = FY + base - 6, gs = t * (w >= 1 ? 2.4 : 6 * split);
      gear(B, FX, cy, 6.5, 9, gs, BR, 3);
      gear(B, FX + 3, cy - 7, 3.6, 6, -gs * 1.8, BR, 4);
      gear(B, FX - 3, cy + 5, 3.2, 6, -gs * 2, BR, 3);
      const pulse = Math.sin(t * 6) > 0;
      F.ell(B, FX, cy, 2.2, 2.2, U, pulse ? 5 : 4, { flat: true, ink: false }); F.put(B, FX, cy, U[6]);
    }
    // the stone halves of the body, swung apart on their hinges
    blit(B, A, 29, A.h - 1, 0, 9, ax - Math.round(half), FY + base - (A.h - 29) + (split > 0 ? Math.round(split * 1.5) : 0));
    blit(B, A, 29, A.h - 1, 10, A.w - 1, ax + 10 + Math.round(half), FY + base - (A.h - 29) + (split > 0 ? Math.round(split * 1.5) : 0));
    if (split > 0.05) for (const s of [-1, 1]) { const hx = FX + s * (Math.round(half) + 1), hy = FY + base - 11; F.put(B, hx, hy, BR[5]); F.put(B, hx, hy + 4, BR[5]); }   // the hinges
    // the neck: a ratcheting brass column, rising out of the body
    const headBottom = FY + base - (A.h - 29) - Math.round(headUp);
    if (headUp > 1) for (let y = headBottom; y < FY + base - (A.h - 29) + 2; y++) { const k = (y - headBottom) % 3; F.rect(B, FX - 2 + twitch, y, 4, 1, k === 0 ? BR[5] : k === 1 ? BR[3] : BR[1]); F.put(B, FX - 3 + twitch, y, F.INK); F.put(B, FX + 2 + twitch, y, F.INK); }
    // the jaw, hanging open (the tongue and the lower teeth), then the great carved head over it
    const hx = ax + twitch, headTop = headBottom - (29 - 0);
    blit(B, A, 25, 28, 0, A.w - 1, hx, headBottom - 4 + Math.round(gape));
    if (gape > 1) for (let y = headBottom - 4; y < headBottom - 4 + gape; y++) F.rect(B, hx + 4, y, A.w - 8, 1, y % 2 ? OB[0] : BR[1]);   // the dark of the throat, a gear tooth or two
    blit(B, A, 0, 24, 0, A.w - 1, hx, headTop);
    // its eyes: from nothing to burning
    const lit = Math.max(0, (w - 0.1) / 0.9) * (st === "stuck" ? 0.4 : 1), flare = st === "windSlam" || st === "windSpikes" || st === "windSlash";
    if (lit > 0.05) for (const [ex, ey] of A.eyes) { if (K.hash2(ex, ey, 3) > lit + 0.25) continue; F.put(B, hx + ex, headTop + ey, flare && Math.sin(t * 30) > 0 ? U[6] : U[5]); }
    blade(false);
    for (const L2 of legs) if (L2.near) leg(L2);
    // the cracks of light while it wakes (gone once the stone is open)
    if (wakingNow && w < 0.4) { const r = K.rng(77); for (let k = 0; k < 7; k++) { let x = 3 + r() * (A.w - 6), y = 8 + r() * (A.h - 14); for (let s = 0; s < 8; s++) { if (s / 8 < w * 3) F.put(B, ax + Math.round(x), FY - 5 - A.h + Math.round(y), (s + k) % 3 ? U[3] : U[5]); x += (r() - 0.5) * 2.4; y += r() < 0.6 ? 1 : -1; } } }
  }
  E.DRAW.sentinel = (e, ctx, ox, oy, t, g, introY, fl) => {
    const A = art(), x = e.x - ox, y = e.y - oy + introY;
    const B = e._fb || (e._fb = F.buf(W, H)), dt = F.dtOf(e, t), G = F.gait(e, dt, 9);
    // the plinth it stood on stays where it was
    const px = e.leftPlinth ? e.leftPlinth.x - ox : x, py = e.leftPlinth ? e.leftPlinth.y - oy : y;
    ctx.drawImage(A.plinth, Math.round(px - A.w / 2), Math.round(py - 5));
    const w = e.wake || 0, rise = sm((w - 0.4) / 0.35);
    F.shadow(ctx, x, y, 10 + rise * 10, 3 + rise, 0.34 - (e.z || 0) * 0.008);
    F.figure(e, ctx, x, y, B, FX, FY, e.face || 1, fl, (B2) => paint(e, B2, t, G));
    if (w > 0.2 && g) L0.glow(g, x, y - 20 - rise * 16, 18, "255,200,110", 0.3 * w);
    if (e.state === "windSlam" || e.state === "windSpikes" || (e.state === "windSlash" && e.combo === 0)) telegraph(ctx, x, y - 96, t);
    if (e.state === "slash") swipe(ctx, g, x, y - 34, e.aim || 0, e.side, e.st / (e.side === 0 ? 0.16 : 0.12));
    if (e.state === "stuck") for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; ctx.fillStyle = "#fff4b8"; ctx.fillRect(Math.round(x + Math.cos(a) * 12), Math.round(y - 56 + Math.sin(a) * 3), 2, 2); }
  };
  // the cut left in the air by an obsidian blade: a crescent, glass-white at its leading edge, smoky violet
  // black behind, thinning and breaking up as it fades, with a spray of chips from the tip; the scissor cut
  // is two crescents crossing
  function swipe(ctx, g, x, y, aim, side, u) {
    if (u > 1) return;
    const OB = PAL.R.obsidian, c = PAL.css, arcs = side === 0 ? [1, -1] : [side];
    for (const sd of arcs) {
      const a0 = aim - sd * 1.25, a1 = aim + sd * 1.05, lead = Math.min(1, u * 2.4), R0 = side === 0 ? 42 : 34;
      for (let k = 0; k <= 34; k++) {
        const f = k / 34; if (f > lead) break;
        const age = lead - f, a = a0 + (a1 - a0) * f, th = Math.max(0, (1 - age * 1.6) * (1 - u * 0.6)) * (side === 0 ? 7 : 6) * Math.sin(Math.PI * Math.min(1, f * 1.15));
        if (th < 0.5) continue;
        for (let j = 0; j < th; j++) {
          if (u > 0.55 && K.hash2(k, j, (u * 20) | 0) < (u - 0.55) * 2) continue;
          const r = R0 - j, px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r * 0.62);
          ctx.fillStyle = j === 0 ? (age < 0.12 ? "#ffffff" : c(OB[6])) : j === 1 ? c(OB[5]) : j < th - 1 ? c(OB[3]) : c(OB[1]);
          ctx.fillRect(px, py, 1, 1);
        }
      }
      if (u < 0.5) for (let k = 0; k < 5; k++) { const a = a0 + (a1 - a0) * lead + (K.hash2(k, 3, 1) - 0.5) * 0.5, r = R0 + 2 + u * 30 * K.hash2(k, 1, 2); ctx.fillStyle = k % 2 ? "#ffffff" : c(OB[5]); ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.62), 1, 1); }
      if (g && u < 0.4) L0.glow(g, x + Math.cos(aim) * R0 * 0.8, y + Math.sin(aim) * R0 * 0.5, 22, "220,210,255", 0.25 * (1 - u * 2.5));
    }
  }
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  E.NET.sentinel = {
    ser: (q, o) => { o.z = r1(q.z); o.wk = r2(q.wake); if (q.aim !== undefined) o.am2 = r2(q.aim); if (q.leftPlinth) o.lp = [r1(q.leftPlinth.x), r1(q.leftPlinth.y)]; o.sd = q.side; o.cb = q.combo; },
    app: (e, o) => { e.nz = o.z; e.wake = o.wk; e.aim = o.am2; if (o.lp) e.leftPlinth = { x: o.lp[0], y: o.lp[1] }; e.side = o.sd; e.combo = o.cb; },
    tick: (e, dt) => { if (e.nz !== undefined) e.z = (e.z || 0) + (e.nz - (e.z || 0)) * Math.min(1, dt * 14); },
  };
})();
