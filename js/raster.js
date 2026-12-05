// RS: the shared rasteriser for the remade creatures (after the lion's mane and the scorpion-man). A creature draws
// itself into its own pixel buffer, back to front, with shaded parts built from its anatomy, then the buffer goes
// onto the ground in one draw. Every part is lit from the top-left (STYLE.md) and shaded with a ramp, dithered with
// the game's 4x4 ordered matrix; nothing is a flat fill.
//   const B = RS.buf(e, "_gb", 160);        // a buffer kept on the creature (size S, centre C)
//   B.clear(); B.put(x, y, rgb); RS.seg(B, a, b, w0, w1, ramp, lit); RS.disc(...); RS.poly(...);
//   B.draw(ctx, sx, sy)                     // its centre at (sx, sy) on the screen
(function () {
  const RS = (window.RS = {});
  const BL = (x, y) => PAL.bayer(x | 0, y | 0);
  const pk = (c) => (255 << 24) | ((Math.max(0, Math.min(255, c[2])) | 0) << 16) | ((Math.max(0, Math.min(255, c[1])) | 0) << 8) | (Math.max(0, Math.min(255, c[0])) | 0);
  RS.pk = pk;
  RS.buf = function (e, key, S, H) {
    H = H || S; let B = e[key];
    if (!B || B.S !== S || B.H !== H) {
      const [cv, cx] = K.canvas(S, H), img = cx.createImageData(S, H), d = new Uint32Array(img.data.buffer);
      B = e[key] = { S, H, C: S / 2, CY: H / 2, cv, cx, img, d, fl: false,
        clear() { d.fill(0); },
        put(x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= S || y >= H || !c) return; d[y * S + x] = B.fl ? 0xffffffff : pk(c); },
        // translucent (src-over) for membranes and glass
        blend(x, y, c, a) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= S || y >= H || !c || a <= 0) return; const i = y * S + x, o = d[i], oa = (o >>> 24) / 255; if (!oa || a >= 0.99) { d[i] = B.fl ? 0xffffffff : pk(c) & 0x00ffffff | (Math.round(Math.max(a, oa) * 255) << 24); return; } const r0 = o & 255, g0 = (o >> 8) & 255, b0 = (o >> 16) & 255, na = a + oa * (1 - a); d[i] = pk([(c[0] * a + r0 * oa * (1 - a)) / na, (c[1] * a + g0 * oa * (1 - a)) / na, (c[2] * a + b0 * oa * (1 - a)) / na]) & 0x00ffffff | (Math.round(na * 255) << 24); },
        draw(ctx, sx, sy) { cx.putImageData(img, 0, 0); ctx.drawImage(cv, Math.round(sx - S / 2), Math.round(sy - H / 2)); },
      };
    }
    return B;
  };
  // pick from a ramp by a lightness value (0 dark .. 1 light), dithered
  RS.shade = (R, l, x, y, spread) => R[Math.max(0, Math.min(R.length - 1, Math.round(l * (R.length - 1) + BL(x, y) * (spread === undefined ? 0.8 : spread))))];
  // a tapered limb from a to b: lit across its width from the top-left, the edge away from the light darker
  RS.seg = function (B, a, b, w0, w1, R, lit, o) {
    o = o || {}; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, n = Math.ceil(L * 2);
    const lside = nx * -0.6 + ny * -0.8;
    for (let i = 0; i <= n; i++) {
      const f = i / n, w = w0 + (w1 - w0) * f, px = a[0] + dx * f, py = a[1] + dy * f;
      for (let q = -w; q <= w; q += 0.5) {
        const u = q / Math.max(0.5, w), l = 0.5 + (lit || 0) + u * lside * 0.45 - Math.abs(u) * 0.25 + (o.band && Math.sin(f * o.band * Math.PI * 2) > 0.85 ? -0.25 : 0);
        B.put(px + nx * q, py + ny * q, Math.abs(u) > 0.86 && o.rim !== false ? R[Math.max(0, Math.round(l * (R.length - 1)) - 2)] : RS.shade(R, l, px * 2 + q, py * 2));
      }
    }
  };
  // an ellipse shaded as a dome (lit top-left), with a darker rim
  RS.disc = function (B, p, rx, ry, R, lit, rim) {
    for (let yy = -ry; yy <= ry; yy += 0.5) for (let xx = -rx; xx <= rx; xx += 0.5) {
      const q = (xx / rx) ** 2 + (yy / ry) ** 2; if (q > 1) continue;
      const l = 0.55 + (lit || 0) - xx / rx * 0.22 - yy / ry * 0.3 - q * 0.25;
      B.put(p[0] + xx, p[1] + yy, rim && q > 0.8 ? R[Math.max(0, Math.round(l * (R.length - 1)) - 2)] : RS.shade(R, l, xx * 2 + p[0], yy * 2 + p[1]));
    }
  };
  // a filled polygon (screen points), shaded per pixel by fn(x, y) -> rgb (or null to skip)
  RS.poly = function (B, pts, fn) {
    let y0 = Infinity, y1 = -Infinity; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= y + 0.5) !== (b[1] <= y + 0.5)) xs.push(a[0] + (y + 0.5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x <= Math.floor(xs[k + 1] - 0.5); x++) { const c = fn(x, y); if (c) B.put(x, y, c); }
    }
  };
  // a line of single pixels (an outline, a crack, a vein)
  RS.line = function (B, a, b, c, alpha) { const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))) || 1; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; if (alpha !== undefined) B.blend(x, y, c, alpha); else B.put(x, y, c); } };
  // two-bone IK: from a root to a target with bones L1, L2; the joint bends toward side (+1 / -1, screen-relative to
  // the root->target direction). Returns the joint point (the target is pulled in if it's out of reach).
  RS.ik2 = function (a, b, L1, L2, side) {
    let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.001; const maxd = (L1 + L2) * 0.999; if (d > maxd) { dx *= maxd / d; dy *= maxd / d; d = maxd; }
    const ca = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), ang = Math.atan2(dy, dx) + side * Math.acos(Math.max(-1, Math.min(1, ca)));
    return [a[0] + Math.cos(ang) * L1, a[1] + Math.sin(ang) * L1];
  };
  // a walk for a biped seen from the side (3/4): where each foot is at gait phase ph (0..1), its lift
  RS.stepFoot = (ph, stride, lift) => { const s = Math.sin(ph * Math.PI * 2), c = Math.cos(ph * Math.PI * 2); return [s * stride, Math.max(0, c) * lift]; };
  // strands (hair, moss, weed, cloth tassels): verlet chains hung from moving roots, with drag, gravity, and a wind
  RS.strands = function (store, roots, n, seg, dt, o) {
    o = o || {}; const g = o.g === undefined ? 260 : o.g, drag = Math.exp(-(o.drag || 3) * dt), wind = o.wind || 0;
    while (store.length < roots.length) store.push(Array.from({ length: n }, () => ({ x: roots[store.length][0], y: roots[store.length][1], px: roots[store.length][0], py: roots[store.length][1] })));
    for (let k = 0; k < roots.length; k++) {
      const S = store[k]; S[0].x = roots[k][0]; S[0].y = roots[k][1]; S[0].px = S[0].x; S[0].py = S[0].y;
      for (let i = 1; i < n; i++) { const p = S[i], vx = (p.x - p.px) * drag, vy = (p.y - p.py) * drag; p.px = p.x; p.py = p.y; p.x += vx + wind * dt * dt * (0.5 + 0.5 * Math.sin(i + k)); p.y += vy + g * dt * dt; }
      for (let it = 0; it < 2; it++) for (let i = 1; i < n; i++) { const a = S[i - 1], b = S[i], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, k2 = seg / l; b.x = a.x + dx * k2; b.y = a.y + dy * k2; }
    }
    return store;
  };
  // ramps the remade creatures share
  RS.R = {
    basalt: [[18, 16, 20], [34, 30, 36], [54, 50, 56], [78, 74, 80], [108, 104, 108], [142, 138, 140]],
    ember: [[60, 14, 6], [140, 40, 12], [220, 96, 30], [255, 170, 70], [255, 232, 170]],
    tuff: [[40, 30, 28], [70, 54, 48], [104, 84, 72], [140, 118, 100], [176, 156, 134], [206, 190, 168]],
    scoria: [[52, 16, 12], [96, 30, 20], [140, 52, 32], [176, 82, 50], [206, 120, 80]],
    lichen: [[44, 60, 34], [74, 96, 52], [110, 132, 72]],
    bone: [[60, 50, 44], [110, 98, 86], [164, 152, 134], [208, 198, 178], [240, 234, 220]],
  };
})();
