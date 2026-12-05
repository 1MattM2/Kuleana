// Companions: a villager who fights at your side (one to a land). Lehua the healer gives them the courage to
// go: until she is home none of them will. They begin timid and unskilled; they grow by fighting with you and
// by training with you in Hale Koa's training yard (js/dojowing.js), each level a step in the focus you set
// (strength, agility, endurance, technique). Each has a way of fighting, an ability, and a gift to you while
// they stand beside you. They take two weapons, a suit and one thing to carry. Knocked down, they wait for you
// to lift them (hold E beside them) for twenty seconds, then they are sent home; after a land they rest with
// Lehua for one to three lands, by how hurt they came back. (They don't make a land harder: no extra foes.)
// You fight alone, if you fall, you fall: a companion can't lift you.
(function () {
  const CP = (window.Companions = {});
  const TAU = Math.PI * 2, G = () => window.__G;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ang = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  // ---------------------------------------------------------------- who they are
  // style: how they choose and fight; weapons: what they carry to begin with; bow: Makani's own (no weapons);
  // ability: name, cooldown (s at level 1 .. 10); gift: what they give you while beside you
  CP.ROSTER = {
    chief: { name: "Aliʻi Nohea", style: "dancer", weapons: ["spear", "pahoa"], hp: 8, dodge: 0.3, ability: { name: "Kapu", desc: "Lays a kapu on you: for a breath, nothing can touch you.", cd: [22, 13] }, gift: { name: "Presence of the aliʻi", desc: "+1 heart while she stands with you.", hp: 2 }, about: "Light on her feet for all her years: she slips blows better than anyone, and strikes from the side." },
    builder: { name: "Pono", style: "breaker", weapons: ["newa", "koi"], hp: 10, dodge: 0.05, ability: { name: "Mallet throw", desc: "Hurls his stone mallet: the creature it strikes is stunned.", cd: [12, 7] }, gift: { name: "A steady wall", desc: "Blows that reach you are a tenth lighter.", guard: 0.1 }, about: "Goes for the creatures that hang back and help the rest: the casters, the archers, the nests." },
    vendor: { name: "Makani", style: "archer", bow: true, weapons: [], hp: 7, dodge: 0.2, ability: { name: "Volley", desc: "A fan of five arrows.", cd: [10, 6] }, gift: { name: "A trader's eye", desc: "Creatures sometimes drop a shell.", shells: 0.15 }, about: "Keeps his distance and shoots. He can't be given weapons: he has his bow." },
    smith: { name: "Kamaka", style: "support", weapons: ["newa", "maul"], hp: 12, dodge: 0.05, ability: { name: "Anvil quake", desc: "Brings his hammer down: everything near is stunned.", cd: [14, 8] }, gift: { name: "Tempered edges", desc: "Your weapons strike a tenth harder.", dmg: 0.1 }, about: "Follows your lead: strikes whatever you strike, and stays at your shoulder." },
    explorer: { name: "Kawika", style: "fearless", weapons: ["chain", "spear"], hp: 8, dodge: 0.15, ability: { name: "Flash", desc: "His camera's flash: the creatures before him are blinded.", cd: [15, 9] }, gift: { name: "A sharp eye", desc: "More of your blows find the weak spot (+8% critical).", crit: 0.08 }, about: "Fearless: he goes straight for the strongest creature there is." },
    medic: { name: "Lehua", style: "healer", weapons: [], hp: 8, dodge: 0.25, ability: { name: "Noni rain", desc: "Two hearts back, over a few breaths.", cd: [26, 16] }, gift: { name: "Mending hands", desc: "She heals you as you fight; lifting a fallen friend takes half as long.", revive: 0.5 }, about: "Doesn't fight: she keeps you on your feet, a little at a time." },
    warrior: { name: "Kekoa", style: "warrior", weapons: ["fangs", "koi"], hp: 16, dodge: 0.35, ability: { name: "War-chant", desc: "The old chant: you both strike a fifth harder for a while.", cd: [16, 16] }, gift: { name: "The warrior's fire", desc: "Your momentum builds faster.", mom: 0.3 }, about: "The best fighter on Kuleana. Long combos, sure dodges, no fear.", fixed: 10 },
  };
  CP.ORDER = ["warrior", "explorer", "smith", "builder", "chief", "vendor", "medic"];
  CP.FOCUS = { str: "Strength", agi: "Agility", end: "Endurance", tec: "Technique" };
  // ---------------------------------------------------------------- their record (saved)
  const st = () => Gear.ext().comp;
  CP.rec = function (who) {
    const R = st().roster; let r = R[who];
    if (!r) { const D = CP.ROSTER[who]; r = R[who] = { lv: D.fixed || 1, xp: 0, pts: { str: 0, agi: 0, end: 0, tec: 0 }, focus: "str", weapons: D.weapons.slice(0, 2), armor: null, item: null, rest: 0, spar: 0 }; }
    return r;
  };
  CP.unlocked = () => Gear.infinite || Gear.rescued("medic");
  CP.home = (who) => (window.Village ? Village.present(who) : false);
  CP.available = () => (CP.unlocked() ? CP.ORDER.filter((w) => CP.home(w) && !(window.Story && Story.away && Story.away(w))) : []);
  CP.ready = (who) => CP.rec(who).rest <= 0;
  CP.picked = () => { const p = st().pick; return p && CP.available().includes(p) && CP.ready(p) ? p : null; };
  CP.pick = (who) => { st().pick = who; Gear.changed(); };
  const XP_FOR = (lv) => 60 + lv * 40;
  CP.gainXp = function (who, n) {
    const r = CP.rec(who), D = CP.ROSTER[who]; if (D.fixed) return null;
    r.xp += Math.round(n); let up = 0;
    while (r.lv < 10 && r.xp >= XP_FOR(r.lv)) { r.xp -= XP_FOR(r.lv); r.lv++; r.pts[r.focus] = (r.pts[r.focus] || 0) + 1; up++; }
    if (r.lv >= 10) r.xp = 0;
    Gear.changed(); return up ? r.lv : null;
  };
  // the numbers a level and its points give
  CP.stats = function (who) {
    const r = CP.rec(who), D = CP.ROSTER[who], lv = r.lv, P = r.pts, A = r.armor && Gear.ARMOR[r.armor];
    return {
      lv, dmg: (D.fixed ? 1.15 : 0.42 + 0.065 * lv) * (1 + P.str * 0.05),
      pause: Math.max(0.25, (D.fixed ? 0.35 : 1.5 - lv * 0.11) - P.tec * 0.04),
      combo: D.fixed ? 3 : 1 + Math.min(2, Math.floor((lv + P.tec * 2) / 4)),
      dodge: Math.min(0.85, D.dodge + lv * 0.035 + P.agi * 0.04),
      react: Math.max(0.12, 0.7 - lv * 0.055 - P.agi * 0.03),
      courage: D.fixed ? 1 : Math.min(1, 0.25 + lv * 0.08),
      hp: D.hp + Math.floor(lv / 2) * 2 + P.end * 2 + (A ? A.hp || 0 : 0) + (r.item === "charm" ? 2 : 0),
      speed: 86 + lv * 3 + P.agi * 3,
      cd: D.ability.cd[0] + (D.ability.cd[1] - D.ability.cd[0]) * (lv - 1) / 9,
    };
  };
  // ---------------------------------------------------------------- the gifts while they stand with you
  let field = null;      // the companion in this land (or null)
  CP.field = () => field;
  CP.mods = function () {
    const out = { hp: 0, guard: 0, dmg: 0, crit: 0, mom: 0, shells: 0, revive: 1, chant: 0 };
    if (!field || field.dead || field.gone) return out;
    const g = CP.ROSTER[field.who].gift;
    out.hp = g.hp || 0; out.guard = g.guard || 0; out.dmg = g.dmg || 0; out.crit = g.crit || 0; out.mom = g.mom || 0; out.shells = g.shells || 0; out.revive = g.revive || 1;
    if (field.chantT > 0) out.dmg += 0.2;
    return out;
  };

  // ---------------------------------------------------------------- in a land
  // you only have one of each thing: what you carry, wear or have packed is yours, and they give it up
  CP.sanitize = function (who) {
    const r = CP.rec(who), D = CP.ROSTER[who];
    if (!D.bow && D.style !== "healer") {
      r.weapons = r.weapons.filter((id, i, a) => Combat.unlocked.has(id) && !Combat.loadout.includes(id) && a.indexOf(id) === i);
      if (!r.weapons.length) { const free = [...Combat.unlocked].find((id) => !Combat.loadout.includes(id) && (id !== "lua" || Gear.infinite)); if (free) r.weapons.push(free); }
    }
    if (r.armor && (r.armor === Gear.wornId() || !Gear.hasArmor(r.armor))) r.armor = null;
    if (r.item && r.item !== "charm" && Gear.count(r.item) - Gear.pack().filter((q) => q === r.item).length <= 0) r.item = null;
  };
  CP.enter = function (L) {
    field = null; allies = []; remote = [];
    if (CP.picked()) CP.sanitize(CP.picked());
    if (!L || L.def.dojo || L.name === "sanctum" || !(window.Net && Net.isGuest()) === false) return;
    if (window.Story && Story.noCompanion && Story.noCompanion(L)) return;
    const who = CP.picked(); if (!who) return;
    field = makeField(who);
    if (G().blocked(field.x, field.y)) { field.x = G().player.x; field.y = G().player.y; }
    Gear.applyCombat && G().refreshGear && G().refreshGear();
  };
  function makeField(who, x, y) {
    const S = CP.stats(who), P = G().player;
    const f = { who, x: x === undefined ? P.x - 20 : x, y: y === undefined ? P.y + 6 : y, y: P.y + 6, dir: "down", moving: false, walkPh: 0, hp: S.hp, max: S.hp, dead: false, gone: false, downT: 0, isRemote: true, slot: "c", w: 0, tier: 0, dmgMul: S.dmg, inv: 0, rolling: false, rollT: 0, rollA: 0,
      state: "follow", st: 0, target: null, cd: 1, abCd: S.cd * 0.5, combo: 0, mi: 0, wi: 0, swingT: -9, swingA: 0, swingDur: 0.3, revive: 0, hurtT: -9, chantT: 0, stuckT: 0, lastX: 0, lastY: 0, kills: 0, dealt: 0, used: false, arrows: [] };
    f._api = { hurt: (d, sx, sy, src) => withF(f, () => CP.hurt(d, sx, sy, src)), sfx: (k) => window.Ambience && Ambience.sfx && Ambience.sfx(k) };
    return f;
  }
  // ---- allies: villagers who join a fight of the story's choosing (more than one at once; the arena of the gods).
  // Each runs through the same brain as a companion (the code reads `field`, so it's swapped in while each thinks)
  let allies = [];
  function withF(f, fn) { const k = field; field = f; try { return fn(); } finally { field = k; } }
  CP.join = function (list, o) {
    o = o || {}; const P = G().player;
    for (const [k, who] of list.entries()) {
      if (allies.some((a) => a.who === who && !a.gone)) continue;
      const r = CP.rec(who), D = CP.ROSTER[who]; if (!D.bow && D.style !== "healer" && !r.weapons.length) r.weapons = D.weapons.slice(0, 2);
      const f = makeField(who, o.x !== undefined ? o.x + (k - (list.length - 1) / 2) * 22 : P.x - 24 + k * 24, o.y !== undefined ? o.y : P.y + 14);
      const boost = o.boost || 1; f.hp = f.max = Math.round(f.max * boost); f.ally = 1; f.slot = "a" + k;
      allies.push(f);
    }
  };
  CP.allies = () => allies;
  CP.dismiss = () => { allies = []; };
  CP.leave = function (cleared) {
    if (!field) return;
    const f = field, r = CP.rec(f.who);
    // the land's lesson: experience for what they did and for coming through it
    const xp = (cleared ? 50 : 20) + f.kills * 6 + Math.min(60, f.dealt / 25);
    const up = CP.gainXp(f.who, xp);
    // rest: by the hearts they came back with (sent home: the longest); Lehua's house shortens it
    const frac = f.gone ? 0 : f.hp / f.max;
    let rest = f.gone ? 3 : frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
    if (f.who === "medic") rest = Math.max(1, rest - 1);
    if (window.Village && Village.built("clinic")) rest = Math.max(1, rest - 1);
    for (const w of Object.keys(CP.ROSTER)) { const q = CP.rec(w); if (q.rest > 0 && w !== f.who) q.rest--; }
    r.rest = rest;
    if (f.item && f.usedItem && r.item && r.item !== "charm") { if (!Gear.infinite) Gear.spend && Gear.state().items[r.item] > 0 && (Gear.state().items[r.item]--); r.item = null; }
    field = null; Gear.changed();
    return { who: f.who, up, rest };
  };
  // a land played without them still counts toward everyone's rest
  CP.tickRest = function () { for (const w of Object.keys(CP.ROSTER)) { const q = CP.rec(w); if (q.rest > 0) q.rest--; } Gear.changed(); };
  CP.hurt = function (d, sx, sy, src) {
    const f = field; if (!f || f.dead || f.inv > 0 || f.rolling) return false;
    if (Math.random() < CP.stats(f.who).dodge * 0.35) { f.inv = 0.3; startRoll(f, Math.atan2(f.y - sy, f.x - sx) + rnd(-0.8, 0.8)); return false; }
    const A = CP.rec(f.who).armor && Gear.ARMOR[CP.rec(f.who).armor];
    if (A && A.block && Math.random() < A.block) { f.inv = 0.25; return false; }
    f.hp -= d; f.inv = 0.7; f.hurtT = G().time();
    const kb = Math.atan2(f.y - sy, f.x - sx); step(f, Math.cos(kb) * 10, Math.sin(kb) * 10);
    if (f.hp <= 0) { f.hp = 0; f.dead = true; f.downT = 20; f.revive = 0; f.state = "down"; G().banner((CP.ROSTER[f.who].name).toUpperCase() + " IS DOWN", "Stand beside them and hold E to lift them"); window.Ambience && Ambience.sfx && Ambience.sfx("hurt"); }
    return true;
  };
  function startRoll(f, a) { f.rolling = true; f.rollT = 0; f.rollA = a; }
  function blockedAt(x, y) { return Level.solidAt(x - 5, y - 4) || Level.solidAt(x + 5, y - 4) || Level.solidAt(x - 5, y + 1) || Level.solidAt(x + 5, y + 1) || (Level.cur && Level.cur.def.lava && Level.waterAt(x, y) >= 12); }
  function step(f, dx, dy) { let m = false; if (!blockedAt(f.x + dx, f.y)) { f.x += dx; m = true; } if (!blockedAt(f.x, f.y + dy)) { f.y += dy; m = true; } return m; }
  function moveToward(f, x, y, sp, dt) { const dx = x - f.x, dy = y - f.y, d = Math.hypot(dx, dy); if (d < 2) { f.moving = false; return d; } const s = Math.min(d, sp * dt); f.moving = step(f, dx / d * s, dy / d * s); if (f.moving) { f.walkPh += dt * sp * 0.09; f.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up"; } return d; }
  // ---- choosing a creature to fight, by their way
  const SUPPORT = /dart|kahuna|nest|hive|lantern|stalker|umbra|wisp|spitcrab|broodhive|sorcerer|caster|pelican|archer/;
  function chooseTarget(f, L, P) {
    const S = CP.ROSTER[f.who].style, live = L.enemies.filter((e) => !e.dead && !e.untouchable && e.alerted !== false && Math.hypot(e.x - P.x, e.y - P.y) < 260 && !(e.aquatic && !(Level.waterAt && Level.waterAt(f.x, f.y))));
    if (!live.length) return null;
    const near = (a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y);
    if (S === "fearless") return live.sort((a, b) => (b.boss ? 1e6 : b.max) - (a.boss ? 1e6 : a.max) || near(a, b))[0];
    if (S === "breaker") { const sup = live.filter((e) => SUPPORT.test(e.type)); return (sup.length ? sup : live).sort(near)[0]; }
    if (S === "support") { const mine = live.filter((e) => G().time() - (e.hitT || -9) < 3).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0]; return mine || live.sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0]; }
    return live.sort(near)[0];
  }
  // ---- a threat about to land on them (a creature winding up close, a shot flying at them)
  function threatened(f, L) {
    for (const e of L.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - f.x, e.y - f.y); if (d < 70 + (e.big || 0) && /wind|tense|coil|sense|rise|line|charge|windup|draw|telegraph/.test(e.state || "")) return e; }
    for (const s of L.shots || []) { const d = Math.hypot(s.x - f.x, s.y - f.y); if (d < 40 && (s.vx * (f.x - s.x) + s.vy * (f.y - s.y)) > 0) return s; }
    return null;
  }
  CP.update = function (dt, t, L) {
    const f = field; if (!f || !L) return;
    const P = G().player, S = CP.stats(f.who), D = CP.ROSTER[f.who];
    if (f.gone) return;
    f.inv = Math.max(0, f.inv - dt); f.chantT = Math.max(0, f.chantT - dt); f.st += dt; f.cd -= dt; f.abCd -= dt;
    // down: waiting to be lifted
    if (f.dead) {
      f.downT -= dt; f.moving = false;
      const near = !P.dead && Math.hypot(P.x - f.x, P.y - f.y) < 36, held = G().keys && (G().keys.KeyE || (window.TouchPad && TouchPad.use));
      if (near) G().setPrompt(f.x, f.y - 40);
      if (near && held) { f.revive += dt / (2.6 * CP.mods().revive); if (f.revive >= 1) { f.dead = false; f.hp = Math.ceil(f.max / 2); f.inv = 1.5; f.state = "follow"; window.Ambience && Ambience.sfx && Ambience.sfx("berry"); G().banner((D.name).toUpperCase() + " IS UP", "Back on their feet"); } }
      else f.revive = Math.max(0, f.revive - dt * 0.5);
      if (f.downT <= 0) { f.gone = true; G().banner((D.name).toUpperCase() + " IS SENT HOME", "They'll rest with Lehua"); }
      return;
    }
    // rolling
    if (f.rolling) { f.rollT += dt; step(f, Math.cos(f.rollA) * 230 * dt * (1 - f.rollT / 0.34), Math.sin(f.rollA) * 230 * dt * (1 - f.rollT / 0.34)); if (f.rollT > 0.34) f.rolling = false; return; }
    // never left behind: too far, or stuck: a step through the brush to your side
    const dp = Math.hypot(P.x - f.x, P.y - f.y);
    if (Math.hypot(f.x - f.lastX, f.y - f.lastY) < 0.5 && f.moving) f.stuckT += dt; else f.stuckT = 0; f.lastX = f.x; f.lastY = f.y;
    if (dp > 340 || f.stuckT > 2.5) { const a = Math.random() * TAU; for (let r = 18; r < 80; r += 8) { const x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (!blockedAt(x, y)) { f.x = x; f.y = y; break; } } f.stuckT = 0; puff(f); }
    // a threat: slip aside (better with skill, and the chiefess best of all)
    if (f.state !== "swing" && !f.rolling) { const th = threatened(f, L); if (th && Math.random() < dt / S.react * S.dodge) { const away = Math.atan2(f.y - th.y, f.x - th.x) + rnd(-1, 1); startRoll(f, away); f.inv = Math.max(f.inv, 0.3); return; } }
    // timid at first: hurt, they fall back to you
    const scared = f.hp / f.max < 0.5 * (1 - S.courage) + 0.1;
    // what they carry: a heal drunk when they're hurt; a talisman unleashed once, into a crowd or a great beast
    const it = CP.rec(f.who).item;
    if (it && !f.usedItem) {
      if ((it === "tonic" || it === "salve") && f.hp < f.max * 0.4) { f.hp = Math.min(f.max, f.hp + (it === "salve" ? f.max : 4)); f.usedItem = true; window.Ambience && Ambience.sfx && Ambience.sfx("berry"); }
      else if (Gear.TALISMANS[it] && f.target && !f.target.dead && (f.target.boss || L.enemies.filter((e) => !e.dead && Math.hypot(e.x - f.x, e.y - f.y) < 90).length >= 3)) { const T0 = Gear.TALISMANS[it], wi = Combat.weapons.findIndex((w) => w.id === T0.weapon); if (wi >= 0) { Combat.unleash(f, wi, Math.atan2(f.target.y - f.y, f.target.x - f.x), T0.r, 1.2 * S.dmg, true); f.usedItem = true; G().banner(CP.ROSTER[f.who].name.toUpperCase() + " UNLEASHES " + T0.name.toUpperCase(), ""); } }
    }
    // the ability, when it would help
    if (f.abCd <= 0 && useAbility(f, L, P, S)) { f.abCd = S.cd; return; }
    // the healer: no fighting; stays near and mends you
    if (D.style === "healer") {
      const tx = P.x - 28 * (P.dir === "left" ? -1 : 1), ty = P.y + 10; moveToward(f, tx, ty, S.speed, dt);
      f.healT = (f.healT || 0) - dt;
      if (f.healT <= 0 && P.hp < P.maxHp && dp < 90) { f.healT = Math.max(5, 12 - S.lv * 0.6); healPlayer(1); seed(f, P); }
      return;
    }
    if (f.state === "swing") {
      // a move under way: carried forward by its lunge; at its end the next in the combo, or a breath
      const m = f.move; if (m && m.lunge && f.st < m.dur * 0.4) step(f, Math.cos(f.swingA) * m.lunge / (m.dur * 0.4) * dt, Math.sin(f.swingA) * m.lunge / (m.dur * 0.4) * dt);
      if (f.st >= f.swingDur) { f.combo++; f.state = f.combo < S.combo && f.target && !f.target.dead ? "engage" : "recover"; f.st = 0; if (f.state === "recover") { f.cd = S.pause; f.combo = 0; } }
      return;
    }
    // pick (or keep) a creature to fight
    if (!f.target || f.target.dead || f.target.untouchable || Math.hypot(f.target.x - P.x, f.target.y - P.y) > 300) f.target = scared ? null : chooseTarget(f, L, P);
    const T2 = f.target;
    if (D.bow) return archer(f, dt, t, L, P, S, T2);
    if (!T2 || f.state === "recover" && f.cd > 0) {
      // at your side (a little behind you), wandering a step now and then
      const side = f.who === "smith" ? 1 : -1, tx = P.x + side * 26 - Math.cos(P.moveA || 0) * 10, ty = P.y + 8;
      if (Math.hypot(tx - f.x, ty - f.y) > 20 || !T2) moveToward(f, tx, ty, dp > 120 ? S.speed * 1.4 : S.speed, dt);
      else { f.moving = false; faceTo(f, T2); }
      if (f.state === "recover" && f.cd <= 0) f.state = "engage";
      return;
    }
    // engage: close in to the weapon's reach (timid ones hang back until you are fighting it too)
    const w = curWeapon(f), reach = (w && w.range) || 34, dT = Math.hypot(T2.x - f.x, T2.y - f.y) - (T2.big || 0) * 0.5;
    const hesitate = S.courage < 0.6 && Math.hypot(T2.x - P.x, T2.y - P.y) > 90 && Math.random() < dt * 2;
    if (hesitate) { moveToward(f, P.x - 20, P.y + 8, S.speed, dt); return; }
    if (D.style === "dancer" && dT < reach + 30) { // she circles to its side before striking
      const a = Math.atan2(f.y - T2.y, f.x - T2.x) + 0.9 * (f.orb || (f.orb = Math.random() < 0.5 ? 1 : -1)) * dt * 2;
      moveToward(f, T2.x + Math.cos(a) * (reach - 6), T2.y + Math.sin(a) * (reach - 6) * 0.8, S.speed, dt);
    } else if (dT > reach - 6) { moveToward(f, T2.x, T2.y, S.speed * (dT > 120 ? 1.3 : 1), dt); return; }
    if (f.cd <= 0 && dT <= reach + 4) swing(f, T2, S);
  };
  function faceTo(f, T2) { const dx = T2.x - f.x, dy = T2.y - f.y; f.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up"; }
  function curWeapon(f) { if (f.wid !== undefined) { const i = Combat.weapons.findIndex((q) => q.id === f.wid); return i >= 0 ? Combat.weapons[i] : null; } const r = CP.rec(f.who), id = r.weapons[f.wi % Math.max(1, r.weapons.length)] || r.weapons[0]; const W = Combat.weapons, i = W.findIndex((q) => q.id === id); f.w = Math.max(0, i); return i >= 0 ? W[i] : null; }
  // a swing: the weapon's own move, played for them (its effects, its hits) through Combat.ghost
  function swing(f, T2, S) {
    const r = CP.rec(f.who); if (!r.weapons.length) return;
    if (f.combo === 0) f.wi = (f.wi + (Math.random() < 0.35 ? 1 : 0)) % Math.max(1, r.weapons.length);
    const w = curWeapon(f); if (!w) return;
    const mi = Math.min(w.moves.length - 1, f.combo), m = w.moves[mi], a = Math.atan2(T2.y - 10 - (f.y - 10), T2.x - f.x);
    f.state = "swing"; f.st = 0; f.move = m; f.swingA = a; f.swingDur = m.dur; f.swingT = G().time(); faceTo(f, T2);
    f.dmgMul = S.dmg * (f.chantT > 0 ? 1.2 : 1);
    const hp0 = T2.hp;
    Combat.ghost(f, f.w, mi, a, true);
    setTimeout(() => { if (field === f && T2.hp < hp0) { f.dealt += hp0 - T2.hp; if (T2.dead) f.kills++; } }, (m.dur * 1000) | 0);
  }
  // Makani: his bow. He keeps a stride away from what he shoots, and steps back from anything closing on him
  function archer(f, dt, t, L, P, S, T2) {
    if (!T2) { moveToward(f, P.x + 30, P.y + 4, S.speed, dt); return; }
    const d = Math.hypot(T2.x - f.x, T2.y - f.y), want = 110;
    if (d < want - 30) { const a = Math.atan2(f.y - T2.y, f.x - T2.x); moveToward(f, f.x + Math.cos(a) * 30, f.y + Math.sin(a) * 30, S.speed, dt); }
    else if (d > want + 50) moveToward(f, T2.x, T2.y, S.speed, dt);
    else { f.moving = false; faceTo(f, T2); }
    if (f.cd <= 0 && d < want + 80) { shoot(f, T2, S, 0); f.cd = S.pause + 0.2; }
  }
  function shoot(f, T2, S, spread) {
    const lead = Math.min(0.4, Math.hypot(T2.x - f.x, T2.y - f.y) / 260), tx = T2.x + (T2.vx || 0) * lead, ty = T2.y - 10 + (T2.vy || 0) * lead, a = Math.atan2(ty - (f.y - 14), tx - f.x) + (spread || 0) + rnd(-1, 1) * (0.12 - S.lv * 0.01);
    f.arrows.push({ x: f.x, y: f.y - 14, vx: Math.cos(a) * 280, vy: Math.sin(a) * 280, t: 0, dmg: 7 * S.dmg });
    f.swingT = G().time(); f.swingA = a; window.Ambience && Ambience.sfx && Ambience.sfx("throw");
  }
  function tickArrows(f, dt, L) {
    for (const ar of f.arrows) {
      ar.t += dt; ar.x += ar.vx * dt; ar.y += ar.vy * dt;
      if (ar.t > 1.2 || Level.solidAt(ar.x, ar.y + 10)) { ar.dead = true; continue; }
      for (const e of L.enemies) if (!e.dead && !e.untouchable && Math.hypot(e.x - ar.x, e.y - 10 - ar.y) < 10 + (e.big || 0) * 0.5) { const hp0 = e.hp; Combat.blast(f, ar.x, ar.y, 6 + (e.big || 0) * 0.5, { dmg: ar.dmg, quiet: false }, true); if (e.hp < hp0) { f.dealt += hp0 - e.hp; if (e.dead) f.kills++; } ar.dead = true; break; }
    }
    f.arrows = f.arrows.filter((a) => !a.dead);
  }
  function healPlayer(n) { const P = G().player; P.hp = Math.min(P.maxHp, P.hp + n); window.Ambience && Ambience.sfx && Ambience.sfx("berry"); }
  // the healer's seed of light: a leaf that floats from her to you
  function seed(f, P) { for (let k = 0; k < 8; k++) Combat.addPart({ x: f.x + rnd(-4, 4), y: f.y - 16, vx: (P.x - f.x) * 1.6 + rnd(-20, 20), vy: (P.y - 20 - f.y) * 1.6 + rnd(-20, 0), drag: 2, life: 0.7, col: k % 2 ? "#9ae07a" : "#e8ffd0", size: 1, kind: "ember", glow: true }); }
  function puff(f) { for (let k = 0; k < 10; k++) Combat.addPart({ x: f.x + rnd(-8, 8), y: f.y - rnd(0, 16), vx: rnd(-30, 30), vy: rnd(-40, -10), drag: 2, life: 0.6, col: "#e8e0d0", size: 2, kind: "dust" }); }
  // ---- abilities
  function useAbility(f, L, P, S) {
    const D = CP.ROSTER[f.who], live = L.enemies.filter((e) => !e.dead && !e.untouchable && Math.hypot(e.x - f.x, e.y - f.y) < 140);
    const stun = (e, s) => { if (!e.boss) e.stun = Math.max(e.stun || 0, s); };
    if (f.who === "chief") { const th = L.enemies.some((e) => !e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 60 && /wind|tense|coil|charge|draw/.test(e.state || "")); if (!th && P.hp > P.maxHp * 0.4) return false; P.inv = Math.max(P.inv, 1.4); f.kapuT = G().time(); window.Ambience && Ambience.sfx && Ambience.sfx("wardUp"); return true; }
    if (f.who === "medic") { if (P.hp > P.maxHp - 3) return false; f.rainT = G().time(); let n = 0; const it = setInterval(() => { if (n++ >= 4 || !field) { clearInterval(it); return; } healPlayer(1); seed(f, P); }, 700); return true; }
    if (!live.length) return false;
    const T2 = f.target && !f.target.dead ? f.target : live[0];
    if (f.who === "builder") { stun(T2, 1.2); Combat.blast(f, T2.x, T2.y - 10, 12 + (T2.big || 0) * 0.5, { dmg: 10 * S.dmg, shake: 0.3 }, true); f.malletT = G().time(); f.malletTo = [T2.x, T2.y]; window.Ambience && Ambience.sfx && Ambience.sfx("throw"); return true; }
    if (f.who === "smith") { if (Math.hypot(T2.x - f.x, T2.y - f.y) > 60) return false; for (const e of live) if (Math.hypot(e.x - f.x, e.y - f.y) < 70) stun(e, 1); Combat.blast(f, f.x, f.y - 6, 60, { dmg: 8 * S.dmg, shake: 0.5 }, true); L.fx.push({ kind: "quake", x: f.x, y: f.y, t: 0, dur: 0.5, R: 70, dmg: 0 }); window.Ambience && Ambience.sfx && Ambience.sfx("stone"); return true; }
    if (f.who === "explorer") { faceTo(f, T2); const a = Math.atan2(T2.y - f.y, T2.x - f.x); for (const e of live) { const da = Math.abs(ang(a, Math.atan2(e.y - f.y, e.x - f.x))); if (da < 0.7) stun(e, 1.3); } f.flashT = G().time(); f.flashA = a; window.Ambience && Ambience.sfx && Ambience.sfx("zap"); return true; }
    if (f.who === "vendor") { for (let k = -2; k <= 2; k++) shoot(f, T2, S, k * 0.14); return true; }
    if (f.who === "warrior") { f.chantT = 7; f.chant0 = G().time(); window.Ambience && Ambience.sfx && Ambience.sfx("warcry"); return true; }
    return false;
  }
  // ---------------------------------------------------------------- choosing who comes, and how they go
  // Before a land (after you've prepared your own things): who comes with you, and their outfit.
  const icon = (who) => (s, x, y, u) => { const p = Cine.portrait(who); if (p) { s.imageSmoothingEnabled = false; s.drawImage(p, 4, 0, 16, 16, x * u, (y - 2) * u, 16 * u, 16 * u); } };
  CP.choose = function (onGo) {
    CP._onGo = onGo;
    const tabs = [
      { name: "Who comes", rows: () => {
        const rows = [{ name: "Go alone", desc: "Nobody comes with you this time.", status: !CP.picked() ? "chosen" : "", act: () => { CP.pick(null); UI.close(); onGo(); return ""; } }];
        for (const v of CP.available()) {
          const r = CP.rec(v), R = CP.ROSTER[v], S = CP.stats(v), ready = r.rest <= 0;
          rows.push({ name: `${R.name}  ·  skill ${r.lv}${R.fixed ? " (master)" : ""}`, icon: icon(v), desc: ready ? `${R.about} Ability: ${R.ability.name}. Gift: ${R.gift.desc}` : `Resting with Lehua: back after ${r.rest} more land${r.rest > 1 ? "s" : ""}.`, short: ready ? R.about : `resting: ${r.rest} more land${r.rest > 1 ? "s" : ""}`, dim: !ready, status: !ready ? "resting" : st().pick === v ? "chosen" : `${Math.ceil(S.hp / 2)} hearts`, statusCol: ready ? "#2a6a2a" : "#a8302a",
            act: () => { if (!ready) return R.name + " is still resting."; CP.pick(v); UI.close(); if (G().openCompGear) G().openCompGear(v, onGo); else onGo(); return ""; } });
        }
        return rows;
      } },
      { name: "Outfit", empty: "Choose a companion first.", rows: () => outfitRows() },
    ];
    UI.show({ title: "WHO COMES WITH YOU?", sub: "One villager may fight beside you in each land", tabs, note: () => (window.TouchPad && TouchPad.enabled ? "Tap twice to choose" : "W/S choose   A/D tab   E choose   Esc go alone"), onClose: null });
  };
  // the outfit of whoever is chosen (or the first who is ready): their two weapons, suit, thing to carry, focus
  function outfitRows() {
    const v = st().pick || CP.available().find((w) => CP.ready(w)); if (!v) return [];
    const r = CP.rec(v), R = CP.ROSTER[v], rows = [];
    const owned = [...Combat.unlocked].filter((id) => id !== "lua" || Gear.infinite);
    const cycle = (list, cur) => list[(list.indexOf(cur) + 1) % list.length];
    const wn = R.bow ? "his bow" : R.style === "healer" ? "her herbs" : r.weapons.map((id) => (Combat.weapons.find((w) => w.id === id) || { name: id }).name).join(", ");
    rows.push({ name: `${R.name}: gear`, desc: `${wn}  ·  ${r.armor ? Gear.ARMOR[r.armor].name : "island clothes"}  ·  carrying ${!r.item ? "nothing" : r.item === "charm" ? "a lei of courage" : (Gear.info && Gear.info("item", r.item) || { name: r.item }).name}. Press to change.`, status: "change", act: () => { UI.close(); if (G().openCompGear) G().openCompGear(v, CP._onGo || (() => {})); return ""; } });
    if (!R.fixed) rows.push({ name: `${R.name}: training focus`, desc: "What each new level of skill goes into: strength (harder blows), agility (quicker, better dodges), endurance (more hearts), technique (longer combos, shorter pauses).", status: CP.FOCUS[r.focus], act: () => { r.focus = cycle(Object.keys(CP.FOCUS), r.focus); Gear.changed(); return ""; } });
    const S = CP.stats(v), P2 = r.pts;
    rows.push({ name: `Skill ${r.lv}${R.fixed ? "" : "  ·  " + r.xp + " / " + (60 + r.lv * 40) + " to the next"}`, desc: `Strength ${P2.str} · Agility ${P2.agi} · Endurance ${P2.end} · Technique ${P2.tec}. ${Math.ceil(S.hp / 2)} hearts, ${Math.round(S.dodge * 100)}% dodge, blows at ${Math.round(S.dmg * 100)}%.`, status: "" });
    return rows;
  }
  // ---- out of a fight (a cutscene, a menu): they stand still
  CP.idle = function () {};
  // ---------------------------------------------------------------- the frame (host): called by main.js
  CP.tick = function (dt, t, L) {
    if (field) { CP.update(dt, t, L); tickArrows(field, dt, L); }
    for (const a of allies) withF(a, () => { CP.update(dt, t, L); tickArrows(a, dt, L); });
  };
  CP.proxy = () => (field && !field.gone && !field.dead ? field : null);
  CP.proxies = () => [field].concat(allies).filter((f) => f && !f.gone && !f.dead);
  // ---------------------------------------------------------------- drawing
  const DIRV = { down: "front", up: "back", left: "side", right: "side" };
  const flipC = new Map(); const flip = (cv) => { let r = flipC.get(cv); if (!r) { r = K.flipped(cv); flipC.set(cv, r); } return r; };
  function drawField(ctx, f, ox, oy, t) {
    if (f.gone) return;
    const X = Math.round(f.x - ox), Y = Math.round(f.y - oy), view = DIRV[f.dir] || "front", leg = f.moving ? 1 + (Math.floor(f.walkPh) % 2) : 0;
    let img = Cine.frame(f.who, view, leg); if (!img) return;
    if (f.dir === "left") img = flip(img);
    Props.drawShadow(ctx, X, Y, 7, 2, 0.3);
    // the chant: a red heat round him; the kapu: a ward of gold round you (drawn by the hero layer)
    if (f.chantT > 0) { ctx.fillStyle = `rgba(255,80,40,${0.18 + 0.1 * Math.sin(t * 10)})`; ctx.beginPath(); ctx.ellipse(X, Y - 12, 14, 18, 0, 0, TAU); ctx.fill(); }
    if (f.dead) { ctx.save(); ctx.globalAlpha = 0.85; ctx.translate(X, Y - 4); ctx.rotate(Math.PI / 2); ctx.drawImage(img, -16, -12); ctx.restore(); ctx.globalAlpha = 1; ring(ctx, X, Y, f, t); return; }
    if (f.rolling) { const spin = (f.rollT / 0.34) * TAU * (Math.cos(f.rollA) >= 0 ? 1 : -1); ctx.save(); ctx.translate(X, Y - 12); ctx.rotate(spin); ctx.scale(1, 0.8); ctx.drawImage(img, -12, -18); ctx.restore(); return; }
    if (f.inv > 0 && Math.floor(t * 14) % 2) ctx.globalAlpha = 0.5;
    const behind = f.dir === "up";
    if (behind) weapon(ctx, f, X, Y, t);
    ctx.drawImage(img, X - 12, Y - 31);
    if (!behind) weapon(ctx, f, X, Y, t);
    ctx.globalAlpha = 1;
    // a pip over their head (a leaf, so you can pick them out), and their hearts
    ctx.fillStyle = "#140c16"; ctx.fillRect(X - 3, Y - 40, 7, 4); ctx.fillStyle = "#9ae07a"; ctx.fillRect(X - 2, Y - 39, 5, 1); ctx.fillRect(X - 1, Y - 38, 3, 1); ctx.fillRect(X, Y - 37, 1, 1);
    if (G().time() - f.hurtT < 3 || f.hp < f.max) { const w = 18; ctx.fillStyle = "#140c16"; ctx.fillRect(X - w / 2 - 1, Y - 45, w + 2, 3); ctx.fillStyle = "#4a2a34"; ctx.fillRect(X - w / 2, Y - 44, w, 1); ctx.fillStyle = "#7cf08a"; ctx.fillRect(X - w / 2, Y - 44, Math.round(w * f.hp / f.max), 1); }
    // abilities' marks: the flash, the mallet's arc
    if (G().time() - (f.flashT || -9) < 0.25) { const a = f.flashA, u = (G().time() - f.flashT) / 0.25; ctx.fillStyle = `rgba(255,255,240,${0.8 * (1 - u)})`; ctx.beginPath(); ctx.moveTo(X, Y - 16); ctx.arc(X, Y - 16, 90, a - 0.6, a + 0.6); ctx.fill(); }
    if (G().time() - (f.malletT || -9) < 0.4 && f.malletTo) { const u = (G().time() - f.malletT) / 0.4, mx = X + (f.malletTo[0] - ox - X) * u, my = Y - 16 + (f.malletTo[1] - oy - 10 - Y + 16) * u - Math.sin(u * Math.PI) * 30; ctx.save(); ctx.translate(mx, my); ctx.rotate(u * 12); ctx.fillStyle = "#5a5660"; ctx.fillRect(-4, -3, 8, 5); ctx.fillStyle = "#8a5a30"; ctx.fillRect(-1, 2, 2, 7); ctx.restore(); }
    // Makani's arrows in flight
    for (const ar of f.arrows) { const a = Math.atan2(ar.vy, ar.vx); for (let k = 0; k < 7; k++) { ctx.fillStyle = k < 2 ? "#e8e8f0" : k > 5 ? "#e8503c" : "#8a5a30"; ctx.fillRect(Math.round(ar.x - ox - Math.cos(a) * k), Math.round(ar.y - oy - Math.sin(a) * k), 1, 1); } }
  }
  // what they hold: the weapon's own sprite at the hand (resting, or swept round in the swing), or the bow
  function weapon(ctx, f, X, Y, t) {
    const D = CP.ROSTER[f.who];
    if (D.style === "healer") { ctx.fillStyle = "#c89a4a"; ctx.beginPath(); ctx.arc(X + 9, Y - 12, 3, 0, TAU); ctx.fill(); ctx.fillStyle = "#5a3a1a"; ctx.fillRect(X + 9, Y - 17, 1, 3); return; }
    const sinceSwing = G().time() - f.swingT;
    if (D.bow) {
      const a = sinceSwing < 0.5 ? f.swingA : f.dir === "left" ? Math.PI : f.dir === "up" ? -Math.PI / 2 : f.dir === "down" ? Math.PI / 2 : 0, hx = X + Math.cos(a) * 7, hy = Y - 15 + Math.sin(a) * 5;
      ctx.strokeStyle = "#6a3a1a"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(hx, hy, 7, a - 1.2, a + 1.2); ctx.stroke(); ctx.strokeStyle = "#e8e0c8"; ctx.beginPath(); ctx.moveTo(hx + Math.cos(a - 1.2) * 7, hy + Math.sin(a - 1.2) * 7); ctx.lineTo(hx + Math.cos(a + 1.2) * 7 - Math.cos(a) * (sinceSwing < 0.12 ? 0 : 3), hy + Math.sin(a + 1.2) * 7); ctx.stroke(); return;
    }
    const w = curWeapon(f); if (!w || !w.spr || w.spr.none) return;
    let a, hx, hy;
    if (f.state === "swing") { const u = Math.min(1, f.st / Math.max(0.05, f.swingDur * 0.5)), dir = f.combo % 2 ? -1 : 1; a = f.swingA - dir * 1.3 + dir * 2.6 * (1 - Math.pow(1 - u, 3)); hx = X + Math.cos(a) * 9; hy = Y - 12 + Math.sin(a) * 7; }
    else { const R = f.dir === "left" ? [-7, -11, -2.2] : f.dir === "up" ? [6, -14, -1.4] : f.dir === "down" ? [7, -11, 0.9] : [7, -11, -0.9]; a = R[2]; hx = X + R[0]; hy = Y + R[1] + (f.moving && Math.floor(f.walkPh) % 2 ? 1 : 0); }
    ctx.save(); ctx.translate(Math.round(hx), Math.round(hy)); ctx.rotate(a); ctx.imageSmoothingEnabled = false; ctx.drawImage(w.spr.c, -w.spr.gx, -w.spr.gy); ctx.restore();
  }
  function ring(ctx, X, Y, f, t) {
    const cy = Y - 34, u = f.revive, left = f.downT / 20;
    ctx.fillStyle = "#140c16"; ctx.fillRect(X - 13, cy - 1, 26, 5); ctx.fillStyle = "#4a2a34"; ctx.fillRect(X - 12, cy, 24, 3);
    ctx.fillStyle = u > 0 ? "#7cf08a" : left < 0.3 && Math.floor(t * 4) % 2 ? "#ff6a5a" : "#ffd27a"; ctx.fillRect(X - 12, cy, Math.round(24 * (u > 0 ? u : left)), 3);
  }
  // ---- co-op: the host runs everyone's companions and allies; partners see them through the snapshots
  let remote = [];
  CP.serialize = () => [field].concat(allies).filter((f) => f && !f.gone).map((f) => { const w = f.wid !== undefined ? null : withF(f, () => curWeapon(f)); return { who: f.who, x: Math.round(f.x), y: Math.round(f.y), d: f.dir, mv: f.moving ? 1 : 0, ph: Math.round(f.walkPh * 10) / 10, hp: f.hp, mx: f.max, dd: f.dead ? 1 : 0, iv: f.inv > 0 ? 1 : 0, ro: f.rolling ? 1 : 0, rt: f.rollT, ra: f.rollA, sg: f.state === "swing" ? 1 : 0, st: f.st, sa: f.swingA, sd: f.swingDur, cb: f.combo, sw: Math.min(9, G().time() - f.swingT), wid: w ? w.id : f.wid, ch: f.chantT > 0 ? 1 : 0, dn: f.downT, rv: f.revive }; });
  CP.applySnap = function (list) {
    const now = G().time(), old = new Map(remote.map((f) => [f.who, f]));
    remote = (list || []).filter((o) => CP.ROSTER[o.who]).map((o) => {
      const f = old.get(o.who) || { who: o.who, x: o.x, y: o.y, arrows: [], hurtT: -9 };
      if (Math.hypot(o.x - f.x, o.y - f.y) > 80) { f.x = o.x; f.y = o.y; }
      return Object.assign(f, { tx: o.x, ty: o.y, dir: o.d, moving: !!o.mv, walkPh: o.ph, hp: o.hp, max: o.mx, dead: !!o.dd, inv: o.iv, rolling: !!o.ro, rollT: o.rt, rollA: o.ra, state: o.sg ? "swing" : "follow", st: o.st, swingA: o.sa, swingDur: o.sd, combo: o.cb, swingT: now - o.sw, wid: o.wid, chantT: o.ch, downT: o.dn, revive: o.rv, gone: false });
    });
  };
  CP.drawables = function (scene) {
    if (scene !== "level") return [];
    if (window.Net && Net.isGuest()) return remote.map((f) => ({ x: f.x, y: f.y, draw: (ctx, ox, oy, t) => { const k = Math.min(1, 0.2); f.x += (f.tx - f.x) * k; f.y += (f.ty - f.y) * k; withF(f, () => drawField(ctx, f, ox, oy, t)); } }));
    return [field].concat(allies).filter((f) => f && !f.gone).map((f) => ({ x: f.x, y: f.y, draw: (ctx, ox, oy, t) => withF(f, () => drawField(ctx, f, ox, oy, t)) }));
  };
  // ---- the HUD: their face and hearts under yours
  // their panel, top left under your purse (and under the co-op partners' marks): a framed portrait, their
  // health as a bar with a notch for each heart, the ability's readiness under it
  CP.hudY = 38;
  CP.hud = function (ctx, VW, VH, t) {
    const y0 = CP.hudY; let n = 0;
    for (const f of [field].concat(allies)) { if (!f || f.gone) continue; CP.hudY = y0 + n * 24; n++; withF(f, () => hud1(ctx, VW, VH, t)); }
    CP.hudY = y0;
  };
  function hud1(ctx, VW, VH, t) {
    const f = field; if (!f || f.gone) return;
    const por = Cine.portrait(f.who), x = 4, y = CP.hudY, w = 86, h = 20;
    ctx.fillStyle = "#140c16"; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = "#5a4630"; ctx.fillRect(x, y, w, h); ctx.fillStyle = "#1e1420"; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = "#0c0810"; ctx.fillRect(x + 2, y + 2, 16, 16); if (por) ctx.drawImage(por, 4, 1, 16, 15, x + 2, y + 2, 16, 16);
    const bx = x + 21, bw = w - 25, frac = Math.max(0, f.hp) / Math.max(1, f.max), low = frac < 0.34;
    ctx.fillStyle = "#0c0810"; ctx.fillRect(bx - 1, y + 3, bw + 2, 7); ctx.fillStyle = "#3a2a34"; ctx.fillRect(bx, y + 4, bw, 5);
    if (f.dead) { const k = Math.min(1, (f.downT || 0) / 20); ctx.fillStyle = Math.floor(t * 3) % 2 ? "#ff8a6a" : "#ffd27a"; ctx.fillRect(bx, y + 4, Math.round(bw * (1 - k)), 5); }
    else { ctx.fillStyle = low && Math.floor(t * 4) % 2 ? "#e8f8a0" : "#5ad070"; ctx.fillRect(bx, y + 4, Math.round(bw * frac), 5); ctx.fillStyle = "#9af0a8"; ctx.fillRect(bx, y + 4, Math.round(bw * frac), 1); }
    const hearts = Math.ceil(f.max / 2); if (hearts > 1 && hearts <= 30) for (let k = 1; k < hearts; k++) { ctx.fillStyle = "rgba(12,8,16,0.75)"; ctx.fillRect(bx + Math.round(bw * k / hearts), y + 4, 1, 5); }
    // the ability: a gold bar filling, bright and pulsing when it's ready
    const S = CP.stats(f.who), r = Math.max(0, f.abCd) / S.cd;
    ctx.fillStyle = "#0c0810"; ctx.fillRect(bx - 1, y + 12, bw + 2, 4); ctx.fillStyle = "#2e2430"; ctx.fillRect(bx, y + 13, bw, 2);
    ctx.fillStyle = r <= 0 ? (Math.floor(t * 3) % 2 ? "#fff0a0" : "#ffd27a") : "#a08050"; ctx.fillRect(bx, y + 13, Math.round(bw * (1 - r)), 2);
  };
})();
