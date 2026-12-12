// Settings: Esc opens it (C jumps straight to Co-op). Tabs for co-op, gameplay controls, sound and
// how to work the menu itself. Solo play pauses while it is open; co-op keeps running.
// In the Sea Roads (window.SR.active) the island's own tabs (Gear, Bestiary) are hidden, the Controls tab lists the
// Sea Roads' controls with its settings (js/sr_controls.js: SRControls.menuHTML / menuAction), the Co-op notes are the
// sea's, and the menu opens on Controls the first time (then on whichever tab was last used there).
(function () {
  const M = (window.Menu = { open: false, tab: "coop", srTab: "controls", el: null, openedAt: 0 });
  const sea = () => !!(window.SR && SR.active);
  const TABS = [["gear", "Gear"], ["book", "Bestiary"], ["coop", "Co-op"], ["controls", "Controls"], ["sound", "Sound"], ["menu", "Menu"]];
  const CONTROLS = [
    ["Move", "W A S D  /  Arrow keys"], ["Run", "Shift (hold)"], ["Attack", "J  /  Left click. Press again mid-swing to chain a combo"],
    ["Dodge roll", "Space  /  K  /  Right click. Roll just as a blow lands for a perfect dodge"],
    ["Switch weapon", "Q  /  R  /  Mouse wheel"], ["Pick a weapon", "1 – 9, 0"], ["Talk / use", "E  /  Enter"],
    ["Ultimate", "Land 3 combo finishers, then finish again"], ["Heal (from your items)", "H"], ["Talisman (super attack)", "T  (Y to choose)"], ["Inventory", "I"], ["Mute", "M"], ["Settings", "Esc"], ["Co-op", "C"],
  ];
  const MENU_KEYS = [["Open / close", "Esc"], ["Next / previous tab", "Tab  /  Shift+Tab  (or ← →)"], ["Co-op tab", "C"], ["Join with a code", "Type it, then Enter"], ["Buttons", "Click"]];

  M.build = function () {
    const el = (M.el = document.createElement("div"));
    el.id = "menu";
    el.innerHTML = `<div class="mn-box">
      <div class="mn-head"><span class="mn-title">SETTINGS</span><button class="mn-x" data-a="close">${window.TouchPad && TouchPad.enabled ? "✕ Close" : "Esc ✕"}</button></div>
      <div class="mn-tabs">${TABS.map(([k, n]) => `<button class="mn-tab" data-tab="${k}">${n}</button>`).join("")}</div>
      <div class="mn-page" data-page="gear"><div class="mn-gearwrap"></div></div>
      <div class="mn-page" data-page="book"><div class="mn-bookwrap"></div></div>
      <div class="mn-page" data-page="coop">
        <p class="mn-note">Play with up to two friends over the internet. One of you hosts and shares the 5-letter code; the others join with it.</p>
        <div class="mn-row"><button data-a="host">Host a game</button><button data-a="leave">Leave co-op</button></div>
        <div class="mn-row"><input class="mn-code" maxlength="5" placeholder="CODE" spellcheck="false" autocomplete="off"><button data-a="join">Join</button></div>
        <div class="mn-status"></div>
        <ul class="mn-list mn-isle">
          <li>The host leads: when anyone uses a door, gate or exit, the whole party goes.</li>
          <li>Creatures fight whoever is closest. Two heroes face 1.75× the creatures and three face 2.5×, spread wider and a little tougher. Bosses get one health bar per hero.</li>
          <li>Fall in battle and you are knocked down. A partner revives you by standing over you and holding E (USE on a phone) for 3 seconds; you get up with half your hearts. If everyone falls, the area starts over.</li>
          <li>Berries heal whoever grabs them. Pele's shrine gives the Ember Heel to you both.</li>
          <li>The host wears red, the second hero gold and the third teal; arrows in their colour at the screen edge point to partners off screen.</li>
        </ul>
        <ul class="mn-list mn-sea">
          <li>Everyone must be on the Sea Roads: a friend on the island can't join a sea game, or the other way round.</li>
          <li>You sail the host's sea: the host's clock, tide, wind and weather are everyone's.</li>
          <li>Your own save keeps your own sea; when co-op ends you are back in it.</li>
        </ul>
      </div>
      <div class="mn-page" data-page="controls"></div>
      <div class="mn-page" data-page="sound">
        <div class="mn-row mn-vol"><span>Volume</span><input type="range" min="0" max="100" value="100" data-a="vol"><span class="mn-volv">100%</span></div>
        <div class="mn-row"><button data-a="mute">Mute</button></div>
      </div>
      <div class="mn-page" data-page="menu"><div class="mn-row"><button data-a="save">Save game</button><button data-a="quit">Quit to title</button></div><table class="mn-table">${MENU_KEYS.map(([a, k]) => `<tr><td>${a}</td><td>${k}</td></tr>`).join("")}</table></div>
    </div>`;
    const st = document.createElement("style");
    st.textContent = `#menu{position:fixed;inset:0;display:none;align-items:center;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);justify-content:center;background:rgba(8,6,12,.55);z-index:40;font:16px 'Pixelify Sans',monospace;color:#fff6dc}
      #menu .mn-box{width:min(560px,calc(100vw - 32px));max-height:calc(100vh - 32px);max-height:calc(100dvh - 16px);overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;background:#140c16;border:3px solid #f2d070;box-shadow:0 0 0 3px #2a1a2e;padding:16px 18px}
      #menu .mn-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;position:sticky;top:-16px;background:#140c16;z-index:1;padding-top:2px}
      #menu .mn-title{color:#f2d070;font-size:24px;letter-spacing:3px}
      #menu .mn-x{cursor:pointer;color:#c8b890;min-width:48px;min-height:40px;font-size:16px}
      #menu .mn-tabs{display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap}
      #menu button{font:inherit;background:#3a2a3e;color:#fff6dc;border:2px solid #6a5070;padding:5px 10px;cursor:pointer}
      #menu button:hover,#menu .mn-tab.on{border-color:#f2d070;color:#f2d070}
      #menu .mn-page{display:none}#menu .mn-page.on{display:block}
      #menu .mn-row{display:flex;gap:8px;margin:10px 0;align-items:center}
      #menu .mn-row button{flex:1}
      #menu .mn-code{width:110px;font:inherit;font-size:20px;text-transform:uppercase;letter-spacing:4px;background:#0c0810;color:#f2d070;border:2px solid #6a5070;padding:4px 8px}
      #menu .mn-status{min-height:22px;color:#a8e8d8}
      #menu .mn-big{color:#f2d070;font-size:30px;letter-spacing:6px}
      #menu .mn-note{margin:0 0 6px;color:#e8dcc0}
      #menu .mn-list{margin:10px 0 0;padding-left:18px;color:#c8bca0;font-size:14px;line-height:1.45}
      #menu .mn-table{width:100%;border-collapse:collapse}
      #menu .mn-dim{color:#a89880;font-size:13px}
      #menu .mn-beast{padding:5px 0;border-bottom:1px solid #2e2234;font-size:14px}
      #menu .mn-bookwrap{max-height:72vh;overflow:auto}
      #menu .mn-gear{display:flex;flex-direction:column;gap:5px;margin-top:6px}
      #menu .mn-armor{display:flex;align-items:center;gap:8px;text-align:left;background:#1a1220;border:1px solid #4a3a50;color:#f4e6c8;padding:6px 8px;font:inherit;cursor:pointer}
      #menu .mn-armor.on{border-color:#f2d070;background:#2a1e30}
      #menu .mn-armor i{width:10px;height:14px;display:inline-block;border:1px solid #0c0810}
      #menu .mn-armor span{flex:0 0 auto;min-width:120px} #menu .mn-armor small{color:#a89880;font-size:12px}
      #menu .mn-shards{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:4px;font-size:13px}
      #menu .mn-shard i{display:inline-block;width:6px;height:9px;margin-right:5px;transform:rotate(45deg) scale(0.8)}
      #menu .mn-table td{padding:5px 6px;border-bottom:1px solid #2e2234;vertical-align:top}
      #menu .mn-table td:first-child{color:#f2d070;white-space:nowrap;width:34%}
      #menu .mn-vol input{flex:1}
      #menu .mn-togs{display:flex;flex-direction:column;gap:6px;margin:0 0 10px}
      #menu .mn-tog{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:44px;text-align:left}
      #menu .mn-tog b{font-weight:600;color:#a89880;min-width:36px;text-align:right}
      #menu .mn-tog.on b{color:#f2d070}
      #menu .mn-ctl td{font-size:14px;line-height:1.35}
      #menu .mn-ctl td:first-child{white-space:normal;width:32%}
      #menu .mn-ctl td:nth-child(3){color:#a89880}
      #menu .mn-ctl .mn-cols td{color:#a89880;font-size:12px;border-bottom:1px solid #4a3a50;padding-top:0}
      #menu .mn-ctl .mn-sec td{color:#a8e8d8;font-size:15px;padding-top:12px;border-bottom:1px solid #4a3a50;width:auto}
      @media (max-width:560px){#menu .mn-ctl td{font-size:13px;padding:4px 3px}}`;
    document.head.appendChild(st); document.body.appendChild(el);
    el.addEventListener("click", (e) => {
      const t = e.target, a = t.dataset && t.dataset.a, tab = t.dataset && t.dataset.tab;
      if (e.target === el) { if (performance.now() - M.openedAt > 450) M.toggle(false); return; }   // (not the tap that opened it)
      if (tab) return M.show(tab);
      if (a === "close") M.toggle(false);
      else if (a === "host") Net.host();
      else if (a === "join") Net.join(el.querySelector(".mn-code").value);
      else if (a === "leave") Net.leave();
      else if (a === "save") { if (window.SR && SR.active) SR.save(); else window.Game && Game.save(); t.textContent = "Saved"; setTimeout(() => (t.textContent = "Save game"), 1200); }
      else if (a === "quit") { M.toggle(false); if (window.SR && SR.active) SR.exit(); else window.Game && Game.quit(); }
      else if (a === "mute") { window.Ambience && Ambience.toggleMute(); M.refresh(); }
      else if (a && window.SRControls && SRControls.menuAction(a)) M.refresh();
    });
    el.querySelector('[data-a="vol"]').addEventListener("input", (e) => { const v = +e.target.value; window.Ambience && Ambience.setVolume(v / 100); el.querySelector(".mn-volv").textContent = v + "%"; });
    el.querySelector(".mn-code").addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") Net.join(e.target.value); if (e.key === "Escape") M.toggle(false); });
    M.show(cur());
  };
  // before a game is running (the title screen), only the tabs that make sense there are offered
  const titleTabs = ["controls", "sound"];
  const onTitle = () => !!(window.Title && Title.open);
  const seaTabs = ["coop", "controls", "sound", "menu"];        // (gear and the bestiary are the island's)
  const usable = (k) => (onTitle() ? titleTabs.includes(k) : sea() ? seaTabs.includes(k) : true);
  const cur = () => (sea() ? M.srTab : M.tab);
  M.show = function (tab) {
    if (!usable(tab)) tab = onTitle() ? titleTabs[0] : sea() ? "controls" : titleTabs[0];
    for (const b of M.el.querySelectorAll(".mn-tab")) b.style.display = usable(b.dataset.tab) ? "" : "none";
    if (sea()) M.srTab = tab; else M.tab = tab;
    for (const b of M.el.querySelectorAll(".mn-tab")) b.classList.toggle("on", b.dataset.tab === tab);
    for (const p of M.el.querySelectorAll(".mn-page")) p.classList.toggle("on", p.dataset.page === tab);
    M.refresh();
  };
  M.toggle = function (v, tab) {
    if (!M.el) M.build();
    M.open = v === undefined ? !M.open : v;
    if (M.open) M.openedAt = performance.now();
    M.el.style.display = M.open ? "flex" : "none";
    if (M.open) M.show(tab || cur()); else if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  };
  // keys while the menu is open (returns true if the menu used the key)
  M.key = function (e) {
    if (e.code === "Escape") { M.toggle(false); return true; }
    const i = TABS.findIndex(([k]) => k === cur());
    if (e.code === "Tab" || e.code === "ArrowRight" || e.code === "ArrowLeft") { e.preventDefault(); const d = e.code === "ArrowLeft" || (e.code === "Tab" && e.shiftKey) ? -1 : 1; let j = i; for (let n = 0; n < TABS.length; n++) { j = (j + d + TABS.length) % TABS.length; if (usable(TABS[j][0])) break; } M.show(TABS[j][0]); return true; }
    if (e.code === "KeyC" && usable("coop")) { M.show("coop"); return true; }
    return true;   // nothing reaches the game while the menu is open
  };
  M.refresh = function () {
    if (!M.el) return;
    // the Controls page and the co-op notes: the island's, or the Sea Roads'
    const S = sea() && window.SRControls, cp = M.el.querySelector('[data-page="controls"]'), want = S ? "sea" : "isle";
    if (cp && (cp.dataset.kind !== want || S)) { cp.dataset.kind = want; cp.innerHTML = S ? SRControls.menuHTML() : `<table class="mn-table">${CONTROLS.map(([a, k]) => `<tr><td>${a}</td><td>${k}</td></tr>`).join("")}</table>`; }
    for (const l of M.el.querySelectorAll(".mn-isle")) l.style.display = sea() ? "none" : "";
    for (const l of M.el.querySelectorAll(".mn-sea")) l.style.display = sea() ? "" : "none";
    const tab = cur();
    const gw = M.el.querySelector(".mn-gearwrap"); if (gw && window.Gear && tab === "gear" && !sea()) Gear.renderTab(gw);
    const bw = M.el.querySelector(".mn-bookwrap"); if (bw && window.Gear && tab === "book" && !sea()) Gear.renderBook(bw);
    const s = M.el.querySelector(".mn-status"), N = window.Net;
    const code = N && N.role === "host" && N.code && N.count() < N.MAX ? `<div class="mn-big">${N.code}</div>` : "";
    s.innerHTML = code + ((N && N.status) || "Playing solo.");
    const mb = M.el.querySelector('[data-a="mute"]'); if (mb) mb.textContent = window.Ambience && Ambience.muted ? "Unmute" : "Mute";
  };
})();
