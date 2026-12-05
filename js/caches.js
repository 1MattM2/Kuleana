// Material caches: what Pono builds with, found lying in the lands. Each land scatters a few (new ones every
// visit): bundles of driftwood, sheaves of pili thatch, coils of olonā rope, dressed stones, a red log of koa
// heartwood, chips of obsidian; which ones depends on the land (the highlands' wood and thatch, the reef's rope,
// the ruins' stone and koa, the deep's and the mountain's stone and obsidian). Walk over one to take it.
(function () {
  const C = (window.Caches = { list: [] });
  const T = 32, TAU = Math.PI * 2;
  const BY_ZONE = { 1: ["wood", "thatch", "rope", "wood"], 2: ["rope", "wood", "thatch", "rope"], 3: ["stone", "koa", "stone", "wood"], 4: ["stone", "obsidian", "stone", "rope"], 5: ["obsidian", "stone", "obsidian", "koa"] };
  C.place = function (L) {
    C.list = [];
    const def = L.def; if (!def || def.dojo || L.name === "sanctum" || !def.zone || def.zone > 5) return;
    const kinds = BY_ZONE[def.zone] || BY_ZONE[1], n = def.secret ? 3 : 5, rnd = K.rng((L.name.length * 131 + Date.now()) | 0), sp = L.spawn;
    for (let tries = 0; tries < 900 && C.list.length < n; tries++) {
      const x = 40 + rnd() * (L.W - 80), y = 40 + rnd() * (L.H - 80);
      if (!Level.walkable(x, y) || Level.waterAt(x, y) || Level.solidAt(x, y) || Math.hypot(x - sp.x, y - sp.y) < 240) continue;
      if (C.list.some((c) => Math.hypot(c.x - x, c.y - y) < 280)) continue;
      const k = def.secret ? (rnd() < 0.5 ? "koa" : "obsidian") : kinds[(rnd() * kinds.length) | 0];
      C.list.push({ x, y, k, n: k === "koa" || k === "obsidian" ? 1 : 2 + ((rnd() * 2) | 0), got: false, ph: rnd() * 6 });
    }
  };
  C.update = function (dt, t, P) {
    for (const c of C.list) if (!c.got && Math.hypot(P.x - c.x, P.y - c.y) < 18) {
      c.got = true; Gear.addMat(c.k, c.n);
      const M = window.Village && Village.MATS[c.k]; Combat.nums.push({ x: c.x, y: c.y - 30, v: `+${c.n} ${M ? M.name : c.k}`, crit: false, t0: Combat.clock, col: "#e8d2a0" });
      window.Ambience && Ambience.sfx && Ambience.sfx("pickup");
      for (let j = 0; j < 8; j++) Combat.addPart({ x: c.x, y: c.y - 6, vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 40, g: 200, life: 0.5, col: "#e8d2a0", size: 1, kind: "spark" });
    }
  };
  // how each lies on the ground: drawn small and crisp, a soft glint now and then so it can be found
  function draw(ctx, c, ox, oy, t) {
    const X = Math.round(c.x - ox), Y = Math.round(c.y - oy), px = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(X + x, Y + y, w, h); };
    ctx.fillStyle = "rgba(10,8,8,0.3)"; ctx.beginPath(); ctx.ellipse(X, Y + 1, 9, 3, 0, 0, TAU); ctx.fill();
    if (c.k === "wood") { for (let k = 0; k < 3; k++) { px(-8, -3 - k * 3, 16, 3, k % 2 ? "#7a4a24" : "#9a6434"); px(-8, -3 - k * 3, 2, 3, "#d8a868"); px(6, -3 - k * 3, 2, 3, "#c89858"); } px(-2, -10, 2, 9, "#d8c890"); }
    else if (c.k === "thatch") { for (let k = -5; k <= 5; k++) px(k, -12 + Math.abs(k) * 0.4, 1, 12 - Math.abs(k) * 0.4, k % 2 ? "#e2bc66" : "#c89a46"); px(-6, -6, 12, 2, "#7a5020"); }
    else if (c.k === "rope") { for (let a = 0; a < TAU * 2.2; a += 0.25) { const r = 3 + a * 0.9; px(Math.round(Math.cos(a) * r * 0.9) - 1, Math.round(-5 + Math.sin(a) * r * 0.5), 2, 1, (a * 4 | 0) % 2 ? "#e8d29a" : "#b0945a"); } }
    else if (c.k === "stone") { px(-8, -7, 9, 7, "#76727e"); px(-8, -7, 9, 2, "#a8a4b0"); px(0, -10, 8, 10, "#5a5660"); px(0, -10, 8, 2, "#8a8690"); px(-8, -1, 16, 1, "#3a3640"); }
    else if (c.k === "koa") { px(-9, -6, 18, 6, "#8a2a1e"); px(-9, -6, 18, 2, "#c0503a"); px(7, -6, 2, 6, "#e8a070"); for (let k = 0; k < 3; k++) px(-7 + k * 5, -4, 3, 1, "#5a1a10"); }
    else if (c.k === "obsidian") { for (const [dx, h] of [[-5, 8], [0, 11], [5, 7]]) { for (let k = 0; k < h; k++) px(dx - Math.max(0, 2 - k * 0.3) | 0, -k, Math.max(1, Math.round(4 - k * 0.35)), 1, k > h - 3 ? "#b8a8d8" : k % 3 ? "#2a2236" : "#5a4a78"); } }
    if (Math.sin(t * 2.4 + c.ph) > 0.9) px(5, -12, 1, 1, "#ffffff");
  }
  C.drawables = function (scene) { if (scene !== "level") return []; return C.list.filter((c) => !c.got).map((c) => ({ x: c.x, y: c.y, draw: (ctx, ox, oy, t) => draw(ctx, c, ox, oy, t) })); };
})();
