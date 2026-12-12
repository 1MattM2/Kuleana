// Ambient soundscape, synthesised with Web Audio (no files needed):
//  - wind that follows the same gusts that bend the plants, with a leafy rustle on top
//  - surf: a low rumble plus the hiss of each wave washing up, timed to the tide on screen
//  - river babble near the water, tropical birds calling from the trees, soft insects
//  - footsteps that change with the ground (sand, grass, stone, wooden bridge)
// Starts on the first key press or click (browsers block audio before that). M mutes.
(function () {
  const Amb = (window.Ambience = { started: false, muted: false, scene: "island" });
  Amb._ac = () => ac; Amb._master = () => master;
  let ac, master, wet, windG, windF, rustleG, surfG, washG, riverG, bugG, bugLfoG, droneG, lapG, cicG, cicF, rumbleG, humG;
  let nextAtmo = 0;
  let nextBird = 0, proxT = 0, oceanProx = 0, riverProx = 0, nearTrees = 1;
  let NB = null;      // the standing noise loops' buffers (the Sea Roads' beds share them)

  function noiseBuffer(type, secs) {
    const n = ac.sampleRate * secs, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    let last = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (type === "brown") { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else if (type === "pink") { b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.95 * b2 + w * 0.048; d[i] = (b0 + b1 + b2 + w * 0.02) * 1.6; }
      else d[i] = w;
    }
    return buf;
  }
  function loop(buf) { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * buf.duration); return s; }
  function gain(v) { const g = ac.createGain(); g.gain.value = v; return g; }
  function filt(type, f, q) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || 0.7; return b; }
  // Ambience levels are steered every frame; scheduling an automation event on ~15 params 60 times a
  // second floods the audio thread's event lists. Only schedule when the target really moves.
  // What each param was last steered to is kept HERE, not as a property on the AudioParam: WebKit (Safari)
  // hands out a fresh AudioParam wrapper whenever its garbage collector has dropped the old one, so anything
  // stored on `windG.gain` vanished every few seconds; every ambience layer then looked unwanted at once and
  // was unplugged (sleepLayers) for a quarter of a second: the waves and the wind cutting out. The map also
  // holds each param strongly, so its wrapper (and its identity) lives as long as the game does. Only the
  // standing graph's params are steered with set(), so the map stays small.
  const PST = new Map();
  const pst = (p) => { let q = PST.get(p); if (!q) PST.set(p, (q = { tgt: undefined, at: -1, on: -1e9 })); return q; };
  const set = (p, v, tc) => {
    const now = ac.currentTime, q = pst(p), last = q.tgt;
    if (last !== undefined && Math.abs(v - last) <= Math.max(0.0015, Math.abs(last) * 0.03) && now - q.at < 0.5) return;
    q.tgt = v; q.at = now; if (v > 0) q.on = now;
    p.setTargetAtTime(v, now, tc || 0.25);
  };
  // A cheap algorithmic reverb (parallel feedback-delay combs behind two allpass diffusers), all of it
  // computed on the audio thread itself. It replaces the long ConvolverNodes: Chrome renders the tail of a
  // long convolution on a low-priority helper thread, and whenever the game stalled that thread starved and
  // the sound broke up and dropped in and out.
  function verb(decay, bright) {
    const inp = ac.createGain(), out = ac.createGain(); out.gain.value = 0.42;
    let head = inp;
    for (const f of [700, 1900]) { const ap = ac.createBiquadFilter(); ap.type = "allpass"; ap.frequency.value = f; ap.Q.value = 0.6; head.connect(ap); head = ap; }
    [0.0297, 0.0371, 0.0411, 0.0437, 0.0533, 0.0617].forEach((len, k) => {
      const d = ac.createDelay(0.2), lp = ac.createBiquadFilter(), fb = ac.createGain();
      d.delayTime.value = len * 1.4; lp.type = "lowpass"; lp.frequency.value = bright; lp.Q.value = -3;   // (dB: no resonant peak, or the loop rings)
      fb.gain.value = Math.pow(10, (-3 * len * 1.4) / decay);
      head.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d);
      if (ac.createStereoPanner) { const pn = ac.createStereoPanner(); pn.pan.value = k % 2 ? 0.6 : -0.6; lp.connect(pn); pn.connect(out); } else lp.connect(out);
    });
    return { inp, out };
  }
  // Ambience layers that are silent for the scene are unplugged from the output entirely, so the audio
  // thread stops computing them (a gain of 0 still costs the whole chain behind it); they plug back in the
  // moment they're wanted.
  const layers = [];
  const layer = (g, outs) => { layers.push({ g, outs, on: true, q: pst(g.gain) }); return g; };
  let sleepT = 0;
  function sleepLayers() {
    const now = ac.currentTime; if (now < sleepT) return; sleepT = now + 0.25;
    for (const L of layers) {
      const q = L.q, want = (q.tgt || 0) > 0;
      if (want && !L.on) { for (const o of L.outs) L.g.connect(o); L.on = true; }
      else if (!want && L.on && q.tgt !== undefined && now - q.on > 4) { L.g.disconnect(); L.on = false; }
    }
  }

  // ---- letting go of finished sounds
  // Every sound is a little chain of nodes (sources, filters, envelopes, a panner) plugged into a shared bus.
  // When its sources finish, Chrome drops the chain by itself; Safari (WebKit) leaves it plugged in, and the
  // bus goes on pulling every chain it has ever been given, each render quantum, for good. The audio work
  // then grows the whole time you play (measured: 7% of the audio thread at the start of a fight, 24% six
  // minutes on, still climbing) until Safari's audio thread, which has only 2.7ms per quantum, can't keep up
  // and the sound breaks up and cuts in and out, worst in the busiest moments. So the game unplugs each sound
  // itself: the nodes built together (one sound, or one frame's worth) form a group, and once every source in
  // it has ended (and a moment more for the tails) the whole group is disconnected.
  let keep = 0, pend = null;
  const Rel = (Amb._rel = { groups: 0, open: 0, freed: 0 });   // (for measuring)
  function track(n) {
    if (keep) return;
    if (!pend) { pend = { nodes: [], srcs: 0, ended: 0, done: false }; Rel.groups++; Rel.open++; const g = pend; queueMicrotask(() => { if (pend === g) pend = null; settle(g, 0); }); }
    const g = pend; g.nodes.push(n);
    if (n.start) { g.srcs++; n.addEventListener("ended", () => { g.ended++; settle(g, 1500); }, { once: true }); }
  }
  function settle(g, wait) {
    if (g.done || pend === g) return;
    if (g.srcs && g.ended < g.srcs) { if (!g.cap) g.cap = setTimeout(() => free(g), 90000); return; }   // (a source never started: let go after a while anyway)
    g.done = true; setTimeout(() => free(g), g.srcs ? wait : 8000);
  }
  function free(g) {
    if (g.freed) return; g.freed = true; clearTimeout(g.cap); Rel.open--; Rel.freed += g.nodes.length;
    for (const n of g.nodes) { try { n.disconnect(); } catch (e) {} }
    g.nodes.length = 0;
  }
  Amb.start = function () {
    if (Amb.started) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    // a slightly larger audio buffer than the default: a stall on the main thread (building an area, a
    // busy fight) no longer starves the sound card, which is what made the sound cut in and out
    const touch = window.TouchPad && TouchPad.enabled;
    try { ac = new AC({ latencyHint: touch ? "playback" : 0.16 }); } catch (e) { ac = new AC(); }   // a deeper buffer rides out stalls
    Amb.started = true;
    // every node a sound builds is counted (see the budget in Amb.sfx), and let go of once it has played
    for (const m of ["createGain", "createBiquadFilter", "createBufferSource", "createOscillator", "createStereoPanner", "createWaveShaper", "createDelay"]) { const f = ac[m] && ac[m].bind(ac); if (f) ac[m] = (...a) => { Amb._made(); const n = f(...a); track(n); return n; }; }
    keep++;          // (all that Amb.start builds is the standing graph: the ambience beds and the reverb; it stays)
    master = gain(0);
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 4; lim.ratio.value = 6; lim.attack.value = 0.003; lim.release.value = 0.12;   // (gentler: a hard, slow limiter ducked everything after a big hit)
    master.connect(lim); lim.connect(ac.destination);
    Amb._lim = lim;   // (for measuring)
    set(master.gain, Amb.muted ? 0 : 0.7 * Amb.volume, 0.08);
    // small outdoor "space" for the birds
    const amv = verb(1.5, 3200); wet = gain(0.25); wet.connect(amv.inp); amv.out.connect(master);

    const white = noiseBuffer("white", 3), pink = noiseBuffer("pink", 4), brown = noiseBuffer("brown", 5);
    NB = { white, pink, brown };
    // wind
    windF = filt("bandpass", 420, 0.5); windG = gain(0);
    loop(pink).connect(windF); windF.connect(windG); windG.connect(master);
    rustleG = gain(0); const rf = filt("highpass", 2600, 0.6);
    loop(white).connect(rf); rf.connect(rustleG); rustleG.connect(master);
    // surf
    surfG = gain(0); const sf = filt("lowpass", 520, 0.6);
    loop(brown).connect(sf); sf.connect(surfG); surfG.connect(master);
    washG = gain(0); const wf = filt("bandpass", 1500, 0.4);
    loop(white).connect(wf); wf.connect(washG); washG.connect(master);
    // river
    riverG = gain(0); const rvf = filt("bandpass", 900, 1.4), rvm = gain(0.6), rvl = ac.createOscillator();
    rvl.frequency.value = 5.3; const rvlg = gain(0.35); rvl.connect(rvlg); rvlg.connect(rvm.gain); rvl.start();
    loop(pink).connect(rvf); rvf.connect(rvm); rvm.connect(riverG); riverG.connect(master);
    // insects: a soft high buzz that pulses
    bugG = gain(0); const bf = filt("bandpass", 5400, 9), bm = gain(0.5), bl = ac.createOscillator();
    bl.type = "square"; bl.frequency.value = 24; bugLfoG = gain(0.5); bl.connect(bugLfoG); bugLfoG.connect(bm.gain); bl.start();
    loop(white).connect(bf); bf.connect(bm); bm.connect(bugG); bugG.connect(master);
    // sea cave: a deep hum and water lapping in the dark
    droneG = gain(0); const df = filt("lowpass", 150, 0.8), dosc = ac.createOscillator(), dog = gain(0.05);
    dosc.frequency.value = 55; dosc.connect(dog); dog.connect(droneG); dosc.start();
    loop(brown).connect(df); df.connect(droneG); droneG.connect(master); droneG.connect(wet);
    lapG = gain(0); const lf = filt("bandpass", 520, 0.9), lm = gain(0.5), ll = ac.createOscillator(), llg = gain(0.45);
    ll.frequency.value = 0.35; ll.connect(llg); llg.connect(lm.gain); ll.start();
    loop(pink).connect(lf); lf.connect(lm); lm.connect(lapG); lapG.connect(master); lapG.connect(wet);
    // jungle cicadas: band-passed noise pulsed fast, swelling in long waves
    cicG = gain(0); cicF = filt("bandpass", 4300, 5); const cm = gain(0.5), cl = ac.createOscillator(), clg = gain(0.5);
    cl.type = "square"; cl.frequency.value = 47; cl.connect(clg); clg.connect(cm.gain); cl.start();
    loop(white).connect(cicF); cicF.connect(cm); cm.connect(cicG); cicG.connect(master);
    // the volcano: a deep rumble that swells and settles, and the sleeping gate's low hum (two slow-beating tones)
    rumbleG = gain(0); const rbf = filt("lowpass", 85, 1.2); loop(brown).connect(rbf); rbf.connect(rumbleG); rumbleG.connect(master); rumbleG.connect(wet);
    humG = gain(0); for (const [f, v] of [[55, 0.5], [55.6, 0.4], [82.4, 0.25], [110.3, 0.12]]) { const o = ac.createOscillator(), og = gain(v); o.frequency.value = f; o.connect(og); og.connect(humG); o.start(); }
    const hf = filt("lowpass", 240, 0.7); humG.connect(hf); hf.connect(master); hf.connect(wet);
    for (const [g, outs] of [[windG, [master]], [rustleG, [master]], [surfG, [master]], [washG, [master]], [riverG, [master]], [bugG, [master]], [droneG, [master, wet]], [lapG, [master, wet]], [cicG, [master]], [rumbleG, [master, wet]], [humG, [hf]]]) layer(g, outs);
    nextBird = ac.currentTime + 1.5;
    keep--;
    loadLeaves(); loadThunder();
  };
  Amb.setScene = function (sc) { Amb.scene = sc; if (!(sc && sc.startsWith("sr_"))) srSilence(); if (wet) set(wet.gain, sc === "cave" || sc === "sanctum" || sc === "ruins_halls" || sc === "ruins_heart" || sc === "volcano_tubes" ? 0.7 : sc === "ruins_pass" ? 0.45 : 0.25, 0.8); };
  // a water drop falling into the pool, echoing round the cave
  Amb.drip = function () {
    if (!ac || Amb.muted || Amb.scene !== "cave" || Math.random() < 0.5) return;
    const t = ac.currentTime, f = 900 + Math.random() * 1400;
    tone(t, f * 1.6, f, 0.09, 0.05 + Math.random() * 0.04, Math.random() * 1.4 - 0.7, "sine");
  };

  Amb.volume = 1;
  Amb.toggleMute = function () {
    Amb.muted = !Amb.muted;
    if (ac) set(master.gain, Amb.muted ? 0 : 0.7 * Amb.volume, 0.2);
  };
  Amb.setVolume = function (v) { Amb.volume = Math.max(0, Math.min(1, v)); if (ac && !Amb.muted) set(master.gain, 0.7 * Amb.volume, 0.1); };

  // ---------------------------------------------------------------- birds
  function tone(t0, f0, f1, dur, vol, pan, type, vib) {
    const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null;
    o.type = type || "sine";
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
    if (vib) { const l = ac.createOscillator(), lg = gain(vib[1]); l.frequency.value = vib[0]; l.connect(lg); lg.connect(o.frequency); l.start(t0); l.stop(t0 + dur + 0.05); }
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.02, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g);
    if (p) { p.pan.value = pan; g.connect(p); p.connect(master); p.connect(wet); } else { g.connect(master); g.connect(wet); }
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  const CALLS = {
    whistle(t, v, p) { // sweet two-note whistle
      const f = 2100 + Math.random() * 700;
      tone(t, f, f * 1.25, 0.14, v, p, "sine", [28, 40]);
      tone(t + 0.2, f * 1.3, f * 0.9, 0.22, v, p, "sine", [22, 50]);
    },
    trill(t, v, p) {
      const f = 3000 + Math.random() * 900, n = 6 + ((Math.random() * 6) | 0);
      for (let i = 0; i < n; i++) tone(t + i * 0.055, f, f * 1.12, 0.045, v * 0.8, p);
    },
    dove(t, v, p) { // zebra-dove style soft coo
      const f = 560 + Math.random() * 80;
      for (let i = 0; i < 3; i++) tone(t + i * 0.42, f, f * 0.9, 0.3, v * 0.9, p, "triangle", [6, 8]);
    },
    chatter(t, v, p) { // myna chatter
      let tt = t;
      for (let i = 0; i < 5 + ((Math.random() * 4) | 0); i++) {
        const f = 1400 + Math.random() * 2600;
        tone(tt, f, f * (0.7 + Math.random() * 0.7), 0.05 + Math.random() * 0.06, v * 0.7, p, Math.random() < 0.3 ? "triangle" : "sine");
        tt += 0.08 + Math.random() * 0.07;
      }
    },
    gull(t, v, p) { // distant seabird over the surf
      tone(t, 1150, 1650, 0.16, v * 0.5, p, "sawtooth");
      tone(t + 0.18, 1600, 900, 0.3, v * 0.45, p, "sawtooth");
    },
  };

  // ---------------------------------------------------------------- combat sound effects
  // Built like a sound designer layers SFX: every swing is a smooth, Doppler-swept whoosh (no
  // hard starts, so no clicks), blades add a scrape and a short metallic ring, hits are a
  // transient + body + sub, and each element has its own texture (fire roar/crackle, electric
  // buzz/thunder, water rush/splash, stone grind, celestial air + choir, real drums for Kākau).
  let sfxBus, comp, sfxWet, skySend, white = null, pinkB = null, brownB = null, crunchCurve = null;
  function bus() {
    if (sfxBus) return sfxBus;
    keep++; try { return buildBus(); } finally { keep--; }
  }
  function buildBus() {
    comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.18;
    const makeup = ac.createGain(); makeup.gain.value = 1.1;
    sfxBus = ac.createGain(); sfxBus.connect(comp); comp.connect(makeup); makeup.connect(master); Amb._comp = comp;
    const ir0 = (secs, decay) => { const b = ac.createBuffer(2, ac.sampleRate * secs, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { lp = lp * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = lp * Math.pow(1 - i / d.length, decay); } } return b; };
    void ir0;
    // one shared room for the blows, and a longer, airier space for the sky (celestial) sends
    const rv = verb(1.6, 3800); sfxWet = ac.createGain(); sfxWet.gain.value = 0.22; sfxBus.connect(sfxWet); sfxWet.connect(rv.inp); rv.out.connect(comp);
    const rv2 = verb(2.6, 5200); skySend = ac.createGain(); skySend.gain.value = 0.9; skySend.connect(rv2.inp); rv2.out.connect(comp);
    const n = ac.sampleRate * 3;
    white = ac.createBuffer(1, n, ac.sampleRate); pinkB = ac.createBuffer(1, n, ac.sampleRate); brownB = ac.createBuffer(1, n, ac.sampleRate);
    const w = white.getChannelData(0), pk = pinkB.getChannelData(0), br = brownB.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, l = 0;
    for (let i = 0; i < n; i++) { const x = Math.random() * 2 - 1; w[i] = x; b0 = 0.997 * b0 + x * 0.029; b1 = 0.985 * b1 + x * 0.032; b2 = 0.95 * b2 + x * 0.048; pk[i] = (b0 + b1 + b2 + x * 0.02) * 2.2; l = (l + 0.02 * x) / 1.02; br[i] = l * 3.5; }
    crunchCurve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; crunchCurve[i] = Math.tanh(x * 6); }
    return sfxBus;
  }
  // --- primitives
  function src(buf, t, dur) { const s = ac.createBufferSource(); s.buffer = buf; s.start(t, Math.random() * 1.5, dur + 0.1); return s; }
  function out(node, pan, sky) {
    let n = node;
    if (pan !== undefined && ac.createStereoPanner) { const p = ac.createStereoPanner(); if (Array.isArray(pan)) { p.pan.setValueAtTime(pan[0], pan[2]); p.pan.linearRampToValueAtTime(pan[1], pan[3]); } else p.pan.value = pan; n.connect(p); n = p; }
    n.connect(bus()); if (sky) n.connect(skySend);
  }
  // amplitude envelope: rises over `att`, holds, decays exponentially to the end (never instant on swings)
  function amp(t, att, dur, peak) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); return g; }
  function filt2(type, t, f0, f1, dur, q) { const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q || 0.8; f.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur); return f; }
  function noiseLayer(buf, type, t, dur, f0, f1, q, att, peak, pan, sky) { const s = src(buf, t, dur), f = filt2(type, t, f0, f1, dur, q), g = amp(t, att, dur, peak); s.connect(f); f.connect(g); out(g, pan, sky); return f; }
  function oscLayer(type, t, f0, f1, dur, att, peak, pan, sky) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); const g = amp(t, att, dur, peak); o.connect(g); out(g, pan, sky); o.start(t); o.stop(t + dur + 0.05); return o; }
  const rnd = (a, b) => a + Math.random() * (b - a);

  // swish of air: band-passed pink noise, filter sweeps up then down (Doppler), pans across
  function whoosh(t, dur, lo, hi, peak) {
    bus();
    const dir = Math.random() < 0.5 ? -1 : 1, pan = [-0.55 * dir, 0.55 * dir, t, t + dur];
    const s = src(pinkB, t, dur), f = ac.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.1;
    f.frequency.setValueAtTime(lo, t); f.frequency.exponentialRampToValueAtTime(hi, t + dur * 0.42); f.frequency.exponentialRampToValueAtTime(lo * 0.7, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + dur * 0.42); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); out(g, pan);
    // the low "body" of a heavy object moving
    const s2 = src(brownB, t, dur), f2 = filt2("lowpass", t, lo * 0.8, hi * 0.35, dur * 0.42, 0.7), g2 = ac.createGain();
    g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(peak * 0.7, t + dur * 0.45); g2.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s2.connect(f2); f2.connect(g2); out(g2, pan);
  }
  // sharpened steel: an airy scrape along the edge and a short inharmonic ring
  function steel(t, f, peak, len) {
    noiseLayer(white, "bandpass", t, 0.22, f * 1.8, f * 3.2, 3, 0.05, peak * 2.2, rnd(-0.3, 0.3));
    for (const [m, v, d] of [[1, 1, 1], [2.32, 0.5, 0.7], [4.25, 0.28, 0.5], [6.63, 0.16, 0.35]]) oscLayer("sine", t + 0.01, f * m * rnd(0.995, 1.005), f * m * 0.97, Math.min(0.22, len || 0.22) * d, 0.006, peak * v * 0.3, rnd(-0.2, 0.2));
  }
  // contact: a fast transient + a weighty body + sub (hits are meant to be sharp)
  function impact(t, weight, pan) {
    noiseLayer(white, "lowpass", t, 0.05, 3500, 1500, 0.7, 0.001, 0.9 * weight, pan);
    noiseLayer(brownB, "bandpass", t, 0.18 + 0.1 * weight, 380, 160, 1.2, 0.002, 1.1 * weight, pan);
    oscLayer("sine", t, 120 + 30 * weight, 42, 0.22 + 0.15 * weight, 0.002, 0.9 * weight, pan);
  }
  function straw(t, peak) { for (let k = 0; k < 4; k++) noiseLayer(white, "bandpass", t + k * 0.012, 0.06, rnd(1800, 3500), 1200, 1.5, 0.002, peak * rnd(0.5, 1)); }
  // fire
  function roar(t, dur, peak) { noiseLayer(brownB, "lowpass", t, dur, 300, 900, 0.8, dur * 0.25, peak * 1.6); noiseLayer(pinkB, "bandpass", t, dur, 600, 1400, 0.9, dur * 0.3, peak * 0.9, rnd(-0.3, 0.3)); }
  function crackle(t, dur, count, peak) { for (let k = 0; k < count; k++) noiseLayer(white, "bandpass", t + Math.random() * dur, rnd(0.008, 0.022), rnd(1800, 6000), 0, 3, 0.001, peak * rnd(0.3, 1), rnd(-0.6, 0.6)); }
  // electricity: distorted saw buzz, chopped by a jittering gate, plus hiss
  function buzz(t, dur, peak) {
    bus();
    const g = amp(t, 0.01, dur, peak), gate = ac.createGain(), sh = ac.createWaveShaper(); sh.curve = crunchCurve;
    const bp = filt2("bandpass", t, 1600, 2600, dur, 0.6);
    for (const f of [rnd(70, 95), rnd(110, 140)]) { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.connect(sh); o.start(t); o.stop(t + dur + 0.05); }
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.type = "square"; lfo.frequency.setValueAtTime(rnd(28, 45), t); lfo.frequency.linearRampToValueAtTime(rnd(60, 90), t + dur); lg.gain.value = 0.5;
    gate.gain.value = 0.5; lfo.connect(lg); lg.connect(gate.gain); lfo.start(t); lfo.stop(t + dur + 0.05);
    sh.connect(bp); bp.connect(gate); gate.connect(g); out(g, rnd(-0.4, 0.4));
    noiseLayer(white, "highpass", t, dur, 4500, 7000, 0.7, 0.01, peak * 0.6);
  }
  // electricity, baked once: clustered discharge snaps riding a hard-clipped 120Hz buzz (an arc tearing the air)
  let arcB = null;
  function arcBuf() {
    if (arcB) return arcB;
    const sr = ac.sampleRate, n = Math.floor(sr * 3); arcB = ac.createBuffer(1, n, sr); const d = arcB.getChannelData(0);
    let env = 0, rate = 0, nextRate = 0, ph = 0;
    for (let i = 0; i < n; i++) {
      if (i >= nextRate) { rate = Math.random() < 0.35 ? rnd(500, 1400) : rnd(40, 220); nextRate = i + sr * rnd(0.008, 0.05); }
      if (Math.random() < rate / sr) env = Math.min(1.6, env + rnd(0.5, 1.3));
      env *= 0.9966; ph += 120 / sr;
      const v = (Math.random() * 2 - 1) * env + ((ph % 1) * 2 - 1) * 0.28 * (0.25 + env);
      d[i] = Math.tanh(v * 2.6) * 0.8;
    }
    return arcB;
  }
  function arc(t, dur, peak, f0, f1, sky) { const s = src(arcBuf(), t, dur), f = filt2("highpass", t, f0 || 1200, f1 || f0 || 1200, dur, 0.7), g = amp(t, 0.003, dur, peak); s.connect(f); f.connect(g); out(g, rnd(-0.5, 0.5), sky); }
  // electrocution: a fat tearing arc over a mains buzz, with hard snaps scattered through it and a hiss
  // that dies away (the stingray's discharge, and the Stormcaller's blows)
  function electrocute(t, len, peak) {
    arc(t, len, 1.1 * peak, 700, 2200); arc(t + 0.02, len * 0.7, 0.7 * peak, 2600, 5200); buzz(t, len, 0.75 * peak);
    zapChirp(t, 0.09, 3600, 300, 0.35 * peak);
    for (let k = 0; k < 4; k++) noiseLayer(white, "highpass", t + Math.random() * len * 0.8, 0.012, 3500, 3500, 0.7, 0.001, 0.9 * peak);
    noiseLayer(white, "highpass", t + len * 0.5, len, 6000, 4000, 0.7, 0.02, 0.18 * peak);
  }
  // leaves rustling: a crowd of tiny bright bursts (each a leaf brushing another) over a soft breath of
  // foliage. Each layer is one noise source whose loudness follows a curve of random little peaks.
  // recorded leaf rustles (js/sounds_data.js), decoded once; a short one for a blow, a long one for the finale
  const LEAF = { short: [], long: [] }; let leafLoading = false;
  // the recorded thunder crack (a real storm, CC0): decoded once
  let THUNDER = null, thunderLoading = false;
  function loadThunder() {
    if (thunderLoading || !window.SOUND_DATA || !SOUND_DATA.thunder_crack) return; thunderLoading = true;
    const bin = atob(SOUND_DATA.thunder_crack.split(",")[1]), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    ac.decodeAudioData(u8.buffer).then((ab) => { THUNDER = ab; }).catch(() => {});
  }
  // play it: a strike is the crack and the first of the roll (from just before the peak, ~1.7s); the big
  // calls play the whole thing, rolling away. A little pitch play keeps repeated strikes from sounding alike.
  function thunderRec(t, peak, short) {
    loadThunder(); if (!THUNDER) { preMiss = true; return false; }
    const s = ac.createBufferSource(); s.buffer = THUNDER; s.playbackRate.value = short ? 1.02 + Math.random() * 0.1 : 0.9 + Math.random() * 0.08;
    const off = short ? 0.85 : 0, len = short ? 1.7 : THUNDER.duration, g = ac.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak * 1.6, t + 0.012); g.gain.setValueAtTime(peak * 1.6, t + len * 0.55); g.gain.linearRampToValueAtTime(0, t + len);
    s.connect(g); out(g, (Math.random() - 0.5) * 0.3, !short); s.start(t, off, len + 0.05); return true;
  }
  function loadLeaves() {
    if (leafLoading || !window.SOUND_DATA) return; leafLoading = true;
    for (const [k, url] of Object.entries(SOUND_DATA)) {
      if (!k.startsWith("leaves_")) continue;
      const b64 = url.split(",")[1], bin = atob(b64), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      ac.decodeAudioData(buf.buffer).then((ab) => { LEAF.short.push(ab); LEAF.long.push(ab); }).catch(() => {});
    }
  }
  function leaves(t, peak, long) {
    loadLeaves();
    const pool = long && LEAF.long.length ? LEAF.long : LEAF.short.length ? LEAF.short : LEAF.long;
    if (!pool.length) { preMiss = true; return false; }
    // one recording of leaves moving: a blow plays a random stretch of it (faded in and out), the finale all of it
    const buf = pool[(Math.random() * pool.length) | 0], s = ac.createBufferSource(); s.buffer = buf; s.playbackRate.value = 0.9 + Math.random() * 0.2;
    const len = long ? buf.duration : Math.min(buf.duration, 0.45 + Math.random() * 0.2), off = long ? 0 : Math.random() * Math.max(0, buf.duration - len);
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.02); g.gain.setValueAtTime(peak, t + len * 0.6); g.gain.linearRampToValueAtTime(0, t + len);
    s.connect(g); out(g, (Math.random() - 0.5) * 0.5); s.start(t, off, len + 0.02); return true;
  }
  function rustle(t, dur, peak, pan) {
    if (leaves(t, peak * 1.4, dur > 1)) return;
    const n = 96, layer = (f, q, pk, grains) => {
      const s = src(white, t, dur), fl = filt2("bandpass", t, f * rnd(0.9, 1.1), f * rnd(0.8, 1.2), dur, q), g = ac.createGain(), cv = new Float32Array(n);
      for (let k = 0; k < grains; k++) { const at0 = Math.pow(Math.random(), 0.8) * (n - 4), w = 1 + Math.random() * 2.5, a = pk * (0.4 + Math.random() * 0.6) * (1 - at0 / n * 0.6); for (let i = 0; i < 6; i++) { const j = Math.floor(at0 + i); if (j < n) cv[j] = Math.max(cv[j], a * Math.exp(-i / w)); } }
      cv[0] = 0; cv[n - 1] = 0; g.gain.setValueAtTime(0, t); g.gain.setValueCurveAtTime(cv, t + 0.001, dur);
      s.connect(fl); fl.connect(g); out(g, pan !== undefined ? pan : rnd(-0.3, 0.3));
    };
    layer(4300, 1.1, peak, 30); layer(2200, 0.9, peak * 0.8, 22); layer(900, 0.7, peak * 0.45, 10);
  }
  // a distorted sawtooth sweeping down: the "zzap" of a bolt
  function zapChirp(t, dur, f0, f1, peak) {
    const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const pre = gain(3), sh = ac.createWaveShaper(); sh.curve = crunchCurve; const hp = filt2("highpass", t, 300, 300, dur, 0.7), g = amp(t, 0.002, dur, peak);
    o.connect(pre); pre.connect(sh); sh.connect(hp); hp.connect(g); out(g, rnd(-0.3, 0.3)); o.start(t); o.stop(t + dur + 0.05);
  }
  // a hard distorted burst: the crack of the strike and the blast of air behind it
  function blast(t, buf, dur, f0, f1, peak, type, sky) {
    const s = src(buf, t, dur), pre = gain(6), sh = ac.createWaveShaper(); sh.curve = crunchCurve;
    const f = filt2(type, t, f0, f1, dur, 0.9), g = amp(t, 0.0008, dur, peak); s.connect(pre); pre.connect(sh); sh.connect(f); f.connect(g); out(g, 0, sky);
  }
  function thunder(t, peak, short) {
    // the real thing when it's loaded, with the bolt's electric tear and a sub drop laid over it
    if (thunderRec(t, peak, short)) { arc(t, 0.3, 0.55 * peak, 2600, 900); zapChirp(t, 0.16, 2400, 80, 0.22 * peak); oscLayer("sine", t, 90, 26, short ? 0.8 : 1.4, 0.004, 0.7 * peak); return; }
    blast(t, white, 0.09, 700, 2200, 1.3 * peak, "highpass", true);                 // the crack
    arc(t, 0.38, 0.9 * peak, 2600, 800);                                              // the bolt tearing down
    zapChirp(t, 0.2, 2400, 70, 0.35 * peak);
    blast(t + 0.01, brownB, 0.9, 1100, 110, 1.5 * peak, "lowpass", true);            // the blast of air
    oscLayer("sine", t, 95, 24, 1.5, 0.004, 1.1 * peak);                              // sub drop
    const rolls = short ? 2 : 6;
    for (let k = 0; k < rolls; k++) noiseLayer(brownB, "lowpass", t + 0.15 + k * rnd(0.16, 0.34), rnd(1.0, 2.1), rnd(420, 820), 55, 0.8, rnd(0.05, 0.2), rnd(0.8, 1.25) * peak, rnd(-0.6, 0.6), true);   // rolling away
    crackle(t + 0.05, short ? 0.3 : 0.7, short ? 8 : 20, 0.8 * peak);                // aftershocks
  }
  // water
  function splash(t, peak) { noiseLayer(white, "bandpass", t, 0.45, 2600, 700, 1.1, 0.008, peak * 1.6, rnd(-0.3, 0.3)); noiseLayer(brownB, "lowpass", t + 0.03, 0.5, 900, 250, 0.7, 0.05, peak * 1.2); }
  function rush(t, dur, peak) { const f = noiseLayer(pinkB, "bandpass", t, dur, 500, 1500, 1.4, dur * 0.4, peak * 1.6); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = rnd(3, 6); lg.gain.value = 250; l.connect(lg); lg.connect(f.frequency); l.start(t); l.stop(t + dur); }
  function air(t, dur, peak) { noiseLayer(pinkB, "highpass", t, dur, 3500, 7000, 0.5, dur * 0.5, peak, rnd(-0.4, 0.4), true); }   // bright breathy shimmer (not tonal)
  // stone
  function grind(t, dur, peak) { const f = noiseLayer(brownB, "bandpass", t, dur, 260, 180, 2, 0.02, peak * 2.4); for (let k = 0; k < 6; k++) noiseLayer(white, "bandpass", t + Math.random() * dur, 0.05, rnd(500, 1400), 300, 2, 0.002, peak * rnd(0.4, 0.9)); }
  // choir: two detuned saws per note through "ah" vowel formants, slow swell
  function choir(t, dur, notes, peak) {
    bus();
    const g = amp(t, dur * 0.45, dur, peak), f1 = ac.createBiquadFilter(), f2 = ac.createBiquadFilter(), mix = ac.createGain();
    f1.type = "bandpass"; f1.frequency.value = 760; f1.Q.value = 5; f2.type = "bandpass"; f2.frequency.value = 1150; f2.Q.value = 6; mix.gain.value = 1;
    for (const n of notes) for (const d of [-9, 0, 8]) { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = n; o.detune.value = d; const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = rnd(4.5, 5.5); vg.gain.value = 4; vib.connect(vg); vg.connect(o.detune); o.connect(f1); o.connect(f2); o.start(t); o.stop(t + dur + 0.05); vib.start(t); vib.stop(t + dur + 0.05); }
    f1.connect(mix); f2.connect(mix); mix.connect(g); out(g, 0, true);
  }
  // drums: pahu (deep shark-skin drum) and ipu (gourd drum: a hollow boom and a slap)
  function pahu(t, peak) { oscLayer("sine", t, 120, 52, 0.55, 0.002, peak); noiseLayer(brownB, "lowpass", t, 0.2, 600, 200, 0.8, 0.001, peak * 1.2); noiseLayer(white, "bandpass", t, 0.03, 1500, 900, 1, 0.001, peak * 0.35); }
  function ipu(t, peak, slap) { oscLayer("sine", t, 190, 115, 0.24, 0.002, peak * 0.9); noiseLayer(brownB, "bandpass", t, 0.25, 210, 160, 5, 0.002, peak * 1.6); if (slap) noiseLayer(white, "bandpass", t + slap, 0.05, 900, 600, 2, 0.001, peak * 0.9); }
  function chainRattle(t, dur, count, peak) { for (let k = 0; k < count; k++) { const tt = t + (k / count) * dur + rnd(-0.004, 0.004); noiseLayer(white, "bandpass", tt, 0.03, rnd(3500, 6500), 0, 9, 0.001, peak * rnd(0.4, 1)); oscLayer("triangle", tt, rnd(2600, 4200), rnd(2400, 4000), 0.04, 0.001, peak * 0.08); } }

  // ---- the elemental layer -------------------------------------------------------------
  // a harp, plucked: Karplus-Strong strings baked once per note (a soft finger pluck, warm body,
  // lower notes ring longer). Tuned to D major pentatonic so any run of notes sounds right.
  const HARP = [146.8, 164.8, 185, 220, 246.9, 293.7, 329.6, 370, 440, 493.9, 587.3, 659.3, 740];
  const ksCache = new Map();
  function ks(f) {
    if (ksCache.has(f)) return ksCache.get(f);
    const sr = ac.sampleRate, dur = 0.7, n = Math.floor(sr * dur), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0);
    const N = Math.max(2, Math.round(sr / f)), line = new Float32Array(N);
    let lp = 0, mean = 0;
    for (let i = 0; i < N; i++) { lp += (Math.random() * 2 - 1 - lp) * 0.45; line[i] = lp; mean += lp; }
    mean /= N; for (let i = 0; i < N; i++) line[i] -= mean;
    const pos = Math.round(N * 0.18); for (let i = N - 1; i >= pos; i--) line[i] -= line[i - pos] * 0.6;   // plucked near the end: a rounder tone
    const loss = 0.995 - f / 160000;
    let idx = 0, prev = 0, peak = 1e-6;
    for (let i = 0; i < n; i++) { const c = line[idx]; line[idx] = loss * 0.5 * (c + prev); prev = c; d[i] = c; idx = idx + 1 === N ? 0 : idx + 1; if (Math.abs(c) > peak) peak = Math.abs(c); }
    for (let i = 0; i < n; i++) d[i] = (d[i] / peak) * Math.exp(-i / (sr * 0.16)) * Math.min(1, (n - i) / (sr * 0.05));   // damped: a short pluck
    ksCache.set(f, b); return b;
  }
  function harp(t, f, peak, pan) {
    const s = ac.createBufferSource(); s.buffer = ks(f);
    const lp = filt2("lowpass", t, 3600, 1600, 0.5, 0.5), g = ac.createGain(); g.gain.setValueAtTime(peak, t);
    s.connect(lp); lp.connect(g); out(g, pan); s.start(t);                         // dry: no long sky reverb
    noiseLayer(white, "bandpass", t, 0.012, f * 6, f * 6, 2, 0.0005, peak * 0.25, pan);   // the finger's pick
  }
  // a tiny blade slash: a quick bright cut of air
  function slashlet(t, peak, pan) { noiseLayer(white, "bandpass", t, 0.08, 1800, 6500, 1.6, 0.012, peak, pan); }
  // a flurry: harp notes in quick succession with small slashes between them
  function flurry(t, from, count, step, peak, dir) {
    for (let k = 0; k < count; k++) {
      const i = Math.max(0, Math.min(HARP.length - 1, from + k * (dir || 1))), pan = -0.6 + 1.2 * (k / Math.max(1, count - 1));
      harp(t + k * step, HARP[i], peak * (0.8 + 0.2 * Math.random()), pan);
      if (k % 2 === 0) slashlet(t + k * step + step * 0.5, peak * 0.9, -pan);
    }
  }
  // a glissando across the strings (up, down, or both)
  function gliss(t, from, count, step, peak, dir) { for (let k = 0; k < count; k++) { const i = Math.max(0, Math.min(HARP.length - 1, from + k * (dir || 1))); harp(t + k * step, HARP[i], peak * (0.7 + 0.3 * k / count), -0.6 + 1.2 * (k / Math.max(1, count - 1))); } }

  // water: bubbles are tiny rising chirps (a bubble's pitch rises as it forms); a gush is a surge of
  // churning low water with foam hiss on top and a crowd of bubbles inside it
  function bubbles(t, dur, count, f0, f1, peak) { for (let k = 0; k < count; k++) { const tt = t + Math.pow(Math.random(), 1.4) * dur, f = rnd(f0, f1); oscLayer("sine", tt, f, f * rnd(1.6, 2.6), rnd(0.025, 0.07), 0.002, peak * rnd(0.3, 1), rnd(-0.6, 0.6)); } }
  function gush(t, dur, peak) {
    const s = src(brownB, t, dur), f = ac.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 2.5;
    f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(1400, t + dur * 0.3); f.frequency.exponentialRampToValueAtTime(380, t + dur);
    const l = ac.createOscillator(), lg = ac.createGain(); l.type = "triangle"; l.frequency.value = rnd(7, 11); lg.gain.value = 220; l.connect(lg); lg.connect(f.frequency); l.start(t); l.stop(t + dur + 0.05);
    const g = amp(t, dur * 0.18, dur, peak * 2.6); s.connect(f); f.connect(g); out(g, rnd(-0.3, 0.3));
    rush(t, dur, peak * 0.9);
    noiseLayer(white, "highpass", t + dur * 0.1, dur * 0.8, 2500, 5000, 0.6, dur * 0.3, peak * 0.35, rnd(-0.5, 0.5));
    bubbles(t, dur, Math.round(dur * 70), 260, 900, peak * 0.3);
  }

  // fire: a baked flame texture (rumbling noise that flutters like a real flame); the ignition
  // "fwoomp" is a fast low sweep with a falling sub; crackle is sparse sharp pops
  let flameB = null;
  function flameBuf() {
    if (flameB) return flameB;
    const sr = ac.sampleRate, n = sr * 3; flameB = ac.createBuffer(1, n, sr); const d = flameB.getChannelData(0), br = brownB.getChannelData(0), pk = pinkB.getChannelData(0);
    let env = 0.7, tgt = 0.7, nxt = 0;
    for (let i = 0; i < n; i++) { if (i >= nxt) { tgt = 0.35 + Math.random() * 0.65; nxt = i + sr * rnd(0.03, 0.09); } env += (tgt - env) * 0.0016; d[i] = (br[i % br.length] * 0.75 + pk[i % pk.length] * 0.35) * env; }
    return flameB;
  }
  function flame(t, dur, peak, f0, f1) {
    const s = ac.createBufferSource(); s.buffer = flameBuf(); s.start(t, Math.random() * 2, dur + 0.1);
    const f = filt2("lowpass", t, f0 || 500, f1 || 1500, dur, 0.9), g = amp(t, dur * 0.2, dur, peak * 2.4); s.connect(f); f.connect(g); out(g, rnd(-0.3, 0.3));
    const s2 = ac.createBufferSource(); s2.buffer = flameB; s2.start(t, Math.random() * 2, dur + 0.1);
    const f2 = filt2("bandpass", t, 900, 2200, dur, 0.7), g2 = amp(t, dur * 0.3, dur, peak * 0.9); s2.connect(f2); f2.connect(g2); out(g2, rnd(-0.4, 0.4));
  }
  function ignite(t, peak) {
    const s = src(brownB, t, 0.6), f = ac.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 1.4;
    f.frequency.setValueAtTime(110, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.07); f.frequency.exponentialRampToValueAtTime(260, t + 0.6);
    const g = amp(t, 0.03, 0.6, peak * 3); s.connect(f); f.connect(g); out(g);
    oscLayer("sine", t, 110, 36, 0.45, 0.01, peak * 0.9);
    flame(t + 0.04, 0.75, peak * 0.8);
    crackle(t + 0.06, 0.8, 18, peak * 0.9);
  }

  // weight and menace: a distorted crunch for contact, a sub "thoom" at the peak of heavy swings
  function crunch(t, weight, pan) {
    const s = src(brownB, t, 0.12), sh = ac.createWaveShaper(); sh.curve = crunchCurve;
    const pre = ac.createGain(); pre.gain.value = 3; const f = filt2("bandpass", t, 900, 420, 0.12, 0.9), g = amp(t, 0.002, 0.12 + weight * 0.05, 0.5 * weight);
    s.connect(pre); pre.connect(sh); sh.connect(f); f.connect(g); out(g, pan);
  }
  function thoom(t, peak) { oscLayer("sine", t, 62, 30, 0.55, 0.03, peak); noiseLayer(brownB, "lowpass", t, 0.5, 180, 70, 1.2, 0.04, peak * 1.2); }
  // a war cry: several raspy voices shouting "hoo-AH" through vowel formants, under drums
  function shout(t, dur, f0, peak, pan) {
    const o = ac.createOscillator(); o.type = "sawtooth";
    o.frequency.setValueAtTime(f0 * 0.82, t); o.frequency.linearRampToValueAtTime(f0 * 1.15, t + dur * 0.35); o.frequency.linearRampToValueAtTime(f0 * 0.78, t + dur);
    const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = rnd(5, 7); vg.gain.value = 18; vib.connect(vg); vg.connect(o.detune);
    const sh = ac.createWaveShaper(); sh.curve = crunchCurve; const pre = ac.createGain(); pre.gain.value = 0.6;
    const mix = ac.createGain(), g = amp(t, 0.05, dur, peak);
    for (const [a, b, q, v] of [[430, 760, 7, 1], [780, 1180, 8, 0.7], [2400, 2600, 10, 0.25]]) { const f = ac.createBiquadFilter(); f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.linearRampToValueAtTime(b, t + dur * 0.45); const fg = ac.createGain(); fg.gain.value = v; sh.connect(f); f.connect(fg); fg.connect(mix); }
    o.connect(pre); pre.connect(sh); mix.connect(g); out(g, pan, true);
    o.start(t); o.stop(t + dur + 0.05); vib.start(t); vib.stop(t + dur + 0.05);
    noiseLayer(pinkB, "bandpass", t, dur * 0.8, 1400, 900, 1.2, 0.03, peak * 0.5, pan);   // breath
  }
  // ---- the volcano's own sounds (Section 5): noise through resonances and nothing tonal, so they read as rock,
  // air and molten stone rather than as a synthesiser
  // a gloop: a thick bubble of lava swelling and bursting (its cavity rings upward as it shrinks: a chirp of noise in
  // a narrow resonance, not a sine), a heavy wet plop under it, and the spatter falling back
  function gloop(t, size, pan) {
    const f = rnd(80, 150) / size;
    noiseLayer(brownB, "bandpass", t, 0.1 * size, f, f * 2.4, 10, 0.012, 1.6 * size, pan);
    noiseLayer(brownB, "lowpass", t + 0.04 * size, 0.18 * size, 380, 110, 1, 0.004, 1.2 * size, pan);
    for (let k = 0; k < 3 + size * 4; k++) noiseLayer(white, "bandpass", t + 0.12 + Math.random() * 0.4 * size, 0.018, rnd(1400, 3200), 0, 4, 0.001, 0.22 * rnd(0.4, 1), (pan || 0) + rnd(-0.3, 0.3));
  }
  // steam forcing out of a crack: a hiss that sputters (its strength jumping as the pressure does)
  function hiss(t, dur, peak, pan) {
    let tt = t; while (tt < t + dur) { const seg = rnd(0.08, 0.3); noiseLayer(white, "highpass", tt, seg * 1.6, rnd(2600, 4200), rnd(3800, 6000), 0.6, seg * 0.4, peak * rnd(0.4, 1), pan, true); tt += seg; }
    noiseLayer(pinkB, "bandpass", t, dur, 1200, 900, 0.8, dur * 0.2, peak * 0.4, pan);
  }
  // one small stone striking another: a short ring in a narrow band, a click on top
  function stoneTick(t, peak, pan) { const f = rnd(900, 2600); noiseLayer(white, "bandpass", t, 0.05, f, f * 0.9, 9, 0.001, peak * 1.6, pan); noiseLayer(white, "highpass", t, 0.012, 4000, 4000, 0.7, 0.001, peak * 0.5, pan); }
  // stones skittering down a slope: knocks coming quicker and smaller, a hush of grit with them
  function skitter2(t, n, peak, pan) {
    let tt = t, a = peak, gap = rnd(0.12, 0.2);
    for (let k = 0; k < n; k++) { stoneTick(tt, a, pan); tt += gap * rnd(0.6, 1.3); gap *= 0.85; a *= 0.86; }
    noiseLayer(white, "bandpass", t, tt - t + 0.2, 2200, 1400, 0.8, 0.1, peak * 0.22, pan);
  }
  // a far eruption: a deep slow shove of air, the mountain answering, then the rain of tephra
  function erupt(t, peak, pan) {
    noiseLayer(brownB, "lowpass", t, 3.2, 70, 160, 0.9, 0.35, peak * 2.2, pan, true);
    noiseLayer(brownB, "lowpass", t + 0.05, 1.2, 380, 90, 0.8, 0.03, peak * 1.2, pan, true);
    crackle(t + 0.8, 2.4, 26, peak * 0.22);
  }
  // wind tearing over rock: howls (pink noise in resonances that wander), a roar that comes in surges, grit
  function gale(t, dur, peak) {
    for (let k = 0; k < 2; k++) { const f = rnd(260, 520); noiseLayer(pinkB, "bandpass", t + k * 0.15, dur, f, f * rnd(0.6, 1.5), 5, dur * 0.35, peak * 0.8, rnd(-0.6, 0.6), true); }
    let tt = t; while (tt < t + dur) { const seg = rnd(0.25, 0.6); noiseLayer(brownB, "lowpass", tt, seg * 1.4, rnd(250, 500), rnd(150, 300), 0.8, seg * 0.4, peak * rnd(0.8, 1.6)); tt += seg * 0.8; }
    crackle(t + 0.2, dur, Math.round(dur * 14), peak * 0.18);
  }
  // a cry made of breath: white noise through narrow resonances that glide (a bird's syrinx is a whistle of air,
  // not an oscillator), roughened by a soft clip
  function cry(t, dur, f0, f1, peak, pan) {
    const s = src(white, t, dur), sh = ac.createWaveShaper(); sh.curve = crunchCurve; const g = amp(t, 0.03, dur, peak);
    for (const [m, q, v] of [[1, 28, 1], [2, 20, 0.5], [3.1, 14, 0.2]]) { const f = ac.createBiquadFilter(); f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(f0 * m, t); f.frequency.linearRampToValueAtTime(f0 * m * 1.08, t + dur * 0.15); f.frequency.exponentialRampToValueAtTime(f1 * m, t + dur); const fg = ac.createGain(); fg.gain.value = v * 7; s.connect(f); f.connect(fg); fg.connect(sh); }
    sh.connect(g); out(g, pan, true);
  }
  // a growl from a chest of stone: brown noise driven into a clip, through low formants that fall
  function growlN(t, dur, f0, peak, pan) {
    const s = src(brownB, t, dur), pre = ac.createGain(); pre.gain.value = 4; const sh = ac.createWaveShaper(); sh.curve = crunchCurve; const g = amp(t, dur * 0.2, dur, peak);
    s.connect(pre); pre.connect(sh); for (const [m, q, v] of [[1, 6, 1], [2.6, 5, 0.5]]) { const f = filt2("bandpass", t, f0 * m, f0 * m * 0.7, dur, q), fg = ac.createGain(); fg.gain.value = v; sh.connect(f); f.connect(fg); fg.connect(g); }
    out(g, pan, true);
  }
  // the fwoomp of fire catching: a low sweep of noise opening and closing (no falling sub tone)
  function fwoomp(t, dur, peak) { const s = src(brownB, t, dur), f = ac.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(90, t); f.frequency.exponentialRampToValueAtTime(1800, t + 0.08); f.frequency.exponentialRampToValueAtTime(220, t + dur); const g = amp(t, 0.03, dur, peak * 2.4); s.connect(f); f.connect(g); out(g); }
  // materials the blows land on
  function knock(t, peak) { for (const [f, q, v] of [[340, 14, 1.6], [760, 10, 0.9], [1500, 8, 0.4]]) noiseLayer(white, "bandpass", t, 0.14, f, f * 0.94, q, 0.001, peak * v); noiseLayer(white, "highpass", t, 0.02, 3000, 3000, 0.7, 0.001, peak * 0.6); }
  function squelch(t, peak) { noiseLayer(white, "bandpass", t, 0.18, 2800, 600, 2.2, 0.002, peak * 1.3); noiseLayer(brownB, "lowpass", t, 0.16, 700, 220, 1.5, 0.004, peak * 1.2); for (let k = 0; k < 4; k++) noiseLayer(white, "highpass", t + k * 0.02 + rnd(0, 0.02), 0.04, 4200, 4200, 0.7, 0.002, peak * 0.4); }
  function sizzle(t, dur, peak) { noiseLayer(white, "highpass", t, dur, 6000, 3500, 0.7, 0.005, peak); crackle(t, dur, 8, peak * 0.8); }
  const ELEM = { lua: "plasma", heel: "fire", maul: "life", tide: "water", glowtide: "water", storm: "storm", starfall: "sky", stone: "stone", koi: "stone", kakau: "drum" };
  const elem = () => { const C = window.Combat; const w = C && C.weapons && C.weapons[C.cur]; return (w && ELEM[w.id]) || "steel"; };

  // Only so much sound at once. What overloads the audio thread is not the number of sounds but the
  // number of nodes they build (a hit is ~25, a boom ~60, a war cry ~70), so every sound is costed by
  // the nodes it actually creates and the live total is held under a budget: over it, new sounds are
  // dropped, except the ones that tell you something happened to you (hurt, hits, kills).
  // The same sound twice within 30ms is one sound.
  const lastKind = {}, live = [];
  let made = 0, liveNodes = 0;
  const BUDGET = 760, KEEP = { hurt: 1, hit: 1, crit: 1, boom: 1, heal: 1, pickup: 1 };
  const ST = (Amb._stats = { calls: 0, dup: 0, budget: 0, pre: 0, live: 0, liveKinds: {}, dropKinds: {}, played: {}, evicted: 0, renders: 0, renderMs: 0 });   // (for measuring)
  const allow = (kind, cheap) => {
    const now = ac.currentTime; ST.calls++;
    if (lastKind[kind] !== undefined && now - lastKind[kind] < 0.03) { ST.dup++; return false; }
    while (live.length && live[0][0] < now) liveNodes -= live.shift()[1];
    if (liveNodes > (KEEP[kind] || cheap ? BUDGET * 1.5 : BUDGET)) { ST.budget++; ST.dropKinds[kind] = (ST.dropKinds[kind] || 0) + 1; return false; }     // a pre-rendered sound costs next to nothing
    lastKind[kind] = now; return true;
  };
  Amb.load = () => liveNodes;
  Amb._beds = () => [windG, rustleG, surfG, washG, riverG, bugG];   // (for measuring)
  Amb._layersOn = () => layers.map((L) => (L.on ? 1 : 0));
  Amb._made = () => { made++; };
  // ---- sounds rendered ahead of time
  // A sound built live is 25-160 nodes the audio thread must run for every copy of it, which in a busy fight
  // overloaded it (the sound broke up) or hit the budget above (sounds went missing). So the first time a
  // sound is asked for it is played live as before and also rendered once, off the audio thread, into a
  // plain recording (an OfflineAudioContext); from then on it plays as that recording: one or two nodes.
  // Three takes of each are kept (each built with its own randomness) and played at a slightly different
  // speed each time, so repeats still vary. Anything sent to the sky reverb is rendered as its own pair of
  // channels and sent there, so the shared reverbs work as before. Sounds that use a recording (thunder,
  // leaves) are only kept once the recording has loaded.
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const PRE = new Map(), preQ = [], VARIANTS = 3, PRE_MAX = 36e6;
  let preBusy = false, preMiss = false, preBytes = 0;
  const EL_KINDS = new Set(["swing", "slash", "heavy", "boom", "chime"]);     // the only sounds that change with the weapon's element
  function wantPre(kind, el) {
    if (!EL_KINDS.has(kind)) el = "-";
    const key = kind + "|" + el; let P = PRE.get(key);
    if (!P) { P = { key, vars: [], busy: 0, fails: 0, long: false, used: 0 }; PRE.set(key, P); }
    const want = P.vars.length && P.vars[0].dry.duration > 1.5 ? 2 : VARIANTS;     // long sounds (thunder rolls): two takes
    if (OAC && P.vars.length + P.busy < want && P.fails < 3 && !preQ.some((q) => q.key === key)) { preQ.push({ key, kind, el }); pump(); }
    return P;
  }
  function pump() {
    if (preBusy || !preQ.length) return;
    const job = preQ.shift(), P = PRE.get(job.key); preBusy = true; P.busy++;
    const done = () => { P.busy--; preBusy = false; setTimeout(pump, 30); };
    let pr; try { pr = renderSfx(job.kind, job.el === "-" ? "steel" : job.el, P.long ? 9 : 3); } catch (e) { P.fails++; done(); return; }
    pr.then((res) => {
      if (res === "long" && !P.long) { P.long = true; preQ.unshift(job); }
      else if (res && res !== "long") { P.vars.push(res); preBytes += res.bytes; evict(); }
      else if (!res) P.fails++;
      done();
    }, () => { P.fails++; done(); });
  }
  function evict() {
    if (preBytes <= PRE_MAX) return;
    const now = ac.currentTime, list = [...PRE.values()].filter((P) => P.vars.length && now - P.used > 20).sort((a, b) => a.used - b.used);
    for (const P of list) { for (const v of P.vars) preBytes -= v.bytes; P.vars = []; ST.evicted++; if (preBytes <= PRE_MAX * 0.8) break; }
  }
  function renderSfx(kind, el, secs) {
    const sr = ac.sampleRate, oc = new OAC(4, Math.ceil(sr * secs), sr), dst = oc.destination;
    try { dst.channelCount = 4; dst.channelInterpretation = "discrete"; } catch (e) {}
    const merger = oc.createChannelMerger(4), dIn = oc.createGain(), sIn = oc.createGain(), ds = oc.createChannelSplitter(2), ss = oc.createChannelSplitter(2);
    for (const n of [dIn, sIn]) { n.channelCount = 2; n.channelCountMode = "explicit"; n.channelInterpretation = "speakers"; }
    dIn.connect(ds); ds.connect(merger, 0, 0); ds.connect(merger, 1, 1); sIn.connect(ss); ss.connect(merger, 0, 2); ss.connect(merger, 1, 3); merger.connect(dst);
    // build the sound exactly as it would be built live, but into the offline graph
    const save = [ac, sfxBus, skySend, master, wet]; preMiss = false;
    ac = oc; sfxBus = dIn; skySend = sIn; master = dIn; wet = dIn;
    try { play(kind, 0.004, rnd(0.92, 1.08), el); } finally { [ac, sfxBus, skySend, master, wet] = save; }
    const missed = preMiss;
    return oc.startRendering().then((buf) => {
      if (missed) return null;
      const ch = [0, 1, 2, 3].map((c) => buf.getChannelData(c)), N = buf.length;
      let last = -1, skyPeak = 0;
      for (let c = 0; c < 4; c++) { const d = ch[c]; for (let i = N - 1; i > last; i--) if (Math.abs(d[i]) > 2e-4) { last = i; break; } }
      for (let c = 2; c < 4; c++) { const d = ch[c]; for (let i = 0; i < N; i += 7) { const a = Math.abs(d[i]); if (a > skyPeak) skyPeak = a; } }
      if (last < 0) return null;
      if (last > N - sr * 0.08 && secs < 9) return "long";                   // still sounding at the end: render it longer
      const n = Math.min(N, last + Math.round(sr * 0.03)), mk = (a, b) => { const o = ac.createBuffer(2, n, sr); o.getChannelData(0).set(ch[a].subarray(0, n)); o.getChannelData(1).set(ch[b].subarray(0, n)); return o; };
      const dry = mk(0, 1), sky = skyPeak > 1e-5 ? mk(2, 3) : null;
      return { dry, sky, bytes: n * 8 * (sky ? 2 : 1) };
    });
  }
  function playPre(P, t, dest, spread) {
    const v = P.vars[(Math.random() * P.vars.length) | 0], rate = rnd(1 - (spread || 0.025), 1 + (spread || 0.025));
    const s1 = ac.createBufferSource(); s1.buffer = v.dry; s1.playbackRate.value = rate; s1.connect(dest || sfxBus); s1.start(t);
    if (v.sky) { const s2 = ac.createBufferSource(); s2.buffer = v.sky; s2.playbackRate.value = rate; s2.connect(skySend); s2.start(t); }
    P.used = ac.currentTime;
  }
  // the sounds of every fight, rendered in the background soon after the sound starts, so even the first
  // swing of a fight is already a recording
  const WARM = ["hit", "crit", "boom", "hurt", "swing", "slash", "heavy", "roll", "perfect", "guard", "guardHit", "mat_flesh", "mat_wood", "mat_plant", "mat_fire", "land", "clack", "pickup", "berry", "spearLunge", "spearSweep", "inhale", "dart", "throw", "hop", "swingClub", "geckoHiss", "vineHiss", "vineLash", "vineBurst", "wispSwoop", "wispPulse", "bruteHook", "bruteHeave", "bruteRoar", "splash", "pop", "water", "warcry", "sealUp", "sealDown", "ultReady"];
  let warmEl = null;
  function warm() { const el = elem(); if (el === warmEl || !OAC) return; warmEl = el; for (const k of WARM) wantPre(k, el); }
  // in the volcano, its creatures' sounds are swapped for versions made of rock, air and fire
  const VOLC = { fire: "v_fire", stone: "v_stone", boom: "v_boom", stoneGrind: "v_grind", stoneWake: "v_wake", hawkScream: "v_hawk", screech: "v_screech", broodRoar: "v_brood", wingBeat: "v_wing", plasmaNova: "v_nova", wispBeam: "v_beam", bruteCharge: "v_charge" };
  Amb.sfx = function (kind) { fire(kind); };
  const GAP = { sr_scrape: 1.1, sr_bump: 0.7, sr_creak: 0.5 };
  // a sound somewhere in particular: vol (its loudness here), pan (-1 left .. 1 right), lp (a low-pass in Hz, for
  // distance: far sounds lose their top), spread (how much its speed may vary, for sounds heard over and over).
  // Its own little chain (gain, filter, panner) goes ahead of the shared bus, and is let go of with the sound.
  function fire(kind, vol, pan, lp, spread, direct) {
    if (!ac || Amb.muted) return false;
    if (Amb.scene && Amb.scene.startsWith("volcano_") && VOLC[kind]) kind = VOLC[kind];
    if (ac.state === "suspended") ac.resume();
    bus();
    const el = elem(), P = wantPre(kind, el), ready = P.vars.length > 0;
    if (GAP[kind] && lastKind[kind] !== undefined && ac.currentTime - lastKind[kind] < GAP[kind]) return false;    // (a hull grinding on the reef: not a scrape every frame it touches)
    if (!allow(kind, ready)) return false;
    if (!Amb.scene || !Amb.scene.startsWith("sr_")) warm();
    else if ((vol === undefined || direct) && SR_DIRECT.has(kind)) srDirect = ac.currentTime;
    // scheduled a little ahead, so a sound built during a busy frame still starts whole (its attack not
    // already in the past by the time the audio thread sees it)
    const t = ac.currentTime + 0.025, m0 = made;
    if (ready) ST.pre++; else { ST.live++; ST.liveKinds[kind] = (ST.liveKinds[kind] || 0) + 1; }
    ST.played[kind] = (ST.played[kind] || 0) + 1;
    const bus0 = sfxBus;
    try {
      let dest = null;
      if (vol !== undefined) {
        dest = ac.createGain(); dest.gain.value = Math.max(0, vol); let head = dest;
        if (lp && lp < 15000) { const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = Math.max(200, lp); f.Q.value = 0.5; head.connect(f); head = f; }
        if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); head.connect(p); head = p; }
        head.connect(bus0);
      }
      if (ready) playPre(P, t, dest, spread);
      else { if (dest) sfxBus = dest; play(kind, t, rnd(0.92, 1.08), el); }
    } finally {
      sfxBus = bus0;
      const n = made - m0; if (n) { live.push([ac.currentTime + 0.9, n]); liveNodes += n; live.sort((a, b) => a[0] - b[0]); }
    }
    return true;
  }
  // (for checking a sound by ear and by number: renders one take offline and reports its loudness)
  Amb._probe = function (kind) { if (!ac) return Promise.resolve(null); bus(); return renderSfx(kind, "steel", 4).then((r) => { if (!r || r === "long") return r; let pk = 0, ss = 0, n = 0; for (const b of [r.dry]) for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; ss += v * v; n++; } } return { peak: +pk.toFixed(3), rms: +Math.sqrt(ss / n).toFixed(4), dur: +r.dry.duration.toFixed(2) }; }); };
  Amb._render = function (kind, secs) { if (!ac) return Promise.resolve(null); bus(); return renderSfx(kind, "steel", secs || 4); };   // (for measuring: one take, offline)
  Amb._preFails = () => [...PRE.values()].filter((P) => P.fails || (!P.vars.length && !P.busy)).map((P) => P.key + ":" + P.fails);   // (for measuring)
  Amb._pre = () => ({ kinds: [...PRE.values()].filter((P) => P.vars.length).length, bytes: preBytes, queue: preQ.length });
  function play(kind, t, r, el) {
    switch (kind) {
      // ---- physical swings: air with weight. Elemental weapons carry their element through every swing.
      case "swing":     whoosh(t, 0.3 * r, 300, 2000 * r, 1.0); steel(t + 0.05, 1500 * r, 0.05, 0.22); elementSwing(t, 0.3); break;
      case "slash":     whoosh(t, 0.2 * r, 600, 3800 * r, 0.95); steel(t + 0.03, 2200 * r, 0.05, 0.16); elementSwing(t, 0.2); break;
      case "heavy":     whoosh(t, 0.46 * r, 150, 900 * r, 1.3); thoom(t + 0.16, 0.5); elementSwing(t, 0.46); break;
      case "hit":       impact(t, 0.9); crunch(t, 0.7); straw(t, 0.35); break;
      case "crit":      impact(t, 1.3); crunch(t, 1.2); steel(t, 1300, 0.07, 0.25); noiseLayer(brownB, "lowpass", t, 0.7, 500, 60, 0.7, 0.01, 0.8, 0, true); break;
      case "boom":      impact(t, 1.6); crunch(t, 1.4); thoom(t, 0.9); noiseLayer(brownB, "lowpass", t + 0.02, 1.6, 700, 50, 0.7, 0.02, 1.4, 0, true); crackle(t + 0.05, 0.5, 10, 0.4);
                        if (el === "fire") ignite(t, 0.8); else if (el === "water") { gush(t, 0.9, 0.8); splash(t, 1.1); } else if (el === "sky") flurry(t, 8, 4, 0.04, 0.4, -1); else if (el === "stone") grind(t, 0.6, 0.8); break;
      case "bite":      whoosh(t, 0.18, 500, 2400, 0.8); impact(t + 0.12, 1.1); crunch(t + 0.12, 1.1); noiseLayer(white, "bandpass", t + 0.12, 0.08, 2600, 1800, 1.4, 0.002, 0.9); break;
      case "chop":      impact(t, 1.0); crunch(t, 0.9); knock(t, 0.6); break;
      case "stone":     impact(t, 1.3); crunch(t, 1.2); grind(t, 0.55, 0.8); break;
      case "guardHit":  knock(t, 1.0); steel(t, 1700, 0.06, 0.12); noiseLayer(white, "bandpass", t, 0.12, 3200, 1800, 2, 0.001, 0.7); break;   // a blow glancing off a guard
      // ---- fire: ignition, a fluttering roar, sharp crackle
      case "fire":      whoosh(t, 0.42, 250, 1400, 0.9); ignite(t + 0.02, 0.85); break;
      case "hitFire":   flame(t, 0.45, 0.7, 800, 2400); sizzle(t, 0.35, 0.5); crackle(t, 0.4, 12, 0.9); break;
      // ---- storm
      case "stormSwing": whoosh(t, 0.3, 450, 2800, 0.9); arc(t + 0.03, 0.3, 0.7, 1500, 3000); zapChirp(t + 0.05, 0.14, 1800, 160, 0.22); break;
      case "zap":       arc(t, 0.34, 0.95, 1200, 2600); zapChirp(t, 0.18, 2600, 90, 0.3); buzz(t, 0.3, 0.5); break;
      case "strike":    thunder(t, 0.9, true); break;
      case "thunder":   thunder(t, 1.0); break;
      case "stormCast": noiseLayer(brownB, "lowpass", t, 2.6, 110, 520, 0.8, 1.0, 1.8, 0, true); noiseLayer(pinkB, "bandpass", t, 2.4, 300, 1200, 0.8, 1.0, 1.1);   // the storm drawing in
                        for (let k = 0; k < 5; k++) arc(t + 0.1 + k * 0.1, 0.12, 0.25 + k * 0.08, 2000, 3500);   // static building
                        thunder(t + 0.6, 1.05); break;
      case "hitStorm":  blast(t, white, 0.05, 900, 2400, 0.5, "highpass"); electrocute(t, 0.24, 0.8); break;
      case "electrocute": electrocute(t, 0.42, 1); thoom(t, 0.25); break;
      case "charge":    oscLayer("sawtooth", t, 90, 260, 0.8, 0.3, 0.05); arc(t + 0.3, 0.5, 0.25, 3000, 5000); break;
      // ---- water: gushing surges and bubbling foam
      case "water":     whoosh(t, 0.36, 250, 1500, 0.7); gush(t, 0.6, 0.85); splash(t + 0.12, 0.5); break;
      case "glowSwing": whoosh(t, 0.38, 250, 1400, 0.6); gush(t, 0.65, 0.75); air(t + 0.05, 0.6, 0.3); break;
      case "glowBurst": gush(t, 1.3, 1.1); noiseLayer(brownB, "lowpass", t, 1.2, 100, 600, 0.7, 0.6, 1.4); bubbles(t + 0.2, 1.0, 50, 200, 700, 0.35); choir(t + 0.1, 1.4, [147, 220], 0.06);
                        splash(t + 1.0, 1.4); impact(t + 1.0, 1.3); crunch(t + 1.0, 1.0); thoom(t + 1.0, 0.8); break;
      // ---- life (the Ola Maul): leaves, the creak and crack of roots, the forest answering
      case "roots":     rustle(t + 0.05, 0.7, 0.6); for (let k = 0; k < 6; k++) noiseLayer(brownB, "bandpass", t + k * rnd(0.02, 0.06), rnd(0.08, 0.16), rnd(260, 520), 180, 6, 0.002, 0.9); knock(t, 0.5); knock(t + 0.12, 0.35);
                        noiseLayer(brownB, "lowpass", t, 0.9, 90, 220, 0.9, 0.04, 0.9); for (let k = 0; k < 10; k++) noiseLayer(white, "bandpass", t + 0.1 + k * rnd(0.03, 0.07), 0.06, rnd(3000, 5200), 2600, 2, 0.004, 0.18);
                        oscLayer("sine", t + 0.05, 110, 70, 0.6, 0.05, 0.2); break;
      case "hitLife":   rustle(t, 0.42, 0.7); knock(t, 0.35); break;
      case "lifeFinale": rustle(t + 0.1, 1.4, 0.8); rush(t, 1.2, 0.8); noiseLayer(brownB, "lowpass", t + 0.2, 1.6, 60, 180, 0.9, 0.5, 1.2, 0, true); oscLayer("sine", t + 0.2, 70, 46, 1.4, 0.4, 0.35);
                        for (let k = 0; k < 8; k++) { const tt = t + 0.4 + k * 0.08; for (let j = 0; j < 3; j++) noiseLayer(brownB, "bandpass", tt + j * 0.02, 0.1, rnd(250, 500), 180, 6, 0.002, 0.7); }
                        for (let k = 0; k < 6; k++) { const f = rnd(2400, 3600); tone(t + 1.0 + k * 0.09, f, f * 1.25, 0.08, 0.05, rnd(-0.8, 0.8)); }   // the forest's birds startled into song
                        impact(t + 1.1, 1.3); thoom(t + 1.1, 0.9); choir(t + 0.9, 1.2, [196, 247, 294], 0.05); break;
      // ---- plasma (Koʻi-Lua): every element at once, and heavier than anything else you swing
      case "plasmaSwing": whoosh(t, 0.42 * r, 120, 2600 * r, 1.5); oscLayer("sine", t, 95, 42, 0.4, 0.01, 0.55); arc(t + 0.02, 0.32, 0.4, 2200, 5200, true); air(t, 0.4, 0.35);
                        oscLayer("sawtooth", t, 55, 110, 0.3, 0.02, 0.06); oscLayer("sawtooth", t, 55.8, 111, 0.3, 0.02, 0.06); break;
      case "plasmaHit": impact(t, 1.3); crunch(t, 1.1); zapChirp(t, 0.12, 3200, 900, 0.6); harp(t + 0.01, HARP[10 + ((Math.random() * 3) | 0)], 0.22); thoom(t, 0.4); break;
      case "plasmaSplit": noiseLayer(pinkB, "bandpass", t - 0.3, 0.35, 300, 4000, 1.2, 0.3, 0.7); impact(t, 1.8); crunch(t, 1.6); thoom(t, 1.1); thoom(t + 0.08, 0.8);
                        arc(t, 0.8, 0.7, 900, 4200, true); crackle(t + 0.05, 0.7, 24, 0.6); noiseLayer(brownB, "lowpass", t, 1.6, 600, 40, 0.7, 0.02, 1.4, 0, true); break;
      case "plasmaNova": for (let k = 0; k < 5; k++) { whoosh(t + k * 0.22, 0.34, 140, 3000, 1.1); arc(t + k * 0.22, 0.3, 0.35, 1800, 4800, true); }
                        noiseLayer(pinkB, "bandpass", t + 0.3, 1.15, 120, 7000, 0.9, 1.1, 1.0, 0, true); oscLayer("sawtooth", t + 0.3, 40, 160, 1.15, 0.9, 0.12); oscLayer("sawtooth", t + 0.3, 40.6, 162, 1.15, 0.9, 0.12);
                        choir(t + 0.4, 1.6, [110, 165, 220, 277], 0.07);
                        impact(t + 1.45, 2.0); crunch(t + 1.45, 1.8); thoom(t + 1.45, 1.4); thoom(t + 1.53, 1.0); thunder(t + 1.45, 0.5); crackle(t + 1.5, 1.0, 30, 0.5);
                        noiseLayer(brownB, "lowpass", t + 1.45, 2.4, 900, 30, 0.7, 0.01, 1.6, 0, true); for (const k of [0, 4, 7, 12]) harp(t + 1.5, HARP[Math.min(HARP.length - 1, k)], 0.3); break;
      case "hitWater":  splash(t, 0.8); bubbles(t + 0.03, 0.3, 16, 300, 1000, 0.3); break;
      // ---- celestial: a harp, played hard
      case "celSwing":  whoosh(t, 0.24, 450, 3200, 0.8); flurry(t + 0.02, 4 + ((Math.random() * 4) | 0), 4, 0.042, 0.34, Math.random() < 0.7 ? 1 : -1); thoom(t + 0.08, 0.22); break;
      case "celHit":    impact(t, 1.4); crunch(t, 1.0); flurry(t, 9 + ((Math.random() * 3) | 0), 3, 0.035, 0.38, -1); noiseLayer(brownB, "lowpass", t, 0.5, 900, 80, 0.7, 0.01, 0.9); break;
      case "celFinale": flurry(t, 0, 13, 0.05, 0.4, 1); flurry(t + 0.68, 12, 13, 0.04, 0.36, -1); for (const k of [0, 3, 5, 8]) harp(t + 1.25, HARP[k], 0.45);
                        impact(t + 1.25, 1.4); crunch(t + 1.25, 1.1); thoom(t + 1.25, 0.9); break;
      case "hitStar":   harp(t, HARP[8 + ((Math.random() * 4) | 0)], 0.3); slashlet(t + 0.02, 0.35); break;
      case "chime":     if (el === "sky") { harp(t, HARP[5 + ((Math.random() * 6) | 0)], 0.28); slashlet(t + 0.03, 0.25); } else if (el === "water") bubbles(t, 0.25, 10, 400, 1200, 0.3); else air(t, 0.5, 0.3); break;
      // ---- Kākau: drums
      case "drum":      pahu(t, 1.1); break;
      case "chant":     ipu(t, 1.0, 0.11); break;
      case "tribalHit": ipu(t, 1.1, 0.1); impact(t + 0.1, 0.7); crunch(t + 0.1, 0.6); break;
      case "tribalSwing": whoosh(t, 0.3, 300, 1600, 0.7); ipu(t + 0.06, 1.0, 0.13); break;
      case "tribalFinale": for (let k = 0; k < 10; k++) pahu(t + k * (0.16 - k * 0.008), 0.6 + k * 0.05); shout(t + 0.2, 0.7, 120, 0.25, -0.3); shout(t + 0.25, 0.7, 142, 0.22, 0.3);
                        pahu(t + 1.05, 1.5); impact(t + 1.05, 1.5); crunch(t + 1.05, 1.2); noiseLayer(brownB, "lowpass", t + 1.05, 1.3, 800, 60, 0.7, 0.01, 1.3, 0, true); break;
      case "hitTribal": ipu(t, 0.7); break;
      // ---- chain sickle
      case "chainWhip": whoosh(t, 0.24, 700, 3800, 0.9); chainRattle(t, 0.16, 7, 0.5); steel(t + 0.14, 2200, 0.05, 0.2); break;
      case "chainSpin": for (let k = 0; k < 3; k++) whoosh(t + k * 0.16, 0.24, 400, 2400, 0.8); chainRattle(t, 0.45, 12, 0.45); break;
      case "chainThrow": whoosh(t, 0.42, 400, 4000, 1.0); chainRattle(t, 0.35, 16, 0.5); steel(t + 0.3, 1600, 0.06, 0.25); impact(t + 0.32, 0.5); break;
      // ---- player
      case "roll":      whoosh(t, 0.3, 300, 1500, 0.6); noiseLayer(brownB, "lowpass", t + 0.05, 0.25, 500, 200, 0.7, 0.03, 0.5); break;
      case "hurt":      impact(t, 1.1); crunch(t, 0.9); noiseLayer(white, "bandpass", t, 0.12, 900, 500, 1, 0.002, 0.6); oscLayer("sawtooth", t, 200, 110, 0.18, 0.005, 0.12); break;
      case "perfect":   noiseLayer(pinkB, "highpass", t, 0.6, 6000, 2000, 0.6, 0.004, 0.6, 0, true); oscLayer("sine", t, 50, 40, 0.6, 0.01, 0.6); whoosh(t, 0.4, 2000, 600, 0.7); break;
      case "portal":    noiseLayer(pinkB, "bandpass", t, 1.4, 200, 2400, 1.2, 0.8, 0.9, 0, true); oscLayer("sine", t, 60, 120, 1.2, 0.5, 0.5, 0, true); gliss(t + 0.3, 0, 6, 0.09, 0.18, 1); break;
      case "pickup":    noiseLayer(pinkB, "bandpass", t, 0.9, 400, 3000, 1.2, 0.4, 0.8, 0, true); impact(t + 0.5, 0.8); ignite(t + 0.5, 0.5); break;
      case "berry":     oscLayer("sine", t, 320, 620, 0.06, 0.002, 0.35); noiseLayer(white, "bandpass", t, 0.06, 2400, 1600, 2, 0.002, 0.4); harp(t + 0.04, HARP[3], 0.18); harp(t + 0.1, HARP[5], 0.14); break;
      // ---- arenas
      case "sealUp":    grind(t, 0.9, 1.0); ignite(t + 0.1, 0.6); thoom(t, 0.7); break;
      case "ahuLight":  knock(t, 0.55); ignite(t + 0.06, 0.9); flame(t + 0.12, 1.4, 0.4, 300, 1500); thoom(t, 0.3); break;
      case "sealDown":  grind(t, 0.6, 0.7); noiseLayer(pinkB, "bandpass", t + 0.2, 1.0, 2400, 300, 0.9, 0.05, 0.6, 0, true); thoom(t, 0.4); break;
      case "warcry":    shout(t, 0.75, 118, 0.3, -0.4); shout(t + 0.04, 0.72, 134, 0.26, 0.4); shout(t + 0.08, 0.7, 152, 0.2, 0); pahu(t, 0.9); pahu(t + 0.28, 0.8); break;
      // the tiki brute: a deep, creaking wooden bellow as it lowers its head, then the charge itself,
      // heavy carved feet pounding faster and faster with the wood groaning under them
      case "bruteRoar": shout(t, 0.9, 64, 0.34, -0.2); shout(t + 0.05, 0.85, 71, 0.3, 0.2); grind(t + 0.1, 0.7, 0.5); knock(t + 0.05, 0.35); knock(t + 0.4, 0.25); noiseLayer(brownB, "bandpass", t, 0.6, 160, 110, 1.5, 0.05, 0.8); break;
      case "bruteCharge": { let tt = t; for (let k = 0; k < 7; k++) { oscLayer("sine", tt, 95, 38, 0.2, 0.002, 0.42 + k * 0.03); noiseLayer(brownB, "lowpass", tt, 0.12, 500, 140, 0.8, 0.002, 0.7); tt += Math.max(0.08, 0.18 - k * 0.017); } knock(t + 0.02, 0.35); knock(t + 0.5, 0.3); grind(t, 1.0, 0.45); noiseLayer(brownB, "lowpass", t, 1.1, 200, 80, 0.7, 0.15, 0.8); break; }
      case "bruteHook": whoosh(t, 0.3, 120, 700, 1.4); thoom(t + 0.12, 0.35); knock(t + 0.14, 0.4); break;
      case "bruteHeave": grind(t, 0.35, 0.7); knock(t, 0.5); shout(t + 0.05, 0.35, 82, 0.22, 0); whoosh(t + 0.3, 0.4, 150, 900, 1.2); break;
      case "stampede":  for (let k = 0; k < 14; k++) { impact(t + k * 0.05 + Math.random() * 0.03, 0.35); } noiseLayer(brownB, "lowpass", t, 0.9, 260, 90, 0.7, 0.1, 0.9); break;   // a herd thundering in
      case "geyser":    noiseLayer(brownB, "lowpass", t, 1.3, 300, 900, 0.8, 0.05, 1.0); noiseLayer(white, "bandpass", t + 0.05, 1.2, 1800, 3200, 0.8, 0.1, 0.5); bubbles(t, 0.9, 30, 200, 600, 0.3); break;
      case "zap":       arc(t, 0.3, 0.9, 1400, 3000); zapChirp(t, 0.16, 2400, 120, 0.25); break;
      case "screech":   oscLayer("sawtooth", t, 1400, 2200, 0.35, 0.02, 0.06); noiseLayer(white, "bandpass", t, 0.4, 3000, 4500, 3, 0.02, 0.35); break;
      // the forge: the anvil's ring under Kamaka's hammer (soft, it repeats), and the hiss of a quench
      case "clank":     impact(t, 0.35); steel(t, 1580 * r, 0.16, 0.12); steel(t + 0.004, 2390 * r, 0.1, 0.06); break;
      case "steam":     noiseLayer(white, "highpass", t, 1.1, 2600, 1800, 0.7, 0.04, 0.45); noiseLayer(white, "bandpass", t, 0.5, 5200, 4200, 2, 0.01, 0.2); bubbles(t, 0.4, 6, 400, 900, 0.15); break;
      // ---- the Sea Roads: every "sr_" sound is in srSound (at the end)
      default: if (kind.startsWith("sr_")) srSound(kind, t, r); break;
      case "pop":       bubbles(t, 0.08, 3, 700, 1600, 0.35); noiseLayer(white, "bandpass", t, 0.03, 2400, 1800, 2, 0.001, 0.3); break;
      case "splash":    splash(t, 0.9); bubbles(t + 0.05, 0.3, 12, 300, 900, 0.3); break;
      case "clack":     knock(t, 0.7); noiseLayer(white, "bandpass", t, 0.04, 3500, 3500, 4, 0.001, 0.5); break;
      case "land":      impact(t, 0.6); noiseLayer(brownB, "lowpass", t, 0.3, 600, 150, 0.7, 0.005, 0.7); break;
      // ---- creatures
      case "mat_wood":  knock(t, 0.9); crackle(t, 0.12, 4, 0.5); break;                          // a blade biting carved koa
      case "mat_plant": squelch(t, 0.9); break;                                                  // a wet green stalk
      case "mat_fire":  sizzle(t, 0.3, 0.6); flame(t, 0.25, 0.4, 700, 1800); break;              // striking living flame
      case "mat_flesh": noiseLayer(brownB, "lowpass", t, 0.14, 420, 160, 1, 0.002, 1.0); noiseLayer(white, "bandpass", t, 0.08, 1100, 500, 1.4, 0.002, 0.4); break;
      case "geckoHiss": noiseLayer(white, "bandpass", t, 0.3, 4200, 3000, 1.5, 0.02, 0.5); break;
      case "vineRustle": for (let k = 0; k < 6; k++) noiseLayer(white, "bandpass", t + k * rnd(0.03, 0.07), 0.08, rnd(2500, 4500), 1800, 1.2, 0.01, 0.35); break;
      case "vineHiss":  noiseLayer(white, "bandpass", t, 0.5, 3200, 2200, 2, 0.1, 0.45); noiseLayer(brownB, "lowpass", t, 0.5, 300, 200, 0.8, 0.2, 0.4); break;
      case "vineLash":  whoosh(t, 0.16, 500, 4200, 1.0); noiseLayer(white, "highpass", t + 0.12, 0.03, 2500, 2500, 0.7, 0.001, 0.8); squelch(t + 0.1, 0.4); break;   // a whip crack
      case "vineSpit":  for (let k = 0; k < 3; k++) { noiseLayer(white, "bandpass", t + k * 0.05, 0.05, 1200, 700, 2, 0.002, 0.7); oscLayer("sine", t + k * 0.05, 300, 120, 0.06, 0.002, 0.3); } break;
      case "vineBurst": impact(t, 0.9); crunch(t, 0.8); grind(t, 0.3, 0.5); crackle(t, 0.3, 10, 0.6); break;   // earth breaking open
      case "wispSwoop": whoosh(t, 0.55, 300, 2400, 0.7); flame(t, 0.55, 0.6, 600, 2200); crackle(t, 0.4, 10, 0.5); break;
      case "wispPulse": ignite(t, 0.6); noiseLayer(pinkB, "bandpass", t, 0.6, 2200, 300, 1.4, 0.01, 0.7); break;
      case "wispShed":  for (let k = 0; k < 5; k++) { flame(t + k * 0.02, 0.18, 0.2, 1200, 3000); } crackle(t, 0.3, 14, 0.8); break;
      case "wispBeam":  flame(t, 2.2, 0.35, 300, 600); oscLayer("sawtooth", t + 0.5, 82, 78, 1.7, 0.08, 0.05); buzz(t + 0.55, 1.6, 0.12); break;
      case "spores":    noiseLayer(brownB, "lowpass", t, 0.25, 500, 200, 0.8, 0.005, 0.7); noiseLayer(white, "highpass", t + 0.05, 1.2, 5000, 3000, 0.6, 0.3, 0.18); break;
      // ---- the Ancient Ruins (zone 3)
      case "mat_stone": knock(t, 1.0); crunch(t, 0.7); noiseLayer(white, "bandpass", t, 0.06, 2600, 2000, 3, 0.001, 0.5); crackle(t, 0.15, 5, 0.35); break;   // a blade on carved stone
      case "stoneWake": grind(t, 1.1, 0.9); for (let k = 0; k < 8; k++) knock(t + rnd(0.1, 1.0), rnd(0.15, 0.4)); noiseLayer(brownB, "lowpass", t, 1.2, 120, 60, 0.8, 0.3, 0.8); thoom(t + 0.9, 0.4); break;   // stone waking: grinding, pebbles pattering off it
      case "stoneHop":  impact(t + 0.28, 0.7); grind(t + 0.27, 0.12, 0.5); noiseLayer(brownB, "lowpass", t + 0.28, 0.2, 300, 80, 0.8, 0.003, 0.6); break;
      case "stoneGrind": grind(t, 0.6, 0.8); noiseLayer(brownB, "bandpass", t, 0.6, 90, 140, 3, 0.2, 0.5); break;
      case "spikes":    for (let k = 0; k < 8; k++) { const tt = t + 0.45 + k * 0.07; crunch(tt, 0.5); knock(tt, 0.4); } thoom(t + 0.45, 0.4); break;   // stone breaking upward, one spike after another
      case "chant":     for (let k = 0; k < 4; k++) shout(t + k * 0.2, 0.22, 140 + (k & 1) * 22, 0.12, rnd(-0.3, 0.3)); ipu(t, 0.6, 0.08); ipu(t + 0.4, 0.5, 0.08); break;
      case "skullCast": noiseLayer(pinkB, "bandpass", t, 0.7, 300, 1400, 1.8, 0.2, 0.45, 0, true); for (let k = 0; k < 3; k++) whoosh(t + 0.4 + k * 0.12, 0.3, 500, 2200, 0.4); break;
      case "blink":     noiseLayer(pinkB, "lowpass", t, 0.4, 1800, 200, 0.7, 0.005, 0.7); whoosh(t, 0.25, 2000, 400, 0.5); break;   // gone in a puff of smoke
      case "wardUp":    noiseLayer(pinkB, "bandpass", t, 0.8, 900, 2600, 2, 0.05, 0.5, 0, true); thoom(t, 0.25); break;
      case "mooHiss":   noiseLayer(white, "bandpass", t, 0.45, 3600, 2600, 1.4, 0.04, 0.6); noiseLayer(brownB, "lowpass", t, 0.4, 260, 160, 0.8, 0.05, 0.35); break;
      case "spit":      noiseLayer(white, "bandpass", t, 0.08, 1500, 900, 2.5, 0.002, 0.8); squelch(t + 0.02, 0.5); whoosh(t + 0.05, 0.3, 600, 1400, 0.35); break;
      case "tongue":    whoosh(t, 0.14, 900, 4400, 0.9); squelch(t + 0.12, 0.6); noiseLayer(white, "highpass", t + 0.13, 0.02, 3000, 3000, 0.7, 0.001, 0.6); break;   // a wet whip crack
      case "tailWhip":  whoosh(t, 0.4, 200, 1800, 1.2); thoom(t + 0.15, 0.3); break;
      case "whoosh":    whoosh(t, 0.4, 300, 1600, 0.8); break;
      // ---- the volcano (Section 5): its hazards, and the volcanic versions the level swaps in for its creatures
      case "windGust":  gale(t, 2.8, 0.55); break;
      case "ashDraft":  gale(t, 3.2, 0.32); noiseLayer(brownB, "lowpass", t, 3.4, 60, 200, 0.9, 1.2, 1.2, 0, true); break;
      case "fissure":   noiseLayer(brownB, "lowpass", t, 1.4, 60, 220, 0.9, 0.9, 1.6, 0, true); hiss(t + 0.3, 1.1, 0.18); crackle(t + 0.4, 1, 12, 0.3); break;
      case "crustCrack": crackle(t, 0.5, 22, 0.55); noiseLayer(brownB, "bandpass", t, 0.6, 320, 170, 8, 0.1, 1.2); hiss(t + 0.15, 0.5, 0.1); gloop(t + 0.35, 0.7); break;
      case "v_fire":    fwoomp(t, 0.55, 1.2); flame(t + 0.03, 0.7, 0.8, 300, 1100); crackle(t + 0.05, 0.7, 20, 0.9); hiss(t + 0.1, 0.35, 0.16); break;
      case "v_stone":   noiseLayer(white, "lowpass", t, 0.05, 4000, 1600, 0.7, 0.001, 2.2); noiseLayer(brownB, "bandpass", t, 0.3, 300, 110, 1.3, 0.002, 3.4); noiseLayer(brownB, "lowpass", t, 0.4, 140, 50, 1, 0.004, 3); knock(t, 1); crunch(t, 1.8); skitter2(t + 0.1, 5, 0.7, rnd(-0.4, 0.4)); break;
      case "v_boom":    noiseLayer(white, "lowpass", t, 0.08, 5000, 1200, 0.7, 0.001, 2.8); noiseLayer(brownB, "lowpass", t, 1.8, 600, 40, 0.8, 0.004, 4.6, 0, true); noiseLayer(brownB, "bandpass", t, 0.5, 240, 90, 1.4, 0.003, 3.2); crunch(t, 2); crackle(t + 0.1, 1.2, 26, 0.9); skitter2(t + 0.3, 7, 0.6, rnd(-0.5, 0.5)); break;
      case "v_grind":   noiseLayer(brownB, "bandpass", t, 0.7, 240, 150, 3, 0.05, 3); for (let k = 0; k < 5; k++) stoneTick(t + Math.random() * 0.6, rnd(0.35, 0.7)); break;
      case "v_wake":    noiseLayer(brownB, "bandpass", t, 1.2, 200, 120, 3, 0.2, 1.8); skitter2(t + 0.1, 10, 0.5, rnd(-0.4, 0.4)); noiseLayer(brownB, "lowpass", t, 1.3, 110, 50, 0.9, 0.3, 1.2, 0, true); break;
      case "v_hawk":    cry(t, 0.8, 2300, 1300, 0.32, 0); cry(t + 0.05, 0.65, 3100, 1900, 0.12, 0.2); flame(t, 0.9, 0.22, 400, 900); break;
      case "v_screech": cry(t, 0.45, 2700, 1900, 0.28, rnd(-0.3, 0.3)); noiseLayer(white, "bandpass", t, 0.35, 3000, 2200, 2, 0.02, 0.2); break;
      case "v_brood":   for (let k = 0; k < 18; k++) stoneTick(t + k * rnd(0.02, 0.06), 0.3); growlN(t + 0.05, 1.3, 120, 0.5, 0); noiseLayer(brownB, "lowpass", t, 1.4, 140, 60, 0.9, 0.2, 1.0, 0, true); break;
      case "v_wing":    for (let k = 0; k < 3; k++) { const tt = t + k * 0.24; noiseLayer(brownB, "lowpass", tt, 0.2, 420, 120, 0.9, 0.03, 1.1); noiseLayer(pinkB, "bandpass", tt + 0.02, 0.16, 1800, 700, 0.9, 0.01, 0.35); crackle(tt + 0.01, 0.08, 5, 0.12); } break;
      case "v_nova":    fwoomp(t, 0.9, 1.1); flame(t + 0.05, 1.4, 0.8, 250, 1300); erupt(t, 0.5, 0); crackle(t + 0.1, 1.2, 30, 0.6); break;
      case "v_beam":    flame(t, 2.2, 0.55, 300, 800); hiss(t + 0.3, 1.8, 0.16); crackle(t + 0.3, 1.8, 30, 0.35); break;
      case "v_charge":  { let tt = t; for (let k = 0; k < 7; k++) { noiseLayer(brownB, "lowpass", tt, 0.16, 300, 80, 0.9, 0.002, 1.3); stoneTick(tt + 0.01, 0.25); tt += Math.max(0.08, 0.18 - k * 0.017); } skitter2(t + 0.2, 8, 0.35, 0); break; }
      case "burrow":    noiseLayer(brownB, "lowpass", t, 0.6, 400, 90, 0.8, 0.02, 0.9); grind(t, 0.5, 0.5); crackle(t, 0.5, 14, 0.4); break;
      case "chitter":   for (let k = 0; k < 9; k++) noiseLayer(white, "bandpass", t + k * rnd(0.025, 0.05), 0.02, rnd(2400, 4200), 2000, 5, 0.001, 0.5); break;   // mandibles clicking
      case "burst":     impact(t, 1.1); crunch(t, 1.0); grind(t, 0.25, 0.6); crackle(t, 0.35, 16, 0.7); bubbles(t + 0.05, 0.3, 8, 300, 900, 0.3); break;   // the floor breaking, something wet coming up
      case "jellyPulse": noiseLayer(pinkB, "bandpass", t, 0.85, 200, 900, 1.6, 0.7, 0.4, 0, true); oscLayer("sine", t, 80, 150, 0.85, 0.6, 0.2); break;   // the bell gathering its light
      case "jellyRelease": noiseLayer(pinkB, "bandpass", t, 0.8, 2400, 300, 1.2, 0.005, 0.7, 0, true); oscLayer("sine", t, 160, 60, 0.6, 0.004, 0.45); bubbles(t, 0.4, 10, 500, 1500, 0.25); break;
      case "sting":     for (let k = 0; k < 5; k++) noiseLayer(white, "highpass", t + k * 0.05, 0.04, 4000, 5000, 0.8, 0.001, 0.4); squelch(t, 0.3); break;
      case "squelch":   squelch(t, 0.9); bubbles(t, 0.3, 6, 200, 600, 0.3); break;
      case "mitePounce": whoosh(t, 0.15, 1200, 3200, 0.5); for (let k = 0; k < 4; k++) noiseLayer(white, "bandpass", t + k * 0.03, 0.02, 3800, 3000, 4, 0.001, 0.35); break;
      case "hawkScream": { const f = 2600; tone(t, f, f * 0.62, 0.7, 0.12, 0, "sawtooth", [9, 14]); tone(t, f * 1.5, f * 0.9, 0.6, 0.05, 0.2, "sine", [9, 14]); noiseLayer(white, "bandpass", t, 0.6, 3200, 2200, 2, 0.02, 0.25); break; }
      case "hawkCry": { const f = 2300; tone(t, f, f * 0.75, 0.32, 0.08, 0, "sawtooth", [8, 10]); tone(t + 0.36, f * 0.95, f * 0.7, 0.3, 0.06, 0, "sawtooth", [8, 10]); break; }
      case "wingBeat": for (let k = 0; k < 3; k++) { noiseLayer(brownB, "lowpass", t + k * 0.22, 0.2, 500, 160, 0.8, 0.02, 0.9); whoosh(t + k * 0.22, 0.2, 200, 700, 0.7); } break;
      case "mooRoar":   shout(t, 0.9, 58, 0.36, -0.2); shout(t + 0.06, 0.85, 66, 0.3, 0.2); noiseLayer(white, "bandpass", t, 1.0, 3200, 2000, 1.2, 0.1, 0.5); noiseLayer(brownB, "lowpass", t, 1, 180, 90, 0.8, 0.1, 0.7); thoom(t + 0.2, 0.5); break;   // a hiss as big as a house, and a growl under it
      case "mooShriek": noiseLayer(white, "bandpass", t, 0.8, 4800, 2400, 1.5, 0.02, 0.8); shout(t, 0.6, 140, 0.25, 0); squelch(t + 0.5, 1.0); crunch(t + 0.55, 0.8); break;
      case "broodRoar": for (let k = 0; k < 24; k++) noiseLayer(white, "bandpass", t + k * rnd(0.02, 0.05), 0.03, rnd(1800, 4200), 2000, 5, 0.001, 0.45); noiseLayer(brownB, "lowpass", t, 1.4, 140, 60, 0.9, 0.2, 0.9); oscLayer("sawtooth", t + 0.1, 48, 40, 1.2, 0.2, 0.06); thoom(t + 0.3, 0.6); break;   // a thousand legs and mandibles, and the floor shaking
      case "guard":     knock(t, 0.6); break;
      case "spearLunge": whoosh(t, 0.24, 250, 2200, 1.1); noiseLayer(pinkB, "bandpass", t, 0.16, 700, 500, 2, 0.01, 0.4); break;
      case "spearSweep": whoosh(t, 0.42, 200, 1600, 1.2); thoom(t + 0.1, 0.3); break;
      case "inhale":    noiseLayer(pinkB, "bandpass", t, 0.45, 600, 1600, 1.6, 0.35, 0.35); break;
      case "dart":      noiseLayer(white, "bandpass", t, 0.07, 1300, 2600, 2, 0.003, 1.0); whoosh(t + 0.03, 0.18, 1500, 5000, 0.55); break;   // a sharp puff, then the dart's hiss
      case "throw":     whoosh(t, 0.3, 300, 1400, 0.6); break;
      case "hop":       noiseLayer(brownB, "lowpass", t, 0.15, 500, 200, 0.7, 0.005, 0.4); break;
      case "swingClub": whoosh(t, 0.24, 250, 1600, 0.9); break;
      // ---- UI
      case "ultReady":  noiseLayer(pinkB, "bandpass", t, 0.7, 200, 3200, 1.4, 0.6, 1.0); oscLayer("sine", t + 0.6, 70, 45, 0.5, 0.003, 0.9); break;
      case "equip":     noiseLayer(white, "bandpass", t, 0.28, 1500, 5000, 5, 0.12, 1.0); steel(t + 0.22, 2000, 0.04, 0.2); break;
    }
    // the element rides along with the swing: flame follows the blade, water gushes, the harp sweeps
    function elementSwing(t0, dur) {
      if (el === "fire") { flame(t0 + 0.02, dur + 0.25, 0.7, 300, 1600); crackle(t0 + 0.05, dur + 0.2, 10, 0.7); }
      else if (el === "water") { gush(t0, dur + 0.25, 0.65); }
      else if (el === "sky") flurry(t0, 3 + ((Math.random() * 5) | 0), 3, 0.04, 0.28, 1);
      else if (el === "storm") arc(t0 + 0.03, dur, 0.55, 1500, 3200);
      else if (el === "stone") grind(t0 + dur * 0.4, 0.3, 0.4);
      else if (el === "life") { rustle(t0 + 0.02, dur + 0.35, 0.55); noiseLayer(brownB, "bandpass", t0 + dur * 0.5, 0.12, 320, 220, 5, 0.01, 0.3); }
      else if (el === "plasma") { arc(t0 + 0.02, dur, 0.3, 2400, 5200, true); oscLayer("sine", t0, 80, 50, dur + 0.1, 0.02, 0.3); }
    }
  };

  // ---------------------------------------------------------------- footsteps
  // Footsteps, one voice per surface:
  //   grass - a soft swish of blades and a muffled heel
  //   dirt  - a dull thud with a little grit
  //   sand  - a crunch of fine grains that shift under the foot
  //   wood  - a hollow knock off the planks, now and then a creak
  //   tile  - a hard click and a short ring off cut stone
  //   water - (shallow water) a splash, a slap, and a couple of bubbles
  function burst(t, len, ft, f, q, v, curve) {
    bus();
    const s2 = ac.createBufferSource(), g = ac.createGain(), fl = filt(ft, f, q);
    s2.buffer = white; g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0.0001, t + len * 0.1, len / (1 + (curve || 2.5)));
    s2.connect(fl); fl.connect(g); g.connect(master); s2.start(t, Math.random() * 2, len + 0.05);
  }
  function thump(t, f0, f1, len, v) { const o = ac.createOscillator(), og = gain(v); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); og.gain.setValueAtTime(v, t); og.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(og); og.connect(master); o.start(t); o.stop(t + len + 0.02); }
  Amb.step = function (surface, run) {
    if (!ac || Amb.muted) return;
    const t = ac.currentTime, k = (run ? 1.3 : 1) * (0.85 + Math.random() * 0.3), p = 0.92 + Math.random() * 0.16;
    switch (surface) {
      case "grass": burst(t, 0.09, "highpass", 2600 * p, 0.6, 0.05 * k, 1.6); burst(t + 0.025, 0.07, "bandpass", 1400 * p, 0.8, 0.035 * k); thump(t, 90, 60, 0.06, 0.05 * k); break;
      case "dirt": burst(t, 0.06, "lowpass", 700 * p, 0.7, 0.2 * k); burst(t + 0.01, 0.04, "bandpass", 2600 * p, 1.5, 0.03 * k); thump(t, 110, 70, 0.07, 0.07 * k); break;
      case "sand": for (let i = 0; i < 5; i++) burst(t + i * 0.012 + Math.random() * 0.008, 0.025, "bandpass", (2200 + Math.random() * 1600) * p, 2, 0.05 * k); burst(t, 0.08, "lowpass", 900 * p, 0.6, 0.1 * k); break;
      case "wood": burst(t, 0.09, "bandpass", 380 * p, 2.5, 0.45 * k); thump(t, 190 * p, 110 * p, 0.1, 0.12 * k); if (Math.random() < 0.12) { const o = ac.createOscillator(), og = gain(0.02); o.type = "sawtooth"; o.frequency.setValueAtTime(140, t + 0.04); o.frequency.linearRampToValueAtTime(175, t + 0.2); og.gain.setValueAtTime(0.02, t + 0.04); og.gain.exponentialRampToValueAtTime(0.001, t + 0.22); const bf = filt("bandpass", 900, 3); o.connect(bf); bf.connect(og); og.connect(master); o.start(t + 0.04); o.stop(t + 0.24); } break;
      case "tile": burst(t, 0.03, "bandpass", 2600 * p, 4, 0.22 * k, 4); burst(t + 0.004, 0.05, "bandpass", 5200 * p, 6, 0.06 * k, 3); thump(t, 140, 90, 0.05, 0.08 * k); break;
      case "water": { bus(); const src = ac.createBufferSource(), g = ac.createGain(), len = 0.18; src.buffer = white; const fl = filt("bandpass", 700 * p, 1.4); fl.frequency.setValueAtTime(700 * p, t); fl.frequency.exponentialRampToValueAtTime(2600 * p, t + 0.08); g.gain.setValueAtTime(0.22 * k, t); g.gain.setTargetAtTime(0.0001, t + 0.02, len / 3); src.connect(fl); fl.connect(g); g.connect(master); src.start(t, Math.random() * 2, len + 0.05);
        thump(t, 120, 70, 0.05, 0.06 * k); for (let i = 0; i < 2; i++) { const bt = t + 0.04 + Math.random() * 0.08, o = ac.createOscillator(), og = gain(0.03 * k); o.frequency.setValueAtTime(380 + Math.random() * 300, bt); o.frequency.exponentialRampToValueAtTime(900 + Math.random() * 500, bt + 0.03); og.gain.setValueAtTime(0.03 * k, bt); og.gain.exponentialRampToValueAtTime(0.001, bt + 0.04); o.connect(og); og.connect(master); o.start(bt); o.stop(bt + 0.05); } break; }
      // basalt cinders: grit crunching under the sole, a few small stones knocking
      case "cinder": for (let i = 0; i < 6; i++) burst(t + i * 0.01 + Math.random() * 0.01, 0.03, "bandpass", (1500 + Math.random() * 2200) * p, 2.5, 0.06 * k); burst(t, 0.07, "lowpass", 600 * p, 0.7, 0.16 * k); if (Math.random() < 0.3) burst(t + 0.05, 0.04, "bandpass", 2400 * p, 9, 0.08 * k, 4); break;
      // the cooling crust: brittle, crackling, a breath of heat
      case "crust": for (let i = 0; i < 7; i++) burst(t + Math.random() * 0.06, 0.015, "bandpass", (3000 + Math.random() * 3000) * p, 3, 0.07 * k, 4); burst(t, 0.06, "lowpass", 500 * p, 0.7, 0.14 * k); burst(t + 0.02, 0.18, "highpass", 4000, 0.6, 0.02 * k, 1.5); break;
      // through slag and fire (mid-roll, or burning): a sizzle and a thick plop
      case "lava": burst(t, 0.25, "highpass", 3400 * p, 0.6, 0.05 * k, 1.5); burst(t, 0.1, "lowpass", 380 * p, 1.4, 0.2 * k); break;
      default: burst(t, 0.07, "bandpass", 1800 * p, 1.2, 0.16 * k);
    }
  };

  // ---------------------------------------------------------------- per-frame mix
  Amb.update = function (t, px, py) {
    if (!ac || !isFinite(px) || !isFinite(py)) return;
    if (ac.state === "suspended") ac.resume();
    sleepLayers();
    if (Amb.scene && Amb.scene.startsWith("sr_")) { srAmbience(t, px, py); return; }    // the Sea Roads mode (js/sr_*.js) mixes its own sea
    if (srOn) srSilence();
    // how much ocean / river / jungle is around the player (sampled a few times a second)
    if (t > proxT) {
      proxT = t + 0.3;
      let oc = 0, rv = 0, tot = 0;
      const W = World.W, H = World.H;
      for (let dy = -260; dy <= 260; dy += 40) for (let dx = -300; dx <= 300; dx += 40) {
        const x = (px + dx) | 0, y = (py + dy) | 0, w = 1 / (1 + (dx * dx + dy * dy) / 20000);
        tot += w;
        if (x < 0 || y < 0 || x >= W || y >= H) { oc += w; continue; }
        const i = y * W + x;
        if (World.terr[i] === World.WATER) { if (World.oceanMask[i]) oc += w; else rv += w; }
      }
      oceanProx = Math.min(1, (oc / tot) * 2.2);
      riverProx = Math.min(1, (rv / tot) * 4);
      nearTrees = K.clamp(1 - oceanProx * 0.8, 0.2, 1);
    }
    if (Amb.scene !== "sanctum" && !Amb.scene.startsWith("volcano_")) { set(rumbleG.gain, 0, 0.8); set(humG.gain, 0, 0.8); }
    if (Amb.scene.startsWith("volcano_")) { volcanoAmbience(t, px, py); return; }
    if (Amb.scene !== "highlands") set(cicG.gain, 0, 0.8);
    if (Amb.scene === "sanctum") {      // inside the sleeping volcano: it breathes, bubbles, groans and drips
      for (const g of [rustleG, surfG, washG, riverG, bugG, lapG]) set(g.gain, 0, 0.6);
      const breath = 0.5 + 0.5 * Math.sin(t * 0.11) * Math.sin(t * 0.037 + 1);
      set(rumbleG.gain, 0.16 + 0.22 * breath, 1.5); set(droneG.gain, 0.06, 1.2); set(humG.gain, 0.05 + 0.02 * Math.sin(t * 0.5), 1);
      set(windG.gain, 0.03 + 0.05 * breath, 1); set(windF.frequency, 180 + 120 * breath, 1);   // the draught up the crater
      volcanoEvents();
      return;
    }
    if (Amb.scene && Amb.scene.startsWith("ruins")) { ruinsAmbience(t, px, py); return; }
    if (Amb.scene === "cave") {
      for (const g of [windG, rustleG, surfG, washG, riverG, bugG]) set(g.gain, 0, 0.6);
      set(surfG.gain, 0.04, 0.8);
      set(droneG.gain, 0.16, 1.2);
      set(lapG.gain, 0.07, 1.2);
      return;
    }
    const seaLv = Amb.scene.startsWith("sea");
    if (!seaLv) { set(droneG.gain, 0, 0.8); set(lapG.gain, 0, 0.8); }
    if (Amb.scene === "highlands") { oceanProx = 0; riverProx = 0; nearTrees = 0.6; proxT = t + 1e9; }
    else if (seaLv) { seaAmbience(t, px, py); proxT = t + 1e9; }
    else if (proxT > t + 1e8) proxT = 0;
    const s = K.windStrength(t, px, py);
    const hi = Amb.scene === "highlands";     // up high the wind is stronger, lower and more hollow
    set(windG.gain, (hi ? 0.1 : 0.05) + (hi ? 0.34 : 0.26) * Math.pow(s, 1.4), 0.4);
    set(windF.frequency, (hi ? 220 : 300) + (hi ? 380 : 520) * s, 0.5);
    set(rustleG.gain, (0.006 + 0.05 * s * s) * nearTrees, 0.3);
    // surf follows the on-screen tide: hiss as the wave rushes up, fading as it drains
    let ph = t * 0.12 + px * 0.0032 + py * 0.0024 + K.noise(px * 0.012, py * 0.012) * 0.35;
    ph -= Math.floor(ph);
    const reach = ph < 0.33 ? Math.sin((ph / 0.33) * Math.PI * 0.5) : Math.cos(((ph - 0.33) / 0.67) * Math.PI * 0.5);
    set(surfG.gain, oceanProx * (0.22 + 0.18 * reach), 0.3);
    set(washG.gain, oceanProx * (ph < 0.33 ? 0.03 + 0.12 * reach : 0.02 + 0.05 * reach), 0.15);
    set(riverG.gain, riverProx * 0.16, 0.4);
    set(bugG.gain, hi ? 0.03 + 0.02 * Math.sin(t * 0.17) : 0.006 + 0.01 * (0.5 + 0.5 * Math.sin(t * 0.13)) * nearTrees, 1);
    if (seaLv) seaEvents(Amb.scene);
    if (hi) {    // the jungle: cicadas in long swells, everything else calling over them
      const sw2 = Math.max(0, Math.sin(t * 0.085)) * Math.max(0, Math.sin(t * 0.21 + 2));
      set(cicG.gain, 0.012 + 0.07 * sw2, 1.2); set(cicF.frequency, 3900 + 900 * sw2, 1.5);
      jungleEvents();
    }
    // birds
    if (ac.currentTime > nextBird) {
      const r = Math.random(), v = 0.05 + Math.random() * 0.05, pan = Math.random() * 1.6 - 0.8, t0 = ac.currentTime + 0.02;
      if (oceanProx > 0.35 && r < (Amb.scene === "sea_isles" ? 0.6 : Amb.scene === "sea_vents" ? 0.15 : 0.35)) { CALLS.gull(t0, v, pan); if (Amb.scene === "sea_isles" && Math.random() < 0.4) CALLS.gull(t0 + rnd(0.3, 0.8), v * 0.7, pan + 0.2); }
      else if (r < 0.45) CALLS.whistle(t0, v * nearTrees, pan);
      else if (r < 0.62) CALLS.trill(t0, v * nearTrees, pan);
      else if (r < 0.8) CALLS.dove(t0, v * 0.9, pan);
      else CALLS.chatter(t0, v * nearTrees, pan);
      nextBird = ac.currentTime + (hi ? 0.6 + Math.random() * 2.2 : 1.8 + Math.random() * 5);
    }
  };
  // ---- the Archipelago (Zone 2). How much sea is round the hero, and how deep, is sampled from the level's
  // own water; the surf, the breeze and the water at your legs follow it. Each land then has its own life.
  let seaDeep = 0, seaNear = 0, seaWade = 0, seaT = 0;
  function seaAmbience(t, px, py) {
    if (t > seaT && window.Level && Level.cur) {
      seaT = t + 0.3; let w = 0, dp = 0, tot = 0;
      for (let dy = -240; dy <= 240; dy += 40) for (let dx = -300; dx <= 300; dx += 50) { const k = 1 / (1 + (dx * dx + dy * dy) / 26000), v = Level.waterAt(px + dx, py + dy); tot += k; if (v) w += k; if (v >= 12) dp += k; }
      seaNear = Math.min(1, (w / tot) * 1.6); seaDeep = Math.min(1, (dp / tot) * 2); seaWade = Level.waterAt(px, py) ? 1 : 0;
      oceanProx = Math.max(0.35, seaNear); riverProx = 0; nearTrees = Amb.scene === "sea_isles" ? 0.5 : 0.2;
    }
    const vents = Amb.scene === "sea_vents", reef = Amb.scene === "sea_reef";
    // the water at your legs as you wade: a soft slosh that comes and goes
    set(lapG.gain, seaWade * (0.06 + 0.03 * Math.sin(t * 1.7)), 0.3);
    // open water far out: the low swell of the deep, and on the Thermal Cliffs the mountain's rumble
    set(droneG.gain, 0.02 + seaDeep * 0.05 + (reef ? 0.025 : 0), 1.2);
    set(rumbleG.gain, vents ? 0.07 + 0.06 * Math.max(0, Math.sin(t * 0.13)) : 0, 1.5);
    const L = Level.cur;
    // a feeding frenzy churns the water
    if (L && L.school && L.school.active && ac.currentTime > (seaAmbience.churn || 0)) { seaAmbience.churn = ac.currentTime + rnd(0.25, 0.6); bus(); splash(ac.currentTime + 0.02, rnd(0.04, 0.09)); if (Math.random() < 0.3) bubbles(ac.currentTime + 0.02, 0.4, 8, 500, 1400, 0.04); }
    // the Storm Ray's lagoon: static in the air, thunder rolling far off
    const ray = L && L.enemies.find((e) => e.type === "giantray" && !e.dead);
    if (ray && ac.currentTime > (seaAmbience.storm || 0)) { seaAmbience.storm = ac.currentTime + rnd(1.5, 4); bus(); if (Math.random() < 0.45) thunder(ac.currentTime + 0.05, 0.12, true); else crackle(ac.currentTime + 0.02, 1.2, 14, 0.05); }
  }
  function seaEvents(sc) {
    const now = ac.currentTime; if (now < nextAtmo || Amb.muted) return;
    bus(); const r = Math.random(), t0 = now + 0.02, pan = rnd(-0.9, 0.9);
    if (sc === "sea_reef") {
      // the reef is never quiet: snapping shrimp crackling under the water, fizzing bubbles, small chimes of
      // water moving through coral, and something big singing far off
      if (r < 0.45) crackle(t0, rnd(1.5, 3), 18 + ((Math.random() * 20) | 0), 0.035);
      else if (r < 0.65) bubbles(t0, rnd(0.6, 1.4), 6 + ((Math.random() * 8) | 0), 700, 2200, 0.03);
      else if (r < 0.8) { const f = rnd(1800, 2600); for (let k = 0; k < 3; k++) tone(t0 + k * rnd(0.12, 0.25), f * (1 + k * 0.12), f * (1 + k * 0.12), 0.25, 0.012, pan, "sine"); }
      else if (r < 0.92) whale(t0, 0.035, pan);
      else noiseLayer(brownB, "lowpass", t0, rnd(2, 3), 120, 220, 0.8, 0.8, 0.5, pan, true);   // a swell breaking on the outer reef
      nextAtmo = now + 0.6 + Math.random() * 1.8;
    } else if (sc === "sea_vents") {
      // the cliffs: the ground rumbling, steam hissing from the vents, boiling water, wind moaning on the rock,
      // a pueo calling from the heights, pebbles clattering down, the surf thudding into basalt
      if (r < 0.22) noiseLayer(white, "highpass", t0, rnd(1.4, 2.6), 3200, 5600, 0.6, 0.5, 0.1, pan, true);
      else if (r < 0.38) { for (let k = 0; k < 3 + ((Math.random() * 4) | 0); k++) { const f = rnd(90, 190), tt = t0 + k * rnd(0.06, 0.2); tone(tt, f, f * rnd(1.6, 2.4), rnd(0.06, 0.14), 0.05, pan); } }
      else if (r < 0.52) { const f = rnd(240, 330); noiseLayer(pinkB, "bandpass", t0, rnd(2.5, 4), f, f * 1.3, 6, 1.2, 0.25, pan, true); }   // wind moaning on the cliff
      else if (r < 0.64) { const f = rnd(300, 360); tone(t0, f, f * 0.94, 0.28, 0.035, pan, "sine", [4, 4]); tone(t0 + 0.42, f * 0.9, f * 0.84, 0.36, 0.03, pan, "sine", [4, 4]); }   // a pueo's low hoot
      else if (r < 0.76) { for (let k = 0; k < 5 + ((Math.random() * 5) | 0); k++) noiseLayer(white, "bandpass", t0 + k * rnd(0.05, 0.14), 0.04, rnd(1500, 3200), 1200, 3, 0.002, 0.05, pan); }   // pebbles clattering down the cliff
      else if (r < 0.9) { noiseLayer(brownB, "lowpass", t0, 1.6, 90, 200, 0.9, 0.05, 0.9, pan, true); noiseLayer(white, "bandpass", t0 + 0.08, 1.2, 900, 400, 0.7, 0.05, 0.12, pan, true); }   // surf against the cliff
      else { noiseLayer(brownB, "lowpass", t0, 2.8, 50, 140, 0.9, 1.1, 0.8, 0, true); crackle(t0 + 0.6, 1.4, 8, 0.08); }   // the mountain shifts
      nextAtmo = now + 0.9 + Math.random() * 2.4;
    } else {
      // the Outer Isles: palms rattling in the trade wind, terns, a big wave breaking out on the reef,
      // and now and then whale song carried across the water
      if (r < 0.3) { for (let k = 0; k < 6 + ((Math.random() * 6) | 0); k++) noiseLayer(white, "bandpass", t0 + k * rnd(0.03, 0.08), 0.07, rnd(2500, 4200), 2000, 2, 0.004, 0.02, pan); }   // palm fronds clattering
      else if (r < 0.5) { const f = rnd(2600, 3200); for (let k = 0; k < 3 + ((Math.random() * 3) | 0); k++) tone(t0 + k * 0.11, f, f * 0.82, 0.07, 0.03, pan); }   // a tern's sharp call
      else if (r < 0.72) { noiseLayer(brownB, "lowpass", t0, rnd(2.4, 3.4), 140, 260, 0.8, 0.6, 0.6, pan, true); noiseLayer(pinkB, "bandpass", t0 + 0.4, 2, 900, 600, 0.6, 0.6, 0.08, pan, true); }   // a breaker on the reef
      else if (r < 0.84) whale(t0, 0.03, pan);
      else bubbles(t0, 0.6, 5, 600, 1500, 0.02);
      nextAtmo = now + 1.2 + Math.random() * 2.8;
    }
  }
  // ---- the Ancient Ruins (Zone 3). The pass: wind funnelled down the gorge, moaning in the carved doorways,
  // sand hissing, a stone dropping somewhere, the tribe's drums echoing off the walls, an ʻio's cry high
  // above. The heiau: the wind up high, banners cracking, the drums nearer, birds far below. The halls: the
  // dark breathing, water dripping and echoing, the brood chittering in the walls, a low drone.
  function ruinsAmbience(t, px, py) {
    const sc = Amb.scene, heart = sc === "ruins_heart", halls = sc === "ruins_halls" || heart, heiau = sc === "ruins_heiau";
    for (const g of [surfG, washG, riverG, cicG, humG]) set(g.gain, 0, 0.8);
    const s = K.windStrength(t, px, py);
    if (halls) {
      set(windG.gain, 0.015 + 0.02 * s, 1); set(windF.frequency, 160 + 80 * s, 1);
      set(droneG.gain, 0.12 + 0.03 * Math.sin(t * 0.2), 1.2); set(rumbleG.gain, 0.04, 1.5); set(lapG.gain, 0.03, 1); set(rustleG.gain, 0, 0.6); set(bugG.gain, 0, 0.6);
    } else {
      set(droneG.gain, 0, 0.8); set(lapG.gain, 0, 0.8); set(rumbleG.gain, 0.02, 1.5);
      set(windG.gain, (heiau ? 0.12 : 0.07) + (heiau ? 0.34 : 0.3) * Math.pow(s, 1.3), 0.4); set(windF.frequency, (heiau ? 200 : 260) + (heiau ? 420 : 380) * s, 0.5);
      set(rustleG.gain, 0.004 + 0.02 * s * s, 0.3); set(bugG.gain, heiau ? 0.004 : 0.008, 1);
    }
    const now = ac.currentTime;
    // the Heart: the torches crackling, never quite still
    if (heart && !Amb.muted && now > (Amb.tickT || 0)) { bus(); noiseLayer(white, "bandpass", now + 0.02, 0.015, rnd(1800, 3400), 1800, 4, 0.001, 0.03 + Math.random() * 0.03, rnd(-0.6, 0.6)); Amb.tickT = now + 0.08 + Math.random() * 0.35; }
    if (now < nextAtmo || Amb.muted) return;
    bus(); const r = Math.random(), t0 = now + 0.02, pan = rnd(-0.9, 0.9);
    if (heart) {
      if (r < 0.26) { for (let k = 0; k < 4; k++) knock(t0 + k * 0.42 + (k === 3 ? 0.2 : 0), 0.06); }               // a drum, far off in the temple
      else if (r < 0.46) { for (let k = 0; k < 3; k++) shout(t0 + k * 0.9, 0.8, 92 + k * 6, 0.05, pan); }          // the chant, somewhere in the dark
      else if (r < 0.62) noiseLayer(brownB, "bandpass", t0, rnd(1.6, 2.6), 110, 70, 4, 0.6, 0.22, pan, true);      // a great fire roaring up
      else if (r < 0.76) { const f = 160 + Math.random() * 60; tone(t0, f, f * 0.94, 2.4, 0.03, pan, "sine"); }    // a moan through the passages (the spirits)
      else noiseLayer(pinkB, "bandpass", t0, rnd(2.5, 4), 240, 320, 6, 1.2, 0.1, pan, true);                   // the dark breathing through a passage
      nextAtmo = now + 1.0 + Math.random() * 2.4; return;
    }
    if (halls) {
      if (r < 0.32) { const f = 800 + Math.random() * 1500; tone(t0, f * 1.6, f, 0.09, 0.05, pan, "sine"); if (Math.random() < 0.5) tone(t0 + rnd(0.2, 0.5), f * 1.5, f * 0.95, 0.08, 0.025, -pan, "sine"); }   // a drip, echoing
      else if (r < 0.56) { for (let k = 0; k < 6 + ((Math.random() * 10) | 0); k++) noiseLayer(white, "bandpass", t0 + k * rnd(0.02, 0.06), 0.02, rnd(2600, 4600), 2400, 5, 0.001, 0.05, pan); }   // the brood chittering in the walls
      else if (r < 0.7) noiseLayer(brownB, "bandpass", t0, rnd(1.6, 2.6), 110, 70, 4, 0.6, 0.25, pan, true);    // the temple's stone settling
      else if (r < 0.84) { bubbles(t0, 0.8, 5, 300, 900, 0.03); }                                               // the glowing water stirring
      else noiseLayer(pinkB, "bandpass", t0, rnd(2.5, 4), 240, 320, 6, 1.2, 0.12, pan, true);                 // the dark breathing through a passage
      nextAtmo = now + 0.9 + Math.random() * 2.4;
    } else {
      if (r < 0.24) { const f = rnd(230, 320); noiseLayer(pinkB, "bandpass", t0, rnd(2.5, 4), f, f * 1.25, 7, 1.2, heiau ? 0.3 : 0.24, pan, true); }   // wind moaning in a doorway
      else if (r < 0.4) { for (let k = 0; k < 4; k++) pahu(t0 + k * rnd(0.3, 0.38), (heiau ? 0.1 : 0.06) + Math.random() * 0.03); }   // the tribe's drums, echoing
      else if (r < 0.54) { const f = rnd(2000, 2500); tone(t0, f, f * 0.7, 0.5, 0.03, pan, "sine", [6, 6]); tone(t0 + 0.55, f * 0.95, f * 0.66, 0.45, 0.022, pan, "sine", [6, 6]); }   // an ʻio's cry, high over the gorge
      else if (r < 0.68) { for (let k = 0; k < 4 + ((Math.random() * 5) | 0); k++) noiseLayer(white, "bandpass", t0 + k * rnd(0.06, 0.16), 0.04, rnd(1400, 3000), 1200, 3, 0.002, 0.05, pan); }   // stones clattering down a cliff
      else if (r < 0.82) noiseLayer(white, "highpass", t0, rnd(1.5, 2.6), 4200, 6200, 0.6, 0.7, heiau ? 0.04 : 0.07, pan, true);   // sand hissing across the stone
      else if (heiau) { for (let k = 0; k < 3; k++) noiseLayer(white, "bandpass", t0 + k * 0.09, 0.06, 900, 700, 1.5, 0.003, 0.12, pan); }   // a banner cracking in a gust
      else CALLS.whistle(t0, 0.04, pan);
      nextAtmo = now + 1.0 + Math.random() * 2.6;
    }
  }
  // humpback song, far across the water: a slow moaning glide, sometimes answered
  function whale(t, peak, pan) {
    const f0 = rnd(160, 260), f1 = f0 * rnd(1.3, 1.9), d = rnd(1.4, 2.4);
    tone(t, f0, f1, d, peak, pan, "sine", [3, 5]); tone(t + d * 0.9, f1 * 0.95, f0 * 0.8, d * 0.8, peak * 0.8, pan, "sine", [2, 4]);
    if (Math.random() < 0.4) tone(t + d * 2.2, f0 * 0.7, f0 * 1.1, d * 0.7, peak * 0.5, -pan, "sine", [3, 3]);
  }
  // ---- the highlands jungle: crickets, coquí frogs, a hooting bird, and the tribe's drums far off
  function jungleEvents() {
    const now = ac.currentTime; if (now < nextAtmo || Amb.muted) return;
    bus(); const r = Math.random(), t0 = now + 0.02, pan = rnd(-0.9, 0.9);
    if (r < 0.3) { const f = rnd(4200, 5200), n = 3 + ((Math.random() * 4) | 0); for (let rep2 = 0; rep2 < 2 + ((Math.random() * 3) | 0); rep2++) for (let k = 0; k < n; k++) tone(t0 + rep2 * 0.45 + k * 0.05, f, f * 0.98, 0.03, 0.018, pan); }   // a cricket
    else if (r < 0.52) { for (let k = 0; k < 2 + ((Math.random() * 2) | 0); k++) { const tt = t0 + k * rnd(0.7, 1.1); tone(tt, 1050, 1150, 0.07, 0.035, pan); tone(tt + 0.09, 1800, 2250, 0.16, 0.03, pan); } }   // a coquí: "ko-KEE"
    else if (r < 0.68) { const f = rnd(420, 520); for (let k = 0; k < 3; k++) tone(t0 + k * 0.32, f, f * 0.86, 0.22, 0.03, pan, "sine", [5, 6]); }   // a hooting bird deep in the trees
    else if (r < 0.8) { for (let k = 0; k < 4; k++) pahu(t0 + k * rnd(0.32, 0.4), 0.06 + Math.random() * 0.03); }   // war drums, far away
    else { const f = rnd(6000, 7200); for (let k = 0; k < 14; k++) tone(t0 + k * 0.03, f, f * 1.03, 0.02, 0.008, pan); }   // a katydid's rasp
    nextAtmo = now + 0.8 + Math.random() * 2.6;
  }
  // ---- Section 5, the living volcano. Beds: the mountain's rumble (louder near the fire), the wind (on the
  // slopes, swelling and howling with every gust the level throws). Events: lava glooping (as often as there is lava
  // near), steam vents sputtering, the crust ticking as it cools, stones skittering down, far eruptions; in the
  // tubes, the draught moaning, drips hissing on hot rock and the stone knocking far off. Nothing tonal.
  let lavaNear = 0, volcT = 0;
  function volcanoAmbience(t, px, py) {
    const sc = Amb.scene, tubes = sc === "volcano_tubes", ascent = sc === "volcano_ascent", L = window.Level && Level.cur;
    for (const g of [rustleG, surfG, washG, riverG, bugG, lapG, cicG, humG]) set(g.gain, 0, 0.6);
    if (t > volcT && L && Level.tileAt) {
      volcT = t + 0.4; let n = 0, tot = 0;
      for (let dy = -200; dy <= 200; dy += 40) for (let dx = -240; dx <= 240; dx += 40) { const v = Level.tileAt(px + dx, py + dy), w = 1 / (1 + (dx * dx + dy * dy) / 16000); tot += w; if (v >= 11 && v <= 13) n += w * (v === 11 ? 0.5 : 1); }
      lavaNear = Math.min(1, (n / tot) * 2.5);
    }
    const H = L && L.haz, gust = H ? H.wind || 0 : 0, high = ascent && L ? Math.max(0, Math.min(1, 1 - py / (L.H * 0.85))) : 0;
    const breath = 0.5 + 0.5 * Math.sin(t * 0.13) * Math.sin(t * 0.041 + 1);
    set(rumbleG.gain, 0.1 + 0.12 * breath + lavaNear * 0.22, 1.2);
    set(droneG.gain, tubes ? 0.08 : 0.03, 1.2);
    // the wind: a low draught in the tubes, rising with the height on the slope, and the gusts howling through it
    const wv = tubes ? 0.05 + 0.05 * breath : 0.04 + high * 0.1 + gust * 0.55;
    set(windG.gain, wv, gust > 0.05 ? 0.15 : 1); set(windF.frequency, (tubes ? 220 : 300 + high * 200) + gust * 500 + 80 * Math.sin(t * 1.7), gust > 0.05 ? 0.2 : 1);
    volcEvents(tubes, ascent, high);
  }
  function volcEvents(tubes, ascent, high) {
    const now = ac.currentTime; if (now < nextAtmo || Amb.muted) return;
    bus(); const r = Math.random(), t0 = now + 0.02, pan = rnd(-0.8, 0.8);
    if (r < 0.15 + lavaNear * 0.45) { const n = 1 + ((Math.random() * (1 + lavaNear * 3)) | 0); for (let k = 0; k < n; k++) gloop(t0 + k * rnd(0.15, 0.5), rnd(0.6, 1.2), pan + rnd(-0.2, 0.2)); }   // lava glooping
    else if (r < 0.62) { if (tubes) { const v = Math.random(); if (v < 0.4) { const f = rnd(240, 330); noiseLayer(pinkB, "bandpass", t0, rnd(2.5, 4), f, f * 1.3, 6, 1.2, 0.22, pan, true); } else if (v < 0.75) { stoneTick(t0, 0.2, pan); hiss(t0 + 0.02, 0.35, 0.06, pan); } else knock(t0, rnd(0.08, 0.16)); } else hiss(t0, rnd(0.8, 2.2), rnd(0.06, 0.12), pan); }   // the draught moaning / a drip hissing / steam venting
    else if (r < 0.8) { const n = 4 + ((Math.random() * 8) | 0); for (let k = 0; k < n; k++) stoneTick(t0 + Math.random() * 0.9, rnd(0.04, 0.1), pan + rnd(-0.2, 0.2)); }   // the crust ticking as it cools
    else if (r < 0.93) skitter2(t0, 5 + ((Math.random() * 7) | 0), rnd(0.12, 0.25) * (ascent ? 1.4 : 1), pan);   // stones skittering down
    else erupt(t0, (ascent ? 0.35 + high * 0.4 : 0.25), pan);   // the mountain far off
    nextAtmo = now + (0.9 + Math.random() * 2.6) * (1 - lavaNear * 0.4);
  }
  // ---- the sanctum: lava bubbling below, steam venting, the mountain's stone groaning, drips echoing
  function volcanoEvents() {
    const now = ac.currentTime; if (now < nextAtmo || Amb.muted) return;
    bus(); const r = Math.random(), t0 = now + 0.02, pan = rnd(-0.8, 0.8);
    if (r < 0.34) { for (let k = 0; k < 2 + ((Math.random() * 4) | 0); k++) { const f = rnd(70, 150), tt = t0 + k * rnd(0.08, 0.3); tone(tt, f, f * rnd(1.6, 2.4), rnd(0.08, 0.16), 0.08, pan); } }   // lava blooping far below
    else if (r < 0.52) { noiseLayer(white, "highpass", t0, rnd(1.2, 2.4), 3000, 5200, 0.6, 0.4, 0.12, pan, true); }   // a steam vent hissing
    else if (r < 0.66) { noiseLayer(brownB, "bandpass", t0, rnd(1.4, 2.2), 140, 70, 4, 0.5, 0.5, pan, true); }   // the stone groaning
    else if (r < 0.86) { const f = 900 + Math.random() * 1300; tone(t0, f * 1.6, f, 0.09, 0.05, pan, "sine"); }   // a drip, echoing
    else { noiseLayer(brownB, "lowpass", t0, 2.6, 60, 160, 0.9, 1.0, 0.9, 0, true); crackle(t0 + 0.6, 1.2, 10, 0.12); }   // the mountain shifts in its sleep
    nextAtmo = now + 1.2 + Math.random() * 3.2;
  }
  // ================================================================ the Sea Roads (js/sr_*.js, js/sr_sound.js)
  // A small wooden boat at sea, every sound of it synthesized. Water is shaped noise and bubbles (a bubble rings at
  // a pitch set by its size and rises as it closes, so every plop, chuckle and gurgle is a rising blip over a
  // splash of noise); wood is a stick-slip click train rung through the hull's resonances, rope the same through
  // smaller, brighter ones; canvas is noise flogged by an irregular train of flaps; a reel is a ratchet whose
  // clicks follow the spool, and a drag scream is the same ratchet spun so fast it buzzes. Voices are wordless: a
  // breathy buzz through three moving formants. No bells, chimes or tunes.
  //
  // js/sr_sound.js fills Amb.srMix each frame (all optional, 0..1 unless noted):
  //   wind (apparent, 0..1.4), windHz, gust, windPan (-1..1, the side it comes from), aws (the wind on the sail),
  //   swell (how big the sea runs), rise (-1..1, her heave: + lifting), surf (breaking water near), surfPan,
  //   shore (land near), deep (blue water), speed (through the water), luff, draw (the sail full and pulling), furl,
  //   reel (m/s wound in), drag (m/s the spool slips), sing (the line near breaking), fight (0/1), boil, boilPan,
  //   rain, night, whales (0/1: the humpbacks are in), paused (0/1)
  // and calls Amb.sfxAt(kind, x, y, vol) / Amb.srPlay(kind, vol, pan, lp) for the one-shots below.
  const SRB = {};
  function mkBuf(key, secs, fill) {
    let b = SRB[key]; if (b && b.sampleRate === ac.sampleRate) return b;
    const sr = ac.sampleRate, n = Math.max(2, Math.floor(sr * secs)); b = ac.createBuffer(1, n, sr); fill(b.getChannelData(0), sr, n);
    let pk = 0; const d = b.getChannelData(0); for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); if (pk > 0) for (let i = 0; i < n; i++) d[i] /= pk;
    return (SRB[key] = b);
  }
  // a noise layer on a looping source (for anything longer than the shared buffers)
  function lnoise(buf, type, t, dur, f0, f1, q, att, peak, pan) {
    const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.start(t, Math.random() * buf.duration); s.stop(t + dur + 0.1);
    const f = filt2(type, t, f0, f1, dur, q), g = amp(t, att, dur, peak); s.connect(f); f.connect(g); out(g, pan); return f;
  }
  // spray falling back: tiny drops, each a bright tick and a ringing blip
  function droplets(t, dur, n, peak, pan) {
    for (let k = 0; k < n; k++) { const tt = t + Math.pow(Math.random(), 0.8) * dur, f = rnd(1300, 3600), pp = (pan || 0) + rnd(-0.25, 0.25), v = peak * rnd(0.25, 1);
      oscLayer("sine", tt, f, f * rnd(1.25, 1.7), rnd(0.012, 0.03), 0.001, v, pp); if (Math.random() < 0.5) noiseLayer(white, "highpass", tt, 0.012, 4200, 4200, 0.7, 0.001, v * 0.5, pp); }
  }
  // stick-slip: wood or rope dragging over wood, a train of clicks whose rate rises under strain and settles
  function creakTrain(d, r0, r1, r2) {
    const sr = ac.sampleRate, n = Math.max(2, Math.floor(sr * d)), b = ac.createBuffer(1, n, sr), x = b.getChannelData(0);
    let ph = 0, wob = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, r = u < 0.6 ? r0 + (r1 - r0) * (u / 0.6) : r1 + (r2 - r1) * ((u - 0.6) / 0.4);
      wob = wob * 0.9995 + (Math.random() - 0.5) * 0.004;
      ph += (r * (1 + wob)) / sr;
      if (ph >= 1) { ph -= 1; const a = (0.5 + Math.random() * 0.5) * Math.min(1, u / 0.18) * Math.min(1, (1 - u) / 0.3); x[i] += a; if (i + 1 < n) x[i + 1] -= a * 0.5; }
    }
    return b;
  }
  function creak(t, d, r0, r1, r2, res, peak, pan) {
    const s = ac.createBufferSource(); s.buffer = creakTrain(d, r0, r1, r2); s.start(t);
    for (const [f, q, v] of res) { const bp = filt2("bandpass", t, f, f * rnd(0.94, 1.06), d, q), g = gain(peak * v * q * 3.2); s.connect(bp); bp.connect(g); out(g, pan); }   // (a narrow band of a click train is quiet: lifted by its Q)
  }
  // a voice without words: a buzz with jitter and breath through three formants gliding vowel to vowel.
  // syl: [start, dur, f0 from, f0 to, vowel from, vowel to, level, breath]
  const VOW = { a: [740, 1150, 2500], o: [520, 860, 2450], u: [340, 780, 2300], e: [500, 1750, 2500], i: [300, 2150, 2900], m: [260, 1050, 2300], h: [650, 1250, 2500] };
  function voice(t, syl, pan, pk) {
    for (const [d0, d, f0a, f0b, va, vb, v, br] of syl) {
      const t0 = t + d0, A = VOW[va], Z = VOW[vb || va], nas = va === "m";
      const o = ac.createOscillator(); o.type = "sawtooth";
      o.frequency.setValueAtTime(f0a, t0); o.frequency.linearRampToValueAtTime(((f0a + f0b) / 2) * rnd(0.98, 1.03), t0 + d * 0.5); o.frequency.linearRampToValueAtTime(f0b, t0 + d);
      const jl = ac.createOscillator(), jg = gain(f0a * 0.02); jl.type = "triangle"; jl.frequency.value = rnd(4.5, 6.5); jl.connect(jg); jg.connect(o.frequency); jl.start(t0); jl.stop(t0 + d + 0.05);
      const tilt = ac.createBiquadFilter(); tilt.type = "lowpass"; tilt.frequency.value = nas ? 650 : 2400; tilt.Q.value = 0.4; o.connect(tilt);
      const g = ac.createGain(), a = Math.min(0.05, d * 0.25);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + a); g.gain.linearRampToValueAtTime(v * 0.7, t0 + d * 0.65); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      [[1, 6], [0.45, 8], [0.16, 10]].forEach(([fv, q], k) => { const f = ac.createBiquadFilter(); f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(A[k], t0); f.frequency.linearRampToValueAtTime(Z[k], t0 + d * 0.85); const fg = gain(fv * pk * (nas ? 2.2 : 3)); tilt.connect(f); f.connect(fg); fg.connect(g); });
      if (br) { const s = src(pinkB, t0, d), f = filt2("bandpass", t0, A[1], Z[1], d, 1.1), bg = gain(br * pk * 0.6); s.connect(f); f.connect(bg); bg.connect(g); }
      const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3200; lp.Q.value = 0.5; g.connect(lp);
      o.start(t0); o.stop(t0 + d + 0.05);
      out(lp, pan);
    }
  }
  // a seabird's harsh call: a buzz roughened by a fast gate, through one bright formant
  function rasp(t, d, f0, f1, form, q, peak, pan, rough, lpf) {
    const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
    const am = gain(0.55), l = ac.createOscillator(), lg = gain(0.45); l.type = "square"; l.frequency.value = rough; l.connect(lg); lg.connect(am.gain);
    const bp = filt2("bandpass", t, form, form * 0.9, d, q), g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + Math.min(0.015, d * 0.2)); g.gain.setValueAtTime(peak * 0.85, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(am); am.connect(bp);
    if (lpf) { const lp = filt2("lowpass", t, lpf, lpf, d, 0.6); bp.connect(lp); lp.connect(g); } else bp.connect(g);
    out(g, pan);
    o.start(t); o.stop(t + d + 0.05); l.start(t); l.stop(t + d + 0.05);
  }
  // a low moan carried through the water (humpbacks in Hoʻoilo): muffled by the sea and the hull
  function moan(t, d, f0, f1, pk, pan) {
    const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + d);
    const v = ac.createOscillator(), vg = gain(f0 * 0.012); v.frequency.value = rnd(2.5, 4.5); v.connect(vg); vg.connect(o.frequency);
    const lp = filt2("lowpass", t, 420, 520, d, 3), g = amp(t, d * 0.35, d, pk); o.connect(lp); lp.connect(g); out(g, pan);
    o.start(t); o.stop(t + d + 0.05); v.start(t); v.stop(t + d + 0.05);
  }
  // a fish thrashing on the deck boards: a wet slap and the plank under it
  function flop(t, v, pan) {
    noiseLayer(white, "bandpass", t, 0.07, rnd(1000, 1500), 650, 1.3, 0.002, 0.55 * v, pan);
    noiseLayer(white, "bandpass", t, 0.1, rnd(230, 290), 250, 10, 0.002, 0.9 * v, pan);
    oscLayer("sine", t, rnd(150, 180), 85, 0.08, 0.002, 0.3 * v, pan);
  }
  // hauling on a line hand over hand: the rope rasping through the hands and the block, and the sail coming up
  function pull(t, k, pan) {
    noiseLayer(white, "bandpass", t, 0.26, rnd(1500, 1900), rnd(2400, 2900), 2, 0.07, 0.22, pan);
    creak(t + 0.03, 0.16, rnd(240, 300) + k * 30, rnd(520, 620) + k * 40, 420, [[rnd(1400, 1700), 12, 1], [rnd(2800, 3200), 14, 0.35]], 0.55, pan);
    noiseLayer(pinkB, "bandpass", t + 0.05, 0.32, 700, 1400, 0.8, 0.05, 0.35, rnd(-0.3, 0.3));
  }
  function srSound(kind, t, r) {
    const p = rnd(-0.15, 0.15);
    switch (kind) {
      // ---- water on her hull
      case "sr_lap": { const f = rnd(240, 360);      // a small wave slopping against the planks: a hollow chuckle
        noiseLayer(pinkB, "bandpass", t, 0.16, f, f * rnd(2.2, 3), 5, 0.012, 1.6, p);
        oscLayer("sine", t + 0.02, f * 0.9, f * 1.8, 0.06, 0.003, 0.14, p);
        noiseLayer(white, "bandpass", t + 0.03, 0.1, 2400, 1500, 1.4, 0.004, 0.1, p);
        if (Math.random() < 0.6) bubbles(t + 0.05, 0.18, 2, 500, 1100, 0.06);
        break; }
      case "sr_lap2":                                  // a lower slosh under her quarter, the plank answering
        noiseLayer(pinkB, "bandpass", t, 0.3, rnd(150, 210), rnd(420, 560), 3, 0.05, 1.3, p);
        noiseLayer(white, "bandpass", t, 0.14, rnd(320, 360), 330, 12, 0.003, 0.35, p);
        noiseLayer(white, "bandpass", t + 0.08, 0.24, 1800, 900, 1, 0.02, 0.08, p);
        oscLayer("sine", t + 0.1, rnd(180, 240), rnd(380, 460), 0.07, 0.004, 0.1, p);
        break;
      case "sr_slap":                                  // her bow meeting a wave: a hollow thwock, then the spray coming down
        oscLayer("sine", t, 125, 58, 0.16, 0.002, 0.75, p);
        noiseLayer(brownB, "lowpass", t, 0.22, 700, 160, 0.8, 0.003, 1.0, p);
        noiseLayer(white, "bandpass", t, 0.1, 900, 420, 1.2, 0.002, 0.55, p);
        noiseLayer(white, "bandpass", t, 0.16, rnd(300, 360), 320, 10, 0.002, 0.45, p);
        noiseLayer(white, "highpass", t + 0.06, 0.55, 3200, 2200, 0.6, 0.09, 0.14, rnd(-0.4, 0.4));
        droplets(t + 0.14, 0.5, 9, 0.06, p);
        break;
      case "sr_breaker": { const d = rnd(3.6, 4.8);  // a swell breaking on the reef far off: the crash rolling in, then the long hiss of it draining
        lnoise(brownB, "lowpass", t, d * 0.8, 150, 420, 0.7, rnd(0.6, 1.0), 1.1, 0);
        lnoise(brownB, "lowpass", t + 0.5, 1.3, 420, 120, 0.8, 0.12, 0.9, 0);
        lnoise(pinkB, "bandpass", t + 0.6, d - 0.6, 1300, 600, 0.6, 0.45, 0.4, 0);
        lnoise(white, "highpass", t + 0.7, d - 0.9, 4200, 3000, 0.5, 0.6, 0.07, 0);
        break; }
      // ---- wood and rope
      case "sr_creak": { const d = rnd(0.45, 0.85), r0 = rnd(35, 60);      // her timbers working in the swell
        creak(t, d, r0, r0 * rnd(1.8, 2.8), r0 * rnd(1.1, 1.6), [[rnd(260, 340), 8, 1], [rnd(640, 820), 10, 0.55], [rnd(1500, 1900), 12, 0.22]], 1.0, p); break; }
      case "sr_rope": { const d = rnd(0.18, 0.32), r0 = rnd(140, 200);     // a loaded line groaning on a cleat or the mast
        creak(t, d, r0, r0 * rnd(1.8, 2.5), r0 * 1.4, [[rnd(950, 1250), 10, 1], [rnd(2100, 2600), 12, 0.4], [rnd(520, 640), 7, 0.35]], 0.8, p); break; }
      case "sr_block": { const d = rnd(0.08, 0.13), r0 = rnd(260, 340);    // the sheet through its block: a squeak of the sheave, the rope's fibres
        creak(t, d, r0, r0 * 1.9, r0 * 1.5, [[rnd(1400, 1700), 12, 1], [rnd(2900, 3300), 14, 0.35]], 0.7, p);
        noiseLayer(white, "bandpass", t, d + 0.05, 2400, 1700, 2, 0.01, 0.12, p); noiseLayer(white, "bandpass", t, 0.06, 420, 400, 9, 0.002, 0.16, p); break; }
      case "sr_ease":                                   // the sheet running out through the hands
        noiseLayer(pinkB, "bandpass", t, 0.32, 1500, 1050, 1.6, 0.03, 0.4, p);
        for (let k = 0; k < 5; k++) noiseLayer(white, "bandpass", t + k * rnd(0.04, 0.06), 0.02, rnd(2600, 3600), 2400, 5, 0.001, 0.09, p); break;
      case "sr_hoist":                                  // the halyard hauled hand over hand, the sail climbing and shaking out; made fast on the cleat
        for (let k = 0; k < 4; k++) pull(t + k * rnd(0.36, 0.44), k, p);
        knock(t + 1.75, 0.22); noiseLayer(brownB, "lowpass", t + 1.8, 0.3, 500, 180, 0.8, 0.005, 0.5, p);
        for (let k = 0; k < 3; k++) noiseLayer(brownB, "lowpass", t + 1.85 + k * 0.1, 0.08, 900, 300, 0.8, 0.003, 0.5 - k * 0.12, p);
        break;
      case "sr_lower": {                                // the halyard let run: rope zipping through the block, the canvas coming down in folds onto the boom
        noiseLayer(white, "bandpass", t, 0.6, 2400, 1500, 2, 0.02, 0.25, p);
        creak(t, 0.5, 420, 300, 180, [[1800, 12, 1], [3400, 14, 0.3]], 0.45, p);
        lnoise(pinkB, "lowpass", t + 0.1, 0.8, 1400, 300, 0.8, 0.1, 0.22, p);
        for (let k = 0; k < 4; k++) noiseLayer(brownB, "lowpass", t + 0.2 + k * rnd(0.12, 0.18), 0.1, 800, 250, 0.8, 0.004, 0.45, p);
        knock(t + 0.8, 0.25); oscLayer("sine", t + 0.8, 140, 80, 0.12, 0.002, 0.25, p); break; }
      case "sr_tiller":                                 // the tiller put over: the rudder's pintles groaning, water pushed aside under the stern
        creak(t, rnd(0.18, 0.3), rnd(70, 95), rnd(150, 210), rnd(100, 130), [[rnd(420, 520), 9, 1], [rnd(1000, 1250), 11, 0.4]], 0.6, p);
        noiseLayer(pinkB, "bandpass", t + 0.04, 0.35, 380, 650, 1.4, 0.08, 0.35, p); break;
      case "sr_luff":                                   // the sail filling after luffing: a whump of canvas snapping taut, the rig taking the load
        noiseLayer(brownB, "lowpass", t, 0.24, 280, 110, 0.8, 0.006, 1.0, p);
        noiseLayer(pinkB, "bandpass", t, 0.16, 560, 280, 1.2, 0.004, 0.65, p);
        noiseLayer(white, "highpass", t, 0.03, 2600, 2600, 0.7, 0.001, 0.12, p);
        creak(t + 0.06, 0.18, 170, 380, 260, [[1100, 10, 1], [2300, 12, 0.35]], 0.35, p); break;
      case "sr_gybe":                                   // the boom swinging across and fetching up on the other side
        whoosh(t, 0.36, 180, 800, 0.7);
        knock(t + 0.32, 0.8); oscLayer("sine", t + 0.32, 120, 55, 0.28, 0.002, 0.8, p);
        noiseLayer(brownB, "lowpass", t + 0.32, 0.3, 700, 160, 0.8, 0.003, 1.0, p);
        noiseLayer(white, "highpass", t + 0.33, 0.04, 2400, 2400, 0.7, 0.001, 0.3, p);
        creak(t + 0.38, 0.22, 180, 420, 280, [[1100, 10, 1], [2300, 12, 0.35]], 0.5, p); break;
      case "sr_bump":   knock(t, 0.8); noiseLayer(brownB, "lowpass", t, 0.35, 420, 110, 0.8, 0.004, 1.0); noiseLayer(white, "bandpass", t + 0.02, 0.32, 1500, 650, 2.5, 0.01, 0.22); splash(t + 0.03, 0.45); break;
      case "sr_scrape": noiseLayer(brownB, "lowpass", t, 0.5, 300, 120, 0.8, 0.03, 0.8); noiseLayer(white, "bandpass", t, 0.45, 2400, 900, 1.6, 0.03, 0.18); for (let k = 0; k < 8; k++) noiseLayer(white, "bandpass", t + k * rnd(0.035, 0.07), 0.035, rnd(1800, 3600), 1500, 3, 0.002, 0.09); creak(t, 0.45, 60, 110, 70, [[300, 8, 1], [760, 10, 0.5]], 0.5, 0); break;
      // ---- fish
      case "sr_dimple":                                 // a fish sipping at the surface
        noiseLayer(white, "bandpass", t, 0.04, 2600, 1700, 2, 0.002, 0.35, p); oscLayer("sine", t + 0.008, rnd(800, 1100), rnd(1500, 2000), 0.025, 0.001, 0.12, p); break;
      case "sr_fsplash":                                // a small fish breaking the surface
        noiseLayer(white, "bandpass", t, 0.18, 2300, 900, 1, 0.003, 0.7, p);
        oscLayer("sine", t + 0.02, rnd(450, 600), rnd(1000, 1300), 0.045, 0.002, 0.16, p);
        noiseLayer(brownB, "lowpass", t, 0.16, 420, 200, 0.8, 0.004, 0.4, p);
        droplets(t + 0.06, 0.3, 5, 0.06, p); break;
      case "sr_jump":                                   // a fish tearing up out of the water, the spray hanging after it
        noiseLayer(white, "bandpass", t, 0.24, 900, 3200, 1.2, 0.01, 0.75, p);
        noiseLayer(brownB, "lowpass", t, 0.22, 600, 280, 0.8, 0.006, 0.6, p);
        droplets(t + 0.1, 0.55, 12, 0.07, p); break;
      case "sr_reenter":                                // a big fish crashing back: the smack, the cavity closing with a deep gulp, the spray coming down
        noiseLayer(white, "lowpass", t, 0.04, 6500, 1600, 0.7, 0.001, 1.0, p);
        noiseLayer(brownB, "lowpass", t, 0.45, 900, 150, 0.8, 0.004, 1.2, p);
        noiseLayer(white, "bandpass", t + 0.01, 0.5, 2400, 700, 1, 0.01, 0.7, p);
        oscLayer("sine", t + 0.07, 85, 190, 0.16, 0.01, 0.5, p);
        droplets(t + 0.12, 0.75, 16, 0.08, p); bubbles(t + 0.1, 0.4, 7, 250, 800, 0.12); break;
      case "sr_reenter_s":                              // a smaller one
        noiseLayer(white, "lowpass", t, 0.03, 6000, 2000, 0.7, 0.001, 0.6, p);
        noiseLayer(brownB, "lowpass", t, 0.28, 800, 220, 0.8, 0.004, 0.7, p);
        noiseLayer(white, "bandpass", t + 0.01, 0.3, 2600, 900, 1, 0.008, 0.45, p);
        oscLayer("sine", t + 0.04, 160, 330, 0.08, 0.005, 0.25, p);
        droplets(t + 0.08, 0.45, 8, 0.06, p); break;
      case "sr_boil":                                   // the ʻahi slashing up through the bait: a burst of a dozen splashes at once
        for (let k = 0; k < 10; k++) { const tt = t + Math.pow(Math.random(), 1.3) * 0.5; noiseLayer(white, "bandpass", tt, rnd(0.05, 0.12), rnd(1800, 3200), 900, 1.2, 0.002, rnd(0.15, 0.4), rnd(-0.3, 0.3)); }
        noiseLayer(brownB, "lowpass", t, 0.35, 500, 200, 0.8, 0.01, 0.5); droplets(t + 0.1, 0.6, 14, 0.06, 0); break;
      case "sr_flyfish": { let tt = t;                  // a flying fish taxiing on its tail: a racing patter, then the glide
        const n = 16 + ((Math.random() * 10) | 0); for (let k = 0; k < n; k++) { noiseLayer(white, "bandpass", tt, 0.01, rnd(2800, 4600), 3000, 3, 0.001, 0.2 * (0.5 + k / n), p); tt += 0.024 - k * 0.0005; }
        noiseLayer(white, "bandpass", t, tt - t, 1500, 2600, 1, 0.05, 0.08, p); break; }
      case "sr_deck": { let tt = t; for (let k = 0; k < 6; k++) { flop(tt, 1 - k * 0.13, p); tt += rnd(0.12, 0.3) * (1 + k * 0.15); } break; }   // a fish thrashing on the boards
      case "sr_land":                                   // a fish swung aboard: the thud on the boards, then it thrashes
        noiseLayer(brownB, "lowpass", t, 0.2, 500, 140, 0.8, 0.002, 1.0); knock(t, 0.4); flop(t, 1, p);
        { let tt = t + 0.2; for (let k = 0; k < 4; k++) { flop(tt, 0.8 - k * 0.15, p); tt += rnd(0.12, 0.24); } }
        droplets(t + 0.02, 0.3, 6, 0.05, p); break;
      case "sr_net":    whoosh(t, 0.28, 240, 1000, 0.6); splash(t + 0.18, 0.7); noiseLayer(pinkB, "bandpass", t + 0.3, 0.8, 2200, 1200, 1, 0.05, 0.25); droplets(t + 0.35, 0.8, 18, 0.06, 0); break;   // the water pouring out through the mesh
      case "sr_gaff":   whoosh(t, 0.18, 300, 1700, 0.7); noiseLayer(brownB, "lowpass", t + 0.14, 0.16, 520, 160, 1, 0.002, 1.0); knock(t + 0.14, 0.5); splash(t + 0.16, 0.6); break;
      case "sr_miss":   whoosh(t, 0.22, 300, 1200, 0.5); splash(t + 0.12, 0.8); bubbles(t + 0.2, 0.25, 6, 300, 800, 0.15); break;
      // ---- the line
      case "sr_cast": {                                 // the rod whipping through, then the line hissing off the spinning spool, slowing
        whoosh(t, 0.17, 700, 3400, 0.8);
        const sp = ac.createBufferSource(); sp.buffer = white; sp.loop = true; sp.start(t + 0.08, Math.random()); sp.stop(t + 1.3);
        const bp = filt2("bandpass", t + 0.08, 4000, 2600, 1.1, 2.5), am = gain(0.5), l = ac.createOscillator(), lg = gain(0.5); l.type = "sawtooth";
        l.frequency.setValueAtTime(95, t + 0.08); l.frequency.exponentialRampToValueAtTime(18, t + 1.2); l.connect(lg); lg.connect(am.gain); l.start(t + 0.08); l.stop(t + 1.3);
        const g = amp(t + 0.08, 0.02, 1.15, 0.3); sp.connect(bp); bp.connect(am); am.connect(g); out(g, p); break; }
      case "sr_plop":                                   // the lure going in: a tick, a plop, a couple of bubbles
        noiseLayer(white, "highpass", t, 0.008, 3500, 3500, 0.7, 0.001, 0.3, p);
        noiseLayer(white, "bandpass", t, 0.11, 1800, 700, 1.2, 0.002, 0.5, p);
        oscLayer("sine", t + 0.012, rnd(380, 460), rnd(950, 1150), 0.05, 0.002, 0.3, p);
        bubbles(t + 0.05, 0.2, 3, 500, 1100, 0.08); break;
      case "sr_tick":   noiseLayer(white, "bandpass", t, 0.03, 2600, 2200, 5, 0.001, 0.22); knock(t, 0.12); break;     // a tap through the rod
      case "sr_strike": whoosh(t, 0.18, 320, 1800, 0.85); knock(t + 0.05, 0.35); noiseLayer(brownB, "lowpass", t + 0.05, 0.25, 300, 90, 0.8, 0.004, 0.8); noiseLayer(white, "bandpass", t + 0.05, 0.06, 3800, 3000, 4, 0.001, 0.15); break;   // the rod snapped back, the hook driven home
      case "sr_snap":                                   // the line parting: a crack, the slack zinging back, the rod springing straight
        noiseLayer(white, "highpass", t, 0.014, 3800, 3800, 0.7, 0.0005, 1.1, p);
        noiseLayer(white, "bandpass", t + 0.004, 0.14, 5200, 1800, 4, 0.002, 0.4, p);
        whoosh(t + 0.01, 0.24, 1400, 420, 0.45); knock(t + 0.04, 0.3); break;
      case "sr_tele_jump": noiseLayer(white, "bandpass", t, 0.4, 1300, 5200, 3, 0.26, 0.24); oscLayer("sine", t, 640, 1560, 0.38, 0.24, 0.035); break;   // the line hissing up as it rises
      case "sr_tele_dig":  noiseLayer(brownB, "lowpass", t, 0.42, 170, 330, 1.2, 0.06, 0.75); for (let k = 0; k < 7; k++) noiseLayer(white, "bandpass", t + k * rnd(0.045, 0.065), 0.035, rnd(700, 1300), 600, 2.5, 0.002, 0.1); break;   // a grind of coral, low
      case "sr_tele_run":  { let tt = t; for (let k = 0; k < 10; k++) { noiseLayer(white, "bandpass", tt, 0.022, 2900 + k * 90, 2600, 5, 0.001, 0.1 + k * 0.018); knock(tt, 0.05 + k * 0.01); tt += 0.065 - k * 0.0048; } break; }   // the ratchet waking: clicks racing faster
      // ---- birds
      case "sr_tern": {                                 // an ʻewaʻewa (sooty tern) over the bait: "ker-wacki-wack"
        const f = rnd(1300, 1600), fm = rnd(2600, 3200);
        rasp(t, 0.07, f, f * 1.25, fm, 3, 0.35, p, 85); rasp(t + 0.1, 0.09, f * 1.3, f * 1.05, fm, 3, 0.4, p, 80); rasp(t + 0.21, 0.15, f * 1.15, f * 0.82, fm * 0.92, 3, 0.4, p, 70); break; }
      case "sr_noddy": { const f = rnd(480, 580);       // a noio's dry croak, "kark"
        rasp(t, 0.13, f, f * 0.8, rnd(1300, 1600), 2, 0.5, p, rnd(40, 55)); noiseLayer(white, "bandpass", t, 0.1, 1900, 1500, 3, 0.006, 0.08, p);
        if (Math.random() < 0.5) rasp(t + rnd(0.2, 0.3), 0.1, f * 1.05, f * 0.85, 1400, 2, 0.35, p, 50); break; }
      case "sr_shearwater":                             // an ʻuaʻu kani moaning from its burrow on the shore at night
        rasp(t, 0.9, 380, 560, 850, 1.4, 0.45, p, 22, 1300); rasp(t + 0.95, 0.75, 560, 360, 800, 1.4, 0.4, p, 30, 1200); break;
      case "sr_dive":                                   // a bird folding its wings and dropping on the bait (its splash is the ring's, when it hits)
        noiseLayer(pinkB, "bandpass", t, 0.32, 1200, 2400, 1.2, 0.22, 0.3, p); noiseLayer(white, "bandpass", t + 0.05, 0.25, 3000, 4800, 1.5, 0.2, 0.08, p); break;
      case "sr_bird":   srSound(Math.random() < 0.5 ? "sr_tern" : "sr_noddy", t, r); break;   // (the M0 name)
      case "sr_whale": { const f0 = rnd(140, 240), f1 = f0 * rnd(1.4, 1.9), d = rnd(1.6, 2.6);   // humpback song through the hull, far off
        moan(t, d, f0, f1, 0.5, p); moan(t + d * 0.95, d * 0.8, f1 * 0.95, f0 * 0.75, 0.4, p); break; }
      // ---- the crew: Nalu at the helm (wordless; the words are on screen)
      case "sr_crew_aye":   voice(t, [[0, 0.3, rnd(120, 132), rnd(98, 106), "a", "i", 1, 0.25]], p, 0.5); break;                                          // "aye"
      case "sr_crew_ok":    voice(t, [[0, 0.15, 112, 108, "m", "m", 0.8, 0.1], [0.19, 0.22, 128, 102, "m", "m", 1, 0.1]], p, 0.5); break;                // "mm-hm"
      case "sr_crew_call":  voice(t, [[0, 0.14, 150, 172, "h", "o", 0.7, 0.6], [0.13, 0.42, 178, 148, "o", "u", 1, 0.3]], p, 0.7); break;                // a hail: "hō!"
      case "sr_crew_hey":   voice(t, [[0, 0.12, 138, 150, "e", "e", 0.8, 0.3], [0.13, 0.3, 158, 128, "a", "a", 1, 0.3]], p, 0.6); break;                 // "ʻeā": look here
      case "sr_crew_hmm":   voice(t, [[0, 0.5, 118, 96, "m", "m", 1, 0.15]], p, 0.45); break;                                                              // thinking it over
      case "sr_crew_grunt": voice(t, [[0, 0.14, 106, 92, "h", "a", 1, 0.9]], p, 0.5); break;                                                               // hauling
      case "sr_crew_laugh": voice(t, [[0, 0.11, 150, 136, "h", "e", 0.9, 0.8], [0.16, 0.1, 141, 128, "h", "e", 0.8, 0.8], [0.31, 0.15, 133, 108, "h", "a", 0.7, 0.8]], p, 0.5); break;   // a low chuckle
    }
  }

  // ---- the beds: long loops built once (never auto-freed), each unplugged while it is silent
  let SB = null, srOn = false, lx = 0, ly = 0;
  const SRE = { capOn: false, capT: 0, capOff: 0, brkT: 0, lapT: 0, whaleT: 0, shwT: 0, noioT: 0 };
  function noiseBuf(key, secs, fill) { return mkBuf(key, secs, fill); }
  function bedBuffers() {
    // the sail flogging: flaps at uneven intervals, each a crack and a soft body, now and then a double
    const flog = noiseBuf("flog", 4, (x, sr, n) => {
      let i = 0, lp = 0;
      while (i < n) {
        const a = 0.35 + Math.random() * 0.65, crackN = Math.floor(sr * 0.004), bodyN = Math.floor(sr * rnd(0.03, 0.06));
        for (let k = 0; k < bodyN && i + k < n; k++) { const w = Math.random() * 2 - 1; lp += (w - lp) * 0.12; x[i + k] += a * (lp * 2.2 * Math.exp(-k / (bodyN * 0.35)) + (k < crackN ? w * 0.6 * (1 - k / crackN) : 0)); }
        i += Math.floor(sr * (Math.random() < 0.18 ? rnd(0.025, 0.04) : rnd(0.07, 0.16)));
      }
    });
    // a reel's ratchet: 24 clicks a second (sped up and slowed down with the handle)
    const click = noiseBuf("click", 1, (x, sr, n) => {
      for (let c = 0; c < 24; c++) { const i0 = Math.floor(((c + rnd(-0.04, 0.04)) / 24) * n), a = rnd(0.75, 1), L = Math.floor(sr * 0.004);
        for (let k = 0; k < L && i0 + k < n; k++) x[i0 + k] += a * ((Math.random() * 2 - 1) * Math.exp(-k / (sr * 0.0005)) + 0.8 * Math.sin((k / sr) * 2 * Math.PI * 4300) * Math.exp(-k / (sr * 0.0012)) + 0.4 * Math.sin((k / sr) * 2 * Math.PI * 1150) * Math.exp(-k / (sr * 0.0018))); }
    });
    // the drag's ratchet, 300 clicks a second: spun fast it buzzes ("the scream")
    const drag = noiseBuf("drag", 1, (x, sr, n) => {
      for (let c = 0; c < 300; c++) { const i0 = Math.floor(((c + rnd(-0.12, 0.12)) / 300) * n), a = rnd(0.6, 1), L = Math.floor(sr * 0.0025);
        for (let k = 0; k < L && i0 + k >= 0 && i0 + k < n; k++) x[i0 + k] += a * ((Math.random() * 2 - 1) * Math.exp(-k / (sr * 0.00025)) + 0.7 * Math.sin((k / sr) * 2 * Math.PI * 3100) * Math.exp(-k / (sr * 0.0008))); }
    });
    // bait boiling: hundreds of tiny splashes and popping bubbles
    const fizz = noiseBuf("fizz", 3, (x, sr, n) => {
      for (let c = 0; c < 3 * 240; c++) { const i0 = Math.floor(Math.random() * n), a = Math.pow(Math.random(), 2), f = rnd(1200, 5200), L = Math.floor(sr * rnd(0.004, 0.014));
        for (let k = 0; k < L && i0 + k < n; k++) { const u = k / L; x[i0 + k] += a * Math.exp(-u * 5) * (0.6 * Math.sin(2 * Math.PI * f * (1 + u * 0.6) * (k / sr)) + 0.5 * (Math.random() * 2 - 1) * (u < 0.2 ? 1 : 0.2)); } }
      for (let c = 0; c < 3 * 9; c++) { const i0 = Math.floor(Math.random() * n), L = Math.floor(sr * rnd(0.03, 0.08)); let lp = 0; for (let k = 0; k < L && i0 + k < n; k++) { const w = Math.random() * 2 - 1; lp += (w - lp) * 0.3; x[i0 + k] += 0.8 * lp * Math.exp(-(k / L) * 4); } }
    });
    // rain: fine ticks on the water and fatter drops on the canvas and the boards
    const rain = noiseBuf("rain", 3, (x, sr, n) => {
      for (let c = 0; c < 3 * 700; c++) { const i0 = Math.floor(Math.random() * n), a = Math.pow(Math.random(), 3), L = Math.floor(sr * rnd(0.0005, 0.002)); for (let k = 0; k < L && i0 + k < n; k++) x[i0 + k] += a * (Math.random() * 2 - 1) * (1 - k / L); }
      for (let c = 0; c < 3 * 45; c++) { const i0 = Math.floor(Math.random() * n), a = rnd(0.2, 0.6), L = Math.floor(sr * 0.006), f = rnd(400, 900); for (let k = 0; k < L && i0 + k < n; k++) x[i0 + k] += a * Math.sin(2 * Math.PI * f * k / sr) * Math.exp(-k / (L * 0.3)); }
    });
    // water running along the planks: a steady trickle of small bubbles ringing up
    const gurgle = noiseBuf("gurgle", 3, (x, sr, n) => {
      for (let c = 0; c < 3 * 34; c++) { const i0 = Math.floor(Math.random() * n), a = rnd(0.2, 1), f = rnd(260, 1300), L = Math.floor(sr * rnd(0.012, 0.045));
        let ph = 0; for (let k = 0; k < L && i0 + k < n; k++) { const u = k / L; ph += (2 * Math.PI * f * (1 + u * 0.9)) / sr; x[i0 + k] += a * Math.sin(ph) * Math.exp(-u * 3.2) * Math.min(1, u * 12); } }
    });
    return { flog, click, drag, fizz, rain, gurgle };
  }
  function srBuild() {
    if (SB || !NB) return;
    keep++;
    try {
      const bb = bedBuffers(), all = [];
      // src -> filter -> (panner) -> gain -> master: the gain last, so the layer can be unplugged after it
      const bed = (buf, type, f, q, pan, to) => {
        const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * buf.duration);
        const fl = filt(type, f, q); s.connect(fl); let head = fl, pn = null;
        if (pan && ac.createStereoPanner) { pn = ac.createStereoPanner(); head.connect(pn); head = pn; }
        const g = gain(0); head.connect(g); const outs = to || [master]; for (const o of outs) g.connect(o); layer(g, outs); all.push(g);
        return { s, f: fl, p: pn, g };
      };
      SB = {
        body: bed(NB.brown, "lowpass", 300, 0.7),               // the swell: the sea's low body
        wash: bed(NB.pink, "bandpass", 650, 0.6),               // the swell: water moving all round her
        caps: bed(NB.white, "highpass", 2400, 0.5, true),       // whitecaps breaking somewhere near
        surf: bed(NB.brown, "lowpass", 170, 0.8, true, [master, wet]),   // surf on the reef and the shore
        wind: bed(NB.pink, "bandpass", 420, 0.6, true),         // the wind
        howl: bed(NB.pink, "bandpass", 420, 7, true),           // gusts moaning round the mast
        stay: bed(NB.white, "bandpass", 1800, 28),              // the stays singing in a stiff breeze
        bow: bed(NB.white, "bandpass", 1400, 0.6),              // her bow parting the water
        gurgle: bed(bb.gurgle, "bandpass", 700, 0.5),           // water running along the planks
        flog: bed(bb.flog, "lowpass", 1500, 0.6),               // the sail luffing
        thrum: bed(NB.brown, "bandpass", 120, 4),               // the sail full and the rig humming under the load
        click: bed(bb.click, "highpass", 600, 0.5),             // the reel's ratchet
        whirr: bed(NB.pink, "bandpass", 700, 4),                // the reel's gears
        drag: bed(bb.drag, "bandpass", 2600, 1.2),              // the drag screaming
        sing: bed(NB.white, "bandpass", 3000, 40),              // the line singing near its limit
        boil: bed(bb.fizz, "highpass", 1000, 0.5, true),        // bait boiling under the birds
        rain: bed(NB.white, "highpass", 3800, 0.5),             // rain hissing on the sea
        patter: bed(bb.rain, "bandpass", 1900, 0.7),            // rain on the canvas and the boards
      };
      SB.all = all;
      SB.clickS = SB.click.s; SB.dragS = SB.drag.s; SB.flogS = SB.flog.s; SB.gurgleS = SB.gurgle.s;
    } finally { keep--; }
    // the sounds heard most often out here are recorded before they are first wanted
    for (const k of ["sr_lap", "sr_lap2", "sr_block", "sr_ease", "sr_creak", "sr_rope", "sr_slap", "sr_luff", "sr_fsplash", "sr_dimple", "sr_plop", "sr_cast", "sr_tick", "sr_strike", "sr_jump", "sr_reenter", "sr_reenter_s", "sr_breaker", "sr_tern", "sr_noddy", "sr_boil", "sr_crew_aye", "sr_crew_call"]) wantPre(k, "-");
  }
  function srSilence() {
    if (!SB || !srOn) return; srOn = false;
    for (const g of SB.all) set(g.gain, 0, 0.12);
    // and unplugged once they have faded (the title doesn't run the per-frame mix that would otherwise do it)
    setTimeout(() => { if (srOn) return; for (const L of layers) if (L.on && SB.all.includes(L.g)) { L.g.disconnect(); L.on = false; } }, 1500);
  }
  const SR_H = { set: (p, v, tc) => set(p, v, tc), keepBuild: (fn) => Amb.keepBuild(fn) };
  Amb.keepBuild = function (fn) { if (!ac) return null; keep++; try { return fn(ac, master, wet); } finally { keep--; } };
  Amb.bed = Amb.keepBuild;
  // a one-shot heard from a place in the world (game px): louder near the listener (the boat), panned to its side,
  // its top dulled with distance; beyond about two screens it isn't played at all
  // (distances scale with the view: what is on screen is clearly heard, a screen or two off is faint and dull)
  // (direct: the rod's own fish, whose splashes js/sr_sound.js shouldn't hear a second time from their rings)
  Amb.sfxAt = function (kind, x, y, vol, direct) {
    if (!ac || !isFinite(x) || !isFinite(y)) return false;
    const vw = (window.SR && SR.active && SR.VW) || 480, HEAR = vw * 0.46;
    const dx = x - lx, dy = y - ly, d = Math.hypot(dx, dy); if (d > vw * 2.3) return false;
    const g = Math.min(1.2, (vol === undefined ? 1 : vol) / (1 + (d / HEAR) * (d / HEAR))); if (g < 0.02) return false;
    return fire(kind, g, Math.max(-0.85, Math.min(0.85, dx / (vw * 0.55))), d > vw * 0.12 ? 20000 / (1 + d / (vw * 0.38)) : 0, 0.07, direct);
  };
  Amb.srPlay = function (kind, vol, pan, lp) { return fire(kind, vol === undefined ? 1 : vol, pan || 0, lp || 0, 0.07); };
  Amb.srListener = () => ({ x: lx, y: ly });
  // (the rod's own splashes, fired straight at the bus: js/sr_sound.js doesn't hear their rings a second time)
  const SR_DIRECT = new Set(["sr_jump", "sr_reenter", "sr_miss", "sr_net", "sr_gaff", "sr_land"]);
  let srDirect = -9;
  Amb._srSince = () => (ac ? ac.currentTime - srDirect : 99);
  function srAmbience(t, px, py) {
    if (!SB) srBuild(); if (!SB) return;
    srOn = true; lx = px; ly = py;
    const m = Amb.srMix || {}, c = (v, a, b) => Math.max(a, Math.min(b, +v || 0)), now = ac.currentTime;
    for (const g of [windG, rustleG, surfG, washG, riverG, bugG, lapG, droneG, cicG, rumbleG, humG]) set(g.gain, 0, 0.8);
    const w = c(m.wind, 0, 1.4), wHz = c(m.windHz !== undefined ? m.windHz : w, 0, 1.3), gust = c(m.gust, 0, 1), aws = c(m.aws !== undefined ? m.aws : w, 0, 1.4);
    const swell = c(m.swell !== undefined ? m.swell : m.lap, 0, 1), rise = c(m.rise, -1, 1), surf = c(m.surf, 0, 1), deep = c(m.deep, 0, 1);
    const speed = c(m.speed !== undefined ? m.speed : m.wash, 0, 1.2), paused = !!m.paused, rain = c(m.rain, 0, 1), fight = m.fight ? 1 : 0;
    const duck = 1 - 0.25 * fight;     // the sea leans back a little while a fish is on
    // the sea itself: a low body and the wash of water moving all round her, surging as she lifts on each swell
    const lift = 0.75 + 0.45 * rise;
    set(SB.body.g.gain, (0.06 + 0.085 * swell + 0.035 * deep) * lift * duck, 0.5);
    set(SB.wash.g.gain, (0.025 + 0.05 * swell + 0.035 * w) * (0.8 + 0.4 * Math.abs(rise)) * duck, 0.4);
    set(SB.wash.f.frequency, 520 + 260 * w + 160 * Math.abs(rise), 0.6);
    // whitecaps: once the wind is up, crests break here and there round her, each a hiss that swells and dies away
    if (w > 0.42 && !paused) {
      if (!SRE.capOn && now > SRE.capT) { SRE.capOn = true; SRE.capOff = now + rnd(0.35, 0.9); if (SB.caps.p) set(SB.caps.p.pan, rnd(-0.8, 0.8), 0.05); set(SB.caps.g.gain, (0.012 + 0.05 * (w - 0.42)) * rnd(0.5, 1.2) * duck, 0.22); }
      else if (SRE.capOn && now > SRE.capOff) { SRE.capOn = false; set(SB.caps.g.gain, 0, rnd(0.6, 1.4)); SRE.capT = now + rnd(1.2, 5) / (0.4 + w); }
    } else if (SRE.capOn || now > SRE.capT) { SRE.capOn = false; set(SB.caps.g.gain, 0, 1); SRE.capT = now + 2; }
    // surf: a steady roar near the reef and the shore, and each swell breaking on it
    set(SB.surf.g.gain, 0.2 * surf * duck, 0.8); if (SB.surf.p) set(SB.surf.p.pan, c(m.surfPan, -0.8, 0.8), 0.8);
    if (surf > 0.12 && !paused && now > SRE.brkT) { SRE.brkT = now + rnd(5.5, 10.5) * (1.25 - surf * 0.45); fire("sr_breaker", (0.2 + 0.55 * surf) * duck, c(m.surfPan, -0.8, 0.8) * 0.8, 900 + 5000 * surf); }
    // the wind: from its side, rising in pitch with its strength; the gusts moan round the mast; a stiff breeze sings in the stays
    set(SB.wind.g.gain, 0.03 + 0.3 * Math.pow(w, 1.3), 0.35); set(SB.wind.f.frequency, 240 + 520 * wHz, 0.45); if (SB.wind.p) set(SB.wind.p.pan, c(m.windPan, -0.7, 0.7), 1);
    set(SB.howl.g.gain, Math.max(0, w - 0.5) * (0.05 + 0.2 * gust), 0.3); set(SB.howl.f.frequency, 300 + 380 * gust + 120 * Math.sin(t * 0.37) + 80 * w, 0.6); if (SB.howl.p) set(SB.howl.p.pan, c(m.windPan, -0.7, 0.7) * 0.6, 1);
    set(SB.stay.g.gain, Math.max(0, aws - 0.65) * 0.03 * (1 - c(m.furl, 0, 1) * 0.5), 0.4); set(SB.stay.f.frequency, 1500 + 900 * aws + 300 * gust, 0.5);
    // her own way through the water: the bow parting it, and water running and gurgling along the planks
    set(SB.bow.g.gain, 0.09 * Math.pow(Math.min(1, speed), 1.2) * (0.75 + 0.5 * Math.max(0, -rise)), 0.25); set(SB.bow.f.frequency, 1000 + 900 * speed, 0.5);
    set(SB.gurgle.g.gain, (0.05 + 0.3 * Math.min(1, speed * 1.4)) * (0.5 + 0.5 * swell) * duck, 0.4); set(SB.gurgleS.playbackRate, 0.8 + 0.5 * Math.min(1, speed), 0.6);
    // the sail: luffing it flogs, faster and brighter in more wind; full and pulling, the rig hums
    const luff = paused ? 0 : c(m.luff, 0, 1);
    set(SB.flog.g.gain, luff * Math.min(1, 0.3 + aws) * 1.0, 0.12); set(SB.flogS.playbackRate, 0.7 + 0.8 * Math.min(1.2, aws), 0.3); set(SB.flog.f.frequency, 900 + 2400 * Math.min(1, aws), 0.3);
    set(SB.thrum.g.gain, c(m.draw, 0, 1) * aws * 0.2, 0.4); set(SB.thrum.f.frequency, 95 + 70 * aws, 0.6);
    // the reel: its ratchet clicking with the handle, the gears whirring; the drag screaming as the spool slips; the line singing
    const reel = paused ? 0 : c(m.reel, 0, 5), slip = paused ? 0 : c(m.drag, 0, 30), sing = paused ? 0 : c(m.sing, 0, 1);
    set(SB.click.g.gain, reel > 0.05 ? 0.4 + 0.1 * Math.min(1, reel) : 0, 0.05); set(SB.clickS.playbackRate, Math.max(0.15, Math.min(2.4, reel * 0.62)), 0.06);
    set(SB.whirr.g.gain, Math.min(0.05, reel * 0.015), 0.06); set(SB.whirr.f.frequency, 500 + reel * 160, 0.1);
    set(SB.drag.g.gain, slip > 0.08 ? Math.min(0.6, 0.22 + slip * 0.05) : 0, 0.04); set(SB.dragS.playbackRate, Math.max(0.2, Math.min(2.6, slip * 0.4)), 0.05); set(SB.drag.f.frequency, 2200 + Math.min(1800, slip * 160), 0.08);
    set(SB.sing.g.gain, sing * sing * 0.1, 0.08); set(SB.sing.f.frequency, 2600 + 1700 * sing, 0.1);
    // bait boiling somewhere near; rain on the sea and on her
    set(SB.boil.g.gain, c(m.boil, 0, 1) * 0.35, 0.5); if (SB.boil.p) set(SB.boil.p.pan, c(m.boilPan, -0.85, 0.85), 0.4);
    set(SB.rain.g.gain, rain * 0.05, 1.2); set(SB.patter.g.gain, rain * 0.32, 1.2);
    // events: water slopping against her (more often under way and in a bigger sea), the reef far off, the life round her
    if (!Amb.muted && now > SRE.lapT) {
      const rate = paused ? 0.25 : 0.7 + 2.6 * Math.min(1, speed) + 2.2 * swell;
      SRE.lapT = now + (-Math.log(1 - Math.random() * 0.95) / rate);
      if (!paused) fire(Math.random() < 0.6 ? "sr_lap" : "sr_lap2", (0.18 + 0.35 * swell + 0.15 * Math.min(1, speed)) * rnd(0.5, 1) * duck, rnd(-0.55, 0.55), 0, 0.12);
    }
    const night = c(m.night, 0, 1), shore = c(m.shore, 0, 1);
    if (m.whales && deep > 0.5 && now > SRE.whaleT) { if (SRE.whaleT) fire("sr_whale", 0.35 * deep, rnd(-0.7, 0.7), 700); SRE.whaleT = now + rnd(35, 110); }
    if (night > 0.6 && shore > 0.15 && now > SRE.shwT) { if (SRE.shwT) fire("sr_shearwater", 0.35 * shore, rnd(-0.8, 0.8), 2600); SRE.shwT = now + rnd(14, 40); }
    if (night < 0.4 && shore > 0.25 && now > SRE.noioT) { if (SRE.noioT) fire("sr_noddy", 0.22 * shore, rnd(-0.8, 0.8), 3200); SRE.noioT = now + rnd(6, 20); }
    if (Amb.srHook) { SR_H.ac = ac; SR_H.master = master; SR_H.wet = wet; SR_H.beds = SB; try { Amb.srHook(t, SR_H); } catch (e) { console.error(e); } }
  }
})();
