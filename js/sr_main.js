// Nā Ala Kai (the Sea Roads): the mode's frame loop, input gates, saves and co-op dispatch. Design: docs/SEA_ROADS.md.
//
// The mode runs inside the island's one requestAnimationFrame: main.js's frame() hands every frame to SR.frame()
// while SR.active (and every key, pointer press, wheel turn and co-op message to SR), so the island waits untouched
// underneath. It is entered from the title (Title > Sea Roads > a slot) with SR.enter(slot) and left with SR.exit(),
// never through goTo. Saves are separate: "kuleana.sea.1..3" (Title.storeFor), and Game.save does nothing meanwhile.
//
// Everything else is a module that registers itself (each its own js/sr_*.js, loaded after this file):
//   SR.register("boat", { order: 40, init(SR, saved) {}, update(dt, SR) {}, draw(g, SR) {}, ui(g, SR) {}, hud(s, u, SR) {},
//                key(code, down, repeat, SR) { return true to consume }, pointer(type, p, e, SR) { ... }, wheel(e, SR) {},
//                net(m, from, SR) {}, connect(slot, SR) {}, disconnect(was, slot, SR) {}, roster(slots, SR) {}, audio(t, H, SR) {},
//                save(SR) { return blob }, exit(SR) {}, resize(VW, VH, SR) {},
//                release(SR) {} (the keys were all let go: the menu opened, the window lost focus; drop anything held) })
// update/draw/ui/hud run in ascending order; key/pointer/wheel go top-down (highest order first) until one returns
// true. Every hook is optional, and an error in one is logged once and skipped (the mode keeps running).
//
// Built host-authoritative: SR.isHost() is true solo and on the host. The host owns srClock and sends it at 1 Hz; a
// guest follows it. All co-op messages start with "sr" (see the bible, "Multiplayer").
(function () {
  const PROTO = 1, MODE = "sea";
  const TOUCH = !!(window.TouchPad && TouchPad.enabled);
  const SR = (window.SR = {
    active: false, PROTO, MODE, TOUCH,
    slot: 0, seed: 0, data: null, place: "Kuleana Waters",
    mods: [], byName: {},
    clock: null,              // SRTime.clock(): SR.clock.t is srClock (seconds), the one clock everything reads
    env: null,                // SRTime.at(srClock, seed), refreshed every frame: phase, light, warmth, tide, moon, season, wind
    time: 0,                  // real seconds since entering (for animation; runs while paused)
    play: 0,                  // play seconds in this save
    paused: false,            // solo with the menu open (or the phone upright): the world holds still this frame
    pause: { building: false, qte: false, allDocked: false },   // clock rules other modules switch on and off
    keys: {}, pressed: {}, released: {},                        // held keys; pressed/released: this frame only
    cam: { x: 0, y: 0 },      // world position (game px, fractional) of the view's top-left; the camera module sets it
    listener: { x: 0, y: 0 }, // where the ears are (world px) for Ambience
    mix: {},                  // the sea's sound this frame (Ambience.srMix): wind, windHz, surf, wash, lap, deep (0..1)
    showClock: true,          // the small greybox clock in the corner
    VW: 480, VH: 270, SCALE: 3, dpr: 1, minText: 0,
    G: null, g: null,         // the world layer (VW+1 x VH+1 game px): drawn at floor(cam), shifted by the fraction
    U: null, ug: null,        // the screen-fixed pixel layer (VW x VH)
    net: { helloed: {}, hostHello: false, hostAway: false, solo: null, sendT: 0 },
  });

  // ---------------------------------------------------------------- modules
  const errs = new Set();
  function call(m, fn, ...a) {
    const f = m[fn]; if (!f) return undefined;
    try { return f.apply(m, a); } catch (e) { const k = m.name + "." + fn; if (!errs.has(k)) { errs.add(k); console.error("SR " + k, e); } return undefined; }
  }
  SR.register = function (name, mod) {
    mod.name = name; if (mod.order === undefined) mod.order = 100;
    const old = SR.byName[name]; if (old) SR.mods.splice(SR.mods.indexOf(old), 1);
    SR.byName[name] = mod; SR.mods.push(mod); SR.mods.sort((a, b) => a.order - b.order);
    if (SR.active) call(mod, "init", SR, SR.data && SR.data.mods ? SR.data.mods[name] : undefined);    // (registered late)
    return mod;
  };
  SR.mod = (name) => SR.byName[name] || null;
  const down = (fn, ...a) => { for (let i = SR.mods.length - 1; i >= 0; i--) if (call(SR.mods[i], fn, ...a) === true) return true; return false; };
  const each = (fn, ...a) => { for (const m of SR.mods) call(m, fn, ...a); };

  // ---------------------------------------------------------------- co-op
  const Nt = () => window.Net || null;
  SR.coop = () => { const N = Nt(); return !!(N && N.active()); };
  SR.isHost = () => { const N = Nt(); return !(N && N.isGuest()); };          // solo counts: the host decides
  SR.isGuest = () => { const N = Nt(); return !!(N && N.isGuest()); };
  SR.mySlot = () => { const N = Nt(); return N && N.active() ? N.slot : 0; };
  SR.send = (m, but) => { const N = Nt(); if (N && N.active()) N.send(m, but); };
  SR.sendTo = (slot, m) => { const N = Nt(); if (N && N.isHost()) N.sendTo(slot, m); };
  const hello = () => ({ t: "srHello", mode: MODE, proto: PROTO, seed: SR.seed, c: SR.clock ? SR.clock.t : 0 });
  function mismatch(why) {
    SR.toast("CO-OP", why);
    const N = Nt(); if (N && N.active()) N.leave(true);
  }
  SR.onConnect = function (slot) {
    if (!SR.active) return;
    const N = Nt(); if (!N) return;
    if (N.isHost()) N.sendTo(slot, hello());
    else { SR.net.hostHello = false; N.send(hello()); }
    call0("connect", slot);
  };
  SR.onNet = function (m, from) {
    if (!SR.active || !m || typeof m.t !== "string") return;
    const N = Nt();
    if (m.t.slice(0, 2) !== "sr") {
      // the island's messages: the other side is playing the island, not the Sea Roads
      if (N && N.isGuest() && !SR.net.hostHello) mismatch("That game is on the island, not the Sea Roads: the modes don't match");
      return;
    }
    switch (m.t) {
      case "srHello":
        if (m.mode !== MODE || m.proto !== PROTO) {
          if (N && N.isGuest()) mismatch(m.mode !== MODE ? "The modes don't match" : "Your host's game is a different version");
          else SR.sendTo(from, { t: "srBye", why: m.mode !== MODE ? "mode" : "proto" });
          return;
        }
        SR.net.helloed[from] = true;
        if (N && N.isGuest()) {        // the host's sea: its seed and its clock, while we sail together
          SR.net.hostHello = true;
          if (!SR.net.solo) SR.net.solo = { seed: SR.seed, t: SR.clock.t };
          if (Number.isFinite(m.seed)) SR.seed = m.seed | 0;
          if (Number.isFinite(m.c)) SR.clock.set(m.c);
          SR.toast("CO-OP", "You joined the crew");
        } else SR.toast("CO-OP", "A crewmate has come aboard");
        break;
      case "srBye": mismatch(m.why === "proto" ? "Your games are different versions" : "The modes don't match"); return;
      case "srClock":      // the host's clock: small drift is eased out, a big jump is taken at once
        if (N && N.isGuest() && Number.isFinite(m.c)) { const d = m.c - SR.clock.t; if (Math.abs(d) > 2) SR.clock.set(m.c); else SR.clock.t += d * 0.5; SR.net.hostStopped = m.st || null; }
        break;
      case "srPause":      // (sent every few seconds while the host's page is hidden: it counts as the host still being there)
        SR.net.hostAway = !!m.on;
        if (N && N.isGuest() && N.conn) N.conn.seen = Date.now();
        break;
    }
    each("net", m, from, SR);
  };
  SR.onRoster = function (slots) { if (SR.active) each("roster", slots, SR); };
  SR.onDisconnect = function (was, slot) {
    if (!SR.active) return;
    if (was === "host" && slot >= 0) { delete SR.net.helloed[slot]; SR.toast("CO-OP", "A crewmate has gone ashore"); }
    else {
      SR.toast("CO-OP", "Co-op has ended");
      SR.net.helloed = {}; SR.net.hostHello = false; SR.net.hostAway = false;
      if (SR.net.solo) { SR.seed = SR.net.solo.seed; SR.clock.set(SR.net.solo.t); SR.net.solo = null; }    // back to your own sea
    }
    each("disconnect", was, slot, SR);
  };
  function call0(fn, a) { each(fn, a, SR); }
  function netTick() {
    const N = Nt(); if (!N || !N.active()) return;
    if (N.isHost() && SR.time > SR.net.sendT) { SR.net.sendT = SR.time + 1; N.send({ t: "srClock", c: Math.round(SR.clock.t * 100) / 100, st: SR.clock.stopped }); }
  }
  // the host's page hidden: rAF stops (and with it srClock's packets), so say "away" every few seconds until it comes
  // back; the guests' clocks stop and they see "Host is away" rather than the link timing out (net.js drops a host
  // that is silent for 25 s). Hidden tabs still run timers, throttled; iOS suspends them, and then the link drops.
  let awayTimer = null;
  const sendAway = () => { const N = Nt(); if (SR.active && N && N.active() && N.isHost()) N.send({ t: "srPause", on: 1 }); else stopAway(); };
  function stopAway() { if (awayTimer) { clearInterval(awayTimer); awayTimer = null; } }
  document.addEventListener("visibilitychange", () => {
    if (!SR.active) { stopAway(); return; }
    if (document.hidden) { SR.save(); releaseKeys(); }
    const N = Nt();
    if (N && N.active() && N.isHost()) {
      N.send({ t: "srPause", on: document.hidden ? 1 : 0 });
      stopAway(); if (document.hidden) awayTimer = setInterval(sendAway, 5000);
    }
  });
  addEventListener("pagehide", () => { if (SR.active) SR.save(); });
  addEventListener("blur", () => { if (SR.active) releaseKeys(); });

  // ---------------------------------------------------------------- saves
  SR.store = () => window.Title && Title.storeFor ? Title.storeFor("kuleana.sea.") : null;
  SR.load = (slot) => { const S = SR.store(); return S && slot ? S.get(slot) : null; };
  SR.snapshot = function () {
    const own = SR.net.solo;      // a guest keeps their own sea's clock and seed in their save, not the host's
    const t = own ? own.t : SR.clock.t;
    const d = { v: 1, mode: MODE, t: Date.now(), play: Math.round(SR.play), clock: Math.round(t * 100) / 100, seed: own ? own.seed : SR.seed, day: SRTime.phase(t).day, place: SR.place, mods: {} };
    for (const m of SR.mods) { if (!m.save) continue; const v = call(m, "save", SR); if (v !== undefined) d.mods[m.name] = v; }
    return d;
  };
  SR.save = function () {
    if (!SR.active || !SR.slot) return false;
    const S = SR.store(); if (!S) return false;
    const d = SR.snapshot(); SR.data = d; SR.saveT = SR.time;
    return S.set(SR.slot, d);
  };

  // the sea's own sound: Ambience calls this each frame while the mode is up; each module's audio(t, H, SR) hook gets
  // H = { ac, master, wet, beds, set(param, v, tc), keepBuild(fn) } (build long loops with keepBuild: never auto-freed)
  function audioHook(t, H) { for (const m of SR.mods) call(m, "audio", t, H, SR); }

  // ---------------------------------------------------------------- enter / exit
  SR.enter = function (slot, data) {
    if (SR.active) return;
    if (data === undefined) data = SR.load(slot);
    SR.slot = slot | 0; SR.data = data || null;
    SR.seed = data && Number.isFinite(data.seed) ? data.seed | 0 : (Math.random() * 2147483647) | 0;
    SR.clock = SRTime.clock(data && Number.isFinite(data.clock) ? data.clock : SRTime.START);
    SR.play = data ? data.play || 0 : 0; SR.time = 0; SR.saveT = 0; SR.place = (data && data.place) || "Kuleana Waters";
    SR.keys = {}; SR.pressed = {}; SR.released = {}; SR.paused = false;
    SR.pause.building = SR.pause.qte = SR.pause.allDocked = false;
    SR.net = { helloed: {}, hostHello: false, hostAway: false, solo: null, sendT: 0 };
    SR.cam.x = SR.cam.y = 0; SR.mix = {}; lastMix = null;
    toasts.length = 0; errs.clear();
    SR.active = true;
    fitView();
    if (window.Ambience) { Ambience.setScene && Ambience.setScene("sr_sea"); Ambience.srMix = SR.mix; Ambience.srHook = audioHook; }
    SR.layout("sr_sail");
    for (const m of SR.mods) call(m, "init", SR, data && data.mods ? data.mods[m.name] : undefined);
    SR.env = SRTime.at(SR.clock.t, SR.seed);
    if (!data) setTimeout(() => SR.save(), 400);         // the slot exists from the first moment
    SR.toast("NĀ ALA KAI", data ? "Welcome back to the Sea Roads" : "The Sea Roads");
    // already in co-op (hosting from the island): say hello in the new mode
    const N = Nt(); if (N && N.active()) N.send(hello());
  };
  SR.exit = function () {
    if (!SR.active) return;
    SR.save();
    each("exit", SR);
    const N = Nt(); if (N && N.active()) N.leave();     // (while still active, so the goodbye comes to SR, not the island)
    stopAway();
    SR.active = false;
    releaseKeys();
    if (window.Ambience) { Ambience.srMix = null; Ambience.srHook = null; Ambience.setScene && Ambience.setScene("island"); }
    if (window.TouchPad && TouchPad.layout) TouchPad.layout("base");
    rotEl && (rotEl.style.display = "none");
    window.Title && Title.show && Title.show();
  };

  // ---------------------------------------------------------------- input
  function releaseKeys() { for (const k in SR.keys) if (SR.keys[k]) { SR.keys[k] = false; SR.released[k] = true; } if (SR.active) each("release", SR); }
  SR.releaseKeys = releaseKeys;
  SR.key = function (code, isDown, repeat, e) {
    if (!SR.active) return;
    // a Cmd/Ctrl shortcut: macOS swallows the letter's keyup while Cmd is held, so let everything go (as the island does)
    if (e && (e.metaKey || e.ctrlKey || (!isDown && (e.key === "Meta" || e.key === "Control" || e.key === "Alt")))) { releaseKeys(); if (isDown) return; }
    if (isDown) { if (!repeat) SR.pressed[code] = true; SR.keys[code] = true; }
    else { SR.keys[code] = false; SR.released[code] = true; }
    if (e && (code.startsWith("Arrow") || code === "Space" || code === "Tab")) e.preventDefault();
    if (down("key", code, isDown, !!repeat, SR)) return;
    if (!isDown || repeat) return;
    // nobody took it: the mode's own keys
    if (code === "Escape") { releaseKeys(); window.Menu && Menu.toggle(true); }     // (js/menu.js opens on the Sea Roads' own tab)
    else if (code === "KeyC") { releaseKeys(); window.Menu && Menu.toggle(true, "coop"); }
    else if (code === "KeyM") window.Ambience && Ambience.toggleMute && Ambience.toggleMute();
    else if (code === "F3") SR.showClock = !SR.showClock;      // (js/sr_controls.js takes F3 first and keeps the choice)
  };
  // a pointer in game pixels (the screen-fixed layer's coordinates); world = p + SR.cam
  SR.toG = function (e) {
    const v = SR.view || (window.__G && __G.srView && __G.srView()); if (!v) return { x: 0, y: 0 };
    const r = v.screen.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / Math.max(1, r.width)) * v.screen.width / v.SCALE, y: ((e.clientY - r.top) / Math.max(1, r.height)) * v.screen.height / v.SCALE };
  };
  SR.pointer = function (type, e) {
    if (!SR.active) return;
    const p = SR.toG(e);
    p.id = e.pointerId; p.kind = e.pointerType; p.button = e.button;
    p.stick = !!(window.TouchPad && TouchPad.stickId !== null && TouchPad.stickId !== undefined && TouchPad.stickId === e.pointerId);   // the thumbstick's finger
    p.edge = TOUCH && (e.clientX < 24 || e.clientY > innerHeight - 24);      // the iOS gesture margin
    down("pointer", type, p, e, SR);
  };
  SR.wheel = function (e) { if (SR.active) down("wheel", e, SR); };
  const live = () => SR.active && !(window.Title && Title.open) && !(window.Menu && Menu.open);
  addEventListener("pointermove", (e) => { if (live()) SR.pointer("move", e); });
  // (a finger or button let go always arrives, menu or not: nothing may stay held after the menu closes)
  addEventListener("pointerup", (e) => { if (SR.active) SR.pointer("up", e); });
  addEventListener("pointercancel", (e) => { if (SR.active) SR.pointer("cancel", e); });

  // ---------------------------------------------------------------- touch
  // a layout the touch module (sr_touch) hasn't defined yet gets a plain one: the stick (clear of the iOS edge
  // margins) and MENU. sr_touch redefines these with TouchPad.define and they rebuild.
  SR.layout = function (name) {
    const P = window.TouchPad; if (!P || !P.layout) return;
    if (!P.layouts[name]) P.define(name, { stick: { left: 0.5, margin: 24, R: 50 }, buttons: [{ id: "MENU", label: "MENU", code: "Escape", r: 10, t: 8, small: true, size: 46, tap: true }] });
    P.layout(name);
  };
  // upright phone: an overlay you can't dismiss (and, solo, the clock and the sea hold still)
  let rotEl = null;
  function portrait() {
    if (!TOUCH) return false;
    const up = innerHeight > innerWidth * 1.05;
    if (!rotEl) {
      rotEl = document.createElement("div"); rotEl.id = "srRot";
      rotEl.style.cssText = "position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;text-align:center;background:rgba(8,18,48,.94);color:#fcdd76;font:600 16px 'Pixelify Sans',monospace;letter-spacing:.06em;line-height:1.6;touch-action:none";
      rotEl.innerHTML = "<div>Turn your phone sideways<br><span style='color:#a4f2e2;font-weight:400;font-size:13px'>The sea waits</span></div>";      // (one flex item: the two lines stack)
      for (const ev of ["pointerdown", "pointerup", "click", "touchstart"]) rotEl.addEventListener(ev, (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); }, { passive: false });
      document.body.appendChild(rotEl);
    }
    const want = up && SR.active ? "flex" : "none"; if (rotEl.style.display !== want) rotEl.style.display = want;
    return up;
  }

  // ---------------------------------------------------------------- the screen
  function fitView() {
    const v = window.__G && __G.srView ? __G.srView() : null; if (!v) return null;
    SR.view = v;
    if (!SR.G || v.VW !== SR.VW || v.VH !== SR.VH) {
      SR.VW = v.VW; SR.VH = v.VH;
      [SR.G, SR.g] = K.canvas(v.VW + 1, v.VH + 1);
      [SR.U, SR.ug] = K.canvas(v.VW, v.VH);
      if (SR.active) each("resize", v.VW, v.VH, SR);
    }
    SR.SCALE = v.SCALE; SR.dpr = v.dpr || 1;
    SR.minText = Math.ceil(((TOUCH ? 11 : 10) * SR.dpr) / v.SCALE);      // (the smallest text, in CSS px: 11 on a phone, 10 on a desk)
    return v;
  }
  // text: a size in game px (raised to the touch minimum), drawn at full resolution on the screen (s = view.sctx)
  SR.textPx = (px) => Math.max(px, SR.minText);
  SR.font = (px, weight) => `${weight || ""} ${SR.textPx(px) * SR.SCALE}px 'Pixelify Sans', monospace`.trim();
  const INK = PAL.css(PAL.INK);
  SR.text = function (s, str, x, y, px, col, align) {      // x, y in game px; a one-pixel ink drop below, never black
    const u = SR.SCALE; s.font = SR.font(px); s.textAlign = align || "left"; s.textBaseline = "top";
    s.fillStyle = INK; s.fillText(str, x * u, y * u + Math.max(1, u >> 1));
    s.fillStyle = col || "#fcdd76"; s.fillText(str, x * u, y * u);
    return s.measureText(str).width / u;
  };
  // a line of advice: on a desk, one line centred at y (game px) on a dark panel; on a phone, wrapped to the free width
  // and moved up under the clock and the toasts, clear of the thumbs' buttons at the bottom
  SR.hint = function (s, str, y, px, col, alpha) {
    const u = SR.SCALE; px = px || 6; s.font = SR.font(px);
    const lh = SR.textPx(px) + 3, maxW = SR.TOUCH ? Math.min(SR.VW - 80, SR.VW * 0.66) : SR.VW - 16;
    // (wrapped only when it doesn't fit; at a wide gap first, the groups it separates kept whole where they can be)
    const fits = (t) => s.measureText(t).width / u <= maxW, lines = [];
    if (fits(str)) lines.push(str);
    else {
      let cur = "";
      for (const grp of String(str).split(/\s{2,}/)) for (const w of fits(grp) ? [grp] : grp.split(/\s+/)) {
        const t = cur ? cur + (w === grp ? "   " : " ") + w : w;
        if (cur && !fits(t)) { lines.push(cur); cur = w; } else cur = t;
      }
      if (cur) lines.push(cur);
    }
    if (SR.TOUCH) y = SR.hintTop() + (SR.hintY || 0);
    const w = Math.max(...lines.map((l) => s.measureText(l).width / u));
    s.globalAlpha = alpha === undefined ? 1 : alpha;
    // (a dark panel with a warm rule under it: readable over bright shallows and white water alike)
    const bx = Math.round((SR.VW / 2 - w / 2 - 5) * u), by = Math.round((y - 3) * u), bw = Math.round((w + 10) * u), bh = Math.round((lh * lines.length + 4) * u);
    s.fillStyle = "rgba(8,18,48,0.86)"; s.fillRect(bx, by, bw, bh);
    s.fillStyle = "rgba(240,200,120,0.55)"; s.fillRect(bx, by + bh - Math.max(1, u >> 1), bw, Math.max(1, u >> 1));
    lines.forEach((l, i) => SR.text(s, l, SR.VW / 2, y + i * lh, px, col || "#e2faf6", "center"));
    s.globalAlpha = 1;
    if (SR.TOUCH) SR.hintY = (SR.hintY || 0) + lh * lines.length + 6;       // (a second hint this frame goes under the first)
    return lh * lines.length + 2;
  };
  // on a phone: where hints start (under the clock, and under any toast)
  // (and under the controls strip, when it shows: SR.topY, set by js/sr_controls.js)
  SR.hintTop = () => (SR.topY || 0) + Math.max(SR.showClock ? 6 + (SR.textPx(6) + 3) * 3 + 4 : 8, toasts.length ? 30 + toasts.length * 30 : 0);
  const toasts = [];
  SR.toast = (title, sub, secs) => { toasts.push({ title, sub: sub || "", t0: SR.time, d: secs || 4.5 }); if (toasts.length > 3) toasts.shift(); };

  // ---------------------------------------------------------------- the frame
  let lastMix = null;
  SR.frame = function (dt, now) {
    if (!SR.active) return;
    const v = fitView(); if (!v) return;
    dt = Math.min(0.05, Math.max(0, dt || 0));
    SR.time += dt; SR.now = now;
    const coop = SR.coop(), menu = !!(window.Menu && Menu.open), up = portrait();
    SR.paused = !coop && (menu || up);
    // the clock: the host's (or solo) runs by the rules; a guest's follows the host's packets and ticks between them
    if (SR.isHost()) SR.clock.tick(dt, { coop, menu, building: SR.pause.building, qte: SR.pause.qte, portrait: up, allDocked: SR.pause.allDocked, hostHidden: false });
    else SR.clock.tick(dt, { coop: true, hostHidden: SR.net.hostAway, allDocked: SR.net.hostStopped === "docked" });
    SR.env = SRTime.at(SR.clock.t, SR.seed);
    if (!SR.paused) {
      SR.play += dt;
      each("update", dt, SR);
    }
    SR.pressed = {}; SR.released = {};
    netTick();
    if (SR.isHost() && SR.slot && SR.time - (SR.saveT || 0) > 60) SR.save();
    render(v);
    // the sound of the sea: the modules fill SR.mix as they update. Paused (the menu, the phone upright) nothing
    // updates, so the last frame's mix holds, marked paused (the beds hold steady; no laps, breakers or reel); only
    // with nothing at all yet, the wind alone (no surf: open water must not roar)
    if (window.Ambience && Ambience.update) {
      const w = SR.env.wind;
      if (SR.paused && lastMix) SR.mix = Object.assign({}, lastMix, { paused: 1 });
      else if (SR.paused) SR.mix.paused = 1;
      if (SR.mix.wind === undefined) SR.mix.wind = w.speed;
      if (SR.mix.surf === undefined) SR.mix.surf = 0;
      Ambience.srMix = SR.mix;
      Ambience.update(SR.time, SR.listener.x, SR.listener.y);
      if (!SR.paused) lastMix = SR.mix;
      SR.mix = {};
    }
  };
  function render(v) {
    const g = SR.g, ug = SR.ug, VW = SR.VW, VH = SR.VH, u = v.SCALE, s = v.sctx;
    // the deep: the darkest water step until a sea module paints over it
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = PAL.css(PAL.R.water[0]); g.fillRect(0, 0, VW + 1, VH + 1);
    // (the screen-fixed pixel layer only when some module draws on it: each full-screen scaled blit is a real cost on a
    // phone, and the sea's own layer is the one that has to go up every frame)
    const ui = SR.mods.some((m) => m.ui);
    if (ui) { ug.setTransform(1, 0, 0, 1, 0, 0); ug.clearRect(0, 0, VW, VH); }
    SR.cam.ix = Math.floor(SR.cam.x); SR.cam.iy = Math.floor(SR.cam.y);
    each("draw", g, SR);
    if (ui) each("ui", ug, SR);
    s.setTransform(1, 0, 0, 1, 0, 0); s.imageSmoothingEnabled = false; s.globalAlpha = 1;
    const fx = Math.round((SR.cam.x - SR.cam.ix) * u), fy = Math.round((SR.cam.y - SR.cam.iy) * u);
    s.drawImage(SR.G, -fx, -fy, (VW + 1) * u, (VH + 1) * u);
    if (ui) s.drawImage(SR.U, 0, 0, VW * u, VH * u);
    SR.hintY = 0;
    each("hud", s, u, SR);
    ownHud(s, u);
  }
  const COMPASS = ["E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW", "N", "NNE", "NE", "ENE"];
  const compass = (a) => COMPASS[Math.round(((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 8)) % 16];
  function ownHud(s, u) {
    const VW = SR.VW, VH = SR.VH;
    if (!SR.mods.length) {        // nothing else loaded yet
      SR.text(s, "Nā Ala Kai", VW / 2, VH / 2 - 14, 12, "#fcdd76", "center");
      SR.text(s, "The sea is not built yet. Esc for the menu.", VW / 2, VH / 2 + 4, 7, "#a4f2e2", "center");
    }
    if (SR.showClock && SR.env) {
      const E = SR.env, px = 6, th = SR.textPx(px) + 3;
      const l1 = `Day ${E.phase.day + 1}  ${SRTime.clockText(SR.clock.t)}  ${E.moon.name}`;
      const l2 = `Tide ${E.tide.rising ? "rising" : "falling"} ${Math.round(E.tide.h * 100)}%  Wind ${compass(E.wind.from)} ${Math.round(E.wind.speed * 20)} kt  ${E.season.name}`;
      const x0 = SR.TOUCH ? 30 : 6, y0 = 6 + (SR.topY || 0);
      s.font = SR.font(px); const w = Math.max(s.measureText(l1).width, s.measureText(l2).width) / u;
      s.fillStyle = "rgba(8,18,48,0.62)"; s.fillRect((x0 - 3) * u, (y0 - 2) * u, (w + 6) * u, (th * 2 + 2) * u);
      SR.text(s, l1, x0, y0, px, "#fcdd76");
      SR.text(s, l2, x0, y0 + th, px, "#a4f2e2");
      // a little vane: which way the wind blows, its length the strength, a flick for a gust
      const cx = x0 + w + 12, cy = y0 + th, L = 3 + 5 * Math.min(1.2, E.wind.speed);
      s.fillStyle = E.wind.gust > 0.15 ? "#fafefc" : "#96eede";
      for (let k = -L; k <= L; k++) s.fillRect(Math.round((cx + Math.cos(E.wind.dir) * k) * u), Math.round((cy + Math.sin(E.wind.dir) * k) * u), u, u);
      s.fillRect(Math.round((cx + Math.cos(E.wind.dir) * L) * u) - u, Math.round((cy + Math.sin(E.wind.dir) * L) * u) - u, 3 * u, 3 * u);
      if (SR.clock.stopped && !SR.paused) SR.text(s, SR.net.hostAway ? "Host is away" : "Clock stopped", x0, y0 + th * 2 + 3, px, "#feeca0");
    }
    for (let i = toasts.length - 1; i >= 0; i--) { const q = toasts[i]; if (SR.time - q.t0 > q.d) toasts.splice(i, 1); }
    toasts.forEach((q, i) => {
      const a = SR.time - q.t0, al = Math.min(1, a * 2, (q.d - a) / 1.2);
      s.globalAlpha = Math.max(0, al);
      const y = 30 + i * 30 + (SR.topY || 0);
      SR.text(s, q.title, VW / 2, y, 14, "#fcdd76", "center");
      if (q.sub) SR.text(s, q.sub, VW / 2, y + SR.textPx(14) + 2, 7, "#e2faf6", "center");
      s.globalAlpha = 1;
    });
    if (SR.paused && window.Menu && !Menu.open) SR.text(s, "Paused", VW / 2, VH / 2, 10, "#fcdd76", "center");
  }
})();
