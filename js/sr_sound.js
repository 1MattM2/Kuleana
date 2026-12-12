// Nā Ala Kai: what the boat, the sea and the fish sound like. The sounds themselves are synthesized in js/audio.js
// (the "sr_" sounds and the Sea Roads beds); this module listens to the rest of the mode each frame and tells it what
// is happening: it fills SR.mix (Ambience.srMix, the beds' levels) and fires the one-shots of the moment, each from
// where it happens (Ambience.sfxAt: louder near the boat, panned to its side, dulled with distance).
// It only reads the other modules, and every read is guarded: any of them may be missing, or not built yet.
//
// window.SRSound:
//   at(kind, x, y, vol)    a sound from a place in the world (game px)
//   crew(kind, x, y)       a crewman speaking, wordless (the words go on screen): "aye", "ok", "call", "hey", "hmm",
//                          "grunt", "laugh"; from the helm (her stern) unless placed
//   splash(x, y, size)     a fish breaking the water: size 0..1 (a sip, a small fish, a big one crashing back)
//   hush(secs)             no crew reactions for a while (a module speaking for the crew itself)
(function () {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const Amb = () => window.Ambience || null;
  const R = Math.random, TAU = Math.PI * 2;
  const st = { sheet: null, acc: 0, sqT: 0, furlTo: null, boomS: 0, heave: null, rise: 0, shoreT: 0, shore: 0, landPan: 0, ringN: 0, ringT: 0, dimT: 0, flyT: 0, birdT: 0, mode: "idle", crewT: 0, hushT: 0, lastLog: 0 };
  const seen = new WeakSet();

  function at(kind, x, y, vol) { const A = Amb(); return !!(A && A.sfxAt && A.sfxAt(kind, x, y, vol)); }
  function helm() { const H = window.SRBoat; if (H && H.stern) return H.stern(); const B = window.SR && SR.boat; return B ? { x: B.x, y: B.y } : { x: 0, y: 0 }; }
  function crew(kind, x, y) { if (x === undefined) { const h = helm(); x = h.x; y = h.y; } return at("sr_crew_" + kind, x, y, 0.9); }
  function splash(x, y, size) {
    size = clamp(+size || 0, 0, 1);
    return at(size < 0.2 ? "sr_dimple" : size < 0.55 ? "sr_fsplash" : size < 0.85 ? "sr_reenter_s" : "sr_reenter", x, y, 0.5 + 0.5 * size);
  }
  // a crew reaction, now and then (not every time: a crew that comments on everything gets old)
  function react(S, kind, p, delay) {
    if (S.time < st.hushT || S.time < st.crewT || R() > p) return;
    st.crewT = S.time + 4;
    setTimeout(() => { if (window.SR && SR.active) crew(kind); }, (delay || 0) * 1000);
  }

  // where the land lies (a few times a second): how much of it is near, and on which side
  function shoreScan(S, B) {
    const W = window.SRWorld; if (!W || !W.isLand || S.time < st.shoreT) return;
    st.shoreT = S.time + 0.5;
    let land = 0, tot = 0, vx = 0; const k0 = (S.VW || 480) / 480;      // (out to about a screen and a half)
    for (const r0 of [140, 300, 520]) for (let k = 0; k < 12; k++) {
      const r = r0 * k0;
      const a = (k / 12) * TAU, x = B.x + Math.cos(a) * r, y = B.y + Math.sin(a) * r, w = 1 / (1 + r0 / 220);
      tot += w; let l = false; try { l = !!W.isLand(x, y); } catch (e) { l = false; }
      if (l) { land += w; vx += Math.cos(a) * w; }
    }
    st.shore = clamp((land / tot) * 3, 0, 1); st.landPan = land > 0 ? clamp(vx / land, -1, 1) : 0;
  }

  // the last second of the sheet and the helm, sampled every tenth of a second (for "how far has it moved lately")
  const HS = [];
  function hist(S) {
    const B = S.boat;
    if (!HS.length || S.time - HS[HS.length - 1].t >= 0.1) { HS.push({ t: S.time, sheet: B.sheet, rud: B.rud }); if (HS.length > 12) HS.shift(); }
  }
  function past(secs, k) {
    const B = SR.boat, t = SR.time - secs;
    for (let i = HS.length - 1; i >= 0; i--) if (HS[i].t <= t) return Number.isFinite(HS[i][k]) ? HS[i][k] : B[k];
    return HS.length && Number.isFinite(HS[0][k]) ? HS[0][k] : B[k];
  }
  function update(dt, S) {
    const B = S.boat, A = Amb(); if (!B || !A || !S.env || dt <= 0) return;
    const E = S.env, m = S.mix, Bt = window.SRBoat, WPX = (Bt && Bt.WIND_PX) || 100;
    // ---- the mix
    const aws = B.aw && Number.isFinite(B.aw.s) ? B.aw.s / WPX : E.wind.speed;
    if (m.wind === undefined) m.wind = Math.min(1.3, aws * 0.95);
    m.aws = aws; m.gust = clamp(E.wind.gust / 0.6, 0, 1);
    m.windPan = Math.cos(E.wind.from) * 0.6;           // (screen: 0 rad is east, the right ear)
    m.swell = window.SRTime && SRTime.swell ? SRTime.swell(S.clock.t, S.seed).h : 0.5;
    if (Number.isFinite(B.heave)) { if (st.heave !== null) { const hv = (B.heave - st.heave) / dt; st.rise += (clamp(-hv / 1.2, -1, 1) - st.rise) * Math.min(1, dt * 6); } st.heave = B.heave; }
    m.rise = st.rise;                                  // (+: she is lifting; heave grows downward on screen)
    m.speed = clamp(Math.abs(B.vf || 0) / 70, 0, 1.2);
    const furl = clamp(B.furl || 0, 0, 1);
    m.furl = furl; m.luff = clamp((B.luff || 0) * (1 - furl), 0, 1);
    m.draw = clamp((B.fill || 0) * (1 - furl) * (1 - clamp((B.luff || 0) * 2, 0, 1)), 0, 1);
    shoreScan(S, B);
    m.shore = st.shore;
    if (m.surf === undefined) { const W = window.SRWorld; m.surf = W && W.surfAt ? W.surfAt(B.x, B.y) : 0; }
    m.surf = Math.max(m.surf || 0, st.shore * 0.5); m.surfPan = st.landPan;
    m.deep = clamp(((B.depth || 0) - 4) / 20, 0, 1);
    m.night = clamp((0.62 - E.light) / 0.4, 0, 1);
    m.whales = E.season && E.season.index === 1 ? 1 : 0;      // the humpbacks winter here (Hoʻoilo)
    const Wx = (window.SRWorld && SRWorld.weather) || {}; m.rain = Math.max(m.rain || 0, Wx.rain || 0);
    m.paused = S.paused ? 1 : 0;
    // the rod
    const Ag = S.angle, F = Ag && Ag.F;
    if (Ag && Ag.mode === "fight" && F) {
      m.fight = 1; m.reel = Math.max(0, F.reelV || 0); m.drag = Math.max(0, F.slip || 0);
      m.sing = clamp(((F.Tv !== undefined ? F.Tv : F.T) - 0.8) / 0.2, 0, 1);
    } else if (Ag && Ag.mode === "bite" && Ag.bite && Ag.bite.load > 0) { m.drag = 2.5; }
    else if (Ag && Ag.mode === "wait" && Ag.in) { m.reel = (Ag.in.reel || 0) * 1.2; }
    // bait boiling under the birds
    const FS = window.SRFish, Fz = FS && FS.frenzy;
    if (Fz && Fz.t < Fz.dur) { const d = Math.hypot(Fz.x - B.x, Fz.y - B.y), ramp = Math.min(1, Fz.t / 3, (Fz.dur - Fz.t) / 4); m.boil = Math.pow(clamp(1 - d / 750, 0, 1), 1.5) * ramp; m.boilPan = clamp((Fz.x - B.x) / 300, -0.85, 0.85); }
    if (S.paused) return;

    // ---- the rig
    // the sheet through its block: hauled in it squeaks, eased out it runs (Nalu trimming sounds the same)
    // (your own hand on it, keys or slider, is heard as you trim; Nalu's small constant adjustments are not: only a real
    // pull or ease of the sheet, more than an eighth of its run in half a second, and then not again for a few seconds)
    hist(S);
    if (st.sheet !== null && Number.isFinite(B.sheet)) {
      const d = B.sheet - st.sheet, H = window.SRHelm && SRHelm.state, mine = !B.auto && !(B.cmd && B.cmd.trim) && !(H && H.spill);
      if (mine) {
        st.acc += Math.abs(d);
        if (st.acc > 0.07 && S.time > st.sqT) { st.acc = 0; st.sqT = S.time + 0.12; at(d < 0 ? "sr_block" : R() < 0.5 ? "sr_ease" : "sr_block", B.x, B.y, d < 0 ? 0.8 : 0.6); if (d < 0 && R() < 0.25) at("sr_rope", B.x, B.y, 0.5); }
      } else {
        st.acc = 0;
        const d5 = B.sheet - past(0.5, "sheet");
        if (Math.abs(d5) > 0.12 && S.time > st.sqT) { st.sqT = S.time + 3; at(d5 < 0 ? "sr_block" : "sr_ease", B.x, B.y, d5 < 0 ? 0.7 : 0.5); }
      }
    }
    st.sheet = B.sheet;
    // the helm put over (by Nalu or by you): the tiller groans, on a deliberate swing only (more than 0.6 of its travel
    // inside 0.4 s), and not again for a few seconds: a steady helm's small corrections are quiet
    if (Number.isFinite(B.rud)) {
      const dr = Math.abs(B.rud - past(0.4, "rud"));
      if (dr > 0.6 && S.time > (st.tilT || 0)) { st.tilT = S.time + 4 + R() * 2; const h = helm(); at("sr_tiller", h.x, h.y, 0.7); }
    }
    // the halyard: hoisting is hauled hand over hand, lowering lets it run
    if (st.furlTo !== null && B.furlTo !== st.furlTo) at(B.furlTo ? "sr_lower" : "sr_hoist", B.x, B.y, 0.9);
    st.furlTo = B.furlTo;
    // the boom coming across: a crash in a breeze, a soft swing in a calm
    const bs = (B.boom || 0) > 0.06 ? 1 : (B.boom || 0) < -0.06 ? -1 : 0;
    if (bs && st.boomS && bs !== st.boomS && furl < 0.5) at("sr_gybe", B.x, B.y, 0.25 + 0.75 * clamp(aws * (B.fill || 0.5) * 1.4, 0, 1));
    if (bs) st.boomS = bs;
    // a loaded rig groans now and then when she is pressed
    if (m.draw > 0.5 && aws > 0.7 && R() < dt * 0.25) at("sr_rope", B.x, B.y, 0.4 + 0.4 * m.draw);

    // ---- fish and birds (their own modules draw the splashes; each new one is heard here)
    if (FS) {
      const ringFree = !A._srSince || A._srSince() > 0.25;     // (the hooked fish's splashes are the rod's own)
      if (S.time > st.ringT) { st.ringT = S.time + 1; st.ringN = 0; }
      for (const q of FS.rings || []) {
        if (seen.has(q)) continue; seen.add(q);
        if ((q.t || 0) > 0.1 || st.ringN >= 6) continue;
        const r = q.r || 2; if (r < 2.5 || (r >= 4 && !ringFree)) continue;     // (the small rings are the lure's and the flying fish's: they have their own sounds)
        st.ringN++; splash(q.x, q.y, r <= 5.2 ? 0.4 : r <= 7.5 ? 0.7 : 0.9);
      }
      if (S.time > st.dimT) for (const q of FS.ripples || []) {
        if (seen.has(q)) continue; seen.add(q);
        if ((q.t || 0) > 0.1 || Math.hypot(q.x - B.x, q.y - B.y) > (S.VW || 480) * 0.7 || R() < 0.75) continue;
        at("sr_dimple", q.x, q.y, q.big ? 0.6 : 0.35); st.dimT = S.time + 1 + R() * 1.5; break;
      }
      for (const q of FS.flyers || []) {
        if (seen.has(q) || (q.t || 0) < 0) continue; seen.add(q);
        if (S.time > st.flyT) { st.flyT = S.time + 0.22; at("sr_flyfish", q.x, q.y, 0.7); }
      }
      const birds = FS.birds || [];
      if (birds.length) {
        if (S.time > st.birdT) { const b = birds[(R() * birds.length) | 0]; if (b && !b.leave) at(R() < 0.6 ? "sr_tern" : "sr_noddy", b.x, b.y, 0.75); st.birdT = S.time + (0.8 + R() * 2.2) / Math.sqrt(Math.max(1, birds.length) / 3); }
        for (const b of birds) if (b.dive > 0 && !seen.has(b)) { seen.add(b); at("sr_dive", b.x, b.y, 0.5); } else if (!(b.dive > 0) && seen.has(b)) seen.delete(b);
      }
    }

    // ---- the crew answering what happens on the rod
    const mode = Ag ? Ag.mode : "idle";
    if (mode !== st.mode) {
      if (mode === "fight") react(S, "call", 0.7, 0.35);                         // "hō!": a fish on
      else if (mode === "card") react(S, R() < 0.5 ? "laugh" : "aye", 0.8, 0.5);  // landed
      else if (st.mode === "fight" && mode === "idle") react(S, "hmm", 0.6, 0.6);  // lost
      st.mode = mode;
    }
  }
  function init(S) { HS.length = 0; st.rud = undefined; st.racc = 0; st.sheet = null; st.furlTo = null; st.heave = null; st.boomS = 0; st.rise = 0; st.shoreT = 0; st.mode = "idle"; st.crewT = 0; st.hushT = 0; }

  window.SRSound = { at, crew, splash, hush: (secs) => { if (window.SR) st.hushT = SR.time + (secs || 6); }, state: st };
  if (window.SR) SR.register("sound", { order: 95, init, update });
})();
