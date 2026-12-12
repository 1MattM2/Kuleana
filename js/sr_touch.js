// Nā Ala Kai on a phone: the Sea Roads' touch layouts (TouchPad.define / SR.layout) and its haptics. Design:
// docs/SEA_ROADS.md, "Mobile".
//
//   "sr_sail"  left: the HELM wheel, your orders to Nalu (he steers, js/sr_helm.js): slide your thumb left or right a
//              little for port or starboard a little, all the way over for hard over (hold it there and he keeps her
//              coming round until you let go, then steadies her), up for "steady as she goes", down for "hold her here".
//              Top right, ORDERS: the whole list (a mark, follow the birds, heave to, home, "where I tap").
//              right: CAST (hold it, let go when the marker is on the water you want; slide your thumb off it to aim,
//              or leave it still to cast abeam on the rod's side), SAIL (up/down), TRIM (Nalu or you) and, while you
//              hold the sheet yourself (the default), a SHEET slider (up hauls in). Holding open water casts too.
//   "sr_fight" left: the stick is the rod: up lifts (pump), down drops, sideways is side pressure, a flick up
//              twitches a lure. right: the crank wheel (its own pointer; a turn clockwise winds the reel, its signed
//              angular velocity is TouchPad.axes.crank.vel); the drag slider while the lure is out (the drag is set
//              before the fight), BUMP in the fight (one notch for a moment). STRIKE: a quick straight flick up across
//              the wheel's hub (not a winding arc), or the 56 px button. NET / GAFF / SWING only when that landing is on;
//              CHASE (hold: Nalu goes after it); OK on the catch card; ORDERS while the lure is out.
//   "sr_deck"  a stub for walking the deck (M1): the stick, USE, MENU.
// Every layout keeps a 24 px dead margin on the left and bottom edges (iOS's system gestures) and MENU top right.
// The layouts switch by themselves: a line out (or a card up) is "sr_fight", otherwise "sr_sail".
// Haptics: SRTouch.buzz(ms | pattern) vibrates where the browser can (Android; iOS has no vibration) on the bite's
// nods, the strike, the hook-up, jumps, the rocks, a landing, a lost fish, and pulses while the line is near breaking.
(function () {
  const P = window.TouchPad, SR = window.SR;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ang = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  const AT = () => (window.SRAngle && SRAngle.touch) || null;
  const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
  const press = (code) => { key("keydown", code); setTimeout(() => key("keyup", code), 60); };
  const capture = (el, id) => { try { el.setPointerCapture(id); } catch (e) {} };

  // ---------------------------------------------------------------- haptics
  const T = (window.SRTouch = { buzzes: [], buzz: null, flicks: 0 });
  T.buzz = function (ms) {
    if (!SR || !SR.TOUCH) return false;
    const can = typeof navigator.vibrate === "function";
    T.buzzes.push({ t: SR.time, ms, sent: can }); if (T.buzzes.length > 40) T.buzzes.shift();
    if (!can) return false;
    try { return navigator.vibrate(ms); } catch (e) { return false; }
  };
  if (!P || !P.define || !SR) return;

  // ---------------------------------------------------------------- the look (the base pad's frame, a sea-dark fill)
  if (P.enabled) {
    const st = document.createElement("style");
    st.textContent = `
      #touch .srw{position:absolute;pointer-events:auto;touch-action:none;background:rgba(8,18,48,.42);border:2px solid rgba(240,200,120,.6);-webkit-tap-highlight-color:transparent}
      #touch .srw.down{background:rgba(240,200,120,.28)}
      #touch .srl{position:absolute;left:0;right:0;text-align:center;white-space:nowrap;color:#fcdd76;font-size:11px;font-weight:600;text-shadow:0 1px 0 #241820;pointer-events:none;letter-spacing:.04em}
      #touch .srf{position:absolute;left:0;right:0;bottom:0;background:rgba(240,200,120,.5);pointer-events:none}
      #touch .srk{position:absolute;left:50%;top:50%;border-radius:50%;background:rgba(240,200,120,.75);pointer-events:none}`;
    document.head.appendChild(st);
  }
  const div = (css, cls, html) => { const d = document.createElement("div"); if (cls) d.className = cls; if (css) d.style.cssText = css; if (html) d.innerHTML = html; return d; };
  const MENU = { id: "MENU", label: "MENU", code: "Escape", r: 10, t: 8, small: true, size: 46, tap: true };

  // a vertical slider (up is more): value 0..1 in and out through get/set
  function slider(el, { r, b, w, h, label, get, set, show }) {
    const s = div(`right:calc(${r}px + env(safe-area-inset-right));bottom:calc(${b}px + env(safe-area-inset-bottom));width:${w}px;height:${h}px;border-radius:8px;overflow:hidden`, "srw");
    const fill = div("", "srf"), lab = div("top:3px;white-space:normal;line-height:1.15", "srl");
    s.appendChild(fill); s.appendChild(lab); el.appendChild(s);
    let id = null;
    const at = (e) => { const q = s.getBoundingClientRect(); set(clamp(1 - (e.clientY - q.top) / q.height, 0, 1)); };
    s.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); id = e.pointerId; capture(s, id); s.classList.add("down"); at(e); window.Ambience && Ambience.start(); });
    s.addEventListener("pointermove", (e) => { if (e.pointerId === id) at(e); });
    const up = (e) => { if (e.pointerId === id) { id = null; s.classList.remove("down"); } };
    s.addEventListener("pointerup", up); s.addEventListener("pointercancel", up); s.addEventListener("lostpointercapture", up);
    const o = {
      el: s,
      paint() {
        const vis = !show || show(); s.style.display = vis ? "" : "none"; if (!vis) return;
        const v = clamp(get(), 0, 1), lt = label(v);
        fill.style.height = Math.round(v * 100) + "%"; if (lab.textContent !== lt) lab.textContent = lt;
      },
    };
    return o;
  }

  // ---------------------------------------------------------------- orders: the list (one panel, shown in either layout)
  const HL = () => window.SRHelm || null;
  const ord = { el: null, marks: false };
  function ordersPanel() {
    if (ord.el) return ord.el;
    const p = div("left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,calc(100vw - 150px));padding:8px 10px 10px;border-radius:10px;display:none;background:rgba(8,18,48,.96)", "srw srord");
    p.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); });
    ord.el = p; return p;
  }
  function ordersFill() {
    const p = ordersPanel(), H = HL(); p.innerHTML = "";
    const head = div("position:relative;color:#fcdd76;font-size:13px;font-weight:600;letter-spacing:.06em;margin:0 0 6px", "", ord.marks ? "HEAD FOR A MARK" : "ORDERS FOR NALU");
    p.appendChild(head);
    const grid = div("display:grid;grid-template-columns:1fr 1fr;gap:6px");
    const item = (label, fn, on) => {
      const b = div(`position:relative;display:flex;align-items:center;justify-content:center;text-align:center;min-height:44px;padding:2px 6px;border-radius:8px;font-size:13px;line-height:1.15;color:${on ? "#fcdd76" : "#fff2d0"};background:rgba(26,18,32,.6);border:2px solid ${on ? "rgba(252,221,118,.9)" : "rgba(240,200,120,.45)"}`, "", label);
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); b.style.background = "rgba(240,200,120,.35)"; window.Ambience && Ambience.start(); });
      b.addEventListener("pointerup", (e) => { e.preventDefault(); e.stopPropagation(); b.style.background = "rgba(26,18,32,.6)"; fn(); });
      b.addEventListener("pointercancel", () => (b.style.background = "rgba(26,18,32,.6)"));
      grid.appendChild(b);
    };
    if (!H) return;
    const st = H.state;
    if (ord.marks) {
      H.marks().forEach((m, i) => item(m.name.charAt(0).toUpperCase() + m.name.slice(1), () => { H.give("mark", i); ordersShow(false); }, st.order === "mark" && st.markI === i));
      item("Back", () => { ord.marks = false; ordersFill(); });
    } else {
      for (const o of H.ORDERS) item(o.label, () => { if (o.id === "mark") { ord.marks = true; ordersFill(); return; } H.give(o.id); ordersShow(false); }, st.order === o.id);
      item("Where I tap", () => { H.pick(true); ordersShow(false); }, false);
      item("Close", () => ordersShow(false));
    }
    p.appendChild(grid);
  }
  function ordersShow(v) {
    const p = ordersPanel();
    if (v) { const g = document.querySelector(`#touch .lay.on`); if (g && p.parentNode !== g) g.appendChild(p); ord.marks = false; ordersFill(); }
    p.style.display = v ? "block" : "none";
    if (HL()) HL().state.panel = false;
  }
  const ordersOpen = () => !!(ord.el && ord.el.style.display !== "none" && ord.el.parentNode && ord.el.parentNode.classList.contains("on"));
  const ORDERS_BTN = { id: "ORDERS", label: "ORDERS", r: 62, t: 8, small: true, size: 62, tap: true, onDown: () => ordersShow(!ordersOpen()) };

  // ---------------------------------------------------------------- sr_sail
  const sail = { cast: null, sheet: null, castId: null, helm: null };
  P.define("sr_sail", {
    stick: false,
    buttons: [
      MENU, ORDERS_BTN,
      { id: "SAIL", label: "SAIL", code: "KeyX", r: 112, b: 28, size: 52 },
      { id: "TRIM", label: "TRIM", code: "KeyT", r: 116, b: 94, small: true, size: 44, tap: true },
    ],
    build(el) {
      // CAST: hold, (slide to aim), let go
      const c = div("right:calc(24px + env(safe-area-inset-right));bottom:calc(30px + env(safe-area-inset-bottom));width:74px;height:74px;border-radius:50%", "srw");
      const knob = div("width:16px;height:16px;margin:-8px 0 0 -8px;opacity:.0", "srk");
      c.appendChild(div("top:50%;margin-top:-8px;font-size:14px;color:#fff2d0", "srl", "CAST")); c.appendChild(knob);
      el.appendChild(c); sail.cast = c;
      let ox = 0, oy = 0;
      c.addEventListener("pointerdown", (e) => {
        e.preventDefault(); e.stopPropagation(); window.Ambience && Ambience.start();
        if (sail.castId !== null || !AT() || !AT().cast("touchCast", null, null)) return;
        sail.castId = e.pointerId; capture(c, e.pointerId); c.classList.add("down");
        const q = c.getBoundingClientRect(); ox = q.left + q.width / 2; oy = q.top + q.height / 2;
        knob.style.opacity = ".9"; knob.style.transform = "";
      });
      c.addEventListener("pointermove", (e) => {
        if (e.pointerId !== sail.castId) return;
        const dx = e.clientX - ox, dy = e.clientY - oy, l = Math.hypot(dx, dy);
        const k = Math.min(1, 26 / Math.max(1, l));
        knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
        if (l > 20 && AT()) { const tip = AT().tip(), a = Math.atan2(dy, dx); AT().aim(tip.x + Math.cos(a) * 160, tip.y + Math.sin(a) * 160); }   // (the sea is seen from above: a screen direction is a world one)
      });
      const up = (e) => { if (e.pointerId !== sail.castId) return; sail.castId = null; c.classList.remove("down"); knob.style.opacity = "0"; AT() && AT().release("touchCast"); };
      c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up); c.addEventListener("lostpointercapture", up);
      // the sheet in your own hands (the default; TRIM lets Nalu have it): up hauls in
      sail.sheet = slider(el, {
        r: 36, b: 120, w: 34, h: 96,
        get: () => (SR.boat ? 1 - SR.boat.sheet : 0), set: (v) => { if (SR.boat) { SR.boat.sheet = 1 - v; SR.boat.auto = false; } },
        label: () => "SHEET", show: () => !!(SR.boat && !SR.boat.auto && SR.boat.furlTo === 0),
      });
      sail.helm = helmWheel(el);
    },
    hit: (e) => !!(sail.cast && (sail.cast.contains(e.target) || sail.sheet.el.contains(e.target) || (sail.helm && sail.helm.contains(e.target)) || (ord.el && ord.el.contains(e.target)))),
    leave: () => { sail.helmLeave && sail.helmLeave(); },
  });

  // the HELM wheel: a ring under the left thumb. Where the thumb goes from where it landed is the order: left/right a
  // little (port/starboard a little), all the way over (hard over; held there, keep her coming round), up (steady),
  // down (hold her here). While the thumb is down the order it will give is written over the wheel.
  function helmWheel(el) {
    const Rw = 62;
    const w = div(`left:calc(30px + env(safe-area-inset-left));bottom:calc(30px + env(safe-area-inset-bottom));width:${Rw * 2}px;height:${Rw * 2}px;border-radius:50%`, "srw srhelm");
    w.appendChild(div("position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:2px dashed rgba(240,200,120,.35);pointer-events:none"));
    const lab = (txt, css) => { const d = div(css + ";font-size:11px", "srl", txt); w.appendChild(d); return d; };
    const L = { up: lab("STEADY", "top:5px"), dn: lab("HOLD", "top:auto;bottom:5px"), lf: lab("PORT", "left:4px;right:auto;top:50%;margin-top:-7px"), rt: lab("STBD", "left:auto;right:4px;top:50%;margin-top:-7px"), mid: lab("HELM", "top:50%;margin-top:-7px;color:#fff2d0") };
    const knob = div("width:26px;height:26px;margin:-13px 0 0 -13px;opacity:0", "srk"); w.appendChild(knob);
    const cap = div("position:absolute;left:0;bottom:calc(100% + 6px);white-space:nowrap;padding:3px 7px;border-radius:6px;background:rgba(8,18,48,.88);color:#fcdd76;font-size:13px;font-weight:600;letter-spacing:.04em;display:none;pointer-events:none");
    w.appendChild(cap); el.appendChild(w);
    let id = null, x0 = 0, y0 = 0, zone = null, zT = 0, turning = false, tick = 0;
    const zoneOf = (dx, dy) => {
      const ax = Math.abs(dx), ay = Math.abs(dy);
      if (ay > ax && ay > 24) return dy < 0 ? "steady" : "hold";
      if (ax > 46) return dx < 0 ? "hardP" : "hardS";
      if (ax > 16) return dx < 0 ? "port" : "stbd";
      return null;
    };
    const WORD = { steady: "STEADY AS SHE GOES", hold: "HOLD HER HERE", hardP: "HARD TO PORT", hardS: "HARD TO STARBOARD", port: "PORT A LITTLE", stbd: "STARBOARD A LITTLE" };
    const show = () => {
      cap.style.display = id !== null ? "block" : "none";
      cap.textContent = turning ? (zone === "hardP" ? "KEEP HER COMING TO PORT" : "KEEP HER COMING TO STARBOARD") : zone ? WORD[zone] : "SLIDE TO GIVE AN ORDER";
      for (const [k, d] of Object.entries(L)) d.style.color = (k === "up" && zone === "steady") || (k === "dn" && zone === "hold") || (k === "lf" && (zone === "port" || zone === "hardP")) || (k === "rt" && (zone === "stbd" || zone === "hardS")) ? "#fff2d0" : k === "mid" ? "#fff2d0" : "#fcdd76";
    };
    w.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation(); window.Ambience && Ambience.start();
      if (id !== null) return;
      id = e.pointerId; capture(w, id); w.classList.add("down"); x0 = e.clientX; y0 = e.clientY; zone = null; turning = false;
      knob.style.opacity = ".85"; knob.style.transform = ""; show();
      clearInterval(tick);
      tick = setInterval(() => {      // held all the way over: keep her coming round
        if (id === null) { clearInterval(tick); return; }
        if (!turning && (zone === "hardP" || zone === "hardS") && performance.now() - zT > 600 && HL()) { turning = true; HL().turnStart(zone === "hardP" ? -1 : 1); show(); }
      }, 60);
    });
    w.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      let dx = e.clientX - x0, dy = e.clientY - y0; const l = Math.hypot(dx, dy), k = Math.min(1, 46 / Math.max(1, l));
      knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
      const z = zoneOf(dx, dy);
      if (z !== zone) { if (turning && z !== zone) { turning = false; HL() && HL().turnStop(); } zone = z; zT = performance.now(); }
      show();
    });
    const up = (e) => {
      if (e.pointerId !== id) return;
      id = null; clearInterval(tick); w.classList.remove("down"); knob.style.opacity = "0";
      const H = HL();
      if (H && e.type === "pointerup") {
        if (turning) H.turnStop();
        else if (zone === "steady") H.give("steady");
        else if (zone === "hold") H.give("hold");
        else if (zone) H.give(zone === "port" || zone === "hardP" ? "port" : "stbd", zone === "hardP" || zone === "hardS" ? "hard" : "little");
      } else if (H && turning) H.turnStop();
      turning = false; zone = null; show();
    };
    w.addEventListener("pointerup", up); w.addEventListener("pointercancel", up); w.addEventListener("lostpointercapture", up);
    sail.helmLeave = () => { if (id !== null) { try { w.releasePointerCapture(id); } catch (e) {} if (turning && HL()) HL().turnStop(); } id = null; clearInterval(tick); turning = false; zone = null; w.classList.remove("down"); knob.style.opacity = "0"; show(); };
    return w;
  }

  // ---------------------------------------------------------------- sr_fight
  const fight = { crank: null, drag: null };
  P.axes.crank = { turn: 0, vel: 0, active: false };
  const landWith = () => AT() && AT().landWith();
  const mode = () => (window.SRAngle ? SRAngle.mode() : "idle");
  P.define("sr_fight", {
    stick: { left: 0.45, margin: 24, R: 50 },
    buttons: [
      MENU, Object.assign({}, ORDERS_BTN, { show: () => { const m = mode(); return m === "wait" || m === "cast" || m === "bite"; } }),
      // the sail stays yours while the lure is out (Nalu keeps steering to your last order)
      { id: "SAIL", label: "SAIL", code: "KeyX", r: 132, t: 8, small: true, size: 46, tap: true, show: () => { const m = mode(); return m === "wait" || m === "cast" || m === "bite"; } },
      { id: "TRIM", label: "TRIM", code: "KeyT", r: 186, t: 8, small: true, size: 46, tap: true, show: () => { const m = mode(); return m === "wait" || m === "cast" || m === "bite"; } },
      { id: "STRIKE", label: "STRIKE", code: "KeyF", r: 150, b: 30, size: 56, show: () => mode() === "wait" || mode() === "bite" },
      { id: "NET", label: "NET", code: "KeyF", r: 150, b: 30, size: 56, show: () => landWith() === "net" },
      { id: "GAFF", label: "GAFF", code: "KeyF", r: 150, b: 30, size: 56, show: () => landWith() === "gaff" },
      { id: "SWING", label: "SWING", code: "KeyF", r: 150, b: 30, size: 56, show: () => landWith() === "swing" },
      { id: "CHASE", label: "CHASE", code: "KeyR", r: 160, b: 106, size: 52, hold: true, show: () => mode() === "fight" && !landWith() },
      { id: "BUMP", label: "BUMP", code: "KeyE", r: 52, b: 176, size: 46, show: () => mode() === "fight" && !landWith() },
      { id: "OK", label: "OK", code: "KeyF", r: 150, b: 30, size: 56, show: () => mode() === "card" },
    ],
    build(el, Pad) {
      const C = Pad.axes.crank;
      // the crank: a wheel you turn with your thumb; its angular speed winds the reel. A quick flick up across it strikes.
      const w = div("right:calc(16px + env(safe-area-inset-right));bottom:calc(28px + env(safe-area-inset-bottom));width:116px;height:116px;border-radius:50%", "srw srcrank");
      w.appendChild(div("position:absolute;left:50%;top:50%;width:70px;height:70px;margin:-35px 0 0 -35px;border-radius:50%;border:2px dashed rgba(240,200,120,.35);pointer-events:none"));
      const lab = div("top:-17px", "srl", "REEL"); w.appendChild(lab); fight.crankLab = lab;
      const knob = div("width:30px;height:30px;margin:-15px 0 0 -15px", "srk");
      w.appendChild(knob); el.appendChild(w); fight.crank = w;
      let cid = null, last = 0, lastT = 0, rot = -Math.PI / 2, g0 = null;
      const Rw = 58;          // (the wheel's radius, CSS px)
      const centre = () => { const r = w.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      const paintKnob = () => { knob.style.transform = `translate(${Math.cos(rot) * 38}px,${Math.sin(rot) * 38}px)`; };
      paintKnob();
      w.addEventListener("pointerdown", (e) => {
        e.preventDefault(); e.stopPropagation(); window.Ambience && Ambience.start();
        if (cid !== null) return;
        cid = e.pointerId; capture(w, cid); w.classList.add("down");
        const [cx, cy] = centre(); last = Math.atan2(e.clientY - cy, e.clientX - cx); lastT = performance.now();
        g0 = { x: e.clientX, y: e.clientY, t: lastT, minY: e.clientY, minR: Math.hypot(e.clientX - cx, e.clientY - cy), below: e.clientY > cy + Rw * 0.12 };
        C.active = true; C.vel = 0;
      });
      w.addEventListener("pointermove", (e) => {
        if (e.pointerId !== cid) return;
        const [cx, cy] = centre(), dx = e.clientX - cx, dy = e.clientY - cy, now = performance.now();
        if (g0) { g0.minY = Math.min(g0.minY, e.clientY); g0.minR = Math.min(g0.minR, Math.hypot(dx, dy)); }
        if (Math.hypot(dx, dy) < 8) return;          // (right at the hub the angle means nothing)
        const a = Math.atan2(dy, dx), d = ang(a - last), dtv = Math.max(4, now - lastT) / 1000;
        last = a; lastT = now;
        C.turn += d; rot += d;                       // (signed: clockwise on the screen winds in)
        C.vel += (d / dtv - C.vel) * 0.5;
        paintKnob();
      });
      const up = (e) => {
        if (e.pointerId !== cid) return;
        cid = null; w.classList.remove("down"); C.active = false;
        // the flick: a short, quick, straight stroke upward across the hub (from below it to above it), let go of. A
        // winding stroke is an arc out on the rim: never a flick (short re-grips close to the boat included)
        if (e.type === "pointerup" && g0) {
          const [, cy] = centre(), rise = g0.y - Math.min(g0.minY, e.clientY), dx = Math.abs(e.clientX - g0.x), dt = performance.now() - g0.t;
          const across = g0.below && e.clientY < cy - Rw * 0.12 && g0.minR < Rw * 0.45;
          if (dt < 340 && rise >= 26 && g0.y - e.clientY >= 18 && dx < rise * 0.8 && across) flick();
        }
        g0 = null;
      };
      w.addEventListener("pointerup", up); w.addEventListener("pointercancel", up); w.addEventListener("lostpointercapture", up);
      // another layout takes over (the lure reeled in, the card closed): the wheel lets go
      fight.leave = () => { if (cid !== null) { try { w.releasePointerCapture(cid); } catch (e) {} } cid = null; g0 = null; w.classList.remove("down"); C.active = false; C.vel = 0; C.turn = 0; };
      // the drag (up is more): set while the lure is out, before a fish is on; in the fight, BUMP
      fight.drag = slider(el, {
        r: 58, b: 168, w: 34, h: 104,
        get: () => (AT() ? (AT().dragNow() - 0.1) / 0.9 : 0.5), set: (v) => AT() && AT().setDrag(0.1 + v * 0.9),
        label: () => "DRAG " + (AT() ? Math.round(AT().dragNow() * 100) : 0), show: () => { const m = mode(); return m === "idle" || m === "charge" || m === "cast" || m === "wait"; },
      });
      fight.sheet = slider(el, {
        r: 100, b: 168, w: 34, h: 104,
        get: () => (SR.boat ? 1 - SR.boat.sheet : 0), set: (v) => { if (SR.boat) { SR.boat.sheet = 1 - v; SR.boat.auto = false; } },
        label: () => "SHEET", show: () => { const m = mode(); return (m === "wait" || m === "cast" || m === "bite") && !!(SR.boat && !SR.boat.auto && SR.boat.furlTo === 0); },
      });
    },
    hit: (e) => !!(fight.crank && (fight.crank.contains(e.target) || fight.drag.el.contains(e.target) || (fight.sheet && fight.sheet.el.contains(e.target)) || (ord.el && ord.el.contains(e.target)))),
    leave: () => { fight.leave && fight.leave(); },
  });
  function flick() {
    const m = mode();
    if (m === "wait" || m === "bite" || m === "card" || landWith()) { T.flicks++; press("KeyF"); }
  }

  // ---------------------------------------------------------------- sr_deck (M1: walking the deck; a stub)
  P.define("sr_deck", {
    stick: { left: 0.5, margin: 24, R: 50 },
    buttons: [MENU, { id: "USE", label: "USE", code: "KeyE", r: 30, b: 34, size: 64 }],
  });

  // ---------------------------------------------------------------- per frame: which layout, the sliders, the strain
  let strainT = 0;
  SR.register("touch", {
    order: 55,          // (after the angler has moved on this frame)
    update(dt, S) {
      const C = P.axes.crank;
      if (C) { if (!C.active) C.vel *= Math.exp(-dt * 10); }
      if (!S.TOUCH) return;
      const a = AT(), want = a && a.busy() && mode() !== "charge" ? "sr_fight" : "sr_sail";
      if (P.cur !== want && (P.cur === "sr_sail" || P.cur === "sr_fight" || !P.cur || P.cur === "base")) SR.layout(want);
      if (P.cur === "sr_fight" && fight.drag) fight.drag.paint();
      if (P.cur === "sr_fight" && fight.sheet) fight.sheet.paint();
      if (P.cur === "sr_fight" && fight.crank) { const v = mode() === "card" ? "none" : ""; if (fight.crank.style.display !== v) fight.crank.style.display = v; }   // (the card: just OK)
      if (P.cur === "sr_fight" && fight.crankLab) {      // the wheel's word: what a flick on it would do now
        const m = mode(), lw = landWith(), t = m === "wait" || m === "bite" ? "FLICK UP: STRIKE" : lw ? "FLICK UP: " + lw.toUpperCase() : "REEL";
        if (fight.crankLab.textContent !== t) fight.crankLab.textContent = t;
      }
      if (P.cur === "sr_sail" && sail.sheet) sail.sheet.paint();
      if (ordersOpen() && (mode() === "fight" || mode() === "card")) ordersShow(false);        // (a fish on: no time for that)
      if (ord.el && ord.el.style.display !== "none") { const g = document.querySelector("#touch .lay.on"); if (g && ord.el.parentNode !== g) g.appendChild(ord.el); }
      // the line singing near its breaking point: pulses, faster as it comes closer
      const F = window.SRAngle && SRAngle.fight();
      strainT -= dt;
      if (F && mode() === "fight" && F.Tv > 0.88 && strainT <= 0) { T.buzz(F.Tv > 1 ? 28 : 14); strainT = F.Tv > 1 ? 0.18 : 0.42; }
    },
    exit() { const C = P.axes.crank; if (C) { C.turn = 0; C.vel = 0; C.active = false; } sail.castId = null; if (ord.el) ord.el.style.display = "none"; sail.helmLeave && sail.helmLeave(); },
  });
})();
