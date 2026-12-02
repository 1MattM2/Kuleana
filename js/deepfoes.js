// Creatures of the Glowing Deep (Zone 4). With the brood (mites, nests, centipedes) and the tiger sharks:
//
//   lionsmane - the lion's mane jellyfish: the largest jelly there is, its bell a dome of crimson and gold
//               scalloped into lobes, frilled oral arms hanging under it, and a mane of tentacles, hundreds of
//               them in life, trailing many times its own length. In the deep pools it drifts, pulsing, a
//               dark shape under the light with plankton glowing on its edges; its mane streams behind it
//               and stings whatever it touches in the water. When it means you harm it comes up: the bell
//               clenches, the mane glows, and it lashes the whole mane across the water at you; now and
//               then it lets go a ring of light. It can only be struck from the water (wade in).
(function () {
  const E = window.Enemies, AI = E.AI, ST = E.STATS, L0 = E.lib, TAU = Math.PI * 2;
  const { rnd, telegraph, angDiff } = L0;
  const sfx = (api, k) => api && api.sfx && api.sfx(k);
  const keyOf = (q) => (q.isRemote ? "r" + q.slot : "l");
  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100;
  const css = PAL.css;
  const wetAt = (x, y) => (Level.waterAt ? Level.waterAt(x, y) : 0);
  ST.lionsmane = { hp: 340, r: 30, mat: "flesh", kb: 0, noStun: true, aquatic: true, big: 14, barY: 52, colors: [css(PAL.R.hibiscus[2]), css(PAL.R.sun[4]), css(PAL.R.bio_violet[5])] };
  const NS = 52, NN = 22, SEG = 7;      // fine tentacles: count, nodes, spacing
  const NA = 10, NAN = 12, ASEG = 5;      // oral arms
  E.SETUP.lionsmane = (e) => {
    e.swim = true; e.aquatic = true; e.va = rnd(0, TAU); e.pulse = rnd(0, TAU); e.cd = rnd(1.5, 3); e.ringCd = rnd(4, 7); e.surf = 0; e.hitT = {}; e.R = 36;
    const mk = (n, seg, k, ring) => { const a = (k / ring) * TAU, out = []; for (let j = 0; j < n; j++) { const x = e.x + Math.cos(a) * 10 - Math.cos(e.va) * j * seg, y = e.y + Math.sin(a) * 8 - Math.sin(e.va) * j * seg; out.push({ x, y, px: x, py: y }); } return out; };
    e.strands = Array.from({ length: NS }, (_, k) => mk(NN + (k % 5) - 2, SEG, k, NS));
    e.arms = Array.from({ length: NA }, (_, k) => mk(NAN, ASEG, k, NA));
  };
  // the mane: each strand hangs from the bell's rim and is dragged through the water (verlet, damped), the
  // current pushing it back along the way the bell has come, with a slow ripple running down it
  function simStrands(e, dt, t) {
    const dt2 = Math.min(0.033, dt), back = e.va + Math.PI, sp = e.speed || 0, lash = e.lashV;
    const step = (list, seg, rim, drag, push) => list.forEach((s, k) => {
      const a = (k / list.length) * TAU, ax = e.x + Math.cos(a) * e.R * rim, ay = e.y + Math.sin(a) * e.R * rim * 0.8;
      s[0].x = ax; s[0].y = ay; s[0].px = ax; s[0].py = ay;
      for (let j = 1; j < s.length; j++) {
        const n = s[j], u = j / s.length;
        let vx = (n.x - n.px) * drag, vy = (n.y - n.py) * drag;
        const wob = Math.sin(t * 1.4 + j * 0.45 + k * 0.9) * 22;
        let fx = Math.cos(back) * push * (0.4 + sp * 0.02) - Math.sin(back) * wob, fy = Math.sin(back) * push * (0.4 + sp * 0.02) + Math.cos(back) * wob;
        if (lash) { fx += lash.x * 900 * u; fy += lash.y * 900 * u; }
        n.px = n.x; n.py = n.y; n.x += vx + fx * dt2 * dt2; n.y += vy + fy * dt2 * dt2;
        const p = s[j - 1], dx = n.x - p.x, dy = n.y - p.y, d = Math.hypot(dx, dy) || 1;
        if (d > seg) { n.x = p.x + (dx / d) * seg; n.y = p.y + (dy / d) * seg; }
      }
    });
    step(e.strands, SEG, 0.86, 0.9, 60);
    step(e.arms, ASEG, 0.32, 0.86, 40);
  }
  AI.lionsmane = function (e, dt, t, P, L, api, d) {
    e.cd -= dt; e.ringCd -= dt; e.moving = false;
    const pc = (Math.sin(e.pulse) + 1) / 2; e.pulse += dt * (e.state === "windLash" ? 7 : 2.2);
    // propelled by the bell's pulse: a push each time it clenches, gliding between
    const thrust = Math.max(0, Math.sin(e.pulse)) ** 2;
    const inWater = wetAt(P.x, P.y) >= 11, near = d < 230;
    let want = e.va;
    if (near && inWater && e.state !== "windLash") want = Math.atan2(P.y - e.y, P.x - e.x);
    else { if (!e.goal || Math.hypot(e.goal.x - e.x, e.goal.y - e.y) < 20 || Math.random() < dt * 0.1) { for (let k = 0; k < 20; k++) { const a = rnd(0, TAU), r = rnd(40, 140), x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r; if (wetAt(x, y) >= 12 && wetAt(x + 16, y) >= 12 && wetAt(x - 16, y) >= 12) { e.goal = { x, y }; break; } } } if (e.goal) want = Math.atan2(e.goal.y - e.y, e.goal.x - e.x); }
    e.va += angDiff(want, e.va) * Math.min(1, dt * 0.9);
    e.speed = (e.state === "windLash" ? 4 : 10) + thrust * 34;
    const nx = e.x + Math.cos(e.va) * e.speed * dt, ny = e.y + Math.sin(e.va) * e.speed * dt;
    if (wetAt(nx, ny) >= 12 && wetAt(nx + Math.cos(e.va) * 16, ny + Math.sin(e.va) * 16) >= 11) { e.x = nx; e.y = ny; e.moving = true; } else { e.va += 1.4 * dt * 3; e.goal = null; }
    e.face = Math.cos(e.va) >= 0 ? 1 : -1;
    // it surfaces to fight; sinks back to drift
    const fighting = e.state === "windLash" || e.state === "lash" || e.state === "flare";
    e.surf += ((fighting || (near && inWater) ? 1 : 0) - e.surf) * Math.min(1, dt * 2);
    if (!e.alerted) e.state = "idle";
    if (e.state === "idle" || e.state === "drift") {
      e.state = "drift";
      if (e.alerted && d < 120 && e.cd <= 0) { e.state = "windLash"; e.st = 0; e.aim = Math.atan2(P.y - e.y, P.x - e.x); sfx(api, "jellyPulse"); }
      else if (e.alerted && d < 260 && e.ringCd <= 0) { e.state = "flare"; e.st = 0; sfx(api, "jellyPulse"); }
    } else if (e.state === "windLash") {
      // the bell clenches, the mane draws in under it and glows
      e.aim += angDiff(Math.atan2(P.y - e.y, P.x - e.x), e.aim) * Math.min(1, dt * 4);
      if (e.st > 0.8) { e.state = "lash"; e.st = 0; e.lashV = { x: Math.cos(e.aim), y: Math.sin(e.aim) }; e.hitT = {}; sfx(api, "jellyRelease"); }
    } else if (e.state === "lash") {
      if (e.st > 0.25) e.lashV = null;
      if (e.st > 0.9) { e.state = "drift"; e.st = 0; e.cd = rnd(2.4, 3.6); }
    } else if (e.state === "flare") {
      if (e.st > 0.5 && !e.flared) { e.flared = 1; L.fx.push({ kind: "lightring", x: e.x, y: e.y, t: 0, dur: 1.4, R: 150, dmg: 1 }); }
      if (e.st > 0.9) { e.state = "drift"; e.st = 0; e.flared = 0; e.ringCd = rnd(6, 9); }
    }
    simStrands(e, dt, t);
    // the mane stings what it touches in the water (harder in the lash)
    const dmg = e.state === "lash" ? 2 : 1, every = e.state === "lash" ? 0.5 : 1.1;
    for (const q of E.alive || []) {
      const k = keyOf(q); if (t - (e.hitT[k] ?? -9) < every || wetAt(q.x, q.y) < 11) continue;
      let hit = Math.hypot(q.x - e.x, q.y - e.y) < e.R * 0.9;
      if (!hit) for (const s of e.strands) { for (let j = 3; j < s.length && !hit; j += 2) if (Math.abs(s[j].x - q.x) < 6 && Math.abs(s[j].y - (q.y - 2)) < 6) hit = true; if (hit) break; }
      if (hit && q._api.hurt(dmg, e.x, e.y, "sting")) e.hitT[k] = t;
    }
    void pc;
  };
  E.ON_DEATH.lionsmane = (e) => { for (let k = 0; k < 30; k++) { const s = e.strands && e.strands[(Math.random() * e.strands.length) | 0], n = s && s[(Math.random() * s.length) | 0]; if (n) Combat.addPart({ x: n.x, y: n.y, vx: rnd(-20, 20), vy: rnd(-30, 0), g: 0, life: rnd(0.6, 1.4), col: k % 3 ? "#ff9682" : "#d6aaf6", size: 1, kind: "ember", glow: true }); } };
  E.DRAW.lionsmane = (e, ctx, ox, oy, t, g, introY, fl) => {
    if (!e.strands) E.SETUP.lionsmane(e);
    if (e.net) simStrands(e, 1 / 60, t);
    const sf = e.surf || 0, HB = PAL.R.hibiscus, U = PAL.R.sun, V = PAL.R.bio_violet, BT = PAL.R.bio_teal, X = e.x - ox, Y = e.y - oy + introY;
    const SIL = "rgb(3,6,14)", glowOn = e.state === "windLash" || e.state === "lash";
    // the mane, painted into one pixel buffer (bounded to where the strands are) and drawn at once: fine
    // tentacles gold near the bell fading to pink and violet; under the water only a silhouette, a node
    // here and there catching the light
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const s of e.strands) for (const n of s) { if (n.x < bx0) bx0 = n.x; if (n.y < by0) by0 = n.y; if (n.x > bx1) bx1 = n.x; if (n.y > by1) by1 = n.y; }
    bx0 = Math.floor(bx0) - 1; by0 = Math.floor(by0) - 1; const MW = Math.min(520, Math.ceil(bx1 - bx0) + 3), MH = Math.min(520, Math.ceil(by1 - by0) + 3);
    const MB = e._mb && e._mb.w >= MW && e._mb.h >= MH ? e._mb : (e._mb = (() => { const cv = document.createElement("canvas"); cv.width = Math.max(MW, 200); cv.height = Math.max(MH, 200); const cx = cv.getContext("2d"), im = cx.createImageData(cv.width, cv.height); return { cv, cx, im, d: new Uint32Array(im.data.buffer), w: cv.width, h: cv.height }; })());
    const redo = fl || !e._mbok || !K.perf.reuse(e);
    if (redo) {
      const d = MB.d, MWc = MB.w; d.fill(0);
      const cp = (c) => PAL.pk(c), SILp = PAL.pk([3, 6, 14]), C1 = cp(U[4]), C2 = cp(HB[4]), C3 = cp(HB[3]), C4 = cp(V[5]), N1 = cp(V[7]), N2 = cp(U[5]), N3 = cp(BT[6]), N4 = cp(V[5]);
      const put = (x, y, c) => { x = Math.round(x - bx0); y = Math.round(y - by0); if (x >= 0 && y >= 0 && x < MWc && y < MB.h) d[y * MWc + x] = fl ? 0xffffffff : c; };
      for (let k = 0; k < e.strands.length; k++) {
        const s = e.strands[k];
        for (let j = 1; j < s.length; j++) {
          const a = s[j - 1], b = s[j], u = j / s.length, n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y)));
          const col = sf > 0.5 ? (u < 0.3 ? C1 : u < 0.6 ? C2 : k % 3 ? C3 : C4) : SILp;
          for (let q = 0; q < n; q++) put(a.x + ((b.x - a.x) * q) / n, a.y + ((b.y - a.y) * q) / n, col);
          if ((j + k) % 4 === 0) put(b.x, b.y, glowOn ? N1 : sf > 0.5 ? N2 : Math.sin(t * 3 + k + j) > 0.3 ? N3 : N4);
        }
      }
      MB.cx.putImageData(MB.im, 0, 0, 0, 0, MW, MH); e._mbok = 1; e._mbo = [bx0, by0, MW, MH];
    }
    const mo = e._mbo || [bx0, by0, MW, MH];
    ctx.drawImage(MB.cv, 0, 0, mo[2], mo[3], Math.round(mo[0] - ox), Math.round(mo[1] - oy + introY), mo[2], mo[3]);
    // the oral arms: frilled curtains, crimson, hanging under the bell
    for (const s of e.arms) for (let j = 1; j < s.length; j++) { const b = s[j], w = 2 + ((j * 3) % 2); ctx.fillStyle = sf > 0.5 ? css(j % 2 ? HB[1] : HB[2]) : SIL; ctx.fillRect(Math.round(b.x - ox - w / 2), Math.round(b.y - oy + introY), w, 2); }
    // the bell: a scalloped dome, clenching with each pulse
    const clench = (Math.sin(e.pulse) + 1) / 2 * 0.12 + (e.state === "windLash" ? 0.12 : 0), R = e.R * (1 - clench), Rx = R, Ry = R * 0.82;
    const c = e._bc || (e._bc = document.createElement("canvas")), S2 = Math.ceil(e.R * 2 + 6); c.width = c.height = S2; const x2 = c.getContext("2d"); const im = x2.createImageData(S2, S2), d = new Uint32Array(im.data.buffer), cx = S2 / 2, cy = S2 / 2;
    const P8 = PAL.packed, HBp = P8.hibiscus, Up = P8.sun, Vp = P8.violet || P8.bio_violet, INK = PAL.pk(PAL.INK), silP = PAL.pk([3, 6, 14]), rimP = PAL.pk([70, 200, 210]);
    for (let y = 0; y < S2; y++) for (let x = 0; x < S2; x++) {
      const dx = (x + 0.5 - cx) / Rx, dy = (y + 0.5 - cy) / Ry, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), sc = Math.abs(Math.sin(a * 4 + e.va * 0.5)), lobe = 1 - 0.12 * (1 - sc) * (1 - sc) - 0.04 * Math.abs(Math.sin(a * 16));
      if (r > lobe + 0.06) continue;
      let col;
      if (sf < 0.5) col = r > lobe - 0.05 ? (Math.sin(a * 8 + t * 2) > 0 ? rimP : PAL.pk(BT[5])) : silP;
      else if (r > lobe) col = INK;
      else {
        // a dome: lit from the top-left, the light seen through it warm gold at the crown, crimson toward the
        // margin; sixteen radial canals; the four folded gonads at the centre, deep red; a pale lobed margin
        const nz = Math.sqrt(Math.max(0, 1 - r * r)), l = -dx * 0.5 - dy * 0.58 + nz * 0.55;
        const canal = Math.abs(Math.sin(a * 8 + e.va)) < 0.09 && r > 0.3 && r < lobe - 0.12;
        const ga = a * 2 + e.va, gr = 0.22 + 0.14 * Math.abs(Math.cos(ga)), fold = r < gr && Math.abs(Math.sin(ga)) > 0.35;
        if (r > lobe - 0.1) col = (Math.round(a * 26) & 1) ? HBp[4] : HBp[3];
        else if (fold) col = (Math.round(r * 30) & 1) ? HBp[1] : HBp[0];
        else if (canal) col = HBp[2];
        else col = l > 0.75 ? PAL.pk([255, 246, 200]) : l > 0.45 ? Up[5] : l > 0.15 ? Up[4] : l > -0.15 ? Up[3] : r > 0.7 ? HBp[2] : HBp[3];
      }
      d[y * S2 + x] = fl ? 0xffffffff : col;
    }
    x2.putImageData(im, 0, 0);
    if (sf > 0.05 && sf < 0.95) ctx.globalAlpha = 0.6 + sf * 0.4;
    ctx.drawImage(c, Math.round(X - S2 / 2), Math.round(Y - S2 / 2));
    ctx.globalAlpha = 1;
    if (g) L0.glow(g, X, Y, 40, glowOn ? "214,170,246" : "255,170,140", 0.18 + sf * 0.2);
    if (e.state === "windLash") telegraph(ctx, X, Y - e.R - 16, t);
    void HB; void Vp;
  };
  E.NET.lionsmane = { ser: (q, o) => { o.va = r2(q.va); o.pu = r2(q.pulse); o.sf = r2(q.surf); if (q.lashV) o.lv = [r2(q.lashV.x), r2(q.lashV.y)]; }, app: (e, o) => { e.va = o.va; e.pulse = o.pu; e.surf = o.sf; e.lashV = o.lv ? { x: o.lv[0], y: o.lv[1] } : null; if (!e.strands) E.SETUP.lionsmane(e); } };
})();
