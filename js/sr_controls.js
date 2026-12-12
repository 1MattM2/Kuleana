// Nā Ala Kai: every control in one place. The settings menu's Controls tab lists them while the Sea Roads is up
// (js/menu.js asks SRControls.menuHTML()), and a compact strip across the top of the screen shows the ones that
// matter right now (sailing, aiming a cast, the lure out, the fight, the catch card; on a phone, the buttons' jobs).
// The strip is a setting ("Show controls at top of screen", Settings > Controls, or H), kept in this browser with
// the clock's setting (F3) under localStorage "kuleana.seaprefs".
//
// window.SRControls: list() (the sections: [{ title, rows: [[action, keyboard & mouse, touch]] }]), strip() (this
// moment's [key, what] pairs), stripOn(), setStrip(on), setClock(on), menuHTML(), menuAction(a), prefs.
// SR.topY is the strip's bottom edge in game px (0 when it is off): the clock, the toasts and the hints go under it.
(function () {
  const SR = window.SR; if (!SR) return;
  const KEY = "kuleana.seaprefs";
  const prefs = { strip: true, clock: true };
  try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v && typeof v === "object") { if (v.strip !== undefined) prefs.strip = !!v.strip; if (v.clock !== undefined) prefs.clock = !!v.clock; } } catch (e) {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) {} };
  SR.showClock = prefs.clock;

  // ---------------------------------------------------------------- the whole list (the menu's Controls tab)
  const SECTIONS = [
    { title: "Orders to Nalu (he steers)", rows: [
      ["Port / starboard a little", "A / D  (or ← →): tap", "HELM wheel: slide left / right"],
      ["Hard to port / starboard", "Shift + A / D", "HELM wheel: slide all the way over"],
      ["Keep her coming round", "Hold A / D (let go: he steadies her)", "Hold the wheel all the way over"],
      ["Steady as she goes", "1", "HELM wheel: slide up"],
      ["Head for a mark (again: the next one)", "2  (or G, then click a mark)", "ORDERS, then a mark"],
      ["Follow the birds, or a fish showing", "3", "ORDERS"],
      ["Hold her here", "4", "HELM wheel: slide down"],
      ["Heave to", "5", "ORDERS"],
      ["Take us home", "6", "ORDERS"],
      ["Take us over there", "Right-click the water", "ORDERS, Where I tap, then tap the water"],
      ["The list of orders", "G  or  Tab", "ORDERS (top right)"],
    ] },
    { title: "The sail (yours)", rows: [
      ["Hoist / lower the sail", "X", "SAIL"],
      ["Haul in / ease out the sheet", "W / S  (or ↑ ↓); Shift + W / S with a line out", "SHEET slider: up hauls in"],
      ["Let Nalu trim / take the sheet back", "T", "TRIM"],
    ] },
    { title: "Casting", rows: [
      ["Cast", "Hold the left mouse button (or Space), let go when the marker is on the water", "Hold CAST, let go"],
      ["Aim the cast", "Move the mouse while you hold", "Slide your thumb off CAST"],
      ["Set the drag (before a fish is on)", "Q / E", "DRAG slider"],
    ] },
    { title: "The lure and the bite", rows: [
      ["Swim the lure in", "Hold the mouse or Space, or roll the wheel", "Turn the crank wheel"],
      ["Twitch the lure", "W", "Flick the stick up"],
      ["Strike", "F", "Flick up across the wheel, or STRIKE"],
    ] },
    { title: "The fight", rows: [
      ["Reel", "Hold the mouse or Space, or roll the wheel", "Turn the crank wheel clockwise"],
      ["Lift the rod (pump) / drop it", "W / S", "Stick up / down"],
      ["Bow to a jump", "S as it jumps", "Stick down"],
      ["Side pressure", "A / D", "Stick left / right"],
      ["Chase it (Nalu follows the fish)", "Hold R", "Hold CHASE"],
      ["Bump the drag for a moment", "E", "BUMP"],
      ["Net, gaff or swing it aboard", "F", "NET / GAFF / SWING, or flick up across the wheel"],
      ["Keep fishing (the catch card)", "F", "OK"],
    ] },
    { title: "Everything else", rows: [
      ["Settings", "Esc", "MENU"],
      ["Co-op", "C", "MENU, Co-op"],
      ["Mute", "M", "MENU, Sound"],
      ["Controls at the top of the screen", "H", "MENU, Controls"],
      ["The clock", "F3", "MENU, Controls"],
    ] },
  ];

  // ---------------------------------------------------------------- the strip: what matters this moment
  const mode = () => (window.SRAngle ? SRAngle.mode() : "idle");
  function strip() {
    const m = mode(), lw = window.SRAngle && SRAngle.touch && SRAngle.touch.landWith ? SRAngle.touch.landWith() : null;
    const helm = window.SRHelm && SRHelm.state, B = SR.boat, furled = B && B.furlTo === 1;
    if (SR.TOUCH) {
      if (helm && helm.pick) return [["Tap the water", "go there"]];
      if (m === "card") return [["OK", "keep fishing"]];
      if (m === "fight") return lw ? [[lw.toUpperCase(), "or flick up across the wheel"]] : [["Wheel", "reel"], ["Stick", "rod: up lift, down drop, sideways pull"], ["CHASE", "Nalu follows it"], ["BUMP", "drag"]];
      if (m === "wait" || m === "bite" || m === "cast") return [["Wheel", "swim the lure"], ["Stick up", "twitch"], ["Flick up", "strike"], ["DRAG", "slider"], ["ORDERS", "Nalu"]];
      return [["HELM", "slide: port / stbd, up steady, down hold"], ["ORDERS", "more"], ["SAIL", furled ? "up" : "down"], ["SHEET", "trim"], ["CAST", "hold, aim, let go"]];
    }
    if (helm && helm.pick) return [["Click the water", "go there"], ["Esc", "never mind"]];
    if (helm && helm.panel) return [["1-6", "give an order"], ["Click", "choose"], ["G", "close"]];
    if (m === "card") return [["F", "keep fishing"]];
    if (m === "charge") return [["Let go", "cast"], ["Mouse", "aim"], ["Q/E", "drag"]];
    if (m === "fight") return lw ? [["F", lw === "swing" ? "swing it aboard" : lw], ["Mouse/Space", "reel"]] : [["Mouse/Space", "reel"], ["W", "lift"], ["S", "drop"], ["A/D", "side pull"], ["R", "chase"], ["E", "bump drag"]];
    if (m === "wait" || m === "bite" || m === "cast") return [["Mouse/Space", "swim the lure"], ["W", "twitch"], ["F", "strike"], ["Q/E", "drag"], ["A/D 1-6", "orders"]];
    return [["A/D", "port/stbd"], ["Hold A/D", "keep turning"], ["1-6", "orders"], ["G", "list"], ["X", furled ? "sail up" : "sail down"], ["W/S", "sheet"], ["T", B && B.auto ? "take the sheet" : "Nalu trims"], ["Hold mouse", "cast"], ["Esc", "menu"]];
  }

  // drawn first among the HUDs (order 0), so SR.topY is known to everything after it
  function hud(s, u, S) {
    S.topY = 0;
    if (!prefs.strip) return;
    const px = 6, lh = S.textPx(px) + 5, pad = 3, gap = 6;
    const right = S.TOUCH ? 126 * S.dpr / S.SCALE : 4, left = S.TOUCH ? 30 : 4, maxW = S.VW - left - right;
    s.font = S.font(px);
    const chips = strip().map(([k, w]) => { const kw = s.measureText(k).width / u, ww = s.measureText(w).width / u; return { k, w, kw, ww, W: kw + ww + pad * 2 + 4 }; });
    // laid out in rows; each row centred in the space between the clock's corner and the buttons
    const rows = [[]]; let x = 0;
    for (const c of chips) { if (x && x + c.W > maxW) { rows.push([]); x = 0; } rows[rows.length - 1].push(c); x += c.W + gap; }
    const y0 = 2, h = rows.length * lh + 2;
    const wid = (r) => r.reduce((a, c) => a + c.W, 0) + gap * (r.length - 1);
    const W = Math.max(...rows.map(wid));
    const x0 = Math.round(S.TOUCH ? left + (maxW - W) / 2 : S.VW / 2 - W / 2);
    s.fillStyle = "rgba(8,18,48,0.84)"; s.fillRect((x0 - 4) * u, y0 * u, (W + 8) * u, h * u);
    s.fillStyle = PAL.css(PAL.R.koa[4]); s.fillRect((x0 - 4) * u, (y0 + h) * u - Math.max(1, u >> 1), (W + 8) * u, Math.max(1, u >> 1));
    rows.forEach((r, i) => {
      let cx = x0 + (W - wid(r)) / 2; const y = y0 + 2 + i * lh;
      for (const c of r) {
        s.fillStyle = "rgba(240,200,120,0.16)"; s.fillRect(Math.round(cx * u), Math.round((y - 1) * u), Math.round((c.kw + pad * 2) * u), Math.round((lh - 2) * u));
        S.text(s, c.k, cx + pad, y + 0.5, px, "#fcdd76");
        S.text(s, c.w, cx + pad * 2 + c.kw + 4, y + 0.5, px, "#e2faf6");
        cx += c.W + gap;
      }
    });
    S.topY = y0 + h + 3;
  }
  function key(code, down, repeat) {
    if (code === "KeyH") { if (down && !repeat) { setStrip(!prefs.strip); SR.toast("", prefs.strip ? "Controls shown at the top" : "Controls hidden (H shows them)", 1.8); } return true; }
    if (code === "F3") { if (down && !repeat) setClock(!SR.showClock); return true; }
    return false;
  }
  function setStrip(on) { prefs.strip = !!on; store(); }
  function setClock(on) { prefs.clock = SR.showClock = !!on; store(); }

  // ---------------------------------------------------------------- the menu's page
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function menuHTML() {
    const touch = !!SR.TOUCH;
    const tog = (a, label, on) => `<button class="mn-tog${on ? " on" : ""}" data-a="${a}"><span>${label}</span><b>${on ? "ON" : "OFF"}</b></button>`;
    let h = `<div class="mn-togs">${tog("srstrip", "Show controls at top of screen", prefs.strip)}${tog("srclock", "Show the clock", SR.showClock)}</div>`;
    h += `<p class="mn-note">Nalu steers the ʻIwa: you give the orders. The sail is yours to hoist, lower and trim.</p>`;
    h += `<table class="mn-table mn-ctl"><tr class="mn-cols"><td></td><td>${touch ? "Touch" : "Keyboard &amp; mouse"}</td><td>${touch ? "Keyboard &amp; mouse" : "Touch"}</td></tr>`;
    for (const sec of SECTIONS) {
      h += `<tr class="mn-sec"><td colspan="3">${esc(sec.title)}</td></tr>`;
      for (const [a, k, t] of sec.rows) h += `<tr><td>${esc(a)}</td><td>${esc(touch ? t : k)}</td><td>${esc(touch ? k : t)}</td></tr>`;
    }
    return h + "</table>";
  }
  function menuAction(a) {
    if (a === "srstrip") setStrip(!prefs.strip);
    else if (a === "srclock") setClock(!SR.showClock);
    else return false;
    return true;
  }

  window.SRControls = { prefs, SECTIONS, list: () => SECTIONS, strip, stripOn: () => prefs.strip, setStrip, setClock, menuHTML, menuAction };
  SR.register("controls", { order: 0, hud, key });
})();
