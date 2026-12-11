// Nā Ala Kai (the Sea Roads): time. Everything here is a PURE function of srClock seconds (and an optional
// world seed), so the host and every guest compute the same sun, tide, moon, season and wind from the same
// clock value, and node tests can check the maths (see docs/SEA_ROADS.md, "Time").
//
//   a day      = 14 real minutes: 9 of daylight (dawn to dusk) and 5 of night. srClock 0 is sunrise of day 0.
//   the tide   = two highs and two lows a day (a 7-minute tide), springs at new and full moon, neaps between.
//   the moon   = the Kaulana mahina's 30 nights in 8 phase bands; each day moves the moon on one band,
//                so a cycle is 8 days (~1h52m).
//   a season   = 2 moon cycles (16 days, ~3h44m): Kau (the warm season) then Hoʻoilo (the wet season).
//   the wind   = the trades from the east-north-east, stronger in the afternoon, with gusts; Hoʻoilo brings
//                weaker, wandering trades and now and then a Kona wind from the south-west.
//
// Plus one small stateful thing, SRTime.clock(): the running srClock with its pause rules.
(function () {
  const DAY = 840, LIGHT = 540, NIGHT = DAY - LIGHT;          // seconds
  const TWI = 50;                                              // dawn and dusk last this long (daylight edges)
  const TIDE = DAY / 2;                                        // two tides a day
  const BANDS = 8, CYCLE = DAY * BANDS;                        // one moon band per day
  const SEASON = CYCLE * 2, YEAR = SEASON * 2;
  const TAU = Math.PI * 2;

  // the Kaulana mahina, night 1 (Hilo) to night 30 (Muku). Shown for fishing guidance (see the appendix in the bible).
  const NIGHTS = ["Hilo", "Hoaka", "Kū Kahi", "Kū Lua", "Kū Kolu", "Kū Pau", "ʻOle Kū Kahi", "ʻOle Kū Lua", "ʻOle Kū Kolu", "ʻOle Pau",
    "Huna", "Mohalu", "Hua", "Akua", "Hoku", "Māhealani", "Kulu", "Lāʻau Kū Kahi", "Lāʻau Kū Lua", "Lāʻau Pau",
    "ʻOle Kū Kahi", "ʻOle Kū Lua", "ʻOle Pau", "Kāloa Kū Kahi", "Kāloa Kū Lua", "Kāloa Pau", "Kāne", "Lono", "Mauli", "Muku"];
  const BAND_NAMES = ["new crescent", "waxing crescent", "first quarter", "waxing gibbous", "full", "waning gibbous", "last quarter", "waning crescent"];
  const bandStart = (b) => Math.floor((b * NIGHTS.length) / BANDS);     // 0,3,7,11,15,18,22,26
  const SEASONS = ["Kau", "Hoʻoilo"];

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const mix = (a, b, t) => a + (b - a) * t;
  const mod = (a, n) => ((a % n) + n) % n;
  const fin = (t) => (Number.isFinite(t) ? t : 0);

  // deterministic 1-D value noise (0..1), smooth, seeded: the same on every machine
  function hash(i, seed) {
    let h = (Math.imul(i | 0, 374761393) + Math.imul((seed | 0) + 1013, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function noise(x, seed) {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return mix(hash(i, seed), hash(i + 1, seed), u);
  }

  // ---------------------------------------------------------------- the day
  // { day, s (seconds into the day), f (0..1 of the day), isDay, part: dawn|day|dusk|night, dayF (0..1 of daylight
  //   or -1 at night), nightF (0..1 of night or -1 by day) }
  function phase(t) {
    t = fin(t);
    const day = Math.floor(t / DAY), s = t - day * DAY, isDay = s < LIGHT;
    const part = isDay ? (s < TWI ? "dawn" : s >= LIGHT - TWI ? "dusk" : "day") : "night";
    return { day, s, f: s / DAY, isDay, part, dayF: isDay ? s / LIGHT : -1, nightF: isDay ? -1 : (s - LIGHT) / NIGHT };
  }
  // the sun's height: 0 at sunrise and sunset, 1 at noon, down to -1 at midnight (continuous)
  function sun(t) {
    const p = phase(t);
    return p.isDay ? Math.sin((Math.PI * p.s) / LIGHT) : -Math.sin((Math.PI * (p.s - LIGHT)) / NIGHT);
  }
  // overall light 0..1: 1 at noon, ~0.45 at sunrise/sunset, and the night floor (brighter under a full moon)
  function light(t) {
    const e = sun(t);
    if (e >= 0) return mix(0.45, 1, smooth(e / 0.35));
    const floor = 0.12 + 0.1 * moon(t).illum;
    return mix(floor, 0.45, smooth(1 + e / 0.35));
  }
  // how warm (golden) the light is: 1 right at sunrise/sunset, 0 by mid-morning and in deep night
  function warmth(t) { const e = sun(t); return Math.exp(-(e / 0.22) * (e / 0.22)); }
  // the in-world hour (0..24): daylight runs 6:00 to 18:00, night 18:00 to 6:00 (compressed)
  function hour(t) {
    const p = phase(t);
    return p.isDay ? 6 + (12 * p.s) / LIGHT : mod(18 + (12 * (p.s - LIGHT)) / NIGHT, 24);
  }
  function clockText(t) { const h = hour(t), hh = Math.floor(h), mm = Math.floor((h - hh) * 60); return `${hh}:${String(mm).padStart(2, "0")}`; }
  // srClock of the next start of a part ("dawn" = sunrise, "dusk", "night" = sunset) strictly after t
  function next(t, part) {
    t = fin(t);
    const at = part === "dawn" ? 0 : part === "dusk" ? LIGHT - TWI : part === "night" ? LIGHT : part === "noon" ? LIGHT / 2 : part === "midnight" ? LIGHT + NIGHT / 2 : 0;
    const day = Math.floor(t / DAY); let n = day * DAY + at;
    if (n <= t + 1e-9) n += DAY;
    return n;
  }

  // ---------------------------------------------------------------- the moon
  // { m (0..8 continuous), band (0..7), bandName, night (0..29), name, illum (0 new .. 1 full), cycle (count) }
  function moon(t) {
    t = fin(t);
    const m = mod(t / DAY, BANDS), band = Math.floor(m), within = m - band;
    const n0 = bandStart(band), n1 = bandStart(band + 1), night = Math.min(n1 - 1, n0 + Math.floor(within * (n1 - n0)));
    return { m, band, bandName: BAND_NAMES[band], night, name: NIGHTS[night], illum: 0.5 - 0.5 * Math.cos((TAU * m) / BANDS), cycle: Math.floor(fin(t) / CYCLE) };
  }
  // 1 at new and full moon (spring tides), 0 at the quarters (neaps)
  const spring = (t) => 0.5 + 0.5 * Math.cos((2 * TAU * moon(t).m) / BANDS);     // (smooth: no kink at the neaps)

  // ---------------------------------------------------------------- the tide
  // height 0..1 (0 = the lowest low, 1 = the highest high); high water at srClock 0 of each day (sunrise) and
  // half a day later. Springs reach the extremes; neaps stay within 0.2..0.8.
  function tide(t) {
    t = fin(t);
    const amp = 0.5 * (0.6 + 0.4 * spring(t));
    return 0.5 + amp * Math.cos((TAU * t) / TIDE);
  }
  // { h, rate (per second, + rising), rising, nextHigh, nextLow } (times are srClock seconds)
  function tideInfo(t) {
    t = fin(t);
    const h = tide(t), rate = (tide(t + 0.5) - tide(t - 0.5));
    const k = Math.floor(t / TIDE); let hi = k * TIDE; if (hi <= t) hi += TIDE;
    let lo = k * TIDE + TIDE / 2; if (lo <= t) lo += TIDE;
    return { h, rate, rising: rate > 0, nextHigh: hi, nextLow: lo };
  }

  // ---------------------------------------------------------------- the season
  // { index (0 Kau, 1 Hoʻoilo), name, f (0..1 through it), wet (0..1, eases between them), year, day (of season) }
  function season(t) {
    t = fin(t);
    const y = mod(t, YEAR), index = y < SEASON ? 0 : 1, f = (y - index * SEASON) / SEASON;
    const wet = 0.5 - 0.5 * Math.cos((TAU * (y - SEASON * 0.5)) / YEAR);     // 0 mid-Kau, 1 mid-Hoʻoilo
    return { index, name: SEASONS[index], f, wet, year: Math.floor(t / YEAR), day: Math.floor((y - index * SEASON) / DAY) };
  }

  // ---------------------------------------------------------------- the wind
  // { dir (radians the wind blows TOWARD, screen coords: 0 east, PI/2 south), from (radians it comes from),
  //   strength (0..1 steady), gust (0..1 extra right now), speed (strength+gust, 0..1.4), x, y (vector), kona (0..1) }
  const TRADE_TO = Math.PI - 0.38;                 // from the east-north-east, blowing west-south-west
  const KONA_TO = -Math.PI * 0.25;                 // from the south-west, blowing north-east
  function wind(t, seed) {
    t = fin(t); seed = seed | 0;
    const S = season(t), p = phase(t);
    const day = p.isDay ? Math.sin((Math.PI * p.s) / LIGHT) : 0;            // the trades build through the afternoon
    const lag = p.isDay ? Math.max(0, Math.sin((Math.PI * Math.max(0, p.s - LIGHT * 0.15)) / (LIGHT * 0.85))) : 0;
    // a Kona spell: rare, only in the heart of Hoʻoilo, lasting about half a day
    const kn = noise(t / (DAY * 0.6), seed + 77);
    const kona = smooth((S.wet - 0.6) / 0.3) * smooth((kn - 0.72) / 0.12);
    const wander = (noise(t / 95, seed + 11) - 0.5) * (0.35 + 0.5 * S.wet);
    const dir = lerpAngle(TRADE_TO + wander, KONA_TO + (noise(t / 70, seed + 5) - 0.5) * 0.5, kona);
    let strength = 0.38 + 0.22 * lag + 0.04 * day + 0.18 * (noise(t / 140, seed + 3) - 0.5) - 0.12 * S.wet * (1 - kona) + 0.1 * kona;
    strength = clamp(strength, 0.08, 1);
    // gusts: occasional sharp pulses that rise fast and fall slower, plus a constant small flutter
    const gp = noise(t / 6.5, seed + 19), g1 = gp > 0.62 ? ((gp - 0.62) / 0.38) ** 2 : 0;
    const g2 = (noise(t / 1.7, seed + 23) - 0.5) * 0.06;
    const gust = clamp(g1 * (0.25 + 0.45 * strength) + g2 + 0.03, 0, 0.6);
    const speed = strength + gust;
    return { dir, from: mod(dir + Math.PI, TAU), strength, gust, speed, x: Math.cos(dir) * speed, y: Math.sin(dir) * speed, kona };
  }
  function lerpAngle(a, b, k) { let d = mod(b - a + Math.PI, TAU) - Math.PI; return mod(a + d * k, TAU); }

  // ---------------------------------------------------------------- the swell (provisional, for the boat in M0)
  // { h (0..1 how big the swell runs), dir (radians it travels toward), period (seconds per swell) }. Follows the
  // wind with a lag, bigger in Hoʻoilo.
  function swell(t, seed) {
    t = fin(t); seed = seed | 0;
    const w = wind(t - 40, seed), S = season(t);
    const h = clamp(0.25 + 0.45 * w.strength + 0.2 * S.wet + 0.15 * (noise(t / 300, seed + 41) - 0.5), 0, 1);
    return { h, dir: w.dir + (noise(t / 400, seed + 43) - 0.5) * 0.4, period: 7 + 4 * h };
  }

  // ---------------------------------------------------------------- the running clock (stateful)
  // When the clock stops (bible, "When the clock stops"): solo, it stops in a menu, inside a building, during a
  // landing QTE and while a phone is held upright (the portrait overlay). In co-op it only stops when everyone
  // is docked, or when the host's page is hidden (guests then see "Host is away").
  function stopReason(s) {
    s = s || {};
    if (s.coop) return s.hostHidden ? "hostHidden" : s.allDocked ? "docked" : null;
    return s.menu ? "menu" : s.building ? "building" : s.qte ? "qte" : s.portrait ? "portrait" : s.hidden ? "hidden" : null;
  }
  const START = 70;                // a new voyage starts just after sunrise
  function clock(t0) {
    const C = {
      t: Number.isFinite(t0) ? t0 : START, rate: 1, stopped: null,
      // advance by dt real seconds unless a rule stops it; returns the seconds actually added
      tick(dt, state) { C.stopped = stopReason(state); if (C.stopped || !(dt > 0)) return 0; const a = Math.min(dt, 0.25) * C.rate; C.t += a; return a; },
      // jump forward to the next dawn / dusk / night / noon (resting at the dock or at anchor); returns the new t
      skipTo(part) { C.t = next(C.t, part); return C.t; },
      // a fast passage along a charted road: time passes and is shown ("you arrive at dusk")
      pass(seconds) { if (seconds > 0) C.t += seconds; return C.t; },
      set(t) { if (Number.isFinite(t)) C.t = t; },
      toJSON() { return { t: Math.round(C.t * 100) / 100 }; },
    };
    return C;
  }

  const SRTime = {
    DAY, LIGHT, NIGHT, TWI, TIDE, BANDS, CYCLE, SEASON, YEAR, START, NIGHTS, BAND_NAMES, SEASONS,
    phase, sun, light, warmth, hour, clockText, next, moon, spring, tide, tideInfo, season, wind, swell,
    stopReason, clock, noise, hash, lerpAngle,
    // everything at once, for a HUD or a net packet
    at(t, seed) { return { t, phase: phase(t), light: light(t), warmth: warmth(t), tide: tideInfo(t), moon: moon(t), season: season(t), wind: wind(t, seed) }; },
  };
  if (typeof window !== "undefined") window.SRTime = SRTime;
  if (typeof module !== "undefined" && module.exports) module.exports = SRTime;
})();
