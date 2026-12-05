// UI: one menu panel for the newer trades (Pono's projects, Lehua's brewing, Kawika's expeditions, Kekoa's
// talismans, the companions). A spec: { title, sub, tabs: [{ name, rows: () => [{ name, desc, icon, cost,
// status, dim, act }] }], note }. W/S choose, A/D change tab, E do, Esc close; on a phone, tap a row twice.
// Drawn in the island's crafted look: dark koa, a woven lauhala border, kapa triangles, parchment rows.
(function () {
  const UI = (window.UI = { open: false });
  let spec = null, tab = 0, row = 0, top = 0, msg = "", msgT = -9, hits = [], clock = 0;
  UI.show = function (s) { spec = s; UI.open = true; tab = s.tab || 0; row = 0; top = 0; msg = ""; window.Ambience && Ambience.sfx && Ambience.sfx("equip"); };
  UI.close = function () { UI.open = false; const s = spec; spec = null; if (s && s.onClose) s.onClose(); };
  UI.say = (m) => { msg = m; msgT = clock; };
  const rows = () => (spec && spec.tabs[tab] ? spec.tabs[tab].rows() : []);
  function act() {
    const r = rows()[row]; if (!r || !r.act) return;
    const out = r.act(); if (typeof out === "string") UI.say(out);
  }
  UI.key = function (code) {
    if (!spec) return;
    const n = rows().length;
    if (code === "Escape" || code === "KeyQ") UI.close();
    else if (code === "ArrowDown" || code === "KeyS") row = n ? (row + 1) % n : 0;
    else if (code === "ArrowUp" || code === "KeyW") row = n ? (row + n - 1) % n : 0;
    else if ((code === "ArrowRight" || code === "KeyD" || code === "Tab") && spec.tabs.length > 1) { tab = (tab + 1) % spec.tabs.length; row = 0; top = 0; }
    else if ((code === "ArrowLeft" || code === "KeyA") && spec.tabs.length > 1) { tab = (tab + spec.tabs.length - 1) % spec.tabs.length; row = 0; top = 0; }
    else if (code === "KeyE" || code === "Enter" || code === "KeyJ" || code === "Space") act();
  };
  UI.tap = function (e) {
    const u = UI._u || 1, gx = e.clientX / u, gy = e.clientY / u;
    for (const h of hits) if (gx > h.x && gx < h.x + h.w && gy > h.y && gy < h.y + h.h) {
      if (h.close) { UI.close(); return; }
      if (h.tab !== undefined) { tab = h.tab; row = 0; top = 0; return; }
      if (h.row !== undefined) { if (row === h.row) act(); else row = h.row; return; }
    }
  };
  const ICON = new Map();
  // a small picture for a material, a shard element, or a shell
  UI.icon = function (s, kind, k, x, y, u) {
    const key = kind + ":" + k; let c = ICON.get(key);
    if (!c) {
      if (kind === "shell") c = Gear.shellIcon(k);
      else { const [cv, cx] = K.canvas(12, 12); paintIcon(cx, kind, k); c = cv; }
      ICON.set(key, c);
    }
    s.imageSmoothingEnabled = false; s.drawImage(c, x * u, y * u, (kind === "shell" ? 12 : 12) * u, 12 * u);
  };
  function paintIcon(c, kind, k) {
    const P = (rows, pal) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch === "." || !pal[ch]) continue; c.fillStyle = pal[ch]; c.fillRect(i, j, 1, 1); } });
    if (kind === "shard") { const col = Gear.ELEMENTS[k] ? Gear.ELEMENTS[k].col : "#fff"; P(["....oo......", "...oaao.....", "..oaabao....", "..oabbbo....", ".oabbbbao...", ".oabbbbbo...", "..obbbbbo...", "..obbbbo....", "...obbo.....", "....oo......"], { o: "#1a1220", a: "#ffffff", b: col }); return; }
    const M = {
      wood: [["............", "..oooooooo..", ".obbbbbbbbo.", ".oaabaabaao.", ".oooooooooo.", ".obbbbbbbbo.", ".oaabaabaao.", ".oooooooooo.", "............"], { o: "#2a160c", a: "#c88a4a", b: "#8a5a30" }],
      stone: [["............", "....ooooo...", "...oaaaabo..", "..oaabbbbbo.", "..oabbbbbbo.", ".oabbbbbbbo.", ".obbbbbbbco.", "..occccccoo.", "...oooooo..."], { o: "#1a1820", a: "#a8a4b0", b: "#76727e", c: "#4a4652" }],
      rope: [["............", "...oooooo...", "..oabababo..", ".oab.oo.abo.", ".ob.o..o.bo.", ".oa.o..o.ao.", ".obao..oabo.", "..oabababo..", "...oooooo..."], { o: "#3a2a14", a: "#e8d29a", b: "#b0945a" }],
      thatch: [["....o..o....", "...oaoob....", "..obaabao...", "..oabaabo...", "..occccco...", "..obaabao...", "..oabaabo...", ".obaabaabo..", ".ooooooooo.."], { o: "#4a3410", a: "#f0d88a", b: "#c8a050", c: "#7a4a20" }],
      koa: [["............", "..oooooooo..", ".obbbbbbbbo.", ".oaacccaabo.", ".oacaaacabo.", ".oaacccaabo.", ".obbbbbbbbo.", "..oooooooo..", "............"], { o: "#2a0c08", a: "#c0503a", b: "#8a2a1e", c: "#e8a070" }],
      obsidian: [["............", ".....oo.....", "....oabo....", "...oabbbo...", "..oabbcbbo..", "..obbcbbbo..", "...obbbbo...", "....obbo....", ".....oo....."], { o: "#08060c", a: "#b8a8d8", b: "#2a2236", c: "#5a4a78" }],
    }[k];
    if (M) P(M[0], M[1]);
  }
  // ---------------------------------------------------------------- drawing
  UI.draw = function (s, VW, VH, u, t) {
    if (!spec) return;
    clock = t; UI._u = u; hits = [];
    const R = rows(); if (row >= R.length) row = Math.max(0, R.length - 1);
    const pw = Math.min(360, VW - 16), RH = 24, maxRows = Math.max(2, Math.floor((VH - 104) / RH)), shown = Math.min(R.length, maxRows), ph = 70 + shown * RH + (spec.tabs.length > 1 ? 12 : 0);
    const x0 = Math.round((VW - pw) / 2), y0 = Math.round((VH - ph) / 2);
    s.fillStyle = "rgba(6,4,10,0.6)"; s.fillRect(0, 0, VW * u, VH * u);
    // the panel: koa frame, a lauhala weave band, a parchment inside
    s.fillStyle = "#1a0e08"; s.fillRect((x0 - 3) * u, (y0 - 3) * u, (pw + 6) * u, (ph + 6) * u);
    s.fillStyle = "#6a4024"; s.fillRect((x0 - 2) * u, (y0 - 2) * u, (pw + 4) * u, (ph + 4) * u);
    for (let k = 0; k < pw; k += 4) { s.fillStyle = (k / 4) % 2 ? "#b88a4a" : "#8a6234"; s.fillRect((x0 + k) * u, y0 * u, 4 * u, 3 * u); s.fillRect((x0 + k) * u, (y0 + ph - 3) * u, 4 * u, 3 * u); }
    s.fillStyle = "#2a1a12"; s.fillRect(x0 * u, (y0 + 3) * u, pw * u, (ph - 6) * u);
    // title
    s.textBaseline = "top"; s.textAlign = "center";
    s.font = `${11 * u}px 'Marcellus SC', 'Pixelify Sans', serif`; s.fillStyle = "#120a06"; s.fillText(spec.title, (VW / 2 + 1) * u, (y0 + 7) * u); s.fillStyle = "#ffe08a"; s.fillText(spec.title, (VW / 2) * u, (y0 + 6) * u);
    if (spec.sub) { s.font = `${6 * u}px 'Pixelify Sans', monospace`; s.fillStyle = "#c8b494"; s.fillText(typeof spec.sub === "function" ? spec.sub() : spec.sub, (VW / 2) * u, (y0 + 21) * u); }
    // close
    s.fillStyle = "#8a4a3a"; s.fillRect((x0 + pw - 13) * u, (y0 + 6) * u, 9 * u, 9 * u); s.fillStyle = "#ffe0d0"; s.font = `${7 * u}px 'Pixelify Sans', monospace`; s.fillText("x", (x0 + pw - 8.5) * u, (y0 + 6) * u); hits.push({ x: x0 + pw - 14, y: y0 + 5, w: 11, h: 11, close: 1 });
    let y = y0 + 32;
    if (spec.tabs.length > 1) {
      const tw = Math.floor((pw - 12) / spec.tabs.length);
      spec.tabs.forEach((tb, i) => { const tx = x0 + 6 + i * tw; s.fillStyle = i === tab ? "#c89a5a" : "#4a3020"; s.fillRect(tx * u, y * u, (tw - 2) * u, 10 * u); s.fillStyle = i === tab ? "#1a0e08" : "#c8b494"; s.font = `${6 * u}px 'Pixelify Sans', monospace`; s.fillText(tb.name, (tx + tw / 2 - 1) * u, (y + 2) * u); hits.push({ x: tx, y, w: tw - 2, h: 10, tab: i }); });
      y += 13;
    }
    s.textAlign = "left";
    if (row < top) top = row; if (row >= top + maxRows) top = row - maxRows + 1;
    if (!R.length) { s.fillStyle = "#a89478"; s.font = `${7 * u}px 'Pixelify Sans', monospace`; s.fillText(spec.tabs[tab].empty || "Nothing here yet.", (x0 + 12) * u, (y + 6) * u); }
    for (let i = top; i < Math.min(R.length, top + maxRows); i++) {
      const r = R[i], sel = i === row, ry = y + (i - top) * RH;
      s.fillStyle = sel ? "#f2e2c0" : r.dim ? "#3a2c22" : "#e2d0aa"; s.fillRect((x0 + 6) * u, ry * u, (pw - 12) * u, (RH - 2) * u);
      if (sel) { s.fillStyle = "#c89a5a"; s.fillRect((x0 + 6) * u, ry * u, 2 * u, (RH - 2) * u); }
      let tx = x0 + 11;
      if (r.icon) { r.icon(s, tx, ry + 4, u); tx += 18; }
      s.font = `${7 * u}px 'Pixelify Sans', monospace`; s.fillStyle = r.dim ? "#8a7a64" : "#2a1a12"; s.fillText(r.name, tx * u, (ry + 2) * u);
      s.font = `${6 * u}px 'Pixelify Sans', monospace`; s.fillStyle = r.dim ? "#7a6a58" : "#5a4430";
      const desc = sel ? r.desc || "" : r.short || r.desc || "";
      clip(s, desc, tx * u, (ry + 12) * u, (pw - (tx - x0) - 12 - (r.cost ? r.cost.length * 22 : 0)) * u);
      // the cost: icons with counts (red where you are short)
      if (r.cost) { let cx = x0 + pw - 10 - r.cost.length * 22; for (const c of r.cost) { UI.icon(s, c.kind, c.k, cx, ry + 1, u); s.fillStyle = c.have >= c.n ? "#2a5a2a" : "#a8302a"; s.font = `${6 * u}px 'Pixelify Sans', monospace`; s.fillText(String(c.n), (cx + 13) * u, (ry + 4) * u); cx += 22; } }
      if (r.status) { s.textAlign = "right"; s.font = `${6 * u}px 'Pixelify Sans', monospace`; s.fillStyle = r.statusCol || "#2a6a2a"; s.fillText(r.status, (x0 + pw - 10) * u, (ry + 14) * u); s.textAlign = "left"; }
      hits.push({ x: x0 + 6, y: ry, w: pw - 12, h: RH - 2, row: i });
    }
    // the foot: a message, or the keys
    s.textAlign = "center"; s.font = `${6 * u}px 'Pixelify Sans', monospace`;
    const note = clock - msgT < 3 && msg ? msg : spec.note ? (typeof spec.note === "function" ? spec.note() : spec.note) : window.TouchPad && TouchPad.enabled ? "Tap twice to choose" : "W/S choose   " + (spec.tabs.length > 1 ? "A/D tab   " : "") + "E choose   Esc close";
    s.fillStyle = clock - msgT < 3 ? "#ffe08a" : "#a89478"; s.fillText(note, (VW / 2) * u, (y0 + ph - 13) * u);
    s.textAlign = "left";
  };
  function clip(s, text, x, y, w) { if (s.measureText(text).width <= w) { s.fillText(text, x, y); return; } let t = text; while (t.length > 3 && s.measureText(t + "…").width > w) t = t.slice(0, -1); s.fillText(t + "…", x, y); }
  // a cost list in the panel's form: [{kind, k, n, have}]
  UI.costOf = function (mats, shells, shards) {
    const out = [], M = Gear.mats(), S = Gear.state();
    for (const [k, n] of Object.entries(mats || {})) out.push({ kind: "mat", k, n, have: Gear.infinite ? 99 : M[k] || 0 });
    for (const [k, n] of Object.entries(shells || {})) out.push({ kind: "shell", k, n, have: Gear.infinite ? 99 : S.shells[k] || 0 });
    for (const el of shards || []) out.push({ kind: "shard", k: el, n: 1, have: Gear.infinite ? 99 : S.shards[el] || 0 });
    return out;
  };
})();
