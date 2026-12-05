// The carving in the sea cave's far corner (Lua Hōkū): a slab of the cave's own basalt, smoothed long ago and cut
// in relief. At its centre the old fire, the Plasma, a sun with rays; round it in a ring the shards it was broken
// into, each a faceted stone with a trace of its colour rubbed into the cut (ochre, charcoal, lime, ash of
// plants); and a ninth place in the ring chiselled away to raw rock, the scar still paler than the rest. Under it
// a band of carved glyphs: the prophecy. The pool's light catches its edges.
(function () {
  const M = (window.Mural = {});
  const T = 32;
  M.X = 38.6 * T; M.Y = 19.4 * T;          // the foot of the slab
  M.near = (x, y) => Math.hypot(x - M.X, y - (M.Y + 14)) < 40;
  let art = null;
  const ELS = [[242, 180, 94], [255, 138, 58], [122, 216, 96], [90, 184, 255], [168, 196, 255], [90, 242, 232], [255, 90, 106], [216, 196, 154]];
  function bake() {
    const w = 64, h = 52, [cv, c] = K.canvas(w, h), img = c.createImageData(w, h), d = img.data;
    const put = (x, y, col, a) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = a === undefined ? 255 : a; };
    const B = [[20, 22, 34], [34, 36, 52], [50, 52, 70], [70, 72, 92], [96, 100, 122]];
    // the slab: a rough-edged rectangle of smoothed basalt, darker at its foot
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const edge = Math.min(x, w - 1 - x, y, h - 1 - y) + (K.noise(x * 0.4, y * 0.4) - 0.5) * 4;
      if (edge < 0) continue;
      let k = edge < 1.5 ? 0 : 2 + (K.noise(x * 0.2 + 3, y * 0.2) > 0.55 ? 1 : 0) - (y > h - 8 ? 1 : 0);
      if (edge < 3 && x < w / 2) k = Math.min(4, k + 1);
      put(x, y, B[Math.max(0, Math.min(4, k))]);
    }
    const cx = 32, cy = 22;
    // the relief: a cut line is dark below and right, lit above and left (light from the top-left)
    const cut = (x, y) => { put(x, y, B[0]); put(x - 1, y - 1, B[4]); };
    // the Plasma: a sun of rings and rays
    for (let a = 0; a < Math.PI * 2; a += 0.08) { cut(Math.round(cx + Math.cos(a) * 6), Math.round(cy + Math.sin(a) * 6)); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; for (let r = 8; r < 11; r++) cut(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)); }
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y < 14) put(cx + x, cy + y, x + y < 0 ? [228, 226, 210] : [186, 184, 170]);
    // the ring of shards: eight cut and coloured; the ninth chipped out to raw stone
    for (let k = 0; k < 9; k++) {
      const a = -Math.PI / 2 + k / 9 * Math.PI * 2, sx = Math.round(cx + Math.cos(a) * 18), sy = Math.round(cy + Math.sin(a) * 15);
      if (k === 8) { for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x) + Math.abs(y) < 5 && K.hash2(x, y, 5) > 0.2) put(sx + x, sy + y, K.hash2(x, y, 6) > 0.5 ? [120, 116, 130] : [90, 88, 104]); for (let j = 0; j < 6; j++) put(sx - 3 + j, sy + 4 + (j % 2), B[1]); continue; }
      const col = ELS[k];
      for (let y = -3; y <= 3; y++) for (let x = -2; x <= 2; x++) { if (Math.abs(x) * 1.5 + Math.abs(y) > 3.6) continue; const lit = x + y < 0; put(sx + x, sy + y, lit ? [col[0] * 0.75 + 40, col[1] * 0.75 + 40, col[2] * 0.75 + 40] : [col[0] * 0.5, col[1] * 0.5, col[2] * 0.5]); }
      cut(sx + 2, sy + 3); cut(sx - 2, sy - 3);
      // a line from the shard in to the fire: they were one
      for (let r = 10; r < 15; r++) if (r % 2) put(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.85), B[1]);
    }
    // the prophecy: a band of glyphs under the ring
    for (let x = 6; x < w - 6; x++) { put(x, 41, B[1]); put(x, 49, B[1]); }
    for (let k = 0; k < 12; k++) { const gx = 8 + k * 4, s = (K.hash2(k, 1, 9) * 4) | 0; const G = [[[0, 0], [1, 1], [2, 2], [0, 2], [2, 0]], [[1, 0], [1, 1], [1, 2], [0, 1], [2, 1]], [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]], [[0, 2], [1, 1], [2, 2], [1, 0]]][s]; for (const [x, y] of G) cut(gx + x, 44 + y); }
    c.putImageData(img, 0, 0);
    return cv;
  }
  M.render = function (actx, bctx, ox, oy, t, py) {
    if (!art) art = bake();
    const X = Math.round(M.X - 32 - ox), Y = Math.round(M.Y - 52 - oy);
    const ctx = py > M.Y ? actx : bctx;
    ctx.drawImage(art, X, Y);
    // the pool's light on its edges, breathing; the chipped place catching it a little brighter
    const b = 0.5 + 0.5 * Math.sin(t * 0.9);
    ctx.fillStyle = `rgba(90,220,255,${0.08 + b * 0.08})`; ctx.fillRect(X + 2, Y + 50, 60, 2);
    if (Gear.flag("muralDue") || Gear.flag("seen_mural")) { ctx.fillStyle = `rgba(255,240,200,${0.15 + b * 0.15})`; ctx.fillRect(X + 32 + Math.round(Math.cos(-Math.PI / 2 + 8 / 9 * Math.PI * 2) * 18) - 3, Y + 22 + Math.round(Math.sin(-Math.PI / 2 + 8 / 9 * Math.PI * 2) * 15) - 3, 7, 7); }
  };
})();
