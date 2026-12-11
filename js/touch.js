// Touch controls, shown only on phones and tablets (a coarse pointer / touch screen).
//
// Left half of the screen: a floating thumbstick (push it far to run). Right side: Attack, Dodge,
// Use (hold it to revive a partner) and Weapon. The HUD itself is tappable too (see main.js: weapons, heal, talisman). Top right: Settings and Co-op. The buttons speak the
// keyboard's language (they send the same key codes), so everything the keyboard can do, they can.
//
// Layouts: the island's controls above are the "base" layout. Another mode (the Sea Roads, js/sr_*.js) defines its
// own with TouchPad.define(name, spec) and switches with TouchPad.layout(name); only one layout shows at a time.
//   spec = {
//     stick: false | { left: 0.5 (how far across the screen a thumb may land to start it, 0..1), margin: 0 (a dead
//             margin in px on the left and bottom edges, for iOS's system gestures), R: 50 (its reach in px) },
//     buttons: [{ id, label, code (a key it sends, optional), onDown(e), onUp(e), r, b (px from the right/bottom) or
//                 l, t (px from the left/top), size (px), hold (keyup on release, not at once), tap (acts on the
//                 click, like MENU), small, show() (shown only while true; checked every frame) }],
//     build(groupEl, Pad) (optional: add its own elements, e.g. a crank wheel; write their values into Pad.axes),
//     hit(e) (optional: true if a pointerdown belongs to the layout's own controls, so the stick leaves it alone),
//     leave(Pad) (optional: called when another layout takes over; let go of anything the layout's own controls hold),
//     rot (show the dismissable "turn your phone" hint; the base layout's)
//   }
// TouchPad.axes.stick = { x, y, mag, active } is the floating stick (TouchPad.x/y/mag/active are the same values,
// kept for the island's code); TouchPad.stickId is the pointer it holds. TouchPad.down[id] is true while that button is held.
(function () {
  // a phone or tablet: its main pointer is a finger. A touchscreen laptop (a mouse or trackpad as well as the
  // screen) plays on the keyboard, without the on-screen stick that would otherwise override the keys.
  const mq = (q) => !!(window.matchMedia && matchMedia(q).matches);
  const isTouch = mq("(pointer: coarse)") || ("ontouchstart" in window && navigator.maxTouchPoints > 0 && !mq("(any-pointer: fine)"));
  const Pad = (window.TouchPad = { enabled: isTouch, x: 0, y: 0, mag: 0, active: false, cur: "base", layouts: {}, down: {}, axes: { stick: { x: 0, y: 0, mag: 0, active: false } } });
  Pad.define = (name, spec) => { Pad.layouts[name] = spec || {}; };
  Pad.layout = (name) => { Pad.cur = name; };      // (no touch screen: nothing to show)
  if (!isTouch) return;

  const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
  const st = document.createElement("style");
  st.textContent = `
    html,body{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
    #touch{position:fixed;inset:0;z-index:5;pointer-events:none;font-family:'Pixelify Sans',monospace}
    #touch .tb{position:absolute;pointer-events:auto;display:flex;align-items:center;justify-content:center;border-radius:50%;
      background:rgba(26,18,32,.55);border:2px solid rgba(240,200,120,.75);color:#fff2d0;font-size:15px;font-weight:600;text-shadow:0 1px 0 #000;
      -webkit-tap-highlight-color:transparent}
    #touch .tb.down{background:rgba(240,200,120,.45)}
    #touch .sm{width:44px;height:44px;font-size:12px;border-radius:10px}
    #touch .stick{position:absolute;width:110px;height:110px;margin:-55px 0 0 -55px;border-radius:50%;border:2px solid rgba(240,200,120,.5);background:rgba(26,18,32,.3);display:none}
    #touch .knob{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(240,200,120,.6)}
    #touch .rot{position:absolute;left:50%;top:40%;transform:translateX(-50%);padding:10px 14px;background:rgba(20,14,24,.85);color:#ffe08a;border:2px solid #c08a3e;border-radius:8px;font-size:14px;text-align:center;display:none}
    #touch .lay{position:absolute;inset:0;pointer-events:none;display:none}
    #touch .lay.on{display:block}
    @media (orientation:portrait){#touch.rotok .rot{display:block}}`;
  document.head.appendChild(st);
  const el = document.createElement("div"); el.id = "touch";
  el.innerHTML = `<div class="stick"><div class="knob"></div></div><div class="rot">Turn your phone sideways<br>for the best view</div>`;
  document.body.appendChild(el);
  const stick = el.querySelector(".stick"), knob = el.querySelector(".knob"), rot = el.querySelector(".rot");
  rot.addEventListener("pointerdown", () => (rot.style.visibility = "hidden"));

  // the floating stick's state (its handlers are further down)
  let sid = null, ox = 0, oy = 0, R = 50, lastX = 0, lastY = 0;
  const S = Pad.axes.stick;
  const setAxes = (x, y, m, a) => { Pad.x = S.x = x; Pad.y = S.y = y; Pad.mag = S.mag = m; Pad.active = S.active = a; };
  function release() { sid = null; Pad.stickId = null; stick.style.display = "none"; setAxes(0, 0, 0, false); }
  Pad.release = release;

  // ---------------------------------------------------------------- buttons
  const groups = {};        // layout name -> { el, btns: [{ d, b, release }] }
  function makeButton(g, b) {
    const d = document.createElement("div"); d.className = "tb" + (b.small ? " sm" : ""); d.textContent = b.label || "";
    const pos = {};
    if (b.l !== undefined) pos.left = `calc(${b.l}px + env(safe-area-inset-left))`; else pos.right = `calc(${b.r || 0}px + env(safe-area-inset-right))`;
    if (b.t !== undefined) pos.top = `calc(${b.t}px + env(safe-area-inset-top))`; else pos.bottom = `calc(${b.b || 0}px + env(safe-area-inset-bottom))`;
    if (b.small) pos.width = (b.size || 46) + "px"; else if (b.size) { pos.width = b.size + "px"; pos.height = b.size + "px"; }
    Object.assign(d.style, pos);
    const id = b.id || b.label || b.code;
    let pid = null;
    const entry = { d, b, release: () => {} };
    if (b.tap) {
      // these act on the tap's release (a click): acting on the press opened the menu under the finger, and the
      // same tap's click then landed on the menu's backdrop and shut it again (only a long press got through)
      // WebKit can swallow the click after a pointerdown whose default was prevented: a lift on the button whose
      // click hasn't come within 350 ms acts by itself (once; a click that does come acts and cancels the wait)
      let tapT = 0, tapAt = 0, firedAt = -1e9;
      const act = (e) => { clearTimeout(tapT); tapT = 0; off(); window.Ambience && Ambience.start(); if (b.onDown) b.onDown(e); if (b.code) { key("keydown", b.code); setTimeout(() => key("keyup", b.code), 60); } };
      d.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); d.classList.add("down"); tapAt = performance.now(); });
      const off = () => d.classList.remove("down");
      d.addEventListener("pointercancel", () => { tapAt = 0; off(); }); d.addEventListener("pointerleave", off);
      d.addEventListener("pointerup", (e) => { if (!tapAt || e.pointerType === "mouse") return; tapAt = 0; const q = d.getBoundingClientRect(); if (e.clientX < q.left - 6 || e.clientX > q.right + 6 || e.clientY < q.top - 6 || e.clientY > q.bottom + 6) return;   // (slid off it: no tap)
      clearTimeout(tapT); tapT = setTimeout(() => { if (tapT) { firedAt = performance.now(); act(null); } }, 350); });
      d.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); if (performance.now() - firedAt < 1500) return; act(e); });
    } else {
      d.addEventListener("pointerdown", (e) => {
        e.preventDefault(); e.stopPropagation(); pid = e.pointerId; try { d.setPointerCapture(pid); } catch (err) {} d.classList.add("down"); Pad.down[id] = true;
        window.Ambience && Ambience.start();
        if (b.onDown) b.onDown(e);
        if (b.code) { key("keydown", b.code); if (!b.hold) setTimeout(() => key("keyup", b.code), 60); }
      });
      const up = (e) => { if (e.pointerId !== pid) return; pid = null; d.classList.remove("down"); Pad.down[id] = false; if (b.onUp) b.onUp(e); if (b.hold && b.code) key("keyup", b.code); };
      d.addEventListener("pointerup", up); d.addEventListener("pointercancel", up); d.addEventListener("lostpointercapture", up);
      // switching layouts lets go of a held button (its keyup is sent, so nothing stays held)
      entry.release = () => { if (pid === null) return; try { d.releasePointerCapture(pid); } catch (e) {} pid = null; d.classList.remove("down"); Pad.down[id] = false; if (b.onUp) b.onUp(null); if (b.hold && b.code) key("keyup", b.code); };
    }
    g.el.appendChild(d); g.btns.push(entry);
  }
  function buildGroup(name) {
    const spec = Pad.layouts[name]; if (!spec) return null;
    const g = (groups[name] = { el: document.createElement("div"), btns: [] });
    g.el.className = "lay"; g.el.dataset.layout = name;
    el.appendChild(g.el);
    for (const b of spec.buttons || []) makeButton(g, b);
    if (spec.build) try { spec.build(g.el, Pad); } catch (e) { console.error(e); }
    return g;
  }

  // (re)defining a layout that was already built rebuilds it (and re-shows it if it is the one on screen)
  Pad.define = (name, spec) => {
    Pad.layouts[name] = spec || {};
    const g = groups[name]; if (!g) return;
    for (const q of g.btns) q.release(); g.el.remove(); delete groups[name];
    if (Pad.cur === name) { Pad.cur = null; Pad.layout(name); }
  };

  // the island's controls: buttons [label, key code, right, bottom, size, hold?]
  const B = [
    ["ATK", "KeyJ", 22, 30, 74], ["ROLL", "Space", 106, 18, 58], ["USE", "KeyE", 32, 116, 56, true], ["WPN", "KeyR", 104, 92, 48],
  ];   // (heal and talisman: tap their slots under the hearts; a weapon: tap it on the bar)
  Pad.define("base", {
    rot: true,
    stick: { left: 0.5, margin: 0, R: 50 },
    hit: (e) => !!(Pad.hitHud && Pad.hitHud(e)),
    buttons: B.map(([label, code, r, b, size, hold]) => ({ id: label, label, code, r, b, size, hold: !!hold }))
      .concat([["MENU", "Escape", 10], ["CO-OP", "KeyC", 60], ["INV", "KeyI", 110]].map(([label, code, r]) => ({ id: label, label, code, r, t: 8, small: true, size: 46, tap: true }))),
  });

  // ---------------------------------------------------------------- switching
  // (a stick zone: is this point one a thumb could start the stick from in that layout?)
  const inZone = (sp, x, y) => !!sp && x <= innerWidth * (sp.left === undefined ? 0.5 : sp.left) && !(sp.margin && (x < sp.margin || y > innerHeight - sp.margin));
  Pad.layout = (name) => {
    if (!Pad.layouts[name]) { console.warn("TouchPad: no layout", name); return; }
    if (name === Pad.cur && groups[name]) return;
    const prev = Pad.cur, pspec = prev && Pad.layouts[prev];
    if (pspec && pspec.leave && prev !== name) try { pspec.leave(Pad); } catch (e) { console.error(e); }
    // a thumb still on the stick stays on it when one mode's layout hands over to another (a cast landing, a fish
    // landed): where it landed, if that's still stick ground, otherwise from where it is now. The island's own
    // layout ("base") always starts fresh, as it always has.
    const sp = Pad.layouts[name].stick;
    if (sid !== null && prev && prev !== "base" && name !== "base" && sp && (inZone(sp, ox, oy) || inZone(sp, lastX, lastY))) {
      if (!inZone(sp, ox, oy)) { ox = lastX; oy = lastY; stick.style.left = ox + "px"; stick.style.top = oy + "px"; knob.style.transform = ""; setAxes(0, 0, 0, true); }
      R = sp.R || 50;
    } else release();
    for (const k in groups) { const g = groups[k]; if (k !== name) { for (const q of g.btns) q.release(); g.el.classList.remove("on"); } }
    const g = groups[name] || buildGroup(name);
    g.el.classList.add("on");
    Pad.cur = name;
    el.classList.toggle("rotok", !!Pad.layouts[name].rot);
  };
  Pad.layout("base");
  Pad.cur = "base";

  // the floating thumbstick: wherever a thumb lands on the left part of the screen
  addEventListener("pointerdown", (e) => {
    const spec = Pad.layouts[Pad.cur] || {}, sp = spec.stick;
    if (!sp) return;
    const mg = sp.margin || 0;
    if (e.pointerType === "mouse" || sid !== null || e.clientX > innerWidth * (sp.left === undefined ? 0.5 : sp.left) || (window.Menu && Menu.open) || (spec.hit && spec.hit(e))) return;
    if (mg && (e.clientX < mg || e.clientY > innerHeight - mg)) return;     // the edge gestures' margin
    sid = Pad.stickId = e.pointerId; ox = lastX = e.clientX; oy = lastY = e.clientY; R = sp.R || 50;
    stick.style.display = "block"; stick.style.left = ox + "px"; stick.style.top = oy + "px"; knob.style.transform = "";
    setAxes(0, 0, 0, true);
    window.Ambience && Ambience.start();
  });
  addEventListener("pointermove", (e) => {
    if (e.pointerId !== sid) return;
    if (e.pointerType !== "touch" && e.buttons === 0) { release(); return; }   // a pen lifted without telling us
    lastX = e.clientX; lastY = e.clientY;
    let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy);
    if (l > R) { dx *= R / l; dy *= R / l; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    const m = Math.min(1, l / R);
    setAxes(l ? dx / Math.min(l, R) * (m < 0.18 ? 0 : 1) : 0, l ? dy / Math.min(l, R) * (m < 0.18 ? 0 : 1) : 0, m < 0.18 ? 0 : m, true);
  });
  const end = (e) => { if (e.pointerId !== sid) return; release(); };
  addEventListener("pointerup", end); addEventListener("pointercancel", end);
  // a thumb lifted while the browser was busy (going full screen, a menu opening over it, a system gesture)
  // can lose its pointerup: when no finger is touching the screen at all, the stick lets go
  addEventListener("touchend", (e) => { if (e.touches.length === 0) release(); }, { passive: true });
  addEventListener("touchcancel", () => release(), { passive: true });
  addEventListener("blur", release); document.addEventListener("visibilitychange", release);

  // hide the controls while the settings menu (or the title) is open; buttons with show() come and go
  (function tick() {
    el.style.display = (window.Menu && Menu.open) || (window.Title && Title.open) ? "none" : "block";
    const g = groups[Pad.cur];
    if (g) for (const q of g.btns) if (q.b.show) { let v = true; try { v = !!q.b.show(); } catch (e) {} const want = v ? "" : "none"; if (q.d.style.display !== want) { if (!v) q.release(); q.d.style.display = want; } }
    requestAnimationFrame(tick);
  })();
})();
