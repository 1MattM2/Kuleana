// Cine: the cutscene engine. A cutscene is an async script that directs the camera, actors, dialogue and
// effects; the game holds still (by default) while it plays, the screen goes to letterbox, and the HUD goes.
//
//   Cine.play(async (c) => {
//     await c.bars(true);
//     c.actor("chief", { who: "chief", x: 400, y: 300, dir: "down" });
//     await c.pan(400, 300, 2);                 // the camera glides to a point (seconds)
//     await c.walk("chief", 440, 300);          // an actor walks (legs and all)
//     await c.say("chief", "Aloha...");         // a line, with portrait and name; waits for E/Space/click
//     await c.card("THE VOLCANIC HIGHLANDS", "Section one");
//     await c.bars(false);
//   });
//
// Skipping: hold Esc (or the screen) for a moment; every wait in the script then resolves at once, so the
// script still runs to its end (flags still get set, actors still end up where they belong).
// Actors are drawn in the world, y-sorted with everything else (main.js asks Cine.drawables()).
(function () {
  const Cine = (window.Cine = { active: false, freeze: false, cam: null, actors: new Map(), skipping: false, hideHud: false });
  const TAU = Math.PI * 2;
  let G = null;                    // main.js's bridge (window.__G), filled in lazily
  const g = () => G || (G = window.__G);
  let waits = [];                  // { done(), cond(dt) -> bool }
  let bars = 0, barsTo = 0, fadeA = 0, fadeTo = 0, fadeSpd = 1, fadeCol = "2,3,8", flashA = 0, flashCol = "255,255,255";
  let line = null;                 // { who, name, text, t0, done, auto }
  let card = null, caption = null, panel = null, skipHold = 0, queue = [];
  const camCur = { x: 0, y: 0, on: false };
  const fxs = new Set();
  let clock = 0;

  // ---------------------------------------------------------------- the cast: who speaks, how they look
  // name: shown on the line; draw: frames for walking actors (VILLART / NPCART / the hero); col: name colour
  Cine.CAST = {
    hero: { name: "You", col: "#ffd27a" },
    chief: { name: "Aliʻi Nohea", art: "v", col: "#f2c040" },
    builder: { name: "Pono", art: "v", col: "#e8b878" },
    keeper: { name: "Kahu Lā", art: "v", col: "#ff8a6a" },
    vendor: { name: "Makani", art: "v", col: "#7ac8ff" },
    smith: { name: "Kamaka", art: "k", col: "#ff9a5a" },
    explorer: { name: "Kawika", art: "n", npc: "kawika", col: "#b8d870" },
    medic: { name: "Lehua", art: "v", col: "#9ae07a" },
    warrior: { name: "Kekoa", art: "v", col: "#ff6a5a" },
    fisher: { name: "Nalu", art: "n", npc: "nalu", col: "#8ad8e8" },
    sorcerer: { name: "ʻAnāʻanā", col: "#c86aff" },
    ku: { name: "Kū", col: "#ff5a3a" },
    maui: { name: "Māui", col: "#5ae8ff" },
    stranger: { name: "A voice", col: "#a8a0c8" },
    narrator: { name: "", col: "#fff6dc" },
  };
  // a walking frame for a cast member: view front/back/side, leg 0..2
  Cine.frame = function (who, view, leg) {
    const C = Cine.CAST[who] || {};
    if (C.art === "v" && window.VILLART) return VILLART.frame(who, view, leg);
    if (C.art === "n" && window.NPCART) return NPCART.frame(C.npc, view, leg);
    if (C.art === "k" && window.Forge && Forge.kFrame) return Forge.kFrame(view === "back" ? "back" : view === "side" ? "side" : "front", leg);
    if (who === "hero" && g() && g().heroFrame) return g().heroFrame(view, leg);
    return null;
  };
  // a portrait: the head and shoulders of a front frame
  const portraitCache = {};
  Cine.portrait = function (who) {
    if (portraitCache[who]) return portraitCache[who];
    const C = Cine.CAST[who] || {};
    if (C.portrait) return (portraitCache[who] = C.portrait());
    const f = Cine.frame(who, "front", 0); if (!f) return null;
    const [cv, x] = K.canvas(24, 22); x.drawImage(f, 0, 0, 24, 22, 0, 0, 24, 22); return (portraitCache[who] = cv);
  };

  // ---------------------------------------------------------------- playing
  Cine.play = function (script, opts) {
    opts = opts || {};
    if (Cine.active) return new Promise((ok) => queue.push(() => Cine.play(script, opts).then(ok)));
    Cine.active = true; Cine.freeze = opts.freeze !== false; Cine.hideHud = opts.hud !== true; Cine.skipping = false; Cine.id = opts.id || null;
    camCur.on = false; skipHold = 0;
    const c = api();
    const done = () => {
      Cine.active = false; Cine.cam = null; camCur.on = false; line = null; card = null; caption = null; panel = null; barsTo = 0; fadeTo = 0; Cine.skipping = false;
      for (const [k, a] of Cine.actors) if (!a.keep) Cine.actors.delete(k);
      fxs.clear(); waits = [];
      if (opts.onEnd) opts.onEnd();
      const nx = queue.shift(); if (nx) nx();
    };
    return Promise.resolve().then(() => script(c)).catch((e) => console.error("cutscene", e)).then(done);
  };
  Cine.skip = () => { if (Cine.active) { Cine.skipping = true; for (const w of waits) w.done(); waits = []; if (line) { line.done(); line = null; } } };
  const wait = (cond) => (Cine.skipping ? Promise.resolve() : new Promise((done) => waits.push({ done, cond })));
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

  function api() {
    const c = {
      skipping: () => Cine.skipping,
      wait: (s) => { let t = 0; return wait((dt) => (t += dt) >= s); },
      bars: (on, dur) => { barsTo = on ? 1 : 0; const sp = 1 / (dur || 0.6); if (Cine.skipping) bars = barsTo; let t = 0; return wait((dt) => { t += dt * sp; return t >= 1; }); },
      fade: (to, dur, col) => { fadeTo = to; fadeSpd = 1 / Math.max(0.01, dur || 0.8); if (col) fadeCol = col; if (Cine.skipping) fadeA = to; return wait(() => Math.abs(fadeA - fadeTo) < 0.01); },
      flash: (col, a) => { flashCol = col || "255,255,255"; flashA = a || 0.9; },
      shake: (s) => { Combat.shake = Math.min(1, Combat.shake + (s || 0.4)); },
      sfx: (k) => { if (!Cine.skipping && window.Ambience && Ambience.sfx) Ambience.sfx(k); },
      // the camera: glide to a point (its centre) over dur seconds; hold it there until released
      pan: (x, y, dur) => {
        const from = camCur.on ? { x: camCur.x, y: camCur.y } : heroCam(); camCur.on = true; Cine.cam = { x, y };
        if (Cine.skipping || !dur) { camCur.x = x; camCur.y = y; return Promise.resolve(); }
        let t = 0; return wait((dt) => { t += dt / dur; const u = ease(Math.min(1, t)); camCur.x = from.x + (x - from.x) * u; camCur.y = from.y + (y - from.y) * u; return t >= 1; });
      },
      follow: (id) => { Cine.cam = { follow: id }; camCur.on = true; },
      release: (dur) => { const to = heroCam(); return c.pan(to.x, to.y, dur === undefined ? 0.8 : dur).then(() => { camCur.on = false; Cine.cam = null; }); },
      // actors
      actor: (id, o) => { let a = Cine.actors.get(id); if (!a) { a = { id, who: id, x: 0, y: 0, dir: "down", walkPh: 0, moving: false, alpha: 1, emote: null, emoteT: 0, keep: false, bob: 0 }; Cine.actors.set(id, a); } Object.assign(a, o || {}); return a; },
      remove: (id) => Cine.actors.delete(id),
      face: (id, dir) => { const a = Cine.actors.get(id); if (a) a.dir = dir; },
      walk: (id, x, y, speed) => {
        const a = Cine.actors.get(id); if (!a) return Promise.resolve();
        if (Cine.skipping) { a.x = x; a.y = y; a.moving = false; return Promise.resolve(); }
        const sp = speed || 46;
        return wait((dt) => {
          const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy);
          if (d < sp * dt + 0.5) { a.x = x; a.y = y; a.moving = false; return true; }
          a.x += (dx / d) * sp * dt; a.y += (dy / d) * sp * dt; a.moving = true; a.walkPh += sp * dt * 0.18;
          a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
          return false;
        });
      },
      emote: (id, kind, dur) => { const a = Cine.actors.get(id) || (id === "hero" ? heroActor() : null); if (a) { a.emote = kind; a.emoteT = dur || 1.6; } },
      // the hero, as an actor of the scene (moved through main.js)
      hero: (x, y, dir) => g() && g().placeHero(x, y, dir),
      heroWalk: (x, y, speed) => {
        if (!g()) return Promise.resolve();
        if (Cine.skipping) { g().placeHero(x, y); return Promise.resolve(); }
        const sp = speed || 50;
        return wait((dt) => { const P = g().player; const dx = x - P.x, dy = y - P.y, d = Math.hypot(dx, dy); if (d < sp * dt + 0.5) { g().placeHero(x, y); g().heroAnim(false); return true; } g().placeHero(P.x + (dx / d) * sp * dt, P.y + (dy / d) * sp * dt, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "side" : "left") : dy > 0 ? "down" : "up"); g().heroAnim(true, dt); return false; });
      },
      // a line of dialogue: who speaks (cast id), the words; waits for a press (or `auto` seconds)
      say: (who, text, o) => {
        o = o || {};
        if (Cine.skipping) return Promise.resolve();
        return new Promise((done) => { line = { who, name: o.name !== undefined ? o.name : (Cine.CAST[who] || {}).name !== undefined ? Cine.CAST[who].name : who, text, t0: clock, done, auto: o.auto, col: o.col || (Cine.CAST[who] || {}).col, shout: !!o.shout, whisper: !!o.whisper }; const a = Cine.actors.get(who); if (a) a.talkT = 0; });
      },
      lines: async (who, arr, o) => { for (const t of arr) await c.say(who, t, o); },
      // a title card (chapter, place) over the scene; and narration in the middle of a dark screen
      card: (title, sub, dur) => { card = { title, sub, t0: clock, dur: dur || 3.2 }; return c.wait(dur || 3.2); },
      caption: (text, dur) => { caption = { text, t0: clock, dur: dur || 4 }; if (dur === 0) return Promise.resolve(); return c.wait(dur || 4); },
      clearCaption: () => { caption = null; },
      // a storybook panel: a painted scene drawn by fn(ctx, w, h, t, u) on screen, framed in kapa
      panel: (fn, dur) => { panel = { fn, t0: clock, dur: dur || 0, out: 0 }; return dur ? c.wait(dur) : Promise.resolve(); },
      endPanel: () => { if (panel) panel.out = clock; return c.wait(0.6).then(() => { panel = null; }); },
      // an effect drawn in the world each frame until stopped: fn(ctx, ox, oy, t, g) (g: the glow layer)
      fx: (fn) => { const h = { fn, t0: clock }; fxs.add(h); return () => fxs.delete(h); },
      do: (fn) => fn(),
      scene: () => g() && g().scene(),
      goTo: (to) => g() && g().goTo(to),
      time: () => clock,
    };
    return c;
  }
  const heroCam = () => { const P = g() ? g().player : { x: 0, y: 0 }; return { x: P.x, y: P.y - 12 }; };
  const heroActor = () => (g() ? g().player : null);

  // ---------------------------------------------------------------- each frame
  Cine.update = function (dt) {
    clock += dt;
    bars += (barsTo - bars) * Math.min(1, dt * 5); if (Math.abs(bars - barsTo) < 0.004) bars = barsTo;
    if (fadeA < fadeTo) fadeA = Math.min(fadeTo, fadeA + dt * fadeSpd); else if (fadeA > fadeTo) fadeA = Math.max(fadeTo, fadeA - dt * fadeSpd);
    flashA = Math.max(0, flashA - dt * 2.4);
    for (const a of Cine.actors.values()) { if (a.emoteT > 0) a.emoteT -= dt; if (a.talkT !== undefined) a.talkT += dt; }
    const P = g() && g().player; if (P && P.emoteT > 0) P.emoteT -= dt;
    if (Cine.cam && Cine.cam.follow) { const a = Cine.actors.get(Cine.cam.follow); if (a) { camCur.x += (a.x - camCur.x) * Math.min(1, dt * 4); camCur.y += (a.y - 12 - camCur.y) * Math.min(1, dt * 4); } }
    if (!Cine.active) return;
    if (line && line.auto && clock - line.t0 > line.auto) { const d = line.done; line = null; d(); }
    // waits resolve in order of registration; a wait that completes is removed
    const keep = [];
    for (const w of waits) { if (w.cond(dt)) w.done(); else keep.push(w); }
    waits = keep;
    // hold Esc to skip
    if (Cine.skipHeld) { skipHold += dt; if (skipHold > 0.7) Cine.skip(); } else skipHold = Math.max(0, skipHold - dt * 2);
  };
  // the camera's centre while a cutscene holds it (null otherwise)
  Cine.camera = () => (camCur.on ? { x: camCur.x, y: camCur.y } : null);
  // a press: finish the line being written, or move on
  Cine.press = function () {
    if (!line) return false;
    const n = Math.floor((clock - line.t0) / 0.028); if (n < line.text.length) { line.t0 = clock - line.text.length * 0.028 - 0.01; return true; }
    const d = line.done; line = null; d(); return true;
  };

  // ---------------------------------------------------------------- drawing (world)
  const DIR = { down: "front", up: "back", left: "side", right: "side", side: "side" };
  const flipCache = new Map();
  const flipped = (cv) => { let f = flipCache.get(cv); if (!f) { f = K.flipped(cv); flipCache.set(cv, f); } return f; };
  Cine.drawActor = function (ctx, a, ox, oy, t) {
    if (a.hidden) return;
    const x = Math.round(a.x - ox), y = Math.round(a.y - oy);
    if (a.draw) { a.draw(ctx, x, y, t, a); drawEmote(ctx, x, y - (a.h || 34), a, t); return; }
    const view = DIR[a.dir] || "front", leg = a.moving ? 1 + (Math.floor(a.walkPh) % 2) : 0;
    let f = Cine.frame(a.who, view, leg); if (!f) return;
    if (a.dir === "left") f = flipped(f);
    const bob = !a.moving && Math.sin(t * 2.2 + a.x * 0.1) > 0.4 ? 0 : 0;
    ctx.globalAlpha = a.alpha;
    if (window.Props) Props.drawShadow(ctx, x, y, 7, 2, 0.3 * a.alpha);
    ctx.drawImage(f, x - 12, y - 31 + bob);
    ctx.globalAlpha = 1;
    drawEmote(ctx, x, y - 38, a, t);
  };
  Cine.drawEmoteAt = (ctx, x, y, a, t) => drawEmote(ctx, x, y, a, t);
  // an emote over a head: ! ? ... a heart, a sweat drop, a puff of anger, music
  function drawEmote(ctx, x, y, a, t) {
    if (!a || !a.emote || !(a.emoteT > 0)) return;
    const k = a.emote, pop = Math.min(1, (1.6 - a.emoteT) * 6 + 0.3), by = Math.round(y - 4 - (1 - Math.min(1, pop)) * 4);
    ctx.fillStyle = "#1a1220"; ctx.fillRect(x - 6, by - 9, 13, 11); ctx.fillRect(x - 1, by + 2, 3, 2);
    ctx.fillStyle = "#fff6dc"; ctx.fillRect(x - 5, by - 8, 11, 9); ctx.fillRect(x, by + 1, 1, 2);
    const P = (rows, col) => { ctx.fillStyle = col; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === "#") ctx.fillRect(x - 3 + i, by - 7 + j, 1, 1); }); };
    if (k === "!") P(["..#..", "..#..", "..#..", "..#..", ".....", "..#.."], "#d8402c");
    else if (k === "?") P([".###.", "#...#", "...#.", "..#..", ".....", "..#.."], "#3a6ab0");
    else if (k === "...") P([".....", ".....", ".....", ".....", ".....", "#.#.#"], "#3a2630");
    else if (k === "heart") P([".#.#.", "#####", "#####", ".###.", "..#..", "....."], "#e0405a");
    else if (k === "sweat") P(["...#.", "..##.", ".###.", ".###.", "..#..", "....."], "#4aa0e0");
    else if (k === "anger") P(["#.#.#", ".#.#.", "#...#", ".#.#.", "#.#.#", "....."], "#d8402c");
    else if (k === "note") P(["..##.", "..#.#", "..#..", ".##..", "###..", "....."], "#3a2630");
    else if (k === "tear") P([".....", "..#..", ".###.", ".###.", "..#..", "....."], "#4aa0e0");
  }
  // what the world should draw (y-sorted) in this scene
  Cine.drawables = function (scene) {
    const out = [];
    for (const a of Cine.actors.values()) if (!a.scene || a.scene === scene) out.push({ x: a.x, y: a.y, cine: a, draw: (ctx, ox, oy, t) => Cine.drawActor(ctx, a, ox, oy, t) });
    return out;
  };
  Cine.drawFx = function (ctx, ox, oy, t, gl) { for (const h of fxs) h.fn(ctx, ox, oy, t, gl, clock - h.t0); };

  // ---------------------------------------------------------------- drawing (screen)
  // sctx is the screen (device pixels), u the scale, VW/VH the game resolution
  Cine.drawOverlay = function (s, VW, VH, u, t) {
    const bh = Math.round(VH * 0.12 * bars);
    if (bh > 0) { s.fillStyle = "#000"; s.fillRect(0, 0, VW * u, bh * u); s.fillRect(0, (VH - bh) * u, VW * u, bh * u + u); }
    if (fadeA > 0) { s.fillStyle = `rgba(${fadeCol},${Math.min(1, fadeA)})`; s.fillRect(0, 0, VW * u, VH * u); }
    if (panel) drawPanel(s, VW, VH, u, t);
    if (flashA > 0) { s.fillStyle = `rgba(${flashCol},${flashA})`; s.fillRect(0, 0, VW * u, VH * u); }
    if (caption) drawCaption(s, VW, VH, u);
    if (card) drawCard(s, VW, VH, u);
    if (line) drawLine(s, VW, VH, u, t);
    if (Cine.active && (skipHold > 0 || clock < 2.5 + (Cine.startClock || 0))) {
      s.textBaseline = "alphabetic"; s.textAlign = "right"; s.font = `${6 * u}px 'Pixelify Sans', monospace`;
      s.fillStyle = `rgba(255,246,220,${skipHold > 0 ? 0.9 : 0.45})`; s.fillText(window.TouchPad && TouchPad.enabled ? "Hold to skip" : "Hold Esc to skip", (VW - 8) * u, (VH - 4) * u);
      if (skipHold > 0) { s.strokeStyle = "#ffd27a"; s.lineWidth = u; s.beginPath(); s.arc((VW - 64) * u, (VH - 6) * u, 3 * u, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, skipHold / 0.7)); s.stroke(); }
      s.textAlign = "left";
    }
  };
  function drawLine(s, VW, VH, u, t) {
    const L = line, bh = Math.max(Math.round(VH * 0.12), 34), y0 = VH - bh, por = L.who !== "narrator" ? Cine.portrait(L.who) : null;
    // a darker band in the lower bar, the portrait framed in kapa, the name, the words written out
    s.fillStyle = "rgba(0,0,0,0.92)"; s.fillRect(0, (y0 - 6) * u, VW * u, (bh + 6) * u);
    const px = 10, py = y0 - 2;
    let tx = 14;
    if (por) {
      s.fillStyle = "#3a2618"; s.fillRect((px - 2) * u, (py - 2) * u, 34 * u, 32 * u);
      s.fillStyle = "#b07a3a"; s.fillRect((px - 1) * u, (py - 1) * u, 32 * u, 30 * u);
      s.fillStyle = "#1a1220"; s.fillRect(px * u, py * u, 30 * u, 28 * u);
      // kapa triangles along the frame's foot
      s.fillStyle = "#e8d2a0"; for (let k = 0; k < 7; k++) { s.fillRect((px + 1 + k * 4) * u, (py + 26) * u, 2 * u, u); s.fillRect((px + 2 + k * 4) * u, (py + 25) * u, u, u); }
      s.imageSmoothingEnabled = false;
      const talk = Math.floor((clock - L.t0) / 0.028) < L.text.length && Math.floor(t * 9) % 2;
      s.drawImage(por, 0, 0, 24, 22, (px + 3) * u, (py + 2 + (talk ? 1 : 0)) * u, 24 * u, 22 * u);
      tx = px + 38;
    }
    s.textBaseline = "top";
    if (L.name) { s.font = `${7 * u}px 'Pixelify Sans', monospace`; s.fillStyle = L.col || "#ffd27a"; s.fillText(L.name, tx * u, (y0 - 2) * u); }
    const n = Math.floor((clock - L.t0) / 0.028), shown = L.text.slice(0, n);
    s.font = `${(L.shout ? 9 : 8) * u}px 'Pixelify Sans', monospace`;
    s.fillStyle = L.whisper ? "#b8b0c8" : "#fff6dc";
    if (L.who === "narrator") { s.font = `italic ${8 * u}px 'Josefin Sans', 'Pixelify Sans', sans-serif`; }
    wrap(s, shown, tx * u, (y0 + 8) * u, (VW - tx - 14) * u, 10 * u, L.shout ? (Math.sin(t * 40) * 0.6) * u : 0);
    if (n >= L.text.length && Math.floor(t * 2.5) % 2 === 0 && !L.auto) { s.fillStyle = "#b07a3a"; s.fillText("▼", (VW - 12) * u, (VH - 10) * u); }
  }
  function wrap(s, text, x, y, maxW, lh, jit) {
    const words = text.split(" "); let ln = "";
    for (const w of words) { const test = ln ? ln + " " + w : w; if (s.measureText(test).width > maxW && ln) { s.fillText(ln, x + jit, y); ln = w; y += lh; } else ln = test; }
    s.fillText(ln, x + jit, y);
  }
  function drawCard(s, VW, VH, u) {
    const a0 = clock - card.t0, a = a0 < 0.8 ? a0 / 0.8 : a0 > card.dur - 0.9 ? Math.max(0, (card.dur - a0) / 0.9) : 1;
    if (a0 > card.dur) { card = null; return; }
    s.globalAlpha = a; s.textAlign = "center"; s.textBaseline = "alphabetic";
    const cy = VH * 0.42;
    // a band of kapa across the screen behind the words
    s.fillStyle = "rgba(10,6,12,0.55)"; s.fillRect(0, (cy - 26) * u, VW * u, 44 * u);
    s.fillStyle = "rgba(232,210,160,0.7)"; for (let x = 0; x < VW; x += 6) { s.fillRect(x * u, (cy - 26) * u, 3 * u, u); s.fillRect((x + 1) * u, (cy - 25) * u, u, u); s.fillRect(x * u, (cy + 17) * u, 3 * u, u); s.fillRect((x + 1) * u, (cy + 16) * u, u, u); }
    const grow = 1 + 0.03 * Math.min(1, a0 / card.dur);
    s.font = `${Math.round(20 * grow) * u}px 'Marcellus SC', 'Pixelify Sans', serif`;
    s.fillStyle = "#120c16"; s.fillText(card.title, (VW / 2) * u + 2 * u, cy * u + 2 * u);
    s.fillStyle = "#ffe08a"; s.fillText(card.title, (VW / 2) * u, cy * u);
    if (card.sub) { s.font = `italic ${8 * u}px 'Josefin Sans', 'Pixelify Sans', sans-serif`; s.fillStyle = "#fff6dc"; s.fillText(card.sub, (VW / 2) * u, (cy + 12) * u); }
    s.textAlign = "left"; s.globalAlpha = 1;
  }
  function drawCaption(s, VW, VH, u) {
    const a0 = clock - caption.t0, a = Math.min(1, a0 / 0.9) * (caption.dur && a0 > caption.dur - 0.8 ? Math.max(0, (caption.dur - a0) / 0.8) : 1);
    if (caption.dur && a0 > caption.dur) { caption = null; return; }
    s.globalAlpha = a; s.textAlign = "center"; s.textBaseline = "middle";
    s.font = `italic ${9 * u}px 'Josefin Sans', 'Pixelify Sans', sans-serif`;
    const lines = caption.text.split("\n"), y0 = VH * (panel ? 0.86 : 0.5) - (lines.length - 1) * 7;
    lines.forEach((ln, i) => { s.fillStyle = "#000"; s.fillText(ln, (VW / 2) * u + u, (y0 + i * 14) * u + u); s.fillStyle = "#f6ead0"; s.fillText(ln, (VW / 2) * u, (y0 + i * 14) * u); });
    s.textAlign = "left"; s.globalAlpha = 1;
  }
  // a storybook panel: a painted picture in a kapa frame, eased in, drifting slowly (a Ken Burns push)
  let panelCv = null, panelCx = null;
  function drawPanel(s, VW, VH, u, t) {
    const age = clock - panel.t0, out = panel.out ? Math.max(0, 1 - (clock - panel.out) / 0.6) : 1, a = Math.min(1, age / 0.8) * out;
    const w = Math.min(VW - 40, 340), h = Math.min(VH - 80, 170), x0 = Math.round((VW - w) / 2), y0 = Math.round(VH * 0.38 - h / 2);
    if (!panelCv || panelCv.width !== w || panelCv.height !== h) [panelCv, panelCx] = K.canvas(w, h);
    panelCx.clearRect(0, 0, w, h); panel.fn(panelCx, w, h, age, 1);
    s.globalAlpha = a; s.fillStyle = "#000"; s.fillRect(0, 0, VW * u, VH * u);
    // the frame: dark wood, a kapa border of niho triangles
    s.fillStyle = "#2a1a10"; s.fillRect((x0 - 6) * u, (y0 - 6) * u, (w + 12) * u, (h + 12) * u);
    s.fillStyle = "#c89a5a"; s.fillRect((x0 - 4) * u, (y0 - 4) * u, (w + 8) * u, (h + 8) * u);
    s.fillStyle = "#3a2214"; for (let k = 0; k < w + 8; k += 6) { s.fillRect((x0 - 4 + k) * u, (y0 - 4) * u, 3 * u, 2 * u); s.fillRect((x0 - 3 + k) * u, (y0 - 2) * u, u, u); s.fillRect((x0 - 4 + k) * u, (y0 + h + 2) * u, 3 * u, 2 * u); s.fillRect((x0 - 3 + k) * u, (y0 + h + 1) * u, u, u); }
    s.imageSmoothingEnabled = false; s.drawImage(panelCv, x0 * u, y0 * u, w * u, h * u);
    s.globalAlpha = 1;
  }
  Cine.barsOn = () => bars;
  Cine.dimmed = () => fadeA;
})();
