// The Turning Heart (Zone 3, level 3): the art of the temple's interior, round its old machine.
//   - its walls: dressed basalt, warm in the torchlight, a brass course under the lintel and a frieze of
//     cogs cut along it; here and there a red ochre hand, the sorcerer's mark;
//   - great brass gears set into the walls, turning (gearwall); his shrines (skulls in a niche, kukui
//     lamps, a cord of bone charms);
//   - in the pits: the machine itself, far down, gears as tall as houses turning against each other, chains
//     running, the glow of its fires coming up from below (drawn live, with a little parallax for the depth);
//   - props: kukui oil lamps in carved stone, counterweights rising and falling on their chains, gear posts,
//     the sorcerer's wrapped idol, and the cage hanging in his throne room;
//   - cords of charms strung across the doorways (bones, shells, a little skull), turning in the still air.
(function () {
  const R3 = window.Ruins3, T = 32, TAU = Math.PI * 2, H2 = K.hash2, B = (x, y) => PAL.bayer(x, y);
  const P8 = (n) => PAL.packed[n], css = (c) => PAL.css(c);
  const clampI = (i, a, b) => (i < a ? a : i > b ? b : i);
  const shade = (v, f) => (255 << 24) | (Math.min(255, ((v >>> 16) & 255) * f) << 16) | (Math.min(255, ((v >>> 8) & 255) * f) << 8) | Math.min(255, (v & 255) * f);
  const mix = (a, b, f) => { const ar = a & 255, ag = (a >>> 8) & 255, ab = (a >>> 16) & 255; return (255 << 24) | ((ab + (((b >>> 16) & 255) - ab) * f) << 16) | ((ag + (((b >>> 8) & 255) - ag) * f) << 8) | (ar + ((b & 255) - ar) * f); };
  const painter = (w, h) => R3.painter(w, h);

  // ---- the walls
  R3.heartFace = (x, y, d, F, ashlar, LINE) => {
    if (d <= 1) return LINE;
    const top = F - d, S = P8("ruin"), BR = P8("brass"), KP = P8("kapa");
    if (top < 2) return top === 0 ? S[2] : S[4];
    if (top < 6) return top === 2 ? BR[5] : top === 5 ? BR[1] : (x >> 1) % 6 === 0 ? BR[2] : BR[3];               // the brass course
    if (top < 15) {
      // a frieze of cogs: half-wheels cut in relief, each with its hub
      const cx = Math.floor(x / 14) * 14 + 7, dx = x - cx, dy = top - 15, r = Math.hypot(dx, dy * 1.1);
      if (top === 6 || top === 14) return S[1];
      if (r < 7 && (r < 5.4 || Math.cos(Math.atan2(dy, dx) * 8) > 0)) return r < 1.6 ? S[1] : (dx < 0 ? S[4] : S[2]);
      return S[3];
    }
    let c = ashlar(x * 0.85, y, 2);
    c = mix(c, KP[0], 0.18);
    if (d < 9) c = shade(c, 0.72);
    // the sorcerer's hands: red ochre prints pressed on the stone at shoulder height
    const hx = Math.floor(x / 70), hy = Math.floor(y / 70);
    if (H2(hx, hy, 41) > 0.8 && top > 20 && top < 34) {
      const ox = x - (hx * 70 + 20 + H2(hx, hy, 42) * 30), oy = top - 26;
      const palm = Math.hypot(ox / 3.2, (oy - 1) / 3.6) < 1, fing = oy < -1 && oy > -7 && [-3, -1, 1, 3].some((fx, k) => Math.abs(ox - fx - (k - 1.5) * 0.3) < 0.6 && oy > -6 + Math.abs(k - 1.5) * 0.8), thumb = Math.abs(ox - 4 + oy * 0.6) < 0.7 && oy > -2 && oy < 2;
      if ((palm || fing || thumb) && B(x, y) > -0.35) return KP[1];
    }
    return c;
  };

  // ---- gears: pre-turned frames (a gear repeats every tooth, so eight frames turn it smoothly)
  const gearCache = new Map();
  function gearFrames(r, teeth, spokes, dark) {
    const key = r + ":" + teeth + ":" + spokes + ":" + (dark ? 1 : 0); let fr = gearCache.get(key); if (fr) return fr;
    fr = [];
    const BR = P8("brass"), S = P8("ruin"), off = dark ? 1 : 0, ink = PAL.pk(PAL.INK), size = Math.ceil(r * 2 + 6);
    for (let f = 0; f < 8; f++) {
      const P = painter(size, size), a0 = (f / 8) * (TAU / teeth), c0 = size / 2;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const dx = x + 0.5 - c0, dy = y + 0.5 - c0, d = Math.hypot(dx, dy), th = Math.atan2(dy, dx) - a0, tw = Math.cos(th * teeth), TD = Math.max(2.5, r * 0.11);
        // teeth: flat-topped, a little narrower at the tip
        if (d > r + TD + 1 || (d > r && tw < -0.05 + (d - r) / TD * 0.35)) continue;
        const l = (-dx - dy) / Math.max(1, d);
        let c;
        if (d > r + TD || (d > r && tw < 0.05 + (d - r) / TD * 0.35)) c = ink;
        else if (d > r) c = BR[clampI(4 - off + (l > 0.3 ? 1 : 0), 0, 6)];
        else if (d > r - Math.max(3, r * 0.14)) c = BR[clampI((d > r - 1 ? 3 : 4) - off + (l > 0.25 ? 1 : l < -0.45 ? -1 : 0), 0, 6)];   // the rim
        else if (d > r - Math.max(3, r * 0.14) - 1) c = BR[0];
        else if (d < Math.max(3, r * 0.16)) c = d < 1.6 ? BR[0] : BR[5 - off];
        else if (d < Math.max(5, r * 0.26)) c = d > Math.max(5, r * 0.26) - 1 ? BR[1] : BR[3 - off];
        else if (dark) {
          // a solid web, pierced with round holes
          const ha = Math.atan2(dy, dx) - (f / 8) * (TAU / teeth), nH = spokes, k = Math.round(ha / (TAU / nH)), hcx = Math.cos(k * TAU / nH) * r * 0.58, hcy = Math.sin(k * TAU / nH) * r * 0.58, hd = Math.hypot(dx - hcx, dy - hcy);
          if (hd < r * 0.2) continue;
          c = hd < r * 0.2 + 1 ? BR[l > 0 ? 1 : 3] : BR[clampI(2 + (l > 0.4 ? 1 : 0), 0, 6)];
        } else {
          const sa = Math.atan2(dy, dx) - (f / 8) * (TAU / teeth), sp = Math.abs(Math.sin((sa) * spokes / 2)) * d;
          if (sp >= Math.max(2.4, r * 0.12)) continue;
          c = sp > Math.max(2.4, r * 0.12) - 1 ? BR[1] : BR[clampI(3 + (l > 0.3 ? 1 : 0), 0, 6)];
        }
        P.set(x, y, c);
      }
      fr.push(P.done(false));
    }
    gearCache.set(key, fr); return fr;
  }
  function drawGear(ctx, cx, cy, r, teeth, spokes, t, speed, dark) {
    const fr = gearFrames(r, teeth, spokes, dark), turn = (t * speed) / (TAU / teeth), k = ((Math.floor(((turn % 1) + 1) % 1 * 8) % 8) + 8) % 8;
    const ang = Math.floor(turn) * (TAU / teeth), img = fr[k];
    // whole teeth's worth of turning are just a rotation the frames already repeat; the image is symmetric
    // under a one-tooth turn, so drawing frame k is enough
    void ang;
    ctx.drawImage(img, Math.round(cx - img.width / 2), Math.round(cy - img.height / 2));
  }
  R3.drawGear = drawGear;

  // ---- carvings
  R3.extraDecal = (k, w, h, R, seed) => {
    if (k === "gearwall") {
      // a bay in the wall: a deep round socket of dressed stone, where a great gear turns (drawn live)
      const P = painter(w, h), S = P8("ruin"), BR = P8("brass"), O = P8("obsidian"), cx = w / 2, cy = h * 0.52, rr = Math.min(w * 0.42, h * 0.46);
      for (let y = 2; y < h; y++) for (let x = 2; x < w - 2; x++) {
        const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 1.05);
        if (d < rr - 3) P.set(x, y, d < rr - 5 ? (B(x, y) > 0.3 ? O[1] : O[0]) : O[2]);
        else if (d < rr + 2) P.set(x, y, (Math.atan2(y - cy, x - cx) < -0.8 && Math.atan2(y - cy, x - cx) > -2.6) ? S[5] : S[2]);
        else if (d < rr + 4) P.set(x, y, BR[d < rr + 3 ? 4 : 2]);
      }
      // the arm of the machine coming out of the socket and up into the ceiling
      for (let y = 0; y < cy; y++) for (let x = Math.round(cx) - 2; x <= Math.round(cx) + 2; x++) if (Math.hypot(x - cx, y - cy) > rr - 4) P.set(x, y, x === Math.round(cx) - 2 ? BR[5] : x === Math.round(cx) + 2 ? BR[1] : BR[3]);
      R.gearBays = R.gearBays || [];
      R.gearBays.push({ wx: 0, wy: 0, rr, pend: true });
      return P.done(false);
    }
    if (k === "shrine") {
      // the sorcerer's shrine: a niche cut in the wall, skulls stacked in it, kukui lamps burning in front,
      // red ochre round its mouth and cords of bone hanging over it
      const P = painter(w, h), S = P8("ruin"), O = P8("obsidian"), BO = P8("bone"), KP = P8("kapa"), KO = P8("koa"), nw = Math.min(w - 12, 44), nx = Math.round(w / 2 - nw / 2), ny = 10, nh = h - 18;
      for (let y = ny - 4; y < ny + nh + 3; y++) for (let x = nx - 4; x < nx + nw + 4; x++) { const inside = x >= nx && x < nx + nw && y >= ny && y < ny + nh; const rim = !inside; if (rim) P.set(x, y, (x + y) % 5 === 0 ? KP[2] : KP[1]); }
      for (let y = ny; y < ny + nh; y++) for (let x = nx; x < nx + nw; x++) P.set(x, y, y < ny + 3 ? O[0] : x < nx + 3 ? O[2] : O[1]);
      // skulls: rows of them, lit from the front
      const skull = (sx, sy, sm) => {
        for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { if (x * x + (y + 1) * (y + 1) * 1.1 > 17 * sm) continue; P.set(sx + x, sy + y, x < -1 && y < 0 ? BO[5] : y > 2 ? BO[2] : BO[4]); }
        P.set(sx - 2, sy, O[0]); P.set(sx - 1, sy, O[0]); P.set(sx + 1, sy, O[0]); P.set(sx + 2, sy, O[0]); P.set(sx - 2, sy - 1, O[0]); P.set(sx + 2, sy - 1, O[1]); P.set(sx, sy + 2, O[1]);
        for (let x = -2; x <= 2; x++) P.set(sx + x, sy + 4, x & 1 ? O[1] : BO[3]);
      };
      const r = K.rng(seed);
      for (let row = 0; row < 3; row++) for (let k2 = 0; k2 < Math.floor(nw / 10); k2++) skull(nx + 6 + k2 * 10 + (row & 1) * 4 + ((r() * 2) | 0), ny + nh - 6 - row * 9, 0.9);
      // bundles of feathers and cord on either side
      for (const sx of [nx - 8, nx + nw + 7]) for (let y = ny; y < ny + nh; y++) { P.set(sx, y, y % 4 === 0 ? BO[4] : KO[1]); if (y % 7 === 3) { P.set(sx - 1, y, KP[2]); P.set(sx + 1, y, KP[2]); } }
      return P.done(false);
    }
    return null;
  };

  // ---- live things on the ground layer: the gears turning in their wall bays
  R3.heartGround = (ctx, L, ox, oy, LW, LH, t) => {
    for (const d of L.r3.decals) {
      if (d.k !== "gearwall") continue;
      const cx = d.x + d.w / 2 - ox, cy = d.y + d.h * 0.52 - oy, rr = Math.min(d.w * 0.42, d.h * 0.46) - 5;
      if (cx < -80 || cx > LW + 80 || cy < -80 || cy > LH + 80) continue;
      drawGear(ctx, cx, cy, rr, 14, 6, t, 0.25, false);
      drawGear(ctx, cx + rr * 0.95, cy - rr * 0.6, rr * 0.38, 7, 4, t, -0.25 * 2, true);
    }
  };

  // ---- the machine in the pits (under the ground layer: seen through the pits' openings)
  function pitsOf(L) {
    if (L.heartPits) return L.heartPits;
    const tm = L.tm, seen = new Uint8Array(tm.tw * tm.th), pits = [];
    for (let ty = 0; ty < tm.th; ty++) for (let tx = 0; tx < tm.tw; tx++) {
      if (seen[ty * tm.tw + tx] || tm.at(tx, ty) !== 0) continue;
      let x0 = tx, y0 = ty, x1 = tx, y1 = ty; const q = [[tx, ty]]; seen[ty * tm.tw + tx] = 1;
      while (q.length) { const [cx, cy] = q.pop(); x0 = Math.min(x0, cx); y0 = Math.min(y0, cy); x1 = Math.max(x1, cx); y1 = Math.max(y1, cy); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= tm.tw || ny >= tm.th || seen[ny * tm.tw + nx]) continue; const v = tm.at(nx, ny); if (v === 0 || v === 12 || v === 13) { seen[ny * tm.tw + nx] = 1; q.push([nx, ny]); } } }
      const r = K.rng(x0 * 31 + y0 * 7), X0 = x0 * T, Y0 = y0 * T, PW = (x1 - x0 + 1) * T, PH = (y1 - y0 + 1) * T, gears = [], chains = [];
      // big gears in a train across the pit, meshing (each turns against the last), smaller ones between
      let gx = X0 + 20, flip = 1;
      while (gx < X0 + PW + 40) { const rr = 26 + r() * 34, gy = Y0 + PH * (0.25 + r() * 0.6); gears.push({ x: gx + rr * 0.6, y: gy, r: Math.round(rr), teeth: Math.round(rr / 2.4), sp: (0.5 / rr) * 18 * flip, dark: r() < 0.5 }); gx += rr * 1.7; flip = -flip; }
      for (let k = 0; k < Math.max(2, PW / 120); k++) chains.push({ x: X0 + 12 + r() * (PW - 24), ph: r() * TAU, sp: 18 + r() * 14 });
      pits.push({ X0, Y0, PW, PH, gears, chains });
    }
    return (L.heartPits = pits);
  }
  R3.heartFar = (ctx, L, ox, oy, LW, LH, t) => {
    const O = PAL.R.obsidian, BR = PAL.R.brass, FI = PAL.R.fire;
    for (const p of pitsOf(L)) {
      const sx = p.X0 - ox, sy = p.Y0 - oy; if (sx > LW || sy > LH || sx + p.PW < 0 || sy + p.PH + 40 < 0) continue;
      ctx.save(); ctx.beginPath(); ctx.rect(Math.round(sx), Math.round(sy), p.PW, p.PH + 30); ctx.clip();
      // the depth: dark, warming toward the fires far below
      const gr = ctx.createLinearGradient(0, sy, 0, sy + p.PH + 30); gr.addColorStop(0, css(O[0])); gr.addColorStop(0.6, "rgb(34,18,16)"); gr.addColorStop(1, "rgb(70,30,14)");
      ctx.fillStyle = gr; ctx.fillRect(Math.round(sx), Math.round(sy), p.PW, p.PH + 30);
      // the machine, a little behind (it moves less than the floor: it is far down)
      const px = -(ox - (p.X0 + p.PW / 2 - LW / 2)) * 0.12, py = -(oy - (p.Y0 + p.PH / 2 - LH / 2)) * 0.12;
      for (const c of p.chains) {
        const x = Math.round(c.x - ox + px * 0.5), off = (t * c.sp + c.ph * 20) % 6;
        for (let y = sy - 6 + off; y < sy + p.PH + 30; y += 6) { ctx.fillStyle = css(BR[1]); ctx.fillRect(x - 1, Math.round(y), 3, 4); ctx.fillStyle = css(BR[3]); ctx.fillRect(x - 1, Math.round(y), 1, 3); ctx.fillStyle = css(O[0]); ctx.fillRect(x, Math.round(y + 1), 1, 2); }
      }
      for (const g of p.gears) drawGear(ctx, g.x - ox + px, g.y - oy + py, g.r, g.teeth, 6, t, g.sp, g.dark);
      ctx.fillStyle = "rgba(24,12,12,0.42)"; ctx.fillRect(Math.round(sx), Math.round(sy), p.PW, p.PH + 30);          // (far down: in the murk)
      // the glow of the fires coming up, and sparks rising in it
      ctx.globalAlpha = 0.35 + 0.08 * Math.sin(t * 2.3 + p.X0); const g2 = ctx.createLinearGradient(0, sy + p.PH * 0.4, 0, sy + p.PH + 30); g2.addColorStop(0, "rgba(255,120,40,0)"); g2.addColorStop(1, "rgba(255,120,40,0.9)"); ctx.fillStyle = g2; ctx.fillRect(Math.round(sx), Math.round(sy), p.PW, p.PH + 30); ctx.globalAlpha = 1;
      for (let k = 0; k < 10; k++) { const ph = (t * 0.25 + H2(k, p.X0, 3)) % 1, x = sx + H2(k, p.Y0, 5) * p.PW + Math.sin(t * 2 + k) * 4, y = sy + p.PH + 20 - ph * (p.PH + 10); ctx.fillStyle = css(ph < 0.5 ? FI[3] : FI[2]); ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
      ctx.restore();
    }
  };

  // ---- cords of charms
  R3.drawCharms = (ctx, rp, ox, oy, t, LW, LH) => {
    const [x0, y0, x1, y1] = rp, X0 = x0 * T - ox, Y0 = y0 * T - oy, X1 = x1 * T - ox, Y1 = y1 * T - oy;
    if (Math.max(X0, X1) < -30 || Math.min(X0, X1) > LW + 30 || Math.max(Y0, Y1) < -60 || Math.min(Y0, Y1) > LH + 60) return;
    const KO = PAL.R.koa, BO = PAL.R.bone, KP = PAL.R.kapa, O = PAL.R.obsidian, n = Math.ceil(Math.hypot(X1 - X0, Y1 - Y0) / 3), lift = 34;
    for (let k = 0; k <= n; k++) {
      const u = k / n, x = Math.round(X0 + (X1 - X0) * u), y = Math.round(Y0 + (Y1 - Y0) * u - lift + Math.sin(u * Math.PI) * 10);
      ctx.fillStyle = css(k % 3 ? KO[1] : KO[3]); ctx.fillRect(x, y, 2, 1);
      if (k % 4 !== 2 || k < 1 || k >= n) continue;
      // a charm on a short string: a finger bone, a cowrie, a tooth; every fifth a tiny skull. They turn slowly
      const sw = Math.sin(t * 0.9 + k * 1.7) * 1.5, len = 5 + (k * 7) % 5, cx = Math.round(x + sw), cy = y + len, kind = (k >> 2) % 5;
      ctx.fillStyle = css(KO[1]); for (let j = 1; j < len; j++) ctx.fillRect(Math.round(x + (sw * j) / len), y + j, 1, 1);
      if (kind === 4) { ctx.fillStyle = css(PAL.INK); ctx.fillRect(cx - 3, cy - 1, 7, 7); ctx.fillStyle = css(BO[4]); ctx.fillRect(cx - 2, cy, 5, 4); ctx.fillStyle = css(BO[5]); ctx.fillRect(cx - 2, cy, 2, 2); ctx.fillStyle = css(O[0]); ctx.fillRect(cx - 1, cy + 1, 1, 1); ctx.fillRect(cx + 1, cy + 1, 1, 1); ctx.fillStyle = css(BO[3]); ctx.fillRect(cx - 1, cy + 4, 3, 1); }
      else if (kind === 1) { ctx.fillStyle = css(PAL.INK); ctx.fillRect(cx - 2, cy - 1, 5, 6); ctx.fillStyle = css(KP[3]); ctx.fillRect(cx - 1, cy, 3, 4); ctx.fillStyle = css(BO[2]); ctx.fillRect(cx, cy + 1, 1, 2); }
      else if (kind === 2) { ctx.fillStyle = css(PAL.INK); ctx.fillRect(cx - 1, cy - 1, 3, 7); ctx.fillStyle = css(BO[4]); ctx.fillRect(cx, cy, 1, 5); ctx.fillStyle = css(BO[5]); ctx.fillRect(cx, cy, 1, 1); }
      else { ctx.fillStyle = css(PAL.INK); ctx.fillRect(cx - 1, cy - 1, 4, 5); ctx.fillStyle = css(kind === 3 ? KP[2] : BO[3]); ctx.fillRect(cx, cy, 2, 3); }
    }
  };

  // ---- props
  const PR = Level.PROPS, artCache = new Map();
  const cached = (key, fn) => { let a = artCache.get(key); if (!a) { a = fn(); artCache.set(key, a); } return a; };
  // kukui lamps: little bowls of carved stone, kukui oil, a wick each; flames that lean and gutter
  function makeLamps(seed) {
    const P = painter(28, 14), S = P8("ruin"), r = K.rng(seed), spots = [];
    for (let k = 0; k < 3; k++) {
      const cx = 5 + k * 9 + ((r() * 2) | 0), cy = 9 - (k === 1 ? 2 : 0), w = k === 1 ? 4 : 3;
      for (let y = 0; y < 4; y++) for (let x = -w; x <= w; x++) { if (Math.abs(x) > w - (y > 2 ? 1 : 0)) continue; P.set(cx + x, cy + y, y === 0 ? (Math.abs(x) < w ? P8("sun")[2] : S[5]) : x < 0 ? S[4] : S[2]); }
      spots.push([cx, cy - 1]);
    }
    return { img: P.done(true), spots };
  }
  PR.candles = (p, L, o, x, y) => {
    const A = cached("lamps" + ((x * 3 + y) % 3 | 0), () => makeLamps((x * 3 + y) % 3 | 0)), F = PAL.R.fire;
    o.draw = (ctx, ox, oy, t) => {
      const X = Math.round(x - 14 - ox), Y = Math.round(y - 12 - oy); ctx.drawImage(A.img, X, Y);
      for (const [sx, sy] of A.spots) {
        const fl = Math.sin(t * 13 + sx * 1.7) + Math.sin(t * 7.3 + sx), h = 4 + (fl > 0.6 ? 1 : 0), lean = Math.round(Math.sin(t * 2 + sx) * 0.7);
        ctx.fillStyle = css(F[2]); ctx.fillRect(X + sx - 1, Y + sy - h + 2, 3, h - 1);
        ctx.fillStyle = css(F[3]); ctx.fillRect(X + sx + lean * 0, Y + sy - h + 1, 1, h - 1); ctx.fillRect(X + sx - 1, Y + sy - 1, 3, 1);
        ctx.fillStyle = css(F[4]); ctx.fillRect(X + sx + lean, Y + sy - h, 1, 2);
      }
    };
    o.glow = { r: 40, col: "255,170,90", a: 0.35 };
  };
  // a counterweight: a squared stone, banded in brass, rising and falling slowly on its chain
  function makeWeight() {
    const P = painter(22, 26), S = P8("ruin"), BR = P8("brass");
    for (let y = 4; y < 26; y++) for (let x = 1; x < 21; x++) P.set(x, y, y === 4 ? S[5] : x < 4 ? S[4] : x > 17 ? S[2] : (y % 7 === 0 ? S[2] : S[3]));
    for (const by of [8, 20]) for (let x = 0; x < 22; x++) { P.set(x, by, BR[4]); P.set(x, by + 1, BR[2]); }
    for (let y = 0; y < 5; y++) { P.set(10, y, BR[3]); P.set(11, y, BR[2]); }
    return P.done(true);
  }
  PR.counterweight = (p, L, o, x, y) => {
    const img = cached("weight", makeWeight), ph = p.ph || 0, BR = PAL.R.brass;
    o.draw = (ctx, ox, oy, t) => {
      const lift = Math.round((Math.sin(t * 0.45 + ph) * 0.5 + 0.5) * 22), X = Math.round(x - 11 - ox), Y = Math.round(y - 26 - lift - oy);
      for (let cy = Y - 90; cy < Y + 2; cy += 4) { const off = ((cy + lift) & 3) === 0; ctx.fillStyle = css(BR[1]); ctx.fillRect(X + 9, cy, 4, 3); ctx.fillStyle = css(off ? BR[4] : BR[3]); ctx.fillRect(X + 10, cy, 2, 2); }
      ctx.fillStyle = "rgba(10,12,16,0.28)"; ctx.beginPath(); ctx.ellipse(Math.round(x - ox), Math.round(y - oy), 10 - lift * 0.15, 3, 0, 0, TAU); ctx.fill();
      ctx.drawImage(img, X, Y);
    };
    o.solids = [[x - 10, y - 4, x + 10, y + 1]];
  };
  // a gear post: a stone pier, a brass gear turning flat on its top, a smaller one meshing beside it
  function makePier() {
    const P = painter(20, 40), S = P8("ruin");
    for (let y = 6; y < 40; y++) for (let x = 2; x < 18; x++) P.set(x, y, y < 9 ? S[5] : x < 5 ? S[4] : x > 15 ? S[1] : (y % 9 === 0 ? S[2] : S[3]));
    return P.done(true);
  }
  PR.gearpost = (p, L, o, x, y) => {
    const img = cached("pier", makePier);
    o.draw = (ctx, ox, oy, t) => {
      const X = Math.round(x - 10 - ox), Y = Math.round(y - 40 - oy);
      ctx.drawImage(img, X, Y);
      drawGear(ctx, X + 10, Y + 4, 11, 10, 5, t, 0.9, false);
      drawGear(ctx, X + 21, Y - 2, 5, 6, 3, t, -1.8, true);
    };
    o.solids = [[x - 9, y - 6, x + 9, y + 1]];
  };
  // the sorcerer's idol: a kiʻi bound in black kapa and cord, a skull lashed over its face, its eyes lit
  function makeIdol() {
    const P = painter(26, 50), O = P8("obsidian"), BO = P8("bone"), KO = P8("koa"), KP = P8("kapa"), S = P8("ruin");
    for (let y = 44; y < 50; y++) for (let x = 2; x < 24; x++) P.set(x, y, y === 44 ? S[5] : S[2]);
    for (let y = 8; y < 44; y++) { const w = y < 20 ? 7 : 8 - Math.abs(y - 32) * 0.08; for (let x = -Math.round(w); x <= Math.round(w); x++) P.set(13 + x, y, (y + Math.abs(x) * 2) % 6 === 0 ? KO[1] : x < -3 ? O[3] : x > 4 ? O[1] : O[2]); }
    for (let y = 22; y < 42; y += 4) for (let x = -8; x <= 8; x++) P.set(13 + x, y + Math.round(x * 0.25), KO[2]);        // the cords wound round it
    for (let y = 9; y < 20; y++) for (let x = -5; x <= 5; x++) { if (x * x + (y - 14) * (y - 14) * 1.2 > 30) continue; P.set(13 + x, y, x < -2 && y < 13 ? BO[5] : y > 17 ? BO[2] : BO[4]); }   // the skull
    P.set(11, 14, O[0]); P.set(10, 14, O[0]); P.set(15, 14, O[0]); P.set(16, 14, O[0]); P.set(13, 16, O[1]); for (let x = 10; x <= 16; x++) P.set(x, 18, x & 1 ? O[1] : BO[3]);
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.3; for (let r = 7; r < 13; r++) P.set(13 + Math.cos(a) * r, 13 + Math.sin(a) * r * 0.9, r > 11 ? KP[3] : O[1]); }   // a fan of black feathers behind
    return P.done(true);
  }
  PR.idol = (p, L, o, x, y) => {
    const img = cached("idol", makeIdol), V = PAL.R.bio_violet;
    o.draw = (ctx, ox, oy, t) => { const X = Math.round(x - 13 - ox), Y = Math.round(y - 48 - oy); ctx.drawImage(img, X, Y); const on = Math.sin(t * 1.3 + x) > -0.3; ctx.fillStyle = css(on ? V[6] : V[4]); ctx.fillRect(X + 10, Y + 14, 2, 1); ctx.fillRect(X + 15, Y + 14, 2, 1); };
    o.solids = [[x - 10, y - 5, x + 10, y + 1]];
    o.glow = { r: 30, col: "190,140,255", a: 0.25 };
  };
  // the cage hanging in the throne room: koa poles lashed with cord, on a chain from the dark above. Inside
  // (until you beat the sorcerer) the one he keeps, hunched with his knees up; then its door hangs open
  function makeCage(open) {
    const P = painter(30, 42), KO = P8("koa"), BR = P8("brass"), LH = P8("lauhala");
    for (let y = 4; y < 40; y++) for (let x = 2; x < 28; x++) {
      const bar = (x - 2) % 5 === 0 || x === 27, ring = y === 4 || y === 5 || y === 39 || y === 22;
      if (open && x > 13 && x < 27 && y > 6 && y < 38 && !ring) continue;
      if (ring) P.set(x, y, y === 4 ? KO[4] : KO[2]); else if (bar) P.set(x, y, x < 10 ? KO[4] : KO[3]);
      if (bar && y % 6 === 0) P.set(x, y, LH[3]);
    }
    if (open) for (let y = 7; y < 37; y++) P.set(28 + Math.round((y - 7) * 0.08), y, (y % 6 ? KO[3] : LH[3]));   // the door, swung out
    for (let y = 0; y < 4; y++) { P.set(14, y, BR[3]); P.set(15, y, BR[2]); }
    return P.done(true);
  }
  PR.cage = (p, L, o, x, y) => {
    o.draw = (ctx, ox, oy, t) => {
      const who = p.who || "tinker", freed = window.Gear && Gear.rescued && Gear.rescued(who), img = cached("cage" + (freed ? 1 : 0), () => makeCage(freed)), sw = Math.round(Math.sin(t * 0.7) * 1.2);
      const X = Math.round(x - 15 - ox) + sw, Y = Math.round(y - 58 - oy), BR = PAL.R.brass;
      for (let cy = Y - 100; cy < Y + 2; cy += 4) { ctx.fillStyle = css(BR[1]); ctx.fillRect(X + 13, cy, 4, 3); ctx.fillStyle = css(BR[3]); ctx.fillRect(X + 14, cy, 2, 2); }
      ctx.fillStyle = "rgba(10,12,16,0.25)"; ctx.beginPath(); ctx.ellipse(Math.round(x - ox), Math.round(y - oy), 12, 3, 0, 0, TAU); ctx.fill();
      if (!freed && R3.drawPrisoner) R3.drawPrisoner(ctx, X + 15, Y + 38, t, who);
      ctx.drawImage(img, X, Y);
    };
  };

  // ---- the dial: the floor of the throne room is the machine's face. A brass sun at the middle; a ring of
  // dark basalt; the hours, twelve brass lines across slabs of stone with a glyph in each; a brass band; and
  // round the outside the thirty nights of the Hawaiian moon (Hilo to Muku), each a disc of stone lit as
  // much as its moon is full
  R3.heartSun = (def, x, y) => {
    const S = P8("ruin"), BR = P8("brass"), O = P8("obsidian"), KP = P8("kapa"), cx = def.sun.x * T, cy = def.sun.y * T, dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), lt = (-dx - dy) / Math.max(1, r);
    if (r < 26) {
      if (r < 4) return BR[6];
      if (r < 12) return r > 10.5 ? BR[1] : BR[lt > 0.3 ? 5 : 4];
      const ray = Math.abs(((a / TAU * 16) % 1 + 1) % 1 - 0.5) * 2;                        // sixteen rays
      return ray < (26 - r) / 14 ? BR[lt > 0 ? 4 : 3] : O[1];
    }
    if (r < 34) return r < 27 || r > 33 ? BR[2] : S[1];
    if (r < 120) {
      const hour = Math.round(a / (TAU / 12)), off = (a - hour * (TAU / 12)) * r;
      if (Math.abs(off) < 1.2) return BR[r % 6 < 1 ? 2 : 4];                                 // the hour lines
      const sector = Math.floor(((a / TAU) * 12 + 12) % 12), tone = H2(sector, Math.floor(r / 43), 5);
      let c = S[2 + (tone > 0.6 ? 1 : 0)];
      if (Math.abs(r - 77) < 0.6) c = S[1];                                                    // a joint across the slabs
      // the glyph of each hour: a little figure cut in the stone (a sun, a wave, a man, a bird...), at r 96
      const mid = (hour + 0.5) * (TAU / 12), gx = Math.cos(mid) * 98, gy = Math.sin(mid) * 98, lx = dx - gx, ly = dy - gy;
      if (Math.abs(lx) < 6 && Math.abs(ly) < 6) {
        const k = ((sector % 4) + 4) % 4, on = k === 0 ? Math.abs(Math.hypot(lx, ly) - 4) < 0.8 : k === 1 ? Math.abs(ly - Math.sin(lx * 0.9) * 2) < 0.8 : k === 2 ? (Math.abs(lx) < 0.8 && ly > -4) || Math.abs(ly + 1 + Math.abs(lx) * 0.6) < 0.7 : Math.abs(ly - Math.abs(lx) * 0.7 + 2) < 0.8;
        if (on) return KP[1];
      }
      if (H2(x >> 1, y >> 1, 77) > 0.985) c = S[1];
      return lt > 0.6 && r > 116 ? S[4] : c;
    }
    if (r < 127) return r < 121 || r > 126 ? BR[1] : BR[lt > 0.2 ? 5 : 3];
    if (r < 176) {
      // the moon ring: thirty discs, waxing then waning
      const n = 30, k = Math.round(((a / TAU) * n + n) % n), ma = (k * TAU) / n, mx = Math.cos(ma) * 151, my = Math.sin(ma) * 151, lx = dx - mx, ly = dy - my, mr = Math.hypot(lx, ly);
      if (mr < 9.5) {
        if (mr > 8.5) return S[1];
        const phase = k / n, lit = Math.cos(phase * TAU), u = lx / 8.5;           // 1 at the new moon, -1 at the full
        const bright = phase < 0.5 ? u > lit : -u > lit;
        return bright ? S[5 + (mr < 4 ? 1 : 0)] : S[1];
      }
      return S[(Math.floor(a * 30 / TAU) & 1) ? 2 : 3];
    }
    if (r < 178) return BR[2];
    const sl = R3.heartSlab ? R3.heartSlab(x, y) : 0; return sl || S[1];
  };
})();
